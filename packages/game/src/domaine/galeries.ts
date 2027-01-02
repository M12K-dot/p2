import type { domaine } from "@p2/pedagogy/client";
import { arbre, lanterne, reverbere } from "./decor";
import { C, MATS, disc, mix, stroke } from "./iso";
import { DuskScene, type Img } from "./stage";
import type { SceneEvent } from "./types";

type Pick = { creuser?: number; surveiller?: number; renseigner?: number; vote?: number | null };
/** La Taupe : trois galeries dans une motte de terre coupée en deux ; le conseil se tient autour d'une lanterne. */
export class GaleriesScene extends DuskScene {
  private get w() { return this.m.world as domaine.TaupeView; }
  private g() { const top = this.px(76, 118), foot = this.px(8, 18), x0 = this.px(66, 150), x1 = this.W - this.px(40, 100), h = (this.H - top - foot) / 3; return { top, x0, x1, h, len: x1 - x0 }; }
  private gal(k: number) { const { top, h, x0, len } = this.g(), w = this.w, part = Math.min(1, w.posts[k]!.done / (w.need / 2.2)); return { y: top + h * (k + 0.5), h: h * 0.66, end: x0 + len * (0.2 + 0.72 * part), part }; }
  protected draw() { if (this.w.council) this.conseil(); else this.chantiers(); }
  private chantiers() {
    const w = this.w, { top, x0, x1, h } = this.g(), pick = this.m.pick as Pick | null, last = w.leaks.at(-1);
    this.fond((ink) => {
      this.ciel(ink, "nuit", top, { etoiles: 14, lune: [this.W * 0.06, top * 0.2, this.px(9, 16)] }); const g = this.iso(ink, this.px(17, 27), this.px(44, 110), top - this.px(30, 44)); g.box(-0.8, -0.8, 0, 1.6, 1.6, 1, MATS.rose); g.roof(-0.8, -0.8, 1, 1.6, 1.6, 0.8, MATS.tuile); arbre(g, 2.6, -1.2, -0.55, 0.9, 3);
      ink.poly([0, top - 10, this.W, top - 10, this.W, top, 0, top], MATS.herbe[0]); ink.poly([0, top - 2, this.W, top - 2, this.W, top + 7, 0, top + 7], MATS.herbe[1]); ink.poly([0, top + 6, this.W, top + 6, this.W, this.H, 0, this.H], MATS.terre[1]);
      for (let k = 1; k < 3; k++) { const pts = [0, top + h * k]; for (let i = 0; i <= 9; i++) pts.push((this.W * i) / 9, top + h * k + ((i * 29 + k * 11) % 4) * 3 - 4); pts.push(this.W, this.H, 0, this.H); ink.poly(pts, k === 1 ? mix(MATS.terre[1], MATS.terre[2], 0.5) : MATS.terre[2]); }
      for (let i = 0; i < 26; i++) { const x = (i * 71 + 17) % this.W, y = top + 18 + ((i * 47) % (this.H - top - 24)), r = 3 + (i % 4) * 1.6; ink.poly([x - r, y, x - r * 0.3, y - r * 0.8, x + r, y - r * 0.2, x + r * 0.5, y + r * 0.7, x - r * 0.6, y + r * 0.6], i % 3 ? "#bd7c80" : "#5f3b63", 0.6); }
      // le puits d'accès et ses échelles
      const sx = x0 - this.px(40, 78), sw = this.px(34, 58); ink.poly([sx, top - 8, sx + sw, top - 8, sx + sw, this.H - this.px(12, 24), sx, this.H - this.px(12, 24)], "#33203f"); for (let y = top; y < this.H - 20; y += this.px(12, 17)) ink.poly([sx + sw * 0.25, y, sx + sw * 0.75, y, sx + sw * 0.75, y + 3, sx + sw * 0.25, y + 3], MATS.bois[1]); for (const q of [0.22, 0.72]) ink.poly([sx + sw * q, top - 14, sx + sw * q + 4, top - 14, sx + sw * q + 4, this.H - this.px(14, 26), sx + sw * q, this.H - this.px(14, 26)], MATS.bois[0]);
      for (let k = 0; k < 3; k++) { const q = this.gal(k), a = sx + 4, b = q.end, y0 = q.y - q.h / 2, y1 = q.y + q.h / 2; ink.poly([a, y0, b - 12, y0, b, y0 + 10, b + 6, q.y, b, y1 - 6, b - 8, y1, a, y1], "#33203f"); ink.poly([a, y1 - this.px(7, 11), b - 4, y1 - this.px(7, 11), b - 8, y1, a, y1], "#5f3b63"); for (let x = x0 + 14; x < b - 18; x += this.px(58, 96)) { ink.poly([x, y0, x + 5, y0, x + 5, y1, x, y1], MATS.bois[1]); ink.poly([x - 6, y0, x + 12, y0, x + 12, y0 + 5, x - 6, y0 + 5], MATS.bois[0]); lanterne(ink, x + 20, y0 + 16, this.px(5, 8), C.lueur); }
        const ex = x1 + this.px(10, 24); ink.poly([ex, y0 + 2, ex + this.px(24, 50), y0 + 2, ex + this.px(24, 50), y1, ex, y1], "#a8c8ee"); ink.poly([ex, y1 - q.h * 0.3, ex + this.px(24, 50), y1 - q.h * 0.3, ex + this.px(24, 50), y1, ex, y1], MATS.herbe[1]); }
    });
    for (let k = 0; k < 3; k++) { const q = this.gal(k), on = pick?.creuser === k || pick?.renseigner === k; this.etiq(x0 + this.px(2, 6), q.y - q.h / 2 + 1, this.sujet(w.posts[k]!.subject), { ox: 0, size: this.px(10.5, 14), bg: on ? C.or : C.papier }).setDepth(300);
      if (on) { const f = this.signe("pioche", q.end - this.px(16, 26), q.y - 2, this.px(30, 46), C.papier).setDepth(250); this.loop(f, { angle: 26 }, 260); } if (last?.post === k && last.round >= w.round - 1) this.signe("serrurier", q.end + this.px(4, 10), q.y, this.px(26, 40), C.papier, C.corail).setDepth(260);
      this.hot((x0 + x1) / 2, q.y, x1 - x0, this.g().h - 2, { creuser: k }); this.amis((c) => c.creuser === k, q.end - 40, q.y + q.h / 2 - 5, this.px(22, 34)); }
    // le tunnel tout entier, en haut
    const bx = this.px(92, 230), bw = this.W - bx - this.px(56, 130); this.crans(bx, this.px(14, 26), bw, this.px(13, 18), w.total / w.need, C.menthe, 10).setDepth(300); this.signe("grille", bx + bw + this.px(16, 26), this.px(19, 34), this.px(26, 40), C.papier).setDepth(301);
    // tout le monde en surface ; on descend au récit
    this.rang(this.m.seats.filter((s) => !w.agents[s.i]!.away), top - this.px(3, 4), this.px(46, 72), { from: this.px(74, 170), to: this.W - this.px(4, 30), depth: 320, gap: 0.42, pose: (s) => ({ ghost: w.agents[s.i]!.shown }) });
    if (this.m.can) for (const s of this.m.seats) { const c = this.crew.get(s.i); if (!c || s.me || w.agents[s.i]!.shown || c.img.alpha < 0.5) continue; const on = pick?.surveiller === s.i; if (on) this.signe("oeil", c.x, c.y - c.h * 1.15, this.px(26, 38)).setDepth(400); this.hot(c.x, c.y - c.h / 2, c.h * 0.5, c.h, { surveiller: s.i }, true); }
    this.marques();
  }
  /** Ce que je sais des autres, et moi, si je suis la taupe. Rien de tout cela n'arrive aux autres écrans. */
  private marques() { const w = this.w; for (const s of this.m.seats) { const c = this.crew.get(s.i), a = w.agents[s.i]!; if (!c || c.img.alpha < 0.3) continue; const last = [...w.known].reverse().find((k) => k.who === s.i); if (a.mole) this.signe("ombre", c.x + c.h * 0.22, c.y - c.h * 0.2, this.px(17, 26), C.corail).setDepth(520); else if (last) this.signe("oeil", c.x + c.h * 0.22, c.y - c.h * 0.2, this.px(17, 26), last.mole ? C.corail : C.menthe).setDepth(520); } }
  private seat(i: number) { const n = this.m.seats.length, me = this.m.me ?? 0, a = Math.PI / 2 + (((i - me + n) % n) / n) * Math.PI * 2; return { x: this.W / 2 + Math.cos(a) * this.W * this.px(0.37, 0.32), y: this.H * 0.55 + Math.sin(a) * this.H * 0.28 }; }
  private conseil() {
    const w = this.w, pick = this.m.pick as Pick | null, cx = this.W / 2, cy = this.H * 0.52;
    this.fond((ink) => { ink.poly([0, 0, this.W, 0, this.W, this.H, 0, this.H], "#2a1d3f"); for (let i = 5; i > 0; i--) ink.poly(disc(cx, cy, this.W * (0.13 + i * 0.09), this.H * (0.13 + i * 0.1), 40), ["#ffe9a3", "#f2a878", "#a4657a", "#5f3b63", "#3d2850"][i - 1]!); for (let i = 0; i < 9; i++) { const x = (this.W * (i + 0.5)) / 9; ink.poly([x - 16, 0, x + 16, 0, x + 4, this.px(20, 40) + ((i * 13) % 20), x - 4, this.px(26, 50)], "#1d1536"); } });
    const l = this.sprite(cx, cy + this.px(16, 26), [-90, -130, 90, 40], (ink) => reverbere(this.iso(ink, this.px(34, 56), 0, 0), 0, 0, 0, { on: true, k: 1.1 })).setDepth(100); this.loop(l, { scaleY: l.scaleY * 1.02 }, 700);
    const n = this.m.seats.length, h = this.px(n > 8 ? 50 : 60, 94); this.m.seats.forEach((s) => { const p = this.seat(s.i), a = w.agents[s.i]!; this.poser(s, p.x, p.y + h * 0.45, h * (s.me ? 1.1 : 1), { ghost: a.shown }, 60 + Math.round(p.y)); const on = pick?.vote === s.i, sus = w.leaks.filter((k) => k.who.includes(s.i)).length; if (!s.me && !a.shown) { this.rond(p.x, p.y + h * 0.45, h * 0.36, on)?.setDepth(50); this.hot(p.x, p.y, h * 0.7, h * 1.1, { vote: s.i }); } if (!s.me) this.etiq(p.x, p.y + h * 0.45 + this.px(11, 17), s.short, { size: this.px(10, 13), plain: true, bg: on ? C.or : C.papier }).setDepth(600); if (sus) this.points(p.x, p.y - h * 0.78, Math.min(5, sus), sus, this.px(3.4, 5), C.corail).setDepth(601); });
    if (typeof pick?.vote === "number") this.rayon(this.m.me ?? 0, pick.vote, C.or); this.marques();
  }
  private rayon(a: number, b: number, col: string): Img { const p = this.de(a), q = this.de(b); return this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { const n = 12; for (let i = 1; i < n; i += 2) { const t = i / n, v = (i + 1) / n; stroke(ink, [p.x + (q.x - p.x) * t, p.y - p.h * 0.5 + (q.y - q.h * 0.5 - p.y + p.h * 0.5) * t, p.x + (q.x - p.x) * v, p.y - p.h * 0.5 + (q.y - q.h * 0.5 - p.y + p.h * 0.5) * v], 4, col); } }).setDepth(590); }
  protected async tell(ev: SceneEvent[]) {
    if (this.w.council) {
      await this.cascade(ev.filter((e) => e.k === "vote"), async (e) => { this.o.sound("compte"); this.rayon(e.s!, e.o!, C.papier); await this.wait(260); }, 150);
      const r = ev.find((e) => ["taupe-vue", "innocent", "partage"].includes(e.k)); await this.wait(260);
      if (r?.o !== undefined) { const c = this.de(r.o), good = r.k === "taupe-vue"; this.o.sound(good ? "cle" : "alarme"); this.voile(good ? C.or : C.prune, 0.5, 520); this.pop(c.x, c.y - c.h, good ? "!" : "?", good ? C.or : C.papier, this.px(22, 30)); if (good) this.eclats(c.x, c.y - c.h * 0.5, 26); else if (c.img) await this.move(c.img, { alpha: 0.3 }, 420); }
      await this.wait(620); return;
    }
    await this.cascade(ev.filter((e) => e.k === "creuse"), async (e) => { const q = this.gal(e.t!), c = this.de(e.s), i = e.s!; this.nom(c.x, c.y, i); this.o.sound("terre"); c.img?.setDepth(330); await this.marche(i, this.g().x0 - this.px(24, 50), c.y, 160); const y = q.y + q.h / 2 - 3; if (c.img) { void this.move(c.img, { scale: c.img.scale * Math.min(1, (q.h * 0.95) / c.h) }, 260); await this.marche(i, this.g().x0 - this.px(24, 50), y, 260); await this.marche(i, q.end - this.px(14, 24) - (i % 4) * this.px(12, 20), y, 380); } this.eclats(q.end, q.y, 6, MATS.bois[1]); }, 110);
    for (const e of ev.filter((x) => x.k === "pris" || x.k === "rien-vu")) { const c = this.de(e.o), q = this.signe("oeil", c.x, c.y - c.h, this.px(30, 46), e.k === "pris" ? C.corail : C.menthe).setDepth(800); this.o.sound(e.k === "pris" ? "alarme" : "chuchote"); await this.move(q, { scale: q.scale * 1.5 }, 240); await this.wait(420); q.destroy(); }
    for (const e of ev.filter((x) => x.k === "gene" || x.k === "scelle" || x.k === "eboule" || x.k === "avance")) { const q = this.gal(e.t!); if (e.k === "gene") { const c = this.de(e.s); this.nom(c.x, c.y, e.s!); this.o.sound("chuchote"); const o = this.signe("ombre", c.x, c.y - c.h * 0.6, this.px(28, 44), C.corail).setDepth(700); await this.move(o, { x: q.end, y: q.y }, 420); await this.move(o, { alpha: 0 }, 300); o.destroy(); } else if (e.k === "eboule") { this.o.sound("terre"); this.eclats(q.end, q.y, 20, MATS.terre[2]); this.secoue(5); this.pop(q.end, q.y - q.h * 0.4, `-${Math.round(e.n! * 10) / 10}`, C.corail, this.px(12, 16)); await this.wait(300); } else if (e.k === "scelle") { this.o.sound("grille"); this.voile(C.lueur, 0.45, 420); const s = this.signe("serrurier", q.end, q.y - 60, this.px(34, 54), C.papier, C.corail).setDepth(700); await this.move(s, { y: q.y }, 240, "Bounce.easeOut"); this.secoue(7); await this.wait(360); } else { this.eclats(q.end, q.y, 14, C.menthe); this.pop(q.end, q.y - q.h * 0.4, `+${Math.round(e.n! * 10) / 10}`, C.menthe, this.px(12, 16)); await this.wait(110); } }
    if (ev.some((e) => e.k === "conseil")) { this.o.sound("compte"); this.voile(C.ombre, 0.8, 700); } await this.wait(460);
  }
}
