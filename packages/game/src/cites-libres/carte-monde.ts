import { cites as P } from "@p2/pedagogy/client";
import { MOTIF, signe } from "./icones";
import { batiment } from "./iles";
import { C, Iso, LIBRE, ciel, feuille, mix, nuage, r1, teinte } from "./iso";

/** La carte du monde qui dure : vingt-quatre îles, et tout ce que les semaines y ont laissé. */
export type IleMonde = { a: number; trace: number[]; brume: number; dort: boolean; capitale: number | null };
export type CarteMonde = { iles: IleMonde[]; guildes: { ens: P.Enseigne; pierres: number[] }[]; pactes: { a: number; b: number; rompu: number | null }[]; batailles: { ile: number }[]; menace: { chemin: number[] } | null; saison: number };
export const CARTE_W = 760, CARTE_H = 470;
const I = new Iso(73, 306, 92);
/** Le losange d'une île, en pourcentage de la carte : la page y pose un bouton. */
export const place = (i: number) => { const q = I.xy((i % P.COLS) + 0.5, Math.floor(i / P.COLS) + 0.5); return { left: (100 * (q.x - I.u)) / CARTE_W, top: (100 * (q.y - I.u / 2)) / CARTE_H, width: (200 * I.u) / CARTE_W, height: (100 * I.u) / CARTE_H }; };
const TEMPS = [{ haut: "#3f6f96", bas: "#c4dbd0", sol: "#86b56c" }, { haut: "#5aa0c0", bas: "#ffeab8", sol: C.herbe }, { haut: "#a8485a", bas: "#ffc07a", sol: "#c9b25e" }, { haut: "#5a5a8a", bas: "#e0cbd8", sol: "#9fae8c" }] as const;

export function carteMonde(m: CarteMonde, mine: number | null = null): string {
  const T = TEMPS[m.saison % 4]!; let s = ciel(CARTE_W, CARTE_H, { haut: T.haut, bas: T.bas, astre: "#fff0c4", seed: 31 + m.saison, niveau: 0.7 }); const at = (i: number) => I.xy((i % P.COLS) + 0.5, Math.floor(i / P.COLS) + 0.5), caps = P.CAPITALES as readonly number[];
  // les ponts de corde entre voisines, puis les îles de l'arrière vers l'avant
  const order = m.iles.map((_, i) => i).sort((a, b) => (a % P.COLS) + Math.floor(a / P.COLS) - ((b % P.COLS) + Math.floor(b / P.COLS)));
  for (const i of order) {
    const x = i % P.COLS, y = Math.floor(i / P.COLS), q = m.iles[i]!, g = q.a < 0 ? null : m.guildes[q.a]!, e = 0.06, c = g ? mix(teinte(g.ens.teinte), T.sol, 0.3) : mix(LIBRE, T.sol, 0.5), total = q.trace.reduce((a, b) => a + b, 0), cap = caps.indexOf(i);
    s += I.ile(x + e, y + e, 1 - 2 * e, 1 - 2 * e, q.dort ? mix(c, "#8f86ab", 0.55) : c, { seed: i + 3, fond: 0.34 }); if (mine !== null && q.a === mine) s += I.poly([[x + 0.1, y + 0.1], [x + 0.9, y + 0.1], [x + 0.9, y + 0.9], [x + 0.1, y + 0.9]], "none", ` stroke="${C.or}" stroke-width="3.500"`);
    // ce que les parties y ont laissé : eau, champs, arbres, maisons
    if (q.trace[1]) s += I.poly([[x + 0.1, y + 0.62], [x + 0.9, y + 0.62], [x + 0.9, y + 0.78], [x + 0.1, y + 0.78]], C.eau); if (q.trace[2]) s += [0, 1].map((k) => I.bloc(x + 0.52, y + 0.12 + k * 0.16, 0, 0.34, 0.08, 0.06, k ? "#d9a03a" : "#f0cf6a")).join("");
    if (cap >= 0 && g) { const best = m.guildes[cap]!.pierres.reduce((b, n, k, l) => (n > l[b]! ? k : b), 0); s += batiment(I, x + 0.38, y + 0.36, best, Math.min(4, Math.max(2, P.etageDe(m.guildes[cap]!.pierres[best]!) + 1)), 0.9); }
    else { for (let k = 0; k < Math.min(3, q.trace[0]!); k++) s += I.arbre(x + 0.22 + k * 0.17, y + 0.3 - k * 0.06, 0.55 + Math.min(0.25, total * 0.02)); for (let k = 0; k < Math.min(2, q.trace[3]!); k++) s += I.maison(x + 0.7 - k * 0.34, y + 0.46 + k * 0.3, 0.5, k ? C.indigo : C.tuile); }
    if (g && cap < 0) s += I.drapeau(x + 0.24, y + 0.62, 0.52, teinte(g.ens.teinte), MOTIF[g.ens.motif]!); if (g && cap >= 0) s += I.drapeau(x + 0.84, y + 0.3, 0.72, teinte(g.ens.teinte), MOTIF[g.ens.motif]!);
    if (q.brume) { const p = at(i); s += `<g opacity=".86" transform="translate(${r1(p.x - 52)} ${r1(p.y - 34)})">${nuage(104, 46, i + 3, "#cfc5e0", "#8f86ab")}</g>`; }
  }
  for (const p of m.pactes) { const a = at(caps[p.a]!), b = at(caps[p.b]!), h = Math.hypot(b.x - a.x, b.y - a.y) * 0.22, d = `M${a.x} ${a.y - 20}Q${r1((a.x + b.x) / 2)} ${r1((a.y + b.y) / 2 - h - 20)} ${b.x} ${b.y - 20}`; s += `<path d="${d}" fill="none" stroke="${C.ombre}" stroke-width="6" opacity=".25" transform="translate(2 4)"/><path d="${d}" fill="none" stroke="${p.rompu === null ? C.or : "#a06a86"}" stroke-width="4"${p.rompu === null ? "" : ` stroke-dasharray="7 7"`}/>`; }
  const pastille = (x: number, y: number, c: string, body: string) => `<circle cx="${r1(x + 1.5)}" cy="${r1(y + 2)}" r="15" fill="${C.ombre}" opacity=".4"/><circle cx="${r1(x)}" cy="${r1(y)}" r="15" fill="${c}"/>${body}`;
  m.batailles.forEach((b) => { const p = at(b.ile); s += pastille(p.x + 34, p.y - 16, C.creme, signe("bouclier", p.x + 24, p.y - 26, 20, C.corail)); });
  m.menace?.chemin.forEach((i, k) => { const p = at(i); s += pastille(p.x - 34, p.y - 16, k ? "#8a5a9a" : C.braise, signe("brume", p.x - 44, p.y - 26, 20, C.creme)); });
  // le numéro de chaque île, toujours au-dessus du reste
  m.iles.forEach((_, i) => { const p = at(i), t = String(i + 1); s += `<text x="${p.x}" y="${r1(p.y + 28)}" text-anchor="middle" font-family="Archivo Variable, Archivo, system-ui, sans-serif" font-size="30" font-weight="800" fill="${C.encre}" stroke="${C.creme}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${t}</text>`; });
  return feuille(CARTE_W, CARTE_H, s);
}
