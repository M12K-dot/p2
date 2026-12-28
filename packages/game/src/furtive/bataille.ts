import { ACTS, FRONTS, type BatailleChoice, type BatailleView } from "@p2/pedagogy/client";
import { GYM, MEGAPHONE, FRONTLINE } from "./decor2";
import { ROOM_ART } from "./decor";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";

type Img = Phaser.GameObjects.Image;
/** Du toit à la cour : l'ordre où l'école se lit de haut en bas. */
const FLOORS = [4, 3, 2, 1, 0] as const;
const room = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="112" viewBox="0 0 150 112">${body}</svg>`;

/** Bataille Générale : l'école en coupe, cinq étages, et sur chacun une ligne que deux camps se disputent. */
export class FrontsScene extends SecondScene {
  private crew = new Map<number, Spot>(); private lines: { img: Img; zone: Phaser.GameObjects.Rectangle }[] = [];
  private get w() { return this.m.world as BatailleView; }
  protected override background() { return P.jaune; }
  protected art(): Art { return { ...this.heads(true), ligne: FRONTLINE, porte: MEGAPHONE, "lieu-0": room(ROOM_ART.cour), "lieu-1": room(ROOM_ART.cantine), "lieu-2": room(GYM), "lieu-3": room(ROOM_ART.bibliotheque), "lieu-4": room(ROOM_ART.toit) }; }
  private get u() { return Math.min(this.W / 390, this.H / 330, 1.9); }
  private get top() { return 30 * this.u; }
  private get fh() { return (this.H - this.top - 6 * this.u) / 5; }
  private get span() { return { a: 74 * this.u, b: this.W - 12 * this.u }; }
  private floorY(f: number) { return this.top + FLOORS.indexOf(f as 0) * this.fh; }
  /** Où tombe la ligne : -3 au bord du camp rouge, 3 au bord du camp vert. */
  private lineX(line: number) { const { a, b } = this.span, pad = 16 * this.u; return b - pad - ((line + 3) / 6) * (b - a - 2 * pad); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, u = this.u, { a, b } = this.span, pick = this.m.pick as BatailleChoice | null; this.crew = new Map(); this.lines = []; void H;
    this.rect(0, 0, W, H, P.jaune); for (let i = 0; i < 9; i++) this.poly([W / 2, H, W * (i / 9), 0, W * ((i + 0.5) / 9), 0], P.ocre, 0.6); this.rect(a - 5 * u, this.top - 3 * u, b - a + 10 * u, this.fh * 5 + 6 * u, P.encre);
    // les fronts pris, et combien il en faut
    [0, 1].forEach((t) => { for (let i = 0; i < w.sweep; i++) { const x = t ? W - 18 * u - i * 21 * u : 18 * u + i * 21 * u; this.quad(x - 9 * u, 6 * u, 18 * u, 18 * u, i < w.held[t]! ? (t ? P.jade : P.rouge) : "#caa02a", 2); if (i < w.held[t]!) this.img("etoile", x, 15 * u, 0.32 * u); } });
    const people = new Map(this.m.picks.map((x) => [x.seat, x.choice as BatailleChoice])); if (this.m.me !== null && pick) people.set(this.m.me, pick);
    for (const f of FLOORS) {
      const y = this.floorY(f), h = this.fh - 4 * u, x = w.fronts[f]!, blind = x.line === null, line = x.line ?? x.stale ?? 0, lx = this.lineX(line), on = pick?.at === f, bg = this.img(`lieu-${f}`, (a + b) / 2, y + h / 2, 1).setDepth(10), tex = this.textures.get(`lieu-${f}`).getSourceImage(), fw = tex.width, vis = (fw * h) / (b - a), oy = (tex.height - vis) * 0.52;
      bg.setCrop(0, oy, fw, vis); const s = (b - a) / fw; bg.setScale(s).setY(y + h / 2 + (tex.height / 2 - oy - vis / 2) * s); if (blind) bg.setTint(0x55485a);
      const red = this.rect(a, y, lx - a, h, P.rouge, blind ? 0.22 : 0.42).setDepth(20); this.rect(a, y, b - a, h, P.jade, blind ? 0.16 : 0.34).setDepth(19); const front = this.img("ligne", lx, y + h / 2, h / 64).setDepth(60).setAlpha(blind ? 0.45 : 1); this.lines[f] = { img: front, zone: red };
      for (let i = -2; i <= 2; i++) this.rect(this.lineX(i) - 1, y + h - 5 * u, 2, 5 * u, P.blanc, 0.8).setDepth(30); this.rect(a, y + h, b - a, 4 * u, P.encre).setDepth(31);
      this.quad(3 * u, y + 1, 66 * u, h, on ? P.rouge : P.blanc, 3).setDepth(40); this.text(36 * u, y + h * 0.31, this.say(FRONTS[f]!), 10.5 * u, on ? P.blanc : P.encre, { w: 61 * u }).setDepth(41); this.text(36 * u, y + h * 0.7, this.sub(x.subject), 11.5 * u, on ? P.jaune : P.brique, { w: 61 * u }).setDepth(41);
      if (blind) this.tag((a + b) / 2, y + h / 2, `? ${this.say("old")} ${w.round - x.age}`, { size: 10 * u, bg: P.encre, fg: P.blanc }).setDepth(70);
      const mine = [...people].filter(([, c]) => c.at === f).map(([i]) => i); if (mine.length) for (const [i, c] of this.pack(mine, (w.team ?? 0) ? Math.min(b - 34 * u, lx + 44 * u) : Math.max(a + 34 * u, lx - 44 * u), y + h / 2, h * 0.68, 4, { team: true, depth: 100 })) this.crew.set(i, c);
      if (on) { const px = (w.team ?? 0) ? a + 62 * u : b - 62 * u; void px; }
      this.hot(W / 2, y + h / 2, W, this.fh, { at: f, act: pick?.act ?? ACTS[0] });
    }
    // pas de camp visible sans choix : on montre au moins qui est avec soi
    for (const s of this.m.seats) if (!this.crew.has(s.i)) { const f = s.i % 5; this.crew.set(s.i, { x: s.team ? b - 16 * u : a + 16 * u, y: this.floorY(f) + this.fh / 2 }); }
    if (!people.size) this.muster();
  }
  /** Avant les ordres : les deux camps attendent aux bords de l'école. */
  private muster() { const u = this.u, { a, b } = this.span; for (const t of [0, 1]) { const list = this.m.seats.filter((s) => s.team === t).map((s) => s.i), by: number[][] = [[], [], [], [], []]; list.forEach((i, k) => by[k % 5]!.push(i)); by.forEach((l, k) => { if (l.length) for (const [i, c] of this.pack(l, t ? b - 6 * u : a + 6 * u, this.floorY(FLOORS[k]!) + this.fh / 2, this.fh * 0.56, 3, { team: true, depth: 100, ox: t ? 1 : 0 })) this.crew.set(i, c); }); } }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, w = this.w, to = next.world as BatailleView, h = this.fh, side = (s: number) => this.m.seats[s]!.team, moved = new Map<number, Spot>(), { a, b } = this.span;
    const acts = ev.filter((e) => ["rate", "pousse", "tient", "rallie"].includes(e.k)); const heads = new Map<number, Img>();
    for (const [i, f] of this.lastFaces) if (f.active) heads.set(i, f);
    // chacun court à son front ; ceux dont on ne sait rien ne bougent pas
    this.o.sound("pas"); await Promise.all(acts.map((e) => { const same = acts.filter((x) => x.t === e.t && side(x.s!) === side(e.s!)), k = same.indexOf(e), lx = this.lineX(w.fronts[e.t!]!.line ?? w.fronts[e.t!]!.stale ?? 0), t = side(e.s!), gap = Math.min(24 * u, (Math.abs(lx - (t ? b : a)) - 18 * u) / Math.max(1, same.length)), x = lx + (t ? 1 : -1) * (24 * u + k * Math.max(5 * u, gap)), y = this.floorY(e.t!) + h * 0.48, c = this.crew.get(e.s!)!; moved.set(e.s!, { x, y }); let f = heads.get(e.s!); if (!f) { f = this.head(e.s!, c.x, c.y, h * 0.6, true).setDepth(100 + k); heads.set(e.s!, f); } return this.move(f, { x, y }, 420); }));
    await this.misses(acts, (s) => moved.get(s));
    const small = acts.length > 14;
    await this.each(ev.filter((e) => e.k === "rallie"), async (e) => { const c = moved.get(e.s!)!, m = this.img("porte", c.x, c.y - 4 * u, 0.62 * u).setDepth(300).setFlipX(side(e.s!) === 1); this.o.sound("cloche"); if (!small) this.sign(e, c.x, c.y - 12 * u); await this.move(m, { angle: 14 }, 120); await this.move(m, { angle: -10 }, 120); }, 120);
    await this.each(ev.filter((e) => e.k === "tient"), async (e) => { const c = moved.get(e.s!)!; this.o.sound("tampon"); const s = this.quad(-4 * u, -h * 0.36, 8 * u, h * 0.72, side(e.s!) ? P.fonce : P.brique, 2).setDepth(290); s.setPosition(c.x + (side(e.s!) ? -13 : 13) * u, c.y - 20 * u); if (!small) this.sign(e, c.x, c.y - 10 * u, "", side(e.s!) ? P.jade : P.rouge); await this.move(s, { y: c.y }, 200, "Bounce.easeOut"); }, 90);
    await this.each(ev.filter((e) => e.k === "pousse"), async (e) => { const c = moved.get(e.s!)!, f = heads.get(e.s!)!; if (!small) this.sign(e, c.x, c.y - 10 * u, "", side(e.s!) ? P.jade : P.rouge); this.o.sound("tir"); await this.move(f, { x: c.x + (side(e.s!) ? -13 : 13) * u }, 130, "Quad.easeIn"); await this.move(f, { x: c.x }, 200); }, 100);
    await Promise.all(ev.filter((e) => e.k === "bloc").map(async (e) => { const l = this.lines[e.t!]!; this.o.sound("ressort"); await this.move(l.img, { angle: 9 }, 70); await this.move(l.img, { angle: -9 }, 90); await this.move(l.img, { angle: 0 }, 70); }));
    await this.each(ev.filter((e) => e.k === "ligne"), async (e) => { const l = this.lines[e.t!]!, was = w.fronts[e.t!]!.line, x = this.lineX(to.fronts[e.t!]!.line ?? (was ?? 0) + e.n!); this.o.sound("papier"); await Promise.all([this.move(l.img, { x }, 460, "Back.easeOut"), this.move(l.zone, { scaleX: Math.max(0.01, (x - a) / l.zone.width) }, 460, "Back.easeOut")]); }, 200);
    await this.each(ev.filter((e) => e.k === "pris"), async (e) => { const y = this.floorY(e.t!) + h / 2; this.o.sound("victoire"); const s = this.img("etoile", (a + b) / 2, y, 2 * u).setDepth(500); this.pop((a + b) / 2 + 40 * u, y + 8 * u, this.say(FRONTS[e.t!]!), e.o ? P.jade : P.rouge, 15 * u); await this.move(s, { scale: (0.7 * u) / this.res, angle: 72 }, 300, "Quad.easeIn"); this.shake(6); await this.wait(260); }, 260);
    for (const e of ev.filter((x) => x.k === "deferlante")) { const c = e.t ? P.jade : P.rouge; this.o.sound("victoire"); const r = this.rect(e.t ? this.W : 0, 0, 4, this.H, c, 0.7).setOrigin(e.t ? 1 : 0, 0).setDepth(780); await this.move(r, { scaleX: this.W / 4 }, 620, "Quad.easeIn"); this.shake(12); await this.wait(420); }
    if (ev.some((e) => e.k === "cloche")) { this.o.sound("cloche"); this.shake(6); await this.wait(560); }
    if (ev.some((e) => e.k === "matieres")) { this.o.sound("papier"); for (const f of FLOORS) { const p = this.quad(3 * u, this.floorY(f), 66 * u, h - 4 * u, P.jaune, 3).setDepth(600); void this.move(p, { x: -90 * u }, 300 + f * 60); } await this.wait(520); }
    await this.wait(240);
  }
}
