/** La règle de tous les univers : une réponse ratée ne fait partir aucune action, n'enlève et ne rapporte aucun point. */
import { describe, expect, it } from "vitest";
import { Rng, holdBack, ombres, type Move, type Topic } from "../src/index";

const topics: Topic[] = Array.from({ length: 18 }, (_, i) => ({ id: `t${i}`, subject: ["MATH", "FRENCH", "SCIENCE"][i % 3]!, label: `Chapitre ${i}`, shapes: ["calculer"] as never }));
/** Ce que la scène peut dire d'une réponse ratée : rien d'autre ne doit partir. */
const MISSED = new Set(["piste-froide", "silence", "scelle-tient", "bredouille", "objection", "etude-ratee", "mandat-refuse", "cachet", "sans-reponse", "marge-vide", "pas-ecoute", "tiroir-ferme", "scelles-rates", "fouille-vaine", "cle-coincee", "muet", "leurre-rate", "micro-coupe", "accusation-perdue", "indice-ferme"]);
type Any = Record<string, unknown>;
/** Les visages qu'on raye dans son carnet sont des notes, pas une action. */
const still = (s: unknown) => JSON.parse(JSON.stringify(s, (k, v: unknown) => (k === "struck" ? undefined : v))) as Any;

describe.each(Object.entries(ombres.BUREAU_ENGINES))("%s", (_, e) => {
  it.each([...e.variants])("%s : rater, c'est ne rien faire", (variant) => {
    let seen = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const n = Math.max(e.seats.min, Math.min(e.seats.max, 6)), r = new Rng(seed); let s = e.setup({ seed, seats: Array.from({ length: n }, (_, i) => ({ bot: i > 0, skill: 0.7, team: e.teams ? i % 2 : 0 })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: false, week: seed });
      for (let turn = 0; turn < 40; turn++) {
        const all: Move<unknown>[] = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: 1, strength: 1 })), asked = (m: Move<unknown>) => e.demand(s, m.seat, m.choice) !== null;
        for (const who of [null, ...all.filter(asked).map((m) => m.seat)]) {
          const miss = (m: Move<unknown>) => asked(m) && (who === null || m.seat === who); if (!all.some(miss)) continue; seen++;
          const bad = e.resolve(s, all.map((m) => (miss(m) ? { ...m, score: 0.2, strength: 0.2 } : m)), new Rng(9)), none = e.resolve(s, all.map((m) => (miss(m) ? { ...m, choice: null, score: 0, strength: 0 } : m)), new Rng(9));
          expect(still(bad.state)).toEqual(still(none.state)); expect(bad.outcome).toEqual(none.outcome);
          for (const x of bad.events) if (!none.events.some((y) => JSON.stringify(y) === JSON.stringify(x))) expect(MISSED.has(x.k), x.k).toBe(true);
        }
        const out = e.resolve(s, all, r); s = out.state; if (out.outcome) break;
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
});

/** Ce que l'équipe de l'élève a fait avancer : rien ne doit y bouger s'il rate et que les guerriers, eux, réussissent toujours. */
const GAINS: Record<string, (s: never) => unknown> = {
  "les-informations-confidentielles": (s: { known: unknown[]; points: number[] }) => [s.known.flat().length, s.points],
  "la-guerre-des-detectives": (s: { sides: { clues: unknown[]; won: number; warrants: number }[] }) => [s.sides[0]!.clues.length, s.sides[0]!.won, s.sides[0]!.warrants],
  "la-course-aux-preuves": (s: { held: number[][]; points: number[] }) => [s.held[0], s.points[0], s.points[2], s.points[4]],
  "le-cas-impossible": (s: { open: boolean[] }) => s.open.filter(Boolean).length,
  "le-criminel-cache": (s: { cards: unknown[] }) => s.cards.length,
  "l-infiltre": (s: { tips: unknown[][] }) => s.tips.flat().length,
  "le-tribunal": (s: { seats: { points: number }[] }) => s.seats[0]!.points,
} as never;
describe("avec des guerriers qui ne se trompent jamais", () => {
  const setup = (code: string, seed: number, n: number, pupils: number) => { const e = ombres.BUREAU_ENGINES[`${ombres.BUREAU}/${code}`]!; return { e, s: e.setup({ seed, seats: Array.from({ length: n }, (_, i) => ({ bot: i >= pupils, skill: 1, team: e.teams ? i % 2 : 0 })), topics, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: false, week: 1 }) }; };
  it.each(Object.keys(GAINS))("%s : l'élève rate, son camp n'avance pas ; il réussit, le camp avance", (code) => {
    let moved = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { e, s } = setup(code, seed, 6, 1), hidden = (s as Any).liar ?? (s as Any).spy; if (hidden === 0) continue; // seul contre tous : les autres sont ses adversaires
      const r = new Rng(seed), gain = GAINS[code]!, who = Array.from({ length: 6 }, (_, i) => ({ student: i === 0, real: i === 0, team: e.teams ? i % 2 : 0 }));
      const turn = (score: number) => { const moves = Array.from({ length: 6 }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(seed * 100 + i))), score: i ? 1 : score, strength: i ? 1 : score })), kept = holdBack(e, s, moves, who); return { out: e.resolve(s, kept.moves, r), kept }; };
      const miss = turn(0.4), good = turn(1); expect(gain(miss.out.state as never)).toEqual(gain(s as never));
      if (JSON.stringify(gain(good.out.state as never)) !== JSON.stringify(gain(s as never))) moved++;
    }
    expect(moved).toBeGreaterThan(8);
  });
  it.each(Object.keys(ombres.BUREAU_ENGINES))("%s : deux élèves, un juste et un faux, seul le premier agit", (key) => {
    const code = key.split("/")[1]!; let acted = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const n = ombres.BUREAU_ENGINES[key]!.seats.max >= 4 ? 4 : ombres.BUREAU_ENGINES[key]!.seats.max; if (n < 2) return;
      const { e, s } = setup(code, seed, n, 2), who = Array.from({ length: n }, (_, i) => ({ student: i < 2, real: i < 2, team: e.teams ? i % 2 : 0 })), pick = (i: number) => e.check(s, i, e.bot(s, i, new Rng(seed * 10 + i)));
      const turn = (second: "faux" | "absent") => { const moves = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => i === 1 && second === "absent" ? { seat: 1, choice: null, score: 0, strength: 0 } : { seat: i, choice: pick(i), score: i === 1 ? 0 : 1, strength: i === 1 ? 0 : 1 }), kept = holdBack(e, s, moves, who); return e.resolve(s, kept.moves, new Rng(seed)); };
      const wrong = turn("faux"), out = turn("absent"); expect(wrong.state).toEqual(out.state);
      if (JSON.stringify(wrong.state) !== JSON.stringify(s)) acted++;
    }
    expect(acted).toBeGreaterThan(0);
  });
  it.each(["le-criminel-cache", "l-infiltre"])("%s : quand la table attend, la personne cachée ne continue pas seule", (code) => {
    for (let seed = 1; seed <= 40; seed++) {
      const { e, s } = setup(code, seed, 6, 2), moves = Array.from({ length: 6 }, (_, i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(seed + i))), score: i < 2 ? 0 : 1, strength: i < 2 ? 0 : 1 })), kept = holdBack(e, s, moves, moves.map((_, i) => ({ student: i < 2, real: i < 2, team: 0 })));
      expect(e.resolve(s, kept.moves, new Rng(1)).events.filter((x) => (x.k === "fiche" || x.k === "consulte") && x.s! >= 2)).toEqual([]); expect(new Set(kept.events.flatMap((x) => x.to)).size).toBe(2);
    }
  });
  it("L'Infiltré : la brigade voit tout le monde consulter, l'infiltré aussi", () => {
    for (let seed = 1; seed <= 30; seed++) { const { e, s } = setup("l-infiltre", seed, 6, 6), out = e.resolve(s, Array.from({ length: 6 }, (_, i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(seed + i))), score: 1, strength: 1 })), new Rng(seed)), spy = (s as { spy: number }).spy, mate = spy === 0 ? 1 : 0; expect(new Set(out.events.filter((x) => x.k === "consulte" && (!x.to || x.to.includes(mate))).map((x) => x.s)).size).toBe(6); }
  });
});
