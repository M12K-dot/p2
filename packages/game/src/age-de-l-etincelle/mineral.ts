/**
 * La main de L'Âge de l'Étincelle : de la gravure sur bois, encrée avec des pigments minéraux.
 * Un trait de basalte épais, un aplat, et des éclats de gouge clairs qui font la lumière.
 * Des chaînes SVG seulement : la page et la scène Phaser emploient les mêmes dessins.
 */
export const M = {
  basalte: "#20242d", nuit: "#151820", craie: "#f1f4ea", ciel: "#bfe0d4", vert: "#5fb3a1", malachite: "#17604f", mousse: "#a8bd4f", soufre: "#f3cf3c", cuivre: "#c9622a", argile: "#d99a6c", terre: "#8a4f2c", cinabre: "#b5322b", cobalt: "#274b9f", azur: "#6fa3d8", cendre: "#8d939c", fonte: "#4b515d",
} as const;
export const hex = (c: string) => Number.parseInt(c.slice(1), 16);
const f = (n: number) => String(Math.round(n * 10) / 10);
export const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
/** Un bloc encré : aplat et trait de basalte. */
export const b = (d: string, fill: string, w = 3) => `<path d="${d}" fill="${fill}" stroke="${M.basalte}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
/** Un aplat sans trait. */
export const p = (d: string, fill: string, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** Un trait seul. */
export const t = (d: string, c: string = M.basalte, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const c = (x: number, y: number, r: number, fill: string, w = 3) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"${w ? ` stroke="${M.basalte}" stroke-width="${w}"` : ""}/>`;
export const at = (x: number, y: number, body: string, o: { s?: number; r?: number; o?: number } = {}) => `<g transform="translate(${f(x)} ${f(y)})${o.r ? ` rotate(${o.r})` : ""}${o.s ? ` scale(${Math.round(o.s * 1000) / 1000})` : ""}"${o.o ? ` opacity="${o.o}"` : ""}>${body}</g>`;
/** Un coup de gouge : une écharde effilée, claire sur un aplat ou sombre sur du clair. */
export function g(x1: number, y1: number, x2: number, y2: number, w = 2.6, color: string = M.craie): string {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (-(y2 - y1) / l) * w * 0.5, ny = ((x2 - x1) / l) * w * 0.5, mx = x1 + (x2 - x1) * 0.38, my = y1 + (y2 - y1) * 0.38;
  return `<path d="M${f(x1)} ${f(y1)}L${f(mx + nx)} ${f(my + ny)} ${f(x2)} ${f(y2)} ${f(mx - nx)} ${f(my - ny)}Z" fill="${color}"/>`;
}
/** `n` coups parallèles, de longueurs inégales : l'ombre ou la lumière d'une surface. */
export function hach(x: number, y: number, dx: number, dy: number, len: number, a: number, n: number, color: string = M.craie, w = 2.4): string {
  let s = ""; const r = (a * Math.PI) / 180;
  for (let i = 0; i < n; i++) { const k = len * (0.62 + (((i * 7 + 3) % 5) / 5) * 0.5), X = x + dx * i, Y = y + dy * i; s += g(X, Y, X + Math.cos(r) * k, Y + Math.sin(r) * k, w, color); }
  return s;
}
/** Une roue dentée. */
export function gear(x: number, y: number, r: number, teeth: number, fill: string, o: { hub?: string; w?: number; turn?: number } = {}): string {
  let d = ""; const k = (Math.PI * 2) / teeth, r2 = r * 0.8;
  for (let i = 0; i < teeth; i++) { const a = i * k + (o.turn ?? 0); for (const [q, da] of [[r2, -0.3], [r, -0.17], [r, 0.17], [r2, 0.3]] as const) d += `${d ? "L" : "M"}${f(x + Math.cos(a + da * k * 1.55) * q)} ${f(y + Math.sin(a + da * k * 1.55) * q)}`; }
  return b(`${d}Z`, fill, o.w ?? 3) + c(x, y, r * 0.42, o.hub ?? M.craie, (o.w ?? 3) * 0.8) + c(x, y, r * 0.14, M.basalte, 0) + g(x - r * 0.62, y - r * 0.16, x - r * 0.2, y - r * 0.6, r * 0.09);
}

// ───── Les lettres de charpente : des poutres rivetées, tracées sur une grille de 4 sur 6 ─────
const L: Record<string, [w: number, strokes: string]> = {
  A: [4, "0,6 2,0 4,6|.9,4 3.1,4"], B: [4, "0,3 3,3 4,4.2 4,5 3,6 0,6 0,0 2.8,0 3.7,.9 3.7,2 3,3"], C: [4, "4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5"], D: [4, "0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0"], E: [3.6, "3.6,0 0,0 0,6 3.6,6|0,3 2.8,3"], F: [3.6, "3.6,0 0,0 0,6|0,3 2.8,3"],
  G: [4, "4,1 3,0 1,0 0,1 0,5 1,6 4,6 4,3.3 2.4,3.3"], H: [4, "0,0 0,6|4,0 4,6|0,3 4,3"], I: [0, "0,0 0,6"], J: [3, "3,0 3,5 2,6 0,5.4"], K: [4, "0,0 0,6|4,0 0,3.6|1.5,2.4 4,6"], L: [3.4, "0,0 0,6 3.4,6"], M: [5, "0,6 0,0 2.5,3.4 5,0 5,6"], N: [4, "0,6 0,0 4,6 4,0"],
  O: [4, "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0"], P: [4, "0,6 0,0 3,0 4,1 4,2.5 3,3.5 0,3.5"], Q: [4, "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0|2.5,4.2 4.3,6.5"], R: [4, "0,6 0,0 3,0 4,1 4,2.4 3,3.4 0,3.4|2,3.4 4,6"], S: [4, "4,1 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5"], T: [4, "0,0 4,0|2,0 2,6"],
  U: [4, "0,0 0,5 1,6 3,6 4,5 4,0"], V: [4, "0,0 2,6 4,0"], W: [5.4, "0,0 1.3,6 2.7,2 4.1,6 5.4,0"], X: [4, "0,0 4,6|4,0 0,6"], Y: [4, "0,0 2,3 4,0|2,3 2,6"], Z: [4, "0,0 4,0 0,6 4,6"], "'": [0.5, ".5,0 0,1.5"], "-": [2, "0,3 2,3"], ".": [0, "0,5.9 0,6"], "!": [0, "0,0 0,4|0,5.9 0,6"], "?": [3, "0,1 1,0 2.4,0 3,1 3,2 1.5,3.4 1.5,4.2|1.5,5.9 1.5,6"],
  "0": [4, "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0"], "1": [1.4, "0,1 1.4,0 1.4,6"], "2": [4, "0,1 1,0 3,0 4,1 4,2 0,6 4,6"], "3": [4, "0,0 4,0 2,2.6 3,2.6 4,3.6 4,5 3,6 1,6 0,5"], "4": [4, "3,6 3,0 0,4.2 4,4.2"], "5": [4, "4,0 0,0 0,2.6 3,2.6 4,3.6 4,5 3,6 0,6"], "6": [4, "3.4,0 1,1.4 0,3.4 0,5 1,6 3,6 4,5 4,4 3,3 .3,3"], "7": [4, "0,0 4,0 1.4,6"], "8": [4, "1,0 3,0 3.8,1 3.8,2 3,2.9 1,2.9 .2,2 .2,1 1,0|1,2.9 0,3.9 0,5 1,6 3,6 4,5 4,3.9 3,2.9"], "9": [4, ".6,6 3,4.6 4,2.6 4,1 3,0 1,0 0,1 0,2 1,3 3.7,3"],
};
const MARK: Record<string, string> = { "\u0301": "1.5,-1.2 2.7,-2.1", "\u0300": "1.3,-2.1 2.5,-1.2", "\u0302": ".9,-1.2 2,-2.2 3.1,-1.2", "\u0308": ".9,-1.6 1,-1.6|2.9,-1.6 3,-1.6", "\u0327": "2,6.6 1.6,7.6" };
/** Un mot en charpente. Unité : une case de grille = `u` pixels ; le trait déborde de 0,9 case tout autour. */
export function beams(word: string, o: { u?: number; fill?: string; ink?: string; rivet?: string } = {}): { body: string; w: number; h: number } {
  const u = o.u ?? 10, fill = o.fill ?? M.cuivre, ink = o.ink ?? M.basalte, rivet = o.rivet ?? M.soufre; let x = 0.95; const lines: string[] = [], dots: [number, number][] = [], letters = [...word.toUpperCase().replace(/[’ʼ]/g, "'").normalize("NFD")];
  let last = 0;
  for (const ch of letters) {
    const mark = MARK[ch]; if (ch === " ") { x += 2.2; continue; }
    const [w, strokes] = mark ? [0, mark] : L[ch] ?? [0, ""], ox = mark ? last : x;
    for (const s of strokes.split("|")) { if (!s) continue; const pts = s.split(" ").map((q) => q.split(",").map(Number) as [number, number]).map(([a, z]): [number, number] => [(ox + a) * u, (z + 2.9) * u]); lines.push(`M${pts.map(([a, z]) => `${f(a)} ${f(z)}`).join("L")}${pts.length > 2 && s.split(" ")[0] === s.split(" ").at(-1) ? "Z" : ""}`); if (!mark && pts.length > 1) dots.push(pts[0]!, pts.at(-1)!); }
    if (!mark) { last = x + (w < 3 ? w / 2 - 2 : 0); x += w + 2.05; }
  }
  const d = lines.join(""), w = (x - 1.1) * u, seen = new Set<string>();
  const line = (color: string, k: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(k * u)}" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="2.2"/>`;
  return { body: line(ink, 1.75) + line(fill, 1.15) + dots.filter(([a, z]) => { const k = `${f(a)}/${f(z)}`; return seen.has(k) ? false : !!seen.add(k); }).map(([a, z]) => c(a, z, u * 0.26, rivet, 0)).join(""), w, h: 10.6 * u };
}

/** Une fente dans un mur ou une colonne, à poser par-dessus : rien d'autre que la cassure. */
export const FENTE = svg(100, 100, b("M54 2 40 30 56 44 38 66 52 78 44 98 60 76 47 65 66 44 50 30Z", M.basalte, 2) + t("M56 44 74 52M38 66 22 62M40 30 28 24", M.basalte, 4) + g(52, 8, 45, 26, 2) + g(60, 46, 48, 60, 2));
