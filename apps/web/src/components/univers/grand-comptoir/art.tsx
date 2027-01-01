import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { E, dims, lettres } from "@p2/game/src/grand-comptoir/encre";
import { effigie, type Mine } from "@p2/game/src/grand-comptoir/gens";
import { JETON, cachet } from "@p2/game/src/grand-comptoir/objets";
import { emblemeComptoir, poincon } from "@p2/game/src/grand-comptoir/vignettes";
import { cn } from "@/lib/cn";

/** Une gravure posée dans la page. Muette : ce qu'elle dit est écrit à côté. */
export const Gravure = ({ svg: s, plein, className, style }: { svg: string; /** Remplit son cadre, quitte à en couper les bords. */ plein?: boolean; className?: string; style?: CSSProperties }) => <span aria-hidden className={cn("block [&>svg]:block [&>svg]:w-full", plein ? "overflow-hidden [&>svg]:h-full" : "[&>svg]:h-auto", className)} style={style} dangerouslySetInnerHTML={{ __html: plein ? s.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ') : s }} />;
export const Effigie = ({ look, moi, mine, eteint, className }: { look: Look; moi?: boolean; mine?: Mine; eteint?: boolean; className?: string }) => <Gravure svg={effigie(look, { bord: moi ? E.or : E.encre, mine, eteint })} className={className} />;
export const Embleme = ({ mode, className }: { mode: string; className?: string }) => <Gravure svg={emblemeComptoir(mode)} className={className} />;
export const Poincon = ({ mode, className }: { mode: string; className?: string }) => <Gravure svg={poincon(mode)} className={className} />;
export const Jeton = ({ className }: { className?: string }) => <Gravure svg={JETON} className={cn("inline-block", className)} />;
/** Réussite d'un mode : jusqu'à trois sceaux de cire. `texte` est lu à leur place. */
export const Sceaux = ({ n, texte, className }: { n: number; texte: string; className?: string }) => <span className="inline-flex items-center gap-0.5"><span className="sr-only">{texte}</span>{[1, 2, 3].map((k) => <span key={k} aria-hidden className={cn("block aspect-square rounded-full", n >= k ? "bg-[#c92a14] shadow-[inset_0_0_0_2px_#f2b327,0_0_0_1.500px_#22134f]" : "bg-transparent shadow-[inset_0_0_0_1.500px_currentColor] opacity-50", className ?? "w-4")} />)}</span>;
export const Cachet = ({ de, a, dur, className }: { de: number; a: number; dur: number | null; className?: string }) => <Gravure svg={cachet(de, a, dur)} className={className} />;

/** Un titre gravé : filet clair au cœur de la lettre, ombre taillée. Lu d'un seul tenant, coupé entre les mots. */
export function Titre({ children, clair, className }: { children: string; clair?: boolean; className?: string }) {
  return (
    <span className={cn("flex flex-wrap items-end gap-x-[0.34em] gap-y-[0.2em]", className)}>
      <span className="sr-only">{children}</span>
      {children.split(/\s+/).map((mot, i) => { const s = lettres(mot, 60, clair ? { c: E.clair, filet: E.encre, ombre: E.vermillon } : { c: E.encre, filet: E.clair, ombre: E.vermillon }), d = dims(s); return <span key={i} aria-hidden className="block max-w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" style={{ width: `${(d.w / 74).toFixed(3)}em`, aspectRatio: `${d.w} / ${d.h}` }} dangerouslySetInnerHTML={{ __html: s }} />; })}
    </span>
  );
}
