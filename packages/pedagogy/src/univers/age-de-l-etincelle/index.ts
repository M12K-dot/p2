/** Les moteurs de L'Âge de l'Étincelle : les quinze modes. */
import type { Engine } from "../moteur";
import { catastrophe } from "./catastrophe";
import { chaine } from "./chaine";
import { civilisation } from "./civilisation";
import { commerce } from "./commerce";
import { conseil } from "./conseil";
import { energie } from "./energie";
import { expedition } from "./expedition";
import { grandeInvention } from "./grande-invention";
import { industrie } from "./industrie";
import { inventions } from "./inventions";
import { laboratoire } from "./laboratoire";
import { marche } from "./marche";
import { renaissance } from "./renaissance";
import { ressources } from "./ressources";
import { revolution } from "./revolution";

export type { RenaissanceView } from "./renaissance";
export type { LaboratoireView } from "./laboratoire";
export type { RessourcesView } from "./ressources";
export type { ExpeditionView, Lieu } from "./expedition";
export type { EnergieView } from "./energie";
export type { InventionsView } from "./inventions";
export type { RevolutionView } from "./revolution";
export type { GrandeInventionView } from "./grande-invention";
export type { ChaineView } from "./chaine";
export type { CommerceView } from "./commerce";
export type { ConseilView } from "./conseil";
export type { CatastropheView } from "./catastrophe";
export type { IndustrieView } from "./industrie";
export type { MarcheView } from "./marche";

export { EXPERIENCES } from "./laboratoire";
export { beats } from "./inventions";
export { lireCite, type CivilisationView } from "./civilisation";
export { chantierDe, saisonDe, type Cite } from "./etages";

const U = "age-de-l-etincelle";
const all = {
  "la-renaissance": renaissance, "le-laboratoire": laboratoire, "la-course-aux-ressources": ressources, "la-grande-expedition": expedition, "la-crise-energetique": energie, "la-guerre-des-inventions": inventions, "la-revolution-scientifique": revolution, "la-grande-invention": grandeInvention, "la-chaine-de-production": chaine,
  "le-commerce-des-civilisations": commerce, "le-conseil-scientifique": conseil, "la-catastrophe": catastrophe, "l-industrialisation": industrie, "le-marche-des-inventions": marche, "la-civilisation-ultime": civilisation,
};
export type EtincelleMode = keyof typeof all;
export const ETINCELLE_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(all).map(([k, e]) => [`${U}/${k}`, e as unknown as Engine]));
