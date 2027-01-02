import { royaume } from "@p2/pedagogy/client";
import { Color, InstancedMesh, MathUtils, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, droit, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import type { Courtisan } from "./courtisan";
import { FEUILLAGE, JARDIN, LOIN, PELOUSES, REFLETS_JARDIN } from "./jardin";
import type { DitRoyaume } from "./types";

/** Cotes de la table, les mêmes que l'atelier (`atelier/royaume/jardin.ts`). */
const PAS = 0.345, RANG = 0.25, RIGOLE = 0.615, HAUT = 0.74, G = 0.05, MAX = 96;
/** Récipients : douze cases vues de ma place (0 à 5 les miennes, de gauche à droite ; 6 à 11 en face), deux rigoles, deux mains. */
const MA_RIGOLE = 12, SA_RIGOLE = 13, MA_MAIN = 14, SA_MAIN = 15;
const caseA = (r: number, h = 0) => (r < 6 ? V((r - 2.5) * PAS, HAUT + h, RANG) : V((8.5 - r) * PAS, HAUT + h, -RANG));
const MOI = V(0, 0, 1.1), LUI = V(0, 0, -1.1);
type Vue = royaume.HasardView;
type Graine = { p: Vector3; q: Quaternion; c: number; /** Arc en cours. */ vol: { a: Vector3; t: number; d: number; h: number; son?: RegleSound } | null; /** Rebond qui s'éteint. */ b: number; bt: number; ton: number };
/** Une main au bout d'une manche : celle de l'élève, celle d'en face. */
type Bras = { main: Mesh; manche: Mesh; /** Creux de la paume. */ p: Vector3; but: Vector3; la: boolean; k: number; cap: number };
const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), D = new Vector3(), E = new Vector3(), HAUTV = new Vector3(0, 1, 0);

/**
 * Le Jeu sans hasard, en volume. On garde le doigt sur une case de son côté : ses graines montent dans la main. La
 * question réussie, elles tombent une par une dans les cases suivantes ; ratée, elles retournent dans leur case.
 */
export class HasardScene extends CourScene {
  private g: Graine[] = []; private L: Graine[][] = Array.from({ length: 16 }, () => []); private grains: InstancedMesh[] = []; private loin: InstancedMesh | null = null; private ronds: InstancedMesh; private prises: InstancedMesh; private bras: [Bras, Bras]; private trait: Mesh; private cote = 0; private main: number | null = null; private recit = false; private vif = new Set<number>(); private chemin: number[] = []; private gagne = false; private perdu = false; private regard: Vector3 | null = null; private moiDevant = false; private libreMoi = false;
  constructor(r: Rendu, packs: { salle: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_JARDIN, 0xd9dcb0, 0.55); this.s.background = new Color(0xf5a868); this.installe(packs.salle, JARDIN, FEUILLAGE); this.assemble(packs.fete, PELOUSES); const X = packs.jeu.geo, fin = r.r.niveau !== "legere";
    this.s.add(this.piece(X.table!, this.mat, { mobile: false, reflet: false })); const inst = (g: BufferGeometry, n: number, ombre: boolean) => { const x = new InstancedMesh(g, this.mat, n); x.frustumCulled = false; x.castShadow = ombre; x.receiveShadow = true; x.count = 0; this.s.add(x); return x; };
    this.grains = [0, 1].map((k) => inst(X[`graine-${k}`]!, MAX, fin)); this.ronds = inst(X.anneau!, 12, false); this.prises = inst(X.prise!, 12, false); if (fin) this.loin = inst(X["graine-1"]!, LOIN.length * 40, false);
    const bras = (): Bras => { const x = { main: this.piece(X.main!, this.mat, { reflet: false }), manche: this.piece(X.manche!, this.mat, { reflet: false }), p: V(), but: V(), la: false, k: 0, cap: 0 }; x.main.visible = x.manche.visible = false; this.s.add(x.main, x.manche); return x; }; this.bras = [bras(), bras()]; this.trait = this.piece(X.trait!, this.mat, { reflet: false }); this.s.add(this.trait);
    this.pose(); this.cote = this.sonTour; this.trait.position.copy(this.ouTrait(this.cote)); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private rel(t: number) { return (t - this.w.mine * 6 + 12) % 12; }
  private get lui() { return this.w.lui; }
  /** 0 : à moi de semer ; 1 : à l'autre. */
  private get sonTour() { return this.w.aMoi ? 0 : 1; }
  private ouTrait(c: number) { return V(-1.1, HAUT + 0.012, c ? -RANG : RANG); }

  // ───── les graines ─────
  /** Combien chaque récipient en contient, d'après la partie. */
  private comptes(w: Vue) { const n = Array.from({ length: 16 }, () => 0); w.plat.forEach((x, t) => { n[this.rel(t)] = x; }); n[MA_RIGOLE] = w.pris[w.mine]; n[SA_RIGOLE] = w.pris[1 - w.mine]!; return n; }
  /** Fait correspondre les graines à la partie : ce qui est en trop va où il en manque. Rend ce qui a bougé. */
  private trie(n: number[], net: boolean): Graine[] {
    const trop: Graine[] = [], bouge: Graine[] = []; this.L.forEach((l, c) => { while (l.length > n[c]!) trop.push(l.pop()!); }); n.forEach((k, c) => { while (this.L[c]!.length < k) { let x = trop.pop(); if (!x) { const i = this.g.length; x = { p: V(), q: new Quaternion().setFromAxisAngle(V(Math.sin(i), 1.4, Math.cos(i * 3)).normalize(), i * 2.4), c, vol: null, b: 0, bt: 0, ton: (i * 7) % 5 < 3 ? 0 : 1 }; this.g.push(x); this.range1(x, c); x.p.copy(this.place(x, V())); } else { this.range1(x, c); bouge.push(x); } } }); for (const x of trop) this.g.splice(this.g.indexOf(x), 1); if (net) for (const x of this.g) { x.vol = null; x.p.copy(this.place(x, V())); } return bouge;
  }
  private range1(x: Graine, c: number) { const l = this.L[x.c]!, i = l.indexOf(x); if (i >= 0) l.splice(i, 1); x.c = c; this.L[c]!.push(x); }
  /** La place d'une graine dans son récipient : par deux, comme les points d'un dé, puis une seconde couche. */
  private place(x: Graine, v: Vector3): Vector3 {
    const k = Math.max(0, this.L[x.c]!.indexOf(x)), n = this.L[x.c]!.length, c = x.c; if (c < 12) { const q = caseA(c), e = k < 6 ? 0 : k < 10 ? 1 : k < 12 ? 2 : 3; if (!e) { const rangs = Math.ceil(Math.min(6, n) / 2), i = Math.floor(k / 2), seul = n % 2 === 1 && k === n - 1 && n < 6; v.set(q.x + (seul ? 0 : k % 2 ? 0.054 : -0.054), HAUT - 0.03 - (i === 1 && rangs === 3 ? 0.012 : 0), q.z + (i - (rangs - 1) / 2) * 0.112); } else if (e === 1) v.set(q.x + (k % 2 ? 0.05 : -0.05), HAUT + 0.042, q.z + (k < 8 ? -0.056 : 0.056)); else if (e === 2) v.set(q.x, HAUT + 0.112, q.z + (k - 10.5) * 0.1); else v.set(q.x + Math.sin(k * 2.4) * 0.05, HAUT + 0.16 + (k - 12) * 0.02, q.z + Math.cos(k * 2.4) * 0.05); return v; }
    // une rigole se remplit depuis la gauche de son joueur, par paquets de cinq
    if (c < 14) { const s = c === MA_RIGOLE ? 1 : -1, i = k % 18, e = Math.floor(k / 18); return v.set(s * (-0.94 + i * 0.101 + Math.floor(i / 5) * 0.045 + e * 0.05), HAUT - 0.005 + e * 0.072, s * RIGOLE); }
    const b = this.bras[c - 14]!, [a, d, h] = k < 5 ? [k === 0 ? 0 : (k * Math.PI) / 2 + 0.5, k === 0 ? 0 : 0.072, 0.03 + (k ? 0.006 : 0)] : k < 9 ? [((k - 5) * Math.PI) / 2 + 1.3, 0.05, 0.1] : [(k - 9) * 2.1, k === 9 ? 0 : 0.045, 0.165 + Math.floor((k - 9) / 3) * 0.06]; return v.set(b.p.x + Math.sin(a + b.cap) * d, b.p.y + h, b.p.z + Math.cos(a + b.cap) * d);
  }
  /** Une graine saute dans un récipient. */
  private saute(x: Graine, c: number, ms: number, h: number, son?: RegleSound) { this.range1(x, c); x.vol = { a: x.p.clone(), t: 0, d: this.o.reduced ? 0.001 : ms / 1000, h, son }; }
  private bougeGraines(dt: number) {
    const n = [0, 0], e = 1 - Math.exp(-dt * 15); for (const x of this.g) {
      const v = this.place(x, P), avant = D.copy(x.p); if (x.vol) { const f = x.vol; f.t += dt; const k = Math.min(1, f.t / f.d), u = k * k * (2 - k); x.p.lerpVectors(f.a, v, doux(k) * 0.5 + u * 0.5); x.p.y += f.h * 4 * k * (1 - k); if (k >= 1) { x.vol = null; x.b = 1; x.bt = 0; if (f.son) this.o.sound(f.son); if (x.c < 14) for (const y of this.L[x.c]!) if (y !== x && y.b < 0.4) { y.b = 0.4; y.bt = 0; } } } else x.p.lerp(v, x.c > 13 ? 1 - Math.exp(-dt * 30) : e);
      if (x.b > 0.02) { x.b *= Math.exp(-dt * 6); x.bt += dt; } D.subVectors(x.p, avant); const d = Math.hypot(D.x, D.z); if (d > 1e-4) x.q.premultiply(Q.setFromAxisAngle(E.set(D.z / d, 0, -D.x / d), Math.min(0.5, d / G))); E.copy(x.p); if (x.b > 0.02) E.y += Math.abs(Math.sin(x.bt * 15)) * 0.05 * x.b; const i = n[x.ton]!; if (i < MAX) { this.grains[x.ton]!.setMatrixAt(i, M.compose(E, x.q, D.setScalar(1))); n[x.ton] = i + 1; }
    } this.grains.forEach((m, k) => { m.count = n[k]!; m.instanceMatrix.needsUpdate = true; });
  }
  /** Les tables du fond : leurs graines, et les tas qui suivent les vraies parties des autres. */
  private auLoin(w: Vue) { const m = this.loin; if (!m) return; const l = w.tables.filter((t) => t.a !== this.m.me && t.b !== this.m.me); let n = 0; LOIN.forEach(([x, z, r], k) => { const p = l[k]?.pris ?? [3 + ((k * 2) % 4), 2 + k], co = Math.cos(r), si = Math.sin(r), met = (u: number, v: number, h = 0) => { if (n < m.instanceMatrix.count) m.setMatrixAt(n++, M.compose(P.set(x + u * co + v * si, 0.715 + h, z - u * si + v * co), Q.setFromAxisAngle(HAUTV, n), E.setScalar(1.1))); }; for (let t = 0; t < 12; t++) { const c = caseA(t); if ((t * 7 + k * 3) % 5) met(c.x * 0.6, c.z * 0.62); } p.forEach((q, s) => { for (let i = 0; i < Math.min(14, q); i++) met((s ? 0.66 : -0.66) + ((i % 2) - 0.5) * 0.07, ((Math.floor(i / 2) % 4) - 1.5) * 0.08, Math.floor(i / 8) * 0.06); }); }); m.count = n; m.instanceMatrix.needsUpdate = true; }

  protected pose() {
    const w = this.w, me = this.m.me, n = this.comptes(w); this.main = null; this.chemin = []; this.vif.clear(); this.trie(n, !this.g.length || this.o.reduced); this.auLoin(w); for (const b of this.bras) b.la = false;
    if (me !== null) { const a = this.enfant(me); if (!this.gagne) { a.place(MOI, Math.PI); a.passe("table"); a.humeur = "calme"; } } if (w.lui !== null) { const a = this.enfant(w.lui); if (!this.gagne) { a.place(LUI, 0); a.passe("table"); a.humeur = "calme"; } } for (const [i, a] of this.gens) if (i !== me && i !== w.lui) a.g.visible = false;
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const t = (pick as { trou?: number } | null)?.trou; return typeof t === "number" ? t : null; }
  /** Dans l'ordre de la page : mes six cases, les six d'en face, puis ma rigole et la sienne. */
  places(): Place[] { const w = this.w, l = Array.from({ length: 12 }, (_, r) => this.placeDe(caseA(r, 0.01), 0.17, true, !(r < 6 && this.m.can && w.jouables.includes(r)))); l.push(this.placeDe(V(this.large ? -0.8 : -0.72, HAUT, RIGOLE + 0.1), 0.1, true, true), this.placeDe(V(0, 1.58, LUI.z), 0.1, w.lui !== null, true)); return l; }
  protected override change(p: Phase, avant: Phase) { if (p === "question" || avant === "question") this.coupe(); }

  // ───── caméra ─────
  private haut(): Camera { const k = this.viseur ? this.viseur.force : 0, x = this.accroche === null ? 0 : (this.accroche - 2.5) * PAS; return this.large ? { p: V(-0.42 + x * 0.1, 2.72 - k * 0.1, 3.15 - k * 0.15), c: V(-0.42 + x * 0.06, 1.1, -0.55), f: this.champ(1.8, 1.55, 4.05, 24, 58) } : { p: V(x * 0.08, 3.05 - k * 0.12, 3.2 - k * 0.15), c: V(x * 0.05, 1.22, -0.4), f: this.champ(1.18, 1.6, 3.75, 30, 68) }; }
  /** Depuis le bout de la table : les deux joueurs de trois quarts. */
  private bout(): Camera { return this.large ? { p: V(3.55, 1.95, -0.3), c: V(0, 0.84, 0.02), f: this.champ(2.15, 0.95, 3.7, 30, 60) } : { p: V(3.7, 2.3, -0.85), c: V(0, 0.86, 0.02), f: this.champ(1.42, 0.8, 4.0, 30, 68) }; }
  /** Par-dessus la table, face à moi. */
  private face(x = 0): Camera { return this.large ? { p: V(x + 0.7, 1.62, -1.0), c: V(x - 0.1, 1.0, 0.8), f: 46 } : { p: V(x + 0.3, 1.85, -1.1), c: V(x - 0.02, 0.98, 0.72), f: 57 }; }
  protected vueDe(): Camera {
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return this.bout(); if (this.ph !== "fin") return this.haut();
    const q = Math.sin(this.t * 0.24) * 0.35; return this.large ? { p: V(0.3 + q, 1.75, 1.75), c: V(-0.1, 1.12, -1.5), f: this.champ(1.75, 1.25, 3.4) } : { p: V(0.2 + q, 1.8, 1.6), c: V(0, 1.1, -1.5), f: this.champ(1.0, 1.4, 3.1) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), L = this.lieu, w = this.w; L.lampe.intensity = L.plan.force * this.gain; const jeu = this.ph === "choix" || this.ph === "question" || this.ph === "attente", tient = jeu && w.aMoi && !this.recit ? this.accroche : null;
    // les graines de la case visée montent dans la main, à mesure qu'on tient
    if (!this.recit && jeu) { if (this.main !== null && this.main !== tient) { for (const x of [...this.L[MA_MAIN]!]) this.saute(x, this.main, 200, 0.12); this.main = null; } if (tient !== null) { if (this.main === null) { this.main = tient; this.chemin = this.suite(tient); this.bras[0].p.copy(caseA(tient, 0.34)); } const l = this.L[tient]!, n = l.length + this.L[MA_MAIN]!.length, veut = this.viseur ? Math.ceil(n * Math.min(1, this.viseur.force * 1.15)) : n; while (this.L[MA_MAIN]!.length < veut && l.length && !this.L[MA_MAIN]!.some((x) => x.vol && x.vol.t < 0.05)) { this.saute(l.at(-1)!, MA_MAIN, 230, 0.16); if (this.viseur) this.o.sound("graine"); } } else this.chemin = []; }
    const [m0, m1] = this.bras; if (!this.recit) { m0.la = tient !== null; if (tient !== null) m0.but.copy(caseA(tient, 0.33 + b * Math.sin(t * 2.3) * 0.012)).add(V(0, 0, 0.05)); }
    const moi = this.moi, lui = w.lui === null ? undefined : this.gens.get(w.lui); this.moiDevant = this.libreMoi || this.cur.p.z < 1.1 || this.ph === "fin"; if (moi) moi.g.visible = this.moiDevant; if (lui) lui.g.visible = this.ph === "fin" || this.cur.p.z > -0.55 || Math.abs(this.cur.p.x - lui.g.position.x) > 1.3; this.bougeBras(m0, moi, dt, this.moiDevant); this.bougeBras(m1, lui, dt, true);
    // le pion du tour glisse vers celui qui sème
    if (!this.recit) this.cote = this.sonTour; P.copy(this.ouTrait(this.cote)); const d = Math.abs(P.z - this.trait.position.z) / (2 * RANG); this.trait.position.lerp(P, e(6)); this.trait.position.y = P.y + Math.sin(Math.min(1, d) * Math.PI) * 0.16 + b * Math.max(0, Math.sin(t * 3.2)) * 0.02; this.trait.visible = this.ph !== "fin"; this.trait.scale.setScalar(1.15);
    // cases jouables, puis chemin des graines et prise annoncée
    let n = 0, q = 0; const rond = (x: InstancedMesh, i: number, c: number, s: number) => { x.setMatrixAt(i, M.compose(caseA(c, 0.008), Q.identity(), E.set(s, 1, s))); }; if (jeu && w.aMoi && this.m.can !== false && tient === null) for (const c of w.jouables) rond(this.ronds, n++, c, 1 + b * 0.025 * Math.sin(t * 4 - c * 0.5)); else if (tient !== null) { const pr = this.prend(tient); for (const c of new Set(this.chemin)) if (!pr.includes(c)) rond(this.ronds, n++, c, 1); for (const c of pr) rond(this.prises, q++, c, 1.02 + b * 0.03 * Math.sin(t * 6)); } for (const c of this.vif) rond(this.prises, q++, c, 1.03 + b * 0.04 * Math.sin(t * 11)); this.ronds.count = n; this.prises.count = q; this.ronds.visible = n > 0; this.prises.visible = q > 0; this.ronds.instanceMatrix.needsUpdate = this.prises.instanceMatrix.needsUpdate = true;
    const but = this.regard ?? (m0.la ? m0.p : V(Math.sin(t * 0.5) * 0.7, 0.75, 0)); for (const [i, a] of this.gens) a.vise.lerp(this.ph === "fin" && this.gagne ? V(a.g.position.x * 0.3 + this.cur.p.x * 0.6, 1.45, 3) : this.recit || i === this.m.me ? but : Math.sin(t * 0.31) > 0.2 ? V(0.1, 1.5, 1.4) : but, e(6));
    this.bougeGens(dt, t); this.bougeGraines(dt); this.bougeFete(dt, t);
  }
  /** La main va à son but ; la manche la relie au poignet du joueur, ou au bas de l'image quand c'est la nôtre. */
  private bougeBras(b: Bras, a: Courtisan | undefined, dt: number, corps: boolean) {
    b.k += ((b.la ? 1 : 0) - b.k) * (1 - Math.exp(-dt * 12)); const vu = b.k > 0.03 && !!a; b.main.visible = b.manche.visible = vu; if (!vu) { b.p.copy(b.but); return; } if (b.main.material !== a.mat) b.main.material = b.manche.material = a.mat; b.p.lerp(b.but, 1 - Math.exp(-dt * 13)); const de = V(); if (corps) { const h = a.mains[1]; h.updateWorldMatrix(true, false); h.getWorldPosition(de); } else de.set(b.p.x * 0.55 + 0.42, 0.98, 1.95); const o = P.copy(b.p).lerp(de, 1 - b.k), x = o.x - de.x, z = o.z - de.z; b.cap = Math.atan2(-x, -z); const s = 1.3; b.main.rotation.set(0.1, b.cap, 0, "YXZ"); b.main.scale.setScalar(s); const po = V(0, -0.012, -0.105 * s).applyEuler(b.main.rotation); b.main.position.copy(o).sub(po).y -= 0.02; const w = b.main.position; b.manche.position.copy(w); b.manche.lookAt(de); const l = w.distanceTo(de); b.manche.scale.set(1.12, 1.12, Math.max(0.05, l)); b.manche.visible = l > 0.08;
  }
  private absolu(r: number) { return (r + this.w.mine * 6) % 12; }
  private suite(r: number) { return royaume.chemin(this.w.plat, this.absolu(r)).map((t) => this.rel(t)); }
  private prend(r: number) { return royaume.semer(this.w.plat, this.absolu(r)).prises.map((t) => this.rel(t)); }

  // ───── récit ─────
  protected override async arrive() {
    this.libreMoi = true; const L = this.large; await this.plan(L ? { p: V(2.9, 1.5, -1.9), c: V(-0.4, 0.95, 0.5), f: 46 } : { p: V(2.5, 1.7, -1.9), c: V(-0.1, 0.95, 0.35), f: 58 }, { p: V(2.3, 1.7, -0.9), c: V(-0.1, 0.9, 0.2) }, 1500, droit); this.tous("salut", "calme"); await this.an.attend(900, true); this.libreMoi = false; const h = this.haut(); await this.plan({ p: V(0.2, 1.75, 2.1), c: V(-0.1, 1.05, -1.2), f: L ? 44 : 60 }, h, 1600, doux); this.tous("table", "calme");
  }
  protected override apres() { this.recit = false; this.regard = null; this.libreMoi = false; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, w1 = next.world as Vue; this.recit = true; this.conduit();
    for (const [i, e] of ev.entries()) {
      if (e.k === "seme") { const suite = ev.slice(i + 1), k = suite.findIndex((x) => x.k === "seme"), p = (k < 0 ? suite : suite.slice(0, k)).find((x) => x.k === "prend" && x.s === e.s); await this.seme(e, p, e.s === me); }
      else if (e.k === "rate") { if (e.s === me) await this.monRate(); else if (e.s === this.lui) await this.sonRate(); } else if (e.k === "retenue" && e.s === me) { this.dis("tenu", V(0, 1.2, 0.4)); await this.an.attend(900, true); }
    }
    for (const x of [...this.L[MA_MAIN]!]) this.saute(x, this.main ?? 0, 200, 0.1); this.bras[0].la = this.bras[1].la = false; this.main = null; const reste = this.trie(this.comptes(w1), false); if (reste.length) { await this.coupeVers(this.haut(), false); this.o.sound("glisse"); for (const [i, x] of reste.entries()) { x.vol = { a: x.p.clone(), t: -i * 0.03, d: 0.5, h: 0.3, son: i % 3 ? undefined : "graine" }; } await this.an.attend(700 + reste.length * 30, true); }
    if (w1.fini && !this.w.fini) await this.finale(w1);
  }
  private async coupeVers(v: Camera, moi: boolean) { this.libreMoi = moi; if (!this.libre) return; this.cur.p.copy(v.p); this.cur.c.copy(v.c); this.cur.f = v.f; this.coupe(); }
  /** Les graines tombent une par une, puis la prise s'envole vers la rigole de qui l'a faite. */
  private async seme(e: Fait, prend: Fait | undefined, mien: boolean) {
    const de = this.rel(e.t!), M0 = mien ? MA_MAIN : SA_MAIN, b = this.bras[mien ? 0 : 1], a = mien ? this.moi : this.gens.get(e.s!), L = this.large, n = e.n!, plat = Array.from({ length: 12 }, (_, t) => { const r = this.rel(t); return this.L[r]!.length + (mien && r === this.main ? this.L[MA_MAIN]!.length : 0); }), route = royaume.chemin(plat, e.t!).map((t) => this.rel(t)), s = mien ? 1 : -1; this.cote = mien ? 0 : 1; this.regard = b.p; this.chemin = []; a?.passe("seme"); if (a) a.humeur = "calme";
    const sur = (r: number) => { const q = caseA(r, 0.3); q.z = MathUtils.clamp(q.z, mien ? 0.1 : -0.34, mien ? 0.34 : -0.1) + s * 0.05; return q; };
    if (mien) { b.la = true; b.but.copy(sur(de)); if (this.main === null) b.p.copy(b.but); const x0 = (de - 2.5) * PAS * 0.75; a?.place(V(x0, 0, MOI.z), Math.PI); await this.coupeVers(this.face(x0), true); for (const x of [...this.L[de]!]) { this.saute(x, MA_MAIN, 260, 0.14); await this.an.attend(40, true); } this.main = null; void this.va({ p: this.cur.p.clone().add(V(-0.12, -0.08, 0.14)) }, 680, droit); await this.an.attend(720, true); await this.coupeVers(this.suit(0), false); }
    else { if (this.cur.p.z < 1.1) await this.coupeVers(this.haut(), false); this.libreMoi = false; const q = this.haut(); void this.va(L ? { p: V(-0.3, 2.35, 2.35), c: V(-0.3, 0.9, -0.55), f: q.f } : { p: V(0, 2.75, 2.45), c: V(0, 0.95, -0.5), f: q.f }, 700); await this.an.attend(260, true); b.p.copy(sur(de)).add(V(0, 0.15, -0.35)); b.but.copy(caseA(de, 0.2)); b.la = true; void a?.va(V(caseA(de).x * 0.55, 0, LUI.z), 1.6).then(() => { a.face(V(a.g.position.x, 0, 3)); }); await this.an.attend(380, true); for (const x of [...this.L[de]!]) { this.saute(x, SA_MAIN, 230, 0.12); await this.an.attend(45, true); } await this.an.attend(260, true); }
    // la semaille
    const pas = MathUtils.clamp(2100 / n, 120, 300); b.but.copy(sur(route[0]!)); await this.an.attend(160, true); for (const [i, r] of route.entries()) { const x = this.L[M0]!.at(-1); if (!x) break; b.but.copy(sur(r)); if (a && !mien && i % 2 === 0) void a.va(V(b.but.x * 0.55, 0, LUI.z), 1.5).then(() => { a.face(V(a.g.position.x, 0, 3)); }); if (mien && this.libre) void this.va(this.suit(b.but.x), pas * 2.2, sort); this.vif.clear(); await this.an.attend(pas * 0.45, true); this.saute(x, r, 210, r < 6 === mien ? 0.05 : 0.14, "graine"); if (i === route.length - 1) { await this.an.attend(200, true); const q = caseA(r, 0.05); this.onde(q.clone().setY(HAUT + 0.02), T.or, 0.9, 0.4); this.fumee(q, 2, T.poudre, 0.2); } else await this.an.attend(pas * 0.55, true); }
    await this.an.attend(prend ? 160 : 380, true); b.la = false; if (!prend) { a?.passe("table"); await this.an.attend(mien ? 260 : 320, true); this.rentre(a, mien); return; }
    // la prise : les cases s'entourent, l'une après l'autre en remontant, puis tout s'envole
    const prises = String(prend.x).split(",").map((t) => this.rel(Number(t))), R = mien ? MA_RIGOLE : SA_RIGOLE, lot: Graine[] = []; for (const r of prises) { this.vif.add(r); this.o.sound("pose"); const q = caseA(r, 0.05); this.lumiere(q, 2.6, mien ? T.rose : T.lagune); this.eclats(q, 8, 1.3, T.or); for (const x of this.L[r]!) { x.b = 1.4; x.bt = 0; } await this.an.attend(260, true); lot.push(...this.L[r]!); }
    if (mien) { a?.place(V(-0.42, 0, MOI.z), Math.PI); await this.coupeVers(this.recolte(), true); a?.passe("bravo"); if (a) a.humeur = "joie"; this.foule?.acclame(2.2); } else if (a) a.humeur = "joie"; this.regard = V(0, 0.8, s * RIGOLE); for (const x of lot) { this.saute(x, R, mien ? 560 : 480, 0.55, "piece"); await this.an.attend(110, true); } this.vif.clear(); await this.an.attend(mien ? 420 : 380, true); this.dis("prise", V(mien ? -0.55 : 0, mien ? 1.15 : 1.5, s * (mien ? 0.5 : 1.1)), prend.n, e.s); if (mien) { this.eclats(V(-0.7, HAUT + 0.1, RIGOLE), 16, 1.8, T.or); this.lumiere(V(-0.7, HAUT + 0.2, RIGOLE), 3, T.or); a?.passe(a.fete); } else a?.passe("bravo"); await this.an.attend(mien ? 1150 : 700, true); a?.passe("table"); this.rentre(a, mien);
  }
  /** La caméra suit la main, de près. */
  private suit(x: number): Camera { return this.large ? { p: V(x * 0.35 - 0.1, 2.2, 1.95), c: V(x * 0.5 - 0.1, 0.84, -0.35), f: 52 } : { p: V(x * 0.34, 2.5, 2.0), c: V(x * 0.3, 0.9, -0.3), f: 65 }; }
  private recolte(): Camera { return this.large ? { p: V(-1.15, 1.75, -0.95), c: V(-0.4, 0.95, 0.85), f: 46 } : { p: V(-0.6, 2.0, -0.95), c: V(-0.47, 0.98, 0.8), f: 58 }; }
  private rentre(a: Courtisan | undefined, mien: boolean) { if (!a) return; if (!mien) void a.va(LUI, 1.5).then(() => { a.face(V(0, 0, 3)); }); else a.place(MOI, Math.PI); a.humeur = "calme"; }
  /** Raté : la main penche, les graines retombent dans leur case. Rien n'est semé, rien n'est pris. */
  private async monRate() {
    const de = this.main ?? this.accroche ?? 0, a = this.moi, b = this.bras[0]; this.chemin = []; this.cote = 0; b.la = this.L[MA_MAIN]!.length > 0; this.regard = caseA(de); const x0 = (de - 2.5) * PAS * 0.75; a?.place(V(x0, 0, MOI.z), Math.PI); a?.passe(b.la ? "seme" : "oups"); if (a) a.humeur = "oh"; await this.coupeVers(this.face(x0), true); this.o.sound("faux"); this.dis("rate", this.tete(this.m.me ?? undefined, 1.55)); b.but.copy(caseA(de, 0.22)); await this.an.attend(320, true);
    for (const x of [...this.L[MA_MAIN]!].reverse()) { this.saute(x, de, 260, 0.07, "graine"); await this.an.attend(70, true); } this.main = null; b.la = false; a?.passe("oups"); if (a) a.humeur = "moue"; await this.an.attend(1150, true); a?.passe("table"); a?.place(MOI, Math.PI);
  }
  private async sonRate() { const a = this.gens.get(this.lui!); this.cote = 1; if (this.cur.p.z < 1.1) await this.coupeVers(this.haut(), false); this.libreMoi = false; a?.passe("oups"); if (a) a.humeur = "moue"; this.o.sound("bois"); await this.va(this.large ? { p: V(-0.2, 2.1, 2.1), c: V(-0.2, 1.0, -0.8) } : { p: V(0, 2.7, 2.3), c: V(0, 0.95, -0.6) }, 700); await this.an.attend(700, true); a?.passe("table"); if (a) a.humeur = "calme"; }
  /** La table est finie : on salue, on compte, et le jardin fait la fête autour du gagnant. */
  private async finale(w: Vue) {
    const a = this.moi, b = w.lui === null ? undefined : this.gens.get(w.lui), x = w.pris[w.mine], y = w.pris[1 - w.mine]!; this.regard = null; this.gagne = this.m.me !== null && x > y; this.perdu = !this.gagne;
    if (this.gagne && a) { this.o.sound("victoire"); a.place(V(0, 0, -1.42), 0); if (b) b.place(V(-0.95, 0, -1.9), 0.3); this.ph = "fin"; await this.coupeVers(this.vueDe(), true); this.ph = "recit"; void this.confettis(PAPIERS, V(0, 0, -1), 2.4); await this.fete([V(-0.74, 0, -1.3)], 1700); this.ph = "fin"; return; }
    // l'autre a gagné : il vient devant la table, et on le salue à côté de lui
    this.o.sound("defaite"); if (b) b.place(V(0.34, 0, -1.42), 0); if (a) a.place(V(b ? -0.42 : 0, 0, -1.36), b ? 0.3 : 0); this.tous("salut", "calme"); if (a && x < y) a.humeur = "moue"; if (b && y > x) { b.passe(b.fete); b.humeur = "joie"; } this.ph = "fin"; await this.coupeVers(this.vueDe(), true); this.ph = "recit"; await this.an.attend(1500, true); this.ph = "fin";
  }
}

