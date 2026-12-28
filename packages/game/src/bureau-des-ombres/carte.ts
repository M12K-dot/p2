import { ombres } from "@p2/pedagogy/client";
import { SEAL, proofSvg, spotSvg } from "./decor2";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

/** La Course aux preuves : dix lieux, les rues entre eux, les deux agences qui se croisent. */
export class CarteScene extends OmbreScene {
  private man = new Map<number, { x: number; y: number; h: number }>();
  private get w() { return this.m.world as ombres.CourseView; }
  protected override teamed() { return true; }
  protected art(): Art { return { ...Object.fromEntries(ombres.SPOTS.map((_, i) => [`coin-${i}`, spotSvg(i)])), ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`preuve-${i}`, proofSvg(i)])), cachet: SEAL }; }
  private get head() { return this.big ? 58 : 44; }
  private at(i: number) { const [x, y] = ombres.SPOTS[i]!, h = this.H - this.head; return { x: this.W * (0.02 + (x / 100) * 0.96), y: this.head + 6 + (y / 100) * (h - 14) * 0.94 }; }
  private rack(color: string, side: 0 | 1) {
    const s = this.w.sides[side]!, W = this.W, half = W / 2, x0 = side ? half + 2 : 0, n = 5, gap = (half - (this.big ? 74 : 46)) / n, k = (this.head - 16) / 60;
    this.rect(x0, 0, half - 2, this.head - 4, color).setDepth(300); this.text(side ? W - (this.big ? 32 : 20) : this.big ? 32 : 20, this.head / 2 - 2, String(s.score), this.big ? 28 : 20, I.pale, { type: true }).setDepth(301);
    s.held.forEach((c, i) => { const x = (side ? half + 8 : this.big ? 68 : 42) + (i + 0.5) * gap; this.rect(x - gap / 2 + 2, 5, gap - 4, this.head - 14, c ? I.pale : I.noir, c ? 1 : 0.45).setDepth(301); this.img(`preuve-${i}`, x, this.head / 2 - 2, k * 0.86).setDepth(302).setAlpha(c ? 1 : 0.35); if (c > 1) this.text(x + gap / 2 - 5, this.head - 14, String(c), this.big ? 13 : 10, I.rouge, { weight: 900 }).setDepth(303); });
  }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, here0 = w.at ?? -1, pick = this.m.pick as { go?: number; seal?: boolean } | null, near = new Set([here0, ...w.exits]), u = Math.min(this.big ? 1.25 : 0.66, (H - this.head) / 400);
    this.rect(0, 0, W, H, I.brume); this.poly([0, H * 0.7, W * 0.24, H * 0.92, W * 0.52, H * 0.93, W * 0.72, H * 0.96, W * 0.95, H * 0.8, W, H * 0.62, W, H, 0, H], I.petrole); this.room({ alpha: 0.13, light: I.pale });
    for (const [a, b] of ombres.ROADS) { const p = this.at(a), q = this.at(b), hot = (a === here0 && near.has(b)) || (b === here0 && near.has(a)); this.line(p.x, p.y, q.x, q.y, I.noir, this.big ? 13 : 8, 0.85); this.line(p.x, p.y, q.x, q.y, hot ? I.lampe : I.brouillard, this.big ? 5 : 3); }
    if (pick?.go !== undefined && pick.go !== here0) { const a = this.at(here0), b = this.at(pick.go); this.thread([a, b], 150, 4); }
    this.man.clear(); const here = new Map<number, number[]>(); w.agents.forEach((a, i) => here.set(a.at, [...(here.get(a.at) ?? []), i]));
    w.spots.forEach((s, i) => {
      const p = this.at(i), aim = pick?.go === i, foe = s.shut !== null; if (aim) this.spot(p.x, p.y, 38 * u, 90); this.img(`coin-${i}`, p.x, p.y, u).setDepth(100).setAlpha(near.has(i) || !this.m.can ? 1 : 0.62);
      this.plate(p.x, p.y + 40 * u, this.m.words.spots[i]!, { size: this.big ? 12.5 : 9, bg: aim ? I.lampe : foe ? (s.shut ? "#3a4a70" : I.sang) : I.noir, fg: aim ? I.noir : I.pale }).setDepth(101);
      const st = (s.stock ?? []).slice(0, 4), ps = this.big ? 27 : 17; st.forEach((kind, k) => { const x = p.x + (k - (st.length - 1) / 2) * (ps + 2); this.add.rectangle(x, p.y - 42 * u, ps, ps, 0xe8eee0).setStrokeStyle(1.5, 0x081012).setDepth(120); this.img(`preuve-${kind}`, x, p.y - 42 * u, (ps * 0.92) / 60).setDepth(121); });
      if (s.stock === null) this.plate(p.x, p.y - 40 * u, "?", { size: this.big ? 14 : 10, bg: I.nuit }).setDepth(120); if (foe) this.img("cachet", p.x - 34 * u, p.y - 20 * u, u * 0.9).setDepth(121);
      const list = here.get(i) ?? []; list.forEach((q, k) => { const h = (this.big ? 62 : 36) * (list.length > 4 ? 0.8 : 1), x = p.x + (k - (list.length - 1) / 2) * h * 0.56, y = p.y + 34 * u, me = q === this.m.me; if (me) this.spot(x, y - h * 0.5, h * 0.44, 129); this.person(this.m.seats[q]!, x, y, h).setDepth(130 + k); this.man.set(q, { x, y, h }); });
      if (near.has(i)) this.hot({ x: p.x - 46 * u, y: p.y - 42 * u, w: 92 * u, h: 92 * u }, { go: i });
    });
    this.rack(I.sang, 0); this.rack("#3a4a70", 1);
  }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const walk = ev.filter((e) => e.k === "marche"), now = new Map<number, { x: number; y: number }>();
    if (walk.length) { this.o.sound("pas"); await Promise.all(walk.map(async (e, k) => { const a = this.man.get(e.s!), b = this.at(e.t!); if (!a) return; const x = b.x + ((k % 3) - 1) * a.h * 0.4, y = b.y + (this.big ? 26 : 16), c = this.person(this.m.seats[e.s!]!, a.x, a.y, a.h).setDepth(500 + k); now.set(e.s!, { x, y }); await this.move(c, { x, y }, 620, "Sine.easeInOut"); })); }
    const spot = (e: OmbreEvent) => now.get(e.s!) ?? this.man.get(e.s!) ?? this.at(e.t!);
    for (const e of ev) {
      const p = e.t !== undefined && e.t < 10 ? this.at(e.t) : null, mine = e.s === this.m.me;
      if (e.k === "preuve") { const q = spot(e), side = this.m.seats[e.s!]!.team, c = this.img(`preuve-${e.n}`, q.x, q.y - 30, this.big ? 0.9 : 0.6).setDepth(840); this.o.sound("punaise"); if (!mine) this.say(q.x, q.y - 66, this.m.seats[e.s!]!.short, { bg: I.noir, fg: I.pale, size: this.big ? 14 : 11 }); await this.move(c, { y: q.y - 60 }, 160); await this.move(c, { x: this.W * (side ? 0.75 : 0.25), y: this.head / 2, alpha: 0.4 }, 330, "Cubic.easeIn"); c.destroy(); }
      if (e.k === "serie") { this.o.sound("victoire"); this.say(this.W * (e.t ? 0.75 : 0.25), this.head + 26, this.m.words.agencies[e.t as 0 | 1], { bg: I.lampe, size: 17 }); await this.wait(700); }
      if (e.k === "scelles" && p) { this.o.sound("marteau"); const st = this.img("cachet", p.x, p.y, 2.6).setDepth(850); await this.move(st, { scale: 1.3 / this.res }, 190, "Quad.easeIn"); this.shake(4); await this.wait(260); }
      if (mine && (e.k === "deja-vide" || e.k === "sous-scelles")) { this.o.sound("faux"); const q = spot(e); this.img("croix", q.x, q.y - 26, 0.8).setDepth(850); await this.wait(440); }
      if (e.k === "nouvelle-preuve" && p) { this.o.sound("papier"); const c = this.add.rectangle(p.x, p.y - 90, 13, 16, 0xe8eee0).setDepth(840); await this.move(c, { y: p.y - 30 }, 200); }
    }
    await this.wait(220);
  }
}
