/**
 * Les Cent Cartes : chacun des quinze modes joué par le vrai service, sur une vraie base. Seul et à
 * plusieurs, gagné, perdu, quitté puis repris, dans toutes ses variantes. `CARTES=mode1,mode2` en choisit.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, cartes } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { malin } from "./cent-cartes-malin";
import type { Question } from "@/server/univers/basket";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const G = cartes.CENT_CARTES, ALL = Object.keys(cartes.CARTES_ENGINES).map((k) => k.split("/")[1]!), seuls = process.env.CARTES?.split(","), MODES = ALL.filter((m) => !seuls || seuls.includes(m));
let db: PrismaClient, clock = Date.now();
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await seedCep(db); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  // des fiches d'avant les noms anglais, comme en ligne ; un nom réglé à la main n'est pas remplacé
  await seedUnivers(db); await db.playMode.updateMany({ where: { universe: { code: G } }, data: { nameEn: null } }); await db.playMode.updateMany({ where: { code: "le-signal" }, data: { nameEn: "My Signal" } }); await seedUnivers(db);
  expect((await db.playMode.findFirstOrThrow({ where: { code: "le-signal" } })).nameEn).toBe("My Signal");
  expect(await publishUnivers(db, G)).toBe(15);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["tom", "TROISIEME", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `cartes.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
const posee = async (who: string, id: string) => (await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } })).question as unknown as Question & { defi: cartes.Defi };
/** Une réponse fausse, mais bien formée. */
const faux = (d: cartes.Defi) => (d.forme === "cueillir" ? [d.attendu.indexOf(0), ...d.attendu.flatMap((x, i) => (x ? [i] : []))].slice(0, d.n) : d.forme === "signal" ? d.attendu.map((x) => 1 - x) : d.forme === "relier" ? d.attendu.map((x) => (x + 1) % d.lectures.length) : d.attendu.map(() => -1));
/** Des noms de champ, pas des mots de carte : « graine » est aussi une leçon du CM2. */
const SECRET = /"(attendu|correction|retenir|expected|seed|graine|paquet|skill|justes|generator|exerciseId|studentId|userId|bot)":|"bot"|Vrainom/;
async function tour(who: string, id: string, juste: boolean, choix?: unknown): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { expect(JSON.stringify(v)).not.toMatch(SECRET); await U.choose(u[who]!, id, v.turn, choix ?? malin(v), tick()); v = await view(who, id); }
  if (v.step === "answer") {
    const { defi: d } = await posee(who, id); expect(JSON.stringify(v)).not.toMatch(SECRET); expect(v.question).toBeNull();
    if (v.defi!.phase === "regard") {
      expect(v.defi).not.toHaveProperty("lectures"); await expect(U.answer(u[who]!, id, v.turn, cartes.parfait(d), 0, now())).rejects.toThrow(/^Regarde d'abord|^Look at/);
      tick(d.regard!.ms / 1000 + 1); v = await view(who, id); expect(v.defi).not.toHaveProperty("cartes");
    }
    expect(v.defi!.phase).toBe("jeu"); expect(JSON.stringify(v)).not.toMatch(SECRET);
    const out = await U.answer(u[who]!, id, v.turn, juste ? cartes.parfait(d) : faux(d), 0, tick(3));
    if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(juste); expect(out.solution).toEqual(d.correction); v = await view(who, id);
  }
  return v;
}
const ouvre = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; basket?: unknown; config?: unknown } = {}) => U.createMatch(u[who]!, { universe: G, mode, access: o.access ?? "SOLO", basket: o.basket ?? {}, config: { short: true, ...(o.config as object) } }, now());
async function entiere(who: string, mode: string, juste: (i: number) => boolean) { const id = await ouvre(who, mode); let v = await view(who, id); for (let i = 0; i < 40 && v.status === "PLAYING"; i++) { tick(10); v = await tour(who, id, juste(i)); } expect(v.status).toBe("FINISHED"); return { id, v }; }

describe.each(MODES)("%s", (mode) => {
  it("seul : se gagne, paie une seule fois, et chaque réponse compte dans sa leçon", async () => {
    let r = await entiere("dia", mode, () => true); const premiere = r;
    for (let i = 0; i < 9 && !r.v.end!.mine; i++) { tick(60); r = await entiere("dia", mode, () => true); }
    expect(r.v.end!.mine).toBe(true); expect(r.v.end!.stars).toBeGreaterThanOrEqual(2); expect(r.v.end!.xp).toBeGreaterThan(0); expect(r.v.end!.results).toHaveLength(r.v.seats.length); expect(r.v.end!.review.length).toBeGreaterThan(0); expect(r.v.log.at(-1)!.events.length).toBeGreaterThan(0);
    const coups = await db.exerciseAttempt.findMany({ where: { studentId: u.dia!, contextId: premiere.id }, include: { exercise: { select: { status: true, chapterId: true, generator: true } } } }); expect(coups.length).toBeGreaterThanOrEqual(2);
    for (const c of coups) { expect(c.exercise.status).toBe("PUBLISHED"); expect(c.exercise.generator).toBe((c.params as { generator: string }).generator); expect(c.isCorrect).toBe(true); }
    const avance = () => db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }), paies = () => db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } }), p = await avance(), n = await paies();
    await view("dia", r.id); await U.sync(r.id, tick(999)); expect(await paies()).toBe(n); expect((await avance()).points).toBe(p.points); expect(p.items).toContain(mode);
  }, 120_000);
  it("se perd en se trompant à chaque fois, et ne coûte rien", async () => { const { v } = await entiere("eve", mode, () => false); expect(v.end!.mine).toBe(false); expect(v.end!.stars).toBe(0); expect(v.end!.score).toBeGreaterThanOrEqual(0); }, 60_000);
  it("à trois élèves : chacun joue, l'un disparaît, un guerrier tient sa place, il revient et finit", async () => {
    const id = await ouvre("awa", mode, { access: "CODE", config: { seconds: 90 } }), code = (await view("awa", id)).code!;
    for (const k of ["ben", "cid"]) await U.joinByCode(u[k]!, code, now()); await U.startMatch(u.awa!, id, now());
    let a = await view("awa", id); expect(a.status).toBe("PLAYING"); expect(a.until).not.toBeNull(); expect(a.seats.filter((s) => s.me)).toHaveLength(1);
    a = await tour("awa", id, true); expect([a.turn, a.step]).toEqual([1, "wait"]);
    await tour("ben", id, true); expect((await tour("cid", id, true)).turn).toBe(2);
    for (let i = 0; i < 2 && a.status === "PLAYING"; i++) { await tour("awa", id, i % 2 === 0); await tour("cid", id, i % 2 === 1); tick(115); a = await view("awa", id); }
    if (a.status === "PLAYING") {
      const b = await view("ben", id); if (b.step !== "out") expect(b.relayed).toBe(true); expect((await view("ben", id, true)).relayed).toBe(false);
      for (let i = 0; i < 50; i++) { tick(5); let vit = false; for (const k of ["awa", "ben", "cid"]) vit = (await tour(k, id, (i + k.length) % 4 !== 0)).status === "PLAYING"; if (!vit) break; tick(115); }
    }
    expect((await view("ben", id)).status).toBe("FINISHED"); expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(3);
  }, 120_000);
  it("quitter puis reprendre, même au milieu d'un défi ; quitter pour de bon la ferme", async () => {
    /* partie longue : une courte peut se gagner en deux manches */ const id = await ouvre("cid", mode, { config: { short: false } }); await tour("cid", id, true); let la = await view("cid", id); await U.choose(u.cid!, id, la.turn, malin(la), tick()); la = await view("cid", id); tick(3_600); const encore = await view("cid", id, true); expect([encore.turn, encore.step]).toEqual([la.turn, "answer"]); expect(encore.defi!.phase).toBe("jeu"); expect(encore.world).toEqual(la.world); const suite = await tour("cid", id, true); if (suite.step === "out" || suite.status === "FINISHED") expect(suite.turn).toBeGreaterThan(la.turn); else expect(suite.turn).toBe(la.turn + 1);
    expect((await cat.universeHub(u.cid!, G, now())).live.map((l) => l.id)).toContain(id); await U.leaveMatch(u.cid!, id, tick()); expect((await db.match.findUniqueOrThrow({ where: { id } })).status).toBe("CANCELLED");
  }, 60_000);
  it("toutes les variantes, courtes et longues, posées ou non ; en Troisième et en anglais", async () => {
    for (const variant of ENGINES[`${G}/${mode}`]!.variants) for (const short of [true, false]) { const id = await ouvre("cid", mode, { config: { variant, short, calme: short } }), v = await tour("cid", id, true); expect([v.variant, v.turn, v.calme ?? false]).toEqual([variant, 2, short]); await U.leaveMatch(u.cid!, id, tick(5)); }
    const t = await ouvre("tom", mode, { basket: { difficulty: 3 } }); expect((await tour("tom", t, true)).turn).toBe(2);
    const k = await U.createMatch(u.kim!, { universe: G, mode, access: "SOLO", basket: {}, config: {} }, now(), "en"), v = (await U.matchView(u.kim!, k, { now: now(), lang: "en" }))!; expect(v.modeName).not.toMatch(/é|è|^L[ae] /); expect((await tour("kim", k, true)).turn).toBe(2);
  }, 60_000);
  it("un choix absurde est refusé avec une phrase, et ne coûte rien ; une réponse mal formée aussi", async () => {
    const id = await ouvre("eve", mode), v = await view("eve", id);
    for (const c of [null, {}, { taille: 99 }, { natte: -5 }, { n: 1e9 }, "x", { garde: 0.5 }, { carte: 0, cible: 9 }]) { const e = await U.choose(u.eve!, id, v.turn, c, tick()).then(() => null, (x: Error) => x); expect(e, JSON.stringify(c)).not.toBeNull(); expect(e!.message).toMatch(/^[A-ZÀ-Ý].{12,}\.$/); }
    const w = await view("eve", id); expect([w.turn, w.step]).toEqual([v.turn, "choose"]); expect(w.world).toEqual(v.world);
    await U.choose(u.eve!, id, v.turn, malin(v), tick()); tick(200); for (const r of [null, {}, "a", [], [999], [0.5]]) expect(await U.answer(u.eve!, id, v.turn, r, 0, now()), JSON.stringify(r)).toHaveProperty("unreadable"); expect((await view("eve", id)).step).toBe("answer"); await U.leaveMatch(u.eve!, id, tick());
  }, 30_000);
});

if (!seuls) describe("le hall, le second regard et les secrets", () => {
  it("quinze modes, puis les récompenses et le rang ; rien avant l'ouverture", async () => {
    const h = await cat.universeHub(u.dia!, G, now()); expect(h.modes).toHaveLength(15); expect(h.items).toHaveLength(15); expect(h.points).toBeGreaterThan(0); expect(h.modes.every((m) => m.won > 0 && m.stars > 0)).toBe(true);
    const en = await cat.universeHub(u.kim!, G, now(), "en"); expect(en.name).toBe("The Hundred Cards"); expect(en.modes.find((m) => m.code === "le-grand-karuta")!.name).toBe("The Grand Karuta");
    await db.universe.update({ where: { code: G }, data: { status: "DRAFT" } }); await expect(cat.universeHub(u.dia!, G, now())).rejects.toThrow(); await expect(ouvre("dia", "le-signal")).rejects.toThrow(); await db.universe.update({ where: { code: G }, data: { status: "PUBLISHED" } });
  }, 60_000);
  it("revoir les cartes : une seule fois, plus court, et la manche compte pour moitié", async () => {
    const id = await ouvre("awa", "la-carte-manquante"), v = await view("awa", id); await U.choose(u.awa!, id, v.turn, { taille: 2 }, tick()); const { defi } = await posee("awa", id); tick(defi.regard!.ms / 1000 + 1);
    expect((await view("awa", id)).defi).toMatchObject({ phase: "jeu", revoir: true }); await U.revoir(u.awa!, id, v.turn, now()); const w = await view("awa", id); expect(w.defi!.phase).toBe("regard"); expect((w.defi as { ms: number }).ms).toBeLessThan(defi.regard!.ms);
    await expect(U.revoir(u.awa!, id, v.turn, now())).rejects.toThrow("déjà revu"); tick(defi.regard!.ms / 1000); expect((await view("awa", id)).defi).toMatchObject({ phase: "jeu", revoir: false, revu: true });
    await U.answer(u.awa!, id, v.turn, cartes.parfait(defi), 0, tick()); expect(((await view("awa", id)).world as cartes.ManquanteView).score[0]).toBe(3);
  }, 60_000);
  it("la vitesse se mesure sur le serveur, sans compter le regard", async () => {
    const id = await ouvre("awa", "le-duel-de-reflexes", { access: "CODE", config: { seconds: 0 } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now()); const v = await view("awa", id), { defi } = await (async () => { await U.choose(u.awa!, id, v.turn, { garde: 0 }, now()); await U.choose(u.ben!, id, v.turn, { garde: 0 }, now()); return posee("awa", id); })();
    await U.answer(u.ben!, id, v.turn, cartes.parfait(defi), 0, tick(2)); await U.answer(u.awa!, id, v.turn, cartes.parfait(defi), 0, tick(5)); expect(((await view("awa", id)).world as cartes.DuelView).pris).toEqual([0, 1]);
  }, 60_000);
  it("le choix des matières est respecté, et la partie dit quand elle a dû prendre d'autres cartes", async () => {
    const matiere = (await cat.universeHub(u.dia!, G, now())), cm2 = await db.chapter.findMany({ where: { status: "PUBLISHED", academicLevel: { code: "CM2" } }, select: { id: true, subject: { select: { code: true } } } }), codes = [...new Set(cm2.map((c) => c.subject.code))]; expect(matiere).toBeTruthy(); expect(codes.length).toBeGreaterThan(3);
    for (const s of codes) { const id = await ouvre("dia", "la-carte-manquante", { basket: { subjects: [s] } }), v = await view("dia", id); await U.choose(u.dia!, id, 1, { taille: 0 }, tick()); if (!v.large) expect((await posee("dia", id)).subject).toBe(s); await U.leaveMatch(u.dia!, id, tick(5)); }
    let larges = 0; for (const c of cm2.slice(0, 12)) { const id = await ouvre("dia", "le-grand-karuta", { basket: { chapters: [c.id] } }).catch(() => null); if (!id) continue; larges += Number((await view("dia", id)).large ?? false); await U.leaveMatch(u.dia!, id, tick(5)); } expect(larges).toBeGreaterThan(0);
  }, 120_000);
  it("en classe : l'enseignant ouvre, règle le temps posé, suit et arrête", async () => {
    const role = await db.role.findUniqueOrThrow({ where: { code: "TEACHER" } }), p = await db.user.create({ data: { username: "cartes.prof", passwordHash: "x", roles: { create: { roleId: role.id } }, profile: { create: { displayName: "Prof" } }, teacher: { create: {} } } }), c = await db.class.create({ data: { name: "CM2 A", teacherId: p.id, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben", "cid"].map((k) => ({ studentId: u[k]!, status: "ACTIVE" as const })) } } }), acteur = { id: p.id, roles: ["TEACHER" as const] };
    expect((await prof.openModes()).filter((m) => m.universe === G)).toHaveLength(15);
    const id = await prof.createClassMatch(acteur, { classId: c.id, universe: G, mode: "le-memo-collectif", basket: {}, config: { short: true, calme: true, seconds: 0 } }, now()); for (const k of ["awa", "ben", "cid"]) await U.joinClassMatch(u[k]!, id, now()); await U.startMatch(p.id, id, now());
    let v = await view("awa", id); expect(v.calme).toBe(true); for (let i = 0; i < 20 && v.status === "PLAYING"; i++) { tick(5); await tour("awa", id, true); await tour("ben", id, i % 2 === 0); v = await tour("cid", id, true); } expect(v.status).toBe("FINISHED");
    const r = await prof.matchReport(acteur, id); expect(JSON.stringify(r)).toContain("Vrainom awa"); await expect(prof.createClassMatch(acteur, { classId: c.id, universe: G, mode: "le-signal", basket: {}, config: { variant: "triche" } }, now())).rejects.toThrow();
  }, 90_000);
  it("la partie d'un autre est introuvable, et on ne revoit pas ses cartes", async () => { const id = await ouvre("awa", "la-carte-manquante"); await expect(U.matchView(u.ben!, id, { now: now() })).rejects.toThrow(); await expect(U.choose(u.ben!, id, 1, { taille: 0 }, tick())).rejects.toThrow(); await expect(U.revoir(u.ben!, id, 1, now())).rejects.toThrow(); }, 30_000);
});
