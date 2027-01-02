import { C, fill, lanes, oval, put, stroke, svg, word } from "./piste";
import { lamps, night, stands } from "./terrain";

/** Les lieux du Cratère où l'on se joue seul, ou à deux : le trône, le puits, l'œil, le tunnel, la cage, la lave. */

/** Le trône : un tas de dalles de basalte, et un couloir de chaux qui y mène. */
export function throne(W: number, H: number, t: { x: number; y: number; w: number }): string {
  const floor = H * 0.8, slabs = 5, sh = (H * 0.96 - t.y) / slabs, slab = (i: number) => { const w = t.w * (1 + i * 0.36), y = t.y + i * sh; return fill(`M${t.x - w / 2} ${y}H${t.x + w / 2}L${t.x + w / 2 + 10} ${y + sh}H${t.x - w / 2 - 10}Z`, i % 2 ? C.nuit2 : C.nuit3) + stroke(`M${t.x - w / 2} ${y + 2}H${t.x + w / 2}`, C.chaux, 3); };
  const back = H * 0.42, horn = (k: 1 | -1) => fill(`M${t.x + k * t.w * 0.2} ${t.y}L${t.x + k * t.w * 0.3} ${t.y - back * 0.86}Q${t.x + k * t.w * 0.38} ${t.y - back * 1.12} ${t.x + k * t.w * 0.66} ${t.y - back * 1.2}Q${t.x + k * t.w * 0.52} ${t.y - back * 0.7} ${t.x + k * t.w * 0.5} ${t.y}Z`, C.encre) + stroke(`M${t.x + k * t.w * 0.33} ${t.y}L${t.x + k * t.w * 0.38} ${t.y - back * 0.8}`, C.braise, 4);
  return svg(W, H, night(W, H) + stands(W, t.x, floor, W * 0.5, H * 0.26, 6) + lamps(W, 12) + fill(`M0 ${floor}H${W}V${H}H0Z`, C.terre) + fill(`M0 ${floor}H${W}V${floor + 7}H0Z`, C.terre2)
    + lanes(`M${-W * 0.05} ${H * 0.955}H${t.x}`, [C.chaux, C.terre2, C.chaux, C.terre2, C.chaux], H * 0.075)
    + Array.from({ length: 5 }, (_, i) => stroke(oval(t.x, t.y - H * 0.2, t.w * (0.62 + i * 0.16)), i % 2 ? C.terre : C.braise, 7, { a: 0.85 - i * 0.14 })).join("") + horn(1) + horn(-1) + fill(`M${t.x - t.w * 0.34} ${t.y}V${t.y - back * 0.66}Q${t.x} ${t.y - back * 0.92} ${t.x + t.w * 0.34} ${t.y - back * 0.66}V${t.y}Z`, C.nuit) + stroke(`M${t.x - t.w * 0.27} ${t.y}V${t.y - back * 0.6}Q${t.x} ${t.y - back * 0.8} ${t.x + t.w * 0.27} ${t.y - back * 0.6}V${t.y}`, C.nuit3, 5)
    + Array.from({ length: slabs }, (_, i) => slab(slabs - 1 - i)).join(""));
}
/** Le puits des repêchés : une fente dans la roche, une prise par ligne, la nuit du stade tout en haut. */
export function shaft(W: number, H: number, c: { x0: number; x1: number; y(step: number): number; height: number }): string {
  const top = c.y(c.height), teeth = (k: 0 | 1) => { const x = k ? c.x1 : c.x0, d = k ? 1 : -1, n = c.height * 2; return `M${k ? W : 0} ${top - 6}H${x}${Array.from({ length: n + 3 }, (_, i) => `L${x + d * (i % 2 ? 12 : 0)} ${top + ((H - top) * (i + 1)) / (n + 3)}`).join("")}V${H}H${k ? W : 0}Z`; };
  const num = (s: number) => { const t = word(String(s), [C.chaux], { w: 20 }), h = Math.min(0.2, (c.y(0) - c.y(1)) * 0.0062); return put(c.x0 + 7, c.y(s) - 100 * h - 5, t.body, { s: h, a: 0.55 }); };
  return svg(W, H, night(W, H) + stands(W, W / 2, top, W * 0.44, H * 0.05, 5) + lamps(W, 10) + fill(`M0 ${top - 6}H${W}V${H}H0Z`, C.terre3) + Array.from({ length: c.height }, (_, s) => (s % 2 ? "" : fill(`M0 ${c.y(s + 1)}H${W}V${c.y(s)}H0Z`, C.terre2, 0.55))).join("")
    + Array.from({ length: c.height }, (_, i) => i + 1).map((s) => (s === c.height ? "" : stroke(`M${c.x0} ${c.y(s) + 2}H${c.x1}`, C.chaux, 2.5, { a: 0.5, dash: "26 9" }) + num(s))).join("") + fill(teeth(0), C.terre) + fill(teeth(1), C.terre) + stroke(`M0 ${top - 4}H${W}`, C.chaux, 5));
}
/** L'œil du cratère, vu d'en haut : douze couloirs, et le soleil au milieu. */
export function eye(W: number, H: number, e: { cx: number; cy: number; rx: number; ry: number; top: number; goal: number; bare: number; at(k: number): number }): string {
  const o = (k: number) => oval(e.cx, e.cy, e.rx * e.at(k), e.ry * e.at(k)), beams = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI + 0.13, b = a + 0.12, R = Math.max(W, H); return fill(`M${e.cx} ${e.cy}L${e.cx + Math.cos(a) * R} ${e.cy + Math.sin(a) * R} ${e.cx + Math.cos(b) * R} ${e.cy + Math.sin(b) * R}Z`, C.braise, 0.1); }).join("");
  return svg(W, H, night(W, H) + beams + Array.from({ length: e.top }, (_, k) => fill(o(k - 0.5), k >= e.bare - 1 ? (k % 2 ? C.braise : "#e9611f") : k % 2 ? C.terre : C.terre2) + stroke(o(k - 0.5), k === e.goal ? C.citron : C.chaux, k === e.goal ? 5 : 1.5, { a: k === e.goal ? 1 : 0.7 })).join("")
    + fill(o(e.top - 0.5), C.citron) + lanes(oval(e.cx, e.cy, e.rx * e.at(e.top) * 0.62, e.ry * e.at(e.top) * 0.62), [C.nuit, C.citron, C.nuit], 7));
}
/** Le tunnel des vestiaires : des arches qui s'enfoncent, une par match à venir. */
export function tunnel(W: number, H: number): string {
  const cx = W / 2, arch = (t: number) => { const w = W * 0.62 * t + 14, top = H * 0.5 - H * 0.52 * t, r = w; return `M${cx - w} ${H * (0.62 + 0.42 * t)}V${top + r * 0.6}A${w} ${r * 0.6} 0 0 1 ${cx + w} ${top + r * 0.6}V${H * (0.62 + 0.42 * t)}Z`; }, n = 7;
  return svg(W, H, fill(`M0 0H${W}V${H}H0Z`, C.nuit2) + Array.from({ length: n }, (_, i) => { const t = 1.25 - i * 0.185; return fill(arch(t), i % 2 ? C.nuit2 : C.nuit) + stroke(arch(t), i === n - 1 ? C.citron : C.chaux, Math.max(1.5, 6 * t), { a: 0.25 + 0.1 * i }); }).join("")
    + fill(`M${cx - 18} ${H * 0.66}H${cx + 18}L${W * 1.1} ${H}H${-W * 0.1}Z`, C.terre) + [-1, -0.45, 0.45, 1].map((k) => stroke(`M${cx + k * 16} ${H * 0.66}L${cx + k * W * 0.6} ${H}`, C.chaux, 3)).join(""));
}
/** La cage, vue de l'endroit où l'on tire. */
export function cage(W: number, H: number, g: { x: number; y: number; w: number; h: number }): string {
  const y0 = g.y + g.h, net = Array.from({ length: 11 }, (_, i) => stroke(`M${g.x + (g.w * (i + 0.5)) / 11} ${g.y}V${y0}`, C.chaux, 1.2, { a: 0.3 })).join("") + Array.from({ length: 6 }, (_, i) => stroke(`M${g.x} ${g.y + (g.h * (i + 0.5)) / 6}H${g.x + g.w}`, C.chaux, 1.2, { a: 0.3 })).join("");
  return svg(W, H, night(W, H) + stands(W, W / 2, y0, W * 0.4, H * 0.2, 7) + lamps(W, 10) + fill(`M0 ${y0}H${W}V${H}H0Z`, C.terre) + [0, 1, 2].map((i) => fill(`M0 ${y0 + (H - y0) * (0.1 + i * 0.32)}H${W}V${y0 + (H - y0) * (0.24 + i * 0.36)}H0Z`, C.terre2, 0.6)).join("") + stroke(`M0 ${y0 + 2}H${W}M${g.x - g.w * 0.16} ${y0}L${-W * 0.06} ${H}M${g.x + g.w * 1.16} ${y0}L${W * 1.06} ${H}`, C.chaux, 3.5)
    + fill(`M${g.x} ${g.y}H${g.x + g.w}V${y0}H${g.x}Z`, C.encre, 0.85) + net + [1, 2].map((k) => stroke(`M${g.x + (g.w * k) / 3} ${g.y}V${y0}`, C.chaux, 2.5, { a: 0.55, dash: "9 8" })).join("") + stroke(`M${g.x} ${y0}V${g.y}H${g.x + g.w}V${y0}`, C.chaux, 9, { join: "miter" }) + stroke(`M${g.x} ${y0}V${g.y}H${g.x + g.w}V${y0}`, C.terre, 2.5, { join: "miter" }));
}
/** Le fond du cratère : la lave respire entre les pierres. */
export function lava(W: number, H: number, y0: number): string {
  const n = Math.max(4, Math.round(W / 150)), s = W / n, row = (y: number, a: number, k: number) => `M${-s} ${y}${Array.from({ length: n + 2 }, (_, i) => `Q${(i - 0.5) * s} ${y + (i % 2 === k ? a : -a)} ${i * s} ${y}`).join("")}`, rows = 7;
  return svg(W, H, night(W, H) + stands(W, W / 2, y0, W * 0.56, H * 0.1, 5) + lamps(W, 12) + fill(`M0 ${y0}H${W}V${H}H0Z`, C.terre3) + Array.from({ length: rows }, (_, i) => { const y = y0 + ((H - y0) * (i + 0.6)) / rows; return stroke(row(y, 9 + i * 2, i % 2), i % 3 === 1 ? C.braise : C.terre, 5 + i * 2.2) + stroke(row(y + 3 + i, 9 + i * 2, i % 2), C.citron, 1.5 + i * 0.3, { a: i % 3 === 1 ? 0.8 : 0 }); }).join("") + stroke(`M0 ${y0}H${W}`, C.chaux, 4));
}
