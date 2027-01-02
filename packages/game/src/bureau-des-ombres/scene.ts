import * as Phaser from "phaser";
import { BLANK, CROSS, EYE, LAMP, MEDAL, PIN, STAMP } from "./decor";
import { INK as I, hex, uri } from "./encre";
import { detectiveSvg } from "./gens";
import type { OmbreEvent, OmbreModel, OmbreOptions, OmbreSeat } from "./types";

export type Img = Phaser.GameObjects.Image;
export type Art = Record<string, string>;
export type Box = { x: number; y: number; w: number; h: number };
export const FONT = '"Archivo Variable", system-ui, sans-serif', TYPE = 'Georgia, "Noto Serif", serif';
const COMMON: Art = { lampe: LAMP, punaise: PIN, croix: CROSS, tampon: STAMP, oeil: EYE, medaille: MEDAL, jeton: BLANK };
const face = (s: OmbreSeat, team: boolean) => `det-${team ? s.team : "n"}-${Object.values(s.look).join(".")}`;

async function raster(svg: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(svg); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.ceil(img.width * res); c.height = Math.ceil(img.height * res);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Ce qu'une réponse ratée laisse dans le récit. Rien ne part : la scène le dit d'abord, puis montre les autres. */
const MISSED = new Set(["piste-froide", "silence", "scelle-tient", "bredouille", "objection", "etude-ratee", "mandat-refuse", "cachet", "sans-reponse", "marge-vide", "pas-ecoute", "tiroir-ferme", "scelles-rates", "fouille-vaine", "cle-coincee", "muet", "leurre-rate", "micro-coupe", "accusation-perdue", "indice-ferme"]);
/**
 * Base des scènes du Bureau : une pièce sombre, une lumière de store qui la traverse, une lampe
 * qui se pose sur ce qu'on choisit, un fil rouge entre les choses. Coordonnées en pixels CSS.
 */
export abstract class OmbreScene extends Phaser.Scene {
  W = 0; H = 0; protected readonly res: number;
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve();
  constructor(protected m: OmbreModel, protected o: OmbreOptions, w: number, h: number, protected k: number) { super("ombre"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(4, k * 2.4) : k * 1.6; }
  protected abstract art(): Art;
  protected abstract draw(): void;
  protected abstract tell(ev: OmbreEvent[], next: OmbreModel): Promise<void>;
  /** Portraits aux couleurs de leur agence. */
  protected teamed() { return false; }
  protected ground(): string { return I.petrole; }
  protected get big() { return this.W > 620; }

  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(this.ground()); }
  private async ready() {
    const want: Art = { ...COMMON, ...this.art() }; for (const s of this.m.seats) want[face(s, this.teamed())] = detectiveSvg(s.look, this.teamed() ? s.team : undefined);
    await Promise.all(Object.entries(want).filter(([k]) => !this.textures.exists(k)).map(async ([k, d]) => { const c = await raster(d, this.res); if (this.sys?.isActive() && !this.textures.exists(k)) this.textures.addCanvas(k, c); }));
  }
  private render() { if (!this.up || !this.sys?.isActive()) return; this.tweens.killAll(); this.children.removeAll(true); this.cam(); this.draw(); }
  set(m: OmbreModel) { const key = JSON.stringify(m); if (key === this.seen) return; this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch(() => {}); }
  play(ev: OmbreEvent[], next: OmbreModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      this.m = { ...this.m, can: false, picks: [], pick: this.after() };
      if (this.up) { this.render(); if (this.sys?.isActive()) { const mine = ev.filter((e) => MISSED.has(e.k) && e.s === this.m.me); await this.miss(mine.length > 0, ev.some((e) => e.k === "retenue")); await this.tell(ev.filter((e) => !mine.includes(e)), next); } await this.shutters(true); }
      this.m = next; if (this.up) { await this.ready(); this.render(); await this.shutters(false); }
    }).catch(() => { this.m = next; });
    return this.queue;
  }
  /** La lampe baisse, un mot, et rien d'autre : ni objet qui vole, ni tampon. */
  private async miss(mine: boolean, held: boolean) {
    if (!mine && !held) return; const veil = this.rect(0, 0, this.W, this.H, I.noir, 0.62).setDepth(955), y = this.H * 0.44, size = this.big ? 34 : 24; this.o.sound("faux"); const said = [veil as Phaser.GameObjects.GameObject];
    if (mine) said.push(this.plate(this.W / 2, y, this.m.words.missed, { size, bg: I.pale, fg: I.noir, max: this.W - 20 }).setDepth(956)); if (held) said.push(this.plate(this.W / 2, y + (mine ? size * 1.7 : 0), this.m.words.held, { size: this.big ? 17 : 12.5, bg: I.noir, max: this.W - 16 }).setDepth(956));
    await this.wait(held ? 1500 : 900); for (const x of said) x.destroy();
  }
  /** Ce qui reste montré du choix pendant le récit. */
  protected after(): unknown { return null; }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); this.render(); }

  // ───── dessiner ─────
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(u / this.res); }
  protected rect(x: number, y: number, w: number, h: number, c: string, a = 1) { return this.add.rectangle(x, y, w, h, hex(c), a).setOrigin(0); }
  protected poly(pts: number[], c: string, a = 1) { const g = this.add.graphics(); g.fillStyle(hex(c), a); g.beginPath(); g.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!); g.closePath(); g.fillPath(); return g; }
  protected line(x1: number, y1: number, x2: number, y2: number, c: string, w: number, a = 1) { const g = this.add.graphics(); g.lineStyle(w, hex(c), a); g.lineBetween(x1, y1, x2, y2); return g; }
  protected text(x: number, y: number, t: string, size: number, c: string = I.pale, o: { w?: number; ox?: number; oy?: number; weight?: number; type?: boolean } = {}) {
    const b = this.add.text(x, y, t, { fontFamily: o.type ? TYPE : FONT, fontSize: `${size}px`, fontStyle: o.type ? "bold" : String(o.weight ?? 700), color: c, resolution: this.k, align: "center" }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    for (let f = size; o.w && b.width > o.w && f > size * 0.72; ) b.setFontSize(`${(f -= 0.5)}px`);
    if (o.w && b.width > o.w) { let s = t; while (s.length > 3 && b.width > o.w) { s = s.slice(0, -1); b.setText(`${s.trimEnd()}.`); } }
    return b;
  }
  /** Plaque gravée : le nom d'une personne, d'un lieu, d'une matière. */
  protected plate(x: number, y: number, t: string, o: { size?: number; bg?: string; fg?: string; max?: number; ox?: number; type?: boolean } = {}) {
    const size = o.size ?? 11, l = this.text(0, 0, t, size, o.fg ?? I.pale, { w: o.max ? o.max - size : undefined, type: o.type }), w = l.width + size, h = size * 1.6, left = -(o.ox ?? 0.5) * w; l.setX(left + w / 2);
    return this.add.container(x, y, [this.add.rectangle(left, -h / 2, w, h, hex(o.bg ?? I.noir)).setOrigin(0), l]).setSize(w, h);
  }
  protected person(s: OmbreSeat, x: number, y: number, h: number): Img { return this.img(face(s, this.teamed()), x, y, h / 112, 0.5, 1); }
  /** La pièce : le mur, la lumière du store qui le raye, l'ombre au pied. */
  protected room(o: { floor?: number; light?: string; alpha?: number } = {}) {
    const W = this.W, H = this.H, n = Math.max(7, Math.round(H / 44)), g = this.add.graphics(); g.fillStyle(hex(o.light ?? I.brouillard), o.alpha ?? 0.13);
    for (let i = 0; i < n; i++) { const y = (i / n) * H * 1.05 - 10, t = (H / n) * (0.6 - 0.2 * (i / n)); g.fillPoints([new Phaser.Geom.Point(0, y + W * 0.11), new Phaser.Geom.Point(W, y), new Phaser.Geom.Point(W, y + t), new Phaser.Geom.Point(0, y + t + W * 0.11)], true); }
    if (!this.o.reduced) this.tweens.add({ targets: g, alpha: { from: 1, to: 0.72 }, duration: 3400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    if (o.floor) { this.rect(0, H * o.floor, W, H * (1 - o.floor) + 1, I.brume); this.rect(0, H * o.floor, W, 4, I.noir); }
  }
  /** Le halo de la lampe sur ce qu'on vise. */
  protected spot(x: number, y: number, r: number, depth = 50) { const g = this.add.graphics({ x, y }).setDepth(depth); g.fillStyle(hex(I.lampe), 0.3).fillCircle(0, 0, r * 1.22); g.fillStyle(hex(I.lampe), 0.95).fillCircle(0, 0, r); if (!this.o.reduced) this.tweens.add({ targets: g, scale: 1.05, duration: 620, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); return g; }
  /** Le fil rouge, tendu d'une punaise à l'autre. */
  protected thread(pts: { x: number; y: number }[], depth = 300, w = 2.4) {
    const g = this.add.graphics().setDepth(depth); g.lineStyle(w + 1.6, hex(I.noir), 0.35); for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1]!.x + 1, pts[i - 1]!.y + 2.5, pts[i]!.x + 1, pts[i]!.y + 2.5);
    g.lineStyle(w, hex(I.rouge)); for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1]!.x, pts[i - 1]!.y, pts[i]!.x, pts[i]!.y);
    for (const q of pts) this.img("punaise", q.x, q.y, 0.62, 0.5, 0.35).setDepth(depth + 1); return g;
  }
  protected hot(b: Box, choice: unknown) { if (!this.m.can) return; const z = this.add.zone(b.x, b.y, b.w, b.h).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(900); z.on("pointerdown", () => { this.o.sound("lampe"); this.o.onPick(choice); }); }
  /** Les enquêteurs au bas de la scène ; rend la place de chacun. */
  protected crew(y: number, h: number, o: { max?: number; label?: (s: OmbreSeat) => { t: string; bg?: string; fg?: string } | null; lit?: number | null; hot?: (s: OmbreSeat) => unknown } = {}): Map<number, { x: number; y: number; img: Img }> {
    const all = this.m.seats, per = Math.min(all.length, o.max ?? Math.max(5, Math.floor(this.W / 50))), rows = Math.ceil(all.length / per), size = rows > 1 ? h * 0.72 : h, out = new Map<number, { x: number; y: number; img: Img }>();
    all.forEach((s, i) => {
      const r = Math.floor(i / per), n = Math.min(per, all.length - r * per), gap = Math.min(size * 1.05, this.W / per), x = this.W / 2 + ((i % per) - (n - 1) / 2) * gap, b = y - (rows - 1 - r) * size * 0.56;
      if (o.lit === s.i) this.spot(x, b - size * 0.5, size * 0.46, 390 + r * 10); const img = this.person(s, x, b, size).setDepth(400 + r * 10), l = o.label?.(s) ?? { t: s.me ? this.m.words.you : s.short }; out.set(s.i, { x, y: b - size * 0.55, img });
      if (l) this.plate(x, b - size * 0.04, l.t, { size: this.big ? 12.5 : 9.5, max: gap - 3, bg: l.bg ?? (s.me ? I.lampe : I.noir), fg: l.fg ?? (s.me && !l.bg ? I.noir : I.pale) }).setDepth(405 + r * 10);
      const c = o.hot?.(s); if (c) this.hot({ x: x - gap / 2, y: b - size, w: gap, h: size }, c);
    });
    return out;
  }

  // ───── raconter ─────
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  /** Le store se ferme sur la manche, puis s'ouvre sur la suivante. */
  private async shutters(close: boolean) {
    if (this.o.reduced || !this.sys?.isActive()) return; if (close) this.o.sound("store");
    const n = Math.max(6, Math.round(this.H / 50)), h = this.H / n + 1, bars = Array.from({ length: n }, (_, i) => this.rect(0, (i * this.H) / n, this.W, h, I.noir).setDepth(990).setScale(1, close ? 0 : 1));
    await this.move(bars, { scaleY: close ? 1 : 0, delay: this.tweens.stagger(16, {}) }, 170, "Quad.easeInOut"); if (!close) for (const b of bars) b.destroy();
  }
  /** Une carte claire monte au centre, se lit, puis s'efface. */
  protected async show(key: string, caption: string, o: { good?: boolean; stamp?: boolean; ms?: number } = {}) {
    const s = Math.min(150, this.W * 0.42, this.H * 0.5), c = this.add.container(this.W / 2, this.H * 0.62).setDepth(860).setAlpha(0), bg = this.add.rectangle(3, 5, s, s * 1.14, hex(I.noir), 0.5), card = this.add.rectangle(0, 0, s, s * 1.14, hex(I.pale));
    const im = this.img(key, 0, -s * 0.12, 1); im.setScale((s * 0.62) / Math.max(im.width, im.height)); const t = this.text(0, s * 0.4, caption, s > 120 ? 14 : 12, I.noir, { w: s - 12, type: true }); c.add([bg, card, im, t]); c.setAngle(-5);
    this.o.sound(o.good === false ? "faux" : "papier"); await this.move(c, { y: this.H * 0.46, alpha: 1, angle: -1.5 }, 260, "Back.easeOut"); if (o.stamp !== undefined) { const st = this.img(o.stamp ? "tampon" : "croix", this.W / 2 + s * 0.28, this.H * 0.46 - s * 0.3, 1.1).setDepth(870).setAngle(-14); const z = st.scale; st.setScale(z * 2.2); this.o.sound("marteau"); await this.move(st, { scale: z }, 150, "Quad.easeIn"); this.shake(4); this.time.delayedCall(700, () => st.destroy()); }
    await this.wait(o.ms ?? 640); await this.move(c, { y: this.H * 0.3, alpha: 0 }, 200, "Quad.easeIn"); c.destroy();
  }
  protected say(x: number, y: number, t: string, o: { bg?: string; fg?: string; size?: number } = {}) { const l = this.plate(x, y, t, { size: o.size ?? 15, bg: o.bg ?? I.pale, fg: o.fg ?? I.noir, max: this.W - 20 }).setDepth(880); l.x = Math.max(l.width / 2 + 4, Math.min(this.W - l.width / 2 - 4, l.x)); if (!this.o.reduced) { l.setAlpha(0); this.tweens.add({ targets: l, alpha: 1, y: y - 14, duration: 180 }); this.tweens.add({ targets: l, alpha: 0, delay: 950, duration: 220 }); } return l; }
  protected shake(n = 5) { if (!this.o.reduced) this.cameras.main.shake(200, (n * this.k) / this.scale.width); }
  /** Un éclair dehors : la pièce blanchit une seconde. */
  protected async lightning() { this.o.sound("tonnerre"); if (this.o.reduced) return; const r = this.rect(0, 0, this.W, this.H, I.pale, 0.85).setDepth(950); await this.move(r, { alpha: 0 }, 420); r.destroy(); }
  /** Tout s'éteint, sauf un point. */
  protected async only(x: number, y: number, r: number) { const g = this.add.graphics().setDepth(840), s = { r: Math.max(this.W, this.H) }; this.o.sound("lampe"); await new Promise<void>((done) => { this.tweens.add({ targets: s, r, duration: this.o.reduced ? 1 : 620, ease: "Cubic.easeInOut", onUpdate: () => { g.clear(); g.fillStyle(hex(I.noir), 0.88); const n = 40, R = Math.max(this.W, this.H) * 2; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2 + 0.002; g.fillPoints([new Phaser.Geom.Point(x + Math.cos(a) * s.r, y + Math.sin(a) * s.r), new Phaser.Geom.Point(x + Math.cos(a) * R, y + Math.sin(a) * R), new Phaser.Geom.Point(x + Math.cos(b) * R, y + Math.sin(b) * R), new Phaser.Geom.Point(x + Math.cos(b) * s.r, y + Math.sin(b) * s.r)], true); } }, onComplete: () => done() }); }); }
}
