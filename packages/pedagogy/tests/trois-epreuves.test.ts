import { describe, expect, it } from "vitest";
import { ENGINES } from "../src/univers";
import { play } from "./univers-sim";
import type { StrategieState } from "../src/univers/trois-epreuves/strategie";

const F = "trois-epreuves";
describe("Les Trois Épreuves : une partie se mérite", () => {
  it("parchemins : la tour n'ouvre qu'à la troisième manche, personne ne finit avant", () => {
    const e = ENGINES[`${F}/parchemins-sacres`]!;
    for (const variant of e.variants) for (let seed = 1; seed <= 150; seed++) {
      const p = play(e, { seed, seats: 12, skill: 1, variant, short: true });
      p.states.slice(0, 3).forEach((s) => { for (let i = 0; i < 12; i++) expect(e.active(s as never, i)).toBe(true); });
      expect(p.turns).toBeGreaterThanOrEqual(3);
    }
  });
  it("stratégie : porté par son camp sans une bonne réponse, on ne gagne pas", () => {
    const e = ENGINES[`${F}/test-de-strategie`]!; let carried = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const p = play(e, { seed, seats: 6, skill: 0.2 }), s = p.states.at(-1) as StrategieState, up = s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1;
      p.outcome.results.forEach((r) => { const none = s.agents[r.seat]!.right === 0; if (none && s.team[r.seat] === up) carried++; expect(r.won).toBe(!none && s.team[r.seat] === up); if (none) expect(r.stars).toBe(0); });
    }
    expect(carried).toBeGreaterThan(0);
  });
});
