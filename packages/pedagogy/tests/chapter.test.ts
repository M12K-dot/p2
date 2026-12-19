import { describe, expect, it } from "vitest";
import { GENERATORS, LessonExplanation, Q, StaticExercise, WorkedExample, checkRoot, discriminant, eq2Seconde, evalNumber, grade, inputFor, solve, type Verdict } from "../src";

const { SKILLS, LESSONS, DIAGNOSTIC } = eq2Seconde;
const Qp = (s: string) => { const [n, d] = s.split("/"); return new Q(BigInt(n!), BigInt(d ?? "1")); };
const quad = (c: { a: string; b: string; c: string }) => ({ a: Qp(c.a), b: Qp(c.b), c: Qp(c.c) });

describe("chapitre Équations du second degré", () => {
  it("7 compétences, prérequis existants et sans cycle", () => {
    expect(SKILLS).toHaveLength(7);
    const codes = new Set(SKILLS.map((s) => s.code));
    for (const s of SKILLS) for (const p of s.prerequisites) {
      expect(codes.has(p)).toBe(true);
      expect(SKILLS.find((x) => x.code === p)!.order).toBeLessThan(s.order);
    }
  });
  it("7 leçons valides, chacune liée à sa compétence et à un générateur du bon type", () => {
    expect(LESSONS.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const l of LESSONS) {
      LessonExplanation.parse(l.explanation);
      WorkedExample.parse(l.workedExample);
      expect(GENERATORS[l.generator].skill).toBe(l.skill);
      expect(SKILLS.some((s) => s.code === l.skill)).toBe(true);
    }
  });
  it("diagnostic : 10 questions valides, toutes les compétences couvertes", () => {
    expect(DIAGNOSTIC).toHaveLength(10);
    expect(new Set(DIAGNOSTIC.map((d) => d.key)).size).toBe(10);
    expect(new Set(DIAGNOSTIC.map((d) => d.skill))).toEqual(new Set(SKILLS.map((s) => s.code)));
  });
  it.each(DIAGNOSTIC.map((d) => [d.key, d] as const))("%s : réponse attendue recalculée par le moteur", (_k, d) => {
    const ex = StaticExercise.parse(d.exercise);
    expect(inputFor(ex.answerSpec)).toBe(ex.statement.input);
    const s = ex.answerSpec;
    if (s.type === "NUMERIC" && s.quadratic) {
      const e = quad(s.quadratic);
      if (s.role === "delta") expect(s.expected).toBe(discriminant(e).toString());
      if (s.role === "count") expect(Number(s.expected)).toBe(solve(e).count);
      if (s.role === "value") expect(checkRoot(e, evalNumber(s.expected))).toBe(true);
    }
    if (s.type === "ROOT_SET" && s.quadratic) {
      const sol = solve(quad(s.quadratic));
      expect(s.expected).toHaveLength(sol.count);
      for (const x of s.expected) expect(checkRoot(quad(s.quadratic), evalNumber(x))).toBe(true);
    }
    const ideal = s.type === "ROOT_SET" ? (s.expected.join(";") || "∅") : s.type === "MULTIPLE_CHOICE" ? s.correct : s.type === "NUMERIC" ? s.expected : s.type === "COEFFICIENTS" ? s.expected : "";
    expect((grade(s, ideal) as Verdict).correct).toBe(true);
  });
});
