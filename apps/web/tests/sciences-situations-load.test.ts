/** Chargement unique des situations et des quêtes de physique et de chimie, sur une base pareille à la production d'avant. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ARCADE_CHAPTERS, PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { loadSciences } from "../../../packages/db/prisma/sciences-au-deploiement";
import { loadSciencesSituations } from "../../../packages/db/prisma/sciences-situations-au-deploiement";

const CLOSED = ["CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "BTS_1", "BTS_2", "CONCOURS_BEPC", "CONCOURS_BAC"];
const added = new Map(SCIENCE_CHAPTERS.flatMap((c) => c.games.filter((g) => /-cas$|-quete-/.test(g.code)).map((g) => [g.code, c.level] as const)));
const isNew = { OR: [{ generator: { startsWith: "cas-" } }, { generator: { startsWith: "quete-sc-" } }] };
let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); const reviewer = await makeReviewer(db);
  // une classe de maths suffit pour chaque classe ouverte : le chargement n'ouvre que celles-là
  await seedJeux(db);
  await publishJeux(db, reviewer, { levels: [...new Set(ARCADE_CHAPTERS.map((c) => c.level))].filter((l) => !CLOSED.includes(l)) });
  await seedProgrammes(db); await loadSciences(db);
  // la production d'avant : ni situation ni quête de sciences
  await db.game.deleteMany({ where: { code: { in: [...added.keys()] } } });
  await db.exercise.deleteMany({ where: isNew });
}, 300_000);
afterAll(() => db?.$disconnect());

it("ajoute situations et quêtes, ne change aucun jeu, exercice ou fiche en ligne, publie seulement dans les classes ouvertes, une seule fois", async () => {
  const read = () => db.game.findMany({ select: { id: true, code: true, name: true, rules: true, config: true, status: true, chapterId: true, createdAt: true }, orderBy: { id: "asc" } }), before = await read();
  const exercises = () => db.exercise.findMany({ where: { NOT: isNew }, select: { id: true, status: true, generator: true, difficulty: true, lessonId: true, skillId: true, version: true }, orderBy: { id: "asc" } }), e0 = await exercises();
  const lessons = () => db.lesson.findMany({ select: { id: true, explanation: true, workedExample: true, status: true }, orderBy: { id: "asc" } }), l0 = await lessons();
  const chapters = () => db.chapter.findMany({ select: { id: true, status: true, title: true, order: true }, orderBy: { id: "asc" } }), c0 = await chapters();
  const r = await loadSciencesSituations(db); if (r === "deja-fait") throw new Error("chargement sauté");
  const after = await read(), now = new Map(after.map((g) => [g.code, g]));
  expect(r.games).toBe(added.size); expect(r.newChapters).toBe(0);
  expect(after.filter((g) => !added.has(g.code))).toEqual(before);
  expect([...added].filter(([code, level]) => now.get(code)?.status !== (CLOSED.includes(level) ? "IN_REVIEW" : "PUBLISHED"))).toEqual([]);
  expect(await exercises()).toEqual(e0);
  expect(await lessons()).toEqual(l0);
  expect(await chapters()).toEqual(c0);
  expect(await db.exercise.count({ where: isNew })).toBe(r.exercises);
  expect(await db.exercise.count({ where: { status: { not: "PUBLISHED" }, chapter: { status: "PUBLISHED" } } })).toBe(0);
  console.log(`${r.games} jeux et ${r.exercises} exercices ajoutés, ${r.chapters} chapitres republiés`);
  expect(await loadSciencesSituations(db)).toBe("deja-fait");
}, 300_000);
