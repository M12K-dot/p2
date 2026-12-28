/**
 * Test de Stratégie (territoire). Cinq collines, deux camps, et l'on place ses troupes avant de
 * voir celles d'en face.
 *
 * Chacun répartit six fanions, et désigne la colline où il se tient lui-même. La question vient
 * de cette colline : juste, tous ses fanions comptent et il y vaut deux de plus ; fausse, aucun
 * ne compte. Les placements se découvrent en même temps. Sur chaque colline, la moyenne la
 * plus forte prend les points. Les valeurs changent à chaque manche.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { etoiles, releve } from "./trio";

export const StrategieRules = z.object({ rounds: z.int().min(2).max(10).default(6), shortRounds: z.int().min(2).max(6).default(4), flags: z.int().min(3).max(12).default(6), lead: z.int().min(0).max(5).default(2) });
type R = z.infer<typeof StrategieRules>;
export const COLLINES = 5;
export type StrategieState = { r: R; base: Difficulty; variant: string; round: number; rounds: number; hills: { topic: Topic; value: number }[][]; team: number[]; score: [number, number]; agents: { points: number; right: number }[]; last: { force: [number[], number[]]; won: (0 | 1 | null)[] } | null; seed: number };
export type StrategieChoice = { met: number[]; chef: number };
export type StrategieView = { round: number; rounds: number; flags: number; lead: number; hills: { topic: string; subject: string; value: number | null }[]; score: [number, number]; mine: number | null; last: { force: [number[], number[]]; won: (0 | 1 | null)[] } | null; agents: { points: number }[] };

export const strategie: Engine<StrategieState, StrategieChoice, StrategieView, R> = {
  rules: StrategieRules, variants: ["classique", "brouillard"], seats: { min: 1, max: 40, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    return { r: o.rules, base: o.difficulty, variant: o.variant, round: 1, rounds, seed: o.seed, hills: Array.from({ length: rounds }, () => { const t = drawTopics(o.topics, COLLINES, r); return r.shuffle([1, 1, 2, 2, 3]).map((value, i) => ({ topic: t[i]!, value })); }), team: o.seats.map((x) => x.team), score: [0, 0], agents: o.seats.map(() => ({ points: 0, right: 0 })), last: null };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const met = field(raw, "met"), chef = field(raw, "chef");
    if (!Array.isArray(met) || met.length !== COLLINES || !met.every((x) => typeof x === "number" && Number.isInteger(x) && x >= 0) || sum(met as number[]) !== s.r.flags) throw new RuleError("mal-place");
    if (typeof chef !== "number" || !Number.isInteger(chef) || chef < 0 || chef >= COLLINES || !met[chef]) throw new RuleError("chef-seul");
    return { met: [...(met as number[])], chef };
  },
  demand: (s, _i, c) => { const h = s.hills[s.round - 1]![c.chef]!; return { topic: h.topic.id, difficulty: levelOf(s.base + (h.value === 3 ? 1 : 0)) }; },
  bot(s, _i, r) {
    const h = s.hills[s.round - 1]!, met = h.map(() => 0), w = h.map((x) => x.value * (0.4 + r.next()));
    for (let k = 0; k < s.r.flags; k++) { const at = w.map((x, i) => x / (1 + met[i]! * 0.7)), b = at.indexOf(Math.max(...at)); met[b]!++; }
    return { met, chef: met.indexOf(Math.max(...met)) };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  resolve(prev, moves) {
    // des guerriers sans élève qui réussit peuvent tenir une colline, jamais la prendre
    const s = clone(prev), { reste, bloques, ev } = releve(moves, (i) => s.team[i]!, (t) => s.team.flatMap((x, i) => (x === t ? [i] : []))), h = s.hills[s.round - 1]!, force: [number[], number[]] = [h.map(() => 0), h.map(() => 0)];
    for (const t of [0, 1] as const) {
      const size = Math.max(1, s.team.filter((x) => x === t).length);
      for (const m of moves) if (m.choice && s.team[m.seat] === t) { const c = m.choice, ok = hit(m); if (ok) s.agents[m.seat]!.right++; if (ok) c.met.forEach((x, i) => { force[t][i]! += (x + (i === c.chef ? s.r.lead * m.strength : 0)) / size; }); if (!reste.has(m.seat)) ev.push({ k: ok ? "chef" : "chef-bloque", s: m.seat, t: c.chef }); }
    }
    const won = h.map((_, i): 0 | 1 | null => { const t = Math.abs(force[0][i]! - force[1][i]!) < 1e-9 ? null : force[0][i]! > force[1][i]! ? 0 : 1; return t !== null && bloques.has(t) ? null : t; });
    won.forEach((t, i) => { if (t === null) { ev.push({ k: "colline-nulle", o: i }); return; } s.score[t] += h[i]!.value; ev.push({ k: "colline", o: i, t, n: h[i]!.value }); for (const m of moves) if (m.choice && s.team[m.seat] === t && m.choice.met[i] && hit(m)) s.agents[m.seat]!.points += h[i]!.value; });
    s.last = { force: force.map((f) => f.map((x) => Math.round(x * 10) / 10)) as [number[], number[]], won };
    if (s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    // « brouillard » : deux valeurs restent cachées jusqu'à la découverte
    const h = s.hills[s.round - 1]!, dark = s.variant === "brouillard" ? new Rng(s.seed + s.round).shuffle([0, 1, 2, 3, 4]).slice(0, 2) : [];
    return { round: s.round, rounds: s.rounds, flags: s.r.flags, lead: s.r.lead, hills: h.map((x, i) => ({ topic: x.topic.label, subject: x.topic.subject, value: dark.includes(i) ? null : x.value })), score: [...s.score], mine: seat === null ? null : s.team[seat]!, last: s.last, agents: s.agents.map((a) => ({ points: a.points })) };
  },
};

function end(s: StrategieState): Outcome {
  const [a, b] = s.score, team = a === b ? null : a > b ? 0 : 1, pts = s.agents.map((x) => x.points * 2 + x.right * 3), rank = pts.map((p) => 1 + pts.filter((x) => x > p).length);
  return { won: team !== null, reason: team === null ? "egalite" : "collines", results: s.agents.map((x, i) => { const won = team !== null && s.team[i] === team && x.right > 0; return { seat: i, won, rank: rank[i]!, score: pts[i]!, stars: team === null ? (x.right ? 1 : 0) : etoiles(won, x.right >= s.rounds * 0.6, x.right === s.rounds) }; }) };
}
