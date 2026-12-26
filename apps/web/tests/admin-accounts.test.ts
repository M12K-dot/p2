/**
 * Création et suppression de comptes par l'administration : réservées au rôle
 * ADMIN, sans mot de passe connu de l'administrateur, et sans laisser de
 * données personnelles derrière une suppression.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
import type { PrismaClient } from "@p2/db";
import { authenticate, registerUser, type AuthDeps } from "@/server/auth/service";
import { inspectResetToken, resetPassword } from "@/server/auth/reset";
import { ForbiddenError } from "@/server/authz";
import * as A from "@/server/accounts/admin-users";
import * as classes from "@/server/accounts/classes";
import * as family from "@/server/accounts/family";
import * as schools from "@/server/accounts/schools";
import { freshDb, levelId, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";

type R = "STUDENT" | "PARENT" | "TEACHER" | "SCHOOL_ADMIN" | "ADMIN" | "REVIEWER";
let db: PrismaClient, d: AuthDeps, seconde: string;
const ids: Record<string, string> = {};
const as = (k: string, ...roles: R[]) => ({ id: ids[k]!, roles });
const admin = () => as("admin", "ADMIN");
const tokenOf = (path: string) => path.split("#")[1]!;
const reg = async (k: string, kind: "STUDENT" | "PARENT" | "TEACHER") =>
  (ids[k] = (await registerUser(d, kind === "STUDENT"
    ? { kind, username: k, password: "maths2026a", displayName: `Nom-${k}-fin`, levelId: seconde }
    : { kind, email: `${k}@exemple.cm`, password: "maths2026a", displayName: `Nom-${k}-fin` })).userId);

beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  d = { db, totpKey: randomBytes(32).toString("base64"), ipSalt: "sel-de-test-0123456789", sessionTtlDays: 30 };
  seconde = await levelId(db);
  const adminRole = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
  ids.admin = (await db.user.create({ data: { username: "admin", passwordHash: "x", roles: { create: { roleId: adminRole.id } } } })).id;
  for (const k of ["eleve", "eleve2", "temoin"]) await reg(k, "STUDENT");
  for (const k of ["maman", "papa"]) await reg(k, "PARENT");
  for (const k of ["prof", "prof2"]) await reg(k, "TEACHER");
}, 60_000);
afterAll(() => db?.$disconnect());

describe("réservé aux administrateurs", () => {
  it("chaque opération refuse tous les autres rôles, sans rien changer", async () => {
    const before = [await db.user.findMany({ orderBy: { id: "asc" } }), await db.passwordResetToken.count()];
    for (const actor of [as("eleve", "STUDENT"), as("maman", "PARENT"), as("prof", "TEACHER"), as("prof", "TEACHER", "SCHOOL_ADMIN"), as("prof", "REVIEWER"), as("prof")]) {
      await expect(A.createAccount(db, actor, { role: "ADMIN", displayName: "Intrus", email: "intrus@exemple.cm" })).rejects.toBeInstanceOf(ForbiddenError);
      await expect(A.createPasswordLink(db, actor, ids.temoin!)).rejects.toBeInstanceOf(ForbiddenError);
      await expect(A.createPasswordLink(db, actor, ids.admin!)).rejects.toBeInstanceOf(ForbiddenError);
      await expect(A.deletionPreview(db, actor, ids.temoin!)).rejects.toBeInstanceOf(ForbiddenError);
      await expect(A.deleteAccount(db, actor, ids.temoin!, "temoin")).rejects.toBeInstanceOf(ForbiddenError);
      await expect(A.setStudentClass(db, actor, ids.temoin!, { levelId: await levelId(db, "TROISIEME") })).rejects.toBeInstanceOf(ForbiddenError);
      await expect(A.setHelpContact(db, actor, "x")).rejects.toBeInstanceOf(ForbiddenError);
    }
    expect([await db.user.findMany({ orderBy: { id: "asc" } }), await db.passwordResetToken.count()]).toEqual(before);
  });
});

describe("créer un compte", () => {
  it("tous les rôles ; connexion impossible avant que le titulaire ait choisi son mot de passe par le lien", async () => {
    const school = await schools.createSchool(db, admin(), { name: "Lycée Un", adminEmail: "prof2@exemple.cm" });
    const made: Record<string, string[]> = {};
    for (const [role, extra] of [["STUDENT", { username: "nouvel.eleve", levelId: seconde, trackId: "" }], ["PARENT", {}], ["TEACHER", {}], ["REVIEWER", {}], ["ADMIN", {}], ["SCHOOL_ADMIN", { schoolId: school.id }]] as const) {
      const email = `cree.${role.toLowerCase()}@exemple.cm`;
      const r = await A.createAccount(db, admin(), { role, displayName: `Créé ${role}`, email, ...extra });
      const u = await db.user.findUniqueOrThrow({ where: { id: r.userId }, include: { roles: { include: { role: true } }, student: true, parent: true, teacher: true, schoolMembership: true } });
      made[role] = u.roles.map((x) => x.role.code).sort();
      ids[`cree.${role}`] = u.id;
      expect(Boolean(u.student)).toBe(role === "STUDENT");
      expect(Boolean(u.parent)).toBe(role === "PARENT");
      expect(Boolean(u.teacher)).toBe(role === "TEACHER" || role === "SCHOOL_ADMIN");
      expect(u.schoolMembership).toHaveLength(role === "SCHOOL_ADMIN" ? 2 : 0);
      const ident = u.username ?? u.email!;
      await expect(authenticate(d, { identifier: ident, password: "maths2026a" }, `10.2.0.${Object.keys(made).length}`)).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
      expect(await inspectResetToken(d, tokenOf(r.path), "10.2.1.1")).toEqual({ identifier: ident, first: true });
      await resetPassword(d, { token: tokenOf(r.path), password: "choisi2026", confirm: "choisi2026" }, "10.2.1.1");
      await expect(authenticate(d, { identifier: ident, password: "choisi2026" }, "10.2.1.2")).resolves.toMatchObject({ userId: u.id });
    }
    expect(made).toEqual({ STUDENT: ["STUDENT"], PARENT: ["PARENT"], TEACHER: ["TEACHER"], REVIEWER: ["REVIEWER"], ADMIN: ["ADMIN"], SCHOOL_ADMIN: ["SCHOOL_ADMIN", "TEACHER"] });
    expect(await db.auditLog.count({ where: { action: "user.create", actorUserId: ids.admin! } })).toBe(6);
  });
  it("refuse un identifiant pris, un établissement ou une classe inconnus, sans laisser de compte à moitié créé", async () => {
    const n = await db.user.count();
    const ghost = "8f3c2f0e-5b1a-4c3d-9e7f-1a2b3c4d5e6f";
    await expect(A.createAccount(db, admin(), { role: "PARENT", displayName: "Double", email: "MAMAN@exemple.cm" })).rejects.toMatchObject({ status: 409 });
    await expect(A.createAccount(db, admin(), { role: "SCHOOL_ADMIN", displayName: "Sans école", email: "x1@exemple.cm", schoolId: ghost })).rejects.toMatchObject({ status: 400 });
    await expect(A.createAccount(db, admin(), { role: "STUDENT", displayName: "Sans classe", username: "x2", levelId: ghost })).rejects.toBeTruthy();
    await expect(A.createAccount(db, admin(), { role: "STUDENT", displayName: "Sans classe", username: "x2.long", levelId: ghost })).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(A.createAccount(db, admin(), { role: "ROOT", displayName: "Rôle", email: "x3@exemple.cm" })).rejects.toBeTruthy();
    expect(await db.user.count()).toBe(n);
  });
});

describe("lien de mot de passe depuis la fiche", () => {
  it("un nouveau lien annule le précédent ; refusé pour un compte suspendu", async () => {
    const a = tokenOf((await A.createPasswordLink(db, admin(), ids.temoin!)).path), b = tokenOf((await A.createPasswordLink(db, admin(), ids.temoin!)).path);
    await expect(inspectResetToken(d, a, "10.2.2.1")).rejects.toMatchObject({ code: "RESET_INVALID" });
    expect((await inspectResetToken(d, b, "10.2.2.1")).identifier).toBe("temoin");
    await A.setUserStatus(db, admin(), ids.papa!, "SUSPENDED");
    await expect(A.createPasswordLink(db, admin(), ids.papa!)).rejects.toMatchObject({ status: 409 });
    await A.setUserStatus(db, admin(), ids.papa!, "ACTIVE");
  });
});

describe("changer la classe d'un élève", () => {
  const classOfStudent = (id: string) => db.student.findUniqueOrThrow({ where: { userId: id } });
  it("change de classe et de série, garde tout le reste, et sort des groupes d'une autre classe", async () => {
    await reg("mobile", "STUDENT"); const id = ids.mobile!;
    await db.student.update({ where: { userId: id }, data: { xpTotal: 420, level: 4 } });
    const before = await classOfStudent(id), others = await db.student.findMany({ where: { userId: { not: id } }, orderBy: { userId: "asc" } });
    const c = await classes.createClass(db, as("prof", "TEACHER"), { name: "Groupe du soir", levelId: seconde, schoolYear: "2026-2027" });
    const code = await classes.createClassCode(db, as("prof", "TEACHER"), c.id); await classes.joinClass(db, as("mobile", "STUDENT"), code.code);

    const terminale = await db.academicLevel.findFirstOrThrow({ where: { code: "TERMINALE", curriculum: { code: "CM-FR" } }, include: { tracks: { select: { trackId: true } } } }), serie = terminale.tracks[0]!.trackId;
    await expect(A.setStudentClass(db, admin(), id, { levelId: terminale.id })).rejects.toThrow("série");
    await expect(A.setStudentClass(db, admin(), id, { levelId: seconde, trackId: serie })).rejects.toThrow("Série inconnue");
    await expect(A.setStudentClass(db, admin(), id, { levelId: seconde })).rejects.toThrow("déjà dans cette classe");
    await expect(A.setStudentClass(db, admin(), id, { levelId: randomUUID() })).rejects.toThrow("Classe inconnue");
    await expect(A.setStudentClass(db, admin(), id, { levelId: "x" })).rejects.toThrow();
    expect(await classOfStudent(id)).toEqual(before);

    expect(await A.setStudentClass(db, admin(), id, { levelId: terminale.id, trackId: serie })).toEqual({ left: ["Groupe du soir"] });
    const { updatedAt: _, ...now } = await classOfStudent(id), { updatedAt: __, ...old } = before;
    expect(now).toEqual({ ...old, academicLevelId: terminale.id, trackId: serie });
    expect((await db.classMembership.findFirstOrThrow({ where: { studentId: id } })).status).toBe("REMOVED");
    // vers l'autre sous-système, sans série : l'ancienne série disparaît
    const class6 = await levelId(db, "CLASS_6", "CM-EN");
    expect(await A.setStudentClass(db, admin(), id, { levelId: class6, trackId: "" })).toEqual({ left: [] });
    expect(await classOfStudent(id)).toMatchObject({ academicLevelId: class6, trackId: null, xpTotal: 420 });
    expect(await db.student.findMany({ where: { userId: { not: id } }, orderBy: { userId: "asc" } })).toEqual(others);
    const log = await db.auditLog.findMany({ where: { action: "user.class_change", entityId: id } }); expect(log.map((l) => l.actorUserId)).toEqual([ids.admin, ids.admin]);
    await db.class.delete({ where: { id: c.id } });
  });
  it("un compte d'adulte n'a pas de classe ; un compte inconnu est refusé", async () => {
    await expect(A.setStudentClass(db, admin(), ids.prof!, { levelId: seconde })).rejects.toThrow("Seul un compte élève");
    await expect(A.setStudentClass(db, admin(), randomUUID(), { levelId: seconde })).rejects.toThrow("Compte introuvable");
  });
});

describe("supprimer un compte", () => {
  /** Toutes les colonnes de texte de la base : le nom, l'adresse et l'identifiant ne doivent plus exister nulle part. */
  async function traces(needles: string[]) {
    const c = new pg.Client({ connectionString: TEST_DB }); await c.connect();
    try {
      const { rows } = await c.query("select tablename t from pg_tables where schemaname='public' and tablename <> '_prisma_migrations'");
      const out: string[] = [];
      for (const { t } of rows) for (const x of needles) {
        const r = await c.query(`select count(*)::int n from "${t}" r where r::text ilike $1`, [`%${x}%`]);
        if (r.rows[0].n > 0) out.push(`${t}:${x}`);
      }
      return out;
    } finally { await c.end(); }
  }

  it("exige de recopier l'identifiant ; jamais soi-même ; inconnu → 404", async () => {
    await expect(A.deleteAccount(db, admin(), ids.temoin!, "")).rejects.toMatchObject({ status: 400 });
    await expect(A.deleteAccount(db, admin(), ids.temoin!, "eleve")).rejects.toMatchObject({ status: 400 });
    await expect(A.deleteAccount(db, admin(), ids.admin!, "admin")).rejects.toMatchObject({ status: 409 });
    await expect(A.deleteAccount(db, admin(), "pas-un-id", "x")).rejects.toMatchObject({ status: 404 });
    expect((await db.user.findUniqueOrThrow({ where: { id: ids.temoin! } })).status).toBe("ACTIVE");
  });

  it("élève : son travail et son identité disparaissent, ceux des autres restent", async () => {
    await family.redeemParentCode(db, as("maman", "PARENT"), (await family.createParentCode(db, as("eleve", "STUDENT"))).code);
    for (const k of ["eleve", "temoin"]) await db.xpTransaction.create({ data: { studentId: ids[k]!, amount: 10, reason: "GAME", sourceType: "test", idempotencyKey: `xp-${k}` } });
    await A.createPasswordLink(db, admin(), ids.eleve!);
    await A.deleteAccount(db, admin(), ids.eleve!, " ELEVE ");
    expect(await db.student.count({ where: { userId: ids.eleve! } })).toBe(0);
    expect(await db.xpTransaction.count({ where: { studentId: ids.eleve! } })).toBe(0);
    expect(await db.xpTransaction.count({ where: { studentId: ids.temoin! } })).toBe(1);
    expect(await db.passwordResetToken.count({ where: { userId: ids.eleve! } })).toBe(0);
    expect(await traces(["Nom-eleve-fin"])).toEqual([]);
    const u = await db.user.findUniqueOrThrow({ where: { id: ids.eleve! } });
    expect(u).toMatchObject({ email: null, status: "DELETED", passwordHash: "supprime", lastLoginAt: null });
    await expect(authenticate(d, { identifier: "eleve", password: "maths2026a" }, "10.2.3.1")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    await expect(authenticate(d, { identifier: u.username!, password: "supprime" }, "10.2.3.1")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    await expect(A.deleteAccount(db, admin(), ids.eleve!, u.username!)).rejects.toMatchObject({ status: 404 });
    // L'identifiant redevient libre.
    await expect(registerUser(d, { kind: "STUDENT", username: "eleve", password: "maths2026a", displayName: "Autre", levelId: seconde })).resolves.toBeTruthy();
  });

  it("parent avec abonnement et paiement : la comptabilité et la période payée restent, sans nom ; l'accord parental est retiré", async () => {
    await family.redeemParentCode(db, as("maman", "PARENT"), (await family.createParentCode(db, as("eleve2", "STUDENT"))).code);
    const plan = await db.subscriptionPlan.create({ data: { code: "TEST", name: "Parent", audience: "PARENT", priceAmount: 2000, currency: "XAF", interval: "MONTH", features: {}, quotas: {} } as never });
    const until = new Date(Date.now() + 20 * 86_400_000);
    const sub = await db.subscription.create({ data: { planId: plan.id, ownerUserId: ids.maman!, status: "ACTIVE", currentPeriodEnd: until, planSnapshot: {}, seats: { create: { studentId: ids.eleve2! } } } });
    await db.payment.create({ data: { subscriptionId: sub.id, payerUserId: ids.maman!, provider: "MANUAL", amount: 2000, currency: "XAF", status: "SUCCEEDED", idempotencyKey: "k1" } });
    expect(await A.deletionPreview(db, admin(), ids.maman!)).toMatchObject({ children: 1, payments: 1, subscriptionUntil: until, lastAdmin: false });
    await A.deleteAccount(db, admin(), ids.maman!, "maman@exemple.cm");
    expect(await db.payment.count({ where: { payerUserId: ids.maman! } })).toBe(1);
    expect(await db.subscription.findUniqueOrThrow({ where: { id: sub.id } })).toMatchObject({ status: "ACTIVE", currentPeriodEnd: until });
    expect((await db.student.findUniqueOrThrow({ where: { userId: ids.eleve2! } })).consentStatus).toBe("PENDING");
    expect(await db.parentalConsent.findMany({ where: { studentId: ids.eleve2! }, select: { status: true, parentId: true } })).toEqual([{ status: "REVOKED", parentId: null }]);
    expect(await traces(["Nom-maman-fin", "maman@exemple.cm"])).toEqual([]);
  });

  it("enseignant responsable : classes archivées, codes coupés, élèves gardés, établissement signalé sans responsable", async () => {
    const school = await schools.createSchool(db, admin(), { name: "Lycée Deux", adminEmail: "prof@exemple.cm" });
    const c = await classes.createClass(db, as("prof", "TEACHER"), { name: "2nde A", levelId: seconde, schoolYear: "2026-2027", schoolId: school.id });
    const { code } = await classes.createClassCode(db, as("prof", "TEACHER"), c.id);
    await classes.joinClass(db, as("temoin", "STUDENT"), code);
    expect(await A.deletionPreview(db, admin(), ids.prof!)).toMatchObject({ classes: 1, pupils: 1, orphanSchools: ["Lycée Deux"] });
    await A.deleteAccount(db, admin(), ids.prof!, "prof@exemple.cm");
    expect((await db.class.findUniqueOrThrow({ where: { id: c.id } })).archivedAt).not.toBeNull();
    await expect(classes.joinClass(db, as("eleve2", "STUDENT"), code)).rejects.toMatchObject({ status: 404 });
    expect((await db.user.findUniqueOrThrow({ where: { id: ids.temoin! } })).status).toBe("ACTIVE");
    expect((await classes.studentClasses(db, as("temoin", "STUDENT"))).classes).toEqual([]);
    expect(await db.schoolMembership.count({ where: { userId: ids.prof! } })).toBe(0);
    expect(await traces(["Nom-prof-fin", "prof@exemple.cm"])).toEqual([]);
    // Un enseignant sans classe ne laisse aucune fiche.
    await A.deleteAccount(db, admin(), ids["cree.TEACHER"]!, "cree.teacher@exemple.cm");
    expect(await db.teacher.count({ where: { userId: ids["cree.TEACHER"]! } })).toBe(0);
  });

  it("un autre administrateur se supprime, jamais le dernier ; deux suppressions croisées en laissent un", async () => {
    const other = as("cree.ADMIN", "ADMIN");
    const r = await Promise.allSettled([
      A.deleteAccount(db, admin(), other.id, "cree.admin@exemple.cm"),
      A.deleteAccount(db, other, ids.admin!, "admin"),
    ]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const left = await db.user.findMany({ where: { deletedAt: null, roles: { some: { role: { code: "ADMIN" } } } }, select: { id: true, username: true, email: true } });
    expect(left).toHaveLength(1);
    // Même avec un acteur fabriqué, le dernier administrateur ne part pas.
    await expect(A.deleteAccount(db, as("temoin", "ADMIN"), left[0]!.id, left[0]!.username ?? left[0]!.email!)).rejects.toMatchObject({ status: 409 });
    expect((await A.deletionPreview(db, as("temoin", "ADMIN"), left[0]!.id)).lastAdmin).toBe(true);
    expect((await db.auditLog.findFirstOrThrow({ where: { action: "user.delete", entityId: ids.eleve! } })).metadata).toEqual({ roles: ["STUDENT"] });
  });
});
