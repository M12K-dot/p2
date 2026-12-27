import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser, type PrismaClient } from "@p2/db";
import { GameRules, currentRound, fighterOf, generate, levelFromXp, DEFAULT_REWARD_RULES, type GameState, type SimpleSpec } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const learning = await import("@/server/learning/service");
const games = await import("@/server/games/service");
const gam = await import("@/server/gamification/service");
const lb = await import("@/server/gamification/leaderboard");

const CH = "equations-second-degre";
let db: PrismaClient;
const ids: Record<string, string> = {};

beforeAll(async () => {
  db = await freshDb();
  await db.subject.create({ data: { code: "MATH", name: "Mathématiques" } });
  await seedEq2(db, { approveAs: await makeReviewer(db) });
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  ids.a = (await registerUser(d, { kind: "STUDENT", username: "jeu.alpha", password: "maths2026a", displayName: "Alpha Vrai Nom", levelId: await levelId(db) })).userId;
  ids.b = (await registerUser(d, { kind: "STUDENT", username: "jeu.beta", password: "maths2026b", displayName: "Beta Vrai Nom", levelId: await levelId(db) })).userId;
  ids.c = (await registerUser(d, { kind: "STUDENT", username: "jeu.gamma", password: "maths2026c", displayName: "Gamma", levelId: await levelId(db) })).userId;
  ids.t = (await registerUser(d, { kind: "TEACHER", email: "prof@ex.cm", password: "maths2026t", displayName: "Prof" })).userId;
});
afterAll(() => db?.$disconnect());

const ideal = (s: SimpleSpec): unknown => {
  switch (s.type) {
    case "NUMERIC": return s.expected;
    case "ROOT_SET": return s.expected.length ? s.expected.join(" ; ") : "∅";
    case "COEFFICIENTS": return s.expected;
    case "MULTIPLE_CHOICE": return s.correct;
    case "EXPRESSION": return s.expected;
  }
};
const wrong = (s: SimpleSpec): unknown => {
  switch (s.type) {
    case "NUMERIC": return "987654";
    case "ROOT_SET": return "1000";
    case "COEFFICIENTS": return { a: "999", b: "998", c: "997" };
    case "MULTIPLE_CHOICE": return s.options.find((o) => o.id !== s.correct)!.id;
    case "EXPRESSION": return "x + 12345";
  }
};
/** Recalcule la réponse de la manche courante comme le serveur, depuis l'état en base. */
async function answerRound(sessionId: string, kind: "ideal" | "wrong") {
  const s = await db.gameSession.findUniqueOrThrow({ where: { id: sessionId }, include: { game: true } });
  const rules = GameRules.parse(s.game.rules);
  const r = currentRound(rules, (s.state as { game: GameState }).game)!;
  const spec = generate(r.generator, r.seed, r.difficulty).spec;
  const f = kind === "ideal" ? ideal : wrong;
  return spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((x) => [x.id, f(x.spec)])) : f(spec as SimpleSpec);
}
async function completeLessons(userId: string, slugs: string[]) {
  const lessons = await db.lesson.findMany({ where: { slug: { in: slugs } } });
  for (const l of lessons) await db.lessonProgress.upsert({ where: { studentId_lessonId: { studentId: userId, lessonId: l.id } }, create: { studentId: userId, lessonId: l.id, status: "COMPLETED", completedAt: new Date() }, update: { status: "COMPLETED" } });
}
async function play(userId: string, code: string, kinds: ("ideal" | "wrong")[]) {
  let v = await games.startGame(userId, code);
  let last: Awaited<ReturnType<typeof games.submitRound>> | null = null;
  for (const k of kinds) {
    if (v.status !== "IN_PROGRESS") break;
    last = await games.submitRound(userId, v.sessionId, v.roundIndex, await answerRound(v.sessionId, k), 0);
    if ("unreadable" in last) throw new Error(last.unreadable);
    v = last.view;
  }
  return { v, last };
}
const ALL = ["comprendre", "coefficients", "discriminant", "nombre-de-solutions", "racines", "problemes"];

describe("jeux : accès", () => {
  it("un jeu verrouillé refuse de démarrer (403) et dit quoi faire", async () => {
    const page = await games.gamesForChapter(ids.a!, CH);
    if (page.kind !== "lesson") throw new Error(page.kind);
    const list = page.lesson;
    expect(list.games).toHaveLength(5);
    expect(list.games.at(-1)!.boss).toBe(true);
    expect(list.games.every((g) => !g.unlocked && g.lockReason)).toBe(true);
    await expect(games.startGame(ids.a!, "cinq-portes")).rejects.toMatchObject({ status: 403 });
    await expect(games.startGame(ids.a!, "jeu-inconnu")).rejects.toMatchObject({ status: 404 });
  });
  it("une fois les leçons validées, la partie démarre sans exposer la réponse", async () => {
    await completeLessons(ids.a!, ALL);
    const v = await games.startGame(ids.a!, "cinq-portes");
    expect(v.status).toBe("IN_PROGRESS");
    expect(v.round!.index).toBe(0);
    expect(v.lives).toBe(3);
    const json = JSON.stringify(v);
    expect(json).not.toMatch(/"expected"|"correct"|answerSpec|"spec"|"seed"/);
    // reprise de la même partie, pas une nouvelle
    expect((await games.startGame(ids.a!, "cinq-portes")).sessionId).toBe(v.sessionId);
    await games.abandonGame(ids.a!, v.sessionId);
  });
});

describe("jeux : arbitrage serveur", () => {
  it("cinq bonnes réponses : victoire, XP de partie, tentatives GAME enregistrées", async () => {
    const before = await db.student.findUniqueOrThrow({ where: { userId: ids.a! } });
    const { v, last } = await play(ids.a!, "cinq-portes", ["ideal", "ideal", "ideal", "ideal", "ideal"]);
    expect(v.status).toBe("WON");
    expect(v.debrief).toMatchObject({ rounds: 5, succeeded: 5 });
    expect(await db.exerciseAttempt.count({ where: { contextId: v.sessionId, context: "GAME" } })).toBe(5);
    const r = (last as Exclude<typeof last, null | { unreadable: string }>).rewards;
    expect(r.gained.map((g) => g.label)).toEqual(expect.arrayContaining(["Partie jouée : Les cinq portes", "Victoire : Les cinq portes"]));
    const after = await db.student.findUniqueOrThrow({ where: { userId: ids.a! } });
    expect(after.xpTotal).toBeGreaterThan(before.xpTotal);
  });
  it("rejouer une manche déjà jouée est refusé (409), une partie finie aussi", async () => {
    const v = await games.startGame(ids.a!, "chasse-erreur");
    const ans = await answerRound(v.sessionId, "ideal");
    await games.submitRound(ids.a!, v.sessionId, 0, ans, 0);
    await expect(games.submitRound(ids.a!, v.sessionId, 0, ans, 0)).rejects.toMatchObject({ status: 409 });
    await expect(games.submitRound(ids.a!, v.sessionId, 5, ans, 0)).rejects.toMatchObject({ status: 409 });
    await games.abandonGame(ids.a!, v.sessionId);
    await expect(games.submitRound(ids.a!, v.sessionId, 1, ans, 0)).rejects.toMatchObject({ status: 409 });
  });
  it("une saisie illisible n'est ni comptée ni enregistrée", async () => {
    const v = await games.startGame(ids.a!, "forge-formule");
    const n = await db.exerciseAttempt.count({ where: { contextId: v.sessionId } });
    const r = await games.submitRound(ids.a!, v.sessionId, 0, { moins_b: "", delta: "", deux_a: "", racines: "" }, 0);
    expect("unreadable" in r).toBe(true);
    expect(await db.exerciseAttempt.count({ where: { contextId: v.sessionId } })).toBe(n);
    expect((await games.gameSession(ids.a!, v.sessionId)).roundIndex).toBe(0);
    await games.abandonGame(ids.a!, v.sessionId);
  });
  it("anti-IDOR : un autre élève ne peut ni voir ni jouer ni abandonner la partie", async () => {
    await completeLessons(ids.b!, ALL);
    const v = await games.startGame(ids.a!, "paires-solutions");
    const ans = await answerRound(v.sessionId, "ideal");
    await expect(games.gameSession(ids.b!, v.sessionId)).rejects.toMatchObject({ status: 404 });
    await expect(games.submitRound(ids.b!, v.sessionId, 0, ans, 0)).rejects.toMatchObject({ status: 404 });
    await expect(games.abandonGame(ids.b!, v.sessionId)).rejects.toMatchObject({ status: 404 });
    expect((await games.gameSession(ids.a!, v.sessionId)).status).toBe("IN_PROGRESS");
    await games.abandonGame(ids.a!, v.sessionId);
  });
  it("un enseignant d'une autre classe ne voit pas la partie (404)", async () => {
    const s = await db.gameSession.findFirstOrThrow({ where: { studentId: ids.a! } });
    await expect(games.gameSession(ids.t!, s.id)).rejects.toMatchObject({ status: 404 });
  });
});

describe("Boss Battle", () => {
  it("trois erreurs : défaite, le boss garde ses PV, aucune XP de victoire", async () => {
    const { v } = await play(ids.a!, "gardien-discriminant", ["wrong", "wrong", "wrong"]);
    expect(v.status).toBe("LOST");
    expect(v.lives).toBe(0);
    expect(v.boss!.hp).toBe(100);
    expect(await db.xpTransaction.count({ where: { studentId: ids.a!, reason: "BOSS_VICTORY" } })).toBe(0);
    expect(await db.exerciseAttempt.count({ where: { contextId: v.sessionId, context: "BOSS" } })).toBe(3);
  });
  it("cinq bonnes réponses battent le Gardien : 150 XP et trophée, une seule fois", async () => {
    const { v, last } = await play(ids.a!, "gardien-discriminant", Array(8).fill("ideal"));
    expect(v.status).toBe("WON");
    expect(v.boss!.hp).toBe(0);
    const r = (last as { rewards: { gained: { label: string; xp: number }[]; badges: { code: string }[] } }).rewards;
    expect(r.gained).toContainEqual({ label: "Victoire contre Le Gardien du discriminant", xp: 150 });
    expect(r.badges.map((b) => b.code)).toContain("TROPHEE_GARDIEN");
    const trophy = await db.badge.findUniqueOrThrow({ where: { code: "TROPHEE_GARDIEN" } });
    expect(await db.userBadge.count({ where: { userId: ids.a!, badgeId: trophy.id } })).toBe(1);
    // deuxième victoire : pas de second trophée ; le boss ne paie plein tarif qu'à chaque nouveau niveau
    await play(ids.a!, "gardien-discriminant", Array(8).fill("ideal"));
    expect(await db.userBadge.count({ where: { userId: ids.a!, badgeId: trophy.id } })).toBe(1);
  });
});

describe("récompenses", () => {
  it("l'XP totale de l'élève est exactement la somme de ses gains, et le niveau suit la courbe", async () => {
    const s = await db.student.findUniqueOrThrow({ where: { userId: ids.a! } });
    const sum = await db.xpTransaction.aggregate({ where: { studentId: ids.a! }, _sum: { amount: true } });
    expect(s.xpTotal).toBe(sum._sum.amount);
    expect(s.level).toBe(levelFromXp(DEFAULT_REWARD_RULES, s.xpTotal).level);
    expect(s.currentStreak).toBe(1);
  });
  it("une bonne réponse en leçon rapporte de l'XP, une mauvaise non ; le même exercice n'est jamais payé deux fois", async () => {
    const st = await learning.chapterState(ids.c!, CH);
    const ex = await learning.startLessonExercise(ids.c!, CH, st.lessons[0]!.slug);
    const p = JSON.parse(Buffer.from(ex.token.split(".")[0]!, "base64url").toString()) as { e: string; s: number; d: 1 | 2 | 3 };
    const row = await db.exercise.findUniqueOrThrow({ where: { id: p.e } });
    const spec = learning.instanceOf(row, p.s, p.d).spec as SimpleSpec;
    const ok = await learning.submitExercise(ids.c!, ex.token, ideal(spec), 0, 5000, CH);
    expect("rewards" in ok && ok.rewards.xp).toBeGreaterThan(0);
    await expect(learning.submitExercise(ids.c!, ex.token, ideal(spec), 0, 5000, CH)).rejects.toMatchObject({ status: 409 });
    const ex2 = (ok as { next: { token: string } }).next;
    const p2 = JSON.parse(Buffer.from(ex2.token.split(".")[0]!, "base64url").toString()) as { e: string; s: number; d: 1 | 2 | 3 };
    const spec2 = learning.instanceOf(await db.exercise.findUniqueOrThrow({ where: { id: p2.e } }), p2.s, p2.d).spec as SimpleSpec;
    const ko = await learning.submitExercise(ids.c!, ex2.token, wrong(spec2), 0, 5000, CH);
    expect("rewards" in ko && ko.rewards.gained.filter((g) => g.label.startsWith("Bonne"))).toEqual([]);
    const keys = await db.xpTransaction.findMany({ where: { studentId: ids.c! }, select: { idempotencyKey: true } });
    expect(new Set(keys.map((k) => k.idempotencyKey)).size).toBe(keys.length);
  });
  it("missions du jour créées à la première activité, avec progression", async () => {
    const prof = await gam.rewardsProfile(ids.c!);
    expect(prof!.missions.filter((m) => m.kind === "DAILY")).toHaveLength(3);
    expect(prof!.missions.filter((m) => m.kind === "WEEKLY")).toHaveLength(3);
    const correct = prof!.missions.find((m) => m.code === "semaine-25-justes")!;
    expect(correct.progress).toBe(1);
    expect(prof!.badges.find((b) => b.code === "PREMIER_PAS")!.awardedAt).toBeNull();
    expect(prof!.badges.find((b) => b.code === "SANS_FILET_10")!.progress).toEqual({ done: 1, target: 10 });
  });
  it("le profil d'un autre élève n'est pas lisible (RLS) : on ne lit que soi", async () => {
    const mine = await gam.rewardsProfile(ids.b!);
    expect(mine!.pseudonym).not.toBe((await db.student.findUniqueOrThrow({ where: { userId: ids.a! } })).pseudonym);
  });
});

describe("classements", () => {
  it("les élèves d'un même niveau sont classés ensemble, sous leur nom de combat, jamais sous leur nom ; qui se retire disparaît", async () => {
    await gam.setLeaderboardOptIn(ids.c!, false);
    const r = await lb.leaderboards(ids.c!, "ALL_TIME");
    expect(r.optIn).toBe(false);
    const global = r.boards.find((b) => b.scope === "GLOBAL")!;
    const sa = await db.student.findUniqueOrThrow({ where: { userId: ids.a! } });
    expect(global.entries.map((e) => e.displayName)).toContain(fighterOf(sa.fighterSeed).name);
    expect(global.title).toBe("Tous les élèves de Seconde");
    expect(JSON.stringify(r)).not.toMatch(/Alpha Vrai Nom|jeu\.alpha|Alpha#/);
    expect(global.entries.some((e) => e.me)).toBe(false);
    expect(global.me.rank).toBeNull();
  });
  it("se retirer efface sa ligne tout de suite", async () => {
    await gam.setLeaderboardOptIn(ids.a!, false);
    const r = await lb.leaderboards(ids.a!, "ALL_TIME", new Date(Date.now() + 3600_000));
    expect(r.boards.find((b) => b.scope === "GLOBAL")!.entries.some((e) => e.me)).toBe(false);
  });
  it("classement de classe : visible des membres, pas d'un élève d'une autre classe", async () => {
    await gam.setLeaderboardOptIn(ids.a!, true);
    const cls = await db.class.create({ data: { teacherId: ids.t!, academicLevelId: (await db.academicLevel.findFirstOrThrow()).id, name: "2nde C", schoolYear: "2026-2027" } });
    await db.classMembership.create({ data: { classId: cls.id, studentId: ids.a!, status: "ACTIVE" } });
    const later = new Date(Date.now() + 20 * 60_000); // vingt minutes : le classement est recalculé, sans changer de semaine un dimanche soir
    const a = await lb.leaderboards(ids.a!, "WEEKLY", later);
    const classBoard = a.boards.find((b) => b.scope === "CLASS")!;
    expect(classBoard.title).toBe("Classe 2nde C");
    expect(classBoard.me.rank).toBe(1);
    const b = await lb.leaderboards(ids.b!, "WEEKLY", later);
    expect(b.boards.some((x) => x.scope === "CLASS")).toBe(false);
    expect(await db.leaderboard.count({ where: { scope: "CLASS", scopeId: cls.id } })).toBe(1);
    // RLS : même en requête directe, un non-membre ne lit pas le classement de la classe
    expect(await asUser(db, ids.b!, (tx) => tx.leaderboard.count({ where: { scope: "CLASS" } }))).toBe(0);
    expect(await asUser(db, ids.a!, (tx) => tx.leaderboard.count({ where: { scope: "CLASS" } }))).toBe(1);
    expect(await asUser(db, ids.t!, (tx) => tx.leaderboard.count({ where: { scope: "CLASS" } }))).toBe(1);
  });
  it("classe mise en privé par l'enseignant : pas de classement de classe", async () => {
    const cls = await db.class.findFirstOrThrow({ where: { name: "2nde C" } });
    await db.class.update({ where: { id: cls.id }, data: { leaderboardVisibility: "PRIVATE" } });
    const a = await lb.leaderboards(ids.a!, "WEEKLY", new Date(Date.now() + 40 * 60_000));
    expect(a.boards.some((x) => x.scope === "CLASS")).toBe(false);
  });
});

describe("avantages réservés aux abonnés", () => {
  const reserve = (off: string[]) => {
    const value = Object.fromEntries(off.map((k) => [k, false]));
    return db.appSetting.upsert({ where: { key: "billing.freeBenefits" }, create: { key: "billing.freeBenefits", value }, update: { value } });
  };
  it("boss et niveau 3 : refusés sans abonnement, ouverts avec Premium, partie commencée jamais coupée", async () => {
    const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
    const id = (await registerUser(d, { kind: "STUDENT", username: "jeu.delta", password: "maths2026d", displayName: "Delta", levelId: await levelId(db) })).userId;
    await db.appSetting.upsert({ where: { key: "billing.freeDailyActivities" }, create: { key: "billing.freeDailyActivities", value: 500 }, update: { value: 500 } });
    const all = await db.lesson.findMany({ select: { slug: true } });
    await completeLessons(id, all.map((l) => l.slug));
    const { arena } = await import("@/server/games/catalog");
    const cards = [...(await arena(id)).chapters, ...(await arena(id)).bosses].flatMap((c) => c.games);
    const boss = cards.find((g) => g.boss)!, plain = cards.find((g) => !g.boss && g.unlocked && g.maxStars === 3)!;
    expect(boss).toBeTruthy();
    await reserve(["boss", "jeux_niveau3"]);
    expect(boss.unlocked).toBe(true);
    await expect(games.startGame(id, boss.code)).rejects.toMatchObject({ status: 402, benefit: "boss" });
    // le niveau 3 gagné reste réservé
    const g = await db.game.findUniqueOrThrow({ where: { code: plain.code } });
    for (const lvl of [1, 2]) await db.gameSession.create({ data: { studentId: id, gameId: g.id, seed: "1", status: "WON", accuracy: 1, endedAt: new Date(), state: { game: { baseDifficulty: lvl } } } });
    await expect(games.startGame(id, plain.code, 3)).rejects.toMatchObject({ status: 402, benefit: "jeux_niveau3" });
    expect(await db.gameSession.count({ where: { studentId: id, status: "IN_PROGRESS" } })).toBe(0);
    expect(await db.usageQuota.count({ where: { userId: id } })).toBe(0);
    await db.learningProgress.updateMany({ where: { studentId: id }, data: { mastery: 1 } });
    const plan = await db.subscriptionPlan.create({ data: { code: "PREMIUM", name: "Premium", audience: "PARENT", priceAmount: 0, interval: "MONTH", features: {}, isPremium: true } });
    const grant = await db.accessGrant.create({ data: { planId: plan.id, userId: id, endsAt: new Date(Date.now() + 86_400_000) } });
    const v = await games.startGame(id, plain.code, 3);
    expect(v.baseDifficulty).toBe(3);
    await db.accessGrant.update({ where: { id: grant.id }, data: { revokedAt: new Date() } });
    expect((await games.startGame(id, plain.code)).sessionId).toBe(v.sessionId);
    await db.accessGrant.update({ where: { id: grant.id }, data: { revokedAt: null } });
    expect((await games.startGame(id, boss.code)).boss).not.toBeNull();
    await reserve([]);
  });
});
