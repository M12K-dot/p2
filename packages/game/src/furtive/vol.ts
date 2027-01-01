import type { CasiersView } from "@p2/pedagogy/client";
import { HAND, PADLOCK, SLIP, lockerSvg } from "./decor2";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;
const HUES = [P.rouge, P.jade, P.ocre, P.prune, "#8a5a9c", "#c9622a"], TIERS = [P.blanc, P.jaune, P.rouge];

/** Vol des Notes : un couloir de casiers ouverts, les notes accrochées dedans, son propre casier en bas. */
export class LockersScene extends SecondScene {
  private crew = new Map<number, Spot>(); private slips = new Map<number, { x: number; y: number; parts: { setVisible(v: boolean): unknown }[] }>(); private own: Spot = { x: 0, y: 0 };
  private get w() { return this.m.world as CasiersView; }
  protected override background() { return "#2d6f83"; }
  protected art(): Art { return { ...this.heads(), cadenas: PADLOCK, main: HAND, ...Object.fromEntries(HUES.map((h, i) => [`casier-${i}`, lockerSvg(h, true)])), ...Object.fromEntries(TIERS.map((h, i) => [`note-${i}`, SLIP(h)])) }; }
  private get u() { return Math.min(this.W / 390, this.H / 330, 1.9); }
  private slip(n: CasiersView["agents"][number]["notes"][number], x: number, y: number, w: number, on: boolean, room: number, label = true) {
    const i = this.img(`note-${n.tier}`, x, y, w / 40).setDepth(220).setAngle(((n.id * 7) % 9) - 4); const parts: { setVisible(v: boolean): unknown }[] = [i]; this.slips.set(n.id, { x, y, parts }); if (on) this.quad(x - w * 0.62, y - w * 0.68, w * 1.24, w * 1.36, P.encre, 2).setDepth(215);
    parts.push(this.text(x - w * 0.02, y - w * 0.14, n.value === null ? "?" : String(n.value), w * 0.44, n.tier === 2 ? P.blanc : P.encre).setDepth(222)); if (label) parts.push(this.text(x, y + w * 0.76, this.sub(this.w.topics[n.topic]!.subject), Math.max(8.5, w * 0.3), P.blanc, { w: room - 3 }).setDepth(223)); if (n.locked) this.img("cadenas", x + w * 0.42, y - w * 0.42, w / 62).setDepth(226);
  }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, u = this.u, mine = this.m.me, pick = this.m.pick as { from?: number; note?: number; lock?: number; write?: number } | null, foot = mine === null ? 0 : 84 * u; this.crew = new Map(); this.slips = new Map();
    // le couloir : mur, plinthe, carreaux
    this.rect(0, 0, W, H, "#2d6f83"); for (let i = 0; i < 6; i++) this.rect(0, i * 11 * u, W, 5 * u, "#347d93"); this.rect(0, H - foot - 8 * u, W, foot + 8 * u, P.encre);
    const list = w.rivals.slice(0, mine === null ? 10 : 8), n = list.length, cols = this.big ? (n === 4 || n > 6 ? 4 : Math.min(3, n)) : n > 6 ? 4 : Math.min(3, n), rows = Math.ceil(n / cols), cw = (W - 8 * u) / cols, ch = (H - foot - 14 * u) / rows;
    list.forEach((i, k) => {
      const r = Math.floor(k / cols), last = r === rows - 1 ? n - cols * r : cols, x = W / 2 + ((k % cols) - (last - 1) / 2) * cw, y = 5 * u + ch * (r + 0.5), a = w.agents[i]!, poor = w.poorest.includes(i), again = w.last === i, shut = poor || again, lw = cw * 0.97, lh = ch * 0.96, door = this.img(`casier-${i % HUES.length}`, x, y, 1).setDepth(100); door.setDisplaySize(lw, lh); if (shut) door.setTint(0x9a8fa0);
      const hs = Math.min(36 * u, lh * 0.34, lw * 0.32), hy = y - lh / 2 + hs * 0.62 + 5 * u; this.head(i, x - lw * 0.3, hy, hs).setDepth(230); this.crew.set(i, { x: x - lw * 0.3, y: hy });
      this.text(x - lw * 0.13, hy - hs * 0.2, this.name(i), Math.max(9, 11 * u), P.blanc, { w: lw * 0.55, ox: 0 }).setDepth(231); this.text(x - lw * 0.13, hy + hs * 0.24, a.total === null ? "?" : String(a.total), 13 * u, P.jaune, { ox: 0 }).setDepth(231);
      const top = hy + hs * 0.5, room = y + lh / 2 - top - 12 * u, nn = Math.max(1, a.notes.length), fit = (l: number) => Math.min((lw * 0.84) / Math.ceil(nn / l) / 1.22, room / l / 2.1, 36 * u), lines = fit(2) > fit(1) * 1.1 ? 2 : 1, per = Math.ceil(nn / lines), sw = fit(lines);
      a.notes.forEach((q, j) => { const l = Math.floor(j / per), inl = l === lines - 1 ? a.notes.length - per * l : per, sx = x + ((j % per) - (inl - 1) / 2) * ((lw * 0.86) / per), sy = top + (room / lines) * (l + 0.42), on = pick?.from === i && pick.note === q.id; this.slip(q, sx, sy, sw, on, (lw * 0.86) / per, sw > 17); if (!shut) this.hot(sx, sy, (lw * 0.88) / per, room / lines, { from: i, note: q.id }); if (on) this.aim(sx, sy, sw * 1.9); });
      if (shut) this.tag(x, y + lh / 2 - 11 * u, this.say(poor ? "poor" : "again"), { size: Math.max(8.5, 9.5 * u), bg: P.encre, fg: P.blanc, max: lw * 0.8 }).setDepth(240);
    });
    if (mine === null) return;
    const a = w.agents[mine]!, y = H - foot / 2 + 1 * u, x0 = 92 * u; this.own = { x: W / 2, y }; this.quad(5 * u, H - foot, W - 10 * u, foot - 5 * u, P.jaune, 4).setDepth(150); this.quad(x0 - 4 * u, H - foot + 7 * u, W - x0 - 8 * u, foot - 19 * u, P.nuit, 3).setDepth(151);
    this.head(mine, 36 * u, y - 10 * u, 46 * u).setDepth(230); this.crew.set(mine, { x: 36 * u, y: y - 10 * u }); this.text(74 * u, y - 10 * u, String(a.total ?? "?"), 20 * u, P.encre).setDepth(231); this.text(46 * u, y + 26 * u, this.say("mine"), 11 * u, P.encre, { w: 82 * u }).setDepth(231);
    const step = (W - x0 - 14 * u) / w.slots; for (let j = 0; j < w.slots; j++) { const x = x0 + step * (j + 0.5), q = a.notes[j]; if (q) { const on = pick?.lock === q.id; this.slip(q, x, y - 9 * u, Math.min(34 * u, step * 0.76), on, step); if (!q.locked) this.hot(x, y, step, foot, { lock: q.id }); if (on) this.img("cadenas", x, y - 6 * u, 0.7 * u).setDepth(300); } else { const g = this.add.graphics().setDepth(152); g.lineStyle(2, 0xfff8e8, 0.35); g.strokeRect(x - step * 0.32, y - 27 * u, step * 0.64, 38 * u); this.text(x, y - 8 * u, "+", 17 * u, P.blanc).setDepth(153).setAlpha(pick?.write !== undefined && j === a.notes.length ? 1 : 0.4); } }
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, W = this.W, H = this.H, w = this.w, to = next.world as CasiersView, at = (s: number): Spot => this.crew.get(s) ?? { x: s % 2 ? W + 20 : -20, y: H * 0.4 }, mine = this.m.me;
    await this.misses(ev, at);
    if (ev.some((e) => e.k === "cadenas")) { this.o.sound("tampon"); const c = this.img("cadenas", this.own.x, this.own.y - 60 * u, 1.1 * u).setDepth(620); await this.move(c, { y: this.own.y - 6 * u }, 320, "Bounce.easeOut"); await this.wait(200); }
    await this.each(ev.filter((e) => e.k === "bloque"), async (e) => { const a = at(e.s!), b = at(e.o!), h = this.img("main", a.x, a.y, 0.7 * u).setDepth(610); await this.move(h, { x: b.x + 22 * u, y: b.y + 26 * u }, 300, "Quad.easeIn"); this.o.sound("ressort"); this.img("cadenas", b.x + 26 * u, b.y + 26 * u, 0.9 * u).setDepth(620); this.sign(e, b.x + 20 * u, b.y, "x", P.rouge); await this.move(h, { x: a.x, y: a.y }, 300); h.destroy(); }, 240);
    // la note quitte vraiment le casier et suit la main
    await this.each(ev.filter((e) => e.k === "vole"), async (e) => {
      const a = at(e.s!), b = at(e.o!), had = w.agents[e.o!]!.notes, gone = had.find((q) => q.topic === e.t && !to.agents[e.o!]!.notes.some((x) => x.id === q.id)) ?? had[0]!, s = this.slips.get(gone.id), h = this.img("main", a.x, a.y, 0.75 * u).setDepth(610), x = s?.x ?? b.x, y = s?.y ?? b.y;
      await this.move(h, { x, y: y + 6 * u }, 320, "Quad.easeOut"); this.o.sound("papier"); s?.parts.forEach((q) => q.setVisible(false)); const p = this.img(`note-${gone.tier}`, x, y, 0.8 * u).setDepth(605); this.sign(e, x, y - 12 * u, `+${e.n}`, e.s === mine ? P.jade : e.o === mine ? P.rouge : P.jaune); await Promise.all([this.move(h, { x: a.x, y: a.y }, 440), this.move(p, { x: a.x, y: a.y - 6 * u, angle: 200 }, 440)]); h.destroy(); p.destroy(); if (e.o === mine) { this.shake(5); this.o.sound("alerte"); }
    }, 300);
    await this.each(ev.filter((e) => e.k === "trop-tard"), async (e) => { const b = at(e.o!); this.sign(e, b.x + 10 * u, b.y + 20 * u, "...", P.encre); await this.wait(200); }, 120);
    await this.each(ev.filter((e) => e.k === "ecrit"), async (e) => { const a = at(e.s!), p = this.img("note-1", a.x, a.y - 34 * u, 0.5 * u).setDepth(612); this.o.sound("touche"); this.sign(e, a.x + 10 * u, a.y - 14 * u, `+${e.n}`); await this.move(p, { y: a.y + 4 * u, scale: p.scale * 1.4 }, 340, "Back.easeOut"); }, 130);
    if (ev.some((e) => e.k === "sonnerie")) { this.o.sound("cloche"); this.shake(8); await this.wait(700); }
    await this.wait(420);
  }
}
