/**
 * Test d'Éveil (combat contre soi). Un escalier de douze paliers, et une seule question : jusqu'où ?
 *
 * Monter rend tout plus dur. On choisit entre deux voies, donc entre deux sujets. Rater coûte
 * un souffle, et l'on reste où l'on est. Poser une ancre (plus facile) retient le prochain raté : il
 * ne coûte rien. À partir du septième, les indices ne comptent plus. Trois réussites de suite : l'éveil,
 * et la montée suivante vaut deux paliers.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, clone, drawTopics, hit, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, oneOf, rankBy, stars } from "./commun";

export const EveilRules = z.object({
  rounds: z.int().min(5).max(20).default(12), shortRounds: z.int().min(4).max(12).default(8), top: z.int().min(6).max(20).default(12), line: z.int().min(2).max(12).default(6), shortLine: z.int().min(2).max(10).default(4),
  hearts: z.int().min(1).max(6).default(3), awake: z.int().min(2).max(6).default(3), bare: z.int().min(2).max(20).default(7), rests: z.int().min(0).max(5).default(2),
});
type R = z.infer<typeof EveilRules>;
type Player = { at: number; best: number; anchor: number; hearts: number; run: number; awake: boolean; rests: number; right: number; ways: [Topic, Topic]; rock: Topic };
export type EveilState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; goal: number; pool: Topic[]; players: Player[] };
export type EveilChoice = { act: "monter"; voie: 0 | 1 } | { act: "ancrer" } | { act: "souffler" };
export type EveilView = {
  round: number; rounds: number; top: number; goal: number; bare: number; streak: number; hearts: number; level: Difficulty | null;
  mine: { at: number; best: number; anchor: number; hearts: number; run: number; awake: boolean; rests: number; ways: { topic: string; subject: string }[]; rock: { topic: string; subject: string }; /** Ce palier se passe sans indice. */ bare: boolean; anchors: boolean } | null;
  players: { at: number; best: number; hearts: number; awake: boolean }[];
};
/** Difficulté d'un palier : le réglage de la partie décale tout l'escalier. */
export const stepLevel = (step: number, base: Difficulty): Difficulty => clamp(1 + Math.floor((step + [0, 0, 2, 4][base]!) / 5), 1, 3) as Difficulty;
const deal = (pool: Topic[], r: Rng) => { const [a, b, c] = r.shuffle(pool); return { ways: [a!, b ?? a!] as [Topic, Topic], rock: c ?? a! }; };
const goalAt = (p: Player) => p.at + (p.awake ? 2 : 1);

export const eveil: Engine<EveilState, EveilChoice, EveilView, R> = {
  rules: EveilRules, variants: ["classique", "sans-filet"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), pool = drawTopics(o.topics, Math.min(14, Math.max(3, o.topics.length)), r);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, goal: o.short ? o.rules.shortLine : o.rules.line, pool, players: o.seats.map(() => ({ at: 0, best: 0, anchor: 0, hearts: o.rules.hearts, run: 0, awake: false, rests: o.rules.rests, right: 0, ...deal(pool, r) })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.players[i]!.hearts > 0 && s.players[i]!.at < s.r.top,
  check(s, i, raw) {
    const p = s.players[i]!, act = oneOf(raw, "act", ["monter", "ancrer", "souffler"] as const);
    if (act === "monter") return { act, voie: between(raw, "voie", 0, 1) as 0 | 1 };
    if (s.variant === "sans-filet") throw new RuleError("sans-filet");
    if (act === "ancrer") { if (p.anchor > 0 || p.at === 0) throw new RuleError("deja-ancre"); return { act }; }
    if (p.hearts >= s.r.hearts) throw new RuleError("souffle-plein"); if (p.rests <= 0) throw new RuleError("plus-de-pause"); return { act };
  },
  demand(s, i, c) { const p = s.players[i]!; return c.act === "souffler" ? null : c.act === "ancrer" ? { topic: p.rock.id, difficulty: clamp(stepLevel(p.at, s.base) - 1, 1, 3) as Difficulty } : { topic: p.ways[c.voie].id, difficulty: stepLevel(goalAt(p), s.base) }; },
  bot(s, i, r) {
    const p = s.players[i]!, free = s.variant !== "sans-filet";
    if (free && p.hearts === 1 && p.rests > 0 && r.next() < 0.7) return { act: "souffler" };
    if (free && p.at >= 3 && p.anchor === 0 && p.hearts < s.r.hearts && r.next() < 0.35) return { act: "ancrer" };
    return { act: "monter", voie: r.int(0, 1) as 0 | 1 };
  },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], need = s.variant === "sans-filet" ? Math.max(2, s.r.awake - 1) : s.r.awake;
    for (const [i, p] of s.players.entries()) {
      if (p.hearts <= 0 || p.at >= s.r.top) continue;
      const m = moves.find((x) => x.seat === i), c = m?.choice;
      if (!m || !c) { p.run = 0; p.awake = false; continue; }
      if (c.act === "souffler") { p.hearts++; p.rests--; p.run = 0; p.awake = false; ev.push({ k: "souffle", s: i, n: p.hearts }); continue; }
      // en haut, un indice suffit à faire rater : la marche doit être passée seul
      const to = goalAt(p), ok = hit(m) && (c.act !== "monter" || to < s.r.bare || m.strength >= m.score - 0.001);
      if (ok) {
        p.right++; p.run++;
        if (c.act === "ancrer") { p.anchor = p.at; ev.push({ k: "ancre", s: i, n: p.at }); }
        else { const was = p.awake; p.at = Math.min(s.r.top, to); p.best = Math.max(p.best, p.at); p.awake = false; if (was) p.run = 0; ev.push({ k: was ? "envol" : "monte", s: i, n: p.at }); }
        if (p.run >= need) { p.awake = true; p.run = 0; ev.push({ k: "eveil", s: i }); }
        if (p.at >= s.r.top) ev.push({ k: "sommet", s: i });
      } else {
        p.run = 0; p.awake = false; const held = p.anchor > 0; if (held) p.anchor = 0; else p.hearts--;
        ev.push({ k: held ? "ancre-tient" : hit(m) ? "indice" : "tremble", s: i, n: p.at }); if (p.hearts <= 0) ev.push({ k: "limite", s: i, n: p.best });
      }
    }
    if (s.round >= s.rounds || s.players.every((p) => p.hearts <= 0 || p.at >= s.r.top)) return { state: s, events: ev, outcome: end(s) };
    s.round++; for (const p of s.players) Object.assign(p, deal(s.pool, r));
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const p = seat === null ? null : s.players[seat]!, t = (x: Topic) => ({ topic: x.label, subject: x.subject });
    return {
      round: s.round, rounds: s.rounds, top: s.r.top, goal: s.goal, bare: s.r.bare, streak: s.variant === "sans-filet" ? Math.max(2, s.r.awake - 1) : s.r.awake, hearts: s.r.hearts, level: p ? stepLevel(goalAt(p), s.base) : null,
      mine: p ? { at: p.at, best: p.best, anchor: p.anchor, hearts: p.hearts, run: p.run, awake: p.awake, rests: p.rests, ways: p.ways.map(t), rock: t(p.rock), bare: goalAt(p) >= s.r.bare, anchors: s.variant !== "sans-filet" } : null,
      players: s.players.map((x) => ({ at: x.at, best: x.best, hearts: x.hearts, awake: x.awake })),
    };
  },
};

function end(s: EveilState): Outcome {
  const won = (p: Player) => p.best >= s.goal, ranks = rankBy(s.players.map((p) => [p.best, p.hearts, p.right]));
  return { won: s.players.some(won), reason: s.players.some(won) ? "eveille" : "endormi", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.best * 10 + p.right, stars: stars(won(p), p.best >= s.goal + 2, p.best >= s.goal + 4) })) };
}
