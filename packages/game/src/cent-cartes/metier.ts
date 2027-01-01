import * as Phaser from "phaser";
import { P, dims, hex, motPerle, uri } from "./perles";
import { SCENES } from "./scenes";
import { dessineTable } from "./table";
import { surEcran, vraiToucher, type Appui } from "./toucher";
import { Trame, largeur, type Geste, type Img, type Lieu, type Piece, type SceneEvent, type SceneModel, type Son, type Temps } from "./trame";

export type CartesOptions = { reduced: boolean; /** Police du site, celle des cartes. */ police: string; onPick(choice: unknown): void; onGeste(g: Geste): void; sound(name: Son): void };
type Corps = Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle;
type Pleine = Exclude<Piece, { k: "hot" }>;
const bandeau = (t: string, c = "w") => motPerle(t, c).svg(6);

/** Un dessin devient une image nette, à la densité de l'écran. Rien n'est demandé au réseau. */
async function tire(s: string, k: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(s); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(img.width * k)); c.height = Math.max(1, Math.ceil(img.height * k)); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); return c;
}

/**
 * Le métier à perler : une seule scène Phaser pour les quinze modes et leurs défis. Il pose une trame (voir
 * `trame.ts`), retourne une carte quand sa face change, glisse chaque pièce vers sa nouvelle place, et joue les
 * temps du récit. Tout est en pixels CSS ; la caméra grossit selon la densité de l'écran.
 */
export class Metier extends Phaser.Scene {
  private pret = false; private vu = ""; private file: Promise<void> = Promise.resolve(); private corps = new Map<string, { o: Corps; de: Pleine }>(); private zones: Phaser.GameObjects.Zone[] = []; private pose0: Appui | null = null;
  constructor(private m: SceneModel, private o: CartesOptions, private W: number, private H: number, private k: number) { super("cent-cartes"); }
  create() { this.cadre(); void this.tisse(this.trame(), 0).then(() => { this.pret = true; if (this.vu && this.vu !== JSON.stringify(this.m)) void this.tisse(this.trame(), 0); }); }
  private cadre() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(P.kaolin); }
  private trame(m: SceneModel = this.m) { const p = new Trame(m, this.W, this.H), s = SCENES[m.mode]; if (m.defi) dessineTable(p, s, m.defi); else s.dessine(p); return p; }
  private get vif() { return this.sys?.isActive(); }

  /** Une carte touchée répond tout de suite : on ne fait pas la queue derrière les glissements précédents. */
  set(m: SceneModel) { const cle = JSON.stringify(m); if (cle === this.vu) return; this.vu = cle; this.file = this.file.then(async () => { if (this.vu !== cle) return; this.m = m; if (this.pret) await this.tisse(this.trame(), 190); }).catch((e) => console.error(e)); }
  play(ev: SceneEvent[], apres: SceneModel): Promise<void> {
    this.vu = JSON.stringify(apres);
    this.file = this.file.then(async () => {
      // les choix sont faits : plus rien à toucher pendant le récit
      this.m = { ...this.m, can: false, picks: [], defi: null };
      if (this.pret && this.vif) { const p = this.trame(); await this.tisse(p, 160); await this.attend(200); await this.recite(SCENES[this.m.mode].raconte(p, ev, apres)); }
      this.m = apres; if (this.pret) await this.tisse(this.trame(), 380);
    }).catch((e) => { console.error(e); this.m = apres; });
    return this.file;
  }
  resize(w: number, h: number) {
    if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k);
    this.file = this.file.then(async () => { if (!this.pret) return; this.cadre(); await this.tisse(this.trame(), 0); }).catch(() => {});
  }

  private async encre(l: Iterable<[cle: string, s: string, h: number]>) {
    const jobs: Promise<void>[] = [], vus = new Set<string>();
    for (const [cle, s, h] of l) { if (vus.has(cle) || this.textures.exists(cle)) continue; vus.add(cle); const k = Math.min(3, Math.max(0.3, (h / dims(s).h) * 1.05)) * this.k; jobs.push(tire(s, k).then((c) => { if (this.vif && !this.textures.exists(cle)) this.textures.addCanvas(cle, c); })); }
    await Promise.all(jobs);
  }

  // ───── poser une trame ─────
  private async tisse(p: Trame, ms: number) {
    const l = p.pieces.filter((i): i is Pleine => i.k !== "hot");
    await this.encre(l.filter((i): i is Img => i.k === "img").map((i) => [i.key, p.art.get(i.key)!, i.h] as [string, string, number])); if (!this.vif) return;
    const t = this.o.reduced ? 0 : ms, garde = new Set(l.map((i) => i.id));
    for (const [id, x] of this.corps) if (!garde.has(id)) { this.corps.delete(id); this.tweens.killTweensOf(x.o); if (t) this.tweens.add({ targets: x.o, alpha: 0, duration: t * 0.6, onComplete: () => x.o.destroy() }); else x.o.destroy(); }
    for (const i of l) this.pose(i, t);
    for (const z of this.zones) z.destroy(); this.zones = [];
    for (const i of p.pieces) if (i.k === "hot") { const z = this.add.zone(i.x, i.y, i.w, i.h).setInteractive({ useHandCursor: true }).setDepth(900); const ici = (q: Phaser.Input.Pointer): Appui => ({ cle: JSON.stringify(i), ...surEcran(q.event), page: window.scrollY });
      z.on("pointerdown", (q: Phaser.Input.Pointer) => { this.pose0 = ici(q); });
      z.on("pointerup", (q: Phaser.Input.Pointer) => { const a = this.pose0; this.pose0 = null; if (!vraiToucher(a, ici(q), q.wasCanceled)) return; this.o.sound("touche"); if (i.geste) this.o.onGeste(i.geste); else this.o.onPick(i.choice); }); this.zones.push(z); }
  }
  private pose(i: Pleine, t: number) {
    const vieux = this.corps.get(i.id); if (vieux && vieux.de.k !== i.k) { vieux.o.destroy(); this.corps.delete(i.id); }
    const avant = this.corps.get(i.id), vers: Record<string, number> = { x: i.x, y: i.y, alpha: i.a }; let o: Corps;
    if (i.k === "img") {
      const im = (avant?.o as Phaser.GameObjects.Image | undefined) ?? this.add.image(i.x, i.y, i.key), d0 = avant?.de as Img | undefined, retourne = !!t && !!i.tourne && !!d0 && d0.key.slice(0, 3) !== i.key.slice(0, 3), mesure = () => { const f = im.texture.get(); return { w: f.width, h: f.height }; }; im.setOrigin(i.ox, i.oy); vers.angle = i.r;
      if (retourne) { const a = mesure(), vx = i.x, vy = i.y; this.tweens.killTweensOf(im); im.setDepth(i.z); this.corps.set(i.id, { o: im, de: i }); this.tweens.add({ targets: im, scaleX: 0.02 * (i.w / a.w), x: vx, y: vy, alpha: i.a, duration: t * 0.5, ease: "Quad.easeIn", onComplete: () => { im.setTexture(i.key); const b = mesure(); im.setScale(0.02, i.h / b.h); this.tweens.add({ targets: im, scaleX: i.w / b.w, duration: t * 0.6, ease: "Back.easeOut" }); } }); return; }
      const dw = im.displayWidth, dh = im.displayHeight; if (im.texture.key !== i.key) im.setTexture(i.key); const m = mesure(); vers.scaleX = i.w / m.w; vers.scaleY = i.h / m.h; if (avant && dw) im.setScale(dw / m.w, dh / m.h); o = im;
    } else if (i.k === "txt") {
      const x = (avant?.o as Phaser.GameObjects.Text | undefined) ?? this.add.text(i.x, i.y, i.t, { fontFamily: this.o.police, fontStyle: "bold", color: i.c, align: "center", resolution: this.k, lineSpacing: 0 });
      x.setText(i.t).setColor(i.c).setOrigin(i.ox, i.oy).setFontSize(`${i.size}px`); const voulu = i.size * 1.24, lignes = i.t.split("\n").length, vrai = x.height / lignes; x.setLineSpacing(lignes > 1 ? voulu - vrai : 0);
      // une police de secours plus large que prévu : on resserre, sans jamais couper
      x.setScale(1); const s = Math.min(1, i.max / Math.max(1, x.width)); vers.scaleX = s; vers.scaleY = s; x.setScale(s); o = x;
    } else { const r = (avant?.o as Phaser.GameObjects.Rectangle | undefined) ?? this.add.rectangle(i.x, i.y, 1, 1, hex(i.c)).setOrigin(0).setScale(i.w, i.h); r.setFillStyle(hex(i.c)); vers.scaleX = i.w; vers.scaleY = i.h; o = r; }
    o.setDepth(i.z); this.tweens.killTweensOf(o);
    if (t && avant) this.tweens.add({ targets: o, ...vers, duration: t, ease: "Cubic.easeInOut" });
    else { o.setPosition(i.x, i.y); if (vers.angle !== undefined) o.setAngle(vers.angle); if (vers.scaleX !== undefined) o.setScale(vers.scaleX, vers.scaleY); if (t) { o.setAlpha(0); this.tweens.add({ targets: o, alpha: i.a, duration: t, delay: i.k === "txt" && i.de ? t * 0.45 : 0 }); } else o.setAlpha(i.a); }
    this.corps.set(i.id, { o, de: i });
  }

  // ───── le récit ─────
  private attend(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  private va(targets: object, props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : Math.max(1, ms), ease, onComplete: () => r() }); }); }
  private async recite(l: Temps[]) {
    await this.encre(l.flatMap((b): [string, string, number][] => (b.b === "change" ? [[b.cle, b.svg, (this.corps.get(b.id)?.de as Img | undefined)?.h ?? 80]] : b.b === "vole" ? [[b.cle, b.svg, Math.max(24, b.h)]] : b.b === "bandeau" ? [[`bandeau:${b.c ?? "w"}:${b.t}`, bandeau(b.t, b.c), 60]] : [])));
    const cote: Promise<void>[] = []; for (const b of l) { if (!this.vif) return; const r = this.temps(b); if (b.avec) cote.push(r); else await r; }
    await Promise.all(cote); await this.attend(260);
  }
  private temps(b: Temps): Promise<void> {
    switch (b.b) {
      case "attend": return this.attend(b.ms);
      case "son": this.o.sound(b.n); return Promise.resolve();
      case "secoue": if (!this.o.reduced) this.cameras.main.shake(180, (b.n * this.k) / this.scale.width); return Promise.resolve();
      case "change": {
        const x = this.corps.get(b.id); if (x?.de.k !== "img" || !this.textures.exists(b.cle)) return Promise.resolve(); const im = x.o as Phaser.GameObjects.Image, h = x.de.h, met = () => { im.setTexture(b.cle); im.setScale(h / im.texture.get().height); };
        if (!b.tourne || this.o.reduced) { met(); return Promise.resolve(); } this.tweens.add({ targets: im, scaleX: 0.01, duration: 130, onComplete: () => { met(); const s = im.scaleX; im.scaleX = 0.01; this.tweens.add({ targets: im, scaleX: s, duration: 170, ease: "Back.easeOut" }); } }); return Promise.resolve();
      }
      case "bouge": {
        const x = this.corps.get(b.id); if (!x) return Promise.resolve(); const { x: vx, y: vy, r, a, s, w, h } = b.vers, v: Record<string, number> = {}; if (vx !== undefined) v.x = vx; if (vy !== undefined) v.y = vy; if (r !== undefined) v.angle = r; if (a !== undefined) v.alpha = a;
        if (s !== undefined && x.de.k === "img") { const f = (x.o as Phaser.GameObjects.Image).texture.get(); v.scaleX = (x.de.w / f.width) * s; v.scaleY = (x.de.h / f.height) * s; } if (x.de.k === "box") { if (w !== undefined) v.scaleX = Math.max(0.01, w); if (h !== undefined) v.scaleY = Math.max(0.01, h); }
        return this.va(x.o, v, b.ms ?? 300, b.ease);
      }
      case "vole": return this.vole(b.de, b.a, b);
      case "eclat": return this.eclat(b.ou, b.c, b.n ?? 12, b.r ?? Math.min(90, this.W * 0.2));
      case "onde": { const o = this.add.circle(b.ou.x, b.ou.y, 8).setStrokeStyle(5, hex(b.c)).setDepth(640), f = (b.r ?? 70) / 8; if (this.o.reduced) return this.attend(60).then(() => o.destroy()); this.tweens.add({ targets: o, alpha: 0, duration: 420, ease: "Quad.easeIn" }); return this.va(o, { scale: f }, 420, "Cubic.easeOut").then(() => o.destroy()); }
      case "dit": {
        const z = b.taille ?? 16, x = this.add.text(0, 0, b.t, { fontFamily: this.o.police, fontSize: `${z}px`, fontStyle: "bold", color: b.c ?? P.ivoire, resolution: this.k }).setOrigin(0.5), w = Math.max(largeur(b.t, z), x.width) + z * 1.1, f = this.add.rectangle(0, 0, w, z * 1.7, hex(b.fond ?? P.lagon)).setOrigin(0.5), o = this.add.rectangle(3, 3, w, z * 1.7, hex(P.noir), 0.5).setOrigin(0.5);
        const q = this.add.container(Math.min(this.W - w / 2 - 5, Math.max(w / 2 + 5, b.ou.x)), Math.min(this.H - z * 1.2, Math.max(z * 2.4, b.ou.y - z)), [o, f, x]).setDepth(860); if (this.o.reduced) return this.attend(120).then(() => q.destroy());
        q.setScale(0.5); this.tweens.add({ targets: q, alpha: 0, delay: 1000, duration: 220, onComplete: () => q.destroy() }); return this.va(q, { scale: 1, y: q.y - 12 }, 210, "Back.easeOut");
      }
      case "bandeau": return this.bandeau(b.t, b.c);
    }
  }
  /** Des perles qui s'éparpillent : la réponse de la trame à un beau geste. */
  private eclat(a: Lieu, c: readonly string[], n: number, r: number): Promise<void> {
    if (this.o.reduced) return Promise.resolve();
    return Promise.all(Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + (i % 3) * 0.3, d = r * (0.55 + (i % 4) * 0.15), o = this.add.circle(a.x, a.y, 4 + (i % 3), hex(c[i % c.length]!)).setDepth(700); return this.va(o, { x: a.x + Math.cos(t) * d, y: a.y + Math.sin(t) * d + 14, scale: 0.35, alpha: 0.2 }, 380 + (i % 4) * 50, "Cubic.easeOut").then(() => o.destroy()); })).then(() => {});
  }
  private async vole(a: Lieu, z: Lieu, o: { cle: string; h: number; n?: number; ms?: number; haut?: number; tour?: number }) {
    const nb = this.o.reduced ? 1 : Math.min(8, o.n ?? 1), un = async (i: number) => {
      if (i) await this.attend(i * 45); if (!this.vif) return; const im = this.add.image(a.x, a.y, o.cle).setDepth(720), cy = Math.min(a.y, z.y) - (o.haut ?? 46) - (i % 3) * 12, s = { t: 0 }; im.setScale(o.h / im.texture.get().height);
      await new Promise<void>((r) => { this.tweens.add({ targets: s, t: 1, duration: this.o.reduced ? 1 : (o.ms ?? 420), ease: "Sine.easeInOut", onUpdate: () => { const t = s.t, u = 1 - t; im.setPosition(u * u * a.x + 2 * u * t * ((a.x + z.x) / 2 + (i - nb / 2) * 8) + t * t * z.x, u * u * a.y + 2 * u * t * cy + t * t * z.y); if (o.tour) im.setAngle(360 * o.tour * t); }, onComplete: () => r() }); }); im.destroy();
    };
    await Promise.all(Array.from({ length: nb }, (_, i) => un(i)));
  }
  /** L'annonce : un mot de perles sur une bande noire, qui se tend puis se replie. */
  private async bandeau(t: string, c?: string) {
    const h = Math.min(92, this.H * 0.24), im = this.add.image(0, 0, `bandeau:${c ?? "w"}:${t}`), f = im.texture.get(); im.setScale(Math.min((h * 0.56) / f.height, (this.W * 0.88) / f.width));
    const b = this.add.container(this.W / 2, this.H * 0.42, [this.add.rectangle(0, 0, this.W * 1.02, h, hex(P.noir)), this.add.rectangle(0, -h / 2 + 4, this.W * 1.02, 4, hex(P.jaune)), this.add.rectangle(0, h / 2 - 4, this.W * 1.02, 4, hex(P.corail)), im]).setDepth(870);
    if (this.o.reduced) { await this.attend(260); b.destroy(); return; }
    b.setScale(1, 0.03); await this.va(b, { scaleY: 1 }, 200, "Back.easeOut"); await this.attend(640); await this.va(b, { scaleY: 0.03 }, 160, "Quad.easeIn"); b.destroy();
  }
}
