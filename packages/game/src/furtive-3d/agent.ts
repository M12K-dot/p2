import { Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import type { AgentLook } from "../furtive/agents";
import type { Pieces } from "../trois-d/lire";
import { CARRURES, VICTOIRES } from "./victoires";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, Y, type Posture } from "../trois-d/personnage";

const PEAU = ["#b87a52", "#9a6340", "#c99265", "#80503a"], CHEVEUX = ["#2a2233", "#f3ead6", "#d22c14", "#f0762a", "#2c4aa6", "#0e7a64"], VESTE = [["#4a2f54", "#f5b400"], ["#d22c14", "#f0b63c"], ["#0c6b58", "#f5b400"], ["#e9dfc6", "#d22c14"], ["#5b4a63", "#6fb9a8"]] as const;
const a = new Vector3(), b = new Vector3(), c = new Vector3(), Q = new Quaternion();
/** Fourches de la fronde, dans son repère. */
export const FOURCHES = [new Vector3(-0.062, 0.166, 0), new Vector3(0.062, 0.166, 0)];
/** Le visage et les couleurs d'un élève, d'après son agent dessiné. */
export function tenueDe(look: AgentLook, cm: Commun, fin: boolean, camp?: readonly [string, string]) {
  const [v, l] = camp ?? VESTE[look.outfit % 5]!, e = look.eyes % 4, mk = look.mark % 5; return { matiere: matiere(cm, { fin, couleurs: [new Color(CHEVEUX[look.hairColor % 6]), new Color(v), new Color(l), new Color(PEAU[look.skin % 4])] }), tete: ["tete", `yeux-${e === 1 ? 1 : e === 3 ? 3 : 0}`, ...(mk ? [`marque-${mk}`] : []), `cheveux-${look.hair % 8}`] };
}
const HEUREUX = Object.keys(VICTOIRES).filter((x) => x !== "complice");
/** Un élève de La Classe Furtive, sans rien en main. */
export class Eleve extends Personnage { readonly mat: MeshStandardMaterial; constructor(p: Pieces, look: AgentLook, cm: Commun, fin: boolean, readonly i: number, postures?: Record<string, Posture>, camp?: readonly [string, string]) { const t = tenueDe(look, cm, fin, camp); super({ pieces: p, matiere: t.matiere, tete: t.tete, sourire: "rire", phase: i * 1.7, postures: { ...VICTOIRES, ...postures }, heureux: HEUREUX }); this.mat = t.matiere; const [h, l] = CARRURES[(look.hair * 2 + look.skin + look.outfit) % CARRURES.length]!; this.g.scale.set(l, h, l); } override detruit() { super.detruit(); this.mat.dispose(); } }

export type Humeur = "pret" | "tir" | "rate" | "abri" | "terre" | "joie" | "triste";
/** Un élève qui tient une fronde : la main gauche porte la fourche, la droite tend la poche. */
export class Agent extends Eleve {
  readonly fronde = new Group(); readonly poche = new Group(); tension = 0; /** La fronde remonte devant les yeux quand on vise. */ leve = 0;
  private bande: Mesh[] = []; private geoBande = new CylinderGeometry(0.0055, 0.0055, 1, 5, 1); private matBande = new MeshStandardMaterial({ color: 0xb5651d, roughness: 0.7 });
  constructor(p: Pieces, look: AgentLook, cm: Commun, fin: boolean, i: number) {
    const moi = { tension: 0, leve: 0, recul: 0 }, tendu: Posture = (o, { haut }) => { const T = moi.tension, le = moi.leve * 0.17; o.suit = 0.75; o.lacet = 0.32; o.tangue = 0.1 - haut * 0.3; o.mg.set(-0.07 + moi.leve * 0.05, 0.5 + le + haut * 0.32, 0.47 - moi.recul * 0.05); o.md.set(0.02 + T * 0.055 + moi.leve * 0.03, 0.515 + le + haut * (0.32 - T * 0.2), 0.43 - T * 0.33 + moi.recul * 0.1); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0.3); };
    super(p, look, cm, fin, i, { pret: tendu, tir: tendu, rate: (o, { q }) => { o.suit = 0.75; o.tangue = 0.16 * Math.sin(Math.min(1, q * 3) * 3.14) + 0.05; o.tete[1] = Math.sin(q * 16) * 0.28 * Math.exp(-q * 2.2); o.mg.set(-0.16, 0.3, 0.36); o.md.set(0.17, 0.12 + Math.exp(-q * 3) * 0.2, 0.22); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0.3); } });
    this.moi = moi; this.posture = "pret"; this.accroupi = 0.5; const m = (k: string) => new Mesh(p.geo[k]!, this.mat); this.fronde.add(m("fronde")); this.poche.add(m("poche")); this.bassin.add(this.fronde, this.poche); for (let k = 0; k < 2; k++) { const q = new Mesh(this.geoBande, this.matBande); this.bande.push(q); this.bassin.add(q); }
  }
  private moi: { tension: number; leve: number; recul: number };
  get humeur() { return this.posture as Humeur; }
  override passe(h: string) { super.passe(h === "abri" ? "cache" : h); }
  /** Position de la poche dans le monde : d'où part la boulette. */
  depart(v: Vector3) { return this.poche.getWorldPosition(v); }
  override avance(dt: number, t: number) {
    this.moi.tension = this.tension; this.moi.leve = this.leve; this.moi.recul = this.recul; super.avance(dt, t); const h = this.posture, q = this.t0, { mg, md } = this, droit = h === "pret" || h === "tir" || h === "rate"; a.copy(this.vise); this.g.worldToLocal(a); const haut = Math.atan2(a.y - 1.2, Math.hypot(a.x, a.z));
    this.fronde.position.copy(mg); this.fronde.position.y += 0.03; Q.setFromAxisAngle(Y, 0); this.fronde.quaternion.copy(Q); this.fronde.rotation.set(-haut * 0.5 + (droit ? 0 : 0.9), droit ? -this.bassin.rotation.y * 0.35 : 0, droit ? 0.08 : 0.5);
    this.fronde.updateMatrix(); const pc = this.poche.position; if (h === "pret") pc.copy(md).add(a.set(-0.02, 0.012, 0.035)); else { pc.set(0, 0.166 + Math.sin(q * 40) * 0.02 * Math.exp(-q * 6), h === "tir" ? 0.05 * Math.exp(-q * 7) * Math.cos(q * 46) + 0.01 : -0.01); pc.applyMatrix4(this.fronde.matrix); if (h !== "tir") pc.y -= 0.05; }
    this.poche.quaternion.copy(this.fronde.quaternion); FOURCHES.forEach((f, i) => { const o = this.bande[i]!; a.copy(f).applyMatrix4(this.fronde.matrix); b.copy(pc); b.x += i ? 0.03 : -0.03; const L = a.distanceTo(b); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(Y, c.copy(a).sub(b).normalize()); o.scale.set(1.25 - Math.min(0.6, L), L, 1.25 - Math.min(0.6, L)); });
  }
  override detruit() { super.detruit(); this.geoBande.dispose(); this.matBande.dispose(); }
}
