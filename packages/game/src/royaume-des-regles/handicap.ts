import { royaume } from "@p2/pedagogy/client";
import { C, hex } from "./bois";
import { CHARGE, PANACHE } from "./objets";
import { RegleScene, type Art, type Img, type Lieu, type Pt } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** La Partie à handicap : une piste en lacets, et une charge au pied de qui mène. */
export class HandicapScene extends RegleScene {
  private c = { x: 0, y: 0, w: 0, h: 0, n: 8 }; private pions = new Map<number, { img: Img; at: number; charge: Img | null }>();
  private get w() { return this.m.world as royaume.HandicapView; }
  protected lieu(): Lieu { return { ciel: C.mandarine, bande: "#ff8f4d" }; }
  protected art(): Art { return { ...CHARGE, panache: PANACHE }; }
  private get ph() { return Math.min(this.c.h * 1.02, this.c.w * 1.25); }
  /** Centre de la case `k` ; la case 0 est le départ. Une rangée sur deux va vers la gauche. */
  private at(k: number): Pt { const { x, y, w, h, n } = this.c, r = Math.floor(k / n), i = r % 2 ? n - 1 - (k % n) : k % n; return { x: x + (i + 0.5) * w, y: y + (r + 0.5) * h }; }
  private place(i: number, at: number): Pt { const pals = this.w.coureurs.flatMap((v, k) => (v.at === at ? [k] : [])), j = Math.max(0, pals.indexOf(i)), n = Math.max(1, pals.length), q = this.at(at), s = Math.min(this.c.w * 0.62, 18 * n); return { x: q.x + (n > 1 ? (j / (n - 1) - 0.5) * s : 0), y: q.y + this.c.h * 0.3 }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, cells = w.piste + 1, pick = this.m.pick as { a?: number; charge?: string } | null, pied = this.ts(44, 74); let n = 4, best = 0; for (let k = 4; k <= 13; k++) { const rows = Math.ceil(cells / k), s = Math.min((W - 14) / k, (H - pied - this.ts(30, 44)) / rows / 1.05); if (s > best) { best = s; n = k; } } const rows = Math.ceil(cells / n), cw = (W - 14) / n, ch = Math.min((H - pied - this.ts(28, 40)) / rows, cw * 1.35);
    this.c = { x: 7, y: Math.max(this.ts(22, 30), (H - pied - ch * rows) / 2 + 8), w: cw, h: ch, n };
    for (let k = 0; k < cells; k++) { const q = this.at(k), fin = k === w.piste, c = fin ? C.citron : k === 0 ? C.menthe : k % 2 ? C.ivoire : C.rose; this.tuile(q.x - cw / 2 + 1.5, q.y - ch * 0.38, cw - 3, ch * 0.76, c, { ep: this.ts(5, 9), coin: 5 }); if (fin) this.img("couronne", q.x, q.y - ch * 0.04, (Math.min(cw, ch) * 0.6) / 80); else if (k) this.text(q.x - cw * 0.34, q.y - ch * 0.26, String(k), this.ts(8.5, 13), k % 2 ? C.cerise : C.ivoire, { ox: 0 }); if (k > 0 && k % n === 0) { const a = this.at(k - 1); this.rect(q.x - this.ts(5, 9), a.y + ch * 0.38, this.ts(10, 18), ch * 0.24, C.cerise).setDepth(-1); } }
    const me = this.m.me === null ? null : w.coureurs[this.m.me]!; if (me && this.m.can) royaume.PAS.forEach((p, a) => { const to = Math.min(w.piste, me.at + p), q = this.at(to); if (pick?.a === a) this.vise(q.x, q.y, Math.min(cw, ch) * 0.36, 30); else { const g = this.add.graphics().setDepth(30); g.fillStyle(hex(C.lagune)).fillCircle(q.x + cw * 0.3, q.y + ch * 0.18, this.ts(8, 13)); this.text(q.x + cw * 0.3, q.y + ch * 0.18, `+${p}`, this.ts(9, 14), C.ivoire).setDepth(31); } this.hot(q.x - cw / 2, q.y - ch / 2, cw, ch, { a }); });
    this.pions.clear(); w.coureurs.forEach((v, i) => { const s = this.m.seats[i]!, q = this.place(i, v.at), h = this.ph; this.ombrePied(q.x, q.y - 2, h * 0.5).setDepth(99); const img = this.pion(s, q.x, q.y, h).setDepth(100 + q.y / 10 + (s.me ? 1 : 0)), load = s.me && pick?.charge ? pick.charge : null, ch2 = load ? this.img(load, q.x + h * 0.3, q.y, (h * 0.42) / 80, 0.5, 1).setDepth(160) : null; this.pions.set(i, { img, at: v.at, charge: ch2 }); this.places.set(i, { x: q.x, y: q.y - h }); });
    // l'ardoise : les cases et le panache de chacun
    const per = this.m.seats.length, gap = Math.min(this.ts(120, 190), (W - 8) / Math.min(per, this.big ? 6 : 4)), top = [...this.m.seats].sort((a, b) => Number(b.me) - Number(a.me) || w.coureurs[b.i]!.at + w.coureurs[b.i]!.panache - w.coureurs[a.i]!.at - w.coureurs[a.i]!.panache).slice(0, this.big ? 6 : 4);
    top.forEach((s, k) => { const v = w.coureurs[s.i]!, x = W / 2 + (k - (top.length - 1) / 2) * gap; this.tuile(x - gap / 2 + 2, H - pied + 4, gap - 4, pied - this.ts(11, 18), w.tete.includes(s.i) ? C.citron : C.ivoire); this.text(x, H - pied * 0.74, s.me ? this.m.words.you : s.short, this.ts(10, 15), C.encre, { w: gap - 12 }); this.text(x - gap * 0.13, H - pied * 0.42, `${v.at} +${v.panache}`, this.ts(11, 17), C.brique); this.img("panache", x + gap * 0.27, H - pied * 0.5, this.ts(0.24, 0.42)); });
  }
  protected async tell(ev: RegleEvent[], _n: RegleModel) {
    void _n; const go = ev.filter((e) => e.k === "avance").sort((a, b) => Number(b.s === this.m.me) - Number(a.s === this.m.me)), vite = go.length > 5;
    await Promise.all(go.map(async (e, k) => {
      const p = this.pions.get(e.s!)!, h = this.ph; await this.wait(k * (vite ? 90 : 420)); const load = e.x ? this.img(e.x, p.img.x + h * 0.3, p.img.y, (h * 0.42) / 80, 0.5, 1).setDepth(205) : null; p.charge?.setVisible(false); p.img.setDepth(204);
      for (let c = p.at + 1; c <= e.t!; c++) { const q = this.at(c); this.o.sound("saut"); const to = { x: q.x, y: q.y + this.c.h * 0.3 }; if (load) void this.saut(load, { x: to.x + h * 0.3, y: to.y }, 10, vite ? 110 : 230); await this.saut(p.img, to, 18, vite ? 110 : 230); }
      const f = ev.find((x) => x.k === "panache" && x.s === e.s); if (f) { const i = this.img("panache", p.img.x, p.img.y - h, this.ts(0.4, 0.7)).setDepth(300); this.o.sound("piece"); void this.move(i, { y: i.y - 30 }, 420); this.gain(p.img.x, p.img.y - h * 1.1, `+${f.n}`, C.ciel); await this.wait(420); i.destroy(); }
    }));
    for (const e of ev) if (e.k === "arrive") { const p = this.pions.get(e.s!)!; this.o.sound("couronne"); this.pop(p.img.x, p.img.y - this.ph * 1.1, "couronne", this.ts(0.6, 1)); await this.wait(600); }
    await this.wait(500);
  }
}
