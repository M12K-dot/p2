/** Schémas à légender du secondaire : chaque planche a son dessin, et ses étiquettes en français et en anglais. */
import type { Shape, Spot } from "../kit";
import { CORPS } from "./planches-corps";
import { OBJETS } from "./planches-objets";
import { TERRE } from "./planches-terre";
import { VIVANT } from "./planches-vivant";

export type Planche = { w: number; h: number; pic: Shape[]; spots: readonly Spot[] };
export const PLANCHES: Readonly<Record<string, Planche>> = { ...CORPS, ...VIVANT, ...TERRE, ...OBJETS };
