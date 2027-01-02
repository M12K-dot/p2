/** Les Cités Libres : chaque mode joué par le vrai service, gagné, perdu, quitté puis repris, à deux et en classe. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, type generate } from "@p2/pedagogy";
import { cites } from "@p2/pedagogy/client";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { coup, toucher } from "./cites-joueur";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { citesEn, citesFr } from "@/i18n/cites";
import { champs, fresh, sujetDe } from "@/components/univers/cites-libres/choix";
import { dire, etat, matiere, tableau } from "@/components/univers/cites-libres/lecture";
import { hud, narrate } from "@/components/univers/cites-libres/recit";
import { VUES } from "@p2/game/src/cites-libres/vues";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const F = "cites-libres", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).map((k) => k.split("/")[1]!), TEAMS = MODES.filter((m) => ENGINES[`${F}/${m}`]!.teams);
let db: PrismaClient, clock = Date.now(), klass = "";
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000)), boss = () => ({ id: u.prof!, roles: ["TEACHER"], schoolIds: [] }) as never;

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db); await publishUnivers(db, F);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `pont.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "pont@ex.cm", password: "maths2026t", displayName: "prof" })).userId;
  klass = (await db.class.create({ data: { name: "CM2 a", teacherId: u.prof, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false, lang: "fr" | "en" = "fr") => (await U.matchView(u[who]!, id, { now: now(), open, lang }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Tout ce que la page écrit d'une vue, dans les deux langues : chaque choix, l'état, les scores, le récit. Aucun trou. */
function reads(v: V) {
  for (const b of [citesFr, citesEn]) {
    const d = v.step === "choose" ? fresh(v) : {}, said = [...hud(v, b), ...etat(v, b), ...v.log.flatMap((l) => narrate(v, l.events, b))];
    if (v.me !== null) for (const c of champs(v, d)) { expect(b.champs[c.cle], c.cle).toBeTruthy(); for (const o of c.options) { const x = dire(v, c.cle, o.val, d, b); said.push(x.t); if (x.note) said.push(x.note); expect(x.t.length).toBeGreaterThan(0); } }
    const q = sujetDe(v, d); if (q) said.push(matiere(v, q), q.topic); for (const x of said) expect(x).not.toMatch(/undefined|NaN|null|\[object/);
    const t = tableau(v); if (t) expect(t.scores.every((n) => Number.isFinite(n))).toBe(true);
  }
}
/** Le choix d'un bon joueur, fait avec les mêmes boutons que la page. */
const bon = async (id: string, v: V) => toucher(v, await coup(db, id, v));
/** De rares questions n'ont pas de mauvaise réponse connue de l'outil d'essai : on répond alors juste. */
async function reply(who: string, id: string, good: boolean): Promise<{ a: unknown; good: boolean }> {
  const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
  try { return { a: answerTo(q.generator, q.seed, q.difficulty, good), good }; } catch { return { a: answerTo(q.generator, q.seed, q.difficulty, true), good: true }; }
}
async function turn(who: string, id: string, good: boolean): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { await U.choose(u[who]!, id, v.turn, await bon(id, v), tick()); v = await view(who, id); }
  if (v.step === "answer") { const said = await reply(who, id, good), out = await U.answer(u[who]!, id, v.turn, said.a, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(said.good); v = await view(who, id); }
  reads(v); return v;
}
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: object } = {}) => U.createMatch(u[who]!, { universe: F, mode, access: o.access ?? "SOLO", basket: {}, config: { short: true, ...o.config } }, now());
async function play(who: string, id: string, good: (i: number) => boolean): Promise<V> { let v = await view(who, id); for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good(i)); if (v.step === "out" || v.step === "wait") { tick(200); await U.sync(id, now()); v = await view(who, id); } } return v; }

it("fiches : quinze modes, noms dans les deux langues, textes et dessins pour chaque mode", async () => {
  expect(MODES).toHaveLength(15); const p = await cat.portals(u.awa!); expect(p.map((x) => [x.code, x.modes])).toEqual([[F, 15]]);
  expect((await cat.portals(u.awa!, "en"))[0]!.name).toBe("The Free Cities");
  expect(await db.playMode.count({ where: { universe: { code: F }, nameEn: null } })).toBe(0);
  for (const m of await db.playMode.findMany({ where: { universe: { code: F } }, select: { code: true, name: true, nameEn: true } })) { expect(citesEn.names[m.code]).toBe(m.nameEn); expect(citesFr.names[m.code]!.replaceAll("’", "'").toLowerCase()).toBe(m.name.replaceAll("’", "'").toLowerCase()); }
  const fold = (o: unknown): unknown => (typeof o === "function" ? "f" : Array.isArray(o) ? o.map(fold) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).sort().map(([k, x]) => [k, fold(x)])) : typeof o);
  expect(fold(citesEn)).toEqual(fold(citesFr));
  for (const m of MODES) { expect(citesFr.modes[m as never], m).toBeTruthy(); expect(citesFr.names[m as never], m).toBeTruthy(); expect((VUES as Record<string, string>)[m], m).toContain("<svg"); for (const x of ENGINES[`${F}/${m}`]!.variants) expect((citesFr.variants as Record<string, unknown>)[x], x).toBeTruthy(); }
});

/** La variante où quelque chose se cache. */
const CACHES: Record<string, string | undefined> = { "la-conquete-des-territoires": "brume", "la-diplomatie": "voilee", "les-guerres-de-guildes": "fumee" };
describe.each(MODES)("%s", (mode) => {
  it("seul : se joue jusqu'au bout, se gagne, paie une fois", async () => {
    let v: V | null = null, id = "";
    for (let k = 0; k < 15 && !v?.end?.mine; k++) { tick(7200); id = await open("dia", mode); v = await play("dia", id, () => true); expect(v.status).toBe("FINISHED"); }
    expect(v!.end!.mine).toBe(true); expect(v!.end!.stars).toBeGreaterThan(0); expect(v!.end!.review.length).toBeGreaterThan(0); expect((citesFr.reasons as Record<string, unknown>)[v!.end!.reason], v!.end!.reason).toBeTruthy();
    const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }); expect(p.items).toContain(mode);
    await view("dia", id); await U.sync(id, tick(999));
    expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { in: (await db.matchSeat.findMany({ where: { matchId: id }, select: { id: true } })).map((x) => `match:${x.id}`) } } })).toBe(1);
    expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } })).points).toBe(p.points);
    const used = await db.matchTurn.findMany({ where: { matchId: id, question: { not: { equals: null } } as never } }); expect(used.length).toBeGreaterThan(0);
    expect(await db.exerciseAttempt.count({ where: { contextId: id, studentId: u.dia! } })).toBe(used.length);
  }, 180_000);
  it("se perd en se trompant à chaque fois, aucun geste ne part, et la page dit pourquoi", async () => {
    let lost: V | null = null;
    for (let k = 0; k < 8 && !lost; k++) { tick(7200); const v = await play("eve", await open("eve", mode), () => false); expect(v.status).toBe("FINISHED"); expect((citesFr.reasons as Record<string, unknown>)[v.end!.reason], v.end!.reason).toBeTruthy(); const all = await db.matchTurn.findMany({ where: { matchId: v.id, studentId: u.eve! } }), sure = all.every((t) => !t.correct), asked = new Set(all.filter((t) => t.question !== null).map((t) => t.turn)); if (!v.end!.mine) lost = v; else expect(sure).toBe(false); if (sure) expect(v.log.filter((l) => asked.has(l.turn)).flatMap((l) => l.events).filter((x) => x.s === v.me && !["rate", "retenue"].includes(x.k))).toEqual([]); }
    expect(lost).not.toBeNull(); expect(lost!.end!.xp).toBeGreaterThanOrEqual(0);
  }, 180_000);
  it("se met en pause : la partie attend, à la même manche, avec la même question", async () => {
    const id = await open("cid", mode); let v = await view("cid", id);
    await U.choose(u.cid!, id, v.turn, await bon(id, v), tick()); v = await view("cid", id); const was = JSON.stringify([v.turn, v.step, v.question, v.world]);
    tick(86_400); const back = await view("cid", id, true); expect(JSON.stringify([back.turn, back.step, back.question, back.world])).toBe(was);
    expect((await cat.universeHub(u.cid!, F, now())).live.some((m) => m.id === id)).toBe(true);
    v = await turn("cid", id, true); expect(v.turn).toBeGreaterThan(back.turn); await U.leaveMatch(u.cid!, id, tick()); expect((await view("cid", id)).status).toBe("CANCELLED");
  }, 60_000);
  it("à deux élèves : la manche attend les deux, l'absent est relayé puis reprend sa place, la partie finit", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90, short: false } }), code = (await view("awa", id)).code!;
    await U.joinByCode(u.ben!, code, now()); await U.startMatch(u.awa!, id, now());
    const a = await turn("awa", id, false); expect([a.turn, a.step]).toEqual([1, "wait"]);
    const b = await turn("ben", id, true); expect(b.turn).toBe(2);
    for (let i = 0; i < 2; i++) { const x = await turn("awa", id, false); if (x.status !== "PLAYING") break; tick(115); await view("awa", id); }
    if ((await view("awa", id)).status === "PLAYING") { await turn("awa", id, false); const gone = await view("ben", id); if (gone.status === "PLAYING") { expect(gone.relayed).toBe(true); const back = await view("ben", id, true); expect(back.relayed).toBe(false); } }
    for (let i = 0; i < 60; i++) { tick(20); const x = await view("awa", id); if (x.status !== "PLAYING") break; for (const k of ["awa", "ben"]) { const y = await view(k, id); if (y.status === "PLAYING" && (y.step === "choose" || y.step === "answer")) await turn(k, id, i % 3 !== 0); } tick(115); await U.sync(id, now()); }
    expect([(await view("awa", id)).status, (await view("ben", id)).status]).toEqual(["FINISHED", "FINISHED"]);
    expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 120_000);
  it("la vue ne montre ni les guerriers, ni les vrais noms, ni la réponse, ni ce que cache la brume", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 0, short: false, variant: CACHES[mode] } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
    const v = await view("awa", id); await U.choose(u.awa!, id, v.turn, await bon(id, v), now());
    for (const [k, raw] of [["awa", JSON.stringify(await view("awa", id))], ["ben", JSON.stringify(await view("ben", id))]] as const) {
      expect(raw).not.toMatch(/Vrainom|\bpierre\.(awa|ben|cid|dia|eve|kim)/i);
      const fields = new Set<string>(); JSON.parse(raw, (key, value: unknown) => { fields.add(key); return value; }); for (const x of ["skill", "expected", "correct", "seed", "studentId", "userId", "bot", "engine", "graine", "paquet"]) expect(fields.has(x), x).toBe(false); for (const w of ["awa", "ben"]) expect(raw).not.toContain(u[w]!);
      const w = (await view(k, id)).world;
      if (mode === "la-conquete-des-territoires") expect((w as cites.ConqueteView).voile).toBe(true);
      if (mode === "la-diplomatie") { const d = w as cites.DiplomatieView; expect(d.besoin.every((b, c) => b === null || c === d.mine || d.traites.some((t) => [t.a, t.b].includes(c) && [t.a, t.b].includes(d.mine!)))).toBe(true); expect(d.besoin.some((b) => b === null)).toBe(true); }
      if (mode === "les-guerres-de-guildes") expect((w as cites.GuerresView).vu.flat().every((n) => n === -1)).toBe(true);
    }
    expect((await view("ben", id)).question).toBeNull(); expect((await view("ben", id)).picks ?? null).not.toBe(undefined);
    await expect(view("eve", id)).rejects.toMatchObject({ status: 404 });
    for (const bad of [null, 3, "x", {}, { at: -1 }, { at: 9999 }, { at: 2.5 }, { at: "0" }, { act: "voler", at: 0.5 }, { spec: 99, motif: 0 }, { q: 0, arg: 9, force: 1 }]) await expect(U.choose(u.ben!, id, 1, bad, now())).rejects.toBeTruthy();
    expect(await db.matchTurn.count({ where: { matchId: id, studentId: u.ben! } })).toBe(0); await U.leaveMatch(u.awa!, id, tick()); await U.leaveMatch(u.ben!, id, tick());
  }, 60_000);
  it("toutes les variantes se jouent, courtes et longues", async () => {
    for (const variant of ENGINES[`${F}/${mode}`]!.variants) for (const short of [true, false]) { tick(7200); const v = await play("cid", await open("cid", mode, { config: { variant, short } }), (i) => i % 4 !== 3); expect([v.variant, v.status]).toEqual([variant, "FINISHED"]); }
  }, 180_000);
  it("en classe : l'enseignant ouvre, regarde sans jouer, et lit le bilan", async () => {
    const id = await prof.createClassMatch(boss(), { classId: klass, universe: F, mode, basket: {}, config: { seconds: 90, short: true } }, now());
    for (const k of ["awa", "ben"]) await U.joinClassMatch(u[k]!, id, now());
    await expect(U.joinClassMatch(u.dia!, id, now())).rejects.toMatchObject({ status: 404 }); await U.startMatch(u.prof!, id, now());
    const seen = await view("prof", id); expect([seen.step, seen.me, seen.question]).toEqual(["watch", null, null]); reads(seen);
    await turn("awa", id, true); await turn("ben", id, true); reads(await view("prof", id));
    expect((await prof.matchReport(boss(), id)).players.map((p) => p.name)).toEqual(["Vrainom awa", "Vrainom ben"]); await prof.cancelMatch(boss(), id);
  }, 60_000);
  it("avec le niveau : un autre élève entre dans la même partie, et elle part", async () => {
    const id = await open("awa", mode, { access: "LEVEL" }); await U.joinLevelMatch(u.ben!, id, now()); tick(60); await U.sync(id, now()); const v = await view("ben", id); expect(v.status).toBe("PLAYING"); expect(v.me).not.toBeNull();
    await turn("ben", id, true); await U.leaveMatch(u.awa!, id, tick()); await U.leaveMatch(u.ben!, id, tick());
  }, 60_000);
});

it("classe contre classe : les modes à deux camps séparent les équipes", async () => {
  expect(TEAMS.length).toBeGreaterThan(0);
  for (const mode of TEAMS) { const id = await open("awa", mode, { access: "CODE" }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); expect((await view("awa", id)).seats.map((s) => s.team).sort()).toEqual([0, 1]); await U.leaveMatch(u.awa!, id, tick()); await U.leaveMatch(u.ben!, id, tick()); }
});
it("élève anglophone : noms et questions en anglais", async () => {
  const id = await U.createMatch(u.kim!, { universe: F, mode: "la-guilde", access: "SOLO", basket: {}, config: { short: true } }, now(), "en"), v = await view("kim", id, false, "en");
  expect(v.modeName).toBe("The Guild");
});
