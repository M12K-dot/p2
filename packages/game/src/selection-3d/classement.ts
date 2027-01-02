import type { ClassementView } from "@p2/pedagogy/client";
import { Group, type Mesh } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { droit, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { Ampoules, BRAISE, CHAUX, CIEL, CITRON, LAVE } from "./cratere";
import { SceneCratere, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const H = 0.5, PROF = 1.08, BAS = 3.4;
/** Le dessus de la marche numéro `k`, comptée depuis la mienne : au-dessus, c'est plus haut et plus loin. */
type Marche = { g: Group; num: Ampoules; plaque: Mesh; rang: number };
/**
 * Classement des Égos : une échelle de géant taillée dans la roche, une marche par rang. On voit de dos les trois
 * marches au-dessus de soi ; défier quelqu'un, c'est sauter sur sa marche et le pousser d'un coup d'épaule.
 */
export class ClassementScene extends SceneCratere<ClassementView> {
  private marches: Marche[] = []; private arche: Mesh; private base = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "cratere"); const n = r.r.niveau === "legere" ? 6 : 8, teinte = CITRON.clone().multiplyScalar(0.6); for (let i = 0; i < n; i++) { const g = new Group(), num = new Ampoules(16, 9), plaque = num.plaque(0.6), mat = this.matiere({ couleurs: [teinte, teinte, teinte, teinte] }), b = this.piece(this.O.marche!, mat, { mobile: false, reflet: r.r.niveau === "haute" }); plaque.position.set(0, -0.26, 0.545); g.add(b, plaque); this.s.add(g); this.marches.push({ g, num, plaque, rang: -1 }); }
    this.arche = this.piece(this.O.arche!, this.mat, { mobile: false }); this.arche.scale.setScalar(0.95); this.s.add(this.arche); this.pret();
  }
  /** Le rang (0 : premier) montré sur la marche d'indice `k` : la mienne est la deuxième en partant du bas. */
  private get premier() { const n = this.w.order.length, moi = this.w.mine ?? Math.floor(n / 2); return Math.max(0, Math.min(n - 1, moi + 1) - (this.marches.length - 1)); }
  private ou(rang: number) { const k = this.base - rang; return V(0, 0.08 + k * H, BAS - k * PROF); }
  private ecrit(m: Marche, rang: number) { const t = String(rang + 1), c = m.num, haut = rang < this.w.cut; c.efface(); c.texte(t, Math.round((16 - c.largeur(t, 1)) / 2), 1, 1, rang === this.w.mine ? [255, 240, 200] : haut ? [224, 255, 70] : [110, 210, 255]); c.montre(); }
  protected pose() {
    const w = this.w, n = w.order.length, me = this.m.me, a = this.premier; this.base = Math.min(n - 1, a + this.marches.length - 1); this.marches.forEach((m, i) => { const rang = a + i; m.rang = rang < n ? rang : -1; m.g.visible = rang < n; if (rang >= n) return; m.g.position.copy(this.ou(rang)); this.ecrit(m, rang); }); const q = this.ou(w.cut - 1); this.arche.visible = w.cut - 1 >= a && w.cut - 1 <= this.base; this.arche.position.set(0, q.y - 0.02, q.z + 0.1);
    const mine = w.mine, vus = this.choisis([me, ...w.order.filter((_, r) => r >= a && r <= this.base).sort((x, y) => Math.abs(w.order.indexOf(x) - (mine ?? 3)) - Math.abs(w.order.indexOf(y) - (mine ?? 3)))], this.r.r.niveau === "moyenne" ? 5 : this.r.r.agents); this.seuls(vus); for (const i of vus) { const r = w.order.indexOf(i), x = this.joueur(i, i === me ? 0 : 1, i !== me && mine !== null && Math.abs(r - mine) > 2), p = this.ou(r); x.g.rotation.z = 0; x.place(p.clone().setX(this.ecart(r)), i === me ? Math.PI : 0.05); x.vise.copy(p).add(i === me ? V(0, 2.4, -3) : V(0, 1.2, 4)); x.passe(i === me ? "pret" : r % 3 === 0 ? "bras" : r % 3 === 1 ? "debout" : "marque"); }
  }
  private ecart(rang: number) { return rang === this.w.mine ? 0 : (rang % 2 ? 0.32 : -0.32) * (this.large ? 1.4 : 1); }
  /** Une, deux, trois marches plus haut, puis la mienne. */
  protected points(): Point[] { const w = this.w; if (w.mine === null || !this.moi) return []; return [...w.reach.map((d) => ({ p: this.ou(w.mine! - d).setX(this.ecart(w.mine! - d)).add(V(0, 0.5, 0.35)).setX(d === 1 ? (this.large ? -1.12 : -0.78) : this.large ? 1 : 0.86), r: 0.34, doux: true })), { p: this.ou(w.mine).add(V(this.large ? 1.3 : 0.62, this.large ? 0.8 : 0.35, 0.3)), r: this.large ? 0.34 : 0.27, doux: true }]; }
  protected override choisi(pick: unknown) { const c = pick as { defi?: number; garde?: boolean } | null; if (!c) return null; if (c.garde) return this.w.reach.length; const k = this.w.reach.indexOf(c.defi!); return k < 0 ? null : k; }
  protected override get chaud() { return ((this.m.pick as { defi?: number } | null)?.defi ?? 0) > 1; }
  protected override elan(a: Athlete) { a.passe((this.m.pick as { garde?: boolean } | null)?.garde ? "garde" : "vise"); }
  protected vue(): Camera { const L = this.large, f = this.champ.bind(this), P = this.accroche === null ? null : this.points()[this.accroche]?.p, me = this.moi?.g.position ?? this.ou(Math.max(0, this.base - 2)); if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(1.5, me.y + 1.35, me.z + 2.3), c: V(-0.1, me.y + 1.5, me.z - 1.2), f: f(1.25, 1.35, 2.8) }; const k = P ? (P.y - me.y) * 0.06 : 0; return L ? { p: V(2.1, me.y + 2.0 + k, me.z + 4.2), c: V(0.2, me.y + 1.35 + k, me.z - 1.6), f: f(2.9, 2.15, 6.3) } : { p: V(0.95, me.y + 2.5 + k, me.z + 5), c: V(0.05, me.y + 1.55 + k, me.z - 1.4), f: f(1.4, 2.75, 6.7) }; }
  protected override anime(_dt: number, t: number) { const w = this.w; for (const m of this.marches) if (m.rang >= 0) m.num.eclat.value = m.rang === w.mine ? 1.2 + 0.5 * Math.sin(t * 4) : 1; if (this.enJeu) return; const P = this.accroche === null ? null : this.points()[this.accroche]?.p; if (P && this.moi && this.ph !== "fin") this.moi.vise.lerp(P, 0.15); }
  protected override libere() { for (const m of this.marches) { m.num.libere(); m.plaque.geometry.dispose(); } }
  protected override sol(x: number, z: number) { if (Math.abs(x) > 1.25) return super.sol(x, z); const k = Math.round((BAS - z) / PROF); return k >= 0 && k < this.marches.length ? 0.08 + k * H : super.sol(x, z); }
  protected override depart() { return { p: V(-9, 8.5, -9), c: V(0, 3, -4) }; }
  protected override relais(): Partial<Camera> { return { p: V(-3.2, 5.4, -1.6), c: V(0, 3.4, -3.4) }; }
  protected override podium() { const r = this.w.mine ?? 0; return { p: this.ou(Math.max(this.premier, Math.min(this.base, r))), cap: 0.1 }; }

  /** Sauter de marche en marche jusqu'à `p`. */
  private async bondit(a: Athlete, p: ReturnType<typeof V>, n: number) { const d = a.g.position.clone(), h = lance(d, p, 0.9 + 0.3 * n); a.face(p); a.passe("saute"); await this.an.attend(170); this.o.sound("pas"); this.poussiere(d, 4); let lent = false; await this.an.joue(430 + 90 * n, (k) => { h(k, a.g.position); if (k > 0.55 && !lent) { lent = true; this.an.ralentit(0.35, 260); } this.jette({ p: a.g.position.clone().add(V(0, 0.6, 0)), v: V(), vie: 0.25, taille: 0.16, c: a === this.moi ? CITRON : CIEL, sorte: 5 }); }, droit); }
  protected async recit(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, n = next.world as ClassementView, me = this.m.me, f = this.champ.bind(this), at = (i: number) => w.order.indexOf(i); const beats = ev.filter((e) => ["depasse", "repousse", "devance", "defi-rate", "tient", "loupe"].includes(e.k) && this.gens.has(e.s!)).sort((a, b) => Number(b.s === me || b.o === me) - Number(a.s === me || a.o === me)).filter((e, i, l) => i === 0 || e.s === me || e.o === me || (l[0]!.s !== me && l[0]!.o !== me)).slice(0, 2);
    for (const e of beats) {
      const A = this.gens.get(e.s!)!, O = e.o === undefined ? undefined : this.gens.get(e.o), p = A.g.position.clone(), moi = e.s === me, c = moi ? CITRON : CIEL; if (moi) this.auraVers = 1;
      if (e.k === "loupe") { void this.va({ p: V(p.x + 1.6, p.y + 1.3, p.z + 2.2), c: p.clone().add(V(0, 1, 0)), f: f(0.95, 1.05, 2.6) }, 400); await this.rate(A, { ms: 620 }); continue; }
      if (e.k === "tient") { void this.va({ p: V(p.x + 1.4, p.y + 1.1, p.z + 2.4), c: p.clone().add(V(0, 1.15, 0)), f: f(1, 1.1, 2.7) }, 480); A.face(p.clone().add(V(0, 0, 3)), true); A.passe("garde"); await this.an.attend(360); this.choc(p.clone().add(V(0, 0.9, 0.5)), 0.6, c); this.onde(p.clone().add(V(0, 0.04, 0)), c, 7); this.dis("rang", this.tete(A), at(e.s!) + 1); A.passe("defie"); await this.an.attend(560, true); continue; }
      if (!O) continue; const q = O.g.position.clone(), haut = at(e.s!) - at(e.o!), bord = V(q.x * 0.4, q.y, q.z + 0.34); O.face(p); O.passe("marque"); void this.va({ p: V(2.5, (p.y + q.y) / 2 + 1.2, (p.z + q.z) / 2 + 2.3), c: V(0, (p.y + q.y) / 2 + 1.0, (p.z + q.z) / 2), f: f(1.3 + 0.3 * haut, 1.3 + 0.2 * haut, 3.3) }, 480); await this.an.attend(260);
      if (e.k === "defi-rate") { A.passe("saute"); await this.an.attend(200); await this.rate(A, { chute: true, ms: 480 }); O.passe("defie"); await this.an.attend(260); continue; }
      await this.bondit(A, bord, haut); A.passe("heurte"); await this.an.attend(140); const x = bord.clone().add(V(0, 1.15, -0.2));
      if (e.k === "depasse") { this.choc(x, 1, BRAISE, "impact"); this.voile(1, 0.6, 0.2, 0.24); O.passe("recule"); O.humeur = "surpris"; this.dis("depasse", this.tete(A, 2.1), e.n); const r = p.clone().setX(0.4); void this.bondit(O, r, 1).then(() => { O.passe("tete"); O.humeur = null; this.poussiere(r, 5); }); await this.an.attend(360, true); void this.va({ p: V(1.3, q.y + 1.0, q.z + 2.3), c: q.clone().add(V(0, 1.25, 0)), f: f(0.95, 1.05, 2.5) }, 560); A.face(q.clone().add(V(0, 0, 4))); A.passe("sacre"); this.o.sound("foule"); this.lumiere(q.clone().add(V(0, 0.2, 0.5)), 18, c); await this.an.attend(840); }
      else { O.passe("heurte"); this.choc(x, 0.8, e.o === me ? CITRON : CHAUX); this.dis(e.k === "devance" ? "gene" : "repousse", this.tete(O)); A.passe("recule"); const h = lance(A.g.position.clone(), p, 0.5); await this.an.joue(420, (k) => { h(k, A.g.position); }, droit); A.passe("garde"); this.poussiere(p, 5); O.passe("poing"); if (moi) { this.auraVers = 1; for (let i = 0; i < 6; i++) this.jette({ p: p.clone().add(V(this.rnd(-0.4, 0.4), 0.05, this.rnd(-0.3, 0.3))), v: V(0, 1.6, 0), vie: 0.6, taille: 0.05, c: LAVE, sorte: 0 }); } await this.an.attend(460); }
    }
    if (ev.some((e) => e.k === "themes")) { this.o.sound("gong"); this.secoue(0.4); for (const m of this.marches) { void this.an.joue(500, (k) => { m.plaque.rotation.x = Math.sin(k * Math.PI) * 1.4; }, sort); } await this.an.attend(520); }
    // mon rang a changé sans moi : on le dit d'un regard
    if (me !== null && n.mine !== null && w.mine !== null && n.mine !== w.mine && !beats.some((e) => e.k === "depasse" && (e.s === me || e.o === me)) && this.moi) { this.dis("rang", this.tete(this.moi), n.mine + 1); await this.an.attend(600); }
  }
}
