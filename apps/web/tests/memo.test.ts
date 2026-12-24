/** Carnet mémo et corrections détaillées : chacun son programme, et rien avant d'avoir répondu. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { GameRules, baseOfKey, currentRound, generate, type GameState } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const { dueCount, lessonMemo, memoBook } = await import("@/server/memo/service");
const { hintsOf, reviewOf } = await import("@/server/learning/review");
const { nextStep } = await import("@/server/learning/next-step");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");
const learning = await import("@/server/learning/service");

let db: PrismaClient, n = 0;
const d = () => ({ db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() });
async function student(level: string, curriculum: string, track?: string): Promise<string> {
  const id = (await registerUser(d(), { kind: "STUDENT", username: `memo.${++n}`, password: "maths2026a", displayName: `Eleve ${n}`, levelId: await levelId(db) })).userId;
  const trackId = track ? (await db.track.findFirstOrThrow({ where: { code: track, curriculum: { code: curriculum } } })).id : null;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, curriculum), trackId } });
  return id;
}
let cm2: string, form3: string;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db);
  cm2 = await student("CM2", "CM-FR"); form3 = await student("FORM_3", "CM-EN");
}, 60_000);
afterAll(() => db?.$disconnect());

describe("carnet mémo", () => {
  it("vide tant que rien n'est publié pour la classe", async () => {
    expect(await memoBook(cm2)).toMatchObject({ chapters: [], due: [], cards: 0, hasGames: false });
  });
  it("chaque élève reçoit les compétences de sa classe, dans sa langue, une seule fois chacune", async () => {
    const reviewer = await makeReviewer(db);
    await publishJeux(db, reviewer, { levels: ["CM2", "FORM_3"] });
    const a = await memoBook(cm2), b = await memoBook(form3);
    for (const [book, level, lang] of [[a, "CM2", "fr"], [b, "FORM_3", "en"]] as const) {
      const ids = book.chapters.flatMap((c) => c.skills.map((s) => s.id));
      const mine = new Set((await db.exercise.findMany({ where: { status: "PUBLISHED", chapter: { academicLevel: { code: level } } }, select: { generator: true } })).map((e) => baseOfKey(e.generator!)));
      expect(book.lang).toBe(lang); expect(book.hasGames).toBe(true);
      expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThan(8);
      expect(ids.filter((i) => !mine.has(i))).toEqual([]);
      for (const s of book.chapters.flatMap((c) => c.skills)) { expect(s.tips.length).toBeGreaterThanOrEqual(2); expect(s.cards.length).toBeGreaterThanOrEqual(3); expect(s.due).toBe(false); expect(s.mastery).toBeNull(); }
    }
    expect(JSON.stringify(b)).not.toMatch(/[«»]/);
    expect(a.chapters.map((c) => c.slug)).not.toContain("jeux-boss");
  });
  it("les cartes au-delà du niveau 2 ne sortent pas d'une classe qui s'y arrête", async () => {
    const all = (await db.exercise.findMany({ where: { generator: { contains: "-base." } }, select: { generator: true, chapter: { select: { academicLevel: { select: { code: true } } } } }, distinct: ["generator"] }));
    expect(all.length).toBeGreaterThan(0);
    expect((await memoBook(form3)).chapters.flatMap((c) => c.skills).find((s) => s.id === "volume")?.cards.length ?? 0).toBeLessThan(12);
  });
  it("une compétence due apparaît chez son élève, jamais chez un camarade", async () => {
    const other = await student("CM2", "CM-FR"), skill = await db.skill.findFirstOrThrow({ where: { code: "CM2_OPERATIONS" } });
    await db.learningProgress.create({ data: { studentId: cm2, skillId: skill.id, mastery: 0.4, attempts: 3, correct: 1, status: "FRAGILE", nextReviewAt: new Date(Date.now() - 1000) } });
    expect((await memoBook(cm2)).due.map((s) => [s.id, s.mastery])).toEqual([["operations", 0.4]]);
    expect(await dueCount(cm2)).toBe(1); expect(await dueCount(other)).toBe(0);
    expect(await dueCount(cm2, new Date(Date.now() - 86_400_000))).toBe(0);
  });
  it("réservé aux élèves", async () => {
    const t = (await registerUser(d(), { kind: "TEACHER", email: "prof.memo@ex.cm", password: "maths2026t", displayName: "Prof" })).userId;
    await expect(memoBook(t)).rejects.toMatchObject({ status: 403 });
  });
  it("la leçon montre la technique de sa propre compétence", async () => {
    const l = await db.lesson.findFirstOrThrow({ where: { slug: "methode-operations", chapter: { academicLevel: { code: "CM2" } } } });
    expect((await lessonMemo(cm2, l.id)).skills.map((s) => s.id)).toEqual(["operations"]);
  });
});

describe("correction : ce qu'on apprend, et quand", () => {
  it("un QCM explique chaque proposition, et un seul indice en écarte une fausse", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const i = generate("memo-operations.fr.v1", seed, 2);
      if (i.spec.type !== "MULTIPLE_CHOICE") throw new Error("QCM attendu");
      const r = reviewOf(i.spec, i.solution, "memo-operations.fr.v1", "fr", seed), good = i.spec.options.find((o) => o.id === (i.spec as { correct: string }).correct)!;
      expect(r.options!.filter((o) => o.correct).map((o) => o.label)).toEqual([good.label]);
      expect(r.options!.filter((o) => !o.correct).every((o) => o.why)).toBe(true);
      expect(r.memo?.text).toBeTruthy();
      const h = hintsOf({ ...i, lang: "fr" });
      expect(h.length).toBe(i.hints.length + 1);
      expect(h.at(-1)).not.toContain(`écarter « ${good.label} »`);
    }
  });
  it("avec deux choix, aucun indice n'écarte une réponse", () => {
    const spec = { type: "MULTIPLE_CHOICE" as const, options: [{ id: "a", label: "oui" }, { id: "b", label: "non" }], correct: "a", explanations: { b: "non, car…" } };
    expect(hintsOf({ spec, hints: ["x"], lang: "fr" })).toEqual(["x"]);
  });
  it("la page de jeu n'a ni raisons ni technique avant la réponse ; elles arrivent avec la correction", async () => {
    const a = await arena(cm2), g = a.chapters.find((c) => c.kind === "memo")!.games[0]!;
    const v = await games.startGame(cm2, g.code, 1);
    expect(JSON.stringify(v)).not.toMatch(/"(review|options|why|correct":true|explanations|memo)"/);
    const row = await db.gameSession.findUniqueOrThrow({ where: { id: v.sessionId }, include: { game: true } });
    const r = currentRound(GameRules.parse(row.game.rules), (row.state as { game: GameState }).game)!, spec = generate(r.generator, r.seed, r.difficulty).spec;
    const answer = spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((p) => [p.id, (p.spec as { correct: string }).correct])) : (spec as { correct: string }).correct;
    // un nombre d'indices farfelu est ramené au nombre réel
    const out = await games.submitRound(cm2, v.sessionId, 0, answer, 999);
    if ("unreadable" in out) throw new Error("illisible");
    expect(out.verdict.correct).toBe(true); expect(out.review.memo).not.toBeNull();
    const att = await db.exerciseAttempt.findFirstOrThrow({ where: { studentId: cm2, contextId: v.sessionId } });
    expect(att.hintsUsed).toBeLessThanOrEqual(4);
  });
});

describe("boss de classe et prochaine étape", () => {
  it("le nombre de victoires demandé ne dépend que des jeux du programme ; un mémo gagné y compte", async () => {
    const id = await student("CM2", "CM-FR"), a = await arena(id);
    const lessons = a.chapters.filter((c) => c.kind === "lesson").reduce((k, c) => k + c.games.length, 0), extra = a.chapters.filter((c) => c.kind !== "lesson").flatMap((c) => c.games);
    expect(extra.length).toBeGreaterThan(5);
    const gate = a.bosses[0]!.games[0]!.gate!;
    expect(gate).toEqual({ won: 0, needed: Math.ceil(lessons * 0.5) });
    const g = await db.game.findUniqueOrThrow({ where: { code: extra[0]!.code } });
    await db.gameSession.create({ data: { studentId: id, gameId: g.id, seed: "1", status: "WON", endedAt: new Date(), state: { game: { baseDifficulty: 1 } } } });
    expect((await arena(id)).bosses[0]!.games[0]!.gate).toEqual({ won: 1, needed: gate.needed });
  });
  it("reprendre d'abord, réviser ensuite, sinon avancer dans le programme", async () => {
    const id = await student("CM2", "CM-FR"), a = await arena(id), first = nextStep(a, 0);
    expect(first).toMatchObject({ kind: "play", chapter: a.chapters[0]!.slug, level: 1 });
    expect(nextStep(a, 4)).toEqual({ kind: "review", due: 4 });
    const v = await games.startGame(id, a.chapters[1]!.games[0]!.code, 1);
    expect(nextStep(await arena(id), 4)).toMatchObject({ kind: "resume", game: { code: v.game.code } });
    expect(nextStep({ chapters: [], bosses: [] }, 0)).toBeNull();
  });
  it("le chapitre de mémo n'est pas une leçon à réviser", async () => {
    expect((await learning.studentChapters(cm2)).flatMap((s) => s.chapters.map((c) => c.slug)).some((s) => /memo|defis/.test(s))).toBe(false);
  });
});
