/** Les objets du Hangar 6, tirés en aplats et en trames. */
import { E, fondu, inner, lettres, p, passe, pave, pose, rond, svg, trait, trame } from "./encre";
import { joueur, type Look, type Pose } from "./gens";

export const BALLON = svg(60, 60, rond(30, 30, 29, E.jaune) + `<clipPath id="b"><circle cx="30" cy="30" r="29"/></clipPath><g clip-path="url(#b)">${p("M30 30Q52 12 64 24V64H10Q40 60 30 30Z", trame(E.rouge, 6, 1.9))}${trait("M30 30Q14 18 6 2M30 30Q50 24 60 12M30 30Q28 48 38 62M18 20Q34 8 50 8M44 26Q54 38 50 56M29 40Q16 46 2 38", 3, E.encre)}</g>`);
export const ETOILE = svg(60, 60, p("M30 2L38 20L58 22L43 36L47 56L30 46L13 56L17 36L2 22L22 20Z", E.jaune) + p("M30 2L38 20L58 22L43 36L30 30Z", trame(E.rouge, 6, 1.8)));
/** L'ombre d'un ballon ou d'un joueur, au sol. */
export const OMBRE = svg(100, 24, `<ellipse cx="50" cy="12" rx="49" ry="11" fill="${trame(E.encre, 6, 2.3)}"/>`);
export const point = (c: string) => svg(20, 20, rond(10, 10, 10, c));
/** Deux mains levées : une garde, un contre. */
export const GARDE = svg(80, 60, [20, 60].map((x, k) => p(`M${x - 11} 14H${x + 11}V34L${x + 6} 44V60H${x - 6}V44L${x - 11} 34Z`, E.encre) + trait([-8, -2.700, 2.700, 8].map((q, i) => `M${x + q} 16V${[9, 4, 4, 8][i]}`).join(""), 5, E.encre) + trait(k ? `M${x - 10} 32L${x - 16} 22` : `M${x + 10} 32L${x + 16} 22`, 5, E.encre)).join(""));
export const EPINGLE = svg(24, 24, rond(12, 12, 11, E.rouge) + rond(9, 9, 3.5, "#fff"));

/** Une silhouette d'affiche : la même personne inventée pour chaque rôle, pas un élève. */
const FIGURES: readonly Look[] = [{ hair: 2, hairColor: 0, skin: 1, eyes: 1, mark: 0, outfit: 0 }, { hair: 5, hairColor: 1, skin: 0, eyes: 0, mark: 1, outfit: 1 }, { hair: 3, hairColor: 4, skin: 2, eyes: 3, mark: 4, outfit: 2 }, { hair: 0, hairColor: 2, skin: 0, eyes: 1, mark: 2, outfit: 3 }, { hair: 4, hairColor: 5, skin: 3, eyes: 0, mark: 0, outfit: 4 }, { hair: 6, hairColor: 3, skin: 1, eyes: 3, mark: 3, outfit: 1 }];
/** Une des six figures du Hangar, pour un banc ou une affiche. */
export const figurant = (k: number): Look => FIGURES[((k % 6) + 6) % 6]!;
/** Une figure sur une bulle de trame, avec le ballon où il faut. 200 sur 200. */
function figure(k: number, attitude: Pose, balle: readonly [number, number], fond: string, camp: 0 | 1 = 0): string {
  const j = inner(joueur(FIGURES[k % FIGURES.length]!, { pose: attitude, camp, numero: k + 1 }));
  return svg(200, 200, rond(100, 100, 92, fond) + `<circle cx="100" cy="100" r="92" fill="${trame(E.papier, 12, 2.6)}"/>` + pose(18, -3, j, { s: 0.78 }) + pose(balle[0], balle[1], pose(-15, -15, inner(BALLON), { s: 0.5 })));
}
const P: readonly (readonly [Pose, readonly [number, number], string])[] = [["sert", [60, 14], E.citron], ["plonge", [172, 156], E.ciel], ["passe", [98, 18], E.rose], ["bloque", [100, 10], E.ciel], ["releve", [150, 110], E.citron], ["frappe", [100, 8], E.rose]];
/** Les six postes, dans l'ordre du moteur : serveur, libéro, passeur, central, receveur, pointu. */
export const poste = (k: number) => figure(k, P[k]![0], P[k]![1], P[k]![2]);
const G: readonly (readonly [Pose, readonly [number, number], string])[] = [["releve", [150, 110], E.ciel], ["pret", [150, 60], E.citron], ["passe", [98, 18], E.rose], ["montre", [158, 44], E.citron], ["frappe", [100, 8], E.rose]];
/** Les cinq gestes d'une combinaison : réception, élan, passe, feinte, frappe. */
export const geste = (k: number) => figure((k + 2) % 6, G[k]![0], G[k]![1], G[k]![2]);
/** Les gestes de la ronde et de la remontée. */
export const action = (k: "frappe" | "bloc" | "relance" | "appui" | "attaque" | "defense" | "temps-mort") => ({ frappe: () => figure(3, "frappe", [100, 8], E.citron), bloc: () => figure(5, "bloque", [100, 10], E.ciel), relance: () => figure(1, "releve", [150, 110], E.ciel), appui: () => figure(2, "passe", [98, 18], E.rose), attaque: () => figure(0, "frappe", [100, 8], E.rose), defense: () => figure(4, "bloque", [100, 10], E.ciel), "temps-mort": () => svg(200, 200, rond(100, 100, 92, E.citron) + trait("M52 62H148M100 62V156", 30, E.encre, "butt") + trait("M52 62H148M100 62V156", 8, E.jaune, "butt")) })[k]();

/** Un demi-terrain vu de dessus, filet en bas, et le chemin du ballon. Ligne, diagonale, feinte, lob. */
export function jeu(k: number): string {
  const chemin = ["M40 168V44", "M40 168L158 44", "M40 168Q70 104 96 128", "M40 168Q60 10 150 74"][k]!, fin = [[40, 44], [158, 44], [96, 128], [150, 74]][k]!;
  return svg(200, 200, pave(16, 20, 168, 148, E.ciel) + fondu(16, 20, 168, 148, E.cyan, { g: 13, vers: "bas", max: 0.5 }) + trait("M16 20H184V168H16ZM16 118H184", 5, E.papier, "square") + pave(8, 166, 184, 9, E.encre) + trait(chemin, 9, E.magenta) + trait(chemin, 3, E.papier) + pose(fin[0]! - 21, fin[1]! - 21, inner(BALLON), { s: 0.7 }) + rond(40, 180, 9, E.rouge));
}
/** La courbe d'un service : flottant, coupé, canon. */
export const service = (k: number) => svg(200, 110, pave(0, 92, 200, 8, E.encre) + trait("M100 92V52", 6, E.encre) + trait(["M14 84Q40 10 74 34T134 28T186 84", "M14 84Q70 -34 128 30Q150 56 176 86", "M14 62L186 84"][k]!, 8, [E.cyan, E.violet, E.rouge][k]!) + pose([168, 158, 168][k]!, [64, 62, 62][k]!, inner(BALLON), { s: 0.5 }));

/** Le mur d'en face, vu de face : trois mains fermées, deux, ou un passage. */
export function mur(n: number, c: string = E.magenta): string {
  const main = (x: number, y: number) => trait(`M${x} 120V${y + 30}`, 15, "#8c5130") + p(`M${x - 14} ${y + 8}H${x + 14}V${y + 26}L${x + 7} ${y + 38}H${x - 7}L${x - 14} ${y + 26}Z`, "#8c5130") + trait([-10.500, -3.500, 3.500, 10.500].map((d, i) => `M${x + d} ${y + 10}V${y - [3, 9, 9, 4][i]!}`).join(""), 6.600, "#8c5130") + trait(`M${x + 12} ${y + 25}L${x + 20} ${y + 12}`, 6.600, "#8c5130") + trait(`M${x - 8} ${y + 24}Q${x} ${y + 18} ${x + 9} ${y + 24}`, 2, "#64341a") + trait(`M${x} 120V96`, 24, c, "butt");
  return svg(200, 120, (n === 2 ? [22, 60, 98, 136, 174] : n === 1 ? [22, 60, 174] : [22]).map((x, i) => main(x, 14 + (i % 2) * 8)).join("") + (n === 0 ? pose(104, 40, inner(ETOILE), { s: 0.9 }) : ""));
}
/** Le panneau que le guide montre dans son dos. Un dessin par signe, le même pour tout le monde. */
export function signe(k: string): string {
  const mot = (t: string, c: string = E.encre) => { const s = lettres(t, 56, { c, sous: E.jaune, penche: 0 }), w = Number(/width="([\d.]+)"/.exec(s)![1]); return pose(60 - w / 2, 34, inner(s)); }, barre = trait("M26 96L94 24", 9, E.rouge), bloc = (l: readonly (readonly [number, number])[]) => l.map(([x, w]) => pave(x, 52, w, 18, E.encre)).join("");
  const d: Record<string, () => string> = {
    courte: () => bloc([[44, 32]]) + trait("M28 42V80M92 42V80", 5, E.magenta), longue: () => bloc([[18, 84]]) + trait("M12 42V80M108 42V80", 5, E.cyan), voyelle: () => mot("A"), consonne: () => mot("B", E.magenta), chiffre: () => mot("7"), "sans-chiffre": () => mot("7", "#9aa4bf") + barre,
    grand: () => p("M60 20L96 62H74V100H46V62H24Z", E.cyan), petit: () => p("M60 100L96 58H74V20H46V58H24Z", E.magenta), pair: () => rond(38, 60, 15, E.encre) + rond(82, 60, 15, E.encre), impair: () => rond(60, 36, 14, E.encre) + rond(36, 78, 14, E.encre) + rond(84, 78, 14, E.encre),
    virgule: () => mot("1,5"), entier: () => mot("15") , "un-mot": () => bloc([[30, 60]]), "plusieurs-mots": () => bloc([[14, 24], [46, 20], [74, 32]]),
  };
  return svg(120, 150, pave(54, 112, 12, 38, E.encre) + pave(5, 7, 112, 112, E.jaune) + pave(0, 2, 112, 112, E.papier) + pose(-4, -2, (d[k] ?? d.courte)!()) + trait("M2 4H110V112H2Z", 4, E.encre, "square"));
}
/** La feuille d'énoncé, ou son dos pour celui qui ne doit pas la voir. */
export const feuille = (cachee: boolean) => svg(160, 200, pave(8, 8, 152, 192, E.voile) + pave(0, 0, 152, 192, cachee ? E.encre : "#ffffff") + (cachee ? `<rect width="152" height="192" fill="${trame(E.cyan, 12, 3.4)}"/>` + p("M30 96Q76 54 122 96Q76 138 30 96Z", E.papier) + rond(76, 96, 16, E.encre) + trait("M36 142L116 50", 10, E.rouge) : pave(14, 16, 62, 10, E.magenta) + [40, 56, 72, 88].map((y, i) => pave(14, y, [124, 110, 124, 72][i]!, 7, E.voile)).join("") + [112, 130, 148, 166].map((y, i) => rond(20, y + 4, 5, i === 1 ? E.cyan : E.voile) + pave(34, y, [80, 96, 64, 88][i]!, 8, E.voile)).join("")));
/** Un gradin de l'escalier de score, marches qui montent avec chaque point. `l` : les scores, du premier au dernier. */
export function escalier(l: readonly (readonly [number, number])[], cible: number, w: number, h: number): string {
  const n = Math.max(1, l.length - 1), X = (i: number) => (i / Math.max(n, 6)) * w, Y = (v: number) => h - (v / cible) * h, ligne = (k: 0 | 1) => l.map((s, i) => (i ? `H${X(i).toFixed(1)}V${Y(s[k]).toFixed(1)}` : `M0 ${Y(s[k]).toFixed(1)}`)).join(""), bout = X(l.length - 1);
  return svg(w + 8, h + 8, pose(4, 4, [0.25, 0.5, 0.75].map((q) => pave(0, h * q, w, 1.5, E.voile)).join("") + pave(0, -2, w, 4, E.jaune) + passe(p(`${ligne(1)}V${h}H0Z`, trame(E.magenta, 8, 2.4, 30))) + passe(p(`${ligne(0)}V${h}H0Z`, trame(E.cyan, 8, 2.6))) + trait(ligne(1), 6, E.magenta, "square") + trait(ligne(0), 6, E.cyan, "square") + rond(bout, Y(l.at(-1)![1]), 8, E.magenta) + rond(bout, Y(l.at(-1)![0]), 8, E.cyan)));
}
/** Où se trouve une place de la roue : les trois du filet en haut, le service en bas à gauche. */
export const anglePlace = (k: number) => ((k - 2) * Math.PI) / 3 - Math.PI / 2;
/** La roue des places : six secteurs, la mienne en jaune, les trois du filet plus foncées. */
export function roue(mienne: number | null, c: string, fonce: string): string {
  let d = ""; for (let k = 0; k < 6; k++) { const a = ((k - 2.5) * Math.PI) / 3 - Math.PI / 2 + 0.025, b = a + Math.PI / 3 - 0.05, q = (t: number, r: number) => `${(150 + Math.cos(t) * r).toFixed(1)} ${(150 + Math.sin(t) * r).toFixed(1)}`; d += p(`M${q(a, 62)}L${q(a, 146)}A146 146 0 0 1 ${q(b, 146)}L${q(b, 62)}A62 62 0 0 0 ${q(a, 62)}Z`, k === mienne ? E.jaune : k >= 1 && k <= 3 ? fonce : c); }
  return svg(300, 300, d + `<circle cx="150" cy="150" r="146" fill="${trame(E.papier, 15, 2.2)}"/>` + rond(150, 150, 54, E.encre));
}
/** Une affiche d'étape du championnat : la ville, la région, le pays. */
export const etape = (k: number, etat: "passee" | "ici" | "fermee") => svg(120, 160, pave(5, 5, 115, 155, E.voile) + pave(0, 0, 115, 155, etat === "fermee" ? "#c3cbdb" : [E.cyan, E.magenta, E.jaune][k]!) + `<rect width="115" height="155" fill="${trame(E.papier, 10, 2.4, 30)}"/>` + [
  p("M10 155V96H26V78H42V104H54V60H72V92H84V72H104V155Z", E.encre) + [[30, 86], [60, 70], [60, 84], [90, 82], [16, 108], [90, 104]].map(([x, y]) => pave(x!, y!, 7, 7, E.jaune)).join(""),
  p("M0 155V118L26 74L44 100L70 52L96 98L115 84V155Z", E.encre) + p("M70 52L58 74L68 70L76 78L84 74Z", E.papier) + trait("M0 142Q40 120 58 138T115 124", 7, E.cyan),
  rond(57, 92, 40, E.encre) + p("M57 58L66 80L90 82L71 96L78 120L57 106L36 120L43 96L24 82L48 80Z", E.magenta) + pave(0, 142, 115, 13, E.encre)][k]! + (etat === "passee" ? trait("M30 60L50 84L92 30", 13, E.papier) + trait("M30 60L50 84L92 30", 7, E.vert) : etat === "fermee" ? pave(0, 0, 115, 155, "#c3cbdb").replace("/>", ' opacity=".55"/>') : ""));
/** Une épaisseur de souffle : trois barres, pleines ou vides. */
export const souffle = (n: number) => svg(90, 30, [0, 1, 2].map((i) => p(`M${i * 30 + 6} 2H${i * 30 + 28}L${i * 30 + 22} 28H${i * 30}Z`, i < n ? (n === 1 ? E.rouge : E.jaune) : "#8b93ad")).join(""));
/** Le carnet : quatre colonnes, une par jeu, la plus haute est lue, la plus basse surprend. */
export function carnet(l: readonly number[], lu: readonly number[], c: string): string {
  const m = Math.max(4, ...l); return svg(200, 120, pave(5, 5, 195, 115, E.voile) + pave(0, 0, 195, 115, "#ffffff") + Array.from({ length: 9 }, (_, i) => rond(12 + i * 21, 6, 3.500, E.encre)).join("") + l.map((n, i) => { const h = Math.max(3, (n / m) * 76), x = 14 + i * 44, q = lu[i]! < 0 ? E.rouge : lu[i]! > 0 ? E.vert : c; return pave(x, 106 - h, 34, h, q) + (lu[i]! < 0 ? p(`M${x + 6} ${98 - h}Q${x + 17} ${88 - h} ${x + 28} ${98 - h}Q${x + 17} ${108 - h} ${x + 6} ${98 - h}Z`, E.encre) + rond(x + 17, 98 - h, 3, "#fff") : lu[i]! > 0 ? pose(x + 6, 82 - h, inner(ETOILE), { s: 0.36 }) : ""); }).join("")); }
/** Une paire de paumes levées : la vague d'une synchronisation. */
export const vague = (c: string) => svg(300, 60, p("M0 60V34Q25 6 50 30T100 30T150 30T200 30T250 30T300 30V60Z", c) + p("M0 60V46Q25 22 50 44T100 44T150 44T200 44T250 44T300 44V60Z", trame(E.papier, 9, 2.4)));
