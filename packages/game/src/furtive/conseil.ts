import { MOVES, type ConseilView, type Thrust } from "@p2/pedagogy/client";
import { championSvg, stanceSvg, thrustSvg } from "./decor2";
import { PAPER as P } from "./paper";
import type { Art } from "./stage";
import { SecondScene, type Spot } from "./stage2";
import type { SceneEvent, SceneModel } from "./types";
type Img = Phaser.GameObjects.Image;

/** Conseil des Élites : une table en arc, des bustes au mur, et le champion du moment en grand, face à soi. */
export class CouncilScene extends SecondScene {
  private foe!: Img; private foeAt: Spot = { x: 0, y: 0 }; private foeW = 0; private hero?: Img; private heroAt: Spot = { x: 0, y: 0 };
  private get w() { return this.m.world as ConseilView; }
  protected override background() { return P.brique; }
  protected override poses() { return [{ pose: "dos" as const, team: false }]; }
  protected art(): Art { return { ...this.heads(), ...Object.fromEntries(this.w.champions.map((c) => [`champion-${c.code}`, championSvg(c.code)])), ...Object.fromEntries(["garde", "elan", "repos", "inconnu"].map((s) => [`pose-${s}`, stanceSvg(s)])), ...Object.fromEntries(MOVES.map((t) => [`botte-${t}`, thrustSvg(t)])) }; }
  private get u() { return Math.min(this.W / 390, this.H / 330, 1.9); }
  /** Des jetons pour les points d'un duel : la jauge se lit d'un coup d'œil. */
  private pips(x: number, y: number, n: number, max: number, c: string, right = false) { for (let i = 0; i < max; i++) { const px = x + (right ? -1 : 1) * i * 19 * this.u; this.quad(px - 8 * this.u, y - 8 * this.u, 16 * this.u, 16 * this.u, i < n ? c : P.encre, 2).setDepth(420); } }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, u = this.u, mine = w.me, at = mine ? Math.min(mine.at, w.champions.length - 1) : Math.min(w.champions.length - 1, Math.max(0, ...w.climbs.map((c) => c.at))), now = w.champions[at]!, pick = this.m.pick as { play?: Thrust } | null;
    // la salle : tentures, frise des champions, rayon qui tombe sur celui du moment
    for (let i = 0; i < 12; i++) this.poly([(W / 12) * i, 0, (W / 12) * (i + 0.5), 0, (W / 12) * (i + 0.5) + 6, H * 0.7, (W / 12) * i - 4, H * 0.7], "#8a1d0f"); this.rect(0, 0, W, 62 * u, P.encre); this.rect(0, 60 * u, W, 4 * u, P.jaune);
    this.poly([W / 2 - 46 * u, 64 * u, W / 2 + 46 * u, 64 * u, W / 2 + 120 * u, H * 0.72, W / 2 - 120 * u, H * 0.72], P.jaune, 0.92);
    const n = w.champions.length, gap = W / n; w.champions.forEach((c, k) => {
      const x = gap * (k + 0.5), beaten = !!mine && (mine.at > k || mine.done), cur = k === at && !beaten; this.quad(x - 25 * u, 6 * u, 50 * u, 47 * u, beaten ? P.jade : cur ? P.jaune : P.prune, 3); const i = this.img(`champion-${c.code}`, x, 32 * u, 0.235 * u).setAlpha(beaten ? 0.55 : 1); if (!cur && !beaten) i.setTint(0x6a5570);
      if (beaten) { const g = this.add.graphics().setDepth(20); g.lineStyle(5 * u, 0xfff8e8); g.beginPath(); g.moveTo(x - 11 * u, 31 * u); g.lineTo(x - 3 * u, 39 * u); g.lineTo(x + 13 * u, 21 * u); g.strokePath(); }
      const there = w.climbs.flatMap((q, s) => (q.at === k && s !== this.m.me ? [s] : [])); if (there.length) this.pack(there, x + 22 * u, 53 * u, 19 * u, 3, { depth: 60, ox: 1 }); if (c.first !== null && w.climbs.length > 1) this.img("etoile", x - 20 * u, 11 * u, 0.34 * u).setDepth(61);
    });
    this.foeAt = { x: W / 2, y: H * 0.42 }; this.foeW = Math.min(1.02 * u, (H * 0.5) / 196); this.foe = this.img(`champion-${now.code}`, this.foeAt.x, this.foeAt.y, this.foeW).setDepth(200); this.sway(this.foe, { y: `+=${3 * u}`, ms: 1300 });
    // la table du conseil, posée devant lui
    const ty = H * 0.62; this.poly([0, ty + 8 * u, W / 2, ty - 5 * u, W, ty + 8 * u, W, H, 0, H], P.encre).setDepth(300); this.poly([0, ty + 13 * u, W / 2, ty, W, ty + 13 * u, W, ty + 32 * u, W / 2, ty + 19 * u, 0, ty + 32 * u], P.prune).setDepth(301);
    this.tag(W / 2, ty + 5 * u, `${this.say(now.code)} · ${this.sub(now.subject)}`, { size: 13 * u, bg: P.blanc, max: W * 0.6 }).setDepth(430);
    if (mine && !mine.done) {
      const st = mine.stance ?? "inconnu", sx = W * 0.83, sy = H * 0.34; this.poly([sx - 34 * u, sy + 16 * u, sx - 60 * u, sy + 34 * u, sx - 20 * u, sy + 30 * u], P.blanc).setDepth(205); this.quad(sx - 37 * u, sy - 37 * u, 74 * u, 74 * u, P.blanc, 4).setDepth(206); this.img(`pose-${st}`, sx, sy - 6 * u, 0.78 * u).setDepth(207); this.text(sx, sy + 28 * u, this.say(st), 11 * u, P.encre, { w: 68 * u }).setDepth(208);
      this.pips(16 * u, ty + 30 * u, mine.mine, now.goal, P.jaune); this.pips(W - 16 * u, ty + 30 * u, mine.his, w.goal, P.rouge, true);
      this.heroAt = { x: W * 0.15, y: ty - 26 * u }; const s = this.m.seats[this.m.me!]!; this.hero = this.agent(s, W * 0.15, ty + 20 * u, 96 * u).setDepth(299); if (mine.set) this.img("etoile", W * 0.15 + 24 * u, ty - 68 * u, 0.55 * u).setDepth(305);
      MOVES.forEach((t, k) => { const x = W * (0.5 + (k - 1) * 0.32), y = H - 34 * u, on = pick?.play === t, stale = now.code === "miroir" && mine.last === t; this.quad(x - 57 * u, y - 26 * u, 114 * u, 53 * u, on ? P.blanc : [P.rouge, P.jaune, P.jade][k]!, 4, stale ? 0.5 : 1).setDepth(400); this.img(`botte-${t}`, x - 31 * u, y, 0.68 * u).setDepth(401); this.text(x + 22 * u, y, this.say(t), 12.5 * u, on || k === 1 ? P.encre : P.blanc, { w: 62 * u }).setDepth(402); if (on) this.quad(x - 57 * u, y + 22 * u, 114 * u, 6 * u, P.rouge).setDepth(403); this.hot(x, y, W * 0.32, 60 * u, { play: t }); });
    } else this.pack(w.climbs.map((c, i) => ({ c, i })).sort((a, b) => b.c.at - a.c.at || b.c.points - a.c.points).map((x) => x.i), W / 2, H - 38 * u, 40 * u, this.big ? 14 : 9, { depth: 420 });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const u = this.u, W = this.W, H = this.H, me = this.m.me, ty = H * 0.62, mine = ev.filter((e) => e.s === me), f = this.foeAt, h = this.heroAt; void next;
    const strike = async (icon: string, hit: boolean) => { const i = this.img(`botte-${icon}`, h.x + 20 * u, h.y, 0.9 * u).setDepth(620); if (this.hero) this.tweens.add({ targets: this.hero, x: this.hero.x + 20 * u, duration: 120, yoyo: true }); this.o.sound("tir"); await this.move(i, { x: f.x - (hit ? 0 : 56 * u), y: f.y, angle: hit ? 25 : 0 }, 260, "Quad.easeIn"); return i; };
    for (const e of mine) {
      if (e.k === "rate") { this.o.sound("rate"); this.pop(h.x, h.y - 24 * u, "x", P.rouge, 26); await this.wait(560); }
      else if (e.k === "patience") { this.o.sound("papier"); const i = this.img("botte-patience", h.x, h.y, 0.5 * u).setDepth(620); await this.move(i, { x: h.x + 46 * u, scale: (1.15 * u) / this.res }, 260, "Back.easeOut"); this.img("etoile", h.x + 24 * u, ty - 68 * u, 0.55 * u).setDepth(630); await this.wait(360); }
      else if (e.k === "botte" || e.k === "contre") {
        if (e.k === "contre") { const p = this.img("pose-elan", f.x, f.y, 0.9 * u).setDepth(610); await this.move(p, { x: h.x + 60 * u, y: h.y }, 240, "Quad.easeIn"); this.o.sound("ressort"); await this.move(p, { x: f.x, y: f.y, angle: 180 }, 220, "Quad.easeIn"); p.destroy(); } else await strike(e.n! > 1 ? "force" : "finesse", true);
        this.o.sound("tampon"); this.shake(4 + e.n! * 3); this.tweens.killTweensOf(this.foe); this.tweens.add({ targets: this.foe, angle: 7, x: f.x + 14 * u, duration: 90, yoyo: true, repeat: 1 }); this.pop(f.x, f.y - 26 * u, `+${e.n}`, P.jade, 32 * u); await this.wait(620);
      } else if (e.k === "pare" || e.k === "copie") { const i = await strike("finesse", false); this.o.sound("ressort"); const s = this.img(e.k === "pare" ? "pose-garde" : "botte-finesse", f.x - 40 * u, f.y, 0.95 * u).setDepth(630); if (e.k === "copie") s.setFlipX(true); await this.move(i, { x: h.x + 30 * u, y: H + 40, angle: -200 }, 420); await this.wait(240); }
      else if (e.k === "champion") { this.o.sound("alerte"); this.tweens.killTweensOf(this.foe); await this.move(this.foe, { scale: this.foe.scale * 1.12, y: f.y + 12 * u }, 170, "Quad.easeIn"); this.flash(P.rouge); this.shake(8); this.pop(W * 0.82, ty + 4 * u, `+${e.n}`, P.rouge, 26 * u); await this.move(this.foe, { scale: this.foe.scale / 1.12, y: f.y }, 220); await this.wait(320); }
      else if (e.k === "repousse") { this.o.sound("defaite"); if (this.hero) await this.move(this.hero, { x: -60 * u }, 420, "Quad.easeIn"); await this.wait(280); }
      else if (e.k === "battu") { this.o.sound("victoire"); this.flash(P.jaune); this.tweens.killTweensOf(this.foe); await this.move(this.foe, { y: H + 80 * u, angle: 24 }, 620, "Back.easeIn"); this.shake(9); await this.wait(240); }
      else if (e.k === "sommet") { this.o.sound("victoire"); for (let i = 0; i < 12; i++) { const s = this.img("etoile", W / 2, H * 0.42, 0.5 * u).setDepth(700); void this.move(s, { x: W / 2 + Math.cos(i * 0.52) * W * 0.46, y: H * 0.42 + Math.sin(i * 0.52) * H * 0.36, angle: 200 }, 760, "Cubic.easeOut"); } await this.wait(860); }
    }
    // les autres : on voit qui passe au champion suivant
    const rest = ev.filter((e) => e.s !== me && e.k === "battu"); await this.each(rest, async (e) => { const x = (W / this.w.champions.length) * (e.t! + 0.5); this.o.sound("indice"); this.sign(e, x, 58 * u); }, 140); await this.wait(rest.length ? 420 : 160);
  }
}
