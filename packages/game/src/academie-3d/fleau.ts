import { Color, Group, InstancedMesh, MathUtils, Matrix4, Mesh, Quaternion, Vector3, type Material } from "three";
import { LUMIERE } from "../academie-des-sceaux/trait";
import { Ressort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Commun } from "../trois-d/matiere";
import { MOBILE, REFLETE } from "../trois-d/rendu";
import { encre, type Encre } from "./encre";

/** Écrit par l'atelier à côté des pièces : où sont les yeux, le cœur, et ce qui balance. */
type Corps = { yeux: { p: [number, number, number]; r: number; lourd: number }[]; coeur: [number, number, number]; souple: Record<string, number> };
const ORCHIDEE = new Color(0xe0489a), a = new Vector3(), M = new Matrix4(), Q = new Quaternion(), E = new Vector3();
/** Couleur des courbes : orchidée tant que sa nature est cachée, puis celle de son sceau. */
export const nature = (k: number | null) => (k === null ? ORCHIDEE : new Color(LUMIERE[k]!));

/** Un fléau suspendu devant la lune : il respire, il regarde, il encaisse. */
export class Fleau {
  readonly g = new Group(); readonly peau: Encre; readonly coeur: Vector3; private pieces: Record<string, Mesh> = {}; private yeux: { o: Group; lid: Mesh; lourd: number }[] = []; private eclats: InstancedMesh | null = null; private plus: Corps;
  /** Ce qu'il regarde, dans le monde. */ readonly vise = new Vector3(0, 1.4, 5); /** 0 yeux grands ouverts, 1 fermés. */ sommeil = 0; /** Ouvre la gueule, écarte les bras. */ rage = 0; private rageV = 0; /** Il sursaute : les yeux s'arrondissent. Retombe tout seul. */ surprise = 0; /** Il rit, tout secoué. Retombe tout seul. */ rire = 0; /** La tête lui tourne. */ vertige = 0; private ecrase = new Ressort(0, 120, 7); /** Taille : il gonfle quand il se nourrit. */ enfle = 1; private enfleV = 1; private clin = 3; private som = 0;
  private rx = new Ressort(0, 70, 7); private rz = new Ressort(0, 60, 6); private py = new Ressort(0, 60, 7); private pz = new Ressort(0, 60, 8); private mem: Record<string, [Ressort, Ressort]> = {}; /** Place voulue, pour un récit. */ readonly pos = new Vector3();
  constructor(p: Pieces, outils: Pieces, c: Commun, fin: boolean, temps: { value: number }, autre: Material) {
    this.plus = p.plus.corps as Corps; this.peau = encre(c, fin, temps); this.coeur = new Vector3(...this.plus.coeur); const pv = p.pivot.corps!;
    for (const k of Object.keys(p.geo)) { if (k === "eclat") continue; const m = new Mesh(p.geo[k]!, this.peau.mat); m.position.set(...(p.pivot[k] as [number, number, number])); m.castShadow = true; m.receiveShadow = true; m.layers.enable(REFLETE); m.layers.enable(MOBILE); this.pieces[k] = m; if (k === "corps") this.g.add(m); else { m.position.sub(a.set(...pv)); this.pieces.corps?.add(m); } if (this.plus.souple[k]) this.mem[k] = [new Ressort(0, 40, 4.5), new Ressort(0, 40, 4.5)]; }
    const corps = this.pieces.corps!; for (const [k, m] of Object.entries(this.pieces)) if (k !== "corps" && m.parent !== corps) { m.position.set(...(p.pivot[k] as [number, number, number])).sub(a.set(...pv)); corps.add(m); }
    for (const y of this.plus.yeux) { const o = new Group(), q = new Mesh(outils.geo.oeil!, autre), l = new Mesh(outils.geo.paupiere!, this.peau.mat); o.position.set(...y.p).sub(a.set(...pv)); o.scale.setScalar(y.r); o.userData.r0 = y.r; q.layers.enable(REFLETE); o.add(q); const g = new Group(); g.position.copy(o.position); g.scale.setScalar(y.r); g.add(l); corps.add(o, g); this.yeux.push({ o, lid: l, lourd: y.lourd }); }
    if (p.geo.eclat) { this.eclats = new InstancedMesh(p.geo.eclat, this.peau.mat, 14); this.eclats.frustumCulled = false; this.eclats.castShadow = true; this.eclats.layers.enable(REFLETE); this.g.add(this.eclats); } this.peau.coeur.value.set(this.coeur.x - pv[0]!, this.coeur.y - pv[1]!);
  }
  /** Là où un sceau s'imprime, dans le monde. */
  centre(v: Vector3) { return this.pieces.corps!.localToWorld(v.copy(this.coeur).sub(a.set(...(this.pivot)))); }
  private get pivot(): [number, number, number] { const m = this.pieces.corps!; return (m.userData.p ??= m.position.toArray()) as [number, number, number]; }
  /** Reçoit un coup venu de la salle. */
  encaisse(f: number, cote = 0) { this.surprise = 1; this.ecrase.v += f * 2.6; this.pz.v -= f * 1.5; this.rx.v -= f * 1.1; this.rz.v += cote * f * 0.9; for (const l of Object.values(this.mem)) { l[0].v -= f * 4; l[1].v += f * 2 * (cote || 1); } }
  avance(dt: number, t: number, calme: number) {
    const b = calme, c = this.pieces.corps!; this.pivot; this.rageV += (this.rage - this.rageV) * (1 - Math.exp(-dt * 5)); this.enfleV += (this.enfle - this.enfleV) * (1 - Math.exp(-dt * 6)); this.som += (this.sommeil - this.som) * (1 - Math.exp(-dt * 5)); const R = this.rageV;
    const pv = this.pivot; c.position.set(pv[0] + Math.sin(t * 0.43) * 0.07 * b, pv[1] + Math.sin(t * 0.8) * 0.08 * b + this.py.avance(dt), pv[2] + this.pz.avance(dt)); this.g.position.copy(this.pos); this.surprise *= Math.exp(-dt * 1.5); this.rire *= Math.exp(-dt * 1.3); const E1 = MathUtils.clamp(this.ecrase.avance(dt), -0.3, 0.3), H = Math.sin(t * 15) * 0.035 * this.rire, S = this.enfleV * (1 + R * 0.06); this.g.scale.set(S * (1 + E1 * 0.55 - H * 0.6), S * (1 - E1 * 0.6 + H), S); c.position.y += Math.abs(Math.sin(t * 7.5)) * 0.09 * this.rire;
    a.copy(this.vise); c.parent!.worldToLocal(a).sub(c.position); const lac = MathUtils.clamp(Math.atan2(a.x, a.z), -0.5, 0.5); c.rotation.set(this.rx.avance(dt) + Math.sin(t * 0.6) * 0.03 * b + R * 0.14 + this.som * 0.16, lac * 0.45 + Math.sin(t * 0.37) * 0.07 * b, this.rz.avance(dt) + Math.sin(t * 0.52 + 1) * 0.035 * b + Math.sin(t * 7.5) * 0.05 * this.rire + Math.sin(t * 3.2) * 0.09 * this.vertige);
    for (const [k, [x, z]] of Object.entries(this.mem)) { const s = k.endsWith("g") ? -1 : k.endsWith("d") ? 1 : Math.sign(this.pieces[k]!.position.x) || 1, n = k.charCodeAt(k.length - 1), f = this.plus.souple[k]!; this.pieces[k]!.rotation.set(x.avance(dt, Math.sin(t * 0.9 + n) * 0.07 * b * f - R * 0.75 * f), 0, z.avance(dt, s * (Math.sin(t * 0.7 + n * 2) * 0.06 * b + R * 0.5) * f)); }
    if (this.pieces.machoire) { this.pieces.machoire.rotation.x = 0.06 + Math.sin(t * 1.1) * 0.035 * b + R * 0.42; }
    // il cligne, chacun de ses yeux un peu après l'autre
    this.clin -= dt; if (this.clin < -0.6) this.clin = 2.4 + ((t * 7.3) % 3); this.yeux.forEach((y, i) => { const q = this.clin + i * 0.09, cl = q < 0 && q > -0.22 ? Math.sin((-q / 0.22) * Math.PI) : 0, f = Math.min(1, Math.max(cl * b, Math.max(y.lourd * (1 - R) * (1 - this.surprise), this.rire * 0.42) + this.som * (0.62 - y.lourd * 0.5))); y.lid.rotation.x = -0.78 + f * 2.2; a.copy(this.vise); y.o.parent!.worldToLocal(a).sub(y.o.position).normalize(); E.set(0, 0, 1).lerp(a, 0.55); if (this.vertige > 0.05) E.set(Math.cos(t * 7 + i * 2) * 0.5 * this.vertige, Math.sin(t * 7 + i * 2) * 0.5 * this.vertige, 1); E.normalize(); const gr = 1 + 0.2 * this.surprise; y.o.scale.setScalar(y.o.userData.r0 * gr); y.lid.parent!.scale.setScalar(y.o.userData.r0 * gr); y.o.quaternion.slerp(Q.setFromUnitVectors(a.set(0, 0, 1), E), 1 - Math.exp(-dt * 7)); });
    if (this.eclats) { for (let i = 0; i < 14; i++) { const v = 0.28 + (i % 3) * 0.1, q = (i / 14) * 6.283 + t * v * (i % 2 ? 1 : 0.8) * b, r = 1.3 + 0.28 * Math.sin(i * 2.4) + R * 0.5 + 0.06 * Math.sin(t * 1.3 + i), s = 0.72 + 0.55 * Math.abs(Math.sin(i * 1.9)); a.set(Math.cos(q) * r, c.position.y + Math.sin(q * 1 + i) * 0.5 + Math.sin(i * 3.7) * 0.75 - 1.5 * Math.max(0, Math.sin(q)) ** 2, Math.sin(q) * r * 0.75); Q.setFromAxisAngle(E.set(Math.sin(i), 1, Math.cos(i * 2)).normalize(), t * 0.5 + i); M.compose(a, Q, E.set(s, s, s).multiplyScalar(Math.max(0.01, 1 - this.peau.dissous.value * 1.3))); this.eclats.setMatrixAt(i, M); } this.eclats.instanceMatrix.needsUpdate = true; }
    const d = this.peau.dissous.value; for (const y of this.yeux) { const v = d < 0.5; y.o.visible = y.lid.parent!.visible = v; }
  }
  detruit() { this.peau.mat.dispose(); this.eclats?.dispose(); this.g.removeFromParent(); }
}
