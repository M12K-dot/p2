/**
 * Où faire défiler la page pour que la bonne construction soit vraiment sous
 * les yeux : entre l'en-tête du site et la barre collée en bas de l'écran.
 */
const HEADER = 72, GAP = 10;

/** Déplacement vertical, en pixels. Ce qui tient est centré ; ce qui est plus haut que la place libre commence en haut. */
export function shiftFor(r: { top: number; height: number }, screen: number, covered: number): number {
  const free = screen - HEADER - covered;
  return Math.round(r.height <= free ? r.top - HEADER - (free - r.height) / 2 : r.top - HEADER - GAP);
}

/** Vrai si la correction se dessine sur le plateau lui-même. */
export const drawn = (r: { board?: unknown; lab?: unknown; point?: unknown }) => !!r.board || r.lab !== undefined || !!r.point;

/** `panel` : la question ; `after` : le bloc de correction, sous la question. */
export function showCorrection(panel: HTMLElement | null, after: HTMLElement | null, review: { board?: unknown; lab?: unknown; point?: unknown; options?: unknown }): void {
  const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, behavior = smooth ? "smooth" : "auto";
  const good = drawn(review) ? panel?.querySelector<Element>("[data-bonne]") ?? panel?.querySelector<Element>("[data-jeu]") : null;
  if (!good || !panel) { (review.options ? panel : after)?.scrollIntoView({ behavior, block: "start" }); return; }
  const bar = panel.ownerDocument.querySelector<HTMLElement>("[data-barre]"), covered = bar ? bar.offsetHeight + (parseFloat(getComputedStyle(bar).bottom) || 0) : 0;
  // le dessin avec sa légende si tout tient, sinon le dessin seul
  const picture = good.closest("svg") ?? good, whole = picture.closest("fieldset") ?? picture, free = window.innerHeight - HEADER - covered;
  const target = whole.getBoundingClientRect().height <= free ? whole : picture;
  window.scrollBy({ top: shiftFor(target.getBoundingClientRect(), window.innerHeight, covered), behavior });
}
