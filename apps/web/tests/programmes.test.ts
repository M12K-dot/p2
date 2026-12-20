/**
 * Programmes : relecture (approbation = publication), droits par rôle, et
 * lecture par l'élève limitée à sa classe et à sa série.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const { ForbiddenError } = await import("@/server/authz");
const { ContentError } = await import("@/server/content/service");
const svc = await import("@/server/content/programmes");

let db: PrismaClient;
const ids: Record<string, string> = {};
const reviewer = () => ({ id: ids.reviewer!, roles: ["REVIEWER" as const] });
const admin = () => ({ id: ids.admin!, roles: ["ADMIN" as const] });
const syl = (code: string) => db.syllabus.findUniqueOrThrow({ where: { code } });

beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  await seedProgrammes(db);
  ids.reviewer = await makeReviewer(db);
  const adminRole = await db.role.upsert({ where: { code: "ADMIN" }, create: { code: "ADMIN", label: "Admin" }, update: {} });
  ids.admin = (await db.user.create({ data: { username: "admin.prog", passwordHash: "x", roles: { create: { roleId: adminRole.id } } } })).id;
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const premiere = await db.academicLevel.findFirstOrThrow({ where: { code: "PREMIERE", curriculum: { code: "CM-FR" } }, include: { tracks: { include: { track: true } } } });
  const track = (c: string) => premiere.tracks.find((t) => t.track.code === c)!.track.id;
  ids.c = (await registerUser(d, { kind: "STUDENT", username: "prog.premc", password: "maths2026b", displayName: "Carine", levelId: premiere.id, trackId: track("C") })).userId;
  ids.a4 = (await registerUser(d, { kind: "STUDENT", username: "prog.prema4", password: "maths2026c", displayName: "Awa", levelId: premiere.id, trackId: track("A4") })).userId;
  ids.seconde = (await registerUser(d, { kind: "STUDENT", username: "prog.seconde", password: "maths2026a", displayName: "Sali", levelId: await levelId(db) })).userId;
}, 120_000);
afterAll(() => db?.$disconnect());

describe("relecture des programmes", () => {
  it("liste les 156 programmes en relecture au relecteur, et rien à un élève ou un enseignant", async () => {
    expect(await svc.listSyllabi(db, reviewer())).toHaveLength(156);
    await expect(svc.listSyllabi(db, { id: ids.c!, roles: ["STUDENT"] })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(svc.listSyllabi(db, { id: ids.c!, roles: ["TEACHER"] })).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("donne le détail complet au relecteur, 404 pour un identifiant inconnu ou mal formé", async () => {
    const s = await syl("premiere-math");
    const d = await svc.syllabusForReview(db, reviewer(), s.id);
    expect(d.scopeLabels).toEqual([{ level: "Première", tracks: ["C", "D"] }]);
    expect(d.chapters.flatMap((c) => c.items).length).toBeGreaterThan(5);
    expect(d.sources.length).toBeGreaterThan(0);
    await expect(svc.syllabusForReview(db, reviewer(), "pas-un-uuid")).rejects.toMatchObject({ status: 404 });
    await expect(svc.syllabusForReview(db, reviewer(), "00000000-0000-4000-8000-000000000000")).rejects.toMatchObject({ status: 404 });
  });

  it("refuse l'avis d'un administrateur et une demande de modifications sans commentaire", async () => {
    const s = await syl("premiere-math");
    await expect(svc.reviewProgramme(db, admin(), { syllabusId: s.id, decision: "APPROVED" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(svc.reviewProgramme(db, reviewer(), { syllabusId: s.id, decision: "CHANGES_REQUESTED" })).rejects.toMatchObject({ status: 400 });
    expect((await syl("premiere-math")).status).toBe("IN_REVIEW");
  });

  it("publie à l'approbation, trace l'action, et l'élève de la bonne série la lit ; les autres reçoivent 404", async () => {
    const s = await syl("premiere-math");
    await expect(svc.studentSubjectProgramme(ids.c!, "MATH")).rejects.toBeInstanceOf(ContentError);
    await svc.reviewProgramme(db, reviewer(), { syllabusId: s.id, decision: "APPROVED" });
    expect((await syl("premiere-math")).status).toBe("PUBLISHED");
    expect(await db.auditLog.count({ where: { action: "syllabus.approve", entityId: s.id, actorUserId: ids.reviewer! } })).toBe(1);

    const p = await svc.studentSubjectProgramme(ids.c!, "MATH");
    expect(p.chapters.every((c) => c.syllabus.code === "premiere-math")).toBe(true);
    expect((await svc.studentSyllabi(ids.c!)).map((x) => x.code)).toEqual(["MATH"]);
    // Première A4 : le programme vise C et D seulement. Seconde : autre classe.
    await expect(svc.studentSubjectProgramme(ids.a4!, "MATH")).rejects.toMatchObject({ status: 404 });
    await expect(svc.studentSubjectProgramme(ids.seconde!, "MATH")).rejects.toMatchObject({ status: 404 });
    await expect(svc.studentSubjectProgramme(ids.c!, "../MATH")).rejects.toMatchObject({ status: 404 });
    // Une fois publié, il quitte la file du relecteur, qui ne peut plus l'ouvrir.
    expect((await svc.listSyllabi(db, reviewer())).some((r) => r.id === s.id)).toBe(false);
    await expect(svc.syllabusForReview(db, reviewer(), s.id)).rejects.toMatchObject({ status: 404 });
  });

  it("l'élève ne voit que les chapitres qui visent sa classe dans un programme sur plusieurs classes", async () => {
    const s = await syl("bac-pc-physique");
    await svc.reviewProgramme(db, reviewer(), { syllabusId: s.id, decision: "APPROVED" });
    const sec = await svc.studentSubjectProgramme(ids.seconde!, "PHYSICS");
    expect(sec.chapters.map((c) => c.title)).toEqual([expect.stringMatching(/^Seconde/)]);
    const prem = await svc.studentSubjectProgramme(ids.c!, "PHYSICS");
    expect(prem.chapters.map((c) => c.title)).toEqual([expect.stringMatching(/^Première C, D, E/)]);
  });

  it("l'administration remet un programme en relecture ; il disparaît aussitôt pour l'élève", async () => {
    const s = await syl("premiere-math");
    await expect(svc.returnProgrammeToReview(db, reviewer(), s.id)).rejects.toBeInstanceOf(ForbiddenError);
    await svc.returnProgrammeToReview(db, admin(), s.id);
    expect((await syl("premiere-math")).status).toBe("IN_REVIEW");
    await expect(svc.studentSubjectProgramme(ids.c!, "MATH")).rejects.toMatchObject({ status: 404 });
    await expect(svc.returnProgrammeToReview(db, admin(), s.id)).rejects.toMatchObject({ status: 409 });
  });

  it("une demande de modifications renvoie le programme en brouillon avec le commentaire", async () => {
    const s = await syl("seconde-math");
    await svc.reviewProgramme(db, reviewer(), { syllabusId: s.id, decision: "CHANGES_REQUESTED", comment: "Ajouter la statistique." });
    const d = await svc.syllabusForReview(db, admin(), s.id);
    expect(d.status).toBe("DRAFT");
    expect(d.reviews[0]?.comment).toBe("Ajouter la statistique.");
  });
});
