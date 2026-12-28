/**
 * Les Deux Camps (rôles cachés). Un dilemme coupe la classe en deux, et personne ne sait qui a
 * choisi quoi.
 *
 * Première manche : chacun choisit son camp en secret. Ensuite, on répond, puis on PÈSE sur la
 * balance, on OBSERVE un agent pour connaître son camp, ou on RALLIE un agent d'en face, ce qui
 * ne marche que s'il vient de se tromper. Se tromper de cible dévoile son propre camp. Le poids
 * d'un camp ne dépend pas de son nombre. À la dernière manche, les masques tombent.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../rng";
import { RuleError, asIndex, clamp, clone, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome } from "./moteur";

export const CampsRules = z.object({
  rounds: z.int().min(4).max(12).default(7), shortRounds: z.int().min(3).max(8).default(5),
  push: z.int().min(5).max(40).default(18), final: z.number().min(1).max(4).default(2.5),
  weigh: z.int().default(10), convert: z.int().default(15), camp: z.int().default(20),
});
type R = z.infer<typeof CampsRules>;
/** Dilemmes possibles ; les phrases sont dans l'interface. */
export const DILEMMAS = 4;
type Agent = { camp: 0 | 1 | null; shown: boolean; points: number; right: number; knows: Record<number, 0 | 1>; double: boolean; /** Rallié par le camp d'en face. */ turned?: boolean };
export type CampsState = { r: R; variant: string; base: Difficulty; dilemma: number; /** 0 : choix des camps. */ round: number; rounds: number; gauge: number; history: number[]; agents: Agent[] };
export type CampsChoice = { camp: 0 | 1 } | { act: "peser" } | { act: "observer" | "rallier"; on: number };
export type CampsView = {
  dilemma: number; round: number; rounds: number; phase: "camp" | "ombre" | "final"; gauge: number; history: number[];
  mine: 0 | 1 | null; double: boolean; sizes: [number, number] | null;
  agents: { camp: 0 | 1 | null; /** Dévoilé à tous. */ shown: boolean; points: number }[];
};
const phase = (s: CampsState) => (s.round === 0 ? "camp" : s.round === s.rounds ? "final" : "ombre");
const size = (s: CampsState, c: 0 | 1) => s.agents.filter((a) => a.camp === c).length;

export const camps: Engine<CampsState, CampsChoice, CampsView, R> = {
  rules: CampsRules, variants: ["classique", "clair"], seats: { min: 1, max: 40, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed);
    return { r: o.rules, variant: o.variant, base: o.difficulty, dilemma: r.int(0, DILEMMAS - 1), round: 0, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, gauge: 0, history: [], agents: o.seats.map(() => ({ camp: null, shown: false, points: 0, right: 0, knows: {}, double: false })) };
  },
  clock: (s) => ({ round: s.round + 1, rounds: s.rounds + 1 }),
  active: () => true,
  camp: (s, i) => s.agents[i]!.camp,
  check(s, i, raw) {
    if (phase(s) === "camp") return { camp: asIndex(field(raw, "camp"), 2) as 0 | 1 };
    if (phase(s) === "final") return { act: "peser" };
    const act = field(raw, "act");
    if (act === "peser") return { act };
    if (act !== "observer" && act !== "rallier") throw new RuleError("invalide");
    const on = asIndex(field(raw, "on"), s.agents.length);
    if (on === i) throw new RuleError("soi-meme");
    if (act === "observer" && (s.agents[on]!.shown || s.agents[i]!.knows[on] !== undefined)) throw new RuleError("deja-connu");
    return { act, on };
  },
  demand: (s, _i, c) => ("camp" in c ? null : { topic: null, difficulty: levelOf(s.base + (phase(s) === "final" ? 1 : 0)) }),
  bot(s, i, r) {
    if (phase(s) === "camp") return { camp: r.next() < 0.5 ? 0 : 1 };
    const me = s.agents[i]!, others = s.agents.map((_, j) => j).filter((j) => j !== i), foes = others.filter((j) => (s.agents[j]!.shown ? s.agents[j]!.camp : me.knows[j]) === 1 - me.camp!);
    const x = r.next();
    if (foes.length && x < 0.4) return { act: "rallier", on: r.pick(foes) };
    const dark = others.filter((j) => !s.agents[j]!.shown && me.knows[j] === undefined);
    if (dark.length && x < 0.6) return { act: "observer", on: r.pick(dark) };
    return { act: "peser" };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], p = phase(s), n = s.agents.length;
    if (p === "camp") {
      s.agents.forEach((a, i) => { const c = moves.find((m) => m.seat === i)?.choice; a.camp = c && "camp" in c ? c.camp : (r.int(0, 1) as 0 | 1); });
      // un camp vide n'aurait rien à jouer : des agents doubles, tirés au sort, prennent l'autre bord
      const least = Math.max(1, Math.floor(n / 4));
      for (const c of [0, 1] as const) while (size(s, c) < least) { const a = r.pick(s.agents.filter((x) => x.camp !== c)); a.camp = c; a.double = true; }
      s.agents.forEach((a, i) => { if (a.double) ev.push({ k: "agent-double", s: i, to: [i] }); });
      s.round = 1; ev.push({ k: "camps-choisis" });
      return { state: s, events: ev, outcome: null };
    }
    const before = s.agents.map((a) => a.camp!), sizes = [size(s, 0), size(s, 1)], // qui n'a pas joué ne s'est pas trompé : on ne le rallie pas
      safe = new Map(moves.map((m) => [m.seat, m.choice === null || hit(m)]));
    let push = 0;
    for (const m of moves) {
      const a = s.agents[m.seat]!, c = m.choice, camp = before[m.seat]!;
      if (!c || !("act" in c)) continue;
      if (hit(m)) a.right++;
      const force = (s.r.push * m.strength) / sizes[camp]!;
      if (c.act === "peser") { if (hit(m)) { push += (camp ? 1 : -1) * force * (p === "final" ? s.r.final : 1); a.points += Math.round(s.r.weigh * m.strength); } }
      else if (c.act === "observer") {
        if (hit(m)) { push += (camp ? 1 : -1) * force * 0.4; a.knows[c.on] = before[c.on]!; a.points += 4; ev.push({ k: "observe", s: m.seat, o: c.on, t: before[c.on]!, to: [m.seat] }); }
        else ev.push({ k: "observe-rate", s: m.seat, to: [m.seat] });
      } else {
        const them = s.agents[c.on]!;
        if (!hit(m)) ev.push({ k: "rallie-rate", s: m.seat, to: [m.seat] });
        else if (before[c.on] === camp) { a.shown = true; ev.push({ k: "demasque", s: m.seat, t: camp }); }
        // un camp ne disparaît jamais : le dernier fidèle ne change pas de bord
        else if (safe.get(c.on) || size(s, before[c.on]!) <= 1 || them.camp === camp) ev.push({ k: "resiste", s: m.seat, o: c.on, to: [m.seat, c.on] });
        else { them.camp = camp; them.turned = true; them.knows[m.seat] = camp; a.knows[c.on] = camp; a.points += s.r.convert; ev.push({ k: "rallie", s: m.seat, o: c.on, t: camp, to: [m.seat, c.on] }, { k: "ralliement", t: camp }); }
      }
    }
    // qui savait un camp l'apprend de nouveau s'il a changé en sa présence ; les autres gardent une vieille information
    s.gauge = clamp(Math.round((s.gauge + push) * 10) / 10, -100, 100); s.history.push(s.gauge);
    ev.push({ k: "balance", n: Math.round(push * 10) / 10 });
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    if (s.round === s.rounds || (s.variant === "clair" && s.round === Math.ceil(s.rounds / 2) + 1)) { for (const a of s.agents) a.shown = true; ev.push({ k: "masques" }); }
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!;
    return {
      dilemma: s.dilemma, round: s.round, rounds: s.rounds, phase: phase(s), gauge: s.gauge, history: [...s.history], mine: me?.camp ?? null, double: me?.double ?? false,
      sizes: phase(s) === "final" ? [size(s, 0), size(s, 1)] : null,
      agents: s.agents.map((a, i) => ({ shown: a.shown, points: a.points, camp: a.shown || i === seat ? a.camp : me?.knows[i] ?? null })),
    };
  },
};

function end(s: CampsState): Outcome {
  const team = s.gauge === 0 ? null : s.gauge > 0 ? 1 : 0;
  const pts = s.agents.map((a) => a.points + (a.camp === team ? s.r.camp : 0)), ranks = ranked(pts);
  return { won: team !== null, reason: team === null ? "egalite" : team ? "camp-1" : "camp-0", results: s.agents.map((a, i) => { /* rallié sans jamais avoir trouvé : on ne gagne pas avec le camp qui vous a pris */ const won = a.camp === team && !(a.turned && !a.right); return { seat: i, won, rank: ranks[i]!, score: pts[i]!, stars: (team === null ? 1 : won ? clamp(1 + Number(a.right >= s.rounds * 0.6) + Number(a.right >= s.rounds - 1), 1, 3) : 0) as 0 | 1 | 2 | 3 }; }) };
}
