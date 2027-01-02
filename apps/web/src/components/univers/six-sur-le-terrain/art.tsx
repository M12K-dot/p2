import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { emblemeSix, ecusson } from "@p2/game/src/six-sur-le-terrain/affiches";
import { E } from "@p2/game/src/six-sur-le-terrain/encre";
import { portrait, type Camp, type Mine } from "@p2/game/src/six-sur-le-terrain/gens";
import { BALLON } from "@p2/game/src/six-sur-le-terrain/objets";
import { cn } from "@/lib/cn";

/** Une image posée dans la page. Muette : ce qu'elle dit est écrit à côté. */
export const Image = ({ svg, plein, className, style }: { svg: string; /** Remplit son cadre, quitte à en couper les bords. */ plein?: boolean; className?: string; style?: CSSProperties }) => <span aria-hidden className={cn("block [&>svg]:block [&>svg]:w-full", plein ? "overflow-hidden [&>svg]:h-full" : "[&>svg]:h-auto", className)} style={style} dangerouslySetInnerHTML={{ __html: plein ? svg.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ') : svg }} />;
export const Portrait = ({ look, moi, camp, mine, className }: { look: Look; moi?: boolean; camp?: Camp; mine?: Mine; className?: string }) => <Image svg={portrait(look, { camp, mine, bord: moi ? E.jaune : E.encre })} className={className} />;
export const Embleme = ({ mode, className }: { mode: string; className?: string }) => <Image svg={emblemeSix(mode)} className={className} />;
export const Ecusson = ({ mode, className }: { mode: string; className?: string }) => <Image svg={ecusson(mode)} className={className} />;
export const Balle = ({ className }: { className?: string }) => <Image svg={BALLON} className={className} />;
/** Réussite d'un mode : jusqu'à trois ballons. `texte` est lu à leur place. */
export const Ballons = ({ n, texte, className }: { n: number; texte: string; className?: string }) => <span className="inline-flex items-center gap-1"><span className="sr-only">{texte}</span>{[1, 2, 3].map((k) => <span key={k} aria-hidden className={cn("block aspect-square rounded-full border-2", n >= k ? "border-[var(--encre)] bg-[var(--jaune)]" : "border-current opacity-35", className ?? "w-4")} />)}</span>;
