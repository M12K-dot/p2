import type { sceaux } from "@p2/pedagogy/client";
import { Color } from "three";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import type { Rendu } from "../trois-d/rendu";
import { V } from "../trois-d/scene";
import { DECOR_TERRASSE } from "./lieux";
import { Lampes, ModeScene, premier, type Cadre, type PacksMode, type Point } from "./mode";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.TechniquesView;
/** Une couleur par technique. */
const TECH: Record<string, Color> = { frappe: new Color(1, 0.72, 0.4), pari: new Color(0.3, 0.95, 0.9), serment: new Color(1, 0.3, 0.6), "brule-vie": new Color(1, 0.34, 0.1), echo: new Color(0.5, 0.55, 1), sel: new Color(0.36, 0.62, 0.95), dernier: new Color(1, 0.55, 0.15), silence: new Color(0.62, 0.45, 1), montee: new Color(0.5, 1, 0.35), miroir: new Color(0.4, 0.8, 0.95) };
const VIE = new Color(0.35, 1, 0.62), BAS = new Color(1, 0.3, 0.2), N = 6;
/** Techniques maudites : un cercle de duellistes sous la pluie. On vise, la lumière se tend comme une corde, et elle part. À terre, on souffle un tour. */
export class TechniquesScene extends ModeScene<Vue> {
  private vies: Lampes; private pv: number[] = []; private bulles: number[] = [];
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) { super(r, packs, m, o, DECOR_TERRASSE); this.vies = new Lampes(packs.jeu.geo.vie!, 150); this.s.add(this.vies.m); this.arc = 0.18; this.tenue = ["pret", "bande", "tient"]; this.regard.set(0, 1.5, 0); this.pose(); this.coupe(); }
  private get autres() { const me = this.m.me ?? -1; return this.m.seats.map((s) => s.i).filter((i) => i !== me); }
  /** Place d'un duelliste autour du cercle : les pairs à droite, les impairs à gauche, en partant du fond. */
  private siege(i: number) { const l = this.autres, n = l.length, k = l.indexOf(i), c = Math.ceil(k / 2) * (k % 2 ? -1 : 1) + (n % 2 ? 0 : 0.5), pas = Math.min(0.62, 2.3 / Math.max(1, n - 1)), a = c * pas, R = this.large ? 3.3 : 1.72; return V(Math.sin(a) * R, 0, 0.9 - Math.cos(a) * (this.large ? 2.5 : 2.3) + (n > 5 && k % 2 ? 0.5 : 0)); }
  protected override pose() {
    if (this.issue) return; const me = this.m.seats.find((s) => s.me), moi: [number, number][] = [[0, 5.85]], l = this.autres.slice(0, this.r.r.agents - (me ? 1 : 0)); if (me) this.range2(moi, [me]); for (const i of l) { const p = this.siege(i); this.range2([[p.x, p.z]], [this.m.seats[i]!]); const a = this.eleves.get(i)!; a.place(p, 0); a.face(V(0, 0, 5.6), true); } for (const a of this.eleves.values()) a.passe(this.tenue[0]); this.dispose(); this.mien.libre = true;
  }
  protected dispose() { const w = this.w; this.pv = w.agents.map((a) => a.life); this.bulles = []; for (const a of this.eleves.values()) { const g = w.agents[a.i]!; a.passe(g.out ? "souffle" : this.tenue[0]); } }
  protected points(): Point[] { const w = this.w, l = this.autres, tous = l.every((i) => w.agents[i]!.out); return l.map((i) => ({ p: this.siege(i).add(V(0, w.agents[i]!.out ? 0.75 : 1.28, 0.2)), r: 0.4, vu: tous || !w.agents[i]!.out })); }
  protected override choisi(pick: unknown) { const on = (pick as { on?: number } | null)?.on, k = typeof on === "number" ? this.autres.indexOf(on) : -1; return k < 0 ? null : k; }
  private tech(x?: string) { const p = this.m.pick as { tech?: number } | null, id = x ?? (p?.tech === undefined || p.tech < 0 || this.m.me === null ? "frappe" : this.w.agents[this.m.me]!.techs[p.tech]!.id); return { g: this.packs.jeu.geo[`signe-${id}`]!, c: TECH[id]!, id }; }
  protected signe() { return this.tech(); }
  protected cadres(): { choix: Cadre; question: Cadre; fin?: Cadre } { const l = this.large; return { choix: { p: V(0, 2.5, 9), c: V(0, l ? 1.75 : 1.95, 0), l: l ? 3.2 : 2.15, h: l ? 2.15 : 2.9 }, question: { p: V(0, 2.3, 7.4), c: V(0, 2, 0), l: 1.7, h: 1.5 } }; }
  protected override bouge(dt: number, t: number) {
    super.bouge(dt, t); const b = this.o.reduced ? 0.25 : 1, w = this.w, me = this.m.me, libre = !this.joue_ && !this.issue; this.vies.debut();
    for (const [k, i] of [...this.autres, ...(me === null ? [] : [me])].entries()) { if (this.issue) break; const moi = i === me, a = this.eleves.get(i), p = moi ? V(0, 0, 5.85) : this.siege(i), part = Math.max(0, this.pv[i]!) / w.lifeMax, n = Math.ceil(part * N), c = part <= 0.34 ? BAS : VIE, h = a ? (a.posture === "souffle" ? 1.35 : 1.98 * Math.min(1.05, a.corps_.taille)) : 1.5, pas = moi ? 0.1 : 0.115; if (moi && !this.large) continue; for (let j = 0; j < N; j++) this.vies.pose(p.clone().add(V((j - (N - 1) / 2) * pas, h + Math.sin(t * 1.7 + j * 0.6 + k) * 0.012 * b, 0)), j < n ? 0.042 : 0.028, c, j < n ? 1.1 : 0.06); if (!a) for (let j = 0; j < 3; j++) this.vies.pose(p.clone().add(V(0, 0.7 + j * 0.24, 0)), 0.11 - j * 0.02, TECH.silence!, 0.5); }
    this.vies.fin(); if (libre) for (const [i, a] of this.eleves) { if (w.agents[i]!.out) a.passe("souffle"); if (i !== me) a.vise.lerp(V(0, 1.5, 5.8), 1 - Math.exp(-dt * 4)); } void this.bulles;
  }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    this.joue_ = true; this.conduit(); const me = this.m.me, moi = this.moi, w = this.w, nx = next.world as Vue, coeur = (i: number) => (i === me ? V(0, 1.45, 5.3) : this.siege(i).add(V(0, 1.32, 0.25))), touche = (i: number, n: number) => { const a = this.eleves.get(i); this.pv[i] = Math.max(0, this.pv[i]! - n); if (a) { a.passe("touche"); a.vent = 0.8; } };
    for (const e of ev) if (e.k === "debout") { this.pv[e.s!] = nx.lifeMax * 0.67; this.eleves.get(e.s!)?.passe("pret"); this.onde(this.siege(e.s!).setY(0.05), VIE, 2, 0.7); }
    const mien = ev.find((e) => e.k === "technique" && e.s === me), rate = ev.find((e) => e.k === "technique-ratee" && e.s === me); if (rate && moi) { const s = this.tech(rate.x); await this.monRate(moi, s.c, s.g); }
    if (mien && moi) { const s = this.tech(mien.x), prix = ev.find((e) => e.k === "prix" && e.s === me); await this.monCoup(moi, { c: s.c, signe: s.g, but: coeur(mien.o!), fort: mien.n! >= 7, arme: "bande", part: "decoche", ms: 480, arc: 0.12, taille: 0.42, dit: [mien.n! >= 7 ? "double" : "mien", mien.n], touche: () => touche(mien.o!, mien.n!) }); if (prix) { this.pv[me!]! -= prix.n!; this.dis("perte", V(0, 1.5, 5), prix.n); } }
    await this.recule(mien || rate ? 340 : 200); this.ratent(ev.filter((e) => e.k === "technique-ratee")); const garde = new Set(ev.filter((e) => e.k === "garde").map((e) => e.s!)); for (const i of garde) { const p = i === me ? V(0, 0.05, 5.6) : this.siege(i).setY(0.05); this.onde(p, TECH.sel!, 2.4, 1); if (i !== me) this.eleves.get(i)?.passe("garde"); }
    const l = ev.filter((e) => e.k === "technique" && e.s !== me); let recu = 0; for (const e of l) if (e.o === me) recu += e.n!;
    await this.volee(l, async (e, i) => { const s = this.tech(e.x); await this.sonCoup(i, e.s!, { c: s.c, signe: s.g, but: coeur(e.o!), fort: e.n! >= 7, part: "decoche", de: this.siege(e.s!).add(V(0, 1.35, 0.3)), dit: e.o === me ? undefined : ["degats", e.n], touche: () => { if (!garde.has(e.o!)) touche(e.o!, e.n!); else this.pv[e.o!]! -= e.n!; if (e.o === me) { this.secoue(0.25); this.voile(s.c.r * 0.5, s.c.g * 0.3, s.c.b * 0.5, 0.14); } } }); }, 230);
    if (recu) { this.dis("perte", V(0, 1.7, 5), recu); await this.an.attend(500, true); }
    for (const e of ev) if (e.k === "a-terre") { const a = this.eleves.get(e.s!); a?.passe("souffle"); this.o.sound("brise"); this.fumee((e.s === me ? V(0, 0.2, 5.6) : this.siege(e.s!).setY(0.2)), 3, TECH.sel!.clone().multiplyScalar(0.14), 0.6); this.dis("mot", coeur(e.s!).add(V(0, 0.1, 0)), e.s === me ? 1 : 0); await this.an.attend(520, true); }
    await this.an.attend(260, true); if (this.finit(next)) await this.conclut(premier(nx.agents.map((a) => a.points), me));
  }
  protected override range() { super.range(); this.vies.detruit(); }
}
