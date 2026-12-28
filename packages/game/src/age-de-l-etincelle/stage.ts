import * as Phaser from "phaser";
import { artisanSvg, type Outil } from "./artisans";
import { M, hex, uri } from "./mineral";
import { OBJETS, objet, type Objet } from "./objets";
import { TEAMS, type SceneEvent, type SceneModel, type SceneSeat, type SparkOptions } from "./types";

type Img = Phaser.GameObjects.Image;
export type Crew = Map<number, { x: number; y: number; img: Img }>;
export const FONT = '"Archivo Variable", system-ui, sans-serif';
const lookKey = (s: SceneSeat, kind: string) => `artisan-${kind}-${Object.values(s.look).join(".")}`;
export type Pose = { kind: string; tool?: Outil; team?: boolean; dos?: boolean };

/** Un dessin SVG devient une texture nette, à la densité de l'écran. Rien n'est demandé au réseau. */
async function raster(svg: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(svg); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.ceil(img.width * res); c.height = Math.ceil(img.height * res);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Les faits qui racontent une réponse ratée, dans les quinze modes. */
const RATES = new Set(["recolte-rate", "souffle-rate", "marteau-rate", "geste-rate", "lecture-ratee", "creuse-rate", "troc-rate", "egare", "cueille-rate", "panne", "economie-ratee", "grippe", "impasse", "enseigne-rate", "loupe", "grain", "regle-rate", "produit-rate", "batit-rate", "offre-ratee", "bafouille", "doute-rate", "arret", "plant-rate", "filtre-rate", "etude-ratee", "achat-rate", "invendu", "chantier-rate"]);
/**
 * Base des scènes de la vallée : une coupe de terrain, le ciel en haut, les couches de roche en bas.
 * Coordonnées en pixels CSS ; la caméra grossit selon la densité de l'écran, donc le trait reste net.
 */
export abstract class SparkScene extends Phaser.Scene {
  W = 0; H = 0;
  protected readonly res: number;
  protected crew: Crew = new Map();
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve();
  constructor(protected m: SceneModel, protected o: SparkOptions, w: number, h: number, protected k: number) { super("etincelle"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(3.2, k * 1.8) : k * 1.1; }

  /** Objets employés par la scène, et dessins à elle. */
  protected abstract needs(): readonly Objet[];
  protected own(): Record<string, string> { return {}; }
  protected poses(): Pose[] { return [{ kind: "debout" }]; }
  protected abstract draw(): void;
  protected abstract tell(events: SceneEvent[], next: SceneModel): Promise<void>;
  protected sky(): string { return M.ciel; }
  protected get big() { return this.W > 640; }

  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(this.sky()); }
  private async ready(): Promise<void> {
    const want: Record<string, string> = { ...Object.fromEntries(this.needs().map((n) => [n, objet(n)])), ...this.own() };
    for (const s of this.m.seats) for (const p of this.poses()) want[lookKey(s, p.team ? `${p.kind}-${s.team}` : p.kind)] = artisanSvg(s.look, { tool: p.tool, dos: p.dos, team: p.team ? TEAMS[s.team] : undefined });
    await Promise.all(Object.entries(want).filter(([key]) => !this.textures.exists(key)).map(async ([key, svg]) => { const c = await raster(svg, this.res); if (this.sys?.isActive() && !this.textures.exists(key)) this.textures.addCanvas(key, c); }));
  }
  private render() {
    if (!this.up || !this.sys?.isActive()) return;
    this.tweens.killAll(); this.children.removeAll(true); this.crew = new Map(); this.cam(); this.draw();
  }
  set(m: SceneModel) {
    const key = JSON.stringify(m); if (key === this.seen) return;
    this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch(() => {});
  }
  play(events: SceneEvent[], next: SceneModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      // le choix est fait : plus rien à toucher pendant le récit
      this.m = { ...this.m, can: false, picks: [], pick: null };
      if (this.up) { this.render(); if (this.sys?.isActive()) await this.tell(await this.ownMiss(events), next); }
      this.m = next; if (this.up) { await this.ready(); this.render(); }
    }).catch(() => { this.m = next; });
    return this.queue;
  }
  /** Ta réponse ratée se montre d'abord, seule : la suite vient des autres, et on ne peut pas s'y tromper. */
  private async ownMiss(events: SceneEvent[]) {
    const rest = events.filter((e) => e.k !== "retenue" && !(e.s === this.m.me && RATES.has(e.k)));
    if (this.m.me !== null && events.some((e) => e.s === this.m.me && RATES.has(e.k))) { this.miss(this.m.me); await this.wait(720); }
    return rest;
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); this.render(); }

  // ───── dessiner ─────
  /** Un dessin de 100 unités de côté, haut de `size` pixels. */
  protected thing(key: string, x: number, y: number, size: number, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(size / 100 / this.res); }
  protected artisan(s: SceneSeat, x: number, y: number, h: number, pose: Pose = this.poses()[0]!): Img { return this.add.image(x, y, lookKey(s, pose.team ? `${pose.kind}-${s.team}` : pose.kind)).setOrigin(0.5, 1).setScale(h / 130 / this.res); }
  protected poly(pts: number[], fill: string, o: { a?: number; line?: number; ink?: string } = {}) {
    const q = this.add.graphics(), path = () => { q.beginPath(); q.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) q.lineTo(pts[i]!, pts[i + 1]!); q.closePath(); };
    q.fillStyle(hex(fill), o.a ?? 1); path(); q.fillPath(); if (o.line) { q.lineStyle(o.line, hex(o.ink ?? M.basalte), 1); path(); q.strokePath(); }
    return q;
  }
  /** Une couche de roche, du bord gauche au bord droit, au profil irrégulier mais toujours le même. */
  protected stratum(y: number, fill: string, seed: number, o: { amp?: number; cut?: string; line?: number } = {}) {
    const n = Math.max(5, Math.round(this.W / 90)), amp = o.amp ?? 6, pts: number[] = [];
    for (let i = 0; i <= n; i++) pts.push(-4 + ((this.W + 8) * i) / n, y + Math.sin(seed * 3.7 + i * 2.1) * amp + Math.sin(seed + i * 5.3) * amp * 0.5);
    this.poly([...pts, this.W + 4, this.H + 4, -4, this.H + 4], fill, { line: o.line ?? 3 });
    if (o.cut) { const q = this.add.graphics(); q.fillStyle(hex(o.cut), 0.5); for (let i = 0; i < n * 3; i++) { const x = ((i * 61 + seed * 37) % Math.ceil(this.W)), yy = y + amp * 2.2 + ((i * 29 + seed * 13) % 26), l = 9 + ((i * 17) % 13); q.fillTriangle(x, yy, x + l, yy - 1.8, x + l * 0.7, yy + 1.8); } }
  }
  protected text(x: number, y: number, s: string, size: number, color: string = M.basalte, o: { w?: number; ox?: number; oy?: number; weight?: number } = {}) {
    const l = this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: String(o.weight ?? 750), color, resolution: this.k, align: "center", padding: { top: 2, bottom: 3 } }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    for (let q = size; o.w && l.width > o.w && q > size * 0.76; ) l.setFontSize(`${(q -= 0.5)}px`);
    if (o.w && l.width > o.w) { let cut = s; while (cut.length > 3 && l.width > o.w) { cut = cut.slice(0, -1); l.setText(`${cut.trimEnd()}.`); } }
    return l;
  }
  /** Une plaque rivetée qui porte quelques mots. */
  protected plate(x: number, y: number, s: string, o: { size?: number; bg?: string; fg?: string; max?: number } = {}) {
    const size = o.size ?? 12, bg = o.bg ?? M.craie, l = this.text(0, 0, s, size, o.fg ?? (([M.basalte, M.cobalt, M.malachite, M.cinabre, M.fonte, M.nuit] as string[]).includes(bg) ? M.craie : M.basalte), { w: o.max }), w = l.width + size * 1.1, h = size * 1.6, q = this.add.graphics(), r = Math.min(5, h * 0.2);
    q.fillStyle(hex(M.basalte)); q.fillRoundedRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 5, r + 2); q.fillStyle(hex(bg)); q.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    return this.add.container(x, y, [q, l]).setSize(w, h);
  }
  /** Une jauge gravée : fond de basalte, crans clairs. */
  protected gauge(x: number, y: number, w: number, h: number, part: number, fill: string, ticks = 0) {
    const q = this.add.graphics(); q.fillStyle(hex(M.basalte)); q.fillRoundedRect(x, y, w, h, 3); q.fillStyle(hex(fill)); const full = Math.max(0, Math.min(1, part)) * (w - 5); if (full > 0) q.fillRect(x + 2.5, y + 2.5, full, h - 5);
    q.fillStyle(hex(M.basalte)); for (let i = 1; i < ticks; i++) q.fillRect(x + 2.5 + ((w - 5) * i) / ticks - 1, y + 2, 2, h - 4); return q;
  }
  /** Une dalle à toucher : un objet, un nom, un nombre. C'est l'établi commun à plusieurs modes. */
  protected slab(x: number, y: number, w: number, h: number, o: { icon: string; label?: string; count?: string; bg?: string; on?: boolean; off?: boolean; choice?: unknown; friends?: number[]; size?: number }) {
    const d = Math.min(12, w * 0.12), pts = [x + d, y, x + w - d, y, x + w, y + d, x + w, y + h - d, x + w - d, y + h, x + d, y + h, x, y + h - d, x, y + d];
    this.poly(pts.map((v, i) => v + (i % 2 ? 4 : 0)), M.basalte); this.poly(pts, o.on ? M.soufre : o.bg ?? M.craie, { line: o.on ? 4 : 2.5 });
    const lab = o.label ? (this.big ? 15 : 11.500) : 0, size = o.size ?? Math.min(w * 0.72, h - (lab ? lab * 1.9 : 0) - 10), icon = this.thing(o.icon, x + w / 2, y + (h - (lab ? lab * 1.7 : 0)) / 2 + 1, size); if (o.off) icon.setAlpha(0.35);
    if (o.label) this.text(x + w / 2, y + h - lab * 0.95 - 2, o.label, lab, M.basalte, { w: w - 10 }).setAlpha(o.off ? 0.5 : 1);
    if (o.count) { const q = this.plate(0, 0, o.count, { size: this.big ? 15 : 12, bg: M.basalte, fg: M.soufre }).setDepth(40); q.setPosition(x + w - q.width / 2 - 3, y + q.height / 2 + 1); }
    this.friends(o.friends ?? [], x + 12, y + h * 0.3); if (o.choice !== undefined && !o.off) this.hot(x + w / 2, y + h / 2, w, h, o.choice);
    return icon;
  }
  /** Petites têtes des compagnons qui ont choisi le même endroit. */
  protected friends(list: number[], x: number, y: number) { const h = this.big ? 46 : 30; list.slice(0, 4).forEach((i, k) => { const s = this.m.seats[i]; if (s) this.artisan(s, x + k * h * 0.4, y + 12, h).setDepth(60); }); }
  protected mates(test: (c: Record<string, unknown>) => boolean): number[] { return this.m.picks.filter((p) => p.choice && test(p.choice as Record<string, unknown>)).map((p) => p.seat); }
  /** Zone à toucher : rend `choice` à la page. Jamais plus petite qu'un doigt. */
  protected hot(x: number, y: number, w: number, h: number, choice: unknown) {
    if (!this.m.can) return;
    this.add.zone(x, y, Math.max(44, w), Math.max(44, h)).setInteractive({ useHandCursor: true }).setDepth(900).on("pointerdown", () => { this.o.sound("touche"); this.o.onPick(choice); });
  }
  /** Les artisans, debout sur la ligne `y`. Le joueur est au milieu, un peu plus grand. Peut être appelé deux fois, une par côté. */
  protected line(list: SceneSeat[], y: number, h: number, o: { from?: number; to?: number; pose?: Pose; max?: number } = {}) {
    const a = o.from ?? 0, z = o.to ?? this.W, max = o.max ?? Math.max(3, Math.floor((z - a) / (h * 0.52))), mine = list.find((s) => s.me), others = list.filter((s) => !s.me), shown = others.slice(0, max - (mine ? 1 : 0)), half = Math.ceil(shown.length / 2);
    const row = [...shown.slice(0, half), ...(mine ? [mine] : []), ...shown.slice(half)], gap = Math.min(h * 0.72, (z - a) / Math.max(1, row.length));
    row.forEach((s, i) => { const x = (a + z) / 2 + (i - (row.length - 1) / 2) * gap, q = s.me ? 1.14 : 1, img = this.artisan(s, x, y, h * q, o.pose).setDepth(s.me ? 120 : 110); this.crew.set(s.i, { x, y: y - h * q * 0.55, img }); this.breathe(img, s.i); });
    // au-delà de la rangée, les autres agissent depuis le bord : personne n'est oublié du récit
    for (const s of others.slice(max - (mine ? 1 : 0))) this.crew.set(s.i, { x: s.i % 2 ? z - 6 : a + 6, y: y - h * 0.4, img: this.artisan(s, s.i % 2 ? z - 6 : a + 6, y, h * 0.8, o.pose).setDepth(100).setAlpha(0) });
  }
  protected from(i?: number) { return this.crew.get(i ?? -1) ?? { x: this.W / 2, y: this.H * 0.7, img: null as unknown as Img }; }

  // ───── faire vivre ─────
  private breathe(img: Img, i: number) { if (!this.o.reduced) this.tweens.add({ targets: img, scaleY: img.scaleY * 1.025, duration: 900 + ((i * 137) % 500), yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }
  protected loop(targets: object | object[], props: Record<string, unknown>, ms: number, o: { yoyo?: boolean; ease?: string } = {}) { if (!this.o.reduced) this.tweens.add({ targets, ...props, duration: ms, yoyo: o.yoyo ?? true, repeat: -1, ease: o.ease ?? "Sine.easeInOut" }); }
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { const w = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!w) r(); }); }
  /** Un artisan agit : il saute sur place et son nom s'affiche. Jamais appelé sur une réponse ratée. */
  protected hop(i?: number) { const c = this.crew.get(i ?? -1); if (c) this.tag(c.x, c.y + 24, i); if (c && !this.o.reduced) this.tweens.add({ targets: c.img, y: c.img.y - 11, duration: 120, yoyo: true, ease: "Quad.easeOut" }); }
  /** Une gerbe d'étincelles : la signature de l'univers. */
  protected sparks(x: number, y: number, n = 10, color: string = M.soufre) {
    if (this.o.reduced) return;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (x % 7), d = 22 + ((i * 37) % 30), q = this.add.triangle(x, y, 0, 0, 9, 2, 0, 4, hex(i % 3 ? color : M.cuivre)).setDepth(820).setRotation(a); this.tweens.add({ targets: q, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 8, alpha: 0, scale: 0.4, duration: 380 + ((i * 53) % 200), ease: "Quad.easeOut", onComplete: () => q.destroy() }); }
  }
  /** Un objet lancé en cloche de `a` vers `z`. */
  protected async toss(key: string, a: { x: number; y: number }, z: { x: number; y: number }, size = 30, ms = 380) {
    const q = this.thing(key, a.x, a.y, size).setDepth(700), top = Math.min(a.y, z.y) - 34, s = { k: 0 };
    await new Promise<void>((r) => { this.tweens.add({ targets: s, k: 1, duration: this.o.reduced ? 1 : ms, onUpdate: () => { const k = s.k, u = 1 - k; q.setPosition(u * u * a.x + 2 * u * k * ((a.x + z.x) / 2) + k * k * z.x, u * u * a.y + 2 * u * k * top + k * k * z.y).setAngle(k * 200); }, onComplete: () => r() }); });
    q.destroy();
  }
  /** Un mot qui monte et s'efface. */
  protected pop(x: number, y: number, s: string, bg: string = M.craie, size = 17) {
    const q = this.plate(Math.max(30, Math.min(this.W - 30, x)), Math.max(16, y), s, { size, bg }).setDepth(850);
    if (this.o.reduced) return; q.setScale(0.3); this.tweens.add({ targets: q, scale: 1, y: Math.max(14, y - 20), duration: 240, ease: "Back.easeOut" }); this.tweens.add({ targets: q, alpha: 0, delay: 950, duration: 240 });
  }
  /** Le nom de qui vient d'agir, le temps de son action. */
  protected tag(x: number, y: number, i?: number) {
    const s = this.m.seats[i ?? -1]; if (!s) return; const q = this.plate(0, 0, s.short, { size: this.big ? 13 : 10.5, bg: s.me ? M.soufre : M.craie }).setDepth(845), half = q.width / 2 + 4;
    const odd = (i ?? 0) % 2 ? 0 : q.height + 2, low = this.H - q.height / 2 - 2; q.setPosition(Math.max(half, Math.min(this.W - half, x)), y + q.height + 2 > low ? low - odd : y + odd); if (!this.o.reduced) this.tweens.add({ targets: q, alpha: 0, delay: 1100, duration: 260, onComplete: () => q.destroy() });
  }
  /** Une réponse ratée : une croix au-dessus de l'artisan, et rien d'autre ne part ni ne bouge. */
  protected miss(i?: number) { const c = this.from(i); this.o.sound("rate"); this.pop(c.x, c.y - 24, "×", M.cinabre, 15); }
  protected shake(n = 6) { if (!this.o.reduced) this.cameras.main.shake(220, (n * this.k) / this.scale.width); }
  protected veil(color: string, a = 0.7, ms = 320) { if (this.o.reduced) return; const r = this.add.rectangle(0, 0, this.W, this.H, hex(color), a).setOrigin(0).setDepth(890); this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() }); }
  /** Joue une liste de faits en cascade, sans que quarante élèves fassent durer le récit. */
  protected cascade(list: SceneEvent[], f: (e: SceneEvent, i: number) => Promise<void> | void, gap = 120) { return Promise.all(list.map(async (e, i) => { await this.wait(Math.min(i, 9) * gap); await f(e, i); })); }
  protected subject(code: string, max = 90) { return { label: this.m.subjects[code] ?? code, max }; }
  protected has(key: string): key is Objet { return key in OBJETS; }
}
