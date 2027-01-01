/** L'Académie des Sceaux par le vrai service : chaque mode du salon aux récompenses, seul, à deux, en classe, avec coupure et retour. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, Rng, UNIVERSES, engineOf, generate, grade } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const A = "academie-des-sceaux", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${A}/`)).map((k) => k.split("/")[1]!);
let db: PrismaClient, clock = Date.now(), klass = "";
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000)), boss = () => ({ id: u.prof!, roles: ["TEACHER"] as never, schoolIds: [] }) as never;

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db); await publishUnivers(db, A);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `academie.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "prof@ex.cm", password: "maths2026t", displayName: "prof" })).userId;
  klass = (await db.class.create({ data: { name: "CM2 a", teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Un choix permis, pris par la même tête qu'un guerrier de l'arène. */
async function pick(id: string, v: V) { const s = (await db.matchState.findUniqueOrThrow({ where: { matchId: id } })).state as { engine: unknown }; return engineOf(A, v.mode)!.bot(s.engine, v.me!, new Rng(v.turn * 97 + v.me!)); }
async function reply(who: string, id: string, good: boolean) { const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 }; try { return answerTo(q.generator, q.seed, q.difficulty, good); } catch (e) {
  // un petit montage à deux pièces : la seule mauvaise réponse est l'autre pièce
  const juste = String(answerTo(q.generator, q.seed, q.difficulty, true)); for (const x of "abcd") { const v = juste.replace(/=\w/, `=${x}`); const g = grade(generate(q.generator, q.seed, q.difficulty).spec, v); if (g.status === "graded" && !g.correct) return v; } throw e; } }
async function turn(who: string, id: string, good: boolean): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { await U.choose(u[who]!, id, v.turn, await pick(id, v), tick()); v = await view(who, id); }
  if (v.step === "answer") {
    // la bonne réponse n'est jamais envoyée avant la correction
    expect(JSON.stringify(v)).not.toMatch(/"(solution|expected|seed|skill|bot|studentId)":|Vrainom/);
    const out = await U.answer(u[who]!, id, v.turn, await reply(who, id, good), 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(good); v = await view(who, id);
  }
  return v;
}
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: object } = {}) => U.createMatch(u[who]!, { universe: A, mode, access: o.access ?? "SOLO", basket: {}, config: { short: true, ...o.config } }, now());

it("seuls les modes construits s'ouvrent, avec leurs noms", async () => {
  const h = await cat.universeHub(u.awa!, A, now()), names = UNIVERSES.find((x) => x.code === A)!.modes;
  expect(h.modes.map((m) => m.code)).toEqual(names.map((m) => m.code).filter((c) => MODES.includes(c))); expect(h.modes.every((m) => m.name === names.find((n) => n.code === m.code)!.name)).toBe(true);
  const en = await cat.universeHub(u.kim!, A, now(), "en"); expect(en.name).toBe("The Academy of Seals"); expect(en.modes.every((m, i) => m.name && m.name !== h.modes[i]!.name || m.code === "transfiguration")).toBe(true);
});

describe.each(MODES)("%s", (mode) => {
  const solo = ENGINES[`${A}/${mode}`]!.seats.max === 1;
  it("seul, tout juste : se termine, paie une seule fois, plusieurs matières", async () => {
    const id = await open("dia", mode), before = (await db.universeProgress.findFirst({ where: { studentId: u.dia! } }))?.points ?? 0; let v = await view("dia", id);
    expect(v.status).toBe("PLAYING"); expect(v.until).toBeNull(); expect(v.seats).toHaveLength(ENGINES[`${A}/${mode}`]!.seats.fill); const premier = v;
    for (let i = 0; i < 60 && v.status === "PLAYING"; i++) { tick(30); v = await turn("dia", id, true); }
    expect(v.status).toBe("FINISHED"); expect(v.end!.results).toHaveLength(v.seats.length); expect(v.end!.xp).toBeGreaterThan(0); expect(v.end!.review.length).toBeGreaterThan(0);
    const turns = await db.matchTurn.findMany({ where: { matchId: id, studentId: u.dia! } }), asked = turns.filter((t) => t.question); expect(asked.length).toBeGreaterThanOrEqual(3);
    if (mode === "reliques-maudites") expect(new Set((premier.world as { altar: { subject: string }[] }).altar.map((x) => x.subject)).size).toBeGreaterThanOrEqual(2); else if (mode !== "transfiguration") expect(new Set(asked.map((t) => (t.question as { subject: string }).subject)).size).toBeGreaterThanOrEqual(2);
    const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }); expect(p.points).toBe(before + v.end!.merit.gained); if (v.end!.mine) expect(p.items).toContain(mode);
    await view("dia", id); await U.sync(id, tick(999)); expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } })).points).toBe(p.points);
  }, 60_000);
  it("seul, tout faux : va au bout et ne donne pas trois étoiles", async () => {
    const id = await open("eve", mode); let v = await view("eve", id);
    for (let i = 0; i < 60 && v.status === "PLAYING"; i++) { tick(30); v = await turn("eve", id, false); }
    expect(v.status).toBe("FINISHED"); expect(v.end!.stars).toBeLessThan(3);
    if (["techniques-maudites", "domaine-absolu", "reliques-maudites", "eclair-noir"].includes(mode) || solo) expect(v.end!.mine).toBe(false);
  }, 60_000);
  it.skipIf(solo)("à deux : code, manche fermée à deux, coupure tenue par un guerrier, retour, fin payée aux deux", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90 } }), code = (await view("awa", id)).code!;
    expect(await U.joinByCode(u.ben!, code, now())).toBe(id); await U.startMatch(u.awa!, id, now());
    let a = await turn("awa", id, true); expect(a.turn).toBe(1); expect(a.step).toBe("wait"); const b = await turn("ben", id, true); expect(b.turn).toBe(2); expect(b.log.at(-1)!.turn).toBe(1);
    for (let i = 0; i < 2 && a.status === "PLAYING"; i++) { await turn("awa", id, false); tick(100); a = await view("awa", id); }
    if (a.status === "PLAYING") {
      a = await turn("awa", id, true); // deux absences : la place de Ben est tenue, la manche se ferme sans lui
      if (a.status === "PLAYING") { expect((await view("ben", id)).relayed).toBe(true); expect((await view("ben", id, true)).relayed).toBe(false); }
      for (let i = 0; i < 40; i++) { tick(20); if ((await turn("awa", id, i % 3 !== 0)).status !== "PLAYING" || (await turn("ben", id, true)).status !== "PLAYING") break; if ((await view("awa", id)).step === "out") tick(100); }
    }
    expect([(await view("awa", id)).status, (await view("ben", id)).status]).toEqual(["FINISHED", "FINISHED"]); expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 90_000);
  it("quitter puis reprendre : la partie seule attend ; chaque variante se lance", async () => {
    const id = await open("cid", mode); await turn("cid", id, true); tick(3 * 86_400); const v = await view("cid", id, true); expect(v.status).toBe("PLAYING"); expect(v.turn).toBeGreaterThanOrEqual(2); expect((await cat.universeHub(u.cid!, A, now())).live.map((l) => l.id)).toContain(id); await U.leaveMatch(u.cid!, id, tick());
    for (const variant of ENGINES[`${A}/${mode}`]!.variants) { const x = await open("cid", mode, { config: { variant, short: false } }), w = await turn("cid", x, true); expect(w.variant).toBe(variant); expect(w.turn).toBeGreaterThanOrEqual(2); await U.leaveMatch(u.cid!, x, tick()); }
  }, 60_000);
  it.skipIf(solo)("en classe : l'enseignant ouvre, lance, regarde sans rien voir de caché", async () => {
    const id = await prof.createClassMatch(boss(), { classId: klass, universe: A, mode, basket: {}, config: { short: true, seconds: 0 } } as never, now());
    for (const k of ["awa", "ben"]) await U.joinClassMatch(u[k]!, id, now()); await U.startMatch(u.prof!, id, now());
    const seen = await view("prof", id); expect(seen.step).toBe("watch"); expect(seen.question).toBeNull(); await turn("awa", id, true); expect((await turn("ben", id, false)).turn).toBeGreaterThanOrEqual(2); await prof.cancelMatch(boss(), id);
  }, 60_000);
});
it("un choix interdit est refusé avec un message clair, dans la langue de l'élève", async () => {
  const id = await open("awa", "exorcisme", { config: { variant: "clair" } }); for (const bad of [null, {}, { seal: 9 }, { seal: "x" }, { act: "tricher" }]) await expect(U.choose(u.awa!, id, 1, bad, now())).rejects.toBeTruthy();
  const t = await open("awa", "techniques-maudites"), me = (await view("awa", t)).me!; await expect(U.choose(u.awa!, t, 1, { tech: -1, on: me }, now(), "en")).rejects.toMatchObject({ status: 409, message: "Pick someone other than yourself." });
  const d = await open("awa", "domaine-absolu"); await expect(U.choose(u.awa!, d, 1, { act: "briser", at: 0 }, now())).rejects.toMatchObject({ message: "Aucun domaine n'est ouvert." });
});
