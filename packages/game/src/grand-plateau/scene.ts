import * as Phaser from "phaser";
import { plateau as P } from "@p2/pedagogy/client";
import { cairnSvg } from "./gens";
import { PIERRES, S, alea, galet, hex, mix, sable, uri, type Obstacle, type Sol } from "./pierre";
import type { PlateauEvent, PlateauModel, PlateauOptions, PlateauSeat } from "./types";

export type Img = Phaser.GameObjects.Image;
export type Art = Record<string, string>;
export type XY = { x: number; y: number };
export const FONT = '"Archivo Variable", system-ui, sans-serif';
const visage = (s: PlateauSeat, col?: number) => `cairn-${col ?? "n"}-${Object.values(s.look).join(".")}`;

async function raster(svg: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(svg); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.ceil(img.width * res); c.height = Math.ceil(img.height * res);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Base des scènes du Grand Plateau : le sable ratissé qui contourne le plateau, les galets qui
 * tombent avec leur ombre, les cairns des joueurs autour. Chaque mode apporte son plateau, sa
 * lumière et ses objets. Coordonnées en pixels CSS.
 */
export abstract class PlateauScene<V extends P.Base = P.Base> extends Phaser.Scene {
  W = 0; H = 0; protected readonly res: number;
  /** Place du plateau, et taille d'une case. */
  protected bx = 0; protected by = 0; protected bw = 100; protected bh = 100; protected u = 30;
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve(); private seats = new Map<number, XY>(); protected piles = new Map<number, XY>();
  constructor(protected m: PlateauModel, protected o: PlateauOptions, w: number, h: number, protected k: number) { super("plateau"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(4, k * 2.2) : k * 1.5; }
  protected get v(): V { return this.m.world as V; }
  protected get big() { return this.W > 620; }
  protected get carte(): P.Carte { return this.v.carte; }

  // ───── ce que chaque mode apporte ─────
  /** Images propres au mode. */
  protected art(): Art { return {}; }
  /** Le plateau, dessiné une fois pour cette taille ; `key` change quand son dessin change. */
  protected abstract board(): { key: string; svg: string };
  protected ground(): Omit<Sol, "formes"> { return { clair: S.pale, sombre: S.ocre, pas: 7, tour: 40, relief: 0.13 }; }
  /** Formes que le râteau contourne ; par défaut, le plateau. */
  protected shapes(): Obstacle[] { return [{ k: "cadre", x: this.bx - 5, y: this.by - 5, w: this.bw + 10, h: this.bh + 10, r: 12 }]; }
  /** Marge autour des cases, en cases. */
  protected margin() { return 0.12; }
  /** Où se tiennent les couleurs : sur les côtés, ou en haut. */
  protected sides(): "cotes" | "haut" { return "cotes"; }
  /** Objets posés sur le plateau, sous et sur les pierres. */
  protected under(): void {}
  protected over(): void {}
  protected after(): unknown { return null; }
  /** Raconte ce que le mode a de propre. Les poses, litiges et ratés sont déjà montrés. */
  protected async tell(_ev: PlateauEvent[], _next: PlateauModel): Promise<void> { void _ev; void _next; }

  // ───── cycle ─────
  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); }).catch((e) => { console.error(e); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(this.ground().sombre); }
  private async ready() {
    this.layout(); const want: Art = { ...this.art() };
    PIERRES.forEach((q, c) => { for (let k = 0; k < 3; k++) want[`galet-${c}-${k}`] = galet(q, k, c); });
    for (const s of this.m.seats) want[visage(s, this.colOf(s.i))] = cairnSvg(s.look, this.colOf(s.i));
    const b = this.board(), key = this.boardKey(b.key);
    const jobs = Object.entries(want).filter(([k]) => !this.textures.exists(k)).map(async ([k, d]) => { const c = await raster(d, this.res); if (this.sys?.isActive() && !this.textures.exists(k)) this.textures.addCanvas(k, c); });
    if (!this.textures.exists(key)) jobs.push(raster(b.svg, this.k).then((c) => { if (this.sys?.isActive() && !this.textures.exists(key)) this.textures.addCanvas(key, c); }));
    const ground = this.groundKey(); if (!this.textures.exists(ground)) this.textures.addCanvas(ground, sable(this.W, this.H, { ...this.ground(), formes: this.shapes() }, this.big ? 1 : 1.5));
    await Promise.all(jobs);
  }
  private boardKey(k: string) { return `plateau-${this.m.mode}-${Math.round(this.bw)}x${Math.round(this.bh)}-${k}`; }
  private groundKey() { return `sable-${this.m.mode}-${this.W}x${this.H}-${Math.round(this.bw)}-${JSON.stringify(this.ground()).length}-${this.shapes().length}`; }
  private render() {
    if (!this.up || !this.sys?.isActive()) return; this.tweens.killAll(); this.children.removeAll(true); this.cam(); this.layout(); this.seats.clear(); this.piles.clear();
    const g = this.add.image(0, 0, this.groundKey()).setOrigin(0); g.setDisplaySize(this.W, this.H);
    this.add.image(this.bx, this.by, this.boardKey(this.board().key)).setOrigin(0).setDisplaySize(this.bw, this.bh).setDepth(10);
    this.under(); this.stones(); this.over(); this.camps(); this.aims(); this.banner();
  }
  set(m: PlateauModel) { const key = JSON.stringify(m); if (key === this.seen) return; this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch(() => {}); }
  play(ev: PlateauEvent[], next: PlateauModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      this.m = { ...this.m, can: false, picks: [], pick: this.after() };
      if (this.up && this.sys?.isActive()) {
        this.render(); const mine = ev.some((e) => e.k === "rate" && e.s === this.m.me), held = ev.some((e) => e.k === "retenue");
        // son propre raté d'abord, seul : rien ne part de sa place
        if (mine || held) await this.miss(mine, held);
        await this.lay(ev); await this.tell(ev, next);
      }
      this.m = next; if (this.up) { await this.ready(); this.render(); await this.breath(); }
    }).catch((e) => { console.error(e); this.m = next; });
    return this.queue;
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); this.queue = this.queue.then(async () => { if (!this.up) return; await this.ready(); this.render(); }).catch(() => {}); }

  // ───── le plateau dans la page ─────
  /** Le plus grand plateau qui tient, en laissant la place des joueurs. */
  protected layout() {
    const xy = P.centres(this.carte), m = this.margin(), colline = this.carte.forme === "colline", x0 = Math.min(...xy.map((q) => q.x)) - 0.5 - m, x1 = Math.max(...xy.map((q) => q.x)) + 0.5 + m, half = this.carte.forme === "carre" || this.carte.forme === "mur" ? 0.5 : 0.577, y0 = Math.min(...xy.map((q) => q.y)) - half - m, y1 = Math.max(...xy.map((q) => q.y)) + half + m;
    const cols = this.camps0().length, side = this.sides() === "cotes", a = side ? Math.max(44, Math.min(118, this.W * 0.118)) : 6, top = (side ? 6 : Math.max(44, Math.min(86, this.H * 0.16))) + (this.m.stage ? 26 : 0), W = this.W - (cols ? 2 * a : 12), H = this.H - top - 6; void colline;
    this.u = Math.min(W / (x1 - x0), H / (y1 - y0)); this.bw = this.u * (x1 - x0); this.bh = this.u * (y1 - y0); this.bx = (this.W - this.bw) / 2; this.by = top + (H - this.bh) / 2; this.ox = this.bx - x0 * this.u; this.oy = this.by - y0 * this.u;
  }
  private ox = 0; private oy = 0;
  /** Après un changement d'échelle du plateau autour de son centre. */
  protected recentre(k: number, cx: number, cy: number, dy: number) { this.ox = cx + (this.ox - cx) * k; this.oy = cy + (this.oy - cy) * k + dy; }
  protected place(i: number, x: number, y: number) { this.seats.set(i, { x, y }); }
  /** Centre d'une case, à l'écran. */
  protected at(i: number): XY { const q = P.centres(this.carte)[i]!; return { x: this.ox + q.x * this.u, y: this.oy + q.y * this.u }; }
  /** Centre d'une case, dans le dessin du plateau. */
  protected inb(i: number): XY { const q = this.at(i); return { x: q.x - this.bx, y: q.y - this.by }; }
  /** Couleur d'un siège, si le mode en a. */
  protected colOf(i: number | undefined): number | undefined { return i === undefined ? undefined : this.v.cols?.[i]; }
  /** Les couleurs à montrer autour du plateau. */
  protected camps0(): number[] { return [...new Set(this.v.cols ?? [])].sort((a, b) => a - b); }

  // ───── dessiner ─────
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(u / this.res); }
  protected rect(x: number, y: number, w: number, h: number, c: string, a = 1) { return this.add.rectangle(x, y, w, h, hex(c), a).setOrigin(0); }
  protected text(x: number, y: number, t: string, size: number, c: string = S.encre, o: { w?: number; ox?: number; oy?: number; weight?: number } = {}) {
    const b = this.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: String(o.weight ?? 700), color: c, resolution: this.k, align: "center" }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    for (let f = size; o.w && b.width > o.w && f > size * 0.7; ) b.setFontSize(`${(f -= 0.5)}px`);
    if (o.w && b.width > o.w) { let s = t; while (s.length > 3 && b.width > o.w) { s = s.slice(0, -1); b.setText(`${s.trimEnd()}.`); } }
    return b;
  }
  /** Étiquette : un petit galet plat, avec le mot gravé. */
  protected plate(x: number, y: number, t: string, o: { size?: number; bg?: string; fg?: string; max?: number } = {}) {
    const size = o.size ?? 11, l = this.text(0, 0, t, size, o.fg ?? S.encre, { w: o.max ? o.max - size * 1.2 : undefined }), w = l.width + size * 1.3, h = size * 1.75, g = this.add.graphics();
    g.fillStyle(0x2b1d17, 0.28).fillRoundedRect(-w / 2 + 1, -h / 2 + 2.5, w, h, h / 2); g.fillStyle(hex(o.bg ?? S.lait)).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    return this.add.container(x, y, [g, l]).setSize(w, h);
  }
  protected person(s: PlateauSeat, x: number, y: number, h: number): Img { return this.img(visage(s, this.colOf(s.i)), x, y, h / 124, 0.5, 1); }
  protected stone(col: number, x: number, y: number, size = this.u * 0.86, seed = 0): Img { return this.img(`galet-${col}-${Math.floor(alea(seed + 3) * 3)}`, x, y + size * 0.03, size / 100, 0.5, 0.5); }
  /** Pierres sur le plateau. */
  protected stones() { this.v.own.forEach((o, i) => { if (o >= 0) { const q = this.at(i); this.stone(o, q.x, q.y, this.u * this.stoneSize(), i).setDepth(100 + q.y / 100); } }); }
  protected stoneSize() { return 0.86; }
  /** Des noms de matière gravés dans le plateau, un par terroir, sous les pierres. */
  protected names(c: string, o: { a?: number; size?: number } = {}) {
    const v = this.v, by = new Map<number, number[]>(); v.zone.forEach((z, i) => { if (z >= 0 && v.own[i] !== P.ROCHER) by.set(z, [...(by.get(z) ?? []), i]); });
    for (const [z, cells] of by) {
      const xs = cells.map((i) => this.at(i)), mx = xs.reduce((a, q) => a + q.x, 0) / xs.length, my = xs.reduce((a, q) => a + q.y, 0) / xs.length, free = cells.filter((i) => v.own[i] === P.LIBRE), pool = free.length ? free : cells;
      const q = this.at(pool.reduce((b, i) => { const a = this.at(i), d = this.at(b); return Math.hypot(a.x - mx, a.y - my) < Math.hypot(d.x - mx, d.y - my) ? i : b; }, pool[0]!)), t = this.m.subjects[v.topics[z]!.subject] ?? v.topics[z]!.subject, size = o.size ?? Math.max(9.5, Math.min(16, this.u * 0.27));
      const l = this.text(0, 0, t, size, c, { weight: 800, w: this.u * 3.1 }); l.setPosition(Math.max(this.bx + l.width / 2 + 3, Math.min(this.bx + this.bw - l.width / 2 - 3, q.x)), q.y).setAlpha(o.a ?? 0.8).setDepth(60);
    }
  }
  /** Les camps, autour du plateau : un cairn par couleur, son score, et mes voisins de couleur en petit. */
  protected camps() {
    const cols = this.camps0(), side = this.sides() === "cotes", mine = this.v.mine, n = cols.length; if (!n) return;
    cols.forEach((c, k) => {
      const mates = this.m.seats.filter((s) => this.colOf(s.i) === c), head = mates.find((s) => s.me) ?? mates[0]; if (!head) return;
      const left = k % 2 === 0, row = Math.floor(k / 2), rows = Math.ceil(n / 2), gap = side ? (this.W - this.bw) / 2 : 0, slot = (this.H - 8) / rows, h = side ? Math.min(gap * 1.12, slot * 0.6, 118) : Math.min(this.by * 0.8, 70);
      const x = side ? (left ? gap / 2 : this.W - gap / 2) : (this.W / n) * (k + 0.5), y = side ? this.H * ((row + 0.5) / rows) + h * 0.32 : this.by - 8;
      this.face(head, c, x, y, h, side ? gap - 2 : this.W / n - 6, mates.length, mine === c);
    });
  }
  /** Au championnat : les étapes en pierres de gué, et les points de chaque couleur. */
  private banner() {
    const t = this.m.stage; if (!t) return; const g = this.add.graphics().setDepth(700), h = 26, size = this.big ? 14 : 10.5; g.fillStyle(hex(S.encre), 0.82).fillRect(0, 0, this.W, h); g.fillStyle(hex(S.or)).fillRect(0, h - 2, this.W, 2);
    const x0 = 14; for (let k = 0; k < t.of; k++) { const x = x0 + k * 20; if (k) g.lineStyle(2, hex(S.ocre)).lineBetween(x - 14, h / 2 - 1, x - 6, h / 2 - 1); g.fillStyle(hex(k < t.at ? S.or : k === t.at ? S.lait : S.brun)).fillCircle(x, h / 2 - 1, k === t.at ? 6.5 : 4.5); }
    if (t.name) this.text(x0 + t.of * 20 + 4, h / 2 - 1, t.name, size, S.or, { ox: 0, w: this.W * 0.3 }).setDepth(701); t.total.forEach((n, c) => { const x = this.W - 20 - (t.total.length - 1 - c) * (this.big ? 58 : 40); this.stone(c, x - size, h / 2 - 1, 17, c).setDepth(701); this.text(x + 1, h / 2 - 1, String(n), size * 1.15, S.lait, { ox: 0, weight: 800 }).setDepth(701); });
  }
  protected face(s: PlateauSeat, c: number, x: number, y: number, h: number, w: number, mates: number, mine: boolean) {
    const f = this.person(s, x, y, h).setDepth(400); this.seats.set(s.i, { x, y: y - h * 0.5 }); this.piles.set(c, { x, y: y - h * 0.5 }); for (const q of this.m.seats) if (this.colOf(q.i) === c && !this.seats.has(q.i)) this.seats.set(q.i, { x, y: y - h * 0.5 });
    if (mine) { const g = this.add.graphics().setDepth(399); g.fillStyle(hex(S.or), 0.35).fillCircle(x, y - h * 0.5, h * 0.62); if (!this.o.reduced) this.tweens.add({ targets: g, alpha: 0.55, duration: 1200, yoyo: true, repeat: -1 }); }
    const size = this.big ? 14 : 10; this.plate(x, y - h * 0.02 + size * 0.5, `${s.me ? this.m.words.you : s.short}${mates > 1 ? ` +${mates - 1}` : ""}`, { size: size * 0.95, max: w, bg: mine ? S.or : S.lait }).setDepth(402);
    const sc = this.v.scores[c]; if (sc !== undefined) this.score(c, x + (this.sides() === "cotes" ? 0 : h * 0.62), this.sides() === "cotes" ? y - h - size * 0.7 : y - h * 0.6, sc, size); return f;
  }
  protected score(c: number, x: number, y: number, n: number, size: number) { this.plate(x, y, String(n), { size: size * 1.45, bg: PIERRES[c]!.base, fg: PIERRES[c]!.ink }).setDepth(403); }
  /** Les cases qu'on peut viser, ce que je vise, et ce que visent mes voisins de couleur. */
  protected aims() {
    if (this.m.can) for (const i of this.v.open) { const q = this.at(i); this.dot(q.x, q.y, i); this.hot(q.x, q.y, this.u, () => this.touch(i)); }
    const c = this.v.mine ?? 0, pick = this.aimed(this.m.pick); pick.forEach((i, k) => { const q = this.at(i); this.ring(q.x, q.y, this.u * 0.54); if (this.v.own[i] === P.LIBRE) { const s = this.stone(c, q.x, q.y, this.u * this.stoneSize() * 0.92, i).setAlpha(0.72).setDepth(150); if (!this.o.reduced && !k) this.tweens.add({ targets: s, scale: s.scale * 1.08, duration: 560, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); } });
    for (const k of this.m.picks) for (const i of this.aimed(k.choice).slice(0, 1)) { const q = this.at(i), s = this.m.seats[k.seat]; if (s) this.person(s, q.x + this.u * 0.26, q.y + this.u * 0.42, this.u * 0.62).setDepth(160).setAlpha(0.9); }
  }
  protected dot(x: number, y: number, i: number) { void i; const g = this.add.graphics({ x, y }).setDepth(70); g.fillStyle(0xffffff, 0.55).fillCircle(0, 0, Math.max(2.4, this.u * 0.085)); if (!this.o.reduced) this.tweens.add({ targets: g, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, delay: (x + y) % 600 }); }
  /** Cases visées par un choix. */
  protected aimed(c: unknown): number[] { const x = c as { at?: number; size?: number; turn?: number } | null; if (typeof x?.at !== "number") return []; return x.size ? P.piece(this.carte, x.at, x.size, x.turn ?? 0) ?? [x.at] : [x.at]; }
  protected touch(i: number) { this.o.onPick({ at: i }); }
  protected ring(x: number, y: number, r: number, c: string = S.or, depth = 140) { const g = this.add.graphics({ x, y }).setDepth(depth); g.lineStyle(Math.max(2, r * 0.13), hex(c), 1).strokeCircle(0, 0, r); g.lineStyle(Math.max(1, r * 0.05), hex(c), 0.5).strokeCircle(0, 0, r * 1.22); if (!this.o.reduced) this.tweens.add({ targets: g, scale: 1.07, duration: 560, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); return g; }
  protected hot(x: number, y: number, s: number, f: () => void) { const z = this.add.zone(x, y, s, s).setInteractive({ useHandCursor: true }).setDepth(900); z.on("pointerdown", () => { this.o.sound("touche"); f(); }); }

  // ───── raconter ─────
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  protected seat(i: number | undefined): XY { return (i !== undefined ? this.seats.get(i) : undefined) ?? { x: this.W / 2, y: this.H - 20 }; }
  protected pile(c: number | undefined): XY { return (c !== undefined ? this.piles.get(c) : undefined) ?? { x: this.W / 2, y: 10 }; }
  protected who(i: number | undefined) { if (i === undefined) return ""; return i === this.m.me ? this.m.words.you : this.m.seats[i]?.short ?? ""; }
  protected say(x: number, y: number, t: string, o: { bg?: string; fg?: string; size?: number; ms?: number } = {}) {
    const size = o.size ?? (this.big ? 17 : 12.5), l = this.plate(x, y, t, { size, bg: o.bg, fg: o.fg, max: this.W - 12 }).setDepth(880); l.x = Math.max(l.width / 2 + 4, Math.min(this.W - l.width / 2 - 4, l.x)); l.y = Math.max(size, Math.min(this.H - size, l.y));
    if (!this.o.reduced) { l.setAlpha(0); this.tweens.add({ targets: l, alpha: 1, y: l.y - 10, duration: 170 }); this.tweens.add({ targets: l, alpha: 0, delay: o.ms ?? 1000, duration: 220, onComplete: () => l.destroy() }); } return l;
  }
  /** Le sable se soulève : quelques grains, un cercle qui s'élargit. */
  protected puff(x: number, y: number, r: number, c: string = S.lait, n = 9) {
    if (this.o.reduced) return; const g = this.add.graphics({ x, y }).setDepth(95); g.lineStyle(2, hex(c), 0.9).strokeCircle(0, 0, r); g.setScale(0.4); this.tweens.add({ targets: g, scale: 1.7, alpha: 0, duration: 520, ease: "Quad.easeOut", onComplete: () => g.destroy() });
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + alea(i + x), d = this.add.circle(x, y, 1.2 + 2 * alea(i * 3 + y), hex(c), 0.9).setDepth(170); this.tweens.add({ targets: d, x: x + Math.cos(a) * r * (1.1 + alea(i)), y: y + Math.sin(a) * r * 0.8 - 6, alpha: 0, duration: 420 + 160 * alea(i + 1), ease: "Quad.easeOut", onComplete: () => d.destroy() }); }
  }
  /** Une pierre part de qui a réussi, monte, et tombe à sa place. */
  protected async drop(from: XY, i: number, col: number, o: { name?: string; delay?: number; quiet?: boolean } = {}): Promise<Img> {
    const q = this.at(i), s = this.stone(col, from.x, from.y, this.u * this.stoneSize(), i).setDepth(600), z = s.scale; if (o.delay) { s.setAlpha(0); await this.wait(o.delay); s.setAlpha(1); }
    await this.move(s, { x: q.x, y: q.y - this.u * 1.1, scale: z * 1.35 }, 260, "Quad.easeOut"); await this.move(s, { y: q.y + this.u * 0.025, scale: z }, 130, "Quad.easeIn"); s.setDepth(100 + q.y / 100);
    if (!o.quiet) this.o.sound("pierre"); this.puff(q.x, q.y, this.u * 0.5); if (o.name) this.say(q.x, q.y - this.u * 0.6, o.name, { ms: 620 }); return s;
  }
  /** Les poses de la manche, celles des autres après la mienne, puis les cases que personne n'a eues. */
  protected async lay(ev: PlateauEvent[]) {
    const me = this.m.me, poses = this.laid(ev).sort((a, b) => Number(b.s === me) - Number(a.s === me)), many = poses.length > 8, done = new Set<number>(), jobs: Promise<unknown>[] = []; let k = 0;
    for (const e of poses) for (const i of e.cells) { if (done.has(i)) continue; done.add(i); jobs.push(this.drop(this.seat(e.s), i, this.colOf(e.s) ?? 0, { delay: (e.s === me ? 0 : 260) + k * (many ? 45 : 130), name: many ? undefined : i === e.cells[0] ? this.who(e.s) : undefined, quiet: many && k % 3 > 0 })); k++; }
    await Promise.all(jobs); const clash = ev.filter((e) => e.k === "litige" && e.t !== undefined).slice(0, 4);
    if (clash.length) await Promise.all(clash.map(async (e, n) => { const q = this.at(e.t!), r = this.u * 0.55, a = this.add.circle(q.x - r * 2, q.y, r * 0.5, hex(S.terre)).setDepth(610), b = this.add.circle(q.x + r * 2, q.y, r * 0.5, hex(S.ocre)).setDepth(610); await this.move([a], { x: q.x - r * 0.4 }, 200, "Quad.easeIn"); b.x = q.x + r * 0.4; this.o.sound("touche"); this.puff(q.x, q.y, r); if (!n) this.say(q.x, q.y - this.u * 0.5, this.m.words.clash); await this.move([a, b], { alpha: 0 }, 260); a.destroy(); b.destroy(); }));
    const lost = ev.find((e) => e.k === "devance" && e.s === me); if (lost) { const q = this.at(lost.t ?? 0); this.say(q.x, q.y, this.m.words.beaten, { bg: S.terre, fg: S.lait }); await this.wait(420); }
    if (jobs.length || clash.length) await this.wait(200);
  }
  /** Les événements qui posent des pierres : qui, où. */
  protected laid(ev: PlateauEvent[]): { s: number | undefined; cells: number[] }[] { return ev.filter((e) => (e.k === "pose" || e.k === "gemme" || e.k === "borne") && e.t !== undefined).map((e) => ({ s: e.s, cells: [e.t!] })); }
  /** Un groupe pris : ses pierres roulent jusqu'à qui l'a entouré. */
  protected async carry(cells: number[], col: number, to: XY) {
    this.o.sound("capture"); const list = cells.map((i) => { const q = this.at(i); return this.stone(col, q.x, q.y, this.u * this.stoneSize(), i).setDepth(620); }); await this.move(list, { y: `-=${this.u * 0.4}`, angle: 14 }, 200, "Back.easeOut");
    await Promise.all(list.map((s, i) => this.move(s, { x: to.x, y: to.y, scale: s.scale * 0.45, alpha: 0.25, angle: 220, delay: i * 50 }, 480, "Cubic.easeIn"))); for (const s of list) s.destroy();
  }
  /** Le jour baisse, un mot, une pierre qui redevient du sable à ma place. Rien ne traverse la scène. */
  private async miss(mine: boolean, held: boolean) {
    const veil = this.rect(0, 0, this.W, this.H, S.encre, 0.5).setDepth(955), out: Phaser.GameObjects.GameObject[] = [veil], y = this.H * 0.4, size = this.big ? 30 : 20; this.o.sound("faux");
    if (mine) { const x = this.W / 2, r = this.big ? 46 : 32; const st: Img = this.stone(this.colOf(this.m.me ?? 0) ?? 0, x, y - r * 0.4, r * 2, 1).setDepth(957); out.push(st); out.push(this.plate(x, y + r * 1.1, this.m.words.missed, { size, max: this.W - 20 }).setDepth(958)); await this.wait(340); this.o.sound("sable"); if (!this.o.reduced) { this.tweens.add({ targets: st, scaleY: 0.02, y: y + r * 0.55, alpha: 0.1, duration: 520, ease: "Quad.easeIn" }); for (let i = 0; i < 22; i++) { const d = this.add.circle(x + (alea(i) - 0.5) * r * 1.5, y - r * 0.8 + alea(i + 9) * r, 1.5 + 2 * alea(i + 4), hex(S.sable)).setDepth(957); out.push(d); this.tweens.add({ targets: d, y: y + r * 0.6 + alea(i + 2) * 5, x: d.x + (alea(i + 7) - 0.5) * r, duration: 420 + 260 * alea(i + 5), ease: "Quad.easeIn" }); } } }
    if (held) out.push(this.plate(this.W / 2, y + (mine ? size * 4.1 : 0), this.m.words.held, { size: this.big ? 18 : 12.5, max: this.W - 14, bg: S.terre, fg: S.lait }).setDepth(958));
    await this.wait(held ? 1250 : 820); for (const x of out) x.destroy();
  }
  /** Un souffle de sable passe sur le plateau entre deux manches. */
  private async breath() {
    if (this.o.reduced || !this.sys?.isActive()) return; this.o.sound("sable"); const n = 16, list = Array.from({ length: n }, (_, i) => this.add.ellipse(-60 - 90 * alea(i), this.H * alea(i + 20), 70 + 90 * alea(i + 3), 2 + 3 * alea(i + 8), hex(S.lait), 0.5).setDepth(940));
    await this.move(list, { x: this.W + 140, delay: this.tweens.stagger(16, {}) }, 420, "Sine.easeInOut"); for (const x of list) x.destroy();
  }
  protected shake(n = 4) { if (!this.o.reduced) this.cameras.main.shake(180, (n * this.k) / this.scale.width); }
  protected tint(a: string, b: string, t: number) { return mix(a, b, t); }
}
