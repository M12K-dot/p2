/** Les fichiers 3D du Royaume des Règles. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { serre } from "./commun";
import { cour } from "./cour";
import { jeuInconnu } from "./inconnu";
import { laPorte } from "./porte";
import { publicDeCour } from "./public";
import { SOLEIL_REMPARTS, cuitRemparts, remparts } from "./remparts";
import { SOLEIL, cuitSalle, salle } from "./salle";

export const FICHES: Record<string, Fiche> = {
  salle: () => { const j = salle(); ombres(j, 0.6, null, 196); cuitSalle(j); return { jeu: serre(j, 4), plus: { lampe: SOLEIL } }; },
  remparts: () => { const j = remparts(); ombres(j, 0.6, null, 196); cuitRemparts(j); return { jeu: serre(j, 2), plus: { lampe: SOLEIL_REMPARTS } }; },
  porte: () => { const j = laPorte(); ombres(j, 0.25, null, 128); return { jeu: serre(j) }; },
  cour: () => { const j = cour(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  public: () => { const j = publicDeCour(); ombres(j, 0.25, null, 128); return { jeu: serre(j) }; },
  inconnu: () => { const j = jeuInconnu(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
};
