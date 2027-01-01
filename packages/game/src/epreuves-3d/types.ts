import type { Options3D, Volume } from "../trois-d/types";
import type { SceneModel, SoundName } from "../trois-epreuves/types";

/** Les modes qui se jouent en volume. */
export const MODES_3D = ["champ-des-pieges"] as const;
/** Ce que les scènes font surgir à l'écran ; la page l'écrit. */
export type DitEpreuves = "juste" | "marque" | "souffle" | "rate" | "tenu" | "arrive" | "recule";
export type OptionsEpreuves = Options3D<SoundName, DitEpreuves>;
export type VolumeEpreuves = Volume<SceneModel>;
export type { SceneModel };
