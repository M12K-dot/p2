import type { ReactNode } from "react";
import type { ComptoirMode } from "@p2/game/src/grand-comptoir/planche";
import type { DitComptoir } from "@p2/game/src/comptoir-3d/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { ComptoirTexte } from "@/i18n/comptoir";
import type { VolumeTexte } from "@/i18n/comptoir-volume";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Choix } from "../choix";
import { allumettes } from "./allumettes";
import { banque } from "./banque";
import { bourse } from "./bourse";
import { capital } from "./capital";
import { contrat } from "./contrat";
import { crise } from "./crise";
import { dette } from "./dette";
import { double } from "./double";
import { marche } from "./marche";
import { million } from "./million";
import { noir } from "./noir";
import { risque } from "./risque";
import { solvable } from "./solvable";
import { travail } from "./travail";
import { vente } from "./vente";

/** Ce qu'un mode lit pour écrire autour de sa scène. */
export type Ecrit = { v: MatchView; c: Choix; g: ComptoirTexte; t: VolumeTexte; souris: boolean; /** Matière, en court. */ sujet: (code: string) => string; /** Matière et chapitre. */ lecon: (x: { subject: string; topic: string }) => string; set: (c: Choix) => void };
/** `choix` vaut null au bout de la réglette. */
export type Cran = { nom: string; choix: Choix };
/** Un choix qui n'a pas de place dans la halle : un bouton, à côté du grand. */
export type Ordre = { cle: string; titre: string; note?: string; on: boolean; choix: Choix; /** Ce qu'on reprend en le touchant encore. */ sinon?: Choix; off?: boolean; /** Un simple dessin, en place du mot : tracé dans un carré de 24. */ signe?: string };
/**
 * Un mode joué en volume : ce que la page écrit, et ce que le doigt décide. Les points sont dans le même ordre que `places()`
 * de la scène.
 */
export type ModeVolume = {
  geste: SorteGeste | ((e: Ecrit) => SorteGeste); points(e: Ecrit): (PointVu & { choix: Choix })[];
  /** Le geste est allé au bout. `part` : la main est jouée tout de suite. Sinon : le choix du point, et il part. */ joue?(at: number, de: number | null, e: Ecrit): { choix: Choix; part: boolean } | null;
  /** Un point touché brièvement change le choix. Sinon : il est choisi, et joué si on le touche encore. */ touche?(at: number, e: Ecrit): Choix | undefined;
  /** La ligne en gras, puis la leçon en jeu. */ titre(e: Ecrit): { fort: string; note?: string }; invite?(e: Ecrit): string | undefined; /** Ce qu'il faut savoir pour choisir, sous le titre. */ plus?(e: Ecrit): ReactNode; /** Les prix passés de chaque chose, dans l'ordre des points ; `at` : celle qu'on regarde. */ cours?(e: Ecrit): { at?: number; l: { nom: string; h: readonly number[] }[] }; /** Un cran de moins, un cran de plus, de chaque côté du grand bouton ; `sous` s'écrit sous son mot. */ pas?(e: Ecrit): { moins: Cran; plus: Cran; sous?: string } | null; ordres?(e: Ecrit): Ordre[]; bouton(e: Ecrit): string; dire?(a: { sorte: DitComptoir; n?: number; qui?: number }, e: Ecrit): string | undefined;
};
/** Les modes du Grand Comptoir qui se jouent en volume : la même liste que le catalogue des scènes, un essai le vérifie. */
export const MODES: Partial<Record<ComptoirMode, ModeVolume>> = { "la-vente-aux-encheres": vente, "l-investissement-risque": risque, "le-marche-fluctuant": marche, "la-dette": dette, "le-capital-initial": capital, "le-travail-force": travail, "la-banque": banque, "le-jeu-des-allumettes": allumettes, "le-marche-noir": noir, "la-course-au-million": million, "la-double-ou-rien": double, "le-contrat-dangereux": contrat, "la-crise-economique": crise, "le-dernier-solvable": solvable, "le-grand-jeu-financier": bourse };
