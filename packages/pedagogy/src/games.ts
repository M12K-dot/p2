/**
 * Règles des mini-jeux et de la Boss Battle, en données.
 *
 * Le serveur est l'arbitre : il tire chaque manche, la corrige avec le même
 * correcteur que les leçons et fait avancer l'état avec `applyRound`. Le client
 * (Phaser) ne fait qu'afficher cet état. Aucune règle ne dépend du temps de
 * réponse : on gagne en répondant juste, pas en répondant vite.
 */
import { z } from "zod";
import { isGeneratorKey, type Difficulty, type GeneratorKey } from "./generators";

const RoundSpec = z.object({
  generator: z.string().refine(isGeneratorKey, "générateur inconnu"),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  /** Niveau le plus haut pour cette classe, quand le niveau 3 sort du programme. */
  max: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  /** Nom de la manche affiché au joueur (« Porte 2 : le discriminant »). */
  label: z.string().min(1).max(80),
});

export const GameRules = z.object({
  version: z.literal(1),
  mechanic: z.enum(["TIMED_CHOICE", "MATCH_PAIRS", "COMPLETE_FORMULA", "DOOR_SEQUENCE", "FIX_THE_ERROR", "MULTI_STEP_QUEST", "SPEED_PRECISION", "BOSS_BATTLE"]),
  rounds: z.array(RoundSpec).min(1).max(12),
  lives: z.number().int().min(1).max(5),
  /** Score minimal d'une manche pour la compter réussie (sinon une vie est perdue). */
  passScore: z.number().min(0.1).max(1),
  /** Taux de réussite exigé à la fin pour gagner (jeux hors boss). */
  winAccuracy: z.number().min(0).max(1),
  /** Quête : toutes les manches partagent la même histoire, donc le même tirage. */
  thread: z.literal(true).optional(),
  boss: z.object({
    maxHp: z.number().int().min(10).max(1000),
    /** Dégâts de base par manche (cyclés), multipliés par le score de la manche. */
    damage: z.array(z.number().int().min(1).max(500)).min(1),
    /** Manches supplémentaires (cyclées) si le boss tient encore après les manches de base. */
    extraRounds: z.array(RoundSpec).min(1).max(12),
    maxRounds: z.number().int().min(1).max(20),
  }).optional(),
}).superRefine((r, ctx) => {
  if (r.mechanic === "BOSS_BATTLE" && !r.boss) ctx.addIssue({ code: "custom", message: "une Boss Battle doit définir boss" });
  if (r.mechanic !== "BOSS_BATTLE" && r.boss) ctx.addIssue({ code: "custom", message: "boss réservé à BOSS_BATTLE" });
  if (r.boss && r.boss.maxRounds < r.rounds.length) ctx.addIssue({ code: "custom", message: "maxRounds trop petit" });
});
export type GameRules = z.infer<typeof GameRules>;

export type RoundResult = { generator: GeneratorKey; difficulty: Difficulty; score: number; correct: boolean; errorType: string | null; damage: number; lifeLost: boolean };
export type GameState = {
  v: 1;
  seed: number;
  baseDifficulty: Difficulty;
  lives: number;
  hp: number | null;
  results: RoundResult[];
  status: "IN_PROGRESS" | "WON" | "LOST";
};

export function initialState(rules: GameRules, seed: number, baseDifficulty: Difficulty): GameState {
  return { v: 1, seed, baseDifficulty, lives: rules.lives, hp: rules.boss ? rules.boss.maxHp : null, results: [], status: "IN_PROGRESS" };
}

/** Graine dérivée par manche : stable, différente d'une manche à l'autre. */
export function roundSeed(seed: number, index: number): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (index + 1), 2654435761) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return (h % (2 ** 31 - 1)) + 1;
}

export function totalRounds(rules: GameRules): number {
  return rules.boss ? rules.boss.maxRounds : rules.rounds.length;
}

/** La manche n° index (0-based) : générateur, difficulté, graine et intitulé. */
export function roundAt(rules: GameRules, state: GameState, index: number): { generator: GeneratorKey; difficulty: Difficulty; seed: number; label: string; extra: boolean } | null {
  if (index < 0 || index >= totalRounds(rules)) return null;
  const extra = index >= rules.rounds.length;
  const spec = extra ? rules.boss!.extraRounds[(index - rules.rounds.length) % rules.boss!.extraRounds.length]! : rules.rounds[index]!;
  return { generator: spec.generator as GeneratorKey, difficulty: spec.difficulty ?? (Math.min(state.baseDifficulty, spec.max ?? 3) as Difficulty), seed: roundSeed(state.seed, rules.thread ? 0 : index), label: spec.label, extra };
}

export const currentRound = (rules: GameRules, state: GameState) => state.status === "IN_PROGRESS" ? roundAt(rules, state, state.results.length) : null;

export function gameAccuracy(state: GameState): number {
  if (state.results.length === 0) return 0;
  return Math.round((state.results.reduce((s, r) => s + r.score, 0) / state.results.length) * 10000) / 10000;
}

/** Applique la correction d'une manche. Pure : renvoie un nouvel état. */
export function applyRound(rules: GameRules, state: GameState, verdict: { score: number; correct: boolean; errorType: string | null }): { state: GameState; result: RoundResult } {
  const round = currentRound(rules, state);
  if (!round) throw new Error("partie terminée");
  const score = Math.max(0, Math.min(1, verdict.score));
  const lifeLost = score < rules.passScore;
  let damage = 0;
  let hp = state.hp;
  if (rules.boss && hp !== null) {
    const base = rules.boss.damage[state.results.length % rules.boss.damage.length]!;
    damage = lifeLost ? 0 : Math.round(base * score);
    hp = Math.max(0, hp - damage);
  }
  const result: RoundResult = { generator: round.generator, difficulty: round.difficulty, score, correct: verdict.correct, errorType: verdict.errorType, damage, lifeLost };
  const results = [...state.results, result];
  const lives = state.lives - (lifeLost ? 1 : 0);
  let status: GameState["status"] = "IN_PROGRESS";
  if (rules.boss) {
    if (hp === 0) status = "WON";
    else if (lives <= 0 || results.length >= rules.boss.maxRounds) status = "LOST";
  } else if (lives <= 0) status = "LOST";
  else if (results.length >= rules.rounds.length) {
    const acc = results.reduce((s, r) => s + r.score, 0) / results.length;
    status = acc >= rules.winAccuracy ? "WON" : "LOST";
  }
  return { state: { ...state, results, lives, hp, status }, result };
}

/** Nombre de niveaux (donc d'étoiles) d'un jeu : 1 quand toutes ses manches ont une difficulté imposée. */
export function maxLevel(rules: GameRules): Difficulty {
  return Math.max(1, ...[...rules.rounds, ...(rules.boss?.extraRounds ?? [])].map((r) => (r.difficulty ? 1 : (r.max ?? 3)))) as Difficulty;
}
/**
 * Étoiles d'un jeu : le plus haut niveau gagné. Refaire un niveau facile n'en
 * rapporte pas, et le temps de réponse ne compte pas.
 */
export const starsOf = (rules: GameRules, wonLevels: readonly number[]): 0 | Difficulty =>
  Math.min(maxLevel(rules), Math.max(0, ...wonLevels)) as 0 | Difficulty;
/** Plus haut niveau ouvert : un de plus que le dernier gagné, ou celui que la maîtrise justifie déjà. */
export const openLevel = (rules: GameRules, stars: number, adaptive: Difficulty): Difficulty =>
  Math.min(maxLevel(rules), Math.max(stars + 1, adaptive)) as Difficulty;

/** Bilan pédagogique d'une partie : quelles erreurs revenir travailler. */
export function debrief(state: GameState): { rounds: number; succeeded: number; accuracy: number; errors: Record<string, number> } {
  const errors: Record<string, number> = {};
  for (const r of state.results) if (r.errorType) errors[r.errorType] = (errors[r.errorType] ?? 0) + 1;
  return { rounds: state.results.length, succeeded: state.results.filter(r => !r.lifeLost).length, accuracy: gameAccuracy(state), errors };
}
