/**
 * L'équilibre du Grand Plateau, simulé comme le serveur le joue : de vrais élèves, des guerriers, et `holdBack`.
 *   npx tsx tests/plateau-equilibre.ts [mode] [parties]
 */
import { pathToFileURL } from "node:url";
import { Rng } from "../src/rng";
import { botScore, botSkill, holdBack, type Engine, type Ev, type Move, type Outcome } from "../src/univers";
import { GRAND_PLATEAU } from "../src/univers/grand-plateau";
import { TOPICS } from "./univers-sim";

export type Game = { outcome: Outcome; events: Ev[]; turns: number; states: unknown[] };
/** `pupils` : réussite de chaque élève ; le reste des places va aux guerriers, comme dans `begin`. */
export function game(e: Engine, o: { seed: number; pupils: number[]; variant?: string; short?: boolean; difficulty?: 1 | 2 | 3; skill?: number; rules?: object; keep?: boolean }): Game {
  const r = new Rng(o.seed * 7919 + 1), n = o.pupils.length; let free = Math.max(0, Math.min(e.seats.max, e.room?.(n) ?? Math.max(e.seats.min, e.seats.fill)) - n);
  const team = o.pupils.map((_, i) => (e.teams ? i % 2 : 0)), size = (t: number) => team.filter((x) => x === t).length; if (e.teams) free = Math.max(free, Math.abs(size(0) - size(1)) + (n === 1 ? 1 : 0));
  for (let i = 0; i < free; i++) team.push(e.teams ? (size(1) < size(0) ? 1 : 0) : 0);
  const skill = team.map((_, i) => o.pupils[i] ?? o.skill ?? botSkill(r));
  let s = e.setup({ seed: o.seed, seats: team.map((t, i) => ({ bot: i >= n, skill: skill[i]!, team: t })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: o.difficulty ?? 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: o.seed });
  const events: Ev[] = [], states: unknown[] = [s];
  for (let turn = 1; turn < 200; turn++) {
    const moves: Move<unknown>[] = [];
    for (let i = 0; i < team.length; i++) if (e.active(s, i)) { const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = !d ? 1 : i < n ? (r.next() < skill[i]! ? 1 : 0) : botScore(skill[i]!, d.difficulty, r); moves.push({ seat: i, choice: c, score, strength: score }); }
    const kept = holdBack(e, s, moves, team.map((t, i) => ({ student: i < n, real: i < n, team: t }))), out = e.resolve(s, kept.moves, r);
    s = out.state; events.push(...kept.events, ...out.events); if (o.keep) states.push(s);
    if (out.outcome) return { outcome: out.outcome, events, turns: turn, states };
  }
  throw new Error("partie sans fin");
}
if (import.meta.url === pathToFileURL(process.argv[1]!).href) {
  const only = process.argv[2], N = Number(process.argv[3] ?? 200);
  for (const [k, e] of Object.entries(GRAND_PLATEAU)) if (!only || only === k) for (const variant of e.variants) for (const short of [false, true]) {
    const rate = (p: number[], a = N) => { let w = 0, t = 0, st = 0; for (let i = 0; i < a; i++) { const g = game(e, { seed: i + 1, pupils: p, variant, short }); w += Number(g.outcome.results[0]!.won); t += g.turns; st += g.outcome.results[0]!.stars; } return `${String(Math.round((100 * w) / a)).padStart(3)}% (${(t / a).toFixed(1)} m, ${(st / a).toFixed(1)}*)`; };
    console.log(k.padEnd(30), variant.padEnd(10), short ? "court" : "long ", "| 40:", rate([0.4]), "| 60:", rate([0.6]), "| 80:", rate([0.8]), "| 95:", rate([0.95]), "| 3 élèves 65:", rate([0.65, 0.65, 0.65], N / 2));
  }
}
