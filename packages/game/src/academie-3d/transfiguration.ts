import type { sceaux } from "@p2/pedagogy/client";
import { AdditiveBlending, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V } from "../trois-d/scene";
import { BeteScene } from "./betes";
import type { Exorciste } from "./eleve";
import { Fleau } from "./fleau";
import { DECOR_GALERIE } from "./lieux";
import { Lampes, type Cadre, type PacksMode, type Point } from "./mode";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.TransfigurationView;
export const PEAUX = ["bosse", "echasse", "gueule", "nuee"] as const;
const TEINTE: Record<sceaux.Form, Color> = { ranger: new Color(0.1, 0.72, 0.6), ordonner: new Color(0.95, 0.5, 0.08), regler: new Color(0.9, 0.16, 0.42), calculer: new Color(0.2, 0.42, 1), construire: new Color(0.55, 0.22, 0.95) }, VIE = new Color(0.85, 0.08, 0.3), BLANC = new Color(1, 0.96, 0.9), VERRE = new Color(0.75, 0.9, 1);
/**
 * Transfiguration. En plein jour, dans la galerie des miroirs. Le fléau change de corps à chaque manche, et chaque miroir montre
 * une de ses formes. On garde le doigt sur un miroir : le soleil s'y amasse et part sur lui. Qui choisit le miroir d'après l'y voit
 * se jeter, et s'y figer.
 */
export class TransfigurationScene extends BeteScene<Vue> {
  private corpsF: Fleau[]; private f: Fleau; private forme: sceaux.Form = "ranger"; private miroirs: { g: Group; tain: MeshBasicMaterial; signe: Mesh; encre: MeshBasicMaterial; v: number; f: number; tour: number }[]; private vies: Lampes; private pv = 0; private rayon: Mesh; private rayonM: MeshBasicMaterial; private dort = false;
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) {
    super(r, packs, m, o, DECOR_GALERIE); this.corpsF = PEAUX.map((k) => { const b = new Fleau(packs[`fleau-${k}`]!, packs.sceaux, this.c, r.r.fin, this.temps, this.mat); b.g.visible = false; this.s.add(b.g); return b; }); this.f = this.corpsF[0]!;
    this.miroirs = Array.from({ length: 5 }, () => { const g = new Group(), tain = this.tient(new MeshBasicMaterial({ toneMapped: false })), encre = this.tient(new MeshBasicMaterial({ toneMapped: false })), c = this.piece(packs.jeu.geo.cadre!, this.mat), t = new Mesh(packs.jeu.geo.tain!, tain), s = new Mesh(packs.jeu.geo["signe-ranger"]!, encre); s.position.z = 0.07; s.scale.setScalar(0.62); g.add(c, t, s); this.s.add(g); return { g, tain, signe: s, encre, v: 0, f: 0, tour: 0 }; });
    this.vies = new Lampes(packs.jeu.geo.vie!, 12); this.s.add(this.vies.m); this.rayonM = this.tient(new MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false, blending: AdditiveBlending })); const q = this.tient(new CylinderGeometry(1, 0.55, 1, 14, 1, true)); q.rotateX(Math.PI / 2); q.translate(0, 0, 0.5); this.rayon = new Mesh(q, this.rayonM); this.rayon.visible = false; this.s.add(this.rayon); this.tenue = ["pret", "lit", "tient"]; this.avecFil = false; this.arc = 0.4; this.regard.set(0, 2, 0); this.pose(); this.coupe();
  }
  protected override get avecSceau() { return false; }
  protected override choisi(x: unknown) { const p = x as { act?: string; form?: sceaux.Form } | null, k = p?.act === "suivre" ? this.w.forms.indexOf(this.w.form) : p?.form ? this.w.forms.indexOf(p.form) : -1; return k < 0 ? null : k; }
  protected override get places3() { return [[-0.42, 6.1], [-1.35, 4.5], [1.35, 4.5], [-2, 3.9], [2, 3.9], [-2.6, 3.2], [2.6, 3.2], [-3, 2.4]] as [number, number][]; }
  protected override get placesL() { return [[-0.95, 5.8], [-3.3, 4.3], [2.1, 4.9], [-4.1, 3.6], [3.5, 4.1], [-4.6, 2.8], [4.3, 3.1], [-4.8, 2]] as [number, number][]; }
  private peau(x: sceaux.Form) { const k = this.w.forms.indexOf(x); return this.corpsF[(k < 0 ? 0 : k) % 4]!; }
  private place2(i: number, n = this.w.forms.length) { const l = this.large, a = n < 2 ? Math.PI / 2 : Math.PI * (l ? 1.02 : 1.0) * (1 - i / (n - 1)) + (l ? -0.03 : 0), s = Math.sin(a); return V(Math.cos(a) * (l ? 3.15 : 1.24), (l ? 1.5 : 1.45) + s * (l ? 1.55 : 2.35), (l ? 0.9 : 0.8) - s * 1.9); }
  private tain3(i: number) { return this.miroirs[i]!.g.position; }
  private get chez() { return V(0, this.large ? 0.1 : 0.35, -0.4); }
  private get taille() { return this.large ? 0.72 : 0.56; }
  protected dispose() { const w = this.w; this.cercle(w.circle / Math.max(1, w.circleMax)); this.pv = w.hp; this.montre(w.form); this.f.pos.copy(this.chez); this.f.rage = 0; this.f.sommeil = 0; this.f.vertige = 0; this.f.peau.dissous.value = 0; this.f.enfle = this.taille; this.f.peau.vif.value = 0.35 + 0.35 * (w.hp / Math.max(1, w.max)); this.miroirs.forEach((x, i) => { const f = w.forms[i]; x.g.visible = !!f; if (!f) return; const g = this.packs.jeu.geo[`signe-${f}`]!; if (x.signe.geometry !== g) x.signe.geometry = g; x.g.position.copy(this.place2(i)); x.v = f === w.form ? 1 : 0.22; x.tour = 0; }); }
  private montre(x: sceaux.Form) { const n = this.peau(x); if (n !== this.f) { n.pos.copy(this.f.pos); n.vise.copy(this.f.vise); this.f.g.visible = false; } this.f = n; this.forme = x; n.g.visible = true; n.peau.ligne.copy(TEINTE[x]).multiplyScalar(1.15); }
  protected points(): Point[] { return this.w.forms.map((_, i) => ({ p: this.tain3(i).clone().add(V(0, 0, 0.1)), r: this.large ? 0.78 : 0.56 })); }
  protected signe(at: number) { const f = this.w.forms[at] ?? this.w.form; return { g: this.packs.jeu.geo[`signe-${f}`]!, c: TEINTE[f] }; }
  protected cadres(): { choix: Cadre; question: Cadre; fin?: Cadre } { const l = this.large; return { choix: { p: V(0, l ? 2 : 2.9, 9.7), c: V(0, l ? 2.05 : 2.15, 0), l: l ? 4.1 : 1.95, h: l ? 2.2 : 2.9 }, question: { p: V(0, 2, 8.4), c: V(0, l ? 2.1 : 2.3, 0), l: l ? 3.9 : 1.9, h: 2 } }; }
  /** Un rai de soleil, d'un point à l'autre. */
  private rai(a: Vector3, b: Vector3, r: number, c: Color, f: number) { const m = this.rayon; m.visible = f > 0.01; m.position.copy(a); m.lookAt(b); m.scale.set(r, r, a.distanceTo(b)); this.rayonM.color.copy(c).lerp(BLANC, 0.35).multiplyScalar(f); }
  protected override bouge(dt: number, t: number) {
    super.bouge(dt, t); const b = this.o.reduced ? 0.25 : 1, at = this.accroche, k = this.viseur?.force ?? 0, libre = !this.joue_ && !this.issue, w = this.w, q = this.ph === "question";
    for (const f of this.corpsF) if (f.g.visible) { if (!this.dort) f.vise.lerp(libre && at !== null ? this.tain3(at) : V(Math.sin(t * 0.6) * 1.6, 1.5, 6), 1 - Math.exp(-dt * 3)); if (libre) f.rage = at !== null ? k * 0.4 : 0; f.avance(dt, t, b); }
    this.miroirs.forEach((x, i) => { const f = w.forms[i]; if (!f || !x.g.visible || this.dort) return; const on = libre && at === i, p = this.place2(i), e = (this.large ? 0.74 : 0.5) * (on ? 1.08 + k * 0.08 : 1); if (libre) x.g.position.lerp(p.add(V(0, Math.sin(t * 0.8 + i * 1.4) * 0.04 * b, on ? 0.25 : 0)), 1 - Math.exp(-dt * 7)); x.g.scale.setScalar(e); x.tour *= Math.exp(-dt * 2.2); x.g.rotation.set(0, -p.x * 0.13 + Math.sin(t * 0.5 + i) * 0.05 * b + x.tour, 0); x.f += (x.v + (on ? 0.5 + k * 1.1 + (q ? 0.5 : 0) : 0) - x.f) * (1 - Math.exp(-dt * 7)); x.tain.color.copy(VERRE).multiplyScalar(0.42).lerp(TEINTE[f], Math.min(1, 0.25 + x.f * 0.6)).multiplyScalar(0.45 + x.f * 0.75); x.encre.color.copy(BLANC).multiplyScalar(0.75 + x.f * 1.3); });
    if (libre) { const on = at !== null && (k > 0.02 || q); if (on) { const p = this.tain3(at), s = V(p.x + 3.4, p.y + 3.2, p.z + 2.4); this.rai(s, p, 0.12 + k * 0.22, new Color(1, 0.86, 0.55), (q ? 0.35 : 0.55 * k) * (0.9 + Math.sin(t * 20) * 0.06 * b)); if (this.rnd(0, 1) < dt * 30 * k) this.jette({ p: p.clone().add(V(this.rnd(-0.5, 0.5), this.rnd(-0.6, 0.6), 0.5)), v: p.clone().sub(p).add(V(0, 0, -0.9)), vie: 0.5, taille: 0.03, c: this.signe(at).c, sorte: 0, poids: 0 }); } else this.rayon.visible = false; }
    this.vies.debut(); if (!this.issue && this.pv > 0) { const n = 10, on = Math.ceil((this.pv / Math.max(1, w.max)) * n), y = this.f.pos.y + (this.large ? 0.28 : 0.1); for (let i = 0; i < n; i++) this.vies.pose(V(this.f.pos.x + (i - (n - 1) / 2) * (this.large ? 0.2 : 0.14), y, this.f.pos.z + 1), this.large ? 0.07 : 0.05, i < on ? VIE : VERRE, i < on ? 0.9 : 0.2); } this.vies.fin();
  }
  /** Le miroir se tourne vers lui, et le soleil gardé part d'un trait. */
  private async darde(moi: Exorciste, i: number, n: number, pari: boolean) {
    const x = this.miroirs[i]!, C = this.signe(i).c, p = this.tain3(i).clone(), l = this.large, me = moi.g.position, c = this.f.centre(V()); moi.passe("lit"); moi.vise.copy(p); moi.trace = 1; this.o.sound("pose"); this.gainV = 0.7; x.f = 3; const cote = p.x > 0 ? -1 : 1;
    await this.plan({ p: V(me.x - cote * (l ? 1.3 : 0.85), 1.5, me.z + 1.3), c: V(p.x * 0.7, 2, p.z), f: l ? 48 : 66 }, { p: V(me.x - cote * 0.8, 1.6, me.z + 0.9) }, 460); moi.passe("pousse"); x.tour = cote * 1.1; this.o.sound("frappe"); this.r.obturateur = 0.8; if (this.libre) { this.cur.p.set(cote * (l ? 2.5 : 1.35), 2.5, 4.9); this.cur.c.set(p.x * 0.35, 1.9, 0); this.cur.f = l ? 56 : 76; this.coupe(); } const f = this.f; this.lampe.color.copy(C); this.lampe.position.copy(c).add(V(0, 0.4, 1)); let coup = false;
    await this.an.joue(720, (k) => { const v = Math.min(1, k * 3.4), g = k < 0.3 ? v : 1 - (k - 0.3) / 0.7; this.rai(p, p.clone().lerp(c, v), 0.3 * (0.35 + g * 0.65), C, 2.4 * g); this.lampeV = 6 * g; if (v >= 1 && !coup) { coup = true; this.an.ralentit(0.35, 360); this.o.sound("forte"); this.lumiere(c, 13, C); this.eclats(c, 24, 4.4, C); this.frappe(c, 0.7); this.secoue(0.45); this.choque(f, c, C); f.encaisse(pari ? 1 : 2, -cote * 0.5); this.pv = Math.max(0, this.pv - n); this.dis("mien", c.clone().add(V(0, 0.8, 0)), n); } }, droit, true); this.rayon.visible = false; this.lampeV = 0; this.r.obturateur = 0.55; this.gainV = 1; if (pari) { this.dis("mot", c.clone().add(V(0, 1.2, 0)), 1); } await this.an.attend(420, true);
  }
  /** Bien vu : il bondit dans le miroir qui l'attendait, et s'y retrouve pris, tout petit, derrière la glace. */
  private async pris(i: number, n: number, mien: boolean) {
    const x = this.miroirs[i]!, C = this.signe(i).c, p = this.tain3(i).clone(), f = this.f, de = f.pos.clone(), l = this.large, moi = this.moi; if (mien && moi) { moi.passe("lit"); moi.vise.copy(p); moi.trace = 1; this.gainV = 0.75; await this.plan({ p: V(moi.g.position.x - 2.1, 1.35, moi.g.position.z - 1.3), c: V(moi.g.position.x + 0.1, 1.5, moi.g.position.z - 0.2), f: l ? 44 : 60 }, { p: V(moi.g.position.x - 1.9, 1.5, moi.g.position.z - 1.5) }, 480); }
    x.f = 2.6; const v = { p: V(p.x * 0.55, p.y + 0.15, p.z + (l ? 4.4 : 4.1)), c: p.clone().lerp(de.clone().setY(1.8), 0.25), f: l ? 46 : 60 }; if (this.libre) { this.cur.p.copy(v.p).add(V(0, 0.3, 0.9)); this.cur.c.copy(v.c); this.cur.f = v.f; this.coupe(); } void this.va(v, 900); this.o.sound("assaut"); f.rage = 1; this.r.obturateur = 0.9; const but = V(p.x, p.y - 2 * 0.2, p.z + 0.1); await this.an.joue(420, (k) => { f.pos.lerpVectors(de, but, k); f.enfle = this.taille * (1 - 0.72 * k); }, (k) => k * k, true); f.enfle = 0.2; this.r.obturateur = 0.55; this.an.ralentit(0.3, 420); this.o.sound("brise"); this.voile(1, 1, 1, this.o.reduced ? 0.1 : 0.5); this.secoue(0.6); this.frappe(p, 1); this.lumiere(p, 14, C); for (let k = 0; k < 40 * this.r.r.eclats; k++) { const a = this.rnd(0, 6.28); this.jette({ p: p.clone().add(V(Math.cos(a) * 0.5, Math.sin(a) * 0.7, 0.1)), v: V(Math.cos(a) * this.rnd(1, 3.4), Math.sin(a) * this.rnd(1, 3.4), this.rnd(0.4, 2.4)), vie: this.rnd(0.7, 1.4), taille: this.rnd(0.03, 0.09), c: k % 2 ? VERRE : C, sorte: 1, poids: 0.7 }); }
    f.rage = 0; f.surprise = 1; x.v = 1; this.pv = Math.max(0, this.pv - n); this.dis(mien ? "double" : "degats", p.clone().add(V(0, 0.95, 0)), n); this.dis("mot", p.clone().add(V(0, 1.35, 0)), 0); if (moi && mien) moi.passe("joie"); await this.an.joue(900, () => { f.vertige = 1; x.tour = Math.sin(this.t * 22) * 0.06; f.pos.x = but.x + Math.sin(this.t * 30) * 0.02; }, droit, true); f.vertige = 0;
    if (this.pv > 0) { await this.an.joue(420, (k) => { f.pos.lerpVectors(but, this.chez, k); f.enfle = this.taille * (0.28 + 0.72 * k); }, sort, true); f.enfle = this.taille; } this.gainV = 1;
  }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    this.joue_ = true; this.conduit(); const me = this.m.me, moi = this.moi, w = this.w, nx = next.world as Vue, mien = ev.find((e) => e.s === me && ["suit", "devance", "pari-rate"].includes(e.k)), rate = ev.find((e) => e.s === me && e.k === "glisse"), at = this.accroche ?? Math.max(0, w.forms.indexOf(w.form)), mue = ev.find((e) => e.k === "mue"), cible = mue ? w.forms.indexOf(mue.x as sceaux.Form) : at, dev = ev.filter((e) => e.k === "devance");
    if (rate && moi) await this.monRate(moi, this.signe(at).c, this.signe(at).g); this.rayon.visible = false;
    if (mien && moi && mien.k !== "devance") await this.darde(moi, at, mien.n!, mien.k === "pari-rate"); await this.recule(mien || rate ? 340 : 180); this.ratent(ev.filter((e) => e.k === "glisse"));
    await this.volee(ev.filter((e) => e.s !== me && (e.k === "suit" || e.k === "pari-rate")), async (e, i) => { const C = TEINTE[w.form], c = this.f.centre(V()).add(V(this.rnd(-0.3, 0.3), this.rnd(-0.3, 0.3), 0.3)); await this.sonCoup(i, e.s!, { c: C, signe: this.packs.jeu.geo[`signe-${w.form}`]!, but: c, part: "pousse", dit: ["degats", e.n], touche: () => { this.f.encaisse(0.8, c.x > 0 ? 0.4 : -0.4); this.choque(this.f, c, C); this.pv = Math.max(0, this.pv - e.n!); } }); });
    if (dev.length) { const moiD = mien?.k === "devance", n = dev.reduce((s, e) => s + e.n!, 0); await this.pris(moiD ? at : Math.max(0, cible), n, moiD); await this.recule(360); }
    for (const e of ev) {
      if (e.k === "assaut") { await this.va({ p: V(this.large ? 1.9 : 1, 2.5, 8.9), c: V(0, 1.7, 1), f: this.champ(this.large ? 3 : 2, 2.3, 8.3) }, 360); await this.fonce(this.f, this.chez, this.taille, nx.circle); }
      if (e.k === "volte") { this.o.sound("alerte"); this.dis("mot", this.f.centre(V()).add(V(0, 1, 0)), 2); for (const x of this.miroirs) x.tour = -6.28; this.f.vertige = 1; await this.an.attend(760, true); this.f.vertige = 0; }
      if (e.k === "mue" && !this.finit(next)) await this.mue(e.x as sceaux.Form);
      if (e.k === "fige") { this.pv = 0; this.an.ralentit(0.5, 500); await this.dissout(this.f, TEINTE[this.forme]); this.dis("mot", this.chez.add(V(0, 2.2, 0)), 3); await this.an.attend(300, true); }
      if (e.k === "arrive") { const x = nx.form; for (const c of this.corpsF) c.g.visible = false; this.m = { ...this.m, world: { ...w, forms: nx.forms, form: nx.form, hp: nx.hp, max: nx.max } as never }; this.dispose(); this.montre(x); this.pv = nx.hp; await this.surgit(this.f); this.dis("mot", this.f.centre(V()).add(V(0, 0.9, 0)), 4); await this.an.attend(300, true); }
    }
    if (ev.some((e) => e.k === "cercle-rompu")) await this.rompu([this.f]); else if (ev.some((e) => e.k === "aube")) { await this.jour([this.f]); } else if (this.finit(next)) await this.gagne();
  }
  /** Il fond, coule d'un corps dans l'autre ; le miroir de sa nouvelle forme s'allume. */
  private async mue(x: sceaux.Form) { const a = this.f, C = TEINTE[x], i = this.w.forms.indexOf(x), c = a.centre(V()); this.o.sound("lit"); this.miroirs.forEach((y, k) => { y.v = k === i ? 1 : 0.22; if (k === i) y.tour = 3.14; }); await this.an.joue(330, (k) => { a.peau.dissous.value = k * 0.85; a.enfle = this.taille * (1 + 0.16 * k); }, droit, true); this.montre(x); a.peau.dissous.value = 0; a.enfle = this.taille; const f = this.f; f.pos.copy(this.chez); f.enfle = this.taille; f.peau.vif.value = 0.35 + 0.35 * (this.pv / Math.max(1, this.w.max)); for (let k = 0; k < 24 * this.r.r.eclats; k++) { const q = this.rnd(0, 6.28); this.jette({ p: c.clone().add(V(Math.cos(q) * 0.7, Math.sin(q) * 0.8, 0.2)), v: V(-Math.sin(q) * 1.6, Math.cos(q) * 1.6, 0.3), vie: 0.6, taille: 0.05, c: C, sorte: 0, poids: 0 }); } await this.an.joue(420, (k) => { f.peau.dissous.value = 0.85 * (1 - k); }, elan, true); f.peau.dissous.value = 0; await this.an.attend(220, true); }
  /** Portrait de groupe : la caméra recule hors du grand miroir doré, et l'équipe y est, avec le fléau endormi devant. */
  protected override async fete(l: Exorciste[]) {
    this.dort = true; this.aligne(l); this.rayon.visible = false; const f = this.cadreFete(), W = this.large, G = this.miroirs[0]!; this.miroirs.forEach((x, i) => { x.g.visible = i === 0; }); G.g.children[1]!.visible = G.g.children[2]!.visible = false; G.g.rotation.set(0, 0, 0); G.g.position.set(0, W ? 1.52 : 1.6, 6.15); G.g.scale.set(W ? 1.9 : 1.02, W ? 1.12 : 1.28, 1); for (const c of this.corpsF) c.g.visible = false; const b = this.f; b.g.visible = true; b.peau.dissous.value = 0; b.peau.vif.value = 0.7; b.enfle = 0.2; b.sommeil = 1; b.pos.set(W ? 1.1 : 0.42, 0.25, 5.3); b.vise.set(0, 1, 9); for (const a of l) { a.gai = true; a.passe("pret"); }
    const fin = this.voit(f); this.cur.p.set(0, 1.5, 6.9); this.cur.c.set(0, 1.5, 4); this.cur.f = W ? 50 : 62; this.coupe(); this.lampe.color.setRGB(1, 0.9, 0.7); this.lampe.position.set(0.8, 2.2, 6.6); this.lampeV = 3; await this.an.attend(360, true); this.voile(1, 1, 1, 0.45); this.o.sound("compte"); void this.va(fin, 2100); await this.an.attend(500, true); for (const [i, a] of l.entries()) a.passe(i % 2 ? "joie" : "salue"); await this.an.attend(1700, true); for (const a of l) a.passe("pret"); void entre; void doux;
  }
  protected override cadreFete(): Cadre { const l = this.large; return { p: V(0, 1.55, 9.4), c: V(0, l ? 1.5 : 1.6, 4.4), l: l ? 2.9 : 1.42, h: l ? 1.75 : 2.05 }; }
  protected override range() { super.range(); this.vies.detruit(); for (const f of this.corpsF) f.detruit(); }
}
