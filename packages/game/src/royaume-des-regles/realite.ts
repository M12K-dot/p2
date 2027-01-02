import type { royaume } from "@p2/pedagogy/client";
import { C } from "./bois";
import { MONDE } from "./objets";
import { RegleScene, type Art, type Img, type Lieu, type Pt } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** La Réalité inversée : un monde sous cloche, tenu par six morceaux que chaque camp doit juger. */
export class RealiteScene extends RegleScene {
  private bouts = new Map<number, Pt & { w: number; h: number }>(); private globe!: Img; private r = 60;
  private get w() { return this.m.world as royaume.RealiteView; }
  protected override enCamps() { return true; }
  protected lieu(): Lieu { return { ciel: "#0c2b52", bande: "#123765", sol: [C.menthe, C.lagon], y: 0.8 }; }
  protected art(): Art { const a: Art = {}; for (const m of [this.w.monde, this.w.corrige?.m]) if (m !== undefined) a[`w${m}`] = MONDE[m]!; return a; }
  private get pied() { return Math.min(this.ts(68, 120), this.H * 0.23); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, pick = this.m.pick as { suite?: number; vrai?: boolean } | null, bas = H - this.pied - 4, cy = this.ts(26, 44) + (bas - this.ts(26, 44)) / 2, r = Math.min((bas - this.ts(40, 70)) * 0.36, W * 0.19); this.r = r; for (let i = 0; i < 26; i++) this.add.circle((i * 149) % W, (i * 61) % (H * 0.76), 1 + (i % 3) * 0.6, 0xffffff, 0.55);
    this.add.circle(W / 2, cy, r * 1.28, 0x7fe3cf, 0.16); this.globe = this.img(`w${w.monde}`, W / 2, cy, (r * 2.3) / 120).setDepth(20); if (!this.o.reduced) this.tweens.add({ targets: this.globe, y: cy + 6, duration: 1900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.plaque(W / 2, this.ts(13, 22), this.m.words.mondes[w.monde]!.t, { size: this.ts(14, 23), bg: C.citron, max: W * 0.62 }); this.plaque(6, this.ts(13, 22), String(w.total[0]), { size: this.ts(17, 28), bg: C.lagon, ox: 0 }); this.plaque(W - 6, this.ts(13, 22), String(w.total[1]), { size: this.ts(17, 28), bg: C.brique, ox: 1 });
    this.bouts.clear(); const bw = Math.min((W - r * 2.7) / 2 - 8, this.ts(110, 210)), bh = Math.min((bas - this.ts(36, 60)) / 3 - this.ts(9, 16), this.ts(58, 104));
    w.suites.forEach((s, i) => {
      const cote = i % 2, x = cote ? W - bw / 2 - 5 : bw / 2 + 5, y = this.ts(34, 58) + (Math.floor(i / 2) + 0.5) * (bh + this.ts(9, 16)), on = pick?.suite === s.k, mien = w.mine === null ? null : s.prises[w.mine], c = on ? C.citron : mien ? (mien.juste ? (w.mine ? C.mandarine : C.lagune) : "#5d6f8f") : C.ivoire; this.bouts.set(s.k, { x, y, w: bw, h: bh });
      const g = this.add.graphics().setDepth(4); g.lineStyle(this.ts(3, 5), 0x7fe3cf, 0.6).lineBetween(x, y, W / 2, cy); this.tuile(x - bw / 2, y - bh / 2, bw, bh, c, { ...(c === "#5d6f8f" ? { cote: "#3d4c69" } : {}) }).setDepth(10); this.text(x, y - bh * 0.08, "ABCDEF"[i]!, this.ts(24, 44), mien || on ? C.encre : C.violet).setDepth(11);
      if (on && pick?.vrai !== undefined) this.img(pick.vrai ? "oui" : "non", x + bw * 0.32, y, this.ts(0.4, 0.7)).setDepth(12); else if (s.vrai !== null) this.img(s.vrai ? "oui" : "non", x + bw * 0.32, y, this.ts(0.36, 0.64)).setDepth(12); const eux = w.mine === null ? null : s.prises[1 - w.mine]; if (eux?.juste) this.add.circle(x - bw * 0.34, y, this.ts(8, 14), w.mine ? 0x00a7a5 : 0xff7a2f).setStrokeStyle(2, 0xfff6e6).setDepth(12);
      if (mien) { const q = this.m.seats[mien.par]!; this.text(x, y + bh * 0.33, q.me ? this.m.words.you : q.short, this.ts(8.5, 13), C.encre, { w: bw - 8 }).setDepth(12); } else this.hot(x - bw / 2, y - bh / 2, bw, bh, { suite: s.k });
    });
    for (const x of this.m.picks) { const b = this.bouts.get((x.choice as { suite: number }).suite); if (b) this.pion(this.m.seats[x.seat]!, b.x - b.w * 0.36, b.y + b.h * 0.42, b.h * 0.7).setDepth(14); }
    this.rang(H - 3, this.pied, { note: (s) => `${s.me ? this.m.words.you : s.short} ${w.pts[s.i]}` });
  }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const cy = this.globe.y, vite = this.m.seats.length > 8; void next;
    for (const e of ev) {
      if (e.k === "suite-juste" || e.k === "suite-fausse") { const b = this.bouts.get(e.t!), q = this.places.get(e.s!); if (!b || !q) continue; const camp = this.m.seats[e.s!]!.team, p = this.pion(this.m.seats[e.s!]!, q.x, q.y + 40, this.pied * 0.6).setDepth(300); this.o.sound("saut"); await this.saut(p, { x: b.x - b.w * 0.2, y: b.y + b.h * 0.3 }, 40, vite ? 200 : 380); const m = this.pop(b.x + b.w * 0.32, b.y, e.n ? "oui" : "non", this.ts(0.5, 0.85), 310); this.o.sound(e.k === "suite-juste" ? "juste" : "sceau"); if (e.k === "suite-juste") { this.gain(b.x, b.y - b.h * 0.5, "+3", camp ? C.mandarine : C.lagune); const bout = this.tuile(-14, -10, 28, 20, camp ? C.mandarine : C.lagune).setDepth(305); bout.setPosition(b.x, b.y); await this.move(bout, { x: this.W / 2, y: cy }, vite ? 220 : 420, "Quad.easeIn"); bout.destroy(); } await this.wait(vite ? 120 : 480); p.destroy(); void m; }
      if (e.k === "monde-entier") { this.o.sound("couronne"); this.pop(this.W / 2, cy - this.r * 1.15, "couronne", this.ts(0.8, 1.4)); this.gain(e.t ? this.W - 40 : 40, this.ts(40, 66), `+${e.n}`, e.t ? C.mandarine : C.lagune); await this.wait(900); }
      if (e.k === "monde-quitte") { this.o.sound("glisse"); this.tweens.killTweensOf(this.globe); await this.move(this.globe, { angle: 180, scale: this.globe.scale * 0.2, alpha: 0 }, 520, "Cubic.easeIn"); }
    }
    await this.wait(250);
  }
}
