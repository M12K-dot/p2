import type { domaine } from "@p2/pedagogy/client";
import type { Signe } from "./decor";

import { C, MATS, stroke } from "./iso";
import { DuskScene } from "./stage";
import type { SceneEvent } from "./types";

export const LEVIERS = [{ teinte: "#ef5b4c", signe: "lune" }, { teinte: "#ffc857", signe: "feuille" }, { teinte: "#5b8fe6", signe: "cle" }] as const satisfies readonly { teinte: string; signe: Signe }[];
type Pick = { levier?: number; pour?: 0 | 1; franchir?: true; attendre?: true };
/** La Double mission : les toits en haut, les caves en bas ; chaque groupe ouvre les portes de l'autre. */
export class ToitsScene extends DuskScene {
  private get w() { return this.m.world as domaine.DoubleView; }
  private g() { const mid = this.H * 0.5, band = this.H * 0.5; return { mid, band, x0: this.px(20, 60), x1: this.W - this.px(44, 110) }; }
  /** Le sol d'un groupe, et l'abscisse d'une étape. */
  private sol(g: number) { const { mid, band } = this.g(); return g === 0 ? mid - band * 0.17 : this.H - band * 0.19; }
  private pas(g: number, k: number) { const { x0, x1 } = this.g(), n = this.w.groups[g]!.len; return x0 + ((x1 - x0) * (k + 0.35)) / (n + 0.35); }
  private levier(i: number) { const { mid } = this.g(), side = this.w.side ?? 0, d = this.px(54, 88); return { x: this.W / 2 + (i - 1) * d, y: side === 0 ? mid + this.px(13, 18) : mid + this.px(26, 40) }; }
  protected draw() {
    const w = this.w, { mid, band } = this.g(), pick = this.m.pick as Pick | null, tall = band * 0.5;
    this.fond((ink) => {
      this.ciel(ink, "nuit", mid, { etoiles: 22, lune: [this.W * 0.78, band * 0.2, this.px(13, 26)] }); const y = this.sol(0);
      // les toits : des volumes côte à côte, à hauteurs changeantes
      const n = this.px(5, 8); for (let i = 0; i < n; i++) { const a = (this.W * i) / n, b = (this.W * (i + 1)) / n, d = ((i * 37) % 3) * band * 0.05; ink.poly([a, y + 8, b, y + 8, b, mid, a, mid], i % 2 ? MATS.rose[1] : MATS.rose[2]); ink.poly([a - 2, y, b + 2, y, b + 2, y + 9, a - 2, y + 9], i % 2 ? MATS.tuile[0] : MATS.tuile[1]); if (i % 2) ink.poly([a + 8, y - band * 0.12 - d, a + 24, y - band * 0.12 - d, a + 24, y, a + 8, y], MATS.terre[2]); for (let k = 0; k < 2; k++) ink.poly([a + (b - a) * (0.2 + k * 0.4), y + 18, a + (b - a) * (0.36 + k * 0.4), y + 18, a + (b - a) * (0.36 + k * 0.4), y + 18 + band * 0.08, a + (b - a) * (0.2 + k * 0.4), y + 18 + band * 0.08], (i + k) % 3 ? C.lueur : "#4d4494"); }
      // la terre, puis les caves
      ink.poly([0, mid, this.W, mid, this.W, this.H, 0, this.H], "#33244a"); ink.poly([0, mid - 5, this.W, mid - 5, this.W, mid + 5, 0, mid + 5], MATS.haie[1]); ink.poly([0, mid + 5, this.W, mid + 5, this.W, mid + 13, 0, mid + 13], MATS.terre[2]);
      const c = this.sol(1); for (let i = 0; i < 7; i++) { const a = (this.W * i) / 6; ink.poly([a - 6, mid + 13, a + 6, mid + 13, a + 6, c, a - 6, c], "#46315d"); ink.poly([a - 16, mid + 13, a + 16, mid + 13, a + 6, mid + 26, a - 6, mid + 26], "#503866"); } for (let i = 0; i < 12; i++) ink.poly([(this.W * i) / 12 + 1, c, (this.W * (i + 1)) / 12 - 1, c, (this.W * (i + 1)) / 12 - 1, this.H, (this.W * i) / 12 + 1, this.H], i % 2 ? MATS.terre[1] : "#96607a"); ink.poly([0, c, this.W, c, this.W, c + 5, 0, c + 5], MATS.terre[0]);
    });
    w.groups.forEach((x, g) => {
      const y = this.sol(g), dw = Math.min(this.px(38, 62), (this.pas(g, 1) - this.pas(g, 0)) * 0.6), dh = tall * 0.92, mine = g === w.side;
      for (let k = 0; k < x.len; k++) {
        const px = (this.pas(g, k) + this.pas(g, k + 1)) / 2, passed = k < x.at, lit = passed || (k === x.at && x.lit) || (k === x.at + 1 && x.nextLit), want = x.wants[k], now = k === x.at, on = now && mine && !!pick?.franchir;
        this.sprite(px, y, [-dw * 0.75, -dh * 1.25, dw * 0.75, 6], (ink) => { ink.poly([-dw * 0.62, 2, -dw * 0.62, -dh * 1.04, dw * 0.62, -dh * 1.04, dw * 0.62, 2], on ? C.corail : g ? MATS.pierre[1] : MATS.creme[1]); ink.poly([0, 2, 0, -dh * 1.04, dw * 0.62, -dh * 1.04, dw * 0.62, 2], on ? "#b83e5f" : g ? MATS.pierre[2] : MATS.creme[2]); ink.poly([-dw * 0.46, 2, -dw * 0.46, -dh * 0.9, dw * 0.46, -dh * 0.9, dw * 0.46, 2], C.encre); if (passed) ink.poly([-dw * 0.46, 2, -dw * 0.46, -dh * 0.9, -dw * 0.2, -dh * 0.82, -dw * 0.2, 2], MATS.bois[1]); else { ink.poly([-dw * 0.42, 2, -dw * 0.42, -dh * 0.86, dw * 0.42, -dh * 0.86, dw * 0.42, 2], lit ? MATS.haie[1] : MATS.bois[2]); ink.poly([-dw * 0.42, -dh * 0.3, dw * 0.42, -dh * 0.3, dw * 0.42, -dh * 0.24, -dw * 0.42, -dh * 0.24], C.encre, 0.35); } }).setDepth(40).setAlpha(passed ? 0.75 : 1);
        // la lumière au-dessus de la porte : sa couleur n'est connue que du groupe d'en face
        const s = this.px(23, 36); if (!passed) { const q = this.add.graphics({ x: px, y: y - dh * 0.58 }).setDepth(60); q.fillStyle(0x2b1f47); q.fillCircle(0, 0, s * 0.62); if (want !== null && want !== undefined) { q.fillStyle(parseInt(LEVIERS[want]!.teinte.slice(1), 16)); q.fillCircle(0, 0, s * 0.54); this.signe(LEVIERS[want]!.signe, px, y - dh * 0.58, s * 0.8, C.encre, C.papier).setDepth(61); if (now && !x.lit) this.loop(q, { scale: 1.14 }, 480); } else { q.fillStyle(lit ? 0x3fb39a : 0x4a3570); q.fillCircle(0, 0, s * 0.5); if (!lit && now) this.text(px, y - dh * 0.58, "?", s * 0.6, C.papier, { weight: 850 }).setDepth(61); } if (lit) this.signe("lampe", px, y - dh * 1.1, this.px(20, 32)).setDepth(62); if (now && !x.lit && x.light > 0) this.crans(px - dw * 0.5, y - dh * 1.16, dw, 7, x.light / w.leverNeed, C.or).setDepth(62); }
        if (now && x.push > 0) this.crans(px - dw * 0.5, y + 4, dw, 7, x.push / w.doorNeed, C.menthe).setDepth(62); if (now && mine) { this.hot(px, y - dh / 2, dw * 1.3, dh, { franchir: true }); if (x.topic) this.etiq(px, y + this.px(12, 20), this.sujet(x.topic.subject), { size: this.px(10.5, 14), bg: on ? C.or : C.papier, max: this.px(96, 150) }).setDepth(400); }
      }
      const list = this.m.seats.filter((s) => w.agents[s.i]!.side === g), ex = this.pas(g, x.at), h = this.px(44, 76); list.slice(0, 8).forEach((s, i) => this.poser(s, Math.max(h * 0.3, ex - h * 0.12 - i * h * 0.36), y + 2, h * (s.me ? 1.1 : 1), {}, 120 - i)); for (const s of list.slice(8)) { const img = this.pion(s, ex, y, h).setAlpha(0); this.crew.set(s.i, { x: ex, y, h, img }); }
      const fx = this.W - this.px(22, 56); this.signe("grille", fx, y - dh * 0.4, this.px(40, 70), C.papier).setDepth(30); if (x.at >= x.len) this.eclatFixe(fx, y - dh * 0.4);
    });
    // mes trois leviers : ils ouvrent chez les autres
    if (w.side !== null) { const them = w.groups[1 - w.side]!; LEVIERS.forEach((v, i) => { const p = this.levier(i), on = pick?.levier === i, s = this.px(40, 62), pour = them.wants[them.at] === i && !them.lit ? 0 : them.wants[them.at + 1] === i && !them.nextLit ? 1 : null; this.sprite(p.x, p.y, [-s * 0.7, -s * 0.8, s * 0.7, s * 0.45], (ink) => { ink.poly([-s * 0.52, -s * 0.06, s * 0.52, -s * 0.06, s * 0.44, s * 0.34, -s * 0.44, s * 0.34], on ? C.corail : C.encre); ink.poly([-s * 0.42, 0, s * 0.42, 0, s * 0.36, s * 0.27, -s * 0.36, s * 0.27], v.teinte); stroke(ink, [0, 0, (on ? -1 : 1) * s * 0.2, -s * 0.42], s * 0.13, C.papier); ink.poly([(on ? -1 : 1) * s * 0.2 - s * 0.14, -s * 0.46, (on ? -1 : 1) * s * 0.2, -s * 0.62, (on ? -1 : 1) * s * 0.2 + s * 0.14, -s * 0.46, (on ? -1 : 1) * s * 0.2, -s * 0.3], v.teinte); }).setDepth(300); this.signe(v.signe, p.x, p.y + s * 0.13, s * 0.36, C.encre, C.papier).setDepth(301); if (pour !== null) { this.etiq(p.x, p.y + s * 0.5, this.sujet(w.levers[i]!.subject), { size: this.px(9.5, 13), plain: true, max: this.px(54, 88), bg: on ? C.or : C.papier }).setDepth(302); this.hot(p.x, p.y, s * 1.25, s * 1.3, { levier: i, pour }); } this.amis((c) => c.levier === i, p.x + s * 0.3, p.y + s * 0.3); }); }
  }
  private eclatFixe(x: number, y: number) { const q = this.add.graphics({ x, y }).setDepth(29); q.fillStyle(0xffe9a3, 0.35); q.fillCircle(0, 0, this.px(28, 48)); this.loop(q, { scale: 1.15 }, 800); }
  protected async tell(ev: SceneEvent[]) {
    const w = this.w;
    await this.cascade(ev.filter((e) => e.k === "levier" || e.k === "pousse"), async (e) => {
      const c = this.de(e.s), g = w.agents[e.s!]!.side; this.hop(e.s);
      if (e.k === "pousse") { this.o.sound("bois"); const px = (this.pas(g, w.groups[g]!.at) + this.pas(g, w.groups[g]!.at + 1)) / 2; await this.lance("main", { x: c.x, y: c.y - c.h * 0.6 }, { x: px, y: this.sol(g) - 20 }, this.px(22, 34), 340); return; }
      const o = 1 - g, k = Math.min(w.groups[o]!.len - 1, w.groups[o]!.at + e.n!), px = (this.pas(o, k) + this.pas(o, k + 1)) / 2, p = { x: px, y: this.sol(o) - this.g().band * 0.28 }; this.o.sound("cle"); const q = this.add.circle(c.x, c.y - c.h * 0.6, this.px(6, 9), parseInt(LEVIERS[e.t!]!.teinte.slice(1), 16)).setStrokeStyle(2.500, 0xfff6ea).setDepth(720); await this.move(q, { y: this.g().mid }, 200); await this.move(q, { x: p.x }, 280); await this.move(q, { y: p.y }, 200); this.eclats(p.x, p.y, 8, LEVIERS[e.t!]!.teinte); q.destroy();
    }, 130);
    for (const e of ev.filter((x) => ["lumiere", "franchit", "arrive"].includes(x.k))) {
      const g = e.t!; if (e.k === "lumiere") { const px = (this.pas(g, e.n!) + this.pas(g, e.n! + 1)) / 2, y = this.sol(g) - this.g().band * 0.42; this.o.sound("lampe"); const q = this.add.circle(px, y, 8, 0xffe9a3, 0.8).setDepth(710); void this.move(q, { scale: 4, alpha: 0 }, 420); this.eclats(px, y, 10, C.lueur); await this.wait(190); continue; }
      const x = this.pas(g, e.n!); this.o.sound("porte"); await Promise.all(this.m.seats.filter((s) => w.agents[s.i]!.side === g).slice(0, 8).map((s, i) => this.marche(s.i, x - i * this.px(16, 28), this.sol(g) + 2, 520))); this.eclats(x, this.sol(g) - 20, e.k === "arrive" ? 26 : 10, e.k === "arrive" ? C.or : C.menthe);
    }
    await this.wait(460);
  }
}
