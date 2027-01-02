import type { royaume } from "@p2/pedagogy/client";
import { C, svg, planche, case8, p, at } from "./bois";
import { carte, porte, trait8 } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

const cle = (x: royaume.Carte) => `c${x.c}${x.f}${x.n}`, DOS = svg(90, 122, planche(case8(2, 2, 86, 110, 9), C.ivoire, 8) + p(case8(8, 8, 74, 98, 6), C.lilas) + at(17, 28, p("M28 4 52 28 28 52 4 28Z", C.violet) + p("M28 16 40 28 28 40 16 28Z", C.citron)));
/** La Règle cachée : la porte du château, et les cartes qu'elle a laissées passer ou renvoyées. */
export class CacheeScene extends RegleScene {
  private gate!: Img; private gens = new Map<number, { x: number; y: number }>();
  private get w() { return this.m.world as royaume.CacheeView; }
  protected override enCamps() { return true; }
  protected lieu(): Lieu { return { ciel: "#ffc2da", bande: "#ffb3d1", sol: [C.menthe, C.lagune], y: 0.66 }; }
  protected art(): Art { const a: Art = { ferme: porte(false), ouverte: porte(true), dos: DOS }; for (const x of [...this.w.main, ...this.w.vus]) a[cle(x)] = carte(x); for (let v = 0; v < 4; v++) { a[`tc${v}`] = trait8("c", v); a[`tn${v}`] = trait8("n", v); if (v < 3) a[`tf${v}`] = trait8("f", v); } return a; }
  private get pied() { return Math.min(this.ts(82, 140), this.H * 0.28); }
  private pile(ok: boolean, k: number) { const s = this.ts(0.42, 0.72), x = this.W / 2 + (ok ? 1 : -1) * Math.min(this.W * 0.33, this.ts(140, 300)); return { x: x + ((k % 3) - 1) * 90 * s * 0.72, y: this.H * 0.16 + Math.floor(k / 3) * 122 * s * 0.5 + 61 * s, s }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, base = H - this.pied * 0.82, gh = Math.min(base - 6, H * 0.74), pick = this.m.pick as { carte?: number; dire?: royaume.Loi } | null; this.gate = this.img("ferme", W / 2, base, gh / 224, 0.5, 1).setDepth(5);
    for (const ok of [false, true]) { const x = W / 2 + (ok ? 1 : -1) * Math.min(W * 0.33, this.ts(140, 300)); this.img(ok ? "oui" : "non", x, this.ts(17, 30), this.ts(0.36, 0.62)); w.vus.filter((v) => v.ok === ok).slice(-6).forEach((v, k) => { const q = this.pile(ok, k); this.img(cle(v), q.x, q.y, q.s).setAngle((k % 3) * 3 - 3).setDepth(10 + k); }); }
    if (pick?.dire) this.loi(pick.dire, W / 2, base - gh * 0.3, this.ts(0.62, 1.1)); else if (pick?.carte !== undefined && w.main[pick.carte]) { const i = this.img(cle(w.main[pick.carte]!), W / 2, base - gh * 0.26, this.ts(0.62, 1.05)).setDepth(40).setAngle(-3); this.pulse(i, 1.04); }
    if (w.loi) { this.loi(w.loi, W / 2, base - gh * 0.3, this.ts(0.7, 1.2)); }
    this.gens = this.rang(H - 4, this.pied, { vise: (s) => this.m.picks.some((x) => x.seat === s.i) });
  }
  private loi(l: royaume.Loi, x: number, y: number, s: number) { const list = [l.c === null ? null : `tc${l.c}`, l.f === null ? null : `tf${l.f}`, l.n === null ? null : `tn${l.n}`].filter((k): k is string => !!k); return list.map((k, i) => this.img(k, x + (i - (list.length - 1) / 2) * 66 * s, y, s).setDepth(60)); }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const H = this.H, base = H - this.pied * 0.82, cy = base - this.H * 0.18, n = { ouvre: 0, renvoie: 0 }; this.w.vus.forEach((v) => (v.ok ? n.ouvre++ : n.renvoie++));
    for (const e of ev) {
      const a = this.gens.get(e.s ?? -1) ?? { x: this.W / 2, y: H };
      if (e.k === "porte" || e.k === "presente") {
        const x = e.t === undefined ? null : { c: Math.floor(e.t / 100), f: Math.floor(e.t / 10) % 10, n: e.t % 10 }, key = x ? cle(x) : "dos"; if (x && !this.textures.exists(key)) continue;
        const s = this.ts(0.6, 1), c = this.img(key, a.x, a.y, s * 0.5).setDepth(500); this.o.sound("carte"); void this.move(c, { scale: s / this.res }, 260); await this.saut(c, { x: this.W / 2, y: cy }, 30, 300); await this.wait(e.k === "porte" ? 260 : 80);
        if (e.k === "presente") { await this.move(c, { alpha: 0, scale: c.scale * 0.6 }, 180); c.destroy(); continue; }
        this.o.sound("porte"); if (e.n) this.gate.setTexture("ouverte"); const v = this.pop(this.W / 2 + 40 * s, cy - 50 * s, e.n ? "oui" : "non", this.ts(0.5, 0.8)); this.o.sound(e.n ? "juste" : "sceau"); await this.wait(420);
        const q = this.pile(!!e.n, (e.n ? n.ouvre++ : n.renvoie++) % 6); v.destroy(); void this.move(c, { scale: q.s / this.res }, 260); await this.saut(c, q, 24, 300); this.gate.setTexture("ferme");
      }
      if (e.k === "loi-fausse") { const l = this.loi(JSON.parse(e.x!) as royaume.Loi, this.W / 2, cy, this.ts(0.7, 1.1)); this.o.sound("carte"); await this.wait(560); this.o.sound("sceau"); const x = this.pop(this.W / 2, cy, "non", this.ts(0.8, 1.2)); await this.wait(620); for (const i of [...l, x]) i.destroy(); }
      if (e.k === "loi-dite") { this.o.sound("couronne"); const q = this.places.get(e.s!); if (q) this.pop(q.x, q.y, "couronne", this.ts(0.6, 1)); await this.wait(500); }
      if (e.k === "loi-revelee") { const l = (next.world as royaume.CacheeView).loi; this.gate.setTexture("ouverte"); this.o.sound("porte"); if (l) this.loi(l, this.W / 2, cy, this.ts(0.85, 1.4)); await this.wait(1100); }
    }
    await this.wait(150);
  }
}
