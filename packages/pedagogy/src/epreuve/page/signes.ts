/**
 * Reconnaît un signe isolé (lettre droite ou penchée, chiffre, π, Δ, √, ∞, ≠…)
 * à sa forme. Petit classeur appris une fois sur des polices libres, livré avec
 * P2 : il tourne sur l'appareil, sans service extérieur.
 */
import { type Tache, haut, larg } from "./image";

export type Modele = { classes: string[]; cote: number; cache: number; f1: number; f2: number; c1: string; c2: string; p1: string; p2: string; ec1: number; ec2: number; ep1: number; ep2: number; d1: number[]; d2: number[]; b1: number[]; b2: number[]; mesures: Mesures; formes: Record<string, [number, number]> };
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

/** Filtre 3 × 3 suivi d'une réduction de moitié : `x` est rangée ligne, colonne, canal. */
function filtrer(x: Float32Array, n: number, e: number, s: number, w: Float32Array, b: Float32Array): Float32Array {
  const y = new Float32Array(n * n * s), M = n >> 1, o = new Float32Array(M * M * s);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let c = 0, k = (i * n + j) * e; c < e; c++, k++) {
    const v = x[k]!; if (!v) continue; // une case vide n'apporte rien
    for (let u = Math.max(0, 1 - i), U = Math.min(3, n - i + 1); u < U; u++) for (let t = Math.max(0, 1 - j), T = Math.min(3, n - j + 1); t < T; t++) {
      const p = ((i + u - 1) * n + j + t - 1) * s, q = (((2 - u) * 3 + (2 - t)) * e + c) * s; for (let f = 0; f < s; f++) y[p + f]! += v * w[q + f]!;
    }
  }
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) for (let f = 0; f < s; f++) { const p = (2 * i * n + 2 * j) * s + f, L = n * s; o[(i * M + j) * s + f] = Math.max(0, Math.max(y[p]!, y[p + s]!, y[p + L]!, y[p + L + s]!) + b[f]!); }
  return o;
}

export function signes(m: Modele): Signes {
  const { classes, cote: N, cache: H, f1, f2 } = m, poids = (s: string, e: number) => Float32Array.from(octets(s), (v) => v * e);
  const c1 = poids(m.c1, m.ec1), c2 = poids(m.c2, m.ec2), p1 = poids(m.p1, m.ep1), p2 = poids(m.p2, m.ep2), d1 = Float32Array.from(m.d1), d2 = Float32Array.from(m.d2), C = classes.length, vus = new WeakMap<Tache, Float32Array>();
  return {
    classes, mesures: m.mesures, formes: m.formes,
    lire(t) {
      const deja = vus.get(t); if (deja) return deja;
      const v = filtrer(filtrer(vignette(t, N), N, 1, f1, c1, d1), N >> 1, f1, f2, c2, d2), I = v.length, h = Float32Array.from(m.b1), z = Float32Array.from(m.b2);
      for (let i = 0; i <= I; i++) { const x = i < I ? v[i]! : Math.log(larg(t) / haut(t)); if (x) for (let j = 0, k = i * H; j < H; j++) h[j]! += x * p1[k + j]!; }
      for (let j = 0; j < H; j++) if (h[j]! > 0) { const x = h[j]!; for (let c = 0, k = j * C; c < C; c++) z[c]! += x * p2[k + c]!; }
      const s = Math.max(...z); let T = 0;
      for (let c = 0; c < C; c++) T += z[c] = Math.exp(z[c]! - s);
      for (let c = 0; c < C; c++) z[c]! /= T;
      vus.set(t, z); return z;
    },
  };
}
