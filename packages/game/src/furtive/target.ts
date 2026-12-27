import type { CibleView, DefensesView } from "@p2/pedagogy/client";
import { DUMMY, SPOT, dummyPart } from "./dummies";
import { GUARD_HAND, SHARD, SHIELD, TARGET_DISC, shapeSvg, shieldSvg } from "./decor";
import { PAPER as P } from "./paper";
import { FurtiveScene, type Art } from "./stage";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;
const PIECES = ["legs", "armL", "armR", "body", "hatch", "spring", "head"] as const;
/** Pièce qui tombe avec chaque point. */
const OF = ["head", "armL", "armR", "legs", "hatch"] as const;
const dummyArt = (kind: number): Art => Object.fromEntries(PIECES.map((p) => [`auto-${p}`, dummyPart(kind, p)]));

/** Gymnase de papier : mur jaune, cible d'affiche, plancher d'encre. */
abstract class Range extends FurtiveScene {
  protected parts = {} as Record<(typeof PIECES)[number], Img>;
  protected u = 1; protected cx = 0; protected top = 0;
  protected room(u: number, cx: number, top: number, floor: number) {
    this.u = u; this.cx = cx; this.top = top;
    const d = this.img("disque", cx, top + 170 * u, (this.H * 1.12) / 420); if (!this.o.reduced) this.tweens.add({ targets: d, angle: 360, duration: 90_000, repeat: -1 });
    this.poly([0, floor + 4, this.W, floor - 6, this.W, this.H, 0, this.H], P.encre); this.poly([0, floor + 4, this.W, floor - 6, this.W, floor, 0, floor + 10], P.prune);
  }
  protected at(i: number) { const [x, y] = SPOT[i]!; return { x: this.cx + (x - DUMMY.w / 2) * this.u, y: this.top + y * this.u }; }
  /** Chaque pièce pivote autour de son point faible : elle se balance et tombe pour de bon. */
  protected dummy(gone: (i: number) => boolean, open: boolean) {
    const pivot: Record<string, readonly [number, number]> = { head: [150, 104], armL: [84, 142], armR: [216, 142], legs: [150, 236], body: [150, 236], hatch: [150, 204], spring: [150, 204] };
    for (const p of PIECES) { const [x, y] = pivot[p]!; this.parts[p] = this.img(`auto-${p}`, this.cx + (x - DUMMY.w / 2) * this.u, this.top + y * this.u, this.u, x / DUMMY.w, y / DUMMY.h); }
    OF.forEach((p, i) => { if (gone(i)) this.parts[p].setVisible(false); });
    this.parts.spring.setVisible(open); this.parts.hatch.setVisible(!open && !gone(4));
    this.sway([this.parts.armL], { angle: 3, ms: 1300 }); this.sway([this.parts.armR], { angle: -3, ms: 1500 }); this.sway([this.parts.head], { angle: 2.2, ms: 1900 });
  }
  protected async fall(i: number) {
    const p = this.parts[OF[i]!], side = i === 1 ? -1 : 1; this.o.sound("brise"); this.shake(5); this.burst(this.at(i).x, this.at(i).y, "rouge", 1.1); p.setDepth(400); this.tweens.killTweensOf(p);
    await this.move(p, { x: p.x + side * 70, y: p.y - 26, angle: side * 40 }, 200, "Quad.easeOut"); await this.move(p, { y: this.H + 160, angle: side * 150 }, 380, "Quad.easeIn"); p.setVisible(false);
  }
}

export class TargetScene extends Range {
  private crew = new Map<number, { x: number; y: number; img: Img }>();
  private get w() { return this.m.world as CibleView; }
  protected art(): Art { return { ...dummyArt(this.w.kind), disque: TARGET_DISC, main: GUARD_HAND }; }
  protected override background() { return this.w.angry ? P.ocre : P.jaune; }
  protected draw() {
    const w = this.w, h = this.H, agents = Math.min(this.W > 640 ? 140 : 96, h * 0.27), u = Math.min((h - agents * 0.62 - 34) / 330, (this.W * 0.72) / 300);
    this.room(u, this.W / 2, 34, 34 + 318 * u); this.dummy((i) => w.points[i]!.broken, w.open);
    if (w.angry) this.sway(this.parts.body, { angle: 0.7, ms: 90 });
    // vie de l'automate : une bande de papier au bord du mur
    this.bar(14, 12, this.W - 28, 14, w.hp / w.max, P.rouge); for (let i = 1; i < 4; i++) this.rect(14 + ((this.W - 28) * i) / 4, 12, 2, 14, P.encre);
    const pick = this.m.pick as { at?: number } | null, tiny = this.W < 520;
    w.points.forEach((p, i) => {
      if (p.broken) return; const c = this.at(i), off = [[78, -22], [-6, 58], [6, 58], [74, -6], [0, 44]][i]!, tx = Math.max(44, Math.min(this.W - 44, c.x + off[0]! * u * 1.1)), ty = c.y + off[1]! * u * 1.05;
      if (p.guarded) { const g = this.img("main", c.x, c.y + 10 * u, 0.62 * u + 0.12).setDepth(300); this.sway(g, { angle: 5, ms: 800 }); }
      if (!p.locked) { this.tag(tx, ty, this.m.subjects[p.subject] ?? p.subject, { size: tiny ? 11 : this.W > 640 ? 17 : 13, max: tiny ? 82 : 170, bg: pick?.at === i ? P.rouge : P.blanc, fg: pick?.at === i ? P.blanc : P.encre }).setDepth(600); if (i !== 4) this.bar(tx - 24, ty + (this.W > 640 ? 15 : 11), 48, 7, p.hp / p.max, P.jaune); }
      if (pick?.at === i) this.aim(c.x, c.y, 84 * u + 12);
      const friends = this.m.picks.filter((x) => (x.choice as { at?: number } | null)?.at === i); friends.slice(0, 4).forEach((x, k) => { const s = this.m.seats[x.seat]; if (s) this.agent(s, tx - 30 + k * 17, ty - 8, 26, "face").setDepth(610); });
      if (!p.locked) this.hot(c.x, c.y, Math.max(62, 78 * u), Math.max(62, 82 * u), { at: i });
    });
    this.crew = this.row(this.m.seats, h + 14, agents);
    w.agents.forEach((a, i) => { const c = this.crew.get(i)!; if (a.down) c.img.setAlpha(0.45).setAngle(-70).setY(h + 40); else for (let k = 0; k < a.cover; k++) this.rect(c.x - 13 + k * 10, h - 9, 8, 6, P.jaune).setDepth(530); if (a.aim) this.img("etoile", c.x + 20, h - 52, 0.42).setDepth(540); });
  }
  protected override poses() { return [{ pose: "dos" as const, team: false }, { pose: "face" as const, team: false }]; }
  protected async tell(ev: SceneEvent[]) {
    const from = (s: number) => this.crew.get(s) ?? { x: this.W / 2, y: this.H, img: null as unknown as Img };
    for (const e of ev.filter((x) => x.k === "retour" || x.k === "abri" || x.k === "abri-rate")) { const c = from(e.s!); this.pop(c.x, c.y - 10, e.k === "abri" ? "+1" : e.k === "retour" ? "!" : "x", e.k === "abri-rate" ? P.rouge : P.jade, 15); }
    const shots = ev.filter((x) => x.k === "touche" || x.k === "rate" || x.k === "riposte");
    await Promise.all(shots.map(async (e, i) => {
      await this.wait(Math.min(i, 9) * 130); const a = from(e.s!), c = this.at(e.t!), good = e.k === "touche", j = ((i * 37) % 30) - 15; a.img?.setY(a.img.y);
      this.tweens.add({ targets: a.img, y: a.img.y - 12, duration: 110, yoyo: true });
      await this.shoot(a, { x: c.x + (good ? j : j * 4), y: c.y + (good ? j / 2 : -30) }, { good });
      if (good) { this.pop(c.x + j, c.y - 16, String(e.n), P.encre, 17); const body = [this.parts.body, this.parts.hatch, this.parts.spring]; this.tweens.add({ targets: body, x: `+=${j > 0 ? 4 : -4}`, duration: 50, yoyo: true }); }
      if (e.k === "riposte") { await this.shoot(c, { x: a.x, y: a.y + 10 }, { color: "rouge", ms: 260 }); this.shake(4); }
    }));
    for (const e of ev) {
      if (e.k === "groupe") { const c = this.at(e.t!); this.pop(c.x, c.y - 40, `x${e.n}`, P.jaune, 24); this.flash(P.blanc); await this.wait(200); }
      if (e.k === "a-terre") { const a = from(e.s!); await this.move(a.img, { angle: -70, y: this.H + 40, alpha: 0.5 }, 260); }
      if (e.k === "brise") await this.fall(e.t!);
      if (e.k === "ressort") { this.o.sound("ressort"); await this.move(this.parts.hatch, { angle: 100, y: this.H + 60 }, 460, "Quad.easeIn"); this.parts.spring.setVisible(true); await this.wait(250); }
      if (e.k === "colere") { this.flash(P.rouge); this.shake(12); await this.wait(420); }
      if (e.k === "fin") { this.o.sound("brise"); this.shake(14); for (let i = 0; i < 5; i++) { this.burst(this.cx + ((i * 61) % 130) - 65, this.top + 60 * this.u + ((i * 47) % 190) * this.u, i % 2 ? "rouge" : "encre", 1.3); await this.wait(90); } await this.move(PIECES.map((p) => this.parts[p]), { angle: 82, y: this.H + 30, x: `+=60` }, 620, "Bounce.easeOut"); }
    }
    await this.wait(520);
  }
}

export class ShieldsScene extends Range {
  private crew = new Map<number, { x: number; y: number; img: Img }>(); private plates: Img[] = []; private su = 1;
  private get w() { return this.m.world as DefensesView; }
  protected art(): Art { return { ...dummyArt(this.w.kind), disque: TARGET_DISC, eclat: SHARD, ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`bouclier-${i}`, shieldSvg(i)])), ...Object.fromEntries((["ranger", "ordonner", "regler", "calculer", "construire"] as const).map((s) => [`forme-${s}`, shapeSvg(s)])) }; }
  protected override poses() { return [{ pose: "dos" as const, team: false }, { pose: "face" as const, team: false }]; }
  private place(i: number) {
    const n = this.w.shields.length, back = n > 3 ? 2 : 0, front = n - back, inBack = i >= front, k = inBack ? i - front : i, c = inBack ? back : front, wide = Math.min(this.W, 760), x0 = (this.W - wide) / 2;
    return { x: x0 + (inBack ? wide * (0.5 + (k - (c - 1) / 2) * 0.46) : wide * (0.5 + (k - (c - 1) / 2) * 0.325)), y: this.H * (inBack ? 0.33 : 0.6), back: inBack };
  }
  protected draw() {
    const w = this.w, h = this.H, agents = Math.min(this.W > 640 ? 124 : 84, h * 0.22), u = Math.min((h * 0.86) / 330, 1.1); this.su = Math.min((h * 0.4) / SHIELD.h, (Math.min(this.W, 760) * 0.29) / SHIELD.w);
    this.room(u, this.W / 2, 4, h * 0.82); this.dummy(() => false, w.core); if (!w.core) this.rect(0, 0, this.W, h * 0.8, P.jaune, 0.35);
    const pick = this.m.pick as { at?: number; core?: boolean } | null; this.plates = [];
    [...w.shields.keys()].sort((a, b) => Number(this.place(b).back) - Number(this.place(a).back)).forEach((i) => {
      const s = w.shields[i]!, p = this.place(i), d = p.back ? 200 : 300, U = this.su * (p.back ? 0.86 : 1);
      if (s.owner !== null) { const who = this.m.seats[s.owner]; if (who && !w.core) { this.img("eclat", p.x + 18, p.y + 26 * U, U).setDepth(d); this.agent(who, p.x - 10, p.y + 46 * U, 54 * U, "face").setDepth(d + 1); } this.plates[i] = this.img(`bouclier-${i}`, p.x, p.y, U).setVisible(false); return; }
      const plate = this.img(`bouclier-${i}`, p.x, p.y, U).setDepth(d); this.plates[i] = plate;
      if (s.shape) this.img(`forme-${s.shape}`, p.x, p.y - 26 * U, 0.86 * U).setDepth(d + 1); else this.text(p.x, p.y - 26 * U, "?", 44 * U, P.blanc).setDepth(d + 1);
      if (s.next) this.img(`forme-${s.next}`, p.x + 42 * U, p.y - 4 * U, 0.4 * U).setDepth(d + 2);
      this.tag(p.x, p.y + 17 * U, this.m.subjects[s.subject] ?? s.subject, { size: this.W < 520 ? 11 : this.W > 640 ? 16 : 13, max: 96 * U, bg: pick?.at === i ? P.jaune : P.blanc }).setDepth(d + 3); this.bar(p.x - 34 * U, p.y + 33 * U, 68 * U, 8, s.hp / s.max, P.jaune);
      (this.children.list.slice(-2) as unknown as { setDepth(n: number): void }[]).forEach((x) => x.setDepth(d + 2));
      if (s.mine) this.pop2(p.x - 40 * U, p.y - 48 * U, String(s.mine), d + 3);
      if (pick?.at === i) this.aim(p.x, p.y - 26 * U, 92 * U);
      this.hot(p.x, p.y, 110 * U, 140 * U, { at: i });
    });
    if (w.core) { const c = this.at(4); this.aim(c.x, c.y, 96 * u); this.hot(this.W / 2, h * 0.42, this.W * 0.7, h * 0.7, { core: true }); }
    this.crew = this.row(this.m.seats, h + 12, agents); w.agents.forEach((a, i) => { const c = this.crew.get(i)!; for (let k = 0; k < a.shards; k++) this.img("eclat", c.x - 14 + k * 11, h - 12, 0.32).setDepth(540); for (let k = 0; k < a.study; k++) this.img("etoile", c.x + 18, h - 48 - k * 15, 0.36).setDepth(540); });
  }
  private pop2(x: number, y: number, t: string, d: number) { this.tag(x, y, t, { size: 12, bg: P.encre, fg: P.jaune }).setDepth(d); }
  protected async tell(ev: SceneEvent[]) {
    const from = (s: number) => this.crew.get(s)!;
    for (const e of ev) if (e.k === "observe" || e.k === "observe-rate") { const c = from(e.s!); this.pop(c.x, c.y - 12, e.k === "observe" ? "+" : "x", e.k === "observe" ? P.jade : P.rouge, 16); }
    await Promise.all(ev.filter((x) => x.k === "perce" || x.k === "ricochet").map(async (e, i) => {
      await this.wait(Math.min(i, 9) * 120); const a = from(e.s!), p = this.place(e.t!), j = ((i * 41) % 36) - 18, good = e.k === "perce"; this.tweens.add({ targets: a.img, y: a.img.y - 10, duration: 100, yoyo: true });
      await this.shoot(a, { x: p.x + j, y: p.y + j / 3 }, { good, color: good ? "blanc" : "encre" });
      if (good) { this.pop(p.x + j, p.y - 24, String(e.n), P.encre, 17); this.tweens.add({ targets: this.plates[e.t!], angle: j > 0 ? 5 : -5, duration: 60, yoyo: true }); } else { this.o.sound("rate"); await this.shoot(p, { x: a.x + j * 3, y: this.H + 20 }, { good: false, ms: 220 }); }
    }));
    for (const e of ev) {
      if (e.k === "eclat") { const pl = this.plates[e.t!]!, a = from(e.s!); this.o.sound("brise"); this.shake(7); pl.setDepth(640); await this.move(pl, { angle: 95, y: this.H * 0.86, alpha: 0.9 }, 420, "Bounce.easeOut"); const s = this.img("eclat", pl.x, pl.y - 30, 1).setDepth(700); await this.move(s, { x: a.x, y: a.y, angle: 360, scale: s.scale * 0.5 }, 420); this.pop(a.x, a.y - 14, "+", P.jaune, 18); }
      if (e.k === "coeur-ouvert") { this.o.sound("ressort"); this.flash(P.blanc); this.parts.hatch.setVisible(false); this.parts.spring.setVisible(true); await this.wait(420); }
      if (e.k === "coeur" || e.k === "coeur-rate") { const c = this.at(4); await this.shoot(from(e.s!), { x: c.x + ((e.s! * 13) % 30) - 15, y: c.y }, { good: e.k === "coeur", color: e.k === "coeur" ? "rouge" : "encre" }); if (e.k === "coeur") { this.pop(c.x, c.y - 30, String(e.n), P.jaune, 26); this.shake(12); } }
    }
    if (ev.some((e) => e.k === "coeur")) await this.move(PIECES.map((p) => this.parts[p]), { angle: 80, y: this.H + 20 }, 600, "Bounce.easeOut");
    await this.wait(480);
  }
}
export type { SceneModel };
