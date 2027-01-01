import { C, fill, inner, lanes, oval, put, ringSvg, stroke, svg } from "./piste";

/** Les lieux du Cratère. Chacun se dessine à la taille de l'écran, en une seule image de fond. */
export const night = (W: number, H: number) => fill(`M0 0H${W}V${H}H0Z`, C.nuit);
/** Gradins : des anneaux de nuit, avec leurs projecteurs. */
export const stands = (W: number, cx: number, cy: number, rx: number, ry: number, n: number) => Array.from({ length: n }, (_, i) => fill(oval(cx, cy, rx + (n - i) * W * 0.075, ry + (n - i) * W * 0.045), i % 2 ? C.nuit : C.nuit2)).join("");
export const lamps = (W: number, y: number, n = 4) => Array.from({ length: n }, (_, i) => { const x = (W * (i + 0.5)) / n, s = Math.min(1, W / 700); return fill(`M${x} ${y}L${x - 60 * s} ${y + 260 * s}H${x + 60 * s}Z`, C.chaux, 0.05) + put(x, y, fill("M-17 -6H17V7H-17Z", C.nuit3) + [-11, 0, 11].map((k) => fill(oval(k, 0, 4), C.chaux)).join(""), { s: 0.6 + s * 0.6 }); }).join("");

/** Salle ronde : un anneau fermé, une seule porte. */
export function room(W: number, H: number, c: { cx: number; cy: number; rx: number; ry: number }): string {
  const { cx, cy, rx, ry } = c, dw = Math.min(64, W * 0.12), top = cy - ry;
  return svg(W, H, night(W, H) + stands(W, cx, cy, rx, ry, 6) + lamps(W, Math.max(12, top * 0.32)) + fill(oval(cx, cy + 9, rx, ry), C.terre3) + fill(oval(cx, cy, rx, ry), C.terre)
    + [0.94, 0.88, 0.5, 0.44].map((k) => stroke(oval(cx, cy, rx * k, ry * k), C.chaux, k > 0.8 ? 3 : 2, { a: 0.9 })).join("") + fill(oval(cx, cy, rx * 0.16, ry * 0.16), C.terre2) + stroke(oval(cx, cy, rx * 0.16, ry * 0.16), C.chaux, 2)
    + fill(`M${cx - dw / 2} ${top + 4}V${top - 30}A${dw / 2} ${dw / 2} 0 0 1 ${cx + dw / 2} ${top - 30}V${top + 4}Z`, C.encre) + stroke(`M${cx - dw / 2} ${top + 4}V${top - 30}A${dw / 2} ${dw / 2} 0 0 1 ${cx + dw / 2} ${top - 30}V${top + 4}`, C.braise, 4));
}
/** Terrain vu du bord : le but au fond, des bandes tondues dans la terre. `side` : la couleur du but attaqué. */
export function field(W: number, H: number, y0: number, goal: string): string {
  const l = W * 0.2, r = W * 0.8, f = (t: number) => ({ y: y0 + (H - y0) * t, a: l - (l + W * 0.12) * t, b: r + (W - r + W * 0.12) * t }), bands = 7, gw = Math.min(200, W * 0.32), gh = Math.min(y0 * 0.72, 90), gx = W / 2 - gw / 2, gy = y0 - gh + 4;
  const band = Array.from({ length: bands }, (_, i) => { const t = (i / bands) ** 1.35, u = ((i + 1) / bands) ** 1.35, p = f(t), q = f(u); return fill(`M${p.a} ${p.y}L${p.b} ${p.y} ${q.b} ${q.y} ${q.a} ${q.y}Z`, i % 2 ? C.terre : "#c54a20"); }).join("");
  const p = f(0), q = f(1), m = f(0.2), net = Array.from({ length: 7 }, (_, i) => stroke(`M${gx + (gw * (i + 0.5)) / 7} ${gy}V${y0}`, C.chaux, 1, { a: 0.4 })).join("") + Array.from({ length: 4 }, (_, i) => stroke(`M${gx} ${gy + (gh * (i + 0.5)) / 4}H${gx + gw}`, C.chaux, 1, { a: 0.4 })).join("");
  return svg(W, H, night(W, H) + stands(W, W / 2, y0 + H * 0.2, W * 0.52, H * 0.28, 6) + lamps(W, 14) + fill(`M0 ${y0}H${W}V${H}H0Z`, C.terre2) + band + stroke(`M${p.a} ${p.y}H${p.b}L${q.b} ${q.y}M${p.a} ${p.y}L${q.a} ${q.y}`, C.chaux, 3) + stroke(`M${W / 2 - gw * 0.95} ${p.y}L${W / 2 - gw * 1.15} ${m.y}H${W / 2 + gw * 1.15}L${W / 2 + gw * 0.95} ${p.y}`, C.chaux, 2.5)
    + stroke(`M${W / 2 - gw * 0.45} ${m.y}A${gw * 0.45} ${gw * 0.16} 0 0 0 ${W / 2 + gw * 0.45} ${m.y}`, C.chaux, 2.5) + fill(`M${gx} ${gy}H${gx + gw}V${y0}H${gx}Z`, C.encre, 0.75) + net + stroke(`M${gx} ${y0}V${gy}H${gx + gw}V${y0}`, goal, 7, { join: "miter" }));
}
/** Mur des cent cibles : un échafaudage de terre cuite, et le sol devant. */
export function wall(W: number, H: number, b: { x: number; y: number; s: number }): string {
  const pad = b.s * 0.05, foot = b.y + b.s + pad;
  return svg(W, H, night(W, H) + stands(W, W / 2, foot + 10, W * 0.42, H * 0.3, 6) + lamps(W, 12, W > 640 ? 5 : 3) + fill(`M0 ${foot}H${W}V${H}H0Z`, C.terre) + stroke(`M0 ${foot + 7}H${W}M0 ${foot + 14}H${W}`, C.chaux, 2)
    + fill(`M${b.x - pad * 2.4} ${foot + 6}V${b.y - pad * 2}H${b.x + b.s + pad * 2.4}V${foot + 6}Z`, C.terre3) + fill(`M${b.x - pad} ${foot}V${b.y - pad}H${b.x + b.s + pad}V${foot}Z`, C.terre2));
}
/** Court coupé en deux camps. */
export function court(W: number, H: number, y0: number, a: string, b: string): string {
  const cx = W / 2, cy = (y0 + H) / 2, rx = W * 0.62, ry = (H - y0) * 0.72;
  return svg(W, H, night(W, H) + stands(W, cx, cy, rx * 0.86, ry * 0.95, 6) + lamps(W, 12) + `<clipPath id="k"><path d="M0 ${y0}H${W}V${H}H0Z"/></clipPath><g clip-path="url(#k)">` + fill(oval(cx, cy, rx, ry), C.terre) + fill(`M0 0H${cx}V${H}H0Z`, a, 0.1) + fill(`M${cx} 0H${W}V${H}H${cx}Z`, b, 0.1) + stroke(oval(cx, cy, rx * 0.97, ry * 0.97), C.chaux, 3) + stroke(oval(cx, cy, rx * 0.93, ry * 0.93), C.chaux, 2) + lanes(oval(cx, cy, Math.min(rx * 0.24, 120), Math.min(rx * 0.24, 120) * 0.42), [C.chaux, C.terre, C.chaux], 12) + stroke(`M${cx} ${y0}V${H}`, C.chaux, 3) + "</g>");
}
/** Face-à-face : l'écran fendu en biais, un camp de terre, un camp de nuit. */
export function split(W: number, H: number): string {
  const k = W * 0.09;
  return svg(W, H, fill(`M0 0H${W}V${H}H0Z`, C.nuit) + Array.from({ length: 9 }, (_, i) => stroke(`M${W * 0.52 + i * W * 0.07 + k} 0L${W * 0.52 + i * W * 0.07 - k} ${H}`, C.nuit2, 5)).join("") + fill(`M0 0H${W / 2 + k}L${W / 2 - k} ${H}H0Z`, C.terre) + Array.from({ length: 8 }, (_, i) => stroke(`M${W * 0.44 - i * W * 0.07 + k} 0L${W * 0.44 - i * W * 0.07 - k} ${H}`, C.terre2, 5)).join("") + lanes(`M${W / 2 + k} 0L${W / 2 - k} ${H}`, [C.chaux, C.nuit, C.chaux], 16));
}
/** Ciel du classement : la nuit, le bord du cratère, des faisceaux. */
export function summit(W: number, H: number): string {
  const beams = [0.12, 0.38, 0.66, 0.9].map((x, i) => fill(`M${W * x} 0L${W * (x - 0.1 + i * 0.03)} ${H}H${W * (x + 0.08 + i * 0.03)}Z`, C.chaux, 0.045)).join("");
  return svg(W, H, night(W, H) + Array.from({ length: 5 }, (_, i) => stroke(oval(W * 0.8, H * 0.1, W * (0.22 + i * 0.13), H * (0.2 + i * 0.14)), C.nuit2, 9)).join("") + beams);
}
export { inner, ringSvg };
