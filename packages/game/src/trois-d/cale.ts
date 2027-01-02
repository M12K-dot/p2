import type { Place } from "./types";

/** Ce dont la caméra se décale pendant le choix : `monte`, part de la hauteur ; `recul`, 1 ou un peu plus. */
export type Calage = { monte: number; recul: number };
/** Aucun décalage. */ export const SANS_CALAGE: Calage = { monte: 0, recul: 1 };
/**
 * De combien remonter pour qu'aucun point à toucher ne soit sous les commandes, qui couvrent `panneau` de la hauteur et
 * `largeur` de la largeur, au milieu et en bas. Si le haut manque alors de place, la caméra recule. `deja` : le calage
 * avec lequel ces points ont été posés. Rend null quand il n'y a rien à éviter.
 */
export function calage(l: readonly Place[], W: number, H: number, panneau: number, largeur: number, deja: Calage): Calage | null {
  const bas = 0.965 - panneau, demi = largeur / 2 + 0.03; let haut = 1, fond = -1;
  for (const p of l) { const x = p.x / W, y = p.y / H; if (!p.vu || x < 0 || x > 1 || y < -0.3 || y > 1.3) continue; const u = (y - 0.5 + deja.monte) * deja.recul; haut = Math.min(haut, u); if (Math.abs(x - 0.5) < demi) fond = Math.max(fond, u); }
  if (fond < -0.5) return null; let recul = 1, monte = fond - (bas - 0.5);
  if (monte > 0 && haut + 0.5 - monte < 0.1) { recul = Math.min(1.35, Math.max(1, (fond - haut) / (bas - 0.1))); monte = fond / recul - (bas - 0.5); }
  return { monte: Math.min(0.3, Math.max(0, monte)), recul };
}
