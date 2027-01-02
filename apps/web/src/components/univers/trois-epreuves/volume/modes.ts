import type { ReactNode } from "react";
import type { DitEpreuves } from "@p2/game/src/epreuves-3d/types";
import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { Epreuve, SoundName } from "@p2/game/src/trois-epreuves/types";
import type { Epreuves } from "@/i18n/trois-epreuves";
import type { MatchView } from "@/server/univers/service";
import type { PointVu } from "../../volume/salle";
import type { Draft } from "../choices";
import { eliminatoires } from "./eliminatoires";
import { examen } from "./examen";
import { foret } from "./foret";
import { guet } from "./guet";
import { livraison } from "./livraison";
import { parchemins } from "./parchemins";
import { pieges } from "./pieges";
import { promotion } from "./promotion";
import { relais } from "./relais";
import { strategie } from "./strategie";
import { tournoi } from "./tournoi";
import { voile } from "./voile";

/** Ce qu'un mode lit pour écrire son écran. */
export type Ecrit = { v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; d: Draft; t: Epreuves; /** Nom court d'une matière. */ sujet: (code: string) => string; /** Matière et chapitre en toutes lettres. */ lecon: (x: { subject: string; topic: string }) => string; nom: (i: number) => string; souris: boolean };
export type Ordre = { key: string; label: string; note?: string; on: boolean; choix: Draft; off?: boolean };
/**
 * Un mode joué en volume : ce que la page écrit autour de sa scène. Les points sont dans le même ordre que `places()`
 * de la scène. Ce qui n'a pas de point dans le décor devient un `ordre`, un jeton en bas.
 */
export type ModeVolume = {
  /** Un seul geste, ou un par moment de la partie. */ geste: SorteGeste | ((c: Ecrit) => SorteGeste); sonGeste?: SoundName; points(c: Ecrit): (PointVu & { choix: Draft })[];
  /** Le choix en cours, en mots ; null : rien n'est choisi. */ choisi(c: Ecrit): { titre: string; sous?: string; note?: string } | null; /** Ce qu'on invite à faire quand rien n'est choisi. */ invite(c: Ecrit): string; /** L'appel au-dessus de l'invitation : « Choisis une pierre ». */ appel?(c: Ecrit): string; ordres?(c: Ecrit): Ordre[]; /** Le mot du grand bouton. */ bouton(c: Ecrit): string;
  /** Un mode où l'on pose plusieurs choses avant de lancer : ce que devient le choix quand on dépose sur le point `at`, pris au point `de` (ou simplement touché). Rien ne part sans le grand bouton. */ depose?(c: Ecrit, at: number, de: number | null): Draft;
  /** Le geste peut-il lancer ce choix, ou ne fait-il que le poser en attendant la suite ? Toujours, si rien n'est dit. */ prete?(c: Ecrit, d: Draft): boolean;
  /** Sous le titre, après la manche ; `perte` suit ce qui s'en va pendant le récit. */ detail?(c: Ecrit, perte: number): ReactNode;
  /** Ce qui surgit dans le décor. Sans réponse : le mot commun. */ dire?(a: { sorte: DitEpreuves; n?: number; qui?: number }, c: Ecrit): string | undefined;
};
/** Les modes qui se jouent en volume : la même liste que le catalogue des scènes, un essai le vérifie. */
export const MODES: Partial<Record<Epreuve, ModeVolume>> = { "champ-des-pieges": pieges, "examen-ecrit": examen, "equipes-de-trois": relais, "mission-d-infiltration": guet, "voile-d-illusion": voile, "foret-de-la-mort": foret, "parchemins-sacres": parchemins, eliminatoires, "tournoi-final": tournoi, "test-de-strategie": strategie, "mission-de-livraison": livraison, "la-grande-promotion": promotion };
