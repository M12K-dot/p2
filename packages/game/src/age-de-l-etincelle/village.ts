import type { RenaissanceView } from "@p2/pedagogy/client";
import { M } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

const WORKS = ["foyer", "abri", "outils", "four", "phare"] as const satisfies readonly Objet[], STUFF = ["bois", "pierre", "argile"] as const satisfies readonly Objet[];
/** La Renaissance : la braise au milieu, l'ouvrage du moment derrière, les trois gisements dans la roche. */
export class VillageScene extends SparkScene {
  private get w() { return this.m.world as RenaissanceView; }
  private fire!: Phaser.GameObjects.Image; private site: { x: number; y: number }[] = []; private pit: { x: number; y: number }[] = [];
  protected needs() { return [...WORKS, ...STUFF, "etoile", "nuage"] as const; }
  protected override poses(): Pose[] { return [{ kind: "debout" }, { kind: "marteau", tool: "marteau" }]; }
  protected override sky() { return this.w.night ? M.nuit : M.ciel; }
  protected draw() {
    const w = this.w, { W, H } = this, night = w.night, ground = H * 0.51, pads = H * (this.big ? 0.24 : 0.27), pick = this.m.pick as Record<string, unknown> | null;
    if (night) for (let i = 0; i < 14; i++) this.thing("etoile", ((i * 97) % 100) * W * 0.01, 8 + ((i * 41) % 60) * H * 0.004, 6 + (i % 3) * 3).setAlpha(0.8);
    else for (const [x, y, s] of [[0.16, 0.1, 54], [0.62, 0.06, 40]] as const) this.loop(this.thing("nuage", W * x, H * y, s).setAlpha(0.9), { x: `+=${W * 0.07}` }, 16_000);
    this.poly([-4, ground - H * 0.1, W * 0.2, ground - H * 0.2, W * 0.42, ground - H * 0.08, W * 0.68, ground - H * 0.22, W + 4, ground - H * 0.09, W + 4, ground + 20, -4, ground + 20], night ? M.malachite : M.vert, { line: 3 });
    this.stratum(ground, night ? "#53602a" : M.mousse, 1, { amp: 3, cut: M.malachite }); this.stratum(H - pads - 14, M.terre, 2, { amp: 4, cut: M.argile }); this.stratum(H - pads * 0.42, M.fonte, 3, { amp: 5, cut: M.cendre });
    if (night) for (const r of [0.34, 0.22]) this.add.circle(W / 2, H - pads - 40, H * r, 0xf3cf3c, 0.13);
    // les cinq ouvrages, dans l'ordre : finis, en chantier, ou à l'état de tracé
    const n = 5, size = Math.min((W - 12) / n, H * 0.33, 170);
    this.site = WORKS.map((k, i) => {
      const x = W / 2 + (i - 2) * Math.min(W / n, size * 1.12), y = ground + 6 + (i % 2) * 5, now = i === w.now, x1 = w.works[i]!, s = k === "phare" ? size * 1.12 : size * 0.9, img = this.thing(k, x, y, s, 0.5, 0.92);
      if (!x1.done) { img.setAlpha(now ? 0.62 : 0.3); if (now) { const q = this.add.graphics(); q.lineStyle(3, 0x20242d); const a = s * 0.46; for (const d of [-1, 1]) { q.lineBetween(x + d * a, y, x + d * a, y - s * 0.9); q.lineBetween(x - a, y - s * (d > 0 ? 0.35 : 0.72), x + a, y - s * (d > 0 ? 0.35 : 0.72)); } this.gauge(x - a, y + 5, a * 2, 10, x1.labour / x1.need, M.cuivre, x1.need <= 8 ? x1.need : 0); } }
      else if (k === "phare") this.loop(img, { alpha: 0.86 }, 700);
      if (now && w.ready) { if (pick?.batir) this.poly([x - 8, y - s - 14, x + 8, y - s - 14, x, y - s - 2], M.soufre, { line: 3 }); this.hot(x, y - s * 0.45, size, s, { batir: true }); this.friends(this.mates((c) => c.batir === true), x - 16, y - s * 0.7); }
      return { x, y: y - s * 0.5 };
    });
    // la braise : sa taille dit tout
    const base = H - pads - 10, part = w.flame / w.flameMax, fs = Math.min(H * 0.27, 170) * (0.36 + 0.64 * part), fx = W / 2;
    const tall = Math.min(this.big ? 118 : 72, H * 0.185), half = Math.ceil(this.m.seats.length / 2), side = Math.max(2, Math.floor((W / 2 - fs * 0.36) / (tall * 0.55)));
    this.line(this.m.seats.slice(0, half), base + 6, tall, { from: 4, to: fx - fs * 0.36, max: side, pose: { kind: "marteau" } }); this.line(this.m.seats.slice(half), base + 6, tall, { from: fx + fs * 0.36, to: W - 4, max: side });
    this.fire = this.thing("foyer", fx, base + 6, fs, 0.5, 0.92).setDepth(200); this.loop(this.fire, { scaleY: this.fire.scaleY * 1.07 }, 420); this.gauge(fx - 46, base + 8, 92, 11, part, part < 0.35 ? M.cinabre : M.soufre, w.flameMax).setDepth(205);
    if (pick?.souffler) this.poly([fx - 9, base - fs - 12, fx + 9, base - fs - 12, fx, base - fs], M.soufre, { line: 3 }).setDepth(210); this.hot(fx, base - fs * 0.4, Math.max(70, fs * 0.8), Math.max(60, fs), { souffler: true }); this.friends(this.mates((c) => c.souffler === true), fx - 18, base - fs - 6);
    const gap = 8, pw = Math.min(190, (W - gap * 4) / 3), x0 = (W - pw * 3 - gap * 2) / 2, y = H - pads + 6, need = w.works[w.now]?.cost ?? [0, 0, 0];
    this.pit = STUFF.map((k, i) => { const x = x0 + i * (pw + gap); this.slab(x, y, pw, pads - 16, { icon: k, label: this.m.subjects[w.places[i]!.subject] ?? w.places[i]!.subject, count: `${w.stock[i]}/${need[i]}`, on: pick?.va === i, choice: { va: i }, friends: this.mates((c) => c.va === i), bg: w.stock[i]! >= need[i]! ? "#dfe8c0" : M.craie }); return { x: x + pw / 2, y: y + pads * 0.4 }; });
  }
  protected async tell(ev: SceneEvent[]) {
    const fire = { x: this.fire.x, y: this.fire.y - 40 }, site = this.site[Math.min(4, Math.max(0, this.w.now))]!;
    await this.cascade(ev.filter((e) => /^(recolte|souffle|marteau)/.test(e.k)), async (e) => {
      const a = this.from(e.s); if (e.k.endsWith("-rate")) { this.miss(e.s); return; } this.hop(e.s);
      if (e.k === "recolte") { this.o.sound("pierre"); await this.toss(STUFF[e.t!]!, this.pit[e.t!]!, a, 34); this.pop(this.pit[e.t!]!.x, this.pit[e.t!]!.y - 20, `+${e.n}`, M.mousse); }
      if (e.k === "souffle") { this.o.sound("souffle"); this.sparks(fire.x, fire.y, 12); this.tweens.add({ targets: this.fire, scaleX: this.fire.scaleX * 1.12, duration: 160, yoyo: true }); await this.wait(220); }
      if (e.k === "marteau") { this.o.sound("marteau"); this.sparks(site.x, site.y, 8, M.craie); this.shake(3); await this.wait(180); }
    });
    for (const e of ev) {
      if (e.k === "ouvrage") { const p = this.site[e.t!]!, k = WORKS[e.t!]!; this.o.sound("etincelle"); this.veil(M.soufre, 0.55); const img = this.thing(k, p.x, p.y - 20, 40).setDepth(600), end = img.scale * (k === "phare" ? 4.4 : 3.4); await this.move(img, { scale: end, y: p.y }, 460, "Back.easeOut"); this.sparks(p.x, p.y, 22); this.shake(8); await this.wait(520); }
      if (e.k === "nuit") { this.veil(M.nuit, 0.85, 900); this.o.sound("cloche"); await this.wait(420); this.pop(fire.x, fire.y - 30, `-${e.n}`, M.cobalt, 20); await this.wait(380); }
      if (e.k === "eteint") { this.o.sound("eteint"); await this.move(this.fire, { alpha: 0.1, scale: this.fire.scale * 0.3 }, 700); this.veil(M.nuit, 1, 1200); await this.wait(700); }
    }
    await this.wait(420);
  }
}
