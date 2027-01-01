/**
 * La Sélection se joue au Cratère : un stade creusé dans la terre rouge d'un volcan éteint, la nuit.
 * Un seul signe pour tout l'univers : des lignes parallèles, comme les couloirs d'une piste. Elles
 * font les anneaux du cratère, les lettres des titres, le ballon, et l'ego qui rayonne autour d'un
 * joueur. Chaux blanche sur terre rouge, nuit bleue au-dessus, deux chasubles fluo.
 */
export const C = { terre: "#b93d17", terre2: "#96300f", terre3: "#5e1c0b", braise: "#ff7a35", chaux: "#f7f5ef", nuit: "#10142e", nuit2: "#1d2450", nuit3: "#343d7a", citron: "#d9ff43", ciel: "#7ed8ff", encre: "#0b0e20", cendre: "#a9a5b8" } as const;
/** Chasubles des deux camps. */
export const BIB = [C.citron, C.ciel] as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);

export const svg = (w: number, h: number, body: string, o: { x?: number; y?: number } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${o.x ?? 0} ${o.y ?? 0} ${w} ${h}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const fill = (d: string, c: string, a = 1) => `<path d="${d}" fill="${c}"${a < 1 ? ` opacity="${a}"` : ""}/>`;
export const stroke = (d: string, c: string, w: number, o: { cap?: "butt" | "round" | "square"; join?: "round" | "miter"; a?: number; dash?: string } = {}) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${o.cap ?? "butt"}" stroke-linejoin="${o.join ?? "round"}"${o.a !== undefined ? ` opacity="${o.a}"` : ""}${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
export const put = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number; a?: number } = {}) => `<g transform="translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}"${o.a !== undefined ? ` opacity="${o.a}"` : ""}>${body}</g>`;
export const oval = (cx: number, cy: number, rx: number, ry = rx) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");

/** Un tracé devient un morceau de piste : la même ligne repassée, de plus en plus fine, en couleurs alternées. */
export function lanes(d: string, colors: readonly string[], w: number, o: { cap?: "butt" | "round" | "square"; join?: "round" | "miter" } = {}): string {
  const n = colors.length; return colors.map((c, i) => stroke(d, c, Math.round(w * (1 - (2 * i) / (2 * n - 1)) * 100) / 100, { cap: o.cap ?? "butt", join: o.join ?? "miter" })).join("");
}

/** L'alphabet du Cratère : la ligne centrale de chaque signe, dans 100 de haut. */
const O = "M13 30A17 17 0 0 1 47 30V70A17 17 0 0 1 13 70Z";
const GLYPHS: Record<string, readonly [number, string]> = {
  A: [60, "M13 100V30A17 17 0 0 1 47 30V100M13 58H47"], B: [62, "M13 50H31A18 18.500 0 0 1 31 87H13V13H29A18 18.500 0 0 1 29 50"], C: [60, "M47 34V30A17 17 0 0 0 13 30V70A17 17 0 0 0 47 70V66"], D: [60, "M13 13H28A19 19 0 0 1 47 32V68A19 19 0 0 1 28 87H13Z"],
  E: [54, "M54 13H13V87H54M13 50H46"], F: [52, "M54 13H13V100M13 50H46"], G: [60, "M47 34V30A17 17 0 0 0 13 30V70A17 17 0 0 0 47 70V54H28"], H: [60, "M13 0V100M47 0V100M13 50H47"], I: [26, "M13 0V100"], J: [54, "M41 0V70A14 17 0 0 1 13 70V64"], K: [60, "M13 0V100M52 2 18 50 52 98"], L: [52, "M13 0V87H52"],
  M: [84, "M13 100V30A14.500 17 0 0 1 42 30V100M42 30A14.500 17 0 0 1 71 30V100"], N: [64, "M13 100V9L51 91V0"], O: [60, O], P: [60, "M13 100V13H29A18 19 0 0 1 29 51H13"], Q: [62, `${O}M32 66 54 98`], R: [62, "M13 100V13H29A18 19 0 0 1 29 51H13M29 51 50 100"],
  S: [58, "M45 34V30A16 17 0 0 0 29 13A16 18.500 0 0 0 29 50A16 18.500 0 0 1 29 87A16 17 0 0 1 13 70V66"], T: [58, "M0 13H58M29 13V100"], U: [60, "M13 0V70A17 17 0 0 0 47 70V0"], V: [62, "M12 0 31 84 50 0"], W: [84, "M13 0V70A14.500 17 0 0 0 42 70V0M42 70A14.500 17 0 0 0 71 70V0"], X: [60, "M10 0 50 100M50 0 10 100"], Y: [60, "M10 0 30 50 50 0M30 50V100"], Z: [58, "M4 13H45L13 87H54"],
  "0": [60, O], "1": [40, "M4 22 24 13V100"], "2": [58, "M13 36V30A16 17 0 0 1 45 30C45 52 13 60 13 87H56"], "3": [58, "M6 13H44L28 45A17 21 0 0 1 28 87A16 15 0 0 1 12 74"], "4": [62, "M42 100V13L13 66H62"], "5": [58, "M52 13H14V45H28A17 21 0 0 1 28 87H4"], "6": [60, "M44 8C24 20 13 42 13 68A17 19 0 0 0 47 68A17 19 0 0 0 13 68"], "7": [56, "M2 13H44L22 100"], "8": [60, "M30 49A15 18 0 1 1 30 13A15 18 0 1 1 30 49A17 19 0 1 1 30 87A17 19 0 1 1 30 49"], "9": [60, "M16 92C36 80 47 58 47 32A17 19 0 0 0 13 32A17 19 0 0 0 47 32"],
  "'": [26, "M13 0V26"], "-": [44, "M4 50H40"], "+": [56, "M28 26V74M4 50H52"], "?": [56, "M13 34V30A15.500 17 0 0 1 44 30C44 48 28 46 28 66M28 78V100"], "!": [26, "M13 0V64M13 78V100"], ".": [26, "M13 78V100"], ":": [26, "M13 24V44M13 66V86"], "/": [44, "M38 0 6 100"], " ": [30, ""],
};
const ACCENT: Record<string, string> = { "\u0301": "M24 -8 38 -22", "\u0300": "M36 -8 22 -22", "\u0302": "M16 -8 30 -21 44 -8", "\u0308": "M20 -8V-20M40 -8V-20", "\u0327": "M30 92V112" };
/** Écrit un mot en couloirs de piste. `colors` va du bord au centre ; une seule couleur : un trait plein. */
export function word(text: string, colors: readonly string[] = [C.chaux, C.terre, C.chaux], o: { gap?: number; w?: number } = {}): { body: string; w: number } {
  let x = 0; const out: string[] = [], W = o.w ?? 26;
  for (const c of text.toUpperCase().normalize("NFD").replace(/[’`]/g, "'")) {
    const mark = ACCENT[c];
    if (mark) { const prev = out.at(-1); if (prev !== undefined) out.push(prev.replace(/<path[\s\S]*/, "") + lanes(mark, colors.slice(0, 1), 12) + "</g>"); continue; }
    const g = GLYPHS[c]; if (!g) continue;
    if (g[1]) out.push(put(x, 0, lanes(g[1], colors, W)));
    x += g[0] + (o.gap ?? 7);
  }
  return { body: out.join(""), w: Math.max(1, x - (o.gap ?? 7)) };
}
/** Le même mot, prêt à poser. La marge du haut laisse la place aux accents. */
export function wordSvg(text: string, colors?: readonly string[], o?: { gap?: number; w?: number }): string { const t = word(text, colors, o), up = /[À-ÿ]/.test(text) ? 30 : 0; return svg(t.w, 100 + up, t.body, { y: -up }); }

/** Le ballon du Cratère : une spirale de couloirs. En feu, il traîne ses lignes. */
export const ballBody = (hot = false) => (hot ? fill("M20 -16C32 -4 40 4 38 22A18 18 0 0 1 2 22C1 10 9 8 8 -4 14 0 17 4 18 9 21 2 22 -6 20 -16Z", C.braise) + stroke("M20 -6C29 3 34 9 32 21A12 12 0 0 1 8 21C8 14 13 11 13 5", C.citron, 3) : "") + fill(oval(20, 20, 15), C.chaux) + stroke("M20 8A12 12 0 0 1 32 20M20 32A12 12 0 0 1 8 20M12 14A10 10 0 0 0 28 26", C.terre, 3.2) + stroke(oval(20, 20, 15), C.encre, 2);
export const BALL = svg(40, 40, ballBody()), HOTBALL = svg(44, 60, put(2, 20, ballBody(true)));

/** Cercles qui s'élargissent : le signe d'un impact, d'un but, d'un ego qui explose. */
export const ringSvg = (c: string, n = 4) => svg(120, 120, Array.from({ length: n }, (_, i) => stroke(oval(60, 60, 56 - i * 12), c, 5 - i * 0.6)).join(""));
/** Cible : trois couloirs. Blindée, elle porte un cercle de nuit en plus. */
export const targetSvg = (kind: "libre" | "blindee" | "visee" | "tombee") => svg(30, 30, kind === "tombee" ? stroke(oval(15, 15, 11), C.terre3, 1.5, { dash: "3 4" }) : fill(oval(15, 15, 13.500), kind === "blindee" ? C.nuit : kind === "visee" ? C.citron : C.chaux) + stroke(oval(15, 15, 8.500), kind === "blindee" ? C.ciel : kind === "visee" ? C.nuit : C.terre, 3) + fill(oval(15, 15, 3), kind === "blindee" ? C.ciel : kind === "visee" ? C.nuit : C.terre));

/** Afficheur à diodes, pour les scores et le temps : trois sur cinq par chiffre. */
const LED: Record<string, string> = { "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001111001111", "4": "101101111001001", "5": "111100111001111", "6": "111100111101111", "7": "111001010010010", "8": "111101111101111", "9": "111101111001111", "-": "000000111000000", ":": "000010000010000", "?": "111001011000010", " ": "000000000000000", "+": "000010111010000", x: "000101010101000", "/": "001001010100100" };
export function ledSvg(text: string, on: string = C.citron, off: string = C.nuit2): string {
  const w = text.length * 32 + 6; return svg(w, 58, fill(`M0 0H${w}V58H0Z`, C.encre) + [...text].map((c, k) => [...(LED[c] ?? LED[" "]!)].map((b, i) => fill(oval(k * 32 + 10 + (i % 3) * 9.500, 9 + Math.floor(i / 3) * 10, 4), b === "1" ? on : off)).join("")).join(""));
}
