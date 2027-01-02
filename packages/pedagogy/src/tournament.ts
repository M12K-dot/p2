/**
 * Règles du Tournoi Suprême : une arène par classe, des assauts, un dernier debout.
 *
 * À chaque assaut, tous les combattants encore debout répondent au même nombre de
 * questions, de même difficulté. Les moins puissants tombent de l'arène, jusqu'au
 * dernier. La puissance vient de la justesse et de l'enchaînement des bonnes
 * réponses ; le temps de réponse n'y entre jamais (il n'y a qu'une heure limite).
 * Tout est calculé sur le serveur ; ce fichier est pur, donc testable.
 */
import { Rng, type Difficulty } from "./rng";

export const ARENA = {
  /** Places de l'arène : les bots remplissent celles que les élèves laissent. */
  size: 16,
  rounds: 4,
  /** Questions par assaut. */
  questions: { QUICK: 3, WEEKLY: 5 },
  /** Difficulté de chaque assaut ; l'attaque ultime monte d'un cran. */
  difficulty: [1, 1, 2, 2] as readonly Difficulty[],
  /** Attente d'autres élèves avant un combat immédiat, puis durée maximale d'un assaut (secondes). */
  lobbySeconds: 30,
  quickRoundSeconds: 360,
  dayMinutes: 1440,
  /** Inscriptions au grand tournoi du lundi au mercredi ; un assaut par jour, du jeudi au dimanche. */
  weeklyStartDay: 3,
  hit: 100,
  comboStep: 0.2,
  comboCap: 5,
  hintPenalty: 0.25,
  hintFloor: 0.25,
  xp: { QUICK: { champion: 80, finalist: 40, perRound: 10 }, WEEKLY: { champion: 400, finalist: 200, perRound: 40 } },
} as const;

export type TournamentKind = "QUICK" | "WEEKLY";
export type BotLevel = "MOYEN" | "FORT" | "TRES_FORT";

// ───────── puissance ─────────

export type Strike = { score: number; hints: number; ultimate: boolean };
export type Blow = { power: number; combo: number };

/** Une réponse → la puissance gagnée et l'enchaînement après elle. Une réponse juste sans faute allonge l'enchaînement, le reste le coupe. */
export function strike(combo: number, s: Strike): Blow {
  const score = Math.max(0, Math.min(1, s.score));
  const next = score >= 1 ? combo + 1 : 0;
  const hint = Math.max(ARENA.hintFloor, 1 - ARENA.hintPenalty * Math.max(0, s.hints));
  const power = Math.round(ARENA.hit * score * hint * (1 + ARENA.comboStep * Math.min(combo, ARENA.comboCap)) * (s.ultimate ? 2 : 1));
  return { power, combo: next };
}

/** Palier d'aura (0 à 3), d'après les bonnes réponses enchaînées depuis le début du tournoi. */
export const auraOf = (combo: number): 0 | 1 | 2 | 3 => (combo >= 9 ? 3 : combo >= 5 ? 2 : combo >= 2 ? 1 : 0);

// ───────── éliminations ─────────

/** Combattants encore debout après l'assaut `round` (1 à rounds) d'un tournoi commencé à `n`. */
export function survivorsAfter(n: number, round: number, rounds: number = ARENA.rounds): number {
  if (round >= rounds) return 1;
  return Math.max(2, Math.min(n, Math.round(n ** ((rounds - round) / rounds))));
}

export type Contender = { id: string; bot: boolean; /** Assaut terminé. Un élève absent tombe, même s'il reste de la place. */ played: boolean; power: number; /** Puissance des assauts précédents : départage. */ before: number };
const compare = (a: Contender, b: Contender) => Number(b.played) - Number(a.played) || b.power - a.power || b.before - a.before || Number(a.bot) - Number(b.bot);

/**
 * Qui reste, qui tombe. À égalité parfaite sur la dernière place, tous les ex aequo
 * restent (un bot s'efface toujours devant un élève) ; en finale, deux élèves
 * à égalité parfaite sont champions ensemble.
 */
export function cut(list: readonly Contender[], keep: number): { stay: Contender[]; fall: Contender[] } {
  const sorted = [...list].sort((a, b) => compare(a, b) || a.id.localeCompare(b.id));
  const present = sorted.filter((c) => c.played), absent = sorted.filter((c) => !c.played);
  let n = Math.min(keep, present.length);
  while (n > 0 && n < present.length && !present[n]!.bot && compare(present[n - 1]!, present[n]!) === 0) n++;
  return { stay: present.slice(0, n), fall: [...present.slice(n), ...absent] };
}

// ───────── bots ─────────

export type Bot = { level: BotLevel; /** Part de bonnes réponses à la difficulté 1. */ skill: number };
const SKILL: Record<BotLevel, readonly [number, number]> = { MOYEN: [0.45, 0.62], FORT: [0.66, 0.8], TRES_FORT: [0.84, 0.94] };
const DARES: Record<BotLevel, number> = { MOYEN: 0.25, FORT: 0.45, TRES_FORT: 0.65 };

/** `count` bots de niveaux tirés au hasard, avec toujours au moins un moyen, un fort et un très fort dès qu'il y a trois places. */
export function drawBots(seed: number, count: number): Bot[] {
  const r = new Rng(seed), levels: BotLevel[] = [];
  if (count >= 3) levels.push("MOYEN", "FORT", "TRES_FORT");
  while (levels.length < count) { const x = r.next(); levels.push(x < 0.5 ? "MOYEN" : x < 0.84 ? "FORT" : "TRES_FORT"); }
  return r.shuffle(levels).map((level) => { const [a, b] = SKILL[level]; return { level, skill: Math.round((a + (b - a) * r.next()) * 1000) / 1000 }; });
}

/** L'assaut d'un bot : mêmes règles de puissance que l'élève, réponses tirées selon son niveau. */
export function botAssault(bot: Bot, seed: number, o: { questions: number; difficulty: Difficulty; combo: number }): Blow {
  const r = new Rng(seed);
  let combo = o.combo, power = 0;
  for (let i = 0; i < o.questions; i++) {
    const ultimate = i === o.questions - 1 && r.next() < DARES[bot.level];
    const p = bot.skill - 0.04 * (o.difficulty - 1) - (ultimate ? 0.12 : 0);
    const b = strike(combo, { score: r.next() < p ? 1 : 0, hints: 0, ultimate });
    power += b.power; combo = b.combo;
  }
  return { power, combo };
}

/** Graine dérivée, stable, pour un combattant et un assaut. */
export function arenaSeed(seed: number, ...parts: (string | number)[]): number {
  let h = seed >>> 0 || 1;
  for (const ch of parts.join("/")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) % (2 ** 31 - 2) + 1;
}

/** XP de fin de tournoi, selon la place et le nombre d'assauts passés. */
export function tournamentXp(kind: TournamentKind, rank: number, survived: number): number {
  const x = ARENA.xp[kind];
  return (rank === 1 ? x.champion : rank === 2 ? x.finalist : 0) + x.perRound * survived;
}
