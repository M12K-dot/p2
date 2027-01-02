/** Les objets propres à un mode : chacun tient dans un petit fichier, chargé par lui seul. */
import { ajoute, boite, boule, bruit, cercle, lisse, plaque, pose, rond, tore, tour as tourne, tuyau, vide, type Maille, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { basalte, blanc, caoutchouc, metal } from "./cratere";

/** Un profil écrit de haut en bas tourne à l'envers : on le remet dans le bon sens. */
const tour: typeof tourne = (p, n, d) => tourne(p.reduce((a, [r, y], i) => { const [r2, y2] = p[(i + 1) % p.length]!; return a + r * y2 - r2 * y; }, 0) < 0 ? [...p].reverse() : p, n, d);
const M = (c: string, r = 0.45, p: Matiere["p"] = "email", u = 0.3): Matiere => ({ c, r, p, u }), LUE = (c: string, e = 0.6): Matiere => ({ c, r: 0.5, e, p: "lueur", u: 0 }), bronze: Matiere = { c: "#b9772e", r: 0.3, m: 1, p: "acier", u: 0.7 }, or: Matiere = { c: "#e8b23a", r: 0.22, m: 1, p: "email", u: 0.2 }, CITRON = "#d8ff3e", BRAISE = "#ff7a35", BLEU = "#141a3c", CIEL = "#5cc6ff", VIERGE = "#00aaff";
const fait = (f: (m: Maille) => void) => { const m = vide(); f(m); return { m }; };
/** Un bloc de basalte taillé à six pans, tête plate. */
const pave = (m: Maille, r: number, h: number, k: number, at = pose([0, 0, 0])) => ajoute(m, lisse(tour([[0, -h], [r * 0.9, -h], [r, -h * 0.5], [r, -0.05], [r * 0.95, 0], [0, 0]], 6, 0.006), 0.45), basalte(k), at);

/** Première Sélection : le gong fendu, son maillet, le battant de la porte. */
export const gong = (): Jeu => ({
  gong: { ...fait((m) => {
    ajoute(m, tour([[0, 0.07], [0.15, 0.065], [0.19, 0.03], [0.62, 0.018], [0.86, 0.0], [0.93, -0.05], [0.95, -0.12], [0.92, -0.12], [0.9, -0.06], [0.6, -0.01], [0, 0.02]], 64, 0.006), bronze, pose([0, -1.05, 0], [Math.PI / 2, 0, 0]));
    for (const r of [0.34, 0.5, 0.68]) ajoute(m, tore(r, 0.008, 60, 5), { ...bronze, c: "#7c4a1c" }, pose([0, -1.05, 0.022])); for (const s of [-1, 1]) ajoute(m, tuyau([[s * 0.92, 0.0, 0], [s * 0.82, -0.3, 0], [s * 0.7, -0.5, 0]], 0.012, 8, 5), caoutchouc);
  }), pivot: [0, 0, 0] as V3 },
  maillet: fait((m) => { ajoute(m, rond(0.022, 0.8, 10, 0.005), M("#6b4527", 0.6, "boisY")); ajoute(m, rond(0.1, 0.2, 18, 0.03), M("#c9b79a", 0.9, "tissu", 0), pose([0, 0.42, 0], [0, 0, Math.PI / 2])); }),
  porte: fait((m) => { ajoute(m, boite(0.26, 2.9, 1.86, 0.04, 2, 2), basalte(0), pose([0, 1.45, 0])); for (const y of [0.5, 1.45, 2.4]) ajoute(m, boite(0.3, 0.1, 1.8, 0.02, 1), metal, pose([0, y, 0])); for (const r of [0.2, 0.34, 0.48]) ajoute(m, tore(r, 0.014, 40, 5), LUE(CITRON, 0.5), pose([0.15, 1.45, 0], [0, Math.PI / 2, 0])); }),
});

/** Sélection des 100 : une cible simple, une blindée, le cadre du mur. */
export const mur = (): Jeu => {
  const cible = (m: Maille, a: string, b: string) => { ajoute(m, tour([[0, 0.03], [0.05, 0.03], [0.052, 0.026], [0.108, 0.026], [0.11, 0.022], [0.165, 0.022], [0.172, 0.014], [0.172, -0.02], [0, -0.02]], 18, 0), M(a), pose([0, 0, 0], [Math.PI / 2, 0, 0])); ajoute(m, tour([[0.06, 0.029], [0.1, 0.029], [0.1, 0.02], [0.06, 0.02]], 18, 0), M(b), pose([0, 0, 0], [Math.PI / 2, 0, 0])); };
  return {
    cible: fait((m) => cible(m, "#f4efe2", "#e2521c")), blindee: fait((m) => { cible(m, "#8d949c", "#3a4270"); ajoute(m, tore(0.165, 0.02, 18, 6), metal); for (let i = 0; i < 6; i++) ajoute(m, boule(0.018, 6, 4), bronze, pose([Math.cos(i * 1.047) * 0.165, Math.sin(i * 1.047) * 0.165, 0.02])); }),
    cadre: fait((m) => { const L = 2.02, h = 4.16; for (const s of [-1, 1]) { ajoute(m, boite(0.26, h + 0.3, 0.42, 0.04, 2, 4), basalte(1), pose([s * L, h / 2, 0])); ajoute(m, boite(0.05, h, 0.05, 0.012, 1), LUE(CITRON, 0.4), pose([s * (L - 0.15), h / 2, 0.2])); } ajoute(m, boite(2 * L + 0.5, 0.3, 0.5, 0.05, 2, 4), basalte(2), pose([0, h + 0.18, 0])); ajoute(m, boite(2 * L + 0.5, 0.16, 0.6, 0.04, 2, 4), basalte(0), pose([0, 0.08, 0])); for (let i = 0; i <= 10; i++) { ajoute(m, rond(0.008, h - 0.1, 5, 0), metal, pose([-1.85 + i * 0.37, h / 2, -0.09])); ajoute(m, rond(0.008, 3.74, 5, 0), metal, pose([0, 0.3 + i * 0.37, -0.09], [0, 0, Math.PI / 2])); } for (const s of [-1, 1]) ajoute(m, tuyau([[s * 1.7, h, -0.2], [s * 1.8, 2, -1], [s * 1.9, 0, -1.7]], 0.05, 8, 6), metal); }),
    canon: fait((m) => { ajoute(m, tore(0.2, 0.02, 24, 5), LUE(BRAISE, 1)); }),
  };
};

/** Duel des Égos : la tablette que l'on impose, et l'ego de chacun, un cœur de verre dans sa cage. */
export const tablettes = (): Jeu => ({
  carte: fait((m) => { const c: [number, number][] = [[-0.2, -0.3], [0.2, -0.3], [0.25, -0.24], [0.25, 0.22], [0.17, 0.3], [-0.2, 0.3], [-0.25, 0.24], [-0.25, -0.24]]; ajoute(m, plaque(c, 0.045, 0.01), basalte(1)); ajoute(m, plaque(c.map(([x, y]) => [x * 0.84, y * 0.86]), 0.05, 0.006), M(BLEU, 0.3)); ajoute(m, tore(0.115, 0.012, 32, 6), { ...LUE(VIERGE, 0.5) }, pose([0, 0.06, 0.028])); ajoute(m, tore(0.07, 0.009, 26, 6), { ...LUE(VIERGE, 0.5) }, pose([0, 0.06, 0.028])); for (const k of [-1, 0, 1]) ajoute(m, boite(0.09, 0.02, 0.012, 0.004, 1), LUE(VIERGE, 0.4), pose([k * 0.11, -0.17, 0.028])); }),
  socle: fait((m) => { pave(m, 0.3, 0.34, 2, pose([0, 0.34, 0])); ajoute(m, tore(0.21, 0.02, 28, 6), metal, pose([0, 0.37, 0], [Math.PI / 2, 0, 0])); }),
  ego: fait((m) => { ajoute(m, lisse(tour([[0, -0.3], [0.13, -0.14], [0.19, 0.06], [0.1, 0.26], [0, 0.36]], 7, 0), 0.2), { ...LUE(VIERGE, 0.55), r: 0.12 }); }),
  tesson: fait((m) => { ajoute(m, lisse(tour([[0, -0.07], [0.05, 0], [0, 0.1]], 4, 0), 0.1), LUE(VIERGE, 0.6)); }),
});

/** Classement des Égos : une marche de l'échelle, et la ligne des qualifiés. */
export const marches = (): Jeu => ({
  marche: fait((m) => { ajoute(m, boite(2.3, 0.5, 1.02, 0.05, 2, 2), basalte(1), pose([0, -0.25, 0])); ajoute(m, boite(2.3, 0.03, 0.06, 0.01, 1), { ...LUE(VIERGE, 0.4) }, pose([0, 0.0, 0.5])); for (const s of [-1, 1]) ajoute(m, lisse(tour([[0, -0.9], [0.2, -0.9], [0.22, 0.1], [0.19, 0.16], [0, 0.18]], 6, 0), 0.45), basalte(2), pose([s * 1.26, 0, 0], [0, s, 0])); ajoute(m, plaque([[-0.34, -0.17], [0.34, -0.17], [0.34, 0.17], [-0.34, 0.17]], 0.04, 0.012), M("#15131b", 0.5), pose([0, -0.26, 0.52])); }),
  arche: fait((m) => { for (const s of [-1, 1]) { ajoute(m, rond(0.07, 3, 10, 0.01), metal, pose([s * 1.45, 1.5, 0])); ajoute(m, tour([[0, 0], [0.2, 0], [0.16, 0.1], [0, 0.12]], 14, 0.01), caoutchouc, pose([s * 1.45, 0, 0])); } ajoute(m, boite(3.1, 0.3, 0.1, 0.03, 2), M(CITRON, 0.4), pose([0, 3, 0])); for (let i = 0; i < 7; i++) ajoute(m, plaque([[-0.11, -0.1], [0, -0.1], [0.11, 0.1], [0, 0.1]], 0.11, 0.004), M(BLEU, 0.5), pose([-1.2 + i * 0.4, 3, 0])); }),
});

/** Roi contre Tous : le trône, la couronne et ses trois pointes. */
export const trone = (): Jeu => ({
  trone: fait((m) => {
    for (const [r, h, y] of [[2.1, 0.3, 0.2], [1.65, 0.3, 0.42], [1.2, 0.3, 0.64]] as const) ajoute(m, lisse(tour([[0, -h], [r, -h], [r + 0.04, -0.06], [r - 0.02, 0], [0, 0]], 18, 0), 0.5), basalte(Math.round(y * 5)), pose([0, y, 0])); ajoute(m, tore(1.66, 0.02, 40, 5), LUE(BRAISE, 0.6), pose([0, 0.22, 0], [Math.PI / 2, 0, 0]));
    ajoute(m, boite(0.86, 0.16, 0.7, 0.05, 2), basalte(0), pose([0, 1.06, -0.1])); ajoute(m, boite(0.7, 0.06, 0.56, 0.025, 2), M("#8a2413", 0.8, "tissu", 0), pose([0, 1.16, -0.06])); for (const s of [-1, 1]) { ajoute(m, boite(0.16, 0.5, 0.66, 0.05, 2), basalte(2), pose([s * 0.46, 1.1, -0.1])); ajoute(m, boule(0.085, 14, 10), or, pose([s * 0.46, 1.4, 0.2])); }
    // le dossier : une cible de pierre cerclée de cuivre, aux trois couloirs ouverts. Rien ne pointe, tout est rond.
    const dos = (z: number): ReturnType<typeof pose> => pose([0, 1.86, -0.5 + z], [Math.PI / 2 - 0.1, 0, 0]); ajoute(m, lisse(tour([[0, 0.06], [0.58, 0.06], [0.72, 0.09], [0.76, 0.03], [0.76, -0.07], [0.68, -0.12], [0, -0.12]], 28, 0.008), 0.6), basalte(1), dos(0)); ajoute(m, tore(0.75, 0.035, 44, 7), bronze, dos(0.03));
    for (const [r, k] of [[0.56, 0.3], [0.41, 1.4], [0.26, 2.3]] as const) for (let q = 0; q < 3; q++) { const pts: V3[] = []; for (let g = 0; g <= 9; g++) { const a = k + q * 2.094 + (g / 9) * 1.72; pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.075]); } ajoute(m, tuyau(pts, 0.017, 9, 5), LUE(BRAISE, 0.75), pose([0, 1.86, -0.5], [-0.1, 0, 0])); }
    for (const s of [-1, 1]) { ajoute(m, lisse(tour([[0, 0], [0.2, 0], [0.21, 0.5], [0.16, 0.62], [0, 0.64]], 8, 0.01), 0.5), basalte(3), pose([s * 0.5, 0.64, -0.5], [0, s * 0.3, 0])); ajoute(m, tuyau([[s * 0.72, 1.7, -0.5], [s * 0.66, 1.56, -0.28], [s * 0.53, 1.45, -0.06], [s * 0.47, 1.4, 0.2]], 0.032, 12, 7), bronze); }
  }),
  cercle: fait((m) => { ajoute(m, tour([[0.33, -0.07], [0.355, -0.06], [0.355, 0.06], [0.33, 0.07], [0.315, 0]], 40, 0.006), or); for (let i = 0; i < 9; i++) ajoute(m, boule(0.022, 8, 6), LUE(i % 3 ? CIEL : BRAISE, 0.5), pose([Math.cos(i * 0.698) * 0.355, 0, Math.sin(i * 0.698) * 0.355])); }),
  pointe: fait((m) => { ajoute(m, plaque([[-0.15, 0], [0.15, 0], [0.09, 0.16], [0.03, 0.2], [0, 0.42], [-0.03, 0.2], [-0.09, 0.16]], 0.03, 0.008), or); ajoute(m, boule(0.04, 12, 8), LUE(BRAISE, 0.8), pose([0, 0.43, 0])); }),
});

/** Zone des Repêchés : une prise, une prise qui bascule, une porte vers le jour. */
export const grimpe = (): Jeu => ({
  prise: fait((m) => { for (let i = 0; i < 3; i++) pave(m, 0.3 - 0.05 * i, 0.34 - 0.06 * i, i, pose([(i - 1) * 0.42, bruit(i, 3, 3) * 0.05 - 0.02 * i, (i % 2) * 0.1], [0, i, 0])); ajoute(m, boite(0.62, 0.025, 0.05, 0.01, 1), LUE(CITRON, 0.35), pose([-0.05, 0.005, 0.27])); }),
  porte: fait((m) => { for (const s of [-1, 1]) ajoute(m, boite(0.18, 2, 0.3, 0.04, 2), basalte(1), pose([s * 0.56, 1, 0])); ajoute(m, boite(1.35, 0.22, 0.36, 0.05, 2), basalte(2), pose([0, 2.08, 0])); ajoute(m, boite(0.94, 1.96, 0.03, 0.005, 1), { ...LUE(VIERGE, 1) }, pose([0, 0.99, -0.1])); ajoute(m, boite(1.3, 0.12, 0.7, 0.03, 2), basalte(0), pose([0, -0.06, 0.2])); }),
  crochet: fait((m) => { ajoute(m, tore(0.07, 0.018, 16, 6), metal); for (let i = 0; i < 3; i++) ajoute(m, tuyau([[0, -0.07, 0], [Math.cos(i * 2.09) * 0.1, -0.14, Math.sin(i * 2.09) * 0.1], [Math.cos(i * 2.09) * 0.14, -0.02, Math.sin(i * 2.09) * 0.14]], 0.014, 8, 5), metal); }),
});

/** Test d'Éveil : une dalle volante, une ancre, le soleil et ses couloirs. */
export const eveil = (): Jeu => ({
  dalle: fait((m) => { ajoute(m, lisse(tour([[0, -0.5], [0.16, -0.42], [0.5, -0.16], [0.72, -0.08], [0.74, -0.01], [0.7, 0.01], [0, 0.01]], 9, 0), 0.5), basalte(1)); ajoute(m, tore(0.58, 0.018, 36, 5), LUE(VIERGE, 0.55), pose([0, 0.015, 0], [Math.PI / 2, 0, 0])); ajoute(m, tore(0.36, 0.012, 30, 5), LUE(VIERGE, 0.45), pose([0, 0.015, 0], [Math.PI / 2, 0, 0])); }),
  ancre: fait((m) => { ajoute(m, rond(0.025, 0.55, 10, 0.004), metal, pose([0, 0.3, 0])); ajoute(m, tore(0.065, 0.018, 18, 6), metal, pose([0, 0.63, 0])); ajoute(m, tuyau([[-0.22, 0.2, 0], [-0.15, 0.06, 0], [0, 0, 0], [0.15, 0.06, 0], [0.22, 0.2, 0]], 0.028, 14, 7), metal); ajoute(m, rond(0.02, 0.34, 8, 0), metal, pose([0, 0.5, 0], [0, 0, Math.PI / 2])); }),
  soleil: fait((m) => { ajoute(m, boule(0.9, 36, 24), LUE("#ffd27a", 1)); for (const [r, e] of [[1.25, 0.05], [1.6, 0.04], [1.95, 0.03]] as const) ajoute(m, tore(r, e, 64, 6), LUE("#ffb04a", 0.8)); }),
});

/** Vol de Talent : huit médaillons, un dessin par technique. */
export const talents = (): Jeu => {
  const jeton = (nom: string, c: string, f: (m: Maille, t: Matiere) => void) => [`t-${nom}`, fait((m) => { ajoute(m, tour([[0, 0.028], [0.2, 0.028], [0.205, 0.04], [0.235, 0.04], [0.245, 0.03], [0.245, -0.03], [0.235, -0.04], [0, -0.04]], 32, 0.004), M(c, 0.3), pose([0, 0, 0], [Math.PI / 2, 0, 0])); ajoute(m, tore(0.222, 0.011, 32, 5), or, pose([0, 0, 0.038])); f(m, LUE("#fff6dc", 0.12)); })] as const, P = (m: Maille, c: [number, number][], t: Matiere, e = 0.03) => ajoute(m, plaque(c, e, 0.005), t, pose([0, 0, 0.036]));
  return Object.fromEntries([
    jeton("seche", "#b3340f", (m, t) => P(m, [[0.03, 0.15], [-0.1, -0.02], [-0.01, -0.02], [-0.04, -0.15], [0.1, 0.03], [0.01, 0.03]], t)), jeton("miroir", "#2a5aa8", (m, t) => { P(m, [[-0.13, -0.09], [-0.02, 0], [-0.13, 0.09]], t); P(m, [[0.13, -0.09], [0.13, 0.09], [0.02, 0]], t); }),
    jeton("ancre", "#3b4354", (m, t) => { P(m, [[-0.018, 0.13], [-0.018, -0.12], [0.018, -0.12], [0.018, 0.13]], t); ajoute(m, tore(0.1, 0.016, 20, 5), t, pose([0, -0.03, 0.045], [0, 0, 0], [1, 0.9, 1])); }), jeton("rafale", "#1f8a7c", (m, t) => { for (let i = 0; i < 3; i++) P(m, [[-0.13 + i * 0.03, 0.08 - i * 0.08], [0.1 + i * 0.01, 0.1 - i * 0.08], [0.1 + i * 0.01, 0.065 - i * 0.08], [-0.13 + i * 0.03, 0.05 - i * 0.08]], t); }),
    jeton("plane", "#6a4fc0", (m, t) => P(m, [[-0.15, 0.02], [0, 0.08], [0.15, 0.02], [0.03, 0.01], [0, -0.11], [-0.03, 0.01]], t)), jeton("brouillard", "#6d7787", (m, t) => { for (const [x, y, r] of [[-0.06, -0.02, 0.06], [0.05, -0.02, 0.065], [0, 0.05, 0.06]] as const) P(m, cercle(r, 16, x, y), t); }),
    jeton("souffle", "#c97b12", (m, t) => P(m, [[0, 0.15], [0.07, 0.04], [0.085, -0.04], [0.04, -0.12], [-0.04, -0.12], [-0.085, -0.04], [-0.03, 0.0], [-0.04, 0.07]], t)), jeton("crochet", "#8a1f4a", (m, t) => ajoute(m, tuyau([[-0.08, 0.12, 0.045], [-0.08, -0.04, 0.045], [0, -0.11, 0.045], [0.08, -0.04, 0.045], [0.08, 0.02, 0.045], [0.04, 0.05, 0.045]], 0.02, 24, 6), t)),
  ]) as Jeu;
};

/** Alliance Temporaire : la table du pacte, le pot de braise, les deux moitiés du masque. */
export const pacte = (): Jeu => {
  const moitie = (s: number) => fait((m) => { const c: [number, number][] = [[0, 0.19], [0.1, 0.17], [0.15, 0.07], [0.13, -0.07], [0.06, -0.18], [0, -0.21], [0.02, -0.1], [-0.015, 0], [0.018, 0.1]].map(([x, y]) => [x! * s, y!] as [number, number]); if (s < 0) c.reverse(); ajoute(m, plaque(c, 0.03, 0.008), { ...blanc, c: "#efe6d2" }); ajoute(m, plaque(cercle(0.028, 12, s * 0.07, 0.04), 0.035, 0.003), M("#15131b", 0.5)); });
  return {
    table: fait((m) => { ajoute(m, lisse(tour([[0, 0], [0.34, 0], [0.24, 0.2], [0.22, 0.62], [0.95, 0.74], [1.0, 0.82], [0.94, 0.86], [0, 0.86]], 12, 0.006), 0.5), basalte(2)); for (const r of [0.5, 0.72, 0.9]) ajoute(m, tore(r, 0.012, 48, 5), LUE(CITRON, 0.3), pose([0, 0.862, 0], [Math.PI / 2, 0, 0])); }),
    pot: fait((m) => { ajoute(m, tour([[0, 0], [0.16, 0], [0.26, 0.1], [0.3, 0.24], [0.27, 0.36], [0.31, 0.4], [0.3, 0.43], [0.25, 0.42], [0.23, 0.36], [0.26, 0.24], [0.2, 0.1], [0, 0.06]], 32, 0.006), M("#a3431c", 0.6, "mat")); for (let i = 0; i < 12; i++) ajoute(m, plaque([[-0.03, -0.04], [0.03, -0.04], [0, 0.04]], 0.01, 0.002), blanc, pose([Math.sin(i * 0.5236) * 0.302, 0.25, Math.cos(i * 0.5236) * 0.302], [0, i * 0.5236, 0])); }),
    braise: fait((m) => { ajoute(m, tour([[0, 0.05], [0.12, 0.04], [0.245, 0], [0, -0.02]], 20, 0), LUE(BRAISE, 0.45)); }), gauche: moitie(-1), droite: moitie(1),
  };
};

/** Ligue des Académies : quatre étendards. Spirale de vent, bloc, trois vagues, éclair. */
export const ligue = (): Jeu => {
  const etendard = (k: number, c: string, f: (m: Maille) => void) => [`e-${k}`, fait((m) => { ajoute(m, rond(0.045, 4.2, 10, 0.006), metal, pose([0, 2.1, -0.06])); ajoute(m, boite(1.5, 0.06, 0.06, 0.015, 1), metal, pose([0, 3.98, -0.02])); ajoute(m, tour([[0, 0], [0.32, 0], [0.26, 0.12], [0.06, 0.2], [0, 0.2]], 6, 0.01), basalte(1)); ajoute(m, plaque([[-0.66, 2.0], [-0.3, 1.72], [0, 1.95], [0.3, 1.72], [0.66, 2.0], [0.66, 3.96], [-0.66, 3.96]], 0.03, 0.008), { c, r: 0.85, p: "tissu", u: 0 }); f(m); })] as const, t: Matiere = { ...blanc, c: "#fbf3dd" }, at = pose([0, 3.06, 0.03]);
  return { ...Object.fromEntries([
    etendard(0, "#d98a1f", (m) => ajoute(m, tuyau(Array.from({ length: 40 }, (_, i): V3 => { const a = i * 0.33, r = 0.06 + i * 0.0088; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), (q) => 0.02 + 0.022 * q, 60, 6), t, at)),
    etendard(1, "#4a4653", (m) => { for (const [x, y, w] of [[0, 0.24, 0.3], [-0.17, 0, 0.3], [0.17, 0, 0.3], [0, -0.24, 0.62]] as const) ajoute(m, boite(w, 0.2, 0.05, 0.02, 1), t, at.clone().multiply(pose([x, y, 0]))); }),
    etendard(2, "#1f6fae", (m) => { for (let k = 0; k < 3; k++) ajoute(m, tuyau(Array.from({ length: 18 }, (_, i): V3 => [-0.4 + i * 0.047, 0.24 - k * 0.24 + 0.07 * Math.sin(i * 0.74), 0]), 0.032, 40, 6), t, at); }),
    etendard(3, "#8b2cae", (m) => ajoute(m, plaque([[0.12, 0.44], [-0.26, -0.06], [-0.03, -0.06], [-0.13, -0.46], [0.28, 0.1], [0.04, 0.1]], 0.05, 0.01), t, at)),
  ]), /* Ce que le style fait sortir : un bloc de basalte, un éclair. */ bloc: fait((m) => { ajoute(m, boite(0.94, 0.5, 0.42, 0.05, 2, 3), basalte(2)); ajoute(m, boite(0.8, 0.05, 0.02, 0.008, 1), LUE(CITRON, 0.5), pose([0, 0, 0.215])); }), eclair: fait((m) => { ajoute(m, plaque([[0.06, 4], [-0.2, 2.5], [0.02, 2.55], [-0.16, 1.2], [0.06, 1.25], [0, 0], [0.24, 1.5], [0.03, 1.45], [0.2, 2.8], [0, 2.75], [0.16, 4]], 0.03, 0.004), LUE(VIERGE, 1)); }) } as Jeu;
};

/** Contrat des Académies : l'estrade d'une recrue, un jeton, la feuille à signer. */
export const contrat = (): Jeu => ({
  estrade: fait((m) => { ajoute(m, lisse(tour([[0, 0], [0.84, 0], [0.84, 0.16], [0.78, 0.2], [0, 0.2]], 24, 0.006), 0.5), basalte(1)); ajoute(m, tore(0.79, 0.018, 48, 5), LUE(VIERGE, 0.22), pose([0, 0.2, 0], [Math.PI / 2, 0, 0])); }),
  jeton: fait((m) => { ajoute(m, tour([[0, 0.016], [0.07, 0.016], [0.075, 0.024], [0.098, 0.024], [0.105, 0.016], [0.105, -0.016], [0.098, -0.024], [0, -0.024]], 24, 0.002), or); for (const r of [0.03, 0.055]) ajoute(m, tore(r, 0.005, 20, 4), { ...or, c: "#a8721a" }, pose([0, 0.018, 0], [Math.PI / 2, 0, 0])); }),
  comptoir: fait((m) => { ajoute(m, boite(2.6, 0.1, 0.6, 0.03, 2, 3), M("#5a3a20", 0.5, "boisX", 0.5), pose([0, 0.92, 0])); ajoute(m, boite(2.3, 0.86, 0.4, 0.04, 2, 3), basalte(2), pose([0, 0.44, 0])); ajoute(m, boite(2.3, 0.04, 0.03, 0.01, 1), LUE(CITRON, 0.4), pose([0, 0.8, 0.21])); }),
  feuille: fait((m) => { ajoute(m, boite(0.3, 0.008, 0.4, 0.003, 1), { ...blanc, c: "#f6efda" }); for (let i = 0; i < 5; i++) ajoute(m, boite(0.2 - (i === 4 ? 0.09 : 0), 0.003, 0.012, 0.001, 1), M(BLEU, 0.7), pose([i === 4 ? -0.045 : 0, 0.006, -0.12 + i * 0.05])); ajoute(m, tour([[0, 0.014], [0.03, 0.012], [0.036, 0], [0, 0]], 14, 0), M("#b3340f", 0.4), pose([0.08, 0.004, 0.13])); }),
});

/** Dernier Ego : la haie, la brique, la cible sur son mât, la couronne de lave. */
export const final = (): Jeu => ({
  brique: fait((m) => { ajoute(m, boite(0.52, 0.3, 0.34, 0.035, 2), M("#b9481d", 0.75, "mat", 0.9)); ajoute(m, boite(0.4, 0.02, 0.22, 0.006, 1), M("#8d3212", 0.8, "mat"), pose([0, 0.15, 0])); }),
  haie: fait((m) => { for (const s of [-1, 1]) { ajoute(m, rond(0.025, 0.84, 8, 0.004), metal, pose([s * 0.5, 0.42, 0])); ajoute(m, boite(0.05, 0.04, 0.5, 0.01, 1), metal, pose([s * 0.5, 0.02, 0.18])); } ajoute(m, boite(1.14, 0.12, 0.03, 0.01, 1), blanc, pose([0, 0.84, 0])); for (const x of [-0.42, 0, 0.42]) ajoute(m, boite(0.18, 0.122, 0.034, 0.01, 1), M(BRAISE), pose([x, 0.84, 0])); }),
  cible: fait((m) => { for (const [r, c, z] of [[0.46, "#f4efe2", 0], [0.34, "#e2521c", 0.014], [0.22, "#f4efe2", 0.028], [0.11, "#141a3c", 0.042]] as const) ajoute(m, tour([[0, 0.014], [r, 0.014], [r, -0.014], [0, -0.014]], 36, 0.003), M(c), pose([0, 0, z], [Math.PI / 2, 0, 0])); ajoute(m, tore(0.47, 0.022, 40, 6), metal, pose([0, 0, 0.005])); }),
  mat: fait((m) => { ajoute(m, rond(0.045, 1, 10, 0), metal, pose([0, 0.5, 0])); }),
  couronne: fait((m) => { ajoute(m, tour([[0.17, -0.05], [0.19, -0.045], [0.19, 0.045], [0.17, 0.05]], 30, 0.005), or); for (let i = 0; i < 7; i++) ajoute(m, plaque([[-0.06, 0], [0.06, 0], [0, 0.17]], 0.015, 0.004), i % 2 ? or : LUE(BRAISE, 0.8), pose([Math.sin(i * 0.8976) * 0.18, 0.04, Math.cos(i * 0.8976) * 0.18], [0.12, i * 0.8976, 0])); }),
});

/** Défi du Génie : Obsidienne, un masque de verre noir en cinq faces autour d'un cœur. */
export const masque = (): Jeu => {
  const noir: Matiere = { c: "#0c0b14", r: 0.12, m: 0.2, p: "email", u: 0.2 }, face = (c: [number, number][], z: (x: number, y: number) => number, signe: (m: Maille) => void) => fait((m) => { const g = plaque(c, 0.3, 0.05), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + z(P.getX(i), P.getY(i))); ajoute(m, lisse(g, 0.35), noir); const t = vide(); signe(t); for (let i = 0; i < t.pos.length; i += 3) t.pos[i + 2]! += z(t.pos[i]!, t.pos[i + 1]!) + 0.17; m.idx.push(...t.idx.map((x) => x + m.pos.length / 3)); m.pos.push(...t.pos); m.nor.push(...t.nor); m.col.push(...t.col); m.mat.push(...t.mat); m.mot.push(...t.mot); }), bombe = (x: number, y: number) => -0.16 * x * x - 0.09 * (y - 0.2) ** 2, L = LUE(VIERGE, 0.6), tr = (m: Maille, l: [number, number][], e = 0.03) => ajoute(m, tuyau(l.map(([x, y]): V3 => [x, y, 0]), e, 20, 6), L);
  return {
    // ranger : trois barres ; ordonner : des marches ; régler : un cadran ; calculer : une croix ; construire : deux pans
    "f-ranger": face([[-1.05, 2.5], [1.05, 2.5], [1.35, 1.45], [0.5, 1.15], [0, 1.35], [-0.5, 1.15], [-1.35, 1.45]], bombe, (m) => { for (let i = 0; i < 3; i++) tr(m, [[-0.34, 1.72 + i * 0.22], [0.34, 1.72 + i * 0.22]]); }),
    "f-ordonner": face([[-1.42, 1.36], [-0.56, 1.04], [-0.3, 0.1], [-0.72, -0.35], [-1.36, 0.2]], bombe, (m) => tr(m, [[-1.1, 0.25], [-0.86, 0.25], [-0.86, 0.02], [-0.62, 0.02], [-0.62, -0.1]])), "f-regler": face([[1.42, 1.36], [1.36, 0.2], [0.72, -0.35], [0.3, 0.1], [0.56, 1.04]], bombe, (m) => { ajoute(m, tore(0.16, 0.026, 26, 6), L, pose([0.9, 0.14, 0])); tr(m, [[0.9, 0.14], [1.0, 0.25]]); }),
    "f-calculer": face([[-0.44, 1.06], [0, 1.26], [0.44, 1.06], [0.24, 0.02], [0.3, -0.42], [-0.3, -0.42], [-0.24, 0.02]], (x, y) => bombe(x, y) + 0.3 * Math.max(0, 1 - Math.abs(x) * 3.4), (m) => { tr(m, [[-0.13, 0.5], [0.13, 0.5]]); tr(m, [[0, 0.37], [0, 0.63]]); }),
    "f-construire": face([[-1.28, 0.06], [-0.68, -0.48], [-0.32, -0.55], [0.32, -0.55], [0.68, -0.48], [1.28, 0.06], [0.86, -1.3], [0, -1.95], [-0.86, -1.3]], bombe, (m) => { tr(m, [[-0.26, -1.3], [0, -1.02], [0.26, -1.3]]); tr(m, [[-0.26, -1.3], [0.26, -1.3]]); }),
    coeur: fait((m) => { ajoute(m, lisse(tour([[0, -1], [0.34, -0.5], [0.62, 0], [0.34, 0.55], [0, 1]], 8, 0), 0.2), LUE(VIERGE, 1)); }), oeil: fait((m) => { ajoute(m, plaque([[-0.3, 0], [-0.1, 0.1], [0.28, 0.14], [0.14, -0.08], [-0.12, -0.1]], 0.04, 0.01), LUE(VIERGE, 1)); }),
    tesson: fait((m) => { ajoute(m, lisse(tour([[0, -0.1], [0.08, 0], [0, 0.14]], 4, 0), 0.1), noir); }),
  };
};

/** Revanche : le panneau d'une notion, rond, sur ressort ; il se retourne quand on la réussit. */
export const revanche = (): Jeu => ({
  panneau: fait((m) => { ajoute(m, tour([[0, 0.03], [0.36, 0.03], [0.4, 0.022], [0.4, -0.022], [0.36, -0.03], [0, -0.03]], 36, 0.004), M("#d6c9ac"), pose([0, 0, 0], [Math.PI / 2, 0, 0])); for (const [r, e] of [[0.33, 0.022], [0.2, 0.02]] as const) ajoute(m, tore(r, e, 40, 5), M(BLEU, 0.5), pose([0, 0, 0.03])); ajoute(m, plaque([[-0.12, 0], [-0.05, -0.1], [0.14, 0.1], [0.1, 0.14], [-0.05, -0.02], [-0.085, 0.035]], 0.03, 0.004), LUE(CITRON, 0.3), pose([0, 0, -0.035], [0, Math.PI, 0])); ajoute(m, tore(0.3, 0.02, 40, 5), LUE(CITRON, 0.2), pose([0, 0, -0.03])); }),
  ressort: fait((m) => { ajoute(m, tuyau(Array.from({ length: 80 }, (_, i): V3 => [Math.cos(i * 0.6) * 0.07, i * 0.0125, Math.sin(i * 0.6) * 0.07]), 0.012, 160, 5), metal); ajoute(m, tour([[0, 0], [0.24, 0], [0.18, 0.07], [0, 0.08]], 18, 0.006), caoutchouc); }),
});
