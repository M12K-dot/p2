import type { domaine } from "@p2/pedagogy/client";
import type { Signe } from "./decor";
import { C, MATS, disc, mix } from "./iso";
import { DuskScene, type Img } from "./stage";
import type { SceneEvent } from "./types";

export const INDICES = ["vent", "pas", "serrure", "lueur"] as const satisfies readonly Signe[];
type Pick = { verifier?: number; signe?: number; sortir?: number };
const TEINTE = [MATS.lilas, MATS.eau, MATS.rose] as const;
/** La Fausse sortie : des couloirs de trois portes, et quatre signes à vérifier sur chacune. */
export class ArchesScene extends DuskScene {
  private get w() { return this.m.world as domaine.SortieView; }
  private leaves: Img[] = [];
  private g() { const foot = this.px(58, 84), n = this.w.wings, top = this.px(4, 10), wide = this.big && n === 3, cols = this.big ? n : 1, rows = this.big ? 1 : n, x0 = this.px(4, 20), cw = (this.W - x0 * 2) / cols, rh = (this.H - foot - top) / rows; return { foot, n, top, cols, rows, x0, cw, rh, wide }; }
  private wing(k: number) { const { cols, x0, cw, rh, top } = this.g(); return { x: x0 + (k % cols) * cw, y: top + Math.floor(k / cols) * rh, w: cw, h: rh }; }
  private door(d: number) { const a = this.wing(Math.floor(d / 3)), s = this.sg(), dw = Math.min(a.w / 3.6, this.px(74, 124)), dh = Math.min(a.h - s * 1.5 - this.px(12, 46), dw * this.px(1.5, 1.9)); return { x: a.x + (a.w * ((d % 3) + 0.5)) / 3, y: a.y + a.h - s * 1.35 - this.px(6, 36), w: dw, h: dh }; }
  /** La taille d'une case de signe. */
  private sg() { const a = this.g(); return Math.min(a.cw / 13.6, this.px(27, 30)); }
  protected draw() {
    const w = this.w, { foot, n } = this.g(), pick = this.m.pick as Pick | null, s = this.sg(); this.leaves = [];
    this.fond((ink) => {
      this.ciel(ink, "cave", this.H);
      for (let k = 0; k < n; k++) { const a = this.wing(k), m = TEINTE[k]!, wall = mix(m[2], C.encre, 0.25), fl = a.y + a.h - s * 1.35 - this.px(6, 36); ink.poly([a.x + 3, a.y + 2, a.x + a.w - 3, a.y + 2, a.x + a.w - 3, a.y + a.h - 2, a.x + 3, a.y + a.h - 2], wall); ink.poly([a.x + 3, a.y + 2, a.x + a.w - 3, a.y + 2, a.x + a.w - 3, a.y + this.px(7, 14), a.x + 3, a.y + this.px(7, 14)], m[1]); for (let i = 0; i < 12; i++) { const x = a.x + 3 + ((a.w - 6) * i) / 12; ink.poly([x, fl, x + (a.w - 6) / 12 - 2, fl, x + (a.w - 6) / 12 - 2, a.y + a.h - 2, x, a.y + a.h - 2], i % 2 ? mix(m[1], C.encre, 0.35) : mix(m[1], C.encre, 0.42)); } for (let i = 0; i < 4; i++) { const x = a.x + (a.w * i) / 3, z = this.px(5, 9); if (i && i < 3) { ink.poly([x - z, a.y + this.px(7, 14), x + z, a.y + this.px(7, 14), x + z, fl, x - z, fl], m[1]); ink.poly([x, a.y + this.px(7, 14), x + z, a.y + this.px(7, 14), x + z, fl, x, fl], m[2]); } } }
      ink.poly([0, this.H - foot, this.W, this.H - foot, this.W, this.H, 0, this.H], "#3d2b55"); ink.poly([0, this.H - foot, this.W, this.H - foot, this.W, this.H - foot + 5, 0, this.H - foot + 5], MATS.terre[1]);
    });
    w.doors.forEach((x, d) => {
      const p = this.door(d), k = Math.floor(d / 3), barred = w.barred.includes(d), on = pick?.sortir === d, known = x.signs.every((v) => v !== null), good = known && x.signs.every(Boolean), dead = barred || x.signs.some((v) => v === false), a = p.w / 2;
      const leaf = this.sprite(p.x, p.y, [-a * 1.3, -p.h * 1.12, a * 1.3, 6], (ink) => {
        const arc = (r: number, h: number, c: string) => ink.poly([-r, 0, -r, -h + r * 0.8, ...disc(0, -h + r * 0.8, r, r * 0.8, 16, Math.PI, Math.PI * 2), r, 0], c); arc(a * 1.16, p.h * 1.08, on ? C.corail : MATS.pierre[0]); ink.poly([0, 0, 0, -p.h * 1.08, ...disc(0, -p.h * 1.08 + a * 1.16 * 0.8, a * 1.16, a * 1.16 * 0.8, 8, -Math.PI / 2, 0), a * 1.16, 0], on ? "#b83e5f" : MATS.pierre[1]); arc(a * 0.94, p.h * 0.95, C.ombre);
        if (x.real) { arc(a * 0.9, p.h * 0.93, C.lueur); ink.poly([-a * 0.9, 0, -a * 0.9, -p.h * 0.28, a * 0.9, -p.h * 0.28, a * 0.9, 0], MATS.herbe[0]); return; }
        arc(a * 0.88, p.h * 0.92, dead ? "#6a5273" : MATS.bois[1]); for (const q of [-0.3, 0.26]) ink.poly([q * a, -p.h * 0.84, q * a + 2, -p.h * 0.84, q * a + 2, 0, q * a, 0], C.encre, 0.3); ink.poly([-a * 0.88, -p.h * 0.26, a * 0.88, -p.h * 0.26, a * 0.88, -p.h * 0.2, -a * 0.88, -p.h * 0.2], C.prune); ink.poly(disc(a * 0.56, -p.h * 0.42, a * 0.13), C.or);
        if (barred) for (const q of [0.3, 0.62]) { ink.poly([-a * 1.1, -p.h * q - 5, a * 1.1, -p.h * (q + 0.1) - 5, a * 1.1, -p.h * (q + 0.1) + 6, -a * 1.1, -p.h * q + 6], MATS.bois[0]); ink.poly([-a * 1.1, -p.h * q + 3, a * 1.1, -p.h * (q + 0.1) + 3, a * 1.1, -p.h * (q + 0.1) + 6, -a * 1.1, -p.h * q + 6], MATS.bois[2]); }
      }).setDepth(40); this.leaves.push(leaf); if (good && !x.real) this.loop(leaf, { scaleX: leaf.scaleX * 1.05 }, 520);
      // les quatre signes, sous la porte
      INDICES.forEach((v, i) => { const sx = p.x + (i - 1.5) * s * 1.08, sy = p.y + s * 0.72, val = x.signs[i], asked = pick?.verifier === k && pick.signe === i, q = this.add.graphics().setDepth(60); q.fillStyle(asked ? 0xffc857 : val === true ? 0xa9e0b4 : val === false ? 0x4a3570 : 0xfff6ea, val === undefined || val === null ? (asked ? 1 : 0.72) : 1); q.fillRect(sx - s / 2, sy - s / 2, s, s); if (asked) { q.lineStyle(3, 0xef5b4c); q.strokeRect(sx - s / 2, sy - s / 2, s, s); } this.signe(v, sx, sy, s * 0.8, val === false ? C.mauve : C.encre, val === true ? MATS.haie[1] : C.or).setAlpha(val === false ? 0.35 : 1).setDepth(61); if (val === false) this.text(sx, sy, "×", s * 0.9, C.rose, { weight: 850 }).setDepth(62); if (val !== true && val !== false && w.out === null) this.hot(sx, sy + 2, s * 1.08, s * 1.3, { verifier: k, signe: i }, true); });
      if (!barred && w.out === null) this.hot(p.x, p.y - p.h * 0.5, p.w, p.h, { sortir: d }, true);
    });
    const inside = this.m.seats.filter((x) => w.agents[x.i]!.out === null), gone = this.m.seats.filter((x) => w.agents[x.i]!.out !== null), h = this.px(50, 72); this.rang(inside, this.H - this.px(6, 9), h, { from: 6, to: this.W * (gone.length ? 0.74 : 0.98), depth: 200, pose: (x) => ({ ghost: w.agents[x.i]!.back }) });
    if (gone.length) { this.sprite(this.W * 0.87, this.H - foot / 2, [-this.W * 0.13, -foot / 2 + 6, this.W * 0.13, foot / 2], (ink) => { ink.poly([-this.W * 0.12, -foot / 2 + 6, this.W * 0.13, -foot / 2 + 6, this.W * 0.13, foot / 2, -this.W * 0.12, foot / 2], C.lueur); ink.poly([-this.W * 0.12, foot * 0.2, this.W * 0.13, foot * 0.2, this.W * 0.13, foot / 2, -this.W * 0.12, foot / 2], MATS.herbe[0]); }).setDepth(190); this.rang(gone, this.H - this.px(6, 9), h * 0.9, { from: this.W * 0.76, to: this.W - 4, depth: 200, gap: 0.4 }); }
  }
  protected async tell(ev: SceneEvent[], next: { world: unknown }) {
    const after = next.world as domaine.SortieView, s = this.sg();
    await this.cascade(ev.filter((e) => e.k === "cherche"), async (e) => { const c = this.de(e.s), a = this.wing(e.t!), me = e.s === this.m.me, mine = ev.find((x) => x.k === "verifie" && x.s === e.s); this.hop(e.s); this.o.sound("chuchote"); await this.lance(me && mine ? INDICES[mine.n!]! : "loupe", { x: c.x, y: c.y - c.h * 0.7 }, { x: a.x + a.w / 2, y: a.y + a.h / 2 }, this.px(28, 42), 460); if (me && mine) { this.o.sound("lampe"); for (let i = 0; i < 3; i++) { const d = e.t! * 3 + i, p = this.door(d), ok = after.doors[d]!.signs[mine.n!]; this.pop(p.x + (mine.n! - 1.5) * s * 1.08, p.y + s * 0.5, ok ? "✓" : "×", ok ? C.menthe : C.prune, this.px(14, 18)); this.eclats(p.x, p.y, ok ? 7 : 0); await this.wait(150); } } }, 130);
    for (const e of ev.filter((x) => x.k === "fausse" || x.k === "vraie" || (x.k === "dehors" && x.s !== this.m.me))) {
      if (e.k === "dehors") { const c = this.de(e.s); this.nom(c.x, c.y, e.s); this.o.sound("porte"); this.eclats(c.x, c.y - c.h / 2, 16); if (c.img) await this.move(c.img, { alpha: 0 }, 320); continue; }
      const p = this.door(e.t!), leaf = this.leaves[e.t!]!; this.crew.get(e.s!)?.img.setDepth(300); await this.marche(e.s, p.x, p.y + 4, 520); this.o.sound("porte"); await this.move(leaf, { scaleX: leaf.scaleX * 0.1 }, 220);
      if (e.k === "vraie") { this.add.rectangle(p.x, p.y, p.w * 0.9, p.h * 0.9, 0xffe9a3).setOrigin(0.5, 1).setDepth(41); this.voile(C.lueur, 0.8, 700); this.eclats(p.x, p.y - p.h / 2, 30); const c = this.crew.get(e.s!); if (c) await this.move(c.img, { scale: c.img.scale * 0.5, alpha: 0 }, 480); }
      else { this.add.rectangle(p.x, p.y, p.w * 0.9, p.h * 0.9, 0x8c5366).setOrigin(0.5, 1).setDepth(41); this.o.sound("grille"); this.secoue(5); this.pop(p.x, p.y - p.h, "×", C.prune); await this.wait(320); const c = this.crew.get(e.s!); if (c) { await this.marche(e.s, c.x, this.H - 8, 420); } }
    }
    const r = ev.find((e) => e.k === "revele"); if (r) { const p = this.door(r.t!); this.o.sound("lampe"); this.voile(C.ombre, 0.6, 600); const q = this.add.rectangle(p.x, p.y, p.w * 0.9, p.h * 0.94, 0xffe9a3).setOrigin(0.5, 1).setDepth(300).setAlpha(0); await this.move(q, { alpha: 1 }, 420); this.eclats(p.x, p.y - p.h / 2, 26); await this.wait(300); }
    await this.wait(460);
  }
}
