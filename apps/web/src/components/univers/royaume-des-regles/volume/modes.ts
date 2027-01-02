import type { ReactNode } from "react";
import type { DitRoyaume, MODES_3D } from "@p2/game/src/royaume-3d/types";
import type { RegleSound } from "@p2/game/src/royaume-des-regles/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { RoyaumeTexte } from "@/i18n/royaume";
import type { universFr } from "@/i18n/univers";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Draft } from "../choix";
import { alliances } from "./alliances";
import { cachee } from "./cachee";
import { contrat } from "./contrat";
import { createur } from "./createur";
import { handicap } from "./handicap";
import { hasard } from "./hasard";
import { incomplete } from "./incomplete";
import { inconnu } from "./inconnu";
import { inverse } from "./inverse";
import { maitre } from "./maitre";
import { marche } from "./marche";
import { pari } from "./pari";
import { realite } from "./realite";
import { tournoi } from "./tournoi";
import { verite } from "./verite";

/** Ce qu'un mode lit pour écrire son écran. */
export type Ecrit = { v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; d: Draft; r: RoyaumeTexte; /** Les mots de La Classe Furtive, pour les jeux qu'elle prête au tournoi. */ f: (typeof universFr)["f"]; /** Nom court d'une matière. */ sujet: (code: string) => string; /** Matière et chapitre en toutes lettres. */ lecon: (x: { subject: string; topic: string }) => string; nom: (i: number) => string; souris: boolean };
/**
 * Un mode du Royaume joué en volume : ce que la page écrit autour de sa scène. Les points sont dans le même ordre que
 * `places()` de la scène ; un point sans choix est un nom, pas un bouton.
 */
export type ModeVolume = {
  /** Un seul geste, ou un par moment de la partie. */ geste: SorteGeste | ((c: Ecrit) => SorteGeste); sonGeste?: RegleSound; points(c: Ecrit): (PointVu & { choix: Draft })[];
  /** Un objet posé : le choix que cela fait, ou null si cet objet ne va pas là. */ glisse?(at: number, de: number | null, c: Ecrit): Draft; /** Le geste pose sans jouer quand il reste un réglage à faire : le grand bouton valide. */ pose?: boolean | ((c: Ecrit) => boolean);
  /** Le choix en cours, en mots ; null : rien n'est choisi. */ choisi(c: Ecrit): { titre: string; sous?: string; note?: string } | null; /** Ce qu'on invite à faire, tant que le choix n'est pas complet. */ invite?(c: Ecrit): string; /** Le mot du grand bouton. */ bouton(c: Ecrit): string;
  /** Écrit par-dessus la scène, sous le titre, tant qu'on choisit ou qu'on attend : une consigne, des phrases à lire. */ affiche?(c: Ecrit): ReactNode;
  /** Sur la planche du bas, ce qui se choisit en mots : des questions, une loi à composer. */ planche?(c: Ecrit, touche: (d: Draft) => void): ReactNode; /** La planche dit tout : pas de titre au-dessus. */ tout?: boolean | ((c: Ecrit) => boolean); /** Sous le titre, ce qui se suit pendant le récit : une jauge. `perte` : ce qui vient d'en partir. */ tete?(c: Ecrit, perte: number): ReactNode;
  /** Ce qui surgit dans la salle. Sans réponse : le mot commun. */ dire?(a: { sorte: DitRoyaume; n?: number; qui?: number }, c: Ecrit): string | undefined;
  /** Dans le carnet, après ce que la partie a déjà appris. */ carnet?(c: Ecrit): ReactNode;
};
const JEUX = { "le-jeu-inconnu": inconnu, "la-double-verite": verite, "la-regle-cachee": cachee, "le-jeu-inverse": inverse, "le-jeu-sans-hasard": hasard, "le-pari-intellectuel": pari, "le-contrat": contrat, "la-partie-a-handicap": handicap, "le-marche-des-regles": marche, "le-createur-de-jeu": createur, "le-jeu-des-alliances": alliances, "le-jeu-a-information-incomplete": incomplete, "le-defi-du-maitre-du-jeu": maitre, "la-realite-inversee": realite } satisfies Partial<Record<(typeof MODES_3D)[number], ModeVolume>>;
/** Les modes du Royaume qui se jouent en volume : la même liste que le catalogue des scènes, le type l'impose. */
export const MODES: Partial<Record<string, ModeVolume>> = { ...JEUX, "le-grand-tournoi-des-jeux": tournoi(JEUX) } satisfies Record<(typeof MODES_3D)[number], ModeVolume>;
