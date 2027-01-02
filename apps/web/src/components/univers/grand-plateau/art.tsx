import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { GLYPHES } from "@p2/game/src/grand-plateau/pieces";
import { svg } from "@p2/game/src/grand-plateau/pierre";
import { CREUX, MEDAILLE, Socle, VUES, caillou, cric, decor, histoire, personnage } from "@p2/game/src/grand-plateau/vues";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) { return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />; }
export const Joueur = ({ look, col, className }: { look: Look; col?: number; className?: string }) => <Art svg={personnage(look, col)} className={className} />;
export const Pierre = ({ c, k = 0, className }: { c: number; k?: number; className?: string }) => <Art svg={caillou(c, k)} className={className} />;
export const Medaille = ({ on, className }: { on: boolean; className?: string }) => <Art svg={on ? MEDAILLE : CREUX} className={className} />;
export const Signe = ({ p, className }: { p: keyof typeof GLYPHES; className?: string }) => <Art svg={svg(100, 100, `<rect width="100" height="100" rx="18" fill="#4d5f5b"/>${GLYPHES[p].d}`)} className={className} />;
/** Cadrage d'une image qui remplit sa boîte. */
export const cover = (s: string) => s.replace(' preserveAspectRatio="none"', "").replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
export { Socle, VUES, cric, decor, histoire };
