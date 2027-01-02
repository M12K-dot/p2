import { describe, expect, it } from "vitest";
import { Q, equals, evalNumber, evalPoly, formatReal, grade, parseRootSet, polyEquals, quad, solve, type Verdict } from "../src";

const g = (spec: unknown, ans: unknown) => grade(spec, ans) as Verdict;
const ctx = (a: string, b: string, c: string) => ({ a, b, c });

describe("nombres exacts", () => {
  it("évalue fractions, décimaux et racines", () => {
    expect(formatReal(evalNumber("1/2 + 1/3"))).toBe("5/6");
    expect(equals(evalNumber("0,5"), evalNumber("1/2"))).toBe(true);
    expect(equals(evalNumber("2/4"), evalNumber("0.5"))).toBe(true);
    expect(formatReal(evalNumber("√12"))).toBe("2√3");
    expect(formatReal(evalNumber("√8/2"))).toBe("√2");
    expect(equals(evalNumber("(1+√5)/2"), evalNumber("0,5 + √5/2"))).toBe(true);
    expect(equals(evalNumber("√2·√2"), evalNumber("2"))).toBe(true);
    expect(equals(evalNumber("1/(√2)"), evalNumber("√2/2"))).toBe(true);
  });
  it("refuse ce qui n'a pas de sens", () => {
    expect(() => evalNumber("√(-4)")).toThrow();
    expect(() => evalNumber("1/0")).toThrow();
    expect(() => evalNumber("2+")).toThrow();
  });
  it("reconnaît des polynômes égaux sous des formes différentes", () => {
    expect(polyEquals(evalPoly("(x-1)(x+2)"), evalPoly("x²+x-2"))).toBe(true);
    expect(polyEquals(evalPoly("2(x-3)^2"), evalPoly("2x^2-12x+18"))).toBe(true);
    expect(polyEquals(evalPoly("x²+x"), evalPoly("x²-x"))).toBe(false);
  });
});

describe("résolution", () => {
  it("Δ > 0, racines entières", () => {
    const s = solve(quad(1, -5, 6));
    expect(s.delta.toString()).toBe("1");
    expect(s.roots.map((r) => formatReal(r))).toEqual(["2", "3"]);
  });
  it("Δ > 0, racines irrationnelles simplifiées", () => {
    const s = solve(quad(1, -2, -2));
    expect(s.delta.toString()).toBe("12");
    expect(s.roots.map((r) => formatReal(r))).toEqual(["1 − √3", "1 + √3"]);
  });
  it("Δ = 0", () => {
    const s = solve(quad(4, -4, 1));
    expect(s.count).toBe(1);
    expect(formatReal(s.roots[0]!)).toBe("1/2");
  });
  it("Δ < 0", () => {
    const s = solve(quad(1, 1, 1));
    expect(s.count).toBe(0);
    expect(s.steps.join(" ")).toMatch(/aucune solution/i);
  });
  it("coefficients rationnels", () => {
    const s = solve(quad(new Q(1n, 2n), new Q(-1n), new Q(-4n)));
    expect(s.roots.map((r) => formatReal(r))).toEqual(["−2", "4"]);
  });
});

describe("lecture des ensembles de solutions", () => {
  it.each([
    ["S = {2 ; 3}", 2], ["x = 2 ou x = 3", 2], ["3;2", 2], ["x₁ = 2 et x₂ = 3", 2],
    ["∅", 0], ["aucune solution", 0], ["S = {}", 0], ["1,5 ; 2", 2],
  ])("%s", (raw, n) => expect(parseRootSet(raw)).toHaveLength(n));
});

describe("correction : ensembles de solutions", () => {
  const spec = { type: "ROOT_SET", expected: ["2", "3"], quadratic: ctx("1", "-5", "6") };
  it("accepte toute forme équivalente, dans n'importe quel ordre", () => {
    for (const a of ["S = {2 ; 3}", "3 ; 2", "x = 3 ou x = 2", "6/3 ; 3", "2,0 ; 3"]) expect(g(spec, a).correct).toBe(true);
  });
  it("valeurs exactes irrationnelles équivalentes", () => {
    const s = { type: "ROOT_SET", expected: ["1-√3", "1+√3"], quadratic: ctx("1", "-2", "-2") };
    expect(g(s, "(2-√12)/2 ; (2+√12)/2").correct).toBe(true);
    expect(g(s, "1+√3;1-√3").correct).toBe(true);
    const approx = g(s, "-0,73 ; 2,73");
    expect(approx.correct).toBe(false);
    expect(approx.errorType).toBe("APPROXIMATION");
    expect(approx.score).toBe(0.5);
    expect(g({ ...s, allowApprox: true }, "-0,73 ; 2,73").correct).toBe(true);
  });
  it("un décimal exact égal à une fraction est toujours juste", () => {
    expect(g({ type: "ROOT_SET", expected: ["1/2"] }, "0,5").correct).toBe(true);
  });
  it("diagnostique −b oublié", () => expect(g(spec, "-2 ; -3").errorType).toBe("SIGN_ERROR_B"));
  it("diagnostique la division par a", () => {
    const s = { type: "ROOT_SET", expected: ["1/2", "1"], quadratic: ctx("2", "-3", "1") };
    expect(g(s, "1 ; 2").errorType).toBe("FORGOT_2A");
  });
  it("diagnostique Δ à la place de √Δ", () => {
    const s = { type: "ROOT_SET", expected: ["-1", "3"], quadratic: ctx("1", "-2", "-3") };
    expect(g(s, "-7 ; 9").errorType).toBe("FORGOT_SQRT");
  });
  it("solution manquante : demi-point", () => {
    const r = g(spec, "2");
    expect(r.errorType).toBe("MISSING_ROOT");
    expect(r.score).toBe(0.5);
  });
  it("valeur en trop", () => expect(g(spec, "2 ; 3 ; 4").errorType).toBe("EXTRA_ROOT"));
  it("solutions oubliées et solutions inventées", () => {
    expect(g(spec, "∅").errorType).toBe("MISSED_ROOTS");
    expect(g({ type: "ROOT_SET", expected: [], quadratic: ctx("1", "1", "1") }, "1 ; 2").errorType).toBe("ROOTS_WITH_NEGATIVE_DELTA");
    expect(g({ type: "ROOT_SET", expected: [], quadratic: ctx("1", "1", "1") }, "pas de solution").correct).toBe(true);
  });
  it("une saisie illisible n'est pas une erreur notée", () => {
    expect(grade(spec, "deux et trois").status).toBe("unreadable");
    expect(grade(spec, "").status).toBe("unreadable");
    expect(grade(spec, "x^2").status).toBe("unreadable");
  });
});

describe("correction : Δ et nombre de solutions", () => {
  const d = { type: "NUMERIC", expected: "17", role: "delta", quadratic: ctx("2", "-3", "-1") };
  it("accepte Δ = 17 sous plusieurs formes", () => {
    for (const a of ["17", "Δ = 17", "delta=17", "34/2"]) expect(g(d, a).correct).toBe(true);
  });
  it("erreurs classiques sur Δ", () => {
    expect(g(d, "1").errorType).toBe("DELTA_SIGN"); // 9 − 8
    expect(g(d, "-1").errorType).toBe("SQUARE_OF_NEGATIVE"); // −9 + 8
    expect(g(d, "5").errorType).toBe("FORGOT_SQUARE"); // −3 + 8
    expect(g(d, "13").errorType).toBe("DELTA_FACTOR"); // 9 + 4
  });
  it("nombre de solutions", () => {
    const c = { type: "NUMERIC", expected: "0", role: "count", quadratic: ctx("1", "1", "1") };
    expect(g(c, "0").correct).toBe(true);
    const r = g(c, "2");
    expect(r.errorType).toBe("COUNT_RULE");
    expect(r.feedback).toMatch(/négatif/);
  });
});

describe("correction : coefficients", () => {
  const s = { type: "COEFFICIENTS", expected: ctx("2", "-3", "1") };
  it("juste, et proportionnel accepté", () => {
    expect(g(s, { a: "2", b: "-3", c: "1" }).correct).toBe(true);
    const p = g(s, { a: "-4", b: "6", c: "-2" });
    expect(p.correct).toBe(true);
    expect(p.feedback).toMatch(/multipliée/);
    expect(g({ ...s, acceptProportional: false }, { a: "-4", b: "6", c: "-2" }).correct).toBe(false);
  });
  it("signe et ordre", () => {
    const r = g(s, { a: "2", b: "3", c: "1" });
    expect(r.errorType).toBe("SIGN_COEFF");
    expect(r.score).toBeCloseTo(2 / 3);
    expect(g(s, { a: "1", b: "-3", c: "2" }).errorType).toBe("ORDER_COEFF");
    expect(g(s, { a: "0", b: "-3", c: "1" }).errorType).toBe("A_ZERO");
  });
});

describe("correction : QCM, expressions, étapes", () => {
  it("QCM avec explication de l'erreur choisie", () => {
    const s = { type: "MULTIPLE_CHOICE", options: [{ id: "a", label: "2" }, { id: "b", label: "1" }, { id: "c", label: "0" }], correct: "a", explanations: { c: "Δ = 1 > 0." } };
    expect(g(s, "a").correct).toBe(true);
    expect(g(s, "c").feedback).toBe("Δ = 1 > 0.");
    expect(grade(s, "z").status).toBe("unreadable");
  });
  it("forme développée équivalente", () => {
    const s = { type: "EXPRESSION", expected: "(x-2)(x-3)" };
    expect(g(s, "x²-5x+6").correct).toBe(true);
    expect(g(s, "x^2 - 5x + 7").errorType).toBe("NOT_EQUIVALENT");
  });
  it("exercice en plusieurs étapes : score partiel et première étape fausse", () => {
    const s = {
      type: "MULTI_STEP",
      parts: [
        { id: "delta", label: "Δ", spec: { type: "NUMERIC", expected: "1", role: "delta", quadratic: ctx("1", "-5", "6") } },
        { id: "racines", label: "Solutions", spec: { type: "ROOT_SET", expected: ["2", "3"], quadratic: ctx("1", "-5", "6") } },
      ],
    };
    const ok = g(s, { delta: "1", racines: "2;3" });
    expect(ok.correct).toBe(true);
    const half = g(s, { delta: "49", racines: "2;3" });
    expect(half.correct).toBe(false);
    expect(half.score).toBe(0.5);
    expect(half.errorType).toBe("DELTA_SIGN");
    expect(grade(s, { delta: "1" }).status).toBe("unreadable");
  });
  it("équation proportionnelle : le Δ de l'élève (k²Δ) est accepté à l'étape suivante", () => {
    const e = ctx("1", "-5", "4");
    const s = {
      type: "MULTI_STEP",
      parts: [
        { id: "coef", label: "Forme", spec: { type: "COEFFICIENTS", expected: e } },
        { id: "delta", label: "Δ", spec: { type: "NUMERIC", expected: "9", role: "delta", quadratic: e } },
        { id: "racines", label: "Solutions", spec: { type: "ROOT_SET", expected: ["1", "4"], quadratic: e } },
      ],
    };
    expect(g(s, { coef: { a: "-1", b: "5", c: "-4" }, delta: "9", racines: "1;4" }).correct).toBe(true); // (−1)²·9
    expect(g(s, { coef: { a: "2", b: "-10", c: "8" }, delta: "36", racines: "4;1" }).correct).toBe(true); // 2²·9
    const wrong = g(s, { coef: { a: "2", b: "-10", c: "8" }, delta: "9", racines: "1;4" });
    expect(wrong.correct).toBe(false);
    expect((wrong.parts!.delta as Verdict).correct).toBe(false);
  });
  it("exposants unicode : x² n'est jamais lu comme 2x", () => {
    expect(polyEquals(evalPoly("2x²"), evalPoly("2*x^2"))).toBe(true);
    expect(formatReal(evalNumber("3²"))).toBe("9");
    expect(formatReal(evalNumber("(−3)²"))).toBe("9");
    expect(formatReal(evalNumber("−3²"))).toBe("−9");
  });
  it("refuse une spécification invalide", () => {
    expect(() => grade({ type: "ROOT_SET", expected: ["1", "2", "3"] }, "1")).toThrow();
  });
});
