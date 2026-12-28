/** Les quinze moteurs du Lycée Sang-Froid. Un mode absent d'ici reste en construction. */
import type { Engine } from "../moteur";
import { alliances } from "./alliances";
import { bluff } from "./bluff";
import { cachee } from "./cachee";
import { conseil } from "./conseil";
import { defi } from "./defi";
import { dettes } from "./dettes";
import { double } from "./double";
import { encheres } from "./encheres";
import { handicap } from "./handicap";
import { mainSecrete } from "./main-secrete";
import { mensonges } from "./mensonges";
import { reine } from "./reine";
import { revolution } from "./revolution";
import { roue } from "./roue";
import { table } from "./table";

export const ECOLE = "ecole-des-jeux";
const all = {
  "la-table-des-engagements": table, "le-bluff": bluff, "la-main-secrete": mainSecrete, "le-systeme-des-dettes": dettes, "le-conseil-des-eleves": conseil, "la-revolution": revolution, "le-jeu-des-mensonges": mensonges, "la-roue-des-contraintes": roue,
  "les-encheres": encheres, "le-match-a-handicap": handicap, "la-bataille-des-alliances": alliances, "le-jeu-a-information-cachee": cachee, "double-ou-rien": double, "le-defi-du-conseil": defi, "la-reine-du-jeu": reine,
};
export type EcoleMode = keyof typeof all;
export const ECOLE_MODES = Object.keys(all) as EcoleMode[];
export const ECOLE_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(all).map(([k, e]) => [`${ECOLE}/${k}`, e as unknown as Engine]));
export { TEMPERAMENTS, TRAITS, type Temperament } from "./adversaires";
