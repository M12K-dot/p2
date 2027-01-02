/**
 * Le public de la cour : de petites silhouettes rondes, vues de loin, sur des gradins. Trois familles, chacune assise et
 * bras levés. Et la grande couronne de la victoire, le canon à papiers, la banderole : ce qui sert à toutes les fêtes.
 */
import * as THREE from "three";
import { ajoute, allege, boite, boule, pose, rond, sculpte, sdf as S, tore, tour, tuyau, vide, type Champ, type Maille, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { OR, R, couronne, drape, email, peinte, velours } from "./commun";

const taille = (f: Champ, a: V3, b: V3, pas: number, n: number) => allege(sculpte(f, a, b, pas), n, f), crane = S.union(0.07, S.boule([0, 0.02, 0], [0.186, 0.184, 0.18]), S.miroir(S.boule([0.07, -0.062, 0.052], 0.1)), S.boule([0, -0.11, 0.07], 0.062));
type Famille = { peau: string; cheveux: string; habit: string; pare: string; coiffe: 0 | 1 | 2 };
const FAMILLES: Famille[] = [{ peau: "#8b5433", cheveux: "#1b1220", habit: "#00908e", pare: "#ffd630", coiffe: 0 }, { peau: "#b57146", cheveux: "#3a1d12", habit: "#e5531a", pare: "#f6ead4", coiffe: 1 }, { peau: "#77442c", cheveux: "#1b1220", habit: "#8a5fd6", pare: "#ffb3cf", coiffe: 2 }];
/** Origine : ses pieds. Taille : 1,35 m debout, 1,2 m bras baissés. */
function spectateur(f: Famille, debout: boolean): Maille {
  const m = vide(), peau: Matiere = { c: f.peau, r: 0.5, p: "peau", u: 0 }, h = 1.02, T = pose([0, h, 0], debout ? [-0.16, 0, 0] : [0, 0, 0]), A = (g: THREE.BufferGeometry, mt: Matiere) => ajoute(m, g, mt, T), chev: Matiere = { c: f.cheveux, r: 0.6, p: "cheveux", u: 0 }, encre: Matiere = { c: "#1c0c10", r: 0.5, p: "mat", u: 0 };
  peinte(m, drape([[0.05, 0.84], [0.13, 0.8], [0.15, 0.62], [0.19, 0.3], [0.245, 0.03], [0.24, 0]], 7, 0.08, 20, 0.85), (_x, y) => (y < 0.1 || (y > 0.5 && y < 0.57) ? velours(f.pare) : velours(f.habit))); ajoute(m, tour([[0.05, 0.86], [0.15, 0.85], [0.16, 0.825], [0.06, 0.8]], 16, 0), velours(f.pare));
  A(taille(S.union(0.02, crane, S.boule([0, -0.032, 0.182], [0.023, 0.018, 0.02]), S.cone([0, -0.1, 0], [0, -0.22, -0.01], 0.06, 0.06)), [-0.22, -0.26, -0.2], [0.22, 0.22, 0.22], 0.024, 300), peau);
  const visage = S.boule([0, -0.06, 0.2], [0.155, 0.175, 0.185]), cal = (e: number): Champ => (x, y, z) => Math.max(crane(x, y, z) - e, -visage(x, y, z), -0.1 - y);
  const g: Champ = f.coiffe === 0 ? cal(0.016) : f.coiffe === 1 ? S.union(0.02, cal(0.02), S.miroir(S.boule([0.2, 0.12, -0.04], [0.09, 0.09, 0.09]))) : S.union(0.02, cal(0.02), S.boule([0, 0.25, -0.03], [0.09, 0.085, 0.09])); A(taille(g, [-0.31, -0.14, -0.24], [0.31, 0.36, 0.22], 0.024, 220), chev); if (f.coiffe === 0) { A(tour([[0.15, 0], [0.155, 0.045], [0.14, 0.045], [0.138, 0]], 12, 0).translate(0, 0.115, -0.01), OR); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; A(new THREE.ConeGeometry(0.035, 0.08, 4).translate(Math.sin(a) * 0.145, 0.19, Math.cos(a) * 0.145 - 0.01), OR); } };
  for (const s of [-1, 1]) { A(new THREE.SphereGeometry(0.034, 7, 4).scale(1, 1.25, 0.5).translate(s * 0.068, 0.012, 0.172), { c: "#f6efe2", r: 0.4, p: "mat", u: 0 }); A(new THREE.SphereGeometry(0.02, 6, 4).scale(1, 1.25, 0.5).translate(s * 0.066, 0.01, 0.186), encre); A(tuyau([[s * 0.1, 0.07, 0.155], [s * 0.066, 0.082, 0.17], [s * 0.035, 0.075, 0.18]], 0.006, 2, 3), encre); }
  if (debout) A(new THREE.SphereGeometry(0.045, 8, 4).scale(1, 0.75, 0.45).translate(0, -0.088, 0.168), { c: "#5d1620", r: 0.6, p: "mat", u: 0 }); else A(tuyau([[-0.035, -0.082, 0.172], [0, -0.093, 0.179], [0.035, -0.082, 0.172]], 0.006, 3, 3), encre);
  for (const s of [-1, 1]) { const e: V3 = [s * 0.115, 0.77, 0], c: V3 = debout ? [s * 0.27, 0.92, 0.03] : [s * 0.17, 0.6, 0.05], w: V3 = debout ? [s * 0.25, 1.17, 0.05] : [s * 0.05, 0.52, 0.19]; ajoute(m, tuyau([e, c, w], (t) => 0.05 - 0.014 * t, 4, 5), velours(f.habit)); ajoute(m, boule(0.045, 6, 5), peau, pose(w)); } return m;
}
/** La couronne de la fête : 62 cm, à poser sur une tête. Centre du bandeau à l'origine. */
function grande(): Maille { const m = vide(); couronne(m, pose([0, 0, 0]), 0.2, 0.25, 7, [R.rose, R.craie, R.lagune]); ajoute(m, new THREE.SphereGeometry(0.185, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), velours(R.cerise), pose([0, 0.02, 0], [0, 0, 0], [1, 0.9, 1])); for (const a of [0, Math.PI / 2]) ajoute(m, tuyau(Array.from({ length: 9 }, (_, i): V3 => { const t = (i / 8) * Math.PI; return [Math.cos(t) * 0.2, 0.03 + Math.sin(t) * 0.22, 0]; }), 0.016, 10, 5), OR, pose([0, 0, 0], [0, a, 0])); ajoute(m, boule(0.045, 14, 10), email(R.rose), pose([0, 0.27, 0])); return m; }
/** Canon à papiers : un tube de bois laqué, pointé vers le haut. Bouche à 0,62 m. */
function canon(): Maille { const m = vide(); ajoute(m, tour([[0.05, 0], [0.1, 0.02], [0.13, 0.5], [0.16, 0.6], [0.16, 0.64], [0.11, 0.62], [0.09, 0.3], [0, 0.28]], 24, 0.008), email(R.violet)); for (const [y, r] of [[0.08, 0.107], [0.33, 0.123], [0.6, 0.158]] as const) ajoute(m, tore(r, 0.014, 24, 6), OR, pose([0, y, 0], [Math.PI / 2, 0, 0])); ajoute(m, boite(0.34, 0.07, 0.3, 0.02, 2), email(R.cerise), pose([0, 0, 0])); for (const s of [-1, 1]) ajoute(m, rond(0.11, 0.05, 20, 0.01), email(R.citron), pose([s * 0.19, 0.06, 0], [0, 0, Math.PI / 2])); return m; }
export function publicDeCour(): Jeu { const p = (m: Maille) => ({ m, avec: [] as string[] }), j: Jeu = { grande: p(grande()), canon: p(canon()) }; FAMILLES.forEach((f, k) => { j[`assis-${k}`] = p(spectateur(f, false)); j[`debout-${k}`] = p(spectateur(f, true)); }); return j; }
