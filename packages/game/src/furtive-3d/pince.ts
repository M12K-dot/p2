import { BoxGeometry, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Material } from "three";

const N = 15, X = new Vector3(1, 0, 0), u = new Vector3(), v = new Vector3(), w = new Vector3(), a = new Vector3(), b = new Vector3(), M = new Matrix4(), Q = new Quaternion(), E = new Vector3();
/** La pince à rallonge : quinze croisillons qui s'étirent, deux mâchoires au bout. Un seul appel de dessin pour tout le bras. */
export class Pince {
  readonly g = new Group(); readonly base = new Vector3(); readonly bout = new Vector3(); /** 0 fermée, 1 grande ouverte. */ ouvre = 0.6; /** Le bras retombe quand le ressort lâche. */ mou = 0; private barres: InstancedMesh; private tete = new Group(); private m: [Mesh, Mesh]; private geo = new BoxGeometry(1, 0.02, 0.011);
  constructor(machoire: BufferGeometry, mat: Material, private bois: MeshStandardMaterial, private e = 1) {
    this.barres = new InstancedMesh(this.geo, bois, N * 2); this.barres.castShadow = true; this.barres.frustumCulled = false; this.barres.layers.enable(1); const x = new Mesh(machoire, mat), y = new Mesh(machoire, mat); y.rotation.y = Math.PI; this.m = [x, y]; for (const k of this.m) { k.castShadow = true; k.layers.enable(1); this.tete.add(k); } this.g.add(this.barres, this.tete); this.g.visible = false;
  }
  avance(oeil: Vector3) {
    if (!this.g.visible) return; const L = Math.max(0.05, this.base.distanceTo(this.bout)), pas = L / N, l = MathUtils.clamp(0.2 - pas * 0.32, 0.055, 0.2) * this.e; u.copy(this.bout).sub(this.base).divideScalar(L); w.copy(oeil).sub(this.bout).addScaledVector(u, -w.dot(u)); w.copy(oeil).sub(this.bout); w.addScaledVector(u, -w.dot(u)).normalize(); v.crossVectors(w, u).normalize();
    const p = (t: number, s: number, o: Vector3) => o.copy(this.base).addScaledVector(u, t * L).addScaledVector(v, s).setY(o.y - Math.sin(t * Math.PI * 0.5) ** 2 * this.mou * L * 0.5);
    for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const s = k ? 1 : -1; p(i / N, (s * l) / 2, a); p((i + 1) / N, (-s * l) / 2, b); const d = b.distanceTo(a); E.copy(b).sub(a).divideScalar(d); const y = v.clone().addScaledVector(E, -v.dot(E)).normalize(), z = E.clone().cross(y); M.makeBasis(E, y, z); M.scale(a.clone().set(d + 0.018, this.e, this.e)); p((i + 0.5) / N, 0, b); M.setPosition(b.addScaledVector(w, s * 0.007)); this.barres.setMatrixAt(i * 2 + k, M); }
    this.barres.instanceMatrix.needsUpdate = true; M.makeBasis(v, u, w.clone().negate()); if (M.determinant() < 0) M.makeBasis(v.clone().negate(), u, w.clone().negate()); this.tete.quaternion.copy(Q.setFromRotationMatrix(M)); p(1, 0, this.tete.position); this.tete.scale.setScalar(this.e); const o = this.ouvre * 0.62; this.m[0].rotation.set(0, 0, -o + 0.16); this.m[1].rotation.set(0, Math.PI, 0); this.m[1].rotateZ(-o + 0.16); void X;
  }
  /** Le milieu des mâchoires. */
  prise(o: Vector3) { return this.tete.localToWorld(o.set(0, 0.15, 0)); }
  detruit() { this.geo.dispose(); this.barres.dispose(); void this.bois; }
}
