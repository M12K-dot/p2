import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import type { Signe } from "@p2/game/src/domaine/decor";
import { pionSvg } from "@p2/game/src/domaine/gens";
import { C } from "@p2/game/src/domaine/iso";
import { gardien, phalene, pictogramme } from "@p2/game/src/domaine/vignettes";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg, className, style }: { svg: string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: svg }} />;
}
/** Une image qui remplit sa boîte, quitte à dépasser. */
export const cover = (svg: string, align = "xMidYMid") => svg.replace("<svg ", `<svg preserveAspectRatio="${align} slice" `);
export const Pion = ({ look, back, lamp, className }: { look: Look; back?: boolean; lamp?: boolean; className?: string }) => <Art svg={pionSvg(look, { back, lamp })} className={className} />;
export const Veilleur = ({ shut, className }: { shut?: boolean; className?: string }) => <Art svg={gardien(shut)} className={className} />;
export const Signal = ({ k, c, c2, className }: { k: Signe; c?: string; c2?: string; className?: string }) => <Art svg={pictogramme(k, c, c2)} className={className} />;
/** Les trois phalènes d'un mode. */
export const Phalenes = ({ n, label, pale, className }: { n: number; label: string; /** Sur fond de nuit. */ pale?: boolean; className?: string }) => <span className="flex"><span className="sr-only">{label}</span>{[1, 2, 3].map((k) => <Art key={k} svg={phalene(n >= k, pale)} className={className ?? "w-7"} />)}</span>;
/** Des marches entre deux heures de la nuit. */
export function Marches({ fill, flip }: { fill: string; flip?: boolean }) {
  let d = "M0 24"; const n = 9; for (let i = 0; i < n; i++) { const k = flip ? n - 1 - i : i, y = [18, 12, 15, 6, 10, 2, 8, 4, 13][k]!, x = (i * 1200) / n; d += `L${x} ${y}L${x + 1200 / n} ${y}`; }
  return <span aria-hidden className="d-marches"><svg viewBox="0 0 1200 24" preserveAspectRatio="none" className="block h-full w-full"><path d={`${d}L1200 24Z`} fill={fill} /></svg></span>;
}
/** L'anneau qui porte les clés. */
export const Anneau = ({ className }: { className?: string }) => <svg aria-hidden viewBox="0 0 120 60" className={className}><path d="M10 60C10 20 32 8 60 8S110 20 110 60" fill="none" stroke="#c98d1e" strokeWidth="11" /><path d="M10 57C10 18 32 5 60 5S110 18 110 57" fill="none" stroke="#ffc857" strokeWidth="7" /></svg>;
export { C };
