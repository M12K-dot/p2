import * as Phaser from "phaser";
import { E, hex, lettres, svg, uri } from "./encre";
import { BALLON, ETOILE } from "./objets";
import { Planche, type Img, type Lieu, type Piece, type SceneEvent, type SceneModel, type Son, type Temps } from "./planche";
import { SCENES } from "./scenes";

export type SixOptions = { reduced: boolean; onPick(choice: unknown): void; sound(name: Son): void };
const POLICE = '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif';
type Corps = Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle;
type Pleine = Exclude<Piece, { k: "hot" }>;
/** Un éclat d'encre : une couronne de points qui grossissent vers le centre. */
const eclat = (c: string) => svg(200, 200, `<path d="${Array.from({ length: 6 }, (_, j) => Array.from({ length: 12 + j * 5 }, (_x, i) => { const a = (i / (12 + j * 5)) * Math.PI * 2 + j * 0.3, R = 26 + j * 13, r = 7.6 - j * 1.15; return `M${(100 + Math.cos(a) * R - r).toFixed(1)} ${(100 + Math.sin(a) * R).toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }).join("")).join("")}" fill="${c}"/>`);
const placard = (t: string, c: string) => lettres(t, 80, { c, sous: null, corps: 3.7 });

/** Un dessin devient une image nette, à la densité de l'écran. Rien n'est demandé au réseau. */
async function encre(s: string, k: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(s); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(img.width * k)); c.height = Math.max(1, Math.ceil(img.height * k)); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); return c;
}

/**
 * L'atelier : une seule scène Phaser pour les quinze modes. Il tire une planche (voir `planche.ts`) en trois
 * passages qui se recalent, fait courir chaque pièce vers sa nouvelle place, et joue les temps d'un échange.
 * Tout est en pixels CSS ; la caméra grossit selon la densité de l'écran.
 */
export class Atelier extends Phaser.Scene {
  private pret = false; private vu = ""; private file: Promise<void> = Promise.resolve(); private corps = new Map<string, { o: Corps; de: Pleine }>(); private zones: Phaser.GameObjects.Zone[] = [];
  constructor(private m: SceneModel, private o: SixOptions, private W: number, private H: number, private k: number) { super("six-sur-le-terrain"); }
  create() { this.cadre(); void this.tire(this.planche(), 0, true).then(() => { this.pret = true; if (this.vu && this.vu !== JSON.stringify(this.m)) void this.tire(this.planche(), 0); }); }
  private cadre() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(E.papier); }
  private planche(m: SceneModel = this.m) { const p = new Planche(m, this.W, this.H); SCENES[m.mode].dessine(p); return p; }
  private get vif() { return this.sys?.isActive(); }

  set(m: SceneModel) { const cle = JSON.stringify(m); if (cle === this.vu) return; this.vu = cle; this.file = this.file.then(async () => { this.m = m; if (this.pret) await this.tire(this.planche(), 150); }).catch((e) => console.error(e)); }
  play(ev: SceneEvent[], apres: SceneModel): Promise<void> {
    this.vu = JSON.stringify(apres);
    this.file = this.file.then(async () => {
      // les choix sont faits : plus rien à toucher pendant l'échange
      this.m = { ...this.m, can: false, picks: [] };
      if (this.pret && this.vif) { const p = this.planche(); await this.tire(p, 120); await this.attend(160); await this.joue(SCENES[this.m.mode].raconte(p, ev, apres)); }
      this.m = apres; if (this.pret) await this.tire(this.planche(), 420);
    }).catch((e) => { console.error(e); this.m = apres; });
    return this.file;
  }
  resize(w: number, h: number) {
    if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k);
    this.file = this.file.then(async () => { if (!this.pret) return; this.tweens.killAll(); this.children.removeAll(true); this.corps.clear(); this.zones = []; this.cadre(); await this.tire(this.planche(), 0); }).catch(() => {});
  }

  // ───── les encres ─────
  private async encres(l: Iterable<[cle: string, s: string, h: number]>) {
    const jobs: Promise<void>[] = [], vus = new Set<string>();
    for (const [cle, s, h] of l) {
      if (vus.has(cle) || this.textures.exists(cle)) continue; vus.add(cle);
      const haut = Number(/height="([\d.]+)"/.exec(s)![1]), k = Math.min(4, Math.max(0.35, (h / haut) * 1.1)) * this.k; jobs.push(encre(s, k).then((c) => { if (this.vif && !this.textures.exists(cle)) this.textures.addCanvas(cle, c); }));
    }
    await Promise.all(jobs);
  }

  // ───── tirer une planche ─────
  private async tire(p: Planche, ms: number, neuve = false) {
    const l = p.pieces.filter((i): i is Pleine => i.k !== "hot");
    await this.encres(l.filter((i): i is Img => i.k === "img").map((i) => [i.key, p.art.get(i.key)!, i.h] as [string, string, number])); if (!this.vif) return;
    const t = this.o.reduced ? 0 : ms, garde = new Set(l.map((i) => i.id));
    for (const [id, x] of this.corps) if (!garde.has(id)) { this.corps.delete(id); this.tweens.killTweensOf(x.o); if (t) this.tweens.add({ targets: x.o, alpha: 0, duration: t * 0.5, onComplete: () => x.o.destroy() }); else x.o.destroy(); }
    for (const i of l) this.pose(i, t);
    for (const z of this.zones) z.destroy(); this.zones = [];
    for (const i of p.pieces) if (i.k === "hot") { const z = this.add.zone(i.x, i.y, i.w, i.h).setInteractive({ useHandCursor: true }).setDepth(900); z.on("pointerdown", () => { this.o.sound("touche"); this.o.onPick(i.choice); }); this.zones.push(z); }
    if (neuve && !this.o.reduced) this.cale();
  }
  /** La première fois, les trois encres arrivent une par une et se calent. */
  private cale() { ([[E.jaune, -1, 0], [E.magenta, 1, 90], [E.cyan, -1, 180]] as const).forEach(([c, s, d]) => { const r = this.add.rectangle(0, 0, this.W, this.H, hex(c)).setOrigin(0).setDepth(880).setBlendMode(Phaser.BlendModes.MULTIPLY); this.tweens.add({ targets: r, x: s * this.W * 1.02, delay: 120 + d, duration: 420, ease: "Cubic.easeIn", onComplete: () => r.destroy() }); }); }
  private pose(i: Pleine, t: number) {
    const vieux = this.corps.get(i.id); if (vieux && vieux.de.k !== i.k) { vieux.o.destroy(); this.corps.delete(i.id); }
    const avant = this.corps.get(i.id), vers: Record<string, number> = { x: i.x, y: i.y, alpha: i.a }; let o: Corps;
    if (i.k === "img") {
      const im = (avant?.o as Phaser.GameObjects.Image | undefined) ?? this.add.image(i.x, i.y, i.key), de = { w: im.displayWidth, h: im.displayHeight }; if (im.texture.key !== i.key) im.setTexture(i.key); im.setOrigin(i.ox, i.oy).setBlendMode(i.encre ? Phaser.BlendModes.MULTIPLY : Phaser.BlendModes.NORMAL);
      vers.scaleX = i.w / im.width; vers.scaleY = i.h / im.height; vers.angle = i.r; if (avant && de.w) im.setScale(de.w / im.width, de.h / im.height); o = im;
    } else if (i.k === "txt") {
      const x = (avant?.o as Phaser.GameObjects.Text | undefined) ?? this.add.text(i.x, i.y, i.t, { fontFamily: POLICE, fontStyle: "bold", color: i.c, resolution: this.k });
      x.setText(i.t).setColor(i.c).setOrigin(i.ox, i.oy); let f = i.size; x.setFontSize(`${f}px`); while (x.width > i.max && f > i.size * 0.74) x.setFontSize(`${(f -= 0.5)}px`);
      if (x.width > i.max) { let s = i.t; while (s.length > 2 && x.width > i.max) { s = s.slice(0, -1); x.setText(`${s.trimEnd()}.`); } } o = x;
    } else { const r = (avant?.o as Phaser.GameObjects.Rectangle | undefined) ?? this.add.rectangle(i.x, i.y, 1, 1, hex(i.c)).setOrigin(0).setScale(i.w, i.h); r.setFillStyle(hex(i.c)); vers.scaleX = i.w; vers.scaleY = i.h; o = r; }
    o.setDepth(i.z); this.tweens.killTweensOf(o);
    if (t && avant) this.tweens.add({ targets: o, ...vers, duration: t, ease: "Cubic.easeInOut" });
    else { o.setPosition(i.x, i.y); if (vers.angle !== undefined) o.setAngle(vers.angle); if (vers.scaleX !== undefined) o.setScale(vers.scaleX, vers.scaleY); if (t) { o.setAlpha(0); this.tweens.add({ targets: o, alpha: i.a, duration: t }); } else o.setAlpha(i.a); }
    this.corps.set(i.id, { o, de: i });
  }

  // ───── l'échange ─────
  private attend(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  private va(targets: object, props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : Math.max(1, ms), ease, onComplete: () => r() }); }); }
  private async joue(l: Temps[]) {
    await this.encres([["ballon", BALLON, 40], ["etoile", ETOILE, 40], ...l.flatMap((b): [string, string, number][] => (b.b === "change" ? [[b.cle, b.svg, (this.corps.get(b.id)?.de as Img | undefined)?.h ?? this.H * 0.4]] : b.b === "vole" ? [[b.cle, b.svg, Math.max(40, b.h)]] : b.b === "eclate" ? [[`eclat:${b.c}`, eclat(b.c), 200]] : b.b === "affiche" ? [E.jaune, E.magenta, b.c ?? E.encre].map((c): [string, string, number] => [`placard:${b.t}:${c}`, placard(b.t, c), 90]) : []))]);
    const cote: Promise<void>[] = []; for (const b of l) { if (!this.vif) return; const r = this.temps(b); if (b.avec) cote.push(r); else await r; }
    await Promise.all(cote); await this.attend(220);
  }
  private temps(b: Temps): Promise<void> {
    switch (b.b) {
      case "attend": return this.attend(b.ms);
      case "son": this.o.sound(b.n); return Promise.resolve();
      case "secoue": if (!this.o.reduced) this.cameras.main.shake(170, (b.n * this.k) / this.scale.width); return Promise.resolve();
      case "change": { const x = this.corps.get(b.id); if (x?.de.k === "img" && this.textures.exists(b.cle)) { const im = x.o as Phaser.GameObjects.Image, h = im.displayHeight; im.setTexture(b.cle); im.setScale(h / im.height); } return Promise.resolve(); }
      case "bouge": {
        const x = this.corps.get(b.id); if (!x) return Promise.resolve(); const { x: vx, y: vy, r, a, s, w, h } = b.vers, v: Record<string, number> = {}; if (vx !== undefined) v.x = vx; if (vy !== undefined) v.y = vy; if (r !== undefined) v.angle = r; if (a !== undefined) v.alpha = a;
        if (s !== undefined && x.de.k === "img") { const im = x.o as Phaser.GameObjects.Image; v.scaleX = (x.de.w / im.width) * s; v.scaleY = (x.de.h / im.height) * s; } if (x.de.k === "box") { if (w !== undefined) v.scaleX = Math.max(0.01, w); if (h !== undefined) v.scaleY = Math.max(0.01, h); }
        return this.va(x.o, v, b.ms ?? 300, b.ease);
      }
      case "vole": return this.vole(b);
      case "eclate": {
        const r = this.add.image(b.ou.x, b.ou.y, `eclat:${b.c}`).setDepth(640).setBlendMode(Phaser.BlendModes.MULTIPLY), fin = ((b.r ?? 60) * 2) / r.width; r.setScale(fin * 0.25); if (this.o.reduced) { r.setScale(fin); return this.attend(60).then(() => r.destroy()); }
        return Promise.all([this.va(r, { scale: fin, angle: 24 }, 300, "Cubic.easeOut"), this.va(r, { alpha: 0 }, 380, "Quad.easeIn")]).then(() => r.destroy());
      }
      case "dit": {
        const z = b.taille ?? 16, x = this.add.text(0, 0, b.t, { fontFamily: POLICE, fontSize: `${z}px`, fontStyle: "bold", color: b.c ?? E.encre, resolution: this.k }).setOrigin(0.5), w = x.width + z, h = z * 1.55, sens = b.ou.x > this.W / 2 ? 1 : -1;
        const f = this.add.polygon(0, 0, [4, 0, w, 2, w - 4, h, 0, h - 2], hex(b.fond ?? E.jaune)).setOrigin(0.5), d = this.add.polygon(3, 3, [4, 0, w, 2, w - 4, h, 0, h - 2], hex(E.encre)).setOrigin(0.5);
        const q = this.add.container(Math.min(this.W - w / 2 - 5, Math.max(w / 2 + 5, b.ou.x)), Math.min(this.H - z, Math.max(z * 1.7, b.ou.y - z * 0.6)), [d, f, x]).setDepth(860); if (this.o.reduced) return this.attend(120).then(() => q.destroy());
        q.setScale(1.5).setAlpha(0).setAngle(sens * 9); this.tweens.add({ targets: q, alpha: 0, delay: 880, duration: 180, onComplete: () => q.destroy() }); return this.va(q, { scale: 1, alpha: 1, angle: sens * -2 }, 150, "Back.easeOut");
      }
      case "affiche": return this.placarde(b.t, b.c ?? E.encre);
    }
  }
  /** Le ballon : un arc, une traînée de points qui s'effacent, un petit écrasement à l'arrivée. */
  private async vole(b: Extract<Temps, { b: "vole" }>) {
    const a: Lieu = b.de, z: Lieu = b.a, im = this.add.image(a.x, a.y, b.cle).setDepth(700), cy = Math.min(a.y, z.y) - (b.haut ?? 50), s = { t: 0 }, k = b.h / im.height; im.setScale(k); let n = 0;
    await new Promise<void>((r) => { this.tweens.add({ targets: s, t: 1, duration: this.o.reduced ? 1 : (b.ms ?? 420), ease: "Sine.easeInOut", onUpdate: () => {
      const t = s.t, u = 1 - t, x = u * u * a.x + 2 * u * t * ((a.x + z.x) / 2) + t * t * z.x, y = u * u * a.y + 2 * u * t * cy + t * t * z.y; im.setPosition(x, y).setAngle(t * 300);
      if (!this.o.reduced && t * 9 > n && n < 9) { n++; const d = this.add.circle(x, y, b.h * (0.1 + n * 0.02), hex(b.file ?? E.jaune)).setDepth(690); this.tweens.add({ targets: d, alpha: 0, scale: 0.3, duration: 360, onComplete: () => d.destroy() }); }
    }, onComplete: () => r() }); });
    im.destroy();
  }
  /** L'annonce : le mot tombe en trois passages, jaune, magenta, puis l'encre, et se cale d'un coup sec. */
  private async placarde(t: string, c: string) {
    const x = this.W / 2, y = this.H * 0.42, h = Math.min(76, this.H * 0.2), fond = this.add.rectangle(0, y, this.W, h * 1.9, hex(E.papier), 0.94).setOrigin(0, 0.5).setDepth(869);
    const l = [E.jaune, E.magenta, c].map((q, i) => { const im = this.add.image(x, y, `placard:${t}:${q}`).setDepth(870 + i); if (i < 2) im.setBlendMode(Phaser.BlendModes.MULTIPLY); return im.setScale(Math.min(h / im.height, (this.W * 0.86) / im.width)); });
    if (this.o.reduced) { await this.attend(260); for (const i of [fond, ...l]) i.destroy(); return; }
    l.forEach((im, i) => { im.setAlpha(0); im.x += [-26, 24, 0][i]!; im.y += [14, -12, 0][i]!; this.tweens.add({ targets: im, alpha: 1, delay: i * 70, duration: 60 }); this.tweens.add({ targets: im, x: x + [5, 2.5, 0][i]!, y: y + [5, 2.5, 0][i]!, delay: 200, duration: 130, ease: "Back.easeOut" }); });
    await this.attend(820); await this.va([fond, ...l], { alpha: 0 }, 150); for (const i of [fond, ...l]) i.destroy();
  }
}
