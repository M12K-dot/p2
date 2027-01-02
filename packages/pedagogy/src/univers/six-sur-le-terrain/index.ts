import type { Engine } from "../moteur";
import { aveugle } from "./aveugle";
import { blocage } from "./blocage";
import { championnat } from "./championnat";
import { coach } from "./coach";
import { combinaison } from "./combinaison";
import { matieres } from "./matieres";
import { passe } from "./passe";
import { reception } from "./reception";
import { remontee } from "./remontee";
import { remplacement } from "./remplacement";
import { rivalite } from "./rivalite";
import { roles } from "./roles";
import { ronde } from "./ronde";
import { service } from "./service";
import { synchro } from "./synchro";

/** Six sur le Terrain : tout ce que ses écrans et ses essais emploient. */
export const SIX = "six-sur-le-terrain";
const MODES = {
  "les-six-roles": roles, "la-passe-decisive": passe, "la-combinaison": combinaison, "le-match-multidisciplinaire": matieres, "le-remplacement": remplacement, "le-service-decisif": service, "le-blocage": blocage, "la-reception": reception,
  "la-synchronisation": synchro, "le-passe-aveugle": aveugle, "le-coach": coach, "la-rotation": ronde, "la-remontee": remontee, "le-match-de-rivalite": rivalite, "le-championnat-national": championnat,
};
export type SixMode = keyof typeof MODES;
export const SIX_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(MODES).map(([k, e]) => [`${SIX}/${k}`, e as unknown as Engine]));

export { SIX_EN } from "./noms";
export { enoncesDe } from "./enonces";
export type { AveugleView } from "./aveugle";
export type { BlocageView } from "./blocage";
export type { ChampionnatView } from "./championnat";
export type { CoachView, Note } from "./coach";
export type { CombinaisonView } from "./combinaison";
export type { MatieresView } from "./matieres";
export type { PasseView } from "./passe";
export type { ReceptionView } from "./reception";
export type { RemonteeView } from "./remontee";
export type { RemplacementView } from "./remplacement";
export type { RivaliteView } from "./rivalite";
export type { RolesView } from "./roles";
export type { RondeView } from "./ronde";
export type { ServiceView } from "./service";
export type { SynchroView } from "./synchro";
