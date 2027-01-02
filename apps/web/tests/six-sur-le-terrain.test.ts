/**
 * Six sur le Terrain : chacun des quinze modes joué par le vrai service, sur une vraie base. Seul et à
 * plusieurs, gagné, perdu, quitté puis repris, dans toutes ses variantes. `SIX=mode1,mode2` en choisit, `SIX=hangar` le reste.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, generate, six } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { malin } from "./six-malin";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const { forgetPools } = await import("@/server/univers/basket");

const G = "six-sur-le-terrain", ALL = Object.keys(six.SIX_ENGINES).map((k) => k.split("/")[1]!), seuls = process.env.SIX?.split(","), MODES = ALL.filter((m) => !seuls || seuls.includes(m));
let db: PrismaClient, clock = Date.now();
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await seedCep(db); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  // des fiches d'avant les noms anglais, comme en ligne
  await seedUnivers(db); await db.playMode.updateMany({ where: { universe: { code: G } }, data: { nameEn: null } }); await db.playMode.updateMany({ where: { code: "le-blocage" }, data: { nameEn: "My Wall" } }); await seedUnivers(db);
  expect((await db.playMode.findFirstOrThrow({ where: { code: "le-blocage" } })).nameEn).toBe("My Wall"); // un nom réglé à la main n'est pas remplacé
  expect(await publishUnivers(db, G)).toBe(15);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["tom", "TROISIEME", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `six.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
type Q = { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3; subject: string };
const posee = async (who: string, id: string) => (await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } })).question as unknown as Q;
/** Toute leçon montrée l'est avec sa propre matière : le couple doit exister dans le programme. */
let lecons: Set<string> | undefined, vues = 0;
async function couples(monde: unknown) {
  lecons ??= new Set((await db.chapter.findMany({ select: { title: true, subject: { select: { code: true } } } })).map((c) => `${c.title} / ${c.subject.code}`));
  const voir = (x: unknown): void => { if (!x || typeof x !== "object") return; const o = x as { topic?: unknown; subject?: unknown }; if (typeof o.topic === "string" && o.topic && typeof o.subject === "string") { vues++; expect(lecons).toContain(`${o.topic} / ${o.subject}`); } Object.values(x).forEach(voir); };
  voir(monde);
}
async function tour(who: string, id: string, juste: boolean, choix?: unknown): Promise<V> {
  let v = await view(who, id); await couples(v.world);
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
    expect(vues).toBeGreaterThan(0); vues = 0;
    expect(r.v.end!.mine).toBe(true); expect(r.v.end!.stars).toBeGreaterThanOrEqual(1); expect(r.v.end!.xp).toBeGreaterThan(0); expect(r.v.end!.results).toHaveLength(r.v.seats.length); expect(r.v.end!.review.length).toBeGreaterThan(0); expect(r.v.log.at(-1)!.events.length).toBeGreaterThan(0);
    const posees = await db.matchTurn.findMany({ where: { matchId: premiere.id, question: { not: { equals: null } } as never } }); expect(posees.length).toBeGreaterThanOrEqual(3); const matieres = new Set(posees.map((t) => (t.question as { subject: string }).subject)).size;
    // qui couvre une matière ne répond que sur elle ; partout ailleurs, plusieurs matières se mêlent
    if (mode === "le-match-multidisciplinaire") expect(matieres).toBe(1); else if (mode !== "les-six-roles") expect(matieres).toBeGreaterThanOrEqual(2);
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
    for (const c of [null, {}, { poste: 9 }, { zone: -1, risque: 9, garde: 0 }, { vague: 3 }, "x", { geste: "voler" }, { signes: ["bonjour"] }, { signes: "écris-moi" }, { couloir: 1.5 }, { jeu: 44 }, { joue: 7 }]) { const e = await U.choose(u.eve!, id, v.turn, c, tick()).then(() => null, (x: Error) => x); expect(e, JSON.stringify(c)).not.toBeNull(); expect(e!.message).toMatch(/^[A-ZÀ-Ý].{12,}\.$/); }
    const w = await view("eve", id); expect([w.turn, w.step]).toEqual([v.turn, "choose"]); expect(w.world).toEqual(v.world); await U.leaveMatch(u.eve!, id, tick());
  }, 30_000);
});

if (!seuls || seuls.includes("hangar")) describe("le Hangar et les secrets", () => {
  const a2 = async (mode: string, config: object = {}) => { const id = await ouvre("awa", mode, { access: "CODE", config: { seconds: 0, ...config } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now()); return id; };
  it("quinze modes, puis les écussons et le rang de l'élève ; rien avant l'ouverture", async () => {
    if (seuls) for (const m of ALL) for (let i = 0, r = false; i < 10 && !r; i++) { tick(60); r = Boolean((await entiere("dia", m, () => true)).v.end!.mine); } // seul, ce bloc n'a pas les parties des modes
    const h = await cat.universeHub(u.dia!, G, now()); expect(h.modes).toHaveLength(15); for (const m of ALL) expect(h.items).toContain(m); expect(h.points).toBeGreaterThan(0); expect(h.rank).toBeGreaterThan(0); expect(h.modes.every((m) => m.won > 0 && m.stars > 0)).toBe(true);
    const en = await cat.universeHub(u.kim!, G, now(), "en"); expect(en.name).toBe(six.SIX_EN[G]); expect(en.modes.find((m) => m.code === "la-rotation")!.name).toBe(six.SIX_EN[`${G}/la-rotation`]);
    await db.universe.update({ where: { code: G }, data: { status: "DRAFT" } }); await expect(cat.universeHub(u.dia!, G, now())).rejects.toThrow(); await expect(ouvre("dia", "la-rotation")).rejects.toThrow(); await db.universe.update({ where: { code: G }, data: { status: "PUBLISHED" } });
  }, 60_000);
  it("le passe aveugle : l'énoncé et la bonne réponse ne partent jamais avant l'heure, puis sont montrés aux deux", async () => {
    const id = await a2("le-passe-aveugle", { short: true }), A = async (k: string) => (await view(k, id)), W = (v: V) => v.world as six.AveugleView; let a = await A("awa"), b = await A("ben"); const ma = W(a).lis!, sa = W(b).lis!; expect(ma.texte).not.toBe(sa.texte);
    expect(W(a).lis!.reponses.length).toBeGreaterThanOrEqual(2); expect(W(a).permis.length).toBeGreaterThan(0); expect(JSON.stringify(a)).not.toContain(JSON.stringify(sa.texte).slice(1, -1)); expect(JSON.stringify([a.world, b.world])).not.toMatch(/"bon":/);
    await tour("awa", id, true, { signes: W(a).permis.slice(0, 1) }); await tour("ben", id, false, { signes: W(b).permis.slice(0, 1) }); a = await A("awa"); b = await A("ben"); expect([W(a).phase, W(b).phase]).toEqual(["frappe", "frappe"]);
    // ben a raté : ses signes ne sont pas partis ; ceux d'awa, oui. Ni l'un ni l'autre ne lit l'énoncé du partenaire.
    expect(W(a).recus).toBeNull(); expect(W(b).recus).toHaveLength(1); expect(JSON.stringify(a.world)).not.toContain(JSON.stringify(sa.texte).slice(1, -1)); expect(JSON.stringify(b.world)).not.toContain(JSON.stringify(ma.texte).slice(1, -1)); expect(JSON.stringify([a.world, b.world])).not.toMatch(/"bon":/);
    await U.choose(u.awa!, id, a.turn, { frappe: 0 }, tick()); await U.choose(u.ben!, id, b.turn, { frappe: 0 }, tick()); a = await A("awa"); expect(W(a).hier.map((x) => x.texte).sort()).toEqual([ma.texte, sa.texte].sort()); for (const x of W(a).hier) expect(x.reponses[x.bon]).toBeTruthy();
  }, 60_000);
  it("le coach seul a les notes ; le choix d'un adversaire reste caché jusqu'à l'échange", async () => {
    const id = await ouvre("awa", "le-coach"), v = await view("awa", id), w = v.world as six.CoachView; expect(w.role).toBe("joueur"); expect(w.notes).toEqual([]); expect(w.hier).toBeNull(); expect(JSON.stringify(v.world)).not.toMatch(/"mur":\[\[/);
    const b = await a2("le-blocage"), m = await view("awa", b); await U.choose(u.awa!, b, m.turn, { carte: 0, bloc: 1 }, tick()); const f = await view("ben", b); expect(f.picks.filter((p) => p.seat === m.me)).toEqual([]); expect(JSON.stringify(f.world)).not.toMatch(/"bloc":/);
  }, 60_000);
  it("la rivalité se souvient du dernier match entre les deux mêmes équipes, et garde leurs noms", async () => {
    const joue = async () => { const id = await a2("le-match-de-rivalite", { short: true }), v0 = (await view("awa", id)).world as six.RivaliteView; for (let i = 0; i < 20; i++) { tick(20); const v = await tour("awa", id, true, { jeu: 0 }); if (v.status !== "PLAYING") break; await tour("ben", id, false, { jeu: 1 }); } expect((await view("awa", id)).status).toBe("FINISHED"); return v0; };
    const un = await joue(); expect(un.histoire.rencontres).toBe(0); tick(600); const deux = await joue(); expect(deux.histoire.rencontres).toBe(1); expect(deux.histoire.gagnees).toEqual([1, 0]); expect(deux.nom).toEqual(un.nom); expect(deux.carnet[0][0]).toBeGreaterThan(0); expect(deux.points[1]).toBe(2);
  }, 90_000);
  it("le championnat montre des villes, jamais une école ni un vrai nom", async () => { const id = await a2("le-championnat-national"), v = await view("awa", id); expect((v.world as six.ChampionnatView).equipes).toHaveLength(8); expect(JSON.stringify(v)).not.toMatch(/Vrainom|school|ecole|address|six\.(awa|ben)/i); }, 30_000);
  it("la partie d'un autre est introuvable, même avec son numéro", async () => { const id = await ouvre("awa", "la-rotation"); await expect(U.matchView(u.ben!, id, { now: now() })).rejects.toThrow(); await expect(U.choose(u.ben!, id, 1, { geste: "frappe" }, tick())).rejects.toThrow(); }, 30_000);
});
