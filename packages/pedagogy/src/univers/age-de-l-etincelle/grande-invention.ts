/**
 * La Grande Invention (construction, en équipe). Assembler une machine dont chacun fait une pièce.
 *
 * Chaque artisan reçoit une pièce, et la machine vaut ce que vaut sa pièce la plus faible. On
 * façonne la sienne, on tente un travail de précision, plus dur et plus risqué, ou l'on va aider
 * une autre pièce. Toutes les trois manches, on met en marche : si la plus faible tient l'effort
 * annoncé, l'équipe prend confiance ; sinon elle casse un peu. À la dernière mise en marche, la
 * machine doit tenir l'effort final.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, flag, place, r2, type Place } from "./commun";

export const GrandeInventionRules = z.object({
  trials: z.int().min(2).max(6).default(4), shortTrials: z.int().min(2).max(4).default(3), max: z.int().min(5).max(20).default(10), goal: z.number().min(2).max(20).default(7.5), shortGoal: z.number().min(2).max(20).default(5.5),
  craft: z.number().min(0.3).max(4).default(1.2), fine: z.number().min(0.5).max(6).default(2), slip: z.number().min(0).max(3).default(0.6), help: z.number().min(0.1).max(3).default(0.9), trust: z.number().min(0).max(2).default(0.4), crack: z.number().min(0).max(3).default(0.8),
});
type R = z.infer<typeof GrandeInventionRules>;
/** Trois machines, six pièces chacune. */
export const MACHINES = [["ballon", ["nacelle", "bruleur", "toile", "cordages", "gouvernail", "altimetre"]], ["telescope", ["lentille", "tube", "miroir", "trepied", "molette", "oculaire"]], ["presse", ["vis", "plateau", "caracteres", "encrier", "chassis", "rouleau"]]] as const;
type Piece = { topic: Topic; quality: number; members: number[] };
export type GrandeInventionState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; machine: number; pieces: Piece[]; of: number[]; fragile: number | null; passed: number; agents: { given: number; right: number }[] };
export type GrandeInventionChoice = { facon: true } | { precision: true } | { aider: number };
export type GrandeInventionView = {
  round: number; rounds: number; machine: string; max: number; /** Effort de la prochaine mise en marche, et dans combien de manches (0 : celle-ci). */ effort: number; goal: number; wait: number; final: boolean;
  pieces: (Place & { key: string; quality: number; members: number[] })[]; weak: number; mine: number | null; fragile: number | null; passed: number; agents: { given: number }[];
};
const weakest = (s: GrandeInventionState) => s.pieces.reduce((b, p, i) => (p.quality < s.pieces[b]!.quality ? i : b), 0);
const goal = (s: GrandeInventionState) => (s.rounds <= s.r.shortTrials * 3 && s.r.shortTrials !== s.r.trials ? s.r.shortGoal : s.r.goal);
/** L'effort monte de mise en marche en mise en marche, jusqu'au but. */
const effort = (s: GrandeInventionState, trial: number) => r2(goal(s) * (trial / (s.rounds / 3)) ** 0.9);
const trialOf = (round: number) => Math.ceil(round / 3);

export const grandeInvention: Engine<GrandeInventionState, GrandeInventionChoice, GrandeInventionView, R> = {
  rules: GrandeInventionRules, variants: ["classique", "piece-fragile"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, k = Math.min(6, Math.max(1, n)), of = o.seats.map((_, i) => i % k), topics = drawTopics(o.topics, k, r);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: 3 * (o.short ? o.rules.shortTrials : o.rules.trials), machine: r.int(0, MACHINES.length - 1), of, pieces: topics.map((topic, i) => ({ topic, quality: 0, members: of.flatMap((x, s) => (x === i ? [s] : [])) })), fragile: o.variant === "piece-fragile" && k > 1 ? r.int(0, k - 1) : null, passed: 0, agents: o.seats.map(() => ({ given: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) { if (flag(raw, "facon")) return { facon: true }; if (flag(raw, "precision")) return { precision: true }; const k = asIndex(field(raw, "aider"), s.pieces.length); return k === s.of[i] ? { facon: true } : { aider: k }; },
  demand: (s, i, c) => ("aider" in c ? { topic: s.pieces[c.aider]!.topic.id, difficulty: levelOf(s.base - 1) } : { topic: s.pieces[s.of[i]!]!.topic.id, difficulty: levelOf(s.base + ("precision" in c ? 1 : 0)) }),
  bot(s, i, r) {
    const w = weakest(s), mine = s.of[i]!, gap = s.pieces[mine]!.quality - s.pieces[w]!.quality;
    if (w !== mine && r.next() < Math.min(0.75, gap * 0.4)) return { aider: w };
    return r.next() < 0.35 ? { precision: true } : { facon: true };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue; const ok = hit(m), at = "aider" in c ? c.aider : s.of[m.seat]!, p = s.pieces[at]!, team = Math.max(1, p.members.length); if (ok) a.right++;
      const push = ("aider" in c ? s.r.help : "precision" in c ? s.r.fine : s.r.craft) * m.strength / team;
      if (ok) { p.quality = Math.min(s.r.max, r2(p.quality + push)); a.given += Math.round(push * team * 10); ev.push({ k: "aider" in c ? "aide" : "precision" in c ? "precision" : "facon", s: m.seat, t: at }); }
      else if ("precision" in c) { p.quality = Math.max(0, r2(p.quality - s.r.slip / team)); ev.push({ k: "raye", s: m.seat, t: at }); } else ev.push({ k: "loupe", s: m.seat, t: at });
    }
    if (s.fragile !== null) { const p = s.pieces[s.fragile]!; if (p.quality > 0) { p.quality = Math.max(0, r2(p.quality - 0.25)); ev.push({ k: "use", t: s.fragile }); } }
    if (s.round % 3 === 0) {
      const w = weakest(s), want = effort(s, trialOf(s.round)), hold = s.pieces[w]!.quality >= want - 0.01, last = s.round >= s.rounds; ev.push({ k: "marche", n: want });
      if (hold) { s.passed++; ev.push({ k: "tient", t: w }); if (!last) for (const p of s.pieces) p.quality = Math.min(s.r.max, r2(p.quality + s.r.trust)); } else { ev.push({ k: "casse", t: w }); if (!last) s.pieces[w]!.quality = Math.max(0, r2(s.pieces[w]!.quality - s.r.crack)); }
      if (last) return { state: s, events: ev, outcome: end(s, hold) };
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const t = trialOf(s.round), [key, names] = MACHINES[s.machine]!;
    return { round: s.round, rounds: s.rounds, machine: key, max: s.r.max, effort: effort(s, t), goal: goal(s), wait: t * 3 - s.round, final: t * 3 >= s.rounds, pieces: s.pieces.map((p, i) => ({ ...place(p.topic), key: names[i]!, quality: p.quality, members: [...p.members] })), weak: weakest(s), mine: seat === null ? null : s.of[seat]!, fragile: s.fragile, passed: s.passed, agents: s.agents.map((a) => ({ given: a.given })) };
  },
};
function end(s: GrandeInventionState, won: boolean) {
  const low = s.pieces[weakest(s)]!.quality;
  return bilan({ reason: won ? "machine-en-marche" : "piece-cassee", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.passed >= s.rounds / 3) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => low >= goal(s) * 0.75 && s.agents[i]!.right > 0 });
}
