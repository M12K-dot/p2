/**
 * Le Grand Comptoir : chacun des quinze modes joué par le vrai service, sur une vraie base. Seul et à
 * plusieurs, gagné, perdu, quitté puis repris, dans toutes ses variantes. `COMPTOIR=mode1,mode2` en choisit.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, comptoir, generate } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { malin } from "./grand-comptoir-malin";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const { forgetPools } = await import("@/server/univers/basket");

const G = "grand-comptoir", ALL = Object.keys(comptoir.COMPTOIR_ENGINES).map((k) => k.split("/")[1]!), seuls = process.env.COMPTOIR?.split(","), MODES = ALL.filter((m) => !seuls || seuls.includes(m));
let db: PrismaClient, clock = Date.now();
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await seedCep(db); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  // des fiches d'avant les noms anglais, comme en ligne
  await seedUnivers(db); await db.playMode.updateMany({ where: { universe: { code: G } }, data: { nameEn: null } }); await db.playMode.updateMany({ where: { code: "la-banque" }, data: { nameEn: "My Bank" } }); await seedUnivers(db);
  expect((await db.playMode.findFirstOrThrow({ where: { code: "la-banque" } })).nameEn).toBe("My Bank"); // un nom réglé à la main n'est pas remplacé
  expect(await publishUnivers(db, G)).toBe(15);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["tom", "TROISIEME", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `comptoir.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
type Q = { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3; subject: string };
const posee = async (who: string, id: string) => (await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } })).question as unknown as Q;
async function tour(who: string, id: string, juste: boolean, choix?: unknown): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { await U.choose(u[who]!, id, v.turn, choix ?? malin(v), tick()); v = await view(who, id); }
  if (v.step === "answer") {
    const q = await posee(who, id), brut = JSON.stringify(v);
    expect(brut).not.toMatch(/"solution"|"expected"|"seed"|Vrainom/); // rien de la réponse ne part avant la correction, ni aucun vrai nom
    const out = await U.answer(u[who]!, id, v.turn, answerTo(q.generator, q.seed, q.difficulty, juste), 0, tick());
    if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(juste); v = await view(who, id);
  }
  return v;
}
const ouvre = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; basket?: unknown; config?: unknown } = {}) => U.createMatch(u[who]!, { universe: G, mode, access: o.access ?? "SOLO", basket: o.basket ?? {}, config: { short: true, ...(o.config as object) } }, now());
async function entiere(who: string, mode: string, juste: (i: number) => boolean) { const id = await ouvre(who, mode); let v = await view(who, id); for (let i = 0; i < 60 && v.status === "PLAYING"; i++) { tick(30); v = await tour(who, id, juste(i)); } expect(v.status).toBe("FINISHED"); return { id, v }; }

describe.each(MODES)("%s", (mode) => {
  it("seul : se gagne, paie une seule fois, pose des questions de plusieurs matières", async () => {
    let r = await entiere("dia", mode, () => true); const premiere = r;
    for (let i = 0; i < 9 && !r.v.end!.mine; i++) { tick(60); r = await entiere("dia", mode, () => true); }
    expect(r.v.end!.mine).toBe(true); expect(r.v.end!.stars).toBeGreaterThanOrEqual(1); expect(r.v.end!.xp).toBeGreaterThan(0); expect(r.v.end!.results).toHaveLength(r.v.seats.length); expect(r.v.end!.review.length).toBeGreaterThan(0); expect(r.v.log.at(-1)!.events.length).toBeGreaterThan(0);
    const posees = await db.matchTurn.findMany({ where: { matchId: premiere.id, question: { not: { equals: null } } as never } }); expect(posees.length).toBeGreaterThanOrEqual(3); expect(new Set(posees.map((t) => (t.question as { subject: string }).subject)).size).toBeGreaterThanOrEqual(2);
    const avance = () => db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }), paies = () => db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } }), p = await avance(), n = await paies();
    await view("dia", r.id); await U.sync(r.id, tick(999)); expect(await paies()).toBe(n); expect((await avance()).points).toBe(p.points); expect(p.items).toContain(mode);
  }, 120_000);
  it("se perd en se trompant à chaque fois, sans rien prendre ni rien rapporter", async () => { const { v } = await entiere("eve", mode, () => false); expect(v.end!.mine).toBe(false); expect(v.end!.stars).toBe(0); }, 60_000);
  it("à trois élèves : chacun joue, l'un disparaît, un guerrier tient sa place, il revient et finit", async () => {
    const id = await ouvre("awa", mode, { access: "CODE", config: { seconds: 90 } }), code = (await view("awa", id)).code!;
    for (const k of ["ben", "cid"]) await U.joinByCode(u[k]!, code, now()); await U.startMatch(u.awa!, id, now());
    let a = await view("awa", id); expect(a.status).toBe("PLAYING"); expect(a.until).not.toBeNull(); expect(a.seats.filter((s) => s.me)).toHaveLength(1);
    a = await tour("awa", id, true); expect([a.turn, a.step]).toEqual([1, "wait"]);
    await tour("ben", id, true); expect((await tour("cid", id, true)).turn).toBe(2);
    for (let i = 0; i < 2 && a.status === "PLAYING"; i++) { await tour("awa", id, i % 2 === 0); await tour("cid", id, i % 2 === 1); tick(115); a = await view("awa", id); }
    if (a.status === "PLAYING") {
      const b = await view("ben", id); if (b.step !== "out") expect(b.relayed).toBe(true); expect((await view("ben", id, true)).relayed).toBe(false);
      for (let i = 0; i < 50; i++) { tick(20); let vit = false; for (const k of ["awa", "ben", "cid"]) vit = (await tour(k, id, (i + k.length) % 4 !== 0)).status === "PLAYING"; if (!vit) break; tick(115); }
    }
    expect((await view("ben", id)).status).toBe("FINISHED"); expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(3);
  }, 120_000);
  it("quitter puis reprendre : la partie attend ; quitter pour de bon la ferme", async () => {
    const id = await ouvre("cid", mode); await tour("cid", id, true); const la = await view("cid", id); tick(86_400); const encore = await view("cid", id, true); expect([encore.turn, encore.status]).toEqual([la.turn, la.status]); expect(encore.world).toEqual(la.world);
    expect((await cat.universeHub(u.cid!, G, now())).live.map((l) => l.id)).toContain(id); await U.leaveMatch(u.cid!, id, tick()); expect((await db.match.findUniqueOrThrow({ where: { id } })).status).toBe("CANCELLED");
  }, 60_000);
  it("toutes les variantes, courtes et longues ; en Troisième et en anglais", async () => {
    for (const variant of ENGINES[`${G}/${mode}`]!.variants) for (const short of [true, false]) { const id = await ouvre("cid", mode, { config: { variant, short } }), v = await tour("cid", id, true); expect([v.variant, v.turn]).toEqual([variant, 2]); await U.leaveMatch(u.cid!, id, tick(5)); }
    const t = await ouvre("tom", mode); expect((await tour("tom", t, true)).turn).toBe(2);
    const k = await U.createMatch(u.kim!, { universe: G, mode, access: "SOLO", basket: {}, config: {} }, now(), "en"), v = (await U.matchView(u.kim!, k, { now: now(), lang: "en" }))!; expect(v.modeName).not.toMatch(/é|è|^L[ae] /); expect((await tour("kim", k, true)).turn).toBe(2);
  }, 60_000);
  it("un choix absurde est refusé avec une phrase, et ne coûte rien", async () => {
    const id = await ouvre("eve", mode), v = await view("eve", id);
    for (const c of [null, {}, { etal: 99 }, { mise: -5 }, { mise: 1e9 }, "x", { t: 0.5 }, { banque: 0, somme: 9 }]) { const e = await U.choose(u.eve!, id, v.turn, c, tick()).then(() => null, (x: Error) => x); expect(e, JSON.stringify(c)).not.toBeNull(); expect(e!.message).toMatch(/^[A-ZÀ-Ý].{12,}\.$/); }
    const w = await view("eve", id); expect([w.turn, w.step]).toEqual([v.turn, "choose"]); expect(w.world).toEqual(v.world); await U.leaveMatch(u.eve!, id, tick());
  }, 30_000);
});

if (!seuls) describe("le hall et les secrets", () => {
  it("quinze modes, puis les poinçons et le rang de l'élève ; rien avant l'ouverture", async () => {
    const h = await cat.universeHub(u.dia!, G, now()); expect(h.modes).toHaveLength(15); expect(h.items).toHaveLength(15); expect(h.points).toBeGreaterThan(0); expect(h.rank).toBeGreaterThan(0); expect(h.modes.every((m) => m.won > 0 && m.stars > 0)).toBe(true);
    const en = await cat.universeHub(u.kim!, G, now(), "en"); expect(en.name).toBe("The Great Trading House"); expect(en.modes.find((m) => m.code === "la-dette")!.name).toBe("The Debt");
    await db.universe.update({ where: { code: G }, data: { status: "DRAFT" } }); await expect(cat.universeHub(u.dia!, G, now())).rejects.toThrow(); await expect(ouvre("dia", "la-dette")).rejects.toThrow(); await db.universe.update({ where: { code: G }, data: { status: "PUBLISHED" } });
  }, 60_000);
  it("la mise d'une vente, la difficulté d'une caisse et la valeur des caisses du marché noir restent secrètes", async () => {
    const id = await ouvre("awa", "la-vente-aux-encheres", { access: "CODE", config: { seconds: 0 } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
    const v = await view("awa", id); await U.choose(u.awa!, id, v.turn, { mise: 37 }, tick()); const b = await view("ben", id); expect(JSON.stringify([b.world, b.picks])).not.toContain("37"); expect((b.world as comptoir.VenteView).lot.dur).toBeNull();
    const n = await view("awa", await ouvre("awa", "le-marche-noir")); expect(JSON.stringify(n.world)).not.toMatch(/"(valeurs|vrai)":(\[|true|false)/);
    const c = await view("awa", await ouvre("awa", "le-contrat-dangereux")); expect(JSON.stringify(c.world)).not.toMatch(/"(piege|juste|faux)":(?!null|\[\])/);
  }, 60_000);
  it("la partie d'un autre est introuvable, même avec son numéro", async () => { const id = await ouvre("awa", "la-dette"); await expect(U.matchView(u.ben!, id, { now: now() })).rejects.toThrow(); await expect(U.choose(u.ben!, id, 1, { pas: 1 }, tick())).rejects.toThrow(); }, 30_000);
});
