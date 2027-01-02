import type { domaine } from "@p2/pedagogy/client";
import { arbre, fenetre, herse } from "./decor";
import { C, MATS } from "./iso";
import { DuskScene, type Img } from "./stage";
import type { SceneEvent } from "./types";

const L = 1.3, D = 1.9, HG = 1.05;
/** Le Compte à rebours : une enfilade de salles, et des grilles qui descendent. */
export class EnfiladeScene extends DuskScene {
  private get w() { return this.m.world as domaine.ReboursView; }
  private gates: Img[] = [];
  private g() { const n = this.w.doors.length, len = (n + 1.25) * L + 0.5, u = Math.min((this.W - this.px(8, 90)) / (len + D + 0.7), (this.H - this.px(50, 70)) / ((len + D) / 2 + 1.5)); return { n, u, len, ox: (this.W - (len + D + 0.7) * u) / 2 + D * u, oy: (this.H - ((len + D) / 2) * u) / 2 + u * 0.62 }; }
  private pt(x: number, y: number, z = 0) { const { u, ox, oy } = this.g(); return { x: ox + (x - y) * u, y: oy + ((x + y) * u) / 2 - z * u }; }
  private gx(k: number) { return (k + 1) * L; }
  protected draw() {
    const w = this.w, { n, u, len, ox, oy } = this.g(), pick = this.m.pick as { avancer?: true; caler?: number; tirer?: number; relever?: number } | null, me = this.m.me === null ? null : w.agents[this.m.me]!;
    this.fond((ink) => {
      this.ciel(ink, "aube", this.H, {}); const g = this.iso(ink, u, ox, oy);
      // l'horloge du domaine, qui avance à chaque manche
      const r = u * 0.5, part = (w.round - 1) / Math.max(1, w.rounds), ty = -2.7, tx = (this.W - u * 1.25 - ox) / u + ty; g.box(tx - 0.55, ty - 0.55, 0, 1.1, 1.1, 2.3, MATS.creme); g.roof(tx - 0.55, ty - 0.55, 2.3, 1.1, 1.1, 0.8, MATS.lilas);
      const c = g.at(tx, ty + 0.55, 1.62), face: number[] = [], wedge: number[] = [c.x, c.y]; for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2; face.push(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r + Math.cos(a) * r * 0.5); } ink.poly(face, C.encre); for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + (i / 24) * Math.PI * 2 * part, q = r * 0.82; wedge.push(c.x + Math.cos(a) * q, c.y + Math.sin(a) * q + Math.cos(a) * q * 0.5); } ink.poly(face.map((v, i) => (i % 2 ? c.y + (v - c.y) * 0.84 : c.x + (v - c.x) * 0.84)), C.papier); if (part > 0.01) ink.poly(wedge, C.corail);
      g.box(-0.1, -0.15, -0.5, this.gx(n) + 0.1, D + 0.3, 0.5, MATS.terre); g.box(this.gx(n), -0.6, -0.5, len - this.gx(n) + 0.4, D + 1.2, 0.42, MATS.herbe);
      for (let k = 0; k <= n; k++) { const x = k * L, last = k === n; if (last) break; g.top(x, 0, 0, L, D, k % 2 ? MATS.lilas[0] : MATS.papier[1]); for (let t = 0; t < 3; t++) g.top(x + 0.1 + t * 0.4, 0.75, 0, 0.3, 0.4, k % 2 ? "#bfb1ea" : "#ead3cf"); }
      // le mur du fond, ses fenêtres
      g.left(0, 0, 0, this.gx(n), HG + 0.3, MATS.rose[1]); g.top(-0.1, -0.12, HG + 0.3, this.gx(n) + 0.1, 0.14, MATS.rose[0]); for (let k = 0; k < n; k++) fenetre(g, 0, k * L + 0.42, 0, 0.45, 0.46, 0.55, w.doors[k]!.left > 0);
      g.box(-0.25, -0.12, 0, 0.16, D + 0.24, HG + 0.3, MATS.rose);
      arbre(g, len + 0.1, -0.2, -0.08, 0.95, 0); arbre(g, len - 0.1, D + 0.35, -0.08, 0.7, 3);
    });
    this.gates = w.doors.map((d, k) => {
      const x = this.gx(k), p = this.pt(x, D / 2), open = d.left <= 0 ? 0 : Math.min(1, 0.3 + d.left * 0.14), mine = me && me.at === k, on = pick && (pick.caler === k || pick.relever === k || (pick.avancer && mine)), a = this.pt(x, D + 0.05), sign = this.pt(x, D + 0.1, HG + 0.75);
      const img = this.sprite(p.x, p.y, [-u * 1.5, -u * 2.3, u * 1.5, u * 0.9], (ink) => { const g = this.iso(ink, u, ox - p.x, oy - p.y); herse(g, x, 0.12, 0, D - 0.24, HG, open, d.left === 0 ? MATS.lilas : d.left <= 2 ? MATS.corail : MATS.rose); if (d.wedge >= 1) { g.box(x - 0.12, D * 0.6, 0, 0.34, 0.3, 0.2, MATS.or); } }).setDepth(100 + k * 40);
      if (on) this.rond(p.x, p.y, u * 1.1, true, u * 0.7)?.setDepth(99 + k * 40);
      // le nombre de manches qu'il lui reste
      const c = this.add.container(sign.x, sign.y).setDepth(700), q = this.add.graphics(), R = this.px(12, 19); q.fillStyle(d.left === 0 ? 0x4a3570 : d.left <= 2 ? 0xef5b4c : 0xfff6ea); q.fillCircle(0, 0, R); c.add([q, this.text(0, 0, d.left === 0 ? "×" : String(d.left), this.px(14, 21), d.left === 0 || d.left <= 2 ? C.papier : C.encre, { weight: 850 })]); if (d.left > 0 && d.left <= 2) this.loop(c, { scale: 1.16 }, 380);
      if (d.left === 0 && d.lift > 0) this.crans(p.x - u * 0.6, p.y, u * 1.2, 9, d.lift / w.liftNeed, C.or).setDepth(705); if (d.wedge > 0) this.points(sign.x, sign.y + R + 7, Math.max(1, Math.ceil(d.wedge)), d.wedge, this.px(3, 5)).setDepth(705);
      this.etiq(a.x + u * 0.1, a.y + this.px(12, 18), this.sujet(d.subject), { ox: 0.75, size: this.px(10.5, 14), max: u * 2.4, bg: on ? C.or : C.papier }).setDepth(706);
      this.hot(p.x, p.y - u * 0.4, u * 1.15, u * 1.9, d.left <= 0 ? { relever: k } : mine ? { avancer: true } : { caler: k }, true); this.amis((c2) => c2.caler === k || c2.relever === k, p.x - u * 0.4, p.y + u * 0.5, u * 0.7);
      return img;
    });
    const h = Math.min(u * 1.2, this.px(48, 92)), rooms = Array.from({ length: n + 1 }, (_, k) => this.m.seats.filter((s) => Math.min(n, w.agents[s.i]!.at) === k));
    rooms.forEach((list, k) => list.forEach((s, i) => { const col = i % 3, row = Math.floor(i / 3) % 3, p = this.pt(k * L + 0.38 + row * 0.22 + (k === n ? 0.35 : 0), 0.35 + col * 0.55 + (row % 2) * 0.15), late = w.behind.includes(s.i), img = this.poser(s, p.x, p.y + 4, h * (s.me ? 1.12 : 1), { walk: k < n }, 82 + k * 40 + col + row * 3); if (i > 8 && !s.me) img.setAlpha(0); if (late) { this.rond(p.x, p.y, h * 0.32, pick?.tirer === s.i)?.setDepth(81 + k * 40); if (i <= 8) this.hot(p.x, p.y - h * 0.4, h * 0.55, h, { tirer: s.i }, true); } }));
    this.etiq(this.px(8, 24), this.H - this.px(16, 26), `${w.out}/${w.need}`, { ox: 0, size: this.px(14, 20), bg: w.out >= w.need ? C.menthe : C.papier }).setDepth(710);
  }
  protected async tell(ev: SceneEvent[], next: { world: unknown }) {
    const { n, u } = this.g(), after = next.world as domaine.ReboursView;
    await this.cascade(ev.filter((e) => ["avance", "dehors", "cale", "releve", "tire"].includes(e.k)), async (e) => {
      const who = e.k === "tire" ? e.o! : e.k === "dehors" && e.s === undefined ? e.o! : e.s!;
      if (e.k === "cale" || e.k === "releve") { const a = this.de(e.s), p = this.pt(this.gx(e.t!), D / 2); this.hop(e.s); this.o.sound("bois"); await this.lance(e.k === "cale" ? "cale" : "main", { x: a.x, y: a.y - a.h * 0.6 }, p, this.px(24, 36), 380); this.eclats(p.x, p.y, 7); return; }
      if (e.k === "tire") { this.hop(e.s); this.o.sound("chuchote"); if (after.agents[who]!.at <= this.w.agents[who]!.at) return; } else this.nom(this.de(who).x, this.de(who).y, who);
      const at = Math.min(n, after.agents[who]!.at), p = this.pt(at * L + 0.6 + (at === n ? 0.5 : 0), 0.4 + (who % 3) * 0.5); this.o.sound("pas"); this.crew.get(who)?.img.setDepth(95 + at * 40); await this.marche(who, p.x, p.y, 520); if (at === n) this.eclats(p.x, p.y - 20, 9);
    }, 110);
    for (const e of ev.filter((x) => ["tient", "tombe", "relevee", "bourrasque"].includes(x.k))) {
      const p = this.pt(this.gx(e.t!), D / 2), img = this.gates[e.t!]!;
      if (e.k === "tombe") { this.o.sound("grille"); const f = this.sprite(p.x, p.y - u * 0.9, [-u * 1.5, -u * 2.3, u * 1.5, u * 0.9], (ink) => { const g = this.iso(ink, u, this.g().ox - p.x, this.g().oy - p.y); herse(g, this.gx(e.t!), 0.12, 0, D - 0.24, HG, 0, MATS.lilas); }).setDepth(img.depth + 1); img.setAlpha(0.4); await this.move(f, { y: p.y }, 230, "Bounce.easeOut"); this.secoue(7); await this.wait(150); }
      else if (e.k === "relevee") { this.o.sound("grille"); await this.move(img, { y: img.y - u * 0.4 }, 260); this.eclats(p.x, p.y, 14); }
      else if (e.k === "bourrasque") { this.o.sound("vent"); await this.lance("vent", { x: -20, y: p.y - u }, p, this.px(34, 54), 420); this.secoue(3); }
      else { this.eclats(p.x, p.y + u * 0.2, 5, C.or); await this.wait(60); }
    }
    await this.wait(440);
  }
}
