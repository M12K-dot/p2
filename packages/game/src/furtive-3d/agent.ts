import { Color, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Object3D } from "three";
import type { AgentLook } from "../furtive/agents";
import { fusionne, type Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";

const PEAU = ["#b06c45", "#8f5a3a", "#cb8c60", "#784a32"], CHEVEUX = ["#2a2233", "#f3ead6", "#d22c14", "#f0762a", "#2c4aa6", "#0e7a64"], VESTE = [["#4a2f54", "#f5b400"], ["#d22c14", "#f3ead6"], ["#0c6b58", "#f5b400"], ["#e9dfc6", "#d22c14"], ["#5b4a63", "#f3ead6"]] as const;
const Y = new Vector3(0, 1, 0), a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), M = new Matrix4(), Q = new Quaternion();
/** Fourches de la fronde, dans son repère. */
export const FOURCHES = [new Vector3(-0.062, 0.166, 0), new Vector3(0.062, 0.166, 0)];
/** Pose un segment qui pend le long de -Y : de `p`, vers `v`, le motif Z tourné vers `z`. */
function tend(o: Object3D, p: Vector3, v: Vector3, z: Vector3) { const y = a.copy(p).sub(v).normalize(), x = b.crossVectors(y, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); c.crossVectors(x, y); M.makeBasis(x, y, c); o.position.copy(p); o.quaternion.setFromRotationMatrix(M); }

export type Humeur = "pret" | "tir" | "rate" | "abri" | "terre" | "joie" | "triste";
/** Un élève de la classe, articulé à la main : pas de squelette à charger, tout est calculé. */
export class Agent {
  readonly g = new Group(); readonly mat: MeshStandardMaterial; readonly fronde = new Group(); readonly poche = new Group();
  /** Ce qu'il regarde, en coordonnées du monde. */ readonly vise = new Vector3(0, 1.8, 0); tension = 0; /** La fronde remonte devant les yeux quand on vise. */ leve = 0; humeur: Humeur = "pret"; accroupi = 0.5; /** Décalage de respiration. */ readonly phase: number; recul = 0;
  private t0 = 0; private bassin = new Group(); private tete = new Group(); private torse: Mesh; private br: Mesh[] = []; private av: Mesh[] = []; private cu: Mesh[] = []; private ti: Mesh[] = []; private bande: Mesh[] = []; private mg = new Vector3(); private md = new Vector3(); private geoTete: BufferGeometry; private geoBande = new CylinderGeometry(0.0055, 0.0055, 1, 5, 1); private matBande = new MeshStandardMaterial({ color: 0xb5651d, roughness: 0.7 }); private tangue = 0; private rire: Mesh;
  constructor(p: Pieces, look: AgentLook, cm: Commun, fin: boolean, readonly i: number) {
    const [v, l] = VESTE[look.outfit % 5]!; this.mat = matiere(cm, { fin, couleurs: [new Color(CHEVEUX[look.hairColor % 6]), new Color(v), new Color(l), new Color(PEAU[look.skin % 4])] }); this.phase = i * 1.7;
    const G = p.geo, m = (k: string) => new Mesh(G[k]!, this.mat), e = look.eyes % 4, oeil = e === 1 ? 1 : e === 3 ? 3 : 0, mk = look.mark % 5; this.geoTete = fusionne([G.tete!, G[`yeux-${oeil}`]!, ...(mk ? [G[`marque-${mk}`]!] : []), G[`cheveux-${look.hair % 8}`]!]);
    this.rire = m("rire"); this.rire.visible = false; this.tete.add(new Mesh(this.geoTete, this.mat), this.rire); this.torse = m("torse"); this.bassin.add(this.torse, this.tete); this.g.add(this.bassin);
    for (const s of [0, 1]) { const x = m("bras"), y = m("avant"), u = m("cuisse"), w = m("tibia"); if (s) y.scale.x = 1; this.br.push(x); this.av.push(y); this.cu.push(u); this.ti.push(w); this.bassin.add(x, y); this.g.add(u, w); }
    this.fronde.add(m("fronde")); this.poche.add(m("poche")); this.bassin.add(this.fronde, this.poche); for (let k = 0; k < 2; k++) { const q = new Mesh(this.geoBande, this.matBande); this.bande.push(q); this.bassin.add(q); }
    this.g.rotation.y = Math.PI;
  }
  /** Montre ou cache les jambes : inutiles derrière un pupitre. */
  set jambes(v: boolean) { for (const x of [...this.cu, ...this.ti]) x.visible = v; }
  /** Vue par ses yeux : on ne garde que les bras et la fronde. */
  oeil(v: boolean) { this.tete.visible = this.torse.visible = !v; }
  ombre(v: boolean) { this.g.traverse((o: Object3D) => { if ((o as Mesh).isMesh) { o.castShadow = v; o.receiveShadow = true; } }); }
  couches(n: number) { this.g.traverse((o: Object3D) => o.layers.enable(n)); }
  passe(h: Humeur) { if (h !== this.humeur) { this.humeur = h; this.t0 = 0; } this.rire.visible = h === "joie"; }
  /** Position de la poche dans le monde : d'où part la boulette. */
  depart(v: Vector3) { return this.poche.getWorldPosition(v); }
  avance(dt: number, t: number) {
    this.t0 += dt; const h = this.humeur, q = this.t0, r = Math.sin(t * 1.9 + this.phase), k = 1 - Math.exp(-dt * 11); this.recul *= Math.exp(-dt * 9);
    const acc = h === "abri" ? 1 : h === "joie" || h === "triste" ? 0 : h === "terre" ? 1 : this.accroupi, saut = h === "joie" ? Math.abs(Math.sin(q * 5.2 + this.phase)) * 0.16 : 0, by = this.bassin.position; by.y += (0.8 - acc * 0.34 + saut + r * 0.006 - by.y) * (h === "joie" ? 1 : k); by.z += ((h === "terre" ? -0.35 : 0) - by.z) * k;
    // regard et buste vers la cible
    d.copy(this.vise); this.g.worldToLocal(d); const lac = h === "joie" ? 0 : Math.atan2(d.x, d.z), haut = Math.atan2(d.y - 1.2, Math.hypot(d.x, d.z)); const tx = h === "terre" ? 1.25 : h === "abri" ? 0.55 : h === "triste" ? 0.28 : h === "rate" ? 0.16 * Math.sin(Math.min(1, q * 3) * 3.14) + 0.05 : 0.1 - haut * 0.3 - this.recul * 0.18; this.tangue += (tx - this.tangue) * k;
    this.bassin.rotation.set(this.tangue, lac * 0.75 + (h === "pret" || h === "tir" ? 0.32 : 0), h === "joie" ? Math.sin(q * 5.2) * 0.06 : 0); this.tete.position.set(0, 0.665, 0.012); this.tete.rotation.set((h === "triste" ? 0.45 : h === "terre" ? 0.3 : h === "joie" ? -0.18 : -haut * 0.6) - this.tangue * 0.6, lac * 0.25 - (h === "pret" || h === "tir" ? 0.32 : 0) + (h === "rate" ? Math.sin(q * 16) * 0.28 * Math.exp(-q * 2.2) : 0), r * 0.02);
    // mains : la gauche porte la fronde, la droite tend la poche
    const T = this.tension, mg = this.mg, md = this.md, kk = 1 - Math.exp(-dt * 16);
    if (h === "pret" || h === "tir") { const le = this.leve * 0.17; a.set(-0.07 + this.leve * 0.05, 0.5 + le + haut * 0.32, 0.47 - this.recul * 0.05); b.set(0.02 + T * 0.055 + this.leve * 0.03, 0.515 + le + haut * (0.32 - T * 0.2), 0.43 - T * 0.33 + this.recul * 0.1); }
    else if (h === "joie") { a.set(-0.24, 0.86 + Math.sin(q * 10) * 0.03, 0.1); b.set(0.25, 0.85 + Math.cos(q * 10) * 0.03, 0.1); } else if (h === "abri") { a.set(-0.14, 0.52, 0.2); b.set(0.13, 0.55, 0.19); } else if (h === "rate") { a.set(-0.16, 0.3, 0.36); b.set(0.17, 0.12 + Math.exp(-q * 3) * 0.2, 0.22); } else { a.set(-0.19, 0.0, 0.14); b.set(0.19, 0.0, 0.14); }
    mg.lerp(a, kk); md.lerp(b, kk); const droit = h === "pret" || h === "tir" || h === "rate";
    this.bras(0, mg, droit ? Y : c.set(0, 0, 1).clone()); this.bras(1, md, droit ? c.set(0, 1, 0.3).clone() : c.set(0, 0, 1).clone());
    this.fronde.position.copy(mg); this.fronde.position.y += 0.03; Q.setFromAxisAngle(Y, 0); this.fronde.quaternion.copy(Q); this.fronde.rotation.set(-haut * 0.5 + (droit ? 0 : 0.9), droit ? -this.bassin.rotation.y * 0.35 : 0, droit ? 0.08 : 0.5);
    this.fronde.updateMatrix(); const pc = this.poche.position; if (h === "pret") pc.copy(md).add(a.set(-0.02, 0.012, 0.035)); else { pc.set(0, 0.166 + Math.sin(q * 40) * 0.02 * Math.exp(-q * 6), h === "tir" ? 0.05 * Math.exp(-q * 7) * Math.cos(q * 46) + 0.01 : -0.01); pc.applyMatrix4(this.fronde.matrix); if (h !== "tir") pc.y -= 0.05; }
    this.poche.quaternion.copy(this.fronde.quaternion); FOURCHES.forEach((f, i) => { const o = this.bande[i]!; a.copy(f).applyMatrix4(this.fronde.matrix); b.copy(pc); b.x += i ? 0.03 : -0.03; const L = a.distanceTo(b); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(Y, c.copy(a).sub(b).normalize()); o.scale.set(1.25 - Math.min(0.6, L), L, 1.25 - Math.min(0.6, L)); });
    // jambes : genoux vers l'avant, pieds au sol
    for (const s of [0, 1]) { const x = s ? 0.085 : -0.085, pz = acc * (s ? -0.16 : 0.14) + (h === "terre" ? 0.1 : 0); a.set(x, by.y - 0.02, by.z); b.set(x * 1.45, 0.11 + saut * 0.9, pz); const L = Math.min(0.715, a.distanceTo(b)), e = a.distanceTo(b), g = Math.sqrt(Math.max(0, 0.36 * 0.36 - (L / 2) ** 2)); if (e > 0.715) b.sub(a).multiplyScalar(0.715 / e).add(a); const hip = a.clone(), pied = b.clone(), gen = hip.clone().lerp(pied, 0.5).add(c.set((s ? 1 : -1) * g * 0.25, 0, g)); tend(this.cu[s]!, hip, gen, d.set(0, 0, 1).clone()); tend(this.ti[s]!, gen, pied, d.set(0, 0, 1).clone()); }
  }
  private bras(s: 0 | 1, main: Vector3, axe: Vector3) {
    const ep = new Vector3(s ? 0.205 : -0.205, 0.395, 0), u = 0.25, f = 0.285, v = main.clone().sub(ep), L = Math.min(u + f - 0.004, Math.max(0.08, v.length())); v.normalize(); const q = (u * u - f * f + L * L) / (2 * L), h = Math.sqrt(Math.max(0, u * u - q * q)); const pole = new Vector3(s ? 0.75 : -0.35, -0.9, -0.25); pole.addScaledVector(v, -pole.dot(v)).normalize(); const coude = ep.clone().addScaledVector(v, q).addScaledVector(pole, h); tend(this.br[s]!, ep, coude, new Vector3(0, 0, 1)); tend(this.av[s]!, coude, ep.clone().addScaledVector(v, L), axe);
  }
  detruit() { this.mat.dispose(); this.geoTete.dispose(); this.geoBande.dispose(); this.matBande.dispose(); }
}
