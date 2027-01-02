import * as Phaser from "phaser";
import { eleveSvg, ECOLE } from "./eleves";
import { FLEAU, fleauSvg, type FleauLook } from "./fleaux";
import { sceauSvg } from "./signes";
import { LUMIERE, TEINTE as T, fill, fondu, hex, rond, svg, uri } from "./trait";
import type { SceauxOptions, SceneEvent, SceneModel, SceneSeat } from "./types";

export type Img = Phaser.GameObjects.Image;
export type Place = { x: number; y: number; img: Img };
type Art = Record<string, string>;
export const FONT = '"Archivo Variable", system-ui, sans-serif';
const grain = (c: string) => { const g = fondu([[0, "#fffef2"], [0.25, c], [1, c, 0]], { r: true, rr: 50 }); return svg(40, 40, `<defs>${g.def}</defs>` + fill(rond(20, 20, 19), g.url)); };
const COMMUN: Art = { ...Object.fromEntries(LUMIERE.map((c, i) => [`grain-${i}`, grain(c)])), "grain-c": grain(T.citron), "grain-o": grain(T.orchidee), "grain-b": grain("#fffef2"), brume: nappe2(), ...Object.fromEntries([0, 1, 2, 3, 4].flatMap((k) => [[`sceau-${k}`, sceauSvg(k)], [`sceau-${k}-on`, sceauSvg(k, true)]])) };
/** Un banc de brume : un ovale qui se dissout sur tous ses bords. */
function nappe2() { const g = fondu([[0, T.brume, 0.55], [0.45, T.brume, 0.28], [1, T.brume, 0]], { r: true, rr: 50 }); return svg(700, 90, `<defs>${g.def}</defs>` + fill(rond(350, 45, 350, 45), g.url)); }
const cle = (s: SceneSeat, vu: string, camp: boolean) => `eleve-${vu}-${camp ? s.team : ""}-${Object.values(s.look).join(".")}`;
const cleFleau = (o: FleauLook) => `fleau-${o.forme}-${o.nature ?? "x"}-${o.seed ?? 3}`;

/** Un dessin SVG devient une texture nette, à la densité de l'écran. Rien ne passe par le réseau. */
async function texture(s: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(s); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.ceil(img.width * res); c.height = Math.ceil(img.height * res);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Base des scènes de L'Académie. Coordonnées en pixels CSS ; la caméra grossit selon la densité de
 * l'écran. Une scène dit ses dessins (`art`), se dessine d'un coup (`draw`) et raconte une manche (`tell`).
 */
/** Son propre raté se montre d'abord, seul : on voit que rien n'est parti, puis le reste de la manche. */
export const RATES = new Set(["sceau-brise", "lit-rate", "faux-pas", "rate", "souffle-rate", "technique-ratee", "ouverture-ratee", "bouscule", "manque", "purifie-rate", "serie-rompue", "charge-gardee", "coupe-ratee", "glisse", "vacille", "conditions-ratees", "chute"]);
const monRate = (ev: SceneEvent[], me: number | null): [SceneEvent[], SceneEvent[]] => { const mien = (e: SceneEvent) => me !== null && e.s === me && RATES.has(e.k); return [ev.filter(mien), ev.filter((e) => !mien(e))]; };

export abstract class SceauxScene extends Phaser.Scene {
  W = 0; H = 0;
  protected readonly res: number;
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve();
  constructor(protected m: SceneModel, protected o: SceauxOptions, w: number, h: number, protected k: number) { super("sceaux"); this.W = w; this.H = h; this.res = k * 1.2; }

  /** Dessins à taille d'écran ou propres à la scène, par nom. `fond` est refait à chaque taille. */
  protected abstract art(): Art;
  protected abstract draw(): void;
  protected abstract tell(events: SceneEvent[], next: SceneModel): Promise<void>;
  protected vues(): { vu: "face" | "dos"; camp: boolean }[] { return [{ vu: "dos", camp: false }, { vu: "face", camp: false }]; }
  protected fleaux(): FleauLook[] { return []; }
  private ouvrir!: () => void;
  /** Tenue quand la scène est dessinée pour la première fois. */
  readonly prete = new Promise<void>((r) => { this.ouvrir = r; });
  private get big() { return this.W > 620; }
  /** Pixels de texture par pixel d'écran : pour poser une image à la taille exacte d'une autre. */
  protected get dens() { return this.big ? this.res * 1.5 : this.res; }

  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); this.ouvrir(); }).catch((e) => console.error(e)); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(T.nuit); }
  private async ready(): Promise<void> {
    const want: Art = { ...COMMUN, ...this.art() };
    for (const s of this.m.seats) for (const v of [...this.vues(), { vu: "face" as const, camp: false }]) want[cle(s, v.vu, v.camp)] = eleveSvg(s.look, v.vu, v.camp ? ECOLE[s.team as 0 | 1] : undefined);
    for (const f of this.fleaux()) want[cleFleau(f)] = fleauSvg(f);
    // les fonds sont à la taille de l'écran : leur nom la porte
    await Promise.all(Object.entries(want).filter(([key]) => !this.textures.exists(this.nom(key))).map(async ([key, s]) => { const c = await texture(s, key.startsWith("fond") ? this.k : this.big ? this.res * 1.5 : this.res); if (this.sys?.isActive() && !this.textures.exists(this.nom(key))) this.textures.addCanvas(this.nom(key), c); }));
  }
  private nom(key: string) { return key.startsWith("fond") ? `${key}@${this.W}x${this.H}` : key; }
  private render() { if (!this.up || !this.sys?.isActive()) return; this.tweens.killAll(); this.children.removeAll(true); this.cam(); this.draw(); }
  set(m: SceneModel) {
    const key = JSON.stringify(m); if (key === this.seen) return;
    this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch((e) => console.error(e));
  }
  play(events: SceneEvent[], next: SceneModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      this.m = { ...this.m, can: false, picks: [], pick: null };
      if (this.up) { this.render(); if (this.sys?.isActive()) { const [mien, reste] = monRate(events, this.m.me); if (mien.length) await this.tell(mien, next); await this.tell(reste, next); } }
      this.m = next; if (this.up) { await this.ready(); this.render(); }
    }).catch((e) => { console.error(e); this.m = next; });
    return this.queue;
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); if (this.up) void this.ready().then(() => this.render()); }

  // ───── dessiner ─────
  /** Une image ; `u` : pixels par unité de dessin. */
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { const res = key.startsWith("fond") ? this.k : this.big ? this.res * 1.5 : this.res; return this.add.image(x, y, this.nom(key)).setOrigin(ox, oy).setScale(u / res); }
  protected fond(key = "fond") { return this.img(key, 0, 0, 1, 0, 0); }
  protected eleve(s: SceneSeat, x: number, y: number, h: number, vu: "face" | "dos" = "dos", camp = false): Img { return this.img(cle(s, vu, camp), x, y, h / 140, 0.5, 1); }
  /** Un fléau posé sur `y`, haut de `h`. */
  protected fleau(f: FleauLook, x: number, y: number, h: number): Img { return this.img(cleFleau(f), x, y, h / FLEAU.h, 0.5, 0.97); }
  /** Portrait rond, pour un équipier au bord d'un choix. */
  protected tete(s: SceneSeat, x: number, y: number, r: number, camp = false) { const c = this.add.circle(x, y, r, hex(T.nuit)).setStrokeStyle(1.5, hex(s.me ? T.citron : T.aube)), i = this.eleve(s, x, y + r * 0.98, r * 2.1, "face", camp); return [c, i] as const; }
  protected text(x: number, y: number, t: string, size: number, c: string = T.porcelaine, o: { w?: number; ox?: number; oy?: number; weight?: number; ls?: number } = {}) {
    const x1 = this.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: String(o.weight ?? 600), color: c, resolution: this.k, align: "center" }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5); if (o.ls) x1.setLetterSpacing(o.ls);
    for (let f = size; o.w && x1.width > o.w && f > size * 0.76; ) x1.setFontSize(`${(f -= 0.5)}px`);
    if (o.w && x1.width > o.w) { let s = t; while (s.length > 3 && x1.width > o.w) { s = s.slice(0, -1); x1.setText(`${s.trimEnd()}.`); } }
    return x1;
  }
  /** Étiquette aux bouts ronds, cernée d'un trait fin. */
  protected mot(x: number, y: number, t: string, o: { size?: number; c?: string; bg?: string; fg?: string; max?: number; a?: number } = {}) {
    const size = o.size ?? 12, l = this.text(0, 0, t, size, o.fg ?? T.porcelaine, { w: o.max }), w = l.width + size * 1.5, h = size * 1.75, g = this.add.graphics();
    g.fillStyle(hex(o.bg ?? T.abysse), o.a ?? 0.86).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2).lineStyle(1.2, hex(o.c ?? T.brume), 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    return this.add.container(x, y, [g, l]).setSize(w, h);
  }
  /** Jauge en arc, ouverte vers le bas. `part` de 0 à 1. */
  protected arc(x: number, y: number, r: number, part: number, c: string, o: { w?: number; from?: number; to?: number; bg?: string } = {}) {
    const g = this.add.graphics(), a = Phaser.Math.DegToRad(o.from ?? 200), b = Phaser.Math.DegToRad(o.to ?? 340), w = o.w ?? 5;
    g.lineStyle(w + 2, hex(o.bg ?? T.abysse), 0.75).beginPath().arc(x, y, r, a, b).strokePath(); if (part > 0) g.lineStyle(w, hex(c), 1).beginPath().arc(x, y, r, a, a + (b - a) * Math.min(1, part)).strokePath(); return g;
  }
  protected jauge(x: number, y: number, w: number, part: number, c: string, h = 6) { const g = this.add.graphics(); g.fillStyle(hex(T.abysse), 0.8).fillRoundedRect(x - 1, y - 1, w + 2, h + 2, h / 2 + 1); if (part > 0) g.fillStyle(hex(c)).fillRoundedRect(x, y, Math.max(h, w * Math.min(1, part)), h, h / 2); return g; }
  /** Le cercle qui protège l'équipe : une ellipse au sol, dont les segments s'éteignent. */
  protected cercle(x: number, y: number, rx: number, ry: number, left: number, max: number) {
    const g = this.add.graphics(), n = Math.min(max, 28), on = Math.round((left / Math.max(1, max)) * n), low = left <= max / 3, c = hex(low ? T.corail : T.citron);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + 0.12) / n) * 2 * Math.PI, b = -Math.PI / 2 + ((i + 0.88) / n) * 2 * Math.PI, pts = Array.from({ length: 5 }, (_, k) => { const t = a + ((b - a) * k) / 4; return new Phaser.Geom.Point(x + Math.cos(t) * rx, y + Math.sin(t) * ry); }); if (i < on) g.lineStyle(9, c, 0.16).strokePoints(pts); g.lineStyle(i < on ? 3 : 1.5, i < on ? c : hex(T.brume), i < on ? 1 : 0.4).strokePoints(pts); }
    return g;
  }
  /** Zone à toucher : rend `choice` à la page. */
  protected zone(x: number, y: number, w: number, h: number, choice: unknown) {
    if (!this.m.can) return;
    const z = this.add.zone(x, y, Math.max(44, w), Math.max(44, h)).setInteractive({ useHandCursor: true }).setDepth(900);
    z.on("pointerdown", () => { this.o.sound("geste"); this.o.onPick(choice); });
  }
  /** Halo du choix en cours : deux anneaux qui respirent. */
  protected choisi(x: number, y: number, r: number, c: string = T.citron) {
    const a = this.add.circle(x, y, r).setStrokeStyle(3, hex(c)).setDepth(800), b = this.add.circle(x, y, r * 1.14).setStrokeStyle(1.5, hex(c), 0.7).setDepth(800);
    if (!this.o.reduced) { this.tweens.add({ targets: a, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); this.tweens.add({ targets: b, scale: 1.14, alpha: 0.2, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }
  }
  protected amis(x: number, y: number, match: (c: Record<string, unknown>) => boolean, r = 11) { this.m.picks.filter((p) => match((p.choice ?? {}) as Record<string, unknown>)).slice(0, 4).forEach((p, k) => { const s = this.m.seats[p.seat]; if (s) this.tete(s, x + k * r * 1.35, y, r).forEach((e) => e.setDepth(620 + k)); }); }
  /** Brume qui passe, grains de lumière qui montent. Rien si l'élève a demandé moins d'animations. */
  protected ambiance(y: number, o: { c?: string; n?: number } = {}) {
    for (const [i, a] of [[0, 0.5], [1, 0.35]] as const) { const b = this.img("brume", this.W * (0.3 + 0.5 * i), y + i * 14, Math.max(1, this.W / 460), 0.5, 0.5).setAlpha(a).setDepth(60 + i); if (!this.o.reduced) this.tweens.add({ targets: b, x: b.x + (i ? -50 : 60), duration: 14_000 + i * 5000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }
    if (this.o.reduced) return;
    for (let i = 0; i < (o.n ?? 7); i++) { const x = ((i * 137) % 100) / 100 * this.W, g = this.img(`grain-${o.c ?? "c"}`, x, y + 20, 0.16 + (i % 3) * 0.05).setAlpha(0).setDepth(70); this.tweens.add({ targets: g, y: y - 60 - (i % 4) * 30, x: x + (i % 2 ? 16 : -16), alpha: { from: 0.9, to: 0 }, duration: 4200 + i * 380, delay: i * 520, repeat: -1, ease: "Sine.easeOut" }); }
  }
  protected flotte(targets: object | object[], dy: number, ms = 2200) { if (!this.o.reduced) this.tweens.add({ targets, y: `+=${dy}`, duration: ms, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }
  /** Rangée d'élèves de dos au premier plan, le joueur au milieu. Rend la place de chacun. */
  protected rangee(list: SceneSeat[], y: number, h: number, o: { from?: number; to?: number; vu?: "face" | "dos"; camp?: boolean } = {}): Map<number, Place> {
    const a = o.from ?? 0, b = o.to ?? this.W, max = Math.max(3, Math.floor((b - a) / (h * 0.62))), mine = list.find((s) => s.me), others = list.filter((s) => !s.me).slice(0, max - (mine ? 1 : 0)), half = Math.ceil(others.length / 2);
    const line = [...others.slice(0, half), ...(mine ? [mine] : []), ...others.slice(half)], gap = Math.min(h * 0.92, (b - a) / Math.max(1, line.length)), out = new Map<number, Place>();
    line.forEach((s, i) => { const x = (a + b) / 2 + (i - (line.length - 1) / 2) * gap, big = s.me ? 1.14 : 1, img = this.eleve(s, x, y, h * big, o.vu ?? "dos", o.camp).setDepth(s.me ? 520 : 500); out.set(s.i, { x, y: y - h * big * 0.62, img }); });
    // au-delà de la rangée, on agit depuis le bord : personne n'est oublié du récit
    for (const s of list) if (!out.has(s.i)) { const img = this.eleve(s, s.i % 2 ? b - 6 : a + 6, y + h * 0.4, h * 0.8, o.vu ?? "dos", o.camp).setDepth(480); out.set(s.i, { x: img.x, y: y - h * 0.3, img }); }
    return out;
  }

  // ───── raconter ─────
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Sine.easeInOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  /** Un sceau (ou un médaillon) tracé devant l'élève, puis lancé en laissant une traînée. */
  protected async lancer(key: string, a: { x: number; y: number }, b: { x: number; y: number }, o: { c?: string; u?: number; ms?: number } = {}) {
    const u = o.u ?? 0.42, i = this.img(key, a.x, a.y - 14, u).setDepth(700), s = i.scale; i.setScale(s * 0.1).setAlpha(0); this.o.sound("pose");
    await this.move(i, { scale: s, alpha: 1, angle: 40 }, 200, "Back.easeOut");
    const c = o.c ?? "c";
    await new Promise<void>((r) => { const t = { t: 0 }; let last = 0; this.tweens.add({ targets: t, t: 1, duration: this.o.reduced ? 1 : (o.ms ?? 330), ease: "Quad.easeIn", onUpdate: () => { const v = t.t, w = 1 - v, x = w * a.x + v * b.x, y = w * (a.y - 14) + v * b.y - Math.sin(v * Math.PI) * 34; i.setPosition(x, y).setAngle(40 + v * 260); if (v - last > 0.12 && !this.o.reduced) { last = v; const g = this.img(`grain-${c}`, x, y, 0.5).setDepth(690); this.tweens.add({ targets: g, alpha: 0, scale: g.scale * 0.3, duration: 340, onComplete: () => g.destroy() }); } }, onComplete: () => r() }); });
    i.destroy();
  }
  /** Une réponse ratée : le signe s'éteint dans la main de l'élève. Rien ne part, rien ne touche personne. */
  protected rate(p: { x: number; y: number }, cle?: string, u = 0.42) {
    this.o.sound("rate"); this.chiffre(p.x, p.y, "×", T.corail, 22); if (!cle || this.o.reduced) return;
    const i = this.img(cle, p.x, p.y - 14, u * 0.7).setDepth(700).setAlpha(0.55); this.tweens.add({ targets: i, alpha: 0, scale: i.scale * 0.55, y: i.y + 16, duration: 420, ease: "Quad.easeIn", onComplete: () => i.destroy() });
  }
  protected eclats(x: number, y: number, c: string, n = 8) { if (this.o.reduced) return; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + x, g = this.img(`grain-${c}`, x, y, 0.36).setDepth(710); this.tweens.add({ targets: g, x: x + Math.cos(a) * (26 + (i % 3) * 14), y: y + Math.sin(a) * (22 + (i % 3) * 12), alpha: 0, duration: 420, ease: "Quad.easeOut", onComplete: () => g.destroy() }); } }
  /** Onde de choc : un anneau qui s'ouvre. */
  protected onde(x: number, y: number, r: number, c: string, ms = 420) { if (this.o.reduced) return; const a = this.add.circle(x, y, r * 0.2).setStrokeStyle(5, hex(c)).setDepth(705); this.tweens.add({ targets: a, radius: r, alpha: 0, duration: ms, ease: "Quad.easeOut", onUpdate: () => a.setStrokeStyle(5 * a.alpha + 0.5, hex(c), a.alpha), onComplete: () => a.destroy() }); }
  protected chiffre(x: number, y: number, t: string, c: string = T.porcelaine, size = 22) { const l = this.text(x, y, t, size, c, { weight: 800 }).setDepth(850).setStroke(T.abysse, size * 0.24); if (this.o.reduced) return; l.setScale(0.5); this.tweens.add({ targets: l, scale: 1, y: y - 22, duration: 260, ease: "Back.easeOut" }); this.tweens.add({ targets: l, alpha: 0, y: y - 40, delay: 760, duration: 300 }); }
  /** Un assaut entame le cercle, pas un élève : le chiffre s'écrit sur le bord du cercle, avec son nom. */
  protected entame(n: number) { this.chiffre(Math.max(this.W * 0.13, 52), this.H * 0.9, `${this.m.words.circle ?? ""} -${n}`.trim(), T.corail, this.W < 520 ? 17 : 24); }
  protected secoue(n = 6) { if (!this.o.reduced) this.cameras.main.shake(220, (n * this.k) / this.scale.width); }
  protected voile(c: string, a = 0.55, ms = 300) { if (this.o.reduced) return; const r = this.add.rectangle(0, 0, this.W, this.H, hex(c), a).setOrigin(0).setDepth(890); this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() }); }
  /** Beaucoup d'actions à la suite : on les serre pour que la manche reste courte. */
  protected pas(i: number, n: number) { return this.wait(Math.min(i, 14) * Math.min(170, 1500 / Math.max(1, n))); }
}
