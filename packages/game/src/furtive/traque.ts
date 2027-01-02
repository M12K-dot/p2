import { PLACES, PLACE_AT, STREETS, type TraqueView } from "@p2/pedagogy/client";
import { EAR, NET, TRACK, WHEEL, placeSvg } from "./decor2";
import { dummySvg } from "./dummies";
import { PAPER as P } from "./paper";
import { SecondScene, type Spot } from "./stage2";
import type { Art } from "./stage";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;
const STREET = "#d9b987";

/** La Traque : le quartier vu d'en haut, ses rues de kraft, et la zone où l'automate peut être. */
export class HuntScene extends SecondScene {
  private crew = new Map<number, Spot>();
  private get w() { return this.m.world as TraqueView; }
  protected override background() { return P.fonce; }
  protected art(): Art { return { ...this.heads(), ...Object.fromEntries(PLACES.map((p) => [`lieu-${p}`, placeSvg(p)])), piste: TRACK, filet: NET, roue: WHEEL, oreille: EAR, automate: dummySvg(this.w.kind) }; }
  private get u() { return Math.min(this.W / 480, this.H / 370, 1.75); }
  private at(i: number): Spot { const [x, y] = PLACE_AT[i]!, mx = 44 * this.u, top = 34 * this.u, low = 42 * this.u; return { x: mx + (x / 100) * (this.W - 2 * mx), y: top + (y / 100) * (this.H - top - low) }; }
  protected draw() {
    const w = this.w, u = this.u, W = this.W, H = this.H, pick = this.m.pick as { go?: number; net?: number; listen?: boolean } | null, goal = pick?.net ?? pick?.go;
    // le fleuve, les pâtés de maisons, puis les rues
    const a = this.at(2), b = this.at(7), c = this.at(8); this.poly([0, a.y - 10, 26 * u, a.y + 20 * u, a.x - 22 * u, this.at(3).y, b.x - 40 * u, H * 0.9, c.x - 30 * u, H - 14 * u, W * 0.72, H, 0, H], "#2d6f83"); this.poly([0, a.y + 30 * u, 14 * u, this.at(3).y, 60 * u, H, 0, H], "#23586a");
    for (let i = 0; i < 26; i++) { const x = ((i * 137) % 100) / 100 * W, y = ((i * 61 + 13) % 100) / 100 * H; if (y > H * 0.72 && x < W * 0.55) continue; this.quad(x, y, (18 + (i % 4) * 7) * u, (14 + (i % 3) * 7) * u, i % 5 ? "#0c4a3f" : P.jade, 3); }
    const g = this.add.graphics(); for (const [p, q] of STREETS) { const m = this.at(p), n = this.at(q); g.lineStyle(13 * u, 0x1d1420, 0.32); g.lineBetween(m.x + 2, m.y + 4, n.x + 2, n.y + 4); } for (const [p, q] of STREETS) { const m = this.at(p), n = this.at(q); g.lineStyle(11 * u, parseInt(STREET.slice(1), 16)); g.lineBetween(m.x, m.y, n.x, n.y); }
    for (const [p, q] of STREETS) { const m = this.at(p), n = this.at(q), d = Math.hypot(n.x - m.x, n.y - m.y), k = Math.max(1, Math.floor(d / (13 * u))); g.lineStyle(1.6 * u, 0xfff8e8); for (let i = 0; i < k; i++) g.lineBetween(m.x + ((n.x - m.x) * (i + 0.2)) / k, m.y + ((n.y - m.y) * (i + 0.2)) / k, m.x + ((n.x - m.x) * (i + 0.65)) / k, m.y + ((n.y - m.y) * (i + 0.65)) / k); }
    // la zone : tout ce qu'on sait, dessiné
    if (!w.path && w.zone.length < 13) for (const i of w.zone) { const p = this.at(i), z = this.add.circle(p.x, p.y, 35 * u, 0xe4361f, 0.62).setDepth(20); if (!this.o.reduced) this.tweens.add({ targets: z, scale: 1.12, alpha: 0.4, duration: 900, yoyo: true, repeat: -1 }); }
    PLACES.forEach((name, i) => {
      const p = this.at(i), near = w.near.includes(i), on = goal === i;
      if (near && this.m.can) this.add.circle(p.x, p.y, 30 * u, 0xffc61a, on ? 1 : 0.95).setDepth(30);
      const img = this.img(`lieu-${name}`, p.x, p.y, 0.72 * u).setDepth(60); if (this.m.can && !near) img.setAlpha(0.72);
      if (near && this.m.can) { this.tag(p.x, p.y + 27 * u, this.sub(w.places[i]!.subject), { size: Math.max(9, 10 * u), max: 74 * u, bg: on ? P.rouge : P.blanc, fg: on ? P.blanc : P.encre }).setDepth(on ? 810 : 330); this.hot(p.x, p.y + 4 * u, 74 * u, 62 * u, { go: i }); }
    });
    for (const t of w.traces) { const p = this.at(t.at), q = this.at(t.to), an = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI, k = 0.42; this.img("piste", p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, 0.62 * u).setAngle(an).setDepth(200).setAlpha(t.age > 2 ? 0.75 : 1); this.tag(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k - 13 * u, String(t.age), { size: Math.max(9, 10 * u), bg: P.encre, fg: P.jaune }).setDepth(210); }
    for (const h of w.heard) if (h.round === w.round - 1) { const p = this.at(h.from); this.img("oreille", p.x - 27 * u, p.y - 16 * u, 0.42 * u).setDepth(220); this.tag(p.x - 27 * u, p.y + 3 * u, String(h.d), { size: Math.max(9, 11 * u), bg: P.blanc }).setDepth(221); }
    const by = new Map<number, number[]>(); w.agents.forEach((x, i) => by.set(x.at, [...(by.get(x.at) ?? []), i])); this.crew = new Map();
    for (const [i, list] of by) { const p = this.at(i); for (const [k, v] of this.pack(list, p.x + 3 * u, p.y - 22 * u, 27 * u, 4, { depth: 300 })) this.crew.set(k, v); }
    for (const x of this.m.picks) { const ch = x.choice as { go?: number; net?: number }, i = ch.net ?? ch.go; if (i === undefined) continue; const p = this.at(i); this.head(x.seat, p.x + 26 * u - (x.seat % 3) * 9 * u, p.y + 12 * u, 18 * u).setDepth(340); }
    if (typeof goal === "number") { const p = this.at(goal); if (pick?.net !== undefined) this.sway(this.img("filet", p.x, p.y - 4 * u, 0.62 * u).setDepth(420), { angle: 4, ms: 700 }); else this.aim(p.x, p.y, 72 * u); }
    const me = this.m.me === null ? undefined : this.crew.get(this.m.me); if (me) this.tag(me.x, me.y - 21 * u, this.m.words.you, { size: Math.max(9, 10 * u), bg: P.jaune }).setDepth(345);
    if (pick?.listen && this.m.me !== null) { const p = this.crew.get(this.m.me)!; this.sway(this.img("oreille", p.x + 20 * u, p.y - 6 * u, 0.62 * u).setDepth(420), { angle: 8, ms: 500 }); }
    // roues prises, et le vrai chemin quand tout est fini
    for (let k = 0; k < w.need; k++) this.img("roue", W - (18 + k * 27) * u, 18 * u, 0.46 * u).setDepth(500).setAlpha(k < w.wheels ? 1 : 0.35);
    if (w.path) { const g2 = this.add.graphics().setDepth(250); g2.lineStyle(4 * u, 0xe4361f); for (let i = 1; i < w.path.length; i++) { const p = this.at(w.path[i - 1]!), q = this.at(w.path[i]!); g2.lineBetween(p.x, p.y, q.x, q.y); } }
  }
  private async robot(from: Spot, to: Spot | null, u: number) {
    const r = this.img("automate", from.x, from.y - 10 * u, 0.24 * u).setDepth(600); this.o.sound("ressort"); this.tweens.add({ targets: r, angle: 9, duration: 90, yoyo: true, repeat: 3 }); await this.wait(420);
    if (to) await this.move(r, { x: to.x, y: to.y - 10 * u }, 520, "Quad.easeIn"); return r;
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, to = next.world as TraqueView, spot = (s: number) => this.crew.get(s), heads = new Map<number, Img>();
    await this.misses(ev, spot);
    await this.each(ev.filter((e) => e.k === "ecoute"), async (e) => { const c = spot(e.s!)!; this.o.sound("indice"); for (let k = 1; k <= 3; k++) { const r = this.add.circle(c.x, c.y + 20 * u, 8 * u).setStrokeStyle(3, 0xffc61a).setDepth(450); this.tweens.add({ targets: r, radius: 40 * k * u, alpha: 0, duration: 520, delay: k * 90 }); } this.sign(e, c.x, c.y - 16 * u, String(e.n)); await this.wait(420); });
    const walks = ev.filter((e) => ["marche", "filet", "filet-vide"].includes(e.k));
    await this.each(walks, async (e) => { const c = spot(e.s!)!, p = this.at(e.t!), h = this.head(e.s!, c.x, c.y, 30 * u).setDepth(520); heads.set(e.s!, h); this.o.sound("pas"); await this.move(h, { x: p.x + ((e.s! % 3) - 1) * 12 * u, y: p.y - 20 * u }, 420); }, 90);
    await this.each(ev.filter((e) => e.k === "trace" || e.k === "froid"), async (e) => { const p = this.at(e.t!); if (e.k === "froid") { this.pop(p.x, p.y - 30 * u, "...", P.blanc, 13); return; } const q = this.at(e.o!), an = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI, t = this.img("piste", p.x, p.y, 0.2 * u).setAngle(an).setDepth(480); this.o.sound("indice"); await this.move(t, { x: p.x + (q.x - p.x) * 0.42, y: p.y + (q.y - p.y) * 0.42, scale: t.scale * 3.6 }, 300, "Back.easeOut"); this.sign(e, p.x, p.y - 32 * u); await this.wait(200); }, 220);
    for (const e of ev.filter((x) => x.k === "filet-vide")) { const p = this.at(e.t!), n = this.img("filet", p.x, p.y - 60 * u, 0.6 * u).setDepth(560); await this.move(n, { y: p.y }, 220, "Quad.easeIn"); this.o.sound("papier"); this.tweens.add({ targets: n, alpha: 0, duration: 260, delay: 160 }); }
    const hit = ev.filter((e) => e.k === "filet");
    if (hit.length) {
      const p = this.at(hit[0]!.t!), r = await this.robot(p, null, u), n = this.img("filet", p.x, p.y - 90 * u, 1.05 * u).setDepth(620); await this.move(n, { y: p.y - 8 * u }, 230, "Quad.easeIn"); this.flash(P.jaune); this.shake(8); this.o.sound("brise"); hit.forEach((e, i) => this.sign(e, p.x + (i - (hit.length - 1) / 2) * 70 * u, p.y - 46 * u, "", P.rouge, 16));
      const wheel = this.img("roue", p.x, p.y, 0.7 * u).setDepth(630); await this.move(wheel, { x: this.W - (18 + this.w.wheels * 27) * u, y: 18 * u, angle: 720, scale: (0.46 * u) / this.res }, 560); this.o.sound("cloche");
      const b = ev.find((e) => e.k === "bond"); if (b) { const q = this.at(b.o!); n.destroy(); await this.move(r, { x: (p.x + q.x) / 2, y: Math.min(p.y, q.y) - 70 * u, angle: 200 }, 300, "Quad.easeOut"); await this.move(r, { x: q.x, y: q.y - 10 * u, angle: 360 }, 300, "Quad.easeIn"); this.shake(5); }
    }
    const f = ev.find((e) => e.k === "fuite"); if (f) { this.o.sound("alerte"); this.pop(this.at(f.t!).x, Math.max(46 * u, this.at(f.t!).y - 40 * u), "!", P.rouge, 26); const v = ev.find((e) => e.k === "vu")!; this.sign(v, this.at(f.t!).x + 46 * u, Math.max(40 * u, this.at(f.t!).y - 30 * u)); await this.robot(this.at(f.t!), this.at(f.o!), u); }
    if (to.path) await this.robot(this.at(to.path.at(-1)!), null, u);
    await this.wait(320);
  }
}
