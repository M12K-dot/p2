import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { Commis } from "./commis";

/** Une personne quelconque, pour le banc d'images. */
export const personnage = (p: Pieces, i: number, c: Commun, fin: boolean) => new Commis(p, { hair: i % 8, hairColor: [0, 4, 0, 1, 3, 0, 2, 0][i % 8]!, skin: [0, 1, 0, 2, 1, 3, 1, 0][i % 8]!, eyes: i % 4, mark: (i * 2 + 1) % 5, outfit: i % 5 }, c, fin, i);
