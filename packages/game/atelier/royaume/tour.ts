/**
 * La tour à l'envers, vue en coupe : le damier et les meubles sont au plafond, l'escalier monte en colimaçon, le soleil du
 * soir entre par des fenêtres étroites. Axe de la tour en x = 0, sol à y = 0, plafond à y = 6,4, ouverte vers l'élève.
 */
import * as THREE from "three";
import { ajoute, boite, boule, pan, plaque, pose, rond, tore, tour, tuyau, vide, type Maille, type Matiere, type V3 } from "../maille";
import { ampoule, eclaire, lampeDuJeu, spot, type PlanLampe } from "../lumiere";
import type { Jeu } from "../paquet";
import { OR, R, VIEIL_OR, drape, email, lueur, pierre, velours } from "./commun";
import { ciel, collines, nuage, topiaire, tourelle } from "./dehors";

export const TOUR = { r: 3.3, z0: 0.3, h: 6.4, avant: 2.1 } as const;
export const SOLEIL_TOUR: PlanLampe = { p: [5.4, 9.4, 11.5], vers: [-0.1, 2.9, 0], c: [1, 0.84, 0.6], force: 820, angle: 0.36, doux: 0.25 };
/** Un point de la paroi : `a` depuis le fond, `k` vers l'axe. */
const paroi = (a: number, y: number, k = 0): V3 => [Math.sin(a) * (TOUR.r - k), y, TOUR.z0 - Math.cos(a) * (TOUR.r - k)];
const surParoi = (a: number, y: number, k = 0) => pose(paroi(a, y, k), [0, -a, 0]);
/** Les marches : angle et hauteur. Le public s'y tient. */
export const MARCHES = Array.from({ length: 23 }, (_, i) => ({ a: 1.5 - i * 0.137, y: 0.24 + i * 0.205 }));
const bois: Matiere = { c: "#a5552b", r: 0.42, p: "boisX", u: 0 }, noyer: Matiere = { c: "#7a3a22", r: 0.45, p: "boisY", u: 0 };
/** Meubles, construits debout puis pendus au plafond. */
function meubles(o: Maille) {
  const P = (x: number, z: number, cap = 0) => pose([x, TOUR.h - 0.05, z], [Math.PI, cap, 0]), A = (t: THREE.Matrix4, g: THREE.BufferGeometry, m: Matiere, q = new THREE.Matrix4()) => ajoute(o, g, m, t.clone().multiply(q));
  // la table du goûter, sa nappe, sa théière, trois tasses : rien ne tombe
  const t = P(-0.1, -1.55); A(t, rond(0.62, 0.05, 28, 0.015), noyer, pose([0, 0.66, 0])); A(t, drape([[0.3, 0.7], [0.63, 0.695], [0.655, 0.66], [0.69, 0.42], [0.7, 0.4]], 11, 0.08, 66), velours(R.cerise)); A(t, drape([[0.1, 0.708], [0.42, 0.705], [0.43, 0.7]], 5, 0, 20), velours(R.craie)); A(t, tour([[0.05, 0], [0.26, 0], [0.2, 0.05], [0.06, 0.12], [0.05, 0.64], [0, 0.64]], 16, 0.01), noyer);
  A(t, tour([[0, 0.71], [0.1, 0.72], [0.15, 0.8], [0.13, 0.9], [0.06, 0.95], [0.03, 0.97], [0, 1.0]], 20, 0.01), email(R.lagune)); A(t, tuyau([[0.13, 0.78, 0], [0.22, 0.83, 0], [0.25, 0.93, 0]], 0.022, 8, 7), email(R.lagune)); A(t, tore(0.055, 0.014, 14, 6), OR, pose([-0.17, 0.84, 0])); for (const a of [0.6, 2.6, 4.5]) { A(t, tour([[0, 0.71], [0.085, 0.72], [0.09, 0.735], [0.03, 0.74], [0.05, 0.78], [0.055, 0.82], [0.045, 0.82], [0, 0.76]], 12, 0), email(R.craie), pose([Math.sin(a) * 0.43, 0, Math.cos(a) * 0.43])); }
  for (const [x, z, c, v] of [[-1.15, -1.5, 1.4, R.violet], [0.98, -1.5, -1.4, R.lagune]] as const) { const q = P(x, z, c); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) A(q, rond(0.026, 0.44, 8, 0), OR, pose([a * 0.19, 0.22, b * 0.19])); A(q, boite(0.48, 0.1, 0.48, 0.04, 2), velours(v), pose([0, 0.48, 0])); A(q, boite(0.5, 0.62, 0.07, 0.03, 2), bois, pose([0, 0.83, -0.22], [-0.1, 0, 0])); A(q, boite(0.38, 0.46, 0.06, 0.03, 2), velours(v), pose([0, 0.83, -0.185], [-0.1, 0, 0])); A(q, boule(0.05, 10, 8), OR, pose([-0.22, 1.17, -0.25])); A(q, boule(0.05, 10, 8), OR, pose([0.22, 1.17, -0.25])); }
  // une lampe à pied et un petit arbre en pot, eux aussi tête en bas
  { const q = P(2.1, -0.75); A(q, tour([[0, 0], [0.2, 0], [0.18, 0.04], [0.03, 0.08], [0.025, 1.05], [0, 1.05]], 16, 0.006), OR); A(q, tour([[0.25, 1.0], [0.13, 1.34], [0.125, 1.34], [0.24, 1.0]], 22, 0), lueur("#ffcf86", 0.34)); A(q, tore(0.248, 0.014, 22, 6), OR, pose([0, 1.0, 0], [Math.PI / 2, 0, 0])); }
  { const m = vide(); topiaire(m, [0, 0, 0], 0.72, "#4f9d52", R.mandarine); const q = P(-2.15, -0.7); ajoute(o, g(m), { c: "#4f9d52", r: 0.9, p: "tissu", u: 0 }, q.clone()); function g(x: Maille) { const y = new THREE.BufferGeometry(); y.setAttribute("position", new THREE.Float32BufferAttribute(x.pos, 3)); y.setAttribute("normal", new THREE.Float32BufferAttribute(x.nor, 3)); y.setIndex(x.idx); return y; } A(q, tour([[0, 0], [0.165, 0], [0.222, 0.26], [0.245, 0.295], [0.2, 0.31], [0, 0.3]], 18, 0.01), email(R.mandarine, 0.28)); }
}
/** Une bibliothèque contre la paroi, rangée à l'envers : livres debout, d'autres ouverts qui pendent. */
function biblio(o: Maille, a: number, y: number) {
  const t = surParoi(a, y, 0.18).multiply(pose([0, 0, 0], [0, 0, Math.PI])), A = (g: THREE.BufferGeometry, m: Matiere, q: THREE.Matrix4) => ajoute(o, g, m, t.clone().multiply(q)), C = [R.rose, R.lagune, R.citron, R.violet, R.mandarine, R.craie]; A(boite(1.12, 1.3, 0.05, 0.01, 1), noyer, pose([0, 0.65, -0.13])); for (const x of [-0.56, 0.56]) A(boite(0.06, 1.34, 0.32, 0.015, 1), bois, pose([x, 0.67, 0])); for (const k of [0, 1, 2, 3]) A(boite(1.14, 0.05, 0.32, 0.012, 1), bois, pose([0, 0.02 + k * 0.43, 0]));
  for (let k = 0; k < 3; k++) { let x = -0.5; for (let i = 0; x < 0.44; i++) { const l = 0.055 + ((i * 7 + k * 3) % 5) * 0.011, h = 0.27 + ((i * 5 + k) % 4) * 0.028; A(boite(l, h, 0.2, 0.006, 0), email(C[(i * 2 + k) % 6]!, 0.5), pose([x + l / 2, 0.05 + k * 0.43 + h / 2, 0.02], [0, 0, (i + k) % 6 === 4 ? 0.12 : 0])); x += l + 0.008; } }
}
export function tourAlEnvers(): Jeu {
  const sol = vide(), murs = vide(), o = vide(), A = (g: THREE.BufferGeometry, m: Matiere, t = new THREE.Matrix4()) => ajoute(o, g, m, t), { r, z0, h: H, avant: F } = TOUR, miel = pierre("#f3dcb6"), fond = pierre("#c9705f"), saillie = pierre("#d98670"), rose = pierre("#e9b5a2"), coupe = pierre("#d98f7c");
  ajoute(sol, pan([-3.45, 0, F], [6.9, 0, 0], [0, 0, -5.2], 30, 24), { c: R.pierre, r: 0.35 }); sol.mot.fill(11);
  // la paroi ronde, vue du dedans
  { const nu = 44, nv = 22, pos: number[] = [], nor: number[] = [], idx: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = -1.98 + (3.96 * i) / nu, [x, y, z] = paroi(a, (H * j) / nv); pos.push(x, y, z); nor.push(-Math.sin(a), 0, Math.cos(a)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; idx.push(a, b, c + 1, a, c + 1, c); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); ajoute(murs, g, fond); }
  // pierres qui dépassent, bagues moulurées, épaisseur du mur coupé
  for (let i = 0; i < 46; i++) { const a = -1.8 + ((i * 0.618) % 1) * 3.6, y = 0.3 + ((i * 0.377) % 1) * 5.8; A(boite(0.42 + (i % 3) * 0.1, 0.22, 0.05, 0.02, 1), i % 4 ? saillie : rose, surParoi(a, y, 0.005)); }
  const bague = (y: number, e: number, m: Matiere) => A(tuyau(Array.from({ length: 17 }, (_, i) => paroi(-1.95 + (3.9 * i) / 16, y, 0.02)), e, 40, 6), m); bague(0.12, 0.13, rose); bague(5.1, 0.05, OR); bague(H - 0.12, 0.13, rose);
  for (const s of [-1, 1]) { const x = s * 3.3; for (let k = 0; k < 12; k++) A(boite(0.5 + (k % 2) * 0.12, 0.54, 0.62, 0.03, 1), k % 2 ? coupe : rose, pose([x + s * 0.2 + s * (k % 2) * 0.06, 0.26 + k * 0.56, F - 0.5])); A(boite(0.3, H + 0.4, 1.3, 0.02, 1, 6), pierre("#e7c9a4"), pose([x + s * 0.12, H / 2, F - 1.1])); }
  // le sous-sol en coupe : pierres, et la niche sombre où pendent les poignées
  for (let k = 0; k < 4; k++) for (let i = -3; i <= 3; i++) A(boite(1.34, 0.86, 0.4, 0.04, 1), (i + k) % 3 ? coupe : rose, pose([i * 1.36 + (k % 2) * 0.68, -2.22 - k * 0.88, F - 0.1]));
  for (let k = 0; k < 4; k++) for (let i = -5; i <= 5; i++) { if (Math.abs(i * 0.68 + (k % 2) * 0.34) < 2.05) continue; A(boite(0.66, 0.42, 0.4, 0.03, 1), (i + k) % 3 ? coupe : rose, pose([i * 0.68 + (k % 2) * 0.34, -0.24 - k * 0.44, F - 0.1])); }
  A(boite(7.5, 0.1, 0.5, 0.03, 1), OR, pose([0, -0.03, F - 0.06])); A(boite(5.1, 1.7, 0.1, 0, 0), velours("#4a1f63"), pose([0, -0.95, F - 0.5])); for (let i = 0; i < 9; i++) A(boite(0.04, 1.6, 0.03, 0.01, 0), VIEIL_OR, pose([-2.24 + i * 0.56, -0.9, F - 0.43])); A(boite(5.0, 0.12, 0.34, 0.03, 1), OR, pose([0, -1.5, F - 0.2])); A(tuyau([[-2.3, -0.17, F + 0.1], [2.3, -0.17, F + 0.1]], 0.035, 4, 8), VIEIL_OR);
  // fenêtres étroites : tout le soir entre par là
  for (const [a, y, h] of [[-1.3, 1.5, 2.2], [-0.72, 2.75, 1.9], [0.86, 1.15, 1.5], [1.34, 3.0, 2.1]] as const) { const t = surParoi(a, y, 0.01), c: [number, number][] = [[-0.17, 0], [0.17, 0], [0.17, h - 0.17], ...Array.from({ length: 7 }, (_, i): [number, number] => { const q = ((i + 1) / 8) * Math.PI; return [Math.cos(q) * 0.17, h - 0.17 + Math.sin(q) * 0.2]; }), [-0.17, h - 0.17]]; ajoute(o, plaque(c, 0.02, 0.001), lueur("#ffc66e", 0.62), t); ajoute(o, tuyau([[-0.21, 0, 0.03], ...c.slice(1).map(([x, v]): V3 => [x * 1.24, v + (v > h - 0.2 ? 0.04 : 0), 0.03]), [-0.21, 0, 0.03]], 0.05, 30, 6), rose, t); ajoute(o, boite(0.6, 0.1, 0.24, 0.03, 1), rose, t.clone().multiply(pose([0, -0.05, 0.07]))); ajoute(o, rond(0.012, h, 5, 0), VIEIL_OR, t.clone().multiply(pose([0, h / 2, 0.03]))); }
  // l'escalier en colimaçon, son tapis et sa rampe
  MARCHES.forEach(({ a, y }, i) => { const t = surParoi(a, y, 0.4); ajoute(o, boite(0.5, 0.13, 0.82, 0.025, 1), i % 2 ? miel : rose, t.clone().multiply(pose([0, -0.065, 0]))); ajoute(o, boite(0.515, 0.02, 0.44, 0.006, 0), velours(R.cerise), t.clone().multiply(pose([0, 0.008, -0.02]))); ajoute(o, rond(0.02, 0.62, 6, 0), OR, t.clone().multiply(pose([0, 0.3, 0.37]))); }); A(tuyau(MARCHES.filter((_, i) => i % 2 === 0).map(({ a, y }): V3 => paroi(a, y + 0.63, 0.77)), 0.034, 60, 6), email(R.cerise, 0.3));
  // la grande horloge, dont les chiffres tournent à rebours
  { const t = surParoi(0, 4.05, 0.02); const q = (g: THREE.BufferGeometry, m: Matiere, p = new THREE.Matrix4()) => ajoute(o, g, m, t.clone().multiply(p)); q(rond(0.72, 0.12, 40, 0.03), email(R.violet, 0.24), pose([0, 0, 0.03], [Math.PI / 2, 0, 0])); q(rond(0.6, 0.04, 40, 0.01), email(R.craie, 0.35), pose([0, 0, 0.1], [Math.PI / 2, 0, 0])); q(tore(0.72, 0.05, 44, 8), OR, pose([0, 0, 0.08])); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; q(boite(i % 3 ? 0.03 : 0.055, i % 3 ? 0.08 : 0.14, 0.02, 0.004, 0), i % 3 ? VIEIL_OR : email(R.cerise), pose([Math.sin(a) * 0.49, Math.cos(a) * 0.49, 0.125], [0, 0, -a])); } q(plaque([[-0.3, 0], [0.3, 0], [0.16, 0.26], [0, 0.34], [-0.16, 0.26]], 0.1, 0.02), OR, pose([0, -0.72, 0.03], [0, 0, Math.PI])); for (const s of [-1, 1]) q(boule(0.08, 12, 8), email(R.rose), pose([s * 0.62, -0.62, 0.05])); }
  // plafond : damier, moulure coupée, tapis, meubles tête en bas
  for (let i = 0; i < 10; i++) for (let k = 0; k < 7; k++) { const x = -3.15 + i * 0.7, z = F - 0.45 - k * 0.7; if (Math.hypot(x, Math.min(0, z - z0)) > r + 0.3) continue; A(boite(0.69, 0.08, 0.69, 0.01, 0), (i + k) % 2 ? email("#6a3cc0", 0.3) : pierre(R.craie, 0.5), pose([x, H + 0.03, z])); } A(boite(7.5, 0.36, 0.3, 0.04, 2), rose, pose([0, H + 0.22, F + 0.02])); A(boite(7.6, 0.1, 0.4, 0.03, 1), OR, pose([0, H + 0.02, F + 0.02])); A(boite(7.5, 0.4, 5, 0, 0), coupe, pose([0, H + 0.3, F - 2.5])); for (let i = 0; i < 9; i++) A(boite(0.5, 0.4, 0.34, 0.02, 1), miel, pose([-3.2 + i * 0.8, H + 0.6, F - 0.05]));
  A(boite(3.2, 0.03, 1.5, 0.01, 0), velours(R.lagon), pose([-0.1, H - 0.03, -1.5])); A(boite(2.9, 0.035, 1.2, 0.01, 0), velours(R.citron), pose([-0.1, H - 0.035, -1.5])); A(boite(2.7, 0.04, 1.0, 0.01, 0), velours(R.rose), pose([-0.1, H - 0.04, -1.5])); meubles(o); biblio(o, -1.05, H - 0.1); biblio(o, 0.62, H - 0.1);
  // dehors : le soir, et deux tours voisines dont les terrasses sont des loges
  ciel(o, ["#ffe0a3", "#ffbf8a", "#ff9fa8", "#d98ac8", "#9a7be0"], 0.3, 24, -7); collines(o, -22, 22, -15, 2.4, "#c77fae", 0.17, 1, -5); collines(o, -22, 22, -12, 0.4, "#9d5f9f", 0.15, 2, -6); nuage(o, [-8.5, 4.4, -10], 1.0, "#ffe9d2", 0.4, 1); nuage(o, [8.2, 5.6, -11], 1.15, "#ffe2cf", 0.38, 2); nuage(o, [-5.6, 0.7, -8], 0.6, "#ffd9c9", 0.33, 3); nuage(o, [6.4, 0.2, -8.5], 0.7, "#ffd9c9", 0.33, 4);
  for (const l of LOGES) { tourelle(o, pose([l.x, l.y - 7, l.z]), 7, l.r, null, l.y > 2.5 ? pierre("#edc4a0") : miel, 18); ajoute(o, rond(l.r * 1.1, 0.06, 18, 0), velours(R.cerise), pose([l.x, l.y + 0.03, l.z])); }
  for (const [x, y, z, k, c] of [[-10.5, 5.2, -5, 0.9, R.lagune], [10.2, 4.4, -5.5, 0.9, R.rose], [-12, 3, -7, 0.8, R.violet], [12.6, 3.4, -7, 0.9, R.mandarine]] as const) tourelle(o, pose([x, y - 7, z]), 7, k, c, pierre("#e9b99c"), 12);
  return { sol: { m: sol }, murs: { m: murs }, objets: { m: o } };
}
/** Les terrasses des deux côtés : centre, hauteur du sol, rayon. */
export const LOGES = [{ x: -5.35, y: 1.5, z: 0.1, r: 1.05 }, { x: 5.35, y: 1.1, z: 0.1, r: 1.05 }, { x: -7.5, y: 3.5, z: -1.4, r: 0.95 }, { x: 7.5, y: 3.1, z: -1.4, r: 0.95 }];
/** Le soir par les fenêtres, le ciel par la coupe, des rebonds de miel. */
export const cuitTour = (j: Jeu) => eclaire(j, [lampeDuJeu(SOLEIL_TOUR), ampoule([0, 3.4, 5.5], [1, 0.84, 0.7], 36), ampoule([0, 1.2, 1.4], [1, 0.72, 0.6], 7), ampoule([0, 5.2, 0.6], [1, 0.78, 0.62], 8), spot([-9, 7, 6], [-5.5, 2, 0], [1, 0.8, 0.66], 95, 0.5, 0.6), spot([9, 7, 6], [5.5, 2, 0], [1, 0.8, 0.66], 95, 0.5, 0.6)], 260, { sol: (x, _y, z) => ((Math.floor(x / 0.7 + 100.5) + Math.floor(z / 0.7 + 100.5)) % 2 ? "#e6b49c" : "#f1dcb8") }, 6);
