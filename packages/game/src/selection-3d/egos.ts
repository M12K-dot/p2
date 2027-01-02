import type { EgosView } from "@p2/pedagogy/client";
import { Group, type Mesh, type MeshStandardMaterial, type Vector3 } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { BRAISE, CHAUX, CIEL, CITRON } from "./cratere";
import { SceneCratere, faitFace, lance, rondSol, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const MOI = V(-0.34, 0, 1.75), LUI = V(0.4, 0, -1.75);
/** L'ego de quelqu'un : un cristal au-dessus de lui, et des éclats qui tournent autour, un par dixième. */
type Ego = { g: Group; coeur: Mesh; eclats: Mesh[]; mat: MeshStandardMaterial; v: number; vu: number };
/**
 * Duel des Égos : deux joueurs, deux cristaux. Je prends une de mes tablettes et je la pousse vers l'autre ; la
 * sienne tombe devant moi. Qui tient renvoie la tablette ; qui rate voit son cristal perdre des éclats.
 */
export class EgosScene extends SceneCratere<EgosView> {
  private egos: [Ego, Ego]; private main: Mesh[] = []; private piege: Mesh; private sien: Mesh;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "arene"); const ego = (k: number): Ego => { const g = new Group(), c = (k ? CIEL : CITRON).clone().multiplyScalar(0.42), mat = this.matiere({ couleurs: [c, c, c, c] }), coeur = this.piece(this.O.ego!, mat, { ombre: false }), eclats = Array.from({ length: 10 }, () => { const x = this.piece(this.O.tesson!, mat, { ombre: false }); g.add(x); return x; }); coeur.scale.setScalar(0.8); g.add(coeur); this.s.add(g); return { g, coeur, eclats, mat, v: 100, vu: 100 }; }; this.egos = [ego(0), ego(1)];
    const carte = (k: number) => { const c = (k ? CIEL : CITRON).clone().multiplyScalar(0.7), x = this.piece(this.O.carte!, this.matiere({ couleurs: [c, c, c, c] })); this.s.add(x); return x; }; this.main = [0, 1, 2, 3].map(() => carte(0)); this.sien = carte(1); this.piege = this.sien; for (const [p, c] of [[MOI, CITRON], [LUI, CIEL]] as const) { const x = rondSol(this.temps, c.clone(), { value: 0.3 }, 0.8); x.position.set(p.x, 0.025, p.z); this.s.add(x); } this.pret();
  }
  private get duo(): [number, number] | null { const w = this.w, a = this.m.me ?? 0, b = w.players[a]?.rival; return b === undefined ? null : [a, b]; }
  protected pose() {
    const w = this.w, d = this.duo; if (!d) return; this.seuls(d); d.forEach((i, k) => { const a = this.joueur(i, k as 0 | 1); a.g.rotation.z = 0; a.place(k ? LUI : MOI, k ? 0 : Math.PI); a.vise.copy(k ? MOI : LUI).setY(1.5); a.passe("pret"); this.egos[k]!.v = this.egos[k]!.vu = w.players[i]!.ego; }); this.auraC.value.copy(CITRON);
    this.piege.visible = !!w.trap && this.m.me !== null; this.piege.position.set(0.5, 1.0, 0.3); this.piege.rotation.set(0, 0, 0); this.piege.scale.setScalar(1 + 0.22 * ((w.trap?.stake ?? 1) - 1)); this.range2();
  }
  private get offre() { const w = this.w; return w.phase === "forte" ? w.offer.length : w.phase === "echange" ? w.hand.length : 0; }
  /** Mes tablettes, en éventail devant moi, à hauteur de hanche. */
  private ou(i: number) { const n = Math.max(1, this.offre), e = this.large ? 0.38 : 0.3, x = (i - (n - 1) / 2) * e; return V((this.large ? -0.1 : 0.19) + x, (this.large ? 0.97 : this.w.phase === "forte" ? 0.62 : 0.92) - Math.abs(x) * 0.05, MOI.z + (this.large ? 0.85 : 1.35) + Math.abs(x) * 0.1); }
  private range2() { const w = this.w; this.main.forEach((c, i) => { c.visible = this.m.me !== null && i < this.offre && (w.phase === "forte" || w.hand[i]!.uses > 0); c.position.copy(this.ou(i)); c.scale.setScalar(this.large ? 0.6 : 0.54); }); }
  protected points(): Point[] { const w = this.w; if (this.m.me === null || !this.offre) return []; return Array.from({ length: this.offre }, (_, i) => ({ p: this.ou(i).add(V(0, 0.02, 0.06)), r: this.large ? 0.24 : 0.18, nu: true, vu: w.phase === "forte" || w.hand[i]!.uses > 0 })); }
  protected override choisi(pick: unknown) { const c = pick as { forte?: number; impose?: number } | null; return c?.impose ?? c?.forte ?? null; }
  private get mise() { return (this.m.pick as { mise?: number } | null)?.mise ?? 1; }
  protected override get chaud() { return this.mise >= 3; }
  protected override elan(a: Athlete) { a.passe("garde"); }
  protected vue(): Camera { const L = this.large, f = this.champ.bind(this), k = this.viseur?.force ?? 0; if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(1.5, 1.55, 3.9), c: V(-0.15, 1.2, -0.4), f: f(1.4, 1.35, 3.4) }; return L ? { p: V(0.9, 1.85, 5.9 - k * 0.3), c: V(0, 1.45, -1), f: f(2.7, 1.9, 6.6) } : { p: V(0.3, 1.9, 6.3 - k * 0.3), c: V(0.04, 1.15, -0.6), f: f(1.25, 2.5, 6.4) }; }
  protected override anime(dt: number, t: number) {
    this.egos.forEach((e, k) => { const a = this.duo ? this.gens.get(this.duo[k as 0 | 1]!) : undefined; if (!a) { e.g.visible = false; return; } e.g.visible = true; e.vu += (e.v - e.vu) * (1 - Math.exp(-dt * 6)); const p = a.g.position, q = e.vu / 100; e.g.position.set(p.x, 2.5 + 0.05 * Math.sin(t * 1.7 + k * 2), p.z - 0.1); e.coeur.rotation.y = t * 0.7 * (k ? -1 : 1); e.coeur.scale.setScalar(Math.max(0.01, 0.36 + 0.3 * q)); e.coeur.visible = e.vu > 0.5; e.eclats.forEach((x, i) => { const on = e.vu > i * 10 + 1, r = on ? 1 : 0.001, s = x.scale.x + (r - x.scale.x) * (1 - Math.exp(-dt * 9)), b = (i / 10) * 6.283 + t * 0.9 * (k ? -1 : 1); x.scale.setScalar(s); x.position.set(Math.cos(b) * 0.36, 0.05 * Math.sin(t * 2 + i), Math.sin(b) * 0.36); x.rotation.y = -b; }); });
    if (this.enJeu || this.ph === "fin") { for (const c of this.main) c.visible = this.enJeu && c.userData.part === true; return; } this.main.forEach((c, i) => { const v = this.accroche === i ? 1 : 0, q = this.viseur && v ? this.viseur.force : 0, b = this.ou(i).add(V(0, 0.12 * v + 0.25 * q + 0.012 * Math.sin(t * 2.2 + i), -0.45 * q)); c.position.lerp(b, 1 - Math.exp(-dt * 12)); faitFace(c, this.cam); c.rotation.x = -0.12; c.rotation.z = Math.sin(t * 1.4 + i) * 0.02; });
    if (this.piege.visible) { this.piege.position.y = 1.05 + 0.03 * Math.sin(t * 2); faitFace(this.piege, this.cam); }
  }
  protected override depart() { return { p: V(-12, 5, 8), c: V(0, -0.5, 0) }; }
  protected override relais(): Partial<Camera> { return { p: V(3.9, 1.3, -0.2), c: V(0, 1.7, 0) }; }
  /** Le cristal de `k` perd des éclats. */
  private perd(k: 0 | 1, n: number) { const e = this.egos[k]; e.v = Math.max(0, e.v - n); const p = e.g.position.clone(); this.volent(p, 3 + n / 4, [this.O.tesson!], e.mat); this.lumiere(p, 20, k ? CIEL : CITRON); this.o.sound("brise"); this.dis("nombre", p.clone().add(V(0, 0.5, 0)), -n); }
  /** Une tablette va de l'un à l'autre ; `mise` : sa taille et son élan. */
  private async pousse(c: Mesh, de: Vector3, a: Vector3, mise: number, ms = 520) { const h = lance(de, a, 0.5); c.visible = true; c.userData.part = true; await this.an.joue(ms, (k) => { h(k, c.position); c.rotation.y += 0.34; c.scale.setScalar(1 + 0.22 * (mise - 1)); if (Math.floor(k * 30) % 2 === 0) this.jette({ p: c.position.clone(), v: V(), vie: 0.3, taille: 0.16, c: mise > 2 ? BRAISE : CHAUX, sorte: 5 }); }, entre); }

  protected async recit(ev: SceneEvent[]) {
    const d = this.duo; if (!d) return; const [i0, i1] = d, A = this.gens.get(i0)!, B = this.gens.get(i1)!, f = this.champ.bind(this), moi = this.m.me !== null, W = this.w; for (const c of this.main) c.userData.part = false;
    if (ev.some((e) => e.k === "forte")) { // chacun lève sa matière forte, puis elles se croisent
      const c = this.main[0]!; void this.va({ p: V(3.4, 1.4, 0.2), c: V(0, 1.4, 0), f: f(2.5, 1.5, 3.6) }, 700); this.o.sound("monte"); A.passe("appelle"); B.passe("appelle"); this.auraVers = 1; c.position.set(0.3, 2.1, 1.3); this.sien.position.set(-0.3, 2.1, -1.3); c.visible = this.sien.visible = true; c.userData.part = true; c.scale.setScalar(0.01); this.sien.scale.setScalar(0.01); await this.an.joue(420, (k) => { c.scale.setScalar(k); this.sien.scale.setScalar(k); c.rotation.y = this.sien.rotation.y = (1 - k) * 6; }, sort); this.dis("nombre", this.tete(A), 1); A.passe("lance"); B.passe("lance"); await this.an.attend(200); this.choc(V(0, 1.5, 0), 0.6, CHAUX, "feu"); await Promise.all([this.pousse(c, c.position.clone(), V(0.1, 1.2, -1.1), 2), this.pousse(this.sien, this.sien.position.clone(), V(-0.1, 1.2, 1.1), 2)]); await this.an.attend(300); return; }
    // ce que je subis, puis ce qu'il subit : la tablette frappe, on la tient ou on la prend
    for (const k of [0, 1] as const) {
      const V0 = k ? B : A, O = k ? A : B, iv = d[k], tient = ev.find((e) => e.k === "tient" && e.s === iv), pris = ev.find((e) => e.k === "touche" && e.o === iv), rien = ev.find((e) => e.k === "rate" && e.s === iv); if (!tient && !pris && !rien) continue; const s = k ? 1 : -1, c = k ? this.main[0]! : this.sien, mise = (tient ?? pris)?.t ?? (k ? 1 : W.trap?.stake ?? 1), de = V(O.g.position.x, 1.3, O.g.position.z + s * -0.5), a = V(V0.g.position.x, 1.2, V0.g.position.z + s * 0.62); c.scale.setScalar(1);
      void this.va(k && moi ? { p: V(-1.25, 1.55, 3.7), c: V(0.1, 1.25, -1.6), f: f(1.3, 1.3, 3.6) } : { p: V(1.55, 1.3, 3.5), c: V(-0.1, 1.3, 0.5), f: f(1.25, 1.2, 2.8) }, 460); O.passe("lance"); V0.passe("garde"); if (rien) { await this.an.attend(200); await this.rate(V0, { ms: 520 }); O.passe("tete"); c.visible = false; continue; } this.o.sound(mise > 2 ? "feu" : "monte"); await this.an.attend(190); await this.pousse(c, de, a, mise);
      if (tient) { V0.passe("heurte"); if (!k && moi) this.auraVers = 1; this.an.ralentit(0.25, 300); await this.an.attend(130); this.choc(a, 0.55 + 0.15 * mise, k ? CIEL : CITRON); this.dis("repousse", this.tete(V0)); void this.va({ c: V(0, 1.7, O.g.position.z * 0.8) }, 420); await this.pousse(c, a, this.egos[1 - k as 0 | 1].g.position.clone(), mise, 380); c.visible = false; c.userData.part = false; this.choc(this.egos[(1 - k) as 0 | 1].g.position, 0.8, BRAISE); this.perd((1 - k) as 0 | 1, tient.n ?? 0); O.passe("recule"); if (ev.some((e) => e.k === "percee" && e.s === iv)) { this.dis("percee", this.tete(O, 2.9)); this.volent(a, 6, [this.O.tesson!], this.mat); } await this.an.attend(560, true); }
      else { this.an.ralentit(0.3, 260); this.choc(a, 0.5 + 0.18 * mise, BRAISE); this.voile(1, 0.3, 0.1, k ? 0.1 : 0.24); V0.passe("recule"); V0.humeur = "surpris"; c.visible = false; c.userData.part = false; this.perd(k, pris!.n ?? 0); const z = V0.g.position.z; void this.an.joue(320, (q) => { V0.g.position.z = z - s * 0.35 * q; }, sort); this.poussiere(V0.g.position, 6); this.dis("touche", this.tete(V0)); O.passe("poing"); await this.an.attend(640, true); V0.humeur = null; }
    }
    const br = ev.find((e) => e.k === "brise" && d.includes(e.o!)); if (br) { const k = br.o === i0 ? 0 : 1, e = this.egos[k as 0 | 1]; e.v = 0; const p = e.g.position.clone(); void this.plan({ p: V(p.x + 1.8, 1.7, p.z + 2.4), c: p.clone().add(V(0, -0.4, 0)), f: f(1.2, 1.2, 3) }, {}, 300); await this.an.attend(160); this.an.ralentit(0.2, 500); this.choc(p, 1, k ? CIEL : CITRON, "brise"); this.volent(p, 22, [this.O.tesson!], e.mat); this.dis("brise", p.clone().add(V(0, 0.5, 0))); (k ? B : A).passe("tete"); (k ? A : B).passe("sacre"); this.voile(1, 1, 1, 0.3); await this.an.attend(900, true); }

  }
  protected override async bilan(g: boolean, next: SceneModel) { for (const c of [...this.main, this.sien]) c.visible = false; await super.bilan(g, next); }
}
