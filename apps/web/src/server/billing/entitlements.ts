/**
 * Droits d'accès d'un élève, décidés côté serveur uniquement.
 *
 * - Accès complet : l'élève occupe une place d'un abonnement parent actif, ou
 *   il est inscrit dans une classe active d'un établissement abonné.
 * - Sinon, offre gratuite : un nombre d'« activités » par jour (heure de
 *   Douala), réglable par l'administration. Une activité = une réponse
 *   d'exercice corrigée, ou une partie de jeu lancée. Le diagnostic reste libre.
 */
import type { PrismaClient, Tx } from "@p2/db";

type Db = PrismaClient | Tx;
export const FREE_QUOTA_KEY = "activites";
export const DEFAULT_FREE_DAILY = 20;

export type Access =
  | { premium: true; source: "parent" | "school"; until: Date }
  | { premium: false; limit: number; used: number; remaining: number; resetAt: Date };

/** Jour courant à Douala (UTC+1, sans heure d'été) et minuit suivant. */
export function doualaDay(now = new Date()) {
  const local = new Date(now.getTime() + 3600_000);
  const key = local.toISOString().slice(0, 10);
  const resetAt = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1) - 3600_000);
  return { key, resetAt };
}

export async function freeDailyLimit(db: Db): Promise<number> {
  const s = await db.appSetting.findUnique({ where: { key: "billing.freeDailyActivities" } });
  const n = Number(s?.value);
  return Number.isInteger(n) && n >= 0 && n <= 1000 ? n : DEFAULT_FREE_DAILY;
}

/** Abonnement actif couvrant l'élève, s'il y en a un (le plus long). */
export async function premiumFor(db: Db, studentId: string, now = new Date()) {
  const [seat, school] = await Promise.all([
    db.subscription.findFirst({
      where: { status: "ACTIVE", currentPeriodEnd: { gt: now }, seats: { some: { studentId } }, plan: { audience: "PARENT" } },
      orderBy: { currentPeriodEnd: "desc" }, select: { currentPeriodEnd: true },
    }),
    db.subscription.findFirst({
      where: {
        status: "ACTIVE", currentPeriodEnd: { gt: now }, plan: { audience: "SCHOOL" },
        school: { classes: { some: { archivedAt: null, members: { some: { studentId, status: "ACTIVE" } } } } },
      },
      orderBy: { currentPeriodEnd: "desc" }, select: { currentPeriodEnd: true },
    }),
  ]);
  if (seat && (!school || seat.currentPeriodEnd! >= school.currentPeriodEnd!)) return { source: "parent" as const, until: seat.currentPeriodEnd! };
  if (school) return { source: "school" as const, until: school.currentPeriodEnd! };
  return null;
}

export async function accessFor(db: Db, studentId: string, now = new Date()): Promise<Access> {
  const p = await premiumFor(db, studentId, now);
  if (p) return { premium: true, ...p };
  const { key, resetAt } = doualaDay(now);
  const [limit, row] = await Promise.all([
    freeDailyLimit(db),
    db.usageQuota.findFirst({ where: { userId: studentId, subscriptionId: null, quotaKey: FREE_QUOTA_KEY, periodKey: key }, select: { used: true } }),
  ]);
  const used = row?.used ?? 0;
  return { premium: false, limit, used, remaining: Math.max(0, limit - used), resetAt };
}

export class QuotaExceeded extends Error {
  constructor(public limit: number, public resetAt: Date) {
    super(`Tu as utilisé tes ${limit} activités gratuites d'aujourd'hui. Reviens demain, ou demande à ton parent ou à ton établissement l'accès complet.`);
  }
}

/** Le même message dans la langue du chapitre. */
export const quotaMessage = (e: QuotaExceeded, lang: "fr" | "en"): string =>
  lang === "en" ? `You have used your ${e.limit} free activities for today. Come back tomorrow, or ask your parent or your school for full access.` : e.message;

/**
 * Consomme une activité gratuite (dans la transaction de l'appelant). Atomique :
 * l'incrément n'a lieu que sous la limite, deux requêtes simultanées ne la
 * dépassent jamais. Sans effet pour un élève en accès complet.
 */
export async function consumeActivity(db: Db, studentId: string, now = new Date()): Promise<void> {
  if (await premiumFor(db, studentId, now)) return;
  const limit = await freeDailyLimit(db);
  const { key, resetAt } = doualaDay(now);
  if (limit === 0) throw new QuotaExceeded(limit, resetAt);
  const rows = await db.$queryRaw<{ used: number }[]>`
    INSERT INTO usage_quotas (user_id, quota_key, period_key, limit_value, used, reset_at)
    VALUES (${studentId}::uuid, ${FREE_QUOTA_KEY}, ${key}, ${limit}, 1, ${resetAt})
    ON CONFLICT (user_id, quota_key, period_key) WHERE subscription_id IS NULL
    DO UPDATE SET used = usage_quotas.used + 1, limit_value = EXCLUDED.limit_value, updated_at = now()
    WHERE usage_quotas.used < EXCLUDED.limit_value
    RETURNING used`;
  if (rows.length === 0) throw new QuotaExceeded(limit, resetAt);
}
