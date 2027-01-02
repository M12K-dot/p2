import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, NormalBlending, PerspectiveCamera, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import { BRUIT } from "../trois-d/matiere";

const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3();
/** Un coup de pinceau dans l'air : un ruban qui suit une courbe, face à la caméra, poils visibles au bord. */
export class Trait {
  readonly mesh: Mesh; readonly u; private p: BufferAttribute; private g = new BufferGeometry();
  constructor(c: Color, private n = 28, lumineux = true) {
    const uv = new Float32Array(n * 4), idx: number[] = []; for (let i = 0; i < n; i++) { uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i < n - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    this.g.setAttribute("position", (this.p = new BufferAttribute(new Float32Array(n * 6), 3))); this.g.setAttribute("uv", new BufferAttribute(uv, 2)); this.g.setIndex(idx); this.u = { c: { value: c.clone() }, a: { value: 0 }, temps: { value: 0 }, feu: { value: lumineux ? 1 : 0 } };
    this.mesh = new Mesh(this.g, new ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, blending: lumineux ? AdditiveBlending : NormalBlending, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 v;uniform vec3 c;uniform float a;uniform float temps;uniform float feu;${BRUIT}void main(){float y=abs(v.y-.5)*2.,f=vn(vec2(v.x*7.-temps*3.,v.y*24.),512.),q=smoothstep(1.,.55,y+(f-.5)*.5)*smoothstep(0.,.12,v.x)*(1.-.25*smoothstep(.9,1.,v.x));if(q*a<.01)discard;gl_FragColor=vec4(c*(feu>.5?(.7+1.6*(1.-y)):(.8+.4*f)),q*a);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  /** Dessine la part de la courbe entre `a` et `b`, large de `l` mètres au plus gros. */
  suit(f: (k: number, v: Vector3) => unknown, a: number, b: number, l: number, cam: PerspectiveCamera, t: number, alpha = 1) {
    this.mesh.visible = b - a > 0.005 && alpha > 0.01; if (!this.mesh.visible) return; this.u.a.value = alpha; this.u.temps.value = t; const n = this.n; for (let i = 0; i < n; i++) { const k = a + ((b - a) * i) / (n - 1); f(k, A); f(Math.min(1, k + 0.012), B); if (k >= 0.988) { f(k - 0.012, C); B.subVectors(A, C); } else B.sub(A); D.subVectors(cam.position, A); C.crossVectors(B, D).normalize().multiplyScalar(l * 0.5 * Math.pow(Math.sin(Math.min(1, 0.12 + (i / (n - 1)) * 0.9) * 2.75), 0.8)); this.p.setXYZ(i * 2, A.x + C.x, A.y + C.y, A.z + C.z); this.p.setXYZ(i * 2 + 1, A.x - C.x, A.y - C.y, A.z - C.z); } this.p.needsUpdate = true;
  }
  cache() { this.mesh.visible = false; }
  detruit() { this.g.dispose(); this.mesh.material.dispose(); }
}
/** Une courbe tendue entre deux points, qui se tord un peu : le chemin d'un trait. */
export const courbe = (a: Vector3, b: Vector3, haut: number, cote = 0, tours = 0) => { const d = b.clone().sub(a), x = new Vector3(d.z, 0, -d.x).normalize(); return (k: number, v: Vector3) => { const s = Math.sin(k * Math.PI), q = tours ? Math.sin(k * tours * 6.283) * s * 0.35 : 0, w = tours ? Math.cos(k * tours * 6.283) * s * 0.35 : 0; return v.copy(a).addScaledVector(d, k).addScaledVector(x, cote * s + q).setY(a.y + d.y * k + haut * s + w); }; };
/** Une lueur douce, plate, face au ciel ou face à nous : halo d'un objet à toucher, flaque de lumière. */
export class Halo {
  readonly mesh: Mesh; readonly u;
  constructor(c: Color, couche = true, anneau = false) { const g = new PlaneGeometry(2, 2); if (couche) g.rotateX(-Math.PI / 2); this.u = { c: { value: c.clone() }, a: { value: 0 }, temps: { value: 0 }, an: { value: anneau ? 1 : 0 } }; this.mesh = new Mesh(g, new ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending, side: DoubleSide, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 v;uniform vec3 c;uniform float a;uniform float temps;uniform float an;void main(){float r=length(v);if(r>1.)discard;float q=an>.5?smoothstep(.16,.0,abs(r-.8))*(.55+.45*sin(atan(v.y,v.x)*14.+temps*2.)):pow(1.-r,1.4);gl_FragColor=vec4(c*q,a*q);}` })); this.mesh.renderOrder = 3; this.mesh.frustumCulled = false; }
  regle(p: Vector3, r: number, a: number, t: number) { this.mesh.visible = a > 0.01; this.mesh.position.copy(p); this.mesh.scale.setScalar(r); this.u.a.value = a; this.u.temps.value = t; }
  detruit() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** Une luciole : un cœur vif et son auréole, qui palpitent. */
export class Luciole {
  readonly g = new Group(); private coeur: Mesh; private aura: Halo; readonly p = new Vector3();
  constructor(readonly c: Color, private k = 1) { this.coeur = new Mesh(new SphereGeometry(0.045 * k, 12, 9), new MeshBasicMaterial({ color: c.clone().multiplyScalar(3.2).lerp(new Color(3, 3, 2.4), 0.4), toneMapped: false })); this.aura = new Halo(c, false); this.g.add(this.coeur, this.aura.mesh); this.g.visible = false; }
  /** `tenue` : couvée dans les mains, sa lueur se fait petite pour laisser voir le visage. */
  regle(p: Vector3, cam: PerspectiveCamera, t: number, a = 1, tenue = false) { this.p.copy(p); this.g.visible = a > 0.01; this.g.position.copy(p); this.aura.mesh.quaternion.copy(cam.quaternion); this.aura.mesh.visible = true; this.aura.u.a.value = a * (tenue ? 0.34 : 0.8 + 0.2 * Math.sin(t * 11)); this.aura.mesh.scale.setScalar((tenue ? 0.24 : 0.42) * this.k * (0.94 + 0.06 * Math.sin(t * 7))); this.coeur.scale.setScalar(a * (tenue ? 0.62 : 1)); }
  detruit() { this.coeur.geometry.dispose(); this.coeur.material.dispose(); this.aura.detruit(); }
}
