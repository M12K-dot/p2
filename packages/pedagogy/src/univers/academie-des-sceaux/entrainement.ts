/**
 * Entraînement des Exorcistes (combat, chacun à son poste). Maître Obam et un mannequin de paille aux
 * cinq points marqués. Chaque point est une leçon : il faut les fermer tous avant la fin de la séance.
 *
 * Le geste lent ferme un point à moitié, le geste vif d'un coup, avec une question plus dure. Rater ne
 * coûte rien et sert à quelque chose : le maître marque ce point d'un ruban, et le réussir ensuite
 * vaut double. Un point fermé mûrit ; le refaire trois manches plus tard l'ancre pour de bon.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { stars } from "./souffle";

export const EntrainementRules = z.object({
  rounds: z.int().min(6).max(18).default(10), shortRounds: z.int().min(4).max(12).default(6), points: z.int().min(3).max(6).default(5), shortPoints: z.int().min(2).max(5).default(3), /** Manches avant qu'un point fermé puisse s'ancrer. */ ripe: z.int().min(1).max(5).default(3),
  slow: z.int().min(1).max(20).default(5), quick: z.int().min(1).max(30).default(9), weak: z.number().min(1).max(4).default(2), anchor: z.int().min(0).max(30).default(10),
});
type R = z.infer<typeof EntrainementRules>;
type Spot = { left: number; weak: boolean; /** Manche où il s'est fermé. */ shut: number | null; anchored: boolean };
type Agent = { spots: Spot[]; points: number; right: number; beaten: number };
export type EntrainementState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; agents: Agent[] };
export type EntrainementChoice = { spot: number; way: "lent" | "vif" | "ancrer" };
export type EntrainementView = { round: number; rounds: number; ripe: number; spots: { topic: string; subject: string; left: number; weak: boolean; anchored: boolean; ripeIn: number | null; open: boolean }[]; agents: { points: number; shut: number; anchored: number }[]; total: number };
const ripeIn = (s: EntrainementState, x: Spot) => (x.shut === null || x.anchored ? null : Math.max(0, x.shut + s.r.ripe - s.round));
/** En « regard du maître », il ne montre que deux points : les rubans d'abord, puis les moins avancés. */
const shown = (s: EntrainementState, i: number): number[] => {
  const all = s.agents[i]!.spots.map((x, k) => ({ x, k })).filter(({ x }) => x.left > 0 || ripeIn(s, x) === 0); if (s.variant !== "regard" || all.length < 3) return all.map((q) => q.k);
  return all.sort((a, b) => Number(b.x.weak) - Number(a.x.weak) || b.x.left - a.x.left || ((a.k + s.round) % 5) - ((b.k + s.round) % 5)).slice(0, 2).map((q) => q.k);
};

export const entrainement: Engine<EntrainementState, EntrainementChoice, EntrainementView, R> = {
  rules: EntrainementRules, variants: ["mannequin", "regard"], seats: { min: 1, max: 40, fill: 1 }, teams: 0,
  setup(o) { const r = new Rng(o.seed), n = o.short ? o.rules.shortPoints : o.rules.points; return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, n, r), agents: o.seats.map(() => ({ spots: Array.from({ length: n }, () => ({ left: 2, weak: false, shut: null, anchored: false })), points: 0, right: 0, beaten: 0 })) }; },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  camp: () => null,
  active: (s, i) => shown(s, i).length > 0,
  check(s, i, raw) {
    const spot = asIndex(field(raw, "spot"), s.topics.length), way = field(raw, "way"), x = s.agents[i]!.spots[spot]!; if (way !== "lent" && way !== "vif" && way !== "ancrer") throw new RuleError("invalide");
    if (way === "ancrer") { if (x.left > 0 || x.anchored) throw new RuleError("invalide"); if (ripeIn(s, x)! > 0) throw new RuleError("pas-mur"); } else if (x.left <= 0) throw new RuleError("deja-ferme");
    if (!shown(s, i).includes(spot)) throw new RuleError("pas-montre"); return { spot, way };
  },
  demand: (s, _i, c) => ({ topic: s.topics[c.spot]!.id, difficulty: levelOf(c.way === "vif" ? s.base + 1 : c.way === "lent" ? s.base - 1 : s.base) }),
  bot(s, i, r) { const l = shown(s, i), a = s.agents[i]!, open = l.filter((k) => a.spots[k]!.left > 0), left = s.rounds - s.round + 1; const weak = open.filter((k) => a.spots[k]!.weak), k = weak.length && r.next() < 0.6 ? r.pick(weak) : open.length ? r.pick(open) : r.pick(l); return a.spots[k]!.left > 0 ? { spot: k, way: a.spots[k]!.left === 1 ? "lent" : left < open.length * 2 + 2 || r.next() < 0.5 ? "vif" : "lent" } : { spot: k, way: "ancrer" }; },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const a = s.agents[m.seat]!, x = a.spots[c.spot]!;
      // rater ne coûte rien : le maître noue un ruban là où il faudra revenir
      if (!hit(m)) { const neuf = !x.weak && x.left > 0; if (neuf) x.weak = true; ev.push({ k: "rate", s: m.seat, t: c.spot }); if (neuf) ev.push({ k: "ruban", s: m.seat, t: c.spot }); continue; }
      a.right++; if (c.way === "ancrer") { x.anchored = true; a.points += Math.round(s.r.anchor * m.strength); ev.push({ k: "ancre", s: m.seat, t: c.spot, n: Math.round(s.r.anchor * m.strength) }); continue; }
      const d = Math.round((c.way === "vif" ? s.r.quick : s.r.slow) * m.strength * (x.weak ? s.r.weak : 1)); a.points += d; x.left = Math.max(0, x.left - (c.way === "vif" ? 2 : 1)); ev.push({ k: c.way, s: m.seat, t: c.spot, n: d });
      if (!x.left) { x.shut = s.round; if (x.weak) { a.beaten++; x.weak = false; ev.push({ k: "faiblesse-vaincue", s: m.seat, t: c.spot }); } else ev.push({ k: "ferme", s: m.seat, t: c.spot }); }
    }
    s.round++; const idle = s.agents.every((a) => a.spots.every((x) => x.anchored));
    if (s.round > s.rounds || idle) { s.round = Math.min(s.round, s.rounds); return { state: s, events: ev, outcome: end(s) }; }
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const l = seat === null ? [] : shown(s, seat), me = seat === null ? null : s.agents[seat]!;
    return { round: s.round, rounds: s.rounds, ripe: s.r.ripe, spots: s.topics.map((t, k) => { const x = me?.spots[k]; return { topic: t.label, subject: t.subject, left: x?.left ?? 2, weak: x?.weak ?? false, anchored: x?.anchored ?? false, ripeIn: x ? ripeIn(s, x) : null, open: l.includes(k) }; }), agents: s.agents.map((a) => ({ points: a.points, shut: a.spots.filter((x) => x.left === 0).length, anchored: a.spots.filter((x) => x.anchored).length })), total: s.topics.length };
  },
};
/** Chacun réussit ou non sa propre séance ; le classement ne dit que le rythme. */
function end(s: EntrainementState): Outcome {
  const ranks = ranked(s.agents.map((a) => a.points)), won = s.agents.map((a) => a.spots.every((x) => x.left === 0));
  return { won: won.some(Boolean), reason: won.some(Boolean) ? "seance-tenue" : "seance-courte", results: s.agents.map((a, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score: a.points, stars: won[i] ? stars(1 + Number(a.spots.some((x) => x.anchored)) + Number(a.beaten > 0 || a.spots.filter((x) => x.anchored).length > 1)) : a.right > 0 && a.spots.filter((x) => x.left === 0).length * 2 > s.topics.length ? 1 : 0 })) };
}
