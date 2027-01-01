import { TOOLS, type IleView } from "@p2/pedagogy/client";
import { BAG, BEAMS, FOOD, ISLAND, stageSvg, toolSvg } from "./decor2";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";

/** Opération Île : la carte de l'île en bandeau, l'étape en grand, le sac commun en bas. */
export class IslandScene extends SecondScene {
  private crew = new Map<number, Spot>(); private bagAt: Spot = { x: 0, y: 0 }; private faces = new Map<number, Phaser.GameObjects.Image>();
  private get w() { return this.m.world as IleView; }
  private get leg() { return this.w.legs[this.w.at]!; }
  protected override background() { return "#2d6f83"; }
  protected art(): Art { return { ...this.heads(), ile: ISLAND, sac: BAG, vivres: FOOD, faisceaux: BEAMS, ...Object.fromEntries(TOOLS.map((t) => [`outil-${t}`, toolSvg(t)])), ...Object.fromEntries(this.w.legs.map((l) => [`etape-${l.stage}`, stageSvg(l.stage)])) }; }
  private get u() { return Math.min(this.W / 400, this.H / 330, 1.9); }
  private path(k: number): Spot { return { x: this.W * (k ? 0.76 : 0.24), y: this.H * 0.56 }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, u = this.u, top = 54 * u, low = 58 * u, pick = this.m.pick as { pack?: number; path?: number; tool?: number; forage?: boolean } | null;
    if (w.packing) {
      // la table de préparation : un sac ouvert et cinq outils à prendre
      this.rect(0, 0, W, H, P.brique); for (let i = 0; i < 7; i++) this.rect(0, (H * i) / 7, W, 2, "#8a1d0f"); const sea = 66 * u; this.rect(0, 0, W, sea, P.jaune); this.img("ile", W / 2, sea, Math.min(W / 400, 1.5 * u), 0.5, 1); this.rect(0, sea, W, 4 * u, P.encre); this.img("sac", W / 2, H * 0.47, 0.95 * u).setDepth(60); this.bagAt = { x: W / 2, y: H * 0.47 };
      w.bag.forEach((t, i) => this.img(`outil-${t}`, W / 2 + (i - (w.bag.length - 1) / 2) * 34 * u, H * 0.35, 0.6 * u).setDepth(50));
      TOOLS.forEach((t, k) => { const x = W * (0.1 + 0.2 * k), y = H * 0.73, on = pick?.pack === k, use = w.legs.filter((l) => l.fits[0] === t).length > 0; this.quad(x - 31 * u, y - 30 * u, 62 * u, 62 * u, on ? P.rouge : use ? P.jaune : P.kraft, 3); this.img(`outil-${t}`, x, y, 0.86 * u).setDepth(90); this.tag(x, y + 38 * u, this.say(t), { size: Math.max(8.5, 10 * u), max: W * 0.19, bg: on ? P.rouge : P.blanc, fg: on ? P.blanc : P.encre }).setDepth(95); this.hot(x, y, W * 0.19, 88 * u, { pack: k }); if (on) this.aim(x, y, 60 * u); });
      this.crew = this.pack(this.m.seats.map((s) => s.i), W / 2, H - 17 * u, 32 * u, 8); for (const x of this.m.picks) { const k = (x.choice as { pack?: number }).pack; if (k !== undefined) this.head(x.seat, W * (0.1 + 0.2 * k) + 22 * u, H * 0.73 - 26 * u - (x.seat % 3) * 7 * u, 18 * u).setDepth(120); }
      return;
    }
    const leg = this.leg, back = this.img(`etape-${leg.stage}`, W / 2, top + (H - top - low) / 2, 1); back.setScale(Math.max(W / 400, (H - top - low) / 240) / this.res);
    if (w.at === w.legs.length - 1 && leg.done >= leg.need) this.img("faisceaux", back.x, back.y, 1).setScale(back.scale).setDepth(20);
    // la bande de l'île : où l'on en est
    this.rect(0, 0, W, top, P.nuit).setDepth(30); const is = Math.min(W / 410, 1.7 * u); this.rect(0, top - 22 * is, W, 22 * is, "#2d6f83").setDepth(30); this.img("ile", W / 2, top, is, 0.5, 1).setDepth(31);
    w.legs.forEach((l, i) => { const x = W * (0.12 + (0.72 * i) / (w.legs.length - 1)), y = top - 12 * u, now = i === w.at; this.add.circle(x, y, (now ? 9 : 6) * u, i < w.at || l.done >= l.need ? 0x0f7f68 : now ? 0xe4361f : 0xfff8e8).setStrokeStyle(2, 0x1d1420).setDepth(40); });
    for (let i = 0; i < Math.min(12, w.food); i++) this.img("vivres", (15 + i * 15) * u, 15 * u, 0.42 * u).setDepth(45).setAlpha(i === w.food - 1 ? 0.75 : 1); if (w.storm) this.tag(W - 44 * u, 15 * u, this.say("storm"), { size: Math.max(9, 11 * u), bg: P.rouge, fg: P.blanc }).setDepth(46);
    // l'obstacle : une corde qui se remplit
    const bw = W * 0.62; this.quad(W / 2 - bw / 2 - 5 * u, top + 5 * u, bw + 10 * u, 20 * u, P.blanc, 2); this.bar(W / 2 - bw / 2, top + 9 * u, bw, 12 * u, leg.done / leg.need, P.jade, P.encre); this.tag(W / 2, top + 38 * u, this.say(leg.stage), { size: Math.max(11, 14 * u), bg: P.encre, fg: P.blanc }).setDepth(200);
    leg.topics.forEach((t, k) => { const c = this.path(k), on = pick?.path === k; this.add.ellipse(c.x, c.y + 22 * u, 108 * u, 30 * u, on ? 0xe4361f : 0xffc61a, 0.9).setDepth(60); this.tag(c.x, c.y + 22 * u, this.sub(t.subject), { size: Math.max(10, 13 * u), max: W * 0.38, bg: on ? P.rouge : P.blanc, fg: on ? P.blanc : P.encre }).setDepth(210); this.hot(c.x, c.y, W * 0.44, 100 * u, { path: k }); if (on) this.aim(c.x, c.y - 16 * u, 62 * u); });
    this.crew = new Map(); const picks = new Map(this.m.picks.map((x) => [x.seat, x.choice as { path?: number }])); const side: number[][] = [[], []]; this.m.seats.forEach((s) => side[(picks.get(s.i)?.path ?? (s.me ? pick?.path : undefined) ?? s.i % 2) as 0 | 1]!.push(s.i)); side.forEach((l, k) => { for (const [i, c] of this.pack(l, this.path(k).x, this.path(k).y - 8 * u, 34 * u, 4, { depth: 220 })) this.crew.set(i, c); });
    this.faces = this.lastFaces;
    // le sac : ce qui sert ici est en couleur, le reste attend son étape
    this.rect(0, H - low, W, low, P.encre).setDepth(300); this.img("sac", 34 * u, H - low / 2 - 3 * u, 0.42 * u).setDepth(310); this.bagAt = { x: 34 * u, y: H - low / 2 };
    const step = Math.min(46 * u, (W - 150 * u) / Math.max(1, w.bag.length)); w.bag.forEach((t, i) => { const x = (90 + 0) * u + i * step, y = H - low / 2, ok = leg.fits.includes(t), k = TOOLS.indexOf(t), on = pick?.tool === k; if (ok) this.quad(x - 20 * u, y - 21 * u, 40 * u, 42 * u, on ? P.rouge : leg.fits[0] === t ? P.jaune : P.kraft, 2).setDepth(311); this.img(`outil-${t}`, x, y, 0.58 * u).setDepth(312).setAlpha(ok ? 1 : 0.4); if (ok) this.hot(x, y, 42 * u, low, { tool: k }); });
    const fx = W - 40 * u; this.quad(fx - 32 * u, H - low + 8 * u, 64 * u, low - 16 * u, pick?.forage ? P.rouge : leg.cache ? P.jade : P.prune, 3).setDepth(311); this.img("vivres", fx, H - low / 2, 0.66 * u).setDepth(312); this.hot(fx, H - low / 2, 70 * u, low, { forage: true });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, W = this.W, H = this.H, me = (s: number) => this.crew.get(s), to = next.world as IleView;
    await this.misses(ev, me);
    await this.each(ev.filter((e) => e.k === "sac" || e.k === "sac-plein"), async (e) => { const k = TOOLS.indexOf(e.x as (typeof TOOLS)[number]), i = this.img(`outil-${e.x}`, W * (0.1 + 0.2 * k), H * 0.73, 0.86 * u).setDepth(620); this.o.sound("papier"); await this.move(i, { x: this.bagAt.x, y: this.bagAt.y - 40 * u }, 300, "Quad.easeOut"); if (e.k === "sac") { await this.move(i, { y: this.bagAt.y, alpha: 0 }, 200); this.sign(e, this.bagAt.x, this.bagAt.y - 30 * u); } else await this.move(i, { y: H + 60, x: i.x + 90 * u, angle: 200 }, 360, "Quad.easeIn"); }, 220);
    await this.each(ev.filter((e) => e.k === "cache" || e.k === "vivres"), async (e) => { const c = me(e.s!)!, i = this.img(e.k === "cache" ? `outil-${e.x}` : "vivres", c.x, c.y, 0.9 * u).setDepth(620); this.o.sound("indice"); this.sign(e, c.x, c.y - 22 * u); await this.move(i, { x: this.bagAt.x, y: this.bagAt.y }, 460); i.destroy(); });
    await this.each(ev.filter((e) => e.k === "pas"), async (e) => { const c = me(e.s!)!, h = (this.faces.get(e.s!) ?? this.head(e.s!, c.x, c.y, 34 * u)).setDepth(500); this.o.sound("pas"); this.sign(e, c.x, c.y - 24 * u); await this.move(h, { y: c.y - 44 * u, x: c.x + (W / 2 - c.x) * 0.22, scale: h.scale * 0.8 }, 420, "Quad.easeOut"); });
    for (const e of ev.filter((x) => x.k === "outil")) { const i = this.img(`outil-${e.x}`, this.bagAt.x, this.bagAt.y, 0.7 * u).setDepth(630); await this.move(i, { x: W / 2, y: H * 0.44, angle: 360, scale: (2 * u) / this.res }, 420, "Back.easeOut"); this.o.sound("tampon"); this.shake(5); this.sign(e, W / 2, H * 0.36, "", P.jaune, 18); await this.wait(240); this.tweens.add({ targets: i, alpha: 0, duration: 200 }); }
    if (ev.some((e) => e.k === "cordees")) { this.o.sound("cloche"); const g = this.add.graphics().setDepth(480), a = this.path(0), b = this.path(1); g.lineStyle(6 * u, 0xd9b987); g.lineBetween(a.x, a.y, b.x, b.y); this.pop(W / 2, a.y - 10 * u, "+1", P.jade, 22); await this.wait(360); }
    if (ev.some((e) => e.k === "tempete")) { this.flash(P.blanc); this.shake(12); this.o.sound("brise"); for (let i = 0; i < 26; i++) { const r = this.rect((i * 97) % W, -30 - (i % 5) * 20, 2, 26 * u, P.blanc, 0.8).setDepth(700).setAngle(14); this.tweens.add({ targets: r, y: H + 30, x: r.x - 60, duration: 520, delay: (i % 7) * 60 }); } await this.wait(640); }
    if (ev.some((e) => e.k === "etape")) { this.o.sound("cloche"); this.flash(P.jaune); this.pop(W / 2, H * 0.4, "OK", P.jade, 34); await this.wait(420); }
    if (ev.some((e) => e.k === "allume")) { const b = this.img("faisceaux", W / 2, (54 * u + H - 58 * u) / 2, 1).setDepth(640), s = Math.max(W / 400, (H - 112 * u) / 240) / this.res; b.setScale(s * 0.1, s); this.o.sound("victoire"); await this.move(b, { scaleX: s }, 700, "Cubic.easeOut"); await this.wait(500); }
    if (to.food < this.w.food && !this.w.packing) { const v = this.img("vivres", (15 + (Math.min(12, this.w.food) - 1) * 15) * u, 15 * u, 0.5 * u).setDepth(700); await this.move(v, { y: -30, angle: 80 }, 260); }
    await this.wait(260);
  }
}
