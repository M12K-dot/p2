import type { cites } from "@p2/pedagogy/client";
import { MOTIF, type Nom } from "./icones";
import { habitant } from "./gens";
import { C, blason, dalle, feuille, mix, r1, signe, teinte, type XY } from "./iso";
import type { CitesModel, CitesSeat, Geste } from "./types";

/**
 * Une scène est d'abord un plan : des images, des textes et des zones à toucher, calculés d'un coup pour
 * une taille d'écran. Aucun navigateur n'est nécessaire, donc les essais vérifient que rien n'est coupé,
 * caché ou superposé, sur un petit téléphone aussi. `scene.ts` se contente de le faire vivre.
 */
export type Sprite = { id: string; svg: string; w: number; h: number; x: number; y: number; z: number; /** Balancement, en pixels. */ flotte: number; alpha: number };
export type Texte = { id: string; t: string; x: number; y: number; s: number; c: string; ax: number; gras: boolean; l: number; h: number; z: number; /** Un halo, pour un texte posé sur le décor. */ halo: string | null };
export type Zone = { id: string; geste: Geste; x: number; y: number; rx: number; ry: number; losange: boolean; ok: boolean; sel: boolean };
export type Plan = { W: number; H: number; fond: string; sprites: Sprite[]; textes: Texte[]; zones: Zone[]; ancres: Record<string, XY> };

const L: Record<string, number> = { " ": 20, a: 56, b: 59, c: 55, d: 59, e: 56, f: 31, g: 59, h: 58, i: 25, j: 25, k: 54, l: 25, m: 86, n: 58, o: 60, p: 59, q: 59, r: 36, s: 54, t: 31, u: 58, v: 53, w: 76, x: 55, y: 53, z: 51, A: 71, B: 71, C: 72, D: 73, E: 67, F: 61, G: 79, H: 73, I: 28, J: 59, K: 70, L: 57, M: 84, N: 73, O: 78, P: 67, Q: 78, R: 72, S: 67, T: 62, U: 72, V: 67, W: 95, X: 69, Y: 68, Z: 63, "'": 25, "’": 28, ".": 30, ",": 30, ":": 34, "/": 30, "-": 33 };
/** Largeur d'un texte dans la police du site, un peu large : ce qui tient ici tient à l'écran. */
export const large = (t: string, s: number): number => { let n = 0; for (const ch of t) n += L[ch] ?? L[ch.normalize("NFD")[0]!] ?? (/\d/.test(ch) ? 58 : 64); return (n * s * 1.08) / 100 + 1; };
/** Le plus petit texte qu'on accepte d'écrire. */
export const PETIT = 10;
/** Fait tenir un texte dans une largeur : plus petit d'abord, puis sur deux lignes. */
export function tenir(t: string, s: number, max: number, lignes = 1): { s: number; lines: string[] } {
  for (let k = s; k >= Math.min(s, PETIT); k -= 0.5) if (large(t, k) <= max) return { s: k, lines: [t] };
  if (lignes > 1) { const w = t.split(/(?<=[\s-])/); for (let k = Math.min(s, 12); k >= PETIT; k -= 0.5) for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join("").trim(), b = w.slice(i).join("").trim(); if (large(a, k) <= max && large(b, k) <= max && Math.abs(a.length - b.length) <= t.length * 0.6) return { s: k, lines: [a, b] }; } }
  return { s: Math.max(6, Math.min(s, (max / large(t, 100)) * 100 * 0.98)), lines: [t] };
}

export class Page {
  sprites: Sprite[] = []; textes: Texte[] = []; zones: Zone[] = []; ancres: Record<string, XY> = {}; private bg = ""; readonly grand: boolean;
  constructor(readonly W: number, readonly H: number, readonly m: CitesModel) { this.grand = W > 620; }
  /** Une taille qui grandit un peu avec l'écran. */
  t(s: number) { return this.grand ? s * 1.28 : s; }
  decor(svg: string) { this.bg += svg; }
  image(id: string, svg: string, x: number, y: number, z: number, o: { flotte?: number; alpha?: number } = {}) { const m = /width="([\d.]+)" height="([\d.]+)"/.exec(svg)!; this.sprites.push({ id, svg, w: +m[1]!, h: +m[2]!, x: r1(x), y: r1(y), z, flotte: o.flotte ?? 0, alpha: o.alpha ?? 1 }); }
  /** Dessine dans une image posée en (x, y) ce qui est écrit dans le repère de la page. */
  pose(id: string, x: number, y: number, w: number, h: number, body: string, z: number, o: { flotte?: number; alpha?: number } = {}) { this.image(id, feuille(w, h, `<g transform="translate(${r1(-x)} ${r1(-y)})">${body}</g>`), x, y, z, o); }
  texte(id: string, t: string, x: number, y: number, s: number, o: { max?: number; c?: string; ax?: number; gras?: boolean; lignes?: number; z?: number; halo?: string } = {}): { w: number; h: number } {
    if (!t) return { w: 0, h: 0 }; const f = tenir(t, this.t(s), o.max ?? this.W - 8, o.lignes ?? 1), h = f.s * 1.14, top = y - ((f.lines.length - 1) * h) / 2; f.lines.forEach((line, i) => this.textes.push({ id: i ? `${id}+${i}` : id, t: line, x: r1(x), y: r1(top + i * h), s: f.s, c: o.c ?? C.encre, ax: o.ax ?? 0.5, gras: o.gras ?? true, l: r1(large(line, f.s)), h: r1(f.s * 1.05), z: o.z ?? 60, halo: o.halo ?? null })); return { w: Math.max(...f.lines.map((q) => large(q, f.s))), h: h * f.lines.length };
  }
  /** Une petite plaque avec son texte, et son signe si l'on veut. Centrée en (x, y). */
  plaque(id: string, t: string, x: number, y: number, o: { s?: number; max?: number; c?: string; fond?: string; signe?: Nom; teinte?: string; lignes?: number; z?: number; sel?: boolean } = {}): { w: number; h: number } {
    const s = o.s ?? 10.5, max = Math.min(o.max ?? 200, this.W - 6), ic = o.signe ? this.t(s) * 1.25 + 3 : 0, f = tenir(t, this.t(s), max - 8 - ic, o.lignes ?? 1), w = Math.min(max, Math.max(...f.lines.map((q) => large(q, f.s))) + 8 + ic), h = f.s * 1.14 * f.lines.length + 4, X = Math.max(w / 2 + 2, Math.min(this.W - w / 2 - 4, x)), Y = Math.max(h / 2 + 2, Math.min(this.H - h / 2 - 4, y)), z = o.z ?? 55, bg = o.sel ? C.or : (o.fond ?? C.creme);
    this.image(`${id}:p`, feuille(w + 4, h + 4, dalle(w, h, bg, 2.5) + (o.signe ? signe(o.signe, 3, (h - ic + 3) / 2, ic - 3, o.teinte ?? C.encre, bg) : "")), X - w / 2, Y - h / 2, z); this.texte(id, t, X + ic / 2, Y, s, { max: max - 8 - ic, c: o.c ?? C.encre, lignes: o.lignes ?? 1, z: z + 1 }); return { w, h };
  }
  zone(id: string, geste: Geste, x: number, y: number, rx: number, ry: number, o: { ok?: boolean; sel?: boolean; losange?: boolean } = {}) { this.zones.push({ id, geste, x: r1(x), y: r1(y), rx: r1(rx), ry: r1(ry), losange: o.losange ?? false, ok: (o.ok ?? true) && this.m.can, sel: o.sel ?? false }); }
  ancre(k: string, x: number, y: number) { this.ancres[k] = { x: r1(x), y: r1(y) }; }
  sujet(x: cites.Sujet | undefined): string { return x ? (this.m.subjects[x.subject] ?? x.subject) : ""; }
  pris(k: string): number | string | undefined { return this.m.pick?.[k]; }
  /** Une barre d'avancée, `v` de 0 à 1. */
  barre(x: number, y: number, w: number, h: number, v: number, c: string, fond: string = "#d9c9bd"): string { const q = Math.max(0, Math.min(1, v)); return `<path d="M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z" fill="${mix(fond, C.encre, 0.25)}"/>${q > 0 ? `<path d="M${r1(x)} ${r1(y)}h${r1(w * q)}v${r1(h)}h${r1(-w * q)}z" fill="${c}"/><path d="M${r1(x)} ${r1(y)}h${r1(w * q)}v${r1(h * 0.4)}h${r1(-w * q)}z" fill="#fff6dd" opacity=".35"/>` : ""}`; }
  fini(): Plan { return { W: this.W, H: this.H, fond: feuille(this.W, this.H, this.bg), sprites: this.sprites.sort((a, b) => a.z - b.z), textes: this.textes, zones: this.zones, ancres: this.ancres }; }

  /** Hauteur du quai des joueurs, en bas. */
  get quaiH() { return this.grand ? 78 : Math.min(56, Math.max(48, this.H * 0.165)); }
  /** Le ponton où se tiennent les joueurs : soi d'abord, puis les autres ; ceux qui ne tiennent pas sont comptés. */
  quai(o: { camp?: (i: number) => number | undefined; metier?: (i: number) => number | null; score?: (i: number) => number | null; signe?: Nom } = {}) {
    const q = this.quaiH, y = this.H - 13, h = q - 14, w = (h * 60) / 84, step = Math.max(w * 0.92, this.grand ? 62 : 33), me = this.m.me, all = [...this.m.seats].sort((a, b) => Number(b.i === me) - Number(a.i === me)), room = Math.floor((this.W - 16 - (me === null ? 0 : 12)) / step), fit = all.length <= room ? all.length : room - 1, W = this.W;
    this.pose("quai", 0, y - 5, W, this.H - y + 5, `<path d="M0 ${y - 3}H${W}V${y + 4}H0z" fill="${mix(C.bois, "#fff3da", 0.35)}"/><path d="M0 ${y + 4}H${W}V${this.H}H0z" fill="${mix(C.bois, "#33235f", 0.3)}"/>${Array.from({ length: Math.ceil(W / 26) }, (_, i) => `<path d="M${i * 26 + 9} ${y - 3}l-5 7v${this.H - y}h1.500v${-(this.H - y)}l5-7z" fill="${C.ombre}" opacity=".3"/>`).join("")}`, 40);
    const span = (fit + (all.length > fit ? 1 : 0)) * step, x0 = (W - span) / 2 + step / 2;
    all.slice(0, fit).forEach((s, k) => this.joueur(s, x0 + k * step, y, h, o)); const crowd = all.slice(fit), cx = x0 + fit * step;
    if (crowd.length) this.texte("foule", `+${crowd.length}`, cx, y - h * 0.45, 13, { c: C.creme, max: step }); for (const s of crowd) this.ancre(`s${s.i}`, cx, y - h * 0.5);
  }
  private joueur(s: CitesSeat, x: number, y: number, h: number, o: NonNullable<Parameters<Page["quai"]>[0]>) {
    const me = s.i === this.m.me, w = (h * 60) / 84, c = o.camp?.(s.i); this.image(`s${s.i}`, habitant(s.look, { ...(c === undefined ? {} : { camp: c }), metier: o.metier?.(s.i) ?? null, haut: h }), x - w / 2, y - h, 42, { alpha: 1 }); this.ancre(`s${s.i}`, x, y - h * 0.62);
    const n = o.score?.(s.i), name = me ? this.m.mots.toi : this.grand ? s.short : ""; const label = [name, n === null || n === undefined ? "" : String(n)].filter(Boolean).join(" "); if (label) this.texte(`s${s.i}:n`, label, x, y + 7.5, me ? 10 : 9.5, { c: C.creme, max: Math.max(w, this.grand ? 60 : 32) + (me && !this.grand ? 6 : 0), z: 61 });
    if (s.ready) this.pose(`s${s.i}:ok`, x + w * 0.16, y - h, 13, 13, `<g>${signe("coche", x + w * 0.16 + 1, y - h + 1, 11, "#2f9d80")}</g>`, 45);
  }
  blason(id: string, e: cites.Enseigne, x: number, y: number, s: number, z: number) { this.image(id, feuille(s * 0.9, s, blason(e, s, MOTIF[e.motif]!)), x - s * 0.43, y - s / 2, z); }
  /** Une carte à toucher : une dalle, dorée quand elle est choisie, éteinte quand elle ne se prend pas. */
  carte(id: string, x: number, y: number, w: number, h: number, o: { sel?: boolean; ok?: boolean; fond?: string; z?: number } = {}) { const c = o.sel ? "#ffd988" : (o.ok ?? true) ? (o.fond ?? C.creme) : mix(o.fond ?? C.creme, "#8d7fa6", 0.42); this.image(id, feuille(w + 5, h + 5, dalle(w, h, c, 4) + (o.sel ? `<path d="M1.500 1.500H${r1(w - 1.5)}V${r1(h - 1.5)}H1.500z" fill="none" stroke="${C.corail}" stroke-width="2.500"/>` : "")), x, y, o.z ?? 20); }
  /** Un disque clair avec un signe. */
  pastille(id: string, n: Nom, x: number, y: number, s: number, c: string, z: number, fond: string = C.creme) { this.image(id, feuille(s + 3, s + 3, `<circle cx="${s / 2 + 1.5}" cy="${s / 2 + 2}" r="${s / 2}" fill="${C.ombre}" opacity=".45"/><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="${fond}"/>${signe(n, s * 0.18, s * 0.18, s * 0.64, c, fond)}`), x - s / 2, y - s / 2, z); }
}
/** Nom d'une place sur une grille : la lettre de sa colonne, le numéro de sa rangée. */
export const nomPlace = (i: number, cols: number) => `${"ABCDEFGH"[i % cols]}${Math.floor(i / cols) + 1}`;
export { teinte };
