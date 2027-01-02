import type { Engine } from "../moteur";
import { championnat } from "./championnat";
import { chef } from "./chef";
import { commande } from "./commande";
import { consigne } from "./consigne";
import { defi } from "./defi";
import { duel } from "./duel";
import { grandDuel } from "./grand-duel";
import { innovation } from "./innovation";
import { jury } from "./jury";
import { marche } from "./marche";
import { mystere } from "./mystere";
import { panier } from "./panier";
import { pression } from "./pression";
import { recette } from "./recette";
import { specialites } from "./specialites";

/** L'Atelier d'Or : tout ce que ses écrans et ses essais emploient. */
export const ATELIER = "atelier-d-or";
export const ATELIER_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries({
  "le-defi-de-creation": defi, "le-panier-impose": panier, "le-jury": jury, "le-duel-de-production": duel, "la-commande-impossible": commande, "la-production-sous-pression": pression, "le-chef-d-equipe": chef, "le-produit-mystere": mystere,
  "la-recette-secrete": recette, "l-innovation": innovation, "le-marche-des-creations": marche, "le-changement-de-consigne": consigne, "la-bataille-des-specialites": specialites, "le-championnat-des-createurs": championnat, "le-grand-duel-d-or": grandDuel,
}).map(([k, e]) => [`${ATELIER}/${k}`, e as unknown as Engine]));
export { ATELIER_EN } from "./noms";
export { assez, remplir, verifie, type Besoin, type Fait, type Methode, type Mine, type Notion, type Stock } from "./matiere";
export type { Carte, Etoiles } from "./etabli";
export * from "./listes";
export type { PlanView } from "./formes";
export type { ChampionnatView } from "./championnat";
export type { ChefView } from "./chef";
export type { CommandeView } from "./commande";
export type { ConsigneView } from "./consigne";
export type { DefiView } from "./defi";
export type { DuelView } from "./duel";
export type { GrandDuelView } from "./grand-duel";
export type { InnovationView } from "./innovation";
export type { JuryView, Notes } from "./jury";
export type { MarcheView } from "./marche";
export type { MystereView } from "./mystere";
export type { PanierView } from "./panier";
export type { PressionView } from "./pression";
export type { RecetteView } from "./recette";
export type { SpecialitesView } from "./specialites";
