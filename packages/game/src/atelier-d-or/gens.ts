import { C, CLAIR, at, cell, disc, dot, line, petale, ring, shape, shine, spirale, svg, wire } from "./email";

/** Les artisans : des figurines émaillées, corps en cloche, grosse tête, deux grains pour les yeux. Cadre 100 × 128. */
export type Look = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const PEAU = [["#b87245", "#d4935f"], ["#8a5030", "#a9694a"], ["#dda274", "#f0c094"], ["#67391f", "#84502f"]] as const;
const CREPE = ["#3a1c4a", "#7a2e22", "#1d3f9e", "#c4531f", "#0e6f5c", "#5a3aa0"] as const;
const ROBE = [[C.cobalt, C.safran], [C.vermillon, C.ciel], [C.jade, C.rose], [C.prune, C.safran], [C.turquoise, C.vermillon]] as const;

const tete = "M50 20C69 20 78 33 78 48 78 65 66 76 50 76S22 65 22 48C22 33 31 20 50 20Z";
/** Coiffures : `d` derrière la tête, `v` devant. */
const COIFFE: ((c: string, k: string) => { d?: string; v: string })[] = [
  // nuage crépu, en bosses
  (c) => ({ d: shape("M18 52C4 48 6 32 17 30 14 15 30 6 40 13 47 2 66 3 69 13 84 9 94 23 84 33 96 40 92 54 82 55 82 30 64 22 50 22S18 30 18 52Z", c, { in: shine("M27 20C31 15 36 14 40 16M58 9C62 9 66 11 68 14", 2.4, 0.45) }), v: shape("M23 40C26 25 40 20 50 20S74 25 77 40C70 32 62 34 58 29 52 35 46 30 42 34 36 31 30 34 23 40Z", c, { w: 2 }) }),
  // deux longues nattes à perles
  (c, k) => ({ d: [-1, 1].map((s) => at(50, 0, shape("M26 42C36 50 36 62 33 72 36 82 34 92 30 99 24 92 22 82 25 72 20 62 19 50 26 42Z", c, { w: 2, in: line("M25 56 33 53M24 68 33 65M24 80 34 77", C.fil, 1.6) }) + disc(30, 101, 4.4, k, 1.8), { sx: s })).join(""), v: shape("M21 46C18 24 34 14 50 14S82 24 79 46C74 34 64 28 50 26 36 28 26 34 21 46Z", c, { in: line("M50 14V26", C.fil, 1.8) + shine("M30 26C34 21 38 19 43 18", 2.4, 0.4) }) }),
  // plateau droit
  (c) => ({ v: shape("M22 42 20 12C38 4 62 4 80 12L78 42C74 32 64 29 50 29S26 32 22 42Z", c, { in: line("M21 21C40 14 60 14 79 21", C.fil, 1.6) + shine("M28 14C34 11 40 10 46 10", 2.4, 0.45) }) }),
  // grand chignon en spirale
  (c) => ({ d: shape(ring(50, 7, 15), c, { in: wire(spirale(50, 7, 11, 1.6), 1.5) }), v: shape("M22 44C18 24 34 16 50 16S82 24 78 44C72 30 60 27 50 32 40 27 28 30 22 44Z", c, { in: shine("M31 26C35 22 39 20 44 20", 2.4, 0.4) }) }),
  // longs cheveux, raie de côté
  (c) => ({ d: shape("M20 44C12 66 14 84 20 98L38 92 62 92 80 98C86 84 88 66 80 44Z", c, { in: line("M26 62C24 74 25 84 28 92M74 62C76 74 75 84 72 92", C.fil, 1.6) }), v: shape("M20 52C14 26 32 13 52 13S86 28 80 52C78 40 70 32 58 30 46 30 30 32 20 52Z", c, { in: line("M58 30C50 24 44 18 42 14", C.fil, 1.6) + shine("M62 19C68 21 72 25 74 29", 2.4, 0.4) }) }),
  // foulard noué
  (c, k) => ({ d: shape("M76 26C88 14 96 20 92 30 98 36 90 44 80 40Z", k, { w: 2 }), v: shape("M20 42C16 20 34 10 52 10S84 20 80 42C70 30 56 27 44 29 34 30 26 34 20 42Z", k, { in: cell("M21 36C24 20 40 12 56 11L50 28C38 28 28 31 21 36Z", CLAIR[k] ?? k) + line("M56 11C52 17 50 23 50 28M70 15C70 22 72 29 77 35", C.fil, 1.8) + dot(66, 25, 3, c) + dot(38, 22, 3, c) }) }),
  // mèches en flammes
  (c) => ({ v: shape("M21 46C16 36 15 26 20 18 23 23 26 24 29 22 29 12 36 4 46 2 45 9 48 13 53 13 57 6 66 3 74 7 70 12 71 17 75 20 79 19 82 21 85 24 84 33 82 40 79 46 76 36 68 31 62 33 56 27 48 27 44 33 38 29 28 34 21 46Z", c, { in: line("M36 22C37 16 40 11 44 8M62 20C64 15 67 12 71 10", C.fil, 1.6) + shine("M24 30C24 27 25 25 26 24", 2, 0.45) }) }),
  // carré avec frange
  (c) => ({ d: shape("M18 44C14 60 16 72 20 80L34 76 66 76 80 80C84 72 86 60 82 44Z", c), v: shape("M19 56C12 26 32 13 50 13S88 26 81 56L75 40H25Z", c, { in: line("M38 40V24M50 40V22M62 40V24", C.fil, 1.6) + shine("M28 27C31 22 35 19 40 18", 2.4, 0.4) }) }),
];
const yeux = (k: number): string => { const e = (x: number) => [`<ellipse cx="${x}" cy="50" rx="4.200" ry="5.600" fill="${C.nuit}"/>` + dot(x + 1.3, 47.800, 1.5, "#fff"), line(`M${x - 5} 51C${x - 3} 46.500 ${x + 3} 46.500 ${x + 5} 51`, C.nuit, 3), dot(x, 50, 6.2, "#fff") + dot(x + 0.6, 50.400, 3.800, C.nuit) + dot(x + 1.8, 48.800, 1.2, "#fff"), `<ellipse cx="${x}" cy="50.500" rx="4.400" ry="4.400" fill="${C.nuit}"/>` + line(`M${x - 6} 45.500 ${x + 5} 44.500`, C.nuit, 2.4) + dot(x + 1.3, 49, 1.3, "#fff")][k % 4]!; return e(39) + e(61); };
const marque = (k: number) => ["", dot(31, 60, 4.6, C.corail) + dot(69, 60, 4.600, C.corail), [[33, 58], [37, 61], [32, 63], [67, 58], [63, 61], [68, 63]].map(([x, y]) => dot(x!, y!, 1.5, C.vermillon)).join(""), line("M30 57 36 62M30 62 36 57", C.safran, 2), disc(66, 61, 3.2, C.turquoise, 1.4)][k % 5]!;
export function artisanBody(l: Look, o: { chapeau?: string; humeur?: "joie" | "moue"; robe?: string } = {}): string {
  const [s, s2] = PEAU[l.skin % 4]!, [r0, k] = ROBE[l.outfit % 5]!, r = o.robe ?? r0, h = COIFFE[l.hair % 8]!(CREPE[l.hairColor % 6]!, k), bouche = o.humeur === "moue" ? "M44 67C47 63.500 53 63.500 56 67" : o.humeur === "joie" ? "M41 62C44 69 56 69 59 62Z" : "M44 64C47 67.500 53 67.500 56 64";
  return (o.chapeau && l.hair % 8 !== 1 && l.hair % 8 !== 4 && l.hair % 8 !== 7 ? "" : h.d ?? "")
    + shape("M42 72H58V86H42Z", s, { w: 1.8 })
    + shape("M50 80C72 80 82 92 86 126H14C18 92 28 80 50 80Z", r, { in: cell("M50 80C41 80 33 82 27 87 30 100 30 114 28 126H14C18 92 28 80 50 80Z", CLAIR[r] ?? r) + shape("M33 92H67L72 126H28Z", C.porcelaine, { w: 1.8 }) + cell("M35 94H45L42 126H30Z", "#ffffff") + disc(50, 110, 7, k, 1.8, dot(50, 110, 2.4, C.nuit)) })
    + shape("M33 83C40 92 60 92 67 83L70 90C60 100 40 100 30 90Z", k, { w: 2 })
    + shape(tete, s, { in: cell("M50 20C35 21 22 33 22 48 22 60 29 69 39 73 30 58 32 36 50 20Z", s2) })
    + marque(l.mark) + yeux(l.eyes) + line(bouche, C.nuit, 2.600) + (o.humeur === "joie" ? cell(bouche, C.nuit) + line("M45 63.500H55", "#fff", 2.2) : "") + line("M49 55 51 58", C.fil, 2)
    + (o.chapeau ?? h.v);
}
export const artisanSvg = (l: Look, o: Parameters<typeof artisanBody>[1] = {}) => svg(100, 140, artisanBody(l, o), { y: -12 });

/** Six clients au comptoir de La Commande impossible. */
const CHAPEAU = [
  // capitaine du bac
  shape("M20 32C20 12 80 12 80 32L84 38H16Z", C.porcelaine, { in: cell("M20 30H80V38H18Z", C.cobalt) + disc(50, 24, 6, C.safran, 1.6) }) + shape("M14 36C30 30 70 30 86 36 80 44 66 42 50 42S20 44 14 36Z", C.nuit, { w: 2 }),
  // astronome
  shape("M50-10 82 36C70 42 30 42 18 36Z", C.prune, { in: dot(44, 24, 2.400, C.safran) + dot(58, 30, 2, C.ciel) + dot(51, 10, 2, C.rose) + cell("M50-10 18 36C24 39 32 40 38 41Z", "#8d3e9a") }) + disc(50, -8, 5, C.safran, 1.8),
  // jardinière
  shape("M4 34C20 24 80 24 96 34 84 44 66 42 50 42S16 44 4 34Z", C.safran) + shape("M24 31C24 8 76 8 76 31 62 27 38 27 24 31Z", "#ffd25a", { in: line("M30 20H70M27 26H73", C.fil, 1.4) }) + [0, 1, 2, 3, 4].map((i) => shape(petale(72, 24, 3, 11, (i / 5) * 6.283, 0.62), C.vermillon, { w: 1.3 })).join("") + disc(72, 24, 3.600, C.porcelaine, 1.3),
  // cheffe ou chef de fanfare
  shape("M28 34 25-6H75L72 34C60 30 40 30 28 34Z", C.vermillon, { in: line("M27 12 50 20 73 12", C.safran, 3.400) + disc(50, 9, 5, C.safran, 1.6) }) + shape("M46-8C42-18 50-26 54-18 60-14 56-8 52-7Z", C.ciel, { w: 1.8 }) + shape("M20 34C34 28 66 28 80 34 72 42 28 42 20 34Z", C.nuit, { w: 2 }),
  // boulangerie
  shape("M28 34V18C12 14 18-8 34-3 40-16 62-16 67-3 84-7 88 15 72 18V34C58 30 42 30 28 34Z", "#ffffff", { in: line("M40 28V14M52 28V12M62 28V14", C.lilas2, 2.400) }),
  // plongée
  shape("M17 48C15 18 32 8 50 8S85 18 83 48L77 48C77 34 66 27 50 27S23 34 23 48Z", C.turquoise, { in: shine("M28 26C32 20 37 17 43 16", 2.600, 0.5) }) + line("M84 30C96 28 96 8 90-4", C.bord, 6.4) + line("M84 30C96 28 96 8 90-4", C.corail, 4) ,
];
const GENS: Look[] = [{ hair: 0, hairColor: 0, skin: 1, eyes: 3, mark: 0, outfit: 0 }, { hair: 4, hairColor: 5, skin: 2, eyes: 2, mark: 2, outfit: 3 }, { hair: 1, hairColor: 3, skin: 0, eyes: 1, mark: 1, outfit: 2 }, { hair: 6, hairColor: 1, skin: 3, eyes: 0, mark: 0, outfit: 1 }, { hair: 7, hairColor: 2, skin: 0, eyes: 2, mark: 4, outfit: 4 }, { hair: 2, hairColor: 4, skin: 2, eyes: 0, mark: 0, outfit: 4 }];
export const clientBody = (i: number, humeur?: "joie" | "moue") => { const k = ((i % 6) + 6) % 6; return artisanBody(GENS[k]!, { chapeau: CHAPEAU[k]!, humeur }); };
export const clientSvg = (i: number, humeur?: "joie" | "moue") => svg(108, 156, clientBody(i, humeur), { x: -4, y: -28 });

/** Les trois maîtres qui pèsent les œuvres : Dame Orfé, Maître Kolo, Petite Nacre. Cadre 120 × 150. */
export const MAITRES: readonly string[] = [
  // Dame Orfé : haute, une loupe d'or à l'œil, trois boules d'émail en chignon
  disc(60, -14, 9, C.safran, 2) + disc(60, 4, 14, C.ciel, 2, shine("M51 0C53-4 56-6 59-7", 2.4)) + disc(60, 28, 20, C.cobalt, 2.2, wire(spirale(60, 28, 14, 1.7), 1.8))
    + shape("M52 84H68V104H52Z", PEAU[1][0], { w: 2 }) + shape("M60 98C88 98 98 116 102 150H18C22 116 32 98 60 98Z", C.cobalt, { in: cell("M60 98C44 98 34 104 28 114 32 126 32 140 30 150H18C22 116 32 98 60 98Z", "#3f72ec") + wire(spirale(60, 128, 14, 2), 2.2) })
    + shape("M60 32C76 32 84 45 84 60 84 78 74 90 60 90S36 78 36 60C36 45 44 32 60 32Z", PEAU[1][0], { in: cell("M60 32C46 33 36 45 36 60 36 72 41 82 49 87 42 70 46 46 60 32Z", PEAU[1][1]) })
    + line("M43 62C46 58 51 58 54 62", C.nuit, 3) + dot(71, 62, 4.2, C.nuit) + dot(72.4, 60.4, 1.4, "#fff") + `<path d="${ring(71, 62, 10.5)}" fill="#fff" opacity=".22"/>` + wire(ring(71, 62, 10.5), 2.4) + wire("M81 66C88 74 90 86 86 98", 1.4) + line("M53 78C57 80 63 80 67 77", C.vermillon, 3.400) + line("M59 66 61 70", C.fil, 2) + shape("M38 44C46 34 74 34 82 44 76 50 44 50 38 44Z", C.safran, { w: 2 }),
  // Maître Kolo : large, moustache en volutes, bonnet qui fume comme un four
  shape("M60 92C96 92 110 116 112 150H8C10 116 24 92 60 92Z", C.vermillon, { in: cell("M60 92C36 92 22 102 15 118 20 130 20 142 18 150H8C10 116 24 92 60 92Z", "#ff6f55") + shape("M34 106H86L90 150H30Z", C.nuit, { w: 2 }) + disc(60, 130, 8, C.safran, 2) })
    + shape("M60 26C84 26 94 42 94 60 94 82 80 94 60 94S26 82 26 60C26 42 36 26 60 26Z", PEAU[3][0], { in: cell("M60 26C38 27 26 42 26 60 26 74 32 85 42 90 32 70 38 40 60 26Z", PEAU[3][1]) }) + dot(47, 56, 4, C.nuit) + dot(73, 56, 4, C.nuit) + dot(48.300, 54.400, 1.3, "#fff") + dot(74.300, 54.400, 1.3, "#fff") + shape("M55 58C50 66 54 70 60 70S70 66 65 58Z", PEAU[3][1], { w: 1.6 })
    + shape("M60 72C50 66 40 70 36 76 30 82 22 78 24 70 16 78 20 90 32 90 44 92 54 86 60 78 66 86 76 92 88 90 100 90 104 78 96 70 98 78 90 82 84 76 80 70 70 66 60 72Z", C.porcelaine, { w: 2 }) + line("M52 84C56 87 64 87 68 84", C.nuit, 2.400)
    + shape("M30 40 36 4C50-2 70-2 84 4L90 40C74 32 46 32 30 40Z", C.safran, { in: line("M34 18C50 12 70 12 86 18", C.fil, 2) + shape("M50 33C50 20 70 20 70 33 64 31 56 31 50 33Z", C.vermillon, { w: 1.800 }) }) + shape("M52-4C46-12 56-16 52-24 62-20 66-12 62-5Z", C.corail, { w: 1.800 }),
  // Petite Nacre : minuscule, sous une coquille trop grande
  shape("M60 104C80 104 88 122 92 150H28C32 122 40 104 60 104Z", C.jade, { in: cell("M60 104C48 104 41 110 36 120 38 132 38 142 37 150H28C32 122 40 104 60 104Z", "#3fbf99") + disc(60, 130, 6.5, C.rose, 1.8) })
    + shape("M60 48C74 48 82 60 82 74 82 92 72 102 60 102S38 92 38 74C38 60 46 48 60 48Z", PEAU[2][0], { in: cell("M60 48C48 49 38 60 38 74 38 86 43 95 50 99 44 82 48 60 60 48Z", PEAU[2][1]) }) + dot(51, 78, 5.400, "#fff") + dot(70, 78, 5.400, "#fff") + dot(51.600, 78.600, 3.600, C.nuit) + dot(70.600, 78.600, 3.600, C.nuit) + line("M55 90C58 93 63 93 66 90", C.nuit, 2.400) + dot(44, 87, 3.400, C.corail) + dot(77, 87, 3.400, C.corail)
    + shape("M60 64C34 64 14 74 8 66 2 34 28 8 60 8S118 34 112 66C106 74 86 64 60 64Z", C.rose, { in: [-2, -1, 0, 1, 2].map((i) => cell(`M60 64L${60 + i * 20 - 8} ${14 + Math.abs(i) * 7}H${60 + i * 20 + 6}Z`, "#ffd5de")).join("") + line("M60 64 20 24M60 64 40 12M60 64 60 8M60 64 80 12M60 64 100 24", C.fil, 1.800) }),
];
export const maitreSvg = (i: number) => svg(120, 178, MAITRES[i % 3]!, { y: -28 });
