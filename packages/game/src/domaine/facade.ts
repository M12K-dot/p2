import type { domaine } from "@p2/pedagogy/client";
import { signe, type Signe } from "./decor";
import { C, MATS, mix } from "./iso";
import { DuskScene, type Img } from "./stage";
import type { SceneEvent } from "./types";

export const NOTES = ["plan", "horaire", "cle"] as const satisfies readonly Signe[];
/** La Collecte d'informations : la façade du manoir, douze fenêtres, des rideaux qui bougent. */
export class FacadeScene extends DuskScene {
  private get w() { return this.m.world as domaine.CollecteView; }
  private curtains = new Map<number, Img[]>();
  private g() { const foot = this.px(96, 138), x0 = this.px(14, 90), W = this.W - x0 * 2, top = this.px(26, 48), cw = W / 4, ch = (this.H - foot - top) / 3; return { x0, W, top, cw, ch, foot, base: this.H - foot }; }
  private win(i: number) { const { x0, top, cw, ch } = this.g(), w = Math.min(cw * 0.8, ch * 1.5), h = ch * 0.74; return { x: x0 + cw * ((i % 4) + 0.5), y: top + ch * (Math.floor(i / 4) + 0.5), w, h }; }
  private malle() { return { x: this.W - this.px(44, 110), y: this.H - this.px(14, 24) }; }
  private haie() { return { x: this.px(44, 110), y: this.H - this.px(14, 24) }; }
  protected draw() {
    const w = this.w, { x0, W, top, base, cw } = this.g(), pick = this.m.pick as { fenetre?: number; pres?: boolean; abri?: true; fondre?: true } | null; this.curtains = new Map();
    this.fond((ink) => {
      this.ciel(ink, "nuit", this.H, { etoiles: 26 }); const x1 = x0 + W, eave = top - this.px(4, 8);
      // le mur, sa tranche dans l'ombre, le toit à redents
      ink.poly([x0, eave, x1, eave, x1, base + 8, x0, base + 8], MATS.rose[1]); ink.poly([x0, eave, x0 + W * 0.5, eave, x0 + W * 0.5, base + 8, x0, base + 8], mix(MATS.rose[1], MATS.rose[0], 0.35)); ink.poly([x1, eave, x1 + 10, eave + 6, x1 + 10, base + 8, x1, base + 8], MATS.rose[2]);
      ink.poly([x0 - 10, eave, x1 + 14, eave, x1 - W * 0.06, 0, x0 + W * 0.06, 0], MATS.tuile[1]); ink.poly([x0 + W / 2, eave, x1 + 14, eave, x1 - W * 0.06, 0, x0 + W / 2, 0], MATS.tuile[2]); ink.poly([x0 - 10, eave, x1 + 14, eave, x1 + 12, eave + 6, x0 - 8, eave + 6], C.prune);
      for (let r = 1; r < 3; r++) { const y = this.g().top + this.g().ch * r; ink.poly([x0, y - 2, x1, y - 2, x1, y + 3, x0, y + 3], MATS.rose[0]); }
      // les colonnes dont les rideaux bougent sont soulignées d'un filet de lumière
      for (const c of w.doubt) ink.poly([x0 + cw * c + 2, top, x0 + cw * (c + 1) - 2, top, x0 + cw * (c + 1) - 2, base, x0 + cw * c + 2, base], C.encre, 0.2);
      ink.poly([0, base + 6, this.W, base + 6, this.W, this.H, 0, this.H], "#2f6179"); ink.poly([0, base + 6, this.W, base + 6, this.W, base + 14, 0, base + 14], "#3f8d8f");
      for (let i = 0; i < 7; i++) { const x = (this.W * (i + 0.3)) / 7; ink.poly([x, base + 7, x + 34, base + 7, x + 24, this.H, x - 26, this.H], "#377585", 0.55); }
    });
    w.windows.forEach((x, i) => {
      const p = this.win(i), on = pick?.fenetre === i, moving = w.doubt.includes(i % 4);
      this.sprite(p.x, p.y, [-p.w / 2 - 6, -p.h / 2 - 6, p.w / 2 + 6, p.h / 2 + 10], (ink) => {
        const a = p.w / 2, b = p.h / 2; ink.poly([-a - 4, -b - 4, a + 4, -b - 4, a + 4, b + 4, -a - 4, b + 4], on ? C.corail : C.papier); ink.poly([-a - 6, b + 3, a + 6, b + 3, a + 6, b + 8, -a - 6, b + 8], on ? C.corail : MATS.creme[1]); ink.poly([-a, -b, a, -b, a, b, -a, b], moving ? "#ffd57c" : C.lueur); ink.poly([-a, b * 0.35, a, b * 0.35, a, b, -a, b], C.or, 0.45);
      });
      const s = Math.min(p.h * 0.72, p.w * 0.5); this.signe(NOTES[x.kind]!, p.x, p.y - p.h * 0.1, s).setDepth(10);
      const drape = [-1, 1].map((d) => { const q = this.sprite(p.x + (d * p.w) / 2, p.y - p.h / 2, [d > 0 ? -p.w * 0.27 : 0, 0, d > 0 ? 0 : p.w * 0.27, p.h], (ink) => { const v = p.w * 0.25 * -d; ink.poly([0, 0, v, 0, v * 0.9, p.h * 0.5, v * 0.5, p.h, 0, p.h], C.corail); ink.poly([0, 0, v * 0.4, 0, v * 0.3, p.h, 0, p.h], "#b83e5f"); }).setDepth(12); if (moving) this.loop(q, { scaleX: q.scaleX * 1.5 }, 520 + i * 23); return q; }); this.curtains.set(i, drape);
      { const r = this.px(3.4, 5), wd = x.worth * r * 2.7 + r * 1.6, hx = p.x + p.w * 0.5 - wd / 2 - 2, hy = p.y - p.h / 2 + r * 1.6 + 2, q = this.add.graphics().setDepth(19); q.fillStyle(0xfff6ea); q.fillRect(hx - wd / 2, hy - r * 1.7, wd, r * 3.4); this.points(hx, hy, x.worth, x.worth, r, C.corail).setDepth(20); }
      this.etiq(p.x, p.y + p.h / 2 - 1, this.sujet(x.subject), { size: this.px(10.5, 14), max: p.w * 0.86, plain: true, bg: on ? C.or : C.papier }).setDepth(22);
      if (on) this.signe(pick!.pres ? "loupe" : "eclaireur", p.x - p.w * 0.38, p.y - p.h * 0.3, this.px(26, 40), C.encre, C.or).setDepth(26);
      this.hot(p.x, p.y, p.w, p.h, { fenetre: i, pres: on ? !pick!.pres : false });
    });
    // l'œil : l'attention qu'on attire ; la malle : ce qui est à l'abri ; la haie : se faire oublier
    const m = this.malle(), t = this.haie(), z = this.px(1, 1.6);
    this.sprite(m.x, m.y, [-44 * z, -52 * z, 44 * z, 8 * z], (ink) => { const g = this.iso(ink, 34 * z, 0, -20 * z); g.box(-0.55, -0.35, 0, 1.1, 0.7, 0.55, MATS.bois); g.left(-0.1, 0.35, 0.2, 0.2, 0.25, MATS.or[0]); g.box(-0.6, -0.4, 0.55, 1.2, 0.8, 0.2, MATS.corail); }).setDepth(80);
    this.sprite(t.x, t.y, [-46 * z, -44 * z, 46 * z, 8 * z], (ink) => { const g = this.iso(ink, 34 * z, 0, -16 * z); g.box(-0.8, -0.3, 0, 1.6, 0.6, 0.55, MATS.haie); g.top(-0.7, -0.2, 0.55, 1.4, 0.4, "#86d6a6"); }).setDepth(130);
    if (w.mine) {
      const q = w.mine, some = q.notes.some((n) => n > 0); if (some) { this.rond(m.x, m.y - 14 * z, 40 * z, !!pick?.abri)?.setDepth(79); this.hot(m.x, m.y - 20 * z, 84 * z, 60 * z, { abri: true }); } if (q.attention > 0) { this.rond(t.x, t.y - 10 * z, 44 * z, !!pick?.fondre)?.setDepth(79); this.hot(t.x, t.y - 16 * z, 88 * z, 56 * z, { fondre: true }); }
      this.etiq(m.x, m.y - 56 * z, `${Math.floor(q.points)}/${w.goal}`, { size: this.px(12, 17), plain: true, bg: q.points >= w.goal ? C.menthe : C.papier }).setDepth(140);
      this.signe("oeil", t.x - this.px(22, 36), t.y - 52 * z, this.px(26, 38)).setDepth(140); this.points(t.x + this.px(20, 34), t.y - 52 * z, Math.min(8, w.attentionMax), (q.attention / w.attentionMax) * Math.min(8, w.attentionMax), this.px(3.4, 5), C.corail).setDepth(140);
      // les notes qu'on a sur soi
      const mid = this.W / 2, d = this.px(46, 74); NOTES.forEach((k, i) => { const x = mid + (i - 1) * d; this.signe(k, x - this.px(8, 12), this.H - this.px(12, 20), this.px(22, 34)).setAlpha(q.notes[i]! > 0 ? 1 : 0.35).setDepth(210); this.text(x + this.px(12, 18), this.H - this.px(12, 20), String(Math.floor(q.notes[i]!)), this.px(14, 20), C.papier, { weight: 800 }).setDepth(210); });
    }
    this.rang(this.m.seats, this.H - this.px(26, 42), this.px(56, 82), { from: t.x + 40 * z, to: m.x - 40 * z, depth: 100 }); this.phalenes(this.W * 0.3, base + this.px(14, 20), 1);
  }
  protected async tell(ev: SceneEvent[]) {
    await this.cascade(ev.filter((e) => ["note", "abri", "fondre"].includes(e.k)), async (e) => {
      const a = this.de(e.s), me = e.s === this.m.me; this.hop(e.s);
      if (e.k === "note") { const p = this.win(e.t!); this.o.sound("papier"); await this.lance(NOTES[this.w.windows[e.t!]!.kind]!, p, { x: a.x, y: a.y - a.h * 0.7 }, this.px(26, 38), 460); if (me) this.pop(a.x, a.y - a.h, `+${Math.round(e.n! * 10) / 10}`); }
      else if (e.k === "abri") { const m = this.malle(); this.o.sound("bois"); await this.lance("plan", { x: a.x, y: a.y - a.h * 0.7 }, { x: m.x, y: m.y - 26 }, this.px(26, 38), 420); this.eclats(m.x, m.y - 30, 12); if (me) this.pop(m.x, m.y - 60, `+${Math.floor(e.n!)}`, C.menthe); }
      else { this.o.sound("vent"); if (a.img) await this.move(a.img, { alpha: 0.35 }, 260); await this.wait(200); if (a.img) await this.move(a.img, { alpha: 1 }, 260); }
    }, 130);
    const r = ev.find((e) => e.k === "rideau");
    if (r) { // le rideau s'ouvre : on voit enfin quelle colonne cachait un regard
      this.o.sound("alarme"); await Promise.all([0, 1, 2].map(async (row) => { const i = row * 4 + r.t!, p = this.win(i), eye = this.signe("oeil", p.x, p.y - p.h * 0.1, Math.min(p.h * 0.8, 70)).setDepth(400).setScale(0.01); const z = this.curtains.get(i) ?? []; this.tweens.killTweensOf(z); await Promise.all(z.map((q) => this.move(q, { scaleX: q.scaleX * 0.4 }, 180))); await this.move(eye, { scale: 1 / this.k }, 200, "Back.easeOut"); }));
      for (const e of ev.filter((x) => x.k === "regard")) this.pop(this.de(e.s).x, this.de(e.s).y - this.de(e.s).h, "!", C.or); await this.wait(420);
    }
    for (const e of ev.filter((x) => x.k === "confisque")) { const a = this.de(e.s); this.nom(a.x, a.y + 4, e.s); if (e.s === this.m.me) { this.o.sound("alarme"); this.secoue(6); } await this.lance("plan", { x: a.x, y: a.y - a.h }, { x: a.x, y: -30 }, this.px(28, 40), 520); }
    await this.cascade(ev.filter((e) => e.k === "fond-de-poche"), (e) => { if (e.s === this.m.me) this.pop(this.de(e.s).x, this.de(e.s).y - this.de(e.s).h, `+${Math.floor(e.n!)}`); }, 60); await this.wait(460);
  }
}
