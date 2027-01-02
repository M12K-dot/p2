import type { Scene, SixMode } from "./planche";
import { combinaison, passe, roles } from "./scenes-1";
import { matieres, remplacement, service } from "./scenes-2";
import { blocage, reception, synchro } from "./scenes-3";
import { aveugle, coach, ronde } from "./scenes-4";
import { championnat, remontee, rivalite } from "./scenes-5";

export const SCENES: Readonly<Record<SixMode, Scene>> = {
  "les-six-roles": roles, "la-passe-decisive": passe, "la-combinaison": combinaison, "le-match-multidisciplinaire": matieres, "le-remplacement": remplacement, "le-service-decisif": service, "le-blocage": blocage, "la-reception": reception,
  "la-synchronisation": synchro, "le-passe-aveugle": aveugle, "le-coach": coach, "la-rotation": ronde, "la-remontee": remontee, "le-match-de-rivalite": rivalite, "le-championnat-national": championnat,
};
