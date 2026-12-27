import type { ExpeditionView } from "@p2/pedagogy/client";
import { M } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

const KIND = ["plaine", "foret", "gorge", "grotte", "marais", "region"] as const satisfies readonly Objet[], BAG = ["vivres", "cordes", "lampes", "remedes"] as const satisfies readonly Objet[];
/** La Grande Expédition : le sac d'abord, puis la carte qui se dessine d'étape en étape. */
export class RouteScene extends SparkScene {
  private get w() { return this.m.world as ExpeditionView; }
  protected needs() { return [...KIND, ...BAG, "sac", "abri", "nuage", "fanion"] as const; }
  protected override poses(): Pose[] { return [{ kind: "sac", tool: "sac" }]; }
  protected override sky() { return this.w.packing ? "#e6d3b4" : "#e9dcb8"; }
  protected draw() { if (this.w.packing) this.packing(); else this.map(); }
  private packing() {
    const { W, H } = this, w = this.w, pick = (this.m.pick as { sac?: number[] } | null)?.sac ?? [0, 0, 0, 0], full = pick.reduce((a, b) => a + b, 0), pads = H * 0.42;
    this.stratum(H * 0.44, M.mousse, 4, { amp: 5, cut: M.malachite }); this.stratum(H - pads - 6, M.terre, 5, { amp: 3, cut: M.argile });
    this.poly([-4, H * 0.45, W * 0.3, H * 0.2, W * 0.5, H * 0.36, W * 0.76, H * 0.12, W + 4, H * 0.42, W + 4, H * 0.47, -4, H * 0.47], M.vert, { line: 3 }); this.stratum(H * 0.46, M.mousse, 4, { amp: 4, cut: M.malachite });
    const size = Math.min(H * 0.42, 210); this.thing("sac", W / 2, H - pads - 2, size, 0.5, 0.94); this.plate(W / 2, H - pads - size - 2 < 14 ? 16 : H - pads - size - 2, `${full}/${w.bagMax}`, { size: this.big ? 22 : 17, bg: full === w.bagMax ? M.mousse : M.craie });
    const tall = Math.min(this.big ? 120 : 82, H * 0.27), half = Math.ceil(this.m.seats.length / 2); this.line(this.m.seats.slice(0, half), H - pads, tall, { from: 6, to: W / 2 - size * 0.42 }); this.line(this.m.seats.slice(half), H - pads, tall, { from: W / 2 + size * 0.42, to: W - 6 });
    const gap = 8, pw = Math.min(180, (W - gap * 5) / 4), x0 = (W - pw * 4 - gap * 3) / 2;
    BAG.forEach((k, i) => this.slab(x0 + i * (pw + gap), H - pads + 12, pw, pads - 24, { icon: k, label: this.m.words[k] ?? k, count: String(pick[i]), choice: { ajoute: i } }));
  }
  private col(c: number) { const n = this.w.steps + 1, a = this.big ? 120 : 50, z = this.W - (this.big ? 90 : 34); return a + ((z - a) * (c + 0.55)) / (n - 0.45); }
  private node(c: number, r: number) { const y0 = this.H * 0.17, y1 = this.H * 0.71, one = c >= this.w.steps; return { x: this.col(c), y: one ? (y0 + y1) / 2 : y0 + ((y1 - y0) * r) / 2 + (((c * 7 + r * 5) % 3) - 1) * 5 }; }
  private get size() { return Math.min((this.col(1) - this.col(0)) * 0.98, this.H * 0.215, 104); }
  private camp() { return { x: this.big ? 62 : 25, y: this.H * 0.44 }; }
  private map() {
    const { W, H } = this, w = this.w, pick = this.m.pick as { vers?: number; cueillir?: boolean } | null, s = this.size, foot = H * 0.17, me = this.m.me === null ? null : w.walkers[this.m.me]!;
    // un parchemin de peau gravé : courbes de niveau et rose des vents
    const q = this.add.graphics(); q.lineStyle(2, 0xd99a6c, 0.55); for (let i = 0; i < 7; i++) { q.beginPath(); for (let k = 0; k <= 24; k++) { const x = (W * k) / 24, y = H * (0.08 + i * 0.12) + Math.sin(k * 0.7 + i * 1.9) * 11 + Math.sin(k * 0.31 + i) * 9; if (k) q.lineTo(x, y); else q.moveTo(x, y); } q.strokePath(); }
    // les chemins possibles, puis celui que l'on a pris
    const path = this.add.graphics(), dash = (a: { x: number; y: number }, z: { x: number; y: number }, c: number, lw: number) => { const l = Math.hypot(z.x - a.x, z.y - a.y), n = Math.max(1, Math.floor(l / 9)); path.lineStyle(lw, c); for (let i = 0; i < n; i += 2) path.lineBetween(a.x + ((z.x - a.x) * i) / n, a.y + ((z.y - a.y) * i) / n, a.x + ((z.x - a.x) * (i + 1)) / n, a.y + ((z.y - a.y) * (i + 1)) / n); };
    for (let r = 0; r < 3; r++) dash(this.camp(), this.node(0, r), 0x8a4f2c, 2.5);
    for (let c = 0; c < w.steps; c++) for (let r = 0; r < 3; r++) for (const z of c + 1 >= w.steps ? [0] : [0, 1, 2].filter((x) => Math.abs(x - r) <= 1)) dash(this.node(c, r), this.node(c + 1, z), 0x8a4f2c, 2);
    if (me) { let a = this.camp(); me.path.forEach((r, c) => { const z = this.node(c, r); path.lineStyle(8, 0x20242d); path.lineBetween(a.x, a.y, z.x, z.y); path.lineStyle(4, 0xb5322b); path.lineBetween(a.x, a.y, z.x, z.y); a = z; }); }
    this.thing("abri", this.camp().x, this.camp().y, this.big ? 84 : 44);
    w.map.forEach((col, c) => col.forEach((n, r) => {
      const p = this.node(c, r), next = !!me && me.at + 1 === c && !!w.mine?.exits.includes(r), on = next && pick?.vers === r, z = c >= w.steps ? s * 1.35 : s;
      if (next) { this.add.circle(p.x, p.y, z * 0.6, on ? 0xf3cf3c : 0xf1f4ea).setStrokeStyle(on ? 5 : 3, 0x20242d); }
      if (n.kind === null) { this.thing("nuage", p.x, p.y, z).setAlpha(0.85); return; }
      this.thing(KIND[n.kind]!, p.x, p.y, z * (next ? 0.86 : 0.94));
      if (n.first !== null) this.thing("fanion", p.x + z * 0.34, p.y - z * 0.3, z * 0.5).setDepth(40);
      if (next) { this.plate(p.x, p.y + z * 0.6, this.m.subjects[n.subject] ?? n.subject, { size: this.big ? 14 : 11, max: this.big ? 130 : 84, bg: on ? M.soufre : M.craie }).setDepth(70); this.hot(p.x, p.y, z * 1.1, z * 1.1, { vers: r }); this.friends(this.mates((x) => x.vers === r), p.x - z * 0.4, p.y - z * 0.5); }
    }));
    // chacun est là où il en est ; ceux d'un même lieu se serrent
    const here = new Map<string, number>(); [...this.m.seats].sort((a, b) => Number(a.me) - Number(b.me)).forEach((x) => { const k = w.walkers[x.i]!, p = k.at < 0 ? this.camp() : this.node(k.at, k.row), key = `${k.at}/${k.row}`, c = here.get(key) ?? 0; here.set(key, c + 1); const h = (this.big ? 62 : 40) * (x.me ? 1.25 : 0.9), img = this.artisan(x, p.x - s * 0.24 + (c % 5) * s * 0.17, p.y + s * 0.42 + Math.floor(c / 5) * 5, h).setDepth(x.me ? 130 : 90 + c); if (k.state === "rentre") img.setAlpha(0.35); this.crew.set(x.i, { x: img.x, y: img.y - h * 0.6, img }); });
    // au pied : le sac ouvert, et la cueillette
    this.stratum(H - foot, M.terre, 7, { amp: 3, cut: M.argile });
    if (w.mine) { const cell = Math.min(84, (W * 0.62) / 4); w.mine.bag.forEach((n, i) => { const x = 14 + cell * (i + 0.5), y = H - foot * 0.42; this.thing(BAG[i]!, x - cell * 0.14, y, Math.min(foot * 0.72, cell * 0.66)).setAlpha(n ? 1 : 0.35); this.text(x + cell * 0.27, y + 3, String(n), this.big ? 24 : 17, i === 0 && n <= 1 ? M.soufre : M.craie, { weight: 850 }); });
      if (w.mine.exits.length) { const bw = Math.min(170, W * 0.32), x = W - bw - 8, y = H - foot + 7, h = foot - 13, on = !!pick?.cueillir; this.poly([x, y, x + bw, y, x + bw, y + h, x, y + h], on ? M.soufre : M.mousse, { line: on ? 4 : 2.5 }); this.thing("vivres", x + h * 0.5, y + h / 2, h * 0.8); this.text(x + h * 0.95, y + h / 2, `+${w.forage}`, this.big ? 24 : 18, M.basalte, { ox: 0, weight: 850 }); this.hot(x + bw / 2, y + h / 2, bw, h, { cueillir: true }); this.friends(this.mates((c) => c.cueillir === true), x + bw - 30, y + 4); } }
  }
  protected async tell(ev: SceneEvent[], next: { world: unknown }) {
    const w = this.w; if (ev.some((e) => e.k === "depart")) { this.o.sound("cloche"); await Promise.all([...this.crew.values()].map((c, i) => this.wait(i * 60).then(() => this.move(c.img, { x: this.W + 60 }, 900, "Quad.easeIn")))); this.veil(M.craie, 1, 500); return; }
    const after = next.world as ExpeditionView;
    await this.cascade(ev.filter((e) => ["avance", "egare", "cueille", "cueille-rate"].includes(e.k)), async (e) => {
      const c = this.crew.get(e.s!); if (!c) return;
      if (e.k === "avance") { const at = Math.floor(e.o! / 3), p = this.node(at, e.o! % 3), tool = ev.find((x) => x.k === "outil" && x.s === e.s); this.o.sound("pas"); await this.move(c.img, { x: p.x, y: p.y + this.size * 0.42 }, 620, "Sine.easeInOut"); if (tool) { await this.toss(BAG[tool.t!]!, c.img, { x: p.x, y: p.y - 10 }, 34, 260); this.o.sound("etincelle"); this.sparks(p.x, p.y, 12); } this.pop(p.x, p.y - this.size * 0.4, `+${e.n}`, tool ? M.soufre : M.craie, 16); }
      if (e.k === "egare") { this.o.sound("rate"); const x = c.img.x; await this.move(c.img, { x: x + 18 }, 170); await this.move(c.img, { x: x - 8 }, 170); await this.move(c.img, { x }, 110); this.pop(x, c.y - 16, "?", M.cinabre, 15); }
      if (e.k === "cueille") { this.o.sound("pas"); await this.toss("vivres", { x: this.W - 60, y: this.H - 30 }, c, 32, 420); this.pop(c.x, c.y - 20, `+${e.n}`, M.mousse, 15); } if (e.k === "cueille-rate") this.miss(e.s);
    }, 110);
    for (const e of ev) {
      if (e.k === "nomme") { const p = this.node(Math.floor(e.o! / 3), e.o! % 3), f = this.thing("fanion", p.x + this.size * 0.34, -30, this.size * 0.55).setDepth(720); void this.move(f, { y: p.y - this.size * 0.3 }, 340, "Bounce.easeOut").then(() => this.sparks(p.x, p.y, 8, M.cinabre)); }
      if (e.k === "rentre") { const c = this.crew.get(e.s!); if (c) await this.move(c.img, { alpha: 0.3 }, 260); }
      if (e.k === "region") { this.veil(M.soufre, 0.65, 700); this.shake(7); this.o.sound("etincelle"); const p = this.node(w.steps, 0); this.sparks(p.x, p.y, 26); await this.wait(420); }
    }
    void after; await this.wait(620);
  }
}
