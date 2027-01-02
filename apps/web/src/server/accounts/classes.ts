/**
 * Classes de l'enseignant : création (classe et série du référentiel), code
 * d'adhésion, liste des élèves et de leur progression, retrait d'un élève,
 * archivage, devoirs (un chapitre publié à faire pour une date).
 *
 * Chaque action vérifie que l'enseignant est bien celui de la classe (403
 * sinon) ; un élève ne rejoint une classe que de sa classe et de sa série.
 */
import type { PrismaClient, Tx } from "@p2/db";
import { z } from "zod";
import { assertRole, assertTeachesClass, type Actor } from "@/server/authz";
import { OPEN_LEVEL } from "@/server/classes-ouvertes";
import { AccountError, consumeCode, issueCode, limitAttempts } from "./codes";

type Db = PrismaClient | Tx;
const Id = z.uuid();

async function audit(db: Db, actorId: string, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { actorUserId: actorId, action, entityType, entityId, metadata: metadata as never } });
}

/** Année scolaire camerounaise en cours : septembre → juin. */
export function currentSchoolYear(now = new Date()): string {
  const y = now.getUTCFullYear();
  return now.getUTCMonth() >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

export const ClassInput = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(60),
  levelId: z.uuid("Classe inconnue"),
  trackId: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.uuid("Série inconnue").optional()),
  schoolId: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.uuid().optional()),
  schoolYear: z.string().regex(/^20\d{2}-20\d{2}$/, "Année scolaire au format 2026-2027"),
});

/** Teacher row attendue pour créer une classe (créée à l'inscription enseignant). */
async function assertTeacher(db: Db, actor: Actor) {
  assertRole(actor, "TEACHER");
  const t = await db.teacher.findUnique({ where: { userId: actor.id }, select: { userId: true } });
  if (!t) throw new AccountError(403, "Profil enseignant introuvable.");
}

export async function createClass(db: PrismaClient, actor: Actor, raw: unknown) {
  await assertTeacher(db, actor);
  const input = ClassInput.parse(raw);
  const level = await db.academicLevel.findFirst({ where: { id: input.levelId, ...OPEN_LEVEL }, select: { id: true, tracks: { select: { trackId: true } } } });
  if (!level) throw new AccountError(400, "Classe inconnue.");
  if (input.trackId && !level.tracks.some((t) => t.trackId === input.trackId)) throw new AccountError(400, "Cette série n'existe pas dans cette classe.");
  if (input.schoolId) {
    const m = await db.schoolMembership.findFirst({ where: { schoolId: input.schoolId, userId: actor.id, status: "ACTIVE" }, select: { id: true } });
    if (!m) throw new AccountError(403, "Vous n'êtes pas membre de cet établissement.");
  }
  const c = await db.class.create({
    data: {
      name: input.name, academicLevelId: level.id, trackId: input.trackId ?? null, schoolId: input.schoolId ?? null,
      schoolYear: input.schoolYear, teacherId: actor.id,
    },
  });
  await audit(db, actor.id, "class.create", "class", c.id);
  return c;
}

export async function teacherClasses(db: PrismaClient, actor: Actor) {
  assertRole(actor, "TEACHER", "SCHOOL_ADMIN");
  return db.class.findMany({
    where: { teacherId: actor.id, archivedAt: null },
    orderBy: [{ schoolYear: "desc" }, { name: "asc" }],
    include: {
      academicLevel: { select: { name: true, curriculum: { select: { subsystem: true } } } },
      track: { select: { code: true } }, school: { select: { name: true } },
      _count: { select: { members: { where: { status: "ACTIVE" } }, assignments: true } },
    },
  });
}

async function classOf(db: Db, actor: Actor, classId: string) {
  const id = Id.safeParse(classId);
  if (!id.success) throw new AccountError(404, "Classe introuvable.");
  await assertTeachesClass(db as PrismaClient, actor, id.data);
  const c = await db.class.findUnique({
    where: { id: id.data },
    include: { academicLevel: { select: { id: true, name: true } }, track: { select: { id: true, code: true } }, school: { select: { name: true } } },
  });
  if (!c) throw new AccountError(404, "Classe introuvable.");
  return c;
}

/** Classe complète pour son enseignant : élèves, progression, devoirs, code en cours. */
export async function classDetail(db: PrismaClient, actor: Actor, classId: string) {
  const c = await classOf(db, actor, classId);
  const [members, assignments, code, chapters] = await Promise.all([
    db.classMembership.findMany({
      where: { classId: c.id, status: "ACTIVE" }, orderBy: { joinedAt: "asc" },
      select: {
        joinedAt: true,
        student: {
          select: {
            userId: true, pseudonym: true, level: true, xpTotal: true, currentStreak: true, lastActivityDate: true,
            user: { select: { profile: { select: { displayName: true } } } },
          },
        },
      },
    }),
    db.assignment.findMany({
      where: { classId: c.id }, orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      include: { students: { select: { status: true } } },
    }),
    db.invitation.findFirst({
      where: { kind: "CLASS_JOIN", classId: c.id, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { expiresAt: true, uses: true, maxUses: true },
    }),
    assignableChapters(db, c),
  ]);
  const progress = await lessonsDone(db, members.map((m) => m.student.userId), c);
  return {
    ...c,
    members: members.map((m) => ({
      id: m.student.userId, name: m.student.user.profile?.displayName ?? m.student.pseudonym, pseudonym: m.student.pseudonym,
      level: m.student.level, xp: m.student.xpTotal, streak: m.student.currentStreak, lastActivity: m.student.lastActivityDate,
      joinedAt: m.joinedAt, lessonsDone: progress.get(m.student.userId) ?? 0,
    })),
    lessonsTotal: progress.get("__total") ?? 0,
    assignments: await Promise.all(assignments.map(async (a) => ({
      id: a.id, title: a.title, instructions: a.instructions, dueAt: a.dueAt, createdAt: a.createdAt,
      ...(await assignmentProgress(db, a.id)),
    }))),
    code,
    chapters,
  };
}

/** Chapitres publiés qu'on peut donner en devoir à cette classe (sa classe, sa série). */
async function assignableChapters(db: Db, c: { academicLevelId: string; trackId: string | null }) {
  return db.chapter.findMany({
    where: {
      status: "PUBLISHED", lessons: { some: { status: "PUBLISHED" } }, academicLevelId: c.academicLevelId,
      OR: [{ tracks: { none: {} } }, ...(c.trackId ? [{ tracks: { some: { trackId: c.trackId } } }] : [])],
    },
    orderBy: [{ subject: { name: "asc" } }, { order: "asc" }],
    select: { id: true, title: true, subject: { select: { name: true } }, _count: { select: { lessons: { where: { status: "PUBLISHED" } } } } },
  });
}

async function lessonsDone(db: Db, studentIds: string[], c: { academicLevelId: string; trackId: string | null }) {
  const chapters = await assignableChapters(db, c);
  const ids = await db.lesson.findMany({ where: { status: "PUBLISHED", chapterId: { in: chapters.map((x) => x.id) } }, select: { id: true } });
  const rows = studentIds.length ? await db.lessonProgress.groupBy({
    by: ["studentId"], where: { studentId: { in: studentIds }, status: "COMPLETED", lessonId: { in: ids.map((i) => i.id) } }, _count: { _all: true },
  }) : [];
  const m = new Map<string, number>(rows.map((r) => [r.studentId, r._count._all]));
  m.set("__total", ids.length);
  return m;
}

export async function createClassCode(db: PrismaClient, actor: Actor, classId: string) {
  const c = await classOf(db, actor, classId);
  if (c.archivedAt) throw new AccountError(409, "Classe archivée.");
  const r = await issueCode(db, { kind: "CLASS_JOIN", createdBy: actor.id, classId: c.id, maxUses: 80, days: 14 });
  await audit(db, actor.id, "class.code_created", "class", c.id);
  return r;
}

export async function revokeClassCode(db: PrismaClient, actor: Actor, classId: string) {
  const c = await classOf(db, actor, classId);
  await db.invitation.updateMany({ where: { kind: "CLASS_JOIN", classId: c.id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit(db, actor.id, "class.code_revoked", "class", c.id);
}

/** L'élève rejoint une classe avec le code de son enseignant. */
export async function joinClass(db: PrismaClient, actor: Actor, raw: string) {
  assertRole(actor, "STUDENT");
  await limitAttempts(db, actor.id);
  return db.$transaction(async (tx) => {
    const st = await tx.student.findUnique({ where: { userId: actor.id }, select: { academicLevelId: true, trackId: true } });
    if (!st) throw new AccountError(403, "Réservé aux élèves.");
    const inv = await consumeCode(tx, "CLASS_JOIN", raw);
    const c = inv.classId ? await tx.class.findUnique({ where: { id: inv.classId } }) : null;
    if (!c || c.archivedAt) throw new AccountError(404, "Code inconnu ou expiré.");
    if (c.academicLevelId !== st.academicLevelId) throw new AccountError(409, "Cette classe n'est pas ta classe : vérifie ta classe dans ton compte ou demande le bon code.");
    if (c.trackId && c.trackId !== st.trackId) throw new AccountError(409, "Cette classe est réservée à une autre série que la tienne.");
    const existing = await tx.classMembership.findUnique({ where: { classId_studentId: { classId: c.id, studentId: actor.id } } });
    if (existing?.status === "ACTIVE") throw new AccountError(409, "Tu fais déjà partie de cette classe.");
    const m = await tx.classMembership.upsert({
      where: { classId_studentId: { classId: c.id, studentId: actor.id } },
      create: { classId: c.id, studentId: actor.id, status: "ACTIVE", joinedAt: new Date() },
      update: { status: "ACTIVE", joinedAt: new Date() },
    });
    // Les devoirs en cours s'appliquent aussi au nouvel élève.
    const open = await tx.assignment.findMany({ where: { classId: c.id }, select: { id: true } });
    if (open.length) await tx.studentAssignment.createMany({ data: open.map((a) => ({ assignmentId: a.id, studentId: actor.id })), skipDuplicates: true });
    await audit(tx, actor.id, "class.join", "class", c.id);
    return { classId: c.id, name: c.name, membershipId: m.id };
  });
}

export async function removeStudent(db: PrismaClient, actor: Actor, classId: string, studentId: string) {
  const c = await classOf(db, actor, classId);
  const sid = Id.safeParse(studentId);
  const r = sid.success
    ? await db.classMembership.updateMany({ where: { classId: c.id, studentId: sid.data, status: "ACTIVE" }, data: { status: "REMOVED" } })
    : { count: 0 };
  if (r.count === 0) throw new AccountError(404, "Élève introuvable dans cette classe.");
  await audit(db, actor.id, "class.remove_student", "class", c.id, { studentId });
}

export async function archiveClass(db: PrismaClient, actor: Actor, classId: string) {
  const c = await classOf(db, actor, classId);
  if (c.archivedAt) throw new AccountError(409, "Classe déjà archivée.");
  await db.$transaction([
    db.class.update({ where: { id: c.id }, data: { archivedAt: new Date() } }),
    db.invitation.updateMany({ where: { classId: c.id, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await audit(db, actor.id, "class.archive", "class", c.id);
}

export async function setLeaderboardVisibility(db: PrismaClient, actor: Actor, classId: string, value: unknown) {
  const c = await classOf(db, actor, classId);
  const v = z.enum(["PRIVATE", "CLASS", "SCHOOL"]).parse(value);
  await db.class.update({ where: { id: c.id }, data: { leaderboardVisibility: v } });
  await audit(db, actor.id, "class.leaderboard_visibility", "class", c.id, { value: v });
}

// ───────────────────────────── Devoirs ─────────────────────────────

const AssignmentInput = z.object({
  chapterId: z.uuid("Chapitre inconnu"),
  title: z.string().trim().max(120).optional(),
  instructions: z.string().trim().max(1000).optional(),
  dueAt: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional()),
});

export async function createAssignment(db: PrismaClient, actor: Actor, classId: string, raw: unknown) {
  const c = await classOf(db, actor, classId);
  if (c.archivedAt) throw new AccountError(409, "Classe archivée.");
  const input = AssignmentInput.parse(raw);
  const chapters = await assignableChapters(db, c);
  const ch = chapters.find((x) => x.id === input.chapterId);
  if (!ch) throw new AccountError(400, "Ce chapitre n'est pas publié pour cette classe.");
  if (input.dueAt && input.dueAt.getTime() < Date.now() - 86_400_000) throw new AccountError(400, "La date limite est déjà passée.");
  const members = await db.classMembership.findMany({ where: { classId: c.id, status: "ACTIVE" }, select: { studentId: true } });
  const a = await db.assignment.create({
    data: {
      classId: c.id, teacherId: actor.id, title: input.title || ch.title, instructions: input.instructions || null,
      content: { kind: "chapter", chapterId: ch.id }, dueAt: input.dueAt ?? null,
      students: { create: members.map((m) => ({ studentId: m.studentId })) },
    },
  });
  await audit(db, actor.id, "assignment.create", "assignment", a.id, { classId: c.id, chapterId: ch.id });
  return a;
}

export async function deleteAssignment(db: PrismaClient, actor: Actor, classId: string, assignmentId: string) {
  const c = await classOf(db, actor, classId);
  const id = Id.safeParse(assignmentId);
  const r = id.success ? await db.assignment.deleteMany({ where: { id: id.data, classId: c.id } }) : { count: 0 };
  if (r.count === 0) throw new AccountError(404, "Devoir introuvable.");
  await audit(db, actor.id, "assignment.delete", "assignment", assignmentId, { classId: c.id });
}

const AssignmentContent = z.object({ kind: z.literal("chapter"), chapterId: z.uuid() });

/**
 * État d'un devoir pour chaque élève, recalculé à partir des leçons terminées
 * (source de vérité) et enregistré : TERMINÉ si toutes les leçons publiées du
 * chapitre sont terminées, EN RETARD après la date limite, EN COURS sinon dès
 * la première leçon terminée.
 */
async function refreshAssignment(db: Db, assignmentId: string, now = new Date()) {
  const a = await db.assignment.findUnique({ where: { id: assignmentId }, include: { students: true } });
  if (!a) return null;
  const content = AssignmentContent.safeParse(a.content);
  if (!content.success) return a;
  const lessons = await db.lesson.findMany({ where: { chapterId: content.data.chapterId, status: "PUBLISHED" }, select: { id: true } });
  const done = await db.lessonProgress.findMany({
    where: { studentId: { in: a.students.map((s) => s.studentId) }, lessonId: { in: lessons.map((l) => l.id) }, status: "COMPLETED" },
    select: { studentId: true, completedAt: true },
  });
  for (const s of a.students) {
    const mine = done.filter((d) => d.studentId === s.studentId);
    const complete = lessons.length > 0 && mine.length >= lessons.length;
    const status = complete ? "COMPLETED" : a.dueAt && a.dueAt < now ? "LATE" : mine.length ? "IN_PROGRESS" : "ASSIGNED";
    const completedAt = complete ? mine.reduce<Date | null>((m, d) => (d.completedAt && (!m || d.completedAt > m) ? d.completedAt : m), null) : null;
    if (s.status !== status || (complete && !s.completedAt)) {
      await db.studentAssignment.update({
        where: { id: s.id },
        data: { status, completedAt, score: lessons.length ? Math.min(1, mine.length / lessons.length) : 0 },
      });
    }
  }
  return a;
}

async function assignmentProgress(db: Db, assignmentId: string) {
  await refreshAssignment(db, assignmentId);
  const rows = await db.studentAssignment.groupBy({ by: ["status"], where: { assignmentId }, _count: { _all: true } });
  const n = (s: string) => rows.find((r) => r.status === s)?._count._all ?? 0;
  return { completed: n("COMPLETED"), late: n("LATE"), inProgress: n("IN_PROGRESS"), assigned: n("ASSIGNED") };
}

/** Classes et devoirs de l'élève (tous ses devoirs, état recalculé). */
export async function studentClasses(db: PrismaClient, actor: Actor) {
  assertRole(actor, "STUDENT");
  const memberships = await db.classMembership.findMany({
    where: { studentId: actor.id, status: "ACTIVE", class: { archivedAt: null } },
    select: { class: { select: { id: true, name: true, schoolYear: true, teacher: { select: { user: { select: { profile: { select: { displayName: true } } } } } } } } },
  });
  const assignments = await db.studentAssignment.findMany({
    where: { studentId: actor.id, assignment: { class: { archivedAt: null, members: { some: { studentId: actor.id, status: "ACTIVE" } } } } },
    select: { assignmentId: true },
  });
  for (const a of assignments) await refreshAssignment(db, a.assignmentId);
  const rows = await db.studentAssignment.findMany({
    where: { studentId: actor.id, assignmentId: { in: assignments.map((a) => a.assignmentId) } },
    orderBy: [{ assignment: { dueAt: "asc" } }],
    select: { status: true, score: true, assignment: { select: { id: true, title: true, instructions: true, dueAt: true, content: true, class: { select: { name: true } } } } },
  });
  const chapterIds = rows.map((r) => AssignmentContent.safeParse(r.assignment.content)).filter((p) => p.success).map((p) => p.data!.chapterId);
  const slugs = new Map((await db.chapter.findMany({ where: { id: { in: chapterIds }, status: "PUBLISHED" }, select: { id: true, slug: true } })).map((c) => [c.id, c.slug]));
  return {
    classes: memberships.map((m) => ({ id: m.class.id, name: m.class.name, year: m.class.schoolYear, teacher: m.class.teacher.user.profile?.displayName ?? null })),
    assignments: rows.map((r) => {
      const c = AssignmentContent.safeParse(r.assignment.content);
      return {
        id: r.assignment.id, title: r.assignment.title, instructions: r.assignment.instructions, dueAt: r.assignment.dueAt,
        className: r.assignment.class.name, status: r.status, score: Number(r.score ?? 0),
        chapterSlug: c.success ? slugs.get(c.data.chapterId) ?? null : null,
      };
    }),
  };
}

/** L'élève appartient-il à cette classe de l'enseignant ? (fiche élève vue par l'enseignant) */
export async function assertStudentInClass(db: PrismaClient, actor: Actor, classId: string, studentId: string) {
  const c = await classOf(db, actor, classId);
  const sid = Id.safeParse(studentId);
  const m = sid.success ? await db.classMembership.findFirst({ where: { classId: c.id, studentId: sid.data, status: "ACTIVE" } }) : null;
  if (!m) throw new AccountError(404, "Élève introuvable dans cette classe.");
  return c;
}
