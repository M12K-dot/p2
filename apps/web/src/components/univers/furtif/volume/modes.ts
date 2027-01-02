import type { ReactNode } from "react";
import type { FurtiveMode, SoundName } from "@p2/game/src/furtive/types";
import type { DitFurtif } from "@p2/game/src/furtive-3d/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { universFr } from "@/i18n/univers";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Draft } from "../choix";
import { assaut } from "./assaut";
import { camps } from "./camps";
import { cible } from "./cible";
import { classes } from "./classes";
import { conseil } from "./conseil";
import { defenses } from "./defenses";
import { examen } from "./examen";
import { ile } from "./ile";
import { infiltration } from "./infiltration";
import { mission } from "./mission";
import { professeur } from "./professeur";
import { survivant } from "./survivant";
import { traitre } from "./traitre";
import { traque } from "./traque";
import { vol } from "./vol";

type T = (typeof universFr)["f"];
/** Ce qu'un mode lit pour écrire son écran. */
export type Ecrit = { v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; d: Draft; t: T; lang: "fr" | "en"; /** Nom court d'une matière. */ sujet: (code: string) => string; /** Matière et chapitre en toutes lettres. */ lecon: (x: { subject: string; topic: string }) => string; nom: (i: number) => string; souris: boolean };
export type Ordre = { key: string; label: string; note?: string; on: boolean; choix: Draft; off?: boolean; /** Papier de couleur : soutien, secret. */ ton?: "aide" | "secret" };
/**
 * Un mode joué en volume : ce que la page écrit autour de sa scène. Les points sont dans le même ordre que `places()`
 * de la scène. Ce qui n'a pas de point dans la salle devient un `ordre`, un bouton en bas.
 */
export type ModeVolume = {
  /** Un seul geste, ou un par moment de la partie. */ geste: SorteGeste | ((c: Ecrit) => SorteGeste); sonGeste?: SoundName; points(c: Ecrit): (PointVu & { choix: Draft })[];
  /** Un objet posé : le choix que cela fait, ou null si cet objet ne va pas là. Sinon, le choix du point d'arrivée. */ glisse?(at: number, de: number | null, c: Ecrit): Draft;
  /** Le choix en cours, en mots ; null : rien n'est choisi. */ choisi(c: Ecrit): { titre: string; sous?: string; note?: string } | null; /** Ce qu'on invite à faire quand rien n'est choisi. */ invite?(c: Ecrit): string; ordres?(c: Ecrit): Ordre[]; /** Le mot du grand bouton. */ bouton(c: Ecrit): string;
  /** Titre en haut ; sinon le nom du mode. */ titre?(c: Ecrit): string; /** Une jauge sous le titre ; `perte` en suit la baisse pendant le récit. */ jauge?(c: Ecrit, perte: number): { part: number; texte?: string; label: string; couleur?: string } | null; /** Sous le titre, après la manche. */ detail?(c: Ecrit): ReactNode;
  /** Ce qu'il faut pouvoir relire à tout moment : un feuillet qu'on ouvre par-dessus la scène. */ carnet?(c: Ecrit): { titre: string; alerte?: string; corps: ReactNode } | null;
  /** Ce qui surgit dans la salle. Sans réponse : le mot commun. */ dire?(a: { sorte: DitFurtif; n?: number; qui?: number }, c: Ecrit): string | undefined;
};
/** Les modes de La Classe Furtive qui se jouent en volume : la même liste que le catalogue des scènes, un essai le vérifie. */
export const MODES: Partial<Record<FurtiveMode, ModeVolume>> = { "la-cible": cible, "les-defenses": defenses, "classe-contre-classe": classes, "les-deux-camps": camps, "la-mission-secrete": mission, infiltration, "la-traque": traque, "protection-du-professeur": professeur, "operation-ile": ile, "examen-impossible": examen, "eleve-traitre": traitre, "dernier-survivant": survivant, "conseil-des-elites": conseil, "vol-des-notes": vol, "bataille-generale": assaut };
