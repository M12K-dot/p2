import * as Phaser from "phaser";
import { C, hex, obliques, ombre, sol, svg, uri } from "./bois";
import { COURONNE, ETOILE, NON, OUI } from "./objets";
import { pionSvg } from "./pions";
import type { RegleEvent, RegleModel, RegleOptions, RegleSeat } from "./types";

export type Img = Phaser.GameObjects.Image;
export type Boite = Phaser.GameObjects.Container;
export type Art = Record<string, string>;
export type Pt = { x: number; y: number };
/** Le lieu : couleur du ciel et de ses bandes, sol en damier à partir de `y` (part de la hauteur). */
export type Lieu = { ciel: string; bande: string; sol?: [string, string]; y?: number };
export const FONT = '"Archivo Variable", system-ui, sans-serif';
const COMMUN: Art = { oui: OUI, non: NON, couronne: COURONNE, etoile: ETOILE.on, etoile0: ETOILE.off };

async function raster(s: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(s); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.ceil(img.width * res); c.height = Math.ceil(img.height * res); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); return c;
}
const HAUT: Record<string, string> = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻", "−": "⁻", "+": "⁺", n: "ⁿ", x: "ˣ", " ": "", "(": "⁽", ")": "⁾" };
/** « 3^8 » s'écrit avec un vrai exposant quand chaque signe en a un. */
export const exposants = (t: string) => t.replace(/\^(\([^()]*\)|[−-]?[\dnx]+)/g, (tout, e: string) => { const c = [...(e.startsWith("(") ? e.slice(1, -1) : e)]; return c.every((k) => k in HAUT) ? c.map((k) => HAUT[k]).join("") : tout; });

/**
 * Base des scènes du Royaume : un plateau de jouets sous un ciel à bandes obliques. Tout y est épais et
 * posé, rien ne flotte sans raison ; les coups se jouent comme on déplace des pièces. Coordonnées en pixels CSS.
 */
export abstract class RegleScene extends Phaser.Scene {
  W = 0; H = 0; protected readonly res: number; protected places = new Map<number, Pt>();
  private up = false; private seen = ""; private montre!: () => void;
  /** Rien ne se raconte avant que le décor soit là. */
  private file: Promise<void> = new Promise((r) => { this.montre = r; });
  constructor(protected m: RegleModel, protected o: RegleOptions, w: number, h: number, protected k: number) { super("regle"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(3.4, k * 2.2) : k * 1.5; }
  protected abstract lieu(): Lieu;
  protected abstract art(): Art;
  protected abstract draw(): void;
  protected abstract tell(ev: RegleEvent[], next: RegleModel): Promise<void>;
  /** Pions aux couleurs de leur camp. */
  protected enCamps() { return false; }
  protected get big() { return this.W > 620; }
  /** Taille de texte : petite sur téléphone, plus grande sur un grand écran. */
  protected ts(small: number, large = small * 1.4) { return this.big ? large : small; }

  create() { this.cadre(); void this.pret().then(() => { this.up = true; this.render(); this.montre(); }); }
  private cadre() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(this.lieu().ciel); }
  private tete = (s: RegleSeat) => `pion-${this.enCamps() ? s.team : "n"}-${Object.values(s.look).join(".")}`;
  private fond() { return `fond-${JSON.stringify(this.lieu())}-${Math.round(this.W)}-${Math.round(this.H)}`; }
  private async pret() {
    const l = this.lieu(), w = Math.ceil(this.W), h = Math.ceil(this.H), y = Math.round(h * (l.y ?? 0.62)), want: Art = { ...COMMUN, ...this.art() }; for (const s of this.m.seats) want[this.tete(s)] = pionSvg(s.look, this.enCamps() ? s.team : undefined);
    want[this.fond()] = svg(w, h, obliques(w, h, l.ciel, l.bande, this.big ? 9 : 6) + (l.sol ? sol(w, y, h, l.sol[0], l.sol[1], this.big ? 11 : 8, 5) + `<rect y="${y}" width="${w}" height="${this.big ? 7 : 5}" fill="${ombre(l.sol[0])}"/>` : ""));
    await Promise.all(Object.entries(want).filter(([k]) => !this.textures.exists(k)).map(async ([k, d]) => { const c = await raster(d, k.startsWith("fond") ? this.k : this.res); if (this.sys?.isActive() && !this.textures.exists(k)) this.textures.addCanvas(k, c); }));
  }
  private render() { if (!this.up || !this.sys?.isActive()) return; this.tweens.killAll(); this.children.removeAll(true); this.places.clear(); this.cadre(); if (this.textures.exists(this.fond())) this.add.image(0, 0, this.fond()).setOrigin(0).setScale(1 / this.k).setDepth(-100); this.draw(); }
  set(m: RegleModel) { const key = JSON.stringify(m); if (key === this.seen) return; this.seen = key; this.file = this.file.then(async () => { this.m = m; if (!this.up) return; await this.pret(); this.render(); }).catch(() => {}); }
  play(rounds: RegleEvent[][], next: RegleModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.file = this.file.then(async () => {
      this.m = { ...this.m, can: false, picks: [], pick: this.reste() };
      if (this.up) {
        this.render();
        // son propre raté d'abord, et seul ; ensuite ce que les autres ont fait
        for (const ev of rounds) if (this.sys?.isActive()) { const moi = ev.filter((e) => e.k === "rate" && e.s === this.m.me); await this.rate(moi.length > 0, ev.some((e) => e.k === "retenue")); await this.eux(ev.filter((e) => e.k === "rate" && e.s !== this.m.me)); await this.tell(ev.filter((e) => e.k !== "rate" && e.k !== "retenue"), next); }
        await this.volets(true);
      }
      this.m = next; if (this.up) { await this.pret(); this.render(); await this.volets(false); }
    }).catch(() => { this.m = next; });
    return this.file;
  }
  /** Rien ne part : la lumière baisse, un mot, et c'est tout. */
  private async rate(moi: boolean, camp: boolean) {
    if (!moi && !camp) return; const y = this.H * 0.42, s = this.ts(24, 36), out: Phaser.GameObjects.GameObject[] = [this.rect(0, 0, this.W, this.H, C.encre, 0.55).setDepth(955)]; this.o.sound("faux");
    if (moi) out.push(this.plaque(this.W / 2, y, this.m.words.missed, { size: s, bg: C.ivoire, max: this.W - 20 }).setDepth(956)); if (camp) out.push(this.plaque(this.W / 2, y + (moi ? s * 1.9 : 0), this.m.words.held, { size: this.ts(13, 18), bg: C.violet, fg: C.ivoire, max: this.W - 14 }).setDepth(956));
    await this.wait(camp ? 1500 : 900); for (const x of out) x.destroy();
  }
  /** Les autres qui ont raté : un mot gris au-dessus de leur pion, sans rien toucher d'autre. */
  private async eux(ev: RegleEvent[]) { const tags = ev.flatMap((e) => { const q = this.places.get(e.s!); return q ? [this.plaque(q.x, q.y, this.m.words.missed, { size: this.ts(10, 13), bg: C.lilas, max: 90 }).setDepth(940)] : []; }); if (!tags.length) return; await this.wait(620); for (const t of tags) t.destroy(); }
  /** Ce qui reste montré du choix pendant le récit. */
  protected reste(): unknown { return null; }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); if (!this.up) return; this.file = this.file.then(async () => { await this.pret(); this.render(); }).catch(() => {}); }

  // ───── dessiner ─────
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(u / this.res); }
  protected rect(x: number, y: number, w: number, h: number, c: string, a = 1) { return this.add.rectangle(x, y, w, h, hex(c), a).setOrigin(0); }
  /** Une planche à coins coupés, avec sa tranche. */
  protected tuile(x: number, y: number, w: number, h: number, c: string, o: { ep?: number; coin?: number; cote?: string } = {}) {
    const g = this.add.graphics(), ep = o.ep ?? this.ts(5, 8), k = o.coin ?? Math.min(9, w * 0.12, h * 0.3), f = (dy: number, col: string) => { g.fillStyle(hex(col)); g.fillPoints([[k, 0], [w - k, 0], [w, k], [w, h - k], [w - k, h], [k, h], [0, h - k], [0, k]].map(([a, b]) => new Phaser.Geom.Point(x + a!, y + b! + dy)), true); };
    const side = o.cote ?? ombre(c); f(ep, side); g.fillStyle(hex(side)); g.fillRect(x, y + k, w, h - 2 * k + ep); f(0, c); return g;
  }
  protected text(x: number, y: number, t: string, size: number, c: string = C.encre, o: { w?: number; ox?: number; oy?: number; weight?: number; lignes?: number } = {}) {
    const b = this.add.text(x, y, exposants(t), { fontFamily: FONT, fontSize: `${size}px`, fontStyle: String(o.weight ?? 800), color: c, resolution: this.k, align: o.ox === 0 ? "left" : "center", ...(o.w && (o.lignes ?? 1) > 1 ? { wordWrap: { width: o.w } } : {}) }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    const max = o.lignes ?? 1; if (!o.w) return b; const trop = () => b.width > o.w! + 1 || (max > 1 && b.height > size * 1.32 * max);
    for (let f = size; trop() && f > size * 0.68; ) b.setFontSize(`${(f -= 0.5)}px`);
    if (trop()) { let s = t; while (s.length > 3 && trop()) { s = s.slice(0, -1); b.setText(`${s.trimEnd()}…`); } }
    return b;
  }
  /** Étiquette de bois : un nom, un nombre, un mot. */
  protected plaque(x: number, y: number, t: string, o: { size?: number; bg?: string; fg?: string; max?: number; ox?: number; lignes?: number } = {}): Boite {
    const size = o.size ?? this.ts(11, 14), bg = o.bg ?? C.violet, l = this.text(0, 0, t, size, o.fg ?? (([C.violet, C.encre, C.lagon, C.cerise, C.brique] as string[]).includes(bg) ? C.ivoire : C.encre), { w: o.max ? o.max - size : undefined, lignes: o.lignes }), w = l.width + size * 1.1, h = Math.max(size * 1.62, l.height + size * 0.42), left = -(o.ox ?? 0.5) * w; l.setX(left + w / 2);
    return this.add.container(x, y, [this.tuile(left, -h / 2, w, h, bg, { ep: Math.max(2, size * 0.2), coin: size * 0.32 }), l]).setSize(w, h);
  }
  protected pion(s: RegleSeat, x: number, y: number, h: number): Img { return this.img(this.tete(s), x, y, h / 142, 0.5, 1); }
  protected ombrePied(x: number, y: number, w: number) { return this.add.ellipse(x, y, w, w * 0.26, hex(C.encre), 0.28); }
  /** Ce qu'on vise : un anneau qui respire. */
  protected vise(x: number, y: number, r: number, depth = 60) { const g = this.add.graphics({ x, y }).setDepth(depth); g.lineStyle(this.ts(4, 6), hex(C.encre), 1).strokeCircle(0, 0, r + this.ts(2, 3)); g.lineStyle(this.ts(4, 6), hex(C.citron), 1).strokeCircle(0, 0, r); this.pulse(g); return g; }
  protected pulse(g: Phaser.GameObjects.GameObject, to = 1.06) { if (!this.o.reduced) this.tweens.add({ targets: g, scale: `*=${to}`, duration: 520, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }
  protected hot(x: number, y: number, w: number, h: number, choice: unknown) { if (!this.m.can) return; const z = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(900); z.on("pointerdown", () => { this.o.sound("bois"); this.o.onPick(choice); }); }
  /** La table, rangée au bas de la scène. `note` : l'étiquette sous le pion, ou sa seconde ligne. */
  protected rang(y: number, h: number, o: { max?: number; note?: (s: RegleSeat) => string | null; hot?: (s: RegleSeat) => unknown; vise?: (s: RegleSeat) => boolean; x?: number; w?: number; flou?: (s: RegleSeat) => boolean } = {}): Map<number, { x: number; y: number; h: number; img: Img }> {
    const all = this.m.seats, W = o.w ?? this.W, x0 = o.x ?? 0, lh = this.ts(9.5, 13) * 1.62, per = Math.min(all.length, o.max ?? Math.max(4, Math.floor(W / (all.length > 12 ? this.ts(46, 88) : this.ts(56, 88))))), rows = Math.ceil(all.length / per), foule = rows > 1, pas = h / rows, size = foule ? pas * 1.06 : h, out = new Map<number, { x: number; y: number; h: number; img: Img }>();
    all.forEach((s, i) => {
      const r = Math.floor(i / per), n = Math.min(per, all.length - r * per), gap = foule ? (W - 8) / per : Math.min(size * 1.02, (W - 8) / per), x = x0 + W / 2 + ((i % per) - (n - 1) / 2) * gap, b = y - lh * 0.5 - (rows - 1 - r) * pas, d = 400 + r * 10, note = o.note?.(s) ?? null;
      this.ombrePied(x, b - size * 0.05, size * 0.6).setDepth(d - 1); const img = this.pion(s, x, b, size).setDepth(d); if (o.flou?.(s)) img.setAlpha(0.55); out.set(s.i, { x, y: b - size * 0.62, h: size, img }); this.places.set(s.i, { x, y: b - size * 1.02 });
      if (o.vise?.(s)) this.vise(x, b - size * 0.5, size * 0.42, d - 1);
      this.plaque(x, b - lh * 0.12, note === null ? (s.me ? this.m.words.you : s.short) : note, { size: foule ? this.ts(8.5, 12) : this.ts(9.5, 13), max: gap - 2, bg: s.me ? C.citron : this.enCamps() ? (s.team ? C.brique : C.lagon) : C.violet }).setDepth(d + 5);
      const c = o.hot?.(s); if (c) this.hot(x - gap / 2, b - size, gap, size, c);
    });
    return out;
  }

  // ───── raconter ─────
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  /** Un déplacement en cloche, comme une pièce qu'on soulève. */
  protected saut(o: { x: number; y: number }, to: Pt, h: number, ms: number) { if (this.o.reduced) { o.x = to.x; o.y = to.y; return Promise.resolve(); } const a = { t: 0 }, x = o.x, y = o.y; return new Promise<void>((r) => { this.tweens.add({ targets: a, t: 1, duration: ms, ease: "Sine.easeInOut", onUpdate: () => { o.x = x + (to.x - x) * a.t; o.y = y + (to.y - y) * a.t - Math.sin(a.t * Math.PI) * h; }, onComplete: () => { o.x = to.x; o.y = to.y; r(); } }); }); }
  /** Un gain qui monte : « 3 », posé puis soulevé. */
  protected gain(x: number, y: number, t: string, bg: string = C.citron) { const l = this.plaque(x, y, t, { size: this.ts(16, 22), bg }).setDepth(930); l.x = Math.max(l.width / 2 + 3, Math.min(this.W - l.width / 2 - 3, l.x)); l.y = Math.max(l.height / 2 + 2, l.y); if (!this.o.reduced) { l.setScale(0.3); this.tweens.add({ targets: l, scale: 1, duration: 200, ease: "Back.easeOut" }); this.tweens.add({ targets: l, y: l.y - 16, alpha: 0, delay: 950, duration: 260 }); } return l; }
  protected pop(x: number, y: number, key: string, u: number, depth = 920) { const i = this.img(key, x, y, u).setDepth(depth), z = i.scale; if (!this.o.reduced) { i.setScale(z * 0.2); this.tweens.add({ targets: i, scale: z, duration: 240, ease: "Back.easeOut" }); } return i; }
  /** Entre deux manches, les cases du damier se retournent en diagonale. */
  private async volets(close: boolean) {
    if (this.o.reduced || !this.sys?.isActive()) return; if (close) this.o.sound("bois");
    const s = this.big ? 92 : 62, nx = Math.ceil(this.W / s), ny = Math.ceil(this.H / s), l = this.lieu(), all = Array.from({ length: nx * ny }, (_, i) => { const x = i % nx, y = Math.floor(i / nx); return this.add.rectangle((x + 0.5) * s, (y + 0.5) * s, s + 1, s + 1, hex((x + y) % 2 ? l.sol?.[0] ?? l.bande : l.sol?.[1] ?? C.violet)).setDepth(990).setScale(close ? 0 : 1, 1); });
    await Promise.all(all.map((q, i) => this.move(q, { scaleX: close ? 1 : 0, delay: ((i % nx) + Math.floor(i / nx)) * 16 }, 150, "Quad.easeInOut"))); if (!close) for (const q of all) q.destroy();
  }
}
