import type { sceaux } from "@p2/pedagogy/client";
import { arene } from "../decor";
import { SceauxScene, type Place } from "../scene";
import { GESTE, medaillon } from "../signes";
import { TEINTE as T, hex } from "../trait";
import type { SceneEvent } from "../types";
type View = sceaux.TechniquesView;

/** La cuvette de pierre : les combattants en cercle, soi devant, et le glyphe de chaque technique au-dessus. */
export class TechniquesScene extends SceauxScene {
  private who = new Map<number, Place>();
  private get w() { return this.m.world as View; }
  protected override vues() { return [{ vu: "face" as const, camp: false }, { vu: "dos" as const, camp: false }]; }
  protected art() { return { fond: arene(this.W, this.H, this.H * 0.62, Math.min(this.W * 0.44, 520), this.H * 0.23), ...Object.fromEntries(Object.entries(GESTE).map(([k, d]) => [`geste-${k}`, medaillon(d, k === "frappe" ? T.aube : T.orchidee, true)])) }; }
  protected draw() {
    const w = this.w, me = this.m.me ?? 0, others = w.agents.map((_, i) => i).filter((i) => i !== me), small = this.W < 520, rx = Math.min(this.W * 0.4, 480), ry = this.H * 0.2, cy = this.H * 0.62, pick = this.m.pick as { on?: number; tech?: number } | null, shown = others.slice(0, small ? 9 : 13), h = Math.min(this.H * (shown.length > 5 ? 0.24 : 0.33), 190); this.fond(); this.ambiance(this.H * 0.5, { n: 5 });
    this.who = new Map(); const base = this.add.ellipse(this.W / 2, this.H * 0.97, h * 0.9, h * 0.2, hex(T.abysse), 0.5).setDepth(490); void base;
    // les autres font le tour, du fond vers les bords ; ceux du fond d'abord
    shown.map((i, k) => { const a = Math.PI + ((k + 0.5) / shown.length) * Math.PI; return { i, x: this.W / 2 + Math.cos(a) * rx, y: cy + Math.sin(a) * ry * 0.9 + h * 0.3 }; }).sort((a, b) => a.y - b.y).forEach(({ i, x, y }, k) => {
      const s = this.m.seats[i]!, a = w.agents[i]!, on = pick?.on === i, d = 200 + k * 3; this.add.ellipse(x, y, h * 0.6, h * 0.13, hex(T.abysse), 0.5).setDepth(d - 1);
      const img = this.eleve(s, x, y, h, "face").setDepth(d); if (a.out) img.setAlpha(0.35).setAngle(12); this.who.set(i, { x, y: y - h * 0.55, img });
      this.jauge(x - h * 0.3, y + 3, h * 0.6, a.life / w.lifeMax, a.life <= 4 ? T.corail : T.citron, small ? 6 : 8).setDepth(400); this.text(x, y + (small ? 17 : 24), s.short, small ? 11 : 15, T.porcelaine, { w: h * 0.95, weight: 700 }).setStroke(T.abysse, 3).setDepth(401);
      if (a.bound) this.img("geste-serment", x + h * 0.3, y - h * 0.82, small ? 0.17 : 0.26).setDepth(402);
      if (on) this.choisi(x, y - h * 0.5, h * 0.46, T.orchidee); if (!a.out || w.agents.every((z, q) => q === me || z.out)) this.zone(x, y - h * 0.4, h * 0.86, h * 1.05, { on: i });
    });
    for (const i of others) if (!this.who.has(i)) this.who.set(i, { x: i % 2 ? 6 : this.W - 6, y: cy, img: this.eleve(this.m.seats[i]!, i % 2 ? -10 : this.W + 10, cy, h * 0.6, "face") });
    const mine = w.agents[me]!, mh = Math.min(this.H * 0.4, 230), img = this.eleve(this.m.seats[me]!, this.W / 2, this.H + mh * 0.22, mh, "dos").setDepth(520); if (mine.out) img.setAlpha(0.4).setAngle(10);
    this.who.set(me, { x: this.W / 2, y: this.H - mh * 0.42, img }); this.jauge(this.W / 2 - 70, this.H - 14, 140, mine.life / w.lifeMax, mine.life <= 4 ? T.corail : T.citron, 9).setDepth(560);
    const chosen = pick?.tech === undefined ? null : pick.tech < 0 ? "frappe" : mine.techs[pick.tech]?.id ?? null; if (chosen) { const g = this.img(`geste-${chosen}`, this.W / 2 + mh * 0.42, this.H - mh * 0.5, small ? 0.46 : 0.7).setDepth(530); this.flotte(g, -5, 1300); }
  }
  protected async tell(ev: SceneEvent[]) {
    const of = (s = 0) => this.who.get(s)!, up = ev.filter((e) => e.k === "debout"); for (const e of up) { const p = of(e.s); this.onde(p.x, p.y, 50, T.citron); await this.move(p.img, { alpha: 1, angle: 0 }, 260); }
    const acts = ev.filter((e) => ["technique", "technique-ratee"].includes(e.k)), big = this.W < 520 ? 0.4 : 0.6;
    await Promise.all(acts.map(async (e, i) => {
      await this.wait(Math.min(i, 12) * Math.min(300, 2600 / Math.max(1, acts.length))); const a = of(e.s), key = `geste-${e.x ?? "frappe"}`; if (e.k === "technique-ratee") { await this.lancer(key, a, a, { u: big, ok: false }); return; }
      const b = of(e.o); await this.lancer(key, a, b, { c: "o", u: big, ms: 300 }); this.o.sound(e.n! >= 7 ? "forte" : "frappe"); this.onde(b.x, b.y, 30 + e.n! * 7, e.n! >= 7 ? T.citron : T.orchidee); this.eclats(b.x, b.y, "o", 5 + e.n!); if (e.o === this.m.me) this.secoue(4 + e.n!); this.chiffre(b.x, b.y - 14, `-${e.n}`, e.n! >= 7 ? T.citron : T.porcelaine, 18 + e.n! * 1.4); this.tweens.add({ targets: b.img, x: b.img.x + 7, duration: 45, yoyo: true, repeat: 1 });
    }));
    for (const e of ev) {
      const p = e.s === undefined ? null : of(e.s);
      if (e.k === "garde" && p) this.onde(p.x, p.y, 56, "#e0b47c", 500);
      if (e.k === "prix" && p) { this.chiffre(p.x + 20, p.y + 10, `-${e.n}`, T.corail, 18); await this.wait(140); }
      if (e.k === "a-terre" && p) { this.o.sound("brise"); this.onde(p.x, p.y, 90, T.corail); await this.move(p.img, { alpha: 0.35, angle: 12 }, 300); }
    }
    await this.wait(420);
  }
}
