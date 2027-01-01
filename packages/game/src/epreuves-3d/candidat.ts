import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardMaterial, Vector3, type Object3D } from "three";
import type { Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, type Posture, type Squelette } from "../trois-d/personnage";
import type { Visage } from "../trois-epreuves/personnages";
import type { Brume } from "./brume";

/** Plus élancés que les élèves de La Classe Furtive : jambes longues, épaules étroites, tête ronde. */
export const CANDIDAT: Squelette = { hanche: 0.835, epaule: [0.168, 0.352], cou: 0.61, bras: 0.245, avant: 0.262, cuisse: 0.385, tibia: 0.375, ecart: 0.082, cheville: 0.1 };
const PEAU = ["#a5673f", "#7d4b30", "#bf8052", "#5f3825"], /** Encre, cendre claire, prune, châtain sombre, bleu, vert : jamais de blond ni de roux. */ CHEVEUX = ["#1a1b24", "#dedbd2", "#7d2c52", "#4b2b1b", "#2c6fa3", "#2b8a67"], /** Marine, grenade, lin, violet, ocre. */ TUNIQUE = ["#2b4f86", "#a92f47", "#e4d5ae", "#6a3f86", "#c2861f"];
/** L'écharpe de chaque équipe, en volume : six teintes franches, loin des cheveux et des tuniques. */
export const ECHARPES_3D = ["#14b8a6", "#f2b705", "#e0518a", "#7c5cff", "#ef5b4a", "#8fd14f"] as const;
/** Dans une équipe, personne ne se ressemble : si un trait est déjà pris, on passe au suivant. Toujours le même résultat pour la même équipe. */
export function distincts(l: readonly Visage[]): Visage[] {
  const pris = { hair: new Set<number>(), hairColor: new Set<number>(), outfit: new Set<number>() }, n = { hair: 8, hairColor: 6, outfit: 5 };
  return l.map((v, i) => { const r = { ...v }; if (i % 3 === 0) for (const s of Object.values(pris)) s.clear(); for (const k of ["hair", "hairColor", "outfit"] as const) { let x = v[k] % n[k]; while (pris[k].has(x)) x = (x + 1) % n[k]; pris[k].add(x); r[k] = x; } return r; });
}
/** Les mines : ce que le visage dit, d'après la posture. Un récit peut en imposer une. */
export type Mine = "calme" | "decide" | "joie" | "surprise" | "peine" | "clos" | "effort";
const MINE: Record<string, Mine> = { elan: "decide", vrille: "decide", vole: "decide", recoit: "decide", arme: "decide", jette: "effort", vacille: "surprise", rate: "peine", triste: "peine", souffle: "clos", joie: "joie", applaudit: "joie", poing: "joie", lance: "effort", pousse: "effort", court: "decide", furtif: "decide", leve: "joie", terre: "peine", peint: "decide", ecrit: "calme", tache: "surprise", assis: "calme", murmure: "calme", porte: "decide", tape: "effort", tend: "decide", rampe: "decide", fige: "clos", file: "decide" };
const MINES: Mine[] = ["decide", "joie", "surprise", "peine", "clos", "effort"];
const V = (x: number, y: number, z: number) => new Vector3(x, y, z), W = new Vector3(), A = new Vector3(), B = new Vector3(), C = new Vector3();

/** Leur façon de bouger : bas sur les appuis, les bras derrière, comme des coureurs de crête. */
export const GESTES_CANDIDATS: Record<string, Posture> = {
  /** Prêt : un pied devant, le corps un peu de biais, une main basse, l'autre sur la ceinture. */
  pret: (o, { r, haut }) => { o.suit = 0.55; o.acc = 0.2; o.tangue = 0.16 - haut * 0.1; o.lacet = -0.3; o.coudes = 0.7; o.mg.set(-0.26, 0.05 + r * 0.008, 0.2); o.md.set(0.25, 0.02, -0.02); o.pieds = [V(-0.14, 0.12, 0.17), V(0.16, 0.13, -0.17)]; },
  /** L'élan : tout bas, bras tirés en arrière. */
  elan: (o, { haut }) => { o.suit = 0.8; o.acc = 0.95; o.tangue = 0.72 - haut * 0.15; o.coudes = 0.2; o.tete[0] = -0.55; o.mg.set(-0.3, 0.16, -0.42); o.md.set(0.3, 0.16, -0.42); o.pieds = [V(-0.13, 0.13, 0.08), V(0.13, 0.15, -0.12)]; },
  /** En l'air, ramassé. */
  vrille: (o) => { o.vif = true; o.suit = 0; o.tangue = 0.75; o.tete = [0.35, 0, 0]; o.mg.set(-0.16, -0.02, 0.36); o.md.set(0.16, -0.02, 0.36); o.pieds = [V(-0.1, 0.66, 0.34), V(0.1, 0.62, 0.3)]; },
  /** En l'air, étiré : une jambe devant, les bras en ailes. */
  vole: (o, { q }) => { o.suit = 0.2; o.tangue = 0.42; o.tete = [-0.35, 0, 0]; o.mg.set(-0.5, 0.42 + Math.sin(q * 9) * 0.02, -0.16); o.md.set(0.5, 0.36, -0.2); o.pieds = [V(-0.09, 0.42, 0.42), V(0.1, 0.3, -0.5)]; },
  /** Réception : genou plié, une main au sol, l'autre levée derrière. */
  recoit: (o) => { o.acc = 1.25; o.tangue = 0.95; o.suit = 0; o.coudes = 0.4; o.tete = [-0.7, 0, 0]; o.mg.set(-0.16, -0.05, 0.42); o.md.set(0.42, 0.52, -0.3); o.pieds = [V(-0.17, 0.11, 0.24), V(0.2, 0.16, -0.26)]; },
  /** Le pied hésite : bras en balancier. */
  vacille: (o, { q }) => { const k = Math.exp(-q * 1.4); o.vif = false; o.acc = 0.24; o.roulis = Math.sin(q * 9) * 0.3 * k; o.tangue = -0.12 + Math.sin(q * 7 + 1) * 0.16 * k; o.mg.set(-0.5, 0.36 + Math.sin(q * 9) * 0.22 * k, 0.05); o.md.set(0.5, 0.36 - Math.sin(q * 9) * 0.22 * k, 0.05); o.tete = [0.25, 0, 0]; },
  /** Il s'arrête net, une main sur la nuque. */
  rate: (o, { q }) => { o.tangue = 0.05; o.acc = 0.08; o.mg.set(-0.245, -0.12, 0.06); o.md.set(0.13, 0.6, -0.02 + Math.sin(q * 8) * 0.02 * Math.exp(-q)); o.coudes = 1; o.tete = [0.28, Math.sin(Math.min(q, 1.4) * 6) * 0.25 * Math.exp(-q), 0.1]; },
  arme: (o) => { o.suit = 0.7; o.lacet = 0.7; o.tangue = -0.06; o.acc = 0.2; o.mg.set(-0.2, 0.42, 0.34); o.md.set(0.24, 0.7, -0.24); o.pieds = [V(-0.13, 0.1, 0.26), V(0.15, 0.1, -0.2)]; },
  jette: (o, { q }) => { const k = Math.min(1, q / 0.13); o.suit = 0.7; o.lacet = 0.7 - k * 1.35; o.tangue = 0.1 + k * 0.22; o.acc = 0.24; o.mg.set(-0.28, 0.16, -0.12 * k); o.md.set(0.2 - k * 0.12, 0.72 - k * 0.3, -0.24 + k * 0.76); o.pieds = [V(-0.13, 0.1, 0.3), V(0.15, 0.1, -0.24)]; },
  /** Assis en tailleur au bord : il souffle, la partie continue sans lui. */
  souffle: (o, { r }) => { o.acc = 1.72; o.tangue = 0.22 + r * 0.03; o.tete = [0.3, 0, 0]; o.mg.set(-0.24, 0.1, 0.24); o.md.set(0.24, 0.1, 0.24); o.pieds = [V(0.13, 0.12, 0.26), V(-0.13, 0.12, 0.3)]; },
  /** Les trois se saluent du poing. */
  poing: (o, { q }) => { o.suit = 0.5; o.acc = 0.06; o.mg.set(-0.22, -0.1, 0.05); o.md.set(0.2, 0.86 + Math.sin(q * 5) * 0.015, 0.12); o.tete = [-0.25, 0, 0]; },
};

/** La traîne de l'écharpe : une chaîne de points qui suit le corps, le vent et la vitesse, habillée d'un ruban. */
class Traine {
  readonly mesh: Mesh; private p: Vector3[] = []; private a: Vector3[] = []; private pos: BufferAttribute; private nor: BufferAttribute; private g = new BufferGeometry(); readonly mat: MeshStandardMaterial; private neuf = true;
  constructor(c: Color, private n = 11, private pas = 0.125, private larg = 0.115, private ph = 0) {
    for (let i = 0; i < n; i++) { this.p.push(new Vector3()); this.a.push(new Vector3()); } const idx: number[] = []; for (let i = 0; i < n - 1; i++) { const k = i * 3; idx.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); }
    this.g.setAttribute("position", (this.pos = new BufferAttribute(new Float32Array(n * 9), 3))); this.g.setAttribute("normal", (this.nor = new BufferAttribute(new Float32Array(n * 9), 3))); this.g.setIndex(idx);
    this.mat = new MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, side: 2 }); this.mesh = new Mesh(this.g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  saute() { this.neuf = true; }
  avance(dt: number, t: number, haut: Vector3, corps: Vector3, sol: number, vent: Vector3, dos: Vector3) {
    const { p, a, n, pas } = this; if (this.neuf) { this.neuf = false; for (let i = 0; i < n; i++) { p[i]!.copy(haut).addScaledVector(dos, i * pas * 0.5); p[i]!.y -= i * pas * 0.8; a[i]!.copy(p[i]!); } }
    const m = Math.max(1, Math.ceil(dt / 0.012)), h = dt / m, f = Math.exp(-h * 2.6);
    for (let s = 0; s < m; s++) {
      for (let i = 1; i < n; i++) { const q = p[i]!, x = q.x, y = q.y, z = q.z, w = i / n, r = Math.sin(t * 5.2 - i * 0.75 + this.ph) * (1.4 + 2.4 * w), u = Math.sin(t * 3.1 - i * 0.55 + this.ph * 2); q.x += (x - a[i]!.x) * f + (vent.x * (0.6 + 0.5 * u) + r * 0.5) * h * h; q.y += (y - a[i]!.y) * f + (-4.6 + vent.y + r) * h * h; q.z += (z - a[i]!.z) * f + (vent.z * (0.6 + 0.5 * u) - r * 0.4) * h * h; a[i]!.set(x, y, z); }
      for (let k = 0; k < 4; k++) { p[0]!.copy(haut); for (let i = 1; i < n; i++) { A.subVectors(p[i]!, p[i - 1]!); const L = A.length() || 1e-4, e = (L - pas) / L; if (i === 1) p[i]!.addScaledVector(A, -e); else { p[i]!.addScaledVector(A, -e * 0.5); p[i - 1]!.addScaledVector(A, e * 0.5); } } for (let i = 2; i < n; i++) { const q = p[i]!, x = q.x - corps.x, z = q.z - corps.z, d = Math.hypot(x, z); if (d < 0.23 && q.y > corps.y - 0.75 && q.y < corps.y + 0.6) { const g = 0.23 / (d || 1e-3); q.x = corps.x + x * g; q.z = corps.z + z * g; } if (q.y < sol + 0.03) q.y = sol + 0.03; } }
    }
    for (let i = 0; i < n; i++) { const q = p[i]!, k = i / (n - 1); A.subVectors(p[Math.min(n - 1, i + 1)]!, p[Math.max(0, i - 1)]!).normalize(); B.set(0.25, 1, 0.1).addScaledVector(A, -A.dot(B.set(0.25, 1, 0.1))).normalize(); const tw = Math.sin(t * 2.3 - i * 0.5 + this.ph) * 0.55 * k; C.crossVectors(A, B); B.multiplyScalar(Math.cos(tw)).addScaledVector(C, Math.sin(tw)).normalize(); C.crossVectors(A, B).normalize(); const l = this.larg * (0.5 + 0.62 * Math.sin(Math.min(1, k * 1.25) * 1.57)), bout = i === n - 1 ? 0.05 : 0;
      for (let j = -1; j <= 1; j++) { const o = i * 3 + j + 1, c = j === 0 ? 0.016 : 0; this.pos.setXYZ(o, q.x + B.x * l * j + C.x * c + A.x * bout * Math.abs(j), q.y + B.y * l * j + C.y * c + A.y * bout * Math.abs(j), q.z + B.z * l * j + C.z * c + A.z * bout * Math.abs(j)); this.nor.setXYZ(o, C.x + B.x * j * 0.35, C.y + B.y * j * 0.35, C.z + B.z * j * 0.35); } }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  detruit() { this.g.dispose(); this.mat.dispose(); }
}

/** Un candidat : son corps, son visage, et les deux pans de son écharpe aux couleurs de l'équipe. */
export class Candidat extends Personnage {
  readonly mat: MeshStandardMaterial; readonly traines: Traine[]; /** Le vent de la scène. */ readonly vent = new Vector3(3.2, 1.2, 1.4); /** Hauteur du sol sous lui, pour l'écharpe. */ sol = 0;
  constructor(p: Pieces, l: Visage, echarpe: string, c: Commun, fin: boolean, brume: Brume | null, readonly i: number, postures?: Record<string, Posture>) {
    const E = new Color(echarpe), mat = matiere(c, { fin, couleurs: [new Color(CHEVEUX[l.hairColor % 6]), new Color(TUNIQUE[l.outfit % 5]), E, new Color(PEAU[l.skin % 4])] }), mk = l.mark % 5; brume?.pose(mat);
    super({ pieces: p, matiere: mat, tete: ["tete", `cheveux-${l.hair % 8}`, ...(mk ? [`marque-${mk}`] : [])], squelette: CANDIDAT, phase: i * 1.7, postures: { ...GESTES_CANDIDATS, ...postures } });
    this.mines = new Map([["calme", new Mesh(p.geo[`yeux-${l.eyes % 4}`]!, mat)], ...MINES.map((k): [Mine, Mesh] => [k, new Mesh(p.geo[k]!, mat)])]); for (const x of this.mines.values()) { x.receiveShadow = true; x.visible = false; this.tete.add(x); } this.visage("calme");
    this.mat = mat; this.traines = [new Traine(E, 11, 0.125, 0.115, i * 2.1), new Traine(E, 8, 0.115, 0.095, i * 2.1 + 1.3)]; for (const q of this.traines) brume?.pose(q.mat); this.posture = "pret";
  }
  private mines: Map<Mine, Mesh>; private dit: Mine = "calme"; private vu: Mine | null = null; private force: Mine | null = null; private cligne = 2;
  private visage(k: Mine) { if (k === this.vu) return; if (this.vu) this.mines.get(this.vu)!.visible = false; this.mines.get(k)!.visible = true; this.vu = k; }
  /** Impose une mine jusqu'à la prochaine posture ; `null` rend le visage à la posture. */
  mine(k: Mine | null) { this.force = k; }
  override passe(h: string) { if (h !== this.posture) this.force = null; super.passe(h); this.dit = MINE[h] ?? "calme"; }
  override ombre(v: boolean) { super.ombre(v); for (const x of this.mines.values()) x.castShadow = false; }
  /** Les pans vivent dans le monde, pas dans le corps : la scène les ajoute à côté de lui. */
  dans(s: Object3D) { s.add(this.g, ...this.traines.map((q) => q.mesh)); return this; }
  montre(v: boolean) { this.g.visible = v; for (const q of this.traines) q.mesh.visible = v; }
  override avance(dt: number, t: number) {
    super.avance(dt, t); const k = this.force ?? this.dit; this.cligne -= dt; if (this.cligne < -0.12) this.cligne = 2.2 + ((Math.sin(t * 91 + this.i * 7) + 1) * 1.6); this.visage(this.cligne < 0 && (k === "calme" || k === "decide") ? "clos" : k); this.g.updateWorldMatrix(true, true); const dos = new Vector3(0, 0, -1).applyQuaternion(this.g.quaternion), c = this.bassin.getWorldPosition(new Vector3());
    this.traines.forEach((q, k) => { W.set(k ? -0.06 : 0.045, 0.43, -0.1); this.torse.localToWorld(W); q.avance(dt, t, W, c, this.sol, this.vent, dos); });
  }
  override detruit() { super.detruit(); this.mat.dispose(); for (const q of this.traines) { q.mesh.removeFromParent(); q.detruit(); } }
}
