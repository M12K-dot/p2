import type { ComptoirMode, Scene } from "./planche";
import { capital, dette, vente } from "./scenes-1";
import { marche, risque, travail } from "./scenes-2";
import { allumettes, banque, noir } from "./scenes-3";
import { contrat, double, million } from "./scenes-4";
import { bourse, crise, solvable } from "./scenes-5";

export const SCENES: Readonly<Record<ComptoirMode, Scene>> = {
  "le-capital-initial": capital, "la-vente-aux-encheres": vente, "la-dette": dette, "l-investissement-risque": risque, "le-marche-fluctuant": marche, "le-travail-force": travail, "la-banque": banque, "le-jeu-des-allumettes": allumettes,
  "le-marche-noir": noir, "la-course-au-million": million, "la-double-ou-rien": double, "le-contrat-dangereux": contrat, "la-crise-economique": crise, "le-dernier-solvable": solvable, "le-grand-jeu-financier": bourse,
};
