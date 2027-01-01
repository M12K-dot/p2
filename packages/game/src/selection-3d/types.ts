import type { Options3D, Volume } from "../trois-d/types";
import type { SceneModel, SoundName } from "../selection/plan";

/** Les modes qui se jouent en volume. */
export const MODES_3D = ["double-elimination"] as const;
/** Ce que les scènes de La Sélection font surgir à l'écran ; la page l'écrit. */
export type DitSelection = "but" | "appuye" | "arret" | "contre" | "stoppe" | "encaisse" | "rate" | "absent" | "gagne" | "perdu" | "finale" | "journee";
export type OptionsSelection = Options3D<SoundName, DitSelection>;
export type VolumeSelection = Volume<SceneModel>;
export type { SceneModel };
