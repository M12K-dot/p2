import { fleau } from "./fleaux";
import { ciel, colline, dalle, fromager } from "./decor";
import { TEINTE as T, courbe, fill, fondu, hasard, lueur, nappe, pose, rond, svg, trait, type Pt } from "./trait";

/** Les lieux des quatre derniers modes : le pont de corde, la salle d'entraînement, la forêt, la tour. */

/** Deux falaises, une école sur chacune, et le pont qu'on tresse entre les deux. */
export function pont(w: number, h: number, sol: number, c: readonly [string, string]): string {
  const g = fondu([[0, "#1f5f5a"], [1, T.abysse]]), mur = (s: 1 | -1, col: string) => { const x = s > 0 ? 0 : w, d = `M${x} ${sol - h * 0.12}C${x + s * w * 0.1} ${sol - h * 0.13} ${x + s * w * 0.2} ${sol - h * 0.09} ${x + s * w * 0.24} ${sol - h * 0.02}L${x + s * w * 0.2} ${sol + h * 0.16}L${x + s * w * 0.25} ${sol + h * 0.3}L${x + s * w * 0.17} ${h}H${x}Z`; return fill(d, "#0d3432") + [0.1, 0.2, 0.32, 0.46].map((k) => trait(`M${x} ${sol + h * k}C${x + s * w * 0.08} ${sol + h * (k - 0.03)} ${x + s * w * 0.14} ${sol + h * (k + 0.03)} ${x + s * w * 0.2} ${sol + h * k}`, T.brume, 1, 0.25)).join("") + trait(d, col, 2.4, 0.9); };
  const gouffre = Array.from({ length: 7 }, (_, i) => trait(`M${w * 0.18} ${sol + h * (0.14 + i * 0.07)}C${w * 0.36} ${sol + h * (0.11 + i * 0.07)} ${w * 0.62} ${sol + h * (0.18 + i * 0.07)} ${w * 0.83} ${sol + h * (0.13 + i * 0.07)}`, T.brume, 1.2, 0.32 - i * 0.03)).join("");
  return svg(w, h, ciel(w, h, sol + h * 0.1, "soir", { lune: 0.5 }) + colline(w, sol, h * 0.2, h, "#2f6f67", 14) + `<defs>${g.def}</defs><rect y="${sol + 2}" width="${w}" height="${h - sol}" fill="${g.url}"/>` + gouffre + fromager(w * 0.05, sol - h * 0.1, Math.min(w / 5, h * 0.24), "#0a2a29") + mur(1, c[0]) + mur(-1, c[1]) + nappe(w, h * 0.3, "#cfe8dc", 5, 0.12));
}
/** La salle d'entraînement : plancher ciré, cloisons ajourées, lampes basses. */
export function salle(w: number, h: number, sol: number): string {
  const g = fondu([[0, "#0f3a39"], [1, "#1b5450"]]), f = fondu([[0, "#5a3a26"], [1, "#2a1a14"]]), n = Math.max(4, Math.round(w / 130)), pas = w / n;
  const pan = Array.from({ length: n }, (_, i) => { const x = i * pas + pas * 0.1, l = pas * 0.8, y = sol * 0.2, b = sol - 8, lit = i % 2 === 0; return fill(`M${x} ${b}V${y + l * 0.3}C${x} ${y} ${x + l} ${y} ${x + l} ${y + l * 0.3}V${b}Z`, lit ? "#ffd9a0" : "#123f3d", lit ? 0.2 : 0.9) + trait(`M${x} ${b}V${y + l * 0.3}C${x} ${y} ${x + l} ${y} ${x + l} ${y + l * 0.3}V${b}M${x + l / 2} ${y + 4}V${b}M${x} ${y + (b - y) * 0.45}H${x + l}M${x} ${y + (b - y) * 0.72}H${x + l}`, T.aube, 1.3, 0.45); }).join("");
  const sols = Array.from({ length: 11 }, (_, i) => trait(`M${w / 2} ${sol - 40}L${(i - 5) * w * 0.22 + w / 2} ${h}`, "#ffce9c", 1, 0.25)).join("") + [0.18, 0.42, 0.72].map((k) => trait(`M0 ${sol + (h - sol) * k}H${w}`, "#ffce9c", 1, 0.16)).join("");
  return svg(w, h, `<defs>${g.def}${f.def}</defs><rect width="${w}" height="${sol + 4}" fill="${g.url}"/>` + pan + `<rect y="${sol}" width="${w}" height="${h - sol}" fill="${f.url}"/>` + sols + trait(`M0 ${sol}H${w}`, T.aube, 2, 0.6) + fill(rond(w / 2, sol + (h - sol) * 0.42, Math.min(w * 0.4, 340), (h - sol) * 0.24), "#ffd9a0", 0.12) + trait(rond(w / 2, sol + (h - sol) * 0.42, Math.min(w * 0.4, 340), (h - sol) * 0.24), T.aube, 1.4, 0.5));
}
/** Le mannequin : un tronc de paille ficelé, deux bras de bois, aucun visage. 200 sur 240. */
export const PAILLE: readonly (readonly [number, number])[] = [[100, 30], [38, 86], [162, 86], [100, 104], [74, 168], [128, 168]];
export const mannequin = (() => {
  const g = fondu([[0, "#f0d6a0"], [1, "#a9763f"]]), brins = Array.from({ length: 16 }, (_, i) => `M${66 + i * 4.6} ${60 + (i % 3) * 5}C${62 + i * 5} 110 ${70 + i * 4} 160 ${64 + i * 4.8} 200`).join("");
  return svg(200, 260, `<defs>${g.def}</defs>` + fill("M94 196H106V252H94ZM66 246H134V256H66Z", "#4a2c1a") + trait("M22 88C60 76 140 76 178 88", "#5e3a22", 15) + trait("M22 88C60 76 140 76 178 88", "#8a5a34", 9) + fill("M62 66C60 48 140 48 138 66 150 110 146 160 134 206 116 214 84 214 66 206 54 160 50 110 62 66Z", g.url) + trait(brins, "#7c4f28", 1.2, 0.6) + fill(rond(100, 30, 27, 30), g.url) + trait("M78 18C90 34 110 34 122 18M76 34C90 48 110 48 124 34M86 6C84 26 84 40 88 56M114 6C116 26 116 40 112 56", "#7c4f28", 1.3, 0.6) + trait("M58 92C80 102 120 102 142 92M56 140C80 150 120 150 144 140M64 184C84 192 116 192 136 184M80 58C92 64 108 64 120 58", T.corail, 4) + trait(rond(100, 30, 27, 30), T.aube, 1.4, 0.7));
})();
/** Le ruban qu'on noue sur un point faible. */
export const ruban = svg(60, 60, trait("M30 8V24M30 24C10 10 4 30 30 26 56 30 50 10 30 24M28 26 16 54M32 26 46 52", "#0a2526", 9) + trait("M30 8V24M30 24C10 10 4 30 30 26 56 30 50 10 30 24M28 26 16 54M32 26 46 52", T.corail, 5));

/** La forêt vue d'en haut, la nuit : vingt clairières éclairées entre les houppiers, et les sentiers qui les relient. */
export function foret(w: number, h: number, at: readonly (readonly [number, number])[], rx: number, ry: number, lune: boolean): string {
  const g = fondu([[0, lune ? "#0f3a39" : "#0a2325"], [1, T.abysse]], { r: true }), c = fondu(lune ? [[0, "#e9f2c4", 0.95], [0.45, "#8fbf8a", 0.85], [1, "#2c6b5c", 0.35]] : [[0, "#5b8f84", 0.6], [0.6, "#2a5a55", 0.6], [1, "#173f3d", 0.4]], { r: true }), r = hasard(31), sentier = lune ? "#cfe0a8" : T.brume;
  const arbre = (x: number, y: number, s: number, k: number) => {
    const q = hasard(k), n = 7 + (k % 3), a0 = q() * 6, bord = Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, z = s * (0.86 + q() * 0.22); return [x + Math.cos(a) * z, y + Math.sin(a) * z * 0.9] as Pt; }), lobe = s * 0.47, d = `M${bord[0]![0].toFixed(1)} ${bord[0]![1].toFixed(1)}` + bord.map((_, i) => { const [a, b] = bord[(i + 1) % n]!; return `A${lobe.toFixed(1)} ${lobe.toFixed(1)} 0 0 1 ${a.toFixed(1)} ${b.toFixed(1)}`; }).join("") + "Z";
    const nervure = bord.map(([a, b]) => `M${(x + (a - x) * 0.2).toFixed(1)} ${(y + (b - y) * 0.2).toFixed(1)}L${(x + (a - x) * 0.72).toFixed(1)} ${(y + (b - y) * 0.72).toFixed(1)}`).join("");
    return fill(rond(x + s * 0.16, y + s * 0.24, s * 1.06, s * 0.98), "#04161a", 0.45) + fill(d, ["#0d3533", "#114340", "#0a2b2a", "#16504b", "#0e3d33"][k % 5]!) + trait(d, lune ? "#4fa08f" : "#2f6c68", 1.2, 0.55) + trait(nervure, lune ? "#4fa08f" : "#2f6c68", 1, 0.4);
  };
  // les sentiers : d'une clairière à ses voisines, à droite et en dessous
  const pas = at.map(([x, y], i) => at.filter(([a, b], k) => k > i && ((Math.abs(b - y) < 4 && a - x < rx * 2.6) || (Math.abs(a - x) < 4 && b - y < ry * 2.9))).map(([a, b]) => { const m = (r() - 0.5) * 16; return trait(`M${x} ${y}Q${(x + a) / 2 + (a === x ? m : 0)} ${(y + b) / 2 + (a === x ? 0 : m)} ${a} ${b}`, sentier, 9, 0.16) + trait(`M${x} ${y}Q${(x + a) / 2 + (a === x ? m : 0)} ${(y + b) / 2 + (a === x ? 0 : m)} ${a} ${b}`, sentier, 1.6, 0.4); }).join("")).join("");
  const s = Math.max(15, Math.min(rx, ry) * 0.5), bois: string[] = []; for (let y = -s; y < h + s; y += s * 0.98) for (let x = -s; x < w + s; x += s * 1.3) { const a = x + r() * s * 0.6, b = y + r() * s * 0.5; if (at.every(([cx, cy]) => ((a - cx) / (rx * 1.02 + s * 0.42)) ** 2 + ((b - cy) / (ry * 1.02 + s * 0.42)) ** 2 > 1)) bois.push(arbre(a, b, s * (0.78 + r() * 0.42), bois.length + 1)); }
  const herbe = (x: number, y: number) => Array.from({ length: 6 }, () => { const a = r() * 6.283, z = 0.55 + r() * 0.35, u = x + Math.cos(a) * rx * z, v = y + Math.sin(a) * ry * z; return `M${u.toFixed(1)} ${v.toFixed(1)}l-3-6M${u.toFixed(1)} ${v.toFixed(1)}l3-7`; }).join("");
  return svg(w, h, `<defs>${g.def}${c.def}</defs><rect width="${w}" height="${h}" fill="${g.url}"/>` + pas + at.map(([x, y]) => fill(rond(x, y, rx * 1.04, ry * 1.06), lune ? "#1d5a52" : "#123836") + `<g opacity="${lune ? 0.5 : 0.7}">` + fill(rond(x, y, rx, ry), c.url) + "</g>" + trait(herbe(x, y), lune ? "#cfe6a6" : T.brume, 1.1, 0.4)).join("") + bois.join(""));
}
/** Les quatre caractères d'une bête : griffe, plume, bave, corne. */
export const EMPREINTE: readonly string[] = [
  "M22 20C30 40 32 60 26 84M44 12C52 36 54 60 48 90M66 12C74 36 76 60 70 88M86 22C92 42 92 60 88 78", "M82 10C48 18 26 44 24 80L16 94M82 10C86 46 62 74 26 78M34 72 60 34M44 60H62M50 48 48 32",
  "M50 8C30 38 24 50 24 64 24 84 76 84 76 64 76 50 70 38 50 8ZM38 62C38 72 46 76 52 76M14 84C18 92 26 92 28 86M74 88C78 96 88 94 86 86", "M22 86C16 50 34 22 70 12 60 32 60 52 78 66M22 86C40 88 62 82 78 66M30 62C42 66 54 62 62 54M34 44C44 48 52 46 58 40",
];
/** Une silhouette par espèce, dans l'ordre des paires de caractères. */
export const BETE = [{ forme: "gueule", nature: 1, seed: 4 }, { forme: "echasse", nature: 2, seed: 6 }, { forme: "belier", nature: 1, seed: 5 }, { forme: "nuee", nature: 4, seed: 7 }, { forme: "ecran", nature: 3, seed: 8 }, { forme: "bosse", nature: 0, seed: 9 }] as const;
export const beteSvg = (k: number) => svg(240, 260, pose(10, 20, fleau(BETE[k]!), { s: 0.94 }));

/** La grande place : une tour vide au milieu, cinq allées vers cinq sanctuaires. */
export function tour(w: number, h: number, sol: number, eveil: boolean): string {
  const u = Math.min(w * 0.3, h * 0.42), x = w / 2, c = eveil ? "#241030" : "#12403e", l = eveil ? "#ff9ad0" : T.aube;
  return svg(w, h, ciel(w, h, sol, eveil ? "orage" : "nuit", { lune: 0.5 }) + colline(w, sol, h * 0.16, h, eveil ? "#3a1a44" : "#1f5f5a", 17, l) + colline(w, sol + 4, h * 0.06, h, eveil ? "#2a1034" : "#164a47", 3, l) + `<rect y="${sol + 2}" width="${w}" height="${h - sol}" fill="${eveil ? "#1a0a20" : "#103b39"}"/>` + dalle(w, sol + (h - sol) * 0.5, w * 0.52, (h - sol) * 0.42, eveil ? "#2a1034" : "#1d5a55")
    + pose(x, sol + 10, fill("M-50 0-40-150H-28V-78H28V-150H40L50 0Z", c) + fill("M-54-148C-30-166-10-190 0-214 10-190 30-166 54-148Z", c) + trait("M-50 0-40-150M50 0 40-150M-54-148C-30-166-10-190 0-214 10-190 30-166 54-148M-28-148V-78H28V-148M-46-50H46M-44-24H44", l, 2, 0.65), { s: u / 190 }));
}
/** La cloche brisée : vingt morceaux, qui s'allument un par un. 200 sur 220. */
const CLOCHE = "M84 18C84 4 116 4 116 18 116 26 110 28 110 32 146 42 154 78 156 118 158 148 168 164 184 180H16C32 164 42 148 44 118 46 78 54 42 90 32 90 28 84 26 84 18Z";
export const cloche = (n: number, c: string = T.aube) => {
  const g = fondu([[0, c], [1, "#8a5a34"]], { x2: 1, y2: 1 }), id = `cl${n}`, rangs = [[2, 80, 120, 0, 34], [3, 50, 150, 34, 70], [4, 44, 156, 70, 106], [5, 40, 160, 106, 144], [6, 16, 184, 144, 182]] as const;
  const cases = rangs.flatMap(([k, x0, x1, y0, y1], row) => Array.from({ length: k }, (_, c) => { const q = hasard(row * 9 + c + 60), j = () => (q() - 0.5) * 9, l = (x1 - x0) / k, x = x0 + c * l; return `M${x + j()} ${y0 + j() / 2}L${x + l + j()} ${y0 + j() / 2}L${x + l + j()} ${y1 + j() / 2}L${x + j()} ${y1 + j() / 2}Z`; })).map((d, i) => ({ d, on: (i * 7) % 20 < n }));
  return svg(200, 220, `<defs>${g.def}<clipPath id="${id}"><path d="${CLOCHE}"/></clipPath></defs>` + fill(CLOCHE, "#0a2526", 0.55) + `<g clip-path="url(#${id})">` + cases.map((x) => (x.on ? fill(x.d, g.url) + trait(x.d, "#fffef2", 1.4, 0.8) : trait(x.d, T.brume, 1, 0.35))).join("") + "</g>" + (n >= 20 ? lueur(CLOCHE, c, 3) : trait(CLOCHE, c, 2, 0.8)) + fill(rond(100, 192, 12), n ? c : "#0a2526") + trait(rond(100, 192, 12), c, 1.6));
};
/** Un fragment seul, posé dans la main. */
export const fragment = svg(60, 60, fill("M14 10 44 6 54 34 32 54 8 40Z", T.aube) + trait("M14 10 44 6 54 34 32 54 8 40ZM14 10 30 28 54 34M30 28 32 54", "#fffef2", 2.4));
/** Une lanterne de papier : une leçon. Allumée quand son propriétaire l'a expliquée. 100 sur 120. */
export const lanterne = (on: boolean, c: string) => { const g = fondu([[0, "#fffef2"], [0.5, c], [1, c, 0.4]], { r: true }), corps = "M22 34C10 54 10 78 22 98H78C90 78 90 54 78 34Z"; return svg(100, 120, `<defs>${g.def}</defs>` + trait("M50 0V22", T.aube, 2.4) + fill("M34 22H66V34H34ZM34 98H66V108H34Z", "#4a2c1a") + fill(corps, on ? g.url : "#123f3d") + trait("M16 50H84M13 66H87M16 82H84", on ? "#fffef2" : T.brume, 1.6, 0.6) + (on ? lueur(corps, c, 3) : trait(corps, T.brume, 2.4)) + trait("M50 108V120M44 108 42 118M56 108 58 118", on ? c : T.brume, 2)); };
