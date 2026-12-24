/** Explications d'erreurs en anglais (Lower/Upper Sixth, Forms, Class 6). Mêmes codes que errors.ts. */
import { ERRORS, type ErrorCode } from "./errors";

type Vars = Record<string, string>;
const FORMULA = "Δ = b² − 4ac; if Δ > 0, x = (−b ± √Δ)/(2a); if Δ = 0, x = −b/(2a); if Δ < 0, there is no real solution.";

export const ERRORS_EN: Record<ErrorCode, { label: string; explain: (v: Vars) => string; method: string }> = {
  APPROXIMATION: { label: "Rounded value instead of the exact one", explain: (v) => `Your value is close, but it is rounded. The exact value is ${v.expected}.`, method: "Keep fractions and square roots in exact form." },
  SIGN_ERROR: { label: "Sign error", explain: (v) => `You have the right number with the wrong sign. The correct answer is ${v.expected}.`, method: "Check every minus sign again, especially in front of a bracket." },
  DELTA_SIGN: { label: "Used + 4ac in Δ", explain: (v) => `You added 4ac instead of subtracting it. With a = ${v.a}, b = ${v.b}, c = ${v.c}: Δ = ${v.delta}.`, method: "Δ = b² − 4ac is always a subtraction." },
  SQUARE_OF_NEGATIVE: { label: "Square of a negative number", explain: (v) => `b = ${v.b}, so b² = (${v.b})² is positive and Δ = ${v.delta}.`, method: "Write b² with brackets: (−3)² = 9." },
  FORGOT_SQUARE: { label: "b not squared", explain: (v) => `You used b instead of b². With b = ${v.b}, Δ = ${v.delta}.`, method: "The first term of Δ is b²." },
  DELTA_FACTOR: { label: "Factor 4 forgotten in Δ", explain: (v) => `You must subtract 4ac, not 2ac. Here Δ = ${v.delta}.`, method: "Δ = b² − 4ac." },
  COUNT_RULE: { label: "Number of solutions", explain: (v) => `Here Δ = ${v.delta}. Look at its sign again.`, method: "Δ > 0: two solutions; Δ = 0: one; Δ < 0: none." },
  MISSED_ROOTS: { label: "Solutions missed", explain: (v) => `There are solutions: ${v.expected}.`, method: "Do not conclude before you have solved the equation." },
  ROOTS_WITH_NEGATIVE_DELTA: { label: "Solutions given although there are none", explain: () => "This equation has no real solution (S = ∅).", method: "If Δ < 0, stop: S = ∅." },
  MISSING_ROOT: { label: "One solution is missing", explain: (v) => `What you found is right, but one solution is missing. The full set is ${v.expected}.`, method: "Look for every solution before you answer." },
  EXTRA_ROOT: { label: "One value too many", explain: (v) => `One of your values is not a solution. The solution set is ${v.expected}.`, method: "Check each value by substituting it back." },
  SIGN_ERROR_B: { label: "−b forgotten in the formula", explain: (v) => `You used b instead of −b. The correct answer is ${v.expected}.`, method: FORMULA },
  FORGOT_2A: { label: "Divided by a instead of 2a", explain: (v) => `You divided by a instead of 2a. The correct answer is ${v.expected}.`, method: FORMULA },
  FORGOT_SQRT: { label: "Used Δ instead of √Δ", explain: (v) => `The formula uses √Δ, not Δ. The correct answer is ${v.expected}.`, method: FORMULA },
  A_ZERO: { label: "a cannot be zero", explain: () => "a is the coefficient of x², it cannot be 0 here.", method: "Write the expression in the order x², x, constant." },
  ORDER_COEFF: { label: "a and c swapped", explain: () => "You swapped a and c. a goes with x², c is the constant.", method: "Write the expression in the order x², x, constant." },
  SIGN_COEFF: { label: "Sign of a coefficient", explain: (v) => `The sign is wrong for ${v.which}. The minus sign belongs to the coefficient.`, method: "In x² − 5x + 6, b = −5 (not 5)." },
  INVALID_IN_CONTEXT: { label: "Value rejected by the problem", explain: (v) => `This value does not fit the problem: ${v.reason} The answer is ${v.expected}.`, method: "Once the equation is solved, read the question again and keep only the values that make sense." },
  NOT_EQUIVALENT: { label: "Expression not equivalent", explain: (v) => `Your expression is not equal to the expected one (${v.expected}).`, method: "Expand and simplify both expressions, then compare them term by term." },
  SWAPPED_XY: { label: "x and y swapped", explain: (v) => `You swapped the two coordinates. The point is ${v.expected}.`, method: "Go along the horizontal axis first (x), then up or down (y)." },
};

/** Saisies illisibles : un message par code, sans reprendre le texte français. */
export const UNREADABLE_EN: Record<string, string> = {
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

/** Nom d'une erreur, dans la langue demandée (le code brut si l'erreur est inconnue). */
export const errorLabel = (code: string, locale: "fr" | "en" = "fr"): string =>
  Object.hasOwn(ERRORS, code) ? (locale === "en" ? ERRORS_EN : ERRORS)[code as ErrorCode].label : code;
