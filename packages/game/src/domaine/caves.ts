import type { domaine } from "@p2/pedagogy/client";
import { C, MATS, disc, mix } from "./iso";
import { DuskScene } from "./stage";
import type { SceneEvent } from "./types";

type Pick = { dessiner?: number; ecouter?: number };
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
/** La Carte incomplète : un plan blanc qui se remplit, case après case, sous le manoir. */
export class CavesScene extends DuskScene {
  private get w() { return this.m.world as domaine.CarteView; }
  private g() { const n = this.w.side, u = Math.min((this.W - this.px(10, 60)) / (n * 2 + 0.3), (this.H - this.px(26, 50)) / (n + 1.15)); return { n, u, ox: this.W / 2, oy: (this.H - n * u) / 2 + u * 0.12 }; }
  private pt(x: number, y: number, z = 0) { const { u, ox, oy } = this.g(); return { x: ox + (x - y) * u, y: oy + ((x + y) * u) / 2 - z * u }; }
  private mid(c: number) { const { n } = this.g(); return this.pt((c % n) + 0.5, Math.floor(c / n) + 0.5); }
  protected draw() {
    const w = this.w, { n, u, ox, oy } = this.g(), pick = this.m.pick as Pick | null;
    this.fond((ink) => {
      this.ciel(ink, "cave", this.H); for (let i = 0; i < 30; i++) { const x = (i * 89 + 23) % this.W, y = (i * 53 + 11) % this.H, r = 5 + (i % 4) * 4; ink.poly([x - r, y, x, y - r * 0.5, x + r, y, x, y + r * 0.5], "#5f4674", 0.6); }
      const g = this.iso(ink, u, ox, oy); g.box(-0.12, -0.12, -0.3, n + 0.24, n + 0.24, 0.3, MATS.terre);
      for (let c = 0; c < n * n; c++) {
        const x = c % n, y = Math.floor(c / n), q = w.cells[c]!, near = w.edge.includes(c);
        if (!q.ways) { g.top(x + 0.02, y + 0.02, 0, 0.96, 0.96, near ? "#e6dcf5" : (x + y) % 2 ? "#b9a9d8" : "#af9dd1"); if (!near) { const p = this.mid(c); ink.poly(disc(p.x - u * 0.16, p.y, u * 0.34, u * 0.15), "#cabfe4"); ink.poly(disc(p.x + u * 0.2, p.y - u * 0.07, u * 0.24, u * 0.11), "#dcd3ef"); } continue; }
        g.top(x, y, 0, 1, 1, c === w.exit ? MATS.herbe[0] : c === w.start ? MATS.or[0] : C.papier); g.top(x + 0.12, y + 0.12, 0, 0.76, 0.76, c === w.exit ? MATS.herbe[1] : c === w.start ? MATS.or[1] : MATS.papier[1]);
      }
      // les murs, du fond vers l'avant
      for (let c = 0; c < n * n; c++) { const x = c % n, y = Math.floor(c / n), q = w.cells[c]!; if (!q.ways) continue; const t = 0.09, h = 0.3, m = MATS.lilas; if (!q.ways[0]) g.box(x, y - t / 2, 0, 1, t, h, m); if (!q.ways[3]) g.box(x - t / 2, y, 0, t, 1, h, m); const down = w.cells[c + n], right = x < n - 1 ? w.cells[c + 1] : undefined; if (!q.ways[1] && !right?.ways) g.box(x + 1 - t / 2, y, 0, t, 1, h, m); if (!q.ways[2] && !(y < n - 1 && down?.ways)) g.box(x, y + 1 - t / 2, 0, 1, t, h, m); }
    });
    w.cells.forEach((q, c) => {
      const p = this.mid(c);
      if (w.edge.includes(c)) { const on = pick?.dessiner === c; this.rond(p.x, p.y, u * 0.64, on)?.setDepth(40); this.etiq(p.x, p.y + u * 0.02, this.sujet(q.subject), { size: this.px(9.5, 13), plain: true, max: u * 1.5, bg: on ? C.or : C.papier }).setDepth(650); if (q.ink > 0) this.points(p.x, p.y - u * 0.24, 3, (q.ink / w.ink) * 3, u * 0.06, C.corail).setDepth(301); this.hotCase(p.x, p.y, u, u / 2, { dessiner: c }); this.amis((k) => k.dessiner === c, p.x - u * 0.3, p.y + u * 0.42, u * 0.62); }
      if (!q.ways) return;
      if (q.arrow !== null) { const a = this.signe("fleche", p.x, p.y, u * 0.62, C.encre, C.corail).setDepth(60); const e = this.pt((c % n) + 0.5 + DX[q.arrow]! * 0.5, Math.floor(c / n) + 0.5 + DY[q.arrow]! * 0.5); a.setRotation(Math.atan2(e.y - p.y, e.x - p.x)); }
      else if (q.draught !== null && c !== w.exit) { const k = this.signe("vent", p.x, p.y, u * [0.3, 0.45, 0.62][q.draught]!, q.draught === 2 ? C.corail : mix(C.prune, C.papier, 0.3), q.draught ? C.ciel : C.mauve).setDepth(59); if (q.draught === 2) this.loop(k, { x: k.x + u * 0.1 }, 420); }
      if (w.quiet.includes(c)) { if (pick?.ecouter === c) { this.rond(p.x, p.y, u * 0.64, true)?.setDepth(40); this.signe("souffle", p.x, p.y - u * 0.3, u * 0.7, C.encre, C.or).setDepth(70); } this.hotCase(p.x, p.y, u, u / 2, { ecouter: c }); this.amis((k) => k.ecouter === c, p.x - u * 0.3, p.y + u * 0.42, u * 0.62); }
    });
    if (w.exit !== null) { const p = this.mid(w.exit); this.signe("porte", p.x, p.y - u * 0.2, u * 0.9).setDepth(80); }
    // le groupe, à l'entrée des caves
    this.rang(this.m.seats, this.H - this.px(8, 14), this.px(54, 84), { from: this.px(4, 30), to: this.W * this.px(0.4, 0.3), depth: 320, gap: 0.34, pose: (x) => ({ lamp: x.me }) });
    const left = Math.max(0, w.rounds - w.round + 1), bx = this.px(24, 60), by = this.px(54, 96); this.sprite(bx, by, [-30, -90, 30, 20], (ink) => { const k = this.px(1, 1.5), hh = Math.max(4, (left / w.rounds) * 34) * k; ink.poly(disc(0, 2, 15 * k, 5 * k), MATS.or[2]); ink.poly([-6 * k, 0, 6 * k, 0, 6 * k, -hh, -6 * k, -hh], C.papier); ink.poly([0, 0, 6 * k, 0, 6 * k, -hh, 0, -hh], MATS.papier[1]); ink.poly(disc(0, -hh - 7 * k, 9 * k), C.lueur, 0.35); ink.poly([-3.5 * k, -hh - 3 * k, 0, -hh - 15 * k, 3.5 * k, -hh - 3 * k], "#f79a4c"); }).setDepth(330); this.text(bx, by + this.px(13, 20), String(left), this.px(12, 17), C.papier, { weight: 850 }).setDepth(331);
  }
  protected async tell(ev: SceneEvent[], next: { world: unknown }) {
    const { n, u, ox, oy } = this.g(), after = next.world as domaine.CarteView;
    await this.cascade(ev.filter((e) => e.k === "dessine" || e.k === "fleche"), async (e) => {
      const a = this.de(e.s), p = this.mid(e.t!), q = after.cells[e.t!]!; this.hop(e.s); this.o.sound(e.k === "dessine" ? "papier" : "chuchote"); await this.lance(e.k === "dessine" ? "encre" : "souffle", { x: a.x, y: a.y - a.h * 0.7 }, p, this.px(26, 40), 440);
      if (e.k === "dessine" && q.ways) { const x = e.t! % n, y = Math.floor(e.t! / n), t = this.sprite(p.x, p.y, [-u, -u * 0.6, u, u * 0.6], (ink) => { const g = this.iso(ink, u, ox - p.x, oy - p.y); g.top(x, y, 0, 1, 1, C.papier); g.top(x + 0.12, y + 0.12, 0, 0.76, 0.76, MATS.papier[1]); }).setDepth(310); const z = t.scaleX; t.setScale(0.01); await this.move(t, { scale: z }, 260, "Back.easeOut"); this.eclats(p.x, p.y, 9, C.ciel); }
      if (e.k === "fleche" && q.arrow !== null) { const d = this.pt((e.t! % n) + 0.5 + DX[q.arrow]! * 0.5, Math.floor(e.t! / n) + 0.5 + DY[q.arrow]! * 0.5), f = this.signe("fleche", p.x, p.y, u * 0.8, C.encre, C.corail).setDepth(320).setRotation(Math.atan2(d.y - p.y, d.x - p.x)); await this.move(f, { x: d.x, y: d.y }, 360); this.o.sound("vent"); }
    }, 160);
    if (ev.some((e) => e.k === "issue")) { const p = this.mid(ev.find((e) => e.k === "issue")!.t!); this.o.sound("porte"); this.signe("porte", p.x, p.y - u * 0.2, u * 1.3).setDepth(500); this.voile(C.lueur, 0.7, 700); this.eclats(p.x, p.y, 30); await Promise.all(this.m.seats.map((s, i) => this.marche(s.i, p.x + ((i % 3) - 1) * u * 0.3, p.y + u * 0.2, 700))); }
    await this.wait(460);
  }
}
