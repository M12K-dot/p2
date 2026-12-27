import type { Engine } from "../moteur";
import { ecrit } from "./ecrit";
import { eliminatoires } from "./eliminatoires";
import { foret } from "./foret";
import { parchemins } from "./parchemins";
import { relais } from "./relais";
import { tournoi } from "./tournoi";

export type { EcritView } from "./ecrit";
export { raccourci, type ForetView } from "./foret";
export type { ParcheminsView, Signe } from "./parchemins";
export type { RelaisView } from "./relais";
export { GESTES, bat, type EliminatoiresView, type Geste } from "./eliminatoires";
export type { TournoiView } from "./tournoi";

/** Modes construits des Trois Épreuves, par « univers/mode ». */
export const TROIS_EPREUVES: Readonly<Record<string, Engine>> = {
  "trois-epreuves/examen-ecrit": ecrit as unknown as Engine,
  "trois-epreuves/foret-de-la-mort": foret as unknown as Engine,
  "trois-epreuves/parchemins-sacres": parchemins as unknown as Engine,
  "trois-epreuves/eliminatoires": eliminatoires as unknown as Engine,
  "trois-epreuves/tournoi-final": tournoi as unknown as Engine,
  "trois-epreuves/equipes-de-trois": relais as unknown as Engine,
};
