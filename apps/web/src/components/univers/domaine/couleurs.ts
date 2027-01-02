import type { Signe } from "@p2/game/src/domaine/decor";
/** Les trois leviers, comme la scène les peint. Recopiés ici pour ne pas charger la scène avec le panneau ; un essai vérifie que rien ne diverge. */
export const LEVIERS = [{ teinte: "#ef5b4c", signe: "lune" }, { teinte: "#ffc857", signe: "feuille" }, { teinte: "#5b8fe6", signe: "cle" }] as const satisfies readonly { teinte: string; signe: Signe }[];
