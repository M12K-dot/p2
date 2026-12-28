import type { royaume } from "@p2/pedagogy/client";
import { C } from "./bois";
import { battant } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** La Double vérité : un couloir, deux portes, deux phrases. Les pions se rangent devant celle qu'ils croient. */
export class VeriteScene extends RegleScene {
  private portes: { x: number; y: number; w: number; img: Img }[] = []; private gens = new Map<number, { x: number; y: number; h: number; img: Img }>();
  private get w() { return this.m.world as royaume.VeriteView; }
  protected lieu(): Lieu { return { ciel: "#6a35b8", bande: "#7542c4", sol: [C.ivoire, C.violet], y: 0.72 }; }
  protected art(): Art { return Object.fromEntries(([0, 1] as const).flatMap((k) => (["fermee", "ouverte", "murée"] as const).map((o) => [`${k}${o}`, battant(k, o)]))); }
  private get pied() { return Math.min(this.ts(70, 126), this.H * 0.24); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, pick = this.m.pick as { porte?: number; jure?: boolean } | null, tete = this.ts(56, 96), sol = H - this.pied * 0.86, dh = Math.min(sol - tete - 4, H * 0.62), dw = (dh * 150) / 214; this.portes = [];
    // les salles déjà ouvertes
    for (let k = 0; k < w.but; k++) this.add.circle(W / 2 + (k - (w.but - 1) / 2) * this.ts(18, 28), this.ts(9, 14), this.ts(5.5, 9), k < w.ouvertes ? 0xffe14a : 0x2f0f61);
    this.tuile(8, this.ts(18, 30), W - 16, tete - this.ts(20, 32), C.ivoire); const ask = [w.carte.ask, w.carte.dit].filter(Boolean).join(" "); this.text(W / 2, this.ts(18, 30) + (tete - this.ts(20, 32)) / 2, ask, this.ts(13, 21), C.encre, { w: W - 34, lignes: 2 });
    for (const k of [0, 1] as const) {
      const x = W / 2 + (k ? 1 : -1) * Math.min(W * 0.25, dw * 1.15), on = pick?.porte === k; if (on) this.tuile(x - dw * 0.58, sol - dh - 5, dw * 1.16, dh + 7, C.citron, { ep: 0 }); const img = this.img(`${k}fermee`, x, sol, dh / 214, 0.5, 1).setDepth(10); this.portes.push({ x, y: sol, w: dw, img });
      const l = this.plaque(x, sol - dh * 0.44, w.carte.portes[k], { size: this.ts(13, 21), bg: C.ivoire, max: Math.min(W * 0.48, dw * 1.7), lignes: 3 }).setDepth(12); void l; if (on && pick.jure) this.img("couronne", x, sol - dh * 0.9, this.ts(0.5, 0.85)).setDepth(13); this.hot(x - Math.min(W * 0.25, dw * 0.8), sol - dh, Math.min(W * 0.5, dw * 1.6), dh, { porte: k });
    }
    for (const x of this.m.picks) { const c = x.choice as { porte: 0 | 1 }, p = this.portes[c.porte]!; this.pion(this.m.seats[x.seat]!, p.x + (((x.seat * 31) % 9) / 9 - 0.5) * p.w, p.y + 3, this.pied * 0.4).setDepth(20).setAlpha(0.85); }
    this.gens = this.rang(H - 3, this.pied, { note: (s) => `${s.me ? this.m.words.you : s.short} ${w.pts[s.i]}` });
  }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const voix = ev.filter((e) => e.k === "voix"), n = [0, 0], fin = ev.find((e) => ["bonne-porte", "mauvaise-porte", "portes-closes"].includes(e.k)), nw = next.world as royaume.VeriteView, venus: { img: Img; porte: number }[] = [];
    await Promise.all(voix.map(async (e, k) => { await this.wait(k * 110); const a = this.gens.get(e.s!)!, p = this.portes[e.t!]!, h = this.pied * 0.62, i = this.pion(this.m.seats[e.s!]!, a.x, a.y + a.h * 0.5, h).setDepth(300 + k), j = n[e.t!]!++; venus.push({ img: i, porte: e.t! }); a.img.setAlpha(0.25); this.o.sound("saut"); await this.saut(i, { x: p.x + ((j % 5) - 2) * Math.min(h * 0.44, p.w * 0.22), y: p.y + 6 + Math.floor(j / 5) * 8 }, 26, 380); if (e.n === 2) this.gain(i.x, i.y - h, "×2", C.rose); }));
    await this.wait(voix.length ? 500 : 200); if (!fin) return; const t = fin.t as 0 | 1;
    if (fin.k === "bonne-porte") { this.o.sound("porte"); this.portes[t]!.img.setTexture(`${t}ouverte`); this.portes[1 - t]!.img.setTexture(`${1 - t}murée`); await this.wait(250); this.o.sound("couronne"); await Promise.all(venus.map((v) => this.move(v.img, v.porte === t ? { x: this.portes[t]!.x, y: this.portes[t]!.y - this.portes[t]!.w * 0.3, scale: v.img.scale * 0.35, alpha: 0 } : { alpha: 0.4 }, 620))); }
    else if (fin.k === "mauvaise-porte") { this.o.sound("porte"); this.portes[t]!.img.setTexture(`${t}murée`); await this.wait(300); this.o.sound("sceau"); await Promise.all(venus.map((v) => this.move(v.img, { y: v.img.y + 14 }, 240))); }
    else { this.o.sound("sceau"); await this.wait(300); }
    if (nw.passee) { const l = this.plaque(this.W / 2, this.H * 0.5, `${nw.passee.dit} : ${nw.passee.vrai}`, { size: this.ts(13, 20), bg: C.citron, max: this.W - 20, lignes: 2 }).setDepth(600).setScale(0.3); await this.move(l, { scale: 1 }, 200, "Back.easeOut"); await this.wait(1200); }
  }
}
