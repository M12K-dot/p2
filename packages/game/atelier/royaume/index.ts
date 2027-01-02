/** Les fichiers 3D du Royaume des Règles. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { cour } from "./cour";
import { jeuInconnu } from "./inconnu";
import { SOLEIL, cuitSalle, salle } from "./salle";

export const FICHES: Record<string, Fiche> = {
  salle: () => { const j = salle(); ombres(j, 0.6, null, 196); cuitSalle(j); return { jeu: j, plus: { lampe: SOLEIL } }; },
  cour: () => { const j = cour(); ombres(j, 0.3, null, 196); return { jeu: j }; },
  inconnu: () => { const j = jeuInconnu(); ombres(j, 0.3, null, 196); return { jeu: j }; },
};
