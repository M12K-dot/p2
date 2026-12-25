/**
 * Plateau de cartes mémo : quelle question est en main, quelle carte est
 * retournée, laquelle est posée. Règles pures, l'affichage est dans card-answers.
 */
export type MemoryState = { picked: string | null; seen: string | null };
type Values = Record<string, string>;

const nextFree = (parts: readonly string[], v: Values, but?: string) => parts.find((p) => p !== but && !v[p]) ?? null;
export const memoryStart = (parts: readonly string[], v: Values): MemoryState => ({ picked: nextFree(parts, v), seen: null });
export const ownerOf = (parts: readonly string[], v: Values, card: string) => parts.find((p) => v[p] === card) ?? null;

/** Toucher une carte du bas. Une carte déjà posée reste posée : on montre à qui elle est, et on peut alors la retirer. */
export function touchCard(parts: readonly string[], v: Values, s: MemoryState, card: string): MemoryState {
  const owner = ownerOf(parts, v, card);
  if (owner) return { picked: owner, seen: null };
  // toutes les questions ont leur carte : retourner celle-ci sert à changer d'avis pour la question en main
  return { picked: s.picked ?? parts[0] ?? null, seen: s.seen === card ? null : card };
}
/** « C'est elle » : la carte retournée va à la question en main, qui rend la sienne si elle en avait une. */
export function keepSeen(parts: readonly string[], v: Values, s: MemoryState): { values: Values; state: MemoryState } {
  if (!s.picked || !s.seen) return { values: v, state: s };
  const values = { ...v };
  for (const p of parts) if (values[p] === s.seen) values[p] = "";
  values[s.picked] = s.seen;
  return { values, state: { picked: nextFree(parts, values, s.picked), seen: null } };
}
export function takeBack(v: Values, s: MemoryState): { values: Values; state: MemoryState } {
  return s.picked && v[s.picked] ? { values: { ...v, [s.picked]: "" }, state: { picked: s.picked, seen: null } } : { values: v, state: s };
}
