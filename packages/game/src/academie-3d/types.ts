import type { Options3D, Volume } from "../trois-d/types";
import type { SceneModel, SoundName } from "../academie-des-sceaux/types";

/** Les modes qui se jouent en volume. */
export const MODES_3D = ["exorcisme", "tournoi-des-ecoles", "missions-d-exorcisme", "techniques-maudites", "domaine-absolu", "combat-des-fleaux", "reliques-maudites", "eclair-noir", "transfiguration", "la-nuit-des-breches", "echange-entre-ecoles", "entrainement-des-exorcistes", "chasse-aux-fleaux", "les-vingt-fragments", "la-loi-des-barrieres"] as const;
/** Ce que les scènes de L'Académie font surgir à l'écran ; la page l'écrit. */
export type DitAcademie = "degats" | "mien" | "double" | "groupe" | "rate" | "tenu" | "signe" | "nourri" | "calme" | /** Des points gagnés. */ "gain" | /** Ce que je perds. */ "perte" | /** Un mot du mode : `n` dit lequel. */ "mot";
export type OptionsAcademie = Options3D<SoundName, DitAcademie>;
export type VolumeAcademie = Volume<SceneModel>;
export type { SceneModel };
