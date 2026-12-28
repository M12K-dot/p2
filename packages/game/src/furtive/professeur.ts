import { FAR, LANES, MACHINES, type ProfesseurView } from "@p2/pedagogy/client";
import { BARRIER, HEART, HEART_OFF, TEA, laneSvg, machineSvg, professorSvg } from "./decor2";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;
/** Entrées sur la scène : porte et trappe en bas, fenêtre et conduit en haut. En parts de l'écran. */
const GATE: readonly (readonly [number, number])[] = [[0.115, 0.66], [0.14, 0.2], [0.885, 0.66], [0.86, 0.2]];

/** Protection du Professeur : la salle de classe, quatre entrées, M. Tilleul au milieu de la lumière. */
export class LessonScene extends SecondScene {
  private crew = new Map<number, Spot>(); private foes = new Map<number, Img>(); private hearts: Img[] = []; private prof!: Img;
  private get w() { return this.m.world as ProfesseurView; }
  protected override background() { return "#5d3f68"; }
  protected override poses() { return [{ pose: "dos" as const, team: false }]; }
  protected art(): Art { return { ...this.heads(), ...Object.fromEntries(LANES.map((l) => [`entree-${l}`, laneSvg(l)])), ...Object.fromEntries(MACHINES.map((_, i) => [`machine-${i}`, machineSvg(i)])), prof: professorSvg, coeur: HEART, "coeur-vide": HEART_OFF, barriere: BARRIER, the: TEA }; }
  private get u() { return Math.min(this.W / 440, this.H / 350, 1.8); }
  private gate(l: number): Spot { return { x: GATE[l]![0] * this.W, y: GATE[l]![1] * this.H }; }
  private get desk(): Spot { return { x: this.W / 2, y: this.H * 0.47 }; }
  /** Place d'une machine : `far` pas avant le professeur. */
  private spot(l: number, far: number): Spot { const a = this.gate(l), b = this.desk, t = 0.16 + (0.62 * (FAR - far)) / FAR; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + 8 * this.u }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, u = this.u, d = this.desk, pick = this.m.pick as { at?: number; bar?: number; tea?: boolean; aim?: boolean } | null;
    // un parquet en éventail, un rond de lumière, le tableau
    this.poly([0, H * 0.4, W, H * 0.4, W, H, 0, H], P.prune); for (let i = 0; i < 9; i++) this.poly([W / 2 + (i - 4.5) * W * 0.07, H * 0.4, W / 2 + (i - 4.1) * W * 0.07, H * 0.4, W / 2 + (i - 4.1) * W * 0.24, H, W / 2 + (i - 4.5) * W * 0.24, H], "#46304d"); this.rect(0, H * 0.395, W, 5 * u, P.encre);
    this.quad(d.x - 82 * u, H * 0.05, 164 * u, 92 * u, P.brique, 4); this.quad(d.x - 75 * u, H * 0.05 + 7 * u, 150 * u, 78 * u, P.fonce, 3);
    const done = (w.round - 1) / w.rounds; for (let i = 0; i < 5; i++) { const part = Math.max(0, Math.min(1, done * 5 - i)); this.rect(d.x - 62 * u, H * 0.05 + (18 + i * 13) * u, 124 * u, 2, P.jade); if (part > 0) this.rect(d.x - 62 * u, H * 0.05 + (17 + i * 13) * u, [120, 96, 112, 84, 104][i]! * part * u, 4 * u, P.blanc, 0.92); }
    this.poly([d.x - 70 * u, H * 0.72, d.x - 26 * u, H * 0.1, d.x + 26 * u, H * 0.1, d.x + 70 * u, H * 0.72], P.jaune, 0.2); this.add.ellipse(d.x, d.y + 40 * u, 148 * u, 42 * u, 0xffc61a, 0.85);
    LANES.forEach((name, l) => {
      const g = this.gate(l), a = this.spot(l, FAR), b = this.spot(l, 0), low = l === 0 || l === 2, on = pick?.at === l || pick?.bar === l; void a;
      this.poly([g.x, g.y - 13 * u, b.x, b.y - 5 * u, b.x, b.y + 8 * u, g.x, g.y + 17 * u], on ? P.rouge : "#6b4a74", on ? 0.75 : 0.9);
      this.img(`entree-${name}`, g.x, g.y - (low ? 10 : 2) * u, 0.62 * u).setDepth(40);
      this.tag(g.x, g.y + 27 * u, this.sub(w.lanes[l]!.subject), { size: Math.max(9, 11 * u), max: W * 0.21, bg: on ? P.rouge : P.blanc, fg: on ? P.blanc : P.encre }).setDepth(300);
      if (w.lanes[l]!.bar) { const c = this.spot(l, 1.3); this.img("barriere", c.x, c.y, 0.5 * u).setDepth(180); this.tag(c.x, c.y + 13 * u, String(w.lanes[l]!.bar), { size: Math.max(9, 10 * u), bg: P.kraft }).setDepth(181); }
      const next = w.coming.filter((c) => c.lane === l); next.forEach((c, k) => { const r = this.img(`machine-${c.kind}`, g.x + (k - (next.length - 1) / 2) * 24 * u, g.y - (low ? 46 : -46) * u, 0.24 * u).setDepth(50).setAlpha(0.55); this.sway(r, { angle: 6, ms: 500 }); });
      const line = w.foes.filter((f) => f.lane === l); if (line.length) this.hot((g.x + b.x) / 2, (g.y + b.y) / 2, Math.abs(b.x - g.x) + 60 * u, 96 * u, { at: l }); else this.hot(g.x, g.y, 90 * u, 90 * u, w.lanes[l]!.bar ? null : { bar: l });
    });
    if (w.coming.length && w.coming.every((c) => c.lane === null)) this.tag(W / 2, H * 0.72, `${this.say("coming")} ${w.coming.length}`, { size: Math.max(10, 11 * u), bg: P.encre, fg: P.jaune }).setDepth(300);
    this.foes = new Map();
    for (const f of [...w.foes].sort((a, b) => b.far - a.far)) { const same = w.foes.filter((x) => x.lane === f.lane && x.far === f.far), k = same.indexOf(f) - (same.length - 1) / 2, c = this.spot(f.lane, f.far), img = this.img(`machine-${f.kind}`, c.x + k * 26 * u, c.y - 10 * u, (f.kind === 2 ? 0.52 : 0.44) * u).setDepth(200 + (FAR - f.far) * 5); if (f.lane > 1) img.setFlipX(true); this.sway(img, { angle: 4, ms: 420 + f.kind * 200 }); this.bar(img.x - 15 * u, img.y + 16 * u, 30 * u, 5 * u, f.hp / f.max, P.rouge); this.foes.set(f.id, img); }
    this.prof = this.img("prof", d.x, d.y + 46 * u, 0.62 * u, 0.5, 1).setDepth(240); if (w.hearts < w.max / 2) this.sway(this.prof, { angle: 1.5, ms: 120 });
    this.hearts = Array.from({ length: w.max }, (_, i) => this.img(i < w.hearts ? "coeur" : "coeur-vide", d.x + (i - (w.max - 1) / 2) * 20 * u, d.y + 57 * u, 0.56 * u).setDepth(250));
    if (w.tea > 0 && w.hearts < w.max) { this.img("the", d.x + 62 * u, d.y + 30 * u, 0.62 * u).setDepth(245); this.hot(d.x + 62 * u, d.y + 30 * u, 48 * u, 50 * u, { tea: true }); }
    this.crew = this.row(this.m.seats, H + 14 * u, Math.min(H * 0.24, 92 * u));
    w.agents.forEach((a, i) => { if (a.aim) this.img("etoile", this.crew.get(i)!.x + 20 * u, H - 40 * u, 0.42 * u).setDepth(540); });
    for (const x of this.m.picks) { const c = x.choice as { at?: number; bar?: number }, l = c.at ?? c.bar; if (l === undefined) continue; const g = this.gate(l); this.head(x.seat, g.x + (GATE[l]![0] < 0.5 ? 1 : -1) * (32 + (x.seat % 3) * 11) * u, g.y - 22 * u, 20 * u).setDepth(320); }
    if (pick?.at !== undefined) { const f = w.foes.filter((x) => x.lane === pick.at).sort((a, b) => a.far - b.far)[0], c = f ? this.foes.get(f.id)! : this.gate(pick.at); this.aim(c.x, c.y, 52 * u); } else if (pick?.bar !== undefined) { const c = this.spot(pick.bar, 1.3); this.sway(this.img("barriere", c.x, c.y, 0.6 * u).setDepth(420), { angle: 3, ms: 500 }); } else if (pick?.tea) this.aim(d.x + 62 * u, d.y + 30 * u, 50 * u);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, d = this.desk, me = (s: number) => this.crew.get(s), to = next.world as ProfesseurView;
    await this.misses(ev, me);
    await this.each(ev.filter((e) => e.k === "barre"), async (e) => { const c = this.spot(e.t!, 1.3), b = this.img("barriere", c.x, c.y - 70 * u, 0.5 * u).setDepth(420); await this.move(b, { y: c.y }, 260, "Bounce.easeOut"); this.o.sound("tampon"); this.sign(e, c.x, c.y - 22 * u); });
    await this.each(ev.filter((e) => e.k === "the"), async (e) => { const c = me(e.s!)!, t = this.img("the", c.x, c.y, 0.6 * u).setDepth(620); await this.move(t, { x: d.x, y: d.y }, 380); this.o.sound("cloche"); t.destroy(); this.hearts[e.n! - 1]?.setTexture("coeur"); this.sign(e, d.x, d.y - 20 * u, "", P.jade); });
    for (const e of ev.filter((x) => x.k === "pret")) { const c = me(e.s!); if (c) this.img("etoile", c.x + 18 * u, c.y, 0.5 * u).setDepth(560); }
    const shots = ev.filter((e) => e.k === "tir"), gone = ev.filter((e) => e.k === "casse");
    await this.each(shots, async (e) => {
      const a = me(e.s!)!, f = this.foes.get(e.o!); if (!f?.active) return; await this.shoot(a, { x: f.x, y: f.y }, { ms: 320 }); this.sign(e, f.x, f.y - 16 * u); this.tweens.add({ targets: f, x: f.x + 5, duration: 45, yoyo: true, repeat: 1 });
      if (gone.some((x) => x.o === e.o) && shots.filter((x) => x.o === e.o).at(-1) === e) { this.o.sound("brise"); this.tweens.killTweensOf(f); void this.move(f, { y: this.H + 60, angle: 260, x: f.x + (f.x < d.x ? -50 : 50) }, 460, "Quad.easeIn"); }
    }, 170);
    for (const e of ev.filter((x) => x.k === "salve")) { const g = this.gate(e.t!); this.pop(g.x, Math.max(48 * u, g.y - 34 * u), `x${e.n}`, P.jaune, 20); }
    await this.wait(260);
    // les machines avancent, celles qui arrivent mordent
    const bump = new Set(ev.filter((e) => e.k === "bute").map((e) => e.o)), bite = new Map(ev.filter((e) => e.k === "mord").map((e) => [e.o, e]));
    const steps = this.w.foes.filter((f) => !gone.some((x) => x.o === f.id)); if (steps.length) this.o.sound("pas");
    await Promise.all(steps.map(async (f) => {
      const img = this.foes.get(f.id)!; if (bump.has(f.id)) { const c = this.spot(f.lane, 1.3); await this.move(img, { x: img.x + (c.x - img.x) * 0.4, y: img.y - 6 * u }, 160); this.o.sound("tampon"); await this.move(img, { x: img.x - (c.x - img.x) * 0.5, y: img.y + 6 * u }, 180); return; }
      const b = bite.get(f.id); if (b) { await this.move(img, { x: d.x + (img.x < d.x ? -20 : 20) * u, y: d.y + 6 * u }, 380, "Quad.easeIn"); this.flash(P.rouge); this.shake(9); this.o.sound("alerte"); this.pop(d.x, d.y - 26 * u, `-${b.n}`, P.rouge, 26); img.destroy(); return; }
      const now = to.foes.find((x) => x.id === f.id); if (now) { const c = this.spot(now.lane, now.far); await this.move(img, { x: c.x, y: c.y - 10 * u }, 380); }
    }));
    this.hearts.forEach((h, i) => h.setTexture(i < to.hearts ? "coeur" : "coeur-vide"));
    if (ev.some((e) => e.k === "efface")) { const r = this.rect(d.x - 75 * u, this.H * 0.05 + 7 * u, 2, 78 * u, P.fonce).setDepth(60); await this.move(r, { scaleX: 75 * u }, 620); }
    if (ev.some((e) => e.k === "copie")) { this.o.sound("cloche"); this.flash(P.jaune); this.tweens.add({ targets: this.prof, y: this.prof.y - 18 * u, duration: 180, yoyo: true, repeat: 2 }); await this.wait(700); }
    await this.wait(300);
  }
}
