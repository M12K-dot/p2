import { describe, expect, it } from "vitest";
import { AdaptiveRules, DEFAULT_RULES as R, applyAttempt, diagnose, difficultyFor, emptyState, recommend, unlockState, type SkillNode, type SkillState } from "../src";

const now = new Date("2026-12-18T10:00:00Z");
const ok = { score: 1, hintsUsed: 0, errorType: null, correct: true };
const run = (n: number, a = ok, s: SkillState = emptyState()) => { for (let i = 0; i < n; i++) s = applyAttempt(s, a, R, now).state; return s; };
const SK: SkillNode[] = [
  { code: "EQ2_RECONNAITRE", name: "Reconnaître", order: 1, prerequisites: [] },
  { code: "EQ2_COEFFICIENTS", name: "Coefficients", order: 2, prerequisites: ["EQ2_RECONNAITRE"] },
  { code: "EQ2_DISCRIMINANT", name: "Discriminant", order: 3, prerequisites: ["EQ2_COEFFICIENTS"] },
];

describe("règles", () => {
  it("les règles par défaut sont valides et les incohérences refusées", () => {
    expect(AdaptiveRules.parse(R)).toEqual(R);
    expect(AdaptiveRules.safeParse({ ...R, mastery: { ...R.mastery, fragileAt: 0.9, masteredAt: 0.8 } }).success).toBe(false);
  });
});

describe("maîtrise", () => {
  it("il faut plusieurs bonnes réponses pour maîtriser", () => {
    expect(run(1).status).toBe("LEARNING");
    expect(run(3).status).not.toBe("MASTERED");
    const s = run(4);
    expect(s.status).toBe("MASTERED");
    expect(s.nextReviewAt!.getTime() - now.getTime()).toBe(7 * 86_400_000);
  });
  it("les indices réduisent le gain, jamais au point d'être pénalisant", () => {
    const sans = applyAttempt(emptyState(), ok, R, now).state.mastery;
    const avec = applyAttempt(emptyState(), { ...ok, hintsUsed: 2 }, R, now);
    expect(avec.state.mastery).toBeLessThan(sans);
    expect(avec.state.mastery).toBeGreaterThan(0);
    expect(avec.reasons.join(" ")).toMatch(/2 indices/);
  });
  it("une compétence maîtrisée qui reçoit une erreur devient fragile, avec révision le lendemain", () => {
    const s = applyAttempt(run(6), { score: 0, hintsUsed: 0, errorType: "DELTA_SIGN", correct: false }, R, now);
    expect(s.state.status).toBe("FRAGILE");
    expect(s.state.errorCounts.DELTA_SIGN).toBe(1);
    expect(s.reasons.join(" ")).toMatch(/fragile/);
    expect(s.state.nextReviewAt!.getTime() - now.getTime()).toBe(86_400_000);
  });
  it("la difficulté suit la maîtrise", () => {
    expect(difficultyFor(emptyState(), R).difficulty).toBe(1);
    expect(difficultyFor(run(2), R).difficulty).toBe(2);
    expect(difficultyFor(run(4), R).difficulty).toBe(3);
  });
});

describe("recommandations", () => {
  it("commence par la première compétence, puis débloque la suivante", () => {
    const st = new Map<string, SkillState>();
    expect(recommend(SK, st, R, now)).toMatchObject({ kind: "learn", skill: "EQ2_RECONNAITRE" });
    expect(unlockState(SK[1]!, st, SK, R)).toMatchObject({ unlocked: false });
    expect(unlockState(SK[1]!, st, SK, R).reason).toMatch(/Reconnaître/);
    st.set("EQ2_RECONNAITRE", run(4));
    expect(recommend(SK, st, R, now)).toMatchObject({ kind: "learn", skill: "EQ2_COEFFICIENTS" });
  });
  it("une erreur répétée envoie vers la compétence en cause", () => {
    const st = new Map<string, SkillState>([["EQ2_RECONNAITRE", run(5)], ["EQ2_COEFFICIENTS", run(2)]]);
    let d = run(1);
    for (let i = 0; i < 2; i++) d = applyAttempt(d, { score: 0, hintsUsed: 0, errorType: "SIGN_COEFF", correct: false }, R, now).state;
    st.set("EQ2_DISCRIMINANT", d);
    const rec = recommend(SK, st, R, now);
    expect(rec).toMatchObject({ kind: "remediation", skill: "EQ2_COEFFICIENTS" });
    expect(rec.reasons.join(" ")).toMatch(/2 fois/);
  });
  it("les révisions échues passent avant la nouveauté", () => {
    const st = new Map<string, SkillState>([["EQ2_RECONNAITRE", { ...run(5), nextReviewAt: new Date(now.getTime() - 1000) }]]);
    expect(recommend(SK, st, R, now)).toMatchObject({ kind: "review", skill: "EQ2_RECONNAITRE" });
  });
  it("tout maîtrisé : terminé", () => {
    const later = new Date(now.getTime() + 86_400_000);
    const st = new Map(SK.map((s) => [s.code, run(5)] as const));
    expect(recommend(SK, st, R, later).kind).toBe("done");
  });
});

describe("diagnostic", () => {
  it("calcule le niveau de départ et ne déclare rien maîtrisé d'emblée", () => {
    const d = diagnose([{ skill: "A", score: 1 }, { skill: "A", score: 1 }, { skill: "B", score: 0 }, { skill: "B", score: 0.5 }], R);
    expect(d.score).toBe(0.625);
    expect(d.startLevel).toBe(2);
    expect(d.skillScores).toEqual({ A: 1, B: 0.25 });
    expect(d.initialMastery.A).toBe(0.6);
    expect(d.reasons.length).toBeGreaterThan(2);
    expect(() => diagnose([], R)).toThrow();
  });
});
