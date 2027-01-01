/** Ce que tous les volumes des Trois Épreuves partagent : leurs matières, leurs deux motifs propres, et la couleur posée au pinceau. */
import type * as THREE from "three";
import { ajoute, allege, bruit, sculpte, type Champ, type Maille, type Matiere, type V3 } from "../maille";

/** Encres de l'univers (`../../src/trois-epreuves/encre.ts`), un peu plus sourdes : la lumière de l'aube les réchauffe. */
export const T = { encre: "#1b2a2f", nuit: "#22304a", indigo: "#33466b", pin: "#1f4a45", foret: "#2f6552", mousse: "#5d8a4a", tendre: "#9fbd6e", papier: "#f3e7c9", lin: "#dcc896", bois: "#8a5a34", brun: "#4f3321", clair: "#b98549", kaki: "#f08a33", braise: "#cf4a22", roche: "#8c8a80", ombre: "#5d625e", corde: "#c9a566", paille: "#d8b566" } as const;
/** Motifs lus seulement par la matière de cet univers (`../../src/epreuves-3d/brume.ts`) : roche en strates, mousse et feuillage. */
export const ROCHE = 20, MOUSSE = 21;
export const bois = (c: string = T.bois, a: "X" | "Y" | "Z" = "Y", u = 0.35): Matiere => ({ c, r: 0.72, p: `bois${a}`, u });
export const tissu = (c: string): Matiere => ({ c, r: 0.85, p: "tissu", u: 0 }), mat = (c: string, r = 0.85): Matiere => ({ c, r, p: "mat", u: 0 }), corde: Matiere = { c: T.corde, r: 0.95, p: "tissu", u: 0 }, lueur = (c: string, e = 0.8): Matiere => ({ c, r: 0.5, e, p: "lueur", u: 0 });
/** Sculpte puis allège : la voie de tout ce qui est organique. */
export const taille = (f: Champ, min: V3, max: V3, pas: number, tris: number) => allege(sculpte(f, min, max, pas), tris, f);
export const aplati = (f: Champ, kx: number, ky: number, kz: number): Champ => (x, y, z) => f(x / kx, y / ky, z / kz) * Math.min(kx, ky, kz);
const C = { r: 0, g: 0, b: 0 }, lis = (h: string): V3 => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }; void C;
/** Ajoute une géométrie dont la couleur et le motif changent de sommet en sommet : mousse sur le dessus, pierre nue dessous. */
export function peinte(m: Maille, g: THREE.BufferGeometry, at: THREE.Matrix4 | undefined, f: (p: V3, n: V3, /** Avant la mise en place. */ local: V3) => { c: string; c2?: string; k?: number; r?: number; motif?: number }) {
  const de = m.pos.length / 3, l = g.getAttribute("position"); ajoute(m, g, { c: "#888888", r: 0.9, p: "mat", u: 0 }, at);
  for (let i = de; i < m.pos.length / 3; i++) { const q = f([m.pos[i * 3]!, m.pos[i * 3 + 1]!, m.pos[i * 3 + 2]!], [m.nor[i * 3]!, m.nor[i * 3 + 1]!, m.nor[i * 3 + 2]!], [l.getX(i - de), l.getY(i - de), l.getZ(i - de)]), a = lis(q.c), b = lis(q.c2 ?? q.c), k = Math.max(0, Math.min(1, q.k ?? 0)); for (let j = 0; j < 3; j++) m.col[i * 4 + j] = a[j]! + (b[j]! - a[j]!) * k; m.mat[i * 4] = q.r ?? 0.9; if (q.motif !== undefined) m.mot[i] = q.motif; }
  return m;
}
/** Le motif change par triangle dans la carte graphique : un triangle ne doit jamais mêler deux motifs. On coupe là où ils se touchent. */
export function separe(m: Maille) {
  const n0 = m.mot.length, vu = new Map<string, number>(); for (let t = 0; t < m.idx.length; t += 3) { const v = [m.idx[t]!, m.idx[t + 1]!, m.idx[t + 2]!], mo = v.map((i) => m.mot[i]!); if (mo[0] === mo[1] && mo[1] === mo[2]) continue; const but = mo[0] === mo[1] || mo[0] === mo[2] ? mo[0]! : mo[1]!; v.forEach((i, k) => { if (m.mot[i] === but) return; const q = `${i}|${but}`; let j = vu.get(q); if (j === undefined) { j = m.mot.length; vu.set(q, j); for (let c = 0; c < 3; c++) { m.pos.push(m.pos[i * 3 + c]!); m.nor.push(m.nor[i * 3 + c]!); } for (let c = 0; c < 4; c++) { m.col.push(m.col[i * 4 + c]!); m.mat.push(m.mat[i * 4 + c]!); } m.mot.push(but); } m.idx[t + k] = j; }); }
  return m.mot.length - n0;
}
/** Bruit à deux échelles, entre -1 et 1. */
export const grain = (x: number, y: number, z: number, f: number) => bruit(x * f, y * f, z * f) * 0.68 + bruit(x * f * 2.1 + 9, y * f * 2.1, z * f * 2.1) * 0.32;
