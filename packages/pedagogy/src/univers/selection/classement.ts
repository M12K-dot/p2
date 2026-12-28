/**
 * Classement des Égos (ligue). Un rang public qui bouge après chaque match.
 *
 * Une échelle de dossards, visible de tous. À chaque match, on défie quelqu'un placé une, deux ou
 * trois places plus haut (plus haut, plus dur), dans la matière de sa place, ou on garde la sienne.
 * Une garde réussie tient contre tout le monde. Qui défie laisse sa place moins bien gardée. Un défi
 * juste mais repoussé donne de la pression : le suivant passe mieux. Les premiers sont qualifiés.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, stars } from "./commun";

export const ClassementRules = z.object({
  rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(8).default(5), share: z.number().min(0.1).max(0.6).default(0.3), press: z.int().min(0).max(4).default(2), hold: z.int().min(0).max(20).default(6), climb: z.int().min(0).max(20).default(5),
});
type R = z.infer<typeof ClassementRules>;
export type ClassementState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; order: number[]; start: number[]; press: number[]; points: number[]; right: number[]; topics: Topic[] };
export type ClassementChoice = { defi: number } | { garde: true };
export type ClassementView = { round: number; rounds: number; order: number[]; places: { topic: string; subject: string }[]; press: number[]; points: number[]; cut: number; mine: number | null; reach: number[]; moved: number[] };
const cutOf = (s: ClassementState) => Math.max(1, Math.round(s.order.length * s.r.share));

export const classement: Engine<ClassementState, ClassementChoice, ClassementView, R> = {
  rules: ClassementRules, variants: ["classique", "themes"], seats: { min: 4, max: 40, fill: 10 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, ids = r.shuffle(o.seats.map((_, i) => i));
    // on entre par le bas : les guerriers déjà là occupent le haut de l'échelle
    const order = [...ids.filter((i) => o.seats[i]!.bot), ...ids.filter((i) => !o.seats[i]!.bot)];
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, order, start: [...order], press: o.seats.map(() => 0), points: o.seats.map(() => 0), right: o.seats.map(() => 0), topics: drawTopics(o.topics, n, r) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (field(raw, "garde") === true) return { garde: true };
    const d = between(raw, "defi", 1, 3), at = s.order.indexOf(i);
    if (at - d < 0) throw new RuleError(at === 0 ? "deja-premier" : "trop-haut");
    return { defi: d };
  },
  demand(s, i, c) { const at = s.order.indexOf(i); return "garde" in c ? { topic: s.topics[at]!.id, difficulty: levelOf(s.base - 1) } : { topic: s.topics[at - c.defi]!.id, difficulty: levelOf(s.base + c.defi - 1) }; },
  bot(s, i, r) { const at = s.order.indexOf(i), x = r.next(); return at === 0 || x < (at < cutOf(s) ? 0.55 : 0.12) ? { garde: true } : { defi: Math.min(at, x < 0.6 ? 1 : x < 0.87 ? 2 : 3) }; },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), place = (i: number) => s.order.indexOf(i);
    for (const m of moves) if (m.choice && hit(m)) s.right[m.seat]!++;
    for (const m of moves) if (m.choice && "garde" in m.choice && !hit(m)) ev.push({ k: "loupe", s: m.seat });
    // du haut vers le bas ; deux challengers justes sur la même place : le plus fort passe d'abord
    prev.order.forEach((d, p) => {
      const rush = moves.filter((m) => m.choice && "defi" in m.choice && prev.order.indexOf(m.seat) - m.choice.defi === p), good = rush.filter(hit).sort((a, b) => b.strength + s.press[b.seat]! - a.strength - s.press[a.seat]! || prev.order.indexOf(a.seat) - prev.order.indexOf(b.seat)), g = by.get(d), holds = !!g?.choice && hit(g), guard = holds ? ("garde" in g.choice! ? 9 : 1) : 0;
      for (const m of rush) if (!hit(m)) { ev.push({ k: "defi-rate", s: m.seat, o: d }); }
      if (!rush.length) { if (guard === 9) s.points[d]! += Math.round(s.r.hold / 2); return; }
      let taken = false;
      for (const m of good) {
        if (!taken && 1 + s.press[m.seat]! > guard && place(m.seat) > place(d)) {
          const a = place(m.seat), b = place(d); s.order[b] = m.seat; s.order[a] = d; taken = true; s.press[m.seat] = 0; s.points[m.seat]! += s.r.climb * (a - b); ev.push({ k: "depasse", s: m.seat, o: d, n: b + 1, t: a - b });
        } else { s.press[m.seat] = clamp(s.press[m.seat]! + 1, 0, s.r.press); ev.push({ k: taken ? "devance" : "repousse", s: m.seat, o: d }); }
      }
      if (guard === 9 && !taken) { s.points[d]! += s.r.hold; ev.push({ k: "tient", s: d, n: rush.length }); }
    });
    // sa place rapporte à qui a réussi quelque chose dans la manche
    s.order.forEach((i, p) => { const m = by.get(i); if (m?.choice && hit(m)) s.points[i]! += Math.max(0, cutOf(s) + 1 - p); });
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++; if (s.variant === "themes") { s.topics = r.shuffle(s.topics); ev.push({ k: "themes" }); }
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const at = seat === null ? null : s.order.indexOf(seat);
    return { round: s.round, rounds: s.rounds, order: [...s.order], places: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), press: [...s.press], points: [...s.points], cut: cutOf(s), mine: at, reach: at === null ? [] : [1, 2, 3].filter((d) => at - d >= 0), moved: s.order.map((i, p) => s.start.indexOf(i) - p) };
  },
};

function end(s: ClassementState): Outcome {
  const cut = cutOf(s);
  return { won: true, reason: "classement-ferme", results: s.points.map((pts, i) => { const p = s.order.indexOf(i), won = p < cut; return { seat: i, won, rank: p + 1, score: pts + 4 * s.right[i]!, stars: stars(won, s.right[i]! >= s.rounds * 0.6, p === 0 && s.right[i]! > 0) }; }) };
}
