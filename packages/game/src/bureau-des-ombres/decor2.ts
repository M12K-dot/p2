import { EXHIBIT_ART, PLACE_ART } from "./decor";
import { INK as I, cutline, dot, p, svg } from "./encre";

/** Quatre lieux de plus pour La Course aux preuves : l'hôtel, le pont, le jardin, la douane. */
const MORE: readonly string[] = [
  p("M16 60V12H64V60Z", I.noir) + p("M12 8H68V14H12Z", I.noir) + [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => p(`M${22 + c * 14} ${20 + r * 12}H${30 + c * 14}V${27 + r * 12}H${22 + c * 14}Z`, (r + c) % 3 ? I.lampe : I.brume))).join("") + p("M35 52H45V60H35Z", I.rouge),
  p("M2 60V40H78V60H68C66 46 48 46 46 60H34C32 46 14 46 12 60Z", I.noir) + p("M2 34H78V40H2Z", I.noir) + cutline("M4 37H76", 1.6, I.brouillard) + [14, 40, 66].map((x) => p(`M${x - 1.5} 34V20H${x + 1.5}V34Z`, I.noir) + dot(x, 18, 4, I.lampe)).join(""),
  p("M36 60V34H44V60Z", I.noir) + dot(40, 24, 19, I.noir) + dot(26, 32, 11, I.noir) + dot(55, 32, 11, I.noir) + cutline("M30 18C34 12 42 10 48 14M22 32C24 27 29 25 33 27", 2, I.brouillard) + p("M6 60V50H28V54H10V60ZM52 60V54H74V60Z", I.noir) + dot(50, 26, 2.600, I.rouge) + dot(38, 32, 2.600, I.rouge),
  p("M8 60V24L40 8 72 24V60Z", I.noir) + p("M18 34H62V60H18Z", I.brouillard) + p("M20 48 74 26 76 31 22 53Z", I.rouge) + p("M34 42.300 42 39 44 44 36 47.300ZM52 35 60 31.700 62 36.700 54 40Z", I.pale) + dot(40, 20, 4, I.lampe),
];
export const spotSvg = (i: number) => svg(80, 64, i < 6 ? PLACE_ART[i]! : MORE[i - 6]!);
/** Les cinq sortes de preuves : empreintes, photo, lettre, clé, gant. */
export const PROOF_OF = [2, 1, 3, 4, 8] as const;
export const proofSvg = (i: number) => svg(60, 60, EXHIBIT_ART[PROOF_OF[i]!]!);
export const FOLDER = svg(60, 60, p("M4 14H24L29 20H56V50H4Z", I.noir) + p("M8 24H52V46H8Z", I.brouillard) + cutline("M14 31H40M14 38H34", 2.4, I.noir));
export const SEAL = svg(40, 40, dot(20, 20, 15, I.rouge) + dot(20, 20, 9, I.sang) + cutline("M15 20 19 24 26 16", 2.4, I.pale));
export const MIC = svg(60, 90, p("M18 8C18 2 42 2 42 8V34C42 46 18 46 18 34Z", I.noir) + cutline("M20 14H40M20 21H40M20 28H40", 2, I.brouillard) + cutline("M12 30C12 56 48 56 48 30", 4, I.noir) + p("M27 50H33V80H27Z", I.noir) + p("M16 80H44V86H16Z", I.noir));
export const KEYART = svg(80, 34, `<circle cx="16" cy="17" r="11" fill="none" stroke="${I.noir}" stroke-width="7"/>` + p("M26 13H74V21H68V30H61V21H54V27H47V21H26Z", I.noir));
