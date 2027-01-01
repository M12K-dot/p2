import * as Phaser from "phaser";
import { C, CLAIR, hex, mur, svg, uri, type Motif } from "./email";
import { artisanSvg } from "./gens";
import { ETINCELLE, FLAMME, POINCON, POINCON_VIDE } from "./objets";
import type { AtelierEvent, AtelierModel, AtelierOptions, AtelierSeat } from "./types";

export type Img = Phaser.GameObjects.Image;
export type Art = Record<string, string>;
export type P = { x: number; y: number };
export const TITRE = '"P2 Filigrane", "Archivo Variable", system-ui, sans-serif', TEXTE = '"Archivo Variable", system-ui, sans-serif';
const COMMUN: Art = { poincon: POINCON, "poincon-vide": POINCON_VIDE, etincelle: ETINCELLE, flamme: FLAMME };
const face = (s: AtelierSeat) => `art-${Object.values(s.look).join(".")}`;

async function raster(d: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(d); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(img.width * res)); c.height = Math.max(1, Math.ceil(img.height * res));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); return c;
}
/** Ce qu'une réponse ratée laisse dans le récit. Rien ne part : la scène le dit d'abord, seul, puis montre les autres. */
export const RATES: ReadonlySet<string> = new Set(["soudure-ratee", "fixation-ratee", "note-perdue", "pose-ratee", "montage-rate", "geste-rate", "travail-rate", "couvercle-colle", "feu-eteint", "idee-perdue", "poincon-rate", "carreau-casse", "expose-rate", "presentation-ratee", "piece-ratee", "voix-perdue"]);

/**
 * Base des scènes de l'Atelier : un mur d'émail, un sol de terre cuite, des choses cerclées d'or qu'on pose,
 * qui sonnent et qui s'allument. Coordonnées en pixels CSS. Une manche se ferme comme un éventail.
 */
export abstract class AtelierScene extends Phaser.Scene {
  W = 0; H = 0; protected readonly res: number; private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve(); private fondNo = 0; private tour = 0;
  constructor(protected m: AtelierModel, protected o: AtelierOptions, w: number, h: number, protected k: number) { super("atelier"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(4, k * 2.2) : k * 1.5; }
  /** Dessins propres à cette scène. */
  protected abstract art(): Art;
  /** Le mur : motif, deux teintes proches, et où commence le sol (part de la hauteur ; 1 : pas de sol). */
  protected abstract decor(): { motif: Motif; a: string; b: string; sol?: number; x?: number; y?: number; solc?: string };
  protected abstract draw(): void;
  protected abstract tell(ev: AtelierEvent[], next: AtelierModel): Promise<void>;
  protected get big() { return this.W > 620; }
  /** Hauteur de la rangée d'artisans. */
  protected get foot() { return Math.round(Math.min(this.big ? 128 : 74, this.H * 0.24)); }

  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(this.decor().a); }
  private async ready() {
    const want: Art = { ...COMMUN, ...this.art() }; for (const s of this.m.seats) want[face(s)] = artisanSvg(s.look);
    await Promise.all(Object.entries(want).filter(([k]) => !this.textures.exists(k)).map(async ([k, d]) => { const c = await raster(d, this.res); if (this.sys?.isActive() && !this.textures.exists(k)) this.textures.addCanvas(k, c); }));
    const f = this.decor(), key = `fond-${this.W}x${this.H}-${f.motif}${f.a}${f.b}`; if (!this.textures.exists(key)) { const c = await raster(svg(this.W, this.H, mur(this.W, this.H, f.motif, f.a, f.b, { x: (f.x ?? 0.5) * this.W, y: (f.y ?? 0.6) * this.H })), this.k); if (this.sys?.isActive() && !this.textures.exists(key)) this.textures.addCanvas(key, c); }
  }
  private render() {
    if (!this.up || !this.sys?.isActive()) return; this.tweens.killAll(); this.children.removeAll(true); this.cam(); const f = this.decor(), key = `fond-${this.W}x${this.H}-${f.motif}${f.a}${f.b}`; this.fondNo++;
    if (this.textures.exists(key)) this.add.image(0, 0, key).setOrigin(0).setScale(1 / this.k).setDepth(-100);
    const sol = f.sol ?? 1 - (this.foot + 4) / this.H; if (sol < 1) this.sol(sol * this.H, f.solc ?? C.terre); this.draw();
  }
  /** Le sol : des lames courbes, bordées d'or. */
  private sol(y: number, c: string) { const g = this.add.graphics().setDepth(-90); g.fillStyle(hex(c)).fillRect(0, y, this.W, this.H - y + 1); g.fillStyle(hex(CLAIR[c] ?? c), 0.55); const n = Math.ceil(this.W / 90) + 1; for (let i = 0; i < n; i += 2) g.fillPoints([new Phaser.Geom.Point(i * 90, y), new Phaser.Geom.Point(i * 90 + 90, y), new Phaser.Geom.Point(i * 90 + 90 + (i * 90 + 90 - this.W / 2) * 0.35, this.H + 2), new Phaser.Geom.Point(i * 90 + (i * 90 - this.W / 2) * 0.35, this.H + 2)], true); this.fil(0, y, this.W, y, 3, -89); }
  set(m: AtelierModel) { const key = JSON.stringify(m); if (key === this.seen) return; this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch((e) => { console.error(e); }); }
  play(ev: AtelierEvent[], next: AtelierModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      this.m = { ...this.m, can: false, pick: this.garde() };
      if (this.up) { this.render(); if (this.sys?.isActive()) { const mine = ev.filter((e) => RATES.has(e.k) && e.s === this.m.me); await this.rate(mine.length > 0, ev.some((e) => e.k === "retenue")); await this.tell(ev.filter((e) => !mine.includes(e) && e.k !== "retenue"), next); } await this.eventail(true); }
      this.m = next; if (this.up) { await this.ready(); this.render(); await this.eventail(false); }
    }).catch((e) => { console.error(e); this.m = next; });
    return this.queue;
  }
  /** Ce qui reste montré du choix pendant le récit. */
  protected garde(): Record<string, unknown> | null { return null; }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); this.queue = this.queue.then(async () => { if (this.up) { await this.ready(); this.render(); } }); }
  /** Le four baisse, un mot, et rien d'autre : ni objet qui vole, ni étincelle. */
  private async rate(mine: boolean, held: boolean) {
    if (!mine && !held) return; const v = this.add.rectangle(0, 0, this.W, this.H, hex(C.porcelaine), 0.72).setOrigin(0).setDepth(955), y = this.H * 0.44, said: Phaser.GameObjects.GameObject[] = [v]; this.o.sound("rate");
    if (mine) said.push(this.note(this.W / 2, y, this.mot("rate"), { size: this.big ? 34 : 25, fond: C.porcelaine, max: this.W - 24, titre: true }).setDepth(956)); if (held) said.push(this.note(this.W / 2, y + (mine ? (this.big ? 62 : 46) : 0), this.mot("retenue"), { size: this.big ? 17 : 13, fond: C.nuit, encre: C.porcelaine, max: this.W - 20 }).setDepth(956));
    await this.wait(held ? 1600 : 950); for (const x of said) x.destroy();
  }

  // ───── dessiner ─────
  protected mot(k: string, n?: number | string): string { const t = this.m.mots[k]; return (t ?? k).replace("{n}", String(n ?? "")); }
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(u / this.res); }
  /** Un trait de fil d'or. */
  protected fil(x1: number, y1: number, x2: number, y2: number, w = 2.4, depth = 0) { const g = this.add.graphics().setDepth(depth); g.lineStyle(w + 1.6, hex(C.bord)).lineBetween(x1, y1, x2, y2); g.lineStyle(w, hex(C.fil)).lineBetween(x1, y1, x2, y2); g.lineStyle(w * 0.34, hex(C.eclat)).lineBetween(x1, y1 - w * 0.2, x2, y2 - w * 0.2); return g; }
  /** Une plaque cerclée d'or, coins ronds. */
  protected plaque(x: number, y: number, w: number, h: number, c: string, o: { r?: number; fil?: number; clair?: boolean; a?: number } = {}) {
    const g = this.add.graphics({ x, y }), r = Math.min(o.r ?? 10, w / 2, h / 2), f = o.fil ?? 2.2; g.fillStyle(hex(c), o.a ?? 1).fillRoundedRect(0, 0, w, h, r); if (o.clair) g.fillStyle(hex(CLAIR[c] ?? "#ffffff"), 0.7).fillRoundedRect(0, 0, w, h * 0.46, { tl: r, tr: r, bl: 0, br: 0 });
    g.lineStyle(f + 1.6, hex(C.bord)).strokeRoundedRect(0, 0, w, h, r); g.lineStyle(f, hex(C.fil)).strokeRoundedRect(0, 0, w, h, r); g.lineStyle(f * 0.34, hex(C.eclat)).strokeRoundedRect(-0.4, -0.5, w, h, r); return g;
  }
  protected texte(x: number, y: number, t: string, size: number, o: { c?: string; w?: number; lignes?: number; ox?: number; oy?: number; titre?: boolean; gras?: number } = {}) {
    const b = this.add.text(x, y, t, { fontFamily: o.titre ? TITRE : TEXTE, fontSize: `${size}px`, fontStyle: o.titre ? "normal" : String(o.gras ?? 700), color: o.c ?? C.nuit, resolution: this.k, align: o.ox === 0 ? "left" : "center", padding: { x: Math.ceil(size * 0.1), y: Math.ceil(size * 0.16) }, ...(o.w && (o.lignes ?? 1) > 1 ? { wordWrap: { width: o.w } } : {}) }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5), n = o.lignes ?? 1, trop = () => !!o.w && (b.width > o.w + 1 || b.getWrappedText(b.text).length > n);
    for (let f = size; trop() && f > Math.max(8.5, size * 0.7); ) b.setFontSize(`${(f -= 0.5)}px`);
    if (trop()) { let s = t; while (s.length > 3 && trop()) { s = s.slice(0, -1); b.setText(`${s.trimEnd()}…`); } } return b;
  }
  /** Un mot sur une plaque : nom, nombre, matière. */
  protected note(x: number, y: number, t: string, o: { size?: number; fond?: string; encre?: string; max?: number; ox?: number; titre?: boolean; fil?: number } = {}) {
    const size = o.size ?? 12, l = this.texte(0, 0, t, size, { c: o.encre ?? C.nuit, w: o.max ? o.max - size * 1.1 : undefined, titre: o.titre }), w = l.width + size * 1.1, h = size * 1.72, left = -(o.ox ?? 0.5) * w; l.setX(left + w / 2); if (o.titre) l.setY(size * 0.02);
    return this.add.container(x, y, [this.plaque(left, -h / 2, w, h, o.fond ?? C.porcelaine, { r: h / 2, fil: o.fil ?? (size > 16 ? 2.2 : 1.5) }), l]).setSize(w, h);
  }
  /** Un nombre en émail. */
  protected nombre(x: number, y: number, t: string | number, r: number, c: string = C.cobalt) { const g = this.add.graphics(); g.fillStyle(hex(C.bord)).fillCircle(0, 0, r + 1.8); g.fillStyle(hex(C.fil)).fillCircle(0, 0, r + 1); g.fillStyle(hex(c)).fillCircle(0, 0, r - 1); return this.add.container(x, y, [g, this.texte(0, r * 0.04, String(t), r * 1.16, { c: c === C.safran || c === C.porcelaine || c === C.ciel || c === C.rose ? C.nuit : "#ffffff", titre: true })]).setSize(r * 2, r * 2); }
  protected personne(s: AtelierSeat, x: number, y: number, h: number): Img { return this.img(face(s), x, y, h / 140, 0.5, 1); }
  /** Le halo d'or sur ce qu'on a choisi. */
  protected halo(x: number, y: number, r: number, depth = 40) { const g = this.add.graphics({ x, y }).setDepth(depth); g.fillStyle(hex(C.safran), 0.35).fillCircle(0, 0, r * 1.18); g.fillStyle(hex("#fff3c4"), 0.95).fillCircle(0, 0, r); g.lineStyle(3, hex(C.fil)).strokeCircle(0, 0, r); if (!this.o.reduced) this.tweens.add({ targets: g, scale: 1.05, duration: 640, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); return g; }
  protected cadre(x: number, y: number, w: number, h: number, depth = 40) { const g = this.plaque(x - 5, y - 5, w + 10, h + 10, "#fff3c4", { r: 14, fil: 3.4 }).setDepth(depth); if (!this.o.reduced) this.tweens.add({ targets: g, alpha: 0.72, duration: 640, yoyo: true, repeat: -1 }); return g; }
  protected touche(x: number, y: number, w: number, h: number, part: Record<string, unknown>) { if (!this.m.can) return; const z = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(900); z.on("pointerdown", () => { this.o.sound("pose"); this.o.onPick(part); }); }
  /** Les artisans au pied de la scène ; rend la place de chacun. */
  protected rangee(o: { y?: number; h?: number; max?: number; sous?: (s: AtelierSeat) => string | null; fond?: (s: AtelierSeat) => string | null; lit?: number[]; touche?: (s: AtelierSeat) => Record<string, unknown> | null } = {}): Map<number, P> {
    const all = this.m.seats, h = o.h ?? this.foot, y = o.y ?? this.H - 3, per = Math.min(all.length, o.max ?? Math.max(5, Math.floor(this.W / (this.big ? 76 : 50)))), rows = Math.ceil(all.length / per), size = rows > 2 ? h * 0.5 : rows > 1 ? h * 0.7 : h, out = new Map<number, P>();
    all.forEach((s, i) => {
      const r = Math.floor(i / per), n = Math.min(per, all.length - r * per), gap = Math.min(size * 1.02, this.W / per), x = this.W / 2 + ((i % per) - (n - 1) / 2) * gap, b = y - (rows - 1 - r) * size * 0.5, d = 300 + r * 10;
      if (o.lit?.includes(s.i)) this.halo(x, b - size * 0.5, size * 0.44, d - 2); this.personne(s, x, b, size).setDepth(d); out.set(s.i, { x, y: b - size * 0.58 });
      const sub = o.sous?.(s) ?? null, fs = this.big ? 12.5 : 9.5, c = o.fond?.(s) ?? null; this.note(x, b - size * 0.06, s.me ? this.mot("toi") : s.short, { size: fs, max: gap - 2, fond: c ?? (s.me ? C.safran : C.porcelaine), encre: c && c !== C.safran ? "#ffffff" : C.nuit }).setDepth(d + 4); if (sub) this.note(x + size * 0.3, b - size * 0.82, sub, { size: fs * 1.1, fond: C.nuit, encre: C.porcelaine, max: gap, titre: true }).setDepth(d + 5);
      const t = o.touche?.(s); if (t) this.touche(x - gap / 2, b - size, gap, size, t);
    });
    return out;
  }
  protected matiere(code: string) { return this.m.subjects[code] ?? code; }

  // ───── raconter ─────
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(70, ms) : ms, () => r())); }
  protected va(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  /** La manche se ferme comme un éventail d'émail, et se rouvre sur la suivante. */
  private async eventail(ferme: boolean) {
    if (this.o.reduced || !this.sys?.isActive()) return; if (ferme) this.tour++; const cs = [[C.cobalt, C.ciel], [C.vermillon, C.rose], [C.jade, C.safran], [C.prune, C.lilas2]][this.tour % 4]!, g = this.add.graphics().setDepth(990), n = 11, R = Math.hypot(this.W, this.H) * 1.2, x = this.W / 2, y = this.H + 24, s = { t: ferme ? 0 : 1 }; if (ferme) this.o.sound("papier");
    const dessine = () => { g.clear(); const a = s.t * Math.PI; if (a <= 0.001) return; for (let i = 0; i < n; i++) { const t0 = Math.PI + (i / n) * a, t1 = Math.PI + ((i + 1) / n) * a, q = (t: number) => new Phaser.Geom.Point(x + Math.cos(t) * R, y + Math.sin(t) * R); g.fillStyle(hex(cs[i % 2]!)).fillPoints([new Phaser.Geom.Point(x, y), q(t0), q(t1)], true); g.lineStyle(4, hex(C.bord)).lineBetween(x, y, q(t1).x, q(t1).y); g.lineStyle(2.4, hex(C.fil)).lineBetween(x, y, q(t1).x, q(t1).y); } };
    dessine(); await new Promise<void>((r) => { this.tweens.add({ targets: s, t: ferme ? 1 : 0, duration: 260, ease: ferme ? "Cubic.easeOut" : "Cubic.easeIn", onUpdate: dessine, onComplete: () => { dessine(); r(); } }); }); if (!ferme) g.destroy();
  }
  /** Une parole brève au-dessus de quelqu'un. */
  protected dit(x: number, y: number, t: string, o: { fond?: string; encre?: string; size?: number } = {}) { const l = this.note(x, y, t, { size: o.size ?? (this.big ? 16 : 13), fond: o.fond ?? C.porcelaine, encre: o.encre ?? C.nuit, max: this.W - 16 }).setDepth(880), half = l.width / 2 + 5; l.x = Math.max(half, Math.min(this.W - half, l.x)); if (!this.o.reduced) { l.setAlpha(0).setScale(0.8); this.tweens.add({ targets: l, alpha: 1, scale: 1, y: y - 10, duration: 180, ease: "Back.easeOut" }); this.tweens.add({ targets: l, alpha: 0, delay: 1050, duration: 220 }); } else this.time.delayedCall(70, () => l.destroy()); return l; }
  /** Ça sonne juste : un cercle d'or s'ouvre et jette quelques éclats. */
  protected sonne(x: number, y: number, r = 34) {
    this.o.sound("sonne"); if (this.o.reduced) return; const g = this.add.graphics({ x, y }).setDepth(870), s = { t: 0 }; this.tweens.add({ targets: s, t: 1, duration: 460, ease: "Cubic.easeOut", onUpdate: () => { g.clear(); g.lineStyle(6 * (1 - s.t) + 0.5, hex(C.safran), 1 - s.t * 0.6).strokeCircle(0, 0, r * (0.4 + s.t)); }, onComplete: () => g.destroy() });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - 0.6, e = this.img("etincelle", x, y, 0.3 + (i % 2) * 0.18).setDepth(871), z = e.scale; this.tweens.add({ targets: e, x: x + Math.cos(a) * r * 1.4, y: y + Math.sin(a) * r * 1.4, scale: { from: z, to: z * 0.3 }, alpha: { from: 1, to: 0 }, duration: 520, ease: "Cubic.easeOut", onComplete: () => e.destroy() }); }
  }
  /** Un objet va d'un point à un autre, en cloche. */
  protected async vole(key: string, a: P, b: P, u: number, ms = 420) { const i = this.img(key, a.x, a.y, u).setDepth(860), z = i.scale; if (this.o.reduced) { i.setPosition(b.x, b.y); return i; } await Promise.all([this.va(i, { x: b.x }, ms, "Sine.easeInOut"), (async () => { await this.va(i, { y: Math.min(a.y, b.y) - 34, scale: z * 1.16 }, ms * 0.48, "Quad.easeOut"); await this.va(i, { y: b.y, scale: z }, ms * 0.52, "Quad.easeIn"); })()]); return i; }
  /** Le poinçon frappe. */
  protected async frappe(x: number, y: number, u = 1.2) { const p = this.img("poincon", x, y, u).setDepth(880).setAngle(-12), z = p.scale; if (!this.o.reduced) p.setScale(z * 2.4).setAlpha(0.2); await this.va(p, { scale: z, alpha: 1 }, 170, "Quad.easeIn"); this.o.sound("frappe"); this.tremble(4); return p; }
  protected tremble(n = 4) { if (!this.o.reduced) this.cameras.main.shake(160, (n * this.k) / this.scale.width); }
  /** Un objet monte, se montre en grand, puis s'efface. */
  protected async montre(key: string, t: string, o: { u?: number; c?: string; ms?: number } = {}) { const v = this.add.rectangle(0, 0, this.W, this.H, hex(o.c ?? C.nuit), 0.62).setOrigin(0).setDepth(850), i = this.img(key, this.W / 2, this.H * 0.66, o.u ?? 1.4).setDepth(860).setAlpha(0), l = this.note(this.W / 2, this.H * 0.82, t, { size: this.big ? 24 : 17, max: this.W - 20, titre: true }).setDepth(861); await this.va(i, { y: this.H * 0.42, alpha: 1 }, 320, "Back.easeOut"); this.sonne(this.W / 2, this.H * 0.42, 70); await this.wait(o.ms ?? 1000); v.destroy(); i.destroy(); l.destroy(); }
}
