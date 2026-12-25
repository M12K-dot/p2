import { describe, expect, it } from "vitest";
import {
  ARCADE_BADGES, ARCADE_MISSIONS, BadgeCriteria, CLASSES, DEFAULT_REWARD_RULES, GameRules, LessonExplanation, MissionCriteria, REWARD_TEXT_EN, RewardRules, WorkedExample,
  applyRound, badgeEarned, badgeProgress, currentRound, eq2Seconde, generate, initialState, isGeneratorKey, localeOfGenerator, maxLevel, missionIncrements, openLevel, starsOf, type BadgeStats, type Difficulty,
} from "../src";
import { ARCADE_CHAPTERS } from "../src/arcade-content";

const of = (level: string) => ARCADE_CHAPTERS.filter((c) => c.level === level);

describe("jeux de chaque classe", () => {
  it("les 22 classes du projet ont des jeux, concours compris, sans BTS (pas de programme de maths)", () => {
    expect(CLASSES.map((c) => c.level).sort()).toEqual([
      "CM2", "SIXIEME", "CINQUIEME", "QUATRIEME", "TROISIEME", "SECONDE", "PREMIERE", "TERMINALE",
      "CLASS_6", "FORM_1", "FORM_2", "FORM_3", "FORM_4", "FORM_5", "LOWER_SIXTH", "UPPER_SIXTH",
      "CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "CONCOURS_BEPC", "CONCOURS_BAC",
    ].sort());
    expect(ARCADE_CHAPTERS.some((c) => /BTS/.test(c.level + c.curriculum))).toBe(false);
  });

  it.each(CLASSES.map((c) => [c.name, c] as const))("%s : au moins 7 jeux et un boss, codes et noms uniques", (_, c) => {
    const ch = of(c.level), games = ch.flatMap((x) => x.games);
    expect(games.filter((g) => !g.boss).length).toBeGreaterThanOrEqual(7);
    expect(games.filter((g) => g.boss).length).toBeGreaterThanOrEqual(1);
    for (const list of [games.map((g) => g.name), ch.map((x) => x.slug), ch.flatMap((x) => x.lessons.map((l) => `${x.slug}/${l.slug}`))]) expect(new Set(list).size).toBe(list.length);
  });

  it("codes de jeu et de compétence uniques dans tout le projet", () => {
    for (const codes of [ARCADE_CHAPTERS.flatMap((c) => c.games.map((g) => g.code)), ARCADE_CHAPTERS.flatMap((c) => c.skills.map((s) => s.code))]) expect(new Set(codes).size).toBe(codes.length);
  });

  it("chaque manche a son exercice, dans la langue de la classe, et une compétence visible par les mêmes séries", () => {
    for (const c of ARCADE_CHAPTERS) {
      const skills = new Map(of(c.level).flatMap((x) => x.skills.map((s) => [s.code, x] as const)));
      for (const e of c.pool) {
        const owner = skills.get(e.skill);
        expect(owner, `${c.level} ${c.slug} ${e.skill}`).toBeDefined();
        // une compétence réservée à des séries ne sert jamais à un chapitre plus ouvert
        if (owner!.tracks.length) { expect(c.tracks.length, `${c.slug} ${e.skill}`).toBeGreaterThan(0); for (const t of c.tracks) expect(owner!.tracks).toContain(t); }
      }
      for (const g of c.games) {
        GameRules.parse(g.rules);
        for (const r of [...g.rules.rounds, ...(g.rules.boss?.extraRounds ?? [])]) {
          expect(isGeneratorKey(r.generator)).toBe(true);
          expect(localeOfGenerator(r.generator)).toBe(c.locale);
          for (const d of [1, 2, 3].filter((d) => d <= (r.max ?? 3))) expect(c.pool.some((e) => e.generator === r.generator && e.difficulty === d), `${g.code} ${r.generator} d${d}`).toBe(true);
        }
      }
    }
  });

  it("fiches méthode valides : règle, exemple résolu, exercices", () => {
    for (const c of ARCADE_CHAPTERS) for (const l of c.lessons) {
      LessonExplanation.parse(l.explanation); WorkedExample.parse(l.workedExample);
      expect(l.exercises.length).toBeGreaterThan(0);
    }
  });

  it("chaque jeu et chaque boss se gagne en répondant juste, à chaque niveau", () => {
    for (const c of ARCADE_CHAPTERS) for (const g of c.games) for (const d of [1, 2, 3] as Difficulty[]) {
      let s = initialState(g.rules, 12345 + d, d);
      for (let r = currentRound(g.rules, s); r; r = currentRound(g.rules, s)) {
        expect(r.difficulty).toBeLessThanOrEqual(d);
        generate(r.generator, r.seed, r.difficulty);
        s = applyRound(g.rules, s, { score: 1, correct: true, errorType: null }).state;
      }
      expect(s.status, g.code).toBe("WON");
      s = initialState(g.rules, 12345 + d, d);
      while (currentRound(g.rules, s)) s = applyRound(g.rules, s, { score: 0, correct: false, errorType: null }).state;
      expect(s.status, g.code).toBe("LOST");
    }
  });
});

describe("niveaux et étoiles", () => {
  const rules = ARCADE_CHAPTERS[0]!.games[0]!.rules;
  const fixed = GameRules.parse({ ...rules, rounds: rules.rounds.map((r) => ({ ...r, difficulty: 2 })) });
  const capped = GameRules.parse({ ...rules, rounds: rules.rounds.map((r) => ({ ...r, max: 2 })) });
  it("une étoile par niveau gagné, sans dépasser le programme de la classe", () => {
    expect([maxLevel(rules), maxLevel(capped), maxLevel(fixed)]).toEqual([3, 2, 1]);
    expect(starsOf(rules, [])).toBe(0);
    expect(starsOf(rules, [1, 1, 1])).toBe(1);
    expect(starsOf(rules, [1, 3])).toBe(3);
    expect(starsOf(capped, [3])).toBe(2);
  });
  it("le niveau suivant s'ouvre après une victoire, ou quand la maîtrise le justifie", () => {
    expect(openLevel(rules, 0, 1)).toBe(1);
    expect(openLevel(rules, 1, 1)).toBe(2);
    expect(openLevel(rules, 0, 3)).toBe(3);
    expect(openLevel(fixed, 1, 3)).toBe(1);
  });
});

describe("récompenses des jeux", () => {
  const stats: BadgeStats = { lessonsCompleted: 9, skillsMastered: 9, longestStreak: 0, noHintCorrect: 0, gamesWon: 0, bossesWon: [], diagnosticDone: false, comebacks: 0, level: 1, stars: 0, flawlessWins: 0, lessonsByChapter: { a: 7, b: 2 }, masteredByChapter: {} };
  it("un badge de chapitre ne compte que ce chapitre", () => {
    expect(badgeEarned({ type: "lessons_completed", count: 7, chapter: "a" }, stats)).toBe(true);
    expect(badgeEarned({ type: "lessons_completed", count: 7, chapter: "b" }, stats)).toBe(false);
    expect(badgeProgress({ type: "lessons_completed", count: 7, chapter: "b" }, stats)).toEqual({ done: 2, target: 7 });
    expect(badgeEarned({ type: "skills_mastered", count: 7, chapter: "a" }, stats)).toBe(false);
  });
  it("étoiles, parties parfaites et boss de classe", () => {
    const s = { ...stats, stars: 5, flawlessWins: 1, bossesWon: ["gardien-discriminant"] };
    expect(badgeEarned({ type: "stars", count: 5 }, s)).toBe(true);
    expect(badgeEarned({ type: "stars", count: 6 }, s)).toBe(false);
    expect(badgeEarned({ type: "flawless_wins", count: 1 }, s)).toBe(true);
    expect(badgeEarned({ type: "boss_won", prefix: "jeux-" }, s)).toBe(false);
    expect(badgeEarned({ type: "boss_won", prefix: "jeux-" }, { ...s, bossesWon: ["jeux-cm2-boss"] })).toBe(true);
    expect(missionIncrements({ kind: "game_finished", won: true, boss: false, starsGained: 1, flawless: true })).toEqual({ games_played: 1, games_won: 1, stars_earned: 1, flawless_wins: 1 });
  });
  it("critères valides, codes uniques, et chaque récompense a son texte anglais", () => {
    const badges = [...eq2Seconde.BADGES, ...ARCADE_BADGES], missions = [...eq2Seconde.MISSIONS, ...ARCADE_MISSIONS];
    for (const b of badges) { BadgeCriteria.parse(b.criteria); expect(REWARD_TEXT_EN[b.code]?.[1], b.code).toBeTruthy(); }
    for (const m of missions) { MissionCriteria.parse(m.criteria); expect(REWARD_TEXT_EN[m.code], m.code).toBeTruthy(); }
    const codes = [...badges, ...missions].map((x) => x.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
  it("les règles déjà en base, sans XP d'étoile, restent valides", () => {
    const { starEarned: _, ...xp } = DEFAULT_REWARD_RULES.xp;
    expect(RewardRules.parse({ ...DEFAULT_REWARD_RULES, xp }).xp.starEarned).toBe(20);
  });
});
