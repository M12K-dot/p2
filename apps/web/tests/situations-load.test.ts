/** Chargement unique des jeux de situations de maths, sur une base pareille à la production d'avant. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ARCADE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { loadSciences } from "../../../packages/db/prisma/sciences-au-deploiement";
import { loadQuetes } from "../../../packages/db/prisma/quetes-au-deploiement";
import { loadSituations } from "../../../packages/db/prisma/situations-au-deploiement";

const CLOSED = ["CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "CONCOURS_BEPC", "CONCOURS_BAC"];
const added = new Map(ARCADE_CHAPTERS.flatMap((c) => c.games.filter((g) => g.code.includes("-situ-")).map((g) => [g.code, c.level] as const)));
let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedEq2(db); await seedJeux(db);
  await publishJeux(db, reviewer, { levels: [...new Set(ARCADE_CHAPTERS.map((c) => c.level))].filter((l) => !CLOSED.includes(l)) });
  await seedProgrammes(db); await loadSciences(db); await loadQuetes(db); // en ligne avant les situations : rien ne doit bouger
  // la production d'avant : aucun jeu ni exercice de situations
  await db.game.deleteMany({ where: { code: { in: [...added.keys()] } } });
  await db.exercise.deleteMany({ where: { generator: { startsWith: "situ-" } } });
}, 300_000);
afterAll(() => db?.$disconnect());

it("ajoute les jeux de situations, ne change aucun jeu ni aucune fiche en ligne, publie seulement dans les classes ouvertes, une seule fois", async () => {
  const read = () => db.game.findMany({ select: { id: true, code: true, name: true, rules: true, status: true, chapterId: true, createdAt: true } }), before = await read();
  expect(added.size).toBe(90); expect(before.some((g) => added.has(g.code))).toBe(false);
  expect([...added.values()].filter((l) => CLOSED.includes(l))).toEqual([]);
  const lessons = () => db.lesson.findMany({ select: { id: true, explanation: true, workedExample: true, status: true }, orderBy: { id: "asc" } }), l0 = await lessons();
  const chapters = () => db.chapter.findMany({ select: { id: true, status: true }, orderBy: { id: "asc" } }), c0 = await chapters();
  const r = await loadSituations(db); if (r === "deja-fait") throw new Error("chargement sauté");
  const now = new Map((await read()).map((g) => [g.code, g]));
  expect(r.games).toBe(added.size); expect(r.newChapters).toBe(0);
  expect(before.filter((g) => JSON.stringify(now.get(g.code)) !== JSON.stringify(g)).map((g) => g.code)).toEqual([]);
  for (const code of added.keys()) expect(now.get(code)?.status, code).toBe("PUBLISHED");
  expect(await lessons()).toEqual(l0);
  expect((await chapters()).map((c) => c.status)).toEqual(c0.map((c) => c.status));
  expect(await db.exercise.count({ where: { generator: { startsWith: "situ-" } } })).toBe(r.exercises);
  expect(await loadSituations(db)).toBe("deja-fait");
}, 300_000);
