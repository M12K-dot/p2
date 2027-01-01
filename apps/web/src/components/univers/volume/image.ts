/** L’image choisie par l’élève sur cet appareil, pour tous les univers. `auto` : l’appareil décide, et baisse d’un cran s’il peine. */
export const IMAGES = ["auto", "haute", "moyenne", "legere", "dessin"] as const;
export type ImageVoulue = (typeof IMAGES)[number];
const CLE = "p2-univers-image", AIDE = "p2-univers-visee";
export function lisImage(): ImageVoulue { try { const x = localStorage.getItem(CLE) as ImageVoulue; return IMAGES.includes(x) ? x : "auto"; } catch { return "auto"; } }
export function garde(x: ImageVoulue): void { try { localStorage.setItem(CLE, x); } catch { /* navigation privée : ce choix ne vaut que pour cette page */ } }
/** L'aide à la visée disparaît une fois le geste réussi deux fois. */
export const saitViser = (): boolean => { try { return Number(localStorage.getItem(AIDE)) >= 2; } catch { return false; } };
export const aVise = (): void => { try { localStorage.setItem(AIDE, String((Number(localStorage.getItem(AIDE)) || 0) + 1)); } catch { /* rien */ } };
/** Cet appareil sait-il dessiner en volume ? Essayé sur une toile jetée aussitôt, sans charger le moteur 3D. */
export function saitVolume(): boolean {
  try {
    const g = document.createElement("canvas").getContext("webgl2"); if (!g) return false;
    const ok = !!(g.getExtension("EXT_color_buffer_float") ?? g.getExtension("EXT_color_buffer_half_float")); g.getExtension("WEBGL_lose_context")?.loseContext(); return ok;
  } catch { return false; }
}
