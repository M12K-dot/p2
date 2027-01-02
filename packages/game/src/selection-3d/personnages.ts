import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { Athlete } from "./athlete";

/** Un joueur quelconque, pour le banc d'images. */
export const personnage = (p: Pieces, i: number, c: Commun, fin: boolean) => { const a = new Athlete(p, { hair: i % 8, hairColor: (i * 5 + 1) % 6, skin: i % 4, eyes: i % 4, mark: i % 5, outfit: (i * 2 + 1) % 5 }, c, fin, i * 3, (i % 2) as 0 | 1); if (i % 5 === 3) a.gante = true; a.vise.set(0, 1.5, 9); return a; };
