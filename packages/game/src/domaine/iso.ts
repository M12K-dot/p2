/**
 * Le trait du Domaine : une maquette isométrique, sans contour. Chaque volume a trois tons, le
 * dessus à la lumière, la gauche à mi-jour, la droite dans l'ombre violette. Tout est fait de
 * polygones : la même maquette se dessine dans une scène de jeu ou dans une page.
 */
export type Ink = { poly(pts: readonly number[], fill: string, a?: number): void };
export type P = readonly [number, number];
/** Trois tons : dessus, face gauche, face droite. */
export type Mat = readonly [string, string, string];

export const C = { encre: "#2b1f47", prune: "#4a3570", papier: "#fff6ea", sable: "#f6dcc6", corail: "#ef5b4c", or: "#ffc857", lueur: "#ffe9a3", menthe: "#3fb39a", ciel: "#5b8fe6", mauve: "#a98bd6", rose: "#f28aa0", ombre: "#1d1536" } as const;
export const MATS = {
  rose: ["#ffd3bd", "#f29a86", "#c4657f"], creme: ["#fff5e6", "#f6d0bb", "#cb95aa"], herbe: ["#a9e0b4", "#5fb79c", "#3b7c8c"], haie: ["#6fc79b", "#379484", "#285f77"], lilas: ["#d3c8f5", "#9a8cd8", "#695cae"], nuit: ["#7468bf", "#4d4494", "#362f70"],
  or: ["#ffeaa8", "#fbbd5c", "#cf8154"], bois: ["#efbd92", "#c07f66", "#8c5366"], pierre: ["#ece3ee", "#b9a9ca", "#8d7daa"], eau: ["#a8e6e6", "#5fb9cb", "#3f86b0"], tuile: ["#ff9d7e", "#e0605c", "#a4416a"], terre: ["#d79a83", "#a4657a", "#714669"], corail: ["#ff8f7b", "#ef5b4c", "#b83e5f"], papier: ["#fffaf0", "#f3e2d3", "#cdb2c0"],
} as const satisfies Record<string, Mat>;
export type MatName = keyof typeof MATS;

const h2 = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number): string => { const x = h2(a), y = h2(b); return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`; };
export const hex = (s: string) => parseInt(s.slice(1), 16);
export const tone = (m: Mat, to: string, t: number): Mat => [mix(m[0], to, t), mix(m[1], to, t), mix(m[2], to, t)];

/** Encre d'une page : des polygones SVG. */
export class SvgInk implements Ink {
  private out: string[] = [];
  poly(pts: readonly number[], fill: string, a = 1) { let d = ""; for (let i = 0; i < pts.length; i += 2) d += `${i ? "L" : "M"}${pts[i]!.toFixed(1)} ${pts[i + 1]!.toFixed(1)}`; this.out.push(`<path d="${d}Z" fill="${fill}"${a < 1 ? ` opacity="${a}"` : ""}/>`); }
  raw(s: string) { this.out.push(s); }
  get body() { return this.out.join(""); }
}
/** Un disque, assez rond pour l'œil. */
export const disc = (x: number, y: number, rx: number, ry = rx, n = 22, from = 0, to = Math.PI * 2): number[] => { const p: number[] = []; for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; p.push(x + Math.cos(a) * rx, y + Math.sin(a) * ry); } return p; };
/** Un trait épais, coudes compris. */
export function stroke(ink: Ink, pts: readonly number[], w: number, fill: string, a = 1) {
  for (let i = 0; i + 3 < pts.length; i += 2) { const [x, y, z, t] = [pts[i]!, pts[i + 1]!, pts[i + 2]!, pts[i + 3]!], l = Math.hypot(z - x, t - y) || 1, nx = (-(t - y) / l) * (w / 2), ny = ((z - x) / l) * (w / 2); ink.poly([x + nx, y + ny, z + nx, t + ny, z - nx, t - ny, x - nx, y - ny], fill, a); if (i) ink.poly(disc(x, y, w / 2, w / 2, 10), fill, a); }
}

/** Le repère : `u` pixels pour une demi-case. x part vers le bas à droite, y vers le bas à gauche, z monte. */
export class Iso {
  /** Teinte de l'heure, posée sur tous les volumes. */
  constructor(public ink: Ink, public u: number, public ox: number, public oy: number, public hour: string = C.encre, public dim = 0) {}
  sx(x: number, y: number) { return this.ox + (x - y) * this.u; }
  sy(x: number, y: number, z = 0) { return this.oy + ((x + y) * this.u) / 2 - z * this.u; }
  at(x: number, y: number, z = 0): { x: number; y: number } { return { x: this.sx(x, y), y: this.sy(x, y, z) }; }
  private pts(ps: readonly (readonly [number, number, number])[]) { return ps.flatMap(([x, y, z]) => [this.sx(x, y), this.sy(x, y, z)]); }
  shade(c: string) { return this.dim ? mix(c, this.hour, this.dim) : c; }
  face(ps: readonly (readonly [number, number, number])[], c: string, a = 1) { this.ink.poly(this.pts(ps), this.shade(c), a); }
  /** Une face éclairée d'elle-même : la nuit ne l'assombrit pas. */
  glow(ps: readonly (readonly [number, number, number])[], c: string, a = 1) { this.ink.poly(this.pts(ps), c, a); }
  top(x: number, y: number, z: number, w: number, d: number, c: string, a = 1) { this.face([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], c, a); }
  /** Bas de la face gauche : le plan y = constante. */
  left(x: number, y: number, z: number, w: number, h: number, c: string, a = 1) { this.face([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], c, a); }
  /** Face droite : le plan x = constante. */
  right(x: number, y: number, z: number, d: number, h: number, c: string, a = 1) { this.face([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], c, a); }
  box(x: number, y: number, z: number, w: number, d: number, h: number, m: Mat, a = 1) { this.left(x, y + d, z, w, h, m[1], a); this.right(x + w, y, z, d, h, m[2], a); this.top(x, y, z + h, w, d, m[0], a); }
  /** Une dalle biseautée : un bord clair, comme une tranche de carton. */
  slab(x: number, y: number, z: number, w: number, d: number, h: number, m: Mat, lip = 0.06) { this.box(x, y, z, w, d, h, m); this.top(x + lip, y + lip, z + h, w - lip * 2, d - lip * 2, mix(m[0], m[1], 0.16)); }
  /** Un toit à quatre pans, avec son débord. */
  roof(x: number, y: number, z: number, w: number, d: number, h: number, m: Mat, over = 0.12) {
    const a = x - over, b = y - over, W = w + over * 2, D = d + over * 2, k = Math.min(W, D) / 2, r1: [number, number, number] = W >= D ? [a + k, b + D / 2, z + h] : [a + W / 2, b + k, z + h], r2: [number, number, number] = W >= D ? [a + W - k, b + D / 2, z + h] : [a + W / 2, b + D - k, z + h];
    this.top(a, b, z, W, D, m[2]); this.face([[a, b, z], [a + W, b, z], r2, r1], mix(m[0], m[1], 0.2)); this.face([[a, b, z], [a, b + D, z], r1], mix(m[0], m[1], 0.4));
    this.face([[a, b + D, z], [a + W, b + D, z], W >= D ? r2 : r2, W >= D ? r1 : r2], m[1]); if (W < D) this.face([[a, b, z], [a, b + D, z], r2, r1], mix(m[0], m[1], 0.4));
    this.face(W >= D ? [[a + W, b, z], [a + W, b + D, z], r2] : [[a + W, b, z], [a + W, b + D, z], r2, r1], m[2]);
  }
  /** Une ouverture en arche sur la face gauche (`side` 0) ou droite (1). `w` et `h` en cases. */
  arch(side: 0 | 1, x: number, y: number, z: number, w: number, h: number, c: string, a = 1, glow = false) {
    const k = w / 2, ps: [number, number, number][] = [], put = (t: number, v: number) => ps.push(side === 0 ? [x + t, y, z + v] : [x, y + t, z + v]); put(0, 0);
    for (let i = 0; i <= 10; i++) { const q = Math.PI * (1 - i / 10); put(k + Math.cos(q) * k, h - k * 0.9 + Math.sin(q) * k * 0.9); } put(w, 0); (glow ? this.glow : this.face).call(this, ps, c, a);
  }
  /** Marches qui montent vers x décroissant. */
  stairs(x: number, y: number, z: number, w: number, d: number, h: number, n: number, m: Mat) { for (let i = 0; i < n; i++) this.box(x + (w * i) / n, y, z, w / n, d, h * (1 - i / n), m); }
  /** Un cylindre debout. */
  drum(x: number, y: number, z: number, r: number, h: number, m: Mat) {
    const c = this.at(x, y, z), t = this.at(x, y, z + h), rx = r * this.u * 1.18, ry = rx / 2, l: number[] = [], q: number[] = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI - (Math.PI / 2) * (i / 10); l.push(c.x + Math.cos(a) * rx, c.y + Math.sin(a) * ry); } l.push(t.x, t.y + ry, t.x - rx, t.y);
    for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - (Math.PI / 2) * (i / 10); q.push(c.x + Math.cos(a) * rx, c.y + Math.sin(a) * ry); } q.push(t.x + rx, t.y, t.x, t.y + ry);
    this.ink.poly(l, this.shade(m[1])); this.ink.poly(q, this.shade(m[2])); this.ink.poly(disc(t.x, t.y, rx, ry), this.shade(m[0]));
  }
  shadow(x: number, y: number, z: number, r: number, a = 0.22) { const p = this.at(x, y, z); this.ink.poly(disc(p.x, p.y, r * this.u * 1.1, r * this.u * 0.55), C.ombre, a); }
}
