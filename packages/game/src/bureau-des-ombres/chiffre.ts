import { ombres } from "@p2/pedagogy/client";
import { KEYART } from "./decor2";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

/** Le Code secret : une bande chiffrée au mur, l'ombre des lettres derrière chaque nombre, le trousseau dessous. */
export class ChiffreScene extends OmbreScene {
  private keys: { x: number; y: number }[] = []; private spots: { x: number; y: number; s: number; n: number }[] = [];
  private get w() { return this.m.world as ombres.CodeView; }
  protected art(): Art { return { cle: KEYART }; }
  private get foot() { return Math.min(this.big ? 170 : 116, this.H * 0.34); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, h = H - this.foot, signs = w.signs[this.m.words.lang], pick = this.m.pick as { key?: number } | null;
    this.room({ alpha: 0.16 }); this.poly([W * 0.08, 0, W * 0.92, 0, W, h, 0, h], I.lampe, 0.1);
    // les mots passent à la ligne ensemble
    const words: { n: number; c: string | null }[][] = [[]]; for (const s of signs) if (s) words.at(-1)!.push(s); else words.push([]); const glued = w.glued || words.length === 1, pad = 14; let s = this.big ? 84 : 36, rows: { n: number; c: string | null }[][][] = [];
    for (; s > 13; s -= 1) { const per = Math.floor((W - pad * 2) / s); rows = [[]]; let used = 0; for (const word of glued ? words.flatMap((x) => x.map((c) => [c])) : words) { const len = word.length + (glued ? 0 : 1); if (used + word.length > per) { rows.push([]); used = 0; } rows.at(-1)!.push(word); used += len; } if (rows.length * s * 1.62 <= h - 18 && words.every((x) => glued || x.length <= per)) break; }
    this.spots = []; const top = (h - rows.length * s * 1.62) / 2;
    rows.forEach((row, r) => {
      const len = row.reduce((a, x) => a + x.length + (glued ? 0 : 1), glued ? 0 : -1), y = top + r * s * 1.62; let x = (W - len * s) / 2; this.rect(x - s * 0.3, y - 1, len * s + s * 0.6, s * 1.46, I.pale);
      for (const word of row) { for (const c of word) { const cx = x + s / 2; this.rect(x + 1.5, y + s * 0.1, s - 3, s * 0.92, c.c ? I.lampe : I.noir); if (c.c) this.text(cx, y + s * 0.56, c.c.toUpperCase(), s * 0.62, I.noir, { type: true }); this.text(cx, y + s * 1.2, String(c.n), Math.max(9, s * 0.33), c.c ? I.brume : I.sang, { weight: 800 }); this.spots.push({ x: cx, y: y + s * 0.55, s, n: c.n }); x += s; } if (!glued) x += s; }
    });
    // le trousseau
    this.rect(0, h, W, this.foot, I.brouillard); this.rect(0, h, W, 4, I.noir); const n = w.keys.length, gap = (W - 12) / n; this.keys = [];
    w.keys.forEach((k, i) => {
      const x = 6 + (i + 0.5) * gap, y = h + this.foot * 0.36, on = pick?.key === i; this.keys.push({ x, y }); if (on) this.spot(x, y, Math.min(gap * 0.42, this.foot * 0.3), 40);
      this.line(x, h + 2, x, y - 10, I.noir, 2.5); this.img("cle", x, y, Math.min((gap - 8) / 80, this.big ? 1.2 : 0.72)).setDepth(60).setAngle(k.open ? 90 : 78).setAlpha(k.open ? 0.3 : 1);
      const got = k.gives[this.m.words.lang]; this.text(x, h + this.foot * 0.83, k.open ? "•" : got ? `+${got}` : String(i + 1), this.big ? 20 : 13, k.open ? I.sang : I.noir, { type: true, w: gap - 4 }).setDepth(61); if (!k.open) this.hot({ x: x - gap / 2, y: h, w: gap, h: this.foot }, { key: i });
    });
    for (let i = 0; i < w.max; i++) this.add.circle(W - 14 - i * (this.big ? 26 : 18), 14, this.big ? 9 : 6.5, i < w.tries ? 0xdcef8e : 0x34565a).setDepth(70);
  }
  protected override after() { const p = this.m.pick as { key?: number } | null; return p?.key === undefined ? null : { key: p.key }; }
  protected async tell(ev: OmbreEvent[], next: OmbreModel) {
    const to = next.world as ombres.CodeView;
    for (const e of ev) {
      if (e.k === "code-casse") { this.o.sound("machine"); if (e.s === this.m.me) { await this.lightning(); await this.wait(400); } else await this.wait(180); }
      if (e.s !== this.m.me) continue;
      if (e.k === "cle") { const k = this.keys[e.t!]!, was = new Set(this.w.signs[this.m.words.lang].flatMap((x) => (x?.c ? [x.n] : []))), give = [...new Map(to.signs[this.m.words.lang].flatMap((x) => (x?.c && !was.has(x.n) ? [[x.n, { n: x.n, c: x.c }] as const] : []))).values()]; const c = this.img("cle", k.x, k.y, this.big ? 1.2 : 0.8).setDepth(700); this.o.sound("machine"); await this.move(c, { y: k.y - 40, angle: 0 }, 260); const hits = this.spots.filter((q) => give.some((g) => g.n === q.n)); await Promise.all(hits.map(async (q, i) => { await this.wait(i * 45); const r = this.add.rectangle(q.x, q.y, q.s - 3, q.s * 0.92, 0xdcef8e).setDepth(600).setScale(1, 0); this.o.sound("punaise"); await this.move(r, { scaleY: 1 }, 180); this.text(q.x, q.y, give.find((g) => g.n === q.n)!.c.toUpperCase(), q.s * 0.62, I.noir, { type: true }).setDepth(601); })); await this.wait(520); }
      if (e.k === "cle-coincee") { this.o.sound("faux"); const k = this.keys[e.t!]!; this.img("croix", k.x, k.y, this.big ? 0.9 : 0.6).setDepth(700); await this.wait(520); }
      if (e.k === "code-rate" || e.k === "encre-effacee") { this.o.sound("faux"); this.shake(6); this.img("croix", this.W / 2, (this.H - this.foot) / 2, this.big ? 2.4 : 1.5).setDepth(700); await this.wait(620); }
    }
    await this.wait(200);
  }
}
