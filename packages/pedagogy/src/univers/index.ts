import type { Engine } from "./moteur";
import { BUREAU_ENGINES } from "./bureau-des-ombres";
import { ETINCELLE_ENGINES } from "./age-de-l-etincelle";
import { SCEAUX_ENGINES } from "./academie-des-sceaux";
import { camps } from "./camps";
import { cible } from "./cible";
import { classes } from "./classes";
import { defenses } from "./defenses";
import { infiltration } from "./infiltration";
import { mission } from "./mission";
import { TROIS_EPREUVES } from "./trois-epreuves";
import { SELECTION } from "./selection";
import { CITES_LIBRES } from "./cites-libres";

export * from "./moteur";
export * from "./catalogue";
export * from "./age-de-l-etincelle";
export { CIBLES, PARTS, type CibleView, type Part } from "./cible";
export type { DefensesView } from "./defenses";
export type { ClassesView } from "./classes";
export { DILEMMAS, type CampsView } from "./camps";
export { DOORS, FLOOR, MISSIONS, ROOMS, type MissionKind, type MissionView, type Room } from "./mission";
export type { InfiltrationView } from "./infiltration";
export * from "./trois-epreuves";
export { copiable, copieDe, type Copie, type Ligne } from "./copie";
export * as ombres from "./bureau-des-ombres";
export * from "./selection";
export * as cites from "./cites-libres/serveur";
export * as sceaux from "./academie-des-sceaux";

/** Modes réellement construits, par « univers/mode ». Un mode absent d'ici ne peut pas être publié. */
export const ENGINES: Readonly<Record<string, Engine>> = {
  "classe-furtive/la-cible": cible as unknown as Engine,
  "classe-furtive/les-defenses": defenses as unknown as Engine,
  "classe-furtive/classe-contre-classe": classes as unknown as Engine,
  "classe-furtive/les-deux-camps": camps as unknown as Engine,
  "classe-furtive/la-mission-secrete": mission as unknown as Engine,
  "classe-furtive/infiltration": infiltration as unknown as Engine,
  ...TROIS_EPREUVES,
  ...BUREAU_ENGINES,
  ...SELECTION,
  ...Object.fromEntries(Object.entries(CITES_LIBRES).map(([k, e]) => [`cites-libres/${k}`, e])),
  ...ETINCELLE_ENGINES,
  ...SCEAUX_ENGINES,
};
export const engineOf = (universe: string, mode: string): Engine | null => ENGINES[`${universe}/${mode}`] ?? null;
