import type { domaine } from "@p2/pedagogy/client";
import { arbre, boule, feu, tente, type Signe } from "./decor";
import { C, MATS, disc, stroke } from "./iso";
import { DuskScene, type Heure } from "./stage";
import type { SceneEvent } from "./types";

export const TACHES = ["eau", "baies", "bois", "abri", "piste", "soin"] as const satisfies readonly Signe[];
const PLACES: readonly (readonly [number, number])[] = [[1.05, 4.15], [4.85, 1.1], [1.2, 1.1], [3.75, 2.25], [5.2, 3.95], [2.75, 3.95]];
type Pick = { faire: number };
/** La Survie en forêt : une clairière, un feu, et un ciel qui s'annonce. */
export class ClairiereScene extends DuskScene {
  private get w() { return this.m.world as domaine.ForetView; }
  private g() { const foot = this.px(58, 84), top = this.px(36, 50), u = Math.min(this.W / 12.4, (this.H - foot - top) / 6.2); return { foot, top, u, ox: this.W / 2, oy: top + Math.max(u * 0.35, (this.H - foot - top - 6 * u) / 2) }; }
  private pt(x: number, y: number, z = 0) { const { u, ox, oy } = this.g(); return { x: ox + (x - y) * u, y: oy + ((x + y) * u) / 2 - z * u }; }
  protected draw() {
    const w = this.w, { foot, top, u, ox, oy } = this.g(), pick = this.m.pick as Pick | null, hour: Heure = w.dusk ? "soir" : w.sky >= 2 ? "brume" : "bois", dim = w.dusk ? 0.16 : 0;
    this.fond((ink) => {
      this.ciel(ink, hour, this.H, {}); const g = this.iso(ink, u, ox, oy, dim);
      for (let i = 0; i < this.px(9, 14); i++) { const x = (this.W * (i + 0.2)) / this.px(9, 14), h = u * (2.6 + ((i * 37) % 4) * 0.5), y = top + u * 2.1; ink.poly([x - h * 0.28, y + u, x, y - h * 0.7, x, y + u * 1.1], "#3a6f86"); ink.poly([x + h * 0.28, y + u, x, y - h * 0.7, x, y + u * 1.1], "#2f5876"); }
      g.box(0, 0, -0.5, 6, 5.2, 0.5, MATS.terre); g.box(0, 0, -0.14, 6, 5.2, 0.14, MATS.herbe); for (let i = 0; i < 14; i++) { const p = g.at(0.5 + ((i * 1.7) % 5), 0.5 + ((i * 1.1) % 4.2)); ink.poly([p.x - 5, p.y, p.x, p.y - 7, p.x + 1, p.y], g.shade(MATS.haie[1]), 0.6); }
      // l'eau, dans un coin ; le chemin, dans l'autre
      const q = this.pt(1, 4.1); ink.poly(disc(q.x, q.y, u * 1.05, u * 0.52), g.shade(MATS.eau[1])); ink.poly(disc(q.x - u * 0.1, q.y - u * 0.05, u * (0.4 + 0.5 * Math.min(1, w.site[0]! / 4)), u * (0.18 + 0.24 * Math.min(1, w.site[0]! / 4))), MATS.eau[0]); stroke(ink, [q.x - u * 0.5, q.y, q.x - u * 0.1, q.y], 3, C.papier);
      for (let i = 0; i < 4; i++) { const p = this.pt(4.3 + i * 0.5, 4.1 + (i % 2) * 0.14); ink.poly(disc(p.x, p.y, u * 0.2, u * 0.1), g.shade(MATS.or[0])); }
      for (const [x, y, k, z] of [[0.35, 0.35, 1.15, 3], [2.6, 0.3, 1, 0], [0.3, 2.6, 1, 3], [5.6, 0.35, 0.9, 2]] as const) arbre(g, x, y, 0, k, z);
      // baies, bois, tente, feu
      boule(g, 4.7, 1.2, 0.25, 0.42, MATS.haie); boule(g, 5.15, 0.95, 0.2, 0.34, MATS.haie); for (let i = 0; i < Math.min(9, Math.ceil(w.site[1]! * 2.2)); i++) { const p = g.at(4.55 + ((i * 0.21) % 0.7), 1.25 - ((i * 0.13) % 0.35), 0.16 + ((i * 0.17) % 0.5)); ink.poly(disc(p.x, p.y, u * 0.075), C.corail); }
      for (let i = 0; i < Math.min(6, Math.ceil(w.site[2]! * 1.4)); i++) { const r = Math.floor(i / 3); g.box(0.75 + (i % 3) * 0.3 + r * 0.12, 0.8, r * 0.24, 0.24, 1, 0.22, MATS.bois); }
      tente(g, 3.75, 2.2, 0, 1.15, w.stock[3]! / Math.max(1.2, w.needs[3]!));
      if (w.sky === 2 || w.sky === 3) for (let i = 0; i < 70; i++) { const x = (i * 71) % this.W, y = (i * 43) % (this.H - foot); ink.poly([x, y, x + 2, y, x - 4, y + 15, x - 6, y + 15], C.papier, 0.34); }
    });
    const f = this.pt(2.75, 3.3), fire = this.sprite(f.x, f.y, [-u, -u * 1.5, u, u * 0.3], (ink) => feu(ink, 0, 0, u * 0.62, w.dusk ? 0.9 : 0.35)).setDepth(60); this.loop(fire, { scaleY: fire.scaleY * 1.1 }, 260);
    TACHES.forEach((k, i) => {
      const p = this.pt(...PLACES[i]!), on = pick?.faire === i, off = (i < 3 && w.site[i]! < 0.05) || (i === 5 && w.fatigue <= 0), s = this.px(30, 46); if (!off) this.rond(p.x, p.y, u * 0.95, on)?.setDepth(50);
      const c = this.add.container(p.x, p.y - u * 0.95).setDepth(300 + i), bub = this.add.graphics(); bub.fillStyle(0x1d1536, 0.3); bub.fillCircle(0, 3, s * 0.64); bub.fillStyle(on ? 0xffc857 : 0xfff6ea); bub.fillCircle(0, 0, s * 0.64); bub.fillTriangle(-6, s * 0.56, 6, s * 0.56, 0, s * 0.84); c.add([bub, this.signe(k, 0, 0, s, C.encre, k === "eau" ? C.ciel : C.or)]); if (off) c.setAlpha(0.4);
      if (!off) { this.etiq(p.x, p.y + u * 0.3, this.sujet(w.jobs[i]!.subject), { size: this.px(10, 13.500), plain: true, bg: on ? C.or : C.papier, max: u * 2.3 }).setDepth(310 + i); this.hot(p.x, p.y - u * 0.5, u * 1.9, u * 1.9, { faire: i }); } if (i === 4 && w.trail > 0) this.crans(p.x - u * 0.7, p.y + u * 0.52, u * 1.4, 7, w.trail / w.trailNeed, C.menthe).setDepth(320); this.amis((x) => x.faire === i, p.x - u * 0.9, p.y + u * 0.05, this.px(24, 36));
    });
    // en haut : le jour, le ciel du soir, ce que la nuit demandera
    const y = this.px(17, 25), R = this.px(13, 19), sky = (k: number, x: number, r: number) => this.sprite(x, y, [-r, -r, r, r], (ink) => { ink.poly(disc(0, 0, r), k >= 2 ? "#5b6fa8" : k === 1 ? "#3a4f96" : "#2b2358"); if (k === 0) { ink.poly(disc(0, 0, r * 0.55), C.or); ink.poly(disc(r * 0.24, -r * 0.14, r * 0.46), "#2b2358"); } if (k === 1) for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; stroke(ink, [0, 0, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66], r * 0.13, C.papier); } if (k >= 2) { ink.poly(disc(-r * 0.2, -r * 0.2, r * 0.36), C.papier); ink.poly(disc(r * 0.24, -r * 0.16, r * 0.3), C.papier); if (k === 2) for (const q of [-0.3, 0, 0.3]) stroke(ink, [q * r, r * 0.2, q * r - r * 0.12, r * 0.56], r * 0.12, C.ciel); else ink.poly([0, 0, r * 0.3, 0, r * 0.06, r * 0.34, r * 0.3, r * 0.34, -r * 0.16, r * 0.84, 0, r * 0.44, -r * 0.2, r * 0.44], C.or); } }).setDepth(500);
    const band = this.add.graphics().setDepth(490); band.fillStyle(0x2b1f47, 0.82); band.fillRect(0, 0, this.W, y * 2); this.text(this.px(20, 40), y, `${w.day}/${w.days}`, this.px(14, 19), C.papier, { weight: 850 }).setDepth(500); sky(w.sky, this.px(56, 100), R); if (w.tomorrow !== null) sky(w.tomorrow, this.px(84, 142), R * 0.7).setAlpha(0.75);
    const x0 = this.px(108, 220), gap = (this.W - x0 - this.px(4, 60)) / 4; w.needs.forEach((need, i) => { const x = x0 + gap * i, has = w.stock[i]!, ok = has >= need - 0.05; this.signe(TACHES[i]!, x + this.px(10, 16), y, this.px(19, 28), C.papier, i === 0 ? C.ciel : C.or).setAlpha(need > 0 || has > 0 ? 1 : 0.35).setDepth(500); const say = (v: number) => String(Math.round(v * 10) / 10).replace(".", this.mot("virgule")); this.text(x + this.px(22, 34), y, need > 0 ? `${say(has)}/${say(need)}` : say(has), this.px(11.5, 16), need <= 0 ? "#a98bd6" : ok ? "#a9e0b4" : C.or, { ox: 0, weight: 800 }).setDepth(500); });
    this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { ink.poly([0, this.H - foot * 0.5, this.W, this.H - foot * 0.5, this.W, this.H, 0, this.H], "#2f5876"); ink.poly([0, this.H - foot * 0.5, this.W, this.H - foot * 0.5, this.W, this.H - foot * 0.5 + 5, 0, this.H - foot * 0.5 + 5], MATS.haie[1]); }).setDepth(100);
    this.rang(this.m.seats, this.H - this.px(7, 11), this.px(56, 82), { from: this.px(6, 120), to: this.W - this.px(104, 260), depth: 200, gap: 0.42 }); const bx = this.W - this.px(98, 240); this.signe("soin", bx + this.px(4, 10), this.H - this.px(18, 26), this.px(22, 34)).setDepth(400); this.crans(bx + this.px(18, 34), this.H - this.px(24, 34), this.px(74, 170), this.px(13, 17), w.fatigue / w.fatigueMax, w.fatigue > w.fatigueMax * 0.6 ? C.corail : C.or, Math.round(w.fatigueMax), C.prune).setDepth(400);
  }
  protected async tell(ev: SceneEvent[]) {
    const { u } = this.g();
    await this.cascade(ev.filter((e) => ["recolte", "abri", "piste", "soigne"].includes(e.k)), async (e) => { const c = this.de(e.s), p = this.pt(...PLACES[e.t!]!), x = c.x, y = c.y; this.nom(c.x, c.y, e.s); c.img?.setDepth(210); await this.marche(e.s, p.x + ((e.s! % 3) - 1) * u * 0.4, p.y + u * 0.3, 430); this.o.sound((["eau", "papier", "bois", "bois", "pas", "feu"] as const)[e.t!]!); this.eclats(p.x, p.y - 14, 8, e.t === 0 ? C.ciel : e.t === 1 ? C.corail : C.or); if (e.t! < 3) await this.lance(TACHES[e.t!]!, p, { x: this.px(118, 236) + ((this.W - this.px(112, 280)) / 4) * e.t!, y: this.px(17, 25) }, this.px(24, 36), 420); else await this.wait(260); await this.marche(e.s, x, y, 340); }, 140);
    if (ev.some((e) => e.k === "clairiere")) { this.o.sound("vent"); this.voile("#5fb79c", 1, 700); await this.wait(420); }
    const night = ev.find((e) => e.k === "nuit");
    if (night) {
      const d = this.add.rectangle(0, 0, this.W, this.H, 0x1f1a45, 1).setOrigin(0).setDepth(700).setAlpha(0); this.o.sound(night.x === "orage" || night.x === "pluie" ? "eau" : "vent"); await this.move(d, { alpha: 0.78 }, 420); const f = this.pt(2.75, 3.3), glow = this.add.circle(f.x, f.y - u * 0.3, u * 2, 0xffc857, 0.3).setDepth(701); this.loop(glow, { scale: 1.1 }, 300);
      if (night.x === "orage") { this.voile(C.papier, 0.8, 240); this.secoue(4); } await this.wait(360);
      for (const e of ev.filter((x) => x.k === "manque")) { const q = this.signe(TACHES[e.t!]!, this.W / 2, this.H * 0.4, this.px(54, 84), C.papier, C.corail).setDepth(710); this.o.sound("alarme"); this.pop(this.W / 2 + 30, this.H * 0.4 - 20, "-", C.corail); await this.move(q, { alpha: 0, y: q.y - 24 }, 560); }
      if (ev.some((e) => e.k === "bonne-nuit")) { this.o.sound("feu"); this.eclats(f.x, f.y - u, 22, C.or); await this.wait(320); } await this.move([d, glow], { alpha: 0 }, 420);
    }
    if (ev.some((e) => e.k === "route")) { this.o.sound("porte"); this.voile(C.lueur, 0.8, 800); const p = this.pt(5.6, 4.1); await Promise.all(this.m.seats.slice(0, 8).map((s, i) => this.marche(s.i, p.x - i * 12, p.y, 700))); }
    await this.wait(460);
  }
}
