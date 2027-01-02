import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import type { Options3D, Volume } from "../trois-d/types";

/** Les modes du Royaume qui se jouent en volume. */
export const MODES_3D = ["le-jeu-inconnu", "la-double-verite", "la-regle-cachee", "le-jeu-inverse", "le-jeu-sans-hasard"] as const;
/** Ce que les scènes du Royaume font surgir à l'écran ; la page l'écrit. */
export type DitRoyaume = "rate" | "tenu" /* Le Jeu inconnu */ | "lanternes" | "brume" | "trouve" | "sien" /* La Double vérité */ | "double" | "vrai" | "salle" | "mur" | "clos" | "sortie" /* La Règle cachée */ | /* La Règle cachée */ | "passe" | "renvoie" | "enonce" | "ecartee" | "trouvee" /* Le Jeu inversé */ | /* Le Jeu inversé */ | "bonne" | "crans" | "cran" | "sol" /* Le Jeu sans hasard */ | /* Le Jeu sans hasard */ | "prise";
export type OptionsRoyaume = Options3D<RegleSound, DitRoyaume>;
export type VolumeRoyaume = Volume<RegleModel>;
export type { RegleModel, RegleSound };
