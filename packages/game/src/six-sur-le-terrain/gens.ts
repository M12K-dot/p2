/**
 * Les joueurs du Hangar 6. Un squelette de treize points par pose, habillé en aplats : membres longs, grandes mains,
 * maillot à numéro. On reconnaît chacun à ses cheveux et à sa peau ; l'équipe est une encre.
 */
import { E, inner, lettres, p, pose, rond, svg, trait, trame } from "./encre";

/** Même structure que les combattants de l'arène : un élève garde son visage d'un univers à l'autre. */
export type Look = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
type P = readonly [number, number];
/** Dans une boîte de 200 sur 260, pieds vers 250. Tête, cou, bassin, puis gauche et droite : coude, main, genou, pied. */
type Os = { t: P; c: P; b: P; cg: P; mg: P; cd: P; md: P; gg: P; pg: P; gd: P; pd: P };
export const POSES = {
  attend: { t: [104, 62], c: [101, 88], b: [96, 150], cg: [72, 122], mg: [84, 152], cd: [130, 120], md: [122, 150], gg: [78, 192], pg: [70, 246], gd: [118, 190], pd: [124, 246] },
  pret: { t: [112, 92], c: [104, 114], b: [82, 168], cg: [88, 148], mg: [122, 168], cd: [124, 142], md: [146, 160], gg: [66, 204], pg: [60, 248], gd: [112, 206], pd: [122, 248] },
  sert: { t: [96, 78], c: [94, 103], b: [92, 164], cg: [66, 76], mg: [50, 42], cd: [126, 82], md: [140, 44], gg: [70, 204], pg: [52, 246], gd: [112, 206], pd: [128, 246] },
  passe: { t: [98, 92], c: [98, 116], b: [92, 172], cg: [74, 88], mg: [86, 54], cd: [124, 88], md: [114, 54], gg: [72, 208], pg: [64, 248], gd: [116, 208], pd: [122, 248] },
  releve: { t: [122, 110], c: [108, 128], b: [74, 172], cg: [122, 156], mg: [156, 168], cd: [132, 148], md: [160, 164], gg: [62, 210], pg: [40, 248], gd: [112, 212], pd: [104, 248] },
  plonge: { t: [150, 190], c: [128, 196], b: [72, 208], cg: [156, 218], mg: [188, 226], cd: [152, 226], md: [184, 236], gg: [36, 222], pg: [6, 210], gd: [44, 236], pd: [10, 242] },
  frappe: { t: [104, 62], c: [98, 86], b: [84, 146], cg: [124, 74], mg: [150, 66], cd: [74, 56], md: [96, 22], gg: [60, 176], pg: [30, 198], gd: [104, 184], pd: [78, 222] },
  bloque: { t: [100, 84], c: [100, 108], b: [100, 168], cg: [76, 70], mg: [78, 22], cd: [124, 70], md: [122, 22], gg: [88, 208], pg: [84, 246], gd: [112, 208], pd: [116, 246] },
  joie: { t: [104, 60], c: [101, 85], b: [98, 146], cg: [66, 62], mg: [48, 24], cd: [138, 64], md: [156, 28], gg: [72, 176], pg: [84, 218], gd: [124, 182], pd: [134, 232] },
  genou: { t: [108, 126], c: [100, 146], b: [82, 196], cg: [76, 184], mg: [88, 220], cd: [128, 178], md: [124, 212], gg: [60, 236], pg: [22, 244], gd: [122, 206], pd: [120, 246] },
  assis: { t: [100, 96], c: [98, 120], b: [90, 178], cg: [72, 152], mg: [98, 176], cd: [126, 150], md: [124, 178], gg: [120, 184], pg: [116, 244], gd: [138, 186], pd: [142, 246] },
  montre: { t: [96, 62], c: [96, 87], b: [94, 150], cg: [70, 118], mg: [82, 146], cd: [132, 92], md: [170, 74], gg: [78, 192], pg: [72, 246], gd: [112, 192], pd: [118, 246] },
  dos: { t: [100, 66], c: [100, 92], b: [100, 156], cg: [66, 118], mg: [58, 146], cd: [138, 76], md: [150, 38], gg: [84, 200], pg: [76, 248], gd: [118, 200], pd: [126, 248] },
} as const satisfies Record<string, Os>;
export type Pose = keyof typeof POSES;
export type Mine = "calme" | "rire" | "peine";

const PEAU = [["#6a3a22", "#45220f"], ["#8c5130", "#64341a"], ["#b67442", "#8c5130"], ["#dda672", "#b67442"]] as const;
const CRIN = [E.encre, "#a4260f", E.jaune, "#0d6b46", "#5a2ba0", "#ffffff"] as const;
const CRIN_OMBRE = [E.violet, "#5f1206", "#d79a00", "#063f28", "#331468", "#b9c6da"] as const;
export type Camp = 0 | 1;
/** L'encre du maillot, son ombre, et celle du numéro. */
export const MAILLOT: Readonly<Record<Camp, readonly [string, string, string]>> = { 0: [E.cyan, E.violet, E.papier], 1: [E.magenta, E.encre, E.papier] };

/** La tête, centrée, tournée de trois quarts vers la droite. Vingt-deux de rayon environ. */
function tete(l: Look, mine: Mine, dos = false): string {
  const [peau, creux] = PEAU[l.skin % 4]!, a = CRIN[l.hairColor % 6]!, b = CRIN_OMBRE[l.hairColor % 6]!;
  const crane = p("M-15 -14L-4 -22L10 -21L18 -11L18 2L21 7L17 9L16 17L6 23L-6 20L-15 8Z", peau) + p("M-15 -14L-9 -18L-6 4L0 20L-6 20L-15 8Z", creux) + p("M-16 -1L-20 0L-18 9L-13 9Z", creux);
  const h: ((n: 0 | 1) => string)[] = [
    // crête
    (n) => (n ? p("M-16 -12L-12 -20L-16 -34L-4 -28L4 -42L9 -28L22 -32L17 -19L19 -12L8 -17L-6 -15Z", a) + trait("M-3 -19L4 -34M8 -20L14 -28", 2, b) : p("M-17 4L-24 -4L-18 -14L-10 -12Z", a)),
    // longs, qui volent
    (n) => (n ? p("M-16 -8Q-16 -27 4 -27Q20 -26 20 -10Q8 -20 -2 -17Q-10 -14 -16 -8Z", a) : p("M-12 -20Q-34 -16 -40 4Q-46 18 -58 20Q-44 30 -32 20Q-34 30 -42 34Q-22 36 -14 14Z", a) + trait("M-34 2Q-38 14 -46 18", 2.4, b)),
    // boule
    (n) => (n ? p("M-17 -6Q-16 -20 2 -21Q18 -20 20 -9Q8 -16 -2 -14Q-10 -13 -17 -6Z", a) : rond(-1, -14, 27, a) + `<circle cx="-1" cy="-14" r="27" fill="${trame(b, 6, 1.7)}"/>`),
    // chignon
    (n) => (n ? p("M-17 -6Q-16 -24 3 -25Q19 -23 19 -11Q6 -18 -4 -14Q-12 -11 -17 -6Z", a) : rond(-12, -31, 11, a) + trait("M-20 -32Q-12 -38 -4 -32", 2.4, b) + p("M-18 -4L-14 -24L4 -26L6 -14Z", a)),
    // carré
    (n) => (n ? p("M-17 -14L-6 -26H10L21 -16V-6H12L11 -11L4 -6L1 -12L-7 -5L-10 4L-17 4Z", a) : p("M-20 -16L-8 -26V16L-22 14Z", a) + trait("M-16 -10V12", 2.2, b)),
    // tresses
    (n) => (n ? p("M-17 -7Q-15 -24 3 -25Q19 -24 19 -10Q10 -19 1 -17Q-10 -15 -17 -7Z", a) + trait("M-9 -20L-4 -14M0 -23L4 -16M8 -23L11 -16", 1.800, b) : [-1, 0, 1].map((k) => trait(`M-15 ${-4 + k * 6}Q-28 ${4 + k * 9} -32 ${20 + k * 9}`, 6.500, a) + rond(-32, 21 + k * 9, 3.400, E.jaune)).join("")),
    // rasé
    (n) => (n ? p("M-16 -6L-15 -14L-4 -23L10 -22L19 -11L10 -14L-4 -13Z", a) + p("M-16 -6L-15 -14L-4 -23L10 -22L19 -11L10 -14L-4 -13Z", trame(b, 4, 1.1)) : ""),
    // mèche
    (n) => (n ? p("M-17 -4L-16 -20L2 -30L20 -24L24 -10L15 -14L12 0L6 -10L-4 -9L-10 2Z", a) + trait("M6 -25Q13 -18 12 -8", 2, b) : p("M-20 2L-22 -14L-10 -22L-10 10Z", a)),
  ];
  if (dos) return h[l.hair % 8]!(0) + p("M-16 -14L-6 -24H8L17 -14V8L8 21H-7L-16 8Z", a) + p("M-16 -14L-6 -24H-2L-6 8L0 21H-7L-16 8Z", trame(b, 5, 1.6)) + p("M-10 14H10L8 24H-8Z", peau);
  const yeux = [trait("M2 -3L4.500 -3M12 -4L14.500 -4", 4.500, E.encre) + trait("M-2 -9L7 -9.500M10 -10L17 -10", 2.400, E.encre), p("M-1 -6H7V1H1ZM10 -7H17L16 0H10Z", "#fff") + rond(4, -2.500, 2.500, E.encre) + rond(13.500, -3.500, 2.400, E.encre) + trait("M-2 -8L7 -8.500M10 -9L17 -10.500", 2, E.encre), trait("M-1 -2Q3.500 -6 7 -2M10.500 -3Q14 -7 17 -3.500", 2.600, E.encre), p("M-2 -7L8 -5L7 -1L1 -1ZM10 -5L18 -8L17 -2L11 -1Z", "#fff") + rond(5, -3.300, 2, E.encre) + rond(13, -3.800, 2, E.encre) + trait("M-3 -8.500L8 -5.500M10 -5.500L18 -9", 2.400, E.encre)][l.eyes % 4]!;
  const bouche = mine === "rire" ? p("M3 9L15 7L12 15L6 15Z", "#fff") : mine === "peine" ? trait("M4 14Q9 9 14 12.500", 2.400, E.encre) : trait("M4.500 12L13 11", 2.400, E.encre);
  const marque = ["", p("M-15 -15L19 -17L19 -11L-16 -8Z", E.jaune) + p("M-16 -12L-27 -5L-21 -3L-25 4L-14 -5Z", E.jaune), trait("M-2 4L5 3M-1 8L4 7", 1.800, "#fff"), `<circle cx="3.500" cy="-2.500" r="6" fill="none" stroke="${E.encre}" stroke-width="2.200"/><circle cx="14" cy="-3.500" r="5.500" fill="none" stroke="${E.encre}" stroke-width="2.200"/>` + trait("M-14 -2L-2 -3", 2, E.encre), rond(-17, 9, 2.600, E.jaune)][l.mark % 5]!;
  return h[l.hair % 8]!(0) + crane + yeux + bouche + p("M8 0L12 5L8 6Z", creux) + h[l.hair % 8]!(1) + marque;
}
const ligne = (...l: P[]) => `M${l.map(([x, y]) => `${x} ${y}`).join("L")}`;
const vers = (a: P, b: P, d: number): P => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [a[0] + (x / n) * d, a[1] + (y / n) * d]; };
const cote = (a: P, b: P, d: number): P => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [(-y / n) * d, (x / n) * d]; };
const plus = (a: P, b: P): P => [Math.round((a[0] + b[0]) * 10) / 10, Math.round((a[1] + b[1]) * 10) / 10];

/** Une chaussure, du talon vers la pointe. */
const chaussure = ([x, y]: P, sens: number, c: string) => pose(x, y, p("M-8 -7L4 -7L17 2L17 6H-9Z", "#fff") + p("M-9 3H17V7H-9Z", c), { sx: sens });
export type Tenue = { camp?: Camp; numero?: number; pose?: Pose; mine?: Mine; gauche?: boolean; eteint?: boolean; dos?: boolean };
/** Un joueur en pied, 200 sur 260. */
export function joueur(l: Look, o: Tenue = {}): string {
  const os: Os = POSES[o.pose ?? "attend"], dos = o.dos ?? o.pose === "dos", [peau, creux] = PEAU[l.skin % 4]!, [drap, ombre, clair] = o.eteint ? ["#8b93ad", "#565d7d", E.papier] : MAILLOT[o.camp ?? 0], k = l.outfit % 5, short = o.eteint ? "#565d7d" : E.encre, bande = [E.jaune, "#fff", drap, E.jaune, "#fff"][k]!;
  const dir = cote(os.c, os.b, 20), eg = plus(os.c, [dir[0], dir[1]]), ed = plus(os.c, [-dir[0], -dir[1]]), hb = cote(os.c, os.b, 13), hg = plus(os.b, hb), hd = plus(os.b, [-hb[0], -hb[1]]);
  const [g, d] = eg[0] <= ed[0] ? [eg, ed] : [ed, eg], [bg, bd] = hg[0] <= hd[0] ? [hg, hd] : [hd, hg], e2 = (a: P): P => plus(a, [0, 4]);
  const jambe = (h: P, ge: P, pi: P, c: string) => trait(ligne(h, ge, pi), 14, c) + trait(ligne(h, vers(h, ge, 30)), 23, short) + trait(ligne(vers(ge, h, 6), vers(ge, pi, 7)), 17, k % 2 ? "#fff" : drap) + trait(ligne(vers(pi, ge, 20), vers(pi, ge, 4)), 14, "#fff") + chaussure(pi, pi[0] >= ge[0] - 8 ? 1 : -1, drap);
  const bras = (e: P, co: P, m: P, c: string, loin: boolean) => trait(ligne(e, co, m), 11, c) + trait(ligne(e, vers(e, co, 17)), 17, loin ? ombre : drap) + rond(m[0], m[1], 7.5, c) + trait(ligne(m, vers(m, co, -11)), 8, c) + (k === 1 || k === 3 ? trait(ligne(vers(co, e, 6), vers(co, m, 8)), 12.5, bande) : "");
  const torse = `M${g.join(" ")}L${os.c.join(" ")}L${d.join(" ")}L${bd.join(" ")}L${bg.join(" ")}Z`, moitie = `M${g.join(" ")}L${os.c.join(" ")}L${os.b.join(" ")}L${bg.join(" ")}Z`, mid: P = [(os.c[0] + os.b[0]) / 2, (os.c[1] + os.b[1]) / 2], ang = (Math.atan2(os.b[1] - os.c[1], os.b[0] - os.c[0]) * 180) / Math.PI - 90;
  const nu = o.numero === undefined ? "" : (() => { const s = lettres(String(o.numero), 25, { c: clair, sous: null, corps: 3.2, penche: 0 }), w = Number(/width="([\d.]+)"/.exec(s)![1]); return pose(mid[0], mid[1], pose(-w / 2, -14, inner(s), o.gauche ? { sx: -1 } : {}).replace(/translate\(([-\d.]+) /, (_, x) => `translate(${o.gauche ? w / 2 : x} `), { r: ang }); })();
  const corps = bras(e2(dos ? g : d), dos ? os.cg : os.cd, dos ? os.mg : os.md, creux, true) + jambe(bg, os.gg, os.pg, creux) + jambe(bd, os.gd, os.pd, peau)
    + trait(ligne(os.c, vers(os.c, os.t, 14)), 13, creux) + `<path d="${torse}" fill="${drap}" stroke="${drap}" stroke-width="9" stroke-linejoin="round"/>` + `<path d="${moitie}" fill="${trame(ombre, 6, 1.9)}"/>` + trait(ligne(bg, bd), 9, short) + trait(ligne(plus(bg, [1, -7]), plus(bd, [-1, -7])), 3, bande) + nu
    + pose(os.t[0], os.t[1], tete(l, o.mine ?? "calme", dos), { s: 1.06, r: Math.max(-12, Math.min(34, ang * 0.5)) }) + bras(e2(dos ? d : g), dos ? os.cd : os.cg, dos ? os.md : os.mg, peau, false);
  return svg(200, 260, o.gauche ? `<g transform="translate(200 0) scale(-1 1)">${corps}</g>` : corps);
}
/** Un portrait : la tête et les épaules sur un rond d'encre, coupé net en bas. 100 sur 100. */
export function portrait(l: Look, o: { camp?: Camp; mine?: Mine; eteint?: boolean; fond?: string; bord?: string } = {}): string {
  const [drap, ombre] = o.eteint ? ["#8b93ad", "#565d7d"] : MAILLOT[o.camp ?? 0], peau = PEAU[l.skin % 4]!, id = `p${l.hair}${l.hairColor}${l.skin}${l.eyes}${l.mark}${l.outfit}`;
  return svg(100, 100, `<clipPath id="${id}"><circle cx="50" cy="50" r="45"/></clipPath><circle cx="50" cy="50" r="50" fill="${o.bord ?? E.encre}"/><g clip-path="url(#${id})"><rect width="100" height="100" fill="${o.fond ?? E.papier}"/><rect width="100" height="100" fill="${trame(drap, 8, 2.6, 30)}"/>${p("M8 104L16 84L38 74H62L86 84L94 104Z", drap)}${p("M8 104L16 84L38 74L44 104Z", trame(ombre, 6, 1.9))}${p("M38 66H60L62 76L50 84L37 76Z", peau[1])}${pose(49, 46, tete(l, o.mine ?? "calme"), { s: 1.32 })}</g>${o.eteint ? `<circle cx="50" cy="50" r="45" fill="${E.papier}" opacity=".45"/>` : ""}`);
}
