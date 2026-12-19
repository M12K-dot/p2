/**
 * Liaison parent ↔ élève, toujours à l'initiative de l'élève : il crée un code
 * à usage unique (7 jours) et le donne à son parent, qui le saisit dans son
 * espace. Aucun compte d'enfant ne peut être rattaché sans ce code.
 *
 * La liaison vaut accord parental : il est enregistré (méthode, version de la
 * politique), et le statut de consentement de l'élève passe à GRANTED.
 * Le parent peut retirer la liaison ; l'élève voit qui est lié à son compte.
 */
import type { PrismaClient } from "@p2/db";
import { assertRole, type Actor } from "@/server/authz";
import { AccountError, consumeCode, issueCode, limitAttempts } from "./codes";

export const CONSENT_POLICY_VERSION = "2026-12";
const MAX_PARENTS = 2;

async function audit(db: PrismaClient, actorId: string, action: string, entityId: string, metadata: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { actorUserId: actorId, action, entityType: "parent_link", entityId, metadata: metadata as never } });
}

/** L'élève crée le code pour son parent (les codes précédents encore valides sont révoqués). */
export async function createParentCode(db: PrismaClient, actor: Actor) {
  assertRole(actor, "STUDENT");
  const active = await db.parentStudentLink.count({ where: { studentId: actor.id, status: "ACTIVE" } });
  if (active >= MAX_PARENTS) throw new AccountError(409, "Deux parents sont déjà liés à ton compte.");
  const r = await issueCode(db, { kind: "PARENT_LINK", createdBy: actor.id, studentId: actor.id, maxUses: 1, days: 7 });
  await audit(db, actor.id, "parent_link.code_created", actor.id);
  return r;
}

/** Le parent saisit le code : liaison active et accord parental enregistré. */
export async function redeemParentCode(db: PrismaClient, actor: Actor, raw: string) {
  assertRole(actor, "PARENT");
  await limitAttempts(db, actor.id);
  return db.$transaction(async (tx) => {
    const inv = await consumeCode(tx, "PARENT_LINK", raw);
    const studentId = inv.studentId;
    if (!studentId) throw new AccountError(404, "Code inconnu ou expiré.");
    if (studentId === actor.id) throw new AccountError(400, "Ce code ne peut pas être utilisé par ce compte.");
    const active = await tx.parentStudentLink.count({ where: { studentId, status: "ACTIVE", parentId: { not: actor.id } } });
    if (active >= MAX_PARENTS) throw new AccountError(409, "Deux parents sont déjà liés à ce compte.");
    const now = new Date();
    const link = await tx.parentStudentLink.upsert({
      where: { parentId_studentId: { parentId: actor.id, studentId } },
      create: { parentId: actor.id, studentId, status: "ACTIVE", linkedAt: now },
      update: { status: "ACTIVE", linkedAt: now, revokedAt: null },
    });
    await tx.parentalConsent.create({
      data: { studentId, parentId: actor.id, status: "GRANTED", method: "code_eleve", policyVersion: CONSENT_POLICY_VERSION, grantedAt: now },
    });
    await tx.student.update({ where: { userId: studentId }, data: { consentStatus: "GRANTED" } });
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: "parent_link.redeemed", entityType: "parent_link", entityId: link.id, metadata: { studentId } } });
    return { studentId };
  });
}

/**
 * Le parent retire la liaison. Si plus aucun parent n'est lié, l'accord
 * parental est retiré : l'élève repasse « en attente d'accord ».
 */
export async function unlinkChild(db: PrismaClient, actor: Actor, studentId: string) {
  assertRole(actor, "PARENT");
  return db.$transaction(async (tx) => {
    const link = await tx.parentStudentLink.findFirst({ where: { parentId: actor.id, studentId, status: "ACTIVE" } });
    // Même réponse que pour un élève inconnu : pas d'énumération des comptes.
    if (!link) throw new AccountError(404, "Enfant introuvable.");
    const now = new Date();
    await tx.parentStudentLink.update({ where: { id: link.id }, data: { status: "REVOKED", revokedAt: now } });
    await tx.parentalConsent.updateMany({ where: { studentId, parentId: actor.id, status: "GRANTED" }, data: { status: "REVOKED", revokedAt: now } });
    const others = await tx.parentStudentLink.count({ where: { studentId, status: "ACTIVE" } });
    if (others === 0) await tx.student.update({ where: { userId: studentId }, data: { consentStatus: "PENDING" } });
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: "parent_link.revoked", entityType: "parent_link", entityId: link.id, metadata: { studentId } } });
  });
}

/** Ce que l'élève voit de sa famille : parents liés et code en cours éventuel. */
export async function familyForStudent(db: PrismaClient, actor: Actor) {
  assertRole(actor, "STUDENT");
  const [links, code] = await Promise.all([
    db.parentStudentLink.findMany({
      where: { studentId: actor.id, status: "ACTIVE" }, orderBy: { linkedAt: "asc" },
      select: { linkedAt: true, parent: { select: { user: { select: { profile: { select: { displayName: true } } } } } } },
    }),
    db.invitation.findFirst({
      where: { kind: "PARENT_LINK", studentId: actor.id, revokedAt: null, expiresAt: { gt: new Date() }, uses: 0 },
      select: { expiresAt: true },
    }),
  ]);
  return {
    parents: links.map((l) => ({ name: l.parent.user.profile?.displayName ?? "Parent", since: l.linkedAt })),
    pendingCodeExpiresAt: code?.expiresAt ?? null,
    canAdd: links.length < MAX_PARENTS,
  };
}
