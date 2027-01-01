import type { SelectionMode, SoundName } from "@p2/game/src/selection/plan";
import type { DitSelection } from "@p2/game/src/selection-3d/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { SelText } from "@/i18n/univers-selection";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Draft } from "../choices";
import { double } from "./double";

/** Ce qu'un mode lit pour écrire son écran. */
export type Ecrit = { v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; d: Draft; t: SelText; /** Nom court d'une matière. */ sujet: (code: string) => string; /** Matière et chapitre en toutes lettres. */ lecon: (x: { subject: string; topic: string }) => string; nom: (i: number) => string; souris: boolean };
export type Ordre = { key: string; label: string; /** Lu à voix haute, si le mot seul ne suffit pas. */ long?: string; on: boolean; choix: Draft; off?: boolean; /** Couleur de chaleur : question plus dure. */ feu?: boolean };
/** Une rangée de commandes : ce qu'on règle avant de jouer, et qui n'a pas sa place sur le terrain. */
export type Rang = { key: string; titre: string; liste: Ordre[]; /** Dessin de chaque case : où se tient le gardien dans sa cage. */ cage?: boolean };
/**
 * Un mode joué en volume : ce que la page écrit autour de sa scène. Les points sont dans le même ordre que `places()`
 * de la scène ; ce qui n'a pas de point sur le terrain va dans un `rang`, en bas.
 */
export type ModeVolume = {
  geste: SorteGeste; sonGeste?: SoundName; points(c: Ecrit): (PointVu & { choix: Draft })[]; /** Le point que désigne l'ordre en cours. */ vise(c: Ecrit): number | null;
  /** Le choix en cours, en mots ; null : rien n'est choisi. */ choisi(c: Ecrit): { titre: string; sous?: string; note?: string } | null; /** Ce qu'on invite à faire quand rien n'est choisi. */ invite(c: Ecrit): string; rangs?(c: Ecrit): Rang[]; /** Le mot du grand bouton. */ bouton(c: Ecrit): string;
  /** Ce qui surgit sur le terrain. */ dire(a: { sorte: DitSelection; n?: number; qui?: number }, c: Ecrit): string;
};
/** Les modes de La Sélection qui se jouent en volume : la même liste que le catalogue des scènes, un essai le vérifie. */
export const MODES: Partial<Record<SelectionMode, ModeVolume>> = { "double-elimination": double };
