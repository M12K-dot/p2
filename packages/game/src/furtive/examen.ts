import type { ExamenView } from "@p2/pedagogy/client";
import { BUBBLE, STAMP, scribble } from "./decor2";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;
type Block = Spot & { w: number; h: number; cells: Spot[]; cw: number; ch: number };

/** Examen Impossible : une copie géante sur le bureau, qu'on remplit à plusieurs, et la note en rouge. */
export class ExamScene extends SecondScene {
  private crew = new Map<number, Spot>(); private blocks: Block[] = []; private noteAt: Spot = { x: 0, y: 0 }; private noteText!: Phaser.GameObjects.Text;
  private get w() { return this.m.world as ExamenView; }
  protected override background() { return P.jade; }
  protected art(): Art { return { ...this.heads(), relu: STAMP, bulle: BUBBLE, ...Object.fromEntries([0, 1, 2, 3].map((k) => [`trait-${k}`, scribble(k)])) }; }
  private get u() { return Math.min(this.W / 390, this.H / 330, 1.9); }
  private cell(b: Block, k: number, j: number, fresh = false): Img { const c = b.cells[j]!, i = this.img(`trait-${(k * 3 + j) % 4}`, c.x, c.y, Math.min(b.cw / 66, b.ch / 30)).setDepth(120); if (fresh) { const s = i.scaleX; i.setScale(s * 0.05, i.scaleY); void this.move(i, { scaleX: s }, 320, "Quad.easeOut"); } return i; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, u = this.u, pick = this.m.pick as { part?: number; help?: number } | null, top = 50 * u, foot = 52 * u;
    // le bureau vert, son sous-main, deux crayons et la copie posée de travers
    for (let i = 0; i < 6; i++) this.rect(0, (H * i) / 6, W, 2, P.fonce);
    this.quad(10 * u, 6 * u, W - 20 * u, H - foot - 2 * u, P.fonce, 8); this.quad(16 * u, 9 * u, W - 32 * u, H - foot - 10 * u, P.blanc, 5);
    for (let y = top + 6 * u; y < H - foot - 12 * u; y += 13 * u) this.rect(20 * u, y, W - 40 * u, 1, "#c9d8d2"); this.rect(33 * u, 13 * u, 1.5, H - foot - 20 * u, P.rouge, 0.5);
    // la note, entourée, et ce qu'il faut
    this.noteAt = { x: W - 56 * u, y: 31 * u }; this.add.ellipse(this.noteAt.x, this.noteAt.y, 74 * u, 37 * u).setStrokeStyle(3 * u, 0xe4361f).setAngle(-6).setDepth(130); this.noteText = this.text(this.noteAt.x, this.noteAt.y, `${w.note}/20`, 21 * u, P.rouge).setDepth(131).setAngle(-6);
    const bx = 42 * u, bw = W - 150 * u; this.rect(bx, 26 * u, bw, 8 * u, "#d8d1bf"); this.rect(bx, 26 * u, Math.max(2, (bw * w.note) / 20), 8 * u, w.note >= w.pass ? P.jade : P.rouge); this.rect(bx + (bw * w.pass) / 20 - 1.5, 21 * u, 3, 18 * u, P.encre); this.text(bx + (bw * w.pass) / 20, 14.5 * u, `${this.say("pass")} ${w.pass}`, Math.max(9, 10.5 * u), P.encre);
    const n = w.parts.length, cols = this.big ? (n > 6 ? 4 : n > 3 ? 3 : n) : n > 6 ? 3 : 2, rows = Math.ceil(n / cols), x0 = 40 * u, gx = 8 * u, gy = 9 * u, tw = (W - x0 - 28 * u - gx * (cols - 1)) / cols, th = (H - foot - 14 * u - top - gy * (rows - 1)) / rows; this.blocks = [];
    w.parts.forEach((p, k) => {
      const last = Math.floor(k / cols) === rows - 1 ? n - cols * (rows - 1) : cols, x = x0 + (k % cols) * (tw + gx) + ((cols - last) * (tw + gx)) / 2, y = top + Math.floor(k / cols) * (th + gy), on = pick?.part === k, cc = Math.ceil(w.cells / 2) > 3 ? Math.ceil(w.cells / 2) : w.cells > 4 ? 3 : 2, cr = Math.ceil(w.cells / cc), head = 21 * u, cw = (tw - 10 * u) / cc, ch = (th - head - 5 * u) / cr;
      this.quad(x + 3, y + 4, tw, th, P.encre, 3, 0.2); this.quad(x, y, tw, th, on ? P.rouge : p.full ? P.jade : p.cells ? P.jaune : P.kraft, 3);
      const b: Block = { x: x + tw / 2, y: y + th / 2, w: tw, h: th, cells: [], cw, ch }; for (let j = 0; j < w.cells; j++) { const cx = x + 5 * u + (j % cc) * cw, cy = y + head + Math.floor(j / cc) * ch; this.rect(cx + 1.5, cy + 1.5, cw - 3, ch - 3, P.blanc); b.cells.push({ x: cx + cw / 2, y: cy + ch / 2 }); } this.blocks.push(b);
      for (let j = 0; j < p.cells; j++) this.cell(b, k, j); if (p.read) this.img("relu", x + tw - 21 * u, y + th - 13 * u, 0.6 * u).setDepth(140).setAngle(-8);
      this.text(x + 7 * u, y + head / 2 + 1, `${k + 1}. ${this.sub(p.subject)}`, Math.max(10, 12 * u), on || p.full ? P.blanc : P.encre, { w: tw - 12 * u, ox: 0 }).setDepth(121);
      const sure = w.agents.flatMap((a, i) => (a.knows === k ? [i] : [])), here = this.m.picks.flatMap((x2) => ((x2.choice as { part?: number }).part === k ? [x2.seat] : [])); if (here.length) this.pack(here, x + tw - 9 * u, y + 5 * u, 21 * u, 4, { depth: 200, ox: 1 }); else if (sure.length) this.pack(sure, x + tw - 9 * u, y + 7 * u, 17 * u, 3, { depth: 200, ox: 1 });
      if (!p.full) this.hot(b.x, b.y, tw, th, { part: k }); if (on) this.aim(b.x, b.y + 6 * u, Math.min(th * 0.8, 62 * u));
    });
    // la classe au bord du bureau : toucher quelqu'un, c'est lui souffler
    const seats = this.m.seats, gap = Math.min(52 * u, (W - 30 * u) / seats.length); this.crew = new Map();
    seats.forEach((s, i) => { const x = W / 2 + (i - (seats.length - 1) / 2) * gap, y = H - 23 * u, on = pick?.help === i; if (on) this.add.ellipse(x, y, 50 * u, 50 * u, 0xe4361f).setDepth(395); this.head(i, x, y, (s.me ? 46 : 39) * u).setDepth(400 + (s.me ? 20 : i)); this.crew.set(i, { x, y }); if (w.agents[i]!.boost) this.img("bulle", x + 15 * u, y - 19 * u, 0.42 * u).setDepth(430); if (!s.me && !w.agents[i]!.boost) this.hot(x, y, gap, 50 * u, { help: i }); });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, w = this.w, me = (s: number) => this.crew.get(s), to = next.world as ExamenView, now = w.parts.map((p) => p.cells);
    await this.misses(ev, me);
    await this.each(ev.filter((e) => e.k === "souffle"), async (e) => { const a = me(e.s!)!, b = me(e.o!)!, i = this.img("bulle", a.x, a.y - 14 * u, 0.55 * u).setDepth(620); this.o.sound("papier"); this.sign(e, a.x, a.y - 28 * u); await this.move(i, { x: b.x + 10 * u, y: b.y - 20 * u }, 420, "Sine.easeInOut"); });
    await this.each(ev.filter((e) => e.k === "cases" || e.k === "relit"), async (e) => {
      const a = me(e.s!)!, b = this.blocks[e.t!]!, h = this.head(e.s!, a.x, a.y, 30 * u).setDepth(600), late = e.k === "relit"; await this.move(h, { x: b.x + (late ? b.w * 0.34 : -b.w * 0.36), y: b.y - b.h * 0.34 }, 360, "Quad.easeOut");
      if (late) { this.o.sound("tampon"); const s = this.img("relu", b.x + b.w / 2 - 21 * u, b.y + b.h / 2 - 13 * u, 1.3 * u).setDepth(620).setAngle(-8); await this.move(s, { scale: (0.6 * u) / this.res }, 200, "Quad.easeIn"); this.sign(e, b.x, b.y + 6 * u, "", P.jade); }
      else { this.o.sound("touche"); for (let j = 0; j < e.n!; j++) { if (now[e.t!]! >= w.cells) break; this.cell(b, e.t!, now[e.t!]!++, true); } this.sign(e, b.x, b.y + 4 * u, `+${e.n}`, e.n! > 1 ? P.jade : P.jaune); }
      await this.wait(260); this.tweens.add({ targets: h, alpha: 0, duration: 200 });
    }, 260);
    await this.wait(200); this.noteText.setText(`${ev.find((e) => e.k === "cloche")?.n ?? to.note}/20`); this.tweens.add({ targets: this.noteText, scale: { from: 1.5, to: 1 }, duration: 260, ease: "Back.easeOut" });
    for (const e of ev.filter((x) => x.k === "change")) { this.o.sound("alerte"); this.ribbon(this.say("swap"), { y: this.H * 0.5, bg: P.rouge, fg: P.blanc }); const a = this.blocks[e.t!]!, b = this.blocks[e.n!]!, p = this.quad(a.x - a.w / 2, a.y - a.h / 2, a.w, a.h, P.blanc).setDepth(500), q = this.quad(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, P.blanc).setDepth(500); await Promise.all([this.move(p, { x: b.x - a.x, y: b.y - a.y }, 620), this.move(q, { x: a.x - b.x, y: a.y - b.y }, 620)]); await this.wait(420); }
    if (ev.some((e) => e.k === "cloche")) { this.o.sound("cloche"); this.shake(6); await this.wait(700); }
    await this.wait(360);
  }
}
