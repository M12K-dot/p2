import { ombres } from "@p2/pedagogy/client";
import { INK as I } from "./encre";
import { ParadeScene } from "./parade";
import type { OmbreEvent, OmbreModel } from "./types";

/** Le Dernier détective : la parade, et au pied la rangée des enquêteurs. Une lampe s'éteint quand quelqu'un tombe. */
export class DeboutScene extends ParadeScene {
  private row = new Map<number, { x: number; y: number }>();
  private get per() { return Math.min(this.m.seats.length, this.big ? 24 : 12); }
  protected override foot() { const h = Math.min(this.big ? 100 : 62, this.H * 0.2, (this.W / this.per) * 1.5); return h * Math.ceil(this.m.seats.length / this.per) + 6; }
  protected override draw() {
    super.draw(); const v = this.m.world as ombres.DernierView, all = this.m.seats, f = this.foot(), y0 = this.H - f, rows = Math.ceil(all.length / this.per), size = (f - 6) / rows; this.rect(0, y0 + 2, this.W, f, I.noir).setDepth(290); this.row.clear();
    all.forEach((s, i) => {
      const r = Math.floor(i / this.per), n = Math.min(this.per, all.length - r * this.per), gap = Math.min(size * 1.1, this.W / this.per), x = this.W / 2 + ((i % this.per) - (n - 1) / 2) * gap, y = y0 + 4 + (r + 1) * size, a = v.agents[s.i]!, wide = gap > 44; this.row.set(s.i, { x, y: y - size / 2 });
      if (s.me) this.rect(x - gap / 2 + 1, y - size + 1, gap - 2, size - 2, I.lampe, a.alive ? 1 : 0.35).setDepth(291); this.person(s, x, y - (wide ? size * 0.14 : 2), size * (wide ? 0.84 : 0.92)).setDepth(292).setAlpha(a.alive ? 1 : 0.22);
      if (!a.alive) this.img("croix", x, y - size * 0.55, (size * 0.6) / 80).setDepth(293); else if (a.solved) this.plate(x + gap * 0.3, y - size * 0.84, String(a.solved), { size: this.big ? 12 : 9, bg: I.rouge }).setDepth(294);
      if (wide) this.plate(x, y - size * 0.1, s.me ? this.m.words.you : s.short, { size: this.big ? 12 : 9, max: gap - 2, bg: a.done && a.alive ? I.lampe : I.noir, fg: a.done && a.alive ? I.noir : I.pale }).setDepth(294); else if (a.done && a.alive) this.add.circle(x, y - size + 5, 3, 0xdcef8e).setDepth(294);
    });
  }
  protected override async tell(ev: OmbreEvent[], next: OmbreModel) {
    const falls = ev.filter((e) => e.k === "elimine" || e.k === "trop-tard");
    await super.tell(ev.filter((e) => e.k !== "coupable" && e.k !== "elimine"), next);
    for (const e of falls.slice(0, 6)) { const q = this.row.get(e.s!); if (!q) continue; this.o.sound("faux"); this.img("croix", q.x, q.y, 0.7).setDepth(880); this.say(q.x, q.y - 40, this.m.seats[e.s!]!.short, { bg: I.sang, fg: I.pale, size: 14 }); await this.wait(e.s === this.m.me ? 760 : 320); }
    if (ev.some((e) => e.k === "bien-accuse" && e.s === this.m.me)) { this.o.sound("juste"); await this.wait(260); }
    await super.tell(ev.filter((e) => e.k === "coupable"), next);
  }
}
