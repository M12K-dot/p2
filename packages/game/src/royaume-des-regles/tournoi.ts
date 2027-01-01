import type { royaume } from "@p2/pedagogy/client";
import { C, hex } from "./bois";
import { DRAPEAU_C, drapeau } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Entre deux épreuves du Grand tournoi : les cinq drapeaux, et le podium qui pousse. */
export class TournoiScene extends RegleScene {
  private gens = new Map<number, { x: number; y: number; h: number; img: Img; bloc: Phaser.GameObjects.Graphics }>();
  private get w() { return this.m.world as royaume.TournoiView; }
  protected lieu(): Lieu { return { ciel: C.rose, bande: "#ff70a1", sol: [C.ivoire, C.violet], y: 0.74 }; }
  protected art(): Art { return Object.fromEntries(DRAPEAU_C.flatMap((c, k) => [[`d${k}`, drapeau(c, "gagne")], [`d${k}x`, drapeau(c, "avenir")]])); }
  private haut(n: number, max: number) { return this.ts(12, 20) + (n / Math.max(16, max)) * this.H * 0.26; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, fw = Math.min(W / 5.4, this.ts(70, 130)), done = w.places.length; w.tirage.forEach((_, k) => { const x = W / 2 + (k - 2) * fw * 1.04, i = this.img(k <= w.k ? `d${k}` : `d${k}x`, x, this.ts(8, 14), (fw * 0.86) / 74, 0.5, 0); if (k === w.k && done <= k) { i.setScale(i.scale * 1.12); } const cx = x + fw * 0.05, cy = this.ts(8, 14) + fw * 0.33, q = fw * 0.09; if (k < done) this.add.graphics().lineStyle(fw * 0.055, hex(C.ivoire)).beginPath().moveTo(cx - q, cy).lineTo(cx - q * 0.2, cy + q * 0.8).lineTo(cx + q * 1.2, cy - q * 0.8).strokePath(); else this.text(cx, cy, String(k + 1), fw * 0.28, k > w.k ? C.violet : DRAPEAU_C[k] === C.citron ? C.encre : C.ivoire); });
    const all = [...this.m.seats].sort((a, b) => w.pts[b.i]! - w.pts[a.i]! || a.i - b.i), ordre: typeof all = []; all.forEach((s, k) => { if (k % 2) ordre.unshift(s); else ordre.push(s); }); const max = Math.max(...w.pts), cw = Math.min(W / all.length, this.ts(98, 170)), ph = Math.min(cw * 1.1, H * 0.3), sol = H - this.ts(20, 32); this.gens.clear();
    ordre.forEach((s, k) => { const x = W / 2 + (k - (ordre.length - 1) / 2) * cw, n = w.pts[s.i]!, h = this.haut(n, max), bloc = this.tuile(x - cw * 0.46, sol - h, cw * 0.92, h + 40, s.me ? C.citron : [C.lagune, C.mandarine, C.lilas, C.menthe][s.i % 4]!, { ep: 0 }).setDepth(10), img = this.pion(s, x, sol - h + 5, ph).setDepth(20); this.gens.set(s.i, { x, y: sol - h, h: ph, img, bloc }); this.places.set(s.i, { x, y: sol - h - ph }); this.text(x, sol - h + this.ts(16, 28), String(n), this.ts(17, 30), C.encre).setDepth(12); this.plaque(x, H - this.ts(10, 16), s.me ? this.m.words.you : s.short, { size: this.ts(10.5, 16), max: cw - 6, bg: s.me ? C.rose : C.violet }).setDepth(30); });
  }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const nw = next.world as royaume.TournoiView, max = Math.max(...nw.pts), sol = this.H - this.ts(20, 32); this.o.sound("sceau"); await this.wait(500);
    for (const e of ev.filter((x) => x.k === "couronnes").sort((a, b) => a.n! - b.n!)) { const g = this.gens.get(e.s!)!; if (e.n) { const y = sol - this.haut(this.w.pts[e.s!]! + e.n, max), c = this.img("couronne", this.W / 2, this.ts(40, 70), this.ts(0.6, 1)).setDepth(300); this.o.sound("piece"); await this.saut(c, { x: g.x, y: g.y - g.h * 0.96 }, 20, 380); void this.move([g.img], { y: y + 5 }, 380); void this.move(c, { y: y - g.h * 0.92 }, 380); void this.move(g.bloc, { y: y - g.y }, 380); this.gain(g.x, y - g.h * 1.2, `+${e.n}`); } else this.gain(g.x, g.y - g.h, "0", C.lilas); await this.wait(this.m.seats.length > 6 ? 200 : 520); }
    await this.wait(700);
  }
}
