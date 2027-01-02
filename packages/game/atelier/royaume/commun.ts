/** Palette, matières et tours de main du Royaume des Règles : pierre claire, velours, émail et or. */
import * as THREE from "three";
import type { Jeu } from "../paquet";
import { ajoute, pose, rond, tore, tour, type Maille, type Matiere, type V3 } from "../maille";

export const R = { ciel: "#ffb3cf", rose: "#f0447f", cerise: "#a81d52", lagune: "#00a19f", lagon: "#00615f", menthe: "#5fd8bf", violet: "#4a1f96", nuit: "#25104f", encre: "#1f0d3d", lilas: "#a98ae6", citron: "#ffd630", ambre: "#c98a10", ivoire: "#f6ead4", sable: "#d9bd93", pierre: "#e9dcc6", craie: "#f7efe0", mandarine: "#f8651c", brique: "#a83a10" } as const;
export const pierre = (c: string = R.pierre, r = 0.78): Matiere => ({ c, r, p: "mat", u: 0 }), email = (c: string, r = 0.2): Matiere => ({ c, r, p: "caoutchouc", u: 0 }), velours = (c: string): Matiere => ({ c, r: 0.95, p: "tissu", u: 0 }), lueur = (c: string, e = 0.5): Matiere => ({ c, r: 0.3, e, p: "lueur", u: 0 });
export const OR: Matiere = { c: "#e2a53a", r: 0.27, m: 1, p: "acier", u: 0 }, VIEIL_OR: Matiere = { c: "#b97d27", r: 0.38, m: 1, p: "acier", u: 0 };
/** Couleurs que le jeu remplace : cheveux, habit, parement, peau. */
export const CHEVEUX = "#0000ff", HABIT = "#0055ff", PARE = "#00aaff", PEAU = "#00ffff";

/** Ajoute une géométrie dont la matière change d'un triangle à l'autre, d'après son centre. */
export function peinte(m: Maille, g0: THREE.BufferGeometry, quoi: (x: number, y: number, z: number) => Matiere, at = new THREE.Matrix4()) {
  const P = g0.getAttribute("position"), N = g0.getAttribute("normal"), I = Array.from(g0.index!.array), par = new Map<string, { mt: Matiere; i: number[] }>(), c = (q: "getX" | "getY" | "getZ", t: number) => (P[q](I[t]!) + P[q](I[t + 1]!) + P[q](I[t + 2]!)) / 3;
  for (let t = 0; t < I.length; t += 3) { const mt = quoi(c("getX", t), c("getY", t), c("getZ", t)), k = JSON.stringify(mt), l = par.get(k); if (l) l.i.push(I[t]!, I[t + 1]!, I[t + 2]!); else par.set(k, { mt, i: [I[t]!, I[t + 1]!, I[t + 2]!] }); }
  for (const { mt, i } of par.values()) { const num = new Map<number, number>(), pos: number[] = [], nor: number[] = [], idx = i.map((a) => { let b = num.get(a); if (b === undefined) { b = pos.length / 3; num.set(a, b); pos.push(P.getX(a), P.getY(a), P.getZ(a)); nor.push(N.getX(a), N.getY(a), N.getZ(a)); } return b; }), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); ajoute(m, g, mt, at); }
  return m;
}
/** Étoffe qui tombe autour de Y : profil [rayon, hauteur] de haut en bas, `plis` plis qui se creusent vers le bas ; `ecrase` l'aplatit d'avant en arrière. */
export function drape(profil: [number, number][], plis: number, creux: number, n = 72, ecrase = 1, tours: [number, number] = [0, Math.PI * 2]): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], M = profil.length, h0 = profil[0]![1], h1 = profil.at(-1)![1]; for (let j = 0; j <= n; j++) { const a = tours[0] + ((tours[1] - tours[0]) * j) / n; profil.forEach(([r, y]) => { const k = Math.max(0, (h0 - y) / (h0 - h1)) ** 1.3, q = r * (1 + creux * k * (0.5 + 0.5 * Math.cos(a * plis) + 0.22 * Math.cos(a * plis * 0.5 + 1))); pos.push(Math.sin(a) * q, y, Math.cos(a) * q * ecrase); }); }
  for (let j = 0; j < n; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i, b = a + M; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.getAttribute("normal"); if (Math.abs(tours[1] - tours[0] - Math.PI * 2) < 1e-6) for (let i = 0; i < M; i++) { const a = i, b = n * M + i, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
/** Coupe un profil en tranches de `pas` mètres, calées sur ses multiples : un motif peint y tombe juste. */
export const tranches = (p: [number, number][], pas: number): [number, number][] => p.flatMap((a, i): [number, number][] => { const b = p[i + 1]; if (!b) return [a]; const l: [number, number][] = [a]; for (let y = Math.ceil(a[1] / pas - 1e-6) - 1; y * pas > b[1] + 1e-6; y--) l.push([a[0] + ((b[0] - a[0]) * (a[1] - y * pas)) / (a[1] - b[1]), y * pas]); return l; });
/** Un pion tourné dans la pierre : base, fût, collerette, boule. `h` : sa hauteur. */
export const pion = (h: number, r: number, n = 36) => tour(([[0, 0], [r, 0], [r, 0.05], [r * 0.9, 0.075], [r * 0.92, 0.11], [r * 0.66, 0.15], [r * 0.5, 0.3], [r * 0.4, 0.62], [r * 0.44, 0.7], [r * 0.7, 0.735], [r * 0.7, 0.755], [r * 0.4, 0.775]] as [number, number][]).map(([a, y]): [number, number] => [a, y * h]).concat(Array.from({ length: 9 }, (_, i): [number, number] => { const a = -1.05 + (i / 8) * (Math.PI / 2 + 1.05); return [Math.max(0, Math.cos(a) * r * 0.58), h * 0.875 + Math.sin(a) * h * 0.125]; })), n, 0.012);
export const anneau = (m: Maille, p: V3, r: number, e: number, mt: Matiere = OR, n = 40) => ajoute(m, tore(r, e, n, 8), mt, pose(p, [Math.PI / 2, 0, 0]));
/** Une couronne à pointes, posée sur y = 0. */
export function couronne(m: Maille, at: THREE.Matrix4, r: number, h: number, pointes: number, gemmes: string[], mt: Matiere = OR) {
  const n = pointes * 8, pos: number[] = [], idx: number[] = [], e = r * 0.09; for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2, d = Math.abs(((j / 8) % 1) - 0.5) * 2, y = h * (0.42 + 0.58 * d ** 1.5), ev = 1 + 0.16 * d; for (const [q, yy] of [[r, 0], [r * ev, y], [(r - e) * ev, y], [r - e, 0]] as const) pos.push(Math.sin(a) * q, yy, Math.cos(a) * q); }
  for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const a = j * 4 + i, b = j * 4 + ((i + 1) % 4), c = a + 4, d = b + 4; idx.push(a, c, d, a, d, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const u = g.toNonIndexed(); u.computeVertexNormals(); u.setIndex(Array.from({ length: u.getAttribute("position").count }, (_, i) => i)); ajoute(m, u, mt, at);
  ajoute(m, tore(r, e * 0.8, n, 8), mt, at.clone().multiply(pose([0, h * 0.06, 0], [Math.PI / 2, 0, 0]))); for (let i = 0; i < pointes; i++) { const a = (i / pointes) * Math.PI * 2; ajoute(m, new THREE.SphereGeometry(r * 0.13, 12, 8), email(gemmes[i % gemmes.length]!), at.clone().multiply(pose([Math.sin(a) * r * 1.16, h * 1.06, Math.cos(a) * r * 1.16]))); }
}
export const socle = (m: Maille, r: number, c: string = R.violet, y = 0) => { ajoute(m, tour([[0, 0], [r, 0], [r, r * 0.16], [r * 0.86, r * 0.28], [r * 0.5, r * 0.36], [0, r * 0.38]], 40, r * 0.05), email(c), pose([0, y, 0])); ajoute(m, tore(r * 0.95, r * 0.055, 40, 8), OR, pose([0, y + r * 0.2, 0], [Math.PI / 2, 0, 0])); };
export { rond };

/**
 * Allège un fichier sans rien perdre à l'œil : positions, normales et ombres tombent sur une grille, et la compression en
 * profite. `pas` : pas de la grille des positions, en 65 535es de la plus grande dimension de la pièce.
 */
export function serre(j: Jeu, pas = 16): Jeu {
  for (const { m, pivot = [0, 0, 0] } of Object.values(j)) {
    const n = m.pos.length / 3, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { const k = i % 3, x = m.pos[i]! - pivot[k]!; min[k] = Math.min(min[k]!, x); max[k] = Math.max(max[k]!, x); } const t = Math.max(...max.map((x, k) => x - min[k]!), 1e-6);
    for (let i = 0; i < n * 3; i++) { const k = i % 3, u = ((m.pos[i]! - pivot[k]! - min[k]!) / t) * 65535, fin = Math.abs(m.pos[i]! - pivot[k]! - max[k]!) < 1e-9; if (!fin) m.pos[i] = min[k]! + pivot[k]! + (t * Math.min(65535, Math.round(u / pas) * pas)) / 65535; }
    for (let i = 0; i < n; i++) {
      let [x, y, z] = [m.nor[i * 3]!, m.nor[i * 3 + 1]!, m.nor[i * 3 + 2]!]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      x = (Math.max(-127, Math.min(127, Math.round(x * 127))) * 256) / 32767; y = (Math.max(-127, Math.min(127, Math.round(y * 127))) * 256) / 32767; z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; m.nor[i * 3] = x; m.nor[i * 3 + 1] = y; m.nor[i * 3 + 2] = z; m.col[i * 4 + 3] = Math.round(m.col[i * 4 + 3]! * 40) / 40;
    }
  }
  return j;
}
