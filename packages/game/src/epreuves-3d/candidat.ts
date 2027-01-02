import { BufferAttribute, BufferGeometry, Color, MathUtils, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Matrix4, type Object3D } from "three";
import type { Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, type Posture, type Squelette } from "../trois-d/personnage";
import type { Visage } from "../trois-epreuves/personnages";
import type { Brume } from "./brume";

/** Plus élancés que les élèves de La Classe Furtive : jambes longues, épaules étroites, tête ronde. */
export const CANDIDAT: Squelette = { hanche: 0.835, epaule: [0.168, 0.352], cou: 0.61, bras: 0.245, avant: 0.262, cuisse: 0.385, tibia: 0.375, ecart: 0.082, cheville: 0.1 };
const PEAU = ["#b9784e", "#98603e", "#cd9465", "#7f4f38"], /** Encre, cendre claire, prune, châtain sombre, bleu, vert : jamais de blond ni de roux. */ CHEVEUX = ["#1a1b24", "#dedbd2", "#7d2c52", "#4b2b1b", "#2c6fa3", "#2b8a67"], /** Marine, grenade, lin, violet, ocre. */ TUNIQUE = ["#2b4f86", "#a92f47", "#e4d5ae", "#6a3f86", "#c2861f"];
/** Teintes de peau du public et des équipages, du plus sombre au plus clair. */
export const PEAUX = ["#a5694a", "#c08358", "#87563c", "#d6a172", "#b0744c", "#e2b488"] as const;
/** L'écharpe de chaque équipe, en volume : six teintes franches, loin des cheveux et des tuniques. */
export const ECHARPES_3D = ["#14b8a6", "#f2b705", "#e0518a", "#7c5cff", "#ef5b4a", "#8fd14f"] as const;
/** Dans une équipe, personne ne se ressemble : si un trait est déjà pris, on passe au suivant. Toujours le même résultat pour la même équipe. */
export function distincts(l: readonly Visage[]): Visage[] {
  const pris = { hair: new Set<number>(), hairColor: new Set<number>(), outfit: new Set<number>() }, n = { hair: 8, hairColor: 6, outfit: 5 };
  return l.map((v, i) => { const r = { ...v }; if (i % 3 === 0) for (const s of Object.values(pris)) s.clear(); for (const k of ["hair", "hairColor", "outfit"] as const) { let x = v[k] % n[k]; while (pris[k].has(x)) x = (x + 1) % n[k]; pris[k].add(x); r[k] = x; } return r; });
}
/** Quatre carrures : élancée, large, petite, longue. Longueurs des membres, épaisseur du buste et des membres, taille, tête. */
type Carrure = { taille: number; tete: number; buste: [number, number, number]; gras: number; bras: number; jambes: number; epaule: number };
const CARRURES: Carrure[] = [{ taille: 1, tete: 1, buste: [1, 1, 1], gras: 1, bras: 1, jambes: 1, epaule: 1 }, { taille: 1.07, tete: 1.0, buste: [1.25, 1.03, 1.2], gras: 1.24, bras: 1.03, jambes: 0.99, epaule: 1.26 }, { taille: 0.87, tete: 1.13, buste: [1.04, 0.96, 1.08], gras: 1.05, bras: 0.95, jambes: 0.93, epaule: 0.97 }, { taille: 1.06, tete: 0.96, buste: [0.93, 1.05, 0.94], gras: 0.9, bras: 1.05, jambes: 1.07, epaule: 0.96 }];
/** Coiffures de garçon : boudins ras, foulard, coupe courte. */ const GARCON = [0, 7, 8];
/** Un trio a toujours une carrure large (un garçon), une petite, et la mienne. `moi` garde sa coiffure. */
export function equipe(l: readonly Visage[], moi: number): { look: Visage; corps: number }[] {
  const q = distincts(l), m = moi < 0 ? 0 : moi, large = GARCON.includes(q[m]?.hair ?? -1) ? m : (m + 1) % Math.max(1, q.length), reste = [2, 3, 0];
  return q.map((v, i) => (i === large ? { look: GARCON.includes(v.hair) && i === m ? v : { ...v, hair: 8, hairColor: v.hairColor === 1 || v.hairColor === 2 ? 0 : v.hairColor }, corps: 1 } : { look: v, corps: i === m ? (v.skin % 2 ? 3 : 0) : reste.shift()! }));
}
const taille = (k: Carrure): Squelette => ({ hanche: CANDIDAT.hanche * k.jambes, epaule: [CANDIDAT.epaule[0] * k.epaule, CANDIDAT.epaule[1] * k.buste[1]], cou: CANDIDAT.cou * (1 + (k.buste[1] - 1) * 0.9), bras: CANDIDAT.bras * k.bras, avant: CANDIDAT.avant * k.bras, cuisse: CANDIDAT.cuisse * k.jambes, tibia: CANDIDAT.tibia * k.jambes, ecart: CANDIDAT.ecart * (0.5 + k.gras / 2), cheville: CANDIDAT.cheville });
/** Les mines : ce que le visage dit, d'après la posture. Un récit peut en imposer une. */
export type Mine = "calme" | "decide" | "joie" | "surprise" | "peine" | "clos" | "effort";
const MINE: Record<string, Mine> = { elan: "decide", vrille: "decide", vole: "decide", recoit: "decide", arme: "decide", jette: "effort", vacille: "surprise", rate: "peine", triste: "peine", souffle: "clos", joie: "joie", applaudit: "joie", poing: "joie", lance: "effort", pousse: "effort", court: "decide", furtif: "decide", leve: "joie", terre: "peine", peint: "decide", ecrit: "calme", tache: "surprise", assis: "calme", murmure: "calme", porte: "decide", tape: "effort", tend: "decide", rampe: "decide", fige: "clos", file: "decide", hisse: "joie", plane: "joie", batteur: "joie", chut: "decide", rit: "joie", palpe: "decide", ailes: "joie", offre: "joie", fier: "joie", salut: "calme", pisteur: "decide", depart: "decide", penche2: "decide", genou: "decide", doigt: "decide", noue: "decide" };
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
  // ── les fins, une par mode ──
  /** Les bras levés, à rattraper un camarade qu'on lance en l'air. */
  hisse: (o, { q }) => { const k = Math.sin(q * 4.2); o.vif = true; o.suit = 0; o.acc = 0.22 - Math.max(0, k) * 0.2; o.tete = [-0.55, 0, 0]; o.mg.set(-0.16, 0.78 + k * 0.1, 0.2); o.md.set(0.16, 0.78 + k * 0.1, 0.2); o.pieds = [V(-0.19, 0.11, 0.08), V(0.19, 0.11, -0.06)]; },
  /** En l'air, sur le dos, bras et jambes ouverts. */
  plane: (o, { q }) => { o.vif = true; o.suit = 0; o.tangue = -0.1; o.tete = [0.2, 0, 0]; o.mg.set(-0.52, 0.5 + Math.sin(q * 7) * 0.06, 0.1); o.md.set(0.52, 0.5 - Math.sin(q * 7) * 0.06, 0.1); o.pieds = [V(-0.3, 0.2 + Math.sin(q * 6) * 0.06, 0.1), V(0.3, 0.2 - Math.sin(q * 6) * 0.06, 0.1)]; },
  /** Main droite, main gauche, sur la peau du tambour. */
  batteur: (o, { q, phase }) => { const k = Math.sin(q * 9.4 + phase), a = Math.max(0, k), b = Math.max(0, -k); o.vif = true; o.suit = 0.2; o.tangue = 0.26; o.roulis = k * 0.07; o.acc = 0.12 + Math.abs(k) * 0.05; o.coudes = 0.8; o.tete = [-0.2 + Math.abs(k) * 0.1, 0, k * 0.1]; o.mg.set(-0.15, 0.1 + a * 0.5, 0.42); o.md.set(0.15, 0.1 + b * 0.5, 0.42); },
  /** Un doigt sur la bouche. */
  chut: (o, { r }) => { o.acc = 0.78; o.suit = 0.7; o.tangue = 0.28; o.coudes = 0.5; o.mg.set(-0.22, -0.02, 0.26); o.md.set(0.035, 0.545 + r * 0.004, 0.22); o.tete = [-0.16, 0, 0.06]; o.pieds = [V(-0.17, 0.11, 0.16), V(0.18, 0.13, -0.2)]; },
  /** Plié de rire, une main sur le ventre. */
  rit: (o, { q, phase }) => { const k = Math.sin(q * 11 + phase); o.suit = 0.2; o.tangue = 0.3 + k * 0.035; o.acc = 0.14; o.coudes = 0.8; o.mg.set(0.03, 0.12 + k * 0.008, 0.17); o.md.set(0.1, 0.56, 0.18); o.tete = [-0.22 + k * 0.04, 0, 0.1]; },
  /** Les bras ouverts, le torse offert au ciel. */
  ailes: (o, { q }) => { o.suit = 0.1; o.tangue = -0.14; o.acc = 0.05; o.coudes = 0.2; o.mg.set(-0.54, 0.5 + Math.sin(q * 3) * 0.03, 0.02); o.md.set(0.54, 0.5 - Math.sin(q * 3) * 0.03, 0.02); o.tete = [-0.3, 0, 0]; },
  /** Les deux mains en coupe, tendues vers le haut. */
  offre: (o, { q }) => { const k = Math.min(1, q / 0.9), e = k * k * (3 - 2 * k); o.suit = 0.3; o.tangue = 0.12 - e * 0.26; o.coudes = 0.6; o.mg.set(-0.08 - e * 0.1, 0.32 + e * 0.5, 0.3); o.md.set(0.08 + e * 0.1, 0.32 + e * 0.5, 0.3); o.tete = [0.1 - e * 0.55, 0, 0]; },
  /** Les poings sur les hanches, le menton haut. */
  fier: (o, { r }) => { o.suit = 0.2; o.tangue = -0.1; o.coudes = 1; o.mg.set(-0.19, 0.07 + r * 0.006, 0.06); o.md.set(0.19, 0.07 + r * 0.006, 0.06); o.tete = [-0.12, 0, 0]; o.pieds = [V(-0.2, 0.11, 0.06), V(0.2, 0.11, -0.02)]; },
  // ── les préparations, une par geste ──
  /** Accroupi au bord, le bout des doigts sur la pierre, l'œil sur la suivante. */
  pisteur: (o, { r }) => { o.acc = 1.3; o.suit = 0.6; o.tangue = 0.6 + r * 0.015; o.coudes = 0.6; o.mg.set(-0.1, -0.1, 0.44); o.md.set(0.3, 0.22, 0.14); o.tete = [-0.5, 0, 0]; o.pieds = [V(-0.18, 0.11, 0.2), V(0.19, 0.17, -0.24)]; },
  /** Au départ : deux mains au sol, le bassin qui monte. */
  depart: (o, { q }) => { const k = Math.min(1, q / 0.7); o.acc = 1.2 - k * 0.25; o.suit = 0.4; o.tangue = 1.05; o.coudes = 0.2; o.mg.set(-0.24, -0.24, 0.5); o.md.set(0.24, -0.22, 0.5); o.tete = [-0.85, 0, 0]; o.pieds = [V(-0.12, 0.15, 0.12), V(0.13, 0.2, -0.42)]; },
  /** Les deux paumes à plat sur un voile qu'on ne voit pas. */
  palpe: (o, { q }) => { o.suit = 0.6; o.tangue = 0.16; o.acc = 0.14; o.coudes = 0.8; o.mg.set(-0.2 + Math.sin(q * 2.2) * 0.06, 0.5 + Math.cos(q * 2.2) * 0.05, 0.44); o.md.set(0.2 + Math.sin(q * 2.2 + 2) * 0.06, 0.42 + Math.cos(q * 2.2 + 2) * 0.07, 0.44); o.pieds = [V(-0.14, 0.11, 0.18), V(0.15, 0.11, -0.16)]; },
  /** Penché par-dessus bord, une main à la corde. */
  penche2: (o, { r }) => { o.suit = 0.7; o.tangue = 0.42 + r * 0.02; o.acc = 0.1; o.coudes = 0.5; o.roulis = 0.1; o.mg.set(-0.34, 0.66, 0.1); o.md.set(0.16, 0.2, 0.46); o.tete = [-0.3, 0, 0]; o.pieds = [V(-0.14, 0.11, 0.1), V(0.16, 0.15, -0.3)]; },
  /** Un genou en terre, le poing au sol. */
  genou: (o, { r }) => { o.acc = 1.28; o.suit = 0.2; o.tangue = 0.5 + r * 0.015; o.coudes = 0.7; o.mg.set(-0.14, 0.18, 0.3); o.md.set(0.16, -0.22, 0.34); o.tete = [-0.3, 0, 0]; o.pieds = [V(-0.16, 0.11, 0.26), V(0.16, 0.15, -0.32)]; },
  /** Un disque qui tourne au bout du doigt. */
  doigt: (o, { q }) => { o.suit = 0.3; o.tangue = -0.06; o.acc = 0.14; o.coudes = 0.7; o.mg.set(-0.2, 0.06, 0.06); o.md.set(0.2 + Math.sin(q * 5) * 0.012, 0.8, 0.16); o.tete = [-0.34, -0.2, 0]; o.pieds = [V(-0.18, 0.11, 0.12), V(0.17, 0.11, -0.12)]; },
  /** Il serre sa ceinture, avant le duel. */
  noue: (o, { q }) => { const k = 0.5 + 0.5 * Math.sin(Math.min(q * 3.4, 4.7)); o.suit = 0.5; o.tangue = 0.06; o.coudes = 1; o.mg.set(-0.08 - k * 0.16, 0.07, 0.24 - k * 0.04); o.md.set(0.08 + k * 0.16, 0.07, 0.24 - k * 0.04); o.pieds = [V(-0.19, 0.11, 0.08), V(0.19, 0.11, -0.06)]; },
  salut: (o, { q }) => { const k = Math.sin(Math.min(1, q / 1.1) * 3.14); o.suit = 0.2; o.tangue = 0.05 + k * 0.5; o.coudes = 1; o.mg.set(-0.03, 0.4, 0.26); o.md.set(0.03, 0.4, 0.26); o.tete = [k * 0.2, 0, 0]; },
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

const QA = new Quaternion(), QB = new Quaternion(), F = new Vector3(), D = new Vector3(), HAUT = new Vector3(0, 1, 0);
/** Un candidat : son corps, son visage, et les deux pans de son écharpe aux couleurs de l'équipe. */
export class Candidat extends Personnage {
  readonly mat: MeshStandardMaterial; readonly traines: Traine[]; /** Sa peau, pour les pieds que la scène dessine. */ readonly peau: Color; /** Le vent de la scène. */ readonly vent = new Vector3(3.2, 1.2, 1.4); /** Hauteur du sol sous lui, pour l'écharpe. */ sol = 0;
  constructor(p: Pieces, l: Visage, echarpe: string, c: Commun, fin: boolean, brume: Brume | null, readonly i: number, postures?: Record<string, Posture>, corps = 0) {
    const E = new Color(echarpe), mat = matiere(c, { fin, couleurs: [new Color(CHEVEUX[l.hairColor % 6]), new Color(TUNIQUE[l.outfit % 5]), E, new Color(PEAU[l.skin % 4])] }), mk = l.mark % 5; brume?.pose(mat);
    super({ pieces: p, matiere: mat, tete: ["tete", `cheveux-${l.hair % 9}`, ...(mk ? [`marque-${mk}`] : [])], squelette: taille(CARRURES[corps]!), phase: i * 1.7, postures: { ...GESTES_CANDIDATS, ...postures } });
    const K = CARRURES[corps]!, e = (x: Mesh, g: number, y: number) => x.scale.set(g, y, g); this.g.scale.setScalar(K.taille); this.tete.scale.setScalar(K.tete); this.torse.scale.set(...K.buste); for (const x of this.br) e(x, K.gras, K.bras); for (const x of this.av) e(x, (1 + K.gras) / 2, K.bras); for (const x of this.cu) e(x, (1 + K.gras) / 2, K.jambes); for (const x of this.ti) e(x, (1 + K.gras) / 2, K.jambes);
    this.mines = new Map([["calme", new Mesh(p.geo[`yeux-${l.eyes % 4}`]!, mat)], ...MINES.map((k): [Mine, Mesh] => [k, new Mesh(p.geo[k]!, mat)])]); for (const x of this.mines.values()) { x.receiveShadow = true; x.visible = false; this.tete.add(x); } this.visage("calme");
    this.peau = new Color(PEAU[l.skin % 4]); this.mat = mat; this.traines = [new Traine(E, 11, 0.125, 0.115, i * 2.1), new Traine(E, 8, 0.115, 0.095, i * 2.1 + 1.3)]; for (const q of this.traines) brume?.pose(q.mat); this.posture = "pret";
  }
  private mines: Map<Mine, Mesh>; private dit: Mine = "calme"; private vu: Mine | null = null; private force: Mine | null = null; private cligne = 2;
  private visage(k: Mine) { if (k === this.vu) return; if (this.vu) this.mines.get(this.vu)!.visible = false; this.mines.get(k)!.visible = true; this.vu = k; }
  /** Impose une mine jusqu'à la prochaine posture ; `null` rend le visage à la posture. */
  mine(k: Mine | null) { this.force = k; }
  override passe(h: string) { if (h !== this.posture) this.force = null; super.passe(h); this.dit = MINE[h] ?? "calme"; }
  override ombre(v: boolean) { super.ombre(v); for (const q of this.traines) q.mesh.castShadow = v; for (const x of this.mines.values()) x.castShadow = false; }
  /** Cuisses puis tibias : même forme et mêmes couleurs pour tous, la scène dessine ceux des autres d'un seul coup. */ get membres() { return [this.cu[0]!, this.cu[1]!, this.ti[0]!, this.ti[1]!]; }
  /** Le pied `s` : à plat dans l'axe du genou quand il touche terre, dans l'axe du tibia quand il quitte le sol. Rend sa hauteur. */
  pied(s: 0 | 1, m: Matrix4) {
    const t = this.ti[s]!, e = this.g.scale.y; t.getWorldQuaternion(QA); W.set(0, -0.36, 0); t.localToWorld(W); F.set(0, 0, 1).applyQuaternion(QA); D.set(0, -1, 0).applyQuaternion(QA); const bas = this.g.position.y + 0.113 * e, h = Math.max(0, W.y - bas), air = Math.max(MathUtils.smoothstep(h, 0.05, 0.26), 1 - MathUtils.smoothstep(-D.y, 0.42, 0.72), MathUtils.smoothstep(this.g.position.y - this.sol, 0.12, 0.4));
    QB.setFromAxisAngle(HAUT, Math.atan2(F.x, F.z)).slerp(QA, air); if (air < 1) W.y = MathUtils.lerp(Math.max(W.y, bas), W.y, air); m.compose(W, QB, D.set(e, e, e)); return h * (1 - air) + air;
  }
  /** Les pans vivent dans le monde, pas dans le corps : la scène les ajoute à côté de lui. */
  dans(s: Object3D) { s.add(this.g, ...this.traines.map((q) => q.mesh)); return this; }
  private voulu = true; private efface = false;
  montre(v: boolean) { this.voulu = v; this.applique(); }
  /** Trop près de l'objectif, on ne verrait que sa manche : il s'efface le temps que la caméra passe. */
  degage(v: boolean) { if (v !== this.efface) { this.efface = v; this.applique(); } }
  private applique() { const v = this.voulu && !this.efface; this.g.visible = v; for (const q of this.traines) q.mesh.visible = v; }
  override avance(dt: number, t: number) {
    super.avance(dt, t); const k = this.force ?? this.dit; this.cligne -= dt; if (this.cligne < -0.12) this.cligne = 2.2 + ((Math.sin(t * 91 + this.i * 7) + 1) * 1.6); this.visage(this.cligne < 0 && (k === "calme" || k === "decide") ? "clos" : k); this.g.updateWorldMatrix(true, true); const dos = new Vector3(0, 0, -1).applyQuaternion(this.g.quaternion), c = this.bassin.getWorldPosition(new Vector3());
    this.traines.forEach((q, k) => { W.set(k ? -0.06 : 0.045, 0.43, -0.1); this.torse.localToWorld(W); q.avance(dt, t, W, c, this.sol, this.vent, dos); });
  }
  override detruit() { super.detruit(); this.mat.dispose(); for (const q of this.traines) { q.mesh.removeFromParent(); q.detruit(); } }
}
