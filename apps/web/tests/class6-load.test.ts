/** Class 6 : chargement unique sur une base pareille à la production, puis l'arène, une fiche, une épreuve blanche, le mémo. */
import { afterAll, beforeAll, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { CEP_CHAPTERS, FSLC_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { GameRules, currentRound, generate, type GameState } from "@p2/pedagogy";
import { byPart, subjectsOf } from "@/lib/arena-view";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { loadCep } from "../../../packages/db/prisma/cep-au-deploiement";
import { VIA_CLASS6, loadClass6 } from "../../../packages/db/prisma/class6-au-deploiement";
import { sampleAnswer } from "../../../packages/pedagogy/tests/sample-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");
const learning = await import("@/server/learning/service");
const { memoBook } = await import("@/server/memo/service");

const codes = FSLC_CHAPTERS.flatMap((c) => c.games.map((g) => g.code));
let db: PrismaClient, n = 0;
async function student(level: string, curriculum: string): Promise<string> {
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const id = (await registerUser(d, { kind: "STUDENT", username: `class6.${++n}`, password: "calcul2026a", displayName: `Pupil ${n}`, levelId: await levelId(db) })).userId;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, curriculum) } });
  return id;
}
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  // la production : les jeux de maths de Class 6 et de CM2, puis une partie du CM2 qui porte les mêmes adresses de chapitre
  await seedJeux(db, { levels: ["CLASS_6", "CM2"] }); await publishJeux(db, reviewer);
  await loadCep(db, CEP_CHAPTERS.filter((c) => ["MATH", "HISTORY"].includes(c.subject)));
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await db.$executeRaw`update games set created_at = created_at - interval '1 day'`;
}, 300_000);
afterAll(() => db?.$disconnect());

it("tout paraît d'un coup, une seule fois, sans toucher à ce qui existe", async () => {
  const had = (await db.chapter.findMany({ select: { id: true } })).map((c) => c.id), order = { orderBy: { id: "asc" as const } };
  const rest = async () => { const w = { chapterId: { in: had } }; return [await db.chapter.findMany({ where: { id: { in: had } }, ...order }), await db.lesson.findMany({ where: w, ...order }), await db.exercise.findMany({ where: w, ...order }), await db.game.findMany({ where: w, ...order }), await db.skill.findMany({ where: w, ...order })]; };
  const before = await rest(), r = await loadClass6(db); if (r === "deja-fait") throw new Error("chargement sauté");
  console.log(`Class 6 : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux, ${r.exercises} exercices`);
  expect(r).toMatchObject({ games: codes.length, chapters: 43, lessons: 125, levels: ["CLASS_6"] }); expect(await rest()).toEqual(before);
  expect(await db.game.count({ where: { code: { in: codes }, status: "PUBLISHED" } })).toBe(codes.length);
  expect(await db.lesson.count({ where: { chapterId: { notIn: had }, exercises: { none: {} } } })).toBe(0);
  expect(await loadClass6(db)).toBe("deja-fait"); expect(await db.auditLog.count({ where: { metadata: { path: ["via"], equals: VIA_CLASS6 } } })).toBe(1);
}, 300_000);

it("un élève de Class 6 voit ses anciens jeux et ses onze matières ; un élève de CM2 n'en voit rien", async () => {
  const id = await student("CLASS_6", "CM-EN"), a = await arena(id), subjects = subjectsOf(a);
  expect(subjects.map((s) => s.code)).toEqual(["MATH", "ENGLISH_LANGUAGE", "SCIENCES", "FRENCH", "HISTORY", "GEOGRAPHY", "CITIZENSHIP", "ICT", "EDUCATION_ARTISTIQUE", "EPS", "CULTURES_NATIONALES"]);
  expect(subjects[0]!.lessons.map((l) => l.slug).slice(0, 5)).toEqual(["jeux-numbers-operations", "jeux-fractions-decimals", "jeux-measures", "jeux-daily-problems", "jeux-cep-sets-and-numbers"]);
  expect(subjects[0]!.bosses.map((b) => b.game.name)).toEqual(["The Elder of the baobab", "The Market Queen of Kumba"]);
  expect(Object.fromEntries(a.bosses.flatMap((c) => c.games).map((g) => [g.name, g.gate!.needed]))["The Elder of the baobab"]).toBeLessThan(20);
  for (const l of subjects.flatMap((s) => s.lessons).filter((l) => FSLC_CHAPTERS.some((c) => c.slug === l.slug))) {
    const p = byPart(l)!; expect(p.parts.length, l.slug).toBe(l.lessons); expect(p.parts.every((x) => x.games.length >= 3), l.slug).toBe(true);
    expect(p.rest.every((g) => /-quete-|-blanche-/.test(g.code)), l.slug).toBe(true);
  }
  const other = await arena(await student("CM2", "CM-FR")); expect([...other.chapters, ...other.bosses].flatMap((c) => c.games).filter((g) => codes.includes(g.code))).toEqual([]);
  expect((await memoBook(id)).chapters.map((c) => c.slug)).toEqual(["jeux-numbers-operations", "jeux-fractions-decimals", "jeux-measures", "jeux-daily-problems"]);
}, 60_000);

it("un jeu et une leçon de chaque matière se jouent jusqu'au bout", async () => {
  const id = await student("CLASS_6", "CM-EN");
  for (const code of ["jeux-class-6-cep-blanche-1", "jeux-class-6-sci-blanche-10", "jeux-class-6-cep-e06", "jeux-class-6-cep-e23-cas", "jeux-class-6-sci-g12-cas", "jeux-class-6-eng-h05", "jeux-class-6-eng-blanche-1", "jeux-class-6-fre-t02", "jeux-class-6-his-j03-cas", "jeux-class-6-geo-k02", "jeux-class-6-civ-l03-controle", "jeux-class-6-tic-n03", "jeux-class-6-art-o02", "jeux-class-6-eps-p01", "jeux-class-6-cul-q02", FSLC_CHAPTERS.flatMap((c) => c.games).find((g) => g.code.includes("-quete-"))!.code]) {
    let v = await games.startGame(id, code, 1);
    while (v.status === "IN_PROGRESS") {
      const s = await db.gameSession.findUniqueOrThrow({ where: { id: v.sessionId }, include: { game: true } }), r = currentRound(GameRules.parse(s.game.rules), (s.state as { game: GameState }).game)!;
      expect(JSON.stringify(v.round), code).not.toMatch(/"(expected|why|pit|tol|also|answerSpec)"/);
      const x = await games.submitRound(id, v.sessionId, v.roundIndex, sampleAnswer(generate(r.generator, r.seed, r.difficulty).spec), 0); if ("unreadable" in x) throw new Error(`${code} : ${x.unreadable}`);
      expect(x.verdict.correct, code).toBe(true); v = x.view;
    }
    expect(v.status, code).toBe("WON");
  }
  for (const c of FSLC_CHAPTERS.filter((c) => c.lessons.length)) { const l = c.lessons[0]!, page = await learning.lessonPage(id, c.slug, l.slug); expect(JSON.stringify(page), c.slug).toContain(l.title); }
}, 120_000);
