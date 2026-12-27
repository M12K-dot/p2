import { PAPER as P, at, cut, disc, flat, line, sheet, svg } from "./paper";

/**
 * Les quatre automates d'entraînement, un par semaine, bricolés avec le mobilier de l'école.
 * Chacun est fait de pièces séparées, pour qu'un point brisé tombe vraiment. Cadre commun de
 * 300 × 330 ; `SPOT` donne le centre des cinq points faibles, dans l'ordre œil, bras, bras, jambes, ressort.
 */
export const DUMMY = { w: 300, h: 330 } as const;
export const SPOT: readonly (readonly [number, number])[] = [[150, 58], [44, 158], [256, 158], [150, 286], [150, 170]];
type Dummy = { head: string; armL: string; armR: string; legs: string; body: string };
const lens = (x: number, y: number, r: number) => cut(disc(x, y, r, r, 3, 14), P.blanc, 2) + flat(disc(x, y, r * 0.62, r * 0.62, 5, 12), P.rouge) + flat(disc(x, y, r * 0.3, r * 0.3, 1, 9), P.encre) + flat(disc(x - r * 0.3, y - r * 0.35, r * 0.15, r * 0.15, 2, 7), P.blanc);
const rivets = (pts: [number, number][], c: string = P.jaune) => pts.map(([x, y]) => flat(disc(x, y, 3.2, 3.2, x, 7), c)).join("");
/** Trappe du ressort, la même sur tous : c'est ce que les agents apprennent à reconnaître. */
export const HATCH = cut(sheet(118, 136, 64, 68, 4), P.ocre, 2) + flat(sheet(124, 142, 52, 56, 7), P.jaune) + line("M150 142V198", P.encre, 3) + rivets([[129, 147], [171, 147], [129, 193], [171, 193]], P.encre) + flat("M143 164H157V178H143Z", P.encre);
export const SPRING = flat(sheet(118, 136, 64, 68, 4), P.nuit) + line("M126 188 134 152 142 188 150 152 158 188 166 152 174 188", P.rouge, 6) + line("M126 188 134 152 142 188 150 152 158 188 166 152 174 188", "#ff8a6b", 1.6) + flat(sheet(120, 188, 60, 9, 2), P.jaune) + flat(sheet(120, 143, 60, 8, 3), P.jaune);

export const DUMMIES: readonly Dummy[] = [
  { // la Mappemonde : globe, pupitre, règles pliantes
    head: cut("M140 88H160L164 112H136Z", P.encre) + cut("M108 98C82 74 88 28 120 12L126 20C104 34 100 70 116 88Z", P.encre, 2) + cut(disc(152, 56, 42, 42, 8, 19), P.jade, 3) + flat("M126 30 146 22 152 34 140 46 126 44ZM160 22 182 32 188 50 176 48 166 38ZM132 82 150 74 166 82 152 96 138 92ZM116 52 122 60 116 70Z", P.blanc) + lens(150, 58, 17),
    body: cut("M84 118H216L228 232H72Z", P.prune, 4) + flat("M84 118H216L218 132H82Z", P.encre) + cut("M66 106 234 102 238 120 62 122Z", P.rouge, 3) + flat("M66 114 236 111 238 120 62 122Z", P.brique) + flat(sheet(92, 214, 116, 6, 2), P.encre) + flat(sheet(90, 140, 18, 60, 3), P.encre) + flat(sheet(192, 140, 18, 60, 5), P.encre),
    armL: cut("M78 132 86 146 42 170 34 156Z", P.brique, 2.5) + line("M74 138 78 145M64 144 68 151M54 149 58 156", P.encre, 2) + cut("M30 152 46 160 38 216 24 212Z", P.blanc, 2.5) + line("M31 172 40 174M29 184 38 186M27 196 36 198", P.encre, 2) + flat(disc(39, 159, 6, 6, 2, 9), P.rouge) + cut("M22 210 40 214 44 232 32 224 26 238 16 228Z", P.encre, 2),
    armR: cut("M222 132 214 146 258 170 266 156Z", P.brique, 2.5) + line("M226 138 222 145M236 144 232 151M246 149 242 156", P.encre, 2) + cut("M270 152 254 160 262 216 276 212Z", P.blanc, 2.5) + line("M269 172 260 174M271 184 262 186M273 196 264 198", P.encre, 2) + flat(disc(261, 159, 6, 6, 4, 9), P.rouge) + cut("M278 210 260 214 256 232 268 224 274 238 284 228Z", P.encre, 2),
    legs: cut("M88 232H110L104 300H90ZM212 232H190L196 300H210Z", P.encre, 3) + cut("M96 252H204V264H96Z", P.rouge, 2) + cut(disc(96, 308, 13, 13, 2, 11), P.rouge, 2) + cut(disc(204, 308, 13, 13, 6, 11), P.rouge, 2) + flat(disc(96, 308, 4.500, 4.500, 2, 8), P.jaune) + flat(disc(204, 308, 4.500, 4.500, 2, 8), P.jaune) + lensRing(150, 286),
  },
  { // la Sonnerie : réveil à deux cloches, casier, balai et serpillière
    head: cut("M136 92H164V116H136Z", P.encre) + cut("M98 34C98 12 128 6 136 22L112 44Z", P.encre, 2.5) + cut("M202 34C202 12 172 6 164 22L188 44Z", P.encre, 2.5) + cut("M144 4H156V22H144Z", P.encre, 1.5) + cut(disc(150, 58, 42, 42, 4, 20), P.rouge, 3) + flat(disc(150, 58, 34, 34, 7, 18), P.blanc) + line("M150 27V34M150 82V89M119 58H126M174 58H181", P.encre, 4) + lens(150, 58, 15),
    body: cut(sheet(82, 108, 136, 126, 5, 2), P.jade, 4) + flat(sheet(82, 108, 136, 12, 7), P.fonce) + line("M96 128H116M96 136H116M184 128H204M184 136H204M96 212H116M96 220H116M184 212H204M184 220H204", P.encre, 4) + rivets([[90, 172], [210, 172]]),
    armL: cut("M82 138 76 152 40 162 36 148Z", P.encre, 2.5) + cut("M32 116 44 114 52 200 40 202Z", P.kraft, 2.5) + cut("M28 198 62 194 72 236 58 230 52 240 42 230 32 242 20 232Z", P.brique, 2.5) + flat("M30 200 62 196 63 204 29 208Z", P.blanc),
    armR: cut("M218 138 224 152 260 162 264 148Z", P.encre, 2.5) + cut("M268 116 256 114 248 200 260 202Z", P.kraft, 2.5) + cut("M238 196 272 198 282 240 270 232 262 244 252 232 240 242 230 228Z", P.blanc, 2.5) + flat("M238 198 271 200 270 208 236 205Z", P.rouge),
    legs: cut("M96 234H120L108 304H92ZM204 234H180L192 304H208Z", P.kraft, 3) + cut("M92 262H208V274H92Z", P.encre, 2) + cut("M82 302H116V314H82ZM184 302H218V314H184Z", P.rouge, 2.5) + lensRing(150, 286),
  },
  { // le Tableau noir : lampe de bureau, ardoise, équerres, chevalet
    head: cut("M144 74 160 80 156 116H140Z", P.encre) + cut("M118 14 190 34 196 84 104 58Z", P.rouge, 3) + flat("M118 14 134 18 122 63 104 58Z", P.brique) + cut("M126 4 152 10 148 24 120 16Z", P.encre, 1.5) + cut("M104 58 196 84 190 96 100 70Z", P.blanc, 2) + lens(154, 54, 17),
    body: cut(sheet(68, 108, 164, 128, 3, 2), P.brique, 4) + flat(sheet(78, 118, 144, 108, 6, 1.5), P.encre) + line("M88 134V146M94 134V146M100 134V146M106 134V146M85 146 110 134", P.blanc, 2.5) + line("M194 214H214M194 206H208", P.blanc, 2.5) + line("M196 130 206 144 216 130Z", P.jaune, 2.5) + flat(sheet(80, 230, 60, 7, 4), P.blanc),
    armL: cut("M74 134 74 150 40 156 36 142Z", P.encre, 2.5) + cut("M14 124 74 212 14 212Z", P.jade, 2.5) + flat("M28 166 48 196 28 196Z", P.jaune) + line("M14 140H21M14 154H21M14 168H21M14 182H21", P.blanc, 2),
    armR: cut("M226 134 226 150 260 156 264 142Z", P.encre, 2.5) + cut("M286 124 226 212 286 212Z", P.jade, 2.5) + flat("M272 166 252 196 272 196Z", P.jaune) + line("M286 140H279M286 154H279M286 168H279M286 182H279", P.blanc, 2),
    legs: cut("M108 234H126L92 314H76ZM192 234H174L208 314H224Z", P.brique, 3) + cut("M144 234H156V306H144Z", P.brique, 2) + cut("M98 268H202V278H98Z", P.encre, 2) + lensRing(150, 286),
  },
  { // la Fanfare : caisse claire et cymbale, accordéon, trompettes, pupitres
    head: cut("M138 88H162V114H138Z", P.encre) + cut("M108 34H192V88H108Z", P.rouge, 3) + flat("M108 34H192V44H108ZM108 78H192V88H108Z", P.blanc) + line("M108 48 126 76 144 46 162 76 180 46 192 70", P.jaune, 3) + cut("M96 26 150 12 204 26 150 38Z", P.encre, 2.5) + flat(disc(150, 20, 9, 5, 2, 9), P.jaune) + lens(150, 60, 17),
    body: cut("M82 108 112 114 188 114 218 108 218 234 188 228 112 228 82 234Z", P.encre, 4) + cut(sheet(82, 108, 28, 126, 3), P.jade, 2) + cut(sheet(190, 108, 28, 126, 5), P.jade, 2) + Array.from({ length: 6 }, (_, i) => flat(`M112 ${118 + i * 19} 188 ${118 + i * 19} 184 ${127 + i * 19} 116 ${127 + i * 19}Z`, i % 2 ? P.brique : P.prune)).join("") + rivets([[96, 124], [96, 142], [96, 160], [96, 178], [96, 196], [204, 124], [204, 142], [204, 160], [204, 178], [204, 196]], P.blanc),
    armL: cut("M84 136 80 152 42 160 40 146Z", P.encre, 2.5) + cut("M36 132 50 132 52 196 72 232 14 232 34 196Z", P.jade, 2.5) + flat("M22 220 64 220 72 232 14 232Z", P.fonce) + rivets([[43, 146], [43, 158], [43, 170]], P.encre),
    armR: cut("M216 136 220 152 258 160 260 146Z", P.encre, 2.5) + cut("M264 132 250 132 248 196 228 232 286 232 266 196Z", P.jade, 2.5) + flat("M278 220 236 220 228 232 286 232Z", P.fonce) + rivets([[257, 146], [257, 158], [257, 170]], P.encre),
    legs: line("M108 232 100 288M192 232 200 288", P.encre, 9) + cut("M100 282 124 314H112L98 298 84 314H72L94 282ZM200 282 176 314H188L202 298 216 314H228L206 282Z", P.encre, 2.5) + cut("M96 256H204V266H96Z", P.rouge, 2) + lensRing(150, 286),
  },
];
/** Le dynamo sous le ventre : point visé quand on tire aux jambes. */
function lensRing(x: number, y: number) { return cut(`M${x - 20} 264H${x + 20}L${x + 14} ${y + 22}H${x - 14}Z`, P.prune, 2) + flat(disc(x, y - 4, 10, 10, 2, 10), P.jaune) + flat(disc(x, y - 4, 4, 4, 2, 8), P.encre); }
export const DUMMY_NAMES = { fr: ["La Mappemonde", "La Sonnerie", "Le Tableau noir", "La Fanfare"], en: ["The Globe", "The Alarm", "The Blackboard", "The Brass Band"] } as const;
export const dummyPart = (kind: number, part: keyof Dummy | "hatch" | "spring") => svg(DUMMY.w, DUMMY.h, part === "hatch" ? HATCH : part === "spring" ? SPRING : DUMMIES[kind % 4]![part]);
export const dummySvg = (kind: number, o: { open?: boolean } = {}) => { const d = DUMMIES[kind % 4]!; return svg(DUMMY.w, DUMMY.h, d.legs + d.armL + d.armR + d.body + (o.open ? SPRING : HATCH) + d.head); };
export { at };
