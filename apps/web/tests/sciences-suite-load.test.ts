/** Chargement unique de la suite de physique et de chimie, sur une base pareille à la production d'avant : toutes les classes ouvertes, premier envoi en ligne. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer } from "./helpers";
import { NOTION_NAMES, SCI_QUESTS, casOf, isNewQuest, premieresOf } from "../../../packages/pedagogy/src/arcade/sciences";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { loadSciencesSuite } from "../../../packages/db/prisma/sciences-suite-au-deploiement";

/** Types de jeux arrivés avec la suite : les scènes de rang nouveau et les étapes des nouvelles quêtes, dans les deux langues. */
const late = [...NOTION_NAMES.flatMap((n) => casOf(n).slice(premieresOf(n))), ...Object.keys(SCI_QUESTS).filter(isNewQuest).flatMap((q) => [1, 2, 3, 4, 5].map((i) => `quete-sc-${q}-${i}`))].flatMap((n) => [`${n}.fr.v1`, `${n}.en.v1`]);
const lateSet = new Set<string>(late), isNew = { generator: { in: late } };
const added = new Set(SCIENCE_CHAPTERS.flatMap((c) => c.games.filter((g) => /-cas-\d$|-controle$/.test(g.code) || isNewQuest(g.code.split("-quete-")[1] ?? "") || g.rules.rounds.every((r) => !r.generator.startsWith("cas-") || lateSet.has(r.generator)) && g.code.endsWith("-cas")).map((g) => g.code)));
let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); const reviewer = await makeReviewer(db);
  await seedProgrammes(db); await seedSciences(db);
  await db.game.deleteMany({ where: { code: { in: [...added] } } });
  await db.exercise.deleteMany({ where: isNew });
  await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
}, 300_000);
afterAll(() => db?.$disconnect());

it("ajoute la suite, ne change rien de ce qui est en ligne, publie tout, une seule fois", async () => {
  const read = () => db.game.findMany({ select: { id: true, code: true, name: true, rules: true, config: true, status: true, chapterId: true, createdAt: true }, orderBy: { id: "asc" } }), before = await read();
  const exercises = () => db.exercise.findMany({ where: { NOT: isNew }, select: { id: true, status: true, generator: true, difficulty: true, lessonId: true, skillId: true, version: true }, orderBy: { id: "asc" } }), e0 = await exercises();
  const lessons = () => db.lesson.findMany({ select: { id: true, explanation: true, workedExample: true, status: true }, orderBy: { id: "asc" } }), l0 = await lessons();
  const chapters = () => db.chapter.findMany({ select: { id: true, status: true, title: true, order: true }, orderBy: { id: "asc" } }), c0 = await chapters();
  expect(before.length).toBe(2615); // la production d'avant
  const r = await loadSciencesSuite(db); if (r === "deja-fait") throw new Error("chargement sauté");
  const after = await read();
  expect(r.games).toBe(added.size); expect(r.newChapters).toBe(0);
  expect(after.filter((g) => !added.has(g.code))).toEqual(before);
  expect(await exercises()).toEqual(e0); expect(await lessons()).toEqual(l0); expect(await chapters()).toEqual(c0);
  expect(await db.exercise.count({ where: isNew })).toBe(r.exercises);
  // rien en relecture après
  for (const t of [db.game, db.exercise, db.lesson, db.chapter] as { count(o: object): Promise<number> }[]) expect(await t.count({ where: { status: { not: "PUBLISHED" } } })).toBe(0);
  // sur le site, les nouveaux viennent après tous les anciens du chapitre, dans l'ordre du programme
  const live = await db.chapter.findMany({ select: { slug: true, academicLevel: { select: { code: true } }, games: { orderBy: [{ createdAt: "asc" }, { code: "asc" }], select: { code: true } } } }), shown = new Map(live.map((c) => [`${c.academicLevel.code}/${c.slug}`, c.games.map((g) => g.code)]));
  for (const c of SCIENCE_CHAPTERS) expect(shown.get(`${c.level}/${c.slug}`), c.slug).toEqual(c.games.map((g) => g.code));
  console.log(`${r.games} jeux et ${r.exercises} exercices ajoutés, ${r.chapters} chapitres republiés`);
  expect(await loadSciencesSuite(db)).toBe("deja-fait");
}, 300_000);
