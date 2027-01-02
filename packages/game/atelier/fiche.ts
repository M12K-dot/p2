import type { Jeu } from "./paquet";

/** Un fichier de l'atelier : ses pièces, et ce que le jeu doit savoir en plus (lampe, repères). */
export type Fiche = () => { jeu: Jeu; plus?: object };
