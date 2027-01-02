/** Les pensionnaires du Domaine : petites silhouettes en cape, sans contour, deux tons par volume. */
import { C, SvgInk, disc, mix, stroke, type Ink } from "./iso";

export type PionLook = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const SKIN = ["#a86a48", "#7a4a35", "#c48a62", "#5a352b"], HAIR = ["#2a1c33", "#4a2a2c", "#7a3f38", "#3d3358", "#a8653c", "#cfc3d8"];
export const CAPES = ["#ef5b4c", "#f9ae33", "#3fb39a", "#5b8fe6", "#c65a9e"] as const;
/** Couleurs des groupes, dans l'ordre. */
export const GROUPES = ["#f9ae33", "#5b8fe6"] as const;

/**
 * Dessine un pensionnaire, pieds en (x, y), haut de `h`. `carry` : ce qu'il tient ; `back` : de dos ;
 * `cape` : couleur imposée.
 */
export function pion(ink: Ink, l: PionLook, x: number, y: number, h: number, o: { cape?: string; back?: boolean; lamp?: boolean; walk?: boolean; ghost?: boolean } = {}) {
  const k = h / 100, a = o.ghost ? 0.4 : 1, q = (...p: number[]) => p.map((v, i) => (i % 2 ? y + v * k : x + v * k)), F = (c: string, ...p: number[]) => ink.poly(q(...p), c, a), O = (cx: number, cy: number, r: number, c: string, ry = r) => ink.poly(disc(x + cx * k, y + cy * k, r * k, ry * k, 18), c, a);
  const cape = o.cape ?? CAPES[l.outfit % 5]!, dark = mix(cape, C.encre, 0.32), skin = SKIN[l.skin % 4]!, shade = mix(skin, C.encre, 0.28), hair = HAIR[l.hairColor % 6]!, hs = mix(hair, "#ffffff", 0.16);
  ink.poly(disc(x, y, 21 * k, 8 * k), C.ombre, 0.24 * a);
  // les bottes
  if (o.walk) { F(C.encre, -13, -14, -4, -14, -8, 1, -18, 0); F(mix(C.encre, "#ffffff", 0.12), 4, -14, 13, -14, 18, -4, 10, 0); } else { F(C.encre, -11, -14, -2, -14, -2, 1, -13, 1); F(mix(C.encre, "#ffffff", 0.12), 2, -14, 11, -14, 13, 1, 2, 1); }
  // derrière la tête : les coiffures qui tombent
  if (l.hair % 8 === 1) O(0, -72, 27, hair, 25); if (l.hair % 8 === 5) F(hair, -21, -74, 21, -74, 24, -40, -24, -40); if (l.hair % 8 === 2) { O(-22, -68, 11, hair); O(22, -68, 11, hair); }
  // la cape : un cône à deux pans, un ourlet
  F(cape, 0, -56, -11, -52, -25, -10, 0, -6); F(dark, 0, -56, 11, -52, 25, -10, 0, -6); F(mix(cape, "#ffffff", 0.3), -25, -10, 0, -6, 0, -10, -24, -14); F(cape, 25, -10, 0, -6, 0, -10, 24, -14);
  if (o.lamp) { stroke(ink, q(20, -34, 29, -30), 4 * k, dark, a); O(31, -20, 15, C.lueur); ink.poly(disc(x + 31 * k, y - 20 * k, 9 * k), C.or, a); F(C.encre, 25, -31, 37, -31, 34, -35, 28, -35); }
  // la tête
  if (o.back) { O(0, -72, 20, hair); O(-5, -76, 12, hs); }
  else {
    O(0, -71, 19, skin); ink.poly(disc(x, y - 71 * k, 19 * k, 19 * k, 12, -Math.PI / 2, Math.PI / 2), shade, 0.45 * a);
    const ey = -69; if (l.eyes % 4 === 1) { F(C.encre, -11, ey - 1, -4, ey - 1, -4, ey + 2, -11, ey + 2); F(C.encre, 4, ey - 1, 11, ey - 1, 11, ey + 2, 4, ey + 2); } else { for (const s of [-7.5, 7.5]) { if (l.eyes % 4 === 2) O(s, ey, 5, C.papier); O(s, ey, l.eyes % 4 === 2 ? 2.6 : 2.9, C.encre, l.eyes % 4 === 3 ? 2 : 3.6); } }
    F(C.encre, -4, -60, 4, -60, 3, -58, -3, -58);
    if (l.mark % 5 === 1) { stroke(ink, q(-12, ey, -3, ey), 1.6 * k, C.papier, a); O(-7.5, ey, 6.4, C.papier); O(7.500, ey, 6.4, C.papier); O(-7.5, ey, 2.8, C.encre); O(7.5, ey, 2.8, C.encre); } if (l.mark % 5 === 2) F(C.or, -16, -63, -9, -65, -9, -62, -16, -60); if (l.mark % 5 === 3) for (const s of [-12, -9, 9, 12]) O(s, -63, 1.1, shade);
  }
  const cap = () => { F(hair, -20, -70, -19, -84, -10, -93, 4, -94, 16, -87, 20, -70, 10, -80, -8, -80); F(hs, -15, -82, -8, -90, 2, -91, -6, -84); };
  switch (l.hair % 8) {
    case 0: cap(); break;
    case 1: O(0, -84, 22, hair, 14); O(-7, -89, 9, hs, 5); break;
    case 2: cap(); break;
    case 3: cap(); O(0, -97, 10, hair); O(-3, -99, 5, hs); break;
    case 4: F(hair, -20, -70, -25, -88, -13, -86, -9, -100, 1, -89, 12, -100, 13, -86, 25, -86, 20, -70, 8, -80, -8, -80); break;
    case 5: cap(); break;
    case 6: F(CAPES[(l.outfit + 2) % 5]!, -21, -74, -18, -90, 0, -96, 18, -90, 21, -74, 0, -80); F(mix(CAPES[(l.outfit + 2) % 5]!, C.encre, 0.3), 0, -96, 18, -90, 21, -74, 0, -80); F(CAPES[(l.outfit + 2) % 5]!, 17, -80, 30, -70, 24, -64, 16, -72); break;
    default: F(hair, -19, -74, -16, -88, 0, -93, 16, -88, 19, -74, 8, -82, -8, -82); break;
  }
}
/** Un pensionnaire dans un cadre de 80 sur 116. */
export function pionSvg(l: PionLook, o: Parameters<typeof pion>[5] = {}): string { const ink = new SvgInk(); pion(ink, l, 40, 107, 100, o); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 116" width="80" height="116">${ink.body}</svg>`; }
