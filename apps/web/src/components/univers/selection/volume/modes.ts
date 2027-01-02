import type { SelectionMode, SoundName } from "@p2/game/src/selection/plan";
import type { DitSelection } from "@p2/game/src/selection-3d/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { SelText } from "@/i18n/univers-selection";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Draft } from "../choices";
import { eveil, pacte, puits, roi, vol } from "./combats";
import { double } from "./double";
import { cinq, contrat, dernier, genie, ligue, revanche } from "./saison";
import { cent, classement, deux, egos, premiere, trois } from "./terrain";

/** Ce qu'un mode lit pour écrire son écran. */
export type Ecrit = { v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; d: Draft; t: SelText; /** Nom court d'une matière. */ sujet: (code: string) => string; /** Matière et chapitre en toutes lettres. */ lecon: (x: { subject: string; topic: string }) => string; nom: (i: number) => string; souris: boolean };
export type Ordre = { key: string; label: string; /** Lu à voix haute, si le mot seul ne suffit pas. */ long?: string; on: boolean; choix: Draft; /** Une précision sous le mot. */ petit?: string; /** Le siège de la personne. */ qui?: number; off?: boolean; /** Couleur de chaleur : question plus dure. */ feu?: boolean };
/** Une rangée de commandes : ce qu'on règle avant de jouer, et qui n'a pas sa place sur le terrain. */
export type Rang = { key: string; titre: string; liste: Ordre[]; /** Dessin de chaque case : où se tient le gardien dans sa cage. */ cage?: boolean; /** Des personnes, en une bande qui défile : toutes celles qu'on peut choisir, même hors de l'image. */ gens?: boolean; /** Un nombre à régler, à la place des cases. */ curseur?: { max: number; val: number; nom: string; choix(n: number): Draft } };
export type PointJoue = PointVu & { choix: Draft; /** On y dépose ce qu'on a pris : le toucher joue ce qui est déjà choisi. */ depot?: boolean };
/**
 * Un mode joué en volume : ce que la page écrit autour de sa scène. Les points sont dans le même ordre que `places()`
 * de la scène ; ce qui n'a pas de point sur le terrain va dans un `rang`, en bas.
 */
export type ModeVolume = {
  geste: SorteGeste | ((c: Ecrit) => SorteGeste); sonGeste?: SoundName; points(c: Ecrit): PointJoue[]; /** Le point que désigne l'ordre en cours. */ vise(c: Ecrit): number | null;
  /** Le choix en cours, en mots ; null : rien n'est choisi. */ choisi(c: Ecrit): { titre: string; sous?: string; note?: string } | null; /** Le titre, quand rien n'est choisi. */ titre(c: Ecrit): string; /** Ce qu'on invite à faire quand rien n'est choisi. */ invite(c: Ecrit): string; rangs?(c: Ecrit): Rang[]; /** Le mot du grand bouton. */ bouton(c: Ecrit): string;
  /** Une phrase sur la situation, choix ou pas. */ rappel?(c: Ecrit): string | undefined; /** Le choix que donne un objet pris en `de` et déposé en `at`. */ joue?(at: number, de: number | null, c: Ecrit): Draft; /** Les points sont une grille de tant de colonnes : les flèches y montent et descendent. */ colonnes?: number;
  /** Ce qui surgit sur le terrain. */ dire(a: { sorte: DitSelection; n?: number; qui?: number }, c: Ecrit): string;
};
/** Les modes de La Sélection qui se jouent en volume : la même liste que le catalogue des scènes, un essai le vérifie. */
export const MODES: Partial<Record<SelectionMode, ModeVolume>> = {
  "premiere-selection": premiere, "selection-des-100": cent, "match-3-contre-3": trois, "duel-2-contre-2": deux, "duel-des-egos": egos, "classement-des-egos": classement, "roi-contre-tous": roi, "zone-des-repeches": puits, "test-d-eveil": eveil,
  "vol-de-talent": vol, "double-elimination": double, "alliance-temporaire": pacte, "ligue-des-academies": ligue, "contrat-des-academies": contrat, "match-des-5-meilleurs": cinq, "dernier-ego": dernier, "defi-du-genie": genie, revanche,
};
