/** Ce qui sert à sceller : les cinq sceaux d'or, les tablettes de cire où se lisent les signes, et les yeux des fléaux. */
import { GLYPHE, TRACE } from "../../src/academie-des-sceaux/signes";
import { LUMIERE } from "../../src/academie-des-sceaux/trait";
import { ajoute, allege, boite, boule, bruit, pose, sculpte, tore, tour, vide, type Matiere } from "../maille";
import type { Jeu } from "../paquet";
import { trace } from "./chemin";

export const OR: Matiere = { c: "#d9a24a", r: 0.3, m: 1, p: "acier", u: 0.6 }, ORMAT: Matiere = { c: "#8f6426", r: 0.5, m: 1, p: "acier", u: 0.9 }, CIRE: Matiere = { c: "#8c2136", r: 0.38, p: "mat", u: 0 }, IVOIRE: Matiere = { c: "#efe0c2", r: 0.45, p: "mat", u: 0 };
/** Un sceau : rayon 1. L'anneau extérieur et ses cinq dents tournent ; l'intérieur reste droit. */
function anneaux(): Jeu {
  const a = vide(), b = vide();
  ajoute(a, tour([[0.9, -0.05], [0.97, -0.07], [1.03, -0.03], [1.03, 0.03], [0.97, 0.07], [0.9, 0.05], [0.9, -0.05]], 60, 0.012), OR, pose([0, 0, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2 + Math.PI / 2; ajoute(a, boite(0.2, 0.16, 0.17, 0.03, 2), OR, pose([Math.cos(t) * 1.03, Math.sin(t) * 1.03, 0], [0, 0, t])); ajoute(a, boule(0.055, 12, 8), { c: "#fff2cf", r: 0.3, m: 1, p: "acier", u: 0 }, pose([Math.cos(t) * 1.15, Math.sin(t) * 1.15, 0])); for (const s of [-1, 1]) for (const k of [1, 2]) { const q = t + s * k * 0.2; ajoute(a, boite(0.07, 0.025, 0.15, 0.008, 1), ORMAT, pose([Math.cos(q) * 0.97, Math.sin(q) * 0.97, 0], [0, 0, q])); } }
  ajoute(b, tore(0.76, 0.022, 52, 6), OR); for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; ajoute(b, boite(0.09, 0.03, 0.03, 0.006, 1), OR, pose([Math.cos(t) * 0.83, Math.sin(t) * 0.83, 0], [0, 0, t])); }
  return { anneau: { m: a, avec: [] }, cercle: { m: b, avec: [] } };
}
export function sceaux(): Jeu {
  const j = anneaux();
  GLYPHE.forEach((d, k) => { const m = vide(); trace(m, d, 1.2, 0.05, { c: LUMIERE[k]!, e: 0.6, r: 0.4, p: "lueur", u: 0 }, 0, 5, 6); j[`glyphe-${k}`] = { m, avec: [] }; });
  // tablette de cire pendue : un palet coulé, aux bords mous, serti d'or
  const t = vide(), f = (x: number, y: number, z: number) => { const a = Math.atan2(y, x), r = Math.hypot(x, y), R = 0.9 + 0.05 * Math.sin(a * 5 + 1) + 0.035 * Math.sin(a * 9) + (y < 0 ? 0.05 * Math.max(0, Math.sin(a * 13)) : 0), creux = Math.max(0, 0.06 - Math.max(0, r - 0.66) * 0.6) * (r < 0.76 ? 1 : 0), e = 0.13 - creux + 0.05 * Math.exp(-(((r - 0.8) / 0.08) ** 2)) + 0.008 * bruit(x * 7, y * 7, 3); return Math.max(r - R, Math.abs(z) - e) * 0.8 - 0.02; };
  ajoute(t, allege(sculpte(f, [-1.15, -1.15, -0.3], [1.15, 1.15, 0.3], 0.042), 2000, f), CIRE); ajoute(t, tore(0.16, 0.035, 20, 7), OR, pose([0, 1.1, 0])); j.tablette = { m: t, avec: [] };
  TRACE.forEach((d, k) => { const m = vide(); trace(m, d, 1.14, 0.04, { c: "#ffd58a", e: 0.7, r: 0.4, p: "lueur", u: 0 }, 0.1, 7, 5); j[`trace-${k}`] = { m, avec: [] }; });
  // un œil : globe d'ivoire, iris, pupille fendue, point de lumière ; rayon 1, il regarde vers +Z
  const o = vide(); ajoute(o, boule(1, 28, 20), { c: "#e9dfc8", r: 0.22, p: "mat", u: 0 });
  const cap = (a: number, r: number) => tour(Array.from({ length: 5 }, (_, i): [number, number] => { const q = (a * (4 - i)) / 4; return [Math.sin(q) * r, Math.cos(q) * r]; }), 28, 0), D = pose([0, 0, 0], [Math.PI / 2, 0, 0]);
  ajoute(o, cap(0.62, 1.012), { c: "#e0a030", r: 0.3, e: 0.17, p: "lueur", u: 0 }, D); ajoute(o, cap(0.6, 1.02), { c: "#a8336a", r: 0.3, e: 0.16, p: "lueur", u: 0 }, D.clone().multiply(pose([0, 0, 0], [0, 0, 0], [0.8, 1, 0.8]))); ajoute(o, cap(0.34, 1.03), { c: "#0a0410", r: 0.15, p: "mat", u: 0 }, D.clone().multiply(pose([0, 0, 0], [0, 0, 0], [0.62, 1, 1.25]))); ajoute(o, boule(0.1, 10, 8), { c: "#ffffff", e: 0.7, p: "lueur", u: 0 }, pose([-0.24, 0.28, 0.96]));
  j.oeil = { m: o, avec: [] };
  const p = vide(); ajoute(p, tour(Array.from({ length: 9 }, (_, i): [number, number] => { const q = (Math.PI / 2) * (1 - i / 8); return [Math.sin(q) * 1.1, Math.cos(q) * 1.1]; }), 28, 0), { c: "#2a0f2c", r: 0.4, p: "mat", u: 0 }); ajoute(p, tore(1.09, 0.06, 28, 7), { c: "#3d1740", r: 0.35, p: "mat", u: 0 }, pose([0, 0, 0], [Math.PI / 2, 0, 0])); j.paupiere = { m: p, avec: [] };
  return j;
}
