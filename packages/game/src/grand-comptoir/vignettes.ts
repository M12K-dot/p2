/** Les images des pages : emblème et billet de chaque mode, bannières, affiche du hall, histoire et poinçons. */
import { E, cadre, dims, ondes, grave, inner, lettres, p, pose, rond, rosace, svg, tailles, trait } from "./encre";
import { buste, effigie, type Look, type Mine } from "./gens";
import * as L from "./lieux";
import { BATEAU, CHARIOT, COFFRE, JETON, MAISON, MARTEAU, NACELLE, PAPIER, PROJET, SAC, TACHE, VERROU, allumette, billet, caisse, cachet, etal, facture, lanterne, pile, pilier } from "./objets";
import type { ComptoirMode } from "./planche";

const met = (s: string, x: number, y: number, h: number, o: { r?: number; bas?: boolean } = {}) => { const d = dims(s), k = h / d.h; return pose(x - (d.w * k) / 2, o.bas ? y - h : y - h / 2, inner(s), { s: k, r: o.r }); };
/** Deux encres par mode : le papier du billet, et son trait. */
export const TEINTES: Readonly<Record<ComptoirMode, readonly [papier: string, trait: string]>> = {
  "le-capital-initial": [E.saumon, E.brique], "la-vente-aux-encheres": ["#f0a08c", "#8f1a10"], "la-dette": [E.menthe, E.vert], "l-investissement-risque": [E.lilas, E.violet], "le-marche-fluctuant": [E.peche, E.encre], "le-travail-force": ["#dba06a", "#6e3413"], "la-banque": ["#a9dfc6", "#00453a"], "le-jeu-des-allumettes": [E.mauve, E.nuit],
  "le-marche-noir": ["#b7a6e6", E.encre], "la-course-au-million": ["#f6c49b", E.vermillon], "la-double-ou-rien": ["#f7cf74", E.cuivre], "le-contrat-dangereux": [E.clair, E.violet], "la-crise-economique": ["#c2b3ec", E.encre], "le-dernier-solvable": ["#f7d9c4", "#8f1a10"], "le-grand-jeu-financier": ["#9fdcc0", "#00453a"],
};
export const MODES_COMPTOIR = Object.keys(TEINTES) as ComptoirMode[];
const jeton = (x: number, y: number, h: number) => met(JETON, x, y, h);
/** L'objet qui dit le mode, centré en 60, 60. */
const SIGLES: Readonly<Record<ComptoirMode, () => string>> = {
  "le-capital-initial": () => met(etal(1, E.vermillon), 60, 100, 82, { bas: true }), "la-vente-aux-encheres": () => met(caisse({ c: E.saumon, ombre: E.brique }), 54, 98, 60, { bas: true }) + met(MARTEAU, 76, 40, 46), "la-dette": () => met(SAC, 48, 78, 44) + met(SAC, 74, 78, 44) + met(SAC, 61, 46, 44),
  "l-investissement-risque": () => met(BATEAU[1], 60, 98, 78, { bas: true }), "le-marche-fluctuant": () => met(L.courbe([18, 30, 24, 46, 38, 58], 80, 56, 62, E.violet, E.clair), 60, 60, 54), "le-travail-force": () => trait("M60 8V40", 3, E.or) + met(NACELLE, 60, 62, 52) + met(TACHE[2], 60, 58, 26),
  "la-banque": () => met(COFFRE, 60, 60, 66), "le-jeu-des-allumettes": () => [0, 1, 2, 3].map((i) => met(allumette({ vise: i === 3 }), 36 + i * 16, 60, 74)).join(""), "le-marche-noir": () => met(billet("A", "C", { sens: true }), 60, 44, 38) + met(lanterne(true), 60, 84, 44),
  "la-course-au-million": () => [0, 1, 2, 3].map((i) => cadre(34 + i * 5, 84 - i * 17, 52 - i * 10, 16, i % 2 ? E.violet : E.encre) + [0, 1, 2].slice(0, 3 - Math.floor(i / 2)).map((k) => cadre(41 + i * 5 + k * 13, 88 - i * 17, 6, 8, E.or)).join("")).join("") + trait("M60 33V16", 2.4) + p("M61 16L82 21L61 27Z", E.vermillon), "la-double-ou-rien": () => met(pile(3), 40, 96, 34, { bas: true }) + met(pile(7), 74, 96, 66, { bas: true }),
  "le-contrat-dangereux": () => met(PAPIER, 54, 58, 72) + met(cachet(3, 3, 3), 80, 82, 36), "la-crise-economique": () => met(pilier(0.4), 60, 60, 88), "le-dernier-solvable": () => met(facture(20), 60, 60, 74), "le-grand-jeu-financier": () => met(MAISON[0], 40, 70, 58) + met(MAISON[2], 80, 72, 52),
};
/** Le médaillon d'un mode, 120 sur 120. */
export function emblemeComptoir(code: string): string { const m = (code in TEINTES ? code : "la-banque") as ComptoirMode, [a, b] = TEINTES[m]; return svg(120, 120, rond(60, 60, 59, b) + rond(60, 60, 55, a) + rosace(60, 60, 53, { n: 4, petales: 24, fin: 4, c: b, trou: 0.78, w: 0.9 }) + SIGLES[m]()); }
/** Le billet d'un mode : fond de carte, 400 sur 190. Le nom s'écrit par-dessus, en vrai texte. */
export function billetComptoir(code: string): string {
  const m = (code in TEINTES ? code : "la-banque") as ComptoirMode, [a, b] = TEINTES[m], g = MODES_COMPTOIR.indexOf(m);
  return svg(400, 190, cadre(0, 0, 400, 190, b) + cadre(5, 5, 390, 180, a) + `<g opacity="0.3">${rosace(292, 95, 118, { n: 6, petales: 14 + g, fin: 5, c: b, w: 0.6, trou: 0.2, creux: 0.1 + (g % 4) * 0.03 })}</g>` + cadre(5, 5, 390, 22, a) + ondes(10, 8, 380, 15, 22 + g, b) + ondes(10, 167, 380, 15, 22 + g, b) + cadre(9, 26, 382, 1.4, b) + cadre(9, 163, 382, 1.4, b) + pose(14, 36, inner(emblemeComptoir(m))));
}
/** Le poinçon gardé après une victoire : le sigle du mode, frappé dans le cuivre. */
export function poincon(code: string): string { const m = (code in TEINTES ? code : "la-banque") as ComptoirMode; return svg(120, 132, p("M60 0L116 22V74Q116 112 60 130Q4 112 4 74V22Z", "#6e3413") + p("M60 6L110 26V74Q110 106 60 124Q10 106 10 74V26Z", E.cuivre) + p("M60 6L110 26V74Q110 106 60 124Z", tailles(45, 4, 1, "#6e3413")) + rond(60, 64, 43, E.or) + rosace(60, 64, 42, { n: 3, petales: 20, fin: 5, trou: 0.84, c: "#6e3413" }) + pose(21, 25, inner(svg(120, 120, SIGLES[m]())), { s: 0.65 })); }

const LIEU: Readonly<Record<ComptoirMode, (W: number, H: number) => string>> = {
  "le-capital-initial": (W, H) => L.place(W, H, H * 0.84), "la-vente-aux-encheres": (W, H) => L.salleDesVentes(W, H, H * 0.86), "la-dette": (W, H) => L.fleuve(W, H, H * 0.8), "l-investissement-risque": (W, H) => L.port(W, H, H * 0.76), "le-marche-fluctuant": (W, H) => L.criee(W, H, H * 0.84), "le-travail-force": (W, H) => L.puits(W, H, H * 0.22), "la-banque": (W, H) => L.banqueSalle(W, H, H * 0.8), "le-jeu-des-allumettes": (W, H) => L.nuitDesAllumettes(W, H, H * 0.74),
  "le-marche-noir": (W, H) => L.ruelle(W, H, H * 0.8), "la-course-au-million": (W, H) => L.tour(W, H, H * 0.88), "la-double-ou-rien": (W, H) => L.plateau(W, H, H * 0.84), "le-contrat-dangereux": (W, H) => L.bureau(W, H), "la-crise-economique": (W, H) => L.tempete(W, H, H * 0.82), "le-dernier-solvable": (W, H) => L.etude(W, H, H * 0.84), "le-grand-jeu-financier": (W, H) => L.carte(W, H),
};
const DECOR: Readonly<Record<ComptoirMode, () => string>> = {
  "le-capital-initial": () => [0, 1, 3].map((n, i) => met(etal(n, [E.vermillon, E.vert, E.violet][i]!, { vogue: i === 2 }), 430 + i * 170, 354, 150 + n * 48, { bas: true })).join(""),
  "la-vente-aux-encheres": () => met(caisse({ c: E.saumon, ombre: E.brique }), 620, 370, 230, { bas: true }) + met(cachet(1, 3, null), 620, 268, 96) + met(MARTEAU, 420, 300, 130, { r: -10 }),
  "la-dette": () => [0, 1, 2, 3, 4, 5].map((i) => cadre(360 + i * 92, 300, 84, 14, i % 3 ? E.cuivre : E.or) + cadre(398 + i * 92, 314, 6, 60, "#6e3413")).join("") + met(SAC, 560, 262, 76) + met(SAC, 626, 262, 76) + met(SAC, 592, 206, 76), "l-investissement-risque": () => met(BATEAU[0], 380, 330, 92, { bas: true }) + met(BATEAU[1], 540, 334, 190, { bas: true }) + met(BATEAU[2], 750, 338, 190, { bas: true }),
  "le-marche-fluctuant": () => [[18, 26, 22, 40, 52], [50, 40, 44, 30, 20], [20, 24, 36, 30, 44]].map((h, i) => met(L.courbe(h, 150, 190, 62, [E.violet, E.vermillon, E.vert][i]!, E.clair), 420 + i * 170, 200, 220)).join("") + met(CHARIOT, 590, 366, 78, { bas: true }), "le-travail-force": () => [0, 1, 2].map((i) => trait(`M${440 + i * 170} 80V${170 + ((i * 70) % 160)}`, 4, E.or) + met(NACELLE, 440 + i * 170, 210 + ((i * 70) % 160), 100)).join("") + met(TACHE[2], 610, 270, 60),
  "la-banque": () => met(COFFRE, 700, 336, 200, { bas: true }) + met(PROJET, 470, 330, 130, { bas: true }) + met(pile(7), 830, 336, 110, { bas: true }), "le-jeu-des-allumettes": () => Array.from({ length: 9 }, (_, i) => met(allumette({ vise: i > 6 }), 370 + i * 56, i > 6 ? 236 : 246, 230)).join(""),
  "le-marche-noir": () => ["A", "B", "C", "D"].map((x, i) => met(caisse({ marque: x }), 390 + i * 134, 350, 122, { bas: true })).join("") + met(billet("B", "D", { sens: true }), 590, 160, 96, { r: -6 }) + met(lanterne(true), 800, 150, 130), "la-course-au-million": () => { const n = 8; return Array.from({ length: n }, (_, i) => pose(500 + i * 9, 352 - (i + 1) * 40, inner(L.etage(250 - i * 18, 40, i < 3, i === 3 || i === 6)))).join("") + trait("M660 32V6", 4) + p("M662 6L706 14L662 24Z", E.vermillon); },
  "la-double-ou-rien": () => [1, 2, 4, 8, 16].map((n, i) => met(pile(n), 390 + i * 108, 352, 24 + n * 13, { bas: true })).join(""), "le-contrat-dangereux": () => pose(400, 40, inner(L.contratPapier(210, 340, false))) + pose(640, 26, inner(L.contratPapier(210, 340, true))) + [0, 1, 2, 3].map((i) => trait(`M430 ${120 + i * 48}H580M670 ${106 + i * 48}H820`, 5, i === 2 ? E.vermillon : E.mauve)).join("") + met(cachet(3, 3, 3), 800, 330, 90),
  "la-crise-economique": () => [0, 1, 2].map((i) => met(pilier([0.9, 0.5, 0.15][i]!), 440 + i * 170, 352, 250, { bas: true })).join("") + pose(350, 10, inner(L.fronton(510, 96))), "le-dernier-solvable": () => [24, 20, 16, 12].map((n, i) => met(facture(n), 400 + i * 140, 170 + (i % 2) * 40, 170, { r: [-8, 5, -4, 9][i]! })).join(""),
  "le-grand-jeu-financier": () => MAISON.map((s, i) => met(s, 400 + (i % 3) * 180, 180 + Math.floor(i / 3) * 176, 140, { bas: true })).join(""),
};
/** La bannière d'un mode, avec le joueur devant : 900 sur 400. */
export function banniere(code: string, look: Look, mine: Mine = "calme"): string { const m = (code in TEINTES ? code : "la-banque") as ComptoirMode; return svg(900, 400, inner(LIEU[m](900, 400)) + DECOR[m]() + met(buste(look, { mine }), 170, 404, 330, { bas: true })); }

/** La façade : le Grand Comptoir, son enseigne gravée, ses arches et ses commis. 1200 sur 560. */
export function affiche(look: Look, gens: readonly Look[], nom: string): string {
  const W = 1200, H = 560, s = 470, n = lettres(nom, 74, { c: E.encre, filet: E.or, ombre: E.vermillon }), w = dims(n).w, k = Math.min(1, 760 / w);
  const arche = (x: number, i: number) => { const l = gens[i]; return p(`M${x} ${s}V270Q${x} 200 ${x + 70} 200Q${x + 140} 200 ${x + 140} 270V${s}Z`, E.encre) + (l ? cadre(x + 12, 392, 116, 78, E.cuivre) + cadre(x + 4, 386, 132, 9, E.or) : "") + (l ? met(buste(l), x + 70, 390, 150, { bas: true }) : ""); };
  return svg(W, H, inner(L.place(W, H, s)) + grave(`M120 ${s}V190H1080V${s}Z`, E.clair, `M600 190H1080V${s}H600Z`, { gap: 7, w: 1, c: E.peche }) + cadre(90, 184, 1020, 12, E.encre) + cadre(90, 196, 1020, 4, E.or) + [130, 330, 530, 730, 930].map((x, i) => arche(x, i)).join("") + [300, 500, 700, 900].map((x) => cadre(x - 8, 206, 16, s - 206, E.lilas) + cadre(x, 206, 8, s - 206, E.mauve) + cadre(x - 14, 200, 28, 10, E.or)).join("")
    // l'enseigne, dressée sur la corniche
    + [-0.42, -0.14, 0.14, 0.42].map((q) => cadre(600 + q * w * k - 4, 150, 8, 36, E.encre)).join("") + cadre(600 - (w * k) / 2 - 30, 44, w * k + 60, 74 * k + 44, E.encre) + cadre(600 - (w * k) / 2 - 24, 50, w * k + 48, 74 * k + 32, E.clair) + pose(600 - (w * k) / 2, 64, inner(n), { s: k }) + met(JETON, 600, 42, 58) + met(buste(look, { mine: "rire" }), 600, H + 4, 236, { bas: true }) + met(pile(5), 250, 520, 74, { bas: true }) + met(pile(9), 318, 528, 116, { bas: true }) + met(caisse(), 930, 526, 92, { bas: true }) + met(SAC, 1024, 522, 76, { bas: true }));
}
/** Les quatre images de l'histoire, 900 sur 480. */
export function histoire(i: number, look: Look, gens: readonly Look[]): string {
  const W = 900, H = 480, a = gens[0] ?? look, b = gens[1] ?? look;
  if (i === 0) return svg(W, H, inner(L.port(W, H, 380)) + met(BATEAU[2], 660, 396, 250, { bas: true }) + met(BATEAU[1], 420, 392, 230, { bas: true }) + met(buste(look), 170, H + 6, 360, { bas: true }));
  if (i === 1) return svg(W, H, inner(L.banqueSalle(W, H, 380)) + met(buste(a), 640, H, 400, { bas: true }) + cadre(470, 408, 340, 80, E.cuivre) + cadre(460, 400, 360, 12, E.or) + met(COFFRE, 300, 382, 190, { bas: true }) + met(PAPIER, 440, 372, 110, { bas: true }));
  if (i === 2) return svg(W, H, inner(L.plateau(W, H, 400)) + rosace(450, 200, 170, { n: 9, petales: 22, c: E.vermillon, trou: 0.68, w: 1.4 }) + jeton(450, 200, 220) + [150, 250, 650, 750].map((x, k) => met(pile(3 + k * 2), x, 404, 60 + k * 26, { bas: true })).join(""));
  return svg(W, H, inner(L.place(W, H, 400)) + [0, 2, 3, 1].map((n, k) => met(etal(n, [E.vermillon, E.vert, E.violet, E.cuivre][k]!), 130 + k * 214, 408, 160 + n * 50, { bas: true })).join("") + met(buste(b), 300, H + 6, 260, { bas: true }) + met(buste(a), 620, H + 6, 260, { bas: true }) + met(buste(look, { mine: "rire" }), 460, H + 6, 330, { bas: true }));
}
/** La dernière image d'une partie : le joueur, sa mine, et ce qui l'entoure. 900 sur 420. */
export function cloture(look: Look, won: boolean, code: string): string { const m = (code in TEINTES ? code : "la-banque") as ComptoirMode; return svg(900, 420, (won ? cadre(0, 0, 900, 420, E.or) + rosace(450, 240, 400, { n: 18, petales: 26, c: E.cuivre, trou: 0.24, w: 1.1 }) : cadre(0, 0, 900, 420, E.lilas) + rosace(450, 260, 360, { n: 8, petales: 18, c: E.mauve, trou: 0.4 }) + cadre(0, 0, 900, 420, tailles(45, 12, 1, E.mauve))) + (won ? [[120, 6], [210, 10], [690, 9], [780, 5]].map(([x, n]) => met(pile(n!), x!, 424, 40 + n! * 17, { bas: true })).join("") + pose(620, 40, inner(poincon(m)), { s: 1.1 }) : met(PAPIER, 200, 424, 130, { bas: true }) + met(caisse(), 720, 428, 120, { bas: true })) + met(buste(look, { mine: won ? "rire" : "calme" }), 450, 426, won ? 370 : 300, { bas: true })); }
export { E as ENCRES, effigie, lettres, cachet, JETON, VERROU };
