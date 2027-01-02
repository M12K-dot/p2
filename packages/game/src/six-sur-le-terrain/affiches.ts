/** Les images des pages : l'affiche et l'écusson de chaque mode, la façade du Hangar 6, l'histoire et la dernière image. */
import { E, dims, fondu, inner, lettres, p, passe, pave, poly, pose, rayons, rond, svg, trait, trame } from "./encre";
import { joueur, portrait, type Camp, type Look, type Mine, type Pose } from "./gens";
import * as L from "./lieux";
import { BALLON, ETOILE, GARDE, action, escalier, etape, feuille, figurant, geste, jeu, mur, poste, roue, signe, vague } from "./objets";
import type { SixMode } from "./planche";

type O = { r?: number; bas?: boolean; miroir?: boolean };
/** Pose une image à la hauteur voulue, par son centre ou par son pied. */
const met = (s: string, x: number, y: number, h: number, o: O = {}) => { const d = dims(s), k = h / d.h, w = d.w * k; return pose(x, y, pose(o.miroir ? w / 2 : -w / 2, o.bas ? -h : -h / 2, inner(s), { s: k, ...(o.miroir ? { sx: -1 } : {}) }), { r: o.r }); };
/** Une figure du Hangar ; `y` : là où elle pose les pieds. */
const gars = (k: number, attitude: Pose, x: number, y: number, h: number, camp: Camp = 0, o: O & { mine?: Mine } = {}) => met(joueur(figurant(k), { pose: attitude, camp, numero: k + 1, gauche: o.miroir, mine: o.mine }), x, y, h, { bas: true, r: o.r });
const balle = (x: number, y: number, h: number) => met(BALLON, x, y, h);

/** L'encre du bandeau d'une affiche, et celle de son titre. */
export const TEINTES: Readonly<Record<SixMode, readonly [fond: string, titre: string]>> = {
  "les-six-roles": [E.encre, E.jaune], "la-passe-decisive": [E.jaune, E.encre], "la-combinaison": [E.magenta, "#ffffff"], "le-match-multidisciplinaire": [E.papier, E.encre], "le-remplacement": [E.jaune, E.encre],
  "le-service-decisif": [E.encre, "#ffffff"], "le-blocage": [E.jaune, E.encre], "la-reception": [E.encre, E.jaune], "la-synchronisation": [E.magenta, "#ffffff"], "le-passe-aveugle": [E.encre, E.jaune],
  "le-coach": [E.encre, "#ffffff"], "la-rotation": [E.magenta, "#ffffff"], "la-remontee": [E.jaune, E.encre], "le-match-de-rivalite": [E.encre, E.jaune], "le-championnat-national": [E.violet, E.jaune],
};
export const MODES_SIX = Object.keys(TEINTES) as SixMode[];
const connu = (code: string): SixMode => (code in TEINTES ? code : "les-six-roles") as SixMode;
const W = 300, H = 322;
/** Le dessin d'une affiche, au-dessus de son bandeau. */
const DESSINS: Readonly<Record<SixMode, () => string>> = {
  "les-six-roles": () => inner(L.terrain(W, H, 130, H)) + [0, 1, 2, 3, 4, 5].map((k) => met(poste(k), 54 + (k % 3) * 96, 150 + Math.floor(k / 3) * 104, 104)).join(""),
  "la-passe-decisive": () => inner(L.soleil(W, H, 120)) + gars(2, "passe", 84, 308, 236) + gars(3, "frappe", 222, 290, 226, 0, { miroir: true }) + trait("M92 74Q150 -6 206 62", 6, E.encre) + balle(150, 32, 52),
  "la-combinaison": () => inner(L.cases(W, H, [[16, 16, 126, 134], [158, 16, 126, 134], [16, 166, 268, 140]])) + met(geste(0), 79, 84, 124) + met(geste(2), 221, 84, 124) + rayons(150, 236, 150, 18, E.jaune, 0.4) + gars(3, "frappe", 140, 320, 176) + balle(196, 190, 42),
  "le-match-multidisciplinaire": () => inner(L.plafond(W, H, 34, 18, 232, 286)) + [[E.jaune, "π"], [E.papier, "A"], [E.papier, "8"], [E.jaune, "?"]].map(([c, x], i) => { const gx = 92 + (i % 2) * 116, gy = 90 + Math.floor(i / 2) * 142; return rond(gx, gy, 46, c!) + met(x === "π" ? svg(40, 40, trait("M3 9H37M12 9V35M28 9V31Q29 36 36 34", 6, E.encre)) : lettres(x!, 40, { sous: null, penche: 0, corps: 3.2 }), gx, gy, 50); }).join("") + trait("M34 161H266", 8, E.encre, "butt") + balle(150, 161, 58),
  "le-remplacement": () => inner(L.banc(W, H, 232, 196)) + gars(0, "assis", 214, 262, 168) + gars(4, "assis", 276, 262, 168) + gars(1, "sert", 92, 312, 246) + rond(228, 92, 54, E.papier) + trait("M200 76H254M240 62L256 76L240 90", 9, E.vert) + trait("M256 108H202M216 94L200 108L216 122", 9, E.rouge),
  "le-service-decisif": () => inner(L.fuite(W, H, 104, 226, 84, 138)) + trait("M78 210Q120 20 214 138", 7, E.rouge) + balle(216, 140, 38) + gars(0, "dos", 88, 344, 262),
  "le-blocage": () => inner(L.contreFilet(W, H, 172, 150)) + met(mur(2), 156, 118, 130) + balle(160, 40, 62) + gars(3, "bloque", 78, 330, 238) + gars(5, "bloque", 226, 330, 226),
  "la-reception": () => inner(L.cotes(W, H, 250)) + trait("M258 34Q210 60 186 168", 7, E.encre) + [0, 1, 2].map((i) => trait(`M${244 - i * 22} ${26 + i * 34}l-10 -12`, 5, E.encre)).join("") + balle(184, 186, 50) + gars(1, "plonge", 104, 306, 214),
  "la-synchronisation": () => inner(L.gradins(W, H)) + [[1, 96, 214, 140], [4, 206, 214, 140], [0, 44, 320, 176], [3, 150, 302, 190], [5, 256, 320, 176]].map(([k, x, y, t]) => gars(k!, "joie", x!, y!, t!, 0, { mine: "rire" })).join("") + met(vague(E.cyan), 150, 308, 62),
  "le-passe-aveugle": () => inner(L.deuxCotes(W, H, 150)) + gars(4, "montre", 72, 320, 232) + met(signe("virgule"), 128, 70, 116) + gars(0, "dos", 232, 320, 226, 1) + met(feuille(true), 226, 62, 96, { r: 7 }),
  "le-coach": () => inner(L.tableau(W, H, 26, 248, 22, 190)) + [0, 1, 2].map((k) => trait(`M${68 + k * 82} 196V${[120, 60, 104][k]}`, 9, k === 1 ? E.jaune : E.papier) + trait(`M${54 + k * 82} ${[136, 78, 120][k]}L${68 + k * 82} ${[118, 58, 102][k]}L${82 + k * 82} ${[136, 78, 120][k]}`, 9, k === 1 ? E.jaune : E.papier)).join("") + [[68, 78], [232, 66]].map(([x, y]) => trait(`M${x! - 12} ${y! - 12}l24 24m0 -24l-24 24`, 7, E.magenta)).join("") + gars(2, "montre", 84, 338, 226),
  "la-rotation": () => inner(L.cercle(W, H, 150, 168, 112)) + met(roue(2, E.cyan, E.mer), 150, 168, 232) + [0, 1, 2, 3, 4, 5].map((k) => { const a = ((k - 2) * Math.PI) / 3 - Math.PI / 2; return met(portrait(figurant(k), { bord: k === 2 ? E.jaune : E.encre }), 150 + Math.cos(a) * 88, 168 + Math.sin(a) * 88, 62); }).join("") + trait("M132 148A26 26 0 1 1 126 176", 8, E.jaune) + p("M120 138L142 138L136 160Z", E.jaune),
  "la-remontee": () => inner(L.affichage(W, H, 18, 24, 264, 150)) + met(escalier([[0, 9], [0, 11], [2, 12], [6, 12], [10, 13], [15, 13]], 16, 244, 128), 150, 98, 130) + gars(1, "joie", 84, 326, 168, 0, { mine: "rire" }) + gars(5, "joie", 160, 318, 158, 0, { mine: "rire" }) + gars(2, "pret", 240, 322, 138, 1, { mine: "peine", miroir: true }),
  "le-match-de-rivalite": () => inner(L.faceAface(W, H)) + gars(0, "pret", 78, 328, 250) + gars(3, "pret", 224, 328, 250, 1, { miroir: true }) + met(ETOILE, 150, 72, 92) + balle(150, 72, 46),
  "le-championnat-national": () => inner(L.route(W, H, 250)) + met(etape(0, "passee"), 58, 176, 128, { r: -5 }) + met(etape(1, "ici"), 150, 132, 138, { r: 3 }) + met(etape(2, "ici"), 244, 92, 146, { r: -2 }) + gars(4, "joie", 88, 322, 128) + gars(0, "joie", 150, 322, 142, 0, { mine: "rire" }) + gars(5, "joie", 212, 322, 128),
};
/** L'affiche d'un mode, 300 sur 400 : le dessin, puis un bandeau libre où le nom s'écrit en vrai texte. */
export function afficheSix(code: string): string {
  const m = connu(code), [fond] = TEINTES[m];
  return svg(W, 400, `<clipPath id="af-${m}"><rect width="${W}" height="${H}"/></clipPath><g clip-path="url(#af-${m})">${DESSINS[m]()}</g>` + pave(0, H - 3, W, 81, fond) + poly([[0, H - 3], [W, H - 15], [W, H + 2], [0, H + 2]], fond) + fondu(150, H + 2, 150, 76, fond === E.papier || fond === E.jaune ? E.cyan : E.violet, { g: 9, vers: "gauche", max: 0.34 }));
}
/** Le dessin seul, en large : 900 sur 420, pour la salle d'attente. */
export function banniereSix(code: string, looks: readonly Look[]): string {
  const m = connu(code), gens = looks.slice(0, 6);
  return svg(900, 420, pave(0, 0, 900, 420, E.ciel) + rayons(450, 470, 900, 30, E.papier, 0.5, Math.PI) + passe(fondu(0, 0, 450, 420, E.cyan, { g: 17, vers: "droite", max: 0.6 }) + fondu(450, 0, 450, 420, E.magenta, { g: 17, vers: "gauche", max: 0.6 })) + pave(0, 366, 900, 54, E.encre) + met(ecusson(m), 450, 150, 250) + gens.map((l, i) => met(joueur(l, { pose: (["pret", "sert", "montre", "attend", "passe", "pret"] as const)[i]!, numero: i + 1, camp: i % 2 ? 1 : 0, gauche: i % 2 === 1 }), i % 2 ? 860 - Math.floor(i / 2) * 110 : 40 + Math.floor(i / 2) * 110, 396 - Math.floor(i / 2) * 8, 320 - Math.floor(i / 2) * 26, { bas: true })).join(""));
}

/** L'objet qui dit le mode, centré en 60, 60. */
const SIGLES: Readonly<Record<SixMode, () => string>> = {
  "les-six-roles": () => met(lettres("6", 62, { c: E.encre, sous: E.jaune }), 60, 61, 78), "la-passe-decisive": () => trait("M20 82Q60 4 100 82", 7, E.encre) + rond(20, 84, 10, E.cyan) + rond(100, 84, 10, E.magenta) + balle(60, 42, 38),
  "la-combinaison": () => [0, 1, 2].map((i) => pave(18 + i * 30, 72 - i * 20, 24, 24 + i * 20, [E.cyan, E.magenta, E.encre][i]!)).join("") + met(ETOILE, 90, 22, 26), "le-match-multidisciplinaire": () => [E.cyan, E.magenta, E.jaune, E.encre, E.violet, E.vert].map((c, i) => pave(22 + (i % 3) * 26, 34 + Math.floor(i / 3) * 27, 24, 25, c)).join(""),
  "le-remplacement": () => trait("M28 46H88M72 28L92 46L72 64", 9, E.vert) + trait("M92 80H32M48 62L28 80L48 98", 9, E.rouge), "le-service-decisif": () => trait("M18 92Q40 10 92 78", 8, E.rouge) + balle(92, 78, 36), "le-blocage": () => met(GARDE, 60, 66, 76) + balle(60, 26, 30),
  "la-reception": () => trait("M18 92H102", 8, E.encre) + trait("M40 24L52 50M62 18L66 46", 6, E.magenta) + balle(64, 68, 42), "la-synchronisation": () => [30, 60, 90].map((x, i) => trait(`M${x} 92V${[58, 36, 58][i]}M${x - 11} ${[70, 48, 70][i]}L${x} ${[56, 34, 56][i]}L${x + 11} ${[70, 48, 70][i]}`, 8, [E.cyan, E.encre, E.magenta][i]!)).join(""),
  "le-passe-aveugle": () => p("M16 60Q60 18 104 60Q60 102 16 60Z", E.encre) + rond(60, 60, 17, E.papier) + rond(60, 60, 8, E.encre) + trait("M26 98L94 22", 9, E.rouge), "le-coach": () => trait("M28 30l20 20m0 -20l-20 20", 8, E.magenta) + rond(84, 84, 13, E.encre) + rond(84, 84, 6, E.papier) + trait("M40 84Q46 50 84 42M70 30L88 41L74 56", 7, E.encre),
  "la-rotation": () => trait("M60 22A38 38 0 1 1 24 48", 10, E.encre) + p("M10 50L42 52L28 24Z", E.encre) + rond(60, 60, 12, E.magenta), "la-remontee": () => trait("M16 94H38V74H60V52H82V28H104", 10, E.encre, "butt") + p("M88 30L104 8L112 34Z", E.magenta), "le-match-de-rivalite": () => p("M16 26H56L64 60L56 94H16Z", E.cyan) + p("M104 26H64L56 60L64 94H104Z", E.magenta) + trait("M66 20L52 60H68L54 100", 6, E.jaune),
  "le-championnat-national": () => p("M34 20H86V46Q86 72 60 74Q34 72 34 46Z", E.encre) + trait("M34 30H20Q20 52 38 54M86 30H100Q100 52 82 54", 6, E.encre) + pave(54, 72, 12, 16, E.encre) + pave(38, 88, 44, 10, E.encre) + met(ETOILE, 60, 44, 28),
};
/** Le sigle d'un mode sur un rond de papier, 120 sur 120. */
export function emblemeSix(code: string): string { const m = connu(code); return svg(120, 120, rond(63, 63, 56, E.encre) + rond(58, 58, 56, E.papier) + `<circle cx="58" cy="58" r="56" fill="${trame(MODES_SIX.indexOf(m) % 2 ? E.rose : E.ciel, 9, 2.9)}"/>` + pose(3, 3, SIGLES[m](), { s: 0.92 })); }
/** L'écusson cousu sur le maillot après une victoire, 120 sur 140. */
export function ecusson(code: string): string { const m = connu(code), c = MODES_SIX.indexOf(m) % 2 ? E.magenta : E.cyan; return svg(120, 140, p("M8 6H112L118 44L104 104L60 138L16 104L2 44Z", E.encre) + p("M15 13H105L110 44L98 99L60 129L22 99L10 44Z", c) + p("M60 13H105L110 44L98 99L60 129Z", trame(E.encre, 8, 1.9)) + rond(60, 60, 43, E.papier) + pose(14.4, 14.4, SIGLES[m](), { s: 0.76 }) + trait("M15 13H105L110 44L98 99L60 129L22 99L10 44Z", 2, E.jaune)); }

/** La façade : l'ancienne imprimerie d'affiches, son toit en dents de scie, ses six joueurs collés au mur. 1200 sur 600. */
export function facade(look: Look, nom: string): string {
  const w = 1200, h = 600, sol = 540, n = lettres(nom, 92, { c: E.encre, sous: E.jaune }), d = dims(n), k = Math.min(1, 1010 / d.w), gens: readonly (readonly [Pose, number, number])[] = [["sert", 208, 0], ["releve", 214, 1], ["passe", 212, 2], ["bloque", 204, 3], ["pret", 216, 4], ["frappe", 206, 5]];
  const toit = [0, 1, 2, 3, 4, 5].map((i) => p(`M${60 + i * 180} 150L${60 + i * 180 + 128} 34H${240 + i * 180}V150Z`, i % 2 ? E.mer : E.cyan) + p(`M${82 + i * 180} 150L${60 + i * 180 + 126} 56V150Z`, E.citron)).join("");
  return svg(w, h, pave(0, 0, w, h, E.papier) + rayons(600, 520, 1000, 36, E.citron, 0.5, Math.PI) + fondu(0, 0, w, 210, E.ciel, { g: 16, vers: "bas", max: 0.62 }) + toit + pave(60, 148, 1080, 14, E.encre) + pave(60, 162, 1080, sol - 162, E.rose) + fondu(60, 162, 1080, sol - 162, E.magenta, { g: 15, vers: "haut", max: 0.46 })
    + gens.map(([pz, gh, i]) => { const x = 128 + i * 189, c = [E.jaune, E.papier, E.cyan, E.jaune, E.papier, E.cyan][i]!; return pave(x - 74, 330, 148, sol - 330, c) + `<rect x="${x - 74}" y="330" width="148" height="${sol - 330}" fill="${trame(E.papier, 11, 2.6, 30)}"/>` + gars(i, pz, x, sol + 4, gh, i === 2 || i === 5 ? 1 : 0); }).join("")
    + pave(600 - (d.w * k) / 2 - 26, 176, d.w * k + 52, 92 * k + 48, E.papier) + pave(600 - (d.w * k) / 2 - 26, 176 + 92 * k + 48, d.w * k + 52, 7, E.encre) + pose(600 - (d.w * k) / 2, 198, inner(n), { s: k })
    + pave(0, sol, w, h - sol, E.encre) + trait(`M0 ${sol + 26}H${w}`, 6, E.cyan, "butt") + met(joueur(look, { pose: "joie", mine: "rire", numero: 6 }), 600, h - 2, 196, { bas: true }) + balle(600, 372, 38));
}
/** Les quatre images de l'histoire, 900 sur 480. */
export function histoireSix(i: number, look: Look): string {
  const w = 900, h = 480;
  if (i === 0) return svg(w, h, inner(L.terrain(w, h, 250, h)) + [["les-six-roles", 130, -4], ["la-remontee", 300, 3], ["le-coach", 620, -3], ["la-rotation", 780, 4]].map(([m, x, r]) => met(emblemeSix(String(m)), Number(x), 190, 128, { r: Number(r) })).join("") + met(joueur(look, { pose: "dos", numero: 6 }), 450, h + 8, 330, { bas: true }));
  if (i === 1) return svg(w, h, inner(L.tableau(w, h, 300, 540, 46, 300)) + [0, 1, 2].map((k) => trait(`M${400 + k * 170} 310Q${440 + k * 120} 200 ${420 + k * 160} 110`, 9, [E.papier, E.jaune, E.papier][k]!)).join("") + [[470, 150], [720, 220]].map(([x, y]) => trait(`M${x! - 18} ${y! - 18}l36 36m0 -36l-36 36`, 10, E.magenta)).join("") + met(joueur({ hair: 3, hairColor: 5, skin: 1, eyes: 1, mark: 3, outfit: 2 }, { pose: "montre" }), 190, h + 4, 420, { bas: true }) + met(joueur(look, { pose: "pret", numero: 6, gauche: true }), 760, h + 4, 250, { bas: true }));
  if (i === 2) return svg(w, h, inner(L.soleil(w, h, 200)) + trait("M210 190Q450 -60 690 170", 11, E.encre) + [[300, 92], [450, 44], [600, 84]].map(([x, y], k) => balle(x!, y!, 46 + k * 14)).join("") + met(joueur(look, { pose: "passe", numero: 6, mine: "rire" }), 190, h - 6, 350, { bas: true }) + gars(3, "frappe", 710, h - 30, 350, 0, { miroir: true }));
  return svg(w, h, inner(L.gradins(w, h)) + met(ETOILE, 450, 92, 130) + [1, 0, 4, 5, 2].map((k, j) => gars(k, "joie", [120, 270, 620, 770, 870][j]!, h - 6 - (j % 2) * 26, 270, 0, { mine: "rire" })).join("") + met(joueur(look, { pose: "joie", mine: "rire", numero: 6 }), 450, h - 4, 350, { bas: true }) + met(vague(E.magenta), 200, h - 20, 90) + met(vague(E.magenta), 650, h - 20, 90));
}
/** La dernière image d'une partie : le joueur, sa mine, et ceux qui l'entourent. 900 sur 420. */
export function finale(look: Look, won: boolean, code: string): string {
  const w = 900, h = 420, m = connu(code);
  return won
    ? svg(w, h, pave(0, 0, w, h, E.jaune) + rayons(450, 400, 900, 34, E.papier, 0.5, Math.PI) + passe(fondu(0, 0, 420, h, E.magenta, { g: 16, vers: "droite", max: 0.55 }) + fondu(480, 0, 420, h, E.cyan, { g: 16, vers: "gauche", max: 0.55 })) + Array.from({ length: 26 }, (_, i) => pose((i * 137) % w, (i * 71) % 260, pave(-7, -4, 14, 8, [E.cyan, E.magenta, E.encre, "#ffffff"][i % 4]!), { r: (i * 47) % 180 })).join("") + met(ecusson(m), 742, 138, 190, { r: 8 }) + gars(0, "joie", 170, h + 4, 290, 0, { mine: "rire" }) + gars(5, "joie", 300, h + 8, 262, 0, { mine: "rire" }) + gars(2, "joie", 620, h + 8, 262, 0, { mine: "rire" }) + met(joueur(look, { pose: "joie", mine: "rire", numero: 6 }), 450, h + 2, 376, { bas: true }))
    : svg(w, h, inner(L.banc(w, h, 330, 284)) + fondu(0, 0, w, 330, E.violet, { g: 17, vers: "bas", max: 0.4 }) + gars(1, "assis", 560, 378, 270) + gars(4, "montre", 190, 400, 300) + met(joueur(look, { pose: "assis", numero: 6, mine: "calme" }), 400, 384, 292, { bas: true }) + balle(712, 372, 66));
}
export { action };
