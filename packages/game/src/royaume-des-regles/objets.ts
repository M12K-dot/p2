import type { royaume } from "@p2/pedagogy/client";
import { C, at, case8, ombre, p, planche, reflet, rond, svg, trait } from "./bois";

/** Les objets du royaume. 80 sur 80 sauf mention. Toutes les listes suivent l'ordre de celles du moteur. */
const S = (b: string) => svg(80, 84, b);
const CLE = "M40 8A17 17 0 0 1 45 41V46H57V56H45V62H54V72H36V41A17 17 0 0 1 40 8ZM40 17A8 8 0 1 0 40 33 8 8 0 0 0 40 17Z";
const clef = (c: string, h = 6) => `<g fill-rule="evenodd">${planche(CLE, c, h)}</g>`;
/** Cloche, plume, clé : les trois pièces du Jeu inconnu. */
export const PIECE = [
  S(rond(40, 70, 9, C.brique, 6) + planche("M40 6C46 6 47 11 46 14 60 18 60 34 62 48 63 54 70 56 70 62H10C10 56 17 54 18 48 20 34 20 18 34 14 33 11 34 6 40 6Z", C.mandarine, 7) + reflet("M28 26C25 32 25 40 24 46")),
  S(planche("M62 6C70 26 60 52 36 62L24 76 18 71 28 58C18 36 38 12 62 6Z", C.menthe, 6) + trait("M56 16C46 28 36 44 27 63", 3, C.lagon) + p("M52 40 64 38 58 47ZM44 50 56 49 49 55Z", C.lagon) + reflet("M34 38C36 30 42 22 48 18")),
  S(clef(C.citron) + reflet("M29 22C30 18 33 15 36 14")),
];
/** Lanterne : cage, flamme ou nuit. 70 sur 96. */
export const lanterne = (on: boolean, verre: string = C.citron) => svg(70, 96, trait("M35 4V14", 4, C.encre) + `<circle cx="35" cy="6" r="4" fill="none" stroke="${C.encre}" stroke-width="3"/>` + planche("M18 26 35 12 52 26Z", C.rose, 4) + p("M14 28H56L52 76H18Z", on ? verre : C.violet) + (on ? p("M35 36C46 48 46 58 42 65H28C24 58 26 48 35 36Z", C.ivoire) : p("M29 58H41V65H29Z", C.lilas)) + trait("M14 28 18 76M56 28 52 76M35 28V34", 3.5, C.encre) + planche("M12 76H58V82H12Z", C.rose, 6));
export const LANTERNE = { on: lanterne(true), off: lanterne(false) };

/** Tour, couronne, clé : les figures des cartes, en une seule teinte. */
const FIG = [
  (c: string) => p("M18 14H28V22H34V14H46V22H52V14H62V34L56 40V60L64 70H16L24 60V40L18 34Z", c),
  (c: string) => p("M14 62 10 24 26 40 40 12 54 40 70 24 66 62ZM14 66H66V73H14Z", c),
  (c: string) => `<path fill-rule="evenodd" d="${CLE}" fill="${c}"/>`,
];
export const TEINTES = [C.mandarine, C.lagune, C.violet, C.citron] as const;
/** Une carte de la porte : couleur, figure, nombre. 90 sur 122. */
export function carte(x: royaume.Carte): string {
  const bg = TEINTES[x.c]!, fg = x.c === 3 ? C.violet : C.ivoire, pos = [[[45, 57]], [[45, 32], [45, 82]], [[45, 26], [45, 57], [45, 88]], [[25, 34], [65, 34], [25, 80], [65, 80]]][x.n - 1]!, k = [0.86, 0.56, 0.4, 0.46][x.n - 1]!;
  return svg(90, 122, planche(case8(2, 2, 86, 110, 9), C.ivoire, 8) + p(case8(8, 8, 74, 98, 6), bg) + pos.map(([a, b]) => at(a! - 40 * k, b! - 42 * k, FIG[x.f]!(fg), { s: k })).join(""));
}
export const FIGURE = [0, 1, 2].map((k) => svg(80, 84, FIG[k]!(C.encre)));
/** Un trait seul, pour écrire une loi : une tache de couleur, une figure, un nombre. */
export const trait8 = (k: "c" | "f" | "n", v: number) => svg(60, 60, planche(case8(3, 3, 54, 50, 8), k === "c" ? TEINTES[v]! : C.ivoire, 5) + (k === "f" ? at(12, 9, FIG[v]!(C.violet), { s: 0.45 }) : k === "n" ? [[[20, 28], [40, 28]], [[30, 28]], [[30, 28]], [[18, 20], [42, 20], [30, 38]]][v]!.map(([x, y]) => rond(x!, y!, 5, C.violet)).join("") + (v === 2 ? trait("M18 44H42", 4, C.rose) : v === 3 ? trait("M18 10H42", 4, C.rose) : "") : ""));

/** La porte du château : fermée, ouverte, ou qui réfléchit. 240 sur 220. */
export function porte(ouverte: boolean): string {
  const pierre = [[38, 60], [70, 84], [36, 112], [192, 66], [170, 92], [196, 122], [60, 150], [180, 154], [34, 176], [200, 182]].map(([x, y]) => p(`M${x} ${y}h18v7h-18Z`, "#e0689a")).join(""), creneau = (x: number) => p(`M${x} 26h16v16h12v-16h16v16h12v-16h16v26h-72Z`, C.rose);
  return svg(240, 224, p("M20 52H92V212H20ZM148 52H220V212H148ZM92 74H148V212H92Z", C.ciel) + p("M80 52H92V212H80ZM208 52H220V212H208Z", "#e0689a") + pierre + creneau(20) + creneau(148) + p("M20 52H92V58H20ZM148 52H220V58H148Z", C.cerise) + p("M88 66H152V76H88Z", C.rose)
    + p("M88 212V134C88 96 152 96 152 134V212Z", C.encre) + (ouverte ? p("M96 212V136C96 108 144 108 144 136V212Z", C.citron) + p("M96 212 112 176H128L144 212Z", C.ambre) : "") + (ouverte ? [100, 112, 124, 136].map((x) => p(`M${x} 108h5v14l-2.5 5-2.5-5Z`, C.lagon)).join("") : [98, 110, 122, 134].map((x) => trait(`M${x + 4} 112V208`, 5, C.lagune, "butt")).join("") + [134, 158, 184].map((y) => trait(`M92 ${y}H148`, 5, C.lagune, "butt")).join(""))
    + rond(104, 90, 5, C.ivoire) + rond(136, 90, 5, C.ivoire) + rond(105, ouverte ? 91 : 89, 2.4, C.encre) + rond(135, ouverte ? 91 : 89, 2.4, C.encre) + trait(ouverte ? "M112 98C116 102 124 102 128 98" : "M113 100H127", 3, C.encre) + p("M54 26V4L78 11 54 18Z", C.lagune) + p("M182 26V4L206 11 182 18Z", C.mandarine) + trait("M54 28V3M182 28V3", 3, C.encre) + p("M10 210H230V220H10Z", C.cerise));
}
/** Cachet « passe » ou « renvoyée ». */
export const OUI = S(rond(40, 46, 34, C.lagon) + rond(40, 40, 34, C.lagune) + trait("M24 41 36 53 58 28", 9, C.ivoire)), NON = S(rond(40, 46, 34, "#8a1743") + rond(40, 40, 34, C.cerise) + trait("M27 27 53 53M53 27 27 53", 9, C.ivoire));
/** Parchemin du contrat. 220 sur 150. */
export const PARCHEMIN = svg(220, 158, p("M16 20H204V146H16Z", C.sable) + p("M16 14H204V138H16Z", C.ivoire) + planche("M6 10C6 2 214 2 214 10V22H6Z", C.rose, 5) + planche("M6 134H214V144C214 150 6 150 6 144Z", C.rose, 5) + rond(8, 16, 7, C.cerise, 10) + rond(212, 16, 7, C.cerise, 10));
export const SCEAU = S(p("M30 50 22 80 32 74 38 82 42 54ZM50 50 58 80 48 74 42 82 38 54Z", C.cerise) + planche("M40 8 48 14 58 13 61 23 69 29 66 39 69 49 60 54 56 63 46 61 37 65 30 58 20 56 19 46 12 39 18 30 17 20 27 17 32 9Z", C.rose, 5) + p("M28 48 26 28 34 36 40 24 46 36 54 28 52 48Z", C.citron));
/** Jeton : un pion de dames en bois, gravé d'une couronne ; couronne ; écu. */
export const jeton = (c: string) => svg(80, 60, p("M4 26V36C4 62 76 62 76 36V26Z", ombre(c)) + rond(40, 26, 36, c, 22) + rond(40, 27, 27, ombre(c), 16) + rond(40, 25.5, 26, c, 15) + p("M29 32 26 20 34 25 40 17 46 25 54 20 51 32Z", ombre(c)) + reflet("M12 21C16 13 25 9 33 7.5"));
export const JETON = [C.rose, C.lagune, C.citron, C.violet, C.mandarine].map(jeton);
export const ECU = S(rond(40, 47, 32, C.ambre) + rond(40, 40, 32, C.citron) + rond(40, 40, 24, C.ambre) + rond(40, 41, 23, C.citron) + p("M27 50 24 30 34 38 40 26 46 38 56 30 53 50Z", C.violet) + reflet("M16 32C18 24 24 17 31 14"));
export const COURONNE = S(planche("M12 60 8 22 24 38 40 10 56 38 72 22 68 60Z", C.citron, 7) + rond(8, 20, 5, C.rose) + rond(40, 8, 5, C.lagune) + rond(72, 20, 5, C.rose) + rond(28, 51, 3.5, C.violet) + rond(40, 51, 3.5, C.rose) + rond(52, 51, 3.5, C.violet) + reflet("M18 50 16 36"));
/** `cerne` : la même, bordée de noir, pour se lire sur le jaune de la victoire. */
export const ETOILE = { cerne: S(trait("M40 5 50 28 75 30 56 47 62 71 40 58 18 71 24 47 5 30 30 28Z", 7) + planche("M40 5 50 28 75 30 56 47 62 71 40 58 18 71 24 47 5 30 30 28Z", C.citron, 6) + reflet("M24 38C28 34 32 32 36 24")), on: S(planche("M40 5 50 28 75 30 56 47 62 71 40 58 18 71 24 47 5 30 30 28Z", C.citron, 6) + reflet("M24 38C28 34 32 32 36 24")), off: S(p("M40 5 50 28 75 30 56 47 62 71 40 58 18 71 24 47 5 30 30 28Z", C.encre, 0.22)) };
/** Une brique à tenons. 100 sur 52. */
export const brique = (c: string) => svg(100, 56, [14, 38, 62].map((x) => p(`M${x} 4h20v12h-20Z`, c) + p(`M${x + 14} 4h6v10h-6Z`, C.encre, 0.16)).join("") + planche("M2 12H98V44H2Z", c, 8) + p("M88 12H98V44H88Z", C.encre, 0.14) + reflet("M9 20V34"));
export const BRIQUE = [C.rose, C.lagune, C.citron, C.mandarine, C.lilas].map(brique);
/** Pièges du Créateur : aucun, sans indice, chaîne, foule. */
export const PIEGE = [
  S(planche("M14 40H66V52H14Z", C.menthe, 6)), S(planche("M40 8C56 8 64 18 64 30 64 42 52 46 48 56H32C28 46 16 42 16 30 16 18 24 8 40 8Z", C.ivoire, 4) + p("M32 60H48V70H32Z", C.lagon) + trait("M12 12 68 70", 8, C.cerise)),
  S(`<g fill="none" stroke-width="10"><ellipse cx="26" cy="46" rx="16" ry="12" stroke="${C.lagon}"/><ellipse cx="54" cy="46" rx="16" ry="12" stroke="${C.lagon}"/><ellipse cx="26" cy="40" rx="16" ry="12" stroke="${C.lagune}"/><ellipse cx="54" cy="40" rx="16" ry="12" stroke="${C.lagune}"/></g>`),
  S([[20, 34, C.mandarine], [60, 34, C.lagune], [40, 26, C.rose]].map(([x, y, c]) => p(`M${Number(x) - 15} 72C${Number(x) - 15} 54 ${Number(x) - 6} 54 ${x} 44 ${Number(x) + 6} 54 ${Number(x) + 15} 54 ${Number(x) + 15} 72Z`, String(c)) + rond(Number(x), Number(y), 12, C.ivoire)).join("")),
];
/** Charges : boulet, brouillard, escarpins, bandeau. */
export const CHARGE: Record<string, string> = {
  plomb: S(`<g fill="none" stroke="${C.lagon}" stroke-width="5"><ellipse cx="55" cy="27" rx="7" ry="5" transform="rotate(-45 55 27)"/><ellipse cx="63" cy="17" rx="7" ry="5" transform="rotate(-45 63 17)"/><circle cx="70" cy="8" r="6"/></g>` + rond(36, 52, 26, "#10052a") + rond(36, 48, 26, C.encre) + reflet("M20 40C22 32 28 28 34 27", 4)),
  brouillard: S([[12, 26, 44], [22, 42, 50], [8, 58, 46]].map(([x, y, w]) => `<rect x="${x}" y="${y! + 5}" width="${w}" height="13" rx="6.5" fill="#8262c9"/><rect x="${x}" y="${y}" width="${w}" height="13" rx="6.5" fill="${C.lilas}"/>`).join("")),
  sommet: S(planche("M8 60C20 58 24 42 44 24L58 12 70 24 62 40C66 48 64 58 64 66H56L54 48C44 54 36 66 26 68H8Z", C.rose, 5) + reflet("M34 42C38 36 42 32 48 28")),
  "sans-indice": S(planche("M6 30H74V50H6Z", C.violet, 6) + p("M74 32 80 22V44ZM74 46 80 60 68 56Z", C.violet) + trait("M22 40C26 44 32 44 35 40M46 40C50 44 55 44 58 40", 3, C.ivoire)),
};
/** Panache : une plume d'autruche. */
export const PANACHE = S(planche("M30 76C28 50 14 40 22 20 30 2 58 2 62 20 65 34 52 38 48 30 46 50 38 58 36 76Z", C.rose, 4) + trait("M33 74C34 52 30 34 40 16", 3, C.cerise));
/** Emblèmes des six maisons. */
const MAISON_D = ["M52 10A30 30 0 1 0 66 56 26 26 0 1 1 52 10Z", "M40 6 49 30 74 30 54 46 61 70 40 56 19 70 26 46 6 30 31 30Z", "M12 66C10 30 34 10 68 10 70 44 50 68 22 62L14 72Z", "M6 54C16 30 34 18 52 26 64 32 62 46 52 46 58 54 68 54 74 48 72 66 20 72 6 54Z", "M40 22A18 18 0 1 1 40 58 18 18 0 1 1 40 22ZM36 4H44V15H36ZM36 65H44V76H36ZM4 36H15V44H4ZM65 36H76V44H65ZM12 16 18 10 26 18 20 24ZM54 62 60 56 68 64 62 70ZM12 64 20 56 26 62 18 70ZM54 18 62 10 68 16 60 24Z", "M4 68 28 20 40 40 50 28 76 68Z"];
export const MAISON_C = [C.lilas, C.citron, C.menthe, C.lagune, C.mandarine, C.rose] as const;
export const MAISON = MAISON_D.map((d, k) => S(planche(d, MAISON_C[k]!, 6)));
/** Masque de la table des alliances. 100 sur 60, à poser sur les yeux d'un pion. */
export const MASQUE = svg(100, 62, planche("M6 12C24 6 40 14 50 18 60 14 76 6 94 12 98 34 84 50 68 48 58 46 54 38 50 34 46 38 42 46 32 48 16 50 2 34 6 12Z", C.violet, 5) + rond(30, 28, 9, C.ivoire, 6.5) + rond(70, 28, 9, C.ivoire, 6.5) + rond(50, 12, 5, C.citron));
/** Rouleau de règle, posé sur l'étal. 80 sur 84. L'icône dit ce qu'elle change. */
const ETAL_I: Record<string, string> = {
  ardu: p("M40 18 48 34 60 24 56 52H24L20 24 32 34Z", C.mandarine), doux: [26, 40, 54].map((x) => rond(x, 40, 6, C.lagune)).join(""), dernier: p("M40 18 58 38H47V54H33V38H22Z", C.lagune), matiere: p("M24 20H56V54L40 46 24 54Z", C.rose),
  cagnotte: rond(40, 42, 16, C.ambre, 13) + p("M32 24H48L45 32H35Z", C.ambre) + p("M34 40H46M40 34V48", C.ivoire) + trait("M34 41H46M40 35V47", 3, C.ivoire), elan: p("M20 24 38 38 20 52ZM40 24 58 38 40 52Z", C.rose), seul: rond(40, 27, 7, C.violet) + p("M28 54C28 42 34 40 40 34 46 40 52 42 52 54Z", C.violet), ensemble: rond(30, 28, 6, C.lagune) + rond(50, 28, 6, C.mandarine) + p("M19 54C20 42 26 40 30 34 34 40 40 42 40 54ZM40 54C40 42 46 40 50 34 54 40 60 42 61 54Z", C.lagon),
};
export const ROULEAU: Record<string, string> = Object.fromEntries(Object.entries(ETAL_I).map(([k, i]) => [k, S(p("M14 16H66V66H14Z", C.ivoire) + i + planche("M8 8C8 4 72 4 72 8V16H8Z", C.rose, 4) + planche("M8 62H72V70C72 74 8 74 8 70Z", C.rose, 4))]));
/** Une porte du couloir, avec sa garde. 150 sur 210. */
export const battant = (k: 0 | 1, o: "fermee" | "ouverte" | "murée" = "fermee") => { const c = k ? C.mandarine : C.lagune; return svg(150, 214, p("M8 208V78C8 6 142 6 142 78V208Z", C.violet) + (o === "ouverte" ? p("M22 208V82C22 24 128 24 128 82V208Z", C.citron) + p("M22 208 54 160H96L128 208Z", C.ambre) + p("M128 82V208L104 190V70C116 72 126 74 128 82Z", ombre(c)) : p("M22 208V82C22 24 128 24 128 82V208Z", c) + p("M75 40V208M75 40", c) + trait("M75 42V206", 4, ombre(c), "butt") + p("M22 120H128V128H22ZM22 176H128V184H22Z", ombre(c)) + rond(64, 152, 5, C.citron) + rond(86, 152, 5, C.citron) + (o === "murée" ? trait("M30 92 120 196M120 92 30 196", 10, C.encre) : "")) + rond(75, 22, 11, C.citron) + rond(75, 22, 5, C.violet)); };
/** Levier de la loi : socle, tige, boule. Trois positions. 90 sur 120. */
export const levier = (pos: number, c: string) => { const a = [-26, 0, 26][pos]!; return svg(90, 124, at(45, 88, trait("M0 0V-58", 9, C.encre) + rond(0, -60, 15, ombre(c)) + rond(0, -64, 15, c) + reflet("M-8 -68C-6 -73 -3 -75 1 -75"), { r: a }) + planche("M10 84C10 70 80 70 80 84V104H10Z", C.ivoire, 10) + [22, 45, 68].map((x, i) => rond(x, 96, 4, i === pos ? C.rose : C.sable)).join("")); };
export const LEVIER_C = [C.citron, C.mandarine, C.lagune, C.menthe, C.rose] as const;
export const LEVIER = Object.fromEntries(LEVIER_C.flatMap((c, k) => [0, 1, 2].map((q) => [`${k}-${q}`, levier(q, c)])));
/** Icônes des cinq articles. */
export const ARTICLE = [S(rond(40, 40, 26, C.citron) + trait("M34 30 42 24V56", 6, C.violet)), S(p("M16 14H38C40 14 40 16 40 18 40 16 40 14 42 14H64V64H42C40 64 40 66 40 68 40 66 40 64 38 64H16Z", C.mandarine) + trait("M40 18V64", 3, C.ivoire)), S(rond(40, 40, 27, C.lagune) + rond(40, 40, 12, C.ivoire) + trait("M22 22 30 30M58 22 50 30M22 58 30 50M58 58 50 50", 7, C.ivoire)), S(p("M40 10C56 10 62 20 62 30 62 42 52 46 48 56H32C28 46 18 42 18 30 18 20 24 10 40 10ZM32 60H48V70H32Z", C.lagon)), S(`<g fill="none" stroke-width="8"><circle cx="29" cy="40" r="18" stroke="${C.lagune}"/><circle cx="51" cy="40" r="18" stroke="${C.mandarine}"/><path d="M40 26A18 18 0 0 1 47 40" stroke="${C.lagune}"/></g>`)];
/** Les vingt-quatre mondes, par famille de changement : un morceau de monde sur son socle. 120 sur 120. */
const GLOBE = (i: string, c: string = C.lagune) => svg(120, 126, rond(60, 104, 34, C.encre, 8) + p("M40 90H80L90 106H30Z", C.violet) + rond(60, 56, 44, ombre(c)) + rond(60, 52, 44, c) + i + reflet("M26 44C28 30 36 20 46 16", 4));
export const MONDE: string[] = [
  GLOBE(p("M16 52H104C104 76 84 96 60 96S16 76 16 52Z", C.lagon) + p("M44 70H70L76 84 60 92 40 86Z", C.ivoire)), GLOBE(rond(60, 30, 10, C.citron) + trait("M60 48V74M48 64 60 76 72 64", 6, C.ivoire), C.violet), GLOBE(p("M30 44 46 44 60 30V76L46 62H30Z", C.ivoire) + trait("M70 42C76 48 76 58 70 64M82 34C92 46 92 60 82 72", 5, C.citron), C.mandarine), GLOBE(p("M60 8A44 44 0 0 1 60 96Z", C.encre) + rond(38, 48, 11, C.citron) + rond(80, 48, 4, C.ivoire) + rond(90, 64, 3, C.ivoire)),
  GLOBE(p("M30 34C40 24 54 30 52 42S36 60 30 54ZM66 56C80 50 92 60 84 74S64 74 66 56Z", C.menthe) + trait("M60 0V104", 5, C.encre)), GLOBE(p("M42 26V84H36V26Z", C.encre) + p("M42 26H58V54H42Z", "#0a7f46") + p("M58 26H72V54H58Z", "#d8232f") + p("M72 26H88V54H72Z", C.citron) + p("M65 33 67 38 72 38 68 41.5 69.5 47 65 43.5 60.5 47 62 41.5 58 38 63 38Z", C.citron), C.ciel), GLOBE(p("M24 34C40 28 54 32 60 40 66 32 80 28 96 34V74C80 68 66 72 60 80 54 72 40 68 24 74Z", C.ivoire) + trait("M60 40V78M34 46 50 48M34 56 50 58M70 48 86 46M70 58 86 56", 3, C.violet), C.mandarine), GLOBE(p("M32 60C32 34 88 34 88 60V66H32Z", C.encre) + p("M24 64H96V72H24Z", C.lagon), C.sable),
  GLOBE(`<circle cx="60" cy="52" r="28" fill="none" stroke="${C.ivoire}" stroke-width="6"/>` + trait("M60 52H88M60 52V24", 6, C.citron), C.rose), GLOBE([0, 1, 2, 3, 4, 5, 6, 7].map((k) => rond(33 + (k % 4) * 18, 42 + Math.floor(k / 4) * 20, 6.5, k === 7 ? C.rose : C.citron)).join(""), C.violet), GLOBE(trait("M38 36V60M26 48H50", 8, C.citron) + trait("M72 48 92 68M92 48 72 68", 8, C.ivoire), C.lagon), GLOBE(p("M34 48H86V74C86 82 34 82 34 74Z", C.encre) + trait("M46 40C42 32 50 30 46 20M60 40C56 32 64 30 60 20M74 40C70 32 78 30 74 20", 4.5, C.ivoire), C.mandarine),
  GLOBE(p("M54 22H66L70 34H50ZM55 36H65L62 82 60 88 58 82Z", C.ivoire) + p("M62 36H65L62 82 60 88Z", C.sable), C.lagon), GLOBE(rond(60, 34, 9, C.encre) + rond(60, 60, 14, C.mandarine, 19) + trait("M60 42V80M46 54 34 46M74 54 86 46M46 66 34 74M74 66 86 74", 4, C.encre) + trait("M28 22 92 86", 7, C.ivoire), C.menthe), GLOBE(p("M60 84C20 56 30 26 46 26 56 26 60 36 60 38 60 36 64 26 74 26 90 26 100 56 60 84Z", C.ivoire), C.cerise), GLOBE(p("M70 30C44 24 40 48 60 50 80 54 78 78 48 74", "none") + trait("M74 36C62 24 40 32 46 44 52 54 76 48 76 62 76 78 48 78 42 66", 8, C.ivoire) + trait("M26 24 96 82", 6, C.citron), C.violet),
  GLOBE(p("M22 28H98V66H64L48 82V66H22Z", C.ivoire) + trait("M36 42H70M36 53H84", 5, C.lagune), C.rose), GLOBE(p("M26 58C26 36 94 36 94 58V74H26Z", C.sable) + trait("M42 50 48 62M58 47 64 60M74 48 80 60", 5, C.brique), C.mandarine), GLOBE(p("M30 48H90V84H30Z", C.ivoire) + p("M48 46H72V54H48Z", C.encre) + p("M50 20H70V50H50Z", C.citron), C.lagune), GLOBE(p("M26 30H78V60H52L40 72V60H26Z", C.ivoire) + trait("M42 45 50 53 66 38", 6, C.lagune), C.violet),
  GLOBE([0, 1, 2, 3].map((k) => p(`M${28 + k * 17} 42h13v20h-13Z`, k % 2 ? C.citron : C.ivoire)).join(""), C.encre), GLOBE(trait("M24 52H42M78 52H96", 6, C.mandarine) + p("M44 36H58V68H44ZM64 42H72V62H64Z", C.encre) + trait("M34 30 86 78", 6, C.ivoire), C.menthe), GLOBE(trait("M34 66 46 34 58 66M38 56H54", 7, C.ivoire) + trait("M68 34V66H84V52H68", 7, C.ivoire) + trait("M28 74 60 26", 6, C.rose), C.lagon), GLOBE(p("M16 58C28 50 34 66 46 58S64 66 76 58 92 66 104 56C102 80 84 96 60 96S18 82 16 58Z", C.lagon) + p("M62 56V24L84 46 62 46Z", C.ivoire) + p("M46 60H84L78 70H52Z", C.brique)),
];
/** Graine de songo. */
export const GRAINE = svg(26, 24, rond(13, 13, 10, "#8a8264", 9) + rond(13, 11, 10, "#d5cfb0", 9) + reflet("M7 9C8 6 10 5 12 4.5", 2));
/** Drapeau d'épreuve. 70 sur 90. */
export const drapeau = (c: string, etat: "gagne" | "encours" | "avenir") => svg(74, 96, p("M10 4H16V92H10Z", C.encre) + planche("M16 8H68L58 26 68 44H16Z", etat === "avenir" ? C.lilas : c, 5) + p("M4 88H24V94H4Z", C.encre));
export const DRAPEAU_C = [C.lagune, C.mandarine, C.citron, C.violet, C.rose] as const;
export const SABLIER = S(planche("M16 8H64V16H16Z", C.rose, 4) + p("M22 20H58C58 34 46 38 44 44 46 50 58 54 58 68H22C22 54 34 50 36 44 34 38 22 34 22 20Z", C.ivoire) + p("M28 28H52L40 42ZM28 66C30 56 50 56 52 66Z", C.citron) + planche("M16 66H64V74H16Z", C.rose, 4));
