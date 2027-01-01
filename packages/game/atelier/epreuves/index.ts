/** Les fichiers 3D des Trois Épreuves. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { candidats } from "./candidats";
import { AUBE, champ, cuitChamp, pierres } from "./champ";

export const FICHES: Record<string, Fiche> = {
  candidats: () => { const j = candidats(); ombres(j, 0.35, null, 196); return { jeu: j }; },
  champ: () => { const j = champ(); ombres(j, 1.1, null, 128); cuitChamp(j); return { jeu: j, plus: { lampe: AUBE } }; },
  pierres: () => { const j = pierres(); ombres(j, 0.5, null, 128); return { jeu: j }; },
};
