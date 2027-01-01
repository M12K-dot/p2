/** Palette, matières et petites pièces partagées par les lieux de La Classe Furtive. */
import * as THREE from "three";
import type { AnswerShape } from "@p2/pedagogy/client";
import { SHAPE_ICON } from "../../src/furtive/decor";
import { ajoute, boite, boule, pan, plaque, pose, rond, tore, tour, tuyau, type Maille, type Matiere, type V3 } from "../maille";

export const J = { jaune: "#f5b400", ocre: "#c98a00", encre: "#1b1620", prune: "#40264a", rouge: "#c9250f", brique: "#8d1d0c", jade: "#0c6b58", fonce: "#084a3d", blanc: "#efe6cf", kraft: "#c39a62", bois: "#a87442", noyer: "#5d3a1f", laiton: "#c9962e", cuivre: "#b8622e", acier: "#8b8d92" } as const;
export const email = (c: string, r = 0.45, u = 1): Matiere => ({ c, r, p: "email", u }), mat = (c: string, r = 0.85): Matiere => ({ c, r, p: "mat", u: 0 }), bois = (c: string = J.bois, a: "X" | "Y" | "Z" = "X", r = 0.5): Matiere => ({ c, r, p: `bois${a}`, u: 0.4 }), tissu = (c: string): Matiere => ({ c, r: 0.92, p: "tissu", u: 0 }), lueur = (c: string, e = 0.9): Matiere => ({ c, r: 0.3, e, p: "lueur", u: 0 });
export const ACIER: Matiere = { c: J.acier, r: 0.36, m: 1, p: "acier", u: 0.5 }, SOMBRE: Matiere = { c: "#34313a", r: 0.48, m: 0.9, p: "acier", u: 0.8 }, LAITON: Matiere = { c: J.laiton, r: 0.26, m: 1, p: "acier", u: 0.4 }, CUIVRE: Matiere = { c: J.cuivre, r: 0.3, m: 1, p: "acier", u: 0.5 }, CHROME: Matiere = { c: "#c9ccd2", r: 0.14, m: 1, p: "acier", u: 0.3 }, CUIR: Matiere = { c: "#7a4526", r: 0.55, p: "caoutchouc", u: 0.5 }, GOMME: Matiere = { c: "#1a161d", r: 0.8, p: "caoutchouc", u: 0.2 };
/** Le long de Z plutôt que de Y : pour tout ce qui regarde l'élève. */
export const avant = (p: V3, r = 0): THREE.Matrix4 => pose(p, [Math.PI / 2, 0, r]);
/** Ajoute dans le repère d'un meuble : `const t = meuble(m, [x, y, z], angle); t(boite(…), BOIS, pose(…))`. */
export const meuble = (m: Maille, p: V3, tourne = 0, e = 1) => { const a = pose(p, [0, tourne, 0], e); return (g: THREE.BufferGeometry, mt: Matiere, at: THREE.Matrix4 = new THREE.Matrix4()) => ajoute(m, g, mt, a.clone().multiply(at)); };
export type Pose = ReturnType<typeof meuble>;
/** Mur vertical de (x0, z0) à (x1, z1), visible du côté gauche quand on va de l'un à l'autre. */
export const paroi = (m: Maille, a: [number, number], b: [number, number], y0: number, y1: number, mt: Matiere, pas = 0.33) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return ajoute(m, pan([a[0], y0, a[1]], [b[0] - a[0], 0, b[1] - a[1]], [0, y1 - y0, 0], Math.max(1, Math.round(L / pas)), Math.max(1, Math.round((y1 - y0) / pas))), mt); };
/** Boulons en cercle, tournés vers +Z. */
export const boulons = (t: Pose, p: V3, R: number, n: number, r = 0.02, mt: Matiere = ACIER) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2; t(rond(r, r, 6, r * 0.25), mt, avant([p[0] + Math.cos(a) * R, p[1] + Math.sin(a) * R, p[2]])); } };
/** Conduite : tube, colliers à chaque bout. */
export const conduite = (m: Maille, pts: V3[], r: number, mt: Matiere, n = 30) => { ajoute(m, tuyau(pts, r, n, 12), mt); for (const [i, k] of [[0, 1], [pts.length - 1, pts.length - 2]] as const) { const a = new THREE.Vector3(...pts[i]!), b = new THREE.Vector3(...pts[k]!), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); ajoute(m, rond(r * 1.35, r * 0.7, 20, r * 0.15), SOMBRE, new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1))); } };
/** Volant de vanne, dans le plan XY. */
export const volant = (t: Pose, p: V3, R: number, c: string = J.rouge, at = new THREE.Matrix4()) => { const g = (x: THREE.BufferGeometry, mt: Matiere, q: THREE.Matrix4) => t(x, mt, pose(p).multiply(at).multiply(q)); g(tore(R, R * 0.13, 30, 9), email(c, 0.35), pose([0, 0, 0])); for (let i = 0; i < 3; i++) g(boite(R * 2, R * 0.16, R * 0.12, R * 0.04, 1), email(c, 0.35), pose([0, 0, 0], [0, 0, (i * Math.PI) / 3])); g(rond(R * 0.24, R * 0.3, 16, R * 0.05), LAITON, avant([0, 0, 0])); };
/** Lampe d'atelier sous grille. */
export const hublot = (t: Pose, p: V3, r = 0.13, c = "#ffb65c", e = 0.9) => { t(tour([[r * 1.25, -0.03], [r * 1.25, 0.02], [r, 0.05], [r, -0.03]], 24, 0.008), SOMBRE, avant(p)); t(boule(r * 0.92, 18, 12), lueur(c, e), pose([p[0], p[1], p[2] + 0.02], [0, 0, 0], [1, 1, 0.75])); for (const a of [0, Math.PI / 2]) t(tore(r * 0.98, 0.009, 16, 5), SOMBRE, pose([p[0], p[1], p[2] + 0.03], [0, Math.PI / 2, a])); };

/** Les polygones d'un dessin de papier : lit les tracés M, L, H et V de nos propres dessins. */
export function traces(svg: string): { c: string; l: [number, number][][] }[] {
  const par = new Map<string, [number, number][][]>();
  for (const q of svg.matchAll(/<path\b[^>]*>/g)) { const d = / d="([^"]+)"/.exec(q[0])?.[1], c = / fill="([^"]+)"/.exec(q[0])?.[1]; if (!d || !c || c === "none") continue; const l = par.get(c) ?? []; par.set(c, l); let p: [number, number][] = [], x = 0, y = 0, cmd = "", pair: number | null = null;
    for (const [k] of d.matchAll(/[MLHVZ]|-?\d*\.?\d+/g)) { if (/[A-Z]/.test(k)) { if ((k === "M" || k === "Z") && p.length > 2) { l.push(p); } if (k === "M" || k === "Z") p = []; cmd = k; pair = null; continue; } const n = Number(k); if (cmd === "H") { x = n; p.push([x, y]); } else if (cmd === "V") { y = n; p.push([x, y]); } else if (pair === null) pair = n; else { x = pair; y = n; pair = null; p.push([x, y]); if (cmd === "M") cmd = "L"; } } if (p.length > 2) l.push(p); }
  return [...par].map(([c, l]) => ({ c, l }));
}
const aire = (p: [number, number][]) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return s + x * v - u * y; }, 0);
export const SIGNES: AnswerShape[] = ["ranger", "ordonner", "regler", "calculer", "construire"];
/** Le signe d'une façon de répondre, en relief, centré, haut de `h` mètres, face à +Z. Les mêmes dessins que sur les boutons. */
export function signe(s: AnswerShape, h: number, pose1: (g: THREE.BufferGeometry, c: 0 | 1) => void) {
  traces(SHAPE_ICON[s]("A", "B")).forEach(({ c, l }) => { for (const p of l) { const q = p.map(([x, y]): [number, number] => [((x - 30) / 60) * h, ((30 - y) / 60) * h]); pose1(plaque(aire(q) < 0 ? q.reverse() : q, c === "A" ? 0.016 : 0.028, 0.003), c === "A" ? 0 : 1); } });
}
