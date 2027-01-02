import type { Look } from "@p2/pedagogy/client";
import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial, type MeshStandardMaterial } from "three";
import type { Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, type Posture, type Squelette } from "../trois-d/personnage";

/** Plus petit et plus rond qu'un élève d'un autre univers : la tête fait le quart de la taille. */
const COUR: Squelette = { hanche: 0.6, epaule: [0.158, 0.262], cou: 0.535, bras: 0.19, avant: 0.24, cuisse: 0.27, tibia: 0.262, ecart: 0.072, cheville: 0.09 };
const PEAU = ["#ab683f", "#9a5c39", "#c27f50", "#a3643f", "#945939", "#cf9262", "#a3623d", "#deaa7c"], CHEVEUX = ["#1b1220", "#3a1d12", "#6e2f14", "#c77d24", "#8e1f45", "#0b4a50"];
/** Habit et parement : deux jeux par coupe, pour que deux voisins ne se ressemblent pas. */
const HABITS: [string, string][][] = [[["#d92f6b", "#f6ead4"], ["#00908e", "#ffd630"]], [["#4a1f96", "#ffc928"], ["#e5531a", "#f6ead4"]], [["#00706f", "#ffb3cf"], ["#5a2aa3", "#5fd8bf"]], [["#f0a81c", "#a81d52"], ["#5fbfae", "#4a1f96"]], [["#f2e6cf", "#c2315f"], ["#c2315f", "#ffd630"]]];
/** Coupe de chaque habit : bras, avant-bras, jambes ou jupe. */
const COUPE = [{ bras: 0, avant: 0, jupe: 0 }, { bras: 1, avant: 1, jambe: 0 }, { bras: 0, avant: 0, jambe: 1 }, { bras: 1, avant: 1, jambe: 1 }, { bras: 2, avant: 2, jupe: 4 }] as const;
export type Humeur = "calme" | "joie" | "oh" | "moue";

const s = Math.sin, doux = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
/** La cour est raide : on se tient droit, on salue, on désigne. Chacun fête à sa façon. */
const MANIERES: Record<string, Posture> = {
  droit: (o, { q, phase }) => { o.tangue = 0; o.suit = 0.12; o.coudes = 0.9; o.mg.set(-0.07, 0.07, 0.17); o.md.set(0.07, 0.085 + s(q * 0.8 + phase) * 0.004, 0.185); },
  /** Un sceptre tenu droit, à côté de soi. */
  sceptre: (o, { q }) => { o.tangue = -0.02; o.suit = 0.12; o.coudes = 0.9; o.mg.set(-0.16, 0.02, 0.1); o.md.set(0.27, 0.14 + s(q * 0.9) * 0.005, 0.13); },
  mains: (o) => { o.tangue = -0.03; o.suit = 0.15; o.coudes = 1.1; o.mg.set(-0.2, 0.01, 0.07); o.md.set(0.2, 0.01, 0.07); },
  /** Salut : le buste plonge d'un bloc, une main sur le cœur, l'autre s'ouvre. */
  salut: (o, { q }) => { const k = doux(q / 0.35) * (1 - doux((q - 1.15) / 0.5)); o.suit = 0; o.tangue = 0.78 * k; o.acc = 0.16 * k; o.tete = [0.28 * k, 0, 0]; o.coudes = 0.9; o.md.set(0.03, 0.2, 0.15); o.mg.set(-0.22 - 0.2 * k, 0.02 + 0.12 * k, 0.05 - 0.12 * k); },
  /** Il porte une pièce devant lui, à deux mains. */
  porte: (o, { q }) => { o.suit = 0.2; o.tangue = -0.04; o.coudes = 0.8; o.mg.set(-0.11, 0.17 + s(q * 2) * 0.004, 0.27); o.md.set(0.11, 0.17 + s(q * 2) * 0.004, 0.27); },
  /** La main se lève d'un coup, puis désigne la case. */
  ordonne: (o, { q, haut }) => { const k = doux(q / 0.32), v = doux((q - 0.45) / 0.22); o.vif = true; o.suit = 0.35; o.tangue = 0.02 + 0.2 * v; o.lacet = -0.2 * k; o.coudes = 0.7; o.mg.set(-0.19, 0.04, 0.08); o.md.set(0.25 - 0.05 * v, 0.3 + 0.4 * k - (0.42 - haut * 0.1) * v, 0.1 + 0.34 * v); o.tete = [-0.1 + 0.25 * v, 0, 0]; },
  /** De trois quarts contre une porte, l'épaule et les deux mains dessus : elle est à sa gauche (`-g`) ou à sa droite (`-d`). */
  "pousse-g": (o, { q }) => { const p = s(q * 7) * 0.012; o.suit = 0.1; o.tangue = 0.12; o.roulis = 0.2 + p; o.coudes = 0.6; o.mg.set(-0.35, 0.34 + p, 0.12); o.md.set(-0.17, 0.3, 0.3); o.tete = [0.02, 0, -0.12]; },
  "pousse-d": (o, { q }) => { const p = s(q * 7) * 0.012; o.suit = 0.1; o.tangue = 0.12; o.roulis = -0.2 - p; o.coudes = 0.6; o.md.set(0.35, 0.34 + p, 0.12); o.mg.set(0.17, 0.3, 0.3); o.tete = [0.02, 0, 0.12]; },
  /** Il lève sa bougie : ma voix est là. */
  voix: (o, { q }) => { const k = doux(q / 0.3); o.suit = 0.2; o.tangue = -0.05; o.coudes = 0.6; o.mg.set(-0.19, 0.02, 0.08); o.md.set(0.2, 0.1 + 0.46 * k, 0.16); o.tete = [-0.08 * k, 0, -0.05]; },
  regarde: (o) => { o.suit = 0.1; o.tangue = -0.07; o.coudes = 0.9; o.mg.set(-0.07, 0.07, 0.17); o.md.set(0.07, 0.09, 0.18); },
  /** Debout à une table : les mains posées sur son bord. */
  table: (o, { q }) => { o.tangue = 0.06; o.suit = 0.15; o.coudes = 0.9; o.mg.set(-0.2, 0.19, 0.33); o.md.set(0.2, 0.19 + s(q * 1.1) * 0.003, 0.33); },
  /** Penché sur elle, la main droite tendue au-dessus des cases. */
  seme: (o) => { o.tangue = 0.17; o.suit = 0.3; o.coudes = 0.8; o.mg.set(-0.22, 0.16, 0.3); o.md.set(0.16, 0.36, 0.36); o.tete = [0.06, 0, 0]; },
  oups: (o, { q }) => { const k = doux(q / 0.25); o.suit = 0.05; o.tangue = 0.05 + 0.06 * k; o.roulis = 0.05 * k; o.coudes = 0.3; o.mg.set(-0.17, 0.05, 0.12); o.md.set(0.15, 0.28 + 0.24 * k, 0.02 - 0.06 * k); o.tete = [0.12 * k, s(q * 9) * 0.07 * Math.exp(-q * 1.3), 0.16 * k]; },
  /* Le Jeu inversé : debout sur un plateau de velours, les mains sur ses deux rubans */
  suspendu: (o, { q, phase }) => { const u = s(q * 0.9 + phase); o.suit = 0.2; o.tangue = 0.02; o.roulis = u * 0.02; o.coudes = 0.7; o.mg.set(-0.35, 0.3, 0.05); o.md.set(0.35, 0.3, 0.05); },
  glissade: (o, { q }) => { o.vif = true; o.suit = 0; o.acc = 0.2; o.tangue = -0.12; o.coudes = 0.5; o.mg.set(-0.33, 0.47, 0.03); o.md.set(0.33, 0.47, 0.03); o.tete = [0.16, s(q * 7) * 0.05, s(q * 9) * 0.06]; },
  plongeon: (o, { q }) => { o.vif = true; o.suit = 0; o.acc = 0.55 * doux(q / 0.3); o.tangue = -0.16; o.coudes = 0.3; o.mg.set(-0.3, 0.55, 0.06); o.md.set(0.3, 0.55, 0.06); o.tete = [0.1, 0, 0]; },
  grince: (o, { q }) => { const k = Math.exp(-q * 1.8); o.suit = 0; o.acc = 0.16 * k; o.tangue = 0.03; o.roulis = s(q * 30) * 0.03 * k; o.coudes = 0.35; o.mg.set(-0.3, 0.37, 0.07); o.md.set(0.3, 0.37, 0.07); o.tete = [-0.34 * doux(q / 0.3) * (1 - doux((q - 1) / 0.4)), 0, 0.1]; },
  /* Le Pari intellectuel : le maillet posé sur l'épaule, levé, puis abattu devant soi */
  maillet: (o, { q }) => { o.suit = 0.2; o.tangue = -0.03; o.coudes = 0.9; o.mg.set(-0.16, 0.02, 0.09); o.md.set(0.2, 0.17 + s(q * 1.1) * 0.004, 0.16); o.ad.set(0.16, 0.86, -0.5); },
  arme: (o, { q }) => { const k = doux(q / 0.3); o.vif = true; o.suit = 0.1; o.tangue = -0.14 * k; o.coudes = 0.4; o.mg.set(-0.05, 0.2 + 0.3 * k, 0.16); o.md.set(0.08, 0.24 + 0.34 * k, 0.12 - 0.02 * k); o.ad.set(0.04, 0.7, -0.15 - 0.75 * k); o.ag.copy(o.ad); o.tete = [0.14 * k, 0, 0]; },
  abat: (o, { q }) => { const k = Math.min(1, q / 0.13) ** 2, r = doux((q - 0.5) / 0.4); o.vif = true; o.suit = 0; o.tangue = -0.14 + 0.66 * k - 0.3 * r; o.acc = 0.2 * k * (1 - r); o.coudes = 0.4; o.mg.set(-0.05, 0.5 - 0.5 * k, 0.16 + 0.2 * k); o.md.set(0.07, 0.58 - 0.52 * k, 0.1 + 0.27 * k); o.ad.set(0, 0.7 - 1.05 * k, -0.9 + 1.75 * k); o.ag.copy(o.ad); o.tete = [-0.1 * k, 0, 0]; },
  /* La Partie à handicap : les rênes d'une main, la lance de l'autre ; puis la lance pointée */
  cavalier: (o, { q }) => { o.tangue = -0.03; o.suit = 0.2; o.coudes = 0.8; o.mg.set(-0.1, 0.16, 0.28); o.md.set(0.25, 0.17 + s(q * 1.2) * 0.004, 0.1); },
  vise_l: (o) => { o.tangue = 0.1; o.suit = 0.3; o.coudes = 0.7; o.mg.set(-0.1, 0.17, 0.3); o.md.set(0.22, 0.26, 0.17); o.tete = [-0.06, 0, 0]; },
  /* fêtes */
  tourne: (o, { q }) => { o.vif = true; o.suit = 0; const u = s(q * 3.6); o.lacet = u * 0.55; o.roulis = -u * 0.07; o.coudes = 0.5; o.mg.set(-0.34, 0.14 - u * 0.1, 0.09); o.md.set(0.34, 0.14 + u * 0.1, 0.09); o.tete = [-0.06, -u * 0.35, u * 0.1]; },
  bravo: (o, { q }) => { const k = Math.abs(s(q * 8.5)) * 0.09; o.suit = 0.1; o.coudes = 0.8; o.vif = true; o.mg.set(-0.025 - k, 0.3, 0.2); o.md.set(0.025 + k, 0.3, 0.2); o.tete = [-0.08, 0, s(q * 4.2) * 0.08]; },
  poing: (o, { q, phase }) => { o.vif = true; o.suit = 0; o.saut = Math.max(0, s(q * 5.4 + phase)) * 0.13; o.coudes = 0.35; o.mg.set(-0.17, 0.02, 0.12); o.md.set(0.19, 0.62 + s(q * 10.8) * 0.02, 0.06); o.tete = [-0.16, 0, -0.06]; },
  joues: (o, { q }) => { o.vif = true; o.suit = 0; o.coudes = 0.5; o.roulis = s(q * 5) * 0.1; o.mg.set(-0.15, 0.39, 0.13); o.md.set(0.15, 0.39, 0.13); o.tete = [-0.06, 0, s(q * 5) * 0.1]; },
  /* Une fin par lieu : il brandit, il bondit sur le coussin, il salue de sa porte, il serre son lot, il lève le grand sceau */
  brandit: (o, { q }) => { const k = doux(q / 0.35), u = s(q * 3); o.vif = true; o.suit = 0; o.tangue = -0.08; o.roulis = u * 0.035; o.coudes = 0.5; o.mg.set(-0.25, 0.1 + 0.06 * k, 0.16 + 0.14 * k); o.md.set(0.25, 0.1 + 0.06 * k, 0.16 + 0.14 * k); o.tete = [-0.1, 0, u * 0.05]; },
  rebond: (o, { q, phase }) => { const t = (q * 1.3 + phase * 0.31) % 1, h = 4 * t * (1 - t); o.vif = true; o.suit = 0; o.saut = h * 0.62; o.acc = 0.3 * Math.max(0, 1 - h * 3); o.coudes = 0.5; o.roulis = s(phase * 3 + q * 2) * 0.08; o.mg.set(-0.36, 0.3 + h * 0.34, 0.08); o.md.set(0.36, 0.3 + h * 0.34, 0.08); o.tete = [-0.1, 0, 0]; },
  signe: (o, { q }) => { const u = s(q * 8.5); o.suit = 0; o.vif = true; o.roulis = -0.1; o.coudes = 0.5; o.mg.set(-0.16, 0.02, 0.11); o.md.set(0.28 + u * 0.08, 0.72 - Math.abs(u) * 0.03, 0.1); o.tete = [-0.05, 0, 0.12]; },
  serre: (o, { q }) => { const u = s(q * 2.6); o.suit = 0; o.tangue = -0.1; o.roulis = u * 0.07; o.coudes = 1.1; o.mg.set(-0.2, 0.17, 0.35); o.md.set(0.2, 0.21, 0.35); o.tete = [-0.04, 0, u * 0.1]; },
  triomphe: (o, { q }) => { const k = doux(q / 0.3); o.vif = true; o.suit = 0; o.tangue = -0.07; o.roulis = s(q * 2.4) * 0.03; o.coudes = 0.7; o.mg.set(-0.19, 0.03, 0.09); o.md.set(0.24, 0.14 + 0.55 * k + s(q * 5) * 0.015, 0.1); o.ad.set(0.08, 0.95, 0.12); o.tete = [-0.12, 0, -0.06]; },
  /** Il jette ses écus en l'air, à pleines mains. */
  /** Suspendu à un anneau, à deux mains : les jambes ballantes. */
  emporte: (o, { q }) => { o.vif = true; o.suit = 0; o.tangue = 0.06 * s(q * 1.35); o.acc = 0; o.coudes = 0.35; o.mg.set(-0.2, 0.84, 0.06); o.md.set(0.2, 0.84, 0.06); o.tete = [-0.16, 0, s(q * 1.1) * 0.06]; },
  /** Debout sur un ressort : les bras en balancier, tout le corps suit. */
  ressort: (o, { q }) => { const t = q * 5.2, h = 0.5 + 0.5 * s(t); o.vif = true; o.suit = 0; o.roulis = -s(q * 2.6) * 0.07; o.tangue = -0.05; o.acc = 0.1 * (1 - h); o.coudes = 0.5; o.mg.set(-0.36, 0.2 + 0.3 * h, 0.1); o.md.set(0.36, 0.2 + 0.3 * (1 - h), 0.1); o.tete = [-0.08, 0, s(q * 2.6) * 0.09]; },
  pluie: (o, { q }) => { const t = (q * 1.15) % 1, h = doux(t / 0.32) * (1 - doux((t - 0.55) / 0.4)); o.vif = true; o.suit = 0; o.tangue = 0.22 - 0.34 * h; o.acc = 0.12 * (1 - h); o.coudes = 0.5; o.mg.set(-0.16 - 0.14 * h, 0.08 + 0.58 * h, 0.24 - 0.12 * h); o.md.set(0.16 + 0.14 * h, 0.08 + 0.58 * h, 0.24 - 0.12 * h); o.tete = [0.16 - 0.3 * h, 0, s(q * 2) * 0.05]; },
  /* La Réalité inversée : il arme le bras et lance ; puis il fait signe, debout dans sa lune, une main sur la tringle */
  jette: (o, { q }) => { const k = doux(q / 0.16), v = doux((q - 0.16) / 0.13), r = doux((q - 0.75) / 0.4); o.vif = true; o.suit = 0.4; o.lacet = (-0.45 * k + 0.85 * v) * (1 - r); o.tangue = -0.1 * k + 0.26 * v * (1 - r); o.coudes = 0.5; o.mg.set(-0.22, 0.14 + 0.14 * k * (1 - v), 0.14); o.md.set(0.26 - 0.1 * v, 0.2 + 0.34 * k - 0.16 * v - 0.2 * r, 0.1 - 0.2 * k + 0.5 * v - 0.25 * r); },
  lune: (o, { q, phase }) => { const u = s(q * 6.5 + phase); o.vif = true; o.suit = 0; o.tangue = -0.05; o.roulis = -0.08 + s(q * 1.5 + phase) * 0.04; o.coudes = 0.6; o.md.set(0.26, 0.34, 0.03); o.mg.set(-0.3 - u * 0.07, 0.6 - Math.abs(u) * 0.03, 0.12); o.tete = [-0.08, 0.1, -0.1]; },
  /* Le Défi du maître du jeu : il pèse sur une poignée ; puis, debout sur le grand balancier, il penche à chaque aller */
  pese: (o, { q }) => { const k = doux(q / 0.22); o.vif = true; o.suit = 0.3; o.acc = 0.16 * k; o.tangue = 0.05 + 0.12 * k; o.coudes = 0.6; o.mg.set(-0.07, 0.62 - 0.42 * k, 0.26); o.md.set(0.07, 0.62 - 0.42 * k, 0.26); o.tete = [-0.12, 0, 0]; },
  balance: (o, { q }) => { const u = s(q * 1.9); o.vif = true; o.suit = 0; o.roulis = -u * 0.16; o.tangue = -0.04; o.acc = 0.05 + 0.04 * Math.abs(u); o.coudes = 0.5; o.mg.set(-0.34, 0.16 + u * 0.12, 0.12); o.md.set(0.34, 0.16 - u * 0.12, 0.12); o.tete = [-0.1, u * 0.2, -u * 0.14]; },
  /* Le Jeu à information incomplète : la longue perche à deux mains, puis la pose pour le portrait, une attitude après l'autre */
  perche: (o, { q }) => { o.suit = 0.45; o.tangue = -0.06; o.coudes = 0.8; o.mg.set(-0.02, 0.16 + s(q * 3) * 0.004, 0.24); o.md.set(0.1, 0.36 + s(q * 3) * 0.006, 0.24); },
  hisse: (o, { q, phase }) => { o.vif = true; o.suit = 0; o.saut = Math.max(0, s(q * 7)) * 0.11; o.roulis = s(q * 3.5) * 0.08; o.coudes = 0.6; o.mg.set(-0.24, 0.36 + s(q * 7 + phase) * 0.05, 0.16); o.md.set(0.16, 0.34, 0.2); o.tete = [-0.1, -0.15, s(q * 3.5) * 0.08]; },
  portrait: (o, { q }) => { const t = q / 1.7, n = Math.floor(t) % 3, k = doux((t % 1) / 0.16), e = (x: number, y: number, z: number) => [x, y, z][n]! * k + [z, x, y][n]! * (1 - k); o.suit = 0; o.tangue = -0.06; o.roulis = e(0.05, -0.06, 0.02); o.lacet = e(0.3, -0.3, 0); o.coudes = e(1.2, 0.9, 1.2); o.mg.set(e(-0.17, -0.1, -0.15), e(0, 0.2, 0.02), e(0.07, 0.2, 0.09)); o.md.set(e(0.06, 0.34, 0.15), e(0.36, 0.3, 0.02), e(0.17, 0.14, 0.09)); o.tete = [e(-0.06, -0.12, -0.1), e(-0.2, 0.28, 0), e(0.1, -0.1, 0.03)]; },
  /* Le Grand tournoi : du haut de son char, il salue d'un côté, puis de l'autre, la main sur le cœur */
  parade: (o, { q }) => { const u = Math.max(-1, Math.min(1, s(q * 1.45) * 1.7)), k = Math.abs(u), v = s(q * 7) * 0.045 * k, e = u > 0 ? 1 : 0; o.vif = true; o.suit = 0; o.lacet = u * 0.5; o.tangue = -0.07 + 0.1 * (1 - k); o.coudes = 0.6; o.md.set(0.1 + 0.28 * e * k, 0.22 + 0.34 * e * k, 0.2 - 0.1 * e * k + v); o.mg.set(-0.1 - 0.28 * (1 - e) * k, 0.22 + 0.34 * (1 - e) * k, 0.2 - 0.1 * (1 - e) * k + v); o.tete = [-0.06 + 0.12 * (1 - k), u * 0.25, u * 0.06]; },
  fier: (o, { q }) => { o.suit = 0; o.tangue = -0.1; o.coudes = 1.2; o.mg.set(-0.14, 0, 0.09); o.md.set(0.14, 0, 0.09); o.tete = [-0.14, s(q * 2.2) * 0.22, 0]; },
};
export const FETES = ["poing", "bravo", "joues", "tourne", "fier"] as const;

/** Un enfant de la cour : ses habits, son visage qui change d'humeur, ses yeux qui suivent et qui clignent. */
export class Courtisan extends Personnage {
  readonly mat: MeshStandardMaterial; readonly jupe: Mesh | null; private visages: Record<Humeur, Mesh>; private yeux = new Group(); private iris: Mesh; private cligne = 1; /** L'ombre douce sous ses pieds : elle dit s'il touche le sol. */ private tache: Mesh & { material: ShaderMaterial }; private balance = 0;
  constructor(p: Pieces, readonly look: Look, cm: Commun, fin: boolean, readonly i: number) {
    const k = look.outfit % 5, c = COUPE[k]!, [v, q] = HABITS[k]![look.hairColor % 2]!, mk = look.mark % 5, mat = matiere(cm, { fin, couleurs: [new Color(CHEVEUX[look.hairColor % 6]), new Color(v), new Color(q), new Color(PEAU[(look.skin % 4) + (look.hairColor % 3 === 2 ? 4 : 0)])] });
    super({ pieces: p, matiere: mat, tete: ["tete", `cheveux-${look.hair % 8}`, ...(mk ? [`marque-${mk}`] : [])], corps: { torse: `torse-${k}`, bras: `bras-${c.bras}`, avant: `avant-${c.avant}`, cuisse: `cuisse-${"jambe" in c ? c.jambe : 0}`, tibia: `tibia-${"jambe" in c ? c.jambe : 0}` }, squelette: COUR, phase: i * 1.7, postures: MANIERES }); this.mat = mat; this.posture = "droit";
    const m = (x: string) => new Mesh(p.geo[x]!, mat); this.jupe = "jupe" in c ? m(`jupe-${c.jupe}`) : null; if (this.jupe) { this.g.add(this.jupe); this.jambes = false; }
    this.iris = m("iris"); this.yeux.add(m(`oeil-${look.eyes % 4}`), this.iris); this.visages = { calme: m("h-calme"), joie: m("h-joie"), oh: m("h-oh"), moue: m("h-moue") }; this.tete.add(this.yeux, ...Object.values(this.visages)); this.humeur = "calme"; this.tache = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: 1 } }, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float k;void main(){float d=1.-smoothstep(.12,1.,length(v));gl_FragColor=vec4(.09,.03,.08,d*d*k);}" })) as Mesh & { material: ShaderMaterial }; this.tache.rotation.x = -Math.PI / 2; this.tache.position.y = 0.012; this.tache.renderOrder = 2; this.g.add(this.tache);
  }
  set humeur(h: Humeur) { for (const [k, o] of Object.entries(this.visages)) o.visible = k === h; }
  /** Sa fête à lui. */
  get fete() { return FETES[(this.look.hair + this.look.outfit * 2 + this.i) % FETES.length]!; }
  override avance(dt: number, t: number) {
    super.avance(dt, t); const b = this.bassin; if (this.jupe) { this.balance += (b.position.z * 0.5 - this.balance) * (1 - Math.exp(-dt * 8)); this.jupe.position.set(0, b.position.y - COUR.hanche, this.balance); this.jupe.rotation.set(-this.balance * 0.5, b.rotation.y * 0.8, b.rotation.z * 0.7); if (this.jupe.position.y < 0) { this.jupe.scale.y = (COUR.hanche + this.jupe.position.y) / COUR.hanche; this.jupe.position.y = 0; } else this.jupe.scale.y = 1; }
    const saut = Math.max(0, b.position.y - COUR.hanche), l = (this.jupe ? 0.72 : 0.56) * (1 - Math.min(0.4, saut)); this.tache.scale.set(l, l * 0.8, 1); this.tache.material.uniforms.k!.value = 0.62 / (1 + saut * 7); this.tache.position.y = 0.012;
    // un battement de paupières toutes les trois ou quatre secondes, jamais en même temps que le voisin
    const w = (t * 0.29 + this.phase * 0.37) % 1, f = w < 0.035 ? Math.abs(w / 0.0175 - 1) : 1; this.cligne += (f - this.cligne) * (1 - Math.exp(-dt * 40)); this.yeux.scale.y = Math.max(0.07, this.cligne); this.yeux.position.y = 0.012 * (1 - this.yeux.scale.y);
    this.iris.position.x = Math.max(-0.009, Math.min(0.009, this.tete.rotation.y * 0.02 + s(t * 0.7 + this.phase) * 0.003));
  }
  /** Les yeux et la bouche n'ont pas d'ombre à eux ; en image légère, seuls la tête, le buste et la jupe en portent une. */
  ombres(fin: boolean) { this.ombre(true); const garde = new Set<unknown>([this.tete, this.bassin]); this.g.traverse((o) => { const x = o as Mesh; if (x.isMesh && (x === this.tache || x.parent === this.yeux || Object.values(this.visages).includes(x) || (!fin && x !== this.jupe && !garde.has(x.parent) && !garde.has(x)))) x.castShadow = false; }); }
  override couches(...n: number[]) { super.couches(...n); this.tache.layers.set(0); }
  override detruit() { super.detruit(); this.tache.geometry.dispose(); this.tache.material.dispose(); this.mat.dispose(); }
}
