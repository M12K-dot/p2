import type { sceaux } from "@p2/pedagogy/client";
import { plateau } from "../decor";
import { SceauxScene, type Place } from "../scene";
import { foudreSvg } from "../signes";
import { TEINTE as T, hex, lueur, rond, svg, fill, trait } from "../trait";
import type { SceneEvent } from "../types";
type View = sceaux.EclairView;
/** Un mât de cuivre, plus haut quand la frappe est plus forte. */
const mat = (k: number) => svg(80, 220, fill(rond(40, 212, 26, 7), T.abysse, 0.6) + trait(`M40 210V${150 - k * 42}`, "#7c4a2a", 8) + trait(`M37 206V${152 - k * 42}`, "#e0b47c", 2, 0.8) + lueur(`M40 ${148 - k * 42}m-13 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0`, "#ffb35c", 2.6) + Array.from({ length: k + 1 }, (_, i) => trait(`M26 ${176 - i * 26}H54`, "#e0b47c", 3.4)).join(""));

/** Le plateau sous l'orage : trois mâts à frapper, les rivaux en face, et la charge qui se voit. */
export class EclairScene extends SceauxScene {
  private who = new Map<number, Place>(); private posts: { x: number; y: number }[] = [];
  private get w() { return this.m.world as View; }
  protected override vues() { return [{ vu: "face" as const, camp: false }, { vu: "dos" as const, camp: false }]; }
  protected art() { return { fond: plateau(this.W, this.H, this.H * 0.42), foudre: foudreSvg, "mat-0": mat(0), "mat-1": mat(1), "mat-2": mat(2) }; }
  private perles(x: number, y: number, n: number, on: boolean, r: number) { for (let k = 0; k < this.w.need; k++) this.add.circle(x + (k - (this.w.need - 1) / 2) * r * 3, y, r, hex(k < n ? (on ? "#ff9ad0" : T.citron) : T.abysse), k < n ? 1 : 0.6).setStrokeStyle(1, hex(T.aube), 0.8).setDepth(560); }
  protected draw() {
    const w = this.w, me = this.m.me ?? 0, small = this.W < 520, others = w.agents.map((_, i) => i).filter((i) => i !== me), max = small ? 6 : 11, shown = [...others].sort((a, b) => Number(w.agents[b]!.charged) - Number(w.agents[a]!.charged)).slice(0, max), h = Math.min(this.H * (shown.length > 4 ? 0.25 : 0.31), 180), wide = Math.min(this.W, 1100), pick = this.m.pick as { act?: string; force?: number; on?: number } | null, base = this.H * 0.52; this.fond(); this.ambiance(this.H * 0.4, { c: "o", n: 5 });
    this.who = new Map();
    shown.forEach((i, k) => {
      const s = this.m.seats[i]!, a = w.agents[i]!, x = this.W / 2 + (k - (shown.length - 1) / 2) * Math.min(wide / shown.length, h * 1.35), y = base + (k % 2 ? h * 0.05 : 0), on = pick?.on === i; this.add.ellipse(x, y, h * 0.7, h * 0.13, hex(T.abysse), 0.6).setDepth(199);
      if (a.charged) { const f = this.img("foudre", x + h * 0.02, y - h * 0.58, (h * 1.24) / 100).setDepth(198); if (!this.o.reduced) this.tweens.add({ targets: f, alpha: 0.35, duration: 260, yoyo: true, repeat: -1, repeatDelay: 420 }); }
      const img = this.eleve(s, x, y, h, "face").setDepth(200 + k); this.who.set(i, { x, y: y - h * 0.55, img }); this.perles(x, y + 6, a.streak, a.charged, small ? 3.6 : 5); this.text(x, y + (small ? 19 : 28), `${s.short}  ${a.points}`, small ? 10.5 : 15, T.porcelaine, { weight: 700, w: Math.min(wide / shown.length, h * 1.35) * 0.98 }).setStroke(T.abysse, 3).setDepth(561);
      if (on) this.choisi(x, y - h * 0.5, h * 0.48, "#ff9ad0"); if (a.charged) this.zone(x, y - h * 0.42, h * 0.9, h * 1.1, { act: "couper", on: i });
    });
    for (const i of others) if (!this.who.has(i)) this.who.set(i, { x: i % 2 ? 6 : this.W - 6, y: base - h * 0.4, img: this.eleve(this.m.seats[i]!, i % 2 ? -14 : this.W + 14, base, h * 0.6, "face") });
    const mine = w.agents[me]!, mh = Math.min(this.H * 0.33, 210), mx = this.W * (small ? 0.17 : 0.2); if (mine.charged) { const f = this.img("foudre", mx, this.H - mh * 0.52, (mh * 1.3) / 100).setDepth(518); if (!this.o.reduced) this.tweens.add({ targets: f, alpha: 0.4, duration: 200, yoyo: true, repeat: -1, repeatDelay: 300 }); }
    const img = this.eleve(this.m.seats[me]!, mx, this.H + mh * 0.12, mh, "dos").setDepth(520); this.who.set(me, { x: mx, y: this.H - mh * 0.5, img }); this.perles(mx, this.H - mh * 0.96, mine.streak, mine.charged, small ? 5 : 7);
    this.posts = w.blows.map((b, k) => {
      const x = this.W * ((small ? 0.42 : 0.44) + k * (small ? 0.225 : 0.2)), y = this.H * 0.91 - (small ? 22 : 0), u = Math.min(this.H * (small ? 0.34 : 0.4), 260) / 220, on = pick?.act === "frapper" && pick.force === b.force, top = y - (62 + 42 * k) * u; this.img(`mat-${k}`, x, y, u, 0.5, 0.96).setDepth(500);
      this.text(x, top, mine.charged ? String(b.force * w.times) : String(b.force), (mine.charged ? 17 : 15) * Math.max(1, u), mine.charged ? "#ff9ad0" : T.porcelaine, { weight: 800 }).setStroke(T.abysse, 4).setDepth(505); this.mot(x, y + (small ? 12 : 18), this.m.subjects[b.subject] ?? "", { size: small ? 10.5 : 15, max: this.W * 0.18, c: on ? T.citron : "#e0b47c", bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined }).setDepth(810);
      if (on) this.choisi(x, top, 24 * u); this.zone(x, (top + y) / 2, this.W * 0.19, y - top + 60, { act: "frapper", force: b.force }); return { x, y: top };
    });
  }
  private zigzag(a: { x: number; y: number }, b: { x: number; y: number }, w: number, c: string, d: number) { const g = this.add.graphics().setDepth(d), n = 9; g.lineStyle(w, hex(c)).beginPath().moveTo(a.x, a.y); for (let i = 1; i < n; i++) { const t = i / n; g.lineTo(a.x + (b.x - a.x) * t + ((i * 53) % 40) - 20, a.y + (b.y - a.y) * t + ((i * 31) % 18) - 9); } g.lineTo(b.x, b.y).strokePath(); return g; }
  protected async tell(ev: SceneEvent[]) {
    const of = (s = 0) => this.who.get(s)!, acts = ev.filter((e) => ["frappe", "rate", "tient", "coupe-ratee", "serie-rompue"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => {
      await this.pas(i, acts.length); const p = of(e.s); if (e.k === "frappe") { this.o.sound("frappe"); this.onde(p.x, p.y, 46, "#ffb35c"); this.eclats(p.x, p.y, "1", 5); this.chiffre(p.x, p.y - 8, `+${e.n}`, T.aube, 18); } else if (e.k === "tient") { this.o.sound("pose"); this.onde(p.x, p.y, 70, "#ff9ad0", 700); } else { this.o.sound("rate"); this.chiffre(p.x, p.y, "×", T.corail, 22); }
    }));
    for (const e of ev) {
      const p = e.s === undefined ? null : of(e.s); if (!p) continue;
      if (e.k === "charge") { this.o.sound("alerte"); const f = this.img("foudre", p.x, p.y, 0.2).setDepth(705); await this.move(f, { scale: f.scale * 6, alpha: 0 }, 420, "Quad.easeOut"); f.destroy(); }
      if (e.k === "charge-perdue") { this.o.sound("brise"); this.eclats(p.x, p.y, "o", 12); this.chiffre(p.x, p.y, "×", T.corail, 30); await this.wait(280); }
      if (e.k === "feinte") { const q = of(e.o); this.o.sound("brise"); this.onde(q.x, q.y, 70, T.corail); this.chiffre(p.x, p.y - 10, `+${e.n}`, T.citron, 22); await this.wait(320); }
      if (e.k === "eclair") {
        // un temps de silence, le ciel s'éteint, puis tout tombe d'un coup
        const dark = this.add.rectangle(0, 0, this.W, this.H, 0x050208, 0.82).setOrigin(0).setDepth(840); await this.wait(300); this.o.sound("eclair"); const top = { x: p.x + 30, y: -10 }, end = { x: p.x, y: p.y + 20 }, bolts = [this.zigzag(top, end, 20, "#ff9ad0", 850), this.zigzag(top, end, 11, "#0a0410", 851)];
        this.secoue(20); this.voile("#ffd6ee", 0.9, 260); this.onde(p.x, p.y + 10, this.W * 0.42, "#ff9ad0", 620); this.eclats(p.x, p.y, "o", 18); this.chiffre(p.x, Math.max(50, p.y - 26), `+${e.n}`, "#ffd6ee", this.W < 520 ? 44 : 64); this.tweens.add({ targets: dark, alpha: 0, duration: 500 }); await this.wait(620); bolts.forEach((b) => b.destroy()); dark.destroy();
      }
      if (e.k === "detourne") { const q = of(e.o), g = this.zigzag(q, p, 6, "#ff9ad0", 852); this.o.sound("forte"); this.chiffre(p.x, p.y - 8, `+${e.n}`, T.citron, 26); await this.wait(420); g.destroy(); }
    }
    await this.wait(360);
  }
}
