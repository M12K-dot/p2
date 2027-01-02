import type { Engine } from "../moteur";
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

/** Le Grand Comptoir : tout ce que ses écrans et ses essais emploient. */
export const COMPTOIR = "grand-comptoir";
const MODES = {
  "le-capital-initial": capital, "la-vente-aux-encheres": vente, "la-dette": dette, "l-investissement-risque": risque, "le-marche-fluctuant": marche, "le-travail-force": travail, "la-banque": banque, "le-jeu-des-allumettes": allumettes,
  "le-marche-noir": noir, "la-course-au-million": million, "la-double-ou-rien": double, "le-contrat-dangereux": contrat, "la-crise-economique": crise, "le-dernier-solvable": solvable, "le-grand-jeu-financier": bourse,
};
export type ComptoirMode = keyof typeof MODES;
export const COMPTOIR_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(MODES).map(([k, e]) => [`${COMPTOIR}/${k}`, e as unknown as Engine]));

export { COMPTOIR_EN } from "./noms";
export type { AllumettesView } from "./allumettes";
export type { BanqueView } from "./banque";
export type { BourseView } from "./bourse";
export type { CapitalView } from "./capital";
export type { Clause, ClauseKind } from "./clauses";
export type { ContratView } from "./contrat";
export type { CriseView } from "./crise";
export type { DetteView } from "./dette";
export type { DoubleView } from "./double";
export type { MarcheView } from "./marche";
export type { MillionView } from "./million";
export type { NoirView } from "./noir";
export type { RisqueView } from "./risque";
export type { SolvableView } from "./solvable";
export type { TravailView } from "./travail";
export type { VenteView } from "./vente";
