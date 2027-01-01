import { Color, Mesh, Vector3, type MeshStandardMaterial } from "three";
import type { StudentLook } from "../academie-des-sceaux/eleves";
import { Ressort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, type Posture, type Squelette } from "../trois-d/personnage";

const PEAU = ["#b87449", "#935a3b", "#cc8e5e", "#7a4a35"], CHEVEUX = ["#1c1628", "#efe4cb", "#cf3f30", "#ec8330", "#3f5cc4", "#178069"], CAPE = [["#1d5a60", "#dff26a"], ["#7a2f5c", "#f6c9a0"], ["#22684a", "#f6c9a0"], ["#d5dccb", "#cf3f88"], ["#3a3d82", "#dff26a"]] as const;
/** Plus longs et plus droits que les agents de La Classe Furtive : la robe tombe jusqu'au sol. */
export const SILHOUETTE: Squelette = { hanche: 0.87, epaule: [0.175, 0.385], cou: 0.7, bras: 0.27, avant: 0.27, cuisse: 0.4, tibia: 0.4, ecart: 0.07, cheville: 0.08 };
/** Trois coupes : la longue robe, la tunique sur pantalon, le manteau droit. */
export type Coupe = "robe" | "tunique" | "manteau";
/** Le corps de chacun, tiré de son portrait : toujours le même pour le même élève. Grand ou petit, large ou mince, trois coupes. */
export function carrure(l: StudentLook): { garcon: boolean; taille: number; large: number; coupe: Coupe; cape: [number, number] } {
  const n = l.hair * 7 + l.hairColor * 3 + l.skin * 5 + l.eyes * 11 + l.mark * 2 + l.outfit, garcon = ![1, 4, 6].includes(l.hair % 8) && n % 3 !== 0, coupe: Coupe = garcon ? (n % 2 ? "tunique" : "manteau") : n % 4 === 1 ? "tunique" : "robe";
  return { garcon, taille: [0.9, 1.03, 0.96, 1.09, 0.93, 1.0][n % 6]! + (garcon ? 0.03 : 0), large: (garcon ? 1.1 : 0.94) + ((n >> 2) % 3) * 0.06, coupe, cape: coupe === "tunique" ? [1.02, 0.5] : coupe === "manteau" ? [0.86, 0.97] : [1, 1] };
}
const s = (q: number, a = 1) => Math.sin(q * a), sm = (k: number) => k * k * (3 - 2 * k);
/**
 * Un exorciste : tout passe par ses mains. Il les ouvre, trace un cercle plus grand que lui, le tient, puis le pousse.
 * `trace` : avancée du tracé, de 0 à 1, que le doigt du joueur conduit.
 */
export class Exorciste extends Personnage {
  readonly mat: MeshStandardMaterial; private cape: Mesh; private robe: Mesh; private rx = new Ressort(0, 46, 6); private rz = new Ressort(0, 40, 5); private dx = new Vector3(); private m: { k: number }; readonly corps_: ReturnType<typeof carrure>; /** Souffle qui prend les étoffes. */ vent = 0;
  constructor(p: Pieces, look: StudentLook, c: Commun, fin: boolean, readonly i: number, hausse = 1, equipe?: readonly [string, string]) {
    const m = { k: 0 }, K = carrure(look), B = K.garcon ? "-b" : "", e = look.eyes % 4, mk = look.mark % 5, [v, l] = equipe ?? CAPE[look.outfit % 5]!, mat = matiere(c, { fin, couleurs: [new Color(CHEVEUX[look.hairColor % 6]), new Color(v), new Color(l), new Color(PEAU[look.skin % 4])] });
    const P: Record<string, Posture> = {
      // au repos : les paumes ouvertes devant soi, comme on présente une lampe
      pret: (o, { t, phase }) => { o.suit = 0.55; o.tangue = 0.02; o.coudes = 0.55; const y = 0.13 + s(t * 1.3 + phase) * 0.008; o.mg.set(-0.2, y, 0.3); o.md.set(0.2, y, 0.3); o.ag.set(0.3, 1, 0); o.ad.set(-0.3, 1, 0); },
      // le tracé : les deux mains partent du nombril et ouvrent un grand cercle jusqu'au-dessus de la tête
      trace: (o, { t }) => { const k = sm(Math.min(1, m.k)), a = k * 2.5; o.suit = 0.7; o.coudes = 0.6; o.tangue = 0.06 - k * 0.14; const x = 0.07 + Math.sin(a) * 0.37 + k * 0.1, y = 0.3 - Math.cos(a) * 0.37 + k * 0.03, z = 0.3 - k * 0.1; o.mg.set(-x, y + s(t * 9) * 0.006 * k, z); o.md.set(x, y + s(t * 9 + 2) * 0.006 * k, z); o.ag.set(0, 0.3, 1); o.ad.set(0, 0.3, 1); o.tete = [-0.1 * k, 0, 0]; },
      // le sceau est là : on le tient à bout de bras, il pousse
      tient: (o, { t }) => { o.suit = 0.7; o.coudes = 0.7; o.tangue = -0.05; const b = s(t * 2.1) * 0.016; o.mg.set(-0.45, 0.66 + b, 0.2); o.md.set(0.45, 0.66 - b, 0.2); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); o.tete = [-0.12, 0, 0]; },
      // l'élan : tout se ramasse contre la poitrine
      arme: (o) => { o.suit = 0.8; o.tangue = -0.12; o.coudes = 1; o.mg.set(-0.16, 0.34, 0.12); o.md.set(0.16, 0.34, 0.12); o.ag.set(0, 1, 0.3); o.ad.set(0, 1, 0.3); },
      pousse: (o, { q }) => { const k = Math.min(1, q / 0.12); o.suit = 0.9; o.vif = true; o.tangue = 0.26 * k; o.coudes = 0.6; o.mg.set(-0.13, 0.4, 0.12 + 0.4 * k); o.md.set(0.13, 0.4, 0.12 + 0.4 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [new Vector3(-0.1, 0.08, 0.2), new Vector3(0.1, 0.08, -0.22)]; },
      lit: (o, { t }) => { o.suit = 0.85; o.tangue = 0.05; o.coudes = 0.5; o.mg.set(-0.07, 0.32, 0.13); o.md.set(0.14, 0.62 + s(t * 1.9) * 0.012, 0.44); o.ag.set(0.6, 0.6, 0); o.ad.set(-0.3, 1, 0.1); },
      // raté : la lumière lui file entre les doigts, il secoue la main
      rate: (o, { q }) => { o.suit = 0.5; o.tangue = 0.12; o.tete = [0.24, Math.sin(q * 11) * 0.16 * Math.exp(-q * 2), 0]; o.coudes = 0.7; o.mg.set(-0.13, 0.22, 0.3); o.md.set(0.15 + Math.sin(q * 26) * 0.035 * Math.exp(-q * 2.4), 0.25, 0.3); o.ag.set(0.5, 1, 0); o.ad.set(-0.5, 1, 0); },
      garde: (o, { t }) => { o.suit = 0.7; o.tangue = 0.2; o.recul = -0.1; o.coudes = 0.9; o.mg.set(0.07, 0.5 + s(t * 22) * 0.005, 0.27); o.md.set(-0.07, 0.43, 0.31); o.ag.set(0, 0.4, 1); o.ad.set(0, 0.4, 1); o.tete = [0.22, 0, 0]; },
      // viser : le bras gauche tendu vers la cible, la main droite recule la lumière comme une corde
      bande: (o, { t }) => { const k = sm(Math.min(1, m.k)); o.suit = 0.9; o.lacet = 0.42 * k; o.tangue = -0.04 * k; o.coudes = 0.9; o.mg.set(-0.1, 0.42, 0.5); o.md.set(0.1 + 0.16 * k, 0.43, 0.42 - 0.44 * k + s(t * 23) * 0.004 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [new Vector3(-0.1, 0.08, 0.16), new Vector3(0.12, 0.08, -0.2)]; },
      decoche: (o, { q }) => { const k = Math.min(1, q / 0.1); o.suit = 0.9; o.vif = true; o.lacet = 0.34; o.tangue = 0.05; o.coudes = 0.9; o.mg.set(-0.1, 0.43, 0.53); o.md.set(0.26 + 0.1 * k, 0.45 + 0.08 * k, -0.06 - 0.18 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [new Vector3(-0.1, 0.08, 0.16), new Vector3(0.12, 0.08, -0.2)]; },
      // lancer par-dessus l'épaule
      recule: (o) => { const k = sm(Math.min(1, m.k)); o.suit = 0.8; o.lacet = 0.5 * k; o.tangue = -0.1 * k; o.coudes = 0.7; o.mg.set(-0.18, 0.3 + 0.16 * k, 0.36); o.md.set(0.2 + 0.06 * k, 0.3 + 0.46 * k, 0.3 - 0.5 * k); o.ad.set(0, 1, 0); },
      jette: (o, { q }) => { const k = Math.min(1, q / 0.13); o.suit = 0.8; o.vif = true; o.lacet = 0.5 - k * 0.95; o.tangue = 0.24 * k; o.mg.set(-0.2, 0.34 - 0.2 * k, 0.3 - 0.2 * k); o.md.set(0.26 - 0.1 * k, 0.76 - 0.34 * k, -0.2 + 0.7 * k); o.pieds = [new Vector3(-0.1, 0.08, 0.24), new Vector3(0.1, 0.08, -0.22)]; },
      // dénouer, recoudre : les mains vont et viennent devant soi
      noue: (o, { t }) => { const k = 0.3 + m.k * 0.7, w = t * 13; o.suit = 0.85; o.tangue = 0.12; o.coudes = 0.75; o.tete = [0.12, 0, 0]; o.mg.set(-0.11 - s(w) * 0.07 * k, 0.36 + Math.cos(w) * 0.05 * k, 0.36); o.md.set(0.11 + s(w + 1.6) * 0.07 * k, 0.36 - Math.cos(w + 1.6) * 0.05 * k, 0.36); o.ag.set(0.4, 0.8, 0.3); o.ad.set(-0.4, 0.8, 0.3); },
      // tenir un objet à deux mains devant le cœur
      tientObjet: (o, { t }) => { o.suit = 0.5; o.tangue = -0.02; o.coudes = 0.6; const y = 0.24 + s(t * 1.7) * 0.008; o.mg.set(-0.13, y, 0.29); o.md.set(0.13, y, 0.29); o.ag.set(0.3, 1, 0); o.ad.set(-0.3, 1, 0); },
      brandit: (o, { q, t }) => { const k = sm(Math.min(1, q * 2.4)); o.suit = 0.2; o.tangue = -0.1 * k; o.coudes = 0.5; o.tete = [-0.16 * k, 0, 0]; o.mg.set(-0.14, 0.24 + 0.56 * k, 0.28 - 0.08 * k); o.md.set(0.14, 0.24 + 0.56 * k + s(t * 2) * 0.01, 0.28 - 0.08 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); },
      // touché : il recule d'un pas, un bras devant le visage
      touche: (o, { q }) => { const k = Math.exp(-q * 2.6); o.suit = 0.5; o.recul = -0.24 * k; o.tangue = -0.3 * k + 0.04; o.coudes = 0.8; o.tete = [-0.1 * k, 0.2 * k, 0]; o.mg.set(-0.12, 0.34 + 0.2 * k, 0.3); o.md.set(0.2 + 0.12 * k, 0.2, 0.1); },
      // assis par terre, il souffle
      souffle: (o, { t }) => { o.acc = 1.75; o.suit = 0.2; o.tangue = 0.16 + s(t * 2.6) * 0.03; o.tete = [0.2, 0, 0]; o.coudes = 0.3; o.mg.set(-0.22, 0.02, 0.2); o.md.set(0.22, 0.02, 0.2); },
      joie: (o, { q, phase }) => { o.suit = 0; o.tangue = -0.07; o.roulis = Math.sin(q * 2.6 + phase) * 0.035; o.coudes = 0.6; o.tete = [-0.1, 0, Math.sin(q * 2.6 + phase) * 0.06]; const k = Math.min(1, q * 2.2), w = Math.sin(q * 5.2 + phase); o.mg.set(-0.3 - 0.12 * k, 0.2 + 0.6 * k + w * 0.02, 0.12); o.md.set(0.3 + 0.12 * k, 0.2 + 0.6 * k - w * 0.02, 0.12); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); },
      salue: (o, { q }) => { const k = sm(Math.min(1, q * 1.8)); o.suit = 0; o.tangue = 0.42 * k; o.coudes = 0.8; o.mg.set(-0.025, 0.3, 0.2); o.md.set(0.025, 0.3, 0.2); o.ag.set(0, 0.8, 0.6); o.ad.set(0, 0.8, 0.6); o.tete = [0.3 * k, 0, 0]; },
      las: (o) => { o.suit = 0.1; o.tangue = 0.17; o.coudes = 0.35; o.tete = [0.34, 0, 0]; o.mg.set(-0.21, -0.1, 0.14); o.md.set(0.21, -0.1, 0.14); },
    };
    super({ pieces: p, matiere: mat, tete: [`tete${B}`, `traits${B}`, `yeux-${e === 1 ? 1 : e === 3 ? 3 : 0}`, ...(mk ? [`marque-${mk}`] : []), `cheveux-${look.hair % 8}`], sourire: "rire", phase: i * 1.7, postures: P, squelette: { ...SILHOUETTE, epaule: [SILHOUETTE.epaule[0] * K.large, SILHOUETTE.epaule[1]], ecart: K.coupe === "tunique" ? 0.082 : SILHOUETTE.ecart } });
    this.m = m; this.mat = mat; this.corps_ = K; this.jambes = K.coupe === "tunique"; this.g.scale.setScalar(K.taille * hausse); this.torse.scale.set(K.large, 1, 0.94 + K.large * 0.06); this.tete.scale.setScalar(1.04 / (0.55 + K.taille * 0.49)); this.cape = new Mesh(p.geo.cape!, mat); this.cape.position.set(0, 0.44, -0.045); this.cape.scale.set(K.cape[0] * K.large, K.cape[1], 1); this.robe = new Mesh(p.geo.robe!, mat); this.bassin.add(this.cape); this.g.add(this.robe); this.posture = "pret";
  }
  set trace(k: number) { this.m.k = k; } get trace() { return this.m.k; }
  override avance(dt: number, t: number) {
    super.avance(dt, t); const b = this.bassin, h = b.position.y; this.robe.position.set(b.position.x, h, b.position.z * 0.5); const K = this.corps_, L = K.large, H = h / SILHOUETTE.hanche; if (K.coupe === "tunique") this.robe.scale.set(0.9 * L, 0.5 * H, 0.95); else if (K.coupe === "manteau") this.robe.scale.set(0.78 * L, H, 0.82); else this.robe.scale.set(1, H, 1); this.robe.rotation.y += (b.rotation.y * 0.45 - this.robe.rotation.y) * (1 - Math.exp(-dt * 6));
    // les étoffes suivent le corps avec un temps de retard, et prennent le vent du fléau
    const g = this.g.position, vx = dt > 0 ? (g.x - this.dx.x) / dt : 0, vz = dt > 0 ? (g.z - this.dx.z) / dt : 0; this.dx.copy(g); const av = Math.hypot(vx, vz); this.vent *= Math.exp(-dt * 1.6);
    const rx = this.rx.avance(dt, 0.05 + Math.min(0.5, av * 0.28) + this.vent * (0.75 + 0.2 * Math.sin(t * 17 + this.phase)) + Math.sin(t * 0.9 + this.phase) * 0.018), rz = this.rz.avance(dt, Math.sin(t * 0.7 + this.phase) * 0.02 + this.vent * 0.12 * Math.sin(t * 11)); this.cape.rotation.set(rx - b.rotation.x * 0.8, 0, rz); this.robe.rotation.x = -this.vent * 0.1 - b.rotation.x * 0.12;
  }
  override detruit() { super.detruit(); this.mat.dispose(); }
}
