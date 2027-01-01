import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { Eleve } from "./agent";

/** Un élève quelconque, pour le banc d'images. */
export const personnage = (p: Pieces, i: number, c: Commun, fin: boolean) => new Eleve(p, { hair: i % 8, hairColor: (i * 5 + 1) % 6, skin: i % 4, eyes: i % 4, mark: i % 5, outfit: (i * 2 + 1) % 5 }, c, fin, i);
