/**
 * Calcul malin : chaque forme de question donne la même valeur que son
 * contrôle, recalculé sans le moteur ; chaque niveau a plusieurs formes.
 */
import { describe, expect, it } from "vitest";
import { TOPICS } from "../src/arcade/gen-malin";
import { Rng, makeCtx } from "../src/arcade/core";
import { eq, ev } from "./arcade-oracle";

const en = makeCtx("en"), fr = makeCtx("fr");
describe.each(Object.entries(TOPICS))("%s", (name, topic) => {
  it("valeur juste pour chaque forme, chaque niveau", () => {
    for (const d of [1, 2, 3] as const) {
      expect(topic.levels[d].length, `${name} niveau ${d}`).toBeGreaterThanOrEqual(1);
      topic.levels[d].forEach((t, k) => {
        for (let s = 1; s < 120; s++) {
          const [text, v, , , check] = t(new Rng(s * 7919 + k), en), value = typeof v === "number" ? v : v.toNumber();
          let got: number; try { got = ev(check); } catch (e) { throw new Error(`${name} d${d} forme ${k} : contrôle illisible « ${check} » (${(e as Error).message})`); }
          if (!eq(got, value)) expect.fail(`${name} d${d} forme ${k} : « ${text} » vaut ${value}, contrôle « ${check} » = ${got}`);
          const [tf, vf] = t(new Rng(s * 7919 + k), fr);
          expect(typeof vf === "number" ? vf : vf.toNumber(), `${name} ${tf}`).toBe(value);
        }
      });
    }
  });
});
