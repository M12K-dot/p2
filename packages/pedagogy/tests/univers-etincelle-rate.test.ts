/**
 * La règle de maek, mode par mode : une réponse ratée ne fait partir aucune action, n'enlève et
 * ne rapporte aucun point. On joue des parties entières et, à chaque manche, on compare : rater
 * doit laisser la partie exactement comme si ce joueur n'avait rien fait.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { engineOf, type Engine, type Move } from "../src/univers";
import { ETINCELLE_ENGINES } from "../src/univers/age-de-l-etincelle";
import { TOPICS } from "./univers-sim";

/** Ce que le récit a le droit de dire d'une réponse ratée. */
const MISSES = ["recolte-rate", "souffle-rate", "marteau-rate", "geste-rate", "lecture-ratee", "creuse-rate", "troc-rate", "egare", "cueille-rate", "panne", "economie-ratee", "grippe", "impasse", "enseigne-rate", "loupe", "grain", "regle-rate", "produit-rate", "batit-rate", "offre-ratee", "bafouille", "doute-rate", "arret", "plant-rate", "filtre-rate", "etude-ratee", "achat-rate", "invendu", "chantier-rate"];
const begin = (e: Engine, n: number, seed: number, variant: string) => e.setup({ seed, seats: Array.from({ length: n }, (_, i) => ({ bot: false, skill: 0.7, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 2, variant, short: seed % 2 === 0, week: 3 });

describe.each(Object.keys(ETINCELLE_ENGINES).map((k) => k.split("/")[1]!))("%s : rater ne fait rien", (mode) => {
  const e = engineOf("age-de-l-etincelle", mode)!;
  it.each(e.variants.flatMap((x) => [2, 4, 9].filter((n) => n >= e.seats.min).map((n) => [x, n] as const)))("%s à %i", (variant, n) => {
    let compared = 0;
    for (let seed = 1; seed <= 6; seed++) {
      let s = begin(e, n, seed, variant); const r = new Rng(seed * 77);
      for (let turn = 0; turn < 60; turn++) {
        const moves: Move<unknown>[] = [];
        for (let i = 0; i < n; i++) if (e.active(s, i)) { const choice = e.check(s, i, e.bot(s, i, r)), asked = e.demand(s, i, choice) !== null, score = !asked || r.next() < 0.7 ? 1 : 0; moves.push({ seat: i, choice, score, strength: score }); }
        for (const m of moves) if (e.demand(s, m.seat, m.choice)) {
          const rest = moves.filter((x) => x !== m), missed = e.resolve(s, [...rest, { ...m, score: 0, strength: 0 }].sort((a, b) => a.seat - b.seat), new Rng(turn + 1)), nothing = e.resolve(s, [...rest, { seat: m.seat, choice: null, score: 0, strength: 0 }].sort((a, b) => a.seat - b.seat), new Rng(turn + 1));
          expect(missed.state).toEqual(nothing.state); expect(missed.outcome).toEqual(nothing.outcome); compared++;
          for (const ev of missed.events) if (ev.s === m.seat && !nothing.events.some((x) => JSON.stringify(x) === JSON.stringify(ev))) expect(MISSES).toContain(ev.k);
        }
        const next = e.resolve(s, moves, new Rng(turn + 1)); s = next.state; if (next.outcome) break;
      }
    }
    expect(compared).toBeGreaterThan(20);
  });
});
