import type { domaine } from "@p2/pedagogy/client";
import { arbre, boule, puits, type Signe } from "./decor";
import { C, MATS, disc, stroke, type Iso } from "./iso";
import { DuskScene } from "./stage";
import type { SceneEvent } from "./types";

export const MALLE = ["corde", "lampe", "vivres"] as const satisfies readonly Signe[];
type Pick = { passer?: "outil" | "mains"; fouiller?: number };
/** Chaque obstacle est une petite maquette posée sur la même motte de terre. */
function obstacle(g: Iso, kind: number) {
  const { ink } = g;
  switch (kind) {
    case 0: puits(g, 1.5, 1.4, 0, 1.25); break;
    case 1: g.box(0.5, 0.3, 0, 2, 1.7, 1, MATS.pierre); g.roof(0.5, 0.3, 1, 2, 1.7, 0.7, MATS.tuile); g.arch(0, 1, 2, 0, 1, 0.92, C.encre); g.stairs(1.1, 2, -0.02, 0.8, 0.5, 0.2, 3, MATS.creme); break;
    case 2: g.top(1.05, 0, 0.01, 0.9, 3, C.encre); g.right(1.05, 0, -0.35, 3, 0.36, MATS.terre[2]); g.box(0.86, 0.5, 0, 0.12, 0.12, 0.7, MATS.bois); g.box(2.02, 0.5, 0, 0.12, 0.12, 0.7, MATS.bois); { const a = g.at(0.92, 0.56, 0.65), b = g.at(2.08, 0.56, 0.65); stroke(ink, [a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2 + g.u * 0.2, b.x, b.y], g.u * 0.05, C.or); } for (let i = 0; i < 4; i++) g.box(1.08 + i * 0.22, 1.5, 0.02 - (i === 1 || i === 2 ? 0.06 : 0), 0.16, 0.7, 0.06, MATS.bois); break;
    case 3: for (let i = 0; i < 6; i++) { const p = g.at(1.5, 1.2, 0), r = g.u * (1.75 - i * 0.02); if (!i) { ink.poly(disc(p.x, p.y + g.u * 0.3, r, r * 0.95, 20, Math.PI, Math.PI * 2), MATS.haie[1]); ink.poly([p.x, p.y + g.u * 0.3, ...disc(p.x, p.y + g.u * 0.3, r, r * 0.95, 10, -Math.PI / 2, 0)], MATS.haie[2]); } } { const p = g.at(1.5, 1.2, 0); ink.poly(disc(p.x, p.y + g.u * 0.34, g.u * 0.95, g.u * 0.95, 16, Math.PI, Math.PI * 2), MATS.pierre[1]); ink.poly(disc(p.x, p.y + g.u * 0.34, g.u * 0.72, g.u * 0.74, 16, Math.PI, Math.PI * 2), C.encre); } boule(g, 2.7, 0.4, 0.2, 0.3, MATS.rose); break;
    case 4: g.drum(1.5, 1.4, 0, 0.8, 2.1, MATS.creme); { const p = g.at(1.5, 1.4, 2.1), r = 0.8 * g.u * 1.18; ink.poly([p.x - r * 1.15, p.y, ...disc(p.x, p.y, r * 1.15, r * 0.58, 12, Math.PI, 0), p.x, p.y - g.u * 1.1], MATS.lilas[1]); ink.poly([p.x, p.y + r * 0.58, p.x + r * 0.8, p.y + r * 0.4, p.x + r * 1.15, p.y, p.x, p.y - g.u * 1.1], MATS.lilas[2]); ink.poly([p.x - r * 1.15, p.y, p.x - r * 0.8, p.y + r * 0.4, p.x, p.y + r * 0.58, p.x, p.y - g.u * 1.1], MATS.lilas[1]); const q = g.at(1.5, 1.4, 1.35); ink.poly([q.x - g.u * 0.36, q.y + g.u * 0.62, q.x - g.u * 0.08, q.y + g.u * 0.68, q.x - g.u * 0.08, q.y + g.u * 0.1, q.x - g.u * 0.36, q.y + g.u * 0.04], C.lueur); } break;
    default: g.drum(1.5, 1.4, 0, 1.15, 0.7, MATS.pierre); { const p = g.at(1.5, 1.4, 0.7), r = 1.0 * g.u * 1.18; ink.poly(disc(p.x, p.y, r, r / 2), MATS.eau[2]); ink.poly(disc(p.x - r * 0.1, p.y + r * 0.08, r * 0.8, r * 0.36), MATS.eau[1]); stroke(ink, [p.x - r * 0.4, p.y, p.x + r * 0.1, p.y], g.u * 0.05, MATS.eau[0]); } break;
  }
}
/** Les Ressources limitées : l'obstacle du moment, la malle ouverte, trois coins à fouiller. */
export class ExpeditionScene extends DuskScene {
  private get w() { return this.m.world as domaine.RessourcesDomaineView; }
  private g() { const foot = this.px(92, 128), u = Math.min((this.H - foot - this.px(30, 44)) / 5.35, this.W / this.px(8.2, 11)); return { u, foot, ox: this.W / 2, oy: this.H - foot - u * 3.45 }; }
  private coin(k: number) { const { foot } = this.g(), x = [this.W * 0.115, this.W * 0.885, this.W * 0.885][k]!, y = [0.44, 0.24, 0.6][k]!; return { x, y: this.px(28, 40) + (this.H - foot - this.px(28, 40)) * y }; }
  private malle(k: number) { const s = this.px(58, 96); return { x: this.W - this.px(16, 60) - s * (2.5 - k), y: this.H - this.px(38, 54) }; }
  protected draw() {
    const w = this.w, { u, foot, ox, oy } = this.g(), pick = this.m.pick as Pick | null, now = w.stages[w.now]!;
    this.fond((ink) => {
      this.ciel(ink, w.hungry ? "soir" : "aube", this.H - foot * 0.7, {}); const y = this.H - foot * 1.25;
      for (let i = 0; i < 3; i++) { const pts = [0, y - u * (0.9 - i * 0.35)]; for (let k = 0; k <= 8; k++) pts.push((this.W * k) / 8, y - u * (0.9 - i * 0.35) - ((k * 37 + i * 23) % 5) * u * 0.16); pts.push(this.W, this.H, 0, this.H); ink.poly(pts, [MATS.lilas[0], MATS.lilas[1], MATS.haie[1]][i]!, i === 0 ? 0.7 : 1); }
      ink.poly([0, this.H - foot, this.W, this.H - foot, this.W, this.H, 0, this.H], C.prune); ink.poly([0, this.H - foot, this.W, this.H - foot, this.W, this.H - foot + 6, 0, this.H - foot + 6], MATS.bois[1]);
      const g = this.iso(ink, u, ox, oy); g.box(-0.2, -0.2, -0.34, 3.4, 3.4, 0.34, MATS.terre); g.box(-0.2, -0.2, -0.12, 3.4, 3.4, 0.12, MATS.herbe); arbre(g, 0.15, 0.2, 0, 0.8, 3); boule(g, 0.1, 2.9, 0.14, 0.24, MATS.haie); obstacle(g, now.kind);
    });
    const at = { x: ox, y: oy + u * 1.4 }, act = pick?.passer;
    if (act) this.rond(at.x, oy + u * 1.75, u * 2.1, true, u * 1.05)?.setDepth(5); this.hot(at.x, at.y - u * 0.4, u * 3.4, u * 3, { passer: act === "outil" ? "mains" : w.chest[now.tool]! >= 0.05 ? "outil" : "mains" });
    if (act) { const q = this.signe(act === "outil" ? MALLE[now.tool]! : "main", ox - u * 1.2, oy + u * 0.15, this.px(34, 54)).setDepth(300); this.loop(q, { y: q.y - 7 }, 600); }
    this.crans(ox - u * 1.5, this.H - foot - this.px(12, 16), u * 3, this.px(10, 14), now.done / now.need, C.menthe, Math.round(now.need)).setDepth(80);
    this.etiq(ox, this.H - foot - this.px(24, 34), this.sujet(now.subject), { size: this.px(11.5, 15), bg: act ? C.or : C.papier, max: u * 3 }).setDepth(81);
    // la file des obstacles, en haut
    const n = w.stages.length, gap = Math.min(this.px(46, 74), (this.W - 30) / n); w.stages.forEach((x, i) => { const px = this.W / 2 + (i - (n - 1) / 2) * gap, py = this.px(16, 24), q = this.add.graphics().setDepth(80); q.fillStyle(i < w.now ? 0x3fb39a : i === w.now ? 0xef5b4c : 0x4a3570); q.fillCircle(px, py, this.px(11, 16)); if (i < n - 1) { q.fillStyle(i < w.now ? 0x3fb39a : 0x4a3570); q.fillRect(px + this.px(11, 16), py - 2, gap - this.px(22, 32), 4); } this.signe(MALLE[x.tool]!, px, py, this.px(15, 22), i < w.now || i > w.now ? C.papier : C.encre, C.or).setDepth(82); });
    // trois coins à fouiller
    MALLE.forEach((k, i) => { const p = this.coin(i), left = now.left[i]!, on = pick?.fouiller === i, s = this.px(40, 66); this.sprite(p.x, p.y, [-s, -s * 0.9, s, s * 0.7], (ink) => { const g = this.iso(ink, s * 0.6, 0, 0); boule(g, -0.35, 0.35, 0.25, 0.5, left > 0.05 ? MATS.haie : MATS.pierre); boule(g, 0.4, -0.3, 0.2, 0.42, left > 0.05 ? MATS.haie : MATS.pierre); }).setDepth(40); this.signe(k, p.x, p.y - s * 0.2, s * 0.85).setAlpha(left > 0.05 ? 1 : 0.3).setDepth(44); if (left > 0.05) { this.rond(p.x, p.y + s * 0.2, s * 0.75, on)?.setDepth(38); this.points(p.x, p.y + s * 0.42, 4, left, this.px(3, 4.6)).setDepth(45); this.etiq(p.x, p.y + s * 0.42 + this.px(13, 19), this.sujet(w.search[i]!.subject), { size: this.px(10, 13.5), plain: true, max: this.W * 0.21, bg: on ? C.or : C.papier }).setDepth(46); this.hot(p.x, p.y, s * 1.6, s * 1.7, { fouiller: i }); } this.amis((c) => c.fouiller === i, p.x - s * 0.5, p.y + s * 0.3); });
    // la malle, ouverte devant nous
    const a = this.malle(0), b = this.malle(2), pad = this.px(30, 50); this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { const l = a.x - pad, r = b.x + pad, t = this.H - foot + this.px(12, 16), d = this.H - 6; ink.poly([l - 6, t - 6, r + 6, t - 6, r, t + 4, l, t + 4], MATS.bois[0]); ink.poly([l, t + 4, r, t + 4, r, d, l, d], C.encre); ink.poly([l, d - this.px(20, 28), r, d - this.px(20, 28), r, d, l, d], MATS.bois[1]); ink.poly([(l + r) / 2, d - this.px(20, 28), r, d - this.px(20, 28), r, d, (l + r) / 2, d], MATS.bois[2]); ink.poly([(l + r) / 2 - 9, d - this.px(24, 34), (l + r) / 2 + 9, d - this.px(24, 34), (l + r) / 2 + 9, d - this.px(8, 12), (l + r) / 2 - 9, d - this.px(8, 12)], MATS.or[0]); }).setDepth(70);
    MALLE.forEach((k, i) => { const p = this.malle(i), v = w.chest[i]!, low = v < (i === 2 ? w.meal : 0.6); const q = this.signe(k, p.x - this.px(12, 18), p.y - this.px(6, 10), this.px(31, 48)).setAlpha(v > 0.04 ? 1 : 0.3).setDepth(75); if (low && v > 0.04) this.loop(q, { alpha: 0.45 }, 420); this.text(p.x + this.px(17, 27), p.y - this.px(4, 8), String(Math.round(v * 10) / 10).replace(".", ","), this.px(14, 21), low ? C.or : C.papier, { weight: 850 }).setDepth(76); });
    this.rang(this.m.seats, this.H - this.px(10, 14), this.px(64, 92), { from: this.px(6, 40), to: a.x - pad - 8, depth: 120, gap: 0.4 });
  }
  protected async tell(ev: SceneEvent[]) {
    const { u, ox, oy } = this.g(), z = { x: ox, y: oy + u * 0.7 };
    await this.cascade(ev.filter((e) => ["trouve", "outil", "mains"].includes(e.k)), async (e) => {
      const a = this.de(e.s); this.hop(e.s);
      if (e.k === "trouve") { const p = this.coin(e.t!); this.o.sound("papier"); await this.lance(MALLE[e.t!]!, p, this.malle(e.t!), this.px(30, 46), 520); this.eclats(this.malle(e.t!).x, this.malle(e.t!).y - 10, 7, C.menthe); }
      else { const tool = e.k === "outil"; this.o.sound(tool ? "cle" : "terre"); await this.lance(tool ? MALLE[e.n!]! : "main", tool ? this.malle(e.n!) : { x: a.x, y: a.y - a.h }, z, this.px(30, 48), 440); this.eclats(z.x, z.y, tool ? 14 : 7); }
    }, 130);
    if (ev.some((e) => e.k === "franchi")) { this.o.sound("porte"); this.voile(C.papier, 0.7, 520); this.eclats(z.x, z.y, 28); await this.wait(420); }
    const r = ev.find((e) => e.k === "repas" || e.k === "faim"); if (r) { const p = this.malle(2); this.o.sound(r.k === "repas" ? "bois" : "vent"); if (r.k === "repas") { await this.lance("vivres", p, { x: this.W * 0.25, y: this.H - this.px(60, 90) }, this.px(28, 44), 440); this.pop(p.x, p.y - 30, `-${String(Math.round(r.n! * 10) / 10).replace(".", ",")}`, C.or, this.px(12, 16)); } else this.pop(p.x, p.y - 30, "0", C.corail); }
    await this.wait(460);
  }
}
