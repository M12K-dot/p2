import { BIB, C, ballBody, fill, lanes, oval, put, stroke, svg } from "./piste";

/** Un emblème par mode, 80 sur 80 : sa règle en une image. Tous dans les mêmes lignes de piste. */
const [J, B] = BIB, dot = (x: number, y: number, r: number, c: string) => fill(oval(x, y, r), c), ring = (x: number, y: number, r: number, c: string, w = 4) => stroke(oval(x, y, r), c, w);
/** Une silhouette de joueur, buste et tête. */
const man = (x: number, y: number, c: string, s = 1) => put(x, y, dot(0, -11, 6.5, c) + fill("M-11 12V4A11 9 0 0 1 11 4V12Z", c), { s });
const target = (x: number, y: number, r: number, c: string, d: string) => dot(x, y, r, c) + ring(x, y, r * 0.6, d, r * 0.2) + dot(x, y, r * 0.22, d);
const ball = (x: number, y: number, s: number, hot = false) => put(x - 20 * s, y - 20 * s, ballBody(hot), { s });
const E: Record<string, string> = {
  "premiere-selection": lanes("M14 72V34A26 26 0 0 1 66 34V72", [C.chaux, C.nuit, C.chaux], 11) + ball(40, 52, 0.95, true),
  "selection-des-100": [0, 1, 2, 3].flatMap((y) => [0, 1, 2, 3].map((x) => ((x + y * 4) % 11 === 5 || (x === 2 && y < 2) ? ring(13 + x * 18, 13 + y * 18, 6, C.terre3, 2) : target(13 + x * 18, 13 + y * 18, 8, (x + y) % 5 === 3 ? J : C.chaux, C.nuit)))).join(""),
  "match-3-contre-3": lanes("M14 62 40 18 66 62Z", [C.chaux, C.nuit, C.chaux], 9) + dot(14, 62, 10, J) + dot(66, 62, 10, J) + ball(40, 18, 0.75),
  "duel-2-contre-2": man(16, 30, J) + man(38, 30, J) + man(62, 30, B) + stroke("M62 56C62 74 30 76 27 60", C.chaux, 5) + fill("M16 62 27 48 38 62Z", C.chaux),
  "duel-des-egos": lanes("M6 14A30 30 0 0 1 6 66", [J, C.nuit, J, C.nuit, J], 34) + lanes("M74 14A30 30 0 0 0 74 66", [B, C.nuit, B, C.nuit, B], 34) + stroke("M46 4 34 76", C.chaux, 5),
  "classement-des-egos": [0, 1, 2, 3].map((i) => fill(`M${6 + i * 17} 74V${58 - i * 13}H${23 + i * 17}V74Z`, i === 3 ? J : i % 2 ? C.chaux : C.cendre)).join("") + man(65, 7, J, 0.62) + stroke("M12 40 40 14", C.braise, 4.5) + fill("M46 8 43 23 32 11Z", C.braise),
  "roi-contre-tous": fill("M20 40 14 14 30 26 40 8 50 26 66 14 60 40Z", J) + stroke("M20 47H60", J, 5) + [0, 1, 2, 3].map((i) => man(13 + i * 18, 66, i ? C.chaux : B, 0.72)).join(""),
  "zone-des-repeches": lanes("M12 76V40M68 76V40", [C.chaux, C.nuit, C.chaux], 8) + [0, 1, 2, 3].map((i) => stroke(`M12 ${72 - i * 11}H68`, C.chaux, 3.5)).join("") + fill("M26 34A14 14 0 0 1 54 34Z", J) + stroke("M40 14V4M22 20 15 13M58 20 65 13", J, 4.5) + man(40, 58, C.braise, 0.8),
  "ligue-des-academies": [[18, 18, J], [62, 18, B], [18, 62, C.braise], [62, 62, C.chaux]].map(([x, y, c]) => fill(`M${+x! - 13} ${+y! - 13}H${+x! + 13}V${+y! + 3}L${x} ${+y! + 15} ${+x! - 13} ${+y! + 3}Z`, c as string)).join("") + stroke("M34 18H46M34 60H46M18 36V44M62 36V44", C.chaux, 3.5),
  "vol-de-talent": put(40, 40, lanes("M-24 -8A25 25 0 0 1 22 -12M24 8A25 25 0 0 1 -22 12", [C.chaux, C.nuit, C.chaux], 11) + fill("M14 -4 32 -6 24 -22ZM-14 4 -32 6 -24 22Z", C.chaux) + fill("M4 -17 -11 4H-1L-4 18 11 -4H1Z", J)),
  "double-elimination": stroke("M6 12H26V30H46M6 48H26V30", J, 5, { join: "miter" }) + stroke("M6 66H46V48M26 48V66", B, 5, { join: "miter" }) + stroke("M46 30H60V52H46", C.chaux, 5, { join: "miter" }) + dot(66, 41, 9, C.braise) + stroke("M4 12H12M4 48H12", C.chaux, 5),
  "test-d-eveil": lanes("M10 72V62H26V48H42V34H58V20H74", [J, C.nuit, J], 10) + [[18, 14], [34, 6]].map(([x, y]) => dot(x!, y!, 3, C.chaux)).join("") + stroke("M12 34 30 22M20 42 38 30", C.chaux, 3),
  "defi-du-genie": fill("M40 6 70 28 60 70H20L10 28Z", C.nuit3) + stroke("M40 6 70 28 60 70H20L10 28Z", C.chaux, 4, { join: "miter" }) + stroke("M40 38 28 14M40 38 66 44M40 38 32 70M40 38 12 40", J, 3.5) + dot(40, 38, 7, C.braise),
  "alliance-temporaire": lanes(oval(28, 40, 19), [J, C.nuit, J], 10) + lanes("M52 21A19 19 0 1 1 46 58", [B, C.nuit, B], 10) + stroke("M48 34 60 40 50 46", C.braise, 4.5, { join: "miter" }) + stroke("M66 10 72 4M72 16 78 14", C.chaux, 3),
  revanche: lanes("M62 58A28 28 0 1 1 66 32", [C.chaux, C.nuit, C.chaux], 11) + fill("M74 40 54 38 70 20Z", C.chaux) + ball(38, 42, 0.62, true),
  "contrat-des-academies": fill("M16 6H54L66 18V74H16Z", C.chaux) + fill("M54 6V18H66Z", C.cendre) + stroke("M24 26H50M24 36H56M24 46H46", C.nuit, 3.5) + put(56, 60, dot(0, 0, 14, J) + ring(0, 0, 9, C.nuit, 2.5) + fill("M0 -5 5 0 0 5 -5 0Z", C.nuit)),
  "match-des-5-meilleurs": [[40, 14], [22, 26], [58, 26], [10, 42], [70, 42]].map(([x, y], i) => man(x!, y!, i ? J : C.braise, 0.78)).join("") + stroke("M2 58H78", C.chaux, 3.5) + [0, 1, 2, 3, 4, 5, 6].map((i) => dot(8 + i * 11, 69, 4.2, B)).join(""),
  "dernier-ego": lanes(oval(40, 40, 27), [C.braise, C.nuit, J, C.nuit, C.chaux], 22) + dot(40, 40, 13, C.nuit) + man(40, 42, J, 0.8),
};
export const emblem = (mode: string) => svg(80, 80, E[mode] ?? ring(40, 40, 30, C.chaux));
/** La médaille d'un mode gagné : l'emblème pris dans les couloirs du stade, avec son ruban. */
export const medal = (mode: string) => svg(120, 150, fill("M34 0H52L66 40H48ZM86 0H68L54 40H72Z", C.braise) + fill("M43 0H52L66 40H57ZM77 0H68L54 40H63Z", C.chaux) + put(60, 90, dot(0, 0, 57, C.terre3) + lanes(oval(0, 0, 50), [J, C.nuit, J], 11) + dot(0, 0, 43, C.terre) + put(-31, -31, E[mode] ?? "", { s: 0.775 })));
/** L'anneau d'une réussite : plein ou vide. */
export const hoop = (on: boolean) => svg(36, 36, on ? lanes(oval(18, 18, 11.5), [J, C.nuit, J], 11) + dot(18, 18, 2.8, J) : stroke(oval(18, 18, 13), C.chaux, 2, { a: 0.4, dash: "3 4" }));
