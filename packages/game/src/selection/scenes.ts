import type { Scene, SelectionMode } from "./plan";
import { centScene, premiereScene, troisScene } from "./scenes-1";
import { classementScene, deuxScene, egosScene } from "./scenes-2";
import { eveilScene, puitsScene, roiScene } from "./scenes-3";
import { doubleScene, pacteScene, volScene } from "./scenes-4";
import { cinqScene, contratScene, ligueScene } from "./scenes-5";
import { dernierScene, genieScene, revancheScene } from "./scenes-6";

/** La scène de chaque mode. */
export const SCENES: Record<SelectionMode, Scene> = {
  "premiere-selection": premiereScene, "selection-des-100": centScene, "match-3-contre-3": troisScene, "duel-2-contre-2": deuxScene, "duel-des-egos": egosScene, "classement-des-egos": classementScene,
  "roi-contre-tous": roiScene, "zone-des-repeches": puitsScene, "test-d-eveil": eveilScene, "vol-de-talent": volScene, "double-elimination": doubleScene, "alliance-temporaire": pacteScene,
  "ligue-des-academies": ligueScene, "contrat-des-academies": contratScene, "match-des-5-meilleurs": cinqScene, "dernier-ego": dernierScene, "defi-du-genie": genieScene, revanche: revancheScene,
};
