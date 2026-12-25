/** CEP, CM2 : les animaux et les plantes. */
import type { SciDef } from "../kit";
import type { Scenes } from "../cas-kit";

/** Un jeu de base par notion. */
export const SV3 = {
} satisfies Record<string, SciDef>;

/** Les situations de chaque notion, dans l'ordre : le rang fait partie du nom. */
export const SV3_CAS = {
} satisfies Scenes;
