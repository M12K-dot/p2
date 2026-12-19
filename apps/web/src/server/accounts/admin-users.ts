/**
 * Administration des comptes : suspendre ou réactiver un compte, donner ou
 * retirer les rôles « Enseignant » et « Relecteur ». Le rôle Administrateur
 * ne se donne pas depuis l'interface. Un administrateur ne peut ni se
 * suspendre ni suspendre un autre administrateur. Tout est journalisé.
 */
import type { PrismaClient, RoleCode } from "@p2/db";
import { z } from "zod";
import { assertRole, type Actor } from "@/server/authz";
import { AccountError } from "./codes";

const Id = z.uuid();
const GRANTABLE = ["TEACHER", "REVIEWER"] as const satisfies readonly RoleCode[];

async function target(db: PrismaClient, userId: string) {
  const id = Id.safeParse(userId);
  const u = id.success ? await db.user.findUnique({ where: { id: id.data }, include: { roles: { include: { role: true } } } }) : null;
  if (!u || u.deletedAt) throw new AccountError(404, "Compte introuvable.");
  return { ...u, codes: u.roles.map((r) => r.role.code) };
}

export async function setUserStatus(db: PrismaClient, actor: Actor, userId: string, status: unknown) {
  assertRole(actor, "ADMIN");
  const s = z.enum(["ACTIVE", "SUSPENDED"]).parse(status);
  const u = await target(db, userId);
  if (u.id === actor.id) throw new AccountError(409, "Vous ne pouvez pas modifier votre propre compte ici.");
  if (u.codes.includes("ADMIN")) throw new AccountError(409, "Un compte administrateur ne se suspend pas depuis l'interface.");
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: u.id }, data: { status: s } });
    if (s === "SUSPENDED") await tx.session.deleteMany({ where: { userId: u.id } });
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: s === "SUSPENDED" ? "user.suspend" : "user.reactivate", entityType: "user", entityId: u.id } });
  });
}

export async function setUserRole(db: PrismaClient, actor: Actor, userId: string, roleRaw: unknown, grant: boolean) {
  assertRole(actor, "ADMIN");
  const code = z.enum(GRANTABLE).parse(roleRaw);
  const u = await target(db, userId);
  if (u.codes.includes("STUDENT")) throw new AccountError(409, "Un compte élève ne reçoit pas de rôle d'adulte.");
  const role = await db.role.findUniqueOrThrow({ where: { code } });
  await db.$transaction(async (tx) => {
    if (grant) {
      await tx.userRole.upsert({ where: { userId_roleId: { userId: u.id, roleId: role.id } }, create: { userId: u.id, roleId: role.id }, update: {} });
      if (code === "TEACHER") await tx.teacher.upsert({ where: { userId: u.id }, create: { userId: u.id }, update: {} });
    } else {
      await tx.userRole.deleteMany({ where: { userId: u.id, roleId: role.id } });
    }
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: grant ? "user.role_grant" : "user.role_revoke", entityType: "user", entityId: u.id, metadata: { role: code } } });
  });
}
