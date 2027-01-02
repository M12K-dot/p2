import { Color, DynamicDrawUsage, InstancedMesh, Matrix4, Quaternion, Vector3, type Material, type Scene } from "three";
import type { Pieces } from "../trois-d/lire";
import type { Niveau } from "../trois-d/types";

/** Une place du public : ses pieds, vers où il est tourné (0 : vers l'élève), et sa taille si elle change de l'ordinaire. */
export type Siege = { x: number; y: number; z: number; cap: number; e?: number };
/** Une rangée de `n` places de `a` à `b`. */
export const rangee = (a: [number, number, number], b: [number, number, number], n: number, cap: number): Siege[] => Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0.5 : i / (n - 1); return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, cap: cap + Math.sin(i * 7.3) * 0.16 }; });
const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), E = new Vector3(), HAUT = new Vector3(0, 1, 0), FAMILLES = 6;
/** Cheveux, habit, parement, peau : deux jeux par silhouette, douze enfants différents. */
const TEINTES: [string, string, string, string][][] = [
  [["#1b1220", "#8a5fd6", "#ffb3cf", "#8f5433"], ["#5a2a18", "#f2b134", "#a81d52", "#c98b5c"]], [["#17101a", "#00908e", "#ffd630", "#a9653d"], ["#2a1512", "#d92f6b", "#f6ead4", "#7f4a2f"]], [["#3a1d12", "#e5531a", "#f6ead4", "#b87548"], ["#1b1220", "#2fae7a", "#ffd630", "#96593a"]],
  [["#1b1220", "#4a63c9", "#ffc928", "#96593a"], ["#3a1d12", "#f6ead4", "#00908e", "#d09a6c"]], [["#1b1220", "#19a8a0", "#fff0c8", "#87502f"], ["#7a3316", "#c23a86", "#ffe08a", "#b57146"]], [["#241418", "#f27b2c", "#4a1f96", "#8b5433"], ["#8a3c16", "#7cc142", "#fff6e6", "#c08052"]],
];
/** De quoi habiller une silhouette. */
export type Habille = (c: [Color, Color, Color, Color]) => Material;
/** Le public : au plus douze tenues à la fois, quel que soit son nombre. Il se balance, puis il saute quand on l'y invite. */
export class Foule {
  private m: InstancedMesh[] = []; private s: (Siege & { f: number; ph: number; e: number; j: number })[]; /** De 0 (sage) à 1 (en fête). */ joie = 0; /** Un public posé sur un décor qui défile : de combien il a avancé, la longueur de la boucle et où elle commence. */ defile: { z: number; long: number; de: number } | null = null; private elan = 0; private looks = 0;
  constructor(p: Pieces, habille: Habille, scene: Scene, l: Siege[], niveau: Niveau) {
    const part = niveau === "haute" ? 1 : niveau === "moyenne" ? 0.7 : 0.45, garde = l.filter((_, i) => (i * 0.618) % 1 < part), jeux = niveau === "haute" ? 2 : 1, looks = FAMILLES * jeux; this.looks = looks;
    this.s = garde.map((x, i) => { const f = (i * 5 + Math.floor(i / looks) * 3 + Math.floor(i / 4)) % looks; return { ...x, f, ph: i * 2.4, e: (x.e ?? 1) * ((f % FAMILLES) % 2 ? 0.96 : 0.87) * (0.94 + ((i * 0.37) % 1) * 0.2), j: 0 }; });
    const mats = Array.from({ length: looks }, (_, k) => { const f = k % FAMILLES, v = jeux === 1 ? f % 2 : Math.floor(k / FAMILLES); return habille(TEINTES[f]![v]!.map((x) => new Color(x)) as [Color, Color, Color, Color]); });
    for (const k of ["assis", "debout"]) for (let f = 0; f < looks; f++) { const n = this.s.filter((x) => x.f === f).length, x = new InstancedMesh(p.geo[`${k}-${f % FAMILLES}`]!, mats[f]!, Math.max(1, n)); x.instanceMatrix.setUsage(DynamicDrawUsage); x.frustumCulled = false; x.receiveShadow = true; x.count = 0; scene.add(x); this.m.push(x); }
  }
  /** Ils se lèvent et crient pendant `s` secondes. */
  acclame(s = 1.6) { this.elan = Math.max(this.elan, s); }
  avance(dt: number, t: number, reduit: boolean) {
    this.elan = Math.max(0, this.elan - dt); const n = this.m.map(() => 0), b = Math.max(this.joie, this.elan > 0 ? 1 : 0);
    for (const x of this.s) {
      const veut = b > 0.5 && (x.ph * 0.37) % 1 < 0.92 ? 1 : 0; x.j += (veut - x.j) * (1 - Math.exp(-dt * (5 + (x.ph % 3)))); const haut = x.j > 0.5, q = reduit ? 0 : 1, saut = haut ? Math.abs(Math.sin(t * 6.2 + x.ph)) * 0.16 * q : 0, v = Math.sin(t * (haut ? 6.2 : 1.1) + x.ph) * (haut ? 0.1 : 0.035) * q;
      Q.setFromAxisAngle(HAUT, x.cap + Math.sin(t * 0.5 + x.ph) * 0.12 * q); const d = this.defile, z = d ? d.de + ((((x.z + d.z - d.de) % d.long) + d.long) % d.long) : x.z; M.compose(P.set(x.x, x.y + saut, z), Q, E.set(x.e ** 0.7 * (1 - v * 0.2), x.e * (1 + v * 0.3), x.e ** 0.7)); M.elements[4]! += v * 0.5; const k = (haut ? this.looks : 0) + x.f; this.m[k]!.setMatrixAt(n[k]!++, M);
    }
    this.m.forEach((x, k) => { x.count = n[k]!; x.visible = n[k]! > 0; x.instanceMatrix.needsUpdate = true; });
  }
  detruit() { for (const x of this.m) x.dispose(); }
}
