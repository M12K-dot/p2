/** La crypte sous le fromager : marbre noir, or gravé, grande ouverture ronde sur la lune, racines qui percent la voûte. Mètres ; le dais est à l'origine. */
import * as THREE from "three";
import { ampoule, dir, eclaire, lampeDuJeu, spot, type PlanLampe } from "../lumiere";
import { ajoute, boite, boule, bruit, pan, plie, pose, rond, tore, tour, tuyau, vide, type Maille, type Matiere, type V3 } from "../maille";
import type { Jeu, Lampe } from "../paquet";
import { IVOIRE, OR, ORMAT } from "./sceaux";

/** L'ouverture : centre et rayon, dans le mur du fond. */
export const OCULUS = { y: 3.75, r: 2.75, z: -6 } as const;
const MARBRE: Matiere = { c: "#101c1f", r: 0.26, p: "mat", u: 0 }, MARBRE2: Matiere = { c: "#14272a", r: 0.3, p: "mat", u: 0 }, RACINE: Matiere = { c: "#3a2a20", r: 0.82, p: "boisY", u: 0.2 };
/** Les quatorze bougies du cercle, de la plus proche de l'équipe à la plus lointaine, à gauche puis à droite. Hauteur de la flamme. */
export const BOUGIES: V3[] = Array.from({ length: 14 }, (_, i) => { const k = Math.floor(i / 2), a = ((38 + k * 19.5) * Math.PI) / 180, s = i % 2 ? 1 : -1; return [s * Math.sin(a) * 2.12, 0.78 + k * 0.235, Math.cos(a) * 2.12]; });
/** Flammes qui brûlent toujours, au pied des colonnes : elles donnent la profondeur, pas la partie. */
export const VEILLEUSES: V3[] = [-1, 1].flatMap((s): V3[] => [[s * 4.35, 0.5, -4.9], [s * 4.1, 0.34, -4.62], [s * 4.62, 0.3, -4.6], [s * 5.35, 0.46, -1.35], [s * 5.15, 0.3, -1.05], [s * 5.55, 0.58, -1.7]]);

const cire = (m: Maille, x: number, y0: number, z: number, y1: number, r: number, g: number) => {
  ajoute(m, plie(tour([[r, -(y1 - y0) / 2], [r * 0.94, 0], [r * 0.9, (y1 - y0) / 2 - 0.012], [r * 0.8, (y1 - y0) / 2], [0, (y1 - y0) / 2 - 0.02]], 11, 0), (p) => { const a = Math.atan2(p.z, p.x), k = 1 + 0.12 * Math.sin(a * 3 + g) * (0.4 - p.y / (y1 - y0)) ; p.x *= k; p.z *= k; }), { ...IVOIRE, e: 0 }, pose([x, (y0 + y1) / 2, z]));
  for (let i = 0; i < 3; i++) { const a = i * 2.2 + g, h = (y1 - y0) * (0.3 + 0.5 * Math.abs(Math.sin(i * 2.3 + g))); ajoute(m, tuyau([[x + Math.cos(a) * r * 0.9, y1 - 0.005, z + Math.sin(a) * r * 0.9], [x + Math.cos(a) * r * 1.06, y1 - h * 0.5, z + Math.sin(a) * r * 1.06], [x + Math.cos(a) * r * 1.1, y1 - h, z + Math.sin(a) * r * 1.1]], (t) => 0.008 + t * 0.008, 3, 4, false), IVOIRE); }
};
export function crypte(): Jeu {
  const sol = vide(), murs = vide(), objets = vide(), { y: OY, r: OR2, z: OZ } = OCULUS;
  ajoute(sol, pan([-8, 0, 10], [16, 0, 0], [0, 0, -16], 64, 64), { c: "#101c1f", r: 0.2 }); sol.mot.fill(11);
  // mur du fond percé d'un rond : des rayons, du cercle jusqu'au cadre
  { const n = 96, k = 9, X = 4.9, B = 0, H = 8.6, pos: number[] = [], nor: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), L = Math.min(c > 0 ? X / c : c < 0 ? -X / c : 1e9, s > 0 ? (H - OY) / s : s < 0 ? (B - OY) / s : 1e9); for (let j = 0; j <= k; j++) { const r = OR2 + (L - OR2) * (j / k) ** 1.3; pos.push(c * r, OY + s * r, OZ); nor.push(0, 0, 1); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const t = vide(); ajoute(t, g, { c: "#16262a", r: 0.4 }); t.mot.fill(12); const o = murs.pos.length / 3; for (const x of ["pos", "nor", "col", "mat", "mot"] as const) for (const y of t[x]) murs[x].push(y); for (const x of t.idx) murs.idx.push(x + o); }
  // l'épaisseur de l'ouverture, et son cadre d'or à cinq fleurons
  ajoute(murs, tour([[OR2, -0.55], [OR2, 0.02]], 96, 0), MARBRE2, pose([0, OY, OZ], [Math.PI / 2, 0, 0], [1, 1, 1])); ajoute(objets, tour([[OR2 - 0.04, 0], [OR2 - 0.06, 0.14], [OR2 + 0.1, 0.17], [OR2 + 0.16, 0.06], [OR2 + 0.3, 0.05], [OR2 + 0.32, 0]], 96, 0.02), OR, pose([0, OY, OZ], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; ajoute(objets, boite(0.13, 0.05, 0.06, 0, 1), ORMAT, pose([Math.cos(a) * (OR2 + 0.23), OY + Math.sin(a) * (OR2 + 0.23), OZ + 0.07], [0, 0, a])); } for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; ajoute(objets, boule(0.17, 18, 12), OR, pose([Math.cos(a) * (OR2 + 0.2), OY + Math.sin(a) * (OR2 + 0.2), OZ + 0.1], [0, 0, 0], [1, 1, 0.6])); ajoute(objets, tore(0.23, 0.03, 24, 6), OR, pose([Math.cos(a) * (OR2 + 0.2), OY + Math.sin(a) * (OR2 + 0.2), OZ + 0.08])); }
  // murs de côté, en pans, et derrière la caméra
  for (const s of [-1, 1]) { const P: [number, number][] = [[4.9, OZ], [6.9, -4.2], [7.8, -1.2], [7.8, 3], [7, 10]]; for (let i = 0; i < 4; i++) { const [a, b] = [P[i]!, P[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), A: V3 = [s * a[0], 0, a[1]], B: V3 = [s * b[0], 0, b[1]], [u, v] = s < 0 ? [B, A] : [A, B]; ajoute(murs, pan(u, [v[0] - u[0], 0, v[2] - u[2]], [0, 8.6, 0], Math.round(L * 2), 15), MARBRE); } }
  ajoute(murs, pan([8, 0, 10], [-16, 0, 0], [0, 8.6, 0], 12, 7), MARBRE); ajoute(murs, pan([-8, 8.6, OZ], [16, 0, 0], [0, 0, 16], 14, 14), { ...MARBRE, c: "#0e1719", r: 0.8 });
  // le dais : trois marches, un filet d'or au bord de chacune
  for (const [r, y] of [[2.75, 0.12], [2.42, 0.24], [1.72, 0.36]] as const) { ajoute(objets, tour([[0, y - 0.12], [r, y - 0.12], [r, y - 0.02], [r - 0.03, y], [0, y]], 72, 0.006), y > 0.3 ? MARBRE2 : MARBRE); ajoute(objets, tore(r - 0.05, 0.014, 64, 4), OR, pose([0, y + 0.002, 0], [Math.PI / 2, 0, 0])); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; ajoute(objets, boite(i % 4 ? 0.2 : 0.5, 0.012, 0.03, 0, 1), OR, pose([Math.cos(a) * 1.34, 0.364, Math.sin(a) * 1.34], [0, -a, 0])); } ajoute(objets, tore(1.05, 0.016, 56, 4), OR, pose([0, 0.364, 0], [Math.PI / 2, 0, 0]));
  // colonnes cannelées, bagues d'or à chevrons, nervures qui se rejoignent à la clé
  const colonnes: [number, number][] = [[4.15, -4.75], [5.75, -2.1], [6.35, 1.2], [6.3, 4.6]]; for (const s of [-1, 1]) for (const [x, z] of colonnes) {
    const c: V3 = [s * x, 0, z], n = z < -2 ? 26 : 14; ajoute(objets, tour([[0.66, 0], [0.66, 0.16], [0.56, 0.24], [0.56, 0.32], [0.46, 0.42]], n, 0.014), MARBRE2, pose(c)); ajoute(objets, plie(tour([[0.42, -2.55], [0.41, -0.9], [0.385, 0.8], [0.36, 2.55]], z < -2 ? 48 : 24, 0), (p) => { const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z); if (r < 0.2) return; const k = 1 - 0.07 * Math.abs(Math.cos(a * 6)) ** 0.6; p.x *= k; p.z *= k; }, 1.2), MARBRE, pose([c[0], 2.95, c[2]]));
    ajoute(objets, tour([[0.37, 0], [0.42, 0.08], [0.4, 0.14], [0.6, 0.5], [0.7, 0.56], [0.7, 0.7]], n, 0.014), MARBRE2, pose([c[0], 5.45, c[2]])); for (const y of [0.55, 1.35, 5.3]) ajoute(objets, tore(0.42, 0.035, n, 5), OR, pose([c[0], y, c[2]], [Math.PI / 2, 0, 0])); if (z < -2) for (let i = 0; i < 14; i++) for (const t of [-1, 1]) { const a = (i / 14) * Math.PI * 2; ajoute(objets, boite(0.03, 0.34, 0.03, 0, 1), ORMAT, pose([c[0] + Math.cos(a + t * 0.11) * 0.43, 0.95, c[2] + Math.sin(a + t * 0.11) * 0.43], [0, -a, 0]).multiply(pose([0, 0, 0], [t * 0.5, 0, 0]))); }
    ajoute(objets, tuyau([[c[0], 6.1, c[2]], [c[0] * 0.86, 7.3, c[2] * 0.86 + 0.1], [c[0] * 0.5, 8.25, c[2] * 0.5 + 0.2], [0, 8.5, 0.4]], 0.17, 9, 6), MARBRE2);
  }
  ajoute(objets, tour([[0, 0], [0.3, 0.02], [0.55, 0.16], [0.6, 0.3], [0, 0.3]], 32, 0.02), OR, pose([0, 8.2, 0.4]));
  // les racines du fromager : elles percent la voûte, coulent le long du mur et se posent sur les colonnes
  const racine = (p: V3[], r: number, g: number) => ajoute(objets, plie(tuyau(p, (t) => r * (1 - t * 0.8) + 0.02, 20, 8), (q) => { const k = bruit(q.x * 3 + g, q.y * 2.2, q.z * 3) * r * 0.28; q.x += k; q.z += k * 0.6; }, 1.3), RACINE);
  for (const s of [-1, 1]) {
    racine([[s * 1.2, 8.7, -5.5], [s * 2.1, 7.3, -5.62], [s * 3.1, 6.1, -5.7], [s * 3.62, 4.5, -5.66], [s * 3.45, 2.7, -5.7], [s * 3.75, 1.1, -5.6], [s * 3.5, 0, -5.1]], 0.36, s); racine([[s * 2.6, 8.7, -5.2], [s * 3.5, 7.4, -5.3], [s * 4.35, 6.2, -4.95], [s * 4.75, 4.8, -4.6], [s * 4.3, 3.5, -4.22], [s * 3.72, 2.5, -4.5], [s * 3.8, 1.4, -5.1], [s * 4.5, 0.4, -4.95]], 0.24, s * 3);
    racine([[s * 4.6, 8.7, -3.2], [s * 5.4, 7.2, -2.6], [s * 6.25, 5.6, -2.2], [s * 6.15, 4, -1.72], [s * 5.4, 2.8, -1.62], [s * 5.25, 1.5, -2.1], [s * 5.6, 0.3, -2.7]], 0.28, s * 5); racine([[s * 0.5, 8.7, -5.3], [s * 0.95, 7.4, -5.55], [s * 1.5, 6.75, -5.72], [s * 1.9, 5.9, -5.9]], 0.2, s * 7); racine([[s * 0.15, 8.7, -5.6], [s * 0.35, 7.3, -5.7], [s * 0.3, 6.5, -5.95], [s * 0.5, 5.7, -6.1]], 0.12, s * 9); racine([[s * 2, 8.7, -4], [s * 2.35, 7.6, -4.1], [s * 2.3, 6.8, -4.15], [s * 2.5, 6.1, -4.05]], 0.13, s * 11);
  }
  // le cercle de bougies, sur des pieds d'or de plus en plus hauts
  BOUGIES.forEach(([x, y, z], i) => { const h = y - 0.24, pied = Math.hypot(x, z) < 2.4 ? 0.24 : 0.12; ajoute(objets, tour([[0, pied], [0.13, pied], [0.13, pied + 0.03], [0.05, pied + 0.07], [0.022, pied + 0.14], [0.022, h - 0.1], [0.045, h - 0.06], [0.1, h - 0.03], [0.1, h], [0, h]], 12, 0), OR, pose([x, 0, z])); ajoute(objets, boule(0.042, 8, 6), OR, pose([x, pied + (h - pied) * 0.55, z])); cire(objets, x, h, z, y - 0.045, 0.058, i * 1.3); });
  VEILLEUSES.forEach(([x, y, z], i) => cire(objets, x, 0, z, y - 0.045, 0.085 + 0.02 * Math.sin(i * 3), i));
  return { sol: { m: sol }, murs: { m: murs }, objets: { m: objets } };
}
/** La seule lampe qui fasse de vraies ombres : une clarté froide, venue d'au-dessus de l'équipe. */
export const CLARTE: PlanLampe = { p: [-3.4, 7.4, 6.4], vers: [0, 2.5, -0.2], c: [0.66, 0.9, 0.95], force: 190, angle: 0.44, doux: 0.7 };
const lampes = (): Lampe[] => [lampeDuJeu(CLARTE),
  spot([0, 10.5, -17], [0, 0, 1.2], [0.42, 0.86, 0.95], 620, 0.3, 0.3), spot([0, 3.2, -3.4], [0, 4.6, OCULUS.z], [0.4, 0.85, 0.92], 16, 1.35, 0.5),
  // une ampoule pour deux bougies, une pour trois veilleuses : la cuisson reste courte
  ...[0, 1, 4, 5, 8, 9, 12, 13].map((i) => ampoule([BOUGIES[i]![0], BOUGIES[i]![1] + 0.03, BOUGIES[i]![2]], [1, 0.56, 0.24], 1)), ...[0, 3, 6, 9].map((i) => ampoule([VEILLEUSES[i]![0] * 0.97, VEILLEUSES[i]![1] + 0.08, VEILLEUSES[i]![2] + 0.1], [1, 0.5, 0.2], 5)), spot([0, 8, 7.5], [0, 0, 4], [0.3, 0.62, 0.66], 9, 1.1, 0.8), ...[-1, 1].map((s) => spot([s * 1.6, 6.8, -2], [s * 5, 2.5, -4], [0.36, 0.8, 0.85], 26, 0.95, 0.8))];
export const cuitCrypte = (j: Jeu, rayons = 320) => eclaire(j, lampes(), rayons, { mur: (x, y) => { const r = Math.hypot(x, y - OCULUS.y); return r > 3.15 && r < 3.5 ? "#7a5a2c" : "#1c3034"; }, sol: () => "#0d1716" });
export { dir };
