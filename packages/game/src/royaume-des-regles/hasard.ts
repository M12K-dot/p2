import { royaume } from "@p2/pedagogy/client";
import { C, hex } from "./bois";
import { GRAINE } from "./objets";
import { RegleScene, type Art, type Boite, type Img, type Lieu, type Pt } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

const N = royaume.CASES;
/** Où se range la `k`-ième graine d'une case : en tournesol, toujours pareil. */
const spirale = (k: number): Pt => { const a = k * 2.399963, r = Math.sqrt(k + 0.4); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; };
/** Le Jeu sans hasard : la table de semailles. Ton côté est toujours en bas. */
export class HasardScene extends RegleScene {
  private b = { x: 0, y: 0, w: 0, h: 0, r: 20, sw: 40 }; private tas: Boite[] = []; private nb: Phaser.GameObjects.Text[] = []; private plat: number[] = []; private pris: [number, number] = [0, 0]; private bourses: Phaser.GameObjects.Text[] = [];
  private get w() { return this.m.world as royaume.HasardView; }
  protected override enCamps() { return true; }
  protected lieu(): Lieu { return { ciel: "#ffb877", bande: "#ffad63", sol: [C.lagune, C.menthe], y: 0.5 }; }
  protected art(): Art { return { graine: GRAINE }; }
  /** Centre d'une case, vue de mon côté : on sème vers la droite, puis on revient par le haut. */
  private at(t: number): Pt { const b = this.b, rel = (t - this.w.mine * N + 2 * N) % (2 * N), i = rel < N ? rel : 2 * N - 1 - rel, cw = (b.w - 2 * b.sw) / N; return { x: b.x + b.sw + (i + 0.5) * cw, y: b.y + b.h * (rel < N ? 0.72 : 0.27) }; }
  private bourse(c: number): Pt { const b = this.b, moi = c === this.w.mine; return { x: moi ? b.x + b.w - b.sw * 0.5 : b.x + b.sw * 0.5, y: b.y + b.h / 2 }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, pick = this.m.pick as { trou?: number } | null, bw = Math.min(W - 8, H * 2.1, 1000), bh = Math.min(bw * 0.46, H * 0.58), pion = Math.min(this.ts(84, 170), (H - bh) * 0.62), y = Math.max(pion * 0.66, (H - bh) / 2 - this.ts(2, 8)); this.b = { x: (W - bw) / 2, y, w: bw, h: bh, r: Math.min(((bw * 0.76) / N) * 0.46, bh * 0.2), sw: bw * 0.12 };
    // l'autre en face, derrière la table ; toi devant
    const lui = w.lui === null ? null : this.m.seats[w.lui]!, moi = this.m.seats[w.moi]!; if (lui) { this.pion(lui, W / 2, y + pion * 0.34, pion).setDepth(1); this.places.set(lui.i, { x: W / 2 + pion * 0.7, y: y - pion * 0.3 }); this.plaque(W / 2 + pion * 0.42, y - this.ts(12, 20), `${lui.short} ${w.pris[1 - w.mine]}`, { ox: 0, size: this.ts(12, 18), bg: lui.team ? C.brique : C.lagon, max: W * 0.4 }).setDepth(2); }
    this.tuile(this.b.x, y, bw, bh, C.brique, { ep: this.ts(13, 24), coin: this.ts(14, 26) }).setDepth(5); this.rect(this.b.x + this.b.sw, y + bh / 2 - 1.5, bw - 2 * this.b.sw, 3, "#7d2a06").setDepth(6); this.tas = []; this.nb = []; this.plat = [...w.plat]; this.pris = [...w.pris]; this.bourses = [];
    for (const c of [0, 1]) { const q = this.bourse(c), g = this.add.graphics().setDepth(6); g.fillStyle(hex("#7d2a06")).fillRoundedRect(q.x - this.b.sw * 0.34, y + bh * 0.14, this.b.sw * 0.68, bh * 0.72, this.b.sw * 0.3); const n = Math.min(24, w.pris[c]!); for (let k = 0; k < n; k++) { const z = spirale(k); this.img("graine", q.x + z.x * this.b.sw * 0.055, q.y + z.y * bh * 0.055, (this.b.sw * 0.24) / 26).setDepth(7); } this.bourses[c] = this.text(q.x, y + bh * 0.9 + (c === w.mine ? 0 : -bh * 0.8), String(w.pris[c]), this.ts(13, 22), C.citron).setDepth(8); }
    for (let t = 0; t < 2 * N; t++) {
      const q = this.at(t), rel = (t - w.mine * N + 2 * N) % (2 * N), on = pick?.trou === rel && rel < N, ok = this.m.can && rel < N && w.jouables.includes(rel); this.add.ellipse(q.x, q.y + 3, this.b.r * 2.1, this.b.r * 2.1, hex("#d9602a")).setDepth(5); this.add.circle(q.x, q.y, this.b.r, hex(on ? C.ambre : "#7d2a06")).setDepth(6); if (on) this.vise(q.x, q.y, this.b.r * 1.02, 7); else if (ok) this.add.circle(q.x, q.y, this.b.r).setStrokeStyle(this.ts(2.5, 4), 0xffe14a).setDepth(6);
      if (w.dernier?.de === t) this.add.circle(q.x, q.y, this.b.r * 0.94).setStrokeStyle(2, 0xffb877, 0.9).setDepth(6);
      const box = this.add.container(q.x, q.y).setDepth(20); this.tas.push(box); this.remplir(t, w.plat[t]!); this.nb.push(this.text(q.x, q.y + (rel < N ? 1 : -1) * (this.b.r + this.ts(8, 13)), String(w.plat[t]), this.ts(12, 19), C.ivoire).setDepth(21)); if (ok) this.hot(q.x - this.b.r * 1.1, q.y - this.b.r * 1.2, this.b.r * 2.2, this.b.r * 2.8, { trou: rel });
    }
    if (pick?.trou !== undefined && this.m.can) for (const [k, t] of royaume.chemin(w.plat, w.mine * N + pick.trou).entries()) { const q = this.at(t); if (k < 11) this.add.circle(q.x + this.b.r * 0.78, q.y - this.b.r * 0.72, this.ts(5, 8), 0xffe14a).setStrokeStyle(1.5, 0x1f0d3d).setDepth(30); }
    this.pion(moi, W / 2, H + pion * 0.3, pion).setDepth(40); this.places.set(moi.i, { x: W / 2, y: H - pion * 0.72 }); this.plaque(W / 2 + pion * 0.42, H - this.ts(13, 20), `${moi.me ? this.m.words.you : moi.short} ${w.pris[w.mine]}`, { ox: 0, size: this.ts(12, 18), bg: C.citron, max: W * 0.4 }).setDepth(41);
  }
  private remplir(t: number, n: number) { const b = this.tas[t]!, s = this.b.r; b.removeAll(true); const k0 = Math.min(n, 18), e = s * (n > 9 ? 0.2 : 0.27); for (let k = 0; k < k0; k++) { const z = spirale(k); b.add(this.img("graine", n === 1 ? 0 : z.x * e, n === 1 ? 0 : z.y * e, (s * (n > 9 ? 0.42 : 0.54)) / 26)); } }
  private poser(t: number, n: number) { this.plat[t] = n; this.remplir(t, n); this.nb[t]!.setText(String(n)); }
  protected async tell(ev: RegleEvent[], _n: RegleModel) {
    void _n;
    for (const e of ev) {
      if (e.k === "seme") {
        const de = e.t!, path = royaume.chemin(this.plat, de), q = this.at(de), main: Img[] = path.map((_, k) => { const z = spirale(k); return this.img("graine", q.x + z.x * 4, q.y + z.y * 4, (this.b.r * 0.55) / 26).setDepth(200); }); this.poser(de, 0); this.o.sound("carte"); await this.move(main, { y: `-=${this.b.r * 1.1}` }, 200); const ms = path.length > 8 ? 90 : 150;
        for (const [k, t] of path.entries()) { const g = main[k]!, z = this.at(t); const rest = main.slice(k + 1); void this.move(rest, { x: z.x, y: z.y - this.b.r * 1.1 }, ms); await this.saut(g, z, 8, ms); g.destroy(); this.poser(t, this.plat[t]! + 1); this.o.sound("graine"); } await this.wait(280);
      }
      if (e.k === "prend") { const c = this.m.seats[e.s!]!.i === this.w.moi ? this.w.mine : 1 - this.w.mine, b = this.bourse(c); for (const t of (e.x ?? "").split(",").filter(Boolean).map(Number)) { const q = this.at(t), n = this.plat[t]!; this.vise(q.x, q.y, this.b.r, 60); await this.wait(160); this.poser(t, 0); const g = Array.from({ length: n }, (_, k) => this.img("graine", q.x + k * 6 - 6, q.y, (this.b.r * 0.6) / 26).setDepth(210)); this.o.sound("piece"); await Promise.all(g.map((x, k) => this.wait(k * 50).then(() => this.saut(x, b, 40, 320)))); for (const x of g) x.destroy(); this.pris[c as 0 | 1] += n; this.bourses[c]!.setText(String(this.pris[c as 0 | 1])); } this.gain(b.x, b.y, `+${e.n}`); await this.wait(500); }
      if (e.k === "plateau-fini") { this.o.sound("couronne"); await this.wait(400); }
    }
    await this.wait(200);
  }
}
