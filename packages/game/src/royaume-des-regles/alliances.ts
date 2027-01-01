import type { royaume } from "@p2/pedagogy/client";
import { C, hex } from "./bois";
import { MAISON, MAISON_C, MASQUE, lanterne } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Le Jeu des alliances : un bal masqué, et une lanterne par maison qui monte à son mât. */
export class AlliancesScene extends RegleScene {
  private gens = new Map<number, { x: number; y: number; h: number; img: Img; masque: Img | null }>(); private mats: { x: number; img: Img; n: number }[] = [];
  private get w() { return this.m.world as royaume.AlliancesView; }
  protected lieu(): Lieu { return { ciel: C.encre, bande: "#2a1450", sol: [C.violet, "#6a35b8"], y: 0.6 }; }
  protected art(): Art { return { masque: MASQUE, ...Object.fromEntries(MAISON.flatMap((s, k) => [[`m${k}`, s], [`l${k}`, lanterne(true, MAISON_C[k])], [`l${k}0`, lanterne(false)]])) }; }
  private get ciel() { return this.H * 0.5; }
  private y(n: number, max: number) { return this.ciel * 0.92 - (n / Math.max(12, max)) * (this.ciel * 0.92 - this.ts(48, 90)); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, k = w.total.length, max = Math.max(...w.total), lw = this.ts(30, 56), pick = this.m.pick as { aide?: number; soi?: boolean; allies?: number[] } | null; this.mats = [];
    for (let i = 0; i < 22; i++) this.add.circle((i * 137) % W, (i * 53) % (this.ciel * 0.9), 1 + (i % 3) * 0.6, 0xb99cf0, 0.7);
    w.total.forEach((n, i) => { const x = W * ((i + 0.5) / k), y = this.y(n, max), g = this.add.graphics(); g.lineStyle(this.ts(4, 7), hex(C.cerise)).lineBetween(x, this.ts(6, 10), x, this.ciel); g.fillStyle(hex(C.citron)).fillCircle(x, this.ts(6, 10), this.ts(4, 7)); const img = this.img(n ? `l${i}` : `l${i}0`, x, y, lw / 70, 0.5, 0.62).setDepth(20); this.mats.push({ x, img, n }); this.img(`m${i}`, x - lw * 0.95, this.ciel - this.ts(8, 14), this.ts(0.3, 0.55), 0.5, 1).setDepth(19); this.plaque(x + lw * 0.62, this.ciel - this.ts(16, 28), String(n), { size: this.ts(12, 20), bg: MAISON_C[i]!, fg: C.encre }).setDepth(21); });
    const all = this.m.seats, per = all.length <= 6 ? (W < 460 && all.length > 5 ? 6 : all.length) : Math.min(all.length, Math.max(6, Math.floor(W / this.ts(62, 110)))), rows = Math.ceil(all.length / per), pas = (H - this.ciel - this.ts(6, 12)) / rows, size = Math.min(rows > 1 ? pas * 0.96 : (H - this.ciel) * 0.86, (W / per) * 1.22); this.gens.clear();
    all.forEach((s, i) => {
      const r = Math.floor(i / per), n = Math.min(per, all.length - r * per), gap = (W - 6) / per, x = W / 2 + ((i % per) - (n - 1) / 2) * gap, y = H - this.ts(15, 26) - (rows - 1 - r) * pas, on = pick?.aide === s.i || !!pick?.allies?.includes(s.i) || (!!pick?.soi && s.me); this.ombrePied(x, y - 3, size * 0.55).setDepth(99 + r * 10); if (on) this.vise(x, y - size * 0.62, size * 0.36, 99 + r * 10);
      const img = this.pion(s, x, y, size).setDepth(100 + r * 10), maison = w.maison?.[s.i] ?? (s.me ? w.mine : null), masque = s.me || w.maison ? null : this.img("masque", x, y - size * 0.72, (size * 0.37) / 100).setDepth(101 + r * 10); if (maison !== null && maison !== undefined) this.img(`m${maison}`, x, y - size * 0.27, (size * 0.24) / 80).setDepth(102 + r * 10);
      this.gens.set(s.i, { x, y, h: size, img, masque }); this.places.set(s.i, { x, y: y - size }); this.plaque(x, y + this.ts(4, 7), s.me ? this.m.words.you : s.short, { size: this.ts(9.5, 14), max: gap - 2, bg: s.me ? C.citron : C.cerise }).setDepth(105 + r * 10);
      if (w.pistes && !s.me && w.pistes[s.i]!.length < k) w.pistes[s.i]!.forEach((q, j, a) => this.img(`m${q}`, x + (j - (a.length - 1) / 2) * size * 0.2, y - size * 1.06, (size * 0.18) / 80).setDepth(103 + r * 10));
      const allies = pick?.allies ?? []; this.hot(x - gap / 2, y - size, gap, size + 10, w.finale ? (s.me ? null : { allies: allies.includes(s.i) ? allies.filter((z) => z !== s.i) : [...allies, s.i].slice(-w.allies) }) : s.me ? { soi: true } : { aide: s.i });
    });
  }
  protected override hot(x: number, y: number, w: number, h: number, c: unknown) { if (c) super.hot(x, y, w, h, c); }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const nw = next.world as royaume.AlliancesView, vite = this.m.seats.length > 8;
    for (const e of ev) {
      if (e.k === "aide" || e.k === "pour-soi") { const a = this.gens.get(e.s!)!, b = this.gens.get(e.k === "aide" ? e.o! : e.s!)!, f = this.add.circle(a.x, a.y - a.h * 0.7, this.ts(7, 12), 0xffe14a).setDepth(300); this.o.sound("glisse"); await this.saut(f, { x: b.x, y: b.y - b.h * 0.7 }, e.k === "aide" ? this.ts(34, 70) : this.ts(20, 40), vite ? 200 : 380); f.destroy(); void this.saut(b.img, { x: b.x, y: b.y }, 8, 180); await this.wait(vite ? 60 : 200); }
      if (e.k === "lanterne") { const m = this.mats[e.t!]!; m.n += e.n!; m.img.setTexture(`l${e.t}`); this.o.sound("flamme"); this.gain(m.x + this.ts(20, 40), m.img.y, `+${e.n}`, MAISON_C[e.t!]!); await this.move(m.img, { y: this.y(m.n, Math.max(...this.w.total, m.n)) }, 380); await this.wait(180); }
      if (e.k === "allie-trouve" || e.k === "allie-rate") { const a = this.gens.get(e.s!)!; if (e.k === "allie-trouve") { this.o.sound("juste"); this.gain(a.x, a.y - a.h, `+${4 * e.n!}`); } else this.gain(a.x, a.y - a.h, "?", C.lilas); await this.wait(vite ? 160 : 420); }
      if (e.k === "masques" && nw.maison) { this.o.sound("couronne"); for (const [i, g] of this.gens) { if (g.masque) void this.move(g.masque, { y: g.y - g.h * 1.5, angle: i % 2 ? 40 : -40, alpha: 0 }, 520); this.pop(g.x, g.y - g.h * 0.27, `m${nw.maison[i]}`, (g.h * 0.26) / 80); } await this.wait(1200); }
    }
    await this.wait(250);
  }
}
