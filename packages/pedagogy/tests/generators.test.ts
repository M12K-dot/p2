import { describe, expect, it } from "vitest";
import { AnswerSpec, GENERATORS, Q, checkRoot, evalNumber, generate, grade, type Difficulty, type GeneratorKey, type SimpleSpec, type Verdict } from "../src";

/** Réponse idéale déduite de la spécification (ce qu'un élève parfait taperait). */
function ideal(spec: SimpleSpec): unknown {
  switch (spec.type) {
    case "NUMERIC": return spec.expected;
    case "ROOT_SET": return spec.expected.length ? spec.expected.join(" ; ") : "∅";
    case "COEFFICIENTS": return spec.expected;
    case "MULTIPLE_CHOICE": return spec.correct;
    case "EXPRESSION": return spec.expected;
  }
}
const quadOf = (c: { a: string; b: string; c: string }) => {
  const p = (s: string) => { const [n, d] = s.split("/"); return new Q(BigInt(n!), BigInt(d ?? "1")); };
  return { a: p(c.a), b: p(c.b), c: p(c.c) };
};

const KEYS = Object.keys(GENERATORS) as GeneratorKey[];
const SEEDS = Array.from({ length: 250 }, (_, i) => i * 104729 + 17);

describe.each(KEYS)("générateur %s", (key) => {
  it.each([1, 2, 3] as Difficulty[])("difficulté %i : 250 énoncés justes et cohérents", (d) => {
    for (const seed of SEEDS) {
      const inst = generate(key, seed, d);
      expect(generate(key, seed, d)).toEqual(inst); // reproductible
      const spec = AnswerSpec.parse(inst.spec);
      const txt = [inst.statement, inst.question, ...inst.solution, ...inst.hints].join(" ");
      expect(txt, `${key} ${seed}`).not.toMatch(/NaN|undefined|Infinity|\+ −|− −|\[object/);
      // la réponse idéale est acceptée
      const answer = spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((p) => [p.id, ideal(p.spec)])) : ideal(spec as SimpleSpec);
      const r = grade(spec, answer) as Verdict;
      expect(r.status, `${key} ${seed}`).toBe("graded");
      expect(r.correct, `${key} ${seed} ${JSON.stringify(answer)}`).toBe(true);
      // les racines attendues vérifient vraiment l'équation
      const simple = spec.type === "MULTI_STEP" ? spec.parts.map((p) => p.spec) : [spec];
      for (const s of simple) {
        if (s.type === "ROOT_SET" && s.quadratic) for (const x of s.expected) expect(checkRoot(quadOf(s.quadratic), evalNumber(x))).toBe(true);
        if (s.type === "NUMERIC" && s.role === "value" && s.quadratic) {
          expect(checkRoot(quadOf(s.quadratic), evalNumber(s.expected))).toBe(true);
          for (const x of s.excluded) expect(checkRoot(quadOf(s.quadratic), evalNumber(x.value))).toBe(true);
          expect(Number(s.expected)).toBeGreaterThan(0);
        }
        if (s.type === "COEFFICIENTS") expect(s.expected.a).not.toBe("0");
      }
    }
  });
});

describe("variété", () => {
  it("les graines donnent des énoncés différents", () => {
    for (const key of KEYS) {
      const set = new Set(SEEDS.slice(0, 50).map((s) => JSON.stringify(generate(key, s, 2).spec)));
      expect(set.size, key).toBeGreaterThan(20);
    }
  });
  it("niveau 3 des racines : toujours irrationnelles", () => {
    for (const s of SEEDS) {
      const spec = generate("racines.v1", s, 3).spec as Extract<SimpleSpec, { type: "ROOT_SET" }>;
      expect(spec.expected).toHaveLength(2);
      expect(spec.expected.join()).toContain("√");
    }
  });
  it("un problème rejette la solution négative avec une explication", () => {
    const inst = generate("probleme.v1", 42, 1);
    const spec = inst.spec as Extract<SimpleSpec, { type: "NUMERIC" }>;
    const r = grade(spec, spec.excluded[0]!.value) as Verdict;
    expect(r.errorType).toBe("INVALID_IN_CONTEXT");
  });
  it("refuse une graine hors limites", () => {
    expect(() => generate("racines.v1", 0, 1)).toThrow();
    expect(() => generate("racines.v1", 1.5, 1)).toThrow();
  });
});
