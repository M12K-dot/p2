import * as Phaser from "phaser";
import { E, hex, lettres, rosace, svg, uri } from "./encre";
import { JETON } from "./objets";
import { Planche, large, type Img, type Lieu, type Piece, type SceneEvent, type SceneModel, type Son, type Temps } from "./planche";
import { SCENES } from "./scenes";

export type ComptoirOptions = { reduced: boolean; onPick(choice: unknown): void; sound(name: Son): void };
const POLICE = 'Georgia, "Noto Serif", "Times New Roman", serif';
type Corps = Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle;
type Pleine = Exclude<Piece, { k: "hot" }>;
const roue = (c: string) => svg(160, 160, rosace(80, 80, 78, { n: 7, petales: 16, c, trou: 0.4, w: 1.6 }));
const bandeau = (t: string) => lettres(t, 80, { c: E.encre, filet: E.or, ombre: E.vermillon });

/** Un dessin devient une image nette, à la densité de l'écran. Rien n'est demandé au réseau. */
async function tire(s: string, k: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(s); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(img.width * k)); c.height = Math.max(1, Math.ceil(img.height * k)); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); return c;
}

/**
 * La presse du Grand Comptoir : une seule scène Phaser pour les quinze modes. Elle imprime une planche (voir
 * `planche.ts`), glisse chaque pièce vers sa nouvelle place quand la planche change, et joue les temps du récit.
 * Tout est en pixels CSS ; la caméra grossit selon la densité de l'écran.
 */
export class Presse extends Phaser.Scene {
  private pret = false; private vu = ""; private file: Promise<void> = Promise.resolve(); private corps = new Map<string, { o: Corps; de: Pleine }>(); private zones: Phaser.GameObjects.Zone[] = [];
  constructor(private m: SceneModel, private o: ComptoirOptions, private W: number, private H: number, private k: number) { super("grand-comptoir"); }
  create() { this.cadre(); void this.imprime(this.planche(), 0).then(() => { this.pret = true; if (this.vu && this.vu !== JSON.stringify(this.m)) void this.imprime(this.planche(), 0); }); }
  private cadre() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(E.encre); }
  private planche(m: SceneModel = this.m) { const p = new Planche(m, this.W, this.H); SCENES[m.mode].dessine(p); return p; }
  private get vif() { return this.sys?.isActive(); }

  set(m: SceneModel) { const cle = JSON.stringify(m); if (cle === this.vu) return; this.vu = cle; this.file = this.file.then(async () => { this.m = m; if (this.pret) await this.imprime(this.planche(), 150); }).catch((e) => console.error(e)); }
  play(ev: SceneEvent[], apres: SceneModel): Promise<void> {
    this.vu = JSON.stringify(apres);
    this.file = this.file.then(async () => {
      // les choix sont faits : plus rien à toucher pendant le récit
      this.m = { ...this.m, can: false, picks: [] };
      if (this.pret && this.vif) { const p = this.planche(); await this.imprime(p, 120); await this.attend(180); await this.recite(SCENES[this.m.mode].raconte(p, ev, apres)); }
      this.m = apres; if (this.pret) await this.imprime(this.planche(), 420);
    }).catch((e) => { console.error(e); this.m = apres; });
    return this.file;
  }
  resize(w: number, h: number) {
    if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k);
    this.file = this.file.then(async () => { if (!this.pret) return; this.tweens.killAll(); this.children.removeAll(true); this.corps.clear(); this.zones = []; this.cadre(); await this.imprime(this.planche(), 0); }).catch(() => {});
  }

  // ───── les encres ─────
  private async encre(l: Iterable<[cle: string, s: string, h: number]>) {
    const jobs: Promise<void>[] = [], vus = new Set<string>();
    for (const [cle, s, h] of l) {
      if (vus.has(cle) || this.textures.exists(cle)) continue; vus.add(cle);
      const haut = Number(/height="([\d.]+)"/.exec(s)![1]), k = Math.min(4, Math.max(0.4, (h / haut) * 1.08)) * this.k; jobs.push(tire(s, k).then((c) => { if (this.vif && !this.textures.exists(cle)) this.textures.addCanvas(cle, c); }));
    }
    await Promise.all(jobs);
  }

  // ───── imprimer une planche ─────
  private async imprime(p: Planche, ms: number) {
    const l = p.pieces.filter((i): i is Pleine => i.k !== "hot");
    await this.encre(l.filter((i): i is Img => i.k === "img").map((i) => [i.key, p.art.get(i.key)!, i.h] as [string, string, number])); if (!this.vif) return;
    const t = this.o.reduced ? 0 : ms, garde = new Set(l.map((i) => i.id));
    for (const [id, x] of this.corps) if (!garde.has(id)) { this.corps.delete(id); this.tweens.killTweensOf(x.o); if (t) this.tweens.add({ targets: x.o, alpha: 0, duration: t * 0.6, onComplete: () => x.o.destroy() }); else x.o.destroy(); }
    for (const i of l) this.pose(i, t);
    for (const z of this.zones) z.destroy(); this.zones = [];
    for (const i of p.pieces) if (i.k === "hot") { const z = this.add.zone(i.x, i.y, i.w, i.h).setInteractive({ useHandCursor: true }).setDepth(900); z.on("pointerdown", () => { this.o.sound("touche"); this.o.onPick(i.choice); }); this.zones.push(z); }
  }
  private pose(i: Pleine, t: number) {
    const vieux = this.corps.get(i.id); if (vieux && vieux.de.k !== i.k) { vieux.o.destroy(); this.corps.delete(i.id); }
    const avant = this.corps.get(i.id), vers: Record<string, number> = { x: i.x, y: i.y, alpha: i.a }; let o: Corps;
    if (i.k === "img") {
      const im = (avant?.o as Phaser.GameObjects.Image | undefined) ?? this.add.image(i.x, i.y, i.key), de = { w: im.displayWidth, h: im.displayHeight }; if (im.texture.key !== i.key) im.setTexture(i.key); im.setOrigin(i.ox, i.oy);
      vers.scaleX = i.w / im.width; vers.scaleY = i.h / im.height; vers.angle = i.r; if (avant && de.w) im.setScale(de.w / im.width, de.h / im.height); o = im;
    } else if (i.k === "txt") {
      const x = (avant?.o as Phaser.GameObjects.Text | undefined) ?? this.add.text(i.x, i.y, i.t, { fontFamily: POLICE, fontStyle: "bold", color: i.c, resolution: this.k });
      x.setText(i.t).setColor(i.c).setOrigin(i.ox, i.oy); let f = i.size; x.setFontSize(`${f}px`); while (x.width > i.max && f > i.size * 0.72) x.setFontSize(`${(f -= 0.5)}px`);
      if (x.width > i.max) { let s = i.t; while (s.length > 2 && x.width > i.max) { s = s.slice(0, -1); x.setText(`${s.trimEnd()}.`); } } o = x;
    } else { const r = (avant?.o as Phaser.GameObjects.Rectangle | undefined) ?? this.add.rectangle(i.x, i.y, 1, 1, hex(i.c)).setOrigin(0).setScale(i.w, i.h); r.setFillStyle(hex(i.c)); vers.scaleX = i.w; vers.scaleY = i.h; o = r; }
    o.setDepth(i.z); this.tweens.killTweensOf(o);
    if (t && avant) this.tweens.add({ targets: o, ...vers, duration: t, ease: "Cubic.easeInOut" });
    else { o.setPosition(i.x, i.y); if (vers.angle !== undefined) o.setAngle(vers.angle); if (vers.scaleX !== undefined) o.setScale(vers.scaleX, vers.scaleY); if (t) { o.setAlpha(0); this.tweens.add({ targets: o, alpha: i.a, duration: t }); } else o.setAlpha(i.a); }
    this.corps.set(i.id, { o, de: i });
  }

  // ───── le récit ─────
  private attend(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  private va(targets: object, props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : Math.max(1, ms), ease, onComplete: () => r() }); }); }
  private async recite(l: Temps[]) {
    await this.encre([["jeton", JETON, 40], ...l.flatMap((b): [string, string, number][] => (b.b === "change" ? [[b.cle, b.svg, (this.corps.get(b.id)?.de as Img | undefined)?.h ?? this.H * 0.4]] : b.b === "vole" ? [[b.cle, b.svg, Math.max(40, b.h)]] : b.b === "rosace" ? [[`roue:${b.c}`, roue(b.c), 160]] : b.b === "voile" ? [[`voile:${b.t}`, bandeau(b.t), 90]] : []))]);
    const cote: Promise<void>[] = []; for (const b of l) { if (!this.vif) return; const r = this.temps(b); if (b.avec) cote.push(r); else await r; }
    await Promise.all(cote); await this.attend(240);
  }
  private temps(b: Temps): Promise<void> {
    switch (b.b) {
      case "attend": return this.attend(b.ms);
      case "son": this.o.sound(b.n); return Promise.resolve();
      case "secoue": if (!this.o.reduced) this.cameras.main.shake(190, (b.n * this.k) / this.scale.width); return Promise.resolve();
      case "eclair": { if (this.o.reduced) return Promise.resolve(); const r = this.add.rectangle(0, 0, this.W, this.H, hex(b.c), 0.6).setOrigin(0).setDepth(850); this.tweens.add({ targets: r, alpha: 0, duration: 260, onComplete: () => r.destroy() }); return Promise.resolve(); }
      case "change": { const x = this.corps.get(b.id); if (x?.de.k === "img" && this.textures.exists(b.cle)) { const im = x.o as Phaser.GameObjects.Image, h = im.displayHeight; im.setTexture(b.cle); im.setScale(h / im.height); } return Promise.resolve(); }
      case "bouge": {
        const x = this.corps.get(b.id); if (!x) return Promise.resolve(); const { x: vx, y: vy, r, a, s, w, h } = b.vers, v: Record<string, number> = {}; if (vx !== undefined) v.x = vx; if (vy !== undefined) v.y = vy; if (r !== undefined) v.angle = r; if (a !== undefined) v.alpha = a;
        if (s !== undefined && x.de.k === "img") { const im = x.o as Phaser.GameObjects.Image; v.scaleX = (x.de.w / im.width) * s; v.scaleY = (x.de.h / im.height) * s; } if (x.de.k === "box") { if (w !== undefined) v.scaleX = Math.max(0.01, w); if (h !== undefined) v.scaleY = Math.max(0.01, h); }
        return this.va(x.o, v, b.ms ?? 300, b.ease);
      }
      case "vole": return this.vole(b.de, b.a, b);
      case "rosace": {
        const r = this.add.image(b.ou.x, b.ou.y, `roue:${b.c}`).setDepth(640), fin = ((b.r ?? 70) * 2) / r.width; r.setScale(fin * 0.2); if (this.o.reduced) { r.setScale(fin); return this.attend(60).then(() => r.destroy()); }
        return Promise.all([this.va(r, { scale: fin, angle: 70 }, 420, "Cubic.easeOut"), this.va(r, { alpha: 0 }, 460, "Quad.easeIn")]).then(() => r.destroy());
      }
      case "dit": {
        const z = b.taille ?? 16, x = this.add.text(0, 0, b.t, { fontFamily: POLICE, fontSize: `${z}px`, fontStyle: "bold", color: b.c ?? E.clair, resolution: this.k }).setOrigin(0.5), f = this.add.rectangle(0, 0, Math.max(large(b.t, z) * 0.9, x.width) + z * 0.9, z * 1.6, hex(b.fond ?? E.vert)).setOrigin(0.5), o = this.add.rectangle(2.5, 2.5, f.width, f.height, hex(E.nuit)).setOrigin(0.5);
        const q = this.add.container(Math.min(this.W - f.width / 2 - 4, Math.max(f.width / 2 + 4, b.ou.x)), Math.min(this.H - z, Math.max(z * 2, b.ou.y - z)), [o, f, x]).setDepth(860); if (this.o.reduced) return this.attend(120).then(() => q.destroy());
        q.setScale(1, 0.1); this.tweens.add({ targets: q, alpha: 0, delay: 900, duration: 200, onComplete: () => q.destroy() }); return this.va(q, { scaleY: 1, y: q.y - 10 }, 190, "Back.easeOut");
      }
      case "voile": return this.voile(b.t);
    }
  }
  private async vole(a: Lieu, z: Lieu, o: { cle: string; h: number; n?: number; ms?: number; haut?: number }) {
    const nb = this.o.reduced ? 1 : Math.min(7, o.n ?? 1), un = async (i: number) => {
      if (i) await this.attend(i * 60); if (!this.vif) return; const im = this.add.image(a.x, a.y, o.cle).setDepth(700), cy = Math.min(a.y, z.y) - (o.haut ?? 40) - (i % 3) * 10, s = { t: 0 }; im.setScale(o.h / im.height);
      await new Promise<void>((r) => { this.tweens.add({ targets: s, t: 1, duration: this.o.reduced ? 1 : (o.ms ?? 430), ease: "Sine.easeInOut", onUpdate: () => { const t = s.t, u = 1 - t; im.setPosition(u * u * a.x + 2 * u * t * ((a.x + z.x) / 2 + (i - nb / 2) * 6) + t * t * z.x, u * u * a.y + 2 * u * t * cy + t * t * z.y); }, onComplete: () => r() }); }); im.destroy();
    };
    await Promise.all(Array.from({ length: nb }, (_, i) => un(i)));
  }
  /** L'annonce : une bande de papier se déroule, le mot gravé dessus, puis se replie. */
  private async voile(t: string) {
    const h = Math.min(104, this.H * 0.26), L = this.W * 1.02, im = this.add.image(0, 0, `voile:${t}`); im.setScale(Math.min((h * 0.6) / im.height, (this.W * 0.84) / im.width));
    const b = this.add.container(this.W / 2, this.H * 0.44, [this.add.rectangle(0, 4, L, h, hex(E.nuit)), this.add.rectangle(0, 0, L, h, hex(E.saumon)), this.add.rectangle(0, -h / 2 + 5, L, 3, hex(E.encre)), this.add.rectangle(0, h / 2 - 5, L, 3, hex(E.encre)), im]).setDepth(870);
    if (this.o.reduced) { await this.attend(260); b.destroy(); return; }
    b.setScale(0.02, 1); await this.va(b, { scaleX: 1 }, 220, "Cubic.easeOut"); await this.attend(600); await this.va(b, { scaleX: 0.02 }, 180, "Quad.easeIn"); b.destroy();
  }
}
