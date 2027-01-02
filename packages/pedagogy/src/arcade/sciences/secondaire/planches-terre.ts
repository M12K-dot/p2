/** Planches de sciences de la Terre et de géographie : sol, eau, globe, volcan, séisme, plaques, relief. */
import { type Shape, arrow, disc, path } from "../kit";
import type { Planche } from "./planches";
import { type P, arc, brise, lisse, ovale, planche, pointille, pose, semis, tube } from "./planches-outils";

/** Un nuage posé sur une base plate, large de 80 environ. */
const NUAGE = "M-36 12C-48 12 -50 -4 -37 -6C-38 -20 -20 -26 -12 -17C-6 -30 18 -30 21 -14C34 -20 46 -8 39 1C46 8 40 12 34 12z";
const herbe = (xs: readonly (readonly [number, number])[], k = 1) => xs.map(([x, y]) => `M${x} ${y}q${-3 * k} ${-6 * k} ${-6 * k} ${-8 * k}M${x} ${y}q0 ${-7 * k} ${-0.5 * k} ${-11 * k}M${x} ${y}q${3 * k} ${-5 * k} ${6 * k} ${-9 * k}`).join("");
const arbre = (x: number, y: number, k = 1): Shape[] => [path(pose("M-3 0L-2 -20L2 -20L3 0z", x, y, 0, k), "ink", { fill: "clay", w: 1.4 }), path(pose(lisse([[-15, -22], [-17, -32], [-8, -42], [2, -46], [13, -39], [17, -28], [12, -20], [0, -18]]), x, y, 0, k), "ink", { fill: "leaf", w: 1.6 })];

const feuilleMorte = (x: number, y: number, a: number, k = 1) => pose("M-9 0C-4 -6 4 -5 9 0C4 5 -4 5 -9 0z", x, y, a, k);
const sol = planche(320, [
  // roche mère, sous-sol, humus
  path("M112 222H352V312H112z", "ink", { fill: "line", w: 1.8 }), path("M112 262L146 256L160 284L148 312M146 256L176 232M160 284L214 276L226 312M214 276L204 246L230 232M204 246L176 240M214 276L262 262L282 290L276 312M262 262L268 231M282 290L326 282L352 296M326 282L318 250L352 246M318 250L296 231", "ink", { w: 1.6 }), path(pointille(semis(116, 244, 232, 64, 50)), "mute", { w: 2 }),
  path("M112 140H352V236Q316 238 280 230T196 234T112 236z", "ink", { fill: "clay", w: 1.8 }), path([[136, 218, 14, 8, 10], [176, 212, 11, 8, -20], [222, 218, 13, 7, 6], [262, 208, 10, 8, 30], [300, 218, 14, 8, -8], [334, 212, 9, 7, 12], [154, 184, 7, 5, 0], [244, 180, 6, 4, 20], [316, 184, 8, 5, -14]].map(([x, y, a, b, t]) => ovale(x!, y!, a!, b!, t)).join(""), "ink", { fill: "line", w: 1.6 }), path(pointille(semis(116, 158, 232, 70, 44)), "sun", { w: 2.4 }),
  path("M112 96H352V150Q292 142 230 148T112 146z", "ink", { fill: "mute", w: 1.8 }), path(pointille(semis(116, 110, 232, 34, 60)), "ink", { w: 3 }),
  // racines, ver de terre, galerie
  path("M196 102C192 124 178 136 166 152M200 102C202 130 208 154 206 184M206 102C214 118 232 130 240 150M184 126L168 126M206 146L220 160M298 102Q296 116 290 124M300 102Q304 114 312 122M136 102Q134 114 128 120", "ink", { w: 4 }), path("M196 102C192 124 178 136 166 152M200 102C202 130 208 154 206 184M206 102C214 118 232 130 240 150M184 126L168 126M206 146L220 160M298 102Q296 116 290 124M300 102Q304 114 312 122M136 102Q134 114 128 120", "sun", { w: 1.6 }),
  ...tube("M258 130Q266 118 274 128T290 134", 4.4, "red", "ink", 1.2),
  // litière : feuilles mortes et brindilles
  path("M112 94Q170 88 230 93T352 91V103Q292 100 230 104T112 104z", "ink", { fill: "sun", w: 1.4 }), path([[122, 96, 12], [142, 93, -14], [162, 97, 20], [181, 92, -8], [222, 94, 14], [242, 97, -16], [262, 93, 10], [282, 97, -12], [318, 92, 8], [340, 96, -14]].map(([x, y, a]) => feuilleMorte(x!, y!, a!)).join(""), "ink", { fill: "clay", w: 1.4 }), path([[132, 99, 160], [172, 100, 24], [232, 90, 30], [272, 101, -20], [328, 100, 16]].map(([x, y, a]) => feuilleMorte(x!, y!, a!, 0.8)).join(""), "ink", { fill: "leaf", w: 1.2 }), path("M150 101l18 -8M250 91l20 6M206 99l14 -6", "ink", { w: 1.8 }),
  // végétation
  ...arbre(200, 95, 1.6), path(herbe([[128, 92], [150, 89], [258, 90], [284, 92], [300, 90], [336, 90]], 1.2), "leaf", { w: 2 }),
], [
  [6, 58, 92, "litière", "leaf litter", 122, 97], [6, 110, 92, "humus", "humus", 124, 128], [6, 176, 92, "sous-sol", "subsoil", 124, 196], [6, 262, 92, "roche mère", "parent rock", 126, 284],
]);

const eau = planche(310, [
  disc(334, 66, 13, "sun", "sun"), path("M334 46v-5M334 86v5M314 66h-5M348 52l3 -3M320 52l-3 -3M320 80l-3 3M348 80l3 3", "sun", { w: 2.6 }),
  // montagnes, puis coupe du terrain
  path("M2 190L2 150L34 112L52 128L78 92L112 134L128 124L172 172L236 208L236 240H2z", "ink", { fill: "leaf", w: 2 }), path("M34 112L44 122L36 128L28 124L22 126zM78 92L92 109L84 116L76 110L66 116L64 110z", "ink", { fill: "white", w: 1.6 }), path("M52 128L62 148M112 134L104 122M112 134L124 156M20 140L28 156", "ink", { w: 1.4 }),
  path("M2 182C50 178 90 186 134 194C176 202 208 208 234 214V268H2z", "ink", { fill: "line", w: 2 }), path("M2 262V236C60 230 120 236 180 240C206 242 224 236 234 232V268H2z", "ink", { fill: "blue", w: 1.4 }), path(pointille(semis(6, 190, 224, 74, 70, (x, y) => y > 192 + x * 0.12)), "mute", { w: 2 }), path("M2 268H234", "ink", { w: 2 }),
  // mer
  path("M234 213H358V268H234z", "blue", { fill: "blue" }), path("M234 212Q242 208 250 212T266 212T282 212T298 212T314 212T330 212T346 212T358 211", "ink", { w: 1.8 }), path("M252 228q6 -4 12 0t12 0M300 236q6 -4 12 0t12 0M262 250q6 -4 12 0t12 0M322 252q6 -4 12 0t12 0", "white", { w: 1.8 }), path("M234 212V268H358", "ink", { w: 2 }),
  // rivière
  path("M84 134C92 146 80 154 92 164C108 176 138 176 156 188C180 202 210 200 238 211L236 220C204 214 172 216 146 200C126 188 96 190 80 170C70 156 82 148 84 134z", "ink", { fill: "blue", w: 1.6 }), path("M92 168Q116 182 148 194M176 204L214 210", "white", { w: 1.6 }),
  ...arbre(38, 186, 0.6), ...arbre(60, 188, 0.5), ...arbre(176, 198, 0.5),
  // vapeur qui monte, nuages, vent, pluie
  ...[258, 286, 314].flatMap((x, i) => [path(`M${x} 202C${x - 8} 190 ${x + 8} 180 ${x} 168C${x - 8} 156 ${x + 8} 146 ${x} ${132 - i * 4}`, "clay", { w: 2.4 }), path(`M${x - 5} ${140 - i * 4}L${x} ${130 - i * 4}L${x + 5} ${140 - i * 4}`, "clay", { w: 2.4 })]),
  path(pose(NUAGE, 214, 78, 0, 0.95), "ink", { fill: "white", w: 2.2 }), path("M192 82q6 -8 14 -2M212 72q8 -8 16 0", "mute", { w: 1.4 }), ...[path("M286 112C276 100 268 92 256 88", "clay", { w: 2.4 }), path("M266 98L255 87.5L270 87", "clay", { w: 2.4 })],
  arrow(168, 80, 128, 80, "ink", 2), path(pose(NUAGE, 74, 66, 0, 1.05), "ink", { fill: "mute", w: 2.2 }), path("M46 84l-4 12M58 86l-4 12M70 84l-4 12M94 84l-4 12M106 86l-4 12M50 102l-4 10M100 104l-4 10M112 102l-4 12", "blue", { w: 3 }), path("M46 84l-4 12M58 86l-4 12M70 84l-4 12M94 84l-4 12M106 86l-4 12M50 102l-4 10M100 104l-4 10M112 102l-4 12", "ink", { w: 1 }),
  // infiltration
  ...[30, 66, 104].map((x) => arrow(x, 198 + x * 0.06, x, 230 + x * 0.02, "ink", 2.4)),
], [
  [262, 8, 92, "évaporation", "evaporation", 286, 170, 300], [166, 8, 90, "condensation", "condensation", 224, 76], [6, 8, 96, "précipitations", "precipitation", 48, 90, 22], [150, 276, 100, "ruissellement", "surface runoff", 160, 197], [20, 276, 84, "infiltration", "infiltration", 104, 216, 66],
]);

// ───────── globe ─────────
const G = { x: 126, y: 146, r: 116 }, MASQUE = -1;
/** Projection du globe vu de l'espace, centrée sur 42° est et 4° nord. */
const vu = ([lon, lat]: P): P => { const a = ((lon - 42) * Math.PI) / 180, b = (lat * Math.PI) / 180, o = (4 * Math.PI) / 180; return [G.x + G.r * Math.cos(b) * Math.sin(a), G.y + MASQUE * G.r * (Math.cos(o) * Math.sin(b) - Math.sin(o) * Math.cos(b) * Math.cos(a))]; };
const AFR: P[] = [[-6, 35.8], [3, 36.8], [10.5, 37.2], [11, 33.5], [15.5, 32], [20, 31], [23, 32.6], [29, 31], [32.5, 31], [35.5, 25], [38.5, 18], [43, 12], [51, 11.8], [47, 4], [41, -2], [39, -8], [40.5, -15], [35, -20], [35, -24], [32, -28.5], [27, -34], [19, -34.5], [15, -27], [12, -17], [13.5, -9], [9, -1], [9.5, 4], [5, 5], [0, 5.5], [-8, 4.5], [-13, 9], [-17, 14.7], [-16, 21], [-12, 28], [-9.5, 31]];
const EUR: P[] = [[-9, 37.5], [-9, 43], [-1.5, 43.5], [-4, 48.5], [4, 52], [9, 55], [18, 55], [24, 59], [22, 64], [28, 70], [45, 68], [42, 47], [36, 46], [31, 46], [28, 41], [26, 38], [23, 37], [20, 41], [14, 45], [17, 40], [12, 43], [6, 43], [0, 39]];
const ARA: P[] = [[35, 28.5], [43, 13.5], [52, 16.5], [59, 22.5], [54, 24.5], [48, 30], [57, 27], [66, 25], [73, 19], [77.5, 8.5], [80, 15], [88, 22], [90, 40], [70, 50], [50, 46], [48, 38], [42, 41], [28, 41], [28, 37], [36, 36]];
const MAD: P[] = [[49, -12.5], [50, -16], [47, -25], [44, -24], [44.5, -17]];
const secteur = (r: number) => `M${G.x} ${G.y}${arc(G.x, G.y, r, r, -90, 0, true)}z`;
const globe = planche(292, [
  path(ovale(G.x, G.y, G.r, G.r), "ink", { fill: "blue", w: 2.4 }),
  path([AFR, EUR, ARA, MAD].map((p) => lisse(p.map(vu))).join(""), "ink", { fill: "leaf", w: 1.4 }),
  path([-30, 0, 30].map((lat) => lisse([-46, -30, -10, 10, 30, 50, 70, 90, 110, 130].map((lon) => vu([lon, lat])), false)).join("") + [0, 42, 84].map((lon) => lisse([-88, -60, -40, -20, 0, 20, 40, 60, 88].map((lat) => vu([lon, lat])), false)).join(""), "white", { w: 0.8 }),
  // quartier retiré : couches concentriques, épaisseurs à l'échelle sauf la croûte
  path(secteur(G.r + 3), "white", { fill: "white", w: 6 }), path(secteur(G.r), "ink", { fill: "leaf", w: 2.2 }), path(secteur(G.r - 5), "ink", { fill: "clay", w: 1.6 }), path(secteur(G.r * 0.896), "ink", { fill: "red", w: 1.6 }), path(secteur(G.r * 0.546), "ink", { fill: "sun", w: 1.6 }), path(secteur(G.r * 0.24), "ink", { fill: "white", w: 1.6 }), path(`M${G.x} ${G.y - G.r}V${G.y}H${G.x + G.r}`, "ink", { w: 2.4 }),
  // mouvements lents du manteau, noyau liquide
  path("M150 66C166 70 178 78 188 90M200 112C206 122 209 130 210 138", "white", { w: 1.8, dash: true }), path(pointille(([[136, 98], [146, 106], [158, 104], [164, 118], [150, 120], [172, 130], [160, 136], [178, 140], [138, 110]] as P[])), "clay", { w: 2.8 }),
  // reflet
  path(arc(G.x, G.y, G.r - 9, G.r - 9, 150, 205), "white", { w: 3 }),
], [
  [180, 8, 84, "croûte", "crust", 172.9, 41], [244, 50, 112, "manteau supérieur", "upper mantle", 206, 76], [250, 100, 106, "manteau inférieur", "lower mantle", 206, 106], [256, 158, 98, "noyau externe", "outer core", 170, 128, "g"], [256, 206, 92, "noyau interne", "inner core", 137, 135, "g"],
]);

// ───────── volcan et séisme ─────────
const volcan = planche(340, [
  // panache de cendres
  path("M168 112C164 96 150 92 146 80C126 82 116 62 130 52C124 34 148 24 160 32C170 14 198 14 206 30C226 22 244 38 236 54C250 66 238 84 220 80C214 92 196 96 192 112z", "ink", { fill: "mute", w: 2.2 }), path("M146 62Q156 52 166 60M176 44Q190 34 200 46M196 68Q208 60 218 66M170 82Q180 74 190 82", "ink", { w: 1.8 }), path(pointille([[128, 100], [140, 106], [118, 112], [232, 100], [222, 108], [244, 110], [110, 92], [252, 92], [212, 98], [150, 100]]), "mute", { w: 3.4 }),
  path("M148 118l-8 -8M212 116l9 -10M136 128l-10 -2M226 126l10 -4", "red", { w: 3 }),
  // croûte terrestre
  path("M40 240H352V304H40z", "ink", { fill: "line", w: 2 }), path("M40 260H122M238 260H352M40 282H106M254 282H352", "mute", { w: 1.6 }), path(pointille(semis(46, 246, 300, 54, 50, (x, y) => Math.hypot((x - 180) / 76, (y - 280) / 26) > 1)), "mute", { w: 2 }),
  // cône : couches de lave et de cendres empilées
  path("M40 240C86 224 128 178 152 118L166 124H194L208 118C232 178 274 224 320 240z", "ink", { fill: "clay", w: 2.4 }),
  path("M62 240C102 222 138 182 158 122L166 124L172 240zM298 240C258 222 222 182 202 122L194 124L188 240z", "ink", { fill: "sun", w: 1.4 }), path("M88 240C120 220 146 186 162 123L168 124L172 240zM272 240C240 220 214 186 198 123L192 124L188 240z", "ink", { fill: "clay", w: 1.4 }), path("M114 240C138 216 154 186 165 124L172 240zM246 240C222 216 206 186 195 124L188 240z", "ink", { fill: "sun", w: 1.4 }), path("M140 240C152 214 162 184 168 126L176 240zM220 240C208 214 198 184 192 126L184 240z", "ink", { fill: "clay", w: 1.4 }),
  // chambre magmatique, cheminée, fissure latérale
  path("M172 260C174 214 172 170 166 126Q180 134 194 126C188 170 186 214 188 260C222 260 246 266 246 279C246 293 214 298 180 298C146 298 114 293 114 279C114 266 138 260 172 260z", "ink", { fill: "red", w: 2.2 }), path("M134 280Q156 270 178 280T222 278M156 289Q176 284 196 289M180 256V150", "sun", { w: 2.2 }), ...tube("M176 246C156 232 138 214 118 208", 3.4, "red", "ink", 1.3),
  // cratère et coulée
  path("M152 118Q180 104 208 118Q180 134 152 118z", "ink", { fill: "red", w: 2 }), path("M196 122C204 116 210 118 212 126C222 158 244 190 268 212C286 226 306 230 316 240H284C262 232 236 206 220 176C210 158 204 140 196 122z", "ink", { fill: "red", w: 2 }), path("M210 136C222 168 246 200 280 224M218 144C226 162 236 178 248 192", "sun", { w: 2 }),
  ...arbre(48, 240, 0.5), ...arbre(338, 240, 0.55), path(herbe([[72, 239], [328, 240]], 0.7), "leaf", { w: 1.6 }),
], [
  [120, 309, 122, "chambre magmatique", "magma chamber", 206, 284], [4, 158, 84, "cheminée", "vent", 179, 196], [272, 60, 84, "cratère", "crater", 188, 116], [256, 146, 100, "coulée de lave", "lava flow", 234, 187, 280], [4, 14, 116, "nuage de cendres", "ash cloud", 138, 52],
]);

const FX = (y: number) => 232 - ((y - 118) * 100) / 162, face = (d: 1 | -1, y: number, e: number) => (d === 1 ? `M20 ${y}Q90 ${y - 6} ${FX(y).toFixed(1)} ${y}L${FX(y + e).toFixed(1)} ${y + e}Q90 ${y + e - 6} 20 ${y + e}z` : `M340 ${y}Q290 ${y + 5} ${FX(y).toFixed(1)} ${y}L${FX(y + e).toFixed(1)} ${y + e}Q290 ${y + e + 5} 340 ${y + e}z`);
const maison = (x: number, y: number, a = 0): Shape[] => [path(pose("M-11 0L-11 -13L11 -13L11 0zM-15 -13L0 -25L15 -13z", x, y, a), "ink", { fill: "sun", w: 1.6 }), path(pose("M-4 0L-4 -8L3 -8L3 0z", x, y, a), "ink", { fill: "clay", w: 1.2 })];
const seisme = planche(320, [
  // surface, en perspective : le compartiment de droite s'est affaissé
  path("M20 118L52 84H262L232 118z", "ink", { fill: "leaf", w: 2 }), path("M224.5 130L256 96H352L340 130Q290 135 224.5 130z", "ink", { fill: "leaf", w: 2 }), path("M232 118L262 84V95L224.5 130z", "ink", { fill: "clay", w: 1.8 }),
  // couches du sous-sol, décalées de part et d'autre de la faille
  ...([[118, 26, "clay"], [144, 40, "sun"], [184, 46, "line"], [230, 50, "mute"]] as const).map(([y, e, f]) => path(face(1, y, e), "ink", { fill: f, w: 1.8 })), ...([[130, 26, "clay"], [156, 40, "sun"], [196, 46, "line"], [242, 38, "mute"]] as const).map(([y, e, f]) => path(face(-1, y, e), "ink", { fill: f, w: 1.8 })),
  path(pointille([...semis(26, 124, 160, 16, 20), ...semis(26, 190, 140, 34, 26), ...semis(196, 204, 140, 32, 22)]), "ink", { w: 1.6 }),
  // plan de faille et sens du mouvement
  path(`M232 118L${FX(280).toFixed(1)} 280`, "ink", { w: 4 }), arrow(202, 146, 211, 131, "ink", 2.2), arrow(230, 142, 219, 160, "ink", 2.2),
  // ondes : cercles autour du foyer
  path([20, 36, 52, 68].map((r) => arc(FX(206), 206, r, r, r > 60 ? 195 : 0, r > 60 ? 345 : 360)).join(""), "red", { w: 2.2 }), path([86, 102].map((r) => arc(FX(206), 206, r, r, r === 86 ? 205 : 238, r === 86 ? 332 : 302)).join(""), "red", { w: 1.8, dash: true }),
  path(`M${FX(206).toFixed(1)} 206V104`, "ink", { w: 1.6, dash: true }),
  path(brise(Array.from({ length: 16 }, (_, i): P => { const r = i % 2 ? 6 : 13, a = (i * Math.PI) / 8; return [FX(206) + r * Math.cos(a), 206 + r * Math.sin(a)]; })), "ink", { fill: "red", w: 1.8 }),
  path(ovale(FX(206), 102, 26, 8) + ovale(FX(206), 102, 15, 4.6), "red", { w: 2 }), path(ovale(FX(206), 102, 5, 3), "ink", { fill: "red", w: 1.4 }),
  ...maison(84, 104, -7), ...maison(118, 98, 9), path("M112 90l5 -6l-2 -5M80 98l-4 -5", "ink", { w: 1.4 }), ...arbre(300, 112, 0.8), ...arbre(326, 114, 0.6),
], [
  [6, 286, 84, "foyer", "focus", 174, 209, "d"], [136, 8, 84, "épicentre", "epicentre", 177.7, 102], [250, 34, 84, "faille", "fault", 244, 107], [246, 286, 108, "ondes sismiques", "seismic waves", 212, 245],
]);

// ───────── subduction et relief ─────────
const subduction = planche(292, [
  // asthénosphère
  path("M4 100H356V244H4z", "none", { fill: "soft" }), path(pointille(semis(8, 150, 342, 90, 60, (x, y) => y > 165 && !(x > 150 && y < 170))), "mute", { w: 2 }), path("M40 222Q80 236 120 224M52 206Q84 216 112 208", "mute", { w: 1.8 }), path("M112 218l9 6l-9 6", "mute", { w: 1.8 }),
  // mer
  path("M4 84H176L152 100L133 113L110 106H4z", "blue", { fill: "blue" }), path("M4 84Q12 80 20 84T36 84T52 84T68 84T84 84T100 84T116 84T132 84T148 84T170 84", "ink", { w: 1.8 }),
  // plaque continentale, son manteau
  path("M133 113L152 98C160 88 172 78 186 76L214 74L234 50L244 54L254 50L276 74C300 72 330 74 356 70V150H196C172 142 150 130 133 113z", "ink", { fill: "sun", w: 2.2 }), path("M196 150C172 142 150 130 133 113Q136 111 140 108C164 122 190 128 220 126H356V150z", "ink", { fill: "clay", w: 1.8 }), path(pointille(semis(180, 82, 172, 40, 34, (x) => x < 236 || x > 254)), "clay", { w: 2 }),
  // plaque océanique qui plonge
  path("M4 104H104C126 104 146 124 170 150C196 178 216 206 232 244H190C176 218 160 196 142 176C126 158 112 148 92 146H4z", "ink", { fill: "mute", w: 2.2 }), path("M4 104H104C126 104 146 124 170 150C196 178 216 206 232 244H222C206 208 188 184 164 158C140 130 124 114 102 114H4z", "ink", { fill: "ink", w: 1.4 }),
  // sens du mouvement
  path("M24 131H74M64 124L75 131L64 138M160 176C172 190 180 202 188 216M190 204L189 218L176 212", "white", { w: 3 }), path("M346 100H306M316 93L305 100L316 107", "ink", { w: 2.6 }),
  // séismes le long du plan, fusion, magma et volcan
  path([[146, 122], [172, 146], [196, 172]].map(([x, y]) => `M${x! - 4} ${y}h8M${x} ${y! - 4}v8M${x! - 3} ${y! - 3}l6 6M${x! + 3} ${y! - 3}l-6 6`).join(""), "red", { w: 1.8 }),
  path("M222 204C216 196 224 188 230 192C228 180 240 176 246 184C256 180 262 192 254 198C260 206 246 212 240 206C234 212 224 210 222 204z", "ink", { fill: "red", w: 1.8 }), path(ovale(244, 166, 6, 9) + ovale(240, 148, 4, 6), "ink", { fill: "red", w: 1.6 }), path("M230 116C228 104 238 100 241 92L242 54H247L248 92C250 100 262 104 258 116C256 130 232 130 230 116z", "ink", { fill: "red", w: 1.8 }), path("M234 50Q244 44 254 50Q244 57 234 50z", "ink", { fill: "red", w: 1.6 }), path("M250 54C256 62 262 70 272 74", "red", { w: 4 }),
  path(pose(NUAGE, 246, 40, 0, 0.32), "ink", { fill: "mute", w: 1.6 }),
  ...arbre(312, 74, 0.45), ...arbre(328, 74, 0.55), ...arbre(344, 72, 0.45),
], [
  [128, 6, 106, "fosse océanique", "ocean trench", 133, 109], [6, 6, 114, "plaque océanique", "oceanic plate", 46, 122], [232, 258, 122, "plaque continentale", "continental plate", 300, 112], [268, 6, 84, "volcan", "volcano", 262, 66], [104, 258, 84, "magma", "magma", 236, 199, "d"],
]);

const relief = planche(268, [
  path("M356 158H320L292 170L304 230H356z", "none", { fill: "blue" }), path("M166 146Q178 132 194 138T226 144V174H166z", "ink", { fill: "line", w: 1.6 }),
  // montagne au fond, sommets enneigés
  path("M4 170L30 104L44 118L72 58L96 100L108 88L136 150V170z", "ink", { fill: "mute", w: 2.2 }), path("M72 58L84 79L77 86L71 78L62 86L60 83zM30 104L37 111L31 118L25 116z", "ink", { fill: "white", w: 1.8 }), path("M72 90L66 122L76 146M96 100L92 126L102 146M44 118L46 140", "ink", { w: 1.6 }), path("M84 80L96 100L108 88L136 150V166H92L98 140L88 112z", "none", { fill: "line" }), path("M72 58L96 100L108 88L136 150", "ink", { w: 2.2 }),
  // plateau coupé par une vallée, puis plaine et littoral
  path("M4 164C40 156 90 160 124 150L130 112H170L178 126L184 168H204L212 126L218 112H238L250 146C262 164 290 166 306 170C314 174 320 180 330 190L344 230H4z", "ink", { fill: "leaf", w: 2.4 }),
  path("M124 150L130 112H170L178 126L184 168L180 230H4V200C50 196 96 190 118 178z", "none", { fill: "leaf" }), path("M126 146L136 138L142 150L152 140L160 154L170 144L180 158M210 140L216 146L222 138L234 150L242 146", "ink", { w: 1.6 }),
  path("M130 112H170L178 126L160 132H126zM218 112H238L244 128L222 131L212 126z", "ink", { fill: "sun", w: 1.8 }),
  // rivière au fond de la vallée, qui rejoint la mer
  path("M193 143C200 150 198 172 226 184C258 194 290 190 326 200L330 210C290 204 250 208 218 198C190 188 184 166 193 143z", "ink", { fill: "blue", w: 1.8 }), path("M197 170Q206 186 236 194", "white", { w: 1.8 }),
  // plage et vagues
  path("M306 170C314 174 320 180 330 190L344 230H326C320 208 312 188 298 170z", "ink", { fill: "sun", w: 1.8 }), path("M334 172q6 -4 12 0t10 0M340 188q6 -4 12 0M346 206q5 -4 10 0", "white", { w: 1.8 }), path("M320 158H356", "ink", { w: 1.8 }), path("M334 158l14 0l-3 5h-8zM341 158V146L349 155z", "ink", { fill: "white", w: 1.4 }),
  // cultures et arbres de la plaine
  path("M250 172L286 176M246 178L276 181", "sun", { w: 3 }), ...arbre(268, 170, 0.42), ...arbre(282, 173, 0.36), ...arbre(148, 112, 0.42), ...arbre(162, 114, 0.36), ...arbre(28, 186, 0.6), ...arbre(52, 188, 0.5), ...arbre(100, 190, 0.6), ...arbre(256, 222, 0.7), ...arbre(280, 224, 0.55), path(herbe([[140, 212], [160, 220], [76, 214], [220, 220], [126, 222]], 0.8), "ink", { w: 1.3 }), path("M4 230H344", "ink", { w: 2.4 }),
  path(pose(NUAGE, 270, 62, 0, 0.6), "ink", { fill: "white", w: 1.8 }),
], [
  [6, 8, 84, "montagne", "mountain", 66, 78], [126, 8, 84, "plateau", "plateau", 146, 122], [232, 236, 84, "plaine", "plain", 238, 212], [138, 236, 84, "vallée", "valley", 192, 166], [270, 96, 84, "littoral", "coast", 318, 186],
]);

export const TERRE: Readonly<Record<string, Planche>> = { "sol-profil": sol, "cycle-eau": eau, "globe-terrestre": globe, volcan, seisme, subduction, relief };
