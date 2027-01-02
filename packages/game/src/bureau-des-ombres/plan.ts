import { ombres } from "@p2/pedagogy/client";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

/** Les pâtés de maisons du quartier : colonnes A à E, rangées 1 à 5. */
export const cellName = (cell: number) => `${"ABCDE"[cell % ombres.BLOCKS]}${Math.floor(cell / ombres.BLOCKS) + 1}`;
const allows = (t: ombres.Tip, v: number) => (t.op === "avant" ? v < t.v : t.op === "apres" ? v >= t.v : v !== t.v);
/** L'Infiltré : le plan du quartier vu d'en haut, et la brigade autour. Une case s'assombrit quand un renseignement la contredit. */
export class PlanScene extends OmbreScene {
  private seat = new Map<number, { x: number; y: number }>(); private grid = { x: 0, y: 0, s: 40 };
  private get w() { return this.m.world as ombres.InfiltreView; }
  protected art(): Art { return {}; }
  private get foot() { return Math.min(this.big ? 124 : 78, this.H * 0.26); }
  private cell(c: number) { const n = ombres.BLOCKS, g = this.grid; return { x: g.x + ((c % n) + 0.5) * g.s, y: g.y + (Math.floor(c / n) + 0.5) * g.s }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, n = ombres.BLOCKS, pick = this.m.pick as { consult?: number; lure?: number; cell?: number; face?: number } | null, h = H - this.foot, s = Math.min((h - 34) / n, (W - 40) / n), final = w.phase === "rapport", spy = w.mine === "infiltre"; this.grid = { x: (W - s * n) / 2 + 9, y: 24, s };
    this.room({ alpha: 0.12, floor: 1 - this.foot / H }); const g = this.grid; this.rect(g.x - 5, g.y - 5, s * n + 10, s * n + 10, I.brouillard);
    for (let i = 0; i < n; i++) { this.text(g.x + (i + 0.5) * s, 11, "ABCDE"[i]!, this.big ? 17 : 13, I.pale, { type: true }); this.text(g.x - (this.big ? 20 : 14), g.y + (i + 0.5) * s, String(i + 1), this.big ? 17 : 13, I.pale, { type: true }); }
    for (let c = 0; c < n * n; c++) {
      const p = this.cell(c), a = [Math.floor(c / n), c % n] as const, ok = w.tips.filter((t) => allows(t, a[t.a])).length, bad = w.tips.length - ok, aim = pick?.cell === c || pick?.lure === c, den = (w.secret?.den ?? w.den) === c, lure = !aim && (w.secret?.lure ?? w.lure) === c, base = aim ? I.lampe : bad === 0 ? I.pale : bad === 1 ? I.brume : bad === 2 ? I.ardoise : I.petrole; this.rect(p.x - s / 2 + 2, p.y - s / 2 + 2, s - 4, s - 4, base);
      // les toits : une gravure différente à chaque pâté
      const dark = aim || bad === 0 ? I.noir : bad === 1 ? I.nuit : I.noir, k = (c * 7 + 3) % 5, r = s * 0.3; for (let b = 0; b < 3; b++) { const bx = p.x - r + b * r * 0.78, hh = r * (0.8 + ((k + b * 2) % 4) * 0.22); this.poly([bx, p.y + r * 0.7, bx, p.y + r * 0.7 - hh, bx + r * 0.32, p.y + r * 0.45 - hh, bx + r * 0.64, p.y + r * 0.7 - hh, bx + r * 0.64, p.y + r * 0.7], dark, 0.82); if ((k + b) % 2) this.rect(bx + r * 0.22, p.y + r * 0.86 - hh, r * 0.2, r * 0.22, I.lampe); }
      if (den) { this.add.circle(p.x, p.y, s * 0.4).setStrokeStyle(this.big ? 6 : 4, 0xd3122a).setDepth(80); this.img("oeil", p.x, p.y, (s * 0.6) / 80).setDepth(81); } else if (lure) this.img("croix", p.x, p.y, (s * 0.66) / 80).setDepth(80);
      if (final) this.hot({ x: p.x - s / 2, y: p.y - s / 2, w: s, h: s }, { cell: c }); else if (!final && spy) this.hot({ x: p.x - s / 2, y: p.y - s / 2, w: s, h: s }, { lure: c });
    }
    const said = new Map<number, number>(); w.agents.forEach((a) => { if (a.said) said.set(a.said.cell, (said.get(a.said.cell) ?? 0) + 1); }); for (const [c, k] of said) { const p = this.cell(c); this.img("punaise", p.x + s * 0.28, p.y - s * 0.3, this.big ? 1 : 0.7).setDepth(90); this.plate(p.x + s * 0.28, p.y - s * 0.02, String(k), { size: this.big ? 14 : 10, bg: I.rouge }).setDepth(91); }
    this.seat = this.crew(H - 6, this.foot, { lit: pick?.consult ?? pick?.face ?? null, max: W < 520 ? 6 : 12, label: (q) => ({ t: q.me ? this.m.words.you : q.short, bg: w.spy === q.i ? I.rouge : undefined }), hot: spy && !final ? undefined : (q) => (q.me ? null : final ? { face: q.i } : { consult: q.i }) });
    if (w.spy !== null) { const q = this.seat.get(w.spy); if (q) this.img("oeil", q.x, q.y - this.foot * 0.42, 0.5).setDepth(450); }
  }
  /** Un fil qui passe au-dessus des têtes : plus on est loin, plus il monte. */
  private arc(a: { x: number; y: number }, b: { x: number; y: number }, w: number) {
    const g = this.add.graphics().setDepth(500), top = Math.min(a.y, b.y) - 14 - Math.abs(a.x - b.x) * 0.42, at = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * top + t * t * b.y }); g.lineStyle(w, 0xd3122a);
    for (let i = 0; i < 24; i++) { const p = at(i / 24), q = at((i + 1) / 24); g.lineBetween(p.x, p.y, q.x, q.y); } this.img("punaise", b.x, b.y, w > 3 ? 0.8 : 0.55, 0.5, 0.35).setDepth(501);
  }
  protected override after() { const p = this.m.pick as { consult?: number; lure?: number } | null; return p?.consult === undefined ? null : { consult: p.consult }; }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const seen = ev.filter((e) => e.k === "consulte");
    if (seen.length) { this.o.sound("fil"); for (const e of seen) { const a = this.seat.get(e.s!), b = this.seat.get(e.o!); if (a && b) this.arc({ x: a.x, y: a.y - this.foot * 0.24 }, { x: b.x, y: b.y - this.foot * 0.24 }, e.s === this.m.me ? 4 : 2); } await this.wait(620); }
    for (const e of ev) {
      if (e.k === "renseignement") { this.o.sound("murmure"); const n = ombres.BLOCKS, s = this.grid.s; for (let v = 0; v < n; v++) if (!allows({ from: 0, a: e.t as 0 | 1, op: e.x as ombres.Tip["op"], v: e.n! }, v)) { const r = this.rect(this.grid.x + (e.t ? v * s : 0) + 2, this.grid.y + (e.t ? 0 : v * s) + 2, (e.t ? s : s * n) - 4, (e.t ? s * n : s) - 4, I.noir, 0.65).setDepth(300); if (!this.o.reduced) { r.setAlpha(0); this.tweens.add({ targets: r, alpha: 0.65, duration: 300 }); } } await this.wait(900); }
      if (e.k === "muet") { this.o.sound("faux"); this.say(this.W / 2, this.H * 0.4, "…", { bg: I.noir, fg: I.pale, size: 22 }); await this.wait(480); }
      if (e.k === "leurre-pose") { const p = this.cell(e.t!); this.o.sound("punaise"); const c = this.img("croix", p.x, p.y, 1.6).setDepth(500); await this.move(c, { scale: 0.7 / this.res }, 200); await this.wait(320); }
      if (e.k === "heure-rapport") { this.o.sound("cloche"); await this.wait(300); }
      if (e.k === "cachette") { const p = this.cell(e.t!); await this.lightning(); await this.only(p.x, p.y, this.grid.s * 0.8); await this.wait(800); }
      if (e.k === "infiltre-demasque" || e.k === "infiltre-file") { const q = this.seat.get(e.s!); if (q) { this.o.sound("marteau"); this.say(q.x, q.y - this.foot * 0.5, this.m.seats[e.s!]!.short, { bg: I.rouge, fg: I.pale, size: 17 }); await this.wait(900); } }
    }
    await this.wait(200);
  }
}
