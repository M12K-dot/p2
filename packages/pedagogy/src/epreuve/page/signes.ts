/**
 * Reconnaît un signe isolé (lettre droite ou penchée, chiffre, π, Δ, √, ∞, ≠…)
 * à sa forme. Petit classeur appris une fois sur des polices libres, livré avec
 * P2 : il tourne sur l'appareil, sans service extérieur.
 */
import { type Tache, haut, larg } from "./image";

export type Modele = { classes: string[]; cote: number; cache: number; e1: number; e2: number; b1: number[]; b2: number[]; p1: string; p2: string; mesures: Mesures; formes: Record<string, [number, number]> };
/** Haut et bas de chaque signe par rapport à la ligne, en cadratins ; plusieurs dessins possibles selon la police. */
type Mesures = Record<string, [number, number][]>;
export type Signes = { classes: string[]; mesures: Mesures; /** Largeur sur hauteur, du plus étroit au plus large. */ formes: Record<string, [number, number]>; lire: (t: Tache) => Float32Array };

const octets = (s: string): Int8Array => { const b = atob(s), o = new Int8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };

/** Tache ramenée à une petite image carrée, proportions gardées. */
function vignette(t: Tache, N: number): Float32Array {
  const w = larg(t), h = haut(t), k = (N - 4) / Math.max(w, h), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), o = new Float32Array(N * N), ox = (N - W) >> 1, oy = (N - H) >> 1, sx = W / w, sy = H / h;
  // chaque trait d'encre verse sa part de surface dans les cases qu'il couvre
  for (let i = 0; i < t.t.length; i += 3) {
    const y = (t.t[i]! - t.y0) * sy, y2 = y + sy, a = (t.t[i + 1]! - t.x0) * sx, z = (t.t[i + 2]! - t.x0) * sx;
    for (let r = Math.floor(y); r < Math.min(H, Math.ceil(y2)); r++) {
      const dy = Math.min(r + 1, y2) - Math.max(r, y); if (dy <= 0) continue;
      for (let c = Math.floor(a); c < Math.min(W, Math.ceil(z)); c++) { const dx = Math.min(c + 1, z) - Math.max(c, a); if (dx > 0) o[(oy + r) * N + ox + c]! += dx * dy; }
    }
  }
  return o;
}

export function signes(m: Modele): Signes {
  const { classes, cote: N, cache: H, e1, e2, b1, b2 } = m, p1 = octets(m.p1), p2 = octets(m.p2), I = N * N + 1, C = classes.length, vus = new WeakMap<Tache, Float32Array>();
  return {
    classes, mesures: m.mesures, formes: m.formes,
    lire(t) {
      const deja = vus.get(t); if (deja) return deja;
      const v = vignette(t, N), x = new Float32Array(I), h = new Float32Array(H), z = new Float32Array(C); x.set(v); x[I - 1] = Math.log(larg(t) / haut(t));
      for (let j = 0; j < H; j++) h[j] = b1[j]!;
      for (let i = 0; i < I; i++) { const xi = x[i]! * e1; if (xi) for (let j = 0, k = i * H; j < H; j++) h[j]! += xi * p1[k + j]!; }
      let s = -Infinity;
      for (let c = 0; c < C; c++) z[c] = b2[c]!;
      for (let j = 0; j < H; j++) if (h[j]! > 0) { const hj = h[j]! * e2; for (let c = 0, k = j * C; c < C; c++) z[c]! += hj * p2[k + c]!; }
      for (let c = 0; c < C; c++) s = Math.max(s, z[c]!);
      let T = 0; for (let c = 0; c < C; c++) T += z[c] = Math.exp(z[c]! - s);
      for (let c = 0; c < C; c++) z[c]! /= T;
      vus.set(t, z); return z;
    },
  };
}
