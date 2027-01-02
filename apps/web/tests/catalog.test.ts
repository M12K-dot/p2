/**
 * Catalogue de l'élève : il ne voit et n'ouvre que les chapitres publiés de sa
 * classe, communs à toutes les séries ou ouverts à la sienne.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { importChapterPackage, publishChapter, recordReview, submitForReview, type PrismaClient } from "@p2/db";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const svc = await import("@/server/learning/service");

let db: PrismaClient;
const ids: Record<string, string> = {};
const EQ2 = readFileSync(new URL("../../../contenu/cm-fr/seconde/math/equations-second-degre.json", import.meta.url), "utf8");

/**
 * Petit paquet de test pour une autre classe : une compétence, une leçon
 * d'exercices fixes, un diagnostic de 3 questions (tirés du paquet eq2).
 */
function variant(level: string, tracks: string[], slug: string, prefix: string) {
  const p = JSON.parse(EQ2);
  const skill = `${prefix}_BASE`;
  const statics = p.diagnostic.items.slice(0, 3).map((it: Record<string, unknown>, i: number) => ({ ...it, skill }));
  return {
    format: p.format, curriculum: p.curriculum, subject: p.subject, order: 1, level, tracks, slug,
    title: `Test ${level} ${tracks.join("/") || "toutes séries"}`,
    skills: [{ code: skill, name: "Compétence de test", order: 1, prerequisites: [] }],
    lessons: [{ ...p.lessons[0], skill, slug: "l1", exercises: statics.map((x: object, i: number) => ({ ...x, key: `l1.q${i + 1}` })) }],
    diagnostic: { title: "Diagnostic", items: statics.map((x: object, i: number) => ({ ...x, key: `diag.q${i + 1}` })) },
  };
}
async function publishPackage(pkg: unknown, reviewer: string) {
  const r = await importChapterPackage(db, pkg, {});
  await db.$transaction(async (tx) => {
    await submitForReview(tx, r.chapterId);
    await recordReview(tx, { chapterId: r.chapterId, reviewerUserId: reviewer, decision: "APPROVED" });
    await publishChapter(tx, r.chapterId);
  });
  return r.chapterId;
}

beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  const reviewer = await makeReviewer(db);
  await seedEq2(db, { approveAs: reviewer });
  await publishPackage(variant("PREMIERE", ["C"], "eq2-premiere-c", "P1C"), reviewer);
  await publishPackage(variant("PREMIERE", [], "eq2-premiere-tous", "P1T"), reviewer);
  // Brouillon jamais publié : invisible.
  await importChapterPackage(db, variant("PREMIERE", ["D"], "eq2-premiere-d", "P1D"), {});

  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const premiere = await db.academicLevel.findFirstOrThrow({ where: { code: "PREMIERE", curriculum: { code: "CM-FR" } }, include: { tracks: { include: { track: true } } } });
  const track = (c: string) => premiere.tracks.find((t) => t.track.code === c)!.track.id;
  ids.seconde = (await registerUser(d, { kind: "STUDENT", username: "eleve.seconde", password: "maths2026a", displayName: "Sali", levelId: await levelId(db) })).userId;
  ids.c = (await registerUser(d, { kind: "STUDENT", username: "eleve.premc", password: "maths2026b", displayName: "Carine", levelId: premiere.id, trackId: track("C") })).userId;
  ids.d = (await registerUser(d, { kind: "STUDENT", username: "eleve.premd", password: "maths2026c", displayName: "Daniel", levelId: premiere.id, trackId: track("D") })).userId;
  ids.en = (await registerUser(d, { kind: "STUDENT", username: "pupil.form4", password: "maths2026d", displayName: "Emeka", levelId: await levelId(db, "FORM_4", "CM-EN") })).userId;
}, 120_000);
afterAll(() => db?.$disconnect());

const slugs = async (u: string) => (await svc.studentChapters(u)).flatMap((s) => s.chapters.map((c) => c.slug)).sort();

describe("catalogue de l'élève", () => {
  it("chaque élève ne voit que les chapitres publiés de sa classe et de sa série", async () => {
    expect(await slugs(ids.seconde!)).toEqual(["equations-second-degre"]);
    expect(await slugs(ids.c!)).toEqual(["eq2-premiere-c", "eq2-premiere-tous"]);
    expect(await slugs(ids.d!)).toEqual(["eq2-premiere-tous"]);
    expect(await slugs(ids.en!)).toEqual([]);
  });

  it("les chapitres sont groupés par matière, avec le nom anglais disponible", async () => {
    const [math] = await svc.studentChapters(ids.c!);
    expect(math).toMatchObject({ code: "MATH", name: "Mathématiques", nameEn: "Mathematics" });
    expect(math!.chapters[0]).toMatchObject({ completed: 0, lessons: 1 });
  });

  it("un chapitre d'une autre classe ou d'une autre série reste introuvable (404)", async () => {
    await expect(svc.chapterState(ids.c!, "equations-second-degre")).rejects.toMatchObject({ status: 404 });
    await expect(svc.chapterState(ids.seconde!, "eq2-premiere-tous")).rejects.toMatchObject({ status: 404 });
    await expect(svc.chapterState(ids.d!, "eq2-premiere-c")).rejects.toMatchObject({ status: 404 });
    await expect(svc.chapterState(ids.d!, "eq2-premiere-d")).rejects.toMatchObject({ status: 404 });
    await expect(svc.startDiagnostic(ids.d!, "eq2-premiere-c")).rejects.toMatchObject({ status: 404 });
    const ok = await svc.chapterState(ids.c!, "eq2-premiere-c");
    expect(ok.diagnostic?.items).toBe(3);
  });

  it("un slug déjà pris dans la classe par une autre matière est refusé à l'import", async () => {
    const p = { ...variant("PREMIERE", [], "eq2-premiere-tous", "PHY"), subject: "PHYSICS" };
    await expect(importChapterPackage(db, p, {})).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
