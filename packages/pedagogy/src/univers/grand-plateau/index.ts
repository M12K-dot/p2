/** Les quinze moteurs du Grand Plateau. */
import type { Engine } from "../moteur";
import { champion } from "./champion";
import { chronometree } from "./chronometree";
import { conquete } from "./conquete";
import { conteste } from "./conteste";
import { duel } from "./duel";
import { encerclement } from "./encerclement";
import { frontieres } from "./frontieres";
import { grandeCarte } from "./carte";
import { maitre } from "./maitre";
import { mysterieux } from "./mysterieux";
import { partage } from "./partage";
import { reconstruction } from "./reconstruction";
import { sacrifice } from "./sacrifice";
import { vivant } from "./vivant";
import { zones } from "./zones";

export const GRAND_PLATEAU: Readonly<Record<string, Engine>> = {
  "la-conquete": conquete as unknown as Engine, "l-encerclement": encerclement as unknown as Engine, "le-territoire-conteste": conteste as unknown as Engine,
  "le-sacrifice-strategique": sacrifice as unknown as Engine, "le-plateau-mysterieux": mysterieux as unknown as Engine, "la-conquete-chronometree": chronometree as unknown as Engine,
  "le-duel-des-strateges": duel as unknown as Engine, "la-grande-carte": grandeCarte as unknown as Engine, "les-zones-speciales": zones as unknown as Engine,
  "la-reconstruction": reconstruction as unknown as Engine, "le-territoire-partage": partage as unknown as Engine, "le-defi-du-maitre": maitre as unknown as Engine,
  "la-guerre-des-frontieres": frontieres as unknown as Engine, "le-plateau-vivant": vivant as unknown as Engine, "le-grand-maitre-du-territoire": champion as unknown as Engine,
};
export * from "./client";
