/** Les matières du Grand Comptoir : laiton, acajou, marbre vert, velours, papier saumon. Les pigments du dessin (`../../src/grand-comptoir/encre.ts`). */
import type * as THREE from "three";
import { ajoute, allege, pose, sculpte, type Champ, type Maille, type Matiere, type V3 } from "../maille";

export const K = { encre: "#1f1147", violet: "#5a3aa0", vermillon: "#c92a14", brique: "#8f1a10", or: "#e9b23c", vert: "#0d6b55", sapin: "#06382e", saumon: "#f2a58c", peche: "#ffd2b8", clair: "#fff3e6", cuivre: "#b5622d", acajou: "#6e3320", noyer: "#43211a" } as const;
export const laiton: Matiere = { c: "#e8b64c", r: 0.24, m: 1, p: "acier", u: 0.4 }, or: Matiere = { c: "#ffc94a", r: 0.18, m: 1, p: "acier", u: 0.2 }, cuivre: Matiere = { c: "#d97a45", r: 0.26, m: 1, p: "acier", u: 0.4 }, fer: Matiere = { c: "#4b4756", r: 0.42, m: 0.9, p: "acier", u: 0.6 };
export const bois = (c: string = K.acajou, a: "X" | "Y" | "Z" = "Y", r = 0.34): Matiere => ({ c, r, p: `bois${a}`, u: 0.25 }), laque = (c: string, r = 0.3): Matiere => ({ c, r, p: "email", u: 0.25 }), drap = (c: string, r = 0.85): Matiere => ({ c, r, p: "tissu", u: 0 }), mat = (c: string, r = 0.8): Matiere => ({ c, r, p: "mat", u: 0 }), lueur = (c: string, e = 0.7): Matiere => ({ c, r: 0.3, e, p: "lueur", u: 0 });
export const taille = (f: Champ, min: V3, max: V3, pas: number, tris: number) => allege(sculpte(f, min, max, pas), Math.round(tris * 0.82), f);
export const aplati = (f: Champ, kx: number, ky: number, kz: number): Champ => (x, y, z) => f(x / kx, y / ky, z / kz) * Math.min(kx, ky, kz);
/** Pose des formes dans une maille, autour d'un repère. */
export type Met = (g: THREE.BufferGeometry, m: Matiere, p?: V3, r?: V3, s?: V3 | number) => void;
export const dans = (m: Maille, p: V3 = [0, 0, 0], ry = 0, s = 1): Met => { const a = pose(p, [0, ry, 0], s); return (g, k, q = [0, 0, 0], r = [0, 0, 0], e = 1) => { ajoute(m, g, k, a.clone().multiply(pose(q, r, e))); }; };
