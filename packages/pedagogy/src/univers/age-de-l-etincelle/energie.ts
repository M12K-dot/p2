/**
 * La Crise énergétique (construction, coopératif). Garder la ville éclairée avec un budget d'énergie.
 *
 * Six quartiers demandent du courant, et la demande monte. Le moulin suit le vent, les miroirs
 * suivent le soleil, le barrage vide son lac et la pluie le remplit, le charbon donne toujours
 * mais enfume la ville. La météo de cette manche et de la suivante est affichée. On peut aussi
 * passer dans un quartier pour qu'il consomme moins. Ce qui reste va dans les jarres ; ce qui
 * manque éteint des quartiers, du moins vital au plus vital, et le moral baisse.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, equipe, place, r2, share, type Place } from "./commun";

export const EnergieRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(10).default(6),
  demand: z.number().min(0.3).max(2.5).default(1), rise: z.number().min(0).max(0.2).default(0.05), jars: z.int().min(0).max(20).default(6), stored: z.int().min(0).max(20).default(3),
  moral: z.int().min(4).max(30).default(12), shortMoral: z.int().min(3).max(20).default(8), smoke: z.int().min(2).max(10).default(4), coal: z.number().min(1).max(8).default(3.5), lake: z.int().min(2).max(20).default(8), save: z.number().min(0).max(1).default(0.6),
});
type R = z.infer<typeof EnergieRules>;
export const SOURCES = ["moulin", "miroirs", "barrage", "charbon"] as const;
/** Du moins vital au plus vital : c'est l'ordre dans lequel la lumière part. `[demande, moral perdu]`. */
export const QUARTIERS = ["marche", "ateliers", "maisons", "ecole", "puits", "hopital"] as const;
const NEED = [[1, 1], [1.5, 1], [1.5, 1], [1, 2], [1, 2], [1, 3]] as const;
export const CIEUX = ["soleil", "vent", "pluie", "nuage"] as const;
/** Force du moulin et des miroirs selon le ciel ; eau rendue au lac. */
const SKY = [{ wind: 1, sun: 3, rain: 0 }, { wind: 3.5, sun: 1.5, rain: 0 }, { wind: 1.5, sun: 0.5, rain: 3 }, { wind: 2, sun: 1, rain: 1 }] as const;
type Ville = { lit: boolean; dark: number };
export type EnergieState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; sky: number[]; topics: Topic[]; homes: Topic[]; quarters: Ville[]; stored: number; lake: number; smoke: number; moral: number; /** Effectif pour le partage. */ crew: number; agents: { given: number; right: number }[] };
export type EnergieChoice = { source: number } | { eco: number };
export type EnergieView = {
  round: number; rounds: number; sky: number; next: number | null; sources: (Place & { out: number; closed: boolean })[]; quarters: (Place & { need: number; cost: number; lit: boolean; dark: number })[];
  need: number; stored: number; jars: number; lake: number; lakeMax: number; smoke: number; smokeMax: number; moral: number; moralMax: number; save: number; agents: { given: number }[];
};
const grow = (s: EnergieState) => s.r.demand * (1 + s.r.rise * (s.round - 1)) * (s.variant === "longue-nuit" ? 1.12 : 1);
const need = (s: EnergieState, d: number) => r2(NEED[d]![0] * grow(s));
const closed = (s: EnergieState, k: number) => (k === 3 ? s.smoke >= s.r.smoke : k === 2 ? s.lake < 1 : false);
/** Ce que donne une bonne réponse, pour quatre joueurs. */
const out = (s: EnergieState, k: number) => { const w = SKY[s.sky[s.round - 1]!]!; return k === 0 ? w.wind : k === 1 ? (s.variant === "longue-nuit" ? w.sun * 0.6 : w.sun) : k === 2 ? Math.min(3, s.lake) : s.r.coal; };

export const energie: Engine<EnergieState, EnergieChoice, EnergieView, R> = {
  rules: EnergieRules, variants: ["classique", "longue-nuit"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, topics = drawTopics(o.topics, 10, r); let sky: number[] = [];
    // jamais deux fois de suite le même ciel
    for (let i = 0; i < rounds; i++) sky = [...sky, r.pick([0, 1, 2, 3].filter((x) => x !== sky[i - 1]))];
    const moral = o.short ? o.rules.shortMoral : o.rules.moral;
    return { r: { ...o.rules, moral }, variant: o.variant, base: o.difficulty, round: 1, rounds, sky, topics: topics.slice(0, 4), homes: topics.slice(4), quarters: QUARTIERS.map(() => ({ lit: true, dark: 0 })), stored: Math.min(o.rules.jars, o.rules.stored), lake: Math.ceil(o.rules.lake * 0.75), smoke: 0, moral, crew: equipe(o.seats, 0.25), agents: o.seats.map(() => ({ given: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    if (field(raw, "eco") !== undefined) return { eco: asIndex(field(raw, "eco"), 6) };
    const source = asIndex(field(raw, "source"), 4); if (closed(s, source)) throw new RuleError(source === 3 ? "trop-de-fumee" : "lac-vide");
    return { source };
  },
  demand: (s, _i, c) => ("eco" in c ? { topic: s.homes[c.eco]!.id, difficulty: levelOf(s.base - 1) } : { topic: s.topics[c.source]!.id, difficulty: s.base }),
  bot(s, _i, r) {
    if (r.next() < 0.12) return { eco: r.pick([1, 2]) };
    const w = [0, 1, 2, 3].map((k) => (closed(s, k) ? 0 : out(s, k) ** 1.6 * (k === 3 ? (s.smoke >= s.r.smoke - 1 ? 0.25 : 0.6) : k === 2 && s.lake < 4 ? 0.6 : 1))); let x = r.next() * sum(w);
    for (let k = 0; k < 4; k++) if ((x -= w[k]!) < 0) return { source: k };
    return { eco: 1 };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], k4 = share(s.crew), made = [0, 0, 0, 0], eco = QUARTIERS.map(() => 0), coal = moves.filter((m) => m.choice && "source" in m.choice && m.choice.source === 3 && hit(m)).length;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue; const ok = hit(m); if (ok) a.right++;
      if ("eco" in c) { if (ok) { eco[c.eco]! += m.strength * k4; a.given += 6; ev.push({ k: "economie", s: m.seat, t: c.eco }); } else ev.push({ k: "economie-ratee", s: m.seat, t: c.eco }); continue; }
      if (!ok) { ev.push({ k: "panne", s: m.seat, t: c.source }); continue; }
      const e = r2(out(prev, c.source) * m.strength * k4); made[c.source]! += e; a.given += Math.round(out(prev, c.source) * m.strength * 4); ev.push({ k: "courant", s: m.seat, t: c.source, n: e });
    }
    // le barrage ne donne que l'eau qu'il a
    made[2] = Math.min(made[2]!, prev.lake); s.lake = Math.min(s.r.lake, r2(s.lake - made[2]! + SKY[s.sky[s.round - 1]!]!.rain));
    if (coal * k4 >= 0.99) { s.smoke++; ev.push({ k: "fumee", n: s.smoke }); } else if (coal === 0 && s.smoke) s.smoke--;
    if (s.smoke >= s.r.smoke) { s.moral--; ev.push({ k: "etouffe" }); }
    const wants = QUARTIERS.map((_, d) => r2(need(prev, d) * (1 - s.r.save * Math.min(1, eco[d]!)))), total = r2(sum(made) + s.stored); let left = total;
    ev.push({ k: "bilan", n: r2(sum(made)), x: String(r2(sum(wants))) });
    for (let d = 5; d >= 0; d--) {
      const q = s.quarters[d]!, on = left >= wants[d]! - 0.05; if (on) { left = Math.max(0, r2(left - wants[d]!)); if (!q.lit) ev.push({ k: "rallume", t: d }); q.dark = 0; }
      else { q.dark++; s.moral -= NEED[d]![1]; ev.push({ k: "eteint", t: d, n: NEED[d]![1] }); }
      q.lit = on;
    }
    s.stored = Math.min(s.r.jars, r2(left)); if (s.quarters.every((q) => q.lit)) ev.push({ k: "tout-allume" });
    s.moral = Math.max(0, s.moral);
    if (s.moral === 0 || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return {
      round: s.round, rounds: s.rounds, sky: s.sky[s.round - 1]!, next: s.sky[s.round] ?? null, sources: s.topics.map((t, k) => ({ ...place(t), out: r2(out(s, k) * share(s.crew)), closed: closed(s, k) })),
      quarters: s.homes.map((t, d) => ({ ...place(t), need: need(s, d), cost: NEED[d]![1], lit: s.quarters[d]!.lit, dark: s.quarters[d]!.dark })), need: r2(sum(QUARTIERS.map((_, d) => need(s, d)))),
      stored: s.stored, jars: s.r.jars, lake: s.lake, lakeMax: s.r.lake, smoke: s.smoke, smokeMax: s.r.smoke, moral: s.moral, moralMax: s.r.moral, save: s.r.save, agents: s.agents.map((a) => ({ given: a.given })),
    };
  },
};
function end(s: EnergieState) {
  const won = s.moral > 0;
  return bilan({ reason: won ? "ville-eclairee" : "ville-dans-le-noir", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.moral >= s.r.moral * 0.6) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.round >= s.rounds - 1 && s.agents[i]!.right > 0 });
}
