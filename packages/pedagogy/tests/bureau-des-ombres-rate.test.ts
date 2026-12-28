/** La règle de tous les univers : une réponse ratée ne fait partir aucune action, n'enlève et ne rapporte aucun point. */
import { describe, expect, it } from "vitest";
import { ENGINES, Rng, ombres, type Move, type Topic } from "../src/index";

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
