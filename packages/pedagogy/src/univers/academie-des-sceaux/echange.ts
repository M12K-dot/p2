/**
 * Échange entre Écoles (équipe). Les deux écoles se mélangent : on joue en binôme avec quelqu'un d'en
 * face, et chaque binôme tresse sa corde. Chacun arrive avec les leçons de son école.
 *
 * Réussir une de ses leçons l'éclaire : l'autre peut alors la prendre, en plus facile et bien mieux
 * payée. La prendre sans lumière est possible, mais c'est dur. Quand les deux prennent chez l'autre
 * dans la même manche, la corde fait un nœud. On gagne à deux, jamais seul.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { stars } from "./souffle";

export const EchangeRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), hand: z.int().min(2).max(5).default(3),
  own: z.int().min(1).max(20).default(6), dark: z.int().min(1).max(30).default(10), lit: z.int().min(1).max(40).default(16), knot: z.int().min(0).max(30).default(8),
  /** Poids d'un binôme fait seulement de guerriers. */ arena: z.number().min(0.3).max(1.2).default(0.7), /** Manches entre deux passages de main, en ronde. */ turn: z.int().min(2).max(6).default(3),
});
type R = z.infer<typeof EchangeRules>;
type Card = { topic: Topic; lit: boolean };
type Agent = { hand: Card[]; points: number; right: number; given: number; taken: number };
export type EchangeState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; crews: number[][]; weight: number[]; knots: number[]; pools: [Topic[], Topic[]]; next: [number, number]; team: number[]; agents: Agent[] };
export type EchangeChoice = { from: "mien" | "autre"; card: number };
type CardView = { topic: string; subject: string; lit: boolean };
export type EchangeView = { round: number; rounds: number; mine: CardView[]; theirs: CardView[]; partner: number | null; crew: number | null; crews: { seats: number[]; points: number; knots: number; links: number }[]; agents: { points: number; given: number; taken: number }[]; turn: number };

const crewOf = (s: EchangeState, i: number) => s.crews.findIndex((c) => c.includes(i));
/** Celui chez qui on prend : le suivant du groupe, donc l'autre quand on est deux. */
export const partner = (s: Pick<EchangeState, "crews">, i: number) => { const c = s.crews.find((x) => x.includes(i))!; return c[(c.indexOf(i) + 1) % c.length]!; };
const total = (s: EchangeState, k: number) => Math.round(((sum(s.crews[k]!.map((i) => s.agents[i]!.points)) / s.crews[k]!.length) * 2) * s.weight[k]!);

export const echange: Engine<EchangeState, EchangeChoice, EchangeView, R> = {
  rules: EchangeRules, variants: ["jumelage", "ronde"], seats: { min: 4, max: 40, fill: 4 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, team = o.seats.map((x) => x.team), sides = [0, 1].map((t) => r.shuffle(team.flatMap((x, i) => (x === t ? [i] : [])))) as [number[], number[]];
    // un de chaque école par binôme ; ceux qui restent se joignent à un binôme déjà formé
    const crews = Array.from({ length: Math.max(2, Math.min(Math.floor(n / 2), Math.max(1, Math.min(sides[0].length, sides[1].length)))) }, (_, k) => [sides[0][k], sides[1][k]].filter((x): x is number => x !== undefined)), rest = sides.flatMap((l) => l.slice(crews.length)); rest.forEach((i) => crews.reduce((a, b) => (b.length < a.length ? b : a)).push(i));
    // chaque école a ses matières ; avec une seule matière, chaque école a ses chapitres
    const subjects = r.shuffle([...new Set(o.topics.map((t) => t.subject))]), half = (k: 0 | 1) => { const l = subjects.length > 1 ? o.topics.filter((t) => subjects.indexOf(t.subject) % 2 === k) : o.topics.filter((_, i) => i % 2 === k); return drawTopics(l.length ? l : o.topics, 24, r); }, pools: [Topic[], Topic[]] = [half(0), half(1)], next: [number, number] = [0, 0];
    const draw = (t: 0 | 1): Card => ({ topic: pools[t][next[t]++ % pools[t].length]!, lit: false });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, crews, weight: crews.map((c) => (c.every((i) => o.seats[i]!.bot) && o.seats.some((x) => !x.bot) ? o.rules.arena : 1)), knots: crews.map(() => 0), team, agents: team.map((t) => ({ hand: Array.from({ length: o.rules.hand }, () => draw(t as 0 | 1)), points: 0, right: 0, given: 0, taken: 0 })), pools, next };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  camp: (s, i) => crewOf(s, i),
  active: () => true,
  check(s, i, raw) {
    const from = field(raw, "from"); if (from !== "mien" && from !== "autre") throw new RuleError("invalide");
    const hand = s.agents[from === "mien" ? i : partner(s, i)]!.hand, card = asIndex(field(raw, "card"), hand.length); if (from === "mien" && hand[card]!.lit) throw new RuleError("deja-eclairee");
    return { from, card };
  },
  demand(s, i, c) { const x = s.agents[c.from === "mien" ? i : partner(s, i)]!.hand[c.card]!; return { topic: x.topic.id, difficulty: levelOf(c.from === "autre" && !x.lit ? s.base + 1 : c.from === "autre" ? s.base - 1 : s.base) }; },
  bot(s, i, r) {
    const p = partner(s, i), lit = s.agents[p]!.hand.flatMap((x, k) => (x.lit ? [k] : [])), dark = s.agents[i]!.hand.flatMap((x, k) => (x.lit ? [] : [k]));
    if (lit.length && r.next() < 0.75) return { from: "autre", card: r.pick(lit) }; if (dark.length && r.next() < 0.85) return { from: "mien", card: r.pick(dark) }; return { from: "autre", card: r.int(0, s.agents[p]!.hand.length - 1) };
  },
  shares: (s, a, b) => crewOf(s, a) === crewOf(s, b),
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], took = new Set<number>(), gone: [number, number][] = [];
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const a = s.agents[m.seat]!, p = partner(prev, m.seat); if (!hit(m)) { ev.push({ k: "rate", s: m.seat }); continue; }
      a.right++; if (c.from === "mien") { const d = Math.round(s.r.own * m.strength); a.points += d; a.hand[c.card]!.lit = true; ev.push({ k: "eclaire", s: m.seat, o: p, n: d, t: c.card }); continue; }
      const lit = prev.agents[p]!.hand[c.card]!.lit, d = Math.round((lit ? s.r.lit : s.r.dark) * m.strength); a.points += d; a.taken++; took.add(m.seat); if (lit) s.agents[p]!.given++; gone.push([p, c.card]); ev.push({ k: lit ? "recoit" : "arrache", s: m.seat, o: p, n: d, t: c.card });
    }
    s.crews.forEach((c, k) => { if (c.length > 1 && c.every((i) => took.has(i))) { s.knots[k]!++; for (const i of c) s.agents[i]!.points += s.r.knot; ev.push({ k: "noue", s: c[0]!, o: c[1]!, n: s.r.knot }); } });
    // une leçon passée de l'autre côté laisse sa place à une nouvelle
    for (const [i, k] of gone) { const t = s.team[i] as 0 | 1; s.agents[i]!.hand[k] = { topic: s.pools[t][s.next[t]++ % s.pools[t].length]!, lit: false }; }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    if (s.variant === "ronde" && s.round % s.r.turn === 0) { for (const c of s.crews) { const h = c.map((i) => s.agents[i]!.hand); c.forEach((i, k) => { s.agents[i]!.hand = h[(k + 1) % c.length]!; }); } ev.push({ k: "ronde" }); }
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const show = (h: Card[]): CardView[] => h.map((x) => ({ topic: x.topic.label, subject: x.topic.subject, lit: x.lit })), p = seat === null ? null : partner(s, seat);
    return { round: s.round, rounds: s.rounds, mine: seat === null ? [] : show(s.agents[seat]!.hand), theirs: p === null ? [] : show(s.agents[p]!.hand), partner: p, crew: seat === null ? null : crewOf(s, seat), crews: s.crews.map((c, k) => ({ seats: [...c], points: total(s, k), knots: s.knots[k]!, links: sum(c.map((i) => s.agents[i]!.taken)) })), agents: s.agents.map((a) => ({ points: a.points, given: a.given, taken: a.taken })), turn: s.variant === "ronde" ? s.r.turn - ((s.round - 1) % s.r.turn) : 0 };
  },
};
function end(s: EchangeState): Outcome {
  const pts = s.crews.map((_, k) => total(s, k)), ranks = ranked(pts), some = Math.max(...pts) > 0;
  return { won: some, reason: some ? "corde" : "personne", results: s.agents.map((a, i) => { const k = crewOf(s, i), won = some && ranks[k] === 1; return { seat: i, won, rank: ranks[k]!, score: a.points, stars: won ? stars(1 + Number(s.knots[k]! > 0) + Number(a.given > 0 && a.taken > 1)) : some && pts[k]! > 0 && ranks[k]! <= Math.ceil(pts.length / 3) ? 1 : 0 }; }) };
}
