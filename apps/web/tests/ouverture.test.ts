/** Ouverture des classes techniques, BTS et concours, sur une base pareille à la production d'avant. */
import { afterAll, beforeAll, expect, it } from "vitest";
import { publishChapter, recordReview, type PrismaClient } from "@p2/db";
import { ARCADE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { ACCORD, PROGRAMMES_A_OUVRIR, VIA_OUVERTURE, ouvrirClasses } from "../../../packages/db/prisma/ouverture-au-deploiement";
import { OPEN_LEVEL, byProgramme, programmeLabel } from "@/server/classes-ouvertes";
import { createClass } from "@/server/accounts/classes";
import { registerUser, type AuthDeps } from "@/server/auth/service";

const NEW = ["CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "BTS_1", "BTS_2", "CONCOURS_BEPC", "CONCOURS_BAC"];
const closed = { academicLevel: { curriculum: { code: { in: [...PROGRAMMES_A_OUVRIR] } } } };
const old = { intro: "ancienne fiche", blocks: [{ kind: "text", text: "Prix de revient = prix d'achat + frais." }], completion: { correctNeeded: 3 } };
let db: PrismaClient, reviewer: string, approved: string, n = 0;
const deps = () => ({ db, totpKey: "", ipSalt: "x", sessionTtlDays: 1 }) as AuthDeps;
const level = (code: string) => db.academicLevel.findFirstOrThrow({ where: { code }, select: { id: true } });
const student = async (code: string) => registerUser(deps(), { kind: "STUDENT", username: `eleve.${++n}`, displayName: "Awa", password: "motdepasse1", levelId: (await level(code)).id });

beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); reviewer = await makeReviewer(db);
  await seedProgrammes(db); // apporte aussi la matière PCT
  await seedJeux(db); await seedSciences(db);
  await publishJeux(db, reviewer, { levels: [...new Set(ARCADE_CHAPTERS.map((c) => c.level))].filter((l) => !NEW.includes(l)) });
  // comme en production : des fiches d'avant l'enrichissement, et un chapitre déjà approuvé à la main
  await db.lesson.updateMany({ where: { chapter: { ...closed, slug: "jeux-gestion" } }, data: { explanation: old } });
  approved = (await db.chapter.findFirstOrThrow({ where: { slug: "jeux-chi-boss", academicLevel: { code: "CONCOURS_BAC" } }, select: { id: true } })).id;
  await recordReview(db, { chapterId: approved, reviewerUserId: reviewer, decision: "APPROVED" });
  // et deux chapitres publiés depuis l'admin avant le chargement, dont un avec d'anciennes fiches
  await db.lesson.updateMany({ where: { chapter: { slug: "jeux-coniques", academicLevel: { code: "BT" } } }, data: { explanation: old } });
  for (const w of [{ slug: "jeux-coniques", academicLevel: { code: "BT" } }, { slug: "jeux-polynomes", academicLevel: { code: "BT" } }]) {
    const c = await db.chapter.findFirstOrThrow({ where: w, select: { id: true } });
    await recordReview(db, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED" }); await publishChapter(db, c.id);
  }
}, 300_000);
afterAll(() => db?.$disconnect());

it("avant : ces classes ne sont proposées nulle part et refusent une inscription", async () => {
  expect(await db.academicLevel.count({ where: { ...OPEN_LEVEL, code: { in: NEW } } })).toBe(0);
  await expect(student("CAP")).rejects.toThrow("Classe inconnue");
}, 60_000);

it("un chapitre renvoyé en correction, un nombre inattendu : rien n'est écrit", async () => {
  await expect(ouvrirClasses(db, { chapters: 94, games: 478 })).rejects.toThrow("Rien n'est publié");
  await db.chapter.update({ where: { id: approved }, data: { status: "DRAFT" } });
  await expect(ouvrirClasses(db)).rejects.toThrow("renvoyés en correction");
  await db.chapter.update({ where: { id: approved }, data: { status: "IN_REVIEW" } });
  expect(await db.chapter.count({ where: { ...closed, status: "PUBLISHED" } })).toBe(2);
  expect(await db.auditLog.count({ where: { metadata: { path: ["via"], equals: VIA_OUVERTURE } } })).toBe(0);
}, 60_000);

it("publie tout, met les fiches à jour, garde l'avis déjà donné, n'écrit rien ailleurs, une seule fois", async () => {
  const elsewhere = () => Promise.all([
    db.chapter.findMany({ where: { NOT: closed }, orderBy: { id: "asc" } }),
    db.game.findMany({ where: { NOT: { chapter: closed } }, orderBy: { id: "asc" } }),
    db.exercise.findMany({ where: { NOT: { chapter: closed } }, orderBy: { id: "asc" } }),
    db.lesson.findMany({ where: { NOT: { chapter: closed } }, orderBy: { id: "asc" } }),
    db.contentReview.findMany({ where: { NOT: { chapter: closed } }, orderBy: { id: "asc" } }),
    db.curriculum.findMany({ where: { code: { in: ["CM-FR", "CM-EN"] } }, orderBy: { id: "asc" } }),
  ]);
  const games = () => db.game.findMany({ where: { chapter: closed }, select: { id: true, code: true, name: true, rules: true, config: true, createdAt: true }, orderBy: { id: "asc" } });
  const out = await elsewhere(), g0 = await games();
  const r = await ouvrirClasses(db, { chapters: 95, games: 478 });
  if (r === "deja-fait") throw new Error("ouverture sautée");
  expect(r).toMatchObject({ chapters: 94, games: 474, lessonsUpdated: 4, approvalsKept: 1, empty: ["CONCOURS_LICENCE"] });
  expect([...r.levels].sort()).toEqual([...NEW].sort()); expect([...r.curricula].sort()).toEqual([...PROGRAMMES_A_OUVRIR].sort());
  expect(await elsewhere()).toEqual(out); expect(await games()).toEqual(g0);
  for (const m of ["chapter", "game", "exercise", "lesson"] as const) expect(await (db[m] as typeof db.chapter).count({ where: { status: { not: "PUBLISHED" } } })).toBe(0);
  expect(await db.lesson.count({ where: { explanation: { path: ["intro"], equals: "ancienne fiche" } } })).toBe(0);
  expect(await db.contentReview.count({ where: { chapterId: approved } })).toBe(1);
  expect(await db.contentReview.count({ where: { chapter: closed, comment: { contains: ACCORD } } })).toBe(93);
  expect(await db.auditLog.count({ where: { action: "content.publish", metadata: { path: ["via"], equals: VIA_OUVERTURE } } })).toBe(94);
  expect(await db.auditLog.count({ where: { action: "curriculum.publish" } })).toBe(3);
  const [reviews, logs] = [await db.contentReview.count(), await db.auditLog.count()];
  expect(await ouvrirClasses(db, { chapters: 95, games: 478 })).toBe("deja-fait");
  expect([await db.contentReview.count(), await db.auditLog.count()]).toEqual([reviews, logs]);
}, 120_000);

it("après : inscription et création de classe possibles dans les huit classes, pas dans celle qui est vide", async () => {
  for (const code of NEW) expect((await student(code)).userId).toBeTruthy();
  await expect(student("CONCOURS_LICENCE")).rejects.toThrow("Classe inconnue");
  const { userId } = await registerUser(deps(), { kind: "TEACHER", email: "prof@exemple.com", displayName: "Mme Ngo", password: "motdepasse1" });
  const actor = { id: userId, roles: ["TEACHER" as const] } as Parameters<typeof createClass>[1];
  const make = async (code: string) => createClass(db, actor, { name: "Atelier", levelId: (await level(code)).id, schoolYear: "2026-2027" });
  expect((await make("CAP")).id).toBeTruthy();
  await expect(make("CONCOURS_LICENCE")).rejects.toThrow("Classe inconnue");
}, 60_000);

it("chaque programme a son propre titre, l'enseignement général d'abord", async () => {
  const c = (await db.curriculum.findMany({ where: { status: "PUBLISHED" }, select: { code: true, name: true } })).sort(byProgramme);
  expect(c.map((x) => x.code)).toEqual(["CM-FR", "CM-EN", "CM-TECH", "CM-BTS", "CM-CONCOURS"]);
  expect(new Set(c.map(programmeLabel)).size).toBe(5);
});
