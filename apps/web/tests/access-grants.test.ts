/**
 * Abonnements offerts et avantages des formules. On prouve surtout que
 * personne d'autre qu'un administrateur ne donne ni ne règle quoi que ce soit,
 * qu'un élève ne s'ouvre rien lui-même, que rien de gratuit ne se ferme sans un
 * choix enregistré, et qu'un cadeau n'entre jamais dans les recettes.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { asUser, type PrismaClient } from "@p2/db";
import { freshDb, levelId, TEST_DB } from "./helpers";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const { ForbiddenError } = await import("@/server/authz");
const billing = await import("@/server/billing/service");
const G = await import("@/server/billing/grants");
const ent = await import("@/server/billing/entitlements");
const { BENEFIT_KEYS, LIVE_BENEFITS, offerOf, readBenefits, FREE_BENEFITS_KEY } = await import("@/server/billing/benefits");
const { requireBenefit } = await import("@/server/learning/service");
const users = await import("@/server/accounts/admin-users");
const family = await import("@/server/accounts/family");
const schools = await import("@/server/accounts/schools");
const classes = await import("@/server/accounts/classes");

let db: PrismaClient;
const ids: Record<string, string> = {};
type R = "STUDENT" | "PARENT" | "TEACHER" | "SCHOOL_ADMIN" | "ADMIN" | "REVIEWER";
const as = (k: string, ...roles: R[]) => ({ id: ids[k]!, roles });
const admin = () => as("admin", "ADMIN");
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const later = (n: number) => new Date(Date.now() + n * 86_400_000);
let parentPlan = "", schoolPlan = "", premium = "", schoolId = "";
const give = (who: string, planId = premium, target = "compte", until = day(30)) => G.giveAccess(db, admin(), { userId: ids[who], target, planId, until });
const isOpen = async (who: string) => (await ent.accessFor(db, ids[who]!)).premium;
const plan = (over: Record<string, unknown> = {}) => ({ name: "Parent — mensuel", priceAmount: 3000, isActive: true, maxStudents: 3, ...over });
const allLive = () => [...LIVE_BENEFITS];
const free = (benefits: string[]) => billing.updateBillingSettings(db, admin(), { freeDaily: 20, manualInstructions: "Dépôt au guichet, avec la référence.", benefits });

beforeAll(async () => {
  db = await freshDb();
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const lvl = await levelId(db);
  for (const k of ["awa", "bello", "carine", "dan", "eric"]) ids[k] = (await registerUser(d, { kind: "STUDENT", username: k, password: "maths2026a", displayName: k, levelId: lvl })).userId;
  for (const k of ["maman", "voisine"]) ids[k] = (await registerUser(d, { kind: "PARENT", email: `${k}@exemple.cm`, password: "maths2026a", displayName: k })).userId;
  for (const k of ["dirlo", "prof"]) ids[k] = (await registerUser(d, { kind: "TEACHER", email: `${k}@exemple.cm`, password: "maths2026a", displayName: k })).userId;
  for (const [k, code] of [["admin", "ADMIN"], ["relec", "REVIEWER"]] as const) {
    const role = await db.role.findUniqueOrThrow({ where: { code } });
    ids[k] = (await db.user.create({ data: { username: `${k}.offert`, passwordHash: "x", roles: { create: { roleId: role.id } } } })).id;
  }
  const mk = (data: object) => db.subscriptionPlan.create({ data: { currency: "XAF", features: {}, ...data } as never }).then((p) => p.id);
  parentPlan = await mk({ code: "PARENT_MENSUEL", name: "Parent — mensuel", audience: "PARENT", priceAmount: 3000, interval: "MONTH", maxStudents: 3, isActive: true });
  schoolPlan = await mk({ code: "ECOLE_ANNUEL", name: "Établissement — annuel", audience: "SCHOOL", priceAmount: 50000, interval: "YEAR", isActive: true });
  premium = await mk({ code: "PREMIUM", name: "Premium", audience: "PARENT", priceAmount: 0, interval: "MONTH", isPremium: true });
  for (const [p, s] of [["maman", "awa"], ["maman", "bello"]] as const) await family.redeemParentCode(db, as(p, "PARENT"), (await family.createParentCode(db, as(s, "STUDENT"))).code);
  schoolId = (await schools.createSchool(db, admin(), { name: "Lycée de Bonabéri", city: "Douala", adminEmail: "dirlo@exemple.cm" })).id;
  const c1 = await classes.createClass(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), { name: "2nde C2", levelId: lvl, schoolYear: "2026-2027", schoolId });
  await classes.joinClass(db, as("dan", "STUDENT"), (await classes.createClassCode(db, as("dirlo", "TEACHER", "SCHOOL_ADMIN"), c1.id)).code);
  const c2 = await classes.createClass(db, as("prof", "TEACHER"), { name: "Soutien", levelId: lvl, schoolYear: "2026-2027" });
  await classes.joinClass(db, as("eric", "STUDENT"), (await classes.createClassCode(db, as("prof", "TEACHER"), c2.id)).code);
}, 180_000);
afterAll(async () => { await db?.$disconnect(); });

describe("personne d'autre qu'un administrateur", () => {
  const outsiders: [string, R[]][] = [["awa", ["STUDENT"]], ["maman", ["PARENT"]], ["prof", ["TEACHER"]], ["dirlo", ["TEACHER", "SCHOOL_ADMIN"]], ["relec", ["REVIEWER"]]];
  it.each(outsiders)("%s ne donne, ne prolonge, ne retire, ne règle et ne liste rien", async (k, roles) => {
    const g = await give("carine"), me = as(k, ...roles);
    const tries = [
      () => G.giveAccess(db, me, { userId: ids[k], target: "compte", planId: premium, until: day(30) }),
      () => G.changeAccessEnd(db, me, g.id, day(300)),
      () => G.revokeAccess(db, me, g.id),
      () => G.accountAccess(db, me, ids[k]!),
      () => G.grantTargets(db, me, ids[k]!),
      () => G.runningGrants(db, me),
      () => billing.updatePlan(db, me, parentPlan, { ...plan(), benefits: [], daily: "" }),
      () => billing.updateBillingSettings(db, me, { freeDaily: 500, manualInstructions: "", benefits: [] }),
    ];
    for (const t of tries) await expect(t()).rejects.toBeInstanceOf(ForbiddenError);
    expect(await db.accessGrant.findUniqueOrThrow({ where: { id: g.id } })).toMatchObject({ revokedAt: null, endsAt: g.endsAt });
    expect(await db.accessGrant.count({ where: { userId: ids[k] } })).toBe(0);
    await G.revokeAccess(db, admin(), g.id);
  });

  it("la base refuse aussi : aucune écriture directe, chacun ne lit que ce qui le concerne", async () => {
    const g = await give("awa");
    for (const k of ["awa", "maman", "dirlo"]) {
      await expect(asUser(db, ids[k]!, (tx) => tx.accessGrant.create({ data: { planId: premium, userId: ids[k]!, endsAt: later(90) } }))).rejects.toThrow();
      await asUser(db, ids[k]!, (tx) => tx.accessGrant.updateMany({ where: { id: g.id }, data: { endsAt: later(900) } }));
      await asUser(db, ids[k]!, (tx) => tx.accessGrant.deleteMany({ where: { id: g.id } }));
      await asUser(db, ids[k]!, (tx) => tx.subscriptionPlan.updateMany({ data: { features: { boss: false } } }));
      await expect(asUser(db, ids[k]!, (tx) => tx.appSetting.create({ data: { key: FREE_BENEFITS_KEY, value: {} } }))).rejects.toThrow();
    }
    expect((await db.accessGrant.findUniqueOrThrow({ where: { id: g.id } })).endsAt).toEqual(g.endsAt);
    expect((await db.subscriptionPlan.findUniqueOrThrow({ where: { id: parentPlan } })).features).toEqual({});
    const seen = (k: string) => asUser(db, ids[k]!, (tx) => tx.accessGrant.count({ where: { id: g.id } }));
    expect([await seen("awa"), await seen("bello"), await seen("maman"), await seen("admin")]).toEqual([1, 0, 0, 1]);
    await G.revokeAccess(db, admin(), g.id);
  });
});

describe("offrir à tout type de compte", () => {
  it("élève : actif tout de suite, sans consommer d'activité, et pour lui seul", async () => {
    expect(await isOpen("awa")).toBe(false);
    const g = await give("awa");
    expect(await ent.accessFor(db, ids.awa!)).toMatchObject({ premium: true, source: "gift", until: g.endsAt });
    await ent.consumeActivity(db, ids.awa!);
    expect(await db.usageQuota.count({ where: { userId: ids.awa } })).toBe(0);
    expect([await isOpen("bello"), await isOpen("carine")]).toEqual([false, false]);
    await G.revokeAccess(db, admin(), g.id);
    expect(await isOpen("awa")).toBe(false);
  });

  it("parent : ses enfants liés, y compris ceux liés plus tard ; plus rien si le lien est retiré", async () => {
    const g = await give("maman");
    expect([await isOpen("awa"), await isOpen("bello"), await isOpen("carine")]).toEqual([true, true, false]);
    await family.redeemParentCode(db, as("maman", "PARENT"), (await family.createParentCode(db, as("carine", "STUDENT"))).code);
    expect(await isOpen("carine")).toBe(true);
    await family.unlinkChild(db, as("maman", "PARENT"), ids.carine!);
    expect(await isOpen("carine")).toBe(false);
    await G.revokeAccess(db, admin(), g.id);
  });

  it("formule limitée en enfants : seuls les premiers liés sont couverts", async () => {
    await db.subscriptionPlan.update({ where: { id: parentPlan }, data: { maxStudents: 1 } });
    const g = await give("maman", parentPlan);
    expect([await isOpen("awa"), await isOpen("bello")]).toEqual([true, false]);
    await db.subscriptionPlan.update({ where: { id: parentPlan }, data: { maxStudents: 3 } });
    await G.revokeAccess(db, admin(), g.id);
  });

  it("enseignant : les élèves de ses classes actives ; établissement : tous les siens", async () => {
    const t = await give("prof");
    expect([await isOpen("eric"), await isOpen("dan")]).toEqual([true, false]);
    await db.class.updateMany({ where: { teacherId: ids.prof }, data: { archivedAt: new Date() } });
    expect(await isOpen("eric")).toBe(false);
    await db.class.updateMany({ where: { teacherId: ids.prof }, data: { archivedAt: null } });
    await G.revokeAccess(db, admin(), t.id);
    const s = await give("dirlo", schoolPlan, schoolId);
    expect(s).toMatchObject({ schoolId, userId: null });
    expect([await isOpen("dan"), await isOpen("eric")]).toEqual([true, false]);
    await G.revokeAccess(db, admin(), s.id);
  });

  it("un compte où rien ne s'ouvrirait, un établissement étranger, une mauvaise date : refusés", async () => {
    await expect(give("relec")).rejects.toMatchObject({ status: 409 });
    await expect(give("prof", premium, schoolId)).rejects.toMatchObject({ status: 400 });
    await expect(give("awa", randomUUID())).rejects.toMatchObject({ status: 400 });
    for (const bad of ["", "demain", "2027-02-30", day(-2), day(365 * 6)]) await expect(give("awa", premium, "compte", bad)).rejects.toMatchObject({ status: 400 });
    await expect(G.giveAccess(db, admin(), { userId: randomUUID(), target: "compte", planId: premium, until: day(3) })).rejects.toMatchObject({ status: 404 });
    expect(await db.accessGrant.count({ where: { revokedAt: null } })).toBe(0);
  });

  it("deux clics n'en donnent qu'un ; la date se prolonge, puis il expire de lui-même", async () => {
    const r = await Promise.allSettled([give("awa"), give("awa")]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const g = await db.accessGrant.findFirstOrThrow({ where: { userId: ids.awa, revokedAt: null } });
    const longer = await G.changeAccessEnd(db, admin(), g.id, day(90));
    expect(longer.endsAt.toISOString()).toBe(`${day(90)}T22:59:59.000Z`);
    expect(await ent.premiumFor(db, ids.awa!, later(60))).not.toBeNull();
    expect(await ent.premiumFor(db, ids.awa!, later(92))).toBeNull();
    await G.revokeAccess(db, admin(), g.id);
    await expect(G.changeAccessEnd(db, admin(), g.id, day(120))).rejects.toMatchObject({ status: 409 });
    await expect(G.revokeAccess(db, admin(), g.id)).rejects.toMatchObject({ status: 409 });
    const log = await db.auditLog.findMany({ where: { entityId: ids.awa, action: { startsWith: "access." }, metadata: { path: ["grantId"], equals: g.id } }, orderBy: { createdAt: "asc" } });
    expect(log.map((l) => [l.action, l.actorUserId])).toEqual(["access.grant", "access.change_end", "access.revoke"].map((a) => [a, ids.admin]));
  });

  it("un cadeau n'est ni un paiement, ni une recette, ni un abonnement payé", async () => {
    const before = await billing.commercialStats(db, admin());
    const g = await give("awa");
    const after = await billing.commercialStats(db, admin());
    for (const k of ["months", "totals", "pending"] as const) expect(after[k]).toEqual(before[k]);
    expect(after.active.map((a) => a.count)).toEqual(before.active.map((a) => a.count));
    expect([await db.payment.count(), await db.subscription.count()]).toEqual([0, 0]);
    expect(await G.runningGrants(db, admin())).toMatchObject({ count: 1, list: [{ id: g.id, plan: "Premium", name: "awa", accountId: ids.awa }] });
    await G.revokeAccess(db, admin(), g.id);
  });
});

describe("avantages des formules", () => {
  it("sans aucun réglage, rien ne change : tout ce qui est gratuit le reste, pour tous", async () => {
    expect(await db.appSetting.count({ where: { key: FREE_BENEFITS_KEY } })).toBe(0);
    expect([...await ent.benefitsOf(db, ids.carine!)].sort()).toEqual(allLive().sort());
    // Les anciennes clés, jamais lues, n'ouvrent ni ne ferment rien.
    expect([...readBenefits({ parentDashboard: true, classes: true })].sort()).toEqual(allLive().sort());
    expect(await ent.hasBenefit(db, ids.carine!, "epreuve")).toBe(false);
  });

  it("un avantage réservé se ferme aux comptes gratuits et reste aux formules qui l'ont", async () => {
    await free(allLive().filter((k) => k !== "boss"));
    await billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: ["boss"], daily: "50" });
    await billing.updatePlan(db, admin(), schoolPlan, { ...plan({ name: "École", maxStudents: "" }), benefits: [], daily: "" });
    expect(await ent.hasBenefit(db, ids.awa!, "boss")).toBe(false);
    await expect(requireBenefit(ids.awa!, "boss")).rejects.toMatchObject({ status: 402, benefit: "boss" });
    const a = await give("awa", parentPlan), d = await give("dirlo", schoolPlan, schoolId);
    await expect(requireBenefit(ids.awa!, "boss")).resolves.toBeUndefined();
    // Ce qui est gratuit pour tous reste ouvert à l'abonné même décoché dans sa formule.
    expect(await ent.hasBenefit(db, ids.awa!, "sciences")).toBe(true);
    expect(await ent.hasBenefit(db, ids.dan!, "boss")).toBe(false);
    expect(await ent.accessFor(db, ids.awa!)).toMatchObject({ premium: false, limit: 50, subscribed: true });
    expect(await ent.accessFor(db, ids.dan!)).toMatchObject({ premium: true });
    for (const g of [a, d]) await G.revokeAccess(db, admin(), g.id);
  });

  it("une formule limitée compte jusqu'à sa limite, jamais moins que l'offre gratuite", async () => {
    await billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: allLive(), daily: "2" });
    const g = await give("carine", parentPlan);
    expect(await ent.accessFor(db, ids.carine!)).toMatchObject({ limit: 20 });
    await billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: allLive(), daily: "22" });
    const r = await Promise.allSettled(Array.from({ length: 25 }, () => ent.consumeActivity(db, ids.carine!)));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(22);
    expect((r.find((x) => x.status === "rejected") as PromiseRejectedResult).reason).toMatchObject({ limit: 22, subscribed: true });
    await G.revokeAccess(db, admin(), g.id);
  });

  it("Premium a tout, y compris ce qui n'est pas encore en ligne, et ne se règle pas", async () => {
    await billing.updatePlan(db, admin(), premium, { ...plan({ name: "Premium", isActive: false, priceAmount: 0, maxStudents: "" }), benefits: [], daily: "1" });
    const p = await db.subscriptionPlan.findUniqueOrThrow({ where: { id: premium } });
    expect(p.features).toEqual({});
    expect([...offerOf({ isPremium: true, features: Object.fromEntries(BENEFIT_KEYS.map((k) => [k, false])), quotas: { activites: 1 } }).benefits].sort()).toEqual([...BENEFIT_KEYS].sort());
    const g = await give("awa");
    expect([...await ent.benefitsOf(db, ids.awa!)].sort()).toEqual([...BENEFIT_KEYS].sort());
    expect(await ent.hasBenefit(db, ids.awa!, "epreuve")).toBe(true);
    expect(await isOpen("awa")).toBe(true);
    await G.revokeAccess(db, admin(), g.id);
    await expect(db.subscriptionPlan.create({ data: { code: "PREMIUM2", name: "x", audience: "PARENT", priceAmount: 1, interval: "MONTH", features: {}, isPremium: true } })).rejects.toThrow();
  });

  it("pas de vente sans prix ; avantage inconnu ou limite absurde refusés", async () => {
    await expect(billing.updatePlan(db, admin(), premium, plan({ name: "Premium", priceAmount: 0 }))).rejects.toMatchObject({ status: 400 });
    await expect(billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: ["tout"], daily: "" })).rejects.toThrow();
    await expect(billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: ["epreuve"], daily: "" })).rejects.toThrow();
    await expect(billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: [], daily: "-3" })).rejects.toThrow();
  });

  it("celui qui a payé garde ce qu'il a acheté jusqu'à la fin ; un ajout lui profite tout de suite", async () => {
    await free(allLive().filter((k) => k !== "boss" && k !== "sciences"));
    await billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: ["boss"], daily: "" });
    expect((await billing.parentBilling(db, as("maman", "PARENT"))).plans.find((p) => p.id === parentPlan)!.gains).toEqual(["Exercices et parties sans limite par jour", "Combats de boss"]);
    const p = await billing.startCheckout(db, as("maman", "PARENT"), { planId: parentPlan, method: "MANUAL", idempotencyKey: randomUUID(), studentIds: [ids.awa] });
    await billing.adminConfirmManual(db, admin(), p.id, { amount: 3000, note: "reçu 7" });
    await billing.updatePlan(db, admin(), parentPlan, { ...plan(), benefits: ["sciences"], daily: "30" });
    expect(await ent.hasBenefit(db, ids.awa!, "boss")).toBe(true);
    expect(await ent.hasBenefit(db, ids.awa!, "sciences")).toBe(true);
    expect(await ent.accessFor(db, ids.awa!)).toMatchObject({ premium: true, source: "parent" });
    expect(await ent.hasBenefit(db, ids.awa!, "boss", later(40))).toBe(false);
    expect((await billing.commercialStats(db, admin())).active.find((a) => a.plan.id === parentPlan)!.count).toBe(1);
  });
});

describe("fiche et suppression d'un compte", () => {
  it("la fiche montre le payé et l'offert ; supprimer le compte arrête le cadeau", async () => {
    const g = await give("voisine");
    const a = await G.accountAccess(db, admin(), ids.maman!);
    expect(a.paid).toHaveLength(1);
    expect(a.plans[0]).toMatchObject({ isPremium: true });
    expect((await G.accountAccess(db, admin(), ids.voisine!)).grants.map((x) => x.id)).toEqual([g.id]);
    expect((await G.accountAccess(db, admin(), ids.dirlo!)).targets.map((t) => t.value)).toEqual([schoolId, "compte"]);
    expect(await users.deletionPreview(db, admin(), ids.voisine!)).toMatchObject({ gifts: 1 });
    await users.deleteAccount(db, admin(), ids.voisine!, "voisine@exemple.cm");
    expect(await db.accessGrant.count({ where: { id: g.id } })).toBe(0);
  });
});
