import type { Engine } from "../moteur";
import { alibi } from "./alibi";
import { code } from "./code";
import { confidentiel } from "./confidentiel";
import { course } from "./course";
import { criminel } from "./criminel";
import { dernier } from "./dernier";
import { dossier } from "./dossier";
import { FLAWS, faux } from "./faux";
import { guerre } from "./guerre";
import { impossible } from "./impossible";
import { infiltre } from "./infiltre";
import { liste } from "./liste";
import { NATURE, presse } from "./presse";
import { temoin } from "./temoin";
import { tribunal } from "./tribunal";

/** Le Bureau des Ombres : tout ce que ses écrans et ses essais emploient. */
export const BUREAU = "bureau-des-ombres";
export const BUREAU_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries({
  "le-criminel-cache": criminel, "le-tribunal": tribunal, "la-liste-des-suspects": liste, "les-informations-confidentielles": confidentiel, "le-faux-coupable": faux, "la-guerre-des-detectives": guerre, "le-temoin-mystere": temoin,
  "le-dossier-incomplet": dossier, "l-alibi-parfait": alibi, "la-course-aux-preuves": course, "le-code-secret": code, "l-infiltre": infiltre, "la-conference-de-presse": presse,
  "le-dernier-detective": dernier, "le-cas-impossible": impossible,
}).map(([k, e]) => [`${BUREAU}/${k}`, e as unknown as Engine]));

/** Nombre de phrases de La Conférence de presse : les textes en ont autant, dans le même ordre. */
export { FLAWS };
export const PHRASES = NATURE.length;
export { BUREAU_EN } from "./noms";
export type { Clue, Place, Suspect } from "./affaire";
export type { AlibiView } from "./alibi";
export type { CodeView, Sign } from "./code";
export type { ConfidentielView, Sheet } from "./confidentiel";
export type { DernierView } from "./dernier";
export type { BurntEdge, DossierView, Edge, Page } from "./dossier";
export type { FauxView } from "./faux";
export type { CourseView } from "./course";
export type { Card, CriminelView } from "./criminel";
export type { GuerreView } from "./guerre";
export type { ImpossibleView, Link, Pair } from "./impossible";
export type { InfiltreView, Tip } from "./infiltre";
export type { ListeView } from "./liste";
export type { PresseView } from "./presse";
export type { TemoinView } from "./temoin";
export type { Role, TribunalView } from "./tribunal";
