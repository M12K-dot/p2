/**
 * Équipes de Trois (équipe). Une course le long de la montagne, en relais puis à l'unisson.
 *
 * Le relais : le témoin passe de main en main, une manche chacun. Celui qui court choisit sa
 * foulée. S'il réussit, il lance l'équipe, et la question du suivant devient plus facile. S'il
 * tombe, l'élan ne bouge pas, sauf si un camarade qui l'épaulait rattrape le témoin. Les deux autres épaulent ou se placent
 * pour leur propre course. L'élan s'accumule.
 *
 * La synchro : la même question pour les trois, chacun de son côté. Une réponse juste garde
 * l'élan, deux le doublent, trois le triplent.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { TRIO, equipe, equipes, etoiles, membres, memeEquipe, rangs, campTrio } from "./trio";

export const RelaisRules = z.object({ legs: z.int().min(1).max(5).default(3), shortLegs: z.int().min(1).max(4).default(2), two: z.number().min(1).max(3).default(2), three: z.number().min(1).max(5).default(3), par: z.int().min(1).max(20).default(6) });
type R = z.infer<typeof RelaisRules>;
type Equipe = { dist: number; drive: number; smooth: boolean; triples: number };
export type RelaisState = { r: R; base: Difficulty; variant: string; leg: number; legs: number; step: number; topics: Topic[]; teams: Equipe[]; agents: { placed: boolean; points: number; right: number }[]; /** Places tenues par des guerriers. */ bots: boolean[] };
export type RelaisChoice = { foulee: 1 | 2 | 3 } | { epauler: true } | { placer: true } | { synchro: true };
export type RelaisView = {
  leg: number; legs: number; /** 1 à 3 : relais ; 4 : synchro. */ step: number; topic: string; subject: string; sync: boolean; runner: number | null; mine: number | null; height: number;
  /** Difficulté gagnée par le coureur d'avant. */ eased: boolean; placed: boolean; teams: { dist: number; drive: number; runner: number | null }[]; agents: { placed: boolean; points: number }[];
};
const STEPS = TRIO + 1, sync = (s: RelaisState) => s.step === STEPS;
/** « à rebours » : le témoin part du dernier. */
const runner = (s: RelaisState, t: number): number | null => { if (sync(s)) return null; const m = membres(s.agents.length, t), k = (s.step - 1 + (s.leg - 1)) % m.length; return m[s.variant === "rebours" ? m.length - 1 - k : k]!; };

export const relais: Engine<RelaisState, RelaisChoice, RelaisView, R> = {
  rules: RelaisRules, variants: ["classique", "rebours"], seats: { min: 1, max: 30, fill: 6 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), legs = o.short ? o.rules.shortLegs : o.rules.legs;
    return { r: o.rules, base: o.difficulty, variant: o.variant, leg: 1, legs, step: 1, topics: drawTopics(o.topics, legs * STEPS, r), teams: Array.from({ length: equipes(o.seats.length) }, () => ({ dist: 0, drive: 0, smooth: false, triples: 0 })), agents: o.seats.map(() => ({ placed: false, points: 0, right: 0 })), bots: o.seats.map((x) => x.bot) };
  },
  clock: (s) => ({ round: (s.leg - 1) * STEPS + s.step, rounds: s.legs * STEPS }),
  active: () => true,
  check(s, i, raw) {
    if (sync(s)) return { synchro: true };
    if (runner(s, equipe(i)) === i) return { foulee: (asIndex(typeof field(raw, "foulee") === "number" ? (field(raw, "foulee") as number) - 1 : null, 3) + 1) as 1 | 2 | 3 };
    if (field(raw, "epauler") === true) return { epauler: true };
    if (field(raw, "placer") === true) { if (s.agents[i]!.placed) throw new RuleError("deja-place"); return { placer: true }; }
    throw new RuleError("pas-ton-tour");
  },
  demand(s, i, c) {
    const topic = s.topics[(s.leg - 1) * STEPS + s.step - 1]!.id;
    if ("synchro" in c) return { topic, difficulty: s.base, shared: `synchro-${equipe(i)}` };
    if ("foulee" in c) return { topic, difficulty: levelOf(s.base + c.foulee - 2 - (s.teams[equipe(i)]!.smooth ? 1 : 0)) };
    return { topic, difficulty: levelOf(s.base - ("epauler" in c ? 1 : 0)) };
  },
  bot(s, i, r) {
    if (sync(s)) return { synchro: true };
    if (runner(s, equipe(i)) === i) return { foulee: r.next() < 0.5 ? 2 : r.next() < 0.5 ? 1 : 3 };
    return !s.agents[i]!.placed && r.next() < 0.5 ? { placer: true } : { epauler: true };
  },
  shares: memeEquipe,
  camp: campTrio,
  resolve(prev, moves) {
    const s = clone(prev), n = s.agents.length, ev: Ev[] = [];
    for (const m of moves) if (m.choice && hit(m)) { s.agents[m.seat]!.right++; s.agents[m.seat]!.points += 2; }
    s.teams.forEach((t, k) => {
      const team = membres(n, k), here = moves.filter((m) => equipe(m.seat) === k && m.choice), good = here.filter(hit);
      if (sync(s)) {
        const all = good.length === team.length && team.length >= 2, x = all ? s.r.three : good.length >= 2 || (team.length === 1 && good.length) ? s.r.two : good.length ? 1 : 0, gain = Math.round(t.drive * x);
        for (const m of good) ev.push({ k: "frappe", s: m.seat, t: k }); t.dist += gain; if (all) t.triples++; ev.push({ k: all ? "unisson" : x ? "synchro" : "silence", t: k, n: gain, x: good.map((m) => m.seat).join() }); t.drive = 0; t.smooth = false; for (const i of team) s.agents[i]!.placed = false;
        return;
      }
      // un guerrier ne rattrape jamais un élève : seul un camarade le peut
      const who = runner(s, k)!, run = here.find((m) => m.seat === who),  hands = good.filter((m) => "epauler" in m.choice!), saves = hands.filter((m) => s.bots[who] || !s.bots[m.seat]), me = s.agents[who]!;
      if (run && hit(run)) { const f = (run.choice as { foulee: number }).foulee + (me.placed ? 1 : 0) + (hands.length ? 1 : 0); t.drive += f; me.points += f; t.smooth = true; ev.push({ k: "relais", s: who, t: k, n: f }); }
      else if (s.bots[who] && !run) t.smooth = false;
      else if (saves.length) { t.drive += 1; t.smooth = false; for (const h of saves) s.agents[h.seat]!.points += 2; ev.push({ k: "rattrape", s: saves[0]!.seat, o: who, t: k }); }
      else { t.smooth = false; ev.push({ k: "tombe", s: who, t: k }); }
      me.placed = false;
      for (const m of good) if ("placer" in m.choice!) { s.agents[m.seat]!.placed = true; ev.push({ k: "place", s: m.seat, t: k }); }
    });
    if (sync(s)) { if (s.leg >= s.legs) return { state: s, events: ev, outcome: end(s) }; s.leg++; s.step = 1; ev.push({ k: "etape", n: s.leg }); } else s.step++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const t = s.topics[(s.leg - 1) * STEPS + s.step - 1]!, mine = seat === null ? null : equipe(seat);
    return {
      leg: s.leg, legs: s.legs, step: s.step, topic: t.label, subject: t.subject, sync: sync(s), mine, runner: mine === null ? null : runner(s, mine), height: s.legs * 24, eased: mine !== null && s.teams[mine]!.smooth, placed: seat !== null && s.agents[seat]!.placed,
      teams: s.teams.map((x, k) => ({ dist: x.dist, drive: x.drive, runner: runner(s, k) })), agents: s.agents.map((a) => ({ placed: a.placed, points: a.points })),
    };
  },
};

function end(s: RelaisState): Outcome {
  const best = Math.max(...s.teams.map((t) => t.dist)), par = s.legs * s.r.par, rank = rangs(s.teams.map((t) => t.dist)), ok = s.teams.map((t) => t.dist === best && t.dist > 0 && (s.teams.length > 1 || t.dist >= par));
  return { won: ok.some(Boolean), reason: ok.some(Boolean) ? "crete-atteinte" : "elan-perdu", results: s.agents.map((a, i) => { const k = equipe(i), t = s.teams[k]!; const won = ok[k]! && a.right > 0; return { seat: i, won, rank: rank[k]!, score: t.dist * 2 + a.points, stars: etoiles(won, t.triples > 0, t.dist >= par * 2) }; }) };
}
