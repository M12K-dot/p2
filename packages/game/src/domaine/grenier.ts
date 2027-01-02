import type { domaine } from "@p2/pedagogy/client";
import type { Signe } from "./decor";
import { C, MATS } from "./iso";
import { DuskScene, type Img } from "./stage";
import type { SceneEvent } from "./types";

export const CODES = ["lune", "feuille", "cle", "plume"] as const satisfies readonly Signe[];
export const TEINTES = ["#ef5b4c", "#ffc857", "#3fb39a", "#5b8fe6"] as const;
type Pick = { souffler?: number; quoi?: number; ouvrir?: number[]; guet?: true };
/** Le Plan secret : un grenier, une trappe par personne, et des codes que seuls les autres connaissent. */
export class GrenierScene extends DuskScene {
  private get w() { return this.m.world as domaine.SecretView; }
  private lids = new Map<number, Img>();
  private g() { const n = this.w.hatches.length, cols = this.big ? (n > 5 ? Math.ceil(n / 2) : n) : n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols), top = this.px(38, 58), foot = this.px(10, 20), cw = (this.W - this.px(8, 60)) / cols, ch = (this.H - top - foot) / rows; return { n, cols, rows, top, cw, ch, x0: this.px(4, 30) }; }
  /** Le centre d'une trappe ; la mienne est la première. */
  private spot(i: number) { const { cols, top, cw, ch, x0, n } = this.g(), me = this.w.mine ?? 0, k = i === me ? 0 : i < me ? i + 1 : i, row = Math.floor(k / cols), last = row === Math.floor((n - 1) / cols) ? n - row * cols : cols, shift = ((cols - last) * cw) / 2; return { x: x0 + shift + cw * ((k % cols) + 0.5), y: top + ch * (row + 0.5) }; }
  protected draw() {
    const w = this.w, { cw, ch, top } = this.g(), pick = this.m.pick as Pick | null; this.lids = new Map();
    this.fond((ink) => {
      ink.poly([0, 0, this.W, 0, this.W, this.H, 0, this.H], "#5c4063"); const lw = this.px(46, 70); for (let i = -3; i * lw < this.W * 2; i++) { const x = i * lw; ink.poly([x, top * 0.9, x + lw - 3, top * 0.9, x + lw - 3 - this.H * 0.5, this.H, x - this.H * 0.5, this.H], i % 2 ? "#6d4a69" : "#65466a"); }
      // la charpente et la lucarne
      ink.poly([0, 0, this.W, 0, this.W, top * 0.9, 0, top * 0.9], "#33244a"); for (let i = 0; i < 9; i++) { const x = (this.W * i) / 8; ink.poly([x - 5, 0, x + 5, 0, x + 5, top * 0.9, x - 5, top * 0.9], "#46315d"); } ink.poly([0, top * 0.8, this.W, top * 0.8, this.W, top * 0.94, 0, top * 0.94], "#7d5674"); const m = this.W / 2; ink.poly([m - 30, 4, m + 30, 4, m + 30, top * 0.74, m - 30, top * 0.74], C.papier); ink.poly([m - 26, 7, m + 26, 7, m + 26, top * 0.7, m - 26, top * 0.7], "#7da0e0"); ink.poly([m - 2, 5, m + 2, 5, m + 2, top * 0.72, m - 2, top * 0.72], C.papier); ink.poly([m - 40, top * 0.94, m + 40, top * 0.94, m + 70, this.H, m - 110, this.H], C.lueur, 0.13);
    });
    const u = Math.min(cw / 2.5, ch / this.px(2.9, 2.7)), slot = Math.min(cw / (w.elements + 0.35), u * 1.02, this.px(38, 58)), h = Math.min(u * 1.35, this.px(62, 104), (ch * 0.67 + u * 0.22 - slot * 1.1 - 6) / 1.12);
    w.hatches.forEach((x, i) => {
      const p = this.spot(i), mine = i === w.mine, mate = this.m.seats[i], on = pick?.souffler === i || (mine && !!pick?.ouvrir), y = p.y + ch * 0.17;
      if (mine) this.sprite(p.x, p.y, [-cw / 2, -ch / 2, cw / 2, ch / 2], (ink) => { ink.poly([-cw / 2 + 3, -ch / 2 + 2, cw / 2 - 3, -ch / 2 + 2, cw / 2 - 3, ch / 2 - 2, -cw / 2 + 3, ch / 2 - 2], C.encre, 0.34); }).setDepth(1);
      const lid = this.sprite(p.x + u * 0.28, y, [-u * 1.3, -u * 1.2, u * 1.3, u * 0.9], (ink) => { const g = this.iso(ink, u, 0, -u * 0.5); g.slab(0, 0, -0.05, 1, 1, 0.12, MATS.bois); if (x.open) { g.top(0.1, 0.1, 0.08, 0.8, 0.8, C.encre); g.face([[0.1, 0.1, 0.08], [0.9, 0.1, 0.08], [0.9, -0.06, 0.8], [0.1, -0.06, 0.8]], MATS.or[1]); g.top(0.3, 0.3, 0.08, 0.4, 0.4, C.lueur, 0.5); } else { g.top(0.1, 0.1, 0.08, 0.8, 0.8, MATS.terre[1]); for (const k of [0.3, 0.55]) g.top(k, 0.1, 0.081, 0.04, 0.8, MATS.terre[2]); g.box(0.68, 0.38, 0.08, 0.12, 0.24, 0.08, MATS.or); } }).setDepth(20); this.lids.set(i, lid);
      if (on) this.rond(p.x + u * 0.28, y, u * 1.15, true)?.setDepth(15);
      if (mate) this.poser(mate, p.x - u * 0.72, y + u * 0.22, h * (mine ? 1.08 : 1), {}, 40);
      // les éléments du code : ce qu'on en sait, et ce qu'on peut souffler
      for (let e = 0; e < w.elements; e++) {
        const sx = p.x + (e - (w.elements - 1) / 2) * slot, sy = p.y - ch * 0.5 + slot * 0.62 + this.px(3, 6), v = x.code[e] ?? null, tell = x.mine.includes(e), q = this.add.graphics().setDepth(200), r = slot * 0.45, chosen = pick?.souffler === i && pick.quoi === e; q.fillStyle(0x1d1536, 0.35); q.fillRect(sx - r, sy - r + 3, r * 2, r * 2); q.fillStyle(chosen ? 0xffc857 : x.open ? 0x3fb39a : v !== null ? 0xfff6ea : 0x33244a); q.fillRect(sx - r, sy - r, r * 2, r * 2); if (tell || chosen) { q.lineStyle(3, 0xef5b4c); q.strokeRect(sx - r, sy - r, r * 2, r * 2); }
        const shown = v ?? (mine && pick?.ouvrir ? pick.ouvrir[e]! : null); if (shown !== null) this.element(e, shown, sx, sy, r * 1.5); else this.text(sx, sy, x.told[e] ? "✓" : "?", r * 1.05, x.told[e] ? C.menthe : "#a98bd6", { weight: 850 }).setDepth(201);
        if (tell) this.hot(sx, sy, slot, slot, { souffler: i, quoi: e }, slot > 40);
      }
      this.etiq(p.x + u * 0.3, y + u * 0.62, this.sujet(x.subject), { size: this.px(10, 14), max: cw * 0.62, bg: on ? C.or : C.papier }).setDepth(210); if (x.mine.length) this.hot(p.x + u * 0.2, y, u * 2, u * 1.4, { souffler: i, quoi: x.mine[0]! });
      this.amis((c) => c.souffler === i, p.x + u * 0.9, y + u * 0.3, u * 0.6);
    });
    // le bruit, à gauche ; le guet, à droite
    this.signe("souffle", this.px(18, 44), top * 0.42, this.px(26, 38), C.papier, C.corail).setDepth(250); this.points(this.px(36, 70) + w.noiseMax * this.px(6, 9), top * 0.42, w.noiseMax, w.noise, this.px(5, 7.500), C.corail, C.ombre).setDepth(250);
    const gx = this.W - this.px(24, 60), gy = top * 0.44; this.signe("lampe", gx, gy, this.px(30, 44)).setDepth(250); this.rond(gx, gy + this.px(12, 18), this.px(20, 30), !!pick?.guet)?.setDepth(249); this.etiq(gx - this.px(22, 34), gy, this.sujet(w.post.subject), { ox: 1, size: this.px(10, 14), plain: true, bg: pick?.guet ? C.or : C.papier }).setDepth(250); this.hot(gx - this.px(24, 40), gy, this.px(96, 160), top, { guet: true });
    this.text(this.W / 2, top * 0.4, `${w.opened}/${w.need}`, this.px(15, 21), C.encre, { weight: 850 }).setDepth(250);
  }
  /** Un élément du code : un signe, une couleur, un nombre de tours. */
  private element(e: number, v: number, x: number, y: number, s: number) { if (e === 0) this.signe(CODES[v]!, x, y, s, C.encre, C.corail).setDepth(202); else if (e === 1) { const q = this.add.graphics().setDepth(202); q.fillStyle(parseInt(TEINTES[v]!.slice(1), 16)); q.fillCircle(x, y, s * 0.42); this.points(x, y, v + 1, v + 1, s * 0.065, C.papier).setDepth(203); } else { this.signe("tour", x, y, s, C.prune).setDepth(202); this.text(x, y, String(v + 1), s * 0.44, C.corail, { weight: 900 }).setDepth(203); } }
  protected async tell(ev: SceneEvent[], next: { world: unknown }) {
    const { ch } = this.g(), after = next.world as domaine.SecretView;
    await this.cascade(ev.filter((e) => e.k === "souffle" || e.k === "guet"), async (e) => { const a = this.de(e.s); this.hop(e.s); this.o.sound(e.k === "guet" ? "lampe" : "chuchote"); const z = e.k === "guet" ? { x: this.W - 30, y: 24 } : { x: this.de(e.o).x, y: this.de(e.o).y - this.de(e.o).h * 0.7 }; await this.lance(e.k === "guet" ? "oeil" : "souffle", { x: a.x, y: a.y - a.h * 0.8 }, z, this.px(28, 42), 480); this.eclats(z.x, z.y, 7, C.menthe); if (e.o === this.m.me && e.t !== undefined) { const v = after.hatches[e.o!]!.code[e.t]; if (v !== null && v !== undefined) { const p = this.spot(e.o!); this.element(e.t, v, p.x, p.y - ch * 0.12, this.px(48, 76)); await this.wait(420); } } }, 170);
    for (const e of ev.filter((x) => x.k === "ouvre" || x.k === "bruit")) { const lid = this.lids.get(e.s!)!; this.hop(e.s); if (e.k === "ouvre") { this.o.sound("porte"); await this.move(lid, { scaleY: lid.scaleY * 0.2 }, 160); this.eclats(lid.x, lid.y, 20); await this.move(lid, { scaleY: lid.scaleY * 5 }, 180); } else { this.o.sound("alarme"); this.secoue(6); this.pop(lid.x, lid.y - 20, "…", C.corail); await this.move(lid, { x: lid.x + 5 }, 60); await this.wait(260); } }
    if (ev.some((e) => e.k === "calme" || e.k === "sursis")) { this.o.sound("vent"); this.voile(C.ciel, 0.25, 420); this.pop(this.px(60, 110), this.px(40, 60), ev.some((e) => e.k === "sursis") ? "+1" : "-1", C.menthe); await this.wait(260); }
    await this.wait(460);
  }
}
