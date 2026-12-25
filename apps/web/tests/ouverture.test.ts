/** Ouverture des classes techniques, BTS et concours, sur une base pareille à la production d'avant. */
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "vitest";
import { publishChapter, recordReview, type PrismaClient } from "@p2/db";
import { ARCADE_CHAPTERS, PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { ACCORD, PROGRAMMES_A_OUVRIR, VIA_OUVERTURE, ouvrirClasses } from "../../../packages/db/prisma/ouverture-au-deploiement";
import { OPEN_LEVEL, byProgramme, programmeLabel } from "@/server/classes-ouvertes";
import { createClass } from "@/server/accounts/classes";
import { registerUser, type AuthDeps } from "@/server/auth/service";
import { matieresLabel } from "@/lib/matieres";
import { GameRules, currentRound, generate, type AnswerSpec, type GameState } from "@p2/pedagogy";
import { sampleAnswer } from "../../../packages/pedagogy/tests/sample-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { openProgrammes } = await import("@/server/accounts/programmes-inscription");
const { programmeTree } = await import("@/server/referentiel");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");

const NEW = ["CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "BTS_1", "BTS_2", "CONCOURS_BEPC", "CONCOURS_BAC"];
/** Tous les jeux de ces classes : 478 le jour de l'ouverture, plus depuis. */
const GAMES = [...ARCADE_CHAPTERS, ...SCIENCE_CHAPTERS].filter((c) => NEW.includes(c.level)).reduce((n, c) => n + c.games.length, 0);
const closed = { academicLevel: { curriculum: { code: { in: [...PROGRAMMES_A_OUVRIR] } } } };
const old = { intro: "ancienne fiche", blocks: [{ kind: "text", text: "Prix de revient = prix d'achat + frais." }], completion: { correctNeeded: 3 } };
let db: PrismaClient, reviewer: string, approved: string, n = 0;
const deps = () => ({ db, totpKey: "", ipSalt: "x", sessionTtlDays: 1 }) as AuthDeps;
const level = (code: string) => db.academicLevel.findFirstOrThrow({ where: { code }, select: { id: true } });
const student = async (code: string) => registerUser(deps(), { kind: "STUDENT", username: `eleve.${++n}`, displayName: "Awa", password: "motdepasse1", levelId: (await level(code)).id });

/** Réponse juste, dans la forme envoyée par le navigateur. */
function right(spec: AnswerSpec): unknown {
  switch (spec.type) {
    case "NUMERIC": case "EXPRESSION": case "COEFFICIENTS": return spec.expected;
    case "ROOT_SET": return spec.expected.length ? spec.expected.join(" ; ") : "∅";
    case "MULTIPLE_CHOICE": return spec.correct;
    case "SHORT_TEXT": return spec.accepted[0];
    case "POINT": return `${spec.x};${spec.y}`;
    case "MULTI_STEP": return Object.fromEntries(spec.parts.map((p) => [p.id, right(p.spec)]));
    default: return sampleAnswer(spec);
  }
}
async function play(userId: string, code: string, difficulty: 1 | 2 | 3) {
  let v = await games.startGame(userId, code, difficulty);
  while (v.status === "IN_PROGRESS") {
    const s = await db.gameSession.findUniqueOrThrow({ where: { id: v.sessionId }, include: { game: true } });
    const r = currentRound(GameRules.parse(s.game.rules), (s.state as { game: GameState }).game)!;
    const o = await games.submitRound(userId, v.sessionId, v.roundIndex, right(generate(r.generator, r.seed, r.difficulty).spec), 0);
    if ("unreadable" in o) throw new Error(`${code} : ${o.unreadable}`);
    v = o.view;
  }
  return v;
}

beforeAll(async () => {
  db = await freshDb();
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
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
  await expect(ouvrirClasses(db, { chapters: 94, games: GAMES })).rejects.toThrow("Rien n'est publié");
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
  const r = await ouvrirClasses(db, { chapters: 95, games: GAMES });
  if (r === "deja-fait") throw new Error("ouverture sautée");
  expect(r).toMatchObject({ chapters: 94, games: GAMES - 4, lessonsUpdated: 4, approvalsKept: 1, empty: ["CONCOURS_LICENCE"] });
  expect([...r.levels].sort()).toEqual([...NEW].sort()); expect([...r.curricula].sort()).toEqual([...PROGRAMMES_A_OUVRIR].sort());
  expect(await elsewhere()).toEqual(out); expect(await games()).toEqual(g0);
  for (const m of ["chapter", "game", "exercise", "lesson"] as const) expect(await (db[m] as typeof db.chapter).count({ where: { status: { not: "PUBLISHED" } } })).toBe(0);
  expect(await db.lesson.count({ where: { explanation: { path: ["intro"], equals: "ancienne fiche" } } })).toBe(0);
  expect(await db.contentReview.count({ where: { chapterId: approved } })).toBe(1);
  expect(await db.contentReview.count({ where: { chapter: closed, comment: { contains: ACCORD } } })).toBe(93);
  expect(await db.auditLog.count({ where: { action: "content.publish", metadata: { path: ["via"], equals: VIA_OUVERTURE } } })).toBe(94);
  expect(await db.auditLog.count({ where: { action: "curriculum.publish" } })).toBe(3);
  const [reviews, logs] = [await db.contentReview.count(), await db.auditLog.count()];
  expect(await ouvrirClasses(db, { chapters: 95, games: GAMES })).toBe("deja-fait");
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

it("matières annoncées à l'inscription : celles qui ont des jeux, rien d'autre", async () => {
  const levels = (await openProgrammes()).flatMap((p) => p.levels), label = (name: string, track?: string) => {
    const l = levels.find((x) => x.name === name)!; return matieresLabel(l.subjects, track && l.tracks.find((t) => t.name.startsWith(track))!.id);
  };
  const name = async (code: string) => (await db.academicLevel.findFirstOrThrow({ where: { code } })).name;
  expect(label(await name("CAP"))).toBe("Matières dans P2 : mathématiques, physique et chimie.");
  expect(label(await name("PREMIERE_TECH"))).toBe("Une seule matière dans P2 : mathématiques.");
  expect(label(await name("BT"))).toBe("Matières dans P2 : mathématiques et chimie (une seule leçon).");
  expect(label(await name("BTS_1"))).toBe("Matières dans P2 : physique et chimie.");
  expect(label(await name("BTS_2"))).toBe("Une seule matière dans P2 : physique.");
  expect(label(await name("CONCOURS_BEPC"))).toBe("Une seule matière dans P2 : mathématiques.");
  expect(label(await name("CONCOURS_BAC"))).toBe("Matières dans P2 : mathématiques, physique et chimie.");
  expect(matieresLabel([])).toBe("Cette classe n'a pas encore de jeux.");
  expect(matieresLabel([{ name: "Mathématiques", lessons: 5, tracks: [] }, { name: "Physique", lessons: 5, tracks: ["c"] }])).toBe("Les matières dépendent de la série.");
  expect(matieresLabel([{ name: "Mathématiques", lessons: 5, tracks: [] }, { name: "Physique", lessons: 5, tracks: ["c"] }], "a")).toBe("Une seule matière dans P2 : mathématiques.");
  expect((await programmeTree()).flatMap((p) => p.levels).map((l) => l.subjects)).toEqual(levels.map((l) => l.subjects));
}, 60_000);

it("les 13 boss de ces classes se débloquent et se battent, à chaque niveau", async () => {
  const beaten = (await Promise.all(NEW.map(async (code) => {
    const { userId } = await student(code), out: string[] = [];
    // toutes les parties d'un élève se suivent ; les classes avancent côte à côte
    for (const c of (await arena(userId)).chapters.filter((x) => x.kind === "lesson")) for (const g of c.games) expect((await play(userId, g.code, 1)).status, g.code).toBe("WON");
    for (const g of (await arena(userId)).bosses.flatMap((c) => c.games)) {
      expect(g.unlocked, `${g.code} : ${g.lockReason}`).toBe(true);
      for (let l = 1; l <= g.maxStars; l++) expect(await play(userId, g.code, l as 1 | 2 | 3), `${g.code} niveau ${l}`).toMatchObject({ status: "WON", boss: { hp: 0 } });
      out.push(g.code);
    }
    return out;
  }))).flat();
  expect(beaten).toHaveLength(13);
}, 600_000);
