/** Avancée d'un élève dans un univers : le mérite d'une partie, les grades. Pur, sans base. */
export type Played = { /** Manches jouées par l'élève lui-même, et manches de la partie. */ answered: number; correct: number; turns: number; won: boolean; stars: number; /** Partie jouée avec d'autres élèves. */ together: boolean };

/** Le mérite compte l'effort autant que la victoire : répondre, répondre juste, gagner, jouer ensemble. */
export function merit(p: Played): number {
  if (!p.answered) return 0;
  return 4 * p.answered + 4 * p.correct + (p.won ? 20 : 0) + 6 * p.stars + (p.together ? 10 : 0);
}
/** XP de fin de partie, au prorata des manches que l'élève a jouées lui-même. */
export function matchXp(r: { base: number; win: number; star: number }, p: Played): number {
  if (!p.answered || !p.turns) return 0;
  return Math.round((r.base + (p.won ? r.win : 0) + r.star * p.stars) * Math.min(1, p.answered / p.turns));
}

/** Grades de La Classe Furtive. Les noms sont dans l'interface, dans le même ordre. */
export const FURTIF_RANKS = [0, 120, 350, 800, 1600, 3000, 5000] as const;
export function rankOf(points: number): { rank: number; from: number; to: number | null } {
  let rank = 0; FURTIF_RANKS.forEach((p, i) => { if (points >= p) rank = i; });
  return { rank, from: FURTIF_RANKS[rank]!, to: FURTIF_RANKS[rank + 1] ?? null };
}
