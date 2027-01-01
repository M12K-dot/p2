import type { Engine } from "../moteur";
import { cent } from "./cent";
import { classement } from "./classement";
import { deux } from "./deux";
import { egos } from "./egos";
import { premiere } from "./premiere";
import { cinq } from "./cinq";
import { contrat } from "./contrat";
import { dernier } from "./dernier";
import { double } from "./double";
import { eveil } from "./eveil";
import { genie } from "./genie";
import { ligue } from "./ligue";
import { pacte } from "./pacte";
import { puits } from "./puits";
import { revanche } from "./revanche";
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
export { ACADEMIES, type LigueView } from "./ligue";
export type { ContratView } from "./contrat";
export type { CinqView } from "./cinq";
export { HEATS, type DernierView, type Heat } from "./dernier";
export type { GenieView } from "./genie";
export type { RevancheView } from "./revanche";

/** Les dix-huit moteurs de La Sélection, par « univers/mode ». */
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
  "selection/ligue-des-academies": ligue as unknown as Engine,
  "selection/contrat-des-academies": contrat as unknown as Engine,
  "selection/match-des-5-meilleurs": cinq as unknown as Engine,
  "selection/dernier-ego": dernier as unknown as Engine,
  "selection/defi-du-genie": genie as unknown as Engine,
  "selection/revanche": revanche as unknown as Engine,
};
