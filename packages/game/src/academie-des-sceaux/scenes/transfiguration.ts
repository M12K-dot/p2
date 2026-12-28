import { sceaux } from "@p2/pedagogy/client";
import { cour } from "../decor";
import { SceauxScene, type Img, type Place } from "../scene";
import { FORME, lignes, medaillon } from "../signes";
import { LUMIERE, TEINTE as T } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.TransfigurationView;
const C = Object.fromEntries(sceaux.FORMS.map((f, i) => [f, LUMIERE[i]!])) as Record<sceaux.Form, string>;

/** Un seul fléau au visage changeant : sa forme du moment au cœur, ses autres formes en couronne, et la trace des précédentes. */
export class TransfigurationScene extends SceauxScene {
  private crew = new Map<number, Place>(); private foe: Img | null = null; private heart: Img | null = null;
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.66; }
  private get h() { return Math.min(this.H * 0.56, this.W * 0.62, 440); }
  private look(f: sceaux.Form) { return { forme: "protee" as const, nature: sceaux.FORMS.indexOf(f) }; }
  protected override fleaux() { return [this.look(this.w.form)]; }
  protected art() { return { fond: cour(this.W, this.H, this.H * 0.58, "nuit"), ...Object.fromEntries(sceaux.FORMS.flatMap((f) => [[`forme-${f}`, medaillon(FORME[f]!, C[f])], [`forme-${f}-on`, medaillon(FORME[f]!, C[f], true)], [`trace-${f}`, lignes(FORME[f]!, C[f], 8)]])) }; }
  protected draw() {
    const w = this.w, small = this.W < 520, agents = Math.min(this.H * 0.2, 130), h = this.h, cx = this.W / 2, pick = this.m.pick as { act?: string; form?: string } | null; this.fond(); this.ambiance(this.sol, { n: 6 });
    this.foe = this.fleau(this.look(w.form), cx, this.sol, h).setDepth(200); this.flotte(this.foe, -6, 2100); this.arc(cx, this.sol - h * 0.45, h * 0.56, w.hp / w.max, T.orchidee, { w: small ? 6 : 9 }).setDepth(190);
    this.heart = this.img(`forme-${w.form}-on`, cx, this.sol - h * 0.16, (h * 0.27) / 120).setDepth(210); this.flotte(this.heart, -6, 2100); if (pick?.act === "suivre") this.choisi(cx, this.sol - h * 0.3, h * 0.36, C[w.form]); this.zone(cx, this.sol - h * 0.4, h * 0.7, h * 0.86, { act: "suivre" });
    // les formes qui peuvent venir, de part et d'autre
    const rest = w.forms.filter((f) => f !== w.form); rest.forEach((f, i) => { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), wide = Math.min(this.W * 0.385, h * 0.95), x = cx + side * wide * (row ? 0.9 : 1), y = this.sol - h * (row ? 0.16 : 0.62), r = small ? 25 : 42, on = pick?.act === "devancer" && pick.form === f; const g = this.img(`forme-${f}${on ? "-on" : ""}`, x, y, (r * 2) / 120).setDepth(230); this.flotte(g, side * 4, 1800 + i * 160); if (on) this.choisi(x, y, r * 1.12, C[f]); this.amis(x + r * 0.7, y - r * 0.8, (c) => c.act === "devancer" && c.form === f, small ? 10 : 15); this.zone(x, y, r * 2.4, r * 2.4, { act: "devancer", form: f }); });
    this.amis(cx - h * 0.2, this.sol - h * 0.02, (c) => c.act === "suivre", small ? 10 : 15);
    // la mémoire des formes vues, en frise
    const seen = w.seen.slice(-(small ? 7 : 10)), u = small ? 20 : 30; seen.forEach((f, i) => { const last = i === seen.length - 1; this.img(`trace-${f}`, cx + (i - (seen.length - 1) / 2) * u * 1.35, small ? 17 : 26, (last ? u * 1.12 : u * 0.82) / 100).setAlpha(last ? 1 : 0.72).setDepth(300); });
    this.cercle(cx, this.H * 0.93, Math.min(this.W * 0.46, 430), this.H * 0.075, w.circle, w.circleMax).setDepth(490); this.crew = this.rangee(this.m.seats, this.H + agents * 0.12, agents);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const of = (s = 0) => this.crew.get(s) ?? { x: this.W / 2, y: this.H }, b = { x: this.W / 2, y: this.sol - this.h * 0.4 }, acts = ev.filter((e) => ["suit", "devance", "pari-rate", "glisse"].includes(e.k)), u = Math.min(0.5, this.W / 1100 + 0.14), k = sceaux.FORMS.indexOf(this.w.form);
    await Promise.all(acts.map(async (e, i) => {
      await this.pas(i, acts.length); const j = ((i * 37) % 60) - 30, good = e.k === "devance"; if (e.k === "glisse") return this.rate(of(e.s), `forme-${this.w.form}`, u); await this.lancer(`forme-${this.w.form}-on`, of(e.s), { x: b.x + j, y: b.y + j / 2 }, { c: String(k), u: good ? u * 1.4 : u });
      this.o.sound(good ? "forte" : "frappe"); this.onde(b.x + j, b.y, good ? 130 : 56, good ? T.citron : C[this.w.form]); this.eclats(b.x + j, b.y, good ? "c" : String(k), good ? 14 : 6); this.chiffre(b.x + j, b.y - 20, String(e.n), good ? T.citron : T.porcelaine, good ? 34 : e.k === "pari-rate" ? 16 : 22); if (good) this.secoue(7);
    }));
    for (const e of ev) {
      const f = this.foe;
      if (e.k === "stupeur" && f) { this.o.sound("lit"); this.tweens.killTweensOf(f); this.onde(b.x, b.y, 150, T.citron, 600); await this.move(f, { angle: { from: -4, to: 4 } }, 90); await this.move(f, { angle: 0 }, 260); }
      if (e.k === "assaut" && f) { this.o.sound("assaut"); const y = f.y; await this.move(f, { y: y - 14 }, 160); await this.move(f, { y: this.H * 0.86 }, 220, "Quad.easeIn"); this.secoue(10); this.voile(T.orchidee, 0.4); this.chiffre(this.W / 2, this.H * 0.84, `-${e.n}`, T.corail, 28); await this.move(f, { y }, 300); }
      if (e.k === "volte") { this.o.sound("alerte"); this.voile(T.citron, 0.6, 500); if (f) await this.move(f, { scaleX: -f.scaleX }, 380); }
      if (e.k === "mue" && f && this.heart) { const to = e.x as sceaux.Form; this.o.sound("domaine"); await this.move([f, this.heart], { scaleX: 0.02 }, 200, "Quad.easeIn"); this.voile(C[to], 0.35, 360); const g = this.img(`forme-${to}-on`, b.x, b.y, 0.3).setDepth(720); await this.move(g, { scale: g.scale * 4.4, alpha: 0 }, 520, "Quad.easeOut"); g.destroy(); }
      if (e.k === "fige" && f) { this.o.sound("apaise"); this.eclats(b.x, b.y, "c", 18); this.onde(b.x, b.y, this.W * 0.5, T.citron, 700); await this.move([f, ...(this.heart ? [this.heart] : [])], { alpha: 0, y: "-=40" }, 620); }
      if (e.k === "arrive") { this.o.sound("alerte"); this.voile(T.nuit, 0.9, 700); await this.wait(420); }
      if (e.k === "cercle-rompu") { this.o.sound("brise"); this.voile("#fffef2", 0.9, 700); this.secoue(16); await this.wait(500); } if (e.k === "aube") { this.voile(T.aube, 0.9, 1100); await this.wait(700); }
    }
    void next; await this.wait(280);
  }
}
