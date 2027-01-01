import type { Lane, Place, Shop, Stage, Tool } from "@p2/pedagogy/client";
import { agentBody, type AgentLook } from "./agents";
import { PAPER as P, at, cut, disc, flat, line, sheet, svg } from "./paper";

/** Dessins des neuf derniers modes : même papier, mêmes ciseaux que `decor.ts`. */
const EAU = "#2d6f83";

// ───────── La Traque : les treize rues du quartier, 72 × 64 ─────────
const roof = (x: number, w: number, y: number, c: string) => cut(`M${x} ${y} ${x + w / 2} ${y - 14} ${x + w} ${y}Z`, c, 1.5);
export const PLACE_ART: Record<Place, string> = {
  annexe: cut("M14 26H58V58H14Z", P.jaune, 2) + roof(10, 52, 27, P.rouge) + flat("M31 40H41V58H31Z", P.encre) + flat("M19 33H27V41H19ZM45 33H53V41H45Z", P.encre) + line("M36 13V4", P.encre, 2) + flat("M36 4 48 7 36 11Z", P.rouge),
  marche: cut("M8 26H64L68 38H4Z", P.rouge, 2) + flat("M20 26H30L28 38H16ZM42 26H52L56 38H44Z", P.blanc) + cut("M10 38H16V58H10ZM56 38H62V58H56Z", P.encre, 1) + cut("M14 46H58V56H14Z", P.kraft, 1.5) + flat(disc(24, 44, 5, 5, 1, 9), P.jaune) + flat(disc(36, 43, 6, 6, 2, 9), P.jade) + flat(disc(48, 44, 5, 5, 3, 9), "#ff8a3d"),
  gare: cut("M10 16H62V46H10Z", P.jaune, 2) + flat("M15 21H29V32H15ZM33 21H47V32H33ZM50 21H58V32H50Z", P.encre) + flat("M10 38H62V43H10Z", P.rouge) + cut(disc(22, 49, 8, 8, 1, 11), P.encre, 1) + cut(disc(50, 49, 8, 8, 2, 11), P.encre, 1) + flat(disc(22, 49, 3, 3, 1, 8), P.blanc) + flat(disc(50, 49, 3, 3, 2, 8), P.blanc),
  pont: flat("M0 44H72V60H0Z", EAU) + cut("M4 30H68V40H4Z", P.kraft, 2) + cut("M14 40H22V58H14ZM50 40H58V58H50Z", P.brique, 1) + line("M4 30C16 8 28 8 36 28C44 8 56 8 68 30M20 14V30M52 14V30M36 26V30", P.encre, 3),
  kiosque: cut("M10 26 36 8 62 26Z", P.jade, 2) + flat("M10 26 36 8 36 26Z", P.fonce) + cut("M14 26H20V52H14ZM52 26H58V52H52ZM33 26H39V52H33Z", P.blanc, 1) + cut("M8 52H64V59H8Z", P.brique, 1.5) + flat(disc(36, 8, 4, 4, 1, 8), P.jaune),
  stade: cut(disc(36, 36, 32, 21, 4, 20), P.brique, 2) + flat(disc(36, 36, 25, 15, 5, 18), P.jade) + line("M36 21V51M29 36H43", P.blanc, 2) + flat(disc(36, 36, 4, 4, 2, 9), P.blanc),
  cinema: cut("M12 18H60V58H12Z", P.prune, 2) + cut("M6 12 66 8V24L6 28Z", P.rouge, 2) + flat("M12 15 17 14.500V22L12 22.500ZM24 14 29 13.500V21L24 21.500ZM36 13 41 12.500V20L36 20.500ZM48 12 53 11.500V19L48 19.500Z", P.jaune) + flat("M28 38H44V58H28Z", P.jaune) + flat("M36 38V58", P.encre),
  quai: flat("M0 38H72V60H0Z", EAU) + cut("M8 36H64L54 52H18Z", P.rouge, 2) + flat("M10 40H62L60 44H12Z", P.blanc) + line("M34 36V8", P.encre, 3) + cut("M37 9 58 32H37Z", P.blanc, 1.5) + cut("M31 14V32H16Z", P.jaune, 1.5),
  jardin: cut("M32 36H40V58H32Z", "#6b3e26", 1.5) + cut(disc(36, 26, 24, 19, 3, 15), P.jade, 2) + flat(disc(28, 22, 13, 10, 5, 12), "#3f9c76") + flat(disc(46, 30, 4, 4, 2, 8), P.rouge) + flat(disc(30, 32, 4, 4, 3, 8), P.rouge) + flat(disc(42, 17, 4, 4, 4, 8), P.rouge),
  garage: cut("M8 20H64V58H8Z", P.blanc, 2) + flat("M8 14H64V24H8Z", P.encre) + flat("M16 32H56V58H16Z", P.encre) + cut("M22 44 27 36H45L50 44V54H22Z", P.jaune, 1) + flat(disc(29, 54, 4, 4, 1, 8), P.blanc) + flat(disc(43, 54, 4, 4, 2, 8), P.blanc) + flat("M28 39H35V44H25ZM37 39H44L47 44H37Z", P.encre),
  citerne: line("M20 58 26 32M52 58 46 32M22 50H50M25 40H47", P.encre, 3.5) + cut("M16 12H56V32L50 36H22L16 32Z", P.kraft, 2) + flat("M16 18H56V23H16Z", P.ocre) + cut("M14 12 36 2 58 12Z", P.brique, 1.5),
  boulangerie: cut("M10 24H62V58H10Z", P.kraft, 2) + cut("M6 20H66L62 32H10Z", P.jaune, 1.5) + flat("M18 20H26L25 32H15ZM34 20H42V32H34ZM50 20H58L60 32H51Z", P.blanc) + flat("M16 38H40V52H16Z", P.encre) + cut("M18 50C18 40 38 40 38 50Z", "#c9622a", 0.5) + flat("M46 38H56V58H46Z", P.rouge) + line("M23 43 26 48M30 43 33 48", P.blanc, 1.5),
  poste: cut("M10 22H62V58H10Z", P.rouge, 2) + roof(6, 60, 23, P.encre) + cut("M20 32 52 30 53 48 21 50Z", P.blanc, 1.5) + line("M20 32 37 42 52 30", P.encre, 2),
};
export const placeSvg = (p: Place) => svg(72, 64, PLACE_ART[p]);
/** Trace de roue : une flèche faite d'un pneu. Pointe vers la droite. */
export const TRACK = svg(74, 26, cut("M2 8H52V2L72 13 52 24V18H2Z", P.encre, 1.5) + flat("M7 10H12L10 16H5ZM17 10H22L20 16H15ZM27 10H32L30 16H25ZM37 10H42L40 16H35ZM47 10H52L50 16H45Z", P.jaune));
export const NET = svg(96, 84, line("M10 18C30 4 66 4 86 18L74 66C60 80 36 80 22 66ZM20 12 34 74M36 7 44 77M52 7 52 78M68 9 60 75M12 30C34 40 62 40 84 30M16 46C36 56 60 56 80 46M20 60C38 68 58 68 76 60", P.blanc, 3) + line("M8 18C30 3 66 3 88 18", P.rouge, 7, "round"));
export const WHEEL = svg(52, 52, cut(disc(25, 25, 22, 22, 3, 16), P.encre, 2) + flat(disc(25, 25, 13, 13, 5, 12), P.jaune) + line("M25 12V38M12 25H38", P.encre, 3) + flat(disc(25, 25, 4, 4, 2, 8), P.rouge));
export const EAR = svg(56, 64, cut("M10 24C8 8 24 2 36 6 50 11 52 28 42 38 36 44 38 54 28 60 18 62 12 54 16 46", P.blanc, 2) + line("M20 26C20 16 32 14 36 22 39 30 28 32 28 42", P.brique, 4));

// ───────── Protection du Professeur ─────────
/** M. Tilleul, de dos à la salle : gilet, craie, cheveux blancs en couronne. 120 × 150. */
export const professorBody = cut("M22 150 30 78 46 62H78L94 78 102 150Z", P.jade, 3) + flat("M78 62 94 78 102 150H84L80 90Z", P.fonce) + flat("M46 62 62 84 78 62 72 56H52Z", P.blanc) + flat("M57 76H67L70 118 62 128 54 118Z", P.rouge)
  + cut("M30 80 12 96 6 60 14 56 24 78 38 72Z", P.jade, 2) + flat(disc(10, 54, 7, 7, 1, 9), "#8a5230") + cut("M4 34 10 32 14 52 8 53Z", P.blanc, 1) + cut("M94 80 108 104 92 122 86 114 94 104 84 86Z", P.fonce, 1.5)
  + cut("M42 28 50 14H76L84 28 82 50 64 64 44 50Z", "#8a5230", 2) + flat("M84 28 82 50 64 64 72 46Z", "#6d3d20", 0.7) + cut("M36 40C28 30 34 12 46 14 42 22 46 30 42 42ZM88 40C96 30 90 12 78 14 82 22 78 30 82 42Z", P.blanc, 1.5) + flat("M44 34H60V44H46ZM66 34H82L80 44H66Z", P.blanc) + line("M44 34H60V44H46ZM66 34H82L80 44H66ZM60 37H66", P.encre, 2.5) + flat("M50 37H55V42H50ZM71 37H76V42H71Z", P.encre) + cut("M48 50 64 47 80 50 72 60 64 56 56 60Z", P.blanc, 1);
export const professorSvg = svg(116, 156, professorBody);
export const HEART = svg(34, 32, cut("M16 29 3 15 4 6 11 2 16 8 21 2 28 6 29 15Z", P.rouge, 2) + flat("M8 7 12 6 11 11 7 12Z", P.blanc));
export const HEART_OFF = svg(34, 32, flat("M16 29 3 15 4 6 11 2 16 8 21 2 28 6 29 15Z", P.encre, 0.45));
/** Machines : la puce à ressort, le cancrelat, l'enclume. 90 × 78. */
export const MACHINE_ART = [
  line("M22 66 34 52 22 46 36 36M66 66 54 52 66 46 52 36", P.encre, 4) + cut(disc(44, 28, 20, 17, 3, 13), "#ff8a3d", 2.5) + flat(disc(37, 25, 6, 6, 1, 9), P.blanc) + flat(disc(52, 25, 6, 6, 2, 9), P.blanc) + flat(disc(38, 26, 2.500, 2.500, 1, 7), P.encre) + flat(disc(51, 26, 2.500, 2.500, 2, 7), P.encre) + line("M34 12 26 2M54 12 62 2", P.encre, 3) + flat("M37 36 51 36 48 41 40 41Z", P.encre),
  line("M20 34 6 26M18 46 2 46M22 58 8 68M66 34 80 26M68 46 84 46M64 58 78 68", P.encre, 4) + cut("M43 14 62 24 70 44 62 62 43 70 24 62 16 44 24 24Z", P.brique, 3) + line("M43 24V68", P.encre, 3) + cut("M28 22 32 8H54L58 22 43 28Z", P.encre, 1.5) + flat(disc(36, 15, 4, 4, 1, 8), P.jaune) + flat(disc(50, 15, 4, 4, 2, 8), P.jaune) + flat("M26 38 36 42 34 54 24 50ZM60 38 50 42 52 54 62 50Z", P.rouge),
  line("M26 60 20 74M60 60 66 74", P.encre, 7) + cut("M4 14H70L86 22 66 34H56L60 52H72V64H16V52H28L32 34H16L4 26Z", P.prune, 3.5) + flat("M4 14H70L86 22 72 24H8Z", "#6b4a74") + flat("M34 38 42 42 34 45ZM56 38 48 42 56 45Z", P.jaune) + flat("M36 48H54V52H36Z", P.rouge),
] as const;
export const machineSvg = (k: number) => svg(90, 80, MACHINE_ART[k % 3]!);
/** Les quatre entrées de la salle, 96 × 104. */
export const LANE_ART: Record<Lane, string> = {
  porte: cut("M10 6H82V100H10Z", P.encre, 2) + cut("M18 14 62 20V98L18 94Z", P.rouge, 2) + flat("M25 26 54 29V52L25 51Z", P.brique) + flat("M25 60 54 60V86L25 83Z", P.brique) + flat(disc(56, 58, 3.500, 3.500, 1, 8), P.jaune),
  fenetre: cut("M4 8H92V92H4Z", P.blanc, 2.5) + flat("M12 16H44V46H12ZM52 16H84V46H52ZM12 54H44V84H12ZM52 54H84V84H52Z", P.nuit) + flat(disc(72, 28, 8, 8, 2, 11), P.jaune) + cut("M12 16 34 16 20 46H12Z", P.jaune, 0) + flat("M56 54 66 66 60 70 72 84H52V54Z", EAU),
  trappe: cut("M6 60 24 40H78L92 60 84 96H12Z", P.encre, 2) + flat("M18 62 30 48H72L82 62 76 88H22Z", P.nuit) + cut("M24 40 30 6 82 10 78 40Z", P.kraft, 2.5) + line("M38 8 34 40M52 9 50 40M66 10 66 40", P.ocre, 2.5) + flat("M46 14H58V20H46Z", P.encre),
  conduit: cut("M8 10H88V70H8Z", "#8fb8a6", 2.5) + flat("M16 18H80V62H16Z", P.encre) + line("M16 27H80M16 36H80M16 45H80M16 54H80", "#8fb8a6", 3) + cut("M30 62 62 66 58 96 26 90Z", P.blanc, 2) + line("M31 70 60 73M30 78 59 81", P.kraft, 2.5) + flat(disc(13, 14, 2, 2, 1, 7), P.encre) + flat(disc(83, 14, 2, 2, 2, 7), P.encre),
};
export const laneSvg = (l: Lane) => svg(98, 108, LANE_ART[l]);
export const BARRIER = svg(92, 50, cut("M4 14H86V24H4ZM4 30H86V40H4Z", P.kraft, 2) + cut("M12 4H22V48H12ZM68 4H78V48H68Z", P.brique, 1.5) + flat("M28 14H38L32 24H22ZM50 14H60L54 24H44ZM40 30H50L44 40H34ZM60 30H68V34L62 40H54Z", P.rouge));
export const TEA = svg(52, 56, line("M18 18 22 11 18 4M28 18 32 11 28 4", P.blanc, 3) + cut("M8 22H38L34 48H12Z", P.jaune, 2.5) + line("M37 27C48 26 48 40 35 40", P.jaune, 5) + flat("M9 27H37L36 33H10Z", P.rouge) + cut("M4 48H42V53H4Z", P.encre, 1));

// ───────── Opération Île ─────────
export const TOOL_ART: Record<Tool, string> = {
  pagaie: cut("M42 4 50 12 28 34 20 26Z", P.kraft, 1.5) + cut("M20 26 28 34 20 50C12 54 4 46 6 38Z", P.rouge, 2),
  corde: line("M28 10C10 10 8 40 28 40S46 12 28 12 14 34 28 34 40 18 28 18", P.kraft, 6) + line("M36 38 48 50", P.kraft, 6) + cut("M42 44 52 42 50 53 43 52Z", P.rouge, 1),
  boussole: cut(disc(28, 28, 23, 23, 3, 16), P.jaune, 2) + flat(disc(28, 28, 17, 17, 5, 14), P.blanc) + flat("M28 13 33 28H23Z", P.rouge) + flat("M28 43 23 28H33Z", P.encre),
  planches: cut("M4 14 48 6 50 16 6 24Z", P.kraft, 1.5) + cut("M4 27 50 22 51 32 5 37Z", P.ocre, 1.5) + cut("M6 41 50 38 50 48 6 51Z", P.kraft, 1.5) + flat(disc(12, 18, 1.8, 1.8, 1, 6), P.encre) + flat(disc(43, 12, 1.8, 1.8, 2, 6), P.encre) + flat(disc(12, 45, 1.8, 1.8, 3, 6), P.encre) + flat(disc(44, 43, 1.8, 1.8, 4, 6), P.encre),
  lampe: cut("M18 14H38V20H18Z", P.encre, 1) + line("M20 14C20 2 36 2 36 14", P.encre, 3) + cut("M16 20H40V42H16Z", P.jaune, 1.5) + flat("M28 24 34 34 28 40 22 34Z", P.rouge) + cut("M13 42H43V50H13Z", P.encre, 1.5),
};
export const toolSvg = (t: Tool) => svg(56, 56, TOOL_ART[t]);
export const BAG = svg(150, 104, cut("M12 30H132L142 96H4Z", P.brique, 3.5) + flat("M12 30H132L134 44H10Z", P.rouge) + line("M48 30C48 4 98 4 98 30", P.encre, 7) + cut("M56 40H92V64H56Z", P.jaune, 2) + flat("M70 48H78V58H70Z", P.encre) + flat("M24 60H46V84H22ZM102 60H124L128 84H104Z", "#8a1d0f"));
const palm = (x: number, y: number, s = 1) => at(x, y, cut("M-4 0C-2 -20 2 -34 8 -46L14 -44C8 -30 6 -14 6 0Z", "#6b3e26", 1.5) + cut("M10 -46C-6 -62 -24 -56 -30 -42 -16 -48 -4 -46 10 -44ZM10 -46C8 -66 26 -74 40 -66 28 -62 18 -54 12 -44ZM10 -46C28 -54 42 -44 42 -30 32 -40 22 -42 10 -43ZM10 -46C0 -42 -10 -32 -8 -20 0 -32 6 -38 12 -43Z", P.jade, 1.5), { s });
/** Décors des cinq étapes, 400 × 240 : le ciel en haut, deux sentiers en bas, à gauche et à droite. */
export const STAGE_ART: Record<Stage, string> = {
  recif: flat("M0 0H400V240H0Z", P.jaune) + flat(disc(310, 60, 34, 34, 3, 18), P.rouge) + flat("M0 96C50 86 100 106 150 96S250 86 300 96 370 104 400 94V240H0Z", EAU) + flat("M0 132C50 122 100 142 150 132S250 122 300 132 370 140 400 130V240H0Z", "#23586a") + cut("M170 100 200 40 236 92 246 126 158 130Z", P.encre, 3) + cut("M44 110 70 74 96 112 100 132 38 134Z", P.prune, 2.5) + cut("M296 118 330 84 360 120 366 140 290 142Z", P.prune, 2.5) + flat("M0 186C60 172 120 190 190 180S330 170 400 182V240H0Z", "#1b4654") + line("M60 160C80 154 96 166 116 160M270 168C290 162 306 174 326 168M150 156C166 150 184 160 200 154", P.blanc, 3) + cut("M52 196H132L120 216H64Z", P.rouge, 2) + cut("M268 200H348L336 220H280Z", P.kraft, 2),
  falaise: flat("M0 0H400V240H0Z", "#f3d98a") + flat("M0 30 60 12 110 40 60 52ZM280 20 350 8 392 34 330 44Z", P.blanc) + cut("M0 240V120L40 90 70 100 90 50 140 40 170 70 200 36 240 30 262 66 300 44 340 60 360 100 400 96V240Z", P.brique, 3) + flat("M90 50 140 40 128 120 100 180 84 130ZM240 30 262 66 256 150 232 190 226 110Z", P.rouge) + flat("M300 44 340 60 332 140 312 170Z", "#c9622a") + line("M112 240 118 190 100 150 122 110 112 60", P.kraft, 7) + line("M286 240 280 196 300 160 282 116 296 70", P.kraft, 7) + flat("M0 214H400V240H0Z", P.encre),
  foret: flat("M0 0H400V240H0Z", P.fonce) + flat(disc(200, 90, 82, 70, 3, 24), P.jade) + [20, 78, 330, 384].map((x, i) => cut(`M${x - 9} 240 ${x - 5} 40H${x + 7}L${x + 11} 240Z`, "#371d12", 2) + flat(disc(x, 36 + (i % 2) * 14, 56, 34, i + 2, 14), i % 2 ? "#0b6a56" : "#127a5c")).join("") + palm(150, 196, 1.3) + palm(262, 190, 1.1) + flat("M60 240C90 200 130 196 160 180L176 186C150 206 130 214 120 240ZM340 240C312 204 280 196 244 178L228 186C252 204 272 216 280 240Z", P.kraft) + flat("M0 222H400V240H0Z", P.encre, 0.5),
  marais: flat("M0 0H400V240H0Z", "#6d4a78") + flat(disc(90, 54, 26, 26, 4, 16), P.blanc) + flat("M0 92 80 74 170 96 260 72 400 94V240H0Z", P.prune) + flat("M0 130H400V240H0Z", "#3f5a3a") + flat(disc(120, 170, 70, 18, 3, 18), P.fonce) + flat(disc(300, 190, 84, 20, 5, 18), P.fonce) + flat(disc(220, 148, 40, 9, 2, 14), P.fonce) + line("M30 170C34 130 24 110 32 90M44 172C46 140 52 120 48 100M364 180C360 140 372 120 366 96M352 178C352 150 344 130 348 112", "#9db35a", 5) + flat("M27 90H37V72H27ZM44 100H53V84H44ZM361 96H371V78H361ZM344 112H353V96H344Z", "#6b3e26") + cut("M70 196H110V204H70ZM100 178H140V186H100ZM134 162H170V169H134Z", P.kraft, 1.5) + cut("M260 214H304V222H260ZM280 194H322V202H280ZM264 174H300V181H264Z", P.kraft, 1.5),
  phare: flat("M0 0H400V240H0Z", P.nuit) + flat("M40 30 42 35 47 36 42 38 40 43 38 38 33 36 38 35ZM330 130 332 134 336 135 332 137 330 141 328 137 324 135 328 134Z", P.blanc) + cut("M120 240 160 186H246L290 240Z", P.brique, 3) + cut("M176 194 186 70H214L224 194Z", P.blanc, 3) + flat("M183 100H217L219 124H181ZM180 148H220L222 172H178Z", P.rouge) + cut("M180 60H220V72H180Z", P.encre, 1.5) + cut("M188 40H212V60H188Z", P.prune, 1.5) + cut("M184 40 200 24 216 40Z", P.rouge, 1.5) + flat("M0 210 130 200 110 240H0ZM400 210 280 200 300 240H400Z", EAU) + line("M150 240 176 216 164 200 190 194M262 240 236 218 248 204 212 194", P.kraft, 6),
};
/** Le phare rallumé : la lanterne et ses deux faisceaux, par-dessus `STAGE_ART.phare`. */
export const BEAMS = svg(400, 240, flat("M206 50 400 4V96ZM194 50 0 14V104Z", P.jaune, 0.6) + flat("M188 40H212V60H188Z", P.jaune));
export const stageSvg = (s: Stage) => svg(400, 240, STAGE_ART[s]);
/** L'île vue du bateau, pour la bande du haut. 400 × 70. */
export const ISLAND = svg(400, 70, flat("M0 46H400V70H0Z", EAU) + cut("M18 50 60 38 96 14 128 22 150 12 190 34 236 26 268 38 310 32 352 40 386 50Z", P.fonce, 2) + flat("M96 14 128 22 118 48 88 50ZM150 12 190 34 176 50 150 50Z", P.brique) + flat("M0 52C40 48 80 56 120 52S220 48 260 52 360 56 400 51V70H0Z", "#23586a") + cut("M340 40 343 14H351L354 40Z", P.blanc, 1) + flat("M342 22H352L352.500 29H341.500Z", P.rouge));
export const FOOD = svg(40, 44, cut("M8 12H30L34 42H4Z", P.jade, 2) + cut("M10 4H28V13H10Z", P.encre, 1) + flat("M10 22H29L30 32H9Z", P.blanc));

// ───────── Examen Impossible ─────────
/** Écriture d'une case remplie, 60 × 26. */
export const scribble = (k: number) => svg(60, 26, line(["M4 8C10 4 14 12 20 8S32 4 38 8 50 12 56 7M4 19C12 15 18 22 26 18S38 16 44 20", "M4 7H22M26 7H54M4 14H40M4 21H50", "M4 8 12 5 18 11 26 6 34 10 44 5 56 9M4 19C14 14 22 22 32 18H52", "M5 6H16V14H5ZM22 8H56M22 14H46M5 21H52"][k % 4]!, k % 3 === 1 ? "#23586a" : P.encre, 2.4));
export const STAMP = svg(76, 40, cut("M3 6 72 2 74 34 5 38Z", P.rouge, 1.5) + flat("M8 10 68 7 69 30 9 33Z", P.blanc) + flat("M22 20 32 28 54 11 50 7 32 21 26 15Z", P.rouge));
export const BUBBLE = svg(54, 46, cut("M4 4H48V32H26L16 42V32H4Z", P.blanc, 2) + flat("M12 11H40V15H12ZM12 20H32V24H12Z", P.encre));

// ───────── Élève Traître : le planeur ─────────
/** Le planeur, 360 × 190, en trois morceaux qui se remplissent. */
export const GLIDER: Record<Shop, string> = {
  ailes: cut("M4 74 170 40H190L356 74 350 92 200 78H160L10 92Z", P.jaune, 3) + flat("M4 74 170 40 176 58 10 92ZM60 63 66 82M110 53 116 78", P.ocre) + line("M50 66 54 86M100 56 104 81M260 56 256 81M310 66 306 86", P.encre, 3) + flat("M30 71 56 66 58 80 32 86ZM328 71 302 66 300 80 326 86Z", P.rouge),
  moteur: cut("M150 56H210L220 122 200 140H160L140 122Z", P.rouge, 3) + flat("M150 56H210L212 70H148Z", P.brique) + cut(disc(180, 104, 22, 22, 3, 15), P.encre, 2) + cut("M174 58 180 20 186 58ZM174 150 180 188 186 150ZM132 98 94 104 132 110ZM228 98 266 104 228 110Z", P.blanc, 1.5) + flat(disc(180, 104, 9, 9, 5, 10), P.jaune),
  gouvernail: cut("M170 138H190L194 168H166Z", P.kraft, 1.5) + cut("M130 158 180 146 230 158 224 172 180 164 136 172Z", P.jade, 2) + cut("M176 112 184 112 188 160H172Z", P.jade, 1.5) + flat("M146 159 160 155 161 164 150 168ZM214 159 200 155 199 164 210 168Z", P.blanc),
};
export const gliderSvg = (s: Shop, ghost = false) => svg(360, 192, ghost ? `<g opacity=".28">${GLIDER[s].replace(/fill="#[0-9a-f]{6}"/g, 'fill="#fff8e8"').replace(/stroke="#[0-9a-f]{6}"/g, 'stroke="#fff8e8"')}</g>` : GLIDER[s]);
/** Établis des trois ateliers, 150 × 84. */
export const BENCH: Record<Shop, string> = {
  ailes: cut("M4 40H142V50H4ZM14 50H22V80H14ZM124 50H132V80H124Z", P.kraft, 2) + cut("M18 38 60 14 104 38Z", P.jaune, 2) + line("M60 16V38M38 27 40 38M84 27 82 38", P.encre, 2.5) + cut("M112 20 132 12 136 34 116 38Z", P.blanc, 1.5),
  moteur: cut("M4 40H142V50H4ZM14 50H22V80H14ZM124 50H132V80H124Z", P.kraft, 2) + cut("M44 12H86V38H44Z", P.rouge, 2) + flat("M50 18H80V22H50ZM50 26H80V30H50Z", P.encre) + cut(disc(106, 27, 12, 12, 3, 12), P.encre, 1.5) + flat(disc(106, 27, 5, 5, 2, 8), P.jaune) + line("M14 38 30 14M22 12 36 20", P.encre, 5),
  gouvernail: cut("M4 40H142V50H4ZM14 50H22V80H14ZM124 50H132V80H124Z", P.kraft, 2) + cut("M30 38 48 8 62 38Z", P.jade, 2) + cut("M78 38 92 10 118 14 112 38Z", P.jade, 2) + flat("M84 34 94 15 106 17 100 34Z", P.blanc) + line("M124 38 134 18", P.rouge, 5),
};
export const benchSvg = (s: Shop) => svg(150, 86, BENCH[s]);
export const PIECE_OK = svg(34, 34, cut("M4 10H12L14 4H20L22 10H30V28H4Z", P.jaune, 2) + flat(disc(17, 19, 4, 4, 2, 8), P.encre));
export const PIECE_KO = svg(34, 34, cut("M4 10H12L14 4H20L16 16 22 18 14 28H4ZM24 10H30V28H20L26 18 21 16Z", P.rouge, 2));
export const BALLOT = svg(40, 34, cut("M3 5 36 2 38 28 5 31Z", P.blanc, 2) + flat("M12 11 18 17 28 8 31 11 18 23 9 14Z", P.rouge));

// ───────── Dernier Survivant ─────────
export const CAPE = svg(70, 66, cut("M24 4H44L62 58 48 52 34 62 20 52 6 58Z", P.jade, 2.5) + flat("M34 6 44 4 62 58 48 52Z", P.fonce) + flat(disc(34, 8, 5, 5, 2, 9), P.jaune));
export const DROP = svg(26, 32, cut("M12 2C18 12 23 17 21 23 19 30 5 30 3 23 1 17 7 12 12 2Z", P.encre, 1) + flat(disc(8, 21, 2.500, 3.500, 1, 7), P.blanc, 0.8));
/** Les trois pas : prudent, franc, osé. 64 × 52. */
export const STEP_ART = [
  cut("M8 30H30V44H8ZM34 14H56V28H34Z", P.blanc, 2), cut("M4 34H22V44H4ZM24 22H42V32H24ZM44 10H60V20H44Z", P.jaune, 2), cut("M6 44 22 20 34 28 58 4 60 14 36 42 24 34 14 48Z", P.rouge, 2) + flat("M50 4H62V16Z", P.rouge),
] as const;
export const stepSvg = (k: number) => svg(66, 52, STEP_ART[k]!);

// ───────── Conseil des Élites : cinq champions, 200 × 190 ─────────
export const CHAMPION_ART: Record<string, string> = {
  basalte: cut("M8 190 22 128 60 104H140L178 128 192 190Z", P.encre, 4) + flat("M60 104H140L128 150 100 162 72 150Z", P.prune) + cut("M56 26 78 12H124L146 28 150 92 126 116H76L50 92Z", "#5b4a63", 3) + flat("M124 12 146 28 150 92 126 116 118 60Z", "#46384e") + flat("M56 48H94V62H60ZM106 48H146V62H106Z", P.encre) + flat("M70 52H86V58H70ZM116 52H132V58H116Z", P.jaune) + flat("M80 88H122V96H80Z", P.encre) + line("M66 26 80 38M132 80 144 70M58 78 70 84", P.encre, 3) + cut("M30 134 50 122 58 146 38 156ZM170 134 150 122 142 146 162 156Z", P.jaune, 2),
  rafale: cut("M20 190 40 126 78 108H122L160 126 180 190Z", P.rouge, 4) + cut("M70 104C100 128 150 118 196 84 190 108 184 116 196 130 150 150 100 150 66 124Z", P.jaune, 3) + cut("M70 38 84 24H118L132 38 128 84 102 106 74 84Z", "#a9683f", 2.5) + flat("M132 38 128 84 102 106 114 70Z", "#874d2a", 0.7) + cut("M64 48C54 20 90 -4 130 8 160 14 186 6 198 -2 192 22 170 34 146 32 164 40 180 38 190 34 178 56 150 58 132 46 116 34 92 32 78 44L72 62Z", P.encre, 3) + flat("M80 56 98 60 96 66 82 64ZM126 56 108 60 110 66 124 64Z", P.blanc) + flat("M88 59 94 60.500 93 65 88 64ZM118 59 112 60.500 113 65 118 64Z", P.encre) + flat("M92 84C100 90 108 88 116 80L112 90 98 92Z", P.blanc),
  miroir: cut("M22 190 40 130 76 110H124L160 130 178 190Z", P.blanc, 4) + flat("M100 110H124L160 130 178 190H100Z", P.encre) + cut("M66 34 82 18H100V108L70 86Z", P.blanc, 3) + cut("M134 34 118 18H100V108L130 86Z", P.encre, 3) + flat("M74 54 94 58 92 66 76 64Z", P.encre) + flat("M126 54 106 58 108 66 124 64Z", P.blanc) + flat("M84 86H100V91H86Z", P.encre) + flat("M116 86H100V91H114Z", P.blanc) + cut("M60 40C56 10 80 -2 100 2V18C84 18 76 30 72 48Z", P.encre, 2) + cut("M140 40C144 10 120 -2 100 2V18C116 18 124 30 128 48Z", P.blanc, 2) + flat("M88 120 100 132 100 156 84 134Z", P.encre) + flat("M112 120 100 132 100 156 116 134Z", P.blanc),
  ortie: cut("M24 190 44 130 78 112H122L156 130 176 190Z", P.fonce, 4) + cut("M54 40 40 22 62 22 58 2 80 14 92 -4 102 12 118 -4 124 14 146 2 140 24 162 24 148 44 158 62 140 62 142 86 126 78 74 78 58 86 60 62 42 62Z", P.jade, 3) + cut("M72 40 88 26H114L128 40 126 78 100 102 74 78Z", "#6b3e26", 2) + cut("M70 66 100 74 130 66 126 94 100 112 74 94Z", P.jaune, 2) + line("M82 78 100 84 118 78M84 88 100 94 116 88", P.ocre, 2.5) + flat("M78 48 96 54 92 60 80 57ZM122 48 104 54 108 60 120 57Z", P.blanc) + flat("M86 52 92 54 90 59 85 57ZM114 52 108 54 110 59 115 57Z", P.encre) + cut("M34 140 50 128 54 150 40 160ZM166 140 150 128 146 150 160 160Z", P.jade, 1.5),
  doyenne: cut("M14 190 36 128 76 108H124L164 128 186 190Z", P.prune, 4) + cut("M60 112 80 100 100 116 120 100 140 112 128 134 114 126 100 142 86 126 72 134Z", P.blanc, 2.5) + cut(disc(100, 2, 26, 18, 3, 15), P.blanc, 2.5) + cut("M66 46C58 14 82 6 100 8S142 14 134 46L126 34H74Z", P.blanc, 2.5) + cut("M72 38 84 28H116L128 38 126 80 100 104 74 80Z", "#4f2d1e", 2) + cut(disc(85, 56, 15, 15, 2, 13), P.jaune, 1.5) + cut(disc(115, 56, 15, 15, 5, 13), P.jaune, 1.5) + flat(disc(85, 56, 10, 10, 3, 11), P.blanc) + flat(disc(115, 56, 10, 10, 6, 11), P.blanc) + flat(disc(86, 57, 4, 4, 1, 8), P.encre) + flat(disc(114, 57, 4, 4, 2, 8), P.encre) + flat("M88 86 100 82 112 86 100 91Z", P.rouge) + flat(disc(66, 72, 4, 6, 1, 8), P.jaune) + flat(disc(134, 72, 4, 6, 2, 8), P.jaune),
};
export const championSvg = (c: string) => svg(200, 196, at(0, 6, CHAMPION_ART[c] ?? CHAMPION_ART.basalte!), { y: -10 });
/** Postures : la garde, l'élan, le repos ; inconnue. 70 × 70. */
export const STANCE_ART: Record<string, string> = {
  garde: cut("M10 8 35 2 60 8 58 42 35 64 12 42Z", P.jade, 2.5) + flat("M35 2 60 8 58 42 35 64Z", P.fonce) + flat("M22 24H48V32H22Z", P.blanc),
  elan: cut("M4 28H38V12L66 35 38 58V42H4Z", P.rouge, 2.5) + flat("M4 35H38V42H4ZM38 35H66L38 58Z", P.brique),
  repos: line("M22 18 27 10 22 3M36 18 41 10 36 3", P.blanc, 3.5) + cut("M8 24H48L42 54H14Z", P.jaune, 2.5) + line("M47 30C62 28 62 46 44 46", P.jaune, 6) + cut("M4 55H54V62H4Z", P.encre, 1.5),
  inconnu: cut("M8 6 60 4 62 60 10 64Z", P.encre, 2.5) + flat("M22 22C24 10 48 10 48 24 48 34 38 34 38 42H30C30 30 40 30 40 24 40 18 32 18 30 24ZM30 47H38V55H30Z", P.jaune),
};
export const stanceSvg = (s: string) => svg(70, 68, STANCE_ART[s] ?? STANCE_ART.inconnu!);
/** Bottes : force, finesse, patience. 70 × 62. */
export const THRUST_ART: Record<string, string> = {
  force: cut("M14 6H56V28H14Z", P.encre, 2.5) + flat("M14 6H56V13H14Z", P.prune) + cut("M31 28H40V60H31Z", P.kraft, 2),
  finesse: cut("M8 56 14 50 40 22 62 2 48 28 20 54Z", P.blanc, 2) + line("M8 58 44 20", P.rouge, 3) + flat("M30 22 40 22 34 32 24 33Z", P.kraft),
  patience: cut("M14 4H54V12H14ZM14 50H54V58H14Z", P.encre, 1.5) + cut("M19 12H49L37 31 49 50H19L31 31Z", P.blanc, 2) + flat("M24 18H44L34 30ZM34 38 44 50H24Z", P.jaune),
};
export const thrustSvg = (t: string) => svg(70, 62, THRUST_ART[t]!);

// ───────── Vol des Notes ─────────
export const lockerSvg = (c: string, open: boolean) => svg(110, 130, cut("M4 4H102V124H4Z", c, 3) + (open ? flat("M10 10H96V118H10Z", P.nuit) : flat("M14 12H92V20H14ZM14 26H92V31H14Z", P.encre, 0.55)) + flat("M4 118H102V124H4Z", P.encre, 0.4));
export const SLIP = (c: string) => svg(40, 46, cut("M3 4 34 2 36 40 5 42Z", c, 1.5) + flat("M8 28H30V31H8ZM8 34H24V37H8Z", P.encre, 0.45));
export const PADLOCK = svg(34, 40, line("M9 18V11C9 1 25 1 25 11V18", P.encre, 5) + cut("M3 17H31V37H3Z", P.jaune, 2) + flat("M15 23H19V32H15Z", P.encre));
export const HAND = svg(60, 54, cut("M2 30 20 24 34 6 40 10 34 24 54 18 56 24 40 31 56 32 55 38 40 38 50 44 47 49 30 45 16 48 2 46Z", P.encre, 2) + flat("M2 30 14 26 12 48 2 46Z", P.rouge));

// ───────── Bataille Générale ─────────
/** Le gymnase, seul front sans salle dans l'annexe. 150 × 112, comme `ROOM_ART`. */
export const GYM = flat("M0 0H150V112H0Z", "#c9622a") + flat("M0 74H150V112H0Z", P.kraft) + line("M0 92H150M75 74V112", P.blanc, 3) + cut("M12 14H50V44H12Z", P.blanc, 2) + flat("M22 22H40V34H22Z", P.rouge) + line("M24 44H38M25 44 28 58M37 44 34 58M31 44V58", P.encre, 2) + cut("M92 10H98V74H92ZM134 10H140V74H134Z", P.encre, 1) + line("M98 24H134M98 36H134M98 48H134M98 60H134", P.jaune, 4) + flat(disc(70, 84, 9, 9, 3, 12), "#ff8a3d") + line("M61 84H79M70 75V93", P.encre, 1.5);
/** Ligne de front : une rangée de pupitres renversés. */
export const FRONTLINE = svg(34, 70, cut("M8 2 26 6 22 22 6 18ZM4 24 24 22 28 38 8 40ZM8 44 28 46 24 64 6 60Z", P.encre, 2) + flat("M10 5 24 8 22 14 9 11ZM8 27 23 25 24 31 9 33ZM10 47 26 49 25 55 9 53Z", P.jaune));
export const MEGAPHONE = svg(48, 44, cut("M4 16 16 14 38 2V40L16 28 4 28Z", P.rouge, 2) + flat("M30 7 38 2V40L30 35Z", P.blanc) + cut("M12 28 20 28 22 40H14Z", P.encre, 1));

/** Tête seule d'un agent, pour les plans vus de loin. */
export const headSvg = (l: AgentLook, team?: string) => svg(84, 84, at(-8, 6, agentBody(l, "face", team)));
export { sheet };
