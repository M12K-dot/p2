import { useId, type CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { EMBLEME_DU_MODE, embleme } from "@p2/game/src/ecole-des-jeux/emblemes";
import { G, cercle, etoile, filigrane, frise, plein, pose, rayons, rosace, sceau, svg } from "@p2/game/src/ecole-des-jeux/gravure";
import { medaillon, regard, type Humeur } from "@p2/game/src/ecole-des-jeux/portraits";
import { cn } from "@/lib/cn";

/** Gravures de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />;
}
/** Le même identifiant au serveur et dans le navigateur, pour que les hachures du dessin se retrouvent. */
const useNom = () => useId().replace(/[^a-zA-Z0-9]/g, "e");
/** Un élève, en médaillon. `camp` : 0 baobab, 1 hibiscus. */
export const Visage = ({ look, camp, className }: { look: Look; camp?: number; className?: string }) => { const id = useNom(); return <Art svg={medaillon(look, camp === undefined ? { id } : { id, camp: camp ? G.prune : G.vert, bord: camp ? G.prune : G.vert })} className={className} />; };
export const Yeux = ({ look, humeur, className }: { look: Look; humeur?: Humeur; className?: string }) => { const id = useNom(); return <Art svg={regard(look, humeur, id)} className={className} />; };
export const Sceau = ({ className, sombre }: { className?: string; sombre?: boolean }) => <Art svg={svg(100, 100, sombre ? sceau(G.or, G.nuit2, G.prune) : sceau(G.craie, G.prune, G.or))} className={className} />;
export const Etoile = ({ on, sombre, className }: { on: boolean; sombre?: boolean; className?: string }) => <Art svg={svg(24, 24, plein(etoile(12, 12.6, 11), on ? (sombre ? G.or : G.laiton) : sombre ? "#2f5a50" : G.ombre))} className={className} />;
export const Insigne = ({ code, className }: { code: string; className?: string }) => <Art svg={svg(64, 64, rosace(32, 32, 31, G.laiton, { p: 14, k: 5, a: 0.16, w: 0.8 }) + cercle(32, 32, 24, G.laiton, 1.2) + pose(14, 14, embleme(code, G.encre, G.craie, G.prune), { s: 0.75 }))} className={className} />;

/** La teinte de chaque famille de salles. */
export const FAMILLES = { bluff: ["le-bluff", "la-main-secrete", "le-jeu-des-mensonges", "le-jeu-a-information-cachee"], calcul: ["la-table-des-engagements", "la-roue-des-contraintes", "les-encheres", "le-match-a-handicap"], pouvoir: ["le-conseil-des-eleves", "la-revolution", "la-bataille-des-alliances", "le-defi-du-conseil", "la-reine-du-jeu"], risque: ["le-systeme-des-dettes", "double-ou-rien"] } as const;
export type Famille = keyof typeof FAMILLES;
const TEINTE: Record<Famille, [string, string, string]> = { bluff: [G.lie, "#a33b62", G.or], calcul: [G.nuit2, "#3f8a75", G.or], pouvoir: ["#4a3507", "#b98a26", G.craie], risque: ["#13302f", "#5c1130", G.rose] };
export const familleDe = (mode: string) => (Object.keys(FAMILLES) as Famille[]).find((f) => (FAMILLES[f] as readonly string[]).includes(mode)) ?? "calcul";
/** Vignette d'une salle : son emblème au cœur d'une rosace, jamais deux fois la même. */
export function vignette(mode: string, w = 100, h = 150): string {
  const [fond, ligne, clair] = TEINTE[familleDe(mode)], k = Object.keys(EMBLEME_DU_MODE).indexOf(mode), cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.47;
  return svg(w, h, plein(`M0 0H${w}V${h}H0Z`, fond) + rayons(cx, cy, r * 0.9, Math.max(w, h), ligne, { n: 60 + k * 6, w: 0.7, o: 0.5 }) + rosace(cx, cy, r, ligne, { p: 7 + k, k: 7, a: 0.16 + (k % 4) * 0.05, w: 0.8 }) + cercle(cx, cy, r * 0.62, clair, 1.1) + pose(cx - r * 0.42, cy - r * 0.42, embleme(EMBLEME_DU_MODE[mode] ?? "ordre", G.craie, fond, G.or), { s: (r * 0.84) / 48 })).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
}
/** Le grand en-tête gravé : la porte du lycée, une rosace et ses frises. */
export function fronton(w = 1200, h = 420): string {
  return svg(w, h, plein(`M0 0H${w}V${h}H0Z`, G.nuit) + filigrane(w, h, "#1b4c43", 0.55, 13) + rosace(w * 0.79, h * 0.5, h * 0.62, "#2c6a5d", { p: 26, k: 11, a: 0.2, w: 1 }) + rosace(w * 0.79, h * 0.5, h * 0.4, G.laiton, { p: 14, k: 8, a: 0.26, w: 1 }) + pose(w * 0.79 - 78, h * 0.5 - 78, sceau(G.or, G.nuit, G.prune), { s: 1.56 }) + frise(0, h - 24, w, 18, G.laiton, { f: 44, w: 1 })).replace("<svg ", '<svg preserveAspectRatio="xMaxYMid slice" ');
}
