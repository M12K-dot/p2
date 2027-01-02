/** Les fichiers 3D des Trois Épreuves. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { candidats } from "./candidats";
import { AUBE, champ, cuitChamp, pierres, vegetal } from "./champ";
import { choses } from "./choses";
import { AUBE2, LUNE, SOIR, cuitCour, cuitCrete, cuitRempart, lieuCour, lieuCrete, lieuRempart } from "./dehors";
import { COUCHANT, MIDI, PLEIN, TROUEE, cuitArene, cuitCiel, cuitCime, cuitForet, disques, fourres, lieuArene, lieuCiel, lieuCime, lieuForet, nacelles, totems } from "./dehors2";
import { APREM, MATIN, MIEL, bannieres, cuitCollines, cuitConvoi, cuitTribune, lieuCollines, lieuConvoi, lieuTribune, porcelaine, recits } from "./dehors3";
import { objets } from "./objets";
import { JOUR, cuitSalle, salle } from "./salle";

export const FICHES: Record<string, Fiche> = {
  candidats: () => { const j = candidats(); ombres(j, 0.35, null, 196); return { jeu: j }; },
  champ: () => { const j = champ(); ombres(j, 1.1, null, 128); cuitChamp(j); return { jeu: j, plus: { lampe: AUBE } }; },
  pierres: () => { const j = pierres(); ombres(j, 0.5, null, 128); return { jeu: j }; },
  vegetal: () => { const j = vegetal(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  copies: () => { const j = objets("copies"); ombres(j, 0.4, null, 128); return { jeu: j }; },
  course: () => { const j = objets("course"); ombres(j, 0.4, null, 128); return { jeu: j }; },
  furtif: () => { const j = objets("guet"); ombres(j, 0.4, null, 128); return { jeu: j }; },
  choses: () => { const j = choses(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  salle: () => { const j = salle(); ombres(j, 0.8, null, 96); cuitSalle(j); return { jeu: j, plus: { lampe: JOUR } }; },
  crete: () => { const j = lieuCrete(); ombres(j, 1, null, 96); cuitCrete(j); return { jeu: j, plus: { lampe: AUBE2 } }; },
  rempart: () => { const j = lieuRempart(); ombres(j, 1, null, 96); cuitRempart(j); return { jeu: j, plus: { lampe: LUNE } }; },
  cour: () => { const j = lieuCour(); ombres(j, 1, null, 96); cuitCour(j); return { jeu: j, plus: { lampe: SOIR } }; },
  foret: () => { const j = lieuForet(); ombres(j, 1, null, 96); cuitForet(j); return { jeu: j, plus: { lampe: TROUEE } }; },
  ciel: () => { const j = lieuCiel(); ombres(j, 1, null, 96); cuitCiel(j); return { jeu: j, plus: { lampe: MIDI } }; },
  arene: () => { const j = lieuArene(); ombres(j, 1, null, 96); cuitArene(j); return { jeu: j, plus: { lampe: PLEIN } }; },
  cime: () => { const j = lieuCime(); ombres(j, 1, null, 96); cuitCime(j); return { jeu: j, plus: { lampe: COUCHANT } }; },
  fourres: () => { const j = fourres(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  nacelles: () => { const j = nacelles(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  disques: () => { const j = disques(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  totems: () => { const j = totems(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  collines: () => { const j = lieuCollines(); ombres(j, 1, null, 96); cuitCollines(j); return { jeu: j, plus: { lampe: MATIN } }; },
  convoi: () => { const j = lieuConvoi(); ombres(j, 1, null, 96); cuitConvoi(j); return { jeu: j, plus: { lampe: APREM } }; },
  tribune: () => { const j = lieuTribune(); ombres(j, 1, null, 96); cuitTribune(j); return { jeu: j, plus: { lampe: MIEL } }; },
  bannieres: () => { const j = bannieres(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  porcelaine: () => { const j = porcelaine(); ombres(j, 0.4, null, 128); return { jeu: j }; },
  recits: () => { const j = recits(); ombres(j, 0.4, null, 128); return { jeu: j }; },
};
