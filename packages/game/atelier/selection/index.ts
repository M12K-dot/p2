/** Les fichiers 3D de La Sélection. */
import type { Fiche } from "../fiche";
import { ombres, type Jeu } from "../paquet";
import { joueurs } from "./athletes";
import { PROJECTEUR, cratere, cuitCratere } from "./cratere";
import { LAMPE_ARENE, LAMPE_PUITS, LAMPE_SALLE, arene, cuitArene, cuitPuits, cuitSalle, puits, salle } from "./lieux";
import * as O from "./objets";

const petits = (f: () => Jeu): Fiche => () => { const j = f(); ombres(j, 0.3, null, 128); return { jeu: j }; };
export const FICHES: Record<string, Fiche> = {
  cratere: () => { const j = cratere(); ombres(j, 1.1, null, 160); cuitCratere(j); return { jeu: j, plus: { lampe: PROJECTEUR } }; },
  salle: () => { const j = salle(); ombres(j, 1, null, 160); cuitSalle(j); return { jeu: j, plus: { lampe: LAMPE_SALLE } }; },
  arene: () => { const j = arene(); ombres(j, 1, null, 160); cuitArene(j); return { jeu: j, plus: { lampe: LAMPE_ARENE } }; },
  puits: () => { const j = puits(); ombres(j, 1, null, 160); cuitPuits(j); return { jeu: j, plus: { lampe: LAMPE_PUITS } }; },
  joueurs: () => { const j = joueurs(); ombres(j, 0.3, null, 160); return { jeu: j }; },
  ...Object.fromEntries((["gong", "mur", "tablettes", "marches", "trone", "grimpe", "eveil", "talents", "pacte", "ligue", "contrat", "final", "masque", "revanche"] as const).map((n) => [`o-${n}`, petits(O[n])])),
};
