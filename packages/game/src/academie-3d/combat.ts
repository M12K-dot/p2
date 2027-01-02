import type { sceaux } from "@p2/pedagogy/client";
import { Color, Mesh, MeshBasicMaterial, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { elan, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import { BeteScene } from "./betes";
import type { Exorciste } from "./eleve";
import { Fleau } from "./fleau";
import { DECOR_PORTE } from "./lieux";
import { disque } from "./lumieres";
import { Lampes, type Cadre, type Corps, type PacksMode, type Point } from "./mode";
import { TEINTES } from "./sceau";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.CombatView;
const FORME: Record<sceaux.Job, string> = { belier: "bosse", ravaudeur: "echasse", ecran: "nuee" };
const LIGNE: Record<sceaux.Job, Color> = { belier: new Color(1, 0.3, 0.16), ravaudeur: new Color(0.3, 0.95, 0.5), ecran: new Color(0.62, 0.42, 1) }, GARDE = new Color(0.4, 0.95, 1), VIE = new Color(1, 0.12, 0.3), N = 7;
/**
 * Combat des fléaux. L'aube rougit la brèche, et trois fléaux y barrent le passage, chacun avec ce qu'il prépare au-dessus de la tête.
 * On tire sa lumière en arrière : elle se partage en cinq, qui se rejoignent sur lui. Devant le Bélier, on peut aussi lever une grille.
 */
export class CombatScene extends BeteScene<Vue> {
  private betes: Fleau[]; private signes: { m: Mesh; c: MeshBasicMaterial; d: ReturnType<typeof disque> }[]; private vies: Lampes; private pv: number[] = []; private cinq: Corps[]; private grille: Corps; private autres: Corps[]; private voileV = 0; private petits = false;
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) {
    super(r, packs, m, o, DECOR_PORTE); this.betes = this.w.foes.map((f) => { const b = new Fleau(packs[`fleau-${FORME[f.job]}`]!, packs.sceaux, this.c, r.r.fin, this.temps, this.mat); b.peau.ligne.copy(LIGNE[f.job]); this.s.add(b.g); if (r.r.niveau !== "haute") b.g.traverse((x) => { if (x.parent !== b.g) x.castShadow = false; }); return b; });
    this.signes = this.w.foes.map((f) => { const c = this.tient(new MeshBasicMaterial({ toneMapped: false })), g = new Mesh(packs.jeu.geo[`signe-${f.job}`]!, c), d = disque(LIGNE[f.job], this.temps); d.u.fond.value = 1; this.s.add(g, d.m); return { m: g, c, d }; });
    this.vies = new Lampes(packs.jeu.geo.vie!, 40); this.s.add(this.vies.m); this.cinq = this.corps("vie", 5); this.autres = this.corps("vie", 4); this.grille = this.corps("signe-barre", 1)[0]!; this.tenue = ["pret", "recule", "tient"]; this.arc = 0.5; this.regard.set(0, 2, -1); this.pose(); this.coupe();
  }
  protected override get avecSceau() { return false; }
  protected override get places3() { return [[-0.3, 6.1], [1.1, 4.5], [-1.5, 4.4], [1.9, 3.9], [-2.2, 3.7], [2.6, 3.2], [-2.8, 3], [3.2, 2.4]] as [number, number][]; }
  protected override get placesL() { return [[-0.44, 5.9], [-2, 4.6], [1.9, 4.6], [-3.1, 4], [3, 4], [-4, 3], [4, 3], [-4.6, 2]] as [number, number][]; }
  private get barre() { return (this.m.pick as { how?: string } | null)?.how === "barre"; }
  private place(i: number) { const l = this.large; return V((i - 1) * (l ? 2.75 : 1.24), l ? 0 : i === 1 ? 1.15 : 0.2, i === 1 ? (l ? -2 : -1.9) : -0.5); }
  private get taille() { return this.large ? 0.66 : 0.5; }
  private coeur(i: number) { return this.betes[i]!.centre(V()); }
  protected dispose() { const w = this.w; this.cercle(w.circle / Math.max(1, w.circleMax)); this.pv = w.foes.map((f) => f.hp); this.betes.forEach((b, i) => { const f = w.foes[i]!; b.pos.copy(this.place(i)); b.enfle = this.taille; b.rage = 0; b.sommeil = 0; b.vertige = 0; b.peau.dissous.value = f.down ? 1 : 0; b.g.visible = !f.down; b.peau.vif.value = 0.45 + 0.6 * (f.hp / Math.max(1, f.max)); }); this.voileV = w.veil ? 1 : 0; }
  protected points(): Point[] { return this.w.foes.map((f, i) => ({ p: this.coeur(i), r: this.large ? 0.72 : 0.5, vu: !f.down })); }
  protected signe(at: number) { const b = this.barre; return { g: this.packs.jeu.geo[b ? "signe-barre" : `signe-${this.w.foes[at]!.job}`]!, c: b ? GARDE : TEINTES[(this.m.me ?? 0) % 5]! }; }
  protected override paume(a: Exorciste, q: boolean) { const p = a.g.position; return q ? V(p.x + 0.34, p.y + 2, p.z - 0.6) : V(p.x + 0.38, p.y + 1.6, p.z - 0.2); }
  protected cadres(): { choix: Cadre; question: Cadre; fin?: Cadre } { const l = this.large; return { choix: { p: V(0, l ? 2.3 : 3, l ? 9.3 : 9.6), c: V(0, l ? 2.1 : 2.15, 0), l: l ? 3.9 : 2.05, h: l ? 2.35 : 3.1 }, question: { p: V(0, 2.3, 8), c: V(0, l ? 2.1 : 2.3, 0), l: l ? 3 : 1.95, h: 2 } }; }
  /** L'essaim que je tiens : cinq lumières qui tournent, et se resserrent quand je tire. */
  private essaim(p: Vector3, r: number, t: number, c: Color, f: number, taille = 0.05) { this.cinq.forEach((x, i) => { const a = t * 3 + i * 1.2566; x.o.visible = true; x.o.position.set(p.x + Math.cos(a) * r, p.y + Math.sin(a * 1.3) * r * 0.5, p.z + Math.sin(a) * r); x.o.scale.setScalar(taille); x.m.color.copy(c).multiplyScalar(f); }); }
  protected override bouge(dt: number, t: number) {
    super.bouge(dt, t); const b = this.o.reduced ? 0.25 : 1, at = this.accroche, k = this.viseur?.force ?? 0, libre = !this.joue_ && !this.issue, w = this.w;
    this.betes.forEach((f, i) => { if (!this.petits) f.vise.lerp(at === i && libre ? V(0, 1.6, 7) : V(Math.sin(t * 0.5 + i * 2) * 1.8, 1.5, 5.4), 1 - Math.exp(-dt * 3)); if (at === i && libre) f.rage = k * 0.5; else if (libre) f.rage = 0; f.avance(dt, t, b); });
    if (libre) { const on = this.mien.g.visible && at !== null, barre = this.barre && on; if (on && !barre) this.essaim(this.mien.g.position, 0.17 - k * 0.1, t, this.signe(at).c, 1.5 + k, 0.045 + k * 0.012); else for (const x of this.cinq) x.o.visible = false; const g = this.grille; g.o.visible = barre; if (barre) { g.o.position.copy(this.mien.g.position); g.o.rotation.set(0, 0, 0); g.o.scale.setScalar(0.2 + k * 0.05); g.m.color.copy(GARDE).multiplyScalar(1.4 + k); } }
    this.vies.debut(); w.foes.forEach((f, i) => { const s = this.signes[i]!, vu = !this.issue && this.betes[i]!.g.visible && !f.down && this.pv[i]! > 0, l = this.large; s.m.visible = s.d.m.visible = vu; if (!vu) return; const c = this.coeur(i), y = c.y + (l ? 1.42 : 1.08), r = l ? 0.27 : 0.2; s.m.position.set(c.x, y + Math.sin(t * 1.4 + i) * 0.03 * b, c.z + 0.1); s.m.scale.setScalar(r * 0.8); s.c.color.copy(LIGNE[f.job]).multiplyScalar(1.25); s.d.m.position.copy(s.m.position).add(V(0, 0, -0.05)); s.d.m.scale.setScalar(r * 0.95); s.d.u.force.value = at === i ? 0.8 : 0.4; const n = Math.ceil((this.pv[i]! / f.max) * N); for (let j = 0; j < N; j++) this.vies.pose(V(c.x + (j - (N - 1) / 2) * (l ? 0.17 : 0.125), y - r * 1.75, c.z + 0.25), l ? 0.055 : 0.042, VIE, j < n ? 0.8 : 0.03); });
    // le voile de l'Écran : un essaim pâle devant les deux autres
    if (this.voileV > 0 && libre && this.rnd(0, 1) < dt * 16 * b) { const e = w.foes.findIndex((f) => f.job === "ecran" && !f.down), o = w.foes.flatMap((f, i) => (i !== e && !f.down ? [i] : [])); if (e >= 0 && o.length) { const c = this.coeur(o[Math.floor(this.rnd(0, o.length)) % o.length]!), a = this.rnd(0, 6.28); this.jette({ p: c.clone().add(V(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.5)), v: V(-Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0), vie: 1.1, taille: 0.03, c: LIGNE.ecran, sorte: 0, poids: 0 }); } } this.vies.fin();
  }
  /** Mes cinq lumières s'écartent, contournent, et se rejoignent sur lui. */
  private async lance5(moi: Exorciste, i: number, n: number) {
    const C = this.signe(i).c, me = moi.g.position, l = this.large, de = V(me.x + 0.3, me.y + 1.72, me.z), but = this.coeur(i).add(V(0, 0, 0.3)); this.mien.g.visible = false; moi.trace = 0.5; moi.passe("recule"); this.gainV = 0.6; this.lampe.color.copy(C); this.lampe.position.copy(de); this.lampeV = 3; this.o.sound("pose");
    void this.plan({ p: V(me.x - (l ? 1.5 : 0.95), me.y + 1.45, me.z - 1.9), c: V(me.x + 0.1, me.y + 1.5, me.z - 0.1), f: l ? 46 : 62 }, { p: V(me.x - (l ? 1.2 : 0.75), me.y + 1.5, me.z - 1.7) }, 700); await this.an.joue(640, (k) => { moi.trace = 0.5 + k * 0.5; this.essaim(de, 0.24 * (1 - k) + 0.07, this.t * (1 + k * 1.5), C, 1.6 + k * 1.2, 0.05); }, sort, true);
    moi.passe("jette"); moi.vent = 0.7; this.gainV = 1; this.o.sound("frappe"); this.r.obturateur = 0.9; const vue = (k: number): Camera => ({ p: V(me.x * 0.5 + but.x * 0.45 * k, 2.3 + 0.5 * Math.sin(k * 3.14), me.z + 1.4 - k * 3), c: V(but.x * (0.4 + 0.6 * k), 1.9 + (but.y - 1.9) * k, but.z), f: (l ? 56 : 74) - k * 14 }); if (this.libre) { const v = vue(0); this.cur.p.copy(v.p); this.cur.c.copy(v.c); this.cur.f = v.f; this.coupe(); }
    let lent = false; await this.an.joue(780, (k) => { this.cinq.forEach((x, j) => { const a = (j / 5) * 6.283 + 0.5, e = Math.sin(k * Math.PI) * (l ? 2.1 : 1.35); x.o.position.lerpVectors(de, but, k).add(V(Math.cos(a) * e, Math.abs(Math.sin(a)) * e * 0.85 + (Math.sin(a) < 0 ? -0.25 * e : 0), 0)); x.o.scale.setScalar(0.07); if (this.rnd(0, 1) < 0.8) this.jette({ p: x.o.position.clone(), v: V(0, 0, 0.6), vie: 0.42, taille: 0.034, c: C, sorte: 0, poids: 0 }); }); if (k > 0.8 && !lent) { lent = true; this.an.ralentit(0.25, 300); } if (this.libre) { const v = vue(k); this.cur.p.copy(v.p); this.cur.c.copy(v.c); this.cur.f = v.f; } }, (k) => k * k * (1.7 - 0.7 * k));
    this.r.obturateur = 0.55; for (const x of this.cinq) x.o.visible = false; const f = this.betes[i]!; for (let j = 0; j < 5; j++) { const a = (j / 5) * 6.283 + 0.5; this.eclats(but.clone().add(V(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0)), 6, 3.6, C); } this.o.sound("forte"); this.lumiere(but, 15, C); this.frappe(but, 0.8); this.secoue(0.5); this.choque(f, but, C); f.encaisse(2.2, but.x > 0 ? 0.5 : -0.5); this.pv[i] = Math.max(0, this.pv[i]! - n); this.dis("mien", but.clone().add(V(0, 0.25, 0)), n); this.lampeV = 0; await this.an.attend(700, true); moi.passe("pret");
  }
  /** La grille de lumière monte du sol devant l'équipe. */
  private async leve(c: Color, grand: boolean) { const g = this.grille; g.o.visible = true; g.o.rotation.set(0, 0, 0); g.m.color.copy(c).multiplyScalar(1.7); this.o.sound("domaine"); const r = grand ? 1.7 : 0.9; await this.an.joue(420, (k) => { g.o.position.set(0, r * 0.62 * k - 0.3, 3); g.o.scale.set(r, r * 0.75 * k, r); }, elan, true); }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    this.joue_ = true; this.conduit(); const me = this.m.me, moi = this.moi, w = this.w, nx = next.world as Vue, belier = w.foes.findIndex((f) => f.job === "belier"), mien = ev.find((e) => e.k === "frappe" && e.s === me), dresse = ev.find((e) => e.k === "dresse" && e.s === me), rate = ev.find((e) => (e.k === "manque" || e.k === "bouscule") && e.s === me), at = this.accroche ?? 0;
    if (rate && moi) await this.monRate(moi, this.signe(at).c, this.signe(at).g, rate.k === "bouscule" ? this.grille : this.cinq[0], rate.k === "bouscule" ? 0.2 : 0.08); for (const x of this.cinq) x.o.visible = false; this.grille.o.visible = false;
    const voile = ev.find((e) => e.k === "voile"); if (voile) { const c = this.coeur(voile.t!); await this.recule(260); this.o.sound("lit"); this.betes[voile.t!]!.rage = 0.6; this.onde(c, LIGNE.ecran, 9, 0.9); this.dis("mot", c.clone().add(V(0, 0.4, 0)), 2); await this.an.attend(560, true); this.betes[voile.t!]!.rage = 0; }
    if (mien && moi) await this.lance5(moi, mien.t!, mien.n!);
    if (dresse && moi) { this.mien.g.visible = false; moi.passe("trace"); moi.trace = 1; void this.plan({ p: V(1.5, 1.2, 3.4), c: V(moi.g.position.x, 1.4, 5.6), f: this.large ? 48 : 64 }, { p: V(1.1, 1.3, 3.1) }, 620); await this.an.attend(420, true); moi.passe("pousse"); await this.leve(GARDE, false); this.dis("mot", V(0, 2.3, 3), 6); await this.an.attend(300, true); }
    await this.recule(mien || dresse ? 360 : 220); this.ratent(ev.filter((e) => e.k === "manque" || e.k === "bouscule"));
    const l = ev.filter((e) => e.k === "frappe" && e.s !== me); for (const e of ev) if (e.k === "dresse" && e.s !== me) this.eleves.get(e.s!)?.passe("tient"); await this.volee(l, async (e, i) => { const f = this.betes[e.t!]!, C = TEINTES[e.s! % 5]!, c = this.coeur(e.t!).add(V(this.rnd(-0.3, 0.3), this.rnd(-0.25, 0.3), 0.3)); await this.sonCoup(i, e.s!, { c: C, signe: this.packs.jeu.geo["signe-barre"]!, but: c, part: "jette", corps: this.autres[i % 4], grand: 0.07, dit: ["degats", e.n], touche: () => { f.encaisse(0.9, c.x > 0 ? 0.4 : -0.4); this.choque(f, c, C); this.pv[e.t!] = Math.max(0, this.pv[e.t!]! - e.n!); } }); });
    for (const e of ev) {
      if (e.k === "ensemble") { const c = this.coeur(e.t!); this.dis("groupe", c.clone().add(V(0, 0.6, 0)), e.n); this.o.sound("forte"); await this.an.attend(260, true); }
      if (e.k === "tombe") { this.pv[e.t!] = 0; await this.dissout(this.betes[e.t!]!, LIGNE[w.foes[e.t!]!.job]); this.dis("mot", this.place(e.t!).add(V(0, 1.6, 0)), 4); }
      if (e.k === "charge-arretee" || e.k === "charge") { const f = this.betes[e.t!]!, ok = e.k === "charge-arretee"; await this.va({ p: V(this.large ? 1.9 : 1, 2.5, 8.9), c: V(0, 1.7, 1), f: this.champ(this.large ? 3 : 2, 2.3, 8.3) }, 380); if (ok) await this.leve(GARDE, true); await this.fonce(f, this.place(e.t!), this.taille, nx.circle, ok ? () => { const c = V(0, 1.3, 2.9); this.o.sound("forte"); this.lumiere(c, 16, GARDE); this.eclats(c, 30, 4.6, GARDE); this.frappe(c, 0.8); this.dis("mot", c.clone().add(V(0, 1.2, 0)), 0); } : undefined); if (ok) { const g = this.grille; await this.an.joue(260, (k) => { g.m.color.copy(GARDE).multiplyScalar(1.7 * (1 - k)); }, sort, true); g.o.visible = false; } }
      if (e.k === "recoud") { const r = w.foes.findIndex((f) => f.job === "ravaudeur"), a = this.coeur(r), c = this.coeur(e.t!); this.o.sound("lit"); this.betes[r]!.rage = 0.5; for (let i = 0; i < 26 * this.r.r.eclats; i++) { const k = i / 26, p = a.clone().lerp(c, k).add(V(0, Math.sin(k * 9) * 0.25 + Math.sin(k * 3.14) * 0.5, 0.4)); this.jette({ p, v: V(0, 0.05, 0), vie: 0.9 + k * 0.4, taille: 0.04, c: LIGNE.ravaudeur, sorte: 0, poids: 0 }); } this.pv[e.t!] = Math.min(w.foes[e.t!]!.max, this.pv[e.t!]! + e.n!); this.dis("nourri", c.clone().add(V(0, 0.4, 0)), e.n); this.dis("mot", a.clone().add(V(0, 0.6, 0)), 3); await this.an.attend(760, true); this.betes[r]!.rage = 0; }
      if (e.k === "releve") { const f = this.betes[e.t!]!; this.pv[e.t!] = nx.foes[e.t!]!.hp; await this.surgit(f); this.dis("mot", this.coeur(e.t!), 5); await this.an.attend(300, true); }
    }
    const debout = this.betes.filter((_, i) => this.pv[i]! > 0); if (ev.some((e) => e.k === "cercle-rompu")) await this.rompu(debout); else if (ev.some((e) => e.k === "aube")) await this.jour(debout); else if (this.finit(next)) await this.gagne();
  }
  /** Le soleil passe la brèche. Les trois fléaux, apaisés, ne sont plus que trois boules qui dorment aux pieds de l'équipe. */
  protected override async fete(l: Exorciste[]) { this.petits = true; this.aligne(l); const f = this.cadreFete(), W = this.large ? 1 : 0.66; this.betes.forEach((b, i) => { b.g.visible = true; b.peau.dissous.value = 0; b.peau.vif.value = 0.6; b.enfle = 0.2; b.sommeil = 1; b.rage = 0; b.pos.set([-1.25, 1.35, 0.55][i]! * W, -0.06, [5.9, 5.7, 6.4][i]!); b.vise.set(0, 0, 9); }); for (const a of l) { a.gai = true; a.vise.set(0, 0.6, 6.4); } this.cur.p.set(1.6, 0.6, 8); this.cur.c.set(0.3, 0.6, 5.6); this.cur.f = this.large ? 46 : 60; void this.an.attend(900, true).then(() => this.va(this.voit(f), 1700)); this.lampe.position.copy(f.p).add(V(0.6, -0.3, -0.2)); await this.an.attend(700, true); this.o.sound("apaise"); for (const [i, a] of l.entries()) a.passe(i % 2 ? "tientObjet" : "pret"); await this.an.attend(1800, true); for (const a of l) a.vise.copy(f.p); }
  protected override cadreFete(): Cadre { const l = this.large; return { p: V(0, 1.35, 9), c: V(0, l ? 1.45 : 1.65, 4.6), l: l ? 2.2 : 1.3, h: l ? 1.55 : 1.9 }; }
  protected override range() { super.range(); this.vies.detruit(); for (const b of this.betes) b.detruit(); for (const s of this.signes) s.d.detruit(); }
}
