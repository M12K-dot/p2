/** Matières du secondaire : chargement unique, classe par classe, sur une base pareille à la production ; puis l'arène, une fiche et des parties entières. */
import { afterAll, beforeAll, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { SECONDAIRE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { GameRules, currentRound, generate, type GameState } from "@p2/pedagogy";
import { subjectsOf } from "@/lib/arena-view";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { CLASSES, loadSecondaire, viaSecondaire } from "../../../packages/db/prisma/secondaire-au-deploiement";
import { sampleAnswer } from "../../../packages/pedagogy/tests/sample-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");
const learning = await import("@/server/learning/service");
const { memoBook } = await import("@/server/memo/service");

const OLD = ["TROISIEME", "TERMINALE", "FORM_5"], codes = SECONDAIRE_CHAPTERS.flatMap((c) => c.games.map((g) => g.code)), slugs = [...new Set(SECONDAIRE_CHAPTERS.map((c) => c.slug))];
let db: PrismaClient, n = 0;
async function student(level: string, curriculum: "CM-FR" | "CM-EN", track?: string): Promise<string> {
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const id = (await registerUser(d, { kind: "STUDENT", username: `sec.${++n}`, password: "calcul2026a", displayName: `Eleve ${n}`, levelId: await levelId(db) })).userId;
  const t = track ? await db.track.findFirstOrThrow({ where: { code: track, curriculum: { code: curriculum } } }) : null;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, curriculum), trackId: t?.id ?? null } });
  return id;
}
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: OLD }); await seedSciences(db, { levels: OLD }); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await db.$executeRaw`update games set created_at = created_at - interval '1 day'`;
}, 300_000);
afterAll(() => db?.$disconnect());

/** Tout ce qui existait avant : l'empreinte de chaque ligne, telle que la base la garde. */
const old = async () => ({
  chapters: await db.$queryRaw`select count(*)::int n, md5(string_agg(md5(c::text), '' order by id)) h from chapters c where slug <> all(${slugs})`,
  lessons: await db.$queryRaw`select count(*)::int n, md5(string_agg(md5(l::text), '' order by l.id)) h from lessons l join chapters c on c.id = l.chapter_id where c.slug <> all(${slugs})`,
  exercises: await db.$queryRaw`select count(*)::int n, md5(string_agg(md5(l::text), '' order by l.id)) h from exercises l join chapters c on c.id = l.chapter_id where c.slug <> all(${slugs})`,
  games: await db.$queryRaw`select count(*)::int n, md5(string_agg(md5(g::text), '' order by id)) h from games g where code <> all(${codes})`,
});

it("les quatorze classes se chargent, une seule fois chacune, sans toucher à ce qui est en ligne", async () => {
  const before = await old(), t = Date.now(), out = await loadSecondaire(db);
  console.log(`Secondaire : ${codes.length} jeux en ${((Date.now() - t) / 1000).toFixed(1)} s`);
  expect(out.map(([l]) => l)).toEqual([...CLASSES]);
  for (const [level, r] of out) { if (r === "deja-fait") throw new Error("chargement sauté"); expect(r, level).toMatchObject({ games: SECONDAIRE_CHAPTERS.filter((c) => c.level === level).flatMap((c) => c.games).length, levels: [level] }); }
  expect(await db.game.count({ where: { code: { in: codes }, status: "PUBLISHED" } })).toBe(codes.length);
  expect(await db.lesson.count({ where: { chapter: { slug: { in: slugs } }, exercises: { none: {} } } })).toBe(0);
  expect(await old()).toEqual(before);
  expect((await loadSecondaire(db)).every(([, r]) => r === "deja-fait")).toBe(true);
  for (const l of CLASSES) expect(await db.auditLog.count({ where: { metadata: { path: ["via"], equals: viaSecondaire(l) } } }), l).toBe(1);
}, 300_000);

const WHO: [string, "CM-FR" | "CM-EN", string | undefined, string[]][] = [
  ["SIXIEME", "CM-FR", undefined, ["LANGUE_FRANCAISE", "ANGLAIS", "HISTORY", "GEOGRAPHY", "ECM", "SVTEEHB", "COMPUTER_SCIENCE"]],
  ["TROISIEME", "CM-FR", undefined, ["LANGUE_FRANCAISE", "ANGLAIS", "HISTORY", "GEOGRAPHY", "ECM", "SVTEEHB", "COMPUTER_SCIENCE"]],
  ["PREMIERE", "CM-FR", "A4", ["LANGUE_FRANCAISE", "SVTEEHB"]], ["PREMIERE", "CM-FR", "D", ["LANGUE_FRANCAISE", "SVTEEHB"]],
  ["TERMINALE", "CM-FR", "A4", ["LANGUE_FRANCAISE", "PHILOSOPHY", "HISTORY"]],
  ["FORM_1", "CM-EN", undefined, ["ENGLISH_LANGUAGE", "FRENCH", "HISTORY", "GEOGRAPHY", "CITIZENSHIP", "BIOLOGY", "COMPUTER_SCIENCE"]],
  ["FORM_5", "CM-EN", undefined, ["ENGLISH_LANGUAGE", "ECONOMICS", "LITERATURE_ENGLISH", "BIOLOGY"]],
];
it.each(WHO)("%s %s %s : chaque matière est là, avec son combat ; une partie de chacune se gagne, une leçon s'ouvre", async (level, cur, track, want) => {
  const id = await student(level, cur, track), a = await arena(id), subjects = subjectsOf(a), seen = new Map(subjects.map((s) => [s.code as string, s]));
  for (const w of want) {
    const s = seen.get(w); expect(s, `${w} parmi ${[...seen.keys()]}`).toBeDefined(); expect(s!.bosses.length, w).toBe(1);
    const mine = SECONDAIRE_CHAPTERS.filter((c) => c.level === level && c.subject === w && s!.lessons.some((l) => l.slug === c.slug)); expect(mine.length, w).toBeGreaterThan(0);
    const code = mine[0]!.games[0]!.code;
    let v = await games.startGame(id, code, 1); const played = v.sessionId;
    while (v.status === "IN_PROGRESS") {
      const row = await db.gameSession.findUniqueOrThrow({ where: { id: v.sessionId }, include: { game: true } }), r = currentRound(GameRules.parse(row.game.rules), (row.state as { game: GameState }).game)!;
      expect(JSON.stringify(v.round), code).not.toMatch(/"(expected|why|pit|tol|also|answerSpec)"/);
      const x = await games.submitRound(id, played, v.roundIndex, sampleAnswer(generate(r.generator, r.seed, r.difficulty).spec), 0); if ("unreadable" in x) throw new Error(`${code} : ${x.unreadable}`);
      expect(x.verdict.correct, code).toBe(true); v = x.view;
    }
    expect(v.status, w).toBe("WON");
    const l = mine[0]!.lessons[0]!; expect(JSON.stringify(await learning.lessonPage(id, mine[0]!.slug, l.slug)), w).toContain(JSON.stringify(l.title).slice(1, -1));
  }
  await memoBook(id);
}, 60_000);
