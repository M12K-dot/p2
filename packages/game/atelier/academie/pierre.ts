/**
 * L'architecture propre à l'Académie : pierre noire taillée, or gravé, anneaux-sceaux, lampes de verre et de laiton ; et la nature
 * qui l'entoure, roche, feuillage, herbe. Le dessin fin (gravure, feuilles, strates) est fait par `src/academie-3d/surfaces.ts`.
 */
import * as THREE from "three";
import { ajoute, boule, bruit, plie, pose, rond, tore, tour, tuyau, type Maille, type Matiere, type V3 } from "../maille";
import { OR, ORMAT } from "./sceaux";

const H = Math.PI / 2, hex = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255))).toString(16).padStart(2, "0");
/** Nombre entre 0 et 1, toujours le même pour `i`. */
export const h1 = (i: number) => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
const code = (n: number) => n / 20;
/** Roche à strates. `mousse` 0 à 1 sur le dessus, `fin` : finesse des couches. */
export const roche = (c: string, mousse = 0, fin = 0.5): Matiere => ({ c, r: fin, m: mousse, e: code(4), p: "mat", u: 0 });
/** Feuillage. `fin` : petitesse des feuilles ; `bord` : à quel point le contour est déchiqueté. */
export const feuille = (c: string, fin = 0.3, bord = 0.8): Matiere => ({ c, r: fin, m: bord, e: code(5), p: "mat", u: 0 });
export const nuee = (c: string): Matiere => ({ c, r: 1, e: code(9), p: "mat", u: 0 }), ecorce = (c: string, mousse = 0.6): Matiere => ({ c, r: 0.9, m: mousse, e: code(12), p: "mat", u: 0 });
/** Pierre noire gravée : `n` motifs le long ; `clarte` : ton de la pierre. */
const gravee = (n: number, clarte = 0.26, k = 7): Matiere => { const t = hex(clarte); return { c: `#${t}${t}${hex(Math.min(31, Math.max(1, Math.round(n))) / 32)}`, r: 0, m: 0, e: code(k), p: "mat", u: 0 }; };
/** La même pierre, nue et polie. */
export const NUE: Matiere = { c: "#151e22", r: 0.32, p: "mat", u: 0 }, NUE2: Matiere = { c: "#26333a", r: 0.42, p: "mat", u: 0 };

/** Une face courbe ou droite : `f(s, t)` donne le point, `s` en travers, `t` le long. Elle regarde vers ds × dt. Ses coordonnées vont dans la matière. */
export function voile(m: Maille, f: (s: number, t: number) => V3, nu: number, nv: number, mat: Matiere, n?: V3) {
  const g = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (n) { const N = g.getAttribute("normal") as THREE.BufferAttribute; for (let i = 0; i < N.count; i++) N.setXYZ(i, ...n); }
  const k = m.mat.length; ajoute(m, g, mat); if ((mat.e ?? 0) < code(4) || mat.e === code(4) || mat.e === code(5) || mat.e === code(9) || mat.e === code(12)) return; let q = k; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, q += 4) { m.mat[q] = j / nv; m.mat[q + 1] = i / nu; }
}
const droite = (a: V3, u: V3, v: V3) => (s: number, t: number): V3 => [a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t];
/** Une frise gravée sur un rectangle : `u` en travers, `v` le long. */
export const frise = (m: Maille, a: V3, u: V3, v: V3, n?: number, clarte?: number, pas = 1.1) => { const L = Math.hypot(...v), w = Math.hypot(...u); voile(m, droite(a, u, v), 1, Math.max(1, Math.round(L / pas)), gravee(n ?? L / w, clarte)); };
/** Un grand sceau gravé dans une dalle carrée. */
export const sceau = (m: Maille, c: V3, r: number, ry = 0, rx = 0, clarte = 0.26, n = 4) => { const M = pose(c, [rx, ry, 0]), v = new THREE.Vector3(); voile(m, (s, t) => { v.set((s * 2 - 1) * r, (t * 2 - 1) * r, 0).applyMatrix4(M); return [v.x, v.y, v.z]; }, n, n, gravee(1, clarte, 8)); };
/** Un pylône : section carrée qui s'affine, quatre faces gravées, socle et coiffe. `p` : milieu du pied. `cotes` : lesquelles portent la gravure. */
export function pylone(m: Maille, p: V3, w: number, h: number, o: { haut?: number; ry?: number; n?: number; penche?: number; pointe?: number; clarte?: number; d?: number; arriere?: boolean } = {}) {
  const k = o.haut ?? 0.78, D = (o.d ?? 1) * w, M = pose(p, [0, o.ry ?? 0, o.penche ?? 0]), v = new THREE.Vector3(), P = (x: number, y: number, z: number): V3 => { v.set(x, y, z).applyMatrix4(M); return [v.x, v.y, v.z]; }, b = w * 0.16, n = o.n ?? Math.round((h - b) / (w * 0.9)), nv = Math.max(2, Math.round(h / 0.9));
  for (let q = 0; q < 4; q++) { if (q === 2 && !o.arriere) continue; const c = Math.cos(q * H), s = Math.sin(q * H), W = q % 2 ? D : w, E = q % 2 ? w : D; voile(m, (a, t) => { const e = 1 + (k - 1) * t, x = (a - 0.5) * W * e, z = E * 0.5 * e, y = b + (h - b) * t; return P(x * c + z * s, y, z * c - x * s); }, 1, nv, gravee(n, o.clarte)); }
  const bloc = (y: number, e: number, t: number, mat: Matiere) => ajoute(m, new THREE.BoxGeometry(w * e, t, D * (e * w - w + D) / D), mat, M.clone().multiply(pose([0, y, 0]))); bloc(b / 2, 1.28, b, NUE2); bloc(b + 0.012, 1.16, 0.03, OR); bloc(h + 0.03, k * 1.14, 0.06, OR); const pt = o.pointe ?? 0.5; if (pt) { ajoute(m, tour([[w * k * 0.72, 0], [0.01, w * pt]], 4, 0), NUE, M.clone().multiply(pose([0, h + 0.06, 0], [0, Math.PI / 4, 0], [1, 1, D / w]))); }
}
/** Un anneau de pierre gravé, debout, face à +z. De l'angle `a0` à `a1` : un cercle ou une arche. */
export function anneauGrave(m: Maille, c: V3, r0: number, r1: number, ep: number, o: { n?: number; a0?: number; a1?: number; ry?: number; rx?: number; seg?: number; clarte?: number; dos?: boolean; /** Hauteur écrasée : une voûte surbaissée. */ ky?: number } = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, M = pose(c, [o.rx ?? 0, o.ry ?? 0, 0]), v = new THREE.Vector3(), N = o.seg ?? Math.round(((a1 - a0) * r1) / 0.34), P = (r: number, t: number, z: number): V3 => { const a = a0 + (a1 - a0) * t; v.set(Math.cos(a) * r, Math.sin(a) * r * (o.ky ?? 1), z).applyMatrix4(M); return [v.x, v.y, v.z]; }, n = o.n ?? Math.min(31, Math.round(((a1 - a0) * (r0 + r1)) / 2 / (r1 - r0)));
  voile(m, (s, t) => P(r0 + (r1 - r0) * s, t, ep / 2), 1, N, gravee(n, o.clarte)); if (o.dos) voile(m, (s, t) => P(r1 + (r0 - r1) * s, t, -ep / 2), 1, N, gravee(n, o.clarte)); voile(m, (s, t) => P(r1, s, -ep / 2 + t * ep), N, 1, NUE2); voile(m, (s, t) => P(r0, 1 - s, -ep / 2 + t * ep), N, 1, NUE2);
  for (const r of [r0, r1]) ajoute(m, tuyau(Array.from({ length: N + 1 }, (_, i) => P(r, i / N, ep / 2)), 0.022, N, 4, false), OR);
}
/** Lampe de verre et de laiton, prise dans un petit anneau-sceau. `p` : le milieu du verre ; `fil` : longueur de la chaîne. */
export function lampe(m: Maille, p: V3, s = 1, c = "#ffae5a", fil = 0.5, _n = 12, e = 0.42) {
  const K = (y: number) => [p[0], p[1] + y * s, p[2]] as V3, V = (x: number): Matiere => ({ c, e: x, r: 0.5, p: "lueur", u: 0 }); ajoute(m, tour([[0.02 * s, -0.2 * s], [0.12 * s, -0.05 * s], [0.135 * s, 0.05 * s], [0.06 * s, 0.17 * s]], 6, 0), V(e), pose(p)); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, q = (r: number, y: number): V3 => [p[0] + Math.cos(a) * r * s, p[1] + y * s, p[2] - Math.sin(a) * r * s]; ajoute(m, tuyau([q(0.03, -0.21), q(0.127, -0.05), q(0.142, 0.05), q(0.06, 0.18)], 0.009 * s, 4, 3, false), ORMAT); }
  ajoute(m, tour([[0.085 * s, 0], [0.07 * s, 0.03 * s], [0.02 * s, 0.07 * s]], 6, 0), OR, pose(K(0.165))); ajoute(m, tour([[0, -0.07 * s], [0.03 * s, -0.02 * s], [0.03 * s, 0.01 * s]], 6, 0), OR, pose(K(-0.2))); ajoute(m, tore(0.235 * s, 0.014 * s, 22, 4), OR, pose(K(0))); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + H; ajoute(m, new THREE.BoxGeometry(0.05 * s, 0.03 * s, 0.035 * s), OR, pose([p[0] + Math.cos(a) * 0.25 * s, p[1] + Math.sin(a) * 0.25 * s, p[2]], [0, 0, a])); }
  if (fil) ajoute(m, tuyau([K(0.24), [p[0], p[1] + 0.24 * s + fil, p[2]]], 0.01, 1, 4, false), ORMAT);
}
/** Coupole de l'Académie : émail sombre à côtes d'or, corniche de pierre, et un anneau-sceau dressé au sommet. `c` côtés. */
export function coupole(m: Maille, p: V3, r: number, h: number, c = 4, mat: Matiere = { c: "#1d4a4a", r: 0.28, p: "email", u: 0.3 }, lacet = Math.PI / 4) {
  const n = Math.max(6, c), pr: [number, number][] = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [r * 0.9 * Math.pow(Math.cos(t * H), 0.72) + 0.02, h * (0.06 + 0.86 * Math.sin(t * H) + 0.08 * t ** 6)]; }); ajoute(m, tour(pr, n, 0), mat, pose(p, [0, lacet, 0]));
  ajoute(m, tour([[0, -0.08 * h], [r * 0.95, -0.08 * h], [r * 1.02, 0], [r * 0.96, 0.07 * h], [r * 0.86, 0.07 * h]], n, 0), NUE2, pose(p, [0, lacet, 0])); ajoute(m, tour([[r * 1.0, -0.012 * h], [r * 1.045, 0.01 * h], [r * 1.0, 0.03 * h]], n, 0), OR, pose(p, [0, lacet, 0]));
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + lacet; ajoute(m, tuyau(pr.map(([q, y]): V3 => [p[0] + Math.cos(a) * (q + 0.01), p[1] + y + 0.01, p[2] - Math.sin(a) * (q + 0.01)]), 0.028 * Math.min(1, r), 7, 4), ORMAT); }
  const s = Math.min(1.5, Math.max(0.5, r)) * 0.34, y = p[1] + h; ajoute(m, rond(0.05 * s, 0.5 * s, 6, 0), OR, pose([p[0], y + 0.15 * s, p[2]])); ajoute(m, tore(0.5 * s, 0.07 * s, 20, 5), OR, pose([p[0], y + 0.82 * s, p[2]])); ajoute(m, boule(0.16 * s, 8, 6), { c: "#ffe6b0", r: 0.3, e: 0.35, p: "lueur", u: 0 }, pose([p[0], y + 0.82 * s, p[2]]));
}
/** La même coupole vue de loin : sa forme, sa corniche, une pointe d'or. */
export function coupoleLoin(m: Maille, p: V3, r: number, h: number, mat: Matiere = { c: "#1d4a4a", r: 0.28, p: "email", u: 0 }, n = 8) { ajoute(m, tour(Array.from({ length: 6 }, (_, i): [number, number] => { const t = i / 5; return [r * 0.9 * Math.pow(Math.cos(t * H), 0.72) + 0.02, h * (0.04 + 0.86 * Math.sin(t * H) + 0.1 * t ** 6)]; }), n, 0), mat, pose(p)); ajoute(m, tour([[r * 0.9, -0.1 * h], [r, 0], [r * 0.88, 0.06 * h]], n, 0), NUE2, pose(p)); ajoute(m, tour([[0.05 * r, 0], [0, 0.42 * h]], 5, 0), OR, pose([p[0], p[1] + h * 0.96, p[2]])); }
/** Un vitrail rond : du verre qui laisse passer le jour, serti dans les branches du sceau. Il regarde vers +z tourné de `ry`. */
export function vitrail(m: Maille, c: V3, r: number, ry: number, verre: string, e = 0.42) {
  const M = pose(c, [0, ry, 0]), v = new THREE.Vector3(), P = (x: number, y: number, z: number): V3 => { v.set(x, y, z).applyMatrix4(M); return [v.x, v.y, v.z]; }; ajoute(m, rond(r, 0.02, 30, 0), { c: verre, e, r: 0.3, p: "lueur", u: 0 }, M.clone().multiply(pose([0, 0, 0], [H, 0, 0]))); anneauGrave(m, P(0, 0, 0.05), r * 0.98, r * 1.24, 0.22, { ry, n: 18, seg: 30 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + H, b = a + Math.PI / 5; ajoute(m, tuyau([P(Math.cos(a) * r, Math.sin(a) * r, 0.05), P(Math.cos(b) * r * 0.36, Math.sin(b) * r * 0.36, 0.05)], 0.022, 1, 4, false), ORMAT); ajoute(m, tuyau([P(Math.cos(a) * r, Math.sin(a) * r, 0.05), P(Math.cos(a - Math.PI / 5) * r * 0.36, Math.sin(a - Math.PI / 5) * r * 0.36, 0.05)], 0.022, 1, 4, false), ORMAT); } ajoute(m, new THREE.TorusGeometry(r * 0.66, 0.02, 4, 26), ORMAT, M.clone().multiply(pose([0, 0, 0.05])));
}
/** Vasque de feu sur un fût de pierre gravé. */
export function vasque(m: Maille, p: V3, s = 1, c = "#ffb35c") { pylone(m, p, 0.24 * s, 0.82 * s, { haut: 0.72, pointe: 0, n: 3, arriere: true }); ajoute(m, tour([[0.05 * s, 0.84 * s], [0.2 * s, 0.94 * s], [0.25 * s, 1.06 * s], [0.2 * s, 1.06 * s], [0.06 * s, 0.97 * s]], 12, 0.006), OR, pose(p)); ajoute(m, plie(boule(0.16 * s, 9, 7), (q) => { if (q.y > 0) { const k = 1 - q.y / (0.3 * s); q.y *= 1.9; q.x *= k; q.z *= k; } }, 1), { c, e: 0.7, r: 0.5, p: "lueur", u: 0 }, pose([p[0], p[1] + 1.06 * s, p[2]])); ajoute(m, tore(0.3 * s, 0.014 * s, 20, 4), ORMAT, pose([p[0], p[1] + 1.14 * s, p[2]])); }

// ───── la nature ─────
/** Une masse de feuilles : un volume bosselé, habillé de vraies feuilles par pixel. */
export const ramure = (m: Maille, c: V3, r: V3, g: number, mat: Matiere, n = 11) => ajoute(m, plie(boule(1, n, Math.round(n * 0.68)), (p) => { const k = 1 + bruit(p.x * 1.9 + g, p.y * 1.9, p.z * 1.9 + g) * 0.42; p.multiplyScalar(k); if (p.y < -0.3) p.y = -0.3 + (p.y + 0.3) * 0.35; }, 3.1), mat, pose(c, [0, g, 0], r));
/** Un bouquet de feuilles sur une carte tournée vers +z : il casse le contour lisse des ramures. */
export const bouquet = (m: Maille, [x, y, z]: V3, r: number, c: string, a = 0, n: V3 = [0, 0.5, 0.86]) => voile(m, (s, t) => { const u = (s - 0.5) * 2 * r, v = (t - 0.5) * 2 * r; return [x + Math.cos(a) * u, y + v, z - Math.sin(a) * u]; }, 1, 1, { c, r: 0, m: 0, e: code(13), p: "mat", u: 0 }, n);
/** Des bouquets tout autour d'une masse de feuilles, du côté qu'on voit. */
const pourtour = (m: Maille, c: V3, r: V3, g: number, n: number, k: [string, string]) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + g, q = 0.78 + 0.26 * h1(i + g * 3), d = i % 3 === 0 ? 0.55 : 1, x = Math.cos(a) * q * d, y = Math.sin(a) * q * d; bouquet(m, [c[0] + x * r[0], c[1] + y * r[1] + 0.04, c[2] + r[2] * (d < 1 ? 0.72 : 0.22)], r[0] * (0.42 + 0.14 * h1(i * 3 + g)), k[i % 2]!, (h1(i + g) - 0.5) * 0.7, [x * 0.5, 0.5 + y * 0.4, 0.7]); } };
/** Un arbre vrai : tronc qui s'évase, trois maîtresses branches, une cime en masses de feuilles. `n` : nombre de masses. */
export function arbre(m: Maille, [x, y, z]: V3, h: number, r: number, i: number, o: { a?: string; b?: string; tronc?: string; n?: number; fin?: number; seg?: number; /** Bouquets autour de chaque masse. */ cartes?: number } = {}) {
  const T = ecorce(o.tronc ?? "#8a6a4c"), n = o.n ?? 5, px = (h1(i) - 0.5) * 0.24 * h, pz = (h1(i + 1) - 0.5) * 0.2 * h, top: V3 = [x + px, y + h * 0.62, z + pz], s = o.seg ?? 6; ajoute(m, tuyau([[x, y - 0.06, z], [x + px * 0.3, y + h * 0.22, z + pz * 0.2], [x + px * 0.9, y + h * 0.45, z + pz * 0.8], top], (t) => h * (0.036 * (1 - t * 0.5) + 0.05 * (1 - t) ** 7), s + 1, s), T);
  const A = feuille(o.a ?? "#4c9440", o.fin), B = feuille(o.b ?? "#7cb548", o.fin); for (let k = 0; k < n; k++) { const q = (k / Math.max(1, n - 1)) * 6.283 + i * 1.7, c = k ? r * (0.62 + 0.2 * h1(i + k)) : 0, p: V3 = [top[0] + Math.cos(q) * c, y + h * (k ? 0.7 + 0.14 * h1(i * 3 + k) : 0.93), top[2] + Math.sin(q) * c]; if (k && k < 4 && n > 3) ajoute(m, tuyau([[x + px * 0.8, y + h * 0.42, z + pz * 0.7], [(x + px + p[0]) / 2, y + h * 0.6, (z + pz + p[2]) / 2], p], (t) => h * 0.018 * (1 - t * 0.5), 3, 4, false), T); const e = r * (k ? 0.56 + 0.14 * h1(i * 5 + k) : 0.72); ramure(m, p, [e, e * 0.72, e], i + k * 2.3, k % 2 ? B : A, n < 4 ? 9 : 10); if (o.cartes !== 0) pourtour(m, p, [e, e * 0.72, e], i + k, o.cartes ?? 8, k % 2 ? [o.b ?? "#7cb548", o.a ?? "#4c9440"] : [o.a ?? "#4c9440", o.b ?? "#7cb548"]); }
}
/** Une touffe d'herbe : une carte que le nuanceur découpe en brins. Elle regarde vers +z, à `a` près ; `couche` : penchée en arrière. */
export const touffe = (m: Maille, [x, y, z]: V3, w: number, h: number, c: string, a = 0, couche = 0.15, k = 6) => voile(m, (s, t) => { const u = (s - 0.5) * w; return [x + Math.cos(a) * u - Math.sin(a) * t * h * couche, y - 0.02 + t * h, z - Math.sin(a) * u - Math.cos(a) * t * h * couche]; }, 1, 1, { c, r: 0, m: 0, e: code(k), p: "mat", u: 0 }, [0, 0.9, 0.43]);
/** Une fougère : des frondes qui retombent. */
export const fougere = (m: Maille, [x, y, z]: V3, r: number, c: string, g: number, n = 6) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + g, L = r * (0.8 + 0.4 * h1(i + g * 7)), w = L * 0.34; voile(m, (s, t) => { const d = L * (0.06 + t * 0.94), q = (s - 0.5) * 2 * w; return [x + Math.cos(a) * d + Math.sin(a) * q, y + L * (0.85 * Math.sin(t * 2.2) - 0.02), z - Math.sin(a) * d + Math.cos(a) * q]; }, 1, 3, { c, r: 0, m: 0, e: code(10), p: "mat", u: 0 }, [0, 1, 0]); } };
/** Une paroi de falaise : des bancs de roche en gradins. `o` coin bas, `u` le long, `h` haut ; elle regarde vers u × haut. `relief` : avancée des bancs. */
export function falaise(m: Maille, o: V3, u: V3, h: number, nu: number, nv: number, g: number, mat: Matiere, relief = 1, pente = 0.5) {
  const L = Math.hypot(u[0], u[2]), nx = -u[2] / L, nz = u[0] / L;
  voile(m, (s, t) => { const X = s * L, Y = t * h, q = Y * 0.75 + bruit(X * 0.5 + g, Y * 0.3, g) * 0.9, k = Math.floor(q), f = q - k, e = Math.min(1, Math.max(0, (f - 0.66) / 0.34)), B = (i: number) => bruit(X * 0.42 + i * 3.7, i * 1.9 + g, 0.5) * 0.8, d = relief * (B(k) * (1 - e) + B(k + 1) * e + bruit(X * 1.3, Y * 1.1, g) * 0.42 + bruit(X * 0.22 + g, 0.3, g) * 1.3) - pente * Y; return [o[0] + u[0] * s + nx * d, o[1] + Y + bruit(X * 0.8, g, 1) * (t > 0.99 ? 0.35 : 0.1), o[2] + u[2] * s + nz * d]; }, nu, nv, mat);
}
