/** Jeux de toutes les classes : qui voit quoi, qui peut jouer quoi, et ce que rapporte une partie. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ARCADE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { fighterOf, CLASSES, GameRules, currentRound, generate, type AnswerSpec, type GameState } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { idealBoard, isBoardType, wrongBoard } from "../../../packages/pedagogy/tests/board-answers";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const { arena } = await import("@/server/games/catalog");
const games = await import("@/server/games/service");
const learning = await import("@/server/learning/service");
const { subjectsOf, byType } = await import("@/lib/arena-view");
const gam = await import("@/server/gamification/service");
const lb = await import("@/server/gamification/leaderboard");

let db: PrismaClient, reviewer: string;
let n = 0;
async function student(level: string, curriculum: string, track?: string): Promise<string> {
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const id = (await registerUser(d, { kind: "STUDENT", username: `arene.${++n}`, password: "maths2026a", displayName: `Eleve ${n}`, levelId: await levelId(db) })).userId;
  // classe et série posées directement : les classes techniques sont fermées à l'inscription
  const trackId = track ? (await db.track.findFirstOrThrow({ where: { code: track, curriculum: { code: curriculum } } })).id : null;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, curriculum), trackId } });
  return id;
}

beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  reviewer = await makeReviewer(db);
  await seedEq2(db, { approveAs: reviewer });
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db);
}, 60_000);
afterAll(() => db?.$disconnect());

/** Réponse juste, dans la forme envoyée par le navigateur. */
function right(spec: AnswerSpec): unknown {
  if (isBoardType(spec.type)) return idealBoard(spec);
  switch (spec.type) {
    case "NUMERIC": case "EXPRESSION": case "COEFFICIENTS": return spec.expected;
    case "ROOT_SET": return spec.expected.length ? spec.expected.join(" ; ") : "∅";
    case "MULTIPLE_CHOICE": return spec.correct;
    case "SHORT_TEXT": return spec.accepted[0];
    case "ORDER": return spec.expected.join(",");
    case "POINT": return `${spec.x};${spec.y}`;
    case "MULTI_STEP": return Object.fromEntries(spec.parts.map((p) => [p.id, right(p.spec)]));
  }
}
function wrong(spec: AnswerSpec): unknown {
  if (isBoardType(spec.type)) return wrongBoard(spec);
  switch (spec.type) {
    case "NUMERIC": return "987654321";
    case "EXPRESSION": return "x + 987654";
    case "COEFFICIENTS": return { a: "999", b: "998", c: "997" };
    case "ROOT_SET": return "987654";
    case "MULTIPLE_CHOICE": return spec.options.find((o) => o.id !== spec.correct)!.id;
    case "SHORT_TEXT": return "zzz";
    case "ORDER": return [...spec.expected].reverse().join(",");
    case "POINT": return `${spec.x === 0 ? 1 : 0};${spec.y === 0 ? 1 : 0}`;
    case "MULTI_STEP": return Object.fromEntries(spec.parts.map((p) => [p.id, wrong(p.spec)]));
  }
}
async function specOf(sessionId: string): Promise<AnswerSpec> {
  const s = await db.gameSession.findUniqueOrThrow({ where: { id: sessionId }, include: { game: true } });
  const r = currentRound(GameRules.parse(s.game.rules), (s.state as { game: GameState }).game)!;
  return generate(r.generator, r.seed, r.difficulty).spec;
}
async function play(userId: string, code: string, level: 1 | 2 | 3, how: (i: number) => boolean = () => true) {
  let v = await games.startGame(userId, code, level), last: Exclude<Awaited<ReturnType<typeof games.submitRound>>, { unreadable: string }> | null = null;
  for (let i = 0; v.status === "IN_PROGRESS"; i++) {
    const spec = await specOf(v.sessionId), r = await games.submitRound(userId, v.sessionId, v.roundIndex, how(i) ? right(spec) : wrong(spec), 0);
    if ("unreadable" in r) throw new Error(`${code} : ${r.unreadable}`);
    last = r; v = r.view;
  }
  return { v, rewards: last!.rewards };
}
const codesOf = (a: Awaited<ReturnType<typeof arena>>) => [...a.chapters, ...a.bosses].flatMap((c) => c.games.map((g) => g.code));

describe("chargement et publication", () => {
  it("relancer le seed n'ajoute rien et n'écrase pas une correction de l'administration", async () => {
    const g = await db.game.findFirstOrThrow({ where: { code: { startsWith: "jeux-cm2-" } } });
    await db.game.update({ where: { id: g.id }, data: { name: "Nom corrigé" } });
    const r = await seedJeux(db);
    expect(r).toEqual({ chapters: 0, skills: 0, lessons: 0, exercises: 0, games: 0, skipped: [] });
    expect((await db.game.findUniqueOrThrow({ where: { id: g.id } })).name).toBe("Nom corrigé");
    await db.game.update({ where: { id: g.id }, data: { name: g.name } });
  });
  it("rien n'est visible avant la relecture ; la publication peut se faire classe par classe", async () => {
    const id = await student("CM2", "CM-FR");
    expect((await arena(id)).total).toBe(0);
    await expect(games.startGame(id, "jeux-cm2-problemes-1")).rejects.toMatchObject({ status: 404 });
    expect(await db.mission.count({ where: { status: "IN_REVIEW" } })).toBe(4);
    const one = await publishJeux(db, reviewer, { levels: ["CM2"] });
    const cm2 = ARCADE_CHAPTERS.filter((c) => c.level === "CM2");
    expect(one.published).toBe(cm2.length);
    expect((await arena(id)).total).toBe(cm2.reduce((n, c) => n + c.games.length, 0));
    expect((await arena(await student("SIXIEME", "CM-FR"))).total).toBe(0);
    await publishJeux(db, reviewer);
    expect((await publishJeux(db, reviewer)).published).toBe(0);
    expect(await db.mission.count({ where: { status: "IN_REVIEW" } })).toBe(0);
  }, 60_000);
  it("le BTS n'a aucun jeu (pas de programme de maths) ; les classes de concours en ont", async () => {
    expect(await db.game.count({ where: { chapter: { academicLevel: { curriculum: { code: "CM-BTS" } } } } })).toBe(0);
    expect(await db.game.count({ where: { chapter: { academicLevel: { curriculum: { code: "CM-CONCOURS" } } } } })).toBeGreaterThan(0);
  });
});

describe("chaque classe ne voit que ses jeux", () => {
  it.each(CLASSES.map((c) => [c.name, c] as const))("%s", async (_, c) => {
    const id = await student(c.level, c.curriculum), a = await arena(id);
    const expected = ARCADE_CHAPTERS.filter((x) => x.level === c.level && x.curriculum === c.curriculum && !x.tracks.length).flatMap((x) => x.games.map((g) => g.code));
    expect(codesOf(a).filter((x) => x.startsWith("jeux-")).sort()).toEqual(expected.sort());
    // la fiche de méthode du premier chapitre s'ouvre, dans la langue de la classe
    const st = await learning.chapterState(id, a.chapters.find((x) => x.slug.startsWith("jeux-"))!.slug);
    expect(st.lessons.length).toBeGreaterThan(0);
    expect(st.chapter.lang).toBe(c.locale);
    expect((await learning.startLessonExercise(id, st.chapter.slug, st.lessons[0]!.slug)).lang).toBe(c.locale);
    // un jeu d'une autre classe est introuvable, même en connaissant son code
    const other = ARCADE_CHAPTERS.find((x) => x.level !== c.level)!.games[0]!.code;
    await expect(games.startGame(id, other)).rejects.toMatchObject({ status: 404 });
    await expect(games.gamesForChapter(id, ARCADE_CHAPTERS.find((x) => x.level !== c.level && !ARCADE_CHAPTERS.some((y) => y.level === c.level && y.slug === x.slug))!.slug)).rejects.toMatchObject({ status: 404 });
  });
  it("Première : les jeux de la série C n'apparaissent pas en A, et réciproquement chacun a son contenu", async () => {
    const c = codesOf(await arena(await student("PREMIERE", "CM-FR", "C"))), a = codesOf(await arena(await student("PREMIERE", "CM-FR", "A4")));
    expect(c.length).toBeGreaterThan(a.length);
    const onlyC = c.find((x) => !a.includes(x))!;
    await expect(games.startGame(await student("PREMIERE", "CM-FR", "A4"), onlyC)).rejects.toMatchObject({ status: 404 });
  });
});

/**
 * Partie complète, gagnée, sur chaque jeu de chaque classe et à chaque niveau,
 * boss compris. Longue : `ARCADE_FULL=1 npx vitest run tests/arcade.test.ts`.
 */
describe.runIf(process.env.ARCADE_FULL)("tous les jeux, tous les niveaux, joués jusqu'au bout", () => {
  it("chaque élève gagne tous les jeux de sa classe et toutes ses étoiles", async () => {
    const tracks: Record<string, string> = { PREMIERE: "C", TERMINALE: "C" };
    const done = await Promise.all(CLASSES.map(async (c) => {
      const id = await student(c.level, c.curriculum, tracks[c.level]), a = await arena(id);
      const list = [...a.chapters.filter((x) => x.slug.startsWith("jeux-")), ...a.bosses].flatMap((x) => x.games);
      for (const g of list) for (let l = 1; l <= g.maxStars; l++) {
        const { v } = await play(id, g.code, l as 1 | 2 | 3);
        if (v.status !== "WON") throw new Error(`${g.code} niveau ${l} : ${v.status}`);
      }
      const end = await arena(id), arcade = [...end.chapters.filter((x) => x.slug.startsWith("jeux-")), ...end.bosses].flatMap((x) => x.games);
      expect(arcade.every((g) => g.stars === g.maxStars), c.name).toBe(true);
      return arcade.length;
    }));
    console.log(`${done.reduce((x, y) => x + y, 0)} jeux gagnés à tous leurs niveaux, ${done.length} classes`);
  }, 600_000);
});

describe("rangement : matière, leçon, type", () => {
  const CASES = [...CLASSES.map((c) => [c.name, c, undefined] as const), ...CLASSES.filter((c) => c.level === "TERMINALE" || c.level === "PREMIERE").flatMap((c) => ["C", "D", "A4"].map((s) => [`${c.name} ${s}`, c, s] as const))];
  it.each(CASES)("%s : chaque jeu a sa place, et une leçon ne montre que ses exercices", async (_, c, track) => {
    const id = await student(c.level, c.curriculum, track), a = await arena(id), subjects = subjectsOf(a);
    const seen = new Set<string>();
    for (const s of subjects) {
      for (const [i, l] of s.lessons.entries()) {
        const page = await games.gamesForChapter(id, l.slug);
        if (page.kind !== "lesson") throw new Error(`${l.slug} : ${page.kind}`);
        expect([page.subject.code, page.index, page.lesson.games.map((g) => g.code)]).toEqual([s.code, i, l.games.map((g) => g.code)]);
        expect([page.before?.slug, page.after?.slug]).toEqual([s.lessons[i - 1]?.slug, s.lessons[i + 1]?.slug]);
        // rien d'une autre leçon : un jeu d'ici est de ce chapitre, ou ne travaille que ses compétences
        const own = ARCADE_CHAPTERS.find((x) => x.level === c.level && x.slug === l.slug), skills = new Set((own?.pool ?? []).map((e) => e.skill));
        if (own) for (const g of l.games) {
          const src = ARCADE_CHAPTERS.flatMap((x) => (x.level === c.level ? x.games.map((y) => ({ x, y })) : [])).find((z) => z.y.code === g.code)!;
          const mine = new Set(src.y.rules.rounds.map((r) => src.x.pool.find((e) => e.generator === r.generator)!.skill));
          expect([...mine].filter((k) => !skills.has(k)), `${l.slug} / ${g.name}`).toEqual([]);
        }
        const typed = byType(l.games).flatMap((t) => t.games.map((g) => g.code));
        expect([...typed].sort()).toEqual(l.games.map((g) => g.code).sort());
        typed.forEach((x) => seen.add(x));
      }
      for (const r of s.revision) for (const { game, lesson } of r.games) {
        seen.add(game.code);
        // un mémo de leçon est rangé dans la leçon dont il porte le titre, sauf s'il emprunte des compétences à une autre
        const title = game.name.match(/^(?:Mémo : |Memo: )(.+)$/)?.[1], named = ARCADE_CHAPTERS.find((x) => x.level === c.level && x.kind === "chapter" && x.title === title && s.lessons.some((l) => l.slug === x.slug));
        const src = named && ARCADE_CHAPTERS.find((x) => x.level === c.level && x.games.some((g) => g.code === game.code))!;
        const uses = src?.games.find((g) => g.code === game.code)!.rules.rounds.map((r) => src.pool.find((e) => e.generator === r.generator)!.skill) ?? [];
        if (named && uses.every((k) => named.pool.some((e) => e.skill === k))) expect(lesson, game.name).toBe(title);
      }
      s.bosses.forEach((b) => seen.add(b.game.code));
    }
    expect([...seen].sort()).toEqual(codesOf(a).sort()); // aucun jeu perdu dans le rangement
    expect(subjects.reduce((n, s) => n + s.total, 0)).toBe(a.total);
    expect(subjects.reduce((n, s) => n + s.maxStars, 0)).toBe(a.maxStars);
  });
  it("Upper Sixth : quatre matières, chacune avec ses seules leçons", async () => {
    const s = subjectsOf(await arena(await student("UPPER_SIXTH", "CM-EN")));
    expect(s.map((x) => x.code)).toEqual(["PURE_MATH", "PURE_MATH_MECH", "PURE_MATH_STAT", "FURTHER_MATH"]);
    expect(s[1]!.lessons.map((l) => l.slug)).toEqual(["jeux-mechanics"]);
  });
  it("anciennes pages : cartes, défis et boss sont reconnus, pas pris pour des leçons", async () => {
    const id = await student("CM2", "CM-FR");
    expect(await games.gamesForChapter(id, "jeux-memo")).toEqual({ kind: "extra", memo: true, subject: "MATH" });
    expect(await games.gamesForChapter(id, "jeux-defis")).toEqual({ kind: "extra", memo: false, subject: "MATH" });
    expect(await games.gamesForChapter(id, "jeux-boss")).toEqual({ kind: "boss" });
  });
});

describe("jeux de manipulation du lycée", () => {
  const LYCEE = CLASSES.filter((c) => ["SECONDE", "PREMIERE", "TERMINALE", "LOWER_SIXTH", "UPPER_SIXTH"].includes(c.level));
  it.each(LYCEE.map((c) => [c.name, c] as const))("%s : chaque jeu de l'atelier se gagne aux trois niveaux, sans jamais montrer la réponse", async (_, c) => {
    const id = await student(c.level, c.curriculum, c.level === "PREMIERE" || c.level === "TERMINALE" ? "C" : undefined);
    const list = (await arena(id)).chapters.flatMap((x) => x.games).filter((g) => g.scene === "atelier");
    expect(list.length, c.name).toBeGreaterThanOrEqual(3);
    for (const g of list) for (let l = 1; l <= g.maxStars; l++) {
      let v = await games.startGame(id, g.code, l as 1 | 2 | 3);
      for (; v.status === "IN_PROGRESS";) {
        const round = v.round!;
        expect(round.board, `${g.code} : plateau`).toBeDefined();
        // le navigateur reçoit de quoi dessiner, jamais la position attendue
        expect(JSON.stringify(round)).not.toMatch(/"(expected|target|coeffs|given)"/);
        const r = await games.submitRound(id, v.sessionId, v.roundIndex, right(await specOf(v.sessionId)), 0);
        if ("unreadable" in r) throw new Error(`${g.code} : ${r.unreadable}`);
        expect(r.verdict.correct).toBe(true);
        v = r.view;
      }
      expect(v.status, `${g.code} niveau ${l}`).toBe("WON");
    }
  }, 120_000);
  it("une pièce mal placée coûte un cœur, avec une correction qui dit quoi changer", async () => {
    const id = await student("SECONDE", "CM-FR"), code = "jeux-seconde-fonctions-3";
    const v = await games.startGame(id, code, 1);
    const r = await games.submitRound(id, v.sessionId, v.roundIndex, wrong(await specOf(v.sessionId)), 0);
    if ("unreadable" in r) throw new Error(r.unreadable);
    expect(r.verdict.correct).toBe(false);
    expect(r.lifeLost).toBe(true);
    expect(r.solution.length).toBeGreaterThan(1);
    // poignées hors de la grille : illisible, rien n'est compté
    const bad = await games.submitRound(id, v.sessionId, r.view.roundIndex, "40;40|1;1", 0);
    expect(bad).toHaveProperty("unreadable");
  });
});

describe("niveaux et étoiles", () => {
  const CODE = "jeux-quatrieme-equations-1";
  it("un niveau fermé est refusé par le serveur ; le gagner ouvre le suivant et rapporte une étoile, une seule fois", async () => {
    const id = await student("QUATRIEME", "CM-FR");
    await expect(games.startGame(id, CODE, 3)).rejects.toMatchObject({ status: 403 });
    await expect(games.startGame(id, CODE, 2)).rejects.toMatchObject({ status: 403 });
    const first = await play(id, CODE, 1);
    expect(first.v.status).toBe("WON");
    expect(first.rewards.gained).toContainEqual({ label: "Étoile gagnée", xp: 20 });
    expect(first.rewards.badges.map((b) => b.code)).toContain("SANS_FAUTE_1");
    const again = await play(id, CODE, 1);
    expect(again.rewards.gained.some((g) => /toile/.test(g.label))).toBe(false);
    const two = await play(id, CODE, 2);
    expect(two.rewards.gained).toContainEqual({ label: "Étoile gagnée", xp: 20 });
    const card = (await arena(id)).chapters.flatMap((c) => c.games).find((g) => g.code === CODE)!;
    expect(card).toMatchObject({ stars: 2, maxStars: 3, openLevel: 3, wins: 3 });
    expect((await gam.rewardsProfile(id))!.stars).toBe(2);
  });
  it("une partie perdue ne donne ni étoile ni niveau", async () => {
    const id = await student("QUATRIEME", "CM-FR");
    const { v, rewards } = await play(id, CODE, 1, () => false);
    expect(v.status).toBe("LOST");
    expect(v.lives).toBe(0);
    expect(rewards.gained.some((g) => /^Victoire|toile/.test(g.label))).toBe(false);
    expect((await arena(id)).stars).toBe(0);
    await expect(games.startGame(id, CODE, 2)).rejects.toMatchObject({ status: 403 });
  });
  it("gagner avec une erreur ne compte pas comme partie parfaite", async () => {
    const id = await student("QUATRIEME", "CM-FR");
    const { v } = await play(id, CODE, 1, (i) => i !== 1);
    expect(v.status).toBe("WON");
    expect((await gam.rewardsProfile(id))!.badges.find((b) => b.code === "SANS_FAUTE_1")!.progress).toEqual({ done: 0, target: 1 });
  });
});

describe("boss de classe", () => {
  it("fermé (403) tant que la moitié des jeux n'est pas gagnée ; un même jeu regagné ne compte qu'une fois", async () => {
    const id = await student("CM2", "CM-FR"), boss = "jeux-cm2-boss";
    const pool = (await arena(id)).chapters.filter((c) => c.kind === "lesson").flatMap((c) => c.games);
    expect(pool).toHaveLength(23); // 16 jeux + 7 jeux de situations ; les cartes mémo et les défis ne relèvent pas la barre du boss
    await expect(games.startGame(id, boss)).rejects.toMatchObject({ status: 403 });
    await play(id, pool[0]!.code, 1);
    await play(id, pool[0]!.code, 1);
    for (const g of pool.slice(1, 11)) await play(id, g.code, 1);
    expect((await arena(id)).bosses[0]!.games[0]!).toMatchObject({ unlocked: false, gate: { won: 11, needed: 12 }, lockReason: "Gagne encore 1 jeu de ta classe pour affronter ce boss." });
    await expect(games.startGame(id, boss)).rejects.toMatchObject({ status: 403 });
    await play(id, pool[11]!.code, 1);
    const win = await play(id, boss, 1);
    expect(win.v).toMatchObject({ status: "WON", boss: { name: "Le Sage du baobab", hp: 0 } });
    expect(win.rewards.gained).toContainEqual({ label: "Victoire contre Le Sage du baobab", xp: 150 });
    expect(win.rewards.badges.map((b) => b.code)).toContain("TROPHEE_BOSS_CLASSE");
    // le rebattre au même niveau ne rapporte plus que l'XP d'une victoire ordinaire
    const second = await play(id, boss, 1);
    expect(second.rewards.gained).toContainEqual({ label: "Victoire : Le Sage du baobab", xp: 30 });
  }, 30_000);
  it("un jeu de leçon ajouté après le boss ne recule pas la barre", async () => {
    const id = await student("CM2", "CM-FR"), late = (await arena(id)).chapters.filter((c) => c.kind === "lesson").flatMap((c) => c.games).slice(-3).map((g) => g.code);
    await db.game.updateMany({ where: { code: { in: late } }, data: { createdAt: new Date(Date.now() + 86_400_000) } });
    try {
      expect((await arena(id)).bosses[0]!.games[0]!.gate).toEqual({ won: 0, needed: 10 }); // 23 jeux, dont 3 nés après le boss : la moitié de 20
    } finally {
      await db.game.updateMany({ where: { code: { in: late } }, data: { createdAt: new Date() } });
    }
  });
  it("un boss n'encombre pas la liste des chapitres à réviser", async () => {
    const subjects = await learning.studentChapters(await student("CM2", "CM-FR"));
    expect(subjects.flatMap((s) => s.chapters).map((c) => c.slug)).not.toContain("jeux-boss");
    expect(subjects.flatMap((s) => s.chapters)).toHaveLength(4);
  });
});

describe("anti-IDOR", () => {
  it("un élève de la même classe ne peut ni voir, ni jouer, ni abandonner la partie d'un autre", async () => {
    const a = await student("SECONDE", "CM-FR"), b = await student("SECONDE", "CM-FR");
    const code = (await arena(a)).chapters.find((c) => c.slug.startsWith("jeux-"))!.games[0]!.code;
    const v = await games.startGame(a, code, 1), answer = right(await specOf(v.sessionId));
    await expect(games.gameSession(b, v.sessionId)).rejects.toMatchObject({ status: 404 });
    await expect(games.submitRound(b, v.sessionId, 0, answer, 0)).rejects.toMatchObject({ status: 404 });
    await expect(games.abandonGame(b, v.sessionId)).rejects.toMatchObject({ status: 404 });
    expect((await arena(b)).chapters.flatMap((c) => c.games).some((g) => g.inProgress || g.plays)).toBe(false);
    expect((await games.gameSession(a, v.sessionId)).status).toBe("IN_PROGRESS");
  });
  it("la page de jeu ne reçoit jamais la réponse ni la graine", async () => {
    const id = await student("TROISIEME", "CM-FR");
    for (const g of (await arena(id)).chapters.flatMap((c) => c.games)) {
      const v = await games.startGame(id, g.code, 1);
      expect(JSON.stringify(v)).not.toMatch(/"expected"|"correct"|"answerSpec"|"spec"|"seed"|"solution"/);
      await games.abandonGame(id, v.sessionId);
    }
  });
});

describe("classes anglophones", () => {
  it("textes, corrections et récompenses en anglais ; 12,500 se lit douze mille cinq cents", async () => {
    const id = await student("FORM_3", "CM-EN"), a = await arena(id);
    expect(a.lang).toBe("en");
    expect(a.bosses[0]!.games[0]!.lockReason).toMatch(/^Win \d+ more games/);
    const { v, rewards } = await play(id, a.chapters[0]!.games[0]!.code, 1);
    expect(v.game.lang).toBe("en");
    expect(rewards.gained.map((g) => g.label)).toEqual(expect.arrayContaining(["Star earned", "Correct answer", expect.stringMatching(/^Victory: /)]));
    const st = await learning.chapterState(id, a.chapters[0]!.slug);
    expect(st.recommendation.reasons.join(" ")).not.toMatch(/Maîtrise|chapitre|niveau/);
    expect((await gam.rewardsProfile(id, new Date(), "en"))!.badges.find((b) => b.code === "ETOILES_5")!.name).toBe("Five stars");
  });
});

describe("classement par niveau scolaire", () => {
  it("un élève de CM2 n'est pas comparé à un élève de Terminale", async () => {
    const a = await student("CM2", "CM-FR"), b = await student("TERMINALE", "CM-FR", "C");
    for (const id of [a, b]) { await gam.setLeaderboardOptIn(id, true); await db.student.update({ where: { userId: id }, data: { xpTotal: 500 } }); }
    const later = new Date(Date.now() + 3600_000), names = async (id: string) => (await lb.leaderboards(id, "ALL_TIME", later)).boards.filter((x) => x.scope === "GLOBAL");
    const [ba] = await names(a), [bb] = await names(b);
    expect(ba!.title).toBe("Tous les élèves de CM2");
    const nameOf = async (id: string) => fighterOf((await db.student.findUniqueOrThrow({ where: { userId: id } })).fighterSeed).name;
    expect(ba!.entries.filter((e) => e.me).map((e) => e.displayName)).toEqual([await nameOf(a)]);
    expect(bb!.entries.filter((e) => e.me).map((e) => e.displayName)).toEqual([await nameOf(b)]);
    // aucun élève d'un autre niveau dans la liste
    const cm2 = await db.leaderboardEntry.findMany({ where: { leaderboardId: ba!.id }, select: { studentId: true } });
    expect(cm2.map((e) => e.studentId)).not.toContain(b);
    const levels = await db.student.findMany({ where: { userId: { in: cm2.map((e) => e.studentId) } }, select: { academicLevelId: true } });
    expect(new Set(levels.map((l) => l.academicLevelId)).size).toBe(1);
  });
});
