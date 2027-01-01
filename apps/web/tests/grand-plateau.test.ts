/** Le Grand Plateau : chaque mode joué par le vrai service, gagné, perdu, quitté puis repris, à deux et en classe. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, type generate } from "@p2/pedagogy";
import { plateau } from "@p2/pedagogy/client";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { joue } from "./plateau-joueur";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { plateauEn, plateauFr } from "@/i18n/plateau";
import { complete, nomCase, outgoing, regle } from "@/components/univers/grand-plateau/choix";
import { hud, narrate } from "@/components/univers/grand-plateau/recit";
import { VUES } from "@p2/game/src/grand-plateau/vues";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const F = "grand-plateau", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).map((k) => k.split("/")[1]!), TEAMS = MODES.filter((m) => ENGINES[`${F}/${m}`]!.teams);
let db: PrismaClient, clock = Date.now(), klass = "";
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000)), boss = () => ({ id: u.prof!, roles: ["TEACHER"], schoolIds: [] }) as never;

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db); await publishUnivers(db, F);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `pierre.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "pierre@ex.cm", password: "maths2026t", displayName: "prof" })).userId;
  klass = (await db.class.create({ data: { name: "CM2 a", teacherId: u.prof, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false, lang: "fr" | "en" = "fr") => (await U.matchView(u[who]!, id, { now: now(), open, lang }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Tout ce que la page écrit d'une vue : aucun trou, aucun « undefined ». */
function reads(v: V) {
  const r = regle(v)!; for (const at of r.w.open) expect(nomCase(r.w.carte, at)).toMatch(/^[A-Z]\d+$/);
  for (const b of [plateauFr, plateauEn]) { const said = [...hud(v, b), ...v.log.flatMap((l) => narrate(v, l.events, b))]; for (const x of said) expect(x).not.toMatch(/undefined|NaN|null|\[object|\?/); }
}
/** De rares questions n'ont pas de mauvaise réponse connue de l'outil d'essai : on répond alors juste. */
async function reply(who: string, id: string, good: boolean): Promise<{ a: unknown; good: boolean }> {
  const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
  try { return { a: answerTo(q.generator, q.seed, q.difficulty, good), good }; } catch { return { a: answerTo(q.generator, q.seed, q.difficulty, true), good: true }; }
}
async function turn(who: string, id: string, good: boolean): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { const d = joue(v); expect(complete(v, d), `${v.mode} ${JSON.stringify(d)}`).toBe(true); await U.choose(u[who]!, id, v.turn, outgoing(d), tick()); v = await view(who, id); }
  if (v.step === "answer") { const said = await reply(who, id, good), out = await U.answer(u[who]!, id, v.turn, said.a, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(said.good); v = await view(who, id); }
  reads(v); return v;
}
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: object } = {}) => U.createMatch(u[who]!, { universe: F, mode, access: o.access ?? "SOLO", basket: {}, config: { short: true, ...o.config } }, now());
async function play(who: string, id: string, good: (i: number) => boolean): Promise<V> { let v = await view(who, id); for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good(i)); if (v.step === "out" || v.step === "wait") { tick(200); await U.sync(id, now()); v = await view(who, id); } } return v; }

it("fiches : quinze modes, noms dans les deux langues, textes et dessins pour chaque mode", async () => {
  expect(MODES).toHaveLength(15); const p = await cat.portals(u.awa!); expect(p.map((x) => [x.code, x.modes])).toEqual([[F, 15]]);
  expect((await cat.portals(u.awa!, "en"))[0]!.name).toBe("The Great Plateau");
  expect(await db.playMode.count({ where: { universe: { code: F }, nameEn: null } })).toBe(0);
  const fold = (o: unknown): unknown => (typeof o === "function" ? "f" : Array.isArray(o) ? o.map(fold) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).sort().map(([k, x]) => [k, fold(x)])) : typeof o);
  expect(fold(plateauEn)).toEqual(fold(plateauFr));
  for (const m of MODES) { expect(plateauFr.modes[m as never], m).toBeTruthy(); expect(plateauFr.names[m as never], m).toBeTruthy(); expect((VUES as Record<string, string>)[m], m).toContain("<svg"); for (const x of ENGINES[`${F}/${m}`]!.variants) expect((plateauFr.variants as Record<string, unknown>)[x], x).toBeTruthy(); }
});

describe.each(MODES)("%s", (mode) => {
  it("seul : se joue jusqu'au bout, se gagne, paie une fois", async () => {
    let v: V | null = null, id = "";
    for (let k = 0; k < 15 && !v?.end?.mine; k++) { tick(7200); id = await open("dia", mode); v = await play("dia", id, () => true); expect(v.status).toBe("FINISHED"); }
    expect(v!.end!.mine).toBe(true); expect(v!.end!.stars).toBeGreaterThan(0); expect(v!.end!.review.length).toBeGreaterThan(0); expect((plateauFr.reasons as Record<string, unknown>)[v!.end!.reason], v!.end!.reason).toBeTruthy();
    const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }); expect(p.items).toContain(mode);
    await view("dia", id); await U.sync(id, tick(999));
    expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { in: (await db.matchSeat.findMany({ where: { matchId: id }, select: { id: true } })).map((x) => `match:${x.id}`) } } })).toBe(1);
    expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } })).points).toBe(p.points);
    const used = await db.matchTurn.findMany({ where: { matchId: id, question: { not: { equals: null } } as never } }); expect(used.length).toBeGreaterThan(0);
    expect(await db.exerciseAttempt.count({ where: { contextId: id, studentId: u.dia! } })).toBe(used.length);
  }, 180_000);
  it("se perd en se trompant à chaque fois, aucune pierre ne se pose, et la page dit pourquoi", async () => {
    let lost: V | null = null;
    for (let k = 0; k < 8 && !lost; k++) { tick(7200); const v = await play("eve", await open("eve", mode), () => false); expect(v.status).toBe("FINISHED"); expect((plateauFr.reasons as Record<string, unknown>)[v.end!.reason], v.end!.reason).toBeTruthy(); const sure = (await db.matchTurn.findMany({ where: { matchId: v.id, studentId: u.eve! } })).every((t) => !t.correct); if (!v.end!.mine) lost = v; else expect(sure).toBe(false); if (sure) expect(v.log.flatMap((l) => l.events).filter((x) => x.s === v.me && x.k !== "rate" && x.k !== "sablier-vide" && x.k !== "sable")).toEqual([]); }
    expect(lost).not.toBeNull(); expect(lost!.end!.xp).toBeGreaterThanOrEqual(0);
  }, 180_000);
  it("se met en pause : la partie attend, à la même manche, avec la même question", async () => {
    const id = await open("cid", mode); let v = await view("cid", id);
    await U.choose(u.cid!, id, v.turn, outgoing(joue(v)), tick()); v = await view("cid", id); const was = JSON.stringify([v.turn, v.step, v.question, v.world]);
    tick(86_400); const back = await view("cid", id, true); expect(JSON.stringify([back.turn, back.step, back.question, back.world])).toBe(was);
    expect((await cat.universeHub(u.cid!, F, now())).live.some((m) => m.id === id)).toBe(true);
    v = await turn("cid", id, true); expect(v.turn).toBeGreaterThan(back.turn); await U.leaveMatch(u.cid!, id, tick()); expect((await view("cid", id)).status).toBe("CANCELLED");
  }, 60_000);
  it("à deux élèves : la manche attend les deux, l'absent est relayé puis reprend sa place, la partie finit", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90, short: false } }), code = (await view("awa", id)).code!;
    await U.joinByCode(u.ben!, code, now()); await U.startMatch(u.awa!, id, now());
    const a = await turn("awa", id, false); expect([a.turn, a.step]).toEqual([1, "wait"]);
    const b = await turn("ben", id, true); expect(b.turn).toBe(2);
    for (let i = 0; i < 2; i++) { const x = await turn("awa", id, false); if (x.status !== "PLAYING") break; tick(100); await view("awa", id); }
    if ((await view("awa", id)).status === "PLAYING") { await turn("awa", id, false); const gone = await view("ben", id); if (gone.status === "PLAYING") { expect(gone.relayed).toBe(true); const back = await view("ben", id, true); expect(back.relayed).toBe(false); } }
    for (let i = 0; i < 60; i++) { tick(20); const x = await view("awa", id); if (x.status !== "PLAYING") break; for (const k of ["awa", "ben"]) { const y = await view(k, id); if (y.status === "PLAYING" && (y.step === "choose" || y.step === "answer")) await turn(k, id, i % 3 !== 0); } tick(100); await U.sync(id, now()); }
    expect([(await view("awa", id)).status, (await view("ben", id)).status]).toEqual(["FINISHED", "FINISHED"]);
    expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 120_000);
  it("la vue ne montre ni les guerriers, ni les vrais noms, ni la réponse, ni ce que cache le plateau", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 0, short: false, variant: mode === "le-duel-des-strateges" ? "voile" : undefined } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
    const v = await view("awa", id); await U.choose(u.awa!, id, v.turn, outgoing(joue(v)), now());
    for (const [k, raw] of [["awa", JSON.stringify(await view("awa", id))], ["ben", JSON.stringify(await view("ben", id))]] as const) {
      expect(raw).not.toMatch(/Vrainom|\bpierre\.(awa|ben|cid|dia|eve|kim)/i);
      const fields = new Set<string>(); JSON.parse(raw, (key, value: unknown) => { fields.add(key); return value; }); for (const x of ["skill", "expected", "correct", "seed", "studentId", "userId", "bot", "want", "bluff", "veil", "engine"]) expect(fields.has(x), x).toBe(false); for (const w of ["awa", "ben"]) expect(raw).not.toContain(u[w]!);
      const w = (await view(k, id)).world; if (mode === "le-plateau-mysterieux") { const m = w as plateau.MysterieuxView; expect(m.gem.every((g, i) => g === null || m.own[i] !== plateau.LIBRE)).toBe(true); expect(m.zone.every((z, i) => z === -1 || m.own[i] !== plateau.LIBRE)).toBe(true); } if (mode === "le-duel-des-strateges") expect((w as plateau.DuelView).value[12]).toBeNull();
    }
    expect((await view("ben", id)).question).toBeNull(); expect((await view("ben", id)).picks ?? null).not.toBe(undefined);
    await expect(view("eve", id)).rejects.toMatchObject({ status: 404 });
    for (const bad of [null, 3, "x", {}, { at: -1 }, { at: 9999 }, { at: 2.5 }, { at: "0" }, { act: "voler", at: 0.5 }]) await expect(U.choose(u.ben!, id, 1, bad, now())).rejects.toBeTruthy();
    expect(await db.matchTurn.count({ where: { matchId: id, studentId: u.ben! } })).toBe(0); await U.leaveMatch(u.awa!, id, tick()); await U.leaveMatch(u.ben!, id, tick());
  }, 60_000);
  it("toutes les variantes se jouent, courtes et longues", async () => {
    for (const variant of ENGINES[`${F}/${mode}`]!.variants) for (const short of [true, false]) { tick(7200); const v = await play("cid", await open("cid", mode, { config: { variant, short } }), (i) => i % 4 !== 3); expect([v.variant, v.status]).toEqual([variant, "FINISHED"]); }
  }, 180_000);
  it("en classe : l'enseignant ouvre, regarde sans jouer, et lit le bilan", async () => {
    const id = await prof.createClassMatch(boss(), { classId: klass, universe: F, mode, basket: {}, config: { seconds: 90, short: true } }, now());
    for (const k of ["awa", "ben"]) await U.joinClassMatch(u[k]!, id, now());
    await expect(U.joinClassMatch(u.dia!, id, now())).rejects.toMatchObject({ status: 404 }); await U.startMatch(u.prof!, id, now());
    const seen = await view("prof", id); expect([seen.step, seen.me, seen.question]).toEqual(["watch", null, null]); expect(regle(seen)!.w.mine).toBeNull(); expect(regle(seen)!.w.open).toEqual([]);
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
  const id = await U.createMatch(u.kim!, { universe: F, mode: "la-conquete", access: "SOLO", basket: {}, config: { short: true } }, now(), "en"), v = await view("kim", id, false, "en");
  expect(v.modeName).toBe("The Conquest");
});
