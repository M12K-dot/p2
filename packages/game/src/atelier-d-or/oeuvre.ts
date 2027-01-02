import { C, CLAIR, TEINTE, cell, disc, petale, shape, shine, svg, wire, spirale } from "./email";
import type { Art, AtelierScene, P } from "./scene";

/** Une œuvre de quatre cases au plus : le totem d'un exposé, la fleur d'un schéma, le joyau d'un problème. */
export type Forme = "expose" | "schema" | "probleme";
export const TONS = [...TEINTE, C.porcelaine] as const;
const lame = (c: string, vide: boolean) => svg(170, 40, shape("M14 4H156L166 20 156 36H14L4 20Z", c, { w: 2.800, in: cell("M14 4H156L166 20H4Z", CLAIR[c] ?? "#ffffff", vide ? 1 : 0.85) + (vide ? "" : shine("M18 11H60", 2.800)) }));
const feuille = (c: string, vide: boolean) => svg(80, 100, shape(petale(40, 102, 16, 98, -Math.PI / 2, 0.5), c, { w: 2.800, in: cell(petale(40, 102, 16, 98, -Math.PI / 2 - 0.16, 0.26), CLAIR[c] ?? "#ffffff", vide ? 1 : 0.9) + (vide ? "" : shine("M24 34C25 26 28 20 32 16", 2.800)) }));
const quart = (c: string, vide: boolean) => svg(80, 80, shape("M76 76H6V34L34 6H76Z", c, { w: 2.800, in: cell("M76 76 6 34 34 6H76Z", CLAIR[c] ?? "#ffffff", vide ? 1 : 0.85) + (vide ? "" : shine("M16 32 32 16", 2.800)) }));
export const artOeuvre = (): Art => ({ ...Object.fromEntries(TONS.flatMap((c, i) => [[`lame-${i}`, lame(c, i === 4)], [`feuille-${i}`, feuille(c, i === 4)], [`quart-${i}`, quart(c, i === 4)]])), coeur: svg(60, 60, disc(30, 30, 24, C.safran, 2.600, cell("M30 6A24 24 0 0 0 14 48Z", "#ffe082") + wire(spirale(30, 30, 14, 1.800), 2))), cloison: svg(40, 40, disc(20, 20, 14, C.safran, 2.400)) });

type Cle = AtelierScene & { img: (k: string, x: number, y: number, u?: number, ox?: number, oy?: number) => Phaser.GameObjects.Image };
/** Où est le centre de chaque case, pour un œuvre de taille `t` (rayon) posée en (x, y). */
export function placesOeuvre(f: Forme, n: number, x: number, y: number, t: number): P[] {
  if (f === "expose") return Array.from({ length: n }, (_, i) => ({ x, y: y + (i - (n - 1) / 2) * t * 0.5 }));
  if (f === "schema") return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return { x: x + Math.cos(a) * t * 0.62, y: y + Math.sin(a) * t * 0.62 }; });
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].slice(0, n).map(([a, b]) => ({ x: x + a! * t * 0.46, y: y + b! * t * 0.46 }));
}
/** Dessine l'œuvre. `tons[c]` : teinte de la case, null si elle est vide. Rend les images, case par case. */
export function dessineOeuvre(s: AtelierScene, f: Forme, tons: readonly (number | null)[], x: number, y: number, t: number, depth = 100) {
  const S = s as unknown as Cle, n = tons.length, at = placesOeuvre(f, n, x, y, t), out = tons.map((c, i) => {
    const k = c === null ? 4 : c % 4, p = at[i]!; if (f === "expose") return S.img(`lame-${k}`, p.x + (i % 2 ? 1 : -1) * t * 0.05, p.y, (t * 1.74) / 170).setDepth(depth + i);
    if (f === "schema") return S.img(`feuille-${k}`, x, y, (t * 1.02) / 100, 0.5, 1.02).setAngle((i / n) * 360).setDepth(depth + i);
    const q = S.img(`quart-${k}`, x, y, (t * 0.98) / 80, 0.97, 0.97).setDepth(depth + i); q.setAngle([0, 90, 270, 180][i]!); return q;
  });
  if (f !== "expose") S.img("coeur", x, y, (t * 0.44) / 60).setDepth(depth + 9); return { cases: out, at };
}
