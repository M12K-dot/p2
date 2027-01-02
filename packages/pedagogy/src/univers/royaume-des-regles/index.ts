import type { Engine } from "../moteur";
import { alliances } from "./alliances";
import { cachee } from "./cachee";
import { contrat } from "./contrat";
import { createur } from "./createur";
import { handicap } from "./handicap";
import { hasard } from "./hasard";
import { incomplete } from "./incomplete";
import { inconnu } from "./inconnu";
import { inverse } from "./inverse";
import { maitre } from "./maitre";
import { marcheRegles } from "./marche";
import { pari } from "./pari";
import { realite } from "./realite";
import { tournoi } from "./tournoi";
import { verite } from "./verite";

/** Le Royaume des Règles : tout ce que ses écrans et ses essais emploient. */
export const ROYAUME = "royaume-des-regles";
export const ROYAUME_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries({
  "le-jeu-inconnu": inconnu, "la-regle-cachee": cachee, "le-contrat": contrat, "le-pari-intellectuel": pari, "le-createur-de-jeu": createur, "le-jeu-inverse": inverse, "la-partie-a-handicap": handicap, "le-jeu-des-alliances": alliances,
  "le-marche-des-regles": marcheRegles, "la-double-verite": verite, "le-jeu-a-information-incomplete": incomplete, "le-defi-du-maitre-du-jeu": maitre, "la-realite-inversee": realite, "le-jeu-sans-hasard": hasard, "le-grand-tournoi-des-jeux": tournoi,
}).map(([k, e]) => [`${ROYAUME}/${k}`, e as unknown as Engine]));

export { ROYAUME_EN } from "./noms";
/** Nombre de dossiers et de mondes : les textes en ont autant, dans le même ordre. */
export { DOSSIERS } from "./incomplete";
export { MONDES, SUITES, vraie } from "./realite";
export { EPREUVES } from "./tournoi";
export type { AlliancesView } from "./alliances";
export type { CacheeView } from "./cachee";
export type { Sujet } from "./commun";
export type { ContratView } from "./contrat";
export type { CreateurView } from "./createur";
export type { HandicapView } from "./handicap";
export type { HasardView } from "./hasard";
export type { IncompleteView } from "./incomplete";
export type { InconnuView } from "./inconnu";
export type { InverseView } from "./inverse";
export type { MaitreView } from "./maitre";
export type { MarcheView } from "./marche";
export type { PariView } from "./pari";
export type { RealiteView } from "./realite";
export type { TournoiView } from "./tournoi";
export type { VeriteView } from "./verite";
