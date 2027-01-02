import type { SurvivantView } from "@p2/pedagogy/client";
import { BUBBLE, CAPE, DROP, stepSvg } from "./decor2";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";

/** Dernier Survivant : une passerelle au-dessus d'un bassin d'encre, de plus en plus étroite. */
export class BridgeScene extends SecondScene {
  private crew = new Map<number, Spot>(); private step = 0;
  private get w() { return this.m.world as SurvivantView; }
  protected override background() { return P.rouge; }
  protected override poses() { return [{ pose: "face" as const, team: false }]; }
  protected art(): Art { return { ...this.heads(), cape: CAPE, goutte: DROP, bulle: BUBBLE, "pas-0": stepSvg(0), "pas-1": stepSvg(1), "pas-2": stepSvg(2) }; }
  private get u() { return Math.min(this.W / 390, this.H / 330, 1.9); }
  private get deck() { return this.H * 0.6; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, u = this.u, deck = this.deck, me = this.m.me === null ? null : w.agents[this.m.me]!, down = !!me && me.out !== null, pick = this.m.pick as { risk?: number; ink?: number; aid?: number } | null;
    // un soleil en éventail, deux pylônes, puis l'encre
    for (let i = 0; i < 9; i++) this.poly([W / 2, deck, W / 2 + Math.cos(Math.PI + (i * Math.PI) / 9) * W, deck + Math.sin(Math.PI + (i * Math.PI) / 9) * W, W / 2 + Math.cos(Math.PI + ((i + 0.5) * Math.PI) / 9) * W, deck + Math.sin(Math.PI + ((i + 0.5) * Math.PI) / 9) * W], P.brique);
    this.add.circle(W / 2, deck, 72 * u, 0xffc61a); const half = W * (0.15 + 0.088 * w.width), pool = H * 0.695;
    for (const s of [-1, 1]) { const px = W / 2 + s * (half + 13 * u); this.rect(px - 7 * u, deck - 118 * u, 14 * u, H, P.encre); this.rect(px - 13 * u, deck - 124 * u, 26 * u, 9 * u, P.encre); const g = this.add.graphics(); g.lineStyle(3 * u, 0x1d1420); for (let i = 1; i <= 4; i++) g.lineBetween(px, deck - 112 * u, W / 2 + s * half * (1 - i * 0.22), deck + 2 * u); }
    for (let i = 0; i < 2 * w.width + 3; i++) { const n = 2 * w.width + 3, x = W / 2 - half + (2 * half * i) / n; this.quad(x + 1, deck, (2 * half) / n - 2, 13 * u, i % 2 ? P.kraft : "#c79f68", 2).setDepth(150); } this.rect(W / 2 - half, deck + 12 * u, 2 * half, 6 * u, P.brique).setDepth(149);
    this.rect(0, pool, W, H - pool, P.encre).setDepth(160); for (let i = 0; i < 9; i++) { const e = this.add.ellipse((W / 8) * i, pool, W / 6.4, 18 * u, 0x1d1420).setDepth(160); this.sway(e, { y: `-=${4 * u}`, ms: 900 + i * 130 }); }
    this.tag(W / 2, 15 * u, this.sub(w.subject), { size: 14 * u, bg: P.encre, fg: P.blanc, max: W * 0.5 }).setDepth(760); this.tag(W - 34 * u, 15 * u, `${w.left}/${w.agents.length}`, { size: 13 * u, bg: P.jaune }).setDepth(760);
    // les debout, le joueur au milieu ; les plus nombreux passent sur deux rangs
    const stand = this.m.seats.filter((s) => w.agents[s.i]!.out === null), cap = this.big ? 14 : 9, front = [...stand.filter((s) => s.me), ...stand.filter((s) => !s.me)]; this.crew = new Map();
    const lines = front.length > cap ? [front.slice(0, cap), front.slice(cap)] : [front];
    lines.forEach((l, r) => { const line = r ? l : arrange(l), gap = Math.min(44 * u, (2 * half - 14 * u) / Math.max(1, line.length)); line.forEach((s, k) => this.person(s.i, W / 2 + (k - (line.length - 1) / 2) * gap, deck + (r ? -4 : 3) * u, Math.min(92 * u, 34 * u + gap * 1.35) * (r ? 0.66 : s.me ? 1.14 : 1), r ? 170 : 200 + (s.me ? 40 : k), gap, pick, down)); });
    // les tombés flottent, et soufflent encore
    const fell = this.m.seats.filter((s) => w.agents[s.i]!.out !== null).map((s) => s.i); if (fell.length) for (const [i, c] of this.pack(fell, W / 2, pool + 17 * u, 30 * u, this.big ? 16 : 10, { depth: 220 })) this.crew.set(i, c);
    // les trois pas
    if (!down) [0, 1, 2].forEach((k) => { const x = W * (0.5 + (k - 1) * 0.32), y = H - 32 * u, on = pick?.risk === k, bg = [P.jade, P.jaune, P.rouge][k]!, shut = k === 2 && !!me?.coat; this.quad(x - 57 * u, y - 23 * u, 114 * u, 47 * u, on ? P.blanc : bg, 4, shut ? 0.35 : 1).setDepth(300); this.img(`pas-${k}`, x - 33 * u, y, 0.72 * u).setDepth(301); this.text(x + 21 * u, y, this.say(`step${k}`), 12.5 * u, on ? P.encre : k === 1 ? P.encre : P.blanc, { w: 66 * u }).setDepth(302); if (on) this.quad(x - 57 * u, y + 20 * u, 114 * u, 5 * u, P.rouge, 1).setDepth(303); if (!shut) this.hot(x, y, W * 0.32, 56 * u, { risk: k }); });
    else this.tag(W / 2, H - 30 * u, this.say("out"), { size: 13.5 * u, bg: P.jaune, max: W * 0.9 }).setDepth(300);
  }
  private person(i: number, x: number, y: number, h: number, depth: number, gap: number, pick: { risk?: number; ink?: number; aid?: number } | null, down: boolean) {
    const u = this.u, a = this.w.agents[i]!, s = this.m.seats[i]!, top = y - h; if (a.coat) this.img("cape", x, y - h * 0.42, (h / 92) * 1.5).setDepth(depth - 1);
    this.agent(s, x, y, h, "face").setDepth(depth); this.crew.set(i, { x, y: y - h * 0.62 });
    const lives = this.w.lives, d = Math.min(9 * u, (gap * 0.86) / lives); for (let j = 0; j < lives; j++) this.add.circle(x + (j - (lives - 1) / 2) * d, top - 5 * u, d * 0.42, j < a.lives ? 0xfff8e8 : 0x1d1420).setStrokeStyle(1.5, 0x1d1420).setDepth(depth + 1);
    if (a.ink) this.img("goutte", x + h * 0.2, top + 6 * u, 0.6 * u).setDepth(depth + 2); if (a.helped) this.img("bulle", x + h * 0.22, top + 2 * u, 0.4 * u).setDepth(depth + 2);
    if (s.me) this.tag(x, top - 19 * u, this.m.words.you, { size: Math.max(9.5, 11 * u), bg: P.jaune }).setDepth(depth + 3);
    if (!s.me) this.hot(x, y - h / 2, gap, h * 1.1, down ? { aid: i } : { risk: 2, ink: i }); if (pick && (pick.ink === i || pick.aid === i)) this.aim(x, y - h * 0.62, Math.max(44 * u, gap * 1.2));
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, W = this.W, H = this.H, me = (s: number) => this.crew.get(s), mine = this.m.me, bad = ev.filter((e) => ["tache", "immobile", "cape-tombe"].includes(e.k)), fall = new Set(ev.filter((e) => e.k === "chute").map((e) => e.s)); this.step = 0;
    const slip = async (e: SceneEvent) => {
      const c = me(e.s!)!, big = e.s === mine;
      if (e.k === "cape-tombe") { const k = this.img("cape", c.x, c.y, 0.7 * u).setDepth(610); this.o.sound("papier"); await this.move(k, { x: c.x + 60 * u, y: H + 40, angle: 160 }, 620, "Sine.easeIn"); return; }
      // sa propre faute l'éclabousse, lui seul : personne ne tire
      this.burst(c.x, c.y + 26 * u, "encre", (big ? 0.7 : 0.4) * u); this.pop(c.x, c.y - 26 * u, big ? "-1" : "x", P.rouge, big ? 24 : 14); if (big) this.o.sound("rate"); await this.wait(big ? 460 : 200);
      if (fall.has(e.s)) { const f = this.agent(this.m.seats[e.s!]!, c.x, c.y + 44 * u, 66 * u, "face").setDepth(155); this.o.sound("defaite"); this.sign(e, c.x, this.deck + 34 * u, "", P.rouge); await this.move(f, { y: H * 0.695 + 90 * u, angle: 130 }, 640, "Quad.easeIn"); this.burst(c.x, H * 0.7, "encre", 0.9 * u); }
    };
    const own = bad.filter((e) => e.s === mine), rest = bad.filter((e) => e.s !== mine); for (const e of own) await slip(e); await this.each(rest, slip, 140); await this.misses(ev, me);
    await this.each(ev.filter((e) => e.k === "tient"), async (e) => { const c = me(e.s!)!; this.o.sound("touche"); this.pop(c.x, c.y - 24 * u, `+${[5, 10, 18][e.n!]}`, e.n === 2 ? P.rouge : P.jade, (e.s === mine ? 18 : 12) * u); }, 90);
    await this.each(ev.filter((e) => e.k === "cape"), async (e) => { const c = me(e.s!)!, k = this.img("cape", c.x, c.y - 70 * u, 0.8 * u).setDepth(610); this.o.sound("papier"); await this.move(k, { y: c.y }, 360, "Bounce.easeOut"); this.sign(e, c.x, c.y - 30 * u); }, 120);
    await this.each(ev.filter((e) => e.k === "souffle"), async (e) => { const a = me(e.s!)!, b = me(e.o!)!, i = this.img("bulle", a.x, a.y, 0.6 * u).setDepth(620); this.sign(e, a.x, a.y - 16 * u); await this.move(i, { x: b.x, y: b.y - 30 * u }, 460); }, 120);
    await this.each(ev.filter((e) => e.k === "encre"), async (e) => { const a = me(e.s!)!, b = me(e.o!)!; this.sign(e, a.x, a.y - 24 * u); await this.shoot(a, { x: b.x, y: b.y - 10 * u }, { ms: 380, good: false }); }, 170); await this.wait(420);
    if (ev.some((e) => e.k === "resserre")) { this.o.sound("alerte"); this.shake(10); const now = W * (0.15 + 0.088 * this.w.width), then = W * (0.15 + 0.088 * (next.world as SurvivantView).width); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const p = this.quad(-16 * u, -6 * u, 32 * u, 12 * u, P.kraft, 2).setDepth(640); p.setPosition(W / 2 + s * (then + ((now - then) * (i + 0.5)) / 2), this.deck + 6 * u); void this.move(p, { y: H + 40, angle: s * 200 }, 620 + i * 140, "Quad.easeIn"); } await this.wait(760); }
    for (const e of ev.filter((x) => x.k === "dernier")) { const c = me(e.s!)!; this.o.sound("victoire"); this.flash(P.jaune); this.aim(c.x, c.y, 70 * u); this.sign(e, c.x, c.y - 40 * u, "", P.jaune, 22 * u); await this.wait(900); }
    if (ev.some((e) => e.k === "gong" || e.k === "tous-tombes")) { this.o.sound("cloche"); this.shake(6); await this.wait(600); }
    await this.wait(200);
  }
}
/** Le premier au centre, les autres de part et d'autre. */
function arrange<T>(l: T[]): T[] { const out: T[] = []; l.forEach((x, i) => (i % 2 ? out.push(x) : out.unshift(x))); return out; }
