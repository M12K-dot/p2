import type { ReactNode } from "react";
import type { SceauxMode, SoundName } from "@p2/game/src/academie-des-sceaux/types";
import type { DitAcademie } from "@p2/game/src/academie-3d/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { AcademieText } from "@/i18n/univers-academie";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Draft } from "../lignes";
import { exorcisme } from "./exorcisme";

/** Ce qu'un mode lit pour écrire son écran. */
export type Ecrit = { v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; d: Draft; t: AcademieText; /** Nom court d'une matière. */ sujet: (code: string) => string; /** Matière et chapitre en toutes lettres. */ lecon: (x: { subject: string; topic: string }) => string; nom: (i: number) => string; souris: boolean };
export type Ordre = { key: string; label: string; note?: string; on: boolean; choix: Draft; off?: boolean };
/**
 * Un mode joué en volume : ce que la page écrit autour de sa scène. Les points sont dans le même ordre que `places()`
 * de la scène. Ce qui se fait sans toucher la scène devient un `ordre`, un bouton en bas.
 */
export type ModeVolume = {
  geste: SorteGeste; sonGeste?: SoundName; points(c: Ecrit): (PointVu & { choix: Draft })[];
  /** Le choix en cours, en mots ; null : rien n'est choisi. */ choisi(c: Ecrit): { titre: string; sous?: string; note?: string; /** Couleur de lumière du choix. */ teinte?: string } | null; /** Ce qu'on invite à faire quand rien n'est choisi. */ invite?(c: Ecrit): string; ordres?(c: Ecrit): Ordre[]; /** Le mot du grand bouton. */ bouton(c: Ecrit): string;
  /** Titre en haut ; sinon le nom du mode. */ titre?(c: Ecrit): string; /** Une jauge sous le titre ; `perte` en suit la baisse pendant le récit. */ jauge?(c: Ecrit, perte: number): { part: number; texte?: string; label: string } | null; /** Sous le titre, après la manche. */ detail?(c: Ecrit): ReactNode;
  /** Ce qui surgit dans la scène. Sans réponse : le mot commun. */ dire?(a: { sorte: DitAcademie; n?: number; qui?: number }, c: Ecrit): string | undefined;
};
/** Les modes de L'Académie des Sceaux qui se jouent en volume : la même liste que le catalogue des scènes, un essai le vérifie. */
export const MODES: Partial<Record<SceauxMode, ModeVolume>> = { exorcisme };
