import { C, fill, lanes, oval, put, ringSvg, stroke, svg } from "./piste";

/** Ce que les joueurs portent, gagnent ou cassent. Mêmes lignes de piste que le reste du stade. */

/** La couronne du roi : une pointe par éclat. Une pointe perdue laisse une cassure. */
export function crownSvg(on: number, max: number): string {
  const w = 34 * max + 12, prong = (i: number) => { const x = 6 + i * 34; return i < on ? fill(`M${x} 52 ${x + 17} 6 ${x + 34} 52Z`, C.citron) + fill(`M${x + 17} 6 ${x + 34} 52H${x + 17}Z`, C.braise) + fill(oval(x + 17, 7, 5.5), C.chaux) : fill(`M${x} 52 ${x + 9} 38 ${x + 15} 45 ${x + 23} 36 ${x + 34} 52Z`, C.nuit3); };
  return svg(w, 76, Array.from({ length: max }, (_, i) => prong(i)).join("") + lanes(`M6 62H${w - 6}`, [C.citron, C.nuit, C.citron], 18));
}
/** Les huit techniques, une marque par geste. */
const MARK: Record<string, string> = {
  seche: stroke("M22 50H68M52 32 70 50 52 68", C.citron, 9, { join: "miter" }),
  miroir: fill("M44 24V76L18 50Z", C.citron) + fill("M56 24V76L82 50Z", C.ciel) + stroke("M50 18V82", C.chaux, 4),
  ancre: stroke("M50 34V76M34 44H66M24 58C28 78 72 78 76 58", C.ciel, 8, { cap: "round" }) + stroke(oval(50, 25, 8), C.ciel, 6),
  rafale: stroke("M24 70 46 28M42 74 64 32M60 78 82 36", C.braise, 8, { cap: "round" }),
  plane: fill("M16 58C34 26 62 24 86 34 66 38 58 46 52 62 42 52 30 52 16 58Z", C.chaux) + stroke("M26 74H60", C.ciel, 5, { cap: "round" }),
  brouillard: ["M20 36C32 26 42 46 54 36S76 26 82 36", "M18 52C30 42 40 62 52 52S74 42 82 52", "M24 68C34 58 44 78 56 68S74 60 78 68"].map((d) => stroke(d, C.chaux, 6.5, { cap: "round" })).join(""),
  souffle: stroke("M50 50A8 8 0 0 1 58 58A16 16 0 0 1 34 58A24 24 0 0 1 58 30A28 28 0 0 1 82 62", C.citron, 7, { cap: "round" }),
  crochet: stroke("M22 70H48C74 70 76 32 52 30", C.braise, 9) + fill("M56 14V46L32 30Z", C.braise),
};
export const talentSvg = (id: string, used = false) => svg(100, 100, `<g${used ? ' opacity="0.38"' : ""}>` + fill(oval(50, 50, 48), C.nuit) + lanes(oval(50, 50, 43), [C.chaux, C.nuit, C.chaux], 8) + (MARK[id] ?? "") + "</g>" + (used ? stroke("M18 82 82 18", C.chaux, 5) : ""));
/** Un masque fendu par trahison. */
export const MASK = svg(60, 60, fill("M8 10C22 16 38 16 52 10 56 34 46 52 30 56 14 52 4 34 8 10Z", C.chaux) + fill("M30 14.500C38 14.500 46 13 52 10 56 34 46 52 30 56Z", C.cendre) + fill("M14 26 26 30 24 35 16 34ZM46 26 34 30 36 35 44 34Z", C.encre) + stroke("M22 45C26 41 34 41 38 45", C.encre, 2.6) + stroke("M34 8 27 22 35 30 28 44", C.terre, 3, { join: "miter" }));
/** Le pot commun : un brasier. `n` : de 0 à 4, la hauteur des flammes. */
export function brazier(n: number): string {
  const f = (x: number, h: number, c: string) => fill(`M${x - 13} 92C${x - 20} ${92 - h * 0.5} ${x - 2} ${92 - h * 0.6} ${x} ${92 - h}C${x + 5} ${92 - h * 0.6} ${x + 20} ${92 - h * 0.45} ${x + 13} 92Z`, c);
  return svg(120, 140, (n ? f(42, 24 + n * 10, C.braise) + f(78, 20 + n * 9, C.braise) + f(60, 32 + n * 13, C.braise) + f(60, 16 + n * 9, C.citron) : fill("M40 90H80V94H40Z", C.terre3)) + fill("M18 90H102L88 116H32Z", C.nuit3) + stroke("M18 91H102", C.chaux, 5) + stroke("M40 116 30 138M80 116 90 138", C.nuit3, 7) + lanes("M30 104H90", [C.citron, C.nuit3, C.citron], 7));
}
/** Une pierre plate posée sur la lave. */
export const stone = (w: number, h: number) => svg(w, h, fill(`M${w * 0.04} ${h * 0.34}L${w * 0.16} ${h * 0.98}H${w * 0.86}L${w * 0.97} ${h * 0.36}Z`, C.encre) + fill(oval(w / 2, h * 0.36, w * 0.48, h * 0.32), C.nuit3) + stroke(oval(w / 2, h * 0.36, w * 0.44, h * 0.27), C.chaux, 2.5) + stroke(oval(w / 2, h * 0.36, w * 0.4, h * 0.23), C.chaux, 1.5));
/** Une sortie en haut du puits. */
export const gate = (full: boolean) => svg(60, 74, fill("M8 74V32A22 22 0 0 1 52 32V74Z", full ? C.nuit2 : C.citron) + stroke("M8 74V32A22 22 0 0 1 52 32V74", C.chaux, 5) + (full ? "" : stroke("M18 74V34A12 12 0 0 1 42 34V74", C.nuit, 3)));
/** La cendre qui monte, sur toute la largeur. Ses vagues sont des couloirs. */
export function ashes(W: number, H: number): string {
  const n = Math.max(4, Math.round(W / 90)), s = W / n, wave = (y: number, a: number, k: number) => `M0 ${y}${Array.from({ length: n }, (_, i) => `Q${(i + 0.5) * s} ${y + (i % 2 === k ? a : -a)} ${(i + 1) * s} ${y}`).join("")}`;
  return svg(W, H, fill(`${wave(14, 12, 0)}V${H}H0Z`, C.nuit3) + fill(`${wave(26, 12, 1)}V${H}H0Z`, C.cendre) + fill(`${wave(42, 12, 0)}V${H}H0Z`, C.nuit3) + fill(`${wave(60, 10, 1)}V${H}H0Z`, C.encre) + stroke(wave(14, 12, 0), C.chaux, 3));
}
/** Un souffle : plein, ou vide. */
export const breath = (on: boolean) => svg(40, 40, on ? lanes(oval(20, 20, 13), [C.ciel, C.nuit, C.ciel], 11) + fill(oval(20, 20, 4), C.chaux) : stroke(oval(20, 20, 14), C.nuit3, 4, { dash: "5 5" }));
export { ringSvg };
