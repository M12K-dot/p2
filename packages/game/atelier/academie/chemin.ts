/** Un dessin au trait (chemin SVG en coordonnées absolues, carré de 100) changé en volume : des tuyaux qui suivent ses lignes. */
import { ajoute, tuyau, type Maille, type Matiere, type V3 } from "../maille";

/** Les lignes d'un chemin : M, L, H, V, C, S, Z. `pas` : écart visé entre deux points, dans l'unité du dessin. */
export function lignes(d: string, pas = 4): { p: [number, number][]; ferme: boolean }[] {
  const mots = d.match(/[MLHVCSZ]|-?\d*\.?\d+/g) ?? [], out: { p: [number, number][]; ferme: boolean }[] = []; let i = 0, cmd = "", x = 0, y = 0, cx = 0, cy = 0, l: [number, number][] = [];
  const n = () => Number(mots[i++]), va = (a: number, b: number) => { const k = Math.max(1, Math.round(Math.hypot(a - x, b - y) / pas)); for (let j = 1; j <= k; j++) l.push([x + ((a - x) * j) / k, y + ((b - y) * j) / k]); x = a; y = b; };
  const courbe = (a: number, b: number, c: number, e: number, f: number, g: number) => { const L = Math.hypot(a - x, b - y) + Math.hypot(c - a, e - b) + Math.hypot(f - c, g - e), k = Math.max(3, Math.round(L / pas)); for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t; l.push([u ** 3 * x + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * f, u ** 3 * y + 3 * u * u * t * b + 3 * u * t * t * e + t ** 3 * g]); } cx = c; cy = e; x = f; y = g; };
  while (i < mots.length) {
    if (/[A-Z]/.test(mots[i]!)) cmd = mots[i++]!; const avant = [x, y] as const;
    if (cmd === "M") { x = n(); y = n(); l = [[x, y]]; out.push({ p: l, ferme: false }); cmd = "L"; }
    else if (cmd === "L") va(n(), n()); else if (cmd === "H") va(n(), y); else if (cmd === "V") va(x, n());
    else if (cmd === "C") courbe(n(), n(), n(), n(), n(), n()); else if (cmd === "S") courbe(2 * avant[0] - cx, 2 * avant[1] - cy, n(), n(), n(), n());
    else if (cmd === "Z") { const o = out.at(-1)!; o.ferme = true; va(o.p[0]![0], o.p[0]![1]); cmd = "M"; }
    if (cmd !== "C" && cmd !== "S") { cx = x; cy = y; }
  }
  return out;
}
/** Pose le dessin, centré, haut de `taille` mètres, face à +Z. */
export function trace(m: Maille, d: string, taille: number, r: number, mat: Matiere, z = 0, pas = 4, k = 6): Maille {
  for (const { p } of lignes(d, pas)) { const q = p.map(([x, y]): V3 => [((x - 50) / 100) * taille, ((50 - y) / 100) * taille, z]).filter((a, i, l) => !i || Math.hypot(a[0] - l[i - 1]![0], a[1] - l[i - 1]![1]) > 1e-4); if (q.length > 1) ajoute(m, tuyau(q, r, Math.max(1, q.length - 1), k), mat); }
  return m;
}
