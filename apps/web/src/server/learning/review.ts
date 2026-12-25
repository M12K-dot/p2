import "server-only";
import { MEMO_KINDS, baseOfKey, idealLab, isBoard, isLab, memoOf, anySolutionOf, tipText, type AnswerSpec, type AnySolution, type Layout } from "@p2/pedagogy";

/**
 * Ce qu'on montre APRÈS la correction : chaque proposition du QCM avec sa
 * raison, et une technique pour retenir. Rien de tout cela ne part avec
 * l'énoncé : le navigateur ne le reçoit qu'une fois la réponse envoyée.
 */

type Lang = "fr" | "en";
export type OptionReview = { id: string; label: string; correct: boolean; why: string | null };
export type MemoTipView = { kind: string; label: string; text: string };
export type Review = { options: OptionReview[] | null; memo: MemoTipView | null; /** Plateau de manipulation : la bonne construction, à montrer sur celle de l'élève. */ board?: AnySolution; /** Plateau de physique ou de chimie : la même chose, écrite comme le plateau l'écrirait. */ lab?: string; /** Point à placer : sa vraie place. */ point?: { x: number; y: number } };

/** Pourquoi la bonne réponse est juste : ce que dit l'énoncé, sinon la solution quand elle tient en une phrase ou deux. */
function whyRight(spec: Extract<AnswerSpec, { type: "MULTIPLE_CHOICE" }>, solution: string[], generator: string | null | undefined): string | null {
  const own = spec.explanations[spec.correct];
  if (own) return own;
  if (generator?.startsWith("memo-")) return null; // la carte se lit déjà : question et réponse
  const all = solution.join(" ");
  return all.length <= 170 ? all || null : solution[0]!.length <= 170 ? solution[0]! : null;
}

export function reviewOf(spec: AnswerSpec, solution: string[], generator: string | null | undefined, lang: Lang, turn: number): Review {
  const options = spec.type === "MULTIPLE_CHOICE" ? spec.options.map((o) => ({ id: o.id, label: o.label, correct: o.id === spec.correct, why: o.id === spec.correct ? whyRight(spec, solution, generator) : spec.explanations[o.id] ?? null })) : null;
  const base = generator ? baseOfKey(generator) : null;
  // une technique différente d'une manche à l'autre ; la version « base » ne sort jamais du programme de la classe
  const tips = base ? memoOf(base, true).tips : [], tip = tips.length ? tips[Math.abs(turn) % tips.length]! : null;
  return { options, memo: tip ? { kind: tip[0], label: MEMO_KINDS[tip[0]][lang === "en" ? 1 : 0], text: tipText(tip, lang) } : null, ...(isBoard(spec) ? { board: anySolutionOf(spec) } : isLab(spec) ? { lab: idealLab(spec) } : spec.type === "POINT" ? { point: { x: spec.x, y: spec.y } } : {}) };
}

/**
 * Indices d'un exercice. Un QCM d'au moins trois choix gagne un dernier indice :
 * un leurre écarté, avec sa raison. Avec deux choix, ce serait donner la réponse.
 */
export function hintsOf(i: { spec: AnswerSpec; hints: string[]; lang: Lang; layout?: Layout | undefined }): string[] {
  const s = i.spec;
  if (s.type !== "MULTIPLE_CHOICE" || s.options.length < 3) return i.hints;
  // une copie se lit de haut en bas : on n'écarte qu'une ligne d'avant l'erreur, les autres la désigneraient
  const upTo = i.layout === "copy" ? s.options.findIndex((o) => o.id === s.correct) : s.options.length;
  const out = s.options.slice(0, upTo).find((o) => o.id !== s.correct && s.explanations[o.id]);
  if (!out) return i.hints;
  return [...i.hints, i.lang === "en" ? `You can rule out "${out.label}". ${s.explanations[out.id]}` : `Tu peux écarter « ${out.label} ». ${s.explanations[out.id]}`];
}
