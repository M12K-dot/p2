import type { TroisView } from "@p2/pedagogy/client";
import { Color, Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { doux, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { BRAISE, BUT, CAGE, CIEL, CITRON, Tableau, filet } from "./cratere";
import { R, SceneCratere, rondSol, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const ATT = [V(-0.2, 0, 2.3), V(-3.1, 0, -0.3), V(2.9, 0, 0.2)], DEF = [V(0.5, 0, 0.7), V(-2.3, 0, -1.5), V(2.1, 0, -1.2)], MUR = [V(0, 0, BUT + 0.2), V(-0.95, 0, BUT + 0.3), V(0.95, 0, BUT + 0.3)], FOND = V(0, 1.5, BUT - CAGE.p * 0.6);
/**
 * Match 3 contre 3 : une vraie action, vue de haut en biais. Le ballon court d'un partenaire à l'autre, un rond de
 * lumière reste sous ceux qui l'ont touché ; quand les trois ronds brûlent, le but s'ouvre. En défense, on regarde
 * depuis son propre but.
 */
export class TroisScene extends SceneCratere<TroisView> {
  private tab = new Tableau(); private coup = { value: [0, 0, 0, 0] as [number, number, number, number] }; private creux = 0; private ronds: { m: Mesh; vif: { value: number } }[] = []; private porteur = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) { super(r, packs, m, o, "cratere"); const cage = this.piece(this.J.cage!, this.mat, { mobile: false }); cage.position.z = BUT; this.s.add(cage, filet(this.coup), ...this.tab.mailles); this.ronds = [0, 1, 2].map(() => { const vif = { value: 0.3 }, x = rondSol(this.temps, CITRON.clone(), vif, 0.46); this.s.add(x); return { m: x, vif }; }); this.pret(); }
  private equipe(k: number) { return this.m.seats.filter((s) => s.team === k).map((s) => s.i); }
  /** Où se tient chacun : le porteur au milieu, ses partenaires sur les ailes, et un vis-à-vis par attaquant. */
  private places3(w: TroisView, m = this.m): Map<number, Vector3> { const A = [w.ball, ...m.seats.filter((s) => s.team === w.side && s.i !== w.ball).map((s) => s.i)], B = m.seats.filter((s) => s.team !== w.side).map((s) => s.i); const e = this.large ? 1 : 0.56, q = (v: Vector3) => V(v.x * (Math.abs(v.x) > 1 ? e : 1), 0, v.z * (this.large || v.z > 0.5 ? 1 : 1.5)); return new Map([...A.map((i, k) => [i, q(ATT[k % 3]!)] as const), ...B.map((i, k) => [i, q(DEF[k % 3]!)] as const)]); }
  private camp(i: number): 0 | 1 { const me = this.m.me; return this.m.seats[i]!.team === (me === null ? 0 : this.m.seats[me]!.team) ? 0 : 1; }
  protected pose() {
    const w = this.w, pl = this.places3(w); this.porteur = w.ball; for (const [i, p] of pl) { const a = this.joueur(i, this.camp(i)); a.g.rotation.z = 0; a.place(p); const att = this.m.seats[i]!.team === w.side; a.vise.copy(ATT[0]!).setY(0.5); if (i === w.ball) a.vise.set(0, 1, BUT); a.face(a.vise, true); a.passe(i === w.ball ? "pret" : att ? "debout" : "marque"); }
    this.balle.visible = true; this.balle.position.copy(ATT[0]!).add(V(0.22, R, -0.34)); this.feu = w.ready ? 0.35 : 0; const t = this.m.me === null ? 0 : this.m.seats[this.m.me]!.team; this.tab.ecrit(w.goals[t as 0 | 1], w.goals[(1 - t) as 0 | 1], [Array.from({ length: w.need }, (_, k) => (w.side === t ? (k < w.chain.length ? 1 : -1) : -1)), Array.from({ length: w.need }, (_, k) => (w.side !== t ? (k < w.chain.length ? 1 : -1) : -1))]); this.rondes(w.chain);
  }
  private rondes(l: number[]) { this.ronds.forEach((r, k) => { const a = l[k] === undefined ? null : this.gens.get(l[k]!); r.m.visible = !!a; if (a) { ((r.m.material as unknown as { uniforms: { c: { value: Color } } }).uniforms.c.value).copy(a.camp ? CIEL : CITRON); r.m.userData.a = a; } }); }
  private get partenaires() { return this.m.me === null ? [] : this.equipe(this.w.side).filter((i) => this.w.role === "defense" || i !== this.m.me); }
  /** Porteur : mes partenaires, puis le but. Appui : sur place, puis la course. Défense : chaque attaquant, puis mon but. */
  protected points(): Point[] { const w = this.w, me = this.moi; if (!me || !w.role) return []; const but = (vu = true) => ({ p: V(0, 1.15, BUT + 0.05), r: 0.5, vu }); if (w.role === "appui") { const p = me.g.position, b = ATT[0]!; return [{ p: p.clone().lerp(b, 0.4).setY(0.9), r: 0.4 }, { p: V(p.x * 0.52, 0.5, p.z - 2.3), r: 0.44 }]; } return [...this.partenaires.map((i) => ({ p: this.gens.get(i)!.g.position.clone().setY(1.15), r: 0.4, doux: true })), but(w.role === "defense" || w.ready)]; }
  protected override choisi(pick: unknown) { const c = pick as { pass?: number; shoot?: boolean; act?: string; mark?: number; guard?: boolean } | null, l = this.partenaires; if (!c) return null; if (c.shoot || c.guard) return l.length; if (c.act) return c.act === "course" ? 1 : 0; const k = l.indexOf((c.pass ?? c.mark)!); return k < 0 ? null : k; }
  protected override get chaud() { const c = this.m.pick as { shoot?: boolean; act?: string } | null; return !!c?.shoot || c?.act === "course"; }
  protected override repos(a: Athlete) { a.passe(this.w.role === "defense" ? "marque" : this.w.role === "appui" ? "appelle" : "pret"); }
  protected override elan(a: Athlete) { const c = this.m.pick as { guard?: boolean; act?: string } | null; a.passe(this.w.role === "defense" ? (c?.guard ? "garde" : "marque") : c?.act === "course" ? "vise" : this.w.role === "appui" ? "appelle" : "vise"); }
  protected vue(): Camera {
    const L = this.large, f = this.champ.bind(this), w = this.w, d = w.role === "defense", P = this.accroche === null ? null : this.points()[this.accroche]?.p, me = this.moi?.g.position ?? V(0, 0, 2);
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const v = (P ?? V(0, 1, 0)).clone().sub(me).setY(0).normalize(), g = V(-v.z, 0, v.x); return { p: V().copy(me).addScaledVector(v, -2.2).addScaledVector(g, 0.95).setY(1.65), c: V().copy(me).addScaledVector(v, 2.4).setY(1.05), f: f(1.35, 1.3, 2.8) }; }
    const x = P ? P.x * 0.08 : 0; if (d) return L ? { p: V(3.3 + x, 4.3, -8.6), c: V(-0.2, 0.3, 0.1), f: f(4.3, 2.8, 9) } : { p: V(1.3 + x, 5.6, -7.6), c: V(0, 0, 0.2), f: 58 }; return L ? { p: V(-2.4 + x, 4.1, 8.3), c: V(0.1, 0.5, -1.1), f: f(4.4, 2.8, 9.4) } : { p: V(-0.5 + x, 4.9, 7.3), c: V(0, 0.2, -1), f: 54 };
  }
  protected override anime(dt: number, t: number) {
    this.coup.value[3] = this.creux; this.creux *= Math.exp(-dt * 5) * Math.cos(dt * 16); for (const r of this.ronds) { const a = r.m.userData.a as Athlete | undefined; if (a) r.m.position.set(a.g.position.x, 0.025, a.g.position.z); r.vif.value = this.w.ready ? 0.7 + 0.3 * Math.sin(t * 6) : 0.25; } if (this.enJeu) return; const P = this.accroche === null ? null : this.points()[this.accroche]?.p, me = this.moi; if (me && P) me.vise.lerp(P, 1 - Math.exp(-dt * 7)); const b = this.gens.get(this.porteur); if (b && this.ph !== "fin") { const q = b.g.rotation.y; this.balle.position.set(b.g.position.x + Math.sin(q) * 0.42 + Math.cos(q) * 0.16, R + 0.02 * Math.abs(Math.sin(t * 5)), b.g.position.z + Math.cos(q) * 0.42 - Math.sin(q) * 0.16); this.balle.rotation.x = Math.sin(t * 5) * 0.3; }
  }
  protected override libere() { this.tab.detruit(); }
  protected override ouvre() { this.lumiere(V(0, 4.6, -8.4), 22, CITRON); }
  /** La caméra court sur le côté de l'action. */
  private suit(a: Vector3, b: Vector3, ms: number) { const m = a.clone().lerp(b, 0.5), s = this.w.role === "defense" ? -1 : 1, l = a.distanceTo(b); return this.va({ p: V(m.x + 1.1 * s, 1.9, m.z + 3.4), c: V(m.x, 0.9, m.z - 0.4), f: this.champ(l * 0.5 + 0.6, 1.3, 3.7, 34, 64) }, ms); }

  protected async recit(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, me = this.m.me, n = next.world as TroisView, G = (i?: number) => (i === undefined ? undefined : this.gens.get(i)), b = this.balle, P = G(w.ball)!, D = this.m.seats.filter((s) => s.team !== w.side).map((s) => this.gens.get(s.i)!), e = ev.find((x) => ["passe", "passe-lancee", "interception", "controle-rate", "passe-ratee", "recupere", "but", "arret", "tir-rate", "temps"].includes(x.k)); for (const a of this.gens.values()) a.vise.copy(P.g.position).setY(0.8);
    const lp = ev.find((x) => x.s === me && x.k === "loupe"); if (lp && this.moi && e?.s !== me) { this.moi.passe("tete"); this.dis("rate", this.tete(this.moi)); this.auraVers = 0; }
    const pied = (q: Athlete) => V(q.g.position.x, R, q.g.position.z).lerp(V(P.g.position.x, R, P.g.position.z), 0.1);
    const frappe = async (vers: Vector3, k: number, c: Color) => { P.vise.copy(vers); await this.shoote(P, vers, 0.3); this.choc(b.position, k, c, "tir"); this.poussiere(P.g.position, 4); };
    if (!e) { await this.an.attend(500); return; }
    if (e.k === "but" || e.k === "arret") {
      // le tir de toute l'équipe : chaque partenaire qui pousse ajoute sa traîne
      const force = Math.min(1, (e.n ?? 1) / 4), wall = D.slice(0, 3); wall.forEach((a, k) => { a.passe("court"); void a.va(MUR[k]!.clone(), 5.4).then(() => { a.face(P.g.position, true); a.passe("garde"); }); }); void this.va({ p: V(0.5, 0.75, P.g.position.z + 2.9), c: V(0, 1.1, BUT), f: this.champ(1.6, 1.3, 3.2, 36, 62) }, 700); this.auraVers = w.side === (me === null ? 0 : this.m.seats[me]!.team) ? 1 : 0; this.o.sound("monte"); for (const i of this.equipe(w.side)) { const a = G(i); if (a && a !== P) { a.passe("court"); void a.va(V(a.g.position.x * 0.62, 0, a.g.position.z + 0.3), 3); } } await this.an.attend(560); this.feu = 0.6; const x = e.k === "but" ? 1.45 : 0.2, but = e.k === "but" ? V(x, 1.5, BUT - CAGE.p * 0.6) : V(x, 1.35, BUT + 0.75); await frappe(but, 0.5 + 0.5 * force, BRAISE); this.feu = 1; const c0 = this.cur.p.clone();
      await this.vole(but, { ms: 560, haut: 0.25, courbe: 0.3, feu: 1, lent: [0.28, 420], suit: (_p, k) => { if (this.libre) { const s = doux(Math.min(1, k * 1.25)); this.cur.p.lerpVectors(c0, V(-0.9, 1.05, BUT + 3.4), s); this.cur.c.lerp(V(but.x * 0.6, 1.2, BUT), 0.1); } } });
      if (e.k === "but") { wall.forEach((a, k) => { a.passe("plonge"); void this.an.joue(300, (q) => { a.g.rotation.z = (k === 2 ? -1 : 1) * 1.1 * q; }, sort); }); this.coup.value = [but.x, but.y, but.z - BUT, 0]; this.creux = 0.55; this.o.sound("but"); this.choc(but, 1, BRAISE, "but"); this.voile(1, 0.5, 0.15, 0.3); this.dis("but", FOND.clone().add(V(0, 1.1, 1))); this.tab.eclat.value = 3; const t = me === null ? 0 : this.m.seats[me]!.team; this.tab.ecrit(n.goals[t as 0 | 1], n.goals[(1 - t) as 0 | 1]); void this.an.joue(800, (k) => { this.tab.eclat.value = 3 - 2 * k; }); this.o.sound("foule"); await this.an.attend(520, true); this.feu = 0; for (const a of wall) { a.g.rotation.z = 0; a.passe("tete"); } for (const i of this.equipe(w.side)) G(i)?.passe("sacre"); await this.portrait(P, 1100, { q: 0.4, d: 2.9, l: 1 }); }
      else { const K = G(e.s) ?? wall[0]!; K.g.position.x = 0.1; K.passe("heurte"); this.feu = 0; this.choc(but, 0.9, CIEL); this.voile(0.5, 0.8, 1, 0.2); this.dis(e.s === me ? "stoppe" : "arret", this.tete(K)); await this.vole(V(0.8, R, BUT + 2.2), { ms: 560, haut: 0.9, c: CIEL }); K.passe("poing"); P.passe("tete"); await this.portrait(K, 900, { q: 0.3, d: 2.7 }); }
    } else if (["passe", "passe-lancee", "interception", "controle-rate"].includes(e.k)) {
      const C = G(e.o)!, K = e.k === "interception" ? G(e.s)! : null, course = e.k === "passe-lancee", but = course ? V(C.g.position.x * 0.75, 0, C.g.position.z - 1.2) : C.g.position.clone(); C.vise.copy(P.g.position).setY(0.4); C.passe("appelle"); void this.suit(P.g.position, but, 460); await this.an.attend(260); if (course) { C.passe("court"); void C.va(but, 4.6); } const vers = V(but.x, R, but.z).lerp(V(P.g.position.x, R, P.g.position.z), K ? 0.3 : 0.07); if (K) { K.passe("court"); void K.va(V(vers.x, 0, vers.z - 0.1), 5); }
      await frappe(vers, 0.35, P.camp ? CIEL : CITRON); await this.vole(vers, { ms: K ? 440 : 520, haut: 0.35, courbe: 0.25, c: P.camp ? CIEL : CITRON, lent: [0.45, 200] });
      if (K) { K.face(P.g.position, true); K.passe("frappe"); this.choc(vers, 0.7, K.camp ? CIEL : CITRON); this.dis("interception", this.tete(K)); if (K === this.moi) this.auraVers = 1; C.passe("tete"); await this.an.attend(240, true); K.passe("poing"); await this.an.attend(620); this.porteur = e.s!; }
      else if (e.k === "controle-rate") { this.o.sound("rate"); this.dis("rate", this.tete(C)); C.passe("glisse"); this.poussiere(C.g.position, 5); await this.vole(vers.clone().add(V(0.5, 0, 0.3)), { ms: 380, haut: 0.5 }); await this.an.attend(500); C.passe("debout"); this.porteur = e.o!; }
      else { C.passe("frappe"); this.choc(vers, course ? 0.6 : 0.35, CITRON, "toucher"); this.dis(course ? "feu" : "passe", this.tete(C)); this.rondes(n.chain); this.porteur = e.o!; await this.an.attend(460); if (ev.some((x) => x.k === "tir-ouvert")) { this.o.sound("gong"); this.dis("ouvert", V(0, 2.6, BUT)); this.voile(0.8, 1, 0.2, 0.2); for (const r of this.ronds) this.onde(r.m.position.clone().setY(0.03), CITRON, 6); void this.va({ p: V(0.6, 2.4, 5.4), c: V(0, 1, BUT), f: 54 }, 700); this.lumiere(V(0, 1.6, BUT), 26, CITRON); await this.an.attend(740, true); } }
    } else {
      void this.va({ p: V(P.g.position.x + 1.4, 1.3, P.g.position.z + 2.4), c: V(P.g.position.x, 0.9, P.g.position.z), f: this.champ(1, 1.05, 2.7, 32, 60) }, 520); const rec = ev.find((x) => x.k === "recupere"); await this.rate(P, { chute: e.k !== "temps" && P.camp === 0, ms: 520 }); const K = G(rec?.s); if (K) { K.passe("court"); await K.va(V(b.position.x + 0.3, 0, b.position.z - 0.35), 5.4); this.choc(b.position, 0.4, K.camp ? CIEL : CITRON, "toucher"); this.dis("recupere", this.tete(K)); K.passe("poing"); this.porteur = rec!.s!; await this.an.attend(500); }
    }
    if (ev.some((x) => x.k === "fin")) return; for (const a of this.gens.values()) a.g.rotation.z = 0; this.m = next; const v = this.vue(), pl = this.places3(n, next); void this.va(v, 760); this.porteur = n.ball; this.rondes(n.chain); const q = pl.get(n.ball)!; this.balle.visible = true; void this.an.joue(700, (k) => { b.position.lerp(V(q.x + 0.2, R, q.z - 0.34), k * 0.3); b.rotation.x -= 0.2; }); await this.rejoint([...pl].map(([i, p]) => [G(i), p, i === n.ball ? V(0, 0, BUT) : ATT[0]!]), 5.2);
  }
  protected override podium() { return { p: V(0, 0, 0.8), cap: 0.1 }; }
}
