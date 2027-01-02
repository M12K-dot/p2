import type { Engine } from "../moteur";
import type { Apport } from "./commun";
import { apportConquete, conquete } from "./conquete";
import { apportConseil, conseil } from "./conseil";
import { apportConstruction, construction } from "./construction";
import { apportDiplomatie, diplomatie } from "./diplomatie";
import { apportEconomie, economie } from "./economie";
import { apportGouvernement, gouvernement } from "./gouvernement";
import { apportGuerres, guerres } from "./guerres";
import { apportGuilde, guilde } from "./guilde";
import { apportMarche, marche } from "./marche";
import { apportMenace, menace } from "./menace";
import { apportMetiers, metiers } from "./metiers";
import { apportMissions, missions } from "./missions";
import { apportRevolution, revolution } from "./revolution";
import { apportSaisons, saisons } from "./saisons";
import { apportVivant, vivant } from "./vivant";

/** Les quinze modes des Cités Libres, et ce que chacun laisse au monde qui dure. */
const TOUS: Record<string, [unknown, unknown]> = {
  "la-guilde": [guilde, apportGuilde], "la-conquete-des-territoires": [conquete, apportConquete], "la-diplomatie": [diplomatie, apportDiplomatie], "le-gouvernement": [gouvernement, apportGouvernement], "l-economie-du-monde": [economie, apportEconomie],
  "les-guerres-de-guildes": [guerres, apportGuerres], "les-missions-collectives": [missions, apportMissions], "la-construction-de-ville": [construction, apportConstruction], "le-conseil-des-guildes": [conseil, apportConseil], "le-marche-mondial": [marche, apportMarche],
  "la-grande-menace": [menace, apportMenace], "les-classes-de-personnages": [metiers, apportMetiers], "les-saisons-du-monde": [saisons, apportSaisons], "la-revolution": [revolution, apportRevolution], "le-monde-vivant": [vivant, apportVivant],
};
export const CITES_LIBRES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(TOUS).map(([k, [e]]) => [k, e as Engine]));
/** Ce qu'une partie finie laisse au monde, pour ce siège. */
export const apportsDe = (mode: string, etat: unknown, siege: number): Apport[] => { const f = TOUS[mode]?.[1] as ((s: unknown, i: number) => Apport[]) | undefined; return f ? f(etat, siege).filter((a) => a.n > 0) : []; };
