import { ombres } from "@p2/pedagogy/client";
import { placeSvg, thingSvg } from "./decor";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";
import { clock } from "./ville";

/** Le Dossier incomplet : les pages cousues dans l'ordre, des trous, et des feuilles volantes au pied. */
export class ReliureScene extends OmbreScene {
  private slot: { x: number; y: number }[] = []; private loose: { x: number; y: number }[] = []; private size = { w: 100, h: 50 };
  private get w() { return this.m.world as ombres.DossierView; }
  protected art(): Art { return Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((i) => [[`lieu-${i}`, placeSvg(i)], [`objet-${i}`, thingSvg(i)]])); }
  /** Une page : à gauche ce qui commence, à droite ce qui finit. */
  private page(x: number, y: number, w: number, h: number, q: { a: ombres.BurntEdge; b: ombres.BurntEdge }, depth: number, bg: string, bad?: number) {
    this.rect(x + 2, y + 3, w, h, I.noir, 0.5).setDepth(depth); this.rect(x, y, w, h, bg).setDepth(depth); this.line(x + w / 2, y + 4, x + w / 2, y + h - 4, I.brume, 1.5).setDepth(depth + 1);
    [q.a, q.b].forEach((e, side) => {
      const cx = x + w * (0.25 + side * 0.5), ic = Math.min(w * 0.2, h * 0.5), top = y + h * 0.33, put = (k: number, key: string | null, px: number, n: number) => { if (key) this.img(key, px, top, ic / n).setDepth(depth + 1); else this.add.circle(px, top, ic * 0.4, 0x081012).setDepth(depth + 1); if (bad === k) this.add.rectangle(px, top, ic * 1.25, ic * 1.25).setStrokeStyle(2.5, 0xd3122a).setDepth(depth + 2); };
      put(0, e[0] === null ? null : `lieu-${e[0]}`, cx - w * 0.115, 70); put(2, e[2] === null ? null : `objet-${e[2]}`, cx + w * 0.115, 60);
      this.text(cx, y + h * 0.79, e[1] === null ? "" : clock(e[1]), Math.min(this.big ? 18 : 12, h * 0.26), I.noir, { type: true }).setDepth(depth + 1); if (e[1] === null) this.add.ellipse(cx, y + h * 0.79, w * 0.22, h * 0.2, 0x081012).setDepth(depth + 1);
    });
  }
  /** Le découpage qui donne les plus grandes pages, reliées puis volantes. */
  private layout(n: number, m: number) {
    let best = { cols: 3, lc: 3, h: 0, pw: 0, lw: 0 };
    for (let cols = 2; cols <= 5; cols++) for (let lc = 2; lc <= 5; lc++) { const pw = (this.W - 12) / cols - 6, lw = Math.min(pw, (this.W - 12) / lc - 6), h = Math.min((this.H - 10) / (Math.ceil(n / cols) + Math.ceil(m / lc) + 0.35) - 6, lw * 0.62); if (h * Math.min(lw, h * 2.1) > best.h * Math.min(best.lw, best.h * 2.1)) best = { cols, lc, h, pw: Math.min(pw, h * 2.6), lw: Math.min(lw, h * 2.6) }; }
    return best;
  }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, n = w.pages.length, pick = this.m.pick as { slot?: number; page?: number } | null, lay = this.layout(n, w.loose.length), { cols, lc, h, pw, lw } = lay, rows = Math.ceil(n / cols), split = 6 + rows * (h + 6);
    this.room({ alpha: 0.14 }); this.rect(0, split + h * 0.1, W, H, I.brume); this.rect(0, split + h * 0.1, W, 4, I.noir); this.size = { w: pw, h }; this.slot = []; this.loose = [];
    w.pages.forEach((q, i) => {
      const r = Math.floor(i / cols), c = i % cols, x = (W - cols * (pw + 6) + 6) / 2 + c * (pw + 6), y = 6 + r * (h + 6), hole = w.holes.findIndex((k) => k.at === i);
      if (hole < 0) { this.page(x, y, pw, h, q!, 50, I.pale); } else {
        const put = w.holes[hole]!.put ?? w.key?.[hole] ?? null, on = pick?.slot === hole, trial = on && pick?.page !== undefined ? pick.page : null; this.slot[hole] = { x: x + pw / 2, y: y + h / 2 };
        if (put !== null) this.page(x, y, pw, h, w.loose[put]!.page, 50, w.holes[hole]!.put === null ? "#e9b9b4" : I.lampe);
        else { this.rect(x, y, pw, h, on ? I.lampe : I.noir, on ? 0.9 : 0.6).setDepth(50); const g = this.add.rectangle(x + pw / 2, y + h / 2, pw - 6, h - 6).setStrokeStyle(2, on ? 0xd3122a : 0x6f918c).setDepth(51); void g; this.text(x + pw / 2, y + h / 2, String(i + 1), h * 0.42, on ? I.rouge : I.brume, { type: true }).setDepth(52); if (trial !== null) this.page(x + 4, y + 4, pw - 8, h - 8, w.loose[trial]!.page, 55, I.pale); this.hot({ x, y, w: pw, h }, { slot: hole }); }
      }
      // le fil qui coud les pages
      if (c < cols - 1 && i < n - 1) this.line(x + pw - 5, y + h * 0.5, x + pw + 11, y + h * 0.5, I.rouge, 3).setDepth(90);
    });
    const x0 = (W - Math.min(lc, w.loose.length) * (lw + 6) + 6) / 2, bad = pick?.slot === undefined ? [] : w.tried.filter((t) => t.slot === pick.slot);
    w.loose.forEach((q, i) => {
      const r = Math.floor(i / lc), x = x0 + (i % lc) * (lw + 6), y = split + h * 0.25 + r * (h + 6), miss = bad.find((t) => t.page === i); this.loose[i] = { x: x + lw / 2, y: y + h / 2 }; if (q.used) { this.rect(x, y, lw, h, I.ardoise, 0.5); return; }
      this.page(x, y, lw, h, q.page, 60, pick?.page === i ? I.lampe : I.pale, miss?.why); if (miss) this.line(x + 4, y + h - 4, x + lw - 4, y + 4, I.rouge, 3).setDepth(65); this.hot({ x, y, w: lw, h }, { page: i });
    });
  }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next;
    for (const e of ev) {
      if (e.s !== this.m.me) continue;
      if (e.k === "page-tient" || e.k === "page-casse") {
        const from = this.loose[e.k === "page-tient" ? e.n! : e.o!], to = this.slot[e.t!]; if (!from || !to) continue; const c = this.add.rectangle(from.x, from.y, this.size.w, this.size.h, 0xe8eee0).setDepth(800).setStrokeStyle(2, 0x081012); this.o.sound("papier"); await this.move(c, { x: to.x, y: to.y }, 380);
        const ok = e.k === "page-tient"; this.o.sound(ok ? "marteau" : "faux"); const st = this.img(ok ? "tampon" : "croix", to.x, to.y, (this.size.h * 0.95) / 80).setDepth(820); this.shake(4); await this.wait(420); if (!ok) { st.destroy(); await this.move(c, { x: from.x, y: from.y, angle: 14 }, 320); } await this.wait(200);
      }
      if (e.k === "tiroir-ferme") { this.o.sound("faux"); this.say(this.W / 2, this.H * 0.45, "…", { bg: I.noir, fg: I.pale, size: 22 }); await this.wait(500); }
    }
    await this.wait(200);
  }
}
