/**
 * Opération Île (exploration, équipe). Une longue mission : débarquer, traverser l'île, rallumer
 * le phare et prévenir la classe.
 *
 * On prépare d'abord le sac, ensemble : un outil chacun, et la place est comptée. Puis des étapes,
 * chacune avec son obstacle à franchir. On avance par l'un des deux sentiers ; si les deux sont
 * ouverts dans la même manche, les cordées se rejoignent et gagnent un pas. Un outil fait franchir
 * d'un coup une bonne part de l'obstacle, s'il est fait pour lui, puis il est usé. Chaque manche
 * mange des vivres : on peut fouiller pour en retrouver. Une erreur n'use rien et ne perd rien.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { done as doneOf, starsOf } from "./equipe";

export const IleRules = z.object({
  food: z.int().min(5).max(24).default(11), shortFood: z.int().min(4).max(14).default(7), /** Vivres trouvés par fouille, en parts d'un agent. */ forage: z.number().min(0.5).max(4).default(1.5),
  /** Effort d'une étape, en bonnes réponses par agent. */ effort: z.number().min(0.6).max(4).default(1.35), tool: z.number().min(1).max(5).default(2.5), half: z.number().min(0.5).max(4).default(1.5), bag: z.int().min(2).max(10).default(6),
  step: z.int().default(10), gear: z.int().default(8), search: z.int().default(5), arrive: z.int().default(15),
});
type R = z.infer<typeof IleRules>;
export const TOOLS = ["pagaie", "corde", "boussole", "planches", "lampe"] as const;
export type Tool = (typeof TOOLS)[number];
export const STAGES = ["recif", "falaise", "foret", "marais", "phare"] as const;
export type Stage = (typeof STAGES)[number];
/** Pour chaque étape : l'outil fait pour elle, puis celui qui dépanne. */
export const FITS: Record<Stage, readonly [Tool, Tool]> = { recif: ["pagaie", "planches"], falaise: ["corde", "planches"], foret: ["boussole", "lampe"], marais: ["planches", "corde"], phare: ["lampe", "corde"] };
type Leg = { stage: Stage; topics: [Topic, Topic]; need: number; done: number; /** Outil caché, trouvé par la première fouille. */ cache: Tool | null };
type Agent = { points: number; tools: number };
export type IleState = { r: R; variant: string; base: Difficulty; round: number; packing: boolean; at: number; legs: Leg[]; bag: Tool[]; food: number; agents: Agent[]; max: number };
export type IleChoice = { pack: number } | { path: number } | { tool: number } | { forage: true };
export type IleView = {
  round: number; rounds: number; packing: boolean; at: number; bag: Tool[]; room: number; /** Manches de vivres qui restent. */ food: number; /** Vrai si la tempête double la part de cette manche. */ storm: boolean;
  legs: { stage: Stage; topics: { topic: string; subject: string }[]; need: number; done: number; fits: readonly Tool[]; cache: boolean }[]; agents: Agent[];
};
const storm = (s: IleState, round = s.round) => s.variant === "tempete" && !s.packing && round % 5 === 0;
/** Manches qui restent avec les vivres du sac, tempêtes comprises. */
function daysLeft(s: IleState): number { let f = s.food, n = 0; for (let r = s.round; f > 0.001 && n < 40; r++) { f -= storm(s, r) ? 2 : 1; n++; } return n; }

export const ile: Engine<IleState, IleChoice, IleView, R> = {
  rules: IleRules, variants: ["calme", "tempete"], seats: { min: 1, max: 8, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, stages: Stage[] = o.short ? ["recif", r.pick(["falaise", "foret", "marais"] as const), "phare"] : [...STAGES], topics = drawTopics(o.topics, stages.length * 2, r);
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, packing: true, at: 0, food: (o.short ? o.rules.shortFood : o.rules.food) + (o.variant === "tempete" ? 1 : 0), max: 40, agents: o.seats.map(() => ({ points: 0, tools: 0 })),
      legs: stages.map((stage, i) => ({ stage, topics: [topics[i * 2]!, topics[i * 2 + 1]!], need: Math.max(1, Math.round(n * o.rules.effort * (0.85 + (0.3 * i) / stages.length) * 10) / 10), done: 0, cache: r.pick(TOOLS) })), bag: [r.pick(TOOLS)],
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.round + (s.packing ? Math.ceil(s.food) : Math.max(0, daysLeft(s) - 1)) }),
  active: () => true,
  check(s, _i, raw) {
    if (s.packing) return { pack: asIndex(field(raw, "pack"), TOOLS.length) };
    const leg = s.legs[s.at]!;
    if (field(raw, "forage") === true) return { forage: true };
    if (field(raw, "tool") !== undefined) { const tool = asIndex(field(raw, "tool"), TOOLS.length), name = TOOLS[tool]!; if (!s.bag.includes(name)) throw new RuleError("pas-dans-le-sac"); if (!FITS[leg.stage].includes(name)) throw new RuleError("outil-inutile"); return { tool }; }
    return { path: asIndex(field(raw, "path"), 2) };
  },
  demand(s, i, c) {
    if ("pack" in c) return { topic: s.legs[(i + c.pack) % s.legs.length]!.topics[i % 2]!.id, difficulty: levelOf(s.base - 1) };
    if ("forage" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    const leg = s.legs[s.at]!;
    return "tool" in c ? { topic: leg.topics[c.tool % 2]!.id, difficulty: levelOf(s.base + 1) } : { topic: leg.topics[c.path]!.id, difficulty: s.base };
  },
  bot(s, i, r) {
    if (s.packing) return { pack: TOOLS.indexOf(FITS[s.legs[(i + s.bag.length) % s.legs.length]!.stage][0]) };
    const leg = s.legs[s.at]!, mine = FITS[leg.stage].findIndex((t) => s.bag.includes(t)), left = leg.need - leg.done;
    if (mine >= 0 && left > s.agents.length * 0.7 && i % 3 === s.round % 3) return { tool: TOOLS.indexOf(FITS[leg.stage][mine]!) };
    if ((leg.cache || daysLeft(s) < 3) && r.next() < 0.14) return { forage: true };
    return { path: (i + s.round) % 2 };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], done = doneOf(moves), n = s.agents.length;
    for (const m of moves) if (m.choice && !hit(m)) ev.push({ k: "rate", s: m.seat });
    if (s.packing) {
      for (const m of r.shuffle(done)) { const t = TOOLS[(m.choice as { pack: number }).pack]!; if (s.bag.length < s.r.bag) { s.bag.push(t); s.agents[m.seat]!.points += s.r.search; ev.push({ k: "sac", s: m.seat, x: t }); } else ev.push({ k: "sac-plein", s: m.seat, x: t }); }
      s.packing = false; s.round++; ev.push({ k: "depart" });
      return { state: s, events: ev, outcome: null };
    }
    const leg = s.legs[s.at]!, open = new Set<number>(); let gain = 0;
    for (const m of done) if ("forage" in m.choice) {
      const a = s.agents[m.seat]!; a.points += s.r.search;
      if (leg.cache && s.bag.length < s.r.bag) { s.bag.push(leg.cache); ev.push({ k: "cache", s: m.seat, x: leg.cache }); leg.cache = null; } else { s.food = Math.round((s.food + s.r.forage / n) * 100) / 100; ev.push({ k: "vivres", s: m.seat }); }
    }
    for (const m of done) if ("path" in m.choice) { const a = s.agents[m.seat]!; a.points += Math.round(s.r.step * m.strength); gain += m.strength; open.add(m.choice.path); ev.push({ k: "pas", s: m.seat, t: m.choice.path }); }
    for (const m of done) if ("tool" in m.choice) {
      const a = s.agents[m.seat]!, t = TOOLS[m.choice.tool]!, k = s.bag.indexOf(t);
      // deux agents sur le même outil : un seul s'en sert, l'autre pousse avec lui
      if (k < 0) { a.points += s.r.step; gain += m.strength; ev.push({ k: "pas", s: m.seat, t: m.choice.tool % 2 }); continue; }
      s.bag.splice(k, 1); a.tools++; a.points += s.r.step + s.r.gear; const best = FITS[leg.stage][0] === t; gain += (best ? s.r.tool : s.r.half) * m.strength; ev.push({ k: "outil", s: m.seat, x: t, n: best ? 1 : 0 });
    }
    if (open.size === 2) { gain += 1; ev.push({ k: "cordees" }); }
    if (gain > 0) { leg.done = Math.min(leg.need, Math.round((leg.done + gain) * 100) / 100); ev.push({ k: "effort", n: Math.round((100 * leg.done) / leg.need) }); }
    const ate = storm(s) ? 2 : 1; s.food = Math.round((s.food - ate) * 100) / 100; if (ate > 1) ev.push({ k: "tempete" });
    if (leg.done >= leg.need - 0.001) {
      for (const m of done) s.agents[m.seat]!.points += Math.round(s.r.arrive / Math.max(1, done.length)); ev.push({ k: "etape", t: s.at, x: leg.stage });
      if (s.at === s.legs.length - 1) return { state: s, events: [...ev, { k: "allume" }], outcome: end(s, true) };
      s.at++;
    }
    if (s.food <= 0.001 || s.round >= s.max) return { state: s, events: [...ev, { k: "plus-de-vivres" }], outcome: end(s, false) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return {
      round: s.round, rounds: ile.clock(s).rounds, packing: s.packing, at: s.at, bag: [...s.bag], room: s.r.bag, food: daysLeft(s), storm: storm(s), agents: s.agents.map((a) => ({ ...a })),
      legs: s.legs.map((l) => ({ stage: l.stage, topics: l.topics.map((t) => ({ topic: t.label, subject: t.subject })), need: l.need, done: l.done, fits: FITS[l.stage], cache: l.cache !== null })),
    };
  },
};
function end(s: IleState, won: boolean): Outcome {
  const ranks = ranked(s.agents.map((a) => a.points)), mean = sum(s.agents.map((a) => a.points)) / s.agents.length;
  return { won, reason: won ? "phare-allume" : "vivres-finis", results: s.agents.map((a, i) => ({ seat: i, won, rank: ranks[i]!, score: a.points, stars: starsOf(won, s.food >= 1.5, a.points >= mean * 0.9) })) };
}
