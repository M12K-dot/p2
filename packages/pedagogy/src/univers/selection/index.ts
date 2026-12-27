import type { Engine } from "../moteur";
import { cent } from "./cent";
import { classement } from "./classement";
import { deux } from "./deux";
import { egos } from "./egos";
import { premiere } from "./premiere";
import { trois } from "./trois";

export { STANCES, type PremiereView } from "./premiere";
export { SHOTS, SIDE, WALL, reach, type Shot } from "./mur";
export type { CentView } from "./cent";
export type { TroisRole, TroisView } from "./trois";
export type { DeuxView } from "./deux";
export type { EgosView } from "./egos";
export type { ClassementView } from "./classement";

/** Les moteurs de La Sélection, par « univers/mode ». */
export const SELECTION: Readonly<Record<string, Engine>> = {
  "selection/premiere-selection": premiere as unknown as Engine,
  "selection/selection-des-100": cent as unknown as Engine,
  "selection/match-3-contre-3": trois as unknown as Engine,
  "selection/duel-2-contre-2": deux as unknown as Engine,
  "selection/duel-des-egos": egos as unknown as Engine,
  "selection/classement-des-egos": classement as unknown as Engine,
};
