/**
 * Un élève qui envoie deux choses au même instant (deux onglets, réseau lent
 * puis double envoi) : tout ce qui est juste est gardé, chaque réponse rapporte
 * ses points une seule fois, et le total de l'élève reste la somme de ses gains.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { GameRules, currentRound, generate, type GameState, type SimpleSpec } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const learning = await import("@/server/learning/service");
const games = await import("@/server/games/service");

const CH = "equations-second-degre";
let db: PrismaClient;
let lessons: { id: string; slug: string }[] = [];
let premiumPlan = "";

const student = async (username: string, o: { premium?: boolean; lessonsDone?: boolean } = {}) => {
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const { userId } = await registerUser(d, { kind: "STUDENT", username, password: "maths2026a", displayName: username, levelId: await levelId(db) });
  if (o.premium) await db.accessGrant.create({ data: { planId: premiumPlan, userId, endsAt: new Date(Date.now() + 86_400_000) } });
  if (o.lessonsDone) await db.lessonProgress.createMany({ data: lessons.map((l) => ({ studentId: userId, lessonId: l.id, status: "COMPLETED" as const, completedAt: new Date() })) });
  return userId;
};

beforeAll(async () => {
  db = await freshDb();
  await db.subject.create({ data: { code: "MATH", name: "Mathématiques" } });
  await seedEq2(db, { approveAs: await makeReviewer(db) });
  lessons = await db.lesson.findMany({ orderBy: { order: "asc" }, select: { id: true, slug: true } });
  premiumPlan = (await db.subscriptionPlan.create({ data: { code: "PREMIUM", name: "Premium", audience: "PARENT", priceAmount: 0, interval: "MONTH", features: {}, isPremium: true } })).id;
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 500 } });
});
afterAll(() => db?.$disconnect());

const ideal = (s: SimpleSpec): unknown => {
  switch (s.type) {
    case "NUMERIC": case "COEFFICIENTS": case "EXPRESSION": return s.expected;
    case "ROOT_SET": return s.expected.length ? s.expected.join(" ; ") : "∅";
    case "MULTIPLE_CHOICE": return s.correct;
    default: throw new Error(`réponse non prévue par ce test : ${s.type}`);
  }
};
type Spec = ReturnType<typeof generate>["spec"];
const solve = (spec: Spec) => (spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((x) => [x.id, ideal(x.spec)])) : ideal(spec as SimpleSpec));
async function answerFor(token: string) {
  const p = JSON.parse(Buffer.from(token.split(".")[0]!, "base64url").toString()) as { e: string; s: number; d: 1 | 2 | 3 };
  return solve(learning.instanceOf(await db.exercise.findUniqueOrThrow({ where: { id: p.e } }), p.s, p.d).spec);
}
async function answerRound(sessionId: string) {
  const s = await db.gameSession.findUniqueOrThrow({ where: { id: sessionId }, include: { game: true } });
  const r = currentRound(GameRules.parse(s.game.rules), (s.state as { game: GameState }).game)!;
  return solve(generate(r.generator, r.seed, r.difficulty).spec);
}
/** Prépare une réponse juste ; l'envoi se fait ensuite, au même instant que les autres. */
async function lessonAnswer(id: string, slug: string) {
  const v = await learning.startLessonExercise(id, CH, slug), a = await answerFor(v.token);
  return () => learning.submitExercise(id, v.token, a, 0, 1000, CH);
}
const together = async (...sends: (() => Promise<unknown>)[]) => {
  const r = await Promise.allSettled(sends.map((f) => f()));
  return r.flatMap((x) => (x.status === "rejected" ? [x.reason as { status?: number; message: string }] : []));
};
const attempts = (id: string) => db.exerciseAttempt.count({ where: { studentId: id } });
/** Le total affiché est la somme des gains, et aucune réponse n'est payée deux fois. */
async function expectPointsExact(id: string) {
  const gains = await db.xpTransaction.findMany({ where: { studentId: id }, select: { amount: true, sourceType: true, sourceId: true } });
  expect((await db.student.findUniqueOrThrow({ where: { userId: id } })).xpTotal).toBe(gains.reduce((s, g) => s + g.amount, 0));
  const paid = gains.filter((g) => g.sourceType === "exercise_attempt").map((g) => g.sourceId);
  expect(new Set(paid).size).toBe(paid.length);
  return paid.length;
}

describe("deux réponses au même instant", () => {
  for (const premium of [true, false]) it(`${premium ? "Premium" : "offre gratuite"} : les deux sont gardées et payées une fois chacune`, async () => {
    const id = await student(premium ? "simul.premium" : "simul.gratuit", { premium, lessonsDone: true });
    for (let i = 1; i <= 12; i++) {
      const sends = [await lessonAnswer(id, lessons[0]!.slug), await lessonAnswer(id, lessons[1]!.slug)];
      expect((await together(...sends)).map((e) => e.message)).toEqual([]);
      expect(await attempts(id)).toBe(2 * i);
      const paid = await expectPointsExact(id);
      if (i === 1) expect(paid).toBe(2);
    }
  });

  it("la même réponse envoyée deux fois : une seule gardée, payée une seule fois", async () => {
    const id = await student("simul.double", { premium: true, lessonsDone: true });
    for (let i = 1; i <= 6; i++) {
      const send = await lessonAnswer(id, lessons[0]!.slug);
      expect((await together(send, send)).map((e) => e.status)).toEqual([409]);
      expect(await attempts(id)).toBe(i);
      expect(await expectPointsExact(id)).toBeLessThanOrEqual(i);
    }
  });

  it("les deux dernières réponses d'une leçon la terminent", async () => {
    const id = await student("simul.lecon", { premium: true });
    const slug = lessons[0]!.slug;
    let last = await (await lessonAnswer(id, slug))();
    if ("unreadable" in last) throw new Error(last.unreadable);
    const { needed } = last.lesson!;
    expect(needed).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < needed - 2; i++) last = await (await lessonAnswer(id, slug))();
    expect(await together(await lessonAnswer(id, slug), await lessonAnswer(id, slug))).toEqual([]);
    expect(await db.lessonProgress.findFirstOrThrow({ where: { studentId: id, lessonId: lessons[0]!.id } })).toMatchObject({ status: "COMPLETED" });
    expect(await db.xpTransaction.count({ where: { studentId: id, sourceType: "lesson" } })).toBe(1);
    await expectPointsExact(id);
  });
});

describe("jeux et diagnostic au même instant", () => {
  it("deux parties et une leçon jouées ensemble, sans abonnement : rien n'est perdu", async () => {
    const id = await student("simul.jeux", { lessonsDone: true });
    const a = await games.startGame(id, "cinq-portes"), b = await games.startGame(id, "forge-formule");
    for (let i = 0; i < 3; i++) { // la troisième manche termine « forge-formule »
      const [ra, rb] = [await answerRound(a.sessionId), await answerRound(b.sessionId)];
      const sends = [() => games.submitRound(id, a.sessionId, i, ra, 0), () => games.submitRound(id, b.sessionId, i, rb, 0), await lessonAnswer(id, lessons[2]!.slug)];
      expect((await together(...sends)).map((e) => e.message)).toEqual([]);
      expect(await attempts(id)).toBe(3 * (i + 1));
      await expectPointsExact(id);
    }
  });

  it("la même manche envoyée deux fois ne compte qu'une fois", async () => {
    const id = await student("simul.manche", { lessonsDone: true });
    const v = await games.startGame(id, "cinq-portes"), a = await answerRound(v.sessionId);
    const send = () => games.submitRound(id, v.sessionId, 0, a, 0);
    expect((await together(send, send)).map((e) => e.status)).toEqual([409]);
    expect(await attempts(id)).toBe(1);
    await expectPointsExact(id);
  });

  it("deux diagnostics envoyés ensemble : gardés tous les deux, payés une fois", async () => {
    const id = await student("simul.diag");
    const prepared = await Promise.all([1, 2].map(async () => {
      const d = await learning.startDiagnostic(id, CH);
      const answers = await Promise.all(d.items.map(async (it) => ({ token: it.token, answer: await answerFor(it.token) })));
      return () => learning.submitDiagnostic(id, CH, answers, d.startedAt);
    }));
    expect((await together(...prepared)).map((e) => e.message)).toEqual([]);
    expect((await db.diagnosticResult.findMany({ where: { studentId: id }, orderBy: { attemptNumber: "asc" } })).map((r) => r.attemptNumber)).toEqual([1, 2]);
    expect(await db.xpTransaction.count({ where: { studentId: id, reason: "DIAGNOSTIC" } })).toBe(1);
    await expectPointsExact(id);
  });
});
