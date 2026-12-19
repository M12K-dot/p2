/**
 * Contrôles d'autorisation applicatifs (anti-IDOR). Chaque route qui reçoit un
 * identifiant vérifie ici que la ressource appartient à l'utilisateur ou qu'il y
 * est habilité ; sinon 403. La RLS en base reste un second filet indépendant.
 */
import type { PrismaClient, RoleCode } from "@p2/db";

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "Accès refusé") {
    super(message);
  }
}

export type Actor = { id: string; roles: RoleCode[] };

export async function canViewStudent(db: PrismaClient, actor: Actor, studentId: string): Promise<boolean> {
  if (actor.id === studentId) return true;
  if (actor.roles.includes("ADMIN")) return true;
  if (actor.roles.includes("PARENT")) {
    const link = await db.parentStudentLink.findFirst({ where: { parentId: actor.id, studentId, status: "ACTIVE" }, select: { id: true } });
    if (link) return true;
  }
  if (actor.roles.includes("TEACHER")) {
    const m = await db.classMembership.findFirst({
      where: { studentId, status: "ACTIVE", class: { teacherId: actor.id, archivedAt: null } },
      select: { id: true },
    });
    if (m) return true;
  }
  if (actor.roles.includes("SCHOOL_ADMIN")) {
    // Élève inscrit dans une classe active d'un établissement que l'acteur dirige.
    const m = await db.classMembership.findFirst({
      where: {
        studentId, status: "ACTIVE",
        class: { archivedAt: null, school: { members: { some: { userId: actor.id, role: "SCHOOL_ADMIN", status: "ACTIVE" } } } },
      },
      select: { id: true },
    });
    if (m) return true;
  }
  return false;
}

export async function assertCanViewStudent(db: PrismaClient, actor: Actor, studentId: string): Promise<void> {
  if (!(await canViewStudent(db, actor, studentId))) throw new ForbiddenError();
}

export async function assertTeachesClass(db: PrismaClient, actor: Actor, classId: string): Promise<void> {
  if (actor.roles.includes("ADMIN")) return;
  const c = await db.class.findFirst({ where: { id: classId, teacherId: actor.id }, select: { id: true } });
  if (!c) throw new ForbiddenError();
}

export function assertRole(actor: Actor, ...roles: RoleCode[]): void {
  if (!roles.some((r) => actor.roles.includes(r))) throw new ForbiddenError();
}
