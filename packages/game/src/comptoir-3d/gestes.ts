import { Vector3 } from "three";
import type { Posture } from "../trois-d/personnage";

/** Ce qu'une posture lit en plus : la force du geste, de 0 à 1. */
export type Elan = { force: number };
const S = Math.sin, A = Math.abs;
/** Assis sur une banquette, les pieds devant. */
export const assis = (o: Parameters<Posture>[0]) => { o.acc = 0.95; o.pieds = [new Vector3(-0.12, 0.11, 0.34), new Vector3(0.12, 0.11, 0.38)]; };
/** Les postures des modes joués hors de la salle des ventes, debout et en pied. Chaque mode a les siennes, victoire comprise. */
export const gestes = (m: Elan): Record<string, Posture> => ({
  // ───── le port ─────
  /** La bourse sautille dans sa main droite, il pèse le pour et le contre. */
  soupese: (o, { q, phase }) => { const w = S(q * 2.6 + phase), h = Math.max(0, w) * 0.05; o.suit = 0.5; o.roulis = -0.04; o.tete = [0.06, 0, 0.1 + w * 0.02]; o.mg.set(-0.23, 0.02, 0.07); o.ag.set(0, 0.3, 1); o.md.set(0.19, 0.3 + h, 0.3); o.ad.set(0.15, 1, 0.2); o.coudes = 0.6; },
  /** Le bras qui s'arme, le poids sur la jambe arrière : plus c'est fort, plus il recule. */
  arme: (o, { q }) => { const f = m.force, v = S(q * 15) * 0.006 * f; o.suit = 0.5; o.lacet = 0.25 + f * 0.5; o.tangue = -0.04 - f * 0.12; o.acc = f * 0.22; o.tete = [0, -0.15 * f, 0]; o.mg.set(-0.14, 0.36 + f * 0.05, 0.36); o.ag.set(0, 0.2, 1); o.md.set(0.25 + f * 0.03 + v, 0.2 + f * 0.36, 0.14 - f * 0.36); o.ad.set(0.1, 1, -0.2); o.coudes = 0.8; },
  /** Lâché : tout le corps suit. */
  jette: (o, { q }) => { const k = Math.min(1, q / 0.14), r = Math.exp(-Math.max(0, q - 0.3) * 3); o.vif = q < 0.3; o.suit = 0.5; o.lacet = 0.7 - k * 1.15 * r; o.tangue = -0.14 + k * 0.5 * r; o.acc = 0.12 * r; o.mg.set(-0.24, 0.1, -0.05 * k); o.md.set(0.22 - k * 0.08, 0.62 - k * 0.1 - (1 - r) * 0.4, -0.2 + k * 0.66 * (0.4 + 0.6 * r)); o.ad.set(0.1, 0.4, 1); o.coudes = 0.7; },
  /** À la proue, les bras grands ouverts dans le vent, la tête en arrière. */
  proue: (o, { q }) => { const k = Math.min(1, q * 1.6), w = S(q * 1.5); o.suit = 0; o.tangue = -0.1 * k; o.roulis = w * 0.05; o.lacet = S(q * 0.7) * 0.12; o.tete = [-0.16, S(q * 0.6) * 0.2, w * 0.06]; o.mg.set(-0.26 - k * 0.24, 0.3 + w * 0.03, -0.02); o.md.set(0.26 + k * 0.24, 0.3 - w * 0.03, -0.02); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); o.coudes = 0.45; },
  /** Main en visière, il suit un bateau des yeux. */
  guette: (o, { q, phase }) => { const w = S(q * 0.9 + phase); o.suit = 0.6; o.tangue = -0.02; o.roulis = w * 0.02; o.tete = [-0.03, w * 0.08, 0]; o.md.set(0.1, 0.66, 0.16); o.ad.set(1, 0.1, 0.1); o.mg.set(-0.23, 0.05, 0.08); o.ag.set(0, 0.3, 1); o.coudes = 0.9; },
  /** Le grand salut à celui qui part : le bras balaie, l'autre main sur la hanche. */
  adieu: (o, { q, phase }) => { const w = S(q * 4.2 + phase); o.suit = 0.5; o.roulis = w * 0.05; o.tete = [-0.08, 0, w * 0.08]; o.mg.set(-0.22, 0.05, 0.08); o.ag.set(0, 0.3, 1); o.md.set(0.28 + w * 0.14, 0.72 - A(w) * 0.05, 0.1); o.ad.set(w * 0.5, 1, 0); o.coudes = 0.7; },
  /** Les épaules qui tombent, il hausse les mains : tant pis, la prochaine marée. */
  tantpis: (o, { q }) => { const k = S(Math.min(1, q * 1.3) * 3.14), w = S(q * 1.3); o.suit = 0.3; o.tangue = 0.1; o.tete = [0.16 - k * 0.1, w * 0.1, 0.12 + k * 0.08]; o.mg.set(-0.3 - k * 0.06, 0.1 + k * 0.18, 0.18); o.md.set(0.3 + k * 0.06, 0.1 + k * 0.18, 0.18); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); o.coudes = 0.7; },
  // ───── le marché ─────
  /** Les mains sur l'étal, il présente sa marchandise. */
  etale: (o, { q, phase }) => { const w = S(q * 1.4 + phase); o.suit = 0.4; o.tangue = 0.1; o.roulis = w * 0.03; o.tete = [-0.04, w * 0.12, 0]; o.mg.set(-0.3, 0.22, 0.3); o.md.set(0.3, 0.22, 0.3); o.ag.set(0.6, 0.1, 1); o.ad.set(-0.6, 0.1, 1); o.coudes = 0.7; },
  /** Il tient un panier à deux mains, devant lui. */
  porte: (o, { q }) => { const f = m.force; o.suit = 0.5; o.tangue = 0.02 - f * 0.1; o.roulis = S(q * 2) * 0.02 + S(q * 13) * 0.03 * f; o.tete = [0.1, 0, 0.05]; o.mg.set(-0.15, 0.36 + f * 0.12, 0.4); o.md.set(0.15, 0.36 + f * 0.12, 0.4); o.ag.set(0, 1, 0.2); o.ad.set(0, 1, 0.2); o.coudes = 0.9; },
  /** Main en porte-voix : il appelle le client. */
  harangue: (o, { q, phase }) => { const w = S(q * 3 + phase); o.suit = 0.5; o.tangue = 0.06; o.roulis = w * 0.04; o.tete = [-0.12 + A(w) * 0.06, w * 0.16, 0.04]; o.mg.set(-0.06, 0.58, 0.24); o.ag.set(0, 1, 0.3); o.md.set(0.36, 0.34 + w * 0.06, 0.26); o.ad.set(1, 0.2, 0.3); o.coudes = 0.9; },
  /** Il s'évente de la main, il fait chaud. */
  evente: (o, { q, phase }) => { const w = S(q * 8 + phase); o.suit = 0.35; o.tangue = -0.02; o.roulis = 0.05; o.tete = [-0.1, 0.1, 0.12]; o.mg.set(-0.22, 0.05, 0.08); o.ag.set(0, 0.3, 1); o.md.set(0.16 + w * 0.05, 0.56, 0.24); o.ad.set(0.3 + w * 0.3, 0.3, 1); o.coudes = 0.9; },
  /** Le couffin sur la tête, une main qui le tient, l'autre sur la hanche, et il marche en dansant. */
  portetete: (o, { q }) => { const w = S(q * 4.4), c = Math.cos(q * 4.4); o.suit = 0; o.roulis = w * 0.07; o.lacet = w * 0.16; o.saut = A(w) * 0.03; o.tete = [0, -w * 0.1, -w * 0.05]; o.md.set(0.2, 0.96 + A(w) * 0.01, 0.03); o.ad.set(0.3, 1, 0); o.mg.set(-0.24 - w * 0.02, 0.06, 0.08); o.ag.set(0, 0.3, 1); o.coudes = 0.8; void c; },
  // ───── le pont ─────
  /** Les bras un peu écartés, il cherche l'équilibre. */
  equilibre: (o, { q, phase }) => { const w = S(q * 1.7 + phase); o.suit = 0.3; o.roulis = w * 0.05; o.acc = 0.06; o.tete = [0.04, 0, -w * 0.05]; o.mg.set(-0.38, 0.16 + w * 0.06, 0.1); o.md.set(0.38, 0.16 - w * 0.06, 0.1); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); o.coudes = 0.5; },
  /** Plié sous la charge, les mains aux bretelles. */
  ploie: (o, { q, phase }) => { const w = S(q * 1.3 + phase); o.suit = 0.25; o.tangue = 0.3 + w * 0.02; o.acc = 0.2; o.roulis = w * 0.03; o.tete = [-0.05, 0, 0.04]; o.mg.set(-0.15, 0.32, 0.17); o.md.set(0.15, 0.32, 0.17); o.ag.set(0.2, 1, 0); o.ad.set(-0.2, 1, 0); o.coudes = 0.7; },
  /** Il se ramasse avant le bond : plus c'est fort, plus il est bas. */
  elance: (o, { q }) => { const f = m.force; o.suit = 0.4; o.acc = 0.1 + f * 0.62; o.tangue = 0.12 + f * 0.36; o.tete = [-0.1 - f * 0.2, 0, 0]; const v = S(q * 16) * 0.008 * f; o.mg.set(-0.28, 0.02 + v, 0.1 - f * 0.38); o.md.set(0.28, 0.02 - v, 0.1 - f * 0.38); o.ag.set(0, 0.3, 1); o.ad.set(0, 0.3, 1); o.coudes = 0.6; },
  /** En l'air : bras devant, jambes repliées. */
  vole: (o, { q }) => { const k = Math.min(1, q * 5); o.vif = true; o.suit = 0.2; o.tangue = 0.2 * k; o.acc = 0.25; o.tete = [-0.15, 0, 0]; o.mg.set(-0.3, 0.5, 0.3 * k); o.md.set(0.3, 0.62, 0.3 * k); o.ag.set(0, 0.5, 1); o.ad.set(0, 0.5, 1); o.pieds = [new Vector3(-0.13, 0.26, -0.24), new Vector3(0.13, 0.34, 0.2)]; o.coudes = 0.6; },
  /** La réception : genoux pliés, bras ouverts. */
  recoit: (o, { q }) => { const s = Math.exp(-q * 4); o.acc = 0.12 + s * 0.6; o.tangue = 0.1 + s * 0.2; o.suit = 0.3; o.mg.set(-0.42, 0.22 + s * 0.12, 0.16); o.md.set(0.42, 0.22 + s * 0.12, 0.16); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); o.coudes = 0.5; },
  /** Le sac à bout de bras, tendu vers le guichet. */
  tendsac: (o, { q }) => { const f = m.force; o.suit = 0.7; o.tangue = 0.12 + f * 0.05; o.acc = 0.1; o.roulis = S(q * 2) * 0.02; o.mg.set(-0.16, 0.32, 0.26 + f * 0.1); o.md.set(0.2, 0.4 + f * 0.1, 0.34 + f * 0.1); o.ag.set(0, 1, 0.2); o.ad.set(0, 1, 0.2); o.coudes = 0.7; },
  /** Soulagé : il se redresse, souffle, fait rouler ses épaules. */
  soulage: (o, { q }) => { const k = Math.min(1, q * 1.8), w = S(q * 3); o.suit = 0.3; o.tangue = 0.16 - k * 0.28; o.roulis = w * 0.04; o.saut = Math.max(0, S(q * 3)) * 0.015; o.tete = [-0.12, 0, w * 0.06]; o.mg.set(-0.3, 0.06 + k * 0.03, 0.02); o.md.set(0.3, 0.06 + k * 0.03, 0.02); o.ag.set(0, 0.3, 1); o.ad.set(0, 0.3, 1); o.coudes = 1.1; },
  /** Assis sur la borne, appuyé en arrière, les pieds qui se balancent : arrivé. */
  assisborne: (o, { q }) => { const w = S(q * 2.6), v = S(q * 2.6 + 1.6); o.suit = 0.2; o.acc = 0.9; o.tangue = -0.2; o.roulis = S(q * 1.1) * 0.05; o.tete = [-0.1, S(q * 0.8) * 0.15, S(q * 1.3) * 0.08]; o.mg.set(-0.27, 0.03, -0.2); o.md.set(0.27, 0.03, -0.2); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); o.coudes = 0.35; o.pieds = [new Vector3(-0.14, 0.13 + w * 0.05, 0.5 + w * 0.06), new Vector3(0.14, 0.13 + v * 0.05, 0.5 + v * 0.06)]; },
  /** Il pose une main sur le genou et s'essuie le front. */
  essuie: (o, { q }) => { const w = S(q * 2.4); o.suit = 0.25; o.tangue = 0.34; o.acc = 0.3; o.tete = [-0.12, w * 0.08, 0.05]; o.mg.set(-0.2, -0.16, 0.24); o.ag.set(1, 0, 0.3); o.md.set(0.06 + w * 0.05, 0.62, 0.17); o.ad.set(1, 0.1, 0.1); o.coudes = 0.9; },
  // ───── l'atelier ─────
  /** Le va-et-vient de la scie, l'autre main qui tient la planche. */
  scie: (o, { q }) => { const f = m.force, w = S(q * (4 + f * 7)) * (0.05 + f * 0.05); o.vif = false; o.suit = 0.3; o.tangue = 0.26 + w * 0.5; o.roulis = 0.05; o.tete = [0.16, 0, 0.1]; o.mg.set(-0.17, 0.16, 0.38); o.ag.set(1, 0.1, 0.2); o.md.set(0.17, 0.27 + w * 0.5, 0.3 + w); o.ad.set(0, 1, 0.5); o.coudes = 0.9; },
  /** Petits coups de maillet. */
  martele: (o, { q, phase }) => { const k = Math.max(0, S(q * 7 + phase)); o.suit = 0.35; o.tangue = 0.18; o.tete = [0.14, 0, 0.06]; o.mg.set(-0.12, 0.2, 0.36); o.ag.set(0.4, 0.2, 1); o.md.set(0.2, 0.28 + k * 0.16, 0.34 - k * 0.06); o.ad.set(0, 0.3 + k * 0.8, 1 - k * 0.8); o.coudes = 0.8; },
  /** Un seul grand coup. */
  tape: (o, { q }) => { const k = q < 0.2 ? S((q / 0.2) * 1.57) : Math.max(0, 1 - (q - 0.2) / 0.08); o.vif = true; o.suit = 0.4; o.tangue = 0.2 - k * 0.2; o.mg.set(-0.16, 0.2, 0.34); o.ag.set(0.4, 0.2, 1); o.md.set(0.2, 0.24 + k * 0.5, 0.38 - k * 0.28); o.ad.set(0, 0.2 + k, 1 - k * 1.3); o.coudes = 0.7; },
  /** Il vise d'un œil, le pouce tendu : où poser l'étage ? */
  mesure: (o, { q }) => { const w = S(q * 1.5); o.suit = 0.6; o.tangue = 0.04; o.roulis = 0.05; o.tete = [0, 0, 0.14]; o.mg.set(-0.28, 0.22, 0.3); o.ag.set(0.6, 0.1, 1); o.md.set(0.08 + w * 0.02, 0.46 + w * 0.02, 0.44); o.ad.set(0, 1, 0); o.coudes = 0.7; },
  /** Le maillet sur l'épaule, le poing sur la hanche : bel ouvrage. */
  epaule: (o, { q }) => { const w = S(q * 2.2); o.suit = 0.35; o.tangue = -0.06; o.roulis = 0.06 + w * 0.03; o.tete = [-0.08, w * 0.1, -0.1]; o.mg.set(-0.24, 0.06, 0.06); o.ag.set(0, 0.3, 1); o.md.set(0.25, 0.44 + A(w) * 0.01, 0.15); o.ad.set(0.1, 0.72, -0.7); o.coudes = 1; },
  /** Il se gratte la tête devant son plan. */
  gratte: (o, { q }) => { const w = S(q * 7) * (S(q * 1.1) > 0 ? 1 : 0.1); o.suit = 0.4; o.tangue = 0.1; o.tete = [0.1, 0.05, 0.14]; o.mg.set(-0.26, 0.2, 0.3); o.ag.set(1, 0.1, 0.2); o.md.set(0.16 + w * 0.02, 0.8, 0.05); o.ad.set(0.6, 0.2, -0.4); o.coudes = 1; },
  // ───── le puits ─────
  /** La manivelle du treuil : la main tourne, tout le corps suit. */
  manivelle: (o, { q }) => { const f = m.force, w = q * (1.5 + f * 9), c = Math.cos(w), s = S(w); o.vif = f > 0.5; o.suit = 0.35; o.tangue = 0.12 + c * 0.05 * (0.3 + f); o.roulis = s * 0.04; o.acc = 0.08 + Math.max(0, -s) * 0.06; o.tete = [-0.05, 0, 0.06]; o.mg.set(-0.24, 0.24, 0.26); o.ag.set(1, 0, 0.3); o.md.set(0.26 + c * 0.085, 0.3 + s * 0.085, 0.36); o.ad.set(1, 0, 0); o.coudes = 0.8; },
  /** Les deux mains sur la tablette, il choisit sa tâche. */
  tablette: (o, { q, phase }) => { const w = S(q * 1.3 + phase); o.suit = 0.75; o.tangue = 0.12; o.roulis = w * 0.03; o.tete = [0.06, 0, w * 0.06]; o.mg.set(-0.3, 0.07, 0.34); o.md.set(0.26, 0.09 + Math.max(0, w) * 0.03, 0.36); o.ag.set(0.9, 0, 0.4); o.ad.set(-0.9, 0, 0.4); o.coudes = 0.5; },
  /** Il hisse la corde, main sur main. */
  hisse: (o, { q }) => { const w = S(q * 6.5); o.vif = true; o.suit = 0.5; o.tangue = -0.12 + w * 0.06; o.acc = 0.22; o.tete = [0.16, 0, 0]; o.mg.set(-0.05, 0.3 + w * 0.17, 0.3); o.md.set(0.07, 0.3 - w * 0.17, 0.3); o.ag.set(1, 0, 0); o.ad.set(-1, 0, 0); o.coudes = 1; },
  /** Une fleur sous le nez, l'autre main derrière le dos. */
  respire: (o, { q }) => { const w = S(q * 1.5); o.suit = 0.15; o.tangue = -0.05 - w * 0.03; o.roulis = S(q * 0.9) * 0.04; o.tete = [-0.06 - w * 0.05, S(q * 0.6) * 0.12, 0.1]; o.mg.set(-0.2, 0.0, -0.2); o.ag.set(0.6, 0.2, 0.4); o.md.set(0.17, 0.37 + w * 0.012, 0.27); o.ad.set(0.2, 1, 0.2); o.coudes = 0.9; },
  /** Le menton dans les mains, accoudé à la tablette, il regarde le rond de ciel. */
  accoude: (o, { q }) => { const w = S(q * 1.4); o.suit = 0.25; o.tangue = 0.3; o.acc = 0.16; o.roulis = S(q * 0.7) * 0.03; o.tete = [-0.16, S(q * 0.5) * 0.2, 0.1 + w * 0.02]; o.mg.set(-0.09, 0.52, 0.27); o.md.set(0.09, 0.52, 0.27); o.ag.set(0.2, 1, 0.1); o.ad.set(-0.2, 1, 0.1); o.coudes = 0.35; },
  // ───── le bureau de poste ─────
  /** Le tampon levé, et pan. */
  tamponne: (o, { q }) => { const f = m.force, k = f > 0.01 ? f : q < 0.18 ? 1 - q / 0.18 : 0; o.vif = true; o.suit = 0.5; o.tangue = 0.16 - k * 0.14; o.tete = [0.1, 0, 0.05]; o.mg.set(-0.24, 0.12, 0.34); o.ag.set(0.9, 0, 0.4); o.md.set(0.07, 0.16 + k * 0.42, 0.36 - k * 0.06); o.ad.set(-1, 0, 0.2); o.coudes = 0.8; },
  /** Il serre contre lui ce qu'il aime, la joue posée dessus. */
  enlace: (o, { q }) => { const w = S(q * 2.1); o.suit = 0.15; o.tangue = -0.04; o.roulis = w * 0.09; o.tete = [0.1, 0.1, 0.24 - w * 0.06]; o.mg.set(-0.1, 0.16, 0.3); o.md.set(0.1, 0.28, 0.3); o.ag.set(1, 0, 0); o.ad.set(-1, 0, 0); o.coudes = 1; },
  /** Les paumes ouvertes, les épaules hautes : tant pis, la prochaine fois. */
  hausse: (o, { q }) => { const w = Math.max(0, S(q * 1.9)); o.suit = 0.35; o.saut = w * 0.012; o.tangue = 0.04; o.tete = [0.02, 0, 0.2 * w]; o.mg.set(-0.4, 0.24 + w * 0.07, 0.2); o.md.set(0.4, 0.24 + w * 0.07, 0.2); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); o.coudes = 1.2; },
  /** Il compte ses liasses du pouce. */
  feuillette: (o, { q }) => { const w = S(q * 9); o.suit = 0.3; o.tangue = 0.12; o.tete = [0.18, 0, 0.04]; o.mg.set(-0.07, 0.24, 0.32); o.ag.set(0.9, 0.3, 0); o.md.set(0.07 + w * 0.025, 0.28 + A(w) * 0.03, 0.34); o.ad.set(-0.9, 0.3, 0); o.coudes = 0.8; },
  // ───── le train : tout le monde est assis ─────
  /** Les avant-bras sur la table, il regarde le jeu. */
  attable: (o, { q, phase }) => { const w = S(q * 1.2 + phase); o.suit = 0.4; o.tangue = 0.16; o.roulis = w * 0.025; o.tete = [0.05, 0, w * 0.05]; o.mg.set(-0.2, 0.3, 0.34); o.md.set(0.17, 0.3, 0.36); o.ag.set(1, 0.05, 0.4); o.ad.set(-1, 0.05, 0.4); o.coudes = 0.7; },
  /** Un doigt sur la tempe, l'autre bras replié : il compte trois coups d'avance. */
  cogite: (o, { q, phase }) => { const w = S(q * 1.1 + phase), d = A(S(q * 3.3)) * 0.012; o.suit = 0.45; o.tangue = 0.2; o.roulis = -0.05; o.tete = [0.06, w * 0.06, 0.12]; o.mg.set(-0.02, 0.3, 0.33); o.ag.set(1, 0, 0.1); o.md.set(0.135, 0.68 + d, 0.17); o.ad.set(-0.2, 1, 0); o.coudes = 0.7; },
  /** La main part vers la rangée, deux doigts en pince. */
  cueille: (o, { q }) => { const f = m.force, v = S(q * 20) * 0.02 * Math.max(0, f - 0.4); o.suit = 0.6; o.tangue = 0.2 + f * 0.16; o.roulis = -0.04; o.tete = [0.1, 0, 0.06]; o.mg.set(-0.22, 0.3, 0.32); o.ag.set(1, 0.05, 0.4); o.md.set(0.1 + v, 0.33, 0.38 + f * 0.12); o.ad.set(0.4, 0.5, 1); o.coudes = 0.6; },
  /** Le grattoir dans une main, l'allumette dans l'autre : un seul trait. */
  craque: (o, { q }) => { const f = m.force, k = f < 0.7 ? f / 0.7 : 1 - (f - 0.7) / 0.3; o.vif = true; o.suit = 0.3; o.tangue = 0.1; o.tete = [0.12, 0, 0.06]; o.mg.set(-0.08, 0.42, 0.33); o.ag.set(1, 0.2, 0); o.md.set(0.06 + (1 - k) * 0.2, 0.46 + (f > 0.98 ? 0.06 : 0), 0.36); o.ad.set(0.2, 1, 0.2); o.coudes = 0.9; void q; },
  /** Le bras tendu vers la lanterne, la flamme au bout. */
  tendfeu: (o, { q, haut }) => { const k = Math.min(1, q * 3); o.saut = k * 0.16; o.suit = 0.8; o.tangue = 0.06; o.tete = [-0.2, 0, 0]; o.mg.set(-0.22, 0.28, 0.3); o.ag.set(1, 0.05, 0.4); o.md.set(0.14, 0.56 + k * 0.26 + haut * 0.1, 0.36); o.ad.set(0, 1, 0.3); o.coudes = 0.5; },
  /** La lanterne levée à hauteur des yeux : elle éclaire son rire, il se balance. */
  brandit: (o, { q }) => { const w = S(q * 2.4); o.suit = 0.3; o.tangue = -0.06; o.roulis = w * 0.06; o.tete = [-0.06, 0.12, 0.1 + w * 0.05]; o.mg.set(-0.3, 0.3, 0.26); o.ag.set(1, 0.05, 0.4); o.md.set(0.3, 0.84 + w * 0.02, 0.22); o.ad.set(0, 1, 0.05); o.coudes = 0.8; },
  /** Un bâillement immense, la main devant la bouche, l'autre bras qui s'étire. */
  baille: (o, { q }) => { const t = (q * 0.32) % 1, k = S(Math.min(1, t * 1.5) * 3.14); o.suit = 0.2; o.tangue = 0.08 - k * 0.26; o.roulis = k * 0.06; o.tete = [0.1 - k * 0.34, 0, 0.12]; o.md.set(0.06, 0.48 + k * 0.05, 0.24); o.ad.set(-0.6, 1, 0); o.mg.set(-0.26 - k * 0.18, 0.28 + k * 0.5, 0.26 - k * 0.24); o.ag.set(0, 1, 0.2); o.coudes = 0.8; },
  // ───── le marché sur l'eau ─────
  /** Le billet au-dessus de la lampe, un œil plissé : que dit l'encre ? */
  scrute: (o, { q }) => { const w = S(q * 2); o.suit = 0.5; o.tangue = 0.22 + m.force * 0.05; o.tete = [0.12, 0.06, 0.16 + w * 0.02]; o.mg.set(-0.24, 0.24, 0.3); o.ag.set(1, 0.1, 0); o.md.set(0.06 + w * 0.01, 0.46, 0.44); o.ad.set(-0.5, 1, 0.2); o.coudes = 0.8; },
  /** La main devant la bouche, penché vers le voisin : un bon tuyau. */
  chuchote: (o, { q, phase }) => { const w = S(q * 1.5 + phase); o.suit = 0.4; o.tangue = 0.12; o.roulis = -0.12 + w * 0.03; o.tete = [0.02, 0.2, -0.1]; o.mg.set(-0.22, 0.06, 0.08); o.ag.set(0, 0.3, 1); o.md.set(0.12, 0.56 + w * 0.01, 0.2); o.ad.set(-0.2, 1, 0.3); o.coudes = 0.7; },
  /** Une longue pagaie, sans se presser. */
  pagaie: (o, { q, phase }) => { const a = q * 1.7 + phase, c = Math.cos(a), w = S(a); o.suit = 0.3; o.tangue = 0.08 + w * 0.08; o.lacet = c * 0.16; o.roulis = -0.05 - w * 0.04; o.mg.set(-0.02, 0.5 + w * 0.05, 0.28 + c * 0.1); o.ag.set(0.3, 1, 0); o.md.set(0.24, 0.16 + w * 0.05, 0.26 + c * 0.14); o.ad.set(0.3, 1, 0); o.coudes = 0.8; },
  /** Assis sur sa caisse, il mord dans une mangue et balance les pieds. */
  croque: (o, { q }) => { const k = Math.max(0, S(q * 2.4)), w = S(q * 2.8), v = S(q * 2.8 + 1.7); assis(o); o.suit = 0.25; o.tangue = 0.03; o.roulis = S(q * 1.1) * 0.04; o.tete = [0.08 * k - 0.04, 0, 0.1]; o.mg.set(-0.25, 0.03, -0.05); o.ag.set(0, 0, 1); o.md.set(0.1 + (1 - k) * 0.1, 0.44 + k * 0.05, 0.28 + (1 - k) * 0.06); o.ad.set(-0.3, 1, 0.1); o.coudes = 0.7; o.pieds = [new Vector3(-0.13, 0.14 + w * 0.05, 0.4 + w * 0.06), new Vector3(0.13, 0.14 + v * 0.05, 0.4 + v * 0.06)]; },
  // ───── la tour ─────
  /** Le grappin tourne au-dessus de la tête, de plus en plus vite. */
  tournoie: (o, { q }) => { const f = m.force, a = q * (7 + f * 9), c = Math.cos(a) * 0.04, s = S(a) * 0.04; o.vif = f > 0.4; o.suit = 0.45; o.acc = 0.12 + f * 0.1; o.tangue = -0.06 - f * 0.06; o.roulis = -c * 0.8; o.tete = [-0.14, 0, 0.04]; o.mg.set(-0.34, 0.3, 0.16); o.ag.set(0, 0.4, 1); o.md.set(0.25 + c, 0.86, 0.06 + s); o.ad.set(c * 6, 1, s * 6); o.coudes = 0.7; },
  /** Suspendu à son parasol, les jambes qui pédalent. */
  flotte: (o, { q }) => { const w = S(q * 5), v = S(q * 5 + 3.1); o.vif = true; o.suit = 0.2; o.roulis = S(q * 1.7) * 0.1; o.tangue = 0.04; o.tete = [0.14, 0, 0.05]; o.md.set(0.1, 0.94, 0.1); o.ad.set(0, 1, 0); o.mg.set(-0.34, 0.42 + w * 0.05, 0.14); o.ag.set(0, 0.5, 1); o.coudes = 0.5; o.pieds = [new Vector3(-0.1, 0.16 + w * 0.08, w * 0.16), new Vector3(0.1, 0.16 + v * 0.08, v * 0.16)]; },
  /** Un pied devant, une main à la hampe, l'autre en visière : il regarde loin. */
  conquiert: (o, { q }) => { const w = S(q * 1.3); o.suit = 0.3; o.tangue = -0.03; o.roulis = w * 0.02; o.acc = 0.1; o.tete = [-0.05, w * 0.14, 0]; o.mg.set(-0.36, 0.5, 0.06); o.ag.set(0, 1, 0); o.md.set(0.2, 0.74, 0.18); o.ad.set(1, 0.1, 0.1); o.coudes = 0.8; o.pieds = [new Vector3(-0.15, 0.11, -0.08), new Vector3(0.16, 0.11, 0.3)]; },
  /** Assis au bord du palier, les joues dans les poings, les pieds dans le vide. */
  boude: (o, { q }) => { const w = S(q * 2), v = S(q * 2 + 1.5); assis(o); o.suit = 0.2; o.tangue = 0.3; o.roulis = S(q * 0.7) * 0.03; o.tete = [-0.14, S(q * 0.5) * 0.14, 0.06]; o.mg.set(-0.1, 0.47, 0.27); o.md.set(0.1, 0.47, 0.27); o.ag.set(0.2, 1, 0.1); o.ad.set(-0.2, 1, 0.1); o.coudes = 0.35; o.pieds = [new Vector3(-0.12, 0.12 + w * 0.05, 0.4 + w * 0.05), new Vector3(0.12, 0.12 + v * 0.05, 0.4 + v * 0.05)]; },
  // ───── l'entrepôt ─────
  /** Il tire la corde du palan, une main après l'autre. */
  hale: (o, { q }) => { const f = m.force, a = q * (3 + f * 7), w = S(a), h = (w + 1) / 2; o.vif = f > 0.3; o.suit = 0.4; o.acc = 0.14 + f * 0.1 + h * 0.04; o.tangue = 0.06 + (1 - h) * 0.14; o.roulis = w * 0.05; o.tete = [-0.16, 0.1, 0]; o.mg.set(0.1, 0.36 + h * 0.5, 0.3); o.ag.set(0.2, 1, 0); o.md.set(0.16, 0.36 + (1 - h) * 0.5, 0.28); o.ad.set(-0.2, 1, 0); o.coudes = 0.8; },
  /** La pile penche : les deux bras sur la tête, un œil ouvert. */
  protege: (o, { q }) => { const s = Math.exp(-q * 3); o.acc = 0.3 * (0.6 + 0.4 * s); o.suit = 0.1; o.tangue = 0.2; o.roulis = 0.14 + S(q * 18) * 0.02 * s; o.tete = [0.16, 0, 0.1]; o.mg.set(-0.16, 0.82, 0.16); o.md.set(0.16, 0.82, 0.16); o.ag.set(0.6, 0.6, 0.5); o.ad.set(-0.6, 0.6, 0.5); o.coudes = 1.1; },
  /** Trois fruits en l'air : les mains montent l'une après l'autre. */
  jongle: (o, { q }) => { const a = q * 5.2, u = S(a), v = S(a + 3.1416); o.vif = true; o.suit = 0.25; o.saut = A(S(a)) * 0.03; o.roulis = u * 0.06; o.acc = 0.06; o.tete = [-0.16, u * 0.1, u * 0.06]; o.mg.set(-0.26 + Math.max(0, u) * 0.08, 0.26 + u * 0.1, 0.34); o.md.set(0.26 - Math.max(0, v) * 0.08, 0.26 + v * 0.1, 0.34); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); o.coudes = 0.8; },
  /** Le balai va et vient, le menton sur les mains. */
  balaie: (o, { q }) => { const w = S(q * 2.2); o.suit = 0.15; o.tangue = 0.14; o.roulis = w * 0.05; o.lacet = -0.15 + w * 0.12; o.tete = [0.14, w * 0.08, 0.14]; o.mg.set(0.02 + w * 0.1, 0.2, 0.36); o.ag.set(0.2, 1, 0); o.md.set(0.08 + w * 0.05, 0.46, 0.28); o.ad.set(0.2, 1, 0); o.coudes = 0.9; },
  // ───── l'étude ─────
  /** La plume court sur la feuille penchée, l'autre main tient le bord. */
  paraphe: (o, { q }) => { const f = m.force, w = S(q * (4 + f * 14)) * (0.02 + f * 0.05); o.suit = 0.45; o.tangue = 0.2; o.roulis = -0.04; o.tete = [0.16, 0, 0.1]; o.mg.set(-0.3, 0.2, 0.36); o.ag.set(0.5, 0.2, 1); o.md.set(0.14 + w, 0.26 + S(q * 9) * 0.01, 0.46); o.ad.set(-0.3, 0.6, 0.8); o.coudes = 0.8; },
  /** La plume au menton, il relit. */
  relit: (o, { q, phase }) => { const w = S(q * 0.8 + phase); o.suit = 0.5; o.tangue = 0.14; o.roulis = 0.04 + w * 0.02; o.tete = [0.14 + S(q * 1.7) * 0.03, w * 0.14, 0.08]; o.mg.set(-0.28, 0.18, 0.34); o.ag.set(1, 0.1, 0.2); o.md.set(0.13, 0.46, 0.26); o.ad.set(-0.3, 1, 0.1); o.coudes = 0.7; },
  /** Le contrat roulé devant l'œil, comme une longue-vue ; l'autre main sur la hanche. */
  longuevue: (o, { q }) => { const w = S(q * 0.9), k = Math.min(1, q * 2); o.suit = 0; o.lacet = w * 0.3; o.tangue = -0.06; o.roulis = -0.05; o.tete = [-0.02, 0.05, 0.05]; o.mg.set(-0.24, 0.06, 0.08); o.ag.set(0, 0.3, 1); o.md.set(0.08, 0.4 + k * 0.18, 0.46); o.ad.set(-0.1, 0.1, 1); o.coudes = 1; o.pieds = [new Vector3(-0.15, 0.11, -0.06), new Vector3(0.16, 0.11, 0.22)]; },
  /** Affalé sur le pupitre, la joue dans la main. */
  affale: (o, { q }) => { const w = S(q * 0.8); o.suit = 0.1; o.tangue = 0.34; o.acc = 0.12; o.roulis = 0.1 + w * 0.02; o.tete = [-0.12 + w * 0.04, -0.1, 0.24]; o.mg.set(-0.28, 0.16, 0.36); o.ag.set(1, 0, 0.2); o.md.set(0.14, 0.43, 0.25); o.ad.set(-0.3, 1, 0.1); o.coudes = 0.6; },
  // ───── la halle sous la crue ─────
  /** L'épaule sous la poutre, tout le corps qui pousse. */
  etaye: (o, { q }) => { const f = m.force, v = S(q * 22) * 0.008 * (0.3 + f); o.vif = true; o.suit = 0.2; o.acc = 0.16 + f * 0.1; o.tangue = 0.3 + f * 0.12; o.roulis = 0.06 + v; o.tete = [-0.14, 0.1, -0.08 + v]; o.mg.set(-0.06 + v, 0.52, 0.34); o.ag.set(0.3, 1, 0.3); o.md.set(0.16 + v, 0.34, 0.36); o.ad.set(-0.2, 1, 0.3); o.coudes = 0.9; o.pieds = [new Vector3(-0.14, 0.11, 0.2), new Vector3(0.14, 0.11, -0.34)]; },
  /** Il écope : il se penche, puisse, jette par-dessus l'épaule. */
  ecope: (o, { q, phase }) => { const a = q * 2.4 + phase, w = S(a), u = (w + 1) / 2; o.suit = 0.2; o.tangue = 0.42 - u * 0.34; o.lacet = u * 0.4; o.acc = (1 - u) * 0.16; o.tete = [0.1, 0, 0]; o.mg.set(-0.1 + u * 0.14, 0.12 + u * 0.44, 0.42 - u * 0.16); o.md.set(0.1 + u * 0.14, 0.12 + u * 0.44, 0.42 - u * 0.16); o.ag.set(0, 1, 0.2); o.ad.set(0, 1, 0.2); o.coudes = 0.8; },
  /** La vague arrive : jambes écartées, les bras devant le visage. */
  arcboute: (o, { q }) => { const k = Math.min(1, q * 5), v = S(q * 24) * 0.01; o.vif = true; o.suit = 0.1; o.acc = 0.18 * k; o.tangue = 0.16; o.lacet = -0.3; o.tete = [0.1, 0.1, v]; o.mg.set(-0.16, 0.5 + v, 0.34); o.md.set(0.18, 0.56 + v, 0.3); o.ag.set(0.5, 1, 0); o.ad.set(-0.5, 1, 0); o.coudes = 0.9; o.pieds = [new Vector3(-0.24, 0.11, 0.1), new Vector3(0.24, 0.11, -0.16)]; },
  /** À pieds joints dans la flaque, le parapluie à la main. */
  flaque: (o, { q }) => { const a = (q % 0.76) / 0.76, h = Math.sin(Math.PI * Math.min(1, a * 1.25)) * 0.24, c = a > 0.8 || a < 0.06 ? 0.14 : 0; o.vif = true; o.suit = 0.2; o.saut = h; o.acc = c; o.roulis = S(q * 4.1) * 0.06; o.tete = [-0.1, 0, S(q * 4.1) * 0.1]; o.mg.set(-0.4, 0.34 + h * 0.6, 0.1); o.ag.set(-0.3, 0, 1); o.md.set(0.24, 0.5, 0.2); o.ad.set(0, 1, 0.1); o.coudes = 0.7; o.pieds = [new Vector3(-0.1, 0.11 + h * 0.3, 0.05 + h * 0.5), new Vector3(0.1, 0.11 + h * 0.3, 0.05 + h * 0.5)]; },
  /** Assis dans un baquet, il rame avec une louche. */
  baquet: (o, { q }) => { const a = q * 1.8, c = Math.cos(a), w = S(a); assis(o); o.suit = 0.2; o.tangue = 0.1 + w * 0.05; o.lacet = c * 0.14; o.tete = [0.1, 0, 0.1]; o.mg.set(-0.28, 0.2, 0.2); o.ag.set(1, 0, 0.2); o.md.set(0.38 + w * 0.02, 0.18 + w * 0.05, 0.22 + c * 0.14); o.ad.set(0.2, 1, 0); o.coudes = 0.7; },
  // ───── la salle du tri ─────
  /** Les lettres filent d'une main à l'autre. */
  trie: (o, { q, phase }) => { const a = q * 4.4 + phase, w = S(a), v = S(a + 1.9); o.suit = 0.35; o.tangue = 0.14; o.roulis = S(a * 0.5) * 0.03; o.tete = [0.12, w * 0.1, 0.04]; o.mg.set(-0.2 - Math.max(0, w) * 0.08, 0.24 + A(w) * 0.05, 0.34); o.md.set(0.2 + Math.max(0, v) * 0.1, 0.24 + A(v) * 0.07, 0.34); o.ag.set(0.6, 0.3, 0.6); o.ad.set(-0.6, 0.3, 0.6); o.coudes = 0.7; },
  /** Des lettres jusqu'à la taille : il fouille. */
  cherche: (o, { q, phase }) => { const a = q * 2.6 + phase, w = S(a), v = S(a + 2.2); o.suit = 0.2; o.tangue = 0.24; o.roulis = w * 0.08; o.tete = [0.16, w * 0.16, 0.06]; o.mg.set(-0.3, 0.14 + Math.max(0, w) * 0.2, 0.3); o.md.set(0.3, 0.14 + Math.max(0, v) * 0.2, 0.3); o.ag.set(0.3, 0.4, 1); o.ad.set(-0.3, 0.4, 1); o.coudes = 0.9; },
  /** À cheval sur un avion de papier. */
  chevauche: (o, { q }) => { const w = S(q * 2.1); o.acc = 0.95; o.suit = 0.15; o.tangue = 0.2; o.roulis = w * 0.05; o.tete = [-0.16, 0, w * 0.06]; o.mg.set(-0.16, 0.16, 0.42); o.ag.set(0.3, 0.4, 1); o.md.set(0.34 + w * 0.05, 0.62 + w * 0.05, 0.08); o.ad.set(0.3, 1, 0); o.coudes = 0.7; o.pieds = [new Vector3(-0.27, 0.1, 0.02), new Vector3(0.27, 0.1, 0.02)]; },
  /** La tête seule dépasse : il souffle sur la lettre qui lui chatouille le nez. */
  souffle: (o, { q }) => { const k = Math.max(0, S(q * 1.9)); o.suit = 0.2; o.roulis = S(q * 0.9) * 0.05; o.tete = [-0.1 - k * 0.12, S(q * 0.7) * 0.2, 0.08]; o.mg.set(-0.34, 0.3, 0.2); o.md.set(0.34, 0.3, 0.2); o.ag.set(0, 1, 0.3); o.ad.set(0, 1, 0.3); o.coudes = 1; },
  // ───── la terrasse ─────
  /** Penché sur la maquette, un doigt qui hésite au-dessus des toits. */
  cogite_: (o, { q }) => { const w = S(q * 0.9), v = S(q * 1.7); o.suit = 0.5; o.tangue = 0.2; o.roulis = w * 0.04; o.tete = [0.1, w * 0.12, 0.06]; o.mg.set(-0.14, 0.44, 0.24); o.ag.set(0.3, 1, 0.1); o.md.set(0.16 + w * 0.1, 0.32 + v * 0.02, 0.46); o.ad.set(-0.1, 0.1, 1); o.coudes = 0.7; },
  /** Le petit marteau levé au-dessus d'un toit. */
  martele_: (o, { q }) => { const a = (q * 1.5) % 1, k = a < 0.6 ? a / 0.6 : 1 - (a - 0.6) / 0.4; o.suit = 0.4; o.tangue = 0.2 - k * 0.1; o.tete = [0.12, 0, 0.08]; o.mg.set(-0.24, 0.26, 0.36); o.ag.set(1, 0.1, 0.2); o.md.set(0.2, 0.34 + k * 0.22, 0.4 - k * 0.1); o.ad.set(0, 1, 0.3); o.coudes = 0.7; },
  /** Les deux mains à la ficelle, la tête en l'air, il recule d'un pas. */
  cerfvolant: (o, { q }) => { const w = S(q * 1.7), v = S(q * 3.1); o.suit = 0.2; o.tangue = -0.12 - v * 0.02; o.roulis = 0.05 + w * 0.05; o.lacet = 0.12 + w * 0.08; o.tete = [-0.34, 0.16, 0.06 + w * 0.05]; o.mg.set(-0.16, 0.1 + v * 0.03, 0.34); o.ag.set(0, 1, 0.2); o.md.set(-0.12 + w * 0.05, 0.3 + v * 0.05, 0.38); o.ad.set(-0.2, 1, 0.2); o.coudes = 0.7; o.pieds = [new Vector3(-0.14, 0.11, 0.18), new Vector3(0.14, 0.11, -0.16)]; },
  /** Il arrose une petite pousse, patiemment. */
  arrose: (o, { q }) => { const v = (S(q * 1.3) + 1) / 2; o.suit = 0.2; o.tangue = 0.2; o.roulis = -0.08; o.lacet = -0.2; o.acc = 0.1; o.tete = [0.18, -0.1, -0.1]; o.mg.set(-0.24, 0.06, 0.08); o.ag.set(0, 0.3, 1); o.md.set(0.26, 0.34 + v * 0.05, 0.36); o.ad.set(1, 0.1, 0); o.coudes = 0.8; },
});
/** La mine qui va avec. */
/** Une mine : des yeux (les siens si rien), une bouche, des sourcils. Un raté inquiète, il ne fâche pas. */
export type Mine = [yeux?: "clos" | "ravi", bouche?: "rire" | "oh" | "moue" | "trait", sourcils?: "haut" | "peine"];
export const MINES_PLUS: Record<string, Mine> = { proue: ["ravi", "rire"], adieu: [undefined, "rire"], tantpis: [undefined, "moue", "peine"], arme: [undefined, "trait"], jette: [undefined, "oh"], harangue: [undefined, "rire"], evente: [undefined, "trait"], portetete: ["ravi", "rire"], ploie: [undefined, "trait"], vole: [undefined, "oh"], soulage: ["ravi", "rire"], assisborne: ["ravi", "rire"], essuie: ["clos", "oh", "haut"], scie: [undefined, "trait"], epaule: ["ravi", "rire"], gratte: [undefined, "moue", "peine"], mesure: ["clos"], respire: ["clos", "rire"], accoude: [undefined, "moue", "peine"], hisse: [undefined, "rire"], enlace: ["clos", "rire"], hausse: [undefined, "moue", "haut"], cogite: [undefined, "trait"], cueille: [undefined, "trait"], craque: [undefined, "trait"], tendfeu: [undefined, undefined, "haut"], brandit: ["ravi", "rire"], baille: ["clos", "oh", "haut"], scrute: [undefined, "trait", "haut"], chuchote: [undefined, "rire"], croque: ["ravi", "rire"], tournoie: [undefined, "trait"], flotte: [undefined, "oh", "haut"], conquiert: [undefined, "rire"], boude: [undefined, "moue", "peine"], hale: [undefined, "trait"], protege: ["clos", "trait", "peine"], jongle: ["ravi", "rire"], balaie: [undefined, "moue", "peine"], paraphe: [undefined, "trait"], relit: [undefined, "trait", "haut"], longuevue: [undefined, "rire", "haut"], affale: [undefined, "moue", "peine"], etaye: ["clos", "trait", "peine"], ecope: [undefined, "trait"], arcboute: ["clos", "trait", "peine"], flaque: ["ravi", "rire"], baquet: [undefined, "moue", "peine"], trie: [undefined, undefined], cherche: [undefined, "moue", "peine"], chevauche: ["ravi", "rire"], souffle: [undefined, "oh", "peine"], cogite_: [undefined, "trait", "haut"], martele_: [undefined, "trait"], cerfvolant: ["ravi", "rire"], arrose: [undefined, undefined, "peine"] };
