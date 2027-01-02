/** Préparation au CEP (CM2) : chargement unique sur une base pareille à la production, puis l'arène, une fiche, une épreuve blanche, le mémo. */
import { afterAll, beforeAll, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { CEP_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { GameRules, currentRound, generate, type GameState } from "@p2/pedagogy";
import { byPart, subjectsOf } from "@/lib/arena-view";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { VIA_CEP, loadCep } from "../../../packages/db/prisma/cep-au-deploiement";
import { CULTURES_CHAPTERS, VIA_CULTURES, loadCultures } from "../../../packages/db/prisma/cultures-au-deploiement";
import { CM2_FIN_CHAPTERS, VIA_CM2_FIN, loadCm2Fin } from "../../../packages/db/prisma/cm2-fin-au-deploiement";
import { sampleAnswer } from "../../../packages/pedagogy/tests/sample-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");
const learning = await import("@/server/learning/service");
const { memoBook } = await import("@/server/memo/service");

/** Les matières ouvertes au CM2 par le chargement portent cette référence. */
const CEP_REF = "cep-minedub-curriculum-primaire-2018";
/** Le premier chargement, déjà fait en production : tout sauf les cultures nationales et les quatre dernières leçons. */
const FIRST = CEP_CHAPTERS.filter((c) => !CULTURES_CHAPTERS.includes(c) && !CM2_FIN_CHAPTERS.includes(c)), codes = FIRST.flatMap((c) => c.games.map((g) => g.code)), slugs = FIRST.map((c) => c.slug);
let db: PrismaClient, reviewer: string, n = 0;
async function student(level: string): Promise<string> {
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const id = (await registerUser(d, { kind: "STUDENT", username: `cep.${++n}`, password: "calcul2026a", displayName: `Eleve ${n}`, levelId: await levelId(db) })).userId;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, "CM-FR") } });
  return id;
}
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  // les jeux déjà en ligne datent d'avant le chargement : la barre de l'ancien boss ne doit pas monter
  await db.$executeRaw`update games set created_at = created_at - interval '1 day'`;
}, 300_000);
afterAll(() => db?.$disconnect());

/** Tout ce qui existait avant, tel que la base le garde. */
const old = async () => ({
  chapters: await db.chapter.findMany({ where: { slug: { notIn: slugs } }, orderBy: { id: "asc" } }),
  lessons: await db.lesson.findMany({ where: { chapter: { slug: { notIn: slugs } } }, orderBy: { id: "asc" } }),
  exercises: await db.exercise.findMany({ where: { chapter: { slug: { notIn: slugs } } }, orderBy: { id: "asc" } }),
  games: await db.game.findMany({ where: { code: { notIn: codes } }, orderBy: { id: "asc" } }),
  skills: await db.skill.findMany({ where: { chapter: { slug: { notIn: slugs } } }, orderBy: { id: "asc" } }),
  offerings: await db.subjectOffering.count({ where: { sourceRef: { not: CEP_REF } } }),
});
const count = () => Promise.all([db.game.count({ where: { code: { in: codes } } }), db.game.count({ where: { code: { in: codes }, status: "PUBLISHED" } }), db.chapter.count({ where: { slug: { in: slugs }, status: "PUBLISHED" } }), db.auditLog.count({ where: { metadata: { path: ["via"], equals: VIA_CEP } } })]);

it("coupé en route, rien ne paraît ; relancé, tout paraît d'un coup ; rien d'ancien ne change ; une seule fois", async () => {
  const before = await old(), cut = new Proxy(db, { get: (d, key) => { let k = 0; return key !== "$transaction" ? Reflect.get(d, key) : (fn: (tx: unknown) => Promise<unknown>, o: object) => d.$transaction(async (tx) => { const r = await fn(tx); if (++k && (await tx.chapter.count({ where: { slug: { in: slugs }, status: "PUBLISHED" } }))) throw new Error("coupure"); return r; }, o); } }) as PrismaClient;
  await expect(loadCep(cut, FIRST)).rejects.toThrow("coupure");
  expect(await count()).toEqual([codes.length, 0, 0, 0]); expect(await old()).toEqual(before);
  const r = await loadCep(db, FIRST); if (r === "deja-fait") throw new Error("chargement sauté");
  console.log(`CEP : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux, ${r.exercises} exercices`);
  expect(r).toMatchObject({ games: codes.length, chapters: slugs.length, lessons: 150, levels: ["CM2"] });
  expect(await count()).toEqual([codes.length, codes.length, slugs.length, 1]); expect(await old()).toEqual(before);
  const mine = { chapter: { slug: { in: slugs } } };
  for (const t of [db.lesson, db.exercise, db.game] as { count(o: object): Promise<number> }[]) expect(await t.count({ where: { ...mine, status: { not: "PUBLISHED" } } })).toBe(0);
  expect(await db.lesson.count({ where: { ...mine, exercises: { none: {} } } })).toBe(0);
  expect(await db.contentReview.count({ where: { ...mine, decision: "APPROVED", reviewerUserId: reviewer } })).toBe(slugs.length);
  expect(await loadCep(db, FIRST)).toBe("deja-fait"); expect(await count()).toEqual([codes.length, codes.length, slugs.length, 1]);
}, 300_000);

it("les cultures nationales arrivent ensuite, une seule fois, sans toucher aux jeux du premier chargement", async () => {
  const theirs = CULTURES_CHAPTERS.map((c) => c.slug), all = { chapter: { slug: { notIn: theirs } } }, order = { orderBy: { id: "asc" as const } };
  const rest = async () => [await db.chapter.findMany({ where: { slug: { notIn: theirs } }, ...order }), await db.lesson.findMany({ where: all, ...order }), await db.exercise.findMany({ where: all, ...order }), await db.game.findMany({ where: all, ...order })];
  const before = await rest(), r = await loadCultures(db); if (r === "deja-fait") throw new Error("chargement sauté");
  console.log(`Cultures : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux, ${r.exercises} exercices`);
  expect(r).toMatchObject({ games: 33, chapters: 4, lessons: 8 }); expect(await rest()).toEqual(before);
  expect(await db.game.count({ where: { chapter: { slug: { in: theirs } }, status: "PUBLISHED" } })).toBe(33);
  expect(await loadCultures(db)).toBe("deja-fait"); expect(await db.auditLog.count({ where: { metadata: { path: ["via"], equals: VIA_CULTURES } } })).toBe(1);
}, 120_000);

it("les quatre dernières leçons de maths et de sciences arrivent à leur tour, une seule fois, sans rien changer d'autre", async () => {
  const theirs = CM2_FIN_CHAPTERS.map((c) => c.slug), all = { chapter: { slug: { notIn: theirs } } }, order = { orderBy: { id: "asc" as const } };
  const rest = async () => [await db.chapter.findMany({ where: { slug: { notIn: theirs } }, ...order }), await db.lesson.findMany({ where: all, ...order }), await db.exercise.findMany({ where: all, ...order }), await db.game.findMany({ where: all, ...order }), await db.subjectOffering.count()];
  const before = await rest(), r = await loadCm2Fin(db); if (r === "deja-fait") throw new Error("chargement sauté");
  expect(r).toMatchObject({ games: 16, chapters: 2, lessons: 4 }); expect(await rest()).toEqual(before);
  expect(await db.game.count({ where: { chapter: { slug: { in: theirs } }, status: "PUBLISHED" } })).toBe(16);
  expect(await loadCm2Fin(db)).toBe("deja-fait"); expect(await db.auditLog.count({ where: { metadata: { path: ["via"], equals: VIA_CM2_FIN } } })).toBe(1);
}, 120_000);

it("un élève de CM2 voit ses anciens jeux, les leçons du CEP et les sciences ; un élève de 3e n'en voit rien", async () => {
  const id = await student("CM2"), a = await arena(id), subjects = subjectsOf(a);
  expect(subjects.map((s) => s.code)).toEqual(["MATH", "LANGUE_FRANCAISE", "SCIENCES", "ANGLAIS", "HISTORY", "GEOGRAPHY", "ECM", "ICT", "EDUCATION_ARTISTIQUE", "EPS", "CULTURES_NATIONALES"]);
  expect(subjects[0]!.lessons.map((l) => l.slug).slice(0, 5)).toEqual(["jeux-nombres-operations", "jeux-fractions-decimaux", "jeux-mesures", "jeux-problemes", "jeux-cep-nombres-et-ensembles"]);
  expect(subjects[0]!.lessons.length).toBe(11); const [maths, , sciences] = subjects; expect(sciences!.lessons.length).toBe(8);
  expect([maths!, sciences!].map((s) => s.bosses.map((b) => b.game.name))).toEqual([["Le Sage du baobab", "Le Jury du CEP"], ["La Gardienne de la forêt"]]);
  // les sciences ont leur propre barre ; l'ancien boss garde la sienne
  const gates = Object.fromEntries(a.bosses.flatMap((c) => c.games).map((g) => [g.name, g.gate!.needed]));
  expect(gates["Le Sage du baobab"]).toBeLessThan(20); expect(gates["La Gardienne de la forêt"]).toBeGreaterThan(20);
  expect(subjects.slice(1).every((s) => s.bosses.length === 1)).toBe(true);
  for (const l of subjects.flatMap((s) => s.lessons).filter((l) => /^jeux-(cep|sci|fra|his|geo|ecm|ang|tic|art|eps|cul)-/.test(l.slug))) {
    const p = byPart(l)!, k = /^jeux-(cep|sci)-/.test(l.slug) ? 4 : 3; expect(p.parts.length, l.slug).toBe(l.lessons); expect(p.parts.every((x) => x.games.length === k), l.slug).toBe(true);
    expect(p.rest.every((g) => /-quete-|-blanche-/.test(g.code)), l.slug).toBe(true);
  }
  const other = await arena(await student("TROISIEME")); expect([...other.chapters, ...other.bosses].flatMap((c) => c.games).filter((g) => codes.includes(g.code))).toEqual([]);
  const book = await memoBook(id); expect(book.chapters.map((c) => c.slug)).toEqual(["jeux-nombres-operations", "jeux-fractions-decimaux", "jeux-mesures", "jeux-problemes"]);
}, 60_000);

it("une épreuve blanche, une quête et une leçon de chaque matière se jouent jusqu'au bout", async () => {
  const id = await student("CM2");
  for (const code of ["jeux-cm2-cep-blanche-1", "jeux-cm2-sci-blanche-10", "jeux-cm2-cep-m03", "jeux-cm2-sci-s09-cas-2", "jeux-cm2-fra-f01", "jeux-cm2-his-h01-cas", "jeux-cm2-geo-blanche-1", "jeux-cm2-ecm-blanche-8", "jeux-cm2-ang-blanche-1", "jeux-cm2-tic-blanche-1", "jeux-cm2-art-r02-controle", "jeux-cm2-eps-p03", "jeux-cm2-cul-n01", "jeux-cm2-cul-n08-cas", "jeux-cm2-cul-blanche-1", CEP_CHAPTERS.flatMap((c) => c.games).find((g) => g.code.includes("-quete-"))!.code]) {
    let v = await games.startGame(id, code, 1);
    while (v.status === "IN_PROGRESS") {
      const s = await db.gameSession.findUniqueOrThrow({ where: { id: v.sessionId }, include: { game: true } }), r = currentRound(GameRules.parse(s.game.rules), (s.state as { game: GameState }).game)!;
      const spec = generate(r.generator, r.seed, r.difficulty).spec;
      expect(JSON.stringify(v.round), code).not.toMatch(/"(expected|why|pit|tol|also|answerSpec)"/);
      const x = await games.submitRound(id, v.sessionId, v.roundIndex, sampleAnswer(spec), 0); if ("unreadable" in x) throw new Error(`${code} : ${x.unreadable}`);
      expect(x.verdict.correct, code).toBe(true); v = x.view;
    }
    expect(v.status, code).toBe("WON");
  }
  for (const slug of ["jeux-cep-geometrie", "jeux-sci-le-corps-humain", "jeux-fra-conjugaison", "jeux-geo-la-nature", "jeux-eps-bien-bouger", "jeux-cul-metiers-et-voyages"]) {
    const l = CEP_CHAPTERS.find((c) => c.slug === slug)!.lessons[0]!, page = await learning.lessonPage(id, slug, l.slug); expect(JSON.stringify(page), slug).toContain(l.title);
  }
}, 120_000);
