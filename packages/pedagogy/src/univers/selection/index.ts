import type { Engine } from "../moteur";
import { cent } from "./cent";
import { classement } from "./classement";
import { deux } from "./deux";
import { egos } from "./egos";
import { premiere } from "./premiere";
import { double } from "./double";
import { eveil } from "./eveil";
import { pacte } from "./pacte";
import { puits } from "./puits";
import { roi } from "./roi";
import { trois } from "./trois";
import { vol } from "./vol";

export { STANCES, type PremiereView } from "./premiere";
export { SHOTS, SIDE, WALL, reach, type Shot } from "./mur";
export type { CentView } from "./cent";
export type { TroisRole, TroisView } from "./trois";
export type { DeuxView } from "./deux";
export type { EgosView } from "./egos";
export type { ClassementView } from "./classement";
export type { RoiView } from "./roi";
export type { PuitsView } from "./puits";
export { stepLevel, type EveilView } from "./eveil";
export { TALENTS, type Talent, type VolView } from "./vol";
export type { DoubleView } from "./double";
export type { PacteView } from "./pacte";

/** Les moteurs de La Sélection, par « univers/mode ». */
export const SELECTION: Readonly<Record<string, Engine>> = {
  "selection/premiere-selection": premiere as unknown as Engine,
  "selection/selection-des-100": cent as unknown as Engine,
  "selection/match-3-contre-3": trois as unknown as Engine,
  "selection/duel-2-contre-2": deux as unknown as Engine,
  "selection/duel-des-egos": egos as unknown as Engine,
  "selection/classement-des-egos": classement as unknown as Engine,
  "selection/roi-contre-tous": roi as unknown as Engine,
  "selection/zone-des-repeches": puits as unknown as Engine,
  "selection/test-d-eveil": eveil as unknown as Engine,
  "selection/vol-de-talent": vol as unknown as Engine,
  "selection/double-elimination": double as unknown as Engine,
  "selection/alliance-temporaire": pacte as unknown as Engine,
};
