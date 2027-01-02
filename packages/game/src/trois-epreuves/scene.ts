import * as Phaser from "phaser";
import { E, ECHARPES, aplat, brume, estampe, filet, hex, lanterne, parchemin, poser, rond, svg, trait, uri } from "./encre";
import { candidatSvg, maitreSvg, pangolinSvg, teteSvg, type Pose } from "./personnages";
import type { EpreuveOptions, SceneEvent, SceneModel, SceneSeat } from "./types";

export type Img = Phaser.GameObjects.Image;
export type Art = Record<string, string>;
export type XY = { x: number; y: number };
export const TITRE = '"P2 Pinceau", serif', TEXTE = '"Andika", system-ui, sans-serif';
export const echarpe = (t: number): string => ECHARPES[((t % ECHARPES.length) + ECHARPES.length) % ECHARPES.length]!;
const lookKey = (s: SceneSeat, pose: string, tint: string) => `${pose}-${tint}-${Object.values(s.look).join(".")}`;

/** Petits signes communs aux douze scènes. */
const COMMUN: Art = {
  "lanterne-oui": lanterne(true), "lanterne-non": lanterne(false), rouleau: svg(74, 48, parchemin(E.kaki)),
  "rouleau-soleil": svg(74, 48, parchemin(E.kaki, `<circle cx="36" cy="23" r="5" fill="${E.papier}"/>`)), "rouleau-lune": svg(74, 48, parchemin(E.indigo, `<path d="M39 17.500A6 6 0 1 0 39 28.500A7.500 7.500 0 0 1 39 17.500Z" fill="${E.papier}"/>`)),
  ecaille: pangolinSvg("assis"), roule: pangolinSvg("roule"),
  // le cercle d'encre : d'un seul geste, ouvert, comme on entoure un choix
  cercle: svg(120, 120, trait([[70, 10], [34, 14], [11, 44], [16, 82], [46, 108], [84, 104], [108, 72], [104, 36], [80, 15], [60, 15]], 9, E.kaki, { a: 1, b: 0.12, seed: 3 })),
  "tache-0": svg(90, 90, aplat(rond(45, 45, 24, 21, 4), E.encre) + aplat(rond(72, 30, 6, 6, 2), E.encre) + aplat(rond(20, 66, 5, 5, 7), E.encre) + aplat(rond(64, 72, 4, 4, 9), E.encre) + aplat(rond(16, 28, 3.5, 3.5, 1), E.encre)),
  sceau: svg(64, 64, aplat(rond(32, 32, 26, 25, 5), E.braise) + filet(rond(32, 32, 20, 19, 5), 2.5, E.papier) + trait([[22, 33], [29, 41], [43, 22]], 6, E.papier, { a: 0.7, b: 0.5 })),
  "sceau-non": svg(64, 64, aplat(rond(32, 32, 26, 25, 5), E.nuit) + trait([[22, 22], [42, 42]], 6, E.papier, { a: 0.7, b: 0.5 }) + trait([[42, 22], [22, 42]], 6, E.papier, { a: 0.7, b: 0.5 })),
  volute: svg(120, 60, brume(10, 26, 100, 13, E.blanc, 0.85)), poussiere: svg(60, 40, aplat(rond(20, 24, 13, 11), E.lin, 0.9) + aplat(rond(38, 20, 15, 13, 3), E.lin, 0.9) + aplat(rond(50, 28, 8, 7, 5), E.lin, 0.9)),
  gourde: svg(34, 44, estampe("M15 3C13 8 16 11 14 15C10 19 11 22 8 26C2 33 6 42 17 42C28 42 32 33 26 26C23 22 24 19 20 15C18 11 21 8 19 3Z", E.bois, 2.5) + filet("M10 27C14 30 20 30 24 27", 2, E.kaki)), "gourde-vide": svg(34, 44, filet("M15 3C13 8 16 11 14 15C10 19 11 22 8 26C2 33 6 42 17 42C28 42 32 33 26 26C23 22 24 19 20 15C18 11 21 8 19 3Z", 2.5, E.encre, 0.45)),
};

/** Un dessin SVG devient une texture nette, à la densité de l'écran. Rien n'est demandé au réseau. */
async function raster(s: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(s); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.ceil(img.width * res); c.height = Math.ceil(img.height * res);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Base des scènes des Trois Épreuves. Chaque scène peint d'abord son paysage entier (`fond`), à la
 * taille exacte de l'écran, puis pose dessus ce qui vit. Coordonnées en pixels CSS ; la caméra
 * grossit selon la densité de l'écran, donc le trait reste net.
 */
export abstract class EpreuveScene extends Phaser.Scene {
  W = 0; H = 0;
  protected readonly res: number;
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve(); private fondKey = "";
  /** Zones à toucher, avec le choix qu'elles rendent. */
  readonly touches: { x: number; y: number; w: number; h: number; choice: unknown }[] = [];
  constructor(protected m: SceneModel, protected o: EpreuveOptions, w: number, h: number, protected k: number) { super("epreuve"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(4, k * 2) : k * 1.25; }

  /** Dessins propres à la scène, le paysage à part. */
  protected art(): Art { return {}; }
  /** Le paysage, peint à la taille de l'écran. */
  protected abstract fond(): string;
  protected abstract draw(): void;
  protected abstract tell(events: SceneEvent[], next: SceneModel): Promise<void>;
  /** Couleur d'écharpe d'un siège. */
  protected tint(s: SceneSeat): string { return echarpe(Math.floor(s.i / 3)); }
  protected poses(): Pose[] { return ["debout"]; }

  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(E.brume); }
  /** Vrai quand l'image est peinte (banc d'essai). */
  get prete() { return this.up; }
  get large() { return this.W > 620; }
  private async ready(): Promise<void> {
    const want: Art = { ...COMMUN, ...this.art() }, d = this.dress();
    for (const s of this.m.seats) { const c = this.tint(s); want[lookKey(s, "tete", c)] = teteSvg(s.look, c); for (const p of d) want[lookKey(s, p, c)] = candidatSvg(s.look, p, c); }
    const f = `fond-${this.W}x${this.H}-${this.ambiance()}`, old = this.fondKey, jobs = Object.entries(want).filter(([key]) => !this.textures.exists(key)).map(([key, s]) => [key, s, this.res] as const), all = this.textures.exists(f) ? jobs : [...jobs, [f, this.fond(), this.k] as const];
    await Promise.all(all.map(async ([key, s, r]) => { const c = await raster(s, r); if (this.sys?.isActive() && !this.textures.exists(key)) this.textures.addCanvas(key, c); }));
    this.fondKey = f; if (old && old !== f && this.textures.exists(old)) { this.children.removeAll(true); this.textures.remove(old); }
  }
  private dress() { return this.poses(); }
  /** Change le paysage : une autre valeur le fait repeindre. */
  protected ambiance(): string { return ""; }
  private render() {
    if (!this.up || !this.sys?.isActive()) return;
    this.tweens.killAll(); this.time.removeAllEvents(); this.children.removeAll(true); this.touches.length = 0; this.cam();
    this.add.image(0, 0, this.fondKey).setOrigin(0).setScale(1 / this.k).setDepth(-100); this.draw();
  }
  set(m: SceneModel) {
    const key = JSON.stringify(m); if (key === this.seen) return;
    this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch(() => {});
  }
  play(events: SceneEvent[], next: SceneModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      // le choix est derrière nous : plus rien n'est entouré pendant le récit
      this.m = { ...this.m, can: false, picks: [], pick: null };
      if (this.up) { this.render(); if (this.sys?.isActive()) await this.tell(events, next); }
      this.m = next; if (this.up) { await this.ready(); this.render(); }
    }).catch(() => { this.m = next; });
    return this.queue;
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.queue = this.queue.then(async () => { this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); if (this.up) { await this.ready(); this.render(); } }).catch(() => {}); }

  // ───── dessin ─────
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(u / this.res); }
  /** Un candidat debout sur (x, y), haut de `h`. */
  protected perso(s: SceneSeat, x: number, y: number, h: number, pose: Pose = "debout"): Img { return this.img(lookKey(s, pose, this.tint(s)), x, y, h / 140, 0.5, 0.96); }
  protected tete(s: SceneSeat, x: number, y: number, size: number): Img { return this.img(lookKey(s, "tete", this.tint(s)), x, y, size / 96); }
  protected ombre(x: number, y: number, w: number) { return this.add.ellipse(x, y, w, w * 0.24, hex(E.encre), 0.22); }
  protected seat(i: number | null | undefined) { return i === null || i === undefined ? undefined : this.m.seats[i]; }
  protected sujet(code: string) { return this.m.subjects[code] ?? code; }
  protected texte(x: number, y: number, t: string, size: number, o: { c?: string; w?: number; ox?: number; oy?: number; titre?: boolean; trait?: string } = {}) {
    const l = this.add.text(x, y, t, { fontFamily: o.titre ? TITRE : TEXTE, fontSize: `${size}px`, fontStyle: o.titre ? "normal" : "bold", color: o.c ?? E.encre, resolution: this.k, align: "center", ...(o.trait ? { stroke: o.trait, strokeThickness: size * 0.22 } : {}), padding: { x: 2, y: 3 } }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    for (let f = size; o.w && l.width > o.w && f > size * 0.74; ) l.setFontSize(`${(f -= 0.5)}px`);
    if (o.w && l.width > o.w) { let s = t; while (s.length > 3 && l.width > o.w) { s = s.slice(0, -1); l.setText(`${s.trimEnd()}.`); } }
    return l;
  }
  /** Tablette de bois ou de papier, aux bords taillés à la main. */
  protected plaque(x: number, y: number, t: string, o: { size?: number; bg?: string; fg?: string; max?: number; titre?: boolean; ox?: number } = {}) {
    const size = o.size ?? 13, l = this.texte(0, 0, t, size, { c: o.fg ?? E.encre, w: o.max, titre: o.titre }), w = Math.max(size * 1.7, l.width + size * 0.8), h = size * 1.62, left = -(o.ox ?? 0.5) * w, g = this.add.graphics();
    l.setX(left + w / 2);
    const pts = [[0, 3], [w * 0.3, 0], [w * 0.7, 1], [w, 2], [w + 1.5, h * 0.5], [w - 1, h - 1], [w * 0.6, h + 1], [w * 0.25, h], [1, h - 2], [-1.5, h * 0.5]].map(([a, b]) => new Phaser.Geom.Point(left + a!, b! - h / 2));
    g.fillStyle(hex(E.encre), 0.25); g.fillPoints(pts.map((p) => new Phaser.Geom.Point(p.x + 1.5, p.y + 2.5)), true); g.fillStyle(hex(o.bg ?? E.papier)); g.fillPoints(pts, true); g.lineStyle(1.6, hex(E.encre), 1); g.strokePoints(pts, true, true);
    return this.add.container(x, y, [g, l]).setSize(w, h).setDepth(805);
  }
  /** Jauge au pinceau. `mark` : repère à atteindre, de 0 à 1. */
  protected jauge(x: number, y: number, w: number, h: number, part: number, c: string, mark?: number) {
    const g = this.add.graphics(), r = h / 2; g.fillStyle(hex(E.encre)); g.fillRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 2); g.fillStyle(hex(E.papier)); g.fillRoundedRect(x, y, w, h, r);
    const v = Math.max(0, Math.min(1, part)) * w; if (v > 1) { g.fillStyle(hex(c)); g.fillRoundedRect(x, y, Math.max(h, v), h, r); }
    if (mark !== undefined) { g.fillStyle(hex(E.encre)); g.fillRect(x + w * mark - 1, y - 5, 2.5, h + 10); g.fillTriangle(x + w * mark - 5, y - 8, x + w * mark + 6, y - 8, x + w * mark, y - 1); }
    return g;
  }
  protected ligne(pts: readonly XY[], w: number, c: string, a = 1) { const g = this.add.graphics(); g.lineStyle(w, hex(c), a); g.beginPath(); g.moveTo(pts[0]!.x, pts[0]!.y); for (const p of pts.slice(1)) g.lineTo(p.x, p.y); g.strokePath(); return g; }
  /** Zone à toucher, 44 pixels au moins : rend `choice` à la page. */
  protected touche(x: number, y: number, w: number, h: number, choice: unknown) {
    if (!this.m.can) return; const a = Math.max(44, w), b = Math.max(44, h);
    const z = this.add.zone(x, y, a, b).setInteractive({ useHandCursor: true }).setDepth(900); this.touches.push({ x, y, w: a, h: b, choice });
    z.on("pointerdown", () => { this.o.sound("pose"); this.o.onPick(choice); });
  }
  /** Entoure d'un geste d'encre ce qui est choisi. */
  protected entoure(x: number, y: number, size: number, sx = 1) { const r = this.img("cercle", x, y, size / 100).setDepth(800); r.scaleX *= sx; if (!this.o.reduced) this.tweens.add({ targets: r, angle: { from: -4, to: 5 }, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); return r; }
  /** Ce qu'on peut toucher respire doucement. */
  protected invite(target: Img | Phaser.GameObjects.Container | Phaser.GameObjects.Text) { if (this.m.can && !this.o.reduced) this.tweens.add({ targets: target, scaleX: target.scaleX * 1.05, scaleY: target.scaleY * 1.05, duration: 850, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); return target; }
  protected flotte(targets: object | object[], o: { y?: number; x?: number; angle?: number; ms?: number } = {}) { if (!this.o.reduced) this.tweens.add({ targets, ...(o.y ? { y: `+=${o.y}` } : {}), ...(o.x ? { x: `+=${o.x}` } : {}), ...(o.angle ? { angle: { from: -o.angle, to: o.angle } } : {}), duration: o.ms ?? 1900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }
  /** Deux nappes de brume qui glissent. */
  protected nappes(y: number, a = 0.8) { for (const [dx, dy, s] of [[-0.1, 0, 1.6], [0.62, 14, 1.2]] as const) { const v = this.img("volute", this.W * dx + 60, y + dy, s).setAlpha(a).setDepth(-40); this.flotte(v, { x: this.W * 0.22, ms: 9000 + dy * 200 }); } }

  // ───── récit ─────
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  protected move(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  /** Un sceau qui tombe : juste, ou non. */
  protected async tampon(x: number, y: number, ok: boolean, size = 46) {
    const s = this.img(ok ? "sceau" : "sceau-non", x, y, size / 64).setDepth(850).setAngle(ok ? -9 : 8), end = s.scale; s.setScale(end * 1.9).setAlpha(0); this.o.sound(ok ? "sceau" : "rate");
    await this.move(s, { scale: end, alpha: 1 }, 170, "Quad.easeIn"); return s;
  }
  protected tache(x: number, y: number, size = 60) { this.o.sound("tache"); const s = this.img("tache-0", x, y, size / 90).setDepth(700).setAngle((x * 7 + y * 3) % 360), end = s.scale; s.setScale(end * 0.2); this.tweens.add({ targets: s, scale: end, duration: this.o.reduced ? 1 : 140, ease: "Back.easeOut" }); return s; }
  protected nuage(x: number, y: number, size = 50) { const s = this.img("poussiere", x, y, size / 60).setDepth(600).setAlpha(0.95); this.tweens.add({ targets: s, scale: s.scale * 1.7, alpha: 0, y: y - 8, duration: this.o.reduced ? 1 : 420, onComplete: () => s.destroy() }); }
  /** Mot ou chiffre qui monte. */
  protected monte(x: number, y: number, t: string, o: { bg?: string; fg?: string; size?: number } = {}) {
    const l = this.plaque(Math.max(30, Math.min(this.W - 30, x)), y, t, { size: o.size ?? 18, bg: o.bg ?? E.papier, fg: o.fg, titre: true }).setDepth(870);
    if (this.o.reduced) return; l.setScale(0.4); this.tweens.add({ targets: l, scale: 1, y: y - 20, duration: 240, ease: "Back.easeOut" }); this.tweens.add({ targets: l, alpha: 0, delay: 850, duration: 240, onComplete: () => l.destroy() });
  }
  protected secoue(n = 5) { if (!this.o.reduced) this.cameras.main.shake(200, (n * this.k) / this.scale.width); }
  protected eclair(c: string, a = 0.5) { if (this.o.reduced) return; const r = this.add.rectangle(0, 0, this.W, this.H, hex(c), a).setOrigin(0).setDepth(890); this.tweens.add({ targets: r, alpha: 0, duration: 260, onComplete: () => r.destroy() }); }
  /** Au plus `n` faits de cette sorte racontés un par un ; les miens d'abord. */
  protected mine<T extends SceneEvent>(events: readonly T[], n: number): T[] { const me = this.m.me, team = me === null ? -1 : Math.floor(me / 3), w = (e: T) => (e.s === me && me !== null ? 0 : e.s !== undefined && Math.floor(e.s / 3) === team ? 1 : 2); return [...events].sort((a, b) => w(a) - w(b)).slice(0, n); }
}
export { maitreSvg, poser };
