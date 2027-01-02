/**
 * L'atelier : on y fabrique, hors ligne, les volumes 3D des univers. Rien d'ici ne part chez l'élève,
 * seulement les fichiers produits. Une maille porte sa matière par sommet : couleur, rugosité, métal,
 * lueur, usure des arêtes, motif. Une pièce se dessine donc en un seul appel.
 */
import * as THREE from "three";

export type V3 = [number, number, number];
/** Motifs reconnus par la matière du jeu (`../src/trois-d/matiere.ts`). */
export const MOTIF = { email: 0, boisX: 1, boisY: 2, boisZ: 3, acier: 4, tissu: 5, caoutchouc: 6, lueur: 7, mat: 8, peau: 9, cheveux: 10, /** Les trois surfaces peintes d'un lieu, voir `PlanLieu`. */ sol: 11, mur: 12, toile: 13 } as const;
/** Couleurs réservées : le jeu les remplace par celles du personnage (cheveux, habit, liseré, peau dans La Classe Furtive ; à chaque univers son emploi). */
export const CANAL = ["#0000ff", "#0055ff", "#00aaff", "#00ffff"] as const;
export type Matiere = { c: string; r?: number; m?: number; e?: number; p?: keyof typeof MOTIF; /** Usure des arêtes, 0 à 1. */ u?: number };
export type Maille = { pos: number[]; nor: number[]; col: number[]; mat: number[]; mot: number[]; idx: number[] };
export const vide = (): Maille => ({ pos: [], nor: [], col: [], mat: [], mot: [], idx: [] });

const C = new THREE.Color();
const rgb = (hex: string): V3 => { C.set(hex).convertLinearToSRGB(); return [C.r, C.g, C.b]; };
export const rot = (x = 0, y = 0, z = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z));
export const pose = (p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

/** Ajoute une géométrie à la maille, dans sa matière. */
export function ajoute(m: Maille, g: THREE.BufferGeometry, mat: Matiere, at: THREE.Matrix4 = new THREE.Matrix4()): Maille {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), base = m.pos.length / 3, n3 = new THREE.Matrix3().getNormalMatrix(at), v = new THREE.Vector3(), miroir = at.determinant() < 0;
  const [r, gr, b] = rgb(mat.c);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(at); m.pos.push(v.x, v.y, v.z);
    v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); m.nor.push(v.x, v.y, v.z);
    m.col.push(r, gr, b, 1); m.mat.push(mat.r ?? 0.5, mat.m ?? 0, mat.e ?? 0, mat.u ?? 0.5); m.mot.push(MOTIF[mat.p ?? "email"]);
  }
  const I = g.index ? Array.from(g.index.array) : Array.from({ length: P.count }, (_, i) => i);
  for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [I[i]! + base, I[i + 1]! + base, I[i + 2]! + base]; if (miroir) m.idx.push(a, d, c); else m.idx.push(a, c, d); }
  return m;
}
export const joint = (a: Maille, b: Maille, at = new THREE.Matrix4()) => {
  const base = a.pos.length / 3, n3 = new THREE.Matrix3().getNormalMatrix(at), v = new THREE.Vector3(), inv = at.determinant() < 0;
  for (let i = 0; i < b.pos.length; i += 3) { v.set(b.pos[i]!, b.pos[i + 1]!, b.pos[i + 2]!).applyMatrix4(at); a.pos.push(v.x, v.y, v.z); v.set(b.nor[i]!, b.nor[i + 1]!, b.nor[i + 2]!).applyMatrix3(n3).normalize(); a.nor.push(v.x, v.y, v.z); }
  for (const x of b.col) a.col.push(x); for (const x of b.mat) a.mat.push(x); for (const x of b.mot) a.mot.push(x);
  for (let i = 0; i < b.idx.length; i += 3) { const t = [b.idx[i]! + base, b.idx[i + 1]! + base, b.idx[i + 2]! + base] as V3; a.idx.push(t[0], inv ? t[2] : t[1], inv ? t[1] : t[2]); }
  return a;
};

// ───── formes ─────
const geo = (pos: number[], nor: number[], idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; };
/** Boîte aux arêtes arrondies. `seg` par arrondi, `div` coupes dans le plat (pour cabosser). */
export function boite(w: number, h: number, d: number, r = 0.02, seg = 2, div = 1): THREE.BufferGeometry {
  if (r < 0.0045 && div === 1) { r = 0; seg = 0; } r = Math.min(r, w / 2, h / 2, d / 2); const pos: number[] = [], nor: number[] = [], idx: number[] = [], half = [w / 2, h / 2, d / 2] as V3;
  const axe = (L: number) => { if (!seg) return [-L, L]; const a: number[] = []; for (let i = 0; i <= seg; i++) a.push(-L + r * (i / seg)); for (let i = 1; i < div; i++) a.push(-L + r + ((2 * L - 2 * r) * i) / div); for (let i = 0; i <= seg; i++) a.push(L - r + r * (i / seg)); return a; };
  for (const [u, v, n, s] of [[0, 1, 2, 1], [0, 1, 2, -1], [2, 1, 0, 1], [2, 1, 0, -1], [0, 2, 1, 1], [0, 2, 1, -1]] as const) {
    const A = axe(half[u]), B = axe(half[v]), base = pos.length / 3;
    for (const b of B) for (const a of A) {
      const p: V3 = [0, 0, 0]; p[u] = a; p[v] = b; p[n] = s * half[n];
      const q = p.map((x, i) => Math.max(-half[i]! + r, Math.min(half[i]! - r, x))) as V3, e = p.map((x, i) => x - q[i]!) as V3, l = Math.hypot(...e) || 1;
      for (let i = 0; i < 3; i++) { pos.push(q[i]! + (e[i]! / l) * r); nor.push(r ? e[i]! / l : i === n ? s : 0); }
    }
    const W = A.length, pair = (u === 0 && v === 1 && s === 1) || (u === 2 && v === 1 && s === -1) || (u === 0 && v === 2 && s === -1);
    for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = base + j * W + i, b = a + 1, c = a + W, e = c + 1; if (pair) idx.push(a, b, e, a, e, c); else idx.push(a, e, b, a, c, e); }
  }
  return geo(pos, nor, idx);
}
/** Tour : profil [rayon, hauteur] autour de Y. Les angles vifs sont adoucis par un petit arrondi. */
export function tour(profil: [number, number][], n = 32, doux = 0.012): THREE.BufferGeometry {
  // un profil fermé sur l'axe se lit de bas en haut ; donné à l'envers, on le retourne
  if (profil[0]![0] === 0 && profil.at(-1)![0] === 0) { let v = 0; for (let i = 1; i < profil.length; i++) { const [a, b] = [profil[i - 1]!, profil[i]!]; v += (b[1] - a[1]) * (a[0] * a[0] + a[0] * b[0] + b[0] * b[0]); } if (v < 0) profil = [...profil].reverse(); }
  const pts: [number, number][] = [];
  profil.forEach((p, i) => {
    const a = profil[i - 1], b = profil[i + 1]; if (!a || !b || doux === 0) { pts.push(p); return; }
    const d1 = [a[0] - p[0], a[1] - p[1]], d2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(...d1 as [number, number]), l2 = Math.hypot(...d2 as [number, number]), cos = (d1[0]! * d2[0]! + d1[1]! * d2[1]!) / (l1 * l2 || 1);
    if (cos < -0.94) { pts.push(p); return; }
    const k = Math.min(doux, l1 * 0.45, l2 * 0.45), A = [p[0] + (d1[0]! / l1) * k, p[1] + (d1[1]! / l1) * k], B = [p[0] + (d2[0]! / l2) * k, p[1] + (d2[1]! / l2) * k];
    for (const t of [0, 0.5, 1]) { const u = 1 - t; pts.push([u * u * A[0]! + 2 * u * t * p[0] + t * t * B[0]!, u * u * A[1]! + 2 * u * t * p[1] + t * t * B[1]!]); }
  });
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], N = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l] as const; });
  for (let j = 0; j <= n; j++) { const t = (j / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); pts.forEach((p, i) => { pos.push(p[0] * c, p[1], -p[0] * s); nor.push(N[i]![0] * c, N[i]![1], -N[i]![0] * s); }); }
  const M = pts.length; for (let j = 0; j < n; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i, b = a + M; if (pts[i]![0] > 1e-6) idx.push(a, b, a + 1); if (pts[i + 1]![0] > 1e-6) idx.push(a + 1, b, b + 1); }
  return geo(pos, nor, idx);
}
/** Cylindre plein à bords adoucis, axe Y, centré. */
export const rond = (r: number, h: number, n = 24, b = 0.012, r2 = r) => tour([[0, -h / 2], [r, -h / 2], [r2, h / 2], [0, h / 2]], n, b);
export const tore = (R: number, r: number, n = 32, k = 10, /** Part de tour, en radians. */ arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, k, n, arc);
export const boule = (r: number, n = 24, k = 16) => new THREE.SphereGeometry(r, n, k);
/** Tuyau le long d'une courbe, de rayon fixe ou variable. */
export function tuyau(pts: V3[], r: number | ((t: number) => number), n = 24, k = 10, bouts = true): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), f = curve.computeFrenetFrames(n, false), pos: number[] = [], nor: number[] = [], idx: number[] = [], R = typeof r === "number" ? () => r : r;
  for (let i = 0; i <= n; i++) { const t = i / n, c = curve.getPointAt(t), rr = R(t); for (let j = 0; j <= k; j++) { const a = (j / k) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), d = f.normals[i]!.clone().multiplyScalar(x).addScaledVector(f.binormals[i]!, y); pos.push(c.x + d.x * rr, c.y + d.y * rr, c.z + d.z * rr); nor.push(d.x, d.y, d.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  if (bouts) for (const [i, s] of [[0, -1], [n, 1]] as const) { const c = curve.getPointAt(i / n), t = f.tangents[i]!, o = pos.length / 3; pos.push(c.x, c.y, c.z); nor.push(t.x * s, t.y * s, t.z * s); for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j; pos.push(pos[q * 3]!, pos[q * 3 + 1]!, pos[q * 3 + 2]!); nor.push(t.x * s, t.y * s, t.z * s); } for (let j = 0; j < k; j++) if (s > 0) idx.push(o, o + 1 + j, o + 2 + j); else idx.push(o, o + 2 + j, o + 1 + j); }
  return geo(pos, nor, idx);
}
/** Ressort : hélice autour de Y. */
export const helice = (R: number, h: number, tours: number, r: number, n = 120, k = 8) => tuyau(Array.from({ length: tours * 12 + 1 }, (_, i): V3 => { const t = i / (tours * 12), a = t * tours * Math.PI * 2; return [R * Math.cos(a), (t - 0.5) * h, R * Math.sin(a)]; }), r, n, k);
/** Plaque découpée : contour 2D, épaisseur, biseau. */
export function plaque(contour: [number, number][], ep: number, biseau = 0.008, trous: [number, number][][] = []): THREE.BufferGeometry {
  const s = new THREE.Shape(contour.map(([x, y]) => new THREE.Vector2(x, y))); for (const t of trous) s.holes.push(new THREE.Path(t.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: ep - 2 * biseau, bevelThickness: biseau, bevelSize: biseau, bevelOffset: -biseau, bevelSegments: 2, curveSegments: 12 }); g.translate(0, 0, -ep / 2 + biseau); return lisse(g, 0.7);
}
export const cercle = (r: number, n = 32, x = 0, y = 0): [number, number][] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
/** Roue dentée. */
export const roue = (r: number, dents: number, h: number, trou = 0.3): [number, number][][] => { const c: [number, number][] = []; for (let i = 0; i < dents; i++) for (const [a, k] of [[-0.3, 1], [-0.18, 1 + h], [0.18, 1 + h], [0.3, 1]] as const) { const t = ((i + a) / dents) * Math.PI * 2; c.push([r * k * Math.cos(t), r * k * Math.sin(t)]); } return [c, cercle(r * trou, 20).reverse()]; };
/** Recalcule les normales : lisses sous l'angle donné (radians), vives au-dessus. */
export function lisse(g0: THREE.BufferGeometry, angle = 0.6): THREE.BufferGeometry {
  const g = g0.index ? g0.toNonIndexed() : g0, P = g.getAttribute("position"), n = P.count, F: THREE.Vector3[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), cle = (i: number) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`, par = new Map<string, number[]>();
  for (let t = 0; t < n / 3; t++) { a.fromBufferAttribute(P, t * 3); b.fromBufferAttribute(P, t * 3 + 1); c.fromBufferAttribute(P, t * 3 + 2); F.push(b.clone().sub(a).cross(c.clone().sub(a))); for (let k = 0; k < 3; k++) { const q = cle(t * 3 + k), l = par.get(q); if (l) l.push(t); else par.set(q, [t]); } }
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], vu = new Map<string, number>(), cos = Math.cos(angle);
  for (let i = 0; i < n; i++) { const f = F[(i / 3) | 0]!, fl = f.length() || 1, s = new THREE.Vector3(); for (const t of par.get(cle(i))!) { const h = F[t]!, hl = h.length(); if (hl && h.dot(f) / (hl * fl) >= cos) s.add(h); } s.normalize(); const q = `${cle(i)}|${Math.round(s.x * 50)},${Math.round(s.y * 50)},${Math.round(s.z * 50)}`; let j = vu.get(q); if (j === undefined) { j = pos.length / 3; vu.set(q, j); pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(s.x, s.y, s.z); } idx.push(j); }
  return geo(pos, nor, idx);
}
/** Déplace chaque sommet, puis refait les normales. */
export function plie(g: THREE.BufferGeometry, f: (p: THREE.Vector3) => void, angle = 0.7): THREE.BufferGeometry { const P = g.getAttribute("position") as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v); P.setXYZ(i, v.x, v.y, v.z); } return lisse(g, angle); }

// ───── bruit ─────
const H = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function bruit(x: number, y: number, z: number): number { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), L = (a: number, b: number, t: number) => a + (b - a) * t; return L(L(L(H(i, j, k), H(i + 1, j, k), u), L(H(i, j + 1, k), H(i + 1, j + 1, k), u), v), L(L(H(i, j, k + 1), H(i + 1, j, k + 1), u), L(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; }

/** Grand plan découpé en carreaux, de `o` le long de `u` et `v` : la lumière cuite se pose sur les sommets. Il regarde vers u × v. */
export function pan(o: V3, u: V3, v: V3, nu: number, nv: number): THREE.BufferGeometry { const pos: number[] = [], nor: number[] = [], idx: number[] = [], n = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { for (let k = 0; k < 3; k++) pos.push(o[k]! + (u[k]! * i) / nu + (v[k]! * j) / nv); nor.push(n.x, n.y, n.z); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); } return geo(pos, nor, idx); }

// ───── volumes sculptés : champ de distance, puis surface ─────
export type Champ = (x: number, y: number, z: number) => number;
export const sdf = {
  boule: (c: V3, r: number | V3): Champ => typeof r === "number" ? (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r : (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]); return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; },
  /** Cône arrondi de a (rayon ra) à b (rayon rb). */
  cone: (a: V3, b: V3, ra: number, rb: number): Champ => (x, y, z) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, p = [x - a[0], y - a[1], z - a[2]] as V3, h = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return Math.hypot(p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h) - (ra + (rb - ra) * h); },
  /** Mèche : suite de cônes le long de points, aplatie ou non. */
  meche: (pts: V3[], r: number[]): Champ => { const s = pts.slice(1).map((b, i) => sdf.cone(pts[i]!, b, r[i]!, r[i + 1]!)); return (x, y, z) => { let m = 1e9; for (const f of s) m = Math.min(m, f(x, y, z)); return m; }; },
  boite: (c: V3, h: V3, r: number): Champ => (x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r; },
  union: (k: number, ...f: Champ[]): Champ => (x, y, z) => { let m = f[0]!(x, y, z); for (let i = 1; i < f.length; i++) { const b = f[i]!(x, y, z), h = Math.max(0, k - Math.abs(m - b)) / (k || 1); m = Math.min(m, b) - h * h * k * 0.25; } return m; },
  moins: (k: number, a: Champ, ...f: Champ[]): Champ => (x, y, z) => { let m = a(x, y, z); for (const g of f) { const b = -g(x, y, z), h = Math.max(0, k - Math.abs(m - b)) / (k || 1); m = Math.max(m, b) + h * h * k * 0.25; } return m; },
  inter: (a: Champ, b: Champ): Champ => (x, y, z) => Math.max(a(x, y, z), b(x, y, z)),
  miroir: (f: Champ): Champ => (x, y, z) => f(Math.abs(x), y, z),
};
/** Surface du champ dans une boîte, au pas donné (filets de surface), posée exactement sur la paroi. */
export function sculpte(f: Champ, min: V3, max: V3, pas: number): THREE.BufferGeometry {
  const n = min.map((a, i) => Math.ceil((max[i]! - a) / pas) + 1) as V3, [X, Y, Z] = n, val = new Float32Array(X * Y * Z), id = (i: number, j: number, k: number) => i + X * (j + Y * k);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) val[id(i, j, k)] = f(min[0] + i * pas, min[1] + j * pas, min[2] + k * pas);
  const cell = new Int32Array(X * Y * Z).fill(-1), pos: number[] = [], nor: number[] = [], idx: number[] = [], e = pas * 0.25;
  const grad = (p: V3): V3 => { const g: V3 = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = Math.hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l]; };
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => val[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]!), neg = v.filter((x) => x < 0).length; if (!neg || neg === 8) continue;
    const s: V3 = [0, 0, 0]; let w = 0;
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const) { const va = v[a]!, vb = v[b]!; if (va < 0 === vb < 0) continue; const t = va / (va - vb); for (let q = 0; q < 3; q++) { const A = (a >> q) & 1, B = (b >> q) & 1; s[q]! += A + (B - A) * t; } w++; }
    const p: V3 = [min[0] + (i + s[0] / w) * pas, min[1] + (j + s[1] / w) * pas, min[2] + (k + s[2] / w) * pas];
    for (let it = 0; it < 2; it++) { const g = grad(p), d = Math.max(-pas * 0.5, Math.min(pas * 0.5, f(...p))); for (let q = 0; q < 3; q++) p[q]! -= g[q]! * d; }
    cell[id(i, j, k)] = pos.length / 3; pos.push(...p); nor.push(...grad(p));
  }
  const quad = (a: number, b: number, c: number, d: number, inv: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const v = val[id(i, j, k)]! < 0; if (v !== val[id(i + 1, j, k)]! < 0) quad(cell[id(i, j - 1, k - 1)]!, cell[id(i, j, k - 1)]!, cell[id(i, j, k)]!, cell[id(i, j - 1, k)]!, !v); if (v !== val[id(i, j + 1, k)]! < 0) quad(cell[id(i - 1, j, k - 1)]!, cell[id(i - 1, j, k)]!, cell[id(i, j, k)]!, cell[id(i, j, k - 1)]!, !v); if (v !== val[id(i, j, k + 1)]! < 0) quad(cell[id(i - 1, j - 1, k)]!, cell[id(i, j - 1, k)]!, cell[id(i, j, k)]!, cell[id(i - 1, j, k)]!, !v); }
  return geo(pos, nor, idx);
}
/** Allège une géométrie en gardant sa forme (fusion d'arêtes par erreur quadratique). Les normales viennent de `f` si donnée. */
export function allege(g: THREE.BufferGeometry, cible: number, f?: Champ): THREE.BufferGeometry {
  const P = Float64Array.from(g.getAttribute("position").array), n = P.length / 3, tri = Array.from(g.index!.array), T = tri.length / 3, vt: Set<number>[] = Array.from({ length: n }, () => new Set()), Q = new Float64Array(n * 10), mort = new Uint8Array(T), stamp = new Uint32Array(n);
  const no = (t: number) => { const [a, b, c] = [tri[t * 3]! * 3, tri[t * 3 + 1]! * 3, tri[t * 3 + 2]! * 3], ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as V3; };
  for (let t = 0; t < T; t++) { const N = no(t), l = Math.hypot(...N) || 1, [x, y, z] = [N[0] / l, N[1] / l, N[2] / l], a = tri[t * 3]! * 3, d = -(x * P[a]! + y * P[a + 1]! + z * P[a + 2]!), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (let k = 0; k < 3; k++) { const v = tri[t * 3 + k]!; vt[v]!.add(t); for (let i = 0; i < 10; i++) Q[v * 10 + i]! += q[i]! * l; } }
  const err = (q: number[], x: number, y: number, z: number) => q[0]! * x * x + 2 * q[1]! * x * y + 2 * q[2]! * x * z + 2 * q[3]! * x + q[4]! * y * y + 2 * q[5]! * y * z + 2 * q[6]! * y + q[7]! * z * z + 2 * q[8]! * z + q[9]!;
  type E = [cost: number, a: number, b: number, x: number, y: number, z: number, sa: number, sb: number]; const heap: E[] = [];
  const push = (e: E) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p]![0] <= heap[i]![0]) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p; } }, pop = () => { const r = heap[0]!, l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c]![0] < heap[m]![0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m; } } return r; };
  const arete = (a: number, b: number) => { const q = Array.from({ length: 10 }, (_, i) => Q[a * 10 + i]! + Q[b * 10 + i]!), A = [P[a * 3]!, P[a * 3 + 1]!, P[a * 3 + 2]!], B = [P[b * 3]!, P[b * 3 + 1]!, P[b * 3 + 2]!]; let best: E | null = null; for (const t of [0, 0.5, 1]) { const [x, y, z] = A.map((v, i) => v + (B[i]! - v) * t) as V3, c = err(q, x, y, z) + 1e-9 * Math.hypot(A[0]! - B[0]!, A[1]! - B[1]!, A[2]! - B[2]!); if (!best || c < best[0]) best = [c, a, b, x, y, z, stamp[a]!, stamp[b]!]; } push(best!); };
  const vu = new Set<number>(); for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const a = tri[t * 3 + k]!, b = tri[t * 3 + ((k + 1) % 3)]!, q = Math.min(a, b) * n + Math.max(a, b); if (!vu.has(q)) { vu.add(q); arete(a, b); } }
  let reste = T; const parti = new Uint8Array(n);
  while (reste > cible && heap.length) {
    const [, a, b, x, y, z, sa, sb] = pop(); if (parti[a] || parti[b] || stamp[a] !== sa || stamp[b] !== sb) continue;
    let ok = true; const old = [P[a * 3]!, P[a * 3 + 1]!, P[a * 3 + 2]!, P[b * 3]!, P[b * 3 + 1]!, P[b * 3 + 2]!];
    for (const v of [a, b]) for (const t of vt[v]!) { const tv = [tri[t * 3]!, tri[t * 3 + 1]!, tri[t * 3 + 2]!]; if (tv.includes(a) && tv.includes(b)) continue; const n0 = no(t); P.set([x, y, z], v * 3); const n1 = no(t); P.set(v === a ? old.slice(0, 3) : old.slice(3), v * 3); if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < 0.2 * Math.hypot(...n0) * Math.hypot(...n1)) { ok = false; break; } }
    if (!ok) continue;
    P.set([x, y, z], a * 3); for (let i = 0; i < 10; i++) Q[a * 10 + i]! += Q[b * 10 + i]!; parti[b] = 1; stamp[a]!++;
    for (const t of vt[b]!) { if (mort[t]) continue; let q = 0; for (let k = 0; k < 3; k++) { if (tri[t * 3 + k] === b) tri[t * 3 + k] = a; if (tri[t * 3 + k] === a) q++; } if (q > 1) { mort[t] = 1; reste--; for (let k = 0; k < 3; k++) vt[tri[t * 3 + k]!]!.delete(t); } else vt[a]!.add(t); }
    const vois = new Set<number>(); for (const t of vt[a]!) for (let k = 0; k < 3; k++) { const v = tri[t * 3 + k]!; if (v !== a) vois.add(v); } for (const v of vois) arete(a, v);
  }
  const num = new Int32Array(n).fill(-1), pos: number[] = [], idx: number[] = []; for (let t = 0; t < T; t++) if (!mort[t]) for (let k = 0; k < 3; k++) { const v = tri[t * 3 + k]!; if (num[v]! < 0) { num[v] = pos.length / 3; pos.push(P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!); } idx.push(num[v]!); }
  const o = geo(pos, pos.slice(), idx); o.computeVertexNormals();
  if (f) { const N = o.getAttribute("normal") as THREE.BufferAttribute, e = 0.002; for (let i = 0; i < N.count; i++) { const [x, y, z] = [pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!], g: V3 = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = Math.hypot(...g) || 1; N.setXYZ(i, g[0] / l, g[1] / l, g[2] / l); } }
  return o;
}
