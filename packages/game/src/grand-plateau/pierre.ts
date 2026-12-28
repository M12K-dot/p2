/**
 * La matière du Grand Plateau : du sable ratissé et des pierres polies. Tout est en volume, éclairé
 * d'en haut à gauche ; aucune ligne de contour. Rien n'est partagé avec les autres univers.
 */
export const S = { lait: "#fbf3df", pale: "#f0dfba", sable: "#e0c48f", ocre: "#c4935a", terre: "#8b5a36", brun: "#54321f", encre: "#2b1d17", nuit: "#1f2747", brume: "#cfd6cf", ciel: "#a9c6c9", eau: "#3f8f95", or: "#f2b632", braise: "#e2582b" } as const;
export type Pierre = { base: string; light: string; dark: string; vein: string; ink: string };
/** Basalte, craie, latérite, malachite. */
export const PIERRES: readonly Pierre[] = [
  { base: "#3a3843", light: "#7d7a8b", dark: "#15141a", vein: "#a29eb3", ink: "#ffffff" }, { base: "#f3ecdc", light: "#ffffff", dark: "#a99a80", vein: "#b7a88b", ink: "#2b1d17" },
  { base: "#c2432a", light: "#f08a62", dark: "#6f1b10", vein: "#ffc4a3", ink: "#ffffff" }, { base: "#14836a", light: "#5ccba6", dark: "#063f34", vein: "#aeeed3", ink: "#ffffff" },
];
export const ROC: Pierre = { base: "#a68d6c", light: "#d3bf9d", dark: "#5e4a33", vein: "#c7b08a", ink: "#2b1d17" };
export const hex = (c: string) => parseInt(c.slice(1), 16);
const rgb = (c: string) => { const n = hex(c); return [n >> 16, (n >> 8) & 255, n & 255] as const; };
/** Mélange de deux couleurs, de 0 à 1. */
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`; };
export const p = (d: string, fill: string, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const trait = (d: string, c: string, w = 2, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const rond = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const ovale = (x: number, y: number, a: number, b: number, c: string, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const at = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}">${body}</g>`;
export const svg = (w: number, h: number, body: string, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${defs ? `<defs>${defs}</defs>` : ""}${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
/** Rend les dégradés d'un dessin propres à lui : plusieurs dessins peuvent alors se suivre dans une page, ou entrer dans un autre. */
export const propre = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; const k = (h >>> 0).toString(36); return s.replace(/ id="([a-z]+)"/g, ` id="$1${k}"`).replace(/url\(#([a-z]+)\)/g, `url(#$1${k})`); };
/** Un dessin entier posé dans un autre. */
export const poser = (x: number, y: number, s: string, o: { r?: number; s?: number; sx?: number } = {}) => at(x, y, inner(propre(s)), o);
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
/** Dégradé d'une masse polie, éclairée d'en haut à gauche. */
export const bombe = (id: string, m: Pierre) => `<radialGradient id="${id}" cx="0.34" cy="0.26" r="0.85"><stop offset="0" stop-color="${m.light}"/><stop offset="0.38" stop-color="${m.base}"/><stop offset="1" stop-color="${m.dark}"/></radialGradient>`;
export const pente = (id: string, a: string, b: string, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
export const halo = (id: string, c: string, o = 0.55) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="0.6" stop-color="${c}" stop-opacity="${o * 0.55}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

/** Trois galets, jamais tout à fait ronds. Cadre 100 × 92. */
const BLOBS = ["M50 8C76 7 93 22 93 44 93 67 75 82 49 82 23 82 7 66 7 44 7 23 25 9 50 8Z", "M46 9C70 5 92 19 93 42 94 64 78 80 54 82 27 84 8 70 7 47 6 26 22 13 46 9Z", "M54 8C79 10 94 26 92 47 90 69 71 83 47 81 22 80 6 64 8 41 10 20 29 7 54 8Z"];
/** Le signe gravé de chaque pierre : on les distingue aussi sans voir les couleurs. */
export const SIGNES = [
  "M50 46C50 41 57 41 58 47 59 55 47 59 41 52 35 43 43 32 54 33 66 35 71 48 64 58", "M50 31V31.1M36 52V52.1M64 52V52.1", "M33 40 50 29 67 40M33 53 50 42 67 53", "M32 38C38 31 44 31 50 38S62 45 68 38M32 52C38 45 44 45 50 52S62 59 68 52",
];
export function galet(m: Pierre, k: number, signe?: number): string {
  const v = k % 3, id = "g";
  return svg(100, 92, ovale(54, 74, 40, 14, "url(#o)") + p(BLOBS[v]!, `url(#${id})`)
    + trait(["M18 60C34 52 52 66 78 56", "M24 24C34 34 30 48 44 66", "M66 16C62 30 74 40 70 62"][v]!, m.vein, 1.6, 0.35) + trait(["M30 70C44 66 56 72 66 68", "M60 18C66 26 76 28 84 36", "M20 38C28 42 30 52 40 56"][v]!, m.vein, 1.1, 0.3)
    + (signe === undefined ? "" : trait(SIGNES[signe]!, m.dark, signe === 1 ? 10 : 6, 0.55) + at(-1, -1.500, trait(SIGNES[signe]!, m.vein, signe === 1 ? 9 : 4.600, 0.95)))
    + ovale(36, 23, 14, 6.500, "#ffffff", 0.42) + ovale(28, 32, 4, 2.400, "#ffffff", 0.3), bombe(id, m) + halo("o", "#2b1d17", 0.5));
}
/** Rocher brut, facettes au lieu du poli. */
export const rocher = (m: Pierre = ROC, k = 0) => svg(100, 96, ovale(52, 78, 44, 14, "url(#o)") + p(["M12 74 18 40 36 16 62 10 84 28 92 62 80 82 30 84Z", "M10 70 22 34 44 12 70 18 90 44 90 72 70 84 26 82Z"][k % 2]!, m.base) + p(["M18 40 36 16 62 10 58 36 34 48Z", "M22 34 44 12 70 18 56 38 34 44Z"][k % 2]!, m.light) + p(["M62 10 84 28 92 62 70 58 58 36Z", "M70 18 90 44 90 72 68 62 56 38Z"][k % 2]!, mix(m.base, m.dark, 0.35)) + p(["M12 74 18 40 34 48 40 84 30 84Z", "M10 70 22 34 34 44 42 83 26 82Z"][k % 2]!, mix(m.base, m.light, 0.35)) + p(["M34 48 58 36 70 58 60 83 40 84Z", "M34 44 56 38 68 62 60 84 42 83Z"][k % 2]!, m.base) + p(["M70 58 92 62 80 82 60 83Z", "M68 62 90 72 70 84 60 84Z"][k % 2]!, m.dark), halo("o", "#2b1d17", 0.45));

/** Une forme posée dans le sable : les sillons du râteau en font le tour. */
export type Obstacle = { k: "rond"; x: number; y: number; r: number } | { k: "cadre"; x: number; y: number; w: number; h: number; r: number } | { k: "hexa"; x: number; y: number; r: number };
const sdf = (o: Obstacle, x: number, y: number) => {
  if (o.k === "rond") return Math.hypot(x - o.x, y - o.y) - o.r;
  if (o.k === "cadre") { const a = Math.abs(x - o.x - o.w / 2) - o.w / 2 + o.r, b = Math.abs(y - o.y - o.h / 2) - o.h / 2 + o.r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - o.r; }
  const a = Math.abs(x - o.x), b = Math.abs(y - o.y); return Math.max(b * 0.866 + a * 0.5, a) - o.r;
};
export type Sol = { clair: string; sombre: string; /** Écart entre deux sillons. */ pas: number; /** Largeur ratissée autour d'une forme. */ tour: number; relief: number; formes: Obstacle[]; /** Vagues dans les longs sillons. */ onde?: number; droit?: boolean };
/** Le sable, calculé point par point : des sillons droits, coupés par ceux qui entourent chaque forme. */
export function sable(w: number, h: number, o: Sol, scale = 1): HTMLCanvasElement {
  const c = document.createElement("canvas"), W = (c.width = Math.max(1, Math.round(w * scale))), H = (c.height = Math.max(1, Math.round(h * scale))), g = c.getContext("2d")!, im = g.createImageData(W, H), d = im.data, a = rgb(o.sombre), b = rgb(o.clair), tau = Math.PI * 2; let seed = 7;
  for (let j = 0, q = 0; j < H; j++) for (let i = 0; i < W; i++, q += 4) {
    const x = i / scale, y = j / scale; let m = Infinity; for (const f of o.formes) { const v = sdf(f, x, y); if (v < m) m = v; }
    const near = m < o.tour, t = near ? m / o.pas : ((o.droit ? x : y) + (o.onde ?? 3) * Math.sin((o.droit ? y : x) / 58)) / o.pas;
    seed = (seed * 1103515245 + 12345) & 0x7fffffff; const grain = (seed / 0x7fffffff - 0.5) * 0.12, edge = near && m > o.tour - 1.6 ? -0.16 : 0, shade = 0.56 + 0.2 * (1 - (x / w + y / h) / 2) + o.relief * Math.sin(t * tau) + grain + edge - (m < 0 ? 0.2 : m < 5 ? 0.2 * (1 - m / 5) : 0), k = shade < 0 ? 0 : shade > 1 ? 1 : shade;
    d[q] = a[0]! + (b[0]! - a[0]!) * k; d[q + 1] = a[1]! + (b[1]! - a[1]!) * k; d[q + 2] = a[2]! + (b[2]! - a[2]!) * k; d[q + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
/** Hasard stable, pour des dessins qui ne changent pas d'une image à l'autre. */
export const alea = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
