import { SHOPS, type TraitreView } from "@p2/pedagogy/client";
import { BALLOT, PIECE_KO, PIECE_OK, benchSvg, gliderSvg } from "./decor2";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";

/** Élève Traître : la nuit sur le toit, un planeur qui prend forme, trois établis ; puis l'assemblée en cercle. */
export class GliderScene extends SecondScene {
  private crew = new Map<number, Spot>(); private ship!: Phaser.GameObjects.Container;
  private get w() { return this.m.world as TraitreView; }
  private get last() { return this.w.pages.at(-1); }
  protected override background() { return P.nuit; }
  protected art(): Art { return { ...this.heads(), bulletin: BALLOT, "piece-ok": PIECE_OK, "piece-ko": PIECE_KO, ...Object.fromEntries(SHOPS.flatMap((s) => [[`plan-${s}`, gliderSvg(s, true)], [`fait-${s}`, gliderSvg(s)], [`etabli-${s}`, benchSvg(s)]])) }; }
  private get u() { return Math.min(this.W / 390, this.H / 330, 1.9); }
  private bench(k: number): Spot { return { x: this.W * (0.5 + (k - 1) * 0.325), y: this.H * 0.71 }; }
  private night(high = false) {
    const W = this.W, H = this.H, u = this.u, floor = H * (high ? 0.86 : 0.6);
    this.rect(0, 0, W, H, "#1b2350"); this.add.circle(W * 0.86, 44 * u, 25 * u, 0xfff8e8); this.add.circle(W * 0.86 + 9 * u, 39 * u, 21 * u, 0x1b2350); for (let i = 0; i < 22; i++) this.rect((i * 83 + 17) % W, ((i * 47) % (H * 0.42)) + 4, i % 5 ? 2 : 3.5, i % 5 ? 2 : 3.5, P.blanc, 0.8);
    for (let i = 0; i < 9; i++) { const h = (28 + ((i * 37) % 44)) * u, x = (W / 9) * i; this.rect(x, floor - h, W / 9 + 1, h, i % 2 ? "#141a3d" : "#10152f"); for (let j = 0; j < 4; j++) if ((i * 5 + j * 3) % 4) this.rect(x + (6 + (j % 2) * 16) * u, floor - h + (7 + Math.floor(j / 2) * 15) * u, 7 * u, 8 * u, P.jaune, 0.75); }
    this.rect(0, floor, W, H - floor, P.prune); this.rect(0, floor, W, 5 * u, P.brique); for (let i = 1; i < 5; i++) this.rect(0, floor + ((H - floor) * i) / 5, W, 1.5, "#2c1a32");
  }
  protected draw() { if (this.w.vote) this.council(); else this.roof(); }
  private roof() {
    const w = this.w, W = this.W, H = this.H, u = this.u, pick = this.m.pick as { at?: number; watch?: number; sab?: true } | null; this.night();
    // le planeur : la silhouette vide, puis chaque part qui se remplit
    const gx = W * 0.44, gy = H * 0.31, each = w.need / 3; this.ship = this.add.container(gx, gy).setDepth(60);
    SHOPS.forEach((s, k) => { const part = Math.min(1, w.shops[k]!.pieces / each), g = this.img(`plan-${s}`, 0, 0, 0.82 * u), f = this.img(`fait-${s}`, 0, 0, 0.82 * u); f.setCrop(0, f.height * (1 - part), f.width, f.height * part); this.ship.add([g, f]); }); this.sway(this.ship, { y: `+=${3 * u}`, ms: 2200 });
    const bw = W * 0.5, bx = 12 * u, by = 12 * u; this.bar(bx, by, bw, 14 * u, w.total / w.need, P.jaune, P.encre); for (let i = 1; i < w.need; i++) this.rect(bx + (bw * i) / w.need, by, 1.5, 14 * u, "#1b2350"); this.tag(bx + bw + 26 * u, by + 7 * u, `${w.total}/${w.need}`, { size: 13 * u, bg: P.jaune }).setDepth(80);
    const seen = new Map(this.m.picks.map((x) => [x.seat, (x.choice as { at?: number }).at])), before = this.last, where: number[][] = [[], [], []], loose: number[] = []; void seen;
    this.m.seats.forEach((s) => { const k = before ? before.shops.findIndex((x) => x.who.includes(s.i)) : -1, mine = s.me ? pick?.at ?? pick?.watch : undefined; if (typeof mine === "number") where[mine]!.push(s.i); else if (k >= 0) where[k]!.push(s.i); else loose.push(s.i); }); if (loose.length) loose.forEach((i, j) => where[j % 3]!.push(i)); this.crew = new Map();
    SHOPS.forEach((s, k) => {
      const c = this.bench(k), on = pick?.at === k || pick?.watch === k, hue = on ? (pick?.sab ? P.encre : P.rouge) : P.blanc, page = before?.shops[k];
      this.add.ellipse(c.x, c.y + 20 * u, 122 * u, 34 * u, on ? 0xe4361f : 0x1d1420, on ? 0.9 : 0.5).setDepth(90); this.img(`etabli-${s}`, c.x, c.y, 0.74 * u).setDepth(100);
      this.tag(c.x, c.y + 36 * u, this.sub(w.shops[k]!.subject), { size: Math.max(10, 12 * u), max: W * 0.29, bg: hue, fg: on ? P.blanc : P.encre }).setDepth(300);
      if (page && page.placed + page.broken) { const list = [...Array(page.placed).fill("piece-ok"), ...Array(page.broken).fill("piece-ko")] as string[], gap = Math.min(17 * u, (W * 0.28) / list.length); list.forEach((p, j) => this.img(p, c.x + (j - (list.length - 1) / 2) * gap, c.y - 42 * u, 0.44 * u).setDepth(290 + j)); }
      for (const [i, p] of this.pack(where[k]!, c.x, H - 24 * u, 31 * u, 5, { depth: 400 })) this.crew.set(i, p);
      this.hot(c.x, c.y + 10 * u, W * 0.32, H * 0.5, { at: k }); if (on) this.aim(c.x, c.y - 2 * u, 60 * u);
    });
    for (const [i, a] of w.agents.entries()) { const c = this.crew.get(i)!; if (a.caught) this.img("piece-ko", c.x + 9 * u, c.y - 15 * u, 0.4 * u).setDepth(470); else if (a.cleared) this.img("piece-ok", c.x + 9 * u, c.y - 15 * u, 0.36 * u).setDepth(470); if (w.mates.includes(i)) this.tag(c.x, c.y + 17 * u, this.say("mate"), { size: 9 * u, bg: P.rouge, fg: P.blanc }).setDepth(471); }
  }
  /** L'assemblée : tout le monde en demi-cercle, une urne au milieu, le doute sur chacun. */
  private council() {
    const w = this.w, W = this.W, H = this.H, u = this.u, pick = this.m.pick as { vote?: number; blank?: true } | null; this.night(true);
    this.poly([W * 0.5 - 34 * u, 0, W * 0.5 + 34 * u, 0, W * 0.98, H * 0.92, W * 0.02, H * 0.92], P.jaune, 0.16); this.ribbon(this.say("ballot"), { y: 17 * u });
    const list = this.m.seats, n = list.length, cols = n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), gy = (H * 0.7) / rows, size = Math.min(gy * 0.62, (W / cols) * 0.6, 74 * u); this.crew = new Map();
    list.forEach((s, i) => {
      const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - cols * r : cols, x = W / 2 + ((i % cols) - (inRow - 1) / 2) * (W / cols) * 0.96, y = 38 * u + gy * (r + 0.42), a = w.agents[i]!, on = pick?.vote === i, shut = a.caught || a.cleared || s.me;
      const trace = w.pages.reduce((t, p) => t + p.shops.reduce((q, x2) => q + (x2.who.includes(i) && x2.broken ? 1 : 0), 0), 0);
      this.quad(x - size * 0.62, y - size * 0.56, size * 1.24, size * 1.12, on ? P.rouge : a.caught ? P.brique : a.cleared ? P.jade : s.me ? P.jaune : P.kraft, 4).setDepth(200); this.head(i, x, y + size * 0.02, size * 0.98).setDepth(210).setAlpha(a.caught ? 0.7 : 1); this.crew.set(i, { x, y });
      this.tag(x, y + size * 0.58, a.caught ? this.say("caught") : a.cleared ? this.say("cleared") : this.name(i), { size: Math.max(9.5, 11.5 * u), max: W / cols - 8, bg: on ? P.rouge : P.blanc, fg: on ? P.blanc : P.encre }).setDepth(230);
      // combien de fois on l'a vu là où des pièces ont cassé
      for (let j = 0; j < Math.min(5, trace); j++) this.img("piece-ko", x + size * 0.55, y - size * 0.42 + j * 12 * u, 0.36 * u).setDepth(240 + j);
      if (!shut) this.hot(x, y, (W / cols) * 0.94, gy, { vote: i }); if (on) this.aim(x, y, size * 1.05);
    });
    const bx = W / 2, by = H - 24 * u; this.quad(bx - 58 * u, by - 17 * u, 116 * u, 34 * u, pick?.blank ? P.rouge : P.encre, 4).setDepth(250); this.img("bulletin", bx - 42 * u, by, 0.6 * u).setDepth(251); this.text(bx + 14 * u, by, this.say("blank"), 12.5 * u, P.blanc, { w: 78 * u }).setDepth(251); this.hot(bx, by, 124 * u, 42 * u, { blank: true });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, W = this.W, H = this.H, me = (s: number) => this.crew.get(s), to = next.world as TraitreView, own = ev.find((e) => e.k === "rate");
    if (own) { this.o.sound("rate"); const c = me(own.s!)!; this.pop(c.x, c.y - 12, "x", P.rouge, 24); await this.wait(520); }
    if (this.w.vote) {
      await this.each(ev.filter((e) => e.k === "voix"), async (e) => { const a = me(e.s!)!, b = me(e.o!)!, i = this.img("bulletin", a.x, a.y, 0.6 * u).setDepth(600); this.o.sound("papier"); this.sign(e, a.x, a.y - 16 * u); await this.move(i, { x: b.x + (((e.s! * 7) % 5) - 2) * 7 * u, y: b.y + (((e.s! * 3) % 3) - 1) * 8 * u, angle: ((e.s! * 13) % 40) - 20 }, 460); }, 190); await this.wait(420);
      for (const e of ev.filter((x) => x.k === "demasque" || x.k === "innocent")) { const c = me(e.s!)!, ok = e.k === "demasque"; this.o.sound(ok ? "victoire" : "alerte"); this.flash(ok ? P.jaune : P.rouge); this.shake(8); this.pop(c.x, c.y - 8 * u, this.say(ok ? "caught" : "cleared"), ok ? P.rouge : P.jade, 20 * u); await this.wait(900); }
      if (ev.some((e) => e.k === "partage")) { this.o.sound("balance"); this.pop(W / 2, H * 0.5, "=", P.encre, 34); await this.wait(620); }
    } else {
      // chacun rejoint l'établi où il était, au vu de tous
      const page = to.pages.at(-1); if (page) { this.o.sound("pas"); await Promise.all(page.shops.flatMap((x, k) => x.who.map((i, j) => { const f = this.lastFaces.get(i), c = this.bench(k), x1 = c.x + (j - (x.who.length - 1) / 2) * Math.min(22 * u, (W * 0.28) / x.who.length); this.crew.set(i, { x: x1, y: H - 24 * u }); return f?.active ? this.move(f, { x: x1 }, 420) : null; }))); }
      for (const e of ev.filter((x) => x.k === "sabote")) { const c = me(e.s!)!; this.o.sound("brise"); this.sign(e, c.x, c.y - 26 * u, "-", P.rouge); }
      await Promise.all(ev.filter((e) => e.k === "atelier").map(async (e) => { const c = this.bench(e.t!), n = e.n!, all = n + e.o!; for (let j = 0; j < all; j++) { const bad = j >= n, p = this.img(bad ? "piece-ko" : "piece-ok", c.x + (j - (all - 1) / 2) * Math.min(20 * u, 90 * u / all), c.y - 6 * u, 0.62 * u).setDepth(560); this.o.sound(bad ? "brise" : "tampon"); await this.move(p, { y: c.y - 46 * u }, 170, "Back.easeOut"); if (bad) void this.move(p, { y: H + 40, angle: 160 }, 620, "Quad.easeIn"); else void this.wait(260).then(() => this.move(p, { x: this.ship.x, y: this.ship.y, scale: p.scale * 0.6, alpha: 0.2 }, 420)); await this.wait(90); } }));
      await this.wait(680); const gain = to.total - this.w.total; if (gain) this.pop(this.ship.x, this.ship.y, `${gain > 0 ? "+" : ""}${gain}`, gain > 0 ? P.jade : P.rouge, 28); await this.wait(380);
      for (const e of ev.filter((x) => x.k === "vu-poser")) { const c = me(e.o!)!; this.aim(c.x, c.y, 42 * u); this.o.sound("indice"); this.pop(c.x, c.y - 24 * u, this.name(e.o!), P.jade, 15 * u); await this.wait(900); }
      for (const e of ev.filter((x) => x.k === "rien-vu")) { const c = this.bench(e.t!); this.aim(c.x, c.y, 60 * u); this.pop(c.x, c.y - 20 * u, "?", P.encre, 22 * u); await this.wait(700); }
    }
    for (const e of ev.filter((x) => x.k === "envol" || x.k === "cloue")) {
      if (this.w.vote) { this.children.removeAll(true); this.w.vote = false; this.roof(); }
      this.tweens.killTweensOf(this.ship);
      if (e.k === "envol") { this.o.sound("victoire"); await this.move(this.ship, { y: this.ship.y + 14 * u, angle: 4 }, 300); await this.move(this.ship, { x: W * 1.35, y: -H * 0.2, angle: -14 }, 1500, "Quad.easeIn"); }
      else { this.o.sound("defaite"); await this.move(this.ship, { angle: -9, y: this.ship.y + 26 * u }, 700, "Bounce.easeOut"); this.shake(8); await this.wait(500); }
    }
    await this.wait(240);
  }
}
