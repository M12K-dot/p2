/** Le monde qui dure des Cités Libres, par le vrai service : ce qu'on y laisse reste, et personne n'agit à la place d'un autre. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { CITES_LIBRES, TOUR } from "./cites-joueur";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const M = await import("@/server/univers/cites/monde");
const G = await import("@/server/univers/cites/gestion");
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const F = "cites-libres", SEMAINE = 7 * 86_400, FONDATION = { nom: [3, 4], forme: 1, motif: 2, teinte: 3, spec: 1, devise: 2, appel: null };
// un mardi, pour que les heures qui passent ne changent pas de semaine sans le vouloir
let db: PrismaClient, clock = new Date("2027-01-05T09:00:00Z").getTime(), klass = "";
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000)), teacher = (k: string) => ({ id: u[k]!, roles: ["TEACHER"] }) as never;
const passer = (n = 1) => tick(n * SEMAINE), vue = async (who: string, portee: "niveau" | "classe" = "niveau") => (await M.vueMonde(u[who]!, portee, now()))!;

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } }); await seedUnivers(db);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) { u[k] = (await registerUser(d, { kind: "STUDENT", username: `cite.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } }); }
  for (const k of ["prof", "autre"]) u[k] = (await registerUser(d, { kind: "TEACHER", email: `${k}@cite.cm`, password: "maths2026t", displayName: k })).userId;
  klass = (await db.class.create({ data: { name: "CM2 a", teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(60); forgetPools(); });
/** Une partie jouée juste d'un bout à l'autre, seul. */
const partie = async (who: string, mode: string, o: { good?: boolean; id?: string } = {}) => { const id = o.id ?? (await U.createMatch(u[who]!, { universe: F, mode, access: "SOLO", basket: {}, config: { short: true } }, now())); for (let i = 0; i < 40; i++) { tick(20); if ((await TOUR(db, U, u[who]!, id, o.good ?? true, now, tick)).status === "FINISHED") return id; } throw new Error("partie sans fin"); };

it("fermé tant que l'univers n'est pas ouvert", async () => { await expect(M.vueMonde(u.awa!, "niveau", now())).rejects.toMatchObject({ status: 404 }); await expect(M.rejoindre(u.awa!, "niveau", 0, now())).rejects.toMatchObject({ status: 404 }); expect(await db.freeWorld.count()).toBe(0); expect(await publishUnivers(db, F)).toBe(15); });

describe("habiter le monde", () => {
  it("la première visite fait naître un monde par niveau ; la graine ne part jamais", async () => {
    const a = await vue("awa"), b = await vue("ben"); expect(a.iles).toHaveLength(24); expect(a.semaine).toBe(1); expect(a.moi).toBeNull(); expect(b.guildes.map((g) => g.ens)).toEqual(a.guildes.map((g) => g.ens)); expect(JSON.stringify(a)).not.toMatch(/graine|seed|debut/); expect(await db.freeWorld.count()).toBe(1);
    expect((await vue("kim")).guildes.map((g) => g.ens)).not.toEqual(a.guildes.map((g) => g.ens)); expect(await M.vueMonde(u.kim!, "classe", now())).toBeNull();
  });
  it("fonder, rejoindre, refuser ce qui est pris, et ne changer de cité qu'une fois par semaine", async () => {
    await M.fonder(u.awa!, "niveau", 2, FONDATION, now()); await M.rejoindre(u.ben!, "niveau", 2, now()); let v = await vue("awa");
    expect(v.guildes[2]).toMatchObject({ fondee: true, membres: 2, spec: 1, ens: { nom: [3, 4] } }); expect(v.moi).toMatchObject({ cite: 2, chef: true, demenage: false });
    await expect(M.fonder(u.cid!, "niveau", 2, { ...FONDATION, nom: [1, 1] }, now())).rejects.toMatchObject({ status: 409, message: "Une guilde vient de s'installer dans cette cité." });
    await expect(M.fonder(u.cid!, "niveau", 1, FONDATION, now())).rejects.toMatchObject({ status: 409 }); await expect(M.rejoindre(u.ben!, "niveau", 4, now(), "en")).rejects.toMatchObject({ status: 409, message: "You have already changed cities this week." });
    for (const bad of [{ ...FONDATION, nom: ["Les Rois", 1] }, { ...FONDATION, nom: [99, 1] }, { ...FONDATION, devise: "salut" }, null]) await expect((async () => M.fonder(u.cid!, "niveau", 1, bad, now()))()).rejects.toThrow();
    passer(); await M.rejoindre(u.ben!, "niveau", 4, now()); v = await vue("ben"); expect(v.semaine).toBe(2); expect(v.moi!.cite).toBe(4); expect(v.guildes[2]!.membres).toBe(1);
  });
  it("les compagnons se montrent par leur nom de combattant, jamais leur vrai nom", async () => { const c = await M.compagnons(u.cid!, "niveau", 2, now()); expect(c).toHaveLength(1); expect(c[0]!.chef).toBe(true); expect(JSON.stringify(c)).not.toMatch(/Vrainom|cite\.awa/); expect(JSON.stringify(c)).not.toContain(u.awa); });
  it("seul le responsable change l'enseigne, une fois par semaine ; s'il part, un autre prend la suite", async () => {
    passer(); await M.rejoindre(u.cid!, "niveau", 2, now()); await expect(M.changerEnseigne(u.cid!, "niveau", { ...FONDATION, motif: 7 }, now())).rejects.toMatchObject({ status: 403 }); await expect(M.changerEnseigne(u.dia!, "niveau", FONDATION, now())).rejects.toMatchObject({ status: 409 });
    await M.changerEnseigne(u.awa!, "niveau", { ...FONDATION, motif: 7 }, now()); await expect(M.changerEnseigne(u.awa!, "niveau", { ...FONDATION, motif: 8 }, now())).rejects.toMatchObject({ status: 409 }); passer(); await M.rejoindre(u.awa!, "niveau", 0, now()); expect((await vue("cid")).moi!.chef).toBe(true); expect((await vue("awa")).moi!.chef).toBe(false); passer(); await M.rejoindre(u.awa!, "niveau", 2, now());
  });
  it("une guilde pleine refuse", async () => { await db.appSetting.upsert({ where: { key: M.CLE_REGLAGES }, create: { key: M.CLE_REGLAGES, value: { regles: { members: 3 } } }, update: {} }); await M.rejoindre(u.dia!, "niveau", 2, now()); await expect(M.rejoindre(u.eve!, "niveau", 2, now())).rejects.toMatchObject({ status: 409, message: "Cette guilde est au complet." }); await db.appSetting.delete({ where: { key: M.CLE_REGLAGES } }); });
});

describe("décider ensemble", () => {
  it("un bulletin par décision et par semaine, changé jusqu'à la clôture, secret ; puis la loi entre en vigueur", async () => {
    passer(); const v = await vue("awa"), [x, y] = v.moi!.options.loi; await M.voter(u.awa!, "niveau", "loi", x, now()); await M.voter(u.awa!, "niveau", "loi", y, now()); await M.voter(u.cid!, "niveau", "loi", y, now()); expect(await db.freeBallot.count({ where: { studentId: u.awa!, topic: "loi" } })).toBe(1); expect((await vue("awa")).moi!.bulletins.loi).toBe(y); expect(JSON.stringify((await vue("cid")).guildes)).not.toContain("bulletin");
    passer(); expect((await vue("awa")).guildes[2]!.loi).toBe(y); expect((await vue("awa")).moi!.bulletins.loi).toBeUndefined();
  });
  it("on ne vote que ce qui est proposé à sa cité, et pas sans guilde", async () => { const all = (await vue("awa")).moi!.options.loi, other = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].find((l) => !all.includes(l)); await expect(M.voter(u.awa!, "niveau", "loi", other, now())).rejects.toMatchObject({ status: 409 }); await expect(M.voter(u.eve!, "niveau", "loi", all[0], now())).rejects.toMatchObject({ status: 409, message: "Rejoins d'abord une guilde." }); await expect((async () => M.voter(u.awa!, "niveau", "eleve", 1, now()))()).rejects.toThrow(); });
});

describe("les parties laissent une trace", () => {
  it("une partie réussie entre dans le monde une seule fois ; une partie toute loupee n'y met rien et n'enlève rien", async () => {
    passer(); const was = await vue("awa"), id = await partie("awa", "la-construction-de-ville"), v = await vue("awa"); expect(v.guildes[2]!.pierres.reduce((a, b) => a + b)).toBeGreaterThan(was.guildes[2]!.pierres.reduce((a, b) => a + b)); expect(v.moi!.faits).toBe(1); await U.sync(id, tick(99)); await U.matchView(u.awa!, id, { now: now() }); expect((await vue("awa")).guildes[2]!.pierres).toEqual(v.guildes[2]!.pierres); expect(await db.freeDeed.count({ where: { matchId: id } })).toBe(1); expect(await M.traceDe(u.awa!, id)).toEqual({ k: "fait", portee: "niveau", max: v.moi!.max });
    const loupe = await partie("awa", "la-construction-de-ville", { good: false }); expect((await M.traceDe(u.awa!, loupe))!.k).toBe("rien"); const after = await vue("awa"); expect(after.guildes).toEqual(v.guildes); expect(after.moi!.biens).toEqual(v.moi!.biens); expect(after.moi!.faits).toBe(1);
  }, 120_000);
  it("les biens de l'économie vont dans le stock de l'élève ; il les troque et les donne, jamais plus qu'il n'a", async () => {
    await partie("awa", "l-economie-du-monde"); let v = await vue("awa"); const a = v.moi!.biens.findIndex((n) => n >= 2), b = (a + 1) % 4, n = v.moi!.biens[b]!, t = v.taux[a]![b]!; await M.troquer(u.awa!, "niveau", a, b, now()); v = await vue("awa"); expect(v.moi!.biens[b]).toBe(n + t); const p = v.guildes[2]!.pierres[b]!; await M.verser(u.awa!, "niveau", b, 1, b, now()); v = await vue("awa"); expect(v.guildes[2]!.pierres[b]).toBe(p + 2); expect(v.moi!.biens[b]).toBe(n + t - 1);
    await expect(M.verser(u.awa!, "niveau", b, 10, b, now()).then(() => M.verser(u.awa!, "niveau", b, 10, b, now()))).rejects.toMatchObject({ status: 409 }); await expect(M.verser(u.awa!, "niveau", b, -5, b, now())).rejects.toMatchObject({ status: 409 }); await expect(M.troquer(u.eve!, "niveau", 0, 1, now())).rejects.toMatchObject({ status: 409 });
  }, 60_000);
  it("au-delà de la limite du jour on joue pour le plaisir ; sans guilde, la partie compte pour l'élève, pas pour une cité", async () => {
    passer(); let last = ""; for (let k = 0; k < 5; k++) last = await partie("cid", "les-saisons-du-monde"); expect((await M.traceDe(u.cid!, last))!.k).toBe("plein"); expect(await M.traceDe(u.dia!, last)).toBeNull(); expect(await M.traceDe(u.dia!, "x")).toBeNull(); const v = await vue("cid"); expect(v.moi!.faits).toBe(v.moi!.max); expect(await db.freeDeed.count({ where: { studentId: u.cid!, mode: "les-saisons-du-monde" } })).toBe(5); const libre = await partie("eve", "la-revolution"); expect((await M.traceDe(u.eve!, libre))!.k).toBe("sans"); expect(await db.freeDeed.count({ where: { studentId: u.eve! } })).toBe(0);
  }, 120_000);
  it("la partie se joue sous l'enseigne de sa guilde, sur la vraie carte", async () => { const id = await U.createMatch(u.awa!, { universe: F, mode: "la-conquete-des-territoires", access: "SOLO", basket: {}, config: {} }, now()), w = (await U.matchView(u.awa!, id, { now: now() }))!.world as { ens: { nom: number[] }[]; mine: number }; expect(w.ens[w.mine]!.nom).toEqual([3, 4]); await U.leaveMatch(u.awa!, id, now()); });
});

describe("le temps passe", () => {
  it("deux visites au même instant ne ferment la semaine qu'une fois ; une longue absence n'efface rien", async () => {
    passer(); const before = (await db.freeWorld.findFirstOrThrow({ where: { members: { some: { studentId: u.awa! } } } })).week; const [a, b] = await Promise.all([vue("awa"), vue("cid")]); expect(a.semaine).toBe(b.semaine); expect((await db.freeWorld.findFirstOrThrow({ where: { members: { some: { studentId: u.awa! } } } })).week).toBe(before + 1);
    const was = a.guildes[2]!.pierres; passer(30); const v = await vue("awa"); expect(v.guildes[2]!.pierres.every((n, i) => n >= was[i]!)).toBe(true); expect(v.iles.filter((i) => i.a === 2).length).toBeGreaterThanOrEqual(2); expect(v.semaine).toBeLessThan(a.semaine + 8); expect(v.guildes[2]!.ens.nom).toEqual([3, 4]);
  });
  it("en pause, les dates glissent et rien ne bouge", async () => { const was = await vue("awa"); await G.reglerMondes(u.prof!, { pause: true }); passer(3); const v = await vue("awa"); expect(v.semaine).toBe(was.semaine); expect(v.pause).toBe(true); expect(v.iles).toEqual(was.iles); await G.reglerMondes(u.prof!, {}); await expect(G.reglerMondes(u.prof!, { regles: { perDay: 999 } })).rejects.toMatchObject({ status: 422 }); });
});

describe("le monde d'une classe", () => {
  it("une partie de classe donne une guilde à chacun, et nourrit le monde de la classe, pas celui du niveau", async () => {
    const level = (await vue("awa")).guildes, id = await prof.createClassMatch(teacher("prof"), { classId: klass, universe: F, mode: "les-missions-collectives", basket: {}, config: { short: true } }, now()); for (const k of ["awa", "ben"]) await U.joinClassMatch(u[k]!, id, now()); await U.startMatch(u.prof!, id, now());
    for (let i = 0; i < 30; i++) { tick(20); const v = await TOUR(db, U, u.awa!, id, true, now, tick); if (v.status === "FINISHED") break; if ((await TOUR(db, U, u.ben!, id, true, now, tick)).status === "FINISHED") break; }
    const c = await vue("awa", "classe"); expect(c.moi).not.toBeNull(); expect(c.moi!.cite).not.toBe((await vue("ben", "classe")).moi!.cite); expect(c.moi!.faits).toBe(1); expect(c.moi!.demenage).toBe(true); expect((await vue("awa")).guildes).toEqual(level);
  }, 60_000);
  it("l'enseignant voit ses élèves et leurs cités, pas leurs bulletins ; un autre enseignant ne voit rien", async () => { const g = await G.mondeEnseignant(teacher("prof"), klass, now()); expect(g.eleves.map((e) => e.nom)).toEqual(["Vrainom awa", "Vrainom ben"]); expect(g.eleves[0]!.parties).toBe(1); expect(JSON.stringify(g)).not.toMatch(/bulletin|graine/); await expect(G.mondeEnseignant(teacher("autre"), klass, now())).rejects.toMatchObject({ status: 403 }); await expect(G.mondeEnseignant(teacher("prof"), "pas-un-id", now())).rejects.toMatchObject({ status: 404 }); });
  it("un élève qui quitte la classe n'atteint plus son monde", async () => { await db.classMembership.updateMany({ where: { studentId: u.ben! }, data: { status: "REMOVED" as never } }).catch(() => db.classMembership.deleteMany({ where: { studentId: u.ben! } })); expect(await M.vueMonde(u.ben!, "classe", now())).toBeNull(); await expect(M.rejoindre(u.ben!, "classe", 1, now())).rejects.toMatchObject({ status: 404 }); });
});
it("l'administration voit les mondes et leurs réglages", async () => { const a = await G.adminMondes(); expect(a.total).toBeGreaterThanOrEqual(3); expect(a.champs.length).toBeGreaterThan(10); expect(a.mondes.some((m) => m.classe)).toBe(true); });
it("quinze modes dans la liste", () => expect(CITES_LIBRES).toHaveLength(15));
