import type { Engine } from "../moteur";
import { alibi } from "./alibi";
import { criminel } from "./criminel";
import { guerre } from "./guerre";
import { liste } from "./liste";
import { temoin } from "./temoin";
import { tribunal } from "./tribunal";

/** Le Bureau des Ombres : tout ce que ses écrans et ses essais emploient. */
export const BUREAU = "bureau-des-ombres";
export const BUREAU_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries({
  "le-criminel-cache": criminel, "le-tribunal": tribunal, "la-liste-des-suspects": liste, "la-guerre-des-detectives": guerre, "le-temoin-mystere": temoin, "l-alibi-parfait": alibi,
}).map(([k, e]) => [`${BUREAU}/${k}`, e as unknown as Engine]));

export { BUREAU_EN } from "./noms";
export type { Clue, Place, Suspect } from "./affaire";
export type { AlibiView } from "./alibi";
export type { Card, CriminelView } from "./criminel";
export type { GuerreView } from "./guerre";
export type { ListeView } from "./liste";
export type { TemoinView } from "./temoin";
export type { Role, TribunalView } from "./tribunal";
