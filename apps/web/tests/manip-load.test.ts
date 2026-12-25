/** Chargement unique des jeux de manipulation dans une base déjà en service (copie de la situation de production). */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { freshDb, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { loadManipulation } from "../../../packages/db/prisma/manipulation-au-deploiement";

let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  const reviewer = await makeReviewer(db);
  await seedEq2(db);
  await seedJeux(db);
  await publishJeux(db, reviewer);
  // état d'avant le lot : ni jeux de l'atelier ni exercices de manipulation
  await db.game.deleteMany({ where: { config: { path: ["scene"], equals: "atelier" } } });
  await db.exercise.deleteMany({ where: { generator: { startsWith: "manip-" } } });
}, 120_000);
afterAll(() => db?.$disconnect());

it("ajoute et publie les 25 jeux par le circuit de relecture, sans rien changer d'autre, une seule fois", async () => {
  const before = await db.chapter.findMany({ select: { id: true, slug: true, status: true, version: true } });
  const games0 = await db.game.count({ where: { status: "PUBLISHED" } }), ex0 = await db.exercise.count({ where: { status: "PUBLISHED" } });
  const eq2 = await db.chapter.findFirstOrThrow({ where: { slug: "equations-second-degre" }, select: { status: true, version: true } });
  const r = await loadManipulation(db);
  expect(r).not.toBe("deja-fait");
  if (r === "deja-fait") return;
  const want = (await import("@p2/pedagogy/arcade-content")).ARCADE_CHAPTERS.flatMap((c) => c.games.filter((g) => g.scene === "atelier").map((g) => `${c.level}/${g.code}`));
  const have = (await db.game.findMany({ where: { config: { path: ["scene"], equals: "atelier" } }, select: { code: true } })).map((g) => g.code);
  expect(want.filter((w) => !have.includes(w.split("/")[1]!))).toEqual([]);
  expect(r.games).toBe(25);
  expect(await db.game.count({ where: { status: "PUBLISHED", config: { path: ["scene"], equals: "atelier" } } })).toBe(25);
  expect(await db.game.count({ where: { status: "PUBLISHED" } })).toBe(games0 + 25);
  expect(await db.exercise.count({ where: { status: "PUBLISHED" } })).toBe(ex0 + r.exercises);
  expect(await db.game.count({ where: { status: { not: "PUBLISHED" }, chapter: { slug: { startsWith: "jeux-" }, academicLevel: { code: { in: ["SECONDE", "PREMIERE", "TERMINALE", "LOWER_SIXTH", "UPPER_SIXTH"] } } } } })).toBe(0);
  const after = new Map((await db.chapter.findMany({ select: { id: true, status: true, version: true } })).map((c) => [c.id, c]));
  const bumped = before.filter((c) => after.get(c.id)!.version !== c.version);
  expect(bumped.length).toBe(r.chapters);
  expect(bumped.every((c) => c.slug.startsWith("jeux-") && after.get(c.id)!.status === "PUBLISHED" && after.get(c.id)!.version === c.version + 1)).toBe(true);
  expect(before.filter((c) => after.get(c.id)!.status !== c.status)).toEqual([]);
  expect(await db.chapter.findFirstOrThrow({ where: { slug: "equations-second-degre" }, select: { status: true, version: true } })).toEqual(eq2);
  expect(await loadManipulation(db)).toBe("deja-fait");
}, 120_000);
