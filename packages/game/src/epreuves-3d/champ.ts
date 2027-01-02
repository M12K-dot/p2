import { Color, Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, MeshBasicMaterial, Vector3, type BufferGeometry, type Material } from "three";
import type { Carte, PlanLieu } from "../trois-d/lieu";
import { BRUIT } from "../trois-d/matiere";

/** Une rangée tous les 2,6 m, une colonne tous les 1,62 m ; le champ monte un peu vers le portique. */
export const PAS = 2.6, COL = 1.62, MONTE = 0.16;
const h = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Le dessus d'une pierre, tel qu'on y pose le pied. */
export const pierre = (i: number, large: number, v = new Vector3()) => { const r = Math.floor(i / large), c = i % large; return v.set((c - (large - 1) / 2) * COL + (h(i, 1) - 0.5) * 0.26, r * MONTE + (h(i, 2) - 0.5) * 0.24, -r * PAS + (h(i, 3) - 0.5) * 0.34); };
export const arrivee = (rangs: number, v = new Vector3()) => v.set(0, (rangs - 1) * MONTE + 0.12, -(rangs - 1) * PAS - 4.1);
export const DEPART = new Vector3(0, 0, 4.3);

const SOL = "void main(){gl_FragColor=vec4(.5);}";
export const CHAMP: PlanLieu = { nom: "champ", sol: SOL, cone: 0, poussiere: { boite: [[-6, -1, -16], [6, 4.5, 6]], c: 0xffd9a0 }, ombre: [14, 56] };
/** Le ciel que renvoient les matières : doré devant, bleu derrière, la brume claire dessous. */
export const REFLETS: Carte[] = [[0xffc98a, 9, [-3, 4, -9], 5, 3], [0xffe2b8, 1.5, [0, 3, -12], 24, 7], [0x86b4c8, 0.95, [0, 9, 2], 26, 20], [0x7fa6b4, 0.8, [9, 3, 8], 14, 9], [0xb9c9bd, 0.75, [0, -5, 0], 30, 30]];

const M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), P = new Vector3(), Y = new Vector3(0, 1, 0);
/** Un objet répété : on range ses places, un seul dessin. */
export class Foule {
  readonly mesh: InstancedMesh; private n = 0;
  constructor(g: BufferGeometry, m: Material, readonly max: number, ombre = true) { this.mesh = new InstancedMesh(g, m, max); this.mesh.castShadow = ombre; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; }
  debut() { this.n = 0; return this; }
  pose(p: Vector3, tour = 0, e = 1, q?: Quaternion, c?: Color) { if (this.n >= this.max) return -1; M.compose(p, q ?? Q.setFromAxisAngle(Y, tour), S.setScalar(e)); this.mesh.setMatrixAt(this.n, M); if (c) this.mesh.setColorAt(this.n, c); return this.n++; }
  fin() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
}
/** Le cercle d'un seul coup de pinceau, posé sur la pierre qu'on vise. */
export class Cercle {
  readonly mesh: Mesh; readonly u = { k: { value: 0 }, c: { value: new Color(1, 0.42, 0.06) }, f: { value: 1 }, g: { value: 0 }, ep0: { value: 1 } };
  constructor(graine: number) {
    const g = new PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); this.u.g.value = graine;
    this.mesh = new Mesh(g, new ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform float k;uniform vec3 c;uniform float f;uniform float g;uniform float ep0;${BRUIT}void main(){float a=fract(atan(v.y,v.x)/6.28318+.5+g),r=length(v),t=a/max(k,.001);if(t>1.)discard;float ep=mix(.13,.03,t)*ep0*(1.-smoothstep(.9,1.,t)*.6),rr=.8+.035*sin(a*6.283+1.);float d=abs(r-rr+.03*(vn(vec2(a*9.,g),64.)-.5));float fil=vn(vec2(r*70.,a*5.+g*3.),512.);float m=smoothstep(ep,ep*.72,d)*smoothstep(.0,.35,fil+1.1-t*1.05);if(m<.02)discard;gl_FragColor=vec4(c*(1.1+.5*fil),m*f);}` }));
    this.mesh.renderOrder = 4;
  }
  detruit() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** La trajectoire du saut, en gouttes d'encre lumineuses qui avancent. */
export class Elan {
  readonly mesh: InstancedMesh; private v = new Vector3();
  constructor(private n = 15) { this.mesh = new InstancedMesh(new SphereGeometry(0.055, 10, 8), new MeshBasicMaterial({ color: new Color(2.6, 1.15, 0.22), toneMapped: false }), n); this.mesh.frustumCulled = false; this.mesh.visible = false; }
  suit(f: (k: number, v: Vector3) => Vector3, force: number, t: number) { this.mesh.visible = force > 0.02; for (let i = 0; i < this.n; i++) { const k = ((i + (t * 2.2) % 1) / this.n) * 0.94 + 0.03; f(k, this.v); M.compose(this.v, Q.identity(), S.setScalar(Math.max(0.001, Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 0.5 * (k <= force * 1.05 ? 1 : 0) * (1.15 - k * 0.45)))); this.mesh.setMatrixAt(i, M); } this.mesh.instanceMatrix.needsUpdate = true; }
  detruit() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
/** Un vol d'oiseaux blancs qui traverse le val, loin devant. */
export class Vol {
  readonly g = new Group(); private ailes: Mesh[][] = []; private l: Mesh[] = [];
  constructor(corps: BufferGeometry, aile: BufferGeometry, m: Material, n: number) { for (let i = 0; i < n; i++) { const o = new Mesh(corps, m), a = [1, -1].map((s) => { const x = new Mesh(aile, m); x.scale.x = s; o.add(x); return x; }); o.scale.setScalar(1.15); this.ailes.push(a); this.l.push(o); this.g.add(o); } }
  avance(t: number) { this.l.forEach((o, i) => { const k = ((t * 0.55 + 9) % 46) - 23, r = Math.ceil(i / 2) * (i % 2 ? 1 : -1); o.position.set(k - Math.abs(r) * 1.25, 5.6 + Math.sin(t * 0.5 + i) * 0.25 + Math.abs(r) * 0.16, -24 + r * 1.15); o.rotation.set(0, Math.PI / 2, 0); const b = Math.sin(t * 5.4 - Math.abs(r) * 0.8) * 0.55 + 0.12; this.ailes[i]![0]!.rotation.z = b; this.ailes[i]![1]!.rotation.z = -b; }); }
}
export { P as TMP };
