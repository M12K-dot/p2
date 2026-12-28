/**
 * Le bois peint du Royaume des Règles : des jouets laqués, posés sur un damier. Chaque objet est une
 * forme pleine, épaisse, dont la tranche se voit par en dessous. Jamais de contour, jamais de dégradé :
 * une face, une tranche, un reflet. Rien n'est partagé avec les autres univers.
 */
export const C = { ciel: "#ff9ec4", rose: "#ff5c93", cerise: "#c22a63", lagune: "#00a7a5", lagon: "#00696f", menthe: "#7fe3cf", violet: "#4b1d8f", encre: "#1f0d3d", lilas: "#b99cf0", citron: "#ffe14a", ambre: "#d99b00", ivoire: "#fff6e6", sable: "#e3c49c", mandarine: "#ff7a2f", brique: "#b8420f" } as const;
/** La tranche d'une face : la même laque, à l'ombre. */
const TRANCHE: Record<string, string> = { [C.ciel]: "#e0689a", [C.rose]: C.cerise, [C.cerise]: "#8a1743", [C.lagune]: C.lagon, [C.lagon]: "#00464c", [C.menthe]: "#3fb8a4", [C.violet]: "#2f0f61", [C.encre]: "#10052a", [C.lilas]: "#8262c9", [C.citron]: C.ambre, [C.ambre]: "#a87400", [C.ivoire]: C.sable, [C.sable]: "#b98f5e", [C.mandarine]: C.brique, [C.brique]: "#7d2a06" };
export const ombre = (c: string) => TRANCHE[c] ?? C.encre;
export const hex = (c: string) => parseInt(c.slice(1), 16);
export const p = (d: string, fill: string = C.encre, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const trait = (d: string, w = 3, c: string = C.encre, cap = "round") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
export const rond = (x: number, y: number, r: number, c: string, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"/>`;
export const at = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}">${body}</g>`;
export const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
/** Une forme découpée dans une planche épaisse de `h` : la tranche, puis la face. */
export const planche = (d: string, face: string, h = 7, cote = ombre(face)) => { const n = Math.max(1, Math.ceil(h / 2)); return `<g fill="${cote}">${Array.from({ length: n }, (_, i) => `<path d="${d}" transform="translate(0 ${(h * (n - i)) / n})"/>`).join("")}</g>${p(d, face)}`; };
/** Reflet de laque : un seul coup de blanc. */
export const reflet = (d: string, w = 3) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="0.75"/>`;
/** Une case d'angle coupé : la forme de tous les panneaux du royaume. */
export const case8 = (x: number, y: number, w: number, h: number, c = 7) => `M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;
/** Damier à plat. */
export const damier = (x: number, y: number, n: number, m: number, s: number, a: string, b: string) => p(`M${x} ${y}h${n * s}v${m * s}h${-n * s}Z`, a) + p(Array.from({ length: n * m }, (_, i) => ((i % n) + Math.floor(i / n)) % 2 ? `M${x + (i % n) * s} ${y + Math.floor(i / n) * s}h${s}v${s}h${-s}Z` : "").join(""), b);
/** Damier qui fuit vers le haut : le sol du royaume, vu depuis la première case. */
export function sol(w: number, y0: number, y1: number, a: string, b: string, cols = 8, rows = 5, serre = 0.42): string {
  const X = (k: number, t: number) => { const s = serre + (1 - serre) * t; return w / 2 + (k - cols / 2) * (w / (cols - 2.2)) * s * 1.25; }, T = (r: number) => (r / rows) ** 1.7;
  let d = ""; for (let r = 0; r < rows; r++) for (let k = -3; k < cols + 3; k++) if ((r + k) & 1) { const t0 = T(r), t1 = T(r + 1), u = y0 + (y1 - y0) * t0, v = y0 + (y1 - y0) * t1; d += `M${X(k, t0).toFixed(1)} ${u.toFixed(1)}L${X(k + 1, t0).toFixed(1)} ${u.toFixed(1)} ${X(k + 1, t1).toFixed(1)} ${v.toFixed(1)} ${X(k, t1).toFixed(1)} ${v.toFixed(1)}Z`; }
  return p(`M0 ${y0}H${w}V${y1}H0Z`, a) + p(d, b);
}
/** Les bandes obliques de la reine. */
export const obliques = (w: number, h: number, a: string, b: string, n = 7, pente = 0.6) => { const k = (w + h * pente) / n; return p(`M0 0H${w}V${h}H0Z`, a) + p(Array.from({ length: n + 1 }, (_, i) => `M${i * k} 0h${k / 2}l${-h * pente} ${h}h${-k / 2}Z`).join(""), b); };
