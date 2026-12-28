import { E, aplat, courbe, estampe, filet, poser, rond, svg, trait, type P } from "./encre";

/** Un candidat de l'examen : le même combattant que dans l'arène, repeint à l'encre, en pied, avec l'écharpe de son équipe. */
export type Visage = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
export type Pose = "debout" | "course" | "victoire" | "assis";
const PEAU = [["#9a5f38", "#7a4727"], ["#74452b", "#57301c"], ["#b87a4b", "#955d35"], ["#573322", "#3d2216"]] as const;
const CHEVEUX = ["#25262f", "#f4ecd8", "#c9472a", "#e88a3a", "#41639c", "#3d7f63"] as const;
const TENUE = [["#3f5e7a", "#dfeadb"], ["#a9472c", "#f7eed6"], ["#3b6b55", "#e8c14a"], ["#e6d3a6", "#8a5a34"], ["#6b5c86", "#f7eed6"]] as const;
const c = (...p: number[]) => { const q: P[] = []; for (let i = 0; i < p.length; i += 2) q.push([p[i]!, p[i + 1]!]); return courbe(q); };

/** Coiffures : derrière la tête, puis devant. Tête ronde centrée en (60, 46), rayon 25. */
const COIFFURES: readonly [string, string][] = [
  // mèches au vent
  [c(38, 60, 26, 58, 32, 48, 20, 40, 33, 34, 28, 18, 45, 24, 52, 6, 62, 19, 80, 8, 80, 24, 98, 24, 88, 37, 102, 46, 87, 50, 90, 62, 78, 62), c(35, 44, 38, 28, 52, 20, 70, 20, 84, 32, 86, 45, 76, 36, 70, 44, 61, 33, 53, 44, 45, 35)],
  // longues tresses
  [c(36, 40, 34, 26, 48, 17, 60, 16, 74, 18, 86, 28, 86, 42, 91, 60, 88, 80, 93, 94, 82, 95, 80, 78, 78, 60, 42, 60, 40, 78, 38, 95, 27, 94, 32, 80, 29, 60), c(35, 44, 37, 27, 50, 19, 60, 27, 71, 19, 84, 28, 86, 44, 74, 34, 60, 30, 46, 34)],
  // grand rond
  [c(60, 0, 82, 5, 97, 20, 101, 40, 94, 58, 78, 66, 42, 66, 26, 58, 19, 40, 23, 20, 38, 5), c(35, 44, 40, 30, 60, 25, 80, 30, 85, 44, 72, 35, 60, 38, 48, 35)],
  // chignon haut
  [c(52, 20, 46, 10, 52, 0, 64, -2, 73, 5, 71, 16, 80, 24, 87, 40, 82, 58, 38, 58, 33, 40, 40, 24), c(35, 44, 37, 29, 52, 20, 70, 20, 83, 30, 85, 44, 78, 34, 60, 28, 42, 34)],
  // queue de côté
  [c(38, 58, 33, 40, 38, 24, 54, 17, 72, 18, 82, 24, 98, 14, 110, 26, 104, 44, 112, 58, 98, 66, 96, 46, 88, 38, 84, 58), c(35, 45, 36, 28, 50, 19, 68, 19, 84, 30, 86, 44, 70, 28, 56, 40, 44, 34)],
  // carré net
  [c(33, 66, 30, 44, 34, 24, 50, 15, 70, 15, 86, 24, 90, 44, 87, 66, 76, 68, 74, 56, 46, 56, 44, 68), "M34 44C33 28 44 18 60 18S87 28 86 44C80 45 76 44 74 40H46C44 44 40 45 34 44Z"],
  // deux houppes
  [c(40, 30, 30, 32, 18, 24, 18, 10, 30, 3, 42, 8, 48, 18, 72, 18, 78, 8, 90, 3, 102, 10, 102, 24, 90, 32, 80, 30, 86, 46, 80, 60, 40, 60, 34, 46), c(35, 44, 37, 29, 52, 20, 60, 29, 68, 20, 83, 29, 85, 44, 72, 35, 60, 33, 48, 35)],
  // foulard noué
  [c(36, 54, 33, 36, 42, 21, 60, 16, 78, 21, 87, 36, 86, 50, 98, 54, 106, 66, 94, 66, 86, 60, 78, 62, 42, 62), "M34 42C34 24 46 16 60 16S86 24 86 42C70 32 50 32 34 42Z"],
];
const MARQUES: readonly ((x: string) => string)[] = [
  () => "",
  () => aplat(`${rond(45, 56, 1.4)}${rond(49, 58.500, 1.4)}${rond(71, 58.500, 1.4)}${rond(75, 56, 1.4)}`, E.brun, 0.75),
  (x) => aplat("M52 54.500C57 52.500 63 52.500 68 54.500L67.500 58C63 56 57 56 52.500 58Z", x, 0.95),
  () => aplat(rond(60, 34.500, 2.6), E.kaki),
  () => estampe("M70 53 79 50.500 80 55.500 71 58Z", E.papier, 1.4) + filet("M73.500 53.500 75 56M76 52.500 77.500 55.500", 1),
];
const yeux = (k: number) => {
  const oeil = (x: number, s: 1 | -1) => (k === 2 ? filet(`M${x - 4.500} 49C${x - 2} 51.500 ${x + 2} 51.500 ${x + 4.500} 49`, 2.4) : aplat(rond(x, 48.500, k === 3 ? 3 : 3.7, k === 3 ? 4 : 5), E.encre) + aplat(rond(x + 1.2, 46.500, 1.3), E.blanc) + (k === 1 ? trait([[x - 5.500 * s, 41], [x, 42], [x + 5 * s, 44.500]], 2.6, E.encre, { a: 0.5, b: 0.4 }) : filet(`M${x - 4} ${40.500 - (s > 0 ? 0 : 0.5)}C${x - 1.500} 39 ${x + 1.500} 39 ${x + 4} 40.500`, 1.8)));
  return oeil(49.500, 1) + oeil(70.500, -1);
};
const bouche = (p: Pose) => (p === "victoire" ? estampe("M55 58C58 59 62 59 65 58C65 64 55 64 55 58Z", "#8f2f22", 1.6) : filet("M57 60C59 61.500 61 61.500 63 60", 1.8));

/** Le personnage entier, cadré sur 120 × 150, les pieds en (60, 146). */
export function candidat(l: Visage, pose: Pose = "debout", echarpe: string = E.kaki): string {
  const [peau, ombre] = PEAU[l.skin % 4]!, poil = CHEVEUX[l.hairColor % 6]!, [tenue, bord] = TENUE[l.outfit % 5]!, [dos, front] = COIFFURES[l.hair % 8]!, foulard = l.hair % 8 === 7;
  const jambe = (a: P, b: P, pied: number) => trait([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1], b], 13, E.encre, { a: 1, b: 0.95, brut: true }) + trait([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1], b], 8, bord, { a: 1, b: 1, brut: true }) + estampe(`M${b[0] - 6} ${b[1] - 1}H${b[0] + 5}C${b[0] + 6 + pied} ${b[1]} ${b[0] + 8 + pied} ${b[1] + 7} ${b[0] + 6 + pied} ${b[1] + 7}H${b[0] - 6}Z`, E.brun, 2.4);
  const bras = (p: readonly P[]) => trait(p, 13, E.encre, { a: 1, b: 0.9 }) + trait(p, 8, tenue, { a: 1, b: 0.85 }) + estampe(rond(p.at(-1)![0], p.at(-1)![1], 5.2), peau, 2.4);
  const bas = { debout: jambe([52, 116], [50, 138], 2) + jambe([68, 116], [70, 138], 2), victoire: jambe([52, 114], [44, 134], 1) + jambe([68, 114], [80, 136], 2), course: jambe([54, 114], [34, 126], 1) + jambe([66, 114], [84, 132], 3), assis: jambe([50, 122], [34, 136], 0) + jambe([70, 122], [84, 136], 2) }[pose];
  const derriere = pose === "victoire" ? bras([[44, 84], [30, 70], [22, 54]]) : pose === "course" ? bras([[46, 86], [32, 92], [20, 84]]) : bras([[45, 86], [36, 97], [35, 110]]);
  const devant = pose === "victoire" ? bras([[76, 84], [90, 70], [98, 54]]) : pose === "course" ? bras([[74, 86], [84, 98], [97, 94]]) : bras([[75, 86], [84, 97], [85, 110]]);
  const corpsT = c(46, 78, 60, 74, 74, 78, 78, 94, 81, 116, 70, 121, 60, 119, 50, 121, 39, 116, 42, 94);
  const pan = pose === "course" ? c(52, 78, 36, 76, 20, 80, 2, 72, 8, 84, 0, 94, 20, 92, 38, 88, 54, 86) : pose === "victoire" ? c(70, 79, 86, 86, 100, 82, 116, 90, 108, 97, 114, 106, 98, 100, 84, 98, 68, 87) : c(48, 80, 36, 88, 26, 86, 14, 94, 20, 101, 16, 112, 30, 106, 42, 100, 53, 88);
  return estampe(pan, echarpe, 2.8) + derriere + bas + estampe(corpsT, tenue, 3) + trait([[47, 80], [58, 92], [74, 99]], 5, bord, { a: 0.9, b: 0.6 }) + estampe("M41 103C52 107 68 107 79 103L80 110C68 114 52 114 40 110Z", bord, 2.2) + aplat("M56 104H64V120L60 117 56 120Z", echarpe)
    + (foulard ? "" : estampe(dos, poil, 3)) + (foulard ? estampe(dos, echarpe, 3) : "")
    + aplat("M54 66H66V80H54Z", ombre) + estampe(c(60, 21, 77, 26, 85, 42, 82, 58, 70, 69, 60, 72, 50, 69, 38, 58, 35, 42, 43, 26), peau, 3) + aplat("M82 40C83 58 70 70 60 71C70 65 77 54 76 38Z", ombre, 0.45)
    + estampe(rond(35.500, 50, 4, 5), peau, 2.4) + estampe(rond(84.500, 50, 4, 5), peau, 2.4) + yeux(l.eyes % 4) + aplat("M58 53.500 61.500 53 61 55.500Z", ombre) + bouche(pose) + MARQUES[l.mark % 5]!(bord) + estampe(front, foulard ? echarpe : poil, 2.6)
    + (foulard ? aplat(`${rond(48, 27, 1.8)}${rond(60, 24, 1.8)}${rond(72, 27, 1.8)}`, E.blanc, 0.85) : trait([[46, 27], [54, 23], [62, 22]], 3, E.blanc, { a: 0.2, b: 0.1, op: 0.35 }))
    + estampe(c(43, 77, 52, 73, 60, 74, 68, 73, 77, 77, 75, 86, 60, 89, 45, 86), echarpe, 2.8) + filet("M48 81C56 85 64 85 72 81", 1.5, E.encre, 0.5) + devant;
}
export const candidatSvg = (l: Visage, pose: Pose = "debout", echarpe?: string) => svg(124, 156, poser(2, 6, candidat(l, pose, echarpe)));
/** La tête seule, pour les listes. */
export const teteSvg = (l: Visage, echarpe?: string) => svg(96, 96, poser(-12, 6, candidat(l, "debout", echarpe)));

/** Écaille, le pangolin messager : il porte les parchemins, et s'enroule comme eux. */
export function pangolin(pose: "marche" | "roule" | "assis" = "assis"): string {
  const ec = (x: number, y: number, s: number, r = 0) => poser(x, y, estampe("M-9 0C-8-9 8-9 9 0C7 8 2 11 0 12C-2 11-7 8-9 0Z", "#c98d4a", 2), { s, r });
  if (pose === "roule") return estampe(rond(50, 52, 34, 33), "#a86f38", 3) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * 2 * Math.PI; return ec(50 + Math.cos(a) * 25, 52 + Math.sin(a) * 25, 1, (a * 180) / Math.PI + 90); }).join("") + [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 2 * Math.PI + 0.4; return ec(50 + Math.cos(a) * 11, 52 + Math.sin(a) * 11, 0.9, (a * 180) / Math.PI + 90); }).join("") + aplat(rond(50, 52, 4), E.encre);
  const queue = trait([[34, 78], [14, 86], [2, 78], [6, 66]], 17, E.encre, { a: 1, b: 0.35 }) + trait([[34, 78], [15, 85], [4, 77], [7, 68]], 11, "#a86f38", { a: 1, b: 0.2 });
  const tete = estampe(c(62, 30, 74, 24, 88, 30, 98, 42, 110, 50, 108, 55, 94, 54, 78, 52, 66, 46), "#e2bd8b", 3) + aplat(rond(86, 39, 2.8), E.encre) + aplat(rond(87, 38, 1), E.blanc) + aplat(rond(108, 52, 2.6), E.encre) + estampe("M66 30C66 22 74 20 77 26C76 32 70 35 66 30Z", "#c98d4a", 2) + filet("M92 50C96 52 100 52 103 51", 1.6);
  const corpsP = estampe(c(28, 74, 26, 52, 40, 34, 60, 28, 74, 40, 78, 60, 72, 82, 60, 92, 40, 92), "#a86f38", 3);
  const rang = [[40, 46], [54, 40], [66, 46], [34, 60], [48, 56], [62, 58], [36, 74], [50, 72], [63, 74]].map(([x, y]) => ec(x!, y!, 0.92, -8)).join("");
  const pattes = estampe("M42 88C40 96 38 100 34 102H50L52 90ZM62 88C62 96 62 100 60 102H76L72 86Z", "#e2bd8b", 2.6);
  return queue + pattes + corpsP + rang + tete + (pose === "assis" ? poser(58, 60, estampe("M0 4H40V22H0Z", E.papier, 2.6) + estampe("M-4 0H3V26H-4ZM37 0H44V26H37Z", E.bois, 2.4) + aplat("M16 4H24V22H16Z", E.kaki)) + estampe(rond(66, 74, 6, 5), "#e2bd8b", 2.4) : "");
}
export const pangolinSvg = (p?: Parameters<typeof pangolin>[0]) => svg(116, 112, poser(2, 4, pangolin(p)));

/** Les trois maîtres d'épreuve, en buste, cadrés sur 140 × 140. */
export function maitre(i: 0 | 1 | 2): string {
  const buste = (t: string, b: string) => estampe("M14 140C16 108 38 96 70 96S124 108 126 140Z", t, 3.4) + trait([[42, 100], [66, 124], [70, 140]], 9, b, { a: 0.8, b: 0.7 }) + trait([[98, 100], [76, 122], [70, 140]], 9, b, { a: 0.8, b: 0.7 });
  const face = (p: string, o: string) => aplat("M60 84H80V104H60Z", o) + estampe(c(70, 26, 90, 32, 99, 52, 95, 72, 82, 86, 70, 91, 58, 86, 45, 72, 41, 52, 50, 32), p, 3.2);
  if (i === 0) // Maître Nkolo : l'écrit. Vieux, longs sourcils, calebasse d'encre
    return buste("#3f5e7a", E.papier) + face("#74452b", "#57301c") + trait([[44, 48], [54, 43], [64, 47]], 7, E.blanc, { a: 0.3, b: 0.6 }) + trait([[44, 48], [36, 56], [32, 70]], 6, E.blanc, { a: 0.8, b: 0.1 }) + trait([[96, 48], [86, 43], [76, 47]], 7, E.blanc, { a: 0.3, b: 0.6 }) + trait([[96, 48], [104, 56], [108, 70]], 6, E.blanc, { a: 0.8, b: 0.1 }) + filet("M50 56C54 59 59 59 63 56M77 56C81 59 86 59 90 56", 3) + filet("M68 66 72 65", 2.4) + estampe(c(58, 74, 70, 77, 82, 74, 86, 90, 78, 110, 70, 122, 62, 110, 54, 90), E.blanc, 3) + filet("M64 86 67 108M76 86 73 108", 1.6, E.encre, 0.5) + estampe("M40 46C36 20 52 8 70 8S104 20 100 46C92 30 82 26 70 26S48 30 40 46Z", E.indigo, 3) + aplat(rond(70, 17, 4), E.kaki);
  if (i === 1) // Dame Yandé : la forêt. Cheveux tressés en couronne, feuille à l'oreille
    return estampe(c(70, 6, 96, 14, 108, 36, 104, 60, 108, 86, 92, 92, 48, 92, 32, 86, 36, 60, 32, 36, 44, 14), "#25262f", 3.4) + buste("#3b6b55", "#e8c14a") + face("#573322", "#3d2216") + aplat(rond(56, 56, 4.2, 5.4), E.encre) + aplat(rond(84, 56, 4.2, 5.4), E.encre) + aplat(rond(57.500, 54, 1.4) + rond(85.500, 54, 1.4), E.blanc) + trait([[47, 46], [56, 45], [64, 49]], 4) + trait([[93, 46], [84, 45], [76, 49]], 4) + filet("M62 74C67 78 74 78 79 73", 2.6) + trait([[82, 62], [88, 68], [90, 76]], 3, "#e8c14a") + estampe(c(41, 48, 44, 26, 60, 16, 84, 17, 97, 28, 99, 48, 86, 34, 70, 30, 54, 34), "#25262f", 3) + [0, 1, 2, 3, 4].map((k) => estampe(rond(44 + k * 13, 15 - Math.abs(k - 2) * -4, 8, 7), "#25262f", 2.6) + filet(`M${40 + k * 13} ${15 + Math.abs(k - 2) * 4}H${48 + k * 13}`, 1.6, E.kaki)).join("") + estampe("M100 44C116 36 122 22 120 12C106 16 98 28 100 44Z", E.tendre, 2.6) + filet("M102 40 116 18", 1.6);
  // Grand Bako : l'arène. Large, barbe courte, gong dans le dos
  return estampe(rond(70, 62, 62), "#e8c14a", 3.4) + filet(rond(70, 62, 50), 2.4, E.bois) + buste("#a9472c", E.lin) + estampe("M10 140C8 116 20 104 36 104L40 140ZM130 140C132 116 120 104 104 104L100 140Z", "#8a5a34", 3) + face("#9a5f38", "#7a4727") + estampe("M44 60C46 84 56 94 70 94S94 84 96 60C90 72 82 72 78 70C74 68 66 68 62 70C58 72 50 72 44 60Z", "#25262f", 3) + aplat("M62 78C67 76 73 76 78 78C74 83 66 83 62 78Z", E.blanc) + aplat(rond(57, 52, 3.6, 4), E.encre) + aplat(rond(83, 52, 3.6, 4), E.encre) + trait([[46, 42], [56, 42], [65, 47]], 6.500) + trait([[94, 42], [84, 42], [75, 47]], 6.500) + estampe("M42 40C42 26 52 20 70 20S98 26 98 40C88 32 52 32 42 40Z", "#25262f", 3) + estampe("M64 6C60 12 60 18 64 22H76C80 18 80 12 76 6 72 3 68 3 64 6Z", "#25262f", 3) + filet("M62 20H78", 3, E.kaki);
}
export const maitreSvg = (i: 0 | 1 | 2) => svg(144, 144, poser(2, 2, maitre(i)));
