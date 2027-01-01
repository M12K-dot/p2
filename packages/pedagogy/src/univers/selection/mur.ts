/** Le mur des cent cibles : sa taille et la portée des tirs. Sans dépendance, le navigateur s'en sert pour montrer un tir avant qu'il parte. */
export const SIDE = 10, WALL = SIDE * SIDE;
/** Rayon au carré de chaque tir, puis celui du canon enflammé. Un tir enflammé prend la taille du suivant. */
export const SHOTS = [2, 5, 10, 18] as const;
export type Shot = 0 | 1 | 2;
/** Les cibles que couvre un tir. Enflammé, il gagne un cran. */
export function reach(at: number, tir: Shot, hot: boolean): number[] {
  const x = at % SIDE, y = Math.floor(at / SIDE), r = SHOTS[tir + (hot ? 1 : 0)]!, out: number[] = [];
  for (let c = 0; c < WALL; c++) { const dx = Math.abs((c % SIDE) - x), dy = Math.abs(Math.floor(c / SIDE) - y); if (dx * dx + dy * dy <= r) out.push(c); }
  return out;
}
