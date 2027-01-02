import { royaume } from "@p2/pedagogy/client";
import { C } from "./bois";
import { ARTICLE, LEVIER } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Le Défi du maître du jeu : cinq leviers, et l'arbitre debout sur la machine. */
export class MaitreScene extends RegleScene {
  private leviers: { x: number; y: number; img: Img; u: number }[] = []; private chef: { x: number; y: number; img: Img } | null = null;
  private get w() { return this.m.world as royaume.MaitreView; }
  protected lieu(): Lieu { return { ciel: C.lilas, bande: "#c6adf5", sol: [C.citron, C.mandarine], y: 0.7 }; }
  protected art(): Art { return { ...LEVIER, ...Object.fromEntries(ARTICLE.map((a, i) => [`a${i}`, a])) }; }
  private get pied() { return Math.min(this.ts(70, 128), this.H * 0.25); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, pick = this.m.pick as { article?: number; position?: number; pari?: number; t?: number; dur?: boolean } | null, L = Math.min(W - 10, 900), x0 = (W - L) / 2, cw = L / 5, top = H - this.pied, y1 = Math.min(H * 0.27, this.ts(96, 200)), mh = top - y1 - this.ts(10, 20), chefS = this.m.seats[w.arbitre]!, ch = Math.min(y1 * 1.02, this.ts(98, 190));
    // l'arbitre domine la machine
    this.ombrePied(W / 2, y1 + 2, ch * 0.6).setDepth(9); const img = this.pion(chefS, W / 2, y1 + 4, ch).setDepth(10); this.img("couronne", W / 2, y1 - ch * 0.86, (ch * 0.36) / 80).setDepth(11); this.chef = { x: W / 2, y: y1 + 4, img };
    this.plaque(W / 2 + ch * 0.45, y1 - ch * 0.5, chefS.me ? this.m.words.you : chefS.short, { size: this.ts(11, 17), bg: chefS.me ? C.citron : C.violet, ox: 0, max: W / 2 - ch * 0.5 }); const dit = w.arbitrage ? (chefS.me ? pick?.pari ?? null : null) : w.annonce; if (dit !== null) this.plaque(W / 2 - ch * 0.45, y1 - ch * 0.5, `${dit}`, { size: this.ts(18, 30), bg: C.rose, ox: 1 });
    this.tuile(x0, y1, L, mh, C.violet, { ep: this.ts(9, 16) }); this.leviers = [];
    royaume.ARTICLES.forEach((a, k) => {
      const x = x0 + (k + 0.5) * cw, u = Math.min(cw * 0.86, mh * 0.5), on = pick?.article === k, pos = on && pick.position !== undefined ? pick.position : w.loi[k]!, [nom, etats] = this.m.words.articles[a]!, vif = w.loi[k] !== 0 || on; if (on || w.dernier === k) this.tuile(x - cw * 0.47, y1 + 5, cw * 0.94, mh - 12, on ? C.citron : "#6a35b8", { ep: 0 }); const fg = on ? C.encre : C.ivoire;
      this.text(x, y1 + this.ts(13, 22), nom, this.ts(10.5, 17), on ? C.cerise : C.citron, { w: cw - 6 }); const im = this.img(`${k}-${pos}`, x, y1 + this.ts(20, 34), u / 90, 0.5, 0); this.leviers.push({ x, y: y1 + this.ts(20, 34), img: im, u }); this.text(x, y1 + this.ts(24, 38) + (u * 124) / 90 + (mh - this.ts(28, 46) - (u * 124) / 90) / 2, etats[pos]!, this.ts(9, 14.5), fg, { w: cw - 7, lignes: 4, weight: vif ? 800 : 500 });
      this.hot(x - cw / 2, y1, cw, mh, w.arbitrage ? { article: k } : null);
    });
    this.rang(H - 3, this.pied, { note: (s) => `${s.me ? this.m.words.you : s.short} ${w.pts[s.i]}`, flou: (s) => s.i === w.arbitre, vise: (s) => !w.arbitrage && w.loi[2] !== 0 && w.bas.includes(s.i) });
  }
  protected override hot(x: number, y: number, w: number, h: number, c: unknown) { if (c) super.hot(x, y, w, h, c); }
  protected async tell(ev: RegleEvent[], _n: RegleModel) {
    void _n; const vite = this.m.seats.length > 7;
    for (const e of ev) {
      if (e.k === "loi-changee") { const l = this.leviers[e.t!]!, etat = this.m.words.articles[royaume.ARTICLES[e.t!]!]![1][e.n!]!; if (this.chef) void this.saut(this.chef.img, { x: this.chef.x, y: this.chef.y }, 16, 320); this.vise(l.x, l.y + l.u * 0.5, l.u * 0.5, 40); await this.wait(420); this.o.sound("levier"); l.img.setTexture(`${e.t}-${e.n}`); await this.wait(200); this.plaque(this.W / 2, l.y + l.u * 1.1, etat, { size: this.ts(14, 24), bg: C.citron, max: this.W - 24 }).setDepth(600); await this.wait(1200); }
      if (e.k === "loi-inchangee") { this.o.sound("bois"); await this.wait(500); }
      if (e.k === "arbitre-annonce" && this.chef) { this.gain(this.chef.x, this.chef.y - 60, String(e.n), C.rose); await this.wait(700); }
      if (e.k === "marque") { const q = this.places.get(e.s!); if (q) { this.o.sound("piece"); this.gain(q.x, q.y, `+${e.n}`); } await this.wait(vite ? 150 : 420); }
      if (e.k.startsWith("arbitre-") && e.k !== "arbitre-annonce") { const c = this.chef; if (c) { await this.wait(300); if (e.n) { this.o.sound(e.k === "arbitre-juste" ? "couronne" : "piece"); this.gain(c.x, c.y - 70, `+${e.n}`); } else this.gain(c.x, c.y - 70, String(e.t), C.lilas); await this.wait(900); } }
    }
    await this.wait(350);
  }
}
