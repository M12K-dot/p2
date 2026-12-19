import "server-only";
import { randomBytes } from "node:crypto";
import {
  GameRules, applyRound, currentRound, debrief, difficultyFor, gameAccuracy, generate, grade, initialState, totalRounds,
  ERRORS, GENERATORS, type Difficulty, type ErrorCode, type GameState, type Verdict,
} from "@p2/pedagogy";
import { Prisma } from "@p2/db";
import { asUser, system } from "../db";
import { consumeActivity, QuotaExceeded } from "@/server/billing/entitlements";
import { LearningError, chapterState, loadRules, recordMastery, viewOf, type ExerciseView } from "../learning/service";
import { stableUuid } from "../learning/token";
import { award, loadRewardRules, type RewardSummary } from "../gamification/service";

/**
 * Parties de jeu, arbitrées par le serveur.
 *
 * L'état de la partie vit en base (game_sessions.state). Le navigateur reçoit
 * l'énoncé de la manche courante, jamais la réponse ; il renvoie une réponse
 * pour un numéro de manche précis. Le serveur verrouille la partie, vérifie que
 * c'est bien la manche attendue (sinon 409), corrige avec le même correcteur
 * que les leçons, enregistre la tentative et fait avancer l'état.
 */

type GameConfig = { pitch: string; unlockAfter: string[]; scene: string };
const configOf = (c: unknown): GameConfig => {
  const o = (c ?? {}) as Partial<GameConfig>;
  return { pitch: String(o.pitch ?? ""), unlockAfter: Array.isArray(o.unlockAfter) ? o.unlockAfter.map(String) : [], scene: String(o.scene ?? "portes") };
};

export type GameCard = {
  code: string; name: string; pitch: string; mechanic: string; scene: string; boss: boolean;
  unlocked: boolean; lockReason: string | null; wins: number; plays: number; bestAccuracy: number | null; inProgress: boolean;
};

export async function gamesForChapter(userId: string, chapterSlug: string): Promise<{ chapterTitle: string; games: GameCard[] }> {
  const st = await chapterState(userId, chapterSlug);
  const games = await asUser(userId, (tx) => tx.game.findMany({ where: { chapterId: st.chapter.id, status: "PUBLISHED" }, orderBy: { createdAt: "asc" }, include: { bossBattle: { select: { id: true } } } }));
  const sessions = await asUser(userId, (tx) => tx.gameSession.findMany({ where: { studentId: userId, gameId: { in: games.map((g) => g.id) } }, select: { gameId: true, status: true, accuracy: true } }));
  const done = new Map(st.lessons.map((l) => [l.slug, l]));
  const cards = games.map((g) => {
    const cfg = configOf(g.config);
    const missing = cfg.unlockAfter.filter((s) => done.get(s)?.status !== "COMPLETED");
    const mine = sessions.filter((s) => s.gameId === g.id);
    const finished = mine.filter((s) => s.status === "WON" || s.status === "LOST");
    return {
      code: g.code, name: g.name, pitch: cfg.pitch, mechanic: g.mechanic, scene: cfg.scene, boss: !!g.bossBattle,
      unlocked: missing.length === 0,
      lockReason: missing.length ? `Termine d'abord : ${missing.map((s) => `« ${done.get(s)?.title ?? s} »`).join(", ")}.` : null,
      wins: mine.filter((s) => s.status === "WON").length,
      plays: finished.length,
      bestAccuracy: finished.length ? Math.max(...finished.map((s) => Number(s.accuracy ?? 0))) : null,
      inProgress: mine.some((s) => s.status === "IN_PROGRESS"),
    };
  });
  // le boss en dernier
  cards.sort((a, b) => Number(a.boss) - Number(b.boss));
  return { chapterTitle: st.chapter.title, games: cards };
}

type Stored = { game: GameState };

export type RoundView = ExerciseView & { index: number; label: string; extra: boolean };
export type GameView = {
  sessionId: string;
  game: { code: string; name: string; pitch: string; mechanic: string; scene: string; chapterSlug: string };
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
  const g = await asUser(userId, (tx) => tx.game.findFirst({ where: { code, status: "PUBLISHED" }, include: { chapter: { select: { slug: true } }, bossBattle: true } }));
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
  return { ...viewOf("", { ...inst, input: inst.input }), index: state.results.length, label: r.label, extra: r.extra };
}

function withLabels(d: ReturnType<typeof debrief>) {
  const errorList = Object.entries(d.errors)
    .map(([code, count]) => ({ label: code in ERRORS ? ERRORS[code as ErrorCode].label : code, count }))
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
    game: { code: g.g.code, name: g.g.name, pitch: g.cfg.pitch, mechanic: g.g.mechanic, scene: g.cfg.scene, chapterSlug: g.g.chapter.slug },
    status, lives: st.lives, maxLives: g.rules.lives,
    boss: g.rules.boss && g.g.bossBattle ? { name: g.g.bossBattle.name, hp: st.hp ?? 0, maxHp: g.rules.boss.maxHp, phase: bossPhase(g.g.bossBattle.phases, st.hp ?? 0) } : null,
    roundIndex: st.results.length, totalRounds: g.rules.boss ? g.rules.rounds.length : totalRounds(g.rules),
    results: st.results.map((r, i) => ({ label: labels[i]!, score: r.score, correct: r.correct, damage: r.damage, lifeLost: r.lifeLost })),
    round: status === "IN_PROGRESS" ? roundView(g.rules, st) : null,
    baseDifficulty: st.baseDifficulty,
    difficultyReason: reason,
    debrief: status === "IN_PROGRESS" ? null : withLabels(debrief(st)),
  };
}

/** Niveau de départ : celui de la compétence la plus fragile parmi celles que le jeu fait travailler. */
async function startDifficulty(userId: string, chapterSlug: string, rules: GameRules): Promise<{ d: Difficulty; reason: string }> {
  const st = await chapterState(userId, chapterSlug);
  const codes = new Set<string>([...rules.rounds, ...(rules.boss?.extraRounds ?? [])].map((r) => GENERATORS[r.generator as keyof typeof GENERATORS].skill));
  let best: { d: Difficulty; reason: string; name: string } | null = null;
  for (const s of st.skills.filter((s) => codes.has(s.code))) {
    const x = difficultyFor(s.state, st.rules);
    if (!best || x.difficulty < best.d) best = { d: x.difficulty, reason: x.reason, name: s.name };
  }
  return best ? { d: best.d, reason: `Niveau ${best.d} : réglé sur ta compétence la plus fragile ici (« ${best.name} »).` } : { d: 1, reason: "Niveau 1 pour commencer." };
}

export async function startGame(userId: string, code: string): Promise<GameView> {
  const g = await loadGame(userId, code);
  const cards = await gamesForChapter(userId, g.g.chapter.slug);
  const card = cards.games.find((c) => c.code === code);
  if (!card) throw new LearningError(404, "Jeu introuvable.");
  if (!card.unlocked) throw new LearningError(403, card.lockReason ?? "Jeu verrouillé.");

  const existing = await asUser(userId, (tx) => tx.gameSession.findFirst({ where: { studentId: userId, gameId: g.g.id, status: "IN_PROGRESS" }, orderBy: { startedAt: "desc" } }));
  if (existing) return view(g, existing, "Partie reprise là où tu l'avais laissée.");

  const { d, reason } = await startDifficulty(userId, g.g.chapter.slug, g.rules);
  const seed = (randomBytes(4).readUInt32BE(0) % (2 ** 31 - 1)) + 1;
  const state: Stored = { game: initialState(g.rules, seed, d) };
  const row = await system("ouverture d'une partie pour l'élève connecté (jeu déverrouillé vérifié)").$transaction(async (tx) => {
    try {
      await consumeActivity(tx, userId); // offre gratuite : une partie lancée = une activité
    } catch (e) {
      if (e instanceof QuotaExceeded) throw new LearningError(402, e.message);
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
  | { verdict: Verdict; solution: string[]; damage: number; lifeLost: boolean; view: GameView; rewards: RewardSummary };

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
  const result = grade(inst.spec, answer);
  if (result.status === "unreadable") return { unreadable: result.message };

  const hints = Math.max(0, Math.min(inst.hints.length, Math.floor(Number(hintsUsed) || 0)));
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
    await recordMastery(tx, userId, exercise.skillId, result, hints, adaptive, now);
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
    const rewards = await award(tx, userId, [
      { kind: "answer", attemptId, skillId: exercise.skillId, difficulty: r.difficulty, score: result.score, correct: result.correct, hintsUsed: hints },
      ...(finished ? [{
        kind: "game_finished" as const, sessionId, gameCode: g.g.code, gameName: g.g.name, won: step.state.status === "WON",
        boss: g.g.bossBattle ? { rewardXp: g.g.bossBattle.rewardXp, rewardBadgeId: g.g.bossBattle.rewardBadgeId } : null,
      }] : []),
    ], rewardRules, now);
    return { step, updated, rewards };
  });
  return {
    verdict: result, solution: inst.solution, damage: out.step.result.damage, lifeLost: out.step.result.lifeLost,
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
