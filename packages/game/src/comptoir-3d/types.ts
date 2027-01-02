import type { SceneModel, Son } from "../grand-comptoir/planche";
import type { Options3D, Volume } from "../trois-d/types";

/** Les modes du Grand Comptoir qui se jouent en volume. */
export const MODES_3D = ["la-vente-aux-encheres", "l-investissement-risque", "le-marche-fluctuant", "la-dette", "le-capital-initial", "le-travail-force", "la-banque", "le-jeu-des-allumettes", "le-marche-noir", "la-course-au-million", "la-double-ou-rien", "le-contrat-dangereux", "la-crise-economique", "le-dernier-solvable", "le-grand-jeu-financier"] as const;
/** Ce que les scènes font surgir à l'écran ; la page l'écrit. */
export type DitComptoir = "rate" | "tenu" | "gain" /* La Vente aux enchères */ | "mise" | "une" | "deux" | "adjuge" | "invendue" | "valeur" /* L'Investissement risqué */ | "vent" | "quai" | "larguez" /* Le Marché fluctuant */ | "garde" | "monte" | "baisse" /* La Dette */ | "dette" | "moins" | "arrive" /* Le Capital initial */ | "etage" /* Le Travail forcé */ | "remonte" | "outil" | "corde" | "dehors" /* La Banque */ | "affiche" | "pret" | "interet" | "juste" /* Le Jeu des allumettes */ | "retire" | "lanterne" /* Le Marché noir */ | "achete" | "vrai" | "faux" | "troc" /* La Course au million */ | "palier" | "retombe" | "verrou" /* La Double ou rien */ | "double" | "coffre" | "ecroule" /* Le Contrat dangereux */ | "signe" | "attrape" | "pique" | "honnete" /* La Crise économique */ | "etaie" | "abrite" | "crue" | "cede" /* Le Dernier solvable */ | "paye" | "effort" | "envoi" | "perdu" | "due" | "rachat" | "retour" /* Le Grand jeu financier */ | "fonde" | "parts" | "vendu" | "paie" | "dividende";
export type OptionsComptoir = Options3D<Son, DitComptoir>;
export type VolumeComptoir = Volume<SceneModel>;
/** Ce que vaut chaque tas de pièces, dans l'ordre des points à toucher. */
export const PIECES = [5, 10, 20] as const;
export type { SceneModel };
