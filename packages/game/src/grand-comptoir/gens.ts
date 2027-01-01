import { E, p, pose, rosace, rond, svg, tailles, trait } from "./encre";

/** Même structure que les combattants de l'arène : un élève garde son visage d'un univers à l'autre. */
export type Look = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const PEAU = [["#6b3522", "#4a2116"], ["#8f4c2f", "#6b3522"], ["#b56f45", "#8f4c2f"], ["#dc9d70", "#b56f45"]] as const;
const CRIN = [[E.nuit, E.violet], [E.vermillon, "#8f1a10"], [E.or, E.cuivre], [E.vert, "#00453a"], [E.violet, E.nuit], ["#fbeee4", E.mauve]] as const;
/** Manteau, revers, foulard. */
const HABIT = [[E.encre, E.violet, E.vermillon], [E.vert, "#00453a", E.or], ["#8f1a10", E.vermillon, E.clair], [E.violet, E.encre, E.menthe], [E.cuivre, "#7a3a14", E.encre]] as const;

/** Le visage : une mâchoire taillée au couteau, un nez long, la moitié gauche dans l'ombre des tailles. */
const FACE = "M34 44L33 70L41 92L54 106H66L79 92L87 70L86 44Z", OMBRE = "M34 44L33 70L41 92L54 106H60L56 92L50 78L52 60L50 44Z";
const CHEVEUX: ((a: string, b: string) => { back: string; front: string })[] = [
  // en crête rejetée
  (a, b) => ({ back: p("M28 52L22 26L36 30L38 10L52 22L62 4L70 20L88 8L86 28L100 30L90 54Z", a), front: p("M30 56L33 36L48 42L56 30L64 41L78 30L88 56L84 42L60 46L38 44Z", a) + trait("M44 34L52 24M64 32L72 18M80 34L88 26", 1.6, b) }),
  // long et lisse
  (a, b) => ({ back: p("M26 112V44Q26 12 60 12Q94 12 94 44V112L80 104V60H40V104Z", a), front: p("M30 56Q32 26 62 24L50 44Z M62 24Q88 26 90 56L74 44Z", a) + trait("M31 70V104M89 70V104M36 74V100", 1.4, b) }),
  // boule serrée
  (a, b) => ({ back: Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (0.98 + (i / 12) * 1.04); return rond(60 + Math.cos(t) * 32, 46 + Math.sin(t) * 28, 10.5, a); }).join("") + p("M30 48Q30 16 60 16Q90 16 90 48Z", a), front: p("M33 50Q40 34 60 34Q80 34 87 50Q74 42 60 42Q46 42 33 50Z", a) + Array.from({ length: 9 }, (_, i) => rond(38 + (i % 5) * 11, 22 + Math.floor(i / 5) * 9 + (i % 2) * 3, 1.7, b)).join("") }),
  // nattes ramenées en chignon
  (a, b) => ({ back: p("M44 16Q44 -2 60 -2Q76 -2 76 16Z", a) + p("M30 52Q28 14 60 14Q92 14 90 52Z", a), front: p("M32 52Q34 30 60 30Q86 30 88 52Q80 38 60 38Q40 38 32 52Z", a) + trait("M40 40Q44 22 54 15M50 37Q52 24 57 15M70 37Q68 24 63 15M80 40Q76 22 66 15M48 8H72", 1.5, b) }),
  // coupe droite, frange coupée
  (a, b) => ({ back: p("M27 84V40Q28 14 60 14Q92 14 93 40V84H82V50H38V84Z", a), front: p("M32 54V36Q40 24 60 24Q80 24 88 36V54L80 50L74 55L66 50L58 55L50 50L42 55Z", a) + trait("M40 32V48M50 29V47M60 28V48M70 29V47M80 32V48", 1.2, b) }),
  // tresses tombantes
  (a, b) => ({ back: [26, 34, 86, 94].map((x, i) => p(`M${x - 5} 40H${x + 5}L${x + 4} ${104 + (i % 2) * 8}L${x} ${114 + (i % 2) * 8}L${x - 4} ${104 + (i % 2) * 8}Z`, a) + trait([54, 66, 78, 90].map((y) => `M${x - 5} ${y}L${x + 5} ${y + 5}`).join(""), 1.4, b)).join("") + p("M28 50Q28 14 60 14Q92 14 92 50Z", a), front: p("M33 54Q36 28 60 28Q84 28 87 54Q72 34 60 40Q48 34 33 54Z", a) + trait("M60 16V38", 1.6, b) }),
  // rasé, tracé net
  (a, b) => ({ back: "", front: p("M34 46Q33 24 60 23Q87 24 86 46L80 38H40Z", a) + p("M34 46Q33 24 60 23Q87 24 86 46L80 38H40Z", tailles(0, 2.4, 0.8, b)) }),
  // mèche lourde sur l'œil
  (a, b) => ({ back: p("M30 62L26 34Q34 10 64 12Q92 14 94 38L90 64Z", a), front: p("M31 58Q30 30 58 24Q86 20 90 52L80 40Q70 46 60 70L56 48Q44 44 31 58Z", a) + trait("M62 30Q58 44 60 60M72 28Q68 36 66 46", 1.5, b) }),
];
const YEUX: ((c: string) => string)[] = [
  () => p("M40 63L55 60L54 67L43 68Z", E.clair) + p("M66 60L80 63L77 68L67 67Z", E.clair) + rond(49.500, 64, 2.700, E.nuit) + rond(71, 64, 2.700, E.nuit) + p("M37 58L56 55L55 60.500L39 62.500ZM65 55L83 58L81 62.500L66 60.500Z", E.nuit),
  () => p("M39 60H56V69H42ZM65 60H81L78 69H65Z", E.clair) + rond(49, 65, 3.400, E.vert) + rond(71.500, 65, 3.400, E.vert) + rond(49, 65, 1.500, E.nuit) + rond(71.500, 65, 1.500, E.nuit) + p("M38 54L57 58V62L39 60ZM64 58L82 54L81 60L64 62Z", E.nuit),
  () => p("M37 65Q47 58 57 65Q47 70 37 65ZM64 65Q74 58 83 65Q74 70 64 65Z", E.clair) + rond(47.500, 64.500, 3, E.vermillon) + rond(73, 64.500, 3, E.vermillon) + trait("M36 64Q47 56 57 64M64 64Q74 56 84 64", 2.600, E.nuit),
  () => p("M39 62L56 64L55 68.500L42 67ZM65 64L81 62L78 67L66 68.500Z", E.clair) + rond(49.500, 65.700, 2.300, E.nuit) + rond(71, 65.700, 2.300, E.nuit) + p("M37 56L57 61V64.500L38 61ZM64 61L83 56L82 61L64 64.500Z", E.nuit) + trait("M43 72L54 73M67 73L77 72", 1, E.nuit),
];
const SIGNE: string[] = ["", trait("M72 72L82 86M80 72L74 84", 2, E.clair), rond(48, 38, 3.400, E.vermillon) + rond(60, 35, 3.400, E.vermillon) + rond(72, 38, 3.400, E.vermillon), trait("M34 63H40M57 63H64M81 63H86", 2, E.or) + `<circle cx="48.500" cy="64" r="9" fill="none" stroke="${E.or}" stroke-width="2.200"/><circle cx="72" cy="64" r="9" fill="none" stroke="${E.or}" stroke-width="2.200"/>`, p("M30 47L90 47L88 39L32 39Z", E.vermillon) + p("M30 47L90 47L88 39L32 39Z", tailles(90, 5, 1.400, E.or))];
export type Mine = "calme" | "rire" | "peine";
const BOUCHE: Record<Mine, string> = { calme: trait("M51 91L69 90", 2.400, E.nuit) + trait("M55 96H65", 1.200, E.nuit), rire: p("M48 87L72 86L67 97H53Z", E.nuit) + p("M50.500 88L69.500 87.300L68 90.500H52Z", E.clair), peine: trait("M51 95Q60 87 69 95", 2.400, E.nuit) };

/** Un buste de face, 120 sur 150. */
export function buste(l: Look, o: { mine?: Mine } = {}): string {
  const [peau, creux] = PEAU[l.skin % 4]!, [a, b] = CRIN[l.hairColor % 6]!, [drap, revers, foulard] = HABIT[l.outfit % 5]!, h = CHEVEUX[l.hair % 8]!(a, b);
  const corps = p("M4 150L14 122L44 110H76L106 122L116 150Z", drap) + p("M4 150L14 122L44 110L52 150Z", tailles(45, 3.200, 1.100, E.nuit)) + p("M48 94H72V116L60 126L48 116Z", peau) + p("M48 94H72V102L60 114L48 106Z", creux)
    + p("M44 109L60 130L54 150H40L30 116Z", revers) + p("M76 109L60 130L66 150H80L90 116Z", revers) + p("M49 112L60 122L71 112L74 118L62 130L67 146L60 142L53 146L58 130L46 118Z", foulard);
  const tete = p("M31 60L27 66L30 78L36 80ZM89 60L93 66L90 78L84 80Z", peau) + p(FACE, peau) + p(OMBRE, creux) + p(OMBRE, tailles(-45, 3, 1, E.nuit)) + p("M60 60L57 82L64 83L62 78Z", creux) + trait("M57 82L64 83", 1.800, E.nuit);
  return svg(120, 150, h.back + corps + tete + YEUX[l.eyes % 4]!(creux) + BOUCHE[o.mine ?? "calme"] + h.front + SIGNE[l.mark % 5]);
}
const coeur = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
/** L'effigie : un buste dans son médaillon, comme sur un billet. */
export function effigie(l: Look, o: { mine?: Mine; bord?: string; fond?: string; eteint?: boolean } = {}): string {
  const bord = o.bord ?? E.encre, fond = o.fond ?? E.peche, id = `m${l.hair}${l.hairColor}${l.skin}${l.eyes}${l.mark}${l.outfit}`;
  const b = coeur(buste(l, o)), body = `<clipPath id="${id}"><ellipse cx="60" cy="66" rx="47" ry="55"/></clipPath><ellipse cx="60" cy="66" rx="55" ry="63" fill="${bord}"/><ellipse cx="60" cy="66" rx="51" ry="59" fill="${E.clair}"/><ellipse cx="60" cy="66" rx="47" ry="55" fill="${fond}"/><g clip-path="url(#${id})">${rosace(60, 60, 70, { n: 7, petales: 16, creux: 0.1, c: bord, w: 0.7, trou: 0.45 })}${pose(6, 2, b, { s: 0.9 })}${o.eteint ? `<rect width="120" height="132" fill="${E.encre}" opacity=".55"/>` : ""}</g>`;
  return svg(120, 132, body);
}
