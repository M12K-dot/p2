/** Les moteurs de L'Âge de l'Étincelle. Un mode absent d'ici reste en construction. */
import type { Engine } from "../moteur";
import { energie } from "./energie";
import { expedition } from "./expedition";
import { inventions } from "./inventions";
import { laboratoire } from "./laboratoire";
import { renaissance } from "./renaissance";
import { ressources } from "./ressources";

export type { RenaissanceView } from "./renaissance";
export type { LaboratoireView } from "./laboratoire";
export type { RessourcesView } from "./ressources";
export type { ExpeditionView, Lieu } from "./expedition";
export type { EnergieView } from "./energie";
export type { InventionsView } from "./inventions";

export { EXPERIENCES } from "./laboratoire";
export { beats } from "./inventions";

const U = "age-de-l-etincelle";
const all = { "la-renaissance": renaissance, "le-laboratoire": laboratoire, "la-course-aux-ressources": ressources, "la-grande-expedition": expedition, "la-crise-energetique": energie, "la-guerre-des-inventions": inventions };
export type EtincelleMode = keyof typeof all;
export const ETINCELLE_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(all).map(([k, e]) => [`${U}/${k}`, e as unknown as Engine]));
