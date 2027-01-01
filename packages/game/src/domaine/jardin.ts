import type { domaine } from "@p2/pedagogy/client";
import { arbre, boule, haie, herse, reverbere, veilleur } from "./decor";
import { C, MATS } from "./iso";
import { DuskScene } from "./stage";
import type { SceneEvent } from "./types";

const COLS = 4, ROWS = 5;
const eclaire = (line: number, cell: number) => (line < 3 ? Math.floor(cell / COLS) === line + 1 : cell % COLS === line - 3 && Math.floor(cell / COLS) >= 1);
type Pick = { vers?: number; court?: boolean; ombre?: true; lampe?: number; phare?: number };
/** Le Gardien : cinq rangées de haies vues d'en haut, sept lampes, et un Veilleur. */
export class JardinScene extends DuskScene {
  private get w() { return this.m.world as domaine.GardienView; }
  // les rangées descendent vers la droite, les colonnes vers la gauche
  private g() { const u = Math.min(this.W / 10.6, (this.H - this.px(40, 60)) / 6.1), wide = 10.4 * u; return { u, ox: (this.W - wide) / 2 + 5 * u, oy: (this.H - 4.9 * u) / 2 + u * 0.35 }; }
  private pt(x: number, y: number, z = 0) { const { u, ox, oy } = this.g(); return { x: ox + (x - y) * u, y: oy + ((x + y) * u) / 2 - z * u }; }
  private cell(c: number) { return this.pt(Math.floor(c / COLS) + 0.5, (c % COLS) + 0.5); }
  private lamp(l: number) { return l < 3 ? { x: l + 1.5, y: COLS + 0.35 } : { x: ROWS + 0.35, y: l - 3 + 0.5 }; }
  protected draw() {
    const w = this.w, { u, ox, oy } = this.g(), pick = this.m.pick as Pick | null;
    this.fond((ink) => {
      this.ciel(ink, "nuit", this.H * 0.7, { etoiles: 22, lune: [this.W * 0.12, this.H * 0.15, this.px(15, 30)] }); const g = this.iso(ink, u, ox, oy, 0.12);
      // la serre, d'où l'on part
      g.box(-1.5, 0.1, 0, 1.2, 3.8, 0.9, MATS.eau); g.roof(-1.5, 0.1, 0.9, 1.2, 3.8, 0.6, MATS.eau, 0.05); for (let i = 0; i < 5; i++) g.right(-0.3, 0.1 + i * 0.93, 0, 0.07, 0.9, C.papier); g.right(-0.3, 0.1, 0.45, 3.8, 0.05, C.papier); g.arch(1, -0.3, 1.65, 0, 0.7, 0.8, "#2f6179");
      g.box(-0.3, -0.3, -0.35, ROWS + 0.6, COLS + 0.6, 0.35, MATS.herbe);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) g.top(r + 0.06, c + 0.06, 0, 0.88, 0.88, r === ROWS - 1 ? MATS.or[0] : (r + c) % 2 ? "#8fd3aa" : "#7cc7a0");
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS - 1; r++) { if ((r + c) % 2) haie(g, r + 0.86, c + 0.04, 0, 0.16, 0.34, 0.2); if ((r * 3 + c) % 4 === 1) boule(g, r + 0.14, c + 0.16, 0.12, 0.13, MATS.rose); }
      herse(g, ROWS + 0.12, 1.3, 0, 1.4, 1, 0.3);
      arbre(g, 2.5, -0.9, -0.3, 1, 0); arbre(g, 4.4, -0.9, -0.3, 0.8, 3); arbre(g, 0.4, 5.1, -0.3, 0.8, 2);
    });
    // les lampes, dans l'ordre des lignes
    for (let l = 0; l < 7; l++) {
      const q = this.lamp(l), p = this.pt(q.x, q.y), hot = w.hot.includes(l), on = pick?.lampe === l || (pick?.phare !== undefined && (l === pick.phare || l === pick.phare + 1));
      this.sprite(p.x, p.y, [-u * 0.8, -u * 1.6, u * 0.8, u * 0.4], (ink) => reverbere(this.iso(ink, u, 0, 0), 0, 0, 0, { on, cold: hot, k: 0.8 })).setDepth(l < 3 ? 300 + l : 310 + l);
      if (w.mine) { if (!hot) { this.rond(p.x, p.y, u * 0.42, on)?.setDepth(290); this.hot(p.x, p.y - u * 0.5, u * 0.9, u * 1.4, { lampe: l }); } }
    }
    if (w.mine) { // ses lignes se voient au sol
      const lines = pick?.lampe !== undefined ? [pick.lampe] : pick?.phare !== undefined ? [pick.phare, pick.phare + 1] : []; this.rai(lines, 0.55).setDepth(20);
    }
    const spots = [...w.near.map((c) => ({ c, court: false })), ...w.far.map((c) => ({ c, court: true }))];
    for (const { c, court } of spots) { const p = this.cell(c), on = pick?.vers === c && !!pick.court === court; this.rond(p.x, p.y, u * 0.62, on)?.setDepth(40); if (court && this.m.can) this.signe("pas", p.x, p.y, u * 0.6, on ? C.papier : C.encre).setDepth(41); this.hotCase(p.x, p.y, u, u / 2, { vers: c, court }); this.etiq(p.x, p.y + u * 0.42, this.sujet(w.cells[c]!.subject), { size: this.px(9.5, 13), plain: true, max: u * 1.6, bg: on ? C.or : C.papier }).setDepth(420); }
    if (w.at !== null) { const p = this.cell(w.at); if (pick?.ombre) this.rond(p.x, p.y, u * 0.62, true)?.setDepth(40); this.hotCase(p.x, p.y, u, u / 2, { ombre: true }); }
    // tout le monde à sa place ; ceux d'une même case se serrent
    const h = Math.min(u * 1.35, this.px(50, 92)), here = new Map<number, number>();
    [...this.m.seats].sort((a, b) => (w.agents[a.i]!.at ?? 99) - (w.agents[b.i]!.at ?? 99)).forEach((s) => {
      if (s.i === w.guard) return; const a = w.agents[s.i]!; if (a.out || a.at === null) { const p = this.pt(ROWS + 0.9, 1.4 + (s.i % 4) * 0.4); this.poser(s, p.x, p.y, h * 0.9, {}, 330); return; }
      const n = here.get(a.at) ?? 0, p = this.cell(a.at); here.set(a.at, n + 1); this.poser(s, p.x + ((n % 3) - (n ? 1 : 0)) * u * 0.3, p.y + u * 0.18 + Math.floor(n / 3) * 5, h * (s.me ? 1.1 : 1), {}, 60 + (Math.floor(a.at / COLS) + (a.at % COLS)) * 10 + n);
    });
    // le Veilleur, et celui qui le mène
    const v = this.pt(ROWS + 0.2, COLS + 0.2), big = this.sprite(v.x, v.y + u * 0.2, [-u, -u * 2.7, u, u * 0.3], (ink) => veilleur(ink, 0, 0, u * 2.2, { flip: true })).setDepth(420); this.loop(big, { angle: 3 }, 1300); const gs = this.m.seats[w.guard]!; this.poser(gs, v.x - u * 1.1, v.y + u * 0.1, h, { lamp: true }, 421);
    this.points(v.x, v.y + u * 0.42, 4, 4 - Math.min(4, w.phare), this.px(3.4, 5)).setDepth(430); if (w.mine && w.phare === 0) { this.hot(v.x, v.y - u, u * 1.4, u * 2.2, { phare: 0 }); this.rond(v.x, v.y + u * 0.15, u * 0.6, pick?.phare !== undefined)?.setDepth(410); }
    this.etiq(this.W - this.px(8, 24), this.H - this.px(14, 24), `${w.out}/${w.need}`, { ox: 1, size: this.px(13, 19), bg: w.out >= w.need ? C.menthe : C.papier }).setDepth(430); this.phalenes(v.x + u * 0.2, v.y - u * 2.1);
  }
  /** Les cases éclairées par une ou deux lignes. */
  private rai(lines: number[], a: number) { const { u, ox, oy } = this.g(); return this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { const g = this.iso(ink, u, ox, oy); for (let c = 0; c < COLS * (ROWS - 1); c++) if (lines.some((l) => eclaire(l, c))) { const r = Math.floor(c / COLS), y = c % COLS; g.top(r + 0.02, y + 0.02, 0, 0.96, 0.96, C.or, a); g.top(r + 0.14, y + 0.14, 0, 0.72, 0.72, C.lueur, a); } }); }
  protected async tell(ev: SceneEvent[]) {
    const { u } = this.g(), slip = (n: number) => ((n % 3) - 1) * u * 0.18;
    await this.cascade(ev.filter((e) => e.k === "glisse" || e.k === "court"), async (e) => { const p = this.cell(e.t!); this.nom(this.de(e.s).x, this.de(e.s).y, e.s); this.o.sound("pas"); this.crew.get(e.s!)?.img.setDepth(140 + Math.floor(e.t! / COLS) * 10); await this.marche(e.s, p.x + slip(e.s!), p.y + u * 0.18, e.k === "court" ? 420 : 560); }, 110);
    const l = ev.find((e) => e.k === "lampe" || e.k === "phare");
    if (l) { const lines = l.k === "lampe" ? [l.t!] : [l.t!, l.t! + 1]; this.hop(l.s); this.o.sound("lampe"); const q = this.rai(lines, 0.8).setDepth(50).setAlpha(0); if (l.k === "phare") this.voile(C.lueur, 0.4, 420); await this.move(q, { alpha: 1 }, 160); await this.wait(420); }
    for (const e of ev.filter((x) => x.k === "vu")) { const c = this.de(e.s); this.o.sound("alarme"); this.pop(c.x, c.y - c.h, "!", C.or); }
    if (ev.some((e) => e.k === "vu")) { this.secoue(4); await this.wait(420); await Promise.all(ev.filter((x) => x.k === "vu").map((e) => { const p = this.cell(e.s! % COLS); return this.marche(e.s, p.x, p.y + u * 0.18, 620); })); }
    for (const e of ev.filter((x) => x.k === "dehors")) { const c = this.crew.get(e.s!), p = this.pt(ROWS + 1, 1.8); if (!c) continue; c.img.setDepth(340); this.o.sound("porte"); await this.marche(e.s, p.x, p.y, 520); this.eclats(p.x, p.y - 20, 18); }
    await this.wait(480);
  }
}
