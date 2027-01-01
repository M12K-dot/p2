import type { Options3D, Volume } from "../trois-d/types";
import type { SceneModel, SoundName } from "../academie-des-sceaux/types";

/** Les modes qui se jouent en volume. */
export const MODES_3D = ["exorcisme"] as const;
/** Ce que les scènes de L'Académie font surgir à l'écran ; la page l'écrit. */
export type DitAcademie = "degats" | "mien" | "double" | "groupe" | "rate" | "tenu" | "signe" | "nourri" | "calme";
export type OptionsAcademie = Options3D<SoundName, DitAcademie>;
export type VolumeAcademie = Volume<SceneModel>;
export type { SceneModel };
