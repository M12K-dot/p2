import { Vector3 } from "three";
import type { Posture } from "../trois-d/personnage";

const S = Math.sin, A = Math.abs;
/** Façons de gagner : chaque mode a la sienne, pour qu'une fin se reconnaisse sans lire son titre. Une valeur au signe du pas donne le rythme. */
export const VICTOIRES: Record<string, Posture> = {
  /** Un grand salut du bras au large, l'autre main sur la hanche. */
  signe: (o, { q, phase }) => { o.vif = true; const w = S(q * 5 + phase * 0.3); o.roulis = w * 0.07; o.tete = [-0.12, 0, w * 0.1]; o.mg.set(-0.27, 0.13, 0.05); o.md.set(0.34 + w * 0.17, 0.84 - A(w) * 0.04, 0.1); o.coudes = 0.8; },
  /** Tope avec le voisin de droite. */
  tope: (o, { q }) => { o.vif = true; const k = Math.pow(A(S(q * 2.6)), 3); o.suit = 0; o.lacet = -0.3 - k * 0.25; o.saut = k * 0.05; o.tete = [-0.05, -0.4, 0]; o.mg.set(-0.2, 0.3, 0.2); o.md.set(0.3 + k * 0.2, 0.5 + k * 0.28, 0.16); },
  /** Tope avec le voisin de gauche. */
  tope2: (o, { q }) => { o.vif = true; const k = Math.pow(A(S(q * 2.6)), 3); o.suit = 0; o.lacet = 0.3 + k * 0.25; o.saut = k * 0.05; o.tete = [-0.05, 0.4, 0]; o.md.set(0.2, 0.3, 0.2); o.mg.set(-0.3 - k * 0.2, 0.5 + k * 0.28, 0.16); },
  /** Les bras en ailes, penché d'un côté puis de l'autre, tous ensemble. */
  ailes: (o, { t, phase }) => { o.vif = true; const w = S(t * 1.9 + phase * 0.12); o.suit = 0; o.roulis = w * 0.16; o.tangue = 0.1; o.tete = [-0.1, 0, -w * 0.12]; o.mg.set(-0.56, 0.5 - w * 0.08, 0.02); o.md.set(0.56, 0.5 + w * 0.08, 0.02); },
  /** Poings sur les hanches, menton haut : le héros, la cape au vent. */
  heros: (o, { q }) => { o.suit = 0; o.tangue = -0.1; o.lacet = S(q * 0.9) * 0.1; o.tete = [-0.16, S(q * 0.9) * 0.28, 0]; o.coudes = 1; o.mg.set(-0.245, 0.11, 0.04); o.md.set(0.245, 0.11, 0.04); o.pieds = [new Vector3(-0.2, 0.11, 0.02), new Vector3(0.2, 0.11, 0.02)]; },
  /** Une danse de couloir : les bras balaient d'un côté, les hanches de l'autre. */
  danse: (o, { q, phase }) => { o.vif = true; const w = S(q * 5.4 + phase * 0.2), h = A(S(q * 5.4)); o.suit = 0; o.roulis = -w * 0.13; o.lacet = w * 0.3; o.acc = 0.1 + h * 0.12; o.tete = [0, 0, w * 0.16]; o.mg.set(-0.08 + w * 0.27, 0.34 + h * 0.1, 0.27); o.md.set(0.1 + w * 0.27, 0.44 + h * 0.08, 0.27); },
  /** Coups de poing en l'air, l'un après l'autre. */
  poings: (o, { q, phase }) => { o.vif = true; const g = Math.max(0, S(q * 6 + phase)), d = Math.max(0, -S(q * 6 + phase)); o.suit = 0; o.saut = (g + d) * 0.05; o.lacet = (g - d) * 0.24; o.tete = [-0.16, 0, 0]; o.mg.set(-0.2, 0.3 + g * 0.58, 0.18 - g * 0.08); o.md.set(0.2, 0.3 + d * 0.58, 0.18 - d * 0.08); },
  /** Bras sur les épaules du voisin, la rangée se balance d'un même mouvement. */
  rangee: (o, { t }) => { o.vif = true; const w = S(t * 3.1); o.suit = 0; o.roulis = w * 0.13; o.saut = A(w) * 0.03; o.tete = [-0.06, 0, -w * 0.1]; o.mg.set(-0.47, 0.5, -0.04); o.md.set(0.47, 0.5, -0.04); },
  /** Un doigt sur la bouche, un petit hochement : personne n'a rien vu. */
  complice: (o, { q, phase }) => { o.suit = 0; o.lacet = -0.16; o.tangue = 0.08; o.tete = [0.06 + S(q * 3 + phase) * 0.07, 0.1, 0.12]; o.mg.set(-0.245, 0.11, 0.04); o.md.set(0.03, 0.525, 0.25); o.coudes = 0.5; },
  /** Le salut de fin de spectacle : on s'incline, on se redresse. */
  reverence: (o, { q, phase }) => { const k = Math.max(0, S(q * 1.9 - 0.4 + phase * 0.2)); o.suit = 0; o.tangue = k * 0.75; o.tete = [k * 0.25 - 0.08, 0, 0]; o.mg.set(-0.02, 0.3, 0.2); o.md.set(0.24 + k * 0.28, 0.2 + k * 0.1, 0.02 - k * 0.1); },
  /** La lanterne levée au-dessus de la tête, qui se balance. */
  lueur: (o, { q, phase }) => { o.vif = true; const w = S(q * 3.4 + phase * 0.3); o.suit = 0; o.roulis = w * 0.05; o.saut = A(w) * 0.03; o.tete = [-0.2, 0, 0]; o.mg.set(-0.2, 0.34, 0.24); o.md.set(0.2 + w * 0.12, 0.84, 0.12); },
  /** La main en cornet, il crie la nouvelle à toute l'école. */
  annonce: (o, { q, phase }) => { o.vif = true; const k = A(S(q * 4.2 + phase)); o.suit = 0; o.tangue = -0.06 - k * 0.07; o.saut = k * 0.03; o.lacet = 0.72 + S(q * 1.3 + phase) * 0.12; o.tete = [-0.16, 0, 0]; o.mg.set(-0.3, 0.72 + k * 0.1, 0.06); o.md.set(0.05, 0.62, 0.36); o.ad.set(0, 1, 0.1); },
};
/** Carrures : tout le monde n'a pas la même taille. */
export const CARRURES = [[1, 1], [0.91, 1.04], [1.08, 0.95], [0.96, 1.14], [1.04, 1.06], [0.93, 0.92]] as const;
