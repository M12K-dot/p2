import * as Phaser from "phaser";
import { agentSvg } from "./agents";
import { PELLET, RETICLE, STAR, splatSvg } from "./decor";
import { PAPER as P, hex, uri } from "./paper";
import type { FurtiveOptions, SceneEvent, SceneModel, SceneSeat } from "./types";

type Img = Phaser.GameObjects.Image;
export type Art = Record<string, string>;
const COMMON: Art = { reticule: RETICLE, plomb: PELLET, "tache-encre": splatSvg(P.encre, 3), "tache-rouge": splatSvg(P.rouge, 8), "tache-jade": splatSvg(P.jade, 5), "tache-blanc": splatSvg(P.blanc, 6), etoile: STAR };
export const FONT = '"Archivo Variable", system-ui, sans-serif';
const lookKey = (s: SceneSeat, pose: string, tint: string) => `agent-${pose}-${tint}-${Object.values(s.look).join(".")}`;
/** Une réponse ratée, dans chaque mode. */
const MISS = new Set(["rate", "riposte", "ricochet", "coeur-rate", "abri-rate", "observe-rate", "rallie-rate", "cache-rate", "bruit"]);
const TEAM = [P.rouge, P.jade] as const;

/** Un dessin SVG devient une texture nette, à la densité de l'écran. Rien n'est demandé au réseau. */
async function raster(svg: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(svg); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.ceil(img.width * res); c.height = Math.ceil(img.height * res);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Base des six scènes de La Classe Furtive : textures, agents, projectiles, étiquettes, zones à toucher.
 * Coordonnées en pixels CSS ; la caméra grossit selon la densité de l'écran, donc le trait reste net.
 */
export abstract class FurtiveScene extends Phaser.Scene {
  W = 0; H = 0;
  protected readonly res: number;
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve();
  protected spotsHit: Phaser.GameObjects.Zone[] = [];
  constructor(protected m: SceneModel, protected o: FurtiveOptions, w: number, h: number, protected k: number) { super("furtive"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(4, k * 2.2) : k * 1.25; }

  /** Dessins propres à la scène. */
  protected abstract art(): Art;
  protected abstract draw(): void;
  protected abstract tell(events: SceneEvent[], next: SceneModel): Promise<void>;
  protected poses(): { pose: "face" | "dos"; team: boolean }[] { return [{ pose: "dos", team: false }]; }
  protected background(): string { return P.jaune; }

  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(this.background()); }
  private async ready(): Promise<void> {
    const want: Art = { ...COMMON, ...this.art() };
    for (const s of this.m.seats) for (const p of this.poses()) { const c = p.team ? TEAM[s.team] : undefined; want[lookKey(s, p.pose, c ?? "")] = agentSvg(s.look, p.pose, c); }
    const missing = Object.entries(want).filter(([key]) => !this.textures.exists(key));
    await Promise.all(missing.map(async ([key, svg]) => { const c = await raster(svg, this.res); if (this.sys?.isActive() && !this.textures.exists(key)) this.textures.addCanvas(key, c); }));
  }
  private render() {
    if (!this.up || !this.sys?.isActive()) return;
    this.tweens.killAll(); this.children.removeAll(true); this.spotsHit = []; this.cam(); this.draw();
  }
  set(m: SceneModel) {
    const key = JSON.stringify(m); if (key === this.seen) return;
    this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch(() => {});
  }
  play(events: SceneEvent[], next: SceneModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      // le choix est derrière nous : plus de viseur pendant le récit
      this.m = { ...this.m, can: false, picks: [], pick: null };
      if (this.up) { this.render(); if (this.sys?.isActive()) { await this.first(events); await this.tell(events, next); } }
      this.m = next; if (this.up) { await this.ready(); this.render(); }
    }).catch(() => { this.m = next; });
    return this.queue;
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); this.render(); }

  // ───── outils de dessin ─────
  /** Une image, à l'échelle `u` (pixels par unité de dessin). */
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(u / this.res); }
  protected agent(s: SceneSeat, x: number, y: number, h: number, pose: "face" | "dos" = "dos", team = false): Img { return this.img(lookKey(s, pose, team ? TEAM[s.team]! : ""), x, y, h / 118, 0.5, 1); }
  protected rect(x: number, y: number, w: number, h: number, c: string, a = 1) { return this.add.rectangle(x, y, w, h, hex(c), a).setOrigin(0); }
  protected poly(pts: number[], c: string, a = 1) { const g = this.add.graphics(); g.fillStyle(hex(c), a); g.beginPath(); g.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!); g.closePath(); g.fillPath(); return g; }
  protected text(x: number, y: number, t: string, size: number, c: string = P.encre, o: { w?: number; ox?: number; oy?: number; weight?: number } = {}) {
    const x1 = this.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: String(o.weight ?? 800), color: c, resolution: this.k, align: "center" }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    for (let f = size; o.w && x1.width > o.w && f > size * 0.74; ) x1.setFontSize(`${(f -= 0.5)}px`);
    if (o.w && x1.width > o.w) { let s = t; while (s.length > 3 && x1.width > o.w) { s = s.slice(0, -1); x1.setText(`${s.trimEnd()}.`); } }
    return x1;
  }
  /** Étiquette de papier, coupée un peu de travers. */
  protected tag(x: number, y: number, t: string, o: { size?: number; bg?: string; fg?: string; max?: number; ox?: number } = {}) {
    const size = o.size ?? 12, label = this.text(0, 0, t, size, o.fg ?? P.encre, { w: o.max }), w = label.width + size * 0.9, h = size * 1.55, left = -(o.ox ?? 0.5) * w;
    label.setX(left + w / 2);
    const g = this.add.graphics(); g.fillStyle(hex(P.encre), 0.28); g.fillPoints([new Phaser.Geom.Point(left + 2, -h / 2 + 3), new Phaser.Geom.Point(left + w + 3, -h / 2 + 2), new Phaser.Geom.Point(left + w + 1, h / 2 + 3), new Phaser.Geom.Point(left + 1, h / 2 + 2)], true);
    g.fillStyle(hex(o.bg ?? P.blanc)); g.fillPoints([new Phaser.Geom.Point(left, -h / 2 + 1), new Phaser.Geom.Point(left + w + 1, -h / 2 - 1), new Phaser.Geom.Point(left + w - 1, h / 2), new Phaser.Geom.Point(left - 1, h / 2 + 1)], true);
    return this.add.container(x, y, [g, label]).setSize(w, h);
  }
  protected bar(x: number, y: number, w: number, h: number, part: number, c: string, bg: string = P.encre) { this.rect(x, y, w, h, bg); if (part > 0) this.rect(x + 1.5, y + 1.5, Math.max(1, (w - 3) * Math.min(1, part)), h - 3, c); }
  /** Zone à toucher : rend `choice` à la page. */
  protected hot(x: number, y: number, w: number, h: number, choice: unknown) {
    if (!this.m.can) return;
    const z = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).setDepth(900);
    z.on("pointerdown", () => { this.o.sound("papier"); this.o.onPick(choice); }); this.spotsHit.push(z);
  }
  protected aim(x: number, y: number, size: number) { const r = this.img("reticule", x, y, size / 100).setDepth(800); if (!this.o.reduced) this.tweens.add({ targets: r, scale: r.scale * 1.09, angle: 45, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); return r; }
  /** Une légère vie dans le décor. Rien si l'élève a demandé moins d'animations. */
  protected sway(targets: object | object[], o: { angle?: number; y?: string; ms?: number }) { if (!this.o.reduced) this.tweens.add({ targets, ...(o.angle ? { angle: { from: -o.angle, to: o.angle } } : {}), ...(o.y ? { y: o.y } : {}), duration: o.ms ?? 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }

  // ───── outils de récit ─────
  /** D'abord soi : un raté se voit seul, avant ce que font les autres. Ces mots restent lisibles même sans animation. */
  private async first(events: SceneEvent[]) {
    const say = async (t: string, bg: string, size: number) => { const l = this.tag(this.W / 2, this.H * 0.42, t, { size, bg, fg: P.blanc, max: this.W - 48 }).setDepth(895); if (!this.o.reduced) { l.setScale(1.5); this.tweens.add({ targets: l, scale: 1, duration: 180, ease: "Back.easeOut" }); } await new Promise<void>((r) => this.time.delayedCall(950, () => r())); l.destroy(); };
    if (events.some((e) => MISS.has(e.k) && e.s !== undefined && e.s === this.m.me)) { this.o.sound("rate"); await say(this.m.words.miss, P.rouge, this.W > 640 ? 40 : 30); }
    if (events.some((e) => e.k === "retenue")) await say(this.m.words.held, P.encre, this.W > 640 ? 22 : 15);
  }
  /** Le raté d'un agent, chez lui : rien ne part vers la cible. */
  protected missed(a: { x: number; y: number }) { this.o.sound("rate"); this.pop(a.x, a.y - 12, "x", P.rouge, 15); }
  /** Un chiffre, avec le nom de qui l'a fait. Dans une grande classe, seulement le sien. */
  protected by(seat: number, n: number, shots: number) { const s = this.m.seats[seat]; return s && (s.me || shots <= 6) ? `${s.me ? this.m.words.you : s.short} ${n}` : String(n); }
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  /** Une boulette d'encre en cloche, puis sa tache. */
  protected async shoot(a: { x: number; y: number }, b: { x: number; y: number }, o: { good?: boolean; color?: "encre" | "rouge" | "jade" | "blanc"; ms?: number } = {}) {
    const p = this.img("plomb", a.x, a.y, 0.9).setDepth(700), ms = o.ms ?? 340, top = Math.min(a.y, b.y) - 46;
    this.o.sound("tir");
    await new Promise<void>((r) => { const s = { t: 0 }; this.tweens.add({ targets: s, t: 1, duration: this.o.reduced ? 1 : ms, onUpdate: () => { const t = s.t, u = 1 - t; p.setPosition(u * u * a.x + 2 * u * t * ((a.x + b.x) / 2) + t * t * b.x, u * u * a.y + 2 * u * t * top + t * t * b.y); }, onComplete: () => r() }); });
    p.destroy(); this.burst(b.x, b.y, o.color ?? "encre", o.good === false ? 0.45 : 0.95);
  }
  protected burst(x: number, y: number, color: "encre" | "rouge" | "jade" | "blanc", u = 1) {
    this.o.sound("tache"); const s = this.img(`tache-${color}`, x, y, u).setDepth(650).setAngle((x * 7 + y * 3) % 360), end = s.scale; s.setScale(end * 0.2);
    this.tweens.add({ targets: s, scale: end, duration: this.o.reduced ? 1 : 130, ease: "Back.easeOut" }); return s;
  }
  /** Chiffre qui monte. */
  protected pop(x: number, y: number, t: string, c: string = P.encre, size = 20) {
    const l = this.tag(x, y, t, { size, bg: c === P.encre ? P.blanc : c, fg: c === P.encre ? P.encre : c === P.jaune || c === P.blanc ? P.encre : P.blanc }).setDepth(850);
    if (this.o.reduced) return; l.setScale(0.4); this.tweens.add({ targets: l, scale: 1, y: y - 22, duration: 260, ease: "Back.easeOut" }); this.tweens.add({ targets: l, alpha: 0, delay: 900, duration: 260 });
  }
  protected shake(n = 6) { if (!this.o.reduced) this.cameras.main.shake(220, (n * this.k) / this.scale.width); }
  protected flash(c: string) { if (this.o.reduced) return; const r = this.rect(0, 0, this.W, this.H, c, 0.6).setDepth(890); this.tweens.add({ targets: r, alpha: 0, duration: 260, onComplete: () => r.destroy() }); }

  /** Rangée d'agents vus de dos, au premier plan ; le joueur au milieu, plus grand. Rend la place de chacun. */
  protected row(list: SceneSeat[], y: number, h: number, o: { from?: number; to?: number; max?: number; pose?: "face" | "dos"; team?: boolean } = {}): Map<number, { x: number; y: number; img: Img }> {
    const max = o.max ?? Math.max(4, Math.floor(this.W / 58)), mine = list.find((s) => s.me), others = list.filter((s) => !s.me).slice(0, max - (mine ? 1 : 0)), half = Math.ceil(others.length / 2);
    const line = [...others.slice(0, half), ...(mine ? [mine] : []), ...others.slice(half)], a = o.from ?? 0, b = o.to ?? this.W, gap = Math.min(h * 0.95, (b - a) / line.length), out = new Map<number, { x: number; y: number; img: Img }>();
    line.forEach((s, i) => { const x = (a + b) / 2 + (i - (line.length - 1) / 2) * gap, big = s.me ? 1.16 : 1, img = this.agent(s, x, y, h * big, o.pose ?? "dos", o.team).setDepth(s.me ? 520 : 500); out.set(s.i, { x, y: y - h * big * 0.62, img }); });
    // au-delà de la rangée, on tire depuis le bord : personne n'est oublié du récit
    for (const s of list) if (!out.has(s.i)) { const img = this.agent(s, s.i % 2 ? b - 8 : a + 8, y + h * 0.35, h * 0.8, o.pose ?? "dos", o.team).setDepth(480); out.set(s.i, { x: img.x, y: y - h * 0.3, img }); }
    return out;
  }
}
