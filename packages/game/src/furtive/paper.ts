/**
 * Le papier de La Classe Furtive : affiche d'espion des années soixante, découpée aux ciseaux.
 * Cinq papiers, des aplats, une ombre portée courte, aucun contour. Tout le décor de l'univers,
 * scènes de jeu et pages, est assemblé avec ces fonctions.
 */
export const PAPER = { jaune: "#ffc61a", ocre: "#e9a700", encre: "#1d1420", prune: "#3b2542", nuit: "#120b16", rouge: "#e4361f", brique: "#a92412", jade: "#0f7f68", fonce: "#0a5748", blanc: "#fff8e8", kraft: "#d9b987", ombre: "#1d1420" } as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);

/** Une pièce découpée : son ombre, puis elle. `s` : profondeur de l'ombre. */
export const cut = (d: string, fill: string, s = 2.5) => (s ? `<path d="${d}" fill="${PAPER.ombre}" opacity=".26" transform="translate(${s * 0.8} ${s * 1.2})"/>` : "") + `<path d="${d}" fill="${fill}"/>`;
export const flat = (d: string, fill: string, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const line = (d: string, stroke: string, w: number, cap = "butt") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="miter"/>`;
export const at = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}">${body}</g>`;

/** Suite toujours pareille pour une graine : les ciseaux tremblent, mais toujours au même endroit. */
export function shaky(seed: number) { let a = seed * 2654435761; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const n1 = (x: number) => Math.round(x * 10) / 10;
/** Rectangle coupé à main levée. */
export function sheet(x: number, y: number, w: number, h: number, seed = 1, j = 1.6): string {
  const r = shaky(seed + Math.round(x * 3 + y * 7 + w * 11 + h * 13)), k = () => (r() - 0.5) * 2 * j;
  return `M${n1(x + k())} ${n1(y + k())}L${n1(x + w + k())} ${n1(y + k())}L${n1(x + w + k())} ${n1(y + h + k())}L${n1(x + k())} ${n1(y + h + k())}Z`;
}
/** Rond coupé aux ciseaux : un polygone, jamais un cercle parfait. */
export function disc(cx: number, cy: number, rx: number, ry = rx, seed = 1, sides = 0): string {
  const r = shaky(seed + Math.round(cx + cy * 5 + rx * 9)), n = sides || Math.max(11, Math.round(8 + rx / 4)), o = r();
  return `M${Array.from({ length: n }, (_, i) => { const a = ((i + o + (r() - 0.5) * 0.25) / n) * 2 * Math.PI, k = 1 + (r() - 0.5) * 0.035; return `${n1(cx + Math.cos(a) * rx * k)} ${n1(cy + Math.sin(a) * ry * k)}`; }).join("L")}Z`;
}
/** Éclat d'encre : une tache à branches. */
export function splat(cx: number, cy: number, r: number, seed = 1): string {
  const f = shaky(seed), n = 11, pts: string[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, far = r * (0.75 + f() * 0.6), near = r * (0.42 + f() * 0.14), b = a + Math.PI / n; pts.push(`${n1(cx + Math.cos(a - 0.1) * far)} ${n1(cy + Math.sin(a - 0.1) * far)}`, `${n1(cx + Math.cos(a + 0.1) * far)} ${n1(cy + Math.sin(a + 0.1) * far)}`, `${n1(cx + Math.cos(b) * near)} ${n1(cy + Math.sin(b) * near)}`); }
  const drops = Array.from({ length: 4 }, () => { const a = f() * 2 * Math.PI, d = r * (1.35 + f() * 0.4); return disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.07 + f() * 0.09), undefined, Math.round(f() * 99), 7); });
  return `M${pts.join("L")}Z${drops.join("")}`;
}
export const svg = (w: number, h: number, body: string, o: { x?: number; y?: number; label?: string } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${o.x ?? 0} ${o.y ?? 0} ${w} ${h}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
