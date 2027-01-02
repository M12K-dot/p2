/** Le Lycée Sang-Froid sur le vrai service et la vraie base : ses quinze modes, ses droits, sa saison, sa bourse, ses spectateurs, ses réglages. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser as asUserOn, type PrismaClient, type Tx } from "@p2/db";
import { ECOLE_MODES, ENGINES, Rng, type EcoleMode, type generate } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const S = await import("@/server/univers/saisons");
const cat = await import("@/server/univers/catalog");
const prof = await import("@/server/univers/teacher");
const { drawFacts } = await import("@/server/univers/affirmations");
const { forgetPools, poolOf, topicsOf } = await import("@/server/univers/basket");

const E = "ecole-des-jeux", DAY = 86_400_000;
let db: PrismaClient, clock = Date.now(), uid = "";
const u: Record<string, string> = {};
const asUser = <T>(id: string, f: (tx: Tx) => Promise<T>) => asUserOn(db, id, f);
const now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));
const boss = () => ({ id: u.prof!, roles: ["TEACHER"] as never, schoolIds: [] });
let klass = "";

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await seedCep(db); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const reg = async (k: string, level: string, cur = "CM-FR") => { u[k] = (await registerUser(d, { kind: "STUDENT", username: `ecole.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } }); };
  for (const k of ["awa", "ben", "cid", "dia", "eve"]) await reg(k, "CM2");
  await reg("tom", "TROISIEME"); await reg("kim", "CLASS_6", "CM-EN");
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "prof@ex.cm", password: "maths2026t", displayName: "prof" })).userId;
  const role = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
  u.admin = (await db.user.create({ data: { username: "chef", passwordHash: "x", roles: { create: { roleId: role.id } } } })).id;
  klass = (await db.class.create({ data: { name: "CM2 a", teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
  expect(await publishUnivers(db, E)).toBe(15);
  uid = (await db.universe.findUniqueOrThrow({ where: { code: E } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
const state = async (id: string) => (await U.sync(id, now()), (await db.matchState.findUniqueOrThrow({ where: { matchId: id } })).state as { engine: unknown });
/** Une manche d'un joueur, avec le coup qu'un adversaire jouerait à sa place. */
async function turn(who: string, id: string, good = true): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { const e = ENGINES[`${E}/${v.mode}`]!, s = (await state(id)).engine; await U.choose(u[who]!, id, v.turn, e.check(s, v.me!, e.bot(s, v.me!, new Rng(v.turn + 7))), tick(2)); v = await view(who, id); }
  if (v.step === "answer") { const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 }; const out = await U.answer(u[who]!, id, v.turn, answerTo(q.generator, q.seed, q.difficulty, good), 0, tick(20)); if ("unreadable" in out) throw new Error(out.unreadable); v = await view(who, id); }
  return v;
}
const open = (who: string, mode: EcoleMode, o: { access?: "SOLO" | "LEVEL" | "CODE"; basket?: unknown; config?: object } = {}) => U.createMatch(u[who]!, { universe: E, mode, access: o.access ?? "SOLO", basket: o.basket ?? {}, config: { short: true, ...o.config } }, now());
async function finish(id: string, who: string[], good: (k: string) => boolean = () => true): Promise<V> { let v = await view(who[0]!, id); for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { tick(3); for (const k of who) v = await turn(k, id, good(k)); } expect(v.status).toBe("FINISHED"); return view(who[0]!, id); }
const wallet = (k: string) => db.universeWallet.findUnique({ where: { studentId_universeId: { studentId: u[k]!, universeId: uid } } });

describe.each(ECOLE_MODES)("%s", (mode) => {
  it("seul, de bout en bout : la partie se termine, paie une fois et compte au classement", async () => {
    const id = await open("dia", mode), first = await view("dia", id); expect(first.status).toBe("PLAYING"); expect(first.until).toBeNull();
    const v = await finish(id, ["dia"]); expect(v.end!.results).toHaveLength(v.seats.length); expect(v.end!.xp).toBeGreaterThan(0); expect(v.end!.saison).not.toBeNull();
    const before = await wallet("dia"); await view("dia", id); await U.sync(id, tick(999)); expect((await wallet("dia"))?.balance).toBe(before?.balance);
    expect(await db.universeLedger.count({ where: { studentId: u.dia!, matchId: id } })).toBe(v.end!.saison!.classee ? 1 : 0);
  });
  it("à deux avec un code : on se rejoint, l'un s'absente, un guerrier prend la suite, il revient, la partie finit", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90 } }), code = (await view("awa", id)).code!; await U.joinByCode(u.ben!, code, now()); await U.startMatch(u.awa!, id, tick());
    // Ben ne joue pas deux manches de suite : son siège continue sans lui
    let v = await view("awa", id); for (let i = 0; i < 12 && !(await view("ben", id)).relayed && v.status === "PLAYING"; i++) { await turn("awa", id); tick(100); v = await view("awa", id); }
    if (v.status === "PLAYING") { expect((await view("ben", id)).relayed).toBe(true); expect((await view("ben", id, true)).relayed).toBe(false); }
    for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { await turn("awa", id); await turn("ben", id, false); tick(100); v = await view("awa", id); }
    expect(v.status).toBe("FINISHED"); expect(v.seats.filter((s) => s.me)).toHaveLength(1);
  });
  it("un geste interdit, une partie d'un autre, une manche passée : refusés", async () => {
    const id = await open("eve", mode); const v = await view("eve", id); expect(v.step).toBe("choose");
    for (const bad of [null, 7, "x", {}, [], { mise: -5 }, { cible: 99 }, { offres: [1e9, 0, 0] }, { act: "tricher" }]) await expect(U.choose(u.eve!, id, v.turn, bad, now())).rejects.toBeTruthy();
    expect(await db.matchTurn.count({ where: { matchId: id } })).toBe(0);
    await expect(U.matchView(u.cid!, id)).rejects.toMatchObject({ status: 404 }); await expect(U.choose(u.cid!, id, 1, {}, now())).rejects.toMatchObject({ status: 404 });
    await turn("eve", id); await expect(U.choose(u.eve!, id, v.turn, {}, now())).rejects.toBeTruthy(); await U.leaveMatch(u.eve!, id, now());
  });
});

describe("cartes et réglages d'une partie", () => {
  it("les cartes viennent du programme de la classe, dans plusieurs matières, sans doublon", async () => {
    for (const [k, min] of [["awa", 4], ["tom", 2]] as const) {
      const st = await db.student.findUniqueOrThrow({ where: { userId: u[k]! } }), pool = await asUser(u[k]!, (tx) => poolOf(tx, { academicLevelId: st.academicLevelId!, trackId: st.trackId })), topics = topicsOf(pool, { subjects: [], chapters: [], difficulty: 1 }, { whole: false, withShapes: false }), t0 = Date.now(), facts = drawFacts(pool, topics, 1, 64, 5);
      expect(facts).toHaveLength(64); expect(Date.now() - t0).toBeLessThan(4000); expect(new Set(facts.map((f) => f.subject)).size).toBeGreaterThanOrEqual(min); expect(new Set(facts.map((f) => `${f.ask}|${f.left}`)).size).toBe(64); expect(drawFacts(pool, topics, 1, 64, 5)).toEqual(facts);
    }
  });
  it("avec un code, l'hôte change les règles ouvertes, dans leurs bornes ; la partie sort du classement", async () => {
    await expect(open("awa", "le-bluff", { access: "CODE", config: { tune: { confiance: 0 } } })).rejects.toMatchObject({ status: 422 }); await expect(open("awa", "le-bluff", { access: "CODE", config: { tune: { rounds: 99 } } })).rejects.toMatchObject({ status: 422 });
    const id = await open("awa", "double-ou-rien", { config: { tune: { shortRounds: 3 }, rivals: 1 } }), v = await view("awa", id); expect(v.rounds).toBe(3); expect(v.tuned).toEqual({ shortRounds: 3 }); const end = await finish(id, ["awa"]); expect(end.end!.saison).toMatchObject({ classee: false, reglee: true, cauris: 0 }); expect(await db.universeLedger.count({ where: { matchId: id } })).toBe(0);
  });
  it("le niveau choisi des guerriers change leur adresse", async () => {
    const skill = async (rivals: number) => { const id = await open("awa", "la-roue-des-contraintes", { config: { rivals } }), s = (await state(id)) as unknown as { skill: number[] }; await U.leaveMatch(u.awa!, id, tick(10)); return s.skill; };
    expect(Math.max(...(await skill(1)))).toBeLessThanOrEqual(0.55); expect(Math.min(...(await skill(3)))).toBeGreaterThanOrEqual(0.78);
  });
  it("l'administration écarte un tempérament ; il ne joue plus", async () => {
    await S.saveReglages(u.admin!, uid, { adversaires: ["prudent", "analyste", "calculateur"] });
    const id = await open("awa", "le-bluff"), s = (await state(id)).engine as { ia: { t: string }[] }; expect(s.ia.every((x) => ["prudent", "analyste", "calculateur"].includes(x.t))).toBe(true); await U.leaveMatch(u.awa!, id, now()); await S.saveReglages(u.admin!, uid, {});
  });
});

describe("l'enseignant", () => {
  const make = (mode: EcoleMode, config: object = {}) => prof.createClassMatch(boss(), { classId: klass, universe: E, mode, basket: {}, config: { short: true, ...config } }, now());
  it("ouvre une partie adaptée à sa classe, avec ses règles ; il la regarde sans voir un secret ; le bilan suit", async () => {
    const modes = (await prof.openModes()).filter((m) => m.universe === E); expect(modes).toHaveLength(15); expect(modes.every((m) => m.tunable.length > 0 && m.tunable.every((r) => r.min !== null && r.max !== null))).toBe(true);
    await expect(make("la-main-secrete", { tune: { depart: 1 } })).rejects.toMatchObject({ status: 422 });
    const id = await make("la-main-secrete", { tune: { shortRounds: 2 } }); await U.joinClassMatch(u.awa!, id, now()); await U.joinClassMatch(u.ben!, id, now()); await expect(U.joinClassMatch(u.cid!, id, now())).rejects.toMatchObject({ status: 404 }); await U.startMatch(u.prof!, id, tick());
    const seen = await view("prof", id); expect(seen.step).toBe("watch"); expect(seen.rounds).toBe(2); expect((seen.world as { moi: unknown }).moi).toBeNull();
    await finish(id, ["awa", "ben"], (k) => k === "awa"); const report = await prof.matchReport(boss(), id); expect(report.players).toHaveLength(2); expect(report.players.every((p) => p.name!.startsWith("Vrainom"))).toBe(true); expect(report.skills.length).toBeGreaterThan(0);
  });
  it("classe contre classe au Match à handicap ; pas à la Reine du jeu", async () => {
    const id = await make("le-match-a-handicap", { split: "classes" }), code = (await db.match.findUniqueOrThrow({ where: { id } })).code!; await U.joinClassMatch(u.awa!, id, now()); await U.joinByCode(u.cid!, code, now()); const seats = await db.matchSeat.findMany({ where: { matchId: id } }); expect(seats.map((s) => s.team).sort()).toEqual([0, 1]); await prof.cancelMatch(boss(), id);
  });
});

describe("spectateurs", () => {
  it("entrent par le code seulement si l'hôte l'a permis ; ne voient ni main, ni vérité, ni signal d'équipe ; ne jouent pas", async () => {
    const closed = await open("awa", "la-main-secrete", { access: "CODE" }), c0 = (await view("awa", closed)).code!; await expect(U.watchByCode(u.tom!, c0, now())).rejects.toMatchObject({ status: 404 }); await U.leaveMatch(u.awa!, closed, tick(10));
    const id = await open("awa", "la-main-secrete", { access: "CODE", config: { watch: true } }), code = (await view("awa", id)).code!; await U.joinByCode(u.ben!, code, now()); await U.startMatch(u.awa!, id, tick());
    expect((await view("awa", id)).code).toBe(code); await expect(U.matchView(u.tom!, id)).rejects.toMatchObject({ status: 404 }); expect(await U.watchByCode(u.tom!, code.toLowerCase(), now())).toBe(id);
    const v = await view("tom", id); expect(v).toMatchObject({ me: null, step: "watch", code: null, watchers: 1, question: null, picks: [], choice: null }); expect((v.world as { moi: unknown }).moi).toBeNull();
    const hands = ((await state(id)).engine as { mains: { cartes: unknown[] }[]; communes: unknown[] }), raw = JSON.stringify(v); expect(raw).not.toContain(JSON.stringify(hands.mains[0]!.cartes)); expect(raw).not.toContain('"skill"');
    await expect(U.choose(u.tom!, id, v.turn, {}, now())).rejects.toMatchObject({ status: 404 }); await expect(U.signal(u.tom!, id, v.turn, 1)).rejects.toMatchObject({ status: 404 });
    await finish(id, ["awa", "ben"]); expect((await view("tom", id)).end!.saison).toBeNull(); expect(await db.universeLedger.count({ where: { studentId: u.tom!, matchId: id } })).toBe(0);
  });
  it("une partie ouverte au niveau se regarde depuis la liste, pour ce niveau seulement ; on quitte la tribune", async () => {
    const id = await open("awa", "les-encheres", { access: "LEVEL", config: { watch: true } }); await U.startMatch(u.awa!, id, tick());
    expect((await cat.watchables(u.cid!, E, now())).map((w) => w.id)).toContain(id); expect(await cat.watchables(u.tom!, E, now())).toEqual([]); await expect(U.watchMatch(u.tom!, id)).rejects.toMatchObject({ status: 404 }); await U.watchMatch(u.cid!, id); await U.watchMatch(u.cid!, id); expect((await view("cid", id)).watchers).toBe(1);
    await U.stopWatching(u.cid!, id); await expect(U.matchView(u.cid!, id)).rejects.toMatchObject({ status: 404 }); await U.leaveMatch(u.awa!, id, now());
  });
});

describe("saison, bourse et vitrine", () => {
  const joue = (who: string, k: number, won: boolean, at: Date) => db.$transaction(async (tx) => S.compterPartie(tx, { studentId: u[who]!, universeId: uid, seatId: `essai-${who}-${k}`, matchId: undefined as never, classee: true, joue: { mode: "le-bluff", won, stars: won ? 2 : 0, correct: 4, at } }, (await (await import("@/server/gamification/service")).loadRewardRules()), at));
  it("compte un nombre fixe de parties par jour ; en jouer plus n'enlève rien", async () => {
    await db.universeLedger.deleteMany({ where: { universeId: uid } }); await db.universeStanding.deleteMany(); await db.universeWallet.deleteMany();
    const at = new Date(); for (let k = 0; k < 8; k++) await joue("ben", k, true, at);
    expect(await db.universeLedger.count({ where: { studentId: u.ben!, kind: "partie" } })).toBe(5); const p = (await S.palmares(u.ben!, E, at))!; expect(p.jour).toEqual({ done: 5, max: 5 }); expect(p.mine).toMatchObject({ played: 5, won: 5, points: 5 * (5 + 15 + 6 + 4), rank: 1, me: true }); expect(p.bourse.balance).toBe(5 * (5 + 10 + 4));
    await joue("ben", 0, true, at); expect((await S.palmares(u.ben!, E, at))!.mine!.played).toBe(5);
  });
  it("classe chaque niveau à part, sous les noms d'arène ; le conseil siège, et propose ses règles à tout le niveau", async () => {
    const at = new Date(); for (let k = 0; k < 3; k++) { await joue("awa", k, false, at); await joue("tom", k, true, at); }
    const p = (await S.palmares(u.awa!, E, at))!; expect(p.table.map((x) => x.me)).toEqual([false, true]); expect(JSON.stringify(p)).not.toMatch(/Vrainom|ecole\./); expect(p.siege).toBe("conseil"); expect((await S.palmares(u.tom!, E, at))!.table).toHaveLength(1);
    clock = Math.max(clock, at.getTime()); await expect(open("cid", "le-bluff", { access: "LEVEL", config: { tune: { rounds: 3 } } })).rejects.toMatchObject({ status: 403 });
    const id = await open("awa", "le-bluff", { access: "LEVEL", config: { short: false, tune: { rounds: 3 } } }); expect(id).toBeTruthy();
    // un joueur qui cherche une partie du niveau ne tombe pas dedans par hasard ; il peut la choisir
    const other = await open("cid", "le-bluff", { access: "LEVEL" }); expect(other).not.toBe(id); await U.joinLevelMatch(u.ben!, id, now()); await U.leaveMatch(u.ben!, id, now()); await U.leaveMatch(u.awa!, id, now()); await U.leaveMatch(u.cid!, other, now());
  });
  it("la vitrine : prix affiché, une seule fois, jamais à crédit, jamais l'insigne d'un autre", async () => {
    const v = (await S.vitrine(u.ben!, E))!; expect(v.items).toHaveLength(12); expect(v.balance).toBe(95);
    await expect(S.prendreInsigne(u.ben!, E, "couronne", 400)).rejects.toMatchObject({ status: 409 }); await expect(S.prendreInsigne(u.ben!, E, "plume", 1)).rejects.toMatchObject({ status: 409 }); await expect(S.prendreInsigne(u.ben!, E, "lingot", 1)).rejects.toMatchObject({ status: 404 });
    await Promise.all([S.prendreInsigne(u.ben!, E, "plume", 40), S.prendreInsigne(u.ben!, E, "plume", 40)]); const w = (await S.vitrine(u.ben!, E))!; expect(w).toMatchObject({ balance: 55, worn: "plume" }); await expect(S.porterInsigne(u.awa!, E, "plume")).rejects.toMatchObject({ status: 404 }); await S.porterInsigne(u.ben!, E, null); expect((await wallet("ben"))!.worn).toBeNull();
    const r = await S.registre(u.ben!, E); expect(r.mouvements[0]).toMatchObject({ kind: "vitrine", label: "plume", amount: -40, balance: 55 }); expect(r.mouvements.at(-1)!.balance).toBe(19);
    const sum = (await db.universeLedger.aggregate({ where: { studentId: u.ben!, universeId: uid }, _sum: { amount: true } }))._sum.amount; expect(sum).toBe((await wallet("ben"))!.balance);
  });
  it("la saison finie se ferme une fois, remet les titres, et la suivante s'ouvre", async () => {
    const later = new Date(Date.now() + 29 * DAY), [a, b] = await Promise.all([S.palmares(u.ben!, E, later), S.palmares(u.awa!, E, later)]); expect(a!.saison.number).toBe(2); expect(b!.saison.number).toBe(2); expect(a!.table).toEqual([]); expect(a!.past).toMatchObject([{ number: 1, rank: 1, title: "presidence" }]); expect(a!.siege).toBe("presidence"); expect(b!.siege).toBe("conseil");
    expect(await db.universeSeason.count({ where: { universeId: uid } })).toBe(2); expect(await db.universeLedger.count({ where: { kind: "titre", studentId: u.ben! } })).toBe(1); expect(a!.bourse.balance).toBe(155);
    // après une très longue pause, on repart d'aujourd'hui
    const far = new Date(Date.now() + 200 * DAY), c = (await S.palmares(u.ben!, E, far))!; expect(c.saison).toMatchObject({ number: 3, days: 28 }); await db.universeSeason.updateMany({ where: { number: 3 }, data: { startsAt: new Date(Date.now() - DAY) } });
  });
  it("un événement de l'administration ajoute son bonus à ses modes, à ses dates", async () => {
    const c = S.Reglages.parse({ evenements: [{ nom: "Semaine du bluff", modes: ["le-bluff"], debut: "2027-01-04T00:00:00Z", fin: "2027-01-11T00:00:00Z", bonus: 50 }] }), g = (mode: string, at: string) => S.gains(c, { mode, won: true, stars: 0, correct: 0, at: new Date(at) }).points;
    expect(g("le-bluff", "2027-01-05T00:00:00Z")).toBe(30); expect(g("les-encheres", "2027-01-05T00:00:00Z")).toBe(20); expect(g("le-bluff", "2027-01-11T00:00:00Z")).toBe(20);
    await expect(S.saveReglages(u.admin!, uid, { evenements: [{ ...c.evenements[0], modes: ["casino"] }] })).rejects.toMatchObject({ status: 422 }); await expect(S.saveReglages(u.admin!, uid, { saison: { jours: 1 } })).rejects.toMatchObject({ status: 422 });
    await S.saveReglages(u.admin!, uid, c); expect((await S.adminReglages(uid, new Date("2027-01-05T00:00:00Z"))).enCours).toBe(1); await S.saveReglages(u.admin!, uid, {}); expect(await db.auditLog.count({ where: { action: "universe.settings", actorUserId: u.admin! } })).toBeGreaterThanOrEqual(2);
  });
});

describe("droits en base (RLS)", () => {
  it("un élève lit sa bourse, son registre et son rang, jamais ceux d'un autre, et n'écrit rien", async () => {
    for (const t of ["universeWallet", "universeLedger", "universeStanding"] as const) { const rows = await asUser(u.ben!, (tx) => (tx[t] as unknown as { findMany(): Promise<{ studentId: string }[]> }).findMany()); expect(rows.length, t).toBeGreaterThan(0); expect(rows.every((r) => r.studentId === u.ben)).toBe(true); expect(await asUser(u.eve!, (tx) => (tx[t] as unknown as { count(a: object): Promise<number> }).count({ where: { studentId: u.ben } }))).toBe(0); }
    expect((await asUser(u.ben!, (tx) => tx.universeWallet.updateMany({ data: { balance: 9999 } }))).count).toBe(0);
    await expect(asUser(u.ben!, (tx) => tx.universeLedger.create({ data: { studentId: u.ben!, universeId: uid, kind: "partie", ref: "triche", amount: 500, balanceAfter: 500 } }))).rejects.toThrow(); await expect(asUser(u.ben!, (tx) => tx.matchWatcher.create({ data: { matchId: "00000000-0000-4000-8000-000000000000", studentId: u.ben! } }))).rejects.toThrow();
    expect(await asUser(u.ben!, (tx) => tx.universeSettings.count())).toBe(0); expect(await asUser(u.ben!, (tx) => tx.matchState.count())).toBe(0); expect(await asUser(u.admin!, (tx) => tx.universeSettings.count())).toBe(1); expect(await asUser(u.ben!, (tx) => tx.universeSeason.count())).toBeGreaterThan(0);
  });
  it("le registre ne se réécrit pas, même par le serveur ; une bourse ne passe jamais sous zéro", async () => {
    await expect(db.universeLedger.updateMany({ where: { studentId: u.ben! }, data: { amount: 1000 } })).rejects.toThrow(/registre/); await expect(db.universeWallet.updateMany({ where: { studentId: u.ben! }, data: { balance: -1 } })).rejects.toThrow();
  });
});
