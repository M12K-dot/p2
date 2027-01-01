import type { royaume } from "@p2/pedagogy/client";
import { C } from "./bois";
import { DAME } from "./pions";
import { RegleScene, type Art, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Le Jeu à information incomplète : la reine, quatre propositions, et cinq rangées de tuiles retournées. */
export class IncompleteScene extends RegleScene {
  private g = { x: 0, y: 0, tw: 0, th: 0, lw: 0, hh: 0 };
  private get w() { return this.m.world as royaume.IncompleteView; }
  protected lieu(): Lieu { return { ciel: C.ciel, bande: "#ffabcc", sol: [C.lagon, C.lagune], y: 0.84 }; }
  protected art(): Art { return { dame: DAME }; }
  private get pied() { return this.big ? Math.min(110, this.H * 0.18) : Math.min(50, this.H * 0.16); }
  private n(x: number) { return x > 9999 ? x.toLocaleString(this.m.words.lang === "en" ? "en-GB" : "fr-FR") : String(x); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, d = this.m.words.dossiers[w.dossier]!, pick = this.m.pick as { demande?: number; tranche?: number } | null, qh = this.ts(34, 58), dame = this.ts(52, 120), bas = H - this.pied - this.ts(6, 12);
    this.img("dame", dame * 0.5, qh + this.ts(8, 14), dame / 190, 0.5, 0).setDepth(30); this.tuile(dame + 2, 5, W - dame - 8, qh, C.ivoire); this.text(dame + 2 + (W - dame - 8) / 2, 5 + qh / 2, d.q, this.ts(13, 23), C.encre, { w: W - dame - 24, lignes: 2 });
    const x0 = dame + 2, lw = Math.min((W - x0) * 0.3, 210), y0 = qh + this.ts(12, 20), hh = this.ts(28, 46), tw = (W - x0 - lw - 6) / 4, th = Math.min((bas - y0 - hh) / 5, this.ts(44, 80)); this.g = { x: x0 + lw, y: y0 + hh, tw, th, lw, hh };
    d.noms.forEach((t, k) => { const x = this.g.x + k * tw, on = pick?.tranche === k; this.tuile(x + 1.5, y0, tw - 3, hh - this.ts(6, 10), on ? C.citron : C.violet); this.text(x + tw / 2, y0 + (hh - this.ts(6, 10)) / 2, t, this.ts(9.5, 15), on ? C.encre : C.ivoire, { w: tw - 6, lignes: 2 }); this.hot(x, y0, tw, hh, { tranche: k }); });
    d.d.forEach(([l, u], r) => {
      const y = this.g.y + r * th, vue = w.donnees[r], on = pick?.demande === r; this.tuile(x0, y, lw - 3, th - this.ts(5, 9), on ? C.citron : C.menthe); this.text(x0 + (lw - 3) / 2, y + (th - this.ts(5, 9)) / 2, u ? `${l} (${u})` : l, this.ts(9, 14.5), C.encre, { w: lw - 10, lignes: 2, weight: 700 });
      for (let k = 0; k < 4; k++) this.dalle(r, k, vue ? this.n(vue[k]!) : null, on); if (!vue) this.hot(x0, y, W - x0, th, { demande: r });
    });
    const gens = this.rang(H - 2, this.pied, { max: this.big ? 12 : 8, note: (s) => { const j = w.joueurs[s.i]!; return `${s.me ? this.m.words.you : s.short} ${j.fait}/${w.avisMax}`; } }); void gens;
  }
  private dalle(r: number, k: number, t: string | null, on = false) { const g = this.g, x = g.x + k * g.tw, y = g.y + r * g.th, h = g.th - this.ts(5, 9), a = this.tuile(x + 1.5, y, g.tw - 3, h, t === null ? (on ? C.citron : C.lagune) : C.ivoire), b = this.text(x + g.tw / 2, y + h / 2, t ?? "?", t === null ? this.ts(14, 22) : this.ts(13, 22), t === null ? (on ? C.encre : C.menthe) : C.encre, { w: g.tw - 6 }); return [a, b]; }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const nw = next.world as royaume.IncompleteView, g = this.g, moi = ev.filter((e) => e.s === this.m.me);
    for (const e of moi) {
      if (e.k === "donnee") { const vue = nw.dossier === this.w.dossier ? nw.donnees[e.t!] : null; for (let k = 0; k < 4; k++) { this.o.sound("carte"); const l = this.dalle(e.t!, k, vue ? this.n(vue[k]!) : "?"); for (const x of l) (x as unknown as { setDepth(n: number): unknown }).setDepth(200); await this.wait(150); } await this.wait(500); }
      if (e.k === "avis-juste" || e.k === "avis-faux") { const x = g.x + (e.t! + 0.5) * g.tw, y = g.y - g.hh * 0.6; this.o.sound(e.k === "avis-juste" ? "couronne" : "sceau"); this.pop(x, y, "couronne", this.ts(0.55, 0.9), 500); if (e.k === "avis-juste") this.gain(x, y + this.ts(40, 60), `+${e.n}`); await this.wait(1300); }
    }
    const eux = ev.filter((e) => e.s !== this.m.me); for (const e of eux) { const q = this.places.get(e.s!); if (q) this.pop(q.x, q.y, e.k === "donnee" ? "etoile" : e.k === "avis-juste" ? "couronne" : "non", this.ts(0.3, 0.5)); } if (eux.length) { this.o.sound("bois"); await this.wait(700); }
    await this.wait(150);
  }
}
