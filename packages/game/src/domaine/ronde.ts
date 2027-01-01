import type { domaine } from "@p2/pedagogy/client";
import { arbre, boule, fenetre, haie, puits, reverbere, veilleur, type Signe } from "./decor";
import { C, MATS, disc, type Iso } from "./iso";
import { DuskScene } from "./stage";
import type { SceneEvent } from "./types";

export const METIERS = ["eclaireur", "serrurier", "guetteur", "porteur"] as const satisfies readonly Signe[];
type Pick = { tache?: number; talent?: true };
/** Les quatre lieux de la nuit : dortoir, cour, serre, mur. Une maquette chacun, sur la même dalle. */
function lieu(g: Iso, k: number) {
  switch (k) {
    case 0: g.box(0, 0, -0.35, 5, 4, 0.35, MATS.lilas); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.top(i, j, 0, 1, 1, "#c3b6ef"); g.left(0, 0, 0, 5, 1.5, MATS.rose[1]); g.right(0, 0, 0, 4, 1.5, MATS.rose[2]); for (const x of [0.6, 2.2, 3.8]) fenetre(g, 0, x, 0, 0.55, 0.6, 0.65, false); for (const y of [0.5, 2.1]) { g.box(0.15, y, 0, 1.5, 0.9, 0.32, MATS.bois); g.box(0.2, y + 0.06, 0.32, 1.4, 0.78, 0.1, MATS.corail); g.box(0.24, y + 0.16, 0.42, 0.36, 0.56, 0.1, MATS.papier); } break;
    case 1: g.box(0, 0, -0.35, 5, 4, 0.35, MATS.pierre); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i * 2 + j) % 3 === 0) g.top(i + 0.06, j + 0.06, 0, 0.88, 0.88, "#dcd0e2"); g.box(0, 0, 0, 5, 0.22, 1.1, MATS.rose); g.box(0, 0.2, 0, 0.22, 3.8, 1.1, MATS.rose); g.arch(0, 2, 0.22, 0, 1, 1, C.encre); puits(g, 1.2, 1.3, 0, 0.8); reverbere(g, 4.5, 0.6, 0, { on: true }); break;
    case 2: g.box(0, 0, -0.35, 5, 4, 0.35, MATS.herbe); g.left(0, 0, 0, 5, 1.7, "#a8e6e6", 0.75); g.right(0, 0, 0, 4, 1.7, "#7fcfd8", 0.75); for (let i = 0; i <= 5; i++) g.left(i - 0.03, 0, 0, 0.07, 1.7, C.papier); for (let i = 0; i <= 4; i++) g.right(0, i - 0.03, 0, 0.07, 1.7, C.papier); g.left(0, 0, 0.9, 5, 0.06, C.papier); g.right(0, 0, 0.9, 4, 0.06, C.papier); g.box(0.4, 0.3, 0, 1.6, 0.6, 0.25, MATS.bois); for (let i = 0; i < 4; i++) boule(g, 0.6 + i * 0.4, 0.6, 0.42, 0.18, i % 2 ? MATS.rose : MATS.haie); arbre(g, 4.3, 0.5, 0, 0.85, 1); g.box(0.3, 2, 0, 0.6, 1.5, 0.25, MATS.bois); for (let i = 0; i < 3; i++) boule(g, 0.6, 2.3 + i * 0.45, 0.42, 0.18, i % 2 ? MATS.or : MATS.haie); break;
    default: g.box(0, 0, -0.35, 5, 4, 0.35, MATS.herbe); g.box(0, -0.1, 0, 5, 0.4, 2, MATS.pierre); for (let i = 0; i < 5; i++) g.box(i + 0.1, -0.1, 2, 0.55, 0.4, 0.28, MATS.pierre); for (let i = 0; i < 12; i++) g.left((i * 0.83) % 4.5, 0.3, 0.25 + ((i * 0.41) % 1.5), 0.42, 0.14, "#a896bd"); haie(g, 0.1, 1, 0, 0.5, 2.6); arbre(g, 4.5, 0.9, 0, 0.9, 3); g.box(2.35, 0.32, 0, 0.06, 0.05, 1.9, MATS.bois); g.box(2.75, 0.32, 0, 0.06, 0.05, 1.9, MATS.bois); for (let i = 0; i < 7; i++) g.left(2.38, 0.38, 0.2 + i * 0.25, 0.4, 0.05, MATS.bois[0]); break;
  }
}
/** La Nuit de l'évasion : quatre lieux, trois travaux dans chacun, et une lampe qui en surveille un. */
export class RondeScene extends DuskScene {
  private get w() { return this.m.world as domaine.NuitView; }
  private g() { const foot = this.px(60, 88), top = this.px(34, 54), u = Math.min(this.W / 9.6, (this.H - foot - top) / 5.7); return { foot, top, u, ox: this.W / 2 - 0.5 * u, oy: top + u * 1.25 + Math.max(0, (this.H - foot - top - 5.7 * u) / 2) }; }
  private pt(x: number, y: number, z = 0) { const { u, ox, oy } = this.g(); return { x: ox + (x - y) * u, y: oy + ((x + y) * u) / 2 - z * u }; }
  private job(k: number) { return this.pt([3.9, 2.55, 1.35][k]!, [1.35, 2.3, 3.3][k]!); }
  protected draw() {
    const w = this.w, { foot, top, u, ox, oy } = this.g(), pick = this.m.pick as Pick | null;
    this.fond((ink) => { this.ciel(ink, "nuit", this.H * 0.85, { etoiles: 26, lune: w.watch === -1 ? undefined : [this.W * 0.87, top + this.px(26, 44), this.px(15, 30)] }); const g = this.iso(ink, u, ox, oy, 0.06); lieu(g, w.place); ink.poly([0, this.H - foot * 0.42, this.W, this.H - foot * 0.42, this.W, this.H, 0, this.H], "#2a1d3f"); });
    // le faisceau : il surveille un travail, à la vue de tous
    if (w.watch !== null && w.watch >= 0) { const p = this.job(w.watch), a = { x: this.W * 0.045, y: top + this.px(20, 30) }; const b = this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { ink.poly([a.x, a.y, p.x - u * 0.9, p.y + u * 0.15, p.x + u * 0.9, p.y - u * 0.1], C.lueur, 0.3); ink.poly(disc(p.x, p.y, u * 1.05, u * 0.55), C.lueur, 0.55); }).setDepth(20); this.loop(b, { alpha: 0.7 }, 700); }
    const v = this.sprite(this.W * 0.05, top + this.px(66, 108), [-60, -130, 60, 20], (ink) => veilleur(ink, 0, 0, this.px(62, 104), { on: w.watch !== null, shut: w.watch === null })).setDepth(22); this.loop(v, { angle: 3 }, 1200);
    w.jobs.forEach((j, k) => {
      const p = this.job(k), done = j.done >= j.need - 0.01, on = pick?.tache === k, mine = w.mine?.role === j.role, s = this.px(44, 70); this.rond(p.x, p.y, u * 0.95, on)?.setDepth(30);
      this.sprite(p.x, p.y, [-s * 0.8, -s * 1.15, s * 0.8, s * 0.3], (ink) => { const g = this.iso(ink, s * 0.48, 0, -s * 0.12); g.box(-0.5, -0.5, 0, 1, 1, 0.35, done ? MATS.haie : mine ? MATS.or : MATS.papier); }).setDepth(40 + k); this.signe(METIERS[j.role]!, p.x, p.y - s * 0.62, s * 0.66).setDepth(44 + k); if (done) this.etiq(p.x + s * 0.4, p.y - s * 0.95, "✓", { plain: true, bg: C.menthe, size: this.px(12, 16) }).setDepth(50 + k); else this.crans(p.x - s * 0.55, p.y + this.px(3, 5), s * 1.1, this.px(8, 11), j.done / j.need, C.menthe).setDepth(50 + k);
      if (!done) { this.etiq(p.x, p.y + this.px(20, 30), this.sujet(j.subject), { size: this.px(10.5, 14), bg: on ? C.or : C.papier, max: u * 2 }).setDepth(300 + k); this.hot(p.x, p.y - s * 0.3, s * 1.5, s * 1.6, { tache: k }); } this.amis((c) => c.tache === k, p.x + s * 0.5, p.y + this.px(4, 8));
    });
    // le chemin de la nuit, et l'alerte
    const n = w.order.length, gap = this.px(40, 62); w.order.forEach((o, i) => { const x = this.px(22, 40) + i * gap, y = this.px(17, 26), R = this.px(13, 20), q = this.add.graphics().setDepth(400); q.fillStyle(i < w.at ? 0x3fb39a : i === w.at ? 0xffc857 : 0x4a3570); q.fillCircle(x, y, R); if (i < n - 1) q.fillRect(x + R, y - 2, gap - R * 2, 4); this.signe((["abri", "lampe", "serre", "grille"] as const)[o]!, x, y, R * 1.4, i === w.at ? C.encre : C.papier, C.corail).setDepth(401); });
    const bw = this.px(104, 200), bx = this.W - bw - this.px(8, 24); this.crans(bx, this.px(10, 18), bw, this.px(14, 18), w.alert / w.alertMax, w.alert > w.alertMax * 0.6 ? C.corail : C.or, w.alertMax, C.prune).setDepth(400); this.signe("guetteur", bx - this.px(14, 22), this.px(17, 27), this.px(22, 34), C.papier, C.corail).setDepth(401);
    this.rang(this.m.seats, this.H - this.px(8, 12), this.px(56, 82), { from: this.px(6, 100), to: this.W - this.px(w.mine ? 72 : 6, 200), depth: 200, gap: 0.42 }); for (const s of this.m.seats) { const c = this.crew.get(s.i)!; if (c.img.alpha > 0.5) this.signe(METIERS[w.agents[s.i]!.role]!, c.x + c.h * 0.2, c.y - c.h * 0.16, this.px(18, 26)).setDepth(360); }
    if (w.mine?.talent) { const x = this.W - this.px(36, 100), y = this.H - this.px(30, 44), s = this.px(44, 66), on = !!pick?.talent; this.rond(x, y + s * 0.3, s * 0.66, on)?.setDepth(390); const q = this.signe(METIERS[w.mine.role]!, x, y - s * 0.05, s).setDepth(392); this.loop(q, { y: q.y - 5 }, 700); this.etiq(x, y + s * 0.5, this.mot("talent"), { size: this.px(10, 13), plain: true, bg: on ? C.or : C.papier, max: this.px(66, 120) }).setDepth(393); this.hot(x, y, s * 1.4, s * 1.3, { talent: true }); }
    this.phalenes(this.W * 0.3, top + this.px(30, 40));
  }
  protected async tell(ev: SceneEvent[]) {
    const { u } = this.g();
    await this.cascade(ev.filter((e) => ["metier", "travail"].includes(e.k)), async (e) => { const c = this.de(e.s), p = this.job(e.t!), x = c.x, y = c.y; this.nom(c.x, c.y, e.s); c.img?.setDepth(210); this.o.sound("pas"); await this.marche(e.s, p.x + ((e.s! % 3) - 1) * u * 0.4, p.y + u * 0.3, 460); this.o.sound(e.k === "metier" ? "cle" : "bois"); this.eclats(p.x, p.y - 20, e.k === "metier" ? 16 : 7, e.k === "metier" ? C.or : C.papier); if (e.k === "metier") this.pop(p.x, p.y - u, "×2", C.or); await this.wait(140); await this.marche(e.s, x, y, 380); }, 140);
    for (const e of ev.filter((x) => x.k === "talent")) { const c = this.de(e.s), q = this.signe(METIERS[e.t!]!, c.x, c.y - c.h, this.px(50, 80)).setDepth(800); this.hop(e.s); this.o.sound("victoire"); this.voile(C.or, 0.3, 460); this.eclats(c.x, c.y - c.h, 20); await this.move(q, { y: q.y - 40, alpha: 0, scale: q.scale * 1.5 }, 620); }
    const a = ev.find((e) => e.k === "alerte"); if (a) { const p = this.job(a.t!); this.o.sound("alarme"); this.pop(p.x, p.y - u, "!", C.corail); this.voile(C.lueur, 0.4, 420); await this.wait(360); }
    if (ev.some((e) => e.k === "lumieres")) { this.o.sound("alarme"); this.voile(C.lueur, 0.95, 900); this.secoue(8); await this.wait(620); }
    if (ev.some((e) => e.k === "lieu-passe")) { this.o.sound("porte"); await Promise.all([...this.crew.entries()].map(([i, c], k) => this.wait(k * 40).then(() => this.marche(i, this.W + 50, c.y, 620)))); this.voile(C.ombre, 1, 500); }
    await this.wait(460);
  }
}
