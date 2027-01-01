import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { ECHARPES } from "../trois-epreuves/encre";
import { Candidat } from "./candidat";

/** Un candidat quelconque, pour le banc d'images. */
export const personnage = (p: Pieces, i: number, c: Commun, fin: boolean) => { const x = new Candidat(p, { hair: i % 8, hairColor: (i * 5) % 6, skin: (i * 3) % 4, eyes: i % 4, mark: i % 5, outfit: i % 5 }, ECHARPES[i % 6]!, c, fin, null, i), a = x.g.add.bind(x.g); void a; return x; };
