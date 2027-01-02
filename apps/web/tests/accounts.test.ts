/**
 * Lot 5 : liaison parent par code, classes et devoirs, établissements,
 * administration des comptes. Chaque test prouve aussi qu'un compte ne
 * peut pas agir sur ce qui ne le concerne pas.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const { ForbiddenError, canViewStudent } = await import("@/server/authz");
const { normalizeCode } = await import("@/server/accounts/codes");
const family = await import("@/server/accounts/family");
const classes = await import("@/server/accounts/classes");
const schools = await import("@/server/accounts/schools");
const progress = await import("@/server/accounts/progress");
const adminUsers = await import("@/server/accounts/admin-users");

let db: PrismaClient;
const ids: Record<string, string> = {};
type R = "STUDENT" | "PARENT" | "TEACHER" | "SCHOOL_ADMIN" | "ADMIN" | "REVIEWER";
const as = (k: string, ...roles: R[]) => ({ id: ids[k]!, roles });

beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  await seedEq2(db, { approveAs: await makeReviewer(db) });
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const seconde = await levelId(db);
  const premiere = await db.academicLevel.findFirstOrThrow({ where: { code: "PREMIERE", curriculum: { code: "CM-FR" } }, include: { tracks: { include: { track: true } } } });
  const trackC = premiere.tracks.find((t) => t.track.code === "C")!.track.id;
  const stu = async (k: string, levelIdv: string, trackId?: string) =>
    (ids[k] = (await registerUser(d, { kind: "STUDENT", username: k, password: "maths2026a", displayName: k, levelId: levelIdv, trackId })).userId);
  const adult = async (k: string, kind: "PARENT" | "TEACHER") =>
    (ids[k] = (await registerUser(d, { kind, email: `${k}@exemple.cm`, password: "maths2026a", displayName: k })).userId);
  await stu("awa", seconde); await stu("bello", seconde); await stu("carine", premiere.id, trackC);
  await adult("maman", "PARENT"); await adult("papa", "PARENT"); await adult("tante", "PARENT");
  await adult("prof", "TEACHER"); await adult("prof2", "TEACHER"); await adult("dirlo", "TEACHER");
  const adminRole = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
  ids.admin = (await db.user.create({ data: { username: "admin.lot5", passwordHash: "x", roles: { create: { roleId: adminRole.id } } } })).id;
}, 180_000);
afterAll(() => db?.$disconnect());

describe("codes", () => {
  it("normalise la saisie et refuse les caractères hors alphabet", () => {
    expect(normalizeCode(" abcd efgh ")).toBe("ABCD-EFGH");
    expect(normalizeCode("ABCD-EFG0")).toBeNull();
    expect(normalizeCode("ABC")).toBeNull();
  });
});

describe("liaison parent ↔ élève", () => {
  let code = "";
  it("seul l'élève crée un code pour son parent", async () => {
    await expect(family.createParentCode(db, as("maman", "PARENT"))).rejects.toBeInstanceOf(ForbiddenError);
    code = (await family.createParentCode(db, as("awa", "STUDENT"))).code;
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(await db.invitation.count({ where: { codeHash: { contains: code } } })).toBe(0); // jamais en clair
  });

  it("le parent saisit le code : liaison active, accord parental enregistré ; le code ne sert qu'une fois", async () => {
    await expect(family.redeemParentCode(db, as("maman", "PARENT"), "ZZZZ-ZZZZ")).rejects.toMatchObject({ status: 404 });
    const r = await family.redeemParentCode(db, as("maman", "PARENT"), code.toLowerCase().replace("-", " "));
    expect(r.studentId).toBe(ids.awa);
    expect((await db.student.findUniqueOrThrow({ where: { userId: ids.awa! } })).consentStatus).toBe("GRANTED");
    expect(await db.parentalConsent.count({ where: { studentId: ids.awa!, parentId: ids.maman!, status: "GRANTED" } })).toBe(1);
    await expect(family.redeemParentCode(db, as("papa", "PARENT"), code)).rejects.toMatchObject({ status: 404 });
    await expect(family.redeemParentCode(db, as("prof", "TEACHER"), code)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("le parent lié voit la progression ; un autre parent reçoit 403", async () => {
    const p = await progress.studentProgress(as("maman", "PARENT"), ids.awa!);
    expect(p?.name).toBe("awa");
    expect(p?.chapters.length).toBeGreaterThan(0);
    // un chapitre de jeux sans leçon n'a rien à montrer ici (« 0 leçon sur 0 »)
    expect(p?.chapters.every((c) => c.lessons > 0)).toBe(true);
    await expect(progress.studentProgress(as("papa", "PARENT"), ids.awa!)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(progress.studentProgress(as("maman", "PARENT"), ids.bello!)).rejects.toBeInstanceOf(ForbiddenError);
    expect((await family.familyForStudent(db, as("awa", "STUDENT"))).parents.map((x) => x.name)).toEqual(["maman"]);
  });

  it("deux parents au plus ; le retrait du dernier parent remet l'accord en attente", async () => {
    await family.redeemParentCode(db, as("papa", "PARENT"), (await family.createParentCode(db, as("awa", "STUDENT"))).code);
    await expect(family.createParentCode(db, as("awa", "STUDENT"))).rejects.toMatchObject({ status: 409 });
    await expect(family.unlinkChild(db, as("tante", "PARENT"), ids.awa!)).rejects.toMatchObject({ status: 404 });
    await family.unlinkChild(db, as("papa", "PARENT"), ids.awa!);
    expect((await db.student.findUniqueOrThrow({ where: { userId: ids.awa! } })).consentStatus).toBe("GRANTED");
    await family.unlinkChild(db, as("maman", "PARENT"), ids.awa!);
    expect((await db.student.findUniqueOrThrow({ where: { userId: ids.awa! } })).consentStatus).toBe("PENDING");
    await expect(progress.studentProgress(as("maman", "PARENT"), ids.awa!)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("bloque les essais de code en série (429 après 10 essais en un quart d'heure)", async () => {
    let last: unknown;
    for (let i = 0; i < 11; i++) last = await family.redeemParentCode(db, as("tante", "PARENT"), "AAAA-AAAA").catch((e) => e);
    expect(last).toMatchObject({ status: 429 });
  });
});

describe("classes et devoirs", () => {
  let classId = "", code = "";
  it("l'enseignant crée une classe de Seconde ; un autre enseignant n'y a pas accès", async () => {
    await expect(classes.createClass(db, as("awa", "STUDENT"), {})).rejects.toBeInstanceOf(ForbiddenError);
    const c = await classes.createClass(db, as("prof", "TEACHER"), { name: "2nde C1", levelId: await levelId(db), schoolYear: "2026-2027" });
    classId = c.id;
    await expect(classes.classDetail(db, as("prof2", "TEACHER"), classId)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(classes.createClassCode(db, as("prof2", "TEACHER"), classId)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(classes.classDetail(db, as("prof", "TEACHER"), "pas-un-id")).rejects.toMatchObject({ status: 404 });
  });

  it("un élève de la classe rejoint avec le code ; un élève d'une autre classe est refusé", async () => {
    code = (await classes.createClassCode(db, as("prof", "TEACHER"), classId)).code;
    await expect(classes.joinClass(db, as("carine", "STUDENT"), code)).rejects.toMatchObject({ status: 409 });
    expect((await classes.joinClass(db, as("bello", "STUDENT"), code)).classId).toBe(classId);
    await expect(classes.joinClass(db, as("bello", "STUDENT"), code)).rejects.toMatchObject({ status: 409 });
    const d = await classes.classDetail(db, as("prof", "TEACHER"), classId);
    expect(d.members.map((m) => m.name)).toEqual(["bello"]);
    expect(d.lessonsTotal).toBeGreaterThan(0);
    expect(await canViewStudent(db, as("prof", "TEACHER"), ids.bello!)).toBe(true);
    expect(await canViewStudent(db, as("prof2", "TEACHER"), ids.bello!)).toBe(false);
  });

  it("un devoir sur un chapitre publié de la classe ; état recalculé depuis les leçons terminées", async () => {
    const d = await classes.classDetail(db, as("prof", "TEACHER"), classId);
    const ch = d.chapters[0]!;
    const other = await db.chapter.create({ data: { title: "x", slug: "autre-classe", order: 9, subjectId: (await db.subject.findFirstOrThrow()).id, academicLevelId: (await levelId(db, "PREMIERE")), status: "DRAFT" } });
    await expect(classes.createAssignment(db, as("prof", "TEACHER"), classId, { chapterId: other.id })).rejects.toMatchObject({ status: 400 });
    await expect(classes.createAssignment(db, as("prof2", "TEACHER"), classId, { chapterId: ch.id })).rejects.toBeInstanceOf(ForbiddenError);
    const a = await classes.createAssignment(db, as("prof", "TEACHER"), classId, { chapterId: ch.id, dueAt: new Date(Date.now() + 7 * 86_400_000).toISOString() });
    expect(a.title).toBe(ch.title);
    let mine = await classes.studentClasses(db, as("bello", "STUDENT"));
    expect(mine.assignments).toMatchObject([{ status: "ASSIGNED", chapterSlug: "equations-second-degre" }]);
    const lessons = await db.lesson.findMany({ where: { chapterId: ch.id, status: "PUBLISHED" } });
    await db.lessonProgress.create({ data: { studentId: ids.bello!, lessonId: lessons[0]!.id, status: "COMPLETED", completedAt: new Date() } });
    mine = await classes.studentClasses(db, as("bello", "STUDENT"));
    expect(mine.assignments[0]!.status).toBe("IN_PROGRESS");
    await db.lessonProgress.createMany({ data: lessons.slice(1).map((l) => ({ studentId: ids.bello!, lessonId: l.id, status: "COMPLETED" as const, completedAt: new Date() })) });
    mine = await classes.studentClasses(db, as("bello", "STUDENT"));
    expect(mine.assignments[0]).toMatchObject({ status: "COMPLETED", score: 1 });
    expect((await classes.classDetail(db, as("prof", "TEACHER"), classId)).assignments[0]).toMatchObject({ completed: 1 });
  });

  it("le retrait d'un élève lui fait perdre la classe et l'accès de l'enseignant", async () => {
    await expect(classes.removeStudent(db, as("prof2", "TEACHER"), classId, ids.bello!)).rejects.toBeInstanceOf(ForbiddenError);
    await classes.removeStudent(db, as("prof", "TEACHER"), classId, ids.bello!);
    expect((await classes.studentClasses(db, as("bello", "STUDENT"))).classes).toEqual([]);
    expect(await canViewStudent(db, as("prof", "TEACHER"), ids.bello!)).toBe(false);
  });
});

describe("établissements", () => {
  let schoolId = "";
  it("l'administration crée un établissement avec un responsable enseignant existant", async () => {
    await expect(schools.createSchool(db, as("prof", "TEACHER"), {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(schools.createSchool(db, as("admin", "ADMIN"), { name: "Lycée de Test", adminEmail: "maman@exemple.cm" })).rejects.toMatchObject({ status: 400 });
    schoolId = (await schools.createSchool(db, as("admin", "ADMIN"), { name: "Lycée de Test", city: "Douala", adminEmail: "dirlo@exemple.cm" })).id;
    const roles = (await db.userRole.findMany({ where: { userId: ids.dirlo! }, include: { role: true } })).map((r) => r.role.code).sort();
    expect(roles).toEqual(["SCHOOL_ADMIN", "TEACHER"]);
  });

  it("le responsable rattache un enseignant par code et voit ses élèves, pas ceux des autres établissements", async () => {
    await expect(schools.createTeacherCode(db, as("prof", "TEACHER", "SCHOOL_ADMIN"), schoolId)).rejects.toBeInstanceOf(ForbiddenError);
    const { code } = await schools.createTeacherCode(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), schoolId);
    await schools.joinSchool(db, as("prof2", "TEACHER"), code);
    const c = await classes.createClass(db, as("prof2", "TEACHER"), { name: "2nde A", levelId: await levelId(db), schoolYear: "2026-2027", schoolId });
    await classes.joinClass(db, as("awa", "STUDENT"), (await classes.createClassCode(db, as("prof2", "TEACHER"), c.id)).code);
    const d = await schools.schoolDetail(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), schoolId);
    expect(d.teachers.map((t) => t.user.profile?.displayName).sort()).toEqual(["dirlo", "prof2"]);
    expect(d.classes.map((x) => x.name)).toEqual(["2nde A"]);
    expect(await canViewStudent(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), ids.awa!)).toBe(true);
    expect(await canViewStudent(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), ids.carine!)).toBe(false);
    // Une classe hors établissement ne se rattache pas à un établissement dont on n'est pas membre.
    await expect(classes.createClass(db, as("prof", "TEACHER"), { name: "Classe X", levelId: await levelId(db), schoolYear: "2026-2027", schoolId })).rejects.toMatchObject({ status: 403 });
  });

  it("le retrait d'un enseignant détache ses classes et coupe la vue du responsable", async () => {
    await schools.removeTeacher(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), schoolId, ids.prof2!);
    expect((await schools.schoolDetail(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), schoolId)).classes).toEqual([]);
    expect(await canViewStudent(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), ids.awa!)).toBe(false);
  });
});

describe("administration des comptes", () => {
  it("suspend un compte (sessions supprimées), jamais un administrateur ni soi-même", async () => {
    await db.session.create({ data: { userId: ids.tante!, tokenHash: "h".repeat(64), expiresAt: new Date(Date.now() + 86_400_000), mfaPassed: true } });
    await expect(adminUsers.setUserStatus(db, as("prof", "TEACHER"), ids.tante!, "SUSPENDED")).rejects.toBeInstanceOf(ForbiddenError);
    await adminUsers.setUserStatus(db, as("admin", "ADMIN"), ids.tante!, "SUSPENDED");
    expect(await db.session.count({ where: { userId: ids.tante! } })).toBe(0);
    await expect(adminUsers.setUserStatus(db, as("admin", "ADMIN"), ids.admin!, "SUSPENDED")).rejects.toMatchObject({ status: 409 });
    await adminUsers.setUserStatus(db, as("admin", "ADMIN"), ids.tante!, "ACTIVE");
  });

  it("donne et retire le rôle relecteur ; jamais à un élève, jamais le rôle administrateur", async () => {
    await adminUsers.setUserRole(db, as("admin", "ADMIN"), ids.prof!, "REVIEWER", true);
    expect(await db.userRole.count({ where: { userId: ids.prof!, role: { code: "REVIEWER" } } })).toBe(1);
    await adminUsers.setUserRole(db, as("admin", "ADMIN"), ids.prof!, "REVIEWER", false);
    expect(await db.userRole.count({ where: { userId: ids.prof!, role: { code: "REVIEWER" } } })).toBe(0);
    await expect(adminUsers.setUserRole(db, as("admin", "ADMIN"), ids.bello!, "TEACHER", true)).rejects.toMatchObject({ status: 409 });
    await expect(adminUsers.setUserRole(db, as("admin", "ADMIN"), ids.prof!, "ADMIN", true)).rejects.toThrow();
    expect(await db.auditLog.count({ where: { action: { in: ["user.role_grant", "user.role_revoke", "user.suspend", "user.reactivate"] } } })).toBe(4);
  });
});
