/**
 * Toucher une carte, ou faire défiler la page en posant le doigt dessus : sur un petit écran, la table dépasse
 * et les deux gestes commencent pareil. Une carte ne répond donc que si le doigt se lève là où il s'est posé.
 * Les places sont celles de l'écran, pas de la page : pendant un défilement, la page suit le doigt.
 */
export type Appui = { /** La pièce sous le doigt. */ cle: string; x: number; y: number; /** Défilement de la page. */ page: number };
export const MARGE = 14;
export const vraiToucher = (pose: Appui | null, leve: Appui, annule: boolean): boolean =>
  !annule && !!pose && pose.cle === leve.cle && Math.hypot(pose.x - leve.x, pose.y - leve.y) <= MARGE && Math.abs(pose.page - leve.page) <= 4;

/** Où est le doigt (ou la souris) sur l'écran. */
export function surEcran(e: unknown): { x: number; y: number } {
  const t = e as { changedTouches?: ArrayLike<{ clientX: number; clientY: number }>; clientX?: number; clientY?: number } | undefined, d = t?.changedTouches?.[0] ?? t;
  return { x: d?.clientX ?? 0, y: d?.clientY ?? 0 };
}
