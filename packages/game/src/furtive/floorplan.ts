import type { InfiltrationView } from "@p2/pedagogy/client";
import { guardSvg, ticSvg } from "./agents";
import { CLUE, FOLDER, LOCK, NOISE } from "./decor";
import { PAPER as P } from "./paper";
import { FurtiveScene, type Art } from "./stage";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;

/** Infiltration : le plan de l'annexe la nuit, vu de dessus. Les lampes des gardiens montrent leur prochain pas. */
export class FloorScene extends FurtiveScene {
  private who = new Map<number, Img>(); private guards: Img[] = [];
  private get w() { return this.m.world as InfiltrationView; }
  protected override poses() { return [{ pose: "face" as const, team: false }]; }
  protected override background() { return P.nuit; }
  protected art(): Art { return { gardien: guardSvg, dossier: FOLDER, indice: CLUE, verrou: LOCK, bruit: NOISE, tic: ticSvg }; }
  private s = 60; private x0 = 0; private y0 = 0;
  private c(i: number) { return { x: this.x0 + ((i % this.w.w) + 0.5) * this.s, y: this.y0 + (Math.floor(i / this.w.w) + 0.5) * this.s }; }
  protected draw() {
    const w = this.w, s = (this.s = Math.min((this.W - 16) / w.w, (this.H - 16) / w.h, this.W > 640 ? 200 : 118)), hot = w.alert / w.alertMax; this.x0 = (this.W - s * w.w) / 2; this.y0 = (this.H - s * w.h) / 2;
    const x1 = this.x0 + s * w.w, y1 = this.y0 + s * w.h, pick = this.m.pick as { to?: number; hide?: boolean; decoy?: number } | null, wallW = Math.max(4, s * 0.07);
    if (hot > 0) this.rect(0, 0, this.W, this.H, P.rouge, 0.08 + hot * 0.4);
    this.rect(this.x0 - wallW, this.y0 - wallW, x1 - this.x0 + 2 * wallW, y1 - this.y0 + 2 * wallW, P.jaune);
    const lit = new Set(w.guards.map((g) => g.next)), tint = ["#3b2542", "#46304d", "#35203b", "#4b3352"];
    for (let i = 0; i < w.w * w.h; i++) { const p = this.c(i), seen = w.visited.includes(i), way = w.exits.includes(i); this.rect(p.x - s / 2, p.y - s / 2, s, s, seen ? "#6b4a74" : tint[(i * 5 + Math.floor(i / w.w)) % 4]!); if (way) this.rect(p.x - s / 2 + 3, p.y - s / 2 + 3, s - 6, s - 6, P.jade, 0.85); if (i === w.start) { this.rect(p.x - s * 0.34, p.y - s * 0.34, s * 0.68, s * 0.68, P.jade); this.text(p.x, p.y - s * 0.41, this.m.words.exit, Math.max(9, s * 0.15), P.blanc, { w: s * 0.66 }); } }
    // faisceaux : la salle où le gardien sera au prochain pas
    for (const g of w.guards) { if (g.out > 0) continue; const a = this.c(g.at), b = this.c(g.next), dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y), h = s * 0.46; this.rect(b.x - s / 2, b.y - s / 2, s, s, P.jaune, 0.38); if (dx || dy) this.poly([a.x, a.y, b.x + dx * h - dy * h, b.y + dy * h + dx * h, b.x + dx * h + dy * h, b.y + dy * h - dx * h], P.jaune, 0.55); }
    // murs, puis portes percées dedans
    const doors = new Map(w.doors.map((d) => [`${Math.min(d.a, d.b)}-${Math.max(d.a, d.b)}`, d]));
    for (let i = 0; i < w.w * w.h; i++) { const p = this.c(i), right = (i + 1) % w.w ? i + 1 : -1, down = i + w.w < w.w * w.h ? i + w.w : -1; for (const [j, v] of [[right, true], [down, false]] as const) { if (j < 0) continue; const d = doors.get(`${i}-${j}`), X = v ? p.x + s / 2 : p.x, Y = v ? p.y : p.y + s / 2; if (v) this.rect(X - wallW / 2, Y - s / 2 - wallW / 2, wallW, s + wallW, P.jaune); else this.rect(X - s / 2 - wallW / 2, Y - wallW / 2, s + wallW, wallW, P.jaune); if (d) { const gap = s * 0.46; if (v) this.rect(X - wallW / 2 - 0.5, Y - gap / 2, wallW + 1, gap, d.locked ? P.rouge : "#6b4a74"); else this.rect(X - gap / 2, Y - wallW / 2 - 0.5, gap, wallW + 1, d.locked ? P.rouge : "#6b4a74"); if (d.locked) this.img("verrou", X, Y, s / 92).setDepth(320); } } }
    for (const c of w.clues) if (c.by === null) { const p = this.c(c.at); this.sway(this.img("indice", p.x + s * 0.2, p.y - s * 0.2, s / 130).setDepth(250), { angle: 6, ms: 1200 }); }
    if (w.file !== null) { const p = this.c(w.file); this.sway(this.img("dossier", p.x, p.y, s / 88).setDepth(260), { angle: 4, ms: 900 }); }
    for (const i of w.exits) { const p = this.c(i); this.tag(p.x, p.y + s * 0.34, this.m.subjects[w.rooms[i]!.subject] ?? "", { size: Math.max(8.5, Math.min(16, s * 0.15)), max: s * 0.86, bg: pick?.to === i ? P.rouge : P.blanc, fg: pick?.to === i ? P.blanc : P.encre }).setDepth(330); this.hot(p.x, p.y, s, s, { to: i }); if (pick?.to === i) this.aim(p.x, p.y, s * 0.72); }
    this.guards = w.guards.map((g, i) => { const p = this.c(g.at), img = this.img("gardien", p.x, p.y, (s * 0.66) / 90).setDepth(400); if (g.out > 0) { img.setAngle(12); this.img("tic", p.x + s * 0.26, p.y + s * 0.2, (s * 0.3) / 70).setDepth(405); } else this.sway(img, { angle: 3, ms: 700 }); if (pick?.decoy === i) this.aim(p.x, p.y, s * 0.72); if (w.decoys > 0 && g.out === 0 && !w.exits.includes(g.at)) this.hot(p.x, p.y, s * 0.8, s * 0.8, { decoy: i }); return img; });
    this.who = new Map(); const pack = new Map<number, number>();
    w.agents.forEach((a, i) => { if (a.gone) return; const p = this.c(a.at), k = pack.get(a.at) ?? 0; pack.set(a.at, k + 1); const me = i === this.m.me, img = this.agent(this.m.seats[i]!, p.x - s * 0.12 + k * s * 0.24, p.y + s * 0.3, s * (me ? 0.62 : 0.5), "face").setDepth(me ? 440 : 420 + k); if (a.hidden) img.setAlpha(0.45); if (w.carrier === i) this.img("dossier", img.x + s * 0.24, img.y - s * 0.08, s / 170).setDepth(445); this.who.set(i, img); });
    if (pick?.hide && this.m.me !== null) { const g = this.who.get(this.m.me); if (g) this.aim(g.x, g.y - s * 0.25, s * 0.72); }
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const w1 = next.world as InfiltrationView, s = this.s;
    for (const e of ev) {
      const me = e.s === undefined ? undefined : this.who.get(e.s);
      if (e.k === "leurre") { const a = me!, b = this.c(e.t!), t = this.img("tic", a.x, a.y - s * 0.2, (s * 0.34) / 70).setDepth(500); this.o.sound("ressort"); await this.move(t, { x: b.x + s * 0.2, y: b.y, angle: 720 }, 620); this.pop(b.x, b.y - s * 0.3, "?", P.jaune, 18); }
      if (e.k === "crochete") { this.o.sound("indice"); const c = this.c(e.t!); this.pop((me!.x + c.x) / 2, (me!.y + c.y) / 2, "clic", P.jaune, 13); await this.wait(180); }
      if (e.k === "avance") { const c = this.c(e.t!); this.o.sound("pas"); this.time.delayedCall(150, () => this.o.sound("pas")); await this.move(me!, { x: c.x, y: c.y + s * 0.3 }, 380); }
      if (e.k === "bruit") { const c = this.c(e.t!), b = this.img("bruit", c.x, c.y - s * 0.1, s / 74).setDepth(520), z = b.scale; this.o.sound("alerte"); b.setScale(0.1); this.shake(4); await this.move(b, { scale: z }, 200, "Back.easeOut"); await this.wait(220); this.tweens.add({ targets: b, alpha: 0, duration: 250 }); }
      if (e.k === "cache") { this.o.sound("papier"); await this.move(me!, { alpha: 0.4 }, 240); }
      if (e.k === "cache-rate") { this.o.sound("rate"); this.pop(me!.x, me!.y - s * 0.5, "x", P.rouge, 15); }
      if (e.k === "indice" || e.k === "dossier") { const c = this.c(e.t!), i = this.img(e.k, c.x, c.y, s / (e.k === "dossier" ? 60 : 80)).setDepth(530); this.o.sound(e.k === "dossier" ? "cloche" : "indice"); if (e.k === "dossier") this.flash(P.jaune); await this.move(i, { y: c.y - s * 0.6, angle: 360 }, 460, "Back.easeOut"); i.destroy(); }
    }
    await Promise.all(this.guards.map((g, i) => { const n = w1.guards[i]!, p = this.c(n.at); this.tweens.killTweensOf(g); return n.at === this.w.guards[i]!.at ? null : this.move(g, { x: p.x, y: p.y, angle: 0 }, 420); }));
    for (const e of ev) { if (e.k === "repere") { const c = this.c(e.t!); this.o.sound("alerte"); this.flash(P.rouge); this.shake(12); this.pop(c.x, c.y - s * 0.4, "!", P.rouge, 30); await this.wait(420); } }
    if (ev.some((e) => e.k === "lumieres")) { this.flash(P.blanc); this.rect(0, 0, this.W, this.H, P.blanc, 0.5).setDepth(880); await this.wait(500); }
    await this.wait(260);
  }
}
