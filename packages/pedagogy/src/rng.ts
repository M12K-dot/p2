/** Hasard reproductible et types partagés par tous les générateurs. */
export type Difficulty = 1 | 2 | 3;
export type InputKind = "roots" | "number" | "coefficients" | "choice" | "expression" | "text" | "order" | "point" | "curve" | "interval" | "angles" | "bars" | "shape" | "spots" | "signs" | "region" | "area" | "tree" | "witness" | "labo";

export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0 || 0x9e3779b9; }
  /** mulberry32 */
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, max: number): number { return min + Math.floor(this.next() * (max - min + 1)); }
  /** Entier non nul. */
  nz(min: number, max: number): number { let v = 0; while (v === 0) v = this.int(min, max); return v; }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.next() * xs.length)]!; }
  shuffle<T>(xs: readonly T[]): T[] {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
    return a;
  }
}
