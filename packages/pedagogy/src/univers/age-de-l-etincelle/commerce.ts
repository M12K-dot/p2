/**
 * Le Commerce des civilisations (échange, chacun sa merveille). Personne ne produit tout.
 *
 * Chaque civilisation sait faire un seul bien sur cinq. On affiche une offre que tout le monde
 * voit : si quelqu'un affiche l'offre inverse la même manche, l'échange se fait, deux contre deux,
 * et les deux y gagnent un point de renom. Sans partenaire, il reste le comptoir, bien moins
 * généreux. Les biens réunis deviennent les étages d'une merveille.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, flag, place, type Place } from "./commun";

export const CommerceRules = z.object({
  rounds: z.int().min(7).max(20).default(14), shortRounds: z.int().min(6).max(12).default(10),
  yield: z.int().min(1).max(8).default(5), deal: z.int().min(1).max(5).default(3), renown: z.int().min(0).max(6).default(1), stagePoints: z.int().min(1).max(20).default(5),
});
type R = z.infer<typeof CommerceRules>;
/** blé, tissu, cuivre, sel, verre */
export const BIENS = 5;
/** Par étage : combien de biens différents, et combien de chaque. */
const COST = [[3, 1], [4, 1], [5, 1], [5, 1]] as const;
type Trader = { good: number; stock: number[]; stage: number; points: number; deals: number };
export type CommerceState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; traders: Trader[] };
export type CommerceChoice = { produire: true } | { batir: true } | { donne: number; veut: number };
export type CommerceView = {
  round: number; rounds: number; goods: Place[]; deal: number; /** Ce que le comptoir demande pour un bien. */ counter: number; yield: number; worth: number; /** Prochain étage : biens différents, quantité de chacun. */ need: [number, number] | null; ready: boolean;
  mine: number | null; traders: { good: number; stock: number[]; stage: number; points: number; deals: number }[];
};
const counter = (s: CommerceState) => (s.variant === "mer-agitee" ? 3 : 2);
/** Les biens qu'on poserait pour l'étage suivant : les plus nombreux d'abord. null : il en manque. */
function bill(t: Trader): number[] | null {
  const c = COST[t.stage]; if (!c) return null;
  const pick = [0, 1, 2, 3, 4].filter((g) => t.stock[g]! >= c[1]).sort((a, b) => t.stock[b]! - t.stock[a]! || a - b).slice(0, c[0]);
  return pick.length === c[0] ? pick : null;
}
const missing = (t: Trader) => { const c = COST[Math.min(t.stage, 3)]!; return [0, 1, 2, 3, 4].filter((g) => g !== t.good && t.stock[g]! < c[1]); };

export const commerce: Engine<CommerceState, CommerceChoice, CommerceView, R> = {
  rules: CommerceRules, variants: ["classique", "mer-agitee"], seats: { min: 1, max: 40, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), first = r.int(0, 4);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, BIENS, r), traders: o.seats.map((_, i) => { const good = (first + i) % 5; return { good, stock: [0, 1, 2, 3, 4].map((g) => (g === good ? 3 : g === (good + 2) % 5 ? 1 : 0)), stage: 0, points: 0, deals: 0 }; }) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const t = s.traders[i]!; if (flag(raw, "produire")) return { produire: true };
    if (flag(raw, "batir")) { if (t.stage >= 4 || !bill(t)) throw new RuleError("manque-biens"); return { batir: true }; }
    const donne = asIndex(field(raw, "donne"), 5), veut = asIndex(field(raw, "veut"), 5); if (donne === veut || t.stock[donne]! < Math.min(s.r.deal, counter(s))) throw new RuleError("troc-impossible");
    return { donne, veut };
  },
  demand: (s, i, c) => ("batir" in c ? { topic: null, difficulty: levelOf(s.base + 1) } : { topic: s.topics["veut" in c ? c.veut : s.traders[i]!.good]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const t = s.traders[i]!; if (t.stage < 4 && bill(t)) return { batir: true };
    const give = [0, 1, 2, 3, 4].filter((g) => t.stock[g]! >= Math.max(s.r.deal, counter(s)) && (g === t.good || t.stock[g]! >= s.r.deal + COST[Math.min(3, t.stage)]![1])).sort((a, b) => t.stock[b]! - t.stock[a]!), want = missing(t);
    if (!give.length || !want.length) return { produire: true };
    // il demande de préférence à une civilisation qui manque de ce qu'il a
    const w = want.map((g) => 0.4 + s.traders.filter((x, k) => k !== i && x.good === g && x.stock[g]! >= s.r.deal && x.stock[give[0]!]! === 0).length * 1.5); let x = r.next() * sum(w);
    for (let k = 0; k < want.length; k++) if ((x -= w[k]!) < 0) return { donne: give[0]!, veut: want[k]! };
    return { donne: give[0]!, veut: want[0]! };
  },
  /** Le marché est public : c'est ainsi qu'on trouve un partenaire. */
  shares: () => true,
  /** Chacun joue pour soi : les autres n'attendent pas ta réponse. */
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], done = new Set<number>(), offers = moves.filter((m) => m.choice && "donne" in m.choice), able = (m: (typeof moves)[number], n: number) => prev.traders[m.seat]!.stock[(m.choice as { donne: number }).donne]! >= n;
    for (const m of moves) {
      const c = m.choice, t = s.traders[m.seat]!; if (!c || "donne" in c) continue;
      if ("produire" in c) { const n = hit(m) ? Math.max(1, Math.round(s.r.yield * m.strength)) : 0; if (n) { t.stock[t.good]! += n; ev.push({ k: "produit", s: m.seat, t: t.good, n }); } else ev.push({ k: "produit-rate", s: m.seat }); continue; }
      if (!hit(m)) { ev.push({ k: "batit-rate", s: m.seat }); continue; }
      const c2 = COST[t.stage]!; for (const g of bill(t)!) t.stock[g]! -= c2[1]; t.stage++; t.points += s.r.stagePoints * t.stage; ev.push({ k: "etage", s: m.seat, t: t.stage, n: s.r.stagePoints * t.stage });
    }
    // deux offres qui se répondent, et deux réponses justes : l'échange se fait
    for (const a of offers) {
      const ca = a.choice as { donne: number; veut: number }; if (done.has(a.seat)) continue;
      if (!hit(a)) { done.add(a.seat); ev.push({ k: "offre-ratee", s: a.seat }); continue; }
      const b = offers.find((x) => x.seat !== a.seat && !done.has(x.seat) && hit(x) && able(x, s.r.deal) && (x.choice as { donne: number }).donne === ca.veut && (x.choice as { veut: number }).veut === ca.donne);
      if (b && able(a, s.r.deal)) {
        const A = s.traders[a.seat]!, B = s.traders[b.seat]!; A.stock[ca.donne]! -= s.r.deal; B.stock[ca.donne]! += s.r.deal; B.stock[ca.veut]! -= s.r.deal; A.stock[ca.veut]! += s.r.deal; A.points += s.r.renown; B.points += s.r.renown; A.deals++; B.deals++;
        done.add(a.seat); done.add(b.seat); ev.push({ k: "echange", s: a.seat, o: b.seat, t: ca.donne, n: ca.veut });
      }
    }
    for (const a of offers) if (!done.has(a.seat)) { const c = a.choice as { donne: number; veut: number }, t = s.traders[a.seat]!; if (t.stock[c.donne]! >= counter(s)) { t.stock[c.donne]! -= counter(s); t.stock[c.veut]!++; ev.push({ k: "comptoir", s: a.seat, t: c.donne, n: c.veut }); } else ev.push({ k: "sans-preneur", s: a.seat }); }
    if (s.traders.some((t) => t.stage >= 4) || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const t = seat === null ? null : s.traders[seat]!, c = t ? COST[t.stage] : undefined;
    return { round: s.round, rounds: s.rounds, goods: s.topics.map(place), deal: s.r.deal, counter: counter(s), yield: s.r.yield, worth: t ? s.r.stagePoints * (t.stage + 1) : s.r.stagePoints, need: c ? [c[0], c[1]] : null, ready: !!t && !!bill(t), mine: seat, traders: s.traders.map((x) => ({ ...x, stock: [...x.stock] })) };
  },
};
function end(s: CommerceState) {
  // ce qui reste en réserve départage : cinq biens différents valent un point
  const pts = s.traders.map((t) => t.points + Math.min(...t.stock)), best = Math.max(...pts), top = s.traders.some((t) => t.stage >= 4);
  return bilan({ reason: best === 0 ? "ports-vides" : top ? "merveille-finie" : "merveille-haute", scores: pts, won: (i) => best > 0 && pts[i] === best, more: (i) => Number(s.traders[i]!.stage >= 3) + Number(s.traders[i]!.deals >= 3), close: (i) => pts[i]! > 0 && pts[i]! >= best * 0.7 });
}
