/** Les objets de la maquette : jardin, murs, lampes, outils. Chacun se pose sur une case. */
import { C, Iso, MATS, disc, mix, stroke, type Ink, type Mat } from "./iso";

/** Un arbre taillé : tronc, puis deux ou trois boules à facettes. */
export function arbre(g: Iso, x: number, y: number, z = 0, k = 1, kind = 0) {
  g.shadow(x, y, z, 0.42 * k); g.box(x - 0.06 * k, y - 0.06 * k, z, 0.12 * k, 0.12 * k, 0.5 * k, MATS.bois);
  const m = kind === 1 ? MATS.rose : kind === 2 ? MATS.lilas : MATS.haie;
  if (kind === 3) { for (let i = 0; i < 3; i++) { const p = g.at(x, y, z + (0.35 + i * 0.42) * k), w = (0.52 - i * 0.12) * g.u * k * 1.2, h = 0.7 * g.u * k; g.ink.poly([p.x - w, p.y, p.x, p.y + w * 0.4, p.x, p.y - h], g.shade(MATS.haie[1])); g.ink.poly([p.x + w, p.y, p.x, p.y + w * 0.4, p.x, p.y - h], g.shade(MATS.haie[2])); } return; }
  for (const [dx, dz, r] of [[-0.2, 0.62, 0.34], [0.2, 0.7, 0.3], [0, 0.98, 0.36]] as const) boule(g, x + dx * k, y - dx * k, z + dz * k, r * k, m);
}
/** Une boule à trois tons. */
export function boule(g: Iso, x: number, y: number, z: number, r: number, m: Mat) { const p = g.at(x, y, z), R = r * g.u * 1.15; g.ink.poly(disc(p.x, p.y, R), g.shade(m[2])); g.ink.poly(disc(p.x - R * 0.12, p.y - R * 0.08, R * 0.86), g.shade(m[1])); g.ink.poly(disc(p.x - R * 0.22, p.y - R * 0.3, R * 0.5, R * 0.44), g.shade(mix(m[0], m[1], 0.25))); }
export function haie(g: Iso, x: number, y: number, z: number, w: number, d: number, h = 0.42) { g.box(x, y, z, w, d, h, MATS.haie); g.top(x + 0.05, y + 0.05, z + h, w - 0.1, d - 0.1, "#86d6a6"); }
/** Un réverbère du jardin. `on` : allumé ; `cold` : il vient de servir. */
export function reverbere(g: Iso, x: number, y: number, z = 0, o: { on?: boolean; cold?: boolean; k?: number } = {}) {
  const k = o.k ?? 1; g.shadow(x, y, z, 0.16 * k); g.box(x - 0.04 * k, y - 0.04 * k, z, 0.08 * k, 0.08 * k, 1.05 * k, MATS.nuit); const p = g.at(x, y, z + 1.25 * k), r = 0.2 * g.u * k;
  if (o.on) { g.ink.poly(disc(p.x, p.y, r * 2.6), C.lueur, 0.28); g.ink.poly(disc(p.x, p.y, r * 1.7), C.lueur, 0.4); }
  lanterne(g.ink, p.x, p.y, r, o.on ? C.lueur : o.cold ? "#8fb4e8" : "#6d62a8");
}
export function lanterne(ink: Ink, x: number, y: number, r: number, glass: string) { ink.poly([x - r * 0.7, y - r * 0.8, x + r * 0.7, y - r * 0.8, x + r, y + r * 0.8, x - r, y + r * 0.8], glass); ink.poly([x, y - r * 0.8, x + r * 0.7, y - r * 0.8, x + r, y + r * 0.8, x, y + r * 0.8], C.encre, 0.14); ink.poly([x - r, y - r * 0.8, x, y - r * 1.7, x + r, y - r * 0.8], C.prune); ink.poly([x - r * 1.05, y + r * 0.8, x + r * 1.05, y + r * 0.8, x + r * 0.7, y + r * 1.15, x - r * 0.7, y + r * 1.15], C.prune); }
/**
 * Un Veilleur : un réverbère qui a appris à marcher. Trois pattes d'échassier, une cape de
 * métal, un œil rond qui éclaire. `h` en pixels, posé en (x, y).
 */
export function veilleur(ink: Ink, x: number, y: number, h: number, o: { on?: boolean; flip?: boolean; shut?: boolean } = {}) {
  const k = h / 100, f = o.flip ? -1 : 1, q = (...p: number[]) => p.map((v, i) => (i % 2 ? y + v * k : x + v * k * f)), on = o.on !== false;
  ink.poly(disc(x, y, 24 * k, 9 * k), C.ombre, 0.22); stroke(ink, q(-4, -44, -15, -22, -13, 0), 3.4 * k, "#3a2f6b"); stroke(ink, q(4, -44, 15, -24, 17, 0), 3.4 * k, "#3a2f6b"); stroke(ink, q(0, -44, 3, -20, 1, 3), 3.4 * k, "#4d4494");
  ink.poly(q(-17, -40, 17, -40, 9, -66, -9, -66), "#5b50a6"); ink.poly(q(0, -40, 17, -40, 9, -66, 0, -66), "#443a88"); ink.poly(q(-17, -40, 17, -40, 14, -35, -14, -35), "#cf8154");
  if (on && !o.shut) { ink.poly(disc(x, y - 80 * k, 30 * k), C.lueur, 0.22); ink.poly(disc(x, y - 80 * k, 23 * k), C.lueur, 0.3); }
  ink.poly(disc(x, y - 80 * k, 16.500 * k), "#443a88"); ink.poly(disc(x, y - 80 * k, 13 * k), on ? C.lueur : "#8a80c4"); ink.poly(disc(x + 4 * k * f, y - 80 * k, 5.4 * k), on ? "#f79a4c" : "#5b50a6"); if (o.shut) ink.poly(disc(x, y - 80 * k, 13 * k, 13 * k, 12, Math.PI, Math.PI * 2), "#5b50a6");
  ink.poly(q(-15, -92, 15, -92, 0, -108), "#ef5b4c"); ink.poly(q(0, -92, 15, -92, 0, -108), "#b83e5f"); ink.poly(disc(x, y - 109 * k, 2.6 * k), C.or);
}
/** Le rond de lumière posé au sol. */
export function flaque(g: Iso, x: number, y: number, z: number, r: number, a = 0.5) { const p = g.at(x, y, z); g.ink.poly(disc(p.x, p.y, r * g.u * 1.5, r * g.u * 0.75), C.lueur, a * 0.45); g.ink.poly(disc(p.x, p.y, r * g.u * 1.1, r * g.u * 0.55), C.lueur, a * 0.7); }
/** Une grille qui descend dans son cadre. `open` : 1 levée, 0 tombée. */
export function herse(g: Iso, x: number, y: number, z: number, d: number, h: number, open: number, m: Mat = MATS.rose, bar = "#4a3570") {
  g.box(x - 0.09, y - 0.2, z, 0.18, 0.2, h + 0.18, m); const n = 5, top = z + h, low = z + h * open;
  g.face([[x, y, z], [x, y + d, z], [x, y + d, top], [x, y, top]], C.encre, open > 0.05 ? 0.14 : 0.35);
  for (let i = 0; i < n; i++) { const t = y + (d * (i + 0.5)) / n; g.face([[x, t - 0.035, low], [x, t + 0.035, low], [x, t + 0.035, top], [x, t - 0.035, top]], bar); g.face([[x, t - 0.035, low], [x, t + 0.035, low], [x, t, low - 0.1]], bar); }
  for (let v = low + 0.16; v < top - 0.05; v += 0.3) g.face([[x, y, v], [x, y + d, v], [x, y + d, v + 0.05], [x, y, v + 0.05]], bar);
  g.box(x - 0.09, y + d, z, 0.18, 0.2, h + 0.18, m); g.box(x - 0.12, y - 0.24, z + h + 0.18, 0.24, d + 0.48, 0.16, m);
}
/** Une fenêtre à croisillon sur la face gauche ou droite d'un mur. */
export function fenetre(g: Iso, side: 0 | 1, x: number, y: number, z: number, w: number, h: number, lit: boolean, c: string = C.lueur) {
  const on = (t: number, v: number): [number, number, number] => (side ? [x, y + t, z + v] : [x + t, y, z + v]), q = (a: number, b: number, e: number, f: number, col: string, own = false) => (own ? g.glow([on(a, b), on(e, b), on(e, f), on(a, f)], col) : g.face([on(a, b), on(e, b), on(e, f), on(a, f)], col));
  q(-0.05, -0.05, w + 0.05, h + 0.05, C.papier); q(0, 0, w, h, lit ? c : "#4d4494", lit); q(w / 2 - 0.015, 0, w / 2 + 0.015, h, C.papier); q(0, h * 0.55, w, h * 0.55 + 0.03, C.papier);
}
export function tente(g: Iso, x: number, y: number, z: number, k: number, full: number) { const m = MATS.corail; if (full < 0.12) { stroke(g.ink, [g.sx(x - 0.4 * k, y + 0.4 * k), g.sy(x - 0.4 * k, y + 0.4 * k, z), g.sx(x, y), g.sy(x, y, z + 0.9 * k), g.sx(x + 0.4 * k, y - 0.4 * k), g.sy(x + 0.4 * k, y - 0.4 * k, z)], g.u * 0.06, g.shade(MATS.bois[1])); return; } const h = (0.45 + 0.5 * Math.min(1, full)) * k; g.shadow(x, y, z, 0.7 * k, 0.18); g.face([[x - 0.6 * k, y + 0.5 * k, z], [x + 0.6 * k, y + 0.5 * k, z], [x, y + 0.5 * k, z + h]], m[1]); g.face([[x + 0.6 * k, y + 0.5 * k, z], [x + 0.6 * k, y - 0.6 * k, z], [x, y - 0.6 * k, z + h], [x, y + 0.5 * k, z + h]], m[2]); g.face([[x - 0.14 * k, y + 0.5 * k, z], [x + 0.2 * k, y + 0.5 * k, z], [x, y + 0.5 * k, z + h * 0.72]], C.encre); }
export function feu(ink: Ink, x: number, y: number, s: number, part = 1) { stroke(ink, [x - s * 0.5, y, x + s * 0.5, y - s * 0.16], s * 0.15, "#8c5366"); stroke(ink, [x + s * 0.5, y, x - s * 0.5, y - s * 0.16], s * 0.15, "#c07f66"); if (part <= 0.03) return; const h = s * (0.5 + 0.8 * part); ink.poly(disc(x, y - h * 0.4, s * 0.9 * (0.5 + part / 2)), C.lueur, 0.25); ink.poly([x - s * 0.34, y - s * 0.12, x - s * 0.38, y - h * 0.5, x - s * 0.08, y - h * 0.8, x + s * 0.04, y - h, x + s * 0.3, y - h * 0.58, x + s * 0.34, y - s * 0.12], C.corail); ink.poly([x - s * 0.2, y - s * 0.12, x - s * 0.2, y - h * 0.4, x + s * 0.02, y - h * 0.72, x + s * 0.2, y - h * 0.38, x + s * 0.2, y - s * 0.12], C.or); }
/** Une caisse de carton, une malle, un puits. */
export function malle(g: Iso, x: number, y: number, z: number, k: number) { g.shadow(x + 0.6 * k, y + 0.4 * k, z, 0.8 * k, 0.16); g.box(x, y, z, 1.2 * k, 0.8 * k, 0.5 * k, MATS.bois); g.top(x + 0.08 * k, y + 0.08 * k, z + 0.5 * k, 1.04 * k, 0.64 * k, C.encre); g.face([[x, y, z + 0.5 * k], [x + 1.2 * k, y, z + 0.5 * k], [x + 1.2 * k, y - 0.25 * k, z + 1.1 * k], [x, y - 0.25 * k, z + 1.1 * k]], MATS.bois[0]); g.left(x + 0.52 * k, y + 0.8 * k, z + 0.2 * k, 0.16 * k, 0.22 * k, MATS.or[0]); }
export function puits(g: Iso, x: number, y: number, z: number, k: number) { g.drum(x, y, z, 0.6 * k, 0.45 * k, MATS.pierre); const p = g.at(x, y, z + 0.45 * k), r = 0.45 * k * g.u * 1.18; g.ink.poly(disc(p.x, p.y, r, r / 2), C.encre); g.box(x - 0.62 * k, y - 0.04, z, 0.08, 0.08, 1.3 * k, MATS.bois); g.box(x + 0.54 * k, y - 0.04, z, 0.08, 0.08, 1.3 * k, MATS.bois); g.roof(x - 0.65 * k, y - 0.3 * k, z + 1.25 * k, 1.3 * k, 0.6 * k, 0.4 * k, MATS.tuile); }

/** Petits signes plats, dans un carré de 100 centré en 0. Ils servent aux boutons et aux étiquettes. */
export type Signe = "corde" | "lampe" | "vivres" | "plan" | "horaire" | "cle" | "oeil" | "lune" | "feuille" | "plume" | "vent" | "pas" | "serrure" | "lueur" | "eau" | "baies" | "bois" | "abri" | "piste" | "soin" | "levier" | "main" | "eclaireur" | "serrurier" | "guetteur" | "porteur" | "cale" | "porte" | "ombre" | "phare" | "pioche" | "loupe" | "fleche" | "phalene" | "souffle" | "tour" | "manoir" | "serre" | "observatoire" | "clocher" | "grille" | "retour" | "encre";
export function signe(ink: Ink, k: Signe, x: number, y: number, s: number, c: string = C.encre, c2: string = C.or) {
  const u = s / 100, q = (...p: number[]) => p.map((v, i) => (i % 2 ? y : x) + v * u), S = (w: number, col: string, ...p: number[]) => stroke(ink, q(...p), w * u, col), O = (a: number, b: number, r: number, col: string, ry = r) => ink.poly(disc(x + a * u, y + b * u, r * u, ry * u), col), F = (col: string, ...p: number[]) => ink.poly(q(...p), col);
  switch (k) {
    case "corde": for (const [r, w] of [[34, 11], [18, 10]] as const) for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, b = ((i + 1) / 18) * 6.283; S(w, i % 2 ? c2 : mix(c2, "#8c5366", 0.45), Math.cos(a) * r, Math.sin(a) * r * 0.8, Math.cos(b) * r, Math.sin(b) * r * 0.8); } S(10, c2, 30, 14, 44, 38); break;
    case "lampe": S(6, c, -14, -30, 0, -44, 14, -30); F(c, -20, -30, 20, -30, 24, -20, -24, -20); F(c2, -20, -20, 20, -20, 24, 26, -24, 26); O(0, 6, 11, "#f79a4c"); F(c, -28, 26, 28, 26, 24, 38, -24, 38); break;
    case "vivres": O(0, 4, 36, "#fbbd5c", 26); O(-6, -2, 28, "#ffeaa8", 18); S(5, "#cf8154", -16, -14, -8, 4); S(5, "#cf8154", 0, -16, 8, 2); S(5, "#cf8154", 16, -14, 22, 0); break;
    case "plan": F(C.papier, -36, -26, 36, -34, 36, 28, -36, 36); F(MATS.papier[1], 12, -31, 36, -34, 36, 28, 12, 31); S(6, c2, -24, 18, -6, -6, 8, 8, 24, -18); O(24, -18, 7, c); break;
    case "horaire": O(0, 0, 38, c); O(0, 0, 30, C.papier); S(6, c, 0, 0, 0, -20); S(6, c2, 0, 0, 15, 8); O(0, 0, 5, c); break;
    case "cle": O(-20, -4, 22, c2); O(-20, -4, 10, C.papier); S(11, c2, -2, -4, 42, -4); S(9, c2, 26, -4, 26, 16); S(9, c2, 40, -4, 40, 14); break;
    case "oeil": F(C.papier, -44, 0, -20, -22, 0, -26, 20, -22, 44, 0, 20, 22, 0, 26, -20, 22); O(0, 0, 17, c); O(5, -5, 6, C.papier); break;
    case "lune": O(-2, 0, 36, c2); O(14, -8, 30, c); break;
    case "feuille": F(c2, -34, 30, -30, -8, -6, -32, 34, -36, 30, 2, 8, 26, -18, 28); S(5, c, -38, 38, 14, -16); break;
    case "plume": F(c2, 36, -40, 38, -14, 12, 14, -16, 26, -12, -4, 10, -30); S(6, c, -36, 42, 24, -26); break;
    case "vent": S(8, c, -40, -14, 14, -14, 28, -24, 18, -36, 8, -30); S(8, c, -40, 4, 32, 4, 42, 16, 30, 26, 20, 20); S(8, c2, -30, 22, 2, 22); break;
    case "pas": O(-16, 12, 12, c, 18); O(-18, -14, 9, c, 8); O(18, -6, 12, c, 18); O(18, -32, 9, c, 8); break;
    case "serrure": F(c2, -28, -36, 28, -36, 28, 38, -28, 38); O(0, -6, 12, c); F(c, -6, -2, 6, -2, 11, 24, -11, 24); break;
    case "lueur": F(c, -24, -40, 24, -40, 24, 24, -24, 24); F(c2, -40, 40, 40, 40, 24, 24, -24, 24); O(12, -8, 4, c2); break;
    case "eau": F(c2, 0, -42, 18, -12, 26, 10, 18, 30, 0, 38, -18, 30, -26, 10, -18, -12); O(-8, 12, 6, C.papier, 9); break;
    case "baies": S(5, c, 0, -36, -12, -6); S(5, c, 0, -36, 14, -2); O(-15, 10, 18, C.corail); O(17, 14, 18, "#b83e5f"); O(-20, 4, 5, C.papier); F(MATS.haie[1], 0, -36, 22, -46, 34, -32, 14, -26); break;
    case "bois": for (const [a, b] of [[-18, 18], [18, 18], [0, -12]] as const) { O(a, b, 19, "#8c5366"); O(a, b, 13, "#efbd92"); O(a, b, 6, "#c07f66"); } break;
    case "abri": F(C.corail, -42, 32, 0, -34, 14, 32); F("#b83e5f", 0, -34, 42, 32, 14, 32); F(c, -10, 32, -1, 2, 6, 32); break;
    case "piste": S(9, "#8c5366", 0, 42, 0, -36); F(c2, -30, -32, 26, -32, 40, -20, 26, -8, -30, -8); F(C.papier, 30, 0, -22, 0, -34, 10, -22, 20, 30, 20); break;
    case "soin": F(C.papier, -34, -22, 34, -22, 34, 32, -34, 32); F(C.corail, -8, -14, 8, -14, 8, 24, -8, 24); F(C.corail, -20, -3, 20, -3, 20, 13, -20, 13); S(6, c, -14, -22, -14, -34, 14, -34, 14, -22); break;
    case "levier": F(c, -34, 20, 34, 20, 28, 40, -28, 40); S(11, C.papier, 0, 22, 18, -22); O(20, -26, 14, c2); break;
    case "main": F(c2, -24, 38, -30, -2, -20, -4, -16, 8, -16, -30, -6, -30, -4, 0, 0, -38, 10, -36, 9, 0, 16, -30, 25, -26, 21, 4, 30, -8, 37, -2, 22, 38); break;
    case "eclaireur": O(-18, 8, 20, c); O(18, 8, 20, c); O(-18, 8, 12, c2); O(18, 8, 12, c2); F(c, -30, -26, -10, -30, -6, 0, -36, 4); F(c, 30, -26, 10, -30, 6, 0, 36, 4); break;
    case "serrurier": S(8, c, 0, -8, 0, 0); for (const a of [-1, 1]) S(8, c, a * 16, -6, a * 16, -26); S(8, c, -16, -26, -8, -36, 8, -36, 16, -26); F(c2, -28, -8, 28, -8, 28, 36, -28, 36); O(0, 10, 7, c); F(c, -4, 12, 4, 12, 6, 26, -6, 26); break;
    case "guetteur": F(c2, -40, -10, -12, -14, 26, -36, 26, 30, -12, 12, -40, 8); F(c, -30, 9, -14, 12, -8, 36, -24, 36); S(6, c, 36, -20, 44, -3, 36, 14); break;
    case "porteur": F(c2, -26, -20, 26, -20, 32, 38, -32, 38); F(c, -26, -20, 26, -20, 20, 2, -20, 2); S(7, c, -14, -20, -12, -36, 12, -36, 14, -20); F(C.papier, -7, -4, 7, -4, 7, 10, -7, 10); break;
    case "cale": F(c2, -40, 32, 40, 32, 40, -22); F("#cf8154", 14, 32, 40, 32, 40, -22, 14, -6); break;
    case "porte": F(c, -28, 42, -28, -20, -14, -38, 14, -38, 28, -20, 28, 42); F(c2, -18, 42, -18, -16, -8, -28, 8, -28, 18, -16, 18, 42); O(10, 8, 4, c); break;
    case "ombre": O(0, -20, 15, c); F(c, -26, 38, -18, 0, 18, 0, 26, 38); O(0, 40, 36, c, 7); break;
    case "phare": F(C.papier, -14, 40, -8, -14, 8, -14, 14, 40); F(C.corail, -12, 22, -10, 6, 10, 6, 12, 22); F(c, -11, -28, 11, -28, 11, -14, -11, -14); F(c2, 11, -24, 46, -38, 46, -4, 11, -18); O(0, -21, 6, c2); break;
    case "pioche": S(8, "#c07f66", -26, 38, 16, -14); F(c, -14, -34, 10, -32, 32, -14, 40, 12, 24, -8, 4, -20); break;
    case "loupe": S(11, "#8c5366", 14, 14, 38, 38); O(-8, -8, 30, c); O(-8, -8, 21, "#bfe6f2"); O(-15, -15, 6, C.papier); break;
    case "fleche": F(c2, -36, -9, 6, -9, 6, -30, 40, 0, 6, 30, 6, 9, -36, 9); break;
    case "phalene": for (const a of [-1, 1]) { F(c2, 0, -4, a * 20, -34, a * 44, -30, a * 38, -2, a * 8, 10); F(mix(c2, C.corail, 0.5), 0, 4, a * 30, 6, a * 28, 30, a * 10, 30); O(a * 26, -16, 6, c); S(3, c, 0, -20, a * 12, -40); } O(0, 0, 6, c, 22); break;
    case "souffle": O(-16, 6, 20, c); O(-10, 4, 15, c2); S(7, c, 12, -10, 22, -14); S(7, c, 14, 4, 34, 4); S(7, c, 12, 18, 22, 22); break;
    case "tour": for (let i = 0; i < 14; i++) { const a = -2.4 + (i / 14) * 4.6, b = -2.4 + ((i + 1) / 14) * 4.6; S(9, c, Math.cos(a) * 28, Math.sin(a) * 28, Math.cos(b) * 28, Math.sin(b) * 28); } F(c, -38, 6, -4, 10, -22, 34); break;
    case "manoir": F(MATS.rose[1], -36, 38, -36, -6, 36, -6, 36, 38); F(MATS.tuile[1], -44, -6, -22, -36, 22, -36, 44, -6); F(c, -9, 38, -9, 14, 9, 14, 9, 38); F(C.lueur, -28, 4, -16, 4, -16, 18, -28, 18); F(C.lueur, 16, 4, 28, 4, 28, 18, 16, 18); break;
    case "serre": F("#a8e6e6", -38, 38, -38, 0, -20, -24, 20, -24, 38, 0, 38, 38); S(4, C.papier, 0, -24, 0, 38); S(4, C.papier, -38, 6, 38, 6); S(4, C.papier, -20, -24, -20, 38); S(4, C.papier, 20, -24, 20, 38); O(-8, 22, 12, MATS.haie[1]); O(12, 26, 9, C.corail); break;
    case "observatoire": F(MATS.creme[1], -32, 38, -28, 2, 28, 2, 32, 38); ink.poly(disc(x, y + 4 * u, 32 * u, 34 * u, 14, Math.PI, Math.PI * 2), MATS.lilas[1]); F(c, 2, -28, 14, -24, 12, 2, 2, 2); S(8, C.or, 6, -10, 34, -36); break;
    case "clocher": F(MATS.creme[1], -18, 40, -18, -14, 18, -14, 18, 40); F(MATS.tuile[1], -24, -14, 0, -46, 24, -14); F(c, -10, 14, -10, -4, 0, -10, 10, -4, 10, 14); O(0, 6, 7, C.or); break;
    case "grille": S(6, c, -36, 40, -36, -22); S(6, c, 36, 40, 36, -22); for (const a of [-24, -12, 0, 12, 24]) S(5, c, a, 40, a, -34 + Math.abs(a) * 0.5); S(6, c, -36, 26, 36, 26); S(6, c, -36, -6, 36, -6); O(0, 10, 8, c2); break;
    case "retour": S(9, c, 30, 26, 30, -4, 14, -18, -14, -18); F(c, -10, -38, -10, 2, -38, -18); break;
    case "encre": F(c2, 30, -42, 40, -32, -6, 20, -22, 26, -16, 10); S(5, c, -36, 38, -4, 36, 22, 40); break;
  }
}
/** Un signe seul, en SVG. */
export function signeSvg(k: Signe, c?: string, c2?: string): string { const out: string[] = [], ink: Ink = { poly: (p, f, a = 1) => { let d = ""; for (let i = 0; i < p.length; i += 2) d += `${i ? "L" : "M"}${p[i]!.toFixed(1)} ${p[i + 1]!.toFixed(1)}`; out.push(`<path d="${d}Z" fill="${f}"${a < 1 ? ` opacity="${a}"` : ""}/>`); } }; signe(ink, k, 50, 50, 100, c, c2); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">${out.join("")}</svg>`; }
