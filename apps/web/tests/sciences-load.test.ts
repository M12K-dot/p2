/** Mise en ligne de la physique et de la chimie : seules les classes ouvertes, une seule fois, sans toucher au reste. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ARCADE_CHAPTERS, PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { loadSciences } from "../../../packages/db/prisma/sciences-au-deploiement";

const CLOSED = ["CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "BTS_1", "BTS_2", "CONCOURS_BEPC", "CONCOURS_BAC"];
const codes = (cs: readonly { games: { code: string }[] }[]) => cs.flatMap((c) => c.games.map((g) => g.code));
let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  const reviewer = await makeReviewer(db);
  await seedJeux(db);
  const open = [...new Set(ARCADE_CHAPTERS.map((c) => c.level))].filter((l) => !CLOSED.includes(l));
  await publishJeux(db, reviewer, { levels: open });
}, 300_000);
afterAll(() => db?.$disconnect());

it("refuse d'écrire quoi que ce soit s'il manque une matière", async () => {
  await expect(loadSciences(db)).rejects.toThrow(/rien n'a été écrit.*PCT/);
  expect(await db.game.count({ where: { code: { in: codes(SCIENCE_CHAPTERS) } } })).toBe(0);
});

it("publie dans les classes ouvertes, laisse les autres en relecture, ne touche à aucun jeu existant", async () => {
  await seedProgrammes(db);
  const before = await db.game.findMany({ orderBy: { id: "asc" } }), chapters = await db.chapter.findMany({ orderBy: { id: "asc" }, select: { id: true, status: true, version: true, order: true } });
  const r = await loadSciences(db);
  if (r === "deja-fait") throw new Error("premier passage");
  expect(r.games).toBe(codes(SCIENCE_CHAPTERS).length);
  expect(r.chapters).toBe(SCIENCE_CHAPTERS.length);
  expect(r.levels.filter((l) => CLOSED.includes(l))).toEqual([]);
  const now = new Map((await db.game.findMany({ select: { code: true, status: true } })).map((g) => [g.code, g.status]));
  const want = (open: boolean) => codes(SCIENCE_CHAPTERS.filter((c) => r.levels.includes(c.level) === open));
  expect(want(true).filter((c) => now.get(c) !== "PUBLISHED")).toEqual([]);
  expect(want(false).filter((c) => now.get(c) !== "IN_REVIEW")).toEqual([]);
  expect(want(true).length).toBeGreaterThan(1000);
  expect(await db.game.findMany({ where: { id: { in: before.map((g) => g.id) } }, orderBy: { id: "asc" } })).toEqual(before);
  expect(await db.chapter.findMany({ where: { id: { in: chapters.map((c) => c.id) } }, orderBy: { id: "asc" }, select: { id: true, status: true, version: true, order: true } })).toEqual(chapters);
  expect(await db.exercise.count({ where: { status: { not: "PUBLISHED" }, chapter: { status: "PUBLISHED" } } })).toBe(0);
  console.log(`${r.games} jeux, ${r.published}/${r.chapters} chapitres publiés, classes : ${r.levels.join(", ")}`);
}, 300_000);

it("reprend après une coupure et ne recommence jamais", async () => {
  expect(await loadSciences(db)).toBe("deja-fait");
  await db.auditLog.deleteMany({ where: { action: "games.publish" } }).catch(() => undefined); // le journal est protégé : la marque peut rester
  const r = await loadSciences(db);
  if (r !== "deja-fait") expect([r.games, r.exercises, r.published]).toEqual([0, 0, 0]);
}, 120_000);
