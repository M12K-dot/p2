import { M, at, b, c, g, gear, hach, p, svg, t } from "./mineral";
/** Même forme que le visage tiré par l'arène : une graine, un artisan. */
export type ArtisanLook = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const SKIN = ["#8d5a3b", "#6b4029", "#a9714a", "#4e2f20"], DARK = ["#6b3f27", "#4d2c1b", "#84532f", "#352015"];
const HAIR = ["#1c1a20", "#3a241a", "#5a2d20", "#2b2f3d", "#74492a", "#8d939c"];
const CLOTH = [[M.cobalt, M.soufre], [M.malachite, M.argile], [M.cinabre, M.craie], [M.fonte, M.vert], [M.soufre, M.cobalt]] as const;

/** Les coiffures, autour d'une tête centrée en (45, 38), rayon 24. `back` passe derrière. */
function hair(k: number, col: string): { back: string; front: string } {
  const lum = "#ffffff44", cap = b("M20 38C18 12 72 12 70 38 62 24 28 24 20 38Z", col) + g(30, 25, 46, 19, 2.6, lum);
  switch (k) {
    case 0: return { back: "", front: b("M19 40C14 12 34 6 45 8 58 6 76 14 71 40 68 30 62 26 54 26 40 30 28 26 19 40Z", col) + hach(28, 24, 8, -2, 10, -50, 4, lum) };
    case 1: return { back: b("M8 40C2 18 16-2 45-2 74-2 88 18 82 40 80 56 68 62 45 62 22 62 10 56 8 40Z", col) + hach(16, 20, 9, -4, 9, -50, 7, lum), front: b("M21 34C24 18 66 18 69 34 56 25 34 25 21 34Z", col) };
    case 2: return { back: [[16, 44, 14], [12, 64, 11], [74, 44, 14], [78, 64, 11]].map(([x, y, r]) => c(x!, y!, r!, col)).join(""), front: cap };
    case 3: return { back: b("M32 20C24-4 66-4 58 20Z", col) + g(38, 12, 45, 3, 3, lum), front: cap + t("M33 19H57", M.basalte, 7) + t("M34 19H56", M.cuivre, 3.4) };
    case 4: return { back: "", front: b("M20 36C18 20 28 12 36 14 34 2 46-4 54 4 62 0 74 10 68 18 76 24 72 34 70 38 60 22 34 22 20 36Z", col) + hach(36, 16, 9, -1, 9, -55, 4, lum) };
    case 5: return { back: b("M16 34C12 60 14 78 24 82H66C76 78 78 60 74 34Z", col) + t("M24 50V80M34 58V82M56 58V82M66 50V80", lum, 2), front: cap };
    case 6: return { back: "", front: b("M20 34C20 14 70 14 70 34L74 40C60 30 30 30 16 40Z", M.argile) + b("M14 38C30 28 60 28 78 38L84 44C62 34 30 34 8 44Z", M.terre) + g(30, 24, 48, 19, 2.6) };
    default: return { back: "", front: b("M20 32C22 14 68 14 70 32 60 22 30 22 20 32Z", col, 2.4) + b("M36 18C40 2 60 4 62 16 54 12 44 12 36 18Z", col) };
  }
}
export type Outil = "marteau" | "pioche" | "souffleur" | "sac" | "fiole" | "cle";
const TOOL: Record<Outil, string> = {
  marteau: b("M-3-30H3V22H-3Z", M.argile, 2.4) + b("M-13-42H13V-28H-13Z", M.fonte, 2.6) + g(-8, -34, 6, -34, 2.6),
  pioche: b("M-3-34H3V24H-3Z", M.argile, 2.4) + b("M-28-26C-14-44 14-44 28-26 14-34-14-34-28-26Z", M.cendre, 2.6),
  souffleur: b("M-4-6-16-34H16L4-6Z", M.terre, 2.4) + t("M-11-26H11M-8-18H8", M.basalte, 2) + b("M-3-6H3V14H-3Z", M.cuivre, 2.4),
  sac: b("M-15-16H15L18 16H-18Z", M.argile, 2.6) + b("M-15-16C-15-30 15-30 15-16Z", M.terre, 2.6) + c(0, -4, 3, M.soufre, 0),
  fiole: b("M-5-24H5V-10L14 10H-14L-5-10Z", M.craie, 2.4) + p("M-8-3H8L13 9H-13Z", M.vert),
  cle: b("M-3-18H3V22H-3Z", M.cendre, 2.4) + b("M-11-36-4-28V-22H4V-28L11-36 13-24 5-14H-5L-13-24Z", M.cendre, 2.4),
};
/**
 * Un artisan en pied, dans un cadre de 90 sur 130. `team` : couleur du foulard d'équipe.
 * `dos` : vu de derrière, au premier plan.
 */
export function artisanSvg(l: ArtisanLook, o: { tool?: Outil; team?: string; dos?: boolean } = {}): string {
  const skin = SKIN[l.skin % 4]!, dark = DARK[l.skin % 4]!, h = hair(l.hair % 8, HAIR[l.hairColor % 6]!), [cloth, trim] = CLOTH[l.outfit % 5]!, scarf = o.team ?? trim;
  const legs = b("M30 100H43V124H28ZM47 100H60L62 124H47Z", M.fonte, 2.6) + b("M24 122H43V129H22ZM47 122H66L68 129H47Z", M.terre, 2.6);
  const body = b("M25 74C28 66 62 66 65 74L68 106H22Z", cloth) + hach(29, 100, 6, 0, 14, -84, 2, "#ffffff55");
  const apron = o.dos ? t("M34 68 58 104M56 68 32 104", trim, 5) : b("M33 78H57L60 108H30Z", l.outfit % 5 === 4 ? M.terre : M.argile, 2.6) + b("M36 92H54V102H36Z", M.terre, 2) + (l.outfit % 2 ? gear(45, 85, 5, 7, M.soufre, { w: 1.6 }) : c(45, 85, 3.4, M.cuivre, 1.8));
  const arm = (side: 1 | -1, up: boolean) => { const x = side > 0 ? 65 : 25; return up ? b(`M${x} 76 ${x + side * 13} 88 ${x + side * 16} 74`, "none", 13) + t(`M${x} 77 ${x + side * 12} 87 ${x + side * 15} 75`, cloth, 7) + c(x + side * 15.5, 71, 5.5, skin, 2.4) : t(`M${x} 78 ${x + side * 6} 98`, M.basalte, 13) + t(`M${x} 78 ${x + side * 6} 96`, cloth, 7.500) + c(x + side * 6.5, 102, 5.5, skin, 2.4); };
  const EYES = [t("M33 41V44M57 41V44", M.basalte, 5), t("M29 43H37M53 43H61", M.basalte, 4) + t("M29 38 37 39M61 38 53 39", M.basalte, 2.4), c(33, 42, 5, M.craie, 2) + c(57, 42, 5, M.craie, 2) + c(34, 43, 2.2, M.basalte, 0) + c(56, 43, 2.2, M.basalte, 0), t("M29 44C31 39 35 39 37 44M53 44C55 39 59 39 61 44", M.basalte, 3.4)][l.eyes % 4]!;
  const MARKS = ["", b("M28 26H62", "none", 7) + c(35, 26, 7.5, M.azur, 2.6) + c(55, 26, 7.5, M.azur, 2.6) + g(32, 29, 36, 22, 2.4) + g(52, 29, 56, 22, 2.4), p("M22 48 32 46 31 50 23 52ZM22 55 31 53 30 57 24 58Z", M.basalte, 0.75), c(27, 50, 1.6, dark, 0) + c(31, 53, 1.6, dark, 0) + c(59, 53, 1.6, dark, 0) + c(63, 50, 1.6, dark, 0), t("M26 51H34M56 51H64", M.craie, 3) + t("M27 55H33M57 55H63", M.craie, 2)];
  const face = o.dos ? b("M22 36C24 14 66 14 68 36 70 52 60 62 45 62 30 62 20 52 22 36Z", HAIR[l.hairColor % 6]!) + hach(30, 48, 8, 1, 18, -80, 4, "#ffffff33")
    : c(21, 43, 5, skin, 2.6) + c(69, 43, 5, skin, 2.6) + b("M22 36C22 20 68 20 68 36 69 52 60 63 45 63 30 63 21 52 22 36Z", skin) + EYES + t("M45 45V49", dark, 3) + t(l.eyes % 2 ? "M39 55H51" : "M38 54C42 58 48 58 52 54", M.basalte, 2.8) + hach(57, 58, 3, -4, 7, -50, 2, dark);
  const tool = o.tool ? at(80.5, 70, TOOL[o.tool], { r: 8 }) : "";
  return svg(90, 130, (o.dos && l.hair % 8 === 1 ? "" : h.back) + legs + arm(-1, false) + body + apron + b("M29 68C36 76 54 76 61 68L58 62H32Z", scarf, 2.6) + tool + arm(1, !!o.tool) + face + (o.dos ? (l.hair % 8 === 6 ? h.front : "") : h.front + MARKS[l.mark % 5]!));
}

/** Maïa Tison, qui garde la dernière braise de la vallée. */
export const TISON = svg(120, 170, b("M22 64C14 40 26 10 60 10 94 10 106 40 98 64 96 92 24 92 22 64Z", M.cendre) + b("M30 100C36 88 84 88 90 100L100 168H20Z", M.cinabre) + hach(34, 160, 8, 0, 34, -84, 3, "#ffffff40") + b("M44 96H76L82 168H38Z", M.argile) + b("M48 124H72V146H48Z", M.terre, 2.6)
  + b("M32 52C32 32 88 32 88 52 90 76 78 92 60 92 42 92 30 76 32 52Z", "#6b4029") + b("M30 50C34 26 86 26 90 50 78 38 42 38 30 50Z", M.cendre) + hach(40, 38, 9, -1, 9, -40, 5) + t("M42 62C45 57 50 57 53 62M67 62C70 57 75 57 78 62", M.basalte, 3.6) + t("M60 64V71", "#4d2c1b", 3.4) + t("M50 78C55 83 65 83 70 78", M.basalte, 3) + t("M37 66 42 68M37 71 42 71M83 66 78 68M83 71 78 71", "#4d2c1b", 2)
  + c(47, 40, 10, M.azur) + c(73, 40, 10, M.azur) + t("M57 40H63", M.basalte, 4) + g(43, 45, 48, 35, 3) + g(69, 45, 74, 35, 3)
  + t("M92 104 108 122", M.basalte, 17) + t("M92 104 107 121", M.cinabre, 10) + c(108, 124, 7, "#6b4029") + at(96, 118, b("M0 0H24L20 22H4Z", M.fonte) + t("M2-2C2-18 22-18 22-2", M.basalte, 3) + at(12, 14, b("M0 0C-10 0-10-12-4-20 0-14 2-22 6-24 12-14 10 0 0 0Z", M.cuivre, 2.4) + p("M0-1C-5-1-5-8-1-13 3-8 6-2 0-1Z", M.soufre))));

/** Fumeron, la petite chaudière à pattes qui suit les artisans. */
export const fumeronBody = b("M20 30H56Q66 30 66 40V56Q66 66 56 66H20Q10 66 10 56V40Q10 30 20 30Z", M.cuivre) + b("M26 30V16H40V30Z", M.fonte) + p("M30 11C20 10 22 0 32 3 38-3 50 1 46 8 50 14 40 16 30 11Z", M.craie) + c(28, 46, 7, M.craie, 2.6) + c(48, 46, 7, M.craie, 2.6) + c(30, 47, 3, M.basalte, 0) + c(50, 47, 3, M.basalte, 0) + t("M33 57C36 60 42 60 45 57", M.basalte, 2.6) + t("M22 66V76H16M54 66V76H60", M.basalte, 4) + hach(16, 60, 4, 0, 9, -86, 1) + t("M66 44H74V36", M.basalte, 3.4) + c(74, 33, 4, M.soufre, 2.4);
export const FUMERON = svg(80, 80, fumeronBody);
