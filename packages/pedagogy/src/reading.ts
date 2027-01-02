/**
 * Lecture d'une saisie d'élève selon sa langue. Séparé du correcteur : le
 * navigateur s'en sert pour l'aperçu pendant la frappe, sans télécharger les
 * générateurs ni les corrections.
 */
import type { Real } from "./numbers";
import { MathError } from "./numbers";

export type GradeLocale = "fr" | "en";

/** 5/2 → « 2,5 » (ou « 2.5 ») ; inchangé si le nombre n'est pas décimal. */
export function formatDecimal(x: Real, locale: GradeLocale = "fr"): string | null {
  if (x.kind !== "exact" || !x.q.isZero()) return null;
  let d = x.p.d, k = 0, scale = 1n;
  while (d % 10n === 0n) d /= 10n;
  while (d % 2n === 0n) d /= 2n;
  while (d % 5n === 0n) d /= 5n;
  if (d !== 1n) return null;
  while ((x.p.n * scale) % x.p.d !== 0n) { scale *= 10n; k++; }
  const v = (x.p.n * scale) / x.p.d;
  const s = (v < 0n ? -v : v).toString().padStart(k + 1, "0");
  const int = s.slice(0, s.length - k).replace(/\B(?=(\d{3})+(?!\d))/g, locale === "en" ? "," : " ");
  return `${v < 0n ? "−" : ""}${int}${k ? `${locale === "en" ? "." : ","}${s.slice(-k)}` : ""}`;
}
/** « 12,500 » tapé par un élève anglophone vaut douze mille cinq cents. */
export const readThousands = (s: string, locale: GradeLocale) =>
  locale === "en" ? s.replace(/(?<![\d.,])[1-9]\d{0,2}(?:,\d{3})+(?![\d,])/g, (m) => m.replace(/,/g, "")) : s;

/** Saisies illisibles : un message par code, sans reprendre le texte français. */
const UNREADABLE_EN: Record<string, string> = {
  EMPTY: "Empty answer.",
  SYNTAX: "I could not read this. Check how it is written.",
  FORMAT: "Wrong answer format.",
  DIV_ZERO: "Division by zero is not possible.",
  NEG_SQRT: "You cannot take the square root of a negative number here.",
  BAD_EXPONENT: "The power must be a whole number that is not too large.",
  NOT_A_RESULT: "Give the result, not the calculation.",
  SIMPLIFY: "This can be simplified: write it as a simpler number.",
  UNSUPPORTED: "This form is not supported. Write a simpler expression.",
};

/** Pourquoi une saisie est illisible, dans la langue de l'élève. */
export const readError = (e: unknown, locale: GradeLocale): string =>
  e instanceof MathError
    ? (locale === "en" ? UNREADABLE_EN[e.code] ?? "I could not read this answer." : e.message)
    : locale === "en" ? "I could not read this answer." : "Je n'ai pas compris cette réponse.";
