import { royaume } from "@p2/pedagogy/client";
import { C } from "./bois";
import { LANTERNE, PIECE } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

const N = royaume.COTE;
/** Le Jeu inconnu : ton plateau, quatre lanternes qui savent, et les petits plateaux des autres. */
export class InconnuScene extends RegleScene {
  private g = { x: 0, y: 0, s: 40 }; private lampes: Img[] = []; private minis = new Map<number, { x: number; y: number; s: number }>();
  private get w() { return this.m.world as royaume.InconnuView; }
  protected lieu(): Lieu { return { ciel: C.violet, bande: "#5a2aa3", sol: ["#3a1475", "#2c0f5c"], y: 0.78 }; }
  protected art(): Art { return { p0: PIECE[0]!, p1: PIECE[1]!, p2: PIECE[2]!, on: LANTERNE.on, off: LANTERNE.off }; }
  private at(c: number) { return { x: this.g.x + ((c % N) + 0.5) * this.g.s, y: this.g.y + (Math.floor(c / N) + 0.5) * this.g.s }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, autres = this.m.seats.filter((s) => s.i !== this.m.me), cote = autres.length ? (W > H * 1.15 ? 0.32 : 0.3) : 0, L = W * (1 - cote), lamp = Math.min(H * 0.24, L * 0.24), s = Math.min((H - lamp - this.ts(30, 44)) / N, (L - 22) / N), pick = this.m.pick as { at?: number; p?: number } | null;
    this.g = { x: (L - s * N) / 2, y: lamp + this.ts(12, 18), s }; const lit = w.lanternes ?? 0, foggy = w.lanternes === null; this.lampes = [];
    for (let i = 0; i < 4; i++) { const x = L / 2 + (i - 1.5) * lamp * 0.78, on = !foggy && i < lit; if (on) this.add.circle(x, lamp * 0.55, lamp * 0.42, 0xffe14a, 0.35); const l = this.img(on ? "on" : "off", x, 2, lamp / 96, 0.5, 0); this.lampes.push(l); if (foggy) this.text(x, lamp * 0.52, "?", lamp * 0.26, C.ivoire); }
    this.tuile(this.g.x - 8, this.g.y - 8, s * N + 16, s * N + 16, C.rose, { ep: this.ts(9, 14) });
    for (let c = 0; c < N * N; c++) {
      const q = this.at(c), dark = ((c % N) + Math.floor(c / N)) % 2 === 1, piece = w.cases[c]; this.rect(q.x - s / 2, q.y - s / 2, s, s, dark ? C.sable : C.ivoire);
      if (piece !== null && piece !== undefined && pick?.at !== c) this.img(`p${piece}`, q.x, q.y, (s * 0.76) / 80);
      if (pick?.at === c) { this.rect(q.x - s / 2, q.y - s / 2, s, s, C.citron); const i = pick.p === undefined ? null : this.img(`p${pick.p}`, q.x, q.y, (s * 0.8) / 80); if (i) this.pulse(i, 1.08); }
      this.hot(q.x - s / 2, q.y - s / 2, s, s, { at: c });
    }
    this.minis.clear(); const cols = autres.length > 8 ? 3 : autres.length > 3 ? 2 : 1, rows = Math.ceil(autres.length / cols), cw = (W * cote - 6) / cols, ch = (H - 8) / Math.max(rows, cols === 1 ? 2 : 1);
    autres.forEach((o, k) => {
      const v = w.autres[o.i]!, x = L + ((k % cols) + 0.5) * cw, y = 4 + Math.floor(k / cols) * ch, pw = Math.min(ch * 0.42, cw * 0.46), ms = Math.min((cw - pw * 0.7 - 8) / N, (ch - this.ts(26, 36)) / N, this.ts(17, 40)), bx = x - (ms * N - pw * 0.5) / 2, by = y + this.ts(8, 12), tall = ms * N;
      this.pion(o, bx - pw * 0.3, by + tall + 4, pw * 1.35); this.tuile(bx - 3, by - 3, tall + 6, tall + 6, C.lagune, { ep: 4, coin: 3 });
      for (let c = 0; c < N * N; c++) { const p = v.cases[c]; this.rect(bx + (c % N) * ms, by + Math.floor(c / N) * ms, ms, ms, ((c % N) + Math.floor(c / N)) % 2 ? C.menthe : C.ivoire); if (p !== null && p !== undefined) this.img(`p${p}`, bx + ((c % N) + 0.5) * ms, by + (Math.floor(c / N) + 0.5) * ms, (ms * 0.86) / 80); }
      for (let i = 0; i < 4; i++) this.add.circle(bx + (i + 0.5) * ms, by + tall + this.ts(9, 14), this.ts(3.2, 6), v.lanternes !== null && i < v.lanternes ? 0xffe14a : 0x1f0d3d); if (v.fini !== null) this.img("couronne", bx - pw * 0.3, by + tall - pw * 1.36, (pw * 0.62) / 80);
      this.minis.set(o.i, { x: bx, y: by, s: ms }); this.places.set(o.i, { x: bx + tall / 2, y: by + tall / 2 });
    });
    if (this.m.me !== null) this.places.set(this.m.me, { x: this.g.x + (s * N) / 2, y: this.g.y });
  }
  protected async tell(ev: RegleEvent[], _n: RegleModel) {
    void _n; const poses = ev.filter((e) => e.k === "pose"), moi = poses.find((e) => e.s === this.m.me), code = (x?: string) => royaume.PIECES.indexOf(x as "cloche");
    if (moi) {
      const q = this.at(moi.t!), i = this.img(`p${code(moi.x)}`, q.x, q.y - 60, (this.g.s * 0.76) / 80).setDepth(300); await this.move(i, { y: q.y }, 260, "Quad.easeIn"); this.o.sound("pose"); await this.wait(220);
      if (moi.n! < 0) { for (const l of this.lampes) l.setAlpha(0.35); await this.wait(420); } else { const avant = this.w.lanternes ?? 0; for (let k = 0; k < 4; k++) { const on = k < moi.n!; if (on !== k < avant || this.w.lanternes === null) { const l = this.lampes[k]!; l.setTexture(on ? "on" : "off"); if (on) { this.o.sound("flamme"); const z = l.scale; l.setScale(z * 1.18); void this.move(l, { scale: z }, 260); } await this.wait(150); } } }
    }
    const eux = poses.filter((e) => e.s !== this.m.me); if (eux.length) { this.o.sound("pose"); for (const e of eux) { const b = this.minis.get(e.s!); if (b) this.pop(b.x + ((e.t! % N) + 0.5) * b.s, b.y + (Math.floor(e.t! / N) + 0.5) * b.s, `p${code(e.x)}`, (b.s * 1.1) / 80, 300); } await this.wait(560); }
    for (const e of ev) if (e.k === "but-trouve") { const q = this.places.get(e.s!); if (q) { this.o.sound("couronne"); this.pop(q.x, q.y, "couronne", e.s === this.m.me ? 1 : 0.5); await this.wait(800); } }
    await this.wait(200);
  }
}
