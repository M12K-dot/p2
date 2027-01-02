import type { Options3D, Volume } from "../trois-d/types";
import type { SceneModel, SoundName } from "../furtive/types";

/** Les modes qui se jouent en volume. */
export const MODES_3D = ["la-cible", "les-defenses", "classe-contre-classe", "les-deux-camps", "la-mission-secrete", "infiltration", "la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites"] as const;
/** Ce que les scènes de La Classe Furtive font surgir à l'écran ; la page l'écrit. */
export type DitFurtif = "degats" | "mien" | "groupe" | "rate" | "tenu" | "abri" | "choc"
  /* Les Défenses */ | "eclat" | "vu" /* Classe contre classe */ | "garde" | "renvoi" | "fanion" | "synchro" /* Les Deux Camps */ | "pese" | "decouvre" | "rallie" | "resiste" | "demasque" /* La Mission Secrète */ | "avance" | "accompli" | "calme" | "croise" | "vacarme" | "bruit" | "conseil" | "accuse" | "perce" | "fausse" | "personne" /* Infiltration */ | "clic" | "indice" | "dossier" | "question" | "cache" | "repere" | "alerte" | "aube" /* La Traque */ | "froid" | "trace" | "ecoute" | "vide" | "roue" | "fuite" | "pris" | "matin" /* Protection du Professeur */ | "touche" | "casse" | "salve" | "barre" | "bute" | "mord" | "the" | "pret" /* Opération Île */ | "sac" | "plein" | "depart" | "vivres" | "trouve" | "outil" | "cordees" | "effort" | "etape" | "orage" | "allume" | "faim" /* Examen Impossible */ | "cases" | "partie" | "relu" | "souffle" | "change" | "note" /* Élève Traître */ | "pose" | "sabote" | "poseur" | "rienvu" | "poses" | "casses" | "assemblee" | "innocent" | "dispute" | "partage" | "envol" | "cloue" | "traitre" /* Dernier Survivant */ | "saute" | "suivi" | "cape" | "para" | "tache2" | "chute" | "trouble" | "bulle" | "resserre" | "gong" | "dernier" /* Conseil des Élites */ | "botte" | "contre" | "bloque" | "copie" | "pare" | "riposte" | "repousse" | "vaincu" | "champion" | "sommet" | "passe";
export type OptionsFurtif = Options3D<SoundName, DitFurtif>;
export type VolumeFurtif = Volume<SceneModel>;
export type { SceneModel };
