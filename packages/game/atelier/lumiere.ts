/** Cuit la lumière d'un décor : lampes, fenêtres, rebonds. Le jeu n'a plus qu'une lampe à calculer, celle qui fait de vraies ombres. */
import * as THREE from "three";
import { MOTIF, type V3 } from "./maille";
import { cuit, type Jeu, type Lampe } from "./paquet";

/** La lampe principale d'un lieu, rangée dans son fichier et lue par `../src/trois-d/lieu.ts`. */
export type PlanLampe = { p: V3; vers: V3; c: V3; force: number; angle: number; doux: number };
export const dir = (a: V3, b: V3): V3 => { const d = b.map((x, i) => x - a[i]!) as V3, l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };
const mul = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
/** La lampe du jeu, telle que la cuisson la veut : seul son rebond est cuit, sa lumière directe est calculée en direct. */
export const lampeDuJeu = (k: PlanLampe): Lampe => ({ p: k.p, d: dir(k.p, k.vers), c: mul(k.c, k.force), co: Math.cos(k.angle), ci: Math.cos(k.angle * (1 - k.doux)), seul: true });
/** Une lampe cuite : de `p` vers `vers`, ouverte de `angle` radians, adoucie sur la part `doux`. */
export const spot = (p: V3, vers: V3, c: V3, force: number, angle = 0.9, doux = 0.6): Lampe => ({ p, d: dir(p, vers), c: mul(c, force), co: Math.cos(angle), ci: Math.cos(angle * (1 - doux)) });
/** Une ampoule nue : éclaire tout autour d'elle. */
export const ampoule = (p: V3, c: V3, force: number): Lampe => ({ p, d: [0, -1, 0], c: mul(c, force), co: -1.01, ci: -1.005 });

/**
 * Lumière de chaque sommet. Les pièces en motif `lueur` éclairent vraiment (force : leur `e` fois 6).
 * `peintes` dit quelle couleur renvoient les surfaces peintes, que l'atelier ne connaît pas.
 */
export function eclaire(j: Jeu, lampes: Lampe[], rayons0 = 260, peintes: Partial<Record<"sol" | "mur" | "toile", (x: number, y: number, z: number) => string>> = {}, lueur = 6) {
  const C = new THREE.Color(), mats = new Map<string, number>(), matieres: { al: V3; em: V3 }[] = [], tris: number[] = [], ids: number[] = [], par = { [MOTIF.sol]: peintes.sol, [MOTIF.mur]: peintes.mur, [MOTIF.toile]: peintes.toile } as Record<number, ((x: number, y: number, z: number) => string) | undefined>;
  for (const { m } of Object.values(j)) for (let t = 0; t < m.idx.length; t += 3) {
    const a = m.idx[t]!; for (let k = 0; k < 3; k++) { const i = m.idx[t + k]! * 3; tris.push(m.pos[i]!, m.pos[i + 1]!, m.pos[i + 2]!); }
    const f = par[m.mot[a]!], e = m.mot[a] === MOTIF.lueur ? m.mat[a * 4 + 2]! : 0, c = f ? f(m.pos[a * 3]!, m.pos[a * 3 + 1]!, m.pos[a * 3 + 2]!) : `rgb(${[0, 1, 2].map((k) => Math.round(m.col[a * 4 + k]! * 64) * 4 - (m.col[a * 4 + k]! > 0.99 ? 1 : 0)).join(",")})`, cle = `${c}|${e}`;
    let id = mats.get(cle); if (id === undefined) { C.set(c); const al: V3 = [C.r * 0.85, C.g * 0.85, C.b * 0.85]; id = matieres.length; mats.set(cle, id); matieres.push({ al: e ? [0, 0, 0] : al, em: [C.r * e * lueur, C.g * e * lueur, C.b * e * lueur] }); } ids.push(id);
  }
  for (const q of Object.values(j)) q.lum = cuit({ mode: 1, tris, mats: ids, points: q.m.pos, normales: q.m.nor, rayons: process.env.BROUILLON ? Math.round(rayons0 / 8) : rayons0, matieres, lampes });
}
