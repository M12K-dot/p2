import type { InventionsView } from "@p2/pedagogy/client";
import { M, b, beams, c, g, gear, hach, svg, t } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import { TEAMS, type SceneEvent } from "./types";

const MECH = ["levier", "engrenage", "vapeur"] as const satisfies readonly Objet[];
/** Le châssis d'une machine, tourné vers la droite. Les trois mécanismes se posent dessus. */
const hull = (color: string) => svg(200, 130, b("M16 60H150L186 84 178 104H16Z", color) + b("M30 60V34H108V60Z", M.fonte) + b("M150 60 170 44V74Z", M.cendre) + hach(28, 96, 14, 0, 22, -86, 8, "#ffffff55") + t("M16 82H182", M.basalte, 3) + [30, 60, 90, 120, 150].map((x) => c(x, 72, 3, M.soufre, 0)).join("") + gear(46, 106, 21, 10, M.fonte, { hub: M.soufre }) + gear(100, 106, 21, 10, M.fonte, { hub: M.soufre }) + gear(150, 108, 18, 9, M.fonte, { hub: M.soufre }) + g(40, 54, 96, 54, 4) + b("M38 24H50V34H38ZM88 18H98V34H88Z", M.cuivre));
/** La Guerre des inventions : deux machines face à face, qui grandissent sous les coups de marteau. */
export class DuelScene extends SparkScene {
  private get w() { return this.m.world as InventionsView; }
  private rig: { x: number; y: number; parts: Phaser.GameObjects.Container; mechs: { x: number; y: number }[] }[] = [];
  protected needs() { return [...MECH, "blindage"] as const; }
  protected override own() { return { "chassis-0": hull(TEAMS[0]), "chassis-1": hull(TEAMS[1]), ...Object.fromEntries(["duel", "atelier"].map((k) => { const x = beams(this.m.words[k] ?? k, { u: 9, fill: k === "duel" ? M.cinabre : M.soufre, rivet: k === "duel" ? M.soufre : M.cuivre }); return [`mot-${k}`, svg(Math.ceil(x.w), Math.ceil(x.h), x.body)]; })) }; }
  protected override poses(): Pose[] { return [{ kind: "marteau", tool: "marteau", team: true }]; }
  protected override sky() { return this.w.duel ? "#e8b48a" : "#cfe0d2"; }
  private get mine() { const i = this.m.me; return i === null ? null : this.m.seats[i]!.team; }
  protected draw() {
    const w = this.w, { W, H } = this, pads = H * (this.big ? 0.27 : 0.3), ground = H - pads - 10, pick = this.m.pick as { monter?: number; lancer?: number; parer?: boolean } | null;
    if (w.duel) { const q = this.add.graphics(); q.fillStyle(0xf3cf3c, 0.5); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; q.fillTriangle(W / 2, ground - H * 0.2, W / 2 + Math.cos(a) * W, ground - H * 0.2 + Math.sin(a) * W, W / 2 + Math.cos(a + 0.2) * W, ground - H * 0.2 + Math.sin(a + 0.2) * W); } }
    this.poly([-4, ground - H * 0.1, W * 0.16, ground - H * 0.24, W * 0.36, ground - H * 0.08, W * 0.62, ground - H * 0.2, W * 0.86, ground - H * 0.09, W + 4, ground - H * 0.22, W + 4, ground + 8, -4, ground + 8], M.vert, { line: 3 }); this.stratum(ground - 2, M.argile, 6, { amp: 3, cut: M.terre });
    const word = this.add.image(W / 2, H * (this.big ? 0.24 : 0.27), `mot-${w.duel ? "duel" : "atelier"}`); word.setScale(Math.min((W * 0.5) / word.width, (H * 0.16) / word.height)); if (w.duel) this.loop(word, { angle: { from: -2, to: 2 } }, 500);
    // son équipe est toujours à gauche : on lit sa machine d'abord
    const left = this.mine ?? 0, mw = Math.min(W * 0.44, H * 0.8, 380), u = mw / 200;
    this.rig = []; for (const side of [0, 1]) {
      const team = side ? 1 - left : left, m = w.machines[team]!, dir = side ? -1 : 1, x = side ? W - 8 - mw : 8, y = ground + 8 - 128 * u, box = this.add.container(x + mw / 2, y + 65 * u).setDepth(80), chassis = this.add.image(0, 0, `chassis-${team}`).setScale((dir * u) / this.res, u / this.res); box.add(chassis);
      const mechs = MECH.map((k, i) => { const lv = m.levels[i]!, z = 46 + lv * 4, lx = dir * [-52, -10, 40][i]! * u, ly = ([-31, -31, -5][i]! - z * 0.42) * u, img = this.thing(k, lx, ly, z * u); img.setScale(img.scaleX * dir, img.scaleY); if (!lv) img.setAlpha(0.42); box.add(img); return { x: x + mw / 2 + lx, y: y + 65 * u + ly }; });
      if (!this.o.reduced) this.tweens.add({ targets: box, y: box.y + 2.5, duration: 500 + side * 90, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      const bw = W * 0.45, bx = side ? W - bw - 6 : 6, bh = this.big ? 26 : 19; this.gauge(bx, 7, bw, bh, m.hull / w.hullMax, TEAMS[team]!, 10); this.text(bx + bw / 2, 7 + bh / 2, String(m.hull), this.big ? 16 : 12.500, M.craie, { weight: 850 });
      MECH.forEach((k, i) => { const cw = bw / 3, cx = bx + cw * i, cy = 7 + bh + (this.big ? 22 : 15), s = this.big ? 30 : 20; this.thing(k, cx + s * 0.6, cy, s); this.gauge(cx + s * 1.2, cy - 5, cw - s * 1.35, 10, m.levels[i]! / w.levelMax, M.soufre, w.levelMax); });
      const list = this.m.seats.filter((s) => s.team === team); this.line(list, ground + 16, this.big ? 80 : 50, { from: side ? W * 0.52 : 2, to: side ? W - 2 : W * 0.48, max: this.big ? 7 : 4, pose: { kind: "marteau", team: true } }); this.rig[team] = { x: x + mw / 2, y: y + 60 * u, parts: box, mechs };
    }
    const list = [...MECH.map((k, i) => ({ k: k as Objet, choice: w.duel ? { lancer: i } : { monter: i }, on: (w.duel ? pick?.lancer : pick?.monter) === i, sub: w.mechs[i]!.subject, count: w.duel ? (w.force ? String(w.force[i]) : undefined) : "+" })), ...(w.duel ? [{ k: "blindage" as Objet, choice: { parer: true }, on: !!pick?.parer, sub: w.shield.subject, count: undefined }] : [])];
    const gap = 8, pw = Math.min(200, (W - gap * (list.length + 1)) / list.length), x0 = (W - pw * list.length - gap * (list.length - 1)) / 2;
    list.forEach((x, i) => this.slab(x0 + i * (pw + gap), H - pads + 10, pw, pads - 18, { icon: x.k, label: this.m.subjects[x.sub] ?? x.sub, count: x.count, on: x.on, choice: x.choice, friends: this.mates((q) => (w.duel ? ("parer" in x.choice ? q.parer === true : q.lancer === i) : q.monter === i)) }));
  }
  protected async tell(ev: SceneEvent[]) {
    const team = (s?: number) => this.m.seats[s ?? 0]!.team;
    await this.cascade(ev.filter((e) => ["monte", "arme", "blinde", "grippe"].includes(e.k)), async (e) => { this.hop(e.s); if (e.k === "grippe") { this.miss(e.s); return; } const r = this.rig[team(e.s)]!, z = e.t === 3 ? r : r.mechs[e.t!]!; this.o.sound("marteau"); await this.toss(e.t === 3 ? "blindage" : MECH[e.t!]!, this.from(e.s), z, 24, 300); this.sparks(z.x, z.y, 7); }, 110);
    for (const e of ev) if (e.k === "niveau") { const z = this.rig[e.o!]!.mechs[e.t!]!; this.o.sound("roue"); this.pop(z.x, z.y - 18, `${e.n}`, M.soufre, 20); this.sparks(z.x, z.y, 14); await this.wait(180); }
    const shots = ev.filter((e) => e.k === "lance"); if (shots.length) {
      this.o.sound("vapeur"); const mid = { x: this.W / 2, y: this.rig[0]!.y - 20 }, flying = shots.map((e) => { const r = this.rig[e.o!]!, z = r.mechs[e.t!]!, img = this.thing(MECH[e.t!]!, z.x, z.y, 60).setDepth(730); return { e, img, r }; });
      await Promise.all(flying.map(({ img, r }) => this.move(img, { x: mid.x + (r.x < mid.x ? -34 : 34), y: mid.y, scale: img.scale * 1.7, angle: r.x < mid.x ? 14 : -14 }, 460, "Back.easeIn"))); this.o.sound("casse"); this.shake(12); this.sparks(mid.x, mid.y, 26); this.veil(M.craie, 0.6);
      const win = ev.find((e) => e.k === "domine"); await this.wait(320); for (const f of flying) if (win && f.e.o !== win.o) void this.move(f.img, { y: this.H + 60, angle: 200, alpha: 0.3 }, 420, "Quad.easeIn"); else void this.move(f.img, { x: this.rig[1 - f.e.o!]!.x, y: this.rig[1 - f.e.o!]!.y, alpha: 0.2 }, 320, "Quad.easeIn"); await this.wait(330);
    }
    for (const e of ev) if (e.k === "choc") { const r = this.rig[e.o!]!, d = r.x < this.W / 2 ? -1 : 1; this.o.sound("pierre"); this.pop(r.x, r.y - 40, `-${e.n}`, M.cinabre, 24); this.sparks(r.x, r.y, 18, M.cuivre); this.shake(9); await this.move(r.parts, { x: r.x + d * 14 }, 90, "Quad.easeOut"); await this.move(r.parts, { x: r.x }, 240, "Bounce.easeOut"); }
    if (ev.some((e) => e.k === "duel")) { this.o.sound("cloche"); this.veil("#e8b48a", 0.9, 500); await this.wait(260); }
    await this.wait(460);
  }
}
