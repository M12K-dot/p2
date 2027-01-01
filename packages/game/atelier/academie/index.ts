/** Les fichiers 3D de L'Académie des Sceaux. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { BOUGIES, CLARTE, VEILLEUSES, crypte, cuitCrypte } from "./crypte";
import { eleves } from "./eleves";
import { FLEAUX } from "./fleaux";
import { sceaux } from "./sceaux";

export const FICHES: Record<string, Fiche> = {
  crypte: () => { const j = crypte(); const r = Number(process.env.RAYONS ?? 240); ombres(j, 0.9, null, Math.min(128, r)); cuitCrypte(j, r); return { jeu: j, plus: { lampe: CLARTE, bougies: BOUGIES, veilleuses: VEILLEUSES } }; },
  eleves: () => { const j = eleves(); ombres(j, 0.3, null, 160); return { jeu: j }; },
  sceaux: () => { const j = sceaux(); ombres(j, 0.25, null, 96); return { jeu: j }; },
  ...Object.fromEntries(Object.entries(FLEAUX).map(([k, f]) => [`fleau-${k}`, (): ReturnType<Fiche> => { const { jeu, plus } = f(); ombres(jeu, 0.9, null, 160); return { jeu, plus }; }])),
};
