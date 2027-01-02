import { Group, Matrix4, Mesh, Object3D, Quaternion, Vector3, type BufferGeometry, type Material } from "three";
import { fusionne, type Pieces } from "./lire";

/** Longueurs des membres, en mètres. Les pièces de l'atelier pendent le long de -Y depuis leur articulation. */
export type Squelette = { /** Hauteur du bassin, debout. */ hanche: number; /** Demi-largeur et hauteur des épaules, depuis le bassin. */ epaule: [number, number]; cou: number; bras: number; avant: number; cuisse: number; tibia: number; /** Demi-écart des hanches. */ ecart: number; cheville: number };
export const ELEVE: Squelette = { hanche: 0.8, epaule: [0.205, 0.395], cou: 0.665, bras: 0.25, avant: 0.285, cuisse: 0.36, tibia: 0.36, ecart: 0.085, cheville: 0.11 };
/** Ce qu'une posture règle. Les mains sont dans le repère du bassin : x à droite de l'image quand il nous fait face, y en haut, z devant lui. */
export type Tenue = { /** 0 debout, 1 accroupi. */ acc: number; saut: number; recul: number; /** Sans lissage : pour un saut, une danse. */ vif: boolean; /** Buste : penché, tourné, incliné. */ tangue: number; lacet: number; roulis: number; /** Part du regard que suit le buste. */ suit: number; tete: [number, number, number]; mg: Vector3; md: Vector3; /** Coudes : 0 le long du corps, 1 écartés. */ coudes: number; /** Axe de la poignée de chaque main. */ ag: Vector3; ad: Vector3; /** Pieds dans le repère du personnage ; absent : posés sous lui. */ pieds?: [Vector3, Vector3] };
/** Ce que sait une posture : `q` secondes depuis qu'elle dure, `t` le temps, `r` la respiration, `haut` et `lac` l'angle du regard. */
export type Instant = { q: number; t: number; r: number; haut: number; lac: number; phase: number };
export type Posture = (o: Tenue, i: Instant) => void;

const Y = new Vector3(0, 1, 0), a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), M = new Matrix4();
/** Pose un segment qui pend le long de -Y : de `p`, vers `v`, le motif Z tourné vers `z`. */
export function tend(o: Object3D, p: Vector3, v: Vector3, z: Vector3) { const y = a.copy(p).sub(v).normalize(), x = b.crossVectors(y, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); c.crossVectors(x, y); M.makeBasis(x, y, c); o.position.copy(p); o.quaternion.setFromRotationMatrix(M); }

/** Postures communes. Un univers ajoute les siennes : c'est ce qui donne à ses personnages leur façon de bouger. */
export const POSTURES: Record<string, Posture> = {
  debout: (o) => { o.coudes = 0.3; },
  /** Jambes et bras au rythme des pas : voir `marche`. */
  marche: (o) => { o.tangue = 0.1; o.coudes = 0.3; },
  court: (o) => { o.tangue = 0.3; o.acc = 0.12; },
  /** À pas de loup. */
  furtif: (o) => { o.tangue = 0.5; o.acc = 0.42; o.mg.set(-0.2, 0.28, 0.24); o.md.set(0.2, 0.3, 0.2); },
  joie: (o, { q, phase }) => { o.vif = true; o.suit = 0; o.saut = Math.abs(Math.sin(q * 5.2 + phase)) * 0.16; o.roulis = Math.sin(q * 5.2) * 0.06; o.tangue = 0.05; o.tete = [-0.18, 0, 0]; o.mg.set(-0.24, 0.86 + Math.sin(q * 10) * 0.03, 0.1); o.md.set(0.25, 0.85 + Math.cos(q * 10) * 0.03, 0.1); },
  applaudit: (o, { q }) => { const k = Math.abs(Math.sin(q * 9)) * 0.09; o.mg.set(-0.03 - k, 0.44, 0.3); o.md.set(0.03 + k, 0.44, 0.3); o.tete = [-0.08, 0, 0]; },
  triste: (o) => { o.tangue = 0.28; o.coudes = 0.3; o.tete = [0.45, 0, 0]; o.mg.set(-0.2, -0.11, 0.12); o.md.set(0.2, -0.11, 0.12); },
  rate: (o, { q }) => { o.tangue = 0.16 * Math.sin(Math.min(1, q * 3) * 3.14) + 0.05; o.tete = [0, Math.sin(q * 16) * 0.28 * Math.exp(-q * 2.2), 0]; o.mg.set(-0.16, 0.3, 0.36); o.md.set(0.17, 0.12 + Math.exp(-q * 3) * 0.2, 0.22); },
  terre: (o) => { o.acc = 1; o.recul = -0.35; o.tangue = 1.25; o.tete = [0.3, 0, 0]; o.mg.set(-0.19, 0, 0.14); o.md.set(0.19, 0, 0.14); },
  cache: (o) => { o.acc = 1; o.tangue = 0.55; o.mg.set(-0.14, 0.52, 0.2); o.md.set(0.13, 0.55, 0.19); },
  /** Assis sur un siège de 45 cm, mains sur la table. */
  assis: (o) => { o.acc = 0.92; o.mg.set(-0.17, 0.24, 0.36); o.md.set(0.17, 0.24, 0.36); o.pieds = [new Vector3(-0.12, 0.11, 0.36), new Vector3(0.12, 0.11, 0.36)]; },
  ecrit: (o, { q }) => { o.acc = 0.92; o.tangue = 0.2; o.tete = [0.3, 0, 0]; o.mg.set(-0.17, 0.24, 0.33); o.md.set(0.06 + Math.sin(q * 7) * 0.035, 0.25 + Math.abs(Math.sin(q * 14)) * 0.008, 0.38); o.pieds = [new Vector3(-0.12, 0.11, 0.36), new Vector3(0.12, 0.11, 0.36)]; },
  /** Main droite levée : il demande, il vote, il salue. */
  leve: (o, { q }) => { o.coudes = 0.4; o.mg.set(-0.24, -0.12, 0.06); o.md.set(0.24, 0.88 + Math.sin(q * 6) * 0.012, 0.08); o.tete = [-0.12, 0, 0]; },
  montre: (o, { haut }) => { o.suit = 0.9; o.coudes = 0.4; o.mg.set(-0.24, -0.12, 0.06); o.md.set(0.1, 0.42 + haut * 0.3, 0.5); },
  /** Les deux mains devant, à pousser. */
  pousse: (o, { q }) => { o.tangue = 0.42; o.acc = 0.28; o.mg.set(-0.17, 0.4, 0.46 + Math.sin(q * 9) * 0.02); o.md.set(0.17, 0.4, 0.46 + Math.sin(q * 9 + 1) * 0.02); o.pieds = [new Vector3(-0.13, 0.11, 0.12), new Vector3(0.13, 0.11, -0.34)]; },
  porte: (o) => { o.tangue = -0.06; o.mg.set(-0.17, 0.2, 0.34); o.md.set(0.17, 0.2, 0.34); },
  pense: (o, { q }) => { o.mg.set(0.08, 0.26, 0.24); o.md.set(0.05, 0.52 + Math.sin(q * 2) * 0.006, 0.19); o.tete = [0.12, 0, 0.1]; },
  lance: (o, { q }) => { const k = Math.min(1, q / 0.16); o.suit = 0.8; o.lacet = 0.5 - k * 0.9; o.mg.set(-0.16, 0.36, 0.34); o.md.set(0.24, 0.72 - k * 0.3, -0.24 + k * 0.72); },
  arme: (o) => { o.suit = 0.8; o.lacet = 0.5; o.tangue = -0.08; o.mg.set(-0.16, 0.4, 0.36); o.md.set(0.26, 0.74, -0.22); },
};

/**
 * Un personnage articulé, calculé à la main : aucun squelette à charger, aucune animation à télécharger.
 * On lui donne une posture, un point à regarder, un endroit où aller ; il s'y rend, plie les genoux, respire.
 * Il regarde vers +Z de son propre repère.
 */
export class Personnage {
  readonly g = new Group(); /** Ce qu'il regarde, en coordonnées du monde. */ readonly vise = new Vector3(0, 1.5, 0); posture = "debout"; /** Plié des genoux quand la posture ne dit rien. */ accroupi = 0; recul = 0;
  /** Mains, pour y attacher ce qu'il tient : Y le long de la poignée, Z devant. */ readonly mains: [Group, Group] = [new Group(), new Group()];
  readonly bassin = new Group(); readonly tete = new Group(); readonly torse: Mesh; readonly mg = new Vector3(-0.24, 0, 0.06); readonly md = new Vector3(0.24, 0, 0.06);
  protected t0 = 0; protected br: Mesh[] = []; protected av: Mesh[] = []; protected cu: Mesh[] = []; protected ti: Mesh[] = []; private geoTete: BufferGeometry; private sourire: Mesh | null; private tangue = 0; private lac = 0; private pas = 0; private allure = 0; private coude = 1; private cap: number | null = null; private but: { v: Vector3; vite: number; fin: () => void } | null = null;
  constructor(o: { pieces: Pieces; matiere: Material; /** Pièces fondues en une seule tête : visage, yeux, cheveux, marque. */ tete: string[]; /** Pièce montrée quand il est heureux. */ sourire?: string; /** Noms des segments, si l'atelier en a plusieurs jeux. */ corps?: { torse?: string; bras?: string; avant?: string; cuisse?: string; tibia?: string }; squelette?: Squelette; /** Décalage de respiration. */ phase?: number; postures?: Record<string, Posture>; /** Autres postures où il sourit. */ heureux?: readonly string[] }) {
    const G = o.pieces.geo, n = o.corps ?? {}, m = (k: string) => new Mesh(G[k]!, o.matiere); this.k = o.squelette ?? ELEVE; this.phase = o.phase ?? 0; this.postures = { ...POSTURES, ...o.postures }; this.heureux = new Set(["joie", "applaudit", ...(o.heureux ?? [])]); this.geoTete = fusionne(o.tete.map((x) => G[x]!)); this.sourire = o.sourire ? m(o.sourire) : null;
    this.tete.add(new Mesh(this.geoTete, o.matiere)); if (this.sourire) { this.sourire.visible = false; this.tete.add(this.sourire); } this.torse = m(n.torse ?? "torse"); this.bassin.add(this.torse, this.tete, ...this.mains); this.g.add(this.bassin);
    for (let s = 0; s < 2; s++) { const x = m(n.bras ?? "bras"), y = m(n.avant ?? "avant"), u = m(n.cuisse ?? "cuisse"), w = m(n.tibia ?? "tibia"); this.br.push(x); this.av.push(y); this.cu.push(u); this.ti.push(w); this.bassin.add(x, y); this.g.add(u, w); } this.g.rotation.y = Math.PI; this.g.rotation.order = "YXZ";
  }
  readonly k: Squelette; readonly phase: number; private postures: Record<string, Posture>; private heureux: Set<string>;
  /** Montre ou cache les jambes : inutiles derrière un pupitre. */
  set jambes(v: boolean) { for (const x of [...this.cu, ...this.ti]) x.visible = v; }
  /** Vu par ses yeux : on ne garde que les bras et ce qu'il tient. */
  oeil(v: boolean) { this.tete.visible = this.torse.visible = !v; }
  ombre(v: boolean) { this.g.traverse((o: Object3D) => { if ((o as Mesh).isMesh) { o.castShadow = v; o.receiveShadow = true; } }); }
  couches(...n: number[]) { this.g.traverse((o: Object3D) => { for (const x of n) o.layers.enable(x); }); }
  passe(h: string) { if (h !== this.posture) { this.posture = h; this.t0 = 0; } if (this.sourire) this.sourire.visible = this.heureux.has(h); }
  /** Tourne sur place vers un point du monde. */
  face(v: Vector3, net = false) { const x = v.x - this.g.position.x, z = v.z - this.g.position.z; if (Math.hypot(x, z) < 1e-3) return; this.cap = Math.atan2(x, z); if (net) this.g.rotation.y = this.cap; }
  /** Va à pied jusqu'à un point, en ligne droite, à `vite` mètres par seconde. */
  va(v: Vector3, vite = 1.3): Promise<void> { this.but?.fin(); if (this.g.position.distanceTo(v) < 0.02) { this.but = null; return Promise.resolve(); } return new Promise((fin) => { this.but = { v: v.clone(), vite, fin }; }); }
  /** Posé d'un coup quelque part. */
  place(v: Vector3, cap?: number) { this.but?.fin(); this.but = null; this.g.position.copy(v); if (cap !== undefined) { this.g.rotation.y = cap; this.cap = null; } }
  get enRoute() { return !!this.but; }
  avance(dt: number, t: number) {
    const k = this.k, lisse = 1 - Math.exp(-dt * 11); this.t0 += dt; this.recul *= Math.exp(-dt * 9); let vite = 0;
    if (this.but) { const w = d.copy(this.but.v).sub(this.g.position), L = w.length(), p = Math.min(L, this.but.vite * dt); vite = this.but.vite; if (Math.hypot(w.x, w.z) > 0.01) this.cap = Math.atan2(w.x, w.z); if (L > 1e-4) this.g.position.addScaledVector(w, p / L); this.pas += p; if (L - p < 0.005) { const f = this.but.fin; this.but = null; f(); } }
    if (this.cap !== null) { let e = this.cap - this.g.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); this.g.rotation.y += e * (1 - Math.exp(-dt * 9)); } this.allure += (vite - this.allure) * (1 - Math.exp(-dt * 10));
    d.copy(this.vise); this.g.worldToLocal(d); const r = Math.sin(t * 1.9 + this.phase), lac = Math.max(-1.25, Math.min(1.25, Math.atan2(d.x, d.z))), haut = Math.atan2(d.y - (k.hanche + k.epaule[1]), Math.hypot(d.x, d.z)), I: Instant = { q: this.t0, t, r, haut, lac, phase: this.phase };
    const o: Tenue = { acc: this.accroupi, saut: 0, recul: 0, vif: false, tangue: 0.04, lacet: 0, roulis: 0, suit: 0.35, tete: [-haut * 0.6, 0, 0], mg: a.set(-0.245, -0.125, 0.05).clone(), md: a.set(0.245, -0.125, 0.05).clone(), coudes: 1, ag: a.set(0, 0, 1).clone(), ad: a.set(0, 0, 1).clone() }; (this.postures[this.posture] ?? POSTURES.debout!)(o, I);
    // la marche : un cycle de deux pas, à la longueur de la jambe ; les bras balancent à l'inverse
    const vt = this.allure, M1 = Math.min(1, vt / 0.5), foulee = Math.min(0.95, 0.5 + vt * 0.17), cy = (this.pas / foulee) * Math.PI, marche = M1 > 0.02;
    if (marche && (this.posture === "marche" || this.posture === "court" || this.posture === "debout")) { const A = 0.16 + Math.min(0.2, vt * 0.05), court = vt > 2.4 ? 1 : 0; o.mg.lerp(a.set(-0.24, -0.1 + court * 0.34, 0.05 + Math.sin(cy) * A * -1), M1); o.md.lerp(a.set(0.24, -0.1 + court * 0.34, 0.05 + Math.sin(cy) * A), M1); o.tangue += court * 0.16 * M1; }
    const by = this.bassin.position; by.y += (k.hanche - o.acc * 0.34 + o.saut + r * 0.006 - (marche ? 0.03 * M1 * (0.5 + 0.5 * Math.cos(cy * 2)) : 0) - by.y) * (o.vif ? 1 : lisse); by.z += (o.recul - by.z) * lisse; this.tangue += (o.tangue - this.recul * 0.18 - this.tangue) * lisse; this.lac += (lac * o.suit + o.lacet - this.lac) * (o.suit > 0.7 ? 1 : lisse);
    this.bassin.rotation.set(this.tangue, this.lac + (marche ? Math.sin(cy) * 0.09 * M1 : 0), o.roulis); this.tete.position.set(0, k.cou, 0.012); this.tete.rotation.set(o.tete[0] - this.tangue * 0.6, (o.suit ? lac - this.lac : 0) * (o.suit > 0.7 ? 1 : 0.8) + o.tete[1], o.tete[2] + r * 0.02);
    const kk = 1 - Math.exp(-dt * 16); this.mg.lerp(o.mg, kk); this.md.lerp(o.md, kk); this.coude += (o.coudes - this.coude) * lisse; this.bras(0, this.mg, o.ag); this.bras(1, this.md, o.ad);
    // jambes : genoux vers l'avant, pieds au sol
    for (const s of [0, 1]) { const x = s ? k.ecart : -k.ecart, L0 = k.cuisse + k.tibia - 0.005; a.set(x, by.y - 0.02, by.z); if (o.pieds && !marche) b.copy(o.pieds[s]!); else { b.set(x * 1.45, k.cheville + o.saut * 0.9, o.acc * (s ? -0.16 : 0.14) + (o.recul < -0.2 ? 0.1 : 0)); if (marche) { const f = cy + (s ? Math.PI : 0), z = Math.sin(f) * foulee * 0.5, h = Math.max(0, Math.cos(f)) * (0.09 + vt * 0.03); b.z += (z - b.z) * M1; b.y += h * M1; b.x *= 1 - 0.35 * M1; } }
      const e = a.distanceTo(b), L = Math.min(L0, e), g = Math.sqrt(Math.max(0, k.cuisse * k.cuisse - (L / 2) ** 2)); if (e > L0) b.sub(a).multiplyScalar(L0 / e).add(a); const hip = a.clone(), pied = b.clone(), ax = pied.clone().sub(hip).normalize(), av = new Vector3((s ? 1 : -1) * 0.25, 0, 1); av.addScaledVector(ax, -av.dot(ax)).normalize(); const gen = hip.clone().lerp(pied, 0.5).addScaledVector(av, g); tend(this.cu[s]!, hip, gen, d.set(0, 0, 1).clone()); tend(this.ti[s]!, gen, pied, d.set(0, Math.abs(ax.y) < 0.6 ? 1 : 0, 1).clone()); }
  }
  private bras(s: 0 | 1, main: Vector3, axe: Vector3) {
    const k = this.k, ep = new Vector3(s ? k.epaule[0] : -k.epaule[0], k.epaule[1], 0), u = k.bras, f = k.avant, v = main.clone().sub(ep), L = Math.min(u + f - 0.004, Math.max(0.08, v.length())); v.normalize(); const q = (u * u - f * f + L * L) / (2 * L), h = Math.sqrt(Math.max(0, u * u - q * q)), c0 = this.coude, pole = new Vector3(s ? 0.75 * c0 : -0.35 * c0, -0.9 * c0 - 0.1, -0.25 - 0.9 * (1 - c0)); pole.addScaledVector(v, -pole.dot(v)).normalize(); const coude = ep.clone().addScaledVector(v, q).addScaledVector(pole, h), m = ep.clone().addScaledVector(v, L); tend(this.br[s]!, ep, coude, new Vector3(0, 0, 1)); tend(this.av[s]!, coude, m, axe);
    const G = this.mains[s]; G.position.copy(m); const y = a.copy(axe).normalize(), z = b.copy(v).addScaledVector(y, -v.dot(y)); if (z.lengthSq() < 1e-5) z.set(0, 0, 1).addScaledVector(y, -y.z); z.normalize(); c.crossVectors(y, z); M.makeBasis(c, y, z); G.quaternion.setFromRotationMatrix(M);
  }
  detruit() { this.geoTete.dispose(); this.but?.fin(); }
}
export { Y };
