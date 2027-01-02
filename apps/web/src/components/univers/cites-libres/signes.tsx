import type { cites as C } from "@p2/pedagogy/client";
import { MOTIF, signe, type Nom } from "@p2/game/src/cites-libres/icones";
import { TEINTE, blason, feuille } from "@p2/game/src/cites-libres/iso";
import { cn } from "@/lib/cn";
import { Art } from "./dessin";

/** Les petits signes de l'univers : légers, pour les pages qui ne montrent pas de scène. */
export const Signe = ({ n, c = "#4a3a86", className }: { n: Nom; c?: string; className?: string }) => <Art svg={feuille(24, 24, signe(n, 0, 0, 24, c))} className={cn("shrink-0", className ?? "w-7")} />;
export const Blason = ({ e, className }: { e: C.Enseigne; className?: string }) => <Art svg={feuille(35, 40, blason(e, 38, MOTIF[e.motif]!))} className={cn("shrink-0", className ?? "w-9")} />;
export { TEINTE };
