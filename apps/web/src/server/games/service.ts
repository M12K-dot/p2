import "server-only";
import { randomBytes } from "node:crypto";
import {
  GameRules, applyRound, currentRound, debrief, errorLabel, gameAccuracy, generate, grade, initialState, maxLevel, starsOf, totalRounds,
  type Difficulty, type GameState, type Verdict,
} from "@p2/pedagogy";
import { Prisma } from "@p2/db";
import { asUser, system } from "../db";
import { benefitsOf, consumeActivity, quotaMessage, QuotaExceeded } from "@/server/billing/entitlements";
import { SCIENCE_SUBJECTS } from "@/server/billing/benefits";
import { BenefitLockedError, LearningError, chapterState, loadRules, recordMastery, viewOf, type ExerciseView } from "../learning/service";
import { arena, cardFor, configOf, langOf, type Lang } from "./catalog";
import { lessonIn, subjectsOf, type LessonGames, type SubjectGames } from "@/lib/arena-view";
import { hintsOf, reviewOf, type Review } from "../learning/review";
import { stableUuid } from "../learning/token";
import { award, lockStudent, loadRewardRules, type RewardSummary } from "../gamification/service";

/**
 * Parties de jeu, arbitrées par le serveur.
 *
 * L'état de la partie vit en base (game_sessions.state). Le navigateur reçoit
 * l'énoncé de la manche courante, jamais la réponse ; il renvoie une réponse
 * pour un numéro de manche précis. Le serveur verrouille la partie, vérifie que
 * c'est bien la manche attendue (sinon 409), corrige avec le même correcteur
 * que les leçons, enregistre la tentative et fait avancer l'état.
 */

export type { GameCard, Lang } from "./catalog";

/** La page des exercices d'une leçon : ses jeux, ses voisines dans la matière. `extra` et `boss` se rangent ailleurs que dans une leçon. */
export type LessonPage =
  | { kind: "lesson"; subject: Pick<SubjectGames, "code" | "name" | "nameEn">; subjects: number; lesson: LessonGames; index: number; count: number; before: LessonGames | null; after: LessonGames | null }
  | { kind: "empty"; title: string }
  | { kind: "boss" }
  | { kind: "extra"; memo: boolean; subject: string };

export async function gamesForChapter(userId: string, chapterSlug: string): Promise<LessonPage> {
  const a = await arena(userId);
  if (a.bosses.some((c) => c.slug === chapterSlug)) return { kind: "boss" };
  const extra = a.chapters.find((c) => c.slug === chapterSlug && c.kind !== "lesson");
  if (extra) return { kind: "extra", memo: extra.kind === "memo", subject: extra.subject.code };
  const subjects = subjectsOf(a), found = lessonIn(subjects, chapterSlug);
  if (found) {
    const { subject: s, lesson, index, before, after } = found;
    return { kind: "lesson", subject: { code: s.code, name: s.name, nameEn: s.nameEn }, subjects: subjects.length, lesson, index, count: s.lessons.length, before, after };
  }
  // chapitre sans jeu : le contrôle de classe et de série se fait ici (404 sinon)
  return { kind: "empty", title: (await chapterState(userId, chapterSlug)).chapter.title };
}

type Stored = { game: GameState };

export type RoundView = ExerciseView & { index: number; label: string; extra: boolean };
export type GameView = {
  sessionId: string;
  game: { code: string; name: string; pitch: string; mechanic: string; scene: string; chapterSlug: string; lang: Lang };
  /** Étoiles que ce jeu peut rapporter. */
  maxStars: Difficulty;
  status: GameState["status"] | "ABANDONED";
  lives: number; maxLives: number;
  boss: { name: string; hp: number; maxHp: number; phase: string } | null;
  roundIndex: number; totalRounds: number;
  results: { label: string; score: number; correct: boolean; damage: number; lifeLost: boolean }[];
  round: RoundView | null;
  baseDifficulty: Difficulty;
  difficultyReason: string;
  debrief: (ReturnType<typeof debrief> & { errorList: { label: string; count: number }[] }) | null;
};

async function loadGame(userId: string, code: string) {
  const g = await asUser(userId, (tx) => tx.game.findFirst({ where: { code, status: "PUBLISHED" }, include: { chapter: { select: { slug: true, subject: { select: { code: true } } } }, bossBattle: true } }));
  if (!g) throw new LearningError(404, "Jeu introuvable.");
  const rules = GameRules.safeParse(g.rules);
  if (!rules.success) throw new LearningError(404, "Ce jeu est en cours de correction par l'équipe.");
  return { g, rules: rules.data, cfg: configOf(g.config) };
}

function bossPhase(phases: unknown, hp: number): string {
  const list = Array.isArray(phases) ? (phases as { label?: unknown; from?: unknown }[]).map((p) => ({ label: String(p.label ?? ""), from: Number(p.from ?? 0) })) : [];
  const current = list.filter((p) => hp <= p.from).sort((a, b) => a.from - b.from)[0];
  return current?.label ?? "";
}

function roundView(rules: GameRules, state: GameState): RoundView | null {
  const r = currentRound(rules, state);
  if (!r) return null;
  const inst = generate(r.generator, r.seed, r.difficulty);
  return { ...viewOf("", { ...inst, lang: langOf(rules) }), index: state.results.length, label: r.label, extra: r.extra };
}

function withLabels(d: ReturnType<typeof debrief>, lang: Lang) {
  const errorList = Object.entries(d.errors)
    .map(([code, count]) => ({ label: errorLabel(code, lang), count }))
    .sort((a, b) => b.count - a.count);
  return { ...d, errorList };
}

function view(g: Awaited<ReturnType<typeof loadGame>>, session: { id: string; status: string; state: unknown }, reason: string): GameView {
  const { game: st } = session.state as Stored;
  const labels = st.results.map((_, i) => {
    const spec = i < g.rules.rounds.length ? g.rules.rounds[i]! : g.rules.boss!.extraRounds[(i - g.rules.rounds.length) % g.rules.boss!.extraRounds.length]!;
    return spec.label;
  });
  const status = session.status === "ABANDONED" ? "ABANDONED" : st.status;
  return {
    sessionId: session.id,
    game: { code: g.g.code, name: g.g.name, pitch: g.cfg.pitch, mechanic: g.g.mechanic, scene: g.cfg.scene, chapterSlug: g.g.chapter.slug, lang: langOf(g.rules) },
    maxStars: maxLevel(g.rules),
    status, lives: st.lives, maxLives: g.rules.lives,
    boss: g.rules.boss && g.g.bossBattle ? { name: g.g.bossBattle.name, hp: st.hp ?? 0, maxHp: g.rules.boss.maxHp, phase: bossPhase(g.g.bossBattle.phases, st.hp ?? 0) } : null,
    roundIndex: st.results.length, totalRounds: g.rules.boss ? g.rules.rounds.length : totalRounds(g.rules),
    results: st.results.map((r, i) => ({ label: labels[i]!, score: r.score, correct: r.correct, damage: r.damage, lifeLost: r.lifeLost })),
    round: status === "IN_PROGRESS" ? roundView(g.rules, st) : null,
    baseDifficulty: st.baseDifficulty,
    difficultyReason: reason,
    debrief: status === "IN_PROGRESS" ? null : withLabels(debrief(st), langOf(g.rules)),
  };
}

/**
 * Ouvre une partie, ou reprend celle en cours. `level` : niveau choisi par
 * l'élève ; le serveur refuse un niveau pas encore ouvert. Sans choix, on part
 * du niveau conseillé par sa maîtrise.
 */
export async function startGame(userId: string, code: string, level?: Difficulty): Promise<GameView> {
  const g = await loadGame(userId, code);
  const lang = langOf(g.rules), en = lang === "en";
  const card = await cardFor(userId, code);
  if (!card) throw new LearningError(404, "Jeu introuvable.");
  if (!card.unlocked) throw new LearningError(403, card.lockReason ?? "Jeu verrouillé.");

  const existing = await asUser(userId, (tx) => tx.gameSession.findFirst({ where: { studentId: userId, gameId: g.g.id, status: "IN_PROGRESS" }, orderBy: { startedAt: "desc" } }));
  if (existing) return view(g, existing, en ? "Game resumed where you left it." : "Partie reprise là où tu l'avais laissée.");
  if (level !== undefined && level > card.openLevel) throw new LearningError(403, en ? `Win level ${card.openLevel} first to open level ${level}.` : `Gagne d'abord le niveau ${card.openLevel} pour ouvrir le niveau ${level}.`);

  // Avantages de l'abonnement. Une partie déjà commencée se termine toujours (reprise plus haut).
  const open = await benefitsOf(system("droits d'accès de l'élève connecté"), userId);
  if (SCIENCE_SUBJECTS.has(g.g.chapter.subject.code) && !open.has("sciences")) throw new BenefitLockedError("sciences", lang);
  if (g.rules.boss && !open.has("boss")) throw new BenefitLockedError("boss", lang);
  if (level === 3 && !open.has("jeux_niveau3")) throw new BenefitLockedError("jeux_niveau3", lang);

  // sans le niveau 3, on part du niveau 2 plutôt que de refuser la partie
  const lowered = level === undefined && card.suggested === 3 && !open.has("jeux_niveau3");
  const d = level ?? (lowered ? 2 : card.suggested);
  const reason = lowered ? (en ? "Level 2: level 3 is part of a subscription." : "Niveau 2 : le niveau 3 fait partie d'un abonnement.") : level === undefined ? card.suggestedReason : en ? `Level ${d}, your choice.` : `Niveau ${d}, ton choix.`;
  const seed = (randomBytes(4).readUInt32BE(0) % (2 ** 31 - 1)) + 1;
  const state: Stored = { game: initialState(g.rules, seed, d) };
  const row = await system("ouverture d'une partie pour l'élève connecté (jeu déverrouillé vérifié)").$transaction(async (tx) => {
    try {
      await consumeActivity(tx, userId); // offre gratuite : une partie lancée = une activité
    } catch (e) {
      if (e instanceof QuotaExceeded) throw new LearningError(402, quotaMessage(e, lang));
      throw e;
    }
    return tx.gameSession.create({ data: { studentId: userId, gameId: g.g.id, seed: String(seed), state: state as unknown as Prisma.InputJsonValue } });
  });
  return view(g, row, reason);
}

export async function gameSession(userId: string, sessionId: string): Promise<GameView> {
  // lecture sous RLS : la partie d'un autre élève est invisible…
  const row = await asUser(userId, (tx) => tx.gameSession.findFirst({ where: { id: sessionId }, include: { game: { select: { code: true } } } }));
  if (!row) throw new LearningError(404, "Partie introuvable.");
  // …sauf pour un parent ou un enseignant habilité, qui ne peut pas la jouer
  if (row.studentId !== userId) throw new LearningError(403, "Cette partie n'est pas la tienne.");
  const g = await loadGame(userId, row.game.code);
  return view(g, row, "");
}

export type RoundOutcome =
  | { unreadable: string }
  | { verdict: Verdict; solution: string[]; review: Review; damage: number; lifeLost: boolean; view: GameView; rewards: RewardSummary };

export async function submitRound(userId: string, sessionId: string, roundIndex: number, answer: unknown, hintsUsed: number): Promise<RoundOutcome> {
  const before = await asUser(userId, (tx) => tx.gameSession.findFirst({ where: { id: sessionId }, include: { game: { select: { code: true } } } }));
  if (!before) throw new LearningError(404, "Partie introuvable.");
  if (before.studentId !== userId) throw new LearningError(403, "Cette partie n'est pas la tienne.");
  if (before.status !== "IN_PROGRESS") throw new LearningError(409, "Cette partie est terminée.");
  const g = await loadGame(userId, before.game.code);
  const st0 = (before.state as Stored).game;
  if (roundIndex !== st0.results.length) throw new LearningError(409, "Cette manche a déjà été jouée.");
  const r = currentRound(g.rules, st0);
  if (!r) throw new LearningError(409, "Cette partie est terminée.");
  const inst = generate(r.generator, r.seed, r.difficulty);
  const lang = langOf(g.rules);
  const result = grade(inst.spec, answer, lang);
  if (result.status === "unreadable") return { unreadable: result.message };

  const hints = Math.max(0, Math.min(hintsOf({ ...inst, lang }).length, Math.floor(Number(hintsUsed) || 0)));
  const exercise = await asUser(userId, (tx) => tx.exercise.findFirst({
    where: { chapterId: g.g.chapterId, generator: r.generator, difficulty: r.difficulty, status: "PUBLISHED" },
    orderBy: [{ lessonId: { sort: "asc", nulls: "first" } }, { createdAt: "asc" }],
  }));
  if (!exercise) throw new LearningError(404, "Exercice de jeu indisponible : l'équipe doit le publier.");
  const [adaptive, rewardRules] = await Promise.all([loadRules(), loadRewardRules()]);
  const now = new Date();

  const out = await system("manche de jeu corrigée par le serveur").$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ state: Stored; status: string }[]>`SELECT state, status FROM game_sessions WHERE id = ${sessionId}::uuid AND student_id = ${userId}::uuid FOR UPDATE`;
    const cur = locked[0];
    if (!cur || cur.status !== "IN_PROGRESS" || cur.state.game.results.length !== roundIndex) throw new LearningError(409, "Cette manche a déjà été jouée.");
    await lockStudent(tx, userId);
    let attemptId: string;
    try {
      attemptId = (await tx.exerciseAttempt.create({
        select: { id: true },
        data: {
          studentId: userId, exerciseId: exercise.id, exerciseVersion: exercise.version, context: g.rules.boss ? "BOSS" : "GAME", contextId: sessionId,
          params: { seed: r.seed, difficulty: r.difficulty, round: roundIndex, generator: r.generator }, answer: answer as Prisma.InputJsonValue,
          isCorrect: result.correct, score: result.score, errorType: result.errorType, durationMs: 0, hintsUsed: hints,
          clientAttemptId: stableUuid(`game:${sessionId}:${roundIndex}`),
        },
      })).id;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new LearningError(409, "Cette manche a déjà été jouée.");
      throw e;
    }
    await recordMastery(tx, userId, exercise.skillId, result, hints, adaptive, now, lang);
    const step = applyRound(g.rules, cur.state.game, { score: result.score, correct: result.correct, errorType: result.errorType });
    const finished = step.state.status !== "IN_PROGRESS";
    const stored: Stored = { game: step.state };
    const updated = await tx.gameSession.update({
      where: { id: sessionId },
      data: {
        state: stored as unknown as Prisma.InputJsonValue,
        status: step.state.status,
        score: step.state.results.filter((x) => !x.lifeLost).length,
        accuracy: gameAccuracy(step.state),
        endedAt: finished ? now : null,
      },
    });
    let earned: { level: Difficulty; stars: number } | null = null;
    if (step.state.status === "WON") {
      const past = await tx.$queryRaw<{ lvl: number }[]>`
        SELECT DISTINCT COALESCE((state->'game'->>'baseDifficulty')::int, 1) AS lvl FROM game_sessions
        WHERE student_id = ${userId}::uuid AND game_id = ${g.g.id}::uuid AND status = 'WON' AND id <> ${sessionId}::uuid`;
      const before = starsOf(g.rules, past.map((p) => p.lvl)), after = starsOf(g.rules, [...past.map((p) => p.lvl), step.state.baseDifficulty]);
      if (after > before) earned = { level: after as Difficulty, stars: after - before };
    }
    const rewards = await award(tx, userId, [
      { kind: "answer", attemptId, skillId: exercise.skillId, difficulty: r.difficulty, score: result.score, correct: result.correct, hintsUsed: hints },
      ...(finished ? [{
        kind: "game_finished" as const, sessionId, gameCode: g.g.code, gameName: g.g.name, won: step.state.status === "WON", gameId: g.g.id,
        flawless: step.state.results.every((x) => !x.lifeLost), earned,
        boss: g.g.bossBattle ? { rewardXp: g.g.bossBattle.rewardXp, rewardBadgeId: g.g.bossBattle.rewardBadgeId } : null,
      }] : []),
    ], rewardRules, now, lang);
    return { step, updated, rewards };
  });
  return {
    verdict: result, solution: inst.solution, review: reviewOf(inst.spec, inst.solution, r.generator, lang, roundIndex + r.seed), damage: out.step.result.damage, lifeLost: out.step.result.lifeLost,
    view: view(g, out.updated, ""), rewards: out.rewards,
  };
}

export async function abandonGame(userId: string, sessionId: string): Promise<void> {
  const row = await asUser(userId, (tx) => tx.gameSession.findFirst({ where: { id: sessionId }, select: { studentId: true, status: true } }));
  if (!row) throw new LearningError(404, "Partie introuvable.");
  if (row.studentId !== userId) throw new LearningError(403, "Cette partie n'est pas la tienne.");
  if (row.status !== "IN_PROGRESS") return;
  await system("abandon d'une partie par son joueur").gameSession.updateMany({ where: { id: sessionId, studentId: userId, status: "IN_PROGRESS" }, data: { status: "ABANDONED", endedAt: new Date() } });
}
