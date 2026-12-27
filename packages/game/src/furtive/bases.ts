import type { ClassesView } from "@p2/pedagogy/client";
import { ROOM_ART, WALL, flagSvg, wallPieces } from "./decor";
import { PAPER as P, at, svg } from "./paper";
import { FurtiveScene, type Art } from "./stage";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;

/** Classe contre classe : le couloir de l'annexe, une barricade de pupitres à chaque bout. */
export class BasesScene extends FurtiveScene {
  private walls: [Img[], Img[]] = [[], []]; private crew = new Map<number, { x: number; y: number; img: Img }>(); private flags: Img[] = [];
  private get w() { return this.m.world as ClassesView; }
  protected override poses() { return [{ pose: "face" as const, team: true }, { pose: "dos" as const, team: true }]; }
  protected override background() { return "#8fb8a6"; }
  protected art(): Art {
    return { couloir: svg(150, 112, ROOM_ART.couloir), "drapeau-0": flagSvg(0), "drapeau-1": flagSvg(1), "drapeau-n": flagSvg(null), ...Object.fromEntries(([0, 1] as const).flatMap((t) => wallPieces(t).map((p, i) => [`mur-${t}-${i}`, svg(64, 52, at(2, 2, p.body))]))) };
  }
  private geo(t: number) { const u = Math.min((this.W * 0.42) / WALL.w, (this.H * 0.44) / WALL.h), w = WALL.w * u; return { u, w, x: t ? this.W - w - 6 : 6, y: this.H * 0.86 - WALL.h * u }; }
  private mid(t: number) { const g = this.geo(t); return { x: g.x + g.w / 2, y: g.y + (WALL.h * g.u) / 2 }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, floor = H * 0.8;
    // un couloir en perspective : deux murs qui fuient vers la porte du fond
    this.rect(0, 0, W, H, "#8fb8a6"); this.poly([0, H * 0.42, W * 0.38, H * 0.36, W * 0.62, H * 0.36, W, H * 0.42, W, floor, 0, floor], P.fonce); this.poly([0, floor, W * 0.38, H * 0.56, W * 0.62, H * 0.56, W, floor, W, H, 0, H], P.encre); this.poly([W * 0.18, H, W * 0.44, H * 0.56, W * 0.56, H * 0.56, W * 0.82, H], P.prune);
    this.rect(W * 0.42, H * 0.2, W * 0.16, H * 0.36, P.rouge); this.rect(W * 0.435, H * 0.23, W * 0.06, H * 0.14, P.jaune); this.rect(W * 0.505, H * 0.23, W * 0.06, H * 0.14, P.jaune);
    for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const x = s ? W - W * (0.02 + i * 0.12) : W * (0.02 + i * 0.12), k = 1 - i * 0.18; this.poly([x, H * (0.3 + i * 0.02), x + (s ? -1 : 1) * W * 0.09 * k, H * (0.31 + i * 0.02), x + (s ? -1 : 1) * W * 0.09 * k, H * (0.66 - i * 0.03), x, H * (0.69 - i * 0.03)], (i + s) % 2 ? P.jaune : P.rouge); }
    // drapeaux des sujets, un par manche
    const n = w.flags.length, step = Math.min(34, (W - 30) / n); this.flags = w.flags.map((f, i) => { const x = W / 2 + (i - (n - 1) / 2) * step, img = this.img(`drapeau-${f.side ?? "n"}`, x, 8, step / 74, 0.4, 0); if (f.side === null) img.setAlpha(i === w.round - 1 ? 1 : 0.45); return img; });
    const mine = this.m.me === null ? 0 : this.m.seats[this.m.me]!.team, pick = this.m.pick as { act?: string } | null;
    this.crew = new Map();
    for (const t of [0, 1] as const) {
      const g = this.geo(t), tall = Math.min(74 * Math.max(1, g.u * 0.95), H * 0.24), side = w.sides[t]!, left = Math.ceil((side.wall / w.wallMax) * WALL.n), team = this.m.seats.filter((s) => s.team === t);
      for (const [i, c] of this.row(team, g.y + 74 * g.u, tall, { from: g.x + 6, to: g.x + g.w - 6, max: W < 520 ? 4 : 7, pose: "face", team: true })) { c.img.setDepth(this.m.seats[i]!.me ? 210 : 200); this.crew.set(i, c); if (this.m.seats[i]!.me) this.tag(c.x, c.y - tall * 0.5, this.m.words.you, { size: tall > 90 ? 15 : 11, bg: P.jaune }).setDepth(215); }
      this.walls[t] = wallPieces(t).map((p, i) => this.img(`mur-${t}-${i}`, g.x + (t ? WALL.w - p.x - 60 : p.x) * g.u, g.y + p.y * g.u, g.u, 0, 0).setDepth(300 + i).setVisible(i < left));
      this.bar(g.x + 4, H * 0.9, g.w - 8, Math.max(13, H * 0.022), side.wall / w.wallMax, t ? P.jade : P.rouge, P.nuit); this.text(g.x + g.w / 2, H * 0.955, String(side.wall), W > 640 ? 22 : 15, P.blanc);
      const act = t === mine ? "protege" : "attaque"; if (!w.only || w.only === act) this.hot(g.x + g.w / 2, H * 0.6, g.w, H * 0.62, { act });
      if (pick?.act === act) this.aim(this.mid(t).x, this.mid(t).y, 104 * g.u + 20);
      this.m.picks.filter((x) => (x.choice as { act?: string }).act === act).slice(0, 5).forEach((x, i) => this.agent(this.m.seats[x.seat]!, this.mid(t).x - 34 + i * 18, H * 0.9, 28, "face", true).setDepth(420));
    }
    const label = this.m.subjects[w.subject] ?? w.subject; this.tag(W / 2, H * 0.165, label, { size: W < 520 ? 13 : 22, bg: P.jaune, max: W * 0.34 }).setDepth(430);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const after = next.world as ClassesView;
    for (const e of ev) if (e.k === "synchro") { const c = this.mid(e.t!); this.o.sound("cloche"); this.pop(c.x, c.y - 60, "x1,25", P.jaune, 22); }
    await Promise.all(ev.filter((e) => e.k === "assaut" || e.k === "bouclier" || e.k === "rate").map(async (e, i) => {
      await this.wait(Math.min(i, 11) * 110); const a = this.crew.get(e.s!)!, t = e.t!, foe = this.mid(1 - t); this.tweens.add({ targets: a.img, y: a.img.y - 10, duration: 100, yoyo: true });
      if (e.k === "assaut") await this.shoot(a, { x: foe.x + ((i * 43) % 70) - 35, y: foe.y + ((i * 29) % 40) - 20 }, { color: t ? "jade" : "rouge", ms: 420 });
      else if (e.k === "bouclier") { const c = this.mid(t); this.o.sound("papier"); const s = this.img(`drapeau-${t}`, c.x + ((i * 37) % 90) - 45, c.y, 0.5).setDepth(440); this.tweens.add({ targets: s, y: s.y - 24, alpha: 0, delay: 300, duration: 500 }); }
      else { this.o.sound("rate"); this.pop(a.x, a.y - 16, "x", P.rouge, 13); }
    }));
    for (const e of ev) {
      if (e.k === "renvoi") { const c = this.mid(e.t!); this.flash(P.blanc); this.pop(c.x, c.y - 40, `-${e.n}`, P.jaune, 20); await this.shoot(c, this.mid(1 - e.t!), { color: "blanc", ms: 300 }); }
      if (e.k === "mur") { const t = e.t as 0 | 1, c = this.mid(t), keep = Math.ceil((after.sides[t]!.wall / after.wallMax) * WALL.n); this.shake(4 + Math.min(12, e.n! / 3)); this.pop(c.x, c.y, `-${e.n}`, P.rouge, 26); const off = this.walls[t].filter((x, i) => i >= keep && x.visible); if (off.length) this.o.sound("brise"); await Promise.all(off.map((x, i) => this.move(x, { x: x.x + (t ? 1 : -1) * (30 + i * 22), y: this.H + 60, angle: (t ? 1 : -1) * 140 }, 520 + i * 60, "Quad.easeIn"))); }
      if (e.k === "drapeau") { const f = this.flags[this.w.round - 1]; if (f) { this.o.sound("tampon"); f.setTexture(`drapeau-${e.t}`).setAlpha(1).setDepth(860); const s = f.scale; f.setScale(s * 2.6); await this.move(f, { scale: s }, 320, "Back.easeOut"); } }
    }
    await this.wait(560);
  }
}
