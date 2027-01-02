import type { StrategieView } from "@p2/pedagogy/client";
import { Color, Euler, MathUtils, Quaternion, type Mesh, type Vector3 } from "three";
import { doux, droit, entre, sort } from "../trois-d/anime";
import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Place, Visee } from "../trois-d/types";
import type { SceneModel, SoundName } from "../trois-epreuves/types";
import type { Candidat } from "./candidat";
import { Elan, Foule } from "./champ";
import { Halo } from "./traits";
import type { DitEpreuves } from "./types";
import { CRAIE, LIN, OR, SceneVal, TERRE, TURQUOISE } from "./val";

const LIEU: PlanLieu = { nom: "collines", sol: "void main(){gl_FragColor=vec4(.5,.42,.3,.9);}", cone: 0, poussiere: { boite: [[-4, 0, -9], [4, 4, 4]], c: 0xffe2a8 }, ombre: [6, 44] }, CARTES: Carte[] = [[0xffd89a, 7, [8, 4, -6], 6, 3], [0x8fc8dc, 1.4, [0, 9, 3], 24, 18], [0xffe2b0, 1.2, [-4, 1.5, 4], 2, 2], [0x6c9a8a, 0.8, [0, -4, 0], 30, 30]];
/** Le sommet des cinq collines, comme à l'atelier, et leur rayon. */
const S: Vector3[] = [V(-1.55, 0.36, -3.1), V(1.6, 0.56, -3.9), V(-2.15, 1.26, -6.9), V(2.1, 1.61, -7.9), V(0, 2.31, -10.8)], R = [1.0, 1.0, 1.22, 1.22, 1.5];
const ICI = V(-0.35, 0, 1.75), GERBE = V(1.15, 0, 1.35), CAMPS = [new Color("#12a594"), new Color("#e0453f")], FANIONS = 90;
const GESTES: Record<string, Posture> = {
  /** Il tient l'étendard à deux mains, planté devant lui. */
  tient: (o, { r }) => { o.suit = 0.8; o.tangue = 0.06; o.acc = 0.05; o.coudes = 0.7; o.mg.set(-0.19, 0.07 + r * 0.006, 0.06); o.md.set(0.4, 0.44 + r * 0.008, 0.14); o.pieds = [V(-0.17, 0.11, 0.06), V(0.17, 0.11, -0.05)]; },
  brandit: (o, { q }) => { const k = Math.min(1, q / 0.28); o.vif = true; o.suit = 0.5; o.tangue = -0.1 * k; o.lacet = Math.sin(q * 5) * 0.12 * k; o.coudes = 0.4; o.mg.set(-0.24 - 0.1 * k, 0.1 + 0.3 * k, 0.16); o.md.set(0.4 - 0.04 * k, 0.44 + 0.42 * k, 0.14); o.pieds = [V(-0.2, 0.11, 0.14), V(0.2, 0.11, -0.12)]; },
  appuie: (o, { r }) => { o.suit = 0.3; o.acc = 0.1; o.tangue = 0.3; o.coudes = 0.6; o.mg.set(0.16, 0.24 + r * 0.01, 0.26); o.md.set(0.38, 0.3 + r * 0.01, 0.16); o.tete = [0.35, 0, 0]; },
};
const A = V(), B = V(), C = V(), D = V(), Q = new Quaternion(), E = new Euler();
type Choix = { met?: number[]; chef?: number | null } | null;
type Plante = { n: number; t0: number[] };

/**
 * Test de Stratégie, en volume. Cinq collines en gradins au-dessus de la brume. On puise ses fanions dans la gerbe et on les
 * plante d'un glissement ; on glisse son candidat sur la colline qu'il tiendra. Juste, tous ses fanions se dressent ; puis les
 * deux camps se découvrent, colline après colline.
 */
export class CollinesScene extends SceneVal {
  protected override postures = GESTES; private fanions: Foule; private etendards: Foule; private gerbe: Mesh; private lampions: Foule; private voiles: Foule; private elan = new Elan(14); private halo = new Halo(OR, true, true); private lueurs: Halo[] = []; private nes = new Map<string, number>(); private camp: [Plante[], Plante[]] = [S.map(() => ({ n: 0, t0: [] })), S.map(() => ({ n: 0, t0: [] }))]; private couches = new Map<string, number>(); private tenues: (0 | 1 | null)[] = S.map(() => null); private montee = S.map(() => 0); private saisi: 0 | 1 | null = null; private sauts = new Map<number, { de: Vector3; a: Vector3; k: number }>(); private vent2 = 1; private porte = true; private decouvre = 0; /** La colline que le récit regarde : ce qui passerait devant s'efface. */ private vu2: number | null = null;
  constructor(r: Rendu, private packs: { collines: Pieces; bannieres: Pieces; candidats: Pieces }, m: SceneModel, o: Options3D<SoundName, DitEpreuves>) {
    super(r, { lieu: packs.collines, candidats: packs.candidats }, m, o, { plan: LIEU, cartes: CARTES, fond: 0x5f8f96, env: 0.78, vent: [2.6, 0.8, 1.2], mer: [-2.9, -1.5], brume: { base: -1.1, dens: 0.05, pente: 0.5, froid: [0.5, 0.68, 0.74], chaud: [1.0, 0.8, 0.5], fond: 0.007, pres: [12, 40] }, grade: { exposition: 0.98, contraste: 1.18, saturation: 1.24, ombres: [-0.014, 0.008, 0.016], halo: 0.24, vignette: 0.26 }, contre: { d0: V(0.8, 0.5, -0.5), c0: [2.1, 1.45, 0.65], d1: V(-0.8, 0.45, 0.3), c1: [0.28, 0.56, 0.66], lisere: [0.5, 0.42, 0.24] }, face: { c: 0xfff0da, f: 1.5 } });
    for (const x of this.lieu.groupe.children) if (x.name === "tour") { x.position.set(-7.5, 1.5, -26); x.updateMatrix(); } (this.ciel!.u.teinte!.value as Color).setRGB(0.92, 1.0, 1.06); const G = packs.bannieres.geo, f = (k: string, n: number, ombre = true) => { const x = new Foule(G[k]!, this.mat, n, ombre); this.s.add(x.mesh); return x; }; this.fanions = f("fanion", FANIONS); this.etendards = f("etendard", 8); this.lampions = f("lampion", 15, false); this.voiles = f("voile", 15, false); this.gerbe = this.piece(G.gerbe!, this.mat); this.gerbe.position.copy(GERBE); this.s.add(this.gerbe);
    for (let i = 0; i < 5; i++) { const h = new Halo(OR, true, false); h.mesh.visible = false; this.lueurs.push(h); this.s.add(h.mesh); } this.s.add(this.elan.mesh, this.halo.mesh); this.halo.mesh.visible = false; this.pose(); this.coupe();
  }
  private get w() { return this.m.world as StrategieView; }
  private get nous(): 0 | 1 { return this.w.mine === 1 ? 1 : 0; }
  private get choix() { return this.m.pick as Choix; }
  private get camarades() { return this.m.seats.filter((s) => !s.me && s.team === this.nous).slice(0, 2); }
  private chez(i: number) { const k = this.camarades.findIndex((s) => s.i === i); return k < 0 ? ICI.clone() : V(k ? -1.45 : 0.55, 0, k ? 2.35 : 2.6); }
  /** Où se tient un candidat sur sa colline : moi devant, les autres un pas en retrait. */
  private poste(h: number, i: number) { const k = this.camarades.findIndex((s) => s.i === i), a = i === this.m.me ? 0.35 : k ? -0.9 : 1.35; return V(S[h]!.x + Math.sin(a) * R[h]! * 0.42, S[h]!.y, S[h]!.z + Math.cos(a) * R[h]! * 0.42); }
  protected pose() {
    this.vu2 = null; if (this.fini) return; const p = this.choix; for (const s of [...this.m.seats.filter((x) => x.me), ...this.camarades]) { const neuf = !this.gens.has(s.i), c = this.candidat(s, this.echarpe(this.nous ? 2 : 0)), q = s.me ? p?.chef : (this.m.picks.find((x) => x.seat === s.i)?.choice as Choix)?.chef, v = typeof q === "number" ? this.poste(q, s.i) : this.chez(s.i), la = this.pos(s.i); if (neuf) { la.copy(v); c.place(v, Math.PI); c.sol = v.y; } else if (la.distanceTo(v) > 0.05) { this.sauts.set(s.i, { de: c.g.position.clone(), a: v, k: 0 }); la.copy(v); this.o.sound("souffle"); } if (!this.sauts.has(s.i)) c.passe(s.me ? "tient" : "pret"); }
    const met = p?.met ?? [0, 0, 0, 0, 0]; met.forEach((n, i) => { const q = this.camp[this.nous][i]!; for (let k = q.n; k < n; k++) q.t0[k] = this.t; q.n = n; this.camp[1 - this.nous]![i]!.n = 0; }); this.couches.clear(); this.tenues = S.map(() => null); this.montee = S.map(() => 0); this.porte = true; this.decouvre = 0;
  }

  // ───── ce que la page demande ─────
  protected override choisi(): number | null { return null; }
  /** La gerbe, mon candidat, puis les cinq collines. */
  places(): Place[] { const me = this.moi; return [this.placeDe(GERBE.clone().setY(0.5), 0.45, true, true), this.placeDe((me?.g.position.clone() ?? ICI.clone()).add(V(0, 0.9, 0)), 0.5, true, true), ...S.map((p, i) => this.placeDe(p.clone().add(V(0, 0.1, 0)), R[i]! * 0.9))]; }
  override vise(v: Visee | null): number | null { if (!v) { this.saisi = null; return super.vise(v); } super.vise(v); if (this.saisi === null) { const g = this.ecran(GERBE.clone().setY(0.5)), c = this.ecran((this.moi?.g.position ?? ICI).clone().add(V(0, 0.9, 0))); this.saisi = Math.hypot(g.x - v.x0, g.y - v.y0) <= Math.hypot(c.x - v.x0, c.y - v.y0) ? 0 : 1; } const q = this.places(); let b: number | null = null, d0 = Math.max(70, this.W * 0.2); for (let i = 2; i < 7; i++) { const d = Math.hypot(q[i]!.x - v.x, q[i]!.y - v.y); if (q[i]!.vu && d < d0) { d0 = d; b = i; } } this.accroche = b; return b; }
  protected vueDe(): Camera {
    const L = this.large, q = Math.sin(this.t * 0.14), me = this.moi; if (this.ph === "fin" || this.fini) return this.vueFin(q); if ((this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) && me) return this.prep_(me, (L ? -0.35 : -1.25) + q * 0.14, 0.75, 2.0, 1.42, 0.8, 0.95);
    const k = this.viseur?.force ?? 0, a = this.accroche, c = V(0, L ? 1.05 : 0.95, -4.2), p = V(0.3 + q * 0.35, L ? 4.0 : 5.0, L ? 7.4 : 8.2); if (a !== null && a > 1 && k) c.lerp(S[a - 2]!, 0.1 * k); return { p, c, f: this.champ(L ? 4.6 : 3.05, L ? 3.5 : 2.6, L ? 11.5 : 12.6, 26, 64) };
  }
  private vueFin(q: number): Camera { const L = this.large, h = S[4]!; return this.fini !== "gagne" ? { p: V(0.9 + q * 0.5, 1.5, L ? 5.9 : 6.6), c: V(-0.1, 1.25, 1.9), f: this.champ(L ? 2.2 : 1.45, 1.6, L ? 4.2 : 4.9, 26, 64) } : { p: V(h.x + 1.1 + q * 0.7, h.y + 0.55, h.z + (L ? 4.6 : 5.0)), c: V(h.x, h.y + (L ? 1.3 : 1.5), h.z), f: this.champ(L ? 2.1 : 1.25, 1.7, L ? 4.6 : 5.0, 24, 64) }; }
  protected override enPrep(c: Candidat) { if (!this.sauts.has(c.i)) c.passe("tient"); }

  // ───── chaque image ─────
  private devant(h: number) { return this.vu2 !== null && S[h]!.z > S[this.vu2]!.z + 0.3; }
  private lieuFanion(h: number, k: number, n: number, camp: number, v = V()) { const face = camp === this.nous ? 0 : Math.PI, a = face + (k - (n - 1) / 2) * Math.min(0.5, 2.5 / Math.max(1, n)), q = R[h]! * 0.86; return v.set(S[h]!.x + Math.sin(a) * q, S[h]!.y, S[h]!.z + Math.cos(a) * q); }
  protected bouge(dt: number, t: number) {
    const ok = this.ph === "choix" && !this.joue_ && !this.fini, a = this.accroche, f = this.viseur?.force ?? 0, b = this.o.reduced ? 0.25 : 1, w = this.w, me = this.moi, met = this.choix?.met ?? [], reste = Math.max(0, w.flags - met.reduce((x, y) => x + y, 0));
    // on saute d'une colline à l'autre
    for (const [i, s] of [...this.sauts]) { const c = this.gens.get(i)!; s.k = this.o.reduced ? 1 : Math.min(1, s.k + dt / 0.75); const d = s.de.distanceTo(s.a); lance(s.de, s.a, 0.7 + d * 0.16)(doux(s.k), A); c.g.position.copy(A); c.sol = Math.min(s.de.y, s.a.y) - 2; c.face(s.a); c.passe("vole"); if (s.k >= 1) { this.sauts.delete(i); c.place(s.a, Math.PI); c.sol = s.a.y; this.ou.get(i)?.copy(s.a); c.passe("recoit"); this.retombe(s.a, false); void this.an.attend(260).then(() => { if (!this.sauts.has(i) && !this.joue_ && !this.fini) c.passe(i === this.m.me ? "tient" : "pret"); }); } }
    // les fanions, plantés ou couchés
    this.fanions.debut(); const pique = (p: Vector3, tour: number, e: number, couche: number, c: Color) => { Q.setFromEuler(E.set(Math.sin(t * 3 + p.x * 4) * 0.04 * b + couche * 1.35, tour, Math.cos(t * 2.3 + p.z * 3) * 0.05 * b, "YXZ")); this.fanions.pose(p, 0, e, Q, c); };
    for (const camp of [0, 1] as const) this.camp[camp].forEach((q, h) => { for (let k = 0; k < q.n; k++) { const u = MathUtils.clamp((t - (q.t0[k] ?? 0)) / 0.42, 0, 1); pique(this.lieuFanion(h, k, q.n, camp, B).add(C.set(0, (1 - u) * (1 - u) * 1.4, 0)), Math.sin(h * 3 + k) * 0.3 + 0.25, 1.12 * (this.o.reduced ? 1 : 0.4 + 0.6 * sort(u)), this.couches.get(`${camp}-${h}`) ?? 0, CAMPS[camp]!); } });
    const col = CAMPS[this.nous]!; this.gerbe.visible = !this.fini && this.ph !== "question" && !this.joue_; if (this.gerbe.visible) for (let k = 0; k < reste; k++) { const an = k * 1.05 + 0.4; pique(B.set(GERBE.x + Math.sin(an) * 0.16, 0.24, GERBE.z + Math.cos(an) * 0.16), an, 1.06, 0, col); }
    const tient = this.viseur && this.saisi !== null && ok; if (tient && this.saisi === 0 && reste) { const p = a !== null && a > 1 ? S[a - 2]!.clone().add(V(0, 0.45, 0)) : this.aDistance(this.viseur!.x, this.viseur!.y, 5.2); pique(p, 0.3, 1.3, 0, col); } this.fanions.fin();
    // l'étendard : le mien, puis ceux des collines gagnées
    this.etendards.debut(); if (me && this.porte && me.g.visible) { const g = me.g, y = g.rotation.y, ec = me.posture === "brandit" || me.posture === "appuie" ? 0.52 : 0.42, ht = me.posture === "brandit" ? 0.34 : me.posture === "vole" || me.posture === "recoit" ? 0.1 : 0; Q.setFromEuler(E.set(me.posture === "appuie" ? 0.28 : Math.sin(t * 1.9) * 0.03 * b, y, me.posture === "brandit" ? Math.sin(t * 6) * 0.14 : 0, "YXZ")); this.etendards.pose(B.copy(g.position).add(C.set(Math.sin(y) * 0.15 + Math.cos(y) * ec, ht, Math.cos(y) * 0.15 - Math.sin(y) * ec)), 0, 0.98, Q, col); }
    this.tenues.forEach((c, h) => { if (c === null || this.devant(h)) return; const k = this.montee[h]!; Q.setFromEuler(E.set(0, Math.sin(t * 1.2 + h) * 0.18 * b + 0.15, Math.sin(t * 1.7 + h) * 0.03 * b, "YXZ")); this.etendards.pose(B.copy(S[h]!).add(C.set(0, (1 - k) * -1.2, 0)), 0, 1.28, Q, CAMPS[c]!); }); this.etendards.fin();
    // la valeur, en lampions
    const libre = this.ph !== "question" && !this.fini; this.lampions.debut(); this.voiles.debut(); w.hills.forEach((x, h) => { if (!libre || (this.vu2 !== null && this.vu2 !== h)) return; const n = x.value ?? 3, cache = x.value === null && this.decouvre <= h; for (let k = 0; k < n; k++) { B.set(S[h]!.x + (k - (n - 1) / 2) * 0.34, S[h]!.y + 1.95 + Math.sin(t * 1.3 + h * 2 + k) * 0.05 * b, S[h]!.z); if (cache) this.voiles.pose(B.add(C.set(0, -0.15, 0)), t * 0.1 + k, 0.62 + 0.04 * Math.sin(t * 2 + k)); else this.lampions.pose(B, t * 0.2 + k, 1.25); } }); this.lampions.fin(); this.voiles.fin();
    this.lueurs.forEach((h, i) => { const n = this.camp[this.nous][i]!.n, al = libre ? (this.choix?.chef === i ? 0.75 : n ? 0.3 : 0.0) : 0; h.u.c.value.copy(this.choix?.chef === i ? OR : col); h.regle(A.copy(S[i]!).setY(S[i]!.y + 0.07), R[i]! * 1.05, this.joue_ ? 0 : al, t); });
    if (ok && a !== null && a > 1) { const h = a - 2; this.halo.regle(A.copy(S[h]!).setY(S[h]!.y + 0.1), R[h]! * 1.12 + 0.03 * Math.sin(t * 5), 0.95, t); const de = this.saisi === 1 && me ? me.g.position.clone().add(V(0, 1.2, 0)) : GERBE.clone().setY(0.9); if (this.viseur) this.elan.suit(lance(de, S[h]!.clone().add(V(0, 0.4, 0)), 1.5), 0.3 + 0.7 * f, t); else this.elan.mesh.visible = false; } else { this.halo.mesh.visible = false; this.elan.mesh.visible = false; }
    for (const c of this.gens.values()) { if (!this.joue_ && !this.fini) c.vise.lerp(a !== null && a > 1 ? S[a - 2]! : D.set(Math.sin(t * 0.4 + c.i) * 2, 1.2, -5), 1 - Math.exp(-dt * 4)); else if (this.fini === "gagne") c.vise.lerp(this.cam.position, 1 - Math.exp(-dt * 5)); } this.avanceGens(dt, t);
  }

  // ───── récit ─────
  protected async raconte(ev: Fait[], next: SceneModel) {
    this.joue_ = true; const n = next.world as StrategieView, me = this.m.me, moi = this.moi, mien = ev.find((e) => e.s === me && me !== null && (e.k === "chef" || e.k === "chef-bloque")), nous = this.nous, eux = (1 - nous) as 0 | 1, last = n.last, fini = n.round === this.w.round;
    await this.retenue(ev, V(0, 2.2, 2)); this.sauts.clear(); for (const c of this.gens.values()) { const v = this.ou.get(c.i); if (v) { c.place(v, c.g.rotation.y); c.sol = v.y; } }
    const l = ev.filter((x) => x.k === "colline" || x.k === "colline-nulle"), force = (e: Fait): [number, number] => [last?.force[0][e.o ?? 0] ?? 0, last?.force[1][e.o ?? 0] ?? 0];
    if (moi && mien?.k === "chef-bloque") await this.vite(moi, l, force);
    else {
      if (moi && mien) await this.releve(moi);
      // les deux camps se découvrent, colline après colline : la hauteur du vent dit le plus fort
      for (const e of l) await this.colline(e, force(e), nous);
    }
    this.vu2 = null; for (const c of this.gens.values()) c.montre(true); if (!fini) { this.conduit(); await this.va(this.vueChoix(), 620, entre); return; }
    const d = n.score[nous] - n.score[eux]; if (d > 0) await this.victoire(); else if (d < 0) { for (const c of this.gens.values()) { c.place(this.chez(c.i), 0); c.sol = 0; } this.porte = true; this.conduit(); this.fini = "perdu"; void this.va(this.vueFin(0), 700); this.dis("perdu", V(0, 2, 1.8)); await this.defaite(); } else { this.dis("nul", S[4]!.clone().add(V(0, 2, 0))); await this.an.attend(900, true); }
  }
  private vueChoix(): Camera { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; }
  /** Juste : l'étendard se lève, et tous mes fanions se dressent d'un coup. */
  private async releve(c: Candidat) { this.conduit(); const s = this.flanc(c, c.g.position), p = c.g.position; c.face(V(p.x + s * 1.4, 0, p.z + 3)); c.passe("tient"); void this.va({ p: V(p.x + s * 0.95, p.y + 0.95, p.z + 2.5), c: V(p.x, p.y + 1.25, p.z), f: this.champ(0.72, 0.95, 2.6) }, 480); await this.an.attend(470, true); c.passe("brandit"); c.mine("decide"); this.o.sound("tambour"); this.onde(p.clone().add(V(0, 0.08, 0)), OR, 6, 0.6); this.lumiere(p.clone().add(V(0, 1.9, 0.2)), 6, OR); this.dis("juste", p.clone().add(V(0, 2.25, 0))); await this.an.attend(560, true); const q = this.camp[this.nous]; q.forEach((x, h) => { if (x.n) { this.onde(S[h]!.clone().add(V(0, 0.1, 0)), CAMPS[this.nous]!, 5, 0.6); this.eclats(S[h]!.clone().add(V(0, 0.5, 0)), 8, 2, OR); } }); void this.va({ p: V(0.9, 4.2, 6.2), c: V(0, 0.9, -4.6), f: this.champ(this.large ? 4.4 : 3.0, 2.6, 11.5, 26, 64) }, 620, doux); this.o.sound("souffle"); await this.an.attend(640, true); }
  /** Raté : mes fanions se couchent. Rien ne part, et ceux des autres restent debout. */
  private async replie(c: Candidat) { this.conduit(); const q = this.camp[this.nous]; c.passe("appuie"); c.mine("surprise"); this.o.sound("rate"); this.dis("rate", c.g.position.clone().add(V(0, 2.1, 0))); void this.va(this.deFace(c, 0.55, 2.5, 0.8, 0.95), 420); await this.an.attend(620, true); this.o.sound("bois"); void this.an.joue(420, (k) => q.forEach((_, h) => this.couches.set(`${this.nous}-${h}`, k)), entre); void this.va(this.vueChoix(), 520); await this.an.attend(760, true); q.forEach((x) => { x.n = 0; }); this.couches.clear(); c.passe("appuie"); }
  /** Après un raté, on ne fait pas attendre : mes fanions se couchent et les cinq collines se découvrent ensemble, d'un seul plan. */
  private async vite(c: Candidat, l: Fait[], force: (e: Fait) => [number, number]) {
    this.conduit(); const q = this.camp[this.nous]; c.passe("appuie"); c.mine("surprise"); this.o.sound("rate"); this.dis("rate", c.g.position.clone().add(V(0, 2.1, 0))); void this.va(this.deFace(c, -0.6, 2.5, 0.8, 0.95), 320); await this.an.attend(560, true);
    this.o.sound("bois"); void this.an.joue(360, (k) => q.forEach((_, h) => this.couches.set(`${this.nous}-${h}`, k)), entre); void this.va({ p: V(0.9, 4.2, 6.2), c: V(0, 0.9, -4.6), f: this.champ(this.large ? 4.4 : 3.0, 2.6, 11.5, 26, 64) }, 480); await this.an.attend(440, true); q.forEach((x) => { x.n = 0; }); this.couches.clear(); this.decouvre = S.length; this.o.sound("tambour");
    for (const e of l) { const h = e.o ?? 0, s = S[h]!, f = force(e); for (const k of [0, 1] as const) { const n = f[k] > 0 ? MathUtils.clamp(Math.round(f[k] * 1.5), 1, 7) : 0; this.camp[k][h]!.t0 = Array.from({ length: n }, (_, i) => this.t + i * 0.03); this.camp[k][h]!.n = n; } await this.an.attend(110, true);
      if (e.k === "colline-nulle") continue; const g = e.t as 0 | 1; this.tenues[h] = g; this.onde(s.clone().add(V(0, 0.08, 0)), CAMPS[g]!, 5, 0.5); this.camp[(1 - g) as 0 | 1][h]!.n = 0; if (g === this.nous) this.dis("colline", s.clone().add(V(0, 1.6, 0)), e.n); this.o.sound(g === this.nous ? "sceau" : "coup"); }
    await this.an.attend(620, true); c.passe("appuie");
  }
  private async colline(e: Fait, force: [number, number], nous: 0 | 1) {
    const h = e.o ?? 0, s = S[h]!, L = this.large, t0 = this.t; this.conduit(); this.decouvre = h + 1; this.vu2 = h; for (const c of this.gens.values()) c.montre(c.g.position.z < s.z + 1.2); const dist = 3.6 + R[h]!; void this.va({ p: V(s.x * 0.72 + 0.5, s.y + 1.75, s.z + dist), c: V(s.x, s.y + 0.72, s.z), f: this.champ(R[h]! * (L ? 1.9 : 1.25), 1.35, dist, 24, 62) }, 340, doux);
    // la force de chaque camp, en fanions : au plus sept, au moins un s'il y a quelqu'un
    for (const c of [0, 1] as const) { const n = force[c] > 0 ? MathUtils.clamp(Math.round(force[c] * 1.5), 1, 7) : 0, q = this.camp[c][h]!; if (c !== nous || n > q.n) { const de = c === nous ? q.n : 0; for (let k = de; k < n; k++) q.t0[k] = t0 + 0.05 + (k - de) * 0.05; } q.n = n; } this.o.sound("tambour"); await this.an.attend(430, true);
    if (e.k === "colline-nulle") { if (force[0] || force[1]) this.o.sound("parade"); this.dis("colline-nulle", s.clone().add(V(0, 1.7, 0))); await this.an.attend(320, true); return; }
    const g = e.t as 0 | 1, p = (1 - g) as 0 | 1, ami = g === nous; if (this.camp[p][h]!.n) { void this.an.joue(300, (k) => this.couches.set(`${p}-${h}`, k), entre); this.fumee(s.clone().add(V(0, 0.2, 0)), 4, CRAIE, 0.7); } this.tenues[h] = g; this.o.sound(ami ? "sceau" : "coup"); this.onde(s.clone().add(V(0, 0.08, 0)), CAMPS[g]!, 6, 0.55); this.eclats(s.clone().add(V(0, 0.7, 0)), ami ? 16 : 6, 2.6, ami ? OR : LIN); if (ami) this.lumiere(s.clone().add(V(0, 1.2, 0.4)), 5, OR); this.dis(ami ? "colline" : "colline-eux", s.clone().add(V(0, 2.0, 0)), e.n); await this.an.joue(300, (k) => { this.montee[h] = k; }, sort); await this.an.attend(170, true);
  }
  /** La fin : on monte planter l'étendard sur la plus haute colline, au-dessus de la mer de brume. */
  private async victoire() {
    this.fini = "gagne"; const h = S[4]!, l = [...this.gens.values()], moi = this.moi; this.tenues = S.map(() => this.nous); this.montee = S.map((_, i) => (i === 4 ? 0 : 1)); for (const x of this.camp[1 - this.nous]!) x.n = 0; this.camp[this.nous].forEach((x, i) => { x.n = i < 2 ? 5 : 0; x.t0 = []; }); this.tenues[4] = null; this.couches.clear();
    for (const c of l) { const k = this.camarades.findIndex((s) => s.i === c.i); c.place(V(h.x + (c === moi ? 0 : k ? -0.78 : 0.78), h.y, h.z + (c === moi ? 0.55 : 0.1)), 0); c.sol = h.y; c.passe(c === moi ? "tient" : "salut"); } this.conduit(); if (this.libre) { this.cur.p.set(h.x - 2.4, h.y + 2.6, h.z + 5.4); this.cur.c.set(h.x, h.y + 1.0, h.z); this.cur.f = this.champ(1.4, 1.7, 5.6, 24, 64); this.coupe(); } const v = this.vueFin(0);
    this.o.sound("gong"); void this.va(v, 1900, doux); await this.an.attend(700, true); if (moi) { moi.passe("brandit"); moi.mine("joie"); } this.onde(h.clone().add(V(0, 0.1, 0.5)), OR, 9, 0.9); this.lumiere(h.clone().add(V(0, 2, 0.6)), 8, OR); this.fumee(h.clone().add(V(0, 0.1, 0.5)), 6, TERRE, 0.6); void this.confettis([CAMPS[this.nous]!, TURQUOISE, OR, LIN], h, 3); this.o.sound("victoire"); await this.an.joue(2300, () => {}, droit); for (const c of l) if (c !== moi) c.passe("fier");
  }
  protected override async arrive() { const v = this.vueChoix(); this.o.sound("voile"); for (const s of this.camarades) this.gens.get(s.i)?.mine("decide"); await this.plan({ p: V(3.4, 3.6, -13.2), c: V(0.2, 1.6, -8), f: this.champ(2.6, 2.2, 6) }, { p: V(2.4, 3.4, -6.5), c: V(-0.3, 0.9, 0.5) }, 1900, entre); await this.va(v, 1300); }
  protected override libere() { this.elan.detruit(); this.halo.detruit(); for (const h of this.lueurs) h.detruit(); for (const f of [this.fanions, this.etendards, this.lampions, this.voiles]) f.mesh.dispose(); }
}
