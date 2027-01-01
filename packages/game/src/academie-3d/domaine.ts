import type { sceaux } from "@p2/pedagogy/client";
import { Color, Group, Mesh, MeshBasicMaterial } from "three";
import { TEINTE_LOI } from "../academie-des-sceaux/decor";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { doux, droit, entre } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V } from "../trois-d/scene";
import { DECOR_VIDE } from "./lieux";
import { disque } from "./lumieres";
import { Lampes, ModeScene, premier, type Cadre, type PacksMode, type Point } from "./mode";
import { TEINTES } from "./sceau";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.DomaineView;
const MURS = 8, EMPRISE = new Color(0.72, 0.62, 1), BLANC = new Color(1, 1, 1);
/** Ciel, horizon et trait de chaque loi. */
const LOIS = Object.fromEntries(Object.entries(TEINTE_LOI).map(([k, [a, b, c]]) => [k, { haut: new Color(a).multiplyScalar(0.55), bas: new Color(b).multiplyScalar(0.62), trait: new Color(c) }]));
/**
 * Domaine absolu. Une plate-forme dans le vide, quatre stèles ; on lance sa lumière dans l'une d'elles. Qui ouvre son domaine
 * change le ciel entier : sa loi brille au-dessus, ceinte de ses murs. Chaque fissure fait éclater un mur.
 */
export class DomaineScene extends ModeScene<Vue> {
  private steles: { g: Group; feu: MeshBasicMaterial; f: number; v: number }[]; private loi: string | null = null; private grand = new Group(); private sceauLoi: Mesh; private feuLoi: MeshBasicMaterial; private murs: ReturnType<typeof disque>[]; private debout = 0; private grandV = 0; private grandK = 0; private vies: Lampes; private haut0: Color; private bas0: Color; private nue0: Color; private tenu = 0; private reste = 0;
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) {
    super(r, packs, m, o, DECOR_VIDE); const G = packs.jeu.geo; this.steles = this.w.topics.map((_, k) => { const g = new Group(), feu = this.tient(new MeshBasicMaterial({ toneMapped: false })), x = this.piece(G.stele!, this.mat), y = new Mesh(packs.sceaux.geo[`glyphe-${k % 5}`]!, feu); y.position.set(0, 0.22, 0.15); y.scale.setScalar(0.5); g.add(x, y); this.s.add(g); return { g, feu, f: 1, v: 1 }; });
    this.feuLoi = this.tient(new MeshBasicMaterial({ toneMapped: false })); this.sceauLoi = new Mesh(G["signe-unique"]!, this.feuLoi); this.grand.add(this.sceauLoi); this.murs = Array.from({ length: MURS }, () => { const d = disque(new Color(1, 1, 1), this.temps); d.u.fond.value = 0; this.grand.add(d.m); return d; }); this.grand.position.set(0, this.large ? 5.1 : 5.6, -4.2); this.s.add(this.grand); this.vies = new Lampes(G.vie!, 40); this.s.add(this.vies.m);
    const u = this.loin!.u; this.haut0 = u.haut.value.clone(); this.bas0 = u.bas.value.clone(); this.nue0 = u.nuee.value.clone(); this.tenue = ["pret", "recule", "tient"]; this.arc = 0.7; this.regard.set(0, 2, 0); this.pose(); this.coupe();
  }
  private siege(k: number) { const l = this.large, e = k === 0 || k === 3, s = k < 2 ? -1 : 1; return V(s * (e ? (l ? 2.75 : 1.28) : l ? 0.95 : 0.47), (l ? 1.75 : 1.95) + (e ? 0 : 0.75), e ? 0.9 : -0.6); }
  protected dispose() { const d = this.w.domain; this.loi = d?.law ?? null; this.debout = Math.min(MURS, d?.walls ?? 0); this.reste = d?.left ?? 0; this.grandV = d ? 1 : 0; if (d) this.prend(d.law); this.tenu = this.m.me === null ? 0 : this.w.agents[this.m.me]!.hold; this.steles.forEach((s, k) => { s.v = d?.law === "unique" ? (d.topic === k ? 1.7 : 0.25) : 1; }); }
  private prend(l: string) { this.sceauLoi.geometry = this.packs.jeu.geo[`signe-${l}`]!; const c = LOIS[l]!.trait; for (const d of this.murs) (d.m.material as unknown as { uniforms: { c: { value: Color } } }).uniforms.c.value.copy(c); }
  protected points(): Point[] { return this.steles.map((s) => ({ p: s.g.position.clone().add(V(0, 0.14, 0.1)), r: this.large ? 0.62 : 0.44 })); }
  protected signe(at: number) { const p = this.m.pick as { act?: string; law?: string } | null; return p?.act === "ouvrir" && p.law ? { g: this.packs.jeu.geo[`signe-${p.law}`]!, c: LOIS[p.law]!.trait } : p?.act === "briser" ? { g: this.packs.sceaux.geo["glyphe-3"]!, c: TEINTES[3]! } : { g: this.packs.sceaux.geo[`glyphe-${at % 5}`]!, c: p?.act === "puiser" ? EMPRISE : TEINTES[at % 5]! }; }
  protected cadres(): { choix: Cadre; question: Cadre; fin?: Cadre } { const l = this.large, d = !!this.w.domain; return { choix: { p: V(0, 2.2, 9), c: V(0, d ? (l ? 2.95 : 3.2) : l ? 2.35 : 2.5, 0), l: 2, h: d ? (l ? 2.95 : 3.5) : l ? 2.45 : 3.1 }, question: { p: V(0, 2.4, 7.6), c: V(0, 2.5, 0), l: l ? 2.6 : 1.9, h: 1.8 } }; }
  protected override bouge(dt: number, t: number) {
    super.bouge(dt, t); const b = this.o.reduced ? 0.25 : 1, at = this.accroche, k = this.viseur?.force ?? 0, L = this.loi ? LOIS[this.loi]! : null, q = 1 - Math.exp(-dt * 2.6), u = this.loin!.u; u.haut.value.lerp(L ? L.haut : this.haut0, q); u.bas.value.lerp(L ? L.bas : this.bas0, q); u.nuee.value.lerp(L ? L.bas : this.nue0, q);
    this.steles.forEach((s, i) => { const p = this.siege(i), on = at === i && !this.joue_; s.g.position.set(p.x, p.y + Math.sin(t * 0.9 + i * 1.7) * 0.05 * b, p.z + (on ? 0.12 + k * 0.1 : 0)); s.g.rotation.set(0, -p.x * 0.1 + Math.sin(t * 0.5 + i) * 0.05 * b, Math.sin(t * 0.7 + i * 2) * 0.015 * b); const e = this.large ? 0.72 : 0.58; s.g.scale.setScalar(e * (on ? 1.05 : 1)); s.f += (s.v * (on ? 1.7 + k : 1) - s.f) * (1 - Math.exp(-dt * 6)); s.feu.color.copy(TEINTES[i % 5]!).multiplyScalar(0.3 + 0.95 * s.f); });
    this.grandK += (this.grandV - this.grandK) * (1 - Math.exp(-dt * 5)); this.grand.visible = this.grandK > 0.01 && !this.issue; this.sceauLoi.scale.setScalar(Math.max(0.01, this.grandK) * 0.85); this.sceauLoi.rotation.y = Math.sin(t * 0.4) * 0.3 * b; if (L) this.feuLoi.color.copy(L.trait).multiplyScalar(1.5 + 0.2 * Math.sin(t * 2)); this.murs.forEach((d, i) => { const vu = i < this.debout; d.u.force.value += ((vu ? 1 : 0) - d.u.force.value) * (1 - Math.exp(-dt * 8)); d.m.visible = d.u.force.value > 0.02; d.m.scale.setScalar((0.78 + i * 0.16) * Math.max(0.01, this.grandK)); d.m.rotation.z = t * (i % 2 ? -0.12 : 0.1) * b; });
    this.vies.debut(); if (!this.issue) { const a = this.moi, max = this.w.holdMax; if (a) { const p = a.g.position; for (let i = 0; i < max; i++) { const z = (i - (max - 1) / 2) * 0.34; this.vies.pose(V(p.x + Math.sin(z) * 0.62, p.y + 1.62 + Math.cos(z) * 0.42 + Math.sin(t * 2 + i) * 0.01 * b, p.z - 0.1), i < this.tenu ? 0.038 : 0.026, EMPRISE, i < this.tenu ? 0.95 + 0.2 * Math.sin(t * 4 + i) : 0.08); } } if (L) for (let i = 0; i < Math.min(6, this.reste); i++) this.vies.pose(this.grand.position.clone().add(V((i - (Math.min(6, this.reste) - 1) / 2) * 0.24, -1.5 - this.debout * 0.14, 0)), 0.06, L.trait, 1.2); } this.vies.fin();
  }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    this.joue_ = true; this.conduit(); const me = this.m.me, moi = this.moi, mine = ev.find((e) => e.s === me && ["frapper", "puiser", "fissure", "rate", "ouverture-ratee"].includes(e.k)), ouvre = ev.find((e) => e.k === "domaine" && e.s === me), at = this.accroche ?? 0, sg = this.signe(at), choisi = this.m.pick as { act?: string } | null, loiP = this.grand.position.clone().add(V(0, 0, 0.3));
    if (mine && (mine.k === "rate" || mine.k === "ouverture-ratee") && moi) await this.monRate(moi, sg.c, sg.g);
    else if (mine?.k === "frapper" && moi) { const k = mine.t!, p = this.siege(k).add(V(0, 0.14, 0.25)); await this.monCoup(moi, { c: TEINTES[k % 5]!, signe: this.packs.sceaux.geo[`glyphe-${k % 5}`]!, but: p, fort: mine.n! >= 12, arme: "recule", part: "jette", taille: 0.45, arc: 0.5, dit: ["gain", mine.n], touche: () => { this.steles[k]!.f = 4; this.tenu = Math.min(this.w.holdMax, this.tenu + 1); } }); }
    else if (mine?.k === "puiser" && moi) await this.puise(moi.g.position, mine.t!, mine.n!);
    else if (mine?.k === "fissure" && moi) await this.monCoup(moi, { c: TEINTES[3]!, signe: this.packs.sceaux.geo["glyphe-3"]!, but: loiP, fort: true, arme: "recule", part: "jette", taille: 0.6, dit: ["mot", 0], touche: () => this.fissure() });
    else if (!mine && moi && choisi?.act === "ouvrir" && !ouvre) await this.an.attend(300, true);
    await this.recule(mine ? 360 : 200); this.ratent(ev.filter((e) => e.k === "rate" || e.k === "ouverture-ratee")); const l = ev.filter((e) => e.s !== me && ["frapper", "puiser", "fissure"].includes(e.k));
    await this.volee(l, async (e, i) => { const k = (e.t ?? 0) % 5, f = e.k === "fissure"; await this.sonCoup(i, e.s!, { c: f ? TEINTES[3]! : TEINTES[k]!, signe: this.packs.sceaux.geo[`glyphe-${f ? 3 : k}`]!, but: f ? loiP.clone() : this.siege(e.t ?? 0).add(V(this.rnd(-0.2, 0.2), this.rnd(-0.2, 0.3), 0.2)), part: "jette", touche: () => { if (f) this.fissure(); else this.steles[e.t ?? 0]!.f = 2.6; } }); });
    for (const e of ev) {
      if (e.k === "tribut") { this.dis("mot", loiP, 1); this.lumiere(loiP, 9, this.feuLoi.color); await this.an.attend(600, true); }
      if (e.k === "domaine-brise") { await this.va({ p: V(0, 2.6, 7.4), c: V(0, 4.4, -2), f: this.champ(1.9, 2.6, 9) }, 380); this.an.ralentit(0.35, 420); this.o.sound("brise"); this.secoue(0.7); this.voile(1, 1, 0.95, 0.6); this.eclats(loiP, 40, 6, BLANC); this.debout = 0; this.grandV = 0; this.loi = null; await this.an.attend(900, true); }
      if (e.k === "domaine-fini" || e.k === "domaine-recouvert") { this.o.sound("apaise"); this.grandV = 0; this.debout = 0; this.loi = null; await this.an.attend(600, true); }
      if (e.k === "choc") { this.o.sound("eclair"); for (let i = 0; i < 3; i++) { this.voile(i % 2 ? 1 : 0.7, 0.5, i % 2 ? 0.6 : 1, 0.35); this.secoue(0.35); this.loin!.u.eclair.value = 1.4; await this.an.attend(200, true); } }
      if (e.k === "domaine") await this.ouvre(e, next);
    }
    for (const s of this.steles) s.v = 1; if (this.finit(next)) await this.conclut(premier((next.world as Vue).agents.map((a) => a.points), me));
  }
  private fissure() { this.debout = Math.max(0, this.debout - 1); this.o.sound("brise"); this.secoue(0.3); this.eclats(this.grand.position, 18, 4, this.loi ? LOIS[this.loi]!.trait : BLANC); }
  /** Puiser : la lumière de la stèle coule vers mes mains. */
  private async puise(p: { x: number; z: number }, k: number, n: number) { const s = this.siege(k).add(V(0, 0.2, 0.2)), a = this.moi!, C = TEINTES[k % 5]!, mains = V(p.x, 1.35, p.z - 0.5); a.passe("lit"); this.mien.g.visible = false; this.o.sound("lit"); void this.plan({ p: V(p.x + (this.large ? 1.5 : 1.05), 1.7, p.z + 1.5), c: V(s.x * 0.5, 1.9, 1.5), f: this.large ? 48 : 66 }, { p: V(p.x + 0.9, 1.75, p.z + 1.2) }, 1300); let j = 0; await this.an.joue(1100, (q) => { while (j < q * 34 * this.r.r.eclats) { j++; const d = mains.clone().sub(s); this.jette({ p: s.clone().add(V(this.rnd(-0.2, 0.2), this.rnd(-0.3, 0.3), 0)), v: d.multiplyScalar(1.5).add(V(this.rnd(-0.6, 0.6), this.rnd(0, 1), 0)), vie: 0.62, taille: 0.05, c: C, sorte: 0, poids: 0, frein: 0.1 }); } this.steles[k]!.f = 2.5 * (1 - q); this.lampe.color.copy(C); this.lampe.position.copy(mains); this.lampeV = q * 3; }, droit, true); this.tenu = Math.min(this.w.holdMax, this.tenu + 2); this.o.sound("indice"); this.dis("gain", mains.clone().add(V(0, 0.5, 0)), n); await this.an.attend(420, true); this.lampeV = 0; }
  /** Un domaine s'ouvre : le sceau de la loi monte, éclate, et le ciel prend sa couleur. */
  private async ouvre(e: SceneEvent, next: SceneModel) {
    const l = e.x!, L = LOIS[l]!, a = this.eleves.get(e.s!), de = a ? a.g.position.clone().add(V(0, 1.5, -0.4)) : V(0, 1.6, 4), x = this.mien, mien = e.s === this.m.me; x.libre = false; x.montre(this.packs.jeu.geo[`signe-${l}`]!, L.trait); x.g.visible = true; x.eclat = 2.6; x.halo = 1; x.trace = 1; x.fond = 0.4; x.tour = 6; x.g.rotation.set(0, 0, 0); x.g.position.copy(de); x.g.scale.setScalar(0.3); a?.passe("brandit"); this.gainV = 0.3; this.lampe.color.copy(L.trait); this.lampe.position.copy(de); this.lampeV = 4; this.o.sound("alerte");
    if (a) await this.plan({ p: a.g.position.clone().add(V(0.9, 1.1, -2.1)), c: a.g.position.clone().add(V(0, 1.7, 0)), f: this.large ? 48 : 64 }, { p: a.g.position.clone().add(V(0.6, 1, -1.9)) }, mien ? 900 : 620); const but = this.grand.position.clone(), c = this.voit({ p: V(0, 2, 9), c: V(0, this.large ? 2.95 : 3.3, 0), l: 2, h: this.large ? 2.95 : 3.6 }); this.cur.p.copy(c.p); this.cur.c.copy(c.c); this.cur.f = c.f; this.coupe(); this.o.sound("domaine");
    await this.an.joue(620, (k) => { x.g.position.lerpVectors(de, but, k); x.g.scale.setScalar(0.3 + k * 0.9); this.lampe.position.copy(x.g.position); }, entre, true); this.loi = l; this.prend(l); this.grandV = 1; this.grandK = 1.35; this.debout = Math.min(MURS, (next.world as Vue).domain?.walls ?? 3); this.reste = (next.world as Vue).domain?.left ?? 0; x.g.visible = false; this.gainV = 1.15; this.lampeV = 0; this.frappe(but, 1); this.secoue(0.6); this.voile(L.trait.r, L.trait.g, L.trait.b, 0.55); this.lumiere(but, 18, L.trait); this.eclats(but, 36, 6, L.trait); this.dis("mot", but.clone().add(V(0, -1.3, 0)), 10 + Object.keys(LOIS).indexOf(l)); await this.an.joue(900, (k) => { for (let i = 0; i < 1; i++) this.jette({ p: V(this.rnd(-3, 3), this.rnd(0.5, 5), this.rnd(-3, 3)), v: V(0, this.rnd(-0.3, 0.6), 0), vie: 1, taille: 0.05, c: L.trait, sorte: 0, poids: 0 }); void k; }, doux, true); this.gainV = 1;
  }
  protected override range() { super.range(); this.vies.detruit(); for (const d of this.murs) d.detruit(); }
}
