/** Physique et chimie : chargement, visibilité par classe et par série, parties entières contre la vraie base. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { GameRules, currentRound, generate, idealLab, isLab, type AnswerSpec, type GameState } from "@p2/pedagogy";
import { labReady, labStart } from "@/lib/lab-board";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { sampleAnswer } from "../../../packages/pedagogy/tests/sample-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");
const learning = await import("@/server/learning/service");
const { verifyTicket } = await import("@/server/learning/token");

let db: PrismaClient, reviewer: string, n = 0;
async function student(level: string, curriculum: string, track?: string): Promise<string> {
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const id = (await registerUser(d, { kind: "STUDENT", username: `labo.${++n}`, password: "chimie2026a", displayName: `Eleve ${n}`, levelId: await levelId(db) })).userId;
  const trackId = track ? (await db.track.findFirstOrThrow({ where: { code: track, curriculum: { code: curriculum } } })).id : null;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, curriculum), trackId } });
  return id;
}
const codesOf = (a: Awaited<ReturnType<typeof arena>>) => [...a.chapters, ...a.bosses].flatMap((c) => c.games.map((g) => g.code));
async function specOf(sessionId: string): Promise<AnswerSpec> {
  const s = await db.gameSession.findUniqueOrThrow({ where: { id: sessionId }, include: { game: true } }), r = currentRound(GameRules.parse(s.game.rules), (s.state as { game: GameState }).game)!;
  return generate(r.generator, r.seed, r.difficulty).spec;
}
async function play(userId: string, code: string) {
  let v = await games.startGame(userId, code, 1);
  while (v.status === "IN_PROGRESS") {
    // rien de la réponse ne part vers le navigateur, et le plateau envoyé sait produire la bonne réponse
    const spec = await specOf(v.sessionId), sent = JSON.stringify(v.round);
    expect(sent, code).not.toMatch(/"(expected|why|pit|tol|checks|also|answerSpec)"/);
    if (isLab(spec)) { expect(v.round!.lab, code).toBeTruthy(); expect(labReady(v.round!.lab!, idealLab(spec)), code).toBe(true); expect(typeof labStart(v.round!.lab!), code).toBe("string"); }
    const r = await games.submitRound(userId, v.sessionId, v.roundIndex, sampleAnswer(spec), 0);
    if ("unreadable" in r) throw new Error(`${code} : ${r.unreadable}`);
    expect(r.verdict.correct, code).toBe(true);
    // la bonne construction n'arrive qu'avec la correction, pour être dessinée sur le plateau
    if (isLab(spec)) { expect(r.review.lab, code).toBe(idealLab(spec)); expect(sent, code).not.toMatch(/"(review|solution)"/); }
    v = r.view;
  }
  return v.status;
}

beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  await seedProgrammes(db); // crée la matière PCT, comme le vrai chargement
  reviewer = await makeReviewer(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["TERMINALE", "FORM_3"] });
}, 120_000);
afterAll(() => db?.$disconnect());

describe("chargement", () => {
  it("tout arrive en relecture, avec un exercice par leçon et par type de question ; relancer n'ajoute rien", async () => {
    const maths = await db.game.count(), r = await seedSciences(db);
    expect(r.skipped).toEqual([]);
    expect(r).toMatchObject({ chapters: SCIENCE_CHAPTERS.length, games: SCIENCE_CHAPTERS.flatMap((c) => c.games).length, lessons: SCIENCE_CHAPTERS.flatMap((c) => c.lessons).length, skills: SCIENCE_CHAPTERS.flatMap((c) => c.skills).length });
    expect(await db.game.count()).toBe(maths + r.games);
    expect(await db.chapter.count({ where: { slug: { startsWith: "jeux-" }, status: { not: "IN_REVIEW" } } })).toBe(0);
    const bare = await db.lesson.findMany({ where: { chapter: { subject: { code: { in: ["PHYSICS", "CHEMISTRY", "PCT"] } } }, exercises: { none: {} } }, select: { slug: true, title: true } });
    expect(bare).toEqual([]);
    expect(await seedSciences(db)).toEqual({ chapters: 0, skills: 0, lessons: 0, exercises: 0, games: 0, skipped: [] });
  }, 120_000);
});

describe("chaque élève voit ses jeux de physique et de chimie, et seulement les siens", () => {
  it("avant publication, rien ; ensuite, ceux de sa classe et de sa série", async () => {
    const c = await student("TERMINALE", "CM-FR", "C"), ti = await student("TERMINALE", "CM-FR", "TI"), a = await student("TERMINALE", "CM-FR", "A4"), f3 = await student("FORM_3", "CM-EN");
    expect(codesOf(await arena(c)).filter((x) => /-(phy|chi)-/.test(x))).toEqual([]);
    await publishJeux(db, reviewer, { levels: ["TERMINALE", "FORM_3"] });
    const want = (level: string, track?: string) => SCIENCE_CHAPTERS.filter((x) => x.level === level && (!x.tracks.length || (track && x.tracks.includes(track)))).flatMap((x) => x.games.map((g) => g.code)).sort();
    for (const [id, level, track] of [[c, "TERMINALE", "C"], [ti, "TERMINALE", "TI"], [a, "TERMINALE", "A4"], [f3, "FORM_3", undefined]] as const) expect(codesOf(await arena(id)).filter((x) => /-(phy|chi)-/.test(x)).sort(), `${level} ${track ?? ""}`).toEqual(want(level, track));
    expect(want("TERMINALE", "A4")).toEqual([]);
    await expect(games.startGame(ti, want("TERMINALE", "C").find((x) => !want("TERMINALE", "TI").includes(x))!)).rejects.toMatchObject({ status: 404 });
    // une classe non publiée reste fermée, même en connaissant le code
    await expect(games.startGame(await student("FORM_5", "CM-EN"), want("FORM_5")[0]!)).rejects.toMatchObject({ status: 404 });
  }, 120_000);
  it("une fiche s'ouvre et ses exercices se manipulent, dans la langue de la classe", async () => {
    const id = await student("FORM_3", "CM-EN"), ch = SCIENCE_CHAPTERS.find((x) => x.level === "FORM_3" && x.subject === "PHYSICS")!;
    const st = await learning.chapterState(id, ch.slug);
    expect(st.lessons.length).toBe(ch.lessons.length);
    expect(st.chapter.lang).toBe("en");
    const ex = await learning.startLessonExercise(id, ch.slug, st.lessons[0]!.slug);
    expect(ex.lang).toBe("en"); expect(ex.lab ?? ex.board ?? ex.choices).toBeTruthy();
  });
});

describe("une leçon varie ses exercices", () => {
  it("donne d'abord l'exercice de base, puis chaque situation avant de recommencer", async () => {
    const id = await student("FORM_3", "CM-EN"), ch = SCIENCE_CHAPTERS.find((x) => x.level === "FORM_3" && x.subject === "PHYSICS")!, l = ch.lessons[0]!, seen: string[] = [];
    const lesson = await db.lesson.findFirstOrThrow({ where: { slug: l.slug, chapter: { slug: ch.slug, academicLevel: { code: "FORM_3" } } } });
    const rows = await db.exercise.findMany({ where: { lessonId: lesson.id, difficulty: 1 } });
    expect(rows.length).toBeGreaterThan(3);
    for (let k = 0; k < rows.length; k++) {
      const ex = await learning.startLessonExercise(id, ch.slug, l.slug), e = verifyTicket(ex.token, id)!.e, row = rows.find((r) => r.id === e)!;
      seen.push(row.generator!);
      await db.exerciseAttempt.create({ data: { studentId: id, exerciseId: e, exerciseVersion: 1, context: "LESSON", contextId: lesson.id, answer: "x", isCorrect: false, score: 0, durationMs: 1 } });
    }
    expect(new Set(seen).size).toBe(rows.length);
    expect(seen.findIndex((g) => g.startsWith("cas-"))).toBe(rows.filter((r) => !r.generator!.startsWith("cas-")).length);
  }, 60_000);
});

describe("parties entières, gagnées avec les bonnes réponses", () => {
  it.each([["TERMINALE", "CM-FR", "C"], ["FORM_3", "CM-EN", undefined]] as const)("%s %s %s", async (level, cur, track) => {
    const id = await student(level, cur, track), codes = codesOf(await arena(id)).filter((x) => /-(phy|chi)-/.test(x) && !x.endsWith("-boss"));
    expect(codes.length).toBeGreaterThan(50);
    // tous les jeux, partagés entre quatre élèves qui jouent en même temps
    const team = [id, ...(await Promise.all([1, 2, 3].map(() => student(level, cur, track))))];
    await Promise.all(team.map(async (who, k) => { for (const code of codes.filter((_, i) => i % team.length === k)) expect(await play(who, code), code).toBe("WON"); }));
    const attempts = await db.exerciseAttempt.count({ where: { studentId: { in: team } } });
    const rounds = new Map(SCIENCE_CHAPTERS.flatMap((c) => c.games.map((g) => [g.code, g.rules.rounds.length] as const)));
    expect(attempts).toBe(codes.reduce((n, x) => n + rounds.get(x)!, 0)); // une réponse enregistrée par manche
  }, 600_000);
});

describe("physique et chimie réservées aux abonnés", () => {
  it("exercices, jeux et mélanges se ferment ensemble ; les maths et la lecture de la leçon restent ouvertes", async () => {
    const { startMix, lessonsOf } = await import("@/server/memo/ways"), { memoBook } = await import("@/server/memo/service");
    const id = await student("FORM_3", "CM-EN"), ch = SCIENCE_CHAPTERS.find((x) => x.level === "FORM_3" && x.subject === "PHYSICS")!;
    const st = await learning.chapterState(id, ch.slug), first = st.lessons[0]!.slug;
    const key = "billing.freeBenefits", game = await db.game.findFirstOrThrow({ where: { status: "PUBLISHED", chapter: { slug: ch.slug, academicLevel: { code: "FORM_3" } } } });
    await db.appSetting.create({ data: { key, value: { sciences: false } } });
    await expect(learning.startLessonExercise(id, ch.slug, first)).rejects.toMatchObject({ status: 402, benefit: "sciences" });
    expect((await learning.lessonPage(id, ch.slug, first)).explanation).toBeTruthy();
    await expect(games.startGame(id, game.code, 1)).rejects.toMatchObject({ status: 402, benefit: "sciences" });
    const book = await memoBook(id), science = new Set(book.chapters.filter((c) => c.subject !== "MATH").map((c) => c.slug));
    const lessons = lessonsOf(book), sci = lessons.filter((l) => science.has(l.slug)), math = lessons.filter((l) => !science.has(l.slug));
    expect(math.length).toBeGreaterThan(2);
    expect((await startMix(id, [])).every((i) => !science.has(i.slug))).toBe(true);
    if (sci.length) await expect(startMix(id, [sci[0]!.id, math[0]!.id])).rejects.toMatchObject({ status: 402, benefit: "sciences" });
    await db.appSetting.update({ where: { key }, data: { value: { memo_melange: false } } });
    await expect(startMix(id, [])).rejects.toMatchObject({ status: 402, benefit: "memo_melange" });
    expect((await learning.startLessonExercise(id, ch.slug, first)).token).toBeTruthy();
    await db.appSetting.delete({ where: { key } });
  }, 60_000);
});
