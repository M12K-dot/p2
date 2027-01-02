import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser, type PrismaClient } from "@p2/db";
import type { SimpleSpec, Verdict } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const svc = await import("@/server/learning/service");

const CH = "equations-second-degre";
let db: PrismaClient;
const ids: Record<string, string> = {};

beforeAll(async () => {
  db = await freshDb();
  await db.subject.create({ data: { code: "MATH", name: "Mathématiques" } });
  await seedEq2(db, { approveAs: await makeReviewer(db) });
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  ids.a = (await registerUser(d, { kind: "STUDENT", username: "eleve.alpha", password: "maths2026a", displayName: "Alpha", levelId: await levelId(db) })).userId;
  ids.b = (await registerUser(d, { kind: "STUDENT", username: "eleve.beta", password: "maths2026b", displayName: "Beta", levelId: await levelId(db) })).userId;
  ids.c = (await registerUser(d, { kind: "STUDENT", username: "eleve.gamma", password: "maths2026c", displayName: "Gamma", levelId: await levelId(db) })).userId;
  ids.p = (await registerUser(d, { kind: "PARENT", email: "parent@ex.cm", password: "maths2026d", displayName: "Parent" })).userId;
});
afterAll(() => db?.$disconnect());

// ── outils : le test recalcule la bonne réponse comme le serveur, à partir du jeton ──
const payload = (token: string) => JSON.parse(Buffer.from(token.split(".")[0]!, "base64url").toString()) as { e: string; s: number; d: 1 | 2 | 3 };
const ideal = (s: SimpleSpec): unknown => {
  switch (s.type) {
    case "NUMERIC": return s.expected;
    case "ROOT_SET": return s.expected.length ? s.expected.join(" ; ") : "∅";
    case "COEFFICIENTS": return s.expected;
    case "MULTIPLE_CHOICE": return s.correct;
    case "EXPRESSION": return s.expected;
  }
};
const wrong = (s: SimpleSpec): unknown => {
  switch (s.type) {
    case "NUMERIC": return "987654";
    case "ROOT_SET": return "1000";
    case "COEFFICIENTS": return { a: "999", b: "998", c: "997" };
    case "MULTIPLE_CHOICE": return s.options.find((o) => o.id !== s.correct)!.id;
    case "EXPRESSION": return "x + 12345";
  }
};
async function answerFor(token: string, kind: "ideal" | "wrong") {
  const p = payload(token);
  const row = await db.exercise.findUniqueOrThrow({ where: { id: p.e } });
  const spec = svc.instanceOf(row, p.s, p.d).spec;
  const f = kind === "ideal" ? ideal : wrong;
  return spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((x) => [x.id, f(x.spec)])) : f(spec as SimpleSpec);
}
const attempts = (u: string) => db.exerciseAttempt.count({ where: { studentId: u } });

describe("parcours : verrouillage des leçons", () => {
  it("au départ seule la première leçon est ouverte, et une leçon verrouillée refuse l'accès (403)", async () => {
    const st = await svc.chapterState(ids.a!, CH);
    expect(st.lessons).toHaveLength(7);
    expect(st.lessons.map((l) => l.status)).toEqual(["AVAILABLE", "LOCKED", "LOCKED", "LOCKED", "LOCKED", "LOCKED", "LOCKED"]);
    await expect(svc.lessonPage(ids.a!, CH, st.lessons[2]!.slug)).rejects.toMatchObject({ status: 403 });
    await expect(svc.startLessonExercise(ids.a!, CH, st.lessons[2]!.slug)).rejects.toMatchObject({ status: 403 });
  });
  it("un compte non élève n'a pas de parcours (403) et un chapitre inconnu donne 404", async () => {
    await expect(svc.chapterState(ids.p!, CH)).rejects.toMatchObject({ status: 403 });
    await expect(svc.chapterState(ids.a!, "chapitre-inexistant")).rejects.toMatchObject({ status: 404 });
  });
});

describe("exercices : correction côté serveur", () => {
  let lesson1 = "";
  beforeAll(async () => { lesson1 = (await svc.chapterState(ids.a!, CH)).lessons[0]!.slug; });

  it("l'énoncé envoyé au navigateur ne contient jamais la réponse attendue", async () => {
    const v = await svc.startLessonExercise(ids.a!, CH, lesson1);
    const json = JSON.stringify(v);
    expect(json).not.toMatch(/"(expected|correct|answerSpec|spec|solution|explanations)"/);
    expect(v.token).toMatch(/^[\w-]+\.[\w-]+$/);
  });

  it("une bonne réponse est enregistrée une seule fois ; le rejeu du même jeton donne 409", async () => {
    const v = await svc.startLessonExercise(ids.a!, CH, lesson1);
    const before = await attempts(ids.a!);
    const r = await svc.submitExercise(ids.a!, v.token, await answerFor(v.token, "ideal"), 0, 12_000, CH);
    expect("verdict" in r && r.verdict.correct).toBe(true);
    expect(await attempts(ids.a!)).toBe(before + 1);
    await expect(svc.submitExercise(ids.a!, v.token, await answerFor(v.token, "ideal"), 0, 1, CH)).rejects.toMatchObject({ status: 409 });
    expect(await attempts(ids.a!)).toBe(before + 1);
  });

  it("anti-IDOR : le jeton d'un élève est refusé pour un autre élève (403)", async () => {
    const v = await svc.startLessonExercise(ids.a!, CH, lesson1);
    await expect(svc.submitExercise(ids.b!, v.token, await answerFor(v.token, "ideal"), 0, 1, CH)).rejects.toMatchObject({ status: 403 });
    expect(await attempts(ids.b!)).toBe(0);
  });

  it("un jeton modifié (graine changée) est refusé (403)", async () => {
    const v = await svc.startLessonExercise(ids.a!, CH, lesson1);
    const [body, sig] = v.token.split(".");
    const p = JSON.parse(Buffer.from(body!, "base64url").toString());
    p.s = 1;
    const forged = `${Buffer.from(JSON.stringify(p)).toString("base64url")}.${sig}`;
    await expect(svc.submitExercise(ids.a!, forged, "a", 0, 1, CH)).rejects.toMatchObject({ status: 403 });
    await expect(svc.submitExercise(ids.a!, "nimporte.quoi", "a", 0, 1, CH)).rejects.toMatchObject({ status: 403 });
  });

  it("une réponse illisible n'est jamais comptée", async () => {
    const st = await svc.chapterState(ids.c!, CH);
    // élève c : on passe par une leçon à saisie libre après diagnostic (voir plus bas) ; ici, choix multiple invalide
    const v = await svc.startLessonExercise(ids.c!, CH, st.lessons[0]!.slug);
    const before = await attempts(ids.c!);
    const r = await svc.submitExercise(ids.c!, v.token, { pas: "une réponse" }, 0, 1, CH);
    expect("unreadable" in r).toBe(true);
    expect(await attempts(ids.c!)).toBe(before);
    // le jeton reste utilisable puisque rien n'a été enregistré
    const ok = await svc.submitExercise(ids.c!, v.token, await answerFor(v.token, "ideal"), 0, 1, CH);
    expect("verdict" in ok).toBe(true);
  });

  it("une erreur est enregistrée avec son type et fait baisser la maîtrise", async () => {
    const v = await svc.startLessonExercise(ids.b!, CH, lesson1);
    const r = await svc.submitExercise(ids.b!, v.token, await answerFor(v.token, "wrong"), 0, 1, CH);
    expect("verdict" in r && r.verdict.correct).toBe(false);
    const att = await db.exerciseAttempt.findFirstOrThrow({ where: { studentId: ids.b! } });
    expect(att.isCorrect).toBe(false);
    expect(Number(att.score)).toBeLessThan(1);
    const st = await svc.chapterState(ids.b!, CH);
    expect(st.skills[0]!.state.attempts).toBe(1);
    expect(st.skills[0]!.state.correct).toBe(0);
  });

  it("assez de réponses justes valident la leçon et ouvrent la suivante", async () => {
    let completed = false;
    for (let i = 0; i < 6 && !completed; i++) {
      const v = await svc.startLessonExercise(ids.a!, CH, lesson1);
      const r = await svc.submitExercise(ids.a!, v.token, await answerFor(v.token, "ideal"), 0, 1, CH);
      if ("lesson" in r && r.lesson?.completedNow) completed = true;
    }
    expect(completed).toBe(true);
    const st = await svc.chapterState(ids.a!, CH);
    expect(st.lessons[0]!.status).toBe("COMPLETED");
    expect(st.lessons[1]!.status).toBe("AVAILABLE");
    expect(st.lessons[2]!.status).toBe("LOCKED");
  });

  it("les indices sont bornés par le serveur", async () => {
    const v = await svc.startLessonExercise(ids.a!, CH, lesson1);
    await svc.submitExercise(ids.a!, v.token, await answerFor(v.token, "ideal"), 99, 1, CH);
    const last = await db.exerciseAttempt.findFirstOrThrow({ where: { studentId: ids.a! }, orderBy: { createdAt: "desc" } });
    expect(last.hintsUsed).toBeLessThanOrEqual(v.hints.length);
  });

  it("RLS : un élève ne lit pas les essais d'un autre élève", async () => {
    const seen = await asUser(db, ids.b!, (tx) => tx.exerciseAttempt.findMany({ where: { studentId: ids.a! } }));
    expect(seen).toHaveLength(0);
    const own = await asUser(db, ids.a!, (tx) => tx.exerciseAttempt.count({ where: { studentId: ids.a! } }));
    expect(own).toBeGreaterThan(0);
  });
});

describe("diagnostic", () => {
  it("10 questions ; une réponse illisible bloque la correction sans rien enregistrer", async () => {
    const d = await svc.startDiagnostic(ids.c!, CH);
    expect(d.items).toHaveLength(10);
    const answers = await Promise.all(d.items.map(async (it) => ({ token: it.token, answer: await answerFor(it.token, "ideal") })));
    answers[3] = { ...answers[3]!, answer: "2 +* 3" };
    const before = await attempts(ids.c!);
    const r = await svc.submitDiagnostic(ids.c!, CH, answers, d.startedAt);
    expect("unreadable" in r && Object.keys(r.unreadable)).toEqual(["3"]);
    expect(await attempts(ids.c!)).toBe(before);
    expect(await db.diagnosticResult.count({ where: { studentId: ids.c! } })).toBe(0);
  });

  it("refuse un diagnostic incomplet (422) ou présenté par un autre élève (403)", async () => {
    const d = await svc.startDiagnostic(ids.c!, CH);
    const answers = await Promise.all(d.items.map(async (it) => ({ token: it.token, answer: await answerFor(it.token, "ideal") })));
    await expect(svc.submitDiagnostic(ids.c!, CH, answers.slice(0, 9), d.startedAt)).rejects.toMatchObject({ status: 422 });
    await expect(svc.submitDiagnostic(ids.b!, CH, answers, d.startedAt)).rejects.toMatchObject({ status: 403 });
  });

  it("un diagnostic parfait donne le niveau 3, enregistre le résultat et ouvre les leçons dont les prérequis sont acquis", async () => {
    const d = await svc.startDiagnostic(ids.c!, CH);
    const answers = await Promise.all(d.items.map(async (it) => ({ token: it.token, answer: await answerFor(it.token, "ideal") })));
    const r = await svc.submitDiagnostic(ids.c!, CH, answers, d.startedAt);
    if ("unreadable" in r) throw new Error(JSON.stringify(r.unreadable));
    expect(r.score).toBe(1);
    expect(r.startLevel).toBe(3);
    expect(r.items.every((x) => (x.verdict as Verdict).correct)).toBe(true);
    expect(r.reasons.length).toBeGreaterThan(0);
    const res = await db.diagnosticResult.findFirstOrThrow({ where: { studentId: ids.c! } });
    expect(res.attemptNumber).toBe(1);
    const st = await svc.chapterState(ids.c!, CH);
    expect(st.diagnostic?.last).not.toBeNull();
    expect(st.lessons.filter((l) => l.status !== "LOCKED").length).toBeGreaterThan(2);
    // rejeu des mêmes jetons
    await expect(svc.submitDiagnostic(ids.c!, CH, answers, d.startedAt)).rejects.toMatchObject({ status: 409 });
  });

  it("refaire le diagnostic ne fait pas baisser une maîtrise déjà gagnée", async () => {
    const before = (await svc.chapterState(ids.c!, CH)).skills.map((s) => s.state.mastery);
    const d = await svc.startDiagnostic(ids.c!, CH);
    const answers = await Promise.all(d.items.map(async (it) => ({ token: it.token, answer: await answerFor(it.token, "wrong") })));
    const r = await svc.submitDiagnostic(ids.c!, CH, answers, d.startedAt);
    if ("unreadable" in r) throw new Error(JSON.stringify(r.unreadable));
    expect(r.score).toBe(0);
    const after = (await svc.chapterState(ids.c!, CH)).skills.map((s) => s.state.mastery);
    after.forEach((m, i) => expect(m).toBeGreaterThanOrEqual(before[i]!));
    expect((await db.diagnosticResult.findFirstOrThrow({ where: { studentId: ids.c! }, orderBy: { attemptNumber: "desc" } })).attemptNumber).toBe(2);
  });

  it("le diagnostic ouvre des leçons avancées : l'élève peut s'y entraîner", async () => {
    const st = await svc.chapterState(ids.c!, CH);
    const open = st.lessons.filter((l) => l.status !== "LOCKED").at(-1)!;
    const v = await svc.startLessonExercise(ids.c!, CH, open.slug);
    const r = await svc.submitExercise(ids.c!, v.token, await answerFor(v.token, "ideal"), 0, 1, CH);
    expect("verdict" in r && r.verdict.correct).toBe(true);
  });
});


describe("offre gratuite", () => {
  it("quota atteint : plus d'exercice (402), la réponse en cours le signale et n'enregistre rien de plus", async () => {
    const CH1 = (await svc.chapterState(ids.b!, CH)).lessons[0]!.slug;
    const v = await svc.startLessonExercise(ids.b!, CH, CH1);
    const used = await db.usageQuota.findFirst({ where: { userId: ids.b } });
    // La limite est fixée juste au-dessus de ce qui est déjà consommé : cette réponse est la dernière gratuite.
    await db.appSetting.upsert({ where: { key: "billing.freeDailyActivities" }, create: { key: "billing.freeDailyActivities", value: (used?.used ?? 0) + 1 }, update: { value: (used?.used ?? 0) + 1 } });
    const r = await svc.submitExercise(ids.b!, v.token, await answerFor(v.token, "ideal"), 0, 9_000, CH);
    expect("verdict" in r && r.quotaReached).toBeTruthy();
    expect("verdict" in r && r.next).toBeNull();
    const n = await attempts(ids.b!);
    await expect(svc.startLessonExercise(ids.b!, CH, CH1)).rejects.toMatchObject({ status: 402 });
    // Même un jeton rejoué est arrêté par le quota, avant toute écriture.
    await expect(svc.submitExercise(ids.b!, v.token, await answerFor(v.token, "ideal"), 0, 9_000, CH)).rejects.toMatchObject({ status: 402 });
    expect(await attempts(ids.b!)).toBe(n);
    await db.appSetting.delete({ where: { key: "billing.freeDailyActivities" } });
  });
});
