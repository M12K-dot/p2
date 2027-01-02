/**
 * Les remparts, à midi : la grande porte du château, ses douves et son pont, deux râteliers accrochés au mur, la foule sur les
 * berges. Le mur est dans le plan z = 0, le pont vient vers l'élève, la cour se tient sur la berge, à partir de z = 1,6.
 */
import * as THREE from "three";
import { ajoute, boite, boule, pan, plaque, pose, rond, tore, tour, tuyau, vide, type Maille, type Matiere, type V3 } from "../maille";
import { ampoule, eclaire, lampeDuJeu, type PlanLampe } from "../lumiere";
import type { Jeu } from "../paquet";
import { OR, R, VIEIL_OR, couronne, email, lueur, pierre, velours } from "./commun";
import { buis, ciel, collines, fanion, guirlande, nuage, topiaire, tourelle } from "./dehors";

/** L'arche : demi-largeur, naissance du cintre, sommet. Les râteliers : abscisse du milieu, demi-largeur, bas et haut. */
export const ARCHE = { x: 0.8, y: 1.75, h: 2.55 } as const, RATELIER = { x: 1.42, l: 0.47, bas: 1.42, haut: 3.24 } as const, BERGE = 1.62;
export const SOLEIL_REMPARTS: PlanLampe = { p: [-5.4, 10.5, 10.5], vers: [0, 1.3, 0.9], c: [1, 0.95, 0.84], force: 980, angle: 0.44, doux: 0.25 };
const mur: Matiere = pierre("#efe3d0"), rosee = pierre("#eec0c4"), sombre = pierre("#c9a6c4");
const arche = (x: number, y: number, h: number, n = 14): [number, number][] => Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (i / n) * Math.PI; return [Math.cos(a) * x, y + Math.sin(a) * (h - y)]; });
/** Gradins sur les berges (-1 : gauche), tournés vers le pont. L'origine est le nez de la première marche. */
export const BERGES = (s: number) => pose([s * 3.3, 0, 2.5], [0, -s * 0.95, 0]);

export function remparts(): Jeu {
  const sol = vide(), o = vide(), A = (g: THREE.BufferGeometry, m: Matiere, t = new THREE.Matrix4()) => ajoute(o, g, m, t), { x: X, y: Y, h: H } = ARCHE;
  ajoute(sol, pan([-10, 0, 10], [20, 0, 0], [0, 0, -(10 - BERGE)], 40, 20), { c: "#d8c9a8", r: 0.8 }); sol.mot.fill(11);
  ciel(o, ["#9fd8fb", "#56b4f2", "#1f86e2", "#0f63c4"], 0.24); nuage(o, [-5.2, 7.4, -13], 1.5); nuage(o, [4.6, 9.4, -14], 1.8, "#ffffff", 0.34, 2); nuage(o, [-1.2, 11.2, -15], 1.2, "#ffffff", 0.34, 3); nuage(o, [10.5, 6.4, -12], 1.5, "#fff3ee", 0.34, 4); nuage(o, [-12, 9.6, -12], 1.6, "#fff3ee", 0.34, 5);
  collines(o, -22, 22, -17, 5.4, "#7cc79a", 0.2, 2); collines(o, -20, 20, -14, 3.4, "#4fb07f", 0.16, 4);
  // le mur de la porte, percé de son arche, et l'encadrement de pierre rose
  const L = 6.6, hm = 4.1, trou = [[-X, -0.5], [-X, Y] as [number, number], ...arche(X, Y, H).reverse().slice(1, -1), [X, Y], [X, -0.5]] as [number, number][], contour: [number, number][] = [[-L, -0.5], ...trou, [L, -0.5], [L, hm], [-L, hm]];
  A(plaque(contour, 0.66, 0.01), mur, pose([0, 0, -0.36])); { const peint: Matiere = { c: "#f0e2c8", r: 0.85, p: "mur", u: 0 }; for (const s of [-1, 1]) A(pan([s < 0 ? -L : X, -0.5, 0], [L - X, 0, 0], [0, hm + 0.5, 0], 40, 30), peint); const g = pan([-X, 0, 0], [2 * X, 0, 0], [0, 1, 0], 22, 12), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = Y + Math.sqrt(Math.max(0, 1 - (x / X) ** 2)) * (H - Y); P.setY(i, a + (hm - a) * P.getY(i)); } A(g, peint); } for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * Math.PI, c = (Y + H) / 2; void c; A(boite(0.2, 0.3, 0.16, 0.025, 1), i % 2 ? rosee : pierre(R.craie), pose([Math.cos(a) * (X + 0.12), Y + Math.sin(a) * (H - Y + 0.12), 0.05], [0, 0, a - Math.PI / 2])); } for (const s of [-1, 1]) for (let k = 0; k < 6; k++) A(boite(k % 2 ? 0.24 : 0.32, 0.3, 0.16, 0.025, 1), k % 2 ? rosee : pierre(R.craie), pose([s * (X + (k % 2 ? 0.12 : 0.16)), -0.02 + k * 0.315, 0.05]));
  // corniche, créneaux, blasons
  A(boite(2 * L, 0.16, 0.95, 0.05, 2), rosee, pose([0, hm, -0.3])); for (let i = 0; i < 17; i++) A(boite(0.46, 0.44, 0.3, 0.025, 1), pierre(R.craie), pose([-6.3 + i * 0.7875, hm + 0.3, 0.02])); A(boite(2 * L, 0.06, 0.06, 0.015, 1), OR, pose([0, hm - 0.13, 0.03])); A(boite(2 * L, 0.34, 0.12, 0.03, 1), sombre, pose([0, -0.28, 0.02]));
  // derrière la porte : une cour dorée
  A(new THREE.PlaneGeometry(2.6, 3.4), lueur("#ffc24a", 0.42), pose([0, 1.2, -2.5])); A(boite(1.9, 0.1, 2, 0.01, 1), pierre("#e8b45c"), pose([0, -0.05, -1.4])); for (const s of [-1, 1]) A(boite(0.1, 3.2, 1.9, 0.01, 1), pierre("#f0b858"), pose([s * 1.0, 1.4, -1.5])); A(boite(2.1, 0.1, 1.9, 0.01, 1), pierre("#eaa83e"), pose([0, 2.8, -1.5]));
  // deux grosses tours au bord, le donjon derrière, ses flèches
  for (const s of [-1, 1]) { tourelle(o, pose([s * 2.95, -0.5, -0.5]), 5.5, 0.86, s < 0 ? R.cerise : R.violet, mur); tourelle(o, pose([s * 6.9, -0.5, -0.4]), 4.6, 1.05, s < 0 ? R.lagune : R.mandarine, mur); tourelle(o, pose([s * 1.5, 2, -4.6]), 4.6, 0.55, s < 0 ? R.lagune : R.rose, pierre("#f6e3d6"), 16); }
  tourelle(o, pose([0, 2, -6.4]), 6.1, 0.95, R.cerise, pierre("#f3dccf"), 18); guirlande(o, [-2.3, 4.72, 0.35], [2.3, 4.72, 0.35], 0.34, [R.citron, R.rose, R.lagune, R.craie], 13);
  // râteliers : une planche d'émail, trois tablettes d'or, un cachet en haut
  for (const s of [-1, 1]) { const { l, bas, haut } = RATELIER, x = s * RATELIER.x, h = haut - bas, c = s < 0 ? R.lagon : "#8a1743", C = s < 0 ? R.lagune : R.cerise; A(boite(2 * l + 0.1, h + 0.1, 0.07, 0.03, 2), OR, pose([x, (bas + haut) / 2, 0.06])); A(boite(2 * l, h, 0.1, 0.025, 2), email(c, 0.45), pose([x, (bas + haut) / 2, 0.065])); for (let k = 0; k < 3; k++) { const y = bas + 0.045 + k * 0.585; A(boite(2 * l - 0.03, 0.035, 0.13, 0.01, 1), VIEIL_OR, pose([x, y, 0.15])); }
    A(rond(0.25, 0.1, 30, 0.02), OR, pose([x, haut + 0.1, 0.1], [Math.PI / 2, 0, 0])); A(rond(0.215, 0.13, 30, 0.02), email(C, 0.3), pose([x, haut + 0.1, 0.1], [Math.PI / 2, 0, 0])); const q = (p: V3[]) => A(tuyau(p, 0.032, 10, 7), email(R.craie, 0.35), pose([x, haut + 0.1, 0.17])); if (s < 0) q([[-0.1, 0, 0], [-0.03, -0.085, 0], [-0.02, -0.085, 0], [0.115, 0.09, 0]]); else { q([[-0.085, -0.085, 0], [0.085, 0.085, 0]]); q([[-0.085, 0.085, 0], [0.085, -0.085, 0]]); } }
  // douves et pont
  A(boite(20, 0.1, BERGE - 0.02, 0, 0, 10), { c: "#2aa6d8", r: 0.12, p: "email", u: 0 }, pose([0, -0.5, BERGE / 2])); for (let i = 0; i < 16; i++) A(tore(0.16 + (i % 3) * 0.07, 0.012, 18, 4), lueur("#c9f4ff", 0.24), pose([(i % 2 ? 1 : -1) * (1.1 + ((i * 0.77) % 5)), -0.445, 0.25 + ((i * 0.43) % 1.15)], [Math.PI / 2, 0, 0], [1, 1, 0.3])); A(boite(20, 0.5, 0.16, 0.03, 1, 8), rosee, pose([0, -0.24, BERGE + 0.02])); for (let i = 0; i < 24; i++) { const x = -9.6 + i * 0.83; if (Math.abs(x) > 0.95) A(boite(0.76, 0.13, 0.3, 0.035, 1), i % 2 ? pierre(R.craie) : mur, pose([x, 0.05, BERGE + 0.06])); }
  for (let k = 0; k < 7; k++) A(boite(1.62, 0.08, 0.225, 0.015, 1), { c: k % 2 ? "#a85f32" : "#bd7340", r: 0.6, p: "boisX", u: 0.3 }, pose([0, 0.015, 0.13 + k * 0.24])); for (const s of [-1, 1]) { A(boite(0.09, 0.13, 1.74, 0.02, 1), VIEIL_OR, pose([s * 0.84, 0.03, 0.85])); for (let k = 0; k < 15; k++) { const t = (k + 0.5) / 15; A(tore(0.052, 0.014, 10, 5), VIEIL_OR, pose([s * 0.94, 2.5 - 2.4 * t - 0.25 * 4 * t * (1 - t), 0.1 + 1.5 * t], [k % 2 ? 0 : Math.PI / 2, k % 2 ? Math.PI / 2 : 0, 0.5], [1, 1.35, 1])); } A(rond(0.09, 0.1, 16, 0.02), OR, pose([s * 0.94, 2.52, 0.06], [Math.PI / 2, 0, 0])); }
  // le tapis mène au pont ; buis et pions le bordent
  A(boite(1.34, 0.012, 1.6, 0.004, 1), velours(R.citron), pose([0, 0.008, 2.5])); A(boite(1.16, 0.014, 1.6, 0.004, 1), velours(R.cerise), pose([0, 0.014, 2.5]));
  for (const s of [-1, 1]) { const t = BERGES(s), q = (g: THREE.BufferGeometry, m: Matiere, p: V3, r: V3 = [0, 0, 0]) => A(g, m, t.clone().multiply(pose(p, r))); for (let k = 0; k < 3; k++) { const h = 0.32 + k * 0.34; q(boite(3.9, h, 0.66, 0.03, 1), k % 2 ? rosee : mur, [0, h / 2, -k * 0.66]); q(boite(3.9, 0.05, 0.3, 0.02, 1), velours(k % 2 ? R.cerise : R.lagune), [0, h + 0.02, -0.12 - k * 0.66]); } q(boite(4.1, 0.08, 0.14, 0.03, 1), OR, [0, 0.62, 0.5]); for (let i = 0; i < 10; i++) q(tour([[0, 0], [0.075, 0], [0.04, 0.12], [0.045, 0.38], [0.02, 0.4], [0.065, 0.47], [0, 0.54]], 8, 0), i % 2 ? email(R.craie) : email(R.rose), [-1.85 + i * 0.41, 0.06, 0.5]); for (const x of [-1.95, 1.95]) { q(rond(0.05, 2.6, 8, 0), OR, [x, 1.3, -1.72]); fanion(o, t.clone().multiply(pose([x, 2.5, -1.72])), 0.9, 0.5, x < 0 ? R.rose : R.citron); } topiaire(o, [s * 1.98, 0, 1.95], 0.5, "#3f9a5b", s < 0 ? R.rose : R.violet); buis(o, [s * 5.6, 0.3, 2.0], 0.5); buis(o, [s * 6.3, 0.22, 2.3], 0.38, "#56b06b"); }
  void boule; void couronne; return { sol: { m: sol }, objets: { m: o } };
}
export const cuitRemparts = (j: Jeu) => eclaire(j, [lampeDuJeu(SOLEIL_REMPARTS), ampoule([0, 8, 10], [0.8, 0.91, 1], 105), ampoule([-7, 7, 5], [0.78, 0.9, 1], 30), ampoule([7, 7, 5], [1, 0.9, 0.86], 30), ampoule([0, 8.5, -1.5], [1, 0.95, 0.86], 60), ampoule([0, 1.5, -1.5], [1, 0.78, 0.4], 3)], 260, { sol: () => "#cfc39c", mur: () => "#e2cfae" }, 5);
