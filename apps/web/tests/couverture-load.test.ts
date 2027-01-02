/**
 * Chargement unique des jeux des leçons et de « Méthode et calcul malin » dans une
 * base pareille à la production du 25 déc. 2026 (fixture : chapitres, jeux et
 * exercices de main à cette date ; classes techniques fermées, donc en relecture).
 */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { freshDb, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { loadCouverture } from "../../../packages/db/prisma/couverture-au-deploiement";
import prod from "./fixtures/jeux-prod-2026-12-25.json";

const CLOSED = ["CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "CONCOURS_BEPC", "CONCOURS_BAC"];
let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  const reviewer = await makeReviewer(db);
  await seedEq2(db);
  await seedJeux(db);
  // retour à l'état de production : rien de ce qui est arrivé après le 25 déc.
  const chapters = await db.chapter.findMany({ where: { slug: { startsWith: "jeux-" } }, select: { id: true, slug: true, academicLevel: { select: { code: true } } } });
  const key = new Map(chapters.map((c) => [c.id, `${c.academicLevel.code}/${c.slug}`]));
  const games = new Set(prod.games), ex = new Set(prod.exercises), lessons = new Set(prod.lessons), skills = new Set(prod.skills);
  const rows = await db.exercise.findMany({ where: { chapter: { slug: { startsWith: "jeux-" } } }, select: { id: true, chapterId: true, generator: true, difficulty: true } });
  await db.exercise.deleteMany({ where: { id: { in: rows.filter((e) => !ex.has(`${key.get(e.chapterId)}/${e.generator}/${e.difficulty}`)).map((e) => e.id) } } });
  await db.game.deleteMany({ where: { code: { notIn: [...games] }, chapter: { slug: { startsWith: "jeux-" } } } });
  const ls = await db.lesson.findMany({ where: { chapter: { slug: { startsWith: "jeux-" } } }, select: { id: true, chapterId: true, slug: true } });
  await db.lesson.deleteMany({ where: { id: { in: ls.filter((l) => !lessons.has(`${key.get(l.chapterId)}/${l.slug}`)).map((l) => l.id) } } });
  await db.chapter.deleteMany({ where: { id: { in: chapters.filter((c) => !prod.chapters.includes(key.get(c.id)!)).map((c) => c.id) } } });
  await db.skill.deleteMany({ where: { code: { notIn: [...skills] }, chapter: { slug: { startsWith: "jeux-" } } } });
  const open = [...new Set(chapters.map((c) => c.academicLevel.code))].filter((l) => !CLOSED.includes(l));
  await publishJeux(db, reviewer, { levels: open });
}, 300_000);
afterAll(() => db?.$disconnect());

it("ajoute et publie les nouveaux jeux des classes ouvertes, sans retirer ni changer un jeu publié, une seule fois", async () => {
  expect(await db.game.count({ where: { chapter: { slug: { startsWith: "jeux-" } } } })).toBe(487);
  expect(await db.game.count({ where: { status: "PUBLISHED" } })).toBe(412);
  const games0 = await db.game.findMany({ select: { id: true, code: true, rules: true, status: true, chapterId: true, createdAt: true } });
  const ch0 = await db.chapter.findMany({ select: { id: true, slug: true, status: true, version: true, academicLevel: { select: { code: true } } } });
  const eq2 = await db.chapter.findFirstOrThrow({ where: { slug: "equations-second-degre" }, select: { status: true, version: true } });

  const r = await loadCouverture(db);
  expect(r).not.toBe("deja-fait");
  if (r === "deja-fait") return;
  expect(r.levels).not.toContain("CAP");

  const { ARCADE_CHAPTERS } = await import("@p2/pedagogy/arcade-content");
  const want = ARCADE_CHAPTERS.flatMap((c) => c.games.map((g) => ({ code: g.code, level: c.level })));
  const now = new Map((await db.game.findMany({ select: { id: true, code: true, rules: true, status: true, chapterId: true, createdAt: true } })).map((g) => [g.code, g]));
  expect(want.filter((w) => !now.has(w.code)).map((w) => w.code)).toEqual([]);
  // aucun jeu d'avant retiré ni changé (même id, mêmes manches, même chapitre, même date)
  expect(games0.filter((g) => JSON.stringify(now.get(g.code)) !== JSON.stringify({ ...g, status: g.status }))).toEqual([]);
  // tous les jeux des classes ouvertes sont publiés, ceux des classes fermées restent en relecture
  expect(want.filter((w) => !CLOSED.includes(w.level) && now.get(w.code)!.status !== "PUBLISHED").map((w) => w.code)).toEqual([]);
  expect(want.filter((w) => CLOSED.includes(w.level) && now.get(w.code)!.status === "PUBLISHED").map((w) => w.code)).toEqual([]);
  expect(r.games).toBe(want.length - 487);

  const after = new Map((await db.chapter.findMany({ select: { id: true, status: true, version: true } })).map((c) => [c.id, c]));
  const bumped = ch0.filter((c) => after.get(c.id)!.version !== c.version);
  expect(bumped.length).toBe(r.chapters);
  expect(bumped.every((c) => c.slug.startsWith("jeux-") && after.get(c.id)!.status === "PUBLISHED" && after.get(c.id)!.version === c.version + 1)).toBe(true);
  expect(ch0.filter((c) => after.get(c.id)!.status !== c.status)).toEqual([]);
  expect(await db.chapter.findFirstOrThrow({ where: { slug: "equations-second-degre" }, select: { status: true, version: true } })).toEqual(eq2);
  expect(r.newChapters).toBeGreaterThan(0);
  expect(await loadCouverture(db)).toBe("deja-fait");
}, 300_000);
