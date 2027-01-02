/** Planches d'objets : microscope, ordinateur, réseau local, lettre officielle. */
import { type Shape, disc, path, rect } from "../kit";
import type { Planche } from "./planches";
import { arc, lisse, ovale, planche, pointille, pose } from "./planches-outils";

const objectif = (a: number, L: number, bague: "red" | "sun" | "leaf"): Shape[] => { const p = (d: string) => pose(d, 148, 146, a); return [path(p(`M-8 6L8 6L8 ${L - 10}L4 ${L}L-4 ${L}L-8 ${L - 10}z`), "ink", { fill: "white", w: 1.8 }), path(p(`M-8 ${L - 20}L8 ${L - 20}L8 ${L - 15}L-8 ${L - 15}z`), "ink", { fill: bague, w: 1.2 })]; };
const microscope = planche(336, [
  // pied et lampe
  path("M96 300C96 292 104 290 112 290H214C230 290 240 300 242 316H92z", "ink", { fill: "ink", w: 2 }), path("M92 316H242V324H92z", "ink", { fill: "mute", w: 1.8 }), path("M118 290V270Q118 262 126 262H170Q178 262 178 270V290z", "ink", { fill: "mute", w: 2 }), path("M128 262C130 250 166 250 168 262z", "ink", { fill: "sun", w: 2 }), path("M140 249L143 238M156 249L153 238M148 248V238", "sun", { w: 2.4 }),
  // potence
  path("M160 62H182C214 70 222 110 220 160C220 200 216 226 210 246L216 290H184L186 246C176 232 176 222 178 206L190 196C196 168 196 130 188 112C182 102 172 98 160 98z", "ink", { fill: "soft", w: 2.2 }), path("M204 96C212 118 212 166 204 214", "white", { w: 3 }),
  // tube, oculaire et tourelle
  path("M134 46H162V128H134z", "ink", { fill: "white", w: 2.2 }), path("M134 58H162M134 118H162", "ink", { w: 1.6 }), path("M140 66V110", "line", { w: 4 }), path("M137 46V26H159V46z", "ink", { fill: "mute", w: 2 }), path("M133 26V16Q133 12 137 12H159Q163 12 163 16V26z", "ink", { fill: "ink", w: 2 }), path("M137 33H159M137 39H159", "white", { w: 1.2 }), path("M140 12Q148 7 156 12", "blue", { fill: "blue", w: 2 }),
  ...objectif(42, 36, "sun"), ...objectif(-42, 32, "red"), ...objectif(0, 50, "leaf"), path("M128 128H168L164 146Q148 156 132 146z", "ink", { fill: "ink", w: 2 }), path("M134 134H162", "white", { w: 1.2 }),
  // platine, lame, valets et condenseur
  path("M104 206H190V216H104z", "ink", { fill: "ink", w: 2 }), path("M118 201H178V206H118z", "ink", { fill: "blue", w: 1.4 }), path("M144 201H152", "red", { w: 3 }), path("M112 205Q114 196 126 200M184 205Q182 196 170 200", "ink", { w: 2.4 }), path("M130 216H166L160 236H136z", "ink", { fill: "mute", w: 1.8 }), path("M166 224H180", "ink", { w: 3 }),
  // vis macrométrique et micrométrique
  disc(198, 232, 15, "sun", "ink"), path(Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return `M${(198 + 12 * Math.cos(a)).toFixed(1)} ${(232 + 12 * Math.sin(a)).toFixed(1)}L${(198 + 15 * Math.cos(a)).toFixed(1)} ${(232 + 15 * Math.sin(a)).toFixed(1)}`; }).join(""), "ink", { w: 1.3 }), disc(198, 232, 7, "white", "ink"), disc(200, 262, 7, "sun", "ink"), disc(200, 262, 2.6, "white", "ink"),
], [
  [8, 14, 84, "oculaire", "eyepiece", 142, 30], [4, 142, 98, "objectif", "objective lens", 129, 166], [6, 198, 84, "platine", "stage", 112, 211], [230, 218, 126, "vis de mise au point", "focusing knob", 209, 232], [4, 254, 108, "source de lumière", "light source", 140, 258],
]);

const touches = (y: number, x0: number, x1: number, N: number) => Array.from({ length: N }, (_, i) => { const e = (x1 - x0) / N; return `M${(x0 + i * e + 1.4).toFixed(1)} ${y}h${(e - 2.8).toFixed(1)}v5h${(-(e - 2.8)).toFixed(1)}z`; }).join("");
const ordinateur = planche(276, [
  // table
  path("M22 152H338L354 226H6z", "ink", { fill: "line", w: 2 }), path("M6 226H354V234H6z", "ink", { fill: "clay", w: 1.8 }), path("M40 170Q70 166 96 170M300 214Q320 210 336 214M30 208Q50 204 72 208", "mute", { w: 1.3 }),
  // écran
  path("M112 44Q112 38 118 38H244Q250 38 250 44V134Q250 140 244 140H118Q112 140 112 134z", "ink", { fill: "ink", w: 2 }), rect(119, 45, 124, 82, "soft", "ink"), path("M119 45H243V54H119z", "ink", { fill: "blue", w: 1.2 }), path("M234 49.5h4M227 49.5h4", "ink", { w: 2 }), path("M128 116V98H138V116zM143 116V86H153V116zM158 116V92H168V116zM173 116V72H183V116z", "ink", { fill: "leaf", w: 1.4 }), path("M126 116H188", "ink", { w: 1.8 }), path("M198 68H234M198 78H234M198 88H226M198 98H234M198 108H220", "mute", { w: 2.4 }), path("M126 64H160", "clay", { w: 3 }),
  path("M170 140H192L195 156H167z", "ink", { fill: "mute", w: 1.8 }), path("M150 162Q150 156 158 156H204Q212 156 212 162z", "ink", { fill: "mute", w: 2 }), disc(181, 133.5, 1.6, "leaf", "leaf"),
  // unité centrale
  path("M268 48L276 42H328L322 48zM322 48L328 42V160L322 170z", "ink", { fill: "mute", w: 1.8 }), path("M268 48H322V170H268z", "ink", { fill: "ink", w: 2 }), path("M274 56H316V66H274zM274 71H316V81H274z", "ink", { fill: "line", w: 1.4 }), path("M302 61h10M302 76h10", "ink", { w: 1.8 }), disc(295, 98, 6, "white", "leaf"), path("M295 95V99", "leaf", { w: 2 }), path("M282 112h6M302 112h6", "white", { w: 3 }), path("M278 130H312M278 137H312M278 144H312M278 151H312M278 158H312", "mute", { w: 2 }),
  // imprimante
  path("M34 104L38 62H80L84 104z", "ink", { fill: "white", w: 1.8 }), path("M44 72H74M43 80H75M43 88H75", "mute", { w: 1.6 }), path("M14 112Q14 104 22 104H92Q100 104 100 112V150H14z", "ink", { fill: "soft", w: 2.2 }), path("M14 134H100V160Q100 164 96 164H18Q14 164 14 160z", "ink", { fill: "mute", w: 2 }), path("M28 142H86L92 178H22z", "ink", { fill: "white", w: 1.8 }), path("M33 152H81M32 160H83M31 168H70", "mute", { w: 1.8 }), path("M24 114h16", "ink", { w: 5 }), path("M84 114h1M91 114h1", "leaf", { w: 5 }), path("M28 142H86", "ink", { w: 3 }),
  // clavier et souris, reliés à l'unité centrale
  path("M178 186C178 172 214 176 266 166M288 188C288 176 296 176 296 170", "ink", { w: 1.8 }), path("M112 184H246L256 214H102z", "ink", { fill: "white", w: 2.2 }), path("M102 214H256V218H102z", "ink", { fill: "mute", w: 1.6 }), path(touches(188, 115, 243, 14) + touches(195, 112, 246, 13) + touches(202, 110, 248, 13), "ink", { fill: "soft", w: 1 }), path("M122 209.5h14M146 209.5h64M220 209.5h18", "ink", { w: 3.4 }),
  path(lisse([[278, 196], [288, 187], [300, 194], [303, 208], [294, 217], [282, 213]]), "ink", { fill: "white", w: 2.2 }), path("M288 188L291 200M279 201Q290 202 301 199", "ink", { w: 1.4 }), path("M289 192l1 4", "clay", { w: 2.8 }),
], [
  [139, 4, 84, "écran", "screen", 200, 60], [136, 242, 84, "clavier", "keyboard", 178, 205], [254, 242, 84, "souris", "mouse", 293, 208], [250, 4, 98, "unité centrale", "system unit", 312, 92, 342], [10, 14, 90, "imprimante", "printer", 26, 126, 20],
]);

const pc = (x: number, y: number): Shape[] => [path(`M${x - 28} ${y - 40}h56v38h-56z`, "ink", { fill: "ink", w: 2.2 }), path(`M${x - 24} ${y - 36}h48v29h-48z`, "ink", { fill: "blue", w: 1.2 }), path(`M${x - 18} ${y - 28}h20M${x - 18} ${y - 21}h32M${x - 18} ${y - 14}h26`, "white", { w: 2 }), path(`M${x - 5} ${y - 2}h10l2 7h-14zM${x - 14} ${y + 5}h28v3h-28z`, "ink", { fill: "mute", w: 1.4 }), path(`M${x - 24} ${y + 12}h48l5 9h-58z`, "ink", { fill: "white", w: 1.8 }), path(`M${x - 20} ${y + 15.5}h40M${x - 21} ${y + 18.5}h42`, "ink", { w: 1.2, dash: true })];
const reseau = planche(334, [
  // câbles
  path("M84 46H152M180 62V142M136 156H82M224 156H292V150M164 170V196H88V212M196 170V196H202V212", "ink", { w: 5 }), path("M84 46H152", "sun", { w: 2.4 }), path("M180 62V142M136 156H82M224 156H292V150M164 170V196H88V212M196 170V196H202V212", "leaf", { w: 2.4 }),
  // le monde extérieur, au-delà du routeur
  disc(58, 46, 26, "blue", "ink"), path(`${ovale(58, 46, 11, 26)}M58 20V72M32 46H84M37 32Q58 38 79 32M37 60Q58 54 79 60`, "ink", { w: 1.4 }),
  // routeur : il oriente les messages
  path("M160 32L156 12M200 32L204 12", "ink", { w: 3.4 }), path(pointille([[156, 11], [204, 11]]), "ink", { w: 6 }), path("M146 38Q146 32 152 32H208Q214 32 214 38V56Q214 62 208 62H152Q146 62 146 56z", "ink", { fill: "sun", w: 2.2 }), path("M176 44H158M163 39.5L157 44L163 48.5M184 50H202M197 45.5L203 50L197 54.5", "ink", { w: 2 }), path("M153 57h1M159 57h1M165 57h1", "red", { w: 3 }),
  // commutateur : une rangée de prises
  path("M132 148L142 138H218L228 148z", "ink", { fill: "line", w: 1.8 }), path("M132 148H228V170H132z", "ink", { fill: "soft", w: 2.2 }), path([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `M${138 + i * 10.4} 157h7.6v8h-7.6z`).join(""), "ink", { fill: "ink", w: 1 }), path([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `M${141.5 + i * 10.4} 152.5h1`).join(""), "leaf", { w: 2.8 }),
  // serveur
  path("M24 118L32 110H86L80 118zM80 118L86 110V190L80 198z", "ink", { fill: "mute", w: 1.8 }), path("M24 118H80V198H24z", "ink", { fill: "ink", w: 2.2 }), path([0, 1, 2, 3].map((i) => `M29 ${124 + i * 18}h46v13h-46z`).join(""), "ink", { fill: "line", w: 1.4 }), path([0, 1, 2, 3].map((i) => `M34 ${130.5 + i * 18}h18`).join(""), "mute", { w: 2.4 }), path([0, 1, 2, 3].map((i) => `M63 ${130.5 + i * 18}h1M69 ${130.5 + i * 18}h1`).join(""), "leaf", { w: 3.6 }),
  ...pc(88, 254), ...pc(202, 254),
  // borne sans fil et téléphone
  path("M262 142Q262 128 292 128T322 142Q322 150 292 150T262 142z", "ink", { fill: "white", w: 2.2 }), path("M262 140Q292 150 322 140", "mute", { w: 1.4 }), path("M286 136h12", "leaf", { w: 3 }), path([12, 20, 28].map((r) => arc(292, 128, r, r, 225, 315)).join(""), "clay", { w: 2.8 }), path([14, 24, 34].map((r) => arc(306, 236, r * 0.8, r * 0.8, 235, 305)).join(""), "clay", { w: 2, dash: true }),
  path("M290 234Q290 228 296 228H316Q322 228 322 234V284Q322 290 316 290H296Q290 290 290 284z", "ink", { fill: "ink", w: 2 }), path("M294 236H318V278H294z", "ink", { fill: "blue", w: 1.2 }), path("M299 246h14M299 253h14M299 260h9", "white", { w: 2 }), path("M302 284h8", "white", { w: 1.6 }),
], [
  [236, 34, 84, "routeur", "router", 209, 48], [188, 78, 84, "commutateur", "switch", 212, 144, 202], [16, 78, 84, "serveur", "server", 56, 127], [103, 296, 84, "ordinateur", "computer", 178, 243, 158], [234, 172, 122, "point d'accès Wi-Fi", "Wi-Fi access point", 300, 146],
]);

/** Lignes d'écriture grises : [x, y, longueur]. */
const lignes = (l: readonly (readonly [number, number, number])[]): Shape => path(l.map(([x, y, L]) => `M${x} ${y}h${L}`).join(""), "line", { w: 4 });
const LETTRE = [[40, 24, 92, "expéditeur", "sender"], [220, 16, 100, "lieu et date", "place and date"], [216, 76, 92, "destinataire", "recipient"], [40, 126, 84, "objet", "subject"], [58, 160, 104, "formule d'appel", "salutation"], [124, 214, 116, "corps de la lettre", "body of the letter"], [222, 296, 92, "signature", "signature"]] as const;
const lettre: Planche = {
  w: 360, h: 340, spots: LETTRE.map(([x, y, w, fr, en]) => [x, y, w, 28, fr, en] as const),
  pic: [
    path("M28 10H338V336H28z", "none", { fill: "line" }), path("M22 4H332V330H22z", "ink", { fill: "white", w: 2 }),
    lignes([[40, 17, 78], [40, 59, 92], [40, 67, 66], [262, 51, 56], [204, 69, 78], [204, 111, 112], [204, 119, 80], [132, 140, 176]]),
    lignes([[62, 200, 252], [40, 209, 274], [40, 222, 78], [246, 222, 68], [40, 235, 78], [246, 235, 68], [40, 249, 274], [62, 262, 252], [40, 272, 170]]),
    path("M236 288C242 276 250 276 246 286C244 294 256 280 262 280C268 280 258 292 268 288C276 284 280 276 286 282C290 288 298 284 306 280", "ink", { w: 1.8 }),
    ...LETTRE.map(([x, y, w]) => path(`M${x} ${y}h${w}v28h${-w}z`, "line", { fill: "white", w: 1 })),
  ],
};

export const OBJETS: Readonly<Record<string, Planche>> = { microscope, ordinateur, "reseau-local": reseau, "lettre-officielle": lettre };
