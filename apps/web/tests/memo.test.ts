/** Carnet mémo et corrections détaillées : chacun son programme, et rien avant d'avoir répondu. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { GameRules, MEMOS, baseOfKey, cardText, currentRound, generate, type GameState } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const { dueCount, lessonMemo, memoBook } = await import("@/server/memo/service");
const { MIX_SIZE, lessonsOf, routeOf, startMix } = await import("@/server/memo/ways");
const { hintsOf, reviewOf } = await import("@/server/learning/review");
const { nextStep } = await import("@/server/learning/next-step");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");
const learning = await import("@/server/learning/service");

let db: PrismaClient, n = 0;
const d = () => ({ db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() });
async function student(level: string, curriculum: string, track?: string): Promise<string> {
  const id = (await registerUser(d(), { kind: "STUDENT", username: `memo.${++n}`, password: "maths2026a", displayName: `Eleve ${n}`, levelId: await levelId(db) })).userId;
  const trackId = track ? (await db.track.findFirstOrThrow({ where: { code: track, curriculum: { code: curriculum } } })).id : null;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, curriculum), trackId } });
  return id;
}
let cm2: string, form3: string;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db);
  cm2 = await student("CM2", "CM-FR"); form3 = await student("FORM_3", "CM-EN");
}, 60_000);
afterAll(() => db?.$disconnect());

describe("carnet mémo", () => {
  it("vide tant que rien n'est publié pour la classe", async () => {
    expect(await memoBook(cm2)).toMatchObject({ chapters: [], due: [], cards: 0, hasGames: false });
  });
  it("chaque élève reçoit les compétences de sa classe, dans sa langue, une seule fois chacune", async () => {
    const reviewer = await makeReviewer(db);
    await publishJeux(db, reviewer, { levels: ["CM2", "FORM_3"] });
    const a = await memoBook(cm2), b = await memoBook(form3);
    for (const [book, level, lang] of [[a, "CM2", "fr"], [b, "FORM_3", "en"]] as const) {
      const ids = book.chapters.flatMap((c) => c.skills.map((s) => s.id));
      const mine = new Set((await db.exercise.findMany({ where: { status: "PUBLISHED", chapter: { academicLevel: { code: level } } }, select: { generator: true } })).map((e) => baseOfKey(e.generator!)));
      expect(book.lang).toBe(lang); expect(book.hasGames).toBe(true);
      expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThan(8);
      expect(ids.filter((i) => !mine.has(i))).toEqual([]);
      for (const s of book.chapters.flatMap((c) => c.skills)) { expect(s.tips.length).toBeGreaterThanOrEqual(2); expect(s.cards.length).toBeGreaterThanOrEqual(3); expect(s.due).toBe(false); expect(s.mastery).toBeNull(); }
    }
    expect(JSON.stringify(b)).not.toMatch(/[«»]/);
    expect(a.chapters.map((c) => c.slug)).not.toContain("jeux-boss");
  });
  it("les cartes au-delà du niveau 2 ne sortent pas d'une classe qui s'y arrête", async () => {
    const all = (await db.exercise.findMany({ where: { generator: { contains: "-base." } }, select: { generator: true, chapter: { select: { academicLevel: { select: { code: true } } } } }, distinct: ["generator"] }));
    expect(all.length).toBeGreaterThan(0);
    const shown = (await memoBook(form3)).chapters.flatMap((c) => c.skills), capped = shown.filter((s) => all.some((e) => e.chapter.academicLevel?.code === "FORM_3" && e.generator!.startsWith(`memo-${s.id}-base.`)));
    expect(capped.length).toBeGreaterThan(0);
    for (const s of capped) for (const c of MEMOS[s.id].plus!.cards) expect(s.cards.map((x) => x.q), s.id).not.toContain(cardText(c, "en")[0]);
  });
  it("une compétence due apparaît chez son élève, jamais chez un camarade", async () => {
    const other = await student("CM2", "CM-FR"), skill = await db.skill.findFirstOrThrow({ where: { code: "CM2_OPERATIONS" } });
    await db.learningProgress.create({ data: { studentId: cm2, skillId: skill.id, mastery: 0.4, attempts: 3, correct: 1, status: "FRAGILE", nextReviewAt: new Date(Date.now() - 1000) } });
    expect((await memoBook(cm2)).due.map((s) => [s.id, s.mastery])).toEqual([["operations", 0.4]]);
    expect(await dueCount(cm2)).toBe(1); expect(await dueCount(other)).toBe(0);
    expect(await dueCount(cm2, new Date(Date.now() - 86_400_000))).toBe(0);
  });
  it("chaque compétence mène à sa leçon : ouverte, elle s'ouvre vraiment ; fermée, le lien reste sur le chapitre", async () => {
    const read = async (u: string) => (await memoBook(u)).chapters.flatMap((c) => c.skills.map((k) => ({ ...k, slug: c.slug })));
    const linked = (await read(cm2)).filter((k) => k.lesson);
    expect(linked.length).toBeGreaterThan(8); expect(linked.some((k) => k.lesson!.open)).toBe(true);
    for (const k of linked) {
      const [, chapter, lesson] = /^\/eleve\/chapitre\/([^/]+)(?:\/lecon\/([^/]+))?$/.exec(k.lesson!.href)!;
      expect(chapter).toBe(k.slug); expect(!!lesson).toBe(k.lesson!.open);
      if (lesson) expect((await learning.lessonPage(cm2, chapter!, lesson)).lesson.title).toBe(k.lesson!.title);
    }
    // valider une leçon ouvre la suivante, chez cet élève seulement
    const shut = linked.find((k) => !k.lesson!.open)!, lessons = await db.lesson.findMany({ where: { chapter: { slug: shut.slug, academicLevel: { code: "CM2" } } }, orderBy: { order: "asc" } });
    const before = lessons[lessons.findIndex((l) => l.title === shut.lesson!.title) - 1]!, other = await student("CM2", "CM-FR");
    await db.lessonProgress.create({ data: { studentId: other, lessonId: before.id, status: "COMPLETED", completedAt: new Date() } });
    expect((await read(other)).find((k) => k.id === shut.id)!.lesson!.open).toBe(true);
    expect((await read(cm2)).find((k) => k.id === shut.id)!.lesson!.open).toBe(false);
  });
  it("réservé aux élèves", async () => {
    const t = (await registerUser(d(), { kind: "TEACHER", email: "prof.memo@ex.cm", password: "maths2026t", displayName: "Prof" })).userId;
    await expect(memoBook(t)).rejects.toMatchObject({ status: 403 });
  });
  it("la leçon montre la technique de sa propre compétence", async () => {
    const l = await db.lesson.findFirstOrThrow({ where: { slug: "methode-operations", chapter: { academicLevel: { code: "CM2" } } } });
    expect((await lessonMemo(cm2, l.id)).skills.map((s) => s.id)).toEqual(["operations"]);
  });
});

describe("les cinq façons : exercices mélangés et chemin", () => {
  it("six exercices de trois leçons de la classe, jamais deux pareils de suite, sans la réponse", async () => {
    const book = await memoBook(form3), items = await startMix(form3, []);
    expect(items).toHaveLength(MIX_SIZE); expect(new Set(items.map((i) => i.lesson)).size).toBe(3); expect(new Set(items.map((i) => i.slug)).size).toBe(3);
    expect(items.every((x, i) => i === 0 || x.lesson !== items[i - 1]!.lesson)).toBe(true);
    const mine = new Set(lessonsOf(book).map((l) => l.id)); expect(items.every((i) => mine.has(i.lesson as never) && i.exercise.lang === "en")).toBe(true);
    expect(new Set(items.map((i) => i.exercise.token)).size).toBe(MIX_SIZE);
    expect(JSON.stringify(items)).not.toMatch(/"(correct|expected|solution|explanations|spec|seed)"/);
  });
  it("une leçon d'une autre classe est refusée, comme un mélange d'une seule leçon", async () => {
    const other = lessonsOf(await memoBook(form3)).find((l) => !["operations", "conversion"].includes(l.id))!, mine = new Set(lessonsOf(await memoBook(cm2)).map((l) => l.id as string));
    const foreign = lessonsOf(await memoBook(form3)).map((l) => l.id as string).find((id) => !mine.has(id)) ?? other.id;
    await expect(startMix(cm2, [foreign, "operations", "conversion"])).rejects.toMatchObject({ status: 403 });
    await expect(startMix(cm2, ["inventee", "operations"])).rejects.toMatchObject({ status: 403 });
    await expect(startMix(cm2, ["operations"])).rejects.toMatchObject({ status: 422 });
    const t = (await registerUser(d(), { kind: "TEACHER", email: "prof.melange@ex.cm", password: "maths2026t", displayName: "Prof" })).userId;
    await expect(startMix(t, [])).rejects.toMatchObject({ status: 403 });
  });
  it("la réponse est corrigée par le serveur, une seule fois, et seulement pour cet élève", async () => {
    const me = await student("CM2", "CM-FR"), other = await student("CM2", "CM-FR"), [item] = await startMix(me, ["operations", "conversion"]);
    const ex = item!.exercise, wrong = ex.input === "number" ? "123456789" : ex.choices ? ex.choices[0]!.id : ex.parts ? Object.fromEntries(ex.parts.map((p) => [p.id, p.choices?.[0]?.id ?? "1"])) : "1";
    await expect(learning.submitExercise(other, ex.token, wrong, 0, 1000, item!.slug)).rejects.toMatchObject({ status: 403 });
    const out = await learning.submitExercise(me, ex.token, wrong, 0, 1000, item!.slug);
    if ("unreadable" in out) throw new Error(out.unreadable);
    expect(out.lesson).toBeNull(); expect(out.next).toBeNull(); expect(out.solution.length).toBeGreaterThan(0);
    const att = await db.exerciseAttempt.findMany({ where: { studentId: me } }); expect(att.map((a) => a.context)).toEqual(["PRACTICE"]);
    expect((await db.learningProgress.findMany({ where: { studentId: me } })).map((p) => p.attempts)).toEqual([1]);
    expect(await db.exerciseAttempt.count({ where: { studentId: other } })).toBe(0);
    await expect(learning.submitExercise(me, ex.token, wrong, 0, 1000, item!.slug)).rejects.toMatchObject({ status: 409 });
  });
  it("offre gratuite : pas plus d'exercices que d'activités restantes, puis un message clair", async () => {
    const me = await student("CM2", "CM-FR"), limit = (value: number) => db.appSetting.update({ where: { key: "billing.freeDailyActivities" }, data: { value } });
    try {
      await limit(2); expect(await startMix(me, [])).toHaveLength(2);
      await limit(0); await expect(startMix(me, [])).rejects.toMatchObject({ status: 402 });
    } finally { await limit(1000); }
  });
  it("un exercice du mélange ne dépasse jamais le niveau publié pour la classe", async () => {
    const strong = await student("CM2", "CM-FR"), skills = await db.skill.findMany({ where: { code: { startsWith: "CM2_" } } });
    await db.learningProgress.createMany({ data: skills.map((s) => ({ studentId: strong, skillId: s.id, mastery: 0.99, attempts: 9, correct: 9, status: "MASTERED" as const })) });
    for (const l of lessonsOf(await memoBook(strong))) {
      const max = Math.max(...(await db.exercise.findMany({ where: { status: "PUBLISHED", generator: `${l.id}.fr.v1`, chapter: { academicLevel: { code: "CM2" } } }, select: { difficulty: true } })).map((e) => e.difficulty));
      const [x] = await startMix(strong, [l.id, l.id === "operations" ? "conversion" : "operations"]); expect(x!.exercise.difficulty, l.id).toBeLessThanOrEqual(max);
    }
  });
  it("le chemin : une méthode à rejouer avec d'autres nombres, sinon les cartes de la leçon", () => {
    for (let s = 1; s < 40; s++) for (const id of ["pourcentage", "equation-1", "pgcd-ppcm", "pythagore"]) {
      const r = routeOf(id, "en", s * 31)!;
      expect(r.replay.goal).not.toBe(r.learn.goal); expect(r.replay.lines.length).toBe(r.learn.lines.length);
      expect(r.learn.lines.length).toBeGreaterThanOrEqual(2); expect(r.learn.lines.length).toBeLessThanOrEqual(5); expect(new Set(r.replay.lines).size).toBe(r.replay.lines.length);
    }
    expect(routeOf("premiers", "fr")).toBeNull();
  });
});

describe("correction : ce qu'on apprend, et quand", () => {
  it("un QCM explique chaque proposition, et un seul indice en écarte une fausse", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const i = generate("memo-operations.fr.v1", seed, 2);
      if (i.spec.type !== "MULTIPLE_CHOICE") throw new Error("QCM attendu");
      const r = reviewOf(i.spec, i.solution, "memo-operations.fr.v1", "fr", seed), good = i.spec.options.find((o) => o.id === (i.spec as { correct: string }).correct)!;
      expect(r.options!.filter((o) => o.correct).map((o) => o.label)).toEqual([good.label]);
      expect(r.options!.filter((o) => !o.correct).every((o) => o.why)).toBe(true);
      expect(r.memo?.text).toBeTruthy();
      const h = hintsOf({ ...i, lang: "fr" });
      expect(h.length).toBe(i.hints.length + 1);
      expect(h.at(-1)).not.toContain(`écarter « ${good.label} »`);
    }
  });
  it("avec deux choix, aucun indice n'écarte une réponse", () => {
    const spec = { type: "MULTIPLE_CHOICE" as const, options: [{ id: "a", label: "oui" }, { id: "b", label: "non" }], correct: "a", explanations: { b: "non, car…" } };
    expect(hintsOf({ spec, hints: ["x"], lang: "fr" })).toEqual(["x"]);
  });
  it("la page de jeu n'a ni raisons ni technique avant la réponse ; elles arrivent avec la correction", async () => {
    const a = await arena(cm2), g = a.chapters.find((c) => c.kind === "memo")!.games[0]!;
    const v = await games.startGame(cm2, g.code, 1);
    expect(JSON.stringify(v)).not.toMatch(/"(review|options|why|correct":true|explanations|memo)"/);
    const row = await db.gameSession.findUniqueOrThrow({ where: { id: v.sessionId }, include: { game: true } });
    const r = currentRound(GameRules.parse(row.game.rules), (row.state as { game: GameState }).game)!, spec = generate(r.generator, r.seed, r.difficulty).spec;
    const answer = spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((p) => [p.id, (p.spec as { correct: string }).correct])) : (spec as { correct: string }).correct;
    // un nombre d'indices farfelu est ramené au nombre réel
    const out = await games.submitRound(cm2, v.sessionId, 0, answer, 999);
    if ("unreadable" in out) throw new Error("illisible");
    expect(out.verdict.correct).toBe(true); expect(out.review.memo).not.toBeNull();
    const att = await db.exerciseAttempt.findFirstOrThrow({ where: { studentId: cm2, contextId: v.sessionId } });
    expect(att.hintsUsed).toBeLessThanOrEqual(4);
  });
});

describe("boss de classe et prochaine étape", () => {
  it("le nombre de victoires demandé ne dépend que des jeux du programme ; un mémo gagné y compte", async () => {
    const id = await student("CM2", "CM-FR"), a = await arena(id);
    const lessons = a.chapters.filter((c) => c.kind === "lesson").reduce((k, c) => k + c.games.length, 0), extra = a.chapters.filter((c) => c.kind !== "lesson").flatMap((c) => c.games);
    expect(extra.length).toBeGreaterThan(5);
    const gate = a.bosses[0]!.games[0]!.gate!;
    expect(gate).toEqual({ won: 0, needed: Math.ceil(lessons * 0.5) });
    const g = await db.game.findUniqueOrThrow({ where: { code: extra[0]!.code } });
    await db.gameSession.create({ data: { studentId: id, gameId: g.id, seed: "1", status: "WON", endedAt: new Date(), state: { game: { baseDifficulty: 1 } } } });
    expect((await arena(id)).bosses[0]!.games[0]!.gate).toEqual({ won: 1, needed: gate.needed });
  });
  it("reprendre d'abord, réviser ensuite, sinon avancer dans le programme", async () => {
    const id = await student("CM2", "CM-FR"), a = await arena(id), first = nextStep(a, 0);
    expect(first).toMatchObject({ kind: "play", chapter: a.chapters[0]!.slug, level: 1 });
    expect(nextStep(a, 4)).toEqual({ kind: "review", due: 4 });
    const v = await games.startGame(id, a.chapters[1]!.games[0]!.code, 1);
    expect(nextStep(await arena(id), 4)).toMatchObject({ kind: "resume", game: { code: v.game.code } });
    expect(nextStep({ chapters: [], bosses: [] }, 0)).toBeNull();
  });
  it("le chapitre de mémo n'est pas une leçon à réviser", async () => {
    expect((await learning.studentChapters(cm2)).flatMap((s) => s.chapters.map((c) => c.slug)).some((s) => /memo|defis/.test(s))).toBe(false);
  });
});
