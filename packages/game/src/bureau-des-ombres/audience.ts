import type { ombres } from "@p2/pedagogy/client";
import { ENVELOPE, GAVEL, exhibitSvg } from "./decor";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

const ROLE: Record<string, { bg: string; fg: string }> = { accusation: { bg: I.sang, fg: I.pale }, defense: { bg: "#2f6a4f", fg: I.pale }, jury: { bg: I.ardoise, fg: I.pale } };
/** L'audience : les pièces scellées au centre, ce qui charge à droite, ce qui décharge à gauche, le jury au pied. */
export class AudienceScene extends OmbreScene {
  private seat = new Map<number, { x: number; y: number }>(); private piece = new Map<number, { x: number; y: number }>();
  private get w() { return this.m.world as ombres.TribunalView; }
  protected art(): Art { return { enveloppe: ENVELOPE, marteau: GAVEL, ...Object.fromEntries(this.w.pieces.map((p) => [`piece-${p.what}`, exhibitSvg(p.what)])) }; }
  private get foot() { return Math.min(this.big ? 140 : 86, this.H * 0.28); }
  private pips(x: number, y: number, w: number, r: number, depth: number) { const n = Math.abs(w), g = this.add.graphics().setDepth(depth); for (let i = 0; i < n; i++) { const cx = x + (i - (n - 1) / 2) * r * 2.5; g.fillStyle(0x081012).fillCircle(cx, y, r + 1.6); g.fillStyle(w > 0 ? 0xd3122a : 0xdcef8e).fillCircle(cx, y, r); } }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, base = H - this.foot - 6, side = Math.min(W * 0.21, 170), pick = this.m.pick as { on?: number; verdict?: number } | null, vote = w.phase === "verdict", S = this.m.words.sides;
    this.room({ alpha: 0.12, floor: 1 - this.foot / H });
    // les deux plateaux, et l'aiguille qui dit où penche ce qui a été lu
    for (const s of [0, 1]) { const x = s ? W - side - 4 : 4, on = pick?.verdict === s; this.rect(x, 4, side, base - 4, on ? I.lampe : s ? I.sang : "#1f4a37", on ? 1 : 0.62); this.plate(x + side / 2, 15, S[s]!, { size: this.big ? 14 : 10, max: side - 4, bg: I.noir }); if (vote) this.hot({ x, y: 4, w: side, h: base - 4 }, { verdict: s }); }
    const cx = W / 2, ny = 12, len = this.big ? 70 : 40, a = Math.max(-1.1, Math.min(1.1, w.scale * 0.15)); this.poly([cx - len - 8, ny, cx + len + 8, ny, cx + len - 4, ny + 5, cx - len + 4, ny + 5], I.noir); this.line(cx, ny + 2, cx + Math.sin(a) * len, ny + Math.cos(a) * len * 0.62, I.rouge, this.big ? 5 : 3.5).setDepth(60); this.add.circle(cx, ny + 2, this.big ? 7 : 5, 0xdcef8e).setDepth(61);
    const shut = w.pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.by === null), read = [0, 1].map((s) => w.pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.by !== null && (p.w! > 0) === (s === 1)));
    const zone = W - side * 2 - 20, y0 = ny + len * 0.62 + 10, zh = base - y0 - 2; let cols = 2, u = 0; for (let c = 2; c <= 6; c++) { const rows = Math.ceil(shut.length / c) || 1, k = Math.min(zone / c / 70, zh / rows / 66); if (k > u) { u = k; cols = c; } } u = Math.min(u, this.big ? 1.7 : 1);
    this.piece.clear();
    shut.forEach(({ p, i }, k) => {
      const rows = Math.ceil(shut.length / cols), r = Math.floor(k / cols), n = Math.min(cols, shut.length - r * cols), x = cx + ((k % cols) - (n - 1) / 2) * 70 * u, y = y0 + zh / 2 + (r - (rows - 1) / 2) * 66 * u; this.piece.set(i, { x, y });
      if (pick?.on === i) this.spot(x, y, 34 * u, 90); this.img("enveloppe", x, y, u * 0.92).setDepth(100); this.img(`piece-${p.what}`, x, y - 8 * u, u * 0.52).setDepth(101);
      if (p.w !== null) { this.pips(x, y + 24 * u, p.w, 4.2 * u, 110); }
      this.plate(x, y + (p.w === null ? 23 : 33) * u, this.m.subjects[p.subject] ?? "", { size: Math.max(8, 9.5 * u), max: 68 * u }).setDepth(105); if (!vote) this.hot({ x: x - 34 * u, y: y - 32 * u, w: 68 * u, h: 66 * u }, { on: i });
    });
    read.forEach((list, s) => { const x = s ? W - side / 2 - 4 : side / 2 + 4, gap = Math.min(this.big ? 92 : 56, (base - 34) / Math.max(1, list.length)); list.forEach(({ p, i }, k) => { const y = 30 + gap * (k + 0.5), h = Math.min(gap - 4, this.big ? 70 : 42); this.piece.set(i, { x, y }); this.rect(x - side * 0.43, y - h / 2, side * 0.86, h, I.pale).setDepth(100); this.img(`piece-${p.what}`, x - side * 0.18, y, (h * 0.8) / 60).setDepth(101); this.pips(x + side * 0.2, y, p.w!, this.big ? 6 : 3.6, 102); }); });
    this.seat = this.crew(H - 4, this.foot, { max: W < 520 ? 7 : 12, label: (s) => { const r = w.agents[s.i]!.role; return { t: `${s.me ? this.m.words.you : s.short}`, ...ROLE[r]! }; } });
    if (this.big) for (const s of this.m.seats) { const q = this.seat.get(s.i)!; this.plate(q.x, H - this.foot, this.m.words.roles[w.agents[s.i]!.role]!, { size: 11, ...ROLE[w.agents[s.i]!.role]! }).setDepth(430); }
    if (vote) this.img("marteau", cx, y0 + zh / 2, this.big ? 1.6 : 1).setDepth(300).setAlpha(shut.length > 4 ? 0 : 1);
  }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const W = this.W;
    for (const e of ev) {
      if (e.k === "plaide" || e.k === "se-retourne") {
        const p = this.piece.get(e.t!), a = this.seat.get(e.s!); if (!p) continue; const what = this.w.pieces[e.t!]!.what, right = e.n! > 0; if (a) this.say(a.x, a.y - 26, this.m.seats[e.s!]!.short, { bg: e.k === "plaide" ? I.pale : I.noir, fg: e.k === "plaide" ? I.noir : I.pale, size: 13 });
        const im = this.img(`piece-${what}`, p.x, p.y, 1).setDepth(800), z = im.scale; this.o.sound("papier"); await this.move(im, { x: W / 2, y: this.H * 0.38, scale: z * 2 }, 300); this.pips(W / 2, this.H * 0.38 + 72, e.n!, 9, 801); this.o.sound(e.k === "plaide" ? "juste" : "faux"); if (e.k === "se-retourne") this.shake(5); await this.wait(620); await this.move(im, { x: right ? W - 40 : 40, scale: z * 0.7 }, 320, "Quad.easeIn"); im.destroy();
      }
      if (e.k === "etudie") await this.show(`piece-${this.w.pieces[e.t!]!.what}`, `${this.m.words.sides[e.n! > 0 ? 1 : 0]} ${"●".repeat(Math.abs(e.n!))}`, { ms: 850 });
      if (e.k === "objection") { const a = this.seat.get(e.s!); if (a) { this.o.sound("faux"); this.say(a.x, a.y - 22, "✕", { bg: I.noir, fg: I.pale }); await this.wait(260); } }
      if (e.k === "etude-ratee") { this.o.sound("faux"); await this.wait(240); }
      if (e.k === "au-verdict") { this.o.sound("cloche"); await this.wait(420); }
      if (e.k === "condamne" || e.k === "acquitte") { const right = e.k === "condamne", g = this.img("marteau", W / 2, this.H * 0.3, 2.2).setDepth(860).setAngle(-50); await this.move(g, { angle: 12, y: this.H * 0.42 }, 260, "Quad.easeIn"); this.o.sound("marteau"); this.shake(10); this.say(W / 2, this.H * 0.62, `${this.m.words.sides[right ? 1 : 0]}  ${right ? e.n : e.t} / ${e.n! + e.t!}`, { size: 20, bg: right ? I.rouge : I.lampe, fg: right ? I.pale : I.noir }); await this.wait(1000); }
      if (e.k === "verdict-juste" || e.k === "verdict-faux") { const st = this.img(e.k === "verdict-juste" ? "tampon" : "croix", W / 2, this.H * 0.42, 2.4).setDepth(870), z = st.scale; st.setScale(z * 2); this.o.sound(e.k === "verdict-juste" ? "juste" : "tonnerre"); await this.move(st, { scale: z }, 180, "Quad.easeIn"); await this.wait(800); }
    }
    await this.wait(300);
  }
}
