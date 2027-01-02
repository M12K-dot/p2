import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, NormalBlending, Vector3, type PerspectiveCamera as Cam, type Scene } from "three";

const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), BR = 4, SEG = 11;
/** Un éclair : un tronc brisé et trois branches, en rubans tournés vers la caméra. Deux épaisseurs : la lueur, puis le cœur. */
export class Foudre {
  private geo: [BufferGeometry, BufferGeometry]; private m: [Mesh, Mesh]; private mat: [MeshBasicMaterial, MeshBasicMaterial]; private pts: Vector3[][] = []; private v = 0; private larg = 0.1; private chute = 4;
  constructor(s: Scene, private rnd: (a: number, b: number) => number) {
    const g = () => { const q = new BufferGeometry(), i: number[] = []; q.setAttribute("position", new BufferAttribute(new Float32Array(BR * (SEG + 1) * 6), 3)); for (let b = 0; b < BR; b++) for (let k = 0; k < SEG; k++) { const o = (b * (SEG + 1) + k) * 2; i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } q.setIndex(i); return q; }; this.geo = [g(), g()]; this.mat = [new MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }), new MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, side: DoubleSide })]; this.m = this.geo.map((x, i) => { const q = new Mesh(x, this.mat[i]!); q.frustumCulled = false; q.visible = false; q.renderOrder = 6 + i; s.add(q); return q; }) as [Mesh, Mesh];
  }
  /** Trace un éclair de `a` à `b`. `noir` : le cœur est noir, la lueur l'entoure. */
  tombe(a: Vector3, b: Vector3, c: Color, larg = 0.1, noir = false, chute = 4) {
    this.v = 1; this.larg = larg; this.chute = chute; const L = a.distanceTo(b), r = this.rnd, tronc = Array.from({ length: SEG + 1 }, (_, i) => { const k = i / SEG, e = L * 0.055 * Math.sin(k * Math.PI) ** 0.5; return a.clone().lerp(b, k).add(V3(r(-e, e), r(-e, e) * 0.5, r(-e, e))); }); this.pts = [tronc]; for (let q = 1; q < BR; q++) { const d = Math.round(SEG * (0.2 + 0.2 * q)), p = tronc[Math.min(SEG - 2, d)]!, s = q % 2 ? 1 : -1, l = L * r(0.14, 0.26); let x = p.clone(); this.pts.push(Array.from({ length: SEG + 1 }, (_, i) => { if (i) x = x.clone().add(V3((s * l * r(0.3, 1.1)) / SEG, (-l * r(0.3, 1.2)) / SEG, (l * r(-0.5, 0.5)) / SEG)); return x; })); }
    this.mat[0].color.copy(c).multiplyScalar(noir ? 1.6 : 0.9); this.mat[1].color.setRGB(...((noir ? [0.004, 0, 0.01] : [3, 2.7, 3.4]) as [number, number, number])); this.mat[1].blending = noir ? NormalBlending : AdditiveBlending; for (const m of this.m) m.visible = true;
  }
  get vif() { return this.v; }
  avance(dt: number, cam: Cam) {
    if (!this.m[0].visible) return; this.v = Math.max(0, this.v - dt * this.chute); if (this.v <= 0) { for (const m of this.m) m.visible = false; return; }
    this.geo.forEach((g, n) => { const at = g.getAttribute("position") as BufferAttribute; this.pts.forEach((l, b) => l.forEach((p, i) => { A.copy(l[Math.min(SEG, i + 1)]!).sub(B.copy(l[Math.max(0, i - 1)]!)); C.copy(cam.position).sub(p); D.crossVectors(A, C).normalize().multiplyScalar(this.larg * (b ? 0.45 * (1 - i / SEG) : 1 - 0.35 * (i / SEG)) * (n ? 0.32 : 1) * (0.35 + 0.65 * this.v)); const o = (b * (SEG + 1) + i) * 2; at.setXYZ(o, p.x + D.x, p.y + D.y, p.z + D.z); at.setXYZ(o + 1, p.x - D.x, p.y - D.y, p.z - D.z); })); at.needsUpdate = true; this.mat[n]!.opacity = Math.min(1, this.v * 2.2) * (n ? 1 : 0.5); });
  }
  detruit() { for (const g of this.geo) g.dispose(); for (const m of this.mat) m.dispose(); for (const m of this.m) m.removeFromParent(); }
}
const V3 = (x: number, y: number, z: number) => new Vector3(x, y, z);
