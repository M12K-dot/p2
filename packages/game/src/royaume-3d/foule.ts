import { DynamicDrawUsage, InstancedMesh, Matrix4, Quaternion, Vector3, type Material, type Scene } from "three";
import type { Pieces } from "../trois-d/lire";
import type { Niveau } from "../trois-d/types";

/** Une place du public : ses pieds, vers où il est tourné (0 : vers l'élève), et sa taille si elle change de l'ordinaire. */
export type Siege = { x: number; y: number; z: number; cap: number; e?: number };
/** Une rangée de `n` places de `a` à `b`. */
export const rangee = (a: [number, number, number], b: [number, number, number], n: number, cap: number): Siege[] => Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0.5 : i / (n - 1); return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, cap: cap + Math.sin(i * 7.3) * 0.16 }; });
const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), E = new Vector3(), HAUT = new Vector3(0, 1, 0), FAMILLES = 3;
/** Le public : six passes de dessin en tout, quel que soit son nombre. Il se balance, puis il saute quand on l'y invite. */
export class Foule {
  private m: InstancedMesh[] = []; private s: (Siege & { f: number; ph: number; e: number; j: number })[]; /** De 0 (sage) à 1 (en fête). */ joie = 0; private elan = 0;
  constructor(p: Pieces, mat: Material, scene: Scene, l: Siege[], niveau: Niveau) {
    const part = niveau === "haute" ? 1 : niveau === "moyenne" ? 0.7 : 0.45; this.s = l.filter((_, i) => (i * 0.618) % 1 < part).map((x, i) => ({ ...x, f: (i * 2 + Math.floor(i / 3)) % FAMILLES, ph: i * 2.4, e: (x.e ?? 1) * (0.9 + ((i * 0.37) % 1) * 0.16), j: 0 }));
    for (const k of ["assis", "debout"]) for (let f = 0; f < FAMILLES; f++) { const x = new InstancedMesh(p.geo[`${k}-${f}`]!, mat, Math.max(1, this.s.length)); x.instanceMatrix.setUsage(DynamicDrawUsage); x.frustumCulled = false; x.receiveShadow = true; x.count = 0; scene.add(x); this.m.push(x); }
  }
  /** Ils se lèvent et crient pendant `s` secondes. */
  acclame(s = 1.6) { this.elan = Math.max(this.elan, s); }
  avance(dt: number, t: number, reduit: boolean) {
    this.elan = Math.max(0, this.elan - dt); const n = this.m.map(() => 0), b = Math.max(this.joie, this.elan > 0 ? 1 : 0);
    for (const x of this.s) {
      const veut = b > 0.5 && (x.ph * 0.37) % 1 < 0.92 ? 1 : 0; x.j += (veut - x.j) * (1 - Math.exp(-dt * (5 + (x.ph % 3)))); const haut = x.j > 0.5, q = reduit ? 0 : 1, saut = haut ? Math.abs(Math.sin(t * 6.2 + x.ph)) * 0.16 * q : 0, v = Math.sin(t * (haut ? 6.2 : 1.1) + x.ph) * (haut ? 0.1 : 0.035) * q;
      Q.setFromAxisAngle(HAUT, x.cap + Math.sin(t * 0.5 + x.ph) * 0.12 * q); M.compose(P.set(x.x, x.y + saut, x.z), Q, E.set(x.e * (1 - v * 0.2), x.e * (1 + v * 0.3), x.e)); M.elements[4]! += v * 0.5; const k = (haut ? FAMILLES : 0) + x.f; this.m[k]!.setMatrixAt(n[k]!++, M);
    }
    this.m.forEach((x, k) => { x.count = n[k]!; x.visible = n[k]! > 0; x.instanceMatrix.needsUpdate = true; });
  }
  detruit() { for (const x of this.m) x.dispose(); }
}
