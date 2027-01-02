/**
 * Établissements.
 * - Administration : crée un établissement et en nomme le responsable (un
 *   compte enseignant existant, désigné par son adresse e-mail).
 * - Responsable : crée un code pour rattacher ses enseignants (30 jours,
 *   20 usages), voit enseignants et classes de l'établissement, retire un
 *   enseignant.
 * - Enseignant : saisit le code pour rejoindre l'établissement.
 */
import type { PrismaClient } from "@p2/db";
import { z } from "zod";
import { assertRole, ForbiddenError, type Actor } from "@/server/authz";
import { AccountError, consumeCode, issueCode, limitAttempts } from "./codes";

const Id = z.uuid();

async function audit(db: PrismaClient, actorId: string, action: string, schoolId: string, metadata: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { actorUserId: actorId, action, entityType: "school", entityId: schoolId, schoolId, metadata: metadata as never } });
}

export const SchoolInput = z.object({
  name: z.string().trim().min(3, "Nom trop court").max(120),
  city: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  adminEmail: z.string().trim().toLowerCase().email("Adresse e-mail invalide").max(254),
});

export async function createSchool(db: PrismaClient, actor: Actor, raw: unknown) {
  assertRole(actor, "ADMIN");
  const input = SchoolInput.parse(raw);
  const user = await db.user.findUnique({ where: { email: input.adminEmail }, select: { id: true, status: true, teacher: { select: { userId: true } } } });
  if (!user || user.status !== "ACTIVE" || !user.teacher) {
    throw new AccountError(400, "Aucun compte enseignant actif avec cette adresse : le responsable doit d'abord créer son compte enseignant.");
  }
  const role = await db.role.findUniqueOrThrow({ where: { code: "SCHOOL_ADMIN" } });
  const school = await db.$transaction(async (tx) => {
    const s = await tx.school.create({ data: { name: input.name, city: input.city || null, region: input.region || null } });
    await tx.schoolMembership.createMany({
      data: [{ schoolId: s.id, userId: user.id, role: "SCHOOL_ADMIN" }, { schoolId: s.id, userId: user.id, role: "TEACHER" }],
    });
    await tx.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: role.id } }, create: { userId: user.id, roleId: role.id }, update: {} });
    return s;
  });
  await audit(db, actor.id, "school.create", school.id, { adminUserId: user.id });
  return school;
}

export async function listSchools(db: PrismaClient, actor: Actor) {
  assertRole(actor, "ADMIN");
  return db.school.findMany({
    orderBy: { name: "asc" },
    include: {
      members: { where: { status: "ACTIVE" }, select: { role: true, userId: true, user: { select: { email: true, profile: { select: { displayName: true } } } } } },
      _count: { select: { classes: { where: { archivedAt: null } } } },
    },
  });
}

/** Établissements que l'acteur dirige. */
export async function managedSchools(db: PrismaClient, actor: Actor) {
  assertRole(actor, "SCHOOL_ADMIN");
  return db.school.findMany({
    where: { members: { some: { userId: actor.id, role: "SCHOOL_ADMIN", status: "ACTIVE" } } },
    orderBy: { name: "asc" }, select: { id: true, name: true, city: true },
  });
}

async function assertSchoolAdmin(db: PrismaClient, actor: Actor, schoolId: string) {
  const id = Id.safeParse(schoolId);
  if (!id.success) throw new ForbiddenError();
  if (actor.roles.includes("ADMIN")) return id.data;
  const m = await db.schoolMembership.findFirst({ where: { schoolId: id.data, userId: actor.id, role: "SCHOOL_ADMIN", status: "ACTIVE" }, select: { id: true } });
  if (!m) throw new ForbiddenError();
  return id.data;
}

export async function schoolDetail(db: PrismaClient, actor: Actor, schoolId: string) {
  const id = await assertSchoolAdmin(db, actor, schoolId);
  const [school, teachers, classes, code] = await Promise.all([
    db.school.findUniqueOrThrow({ where: { id } }),
    db.schoolMembership.findMany({
      where: { schoolId: id, role: "TEACHER", status: "ACTIVE" }, orderBy: { createdAt: "asc" },
      select: { userId: true, createdAt: true, user: { select: { email: true, profile: { select: { displayName: true } } } } },
    }),
    db.class.findMany({
      where: { schoolId: id, archivedAt: null }, orderBy: [{ academicLevel: { order: "asc" } }, { name: "asc" }],
      select: {
        id: true, name: true, schoolYear: true, academicLevel: { select: { name: true } }, track: { select: { code: true } },
        teacher: { select: { user: { select: { profile: { select: { displayName: true } } } } } },
        _count: { select: { members: { where: { status: "ACTIVE" } } } },
      },
    }),
    db.invitation.findFirst({ where: { kind: "SCHOOL_TEACHER", schoolId: id, revokedAt: null, expiresAt: { gt: new Date() } }, select: { expiresAt: true, uses: true, maxUses: true } }),
  ]);
  return { school, teachers, classes, code };
}

export async function createTeacherCode(db: PrismaClient, actor: Actor, schoolId: string) {
  const id = await assertSchoolAdmin(db, actor, schoolId);
  const r = await issueCode(db, { kind: "SCHOOL_TEACHER", createdBy: actor.id, schoolId: id, maxUses: 20, days: 30 });
  await audit(db, actor.id, "school.teacher_code_created", id);
  return r;
}

export async function joinSchool(db: PrismaClient, actor: Actor, raw: string) {
  assertRole(actor, "TEACHER");
  await limitAttempts(db, actor.id);
  return db.$transaction(async (tx) => {
    const inv = await consumeCode(tx, "SCHOOL_TEACHER", raw);
    if (!inv.schoolId) throw new AccountError(404, "Code inconnu ou expiré.");
    const existing = await tx.schoolMembership.findUnique({ where: { schoolId_userId_role: { schoolId: inv.schoolId, userId: actor.id, role: "TEACHER" } } });
    if (existing?.status === "ACTIVE") throw new AccountError(409, "Vous faites déjà partie de cet établissement.");
    await tx.schoolMembership.upsert({
      where: { schoolId_userId_role: { schoolId: inv.schoolId, userId: actor.id, role: "TEACHER" } },
      create: { schoolId: inv.schoolId, userId: actor.id, role: "TEACHER" },
      update: { status: "ACTIVE" },
    });
    const s = await tx.school.findUniqueOrThrow({ where: { id: inv.schoolId }, select: { id: true, name: true } });
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: "school.teacher_joined", entityType: "school", entityId: s.id, schoolId: s.id } });
    return s;
  });
}

/** Retire un enseignant : ses classes de l'établissement en sont détachées (elles restent les siennes). */
export async function removeTeacher(db: PrismaClient, actor: Actor, schoolId: string, teacherId: string) {
  const id = await assertSchoolAdmin(db, actor, schoolId);
  const tid = Id.safeParse(teacherId);
  if (!tid.success) throw new AccountError(404, "Enseignant introuvable.");
  if (tid.data === actor.id) throw new AccountError(409, "Vous ne pouvez pas vous retirer vous-même.");
  const r = await db.schoolMembership.updateMany({ where: { schoolId: id, userId: tid.data, role: "TEACHER", status: "ACTIVE" }, data: { status: "REMOVED" } });
  if (r.count === 0) throw new AccountError(404, "Enseignant introuvable.");
  await db.class.updateMany({ where: { schoolId: id, teacherId: tid.data }, data: { schoolId: null } });
  await audit(db, actor.id, "school.teacher_removed", id, { teacherId: tid.data });
}

/** Établissements d'un enseignant (pour rattacher une classe). */
export async function teacherSchools(db: PrismaClient, actor: Actor) {
  return db.school.findMany({
    where: { members: { some: { userId: actor.id, status: "ACTIVE" } } }, orderBy: { name: "asc" }, select: { id: true, name: true },
  });
}
