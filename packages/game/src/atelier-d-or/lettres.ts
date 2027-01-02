/**
 * « P2 Filigrane » : des lettres pliées dans un seul fil rond, coupées là où l'orfèvre pose ses cloisons.
 * Dessinées ici, trait par trait ; le fichier de police et les titres en émail sortent des mêmes traits.
 * Hauteur d'une capitale : 74. Ligne de base : 0, vers le haut. `L` : ligne ; `C` : arc (centre, rayons, angles en degrés).
 */
import { C, CLAIR, svg } from "./email";

export type Pt = [number, number];
type Bout = number[];
const X = 46.5, K = 68.5, B = 5.5, M = 26;
/** Un trait : une suite de bouts. Quatre nombres ou plus et pairs : une ligne brisée. Le mot « a » en tête : un arc. */
type Trait = (Bout | ["a", number, number, number, number, number, number])[];
const a = (x: number, y: number, rx: number, ry: number, t0: number, t1: number): Trait[number] => ["a", x, y, rx, ry, t0, t1];
/** La panse : cousue au fût en bas, coupée en haut (ou l'inverse, pour le p). */
const bol = (x: number): Trait => [a(x, M, 17, 20.5, 62, 328)], bolD = (x: number, haut = false): Trait => [a(x, M, 17, 20.5, haut ? 242 : 212, haut ? 508 : 478)], fut = (x: number, h = X, b = B): Trait => [[x, h, x, b]], pt = (x: number, y: number): Trait => [[x, y, x + 0.1, y]];
const arche = (x: number, l = 16): Trait => [a(x + 6.5 + l / 2, 29, l / 2 + 6, 17.5, 118, 0), [x + 12.5 + l, 29, x + 12.5 + l, B]];

export const SIGNES: Record<string, Trait[]> = {
  a: [bol(22.5), fut(44)], b: [fut(B, K), bolD(27)], c: [[a(23, M, 17.5, 20.5, 48, 312)]], d: [bol(22.5), fut(44, K)], e: [[[19, M, 41, M], a(23.5, M, 17.5, 20.5, 0, 308)]],
  f: [[[15, B, 15, 54], a(27, 54, 12, 14.5, 180, 75)], [[4, 41, 32, 41]]], g: [bol(22.5), [[44, X, 44, -2], a(25, -2, 19, 18, 0, -112)]], h: [fut(B, K), arche(B)], i: [fut(B), pt(B, 64)], j: [[[13, X, 13, -4], a(1, -4, 12, 16, 0, -95)], pt(13, 64)],
  k: [fut(B, K), [[20, 25, 36, X]], [[27, 18.5, 38, B]]], l: [[[B, K, B, 17], a(16, 17, 10.5, 11.5, 180, 275)]], m: [fut(B), arche(B, 12), [a(47, 29, 11.5, 17.5, 118, 0), [58.5, 29, 58.5, B]]], n: [fut(B), arche(B)], o: [[a(23.5, M, 18, 20.5, 104, 256)], [a(28, M, 18, 20.5, 284, 436)]],
  p: [fut(B, X, -19), bolD(27, true)], q: [bol(22.5), fut(44, X, -19)], r: [fut(B), [a(29, 30, 13.5, 16.5, 128, 52)]], s: [[a(20, 36.3, 13.5, 10.2, 38, 270), a(20, 15.800, 14.5, 10.3, 90, -142)]], t: [[[14, 61, 14, 17], a(25, 17, 11, 11.500, 180, 282)], [[3, 41, 32, 41]]],
  u: [[[B, X, B, 23], a(20, 23, 14.5, 17.500, 180, 298)], fut(41)], v: [[[B, X, 20, 7]], [[39, X, 30, 22]]], w: [[[B, X, 16.5, 7]], [[32, X, 24.500, 22]], [[32, X, 42.500, 7]], [[58, X, 50.500, 22]]], x: [[[B, X, 39, B]], [[39, X, 30.5, 36.2]], [[B, B, 14.2, 16]]], y: [[[B, X, 16.500, 20]], [[41, X, 17, -19]]], z: [[[B, X, 36, X, 9, 9]], [[23.5, B, 39, B]]],
  A: [[[B, B, 27, 67, 48.5, B]], [[24, 22, 30, 22]]], B: [fut(B, K), [[20, K, 26, K], a(26, 55.3, 14, 13.200, 90, -90), [26, 42, 20, 42]], [a(28, 23.5, 17, 18, 62, -90), [28, B, 20, B]]], C: [[a(32, 37, 26.500, 31.500, 48, 312)]], D: [fut(B, K), [[20, K, 24, K], a(24, 37, 27, 31.500, 90, -90), [24, B, 20, B]]],
  E: [fut(B, K), [[20, K, 39, K]], [[20, 37, 34, 37]], [[20, B, 40, B]]], F: [fut(B, K), [[20, K, 39, K]], [[20, 36, 34, 36]]], G: [[a(32, 37, 26.500, 31.500, 50, 336), [56.200, 32, 42, 32]]], H: [fut(B, K), [[20, 37, 33, 37]], fut(47.500, K)], I: [fut(B, K)], J: [[[31, K, 31, 23], a(17, 23, 14, 17.500, 0, -152)]],
  K: [fut(B, K), [[20, 34, 42, K]], [[29, 26, 45, B]]], L: [fut(B, K), [[20, B, 38, B]]], M: [[[B, B, B, 66, 30, 30, 54.500, 66, 54.500, B]]], N: [[[B, B, B, 66, 46, 9, 46, K]]], O: [[a(32, 37, 26.500, 31.500, 102, 258)], [a(37, 37, 26.500, 31.500, 282, 438)]], P: [fut(B, K), [[20, K, 26, K], a(26, 50.500, 17, 18, 90, -90), [26, 32.500, 20, 32.500]]],
  Q: [[a(32, 37, 26.500, 31.500, 102, 258)], [a(37, 37, 26.500, 31.500, 308, 438)], [[40, 20, 58, 1]]], R: [fut(B, K), [[20, K, 26, K], a(26, 51.500, 16.500, 17, 90, -90), [26, 34.500, 20, 34.500]], [[30, 21, 42, B]]], S: [[a(24, 53, 17.500, 15.500, 30, 262), a(24, 22, 18.500, 16.500, 84, -148)]], T: [[[4.500, K, 46, K]], [[25.200, 54, 25.200, B]]],
  U: [[[B, K, B, 27], a(27, 27, 21.500, 21.500, 180, 360), [48.500, 27, 48.500, K]]], V: [[[B, K, 25, 7]], [[48, K, 33, 21]]], W: [[[B, K, 19, 7]], [[38, K, 26.500, 21]], [[38, K, 51, 7]], [[70, K, 58.500, 21]]], X: [[[B, K, 46, B]], [[46, K, 32.500, 47.500]], [[B, B, 19, 26.500]]], Y: [[[B, K, 21, 40]], [[44, K, 26, 30, 26, B]]], Z: [[[B, K, 42, K, 9, 9]], [[24, B, 45, B]]],
  "0": [[a(24, 37, 18.500, 31.500, 102, 258)], [a(28.500, 37, 18.500, 31.500, 282, 438)]], "1": [[[6, 57, 21, 67.500, 21, B]]], "2": [[a(23, 50.500, 17.500, 18, 165, -32), [37.500, 41, 9, 9]], [[23.500, B, 42, B]]], "3": [[a(20, 53.500, 15.500, 15, 145, -80)], [a(20, 22.500, 18.500, 17, 62, -150)]], "4": [[[30, K, 7, 23, 24, 23]], [[38.500, 44, 38.500, B]], [[46, 23, 46.100, 23]]], "5": [[[38, K, 12, K, 9.500, 42], a(21, 25.500, 18.500, 20, 128, -145)]],
  "6": [[[33, K, 15, 45], a(25, 25, 19.500, 19.500, 142, 490)]], "7": [[[B, K, 40, K, 17, B]]], "8": [[a(24, 53.300, 14.500, 15.200, -90, 270)], [a(24, 22, 18.500, 16.500, 60, -240)]], "9": [[[17, B, 35, 29], a(25, 49, 19.500, 19.500, -38, 310)]],
  ".": [pt(B, B)], ",": [[[7, 7, 3, -7]]], ":": [pt(B, B), pt(B, 38)], ";": [[[7, 7, 3, -7]], pt(7, 38)], "!": [fut(B, K, 24), pt(B, B)], "?": [[a(19, 52, 14.500, 16.500, 165, -50), [28, 39, 19, 32, 19, 24]], pt(19, B)], "'": [[[6, K, 4, 54]]], "-": [[[B, M, 20, M]]], "(": [[a(24, 30, 18, 42, 130, 230)]], ")": [[a(-4, 30, 18, 42, 50, -50)]], "/": [[[4, 0, 28, 74]]], "+": [[[5, 30, 37, 30]], [[21, 46, 21, 14]]], "%": [[a(14, 54, 9, 10.500, 0, 360)], [[46, K, 14, B]], [a(46, 20, 9, 10.500, 0, 360)]], "«": [[[18, 42, 6, 27, 18, 12]], [[34, 42, 22, 27, 34, 12]]], "»": [[[6, 42, 18, 27, 6, 12]], [[22, 42, 34, 27, 22, 12]]], "·": [pt(B, M)], "×": [[[6, 42, 30, 14]], [[30, 42, 25, 36]], [[6, 14, 11, 20]]], "=": [[[5, 38, 35, 38]], [[5, 20, 35, 20]]], "&": [[[46, B, 17, 46], a(25, 55, 11, 13, 220, -40), a(23, 21, 17.500, 15.500, 110, 340)]],
};
/** Accents, posés au-dessus de la lettre ; `c` : largeur. */
const ACCENT: Record<string, { t: Trait[]; c: number }> = { "´": { t: [[[0, 59, 7, 69]]], c: 7 }, "`": { t: [[[0, 69, 7, 59]]], c: 7 }, "^": { t: [[[0, 59, 9, 68, 18, 59]]], c: 18 }, "¨": { t: [pt(0, 64), pt(17, 64)], c: 17 }, "~": { t: [[[0, 60, 7, 66, 13, 61, 20, 66]]], c: 20 } };
const COMPOSE: Record<string, [string, string]> = { é: ["e", "´"], è: ["e", "`"], ê: ["e", "^"], ë: ["e", "¨"], à: ["a", "`"], â: ["a", "^"], ù: ["u", "`"], û: ["u", "^"], ü: ["u", "¨"], ô: ["o", "^"], ö: ["o", "¨"], î: ["ı", "^"], ï: ["ı", "¨"], ñ: ["n", "~"], ç: ["c", "¸"], É: ["E", "´"], È: ["E", "`"], Ê: ["E", "^"], À: ["A", "`"], Â: ["A", "^"], Ô: ["O", "^"], Î: ["I", "^"], Ï: ["I", "¨"], Ç: ["C", "¸"], Û: ["U", "^"], Ù: ["U", "`"] };
const SUITE: Record<string, [string, string]> = { œ: ["o", "e"], Œ: ["O", "E"], æ: ["a", "e"], "…": [".", "."] };
SIGNES["ı"] = [fut(B)];
const PAREIL: Record<string, string> = { "’": "'", "‘": "'", "–": "-", "—": "-", "‑": "-" };
export const ALPHABET = [...Object.keys(SIGNES).filter((c) => c !== "ı"), ...Object.keys(COMPOSE), ...Object.keys(SUITE), ...Object.keys(PAREIL)];
/** Épaisseur du trait, et blanc laissé de chaque côté d'une lettre. */
export const TRAIT = 11, BLANC = 3.4;

const poly = (t: Trait, dx = 0, dy = 0): Pt[] => t.flatMap((b): Pt[] => {
  if (b[0] !== "a") { const n = b as number[]; return Array.from({ length: n.length / 2 }, (_, i): Pt => [n[i * 2]! + dx, n[i * 2 + 1]! + dy]); }
  const [, x, y, rx, ry, t0, t1] = b as ["a", number, number, number, number, number, number], n = Math.max(2, Math.ceil(Math.abs(t1 - t0) / 14)); return Array.from({ length: n + 1 }, (_, i): Pt => { const g = ((t0 + ((t1 - t0) * i) / n) * Math.PI) / 180; return [x + Math.cos(g) * rx + dx, y + Math.sin(g) * ry + dy]; });
});
const large = (ps: Pt[][]) => Math.max(...ps.flat().map((p) => p[0]));
/** Les traits d'un signe, et la place qu'il prend. */
export function signe(ch: string): { traits: Pt[][]; av: number } {
  const c = PAREIL[ch] ?? ch, two = SUITE[c]; if (c === " " || c === "\u00a0") return { traits: [], av: 21 }; if (c === "\u202f") return { traits: [], av: 11 };
  if (two) { const p = signe(two[0]), q = signe(two[1]), dx = p.av - (c === "…" ? 0 : 3); return { traits: [...p.traits, ...q.traits.map((t) => t.map(([x, y]): Pt => [x + dx, y]))], av: dx + q.av }; }
  const k = COMPOSE[c], base = (SIGNES[k ? k[0] : c] ?? SIGNES["?"]!).map((t) => poly(t)), min = Math.min(...base.flat().map((p) => p[0])), off = TRAIT / 2 + BLANC - min, out = base.map((t) => t.map(([x, y]): Pt => [x + off, y])), w = large(out);
  if (k) { const mid = (TRAIT / 2 + BLANC + w) / 2, up = k[0] >= "A" && k[0] <= "Z" ? 23 : 0; if (k[1] === "¸") out.push([[mid + 1, -7], [mid - 3, -17]]); else { const ac = ACCENT[k[1]]!; out.push(...ac.t.map((t) => poly(t, mid - ac.c / 2, up))); } }
  return { traits: out, av: Math.max(w, ...(k ? [large(out)] : [])) + TRAIT / 2 + BLANC };
}

/** Un titre en émail : chaque trait devient une case, cerclée d'or. `w` : largeur où revenir à la ligne, en unités de lettre. */
export function titre(text: string, o: { w?: number; colors?: readonly string[]; align?: "left" | "center" } = {}): string {
  const colors = o.colors ?? [C.cobalt, C.vermillon, C.jade, C.safran, C.prune, C.turquoise], words = text.split(" ").map((w) => { const g = [...w].map(signe); return { g, w: g.reduce((n, x) => n + x.av, 0) }; }), rows: (typeof words)[] = [[]]; let x = 0;
  for (const w of words) { if (o.w && x && x + w.w > o.w) { rows.push([]); x = 0; } rows.at(-1)!.push(w); x += w.w + 21; }
  const wide = rows.map((r) => r.reduce((n, w) => n + w.w, 0) + (r.length - 1) * 21), W = Math.max(...wide) + 12, LH = 104; let k = 0, dark = "", gold = "", fill = "", glow = "";
  rows.forEach((r, i) => { let cx = 6 + (o.align === "center" ? (W - 12 - wide[i]!) / 2 : 0); const y0 = i * LH + 96; for (const w of r) { for (const g of w.g) { for (const t of g.traits) { const c = colors[(k++ * 7 + i * 3) % colors.length]!, d = `M${t.map(([x, y]) => `${Math.round((x + cx) * 10) / 10} ${Math.round((y0 - y) * 10) / 10}`).join("L")}`; dark += `M${d.slice(1)}`; gold += d; fill += `<path d="${d}" stroke="${c}" stroke-width="10.500"/>`; glow += `<path d="${d}" stroke="${CLAIR[c] ?? "#fff"}" stroke-width="2.600" transform="translate(-1.800 -2.200)"/>`; } cx += g.av; } cx += 21; } });
  return svg(Math.ceil(W), rows.length * LH + 12, `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${dark}" stroke="${C.bord}" stroke-width="18"/><path d="${gold}" stroke="${C.fil}" stroke-width="15.600"/><path d="${gold}" stroke="${C.eclat}" stroke-width="13" transform="translate(-0.500 -0.700)"/>${fill}${glow}</g>`);
}
