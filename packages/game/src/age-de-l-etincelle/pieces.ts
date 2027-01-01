import { M, b, c, g, gear, hach, p, t } from "./mineral";

/** Trois machines, six pièces chacune, gravées dans un même cadre de 200. `at` : la fenêtre carrée qui montre la pièce seule. */
export type Piece = { body: string; at: readonly [x: number, y: number, size: number] };
export const MACHINE: Record<string, Record<string, Piece>> = {
  ballon: {
    toile: { at: [38, 0, 124], body: b("M100 6C140 6 158 36 154 68 150 94 128 110 118 122H82C72 110 50 94 46 68 42 36 60 6 100 6Z", M.cinabre) + p("M84 8C70 30 70 92 90 120H110C130 92 130 30 116 8 106 5 94 5 84 8Z", M.soufre) + t("M84 8C68 32 70 92 90 121M116 8C132 32 130 92 110 121M46 66C70 78 130 78 154 66", M.basalte, 3) + hach(58, 60, 5, -9, 18, -66, 4) },
    cordages: { at: [68, 104, 64], body: t("M82 122 86 156M100 124V156M118 122 114 156M84 140H116", M.basalte, 6) + t("M82 122 86 156M100 124V156M118 122 114 156M84 140H116", M.argile, 2.6) },
    nacelle: { at: [68, 142, 58], body: b("M74 154H126L120 192H80Z", M.terre) + t("M76 166H124M78 179H122M88 154 90 192M112 154 110 192", M.argile, 3) + b("M70 150H130V158H70Z", M.cuivre) },
    bruleur: { at: [80, 116, 40], body: b("M90 140H110V152H90Z", M.fonte) + b("M100 138C90 138 90 128 96 120 98 126 102 122 102 114 112 122 110 138 100 138Z", M.cuivre, 2.4) + p("M100 137C95 137 95 131 99 127 104 131 105 137 100 137Z", M.soufre) },
    gouvernail: { at: [122, 140, 56], body: t("M124 164 142 164", M.basalte, 8) + t("M124 164 142 164", M.cendre, 3) + b("M142 146 172 152V178L142 184Z", M.cobalt) + hach(148, 176, 6, 0, 16, -80, 4) },
    altimetre: { at: [32, 146, 46], body: t("M60 168H78", M.basalte, 7) + c(54, 168, 15, M.cuivre) + c(54, 168, 10, M.craie, 2) + t("M54 168 60 161", M.cinabre, 3) },
  },
  telescope: {
    trepied: { at: [42, 98, 104], body: t("M96 116 58 194M96 116V196M96 116 136 194", M.basalte, 12) + t("M96 116 58 193M96 116V195M96 116 136 193", M.terre, 6) + t("M72 164H120", M.basalte, 4) + c(96, 114, 11, M.fonte) },
    tube: { at: [36, 14, 118], body: b("M40 96 138 22 160 52 62 126Z", M.cuivre) + b("M66 76 76 69 98 99 88 107ZM118 37 128 30 150 59 140 67Z", M.soufre, 2.6) + hach(64, 108, 13, -10, 14, -36, 5) },
    lentille: { at: [128, 2, 56], body: b("M132 26 148 14C164 20 172 34 170 48L156 58C158 44 148 30 132 26Z", M.azur) + g(148, 24, 160, 42, 4) },
    oculaire: { at: [16, 92, 52], body: b("M24 108 42 94 60 118 42 132Z", M.fonte) + b("M20 112 28 106 44 130 36 136Z", M.basalte) + g(38, 104, 50, 120, 3) },
    miroir: { at: [56, 60, 52], body: b("M66 92 84 78C96 84 98 98 92 106L74 114C80 104 78 94 66 92Z", M.craie) + g(80, 88, 88, 100, 3, M.vert) },
    molette: { at: [88, 92, 46], body: gear(114, 112, 17, 9, M.cendre, { w: 2.8 }) },
  },
  presse: {
    chassis: { at: [8, 6, 188], body: b("M20 26H180V50H20ZM28 50H52V178H28ZM148 50H172V178H148ZM14 178H186V196H14Z", M.terre) + hach(26, 46, 18, 0, 14, -70, 9, M.argile) + hach(34, 160, 0, -24, 16, -84, 5, M.argile) + hach(154, 160, 0, -24, 16, -84, 5, M.argile) },
    vis: { at: [70, 2, 78], body: b("M88 8H112V96H88Z", M.cendre) + t("M86 22 114 32M86 38 114 48M86 54 114 64M86 70 114 80", M.basalte, 4) + t("M40 14H160", M.basalte, 13) + t("M40 14H160", M.cuivre, 6) },
    plateau: { at: [52, 78, 96], body: b("M60 92H140V114H60Z", M.fonte) + b("M80 82H120V92H80Z", M.fonte) + hach(68, 110, 12, 0, 14, -74, 6, M.cendre) },
    caracteres: { at: [54, 128, 92], body: b("M58 152H142V178H58Z", M.argile) + [66, 84, 102, 120].map((x, i) => b(`M${x} 142H${x + 13}V160H${x}Z`, i % 2 ? M.craie : M.cendre, 2.4)).join("") + t("M70 154 72 146 75 154M88 146H93V154H88M106 146V154H111M124 146H129L124 154H129", M.basalte, 1.8) },
    encrier: { at: [144, 118, 52], body: b("M152 140H190L186 166H156Z", M.cobalt) + b("M150 132H192V142H150Z", M.cendre) + g(160, 160, 160, 146, 3) },
    rouleau: { at: [2, 118, 56], body: b("M10 132H46V152H10Z", M.cinabre) + t("M28 152V170", M.basalte, 7) + t("M4 142H52", M.basalte, 4) + g(16, 146, 16, 136, 3) + g(26, 146, 26, 136, 3) },
  },
};
/** De l'arrière vers l'avant. */
export const COUCHES: Record<string, readonly string[]> = { ballon: ["toile", "cordages", "bruleur", "gouvernail", "altimetre", "nacelle"], telescope: ["trepied", "oculaire", "lentille", "tube", "miroir", "molette"], presse: ["chassis", "vis", "plateau", "caracteres", "encrier", "rouleau"] };
const frame = (x: Piece, box: readonly [number, number, number], px: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box[0]} ${box[1]} ${box[2]} ${box[2]}" width="${px}" height="${px}">${x.body}</svg>`;
export const pieceAlone = (m: string, k: string) => { const x = MACHINE[m]![k]!; return frame(x, x.at, 100); };
export const pieceInPlace = (m: string, k: string) => frame(MACHINE[m]![k]!, [0, 0, 200], 200);
