/** Les fichiers 3D du Royaume des Règles. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { serre } from "./commun";
import { SOLEIL_CHEMIN, chemin, cuitChemin, jeuDeCourse } from "./chemin";
import { VERRIERE, archives, cuitArchives, epoussetage } from "./archives";
import { MIDI, cuitHorloge, horloge, leviers } from "./horloge";
import { SOLEIL_ARENE, arene, cuitArene, tournoiDesBannieres } from "./arene";
import { AUBE, cuitObservatoire, observatoire, petitMonde } from "./observatoire";
import { LUSTRE, couloir, cuitCouloir } from "./couloir";
import { cour } from "./cour";
import { JOUR, chancellerie, cuitChancellerie, jeuDuContrat } from "./chancellerie";
import { COUCHANT, cuitEtang, etang, lampions } from "./etang";
import { SOLEIL_FOIRE, cuitFoire, foire, jeuDeMaillet } from "./foire";
import { jeuInverse } from "./inverse";
import { SOLEIL_TOUR, cuitTour, tourAlEnvers } from "./tour";
import { jeuInconnu } from "./inconnu";
import { portes } from "./portes";
import { SOLEIL_MARCHE, cuitMarche, jeuDuMarche, marche } from "./marche";
import { MATIN, atelier, cuitAtelier, jouets } from "./jouets";
import { laPorte } from "./porte";
import { SOLEIL_JARDIN, cuitJardin, jardin, semailles } from "./jardin";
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
  couloir: () => { const j = couloir(); ombres(j, 0.6, null, process.env.BROUILLON ? 32 : 196); cuitCouloir(j); return { jeu: serre(j, 4), plus: { lampe: LUSTRE } }; },
  portes: () => { const j = portes(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  tour: () => { const j = tourAlEnvers(); ombres(j, 0.6, null, 196); cuitTour(j); return { jeu: serre(j, 2), plus: { lampe: SOLEIL_TOUR } }; },
  inverse: () => { const j = jeuInverse(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  jardin: () => { const j = jardin(); ombres(j, 0.7, null, 196); cuitJardin(j); return { jeu: serre(j, 10), plus: { lampe: SOLEIL_JARDIN } }; },
  semailles: () => { const j = semailles(); ombres(j, 0.2, null, 196); return { jeu: serre(j) }; },
  foire: () => { const j = foire(); ombres(j, 0.6, null, 196); cuitFoire(j); return { jeu: serre(j, 6), plus: { lampe: SOLEIL_FOIRE } }; },
  maillet: () => { const j = jeuDeMaillet(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  chancellerie: () => { const j = chancellerie(); ombres(j, 0.6, null, 196); cuitChancellerie(j); return { jeu: serre(j, 4), plus: { lampe: JOUR } }; },
  contrat: () => { const j = jeuDuContrat(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  chemin: () => { const j = chemin(); ombres(j, 0.6, null, 196); cuitChemin(j); return { jeu: serre(j, 6), plus: { lampe: SOLEIL_CHEMIN } }; },
  course: () => { const j = jeuDeCourse(); ombres(j, 0.3, null, 196); return { jeu: serre(j) }; },
  marche: () => { const j = marche(); ombres(j, 0.6, null, 196); cuitMarche(j); return { jeu: serre(j, 6), plus: { lampe: SOLEIL_MARCHE } }; },
  ecus: () => { const j = jeuDuMarche(); ombres(j, 0.25, null, 196); return { jeu: serre(j) }; },
  atelier: () => { const j = atelier(); ombres(j, 0.6, null, 196); cuitAtelier(j); return { jeu: serre(j, 12), plus: { lampe: MATIN } }; },
  jouets: () => { const j = jouets(); ombres(j, 0.2, null, 196); return { jeu: serre(j, 32) }; },
  etang: () => { const j = etang(); ombres(j, 0.6, null, 196); cuitEtang(j); return { jeu: serre(j, 8), plus: { lampe: COUCHANT } }; },
  lampions: () => { const j = lampions(); ombres(j, 0.15, null, 196); return { jeu: serre(j, 24) }; },
  archives: () => { const j = archives(); ombres(j, 0.6, null, 196); cuitArchives(j); return { jeu: serre(j, 12), plus: { lampe: VERRIERE } }; },
  plumeau: () => { const j = epoussetage(); ombres(j, 0.15, null, 196); return { jeu: serre(j, 24) }; },
  horloge: () => { const j = horloge(); ombres(j, 0.6, null, 196); cuitHorloge(j); return { jeu: serre(j, 12), plus: { lampe: MIDI } }; },
  leviers: () => { const j = leviers(); ombres(j, 0.15, null, 196); return { jeu: serre(j, 24) }; },
  observatoire: () => { const j = observatoire(); ombres(j, 0.6, null, 196); cuitObservatoire(j); return { jeu: serre(j, 12), plus: { lampe: AUBE } }; },
  monde: () => { const j = petitMonde(); ombres(j, 0.12, null, 196); return { jeu: serre(j, 24) }; },
  arene: () => { const j = arene(); ombres(j, 0.6, null, 196); cuitArene(j); return { jeu: serre(j, 12), plus: { lampe: SOLEIL_ARENE } }; },
  bannieres: () => { const j = tournoiDesBannieres(); ombres(j, 0.15, null, 196); return { jeu: serre(j, 24) }; },
};
