/**
 * Les quatre automates d'entraînement de La Classe Furtive, en volume. Bricolés avec le mobilier de l'école,
 * comme leurs dessins de papier (`../src/furtive/dummies.ts`) dont ils gardent l'idée et les couleurs.
 * Mètres, Y vers le haut, face à +Z. Cinq points faibles, toujours aux mêmes endroits.
 */
import * as THREE from "three";
import { ajoute, boite, boule, bruit, cercle, helice, joint, plaque, plie, pose, rond, rot, roue, tore, tour, tuyau, vide, type Maille, type Matiere, type V3 } from "../maille";
import { allege, sculpte, sdf } from "../maille";
import type { Jeu } from "../paquet";

export const POINTS: V3[] = [[0, 2.74, 0.36], [-1.06, 1.74, 0.2], [1.06, 1.74, 0.2], [0, 0.52, 0.42], [0, 1.6, 0.36]];
const J = { jaune: "#f5b400", ocre: "#c98a00", encre: "#1b1620", prune: "#40264a", rouge: "#c9250f", brique: "#8d1d0c", jade: "#0c6b58", fonce: "#084a3d", blanc: "#efe6cf", kraft: "#c39a62", bois: "#a87442", noyer: "#6b4023", laiton: "#c9962e", acier: "#8b8d92", chrome: "#c9ccd2" } as const;
const M = {
  peint: (c: string, r = 0.42): Matiere => ({ c, r, m: 0, p: "email", u: 1 }),
  acier: { c: J.acier, r: 0.38, m: 1, p: "acier", u: 0.6 } as Matiere, sombre: { c: "#3b3a40", r: 0.45, m: 1, p: "acier", u: 0.9 } as Matiere, chrome: { c: J.chrome, r: 0.14, m: 1, p: "acier", u: 0.3 } as Matiere, laiton: { c: J.laiton, r: 0.26, m: 1, p: "acier", u: 0.5 } as Matiere,
  gomme: { c: "#17141a", r: 0.82, m: 0, p: "caoutchouc", u: 0.2 } as Matiere, bois: (c: string = J.bois, axe: "X" | "Y" | "Z" = "Y"): Matiere => ({ c, r: 0.55, p: `bois${axe}`, u: 0.5 }), mat: (c: string): Matiere => ({ c, r: 0.85, p: "mat", u: 0.1 }), lueur: (c: string, e = 1): Matiere => ({ c, r: 0.3, e, p: "lueur", u: 0 }),
};
const avant = (p: V3): THREE.Matrix4 => pose(p, [Math.PI / 2, 0, 0]);

/** Vis à tête ronde, fendue, tournée vers +Z. */
function vis(m: Maille, x: number, y: number, z: number, r = 0.018) { ajoute(m, rond(r, r * 0.8, 9, r * 0.25), M.acier, avant([x, y, z])); ajoute(m, boite(r * 1.5, r * 0.3, 0.004, 0.001, 1), M.gomme, pose([x, y, z + r * 0.4], [0, 0, x * 9 + y * 5])); }
/** Cocarde : ce que les agents apprennent à viser. */
function cocarde(m: Maille, p: V3, r = 0.16, at = new THREE.Matrix4()) {
  const g = (geo: THREE.BufferGeometry, mat: Matiere, dz: number) => ajoute(m, geo, mat, at.clone().multiply(avant([p[0], p[1], p[2] + dz])));
  const d = (R: number, z: number) => tour([[0, z], [R - 0.004, z], [R, z - 0.008], [R, z - 0.014]].reverse() as [number, number][], 30, 0), q = (c: string) => ({ ...M.peint(c), u: 0.25 });
  g(rond(r * 1.16, 0.05, 32, 0.014), M.sombre, 0); g(d(r, 0.038), q(J.blanc), 0); g(d(r * 0.72, 0.046), q(J.rouge), 0); g(d(r * 0.44, 0.054), q(J.blanc), 0); g(d(r * 0.2, 0.064), M.lueur("#ff3a18", 0.9), 0);
}
/** Œil : bague d'acier, verre rouge qui brille, iris. */
function oeil(m: Maille, p: V3, r = 0.15) {
  ajoute(m, tour([[r * 0.8, -0.05], [r * 1.25, -0.05], [r * 1.3, 0.02], [r * 1.12, 0.07], [r * 0.95, 0.07], [r * 0.9, 0.02]], 44, 0.01), M.chrome, avant(p));
  ajoute(m, rond(r * 0.95, 0.02, 36, 0), M.gomme, avant([p[0], p[1], p[2] - 0.02]));
  ajoute(m, tore(r * 0.62, r * 0.12, 36, 10), M.lueur("#ff2a10", 0.75), pose([p[0], p[1], p[2] + 0.015]));
  for (let i = 0; i < 6; i++) ajoute(m, boite(r * 0.07, r * 0.42, 0.012, 0.003, 1), M.sombre, pose([p[0], p[1], p[2] + 0.02], [0, 0, (i * Math.PI) / 3]).multiply(pose([0, r * 0.62, 0])));
  ajoute(m, boule(r * 0.36, 24, 16), M.lueur("#ff5226", 1), pose([p[0], p[1], p[2] + 0.005], [0, 0, 0], [1, 1, 0.55]));
}
/** Vérin : corps, tige chromée, chapes. */
function verin(m: Maille, a: V3, b: V3, r = 0.035) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), T = new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1));
  ajoute(m, rond(r, L * 0.56, 18, 0.008), M.sombre, T.clone().multiply(pose([0, L * 0.3, 0]))); ajoute(m, rond(r * 1.15, 0.03, 18, 0.006), M.laiton, T.clone().multiply(pose([0, L * 0.57, 0]))); ajoute(m, rond(r * 0.5, L * 0.5, 14, 0.004), M.chrome, T.clone().multiply(pose([0, L * 0.72, 0])));
  for (const y of [0, L]) ajoute(m, boule(r * 1.05, 14, 10), M.acier, T.clone().multiply(pose([0, y, 0])));
}
const cable = (m: Maille, pts: V3[], c: string = "#201a24", r = 0.016) => ajoute(m, tuyau(pts, r, 22, 7), { c, r: 0.6, p: "caoutchouc", u: 0 });
/** Tôle un peu cabossée : rien de neuf dans ce gymnase. */
const cabosse = (g: THREE.BufferGeometry, k = 0.008, f = 4.2, s = 0) => plie(g, (p) => { const n = bruit(p.x * f + s, p.y * f, p.z * f + s * 2); p.x += n * k; p.y += bruit(p.y * f + s, p.x * f, 7) * k; p.z += Math.min(0, bruit(p.x * f * 0.7 + 3 + s, p.y * f * 0.7, 2)) * k * 2.2; });

/** Trappe du ressort, la même sur tous, et le ressort derrière. */
function trappe(): Maille {
  const m = vide(), [x, y, z] = POINTS[4]!;
  ajoute(m, cabosse(boite(0.64, 0.68, 0.045, 0.014, 2, 8), 0.004), { ...M.peint(J.jaune, 0.38), u: 0.6 }, pose([x, y, z])); ajoute(m, boite(0.5, 0.54, 0.02, 0.008, 2), { ...M.peint(J.ocre, 0.4), u: 0.35 }, pose([x, y, z + 0.022]));
  for (const s of [-1, 1]) for (const t of [-1, 1]) vis(m, x + s * 0.285, y + t * 0.305, z + 0.028, 0.02);
  for (const t of [-1, 1]) { ajoute(m, rond(0.022, 0.14, 14, 0.005), M.acier, pose([x - 0.335, y + t * 0.2, z + 0.01])); ajoute(m, boite(0.12, 0.09, 0.014, 0.004, 1), M.acier, pose([x - 0.27, y + t * 0.2, z + 0.03])); }
  // bandes noires : zone à ne pas toucher
  for (let i = 0; i < 9; i++) ajoute(m, plaque([[-0.02, -0.03], [0.012, -0.03], [0.035, 0.03], [0.003, 0.03]], 0.004, 0.0005), M.peint(J.encre), pose([x - 0.21 + i * 0.052, y - 0.235, z + 0.034]));
  cocarde(m, [x, y + 0.03, z + 0.05], 0.15); ajoute(m, boite(0.05, 0.16, 0.05, 0.016, 2), M.sombre, pose([x + 0.25, y, z + 0.06])); ajoute(m, tuyau([[x + 0.25, y + 0.05, z + 0.07], [x + 0.25, y + 0.05, z + 0.12], [x + 0.25, y - 0.05, z + 0.12], [x + 0.25, y - 0.05, z + 0.07]], 0.011, 12, 8), M.chrome);
  return m;
}
function ressort(): Maille {
  const m = vide(), [x, y] = POINTS[4]!, z = 0.16;
  ajoute(m, helice(0.16, 0.46, 6, 0.028, 110, 7), { c: "#e2351a", r: 0.25, m: 0.3, e: 0.35, p: "lueur", u: 0 }, pose([x, y, z])); ajoute(m, rond(0.05, 0.56, 18, 0.01), M.chrome, pose([x, y, z]));
  for (const s of [-1, 1]) { ajoute(m, rond(0.21, 0.05, 30, 0.012), M.laiton, pose([x, y + s * 0.255, z])); ajoute(m, rond(0.08, 0.05, 20, 0.01), M.sombre, pose([x, y + s * 0.29, z])); }
  ajoute(m, boule(0.085, 24, 18), M.lueur("#ffb020", 1), pose([x, y, z]));
  return m;
}
/** Caisson ouvert au centre : fond noir, engrenages, lueur. Le corps de chaque automate se construit autour. */
function creux(m: Maille, prof = 0.4) {
  const [x, y, z] = POINTS[4]!, f = z - prof, N: Matiere = { c: "#14101a", r: 0.8, m: 0.2, p: "mat", u: 0 };
  ajoute(m, boite(0.7, 0.74, 0.03, 0.005, 1), N, pose([x, y, f])); for (const s of [-1, 1]) { ajoute(m, boite(0.03, 0.74, prof, 0.005, 1), N, pose([x + s * 0.345, y, f + prof / 2 - 0.02])); ajoute(m, boite(0.7, 0.03, prof, 0.005, 1), N, pose([x, y + s * 0.365, f + prof / 2 - 0.02])); }
  const [a, t] = roue(0.13, 12, 0.18, 0.28), [b, u] = roue(0.085, 9, 0.2, 0.3); ajoute(m, plaque(a!, 0.04, 0.006, [t!]), M.laiton, pose([x - 0.21, y + 0.2, f + 0.06])); ajoute(m, plaque(b!, 0.04, 0.006, [u!]), M.acier, pose([x + 0.22, y + 0.24, f + 0.06])); ajoute(m, plaque(a!, 0.04, 0.006, [t!]), M.acier, pose([x + 0.2, y - 0.22, f + 0.06])); ajoute(m, plaque(b!, 0.04, 0.006, [u!]), M.laiton, pose([x - 0.24, y - 0.16, f + 0.06]));
}
/** Cadre : façade percée au centre, faite d'un seul tenant. */
const facade = (w: number, h: number, y0: number, ep = 0.05) => { const [x, y] = POINTS[4]!; return plaque([[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]], ep, 0.012, [[[x - 0.34, y - 0.36], [x - 0.34, y + 0.36], [x + 0.34, y + 0.36], [x + 0.34, y - 0.36]]]); };
/** Dynamo sous le ventre : le point des jambes. */
function dynamo(m: Maille) {
  const [x, y, z] = POINTS[3]!; ajoute(m, rond(0.2, 0.34, 36, 0.03), M.peint(J.prune, 0.35), avant([x, y, z - 0.2])); for (let i = 0; i < 12; i++) ajoute(m, boite(0.03, 0.05, 0.28, 0.008, 1), M.sombre, pose([x, y, z - 0.2], [0, 0, (i * Math.PI) / 6]).multiply(pose([0, 0.205, 0])));
  ajoute(m, tour([[0.12, 0], [0.19, 0], [0.19, 0.035], [0.12, 0.035]], 36, 0.008), M.laiton, avant([x, y, z - 0.03])); cocarde(m, [x, y, z], 0.13); cable(m, [[x + 0.15, y + 0.12, z - 0.2], [x + 0.28, y + 0.25, z - 0.1], [x + 0.25, y + 0.45, z - 0.1]], J.rouge, 0.018); cable(m, [[x - 0.15, y + 0.12, z - 0.2], [x - 0.3, y + 0.2, z - 0.1], [x - 0.26, y + 0.45, z - 0.1]]);
}
/** Épaule et bras tendu jusqu'à la cocarde. `s` : -1 à gauche de l'image, 1 à droite. */
function epaule(m: Maille, s: number, c: string) {
  const [x, y, z] = POINTS[s < 0 ? 1 : 2]!; ajoute(m, boule(0.15, 28, 20), M.sombre, pose([s * 0.74, 1.98, 0])); ajoute(m, tore(0.15, 0.022, 32, 8), M.laiton, pose([s * 0.74, 1.98, 0], [0, Math.PI / 2, 0]));
  const L = Math.hypot(x - s * 0.74, y - 1.98), a = Math.atan2(y - 1.98, x - s * 0.74); ajoute(m, boite(L + 0.06, 0.13, 0.13, 0.025, 2), M.peint(c), pose([(s * 0.74 + x) / 2, (1.98 + y) / 2, 0], [0, 0, a])); for (const k of [-0.35, 0.35]) vis(m, (s * 0.74 + x) / 2 + k * L * Math.cos(a), (1.98 + y) / 2 + k * L * Math.sin(a), 0.07, 0.02);
  ajoute(m, rond(0.13, 0.26, 32, 0.02), M.sombre, avant([x, y, 0.02])); cocarde(m, [x, y, z], 0.135); verin(m, [s * 0.66, 1.68, 0.1], [x - s * 0.1, y - 0.14, 0.06], 0.032); cable(m, [[s * 0.62, 2.1, 0.12], [s * 0.86, 2.2, 0.16], [x, y + 0.2, 0.1], [x + s * 0.02, y + 0.1, 0.05]], J.rouge, 0.014);
}
/** Mèches d'une serpillière ou poils d'un balai, en nombre raisonnable. */
function poils(m: Maille, c: V3, w: number, d: number, h: number, nx: number, nz: number, mat: Matiere, mou = 0.03, r = 0.014) { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = (i / (nx - 1) - 0.5) * w, b = nz > 1 ? (k / (nz - 1) - 0.5) * d : 0, q = bruit(i * 3.1, k * 5.3, 1.7), s = bruit(i * 1.7, k * 2.9, 9.1); ajoute(m, tuyau([[c[0] + a, c[1], c[2] + b], [c[0] + a * 1.15 + q * mou, c[1] - h * 0.5, c[2] + b * 1.2 + s * mou], [c[0] + a * 1.35 + q * mou * 2.5, c[1] - h * (0.92 + 0.12 * s), c[2] + b * 1.5 + s * mou * 2]], (t) => r * (1 - t * 0.45), 3, 4, false), { ...mat, c: `#${new THREE.Color(mat.c).offsetHSL(0, 0, q * 0.05).getHexString()}` }); } }

// ───── La Sonnerie : réveil à deux cloches, casier, balai et serpillière ─────
function sonnerie(): Jeu {
  const head = vide(), body = vide(), armL = vide(), armR = vide(), legs = vide(), [, hy] = POINTS[0]!;
  // tête : boîtier laqué, lunette chromée, cadran, aiguilles, l'œil au centre
  ajoute(head, tour([[0, -0.19], [0.36, -0.19], [0.44, -0.12], [0.46, 0.02], [0.44, 0.14], [0.4, 0.17], [0.37, 0.17]], 52, 0.02), M.peint(J.rouge, 0.24), avant([0, hy, 0.1]));
  ajoute(head, tour([[0.34, 0], [0.42, 0], [0.435, 0.035], [0.4, 0.07], [0.35, 0.055]], 64, 0.008), M.chrome, avant([0, hy, 0.25])); ajoute(head, rond(0.36, 0.02, 64, 0.004), { ...M.peint("#f3e8c8", 0.5), u: 0 }, avant([0, hy, 0.255]));
  for (let i = 0; i < 60; i++) { const gros = i % 5 === 0; ajoute(head, boite(gros ? 0.018 : 0.006, gros ? 0.055 : 0.022, 0.008, 0.002, 1), M.peint(J.encre), pose([0, hy, 0.268], [0, 0, (-i * Math.PI) / 30]).multiply(pose([0, gros ? 0.305 : 0.322, 0]))); }
  for (const [a, l, w, c] of [[-0.85, 0.22, 0.03, J.encre], [1.0, 0.3, 0.022, J.encre], [2.7, 0.31, 0.008, J.rouge]] as const) ajoute(head, plaque([[-w, -0.05], [w, -0.05], [w * 0.5, l], [0, l + 0.02], [-w * 0.5, l]], 0.01, 0.002), M.peint(c), pose([0, hy, 0.285], [0, 0, -a]));
  oeil(head, [0, hy, 0.31], 0.115);
  for (const s of [-1, 1]) {
    const T = pose([s * 0.29, hy + 0.5, 0.08], [0, 0, -s * 0.5]); ajoute(head, tour([[0, 0.2], [0.1, 0.185], [0.19, 0.11], [0.225, 0], [0.24, -0.03], [0.215, -0.03], [0.17, 0.09], [0, 0.16]], 48, 0.008), { ...M.laiton, r: 0.18 }, T.clone().multiply(pose([0, 0.02, 0]))); ajoute(head, rond(0.03, 0.1, 16, 0.008), M.sombre, T.clone().multiply(pose([0, 0.23, 0]))); ajoute(head, boule(0.035, 16, 12), M.peint(J.rouge, 0.3), T.clone().multiply(pose([0, 0.29, 0]))); ajoute(head, rond(0.02, 0.22, 14, 0.004), M.acier, T.clone().multiply(pose([0, -0.06, 0])));
  }
  ajoute(head, rond(0.014, 0.2, 12, 0.003), M.acier, pose([0, hy + 0.52, 0.08])); ajoute(head, rond(0.05, 0.16, 20, 0.02), M.sombre, pose([0, hy + 0.63, 0.08], [0, 0, Math.PI / 2]));
  ajoute(head, tuyau([[-0.2, hy + 0.72, 0.08], [-0.16, hy + 0.86, 0.08], [0, hy + 0.92, 0.08], [0.16, hy + 0.86, 0.08], [0.2, hy + 0.72, 0.08]], 0.02, 30, 10), M.chrome);
  for (const s of [-1, 1]) { const T = pose([s * 0.15, hy - 0.02, -0.11], [Math.PI / 2, 0, 0]); ajoute(head, rond(0.05, 0.03, 18, 0.006), M.laiton, T); ajoute(head, boite(0.09, 0.02, 0.016, 0.006, 1), M.laiton, pose([s * 0.15, hy - 0.02, -0.14])); }
  for (let i = 0; i < 5; i++) ajoute(head, tore(0.12 - (i % 2) * 0.01, 0.034, 30, 10), M.gomme, pose([0, 2.27 + i * 0.045, 0.02], [Math.PI / 2, 0, 0])); ajoute(head, rond(0.16, 0.05, 32, 0.012), M.laiton, pose([0, 2.245, 0.02]));
  // corps : casier de vestiaire
  ajoute(body, cabosse(boite(1.34, 1.24, 0.5, 0.03, 2, 10), 0.01, 3, 4), M.peint(J.jade, 0.36), pose([0, 1.6, -0.06])); creux(body, 0.36);
  ajoute(body, facade(1.36, 1.26, 0.97, 0.07), M.peint(J.jade, 0.34), pose([0, 0, 0.24]));
  for (const s of [-1, 1]) {
    // portes en relief, ouïes d'aération, poignée, porte-nom
    ajoute(body, plaque([[s * 0.37, 1.02], [s * 0.64, 1.02], [s * 0.64, 2.16], [s * 0.37, 2.16]].sort(() => 0) as [number, number][], 0.025, 0.008), M.peint(J.jade, 0.3), pose([0, 0, 0.283]));
    for (let i = 0; i < 4; i++) { ajoute(body, boite(0.17, 0.022, 0.03, 0.009, 2), M.peint(J.jade, 0.32), pose([s * 0.505, 2.1 - i * 0.05, 0.3], [0.6, 0, 0])); ajoute(body, boite(0.17, 0.01, 0.004, 0.001, 1), M.gomme, pose([s * 0.505, 2.08 - i * 0.05, 0.297])); ajoute(body, boite(0.17, 0.022, 0.03, 0.009, 2), M.peint(J.jade, 0.32), pose([s * 0.505, 1.24 - i * 0.05, 0.3], [0.6, 0, 0])); ajoute(body, boite(0.17, 0.01, 0.004, 0.001, 1), M.gomme, pose([s * 0.505, 1.22 - i * 0.05, 0.297])); }
    ajoute(body, boite(0.12, 0.06, 0.012, 0.004, 1), M.laiton, pose([s * 0.505, 1.84, 0.3])); ajoute(body, boite(0.1, 0.042, 0.006, 0.002, 1), M.peint(J.blanc, 0.7), pose([s * 0.505, 1.84, 0.306]));
    ajoute(body, tuyau([[s * 0.42, 1.68, 0.29], [s * 0.42, 1.68, 0.34], [s * 0.42, 1.52, 0.34], [s * 0.42, 1.52, 0.29]], 0.012, 14, 8), M.chrome); ajoute(body, rond(0.05, 0.03, 22, 0.006), M.sombre, avant([s * 0.56, 1.58, 0.31])); ajoute(body, rond(0.032, 0.04, 20, 0.006), M.chrome, avant([s * 0.56, 1.58, 0.33]));
    for (const y of [1.03, 2.16]) vis(body, s * 0.655, y, 0.278, 0.014);
  }
  ajoute(body, cabosse(boite(1.44, 0.07, 0.66, 0.025, 2, 6), 0.006), M.peint(J.fonce, 0.38), pose([0, 2.22, 0])); ajoute(body, boite(1.4, 0.06, 0.62, 0.02, 2), M.peint(J.fonce, 0.38), pose([0, 0.95, 0]));
  // ce que les élèves y ont laissé
  ajoute(body, plaque([[0, 0], [0.15, 0.01], [0.145, 0.1], [0.003, 0.095]], 0.003, 0.0005), M.mat(J.blanc), pose([0.43, 1.37, 0.303], [0, 0, 0.12])); ajoute(body, plaque(cercle(0.045, 20), 0.003, 0.0005), M.mat(J.jaune), pose([-0.55, 1.42, 0.303])); ajoute(body, plaque(cercle(0.04, 5), 0.003, 0.0005), M.mat(J.rouge), pose([-0.46, 1.37, 0.304], [0, 0, 0.4]));
  // bras gauche : balai-brosse. Bras droit : serpillière et seau
  epaule(armL, -1, J.encre); epaule(armR, 1, J.encre);
  const bx = -1.06, cx = 1.06; ajoute(armL, rond(0.026, 1.55, 16, 0.01), M.bois(J.kraft), pose([bx - 0.02, 1.42, 0.02], [0, 0, 0.03])); ajoute(armL, rond(0.034, 0.1, 16, 0.01), M.peint(J.rouge), pose([bx - 0.045, 2.18, 0.02])); ajoute(armL, boite(0.46, 0.08, 0.17, 0.022, 2), M.bois(J.noyer, "X"), pose([bx, 0.62, 0.02])); for (const y of [0.78, 1.0]) ajoute(armL, tore(0.032, 0.008, 18, 6), M.acier, pose([bx, y, 0.02], [Math.PI / 2, 0, 0])); poils(armL, [bx, 0.59, 0.02], 0.4, 0.12, 0.2, 15, 4, { c: J.rouge, r: 0.7, p: "mat", u: 0 }, 0.012, 0.013);
  ajoute(armR, rond(0.026, 1.5, 16, 0.01), M.bois(J.kraft), pose([cx + 0.02, 1.45, 0.02], [0, 0, -0.03])); ajoute(armR, boite(0.3, 0.07, 0.1, 0.02, 2), M.acier, pose([cx, 0.74, 0.02])); ajoute(armR, rond(0.05, 0.1, 18, 0.012), M.sombre, pose([cx, 0.8, 0.02])); poils(armR, [cx, 0.72, 0.02], 0.27, 0.08, 0.36, 12, 4, { c: J.blanc, r: 0.95, p: "tissu", u: 0 }, 0.05, 0.02);
  // jambes : pieds de table, bottes
  for (const s of [-1, 1]) { ajoute(legs, boite(0.12, 0.72, 0.12, 0.02, 2), M.bois(J.bois), pose([s * 0.47, 0.6, 0], [0, 0, s * 0.06])); ajoute(legs, boite(0.16, 0.09, 0.16, 0.012, 2), M.sombre, pose([s * 0.45, 0.9, 0])); ajoute(legs, tour([[0, 0], [0.13, 0], [0.135, 0.05], [0.12, 0.08], [0.105, 0.2], [0.115, 0.3], [0.1, 0.31], [0, 0.31]], 28, 0.012), { c: J.rouge, r: 0.3, p: "caoutchouc", u: 0.3 }, pose([s * 0.5, 0, 0])); ajoute(legs, boite(0.2, 0.12, 0.3, 0.055, 3), { c: J.rouge, r: 0.3, p: "caoutchouc", u: 0.3 }, pose([s * 0.5, 0.075, 0.1])); ajoute(legs, boite(0.23, 0.035, 0.36, 0.015, 2), M.gomme, pose([s * 0.5, 0.018, 0.085])); verin(legs, [s * 0.34, 0.92, 0.14], [s * 0.49, 0.42, 0.1], 0.028); }
  ajoute(legs, boite(0.94, 0.07, 0.08, 0.015, 2), M.peint(J.encre), pose([0, 0.6, -0.02])); dynamo(legs);
  return { tete: { m: head, pivot: [0, 2.24, 0.02] }, "bras-g": { m: armL, pivot: [-0.74, 1.98, 0] }, "bras-d": { m: armR, pivot: [0.74, 1.98, 0] }, jambes: { m: legs, pivot: [0, 0.95, 0] }, corps: { m: body, pivot: [0, 0.95, 0] }, trappe: { m: trappe(), pivot: [-0.335, 1.6, 0.36], avec: ["corps"] }, ressort: { m: ressort(), pivot: [0, 1.6, 0.16], avec: ["corps"] } };
}

/** Botte ou pied de série, sous une jambe. */
const roulette = (m: Maille, x: number, z = 0.02) => { ajoute(m, tore(0.1, 0.045, 26, 10), { c: J.rouge, r: 0.4, p: "caoutchouc", u: 0.3 }, pose([x, 0.145, z], [0, Math.PI / 2, 0])); ajoute(m, rond(0.07, 0.07, 22, 0.01), M.laiton, pose([x, 0.145, z], [0, 0, Math.PI / 2])); for (const s of [-1, 1]) ajoute(m, boite(0.02, 0.2, 0.08, 0.008, 1), M.sombre, pose([x + s * 0.06, 0.24, z])); ajoute(m, boite(0.16, 0.05, 0.14, 0.015, 2), M.sombre, pose([x, 0.35, z])); };
const pieces = (head: Maille, armL: Maille, armR: Maille, legs: Maille, body: Maille): Jeu => ({ tete: { m: head, pivot: [0, 2.24, 0.02] }, "bras-g": { m: armL, pivot: [-0.74, 1.98, 0] }, "bras-d": { m: armR, pivot: [0.74, 1.98, 0] }, jambes: { m: legs, pivot: [0, 0.95, 0] }, corps: { m: body, pivot: [0, 0.95, 0] }, trappe: { m: trappe(), pivot: [-0.335, 1.6, 0.36], avec: ["corps"] }, ressort: { m: ressort(), pivot: [0, 1.6, 0.16], avec: ["corps"] } });
const col = (m: Maille) => { for (let i = 0; i < 4; i++) ajoute(m, tore(0.12 - (i % 2) * 0.01, 0.034, 26, 8), M.gomme, pose([0, 2.27 + i * 0.045, 0.02], [Math.PI / 2, 0, 0])); ajoute(m, rond(0.16, 0.05, 30, 0.012), M.laiton, pose([0, 2.245, 0.02])); };

// ───── La Mappemonde : globe de classe, pupitre, règles pliantes ─────
function mappemonde(): Jeu {
  const head = vide(), body = vide(), armL = vide(), armR = vide(), legs = vide(), hy = 2.78; col(head);
  // le globe, ses terres en relief (inventées), son arc de laiton
  const R = 0.42, terre = (x: number, y: number, z: number) => bruit(x * 3.1 + 11, y * 3.1 + 4, z * 3.1 + 7) + 0.5 * bruit(x * 7 + 3, y * 7, z * 7 + 5) - 0.1;
  { const b = boule(R, 60, 40), P = b.getAttribute("position"), N = b.getAttribute("normal"); for (let i = 0; i < P.count; i++) { const t = terre(N.getX(i), N.getY(i), N.getZ(i)), h = R + Math.max(0, Math.min(0.016, t * 0.12)); P.setXYZ(i, N.getX(i) * h, N.getY(i) * h, N.getZ(i) * h); }
    const k0 = head.pos.length / 3; ajoute(head, b, { ...M.peint("#12586b", 0.28), u: 0 }, pose([0, hy, 0.02], [0.2, 0.4, -0.38])); const sable = new THREE.Color("#dcc08a").convertLinearToSRGB(), vert = new THREE.Color("#7c9a4a").convertLinearToSRGB(); for (let i = 0; i < P.count; i++) { const t = terre(N.getX(i), N.getY(i), N.getZ(i)); if (t > 0.02) { const c = t > 0.3 ? vert : sable; head.col.splice((k0 + i) * 4, 3, c.r, c.g, c.b); head.mat[(k0 + i) * 4] = 0.7; } } }
  ajoute(head, tuyau(Array.from({ length: 25 }, (_, i): V3 => { const a = -1.9 + (i / 24) * 3.8; return [Math.cos(a) * 0.5 * (i % 1 ? 1 : 1), Math.sin(a) * 0.5, 0]; }), 0.024, 48, 8), { ...M.laiton, r: 0.2 }, pose([0, hy, 0.02], [0, 0.35, Math.PI - 0.38]));
  for (const s of [-1, 1]) { const a = Math.PI / 2 - 0.38; ajoute(head, rond(0.03, 0.14, 16, 0.01), M.laiton, pose([Math.cos(a) * 0.47 * s, hy + Math.sin(a) * 0.47 * s, 0.02], [0, 0, a - Math.PI / 2])); ajoute(head, boule(0.04, 16, 12), M.peint(J.rouge, 0.3), pose([Math.cos(a) * 0.55 * s, hy + Math.sin(a) * 0.55 * s, 0.02])); }
  ajoute(head, rond(0.2, 0.12, 40, 0.02), M.sombre, avant([0, hy - 0.04, 0.38])); oeil(head, [0, hy - 0.04, 0.46], 0.14); ajoute(head, rond(0.05, 0.24, 18, 0.01), M.laiton, pose([0, 2.36, 0]));
  // pupitre à tiroirs, plateau incliné rouge
  ajoute(body, boite(1.3, 1.16, 0.5, 0.03, 2), M.bois(J.noyer, "Y"), pose([0, 1.56, -0.06])); creux(body, 0.36); ajoute(body, facade(1.32, 1.2, 0.97, 0.07), M.bois(J.bois, "Y"), pose([0, 0, 0.24]));
  ajoute(body, cabosse(boite(1.52, 0.09, 0.78, 0.03, 2, 6), 0.005), M.peint(J.rouge, 0.32), pose([0, 2.2, 0.04], [0.1, 0, 0])); ajoute(body, boite(1.5, 0.04, 0.05, 0.015, 2), M.laiton, pose([0, 2.18, 0.44], [0.1, 0, 0]));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = 2.0 - i * 0.36; ajoute(body, boite(0.25, 0.31, 0.04, 0.012, 2), M.bois(i % 2 ? "#96602f" : J.bois, "X"), pose([s * 0.505, y, 0.29])); ajoute(body, tuyau([[s * 0.505 - 0.05, y, 0.31], [s * 0.505 - 0.05, y - 0.01, 0.35], [s * 0.505 + 0.05, y - 0.01, 0.35], [s * 0.505 + 0.05, y, 0.31]], 0.01, 12, 7), M.laiton); for (const t of [-1, 1]) vis(body, s * 0.505 + t * 0.1, y + 0.12, 0.312, 0.01); }
  for (let i = 0; i < 3; i++) ajoute(body, boite(0.3 - i * 0.03, 0.055, 0.22, 0.008, 1), M.mat([J.jade, J.jaune, "#2b4a80"][i]!), pose([0.5, 2.29 + i * 0.057, 0], [0.1, 0.2 * i - 0.1, 0])); ajoute(body, rond(0.05, 0.12, 20, 0.01), M.peint("#2b4a80", 0.2), pose([-0.52, 2.3, 0.12])); ajoute(body, rond(0.03, 0.03, 16, 0.005), M.laiton, pose([-0.52, 2.37, 0.12]));
  // règles pliantes et compas
  for (const [m, s] of [[armL, -1], [armR, 1]] as const) { epaule(m, s, J.brique); const x = s * 1.06; for (const [y0, y1, dx] of [[1.66, 1.12, 0.05], [1.18, 0.66, -0.04]] as const) { ajoute(m, boite(0.15, y0 - y1 + 0.12, 0.035, 0.01, 2), { ...M.peint("#e7cf8a", 0.5), u: 0.5 }, pose([x + s * dx, (y0 + y1) / 2, 0.02], [0, 0, s * dx * 2])); for (let i = 0; i < 16; i++) ajoute(m, boite(i % 5 ? 0.03 : 0.06, 0.006, 0.004, 0.001, 1), M.gomme, pose([x + s * dx + 0.05 - (i % 5 ? 0.0 : 0.015), y0 + 0.02 - i * 0.035, 0.04], [0, 0, s * dx * 2])); } for (const y of [1.68, 1.15, 0.62]) ajoute(m, rond(0.05, 0.07, 22, 0.01), M.laiton, avant([x + s * 0.01, y, 0.03])); for (const t of [-1, 1]) { ajoute(m, tuyau([[x, 0.62, 0.02], [x + t * 0.11, 0.42, 0.03], [x + t * 0.07, 0.18, 0.05]], (q) => 0.03 * (1 - q * 0.75), 12, 8), M.chrome); } }
  for (const s of [-1, 1]) { ajoute(legs, boite(0.1, 0.62, 0.1, 0.015, 2), M.bois(J.noyer), pose([s * 0.5, 0.66, 0])); roulette(legs, s * 0.5); verin(legs, [s * 0.34, 0.92, 0.14], [s * 0.49, 0.44, 0.08], 0.028); } ajoute(legs, boite(1.06, 0.08, 0.08, 0.015, 2), M.peint(J.rouge), pose([0, 0.62, -0.02])); dynamo(legs);
  return pieces(head, armL, armR, legs, body);
}
// ───── Le Tableau noir : lampe de bureau, ardoise, équerres, chevalet ─────
function tableau(): Jeu {
  const head = vide(), body = vide(), armL = vide(), armR = vide(), legs = vide(), hy = 2.74; col(head);
  verin(head, [0, 2.4, 0.02], [-0.12, 2.62, -0.16], 0.03); ajoute(head, tour([[0.05, -0.34], [0.09, -0.34], [0.13, -0.2], [0.22, -0.12], [0.44, 0.14], [0.45, 0.17], [0.42, 0.17], [0.2, -0.09], [0, -0.14]], 56, 0.014), M.peint(J.rouge, 0.22), avant([0, hy, 0.14])); ajoute(head, tore(0.437, 0.016, 56, 8), M.chrome, pose([0, hy, 0.305]));
  ajoute(head, tour([[0.2, 0], [0.4, 0.2], [0.39, 0.2], [0.19, 0.01]].reverse() as [number, number][], 48, 0), { ...M.peint("#f5e6c0", 0.3), e: 0.022, p: "lueur", u: 0 }, avant([0, hy, 0.09])); oeil(head, [0, hy, 0.2], 0.16); ajoute(head, rond(0.03, 0.1, 16, 0.008), M.laiton, pose([0, hy + 0.2, -0.05])); for (let i = 0; i < 6; i++) ajoute(head, boite(0.014, 0.1, 0.03, 0.005, 1), M.gomme, avant([0, hy, -0.13]).multiply(pose([0, 0, 0], [0, (i * Math.PI) / 3, 0])).multiply(pose([0.135, 0, 0])));
  cable(head, [[0, hy, -0.2], [0.14, hy - 0.16, -0.26], [0.1, 2.34, -0.14]], J.encre, 0.016);
  // ardoise encadrée, craies, dessins
  ajoute(body, boite(1.46, 1.18, 0.44, 0.02, 2), M.bois(J.noyer, "X"), pose([0, 1.6, -0.08])); creux(body, 0.36); ajoute(body, facade(1.5, 1.22, 0.99, 0.05), { ...M.peint("#1c2b27", 0.8), p: "mat", u: 0.2 }, pose([0, 0, 0.245]));
  for (const [w, h, x, y] of [[1.66, 0.11, 0, 2.2], [1.66, 0.11, 0, 1.0], [0.11, 1.3, -0.78, 1.6], [0.11, 1.3, 0.78, 1.6]] as const) ajoute(body, boite(w, h, 0.12, 0.02, 2), M.bois(J.bois, w > h ? "X" : "Y"), pose([x, y, 0.25])); for (const x of [-0.78, 0.78]) for (const y of [2.2, 1.0]) { ajoute(body, boite(0.17, 0.17, 0.02, 0.006, 1), M.laiton, pose([x, y, 0.315])); vis(body, x, y, 0.325, 0.016); }
  const craie: Matiere = { c: "#f2efe4", r: 1, p: "mat", u: 0 }, trait = (pts: [number, number][], c: Matiere = craie, r = 0.006) => ajoute(body, tuyau(pts.map(([x, y]): V3 => [x, y, 0.272]), r, 26, 4, false), c); trait([[-0.68, 1.9], [-0.56, 2.09], [-0.44, 1.9], [-0.68, 1.9]]); trait(Array.from({ length: 14 }, (_, i): [number, number] => [0.56 + 0.09 * Math.cos(i / 2.07), 1.98 + 0.09 * Math.sin(i / 2.07)]), { ...craie, c: "#f0b93a" }); trait([[-0.68, 1.16], [-0.6, 1.36], [-0.52, 1.24], [-0.43, 1.42]], { ...craie, c: "#e66a4a" }); for (let i = 0; i < 4; i++) trait([[0.46, 1.42 - i * 0.07], [0.58, 1.425 - i * 0.07], [0.68 - (i % 2) * 0.06, 1.42 - i * 0.07]], craie, 0.004); for (let i = 0; i < 5; i++) trait([[-0.66 + i * 0.045, 1.52], [-0.66 + i * 0.045, 1.62]], craie, 0.005); trait([[-0.68, 1.53], [-0.44, 1.61]], craie, 0.005);
  ajoute(body, boite(1.5, 0.035, 0.14, 0.01, 2), M.bois(J.bois, "X"), pose([0, 0.96, 0.33])); for (const [x, c] of [[-0.5, J.blanc], [-0.4, J.jaune], [0.45, J.blanc]] as const) ajoute(body, rond(0.014, 0.08, 10, 0.003), M.mat(c), pose([x, 0.99, 0.36], [0, 0.3, Math.PI / 2])); ajoute(body, boite(0.17, 0.05, 0.08, 0.012, 2), M.bois(J.kraft, "X"), pose([0.24, 1.005, 0.35]));
  for (const [m, s] of [[armL, -1], [armR, 1]] as const) { epaule(m, s, J.encre); const x = s * 1.06, t = (k: number): [number, number][] => [[x - s * 0.13 + s * 0.05 * k, 1.5 - 0.17 * k], [x + s * 0.34 - s * 0.14 * k, 0.5 + 0.07 * k], [x - s * 0.13 + s * 0.05 * k, 0.5 + 0.07 * k]], sens = (c: [number, number][]) => (s > 0 ? c.reverse() : c); ajoute(m, plaque(sens(t(0)), 0.05, 0.01, [sens(t(1)).reverse()]), M.peint(J.jade, 0.28), pose([0, 0, 0.02])); for (let i = 0; i < 12; i++) ajoute(m, boite(i % 4 ? 0.025 : 0.045, 0.006, 0.004, 0.001, 1), M.peint(J.blanc), pose([x - s * (0.11 - (i % 4 ? 0 : 0.01)), 0.58 + i * 0.06, 0.047])); ajoute(m, rond(0.04, 0.09, 20, 0.01), M.laiton, avant([x - s * 0.07, 1.5, 0.03])); ajoute(m, boite(0.09, 0.3, 0.07, 0.015, 2), M.sombre, pose([x - s * 0.06, 1.58, 0])); }
  for (const s of [-1, 1]) { ajoute(legs, boite(0.11, 1.0, 0.09, 0.015, 2), M.bois(J.bois), pose([s * 0.53, 0.5, 0.03], [0, 0, s * 0.16])); ajoute(legs, boite(0.15, 0.06, 0.16, 0.015, 2), M.gomme, pose([s * 0.61, 0.03, 0.04])); } ajoute(legs, boite(0.1, 0.96, 0.08, 0.015, 2), M.bois(J.noyer), pose([0, 0.5, -0.36], [0.3, 0, 0])); ajoute(legs, boite(1.1, 0.08, 0.06, 0.012, 2), M.bois(J.noyer, "X"), pose([0, 0.44, -0.02])); for (const s of [-1, 1]) vis(legs, s * 0.53, 0.44, 0.08, 0.022); ajoute(legs, tore(0.05, 0.012, 20, 7), M.laiton, pose([0.3, 0.38, 0.04])); dynamo(legs);
  return pieces(head, armL, armR, legs, body);
}
// ───── La Fanfare : caisse claire et cymbale, accordéon, trompettes, pupitres ─────
function fanfare(): Jeu {
  const head = vide(), body = vide(), armL = vide(), armR = vide(), legs = vide(), hy = 2.72; col(head);
  ajoute(head, rond(0.43, 0.44, 64, 0.01), M.peint(J.rouge, 0.2), pose([0, hy, 0])); for (const s of [-1, 1]) { ajoute(head, rond(0.455, 0.07, 64, 0.014), M.chrome, pose([0, hy + s * 0.21, 0])); ajoute(head, rond(0.43, 0.02, 56, 0.006), M.mat(J.blanc), pose([0, hy + s * 0.25, 0])); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.31, b = a + Math.PI / 10, q = 0.455; for (const [u, v] of [[a, b], [b, a + Math.PI / 5]] as const) ajoute(head, tuyau([[Math.sin(u) * q, hy + (u === a ? 0.18 : -0.18), Math.cos(u) * q], [Math.sin(v) * q, hy + (u === a ? -0.18 : 0.18), Math.cos(v) * q]], 0.01, 4, 6), M.mat(J.jaune)); ajoute(head, boite(0.04, 0.1, 0.03, 0.01, 1), M.laiton, pose([Math.sin(a) * 0.47, hy + 0.12, Math.cos(a) * 0.47], [0, a, 0])); }
  ajoute(head, rond(0.19, 0.1, 40, 0.02), M.sombre, avant([0, hy, 0.43])); oeil(head, [0, hy, 0.5], 0.13); ajoute(head, rond(0.014, 0.42, 12, 0.003), M.chrome, pose([0, hy + 0.44, 0])); const cy = tour([[0, 0.06], [0.07, 0.055], [0.1, 0.03], [0.3, 0.008], [0.5, -0.02], [0.5, -0.026], [0.1, 0.02], [0, 0.045]], 64, 0.004); ajoute(head, cy, { ...M.laiton, r: 0.2 }, pose([0, hy + 0.5, 0], [0.1, 0, 0.09])); ajoute(head, cy, { ...M.laiton, r: 0.2 }, pose([0, hy + 0.6, 0], [Math.PI + 0.1, 0, 0.09])); ajoute(head, boule(0.03, 14, 10), M.peint(J.rouge), pose([0, hy + 0.67, 0]));
  // accordéon : deux caissons, soufflet plissé
  creux(body, 0.36); ajoute(body, boite(1.1, 1.14, 0.1, 0.02, 1), M.peint(J.encre), pose([0, 1.6, -0.28]));
  for (let i = 0; i < 10; i++) { const x = -0.4 + i * 0.0889, c = i % 2 ? J.brique : J.prune, haut = Math.abs(x) < 0.35; for (const t of haut ? [-1, 1] : [0]) { const h = haut ? 0.25 : 1.22, y = 1.6 + t * 0.487; for (const k of [-1, 1]) ajoute(body, boite(0.062, h, 0.5, 0.014, 2), { ...M.peint(c, 0.55), p: "tissu" }, pose([x + k * 0.02, y, 0.02], [0, k * 0.1, 0])); ajoute(body, boite(0.016, h + 0.015, 0.54, 0.006, 1), M.laiton, pose([x + 0.044, y, 0.02])); } } ajoute(body, facade(0.84, 0.82, 1.19, 0.05), M.peint(J.encre, 0.3), pose([0, 0, 0.27]));
  for (const s of [-1, 1]) { ajoute(body, cabosse(boite(0.26, 1.28, 0.62, 0.05, 3, 4), 0.003), M.peint(J.jade, 0.16), pose([s * 0.56, 1.6, 0])); ajoute(body, plaque([[-0.08, -0.5], [0.08, -0.5], [0.08, 0.5], [-0.08, 0.5]], 0.014, 0.004), M.laiton, pose([s * 0.56, 1.6, 0.315])); for (let i = 0; i < 8; i++) for (const t of s < 0 ? [-1, 0, 1] : [-0.5, 0.5]) ajoute(body, s < 0 ? boule(0.018, 12, 8) : boite(0.07, 0.085, 0.03, 0.012, 2), i % 3 === 1 && s > 0 ? M.peint(J.encre, 0.2) : M.peint(J.blanc, 0.18), pose([s * 0.56 + t * (s < 0 ? 0.05 : 0.076), 2.0 - i * 0.115, 0.33])); } ajoute(body, tuyau([[-0.62, 2.22, -0.05], [-0.4, 2.3, -0.12], [0.4, 2.3, -0.12], [0.62, 2.22, -0.05]], 0.03, 20, 8), { c: "#4a2716", r: 0.6, p: "caoutchouc", u: 0.2 });
  for (const [m, s] of [[armL, -1], [armR, 1]] as const) { epaule(m, s, J.encre); const x = s * 1.06, L: Matiere = { ...M.laiton, c: "#d8a034", r: 0.14 }; ajoute(m, tour([[0, 0.02], [0.07, 0.03], [0.1, 0.12], [0.03, 0.5], [0.026, 0.95], [0.018, 0.95], [0.02, 0.5], [0.09, 0.12], [0.235, 0.0], [0.24, -0.012], [0.25, -0.005], [0.12, 0.1], [0.045, 0.3], [0.034, 0.95]].slice(7) as [number, number][], 44, 0.004), L, pose([x, 0.56, 0.06])); ajoute(m, tour([[0, 0.12], [0.06, 0.1], [0.2, 0.01], [0.235, 0]], 40, 0), { c: "#2a1a10", r: 0.4, m: 0.6, p: "mat", u: 0 }, pose([x, 0.552, 0.06], [Math.PI, 0, 0], [1, 0.3, 1])); ajoute(m, tuyau([[x, 1.5, 0.06], [x + s * 0.02, 1.56, 0.06], [x + s * 0.12, 1.5, 0.06], [x + s * 0.13, 1.1, 0.06], [x + s * 0.08, 0.98, 0.06], [x + s * 0.03, 1.1, 0.06], [x + s * 0.03, 1.4, 0.06]], 0.022, 44, 9), L); for (let i = 0; i < 3; i++) { ajoute(m, rond(0.03, 0.2, 18, 0.006), L, avant([x + s * 0.075, 1.36 - i * 0.075, 0.1])); ajoute(m, rond(0.018, 0.07, 14, 0.005), M.peint(J.blanc, 0.2), avant([x + s * 0.075, 1.36 - i * 0.075, 0.22])); } }
  for (const s of [-1, 1]) { ajoute(legs, rond(0.035, 0.66, 18, 0.008), M.chrome, pose([s * 0.46, 0.62, 0])); ajoute(legs, rond(0.05, 0.08, 18, 0.01), M.sombre, pose([s * 0.46, 0.5, 0])); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; ajoute(legs, tuyau([[s * 0.46, 0.34, 0], [s * 0.46 + Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12], [s * 0.46 + Math.cos(a) * 0.22, 0.02, Math.sin(a) * 0.22]], 0.02, 10, 8), M.chrome); ajoute(legs, boule(0.032, 12, 8), M.gomme, pose([s * 0.46 + Math.cos(a) * 0.22, 0.03, Math.sin(a) * 0.22])); } verin(legs, [s * 0.3, 0.92, 0.14], [s * 0.45, 0.46, 0.05], 0.026); } ajoute(legs, boite(1.0, 0.08, 0.08, 0.015, 2), M.peint(J.rouge), pose([0, 0.66, -0.02])); ajoute(legs, boite(1.12, 0.07, 0.5, 0.02, 2), M.peint(J.encre), pose([0, 0.96, -0.02])); dynamo(legs);
  return pieces(head, armL, armR, legs, body);
}
void joint; void rot; void allege; void sculpte; void sdf;
export const AUTOMATES: (() => Jeu)[] = [mappemonde, sonnerie, tableau, fanfare];
