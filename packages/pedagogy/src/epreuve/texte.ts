/**
 * Mise au propre du texte d'une épreuve : exposants et indices Unicode,
 * signes moins, espaces des milliers. Le texte montré à l'élève n'est jamais
 * remplacé : cette forme ne sert qu'à reconnaître et à calculer.
 */
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ", SUP_ASCII = "0123456789+-n";
const SUB = "₀₁₂₃₄₅₆₇₈₉₊₋ₙ", SUB_ASCII = "0123456789+-n";
const map = (s: string, from: string, to: string) => [...s].map((c) => to[[...from].indexOf(c)] ?? c).join("");

/** Taille maximale d'un texte d'épreuve accepté (environ 12 pages). */
export const MAX_TEXTE = 40_000;

export function propre(s: string): string {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200b-\u200d\ufeff\u00ad]/g, "")
    .replace(/[\u00a0\u2007\u2009\u202f]/g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function canon(s: string): string {
  return propre(s)
    // la flèche d'un vecteur se dessine, elle ne change pas le calcul
    .replace(/\u20d7/g, "")
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ]+)/g, (m) => {
      const e = map(m, SUP, SUP_ASCII);
      return /^\d$|^n$/.test(e) ? `^${e}` : `^(${e})`;
    })
    .replace(/([₀₁₂₃₄₅₆₇₈₉₊₋ₙ]+)/g, (m) => `_${map(m, SUB, SUB_ASCII)}`)
    .replace(/[−–—‒]/g, "-")
    // « m.s-1 », « J.kg-1.K-1 » : exposant tapé sans signe.
    .replace(/(?<=[A-Za-z]\s?[.·]\s?)(kg|mol|min|s|K|L|h|m)-([1-3])(?!\d)/g, "$1^-$2").replace(/(?<=\d\s?)(g|J|N|C|mol)\.(kg|mol|L|K|s|m)\^?-([1-3])(?!\d)/g, "$1.$2^-$3")
    .replace(/[×∗✕]/g, "×")
    .replace(/[·∙•⋅](?=\s*[\w(])/g, "·")
    .replace(/[’‘ʼ′`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/≼|⩽/g, "≤").replace(/≽|⩾/g, "≥").replace(/<=/g, "≤").replace(/>=/g, "≥")
    .replace(/\u{1D465}/gu, "x")
    .replace(/(\d),\s?(\d{3}) (\d{3})\b/g, "$1,$2$3")
    .replace(/(?<![\d,.])(\d{1,3}(?: \d{3})+)(?![\d])/g, (m) => m.replace(/ /g, ""));
}

/** Minuscules sans accents, pour comparer des mots. */
export function plat(s: string): string {
  return canon(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe");
}
