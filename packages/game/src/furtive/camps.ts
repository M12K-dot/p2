import type { CampsView } from "@p2/pedagogy/client";
import { maskSvg } from "./agents";
import { SCALE_BEAM, SCALE_FOOT, WEIGHT, scalePan } from "./decor";
import { PAPER as P } from "./paper";
import { FurtiveScene, type Art } from "./stage";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;

/** Les Deux Camps : une salle sans lumière, une balance, des masques. */
export class CampsScene extends FurtiveScene {
  private beam!: Img; private pans: Img[] = []; private seatAt = new Map<number, { x: number; y: number; img: Img; mask: Img | null }>(); private u = 1; private tilt = 0;
  private get w() { return this.m.world as CampsView; }
  protected override poses() { return [{ pose: "face" as const, team: false }]; }
  protected override background() { return P.prune; }
  protected art(): Art { return { pied: SCALE_FOOT, fleau: SCALE_BEAM, "plateau-0": scalePan(0), "plateau-1": scalePan(1), poids: WEIGHT, "masque-0": maskSvg(0), "masque-1": maskSvg(1), "masque-n": maskSvg(null) }; }
  private pose(gauge: number) {
    const a = (gauge / 100) * 17, rad = (a * Math.PI) / 180, u = this.u, cx = this.W / 2, cy = this.beam.y, L = 154 * u; this.tilt = gauge; this.beam.setAngle(a);
    this.pans.forEach((p, i) => { const s = i ? 1 : -1; p.setPosition(cx + s * L * Math.cos(rad), cy + s * L * Math.sin(rad)); });
  }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, top = w.phase === "camp" ? 0.5 : 0.62;
    this.poly([W * 0.5, -20, W * 0.93, H * 0.86, W * 0.07, H * 0.86], P.jaune, 0.92); this.poly([0, H * 0.86, W, H * 0.84, W, H, 0, H], P.nuit); this.poly([W * 0.07, H * 0.855, W * 0.93, H * 0.845, W * 0.99, H, W * 0.01, H], P.ocre, 0.9);
    const u = (this.u = Math.min((H * top) / 190, (W * 0.94) / 400)), cx = W / 2, base = H * (top + 0.03), cy = base - 166 * u;
    const pick = this.m.pick as { camp?: number; act?: string; on?: number } | null;
    this.img("pied", cx, base, u, 0.5, 1).setDepth(100); this.beam = this.img("fleau", cx, cy, u).setDepth(110);
    this.pans = [0, 1].map((i) => this.img(`plateau-${i}`, cx, cy, u * 0.86, 0.5, 0.02).setDepth(105)); this.pose(w.gauge);
    if (w.phase === "camp") {
      [0, 1].forEach((c) => { const x = W * (c ? 0.77 : 0.23), y = H * 0.73, on = pick?.camp === c, s = Math.min(1.5, (W * 0.34) / 82, (H * 0.4) / 86); const m = this.img(`masque-${c}`, x, y, s * (on ? 1.12 : 1)).setDepth(400); if (pick?.camp !== undefined && !on) m.setAlpha(0.5); this.sway(m, { angle: 3, ms: 1500 + c * 200 }); if (on) this.aim(x, y, 118 * s); this.hot(x, y, W * 0.44, H * 0.5, { camp: c }); });
    } else {
      this.hot(cx, cy + 60 * u, Math.min(W, 330 * u), 170 * u, { act: "peser" }); if (pick?.act === "peser") this.aim(cx, cy, 74 * u + 20);
      const others = this.m.seats, n = others.length, per = Math.min(n, Math.floor(W / 56)), rows = Math.min(2, Math.ceil(n / per)), size = Math.min(W > 640 ? 118 : 76, (H * 0.36) / (rows === 2 ? 1.45 : 1), (W / per) * 1.25);
      others.forEach((s, i) => {
        const r = Math.floor(i / per) % 2, inRow = Math.min(per, n - r * per), x = W / 2 + ((i % per) - (inRow - 1) / 2) * (W / per), y = H - 6 - (rows === 2 && r === 0 ? size * 0.62 : 0), a = w.agents[i]!, img = this.agent(s, x, y, size).setDepth(500 + r * 20), face = a.camp;
        const mask = s.me || a.shown ? null : this.img(`masque-${face ?? "n"}`, x, y - size * 0.62, size / 172).setDepth(505 + r * 20);
        if (s.me || a.shown) this.img(`masque-${face ?? "n"}`, x + size * 0.27, y - size * 0.24, size / 210).setDepth(506 + r * 20);
        this.seatAt.set(s.i, { x, y: y - size * 0.62, img, mask });
        this.tag(x, y - 4, s.me ? this.m.words.you : s.short, { size: W > 640 ? 14 : 10.5, max: W / per - 12, bg: s.me ? P.jaune : pick?.on === s.i ? P.rouge : P.blanc, fg: pick?.on === s.i ? P.blanc : P.encre }).setDepth(510 + r * 20);
        if (pick?.on === s.i) this.aim(x, y - size * 0.62, size * 0.95);
        if (!s.me && w.phase === "ombre") this.hot(x, y - size * 0.5, W / per - 2, size, { on: s.i });
      });
    }
  }
  protected override agent(s: Parameters<FurtiveScene["agent"]>[0], x: number, y: number, h: number) { return super.agent(s, x, y, h, "face"); }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const at = (s: number) => this.seatAt.get(s) ?? { x: this.W / 2, y: this.H * 0.8, img: null, mask: null };
    if (this.w.phase === "camp") { this.o.sound("papier"); const masks = this.children.list.filter((c) => (c as Img).texture?.key.startsWith("masque")); await this.move(masks, { y: `-=${this.H}`, angle: 160 }, 520, "Quad.easeIn"); if (ev.some((e) => e.k === "agent-double")) { this.flash(P.rouge); this.o.sound("alerte"); await this.wait(300); } return; }
    for (const e of ev) {
      if (e.k === "observe") { const c = at(e.o!); this.o.sound("indice"); c.mask?.setTexture(`masque-${e.t}`); if (c.mask) await this.move(c.mask, { angle: 360 }, 380); this.burst(c.x, c.y, "blanc", 0.6); await this.wait(240); }
      if (e.k === "observe-rate" || e.k === "rallie-rate" || e.k === "resiste") { const c = at(e.o ?? e.s!); this.o.sound("rate"); this.pop(c.x, c.y - 16, "x", P.rouge, 16); await this.wait(260); }
      if (e.k === "demasque") { const c = at(e.s!); this.o.sound("alerte"); this.shake(5); if (c.mask) { c.mask.setTexture(`masque-${e.t}`); await this.move(c.mask, { y: c.y - 70, angle: 220, alpha: 0 }, 460); } else this.pop(c.x, c.y - 20, "!", P.rouge, 22); }
      if (e.k === "rallie") { const c = at(e.o!); this.o.sound("cloche"); this.burst(c.x, c.y, e.t ? "jade" : "rouge", 0.9); await this.wait(300); }
      if (e.k === "ralliement" && !ev.some((x) => x.k === "rallie")) { this.flash(e.t ? P.jade : P.rouge); await this.wait(160); }
    }
    const b = ev.find((e) => e.k === "balance"), to = (next.world as CampsView).gauge;
    if (b) {
      const t = b.n! > 0 ? 1 : 0; if (b.n) { const w = this.img("poids", this.pans[t]!.x, -40, this.u).setDepth(120); await this.move(w, { y: this.pans[t]!.y + 52 * this.u }, 420, "Quad.easeIn"); w.destroy(); this.shake(4); }
      this.o.sound("balance"); const s = { g: this.tilt }; await new Promise<void>((r) => { this.tweens.add({ targets: s, g: to, duration: this.o.reduced ? 1 : 1100, ease: "Elastic.easeOut", easeParams: [1.1, 0.5], onUpdate: () => this.pose(s.g), onComplete: () => r() }); });
      if (b.n) this.pop(this.pans[t]!.x, this.pans[t]!.y, `+${Math.ceil(Math.abs(b.n))}`, t ? P.jade : P.rouge, 20);
    }
    if (ev.some((e) => e.k === "masques")) { this.o.sound("alerte"); this.flash(P.blanc); await Promise.all([...this.seatAt.values()].map((c, i) => (c.mask ? this.move(c.mask, { y: this.H + 60, angle: 90 + i * 40 }, 520, "Quad.easeIn") : null))); }
    await this.wait(460);
  }
}
