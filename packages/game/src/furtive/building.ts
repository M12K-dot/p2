import { FLOOR, ROOMS, type MissionView } from "@p2/pedagogy/client";
import { FEET, NOISE, ROOM, roomSvg } from "./decor";
import { PAPER as P } from "./paper";
import { FurtiveScene, type Art } from "./stage";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;

/** La Mission Secrète : l'annexe coupée en deux, neuf salles sur trois étages. */
export class BuildingScene extends FurtiveScene {
  private mine: Img | null = null; private you: Phaser.GameObjects.Container | null = null; private crew = new Map<number, { x: number; y: number }>();
  private get w() { return this.m.world as MissionView; }
  protected override poses() { return [{ pose: "face" as const, team: false }]; }
  protected override background() { return P.jaune; }
  protected art(): Art { return { pas: FEET, bruit: NOISE, ...Object.fromEntries(ROOMS.map((r) => [`salle-${r}`, roomSvg(r)])) }; }
  /** Pièce `i`, calée dans l'écran : le toit en haut, la cour en bas. */
  private cell(i: number) { const roof = Math.min(30, this.H * 0.09), w = Math.min((this.W - 20) / 3, ((this.H - roof - 12) / 3 / ROOM.h) * ROOM.w * 1.12), h = (this.H - roof - 12) / 3, x0 = (this.W - w * 3) / 2, row = 2 - FLOOR[i]!, col = i % 3; return { x: x0 + col * w, y: roof + row * h, w, h, cx: x0 + (col + 0.5) * w, cy: roof + (row + 0.5) * h }; }
  protected draw() {
    const w = this.w, a = this.cell(6), b = this.cell(2), x0 = a.x, x1 = b.x + b.w, tiny = this.W < 520;
    this.img("tache-rouge", this.W * 0.88, this.H * 0.12, 1.3).setAlpha(0.9);
    this.poly([x0 - 8, a.y, x0 + 14, a.y - 20, x1 - 14, a.y - 22, x1 + 8, a.y], P.rouge); this.rect(x0 - 5, a.y, x1 - x0 + 10, a.h * 3 + 6, P.encre);
    const pick = this.m.pick as { to?: number } | null, last = w.traces.at(-1), goals = new Set(w.missions.flatMap((m) => (m.kind === "coursier" ? [m.rooms[m.done]!] : m.rooms.filter((r) => !m.marks.includes(r)))));
    ROOMS.forEach((r, i) => {
      const c = this.cell(i), img = this.img(`salle-${r}`, c.x + 2, c.y + 2, 1, 0, 0); img.setDisplaySize(c.w - 4, c.h - 4);
      const way = w.at === null || w.council || i === w.at || w.exits.includes(i); if (!way) this.rect(c.x + 2, c.y + 2, c.w - 4, c.h - 4, P.nuit, 0.5);
      if (goals.has(i)) this.img("etoile", c.x + c.w - 14, c.y + 15, 0.5).setDepth(300);
      if (last?.rooms.includes(i) && last.round === w.round - (w.council ? 0 : 1)) this.img("pas", c.x + c.w - 26, c.y + c.h - 34, 0.75).setDepth(200);
      this.tag(c.x + 6, c.y + 13, this.m.subjects[w.rooms[i]!.subject] ?? "", { size: tiny ? 9.5 : this.W > 640 ? 15 : 12, max: c.w - (goals.has(i) ? 34 : 14), ox: 0, bg: pick?.to === i ? P.rouge : P.blanc, fg: pick?.to === i ? P.blanc : P.encre }).setDepth(310);
      if (way && !w.council) this.hot(c.cx, c.cy, c.w - 4, c.h - 4, { to: i }); if (pick?.to === i) this.aim(c.cx, c.cy + 6, Math.min(c.w, c.h) * 0.72);
    });
    // passages entre les salles
    for (const [p, q] of [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8]] as const) { const c = this.cell(q); void p; this.rect(c.x - 3, c.y + c.h * 0.5, 6, c.h * 0.42, P.jaune); }
    for (const [lo, hi] of [[0, 3], [2, 5], [3, 6], [4, 7], [5, 8], [1, 4]] as const) { const c = this.cell(hi); void lo; for (let k = 0; k < 3; k++) this.rect(c.cx - 9 + k * 7, c.y + c.h - 4, 4, 8, P.jaune); }
    const size = Math.min(this.W > 640 ? 116 : 58, a.h * 0.62), at = new Map<number, number>(); this.crew = new Map(); this.mine = null;
    // les autres : là où on les a vus ou entendus en dernier, à demi effacés
    const latest = new Map<number, { round: number; at: number; loud: boolean }>(); for (const s of w.seen) latest.set(s.who, s);
    const put = (seat: number, room: number, alpha: number) => { const c = this.cell(room), k = at.get(room) ?? 0; at.set(room, k + 1); const x = c.x + size * 0.36 + k * size * 0.5, y = c.y + c.h - 3; this.crew.set(seat, { x, y: y - size * 0.6 }); return this.agent(this.m.seats[seat]!, x, y, size, "face").setDepth(260 + k).setAlpha(alpha); };
    if (w.at !== null && this.m.me !== null) { this.mine = put(this.m.me, w.at, 1).setDepth(290); this.you = this.tag(this.crew.get(this.m.me)!.x, this.cell(w.at).y + this.cell(w.at).h - 7, this.m.words.you, { size: this.W > 640 ? 14 : 9.5, bg: P.jaune }).setDepth(295); }
    for (const [who, s] of latest) { put(who, s.at, w.here.includes(who) ? 1 : 0.45); if (s.loud && s.round >= w.round - 1) { const c = this.crew.get(who)!; this.img("bruit", c.x + 12, c.y - size * 0.35, 0.34).setDepth(280); } }
    if (w.council) this.council();
  }
  /** Le conseil : tout le monde dans la lumière, on désigne un visage. */
  private council() {
    const W = this.W, H = this.H, pick = this.m.pick as { accuse?: number } | null; this.rect(0, 0, W, H, P.nuit, 0.82).setDepth(600); this.poly([W * 0.5, -10, W * 0.98, H, W * 0.02, H], P.jaune, 0.95).setDepth(601);
    const n = this.m.seats.length, rows = Math.ceil(n / Math.min(n, Math.max(3, Math.floor(W / 74)))), per = Math.ceil(n / rows), size = Math.min(110, (H * 0.86) / (0.35 + rows * 0.8), (W / per) * 1.1);
    this.m.seats.forEach((s, i) => { const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), x = W / 2 + ((i % per) - (inRow - 1) / 2) * (W / per), y = H - 26 - (rows - 1 - r) * size * 0.8, on = pick?.accuse === i; this.agent(s, x, y, size, "face").setDepth(610 + r * 10); this.tag(x, y + 3, s.me ? this.m.words.you : s.short, { size: 11, max: W / per - 8, bg: s.me ? P.jaune : on ? P.rouge : P.blanc, fg: on ? P.blanc : P.encre }).setDepth(612 + r * 10); if (this.w.agents[i]!.burned) this.img("tache-rouge", x + size * 0.25, y - size * 0.35, 0.4).setDepth(613 + r * 10); if (on) this.aim(x, y - size * 0.55, size * 0.8); this.crew.set(i, { x, y: y - size * 0.55 }); if (!s.me) this.hot(x, y - size * 0.45, W / per - 4, size * 0.85, { accuse: i }); });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const to = next.world as MissionView;
    if (!this.w.council && this.mine && to.at !== null && to.at !== this.w.at) { const c = this.cell(to.at); this.you?.setVisible(false); for (let i = 0; i < 3; i++) this.time.delayedCall(i * 160, () => this.o.sound("pas")); this.sway(this.mine, { angle: 5, ms: 90 }); await this.move(this.mine, { x: c.x + Math.min(this.W > 640 ? 116 : 58, c.h * 0.62) * 0.36, y: c.y + c.h - 3 }, 620); }
    for (const e of ev) {
      if (e.k === "trace") { const c = this.cell(e.t!), f = this.img("pas", c.cx + 14, c.cy + 16, 0.9).setDepth(500).setAlpha(0); this.tweens.add({ targets: f, alpha: 1, duration: 200 }); }
      if (e.k === "bruit") { const c = this.cell(e.t!), b = this.img("bruit", c.cx, c.cy, 1.1).setDepth(640); this.o.sound("alerte"); const s = b.scale; b.setScale(0.1); await this.move(b, { scale: s }, 220, "Back.easeOut"); this.agent(this.m.seats[e.s!]!, c.cx, c.y + c.h - 3, 50, "face").setDepth(630); await this.wait(240); }
      if (e.k === "mission-avance" || e.k === "mission-faite") { const c = this.cell(to.at ?? 4), s = this.img("etoile", c.cx, c.cy, e.k === "mission-faite" ? 2 : 1.2).setDepth(700); this.o.sound(e.k === "mission-faite" ? "cloche" : "indice"); if (e.k === "mission-faite") this.flash(P.jaune); await this.move(s, { angle: 360, y: c.cy - 26 }, 480, "Back.easeOut"); await this.wait(200); }
      if (e.k === "conseil") { this.o.sound("cloche"); this.flash(P.blanc); await this.wait(300); }
      if (e.k === "perce-a-jour" || e.k === "fausse-piste") { const a = this.crew.get(e.s!), b = this.crew.get(e.o!); if (a && b) { await this.shoot(a, b, { color: e.k === "perce-a-jour" ? "rouge" : "blanc", good: e.k === "perce-a-jour" }); this.pop(b.x, b.y - 34, e.k === "perce-a-jour" ? "!" : "?", e.k === "perce-a-jour" ? P.rouge : P.encre, 22); await this.wait(420); } }
    }
    await this.wait(420);
  }
}
