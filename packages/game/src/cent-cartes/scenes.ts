import type { CarteMode, Scene, SceneModel } from "./trame";
import { bataille, classement, sonore, surprise } from "./scenes-3";
import { champion, karuta, tournoi } from "./scenes-4";
import { collectif, correspondance, interdite, serieScene } from "./scenes-2";
import { duel, eclair, manquante, signal } from "./scenes-1";
import { dispose, estDuel } from "./table";

export const SCENES: Readonly<Record<CarteMode, Scene>> = {
  "la-carte-manquante": manquante, "la-memoire-eclair": eclair, "le-signal": signal, "le-duel-de-reflexes": duel, "le-jeu-de-correspondance": correspondance, "la-carte-interdite": interdite, "la-serie-incomplete": serieScene, "le-memo-collectif": collectif,
  "la-reconnaissance-sonore": sonore, "le-classement-eclair": classement, "la-bataille-des-cartes": bataille, "la-carte-surprise": surprise, "le-tournoi-de-memoire": tournoi, "le-champion-contre-tous": champion, "le-grand-karuta": karuta,
};
/** La hauteur qu'il faut pour que tout soit lisible à cette largeur. L'écran peut donner plus, jamais moins. */
export function hauteurScene(m: SceneModel, W: number): number { const s = SCENES[m.mode]; return Math.ceil(m.defi ? dispose(m.defi, W, { duel: estDuel(m.mode), mots: { reste: m.words.reste, choix: m.words.laquelle } }).H : Math.max(W < 560 ? 380 : 460, s.hauteur?.(m, W) ?? 0)); }
