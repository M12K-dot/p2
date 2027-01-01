import * as Phaser from "phaser";
import type { Nom } from "./icones";
import { C, alea, dalle, feuille, mix, nuage, signe, type XY } from "./iso";
import { large, type Plan, type Sprite, type Texte } from "./plan";
import { raconter, type Trait } from "./recit";
import { planDe } from "./scenes";
import type { CitesEvent, CitesModel, CitesOptions } from "./types";

const FONT = '"Archivo Variable", system-ui, sans-serif', hex = (c: string) => parseInt(c.slice(1, 7), 16);
type Img = Phaser.GameObjects.Image; type Mot = Phaser.GameObjects.Text;
/** Une même image garde le même nom d'un plan à l'autre : les numéros internes ne comptent pas. */
function cle(svg: string): string { const s = svg.replace(/(id="|url\(#)([a-z]+)\d+/g, "$1$2"); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31 + c) | 0; } return `c${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${s.length}`; }
async function raster(svg: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await img.decode();
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(img.width * res)); c.height = Math.max(1, Math.ceil(img.height * res)); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); return c;
}
type Pose = { o: Img; key: string; s: Sprite };

/**
 * La scène des Cités Libres. Elle ne décide de rien : elle pose le plan de la manche, puis le fait vivre.
 * D'un plan au suivant, une pièce qui bouge glisse, une pièce qui change se retourne, une pièce neuve se lève.
 */
export class CitesScene extends Phaser.Scene {
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve(); private plan!: Plan; private fond: Img | null = null; private poses = new Map<string, Pose>(); private mots = new Map<string, Mot>(); private touches: Phaser.GameObjects.GameObject[] = []; private readonly res: number; private used = new Map<string, number>(); private tour = 0;
  constructor(private m: CitesModel, private o: CitesOptions, private W: number, private H: number, private k: number) { super("cites"); this.res = Math.min(3, k * 1.25); }
  create() { this.cam(); void this.pose(false).then(() => { this.up = true; }).catch((e) => { console.error(e); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(C.nuit); }
  private alive() { return !!this.sys?.isActive(); }

  // ───── poser un plan ─────
  private async texture(svg: string, res: number): Promise<string> { const key = `${cle(svg)}x${Math.round(res * 10)}`; this.used.set(key, this.tour); if (!this.textures.exists(key)) { const c = await raster(svg, res); if (this.alive() && !this.textures.exists(key)) this.textures.addCanvas(key, c); } return key; }
  private async pose(vif: boolean) {
    this.tour++; const p = planDe(this.m, this.W, this.H), [bg, ...keys] = await Promise.all([this.texture(p.fond, this.k), ...p.sprites.map((s) => this.texture(s.svg, this.res))]); if (!this.alive()) return; this.plan = p; const calme = this.o.reduced || !vif;
    if (this.fond?.texture.key !== bg) { const old = this.fond; this.fond = this.add.image(0, 0, bg!).setOrigin(0).setDisplaySize(p.W, p.H).setDepth(0); if (old) { if (calme) old.destroy(); else { this.fond.setAlpha(0); this.tweens.add({ targets: this.fond, alpha: 1, duration: 500, onComplete: () => old.destroy() }); } } }
    const keep = new Set<string>(); p.sprites.forEach((s, i) => { keep.add(s.id); this.sprite(s, keys[i]!, calme); });
    for (const [id, q] of this.poses) if (!keep.has(id)) { this.poses.delete(id); this.tweens.killTweensOf(q.o); if (calme) q.o.destroy(); else this.tweens.add({ targets: q.o, alpha: 0, y: q.o.y + 10, duration: 240, onComplete: () => q.o.destroy() }); }
    const said = new Set<string>(); for (const t of p.textes) { said.add(t.id); this.mot(t, calme); } for (const [id, t] of this.mots) if (!said.has(id)) { t.destroy(); this.mots.delete(id); }
    this.zones(); if (this.used.size > 420) for (const [key, n] of this.used) if (n < this.tour - 1) { this.used.delete(key); if (this.textures.exists(key)) this.textures.remove(key); }
  }
  /** Le milieu du bas d'une pièce est son pied : elle se lève et se retourne dessus. */
  private sprite(s: Sprite, key: string, calme: boolean) {
    const x = s.x + s.w / 2, y = s.y + s.h, old = this.poses.get(s.id); let o = old?.o;
    if (!o) { o = this.add.image(x, y, key).setOrigin(0.5, 1); o.setDisplaySize(s.w, s.h); if (!calme && s.z < 60) { const k = o.scaleY; o.setScale(o.scaleX, k * 0.3).setAlpha(0); this.tweens.add({ targets: o, scaleY: k, alpha: s.alpha, duration: 320, ease: "Back.easeOut" }); } else o.setAlpha(s.alpha); }
    else {
      const moved = Math.abs(o.x - x) + Math.abs(old!.s.y + old!.s.h - y) > 3, same = old!.key === key; this.tweens.killTweensOf(o); if (!same) o.setTexture(key); o.setDisplaySize(s.w, s.h).setAlpha(s.alpha); const kx = o.scaleX, ky = o.scaleY;
      if (calme) o.setPosition(x, y); else if (moved) { this.tweens.add({ targets: o, x, y, duration: 620, ease: "Cubic.easeInOut", onComplete: () => this.flotte(s, o!) }); } else { o.setPosition(x, y); if (!same && s.z >= 12 && s.z < 60) { o.setScale(kx * 1.06, ky * 0.9); this.tweens.add({ targets: o, scaleX: kx, scaleY: ky, duration: 360, ease: "Back.easeOut" }); } }
      if (moved && !calme) { this.poses.set(s.id, { o: o.setDepth(s.z), key, s }); return; }
    }
    o.setDepth(s.z); this.poses.set(s.id, { o, key, s }); this.flotte(s, o);
  }
  /** Une île, une nef ou un ballon ne tient jamais tout à fait en place. */
  private flotte(s: Sprite, o: Img) { if (!s.flotte || this.o.reduced || !o.active) return; const y = s.y + s.h; o.y = y; this.tweens.add({ targets: o, y: y - s.flotte * 1.6, duration: 1500 + 900 * alea(s.x + s.y), yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: 600 * alea(s.w + s.x) }); }
  private ecrire(t: string, s: number, c: string, halo?: string | null, gras = true): Mot { const o = this.add.text(0, 0, t, { fontFamily: FONT, fontSize: `${s}px`, fontStyle: gras ? "700" : "400", color: c, resolution: this.k }); if (halo) o.setStroke(halo, 3.5); return o; }
  private mot(t: Texte, calme: boolean) {
    const old = this.mots.get(t.id), was = old?.text; old?.destroy(); const o = this.ecrire(t.t, t.s, t.c, t.halo, t.gras).setOrigin(t.ax, 0.5).setPosition(t.x, t.y).setDepth(t.z); if (o.width > t.l + 1) o.setScale(t.l / o.width);
    if (!calme && was !== undefined && was !== t.t) { const k = o.scaleX; o.setScale(k * 1.35); this.tweens.add({ targets: o, scale: k, duration: 380, ease: "Back.easeOut" }); } this.mots.set(t.id, o);
  }
  private zones() {
    for (const t of this.touches) t.destroy(); this.touches = [];
    for (const z of this.plan.zones) {
      if (!z.ok) continue; const h = this.add.zone(z.x, z.y, z.rx * 2, z.ry * 2).setDepth(900), f = z.losange ? new Phaser.Geom.Polygon([0, z.ry, z.rx, 0, z.rx * 2, z.ry, z.rx, z.ry * 2]) : null; if (f) h.setInteractive(f, Phaser.Geom.Polygon.Contains); else h.setInteractive(); h.input!.cursor = "pointer"; this.touches.push(h);
      h.on("pointerdown", () => { this.o.sound("pas"); if (!this.o.reduced) this.onde(z.x, z.y, Math.min(z.rx, 34), C.or); this.o.onPick(z.geste); });
      if (z.losange && !z.sel) { const g = this.add.graphics({ x: z.x, y: z.y }).setDepth(50); g.lineStyle(2, hex(C.or), 1).strokePoints([{ x: -z.rx, y: 0 }, { x: 0, y: -z.ry }, { x: z.rx, y: 0 }, { x: 0, y: z.ry }], true); g.setAlpha(0.75); if (!this.o.reduced) this.tweens.add({ targets: g, alpha: 0.2, duration: 900, yoyo: true, repeat: -1, delay: (z.x + z.y) % 500 }); this.touches.push(g); }
    }
  }

  // ───── suivre la partie ─────
  set(m: CitesModel) { const key = JSON.stringify(m); if (key === this.seen) return; this.seen = key; const vif = m.mode === this.m.mode; this.queue = this.queue.then(async () => { await this.prete(); this.m = m; if (this.alive()) await this.pose(vif); }).catch(() => {}); }
  play(ev: CitesEvent[], next: CitesModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      await this.prete(); const before: CitesModel = { ...this.m, can: false, pick: null, picks: [] }, r = raconter(before, ev); this.m = before;
      if (this.alive()) {
        await this.pose(true);
        // son propre raté d'abord, seul : rien ne part de sa place
        if (r.rate || r.retenue) await this.rate(r.rate, r.retenue);
        await this.avant(r.avant); this.m = { ...next, can: false }; await this.pose(true); await this.attendre(180); for (const lot of r.apres) await this.lot(lot);
      }
      this.m = next; if (this.alive()) await this.pose(true);
    }).catch((e) => { console.error(e); this.m = next; if (this.alive()) return this.pose(false); });
    return this.queue;
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.queue = this.queue.then(async () => { await this.prete(); this.W = w; this.H = h; if (!this.alive()) return; this.scale.resize(w * this.k, h * this.k); this.cam(); await this.pose(false); }).catch(() => {}); }
  private async prete() { for (let i = 0; !this.up && i < 400; i++) await new Promise((r) => setTimeout(r, 15)); }

  // ───── les gestes ─────
  private attendre(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(60, ms) : ms, () => r())); }
  private bouge(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeOut") { return new Promise<void>((r) => { this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); }); }
  private lieu(a: string): XY { return this.plan.ancres[a] ?? this.plan.ancres.but ?? { x: this.W / 2, y: this.H * 0.4 }; }
  private nom(i: number | undefined) { return i === undefined ? "" : i === this.m.me ? this.m.mots.toi : (this.m.seats.find((s) => s.i === i)?.short ?? ""); }
  private get grand() { return this.W > 620; }
  /** Un disque clair et son signe, la monnaie de tous les gestes. */
  private async jeton(n: Nom, c: string, s: number) { const key = await this.texture(feuille(s + 3, s + 3, `<circle cx="${s / 2 + 1.5}" cy="${s / 2 + 2}" r="${s / 2}" fill="${C.ombre}" opacity=".5"/><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="${C.creme}"/>${signe(n, s * 0.17, s * 0.17, s * 0.66, c, C.creme)}`), this.res); return () => this.add.image(0, 0, key).setDisplaySize(s + 3, s + 3); }
  /** Une plaque et son texte, toujours entière dans la scène. */
  private async plaque(x: number, y: number, t: string, o: { s?: number; signe?: Nom; c?: string; fond?: string; encre?: string } = {}) {
    let s = o.s ?? (this.grand ? 17 : 13); const ic = o.signe ? 1.35 : 0; while (s > 9 && large(t, s) + s * (1.1 + ic) > this.W - 14) s -= 0.5; const w = large(t, s) + s * (0.9 + ic), h = s * 1.75, fond = o.fond ?? C.creme, key = await this.texture(feuille(w + 4, h + 4, dalle(w, h, fond, 3) + (o.signe ? signe(o.signe, s * 0.35, h * 0.14, h * 0.72, o.c ?? C.encre, fond) : "")), this.res);
    const X = Math.max(w / 2 + 4, Math.min(this.W - w / 2 - 6, x)), Y = Math.max(h / 2 + 4, Math.min(this.H - h / 2 - 6, y)), b = this.add.image(0, 0, key).setDisplaySize(w + 4, h + 4).setOrigin(0.5), l = this.ecrire(t, s, o.encre ?? C.encre).setOrigin(0.5).setPosition((ic * s) / 2, -1); if (l.width > w - s * (0.4 + ic)) l.setScale((w - s * (0.4 + ic)) / l.width); return this.add.container(X, Y, [b, l]).setDepth(880);
  }
  private onde(x: number, y: number, r: number, c: string) { const g = this.add.graphics({ x, y }).setDepth(860); g.lineStyle(3, hex(c), 1).strokeEllipse(0, 0, r * 2, r * 1.1); g.setScale(0.4); this.tweens.add({ targets: g, scale: 1.5, alpha: 0, duration: 480, ease: "Quad.easeOut", onComplete: () => g.destroy() }); }
  /** Des éclats de papier, qui montent puis retombent. */
  private papiers(x: number, y: number, c: string, n = 10) { if (this.o.reduced) return; this.onde(x, y, this.grand ? 46 : 30, c); for (let i = 0; i < n; i++) { const a = alea(i * 3 + x), b = alea(i * 7 + y), s = 3 + 4 * a, d = this.add.rectangle(x, y, s, s * 0.7, hex(i % 3 ? c : C.creme)).setDepth(861).setAngle(a * 180), X = x + (b - 0.5) * (this.grand ? 120 : 76); this.tweens.add({ targets: d, x: X, angle: d.angle + 260 * (b - 0.5), duration: 620, ease: "Quad.easeOut" }); this.tweens.add({ targets: d, y: y - 18 - 30 * a, duration: 250, ease: "Quad.easeOut", yoyo: true, hold: 20, onComplete: () => d.destroy() }); } }
  private async dit(q: Extract<Trait, { g: "dit" }>, decale = 0) { const p = this.lieu(q.a), b = await this.plaque(p.x, p.y - (this.grand ? 22 : 15) - decale, q.txt, { ...(q.signe ? { signe: q.signe } : {}), ...(q.c ? { c: q.c } : {}) }); if (this.o.reduced) { await new Promise((r) => setTimeout(r, 500)); b.destroy(); return; } b.setAlpha(0).setScale(0.7); await this.bouge(b, { alpha: 1, scale: 1, y: b.y - 6 }, 190, "Back.easeOut"); await this.attendre(720); await this.bouge(b, { alpha: 0, y: b.y - 10 }, 200); b.destroy(); }
  private async vole(q: Extract<Trait, { g: "vole" }>, delai: number, nomme: boolean) {
    const a = this.lieu(q.de), b = this.lieu(q.a), s = this.grand ? 42 : 28, make = await this.jeton(q.signe, q.c, s); if (this.o.reduced) { const i = make().setPosition(b.x, b.y).setDepth(870); await new Promise((r) => setTimeout(r, 380)); i.destroy(); return; }
    await this.attendre(delai); const i = make().setPosition(a.x, a.y).setDepth(870), k = i.scaleX; i.setScale(k * 0.4); const d = Math.hypot(b.x - a.x, b.y - a.y), ms = 340 + Math.min(320, d * 0.8), t = { v: 0 }; this.o.sound("vole");
    await new Promise<void>((r) => { this.tweens.add({ targets: t, v: 1, duration: ms, ease: "Sine.easeInOut", onUpdate: () => { i.setPosition(a.x + (b.x - a.x) * t.v, a.y + (b.y - a.y) * t.v - Math.sin(Math.PI * t.v) * (26 + d * 0.16)); i.setScale(k * (0.4 + 0.6 * Math.min(1, t.v * 3))); i.setAngle(Math.sin(t.v * 9) * 9); }, onComplete: () => r() }); });
    this.papiers(b.x, b.y, q.c === C.creme ? C.or : q.c.slice(0, 7), 7); const qui = nomme ? this.nom(q.qui) : "", txt = [qui, q.txt ?? ""].filter(Boolean).join(" "); void this.bouge(i, { alpha: 0, scale: k * 1.3 }, 220).then(() => i.destroy()); if (txt) { const l = await this.plaque(b.x, b.y - s * 0.7, txt); await this.attendre(460); await this.bouge(l, { alpha: 0, y: l.y - 8 }, 170); l.destroy(); }
  }
  /** Les gestes de ceux qui ont réussi : le mien, puis les autres, serrés quand on est nombreux. */
  private async avant(list: Trait[]) {
    const vols = list.filter((x) => x.g === "vole"), many = vols.length > 8; let n = 0, at = 0; const jobs: Promise<unknown>[] = [], dits = new Map<string, number>();
    for (const t of list) { if (t.g === "vole") { const mine = t.qui === this.m.me && t.qui !== undefined; jobs.push(this.vole(t, at, mine || !many || n < 5)); at += mine ? 340 : many ? 70 : 190; n++; } else if (t.g === "dit") { const k = dits.get(t.a) ?? 0; dits.set(t.a, k + 1); jobs.push(this.dit(t, k * 24)); } else if (t.g === "eclat") { const p = this.lieu(t.a); this.papiers(p.x, p.y, t.c); } }
    await Promise.all(jobs);
  }
  private async lot(list: Trait[]) {
    const jobs: Promise<unknown>[] = [], dits = new Map<string, number>(), dit = new Set<string>();
    for (const t of list) switch (t.g) {
      case "son": if (!dit.has(t.n) && dit.size < 2) { dit.add(t.n); this.o.sound(t.n); } break;
      case "eclat": { const p = this.lieu(t.a); this.papiers(p.x, p.y, t.c); break; }
      case "dit": { const k = dits.get(t.a) ?? 0; dits.set(t.a, k + 1); jobs.push(this.dit(t, k * (this.grand ? 32 : 24))); break; }
      case "vole": jobs.push(this.vole(t, 0, false)); break;
      case "secoue": { const q = this.poses.get(t.id); if (q && !this.o.reduced) { const x = q.s.x + q.s.w / 2; jobs.push(this.bouge(q.o, { x: { from: x - 5, to: x + 5 }, yoyo: true, repeat: 3 }, 55, "Sine.easeInOut").then(() => { q.o.x = x; })); } break; }
      case "bandeau": break;
      case "vent": jobs.push(this.vent()); break;
      case "gronde": if (!this.o.reduced) this.cameras.main.shake(260, 0.006); break;
    }
    await Promise.all(jobs); for (const t of list) if (t.g === "bandeau") await this.bandeau(t.txt, t.signe, t.c); await this.attendre(90);
  }
  /** Une banderole traverse la scène et s'arrête au milieu. */
  private async bandeau(t: string, n: Nom, c: string) { const b = await this.plaque(this.W / 2, this.H * 0.4, t, { s: this.grand ? 30 : 20, signe: n, c, fond: C.creme }); b.setDepth(930); if (this.o.reduced) { await new Promise((r) => setTimeout(r, 700)); b.destroy(); return; } const x = b.x; b.x = -this.W * 0.5; b.setAngle(-3); await this.bouge(b, { x, angle: 0 }, 340, "Back.easeOut"); this.papiers(x, b.y + 12, c.slice(0, 7), 16); await this.attendre(820); await this.bouge(b, { x: this.W * 1.5, angle: 3 }, 260, "Quad.easeIn"); b.destroy(); }
  private async vent() { if (this.o.reduced) return; const key = await this.texture(feuille(170, 46, nuage(170, 44, 5, C.creme, "#d9e4ea")), this.res), xs = Array.from({ length: 7 }, (_, i) => this.add.image(-120 - 130 * alea(i), this.H * (0.1 + 0.7 * alea(i + 9)), key).setDisplaySize(130 + 60 * alea(i + 2), 34 + 14 * alea(i + 2)).setAlpha(0.72).setDepth(920)); await this.bouge(xs, { x: this.W + 160, delay: this.tweens.stagger(50, {}) }, 720, "Sine.easeInOut"); for (const x of xs) x.destroy(); }
  /** Le soir tombe sur la scène, une lanterne de papier s'éteint à ma place. Rien ne traverse, rien ne casse. */
  private async rate(mine: boolean, held: boolean) {
    const veil = this.add.rectangle(0, 0, this.W, this.H, hex(C.nuit), 0.62).setOrigin(0).setDepth(940), out: Phaser.GameObjects.GameObject[] = [veil], x = this.W / 2, y = this.H * 0.36, s = this.grand ? 104 : 72; this.o.sound("rate"); if (!this.o.reduced) { veil.setAlpha(0); this.tweens.add({ targets: veil, alpha: 1, duration: 180 }); }
    const lampe = async (c: string) => this.texture(feuille(s, s, signe("lanterne", 0, 0, s, c, mix(c, "#fff3da", 0.6))), this.res);
    if (mine) { const [vive, morte] = await Promise.all([lampe("#e9973a"), lampe("#7d719c")]), l = this.add.image(x, y, vive).setDisplaySize(s, s).setDepth(942); out.push(l); const p = await this.plaque(x, y + s * 0.82, this.m.mots.rate, { s: this.grand ? 24 : 16 }); out.push(p.setDepth(943)); await this.attendre(380); l.setTexture(morte).setDisplaySize(s, s); if (!this.o.reduced) { for (let i = 0; i < 4; i++) { const f = this.add.ellipse(x + (alea(i) - 0.5) * 8, y - s * 0.3, 7 + i * 3, 6 + i * 2, hex(C.lilas), 0.5).setDepth(942); out.push(f); this.tweens.add({ targets: f, y: f.y - 30 - 10 * i, alpha: 0, scale: 1.8, duration: 800, delay: i * 90 }); } } }
    if (held) { const p = await this.plaque(x, mine ? y + s * 1.42 : y + 10, this.m.mots.retenue, { s: this.grand ? 18 : 12.5, fond: "#d9cbe8" }); out.push(p.setDepth(943)); }
    await new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? 700 : held ? 1250 : 850, () => r())); for (const q of out) q.destroy();
  }
}
