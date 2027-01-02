import type { Look } from "@p2/pedagogy/client";
import { C, ombre, p, reflet, rond, svg, trait } from "./bois";

export type { Look } from "@p2/pedagogy/client";
/** Les pions : une boule sur un cône, tournés dans le même bois et peints un par un. */
const PEAU = ["#ffd3ac", "#e3a273", "#a9663b", "#6d3b21"], CHEVEUX = ["#1f0d3d", "#5b2a14", "#94401a", "#ffb52e", "#d8345f", "#00696f"];
const ROBES: [string, string][] = [[C.violet, C.citron], [C.rose, C.ivoire], [C.menthe, C.violet], [C.citron, C.rose], [C.ivoire, C.lagune]];
export const CAMPS = [C.lagune, C.mandarine] as const;
const CORPS = "M50 46C61 46 62 58 65 72 69 91 84 95 84 111 84 118 69 123 50 123S16 118 16 111C16 95 31 91 35 72 38 58 39 46 50 46Z";
const MOTIFS = [
  (c: string) => [0, 1, 2, 3].map((k) => p(`M${31 + k * 13} ${118 + (k === 1 || k === 2 ? 3 : 0)}L${41 + k * 7} ${72 + k * 3}l5 1L${38 + k * 13} ${119 + (k === 1 ? 2 : 0)}Z`, c)).join(""),
  (c: string) => [[42, 76], [57, 82], [38, 95], [52, 100], [68, 104], [30, 110], [45, 116], [61, 117]].map(([x, y]) => rond(x!, y!, 3.4, c)).join(""),
  (c: string) => [74, 87, 100].map((y, k) => trait(`M${39 - k * 6} ${y}L50 ${y + 9} ${61 + k * 6} ${y}`, 5, c, "butt")).join(""),
  (c: string) => p("M30 88C40 93 60 93 70 88L74 95C62 101 38 101 26 95Z", c) + rond(50, 74, 3, c) + rond(50, 107, 3.2, c) + rond(50, 116, 3, c),
  (c: string) => p("M50 72 57 82 50 92 43 82ZM36 92 44 102 34 112 26 104ZM64 92 74 104 66 112 56 102ZM50 100 57 110 50 121 43 110Z", c),
];
const TETE = [
  (c: string) => p("M26 27C25 10 37 2 50 2S75 10 74 27C68 17 58 14 50 14S32 17 26 27Z", c),
  (c: string) => p("M25 30C22 10 36 1 50 1S78 10 75 30C71 24 70 18 66 14 54 20 38 20 31 16 28 20 28 25 25 30Z", c) + rond(50, 1, 7, c),
  (c: string) => [[30, 16], [41, 8], [54, 6], [66, 12], [73, 23], [27, 27]].map(([x, y]) => rond(x!, y!, 9, c)).join("") + p("M28 24C34 12 66 12 72 24L64 14 40 12Z", c),
  (c: string) => p("M25 34C21 8 38 1 52 1S80 12 75 34L79 48 70 44 71 22C58 24 44 20 36 13 32 18 29 24 30 44L21 48Z", c),
  (c: string) => p("M26 26C28 8 40 3 50 3S72 8 74 26L62 14H38Z", c) + p("M46 6C44-8 60-10 62-2 56-2 54 0 54 8Z", c),
  (c: string) => p("M25 28C25 9 38 2 50 2S75 9 75 28C60 24 46 16 42 9 40 18 32 24 25 28Z", c) + rond(22, 34, 6.5, c) + rond(78, 34, 6.5, c),
  () => "",
  (c: string) => p("M24 24 26 2 38 10 50-3 62 10 74 2 76 24C62 15 38 15 24 24Z", c),
];
const YEUX = [
  rond(41, 30, 2.9, C.encre) + rond(59, 30, 2.9, C.encre), rond(41, 30, 2.6, C.encre, 4.2) + rond(59, 30, 2.6, C.encre, 4.2),
  trait("M36 30C39 26 43 26 45 30M55 30C57 26 61 26 64 30", 2.6), rond(41, 30, 5.5, "#fff") + rond(59, 30, 5.5, "#fff") + rond(42, 30.5, 2.6, C.encre) + rond(60, 30.5, 2.6, C.encre),
];
const MARQUES = ["", rond(33, 38, 4, C.rose, 3) + rond(67, 38, 4, C.rose, 3), [[34, 37], [38, 40], [62, 40], [66, 37]].map(([x, y]) => rond(x!, y!, 1.3, "#8a3d14")).join(""), p("M66 34 67.5 37 71 37.5 68.5 40 69 43.5 66 41.7 63 43.5 63.5 40 61 37.5 64.5 37Z", C.citron), trait("M30 36H37M63 36H70", 2.6, C.lagune)];
/** Le corps d'un pion, sans son cadre. `team` : couleur de son camp. */
export function pionBody(l: Look, team?: number): string {
  const [robe, motif] = team === undefined ? ROBES[l.outfit % ROBES.length]! : [CAMPS[team]!, team ? C.ivoire : C.citron], peau = PEAU[l.skin % 4]!, col = robe === C.citron ? C.rose : C.citron;
  return p("M16 111V119C16 127 31 131 50 131S84 127 84 119V111Z", ombre(robe)) + p(CORPS, robe) + MOTIFS[l.outfit % MOTIFS.length]!(motif) + p("M65 72C69 91 84 95 84 111 84 118 72 122 60 122.5 72 110 60 92 58 60 63 62 63 66 65 72Z", C.encre, 0.16) + rond(50, 53, 15, col, 5.5) + p("M35 53C38 58 62 58 65 53V56C62 62 38 62 35 56Z", ombre(col))
    + rond(50, 30, 24.5, peau) + p("M60 7.700C80 14 80 46 60 52.3 72 42 72 18 60 7.700Z", C.encre, 0.13) + TETE[l.hair % TETE.length]!(CHEVEUX[l.hairColor % 6]!) + YEUX[l.eyes % 4]! + MARQUES[l.mark % 5]! + trait("M46 41C48.5 43 51.5 43 54 41", 2.2) + reflet("M34 25C35 18 38 14 42 12", 2.6) + reflet("M37 82C35 92 27 97 24 104", 2.6);
}
export const pionSvg = (l: Look, team?: number) => svg(100, 142, `<g transform="translate(0 10)">${pionBody(l, team)}</g>`);

/** Dame Oblique : une reine tournée de travers, qui n'a jamais voulu se redresser. */
export const dameBody = p("M22 206V218C22 230 52 236 80 236S138 230 138 218V206Z", "#2f0f61") + p("M80 84C98 84 98 104 104 134 111 172 138 180 138 206 138 217 112 224 80 224S22 217 22 206C22 180 49 172 56 134 62 104 62 84 80 84Z", C.violet)
  + [0, 1, 2, 3, 4].map((k) => p(`M${30 + k * 21} ${221 - Math.abs(k - 2) * 3}L${64 + k * 9} ${112 + k * 4}l7 3L${43 + k * 21} ${222 - Math.abs(k - 1.5) * 3}Z`, C.citron)).join("") + p("M104 134C111 172 138 180 138 206 138 215 122 221 100 223 122 200 100 172 94 110Z", C.encre, 0.2)
  + p("M50 92C60 78 100 78 110 92L118 104C104 116 56 116 42 104Z", C.rose) + p("M42 104C56 116 104 116 118 104V109C104 122 56 122 42 109Z", C.cerise) + [50, 64, 80, 96, 110].map((x, i) => rond(x, 103 + (i === 2 ? 5 : i % 4 ? 3.5 : 0), 3.2, C.ivoire)).join("")
  + rond(80, 56, 33, "#a9663b") + p("M94 26C120 36 118 78 94 86 108 72 108 40 94 26Z", C.encre, 0.15) + p("M46 58C38 22 62 12 80 12S122 22 114 58C110 46 104 38 96 34 82 40 62 40 56 36 50 42 48 50 46 58Z", C.encre) + rond(44, 60, 9, C.encre) + rond(116, 60, 9, C.encre)
  + p("M52 26 46-6 64 10 78-14 90 9 112-10 108 24C92 34 68 34 52 26Z", C.citron) + p("M52 26C68 34 92 34 108 24L107 30C92 40 68 40 53 32Z", C.ambre) + rond(46, -7, 5, C.rose) + rond(78, -15, 5, C.lagune) + rond(112, -11, 5, C.rose) + rond(80, 22, 4, C.violet)
  + trait("M58 56C62 51 69 51 72 56M88 56C91 51 98 51 102 56", 3.2) + trait("M56 46 72 43M88 43 104 48", 2.8) + rond(60, 66, 5, C.rose, 3.5) + rond(100, 66, 5, C.rose, 3.5) + trait("M72 72C78 77 84 76 90 70", 3, C.cerise) + reflet("M56 48C58 40 61 37 66 34", 3) + reflet("M58 140C54 168 36 178 32 196", 3.5);
export const DAME = svg(190, 268, `<g transform="translate(6 32) rotate(9 80 200)">${dameBody}</g>`);
/** Nul : le seul dé du royaume. Aucune de ses faces ne porte de point. */
export const nulBody = p("M20 78 14 92H30L32 80ZM52 84 54 98H70L62 80Z", C.lagon) + p("M8 34 42 22 78 32 44 46Z", "#fff") + p("M8 34 44 46V86L10 72Z", C.ivoire) + p("M44 46 78 32V70L44 86Z", C.sable) + trait("M15 54C18 50 22 51 24 56M31 59C34 55 38 57 40 62", 2.6) + trait("M22 66C25 70 30 72 34 70", 2.6) + rond(16, 62, 2.8, C.rose, 2) + rond(40, 70, 2.8, C.rose, 2)
  + p("M22 31C24 12 34 6 50 4 72 0 82 10 86 22 78 16 70 16 62 28 52 34 34 36 22 31Z", C.rose) + p("M36 33C40 18 50 8 62 3 74 3 82 10 86 22 78 16 70 16 62 28 54 33 44 34 36 33Z", C.cerise) + rond(87, 25, 5.5, C.citron);
export const NUL = svg(98, 104, `<g transform="translate(2 3)">${nulBody}</g>`);
