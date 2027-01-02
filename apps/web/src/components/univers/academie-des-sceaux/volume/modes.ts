import type { ReactNode } from "react";
import type { SceauxMode, SoundName } from "@p2/game/src/academie-des-sceaux/types";
import type { DitAcademie } from "@p2/game/src/academie-3d/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { AcademieText } from "@/i18n/univers-academie";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Draft } from "../lignes";
import type { MotsVolume } from "@/i18n/univers-academie-volume";
import { chasse } from "./chasse";
import { echange } from "./echange";
import { entrainement } from "./entrainement";
import { fragments } from "./fragments";
import { breches } from "./breches";
import { combat } from "./combat";
import { eclair } from "./eclair";
import { exorcisme } from "./exorcisme";
import { reliques } from "./reliques";
import { transfiguration } from "./transfiguration";
import { domaine } from "./domaine";
import { loi } from "./loi";
import { missions } from "./missions";
import { techniques } from "./techniques";
import { tournoi } from "./tournoi";

/** Ce qu'un mode lit pour écrire son écran. */
export type Ecrit = { v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; d: Draft; t: AcademieText; /** Nom court d'une matière. */ sujet: (code: string) => string; /** Matière et chapitre en toutes lettres. */ lecon: (x: { subject: string; topic: string }) => string; nom: (i: number) => string; souris: boolean; /** Les mots de tous les modes en volume. */ m: MotsVolume };
export type Ordre = { key: string; label: string; note?: string; on: boolean; choix: Draft; off?: boolean; /** Dessin, pour une rangée de choix. */ icone?: string };
/**
 * Un mode joué en volume : ce que la page écrit autour de sa scène. Les points sont dans le même ordre que `places()`
 * de la scène. Ce qui se fait sans toucher la scène devient un `ordre`, un bouton en bas.
 */
export type ModeVolume = {
  /** Un seul geste, ou un par moment de la partie. */ geste: SorteGeste | ((c: Ecrit) => SorteGeste); sonGeste?: SoundName; points(c: Ecrit): (PointVu & { choix: Draft })[];
  /** Un objet posé quelque part : le choix que cela fait, ou null si rien ne va là. */ glisse?(at: number, de: number | null, c: Ecrit): Draft;
  /** Le choix en cours, en mots ; null : rien n'est choisi. */ choisi(c: Ecrit): { titre: string; sous?: string; note?: string; /** Couleur de lumière du choix. */ teinte?: string } | null; /** Ce qu'on invite à faire quand rien n'est choisi. */ invite?(c: Ecrit): string; /** Titre quand rien n'est choisi. */ vide?(c: Ecrit): string; /** Pendant le chargement. */ charge?(c: Ecrit): string; /** Une rangée de petits choix, au-dessus du grand bouton : avec quoi, comment. */ rang?(c: Ecrit): Ordre[]; ordres?(c: Ecrit): Ordre[]; /** Une feuille de plus, par-dessus la scène : ce qui s'écrit plutôt que de se toucher. */ panneau?(c: Ecrit, set: (d: Draft) => void): { label: string; /** Nombre de choses qui y attendent. */ pastille?: number; /** On y a déjà choisi quelque chose. */ pris?: boolean; corps: ReactNode } | null; /** Le mot du grand bouton. */ bouton(c: Ecrit): string;
  /** Titre en haut ; sinon le nom du mode. */ titre?(c: Ecrit): string; /** Une jauge sous le titre ; `perte` en suit la baisse pendant le récit. */ jauge?(c: Ecrit, perte: number): { part: number; texte?: string; label: string } | null; /** Sous le titre, après la manche. */ detail?(c: Ecrit): ReactNode;
  /** Ce qui surgit dans la scène. Sans réponse : le mot commun. */ dire?(a: { sorte: DitAcademie; n?: number; qui?: number }, c: Ecrit): string | undefined;
};
/** Les modes de L'Académie des Sceaux qui se jouent en volume : la même liste que le catalogue des scènes, un essai le vérifie. */
export const MODES: Partial<Record<SceauxMode, ModeVolume>> = { exorcisme, "tournoi-des-ecoles": tournoi, "missions-d-exorcisme": missions, "techniques-maudites": techniques, "domaine-absolu": domaine, "combat-des-fleaux": combat, "reliques-maudites": reliques, "eclair-noir": eclair, transfiguration, "la-nuit-des-breches": breches, "echange-entre-ecoles": echange, "entrainement-des-exorcistes": entrainement, "chasse-aux-fleaux": chasse, "les-vingt-fragments": fragments, "la-loi-des-barrieres": loi };
