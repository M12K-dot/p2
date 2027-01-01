import { INK as I, cutline, dot, p, svg } from "./encre";

/** Douze habitués de Port-Brume. Le visage vient du rang dans la liste ; les cinq détails, de l'affaire. */
type Face = { jaw: string; lit: string; nose: string; mouth: string; hair: string; tone: string };
const oval = (w: number, chin: number) => `M${60 - w} 52C${60 - w} 34 ${60 + w} 34 ${60 + w} 52C${60 + w} 68 ${60 + w * 0.7} ${chin} 60 ${chin + 3}C${60 - w * 0.7} ${chin} ${60 - w} 68 ${60 - w} 52Z`;
const half = (w: number, chin: number, edge: number) => `M${60 - w} 52C${60 - w} 36 ${60 - 4} 36 ${60 + edge} 38L${62 + edge} 56 ${57 + edge} 66 ${60 + edge * 0.6} ${chin + 2}C${60 - w * 0.6} ${chin + 1} ${60 - w} 68 ${60 - w} 52Z`;
const TONES = ["#c98d5e", "#8d5b3a", "#e2b48c", "#6f452c"] as const;
const F = (w: number, chin: number, edge: number, nose: string, mouth: string, hair: string, tone: number): Face => ({ jaw: oval(w, chin), lit: half(w, chin, edge), nose, mouth, hair, tone: TONES[tone]! });
/** Cheveux derrière la tête : ce qui dépasse du couvre-chef. */
const H = {
  ras: "", rond: "M36 50C30 34 44 24 60 24S90 34 84 50L82 60 78 46H42L38 60Z", long: "M38 40C32 56 36 78 30 92L46 94 48 60 72 60 74 94 90 92C84 78 88 56 82 40Z", frise: "M36 44C26 46 26 60 34 64 28 72 36 82 44 78L46 56 74 56 76 78C84 82 92 72 86 64 94 60 94 46 84 44Z",
  nattes: "M38 46 32 90 40 92 45 60ZM82 46 88 90 80 92 75 60Z", carre: "M36 42 34 76 48 78V50H72V78L86 76 84 42Z", chignon: "M40 40C38 30 82 30 80 40L84 54H36ZM84 40A9 9 0 1 1 84 58Z", barbe: "M40 58C40 82 50 92 60 92S80 82 80 58L72 70H48Z",
};
const WHO: Face[] = [
  F(21, 80, 2, "M60 52 56 64 61 65Z", "M53 71 62 70 61 73Z", H.carre, 2), F(23, 82, 4, "M61 50 55 65 63 66Z", "M52 72 63 72 62 75Z", H.barbe, 1), F(20, 82, 0, "M59 50 55 63 60 64Z", "M53 71 61 72 55 74Z", H.long, 0), F(22, 80, 3, "M61 50 56 64 63 65Z", "M53 71 64 70 63 74Z", H.ras, 3),
  F(23, 78, 1, "M60 52 56 62 61 63Z", "M52 70 62 71 57 73Z", H.chignon, 2), F(19, 85, 2, "M61 48 54 66 62 67Z", "M54 74 63 73 62 75Z", H.rond, 2), F(21, 80, 0, "M59 52 55 63 60 64Z", "M52 70 61 70 57 74Z", H.nattes, 3), F(24, 80, 4, "M62 50 56 64 64 65Z", "M53 71 65 71 64 74Z", H.barbe, 0),
  F(20, 79, 1, "M60 51 56 62 61 63Z", "M53 70 62 69 58 73Z", H.frise, 1), F(22, 84, 3, "M61 49 55 65 62 66Z", "M53 73 63 74 62 76Z", H.ras, 1), F(22, 79, 0, "M59 52 55 63 60 64Z", "M52 71 61 70 57 73Z", H.frise, 3), F(20, 83, 3, "M61 49 56 65 62 66Z", "M54 72 63 72 62 74Z", H.rond, 0),
];
const COATS = [
  cutline("M60 108 46 126 52 134 44 150M60 108 74 126 68 134 72 150", 1.8, I.brouillard),
  [-34, -24, -14, 14, 24, 34].map((x) => cutline(`M${60 + x * 0.72} ${100 + Math.abs(x) * 0.18}L${60 + x * 1.12} 150`, 2.6, I.brouillard, "butt")).join(""),
  [-32, -17, 17, 32].map((x) => cutline(`M${60 + x * 0.75} ${101 + Math.abs(x) * 0.18}L${60 + x * 1.05} 150`, 1.6, I.brouillard, "butt")).join("") + [114, 127, 140].map((y) => cutline(`M${26 - (y - 114) * 0.3} ${y}H${94 + (y - 114) * 0.3}`, 1.6, I.brouillard, "butt")).join(""),
];
const COLLARS = [
  p("M38 84C44 98 76 98 82 84L88 96C80 112 40 112 32 96Z", I.pale) + p("M62 104 78 102 84 138 70 141Z", I.pale) + cutline("M36 97C48 107 72 107 84 97M66 112 80 110M68 122 82 120M69 132 83 130", 1.6, I.noir),
  p("M44 88 60 100 76 88 84 98 68 116 60 104 52 116 36 98Z", I.pale) + p("M55 101H65L67 108 63 113 68 140 60 148 52 140 57 113 53 108Z", I.noir) + cutline("M55 124 65 119M54 134 66 128", 1.8, I.brume),
  p("M30 104 33 70 48 88 60 98 72 88 87 70 90 104 60 116Z", I.noir) + cutline("M33 72 47 91 58 101M87 72 73 91 62 101", 2, I.brouillard),
];
const EYES = [
  dot(49, 55, 8.5, I.noir) + dot(71, 55, 8.5, I.noir) + dot(49, 55, 6.2, I.pale) + dot(71, 55, 6.2, I.brouillard) + cutline("M57 54H63M41 53 36 50M79 53 84 50", 2, I.noir) + dot(50, 56, 2, I.noir) + dot(72, 56, 2, I.noir),
  p("M37 50H83L81 59C78 64 66 64 62 56H58C54 64 42 64 39 59Z", I.noir) + cutline("M43 54 48 53M66 54 71 53", 1.8, I.pale),
  p("M42 55C46 51 52 51 55 55 51 57 46 57 42 55Z", I.pale) + dot(49, 54.6, 2.1, I.noir) + p("M65 55C68 51 74 51 78 55 74 57 69 57 65 55Z", I.brouillard) + dot(71, 54.600, 2.1, I.noir) + cutline("M41 49 54 48M66 48 79 49", 2.4, I.noir),
];
const HATS = [
  p("M18 44C34 36 40 38 42 34L45 14C52 8 58 14 62 12S74 8 77 15L79 34C82 38 88 37 103 43 90 52 74 49 60 49S30 53 18 44Z", I.noir) + p("M42 33 79 33 80 39C68 43 52 43 41 39Z", I.brume) + cutline("M48 16 46 29M22 44C32 47 40 45 48 45", 1.8, I.brouillard),
  p("M35 48C30 24 44 12 60 12S90 24 85 48C74 38 46 38 35 48Z", I.pale) + p("M84 42 98 34 96 48 104 58 88 52Z", I.pale) + cutline("M38 42C46 26 62 18 78 20M42 38C54 30 70 28 84 34M60 13C58 20 50 28 40 32", 2, I.noir) + cutline("M88 44 96 40M89 49 98 53", 1.6, I.noir),
  p("M34 40C34 20 48 14 64 14 84 14 90 28 88 40L86 45H36Z", I.noir) + p("M26 46C36 38 60 38 74 42L70 50C56 46 40 47 28 52Z", I.noir) + cutline("M61 15C54 22 50 30 50 38M61 15C72 20 78 30 79 40M30 48C42 42 58 43 70 47", 1.8, I.brouillard) + dot(61, 14, 2.6, I.brouillard),
];
const HANDS = [
  p("M100 78 106 78 107 92 116 142 103 150 90 142 99 92Z", I.noir) + cutline("M103 92V148M103 92 96 140M103 92 110 140", 1.4, I.brouillard) + cutline("M103 78V64C103 56 114 56 114 64", 3.4, I.pale),
  cutline("M104 150V72C104 60 88 60 88 70", 4.6, I.noir) + cutline("M104 150V72C104 60 88 60 88 70", 2.4, I.pale),
  p("M78 118H114V146H78Z", I.noir) + cutline("M79 119H113V145H79Z M79 130H113M89 118V112H103V118", 1.8, I.pale) + dot(96, 130, 2.4, I.lampe),
];
/** Le portrait d'un suspect : `t` = coiffe, yeux, col, main, manteau. Cadre 120 × 150. */
export function suspectBody(who: number, t: readonly number[]): string {
  const f = WHO[who % WHO.length]!;
  return p(f.hair || "M0 0Z", I.noir) + p("M50 74H70V96L60 104 50 96Z", f.tone) + p("M60 74H70V96L60 104Z", I.noir, 0.75)
    + p("M10 150C12 118 24 104 46 96L60 106 74 96C96 104 108 118 110 150Z", I.noir) + COATS[t[4]!]! + COLLARS[t[2]!]!
    + p(f.jaw, I.noir) + p(f.lit, f.tone) + (f.hair === H.barbe ? p("M39 60C40 80 50 88 61 87L62 74 50 76 46 66Z", I.noir) : "") + p(f.nose, I.noir) + p(f.mouth, f.hair === H.barbe ? f.tone : I.noir) + EYES[t[1]!]! + HATS[t[0]!]! + HANDS[t[3]!]!;
}
export const suspectSvg = (who: number, t: readonly number[]) => svg(120, 150, suspectBody(who, t));

export type Look = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const SKIN = ["#a4683f", "#7d4a2c", "#c48555", "#5c3521"] as const, TINT = ["#34565a", "#e8eee0", "#d3122a", "#c87a3a", "#5b7fa8", "#6fa07f"] as const;
/** Détective : col relevé, visage à demi éclairé, la chevelure du combattant réduite à sa découpe. Cadre 100 × 112. */
const MANES = [
  "M26 46 14 40 24 34 14 22 30 24 28 8 42 16 52 4 60 16 74 8 74 24 88 22 80 36 88 44 76 50 72 32 50 26 30 34Z", "M26 34C24 14 38 8 50 8S78 14 76 34L82 78 72 82 70 38 50 28 32 38 30 82 20 78Z", "M50 4C74 2 92 16 90 36 90 50 80 56 74 52L72 34 50 26 28 34 26 52C18 54 10 46 12 34 10 14 28 4 50 4Z", "M29 42C27 32 32 25 39 23L34 6 45 13 51 0 58 11 69 5 63 23C70 26 73 33 71 42L68 32 50 28 33 32Z",
  "M26 44C22 20 36 8 54 9 84 10 94 24 90 44L86 72 78 62 74 34 54 24 32 34Z", "M24 50C18 22 34 6 52 7S84 20 78 48L82 60 74 58 72 34 56 26 34 34 30 58Z", "M24 40C14 32 18 16 30 14 36 2 54 4 58 10 70 2 84 14 80 24 92 32 86 46 76 48L72 32 50 26 30 34Z", "M20 66C16 28 30 8 50 8S84 28 80 66L70 66 70 36 50 26 30 36 30 66Z",
];
const BADGES = [cutline("M44 100 50 106 58 96", 3, I.lampe), dot(68, 98, 4, I.lampe), p("M64 92H76V104H64Z", I.lampe), p("M70 90 74 98 82 99 76 105 78 112 70 108 62 112 64 105 58 99 66 98Z", I.lampe), cutline("M62 100H78M62 105H74", 2.6, I.lampe)];
export function detectiveBody(l: Look, team?: number): string {
  const skin = SKIN[l.skin % 4]!, band = TINT[l.hairColor % 6]!, coat = team === undefined ? I.petrole : team ? "#3a4a70" : "#6b1420";
  return p("M8 112C10 90 22 80 38 76H62C78 80 90 90 92 112Z", I.noir) + p("M8 112C10 90 22 80 38 76L50 90 44 112Z", coat) + p("M28 84 32 58 46 76 50 86 54 76 68 58 72 84 50 96Z", I.noir) + cutline("M32 60 45 78 49 88M68 60 55 78 51 88", 1.6, I.brouillard)
    + p("M29 44C29 28 71 28 71 44 71 60 62 72 50 74 38 72 29 60 29 44Z", I.noir) + p("M29 44C29 30 46 30 52 31L54 46 49 58 52 73C38 72 29 60 29 44Z", skin)
    + p("M36 46C40 42 46 43 48 46 44 49 39 49 36 46Z", I.pale) + dot(43, 46, 2, I.noir) + cutline("M35 40 48 40", 2.4, I.noir) + p("M56 46C59 43 64 43 66 46 63 48 59 48 56 46Z", I.brume) + (l.mark % 5 === 1 ? cutline("M34 50 40 60", 1.8, I.pale) : l.mark % 5 === 3 ? p("M38 54 45 53 44 58Z", I.pale) : "") + p("M42 63 51 62 50 66Z", I.noir)
    + p(MANES[l.hair % 8]!, I.noir) + cutline(["M34 28 46 20M54 14 60 22", "M31 30C34 18 44 14 52 13", "M22 24C28 14 40 10 52 10", "M44 20 50 8", "M34 26C40 16 56 14 68 18", "M31 30C34 18 46 12 56 13", "M26 26C30 16 42 12 50 14", "M27 42C28 22 40 13 52 13"][l.hair % 8]!, 3, band) + BADGES[l.outfit % 5]!;
}
export const detectiveSvg = (l: Look, team?: number) => svg(100, 112, detectiveBody(l, team));

/** Madame Minuit, qui tient le Bureau : une voilette, une lampe, et la patience. Cadre 170 × 220. */
export const minuitBody = p("M6 220C10 150 40 128 66 116L85 130 106 116C132 128 160 150 164 220Z") + p("M6 220C10 150 40 128 66 116L85 130 74 220Z", I.petrole) + cutline("M66 118 58 150 72 160 64 220", 2.4, I.brouillard)
  + p("M68 92H102V122L85 138 68 122Z", "#4a2b1c") + p("M48 72C48 40 122 40 122 72 122 98 106 114 85 118 64 114 48 98 48 72Z") + p("M48 72C48 44 78 44 88 46L92 70 84 90 88 117C64 114 48 98 48 72Z", "#7d4a2c") + p("M62 74C68 68 78 69 82 74 76 79 68 79 62 74Z", I.pale) + dot(73, 74, 3.4, I.noir) + p("M96 74C100 70 108 70 112 74 107 78 101 78 96 74Z", I.brume) + p("M70 99C78 95 86 96 90 99 84 104 76 104 70 99Z", I.rouge) + dot(54, 96, 4, I.lampe) + cutline("M60 64 84 63", 3, I.noir)
  + p("M20 58C44 40 54 44 60 38 64 20 82 12 102 18 118 22 122 34 124 42 134 46 144 46 154 50 138 66 110 62 88 62S44 68 20 58Z") + cutline("M26 57C44 60 60 57 78 57M66 34C74 24 90 20 104 24", 2.4, I.brouillard) + p("M118 40C132 30 134 14 150 8 148 24 142 38 124 46Z", I.rouge);
export const minuitSvg = svg(170, 220, minuitBody);
/** Virgule, le chat du Bureau, assis de dos sur un dossier. */
export const virguleBody = p("M20 84C14 58 24 44 30 38L26 16 38 26H50L62 16 58 38C66 46 74 60 68 84Z") + cutline("M66 80C86 84 92 66 82 58 76 54 72 60 76 63", 6, I.noir) + p("M34 30 40 28 39 34ZM54 30 48 28 49 34Z", I.lampe) + cutline("M28 60C24 68 24 76 26 82", 2, I.brouillard);
export const virguleSvg = svg(94, 88, virguleBody);
