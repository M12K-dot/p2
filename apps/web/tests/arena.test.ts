import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser, type PrismaClient } from "@p2/db";
import { ARENA, DEFAULT_REWARD_RULES, fighterOf, generate, type SimpleSpec } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const arena = await import("@/server/arena/service");

let db: PrismaClient;
const u: Record<string, string> = {};
/** Horloge du test. */
const T0 = new Date("2026-12-21T09:00:00Z"); // lundi
const at = (s: number) => new Date(T0.getTime() + s * 1000);

beforeAll(async () => {
  db = await freshDb();
  await db.subject.create({ data: { code: "MATH", name: "Mathématiques" } });
  await seedEq2(db, { approveAs: await makeReviewer(db) });
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 50 } });
  const cur = await db.curriculum.findFirstOrThrow();
  const other = await db.academicLevel.create({ data: { curriculumId: cur.id, code: "PREMIERE", name: "Première", order: 2 } });
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const reg = async (k: string, level: string) => { u[k] = (await registerUser(d, { kind: "STUDENT", username: `arene.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: level })).userId; };
  for (const k of ["awa", "ben", "cid", "dia"]) await reg(k, await levelId(db));
  await reg("autre", other.id);
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "prof@ex.cm", password: "maths2026t", displayName: "Prof" })).userId;
});
afterAll(() => db?.$disconnect());

const one = (s: SimpleSpec, good: boolean): unknown => {
  switch (s.type) {
    case "NUMERIC": return good ? s.expected : "987654";
    case "ROOT_SET": return good ? (s.expected.length ? s.expected.join(" ; ") : "∅") : "1000";
    case "COEFFICIENTS": return good ? s.expected : { a: "999", b: "998", c: "997" };
    case "MULTIPLE_CHOICE": return good ? s.correct : s.options.find((o) => o.id !== s.correct)!.id;
    case "EXPRESSION": return good ? s.expected : "x + 12345";
  }
};
type Q = { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
type State = { questions: Q[]; last: { safe: Q; ultimate: Q }; ultimate: boolean | null; results: unknown[] };
/** La réponse attendue, relue en base comme le ferait le serveur. */
async function reply(user: string, id: string, good: boolean) {
  const a = await db.arenaAssault.findFirstOrThrow({ where: { studentId: u[user]!, fighter: { tournamentId: id } }, orderBy: { round: "desc" } }), s = a.state as unknown as State, i = s.results.length;
  const q = i < s.questions.length ? s.questions[i]! : s.ultimate ? s.last.ultimate : s.last.safe, spec = generate(q.generator, q.seed, q.difficulty).spec;
  return { round: a.round, index: i, answer: spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((x) => [x.id, one(x.spec, good)])) : one(spec as SimpleSpec, good) };
}
async function assault(user: string, id: string, good: boolean, now: Date, ultimate = false, upTo = 99) {
  await arena.startAssault(u[user]!, id, now);
  let out: Awaited<ReturnType<typeof arena.submitStrike>> | null = null;
  const total = (await db.arenaAssault.findFirstOrThrow({ where: { studentId: u[user]!, fighter: { tournamentId: id } }, orderBy: { round: "desc" } })).state as unknown as State;
  for (let i = 0; i < Math.min(upTo, total.questions.length + 1); i++) {
    if (i === total.questions.length) await arena.chooseLast(u[user]!, id, ultimate, now);
    const r = await reply(user, id, good);
    out = await arena.submitStrike(u[user]!, id, r.round, r.index, r.answer, 0, now);
    if ("unreadable" in out) throw new Error(out.unreadable);
  }
  return out as Exclude<NonNullable<typeof out>, { unreadable: string }>;
}

describe("combat immédiat", () => {
  let id: string;
  it("deux élèves de la même classe entrent dans la même arène ; un autre niveau n'y entre pas et ne la voit pas", async () => {
    id = await arena.enterQuick(u.awa!, T0);
    expect(await arena.enterQuick(u.ben!, at(5))).toBe(id);
    expect(await arena.enterQuick(u.awa!, at(6))).toBe(id); // deux touchers, une entrée, une activité
    expect(await db.arenaFighter.count({ where: { tournamentId: id } })).toBe(2);
    await expect(arena.enterQuick(u.autre!, at(6))).rejects.toMatchObject({ status: 404 });
    await expect(arena.arenaView(u.autre!, id, at(6))).rejects.toMatchObject({ status: 404 });
    await expect(arena.startAssault(u.cid!, id, at(6))).rejects.toMatchObject({ status: 404 });
    await expect(arena.enterQuick(u.prof!, at(6))).rejects.toMatchObject({ status: 403 });
    expect((await arena.arenaView(u.awa!, id, at(6))).status).toBe("ENROLLING");
  });
  it("à la fin de l'attente, l'arène est pleine : 16 combattants, sans dire lesquels ne sont pas des élèves, sans vrai nom ni identifiant", async () => {
    const v = await arena.arenaView(u.awa!, id, at(31));
    expect(v).toMatchObject({ status: "FIGHTING", round: 1, size: 16, standing: 16, students: 2 });
    expect(v.fighters).toHaveLength(16);
    expect(new Set(v.fighters.map((f) => f.name)).size).toBe(16);
    expect(v.fighters.filter((f) => f.me)).toHaveLength(1);
    const text = JSON.stringify(v);
    expect(text).not.toMatch(/bot|Vrainom|arene\.|MOYEN|FORT/);
    for (const x of Object.values(u)) expect(text).not.toContain(x);
    const lv = (await db.arenaFighter.findMany({ where: { tournamentId: id, studentId: null } })).map((f) => f.botLevel);
    expect(lv).toHaveLength(14); expect(new Set(lv).size).toBe(3);
  });
  it("les questions arrivent sans réponse ; le coup déjà joué, l'assaut d'un autre et le mauvais ordre sont refusés", async () => {
    await arena.startAssault(u.awa!, id, at(35)); await arena.startAssault(u.awa!, id, at(36));
    const v = await arena.arenaView(u.awa!, id, at(36));
    expect(v.assault).toMatchObject({ round: 1, total: 3, power: 0, choose: false, done: false });
    expect(JSON.stringify(v.assault!.question)).not.toMatch(/"expected"|"correct"|"solution"|"seed"/);
    const r = await reply("awa", id, true);
    await expect(arena.submitStrike(u.cid!, id, 1, 0, r.answer, 0, at(40))).rejects.toMatchObject({ status: 404 });
    await expect(arena.submitStrike(u.ben!, id, 1, 0, r.answer, 0, at(40))).rejects.toMatchObject({ status: 404 });
    await expect(arena.submitStrike(u.awa!, id, 1, 1, r.answer, 0, at(40))).rejects.toMatchObject({ status: 409 });
    await expect(arena.submitStrike(u.awa!, id, 2, 0, r.answer, 0, at(40))).rejects.toMatchObject({ status: 409 });
    await expect(arena.chooseLast(u.awa!, id, true, at(40))).rejects.toMatchObject({ status: 409 });
    const both = await Promise.allSettled([arena.submitStrike(u.awa!, id, 1, 0, r.answer, 0, at(41)), arena.submitStrike(u.awa!, id, 1, 0, r.answer, 0, at(41))]);
    expect(both.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const after = await arena.arenaView(u.awa!, id, at(42));
    expect(after.assault).toMatchObject({ power: 100, results: [{ score: 1, correct: true, power: 100 }] });
  });
  it("le dernier coup se choisit une fois ; l'attaque ultime double la puissance ; l'assaut attend l'autre élève", async () => {
    const r = await reply("awa", id, true); await arena.submitStrike(u.awa!, id, 1, 1, r.answer, 0, at(50));
    const v = await arena.arenaView(u.awa!, id, at(51));
    expect(v.assault).toMatchObject({ choose: true, question: null });
    await arena.chooseLast(u.awa!, id, true, at(52));
    await expect(arena.chooseLast(u.awa!, id, false, at(52))).rejects.toMatchObject({ status: 409 });
    const x = await reply("awa", id, true), o = await arena.submitStrike(u.awa!, id, 1, 2, x.answer, 0, at(53));
    if ("unreadable" in o) throw new Error();
    expect(o.power).toBe(280); // 100 × 1,4 × 2
    expect(o.view).toMatchObject({ round: 1, status: "FIGHTING" });
    expect(o.view.assault).toMatchObject({ done: true, power: 500 });
  });
  it("l'assaut se ferme quand tous ont fini : 8 debout, le plus faible tombe et reçoit sa place", async () => {
    await assault("ben", id, false, at(60));
    const v = await arena.arenaView(u.ben!, id, at(61));
    expect(v).toMatchObject({ round: 2, standing: 8, status: "FIGHTING" });
    expect(v.me).toMatchObject({ out: 1, power: 0 });
    expect(v.me!.rank).toBeGreaterThan(8);
    await expect(arena.startAssault(u.ben!, id, at(62))).rejects.toMatchObject({ status: 409 });
    expect((await arena.arenaView(u.awa!, id, at(62))).me).toMatchObject({ out: null, rounds: [500], aura: 1 });
  });
  it("sans réponse, l'élève tombe à l'heure limite et le reste se joue d'un trait ; XP donnée une seule fois", async () => {
    const late = at(3600), v = await arena.arenaView(u.awa!, id, late);
    expect(v).toMatchObject({ status: "FINISHED", standing: 1 });
    expect(v.me).toMatchObject({ out: 2 });
    expect([...new Set(v.fighters.map((f) => f.rank))].sort((a, b) => a! - b!)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    await Promise.all([1, 2, 3].map(() => arena.arenaView(u.awa!, id, late)));
    const paid = await db.xpTransaction.findMany({ where: { studentId: u.awa!, sourceType: "arena_fighter" } });
    expect(paid.map((x) => x.amount)).toEqual([v.xp]);
    expect(await db.arenaFighter.count({ where: { tournamentId: id, studentId: { not: null }, rewardedAt: null } })).toBe(0);
  });
  it("seul dans l'arène : départ sans attendre ; tout juste avec l'ultime, on peut aller au bout", async () => {
    const start = at(7200), solo = await arena.enterQuick(u.cid!, start);
    await arena.startNow(u.awa!, solo, start).then(() => { throw new Error("un autre ne peut pas lancer"); }, (e) => expect(e.status).toBe(404));
    await arena.startNow(u.cid!, solo, start);
    let v = await arena.arenaView(u.cid!, solo, start), s = 0;
    expect(v.status).toBe("FIGHTING");
    while (v.status === "FIGHTING" && v.me!.out === null) { const o = await assault("cid", solo, true, new Date(start.getTime() + ++s * 60_000), true); v = o.view; }
    expect(v.me!.power).toBeGreaterThan(0);
    // la dernière réponse d'un assaut le ferme tout de suite
    expect(v.round > 1 || v.status === "FINISHED" || v.me!.out !== null).toBe(true);
  });
});

describe("grand tournoi", () => {
  it("lundi : inscription pour jeudi ; après le départ, l'inscription vaut pour la semaine suivante", () => {
    const a = arena.openWeek(DEFAULT_REWARD_RULES, T0), thu = new Date("2026-12-23T23:00:00Z");
    expect(a.startsAt).toEqual(thu);
    expect(arena.openWeek(DEFAULT_REWARD_RULES, new Date(thu.getTime() - 1)).key).toBe(a.key);
    const next = arena.openWeek(DEFAULT_REWARD_RULES, thu);
    expect(next.key).not.toBe(a.key);
    expect(next.startsAt.getTime() - thu.getTime()).toBe(7 * 86_400_000);
  });
  it("un assaut par jour ; finir tôt ne ferme rien ; un absent tombe ; le dimanche soir il reste un champion", async () => {
    const id = await arena.enterWeekly(u.awa!, T0);
    expect(await arena.enterWeekly(u.dia!, T0)).toBe(id);
    expect(await arena.enterWeekly(u.dia!, T0)).toBe(id);
    expect((await arena.arenaHub(u.awa!, T0)).next).toMatchObject({ enrolled: true, students: 2, id });
    expect((await arena.arenaHub(u.ben!, T0)).next).toMatchObject({ enrolled: false, students: 2 });
    const day = (n: number) => new Date("2026-12-23T23:00:00Z").getTime() + n * 86_400_000 + 3600_000;
    await assault("awa", id, true, new Date(day(0)), true);
    const v = await arena.arenaView(u.awa!, id, new Date(day(0) + 1000));
    expect(v).toMatchObject({ round: 1, standing: 16 });
    expect(v.assault).toMatchObject({ done: true, total: ARENA.questions.WEEKLY });
    const f = await arena.arenaView(u.dia!, id, new Date(day(1)));
    expect(f).toMatchObject({ round: 2, standing: 8 });
    expect(f.me).toMatchObject({ out: 1 });
    const end = await arena.arenaView(u.awa!, id, new Date(day(4)));
    expect(end).toMatchObject({ status: "FINISHED", standing: 1 });
    // quelqu'un qui n'est pas inscrit peut regarder le tournoi de sa classe
    expect((await arena.arenaView(u.ben!, id, new Date(day(4)))).me).toBeNull();
  });
});

describe("droits en base (RLS)", () => {
  it("un élève ne lit que les tournois de sa classe, jamais l'assaut d'un autre, et n'écrit rien", async () => {
    expect(await asUser(db, u.autre!, (tx) => tx.arenaTournament.count())).toBe(0);
    expect(await asUser(db, u.autre!, (tx) => tx.arenaFighter.count())).toBe(0);
    expect(await asUser(db, u.awa!, (tx) => tx.arenaTournament.count())).toBeGreaterThan(0);
    const seen = await asUser(db, u.awa!, (tx) => tx.arenaAssault.findMany({ select: { studentId: true } }));
    expect(seen.length).toBeGreaterThan(0); expect(new Set(seen.map((s) => s.studentId))).toEqual(new Set([u.awa]));
    const cheat = async (f: () => Promise<{ count: number }>) => { try { return (await f()).count; } catch { return 0; } };
    expect(await cheat(() => asUser(db, u.awa!, (tx) => tx.arenaFighter.updateMany({ data: { power: 9999 } })))).toBe(0);
    expect(await cheat(() => asUser(db, u.awa!, (tx) => tx.arenaAssault.updateMany({ data: { power: 9999 } })))).toBe(0);
    expect(await cheat(() => asUser(db, u.awa!, (tx) => tx.arenaTournament.deleteMany({})))).toBe(0);
    expect(await db.arenaFighter.count({ where: { power: 9999 } })).toBe(0);
  });
});

describe("combattant", () => {
  it("l'élève choisit parmi les siens ; un numéro inventé est refusé", async () => {
    const mine = arena.proposals(u.awa!, 2);
    expect(mine).toHaveLength(6);
    await arena.chooseFighter(u.awa!, 2, mine[3]!.seed);
    expect((await arena.arenaHub(u.awa!, T0)).me.name).toBe(mine[3]!.name);
    const foreign = arena.proposals(u.ben!, 2)[0]!.seed;
    await expect(arena.chooseFighter(u.awa!, 2, foreign)).rejects.toBeTruthy();
    expect(fighterOf(mine[3]!.seed).name).toBe(mine[3]!.name);
  });
});
