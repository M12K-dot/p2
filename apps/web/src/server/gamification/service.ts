import "server-only";
import {
  BadgeCriteria, DEFAULT_REWARD_RULES, GameRules, MissionCriteria, REWARD_TEXT_EN, RewardRules, badgeEarned, badgeProgress, dayBounds, dayKey, fighterOf, levelFromXp,
  missionIncrements, pickDaily, starsOf, updateStreak, weekBounds, weekKey, xpForAnswer,
  type BadgeStats, type Difficulty, type MissionMetric, type ProgressEvent,
} from "@p2/pedagogy";
import type { Tx } from "@p2/db";
import { asUser, system } from "../db";

/**
 * Récompenses, missions et classements.
 *
 * Tout passe par `award`, appelé dans la transaction qui enregistre la réponse
 * corrigée : l'XP ne peut donc exister que pour une tentative réellement
 * enregistrée, et chaque gain a une clé d'idempotence (rejouer une requête ne
 * double jamais l'XP).
 */

export async function loadRewardRules(): Promise<RewardRules> {
  const row = await system("lecture des règles de récompense").appSetting.findUnique({ where: { key: "gamification.rules" } });
  if (!row || typeof row.value !== "object" || row.value === null) return DEFAULT_REWARD_RULES;
  const parsed = RewardRules.safeParse({ ...DEFAULT_REWARD_RULES, ...(row.value as object) });
  return parsed.success ? parsed.data : DEFAULT_REWARD_RULES;
}

type Lang = "fr" | "en";
/** Nom d'une récompense dans la langue voulue. Le texte français vient de la base ; un nom changé par l'administration est gardé tel quel en français. */
export function rewardText(code: string, name: string, description: string, lang: Lang): { name: string; description: string } {
  const en = lang === "en" ? REWARD_TEXT_EN[code] : undefined;
  return en ? { name: en[0], description: en[1] ?? description } : { name, description };
}

export type AwardEvent =
  | { kind: "answer"; attemptId: string; skillId: string; difficulty: Difficulty; score: number; correct: boolean; hintsUsed: number }
  | { kind: "lesson_completed"; lessonId: string; title: string }
  | { kind: "diagnostic"; testId: string }
  /** Fin d'un tournoi pour un élève : une seule fois par combattant. */
  | { kind: "tournament"; fighterId: string; rank: number; size: number; xp: number }
  /** Fin d'une partie dans un univers : une seule fois par siège. */
  | { kind: "match"; seatId: string; name: string; won: boolean; xp: number }
  | { kind: "game_finished"; sessionId: string; gameId: string; gameCode: string; gameName: string; won: boolean;
      /** Gagnée sans perdre de cœur. */
      flawless: boolean;
      /** Première victoire à ce niveau : étoiles gagnées. */
      earned: { level: Difficulty; stars: number } | null;
      boss: { rewardXp: number; rewardBadgeId: string | null } | null };

export type RewardSummary = {
  gained: { label: string; xp: number }[];
  xp: number;
  xpTotal: number;
  level: number;
  levelUp: boolean;
  into: number;
  needed: number;
  streak: { current: number; longest: number; extended: boolean };
  badges: { code: string; name: string; description: string; isTrophy: boolean; iconKey: string }[];
  missionsCompleted: { title: string; xp: number }[];
};

type Xp = { key: string; amount: number; reason: "EXERCISE" | "LESSON_COMPLETED" | "DIAGNOSTIC" | "GAME" | "BOSS_VICTORY" | "MISSION" | "STREAK"; sourceType: string; sourceId: string | null; label: string };

/**
 * Fait passer une par une les écritures d'un même élève (deux onglets, double envoi).
 * À appeler AVANT d'enregistrer une réponse, un diagnostic ou une manche : la réponse
 * pointe vers l'élève, et deux envois simultanés qui ne verrouillent l'élève qu'après
 * leur réponse s'attendent l'un l'autre ; la base en annule alors un.
 * NO KEY : n'arrête pas les simples ajouts qui pointent vers l'élève (ouvrir une partie).
 */
export async function lockStudent(tx: Tx, studentId: string): Promise<void> {
  await tx.$queryRaw`SELECT user_id FROM students WHERE user_id = ${studentId}::uuid FOR NO KEY UPDATE`;
}

/** Enregistre les gains liés à des événements déjà validés par le serveur. À appeler dans une transaction système. */
export async function award(tx: Tx, studentId: string, events: AwardEvent[], rules: RewardRules, now = new Date(), lang: Lang = "fr"): Promise<RewardSummary> {
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  // verrou sur l'élève : sérialise les gains concurrents (deux onglets, deux réponses)
  const [student] = await tx.$queryRaw<{ xp_total: number; level: number; current_streak: number; longest_streak: number; last_activity_date: Date | null }[]>`
    SELECT xp_total, level, current_streak, longest_streak, last_activity_date FROM students WHERE user_id = ${studentId}::uuid FOR NO KEY UPDATE`;
  if (!student) throw new Error("élève introuvable");

  const today = dayBounds(rules, now);
  const xps: Xp[] = [];
  const progress: ProgressEvent[] = [];
  let activity = false;

  for (const e of events) {
    switch (e.kind) {
      case "answer": {
        activity = true;
        const counts = await tx.$queryRaw<{ correct: number; any: number }[]>`
          SELECT count(*) FILTER (WHERE a.is_correct)::int AS correct, count(*)::int AS any
          FROM exercise_attempts a JOIN exercises x ON x.id = a.exercise_id
          WHERE a.student_id = ${studentId}::uuid AND x.skill_id = ${e.skillId}::uuid AND a.id <> ${e.attemptId}::uuid
            AND a.context <> 'DIAGNOSTIC' AND a.created_at >= ${today.start} AND a.created_at < ${today.end}`;
        const correct = counts[0]?.correct ?? 0;
        const any = counts[0]?.any ?? 0;
        const x = xpForAnswer(rules, { score: e.score, difficulty: e.difficulty, hintsUsed: e.hintsUsed, correctTodayOnSkill: correct });
        if (x.xp > 0) xps.push({ key: `attempt:${e.attemptId}`, amount: x.xp, reason: "EXERCISE", sourceType: "exercise_attempt", sourceId: e.attemptId, label: e.score < 1 ? t("Réponse en partie juste", "Partly correct answer") : e.hintsUsed ? t("Bonne réponse (avec indice)", "Correct answer (with a hint)") : t("Bonne réponse", "Correct answer") });
        progress.push({ kind: "answer", correct: e.correct, hintsUsed: e.hintsUsed, skill: e.skillId, firstOnSkillToday: any === 0 });
        break;
      }
      case "lesson_completed":
        xps.push({ key: `lesson:${studentId}:${e.lessonId}`, amount: rules.xp.lessonCompleted, reason: "LESSON_COMPLETED", sourceType: "lesson", sourceId: e.lessonId, label: t(`Leçon terminée : ${e.title}`, `Lesson completed: ${e.title}`) });
        progress.push({ kind: "lesson_completed" });
        break;
      case "diagnostic":
        activity = true;
        xps.push({ key: `diagnostic:${studentId}:${e.testId}`, amount: rules.xp.diagnosticCompleted, reason: "DIAGNOSTIC", sourceType: "diagnostic_test", sourceId: e.testId, label: t("Diagnostic terminé", "Diagnostic test finished") });
        break;
      case "tournament":
        xps.push({ key: `tournament:${e.fighterId}`, amount: e.xp, reason: "GAME", sourceType: "arena_fighter", sourceId: e.fighterId, label: e.rank === 1 ? t("Tournoi gagné", "Tournament won") : t(`Tournoi : ${e.rank}e sur ${e.size}`, `Tournament: number ${e.rank} of ${e.size}`) });
        progress.push({ kind: "game_finished", won: e.rank === 1, boss: false });
        break;
      case "match":
        xps.push({ key: `match:${e.seatId}`, amount: e.xp, reason: "GAME", sourceType: "match_seat", sourceId: e.seatId, label: e.won ? t(`Partie gagnée : ${e.name}`, `Game won: ${e.name}`) : t(`Partie jouée : ${e.name}`, `Game played: ${e.name}`) });
        progress.push({ kind: "game_finished", won: e.won, boss: false });
        break;
      case "game_finished":
        xps.push({ key: `game:${e.sessionId}:played`, amount: rules.xp.gamePlayed, reason: "GAME", sourceType: "game_session", sourceId: e.sessionId, label: t(`Partie jouée : ${e.gameName}`, `Game played: ${e.gameName}`) });
        // Rebattre un boss au même niveau rapporte une victoire simple : on avance en montant de niveau.
        if (e.won && e.boss && (e.earned || !(await alreadyBeaten(tx, studentId, e)))) xps.push({ key: `game:${e.sessionId}:boss`, amount: e.boss.rewardXp, reason: "BOSS_VICTORY", sourceType: "game_session", sourceId: e.sessionId, label: t(`Victoire contre ${e.gameName}`, `Victory over ${e.gameName}`) });
        else if (e.won) xps.push({ key: `game:${e.sessionId}:won`, amount: rules.xp.gameWon, reason: "GAME", sourceType: "game_session", sourceId: e.sessionId, label: t(`Victoire : ${e.gameName}`, `Victory: ${e.gameName}`) });
        if (e.earned) xps.push({ key: `star:${studentId}:${e.gameId}:${e.earned.level}`, amount: rules.xp.starEarned * e.earned.stars, reason: "GAME", sourceType: "game_session", sourceId: e.sessionId, label: e.earned.stars > 1 ? t(`${e.earned.stars} étoiles gagnées`, `${e.earned.stars} stars earned`) : t("Étoile gagnée", "Star earned") });
        progress.push({ kind: "game_finished", won: e.won, boss: !!e.boss, starsGained: e.earned?.stars ?? 0, flawless: e.flawless });
        break;
    }
  }

  // série de jours
  let streak = { current: student.current_streak, longest: student.longest_streak, lastDay: student.last_activity_date ? student.last_activity_date.toISOString().slice(0, 10) : null };
  let extended = false;
  if (activity) {
    const s = updateStreak(rules, streak, now);
    if (s.changed) {
      streak = s.streak;
      extended = true;
      if (s.milestone) xps.push({ key: `streak:${studentId}:${streak.lastDay}`, amount: s.milestone.xp, reason: "STREAK", sourceType: "streak", sourceId: null, label: t(`${s.milestone.days} jours de suite`, `${s.milestone.days} days in a row`) });
    }
  }

  // missions du jour et de la semaine
  const missionsCompleted: RewardSummary["missionsCompleted"] = [];
  const inc: Partial<Record<MissionMetric, number>> = {};
  for (const p of progress) for (const [k, v] of Object.entries(missionIncrements(p))) inc[k as MissionMetric] = (inc[k as MissionMetric] ?? 0) + (v ?? 0);
  if (Object.keys(inc).length) {
    for (const m of await activeMissions(tx, studentId, rules, now)) {
      const add = inc[m.criteria.metric] ?? 0;
      if (!add || m.completedAt) continue;
      const value = Math.min(m.target, m.progress + add);
      const done = value >= m.target;
      await tx.studentMission.update({ where: { id: m.id }, data: { progress: value, completedAt: done ? now : null } });
      if (done) {
        const title = rewardText(m.code, m.title, "", lang).name;
        xps.push({ key: `mission:${m.id}`, amount: m.rewardXp, reason: "MISSION", sourceType: "student_mission", sourceId: m.id, label: t(`Mission accomplie : ${title}`, `Mission complete: ${title}`) });
        missionsCompleted.push({ title, xp: m.rewardXp });
      }
    }
  }

  // XP : une clé déjà utilisée n'est jamais recréditée
  const gained: RewardSummary["gained"] = [];
  if (xps.length) {
    const existing = new Set((await tx.xpTransaction.findMany({ where: { idempotencyKey: { in: xps.map((x) => x.key) } }, select: { idempotencyKey: true } })).map((r) => r.idempotencyKey));
    for (const x of xps) {
      if (existing.has(x.key) || x.amount <= 0) continue;
      existing.add(x.key);
      await tx.xpTransaction.create({ data: { studentId, amount: x.amount, reason: x.reason, sourceType: x.sourceType, sourceId: x.sourceId, idempotencyKey: x.key } });
      gained.push({ label: x.label, xp: x.amount });
    }
  }
  const xp = gained.reduce((s, g) => s + g.xp, 0);
  const xpTotal = student.xp_total + xp;
  const lvl = levelFromXp(rules, xpTotal);
  await tx.student.update({
    where: { userId: studentId },
    data: { xpTotal, level: lvl.level, currentStreak: streak.current, longestStreak: streak.longest, lastActivityDate: streak.lastDay ? new Date(`${streak.lastDay}T00:00:00Z`) : null },
  });

  // badges : réévalués sur les faits enregistrés
  const badges = await grantBadges(tx, studentId, lvl.level, events, lang);

  return { gained, xp, xpTotal, level: lvl.level, levelUp: lvl.level > student.level, into: lvl.into, needed: lvl.needed, streak: { current: streak.current, longest: streak.longest, extended }, badges, missionsCompleted };
}

/** Ce boss a-t-il déjà été battu dans une autre partie ? */
async function alreadyBeaten(tx: Tx, studentId: string, e: { gameId: string; sessionId: string }): Promise<boolean> {
  return (await tx.gameSession.count({ where: { studentId, gameId: e.gameId, status: "WON", id: { not: e.sessionId } } })) > 0;
}

type ActiveMission = { id: string; code: string; title: string; kind: "DAILY" | "WEEKLY"; criteria: MissionCriteria; rewardXp: number; progress: number; target: number; completedAt: Date | null; periodKey: string };

/** Missions du jour (tirage commun) et défis de la semaine, créés à la première activité de la période. */
async function activeMissions(tx: Tx, studentId: string, rules: RewardRules, now: Date): Promise<ActiveMission[]> {
  const chosen = await currentMissionDefs(tx, rules, now);
  const out: ActiveMission[] = [];
  for (const m of chosen) {
    const row = await tx.studentMission.upsert({
      where: { studentId_missionId_periodKey: { studentId, missionId: m.id, periodKey: m.periodKey } },
      create: { studentId, missionId: m.id, periodKey: m.periodKey, target: m.criteria.target },
      update: {},
    });
    out.push({ ...m, id: row.id, progress: row.progress, target: row.target, completedAt: row.completedAt });
  }
  return out;
}

type MissionDefRow = { id: string; title: string; kind: "DAILY" | "WEEKLY"; criteria: MissionCriteria; rewardXp: number; periodKey: string; code: string };

async function currentMissionDefs(tx: Tx, rules: RewardRules, now: Date): Promise<MissionDefRow[]> {
  const rows = await tx.mission.findMany({
    where: { status: "PUBLISHED", kind: { in: ["DAILY", "WEEKLY"] }, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] },
    orderBy: { code: "asc" },
  });
  const valid = rows.flatMap((r) => {
    const c = MissionCriteria.safeParse(r.criteria);
    return c.success ? [{ id: r.id, code: r.code, title: r.title, kind: r.kind as "DAILY" | "WEEKLY", criteria: c.data, rewardXp: r.rewardXp }] : [];
  });
  const day = dayKey(rules, now);
  const daily = pickDaily(valid.filter((m) => m.kind === "DAILY"), day, rules.missions.dailyCount).map((m) => ({ ...m, periodKey: day }));
  const week = weekKey(rules, now);
  const weekly = valid.filter((m) => m.kind === "WEEKLY").map((m) => ({ ...m, periodKey: week }));
  return [...daily, ...weekly];
}

// ───────── badges ─────────

async function badgeStats(tx: Tx, studentId: string, level: number): Promise<BadgeStats> {
  const [row] = await tx.$queryRaw<{ lessons: number; mastered: number; longest: number; nohint: number; won: number; diag: number; comebacks: number; arena: number; weekly: number }[]>`
    SELECT
      (SELECT count(*)::int FROM lesson_progress WHERE student_id = ${studentId}::uuid AND status = 'COMPLETED') AS lessons,
      (SELECT count(*)::int FROM learning_progress WHERE student_id = ${studentId}::uuid AND status = 'MASTERED') AS mastered,
      (SELECT longest_streak FROM students WHERE user_id = ${studentId}::uuid) AS longest,
      (SELECT count(*)::int FROM exercise_attempts WHERE student_id = ${studentId}::uuid AND is_correct AND hints_used = 0 AND context <> 'DIAGNOSTIC') AS nohint,
      (SELECT count(*)::int FROM game_sessions WHERE student_id = ${studentId}::uuid AND status = 'WON') AS won,
      (SELECT count(*)::int FROM diagnostic_results WHERE student_id = ${studentId}::uuid) AS diag,
      (SELECT count(*)::int FROM arena_fighters WHERE student_id = ${studentId}::uuid AND rank = 1) AS arena,
      (SELECT count(*)::int FROM arena_fighters f JOIN arena_tournaments a ON a.id = f.tournament_id WHERE f.student_id = ${studentId}::uuid AND f.rank = 1 AND a.kind = 'WEEKLY') AS weekly,
      (SELECT count(*)::int FROM (
         SELECT a.is_correct, lag(a.is_correct) OVER (PARTITION BY x.skill_id ORDER BY a.created_at, a.id) AS prev
         FROM exercise_attempts a JOIN exercises x ON x.id = a.exercise_id
         WHERE a.student_id = ${studentId}::uuid AND a.context <> 'DIAGNOSTIC') t
       WHERE t.is_correct AND t.prev = false) AS comebacks`;
  const bosses = await tx.gameSession.findMany({ where: { studentId, status: "WON", game: { mechanic: "BOSS_BATTLE" } }, select: { game: { select: { code: true } } }, distinct: ["gameId"] });
  // étoiles : le plus haut niveau gagné de chaque jeu ; parfaite : aucune manche n'a coûté de cœur
  const wins = await tx.$queryRaw<{ rules: unknown; lvl: number; flawless: number }[]>`
    SELECT g.rules, max(COALESCE((s.state->'game'->>'baseDifficulty')::int, 1)) AS lvl,
           count(*) FILTER (WHERE NOT COALESCE(s.state->'game'->'results', '[]'::jsonb) @> '[{"lifeLost": true}]'::jsonb)::int AS flawless
    FROM game_sessions s JOIN games g ON g.id = s.game_id
    WHERE s.student_id = ${studentId}::uuid AND s.status = 'WON' GROUP BY g.id, g.rules`;
  const lessons = await tx.$queryRaw<{ slug: string; n: number }[]>`
    SELECT c.slug, count(*)::int AS n FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id JOIN chapters c ON c.id = l.chapter_id
    WHERE p.student_id = ${studentId}::uuid AND p.status = 'COMPLETED' GROUP BY c.slug`;
  const mastered = await tx.$queryRaw<{ slug: string; n: number }[]>`
    SELECT c.slug, count(*)::int AS n FROM learning_progress p JOIN skills k ON k.id = p.skill_id JOIN chapters c ON c.id = k.chapter_id
    WHERE p.student_id = ${studentId}::uuid AND p.status = 'MASTERED' GROUP BY c.slug`;
  const stars = wins.reduce((n, w) => { const r = GameRules.safeParse(w.rules); return n + (r.success ? starsOf(r.data, [w.lvl]) : 0); }, 0);
  const byChapter = (rows: { slug: string; n: number }[]) => Object.fromEntries(rows.map((r) => [r.slug, r.n]));
  return {
    lessonsCompleted: row!.lessons, skillsMastered: row!.mastered, longestStreak: row!.longest, noHintCorrect: row!.nohint,
    gamesWon: row!.won, bossesWon: bosses.map((b) => b.game.code), diagnosticDone: row!.diag > 0, comebacks: row!.comebacks, level,
    stars, flawlessWins: wins.reduce((n, w) => n + w.flawless, 0), lessonsByChapter: byChapter(lessons), masteredByChapter: byChapter(mastered),
    tournamentsWon: row!.arena, weeklyWon: row!.weekly,
  };
}

async function grantBadges(tx: Tx, studentId: string, level: number, events: AwardEvent[], lang: Lang): Promise<RewardSummary["badges"]> {
  const [all, owned] = await Promise.all([
    tx.badge.findMany({ orderBy: [{ tier: "asc" }, { code: "asc" }] }),
    tx.userBadge.findMany({ where: { userId: studentId }, select: { badgeId: true } }),
  ]);
  const have = new Set(owned.map((o) => o.badgeId));
  const missing = all.filter((b) => !have.has(b.id));
  if (!missing.length) return [];
  const stats = await badgeStats(tx, studentId, level);
  const bossBadge = new Set(events.flatMap((e) => e.kind === "game_finished" && e.won && e.boss?.rewardBadgeId ? [e.boss.rewardBadgeId] : []));
  const sessionOf = new Map(events.flatMap((e) => e.kind === "game_finished" && e.boss?.rewardBadgeId ? [[e.boss.rewardBadgeId, e.sessionId] as const] : []));
  const granted: RewardSummary["badges"] = [];
  for (const b of missing) {
    const c = BadgeCriteria.safeParse(b.criteria);
    const byBoss = bossBadge.has(b.id);
    if (!byBoss && !(c.success && badgeEarned(c.data, stats))) continue;
    await tx.userBadge.create({ data: { userId: studentId, badgeId: b.id, sourceType: byBoss ? "boss_battle" : "criteria", sourceId: byBoss ? sessionOf.get(b.id) ?? null : null } });
    granted.push({ code: b.code, ...rewardText(b.code, b.name, b.description, lang), isTrophy: b.isTrophy, iconKey: b.iconKey });
  }
  return granted;
}

// ───────── lecture : profil de récompenses ─────────

function nextMilestone(rules: RewardRules, current: number): { days: number; xp: number } | null {
  const next = Object.entries(rules.xp.streakMilestones).map(([d, xp]) => ({ days: Number(d), xp })).filter((m) => m.days > current && m.xp > 0).sort((a, b) => a.days - b.days)[0];
  return next ?? null;
}

export async function rewardsProfile(userId: string, now = new Date(), lang: Lang = "fr") {
  const rules = await loadRewardRules();
  return asUser(userId, async (tx) => {
    const student = await tx.student.findUnique({ where: { userId }, select: { pseudonym: true, fighterSeed: true, xpTotal: true, level: true, currentStreak: true, longestStreak: true, lastActivityDate: true, leaderboardOptIn: true } });
    if (!student) return null;
    const lvl = levelFromXp(rules, student.xpTotal);
    // série affichée : cassée si le dernier jour actif est avant-hier ou plus ancien
    const yesterday = dayKey(rules, new Date(now.getTime() - 86_400_000));
    const last = student.lastActivityDate?.toISOString().slice(0, 10) ?? null;
    const streakAlive = last !== null && last >= yesterday;
    const [badges, owned, recent, defs] = [
      await tx.badge.findMany({ orderBy: [{ isTrophy: "asc" }, { tier: "asc" }, { code: "asc" }] }),
      await tx.userBadge.findMany({ where: { userId }, select: { badgeId: true, awardedAt: true } }),
      await tx.xpTransaction.findMany({ where: { studentId: userId }, orderBy: { createdAt: "desc" }, take: 8, select: { amount: true, reason: true, createdAt: true, sourceType: true } }),
      await currentMissionDefs(tx, rules, now),
    ];
    const stats = await badgeStats(tx, userId, lvl.level);
    const ownedAt = new Map(owned.map((o) => [o.badgeId, o.awardedAt]));
    const rows = defs.length ? await tx.studentMission.findMany({ where: { studentId: userId, OR: defs.map((d) => ({ missionId: d.id, periodKey: d.periodKey })) } }) : [];
    const week = weekBounds(rules, now);
    // jours travaillés cette semaine : ceux qui ont au moins une réponse corrigée, à l'heure de l'établissement
    const worked = new Set((await tx.$queryRaw<{ day: string }[]>`
      SELECT DISTINCT to_char(created_at + make_interval(mins => ${rules.utcOffsetMinutes}::int), 'YYYY-MM-DD') AS day
      FROM exercise_attempts WHERE student_id = ${userId}::uuid AND created_at >= ${week.start} AND created_at < ${week.end}`).map((r) => r.day));
    const weekXp = await tx.xpTransaction.aggregate({ where: { studentId: userId, createdAt: { gte: week.start, lt: week.end } }, _sum: { amount: true } });
    return {
      pseudonym: student.pseudonym, fighter: fighterOf(student.fighterSeed, lang).name,
      leaderboardOptIn: student.leaderboardOptIn,
      xpTotal: student.xpTotal,
      stars: stats.stars,
      weekXp: weekXp._sum.amount ?? 0,
      level: lvl.level, into: lvl.into, needed: lvl.needed,
      streak: { current: streakAlive ? student.currentStreak : 0, longest: student.longestStreak, activeToday: last === dayKey(rules, now) },
      /** Lundi à dimanche. */
      week: Array.from({ length: 7 }, (_, i) => { const day = dayKey(rules, new Date(week.start.getTime() + i * 86_400_000 + 43_200_000)); return { day, worked: worked.has(day), today: day === dayKey(rules, now), past: day < dayKey(rules, now) }; }),
      /** Prochain bonus de régularité : à combien de jours, combien d'XP. */
      nextStreak: nextMilestone(rules, streakAlive ? student.currentStreak : 0),
      badges: badges.map((b) => {
        const c = BadgeCriteria.safeParse(b.criteria);
        return { code: b.code, ...rewardText(b.code, b.name, b.description, lang), iconKey: b.iconKey, isTrophy: b.isTrophy, tier: b.tier, awardedAt: ownedAt.get(b.id) ?? null, criterion: c.success ? c.data.type : null, progress: c.success ? badgeProgress(c.data, stats) : null };
      }),
      missions: defs.map((d) => {
        const r = rows.find((x) => x.missionId === d.id && x.periodKey === d.periodKey);
        return { code: d.code, title: rewardText(d.code, d.title, "", lang).name, kind: d.kind, metric: d.criteria.metric, rewardXp: d.rewardXp, progress: r?.progress ?? 0, target: r?.target ?? d.criteria.target, done: !!r?.completedAt };
      }),
      recent: recent.map((r) => ({ amount: r.amount, reason: r.reason, at: r.createdAt })),
      rules: { hintPenalty: rules.xp.hintPenalty, softCap: rules.xp.dailySkillSoftCap, exercise: rules.xp.exercise, star: rules.xp.starEarned },
    };
  });
}

/** Seul l'élève lui-même peut choisir d'apparaître dans les classements. */
export async function setLeaderboardOptIn(userId: string, optIn: boolean) {
  const me = await asUser(userId, (tx) => tx.student.findUnique({ where: { userId }, select: { userId: true } }));
  if (!me) throw new Error("FORBIDDEN");
  await system("choix de l'élève pour les classements (contrôlé : identifiant = utilisateur connecté)").student.update({ where: { userId }, data: { leaderboardOptIn: optIn } });
  // retirer tout de suite l'élève des classements déjà calculés s'il se retire
  if (!optIn) await system("retrait d'un élève des classements à sa demande").leaderboardEntry.deleteMany({ where: { studentId: userId } });
}
