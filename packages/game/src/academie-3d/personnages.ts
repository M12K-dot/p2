import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { Exorciste } from "./eleve";

/** Un élève quelconque, pour le banc d'images. */
export const personnage = (p: Pieces, i: number, c: Commun, fin: boolean) => { const e = new Exorciste(p, { hair: i % 8, hairColor: (i * 5) % 6, skin: i % 4, eyes: [0, 3, 2, 1][i % 4]!, mark: i % 5, outfit: i % 5 }, c, fin, i); e.trace = 0.55; return e; };
