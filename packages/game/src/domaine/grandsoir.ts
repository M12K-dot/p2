import type { domaine } from "@p2/pedagogy/client";
import { arbre, fenetre, haie, type Signe } from "./decor";
import { C, MATS, disc, mix, stroke, type Iso } from "./iso";
import { DuskScene, type Heure } from "./stage";
import type { SceneEvent } from "./types";

export const BATISSES = ["manoir", "serre", "observatoire", "clocher"] as const satisfies readonly Signe[];
const CIEL: readonly Heure[] = ["brume", "nuit", "soir", "cave"];
type Pick = { batiment?: number; grille?: true };
/** Une bâtisse en maquette, dont les fenêtres s'allument à mesure qu'on avance. `part` : 0 à 1. */
export function batisse(g: Iso, kind: number, part: number, floors = 3) {
  const lit = (i: number, n: number) => part * n > i + 0.5;
  if (kind === 0) { g.box(0, 0, 0, 1.9, 1.5, 1.4, MATS.rose); for (let f = 0; f < 2; f++) { for (let i = 0; i < 3; i++) fenetre(g, 0, 0.2 + i * 0.58, 1.5, 0.2 + f * 0.62, 0.32, 0.36, lit(f * 3 + i, 6)); fenetre(g, 1, 1.9, 0.9, 0.2 + f * 0.62, 0.32, 0.36, lit(f * 3 + 1, 6)); } g.arch(1, 1.9, 0.2, 0, 0.46, 0.66, C.encre); g.roof(0, 0, 1.4, 1.9, 1.5, 0.75, MATS.tuile); }
  else if (kind === 1) { g.box(0, 0, 0, 1.9, 1.5, 0.95, MATS.eau); for (let i = 0; i <= 4; i++) { g.left(i * 0.455, 1.5, 0, 0.05, 0.95, C.papier); if (i < 4) g.right(1.9, i * 0.48, 0, 0.05, 0.95, C.papier); } for (let i = 0; i < 4; i++) { const p = g.at(0.24 + i * 0.45, 1.5, 0.3); g.ink.poly(disc(p.x, p.y, g.u * 0.16), lit(i, 4) ? C.or : MATS.haie[1]); } g.left(0, 1.5, 0.48, 1.9, 0.05, C.papier); g.roof(0, 0, 0.95, 1.9, 1.5, 0.62, MATS.eau, 0.05); }
  else if (kind === 2) { g.box(0.1, 0.1, 0, 1.6, 1.4, 0.7, MATS.creme); for (let i = 0; i < 3; i++) fenetre(g, 0, 0.24 + i * 0.48, 1.5, 0.18, 0.28, 0.32, lit(i, 4)); const p = g.at(0.9, 0.8, 0.72), r = g.u * 0.95; g.ink.poly(disc(p.x, p.y, r, r * 0.95, 20, Math.PI, Math.PI * 2), g.shade(MATS.lilas[1])); g.ink.poly([p.x, p.y, ...disc(p.x, p.y, r, r * 0.95, 10, -Math.PI / 2, 0)], g.shade(MATS.lilas[2])); g.ink.poly([p.x + r * 0.06, p.y - r * 0.94, p.x + r * 0.34, p.y - r * 0.88, p.x + r * 0.3, p.y - r * 0.1, p.x + r * 0.04, p.y - r * 0.1], lit(3, 4) ? C.lueur : C.encre); stroke(g.ink, [p.x + r * 0.1, p.y - r * 0.4, p.x + r * 0.8, p.y - r * 1.15], g.u * 0.16, g.shade(MATS.or[1])); }
  else { g.box(0.35, 0.3, 0, 1, 1, 2.2, MATS.creme); for (let f = 0; f < floors; f++) fenetre(g, 0, 0.68, 1.3, 0.2 + f * 0.6, 0.32, 0.36, lit(f, floors)); g.arch(1, 1.35, 0.55, 1.45, 0.5, 0.62, C.encre); const p = g.at(1.35, 0.8, 1.72); g.ink.poly(disc(p.x, p.y, g.u * 0.13), C.or); g.roof(0.35, 0.3, 2.2, 1, 1, 0.9, MATS.tuile); }
}
/** L'Évasion ultime : tout le domaine, le phare qui tourne, et la grande grille au bout. */
export class GrandSoirScene extends DuskScene {
  private get w() { return this.m.world as domaine.UltimeView; }
  private g() { const foot = this.px(58, 84), top = this.px(10, 16), u = Math.min(this.W / 11.4, (this.H - foot - top) / 7.9); return { foot, top, u, ox: this.W / 2 + u * 0.1, oy: top + u * 1.75 + Math.max(0, (this.H - foot - top - 7.9 * u) * 0.25) }; }
  private pt(x: number, y: number, z = 0) { const { u, ox, oy } = this.g(); return { x: ox + (x - y) * u, y: oy + ((x + y) * u) / 2 - z * u }; }
  private coin(i: number): readonly [number, number] { return this.w.buildings.length === 4 ? ([[0.35, 0.35], [3.45, 0.35], [0.35, 3.1], [3.45, 3.1]] as const)[i]! : ([[0.35, 0.35], [3.45, 0.35], [0.6, 3.1]] as const)[i]!; }
  private mid(i: number) { const [x, y] = this.coin(i); return this.pt(x + 0.95, y + 0.8); }
  private grille() { return this.pt(5.95, 4.3); }
  private phare() { return this.pt(5.5, 0.35); }
  protected draw() {
    const w = this.w, { foot, u, ox, oy } = this.g(), pick = this.m.pick as Pick | null;
    this.fond((ink) => {
      this.ciel(ink, CIEL[w.week]!, this.H, { etoiles: w.week === 1 ? 30 : 8, lune: w.week === 1 || w.week === 2 ? [this.W * 0.12, this.H * 0.14, this.px(16, 32)] : undefined }); const g = this.iso(ink, u, ox, oy, w.week === 1 ? 0.1 : 0.03, "#2b2358"), soil = w.week === 1 ? ([mix(MATS.herbe[0], "#ffffff", 0.45), mix(MATS.herbe[1], "#ffffff", 0.2), MATS.herbe[2]] as const) : MATS.herbe;
      g.box(0, 0, -0.5, 6, 5.2, 0.5, soil); g.top(2.6, 0.1, 0.002, 0.55, 5, MATS.or[0], 0.75); g.top(0.1, 2.3, 0.002, 5.8, 0.55, MATS.or[0], 0.75); arbre(g, 2.3, 0.3, 0, 0.7, 3); haie(g, 0.1, 2.05, 0, 2.2, 0.16, 0.2); haie(g, 3.4, 2.05, 0, 2.2, 0.16, 0.2);
      if (w.week === 0) for (let i = 0; i < 7; i++) ink.poly(disc((this.W * (i + 0.4)) / 7, this.H - foot - u * 0.3 - ((i * 31) % 3) * u * 0.5, u * 1.5, u * 0.28), C.papier, 0.35); if (w.week === 2) for (let i = 0; i < 9; i++) { const x = (this.W * (i + 0.5)) / 9, y = this.px(16, 24) + Math.sin(i) * 5; ink.poly([x - 7, y, x + 7, y, x, y + 16], [C.corail, C.or, C.menthe, C.ciel][i % 4]!); } if (w.week === 3) for (let i = 0; i < 60; i++) { const x = (i * 71) % this.W, y = (i * 43) % this.H; ink.poly([x, y, x + 2, y, x - 4, y + 14, x - 6, y + 14], C.papier, 0.26); }
    });
    // les bâtiments, puis le phare au croisement des allées, puis la grille : chacun est un calque
    const night = w.week === 1 ? 0.1 : 0.03;
    w.buildings.forEach((b, i) => { const [x, y] = this.coin(i), p = this.pt(x, y); this.sprite(p.x, p.y, [-u * 2, -u * 3.4, u * 2.4, u * 2.2], (ink) => batisse(this.iso(ink, u, 0, 0, b.full ? 0 : night + 0.03, "#2b2358"), b.kind, b.done / w.need, w.floors)).setDepth(i === 3 ? 34 : 30 + i); });
    { const p = this.phare(), r = u * 0.34; this.sprite(p.x, p.y, [-u, -u * 3, u, u * 0.5], (ink) => { ink.poly(disc(0, 0, r * 1.3, r * 0.65), C.ombre, 0.25); for (let i = 0; i < 4; i++) { const a = r * (1 - i * 0.13), b = r * (0.87 - i * 0.13), y0 = -i * u * 0.5, y1 = y0 - u * 0.5; ink.poly([-a, y0, 0, y0 + a * 0.45, 0, y1 + b * 0.45, -b, y1], i % 2 ? C.corail : C.papier); ink.poly([a, y0, 0, y0 + a * 0.45, 0, y1 + b * 0.45, b, y1], i % 2 ? "#b83e5f" : MATS.papier[2]); } ink.poly([-r * 0.5, -u * 2, r * 0.5, -u * 2, r * 0.5, -u * 2.35, -r * 0.5, -u * 2.35], C.lueur); ink.poly([-r * 0.75, -u * 2.35, r * 0.75, -u * 2.35, 0, -u * 2.75], C.prune); }).setDepth(33); }
    { const q = this.grille(); this.sprite(q.x, q.y, [-u * 1.3, -u * 2.1, u * 1.3, u * 0.4], (ink) => { const gw = u * 0.72, gh = u * (w.gate ? 1.5 : 1.25), o = w.gate ? w.gate.done / w.gate.need : 0; for (const s of [-1, 1]) { ink.poly([s * gw - u * 0.13, 4, s * gw + u * 0.13, 4, s * gw + u * 0.13, -gh, s * gw - u * 0.13, -gh], MATS.rose[s > 0 ? 2 : 1]); ink.poly(disc(s * gw, -gh - u * 0.1, u * 0.17), C.or); } ink.poly([-gw + u * 0.12, 2, gw - u * 0.12, 2, gw - u * 0.12, -gh * 0.86, -gw + u * 0.12, -gh * 0.86], w.gate ? C.lueur : "#3a2f6e"); for (let i = 0; i < 7; i++) { const t = (i - 3) / 3.3, x = t * (gw - u * 0.16) * (1 - o * 0.1) + Math.sign(t || 1) * o * u * 0.12, h = gh * (0.98 - Math.abs(t) * 0.16); ink.poly([x - u * 0.035, 2, x + u * 0.035, 2, x + u * 0.035, -h, x, -h - u * 0.1, x - u * 0.035, -h], C.encre); } for (const z of [0.25, 0.68]) ink.poly([-gw, -gh * z, gw, -gh * z, gw, -gh * z + u * 0.06, -gw, -gh * z + u * 0.06], C.encre); }).setDepth(35); }
    w.buildings.forEach((b, i) => {
      const p = this.mid(i), on = pick?.batiment === i; if (b.lit && !w.gate) { const r = this.rai(i, 0.34).setDepth(36); this.loop(r, { alpha: 0.65 }, 620); } if (b.next && !w.gate) this.signe("phare", p.x + u * 1.15, p.y - u * 1.2, this.px(22, 34)).setAlpha(0.85).setDepth(210);
      if (b.full) { this.etiq(p.x, p.y + u * 0.5, "✓", { plain: true, bg: C.menthe, size: this.px(12, 16) }).setDepth(200); return; } if (w.gate) return; this.rond(p.x, p.y, u * 1.5, on, u * 0.85)?.setDepth(25); this.crans(p.x - u * 0.9, p.y + u * 0.62, u * 1.8, this.px(8, 12), b.done / w.need, b.lit ? C.or : C.menthe, w.floors).setDepth(200); this.etiq(p.x, p.y + u * 0.62 + this.px(17, 24), this.sujet(b.subject), { size: this.px(10.5, 14), bg: on ? C.or : C.papier, max: u * 2.5 }).setDepth(201); this.hot(p.x, p.y - u * 0.4, u * 2.3, u * 2.1, { batiment: i }); this.amis((c) => c.batiment === i, p.x - u * 1.1, p.y + u * 0.6, this.px(24, 38));
    });
    if (w.gate) { const q = this.grille(), on = !!pick?.grille; this.rond(q.x, q.y, u * 1.15, on)?.setDepth(25); this.crans(q.x - u, q.y + this.px(6, 9), u * 2, this.px(10, 14), w.gate.done / w.gate.need, C.menthe, 5).setDepth(200); this.etiq(q.x, q.y + this.px(28, 40), this.sujet(w.gate.subject), { size: this.px(11, 15), bg: on ? C.or : C.papier }).setDepth(201); this.hot(q.x, q.y - u * 0.5, u * 2.4, u * 2.4, { grille: true }); }
    this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { ink.poly([0, this.H - foot * 0.46, this.W, this.H - foot * 0.46, this.W, this.H, 0, this.H], "#2a1d3f"); ink.poly([0, this.H - foot * 0.46, this.W, this.H - foot * 0.46, this.W, this.H - foot * 0.46 + 4, 0, this.H - foot * 0.46 + 4], C.prune); }).setDepth(100); this.rang(this.m.seats, this.H - this.px(7, 11), this.px(56, 82), { from: this.px(6, 120), to: this.W - this.px(6, 120), depth: 250, gap: 0.42 });
    if (w.storm) this.etiq(this.W - this.px(30, 50), this.px(20, 30), "×1,5", { bg: C.or, size: this.px(13, 18) }).setDepth(600);
  }
  private rai(i: number, a: number) { const p = this.mid(i), q = this.phare(), { u } = this.g(), y = q.y - u * 2.17; return this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { ink.poly([q.x, y - 3, p.x - u * 1.1, p.y - u * 0.6, p.x - u * 0.6, p.y + u * 0.75, p.x + u * 0.7, p.y + u * 0.75, p.x + u * 1.1, p.y - u * 0.5, q.x, y + 3], C.lueur, a); ink.poly(disc(p.x, p.y, u * 1.55, u * 0.85), C.lueur, a); }); }
  protected async tell(ev: SceneEvent[]) {
    const { u } = this.g();
    await this.cascade(ev.filter((e) => e.k === "force" || e.k === "pousse"), async (e) => { const c = this.de(e.s), p = e.k === "force" ? this.mid(e.t!) : this.grille(), x = c.x, y = c.y; this.nom(c.x, c.y, e.s); this.o.sound("pas"); await this.marche(e.s, p.x + ((e.s! % 3) - 1) * u * 0.5, p.y + u * 0.6, 430); this.o.sound("cle"); this.eclats(p.x, p.y - u * 0.4, e.n === 0 ? 4 : 10, e.n === 0 ? C.lueur : C.menthe); await this.wait(120); await this.marche(e.s, x, y, 340); }, 130);
    for (const e of ev.filter((x) => ["repousse", "ouvert", "phare", "grille-parait"].includes(x.k))) {
      if (e.k === "grille-parait") { const p = this.grille(); this.o.sound("grille"); this.voile(C.lueur, 0.6, 620); this.eclats(p.x, p.y - u * 0.6, 24); await this.wait(420); continue; }
      const p = this.mid(e.t!); if (e.k === "repousse") { this.o.sound("papier"); const q = this.signe("feuille", p.x, p.y, this.px(30, 46), C.encre, MATS.haie[1]).setDepth(700).setScale(0.05); await this.move(q, { scale: 1 / this.k }, 260, "Back.easeOut"); await this.wait(120); } else if (e.k === "ouvert") { this.o.sound("porte"); this.eclats(p.x, p.y - u * 0.5, 26); this.pop(p.x, p.y - u, "✓", C.menthe); await this.wait(320); } else { this.o.sound("lampe"); const list = [e.t!, ...(e.n === undefined ? [] : [e.n])].map((i) => this.rai(i, 0.5).setDepth(300).setAlpha(0)); await this.move(list, { alpha: 1 }, 260); await this.wait(240); }
    }
    if (ev.some((e) => e.k === "grande-grille")) { const p = this.grille(); this.o.sound("grille"); this.voile(C.lueur, 0.9, 900); this.eclats(p.x, p.y - u, 34); await Promise.all([...this.crew.entries()].slice(0, 10).map(([i], k) => this.wait(k * 60).then(() => this.marche(i, p.x, p.y - u * 0.2, 620)))); }
    await this.wait(460);
  }
}
