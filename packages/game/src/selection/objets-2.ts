import type { Look } from "./athlete";
import { C, fill, lanes, oval, put, stroke, svg, word } from "./piste";

/** Blasons, faces du masque, briques, torches : ce que montrent les six derniers modes. */

/** Les quatre académies : une couleur, un signe. */
export const CLUBS = [
  { id: "harmattan", c: C.citron, ink: C.nuit, mark: ["M18 40H66A11 11 0 1 0 55 29", "M12 56H80A11 11 0 1 1 69 67", "M26 72H50A8 8 0 1 1 42 80"].map((d) => stroke(d, C.nuit, 7, { cap: "round" })).join("") },
  { id: "monolithe", c: C.chaux, ink: C.nuit, mark: fill("M22 26H46V46H22ZM52 26H78V46H52ZM22 52H36V74H22ZM42 52H78V74H42ZM30 80H70V90H30Z", C.nuit) },
  { id: "maree", c: C.ciel, ink: C.nuit, mark: ["M14 38Q26 24 38 38T62 38T86 38", "M14 56Q26 42 38 56T62 56T86 56", "M14 74Q26 60 38 74T62 74T86 74"].map((d) => stroke(d, C.nuit, 7.5)).join("") },
  { id: "foudre", c: C.braise, ink: C.nuit, mark: fill("M58 14 24 56H46L38 90 76 44H53Z", C.nuit) },
] as const;
/** Une bannière qui pend, son blason au milieu. 100 sur 170. */
export const banner = (k: number, on = false) => { const c = CLUBS[k]!; return svg(112, 182, put(6, 4, fill("M0 6H100V150L50 172 0 150Z", c.c) + fill("M62 6H100V150L62 166Z", C.nuit, 0.14) + stroke("M9 14V144L50 162 91 144V14", c.ink, on ? 5 : 2.5) + (on ? stroke("M17 20V139L50 153 83 139V20", c.ink, 2) : "") + put(10, 30, c.mark, { s: 0.8 }) + stroke("M-4 4H104", C.chaux, 8, { cap: "round" }))); };
export const crest = (k: number) => { const c = CLUBS[k]!; return svg(100, 100, fill("M6 8H94V62L50 96 6 62Z", c.c) + stroke("M6 8H94V62L50 96 6 62Z", C.nuit, 4, { join: "miter" }) + put(20, 10, c.mark, { s: 0.6 })); };

/** Une recrue sort des vestiaires : son visage vient de son numéro. */
export const recruitLook = (id: number): Look => ({ hair: (id * 5 + 2) % 8, hairColor: (id * 7 + 1) % 6, skin: (id * 3) % 4, eyes: (id * 11) % 4, mark: (id * 13) % 5, outfit: (id * 17) % 5 });
/** Un socle de vente, avec la force gravée dessus. */
export const plinth = (n: string, on: boolean) => { const t = word(n, [on ? C.nuit : C.chaux], { w: 24 }); return svg(120, 70, fill("M8 10H112L120 70H0Z", on ? C.citron : C.nuit3) + fill("M0 0H120V14H0Z", C.chaux) + put(60 - (t.w * 0.42) / 2, 22, t.body, { s: 0.42 })); };
export const token = svg(40, 40, fill(oval(20, 20, 18), C.citron) + stroke(oval(20, 20, 13), C.nuit, 3) + fill("M20 11 29 20 20 29 11 20Z", C.nuit));

/** Façon de répondre, en signe : la même sur la face du masque et dans le panneau. */
const SHAPE: Record<string, (c: string) => string> = {
  ranger: (c) => stroke("M12 34V78H42V34M58 34V78H88V34", c, 7, { join: "miter" }) + fill(oval(27, 20, 9), c) + fill(oval(73, 20, 9), c),
  ordonner: (c) => stroke("M10 80H30V60H50V40H70V20H92", c, 8, { join: "miter" }),
  regler: (c) => stroke("M14 28H86M14 72H86", c, 6) + fill(oval(36, 28, 13), c) + fill(oval(66, 72, 13), c),
  calculer: (c) => stroke("M14 32H46M30 16V48M56 68H88M56 82H88M58 18 86 46M86 18 58 46M14 66 44 92M14 92 44 66", c, 6.5),
  construire: (c) => stroke("M10 60H46V92H10ZM54 60H90V92H54ZM32 20H68V52H32Z", c, 7, { join: "miter" }),
};
export const shapeSvg = (id: string, c: string = C.nuit) => svg(100, 100, SHAPE[id]?.(c) ?? "");

type Face = { shape: string; open: boolean; crack: number };
const P5 = (cx: number, cy: number, r: number, i: number): [number, number] => { const a = -Math.PI / 2 + ((i - 0.5) * 2 * Math.PI) / 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
/** Centre d'une face du masque, dans 400 sur 400. */
export const faceAt = (i: number): [number, number] => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [200 + Math.cos(a) * 115, 206 + Math.sin(a) * 115]; };
/** Obsidienne : un masque de verre volcanique à cinq faces. Les fissures laissent passer la lave. */
export function maskSvg(faces: readonly Face[], aim: number | null, heart: boolean, down = false): string {
  const at = (r: number, i: number) => P5(200, 206, r, i).map((x) => Math.round(x * 10) / 10).join(" ");
  const cell = (f: Face, i: number) => {
    const d = `M${at(92, i)}L${at(190, i)} ${at(190, i + 1)} ${at(92, i + 1)}Z`, [x, y] = faceAt(i), a = (i * 360) / 5;
    const crack = f.crack ? put(x, y, stroke("M-46 -30 -20 -16 -28 4 2 14 -8 34M2 14 30 4 46 22", C.braise, 6, { join: "miter" }) + (f.crack > 1 ? stroke("M40 -34 18 -20 26 -2 4 -8 -6 -34M-44 20 -22 30", C.citron, 6, { join: "miter" }) : ""), { r: a, s: 0.78 }) : "";
    return fill(d, aim === i ? C.citron : f.open ? (i % 2 ? C.nuit3 : "#2a3266") : C.encre) + (f.open ? put(x - 27, y - 27, inside(shapeSvg(f.shape, aim === i ? C.nuit : C.chaux)), { s: 0.54 }) : stroke(`M${x - 18} ${y}H${x + 18}`, C.nuit3, 6)) + crack + stroke(d, C.encre, 7, { join: "miter" });
  };
  const inner = `M${[0, 1, 2, 3, 4].map((i) => at(90, i)).join("L")}Z`;
  return svg(400, 410, put(0, down ? 14 : 0, faces.map(cell).join("") + stroke(`M${[0, 1, 2, 3, 4].map((i) => at(193, i)).join("L")}Z`, C.braise, 5, { join: "miter" }) + fill(inner, heart ? C.citron : C.nuit) + stroke(inner, C.encre, 6, { join: "miter" }) + fill("M146 176 190 196 186 210 150 202ZM254 176 210 196 214 210 250 202Z", heart ? C.nuit : C.braise) + lanes("M160 240H240", heart ? [C.nuit, C.citron, C.nuit] : [C.braise, C.nuit, C.braise], 18) + stroke("M200 140V168", heart ? C.nuit : C.braise, 6)));
}
const inside = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");

/** Les cinq manches de la finale, chacune son signe. */
const HEAT: Record<string, (c: string) => string> = {
  sprint: (c) => stroke("M16 24 42 50 16 76M42 24 68 50 42 76M68 24 94 50 68 76", c, 9, { join: "miter" }),
  briques: (c) => fill("M10 56H46V82H10ZM54 56H90V82H54ZM32 24H68V50H32Z", c),
  duel: (c) => fill("M8 50 40 24V76ZM92 50 60 24V76Z", c) + stroke("M50 14V86", c, 6),
  silence: (c) => stroke(oval(50, 50, 34), c, 7) + stroke("M34 58H66", c, 8) + fill("M32 36H44V44H32ZM56 36H68V44H56Z", c),
  tir: (c) => stroke(oval(50, 50, 38), c, 7) + stroke(oval(50, 50, 21), c, 6) + fill(oval(50, 50, 8), c),
};
export const heatSvg = (id: string, state: "faite" | "ici" | "apres") => svg(100, 100, fill(oval(50, 50, 48), state === "ici" ? C.citron : state === "faite" ? C.braise : C.nuit2) + stroke(oval(50, 50, 45), C.chaux, state === "apres" ? 2 : 5) + put(17, 17, HEAT[id]?.(state === "apres" ? C.nuit3 : C.nuit) ?? "", { s: 0.66 }));
export const brick = (n: number, on: boolean) => { const t = word(String(n), [C.nuit], { w: 24 }); return svg(120, 84, fill("M0 0H120V84H0Z", on ? C.citron : C.braise) + fill("M0 62H120V84H0Z", on ? C.braise : C.terre) + stroke("M0 0H120V84H0Z", C.chaux, 5, { join: "miter" }) + put(60 - t.w * 0.24, 9, t.body, { s: 0.48 })); };
/** Un pilier de basalte : il pousse avec les couronnes. */
export const pillar = (w: number, h: number, on: boolean) => svg(w, h, fill(`M0 0H${w}V${h}H0Z`, C.nuit3) + fill(`M${w * 0.62} 0H${w}V${h}H${w * 0.62}Z`, C.nuit2) + [0.33, 0.62].map((k) => stroke(`M${w * k} 8V${h}`, C.nuit, 2.5)).join("") + fill(`M0 0H${w}V8H0Z`, on ? C.citron : C.chaux));

/** Une notion sur le tableau : neuve, réussie, ratée, reprise, perdue. */
export function magnet(state: string, on: boolean): string {
  const base = { neuve: C.chaux, reussie: C.citron, ratee: C.braise, reprise: C.citron, perdue: C.cendre }[state] ?? C.chaux;
  const mark = state === "reussie" ? stroke("M30 52 45 66 72 36", C.nuit, 10, { join: "miter" }) : state === "ratee" ? stroke("M34 34 66 66M66 34 34 66", C.nuit, 10) : state === "reprise" ? stroke("M68 38A22 22 0 1 0 70 60", C.nuit, 9) + fill("M58 40H82V18Z", C.nuit) : state === "perdue" ? stroke("M32 50H68", C.nuit, 10) : stroke(oval(50, 50, 16), C.terre, 7);
  return svg(120, 120, put(10, 10, (on ? stroke(oval(50, 50, 55), C.citron, 6) : "") + fill(oval(50, 50, 46), base) + stroke(oval(50, 50, 40), C.nuit, 3) + mark));
}
