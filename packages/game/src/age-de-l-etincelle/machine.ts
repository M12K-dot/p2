import type { GrandeInventionView } from "@p2/pedagogy/client";
import { M } from "./mineral";
import type { Objet } from "./objets";
import { COUCHES, MACHINE, pieceAlone, pieceInPlace } from "./pieces";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

/** La Grande Invention : la machine se remplit pièce par pièce ; en dessous, la qualité de chacune et le trait de l'effort à tenir. */
export class MachineScene extends SparkScene {
  private get w() { return this.m.world as GrandeInventionView; }
  private bench: { x: number; y: number }[] = []; private parts: Record<string, Phaser.GameObjects.Image> = {}; private heart = { x: 0, y: 0, s: 1 };
  protected needs() { return ["loupe", "outils", "fumee"] as const satisfies readonly Objet[]; }
  protected override own() { const m = this.w.machine; return Object.fromEntries(Object.keys(MACHINE[m]!).flatMap((k) => [[`${m}-${k}`, pieceInPlace(m, k)], [`${m}-${k}-seule`, pieceAlone(m, k)]])); }
  protected override poses(): Pose[] { return [{ kind: "cle", tool: "cle" }]; }
  protected override sky() { return this.w.wait === 0 ? "#f0c79a" : "#c9dfd8"; }
  protected draw() {
    const w = this.w, { W, H } = this, n = w.pieces.length, pads = H * (this.big ? 0.36 : 0.4), floor = H - pads - 8, pick = this.m.pick as { facon?: boolean; precision?: boolean; aider?: number } | null;
    if (w.wait === 0) for (let i = 0; i < 10; i++) { const a = -Math.PI + (i / 10) * Math.PI, x = W / 2, y = floor * 0.9; this.poly([x, y, x + Math.cos(a) * W, y + Math.sin(a) * W, x + Math.cos(a + 0.15) * W, y + Math.sin(a + 0.15) * W], M.soufre, { a: 0.5 }); }
    this.stratum(floor - 6, M.terre, 6, { amp: 2, cut: M.argile }); this.stratum(floor + 14, M.fonte, 7, { amp: 2, cut: M.cendre });
    // la machine : une pièce faible n'est encore qu'une ombre
    const s = Math.min(floor * 0.98, W * 0.5, 420), cx = W / 2, cy = floor - s / 2 + s * 0.02; this.heart = { x: cx, y: cy, s }; this.parts = {};
    for (const k of COUCHES[w.machine]!) { const p = w.pieces.find((x) => x.key === k), q = p ? Math.min(1, p.quality / Math.max(1, w.goal)) : 1; this.parts[k] = this.add.image(cx, cy, `${w.machine}-${k}`).setScale(s / 200 / this.res).setAlpha(0.2 + 0.8 * q); }
    const h = this.big ? 104 : 58, half = Math.ceil(this.m.seats.length / 2); this.line(this.m.seats.slice(0, half), floor + 2, h, { from: 2, to: cx - s * 0.42, max: 4 }); this.line(this.m.seats.slice(half), floor + 2, h, { from: cx + s * 0.42, to: W - 2, max: 4 });
    // l'annonce : dans combien de manches, et quel effort
    for (let i = 0; i < 3; i++) { const on = i < 3 - w.wait; this.add.circle(18 + i * (this.big ? 26 : 19), 19, this.big ? 10 : 7, on ? 0xb5322b : 0xf1f4ea).setStrokeStyle(3, 0x20242d); }
    const tool = this.big ? 92 : 58; if (w.mine !== null) { const x = W - tool * 0.62, y = tool * 0.66, on = !!pick?.precision; this.slab(x - tool / 2, y - tool / 2, tool, tool, { icon: "loupe", on, choice: { precision: true }, friends: this.mates((c) => c.precision === true) }); }
    // l'établi : une jauge par pièce, et le trait rouge de l'effort
    const gap = this.big ? 12 : 5, pw = Math.min(170, (W - gap * (n + 1)) / n), x0 = (W - pw * n - gap * (n - 1)) / 2, y0 = H - pads + 6, bar = this.big ? 20 : 14, ph = pads - bar - (this.big ? 34 : 26);
    this.bench = w.pieces.map((p, i) => {
      const x = x0 + i * (pw + gap), mine = i === w.mine, on = mine ? !!pick?.facon || !!pick?.precision : pick?.aider === i, low = p.quality < w.effort - 0.01;
      this.slab(x, y0, pw, ph, { icon: `${w.machine}-${p.key}-seule`, label: this.m.subjects[p.subject] ?? p.subject, on, bg: mine ? "#dfe8c0" : M.craie, choice: mine ? { facon: true } : { aider: i }, friends: this.mates((c) => c.aider === i) });
      if (mine) this.poly([x + pw / 2 - 9, y0 - 14, x + pw / 2 + 9, y0 - 14, x + pw / 2, y0 - 2], M.soufre, { line: 3 }).setDepth(80); if (i === w.fragile) this.thing("fumee", x + 14, y0 + 12, 26).setDepth(80);
      const gy = y0 + ph + (this.big ? 12 : 9); this.gauge(x, gy, pw, bar, p.quality / w.max, low ? M.cinabre : M.malachite); const m = x + 2.5 + (pw - 5) * Math.min(1, w.effort / w.max); this.poly([m - 2, gy - 5, m + 2, gy - 5, m + 2, gy + bar + 5, m - 2, gy + bar + 5], M.soufre, { line: 1.5 }); if (i === w.weak) this.poly([x + pw / 2 - 7, gy + bar + 13, x + pw / 2 + 7, gy + bar + 13, x + pw / 2, gy + bar + 2], M.cinabre, { line: 2 });
      return { x: x + pw / 2, y: y0 + ph * 0.45 };
    });
  }
  protected async tell(ev: SceneEvent[]) {
    const w = this.w;
    await this.cascade(ev.filter((e) => e.s !== undefined), async (e) => {
      const z = this.bench[e.t!]!, part = this.parts[w.pieces[e.t!]!.key]; this.hop(e.s);
      if (e.k === "loupe" || e.k === "raye") { this.miss(e.s); if (e.k === "raye") { this.o.sound("casse"); this.pop(z.x, z.y, "-", M.cinabre, 18); } return; }
      this.o.sound(e.k === "precision" ? "etincelle" : "marteau"); await this.toss(e.k === "precision" ? "loupe" : "outils", this.from(e.s), z, 30, 340); this.sparks(z.x, z.y, e.k === "precision" ? 16 : 9); if (part) this.tweens.add({ targets: part, alpha: Math.min(1, part.alpha + 0.15), duration: 200 });
    }, 130);
    for (const e of ev) if (e.k === "use") { const z = this.bench[e.t!]!; this.pop(z.x, z.y, "-", M.fonte, 15); }
    if (ev.some((e) => e.k === "marche")) {
      const all = Object.values(this.parts), ok = ev.some((e) => e.k === "tient"), weak = ev.find((e) => e.k === "tient" || e.k === "casse")!.t!; await this.wait(260); this.o.sound("vapeur");
      for (let i = 0; i < 6; i++) { this.o.sound("roue"); await this.move(all, { x: this.heart.x + (i % 2 ? 5 : -5) }, 90, "Linear"); if (i % 2) { const f = this.thing("fumee", this.heart.x + (i - 3) * 20, this.heart.y - this.heart.s * 0.3, 34).setDepth(500).setAlpha(0.8); void this.move(f, { y: f.y - 70, alpha: 0 }, 700); } }
      all.forEach((x) => x.setX(this.heart.x));
      if (ok) { this.o.sound("victoire"); this.veil(M.soufre, 0.6); this.sparks(this.heart.x, this.heart.y, 26); await this.move(all, { y: `-=${this.big ? 22 : 12}` }, 260, "Quad.easeOut"); await this.move(all, { y: `+=${this.big ? 22 : 12}` }, 260, "Bounce.easeOut"); }
      else { const part = this.parts[w.pieces[weak]!.key]!; this.o.sound("casse"); this.shake(12); this.veil(M.cinabre, 0.45); this.sparks(this.heart.x, this.heart.y, 20, M.cendre); await this.move(part, { y: part.y + this.heart.s * 0.3, angle: 24, alpha: 0.4 }, 520, "Quad.easeIn"); }
      await this.wait(420);
    }
    await this.wait(320);
  }
}
