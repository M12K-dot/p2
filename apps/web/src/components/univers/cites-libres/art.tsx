import type { CSSProperties } from "react";
import type { Look, cites as C } from "@p2/pedagogy/client";
import { figure, habitant } from "@p2/game/src/cites-libres/gens";
import { MOTIF, signe, type Nom } from "@p2/game/src/cites-libres/icones";
import { TEINTE, blason, feuille } from "@p2/game/src/cites-libres/iso";
import { VUES, archipel, cover, histoire, tampon } from "@p2/game/src/cites-libres/vues";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) { return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />; }
export const Joueur = ({ look, camp, metier, className }: { look: Look; camp?: number | undefined; metier?: number | null; className?: string }) => <Art svg={habitant(look, { haut: 168, ...(camp === undefined ? {} : { camp }), metier: metier ?? null })} className={className} />;
export const Figure = ({ n, className }: { n: number; className?: string }) => <Art svg={figure(n, 90)} className={className} />;
export const Signe = ({ n, c = "#4a3a86", className }: { n: Nom; c?: string; className?: string }) => <Art svg={feuille(24, 24, signe(n, 0, 0, 24, c))} className={cn("shrink-0", className ?? "w-7")} />;
export const Blason = ({ e, className }: { e: C.Enseigne; className?: string }) => <Art svg={feuille(35, 40, blason(e, 38, MOTIF[e.motif]!))} className={cn("shrink-0", className ?? "w-9")} />;
export const Etoile = ({ on, className }: { on: boolean; className?: string }) => <Signe n="etoile" c={on ? "#e39a1a" : "#cdbccb"} className={className ?? "w-7"} />;
export { TEINTE, VUES, archipel, cover, histoire, tampon };
