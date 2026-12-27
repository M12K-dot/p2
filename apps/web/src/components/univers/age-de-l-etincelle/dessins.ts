import { FUMERON, TISON, artisanSvg, type ArtisanLook, type Outil } from "@p2/game/src/age-de-l-etincelle/artisans";
import { M, at, b, beams, c, g, gear, hach, inner, p, svg, t } from "@p2/game/src/age-de-l-etincelle/mineral";
import { OBJETS, type Objet } from "@p2/game/src/age-de-l-etincelle/objets";

/** Les images de l'univers qui ne vivent pas dans une scène : vignettes, histoire, coupe de la vallée. */
const W = 160, H = 120, o = (k: Objet, x: number, y: number, s = 0.5, r = 0) => at(x, y, OBJETS[k], { s, r });
const L = (hair: number, hairColor: number, skin: number, outfit: number, eyes = 0, mark = 0): ArtisanLook => ({ hair, hairColor, skin, outfit, eyes, mark });
const who = (l: ArtisanLook, x: number, y: number, s: number, x2: { tool?: Outil; team?: string; dos?: boolean } = {}) => at(x, y, inner(artisanSvg(l, x2)), { s });
const ground = (y: number, fill: string, h = H, w = W) => b(`M-4 ${y}C${w * 0.3} ${y - 4} ${w * 0.6} ${y + 5} ${w + 4} ${y - 1}V${h + 4}H-4Z`, fill);
const sky = (fill: string, w = W, h = H) => p(`M0 0H${w}V${h}H0Z`, fill);

/** Une vignette par mode : dans l'alcôve de la vallée, puis en tête de la fiche. */
export const VIGNETTE: Record<string, string> = {
  "la-renaissance": svg(W, H, sky("#2c3f63") + c(24, 20, 9, M.soufre, 0) + hach(48, 14, 22, 5, 9, -20, 4, "#ffffff66") + o("phare", 92, 0, 0.88) + ground(88, M.terre) + o("foyer", 46, 44, 0.62) + who(L(1, 0, 1, 1), 2, 38, 0.58, { tool: "souffleur" }) + hach(8, 112, 24, 0, 12, -8, 6, "#ffffff40")),
  "le-laboratoire": svg(W, H, sky("#9fc9b8") + hach(12, 20, 26, 3, 12, -60, 6, "#ffffff80") + b("M-4 84H164V96H-4Z", M.argile) + b("M10 96H24V124H10ZM136 96H150V124H136Z", M.terre) + o("fiole", 8, 24, 0.62) + o("mortier", 58, 36, 0.52) + o("carnet", 106, 32, 0.54) + p("M36 22C30 14 40 10 38 2 46 8 42 16 46 22Z", M.craie, 0.9) + g(66, 91, 104, 90, 2.4)),
  "la-course-aux-ressources": svg(W, H, sky(M.ciel) + [[44, 40, "#cfae7b"], [80, 20, M.mousse], [116, 40, M.cendre], [44, 80, M.mousse], [80, 60, "#e8dca0"], [116, 80, "#cfae7b"], [80, 100, M.cendre]].map(([x, y, f]) => b(`M${(x as number) - 23} ${y} ${(x as number) - 11.5} ${(y as number) - 19}H${(x as number) + 11.5}L${(x as number) + 23} ${y} ${(x as number) + 11.5} ${(y as number) + 19}H${(x as number) - 11.5}Z`, f as string)).join("") + o("etincelite", 60, 38, 0.4) + o("cuivre", 28, 24, 0.32) + o("bois", 65, 4, 0.32) + o("charbon", 100, 24, 0.32) + o("sel", 28, 62, 0.34) + o("fanion", 104, 58, 0.36) + o("maisons", 62, 80, 0.36)),
  "la-grande-expedition": svg(W, H, sky("#f0d99a") + o("region", 78, -2, 0.84) + b("M-4 78C30 62 60 92 96 74 120 64 140 72 164 68V124H-4Z", M.vert) + b("M-4 100C40 84 90 110 164 92V124H-4Z", M.malachite) + t("M52 120C60 104 96 104 92 90 90 82 108 80 114 72", M.craie, 4) + who(L(3, 2, 2, 0), 8, 34, 0.62, { tool: "sac", dos: true })),
  "la-crise-energetique": svg(W, H, sky("#243055") + c(136, 18, 8, M.craie, 0) + o("moulin", 0, 6, 0.8) + o("barrage", 104, 40, 0.5) + ground(86, M.fonte) + o("maisons", 56, 42, 0.5) + o("ecole", 86, 66, 0.44) + t("M42 60C54 72 60 66 68 62M112 74C104 82 100 78 98 84", M.soufre, 3) + o("jarre", 50, 78, 0.36)),
  "la-guerre-des-inventions": svg(W, H, sky("#e8b48a") + p("M80 60-10-10H40ZM80 60 170-10H120ZM80 60-10 130H50ZM80 60 170 130H110Z", M.soufre, 0.55) + ground(98, M.terre) + b("M4 56H60L68 66V94H4Z", M.cuivre) + b("M156 56H100L92 66V94H156Z", M.cobalt) + c(20, 96, 11, M.fonte) + c(50, 96, 11, M.fonte) + c(110, 96, 11, M.fonte) + c(140, 96, 11, M.fonte) + o("levier", 14, 18, 0.5) + gear(116, 48, 20, 10, M.cendre) + o("vapeur", 124, 18, 0.34) + b("M80 42 86 54 98 52 90 62 98 74 85 71 80 84 75 71 62 74 70 62 62 52 74 54Z", M.soufre) + hach(12, 88, 9, 0, 14, -84, 4, "#ffffff55")),
};
/** Ce qu'un chantier réussi laisse sur l'étagère. */
export const PIECE: Record<string, string> = {
  "la-renaissance": svg(60, 60, o("foyer", 9, 0, 0.42) + b("M10 32H50L44 56H16Z", M.argile) + b("M7 28H53V35H7Z", M.terre) + hach(20, 50, 6, 0, 10, -80, 3)), "le-laboratoire": svg(60, 60, o("fiole", 3, 2, 0.55)), "la-course-aux-ressources": svg(60, 60, o("etincelite", 2, 2, 0.56)), "la-grande-expedition": svg(60, 60, o("sac", 3, 3, 0.55)), "la-crise-energetique": svg(60, 60, o("jarre", 3, 2, 0.55)), "la-guerre-des-inventions": svg(60, 60, gear(30, 30, 25, 10, M.cuivre)),
};
/** L'étincelle gagnée : huit éclats. Éteinte, il n'en reste que la trace. */
const rays = (r: number, q: number) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * Math.PI - Math.PI / 2, k = i % 2 ? q : i % 4 ? r * 0.72 : r; return `${i ? "L" : "M"}${(22 + Math.cos(a) * k).toFixed(1)} ${(22 + Math.sin(a) * k).toFixed(1)}`; }).join("") + "Z";
export const SPARK = [svg(44, 44, p(rays(17, 6.5), M.basalte, 0.22)), svg(44, 44, b(rays(20, 8), M.soufre, 3) + c(22, 22, 5.5, M.cuivre, 0) + g(20, 24, 24, 19, 2))] as const;

/** La vallée vue de face, au-dessus de la coupe : ce qui a déjà été rebâti. */
export const VALLEE = svg(1200, 250, p("M0 0H1200V250H0Z", M.ciel) + c(850, 70, 44, M.soufre) + hach(822, 78, 12, -4, 22, -50, 5)
  + b("M-10 196 120 96 200 150 330 70 470 176 560 120 700 190 860 104 980 168 1090 90 1210 160V260H-10Z", "#8fc4b4") + hach(300, 110, 16, 6, 36, 62, 7) + hach(100, 126, 12, 6, 30, 60, 5) + hach(840, 134, 14, 5, 30, 62, 6)
  + b("M-10 214C200 190 420 226 620 204 820 184 1000 220 1210 200V260H-10Z", M.mousse) + hach(40, 236, 74, 0, 16, -12, 16, M.basalte, 2)
  + o("moulin", 330, 100, 1.05) + o("maisons", 430, 118, 0.95) + o("ecole", 690, 116, 0.9) + o("phare", 770, 76, 1.32) + o("ateliers", 210, 112, 1) + o("foret", 80, 104, 1.1) + o("foret", 1000, 104, 1.1) + o("puits", 910, 130, 0.8)
  + at(536, 72, inner(TISON), { s: 0.88 }) + at(628, 152, inner(FUMERON), { s: 0.8 }));

/** Les quatre images de l'histoire, 400 sur 300. */
export function introArt(i: number, look: ArtisanLook): string {
  const w = 400, h = 300;
  if (i === 0) return svg(w, h, sky("#d9a25f", w, h) + c(306, 74, 38, "#f0d99a") + b("M-6 206 70 150 130 190 220 120 300 186 406 140V306H-6Z", "#7d6a5a") + ground(228, M.fonte, h, w) + o("ateliers", 24, 96, 1.5) + o("moulin", 176, 62, 1.72) + o("centrale", 270, 118, 1.2) + gear(120, 262, 30, 12, M.cendre) + gear(166, 276, 19, 9, M.cuivre) + hach(30, 292, 44, 0, 22, -10, 8, "#ffffff40"));
  if (i === 1) return svg(w, h, sky(M.vert, w, h) + b("M-6 170 90 110 190 170 300 96 406 160V306H-6Z", M.malachite) + ground(226, M.mousse, h, w) + b("M96 232V120L130 96V60H168V96L236 138V232Z", M.cendre) + b("M120 232V176C120 154 156 154 156 176V232Z", M.nuit) + gear(204, 178, 26, 11, M.terre) + t("M98 214C120 190 96 170 126 150 150 132 128 116 150 96M236 226C220 200 240 186 214 160", M.malachite, 7) + o("plaine", 268, 176, 0.8) + o("foret", 280, 120, 1.1) + hach(116, 124, 12, 6, 20, 70, 6) + hach(16, 270, 40, 3, 14, -80, 10, M.basalte, 2));
  if (i === 2) return svg(w, h, sky("#1d2433", w, h) + p("M200 190-40-30H440Z", M.cuivre, 0.35) + p("M200 200 60-30H340Z", M.soufre, 0.4) + b("M-6 306V60C60 40 60 180 110 220V306ZM406 306V60C340 40 340 180 290 220V306Z", M.nuit) + ground(256, M.terre, h, w) + o("foyer", 206, 150, 1.16) + at(74, 62, inner(TISON), { s: 1.2 }) + at(300, 186, inner(FUMERON), { s: 1.05 }) + hach(120, 288, 34, 0, 18, -10, 6, "#ffffff40"));
  const beam = Array.from({ length: 11 }, (_, k) => { const a = (k / 11) * Math.PI * 2; return p(`M200 150L${(200 + Math.cos(a) * 420).toFixed(0)} ${(150 + Math.sin(a) * 420).toFixed(0)} ${(200 + Math.cos(a + 0.27) * 420).toFixed(0)} ${(150 + Math.sin(a + 0.27) * 420).toFixed(0)}Z`, M.soufre); }).join("");
  return svg(w, h, sky(M.cuivre, w, h) + beam + ground(262, M.basalte, h, w) + at(110, 26, inner(artisanSvg(look, { tool: "marteau" })), { s: 1.92 }) + at(20, 178, inner(FUMERON), { s: 1.15 }));
}
/** Un mot en lettres de charpente, prêt à poser dans la page. */
export function motSvg(word: string, fill: string, rivet: string, ink: string = M.basalte): string { const x = beams(word, { u: 10, fill, rivet, ink }); return svg(Math.ceil(x.w), Math.ceil(x.h), x.body); }
/** Coupe d'un sol : cailloux, écailles et traits de gouge, en motif répété. */
const vein = (seed: number, light: string, dark: string, stone: string) => { let x = seed; const r = () => (x = (x * 16807) % 2147483647) / 2147483647; return svg(420, 260, Array.from({ length: 11 }, () => { const a = r() * 400, z = r() * 245; return g(a, z, a + 16 + r() * 22, z - 2 + r() * 5, 2.2, r() < 0.5 ? light : dark); }).join("") + Array.from({ length: 4 }, () => { const a = 20 + r() * 370, z = 20 + r() * 210, k = 7 + r() * 9; return p(`M${(a - k).toFixed(0)} ${z.toFixed(0)}L${(a - k * 0.3).toFixed(0)} ${(z - k * 0.8).toFixed(0)} ${(a + k * 0.8).toFixed(0)} ${(z - k * 0.4).toFixed(0)} ${(a + k).toFixed(0)} ${(z + k * 0.5).toFixed(0)} ${(a - k * 0.4).toFixed(0)} ${(z + k * 0.7).toFixed(0)}Z`, stone, 0.5); }).join("")); };
export const STRATES: readonly { fill: string; dark: boolean; vein: string }[] = [
  { fill: "#7c4526", dark: true, vein: vein(11, "#a9653c", "#5b3019", "#b98a5e") }, { fill: "#dba67c", dark: false, vein: vein(23, "#f0c9a6", "#b97c50", "#c98d60") }, { fill: "#d3d3bd", dark: false, vein: vein(37, "#f1f4ea", "#a8a88f", "#b9b99f") },
  { fill: "#2f343f", dark: true, vein: vein(51, "#565d6b", "#1b1f27", "#4b515d") }, { fill: "#17503f", dark: true, vein: vein(67, "#2f8a6f", "#0d3529", "#c9622a") },
];
