import type { Engine } from "./moteur";
import { ATELIER_ENGINES } from "./atelier-d-or";
import { BUREAU_ENGINES } from "./bureau-des-ombres";
import { ETINCELLE_ENGINES } from "./age-de-l-etincelle";
import { SCEAUX_ENGINES } from "./academie-des-sceaux";
import { camps } from "./camps";
import { CARTES_ENGINES } from "./cent-cartes";
import { cible } from "./cible";
import { classes } from "./classes";
import { defenses } from "./defenses";
import { COMPTOIR_ENGINES } from "./grand-comptoir";
import { DOMAINE_ENGINES } from "./domaine";
import { ECOLE_ENGINES } from "./ecole-des-jeux";
import { infiltration } from "./infiltration";
import { mission } from "./mission";
import { traque } from "./furtif/traque";
import { professeur } from "./furtif/professeur";
import { ile } from "./furtif/ile";
import { examen } from "./furtif/examen";
import { traitre } from "./furtif/traitre";
import { survivant } from "./furtif/survivant";
import { conseil } from "./furtif/conseil";
import { vol } from "./furtif/vol";
import { bataille } from "./furtif/bataille";
import { SIX_ENGINES } from "./six-sur-le-terrain";
import { TROIS_EPREUVES } from "./trois-epreuves";
import { SELECTION } from "./selection";
import { CITES_LIBRES } from "./cites-libres";
import { ROYAUME_ENGINES } from "./royaume-des-regles";
import { GRAND_PLATEAU } from "./grand-plateau";

export * from "./moteur";
export * from "./catalogue";
export * from "./age-de-l-etincelle";
export * as domaine from "./domaine";
export { CIBLES, PARTS, type CibleView, type Part } from "./cible";
export type { DefensesView } from "./defenses";
export type { ClassesView } from "./classes";
export { DILEMMAS, type CampsView } from "./camps";
export { DOORS, FLOOR, MISSIONS, ROOMS, type MissionKind, type MissionView, type Room } from "./mission";
export type { InfiltrationView } from "./infiltration";
export { PLACES, PLACE_AT, STREETS, type Place, type TraqueView } from "./furtif/traque";
export { FAR, LANES, MACHINES, type Lane, type ProfesseurView } from "./furtif/professeur";
export { FITS, STAGES, TOOLS, type IleView, type Stage, type Tool } from "./furtif/ile";
export type { ExamenView } from "./furtif/examen";
export { SHOPS, type Shop, type TraitreView } from "./furtif/traitre";
export type { SurvivantView } from "./furtif/survivant";
export { CHAMPIONS, MOVES, STANCES, worth, type ElitesView, type Stance, type Thrust } from "./furtif/conseil";
export type { CasiersView } from "./furtif/vol";
export { ACTS, EDGE, FRONTS, type BatailleChoice, type BatailleView, type Front } from "./furtif/bataille";
export * from "./trois-epreuves";
export { copiable, copieDe, type Copie, type Ligne } from "./copie";
export * as ombres from "./bureau-des-ombres";
export * as atelier from "./atelier-d-or";
export * from "./selection";
export * as cites from "./cites-libres/serveur";
export * as sceaux from "./academie-des-sceaux";
export { asFact, factsIn } from "./affirmations";
export * as royaume from "./royaume-des-regles";
export * as comptoir from "./grand-comptoir";
export * as plateau from "./grand-plateau/client";
export * as cartes from "./cent-cartes";
export * as six from "./six-sur-le-terrain";
export * as ecole from "./ecole-des-jeux/client";
export { ECOLE, ECOLE_MODES, type EcoleMode } from "./ecole-des-jeux";
export { TEMPERAMENTS, type Temperament } from "./ecole-des-jeux/adversaires";

/** Modes réellement construits, par « univers/mode ». Un mode absent d'ici ne peut pas être publié. */
export const ENGINES: Readonly<Record<string, Engine>> = {
  "classe-furtive/la-cible": cible as unknown as Engine,
  "classe-furtive/les-defenses": defenses as unknown as Engine,
  "classe-furtive/classe-contre-classe": classes as unknown as Engine,
  "classe-furtive/les-deux-camps": camps as unknown as Engine,
  "classe-furtive/la-mission-secrete": mission as unknown as Engine,
  "classe-furtive/infiltration": infiltration as unknown as Engine,
  "classe-furtive/la-traque": traque as unknown as Engine,
  "classe-furtive/protection-du-professeur": professeur as unknown as Engine,
  "classe-furtive/operation-ile": ile as unknown as Engine,
  "classe-furtive/examen-impossible": examen as unknown as Engine,
  "classe-furtive/eleve-traitre": traitre as unknown as Engine,
  "classe-furtive/dernier-survivant": survivant as unknown as Engine,
  "classe-furtive/conseil-des-elites": conseil as unknown as Engine,
  "classe-furtive/vol-des-notes": vol as unknown as Engine,
  "classe-furtive/bataille-generale": bataille as unknown as Engine,
  ...DOMAINE_ENGINES,
  ...TROIS_EPREUVES,
  ...BUREAU_ENGINES,
  ...ATELIER_ENGINES,
  ...SELECTION,
  ...Object.fromEntries(Object.entries(CITES_LIBRES).map(([k, e]) => [`cites-libres/${k}`, e])),
  ...ETINCELLE_ENGINES,
  ...SCEAUX_ENGINES,
  ...ROYAUME_ENGINES,
  ...COMPTOIR_ENGINES,
  ...Object.fromEntries(Object.entries(GRAND_PLATEAU).map(([k, e]) => [`grand-plateau/${k}`, e])),
  ...CARTES_ENGINES,
  ...SIX_ENGINES,
  ...ECOLE_ENGINES,
};
export const engineOf = (universe: string, mode: string): Engine | null => ENGINES[`${universe}/${mode}`] ?? null;
