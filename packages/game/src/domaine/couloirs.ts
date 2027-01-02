import type { domaine } from "@p2/pedagogy/client";
import { herse } from "./decor";
import { C, MATS } from "./iso";
import { DuskScene, type Img } from "./stage";
import type { SceneEvent } from "./types";

type Pick = { entrer?: number; avancer?: true; ramener?: true; revenir?: true; tenir?: number };
const CAMARADES = [{ hair: 3, hairColor: 4, skin: 1, eyes: 0, mark: 0, outfit: 4 }, { hair: 1, hairColor: 0, skin: 2, eyes: 2, mark: 1, outfit: 3 }, { hair: 4, hairColor: 2, skin: 0, eyes: 0, mark: 2, outfit: 2 }];
const HALL = 1.75, CELL = 1.35, LANE = 1.45;
/** Le Sauvetage : le hall, trois couloirs, et un camarade au bout de chacun. */
export class CouloirsScene extends DuskScene {
  private get w() { return this.m.world as domaine.SauvetageView; }
  private gates: Img[] = []; private mates: (Img | null)[] = [];
  private g() { const deep = Math.max(...this.w.lanes.map((l) => l.depth)), len = HALL + deep * CELL + 0.4, wide = LANE * 3, u = Math.min((this.W - this.px(8, 80)) / (len + wide), (this.H - this.px(56, 80)) / ((len + wide) / 2 + 0.95)); return { u, len, wide, ox: (this.W - (len + wide) * u) / 2 + wide * u, oy: (this.H - ((len + wide) / 2) * u) / 2 + u * 0.55 }; }
  private pt(x: number, y: number, z = 0) { const { u, ox, oy } = this.g(); return { x: ox + (x - y) * u, y: oy + ((x + y) * u) / 2 - z * u }; }
  /** Une place dans un couloir ; 0, c'est le hall. */
  private place(lane: number, at: number) { return this.pt(at === 0 ? HALL - 0.55 : HALL + (at - 0.45) * CELL, lane * LANE + LANE / 2); }
  protected draw() {
    const w = this.w, { u, wide, ox, oy } = this.g(), pick = this.m.pick as Pick | null, me = this.m.me === null ? null : w.agents[this.m.me]!;
    this.fond((ink) => {
      this.ciel(ink, "nuit", this.H * 0.9, { etoiles: 24, lune: [this.W * 0.86, this.H * 0.13, this.px(15, 30)] }); const g = this.iso(ink, u, ox, oy);
      g.box(0, 0, -0.45, HALL, wide, 0.45, MATS.rose); g.left(0, 0, 0, HALL, 0.9, MATS.rose[1]); g.right(0, 0, 0, wide, 0.9, MATS.rose[2]); for (let i = 0; i < 2; i++) for (let k = 0; k < 5; k++) if ((i + k) % 2) g.top(i * 0.87, (k * wide) / 5, 0, 0.87, wide / 5, MATS.creme[0]);
      g.top(0.15, wide * 0.28, 0.002, 1.1, wide * 0.44, C.corail); g.top(0.26, wide * 0.31, 0.004, 0.88, wide * 0.38, "#ff8f7b");
      w.lanes.forEach((l, k) => { const y = k * LANE, L = l.depth * CELL + 0.25, shut = l.left <= 0 && l.mate > 0, m = shut ? MATS.nuit : k % 2 ? MATS.lilas : MATS.papier; g.box(HALL, y + 0.06, -0.45, L, LANE - 0.12, 0.45, m); g.left(HALL, y + 0.07, 0, L, 0.62, shut ? "#3d3670" : MATS.pierre[1]); g.top(HALL, y + 0.0, 0.62, L, 0.09, MATS.pierre[0]); for (let c = 0; c < l.depth; c++) g.top(HALL + c * CELL + 0.1, y + 0.2, 0.002, CELL - 0.2, LANE - 0.4, shut ? "#453d80" : k % 2 ? "#c3b6ef" : "#ead3cf"); g.box(HALL + L, y + 0.06, -0.45, 0.12, LANE - 0.12, 1.1, MATS.pierre); for (let c = 0; c < l.depth; c++) g.left(HALL + c * CELL + 0.5, y + 0.075, 0.24, 0.26, 0.28, shut ? "#4d4494" : C.lueur); });
    });
    this.gates = w.lanes.map((l, k) => {
      const c = this.pt(HALL, k * LANE + LANE / 2), on = pick?.entrer === k || pick?.tenir === k, done = l.mate === 0, open = done ? 1 : l.left <= 0 ? 0 : Math.min(0.95, 0.35 + l.left * 0.12), sign = this.pt(HALL, k * LANE + LANE - 0.1, 1.2), img = this.sprite(c.x, c.y, [-u * 1.4, -u * 1.8, u * 1.4, u * 0.9], (ink) => { const g = this.iso(ink, u, ox - c.x, oy - c.y); herse(g, HALL + 0.02, k * LANE + 0.26, 0, LANE - 0.52, 0.72, open, done ? MATS.haie : l.left <= 2 && l.left > 0 ? MATS.corail : MATS.rose); }).setDepth(80 + k * 60);
      const R = this.px(12, 18), q = this.add.graphics({ x: sign.x, y: sign.y }).setDepth(700); q.fillStyle(done ? 0x3fb39a : l.left <= 0 ? 0x4a3570 : l.left <= 2 ? 0xef5b4c : 0xfff6ea); q.fillCircle(0, 0, R); this.text(sign.x, sign.y, done ? "✓" : l.left <= 0 ? "×" : String(l.left), this.px(14, 20), done || l.left <= 2 ? C.papier : C.encre, { weight: 850 }).setDepth(701); if (l.hold > 0) this.points(sign.x, sign.y + R + 6, Math.ceil(w.holdNeed), l.hold, this.px(3, 4.5)).setDepth(702);
      if (on) this.rond(c.x, c.y + u * 0.1, u * 0.8, true)?.setDepth(79 + k * 60); const near = me && !me.hall && me.lane === k, lab = this.pt(HALL + l.depth * CELL + 0.45, k * LANE + LANE * 0.5, -0.2); this.etiq(lab.x, lab.y + this.px(1, 2), this.sujet(l.subject), { size: this.px(10.5, 14), plain: true, max: u * 2, bg: on || (near && pick) ? C.or : C.papier }).setDepth(703);
      const mid = this.pt(HALL + (l.depth * CELL) / 2, k * LANE + LANE / 2); if (w.can.entrer.includes(k)) this.hot(mid.x, mid.y, u * 1.5, u * 1.1, { entrer: k }, true); if (w.can.tenir.includes(k)) this.hot(c.x - u * 0.2, c.y - u * 0.3, u, u * 1.3, { tenir: k }, true); this.amis((x) => x.entrer === k || x.tenir === k, c.x - u * 0.7, c.y + u * 0.45, u * 0.72);
      return img;
    });
    const h = Math.min(u * 1.12, this.px(48, 88));
    // ceux qu'on vient chercher
    this.mates = w.lanes.map((l, k) => { const look = CAMARADES[k]!, seat = { i: -1 - k, short: "", look, me: false, team: 0, ready: false }; if (l.mate === 0) { const p = this.pt(0.35 + k * 0.4, 0.5 + k * 0.1); return this.pion(seat, p.x, p.y, h * 0.92).setDepth(60); } const p = this.place(k, l.mate), gone = l.left <= 0, img = this.pion(seat, p.x + u * 0.2, p.y + u * 0.02, h * 0.92, { ghost: gone }).setDepth(95 + k * 60); if (!gone) { const q = this.signe("main", p.x + u * 0.42, p.y - h * 0.95, this.px(18, 28)).setDepth(640); this.loop(q, { angle: 18 }, 380); } if (l.load > 0) this.crans(p.x - u * 0.4, p.y + u * 0.2, u * 0.9, 7, l.load / w.carry, C.menthe).setDepth(641); return img; });
    const spots = new Map<string, number>(); this.m.seats.forEach((s) => { const a = w.agents[s.i]!, key = a.hall ? "h" : `${a.lane}/${a.at}`, n = spots.get(key) ?? 0; spots.set(key, n + 1); const p = a.hall ? this.pt(0.55 + Math.floor(n / 5) * 0.4, wide - 0.45 - (n % 5) * 0.78) : this.place(a.lane, a.at), img = this.poser(s, p.x - (a.hall ? 0 : u * (0.22 + (n % 3) * 0.2)), p.y + (a.hall ? 0 : u * (0.12 + (n % 3) * 0.04)), h * (s.me ? 1.08 : 1), { lamp: !a.hall }, a.hall ? 62 + (5 - (n % 5)) : 100 + a.lane * 60); if (n > 9 && !s.me) img.setAlpha(0); });
    if (me && !me.hall && this.m.can) { if (w.can.avancer) { const z = this.place(me.lane, me.at + 1); this.rond(z.x, z.y, u * 0.5, !!pick?.avancer)?.setDepth(85 + me.lane * 60); this.hot(z.x, z.y, u * 1.2, u, { avancer: true }); } if (w.can.ramener || w.can.revenir) { const z = this.place(me.lane, me.at - 1); this.rond(z.x, z.y, u * 0.5, !!(pick?.ramener || pick?.revenir))?.setDepth(85 + me.lane * 60); this.hot(z.x, z.y, u * 1.2, u, w.can.ramener ? { ramener: true } : { revenir: true }); } }
    this.etiq(this.px(8, 24), this.H - this.px(15, 26), `${w.saved}/${w.need}`, { ox: 0, size: this.px(14, 20), bg: w.saved >= w.need ? C.menthe : C.papier }).setDepth(710);
  }
  protected async tell(ev: SceneEvent[]) {
    const { u } = this.g();
    await this.cascade(ev.filter((e) => ["entre", "avance", "revient", "tient", "porte"].includes(e.k)), async (e) => {
      const c = this.de(e.s); this.nom(c.x, c.y, e.s);
      if (e.k === "tient") { this.hop(e.s); this.o.sound("grille"); await this.lance("main", { x: c.x, y: c.y - c.h * 0.6 }, this.pt(HALL, e.t! * LANE + LANE / 2, 0.5), this.px(24, 36), 380); return; }
      if (e.k === "porte") { this.hop(e.s); this.o.sound("chuchote"); await this.wait(160); return; }
      const now = this.w.agents[e.s!]!, to = e.k === "entre" ? 1 : e.k === "avance" ? now.at + 1 : now.at - 1, p = this.place(e.t!, to); this.o.sound("pas"); this.crew.get(e.s!)?.img.setDepth(100 + e.t! * 60); if (e.k === "entre") { const g = this.place(e.t!, 0); await this.marche(e.s, g.x, g.y, 260); } await this.marche(e.s, p.x - u * (0.2 + (e.s! % 3) * 0.18), p.y + u * 0.12, 460);
    }, 120);
    for (const e of ev.filter((x) => x.k === "rejoint")) { const p = this.place(e.t!, this.w.lanes[e.t!]!.mate); this.eclats(p.x, p.y - 20, 9, C.menthe); }
    for (const e of ev.filter((x) => x.k === "ramene")) { const l = this.w.lanes[e.t!]!, to = l.mate - e.n!, p = this.place(e.t!, to), img = this.mates[e.t!], who = this.m.seats.filter((s) => { const a = this.w.agents[s.i]!; return !a.hall && a.lane === e.t && a.at === l.mate; }); this.o.sound("pas"); await Promise.all([...(img ? [this.move(img, { x: p.x + u * 0.2, y: p.y }, 560, "Sine.easeInOut")] : []), ...who.map((s, i) => this.marche(s.i, p.x - u * (0.2 + i * 0.2), p.y + u * 0.12, 560))]); }
    for (const e of ev.filter((x) => ["sauve", "grille-tenue", "grille-tombe"].includes(x.k))) {
      const p = this.pt(HALL, e.t! * LANE + LANE / 2), { ox, oy } = this.g(); if (e.k === "sauve") { this.o.sound("cle"); this.voile(C.or, 0.35, 420); this.eclats(p.x - u * 0.5, p.y - 20, 24); await this.wait(300); } else if (e.k === "grille-tenue") { this.eclats(p.x, p.y - u * 0.3, 7); await this.wait(90); }
      else { this.o.sound("grille"); this.gates[e.t!]!.setAlpha(0.3); const f = this.sprite(p.x, p.y - u * 0.8, [-u * 1.4, -u * 1.8, u * 1.4, u * 0.9], (ink) => herse(this.iso(ink, u, ox - p.x, oy - p.y), HALL + 0.02, e.t! * LANE + 0.26, 0, LANE - 0.52, 0.72, 0, MATS.lilas)).setDepth(600); await this.move(f, { y: p.y }, 240, "Bounce.easeOut"); this.secoue(7); await this.wait(200); }
    }
    await this.wait(460);
  }
}
