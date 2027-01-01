/**
 * La Double mission (deux groupes liés). Les uns sont sur les toits, les autres dans les caves.
 *
 * Aucun groupe n'ouvre ses propres portes. La porte des toits obéit à un levier des caves, et
 * l'inverse. Chaque groupe voit la couleur que l'AUTRE attend, et tire le bon LEVIER pour lui ;
 * une fois la lumière reçue, on FRANCHIT sa porte. On peut pousser avant la lumière, la porte
 * attendra ; on peut aussi préparer d'avance la porte suivante
 * des autres. Les deux groupes doivent arriver.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, flag, lieu, rate, r2, tire, type Agent, type Lieu } from "./commun";

export const DoubleRules = z.object({
  steps: z.int().min(3).max(8).default(5), shortSteps: z.int().min(2).max(6).default(3), rounds: z.int().min(5).max(20).default(12), shortRounds: z.int().min(4).max(14).default(8),
  /** Bonnes réponses par levier et par porte, pour un groupe de deux. */ lever: z.number().min(0.3).max(3).default(0.8), door: z.number().min(0.3).max(3).default(0.8),
});
type R = z.infer<typeof DoubleRules>;
export const COULEURS = 3;
type Group = { /** Portes à passer. */ len: number; at: number; push: number; /** Couleur de chaque porte. */ need: number[]; /** Lumières reçues, par porte. */ light: number[]; topics: Topic[]; crew: number };
export type DoubleState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; steps: number; levers: Topic[]; groups: [Group, Group]; agents: (Agent & { side: 0 | 1 })[] };
export type DoubleChoice = { levier: number; pour: 0 | 1 } | { franchir: true } | { attendre: true };
export type DoubleView = {
  round: number; rounds: number; steps: number; side: 0 | 1 | null; /** Arrivé, et rien à allumer : on attend l'autre groupe. */ idle: boolean; levers: Lieu[]; leverNeed: number; doorNeed: number;
  groups: { len: number; at: number; push: number; lit: boolean; nextLit: boolean; light: number; topic: Lieu | null; /** Couleurs attendues, visibles du groupe d'en face seulement. */ wants: (number | null)[] }[]; agents: { side: 0 | 1; given: number }[];
};
const leverNeed = (s: DoubleState, side: number) => Math.max(1, r2((s.r.lever * s.groups[side]!.crew) / 2)), doorNeed = (s: DoubleState, side: number) => Math.max(1, r2((s.r.door * s.groups[side]!.crew) / 2));
const idle = (s: DoubleState, g: 0 | 1) => s.groups[g].at >= s.groups[g].len && [0, 1].every((p) => s.groups[1 - g]!.at + p >= s.groups[1 - g]!.len || lit(s, 1 - g, s.groups[1 - g]!.at + p));
const lit = (s: DoubleState, g: number, k: number) => k < s.groups[g]!.len && s.groups[g]!.light[k]! >= leverNeed(s, 1 - g) - 0.01;

export const double: Engine<DoubleState, DoubleChoice, DoubleView, R> = {
  rules: DoubleRules, variants: ["liens", "decale"], seats: { min: 2, max: 30, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), steps = o.short ? o.rules.shortSteps : o.rules.steps, side = (i: number) => (i % 2) as 0 | 1, topics = drawTopics(o.topics, COULEURS + 4, r);
    const long = r.int(0, 1), len = (g: 0 | 1) => (o.variant === "decale" ? steps + (g === long ? 1 : -1) : steps), people = o.seats.filter((x) => !x.bot).length, group = (g: 0 | 1): Group => ({ len: len(g), at: 0, push: 0, need: Array.from({ length: len(g) }, () => r.int(0, COULEURS - 1)), light: Array.from({ length: len(g) }, () => 0), topics: Array.from({ length: len(g) }, (_, k) => topics[COULEURS + ((k * 2 + g) % 4)]!), crew: Math.max(1, effectif(o.seats.filter((_, i) => side(i) === g), people === 1 ? 0.5 : 0.7)) });
    // un groupe sans élève n'attend personne : il pèse son plein effectif
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, steps, levers: topics.slice(0, COULEURS), groups: [group(0), group(1)], agents: agents(o.seats).map((a, i) => ({ ...a, side: side(i) })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  camp: (s, i) => s.agents[i]!.side,
  check(s, i, raw) {
    const g = s.agents[i]!.side, me = s.groups[g], them = s.groups[1 - g]!;
    if (flag(raw, "franchir")) { if (me.at >= me.len) throw new RuleError("sorti-du-domaine"); return { franchir: true }; }
    // arrivé, et plus rien à allumer pour les autres : on les attend, sans question
    if (flag(raw, "attendre")) { if (!idle(s, g)) throw new RuleError("pas-encore"); return { attendre: true }; }
    const levier = asIndex(field(raw, "levier"), COULEURS), pour = asIndex(field(raw, "pour"), 2) as 0 | 1, k = them.at + pour;
    if (k >= them.len) throw new RuleError("rien-a-ouvrir"); if (lit(s, 1 - g, k)) throw new RuleError("deja-allume"); if (them.need[k] !== levier) throw new RuleError("mauvais-levier");
    return { levier, pour };
  },
  demand(s, i, c) { if ("attendre" in c) return null; const g = s.agents[i]!.side; return "levier" in c ? { topic: s.levers[c.levier]!.id, difficulty: s.base } : { topic: s.groups[g].topics[Math.min(s.groups[g].at, s.groups[g].len - 1)]!.id, difficulty: s.base }; },
  bot(s, i, r) {
    const g = s.agents[i]!.side, me = s.groups[g], them = s.groups[1 - g]!, opts: [DoubleChoice, number][] = [];
    if (idle(s, g)) return { attendre: true };
    if (me.at < me.len) opts.push([{ franchir: true }, lit(s, g, me.at) ? (me.at <= them.at ? 3 : 1.6) : me.push < doorNeed(s, g) ? 0.5 : 0.02]);
    if (them.at < them.len && !lit(s, 1 - g, them.at)) opts.push([{ levier: them.need[them.at]!, pour: 0 }, them.at <= me.at ? 3.4 : 2]);
    if (them.at + 1 < them.len && !lit(s, 1 - g, them.at + 1)) opts.push([{ levier: them.need[them.at + 1]!, pour: 1 }, lit(s, 1 - g, them.at) ? 1.4 : 0.1]);
    return tire(opts, (x) => x[1], r.next())[0];
  },
  shares: (s, a, b) => s.agents[a]!.side === s.agents[b]!.side,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c || "attendre" in c) continue; const g = a.side, me = s.groups[g], them = s.groups[1 - g]!;
      if (!hit(m)) { ev.push(rate(m.seat, "levier" in c ? c.levier : COULEURS)); continue; }
      a.right++;
      if ("levier" in c) { const k = prev.groups[1 - g]!.at + c.pour; them.light[k] = r2(them.light[k]! + m.strength); a.given += 6; ev.push({ k: "levier", s: m.seat, t: c.levier, n: c.pour }); }
      else { me.push = r2(me.push + m.strength); a.given += 5; ev.push({ k: "pousse", s: m.seat, t: g }); }
    }
    ([0, 1] as const).forEach((g) => {
      const x = s.groups[g], was = prev.groups[g].at;
      for (const k of [was, was + 1]) if (!lit(prev, g, k) && lit(s, g, k)) ev.push({ k: "lumiere", t: g, n: k });
      if (x.at < x.len && lit(s, g, x.at) && x.push >= doorNeed(s, g) - 0.01) { x.push = 0; x.at++; ev.push({ k: x.at >= x.len ? "arrive" : "franchit", t: g, n: x.at }); }
    });
    const won = s.groups.every((g) => g.at >= g.len); if (won || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, won) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const side = seat === null ? null : s.agents[seat]!.side;
    return {
      round: s.round, rounds: s.rounds, steps: s.steps, side, idle: side !== null && idle(s, side), levers: s.levers.map(lieu), leverNeed: leverNeed(s, side ?? 0), doorNeed: doorNeed(s, side ?? 0), agents: s.agents.map((a) => ({ side: a.side, given: a.given })),
      groups: s.groups.map((x, g) => ({ len: x.len, at: x.at, push: x.push, lit: lit(s, g, x.at), nextLit: lit(s, g, x.at + 1), light: x.light[x.at] ?? 0, topic: x.at < x.len ? lieu(x.topics[x.at]!) : null, wants: x.need.map((c, k) => (side !== null && side !== g && (k === x.at || k === x.at + 1) ? c : null)) })),
    };
  },
};
function end(s: DoubleState, won: boolean) {
  return bilan({ reason: won ? "deux-groupes" : "un-groupe-manque", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.round <= s.rounds - 2) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.groups[0].at + s.groups[1].at >= s.steps * 2 - 2 && s.agents[i]!.right > 0 });
}
