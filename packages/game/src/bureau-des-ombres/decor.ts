import { INK as I, at, cutline, dot, p, slats, svg } from "./encre";

/** Six lieux de Port-Brume, en vignettes : une masse, une fenêtre allumée. Cadre 80 × 64. */
export const PLACE_ART: readonly string[] = [
  p("M4 64V34L16 26H64L76 34V64Z") + p("M30 26V8H50V26L40 2Z") + dot(40, 15, 6, I.lampe) + cutline("M40 15V11M40 15 43 17", 1.6, I.noir) + p("M12 40H24V64H12ZM30 40H50V64H30ZM56 40H68V64H56Z", I.lampe) + p("M36 48H44V64H36Z") + cutline("M12 48H24M18 40V64M56 48H68M62 40V64", 1.6, I.noir),
  p("M2 50H78L70 64H10Z") + p("M36 50V10L64 42H36Z", I.pale) + p("M32 50V18L14 42H32Z", I.brouillard) + cutline("M34 50V4", 2.6, I.noir) + cutline("M14 56H60", 1.6, I.brouillard) + p("M34 4 46 7 34 11Z", I.rouge),
  p("M6 28 14 10H66L74 28 70 34H10Z") + p("M14 10H22L18 34H10L6 28ZM32 10H40V34H28ZM50 10H58L62 34H52Z", I.pale) + p("M10 34H14V64H10ZM66 34H70V64H66ZM6 48H74V56H6Z") + dot(24, 44, 4.500, I.rouge) + dot(33, 44, 4.500, I.lampe) + dot(42, 44, 4.500, I.rouge) + dot(53, 43, 5.500, I.brouillard) + dot(40, 24, 3.500, I.lampe),
  p("M4 64V26L40 4 76 26V64Z") + p("M14 60V32H66V60Z", I.lampe) + p("M14 30H34C32 44 24 52 14 56ZM66 30H46C48 44 56 52 66 56Z", I.sang) + cutline("M20 32C20 42 17 48 15 50M27 32C26 42 22 48 17 53M60 32C60 42 63 48 65 50M53 32C54 42 58 48 63 53", 1.4, I.noir) + p("M36 60C34 50 36 46 40 46S46 50 44 60Z"),
  p("M30 64 34 22H48L52 64Z") + p("M30 22H52V18H30ZM34 18V8H48V18ZM34 8 41 0 48 8Z") + p("M36 9H46V17H36Z", I.lampe) + p("M46 9 80 0V24L46 17Z", I.lampe, 0.75) + p("M36 9 2 4V22L36 17Z", I.lampe, 0.4) + cutline("M33 34 50 38M32 46 51 50", 4, I.brouillard, "butt") + p("M10 64C20 54 62 54 74 64Z"),
  p("M4 64V24H76V64ZM0 24 40 4 80 24Z") + p("M10 30H18V60H10ZM24 30H32V60H24ZM48 30H56V60H48ZM62 30H70V60H62Z", I.pale) + p("M36 40H44V64H36Z", I.lampe) + dot(40, 16, 4, I.lampe),
];
export const placeSvg = (i: number) => svg(80, 64, PLACE_ART[i]!);
/** Six objets que le témoin a pu voir. Cadre 60 × 60. */
export const THING_ART: readonly string[] = [
  dot(18, 20, 14, I.noir) + dot(18, 20, 6.500, I.pale) + p("M27 26 32 21 56 45 52 50 48 46 44 51 39 46 43 41Z") + cutline("M11 14C13 11 16 9 19 9", 2, I.brouillard),
  dot(30, 36, 21, I.noir) + dot(30, 36, 16, I.pale) + cutline("M30 36V25M30 36 38 40", 2.8, I.noir) + p("M25 8H35V16H25Z") + cutline("M30 8C30 2 42 2 44 8", 2.4, I.noir) + dot(30, 36, 2.6, I.rouge),
  p("M16 52H44V57H16ZM20 18H40L43 24V52H17V24Z") + p("M22 26H38V48H22Z", I.lampe) + p("M30 28C36 36 36 46 30 46S24 36 30 28Z", I.rouge) + cutline("M20 18C20 2 40 2 40 18", 2.8, I.noir),
  p("M4 14H56V48H4Z") + p("M7 17H53V45H7Z", I.pale) + cutline("M7 17 30 34 53 17", 2.4, I.noir) + dot(30, 35, 6.500, I.rouge),
  p("M30 54 2 28C12 8 48 8 58 28Z") + [0, 1, 2, 3, 4].map((i) => cutline(`M30 50 ${10 + i * 10} ${[24, 17, 14, 17, 24][i]}`, 1.8, I.brouillard)).join("") + p("M10 26C20 14 40 14 50 26L46 30C38 20 22 20 14 30Z", I.rouge),
  p("M27 4H33V26H27Z") + p("M22 26C18 26 16 34 21 37 14 42 16 58 30 58S46 42 39 37C44 34 42 26 38 26Z") + cutline("M30 6V50", 1.6, I.pale) + cutline("M24 38C22 42 22 46 24 48M36 38C38 42 38 46 36 48", 1.8, I.brouillard) + cutline("M52 6 44 54", 2.2, I.noir),
];
export const thingSvg = (i: number) => svg(60, 60, THING_ART[i]!);
/** Ce qui a disparu : masque, cloche, boussole, carnet, tableau, couronne de fête. Cadre 60 × 60. */
export const LOOT_ART: readonly string[] = [
  p("M8 8C22 14 38 14 52 8 56 34 46 52 30 57 14 52 4 34 8 8Z") + p("M8 8C22 14 28 13 30 13V57C14 52 4 34 8 8Z", I.brouillard) + p("M14 26C19 22 25 24 27 29 21 31 16 30 14 26ZM33 29C35 24 41 22 46 26 44 30 39 31 33 29Z", I.lampe) + p("M22 42C27 46 33 46 38 42 36 50 24 50 22 42Z", I.rouge),
  p("M8 46C16 36 12 12 30 10 48 12 44 36 52 46Z") + p("M4 46H56V52H4Z") + dot(30, 55, 4.500, I.noir) + cutline("M20 40C22 28 20 20 27 16", 2.4, I.lampe) + p("M26 4H34V11H26Z"),
  dot(30, 30, 26, I.noir) + dot(30, 30, 20, I.pale) + p("M30 12 36 30H24Z", I.rouge) + p("M30 48 24 30H36Z") + dot(30, 30, 2.600, I.pale),
  p("M10 4H50V56H10Z") + p("M16 8H46V52H16Z", I.sang) + p("M22 16H40V24H22Z", I.pale) + cutline("M13 12H8M13 22H8M13 32H8M13 42H8", 2.2, I.brouillard),
  p("M2 8H58V52H2Z") + p("M7 13H53V47H7Z", I.lampe) + p("M7 47 22 26 32 38 40 30 53 47Z", I.petrole) + dot(42, 22, 4, I.rouge),
  p("M6 50V18L18 30 30 8 42 30 54 18V50Z") + cutline("M10 44H50", 2.6, I.lampe) + dot(30, 8, 4, I.rouge) + dot(6, 17, 3.500, I.lampe) + dot(54, 17, 3.500, I.lampe),
];
export const lootSvg = (i: number) => svg(60, 60, LOOT_ART[i]!);
/** Quatorze pièces à conviction, dans l'ordre des noms de l'interface. Cadre 60 × 60. */
export const EXHIBIT_ART: readonly string[] = [
  p("M4 18H56V26A5 5 0 0 0 56 36V44H4V36A5 5 0 0 0 4 26Z") + cutline("M38 20V42", 2, I.brouillard) + cutline("M10 26H30M10 34H24", 2.4, I.pale),
  p("M8 6H52V54H8Z", I.pale) + p("M12 10H48V42H12Z") + p("M20 42C20 28 40 28 40 42Z", I.brume) + dot(30, 23, 6, I.brume),
  p("M18 4C30 2 32 14 30 24L30 34 16 36C12 22 10 6 18 4ZM16 40 30 38C32 48 28 54 22 54S16 48 16 40Z") + p("M42 16C50 16 50 26 48 32L47 40 37 38C36 26 36 16 42 16ZM37 43 46 44C46 52 42 56 39 55S35 48 37 43Z", I.ardoise),
  THING_ART[3]!, THING_ART[0]!, THING_ART[1]!,
  p("M10 8H50V52H10Z", I.pale) + [16, 23, 30, 37, 44].map((y) => cutline(`M16 ${y}H${y % 2 ? 44 : 36}`, 2.2, I.noir)).join("") + cutline("M14 30H46", 6, I.rouge),
  p("M22 4H38V14L46 26V54H14V26L22 14Z") + p("M18 34H42V50H18Z", I.lampe) + cutline("M20 28 27 17", 2, I.brouillard),
  p("M16 30V14A4 4 0 0 1 24 14V26 8A4 4 0 0 1 32 8V26 10A4 4 0 0 1 40 10V28 16A3.500 3.500 0 0 1 47 16V36C47 46 42 50 42 56H18C18 48 8 40 5 34 4 28 10 26 16 34Z") + p("M17 47H43V52H17Z", I.brume) + cutline("M20 32V38M28 31V38M36 32V38", 2, I.brouillard),
  p("M6 12H54V48H6Z") + p("M10 16H50V44H10Z", I.pale) + cutline("M10 24H50M10 32H50M10 38H50M24 16V44M38 16V44", 1.6, I.noir) + dot(31, 28, 4, I.rouge),
  p("M30 4 36 22 54 24 40 35 45 53 30 42 15 53 20 35 6 24 24 22Z") + p("M30 4 30 42 15 53 20 35 6 24 24 22Z", I.brume),
  p("M14 50 40 8 50 14 24 56Z") + p("M14 50 24 56 12 58Z", I.pale) + cutline("M20 46 42 11", 1.8, I.brouillard),
  p("M4 26C16 10 44 10 56 26 44 42 16 42 4 26Z") + dot(30, 26, 9, I.pale) + dot(30, 26, 4.500, I.noir) + cutline("M12 48H48", 3, I.noir),
  p("M10 14H50V50H10Z") + dot(22, 32, 8, I.brouillard) + dot(38, 32, 8, I.brouillard) + dot(22, 32, 2.500, I.noir) + dot(38, 32, 2.500, I.noir) + p("M14 6H46V14H14Z", I.brume),
];
export const exhibitSvg = (i: number) => svg(60, 60, EXHIBIT_ART[i]!);
/** Petits signes des détails : trait, puis valeur. Cadre 44 × 44. */
export const TRAIT_ICON: readonly (readonly string[])[] = [
  [p("M4 30C14 26 14 24 15 12 20 8 24 12 29 9 31 24 30 26 40 30 30 36 14 36 4 30Z"), p("M8 34C4 16 14 8 22 8S40 16 36 34C28 28 16 28 8 34ZM36 26 43 21 42 31Z"), p("M8 28C8 14 16 10 24 10S36 18 36 28ZM2 32C10 26 24 26 30 30L26 35C18 31 10 32 4 36Z")],
  [dot(13, 22, 9, I.noir) + dot(31, 22, 9, I.noir) + dot(13, 22, 5.500, I.pale) + dot(31, 22, 5.500, I.pale), p("M2 16H42L40 26C36 32 26 32 24 24H20C18 32 8 32 4 26Z"), p("M3 22C10 12 34 12 41 22 34 32 10 32 3 22Z") + dot(22, 22, 5.500, I.pale)],
  [p("M6 10C14 20 30 20 38 10L42 18C34 28 10 28 2 18ZM24 24 34 22 36 42 26 42Z"), p("M16 4H28L30 10 26 14 31 34 22 42 13 34 18 14 14 10Z"), p("M4 34 8 6 22 24 36 6 40 34 22 40Z")],
  [cutline("M22 6V34C22 41 13 41 13 35", 3, I.noir) + p("M22 4C34 6 42 14 42 24 36 20 32 20 29 24 26 20 18 20 15 24 12 20 8 20 2 24 2 14 10 6 22 4Z"), cutline("M28 42V14C28 4 14 4 14 13", 5, I.noir), p("M4 14H40V38H4ZM15 14V7H29V14H26V10H18V14Z") + cutline("M4 25H40", 2, I.pale)],
  [p("M12 6 22 12 32 6 42 14 36 40H8L2 14Z"), p("M12 6 22 12 32 6 42 14 36 40H8L2 14Z") + cutline("M12 12V39M19 14V39M26 14V39M33 12V39", 2.2, I.pale, "butt"), p("M12 6 22 12 32 6 42 14 36 40H8L2 14Z") + cutline("M13 10V39M22 14V39M31 10V39M5 20H39M7 30H37", 2, I.pale, "butt")],
];
export const traitSvg = (t: number, v: number) => svg(44, 44, TRAIT_ICON[t]![v]!);

/** La lampe, le tampon, la punaise, l'enveloppe scellée : ce que l'on touche. */
export const LAMP = svg(90, 90, p("M8 40C14 12 76 12 82 40L76 44H14Z", "#2f6a4f") + p("M20 34C28 20 44 18 56 20 40 22 30 28 26 38Z", "#6fb08d") + p("M14 44H76L70 50H20Z", I.lampe) + p("M42 50H48V76H42ZM26 76H64V84H26Z"));
export const PIN = svg(20, 26, p("M9 14H11V26H9Z") + dot(10, 9, 9, I.sang) + dot(8, 7, 6, I.rouge));
export const ENVELOPE = svg(64, 46, p("M0 0H64V46H0Z", I.noir) + p("M2 2H62V44H2Z", I.brouillard) + cutline("M2 2 32 25 62 2", 2, I.noir) + dot(32, 25, 7, I.rouge) + dot(32, 25, 3.500, I.sang));
export const EYE = svg(60, 40, p("M0 20C14 0 46 0 60 20 46 40 14 40 0 20Z") + dot(30, 20, 11, I.lampe) + dot(30, 20, 5, I.noir));
export const CROSS = svg(80, 80, cutline("M10 12 70 68M68 10 12 70", 7, I.rouge));
export const STAMP = svg(80, 80, `<circle cx="40" cy="40" r="35" fill="none" stroke="${I.rouge}" stroke-width="5"/><circle cx="40" cy="40" r="27" fill="none" stroke="${I.rouge}" stroke-width="2"/>` + cutline("M25 41 36 52 57 28", 6, I.rouge));
export const MEDAL = svg(48, 48, dot(24, 24, 22, I.noir) + dot(24, 24, 18, I.lampe) + p("M24 10C34 16 36 28 24 40 12 28 14 16 24 10Z") + dot(24, 22, 4, I.lampe));
export const BLANK = svg(48, 48, dot(24, 24, 20, I.noir) + dot(24, 24, 17, I.petrole));

/** Port-Brume la nuit, derrière tout : l'eau, les toits, une lune basse. Cadre 800 × 500. */
export const CITY = svg(800, 500, p("M0 0H800V500H0Z", I.petrole) + dot(610, 150, 78, I.brouillard) + dot(584, 138, 72, I.petrole) + p("M0 330 60 300V250H110V286L160 262V210H190V180H206V210H236V280L300 300V240L340 214 380 240V310H440V272H520V318L580 300V226H600V196H622V226H642V306L720 286V256H760V300L800 292V500H0Z", I.nuit)
  + [[74, 266], [92, 266], [170, 226], [212, 226], [170, 246], [316, 254], [352, 254], [460, 288], [498, 288], [606, 244], [606, 268], [734, 270]].map(([x, y], i) => p(`M${x} ${y}H${x! + 9}V${y! + 12}H${x}Z`, i % 4 === 1 ? I.brume : I.lampe)).join("") + p("M0 400C120 388 200 410 340 398S600 408 800 394V500H0Z", I.noir) + [420, 436, 456, 480].map((y, i) => cutline(`M${540 - i * 14} ${y}H${680 + i * 14}`, 3, I.ardoise)).join(""));
export const BLINDS = (w: number, h: number, n: number, c: string) => svg(w, h, slats(0, -h * 0.05, w, h * 1.05, n, c, 0.1));
/** Le témoin derrière la vitre dépolie : une forme, jamais un visage. */
export const WITNESS = svg(200, 200, p("M20 200C22 156 60 142 82 136H118C140 142 178 156 180 200Z", I.nuit) + p("M66 78C66 48 82 34 100 34S134 48 134 78 120 124 100 124 66 108 66 78Z", I.nuit) + p("M44 66C66 56 72 58 74 52L78 28C92 16 110 16 122 28L126 52C128 58 134 56 156 66 130 78 70 78 44 66Z", I.nuit));
export const GAVEL = svg(90, 70, at(0, 0, p("M20 8 52 2 58 30 26 36ZM42 30 50 27 84 62 76 68Z") + p("M14 10 22 8 28 38 20 40ZM50 1 58 0 65 28 57 30Z", I.brume)));
