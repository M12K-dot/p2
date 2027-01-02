/**
 * Les Ressources limitées (expédition, coopératif). Une malle pour tous, et cinq obstacles.
 *
 * Cordes, lampes et vivres sont comptés, et tout le monde y puise. Avec le bon OUTIL, on avance
 * deux fois plus vite, mais l'outil reste sur place. À MAINS NUES, on avance lentement et on
 * garde tout. On peut aussi FOUILLER les environs, qui s'épuisent. Chaque manche, le groupe
 * mange ; la malle vide, chacun travaille à moitié.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, flag, lieu, rate, r2, tire, type Agent, type Lieu } from "./commun";

export const RessourcesDomaineRules = z.object({
  rounds: z.int().min(5).max(18).default(11), shortRounds: z.int().min(4).max(12).default(8), stages: z.int().min(3).max(6).default(5), shortStages: z.int().min(2).max(5).default(4),
  /** Effort d'un obstacle, pour quatre. */ effort: z.number().min(1).max(12).default(4.6), tool: z.number().min(1).max(4).default(2), find: z.number().min(0.5).max(4).default(1.5), meal: z.number().min(0).max(4).default(0.8), food: z.number().min(1).max(20).default(5), gear: z.number().min(0).max(12).default(2.5), left: z.number().min(0).max(12).default(3),
});
type R = z.infer<typeof RessourcesDomaineRules>;
/** 0 : cordes, 1 : lampes, 2 : vivres. */
export const OBSTACLES = ["puits", "cave", "ravin", "tunnel", "tour", "citerne"] as const;
const OUTIL = [0, 1, 0, 1, 0, 1] as const;
type Stage = { topic: Topic; kind: number; tool: 0 | 1; need: number; done: number; /** Ce qu'il reste à trouver autour : cordes, lampes, vivres. */ left: number[] };
export type RessourcesDomaineState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; stages: Stage[]; now: number; chest: number[]; search: Topic[]; crew: number; agents: Agent[] };
export type RessourcesDomaineChoice = { passer: "outil" | "mains" } | { fouiller: number };
export type RessourcesDomaineView = { round: number; rounds: number; now: number; chest: number[]; meal: number; hungry: boolean; tool: number; unit: number; find: number; stages: (Lieu & { kind: number; tool: number; need: number; done: number; left: number[] })[]; search: Lieu[]; agents: Agent[] };
const unit = (s: RessourcesDomaineState) => 4 / Math.max(1.5, s.crew);

export const ressources: Engine<RessourcesDomaineState, RessourcesDomaineChoice, RessourcesDomaineView, R> = {
  rules: RessourcesDomaineRules, variants: ["malle", "disette"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortStages : o.rules.stages, topics = drawTopics(o.topics, n + 3, r), kinds = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, n), poor = o.variant === "disette";
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, now: 0, crew: effectif(o.seats), agents: agents(o.seats), search: topics.slice(n),
      chest: [o.rules.gear, o.rules.gear, poor ? r2(o.rules.food * 0.5) : o.rules.food],
      stages: kinds.map((kind, i) => ({ topic: topics[i]!, kind, tool: OUTIL[kind]!, need: r2(o.rules.effort * (0.8 + 0.1 * i)), done: 0, left: [0, 1, 2].map((k) => r2(o.rules.left * (k === 2 ? (poor ? 1.6 : 1.1) : r.next() < 0.5 ? 1.2 : 0.6))) })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const p = field(raw, "passer"), x = s.stages[s.now]!;
    if (p === "outil") { if (s.chest[x.tool]! < 0.05) throw new RuleError("malle-vide"); return { passer: "outil" }; }
    if (p === "mains") return { passer: "mains" };
    const k = asIndex(field(raw, "fouiller"), 3); if (x.left[k]! < 0.05) throw new RuleError("rien-a-trouver");
    return { fouiller: k };
  },
  demand(s, _i, c) { return "passer" in c ? { topic: s.stages[s.now]!.topic.id, difficulty: levelOf(s.base + (c.passer === "mains" ? 0 : 0)) } : { topic: s.search[c.fouiller]!.id, difficulty: levelOf(s.base - 1) }; },
  bot(s, _i, r) {
    const x = s.stages[s.now]!, food = s.chest[2]! / Math.max(0.1, s.r.meal), rest = s.stages.slice(s.now).filter((y) => y.tool === x.tool).length, last = s.rounds - s.round < 3;
    const opts: [RessourcesDomaineChoice, number][] = [[{ passer: "mains" }, 1.2]];
    if (s.chest[x.tool]! >= 0.05) opts.push([{ passer: "outil" }, last || s.chest[x.tool]! > rest * 0.6 ? 5 : 2.5]);
    if (x.left[2]! >= 0.05 && !last) opts.push([{ fouiller: 2 }, food < 1.5 ? 5 : food < 3 ? 1.5 : 0.1]);
    if (x.left[x.tool]! >= 0.05 && !last) opts.push([{ fouiller: x.tool }, s.chest[x.tool]! < 1 ? 1.4 : 0.2]);
    return tire(opts, (y) => y[1], r.next())[0];
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], k = unit(s), x = s.stages[s.now]!, hungry = s.chest[2]! < 0.05 ? 0.5 : 1;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, s.now)); continue; }
      a.right++;
      if ("fouiller" in c) { const n = r2(Math.min(x.left[c.fouiller]!, s.r.find * k * m.strength)); x.left[c.fouiller] = r2(x.left[c.fouiller]! - n); s.chest[c.fouiller] = r2(s.chest[c.fouiller]! + n); a.given += 4; ev.push({ k: "trouve", s: m.seat, t: c.fouiller, n }); continue; }
      // l'outil manque à la dernière seconde : on finit à mains nues
      const used = c.passer === "outil" ? Math.min(s.chest[x.tool]!, k * 0.75) : 0, tool = used > 0.04; if (tool) s.chest[x.tool] = r2(s.chest[x.tool]! - used);
      x.done = r2(x.done + (tool ? s.r.tool : 1) * k * m.strength * hungry); a.given += tool ? 5 : 6; ev.push({ k: tool ? "outil" : "mains", s: m.seat, t: s.now, n: x.tool });
    }
    if (s.r.meal > 0) { const had = s.chest[2]!; s.chest[2] = Math.max(0, r2(had - s.r.meal)); ev.push(had < 0.05 ? { k: "faim" } : { k: "repas", n: r2(had - s.chest[2]!) }); }
    if (x.done >= x.need - 0.01) { ev.push({ k: "franchi", t: s.now }); s.now++; if (s.now < s.stages.length) { const over = r2(Math.min(1.5, x.done - x.need)); s.stages[s.now]!.done = over; } }
    if (s.now >= s.stages.length) return { state: s, events: ev, outcome: end(s, true) };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, false) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return { round: s.round, rounds: s.rounds, now: Math.min(s.now, s.stages.length - 1), chest: [...s.chest], meal: s.r.meal, hungry: s.chest[2]! < 0.05, tool: s.r.tool, unit: r2(unit(s)), find: r2(s.r.find * unit(s)), search: s.search.map(lieu), agents: clone(s.agents), stages: s.stages.map((x) => ({ ...lieu(x.topic), kind: x.kind, tool: x.tool, need: x.need, done: Math.min(x.done, x.need), left: [...x.left] })) };
  },
};
function end(s: RessourcesDomaineState, won: boolean) {
  return bilan({ reason: won ? "obstacles-passes" : "jour-leve", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.chest[2]! > 0.05) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.now >= s.stages.length - 1 && s.agents[i]!.right > 0 });
}
