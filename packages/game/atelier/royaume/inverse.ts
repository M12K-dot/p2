/** Le Jeu inversé : la nacelle de velours, les poignées à tirer, le grand coussin, les aiguilles de l'horloge. */
import * as THREE from "three";
import { ajoute, allege, boite, boule, plaque, pose, rond, sculpte, tore, tour, tuyau, vide, type Maille, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { HABIT, OR, PARE, R, VIEIL_OR, drape, email, lueur, velours } from "./commun";

const habit: Matiere = { c: HABIT, r: 0.8, p: "tissu", u: 0 }, pare: Matiere = { c: PARE, r: 0.7, p: "tissu", u: 0 }, M4 = () => new THREE.Matrix4();
/** La nacelle : un plateau rond à franges où l'on se tient debout, deux rubans, une arche d'or. Plateau à y = 0, anneau à 1,86 m. */
function nacelle(): Maille {
  const m = vide(); ajoute(m, tour([[0, -0.07], [0.3, -0.07], [0.385, -0.03], [0.385, 0], [0, 0]], 30, 0.008), pare); ajoute(m, tore(0.388, 0.022, 34, 7), OR, pose([0, -0.015, 0], [Math.PI / 2, 0, 0])); ajoute(m, drape([[0.38, -0.03], [0.39, -0.1], [0.4, -0.2]], 15, 0.07, 60), habit); ajoute(m, tour([[0, -0.3], [0.03, -0.27], [0.05, -0.2], [0.03, -0.15], [0.12, -0.1], [0, -0.08]], 14, 0.004), OR);
  for (const s of [-1, 1]) { ajoute(m, tuyau([[s * 0.375, 0, 0], [s * 0.4, 0.5, 0], [s * 0.4, 1.1, 0], [s * 0.34, 1.5, 0]], 0.021, 14, 6), habit); ajoute(m, boule(0.045, 12, 8), OR, pose([s * 0.378, 0.01, 0])); ajoute(m, tore(0.03, 0.012, 12, 6), OR, pose([s * 0.402, 0.62, 0], [Math.PI / 2, 0, 0])); }
  ajoute(m, tuyau(Array.from({ length: 11 }, (_, i): V3 => { const t = (i / 10) * Math.PI; return [Math.cos(t) * 0.35, 1.49 + Math.sin(t) * 0.25, 0]; }), 0.03, 24, 8), OR); ajoute(m, tore(0.06, 0.018, 18, 7), OR, pose([0, 1.81, 0])); ajoute(m, plaque([[-0.34, 0.07], [-0.3, -0.05], [-0.15, 0.05], [0, -0.09], [0.15, 0.05], [0.3, -0.05], [0.34, 0.07], [0.2, 0.19], [0, 0.235], [-0.2, 0.19]], 0.02, 0.004), habit, pose([0, 1.47, 0])); return m;
}
/** Une corde d'un mètre, qui monte depuis l'origine : le jeu l'étire. */
const corde = (c: Matiere, r: number): Maille => ajoute(vide(), rond(r, 1, 7, 0), c, pose([0, 0.5, 0]));
/** Une poulie au plafond. */
function poulie(): Maille { const m = vide(); ajoute(m, tore(0.1, 0.03, 20, 8), email(R.cerise), M4()); ajoute(m, rond(0.085, 0.03, 18, 0.006), OR, pose([0, 0, 0], [Math.PI / 2, 0, 0])); for (const s of [-1, 1]) ajoute(m, boite(0.05, 0.3, 0.018, 0.006, 1), VIEIL_OR, pose([0, 0.12, s * 0.045])); ajoute(m, boite(0.26, 0.05, 0.2, 0.015, 1), OR, pose([0, 0.28, 0])); return m; }
/** Quatre poignées, une par question : pompon, anneau, clé, étoile. Leur cordon arrive à l'origine, elles pendent dessous. */
function poignees(): Maille[] {
  const tete = (m: Maille, c: string) => { ajoute(m, tour([[0, 0.02], [0.05, 0], [0.075, -0.05], [0.05, -0.1], [0, -0.1]], 18, 0.006), OR); ajoute(m, tore(0.06, 0.014, 18, 6), email(c), pose([0, -0.05, 0], [Math.PI / 2, 0, 0])); }, C = [R.rose, R.lagune, R.citron, R.mandarine];
  const a = vide(); tete(a, C[0]!); ajoute(a, boule(0.13, 22, 14), email(C[0]!, 0.25), pose([0, -0.21, 0])); ajoute(a, tore(0.131, 0.016, 26, 6), OR, pose([0, -0.21, 0], [Math.PI / 2, 0, 0])); ajoute(a, drape([[0.06, -0.33], [0.1, -0.36], [0.13, -0.52], [0.125, -0.53]], 12, 0.16, 48), velours(C[0]!));
  const b = vide(); tete(b, C[1]!); ajoute(b, tore(0.17, 0.045, 34, 10), email(C[1]!, 0.22), pose([0, -0.31, 0])); for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.5; ajoute(b, boule(0.03, 10, 7), OR, pose([Math.sin(t) * 0.17, -0.31 + Math.cos(t) * 0.17, 0.035])); } ajoute(b, boule(0.05, 12, 8), OR, pose([0, -0.52, 0]));
  const c = vide(); tete(c, C[2]!); for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; ajoute(c, tore(0.07, 0.027, 20, 8), email(C[2]!, 0.25), pose([Math.sin(t) * 0.085, -0.21 + Math.cos(t) * 0.085, 0])); } ajoute(c, rond(0.032, 0.26, 12, 0.006), email(C[2]!, 0.25), pose([0, -0.4, 0])); ajoute(c, boite(0.13, 0.05, 0.045, 0.01, 1), email(C[2]!, 0.25), pose([0.07, -0.5, 0])); ajoute(c, boite(0.09, 0.045, 0.045, 0.01, 1), email(C[2]!, 0.25), pose([0.05, -0.42, 0])); ajoute(c, boule(0.035, 10, 8), email(R.rose), pose([0, -0.21, 0.02]));
  const d = vide(); tete(d, C[3]!); ajoute(d, plaque(Array.from({ length: 10 }, (_, i): [number, number] => { const t = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.1 : 0.22; return [Math.cos(t) * r, Math.sin(t) * r]; }), 0.08, 0.02), email(C[3]!, 0.22), pose([0, -0.32, 0])); ajoute(d, boule(0.05, 12, 8), OR, pose([0, -0.32, 0.045])); return [a, b, c, d];
}
/** L'anneau de lumière posé autour de la poignée choisie. */
function halo(): Maille { const m = vide(); ajoute(m, tore(0.29, 0.018, 40, 6), lueur("#ffd23a", 0.34), M4()); for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2 + Math.PI / 4; ajoute(m, plaque([[0, 0.07], [0.04, 0], [0, -0.07], [-0.04, 0]], 0.02, 0.004), lueur("#fff3c4", 0.45), pose([Math.cos(t) * 0.29, Math.sin(t) * 0.29, 0.01], [0, 0, t])); } return m; }
/** Le grand coussin où l'on tombe : 5,2 m de velours, capitonné, glands d'or. Son dessus est à 0,5 m. */
function coussin(): Maille {
  const m = vide(), X = 2.6, Z = 0.78, f = (x: number, y: number, z: number) => { const a = Math.max(Math.abs(x) / X, (Math.abs(z) / Z) ** 1.3), b = Math.sin(x * 3.02) * Math.sin(z * 3.9 + 1.57), h = 0.25 * Math.sqrt(Math.max(0, 1 - Math.min(1, a) ** 5)) * (1 - 0.1 * b * b) + 0.008; return Math.max(Math.abs(y - 0.25) - h, (Math.max(Math.abs(x) - X, Math.abs(z) - Z)) * 0.9); }; ajoute(m, allege(sculpte(f, [-X - 0.05, -0.05, -Z - 0.05], [X + 0.05, 0.56, Z + 0.05], 0.05), 2600, f), velours(R.cerise));
  for (const s of [-1, 1]) { ajoute(m, tuyau([[-X, 0.25, s * Z], [-X / 2, 0.25, s * (Z + 0.02)], [X / 2, 0.25, s * (Z + 0.02)], [X, 0.25, s * Z]], 0.032, 30, 7), OR); for (const t of [-1, 1]) { ajoute(m, boule(0.085, 14, 10), OR, pose([t * (X + 0.03), 0.25, s * (Z + 0.01)])); ajoute(m, drape([[0.03, 0], [0.06, -0.03], [0.09, -0.19], [0.085, -0.2]], 9, 0.15, 30), velours(R.citron), pose([t * (X + 0.08), 0.22, s * (Z + 0.04)], [0, 0, t * 0.5])); } } for (let i = -3; i <= 3; i++) ajoute(m, boule(0.04, 10, 7), OR, pose([i * 0.74, 0.47, 0.2])); return m;
}
const aiguille = (l: number, e: number, c: Matiere): Maille => { const m = vide(); ajoute(m, plaque([[-e, -0.1], [e, -0.1], [e * 0.7, l * 0.62], [e * 2.1, l * 0.68], [0, l], [-e * 2.1, l * 0.68], [-e * 0.7, l * 0.62]], 0.022, 0.004), c); ajoute(m, rond(0.05, 0.035, 14, 0.006), OR, pose([0, 0, 0.01], [Math.PI / 2, 0, 0])); return m; };
/** Une plume d'oreiller, toute petite. */
function duvet(): Maille { const m = vide(); ajoute(m, plaque([[0, -0.09], [0.03, -0.03], [0.034, 0.04], [0, 0.09], [-0.03, 0.03], [-0.026, -0.04]], 0.008, 0), { c: "#fff8ea", r: 0.9, e: 0.06, p: "lueur", u: 0 }); return m; }
export function jeuInverse(): Jeu { const p = (m: Maille) => ({ m, avec: [] as string[] }), j: Jeu = { nacelle: p(nacelle()), corde: p(corde(OR, 0.02)), cordon: p(corde(velours(R.craie), 0.016)), poulie: p(poulie()), halo: p(halo()), coussin: p(coussin()), "aiguille-h": p(aiguille(0.3, 0.022, email(R.cerise))), "aiguille-m": p(aiguille(0.46, 0.016, email(R.violet))), duvet: p(duvet()) }; poignees().forEach((m, k) => { j[`poignee-${k}`] = p(m); }); return j; }
