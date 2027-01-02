/** Trois lieux en plein air : la crête du relais, le rempart de nuit, la cour du voile. Mètres ; les candidats sont autour de l'origine. */
import { ajoute, boite, boule, pan, pose, rond, sdf, tore, tour, tuyau, vide, type Champ, type Maille, type V3 } from "../maille";
import type { PlanLampe } from "../lumiere";
import type { Jeu } from "../paquet";
import { P, arche, cordelette, embleme, frise, ruche } from "./archi";
import { cordage, hasard, rive, roche, touffe, tourLointaine } from "./champ";
import { ampoule, cuis, email, pot, sansTrou, tambour, toile, voute } from "./kit";
import { T, bois, corde, grain, lueur, mat, peinte, separe, taille } from "./outils";

const S = sdf; void S;
// ───── la crête : on y court vers nous, le soleil dans le dos ─────
export const AUBE2: PlanLampe = { p: [-13, 21, -24], vers: [0, 0, 0.5], c: [1, 0.78, 0.5], force: 7800, angle: 0.3, doux: 0.15 };
function crete(): Maille {
  const m = vide(), r = hasard(21), F: Champ = (x, y, z) => { const c = Math.sin(z * 0.16) * (z < -4 ? (z + 4) * 0.28 : 0), sol = z < -3 ? (z + 3) * 0.16 : 0, l = 2.5 + 0.35 * Math.sin(z * 0.9) + 0.2 * Math.sin(z * 2.3 + 1), n = grain(x, y, z, 0.7) * 0.5, d = Math.abs(x - c) - l - Math.max(0, sol - y) * 0.42; return Math.max(y - sol + 0.02 * Math.sin(x * 3) * Math.sin(z * 2) + Math.max(0, d + 0.5) * 0.4, d + n * 0.6, -y - 8) * 0.6; };
  peinte(m, taille(F, [-13, -8, -26], [9, 0.5, 9], 0.3, 7200), undefined, (p, n) => { const c = Math.sin(p[2] * 0.16) * (p[2] < -4 ? (p[2] + 4) * 0.28 : 0), q = roche(0.5, 0.6)(p, n); return Math.abs(p[0] - c) < 0.95 + grain(p[0], 1, p[2], 1.5) * 0.35 && n[1] > 0.7 ? { c: "#b08a56", c2: "#8b6a42", k: 0.5 + grain(p[0], 2, p[2], 3), motif: 8 } : q; });
  for (let i = 0; i < 90; i++) { const z = r(-9, 7), x = (r() > 0.5 ? 1 : -1) * r(1.35, 2.5); touffe(m, [x, z < -3 ? (z + 3) * 0.16 : 0, z], r(0.16, 0.34), 5, r); }
  // dalles de foulée, arches d'étape, ruches au bord, cordes tendues
  for (let i = 0; i < 9; i++) ajoute(m, tour([[0, -0.06], [0.42, -0.06], [0.45, 0.0], [0.4, 0.05], [0, 0.055]], 12, 0.02), mat("#a7a292", 0.9), pose([Math.sin(i * 1.9) * 0.18, 0, 6.4 - i * 1.02], [0, i, 0], [1, 1, 0.86]));
  arche(m, 1.95, 3.9, { r: 0.17, at: pose([0, -0.1, -3.4]), anneaux: 15 }); embleme(m, pose([0, 3.35, -3.1]), 0.9, true); cordage(m, [-1.68, 2.3, -3.2], [1.68, 2.3, -3.2], 0.34, 0.05, 20); for (let i = 0; i < 7; i++) { const k = (i + 0.7) / 7.4; cordelette(m, 3, 0.1, undefined, pose([-1.68 + 3.36 * k, 2.3 - Math.sin(k * 3.1416) * 0.34, -3.2])); }
  ruche(m, pose([-2.7, -0.25, -4.7], [0, 0.5, 0]), 1.05, 2.5, { porte: [0.3] }); ruche(m, pose([2.95, -0.4, -6.2], [0, -0.6, 0]), 0.95, 2.2, { porte: [-0.1] });
  for (const [x, z] of [[-2.05, 1.9], [2.05, 1.9], [-2.1, 5.2], [2.1, 5.2], [-2.0, -1.4], [2.0, -1.4]] as const) { ajoute(m, tour([[0, -0.3], [0.07, -0.3], [0.055, 1.05], [0, 1.07]], 9, 0), bois(T.bois), pose([x, 0, z])); ajoute(m, boule(0.085, 12, 8), email(z === 1.9 ? P.grenade : z > 3 ? P.turquoise : P.soleil), pose([x, 1.12, z])); ajoute(m, tore(0.066, 0.02, 12, 5), corde, pose([x, 0.9, z], [Math.PI / 2, 0, 0])); } for (const s of [-1, 1]) { cordage(m, [s * 2.05, 0.9, 1.9], [s * 2.1, 0.9, 5.2], 0.22, 0.026, 12); cordage(m, [s * 2.0, 0.9, -1.4], [s * 2.05, 0.9, 1.9], 0.22, 0.026, 12); }
  separe(m); return m;
}
/** Deux monts ronds, loin derrière, pour que la crête ait une suite. */
function monts(): Maille { const m = vide(); for (const [x, y, z, R, h] of [[-15, -8, -34, 8, 13], [13, -8, -40, 10, 15], [24, -8, -22, 7, 9]] as const) peinte(m, taille((X, Y, Z) => (Math.hypot(X - x, Z - z) - R * (1 - Math.pow(Math.max(0, Y - y) / h, 1.5)) + grain(X, Y, Z, 0.3) * 1.6) * 0.5, [x - R * 1.3, y, z - R * 1.3], [x + R * 1.3, y + h + 1, z + R * 1.3], 0.8, 900), undefined, roche(0.35, 0.3)); separe(m); return m; }
export function lieuCrete(): Jeu { const c = crete(); return { crete: { m: c }, monts: { m: monts() }, tour: { m: tourLointaine() } }; }
const decale = (j: Jeu, k: string, d: V3, s = 1) => { const p = j[k]!.m.pos; for (let i = 0; i < p.length; i += 3) for (let q = 0; q < 3; q++) p[i + q]! += d[q]! * s; };
export const TOUR_CRETE: V3 = [6.5, 0.5, -25];
export function cuitCrete(j: Jeu) { decale(j, "tour", TOUR_CRETE); cuis(j, AUBE2, [ampoule([0, 3.6, -2.4], [1, 0.7, 0.4], 1.5)], voute("#ffc98e", "#8fb6c4", 0.24, 0.5, -0.2)); sansTrou(j.crete!, -3, 3, 0.65); decale(j, "tour", TOUR_CRETE, -1); }

// ───── le rempart, la nuit : neuf cases vers la salle des cartes ─────
export const LUNE: PlanLampe = { p: [-7, 27, -14], vers: [0, 0, -6], c: [0.66, 0.8, 1], force: 2900, angle: 0.56, doux: 0.2 };
/** Une case tous les 1,7 m ; le chemin file vers -Z. */
export const CASE = 1.7;
function rempart(): Maille {
  const m = vide(), r = hasard(44), F: Champ = (x, y, z) => { const n = grain(x, y, z, 0.6) * 0.4, g = x + 3.4 + 0.5 * Math.sin(z * 0.5) + n; return Math.max(y + 0.03 * Math.sin(x * 2 + z) - Math.max(0, x - 1.9) * 0.05, -g - Math.max(0, -y) * 0.3, x - 6.5, -y - 6) * 0.6; };
  peinte(m, taille(F, [-6.5, -6, -27], [6.8, 0.6, 7], 0.32, 5200), undefined, (p, n) => (Math.abs(p[0] + 0.1) < 1.0 + grain(p[0], 1, p[2], 1.3) * 0.3 && n[1] > 0.7 ? { c: "#d8bd8c", c2: "#b3966a", k: 0.5 + grain(p[0], 2, p[2], 3), motif: 8 } : roche(0.35, 0.6)(p, n)));
  for (let i = 0; i < 130; i++) { const x = r() > 0.42 ? r(-3.2, -1.4) : r(1.35, 1.9); touffe(m, [x, 0, r(-22, 5)], r(0.16, 0.42), 5, r, "#2f5a44", "#7fa35c"); }
  // le mur : bottes de roseaux dressées, liées de cordes, coiffées d'une frise
  for (let i = 0; i < 62; i++) { const z = 5.6 - i * 0.48, h = 3.1 + Math.sin(i * 1.7) * 0.12 + (i % 2) * 0.1; ajoute(m, tour([[0, -0.3], [0.27, -0.3], [0.25, h * 0.6], [0.23, h], [0.1, h + 0.28], [0, h + 0.34]], 9, 0), { ...toile(i % 2 ? "#b0873f" : "#c8a253") }, pose([2.45 + 0.06 * Math.sin(i), 0, z])); } for (const y of [0.75, 1.9, 2.95]) for (const d of [0, 0.09]) ajoute(m, tuyau([[2.17, y + d, 5.8], [2.15, y + d, -8], [2.17, y + d, -24]], 0.045, 40, 5), corde);
  for (let i = 0; i < 46; i++) { const z = 5.4 - i * 0.64, e = boite(0.02, 0.34, 0.3, 0, 1); void e; ajoute(m, tour([[0, 0], [0.19, 0], [0, 0.34]], 3, 0), email(i % 2 ? P.turquoise : P.grenade), pose([2.19, 2.25, z], [0, 0.52, 0], [0.16, 1, 1])); }
  // deux guérites de guet, leur lampe orientable au bout d'un bras
  for (const z of [-3.4, -12.6]) { ajoute(m, tour([[0, -0.3], [0.5, -0.3], [0.46, 3.3], [0.9, 3.7], [0.95, 3.85], [0, 3.85]], 16, 0.03), bois("#8a5a34", "Y", 0.4), pose([3.1, 0, z])); ruche(m, pose([3.1, 3.8, z], [0, -1.57, 0]), 0.95, 1.9, { n: 8, seg: 18, porte: [0] }); ajoute(m, tuyau([[2.5, 4.35, z], [1.9, 4.65, z], [1.35, 4.5, z]], 0.055, 10, 6), bois(T.brun)); }
  separe(m); return m;
}
/** Le départ : une arche basse et deux pots. */
function seuil(): Maille { const m = vide(); arche(m, 1.5, 3.0, { r: 0.14, anneaux: 12 }); for (const s of [-1, 1]) pot(m, pose([s * 1.5, 0, 0.5]), 0.7); cordage(m, [-1.3, 1.95, 0.1], [1.3, 1.95, 0.1], 0.26, 0.04, 16); for (let i = 0; i < 5; i++) { const k = (i + 0.8) / 5.6; cordelette(m, 3, 0.1, undefined, pose([-1.3 + 2.6 * k, 1.95 - Math.sin(k * 3.1416) * 0.26, 0.1])); } separe(m); return m; }
/** La salle des cartes : une ruche ouverte devant, une table ronde, des cartes. */
function cartes(): Maille {
  const m = vide(); for (let i = 0; i < 9; i++) { const a = 0.95 + (i / 8) * (6.283 - 1.9), R = 2.2; ajoute(m, tuyau([[Math.sin(a) * R, -0.1, Math.cos(a) * R], [Math.sin(a) * R * 1.02, 1.5, Math.cos(a) * R * 1.02], [Math.sin(a) * R * 0.7, 2.7, Math.cos(a) * R * 0.7]], 0.1, 10, 7), toile(i % 2 ? "#b88f45" : "#d0aa58")); } ajoute(m, tour([[2.45, 2.2], [2.55, 2.28], [1.9, 2.75], [1.1, 3.25], [0.3, 3.6], [0, 3.66]], 30, 0), toile("#c69e50")); for (let i = 0; i < 4; i++) ajoute(m, tore(2.35 - i * 0.55, 0.07, 30, 5), corde, pose([0, 2.42 + i * 0.3, 0], [Math.PI / 2, 0, 0])); frise(m, 2.5, 2.16, 0.2, 40, P.turquoise, P.grenade, undefined);
  embleme(m, pose([0, 2.95, 1.9], [-0.5, 0, 0]), 0.8, true); ajoute(m, tour([[0, 0], [0.4, 0], [0.3, 0.3], [0.72, 0.72], [0.74, 0.8], [0, 0.8]], 24, 0.02), bois("#9a683c", "Y", 0.5), pose([0, 0, 0])); frise(m, 0.735, 0.76, 0.07, 26, P.craie, null); for (const s of [-1, 1]) pot(m, pose([s * 1.45, 0, -0.5]), 0.9); ajoute(m, tour([[0, 0], [1.9, 0], [1.9, 0.02], [0, 0.025]], 34, 0), toile(P.nuit)); ajoute(m, tore(1.84, 0.03, 34, 4), toile(P.craie), pose([0, 0.02, 0], [Math.PI / 2, 0, 0])); for (const [x, z, a] of [[-0.3, 0.2, 0.3], [0.3, 0.12, -0.5], [0, -0.28, 0.1]] as const) ajoute(m, boite(0.44, 0.012, 0.3, 0.004, 1), toile("#f1dfae"), pose([x, 0.81, z], [0, a, 0])); for (let i = 0; i < 6; i++) ajoute(m, rond(0.045, 0.5, 9, 0), toile(i % 2 ? "#efe0ba" : "#e2c98f"), pose([-1.2 + (i % 3) * 0.1, 0.06 + Math.floor(i / 3) * 0.09, -1.2], [Math.PI / 2, 0, 0])); separe(m); return m;
}
export function lieuRempart(): Jeu { return { rempart: { m: rempart() }, seuil: { m: seuil() }, cartes: { m: cartes() }, tour: { m: tourLointaine() } }; }
export const SEUIL: V3 = [0, 0, 3.4], CARTES: V3 = [-0.1, 0, -9 * CASE - 1.1], TOUR_NUIT: V3 = [-13, 2, -36];
export function cuitRempart(j: Jeu) { const L = [["seuil", SEUIL], ["cartes", CARTES], ["tour", TOUR_NUIT]] as const; for (const [k, d] of L) decale(j, k, d); const C: V3[] = [[1.35, 4.2, -3.4], [1.35, 4.2, -12.6]]; cuis(j, LUNE, [...C.map((p) => ampoule(p, [1, 0.62, 0.28], 5)), ampoule([0, 1.9, CARTES[2] + 0.9], [1, 0.66, 0.34], 2.6), ampoule([0, 1.1, 3.9], [1, 0.62, 0.3], 2.2)], voute("#8fa9e2", "#3a568a", 0.3, 0.24, -0.6, "#4f76a2", 0.2)); sansTrou(j.rempart!, -3, 2.2, 1); for (const [k, d] of L) decale(j, k, d, -1); }

// ───── la cour du voile, entre chien et loup ─────
export const SOIR: PlanLampe = { p: [-15, 13, -11], vers: [0, 0.3, -1.2], c: [1, 0.6, 0.42], force: 2900, angle: 0.48, doux: 0.15 };
/** Les six socles : trois devant, trois derrière, plus hauts. */
export const SOCLES: V3[] = [[-1.5, 0.3, -0.7], [0, 0.3, -1.0], [1.5, 0.3, -0.7], [-1.75, 1.0, -3.1], [0, 1.15, -3.5], [1.75, 1.0, -3.1]];
function cour(): Maille {
  const m = vide(), r = hasard(63); SOCLES.forEach(([x, y, z], i) => { ajoute(m, tour([[0, 0], [0.66, 0], [0.6, 0.1], [0.56, y - 0.12], [0.64, y - 0.05], [0.63, y], [0, y]], 24, 0.02), mat("#a58f78", 0.9), pose([x, 0, z])); frise(m, 0.585, y * 0.5, Math.min(0.3, y * 0.5), 16, [P.turquoise, P.soleil, P.grenade][i % 3]!, null, pose([x, 0, z])); ajoute(m, tore(0.63, 0.03, 26, 5), corde, pose([x, y - 0.03, z], [Math.PI / 2, 0, 0])); });
  // le cercle des ruches, portes allumées
  for (let i = 0; i < 8; i++) { const a = 1.0 + (i / 7) * (6.283 - 2.0), R = 8.2 + (i % 2) * 0.9, k = 1.5 + ((i * 3) % 4) * 0.22; ruche(m, pose([Math.sin(a) * R, 0, Math.cos(a) * R], [0, a + Math.PI, 0]), k, k * 2.15, { porte: [0, 0.95], seg: 22 }); } for (let i = 0; i < 7; i++) { const a = 1.0 + ((i + 0.5) / 7) * (6.283 - 2.0), R = 7.4; for (let k = -2; k <= 2; k++) ajoute(m, tour([[0, -0.1], [0.17, -0.1], [0.15, 0.95], [0, 1.1]], 8, 0), toile(k % 2 ? "#b0873f" : "#c8a253"), pose([Math.sin(a + k * 0.045) * R, 0, Math.cos(a + k * 0.045) * R])); }
  // mât central, anneau de cordes, cordes vers les ruches
  ajoute(m, tuyau([[0, 0, -5.4], [0.1, 3, -5.5], [0, 6.2, -5.4]], (t) => 0.17 - t * 0.07, 12, 8), bois(T.bois)); ajoute(m, tore(0.7, 0.08, 26, 6), corde, pose([0, 5.6, -5.4], [Math.PI / 2, 0, 0])); embleme(m, pose([0, 6.55, -5.35]), 1.1, true); for (let i = 0; i < 8; i++) { const a = 1.0 + (i / 7) * (6.283 - 2.0), R = 8.2 + (i % 2) * 0.9, h = (1.5 + ((i * 3) % 4) * 0.22) * 2.15, e: V3 = [Math.sin(a) * R, h + 0.2, Math.cos(a) * R]; cordage(m, [Math.sin(a) * 0.7, 5.6, -5.4 + Math.cos(a) * 0.7], e, 0.9, 0.03, 14); for (let q = 1; q < 5; q++) { const t = q / 5; cordelette(m, 2, 0.1, undefined, pose([Math.sin(a) * 0.7 + (e[0] - Math.sin(a) * 0.7) * t, 5.6 + (e[1] - 5.6) * t - Math.sin(t * 3.1416) * 0.9, -5.4 + Math.cos(a) * 0.7 + (e[2] + 5.4 - Math.cos(a) * 0.7) * t])); } }
  for (let i = 0; i < 60; i++) { const a = r(0, 6.283), R = r(5.6, 7.4); touffe(m, [Math.sin(a) * R, 0, Math.cos(a) * R], r(0.14, 0.3), 5, r, "#4b6a3c", "#b9a85a"); } for (const s of [-1, 1]) pot(m, pose([s * 2.9, 0, 0.9]), 0.85);
  void rond; void lueur; void rive; void tambour; separe(m); return m;
}
export function lieuCour(): Jeu { const sol = vide(); ajoute(sol, pan([-12, 0, 12], [24, 0, 0], [0, 0, -24], 30, 30), { c: "#ffffff", r: 0.9, p: "sol", u: 0 }); return { sol: { m: sol }, cour: { m: cour() } }; }
export function cuitCour(j: Jeu) { cuis(j, SOIR, [ampoule([-2.9, 0.6, 0.9], [1, 0.6, 0.28], 2), ampoule([2.9, 0.6, 0.9], [1, 0.6, 0.28], 2), ampoule([0, 5.2, -4.6], [1, 0.72, 0.5], 4)], voute("#ff9a7a", "#6a5f9c", 0.2, 0.5, -0.9, "#5a5080", 0.05)); }
