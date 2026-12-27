/** Planches de biologie : cellules, microbes, plantes, insecte et ADN. */
import { type Shape, disc, path } from "../kit";
import type { Planche } from "./planches";
import { type P, arc, brise, lisse, onde, ovale, planche, pointille, pose, semis, tube } from "./planches-outils";

const mito = (x: number, y: number, a: number, k = 1): Shape[] => [
  path(ovale(x, y, 27 * k, 13 * k, a), "ink", { fill: "sun", w: 1.8 }),
  path(pose(lisse([[-21, 1], [-17, -6], [-14, 6], [-10, 7], [-8, -7], [-4, -8], [-2, 8], [3, 8], [4, -8], [9, -8], [10, 7], [14, 6], [16, -5], [21, 0]], false), x, y, a, k), "clay", { w: 1.6 }),
];

const animale = planche(300, [
  path(lisse([[36, 152], [46, 100], [92, 62], [160, 50], [232, 53], [294, 76], [324, 126], [320, 188], [284, 232], [212, 250], [130, 249], [68, 228], [42, 194]]), "ink", { fill: "soft", w: 6 }),
  path(lisse([[36, 152], [46, 100], [92, 62], [160, 50], [232, 53], [294, 76], [324, 126], [320, 188], [284, 232], [212, 250], [130, 249], [68, 228], [42, 194]]), "sun", { w: 2.6 }),
  // ribosomes libres
  path(pointille(semis(60, 74, 245, 158, 46, (x, y) => Math.hypot((x - 182) / 1.1, y - 140) > 88 && Math.hypot((x - 180) / 128, (y - 150) / 84) < 1)), "mute", { w: 2.6 }),
  // réticulum endoplasmique, replié autour du noyau
  ...tube(arc(190, 142, 52, 48, 118, 246) + arc(190, 142, 64, 59, 246, 118, true) + arc(190, 142, 76, 70, 118, 240, true), 5, "clay"),
  path(pointille([124, 138, 152, 166, 180, 194, 208, 222, 236].flatMap((a): P[] => [58, 82].map((r): P => [190 + r * Math.cos((a * Math.PI) / 180), 142 + r * 0.92 * Math.sin((a * Math.PI) / 180)]))), "ink", { w: 3 }),
  // noyau : double enveloppe percée de pores, chromatine, nucléole
  path(ovale(192, 142, 41, 38), "ink", { fill: "white", w: 1.8, dash: true }), path(ovale(192, 142, 36, 33), "ink", { fill: "blue", w: 1.8 }),
  path(lisse([[168, 136], [176, 122], [186, 126], [184, 116], [198, 114], [210, 122], [206, 130], [219, 138]], false) + lisse([[170, 150], [178, 160], [188, 156], [196, 166], [208, 158], [216, 152]], false), "ink", { w: 1.4 }),
  disc(198, 144, 8.5, "ink"),
  ...mito(274, 122, 62), ...mito(92, 112, -52, 0.95), ...mito(246, 214, -18), ...mito(150, 226, 6, 0.8),
  // appareil de Golgi : saccules empilés et vésicules
  ...tube([0, 1, 2, 3].map((i) => pose(lisse([[-27 + i * 3, -14 + i * 9], [-14, -8 + i * 8], [0, -6 + i * 7.5], [14, -8 + i * 8], [27 - i * 3, -14 + i * 9]], false), 98, 196, -32)).join(""), 3.4, "leaf", "ink", 1.3),
  path([[66, 180, 4.5], [72, 192, 3], [128, 206, 4.5], [122, 216, 3.4], [104, 222, 3]].map(([x, y, r]) => ovale(x!, y!, r!, r!)).join(""), "ink", { fill: "leaf", w: 1.4 }),
  // lysosomes et centrioles
  path(ovale(262, 172, 9, 9) + ovale(140, 76, 8, 8), "ink", { fill: "red", w: 1.8 }), path(pointille([[259, 170], [265, 174], [262, 168], [138, 75], [143, 78]]), "white", { w: 2.4 }),
  path(pose(brise([[-9, -4], [9, -4], [9, 4], [-9, 4]]), 226, 84, 20) + pose(brise([[-9, -4], [9, -4], [9, 4], [-9, 4]]), 246, 88, 110), "ink", { fill: "white", w: 1.6 }),
  path(pose("M-9 0L9 0", 226, 84, 20) + pose("M-9 0L9 0", 246, 88, 110), "ink", { w: 1.2 }),
], [
  [238, 6, 118, "membrane plasmique", "plasma membrane", 266, 63], [260, 266, 94, "cytoplasme", "cytoplasm", 292, 186], [150, 6, 84, "noyau", "nucleus", 204, 122], [132, 266, 98, "mitochondrie", "mitochondrion", 162, 229], [4, 6, 142, "réticulum endoplasmique", "endoplasmic reticulum", 137, 91], [6, 266, 112, "appareil de Golgi", "Golgi apparatus", 100, 202],
]);

const MUR: P[] = [[34, 64], [178, 54], [324, 62], [330, 150], [322, 240], [180, 248], [38, 238], [29, 150]];
const chloro = (x: number, y: number, a: number, k = 1): Shape[] => [
  path(ovale(x, y, 21 * k, 11 * k, a), "ink", { fill: "leaf", w: 1.8 }),
  path([-12, -4, 4, 12].map((u, i) => [-3, 0, 3].map((v) => pose(`M${u - 2.6} ${v + (i % 2) * 2 - 1}L${u + 2.6} ${v + (i % 2) * 2 - 1}`, x, y, a, k)).join("")).join(""), "white", { w: 1.6 }),
];
const dedans = (e: number): P[] => MUR.map(([x, y]): P => [180 + (x - 180) * (1 - e / 148), 150 + (y - 150) * (1 - e / 94)]);
const vegetale = planche(300, [
  path(brise(MUR), "ink", { fill: "white", w: 13 }), path(brise(MUR), "leaf", { w: 9.6 }), path(brise(MUR), "ink", { w: 1 }),
  path(brise(dedans(11)), "clay", { fill: "soft", w: 2.6 }),
  // vacuole
  path(lisse([[130, 96], [190, 84], [258, 92], [286, 128], [284, 178], [252, 206], [190, 212], [140, 202], [128, 172], [136, 140]]), "ink", { fill: "blue", w: 2 }),
  path(lisse([[150, 108], [190, 97], [236, 100]], false) + lisse([[266, 126], [272, 150], [268, 172]], false), "white", { w: 3 }),
  // noyau
  path(ovale(92, 158, 33, 30), "ink", { fill: "white", w: 1.8, dash: true }), path(ovale(92, 158, 28.5, 25.5), "ink", { fill: "sun", w: 1.8 }), path(lisse([[74, 152], [82, 142], [92, 146], [104, 142], [112, 154]], false) + lisse([[76, 166], [86, 174], [98, 170], [108, 168]], false), "clay", { w: 1.5 }), disc(94, 159, 6.5, "clay"),
  ...chloro(80, 95, -20), ...chloro(296, 98, 58), ...chloro(303, 190, 98, 0.95), ...chloro(238, 225, -5), ...chloro(120, 221, 8), ...chloro(150, 78, -5, 0.85),
  ...mito(224, 75, 4, 0.6), ...mito(170, 225, -8, 0.6), ...mito(56, 124, 86, 0.58),
  path(pointille([[118, 112], [112, 104], [120, 124], [60, 196], [68, 200], [122, 196], [116, 204], [270, 216], [262, 224], [280, 214], [200, 76], [206, 80], [276, 82], [54, 160], [52, 170]]), "mute", { w: 2.6 }),
], [
  [6, 6, 84, "paroi", "cell wall", 64, 62], [102, 6, 118, "membrane plasmique", "plasma membrane", 192, 65], [6, 266, 84, "noyau", "nucleus", 78, 170], [232, 6, 84, "vacuole", "vacuole", 252, 130], [248, 266, 92, "chloroplaste", "chloroplast", 300, 199], [124, 266, 92, "cytoplasme", "cytoplasm", 202, 224],
]);

const stade = (x0: number, x1: number, y: number, r: number) => `${arc(x0, y, r, r, 90, 270)}${arc(x1, y, r, r, -90, 90, true)}z`;
const bacterie = planche(240, [
  // pili
  path([72, 90, 108, 126, 144, 162, 180, 198].map((x, i) => `M${x} 74q${i % 2 ? 4 : -4} -5 0 -11M${x + 6} 166q${i % 2 ? -4 : 4} 5 0 11`).join("") + "M34 84q-7 -2 -9 -8M22 104q-7 1 -11 -4M20 130q-7 1 -10 6M30 152q-5 4 -5 9", "mute", { w: 1.8 }),
  // flagelle
  ...tube(lisse(onde(246, 350, 120, 17, 52, 6), false), 3, "leaf", "ink", 1.3), disc(247, 120, 6, "ink"),
  path(stade(66, 204, 120, 47), "ink", { fill: "clay", w: 2 }), path(stade(66, 204, 120, 38.5), "ink", { fill: "sun", w: 1.4 }), path(stade(66, 204, 120, 33.5), "ink", { fill: "soft", w: 1.4 }),
  path(pointille(semis(38, 90, 198, 60, 60, (x, y) => (Math.hypot((x - 136) / 68, (y - 121) / 25) > 1 && Math.hypot(x - 222, y - 124) > 11 && Math.hypot(Math.max(0, 66 - x, x - 204), y - 120) < 28))), "mute", { w: 3 }),
  // chromosome : une longue molécule circulaire repliée, et un petit plasmide
  path(lisse([[84, 118], [92, 104], [106, 110], [104, 128], [116, 136], [124, 118], [118, 104], [132, 100], [142, 114], [136, 134], [150, 140], [158, 122], [150, 106], [166, 102], [180, 110], [174, 124], [188, 130], [180, 142], [164, 134], [146, 124], [128, 128], [128, 142], [110, 142], [96, 134]]), "red", { w: 2.8 }),
  path(ovale(222, 124, 6, 5), "red", { w: 2 }),
], [
  [6, 6, 84, "paroi", "cell wall", 62, 77], [104, 6, 90, "membrane", "membrane", 158, 84.5], [208, 6, 92, "cytoplasme", "cytoplasm", 210, 104], [90, 206, 92, "chromosome", "chromosome", 137, 134], [256, 206, 84, "flagelle", "flagellum", 310, 131],
]);

const V = 16, rayon = (r: number, i: number, dec = 0): P => [180 + r * Math.cos(((i + dec) * 2 * Math.PI) / V), 140 + r * Math.sin(((i + dec) * 2 * Math.PI) / V)], hexa = (r: number) => brise([30, 90, 150, 210, 270, 330].map((a): P => [180 + r * Math.cos((a * Math.PI) / 180), 140 + r * Math.sin((a * Math.PI) / 180)]));
const virus = planche(280, [
  path(Array.from({ length: V }, (_, i) => brise([rayon(80, i, 0.5), rayon(98, i, 0.5)], false)).join(""), "ink", { w: 5 }), path(Array.from({ length: V }, (_, i) => brise([rayon(80, i, 0.5), rayon(98, i, 0.5)], false)).join(""), "red", { w: 2.4 }),
  path(pointille(Array.from({ length: V }, (_, i) => rayon(100, i, 0.5))), "ink", { w: 13 }), path(pointille(Array.from({ length: V }, (_, i) => rayon(100, i, 0.5))), "red", { w: 9.6 }),
  path(ovale(180, 140, 80, 80), "ink", { fill: "soft", w: 12 }), path(ovale(180, 140, 80, 80), "sun", { w: 8.6 }), path(ovale(180, 140, 80, 80), "ink", { w: 1, dash: true }),
  path(hexa(56), "ink", { fill: "white", w: 12 }), path(hexa(56), "blue", { w: 8.6 }),
  path([30, 90, 150, 210, 270, 330].map((a) => { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); return `M${(180 + 51 * c).toFixed(1)} ${(140 + 51 * s).toFixed(1)}L${(180 + 61 * c).toFixed(1)} ${(140 + 61 * s).toFixed(1)}`; }).join(""), "ink", { w: 1.4 }),
  path(lisse([[152, 128], [166, 108], [182, 118], [174, 138], [156, 150], [164, 168], [180, 160], [190, 140], [184, 122], [198, 110], [210, 126], [200, 148], [190, 168], [206, 164], [212, 150]], false), "ink", { w: 6 }),
  path(lisse([[152, 128], [166, 108], [182, 118], [174, 138], [156, 150], [164, 168], [180, 160], [190, 140], [184, 122], [198, 110], [210, 126], [200, 148], [190, 168], [206, 164], [212, 150]], false), "leaf", { w: 3.2 }),
], [
  [6, 8, 88, "enveloppe", "envelope", 118, 90, "b"], [268, 8, 84, "capside", "capsid", 218, 107, "b"], [6, 244, 114, "matériel génétique", "genetic material", 158, 161, 78], [268, 244, 84, "spicules", "spikes", 263, 196],
]);


const FOLIOLE = "M0 0C6 -13 26 -17 46 0C26 17 6 13 0 0z", NERVURES = "M0 0L41 0M10 0L17 -8M19 0L27 -8M28 0L34 -5M10 0L17 8M19 0L27 8M28 0L34 5";
/** Feuille composée : pétiole, une foliole au bout et deux paires. */
const composee = (x: number, y: number, a: number, k: number): readonly [pet: string, lim: string, ner: string] => {
  const at: readonly (readonly [number, number, number, number])[] = [[46, 0, 0, 1], [40, -1, -58, 0.72], [40, 1, 58, 0.72], [20, -1, -66, 0.52], [20, 1, 66, 0.52]];
  const un = (d: string) => at.map(([u, v, b, m]) => pose(pose(d, u, v, b, m), x, y, a, k)).join("");
  return [pose("M0 0L48 0", x, y, a, k), un(FOLIOLE), un(NERVURES)];
};
const F = [composee(181, 214, -158, 0.92), composee(181, 196, -14, 0.95), composee(178, 156, -150, 0.88), composee(183, 128, -24, 0.86), composee(180, 98, -146, 0.72), composee(182, 86, -28, 0.62)];
const tomate = (x: number, y: number, r: number, vert = false): Shape[] => [
  path(ovale(x, y, r * 1.06, r), "ink", { fill: vert ? "leaf" : "red", w: 2 }), path(arc(x, y, r * 0.66, r * 0.62, 190, 250), "white", { w: 2 }),
  path([200, 235, 270, 305, 340].map((a) => pose(`M0 0Q${r * 0.35} -3 ${r * 0.72} 0Q${r * 0.35} 3 0 0z`, x, y - r * 0.86, a - 360 + (a < 270 ? -22 : a > 270 ? 22 : 0), 1)).join(""), "ink", { fill: "leaf", w: 1.2 }),
];
const etoile = (x: number, y: number, k: number): Shape[] => [
  path([0, 1, 2, 3, 4].map((i) => pose("M0 0C5 -7 14 -7 20 0C14 7 5 7 0 0z", x, y, -90 + i * 72, k)).join(""), "ink", { fill: "sun", w: 1.6 }), disc(x, y, 4 * k, "clay"),
];
const plante = planche(340, [
  path("M100 262Q140 255 180 260Q224 254 262 262V334H100z", "none", { fill: "line" }), path(pointille(semis(104, 268, 154, 62, 60)), "mute", { w: 2.2 }), path("M100 262Q140 255 180 260Q224 254 262 262", "clay", { w: 2.6 }),
  // racines : un pivot et ses ramifications
  path("M176 274Q150 278 126 300M178 288Q154 296 140 322M184 276Q212 280 236 298M183 292Q206 300 218 324M180 304Q168 314 164 328M182 306Q192 316 196 330", "ink", { w: 4.6 }), path("M173 258C175 284 178 304 181 332C184 304 188 284 188 258z", "ink", { fill: "sun", w: 1.8 }), path("M178 274Q150 278 126 300M179 288Q154 296 140 322M184 276Q212 280 236 298M183 292Q206 300 218 324M181 304Q168 314 164 328M182 306Q192 316 196 330", "sun", { w: 2 }),
  // tiges des fleurs et des fruits, puis pétioles
  path("M182 172Q206 160 214 172L214 178M179 116Q160 116 154 126M181 60Q196 44 206 40M180 60Q166 46 156 44", "ink", { w: 5 }), path("M182 172Q206 160 214 172L214 178M179 116Q160 116 154 126M181 60Q196 44 206 40M180 60Q166 46 156 44", "leaf", { w: 2.4 }),
  path(F.map((f) => f[0]).join(""), "ink", { w: 5 }), path(F.map((f) => f[0]).join(""), "leaf", { w: 2.4 }),
  path("M174 262C177 200 177 130 178 40Q180 32 182 40C184 130 185 200 188 262z", "ink", { fill: "leaf", w: 2 }),
  ...[F.slice(0, 3), F.slice(3)].flatMap((g) => [path(g.map((f) => f[1]).join(""), "ink", { fill: "leaf", w: 1.6 }), path(g.map((f) => f[2]).join(""), "white", { w: 1 })]),
  ...tomate(216, 192, 15), ...tomate(150, 139, 12.5), ...etoile(208, 38, 0.86), ...etoile(154, 42, 0.86), ...etoile(180, 26, 0.9),
], [
  [270, 24, 84, "fleur", "flower", 212, 42], [270, 178, 84, "fruit", "fruit", 222, 194], [6, 74, 84, "feuille", "leaf", 137, 71], [6, 226, 84, "tige", "stem", 180, 240], [6, 296, 84, "racine", "root", 178, 292, "d"],
]);

const PETALE: P[] = [[176, 214], [146, 206], [112, 172], [92, 122], [90, 78], [104, 56], [128, 62], [150, 92], [166, 140], [176, 186]], mir = (p: readonly P[], c = 180): P[] => p.map(([x, y]): P => [2 * c - x, y]);
const ETAM: readonly (readonly [string, number, number, number])[] = [["M170 212C158 184 146 156 136 128", 135, 122, -24], ["M174 210C168 178 160 142 156 104", 155, 97, -12], ["M190 212C202 184 214 156 224 128", 225, 122, 24], ["M186 210C192 178 200 142 204 104", 205, 97, 12]];
const fleur = planche(330, [
  path(lisse([[180, 206], [150, 176], [132, 120], [138, 66], [160, 46], [180, 56], [200, 46], [222, 66], [228, 120], [210, 176]]), "ink", { fill: "soft", w: 1.8 }), path("M180 196V66M168 180Q152 130 156 70M192 180Q208 130 204 70", "mute", { w: 1.2 }),
  ...[PETALE, mir(PETALE)].map((p) => path(lisse(p), "ink", { fill: "red", w: 2 })),
  path("M170 202Q124 150 106 72M156 190Q122 158 104 110M164 184Q142 130 126 78M190 202Q236 150 254 72M204 190Q238 158 256 110M196 184Q218 130 234 78", "white", { w: 1.2 }),
  ...ETAM.flatMap(([d, x, y, a]) => [...tube(d, 2.6, "white", "ink", 1.2), path(ovale(x, y, 6, 11, a), "ink", { fill: "sun", w: 1.8 }), path(pose("M0 -8L0 8", x, y, a), "clay", { w: 1.3 })]),
  // pistil coupé : ovaire et ovules, style, stigmate
  path("M176 172C176 140 177 120 176 96L184 96C183 120 184 140 184 172C200 182 200 208 188 218H172C160 208 160 182 176 172z", "ink", { fill: "leaf", w: 2 }), path(lisse([[180, 180], [189, 190], [189, 206], [180, 212], [171, 206], [171, 190]]), "ink", { fill: "white", w: 1.4 }), path(ovale(176, 192, 3, 4.6, 20) + ovale(184, 192, 3, 4.6, -20) + ovale(176, 203, 3, 4.6, 20) + ovale(184, 203, 3, 4.6, -20), "ink", { fill: "sun", w: 1 }),
  path("M168 94Q172 84 180 90Q188 84 192 94Q188 101 180 99Q172 101 168 94z", "ink", { fill: "leaf", w: 2 }),
  // sépales, réceptacle et pédoncule
  path("M168 226C140 224 116 210 100 184C130 188 156 198 174 216zM192 226C220 224 244 210 260 184C230 188 204 198 186 216z", "ink", { fill: "leaf", w: 2 }), path("M168 219Q140 212 116 194M192 219Q220 212 244 194", "white", { w: 1.2 }),
  path("M160 216Q180 210 200 216Q202 236 187 244C187 268 190 290 194 318H182C178 290 175 268 174 244Q158 236 160 216z", "ink", { fill: "leaf", w: 2 }),
], [
  [268, 10, 86, "pétale", "petal", 246, 88], [266, 196, 86, "sépale", "sepal", 232, 205], [6, 10, 84, "étamine", "stamen", 136, 122], [6, 176, 84, "pistil", "pistil", 180, 158, "d"], [218, 280, 94, "pédoncule", "flower stalk", 184, 284],
]);

const GRAINE: P[] = [[182, 200], [150, 210], [104, 210], [70, 184], [58, 142], [76, 96], [124, 68], [184, 58], [244, 70], [288, 102], [302, 148], [284, 192], [248, 212], [214, 210]];
const graine = planche(290, [
  path(lisse(GRAINE), "ink", { fill: "white", w: 13 }), path(lisse(GRAINE), "clay", { w: 9.6 }),
  path(lisse(GRAINE.map(([x, y]): P => [180 + (x - 180) * 0.92, 138 + (y - 138) * 0.88])), "ink", { fill: "line", w: 1.8 }),
  path("M96 110Q128 82 176 78M88 150Q92 128 104 116", "white", { w: 3 }), path(pointille(semis(92, 100, 120, 84, 40, (x, y) => Math.hypot((x - 145) / 60, (y - 142) / 44) < 1)), "mute", { w: 1.8 }),
  // cicatrice (hile)
  path("M168 205Q182 200 198 206", "ink", { w: 5 }),
  // embryon : gemmule, tigelle, radicule
  path("M252 122C240 112 222 98 196 102C204 120 222 132 246 134z", "ink", { fill: "leaf", w: 2 }), path("M250 126C234 128 212 134 200 152C220 158 240 148 254 134z", "ink", { fill: "leaf", w: 2 }), path("M247 127Q224 116 204 107M245 133Q224 138 208 149M232 120l-6 -8M220 114l-8 -4M232 137l-4 8", "white", { w: 1.2 }),
  path("M246 120C262 118 276 132 274 152C272 172 256 186 236 192C226 195 214 197 206 194C214 184 228 180 238 174C252 166 258 156 254 146C252 138 246 134 242 132z", "ink", { fill: "white", w: 2 }), path("M236 192C226 195 214 197 206 194C214 184 228 180 238 174Q243 182 236 192z", "ink", { fill: "sun", w: 1.8 }),
  path("M262 132Q267 142 264 154", "mute", { w: 1.4 }),
], [
  [10, 8, 86, "tégument", "seed coat", 86, 88], [116, 8, 88, "cotylédon", "cotyledon", 160, 112], [120, 254, 84, "radicule", "radicle", 224, 188], [256, 254, 90, "tigelle", "hypocotyl", 266, 160], [240, 8, 88, "gemmule", "plumule", 228, 121],
]);

const X0 = 132, X1 = 352, cell = (x: number, y: number, r: number, g: number): P[] => Array.from({ length: 9 }, (_, i): P => { const t = (i * 2 * Math.PI) / 9, q = r * (0.86 + 0.2 * Math.abs(Math.sin(g * 2.3 + i * 1.9))); return [Math.min(X1 - 1, Math.max(X0 + 1, x + q * 1.12 * Math.cos(t))), y + q * 0.92 * Math.sin(t)]; });
const LACUNEUX: readonly (readonly [number, number, number])[] = [[144, 152, 13], [232, 154, 14], [262, 152, 14], [294, 155, 15], [326, 152, 14], [347, 171, 8], [143, 180, 10], [248, 180, 13], [278, 180, 14], [310, 180, 14], [145, 208, 13], [170, 220, 11], [262, 208, 13], [294, 208, 14], [326, 208, 13], [347, 191, 8]];
const coupe = planche(300, [
  // épiderme supérieur et cuticule
  path(`M${X0} 26Q${X0 + 55} 21 ${X0 + 110} 26T${X1} 26V35H${X0}z`, "ink", { fill: "sun", w: 1.4 }),
  path([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = X0 + (i * 220) / 7, b = X0 + ((i + 1) * 220) / 7; return `M${a.toFixed(1)} 35H${b.toFixed(1)}V59H${a.toFixed(1)}z`; }).join(""), "ink", { fill: "soft", w: 1.8 }),
  // tissu palissadique
  path(Array.from({ length: 13 }, (_, i) => { const a = X0 + (i * 220) / 13; return `M${(a + 1).toFixed(1)} 66Q${(a + 1).toFixed(1)} 60 ${(a + 8.5).toFixed(1)} 60Q${(a + 16).toFixed(1)} 60 ${(a + 16).toFixed(1)} 66V126Q${(a + 16).toFixed(1)} 133 ${(a + 8.5).toFixed(1)} 133Q${(a + 1).toFixed(1)} 133 ${(a + 1).toFixed(1)} 126z`; }).join(""), "ink", { fill: "white", w: 1.8 }),
  path(pointille(Array.from({ length: 13 }, (_, i) => [0, 1, 2, 3, 4].map((k): P => [X0 + (i * 220) / 13 + (k % 2 ? 11.6 : 5.6), 69 + k * 13.6])).flat()), "leaf", { w: 6.4 }),
  // tissu lacuneux et ses vides
  ...[0, 1].map((m) => path(LACUNEUX.map(([x, y, r], i) => (i % 2 === m ? lisse(cell(x, y, r, i)) : "")).join(""), "ink", { fill: "white", w: 1.8 })), path(pointille(LACUNEUX.flatMap(([x, y, r], i) => [0, 1, 2].map((k): P => [Math.min(X1 - 6, Math.max(X0 + 6, x + r * 0.55 * Math.cos(i + k * 2.1))), y + r * 0.48 * Math.sin(i + k * 2.1)]))), "leaf", { w: 5.6 }),
  // nervure : vaisseaux du bois en haut, liber en bas
  path(ovale(190, 178, 33, 32), "ink", { fill: "white", w: 2 }), path([[176, 166, 7], [191, 162, 8], [206, 168, 6.5], [183, 177, 5.5], [197, 177, 5.5]].map(([x, y, r]) => ovale(x!, y!, r!, r!)).join(""), "ink", { fill: "red", w: 2.4 }), path([[176, 189, 4], [185, 190, 4.4], [195, 190, 4.4], [204, 188, 4], [181, 199, 3.8], [190, 201, 4.2], [199, 198, 3.8]].map(([x, y, r]) => ovale(x!, y!, r!, r!)).join(""), "ink", { fill: "blue", w: 1.4 }),
  // épiderme inférieur percé d'un stomate
  path([[X0, 36], [X0 + 36, 34], [X0 + 116, 34], [X0 + 150, 36], [X0 + 186, 34]].map(([a, b]) => `M${a} 236h${b}v22h${-b!}z`).join(""), "ink", { fill: "soft", w: 1.8 }), path(`M${X0} 258H202V262H${X0}zM248 258H${X1}V262H248z`, "ink", { fill: "sun", w: 1.2 }),
  path("M202 236Q216 232 221 240Q223 247 219 256Q210 262 202 258zM248 236Q234 232 229 240Q227 247 231 256Q240 262 248 258z", "ink", { fill: "leaf", w: 1.8 }), path(pointille([[209, 243], [212, 251], [241, 243], [238, 251]]), "white", { w: 3 }),
], [
  [6, 6, 88, "cuticule", "cuticle", 146, 29], [6, 44, 118, "épiderme supérieur", "upper epidermis", 148, 47], [6, 92, 118, "tissu palissadique", "palisade tissue", 149, 96], [6, 170, 88, "nervure", "vein", 176, 178], [6, 262, 88, "stomate", "stoma", 212, 247],
]);

const abdo = (t: number) => { const x = 140 + t * 150, m = 131 + t * 14, e = 19 * Math.sqrt(1 - 0.75 * t * t) * (1 - 0.35 * t); return [x, m - e, m + e] as const; };
const insecte = planche(270, [
  // ailes postérieures, à demi ouvertes derrière
  path("M138 108C170 60 240 36 306 52C312 70 280 96 150 118z", "ink", { fill: "soft", w: 1.6 }), path("M142 110Q200 62 300 52M144 112Q210 76 306 62M146 114Q220 90 296 74M148 116Q210 102 276 86M178 82l6 12M206 68l8 18M236 58l10 22M266 52l10 24", "mute", { w: 1.1 }),
  // pattes du fond
  path("M108 146L96 168L104 204L92 208M134 148L150 172L140 204L128 208", "ink", { w: 3 }),
  // abdomen segmenté
  path(lisse([...[0, 0.2, 0.4, 0.6, 0.8, 1].map((t): P => [abdo(t)[0], abdo(t)[1]]), [298, 145], ...[1, 0.8, 0.6, 0.4, 0.2, 0].map((t): P => [abdo(t)[0], abdo(t)[2]])]), "ink", { fill: "sun", w: 2 }),
  path([0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.9].map((t) => { const [x, a, b] = abdo(t); return `M${x.toFixed(1)} ${(a + 1).toFixed(1)}Q${(x + 6).toFixed(1)} ${((a + b) / 2).toFixed(1)} ${x.toFixed(1)} ${(b - 1).toFixed(1)}`; }).join(""), "clay", { w: 1.8 }), path("M292 140l12 -5M293 149l10 5", "ink", { w: 2 }),
  // aile antérieure
  path("M130 108C160 92 240 86 312 104C314 114 304 118 290 118C240 120 180 124 138 122z", "ink", { fill: "leaf", w: 2 }), path("M138 112Q220 98 306 108M142 117Q220 110 298 114M180 101l6 9M204 98l6 10M228 97l6 11M252 98l6 11M276 101l5 10", "white", { w: 1.1 }),
  // thorax et tête
  path("M96 104Q120 92 142 104Q152 122 146 146Q124 158 100 148Q92 126 96 104z", "ink", { fill: "leaf", w: 2 }), path("M98 116Q122 108 146 116M122 100Q128 124 122 152", "ink", { w: 1.3 }),
  path("M100 102C84 94 66 102 64 120C62 138 70 152 80 156C92 156 102 150 104 140Q98 122 100 102z", "ink", { fill: "sun", w: 2 }), path(ovale(80, 114, 7, 9.5, 12), "ink", { fill: "ink", w: 1 }), path("M82 109l2 3", "white", { w: 2 }), path("M68 142Q78 140 88 146M76 155l-4 7M84 156l1 7M78 128Q82 136 80 143", "ink", { w: 1.6 }),
  path("M73 103C66 84 54 66 34 56M79 101C78 82 70 62 56 46", "ink", { w: 2.4 }), path("M70 93l-4 2M65 84l-4 2M59 76l-3 3M51 68l-2 3M77 90l-4 1M75 80l-4 1M72 70l-4 2M67 61l-4 2", "ink", { w: 1 }),
  // pattes du devant, et la grande patte sauteuse
  ...tube("M112 150L88 176L78 206L64 210M136 150L128 180L112 206L98 210", 2, "clay"),
  ...tube("M224 92L244 162L262 206L280 210", 2.4, "clay"), path("M148 146C150 132 176 108 222 86Q232 86 230 96C200 126 172 148 156 152Q148 152 148 146z", "ink", { fill: "clay", w: 2 }), path("M160 143Q188 122 220 96M166 132l10 4M180 121l10 5M195 110l9 6", "white", { w: 1.2 }), path("M234 126l6 -4M239 142l6 -4M245 158l6 -4M251 174l6 -4", "ink", { w: 1.6 }),
], [
  [6, 232, 84, "tête", "head", 73, 134, 46], [108, 6, 84, "thorax", "thorax", 114, 130, 118], [262, 232, 84, "abdomen", "abdomen", 278, 146], [6, 6, 84, "antenne", "antenna", 53, 69], [264, 6, 84, "aile", "wing", 292, 60], [134, 232, 84, "patte", "leg", 122, 190],
]);

const PENTA: P[] = [[0, -14], [13, -4], [8, 11], [-8, 11], [-13, -4]], RANGS = [74, 128, 182, 236] as const;
const adn = planche(320, [
  // les deux brins de sucres et de phosphates
  path("M96 78L72 101L96 132L72 155L96 186L72 209L96 240L84 252M264 70L276 58M264 78L288 101L264 124M264 132L288 155L264 178M264 186L288 209L264 232M264 240L288 263M96 70L72 47", "ink", { w: 2.4 }),
  path(RANGS.map((y) => `M108 ${y - 4}L126 ${y}M252 ${y + 4}L234 ${y}`).join(""), "ink", { w: 2.4 }),
  path([47, 101, 155, 209].map((y) => ovale(72, y, 10, 10) + ovale(288, y + 54, 10, 10)).join(""), "ink", { fill: "sun", w: 2 }),
  path(RANGS.map((y) => brise(PENTA.map(([a, b]): P => [97 + a, y + b])) + brise(PENTA.map(([a, b]): P => [263 + a, y - b]))).join(""), "ink", { fill: "white", w: 2 }),
  ...([["A", "T", "leaf", "red"], ["C", "G", "blue", "sun"], ["G", "C", "sun", "blue"], ["T", "A", "red", "leaf"]] as const).flatMap(([a, b, u, v], i): Shape[] => {
    const y = RANGS[i]!, long = a === "A" || a === "G", g = long ? 181 : 160, x = g + 15, p = (9 / 13) * (long ? -1 : 1);
    return [
      path(long ? `M126 ${y - 13}H${g - 9}L${g} ${y}L${g - 9} ${y + 13}H126z` : `M126 ${y - 13}H${g}L${g - 9} ${y}L${g} ${y + 13}H126z`, "ink", { fill: u, w: 1.8 }),
      path(long ? `M234 ${y - 13}H${x - 9}L${x} ${y}L${x - 9} ${y + 13}H234z` : `M234 ${y - 13}H${x}L${x - 9} ${y}L${x} ${y + 13}H234z`, "ink", { fill: v, w: 1.8 }),
      // deux liaisons entre A et T, trois entre G et C
      path(pointille((a === "A" || a === "T" ? [-6, 6] : [-8.5, 0, 8.5]).flatMap((e) => [4, 7.5, 11].map((q): P => [g + (long ? 0 : -9) + p * Math.abs(e) + q, y + e]))), "ink", { w: 2.2 }),
    ];
  }),
], [
  [6, 6, 98, "désoxyribose", "deoxyribose", 97, 72], [262, 6, 92, "phosphate", "phosphate", 288, 101, 318], [6, 286, 116, "bases azotées", "nitrogenous bases", 138, 240], [234, 286, 116, "liaison hydrogène", "hydrogen bond", 162.7, 242, 244],
]);

export const VIVANT: Readonly<Record<string, Planche>> = { "cellule-animale": animale, "cellule-vegetale": vegetale, bacterie, virus, plante, fleur, "graine-haricot": graine, "feuille-coupe": coupe, insecte, adn };
