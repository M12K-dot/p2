/** CEP, CM2 : les sens, la naissance et la santé. */
import type { SciDef } from "../kit";
import type { Scenes } from "../cas-kit";

/** Un jeu de base par notion. */
export const SV2 = {
} satisfies Record<string, SciDef>;

/** Les situations de chaque notion, dans l'ordre : le rang fait partie du nom. */
export const SV2_CAS = {
} satisfies Scenes;
