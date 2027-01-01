import { describe, expect, it } from "vitest";
import { generate, idealLab, isLab, labView, type Difficulty } from "@p2/pedagogy";
import { ARCADE_KEYS } from "../../../packages/pedagogy/src/generators";
import { labReady } from "@/lib/lab-board";

/** Un élève qui a tout bien posé doit toujours pouvoir envoyer sa réponse. */
describe("plateaux de laboratoire", () => {
  it("laissent partir la bonne réponse de chaque exercice", () => {
    const bloques = new Set<string>(); let vus = 0;
    for (const k of ARCADE_KEYS) for (const d of [1, 2, 3] as Difficulty[]) for (const seed of [7919, 15838, 31676]) {
      const { spec } = generate(k, seed, d); if (!isLab(spec)) continue;
      vus++; if (!labReady(labView(spec), String(idealLab(spec)))) bloques.add(`${k} ${d}`);
    }
    expect(vus).toBeGreaterThan(10_000); expect([...bloques]).toEqual([]);
  }, 180_000);
  it("retirent un énoncé quand le premier tirage est impossible", () => {
    for (let s = 1; s <= 400; s++) expect(() => generate("cas-ce-composee-5.fr.v1", s * 104729, 2)).not.toThrow();
  });
  it("attendent quand même que tout soit posé", () => {
    const { spec } = generate("cas-cm-rencontre-5.fr.v1", 7919, 1); if (!isLab(spec)) throw new Error("plateau attendu");
    const v = labView(spec), bon = String(idealLab(spec)); expect(labReady(v, "")).toBe(false); expect(labReady(v, bon.split(";")[0]!)).toBe(false);
  });
});
