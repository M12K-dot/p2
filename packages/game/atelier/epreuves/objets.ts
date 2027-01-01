/** Les objets du val, tenus, posés ou répétés : ils servent à plusieurs modes. */
import { ajoute, boite, boule, pose, rond, tore, tour, tuyau, vide, type Maille, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { P, cordelette, embleme, frise } from "./archi";
import { email, jarre, pot, tambour, terre, toile } from "./kit";
import { table } from "./salle";
import { hasard, touffe } from "./champ";
import { MOUSSE, T, aplati, grain, peinte, bois, corde, lueur, mat, separe, taille, tissu } from "./outils";
import * as THREE from "three";
import { sdf as S } from "../maille";

const pagne = (l: number, h: number, c: string, onde = 0.03): Maille => { const m = vide(), g = new THREE.PlaneGeometry(l, h, 6, 8), q = g.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i) - h / 2; q.setXYZ(i, x, y, onde * Math.sin(y * 8 + x * 2)); } g.computeVertexNormals(); const d = g.clone(), ix = d.index!.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]!; ix[i] = ix[i + 1]!; ix[i + 1] = a; } const n = d.getAttribute("normal") as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); ajoute(m, g, toile(c)); ajoute(m, d, toile(c), pose([0, 0, -0.004])); return m; };
const tout = (): Jeu => {
  const j: Jeu = {}, met = (k: string, f: (m: Maille) => void, m = vide()) => { f(m); separe(m); j[k] = { m, avec: [] }; };
  // une grande feuille d'examen : suspendue par le haut, quatre lignes à écrire
  met("copie", (m) => { ajoute(m, rond(0.024, 0.78, 10, 0), bois(T.brun, "Y", 0), pose([0, 0, 0], [0, 0, Math.PI / 2])); for (const s of [-1, 1]) ajoute(m, tore(0.035, 0.012, 10, 5), corde, pose([s * 0.3, 0.03, 0])); ajoute(m, rond(0.018, 0.66, 8, 0), bois(T.brun, "Y", 0), pose([0, -0.8, 0.0], [0, 0, Math.PI / 2])); for (let i = 0; i < 4; i++) ajoute(m, boite(0.46, 0.008, 0.004, 0, 1), mat("#c9b68c"), pose([0, -0.2 - i * 0.15, 0.045 * Math.sin((-0.2 - i * 0.15) * 8) * 0.66 + 0.012])); }, pagne(0.64, 0.8, "#eadfc2"));
  met("lignes", (m) => { for (const [y, a, b] of [[-0.14, -0.22, 0.2], [-0.29, -0.22, 0.08], [-0.44, -0.22, 0.17], [-0.59, -0.22, -0.02]] as const) ajoute(m, boite(b - a, 0.045, 0.012, 0.006, 1), mat(T.encre, 0.5), pose([(a + b) / 2, y, 0.05], [0, 0, 0.03])); });
  met("sceau", (m) => { ajoute(m, rond(0.13, 0.03, 20, 0.006), email("#ffffff"), pose([0, 0, 0], [Math.PI / 2, 0, 0])); ajoute(m, tore(0.085, 0.012, 20, 5), mat("#f7eed6"), pose([0, 0, 0.018])); });
  met("perle", (m) => { ajoute(m, boule(0.055, 12, 8), email(P.soleil), pose([0, 0, 0], [0, 0, 0], [1, 0.85, 1])); ajoute(m, tore(0.02, 0.008, 8, 4), corde, pose([0, 0.05, 0])); });
  met("table", (m) => { table(m); });
  met("pinceau", (m) => { ajoute(m, tour([[0, -0.1], [0.016, -0.1], [0.02, 0.1], [0.014, 0.34], [0, 0.35]], 8, 0), bois(T.clair)); ajoute(m, tour([[0, -0.1], [0.024, -0.1], [0.028, -0.06], [0.02, -0.03], [0, -0.03]], 10, 0), email(P.grenade)); ajoute(m, tour([[0, -0.24], [0.012, -0.2], [0.026, -0.13], [0.02, -0.1], [0, -0.1]], 10, 0), mat(T.encre, 0.4)); });
  // le grand rouleau scellé de la dixième question
  met("grand-rouleau", (m) => { ajoute(m, rond(0.13, 1.5, 22, 0.02), toile("#f3e3b8"), pose([0, 0, 0], [0, 0, Math.PI / 2])); for (const s of [-1, 1]) { ajoute(m, rond(0.17, 0.09, 22, 0.02), bois(T.bois, "Y", 0.5), pose([s * 0.78, 0, 0], [0, 0, Math.PI / 2])); ajoute(m, boule(0.08, 14, 10), email(P.soleil), pose([s * 0.87, 0, 0])); } for (const s of [-0.35, 0.35]) ajoute(m, tore(0.137, 0.025, 22, 6), email(P.turquoise), pose([s, 0, 0], [0, Math.PI / 2, 0])); embleme(m, pose([0, 0, 0.13]), 0.42, true); });
  met("disque", (m) => { ajoute(m, rond(0.42, 0.08, 34, 0.02), email("#ffffff"), pose([0, 0, 0], [Math.PI / 2, 0, 0])); ajoute(m, tore(0.44, 0.06, 34, 7), corde); ajoute(m, tore(0.27, 0.02, 28, 5), mat("#f7eed6"), pose([0, 0, 0.045])); });
  // relais : le témoin, une marque au sol, les tambours
  met("temoin", (m) => { ajoute(m, rond(0.028, 0.62, 12, 0.006), bois(T.clair)); for (const [y, c] of [[-0.24, P.turquoise], [0, P.grenade], [0.24, P.soleil]] as const) ajoute(m, rond(0.036, 0.09, 12, 0.004), email(c), pose([0, y, 0])); ajoute(m, boule(0.05, 12, 8), lueur("#ffd27a", 0.9), pose([0, 0.34, 0])); ajoute(m, tissuFlotte(), toile(P.turquoise)); });
  met("marque", (m) => { ajoute(m, tour([[0.3, 0], [0.44, 0], [0.44, 0.03], [0.3, 0.035]], 30, 0), toile("#ffffff")); frise(m, 0.2, 0.0, 0.001, 1, P.craie, null, pose([0, -3, 0])); for (let i = 0; i < 9; i++) { const a = i * 0.698; ajoute(m, new THREE.ConeGeometry(0.075, 0.16, 3, 1), email("#ffffff"), pose([Math.sin(a) * 0.53, 0.012, Math.cos(a) * 0.53], [Math.PI / 2, 0, -a], [1, 1, 0.12])); } });
  for (const [k, c] of [["tambour-0", P.turquoise], ["tambour-1", P.soleil], ["tambour-2", P.grenade]] as const) met(k, (m) => tambour(m, undefined, 0.52, 0.56, c));
  met("jarre", (m) => jarre(m, undefined, 1)); met("pot", (m) => pot(m, undefined, 1)); met("cordelette", (m) => cordelette(m, 6, 0.13));
  // fanion planté, tissu blanc teint en jeu
  met("fanion", (m) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.5, 0, 0.36, -0.06, 0.06, 0.36, -0.42, 0.06, 0.74, -0.24, -0.04], 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4, 3, 1, 0, 2, 3, 0, 4, 3, 2]); g.computeVertexNormals(); const N = g.getAttribute("normal") as THREE.BufferAttribute; for (let i = 0; i < 5; i++) N.setXYZ(i, 0, 0.3, 0.95); ajoute(m, g, toile("#ffffff"), pose([0, 1.5, 0])); ajoute(m, tour([[0, -0.1], [0.028, -0.1], [0.022, 1.54], [0, 1.56]], 8, 0), bois(T.bois)); ajoute(m, boule(0.045, 10, 7), email(P.soleil), pose([0, 1.58, 0])); });
  met("carte", (m) => { ajoute(m, tissuCarte(), toile("#f1dfae")); for (const [x, z] of [[-0.14, 0.05], [0.02, -0.06], [0.16, 0.08]] as const) ajoute(m, rond(0.026, 0.01, 12, 0), email(P.grenade), pose([x, 0.02, z])); ajoute(m, tuyau([[-0.14, 0.02, 0.05], [0.02, 0.022, -0.06], [0.16, 0.02, 0.08]], 0.006, 10, 4), mat(T.encre)); });
  // un buisson où l'on tient à une personne : ouvert sur le chemin
  met("buisson", (m) => { const r = hasard(9), B: [number, number, number, number][] = [[-0.15, 0.34, -0.55, 0.42], [-0.5, 0.42, -0.2, 0.46], [-0.52, 0.4, 0.3, 0.44], [-0.1, 0.32, 0.58, 0.4], [-0.75, 0.66, 0.05, 0.4], [0.18, 0.2, 0.62, 0.26], [0.2, 0.2, -0.62, 0.26]]; for (const [x, y, z, k] of B) peinte(m, taille((X, Y, Z) => Math.max(Math.hypot(X - x, (Y - y) * 1.05, Z - z) - k + grain(X * 1.3, Y, Z, 4) * 0.12, -Y - 0.05), [x - k * 1.3, -0.1, z - k * 1.3], [x + k * 1.3, y + k * 1.3, z + k * 1.3], 0.095, 230), undefined, (p, n) => ({ c: "#1d4b3a", c2: "#7f9f4a", k: 0.25 + n[1] * 0.5 + grain(p[0], p[1], p[2], 3) * 0.6, motif: MOUSSE })); for (let i = 0; i < 16; i++) { const a = r(0, 6.28); touffe(m, [Math.cos(a) * 0.6 - 0.15, 0, Math.sin(a) * 0.72], r(0.3, 0.6), 5, r, "#2c5f45", "#9dbb62"); } });
  void aplati; void S; void tissu; void terre; return j;
};
const PACKS = { copies: ["copie", "lignes", "sceau", "perle", "table", "pinceau", "grand-rouleau", "disque"], course: ["temoin", "marque", "fanion", "tambour-0", "tambour-1", "tambour-2"], guet: ["marque", "perle", "carte", "buisson"] } as const;
/** Chaque mode ne charge que ce dont il se sert. */
export const objets = (k: keyof typeof PACKS): Jeu => { const j = tout(); return Object.fromEntries(PACKS[k].map((x) => [x, j[x]!])); };
const tissuFlotte = () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.28, 0, 0, 0.16, 0, 0.2, 0.24, 0.03, 0.2, 0.12, 0.03, 0.38, 0.2, -0.02], 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4, 3, 1, 0, 2, 3, 0, 4, 3, 2]); g.computeVertexNormals(); return g; };
const tissuCarte = () => { const g = new THREE.PlaneGeometry(0.5, 0.34, 6, 2); g.rotateX(-Math.PI / 2); const q = g.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) q.setY(i, 0.008 + 0.05 * Math.pow(Math.abs(q.getX(i)) / 0.25, 6)); g.computeVertexNormals(); return g; };
void ({} as V3);
