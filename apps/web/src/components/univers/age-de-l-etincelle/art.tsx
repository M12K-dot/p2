import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { FUMERON, TISON, artisanSvg, type Outil } from "@p2/game/src/age-de-l-etincelle/artisans";
import { M, uri } from "@p2/game/src/age-de-l-etincelle/mineral";
import { objet, type Objet as ObjetKey } from "@p2/game/src/age-de-l-etincelle/objets";
import { TEAMS } from "@p2/game/src/age-de-l-etincelle/types";
import { cn } from "@/lib/cn";
import { SPARK, STRATES, motSvg } from "./dessins";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg, className, style }: { svg: string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: svg }} />;
}
/** Une image qui remplit sa boîte, quitte à dépasser. */
export const cover = (svg: string, align = "xMidYMid") => svg.replace("<svg ", `<svg preserveAspectRatio="${align} slice" `);
export const Artisan = ({ look, tool, team, dos, className }: { look: Look; tool?: Outil; team?: number; dos?: boolean; className?: string }) => <Art svg={artisanSvg(look, { tool, dos, team: team === undefined ? undefined : TEAMS[team] })} className={className} />;
export const Tison = ({ className }: { className?: string }) => <Art svg={TISON} className={className} />;
export const Fumeron = ({ className }: { className?: string }) => <Art svg={FUMERON} className={className} />;
export const Objet = ({ k, className }: { k: ObjetKey; className?: string }) => <Art svg={objet(k)} className={className} />;
export const Spark = ({ on, className }: { on: boolean; className?: string }) => <Art svg={SPARK[on ? 1 : 0]} className={className} />;
/** Les trois étincelles d'un mode. */
export const Sparks = ({ n, label, className }: { n: number; label: string; className?: string }) => <span className="flex"><span className="sr-only">{label}</span>{[1, 2, 3].map((k) => <Spark key={k} on={n >= k} className={className ?? "w-7"} />)}</span>;

const INKS = { cuivre: [M.cuivre, M.soufre], soufre: [M.soufre, M.cuivre], craie: [M.craie, M.cuivre], fonte: [M.cendre, M.craie] } as const;
/** Titre en lettres de charpente. Un lecteur d'écran lit la phrase entière, une seule fois. */
export function Poutres({ children, ink = "cuivre", className }: { children: string; ink?: keyof typeof INKS; className?: string }) {
  const [fill, rivet] = INKS[ink];
  return <span className={cn("e-poutres", className)}><span className="sr-only">{children}</span>{children.split(" ").map((w, i) => <span key={i} aria-hidden dangerouslySetInnerHTML={{ __html: motSvg(w, fill, rivet) }} />)}</span>;
}
/** Une couche de la vallée, avec son joint irrégulier au-dessus. */
export function Strate({ k, joint = true, className, children }: { k: number; joint?: boolean; className?: string; children: React.ReactNode }) {
  const s = STRATES[k % STRATES.length]!, d = `M0 ${10 + (k % 2) * 4}C120 ${2 + (k % 3) * 3} 210 18 340 11 470 4 560 17 700 12 820 7 960 ${15 - (k % 3) * 4} 1200 ${8 + (k % 2) * 5}`;
  return (
    <section className={cn("e-strate", s.dark && "e-sombre text-[#f1f4ea]", className)} style={{ backgroundColor: s.fill, backgroundImage: `url("${uri(s.vein)}")` }}>
      {joint ? <div className="e-joint" aria-hidden><svg viewBox="0 0 1200 22" preserveAspectRatio="none"><path d={`${d}V24H0Z`} fill={s.fill} /><path d={d} fill="none" stroke={M.basalte} strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg></div> : null}
      {children}
    </section>
  );
}
export { TEAMS };
