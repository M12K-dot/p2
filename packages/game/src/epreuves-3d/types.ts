import type { Options3D, Volume } from "../trois-d/types";
import type { SceneModel, SoundName } from "../trois-epreuves/types";

/** Les modes qui se jouent en volume. */
export const MODES_3D = ["champ-des-pieges", "examen-ecrit", "equipes-de-trois", "mission-d-infiltration", "voile-d-illusion", "foret-de-la-mort", "parchemins-sacres", "eliminatoires", "tournoi-final", "test-de-strategie", "mission-de-livraison", "la-grande-promotion"] as const;
/** Ce que les scènes font surgir à l'écran ; la page l'écrit. */
export type DitEpreuves = "juste" | "marque" | "souffle" | "rate" | "tenu" | "arrive" | "recule" | "points" | "moitie-sauvee" | "surpris" | "double" | "moitie" | "accepte" | "refuse" | "elan" | "rattrape" | "unisson" | "synchro" | "silence" | "avance" | "guette" | "bruit" | "vu" | "copie" | "rapporte" | "alerte" | "jour" | "solide" | "vacille" | "dechire" | "eclaire" | "cueille" | "vivres" | "evite" | "pris" | "epie" | "repousse" | "vide" | "garde" | "monte" | "vole" | "touche" | "revers" | "contre" | "recu" | "tirage" | "duel" | "arrete" | "gagne" | "perdu" | "nul" | "entraine" | "observe" | "souffle-pris" | "bloque" | "colline" | "colline-eux" | "colline-nulle" | "voie" | "cale" | "sauve" | "tampon" | "fele" | "porte" | "convoi" | "arret" | "soir" | "brisee" | "livree" | "aide" | "releve" | "justesse" | "audace" | "entraide" | "rebond" | "moyenne" | "muet";
export type OptionsEpreuves = Options3D<SoundName, DitEpreuves>;
export type VolumeEpreuves = Volume<SceneModel>;
export type { SceneModel };
