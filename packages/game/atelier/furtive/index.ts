/** Les fichiers 3D de La Classe Furtive. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { AUTOMATES } from "./automates";
import { eleves } from "./eleves";
import { POURSUITE, cuitGymnase, gymnase } from "./gymnase";

export const FICHES: Record<string, Fiche> = {
  gymnase: () => { const j = gymnase(); ombres(j, 0.7, null, 196); cuitGymnase(j); return { jeu: j, plus: { lampe: POURSUITE } }; },
  eleves: () => { const j = eleves(); ombres(j, 0.35, null, 196); return { jeu: j }; },
  ...Object.fromEntries(AUTOMATES.map((f, k) => [`automate-${k}`, (): ReturnType<Fiche> => { const j = f(); ombres(j, 0.8, 0, 196); return { jeu: j }; }])),
};
