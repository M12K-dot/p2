import type { royaume } from "@p2/pedagogy/client";
import { C, svg } from "./bois";
import { ECU, ROULEAU } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

const TOILE = svg(400, 60, `<path d="M0 0H400V34${Array.from({ length: 10 }, (_, i) => `Q${380 - i * 40} 66 ${360 - i * 40} 34`).join("")}Z" fill="${C.ivoire}"/>${Array.from({ length: 5 }, (_, i) => `<path d="M${i * 80} 0h40V34Q${i * 80 + 20} 66 ${i * 80} 34Z" fill="${C.cerise}"/>`).join("")}<path d="M0 0H400V7H0Z" fill="${C.brique}"/>`);
/** Le Marché des règles : un étal de rouleaux, puis la manche jouée sous ceux qu'on a vendus. */
export class MarcheScene extends RegleScene {
  private lots: { x: number; y: number; img: Img }[] = []; private gens = new Map<number, { x: number; y: number; h: number }>();
  private get w() { return this.m.world as royaume.MarcheView; }
  protected lieu(): Lieu { return { ciel: "#ffd9a8", bande: "#ffcf94", sol: [C.mandarine, C.citron], y: 0.68 }; }
  protected art(): Art { return { ...ROULEAU, ecu: ECU, toile: TOILE }; }
  private get pied() { return Math.min(this.ts(74, 134), this.H * 0.26); }
  private nom(l: { x: royaume.Etal }) { return this.m.words.etals[l.x]![0]; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, pick = this.m.pick as { achat?: number | null; t?: number; dur?: boolean } | null, top = H - this.pied; this.lots = [];
    this.gens = this.rang(H - 3, this.pied, { note: (s) => `${s.me ? this.m.words.you : s.short} ${w.ecus[s.i]}` });
    if (w.marche) {
      const L = Math.min(W - 16, this.ts(520, 900)), x0 = (W - L) / 2, n = w.etal.length, cw = L / n, u = Math.min(cw * 0.72, (top - this.ts(82, 140)) * 0.86); for (const x of [x0 + 6, x0 + L - 14]) this.rect(x, 20, 8, top - 26, C.brique); this.add.image(W / 2, 2, "toile").setOrigin(0.5, 0).setDisplaySize(L + 10, this.ts(44, 78)).setDepth(40); this.tuile(x0, top - this.ts(34, 54), L, this.ts(22, 34), C.brique, { ep: this.ts(8, 14) });
      w.etal.forEach((l, k) => { const x = x0 + (k + 0.5) * cw, y = top - this.ts(36, 58), on = pick?.achat === k, cher = this.m.me !== null && l.prix > w.ecus[this.m.me]!; if (on) this.tuile(x - cw * 0.46, y - u * 1.34, cw * 0.92, u * 1.34, C.citron, { ep: 0 }); const img = this.img(l.x, x, y - (on ? 6 : 0), u / 80, 0.5, 1).setDepth(20); if (cher) img.setAlpha(0.45); this.lots.push({ x, y, img }); this.text(x, y - u * 1.18, this.nom(l), this.ts(10.5, 16), C.encre, { w: cw * 0.9, lignes: 2 }).setDepth(22); this.img("ecu", x - this.ts(9, 14), y + this.ts(12, 18), this.ts(0.26, 0.42)).setDepth(23); this.text(x + this.ts(8, 13), y + this.ts(11, 17), String(l.prix), this.ts(15, 24), C.ivoire).setDepth(23); if (!cher) this.hot(x - cw / 2, y - u * 1.4, cw, u * 1.4 + this.ts(26, 40), { achat: k }); });
      return;
    }
    const n = w.lois.length, bw = Math.min(this.ts(118, 210), (W - 10) / Math.max(1, n)); w.lois.forEach((l, k) => { const x = W / 2 + (k - (n - 1) / 2) * bw; this.rect(x - bw * 0.3, 0, 3, 10, C.encre); this.rect(x + bw * 0.3, 0, 3, 10, C.encre); this.tuile(x - bw / 2 + 3, 9, bw - 6, this.ts(46, 78), C.cerise); this.img(l.x, x - bw * 0.31, 9 + this.ts(23, 39), this.ts(0.42, 0.75)); this.text(x + bw * 0.14, 9 + this.ts(23, 39), this.nom(l), this.ts(11, 17), C.ivoire, { w: bw * 0.58, lignes: 2 }); });
    const y = this.ts(76, 130), sh = top - y - this.ts(16, 30), sw = Math.min((W - 24) / 3, this.ts(150, 260)), vise = w.lois.find((l) => l.x === "matiere"); w.sujets.forEach((s, k) => { const x = W / 2 + (k - 1) * (sw + 4), on = pick?.t === k; this.tuile(x - sw / 2, y, sw, sh, on ? C.citron : k === 1 ? C.lagune : C.violet, { ep: this.ts(8, 14) }); const fg = on ? C.encre : C.ivoire; this.text(x, y + sh * 0.36, this.m.subjects[s.subject] ?? s.subject, this.ts(14, 23), fg, { w: sw - 12, lignes: 2 }); this.text(x, y + sh * 0.7, on && pick?.dur !== undefined ? (pick.dur ? "5" : "3") : s.topic, on && pick?.dur !== undefined ? this.ts(20, 34) : this.ts(9, 14), fg, { w: sw - 12, lignes: 2, weight: 600 }); if (vise?.t === k) this.img("matiere", x + sw * 0.38, y + 4, this.ts(0.42, 0.7)); this.lots.push({ x, y: y + sh / 2, img: this.img("ecu", x, y + sh, 0.01) }); this.hot(x - sw / 2, y, sw, sh + 8, { t: k }); });
  }
  protected async tell(ev: RegleEvent[], _n: RegleModel) {
    void _n; const vendus = ev.filter((e) => e.k === "vendu" || e.k === "offert"), vite = this.m.seats.length > 6;
    for (const [i, e] of vendus.entries()) { const k = this.w.etal.findIndex((l) => l.x === e.x), from = this.lots[k], x = this.W / 2 + (i - (vendus.length - 1) / 2) * this.ts(80, 140), c = this.img(e.x!, from?.x ?? this.W / 2, (from?.y ?? this.H * 0.5) - 40, this.ts(0.8, 1.3)).setDepth(500); from?.img.setVisible(false); this.o.sound("carte"); if (e.s !== undefined) { const p = this.places.get(e.s); if (p) this.gain(p.x, p.y, `-${e.n}`, C.ciel); } await this.saut(c, { x, y: this.H * 0.32 }, 30, 380); const l = this.plaque(x, this.H * 0.32 + this.ts(44, 74), this.m.words.etals[e.x!]![0], { size: this.ts(11, 16), bg: C.cerise, max: this.ts(110, 190) }).setDepth(501); l.x = Math.max(l.width / 2, Math.min(this.W - l.width / 2, l.x)); await this.wait(520); }
    if (vendus.length) await this.wait(500);
    for (const e of ev) if (e.k === "gagne") { const l = this.lots[e.t!], q = this.places.get(e.s!); if (!q) continue; for (let j = 0; j < Math.min(5, Math.ceil(e.n! / 2)); j++) { const c = this.img("ecu", l?.x ?? q.x, l?.y ?? q.y - 60, this.ts(0.26, 0.42)).setDepth(400 + j); void this.wait(j * 60).then(() => this.saut(c, { x: q.x, y: q.y + 16 }, 40, 380)).then(() => c.destroy()); } this.o.sound("piece"); await this.wait(vite ? 120 : 420); this.gain(q.x, q.y, `+${e.n}`); await this.wait(vite ? 80 : 340); }
    const red = new Map<number, number>(); for (const e of ev) if (e.k === "redevance") red.set(e.s!, (red.get(e.s!) ?? 0) + e.n!); if (red.size) { this.o.sound("couronne"); for (const [s, n] of red) { const q = this.places.get(s); if (q) this.gain(q.x, q.y - this.ts(18, 30), `+${n}`, C.menthe); } await this.wait(900); }
    await this.wait(300);
  }
}

