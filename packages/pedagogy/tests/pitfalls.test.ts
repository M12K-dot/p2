import { describe, expect, it } from "vitest";
import { BASE_NAMES, arcadeKey, generate, grade, type AnswerSpec, type SimpleSpec } from "../src";
import { ev } from "./arcade-oracle";

type Num = Extract<SimpleSpec, { type: "NUMERIC" }>;
const numerics = (s: AnswerSpec): { spec: Num; wrap: (v: string) => unknown }[] => (s.type === "NUMERIC" ? [{ spec: s, wrap: (v) => v }]
  : s.type === "MULTI_STEP" ? s.parts.flatMap((p) => (p.spec.type === "NUMERIC" ? [{ spec: p.spec, wrap: (v: string) => Object.fromEntries(s.parts.map((x) => [x.id, x.id === p.id ? v : x.spec.type === "NUMERIC" ? x.spec.expected : ""])) }] : [])) : []);

describe("erreurs fréquentes", () => {
  it("une erreur fréquente est toujours fausse, reconnue, et expliquée dans la langue de la classe", () => {
    const covered = new Set<string>();
    for (const n of BASE_NAMES) for (const d of [1, 2, 3] as const) for (let s = 1; s <= 40; s++) for (const l of ["fr", "en"] as const) {
      const i = generate(arcadeKey(n, l), s, d);
      for (const { spec, wrap } of numerics(i.spec)) for (const p of spec.pitfalls ?? []) {
        covered.add(n);
        const at = `${n} d${d} graine ${s} ${l} : ${i.statement} ${i.question} → ${p.value} (attendu ${spec.expected})`;
        expect(Math.abs(ev(p.value) - ev(spec.expected)), at).toBeGreaterThan(1e-9);
        expect(p.why, at).not.toMatch(/undefined|NaN|\$\{/);
        if (l === "en") expect(p.why, at).not.toMatch(/[éèàùçœ]|\b(le|la|les|une|des|est)\b/);
        const r = grade(i.spec, wrap(p.value), l);
        expect(r.status, at).toBe("graded");
        if (r.status === "graded") { expect(r.correct, at).toBe(false); expect(r.feedback, at).toContain(p.why); }
      }
    }
    expect(covered.size).toBeGreaterThanOrEqual(38);
  }, 30_000);
  it("une réponse fausse ordinaire garde le message général", () => {
    const i = generate(arcadeKey("equation-1", "fr"), 5, 1), r = grade(i.spec, "1013", "fr");
    expect(r.status === "graded" && r.feedback).toBe("Ce n'est pas la bonne réponse.");
  });
});
