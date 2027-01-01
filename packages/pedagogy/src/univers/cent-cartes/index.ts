import type { Engine } from "../moteur";
import { bataille } from "./bataille";
import { champion } from "./champion";
import { classement } from "./classement";
import { collectif } from "./collectif";
import { correspondance } from "./correspondance";
import { duel } from "./duel";
import { eclair } from "./eclair";
import { interdite } from "./interdite";
import { karuta } from "./karuta";
import { manquante } from "./manquante";
import { serieMode } from "./serie";
import { signalMode } from "./signal";
import { sonore } from "./sonore";
import { surprise } from "./surprise";
import { tournoiMemoire } from "./tournoi";

/** Les Cent Cartes : tout ce que ses écrans et ses essais emploient. */
export const CENT_CARTES = "cent-cartes";
const MODES = {
  "la-carte-manquante": manquante, "la-memoire-eclair": eclair, "le-signal": signalMode, "le-duel-de-reflexes": duel, "le-jeu-de-correspondance": correspondance, "la-carte-interdite": interdite, "la-serie-incomplete": serieMode, "le-memo-collectif": collectif,
  "la-reconnaissance-sonore": sonore, "le-classement-eclair": classement, "la-bataille-des-cartes": bataille, "la-carte-surprise": surprise, "le-tournoi-de-memoire": tournoiMemoire, "le-champion-contre-tous": champion, "le-grand-karuta": karuta,
};
export type CarteMode = keyof typeof MODES;
export const CARTES_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(MODES).map(([k, e]) => [`${CENT_CARTES}/${k}`, e as unknown as Engine]));

export { CARTES_EN } from "./noms";
export { faisPaquet, feuilleDe, feuillesMemo, heurte, plat, valeur, type Besoin, type Feuille, type Paire, type Paquet, type Ref, type Source } from "./paquet";
export { finRegard, juge, montre, parfait, taille, tempsDe, type Defi, type DefiView, type Forme, type Juge, type Lecture } from "./defis";
export type { BatailleView } from "./bataille";
export type { ChampionView } from "./champion";
export type { ClassementEclairView } from "./classement";
export type { CollectifView } from "./collectif";
export type { CorrespondanceView } from "./correspondance";
export type { DuelView } from "./duel";
export type { EclairView } from "./eclair";
export type { InterditeView } from "./interdite";
export type { KarutaView } from "./karuta";
export type { ManquanteView } from "./manquante";
export type { SerieView } from "./serie";
export type { SignalView } from "./signal";
export type { SonoreView } from "./sonore";
export type { Effet, SurpriseView } from "./surprise";
export type { TournoiMemoireView } from "./tournoi";
