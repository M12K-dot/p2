/**
 * La Grande Promotion (ligue). Trois épreuves à la suite, et trois maîtres qui notent tout le
 * parcours, pas seulement les victoires.
 *
 * À chaque situation, trois façons de s'en sortir : la voie sûre, la voie audacieuse, ou aider un
 * camarade. Quatre notes sur dix : la justesse, l'audace, l'entraide, et le rebond, c'est-à-dire
 * ce qu'on fait juste après une erreur. À partir de six de moyenne, on est promu. Il n'y a pas
 * de nombre de places : toute la promotion peut réussir.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Move, type Outcome, type Topic } from "../moteur";
import { etoiles } from "./trio";

export const PromotionRules = z.object({ situations: z.int().min(1).max(5).default(3), shortSituations: z.int().min(1).max(4).default(2), pass: z.number().min(3).max(9).default(6), share: z.number().min(0.1).max(0.5).default(0.3) });
type R = z.infer<typeof PromotionRules>;
export const VOIES = ["sure", "audace", "entraide"] as const;
export type Voie = (typeof VOIES)[number];
export type Notes = { justesse: number; audace: number; entraide: number; rebond: number };
type Candidat = { log: { voie: Voie; ok: boolean; saved: boolean }[]; missed: number };
export type PromotionState = { r: R; base: Difficulty; variant: string; trial: 1 | 2 | 3; step: number; steps: number; topics: Topic[]; scene: number[]; agents: Candidat[]; said: (Notes | null)[]; /** Places tenues par des guerriers. */ bots: boolean[] };
export type PromotionChoice = { voie: "sure" | "audace" } | { voie: "entraide"; avec: number };
export type PromotionView = { trial: number; step: number; steps: number; /** Situation tirée, pour le décor et le récit. */ scene: number; topic: string; subject: string; pass: number; /** Avis des maîtres à la fin de la dernière épreuve jouée. */ notes: Notes | null; mean: number | null; agents: { turns: number; mean: number | null }[] };
export const SITUATIONS = 4;
const r1 = (x: number) => Math.round(x * 10) / 10;

export function noter(a: Candidat, turns: number, share: number): Notes {
  const goal = Math.max(1, turns * share), n = (v: Voie) => a.log.filter((x) => x.voie === v), part = (v: Voie) => Math.min(10, (10 * n(v).filter((x) => x.ok).length) / goal);
  const fails = a.log.map((x, i) => (x.ok ? -1 : i)).filter((i) => i >= 0 && i < a.log.length - 1), back = fails.filter((i) => a.log[i + 1]!.ok).length, never = !a.log.length || a.log.every((x) => !x.ok);
  return { justesse: r1((10 * a.log.filter((x) => x.ok).length + 4 * a.log.filter((x) => x.saved).length) / Math.max(1, turns)), audace: r1(part("audace")), entraide: r1(part("entraide")), rebond: never ? 0 : fails.length ? r1(4 + (6 * back) / fails.length) : a.log.length ? 10 : 0 };
}
export const moyenne = (n: Notes) => r1((2 * n.justesse + n.audace + n.entraide + n.rebond) / 5);
const played = (s: PromotionState) => (s.trial - 1) * s.steps + s.step - 1;

export const promotion: Engine<PromotionState, PromotionChoice, PromotionView, R> = {
  rules: PromotionRules, variants: ["classique", "jury-muet"], seats: { min: 1, max: 40, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), steps = o.short ? o.rules.shortSituations : o.rules.situations;
    return { r: o.rules, base: o.difficulty, variant: o.variant, trial: 1, step: 1, steps, topics: drawTopics(o.topics, steps * 3, r), scene: Array.from({ length: 3 }, () => r.shuffle([0, 1, 2, 3])).flatMap((x) => Array.from({ length: steps }, (_, i) => x[i % 4]!)), agents: o.seats.map(() => ({ log: [], missed: 0 })), said: o.seats.map(() => null), bots: o.seats.map((x) => x.bot) };
  },
  clock: (s) => ({ round: played(s) + 1, rounds: s.steps * 3 }),
  active: () => true,
  check(s, i, raw) {
    const voie = VOIES.find((v) => v === field(raw, "voie")); if (!voie) throw new RuleError("invalide");
    if (voie !== "entraide") return { voie };
    if (s.agents.length < 2) throw new RuleError("personne-a-aider");
    const avec = asIndex(field(raw, "avec"), s.agents.length); if (avec === i) throw new RuleError("soi-meme");
    return { voie, avec };
  },
  demand: (s, _i, c) => ({ topic: s.topics[played(s)]!.id, difficulty: levelOf(s.base + (c.voie === "sure" ? -1 : c.voie === "audace" ? 1 : 0)) }),
  bot(s, i, r) {
    const a = s.agents[i]!, few = (v: Voie) => a.log.filter((x) => x.voie === v).length, x = r.next();
    if (s.agents.length > 1 && few("entraide") <= few("audace") && x < 0.45) return { voie: "entraide", avec: r.pick(s.agents.map((_, j) => j).filter((j) => j !== i)) };
    return { voie: x < 0.75 ? "audace" : "sure" };
  },
  shares: () => true,
  // chacun joue pour lui seul
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], helped = new Map<number, Move<PromotionChoice>[]>();
    for (const m of moves) if (m.choice?.voie === "entraide" && hit(m)) helped.set(m.choice.avec, [...(helped.get(m.choice.avec) ?? []), m]);
    for (const m of moves) {
      const a = s.agents[m.seat]!, c = m.choice; if (!c) { a.missed++; continue; }
      const ok = hit(m), by = helped.get(m.seat)?.find((h) => s.bots[m.seat] || !s.bots[h.seat])?.seat, saved = !ok && by !== undefined; a.log.push({ voie: c.voie, ok, saved });
      ev.push({ k: ok ? c.voie : "trebuche", s: m.seat, ...(c.voie === "entraide" ? { o: c.avec } : {}) }); if (saved) ev.push({ k: "releve", s: by, o: m.seat });
    }
    if (s.step < s.steps) { s.step++; return { state: s, events: ev, outcome: null }; }
    const turns = played(s) + 1; s.said = s.agents.map((a) => noter(a, turns, s.r.share)); ev.push({ k: "avis", n: s.trial });
    if (s.trial < 3) { s.trial = (s.trial + 1) as 2 | 3; s.step = 1; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    const at = Math.min(s.topics.length - 1, played(s)), t = s.topics[at]!, mute = s.variant === "jury-muet" && !(s.trial === 3 && s.step >= s.steps && s.said[0] && s.agents[0]!.log.length + s.agents[0]!.missed >= s.steps * 3), notes = seat === null || mute ? null : s.said[seat] ?? null;
    return { trial: s.trial, step: s.step, steps: s.steps, scene: s.scene[at]!, topic: t.label, subject: t.subject, pass: s.r.pass, notes: notes ? { ...notes } : null, mean: notes ? moyenne(notes) : null, agents: s.agents.map((a, i) => ({ turns: a.log.length, mean: s.said[i] && !mute ? moyenne(s.said[i]!) : null })) };
  },
};

function end(s: PromotionState): Outcome {
  const mean = s.said.map((n) => moyenne(n!)), rank = mean.map((m) => 1 + mean.filter((x) => x > m).length), won = mean.some((m) => m >= s.r.pass);
  return { won, reason: won ? "promotion" : "pas-cette-fois", results: s.agents.map((_, i) => { const ok = mean[i]! >= s.r.pass; return { seat: i, won: ok, rank: rank[i]!, score: Math.round(mean[i]! * 10), stars: etoiles(ok, mean[i]! >= 7.5, mean[i]! >= 8.8) }; }) };
}
