/**
 * Récompenses : XP, niveaux, séries, badges, missions.
 *
 * Principes (vérifiés par les tests) :
 *  - on récompense la compréhension, jamais la vitesse : aucune règle ne lit
 *    une durée ;
 *  - une réponse partiellement juste rapporte une part de l'XP ;
 *  - refaire en boucle des exercices faciles rapporte de moins en moins
 *    (plafond quotidien par compétence) ;
 *  - toutes les valeurs sont des données modifiables par l'administration.
 */
import { z } from "zod";
import type { Difficulty } from "./rng";

const pos = z.number().int().min(0).max(10_000);

export const RewardRules = z.object({
  version: z.literal(1),
  xp: z.object({
    exercise: z.object({ d1: pos, d2: pos, d3: pos }),
    /** Part de l'XP retirée par indice utilisé (0,25 = −25 % par indice). */
    hintPenalty: z.number().min(0).max(1),
    /** Plancher après indices, pour qu'une réponse juste rapporte toujours un peu. */
    hintFloor: z.number().min(0).max(1),
    /** Au-delà de ce nombre de réponses justes par compétence et par jour, l'XP est divisée… */
    dailySkillSoftCap: z.number().int().min(1).max(500),
    /** …par ce facteur (0,2 = un cinquième). */
    afterCapFactor: z.number().min(0).max(1),
    lessonCompleted: pos,
    diagnosticCompleted: pos,
    gamePlayed: pos,
    gameWon: pos,
    bossVictory: pos,
    /** Première victoire à un niveau donné d'un jeu : récompense la progression, pas la répétition. */
    starEarned: pos.default(20),
    /** Bonus de série : jours consécutifs → XP. */
    streakMilestones: z.record(z.string().regex(/^\d+$/), pos),
  }),
  levels: z.object({
    /** XP pour passer du niveau 1 au niveau 2. */
    base: z.number().int().min(10).max(10_000),
    /** Croissance de l'écart entre niveaux (1,2 = +20 % par niveau). */
    growth: z.number().min(1).max(2),
    max: z.number().int().min(2).max(200),
  }),
  missions: z.object({ dailyCount: z.number().int().min(0).max(10) }),
  /** Classements : nombre d'élèves affichés, délai de recalcul. */
  leaderboard: z.object({ size: z.number().int().min(3).max(200), refreshSeconds: z.number().int().min(10).max(86_400) }),
  /** Décalage horaire de l'établissement (Cameroun : UTC+1, sans heure d'été). */
  utcOffsetMinutes: z.number().int().min(-720).max(840),
});
export type RewardRules = z.infer<typeof RewardRules>;

export const DEFAULT_REWARD_RULES: RewardRules = {
  version: 1,
  xp: {
    exercise: { d1: 10, d2: 15, d3: 20 },
    hintPenalty: 0.25,
    hintFloor: 0.25,
    dailySkillSoftCap: 15,
    afterCapFactor: 0.2,
    lessonCompleted: 50,
    diagnosticCompleted: 40,
    gamePlayed: 10,
    gameWon: 30,
    bossVictory: 150,
    starEarned: 20,
    streakMilestones: { "3": 20, "7": 50, "14": 100, "30": 200 },
  },
  levels: { base: 100, growth: 1.2, max: 60 },
  missions: { dailyCount: 3 },
  leaderboard: { size: 20, refreshSeconds: 300 },
  utcOffsetMinutes: 60,
};

// ───────── XP ─────────

export function xpForAnswer(r: RewardRules, a: { score: number; difficulty: Difficulty; hintsUsed: number; correctTodayOnSkill: number }): { xp: number; reason: string } {
  const base = r.xp.exercise[`d${a.difficulty}`];
  const score = Math.max(0, Math.min(1, a.score));
  if (score === 0) return { xp: 0, reason: "Réponse fausse : pas d'XP, mais la correction t'aide à progresser." };
  const hintFactor = Math.max(r.xp.hintFloor, 1 - r.xp.hintPenalty * Math.max(0, a.hintsUsed));
  const capped = a.correctTodayOnSkill >= r.xp.dailySkillSoftCap;
  const xp = Math.round(base * score * hintFactor * (capped ? r.xp.afterCapFactor : 1));
  const parts = [`${base} XP au niveau ${a.difficulty}`];
  if (score < 1) parts.push(`× ${Math.round(score * 100)} % (réponse en partie juste)`);
  if (hintFactor < 1) parts.push(`× ${Math.round(hintFactor * 100)} % (${a.hintsUsed} indice${a.hintsUsed > 1 ? "s" : ""})`);
  if (capped) parts.push(`× ${Math.round(r.xp.afterCapFactor * 100)} % (déjà ${a.correctTodayOnSkill} réponses justes aujourd'hui sur cette compétence : change de compétence pour gagner plus)`);
  return { xp, reason: parts.join(" ") };
}

/** XP cumulée nécessaire pour atteindre un niveau (niveau 1 = 0). */
export function xpToReach(r: RewardRules, level: number): number {
  let total = 0;
  for (let l = 1; l < level; l++) total += Math.round(r.levels.base * r.levels.growth ** (l - 1));
  return total;
}

export function levelFromXp(r: RewardRules, xp: number): { level: number; into: number; needed: number } {
  let level = 1;
  while (level < r.levels.max && xp >= xpToReach(r, level + 1)) level++;
  const start = xpToReach(r, level);
  const next = level < r.levels.max ? xpToReach(r, level + 1) : start;
  return { level, into: xp - start, needed: next - start };
}

// ───────── dates (fuseau de l'établissement) ─────────

const shift = (r: RewardRules, d: Date) => new Date(d.getTime() + r.utcOffsetMinutes * 60_000);
/** « 2026-12-18 », jour local. */
export const dayKey = (r: RewardRules, d: Date) => shift(r, d).toISOString().slice(0, 10);
/** Semaine ISO locale, « 2026-W51 ». */
export function weekKey(r: RewardRules, d: Date): string {
  const t = shift(r, d);
  const day = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
  const dow = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - dow);
  const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((day.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${day.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
/** Bornes UTC du jour local. */
export function dayBounds(r: RewardRules, d: Date): { start: Date; end: Date } {
  const k = dayKey(r, d);
  const start = new Date(new Date(`${k}T00:00:00Z`).getTime() - r.utcOffsetMinutes * 60_000);
  return { start, end: new Date(start.getTime() + 86_400_000) };
}
/** Bornes UTC de la semaine locale (lundi → lundi). */
export function weekBounds(r: RewardRules, d: Date): { start: Date; end: Date } {
  const { start: today } = dayBounds(r, d);
  const dow = (shift(r, d).getUTCDay() || 7) - 1;
  const start = new Date(today.getTime() - dow * 86_400_000);
  return { start, end: new Date(start.getTime() + 7 * 86_400_000) };
}

// ───────── série de jours ─────────

export type Streak = { current: number; longest: number; lastDay: string | null };

/** Un jour d'activité = au moins une réponse corrigée. La série casse après un jour sans activité. */
export function updateStreak(r: RewardRules, s: Streak, now: Date): { streak: Streak; changed: boolean; milestone: { days: number; xp: number } | null } {
  const today = dayKey(r, now);
  if (s.lastDay === today) return { streak: s, changed: false, milestone: null };
  const yesterday = dayKey(r, new Date(now.getTime() - 86_400_000));
  const current = s.lastDay === yesterday ? s.current + 1 : 1;
  const streak = { current, longest: Math.max(s.longest, current), lastDay: today };
  const xp = r.xp.streakMilestones[String(current)];
  return { streak, changed: true, milestone: xp ? { days: current, xp } : null };
}

// ───────── badges ─────────

export const BadgeCriteria = z.discriminatedUnion("type", [
  /** `chapter` (slug) : ne compte que ce chapitre. */
  z.object({ type: z.literal("lessons_completed"), count: z.number().int().min(1), chapter: z.string().optional() }),
  z.object({ type: z.literal("skills_mastered"), count: z.number().int().min(1), chapter: z.string().optional() }),
  z.object({ type: z.literal("streak"), days: z.number().int().min(2) }),
  z.object({ type: z.literal("no_hint_correct"), count: z.number().int().min(1) }),
  z.object({ type: z.literal("games_won"), count: z.number().int().min(1) }),
  /** `game` : ce boss précis ; `prefix` : un boss de cette famille (boss de classe). */
  z.object({ type: z.literal("boss_won"), game: z.string().optional(), prefix: z.string().optional() }),
  /** Étoiles cumulées : une par niveau gagné dans chaque jeu. */
  z.object({ type: z.literal("stars"), count: z.number().int().min(1) }),
  /** Parties gagnées sans perdre un seul cœur. */
  z.object({ type: z.literal("flawless_wins"), count: z.number().int().min(1) }),
  z.object({ type: z.literal("diagnostic_done") }),
  /** Réussir une compétence sur laquelle on s'était trompé (persévérance). */
  z.object({ type: z.literal("comebacks"), count: z.number().int().min(1) }),
  z.object({ type: z.literal("level"), level: z.number().int().min(2) }),
  /** Tournois gagnés ; `weekly` : seulement le grand tournoi de la semaine. */
  z.object({ type: z.literal("tournaments_won"), count: z.number().int().min(1), weekly: z.literal(true).optional() }),
]);
export type BadgeCriteria = z.infer<typeof BadgeCriteria>;

export type BadgeStats = {
  lessonsCompleted: number; skillsMastered: number; longestStreak: number; noHintCorrect: number;
  gamesWon: number; bossesWon: string[]; diagnosticDone: boolean; comebacks: number; level: number;
  stars: number; flawlessWins: number;
  /** Tournois gagnés, en tout et parmi les grands tournois de la semaine. */
  tournamentsWon?: number; weeklyWon?: number;
  /** Mêmes faits, comptés par chapitre (clé : slug). */
  lessonsByChapter: Record<string, number>; masteredByChapter: Record<string, number>;
};

const lessonsOf = (c: { chapter?: string | undefined }, s: BadgeStats) => (c.chapter ? s.lessonsByChapter[c.chapter] ?? 0 : s.lessonsCompleted);
const masteredOf = (c: { chapter?: string | undefined }, s: BadgeStats) => (c.chapter ? s.masteredByChapter[c.chapter] ?? 0 : s.skillsMastered);

const tournamentsOf = (c: { weekly?: true | undefined }, s: BadgeStats) => (c.weekly ? s.weeklyWon : s.tournamentsWon) ?? 0;

export function badgeEarned(c: BadgeCriteria, s: BadgeStats): boolean {
  switch (c.type) {
    case "lessons_completed": return lessonsOf(c, s) >= c.count;
    case "skills_mastered": return masteredOf(c, s) >= c.count;
    case "streak": return s.longestStreak >= c.days;
    case "no_hint_correct": return s.noHintCorrect >= c.count;
    case "games_won": return s.gamesWon >= c.count;
    case "boss_won": return s.bossesWon.some((b) => (!c.game || b === c.game) && (!c.prefix || b.startsWith(c.prefix)));
    case "stars": return s.stars >= c.count;
    case "flawless_wins": return s.flawlessWins >= c.count;
    case "diagnostic_done": return s.diagnosticDone;
    case "comebacks": return s.comebacks >= c.count;
    case "level": return s.level >= c.level;
    case "tournaments_won": return tournamentsOf(c, s) >= c.count;
  }
}

/** Progression vers un badge, pour l'afficher (« 3 / 5 »). */
export function badgeProgress(c: BadgeCriteria, s: BadgeStats): { done: number; target: number } {
  switch (c.type) {
    case "lessons_completed": return { done: Math.min(lessonsOf(c, s), c.count), target: c.count };
    case "skills_mastered": return { done: Math.min(masteredOf(c, s), c.count), target: c.count };
    case "streak": return { done: Math.min(s.longestStreak, c.days), target: c.days };
    case "no_hint_correct": return { done: Math.min(s.noHintCorrect, c.count), target: c.count };
    case "games_won": return { done: Math.min(s.gamesWon, c.count), target: c.count };
    case "boss_won": return { done: badgeEarned(c, s) ? 1 : 0, target: 1 };
    case "stars": return { done: Math.min(s.stars, c.count), target: c.count };
    case "flawless_wins": return { done: Math.min(s.flawlessWins, c.count), target: c.count };
    case "diagnostic_done": return { done: s.diagnosticDone ? 1 : 0, target: 1 };
    case "comebacks": return { done: Math.min(s.comebacks, c.count), target: c.count };
    case "level": return { done: Math.min(s.level, c.level), target: c.level };
    case "tournaments_won": return { done: Math.min(tournamentsOf(c, s), c.count), target: c.count };
  }
}

// ───────── missions ─────────

export const MissionMetric = z.enum(["correct_answers", "no_hint_correct", "lessons_completed", "games_won", "games_played", "boss_won", "skills_practiced", "stars_earned", "flawless_wins"]);
export type MissionMetric = z.infer<typeof MissionMetric>;
export const MissionCriteria = z.object({ metric: MissionMetric, target: z.number().int().min(1).max(500) });
export type MissionCriteria = z.infer<typeof MissionCriteria>;

/** Ce qu'un événement fait avancer. Aucune métrique ne dépend du temps de réponse. */
export type ProgressEvent =
  | { kind: "answer"; correct: boolean; hintsUsed: number; skill: string; firstOnSkillToday: boolean }
  | { kind: "lesson_completed" }
  | { kind: "game_finished"; won: boolean; boss: boolean; starsGained?: number; flawless?: boolean };

export function missionIncrements(e: ProgressEvent): Partial<Record<MissionMetric, number>> {
  switch (e.kind) {
    case "answer":
      return {
        ...(e.correct ? { correct_answers: 1 } : {}),
        ...(e.correct && e.hintsUsed === 0 ? { no_hint_correct: 1 } : {}),
        ...(e.firstOnSkillToday ? { skills_practiced: 1 } : {}),
      };
    case "lesson_completed": return { lessons_completed: 1 };
    case "game_finished": return { games_played: 1, ...(e.won ? { games_won: 1 } : {}), ...(e.won && e.boss ? { boss_won: 1 } : {}), ...(e.starsGained ? { stars_earned: e.starsGained } : {}), ...(e.won && e.flawless ? { flawless_wins: 1 } : {}) };
  }
}

/** Missions du jour : un tirage stable par jour dans la réserve publiée (même tirage pour tous). */
export function pickDaily<T extends { code: string }>(pool: T[], day: string, count: number): T[] {
  const sorted = [...pool].sort((a, b) => a.code.localeCompare(b.code));
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out: T[] = [];
  while (out.length < Math.min(count, sorted.length)) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    const pick = sorted[h % sorted.length]!;
    if (!out.includes(pick)) out.push(pick);
  }
  return out;
}
