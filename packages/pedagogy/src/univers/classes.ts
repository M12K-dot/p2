/**
 * Classe contre classe (combat, équipes). Deux bases, deux murs.
 *
 * Chaque manche se joue sur un sujet. Chacun choisit : attaquer, ou protéger. La force d'un
 * camp est une moyenne, donc une petite classe peut battre une grande. Une protection plus
 * forte que l'attaque renvoie une partie du coup. Le camp qui a le mieux répondu prend le
 * drapeau du sujet. Un mur à zéro arrête tout ; sinon, le plus de drapeaux l'emporte.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../rng";
import { clamp, clone, drawTopics, field, hit, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "./moteur";

export const ClassesRules = z.object({
  rounds: z.int().min(3).max(11).default(7), shortRounds: z.int().min(3).max(7).default(5),
  wall: z.int().min(50).max(300).default(100), power: z.int().min(10).max(80).default(46),
  guard: z.number().min(0.5).max(2.5).default(1.35), counter: z.number().min(0).max(1).default(0.5), sync: z.number().min(1).max(2).default(1.25),
});
type R = z.infer<typeof ClassesRules>;
type Side = { wall: number; flags: number };
export type ClassesState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; flags: (number | null)[]; sides: [Side, Side]; team: number[]; points: number[]; right: number[] };
export type ClassesChoice = { act: "attaque" | "protege" };
export type ClassesView = {
  round: number; rounds: number; topic: string; subject: string; wallMax: number;
  /** Rôle imposé dans la variante « siège ». */
  only: "attaque" | "protege" | null;
  flags: { topic: string; subject: string; side: number | null }[]; sides: { wall: number; flags: number }[]; points: number[];
};
/** Part de la barricade d'un camp de guerriers, quand il fait face à des élèves. */
const WORN = 0.7;
/** « Siège » : un camp attaque, l'autre protège ; on échange à la moitié. */
const forced = (s: ClassesState, team: number): "attaque" | "protege" | null => {
  if (s.variant !== "siege") return null;
  const first = s.round <= Math.floor(s.rounds / 2) ? 0 : 1;
  return team === first ? "attaque" : "protege";
};

export const classes: Engine<ClassesState, ClassesChoice, ClassesView, R> = {
  rules: ClassesRules, variants: ["classique", "siege"], seats: { min: 1, max: 80, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed); let rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    if (o.variant === "siege" && rounds % 2) rounds++;
    // un camp sans aucun élève joue toujours au complet : face à des élèves, sa barricade est déjà entamée
    const live = (t: number) => o.seats.some((x) => x.team === t && !x.bot), side = (t: number): Side => ({ wall: Math.round(o.rules.wall * (!live(t) && live(1 - t) ? WORN : 1)), flags: 0 });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, topics: drawTopics(o.topics, rounds, r), flags: Array.from({ length: rounds }, () => null), sides: [side(0), side(1)], team: o.seats.map((x) => x.team), points: o.seats.map(() => 0), right: o.seats.map(() => 0) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) { const f = forced(s, s.team[i]!); return { act: f ?? (field(raw, "act") === "protege" ? "protege" : "attaque") }; },
  demand: (s) => ({ topic: s.topics[s.round - 1]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const f = forced(s, s.team[i]!), me = s.sides[s.team[i]! as 0 | 1], foe = s.sides[(1 - s.team[i]!) as 0 | 1];
    return { act: f ?? (r.next() < clamp(0.62 + (me.wall - foe.wall) / 200, 0.35, 0.85) ? "attaque" : "protege") };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], at = s.round - 1, topic = s.topics[at]!;
    const side = [0, 1].map((t) => {
      const seats = s.team.filter((x) => x === t).length, ms = moves.filter((m) => s.team[m.seat] === t), good = ms.filter(hit);
      const sync = good.length === seats && seats >= 2 ? s.r.sync : 1, of = (a: string) => (sum(good.filter((m) => m.choice?.act === a).map((m) => m.strength)) / Math.max(1, seats)) * s.r.power * sync;
      if (sync > 1) ev.push({ k: "synchro", t });
      return { atk: of("attaque"), def: of("protege") * s.r.guard, mean: sum(good.map((m) => m.strength)) / Math.max(1, seats) };
    });
    for (const m of moves) if (m.choice) { if (hit(m)) { s.right[m.seat]!++; s.points[m.seat]! += Math.round(10 * m.strength); } ev.push({ k: hit(m) ? (m.choice.act === "attaque" ? "assaut" : "bouclier") : "rate", s: m.seat, t: s.team[m.seat]! }); }
    // les deux camps frappent en même temps : on calcule d'abord, on applique ensuite
    const loss = [0, 0];
    for (const t of [0, 1]) {
      const a = side[t]!, d = side[1 - t]!, through = a.atk - d.def;
      if (through > 0) loss[1 - t]! += Math.round(through);
      else if (a.atk > 0 && through < 0) { const back = Math.round(Math.min(a.atk, -through) * s.r.counter); if (back) { loss[t]! += back; ev.push({ k: "renvoi", t: 1 - t, n: back }); } }
    }
    for (const t of [0, 1] as const) if (loss[t]) { s.sides[t].wall = Math.max(0, s.sides[t].wall - loss[t]!); ev.push({ k: "mur", t, n: loss[t]! }); }
    const gap = side[0]!.mean - side[1]!.mean;
    if (Math.abs(gap) > 1e-9) { const t = gap > 0 ? 0 : 1; s.flags[at] = t; s.sides[t].flags++; ev.push({ k: "drapeau", t, x: topic.label }); } else ev.push({ k: "drapeau-nul", x: topic.label });
    const fallen = s.sides.some((x) => x.wall === 0), done = fallen || s.round >= s.rounds;
    if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    const t = s.topics[s.round - 1]!;
    return { round: s.round, rounds: s.rounds, topic: t.label, subject: t.subject, wallMax: s.r.wall, only: seat === null ? null : forced(s, s.team[seat]!), flags: s.flags.map((side, i) => ({ topic: s.topics[i]!.label, subject: s.topics[i]!.subject, side })), sides: s.sides.map((x) => ({ ...x })), points: [...s.points] };
  },
};

function end(s: ClassesState): Outcome {
  const [a, b] = s.sides, by = (x: number, y: number) => (x === y ? null : x > y ? 0 : 1);
  const wall = a.wall === 0 || b.wall === 0 ? by(a.wall, b.wall) : null, team = wall ?? by(a.flags, b.flags) ?? by(a.wall, b.wall);
  const ranks = ranked(s.points), reason = team === null ? "egalite" : wall !== null ? "mur-tombe" : "drapeaux";
  return { won: team !== null, reason, results: s.points.map((p, i) => { const won = team === null || s.team[i] === team; return { seat: i, won: team !== null && won, rank: ranks[i]!, score: p, stars: (team === null ? 1 : won ? clamp(1 + Number(s.right[i]! >= s.round * 0.6) + Number(s.right[i]! === s.round), 1, 3) : 0) as 0 | 1 | 2 | 3 }; }) };
}
