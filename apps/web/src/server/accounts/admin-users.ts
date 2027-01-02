/**
 * Administration des comptes : créer un compte de n'importe quel rôle, le
 * supprimer, donner un lien pour choisir un mot de passe, suspendre ou
 * réactiver, changer la classe d'un élève, donner ou retirer les rôles « Enseignant » et « Relecteur ».
 * L'administrateur ne connaît jamais le mot de passe d'un autre : le titulaire
 * le choisit par un lien à usage unique. Tout est journalisé.
 */
import type { PrismaClient, RoleCode } from "@p2/db";
import { z } from "zod";
import { assertRole, type Actor } from "@/server/authz";
import { randomToken } from "@/server/auth/crypto";
import { hashPassword } from "@/server/auth/password";
import { HELP_CONTACT_KEY, issueResetToken } from "@/server/auth/reset";
import { classChoice, createStudentRow, usernameSchema } from "@/server/auth/service";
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

// ───────────────────────────── Classe d'un élève ─────────────────────────────

const ClassChange = z.object({
  levelId: z.uuid("Choisissez une classe"),
  trackId: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.uuid("Série inconnue").optional()),
});

/**
 * Change la classe (et la série) d'un élève. Son travail, ses XP et son
 * abonnement restent. Il sort des groupes d'enseignants ouverts pour une autre
 * classe ou une autre série : on ne peut y entrer qu'avec la bonne classe.
 */
export async function setStudentClass(db: PrismaClient, actor: Actor, userId: string, raw: unknown) {
  assertRole(actor, "ADMIN");
  const input = ClassChange.parse(raw);
  const u = await target(db, userId);
  return db.$transaction(async (tx) => {
    const st = await tx.student.findUnique({ where: { userId: u.id }, select: { academicLevelId: true, trackId: true } });
    if (!st) throw new AccountError(409, "Seul un compte élève a une classe.");
    const to = await classChoice(tx, input);
    if (to.academicLevelId === st.academicLevelId && to.trackId === st.trackId) throw new AccountError(409, "L'élève est déjà dans cette classe.");
    await tx.student.update({ where: { userId: u.id }, data: to });
    const groups = await tx.classMembership.findMany({ where: { studentId: u.id, status: "ACTIVE" }, select: { id: true, class: { select: { id: true, name: true, academicLevelId: true, trackId: true, archivedAt: true } } } });
    const left = groups.filter(({ class: c }) => !c.archivedAt && (c.academicLevelId !== to.academicLevelId || (c.trackId !== null && c.trackId !== to.trackId)));
    if (left.length) await tx.classMembership.updateMany({ where: { id: { in: left.map((m) => m.id) } }, data: { status: "REMOVED" } });
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: "user.class_change", entityType: "user", entityId: u.id, metadata: { from: st, to, leftClassIds: left.map((m) => m.class.id) } } });
    return { left: left.map((m) => m.class.name) };
  });
}

// ───────────────────────────── Création ─────────────────────────────

const blank = (v: unknown) => (v === "" || v === null ? undefined : v);
const emailSchema = z.string().trim().toLowerCase().email("Adresse e-mail invalide").max(254);
const nameSchema = z.string().trim().min(2, "Nom trop court").max(80);

export const CreateAccountInput = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("STUDENT"), displayName: z.string().trim().min(2, "Prénom trop court").max(40), username: usernameSchema,
    levelId: z.uuid("Choisissez une classe"), trackId: z.preprocess(blank, z.uuid("Série inconnue").optional()),
    email: z.preprocess(blank, emailSchema.optional()),
  }),
  z.object({ role: z.enum(["PARENT", "TEACHER", "REVIEWER", "ADMIN"]), displayName: nameSchema, email: emailSchema }),
  z.object({ role: z.literal("SCHOOL_ADMIN"), displayName: nameSchema, email: emailSchema, schoolId: z.uuid("Choisissez un établissement") }),
]);

/** Crée un compte sans mot de passe utilisable et rend le lien (7 jours) par lequel le titulaire choisit le sien. */
export async function createAccount(db: PrismaClient, actor: Actor, raw: unknown) {
  assertRole(actor, "ADMIN");
  const input = CreateAccountInput.parse(raw);
  const email = input.email ?? null;
  const username = input.role === "STUDENT" ? input.username : null;
  // Haché d'un secret aléatoire jeté aussitôt : personne ne peut se connecter avant d'avoir choisi son mot de passe.
  const passwordHash = await hashPassword(randomToken(32));

  return db.$transaction(async (tx) => {
    const taken = await tx.user.findFirst({ where: { OR: [...(email ? [{ email }] : []), ...(username ? [{ username }] : [])] }, select: { id: true } });
    if (taken) throw new AccountError(409, "Cet identifiant ou cette adresse est déjà utilisé.");
    // Un responsable d'établissement est aussi enseignant, comme à la création d'un établissement.
    const codes: RoleCode[] = input.role === "SCHOOL_ADMIN" ? ["SCHOOL_ADMIN", "TEACHER"] : [input.role];
    const roles = await tx.role.findMany({ where: { code: { in: codes } }, select: { id: true } });
    const user = await tx.user.create({
      data: {
        email, username, passwordHash,
        profile: { create: { displayName: input.displayName } },
        roles: { create: roles.map((r) => ({ roleId: r.id })) },
      },
      select: { id: true },
    });
    if (input.role === "STUDENT") await createStudentRow(tx, user.id, input);
    if (input.role === "PARENT") await tx.parent.create({ data: { userId: user.id } });
    if (codes.includes("TEACHER")) await tx.teacher.create({ data: { userId: user.id } });
    if (input.role === "SCHOOL_ADMIN") {
      const school = await tx.school.findUnique({ where: { id: input.schoolId }, select: { id: true } });
      if (!school) throw new AccountError(400, "Établissement inconnu.");
      await tx.schoolMembership.createMany({ data: codes.map((role) => ({ schoolId: school.id, userId: user.id, role })) });
    }
    const link = await issueResetToken(tx, { userId: user.id, purpose: "INVITATION", createdBy: actor.id });
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: "user.create", entityType: "user", entityId: user.id, metadata: { role: input.role } } });
    return { userId: user.id, ...link };
  });
}

// ───────────────────────────── Lien de mot de passe ─────────────────────────────

/** Lien à usage unique (24 h) à remettre au titulaire. Ne change rien tant qu'il n'est pas utilisé. */
export async function createPasswordLink(db: PrismaClient, actor: Actor, userId: string) {
  assertRole(actor, "ADMIN");
  const u = await target(db, userId);
  if (u.status === "SUSPENDED") throw new AccountError(409, "Ce compte est suspendu : réactivez-le d'abord.");
  return db.$transaction(async (tx) => {
    const link = await issueResetToken(tx, { userId: u.id, purpose: "ADMIN", createdBy: actor.id });
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: "user.password_link", entityType: "user", entityId: u.id } });
    return link;
  });
}

export async function setHelpContact(db: PrismaClient, actor: Actor, raw: unknown) {
  assertRole(actor, "ADMIN");
  const value = z.string().trim().max(200, "200 caractères maximum").parse(raw ?? "");
  await db.appSetting.upsert({ where: { key: HELP_CONTACT_KEY }, create: { key: HELP_CONTACT_KEY, value }, update: { value } });
  await db.auditLog.create({ data: { actorUserId: actor.id, action: "auth.help_contact", entityType: "app_setting", entityId: HELP_CONTACT_KEY, metadata: { set: value.length > 0 } } });
}

// ───────────────────────────── Suppression ─────────────────────────────

/** Ce que l'administrateur doit retaper pour confirmer une suppression. */
export const confirmationOf = (u: { username: string | null; email: string | null }) => u.username ?? u.email ?? "";

/** Ce que la suppression d'un compte fait disparaître, compté avant de confirmer. */
export async function deletionPreview(db: PrismaClient, actor: Actor, userId: string) {
  assertRole(actor, "ADMIN");
  const u = await target(db, userId);
  const now = new Date();
  const [attempts, games, badges, children, classes, pupils, schools, payments, subscription, gifts, otherAdmins] = await Promise.all([
    db.exerciseAttempt.count({ where: { studentId: u.id } }),
    db.gameSession.count({ where: { studentId: u.id } }),
    db.userBadge.count({ where: { userId: u.id } }),
    db.parentStudentLink.count({ where: { parentId: u.id, status: "ACTIVE" } }),
    db.class.count({ where: { teacherId: u.id, archivedAt: null } }),
    db.classMembership.count({ where: { status: "ACTIVE", class: { teacherId: u.id, archivedAt: null } } }),
    // Établissements qui se retrouveraient sans responsable.
    db.school.findMany({
      where: {
        members: { some: { userId: u.id, role: "SCHOOL_ADMIN", status: "ACTIVE" } },
        NOT: { members: { some: { userId: { not: u.id }, role: "SCHOOL_ADMIN", status: "ACTIVE" } } },
      },
      select: { name: true }, orderBy: { name: "asc" },
    }),
    db.payment.count({ where: { payerUserId: u.id } }),
    db.subscription.findFirst({ where: { ownerUserId: u.id, status: "ACTIVE", currentPeriodEnd: { gt: now } }, orderBy: { currentPeriodEnd: "desc" }, select: { currentPeriodEnd: true } }),
    db.accessGrant.count({ where: { userId: u.id, revokedAt: null, endsAt: { gt: now } } }),
    otherActiveAdmins(db, u.id),
  ]);
  return {
    student: u.codes.includes("STUDENT"), attempts, games, badges, children, classes, pupils,
    orphanSchools: schools.map((s) => s.name), payments, gifts, subscriptionUntil: subscription?.currentPeriodEnd ?? null,
    lastAdmin: u.codes.includes("ADMIN") && otherAdmins === 0,
  };
}

const otherActiveAdmins = (db: Pick<PrismaClient, "user">, userId: string) =>
  db.user.count({ where: { id: { not: userId }, deletedAt: null, status: "ACTIVE", roles: { some: { role: { code: "ADMIN" } } } } });

/**
 * Supprime un compte. Les données personnelles et d'apprentissage sont
 * effacées pour de bon ; il reste une ligne vide et anonyme, sans nom, adresse,
 * identifiant ni mot de passe, à laquelle restent attachés les paiements
 * (comptabilité), les avis de relecture et le journal, qui ne peuvent pas
 * disparaître avec le compte.
 */
export async function deleteAccount(db: PrismaClient, actor: Actor, userId: string, confirmation: unknown) {
  assertRole(actor, "ADMIN");
  const u = await target(db, userId);
  if (u.id === actor.id) throw new AccountError(409, "Vous ne pouvez pas supprimer votre propre compte.");
  if (typeof confirmation !== "string" || confirmation.trim().toLowerCase() !== confirmationOf(u).toLowerCase()) {
    throw new AccountError(400, `Pour confirmer, recopiez exactement : ${confirmationOf(u)}`);
  }
  await db.$transaction(async (tx) => {
    // Une suppression à la fois : deux administrateurs ne peuvent pas se supprimer l'un l'autre en même temps.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('p2:suppression-de-compte'))`;
    if (u.codes.includes("ADMIN") && (await otherActiveAdmins(tx, u.id)) === 0) {
      throw new AccountError(409, "C'est le dernier compte administrateur : il ne peut pas être supprimé.");
    }
    const at = new Date();
    // Marquage d'abord : si un autre administrateur vient de le supprimer, on s'arrête là.
    const marked = await tx.user.updateMany({
      where: { id: u.id, deletedAt: null },
      data: {
        email: null, username: `supprime-${u.id}`, passwordHash: "supprime", status: "DELETED", deletedAt: at,
        emailVerifiedAt: null, lastLoginAt: null, failedLogins: 0, lockedUntil: null,
      },
    });
    if (marked.count !== 1) throw new AccountError(404, "Compte introuvable.");

    // Accès : sessions, liens, double authentification, rôles.
    const own = { where: { userId: u.id } };
    await tx.session.deleteMany(own);
    await tx.passwordResetToken.deleteMany(own);
    await tx.totpRecoveryCode.deleteMany(own);
    await tx.totpFactor.deleteMany(own);
    await tx.passkey.deleteMany(own);
    await tx.userRole.deleteMany(own);
    // Identité et données du compte.
    await tx.userProfile.deleteMany(own);
    await tx.notification.deleteMany(own);
    await tx.userBadge.deleteMany(own);
    await tx.dataRequest.deleteMany(own);
    await tx.usageQuota.deleteMany(own);
    await tx.accessGrant.deleteMany(own);

    // Élève : réponses, parties, XP, progression, famille et classes partent avec sa fiche (cascade).
    await tx.student.deleteMany(own);

    // Parent : même effet que s'il retirait chaque enfant de son espace.
    const links = await tx.parentStudentLink.findMany({ where: { parentId: u.id, status: "ACTIVE" }, select: { studentId: true } });
    await tx.parentalConsent.updateMany({ where: { parentId: u.id, status: "GRANTED" }, data: { status: "REVOKED", revokedAt: at } });
    await tx.parent.deleteMany(own);
    for (const { studentId } of links) {
      const others = await tx.parentStudentLink.count({ where: { studentId, status: "ACTIVE" } });
      if (others === 0) await tx.student.update({ where: { userId: studentId }, data: { consentStatus: "PENDING" } });
    }

    // Enseignant : classes archivées (les élèves gardent leur compte et leur travail), codes coupés.
    await tx.invitation.deleteMany({ where: { OR: [{ createdBy: u.id }, { studentId: u.id }] } });
    await tx.invitation.updateMany({ where: { class: { teacherId: u.id }, revokedAt: null }, data: { revokedAt: at } });
    await tx.class.updateMany({ where: { teacherId: u.id, archivedAt: null }, data: { archivedAt: at } });
    await tx.schoolMembership.deleteMany(own);
    // La fiche enseignant ne part que si aucune classe ni aucun devoir n'en dépend.
    await tx.teacher.deleteMany({ where: { userId: u.id, classes: { none: {} }, assignments: { none: {} } } });
    await tx.teacher.updateMany({ where: { userId: u.id }, data: { subject: null } });

    // Le journal garde qui a supprimé et quel rôle avait le compte, jamais son nom ni son adresse.
    await tx.auditLog.create({ data: { actorUserId: actor.id, action: "user.delete", entityType: "user", entityId: u.id, metadata: { roles: u.codes } } });
  }, { timeout: 30_000 });
}
