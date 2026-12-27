/**
 * L'encre du Bureau des Ombres : une gravure sur bois éclairée d'un seul côté. Des masses noires,
 * une face éclairée, des tailles blanches, et un seul rouge, celui du fil. Aucun contour, aucun
 * dégradé : la lumière est une forme. Rien n'est partagé avec les autres univers.
 */
export const INK = { noir: "#081012", nuit: "#0f1f22", petrole: "#1b3538", ardoise: "#34565a", brume: "#6f918c", brouillard: "#a9c0b4", pale: "#e8eee0", lampe: "#dcef8e", rouge: "#d3122a", sang: "#8f0c1c" } as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);
export const p = (d: string, fill: string = INK.noir, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** Taille : un trait clair creusé dans le noir. */
export const cutline = (d: string, w = 1.6, c: string = INK.pale, cap = "round") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
export const at = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}">${body}</g>`;
export const svg = (w: number, h: number, body: string, o: { x?: number; y?: number } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${o.x ?? 0} ${o.y ?? 0} ${w} ${h}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
export const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
/** La lumière d'un store : des lames obliques, de plus en plus serrées. */
export const slats = (x: number, y: number, w: number, h: number, n: number, c: string, skew = 0.12, o = 1) => Array.from({ length: n }, (_, i) => { const t = y + (h * i) / n, k = (h / n) * (0.62 - 0.25 * (i / n)); return p(`M${x} ${t + w * skew}L${x + w} ${t}V${t + k}L${x} ${t + k + w * skew}Z`, c, o); }).join("");
