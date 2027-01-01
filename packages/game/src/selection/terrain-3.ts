import { C, fill, lanes, oval, stroke, svg } from "./piste";
import { lamps, night, stands } from "./terrain";

/** Les six derniers lieux : la tribune des bannières, la salle des contrats, la ligne droite, les trois couloirs, la crête, l'antre, le tableau. */

/** La tribune des académies : un mur de gradins, et une barre où pendent les bannières. */
export function tribune(W: number, H: number): string {
  const floor = H * 0.78; return svg(W, H, night(W, H) + Array.from({ length: 8 }, (_, i) => fill(`M0 ${floor - i * H * 0.085}H${W}V${floor - (i - 1) * H * 0.085}H0Z`, i % 2 ? C.nuit2 : C.nuit)).join("") + lamps(W, 10) + stroke(`M0 ${H * 0.045}H${W}`, C.nuit3, 7) + fill(`M0 ${floor}H${W}V${H}H0Z`, C.terre) + [0, 1, 2].map((i) => stroke(`M0 ${floor + 6 + i * 7}H${W}`, C.chaux, 2.5)).join("") + fill(`M0 ${H * 0.94}H${W}V${H}H0Z`, C.terre2));
}
/** La salle des contrats : un rideau de couloirs, une estrade, une longue table. */
export function hall(W: number, H: number, y: number): string {
  const n = Math.max(7, Math.round(W / 62)), s = W / n; return svg(W, H, fill(`M0 0H${W}V${H}H0Z`, C.terre3) + Array.from({ length: n }, (_, i) => fill(`M${i * s} 0H${(i + 1) * s}V${y}Q${(i + 0.5) * s} ${y + 14} ${i * s} ${y}Z`, i % 2 ? C.terre2 : C.terre) + stroke(`M${(i + 0.5) * s} 0V${y + 4}`, C.terre3, 3, { a: 0.6 })).join("") + stroke(`M0 7H${W}`, C.citron, 5) + stroke(`M0 16H${W}`, C.chaux, 2.5) + fill(`M0 ${y}H${W}V${y + H * 0.1}H0Z`, C.nuit3) + stroke(`M0 ${y + 2}H${W}`, C.chaux, 4) + fill(`M0 ${y + H * 0.1}H${W}V${H}H0Z`, C.nuit) + lanes(`M0 ${y + H * 0.13}H${W}`, [C.nuit3, C.nuit, C.nuit3], 14));
}
/** La ligne droite, vue de côté : un couloir par coureur, et l'arrivée. */
export function straight(W: number, H: number, t: { y0: number; y1: number; n: number; x1: number }): string {
  const h = (t.y1 - t.y0) / t.n, sq = Math.max(5, h / 4); return svg(W, H, night(W, H) + stands(W, W / 2, t.y0, W * 0.6, H * 0.06, 5) + lamps(W, 10) + fill(`M0 ${t.y0}H${W}V${H}H0Z`, C.terre) + Array.from({ length: t.n }, (_, i) => (i % 2 ? fill(`M0 ${t.y0 + i * h}H${W}V${t.y0 + (i + 1) * h}H0Z`, C.terre2, 0.55) : "")).join("") + Array.from({ length: t.n + 1 }, (_, i) => stroke(`M0 ${t.y0 + i * h}H${W}`, C.chaux, i === 0 || i === t.n ? 4 : 1.8, { a: i === 0 || i === t.n ? 1 : 0.7 })).join("") + Array.from({ length: Math.floor((t.y1 - t.y0) / sq) * 2 }, (_, i) => (((i >> 1) + i) % 2 ? "" : fill(`M${t.x1 + (i % 2) * sq} ${t.y0 + (i >> 1) * sq}h${sq}v${sq}h${-sq}Z`, C.chaux))).join(""));
}
/** Trois couloirs qui montent vers les meilleurs. */
export function three(W: number, H: number, y0: number, y1: number): string {
  const f = (k: number, t: number) => W / 2 + (k - 1.5) * W * (0.2 + 0.1 * t), lane = (k: number) => `M${f(k, 0)} ${y0}L${f(k + 1, 0)} ${y0} ${f(k + 1, 1)} ${y1} ${f(k, 1)} ${y1}Z`, my = (y0 + y1) / 2;
  return svg(W, H, night(W, H) + stands(W, W / 2, y0, W * 0.5, H * 0.08, 6) + lamps(W, 10) + fill(`M0 ${y0}H${W}V${H}H0Z`, C.terre3) + [0, 1, 2].map((k) => fill(lane(k), k % 2 ? C.terre2 : C.terre) + stroke(lane(k), C.chaux, 3.5)).join("") + fill(`M0 0H${W}V${y0}H0Z`, C.ciel, 0.08) + fill(`M0 ${y1}H${W}V${H}H0Z`, C.nuit2) + stroke(`M0 ${y0}H${W}M0 ${y1}H${W}`, C.chaux, 4) + stroke(`M${f(0, 0.5)} ${my}H${f(3, 0.5)}`, C.chaux, 3, { dash: "14 9" }));
}
/** La crête du volcan, tout en haut : la lave éclaire la finale par en dessous. */
export function rim(W: number, H: number): string {
  const n = 9, s = W / n, ridge = (y: number, a: number, k: number) => `M0 ${H}V${y}${Array.from({ length: n * 2 + 1 }, (_, i) => `L${(i * s) / 2} ${y + ((i * 7 + k) % 5) * a - a * 2}`).join("")}V${H}Z`;
  return svg(W, H, night(W, H) + Array.from({ length: 6 }, (_, i) => stroke(oval(W / 2, H * 1.02, W * (0.2 + i * 0.12), H * (0.34 + i * 0.12)), i % 2 ? C.terre : C.braise, 9, { a: 0.75 - i * 0.11 })).join("") + Array.from({ length: 26 }, (_, i) => fill(oval(((i * 137) % 100) * W * 0.01, ((i * 61) % 46) * H * 0.01, i % 3 ? 1.4 : 2.2), C.chaux, 0.8)).join("") + fill(ridge(H * 0.74, H * 0.018, 1), C.terre3) + fill(ridge(H * 0.83, H * 0.02, 3), C.terre2) + lanes(`M0 ${H * 0.94}H${W}`, [C.braise, C.citron, C.braise], 12) + fill(`M0 ${H * 0.955}H${W}V${H}H0Z`, C.encre));
}
/** L'antre d'Obsidienne : des orgues de basalte, et une lueur derrière le masque. */
export function lair(W: number, H: number, cx: number, cy: number, R: number): string {
  const n = Math.max(9, Math.round(W / 46)), s = W / n; return svg(W, H, fill(`M0 0H${W}V${H}H0Z`, C.encre) + Array.from({ length: 6 }, (_, i) => fill(oval(cx, cy, R * (1.95 - i * 0.17)), i % 2 ? C.terre3 : C.encre)).join("") + fill(oval(cx, cy, R * 1.06), C.terre2)
    + Array.from({ length: n }, (_, i) => { const d = Math.abs(i + 0.5 - n / 2) / (n / 2), top = H * (0.02 + 0.09 * ((i * 5) % 4)) + (1 - d) * H * 0.9; return top > H * 0.8 ? "" : fill(`M${i * s} ${top}L${(i + 0.5) * s} ${top - 9} ${(i + 1) * s} ${top}V${H}H${i * s}Z`, i % 2 ? C.nuit : C.nuit2) + stroke(`M${i * s} ${top}L${(i + 0.5) * s} ${top - 9} ${(i + 1) * s} ${top}`, C.nuit3, 2.5); }).join("") + fill(`M0 ${H * 0.86}H${W}V${H}H0Z`, C.nuit) + stroke(`M0 ${H * 0.86}H${W}`, C.braise, 4) + lanes(oval(cx, H * 0.95, W * 0.34, H * 0.05), [C.chaux, C.nuit, C.chaux], 7));
}
/** Le tableau du vestiaire : une terre lisse, un plan de jeu à la chaux. Au retour, il se retourne. */
export function board(W: number, H: number, back: boolean): string {
  const bg = back ? C.nuit2 : C.terre, dark = back ? C.nuit : C.terre2, x = W * 0.03, y = H * 0.05, w = W * 0.94, h = H * 0.86, arrow = (d: string, tip: string) => stroke(d, C.chaux, 3, { dash: "11 8", a: 0.55 }) + stroke(tip, C.chaux, 3, { a: 0.55, join: "miter" });
  return svg(W, H, fill(`M0 0H${W}V${H}H0Z`, C.encre) + Array.from({ length: 6 }, (_, i) => fill(`M${(i * W) / 6} 0H${((i + 0.94) * W) / 6}V${H}H${(i * W) / 6}Z`, C.nuit)).join("") + fill(`M${x} ${y}h${w}v${h}h${-w}Z`, bg) + stroke(`M${x} ${y}h${w}v${h}h${-w}Z`, C.chaux, 7, { join: "miter" }) + stroke(`M${W / 2} ${y}v${h}`, C.chaux, 2.5, { a: 0.5 }) + stroke(oval(W / 2, y + h / 2, Math.min(w, h) * 0.2), C.chaux, 2.5, { a: 0.5 }) + stroke(`M${x} ${y + h * 0.24}h${w * 0.14}v${h * 0.52}h${-w * 0.14}M${x + w} ${y + h * 0.24}h${-w * 0.14}v${h * 0.52}h${w * 0.14}`, C.chaux, 2.5, { a: 0.5 }) + fill(`M${x} ${y + h * 0.86}h${w}v${h * 0.14}h${-w}Z`, dark, 0.5)
    + (back ? arrow(`M${W * 0.8} ${H * 0.2}Q${W * 0.5} ${H * 0.02} ${W * 0.22} ${H * 0.2}`, `M${W * 0.26} ${H * 0.13}L${W * 0.22} ${H * 0.2}L${W * 0.29} ${H * 0.21}`) : arrow(`M${W * 0.2} ${H * 0.78}Q${W * 0.5} ${H * 0.96} ${W * 0.78} ${H * 0.78}`, `M${W * 0.71} ${H * 0.77}L${W * 0.78} ${H * 0.78}L${W * 0.74} ${H * 0.85}`)));
}
