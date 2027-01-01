/** La carte de l'archipel : vingt-quatre îles en six colonnes et quatre rangs, reliées par des ponts de corde. */
export const COLS = 6, RANGS = 4, ILES = COLS * RANGS;
/** L'île de chaque cité. On ne la perd jamais. */
export const CAPITALES = [0, 3, 5, 18, 20, 23] as const;
const near = (w: number, h: number): number[][] => Array.from({ length: w * h }, (_, i) => { const x = i % w, y = Math.floor(i / w); return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a! >= 0 && b! >= 0 && a! < w && b! < h).map(([a, b]) => b! * w + a!); });
const memo = new Map<string, number[][]>();
export const voisines = (w: number, h: number): number[][] => { const k = `${w}x${h}`; if (!memo.has(k)) memo.set(k, near(w, h)); return memo.get(k)!; };
/** Fenêtre de quatre colonnes sur la carte du monde, pour une partie : place `i` de la partie → île du monde. */
export const ilesDe = (x0: number): number[] => Array.from({ length: 16 }, (_, i) => Math.floor(i / 4) * COLS + x0 + (i % 4));
