import type { sceaux } from "@p2/pedagogy/client";
import { Color, Euler, MathUtils, Quaternion, Vector3 } from "three";
import { LIEUX } from "../academie-des-sceaux/decor";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { doux, droit, entre } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V } from "../trois-d/scene";
import type { Exorciste } from "./eleve";
import { disque } from "./lumieres";
import { Lampes, ModeScene, type Cadre, type PacksMode, type Point } from "./mode";
import { DECOR_CARTES } from "./lieux";
import { CENDRE } from "./salle";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.MissionsView;
/** Du calme au danger : un rang, une couleur. */
const RANG = [new Color(0.42, 0.95, 0.3), new Color(1, 0.85, 0.25), new Color(1, 0.42, 0.14), new Color(1, 0.16, 0.5)], OR = new Color(1, 0.78, 0.4), Y = 0.96, Z = 1.3, Q = new Quaternion(), E = new Euler(), P = new Vector3();
/**
 * Missions d'exorcisme. La ville est posée sur une table : chaque lieu en danger porte ses nœuds de brume, et un cercle qui se vide
 * avant qu'il déborde. On frotte un lieu, les mains défont le nœud ; le dernier parti, ses fenêtres se rallument.
 */
export class MissionsScene extends ModeScene<Vue> {
  private noeuds: Lampes; private cercles: ReturnType<typeof disque>[]; private defait = -1; private defaitK = 0; private calme2: number[] = []; private souffle2 = 0; private nombre: number[] = [];
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) {
    super(r, packs, m, o, DECOR_CARTES); this.noeuds = new Lampes(packs.jeu.geo.noeud!, 48); this.s.add(this.noeuds.m); this.cercles = LIEUX.map(() => { const d = disque(new Color(), this.temps); d.u.fond.value = 0; d.m.rotation.x = -Math.PI / 2; this.s.add(d.m); return d; }); this.cercles.forEach((d, i) => { const p = this.lieu8(i); d.m.position.set(p.x, Y + 0.02, p.z); d.m.scale.setScalar(0.24); });
    this.regard.set(0, 1, Z); this.tenue = ["pret", "noue", "noue"]; this.avecFil = false; this.pose(); this.coupe();
  }
  private lieu8(i: number) { const [x, y] = LIEUX[i]!; return V((x - 0.5) * 3.7, Y, Z + (y - 0.48) * 3.8); }
  protected override get places3() { return [[0, 4.95], [-1.3, 4.45], [1.3, 4.45], [-2.35, 3.5], [2.35, 3.5], [-2.9, 2.2], [2.9, 2.2], [-2.9, 0.8]] as [number, number][]; }
  protected override get placesL() { return [[0, 4.95], [-1.45, 4.5], [1.45, 4.5], [-2.5, 3.6], [2.5, 3.6], [-3.05, 2.4], [3.05, 2.4], [-3.1, 1]] as [number, number][]; }
  protected dispose() {
    const w = this.w; this.cercle(w.calm / Math.max(1, w.calmMax)); this.nombre = w.places.map((p) => (p.open ? p.knots : 0)); w.places.forEach((p, i) => { const d = this.cercles[i]!; (d.m.material as unknown as { uniforms: { c: { value: Color } } }).uniforms.c.value.copy(RANG[p.rank - 1]!); d.m.visible = p.open; d.u.trace.value = Math.min(1, p.wait / 5); d.u.force.value = p.allowed ? 0.8 : 0.2; }); for (const a of this.eleves.values()) { const g = w.agents[a.i]!; const c = V(0, 0, Z); a.face(c, true); a.passe(g.out ? "souffle" : this.tenue[0]); }
  }
  protected points(): Point[] { return this.w.places.map((p, i) => ({ p: this.lieu8(i).add(V(0, 0.18, 0)), r: 0.25, vu: p.open && p.allowed })); }
  protected signe(at: number) { return { g: this.packs.sceaux.geo[`trace-${at % 5}`]!, c: RANG[this.w.places[at]!.rank - 1]! }; }
  protected override paume(a: Exorciste, q: boolean) { const at = this.accroche; if (at === null) return super.paume(a, false); return this.lieu8(at).add(V(0, q ? 0.95 : 0.78, 0)); }
  protected cadres(): { choix: Cadre; question: Cadre; fin?: Cadre } {
    const l = this.large, at = this.accroche, c = at === null ? V(0, Y, Z) : this.lieu8(at).lerp(V(0, Y, Z), 0.35); return { choix: { p: V(0, l ? 4.5 : 6.3, l ? 7 : 6.5), c: V(0, l ? 1.05 : 0.95, l ? 1.35 : 1.55), l: 2.3, h: l ? 1.95 : 2.9 }, question: { p: V(c.x * 0.8, 3.4, c.z + 3.1), c: V(c.x, 1.2, c.z), l: 0.95, h: 0.95 } };
  }
  protected override cadreFete(): Cadre { const l = this.large; return { p: V(0, l ? 2.7 : 3.25, l ? -2 : -2.5), c: V(0, l ? 1.3 : 1.25, 2.5), l: l ? 2.3 : 1.35, h: l ? 1.25 : 1.9 }; }
  protected override bouge(dt: number, t: number) {
    super.bouge(dt, t); const b = this.o.reduced ? 0.25 : 1, at = this.accroche, k = this.viseur?.force ?? 0, w = this.w; if (this.mien.g.visible && !this.joue_) { this.mien.g.rotation.x = -Math.PI / 2 + 0.25; this.mien.taille *= 1.15; this.mien.fond = 0.15; }
    this.noeuds.debut(); w.places.forEach((p, i) => { const n = Math.min(6, this.nombre[i] ?? 0), c = this.lieu8(i), on = at === i && !this.issue, C = RANG[p.rank - 1]!; for (let j = 0; j < n; j++) { const d = this.defait === i && j === n - 1, q = (j / n) * 6.283 + t * 0.5 * b + i, R = n > 1 ? 0.19 : 0, f = on ? k : 0, s = (0.118 + 0.014 * p.rank) * (p.allowed ? 1 : 0.8), dk = d ? this.defaitK : 0; P.set(c.x + Math.cos(q) * R, Y + 0.44 + p.rank * 0.03 + Math.sin(t * 1.3 + j * 2 + i) * 0.03 * b + dk * 0.5, c.z + Math.sin(q) * R); if (on && f > 0) P.x += Math.sin(t * 38 + j) * 0.02 * f * b; Q.setFromEuler(E.set(t * 0.6 * b + j, t * (0.8 + f * 9 + dk * 20) + i, 0)); this.noeuds.pose(P, s * (1 - dk * 0.75), C, (p.allowed ? 0.95 : 0.22) * (on ? 1.35 : 1) * (1 - dk), Q, 1 + dk * 7); } }); this.noeuds.fin();
    if (this.fleurs) { this.fleurs.debut(); for (let i = 0; i < 8; i++) { const q = MathUtils.clamp((this.t - this.fete0 - i * 0.15) * 2, 0, 1), c = this.lieu8(i); Q.setFromEuler(E.set(0, t * 0.9 * b + i, 0)); this.fleurs.pose(P.set(c.x, Y + 0.28 + q * 0.32 + Math.sin(t * 1.4 + i) * 0.03 * b, c.z), 0.12 * q, OR, 1.5, Q); if (q >= 1 && this.rnd(0, 1) < dt * 2) this.jette({ p: P.clone(), v: V(this.rnd(-0.1, 0.1), 0.35, 0), vie: 1.2, taille: 0.016, c: OR, sorte: 0, poids: -0.02 }); } this.fleurs.fin(); }
    this.cercles.forEach((d, i) => { const p = w.places[i]!, presse = p.wait <= 1; if (p.open) d.u.force.value = (p.allowed ? 0.75 : 0.18) * (presse ? 0.7 + 0.5 * Math.sin(t * 6) * b : 1) * (at === i ? 1.5 : 1); });
    // la brume monte des lieux en danger, les plus graves fument davantage
    this.souffle2 -= dt * b; if (this.souffle2 < 0 && !this.issue) { this.souffle2 = 0.16; const l = w.places.flatMap((p, i) => (p.open && (this.nombre[i] ?? 0) > 0 ? Array<number>(p.rank).fill(i) : [])); if (l.length) { const i = l[Math.floor(this.rnd(0, l.length)) % l.length]!, c = this.lieu8(i); this.jette({ p: V(c.x + this.rnd(-0.12, 0.12), Y + 0.12, c.z + this.rnd(-0.12, 0.12)), v: V(this.rnd(-0.04, 0.04), 0.2, 0), vie: 1.5, taille: 0.13, c: CENDRE, sorte: 2, poids: 0, grandit: 1 }); } }
  }
  /** La caméra descend entre les maisons, tout près du lieu. */
  private pres(at: number, recul = 1.25, haut = 0.62) { const c = this.lieu8(at), x = c.x > 0.2 ? -0.35 : 0.35; return { p: V(c.x + x, Y + haut, c.z + recul), c: V(c.x, Y + 0.26, c.z), f: this.large ? 44 : 56 }; }
  /** Un nœud se défait : le fil s'étire, file vers le haut et disparaît. */
  private async denoue(at: number, n: number) { const c = this.lieu8(at).add(V(0, 0.4, 0)), C = RANG[this.w.places[at]!.rank - 1]!; this.defait = at; await this.an.joue(520, (k) => { this.defaitK = k; }, entre, true); this.defait = -1; this.defaitK = 0; this.nombre[at] = n; this.lumiere(c, 6, C); this.eclats(c, 9, 1.3, C); this.o.sound("frappe"); }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    this.joue_ = true; this.conduit(); const me = this.m.me, moi = this.moi, mien = ev.find((e) => e.s === me && e.k === "noeud"), rate = ev.find((e) => e.s === me && (e.k === "rate" || e.k === "souffle-rate")), calme = ev.find((e) => e.s === me && e.k === "souffle"), autres = ev.filter((e) => e.s !== me);
    if (rate && moi) { const at = rate.t, s = at === undefined ? { c: OR, g: this.packs.sceaux.geo["trace-0"]! } : this.signe(at); await this.monRate(moi, s.c, s.g); }
    if (calme && moi) { this.mien.g.visible = false; const p = moi.g.position; moi.passe("souffle"); void this.plan({ p: V(p.x + 1, 1.3, p.z - 1.9), c: V(p.x, 0.8, p.z), f: this.large ? 42 : 56 }, { p: V(p.x + 0.7, 1.2, p.z - 1.7) }, 1400); this.o.sound("lit"); this.lampe.color.copy(OR); this.lampe.position.set(p.x + 0.4, 1.3, p.z - 1); this.lampeV = 1.8; await this.an.attend(700, true); this.dis("gain", V(p.x, 1.25, p.z - 0.2), 2); await this.an.attend(700, true); this.lampeV = 0; }
    if (mien && moi) {
      const at = mien.t!, c = this.lieu8(at), sg = this.signe(at), x = this.mien, p = moi.g.position; x.libre = false; x.montre(sg.g, sg.c); x.g.visible = true; x.eclat = 2; x.halo = 1; x.trace = 1; x.fond = 0.2; x.tour = 5; x.g.rotation.set(0, 0, 0); x.g.position.set(p.x, 1.42, p.z - 0.62); x.g.scale.setScalar(0.24); moi.trace = 1; moi.passe("noue"); moi.vise.copy(c); this.gainV = 0.6; this.lampe.color.copy(sg.c); this.lampe.position.set(p.x, 1.5, p.z - 0.9); this.lampeV = 2.2; this.o.sound("pose");
      await this.plan({ p: V(p.x + 0.95, 1.5, p.z - 1.95), c: V(p.x, 1.34, p.z - 0.2), f: this.large ? 42 : 58 }, { p: V(p.x + 0.7, 1.55, p.z - 1.75) }, 820); moi.passe("pousse"); this.o.sound("geste"); const v = this.pres(at), de = x.g.position.clone(), but = c.clone().add(V(0, 0.95, 0)); this.coupe(); this.cur.p.copy(v.p).add(V(0.5, 1.3, 1)); this.cur.c.copy(v.c); this.cur.f = v.f; void this.va(v, 900); this.gainV = 0.85; x.g.rotation.x = -Math.PI / 2;
      await this.an.joue(460, (k) => { x.g.position.lerpVectors(de, but, k); x.g.scale.setScalar(0.24 + 0.08 * k); }, entre, true); this.lampe.position.copy(but); this.lampeV = 1.5; this.r.obturateur = 0.8; void this.an.joue(620, (k) => { x.g.position.y = Y + 0.95 - 0.6 * k; x.tour = 6 + k * 16; }, doux, true); this.an.ralentit(0.55, 500); await this.denoue(at, mien.n!); this.secoue(0.3); this.frappe(c, 0.5); this.dis(mien.n ? "mot" : "mot", c.clone().add(V(0, 0.62, 0)), mien.n ? 0 : 1); this.r.obturateur = 0.55; await this.an.joue(420, (k) => { x.eclat = 2 * (1 - k); x.halo = 1 - k; }, droit, true); x.g.visible = false; x.g.rotation.x = 0; this.lampeV = 0; this.gainV = 1; moi.passe("pret"); await this.an.attend(200, true);
    }
    await this.recule(mien || calme || rate ? 700 : 300); this.ratent(autres.filter((e) => e.k === "rate" || e.k === "souffle-rate")); for (const e of autres) if (e.k === "souffle") this.eleves.get(e.s!)?.passe("souffle");
    const l = autres.filter((e) => e.k === "noeud"); for (const [i, e] of l.slice(0, 8).entries()) { const c = this.lieu8(e.t!).add(V(0, 0.45, 0)), sg = this.signe(e.t!); this.eleves.get(e.s!)?.passe("noue"); void this.sonCoup(i % 3, e.s!, { c: sg.c, signe: sg.g, but: c, part: "pousse" }).then(() => this.denoue(e.t!, e.n!)); await this.an.attend(430, true); } if (l.length) await this.an.attend(700, true);
    for (const t of new Set(ev.filter((e) => e.k === "blesse").map((e) => e.t!))) { const c = this.lieu8(t), qui = ev.filter((e) => e.k === "blesse" && e.t === t); this.o.sound("assaut"); this.voile(0.5, 0.05, 0.3, 0.2); this.onde(c.clone().setY(Y + 0.05), RANG[3]!, 2.4, 0.7); this.fumee(c.clone().setY(Y + 0.3), 7, CENDRE, 0.9); this.secoue(0.35); for (const e of qui) { const a = this.eleves.get(e.s!); a?.passe("touche"); if (a) a.vent = 1; if (e.s === me && a) this.dis("perte", a.g.position.clone().add(V(0, 1.9, 0)), e.n); } await this.an.attend(620, true); }
    for (const e of ev) {
      const c = e.t === undefined ? null : this.lieu8(e.t);
      if (e.k === "lieu-calme" && c) { await this.va(this.pres(e.t!, 1.6, 1.05), 460); this.nombre[e.t!] = 0; this.cercles[e.t!]!.m.visible = false; this.o.sound("apaise"); this.lumiere(c.clone().setY(Y + 0.4), 12, OR); this.onde(c.clone().setY(Y + 0.03), OR, 2.6, 0.9); for (let i = 0; i < 22 * this.r.r.eclats; i++) { const a = this.rnd(0, 6.28); this.jette({ p: c.clone().add(V(Math.cos(a) * 0.25, this.rnd(0, 0.15), Math.sin(a) * 0.25)), v: V(Math.cos(a) * 0.15, this.rnd(0.3, 0.9), Math.sin(a) * 0.15), vie: this.rnd(0.8, 1.5), taille: 0.025, c: OR, sorte: 0, poids: -0.03, frein: 0.6 }); } this.dis("calme", c.clone().add(V(0, 0.55, 0)), e.n); await this.an.attend(760, true); }
      if (e.k === "infirmerie") this.eleves.get(e.s!)?.passe("souffle");
      if (e.k === "deborde" && c) { await this.recule(260); this.o.sound("alerte"); await this.an.attend(160, true); this.o.sound("assaut"); this.voile(0.6, 0.05, 0.35, 0.32); this.secoue(0.6); for (let k = 0; k < 3; k++) this.onde(c.clone().setY(Y + 0.04 + k * 0.02), RANG[3]!, 5 + k * 3, 0.8 + k * 0.15); this.fumee(c.clone().setY(Y + 0.3), 12, CENDRE, 1.5); this.dis("perte", c.clone().add(V(0, 0.7, 0)), e.n); this.cercle((next.world as Vue).calm / Math.max(1, this.w.calmMax)); for (const a of this.eleves.values()) { a.passe("garde"); a.vent = 0.8; } await this.an.attend(820, true); }
      if (e.k === "alerte" && c && !this.finit(next)) { const r = (next.world as Vue).places[e.t!]!.rank; this.o.sound("alerte"); this.onde(c.clone().setY(Y + 0.04), RANG[r - 1]!, 1.8, 0.7); this.fumee(c.clone().setY(Y + 0.2), 3, CENDRE, 0.6); await this.an.attend(200, true); }
      if (e.k === "promu" && e.s === me && moi) { this.o.sound("indice"); this.dis("mot", V(0, 1.9, 4), 2); await this.an.attend(600, true); }
    }
    if (ev.some((e) => e.k === "tournee-faite")) await this.gagne(); else if (this.finit(next)) { this.cercle(ev.some((e) => e.k === "ville-prise") ? 0 : 1); await this.perd(); }
  }
  private fleurs: Lampes | null = null; private fete0 = 0;
  /** Vue de l'autre côté de la table : la ville entière s'allume sous leurs visages. */
  protected override async fete(l: Exorciste[]) { const R = this.large ? 1 : 0.62; l.forEach((a, k) => { const z = Math.ceil(k / 2), s = k % 2 ? 1 : -1; a.g.visible = true; a.place(V(k ? s * z * 0.98 * R : 0, 0, Z + 2.62 - z * 0.16)); a.vise.set(0, 1, Z - 0.4); a.face(V(0, 1, Z - 1), true); a.passe("penche"); a.gai = true; }); for (const c of this.cercles) c.m.visible = false; this.nombre = this.nombre.map(() => 0); this.fleurs = new Lampes(this.packs.jeu.geo.fleur!, 8); this.s.add(this.fleurs.m); this.fete0 = this.t; this.lieu.lampe.target.position.set(0, 1, Z + 1.4); this.lampe.color.copy(OR); this.lampe.position.set(0, 1.7, Z + 1.2); this.lampeV = 5; const f = this.cadreFete(); this.cur.p.set(0, 1.5, -1.7); this.cur.c.set(0, 1, 1.2); this.cur.f = this.large ? 52 : 66; this.coupe(); void this.va(this.voit(f), 2400); for (let i = 0; i < 8; i++) { this.o.sound("compte"); this.lumiere(this.lieu8(i).setY(Y + 0.5), 5, OR); await this.an.attend(150, true); } this.o.sound("apaise"); await this.an.attend(500, true); for (const [k, a] of l.entries()) { const b = l[k ? k - 1 : 1]; if (b) a.tape(k > 1 ? l[0]! : b); else a.passe("poing"); } await this.an.attend(900, true); }
  protected override range() { this.fleurs?.detruit(); super.range(); this.noeuds.detruit(); for (const c of this.cercles) c.detruit(); }
}
