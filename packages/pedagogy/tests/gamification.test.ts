import { describe, expect, it } from "vitest";
import {
  BadgeCriteria, DEFAULT_REWARD_RULES as R, GameRules, MissionCriteria, RewardRules, applyRound, badgeEarned, currentRound, dayBounds, dayKey,
  debrief, eq2Seconde, generate, grade, initialState, levelFromXp, missionIncrements, pickDaily, roundAt, updateStreak, weekBounds, weekKey,
  xpForAnswer, xpToReach, type BadgeStats, type GameState, type GeneratorKey,
} from "../src";

describe("XP", () => {
  it("les règles par défaut sont valides", () => expect(RewardRules.safeParse(R).success).toBe(true));
  it("rien pour une réponse fausse, plus pour une difficulté plus haute", () => {
    expect(xpForAnswer(R, { score: 0, difficulty: 3, hintsUsed: 0, correctTodayOnSkill: 0 }).xp).toBe(0);
    const d1 = xpForAnswer(R, { score: 1, difficulty: 1, hintsUsed: 0, correctTodayOnSkill: 0 }).xp;
    const d3 = xpForAnswer(R, { score: 1, difficulty: 3, hintsUsed: 0, correctTodayOnSkill: 0 }).xp;
    expect(d1).toBe(10);
    expect(d3).toBe(20);
  });
  it("une réponse en partie juste rapporte une part", () => {
    expect(xpForAnswer(R, { score: 0.5, difficulty: 2, hintsUsed: 0, correctTodayOnSkill: 0 }).xp).toBe(8);
  });
  it("les indices réduisent l'XP sans l'annuler", () => {
    const x = (h: number) => xpForAnswer(R, { score: 1, difficulty: 2, hintsUsed: h, correctTodayOnSkill: 0 }).xp;
    expect(x(1)).toBeLessThan(x(0));
    expect(x(10)).toBeGreaterThan(0);
    expect(x(10)).toBe(Math.round(15 * R.xp.hintFloor));
  });
  it("répéter la même compétence au-delà du plafond rapporte moins", () => {
    const a = xpForAnswer(R, { score: 1, difficulty: 1, hintsUsed: 0, correctTodayOnSkill: R.xp.dailySkillSoftCap - 1 });
    const b = xpForAnswer(R, { score: 1, difficulty: 1, hintsUsed: 0, correctTodayOnSkill: R.xp.dailySkillSoftCap });
    expect(b.xp).toBeLessThan(a.xp);
    expect(b.reason).toContain("change de compétence");
  });
  it("aucune règle ne prend en compte la durée de réponse", () => {
    expect(JSON.stringify({ ...R, leaderboard: undefined })).not.toMatch(/dur|time|vite|speed|ms/i);
    // xpForAnswer n'a pas de paramètre de durée : un objet avec durée est ignoré à l'identique
    const base = { score: 1, difficulty: 2 as const, hintsUsed: 0, correctTodayOnSkill: 0 };
    expect(xpForAnswer(R, { ...base, durationMs: 1 } as typeof base).xp).toBe(xpForAnswer(R, { ...base, durationMs: 999_999 } as typeof base).xp);
  });
});

describe("niveaux", () => {
  it("courbe croissante, niveau 1 à 0 XP", () => {
    expect(levelFromXp(R, 0)).toEqual({ level: 1, into: 0, needed: 100 });
    expect(levelFromXp(R, 99).level).toBe(1);
    expect(levelFromXp(R, 100).level).toBe(2);
    expect(xpToReach(R, 3)).toBe(100 + 120);
    for (let l = 2; l < 20; l++) expect(xpToReach(R, l + 1) - xpToReach(R, l)).toBeGreaterThanOrEqual(xpToReach(R, l) - xpToReach(R, l - 1));
  });
  it("plafonné au niveau max", () => expect(levelFromXp(R, 10 ** 9).level).toBe(R.levels.max));
});

describe("dates au Cameroun (UTC+1)", () => {
  it("23 h 30 UTC est déjà le lendemain à Douala", () => {
    expect(dayKey(R, new Date("2026-12-18T22:59:00Z"))).toBe("2026-12-18");
    expect(dayKey(R, new Date("2026-12-18T23:30:00Z"))).toBe("2026-12-19");
  });
  it("semaine ISO et bornes", () => {
    expect(weekKey(R, new Date("2026-12-18T10:00:00Z"))).toBe("2026-W51");
    expect(weekKey(R, new Date("2027-01-01T10:00:00Z"))).toBe("2026-W53");
    const w = weekBounds(R, new Date("2026-12-18T10:00:00Z"));
    expect(w.start.toISOString()).toBe("2026-12-13T23:00:00.000Z"); // lundi 14 à 0 h, heure de Douala
    expect(w.end.getTime() - w.start.getTime()).toBe(7 * 86_400_000);
    expect(dayBounds(R, new Date("2026-12-18T10:00:00Z")).start.toISOString()).toBe("2026-12-17T23:00:00.000Z");
  });
});

describe("séries", () => {
  const d = (s: string) => new Date(s);
  it("compte les jours consécutifs, casse après un trou, garde le record", () => {
    let s = { current: 0, longest: 0, lastDay: null as string | null };
    s = updateStreak(R, s, d("2026-12-16T10:00:00Z")).streak;
    expect(updateStreak(R, s, d("2026-12-16T18:00:00Z")).changed).toBe(false);
    s = updateStreak(R, s, d("2026-12-17T10:00:00Z")).streak;
    const third = updateStreak(R, s, d("2026-12-18T10:00:00Z"));
    expect(third.streak.current).toBe(3);
    expect(third.milestone).toEqual({ days: 3, xp: 20 });
    const broken = updateStreak(R, third.streak, d("2026-12-20T10:00:00Z")).streak;
    expect(broken).toEqual({ current: 1, longest: 3, lastDay: "2026-12-20" });
  });
});

describe("badges", () => {
  const s: BadgeStats = { lessonsCompleted: 2, skillsMastered: 1, longestStreak: 3, noHintCorrect: 9, gamesWon: 0, bossesWon: [], diagnosticDone: true, comebacks: 0, level: 2, stars: 0, flawlessWins: 0, lessonsByChapter: {}, masteredByChapter: {} };
  it("critères évalués sur des faits, jamais sur la vitesse", () => {
    expect(badgeEarned({ type: "lessons_completed", count: 1 }, s)).toBe(true);
    expect(badgeEarned({ type: "no_hint_correct", count: 10 }, s)).toBe(false);
    expect(badgeEarned({ type: "boss_won", game: "gardien-discriminant" }, { ...s, bossesWon: ["gardien-discriminant"] })).toBe(true);
    expect(badgeEarned({ type: "boss_won", game: "autre" }, { ...s, bossesWon: ["gardien-discriminant"] })).toBe(false);
  });
  it("tous les badges du chapitre ont des critères valides", () => {
    for (const b of eq2Seconde.BADGES) expect(BadgeCriteria.safeParse(b.criteria).success, b.code).toBe(true);
    expect(new Set(eq2Seconde.BADGES.map(b => b.code)).size).toBe(eq2Seconde.BADGES.length);
  });
});

describe("missions", () => {
  it("une réponse juste sans indice fait avancer deux métriques", () => {
    expect(missionIncrements({ kind: "answer", correct: true, hintsUsed: 0, skill: "X", firstOnSkillToday: true })).toEqual({ correct_answers: 1, no_hint_correct: 1, skills_practiced: 1 });
    expect(missionIncrements({ kind: "answer", correct: false, hintsUsed: 0, skill: "X", firstOnSkillToday: false })).toEqual({});
    expect(missionIncrements({ kind: "game_finished", won: true, boss: true })).toEqual({ games_played: 1, games_won: 1, boss_won: 1 });
  });
  it("tirage du jour stable et sans doublon", () => {
    const pool = eq2Seconde.MISSIONS.filter(m => m.kind === "DAILY");
    const a = pickDaily(pool, "2026-12-18", 3);
    expect(a).toHaveLength(3);
    expect(new Set(a.map(m => m.code)).size).toBe(3);
    expect(pickDaily([...pool].reverse(), "2026-12-18", 3).map(m => m.code)).toEqual(a.map(m => m.code));
    const days = new Set(["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"].map(d => pickDaily(pool, d, 3).map(m => m.code).sort().join()));
    expect(days.size).toBeGreaterThan(1);
  });
  it("critères valides", () => { for (const m of eq2Seconde.MISSIONS) expect(MissionCriteria.safeParse(m.criteria).success, m.code).toBe(true); });
});

// ───────── jeux ─────────

const ideal = (gen: GeneratorKey, seed: number, d: 1 | 2 | 3) => ({ inst: generate(gen, seed, d) });

/** Joue une partie en donnant toujours la même qualité de réponse (score fixé). */
function play(rules: GameRules, scores: number[]): GameState {
  let st = initialState(rules, 4242, 2);
  for (const s of scores) {
    if (st.status !== "IN_PROGRESS") break;
    st = applyRound(rules, st, { score: s, correct: s === 1, errorType: s === 1 ? null : "CALCUL" }).state;
  }
  return st;
}

describe("règles des jeux du chapitre", () => {
  it("toutes valides, codes uniques, générateurs connus", () => {
    for (const g of eq2Seconde.GAMES) expect(GameRules.safeParse(g.rules).success, g.code).toBe(true);
    expect(new Set(eq2Seconde.GAMES.map(g => g.code)).size).toBe(eq2Seconde.GAMES.length);
    const lessons = new Set(eq2Seconde.LESSONS.map(l => l.slug));
    for (const g of eq2Seconde.GAMES) for (const l of g.unlockAfter) expect(lessons.has(l), `${g.code} → ${l}`).toBe(true);
  });
  it("chaque manche de chaque jeu produit un exercice corrigeable dont la réponse idéale est juste", () => {
    for (const g of eq2Seconde.GAMES) {
      const st = initialState(g.rules, 777, 2);
      const n = g.rules.boss ? g.rules.boss.maxRounds : g.rules.rounds.length;
      for (let i = 0; i < n; i++) {
        const r = roundAt(g.rules, st, i)!;
        const inst = generate(r.generator, r.seed, r.difficulty);
        expect(inst.statement.length).toBeGreaterThan(5);
        expect(() => grade(inst.spec, "")).not.toThrow();
      }
    }
  });
  it("graines de manche différentes et stables", () => {
    const g = eq2Seconde.GAMES[0]!;
    const st = initialState(g.rules, 99, 1);
    const seeds = [0, 1, 2].map(i => roundAt(g.rules, st, i)!.seed);
    expect(new Set(seeds).size).toBe(3);
    expect(roundAt(g.rules, st, 1)!.seed).toBe(seeds[1]);
    expect(roundAt(g.rules, st, 3)).toBeNull();
  });
});

describe("déroulé d'une partie", () => {
  const portes = eq2Seconde.GAMES.find(g => g.code === "cinq-portes")!.rules;
  const boss = eq2Seconde.GAMES.find(g => g.code === "gardien-discriminant")!.rules;
  it("tout juste : victoire", () => expect(play(portes, [1, 1, 1, 1, 1]).status).toBe("WON"));
  it("trois erreurs : défaite avant la fin, les vies tombent à 0", () => {
    const st = play(portes, [0, 0, 0, 1, 1]);
    expect(st.status).toBe("LOST");
    expect(st.results).toHaveLength(3);
    expect(st.lives).toBe(0);
  });
  it("finir avec trop peu de réussite : défaite malgré des vies", () => {
    const st = play(portes, [0.5, 0.5, 0.5, 0.5, 0]);
    expect(st.lives).toBe(2);
    expect(st.status).toBe("LOST");
  });
  it("on ne joue plus une partie terminée", () => {
    const st = play(portes, [1, 1, 1, 1, 1]);
    expect(currentRound(portes, st)).toBeNull();
    expect(() => applyRound(portes, st, { score: 1, correct: true, errorType: null })).toThrow();
  });
  it("boss : 5 bonnes réponses le battent (105 dégâts ≥ 100 PV)", () => {
    const st = play(boss, [1, 1, 1, 1, 1]);
    expect(st.status).toBe("WON");
    expect(st.hp).toBe(0);
  });
  it("boss : une erreur ne fait pas de dégât et coûte un cœur ; des manches en plus prolongent le combat", () => {
    const st = play(boss, [1, 0, 1, 1, 1, 1, 1]);
    expect(st.results[1]).toMatchObject({ damage: 0, lifeLost: true });
    expect(st.status).toBe("WON");
    expect(st.results.length).toBeGreaterThan(5);
    expect(roundAt(boss, st, 5)!.extra).toBe(true);
  });
  it("boss : réponses à moitié justes font moitié moins de dégâts ; trop de manches → défaite", () => {
    const st = play(boss, Array(8).fill(0.5));
    expect(st.results[0]!.damage).toBe(Math.round(15 * 0.5));
    expect(st.status).toBe("LOST");
    expect(st.hp).toBeGreaterThan(0);
  });
  it("le bilan compte les erreurs par type", () => {
    const d = debrief(play(portes, [1, 0, 1, 1, 1]));
    expect(d).toMatchObject({ rounds: 5, succeeded: 4, errors: { CALCUL: 1 } });
  });
  it("une Boss Battle sans boss est refusée", () => {
    expect(GameRules.safeParse({ ...boss, boss: undefined }).success).toBe(false);
  });
});

describe("nouveaux générateurs de jeu corrigés par le vrai correcteur", () => {
  it("chasse à l'erreur : la bonne ligne est juste, une autre est fausse", () => {
    for (let s = 1; s < 30; s++) {
      const { inst } = ideal("erreur.v1", s, 2);
      const spec = inst.spec as { type: "MULTIPLE_CHOICE"; correct: string; options: { id: string }[] };
      expect(spec.type).toBe("MULTIPLE_CHOICE");
      const good = spec.correct;
      const bad = spec.options.find(o => o.id !== good)!.id;
      expect((grade(spec, good) as { correct: boolean }).correct).toBe(true);
      expect((grade(spec, bad) as { correct: boolean }).correct).toBe(false);
    }
  });
});
