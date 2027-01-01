import type { royaume } from "@p2/pedagogy/client";
import { C, hex } from "./bois";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Le Jeu inversé : le damier est au plafond, les pions y pendent, et chacun descend son échelle de corde. */
export class InverseScene extends RegleScene {
  private col = new Map<number, { x: number; h: number; img: Img }>(); private haut = 0; private bas = 0;
  private get w() { return this.m.world as royaume.InverseView; }
  protected lieu(): Lieu { return { ciel: C.menthe, bande: "#92ead9" }; }
  protected art(): Art { return {}; }
  /** Où pendent les pieds d'un pion à `h` barreaux du sol. */
  private y(h: number, ph: number) { return this.haut + (1 - h / this.w.haut) * (this.bas - this.haut - ph); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, all = this.m.seats, bh = this.ts(58, 100), T0 = bh + this.ts(14, 24), T = T0 + this.ts(22, 36), s = this.ts(26, 44); // au-dessus du plafond, la réponse ; dessous, le vide
    this.rect(0, 0, W, T0, C.violet); for (let r = 0; r < 2; r++) for (let x = 0; x * s < W; x++) this.rect(x * s, T0 + (r * (T - T0)) / 2, s, (T - T0) / 2, (x + r) % 2 ? C.ivoire : C.rose); this.rect(0, T, W, this.ts(5, 8), C.cerise);
    this.rect(0, H - this.ts(20, 34), W, this.ts(20, 34), C.mandarine); this.rect(0, H - this.ts(20, 34), W, this.ts(4, 6), C.ivoire);
    // la réponse, écrite à l'endroit parce qu'il faut bien la lire
    const bw = Math.min(W - 16, this.ts(370, 640)), by = 5; this.tuile(W / 2 - bw / 2, by, bw, bh, C.ivoire).setDepth(301);
    const sub = this.m.subjects[w.carte.subject] ?? ""; this.text(W / 2, by + this.ts(11, 18), sub, this.ts(10, 15), C.cerise, { w: bw - 20 }).setDepth(302); this.text(W / 2, by + bh * 0.6, w.carte.reponse, this.ts(18, 32), C.encre, { w: bw - 22, lignes: 2 }).setDepth(302);
    this.haut = T + this.ts(5, 8); this.bas = H - this.ts(18, 30); const cw = Math.min(W / all.length, this.ts(96, 170)), ph = Math.min(cw * 1.05, H * 0.26, this.ts(92, 170)); this.col.clear();
    all.forEach((q, i) => {
      const x = W / 2 + (i - (all.length - 1) / 2) * cw, g = this.add.graphics().setDepth(5), lw = Math.min(cw * 0.22, 26); g.lineStyle(this.ts(2.5, 4), hex(C.lagon)).lineBetween(x - lw, this.haut, x - lw, this.bas).lineBetween(x + lw, this.haut, x + lw, this.bas); const n = Math.min(w.haut, 26); for (let k = 1; k < n; k++) { const y = this.haut + ((this.bas - this.haut) * k) / n; g.lineBetween(x - lw, y, x + lw, y); }
      const h = w.h[q.i]!, img = this.pion(q, x, 0, ph).setDepth(q.me ? 201 : 200); if (h > 0) img.setFlipY(true).setOrigin(0.5, 0).setPosition(x, this.y(h, ph)); else img.setPosition(x, this.bas + 6);
      this.col.set(q.i, { x, h: ph, img }); const y = h > 0 ? this.y(h, ph) : this.bas - ph; this.places.set(q.i, { x, y: y + ph * 0.5 }); this.plaque(x, H - this.ts(9, 15), `${q.me ? this.m.words.you : q.short} ${h}`, { size: this.ts(9.5, 14), max: cw - 4, bg: q.me ? C.citron : C.violet }).setDepth(310); if (w.fini[q.i] !== null) this.img("couronne", x, this.bas - ph * 0.92, (ph * 0.42) / 80).setDepth(202);
    });
  }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const nw = next.world as royaume.InverseView, q = ev.find((e) => e.k === "question"); void nw;
    if (q) { const l = this.plaque(this.W / 2, this.H * 0.62, `${"ABCD"[q.t!]}. ${this.w.carte.questions[q.t!]}`, { size: this.ts(14, 22), bg: C.violet, max: this.W - 20, lignes: 2 }).setDepth(320).setScale(0.2); this.o.sound("carte"); await this.move(l, { scale: 1 }, 220, "Back.easeOut"); await this.wait(1100); l.destroy(); }
    const down = ev.filter((e) => e.k === "descend" || e.k === "glisse"); this.o.sound("glisse");
    await Promise.all(down.map(async (e, k) => { const c = this.col.get(e.s!)!, h = this.w.h[e.s!]! - e.n!; await this.wait(k * 60); this.gain(c.x, c.img.y + c.h * 0.5, `-${e.n}`, e.k === "descend" ? C.citron : C.ivoire); await this.move(c.img, { y: h > 0 ? this.y(h, c.h) : this.bas - c.h + 6 }, e.k === "descend" ? 620 : 300, e.k === "descend" ? "Cubic.easeInOut" : "Quad.easeOut"); }));
    for (const e of ev) if (e.k === "au-sol") { const c = this.col.get(e.s!)!; this.o.sound("pose"); c.img.setFlipY(false).setOrigin(0.5, 1).setPosition(c.x, this.bas + 6); await this.saut(c.img, { x: c.x, y: this.bas + 6 }, 26, 300); this.o.sound("couronne"); this.pop(c.x, this.bas - c.h * 0.92, "couronne", (c.h * 0.42) / 80); await this.wait(600); }
    await this.wait(400);
  }
}
