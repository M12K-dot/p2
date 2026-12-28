/**
 * Le Marché des inventions (économie, chacun pour soi). Inventer, vendre ses plans, suivre les cours.
 *
 * Quatre domaines, quatre cours affichés. Étudier un domaine finit par donner un plan ; la première
 * personne à le dessiner en devient l'auteur et touche une part chaque fois que quelqu'un d'autre
 * s'en sert. On peut aussi acheter un plan. Fabriquer rapporte le cours du jour, mais plus on est
 * nombreux sur un domaine, plus son cours baisse. Les jetons n'existent que dans la partie.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, place, r2, share, type Place } from "./commun";

export const MarcheRules = z.object({
  rounds: z.int().min(6).max(18).default(12), shortRounds: z.int().min(5).max(12).default(8), purse: z.int().min(0).max(40).default(6),
  studies: z.number().min(0.5).max(5).default(2), price: z.int().min(1).max(40).default(7), royalty: z.int().min(0).max(10).default(2), low: z.int().min(1).max(20).default(3), high: z.int().min(4).max(60).default(14), glut: z.number().min(0).max(6).default(1.6), patent: z.int().min(0).max(30).default(4),
});
type R = z.infer<typeof MarcheRules>;
export const DOMAINES = 4;
type Maker = { tokens: number; study: number[]; plan: boolean[]; right: number; made: number };
export type MarcheState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; /** Quatre leçons pour étudier, quatre autres pour fabriquer : on ne rejoue pas toujours la même. */ topics: Topic[]; quote: number[]; /** Variation annoncée pour la manche suivante. */ trend: number[]; author: (number | null)[]; seed: number; makers: Maker[] };
export type MarcheChoice = { etudier: number } | { acheter: number } | { fabriquer: number };
export type MarcheView = {
  round: number; rounds: number; price: number; royalty: number; patent: number; low: number; high: number; fields: (Place & { quote: number; trend: number; author: number | null })[];
  mine: { study: number[]; plan: boolean[]; tokens: number; need: number } | null; makers: { tokens: number; plans: number; patents: number }[];
};
const drift = (s: MarcheState, round: number) => { const r = new Rng(s.seed * 17 + round * 7919), k = s.variant === "cours-fous" ? 2 : 1; return s.quote.map((_, d) => Math.round((r.next() * 2 - 1) * 2.4 * k + Math.sin(round * 0.9 + d * 1.7) * 1.2 * k)); };

export const marche: Engine<MarcheState, MarcheChoice, MarcheView, R> = {
  rules: MarcheRules, variants: ["classique", "cours-fous"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), s: MarcheState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, DOMAINES * 2, r), quote: Array.from({ length: DOMAINES }, () => r.int(6, 10)), trend: [], author: [null, null, null, null], seed: r.int(1, 1e6), makers: o.seats.map(() => ({ tokens: o.rules.purse, study: [0, 0, 0, 0], plan: [false, false, false, false], right: 0, made: 0 })) };
    s.trend = drift(s, 1); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const m = s.makers[i]!, k = (["etudier", "acheter", "fabriquer"] as const).find((x) => field(raw, x) !== undefined); if (!k) throw new RuleError("invalide"); const d = asIndex(field(raw, k), DOMAINES);
    if (k === "fabriquer") { if (!m.plan[d]) throw new RuleError("sans-plan"); } else if (m.plan[d]) throw new RuleError("plan-deja-la");
    if (k === "acheter") { if (s.author[d] === null) throw new RuleError("plan-inconnu"); if (m.tokens < s.r.price) throw new RuleError("pas-assez-de-jetons"); }
    return { [k]: d } as MarcheChoice;
  },
  demand: (s, _i, c) => { const d = Object.values(c)[0] as number; return { topic: s.topics["fabriquer" in c ? d + DOMAINES : d]!.id, difficulty: levelOf(s.base - ("acheter" in c ? 1 : 0)) }; },
  bot(s, i, r) {
    const m = s.makers[i]!, left = s.rounds - s.round, own = [0, 1, 2, 3].filter((d) => m.plan[d]), price = (d: number) => s.quote[d]! + s.trend[d]! * 0.5 + (r.next() - 0.5) * 3 - (s.author[d] === null || s.author[d] === i ? 0 : s.r.royalty);
    const best = [...own].sort((a, b) => price(b) - price(a))[0], other = [0, 1, 2, 3].filter((d) => !m.plan[d]);
    const buy = other.filter((d) => s.author[d] !== null && m.tokens >= s.r.price + 1 && s.quote[d]! >= 7); if (buy.length && left >= 3 && own.length < 2 && r.next() < 0.45) return { acheter: r.pick(buy) };
    if (best !== undefined && (own.length >= 2 || left < 3 || r.next() < 0.62)) return { fabriquer: best };
    if (!other.length) return { fabriquer: best! };
    return { etudier: [...other].sort((a, b) => m.study[b]! * 3 + (s.author[b] === null ? 2 : 0) + s.quote[b]! * 0.3 - (m.study[a]! * 3 + (s.author[a] === null ? 2 : 0) + s.quote[a]! * 0.3) + (r.next() - 0.5) * 3)[0]! };
  },
  shares: () => false,
  /** Chacun joue pour soi : les autres n'attendent pas ta réponse. */
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], found = new Map<number, number[]>(), made = [0, 0, 0, 0];
    for (const m of moves) {
      const c = m.choice, x = s.makers[m.seat]!; if (!c) continue; const ok = hit(m), d = Object.values(c)[0] as number; if (ok) x.right++;
      if ("etudier" in c) {
        if (!ok) { ev.push({ k: "etude-ratee", s: m.seat }); continue; } x.study[d] = r2(x.study[d]! + m.strength);
        if (x.study[d]! >= s.r.studies - 0.01) { x.plan[d] = true; found.set(d, [...(found.get(d) ?? []), m.seat]); ev.push({ k: "plan", s: m.seat, t: d }); } else ev.push({ k: "etude", s: m.seat, t: d });
      } else if ("acheter" in c) {
        if (!ok) { ev.push({ k: "achat-rate", s: m.seat }); continue; } const a = prev.author[d]!; x.tokens -= s.r.price; x.plan[d] = true; s.makers[a]!.tokens += Math.ceil(s.r.price / 2); ev.push({ k: "achat", s: m.seat, o: a, t: d, n: s.r.price });
      } else {
        if (!ok) { ev.push({ k: "invendu", s: m.seat }); continue; } const a = prev.author[d]!, due = a === null || a === m.seat ? 0 : Math.min(s.r.royalty, prev.quote[d]!), gain = Math.max(1, Math.round(prev.quote[d]! * m.strength) - due); x.tokens += gain; x.made++; made[d]!++; ev.push({ k: "vente", s: m.seat, t: d, n: gain });
        if (due && a !== null) { s.makers[a]!.tokens += due; ev.push({ k: "droits", s: a, t: d, n: due }); }
      }
    }
    // dessiné la même manche par plusieurs : l'auteur est celui qui a le moins de jetons
    for (const [d, who] of found) if (s.author[d] === null) { const a = [...who].sort((x, y) => s.makers[x]!.tokens - s.makers[y]!.tokens || x - y)[0]!; s.author[d] = a; s.makers[a]!.tokens += s.r.patent; ev.push({ k: "auteur", s: a, t: d, n: s.r.patent }); }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    // les cours bougent : la tendance annoncée, moins l'affluence
    const k = share(s.makers.length); s.quote = s.quote.map((q, d) => clamp(Math.round(q + s.trend[d]! - made[d]! * k * s.r.glut + (made[d] ? 0 : 1)), s.r.low, s.r.high)); s.round++; s.trend = drift(s, s.round); ev.push({ k: "cours" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const m = seat === null ? null : s.makers[seat]!;
    return { round: s.round, rounds: s.rounds, price: s.r.price, royalty: s.r.royalty, patent: s.r.patent, low: s.r.low, high: s.r.high, fields: s.quote.map((_, d) => ({ ...place(s.topics[m?.plan[d] ? d + DOMAINES : d]!), quote: s.quote[d]!, trend: Math.sign(s.trend[d]!), author: s.author[d]! })), mine: m && { study: [...m.study], plan: [...m.plan], tokens: m.tokens, need: s.r.studies }, makers: s.makers.map((x, i) => ({ tokens: x.tokens, plans: x.plan.filter(Boolean).length, patents: s.author.filter((a) => a === i).length })) };
  },
};
function end(s: MarcheState) {
  const pts = s.makers.map((m) => (m.right ? m.tokens : 0)), best = Math.max(...pts);
  return bilan({ reason: best <= 0 ? "marche-desert" : s.author.every((a) => a !== null) ? "marche-florissant" : "marche-ferme", scores: pts, won: (i) => best > 0 && pts[i] === best, more: (i) => Number(s.author.includes(i)) + Number(sum(s.makers[i]!.plan.map(Number)) >= 2), close: (i) => pts[i]! > 0 && pts[i]! >= best * 0.75 });
}
