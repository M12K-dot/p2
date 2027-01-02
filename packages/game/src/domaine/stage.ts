import * as Phaser from "phaser";
import { pion } from "./gens";
import { signe, type Signe } from "./decor";
import { C, Iso, disc, hex, mix, type Ink } from "./iso";
import type { DuskOptions, SceneEvent, SceneModel, SceneSeat } from "./types";

export type Img = Phaser.GameObjects.Image;
export type XY = { x: number; y: number };
export type Pose = NonNullable<Parameters<typeof pion>[5]>;
export const FONT = '"Archivo Variable", system-ui, sans-serif';

/** Les heures du Domaine : le ciel en bandes, du haut vers l'horizon. */
export const HEURES = {
  soir: ["#5a4a92", "#8a5fa3", "#c4709c", "#ee8b8c", "#ffb38d", "#ffd3a6"],
  nuit: ["#1f1a45", "#2b2358", "#3a2f6e", "#4d3f86", "#66539c", "#8267aa"],
  brume: ["#7d8fc0", "#98a5cd", "#b3bad8", "#cbcbe0", "#ded9e6", "#eee4ea"],
  aube: ["#7fb2e6", "#a3c6ea", "#c9d5e8", "#f0dbdc", "#ffd9c0", "#ffe9b8"],
  cave: ["#2a1d3f", "#33244a", "#3d2b55", "#46315d", "#503866", "#5a3f6e"],
  bois: ["#2c3f78", "#3f5a93", "#5c7dab", "#8aa3bf", "#c5bfc6", "#f3cdb4"],
} as const;
export type Heure = keyof typeof HEURES;

/** Une encre qui remplit une toile : tout est dessiné sur place, rien n'est demandé au réseau. */
class ToileInk implements Ink {
  constructor(private c: CanvasRenderingContext2D) {}
  poly(p: readonly number[], fill: string, a = 1) {
    const c = this.c; c.globalAlpha = a; c.fillStyle = fill; c.beginPath(); c.moveTo(p[0]!, p[1]!); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!); c.closePath(); c.fill();
    // un filet de la même couleur ferme la jointure entre deux faces
    if (a === 1) { c.strokeStyle = fill; c.lineWidth = 0.6; c.stroke(); }
  }
}

/** Base des scènes du Domaine. Coordonnées en pixels CSS ; la caméra grossit selon la densité de l'écran. */
export abstract class DuskScene extends Phaser.Scene {
  W = 0; H = 0;
  protected crew = new Map<number, { x: number; y: number; h: number; img: Img }>();
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve(); private serial = 0; private once: string[] = [];
  constructor(protected m: SceneModel, protected o: DuskOptions, w: number, h: number, protected k: number) { super("domaine"); this.W = w; this.H = h; }

  protected abstract draw(): void;
  protected abstract tell(events: SceneEvent[], next: SceneModel): Promise<void>;
  protected get big() { return this.W > 640; }
  /** Une taille de téléphone ou d'ordinateur. */
  protected px(small: number, large: number) { return this.big ? large : small; }

  /** La scène n'est pas encore fermée. */
  private get vive() { return !!this.sys?.settings && this.sys.settings.status < Phaser.Scenes.SHUTDOWN; }
  create() { this.cam(); this.up = true; this.render(); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0); }
  private render() {
    if (!this.up || !this.vive) return;
    this.tweens.killAll(); this.children.removeAll(true); for (const t of this.once) this.textures.remove(t); this.once = []; this.crew = new Map(); this.cam(); this.draw();
  }
  set(m: SceneModel) {
    const key = JSON.stringify(m); if (key === this.seen) return;
    this.seen = key; this.queue = this.queue.then(() => { this.m = m; this.render(); }).catch(() => {});
  }
  play(events: SceneEvent[], next: SceneModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      // le choix est fait : plus rien à toucher pendant le récit
      this.m = { ...this.m, can: false, picks: [], pick: null };
      if (this.up) { this.render(); if (this.vive) { const list = events.filter((e) => e.k !== "retenue"); await this.misses(list); await this.tell(list.filter((e) => e.k !== "rate"), next); } }
      this.m = next; this.render();
    }).catch(() => { this.m = next; });
    return this.queue;
  }
  /** Les réponses ratées se montrent d'abord, à part : une croix, et rien d'autre ne part ni ne bouge. */
  private async misses(ev: SceneEvent[]) {
    const all = ev.filter((e) => e.k === "rate"); if (!all.length) return;
    const mine = all.some((e) => e.s === this.m.me); if (mine) this.o.sound("rate");
    all.forEach((e) => { const c = this.crew.get(e.s ?? -1); if (c && c.img.alpha > 0) this.pop(c.x, c.y - c.h - 2, "×", C.corail, this.px(15, 20)); });
    await this.wait(mine ? 760 : 320);
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); this.render(); }

  // ───── dessiner ─────
  /**
   * Un dessin posé en (x, y). `f` dessine autour de (0, 0), dans le cadre [l, t, r, b]. Avec une
   * clé, le dessin est gardé d'une manche à l'autre.
   */
  protected sprite(x: number, y: number, [l, t, r, b]: readonly [number, number, number, number], f: (ink: Ink) => void, key?: string): Img {
    const w = r - l, h = b - t, id = key ? `${key}@${Math.round(w)}x${Math.round(h)}` : `d${this.serial++}`;
    if (!this.textures.exists(id)) {
      const el = document.createElement("canvas"); el.width = Math.max(1, Math.ceil(w * this.k)); el.height = Math.max(1, Math.ceil(h * this.k));
      const c = el.getContext("2d")!; c.setTransform(this.k, 0, 0, this.k, -l * this.k, -t * this.k); c.lineJoin = "round"; f(new ToileInk(c)); this.textures.addCanvas(id, el); if (!key) this.once.push(id);
    }
    return this.add.image(x, y, id).setOrigin(-l / w, -t / h).setScale(1 / this.k);
  }
  /** Le décor de fond, d'une seule pièce. */
  protected fond(f: (ink: Ink) => void) { return this.sprite(0, 0, [0, 0, this.W, this.H], f).setDepth(-10); }
  /** Un ciel en marches, avec ses étoiles et sa lune. */
  protected ciel(ink: Ink, h: Heure, to = this.H, o: { lune?: [number, number, number]; etoiles?: number } = {}) {
    const c = HEURES[h], { W } = this; ink.poly([0, 0, W, 0, W, this.H, 0, this.H], c[5]!);
    c.forEach((col, i) => { const y = (to * i) / 6, pts = [0, y]; for (let x = 0, k = 0; x < W; k++) { const l = 60 + ((k * 53 + i * 37) % 90), s = ((k * 31 + i * 17) % 3) * 5; pts.push(x, y + s, x + l, y + s); x += l; } pts.push(W, y, W, this.H, 0, this.H); if (i) ink.poly(pts, col); else ink.poly([0, 0, W, 0, W, to, 0, to], col); });
    for (let i = 0; i < (o.etoiles ?? 0); i++) { const x = (i * 97 + 31) % W, y = (i * 61 + 13) % (to * 0.55), s = 1 + (i % 3) * 0.6; ink.poly([x, y - s * 1.6, x + s, y, x, y + s * 1.6, x - s, y], C.papier, 0.75); }
    if (o.lune) { const [x, y, r] = o.lune; ink.poly(disc(x, y, r * 1.5), C.lueur, 0.16); ink.poly(disc(x, y, r), C.lueur); ink.poly(disc(x - r * 0.3, y - r * 0.2, r * 0.2), "#f6d98a"); ink.poly(disc(x + r * 0.25, y + r * 0.3, r * 0.28), "#f6d98a"); }
  }
  protected iso(ink: Ink, u: number, ox: number, oy: number, dim = 0, hour: string = "#3a2f6e") { return new Iso(ink, u, ox, oy, hour, dim); }
  protected signe(k: Signe, x: number, y: number, s: number, c?: string, c2?: string): Img { return this.sprite(x, y, [-s * 0.55, -s * 0.55, s * 0.55, s * 0.55], (i) => signe(i, k, 0, 0, s, c, c2), `s-${k}-${c ?? ""}-${c2 ?? ""}-${Math.round(s)}`); }
  protected pion(s: SceneSeat, x: number, y: number, h: number, o: Pose = {}): Img {
    const key = `p-${Object.values(s.look).join(".")}-${o.cape ?? ""}${o.back ? "b" : ""}${o.lamp ? "l" : ""}${o.walk ? "w" : ""}${o.ghost ? "g" : ""}-${Math.round(h)}`;
    return this.sprite(x, y, [-h * 0.52, -h * 1.12, h * 0.52, h * 0.12], (i) => pion(i, s.look, 0, 0, h, o), key);
  }
  protected text(x: number, y: number, s: string, size: number, color: string = C.encre, o: { w?: number; ox?: number; oy?: number; weight?: number } = {}) {
    const l = this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: String(o.weight ?? 700), color, resolution: this.k, align: "center", padding: { top: 2, bottom: 3 } }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    for (let q = size; o.w && l.width > o.w && q > size * 0.78; ) l.setFontSize(`${(q -= 0.5)}px`);
    if (o.w && l.width > o.w) { let cut = s; while (cut.length > 3 && l.width > o.w) { cut = cut.slice(0, -1); l.setText(`${cut.trimEnd()}.`); } }
    return l;
  }
  /** Une étiquette de porte-clés : une pointe à gauche, un œillet, quelques mots. */
  protected etiq(x: number, y: number, s: string, o: { size?: number; bg?: string; fg?: string; max?: number; plain?: boolean; ox?: number } = {}) {
    const size = o.size ?? this.px(11, 14), bg = o.bg ?? C.papier, dark = ([C.encre, C.prune, C.corail, C.ciel, C.ombre] as string[]).includes(bg), l = this.text(0, 0, s, size, o.fg ?? (dark ? C.papier : C.encre), { w: o.max }), pad = size * 0.55, tip = o.plain ? 0 : size * 0.75, w = l.width + pad * 2 + tip, h = size * 1.55, q = this.add.graphics(), a = -w / 2, z = w / 2, c = size * 0.42;
    const shape = (dy: number, col: string, al = 1) => { q.fillStyle(hex(col), al); q.fillPoints((o.plain ? [[a, -h / 2], [z, -h / 2], [z, h / 2], [a, h / 2]] : [[a + c, -h / 2], [z, -h / 2], [z, h / 2], [a + c, h / 2], [a, h / 2 - c], [a, -h / 2 + c]]).map(([px, py]) => new Phaser.Math.Vector2(px!, py! + dy)), true); };
    shape(2.5, C.ombre, 0.32); shape(0, bg); if (!o.plain) { q.fillStyle(hex(dark ? C.papier : C.corail)); q.fillCircle(a + size * 0.62, 0, size * 0.2); } l.setPosition(tip / 2, 0);
    return this.add.container(x + (0.5 - (o.ox ?? 0.5)) * w, y, [q, l]).setSize(w, h);
  }
  protected sujet(code: string) { return this.m.subjects[code] ?? code; }
  protected mot(k: string) { return this.m.words[k] ?? k; }
  /** Un compte à crans : ce qui est fait, sur ce qu'il faut. */
  protected crans(x: number, y: number, w: number, h: number, part: number, fill: string, n = 0, bg: string = C.encre) {
    const q = this.add.graphics(), p = Math.max(0, Math.min(1, part)); q.fillStyle(hex(bg), 0.85); q.fillRect(x, y, w, h); q.fillStyle(hex(fill)); if (p > 0) q.fillRect(x + 2, y + 2, (w - 4) * p, h - 4); q.fillStyle(hex(bg)); for (let i = 1; i < n; i++) q.fillRect(x + 2 + ((w - 4) * i) / n - 1, y, 2, h); return q;
  }
  /** Des points : pleins, ou creux. */
  protected points(x: number, y: number, n: number, full: number, r: number, on: string = C.or, off: string = C.encre) { const q = this.add.graphics(); for (let i = 0; i < n; i++) { const cx = x + (i - (n - 1) / 2) * r * 2.7, p = Math.max(0, Math.min(1, full - i)); q.fillStyle(hex(off), 0.55); q.fillCircle(cx, y, r); if (p > 0.05) { q.fillStyle(hex(on)); q.fillCircle(cx, y, r * (p > 0.95 ? 0.98 : 0.35 + p * 0.5)); } } return q; }
  /** Le rond au sol sous ce qu'on peut choisir ; plein quand c'est choisi. */
  protected rond(x: number, y: number, rx: number, on: boolean, ry = rx / 2) {
    if (!on && !this.m.can) return null; const q = this.add.graphics({ x, y }); if (on) { q.fillStyle(hex(C.corail), 0.38); q.fillEllipse(0, 0, rx * 2, ry * 2, 30); } q.lineStyle(on ? 4 : 2.2, hex(on ? C.corail : C.papier), on ? 1 : 0.85); q.strokeEllipse(0, 0, rx * 2, ry * 2, 30);
    if (on) this.loop(q, { scaleX: 1.07, scaleY: 1.07 }, 620); return q;
  }
  /** Les camarades qui ont choisi le même endroit, en petit. */
  protected amis(test: (c: Record<string, unknown>) => boolean, x: number, y: number, h = this.px(24, 38)) { this.m.picks.filter((p) => p.choice && test(p.choice as Record<string, unknown>)).slice(0, 4).forEach((p, k) => { const s = this.m.seats[p.seat]; if (s) this.pion(s, x + k * h * 0.42, y, h).setDepth(600 + k); }); }
  /** Zone à toucher : rend `choice` à la page. Jamais plus petite qu'un doigt, sauf si `tight`. */
  protected hot(x: number, y: number, w: number, h: number, choice: unknown, tight = false) {
    if (!this.m.can) return; const m = tight ? 0 : 44;
    this.add.zone(x, y, Math.max(m, w), Math.max(m, h)).setInteractive({ useHandCursor: true }).setDepth(900).on("pointerdown", () => { this.o.sound("touche"); this.o.onPick(choice); });
  }
  /** Zone à toucher de la forme d'une case de la maquette. */
  protected hotCase(x: number, y: number, rx: number, ry: number, choice: unknown) {
    if (!this.m.can) return; const pts = [new Phaser.Math.Vector2(rx, 0), new Phaser.Math.Vector2(rx * 2, ry), new Phaser.Math.Vector2(rx, ry * 2), new Phaser.Math.Vector2(0, ry)];
    this.add.zone(x, y, rx * 2, ry * 2).setInteractive({ hitArea: new Phaser.Geom.Polygon(pts), hitAreaCallback: Phaser.Geom.Polygon.Contains, useHandCursor: true }).setDepth(905).on("pointerdown", () => { this.o.sound("touche"); this.o.onPick(choice); });
  }
  /** Pose un pensionnaire et le retient : le récit saura d'où il part. */
  protected poser(s: SceneSeat, x: number, y: number, h: number, o: Pose = {}, depth = 100): Img { const img = this.pion(s, x, y, h, o).setDepth(depth + (s.me ? 40 : 0)); this.crew.set(s.i, { x, y, h, img }); this.souffle(img, s.i); if (s.me) this.repere(x, y - h * 1.1); return img; }
  /** La petite flèche au-dessus de soi. */
  private repere(x: number, y: number) { const q = this.add.triangle(x, y - 5, 0, 0, 12, 0, 6, 8, hex(C.or)).setDepth(640); this.loop(q, { y: y - 9 }, 520); }
  /** Un groupe debout sur la ligne `y`. Le joueur est au milieu, un peu plus grand ; au-delà de la rangée, les autres restent hors champ. */
  protected rang(list: readonly SceneSeat[], y: number, h: number, o: { from?: number; to?: number; pose?: Pose | ((s: SceneSeat) => Pose); depth?: number; gap?: number } = {}) {
    const a = o.from ?? 0, z = o.to ?? this.W, max = Math.max(1, Math.floor((z - a) / (h * (o.gap ?? 0.5)))), mine = list.find((s) => s.me), others = list.filter((s) => !s.me), shown = others.slice(0, max - (mine ? 1 : 0)), half = Math.ceil(shown.length / 2), row = [...shown.slice(0, half), ...(mine ? [mine] : []), ...shown.slice(half)], gap = Math.min(h * 0.74, (z - a) / Math.max(1, row.length)), pose = (s: SceneSeat) => (typeof o.pose === "function" ? o.pose(s) : o.pose ?? {});
    row.forEach((s, i) => this.poser(s, (a + z) / 2 + (i - (row.length - 1) / 2) * gap, y + (s.me ? 2 : 0), h * (s.me ? 1.14 : 1), pose(s), o.depth));
    for (const s of others.slice(shown.length)) { const x = s.i % 2 ? z - h * 0.2 : a + h * 0.2; this.crew.set(s.i, { x, y, h, img: this.pion(s, x, y, h, pose(s)).setAlpha(0).setDepth(o.depth ?? 100) }); }
    if (others.length > shown.length) this.etiq(z - 16, y - h * 0.5, `+${others.length - shown.length}`, { size: this.px(10, 13), plain: true, bg: C.prune }).setDepth(150);
  }
  protected de(i?: number) { return this.crew.get(i ?? -1) ?? { x: this.W / 2, y: this.H * 0.8, h: 40, img: null as unknown as Img }; }

  // ───── faire vivre ─────
  private souffle(img: Img, i: number) { this.loop(img, { scaleY: img.scaleY * 1.03 }, 900 + ((i * 137) % 500)); }
  protected loop(targets: object | object[], props: Record<string, unknown>, ms: number, o: { yoyo?: boolean; ease?: string; delay?: number } = {}) { if (!this.o.reduced) this.tweens.add({ targets, ...props, duration: ms, delay: o.delay ?? 0, yoyo: o.yoyo ?? true, repeat: -1, ease: o.ease ?? "Sine.easeInOut" }); }
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { const w = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!w) r(); }); }
  /** Quelqu'un agit : un petit saut, et son nom. Jamais appelé sur une réponse ratée. */
  protected hop(i?: number) { const c = this.crew.get(i ?? -1); if (!c) return; this.nom(c.x, c.y + 4, i); if (!this.o.reduced && c.img.alpha) this.tweens.add({ targets: c.img, y: c.img.y - 10, duration: 120, yoyo: true, ease: "Quad.easeOut" }); }
  /** Marcher jusqu'à un point, à petits pas. */
  protected async marche(i: number | undefined, x: number, y: number, ms = 520) { const c = this.crew.get(i ?? -1); if (!c) return; if (!this.o.reduced) this.tweens.add({ targets: c.img, angle: { from: -4, to: 4 }, duration: 110, yoyo: true, repeat: Math.floor(ms / 220), onComplete: () => c.img.setAngle(0) }); await this.move(c.img, { x, y }, ms, "Sine.easeInOut"); c.x = x; c.y = y; }
  /** Des éclats de papier découpé : la signature des réussites du Domaine. */
  protected eclats(x: number, y: number, n = 10, color: string = C.or) {
    if (this.o.reduced) return;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (x % 7), d = 18 + ((i * 37) % 28), q = this.add.rectangle(x, y, 7, 4, hex(i % 3 ? color : i % 2 ? C.corail : C.papier)).setDepth(820).setRotation(a); this.tweens.add({ targets: q, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 14, angle: 200, alpha: 0, duration: 460 + ((i * 53) % 220), ease: "Quad.easeOut", onComplete: () => q.destroy() }); }
  }
  /** Un signe lancé en cloche de `a` vers `z`. */
  protected async lance(k: Signe, a: XY, z: XY, size = 28, ms = 400) {
    const q = this.signe(k, a.x, a.y, size).setDepth(700), top = Math.min(a.y, z.y) - 34, s = { k: 0 };
    await new Promise<void>((r) => { this.tweens.add({ targets: s, k: 1, duration: this.o.reduced ? 1 : ms, onUpdate: () => { const v = s.k, u = 1 - v; q.setPosition(u * u * a.x + v * u * (a.x + z.x) + v * v * z.x, u * u * a.y + 2 * u * v * top + v * v * z.y).setAngle(v * 160); }, onComplete: () => r() }); });
    q.destroy();
  }
  /** Un mot qui monte et s'efface. */
  protected pop(x: number, y: number, s: string, bg: string = C.papier, size = this.px(15, 19)) {
    const q = this.etiq(Math.max(26, Math.min(this.W - 26, x)), Math.max(14, y), s, { size, bg, plain: true }).setDepth(850); if (this.o.reduced) return;
    q.setScale(0.3); this.tweens.add({ targets: q, scale: 1, y: Math.max(12, y - 18), duration: 220, ease: "Back.easeOut" }); this.tweens.add({ targets: q, alpha: 0, delay: 950, duration: 240, onComplete: () => q.destroy() });
  }
  /** Le nom de qui vient d'agir, le temps de son action. */
  protected nom(x: number, y: number, i?: number) {
    const s = this.m.seats[i ?? -1]; if (!s) return; const q = this.etiq(0, 0, s.short, { size: this.px(10.5, 13), bg: s.me ? C.or : C.papier, plain: true }).setDepth(845), half = q.width / 2 + 3, odd = (i ?? 0) % 2 ? 0 : q.height + 1, low = this.H - q.height / 2 - 2;
    q.setPosition(Math.max(half, Math.min(this.W - half, x)), y + q.height + 2 > low ? low - odd : y + q.height / 2 + odd); if (!this.o.reduced) this.tweens.add({ targets: q, alpha: 0, delay: 1000, duration: 260, onComplete: () => q.destroy() });
  }
  protected secoue(n = 5) { if (!this.o.reduced) this.cameras.main.shake(200, (n * this.k) / this.scale.width); }
  protected voile(color: string, a = 0.7, ms = 380) { if (this.o.reduced) return; const r = this.add.rectangle(0, 0, this.W, this.H, hex(color), a).setOrigin(0).setDepth(890); this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() }); }
  /** Joue une liste de faits en cascade, sans que quarante élèves fassent durer le récit. */
  protected cascade(list: SceneEvent[], f: (e: SceneEvent, i: number) => Promise<void> | void, gap = 120) { return Promise.all(list.map(async (e, i) => { await this.wait(Math.min(i, 9) * gap); await f(e, i); })); }
  /** Deux papillons de nuit : ils volent autour des lampes. */
  protected phalenes(x: number, y: number, n = 2) { for (let i = 0; i < n; i++) { const q = this.signe("phalene", x + i * 26, y + i * 12, this.px(13, 18), "#6b5236", mix(C.lueur, C.or, 0.3)).setDepth(500).setAlpha(0.9); this.loop(q, { scaleX: q.scaleX * 0.35 }, 130 + i * 20); this.loop(q, { x: q.x + 22 - i * 40, y: q.y - 16 + i * 26 }, 1700 + i * 430); } }
}
