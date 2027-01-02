/**
 * Lot 6 : offres, abonnements, quota gratuit et paiements.
 * Le prestataire Mobile Money est remplacé par un double : aucun appel réseau,
 * aucun débit. On vérifie surtout qu'un paiement n'active qu'une seule
 * période, quel que soit le nombre de signaux reçus, et que personne ne paie
 * ni ne consulte pour un compte qui n'est pas le sien.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { freshDb, levelId, TEST_DB } from "./helpers";
import type { PaymentProvider, ProviderPayment, ProviderStatus } from "@/server/billing/providers";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const { ForbiddenError } = await import("@/server/authz");
const billing = await import("@/server/billing/service");
const ent = await import("@/server/billing/entitlements");
const { setProvidersForTests } = await import("@/server/billing/providers");
const saspay = await import("@/server/billing/providers/saspay");
const family = await import("@/server/accounts/family");
const schools = await import("@/server/accounts/schools");
const classes = await import("@/server/accounts/classes");

// ── double du prestataire : garde l'état de chaque paiement en mémoire ──
const remote = new Map<string, { status: ProviderStatus; charged: number | null; amount: number }>();
const calls = { start: 0, verify: 0 };
const pp = (ref: string): ProviderPayment => {
  const r = remote.get(ref)!;
  return { providerReference: ref, status: r.status, amountCharged: r.charged, currency: "XAF", needsOtp: false, checkoutUrl: null, raw: { status: r.status } };
};
const fake: PaymentProvider = {
  code: "SASPAY",
  enabled: () => true,
  async start(i) { calls.start++; const ref = `sp_${i.reference}`; remote.set(ref, { status: "PENDING", charged: null, amount: i.amount }); return pp(ref); },
  async verify(ref) { calls.verify++; return pp(ref); },
  async parseWebhook(body) {
    const j = JSON.parse(body) as { id: string; ref: string };
    return { eventId: j.id, providerReference: j.ref, status: "x", payload: j };
  },
};
const pay = (ref: string, charged?: number) => { const r = remote.get(ref)!; r.status = "SUCCEEDED"; r.charged = charged ?? r.amount; };

let db: PrismaClient;
const ids: Record<string, string> = {};
type R = "STUDENT" | "PARENT" | "TEACHER" | "SCHOOL_ADMIN" | "ADMIN";
const as = (k: string, ...roles: R[]) => ({ id: ids[k]!, roles });
let parentPlan = "";
let schoolPlan = "";
let schoolId = "";
const checkout = (who: string, extra: Record<string, unknown>) =>
  billing.startCheckout(db, as(who, "PARENT"), { planId: parentPlan, method: "SASPAY", phone: "6 77 12 34 56", network: "MTN_MOMO", consent: true, idempotencyKey: randomUUID(), ...extra });

beforeAll(async () => {
  db = await freshDb();
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const lvl = await levelId(db);
  for (const k of ["awa", "bello", "carine", "dan"]) {
    ids[k] = (await registerUser(d, { kind: "STUDENT", username: k, password: "maths2026a", displayName: k, levelId: lvl })).userId;
  }
  for (const k of ["maman", "voisine"]) ids[k] = (await registerUser(d, { kind: "PARENT", email: `${k}@exemple.cm`, password: "maths2026a", displayName: `${k} Test` })).userId;
  for (const k of ["dirlo", "prof"]) ids[k] = (await registerUser(d, { kind: "TEACHER", email: `${k}@exemple.cm`, password: "maths2026a", displayName: k })).userId;
  const adminRole = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
  ids.admin = (await db.user.create({ data: { username: "admin.lot6", passwordHash: "x", roles: { create: { roleId: adminRole.id } } } })).id;

  parentPlan = (await db.subscriptionPlan.create({ data: { code: "PARENT_MENSUEL", name: "Parent — mensuel", audience: "PARENT", priceAmount: 3000, currency: "XAF", interval: "MONTH", maxStudents: 3, isActive: true, features: {} } })).id;
  schoolPlan = (await db.subscriptionPlan.create({ data: { code: "ECOLE_ANNUEL", name: "Établissement — annuel", audience: "SCHOOL", priceAmount: 50000, currency: "XAF", interval: "YEAR", isActive: true, features: {} } })).id;

  // maman est liée à awa et bello ; voisine à carine.
  for (const [p, s] of [["maman", "awa"], ["maman", "bello"], ["voisine", "carine"]] as const) {
    await family.redeemParentCode(db, as(p, "PARENT"), (await family.createParentCode(db, as(s, "STUDENT"))).code);
  }
  schoolId = (await schools.createSchool(db, as("admin", "ADMIN"), { name: "Lycée de Bonabéri", city: "Douala", adminEmail: "dirlo@exemple.cm" })).id;
  const c = await classes.createClass(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), { name: "2nde C2", levelId: lvl, schoolYear: "2026-2027", schoolId });
  await classes.joinClass(db, as("dan", "STUDENT"), (await classes.createClassCode(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), c.id)).code);

  setProvidersForTests({ SASPAY: fake });
  await db.appSetting.create({ data: { key: "billing.manualInstructions", value: "Dépôt Orange Money au 6XX XX XX XX, nom Équipe P2, avec la référence." } });
}, 180_000);
afterAll(async () => { setProvidersForTests(null); await db?.$disconnect(); });
// Chaque test repart sans compteur anti-abus : on teste la limite à part.
beforeEach(async () => { calls.start = 0; calls.verify = 0; await db.$executeRaw`DELETE FROM rate_limit_buckets`; });

describe("outils", () => {
  it("numéro camerounais en E.164, période en mois calendaires", () => {
    expect(billing.toE164Cameroon("6 77 12 34 56")).toBe("+237677123456");
    expect(billing.toE164Cameroon("+237 6 99 00 00 00")).toBe("+237699000000");
    expect(billing.toE164Cameroon("00237677123456")).toBe("+237677123456");
    expect(billing.toE164Cameroon("277123456")).toBeNull();
    expect(billing.addPeriod(new Date("2027-01-31T10:00:00Z"), "MONTH", 1).toISOString()).toBe("2027-02-28T10:00:00.000Z");
    expect(billing.addPeriod(new Date("2027-03-15T00:00:00Z"), "YEAR", 1).toISOString()).toBe("2028-03-15T00:00:00.000Z");
  });

  it("jour de Douala : minuit local = 23 h UTC la veille", () => {
    const d = ent.doualaDay(new Date("2027-01-10T23:30:00Z"));
    expect(d.key).toBe("2027-01-11");
    expect(d.resetAt.toISOString()).toBe("2027-01-11T23:00:00.000Z");
  });
});

describe("offre gratuite", () => {
  it("compte les activités, refuse au-delà de la limite, même en parallèle", async () => {
    await db.appSetting.upsert({ where: { key: "billing.freeDailyActivities" }, create: { key: "billing.freeDailyActivities", value: 3 }, update: { value: 3 } });
    const r = await Promise.allSettled(Array.from({ length: 6 }, () => ent.consumeActivity(db, ids.bello!)));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(3);
    expect(r.filter((x) => x.status === "rejected").every((x) => (x as PromiseRejectedResult).reason instanceof ent.QuotaExceeded)).toBe(true);
    const a = await ent.accessFor(db, ids.bello!);
    expect(a).toMatchObject({ premium: false, limit: 3, used: 3, remaining: 0 });
  });

  it("deux premières activités du jour lancées au même instant : aucune erreur, et elles comptent pour deux", async () => {
    // Un jour neuf à chaque tour : c'est la création de la ligne du jour qui est mise en concurrence,
    // dans une transaction par activité, comme pour une partie ou une réponse.
    for (let j = 1; j <= 150; j++) {
      const day = new Date(Date.now() + (100 + j) * 86_400_000);
      const r = await Promise.allSettled([1, 2].map(() => db.$transaction((tx) => ent.consumeActivity(tx, ids.carine!, day))));
      expect(r.flatMap((x) => (x.status === "rejected" ? [`jour ${j} : ${String(x.reason)}`] : []))).toEqual([]);
      expect(await ent.accessFor(db, ids.carine!, day)).toMatchObject({ limit: 3, used: 2, remaining: 1 });
    }
  });

  it("au même instant, jamais plus que la limite, et seul le dépassement est refusé", async () => {
    for (let j = 1; j <= 60; j++) {
      const day = new Date(Date.now() + (400 + j) * 86_400_000);
      const r = await Promise.allSettled(Array.from({ length: 5 }, () => db.$transaction((tx) => ent.consumeActivity(tx, ids.carine!, day))));
      expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(3);
      for (const x of r) if (x.status === "rejected") expect(x.reason).toBeInstanceOf(ent.QuotaExceeded);
      expect(await db.usageQuota.findMany({ where: { userId: ids.carine, periodKey: ent.doualaDay(day).key }, select: { used: true } })).toEqual([{ used: 3 }]);
    }
  });

  it("une activité annulée en cours de route ne compte pas", async () => {
    const day = new Date(Date.now() + 500 * 86_400_000);
    const failed = db.$transaction(async (tx) => { await ent.consumeActivity(tx, ids.carine!, day); throw new Error("annulée"); });
    const kept = db.$transaction((tx) => ent.consumeActivity(tx, ids.carine!, day));
    await expect(failed).rejects.toThrow("annulée");
    await kept;
    expect(await ent.accessFor(db, ids.carine!, day)).toMatchObject({ used: 1, remaining: 2 });
  });

  it("un nouveau jour remet le compteur à zéro", async () => {
    const tomorrow = new Date(Date.now() + 86_400_000);
    await ent.consumeActivity(db, ids.bello!, tomorrow);
    expect(await ent.accessFor(db, ids.bello!, tomorrow)).toMatchObject({ used: 1, remaining: 2 });
  });

  it("limite à 0 : rien n'est ouvert sans accès complet", async () => {
    await db.appSetting.update({ where: { key: "billing.freeDailyActivities" }, data: { value: 0 } });
    await expect(ent.consumeActivity(db, ids.awa!)).rejects.toBeInstanceOf(ent.QuotaExceeded);
    await db.appSetting.update({ where: { key: "billing.freeDailyActivities" }, data: { value: 3 } });
  });
});

describe("abonnement parent par Mobile Money", () => {
  let paymentId = "";
  let ref = "";

  it("refuse un enfant qui n'est pas le sien, sans rien créer", async () => {
    const before = await db.payment.count();
    await expect(checkout("maman", { studentIds: [ids.carine] })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(checkout("maman", { studentIds: [ids.awa, ids.carine] })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(billing.startCheckout(db, as("awa", "STUDENT"), { planId: parentPlan, method: "SASPAY", idempotencyKey: randomUUID(), studentIds: [ids.awa] })).rejects.toBeInstanceOf(ForbiddenError);
    expect(await db.payment.count()).toBe(before);
    expect(calls.start).toBe(0);
  });

  it("exige numéro, opérateur et l'accord de valider soi-même sur le téléphone", async () => {
    await expect(checkout("maman", { studentIds: [ids.awa], phone: "12345" })).rejects.toMatchObject({ status: 400 });
    await expect(checkout("maman", { studentIds: [ids.awa], network: undefined })).rejects.toMatchObject({ status: 400 });
    await expect(checkout("maman", { studentIds: [ids.awa], consent: false })).rejects.toMatchObject({ status: 400 });
    expect(calls.start).toBe(0);
  });

  it("crée un paiement en attente, sans garder le numéro en clair ; un double envoi ne recrée rien", async () => {
    const key = randomUUID();
    const p = await checkout("maman", { studentIds: [ids.awa, ids.bello], idempotencyKey: key });
    expect(p).toMatchObject({ status: "PENDING", amount: 3000, provider: "SASPAY" });
    const again = await checkout("maman", { studentIds: [ids.awa], idempotencyKey: key });
    expect(again.id).toBe(p.id);
    expect(calls.start).toBe(1);
    await expect(billing.startCheckout(db, as("voisine", "PARENT"), { planId: parentPlan, method: "SASPAY", idempotencyKey: key, studentIds: [ids.carine] })).rejects.toBeInstanceOf(ForbiddenError);
    const tx = await db.paymentTransaction.findMany({ where: { paymentId: p.id } });
    expect(JSON.stringify(tx)).not.toContain("677123456");
    expect(JSON.stringify(tx)).toContain('"phoneEnd":"456"');
    paymentId = p.id; ref = p.providerReference!;
    expect(await ent.premiumFor(db, ids.awa!)).toBeNull();
  });

  it("seul le payeur (ou l'administration) voit le paiement", async () => {
    expect((await billing.paymentView(db, as("maman", "PARENT"), paymentId)).reference).toBe(`P2-${paymentId}`);
    await expect(billing.paymentView(db, as("voisine", "PARENT"), paymentId)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(billing.paymentView(db, as("voisine", "PARENT"), randomUUID())).rejects.toMatchObject({ status: 404 });
    await expect(billing.paymentView(db, as("voisine", "PARENT"), "pas-un-id")).rejects.toMatchObject({ status: 404 });
    expect((await billing.paymentView(db, as("admin", "ADMIN"), paymentId)).status).toBe("PENDING");
  });

  it("tant que l'opérateur n'a pas confirmé, rien n'est activé", async () => {
    expect((await billing.refreshPayment(db, paymentId)).status).toBe("PENDING");
    expect(await db.subscription.count({ where: { status: "ACTIVE" } })).toBe(0);
  });

  it("validé : webhook, vérification et rapprochement simultanés n'activent qu'une période", async () => {
    pay(ref);
    const hook = JSON.stringify({ id: "evt_1", ref });
    const results = await Promise.all([
      billing.handleWebhook(db, "SASPAY", hook, new Headers()),
      billing.handleWebhook(db, "SASPAY", hook, new Headers()),
      billing.refreshPayment(db, paymentId),
      billing.refreshPayment(db, paymentId),
    ]);
    expect(results.slice(0, 2).sort()).toEqual(["duplicate", "processed"]);
    const sub = await db.subscription.findFirstOrThrow({ where: { ownerUserId: ids.maman }, include: { seats: true } });
    expect(sub.status).toBe("ACTIVE");
    expect(sub.seats.map((s) => s.studentId).sort()).toEqual([ids.awa, ids.bello].sort());
    const months = (sub.currentPeriodEnd!.getTime() - sub.currentPeriodStart!.getTime()) / 86_400_000;
    expect(months).toBeGreaterThanOrEqual(28); expect(months).toBeLessThanOrEqual(31);
    expect(await db.auditLog.count({ where: { action: "subscription.activated", entityId: sub.id } })).toBe(1);
    expect(await db.notification.count({ where: { userId: ids.maman, type: "payment_succeeded" } })).toBe(1);
  });

  it("l'enfant couvert passe en accès complet, sans consommer d'activité", async () => {
    expect(await ent.accessFor(db, ids.awa!)).toMatchObject({ premium: true, source: "parent" });
    for (let i = 0; i < 5; i++) await ent.consumeActivity(db, ids.awa!);
    expect(await db.usageQuota.count({ where: { userId: ids.awa } })).toBe(0);
    expect((await ent.accessFor(db, ids.carine!)).premium).toBe(false);
  });

  it("renouveler avant la fin prolonge la même période au lieu de la remplacer", async () => {
    const before = await db.subscription.findFirstOrThrow({ where: { ownerUserId: ids.maman } });
    const p = await checkout("maman", { studentIds: [ids.awa, ids.bello] });
    pay(p.providerReference!);
    await billing.refreshPayment(db, p.id);
    const after = await db.subscription.findFirstOrThrow({ where: { ownerUserId: ids.maman } });
    expect(after.id).toBe(before.id);
    expect(after.currentPeriodStart!.toISOString()).toBe(before.currentPeriodStart!.toISOString());
    expect(after.currentPeriodEnd!.toISOString()).toBe(billing.addPeriod(before.currentPeriodEnd!, "MONTH", 1).toISOString());
    expect(await db.subscription.count({ where: { ownerUserId: ids.maman } })).toBe(1);
  });

  it("montant reçu inférieur au prix : rien n'est activé, c'est signalé", async () => {
    const p = await billing.startCheckout(db, as("voisine", "PARENT"), { planId: parentPlan, method: "SASPAY", phone: "699000000", network: "ORANGE_MONEY", consent: true, idempotencyKey: randomUUID(), studentIds: [ids.carine] });
    pay(p.providerReference!, 1000);
    const r = await billing.refreshPayment(db, p.id);
    expect(r.failureReason).toBe("underpaid:1000");
    expect((await ent.accessFor(db, ids.carine!)).premium).toBe(false);
    expect(await db.auditLog.count({ where: { action: "payment.underpaid", entityId: p.id } })).toBe(1);
  });

  it("refusé par l'opérateur : paiement en échec", async () => {
    const p = await checkout("maman", { studentIds: [ids.awa] });
    remote.get(p.providerReference!)!.status = "FAILED";
    expect((await billing.refreshPayment(db, p.id)).status).toBe("FAILED");
  });

  it("prestataire injoignable : paiement en échec, message clair", async () => {
    const boom: PaymentProvider = { ...fake, async start() { throw new Error("réseau"); } };
    setProvidersForTests({ SASPAY: boom });
    await expect(checkout("maman", { studentIds: [ids.awa] })).rejects.toMatchObject({ status: 502 });
    setProvidersForTests({ SASPAY: fake });
    expect(await db.payment.count({ where: { payerUserId: ids.maman, failureReason: "unknown" } })).toBe(1);
  });

  it("webhook pour un paiement inconnu : ignoré", async () => {
    expect(await billing.handleWebhook(db, "SASPAY", JSON.stringify({ id: "evt_x", ref: "inconnu" }), new Headers())).toBe("ignored");
  });

  it("limite les commandes : 5 par heure et par compte", async () => {
    let last: unknown;
    for (let i = 0; i < 6; i++) last = await checkout("voisine", { studentIds: [ids.carine] }).catch((e) => e);
    expect(last).toMatchObject({ status: 429 });
  });
});

describe("paiement hors ligne et administration", () => {
  let paymentId = "";
  it("créé en attente ; seule l'administration le valide, avec la preuve", async () => {
    const p = await billing.startCheckout(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), { planId: schoolPlan, method: "MANUAL", idempotencyKey: randomUUID(), schoolId });
    expect(p).toMatchObject({ status: "PENDING", provider: "MANUAL", amount: 50000 });
    paymentId = p.id;
    expect((await billing.paymentView(db, as("dirlo", "SCHOOL_ADMIN"), p.id)).instructions).toContain("référence");
    await expect(billing.adminConfirmManual(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), p.id, { amount: 50000, note: "reçu 12" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(billing.adminConfirmManual(db, as("admin", "ADMIN"), p.id, { amount: 50000, note: "" })).rejects.toThrow();
    expect((await ent.accessFor(db, ids.dan!)).premium).toBe(false);
  });

  it("un autre enseignant ne commande pas pour cet établissement", async () => {
    await expect(billing.startCheckout(db, as("prof", "TEACHER", "SCHOOL_ADMIN"), { planId: schoolPlan, method: "MANUAL", idempotencyKey: randomUUID(), schoolId })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(billing.schoolBilling(db, as("prof", "SCHOOL_ADMIN"), schoolId)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("validé : l'établissement est abonné un an, ses élèves en classe passent en accès complet", async () => {
    const r = await billing.adminConfirmManual(db, as("admin", "ADMIN"), paymentId, { amount: "50000", note: "Dépôt OM réf. 8841" });
    expect(r.status).toBe("SUCCEEDED");
    await expect(billing.adminConfirmManual(db, as("admin", "ADMIN"), paymentId, { amount: 50000, note: "encore" })).rejects.toMatchObject({ status: 409 });
    expect(await ent.accessFor(db, ids.dan!)).toMatchObject({ premium: true, source: "school" });
    expect((await ent.accessFor(db, ids.carine!)).premium).toBe(false);
    const sb = await billing.schoolBilling(db, as("dirlo", "SCHOOL_ADMIN"), schoolId);
    expect(sb.subscriptions[0]!.active).toBe(true);
  });

  it("annulation par l'administration, puis plus rien à annuler", async () => {
    const p = await checkout("maman", { method: "MANUAL", studentIds: [ids.awa] });
    await expect(billing.adminCancelPayment(db, as("maman", "PARENT"), p.id)).rejects.toBeInstanceOf(ForbiddenError);
    await billing.adminCancelPayment(db, as("admin", "ADMIN"), p.id);
    await expect(billing.adminCancelPayment(db, as("admin", "ADMIN"), p.id)).rejects.toMatchObject({ status: 409 });
  });

  it("codes promotionnels : remise appliquée, compteur incrémenté au paiement réussi", async () => {
    await expect(billing.createPromotion(db, as("maman", "PARENT"), {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(billing.createPromotion(db, as("admin", "ADMIN"), { code: "RENTREE", percentOff: "10", amountOff: "500" })).rejects.toThrow();
    await billing.createPromotion(db, as("admin", "ADMIN"), { code: "RENTREE", percentOff: "20", planId: parentPlan, maxRedemptions: "1" });
    await expect(billing.createPromotion(db, as("admin", "ADMIN"), { code: "RENTREE", amountOff: "100" })).rejects.toMatchObject({ status: 409 });
    expect((await billing.quote(db, parentPlan, "RENTREE")).amount).toBe(2400);
    await expect(billing.quote(db, schoolPlan, "RENTREE")).rejects.toMatchObject({ status: 400 });
    const p = await checkout("maman", { studentIds: [ids.awa], promoCode: "RENTREE" });
    expect(p.amount).toBe(2400);
    pay(p.providerReference!);
    await billing.refreshPayment(db, p.id);
    expect((await db.promotion.findUniqueOrThrow({ where: { code: "RENTREE" } })).redemptions).toBe(1);
    await expect(billing.quote(db, parentPlan, "RENTREE")).rejects.toMatchObject({ status: 400 });
  });

  it("tarif modifié : les abonnements gardent le prix payé, la prochaine commande prend le nouveau", async () => {
    await expect(billing.updatePlan(db, as("maman", "PARENT"), parentPlan, {})).rejects.toBeInstanceOf(ForbiddenError);
    await billing.updatePlan(db, as("admin", "ADMIN"), parentPlan, { name: "Parent — mensuel", priceAmount: "3500", isActive: true, maxStudents: "3" });
    const sub = await db.subscription.findFirstOrThrow({ where: { ownerUserId: ids.maman } });
    expect((sub.planSnapshot as { priceAmount: number }).priceAmount).toBe(3000);
    expect((await billing.quote(db, parentPlan, undefined)).amount).toBe(3500);
  });

  it("tableau commercial réservé à l'administration ; recettes hors paiements incomplets", async () => {
    await expect(billing.commercialStats(db, as("maman", "PARENT"))).rejects.toBeInstanceOf(ForbiddenError);
    const s = await billing.commercialStats(db, as("admin", "ADMIN"));
    const total = s.months.reduce((n, m) => n + m.amount, 0);
    expect(total).toBe(3000 + 3000 + 2400 + 50000); // le paiement de 1 000 FCFA sur 3 000 n'est pas compté
    expect(s.active.find((a) => a.plan.id === schoolPlan)!.count).toBe(1);
  });

  it("réglages : limite gratuite et instructions hors ligne", async () => {
    await billing.updateBillingSettings(db, as("admin", "ADMIN"), { freeDaily: "15", manualInstructions: "" });
    expect(await ent.freeDailyLimit(db)).toBe(15);
    await expect(checkout("maman", { method: "MANUAL", studentIds: [ids.awa] })).rejects.toMatchObject({ status: 503 });
    await expect(billing.updateBillingSettings(db, as("admin", "ADMIN"), { freeDaily: "-1", manualInstructions: "" })).rejects.toThrow();
  });
});

describe("rapprochement", () => {
  it("expire les paiements oubliés et les abonnements échus ; vérifie les paiements en attente", async () => {
    const p = await checkout("maman", { studentIds: [ids.awa] });
    await db.payment.update({ where: { id: p.id }, data: { createdAt: new Date(Date.now() - 10 * 60_000) } });
    pay(p.providerReference!);
    const late = new Date(Date.now() + 400 * 86_400_000);
    const r = await billing.reconcile(db, new Date());
    expect(r.checked).toBeGreaterThanOrEqual(1);
    expect((await db.payment.findUniqueOrThrow({ where: { id: p.id } })).status).toBe("SUCCEEDED");
    const r2 = await billing.reconcile(db, late);
    expect(r2.expiredSubscriptions).toBeGreaterThanOrEqual(2);
    expect((await ent.accessFor(db, ids.dan!, late)).premium).toBe(false);
  });
});

describe("SasPay (sans réseau)", () => {
  const secret = "whsec_test";
  const sign = (body: string, ts: number) => createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");

  it("signature : acceptée si exacte et récente, refusée sinon", () => {
    const now = 1_800_000_000;
    const body = '{"event":"payment.succeeded"}';
    expect(saspay.verifySignature(body, sign(body, now), String(now), secret, now)).toBe(true);
    expect(saspay.verifySignature(body + " ", sign(body, now), String(now), secret, now)).toBe(false);
    expect(saspay.verifySignature(body, sign(body, now - 600), String(now - 600), secret, now)).toBe(false);
    expect(saspay.verifySignature(body, null, String(now), secret, now)).toBe(false);
    expect(saspay.verifySignature(body, sign(body, now), String(now), undefined, now)).toBe(false);
  });

  it("désactivé sans clés ; montants et statuts lus comme dans Prépa CM", async () => {
    expect(saspay.saspayProvider({}).enabled()).toBe(false);
    expect(saspay.saspayProvider({ apiKey: "k", webhookSecret: "s" }).enabled()).toBe(true);
    expect(saspay.toAmount(3000)).toBe("3000.00");
    expect(saspay.fromAmount("2400.00")).toBe(2400);
    expect(saspay.readCheckoutUrl({ checkout_url: "http://pas-https.example" })).toBeNull();
  });

  it("envoie la clé d'idempotence et le numéro au format attendu, sans appel réel", async () => {
    const seen: { url: string; init: RequestInit }[] = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen.push({ url, init });
      return new Response(JSON.stringify({ id: "pay_1", status: "pending", amount: "3000.00", currency: "XAF" }), { status: 201, headers: { "content-type": "application/json" } });
    }) as unknown as typeof fetch;
    const p = saspay.saspayProvider({ apiKey: "k", webhookSecret: "s", fetchImpl });
    const r = await p.start({ reference: "P2-x", amount: 3000, description: "t", payer: { email: null, firstName: "A", lastName: "B" }, phone: "+237677123456", network: "MTN_MOMO" });
    expect(r).toMatchObject({ providerReference: "pay_1", status: "PENDING" });
    expect(seen[0]!.url).toBe("https://api.saspay.me/api/v1/payments/softpay/");
    expect((seen[0]!.init.headers as Record<string, string>)["Idempotency-Key"]).toBe("P2-x");
  });
});
