/**
 * Plateau de cartes mémo : quelle question est en main, quelles cartes ont été
 * retournées, laquelle est posée. Règles pures, l'affichage est dans card-answers.
 *
 * Un seul geste, toujours au même endroit : toucher la carte. La première fois
 * elle se retourne et le reste ; la seconde, elle va à la question en main. Aucun appui n'est sans effet.
 */
export type MemoryState = { picked: string | null; open: readonly string[] };
export type Move = "ouverte" | "posee" | "reprise";
type Values = Record<string, string>;

const nextFree = (parts: readonly string[], v: Values, but?: string) => parts.find((p) => p !== but && !v[p]) ?? null;
export const memoryStart = (parts: readonly string[], v: Values): MemoryState => ({ picked: nextFree(parts, v), open: parts.flatMap((p) => v[p] || []) });
export const ownerOf = (parts: readonly string[], v: Values, card: string) => parts.find((p) => v[p] === card) ?? null;

/** Une seule règle : la carte touchée va à la question en main. */
export function touchCard(parts: readonly string[], v: Values, s: MemoryState, card: string): { values: Values; state: MemoryState; move: Move } {
  const owner = ownerOf(parts, v, card), to = s.picked;
  // sa propre carte, ou plus aucune question en main : on la reprend
  if (owner && (!to || owner === to)) return { values: { ...v, [owner]: "" }, state: { picked: owner, open: s.open }, move: "reprise" };
  if (!owner && !s.open.includes(card)) return { values: v, state: { picked: to ?? nextFree(parts, v), open: [...s.open, card] }, move: "ouverte" };
  const values = { ...v, ...(owner ? { [owner]: "" } : {}), [to ?? nextFree(parts, v) ?? parts[0]!]: card };
  // la question à qui on vient de prendre sa carte passe en main : c'est elle qui attend
  return { values, state: { picked: owner ?? nextFree(parts, values), open: s.open }, move: owner ? "reprise" : "posee" };
}
