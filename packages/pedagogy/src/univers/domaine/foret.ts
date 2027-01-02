/**
 * La Survie en forêt (plusieurs jours, coopératif). Le mur est passé, il reste à tenir dehors.
 *
 * Une journée, c'est deux manches de travail, puis la nuit. Le ciel du soir est annoncé dès le
 * matin : chaque nuit boit et mange, le froid brûle du bois, la pluie veut un abri. Ce qui
 * manque fatigue le groupe. Une clairière s'épuise : on peut PISTER vers la suivante, pleine à
 * nouveau et plus près de la route.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, lieu, rate, r2, tire, type Agent, type Lieu } from "./commun";

export const ForetRules = z.object({
  days: z.int().min(2).max(7).default(5), shortDays: z.int().min(2).max(5).default(3), fatigue: z.int().min(2).max(12).default(5), gather: z.number().min(0.4).max(4).default(1.2),
  water: z.number().min(0).max(6).default(1.7), food: z.number().min(0).max(6).default(1.5), wood: z.number().min(0).max(8).default(2.1), shelter: z.number().min(0).max(8).default(2), site: z.number().min(1).max(20).default(4.2), trail: z.number().min(0.5).max(12).default(3), rest: z.number().min(0).max(3).default(1),
});
type R = z.infer<typeof ForetRules>;
/** 0 : eau, 1 : baies, 2 : bois, 3 : abri, 4 : piste, 5 : soin. */
export const TRAVAUX_FORET = 6;
export const CIELS = ["clair", "froid", "pluie", "orage"] as const;
export type ForetState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; stock: number[]; site: number[]; trail: number; clearings: number; fatigue: number; skies: number[]; limit: number; crew: number; agents: Agent[] };
export type ForetChoice = { faire: number };
export type ForetView = { round: number; rounds: number; day: number; days: number; dusk: boolean; sky: number; tomorrow: number | null; needs: number[]; stock: number[]; site: number[]; trail: number; trailNeed: number; clearings: number; fatigue: number; fatigueMax: number; gain: number; jobs: Lieu[]; agents: Agent[] };
const day = (s: ForetState) => Math.floor((s.round - 1) / 2), gain = (s: ForetState) => r2((s.r.gather * 4) / Math.max(1.5, s.crew));
/** Ce que la nuit demandera : eau, baies, bois, abri. */
const night = (s: ForetState, sky = s.skies[day(s)]!) => [s.r.water, s.r.food, sky === 1 ? s.r.wood : sky === 3 ? r2(s.r.wood / 2) : 0, sky === 2 ? s.r.shelter : sky === 3 ? r2(s.r.shelter * 0.75) : 0];

export const foret: Engine<ForetState, ForetChoice, ForetView, R> = {
  rules: ForetRules, variants: ["saison-douce", "saison-rude"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), days = o.short ? o.rules.shortDays : o.rules.days, hard = o.variant === "saison-rude";
    // jamais deux fois le même ciel de suite, et une première nuit clémente
    const skies = [r.int(0, 1)]; while (skies.length < days) { const x = hard ? r.int(1, 3) : r.int(0, 3); if (x !== skies.at(-1)) skies.push(x); }
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: days * 2, topics: drawTopics(o.topics, TRAVAUX_FORET, r), stock: [0.8, 0.8, 0.5, 0], site: [0, 1, 2].map(() => o.rules.site), trail: 0, clearings: 0, fatigue: 0, skies, limit: o.short ? r2(o.rules.fatigue * 0.6) : o.rules.fatigue, crew: effectif(o.seats), agents: agents(o.seats) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const faire = asIndex(field(raw, "faire"), TRAVAUX_FORET);
    if (faire < 3 && s.site[faire]! < 0.05) throw new RuleError("rien-a-trouver"); if (faire === 5 && s.fatigue <= 0) throw new RuleError("personne-fatigue");
    return { faire };
  },
  demand: (s, _i, c) => ({ topic: s.topics[c.faire]!.id, difficulty: levelOf(s.base + (c.faire === 4 ? 1 : 0)) }),
  bot(s, _i, r) {
    const want = night(s), jobs = [0, 1, 2, 3, 4, 5].filter((k) => (k >= 3 || s.site[k]! >= 0.05) && (k !== 5 || s.fatigue > 0)), poor = Math.min(...s.site) < 1;
    return { faire: tire(jobs, (k) => (k < 4 ? Math.max(0, want[k]! - s.stock[k]!) * 2 + (k < 2 ? 0.25 : 0.1) : k === 4 ? (poor ? 1 : 0.35) : s.fatigue >= s.limit - 2 ? 2 : 0.3), r.next()) };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], g = gain(s);
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue; const k = c.faire;
      if (!hit(m)) { ev.push(rate(m.seat, k)); continue; }
      a.right++; a.given += 5;
      if (k < 3) { const n = r2(Math.min(s.site[k]!, g * m.strength)); s.site[k] = r2(s.site[k]! - n); s.stock[k] = r2(s.stock[k]! + n); ev.push({ k: "recolte", s: m.seat, t: k, n }); }
      else if (k === 3) { s.stock[3] = r2(s.stock[3]! + g * m.strength); ev.push({ k: "abri", s: m.seat, t: 3 }); }
      else if (k === 4) { s.trail = r2(s.trail + g * m.strength); ev.push({ k: "piste", s: m.seat, t: 4 }); }
      else { s.fatigue = Math.max(0, r2(s.fatigue - s.r.rest * (g / s.r.gather) * 0.6 * m.strength)); ev.push({ k: "soigne", s: m.seat, t: 5 }); }
    }
    if (s.trail >= s.r.trail - 0.01) { s.trail = 0; s.clearings++; s.site = s.site.map(() => s.r.site); s.stock[3] = r2(s.stock[3]! / 2); ev.push({ k: "clairiere", n: s.clearings }); }
    if (prev.round % 2 === 0) {
      const want = night(prev); ev.push({ k: "nuit", x: CIELS[prev.skies[day(prev)]!]! }); let miss = 0;
      want.forEach((n, k) => { if (n <= 0) return; const lack = n - s.stock[k]!; if (k < 3) s.stock[k] = Math.max(0, r2(s.stock[k]! - n)); else s.stock[3] = r2(s.stock[3]! * 0.6); if (lack > 0.05) { const f = lack > n * 0.6 ? 1.5 : 0.75; miss += f; ev.push({ k: "manque", t: k, n: f }); } });
      if (!miss) { ev.push({ k: "bonne-nuit" }); s.fatigue = Math.max(0, r2(s.fatigue - 0.5)); } else s.fatigue = r2(s.fatigue + miss);
      if (s.fatigue >= s.limit - 0.01) return { state: s, events: [...ev, { k: "epuises" }], outcome: end(s, false) };
      if (s.round >= s.rounds) return { state: s, events: [...ev, { k: "route" }], outcome: end(s, true) };
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    const d = day(s);
    return { round: s.round, rounds: s.rounds, day: d + 1, days: s.rounds / 2, dusk: s.round % 2 === 0, sky: s.skies[d]!, tomorrow: s.round % 2 === 0 && d + 1 < s.skies.length ? s.skies[d + 1]! : null, needs: night(s), stock: [...s.stock], site: [...s.site], trail: s.trail, trailNeed: s.r.trail, clearings: s.clearings, fatigue: s.fatigue, fatigueMax: s.limit, gain: gain(s), jobs: s.topics.map(lieu), agents: clone(s.agents) };
  },
};
function end(s: ForetState, won: boolean) {
  return bilan({ reason: won ? "foret-tenue" : "groupe-epuise", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.fatigue <= s.limit * 0.35) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.round >= s.rounds * 0.75 && s.agents[i]!.right > 0 });
}
