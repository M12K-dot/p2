/**
 * Droits d'accès d'un élève, décidés côté serveur uniquement.
 *
 * Ce qu'un élève peut faire = l'offre gratuite + tout ce qu'ouvrent les
 * abonnements en cours qui le couvrent, payés ou offerts :
 * - il occupe une place de l'abonnement payé par un parent ;
 * - il est inscrit dans une classe active d'un établissement abonné ;
 * - un abonnement lui a été offert, à lui, à un parent lié, à un enseignant
 *   dont il suit une classe, ou à son établissement.
 *
 * L'offre gratuite compte des « activités » par jour (heure de Douala). Une
 * activité = une réponse d'exercice corrigée, ou une partie de jeu lancée. Le
 * diagnostic reste libre.
 */
import type { Prisma, PrismaClient, Tx } from "@p2/db";
import { FREE_BENEFITS_KEY, mergeOffers, offerOf, readBenefits, thawOffer, type BenefitKey, type Offer } from "./benefits";

type Db = PrismaClient | Tx;
export const FREE_QUOTA_KEY = "activites";
export const DEFAULT_FREE_DAILY = 20;

export type Source = "parent" | "school" | "gift";
/** `premium` : aucune limite d'activités par jour. Pour un avantage précis, utiliser `hasBenefit`. */
export type Access =
  | { premium: true; source: Source; until: Date }
  | { premium: false; limit: number; used: number; remaining: number; resetAt: Date; subscribed: boolean };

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

type Coverage = Offer & { source: Source; until: Date };

const inActiveClass = (studentId: string) => ({ some: { archivedAt: null, members: { some: { studentId, status: "ACTIVE" as const } } } });

/** Les formules à nombre d'enfants limité ne couvrent que les premiers liés, dans l'ordre des liens. */
async function withinSeats(db: Db, parentId: string, studentId: string, max: number): Promise<boolean> {
  const first = await db.parentStudentLink.findMany({ where: { parentId, status: "ACTIVE" }, orderBy: [{ linkedAt: "asc" }, { id: "asc" }], take: max, select: { studentId: true } });
  if (first.some((l) => l.studentId === studentId)) return true;
  return (await db.class.count({ where: { teacherId: parentId, ...inActiveClass(studentId).some } })) > 0;
}

/** Tous les abonnements en cours qui couvrent l'élève, payés ou offerts. */
async function coveragesOf(db: Db, studentId: string, now: Date): Promise<Coverage[]> {
  const plan = { select: { isPremium: true, features: true, quotas: true, audience: true, maxStudents: true } } satisfies Prisma.SubscriptionPlanDefaultArgs;
  const paid = await db.subscription.findMany({
    where: {
      status: "ACTIVE", currentPeriodEnd: { gt: now },
      OR: [{ ownerUserId: { not: null }, seats: { some: { studentId } } }, { school: { classes: inActiveClass(studentId) } }],
    },
    select: { currentPeriodEnd: true, planSnapshot: true, schoolId: true, plan },
  });
  const grants = await db.accessGrant.findMany({
    where: {
      revokedAt: null, startsAt: { lte: now }, endsAt: { gt: now },
      OR: [
        { userId: studentId },
        { user: { parent: { children: { some: { studentId, status: "ACTIVE" } } } } },
        { user: { teacher: { classes: inActiveClass(studentId) } } },
        { school: { classes: inActiveClass(studentId) } },
      ],
    },
    select: { endsAt: true, userId: true, plan },
  });
  const out: Coverage[] = paid.map((p) => {
    const bought = thawOffer((p.planSnapshot as { offer?: unknown } | null)?.offer), offer = offerOf(p.plan);
    return { ...(bought ? mergeOffers(offer, bought) : offer), source: p.schoolId ? "school" : "parent", until: p.currentPeriodEnd! };
  });
  for (const g of grants) {
    const max = g.plan.maxStudents;
    if (max && g.userId && g.userId !== studentId && !(await withinSeats(db, g.userId, studentId, max))) continue;
    out.push({ ...offerOf(g.plan), source: "gift", until: g.endsAt });
  }
  return out;
}

/** Ce que l'administration laisse ouvert à tous. */
export async function freeOffer(db: Db): Promise<{ benefits: Set<BenefitKey>; daily: number }> {
  const row = await db.appSetting.findUnique({ where: { key: FREE_BENEFITS_KEY } });
  return { benefits: readBenefits(row?.value), daily: await freeDailyLimit(db) };
}

async function rightsOf(db: Db, studentId: string, now: Date) {
  const free = await freeOffer(db), covers = await coveragesOf(db, studentId, now);
  return { covers, offer: covers.reduce<Offer>(mergeOffers, free) };
}

/** Avantages ouverts à cet élève, offre gratuite comprise. */
export async function benefitsOf(db: Db, studentId: string, now = new Date()): Promise<Set<BenefitKey>> {
  return (await rightsOf(db, studentId, now)).offer.benefits;
}

export async function hasBenefit(db: Db, studentId: string, key: BenefitKey, now = new Date()): Promise<boolean> {
  return (await benefitsOf(db, studentId, now)).has(key);
}

/** Abonnement sans limite d'activités couvrant l'élève, s'il y en a un (le plus long). */
const longest = (covers: Coverage[]) => {
  const best = covers.filter((c) => c.daily === null).sort((a, b) => b.until.getTime() - a.until.getTime())[0];
  return best ? { source: best.source, until: best.until } : null;
};
export const premiumFor = async (db: Db, studentId: string, now = new Date()) => longest(await coveragesOf(db, studentId, now));

export async function accessFor(db: Db, studentId: string, now = new Date()): Promise<Access> {
  const { covers, offer } = await rightsOf(db, studentId, now);
  const p = longest(covers);
  if (p) return { premium: true, ...p };
  const limit = offer.daily ?? 0; // sans limite : seulement par un abonnement, traité juste au-dessus
  const { key, resetAt } = doualaDay(now);
  const row = await db.usageQuota.findFirst({ where: { userId: studentId, subscriptionId: null, quotaKey: FREE_QUOTA_KEY, periodKey: key }, select: { used: true } });
  const used = row?.used ?? 0;
  return { premium: false, limit, used, remaining: Math.max(0, limit - used), resetAt, subscribed: covers.length > 0 };
}

export class QuotaExceeded extends Error {
  constructor(public limit: number, public resetAt: Date, public subscribed = false) {
    super(subscribed ? `Tu as utilisé les ${limit} activités d'aujourd'hui de ton abonnement. Reviens demain.`
      : `Tu as utilisé tes ${limit} activités gratuites d'aujourd'hui. Reviens demain, ou demande à ton parent ou à ton établissement l'accès complet.`);
  }
}

/** Le même message dans la langue du chapitre. */
export const quotaMessage = (e: QuotaExceeded, lang: "fr" | "en"): string =>
  lang === "en" ? e.subscribed ? `You have used the ${e.limit} activities your subscription gives you each day. Come back tomorrow.` : `You have used your ${e.limit} free activities for today. Come back tomorrow, or ask your parent or your school for full access.` : e.message;

/**
 * Consomme une activité gratuite (dans la transaction de l'appelant). Atomique :
 * l'incrément n'a lieu que sous la limite, deux requêtes simultanées ne la
 * dépassent jamais. Sans effet pour un élève en accès complet.
 */
export async function consumeActivity(db: Db, studentId: string, now = new Date()): Promise<void> {
  const { covers, offer } = await rightsOf(db, studentId, now);
  const limit = offer.daily, subscribed = covers.length > 0;
  if (limit === null) return;
  const { key, resetAt } = doualaDay(now);
  if (limit === 0) throw new QuotaExceeded(limit, resetAt, subscribed);
  // La ligne du jour d'abord, à zéro. Deux index uniques protègent cette ligne : « ON CONFLICT » sans
  // cible les couvre tous les deux, alors qu'une cible n'en couvre qu'un et laissait l'autre signaler
  // un doublon quand deux premières activités du jour arrivaient au même instant.
  await db.$executeRaw`
    INSERT INTO usage_quotas (user_id, quota_key, period_key, limit_value, used, reset_at)
    VALUES (${studentId}::uuid, ${FREE_QUOTA_KEY}, ${key}, ${limit}, 0, ${resetAt})
    ON CONFLICT DO NOTHING`;
  const rows = await db.$queryRaw<{ used: number }[]>`
    UPDATE usage_quotas SET used = used + 1, limit_value = ${limit}, updated_at = now()
    WHERE user_id = ${studentId}::uuid AND quota_key = ${FREE_QUOTA_KEY} AND period_key = ${key}
      AND subscription_id IS NULL AND used < ${limit}
    RETURNING used`;
  if (rows.length === 0) throw new QuotaExceeded(limit, resetAt, subscribed);
}
