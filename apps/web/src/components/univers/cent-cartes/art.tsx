import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { portrait, type Mine } from "@p2/game/src/cent-cartes/gens";
import { bande, dims, motPerle, svg, type Bande as Motif } from "@p2/game/src/cent-cartes/perles";
import { emblemeCartes, medaillon } from "@p2/game/src/cent-cartes/vignettes";
import { cn } from "@/lib/cn";

/** Un perlage posé dans la page. Muet : ce qu'il dit est écrit à côté. */
export const Perlage = ({ svg: s, plein, className, style }: { svg: string; /** Remplit son cadre, quitte à en couper les bords. */ plein?: boolean; className?: string; style?: CSSProperties }) => <span aria-hidden className={cn("block [&>svg]:block [&>svg]:w-full", plein ? "overflow-hidden [&>svg]:h-full" : "[&>svg]:h-auto", className)} style={style} dangerouslySetInnerHTML={{ __html: plein ? s.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ') : s }} />;
export const Portrait = ({ look, moi, mine, eteint, className }: { look: Look; moi?: boolean; mine?: Mine; eteint?: boolean; className?: string }) => <Perlage svg={portrait(look, { bord: moi ? "j" : "k", mine, eteint })} className={className} />;
export const Embleme = ({ mode, className }: { mode: string; className?: string }) => <Perlage svg={emblemeCartes(mode)} className={className} />;
export const Medaillon = ({ mode, className }: { mode: string; className?: string }) => <Perlage svg={medaillon(mode)} className={className} />;
/** Une bande tissée, d'un bord à l'autre. */
export const Bande = ({ motif, envers, className }: { motif: Motif; envers?: boolean; className?: string }) => <Perlage svg={svg(1680, 30, bande(motif, 1680, 5, { envers }))} plein className={cn("h-[30px] max-sm:h-5", className)} />;
/** Réussite d'un mode : jusqu'à trois perles enfilées. `texte` est lu à leur place. */
export const Etoiles = ({ n, texte, className }: { n: number; texte: string; className?: string }) => <span className="inline-flex items-center gap-1"><span className="sr-only">{texte}</span>{[1, 2, 3].map((k) => <span key={k} aria-hidden className={cn("block aspect-square rounded-full", n >= k ? "bg-[#ffc22e] shadow-[inset_2px_-2px_0_#c77f0c,0_0_0_2px_#1c1420]" : "shadow-[inset_0_0_0_2px_currentColor] opacity-45", className ?? "w-3.5")} />)}</span>;

/** Un titre en lettres de perles. Lu d'un seul tenant, coupé entre les mots. */
export function Titre({ children, clair, className }: { children: string; clair?: boolean; className?: string }) {
  return (
    <span className={cn("flex flex-wrap items-end gap-x-[0.42em] gap-y-[0.16em]", className)}>
      <span className="sr-only">{children}</span>
      {children.split(/\s+/).map((mot, i) => { const s = motPerle(mot, clair ? (i % 2 ? "j" : "w") : i % 2 ? "r" : ["b", "b", "n", "b"]).svg(6), d = dims(s); return <span key={i} aria-hidden className="block max-w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" style={{ width: `${(d.w / d.h).toFixed(3)}em`, aspectRatio: `${d.w} / ${d.h}` }} dangerouslySetInnerHTML={{ __html: s }} />; })}
    </span>
  );
}
