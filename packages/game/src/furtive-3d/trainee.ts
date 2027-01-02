import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from "three";

/** Le ruban de lumière que laisse une lame : le long de la pointe, il s'efface en un quart de seconde. */
export class Trainee {
  readonly mesh: Mesh; private geo = new BufferGeometry(); private ap: BufferAttribute; private ac: BufferAttribute; private mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }); private pos: Float32Array; private col: Float32Array; private l: { a: Vector3; b: Vector3; k: number; t: number }[] = [];
  /** Éclat voulu, de 0 à 1 : la lame ne marque l'air que pendant une botte. */ force = 0; readonly couleur = new Color(1.6, 0.95, 0.35);
  constructor(private n = 52, private vie = 0.2) {
    this.pos = new Float32Array(n * 6); this.col = new Float32Array(n * 6); this.ap = new BufferAttribute(this.pos, 3); this.ac = new BufferAttribute(this.col, 3); this.geo.setAttribute("position", this.ap); this.geo.setAttribute("color", this.ac); const I: number[] = []; for (let i = 0; i < n - 1; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } this.geo.setIndex(I); this.mesh = new Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  avance(dt: number, a: Vector3, b: Vector3) {
    for (const x of this.l) x.t += dt; this.l = this.l.filter((x) => x.t < this.vie).slice(0, this.n - 1); const av = this.l[0]; if (av) { const L = a.distanceTo(b); for (let i = 1; i < 4; i++) { const u = i / 4, x = av.a.clone().lerp(a, u), d = av.b.clone().sub(av.a).lerp(b.clone().sub(a), u).setLength(L); this.l.unshift({ a: x, b: d.add(x), k: this.force, t: dt * (1 - u) }); } } this.l.unshift({ a: a.clone(), b: b.clone(), k: this.force, t: 0 }); let vu = false;
    for (let i = 0; i < this.n; i++) { const x = this.l[Math.min(i, this.l.length - 1)]!, f = i < this.l.length ? x.k * (1 - x.t / this.vie) ** 2 : 0; if (f > 0.01) vu = true; const u = 0.58; this.pos.set([x.a.x + (x.b.x - x.a.x) * u, x.a.y + (x.b.y - x.a.y) * u, x.a.z + (x.b.z - x.a.z) * u, x.b.x, x.b.y, x.b.z], i * 6); const c = this.couleur; for (const [o, g] of [[0, 0], [3, 1]] as const) { this.col[i * 6 + o] = c.r * f * g; this.col[i * 6 + o + 1] = c.g * f * g; this.col[i * 6 + o + 2] = c.b * f * g; } }
    this.mesh.visible = vu; this.ap.needsUpdate = this.ac.needsUpdate = true;
  }
  detruit() { this.geo.dispose(); this.mat.dispose(); }
}
