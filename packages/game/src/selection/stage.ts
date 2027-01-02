import * as Phaser from "phaser";
import { C, hex, ringSvg, uri, wordSvg, BALL, HOTBALL } from "./piste";
import { Plan, type Beat, type Img, type Item, type SceneEvent, type SceneModel, type SoundName, type Spot, wide } from "./plan";
import { SCENES } from "./scenes";

export type SelectionOptions = { reduced: boolean; onPick(choice: unknown): void; sound(name: SoundName): void };
const FONT = '"Archivo Variable", system-ui, sans-serif';
type Piece = Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle;
type Solid = Exclude<Item, { k: "hot" }>;

/** Un dessin devient une texture nette, à la densité de l'écran. Rien n'est demandé au réseau. */
async function raster(svg: string, k: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(svg); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(img.width * k)); c.height = Math.max(1, Math.ceil(img.height * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Le stade. Une seule scène Phaser pour tous les modes : elle pose un plan (voir plan.ts), fait
 * glisser chaque pièce vers sa nouvelle place quand le plan change, et joue les temps du récit.
 * Coordonnées en pixels CSS ; la caméra grossit selon la densité de l'écran.
 */
export class SelectionScene extends Phaser.Scene {
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve(); private pieces = new Map<string, { o: Piece; item: Solid }>(); private zones: Phaser.GameObjects.Zone[] = []; private size = new Map<string, number>();
  constructor(private m: SceneModel, private o: SelectionOptions, private W: number, private H: number, private k: number) { super("selection"); }

  create() { this.cam(); void this.show(this.plan(), 0).then(() => { this.up = true; if (this.seen && this.seen !== JSON.stringify(this.m)) void this.show(this.plan(), 0); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(C.nuit); }
  private plan(m: SceneModel = this.m) { const p = new Plan(m, this.W, this.H); SCENES[m.mode].draw(p); return p; }

  set(m: SceneModel) {
    const key = JSON.stringify(m); if (key === this.seen) return;
    this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (this.up) await this.show(this.plan(), 160); }).catch((e) => console.error(e));
  }
  play(events: SceneEvent[], next: SceneModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      // le choix est derrière nous : plus rien à toucher pendant le récit
      this.m = { ...this.m, can: false, picks: [], pick: null };
      if (this.up && this.sys?.isActive()) { const p = this.plan(); await this.show(p, 120); await this.wait(170); await this.tell(SCENES[this.m.mode].tell(p, events, next)); }
      this.m = next; if (this.up) await this.show(this.plan(), 420);
    }).catch((e) => { console.error(e); this.m = next; });
    return this.queue;
  }
  resize(w: number, h: number) {
    if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k);
    this.queue = this.queue.then(async () => { if (this.up) { this.clear(); this.cam(); await this.show(this.plan(), 0); } }).catch(() => {});
  }
  private clear() { this.tweens.killAll(); this.children.removeAll(true); this.pieces.clear(); this.zones = []; }

  // ───── textures ─────
  private async need(list: Iterable<[key: string, svg: string, h: number]>) {
    const jobs: Promise<void>[] = [], asked = new Set<string>();
    for (const [key, svg, h] of list) {
      if (this.textures.exists(key) || asked.has(key)) continue; asked.add(key);
      const natural = Number(/height="([\d.]+)"/.exec(svg)![1]), k = Math.min(4, Math.max(0.5, (h / natural) * 1.1)) * this.k;
      jobs.push(raster(svg, k).then((c) => { if (this.sys?.isActive() && !this.textures.exists(key)) { this.textures.addCanvas(key, c); this.size.set(key, k); } }));
    }
    await Promise.all(jobs);
  }

  // ───── poser un plan ─────
  private async show(p: Plan, ms: number) {
    const solid = p.items.filter((i): i is Solid => i.k !== "hot");
    await this.need(solid.filter((i): i is Img => i.k === "img").map((i) => [i.key, p.art.get(i.key)!, i.h] as [string, string, number]));
    if (!this.sys?.isActive()) return;
    const t = this.o.reduced ? 0 : ms, keep = new Set(solid.map((i) => i.id));
    for (const [id, x] of this.pieces) if (!keep.has(id)) { this.pieces.delete(id); this.tweens.killTweensOf(x.o); if (t) this.tweens.add({ targets: x.o, alpha: 0, duration: t * 0.6, onComplete: () => x.o.destroy() }); else x.o.destroy(); }
    for (const i of solid) this.place(i, t);
    for (const z of this.zones) z.destroy(); this.zones = [];
    for (const i of p.items) if (i.k === "hot") {
      const z = this.add.zone(i.x, i.y, i.w, i.h).setInteractive({ useHandCursor: true }).setDepth(900);
      z.on("pointerdown", () => { this.o.sound("toucher"); this.o.onPick(i.choice); }); this.zones.push(z);
    }
  }
  private place(i: Solid, t: number) {
    const old = this.pieces.get(i.id); if (old && old.item.k !== i.k) { old.o.destroy(); this.pieces.delete(i.id); }
    const was = this.pieces.get(i.id), to: Record<string, unknown> = { x: i.x, y: i.y, alpha: i.a };
    let o: Piece;
    if (i.k === "img") {
      const im = (was?.o as Phaser.GameObjects.Image | undefined) ?? this.add.image(i.x, i.y, i.key), from = { w: im.displayWidth, h: im.displayHeight }; if (im.texture.key !== i.key) im.setTexture(i.key);
      im.setOrigin(i.ox, i.oy); const sx = i.w / im.width, sy = i.h / im.height; to.scaleX = sx; to.scaleY = sy; to.angle = i.r;
      // la texture a pu changer pendant le récit : on repart de la taille affichée
      if (was && from.w) im.setScale(from.w / im.width, from.h / im.height); else im.setScale(sx, sy); o = im;
    } else if (i.k === "txt") {
      const x = (was?.o as Phaser.GameObjects.Text | undefined) ?? this.add.text(i.x, i.y, i.t, { fontFamily: FONT, fontSize: `${i.size}px`, fontStyle: String(i.weight), color: i.c, resolution: this.k });
      x.setText(i.t).setColor(i.c).setOrigin(i.ox, i.oy); let f = i.size; x.setFontSize(`${f}px`);
      while (x.width > i.max && f > i.size * 0.74) x.setFontSize(`${(f -= 0.5)}px`);
      if (x.width > i.max) { let s = i.t; while (s.length > 3 && x.width > i.max) { s = s.slice(0, -1); x.setText(`${s.trimEnd()}.`); } } o = x;
    } else {
      const r = (was?.o as Phaser.GameObjects.Rectangle | undefined) ?? this.add.rectangle(i.x, i.y, 1, 1, hex(i.c)).setOrigin(0).setScale(i.w, i.h); r.setFillStyle(hex(i.c)); to.scaleX = i.w; to.scaleY = i.h; o = r;
    }
    o.setDepth(i.z); this.tweens.killTweensOf(o);
    if (t && was) this.tweens.add({ targets: o, ...to, duration: t, ease: "Cubic.easeInOut" });
    else { o.setPosition(i.x, i.y); if ("angle" in to) o.setAngle(to.angle as number); if ("scaleX" in to) o.setScale(to.scaleX as number, to.scaleY as number); if (t) { o.setAlpha(0); this.tweens.add({ targets: o, alpha: i.a, duration: t }); } else o.setAlpha(i.a); }
    this.pieces.set(i.id, { o, item: i });
  }

  // ───── le récit ─────
  private wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  private to(targets: object, props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : Math.max(1, ms), ease, onComplete: () => r() }); }); }
  private async tell(beats: Beat[]) {
    await this.need([["ballon", BALL, 40], ["ballon-feu", HOTBALL, 60], ...beats.flatMap((b): [string, string, number][] => (b.b === "skin" ? [[b.key, b.svg, (this.pieces.get(b.id)?.item as Img | undefined)?.h ?? this.H * 0.4]] : b.b === "ring" ? [[`rond:${b.c}`, ringSvg(b.c), 120]] : b.b === "cry" ? [[`cri:${b.t}:${b.c}`, wordSvg(b.t, [b.c ?? C.nuit, b.bg ?? C.citron, b.c ?? C.nuit]), 130]] : []))]);
    const along: Promise<void>[] = [];
    for (const b of beats) { if (!this.sys?.isActive()) return; const run = this.beat(b); if (b.with) along.push(run); else await run; }
    await Promise.all(along); await this.wait(260);
  }
  private beat(b: Beat): Promise<void> {
    switch (b.b) {
      case "wait": return this.wait(b.ms);
      case "sound": this.o.sound(b.n); return Promise.resolve();
      case "shake": if (!this.o.reduced) this.cameras.main.shake(200, (b.n * this.k) / this.scale.width); return Promise.resolve();
      case "flash": { if (this.o.reduced) return Promise.resolve(); const r = this.add.rectangle(0, 0, this.W, this.H, hex(b.c), 0.7).setOrigin(0).setDepth(850); this.tweens.add({ targets: r, alpha: 0, duration: 260, onComplete: () => r.destroy() }); return Promise.resolve(); }
      case "skin": { const x = this.pieces.get(b.id); if (x?.item.k === "img" && this.textures.exists(b.key)) { const im = x.o as Phaser.GameObjects.Image, h = im.displayHeight; im.setTexture(b.key); im.setScale(h / im.height); } return Promise.resolve(); }
      case "move": {
        const x = this.pieces.get(b.id); if (!x) return Promise.resolve();
        const p: Record<string, unknown> = {}; if (b.to.x !== undefined) p.x = b.to.x; if (b.to.y !== undefined) p.y = b.to.y; if (b.to.r !== undefined) p.angle = b.to.r; if (b.to.a !== undefined) p.alpha = b.to.a;
        if (b.to.s !== undefined && x.item.k === "img") { const im = x.o as Phaser.GameObjects.Image; p.scaleX = (x.item.w / im.width) * b.to.s; p.scaleY = (x.item.h / im.height) * b.to.s; }
        return this.to(x.o, p, b.ms ?? 300, b.ease);
      }
      case "ball": return this.fly(b.from, b.to, b);
      case "ring": {
        const r = this.add.image(b.at.x, b.at.y, `rond:${b.c}`).setDepth(640), end = (b.size ?? 90) / r.width; r.setScale(end * 0.15);
        if (this.o.reduced) { r.setScale(end); return this.wait(60).then(() => { r.destroy(); }); }
        return Promise.all([this.to(r, { scale: end }, 340, "Cubic.easeOut"), this.to(r, { alpha: 0 }, 420, "Quad.easeIn")]).then(() => { r.destroy(); });
      }
      case "pop": {
        const size = b.size ?? 20, c = b.c ?? C.citron, w = wide(b.t, size) + size, bg = this.add.rectangle(0, 0, w, size * 1.5, hex(C.nuit)), tx = this.add.text(0, 0, b.t, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "900", color: c, resolution: this.k }).setOrigin(0.5);
        // un signe seul (×, ↑) n'a pas d'étiquette : elle cacherait le personnage
        if (b.t.length === 1) { bg.setVisible(false); tx.setFontSize(size * 1.5).setStroke(C.nuit, size * 0.42); }
        bg.width = Math.max(size * 1.4, tx.width + size * 0.8); bg.setOrigin(0.5);
        const x = Math.min(this.W - bg.width / 2 - 4, Math.max(bg.width / 2 + 4, b.at.x)), box = this.add.container(x, Math.max(24, b.at.y), [bg, tx]).setDepth(860); if (this.o.reduced) return this.wait(60);
        box.setScale(0.3); this.tweens.add({ targets: box, alpha: 0, delay: 780, duration: 220, onComplete: () => box.destroy() }); return this.to(box, { scale: 1, y: box.y - 20 }, 220, "Back.easeOut");
      }
      case "cry": return this.cry(b.t, b.c ?? C.nuit, b.bg ?? C.citron);
    }
  }
  private async fly(a: Spot, z: Spot, o: { hot?: boolean; high?: number; ms?: number; size?: number }) {
    // le ballon qui part n'est plus aux pieds de celui qui tire
    for (const [id, x] of this.pieces) if (id.startsWith("ball") && Math.hypot(x.o.x - a.x, x.o.y - a.y) < 60) x.o.setAlpha(0);
    const im = this.add.image(a.x, a.y, o.hot ? "ballon-feu" : "ballon").setDepth(700), size = o.size ?? 26; im.setScale((o.hot ? size * 1.5 : size) / im.height); const cy = Math.min(a.y, z.y) - (o.high ?? 34), s = { t: 0 };
    await new Promise<void>((r) => { this.tweens.add({ targets: s, t: 1, duration: this.o.reduced ? 1 : o.ms ?? 340, ease: "Sine.easeInOut", onUpdate: () => { const t = s.t, u = 1 - t; im.setPosition(u * u * a.x + 2 * u * t * ((a.x + z.x) / 2) + t * t * z.x, u * u * a.y + 2 * u * t * cy + t * t * z.y); if (!o.hot) im.setAngle(t * 540); }, onComplete: () => r() }); });
    im.destroy();
  }
  /** L'annonce du stade : un bandeau traverse l'écran, le mot en couloirs de piste. */
  private async cry(t: string, c: string, bg: string) {
    const h = Math.min(110, this.H * 0.26), y = this.H * 0.5, band = this.add.rectangle(0, 0, this.W * 1.2, h, hex(bg)), top = this.add.rectangle(0, -h / 2 - 7, this.W * 1.2, 5, hex(bg)), low = this.add.rectangle(0, h / 2 + 7, this.W * 1.2, 5, hex(bg)), im = this.add.image(0, 0, `cri:${t}:${c}`), k = Math.min((h * 0.62) / im.height, (this.W * 0.86) / im.width); im.setScale(k);
    const box = this.add.container(this.W / 2, y, [band, top, low, im]).setDepth(870);
    if (this.o.reduced) { await this.wait(60); box.destroy(); return; }
    box.setScale(1, 0.02); im.setX(-this.W * 0.5); this.tweens.add({ targets: im, x: 0, duration: 260, ease: "Cubic.easeOut" }); await this.to(box, { scaleY: 1 }, 170, "Back.easeOut"); await this.wait(620); this.tweens.add({ targets: im, x: this.W * 0.6, duration: 200, ease: "Quad.easeIn" }); await this.to(box, { scaleY: 0.02 }, 190, "Quad.easeIn"); box.destroy();
  }
}
