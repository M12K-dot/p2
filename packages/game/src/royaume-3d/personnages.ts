import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { Courtisan } from "./courtisan";

/** Un enfant de la cour quelconque, pour le banc d'images. */
export const personnage = (p: Pieces, i: number, c: Commun, fin: boolean) => { const a = new Courtisan(p, { hair: i % 8, hairColor: (i * 5 + 1) % 6, skin: (i * 3) % 4, eyes: i % 4, mark: i % 5, outfit: i % 5 }, c, fin, i), h = (["calme", "joie", "oh", "moue"] as const)[Math.floor(i / 2) % 4]!; a.humeur = h; return a; };
