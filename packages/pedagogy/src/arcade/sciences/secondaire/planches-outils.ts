/** Outils de dessin des planches du secondaire : courbes lissées, poses, tubes, semis et traits de rappel. */
import { type Shape, type Spot, line, path } from "../kit";
import type { Planche } from "./planches";

export type P = readonly [number, number];
type Ton = NonNullable<Extract<Shape, { d: string }>["stroke"]>;
const n = (x: number) => Number(x.toFixed(1));
const pt = (x: number, y: number) => `${n(x)} ${n(y)}`;

/** Courbe lisse qui passe par tous les points, fermée ou non. */
export function lisse(p: readonly P[], ferme = true): string {
  const L = p.length, at = (i: number) => (ferme ? p[(i + L) % L]! : p[Math.min(L - 1, Math.max(0, i))]!);
  let d = `M${pt(...at(0))}`;
  for (let i = 0; i < (ferme ? L : L - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${pt(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${pt(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${pt(...c)}`;
  }
  return ferme ? `${d}z` : d;
}
/** Déplace, tourne (degrés), agrandit ou retourne un tracé fait de couples « x y » absolus (M, L, C, Q, z). */
export function pose(d: string, x: number, y: number, a = 0, k = 1, miroir = false): string {
  const c = Math.cos((a * Math.PI) / 180) * k, s = Math.sin((a * Math.PI) / 180) * k;
  return d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, u: string, v: string) => { const p = Number(u) * (miroir ? -1 : 1), q = Number(v); return pt(x + p * c - q * s, y + p * s + q * c); });
}
/** Ellipse, tournée de `a` degrés. */
export function ovale(x: number, y: number, rx: number, ry: number, a = 0): string {
  const u = rx * 0.5523, v = ry * 0.5523;
  return pose(`M${-rx} 0C${-rx} ${-v} ${-u} ${-ry} 0 ${-ry}C${u} ${-ry} ${rx} ${-v} ${rx} 0C${rx} ${v} ${u} ${ry} 0 ${ry}C${-u} ${ry} ${-rx} ${v} ${-rx} 0z`.replace(/(\d)e-\d+/g, "$1"), x, y, a);
}
/** Arc de cercle ou d'ellipse, du degré `a` au degré `b` (0 à droite, 90 en bas). */
export function arc(x: number, y: number, rx: number, ry: number, a: number, b: number, suite = false): string {
  const N = Math.max(2, Math.ceil(Math.abs(b - a) / 30)), t = (((b - a) / N) * Math.PI) / 180, f = (4 / 3) * Math.tan(t / 4), q = (i: number) => (a * Math.PI) / 180 + i * t;
  let d = `${suite ? "L" : "M"}${pt(x + rx * Math.cos(q(0)), y + ry * Math.sin(q(0)))}`;
  for (let i = 0; i < N; i++) {
    const [c, s, C, S] = [Math.cos(q(i)), Math.sin(q(i)), Math.cos(q(i + 1)), Math.sin(q(i + 1))];
    d += `C${pt(x + rx * (c - f * s), y + ry * (s + f * c))} ${pt(x + rx * (C + f * S), y + ry * (S - f * C))} ${pt(x + rx * C, y + ry * S)}`;
  }
  return d;
}
/** Tube : un tracé épais avec ses deux bords. */
export const tube = (d: string, w: number, fill: Ton = "white", bord: Ton = "ink", e = 1.6): Shape[] => [path(d, bord, { w: w + 2 * e }), path(d, fill, { w })];
/** Points de texture, en un seul tracé. */
export const pointille = (p: readonly P[]): string => p.map(([x, y]) => `M${pt(x, y)}h.1`).join("");
/** Semis régulier mais irrégulier d'aspect, toujours le même : `N` points dans un rectangle, gardés si `dans` le veut. */
export function semis(x: number, y: number, w: number, h: number, N: number, dans: (x: number, y: number) => boolean = () => true): P[] {
  const out: P[] = [];
  for (let i = 1; out.length < N && i < N * 12; i++) { const u = x + ((i * 0.754877666) % 1) * w, v = y + ((i * 0.569840291) % 1) * h; if (dans(u, v)) out.push([n(u), n(v)]); }
  return out;
}
/** Points d'une ligne droite, sommets d'un tracé brisé. */
export const brise = (p: readonly P[], ferme = true): string => `M${p.map((q) => pt(...q)).join("L")}${ferme ? "z" : ""}`;

/** Une ondulation de x0 à x1, d'amplitude `a` et de longueur d'onde `L`, qui s'amorce en douceur. */
export const onde = (x0: number, x1: number, y: number, a: number, L: number, dx = 4): P[] => Array.from({ length: Math.round((x1 - x0) / dx) + 1 }, (_, i): P => [x0 + i * dx, y + a * Math.min(1, (i * dx) / (L / 2)) * Math.sin((2 * Math.PI * i * dx) / L)]);

/** Case à légender et point nommé : [x, y, largeur, français, anglais, xPoint, yPoint, côté de départ, ou abscisse de départ sous (ou sur) la case]. */
export type Repere = readonly [x: number, y: number, w: number, fr: string, en: string, px: number, py: number, cote?: "g" | "d" | "h" | "b" | number];
const H = 28;
/** Une planche de 360 de large : le dessin, puis les traits de rappel et leurs points. */
export function planche(h: number, dessin: readonly Shape[], reperes: readonly Repere[]): Planche {
  const traits = reperes.map(([x, y, w, , , px, py, c]): readonly [number, number, number, number] => {
    const gx = Math.max(x - px, px - x - w, 0), gy = Math.max(y - py, py - y - H, 0), cote = typeof c === "string" ? c : c === undefined && gx > gy ? (px > x ? "d" : "g") : py > y ? "b" : "h", cx = typeof c === "number" ? c : Math.min(x + w - 10, Math.max(x + 10, px));
    return cote === "g" ? [x, y + H / 2, px, py] : cote === "d" ? [x + w, y + H / 2, px, py] : [cx, cote === "b" ? y + H : y, px, py];
  });
  return {
    w: 360, h, spots: reperes.map(([x, y, w, fr, en]): Spot => [x, y, w, H, fr, en]),
    pic: [...dessin, path(traits.map(([a, b, c, d]) => `M${pt(a, b)}L${pt(c, d)}`).join(""), "white", { w: 3 }), ...traits.map(([a, b, c, d]) => line(n(a), n(b), c, d, "mute", 1.2)),
      path(traits.map(([, , c, d]) => `M${n(c - 2.5)} ${d}a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0`).join(""), "white", { fill: "ink", w: 1 })],
  };
}
