import type { LivraisonView } from "@p2/pedagogy/client";
import { Color, Euler, MathUtils, Mesh, Quaternion, type BufferGeometry, type Vector3 } from "three";
import { doux, droit, entre, sort } from "../trois-d/anime";
import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Place } from "../trois-d/types";
import type { SceneModel, SoundName } from "../trois-epreuves/types";
import type { Candidat } from "./candidat";
import { Elan, Foule } from "./champ";
import { Halo } from "./traits";
import type { DitEpreuves } from "./types";
import { CRAIE, GRENADE, LIN, OR, SceneVal, SOLEIL, TERRE, TURQUOISE } from "./val";

const LIEU: PlanLieu = { nom: "convoi", sol: "void main(){gl_FragColor=vec4(.6,.45,.3,.9);}", cone: 0, poussiere: { boite: [[-4, 0, -8], [4, 4, 4]], c: 0xffdf9c }, ombre: [8, 44] }, CARTES: Carte[] = [[0xffc98a, 7, [-8, 4, 2], 6, 3], [0x8fc8dc, 1.4, [0, 9, 3], 24, 18], [0xffe2b0, 1.2, [5, 1.5, 4], 2, 2], [0x7c8a6a, 0.8, [0, -4, 0], 30, 30]];
/** Longueur d'un tronçon, comme à l'atelier ; combien on en montre, et où commence celui où l'on est. */
const L = 6, VUS = 6, AVANT = 3; type Terre = "sentier" | "pente" | "gue" | "pont" | "arrivee";
/** Hauteur du sol, `u` de 0 à 1 le long du tronçon. */
const HAUT: Record<Terre, (u: number) => number> = { sentier: () => 0, pente: (u) => 1.15 * Math.pow(Math.sin(MathUtils.clamp(u, 0, 1) * Math.PI), 1.3), gue: (u) => 0.02 * Math.sin(u * 3.14), pont: (u) => (u > 0.17 && u < 0.83 ? -0.34 * Math.sin(((u - 0.17) / 0.66) * Math.PI) + 0.03 : 0), arrivee: () => 0 };
const PAILLE = V(0.58, 0, 1.55), DEVANT = V(0.35, 0, -3.3);
const GESTES: Record<string, Posture> = {
  /** Accroupi, les deux mains sous le brancard. */
  souleve: (o, { r }) => { o.suit = 0.4; o.acc = 1.0; o.tangue = 0.42 + r * 0.02; o.coudes = 0.2; o.mg.set(-0.36, -0.28, 0.36); o.md.set(0.36, -0.28, 0.36); o.tete = [-0.45, 0, 0]; o.pieds = [V(-0.24, 0.11, 0.12), V(0.24, 0.11, -0.1)]; },
  porte: (o, { r }) => { o.suit = 0.5; o.tangue = -0.05 + r * 0.01; o.coudes = 0.1; o.mg.set(-0.36, -0.1, 0.22); o.md.set(0.36, -0.1, 0.22); },
  /** Il montre la voie, le bras loin devant. */
  montrer: (o, { q }) => { const k = Math.min(1, q / 0.3); o.suit = 0.4; o.tangue = 0.1; o.coudes = 0.3; o.mg.set(-0.2, 0.07, 0.06); o.md.set(0.2, 0.1 + 0.36 * k, 0.14 + 0.38 * k); o.pieds = [V(-0.17, 0.11, 0.24), V(0.18, 0.11, -0.2)]; },
  cale: (o, { q }) => { o.acc = 1.25; o.suit = 0.4; o.tangue = 0.66; o.coudes = 0.6; const k = Math.sin(q * 9) * 0.05; o.mg.set(-0.16, -0.2 + k, 0.42); o.md.set(0.16, -0.2 - k, 0.42); o.tete = [-0.25, 0, 0]; o.pieds = [V(-0.18, 0.11, 0.16), V(0.2, 0.17, -0.22)]; },
  /** L'oreille contre la jarre : elle chante. */
  ecoute: (o, { q }) => { o.suit = 0.1; o.acc = 0.5; o.tangue = 0.3; o.lacet = 0.25; o.coudes = 0.7; o.mg.set(-0.1, 0.2, 0.34); o.md.set(0.16, 0.54, 0.16); o.tete = [0.12, 0.4, Math.sin(q * 2.2) * 0.1]; },
};
type Role = "porter" | "ouvrir" | "caler";

/**
 * Mission de Livraison, en volume. Une arête de roche au-dessus de la brume, tronçon après tronçon, et une jarre de
 * porcelaine sur son brancard. On garde le doigt sur ce qu'on veut faire : la jarre pour porter, la voie pour l'ouvrir, la
 * paille pour caler. Chaque choc la fêle, et la fêlure reste.
 */
export class ConvoiScene extends SceneVal {
  protected override postures = GESTES; private dalles: Mesh[] = []; private sols: Partial<Record<Terre, BufferGeometry>> = {}; private tour: Mesh | null = null; private jarre: Mesh; private felures: Mesh[]; private brancard: Mesh; private pailles: Foule; private coins: Foule; private tessons: Foule; private halo = new Halo(OR, true, true); private elan = new Elan(12); private lueur = new Halo(OR, false); private balises: Halo[] = [];
  /** Avancée en tronçons, en continu. */ private ou2 = 0; /** Hauteur du brancard au-dessus du sol. */ private leve = 0.14; private tangue = 0; private roule = 0; private choc = 0; private marche = false; private brise: { p: Vector3; v: Vector3; r: number }[] = []; private coinVol: Vector3[] = []; private chante = 0;
  constructor(r: Rendu, private packs: { convoi: Pieces; porcelaine: Pieces; candidats: Pieces }, m: SceneModel, o: Options3D<SoundName, DitEpreuves>) {
    super(r, { lieu: packs.convoi, candidats: packs.candidats }, m, o, { plan: LIEU, cartes: CARTES, fond: 0x7c9a9c, env: 0.74, vent: [-2.2, 0.7, 1.4], mer: [-3.2, -1.7], brume: { base: -1.3, dens: 0.05, pente: 0.5, froid: [0.5, 0.7, 0.76], chaud: [1.0, 0.76, 0.46], fond: 0.01, pres: [10, 34] }, grade: { exposition: 0.98, contraste: 1.18, saturation: 1.24, ombres: [-0.012, 0.006, 0.014], halo: 0.24, vignette: 0.28 }, contre: { d0: V(-0.8, 0.45, -0.5), c0: [2.2, 1.35, 0.6], d1: V(0.8, 0.45, 0.3), c1: [0.28, 0.54, 0.64], lisere: [0.52, 0.4, 0.22] }, face: { c: 0xfff0da, f: 1.5 } });
    let mat: Mesh["material"] | null = null; for (const x of [...this.lieu.groupe.children]) { const q = x as Mesh; if (!q.isMesh || !q.name) continue; if (q.name === "tour") { this.tour = q; continue; } this.sols[q.name as Terre] = q.geometry; mat = q.material; q.visible = false; } for (let i = 0; i < VUS; i++) { const x = new Mesh(this.sols.sentier, mat!); x.receiveShadow = true; this.dalles.push(x); this.s.add(x); }
    const G = packs.porcelaine.geo, p = (k: string, mobile = true) => { const x = this.piece(G[k]!, this.mat, { mobile }); this.s.add(x); return x; }, f = (k: string, n: number) => { const x = new Foule(G[k]!, this.mat, n); this.s.add(x.mesh); return x; }; this.jarre = p("jarre"); this.brancard = p("brancard"); this.felures = [0, 1, 2].map((k) => { const x = this.piece(G[`felure-${k}`]!, this.mat); x.castShadow = false; this.jarre.add(x); x.visible = false; return x; }); this.pailles = f("paille", 10); this.coins = f("coin", 4); this.tessons = f("tesson-0", 16);
    for (let i = 0; i < 3; i++) { const h = new Halo(OR, true, true); h.mesh.visible = false; this.balises.push(h); this.s.add(h.mesh); } this.s.add(this.halo.mesh, this.elan.mesh, this.lueur.mesh); this.halo.mesh.visible = this.lueur.mesh.visible = false; this.ou2 = this.eq.at; this.pose(); this.coupe();
  }
  private get w() { return this.m.world as LivraisonView; }
  private get k() { return this.w.mine ?? 0; }
  private get eq() { return this.w.teams[this.k]!; }
  private get role(): Role | null { return (this.m.pick as { role?: Role } | null)?.role ?? null; }
  private terre(i: number): Terre { return i >= this.w.steps ? "arrivee" : (this.w.way[Math.max(0, i)]?.land ?? "sentier"); }
  /** La hauteur du chemin sous un point, là où l'on en est. */
  private sol_(z: number) { const a = this.ou2 + (AVANT - z) / L, i = Math.floor(a); return i > this.w.steps ? 0 : HAUT[this.terre(i)](a - i); }
  /** Les porteurs : moi derrière, un équipier devant, le troisième à côté. Seul, le maître porte devant. */
  private poste(i: number): Vector3 { const r = this.rang(i), seul = this.trio.length < 2; return i >= 90 || (!seul && r === 1) ? V(0, 0, -1.3) : r === 0 || i === this.m.me ? V(0, 0, 1.34) : V(1.15, 0, 0.35); }
  protected pose() {
    this.marche = false; if (this.fini) return; this.ou2 = this.eq.at; const l = this.trio; for (const s of l) { const c = this.candidat(s, this.echarpe(this.k)), v = this.poste(s.i); v.y = this.sol_(v.z); this.pos(s.i).copy(v); c.place(v, this.cap(c)); c.sol = v.y; c.passe("pret"); } if (l.length < 2 && !this.gens.has(90)) { const c = this.maitre(90); c.place(V(0, this.sol_(-1.3), -1.3), Math.PI); this.pos(90).set(0, this.sol_(-1.3), -1.3); } this.etat(this.eq.state); this.leve = 0.14; this.coinVol = [];
  }
  private cap(c: Candidat) { const z = this.poste(c.i); return z.x > 0.5 ? Math.PI + 0.35 : Math.PI; }
  /** Plus l'état baisse, plus les fêlures courent. */
  private etat(n: number) { const k = n >= 95 ? 0 : n >= 70 ? 1 : n >= 45 ? 2 : 3; this.felures.forEach((x, i) => { x.visible = i < k; }); }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown): number | null { const r = (pick as { role?: string } | null)?.role, i = ["porter", "ouvrir", "caler"].indexOf(r ?? ""); return i < 0 ? null : i; }
  private but(i: number) { return i === 0 ? V(0, this.sol_(0) + 0.85, 0) : i === 1 ? V(DEVANT.x, this.sol_(DEVANT.z) + 0.35, DEVANT.z) : V(PAILLE.x, this.sol_(PAILLE.z) + 0.3, PAILLE.z); }
  places(): Place[] { return [0, 1, 2].map((i) => this.placeDe(this.but(i), i ? 0.5 : 0.62)); }
  protected vueDe(): Camera {
    const G = this.large, q = Math.sin(this.t * 0.15), me = this.moi, h = this.sol_(0); if (this.ph === "fin" || this.fini) return this.vueFin(q); if ((this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) && me) return this.prep_(me, 1.35 + q * 0.14, 0.72, 1.5, 0.92, 0.78, 0.85);
    const k = this.viseur?.force ?? 0, a = this.accroche, c = V(-0.1, h + (G ? 0.75 : 0.65), -0.7), p = V(2.5 + q * 0.3, h + (G ? 2.3 : 3.0), G ? 4.4 : 5.0); if (a !== null && k) c.lerp(this.but(a), 0.16 * k); return { p, c, f: this.champ(G ? 2.9 : 1.75, 1.9, G ? 6.1 : 6.8, 28, 64) };
  }
  private vueFin(q: number): Camera { const G = this.large; return this.fini === "perdu" ? { p: V(1.3 + q * 0.3, 1.25, -2.4), c: V(0.1, G ? 1.25 : 0.75, 0.6), f: this.champ(1.5, G ? 1.5 : 1.15, 3.4) } : { p: V(0.25 + q * 0.5, 1.35, G ? 3.5 : 4.0), c: V(0.1, G ? 1.0 : 1.2, -0.9), f: this.champ(G ? 2.1 : 1.25, 1.55, G ? 4.3 : 4.8, 24, 64) }; }
  protected override enPrep(c: Candidat) { c.passe("souleve"); }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const ok = this.ph === "choix" && !this.joue_ && !this.fini, a = this.accroche, f = this.viseur?.force ?? 0, b = this.o.reduced ? 0.25 : 1, w = this.w, e = this.eq, base = Math.floor(this.ou2);
    this.dalles.forEach((x, k) => { const i = base - 1 + k; x.visible = i >= 0 && i <= w.steps; if (!x.visible) return; const g = this.sols[this.terre(i)]; if (g && x.geometry !== g) x.geometry = g; x.position.set(0, 0, AVANT - (i - this.ou2) * L); }); if (this.tour) { const k = this.ou2 / w.steps; this.tour.position.set(5.5 - k * 2, 0.6 + k * 0.6, -30 + k * 6); this.tour.updateMatrix(); }
    // le brancard suit le chemin ; il se soulève sous le doigt
    if (!this.joue_) this.leve += ((this.ph === "question" ? 0.4 : ok && a === 0 ? 0.14 + 0.5 * (this.viseur ? f : 0.25) : 0.14) - this.leve) * (1 - Math.exp(-dt * 8)); this.choc *= Math.exp(-dt * 4.5); const h0 = this.sol_(1.25), h1 = this.sol_(-1.25), h = Math.max(this.sol_(0), (h0 + h1) / 2), pas = this.marche ? Math.sin(t * 9) : 0; this.tangue += (Math.atan2(h1 - h0, 2.5) - this.tangue) * (1 - Math.exp(-dt * 8)); this.roule = Math.sin(t * 21) * 0.2 * this.choc + pas * 0.03 * b;
    if (this.fini !== "gagne") { this.brancard.position.set(0, h + this.leve + Math.abs(pas) * 0.03, 0); this.brancard.rotation.set(this.tangue, 0, this.roule); } const P = this.brancard.position; if (this.fini !== "gagne") { this.jarre.position.copy(P).add(A.set(0, 0.06, 0)); this.jarre.rotation.set(this.tangue * 0.6, 0.35, this.roule * 1.25); }
    // la paille au pied, celle qui la cale déjà, les cales de bois des tampons
    this.pailles.debut(); this.coins.debut(); this.tessons.debut(); if (!this.joue_ && !this.fini && this.ph !== "question") for (let i = 0; i < 4; i++) this.pailles.pose(A.copy(PAILLE).add(B.set(i === 3 ? 0.05 : (i - 1) * 0.02, this.sol_(PAILLE.z) + 0.07 + i * 0.13, i % 2 ? 0.02 : -0.02)), i, 0.92 - i * 0.05);
    if (!this.brise.length && this.fini !== "gagne") for (let i = 0; i < e.pads; i++) this.pailles.pose(A.copy(P).add(B.set(0, 0.16 + i * 0.13, 0)), i * 0.7, 1.04 + i * 0.12); for (const v of this.coinVol) this.pailles.pose(v, t * 3, 0.9);
    for (const q of this.brise) { q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); const s = this.sol_(q.p.z) + 0.05; if (q.p.y < s) { q.p.y = s; q.v.multiplyScalar(0.3).setY(Math.abs(q.v.y) * 0.25); } q.r += q.v.length() * dt * 3; Q.setFromEuler(E.set(q.r, q.r * 0.7, 1.3)); this.tessons.pose(q.p, 0, 1.6, Q); } this.pailles.fin(); this.coins.fin(); this.tessons.fin();
    // ce qu'on vise
    if (ok && a !== null) { const v = this.but(a), y = this.sol_(v.z) + 0.05; this.halo.regle(A.set(v.x, a === 0 ? y + 0.04 : y, v.z), (a ? 0.62 : 0.95) + 0.04 * Math.sin(t * 5) + 0.2 * f, 0.95, t); } else this.halo.mesh.visible = false;
    this.balises.forEach((q, i) => { const on = (ok && a === 1) || this.voie_ > i, z = -2.2 - i * 1.5; q.regle(A.set(Math.sin(i * 2) * 0.25, this.sol_(z) + 0.07, z), 0.34, on ? 0.7 + 0.25 * Math.sin(t * 5 - i) : 0, t); }); this.lueur.mesh.quaternion.copy(this.cam.quaternion); this.lueur.regle(A.copy(this.jarre.position).add(B.set(0, 1.0, 0.05)), 0.9 + 0.08 * Math.sin(t * 5), this.chante, t);
    for (const c of this.gens.values()) {
      if (!this.fini && (this.marche || !this.joue_)) { const v = this.ou.get(c.i); if (v) { c.sol = this.sol_(v.z); c.g.position.set(v.x, c.sol, v.z); } }
      if (!this.joue_ && !this.fini) { const r = c === this.moi ? this.role : ((this.m.picks.find((x) => x.seat === c.i)?.choice as { role?: Role } | undefined)?.role ?? null), i = this.choisi(r ? { role: r } : null); if (ok || this.ph === "attente") { if (c === this.moi && a === 0 && f > 0.05) c.passe("souleve"); else c.passe(r === "ouvrir" && c.g.position.x > 0.5 ? "montrer" : "pret"); } c.vise.lerp(i === null ? C.set(Math.sin(t * 0.4 + c.i) * 1.5, 1.1, -5) : this.but(i), 1 - Math.exp(-dt * 4)); } else if (this.fini === "gagne") c.vise.lerp(this.jarre.position, 1 - Math.exp(-dt * 5));
    } this.avanceGens(dt, t);
  }
  /** Balises allumées devant le convoi. */ private voie_ = 0;

  // ───── récit ─────
  protected async raconte(ev: Fait[], next: SceneModel) {
    this.joue_ = true; const n = next.world as LivraisonView, k = this.k, e = this.eq, me = this.m.me, moi = this.moi, l = ev.filter((x) => x.t === k), fait = (x: string) => l.find((y) => y.k === x); let etat = e.state; await this.retenue(ev, V(0, this.sol_(0) + 2.2, 1.4)); if (e.arrived || e.broken) { await this.an.attend(500); return; }
    // d'abord moi, puis les autres, dans l'ordre des règles
    const suite = [...l.filter((x) => x.s === me && x.k !== "avance" && x.k !== "porte"), ...l.filter((x) => x.s !== me && x.s !== undefined && x.k !== "avance" && x.k !== "porte")];
    for (const x of suite) { const c = this.gens.get(x.s!); if (!c) continue; const mien = x.s === me; if (x.k === "ouvre") await this.ouvre(c, mien); else if (x.k === "cale") { await this.caleJarre(c, mien, x.n ?? 0); etat = Math.min(100, etat + (x.n ?? 0)); this.etat(etat); } else if (x.k === "sauve" || x.k === "tampon") await this.glisse(c, mien, x.k); else if (x.k === "fele" || x.k === "heurte") { etat = Math.max(0, etat - (x.n ?? 0)); await this.heurte(c, mien, x.n ?? 0, etat); } }
    if (moi && this.m.pick && !suite.some((x) => x.s === me) && !l.some((x) => x.k === "porte" && x.s === me)) await this.moue(moi, true);
    if (fait("brisee")) { await this.brise_(); return; }
    const av = fait("avance"); if (av) await this.avance_(av.n ?? 1, l.some((x) => x.k === "porte" && x.s === me)); else if (fait("arret")) { this.dis("arret", V(0, this.sol_(0) + 2.0, 0)); this.o.sound("souffle"); this.conduit(); await this.va(this.vueChoix(), 600); }
    if (fait("livre")) { await this.livre(fait("livre")!.n ?? n.teams[k]!.state); return; }
    if (ev.some((x) => x.k === "soir")) { this.conduit(); this.o.sound("corne"); this.dis("soir", V(0, 2.3, 0)); void this.va({ p: V(1.3, 1.25 + this.sol_(0), -2.4), c: V(0.1, 0.75 + this.sol_(0), 0.6), f: this.champ(1.5, 1.15, 3.4) }, 900); await this.an.joue(1000, (q) => { this.lieu.teinte.setScalar(1 - q * 0.55); this.ciel!.u.nuit!.value = q * 0.8; }, doux); await this.defaite(); }
  }
  private vueChoix(): Camera { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; }
  /** Ouvrir la voie : il file devant, et des anneaux s'allument sur le chemin. */
  private async ouvre(c: Candidat, moi: boolean) { const z0 = c.g.position.clone(), v = V(c.i === this.m.me ? 0.95 : 0.9, 0, -2.5); v.y = this.sol_(v.z); this.conduit(); c.passe("court"); if (moi) void this.va({ p: V(2.3, v.y + 1.35, v.z + 2.2), c: V(v.x - 0.2, v.y + 1.0, v.z), f: this.champ(1.0, 1.1, 2.7) }, 620); c.sol = v.y - 2; await c.va(V(z0.x > 0.5 ? z0.x : 0.95, this.sol_(0.4), 0.4), moi ? 5 : 7); await c.va(v, moi ? 5 : 7); c.sol = v.y; c.face(V(0, 0, -9)); c.passe("montrer"); c.mine("decide"); this.o.sound("bois"); for (let i = 1; i <= 3; i++) { this.voie_ = i; this.o.sound("clochette"); await this.an.attend(moi ? 170 : 90, true); } if (moi) this.dis("voie", v.clone().add(V(0, 2.1, 0))); await this.an.attend(moi ? 420 : 120, true); void c.va(z0, 6).then(() => { c.g.rotation.y = this.cap(c); c.passe("pret"); }); await this.an.attend(moi ? 420 : 200); }
  /** Caler : une couronne de paille s'envole du tas et vient serrer la jarre. */
  private async caleJarre(c: Candidat, moi: boolean, n: number) { const z0 = c.g.position.clone(), v = V(-0.72, 0, 0.62); v.y = this.sol_(v.z); this.conduit(); if (moi) void this.va({ p: V(-1.9, v.y + 1.25, 2.3), c: V(-0.2, v.y + 0.75, 0.2), f: this.champ(0.85, 1.05, 2.7) }, 560); c.passe("court"); await c.va(v, 4.6); c.face(V(0, 0, 0)); c.passe("cale"); const de = PAILLE.clone().setY(this.sol_(PAILLE.z) + 0.5), but = this.jarre.position.clone().add(V(0, 0.2, 0)), f = lance(de, but.clone().add(V(0, 1.1, 0)), 0.7), p = V(); this.coinVol = [p]; this.o.sound("souffle"); await this.an.joue(moi ? 420 : 260, (q) => f(q, p), droit); await this.an.joue(190, (q) => p.copy(but).add(A.set(0, 1.1 * (1 - q), 0)), entre); this.coinVol = []; this.eq.pads = Math.min(2, this.eq.pads + 1); this.o.sound("sceau"); this.eclats(but.clone().add(V(0, 0.3, 0.2)), 8, 1.8, SOLEIL); this.lumiere(but.clone().add(V(0, 0.4, 0.4)), 4, OR); this.dis("cale", but.clone().add(V(0, 1.3, 0)), n); await this.an.attend(moi ? 620 : 260, true); c.passe("court"); void c.va(z0, 5).then(() => { c.g.rotation.y = this.cap(c); c.passe("pret"); }); await this.an.attend(260); }
  /** Il glisse, mais la voie était ouverte, ou la paille amortit : rien ne casse. */
  private async glisse(c: Candidat, moi: boolean, k: string) { this.conduit(); const J = this.jarre.position; void this.va(moi ? this.deFace(c, 0.6 * this.flanc(c, c.g.position), 2.5, 0.8, 0.95) : { p: V(-1.9, J.y + 1.3, 3.0), c: V(0, J.y + 0.6, 0), f: this.champ(1.15, 1.1, 3.3) }, 420); c.passe("vacille"); c.mine("surprise"); this.choc = 0.5; this.o.sound("rate"); this.fumee(c.g.position, 4, TERRE, 0.7); if (moi) this.dis("rate", c.g.position.clone().add(V(0, 2.0, 0))); await this.an.attend(moi ? 620 : 260, true); this.o.sound("parade"); if (k === "tampon") { this.eq.pads = Math.max(0, this.eq.pads - 1); this.eclats(this.jarre.position.clone().add(V(0, 0.3, 0)), 14, 2.4, SOLEIL); } else this.voie_ = Math.max(0, this.voie_ - 1); this.dis(k === "tampon" ? "tampon" : "sauve", this.jarre.position.clone().add(V(0, 1.5, 0))); await this.an.attend(moi ? 620 : 380, true); c.passe("pret"); c.mine(null); }
  /** Le choc : la jarre tangue, et une fêlure de plus court sur la porcelaine. */
  private async heurte(c: Candidat, moi: boolean, n: number, etat: number) { this.conduit(); c.passe("vacille"); this.o.sound("rate"); if (moi) { void this.va(this.deFace(c, 0.6 * this.flanc(c, c.g.position), 2.5, 0.8, 0.95), 360); this.dis("rate", c.g.position.clone().add(V(0, 2.0, 0))); await this.an.attend(560, true); } const J = this.jarre.position; void this.va({ p: V(J.x - 1.15, J.y + 0.95, J.z + 1.9), c: V(J.x, J.y + 0.55, J.z), f: this.champ(0.62, 0.8, 2.2) }, 300, doux); await this.an.attend(220, true); this.choc = 1; this.o.sound("fele"); this.secoue(0.3); this.eclats(J.clone().add(V(0, 0.7, 0.3)), 10, 2.2, CRAIE); this.etat(etat); this.dis("fele", J.clone().add(V(0, 1.35, 0)), n); await this.an.attend(moi ? 820 : 620, true); c.passe("rate"); void this.an.attend(300).then(() => { if (!this.fini) c.passe("pret"); }); }
  /** On soulève, et le chemin défile sous les pas. */
  private async avance_(n: number, mien: boolean) {
    const de = this.ou2, a = Math.min(this.w.steps, de + n); this.conduit(); for (const c of this.gens.values()) { const v = this.poste(c.i); this.pos(c.i).copy(v); v.y = this.sol_(v.z); c.passe("court"); void c.va(v, 7); } await this.an.attend(260); const por = [...this.gens.values()].filter((c) => this.poste(c.i).x < 0.5); for (const c of por) { c.place(c.g.position, Math.PI); c.passe("souleve"); } this.o.sound("bois"); const h = this.sol_(0);
    void this.va({ p: V(-2.5, h + 0.95, 1.9), c: V(0, h + 0.75, 0), f: this.champ(this.large ? 2.1 : 1.45, 1.1, 3.2) }, 520); await this.an.joue(320, (q) => { this.leve = 0.14 + 0.62 * q; }, sort); if (mien) this.dis("porte", V(0, h + 2.2, 0)); this.marche = true; for (const c of this.gens.values()) c.passe(por.includes(c) ? "porte" : "pret"); let dernier = 0, pasN = 0;
    const centre = (q: number): Camera => { const y = this.sol_(0), s = -2.6 + q * 1.2; return { p: V(s, y + 1.0 + q * 0.7, 2.4 + q * 1.7), c: V(0, y + 0.8, -0.3 - q * 0.6), f: this.champ(this.large ? 2.3 : 1.5, 1.2, 3.6 + q * 1.4) }; };
    await this.an.joue(900 + n * 620, (q) => { const p = de + (a - de) * q; for (const c of this.gens.values()) { c.g.position.y = this.sol_(c.g.position.z); } if (this.libre) { const v = centre(q); this.cur.p.lerp(v.p, 0.14); this.cur.c.lerp(v.c, 0.2); this.cur.f += (v.f - this.cur.f) * 0.14; } const d = (p - dernier) * L; pasN += d; dernier = p; this.ou2 = p; if (pasN > 0.85) { pasN = 0; this.o.sound("pas"); for (const c of this.gens.values()) this.fumee(c.g.position, 1, TERRE, 0.5); } }, doux);
    this.marche = false; this.voie_ = 0; for (const c of por) c.passe("souleve"); await this.an.joue(260, (q) => { this.leve = 0.76 - 0.62 * q; }, entre); this.o.sound("coup"); this.fumee(V(0, this.sol_(0) + 0.05, 0), 5, TERRE, 0.7); this.dis("convoi", V(0, this.sol_(0) + 2.0, 0), n); for (const c of this.gens.values()) c.passe("pret"); await this.va(this.vueChoix(), 420);
  }
  /** La fin : on pose la jarre sur son socle, devant la case. Elle se met à chanter, et chacun colle l'oreille. */
  private async livre(etat: number) {
    this.fini = "gagne"; this.conduit(); const l = [...this.gens.values()].filter((c) => c.i < 90), J = this.jarre.position, de = J.clone(), but = V(0, 0.68, -1.3); this.ou2 = this.w.steps; for (const c of l) c.passe("souleve"); if (this.libre) { this.cur.p.set(-1.3, 1.15, 0.75); this.cur.c.set(0, 0.8, -1.1); this.cur.f = this.champ(0.95, 1.1, 2.2); this.coupe(); } const maitre = this.gens.get(90); maitre?.montre(false); this.brancard.visible = false; const f = lance(de, but, 0.55); await this.an.joue(620, (q) => { f(q, J); this.jarre.rotation.set(0, 0.35 + q * 0.5, 0); }, doux); this.o.sound("gong"); this.onde(but, OR, 6, 0.8); this.fumee(but, 5, TERRE, 0.6);
    const pl = [V(-0.8, 0, -0.75), V(0.68, 0, -1.0), V(1.3, 0, -0.45)]; l.forEach((c) => { const r = this.rang(c.i), v = pl[r === 0 ? 0 : r < 0 ? 1 : 2]!; c.place(v, 0); c.sol = 0; if (r < 0) c.face(but, true); else c.g.rotation.y = -0.3; c.passe(r === 0 ? "souleve" : r < 0 ? "ecoute" : "pret"); c.mine(r < 0 ? "clos" : "surprise"); }); const moi = this.moi; if (moi) { moi.place(pl[0]!, 0.35); moi.g.rotation.y = 0.35; }
    await this.final_(this.vueFin(0), V(0, 0, -0.6), (c) => (c === moi ? "offre" : this.rang(c.i) < 0 ? "ecoute" : "rit"), (q) => { this.chante = Math.min(1, q * 2.4) * (0.75 + 0.25 * Math.sin(this.t * 6)); this.jarre.rotation.z = Math.sin(this.t * 7) * 0.02; if (this.rnd() < 0.5) { const a = this.rnd(0, 6.28); this.jette({ p: J.clone().add(V(Math.cos(a) * 0.1, 1.15, Math.sin(a) * 0.1)), v: V(Math.cos(a) * 0.5, this.rnd(0.9, 1.9), Math.sin(a) * 0.5), vie: this.rnd(0.9, 1.6), taille: this.rnd(0.03, 0.07), c: [OR, TURQUOISE, GRENADE, LIN][Math.floor(this.rnd(0, 3.99))]!, sorte: 0, poids: -0.05, frein: 0.6 }); } }, 3200, 2); this.dis("livree", but.clone().add(V(0, 1.9, 0)), Math.round(etat)); if (moi) moi.passe("fier");
  }
  /** Brisée : les tessons roulent, et l'équipe s'assoit au bord du chemin. */
  private async brise_() { this.conduit(); const J = this.jarre.position.clone(); this.o.sound("fele"); this.choc = 1; await this.an.attend(260, true); this.jarre.visible = false; this.o.sound("gong"); this.secoue(0.5); this.voile(1, 0.95, 0.85, 0.5); this.lumiere(J.clone().add(V(0, 0.5, 0.3)), 7, CRAIE); for (let i = 0; i < 16; i++) { const a = i * 0.39; this.brise.push({ p: J.clone().add(V(Math.cos(a) * 0.2, 0.2 + (i % 4) * 0.2, Math.sin(a) * 0.2)), v: V(Math.cos(a) * this.rnd(0.8, 2), this.rnd(0.8, 2.6), Math.sin(a) * this.rnd(0.8, 2)), r: a }); } this.dis("brisee", J.clone().add(V(0, 1.4, 0))); await this.an.attend(700, true); const h = this.sol_(0); void this.va({ p: V(1.3, h + 1.25, -2.4), c: V(0.1, h + 0.75, 0.6), f: this.champ(1.5, 1.15, 3.4) }, 900); await this.defaite(); }
  protected override async arrive() { const v = this.vueChoix(), h = this.sol_(0); this.o.sound("voile"); for (const c of this.gens.values()) c.mine("decide"); await this.plan({ p: V(-4.6, h + 1.2, -6.5), c: V(0, h + 0.8, 0), f: this.champ(2.2, 1.8, 7) }, { p: V(-3.2, h + 1.5, 1.2), c: V(0, h + 0.8, 0) }, 1900, entre); await this.va(v, 1200); }
  protected override libere() { this.halo.detruit(); this.elan.detruit(); this.lueur.detruit(); this.balises.forEach((h) => h.detruit()); for (const f of [this.pailles, this.coins, this.tessons]) f.mesh.dispose(); }
}
const A = V(), B = V(), C = V(), Q = new Quaternion(), E = new Euler();
