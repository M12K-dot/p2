import type { AnswerShape, Room } from "@p2/pedagogy/client";
import { PAPER as P, at, cut, disc, flat, line, sheet, splat, svg } from "./paper";

/** Signes des cinq façons de répondre, dessinés dans 60 × 60 : les mêmes sur les boucliers, les boutons et les fiches. */
export const SHAPE_ICON: Record<AnswerShape, (c: string, c2: string) => string> = {
  ranger: (c, c2) => flat("M8 12H28V28H8ZM32 12H52V28H32ZM8 32H28V48H8ZM32 32H52V48H32Z", c) + flat("M13 17H23V23H13ZM37 37H47V43H37Z", c2) + flat("M42 15 47 20 42 25 37 20ZM18 35 23 40 18 45 13 40Z", c2),
  ordonner: (c, c2) => flat("M8 40H20V52H8ZM24 28H36V52H24ZM40 14H52V52H40Z", c) + flat("M8 24 26 8 22 6 36 4 33 17 30 13 13 29Z", c2),
  regler: (c, c2) => flat("M6 14H54V20H6ZM6 28H54V34H6ZM6 42H54V48H6Z", c) + flat("M16 9H26V25H16ZM36 23H46V39H36ZM22 37H32V53H22Z", c2),
  calculer: (c, c2) => flat("M12 5H48V55H12Z", c) + flat("M17 10H43V21H17ZM17 26H25V33H17ZM30 26H38V33H30ZM17 38H25V45H17ZM30 38H38V50H30Z", c2),
  construire: (c, c2) => flat("M6 34H26V52H6ZM30 34H54V52H30ZM16 14H42V32H16Z", c) + flat("M44 6 56 12 53 18 48 16 40 32 36 30 43 13 40 11Z", c2),
};
export const shapeSvg = (s: AnswerShape, c: string = P.blanc, c2: string = P.jaune) => svg(60, 60, SHAPE_ICON[s](c, c2));

/** Bouclier des Défenses : un pupitre retourné, qui porte le signe de sa forme. 120 × 150. */
export const SHIELD = { w: 124, h: 156 } as const;
const SHIELD_PAPERS = [P.rouge, P.jade, P.prune, P.brique, P.fonce] as const;
export const shieldBody = (i: number) => cut("M12 148 30 96H46L28 148ZM96 148 78 96H94L112 148Z", P.encre, 2) + cut("M6 14 60 4 116 14 112 96 60 132 10 96Z", SHIELD_PAPERS[i % 5]!, 4) + flat("M6 14 60 4 116 14 115 24 60 14 7 24Z", P.encre) + [[18, 36], [104, 36], [22, 88], [98, 88]].map(([x, y]) => flat(disc(x!, y!, 3.500, 3.500, x, 7), P.blanc)).join("");
export const shieldSvg = (i: number) => svg(SHIELD.w, SHIELD.h, shieldBody(i));
export const SHARD = svg(40, 44, cut("M18 2 36 16 30 40 10 38 4 16Z", P.jaune, 2) + flat("M18 2 20 20 4 16ZM20 20 30 40 10 38Z", P.ocre));

/** Barricade d'un camp : pupitres, chaises et livres empilés. Dix pièces, qui sautent une à une. 210 × 150. */
export const WALL = { w: 210, h: 150, n: 10 } as const;
const desk = (c: string, c2: string) => cut("M0 0H58V10H0Z", c, 2) + flat("M4 10H10L8 38H3ZM48 10H54L55 38H50Z", P.encre) + flat("M10 10H48V20H10Z", c2);
const chair = (c: string) => cut("M0 0H8V22H26V28H0Z", c, 2) + flat("M2 28H7V46H2ZM20 28H25V46H20Z", P.encre);
const books = (r: () => number) => Array.from({ length: 4 }, (_, i) => cut(sheet(Math.round(r() * 5), 28 - i * 9, 40, 8, i + 3, 0.8), [P.jaune, P.rouge, P.blanc, P.jade][i]!, 1.2)).join("");
export function wallPieces(side: 0 | 1): { x: number; y: number; body: string }[] {
  const c = side ? P.jade : P.rouge, d = side ? P.fonce : P.brique; let k = 0.3; const r = () => (k = (k * 7.13) % 1);
  return [
    { x: 4, y: 108, body: desk(c, d) }, { x: 70, y: 108, body: desk(P.kraft, P.ocre) }, { x: 138, y: 108, body: desk(c, d) },
    { x: 30, y: 74, body: desk(P.blanc, P.kraft) }, { x: 102, y: 74, body: desk(c, d) }, { x: 168, y: 68, body: books(r) },
    { x: 8, y: 58, body: chair(P.encre) }, { x: 60, y: 40, body: desk(P.kraft, P.ocre) }, { x: 132, y: 34, body: chair(c) },
    { x: 80, y: 4, body: books(r) },
  ];
}
export const wallSvg = (side: 0 | 1, n: number = WALL.n) => svg(WALL.w, WALL.h, wallPieces(side).slice(0, n).map((p) => at(p.x, p.y, p.body)).join(""));
export const flagSvg = (side: 0 | 1 | null) => svg(60, 84, cut("M8 4H14V82H8Z", P.encre, 1.5) + cut("M14 8 56 12 46 26 56 40 14 42Z", side === null ? P.blanc : side ? P.jade : P.rouge, 2.5));

/** Les neuf salles de l'annexe, 150 × 112, chacune meublée. */
const wall = (c: string, low: string) => flat("M0 0H150V112H0Z", c) + flat("M0 70H150V112H0Z", low) + flat("M0 100H150V112H0Z", P.encre, 0.35);
export const ROOM = { w: 150, h: 112 } as const;
export const ROOM_ART: Record<Room, string> = {
  cour: flat("M0 0H150V112H0Z", "#f3d98a") + flat("M0 78H150V112H0Z", P.jade) + cut("M116 6H121V84H116Z", P.encre, 1.5) + cut("M121 9 148 13 141 21 148 30 121 32Z", P.rouge, 1.5) + cut("M34 46H44V88H34Z", "#6b3e26", 1.5) + cut("M39 4 58 10 70 26 64 44 46 52 24 50 10 36 14 16Z", P.fonce, 3) + flat("M39 4 58 10 70 26 64 44 52 30Z", P.jade) + cut("M74 84H104V90H74ZM78 90H82V98H78ZM96 90H100V98H96Z", P.blanc, 1.5),
  atelier: wall("#c9622a", P.brique) + cut("M10 14H76V44H10Z", P.encre, 2) + flat("M16 18 24 18 22 40 18 40ZM30 18H34V34H40V40H26V34H30ZM46 18 54 26 50 30 42 22ZM60 18 72 18 72 24 66 24 66 40H60Z", P.jaune) + cut("M12 74H138V82H12ZM18 82H26V104H18ZM124 82H132V104H124Z", P.kraft, 2) + cut(disc(108, 46, 20, 20, 4, 14), P.blanc, 2) + flat(disc(108, 46, 7, 7, 2, 8), P.encre) + cut("M50 64H76L70 74H56Z", P.rouge, 1.5),
  cantine: wall("#f6e3b4", P.jaune) + cut("M8 78H66V84H8ZM16 84H20V104H16ZM54 84H58V104H54ZM84 78H142V84H84ZM92 84H96V104H92ZM130 84H134V104H130Z", P.encre, 1.5) + cut("M22 60H52V78H22ZM18 60H56V66H18Z", P.rouge, 2) + flat("M26 54C30 46 26 42 30 34M38 54C42 46 38 42 42 34", "none") + line("M28 54 32 46 28 40 32 32M42 54 46 46 42 40 46 32", P.blanc, 3) + cut(disc(100, 74, 11, 5, 2, 10), P.blanc, 1.5) + cut(disc(126, 74, 11, 5, 5, 10), P.blanc, 1.5) + cut("M84 12H140V36H84Z", P.prune, 2) + line("M90 20H122M90 28H112", P.blanc, 2.5),
  couloir: wall("#8fb8a6", P.fonce) + [0, 1, 2, 3].map((i) => cut(sheet(52 + i * 23, 28, 21, 74, i + 2, 0.8), i === 2 ? P.jaune : P.rouge, 1.5) + line(`M${57 + i * 23} 36H${68 + i * 23}M${57 + i * 23} 41H${68 + i * 23}`, P.encre, 2) + flat(disc(68 + i * 23, 66, 2, 2, i, 7), P.encre)).join("") + cut(disc(26, 28, 15, 15, 7, 14), P.blanc, 2) + line("M26 28V18M26 28 34 32", P.encre, 3) + cut("M12 66H42V102H12Z", P.prune, 1.5) + flat("M16 70H38V84H16Z", P.jaune),
  bibliotheque: wall("#6d4a78", P.prune) + [0, 1].map((k) => cut(sheet(8 + k * 78, 10, 56, 92, k + 4, 1), "#6b3e26", 2) + [0, 1, 2].map((r) => flat(sheet(12 + k * 78, 16 + r * 29, 48, 23, r + 9, 0.6), P.encre) + Array.from({ length: 7 }, (_, i) => flat(sheet(14 + k * 78 + i * 6.5, 20 + r * 29 + ((i * 5 + r + k) % 4), 5, 19 - ((i * 5 + r + k) % 4), i + r, 0.4), [P.rouge, P.jaune, P.jade, P.blanc, P.kraft][(i * 3 + r * 2 + k) % 5]!)).join("")).join("")).join("") + cut("M66 30H76L84 102H78L74 66 68 102H60Z", P.jaune, 1.5),
  infirmerie: wall("#fff8e8", "#a9d8c6") + cut("M14 72H104V86H14ZM18 86H24V102H18ZM94 86H100V102H94ZM10 54H16V88H10Z", P.encre, 2) + cut("M16 64 40 62 44 74H16Z", P.blanc, 1.5) + cut("M42 66 102 68V80H42Z", P.jade, 1.5) + cut("M112 24H142V60H112Z", P.jade, 2) + flat("M124 32H130V39H137V45H130V52H124V45H117V39H124Z", P.blanc) + line("M116 68V102M110 102H122", P.encre, 2.5) + cut("M40 14 62 14 62 36 40 36Z", P.kraft, 1.5) + flat("M51 32 43 24 46 19 51 23 56 19 59 24Z", P.rouge),
  labo: wall("#2d6f83", P.encre) + cut("M6 76H144V84H6Z", P.blanc, 2) + cut("M22 40H36V50L46 74H12L22 50Z", P.blanc, 2) + flat("M19 60H39L45 73H13Z", P.rouge) + cut("M66 34H78V74H66Z", P.blanc, 2) + flat("M68 50H76V73H68Z", P.jaune) + cut(disc(108, 56, 19, 19, 3, 14), P.blanc, 2) + flat("M91 58 125 58 120 68 108 74 96 68Z", P.jade) + cut("M102 24H114V40H102Z", P.blanc, 1) + flat(disc(30, 28, 4, 4, 1, 8), P.rouge) + flat(disc(38, 16, 6, 6, 2, 9), P.rouge) + flat(disc(108, 14, 5, 5, 3, 8), P.jade),
  archives: wall("#b08d58", "#7d5f35") + [0, 1, 2, 3].map((i) => cut(sheet(8 + i * 35, 22 + (i % 2) * 8, 31, 80 - (i % 2) * 8, i + 1, 0.8), i % 2 ? P.fonce : P.encre, 2) + [0, 1, 2].map((r) => flat(sheet(12 + i * 35, 30 + (i % 2) * 8 + r * 21, 23, 15, r + i, 0.5), i === 1 && r === 1 ? P.rouge : P.kraft) + flat(sheet(20 + i * 35, 36 + (i % 2) * 8 + r * 21, 7, 3, 2, 0.3), P.encre)).join("")).join("") + cut("M46 12 72 8 74 26 48 30Z", P.blanc, 1.5) + line("M52 17 68 15M52 22 64 20", P.encre, 1.8),
  toit: flat("M0 0H150V112H0Z", "#4a3057") + flat(disc(112, 26, 17, 17, 6, 15), P.jaune) + flat(disc(120, 22, 14, 14, 3, 13), "#4a3057") + flat("M18 18 20 23 25 24 20 26 18 31 16 26 11 24 16 23ZM62 10 63 13 66 14 63 15 62 18 61 15 58 14 61 13ZM84 40 85 43 88 44 85 45 84 48 83 45 80 44 83 43Z", P.blanc) + flat("M0 88H150V112H0Z", P.encre) + cut("M8 78H142V90H8Z", P.brique, 2) + cut("M26 48H62V72H26ZM30 72H34V80H30ZM54 72H58V80H54ZM24 42 44 34 64 42V48H24Z", P.kraft, 2) + line("M94 80V38M84 44H104M80 52H108M87 60H101", P.blanc, 3),
};
export const roomSvg = (r: Room) => svg(ROOM.w, ROOM.h, ROOM_ART[r]);
/** Traces, bruit, et signes de mission. */
export const FEET = svg(44, 30, flat("M4 18 8 8 14 6 18 12 14 20 8 22ZM8 24 13 23 13 28 8 28ZM24 10 28 2 34 0 38 6 34 14 28 15ZM28 17 33 16 33 21 28 21Z", P.blanc));
export const NOISE = svg(70, 60, cut("M35 2 42 16 58 8 52 24 68 28 54 36 60 52 44 44 36 58 28 44 10 52 18 36 2 30 18 24 12 8 28 16Z", P.rouge, 2.5) + flat("M31 18H39L37 33H33ZM32 37H38V43H32Z", P.blanc));
export const FOLDER = svg(64, 54, cut("M4 10H24L30 4H56V48H4Z", P.brique, 2.5) + cut("M10 8 50 4 54 40 14 44Z", P.blanc, 1) + cut("M4 16H60L56 50H6Z", P.rouge, 1.5) + flat("M22 26H44V32H22Z", P.jaune) + flat("M30 38H36V42H30Z", P.blanc));
export const CLUE = svg(46, 46, cut("M6 8 30 4 34 34 10 38Z", P.blanc, 2) + line("M12 14 26 12M13 20 27 18M14 26 22 25", P.encre, 2) + line("M34 34 43 43", P.encre, 5) + flat(disc(29, 29, 9, 9, 2, 12), P.jaune) + flat(disc(29, 29, 6, 6, 4, 10), P.blanc));
export const LOCK = svg(24, 28, cut("M3 12H21V26H3Z", P.jaune, 1.5) + line("M7 12V7L12 3 17 7V12", P.jaune, 3) + flat("M10.500 16H13.500V22H10.500Z", P.encre));
/** Balance des Deux Camps : pied, fléau, plateau. */
export const SCALE_FOOT = svg(150, 190, cut("M65 12H85L90 160H60Z", P.encre, 3) + cut("M30 160H120L134 184H16Z", P.brique, 3) + flat("M30 160H120L123 166H27Z", P.rouge) + cut(disc(75, 18, 16, 16, 4, 13), P.jaune, 2) + flat(disc(75, 18, 6, 6, 2, 9), P.encre));
export const SCALE_BEAM = svg(340, 40, cut("M8 14 170 8 332 14 332 24 170 32 8 24Z", P.encre, 3) + flat(disc(16, 19, 7, 7, 1, 9), P.jaune) + flat(disc(324, 19, 7, 7, 2, 9), P.jaune) + flat("M160 0H180L170 14Z", P.rouge));
export const scalePan = (side: 0 | 1) => svg(130, 104, line("M65 2 12 62M65 2 118 62", P.encre, 2.5) + cut("M4 60H126L108 86H22Z", side ? P.jade : P.rouge, 3) + flat("M4 60H126L122 66H8Z", side ? P.fonce : P.brique));
export const WEIGHT = svg(40, 42, cut("M12 8H28L36 38H4Z", P.encre, 2) + line("M14 8V4H26V8", P.encre, 3.5) + flat("M16 20H24V24H16Z", P.jaune));
/** Projectiles et petits effets. */
export const PELLET = svg(22, 22, cut(disc(10, 10, 8, 8, 3, 10), P.encre, 1.5) + flat(disc(7.5, 7, 2, 2, 1, 7), P.blanc));
export const splatSvg = (c: string, seed = 1) => svg(90, 90, flat(splat(45, 45, 24, seed), c));
export const RETICLE = svg(100, 100, flat("M50 2A48 48 0 1 0 50.010 2ZM50 11A39 39 0 1 1 49.990 11Z", P.blanc) + `<path fill-rule="evenodd" d="M50 2A48 48 0 1 0 50.010 2ZM50 11A39 39 0 1 1 49.990 11Z" fill="${P.rouge}"/>` + flat("M47 0H53V20H47ZM47 80H53V100H47ZM0 47H20V53H0ZM80 47H100V53H80Z", P.rouge));
/** La main de papier qui garde un point. */
export const GUARD_HAND = svg(110, 116, cut("M36 112 32 74 10 54 14 44 34 54 28 14 38 10 46 46 50 4 61 4 62 46 74 10 84 14 76 54 88 40 97 46 82 80 78 112Z", P.blanc, 4) + flat("M34 96 80 96 78 112 36 112Z", P.rouge) + flat("M42 62 56 56 70 62 56 74Z", P.encre) + flat(disc(56, 65, 4, 4, 1, 8), P.jaune));
export const TARGET_DISC = svg(420, 420, flat(disc(210, 210, 205, 205, 3, 34), P.rouge) + flat(disc(210, 210, 158, 158, 6, 28), P.blanc) + flat(disc(210, 210, 112, 112, 9, 24), P.rouge) + flat(disc(210, 210, 66, 66, 4, 18), P.blanc));
export const STAR = svg(44, 44, cut("M22 2 28 15 42 17 31 26 35 41 22 33 9 41 13 26 2 17 16 15Z", P.jaune, 2));
