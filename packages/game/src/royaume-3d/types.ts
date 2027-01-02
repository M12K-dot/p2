import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import type { Options3D, Volume } from "../trois-d/types";

/** Les modes du Royaume qui se jouent en volume. */
export const MODES_3D = ["le-jeu-inconnu", "la-double-verite", "la-regle-cachee", "le-jeu-inverse", "le-jeu-sans-hasard", "le-pari-intellectuel", "le-contrat", "la-partie-a-handicap", "le-marche-des-regles", "le-createur-de-jeu", "le-jeu-des-alliances", "le-jeu-a-information-incomplete", "le-defi-du-maitre-du-jeu", "la-realite-inversee", "le-grand-tournoi-des-jeux"] as const;
/** Ce que les scènes du Royaume font surgir à l'écran ; la page l'écrit. */
export type DitRoyaume = "rate" | "tenu"
  /* Le Jeu inconnu */ | "lanternes" | "brume" | "trouve" | "sien"
  /* La Règle cachée */ | "passe" | "renvoie" | "enonce" | "ecartee" | "trouvee"
  /* Le Jeu inversé */ | "bonne" | "crans" | "cran" | "sol"
  /* La Double vérité */ | "double" | "vrai" | "salle" | "mur" | "clos" | "sortie"
  /* Le Jeu sans hasard */ | "prise"
  /* Le Pari intellectuel */ | "annonce" | "monte" | "cloche" | "deplus" | "manquee"
  /* Le Contrat */ | "propose" | "raye" | "signe" | "poids"
  /* La Partie à handicap */ | "cases" | "panache"
  /* Le Marché des règles */ | "vendue" | "gain" | "gainLui" | "redevance"
  /* Le Créateur de jeu */ | "fabrique" | "prefere"
  /* Le Jeu des alliances */ | "aide" | "lueur" | "trouves" | "manques"
  /* Le Jeu à information incomplète */ | "revele" | "bonAvis" | "mauvaisAvis"
  /* Le Défi du maître du jeu */ | "loi" | "figee" | "parie" | "pile" | "presque"
  /* La Réalité inversée */ | "collee" | "perdue" | "ailleurs" | "entier" | "quitte"
  /* Le Grand tournoi des jeux */ | "couronnes" | "epreuve" | "sacre";
export type OptionsRoyaume = Options3D<RegleSound, DitRoyaume>;
export type VolumeRoyaume = Volume<RegleModel>;
export type { RegleModel, RegleSound };
