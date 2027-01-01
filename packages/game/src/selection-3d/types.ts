import type { Options3D, Volume } from "../trois-d/types";
import type { SceneModel, SoundName } from "../selection/plan";

/** Les modes qui se jouent en volume. */
export const MODES_3D = ["premiere-selection", "selection-des-100", "match-3-contre-3", "duel-2-contre-2", "duel-des-egos", "classement-des-egos", "roi-contre-tous", "zone-des-repeches", "test-d-eveil", "vol-de-talent", "alliance-temporaire", "ligue-des-academies", "contrat-des-academies", "match-des-5-meilleurs", "dernier-ego", "defi-du-genie", "revanche", "double-elimination"] as const;
/** Ce que les scènes de La Sélection font surgir à l'écran ; la page l'écrit. */
export type DitSelection = "but" | "appuye" | "arret" | "contre" | "stoppe" | "encaisse" | "rate" | "absent" | "gagne" | "perdu" | "finale" | "journee" | "passe" | "paree" | "attrape" | "garde" | "sorti" | "toi-sorti" | "salle" | "niveau" | "feu" | "touche" | "interception" | "ouvert" | "recupere" | "duo" | "attaque" | "recrute" | "nombre" | "rang" | "depasse" | "repousse" | "percee" | "brise" | "sacre" | "couronne" | "corde" | "cendre" | "repeche" | "porte" | "monte" | "envol" | "eveil" | "sommet" | "indice" | "ancre" | "technique" | "vole" | "nul" | "pacte" | "sort" | "trahit" | "demasque" | "partage" | "victoire" | "signe" | "elite" | "couloir" | "rafle" | "manche" | "parfait" | "gene" | "fissure" | "perce" | "eclat" | "reprend" | "retour" | "muet";
export type OptionsSelection = Options3D<SoundName, DitSelection>;
export type VolumeSelection = Volume<SceneModel>;
export type { SceneModel };
