import * as Phaser from "phaser";
import { emblemeSvg } from "./emblemes";
import { G, boite, cercle, frise, hex, rond, rosace, sceau, svg, trait, uri } from "./gravure";
import { medaillon, regard, type Humeur } from "./portraits";
import type { EcoleOptions, SceneEvent, SceneModel, SceneSeat } from "./types";

type Img = Phaser.GameObjects.Image;
export type Dessins = Record<string, string>;
export type Pt = { x: number; y: number };
export const POLICE = '"Archivo Variable", system-ui, sans-serif';
export const CAMPS = [G.vert, G.prune] as const;
const visage = (s: SceneSeat) => Object.values(s.look).join(".");
/** Un jeton du lycée, vu de face : le sceau au centre d'une couronne crénelée. */
const jetonSvg = (c: string, f: string) => svg(40, 40, rond(20, 20, 19, c) + Array.from({ length: 12 }, (_, i) => `<rect x="18.200" y="1" width="3.600" height="5" fill="${f}" transform="rotate(${i * 30} 20 20)"/>`).join("") + rond(20, 20, 13, f) + cercle(20, 20, 11.2, c, 0.9) + `<g transform="translate(20 20) scale(.32)">${sceau(c, f).replace(/^<circle[^>]*>/, "").replace(/<path[^>]*fill="none"[^>]*>/, "").replace(/translate\(50 49\)/, "translate(0 0)")}</g>`);
const trancheSvg = (c: string, f: string) => svg(44, 14, `<path d="M1 5V9C1 15 43 15 43 9V5Z" fill="${c}"/><path d="M6 8V13M14 9.500V14M22 10V14M30 9.500V14M38 8V13" stroke="${f}" stroke-width="2.400"/><ellipse cx="22" cy="5" rx="21" ry="4.600" fill="${c}" stroke="${f}" stroke-width="1.100"/><ellipse cx="22" cy="5" rx="13" ry="2.500" fill="none" stroke="${f}" stroke-width=".9"/>`);
export const TONS = { or: [G.or, G.encre], vert: [G.vert, G.craie], prune: [G.prune, G.craie], craie: [G.craie, G.encre], encre: [G.encre, G.papier] } as const;
export type Ton = keyof typeof TONS;

async function raster(source: string, res: number): Promise<HTMLCanvasElement> {
  const img = new Image(); img.src = uri(source); await img.decode();
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(img.width * res)); c.height = Math.max(1, Math.ceil(img.height * res));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Base des quinze scènes du lycée : fonds gravés, médaillons, emblèmes, piles de jetons, cartons,
 * bandeau de regards. Coordonnées en pixels CSS ; la caméra grossit selon la densité de l'écran.
 */
export abstract class SceneEcole extends Phaser.Scene {
  W = 0; H = 0; protected readonly res: number;
  private up = false; private seen = ""; private queue: Promise<void> = Promise.resolve();
  constructor(protected m: SceneModel, protected o: EcoleOptions, w: number, h: number, protected k: number) { super("ecole"); this.W = w; this.H = h; this.res = w > 640 ? Math.min(3.6, k * 2) : k * 1.2; }

  /** Le décor, sur toute la surface. */
  protected abstract fond(w: number, h: number): string;
  /** Change quand le décor change au cours d'une partie. */
  protected fondCle(): string { return ""; }
  /** Dessins propres à la scène, et emblèmes à préparer : « nom » ou « nom:ton ». */
  protected dessins(): Dessins { return {}; }
  protected emblemes(): string[] { return []; }
  protected abstract draw(): void;
  protected abstract tell(events: SceneEvent[], next: SceneModel): Promise<void>;
  /** Fond des médaillons : clair ou sombre. */
  protected nuit(): boolean { return true; }

  /** Un téléphone tenu droit : tout se serre. */
  protected get petit() { return this.W < 560; }
  protected mot(k: string) { return this.m.mots[k] ?? k; }
  protected matiere(code: string) { return this.m.subjects[code] ?? code; }
  protected siege(i: number): SceneSeat { return this.m.seats[i]!; }

  create() { this.cam(); void this.ready().then(() => { this.up = true; this.render(); }); }
  private cam() { this.cameras.main.setOrigin(0).setZoom(this.k).setScroll(0).setBackgroundColor(this.nuit() ? G.nuit : G.papier); }
  private cleFond() { return `fond-${this.W}x${this.H}-${this.fondCle()}`; }
  private async ready(): Promise<void> {
    const want: Dessins = { ...this.dessins() }, key = this.cleFond(); if (!this.textures.exists(key)) want[key] = this.fond(this.W, this.H);
    for (const s of this.m.seats) want[this.cleVisage(s)] = medaillon(s.look, { ...(this.equipes() ? { camp: CAMPS[s.team]!, bord: s.team ? G.prune : G.vert } : {}), ...(this.nuit() ? { fond: G.nuit2, ...(this.equipes() ? {} : { bord: s.me ? G.or : "#2c5a50" }) } : this.equipes() ? {} : { bord: s.me ? G.prune : G.encre }) });
    for (const e of this.emblemes()) { const [n, t] = e.split(":") as [string, Ton | undefined], [c, f] = TONS[t ?? "encre"]; want[`e-${e}`] = emblemeSvg(n!, c, f, t === "or" ? G.rose : t === "prune" ? G.or : t === "vert" ? G.or : t === "craie" ? G.rose : G.prune); }
    for (const t of Object.keys(TONS) as Ton[]) { want[`jeton-${t}`] = jetonSvg(...(TONS[t] as readonly [string, string])); want[`tranche-${t}`] = trancheSvg(...(TONS[t] as readonly [string, string])); }
    const missing = Object.entries(want).filter(([k]) => !this.textures.exists(k));
    await Promise.all(missing.map(async ([k, x]) => { const c = await raster(x, k.startsWith("fond-") ? this.k : this.res); if (this.sys?.isActive() && !this.textures.exists(k)) this.textures.addCanvas(k, c); }));
  }
  protected equipes(): boolean { return false; }
  private cleVisage(s: SceneSeat) { return `v-${this.nuit() ? "n" : "j"}-${s.me ? "m" : ""}-${this.equipes() ? s.team : ""}-${visage(s)}`; }
  private render() {
    if (!this.up || !this.sys?.isActive()) return;
    this.tweens.killAll(); this.children.removeAll(true); this.cam();
    const key = this.cleFond(); if (this.textures.exists(key)) this.add.image(0, 0, key).setOrigin(0).setScale(1 / this.k).setDepth(-100);
    this.draw();
  }
  set(m: SceneModel) { const key = JSON.stringify(m); if (key === this.seen) return; this.seen = key; this.queue = this.queue.then(async () => { this.m = m; if (!this.up) return; await this.ready(); this.render(); }).catch(() => {}); }
  play(events: SceneEvent[], next: SceneModel): Promise<void> {
    this.seen = JSON.stringify(next);
    this.queue = this.queue.then(async () => {
      this.m = { ...this.m, can: false, picks: [], pick: null };
      if (this.up) { this.render(); if (this.sys?.isActive() && this.m.me !== null && events.some((e) => e.k === "retenue")) { const c = this.cartouche(this.W / 2, this.H * 0.5, this.mot("retenue"), { size: this.petit ? 13 : 19, max: this.W * 0.86, bg: G.prune, fg: G.craie }).setDepth(900); this.o.sound("rate"); await this.wait(950); c.destroy(); } if (this.sys?.isActive()) await this.tell(events, next); }
      this.m = next; if (this.up) { await this.ready(); this.render(); }
    }).catch(() => { this.m = next; });
    return this.queue;
  }
  resize(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.scale.resize(w * this.k, h * this.k); this.queue = this.queue.then(async () => { if (!this.up) return; await this.ready(); this.render(); }).catch(() => {}); }

  // ───── dessin ─────
  protected img(key: string, x: number, y: number, u = 1, ox = 0.5, oy = 0.5): Img { return this.add.image(x, y, key).setOrigin(ox, oy).setScale(u / this.res); }
  protected emb(name: string, x: number, y: number, size: number): Img { return this.img(`e-${name}`, x, y, size / 48); }
  /** Médaillon d'un élève, `h` de haut, posé par son centre. */
  protected portrait(s: SceneSeat, x: number, y: number, h: number): Img { return this.img(this.cleVisage(s), x, y, h / 136); }
  protected rect(x: number, y: number, w: number, h: number, c: string, a = 1) { return this.add.rectangle(x, y, w, h, hex(c), a).setOrigin(0); }
  protected ligne(pts: number[], c: string, w = 1.5, a = 1) { const g = this.add.graphics(); g.lineStyle(w, hex(c), a); g.beginPath(); g.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!); g.strokePath(); return g; }
  protected forme(pts: number[], c: string, a = 1) { const g = this.add.graphics(); g.fillStyle(hex(c), a); g.beginPath(); g.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!); g.closePath(); g.fillPath(); return g; }
  protected texte(x: number, y: number, t: string, size: number, c: string = this.nuit() ? G.craie : G.encre, o: { w?: number; ox?: number; oy?: number; poids?: number; lignes?: number } = {}) {
    const x1 = this.add.text(x, y, t, { fontFamily: POLICE, fontSize: `${size}px`, fontStyle: String(o.poids ?? 700), color: c, resolution: this.k, align: (o.ox ?? 0.5) === 0 ? "left" : "center", ...(o.lignes && o.w ? { wordWrap: { width: o.w }, maxLines: o.lignes } : {}) }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
    if (o.w && !o.lignes) { for (let f = size; x1.width > o.w && f > size * 0.76; ) x1.setFontSize(`${(f -= 0.5)}px`); let s = t; while (s.length > 2 && x1.width > o.w) { s = s.slice(0, -1); x1.setText(`${s.trimEnd()}.`); } }
    return x1;
  }
  /** Cartouche : un petit papier gravé, coins rentrés. */
  protected cartouche(x: number, y: number, t: string, o: { size?: number; bg?: string; fg?: string; max?: number; ox?: number; bord?: string } = {}) {
    const size = o.size ?? 12, bg = o.bg ?? (this.nuit() ? G.papier : G.encre), label = this.texte(0, 0, t, size, o.fg ?? (this.nuit() ? G.encre : G.papier), { ...(o.max ? { w: o.max } : {}) }), w = label.width + size * 1.3, h = size * 1.7, l = -(o.ox ?? 0.5) * w, c = Math.min(5, h * 0.24), g = this.add.graphics();
    label.setX(l + w / 2); const pts = [l + c, -h / 2, l + w - c, -h / 2, l + w, -h / 2 + c, l + w, h / 2 - c, l + w - c, h / 2, l + c, h / 2, l, h / 2 - c, l, -h / 2 + c];
    g.fillStyle(hex(bg)); g.beginPath(); g.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!); g.closePath(); g.fillPath(); if (o.bord) { g.lineStyle(1.4, hex(o.bord)); g.strokePath(); }
    return this.add.container(x, y, [g, label]).setSize(w, h);
  }
  protected jauge(x: number, y: number, w: number, h: number, part: number, c: string, bg: string = this.nuit() ? "#1c4a42" : G.ombre) { this.rect(x, y, w, h, bg); if (part > 0) this.rect(x, y, Math.max(2, w * Math.min(1, part)), h, c); }
  /** Une pile de jetons : `n` points, au plus `max` tranches. Rend son sommet. */
  protected pile(x: number, y: number, n: number, o: { ton?: Ton; w?: number; par?: number; max?: number; penche?: number } = {}): Pt & { all: Img[] } {
    const w = o.w ?? 34, u = w / 44, count = Math.min(o.max ?? 12, Math.max(n > 0 ? 1 : 0, Math.round(n / (o.par ?? 10)))), all: Img[] = []; let top = y;
    for (let i = 0; i < count; i++) { top = y - i * 6.2 * u; all.push(this.img(`tranche-${o.ton ?? "or"}`, x + (o.penche ?? 0) * i * i * 0.12 + ((i * 7) % 3 - 1) * u, top, u, 0.5, 1)); }
    return { x: x + (o.penche ?? 0) * count * count * 0.12, y: top - 10 * u, all };
  }
  /** Zone à toucher : rend `choice` à la page. */
  protected touche(x: number, y: number, w: number, h: number, choice: unknown) { if (!this.m.can) return; const z = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).setDepth(900); z.on("pointerdown", () => { this.o.sound("carte"); this.o.onPick(choice); }); }
  /** Anneau de choix : deux filets qui tournent en sens contraire. */
  protected vise(x: number, y: number, r: number, c: string = G.or) {
    const a = this.add.graphics({ x, y }), b = this.add.graphics({ x, y }); for (const [g, rr, q] of [[a, r, 8], [b, r + 5, 5]] as const) { g.lineStyle(g === a ? 2.6 : 1.4, hex(c)); for (let i = 0; i < q; i++) { g.beginPath(); g.arc(0, 0, rr, (i / q) * Math.PI * 2, ((i + 0.62) / q) * Math.PI * 2); g.strokePath(); } g.setDepth(300); }
    if (!this.o.reduced) { this.tweens.add({ targets: a, angle: 360, duration: 14_000, repeat: -1 }); this.tweens.add({ targets: b, angle: -360, duration: 20_000, repeat: -1 }); }
  }
  protected anneau(x: number, y: number, rx: number, ry: number, c: string, w = 2.5) { const g = this.add.graphics(); g.lineStyle(w, hex(c)); g.strokeEllipse(x, y, rx * 2, ry * 2); return g; }
  protected contour(x: number, y: number, w: number, h: number, c: string, l = 2.6) { const g = this.add.graphics(); g.lineStyle(l, hex(c)); g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 6); g.lineStyle(1, hex(c)); g.strokeRoundedRect(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 8); return g; }
  protected flotte(targets: object | object[], y = 3, ms = 1900) { if (!this.o.reduced) this.tweens.add({ targets, y: `-=${y}`, duration: ms, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }

  /** Une rangée de médaillons avec leur nom et une valeur. Rend le centre de chacun. */
  protected rangee(list: SceneSeat[], x0: number, x1: number, y: number, h: number, o: { valeur?: (s: SceneSeat) => string | null; nom?: boolean; max?: number } = {}): Map<number, Pt> {
    const max = o.max ?? Math.max(3, Math.floor((x1 - x0) / 46)), me = list.find((s) => s.me), shown = list.length > max ? [...(me ? [me] : []), ...list.filter((s) => !s.me)].slice(0, max).sort((a, b) => a.i - b.i) : list, out = new Map<number, Pt>(), gap = Math.min((x1 - x0) / shown.length, h * 1.35), hh = Math.min(h, gap * 1.16);
    // le nom passe sous la valeur, et la rangée remonte si son bas sortait du cadre
    const court = hh < 56, sous = this.petit || court ? (o.valeur ? 13 : 8) : o.valeur ? 19 : 11, bas = y + hh / 2 + (o.nom === false ? (this.petit ? 5 : 8) : sous + (this.petit ? 7 : 10)); y -= Math.max(0, bas - (this.H - (this.petit ? 9 : 13)));
    shown.forEach((s, i) => {
      const x = (x0 + x1) / 2 + (i - (shown.length - 1) / 2) * gap; this.portrait(s, x, y, hh); out.set(s.i, { x, y });
      const v = o.valeur?.(s); if (o.nom !== false) this.texte(x, y + hh / 2 + sous, s.me ? this.mot("toi") : s.short, this.petit || court ? 11 : 15, s.me ? (this.nuit() ? G.or : G.prune) : undefined, { w: gap - 4, poids: s.me ? 800 : 600 });
      if (v) this.cartouche(x, y + hh / 2 - (court ? 2 : 5), v, { size: this.petit || court ? 11 : 15, bg: s.me ? G.or : this.nuit() ? G.papier : G.encre, fg: s.me ? G.encre : this.nuit() ? G.encre : G.papier, max: gap });
    });
    for (const s of list) if (!out.has(s.i)) out.set(s.i, { x: s.i % 2 ? x1 : x0, y });
    if (shown.length < list.length) this.texte(x1, y - hh / 2, `+${list.length - shown.length}`, 12, undefined, { ox: 1 });
    return out;
  }

  // ───── récit ─────
  protected wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(this.o.reduced ? Math.min(80, ms) : ms, () => r())); }
  protected bouge(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Cubic.easeInOut") { return new Promise<void>((r) => { const t = this.tweens.add({ targets, ...props, duration: this.o.reduced ? 1 : ms, ease, onComplete: () => r() }); if (!t) r(); }); }
  /** Des jetons glissent d'un point à un autre. */
  protected async coule(a: Pt, b: Pt, n: number, ton: Ton = "or", size = 18) {
    if (n <= 0) return; const count = Math.min(6, Math.max(1, Math.round(n / 8))); this.o.sound("jeton");
    await Promise.all(Array.from({ length: count }, async (_, i) => { const j = this.img(`jeton-${ton}`, a.x, a.y, size / 40).setDepth(700).setAlpha(0); await this.wait(i * 60); j.setAlpha(1); const bend = (i % 2 ? 1 : -1) * 14; if (!this.o.reduced) this.tweens.add({ targets: j, angle: 260, duration: 420 }); await this.bouge(j, { x: b.x + ((i * 5) % 11) - 5, y: { value: b.y, ease: i % 2 ? "Quad.easeIn" : "Quad.easeOut" }, scaleX: j.scaleX * (1 + bend / 200) }, 420); j.destroy(); }));
  }
  protected pop(x: number, y: number, t: string, ton: "gain" | "perte" | "neutre" = "neutre") {
    const l = this.cartouche(Phaser.Math.Clamp(x, 26, this.W - 26), y, t, { size: this.petit ? 14 : 17, bg: ton === "gain" ? G.or : ton === "perte" ? G.prune : G.papier, fg: ton === "perte" ? G.craie : G.encre, bord: ton === "neutre" ? G.encre : undefined! }).setDepth(850);
    if (this.o.reduced) return; l.setScale(0.5); this.tweens.add({ targets: l, scale: 1, y: y - 20, duration: 240, ease: "Back.easeOut" }); this.tweens.add({ targets: l, alpha: 0, delay: 1050, duration: 260 });
  }
  /** Un verdict tamponné, un peu de travers. */
  protected tampon(x: number, y: number, t: string, c: string = G.prune, size = this.petit ? 17 : 24) {
    this.o.sound("sceau"); const l = this.texte(0, 0, t.toUpperCase(), size, c, { poids: 900 }), w = l.width + size, h = size * 1.7, g = this.add.graphics(); g.fillStyle(hex(G.papier), 0.94); g.fillRect(-w / 2, -h / 2, w, h); g.lineStyle(2.4, hex(c)); g.strokeRect(-w / 2, -h / 2, w, h); g.lineStyle(0.9, hex(c)); g.strokeRect(-w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7);
    const all = this.add.container(x, y, [g, l]).setDepth(820).setAngle(-6); if (!this.o.reduced) { all.setScale(1.7).setAlpha(0); this.tweens.add({ targets: all, scale: 1, alpha: 1, duration: 150, ease: "Quad.easeIn" }); } return all;
  }
  /** Le bandeau de regards : la scène se fige, on ne voit plus que les yeux de ceux qui se découvrent. */
  protected async regards(who: { s: number; h: Humeur }[], ms = 900) {
    const list = who.filter((w) => this.m.seats[w.s]).slice(0, this.petit ? 2 : 3); if (!list.length || this.o.reduced) return;
    this.o.sound("souffle"); const bh = Math.min(this.H * 0.24, this.petit ? 58 : 110), y0 = this.H / 2 - (bh * list.length + 6 * (list.length - 1)) / 2, veil = this.rect(0, 0, this.W, this.H, G.nuit, 0).setDepth(760), made: Phaser.GameObjects.GameObject[] = [veil]; this.tweens.add({ targets: veil, fillAlpha: 0.72, duration: 180 });
    for (const [i, w] of list.entries()) {
      const key = `r-${w.h}-${visage(this.siege(w.s))}`; if (!this.textures.exists(key)) { const c = await raster(regard(this.siege(w.s).look, w.h), Math.min(3, (this.W * this.k) / 260)); if (!this.sys?.isActive()) return; if (!this.textures.exists(key)) this.textures.addCanvas(key, c); }
      const y = y0 + i * (bh + 6), im = this.add.image(i % 2 ? this.W : -this.W, y, key).setOrigin(0).setDepth(770), scale = Math.max(this.W / im.width, bh / im.height); im.setScale(scale); const crop = Math.max(0, im.height - bh / scale); im.setCrop(0, crop * 0.42, im.width, bh / scale); im.y = y - crop * 0.42 * scale;
      made.push(im); this.tweens.add({ targets: im, x: 0, duration: 260, ease: "Cubic.easeOut" });
    }
    await this.wait(ms); await this.bouge(made, { alpha: 0 }, 180); made.forEach((x) => x.destroy());
  }
  protected eclat(c: string = G.craie) { if (this.o.reduced) return; const r = this.rect(0, 0, this.W, this.H, c, 0.5).setDepth(890); this.tweens.add({ targets: r, alpha: 0, duration: 300, onComplete: () => r.destroy() }); }
  protected tremble(n = 5) { if (!this.o.reduced) this.cameras.main.shake(200, (n * this.k) / this.scale.width); }
}

/** Carton d'une affirmation ou d'une matière : papier de sûreté, bande guillochée. */
export const cartonSvg = (w: number, h: number, c: string, o: { dos?: boolean; bg?: string } = {}) => svg(w, h, boite(0.8, 0.8, w - 1.6, h - 1.6, o.dos ? c : o.bg ?? G.papier, { r: 5, s: o.dos ? G.or : c, sw: 1.6 }) + (o.dos ? rosace(w / 2, h / 2, Math.min(w, h) * 0.4, G.or, { p: 14, k: 6, a: 0.25, w: 0.8 }) + rosace(w / 2, h / 2, Math.min(w, h) * 0.2, G.or, { p: 8, k: 4, a: 0.35, w: 0.7 }) + trait(`M5 5H${w - 5}V${h - 5}H5Z`, G.or, 0.8) : frise(4, 3, w - 8, Math.min(9, h * 0.09), c, { w: 0.6 }) + frise(4, h - 3 - Math.min(9, h * 0.09), w - 8, Math.min(9, h * 0.09), c, { w: 0.6 })));
