import { TEINTE as T, fill, fondu, pose, rond, svg, trait } from "./trait";

/** Un élève de l'Académie : le même combattant qu'ailleurs, ici en courbes douces, éclairé par derrière. */
export type StudentLook = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const PEAU = [["#8d5636", "#5f3420"], ["#6a3f29", "#432416"], ["#a86a43", "#774426"], ["#4d2d20", "#2f1a12"]] as const;
const CHEVEUX = ["#1a1526", "#f2ead6", "#d9483b", "#f0933f", "#4763c4", "#1f8a72"] as const;
/** Cape, doublure. */
const CAPE = [["#214b52", "#e6ff7a"], ["#7a2f5c", "#f6c9a0"], ["#2f6b4f", "#f6c9a0"], ["#dfe6d2", "#d6468f"], ["#3c3f78", "#e6ff7a"]] as const;
/** Coiffures : derrière la tête, puis devant. Visage centré en (60, 56). */
const COIFFES: readonly (readonly [string, string])[] = [
  ["M32 62C20 52 24 40 30 36 26 26 34 18 42 20 46 8 60 6 66 14 78 8 90 18 88 30 98 38 98 52 88 62 90 40 74 30 60 30S30 40 32 62Z", "M35 52C36 38 44 30 52 28 50 34 52 38 54 40 60 34 66 30 70 28 72 34 74 38 78 40 82 44 84 48 85 52 86 34 74 22 60 22S34 34 35 52Z"],
  ["M32 50C28 24 42 12 60 12S92 24 88 50C88 74 96 92 94 112 88 108 84 106 80 110L40 110C36 106 32 108 26 112 24 92 32 74 32 50Z", "M35 54C34 36 42 26 58 24 56 34 46 42 35 54ZM85 54C86 36 78 26 58 24 64 34 74 42 85 54Z"],
  ["M60 4C84 2 102 18 100 42 100 60 92 70 84 74L36 74C28 70 20 60 20 42 18 18 36 2 60 4Z", "M36 50C36 36 46 29 60 29S84 36 84 50C86 32 76 22 60 22S34 32 36 50Z"],
  ["M50 24C40 16 44 2 60 0 76 2 80 16 70 24 84 26 90 38 88 54L32 54C30 38 36 26 50 24Z", "M35 52C36 36 46 28 60 28S84 36 85 52C80 42 72 37 60 37S40 42 35 52Z"],
  ["M34 56C28 30 40 14 62 14 80 14 92 28 88 52 96 58 104 72 98 88 100 100 94 108 88 112 90 98 84 90 82 78ZM88 60C92 66 92 72 88 78", "M35 56C32 34 46 24 62 23 78 25 86 36 85 54 80 42 70 36 62 34 54 44 44 50 35 56Z"],
  ["M30 72C26 34 38 14 60 14S94 34 90 72C86 80 80 80 76 76L44 76C40 80 34 80 30 72Z", "M34 60C32 38 44 25 60 25S88 38 86 60C82 50 80 44 78 40 66 42 52 42 42 40 38 46 36 52 34 60Z"],
  ["M38 34C22 36 12 26 16 14 24 2 42 6 46 18 54 13 66 13 74 18 78 6 96 2 104 14 108 26 98 36 82 34 88 42 88 50 86 58L34 58C32 50 32 42 38 34Z", "M35 52C36 36 46 27 60 27S84 36 85 52C80 44 72 34 60 34S40 44 35 52Z"],
  ["M32 54C28 26 42 12 60 12S92 26 88 54C90 70 90 84 86 102 82 104 80 100 80 96 78 102 74 102 72 98L48 98C46 102 42 102 40 96 40 100 38 104 34 102 30 84 30 70 32 54Z", "M35 56C34 36 46 25 60 25S86 36 85 56C82 48 80 42 76 38 74 42 72 44 70 38 64 42 60 42 56 38 52 44 48 44 45 38 40 42 38 48 35 56Z"],
];
const MARQUE: readonly ((c: string) => string)[] = [() => "", () => trait("M76 58C74 64 74 68 76 74", "#fffef2", 1.8, 0.8), (c) => trait("M40 66 46 68M39 71 46 72M80 66 74 68M81 71 74 72", c, 2), () => fill(rond(60, 41, 2.6), "#fffef2", 0.9) + trait("M60 35V32M54 38 52 36M66 38 68 36", "#fffef2", 1.4, 0.8), (c) => fill(rond(43, 68, 1.7) + rond(48, 71, 1.7) + rond(77, 68, 1.7) + rond(72, 71, 1.7), c)];

/** Buste, cadré sur 120 × 140. `camp` : couleur d'école, à la place de la cape. */
export function eleve(l: StudentLook, vu: "face" | "dos" = "face", camp?: string): string {
  const [peau, creux] = PEAU[l.skin % 4]!, poil = CHEVEUX[l.hairColor % 6]!, [cape, doublure] = CAPE[l.outfit % 5]!, [derriere, devant] = COIFFES[l.hair % 8]!, tissu = camp ?? cape;
  const g = fondu([[0, tissu], [1, T.nuit]]), visage = "M38 48C38 34 47 28 60 28S82 34 82 48C82 64 74 78 60 80 46 78 38 64 38 48Z", halo = l.hairColor % 6 === 0 ? "#6e9c96" : "#fffef2";
  const corps = "M4 140C6 116 18 102 38 96 46 104 74 104 82 96 102 102 114 116 116 140Z", col = "M38 97C36 88 42 80 48 78 52 90 68 90 72 78 78 80 84 88 82 97 74 108 46 108 38 97Z";
  const bas = `<defs>${g.def}</defs>` + fill(corps, g.url) + trait("M6 132C10 116 20 106 38 98M114 132C110 116 100 106 82 98", T.aube, 1.6, 0.7);
  if (vu === "dos") return bas + fill("M50 74H70V96C64 102 56 102 50 96Z", creux) + fill(col, tissu) + trait("M38 97C46 108 74 108 82 97", doublure, 2.4) + fill(visage, creux) + fill(derriere, poil) + fill("M36 50C34 28 46 18 60 18S86 28 84 50C84 66 76 76 60 77 44 76 36 66 36 50Z", poil) + trait("M36 48C36 30 46 20 60 20S84 30 84 48", halo, 1.5, 0.45) + trait("M60 110C54 120 54 128 60 138M60 110C66 120 66 128 60 138", doublure, 1.8, 0.8);
  const oeil = l.eyes % 4, y = 57, paupiere = oeil === 1 ? "M43 57C46 60 51 60 54 57M66 57C69 60 74 60 77 57" : oeil === 3 ? "M42 53C46 51 51 52 54 55M66 55C69 52 74 51 78 53" : "M42 56C45 52 51 52 54 56M66 56C69 52 75 52 78 56";
  return fill(derriere, poil) + bas + fill("M50 72H70V94C64 100 56 100 50 94Z", creux) + fill(col, tissu) + trait("M38 97C46 108 74 108 82 97", doublure, 2.4) + fill(rond(60, 104, 4.5), doublure)
    + fill(visage, peau) + fill("M82 48C82 64 74 78 60 80 70 72 75 60 74 44Z", creux, 0.55) + (oeil === 1 ? "" : fill(rond(48.5, y, 3.1, 3.8) + rond(71.5, y, 3.1, 3.8), "#10090d") + fill(rond(49.6, y - 1.4, 1.1) + rond(72.6, y - 1.4, 1.1), "#fffef2")) + trait(paupiere, "#10090d", 2.3) + trait("M44 48C47 46 51 46 54 48M66 48C69 46 73 46 76 48", l.hairColor % 6 === 1 ? "#b9ac8f" : poil, 2.2)
    + trait("M59 63C58 66 59 67 61 67", creux, 1.7) + trait(oeil === 3 ? "M54 73C58 72 63 72 66 71" : "M53 72C57 76 63 76 67 72", "#3a1712", 2) + MARQUE[l.mark % 5]!(doublure) + fill(devant, poil) + trait("M37 47C38 32 47 25 60 25", halo, 1.6, 0.55);
}
export const eleveSvg = (l: StudentLook, vu: "face" | "dos" = "face", camp?: string) => svg(120, 140, eleve(l, vu, camp));
/** Les deux écoles : l'Académie du Fromager, l'Institut de la Falaise. */
export const ECOLE = ["#1f9c8a", "#c2477f"] as const;

/** Le directeur Obam, qui a perdu un bras contre un fléau et n'en parle jamais : grande cape, bâton, demi-sourire. */
export const directeur = svg(180, 300, (() => { const g = fondu([[0, "#2c7a72"], [1, T.abysse]]), h = fondu([[0, T.aube], [1, T.corail]]); return `<defs>${g.def}${h.def}</defs>` + trait("M146 60C150 140 148 220 150 296", "#7c5a3c", 6) + trait("M146 60C132 40 152 24 162 40", "#7c5a3c", 6)
  + fill("M20 300C22 200 34 130 60 112 78 122 104 122 122 112 146 132 156 210 162 300Z", g.url) + fill("M92 118C84 170 84 240 96 300L120 300C104 240 104 170 112 116Z", h.url, 0.9) + trait("M24 280C30 200 40 140 62 114M158 280C152 200 140 140 120 114", T.aube, 2, 0.7)
  + fill("M80 88H102V116C96 124 86 124 80 116Z", "#2f1a12") + fill("M64 60C64 40 76 32 91 32S118 40 118 60C118 82 108 98 91 100 74 98 64 82 64 60Z", "#4d2d20") + fill("M62 58C60 34 74 22 91 22S122 34 120 58C116 46 110 40 104 38 92 42 78 40 72 42 66 46 64 52 62 58Z", "#e8e4d4")
  + fill("M70 84C76 96 82 100 91 102 100 100 106 96 112 84 112 104 102 116 91 116S70 104 70 84Z", "#e8e4d4") + fill(rond(80, 66, 2.8, 3.4) + rond(102, 66, 2.8, 3.4), "#10090d") + trait("M74 60C78 57 82 57 86 60M96 60C100 57 104 57 108 60", "#e8e4d4", 3) + trait("M84 86C90 90 98 88 102 83", "#2a120e", 2.4) + trait("M91 66C89 74 90 76 94 76", "#2f1a12", 2) + pose(130, 118, fill(rond(16, 16, 13), "#4d2d20") + trait("M8 12 24 10M7 18 25 16M9 24 23 22", "#2f1a12", 1.4), { s: 0.9 }); })());
