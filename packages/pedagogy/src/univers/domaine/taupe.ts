/**
 * La Taupe (rôle caché). On creuse ensemble, et quelqu'un renseigne le gardien.
 *
 * Trois chantiers. À chaque manche, on CREUSE à l'un d'eux, ou on SURVEILLE un camarade pour
 * savoir s'il vient de renseigner. La taupe a l'air de creuser comme les autres ; quand elle
 * renseigne et réussit, le chantier où elle se trouve est scellé et tout le travail de la manche
 * y est perdu. Tout le monde apprend quel chantier a parlé, et qui s'y trouvait. Le conseil
 * vote toutes les trois manches : bien vu, la taupe ne parle plus ; mal vu, un innocent passe une manche
 * au salon.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, lieu, rate, r2, tire, verbe, type Agent, type Lieu } from "./commun";

export const TaupeRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(12).default(7), every: z.int().min(2).max(5).default(3), /** Longueur du tunnel, par creuseur et par manche. */ tunnel: z.number().min(0.1).max(1).default(0.43), found: z.int().min(0).max(30).default(12),
});
type R = z.infer<typeof TaupeRules>;
export const CHANTIERS = 3;
type Digger = Agent & { mole: boolean; shown: boolean; away: boolean; known: { round: number; who: number; mole: boolean }[]; leaks: number };
export type TaupeState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; council: boolean; posts: Topic[]; done: number[]; need: number; /** La taupe est le seul élève : les guerriers creusent sans l'attendre. */ lone: boolean; leaks: { round: number; post: number; who: number[] }[]; agents: Digger[]; over: boolean };
export type TaupeChoice = { creuser: number } | { surveiller: number } | { renseigner: number } | { vote: number | null };
export type TaupeView = {
  round: number; rounds: number; council: boolean; nextCouncil: number; posts: (Lieu & { done: number })[]; need: number; total: number; mole: boolean; moles: number; partners: number[]; left: number;
  leaks: { round: number; post: number; who: number[] }[]; known: { round: number; who: number; mole: boolean }[]; agents: { given: number; away: boolean; shown: boolean; mole: boolean | null }[];
};
const councilAfter = (s: TaupeState, round: number) => round % s.r.every === 0 && round < s.rounds;
/** Combien de fois chacun se trouvait là où le gardien a été renseigné, au prorata des présents. */
const suspicion = (s: TaupeState, by: number) => s.agents.map((a, j) => (j === by || a.shown ? 0 : s.leaks.reduce((n, l) => n + (l.who.includes(j) ? 1 / l.who.length : 0), 0) + s.agents[by]!.known.reduce((n, k) => n + (k.who === j ? (k.mole ? 9 : -0.35) : 0), 0)));

export const taupe: Engine<TaupeState, TaupeChoice, TaupeView, R> = {
  rules: TaupeRules, variants: ["une", "deux"], seats: { min: 5, max: 14, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, moles = r.shuffle(o.seats.map((_, i) => i)).slice(0, o.variant === "deux" && n >= 7 ? 2 : 1), people = o.seats.flatMap((x, i) => (x.bot ? [] : [i])), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, lone = people.length > 0 && people.every((i) => moles.includes(i));
    // l'effectif compté ne dit rien du rôle : il ne dépend que du nombre d'élèves
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, council: false, posts: drawTopics(o.topics, CHANTIERS, r), done: [0, 0, 0], need: r2(effectif(o.seats, 0.55, 0.75) * rounds * o.rules.tunnel * (moles.length === 2 ? 0.8 : 1) * (1 + Math.min(0.2, Math.max(0, n - 6) * 0.035))), lone, leaks: [], over: false, agents: agents(o.seats).map((a, i) => ({ ...a, mole: moles.includes(i), shown: false, away: false, known: [], leaks: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.council || !s.agents[i]!.away,
  // tout le monde attend ensemble : l'écran ne trahit jamais un rôle
  camp: (s, i) => (s.lone && s.agents[i]!.mole ? 1 : 0),
  check(s, i, raw) {
    const a = s.agents[i]!;
    if (s.council) { const v = field(raw, "vote"); if (v === null) return { vote: null }; const on = asIndex(v, s.agents.length); if (on === i) throw new RuleError("soi-meme"); if (s.agents[on]!.shown) throw new RuleError("deja-demasque"); return { vote: on }; }
    const k = verbe(raw, ["creuser", "surveiller", "renseigner"]);
    if (k === "surveiller") { const on = asIndex(field(raw, k), s.agents.length); if (on === i) throw new RuleError("soi-meme"); if (s.agents[on]!.shown || s.agents[on]!.away) throw new RuleError("deja-demasque"); return { surveiller: on }; }
    const at = asIndex(field(raw, k), CHANTIERS);
    if (k === "renseigner") { if (!a.mole || a.shown) throw new RuleError("pas-ton-role"); if (s.leaks.at(-1)?.round === s.round - 1) throw new RuleError("gardien-occupe"); return { renseigner: at }; }
    return { creuser: at };
  },
  demand: (s, _i, c) => ("vote" in c ? null : { topic: "surveiller" in c ? null : s.posts["creuser" in c ? c.creuser : c.renseigner]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const a = s.agents[i]!, others = s.agents.map((_, j) => j).filter((j) => j !== i && !s.agents[j]!.shown), sus = suspicion(s, i);
    if (s.council) {
      const pool = a.mole ? others.filter((j) => !s.agents[j]!.mole) : others, top = [...pool].sort((x, y) => sus[y]! - sus[x]!)[0];
      if (top === undefined || sus[top]! < 0.45 || r.next() < 0.15) return { vote: null };
      return { vote: r.next() < 0.8 ? top : tire(pool, (j) => sus[j]! + 0.05, r.next()) };
    }
    if (a.mole && !a.shown && s.leaks.at(-1)?.round !== s.round - 1 && r.next() < 0.62) return { renseigner: r.int(0, CHANTIERS - 1) };
    const free = others.filter((j) => !s.agents[j]!.away), hot = [...free].sort((x, y) => sus[y]! - sus[x]!)[0];
    if (!a.mole && hot !== undefined && sus[hot]! > 0.3 && r.next() < 0.22) return { surveiller: hot };
    return { creuser: r.int(0, CHANTIERS - 1) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.council) {
      const votes = s.agents.map(() => 0); let cast = 0;
      for (const m of moves) { const c = m.choice; if (c && "vote" in c) { cast++; if (c.vote !== null) { votes[c.vote]!++; ev.push({ k: "vote", s: m.seat, o: c.vote }); } } }
      const top = Math.max(...votes), on = votes.indexOf(top); s.agents.forEach((a) => { a.away = false; });
      if (top > 0 && votes.filter((v) => v === top).length === 1 && top * 2 >= Math.max(3, cast)) {
        const a = s.agents[on]!;
        if (a.mole) { a.shown = true; ev.push({ k: "taupe-vue", o: on }); for (const m of moves) if (m.choice && "vote" in m.choice && m.choice.vote === on) s.agents[m.seat]!.given += s.r.found; }
        else { a.away = true; ev.push({ k: "innocent", o: on }); }
      } else ev.push({ k: "partage" });
      s.council = false; s.round++;
      return { state: s, events: ev, outcome: null };
    }
    s.agents.forEach((a) => { a.away = false; });
    const dug = [0, 0, 0], who: number[][] = [[], [], []], told = new Set<number>(), leak: number[] = [];
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c || "vote" in c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "creuser" in c ? c.creuser : "renseigner" in c ? c.renseigner : undefined)); continue; }
      a.right++;
      if ("surveiller" in c) { a.given += 4; continue; }
      const at = "creuser" in c ? c.creuser : c.renseigner; who[at]!.push(m.seat); a.given += 5; ev.push({ k: "creuse", s: m.seat, t: at });
      if ("renseigner" in c) { told.add(m.seat); a.leaks++; if (!leak.includes(at)) leak.push(at); } else dug[at] = r2(dug[at]! + m.strength);
    }
    for (const m of moves) if (m.choice && "surveiller" in m.choice && hit(m)) { const on = m.choice.surveiller, mole = told.has(on); s.agents[m.seat]!.known.push({ round: s.round, who: on, mole }); ev.push({ k: mole ? "pris" : "rien-vu", s: m.seat, o: on, to: [m.seat] }); }
    dug.forEach((n, t) => { if (leak.includes(t)) { s.leaks.push({ round: s.round, post: t, who: who[t]! }); ev.push({ k: "scelle", t, n: who[t]!.length }); } else if (n > 0) { s.done[t] = r2(s.done[t]! + n); ev.push({ k: "avance", t, n }); } });
    const total = s.done[0]! + s.done[1]! + s.done[2]!;
    if (total >= s.need - 0.01 || s.round >= s.rounds) { s.over = true; return { state: s, events: ev, outcome: end(s, total >= s.need - 0.01) }; }
    if (councilAfter(s, s.round) && s.agents.some((a) => a.mole && !a.shown)) { s.council = true; ev.push({ k: "conseil" }); } else s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!, open = (a: Digger, j: number) => (s.over || a.shown || j === seat || (!!me?.mole && a.mole) ? a.mole : null);
    let next = s.round; while (!councilAfter(s, next) && next < s.rounds) next++;
    return {
      round: s.round, rounds: s.rounds, council: s.council, nextCouncil: councilAfter(s, next) ? next : 0, posts: s.posts.map((t, i) => ({ ...lieu(t), done: s.done[i]! })), need: s.need, total: r2(s.done[0]! + s.done[1]! + s.done[2]!), mole: !!me?.mole, moles: s.agents.filter((a) => a.mole).length, partners: me?.mole ? s.agents.flatMap((a, j) => (a.mole && j !== seat ? [j] : [])) : [],
      left: s.agents.filter((a) => a.mole && !a.shown).length, leaks: clone(s.leaks), known: clone(me?.known ?? []), agents: s.agents.map((a, j) => ({ given: a.given, away: a.away, shown: a.shown, mole: open(a, j) })),
    };
  },
};
function end(s: TaupeState, dug: boolean) {
  return bilan({ reason: dug ? "tunnel-fini" : "tunnel-scelle", scores: s.agents.map((a) => a.given + (a.mole ? a.leaks * 6 : 0)), won: (i) => (s.agents[i]!.mole ? !dug : dug), more: (i) => { const a = s.agents[i]!; return a.mole ? Number(!a.shown) + Number(a.leaks >= 3) : Number(s.agents.every((x) => !x.mole || x.shown)) + Number(a.right >= s.round * 0.7); }, close: (i) => (s.agents[i]!.mole ? s.agents[i]!.leaks >= 2 : s.done.reduce((a, b) => a + b, 0) >= s.need * 0.8 && s.agents[i]!.right > 0) });
}
