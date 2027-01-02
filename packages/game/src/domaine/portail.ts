import type { domaine } from "@p2/pedagogy/client";
import { C, MATS, disc, mix, stroke, type Ink } from "./iso";
import { DuskScene, type Img } from "./stage";
import type { SceneEvent } from "./types";

type Pick = { tourner: number; sens: 1 | -1 };
/** La Porte interdite : cinq cadrans sur un battant de bois, reliés par des tringles de laiton. */
export class PortailScene extends DuskScene {
  private get w() { return this.m.world as domaine.PorteView; }
  private dials: Img[] = [];
  private g() { const foot = this.px(64, 96), dh = this.H - foot - this.px(8, 20), dw = Math.min(this.W * this.px(0.9, 0.62), dh * 1.55), n = this.w.locks.length, r = Math.min(dh / 7.5, dw / 8.4); return { foot, dw, dh, n, r, cx: this.W / 2, cy: this.px(8, 20) + dh * 0.5 }; }
  private spot(i: number) { const { n, cx, cy, dw, dh, r } = this.g(), a = -Math.PI / 2 + (i / n) * Math.PI * 2 + (n === 4 ? Math.PI / 4 : 0), flat = n === 3 ? 0.9 : 1; return { x: cx + Math.cos(a) * (dw / 2 - r * 1.7) * flat, y: cy + Math.sin(a) * (dh / 2 - r * 1.55) }; }
  protected draw() {
    const w = this.w, { foot, dw, dh, r, cx } = this.g(), pick = this.m.pick as Pick | null, top = this.px(8, 20);
    this.fond((ink) => {
      this.ciel(ink, "cave", this.H); const L = cx - dw / 2, R = cx + dw / 2, B = top + dh;
      // les pierres du mur
      const bh = this.px(30, 46); for (let y = 0, k = 0; y < this.H - foot * 0.5; y += bh, k++) for (let x = -((k * 37) % 60); x < this.W; x += this.px(64, 104)) ink.poly([x + 2, y + 2, x + this.px(62, 102), y + 2, x + this.px(62, 102), y + bh - 2, x + 2, y + bh - 2], (k * 7 + Math.round(x)) % 5 ? "#46315d" : "#503866");
      // le chambranle, puis le battant en arche
      const arche = (d: number, c: string) => ink.poly([L - d, B + 4, L - d, top + dh * 0.3, ...disc(cx, top + dh * 0.3, dw / 2 + d, dh * 0.3 + d * 0.6, 20, Math.PI, Math.PI * 2), R + d, B + 4], c);
      arche(this.px(12, 22), MATS.pierre[1]); ink.poly([cx, top - this.px(12, 22) * 0.6, ...disc(cx, top + dh * 0.3, dw / 2 + this.px(12, 22), dh * 0.3 + this.px(12, 22) * 0.6, 12, -Math.PI / 2, 0), R + this.px(12, 22), B + 4, cx, B + 4], MATS.pierre[2]); arche(this.px(3, 5), C.ombre); arche(0, "#8c5366");
      for (let i = 0; i < 8; i++) { const x = L + (dw * i) / 8, t = (q: number) => top + dh * 0.3 - Math.sqrt(Math.max(0, 1 - ((q - cx) / (dw / 2)) ** 2)) * dh * 0.3; ink.poly([x + 1, t(x + 1), x + dw / 8 - 2, t(x + dw / 8 - 2), x + dw / 8 - 2, B, x + 1, B], i % 2 ? "#9c5f6d" : "#a86a74"); }
      ink.poly([cx - 1.5, top, cx + 1.5, top, cx + 1.5, B, cx - 1.5, B], C.ombre); for (const y of [0.32, 0.86]) { ink.poly([L, top + dh * y, R, top + dh * y, R, top + dh * y + this.px(7, 11), L, top + dh * y + this.px(7, 11)], C.prune); for (let i = 0; i < 9; i++) ink.poly(disc(L + (dw * (i + 0.5)) / 9, top + dh * y + this.px(3.5, 5.5), this.px(2, 3)), MATS.or[1]); }
      ink.poly([0, B + 4, this.W, B + 4, this.W, this.H, 0, this.H], "#3d2b55"); ink.poly([L - 20, B + 4, R + 20, B + 4, R + 44, B + this.px(14, 22), L - 44, B + this.px(14, 22)], MATS.pierre[1]); ink.poly([L - 44, B + this.px(14, 22), R + 44, B + this.px(14, 22), R + 44, B + this.px(20, 32), L - 44, B + this.px(20, 32)], MATS.pierre[2]);
      w.locks.forEach((l, i) => { if (l.link !== i) this.tringle(ink, i, l.link, l.way); });
    });
    this.dials = w.locks.map((l, i) => {
      const p = this.spot(i), on = pick?.tourner === i, done = l.at === 0;
      this.sprite(p.x, p.y, [-r * 1.5, -r * 1.5, r * 1.5, r * 1.6], (ink) => { ink.poly(disc(0, r * 0.12, r * 1.22), C.ombre, 0.45); ink.poly(disc(0, 0, r * 1.2, r * 1.2, 30), on ? C.corail : MATS.or[2]); ink.poly(disc(0, 0, r * 1.08, r * 1.08, 30), MATS.or[1]); ink.poly(disc(0, 0, r * 0.92, r * 0.92, 30), done ? MATS.haie[0] : C.encre); for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 2; ink.poly(disc(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0, r * (k ? 0.07 : 0.13)), k ? C.encre : C.corail); } }).setDepth(40);
      const hand = this.sprite(p.x, p.y, [-r, -r, r, r], (ink) => { ink.poly([-r * 0.16, r * 0.34, r * 0.16, r * 0.34, r * 0.13, -r * 0.45, r * 0.34, -r * 0.45, 0, -r * 0.84, -r * 0.34, -r * 0.45, -r * 0.13, -r * 0.45], done ? C.papier : C.or); ink.poly(disc(0, 0, r * 0.26), done ? MATS.haie[1] : C.papier); ink.poly(disc(0, 0, r * 0.1), C.encre); }).setDepth(44).setAngle(l.at * 90);
      if (l.push) this.arc(p.x, p.y, r * 1.36, l.push / w.need).setDepth(46); if (on) this.fleche(p.x, p.y, r * 1.42, pick!.sens, C.corail).setDepth(47); else if (this.m.can) { this.fleche(p.x, p.y, r * 1.38, 1, C.papier, 0.5).setDepth(41); this.fleche(p.x, p.y, r * 1.38, -1, C.papier, 0.5).setDepth(41); }
      this.etiq(p.x, p.y + r * 1.34, this.sujet(l.subject), { size: this.px(10.5, 14), plain: true, max: r * 3.4, bg: on ? C.or : C.papier }).setDepth(60);
      this.hot(p.x - r * 0.75, p.y, r * 1.5, r * 2.7, { tourner: i, sens: -1 }, r > 29); this.hot(p.x + r * 0.75, p.y, r * 1.5, r * 2.7, { tourner: i, sens: 1 }, r > 29); this.amis((c) => c.tourner === i, p.x + r * 0.75, p.y + r * 1.15);
      return hand;
    });
    this.rang(this.m.seats, this.H - this.px(7, 12), this.px(58, 86), { from: this.px(8, 120), to: this.W - this.px(8, 120), depth: 120, pose: { back: false } });
  }
  /** La tringle qui va d'une serrure à celle qu'elle entraîne : menthe dans le même sens, rose à l'envers. */
  private tringle(ink: Ink, i: number, j: number, way: number) { const a = this.spot(i), b = this.spot(j), { r } = this.g(), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, back = this.w.locks[j]!.link === i ? (i < j ? 1 : -1) * r * 0.34 : 0, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, col = way > 0 ? MATS.haie[0] : C.rose, x0 = a.x + nx * back, y0 = a.y + ny * back, x1 = b.x + nx * back, y1 = b.y + ny * back, t = (r * 1.5) / l, ex = x1 - (x1 - x0) * t, ey = y1 - (y1 - y0) * t, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l; stroke(ink, [x0, y0 + 3, x1, y1 + 3], r * 0.24, C.ombre, 0.4); stroke(ink, [x0, y0, x1, y1], r * 0.2, mix(col, C.encre, 0.25)); stroke(ink, [x0, y0 - 1.5, x1, y1 - 1.5], r * 0.07, col); ink.poly([ex + ux * r * 0.3, ey + uy * r * 0.3, ex - ux * r * 0.2 + nx * r * 0.34, ey - uy * r * 0.2 + ny * r * 0.34, ex - ux * r * 0.2 - nx * r * 0.34, ey - uy * r * 0.2 - ny * r * 0.34], col); const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; ink.poly(disc(mx, my, r * 0.34), C.encre); ink.poly(disc(mx, my, r * 0.27), col); if (way > 0) ink.poly([mx - r * 0.15, my - r * 0.04, mx + r * 0.15, my - r * 0.04, mx + r * 0.15, my + r * 0.04, mx - r * 0.15, my + r * 0.04], C.encre); ink.poly(way > 0 ? [mx - r * 0.04, my - r * 0.15, mx + r * 0.04, my - r * 0.15, mx + r * 0.04, my + r * 0.15, mx - r * 0.04, my + r * 0.15] : [mx - r * 0.15, my - r * 0.04, mx + r * 0.15, my - r * 0.04, mx + r * 0.15, my + r * 0.04, mx - r * 0.15, my + r * 0.04], C.encre); }
  private arc(x: number, y: number, r: number, part: number) { const q = this.add.graphics(), z = Math.max(-1, Math.min(1, part)) * Math.PI * 0.5; q.lineStyle(this.px(5, 8), part > 0 ? 0xffc857 : 0xf28aa0); q.beginPath(); q.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + z, part < 0); q.strokePath(); return q; }
  private fleche(x: number, y: number, r: number, sens: number, col: string, a = 1) { return this.sprite(x, y, [-r * 1.3, -r * 1.3, r * 1.3, r * 1.3], (ink) => { const from = sens > 0 ? -1.15 : Math.PI + 1.15, to = sens > 0 ? -0.35 : Math.PI + 0.35, pts: number[] = []; for (let i = 0; i <= 8; i++) { const q = from + ((to - from) * i) / 8; pts.push(Math.cos(q) * r, Math.sin(q) * r); } stroke(ink, pts, r * 0.11, col, a); const q = to, tx = -Math.sin(q) * sens, ty = Math.cos(q) * sens, ex = Math.cos(q) * r, ey = Math.sin(q) * r; ink.poly([ex + tx * r * 0.3, ey + ty * r * 0.3, ex + Math.cos(q) * r * 0.18, ey + Math.sin(q) * r * 0.18, ex - Math.cos(q) * r * 0.18, ey - Math.sin(q) * r * 0.18], col, a); }); }
  protected async tell(ev: SceneEvent[]) {
    const { r, cx, dw, dh } = this.g();
    await this.cascade(ev.filter((e) => e.k === "pousse"), async (e) => { const a = this.de(e.s), p = this.spot(e.t!); this.hop(e.s); this.o.sound("bois"); await this.lance("main", { x: a.x, y: a.y - a.h * 0.7 }, { x: p.x + e.n! * r * 0.7, y: p.y }, this.px(24, 36), 380); this.fleche(p.x, p.y, r * 1.42, e.n!, C.or).setDepth(300); });
    for (const e of ev.filter((x) => ["tourne", "entraine", "coince"].includes(x.k))) {
      const d = this.dials[e.t!]!, p = this.spot(e.t!); if (e.k === "coince") { this.o.sound("grille"); await this.move(d, { angle: d.angle + 9 }, 90); await this.move(d, { angle: d.angle - 9 }, 110); continue; }
      this.o.sound("cle"); await this.move(d, { angle: d.angle + e.n! * 90 }, e.k === "tourne" ? 330 : 240, "Back.easeOut"); this.eclats(p.x, p.y, 8, e.k === "tourne" ? C.or : C.menthe);
    }
    if (ev.some((e) => e.k === "grande-ouverte")) { this.o.sound("porte"); const rai = this.sprite(cx, this.px(8, 20), [-dw / 2, 0, dw / 2, dh], (ink) => { ink.poly([-dw / 2, 0, dw / 2, 0, dw / 2, dh, -dw / 2, dh], C.lueur); ink.poly([-dw / 2, dh * 0.7, dw / 2, dh * 0.7, dw / 2, dh, -dw / 2, dh], MATS.herbe[0]); }).setDepth(600); const s = rai.scaleX; rai.setScale(0.001, rai.scaleY); await this.move(rai, { scaleX: s }, 700, "Cubic.easeOut"); this.eclats(cx, dh / 2, 30); this.voile(C.papier, 0.6, 500); }
    await this.wait(460);
  }
}
