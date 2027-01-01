import type { CSSProperties } from "react";
import type { Look, royaume } from "@p2/pedagogy/client";
import { C, at, case8, damier, inner, obliques, p, planche, rond, sol, svg, trait } from "@p2/game/src/royaume-des-regles/bois";
import { ARTICLE, BRIQUE, CHARGE, COURONNE, DRAPEAU_C, ECU, ETOILE, FIGURE, GRAINE, JETON, LANTERNE, MAISON, MASQUE, MONDE, PANACHE, PARCHEMIN, PIECE, PIEGE, ROULEAU, SCEAU, battant, carte, drapeau, levier, porte, trait8 } from "@p2/game/src/royaume-des-regles/objets";
import { DAME, NUL, dameBody, nulBody, pionBody, pionSvg } from "@p2/game/src/royaume-des-regles/pions";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) { return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />; }
export const Pion = ({ look, team, className }: { look: Look; team?: number; className?: string }) => <Art svg={pionSvg(look, team)} className={className} />;
export const Etoile = ({ on, cerne, className }: { on: boolean; cerne?: boolean; className?: string }) => <Art svg={on ? (cerne ? ETOILE.cerne : ETOILE.on) : ETOILE.off} className={className} />;
export const Carte = ({ x, className }: { x: royaume.Carte; className?: string }) => <Art svg={carte(x)} className={className} />;
export const cover = (s: string) => s.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
export { ARTICLE, CHARGE, COURONNE, DAME, DRAPEAU_C, ECU, FIGURE, GRAINE, JETON, MAISON, MONDE, NUL, PANACHE, PIECE, PIEGE, ROULEAU, SCEAU, drapeau, trait8 };

const W = 240, H = 180, look = (hair: number, hairColor: number, skin: number, outfit: number, eyes = 0, mark = 0): Look => ({ hair, hairColor, skin, outfit, eyes, mark });
const awa = look(1, 0, 2, 0, 1, 1), ben = look(4, 2, 0, 1), cid = look(5, 4, 1, 3), dia = look(7, 3, 3, 4, 3);
const pose = (l: Look, x: number, y: number, s: number, o: { r?: number; sx?: number } = {}, team?: number) => at(x, y, pionBody(l, team), { s, ...o });
const objet = (s: string, x: number, y: number, k = 1, r = 0) => at(x, y, inner(s), { s: k, ...(r ? { r } : {}) });
const vue = (fond: string, corps: string) => svg(W, H, fond + corps);
/** Une vignette par jeu : sur sa case du chemin, puis en tête de sa règle. */
export const VIEW: Record<string, string> = {
  "le-jeu-inconnu": vue(obliques(W, H, C.violet, "#5a2aa3"), [0, 1, 2, 3].map((k) => objet(k < 2 ? LANTERNE.on : LANTERNE.off, 32 + k * 45, -2, 0.62)).join("") + p("M50 66H190V178H50Z", C.cerise) + p("M50 60H190V170H50Z", C.rose) + damier(60, 68, 4, 3, 30, C.ivoire, C.sable) + objet(PIECE[0]!, 62, 68, 0.34) + objet(PIECE[1]!, 122, 99, 0.34) + objet(PIECE[2]!, 153, 128, 0.34)),
  "la-regle-cachee": vue(obliques(W, H, C.menthe, "#93ecd9"), p("M0 148H240V180H0Z", C.lagune) + objet(porte(true), 56, -14, 0.8) + objet(carte({ c: 0, f: 1, n: 2 }), 6, 60, 0.72, -9) + objet(carte({ c: 2, f: 0, n: 3 }), 176, 52, 0.72, 10)),
  "le-contrat": vue(obliques(W, H, C.lagune, "#17b3b0"), sol(W, 128, H, C.ivoire, C.lagon, 8, 3) + objet(PARCHEMIN, 54, 12, 0.6) + trait("M84 44H156M84 58H140M84 72H150", 5, C.lilas) + objet(SCEAU, 140, 70, 0.48) + pose(awa, 2, 72, 0.76, {}, 0) + pose(ben, 164, 72, 0.76, {}, 1)),
  "le-pari-intellectuel": vue(obliques(W, H, C.mandarine, "#ff8b47"), p("M0 140H240V180H0Z", C.brique) + [0, 1, 2, 3].map((k) => objet(JETON[k % 5]!, 18, 108 - k * 15, 1.02)).join("") + [0, 1].map((k) => objet(JETON[(k + 3) % 5]!, 146, 112 - k * 15, 1.02)).join("") + pose(cid, 68, 34, 0.98) + objet(COURONNE, 30, 16, 0.7, -8)),
  "le-createur-de-jeu": vue(obliques(W, H, C.lilas, "#c7aef5"), p("M0 152H240V180H0Z", C.violet) + objet(BRIQUE[1]!, 32, 120, 0.9) + objet(BRIQUE[2]!, 120, 120, 0.9) + objet(BRIQUE[0]!, 74, 84, 0.9) + pose(dia, 86, -1, 0.68) + objet(PIEGE[2]!, 178, 58, 0.62) + objet(PIEGE[1]!, 12, 48, 0.62)),
  "le-jeu-inverse": vue(obliques(W, H, C.ciel, "#ffb3d1"), damier(0, 0, 12, 1, 20, C.violet, C.citron) + p("M0 20H240V26H0Z", C.encre) + `<g transform="rotate(180 120 90)">${pose(ben, 20, 62, 0.72)}${pose(awa, 84, 62, 0.72)}${pose(cid, 148, 62, 0.72)}</g>` + trait("M210 40V172M228 40V172M210 60H228M210 84H228M210 108H228M210 132H228M210 156H228", 5, C.cerise) + p("M0 172H200V180H0Z", C.cerise)),
  "la-partie-a-handicap": vue(obliques(W, H, C.mandarine, "#ff8b47"), [0, 1, 2, 3, 4].map((k) => planche(case8(2 + k * 48, 124, 44, 30, 6), k === 4 ? C.citron : k % 2 ? C.rose : C.ivoire, 9)).join("") + pose(ben, 82, 20, 0.92) + objet(CHARGE.plomb!, 20, 74, 0.86) + objet(PANACHE, 146, 4, 0.8, 10) + objet(COURONNE, 194, 98, 0.44)),
  "le-jeu-des-alliances": vue(p("M0 0H240V180H0Z", C.encre) + rond(196, 30, 2, C.ivoire) + rond(30, 24, 2, C.ivoire) + rond(150, 14, 1.6, C.ivoire), sol(W, 126, H, C.violet, "#6a35bd", 8, 3) + [0, 1, 2].map((k) => objet(LANTERNE.on, 20 + k * 76, [34, 6, 24][k]!, 0.62) + objet(MAISON[k]!, 27 + k * 76, [92, 66, 84][k]!, 0.34)).join("") + [awa, ben, cid, dia].map((l, k) => pose(l, 10 + k * 56, 100, 0.52) + at(10 + k * 56 + 6, 100 + 8, inner(MASQUE), { s: 0.4 })).join("")),
  "le-marche-des-regles": vue(obliques(W, H, "#ffcf8f", "#ffdaa8"), p("M16 40H24V180H16ZM216 40H224V180H216Z", C.brique) + [0, 1, 2, 3, 4, 5, 6].map((k) => p(`M${8 + k * 32} 8h32v26a16 16 0 0 1-32 0Z`, k % 2 ? C.ivoire : C.cerise)).join("") + planche("M10 142H230V160H10Z", C.brique, 9) + objet(ROULEAU.cagnotte!, 26, 72, 0.86) + objet(ROULEAU.dernier!, 88, 72, 0.86) + objet(ROULEAU.elan!, 150, 72, 0.86) + objet(ECU, 178, 134, 0.42)),
  "la-double-verite": vue(obliques(W, H, C.violet, "#5a2aa3"), sol(W, 140, H, C.ivoire, C.violet, 8, 3) + objet(battant(0), 24, 8, 0.68) + objet(battant(1), 116, 8, 0.68) + pose(cid, 94, 98, 0.54)),
  "le-jeu-a-information-incomplete": vue(obliques(W, H, C.ciel, "#ffb3d1"), at(-6, 14, dameBody, { s: 0.72 }) + [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => { const on = r === 1; return planche(case8(116 + c * 40, 22 + r * 48, 36, 36, 5), on ? C.ivoire : C.lagune, 7) + (on ? trait(["M130 80 136 76V96", "M168 82C170 74 180 76 178 84L168 96H180", "M208 78H220L212 86C222 88 220 98 208 96"][c]!, 4, C.violet) : trait(`M${129 + c * 40} ${36 + r * 48}c0-8 11-8 11 0c0 5-5.500 4-5.500 9`, 3.6, C.menthe) + rond(134.5 + c * 40, 50 + r * 48, 2.200, C.menthe)); })).join("")),
  "le-defi-du-maitre-du-jeu": vue(obliques(W, H, C.lilas, "#c7aef5"), planche(case8(10, 74, 220, 88, 10), C.violet, 9) + [0, 1, 2, 3].map((k) => objet(levier([0, 2, 1, 0][k]!, [C.citron, C.mandarine, C.lagune, C.rose][k]!), 16 + k * 52, 66, 0.72)).join("") + pose(awa, 88, 8, 0.6) + objet(COURONNE, 102, -11, 0.4)),
  "la-realite-inversee": vue(p("M0 0H240V180H0Z", "#0f2f63") + obliques(W, H, "#123a78", "#173f80") + [[24, 30], [210, 24], [38, 140], [216, 130], [120, 10]].map(([x, y]) => rond(x!, y!, 2.2, C.ivoire)).join(""), rond(120, 86, 84, "#1d5a94") + objet(MONDE[0]!, 54, 14, 1.12) + planche(case8(8, 58, 44, 34, 6), C.ivoire, 6) + trait("M18 75 26 83 42 66", 6, C.lagune) + planche(case8(188, 92, 44, 34, 6), C.ivoire, 6) + trait("M200 100 220 118M220 100 200 118", 6, C.cerise)),
  "le-jeu-sans-hasard": vue(obliques(W, H, C.mandarine, "#ff8b47"), planche(case8(6, 36, 228, 112, 14), C.brique, 12) + [0, 1].flatMap((r) => [0, 1, 2, 3, 4].map((c) => { const x = 36 + c * 42, y = 66 + r * 52, n = [4, 3, 0, 5, 2, 3, 0, 4, 2, 5][r * 5 + c]!; return rond(x, y, 18.5, "#7d2a06") + Array.from({ length: n }, (_, k) => objet(GRAINE, x - 11 + ((k * 7) % 13) - 4, y - 12 + ((k * 5) % 13) - 3, 0.62)).join(""); })).join("")),
  "le-grand-tournoi-des-jeux": vue(obliques(W, H, C.rose, "#ff70a1"), [0, 1, 2, 3, 4].map((k) => objet(drapeau(DRAPEAU_C[k]!, "gagne"), 6 + k * 47, 2, 0.56)).join("") + planche("M86 116H154V180H86Z", C.citron, 0) + planche("M18 136H86V180H18Z", C.menthe, 0) + planche("M154 146H222V180H154Z", C.mandarine, 0) + pose(awa, 84, 32, 0.72) + objet(COURONNE, 98, -4, 0.54) + pose(ben, 18, 50, 0.66) + pose(dia, 156, 60, 0.66)),
};
/** L'arrivée : le royaume au loin, la reine, le dé sans points, puis ton pion sur la première case. */
export function introArt(i: number, l: Look): string {
  const w = 400, h = 300;
  if (i === 0) { const tour = (x: number, y: number, k: number, c: string, t: string) => planche(`M${x} ${y}h${34 * k}V240H${x}Z`, c, 0) + planche(`M${x - 6 * k} ${y - 4}h${46 * k}l${-23 * k} ${-44 * k}Z`, t, 6) + p(`M${x + 11 * k} ${y + 22 * k}h${12 * k}v${22 * k}h${-12 * k}Z`, C.encre);
    return svg(w, h, obliques(w, h, C.ciel, "#ffb3d1", 8) + rond(318, 62, 34, C.citron) + p("M0 176C60 140 110 166 168 148S300 150 400 166V240H0Z", C.menthe) + tour(118, 120, 1, C.ivoire, C.violet) + tour(214, 104, 1.2, C.ivoire, C.cerise) + tour(166, 84, 1.3, C.rose, C.violet) + sol(w, 196, h, C.ivoire, C.violet, 8, 6) + at(300, 186, nulBody, { s: 0.72 })); }
  if (i === 1) return svg(w, h, obliques(w, h, C.lilas, "#c7aef5", 8) + sol(w, 214, h, C.citron, C.cerise, 8, 5) + `<g transform="rotate(12 200 240) translate(108 40) scale(1.06)">${dameBody}</g>`);
  if (i === 2) return svg(w, h, obliques(w, h, C.lagune, "#17b3b0", 8) + sol(w, 196, h, C.ivoire, C.violet, 8, 5) + at(104, 62, nulBody, { s: 1.9 }));
  return svg(w, h, obliques(w, h, C.mandarine, "#ff8b47", 8) + sol(w, 188, h, C.ivoire, C.rose, 8, 5) + at(134, 42, pionBody(l), { s: 1.72 }));
}
/** Le fond d'une fin de partie : damier doré et bandes de la reine, ou salle vide. */
export const FIN = { gagne: svg(400, 300, obliques(400, 300, C.citron, "#ffe978", 8) + sol(400, 224, 300, C.ivoire, C.mandarine, 8, 5)), perdu: svg(400, 300, obliques(400, 300, C.lilas, "#c7aef5", 8) + sol(400, 224, 300, C.ivoire, C.violet, 8, 5)) };
