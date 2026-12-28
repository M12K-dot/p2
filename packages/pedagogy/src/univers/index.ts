import type { Engine } from "./moteur";
import { camps } from "./camps";
import { cible } from "./cible";
import { classes } from "./classes";
import { defenses } from "./defenses";
import { ECOLE_ENGINES } from "./ecole-des-jeux";
import { infiltration } from "./infiltration";
import { mission } from "./mission";

export * from "./moteur";
export * from "./catalogue";
export { CIBLES, PARTS, type CibleView, type Part } from "./cible";
export type { DefensesView } from "./defenses";
export type { ClassesView } from "./classes";
export { DILEMMAS, type CampsView } from "./camps";
export { DOORS, FLOOR, MISSIONS, ROOMS, type MissionKind, type MissionView, type Room } from "./mission";
export type { InfiltrationView } from "./infiltration";
export { asFact, factsIn } from "./affirmations";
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
  ...ECOLE_ENGINES,
};
export const engineOf = (universe: string, mode: string): Engine | null => ENGINES[`${universe}/${mode}`] ?? null;
