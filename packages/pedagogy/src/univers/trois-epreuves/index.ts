import type { Engine } from "../moteur";
import { ecrit } from "./ecrit";
import { eliminatoires } from "./eliminatoires";
import { foret } from "./foret";
import { guet } from "./guet";
import { livraison } from "./livraison";
import { parchemins } from "./parchemins";
import { pieges } from "./pieges";
import { promotion } from "./promotion";
import { relais } from "./relais";
import { strategie } from "./strategie";
import { tournoi } from "./tournoi";
import { voile } from "./voile";

export type { EcritView } from "./ecrit";
export { raccourci, type ForetView } from "./foret";
export type { ParcheminsView, Signe } from "./parchemins";
export type { RelaisView } from "./relais";
export { GESTES, bat, type EliminatoiresView, type Geste } from "./eliminatoires";
export type { TournoiView } from "./tournoi";
export { LARGE, type PiegesView } from "./pieges";
export type { GuetView } from "./guet";
export { COLLINES, type StrategieView } from "./strategie";
export { ROLES, TERRAINS, type LivraisonView, type RolePorteur, type Terrain } from "./livraison";
export { OBJETS, type Objet, type VoileView } from "./voile";
export { VOIES, moyenne, type Notes, type PromotionView, type Voie } from "./promotion";

/** Modes construits des Trois Épreuves, par « univers/mode ». */
export const TROIS_EPREUVES: Readonly<Record<string, Engine>> = {
  "trois-epreuves/examen-ecrit": ecrit as unknown as Engine,
  "trois-epreuves/foret-de-la-mort": foret as unknown as Engine,
  "trois-epreuves/parchemins-sacres": parchemins as unknown as Engine,
  "trois-epreuves/eliminatoires": eliminatoires as unknown as Engine,
  "trois-epreuves/tournoi-final": tournoi as unknown as Engine,
  "trois-epreuves/equipes-de-trois": relais as unknown as Engine,
  "trois-epreuves/champ-des-pieges": pieges as unknown as Engine,
  "trois-epreuves/mission-d-infiltration": guet as unknown as Engine,
  "trois-epreuves/test-de-strategie": strategie as unknown as Engine,
  "trois-epreuves/mission-de-livraison": livraison as unknown as Engine,
  "trois-epreuves/voile-d-illusion": voile as unknown as Engine,
  "trois-epreuves/la-grande-promotion": promotion as unknown as Engine,
};
