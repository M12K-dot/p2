/** Les objets du Grand Comptoir, un dessin chacun. */
import { E, cadre, grave, lettres, inner, dims, p, pose, rond, rosace, svg, tailles, trait } from "./encre";

/** Le jeton de cuivre, frappé d'un cauri. Il n'a cours que dans une partie. */
export const JETON = svg(60, 60, rond(30, 31, 28, "#6e3413") + rond(30, 29, 28, E.cuivre) + rond(30, 29, 24, E.or) + `<circle cx="30" cy="29" r="24" fill="none" stroke="#6e3413" stroke-width="1.500"/>` + p("M30 10C42 14 45 24 44 32C43 42 37 48 30 48C23 48 17 42 16 32C15 24 18 14 30 10Z", E.clair) + p("M30 10C42 14 45 24 44 32C43 42 37 48 30 48Z", tailles(45, 3, 1, "#6e3413")) + p("M30 14C33 22 33 36 30 44C27 36 27 22 30 14Z", E.encre) + trait("M26 19L29 20M26 25L29 25.500M26 31L29 31M26 37L29 36.500M34 19L31 20M34 25L31 25.500M34 31L31 31M34 37L31 36.500", 1.300, E.clair));
/** Une pile vue de côté, `n` jetons de haut. */
export function pile(n: number, o: { w?: number; e?: number } = {}): string { const w = o.w ?? 46, e = o.e ?? 8, H = n * e + 14; return svg(w + 4, H + 2, Array.from({ length: n }, (_, i) => { const y = H - 8 - (i + 1) * e, dx = [0, 1.5, -1, 0.5, -1.5][i % 5]!; return `<g transform="translate(${dx + 2} 0)">${p(`M0 ${y + 6}V${y + 6 + e - 1}Q${w / 2} ${y + 6 + e + 6} ${w} ${y + 6 + e - 1}V${y + 6}Z`, i % 2 ? E.cuivre : "#d07a2e")}${p(`M${w * 0.55} ${y + 9}V${y + 9 + e}Q${w * 0.85} ${y + 8 + e} ${w} ${y + 6 + e - 1}V${y + 6}Z`, tailles(90, 3, 1.1, "#6e3413"))}<ellipse cx="${w / 2}" cy="${y + 6}" rx="${w / 2}" ry="6" fill="${E.or}" stroke="#6e3413" stroke-width="1"/></g>`; }).join("")); }
export const SAC = svg(60, 64, grave("M22 16Q4 34 6 50Q8 62 30 62Q52 62 54 50Q56 34 38 16Z", E.brique, "M38 16Q56 34 54 50Q52 62 30 62Q42 44 34 16Z", { c: E.nuit }) + p("M18 4L24 16H36L42 4L34 8L30 3L26 8Z", E.brique) + p("M20 14H40V20H20Z", E.encre) + pose(17, 30, inner(lettres("−", 22, { ombre: null }))));

/** Une caisse de bois, fermée ou ouverte, avec sa marque. */
export function caisse(o: { marque?: string; ouverte?: boolean; c?: string; ombre?: string } = {}): string {
  const c = o.c ?? E.cuivre, d = o.ombre ?? "#7a3a14", m = o.marque ? lettres(o.marque, 28, { c: E.encre, ombre: null, filet: c }) : "", w = m ? dims(m).w : 0;
  return svg(100, 96, (o.ouverte ? p("M8 26L22 4H92L78 26Z", d) + rosace(50, 22, 26, { n: 4, c: E.or, petales: 14 }) : "") + cadre(8, 26, 84, 62, c) + p("M50 26H92V88H50Z", tailles(0, 3.4, 1, d)) + trait("M8 46H92M8 68H92", 2, d) + cadre(8, 26, 10, 62, d) + cadre(82, 26, 10, 62, d) + (o.ouverte ? "" : p("M4 18H96V30H4Z", d) + p("M4 18H96V22H4Z", c)) + [13, 87].map((x) => [36, 57, 79].map((y) => rond(x, y, 1.8, E.clair)).join("")).join("") + (m ? pose(50 - w / 2, 44, inner(m)) : ""));
}
/** Cachet de cire : trois grains, ceux de la vraie difficulté possible sont pleins. */
export function cachet(de: number, a: number, dur: number | null): string {
  const pts = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2, r = i % 2 ? 33 : 38; return `${i ? "L" : "M"}${(40 + Math.cos(t) * r).toFixed(1)} ${(40 + Math.sin(t) * r).toFixed(1)}`; }).join("");
  return svg(80, 80, p(`${pts}Z`, "#8f1a10") + rond(40, 40, 30, E.vermillon) + rosace(40, 40, 29, { n: 3, petales: 18, trou: 0.86, creux: 0.08, c: E.clair, w: 0.7 }) + [1, 2, 3].map((k) => { const x = 18 + k * 11, on = dur === null ? k >= de && k <= a : k <= dur; return `<circle cx="${x}" cy="40" r="${dur === null ? 4.4 : 5}" fill="${on ? (dur === null ? "none" : E.or) : "none"}" stroke="${on ? E.or : "#8f1a10"}" stroke-width="2.200"/>`; }).join(""));
}
/** Un étal qui grandit : un étage de plus à chaque réussite. */
export function etal(niveau: number, ton: string, o: { vogue?: boolean } = {}): string {
  const H = 118 + niveau * 42, y = H - 78; let s = "";
  for (let k = 0; k < niveau; k++) { const t = y - 26 - (k + 1) * 42 + 26; s += cadre(18, t, 84, 42, k % 2 ? E.clair : E.lilas) + p(`M72 ${t}H102V${t + 42}H72Z`, tailles(45, 4, 1, E.encre)) + [30, 54, 78].map((x) => cadre(x, t + 10, 14, 22, E.encre) + cadre(x + 2, t + 12, 4, 18, E.or)).join("") + cadre(14, t - 3, 92, 5, E.encre); }
  const top = y - niveau * 42; s += niveau ? p(`M60 ${top - 32}V${top - 2}`, E.encre) + trait(`M60 ${top - 3}V${top - 32}`, 2.4) + p(`M61 ${top - 32}L88 ${top - 25}L61 ${top - 17}Z`, ton) : "";
  const pans = [0, 1, 2, 3, 4, 5].map((i) => p(`M${10 + i * 16.7} ${y}H${10 + (i + 1) * 16.7}L${6 + (i + 1) * 18} ${y + 26}Q${6 + (i + 0.5) * 18} ${y + 36} ${6 + i * 18} ${y + 26}Z`, i % 2 ? E.clair : ton)).join("");
  return svg(120, H, (o.vogue ? rosace(60, y + 10, 58, { n: 6, petales: 20, c: E.vermillon, trou: 0.7, w: 1.1 }) : "") + s + cadre(16, y + 22, 88, 50, E.encre) + cadre(20, y + 26, 80, 24, E.violet) + cadre(10, y + 48, 100, 28, E.cuivre) + p(`M60 ${y + 48}H110V${y + 76}H60Z`, tailles(0, 3.4, 1, "#6e3413")) + cadre(6, y + 45, 108, 6, "#6e3413") + pans + cadre(8, y - 4, 104, 6, E.encre) + [30, 60, 90].map((x, i) => rond(x, y + 41, 6, [E.or, E.vermillon, E.menthe][i]!)).join(""));
}
const coque = (d: string, c: string, ombre: string) => grave(d, c, ombre, { ang: 0, gap: 3.6, w: 1.2, c: E.nuit });
export const BATEAU = [
  svg(170, 110, coque("M8 74H162L148 100H22Z", E.cuivre, "M90 74H162L148 100H80Z") + [30, 62, 94].map((x, i) => cadre(x, 50 + (i % 2) * 4, 28, 24 - (i % 2) * 4, i % 2 ? E.brique : "#7a3a14") + trait(`M${x + 4} ${62}H${x + 24}`, 1.4, E.clair)).join("") + trait("M140 74V34", 3) + p("M141 34L160 41L141 48Z", E.vert)),
  svg(170, 170, coque("M12 130H158L140 160H30Z", E.brique, "M86 130H158L140 160H78Z") + trait("M84 130V8", 4) + grave("M88 16Q142 60 136 118H88Z", E.clair, "M88 16Q110 60 104 118H88Z", { gap: 4 }) + p("M80 26Q44 66 38 118H80Z", E.or) + p("M80 26Q44 66 38 118H80Z", tailles(-45, 5, 1, E.cuivre)) + p("M84 8L60 2V14Z", E.vermillon)),
  svg(230, 190, coque("M6 128H224L198 178H34Z", E.encre, "M110 128H224L198 178H100Z") + trait("M14 140H214", 3, E.or) + [40, 70, 100, 130, 160, 190].map((x) => rond(x, 153, 4, E.or)).join("") + cadre(54, 98, 120, 30, E.clair) + [64, 88, 112, 136].map((x) => cadre(x, 106, 14, 12, E.violet)).join("") + [72, 112, 152].map((x) => grave(`M${x} 40H${x + 26}V98H${x}Z`, E.vermillon, `M${x + 14} 40H${x + 26}V98H${x + 14}Z`, { c: "#5e0f08" }) + cadre(x, 40, 26, 10, E.encre)).join("") + [85, 125, 165].map((x, i) => rosace(x + 8, 20 - i * 2, 18, { n: 5, petales: 7, creux: 0.2, c: E.encre, w: 0.9 })).join("")),
] as const;
/** Un pilier de la halle : plus il est usé, plus il se fend. */
export function pilier(part: number): string {
  const c = part > 0.6 ? E.clair : part > 0.3 ? E.saumon : E.peche, f = part < 0.75 ? trait("M52 60L44 92L58 118L48 150", 3, E.encre) : "", g = part < 0.45 ? trait("M70 78L62 110L74 140L60 178L66 200M44 92L34 104", 3.4, E.encre) : "", h = part < 0.2 ? p("M30 120L52 132L40 156L26 150ZM82 170L70 182L84 200Z", E.encre) : "";
  return svg(110, 260, p("M8 0H102L92 26H18Z", E.encre) + cadre(14, 26, 82, 8, E.or) + grave("M24 34H86V226H24Z", c, "M62 34H86V226H62Z", { ang: 0, gap: 4, w: 1.3 }) + trait("M36 40V220M50 40V220M74 40V220", 1.4, E.mauve) + f + g + h + cadre(14, 226, 82, 8, E.or) + p("M18 234H92L102 260H8Z", E.encre));
}
export function lanterne(on: boolean): string { return svg(60, 92, (on ? rosace(30, 52, 30, { n: 6, petales: 16, c: E.or, trou: 0.6, w: 1.2 }) : "") + trait("M30 2V14", 3, E.or) + p("M14 20L30 10L46 20Z", on ? E.or : E.violet) + p("M14 24H46L42 74H18Z", on ? E.or : E.encre) + (on ? p("M30 34Q42 50 36 62Q30 70 24 62Q18 50 30 34Z", E.vermillon) + p("M30 48Q36 56 33 63Q30 67 27 63Q24 56 30 48Z", E.clair) : p("M18 28H42L39 70H21Z", tailles(45, 4, 1, E.violet))) + trait("M22 24L25 74M38 24L35 74", 1.8, on ? "#6e3413" : E.violet) + cadre(14, 74, 32, 7, on ? E.cuivre : E.violet)); }
/** Une allumette. Prise, elle ne laisse que son ombre. */
export function allumette(o: { prise?: boolean; vise?: boolean } = {}): string { return svg(26, 150, o.prise ? p("M9 24H17V146H9Z", tailles(45, 4, 1, E.violet)) : (o.vise ? p("M2 0H24V150H2Z", E.vermillon) : "") + p("M9 26H17V146H9Z", E.saumon) + p("M13.5 26H17V146H13.5Z", E.cuivre) + p("M13 4C20 8 21 18 19 26C17 32 9 32 7 26C5 18 6 8 13 4Z", o.vise ? E.or : E.vermillon) + trait("M10 14Q9 20 11 25", 1.6, E.clair)); }
/** Les six maisons fictives. */
export const MAISON = [
  // le moulin
  svg(120, 120, grave("M38 118L46 46H74L82 118Z", E.clair, "M60 46H74L82 118H60Z") + p("M42 46L60 28L78 46Z", E.vermillon) + [0, 90, 180, 270].map((r) => `<g transform="translate(60 48) rotate(${r + 24})">${trait("M0 0V-44", 3)}${p("M2 -12H16V-44H2Z", E.or)}${trait("M2 -20H16M2 -28H16M2 -36H16", 1.2)}</g>`).join("") + rond(60, 48, 5, E.encre) + cadre(54, 92, 13, 26, E.encre)),
  // les pirogues
  svg(120, 120, p("M4 100Q30 92 60 100T116 100V118H4Z", E.vert) + coque("M8 84Q60 104 112 74L104 100Q60 114 20 102Z", E.brique, "M60 96Q90 92 112 74L104 100Q80 108 60 108Z") + trait("M58 92V18", 3.4) + p("M61 22L100 72H61Z", E.clair) + p("M61 22L100 72H61Z", tailles(45, 5, 1, E.encre)) + p("M55 34L26 78H55Z", E.or)),
  // la verrerie
  svg(120, 120, cadre(12, 56, 96, 62, E.mauve) + p("M12 56L36 34V56L60 34V56L84 34V56L108 34V56Z", E.violet) + [20, 44, 68, 92].map((x) => cadre(x - 2, 66, 14, 22, E.clair) + p(`M${x - 2} 66H${x + 12}L${x - 2} 88Z`, E.menthe)).join("") + cadre(50, 94, 20, 24, E.encre) + p("M96 34V6H106V40Z", E.encre) + rosace(100, 6, 14, { n: 4, petales: 6, c: E.vermillon, w: 1 })),
  // la fonderie
  svg(120, 120, grave("M10 60H110V118H10Z", "#8f1a10", "M60 60H110V118H60Z", { c: E.nuit }) + p("M6 60L30 40H90L114 60Z", E.encre) + [22, 82].map((x) => cadre(x, 12, 16, 34, E.brique) + cadre(x - 3, 10, 22, 6, E.encre)).join("") + p("M42 118V92Q60 70 78 92V118Z", E.or) + p("M50 118V98Q60 84 70 98V118Z", E.vermillon)),
  // l'imprimerie
  svg(120, 120, cadre(16, 36, 88, 82, E.lilas) + p("M60 36H104V118H60Z", tailles(45, 4, 1, E.encre)) + cadre(10, 28, 100, 10, E.encre) + cadre(26, 48, 68, 24, E.encre) + [30, 46, 62, 78].map((x) => cadre(x, 53, 11, 14, E.clair)).join("") + grave("M30 82H90V104H30Z", E.clair, "M62 82H90V104H62Z", { ang: 0, gap: 4 }) + trait("M36 88H56M36 94H56M36 100H50", 1.6) + cadre(24, 104, 72, 14, E.violet)),
  // le grenier
  svg(120, 120, trait("M30 112V92M50 114V94M70 114V94M90 112V92", 6, "#6e3413") + grave("M20 92Q12 50 34 40H86Q108 50 100 92Z", E.brique, "M62 40H86Q108 50 100 92H62Z") + p("M8 46L60 6L112 46Q60 34 8 46Z", E.or) + trait("M60 8L30 40M60 8L48 38M60 8L72 38M60 8L90 40", 1.6, "#6e3413") + p("M50 92V68Q60 58 70 68V92Z", E.encre)),
] as const;
/** Quatre tâches courtes : trier, porter, réparer, compter. */
export const TACHE = [
  svg(60, 60, cadre(4, 34, 24, 22, E.cuivre) + cadre(32, 34, 24, 22, E.vert) + rond(16, 24, 7, E.vermillon) + p("M36 16H50V30H36Z", E.or) + trait("M16 6V14M43 4V12", 2.4)),
  svg(60, 60, grave("M12 22H48V54H12Z", E.cuivre, "M30 22H48V54H30Z", { c: "#6e3413" }) + trait("M12 34H48M24 22V54", 2.2, "#6e3413") + trait("M18 22Q30 -4 42 22", 4, E.encre)),
  svg(60, 60, trait("M14 48L38 24", 8, E.encre, "butt") + p("M34 8L44 4L42 14L52 18L56 8Q60 24 48 28Q38 32 32 24Q28 16 34 8Z", E.violet) + rond(14, 48, 7, E.encre) + rond(14, 48, 3, E.or)),
  svg(60, 60, cadre(6, 6, 48, 48, E.encre) + [16, 30, 44].map((y, i) => trait(`M10 ${y}H50`, 2, E.clair) + [0, 1, 2, 3].map((k) => rond(16 + k * 8 + (k > i ? 6 : 0), y, 5, [E.vermillon, E.or, E.menthe][i]!)).join("")).join("")),
] as const;
export const NACELLE = svg(84, 74, trait("M10 32L42 2L74 32", 2.4, E.or) + grave("M6 32H78L70 70H14Z", E.cuivre, "M42 32H78L70 70H42Z", { ang: 0, gap: 4, c: "#6e3413" }) + cadre(2, 28, 80, 7, "#6e3413"));
export const VERROU = svg(50, 60, `<path d="M13 28V18Q13 4 25 4Q37 4 37 18V28" fill="none" stroke="${E.encre}" stroke-width="7"/>` + cadre(5, 26, 40, 32, E.or) + p("M25 26H45V58H25Z", tailles(45, 4, 1.2, E.cuivre)) + rond(25, 39, 5, E.encre) + cadre(23, 40, 4, 11, E.encre));
export const MARTEAU = svg(110, 90, trait("M52 40L100 80", 9, "#6e3413") + `<g transform="rotate(40 40 32)">${grave("M12 14H68V48H12Z", E.cuivre, "M40 14H68V48H40Z", { c: E.nuit })}${cadre(8, 12, 8, 38, E.or)}${cadre(64, 12, 8, 38, E.or)}</g>`);
export const PAPIER = svg(70, 90, p("M4 4H52L66 18V86H4Z", E.clair) + p("M52 4V18H66Z", E.peche) + trait("M12 28H56M12 38H56M12 48H46M12 58H54M12 68H38", 2, E.mauve));
/** La facture, avec son montant. */
export function facture(n: number): string { const t = lettres(String(n), 26, { ombre: null, c: E.vermillon }), w = dims(t).w; return svg(84, 104, p("M0 0H84V104L70 97L60 103L50 97L42 103L32 97L22 103L12 97L0 104Z", E.encre) + p("M4 4H80V98L70 92L60 98L50 92L42 98L32 92L22 98L12 92L4 98Z", E.clair) + trait("M14 16H70M14 24H54", 2.4, E.encre) + trait("M14 74H70", 1.4, E.mauve) + pose(42 - w / 2, 36, inner(t))); }
/** Un billet qui parle de deux caisses. `sens` : ce qu'il affirme, quand on l'a en main. */
export function billet(x: string, y: string, o: { sens: boolean; su?: boolean | null }): string {
  const bord = o.su === true ? E.vert : o.su === false ? E.vermillon : E.encre, a = lettres(x, 30, { c: bord, ombre: null }), b = lettres(y, 30, { c: bord, ombre: null });
  return svg(116, 64, p("M2 2H114V62H2Z", bord) + p("M5 5H111V59H5Z", E.clair) + rosace(58, 32, 25, { n: 5, petales: 12, c: o.sens ? E.saumon : E.lilas, w: 1.2 }) + pose(28 - dims(a).w / 2, 17, inner(a)) + pose(88 - dims(b).w / 2, 17, inner(b)) + (o.sens ? trait("M50 22L66 32L50 42", 5, bord, "butt") : trait("M50 32H66", 3, bord, "butt")) + (o.su === false ? trait("M10 56L106 8", 4, E.vermillon) : ""));
}
export const COFFRE = svg(110, 100, grave("M4 6H106V90H4Z", E.vert, "M56 6H106V90H56Z", { c: E.nuit }) + cadre(12, 14, 86, 68, "#00453a") + rond(55, 48, 22, E.or) + rosace(55, 48, 21, { n: 5, petales: 10, c: E.encre }) + [0, 60, 120, 180, 240, 300].map((a) => `<g transform="translate(55 48) rotate(${a})">${trait("M0 0V-28", 4, E.or)}${rond(0, -29, 4, E.or)}</g>`).join("") + cadre(14, 90, 18, 8, E.encre) + cadre(78, 90, 18, 8, E.encre));
/** Le chariot bâché de la caravane. */
export const CHARIOT = svg(90, 64, p("M10 40V22Q12 4 44 4Q76 4 78 22V40Z", E.clair) + p("M44 4Q76 4 78 22V40H44Z", tailles(45, 4, 1, E.encre)) + trait("M22 40V13M44 40V5M66 40V13", 1.6, E.brique) + cadre(4, 38, 80, 9, "#6e3413") + [22, 66].map((x) => rond(x, 50, 12, E.encre) + rond(x, 50, 8.5, E.or) + trait(`M${x - 8} 50H${x + 8}M${x} 42V58`, 2, E.encre) + rond(x, 50, 2.6, E.encre)).join(""));
/** Un trousseau : le projet qu'on lance avec un prêt. */
export const PROJET = svg(90, 70, cadre(4, 6, 82, 58, E.encre) + cadre(8, 10, 74, 50, E.lilas) + trait("M16 52L34 34L48 42L72 18M60 18H72V30", 3.4, E.vermillon) + trait("M16 18H36M16 25H30", 2, E.violet) + rosace(66, 46, 9, { n: 3, petales: 8, c: E.violet }));
