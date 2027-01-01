/**
 * L'Industrialisation (gestion, un bien commun). Produire sans vider la vallée.
 *
 * Chacun a son atelier, mais la forêt et la rivière sont à tous. On produit en douceur ou à plein
 * régime, on replante, on améliore son filtre. La nature repousse d'autant mieux qu'il en reste.
 * Si la forêt ou la rivière s'épuise, tout le monde perd ; si la vallée a ses biens à la fin, tout
 * le monde gagne, et l'on compare les ateliers.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, equipe, flag, place, r2, share, type Place } from "./commun";

export const IndustrieRules = z.object({
  rounds: z.int().min(6).max(16).default(11), shortRounds: z.int().min(5).max(10).default(7), quota: z.number().min(4).max(200).default(62), shortQuota: z.number().min(4).max(200).default(43),
  soft: z.number().min(0.5).max(5).default(2), hardOut: z.number().min(1).max(10).default(4), wood: z.number().min(0).max(30).default(3), water: z.number().min(0).max(30).default(3), regrow: z.number().min(0).max(0.6).default(0.22), plant: z.number().min(1).max(30).default(9), filter: z.number().min(0).max(0.6).default(0.3),
});
type R = z.infer<typeof IndustrieRules>;
type Shop = { goods: number; filter: number; right: number; care: number };
export type IndustrieState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; forest: number; river: number; /** Effectif pour le partage. */ crew: number; shops: Shop[] };
export type IndustrieChoice = { produire: "doux" | "fort" } | { replanter: true } | { filtrer: true };
export type IndustrieView = {
  round: number; rounds: number; forest: number; river: number; quota: number; made: number; /** Ce que coûte à la nature une manche douce, puis à plein régime, avec le filtre du joueur. */ cost: { soft: [number, number]; hard: [number, number] }; soft: number; hard: number; plant: number; filterMax: number;
  jobs: { doux: Place; fort: Place; replanter: Place; filtrer: Place }; mine: number | null; shops: { goods: number; filter: number; care: number }[];
};
const FILTER_MAX = 3;
const quota = (s: IndustrieState) => (s.rounds <= s.r.shortRounds && s.r.shortRounds < s.r.rounds ? s.r.shortQuota : s.r.quota);
const made = (s: IndustrieState) => r2(sum(s.shops.map((x) => x.goods)) * share(s.crew));
/** Bois et eau pris par une bonne réponse. À plein régime : deux fois plus de biens, trois fois plus de dégâts. */
const toll = (s: IndustrieState, i: number, hard: boolean): [number, number] => { const k = share(s.crew) * (hard ? 3 : 1), clean = (1 - s.r.filter) ** s.shops[i]!.filter; return [r2(s.r.wood * k * clean), r2(s.r.water * k * clean * (s.variant === "riviere-fragile" ? 1.3 : 1))]; };
const grow = (s: IndustrieState, x: number) => Math.min(100, r2(x + s.r.regrow * x * (1 - x / 100)));

export const industrie: Engine<IndustrieState, IndustrieChoice, IndustrieView, R> = {
  rules: IndustrieRules, variants: ["classique", "riviere-fragile"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) { const r = new Rng(o.seed); return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, 4, r), forest: 80, river: 80, crew: equipe(o.seats), shops: o.seats.map(() => ({ goods: 0, filter: 0, right: 0, care: 0 })) }; },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (flag(raw, "replanter")) return { replanter: true };
    if (flag(raw, "filtrer")) { if (s.shops[i]!.filter >= FILTER_MAX) throw new RuleError("filtre-au-mieux"); return { filtrer: true }; }
    const how = field(raw, "produire"); if (how !== "doux" && how !== "fort") throw new RuleError("invalide"); return { produire: how };
  },
  demand: (s, _i, c) => ("replanter" in c ? { topic: s.topics[2]!.id, difficulty: levelOf(s.base - 1) } : "filtrer" in c ? { topic: s.topics[3]!.id, difficulty: s.base } : { topic: s.topics[c.produire === "fort" ? 1 : 0]!.id, difficulty: levelOf(s.base + (c.produire === "fort" ? 1 : 0)) }),
  bot(s, i, r) {
    const low = Math.min(s.forest, s.river), x = r.next(), late = s.round >= s.rounds - 1, need = made(s) < (quota(s) * s.round) / s.rounds;
    if (low < 35 && !late && x < 0.6) return { replanter: true };
    if (s.shops[i]!.filter < 2 && s.round <= s.rounds / 2 && x < 0.25) return { filtrer: true };
    if (low > 50 && (need || late) && x < 0.62) return { produire: "fort" };
    return low < 22 ? { replanter: true } : { produire: "doux" };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const c = m.choice, x = s.shops[m.seat]!; if (!c) continue; const ok = hit(m); if (ok) x.right++;
      if ("produire" in c) { const hard = c.produire === "fort"; if (!ok) { ev.push({ k: "arret", s: m.seat }); continue; } const n = r2((hard ? s.r.hardOut : s.r.soft) * m.strength), [w, e] = toll(prev, m.seat, hard); x.goods = r2(x.goods + n); s.forest = r2(s.forest - w); s.river = r2(s.river - e); ev.push({ k: hard ? "fort" : "doux", s: m.seat, n }); }
      else if ("replanter" in c) { if (!ok) { ev.push({ k: "plant-rate", s: m.seat }); continue; } const n = s.r.plant * m.strength * share(s.crew); s.forest = Math.min(100, r2(s.forest + n)); s.river = Math.min(100, r2(s.river + n * 0.7)); x.care++; ev.push({ k: "plante", s: m.seat, n: Math.round(n) }); }
      else if (!ok) ev.push({ k: "filtre-rate", s: m.seat }); else { x.filter = Math.min(FILTER_MAX, x.filter + 1); x.care++; ev.push({ k: "filtre", s: m.seat, n: x.filter }); }
    }
    if (s.forest <= 0 || s.river <= 0) { const which = s.forest <= 0 ? 0 : 1; s.forest = Math.max(0, s.forest); s.river = Math.max(0, s.river); ev.push({ k: "epuise", t: which }); return { state: s, events: ev, outcome: end(s, which ? "riviere-morte" : "foret-rasee") }; }
    const before = Math.min(s.forest, s.river); s.forest = grow(s, s.forest); s.river = grow(s, s.river); ev.push({ k: "repousse", n: Math.round(Math.min(s.forest, s.river) - before) }); if (Math.min(s.forest, s.river) < 25) ev.push({ k: "alerte", t: s.forest < s.river ? 0 : 1 });
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, made(s) >= quota(s) - 0.01 ? "vallee-prospere" : "vallee-manque") };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const i = seat ?? 0, [doux, fort, replanter, filtrer] = s.topics.map(place) as [Place, Place, Place, Place];
    return { round: s.round, rounds: s.rounds, forest: s.forest, river: s.river, quota: quota(s), made: made(s), cost: { soft: toll(s, i, false), hard: toll(s, i, true) }, soft: s.r.soft, hard: s.r.hardOut, plant: r2(s.r.plant * share(s.crew)), filterMax: FILTER_MAX, jobs: { doux, fort, replanter, filtrer }, mine: seat, shops: s.shops.map((x) => ({ goods: x.goods, filter: x.filter, care: x.care })) };
  },
};
function end(s: IndustrieState, reason: string) {
  const won = reason === "vallee-prospere", best = Math.max(...s.shops.map((x) => x.goods));
  return bilan({ reason, scores: s.shops.map((x) => x.goods * 2 + x.care * 3), won: () => won, more: (i) => Number(s.shops[i]!.goods >= best * 0.8 || s.shops[i]!.care >= 3) + Number(Math.min(s.forest, s.river) >= 45), close: (i) => reason === "vallee-manque" && made(s) >= quota(s) * 0.75 && s.shops[i]!.right > 0 });
}
