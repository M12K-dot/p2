import type { royaume } from "@p2/pedagogy/client";
import { InstancedMesh, Matrix4, Object3D, type Material, type Scene } from "three";
import type { Pieces } from "../trois-d/lire";

/** Une carte dans le monde. `x` nul : on n'en voit que le dos. */
export type CarteVue = { o: Object3D; x: royaume.Carte | null; vue: boolean };
const POS: [number, number][][] = [[[0, 0]], [[0, 0.118], [0, -0.118]], [[0, 0.155], [0, 0], [0, -0.155]], [[-0.083, 0.115], [0.083, 0.115], [-0.083, -0.115], [0.083, -0.115]]], TAILLE = [1.42, 0.92, 0.66, 0.72], M = new Matrix4(), N = new Matrix4(), D = new Matrix4();
/** Toutes les cartes de la scène, en onze passes de dessin au plus : couleurs, dos, et figures en relief. */
export class Cartes {
  readonly l = new Set<CarteVue>(); private p: InstancedMesh[] = []; private n: number[] = [];
  constructor(G: Pieces["geo"], mat: Material, s: Scene, max: number, ombre: boolean) { for (const k of ["carte-0", "carte-1", "carte-2", "carte-3", "dos", "fig-0", "fig-1", "fig-2", "figv-0", "figv-1", "figv-2"]) { const m = new InstancedMesh(G[k]!, mat, k.startsWith("fig") ? max * 4 : max); m.frustumCulled = false; m.castShadow = ombre && !k.startsWith("fig"); m.receiveShadow = true; m.count = 0; s.add(m); this.p.push(m); this.n.push(0); } }
  pose(x: royaume.Carte | null): CarteVue { const c = { o: new Object3D(), x, vue: true }; this.l.add(c); return c; }
  ote(c: CarteVue) { this.l.delete(c); }
  private met(k: number, m: Matrix4) { this.p[k]!.setMatrixAt(this.n[k]!++, m); }
  avance() {
    this.n.fill(0); for (const { o, x, vue } of this.l) { if (!vue) continue; o.updateMatrix(); if (!x) { this.met(4, o.matrix); continue; } this.met(x.c, o.matrix); const k = (x.c === 3 ? 8 : 5) + x.f, e = TAILLE[x.n - 1]!; for (const [a, b] of POS[x.n - 1]!) { this.met(k, M.multiplyMatrices(o.matrix, D.makeTranslation(a, b, 0).multiply(N.makeScale(e, e, 1)))); } }
    this.p.forEach((m, k) => { m.count = this.n[k]!; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; });
  }
  detruit() { for (const m of this.p) m.dispose(); }
}
