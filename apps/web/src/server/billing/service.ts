/**
 * Offres, abonnements et paiements.
 *
 * - Parent : formule mensuelle pour ses enfants liés (places), payée par
 *   Mobile Money (SasPay) ou hors ligne. Établissement : formule annuelle.
 * - Un paiement réussi active ou prolonge l'abonnement, une seule fois
 *   (passage atomique PENDING → SUCCEEDED) : webhook, vérification manuelle
 *   et rapprochement ne créent jamais deux périodes.
 * - On comptabilise le montant renvoyé par le prestataire, pas celui demandé :
 *   un paiement inférieur au prix n'active rien et est signalé.
 * - Aucun prélèvement automatique : un renouvellement est une nouvelle demande,
 *   validée par le payeur sur son téléphone.
 */
import { randomUUID } from "node:crypto";
import { Prisma, type BillingInterval, type PlanAudience, type PrismaClient, type Tx } from "@p2/db";
import { z } from "zod";
import { assertRole, ForbiddenError, type Actor } from "@/server/authz";
import { provider, ProviderError, type MobileNetwork, type ProviderPayment } from "./providers";
import { BENEFITS, FREE_BENEFITS_KEY, freezeOffer, LIVE_BENEFITS, MAX_DAILY, mergeOffers, offerOf, readDaily, thawOffer, type BenefitKey, type Offer } from "./benefits";
import { freeOffer } from "./entitlements";

type Db = PrismaClient | Tx;

export class BillingError extends Error {
  constructor(public status: 400 | 403 | 404 | 409 | 429 | 502 | 503, message: string) {
    super(message);
  }
}

const Id = z.uuid();
const PENDING_TTL_MS = 48 * 3600_000;
const MANUAL_TTL_MS = 30 * 86_400_000;

// ───────────────────────────── Outils ─────────────────────────────

/** Numéro camerounais → E.164 (+2376XXXXXXXX), ou null. */
export function toE164Cameroon(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^00/, "+");
  const local = digits.startsWith("+237") ? digits.slice(4) : digits.startsWith("237") && digits.length === 12 ? digits.slice(3) : digits;
  return /^6\d{8}$/.test(local) ? `+237${local}` : null;
}

/** Fin de période : mois calendaires (le 31 janvier mène au 28 ou 29 février). */
export function addPeriod(start: Date, interval: BillingInterval, count: number): Date {
  const months = interval === "YEAR" ? 12 * count : interval === "MONTH" ? count : 12;
  const end = new Date(start);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(day, last));
  return end;
}

async function rateLimit(db: Db, key: string, limit: number, windowSec: number, now = new Date()) {
  const t = now.getTime();
  const windowStart = new Date(t - (t % (windowSec * 1000)));
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit_buckets (key, window_start, count) VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limit_buckets.count + 1, updated_at = now()
    RETURNING count`;
  if ((rows[0]?.count ?? limit + 1) > limit) throw new BillingError(429, "Trop de demandes. Réessayez un peu plus tard.");
}

async function setting(db: Db, key: string): Promise<unknown> {
  return (await db.appSetting.findUnique({ where: { key } }))?.value ?? null;
}

export async function manualInstructions(db: Db): Promise<string | null> {
  const v = await setting(db, "billing.manualInstructions");
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

async function audit(db: Db, actorId: string | null, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { actorUserId: actorId, action, entityType, entityId, metadata: metadata as never } });
}

// ───────────────────────────── Offres ─────────────────────────────

export async function activePlans(db: Db, audience: PlanAudience) {
  return db.subscriptionPlan.findMany({ where: { audience, isActive: true }, orderBy: { priceAmount: "asc" } });
}

/** Ce qu'une formule apporte de plus que l'offre gratuite, en clair : ce que l'acheteur lit avant de payer. */
export function gainsOf(offer: Offer, free: { benefits: Set<BenefitKey>; daily: number }): string[] {
  const out: string[] = LIVE_BENEFITS.filter((k) => offer.benefits.has(k) && !free.benefits.has(k)).map((k) => BENEFITS[k].label);
  if (offer.daily === null) out.unshift("Exercices et parties sans limite par jour");
  else if (offer.daily > free.daily) out.unshift(`${offer.daily} activités par jour au lieu de ${free.daily}`);
  return out;
}

async function plansOnSale(db: Db, audience: PlanAudience) {
  const [plans, free] = [await activePlans(db, audience), await freeOffer(db)];
  return plans.map((p) => ({ ...p, gains: gainsOf(offerOf(p), free) }));
}

/** Prix après code promotionnel éventuel (le code doit viser cette formule ou toutes). */
export async function quote(db: Db, planId: string, promoCode: string | undefined, now = new Date()) {
  const plan = await db.subscriptionPlan.findUnique({ where: { id: planId } });
  if (!plan || !plan.isActive) throw new BillingError(404, "Formule indisponible.");
  let amount = plan.priceAmount;
  let promotion: { id: string; code: string } | null = null;
  if (promoCode?.trim()) {
    const p = await db.promotion.findUnique({ where: { code: promoCode.trim() } });
    const valid = p && p.isActive && (!p.planId || p.planId === plan.id) && (!p.startsAt || p.startsAt <= now) && (!p.endsAt || p.endsAt > now)
      && (p.maxRedemptions === null || p.redemptions < p.maxRedemptions);
    if (!valid) throw new BillingError(400, "Code promotionnel inconnu ou expiré.");
    amount = p.percentOff ? Math.round(amount * (100 - p.percentOff) / 100) : Math.max(0, amount - (p.amountOff ?? 0));
    promotion = { id: p.id, code: p.code };
  }
  return { plan, amount, promotion };
}

// ───────────────────────────── Commande ─────────────────────────────

const CheckoutInput = z.object({
  planId: z.uuid("Formule inconnue"),
  method: z.enum(["SASPAY", "MANUAL"]),
  phone: z.string().max(30).optional(),
  network: z.enum(["ORANGE_MONEY", "MTN_MOMO"]).optional(),
  consent: z.boolean().optional(),
  promoCode: z.string().max(40).optional(),
  idempotencyKey: z.uuid(),
  studentIds: z.array(z.uuid()).max(10).optional(),
  schoolId: z.uuid().optional(),
});
export type CheckoutInputT = z.input<typeof CheckoutInput>;

export async function startCheckout(db: PrismaClient, actor: Actor, raw: unknown, now = new Date()) {
  const input = CheckoutInput.parse(raw);
  // Double clic ou formulaire renvoyé : même paiement, rien n'est recréé.
  const again = await db.payment.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (again) {
    if (again.payerUserId !== actor.id) throw new ForbiddenError();
    return again;
  }
  await rateLimit(db, `pay:${actor.id}`, 5, 3600, now);
  const { plan, amount, promotion } = await quote(db, input.planId, input.promoCode, now);
  if (amount <= 0) throw new BillingError(400, "Montant nul : contactez l'équipe pour activer cette offre.");

  let owner: { ownerUserId: string | null; schoolId: string | null } = { ownerUserId: null, schoolId: null };
  let seats: string[] = [];
  if (plan.audience === "PARENT") {
    assertRole(actor, "PARENT");
    seats = [...new Set(input.studentIds ?? [])];
    if (seats.length === 0) throw new BillingError(400, "Choisissez au moins un enfant.");
    if (plan.maxStudents && seats.length > plan.maxStudents) throw new BillingError(400, `Cette formule couvre ${plan.maxStudents} enfants au plus.`);
    const linked = await db.parentStudentLink.count({ where: { parentId: actor.id, studentId: { in: seats }, status: "ACTIVE" } });
    if (linked !== seats.length) throw new ForbiddenError();
    owner = { ownerUserId: actor.id, schoolId: null };
  } else if (plan.audience === "SCHOOL") {
    assertRole(actor, "SCHOOL_ADMIN");
    if (!input.schoolId) throw new BillingError(400, "Établissement manquant.");
    const m = await db.schoolMembership.findFirst({ where: { schoolId: input.schoolId, userId: actor.id, role: "SCHOOL_ADMIN", status: "ACTIVE" } });
    if (!m) throw new ForbiddenError();
    owner = { ownerUserId: null, schoolId: input.schoolId };
  } else {
    throw new BillingError(400, "Formule non disponible en ligne.");
  }

  const p = provider(input.method);
  let phone: string | null = null;
  if (input.method === "SASPAY") {
    if (!p.enabled()) throw new BillingError(503, "Le paiement Mobile Money n'est pas encore ouvert.");
    phone = toE164Cameroon(input.phone ?? "");
    if (!phone) throw new BillingError(400, "Numéro camerounais invalide (9 chiffres commençant par 6).");
    if (!input.network) throw new BillingError(400, "Choisissez Orange Money ou MTN Mobile Money.");
    if (input.consent !== true) throw new BillingError(400, "Confirmez que vous validerez le paiement vous-même sur votre téléphone.");
  } else if (!(await manualInstructions(db))) {
    throw new BillingError(503, "Le paiement hors ligne n'est pas proposé pour l'instant.");
  }

  const profile = await db.userProfile.findUnique({ where: { userId: actor.id }, select: { displayName: true } });
  const user = await db.user.findUniqueOrThrow({ where: { id: actor.id }, select: { email: true } });
  const [firstName, ...rest] = (profile?.displayName ?? "Client").trim().split(/\s+/);

  const payment = await db.$transaction(async (tx) => {
    // Un abonnement par payeur (ou établissement) et par formule : renouveler prolonge le même.
    const existing = await tx.subscription.findFirst({
      where: { planId: plan.id, ...(owner.ownerUserId ? { ownerUserId: owner.ownerUserId } : { schoolId: owner.schoolId }), status: { not: "CANCELED" } },
      orderBy: { createdAt: "desc" },
    });
    const snapshot = { code: plan.code, name: plan.name, priceAmount: plan.priceAmount, currency: plan.currency, interval: plan.interval, intervalCount: plan.intervalCount, maxStudents: plan.maxStudents };
    const sub = existing ?? await tx.subscription.create({
      data: { planId: plan.id, ...owner, status: "PENDING_PAYMENT", planSnapshot: snapshot },
    });
    if (plan.audience === "PARENT") {
      await tx.subscriptionSeat.deleteMany({ where: { subscriptionId: sub.id, studentId: { notIn: seats } } });
      await tx.subscriptionSeat.createMany({ data: seats.map((studentId) => ({ subscriptionId: sub.id, studentId })), skipDuplicates: true });
    }
    const pay = await tx.payment.create({
      data: { subscriptionId: sub.id, payerUserId: actor.id, provider: input.method, amount, currency: "XAF", idempotencyKey: input.idempotencyKey },
    });
    await tx.paymentTransaction.create({
      data: {
        paymentId: pay.id, provider: input.method, eventType: "checkout", signatureValid: true,
        // Jamais le numéro en clair : seulement ses 3 derniers chiffres, pour s'y retrouver.
        payload: { planCode: plan.code, amount, offer: freezeOffer(offerOf(plan)), promotion: promotion?.code ?? null, network: input.network ?? null, phoneEnd: phone ? phone.slice(-3) : null },
      },
    });
    return pay;
  });
  await audit(db, actor.id, "payment.checkout", "payment", payment.id, { planCode: plan.code, amount, method: input.method });

  let remote: ProviderPayment;
  try {
    remote = await p.start({
      reference: `P2-${payment.id}`, amount, description: `P2 Maths ${plan.name}`,
      payer: { email: user.email, firstName: firstName ?? "Client", lastName: rest.join(" ") || (firstName ?? "Client") },
      phone: phone ?? undefined, network: input.network as MobileNetwork | undefined,
      returnUrl: process.env.APP_URL ? `${process.env.APP_URL.replace(/\/$/, "")}/paiement/${payment.id}` : undefined,
    });
  } catch (e) {
    const code = e instanceof ProviderError ? e.code : "unknown";
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: code } });
    throw new BillingError(502, "Le prestataire de paiement n'a pas répondu. Aucun débit n'a été demandé ; réessayez dans un instant.");
  }
  // Le paiement reste « en attente » tant que le prestataire ne l'a pas confirmé, même si la création annonce un succès.
  await db.$transaction([
    db.payment.update({
      where: { id: payment.id },
      data: { providerReference: remote.providerReference, status: remote.status === "FAILED" ? "FAILED" : "PENDING", failureReason: remote.status === "FAILED" ? "refused_at_start" : null },
    }),
    db.paymentTransaction.create({
      data: { paymentId: payment.id, provider: input.method, eventType: "start", providerStatus: String(remote.raw.status ?? remote.status), signatureValid: true, payload: sanitize(remote) },
    }),
  ]);
  return db.payment.findUniqueOrThrow({ where: { id: payment.id } });
}

/** Ce qu'on garde de la réponse du prestataire (sans données personnelles). */
function sanitize(r: ProviderPayment): Prisma.InputJsonValue {
  return { id: r.providerReference, status: r.status, needsOtp: r.needsOtp, checkoutUrl: r.checkoutUrl, amountCharged: r.amountCharged, currency: r.currency };
}

// ───────────────────────────── Suivi d'un paiement ─────────────────────────────

async function ownPayment(db: Db, actor: Actor, paymentId: string) {
  const id = Id.safeParse(paymentId);
  const p = id.success ? await db.payment.findUnique({ where: { id: id.data }, include: { subscription: { include: { plan: true, school: { select: { name: true } } } } } }) : null;
  if (!p) throw new BillingError(404, "Paiement introuvable.");
  if (p.payerUserId !== actor.id && !actor.roles.includes("ADMIN")) throw new ForbiddenError();
  return p;
}

export async function paymentView(db: PrismaClient, actor: Actor, paymentId: string) {
  const p = await ownPayment(db, actor, paymentId);
  const last = await db.paymentTransaction.findFirst({ where: { paymentId: p.id, eventType: { in: ["start", "verify", "otp"] } }, orderBy: { createdAt: "desc" } });
  const payload = (last?.payload ?? {}) as { needsOtp?: boolean; checkoutUrl?: string | null };
  return {
    id: p.id, status: p.status, amount: p.amount, currency: p.currency, provider: p.provider, createdAt: p.createdAt, confirmedAt: p.confirmedAt,
    reference: `P2-${p.id}`, planName: p.subscription.plan.name, schoolName: p.subscription.school?.name ?? null,
    subscription: { status: p.subscription.status, until: p.subscription.currentPeriodEnd },
    needsOtp: p.status === "PENDING" && payload.needsOtp === true,
    checkoutUrl: p.status === "PENDING" && typeof payload.checkoutUrl === "string" && payload.checkoutUrl.startsWith("https://") ? payload.checkoutUrl : null,
    instructions: p.provider === "MANUAL" && p.status === "PENDING" ? await manualInstructions(db) : null,
  };
}

export async function confirmOtp(db: PrismaClient, actor: Actor, paymentId: string, otpRaw: string) {
  const p = await ownPayment(db, actor, paymentId);
  const otp = z.string().regex(/^\d{4,8}$/, "Code à 4 à 8 chiffres").parse(otpRaw.trim());
  await rateLimit(db, `otp:${p.id}`, 5, 900);
  if (p.status !== "PENDING" || !p.providerReference) throw new BillingError(409, "Ce paiement n'attend pas de code.");
  const prov = provider(p.provider as "SASPAY" | "MANUAL");
  if (!prov.confirmOtp) throw new BillingError(409, "Ce paiement n'attend pas de code.");
  try {
    const r = await prov.confirmOtp(p.providerReference, otp);
    await db.paymentTransaction.create({ data: { paymentId: p.id, provider: p.provider, eventType: "otp", providerStatus: r.status, signatureValid: true, payload: sanitize(r) } });
  } catch {
    throw new BillingError(400, "Code refusé par l'opérateur.");
  }
  return refreshPayment(db, p.id);
}

/** Vérifie le statut chez le prestataire et applique le résultat (idempotent). */
export async function refreshPayment(db: PrismaClient, paymentId: string, now = new Date()) {
  const p = await db.payment.findUniqueOrThrow({ where: { id: paymentId } });
  if (p.status !== "PENDING" || !p.providerReference) return p;
  const prov = provider(p.provider as "SASPAY" | "MANUAL");
  if (!prov.verify) return p; // hors ligne : seule l'administration valide
  const r = await prov.verify(p.providerReference);
  await db.paymentTransaction.create({ data: { paymentId: p.id, provider: p.provider, eventType: "verify", providerStatus: r.status, signatureValid: true, payload: sanitize(r) } });
  if (r.providerReference !== p.providerReference || (r.currency && r.currency !== "XAF")) {
    await audit(db, null, "payment.mismatch", "payment", p.id, { remote: r.providerReference, currency: r.currency });
    return p;
  }
  return applyResult(db, p.id, r.status, r.amountCharged, now);
}

/**
 * Applique un résultat. Seul le premier passage PENDING → SUCCEEDED active
 * l'abonnement ; un montant reçu inférieur au prix n'active rien.
 */
async function applyResult(db: PrismaClient, paymentId: string, status: "PENDING" | "SUCCEEDED" | "FAILED", amountCharged: number | null, now: Date, actorId: string | null = null) {
  if (status === "PENDING") return db.payment.findUniqueOrThrow({ where: { id: paymentId } });
  if (status === "FAILED") {
    await db.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "FAILED", failureReason: "refused_by_provider" } });
    return db.payment.findUniqueOrThrow({ where: { id: paymentId } });
  }
  await db.$transaction(async (tx) => {
    const claimed = await tx.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "SUCCEEDED", confirmedAt: now } });
    if (claimed.count === 0) return;
    const pay = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { subscription: { include: { plan: true } } } });
    const received = amountCharged ?? pay.amount;
    if (received < pay.amount) {
      await tx.payment.update({ where: { id: pay.id }, data: { failureReason: `underpaid:${received}` } });
      await audit(tx, actorId, "payment.underpaid", "payment", pay.id, { received, expected: pay.amount });
      return;
    }
    const sub = pay.subscription;
    const stillActive = sub.status === "ACTIVE" && sub.currentPeriodEnd && sub.currentPeriodEnd > now;
    const start = stillActive ? sub.currentPeriodEnd! : now;
    const end = addPeriod(start, sub.plan.interval, sub.plan.intervalCount);
    const checkout = await tx.paymentTransaction.findFirst({ where: { paymentId: pay.id, eventType: "checkout" } });
    // Le client garde ce qu'il a acheté jusqu'à la fin de sa période, même si la formule change ensuite.
    const snapshot = (sub.planSnapshot ?? {}) as Prisma.JsonObject;
    const kept = stillActive ? thawOffer(snapshot.offer) : null, bought = thawOffer((checkout?.payload as Prisma.JsonObject | null)?.offer) ?? offerOf(sub.plan);
    await tx.subscription.update({
      where: { id: sub.id },
      data: { planSnapshot: { ...snapshot, offer: freezeOffer(kept ? mergeOffers(kept, bought) : bought) }, status: "ACTIVE", currentPeriodStart: stillActive ? sub.currentPeriodStart : now, currentPeriodEnd: end, canceledAt: null },
    });
    const promo = (checkout?.payload as { promotion?: string | null } | null)?.promotion;
    if (promo) await tx.promotion.updateMany({ where: { code: promo }, data: { redemptions: { increment: 1 } } });
    await tx.notification.create({
      data: {
        userId: pay.payerUserId, type: "payment_succeeded", title: "Paiement reçu",
        body: `Votre formule « ${sub.plan.name} » est active jusqu'au ${new Intl.DateTimeFormat("fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" }).format(end)}.`,
        data: { paymentId: pay.id, subscriptionId: sub.id },
      },
    });
    await audit(tx, actorId, "subscription.activated", "subscription", sub.id, { paymentId: pay.id, until: end.toISOString(), received });
  });
  return db.payment.findUniqueOrThrow({ where: { id: paymentId } });
}

// ───────────────────────────── Webhook et rapprochement ─────────────────────────────

export type WebhookResult = "processed" | "duplicate" | "ignored" | "test" | "unconfigured";

export async function handleWebhook(db: PrismaClient, code: "SASPAY", rawBody: string, headers: Headers): Promise<WebhookResult> {
  const prov = provider(code);
  if (!prov.parseWebhook) return "ignored";
  const signal = await prov.parseWebhook(rawBody, headers); // lève ProviderError si la signature est fausse
  if (signal === "test" || signal === "unconfigured") return signal;
  const payment = await db.payment.findUnique({ where: { provider_providerReference: { provider: code, providerReference: signal.providerReference } } });
  if (!payment) return "ignored";
  try {
    await db.paymentTransaction.create({
      data: { paymentId: payment.id, provider: code, providerEventId: signal.eventId, eventType: "webhook", providerStatus: signal.status, signatureValid: true, payload: signal.payload as Prisma.InputJsonValue },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return "duplicate";
    throw e;
  }
  // Le webhook n'est qu'un signal : le statut vient toujours de la vérification.
  await refreshPayment(db, payment.id);
  return "processed";
}

export async function reconcile(db: PrismaClient, now = new Date()) {
  const orphans = await db.payment.updateMany({
    where: { status: { in: ["CREATED", "PENDING"] }, providerReference: null, createdAt: { lt: new Date(now.getTime() - 3600_000) } },
    data: { status: "FAILED", failureReason: "never_sent" },
  });
  const pending = await db.payment.findMany({
    where: { status: "PENDING", provider: { not: "MANUAL" }, providerReference: { not: null }, createdAt: { lt: new Date(now.getTime() - 5 * 60_000) } },
    select: { id: true }, take: 200,
  });
  let errors = 0;
  for (const { id } of pending) {
    try { await refreshPayment(db, id, now); } catch { errors++; }
  }
  const stale = await db.payment.updateMany({
    where: {
      status: "PENDING",
      OR: [
        { provider: { not: "MANUAL" }, createdAt: { lt: new Date(now.getTime() - PENDING_TTL_MS) } },
        { provider: "MANUAL", createdAt: { lt: new Date(now.getTime() - MANUAL_TTL_MS) } },
      ],
    },
    data: { status: "EXPIRED" },
  });
  const expired = await db.subscription.updateMany({ where: { status: "ACTIVE", currentPeriodEnd: { lt: now } }, data: { status: "EXPIRED" } });
  return { checked: pending.length, errors, failed: orphans.count, expiredPayments: stale.count, expiredSubscriptions: expired.count };
}

// ───────────────────────────── Administration ─────────────────────────────

export async function adminConfirmManual(db: PrismaClient, actor: Actor, paymentId: string, raw: { amount: unknown; note: unknown }, now = new Date()) {
  assertRole(actor, "ADMIN");
  const p = await ownPayment(db, actor, paymentId);
  if (p.provider !== "MANUAL" || p.status !== "PENDING") throw new BillingError(409, "Seul un paiement hors ligne en attente se valide ici.");
  const amount = z.coerce.number().int("Montant entier en FCFA").positive("Montant reçu invalide").max(10_000_000).parse(raw.amount);
  const note = z.string().trim().min(3, "Précisez la preuve d'encaissement (référence du virement, reçu…)").max(500).parse(raw.note);
  await db.paymentTransaction.create({
    data: { paymentId: p.id, provider: "MANUAL", eventType: "manual_confirmation", providerStatus: "SUCCEEDED", signatureValid: true, payload: { by: actor.id, amount, note } },
  });
  return applyResult(db, p.id, "SUCCEEDED", amount, now, actor.id);
}

export async function adminCancelPayment(db: PrismaClient, actor: Actor, paymentId: string) {
  assertRole(actor, "ADMIN");
  const p = await ownPayment(db, actor, paymentId);
  const r = await db.payment.updateMany({ where: { id: p.id, status: { in: ["CREATED", "PENDING"] } }, data: { status: "CANCELED", failureReason: "canceled_by_admin" } });
  if (r.count === 0) throw new BillingError(409, "Ce paiement n'est plus en attente.");
  await audit(db, actor.id, "payment.cancel", "payment", p.id);
}

const PlanUpdate = z.object({
  name: z.string().trim().min(3).max(80),
  priceAmount: z.coerce.number().int().min(0).max(10_000_000),
  isActive: z.boolean(),
  maxStudents: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(1).max(10_000).nullable()),
});
const Benefits = z.array(z.enum(LIVE_BENEFITS as [BenefitKey, ...BenefitKey[]], "Avantage inconnu"));
const PlanOffer = z.object({
  benefits: Benefits,
  daily: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number("Nombre d'activités invalide").int().min(0).max(MAX_DAILY, `${MAX_DAILY} activités au plus ; laissez vide pour ne pas limiter`).nullable()),
});
/** Chaque avantage réglable est écrit, coché ou non ; ceux d'une version future restent intacts. */
const writeBenefits = (before: unknown, on: BenefitKey[]) => {
  const old = (typeof before === "object" && before !== null && !Array.isArray(before) ? before : {}) as Prisma.JsonObject;
  return { ...Object.fromEntries(Object.entries(old).filter(([k]) => k in BENEFITS)), ...Object.fromEntries(LIVE_BENEFITS.map((k) => [k, on.includes(k)])) };
};

export async function updatePlan(db: PrismaClient, actor: Actor, planId: string, raw: unknown) {
  assertRole(actor, "ADMIN");
  const id = Id.parse(planId);
  const input = PlanUpdate.parse(raw);
  if (input.isActive && input.priceAmount === 0) throw new BillingError(400, "Fixez un prix avant de proposer cette formule à la vente.");
  // Les abonnements en cours gardent le prix payé (planSnapshot) ; le nouveau prix vaut pour les prochains paiements.
  const before = await db.subscriptionPlan.findUniqueOrThrow({ where: { id } });
  // Premium a toujours tout : ses avantages ne se règlent pas.
  const offer = !before.isPremium && typeof raw === "object" && raw !== null && "benefits" in raw ? PlanOffer.parse(raw) : null;
  const data = offer ? { ...input, features: writeBenefits(before.features, offer.benefits), quotas: { ...(before.quotas as Prisma.JsonObject), activites: offer.daily } } : input;
  await db.$transaction(async (tx) => {
    await tx.subscriptionPlan.update({ where: { id }, data });
    await audit(tx, actor.id, "plan.update", "plan", id, { before: { name: before.name, priceAmount: before.priceAmount, isActive: before.isActive, features: before.features, quotas: before.quotas }, after: data });
  });
}

const PromoInput = z.object({
  code: z.string().trim().regex(/^[A-Za-z0-9_-]{3,30}$/, "3 à 30 lettres, chiffres, - ou _"),
  planId: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.uuid().optional()),
  percentOff: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(1).max(100).optional()),
  amountOff: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(1).max(10_000_000).optional()),
  endsAt: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional()),
  maxRedemptions: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(1).max(100_000).optional()),
}).refine((x) => Boolean(x.percentOff) !== Boolean(x.amountOff), "Indiquez un pourcentage OU un montant de remise.");

export async function createPromotion(db: PrismaClient, actor: Actor, raw: unknown) {
  assertRole(actor, "ADMIN");
  const input = PromoInput.parse(raw);
  try {
    const p = await db.promotion.create({ data: { ...input, planId: input.planId ?? null } });
    await audit(db, actor.id, "promotion.create", "promotion", p.id, { code: p.code });
    return p;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new BillingError(409, "Ce code existe déjà.");
    throw e;
  }
}

export async function setPromotionActive(db: PrismaClient, actor: Actor, promotionId: string, active: boolean) {
  assertRole(actor, "ADMIN");
  const id = Id.parse(promotionId);
  await db.promotion.update({ where: { id }, data: { isActive: active } });
  await audit(db, actor.id, active ? "promotion.enable" : "promotion.disable", "promotion", id);
}

export async function updateBillingSettings(db: PrismaClient, actor: Actor, raw: { freeDaily: unknown; manualInstructions: unknown; benefits?: unknown }) {
  assertRole(actor, "ADMIN");
  const freeDaily = z.coerce.number().int().min(0).max(1000).parse(raw.freeDaily);
  const instructions = z.string().trim().max(1000).parse(raw.manualInstructions ?? "");
  const benefits = raw.benefits === undefined ? null : Benefits.parse(raw.benefits);
  const value = benefits && writeBenefits(await setting(db, FREE_BENEFITS_KEY), benefits);
  await db.$transaction([
    ...(value ? [db.appSetting.upsert({ where: { key: FREE_BENEFITS_KEY }, create: { key: FREE_BENEFITS_KEY, value }, update: { value } })] : []),
    db.appSetting.upsert({ where: { key: "billing.freeDailyActivities" }, create: { key: "billing.freeDailyActivities", value: freeDaily }, update: { value: freeDaily } }),
    db.appSetting.upsert({ where: { key: "billing.manualInstructions" }, create: { key: "billing.manualInstructions", value: instructions }, update: { value: instructions } }),
  ]);
  await audit(db, actor.id, "billing.settings", "app_setting", "billing", { freeDaily, manual: instructions.length > 0, ...(benefits ? { benefits } : {}) });
}

/** Tableau de bord commercial : recettes encaissées, abonnements, paiements en attente. */
export async function commercialStats(db: PrismaClient, actor: Actor, now = new Date()) {
  assertRole(actor, "ADMIN");
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const [byMonth, active, pending, plans, promotions, totals, free, instructions] = await Promise.all([
    db.$queryRaw<{ month: string; amount: bigint; count: bigint }[]>`
      SELECT to_char(date_trunc('month', confirmed_at AT TIME ZONE 'Africa/Douala'), 'YYYY-MM') AS month, sum(amount)::bigint AS amount, count(*)::bigint AS count
      FROM payments WHERE status = 'SUCCEEDED' AND confirmed_at >= ${since} AND (failure_reason IS NULL OR failure_reason NOT LIKE 'underpaid:%')
      GROUP BY 1 ORDER BY 1`,
    db.subscription.groupBy({ by: ["planId"], where: { status: "ACTIVE", currentPeriodEnd: { gt: now } }, _count: { _all: true } }),
    db.payment.findMany({
      where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 100,
      include: { payer: { select: { email: true, profile: { select: { displayName: true } } } }, subscription: { include: { plan: { select: { name: true } }, school: { select: { name: true } } } } },
    }),
    db.subscriptionPlan.findMany({ orderBy: [{ audience: "asc" }, { priceAmount: "asc" }] }),
    db.promotion.findMany({ orderBy: { createdAt: "desc" }, include: { plan: { select: { name: true } } } }),
    db.payment.groupBy({ by: ["status"], _count: { _all: true }, _sum: { amount: true } }),
    freeOffer(db),
    manualInstructions(db),
  ]);
  return {
    months: byMonth.map((m) => ({ month: m.month, amount: Number(m.amount), count: Number(m.count) })),
    active: plans.map((p) => ({ plan: p, benefits: [...offerOf(p).benefits], daily: readDaily(p.quotas), count: active.find((a) => a.planId === p.id)?._count._all ?? 0 })),
    pending, plans, promotions,
    totals: Object.fromEntries(totals.map((t) => [t.status, { count: t._count._all, amount: t._sum.amount ?? 0 }])),
    free: { benefits: [...free.benefits], daily: free.daily },
    freeDaily: free.daily,
    manualInstructions: instructions,
    saspayEnabled: provider("SASPAY").enabled(),
  };
}

// ───────────────────────────── Espaces payeurs ─────────────────────────────

export async function parentBilling(db: PrismaClient, actor: Actor, now = new Date()) {
  assertRole(actor, "PARENT");
  const [plans, subs, payments, children] = await Promise.all([
    plansOnSale(db, "PARENT"),
    db.subscription.findMany({
      where: { ownerUserId: actor.id }, orderBy: { createdAt: "desc" },
      include: { plan: true, seats: { select: { studentId: true } } },
    }),
    db.payment.findMany({ where: { payerUserId: actor.id }, orderBy: { createdAt: "desc" }, take: 20, include: { subscription: { include: { plan: { select: { name: true } } } } } }),
    db.parentStudentLink.findMany({ where: { parentId: actor.id, status: "ACTIVE" }, select: { studentId: true, student: { select: { pseudonym: true } } } }),
  ]);
  const names = await db.userProfile.findMany({ where: { userId: { in: children.map((c) => c.studentId) } }, select: { userId: true, displayName: true } });
  return {
    plans, payments,
    subscriptions: subs.map((s) => ({ ...s, active: s.status === "ACTIVE" && !!s.currentPeriodEnd && s.currentPeriodEnd > now })),
    children: children.map((c) => ({ id: c.studentId, name: names.find((n) => n.userId === c.studentId)?.displayName ?? c.student.pseudonym })),
    methods: { saspay: provider("SASPAY").enabled(), manual: Boolean(await manualInstructions(db)) },
  };
}

export async function schoolBilling(db: PrismaClient, actor: Actor, schoolId: string, now = new Date()) {
  assertRole(actor, "SCHOOL_ADMIN");
  const id = Id.safeParse(schoolId);
  if (!id.success) throw new ForbiddenError();
  const m = await db.schoolMembership.findFirst({ where: { schoolId: id.data, userId: actor.id, role: "SCHOOL_ADMIN", status: "ACTIVE" } });
  if (!m) throw new ForbiddenError();
  const [plans, subs, payments, school] = await Promise.all([
    plansOnSale(db, "SCHOOL"),
    db.subscription.findMany({ where: { schoolId: id.data }, orderBy: { createdAt: "desc" }, include: { plan: true } }),
    db.payment.findMany({ where: { subscription: { schoolId: id.data } }, orderBy: { createdAt: "desc" }, take: 20, include: { subscription: { include: { plan: { select: { name: true } } } } } }),
    db.school.findUniqueOrThrow({ where: { id: id.data }, select: { id: true, name: true } }),
  ]);
  return {
    school, plans, payments,
    subscriptions: subs.map((s) => ({ ...s, active: s.status === "ACTIVE" && !!s.currentPeriodEnd && s.currentPeriodEnd > now })),
    methods: { saspay: provider("SASPAY").enabled(), manual: Boolean(await manualInstructions(db)) },
  };
}

export const newIdempotencyKey = () => randomUUID();
