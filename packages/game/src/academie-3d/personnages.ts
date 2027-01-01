import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { Exorciste } from "./eleve";

/** Un élève quelconque, pour le banc d'images. */
export const personnage = (p: Pieces, i: number, c: Commun, fin: boolean) => { const e = new Exorciste(p, { hair: [0, 1, 5, 7, 2, 3, 4, 6][i % 8]!, hairColor: [0, 0, 2, 4, 0, 1, 3, 5][i % 8]!, skin: i % 4, eyes: [0, 3, 2, 1][i % 4]!, mark: i % 5, outfit: i % 5 }, c, fin, i); e.trace = 0.55; return e; };
