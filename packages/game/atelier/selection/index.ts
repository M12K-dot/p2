/** Les fichiers 3D de La Sélection. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { joueurs } from "./athletes";
import { PROJECTEUR, cratere, cuitCratere } from "./cratere";

export const FICHES: Record<string, Fiche> = {
  cratere: () => { const j = cratere(); ombres(j, 1.1, null, 160); cuitCratere(j); return { jeu: j, plus: { lampe: PROJECTEUR } }; },
  joueurs: () => { const j = joueurs(); ombres(j, 0.3, null, 160); return { jeu: j }; },
};
