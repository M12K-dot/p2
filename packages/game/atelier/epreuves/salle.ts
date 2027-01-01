/** La salle de l'Examen Écrit : le dedans d'une ruche géante, un puits de jour au milieu, neuf feuilles pendues à des cordes. Mètres. */
import { pan, ajoute, boite, pose, rond, tore, tour, tuyau, vide, type Maille, type V3 } from "../maille";
import type { PlanLampe } from "../lumiere";
import type { Jeu } from "../paquet";
import { P, arche, cordelette, embleme, frise } from "./archi";
import { cordage, hasard } from "./champ";
import { ampoule, avec, coussin, cuis, dome, email, hublot, pot, terre, toile } from "./kit";
import { T, bois, corde, mat, separe } from "./outils";

export const JOUR: PlanLampe = { p: [2.4, 10.5, 3.4], vers: [0, 0.4, -0.5], c: [1, 0.86, 0.64], force: 400, angle: 0.34, doux: 0.35 };
function murs(): Maille {
  const m = vide(), r = hasard(5); dome(m, 7.2, 7, 1.5, { frise: 1.75, arceaux: 11 }); for (const [a, y, k] of [[2.45, 3.3, 0.5], [-2.45, 3.3, 0.5], [3.14, 5.0, 0.42], [1.6, 3.1, 0.55], [-1.6, 3.1, 0.55]] as const) hublot(m, a, 6.28 - (y - 3) * 0.3 - (y > 4 ? 0.5 : 0), y, k);
  // l'estrade du maître et ses deux pots
  ajoute(m, tour([[0, 0], [2.7, 0], [2.7, 0.24], [2.56, 0.28], [0, 0.28]], 44, 0.03), bois("#9a6a3e", "X", 0.4), pose([0, 0, -3.9])); frise(m, 2.715, 0.13, 0.2, 52, P.craie, null, pose([0, 0, -3.9])); for (const s of [-1, 1]) pot(m, pose([s * 2.1, 0.28, -4.1]), 1.15);
  // l'arche qui porte les cordes, et l'emblème au sommet
  arche(m, 2.35, 4.5, { r: 0.15, at: pose([0, 0, -1.7]), anneaux: 15 }); embleme(m, pose([0, 4.62, -1.5]), 0.9, true); for (const y of [3.5, 2.56, 1.62]) { const x = 2.35 * Math.pow(1 - Math.pow(y / 4.5, 2 / 0.86), 0.41); ajoute(m, tuyau(Array.from({ length: 13 }, (_, i): V3 => { const t = i / 12; return [-x + 2 * x * t, y - Math.sin(t * 3.1416) * 0.05, -1.6]; }), 0.028, 24, 5), corde); }
  // rayonnages de rouleaux le long du mur
  for (const a of [0.75, -0.75, 1.15, -1.15, 2.0, -2.0]) { const R = 6.55, at = pose([Math.sin(a) * R, 0, Math.cos(a) * R], [0, a + Math.PI, 0]); for (const y of [0.25, 0.75, 1.25]) { ajoute(m, boite(1.7, 0.07, 0.5, 0.02, 1), bois(T.bois, "X", 0.4), avec(at, pose([0, y, 0]))); for (let i = 0; i < 9; i++) if (r() > 0.2) ajoute(m, rond(r(0.06, 0.09), r(0.34, 0.46), 9, 0), toile(["#efe0ba", "#e6cf9c", "#f5ecd2"][i % 3]!), avec(at, pose([-0.74 + i * 0.185, y + 0.1, 0], [Math.PI / 2, 0, 0]))); } for (const s of [-1, 1]) ajoute(m, rond(0.045, 1.5, 8, 0), bois(T.brun), avec(at, pose([s * 0.86, 0.75, 0]))); }
  // cordes à perles qui descendent de l'œil
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.2; cordelette(m, 7, 0.16, undefined, pose([Math.sin(a) * 1.35, 6.5, Math.cos(a) * 1.35])); cordage(m, [Math.sin(a) * 1.5, 6.6, Math.cos(a) * 1.5], [Math.sin(a + 0.2) * 5.6, 4.6, Math.cos(a + 0.2) * 5.6], 0.5, 0.035, 12); }
  // tapis et coussins du trio
  for (const x of [-1.15, 0, 1.15]) { ajoute(m, tour([[0, 0.0], [0.56, 0.0], [0.56, 0.018], [0, 0.022]], 32, 0), toile(x ? P.nuit : P.grenade), pose([x, 0.002, 0.62])); frise(m, 0.3, 0, 0, 1, P.craie, null, pose([x, -2, 0.6])); ajoute(m, tore(0.55, 0.018, 32, 4), toile(P.craie), pose([x, 0.02, 0.62], [Math.PI / 2, 0, 0])); coussin(m, pose([x, 0.01, 0.5]), 0.3, x ? P.soleil : P.turquoise); }
  separe(m); return m;
}
/** La table basse d'un candidat, son encrier, sa pile ; à part, pour suivre leur nombre. */
export function table(m: Maille) { ajoute(m, boite(0.78, 0.05, 0.42, 0.02, 2), bois("#a9743f", "X", 0.5), pose([0, 0.36, 0])); for (const s of [-1, 1]) { ajoute(m, rond(0.03, 0.34, 8, 0), bois(T.brun), pose([s * 0.3, 0.18, 0.12], [0.12, 0, s * 0.12])); ajoute(m, rond(0.03, 0.34, 8, 0), bois(T.brun), pose([s * 0.3, 0.18, -0.12], [-0.12, 0, s * 0.12])); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ajoute(m, tore(0.036, 0.01, 8, 4), corde, pose([s * 0.31, 0.3 - i * 0.022, 0.1], [Math.PI / 2, 0, 0])); ajoute(m, tour([[0, 0.385], [0.06, 0.385], [0.075, 0.43], [0.055, 0.47], [0.04, 0.47], [0, 0.44]], 16, 0.006), terre(P.turquoise), pose([0.28, 0, -0.05])); ajoute(m, rond(0.04, 0.008, 12, 0), mat(T.encre, 0.2), pose([0.28, 0.462, -0.05])); return m; }
export function salle(): Jeu { const sol = vide(); ajoute(sol, pan([-8, 0, 8], [16, 0, 0], [0, 0, -16], 26, 26), { c: "#ffffff", r: 0.9, p: "sol", u: 0 }); return { sol: { m: sol }, murs: { m: murs() } }; }
export function cuitSalle(j: Jeu) { cuis(j, JOUR, [ampoule([0, 6.2, 0], [0.75, 0.86, 1], 16), ampoule([-2.1, 1.1, -3.7], [1, 0.6, 0.25], 3.2), ampoule([2.1, 1.1, -3.7], [1, 0.6, 0.25], 3.2), ampoule([0, 3.2, 4.6], [1, 0.8, 0.55], 7)], undefined, 200); }
void email;
