/** Les fichiers 3D du Royaume des Règles. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { serre } from "./commun";
import { cour } from "./cour";
import { jeuInconnu } from "./inconnu";
import { SOLEIL_JARDIN, cuitJardin, jardin, semailles } from "./jardin";
import { publicDeCour } from "./public";
import { SOLEIL, cuitSalle, salle } from "./salle";

export const FICHES: Record<string, Fiche> = {
  salle: () => { const j = salle(); ombres(j, 0.6, null, 196); cuitSalle(j); return { jeu: serre(j, 4), plus: { lampe: SOLEIL } }; },
  cour: () => { const j = cour(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  public: () => { const j = publicDeCour(); ombres(j, 0.25, null, 128); return { jeu: serre(j) }; },
  inconnu: () => { const j = jeuInconnu(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  jardin: () => { const j = jardin(); ombres(j, 0.7, null, 196); cuitJardin(j); return { jeu: serre(j, 4), plus: { lampe: SOLEIL_JARDIN } }; },
  semailles: () => { const j = semailles(); ombres(j, 0.2, null, 196); return { jeu: serre(j) }; },
};
