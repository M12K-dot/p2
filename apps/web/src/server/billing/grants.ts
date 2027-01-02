/**
 * Abonnements offerts par l'administration, à un compte ou à un établissement.
 *
 * Tenus à part des abonnements payés : ni paiement, ni recette, ni place dans
 * les chiffres commerciaux. Un cadeau ouvre les avantages de sa formule tels
 * qu'ils sont réglés aujourd'hui, jusqu'à sa date de fin ou son retrait. Seul
 * un administrateur donne, change la date ou retire ; tout est journalisé dans
 * le journal du bénéficiaire.
 */
import type { PrismaClient, Tx } from "@p2/db";
import { z } from "zod";
import { assertRole, ForbiddenError, type Actor } from "@/server/authz";
import { BillingError } from "./service";

const Id = z.uuid();
const MAX_YEARS = 5;

/** Une date choisie vaut jusqu'à la dernière seconde de ce jour-là à Douala (UTC+1). */
export function endOfDoualaDay(raw: unknown, now = new Date()): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof raw === "string" ? raw.trim() : "");
  if (!m) throw new BillingError(400, "Choisissez une date de fin.");
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = new Date(Date.UTC(y, mo - 1, d));
  if (day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) throw new BillingError(400, "Cette date n'existe pas.");
  const end = new Date(Date.UTC(y, mo - 1, d, 22, 59, 59));
  if (end <= now) throw new BillingError(400, "La date de fin doit être à venir.");
  if (end.getTime() > Date.UTC(now.getUTCFullYear() + MAX_YEARS, now.getUTCMonth(), now.getUTCDate() + 1)) throw new BillingError(400, `La date de fin doit être à moins de ${MAX_YEARS} ans.`);
  return end;
}

type Target = { value: string; schoolId: string | null; label: string; pupils: number };

/** Qui profiterait d'un abonnement donné depuis cette fiche : le compte lui-même et, pour un responsable, chacun de ses établissements. */
export async function grantTargets(db: PrismaClient, actor: Actor, userId: string): Promise<Target[]> {
  assertRole(actor, "ADMIN");
  const id = Id.safeParse(userId);
  const u = id.success ? await db.user.findUnique({
    where: { id: id.data },
    select: {
      id: true, deletedAt: true, roles: { select: { role: { select: { code: true } } } },
      schoolMembership: { where: { role: "SCHOOL_ADMIN", status: "ACTIVE" }, select: { school: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
    },
  }) : null;
  if (!u || u.deletedAt) throw new BillingError(404, "Compte introuvable.");
  const codes = u.roles.map((r) => r.role.code), out: Target[] = [];
  const pupilsIn = async (where: { teacherId: string } | { schoolId: string }) =>
    (await db.classMembership.findMany({ where: { status: "ACTIVE", class: { archivedAt: null, ...where } }, distinct: ["studentId"], select: { studentId: true } })).length;
  for (const { school } of u.schoolMembership) out.push({ value: school.id, schoolId: school.id, label: `Tous les élèves de ${school.name}`, pupils: await pupilsIn({ schoolId: school.id }) });
  if (codes.includes("STUDENT")) out.push({ value: "compte", schoolId: null, label: "Cet élève", pupils: 1 });
  else if (codes.includes("PARENT")) out.push({ value: "compte", schoolId: null, label: "Les enfants liés à ce parent", pupils: await db.parentStudentLink.count({ where: { parentId: u.id, status: "ACTIVE" } }) });
  if (codes.includes("TEACHER")) {
    const own = out.find((t) => t.schoolId === null), pupils = await pupilsIn({ teacherId: u.id });
    if (own) { own.label = "Ses enfants liés et les élèves de ses classes"; own.pupils += pupils; }
    else out.push({ value: "compte", schoolId: null, label: "Les élèves de ses classes", pupils });
  }
  return out;
}

const journal = (tx: Tx, actor: Actor, action: string, g: { id: string; userId: string | null; schoolId: string | null }, metadata: Record<string, unknown>) =>
  tx.auditLog.create({
    data: { actorUserId: actor.id, action, entityType: g.userId ? "user" : "school", entityId: g.userId ?? g.schoolId, metadata: { grantId: g.id, ...metadata } as never },
  });

/** Un même bénéficiaire n'est traité qu'une fois à la fois : deux clics ne donnent pas deux abonnements. */
const lock = (tx: Tx, beneficiary: string) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`p2:offert:${beneficiary}`}))`;

export async function giveAccess(db: PrismaClient, actor: Actor, raw: { userId: unknown; target: unknown; planId: unknown; until: unknown }, now = new Date()) {
  assertRole(actor, "ADMIN");
  const targets = await grantTargets(db, actor, String(raw.userId ?? ""));
  if (targets.length === 0) throw new BillingError(409, "Ce compte n'a ni élève, ni enfant, ni classe : un abonnement n'y ouvrirait rien.");
  // L'établissement vient de la liste du compte, jamais tel quel du formulaire.
  const t = targets.find((x) => x.value === raw.target);
  if (!t) throw new BillingError(400, "Choisissez qui profite de l'abonnement.");
  const planId = Id.safeParse(raw.planId);
  const plan = planId.success ? await db.subscriptionPlan.findUnique({ where: { id: planId.data }, select: { id: true, code: true } }) : null;
  if (!plan) throw new BillingError(400, "Choisissez une formule.");
  const endsAt = endOfDoualaDay(raw.until, now);
  const who = t.schoolId ? { schoolId: t.schoolId, userId: null } : { userId: Id.parse(raw.userId), schoolId: null };
  return db.$transaction(async (tx) => {
    await lock(tx, who.schoolId ?? who.userId!);
    const same = await tx.accessGrant.findFirst({ where: { ...who, planId: plan.id, revokedAt: null, endsAt: { gt: now } }, select: { id: true } });
    if (same) throw new BillingError(409, "Cette formule est déjà offerte ici : changez plutôt sa date de fin.");
    const g = await tx.accessGrant.create({ data: { ...who, planId: plan.id, startsAt: now, endsAt, grantedByUserId: actor.id } });
    await journal(tx, actor, "access.grant", g, { plan: plan.code, until: endsAt.toISOString() });
    return g;
  });
}

async function liveGrant(tx: Tx, grantId: unknown, now: Date) {
  const id = Id.safeParse(grantId);
  const g = id.success ? await tx.accessGrant.findUnique({ where: { id: id.data } }) : null;
  if (!g) throw new BillingError(404, "Abonnement offert introuvable.");
  await lock(tx, g.schoolId ?? g.userId!);
  const cur = await tx.accessGrant.findUniqueOrThrow({ where: { id: g.id } });
  if (cur.revokedAt || cur.endsAt <= now) throw new BillingError(409, "Cet abonnement offert est déjà terminé : donnez-en un nouveau.");
  return cur;
}

/** Prolonge ou raccourcit : la nouvelle date remplace l'ancienne. */
export async function changeAccessEnd(db: PrismaClient, actor: Actor, grantId: unknown, until: unknown, now = new Date()) {
  assertRole(actor, "ADMIN");
  const endsAt = endOfDoualaDay(until, now);
  return db.$transaction(async (tx) => {
    const g = await liveGrant(tx, grantId, now);
    await journal(tx, actor, "access.change_end", g, { from: g.endsAt.toISOString(), until: endsAt.toISOString() });
    return tx.accessGrant.update({ where: { id: g.id }, data: { endsAt } });
  });
}

export async function revokeAccess(db: PrismaClient, actor: Actor, grantId: unknown, now = new Date()) {
  assertRole(actor, "ADMIN");
  return db.$transaction(async (tx) => {
    const g = await liveGrant(tx, grantId, now);
    await journal(tx, actor, "access.revoke", g, { until: g.endsAt.toISOString() });
    return tx.accessGrant.update({ where: { id: g.id }, data: { revokedAt: now } });
  });
}

const running = (now: Date) => ({ revokedAt: null, endsAt: { gt: now } });

/** Fiche d'un compte : abonnements payés et offerts en cours, et ce qu'on peut lui donner. */
export async function accountAccess(db: PrismaClient, actor: Actor, userId: string, now = new Date()) {
  assertRole(actor, "ADMIN");
  const targets = await grantTargets(db, actor, userId);
  const schoolIds = targets.flatMap((t) => t.schoolId ?? []);
  const [grants, paid, plans] = await Promise.all([
    db.accessGrant.findMany({
      where: { ...running(now), OR: [{ userId }, { schoolId: { in: schoolIds } }] }, orderBy: { endsAt: "asc" },
      select: { id: true, endsAt: true, startsAt: true, schoolId: true, school: { select: { name: true } }, plan: { select: { name: true } } },
    }),
    db.subscription.findMany({
      where: { status: "ACTIVE", currentPeriodEnd: { gt: now }, OR: [{ ownerUserId: userId }, { seats: { some: { studentId: userId } } }, { schoolId: { in: schoolIds } }] },
      orderBy: { currentPeriodEnd: "asc" }, select: { id: true, currentPeriodEnd: true, plan: { select: { name: true } }, school: { select: { name: true } } },
    }),
    db.subscriptionPlan.findMany({ orderBy: [{ isPremium: "desc" }, { audience: "asc" }, { priceAmount: "asc" }], select: { id: true, name: true, isPremium: true } }),
  ]);
  return { targets, grants, paid, plans };
}

/** Tous les abonnements offerts en cours, pour le tableau commercial. */
export async function runningGrants(db: PrismaClient, actor: Actor, now = new Date()) {
  assertRole(actor, "ADMIN");
  const [count, list] = await Promise.all([
    db.accessGrant.count({ where: running(now) }),
    db.accessGrant.findMany({
      where: running(now), orderBy: { endsAt: "asc" }, take: 50,
      select: {
        id: true, endsAt: true, userId: true, plan: { select: { name: true } }, school: { select: { name: true, members: { where: { role: "SCHOOL_ADMIN", status: "ACTIVE" }, take: 1, select: { userId: true } } } },
        user: { select: { username: true, email: true, profile: { select: { displayName: true } } } },
      },
    }),
  ]);
  return {
    count,
    list: list.map((g) => ({
      id: g.id, endsAt: g.endsAt, plan: g.plan.name, accountId: g.userId ?? g.school?.members[0]?.userId ?? null,
      name: g.school?.name ?? g.user?.profile?.displayName ?? g.user?.username ?? g.user?.email ?? "Compte",
    })),
  };
}

/** Ce que voit le bénéficiaire dans son propre espace. L'appelant a déjà vérifié qu'il s'agit de lui ou de son établissement. */
export async function grantsFor(db: PrismaClient, who: { userId: string } | { schoolId: string }, now = new Date()) {
  if (!("userId" in who ? who.userId : who.schoolId)) throw new ForbiddenError();
  return db.accessGrant.findMany({ where: { ...running(now), ...who }, orderBy: { endsAt: "desc" }, select: { id: true, endsAt: true, plan: { select: { name: true } } } });
}
