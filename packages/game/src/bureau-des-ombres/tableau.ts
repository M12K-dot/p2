import { ombres } from "@p2/pedagogy/client";
import { traitSvg } from "./decor";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

/** Le tableau du Criminel caché : cinq colonnes, des fiches signées, un fil entre celles qui se contredisent. */
export class TableauScene extends OmbreScene {
  private seat = new Map<number, { x: number; y: number }>(); private slot = new Map<string, { x: number; y: number; s: number }>();
  private get w() { return this.m.world as ombres.CriminelView; }
  protected art(): Art { return Object.fromEntries(ombres.TRAITS.flatMap((_, t) => [0, 1, 2].map((v) => [`trait-${t}-${v}`, traitSvg(t, v)]))); }
  private get foot() { return Math.min(this.big ? 130 : 84, this.H * 0.27); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, vote = w.phase !== "enquete", pick = this.m.pick as { piste?: number; vote?: number } | null, col = (W - 12) / 5, top = 24, base = H - this.foot - 14;
    this.room({ alpha: 0.12, floor: 1 - this.foot / H }); this.rect(6, 4, W - 12, base + 6, I.noir, 0.55); this.slot.clear();
    for (let t = 0; t < 5; t++) {
      const x = 6 + t * col, on = pick?.piste === t; if (on) this.rect(x + 2, 6, col - 4, base, I.lampe, 0.9); if (t) this.line(x, 10, x, base, I.ardoise, 1.5);
      this.plate(x + col / 2, 15, this.m.words.traits[t]!, { size: this.big ? 14 : 10, max: col - 4, bg: on ? I.noir : I.ardoise });
      const cards = w.cards.filter((c) => c.t === t), h = Math.min(col * 0.86, this.big ? 92 : 58), step = Math.min(h + 5, (base - top - h - 4 - (w.truth ? (this.big ? 48 : 30) : 0)) / Math.max(1, cards.length - 1)), at: { x: number; y: number; v: number }[] = [];
      cards.forEach((c, i) => { const cx = x + col / 2 + (i % 2 ? 3 : -3), cy = top + 4 + h / 2 + i * step, s = h; at.push({ x: cx, y: cy - h * 0.36, v: c.v }); this.slot.set(`${c.round}.${c.by}`, { x: cx, y: cy, s }); this.card(c, cx, cy, s, 100 + i * 3); });
      // deux fiches qui se contredisent : le fil les relie
      for (let i = 1; i < at.length; i++) { let j = i - 1; while (j >= 0 && at[j]!.v === at[i]!.v) j--; if (j >= 0) this.thread([at[j]!, at[i]!], 160); }
      if (!vote) this.hot({ x, y: 4, w: col, h: base }, { piste: t });
      if (w.truth) { const r = this.big ? 24 : 15; this.add.circle(x + col / 2, base - r + 4, r, 0xdcef8e).setDepth(190); this.img(`trait-${t}-${w.truth[t]}`, x + col / 2, base - r + 4, (r * 1.35) / 44).setDepth(191); }
    }
    this.seat = this.crew(H - 6, this.foot, { max: W < 520 ? 6 : 12, lit: pick?.vote ?? null, hot: vote ? (s) => (s.me ? null : { vote: s.i }) : undefined, label: (s) => (w.liar === s.i ? { t: s.short, bg: I.rouge } : { t: s.me ? this.m.words.you : s.short }) });
  }
  private card(c: ombres.Card, x: number, y: number, s: number, depth: number) {
    this.rect(x - s / 2 + 2, y - s / 2 + 3, s, s, I.noir, 0.5).setDepth(depth); this.rect(x - s / 2, y - s / 2, s, s, c.checked === false ? "#e9b9b4" : I.pale).setDepth(depth);
    this.img(`trait-${c.t}-${c.v}`, x - s * 0.06, y - s * 0.08, (s * 0.66) / 44).setDepth(depth + 1); this.person(this.m.seats[c.by]!, x + s * 0.32, y + s * 0.5, s * 0.52).setDepth(depth + 1);
    if (c.checked !== null) this.img(c.checked ? "tampon" : "croix", x - s * 0.18, y + s * 0.18, (s * 0.5) / 80).setDepth(depth + 2);
  }
  protected async tell(ev: OmbreEvent[], next: OmbreModel) {
    void next;
    const cards = ev.filter((e) => e.k === "fiche"), col = (this.W - 12) / 5;
    await Promise.all(cards.map(async (e, i) => { await this.wait(i * 230); const a = this.seat.get(e.s!), s = Math.min(col * 0.86, 58); if (!a) return; const c = this.add.container(a.x, a.y, [this.add.rectangle(0, 0, s, s, 0xe8eee0), this.img(`trait-${e.t}-${e.n}`, 0, 0, (s * 0.7) / 44)]).setDepth(700).setScale(0.4); this.o.sound("papier"); await this.move(c, { x: 6 + (e.t! + 0.5) * col, y: this.H * 0.36, scale: 1, angle: i % 2 ? 5 : -5 }, 380); this.o.sound("punaise"); }));
    for (const e of ev) {
      if (e.k === "bredouille") { const a = this.seat.get(e.s!); if (a) { this.say(a.x, a.y - 20, "✕", { bg: I.noir, fg: I.brouillard, size: 13 }); await this.wait(110); } }
      if (e.k === "voix") { const a = this.seat.get(e.s!), b = this.seat.get(e.o!); if (a && b) { this.o.sound("fil"); this.thread([{ x: a.x, y: a.y - 12 }, { x: b.x + ((e.s! * 7) % 11) - 5, y: b.y + 6 }], 690, 2); await this.wait(230); } }
      if (e.k === "fiche-vraie" || e.k === "fiche-fausse") await this.show(`trait-${e.t}-${e.n}`, this.m.seats[e.s!]!.short, { stamp: e.k === "fiche-vraie", good: e.k === "fiche-vraie", ms: 1000 });
      if (e.k === "conseil" || e.k === "verdict") { this.o.sound("cloche"); await this.wait(300); }
      if (e.k === "demasque" || e.k === "file") { const a = this.seat.get(e.s!); if (a) { await this.lightning(); await this.only(a.x, a.y, this.foot * 0.55); this.say(a.x, a.y - this.foot * 0.6, this.m.seats[e.s!]!.short, { bg: I.rouge, fg: I.pale, size: 18 }); if (e.k === "file") this.o.sound("pas"); await this.wait(1100); } }
    }
    await this.wait(320);
  }
}
