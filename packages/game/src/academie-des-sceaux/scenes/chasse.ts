import { sceaux } from "@p2/pedagogy/client";
import { EMPREINTE, beteSvg, foret } from "../lieux";
import { SceauxScene } from "../scene";
import { TEINTE as T, hex, lueur, svg, trait } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.ChasseView;
const { LARGE, HAUT, CLAIRIERES, distance } = sceaux, PISTE = ["#ffd9a0", "#ff9ad0", "#7de3f0", "#c9b8ff", "#b9e88a"] as const;
/** La forêt vue d'en haut : vingt clairières, des traces, et quelque chose qui bouge entre elles. */
export class ChasseScene extends SceauxScene {
  private get w() { return this.m.world as View; }
  private get lune() { return !this.w.tracks.length || this.w.tracks.some((t) => t.to !== null); }
  protected override vues() { return [{ vu: "face" as const, camp: false }]; }
  private get cadre() { const small = this.W < 520, x0 = small ? 6 : this.W * 0.05, y0 = small ? 30 : 46, x1 = this.W - x0, y1 = this.H - (small ? 10 : 18); return { x0, y0, dx: (x1 - x0) / LARGE, dy: (y1 - y0) / HAUT }; }
  private at(c: number) { const k = this.cadre, x = c % LARGE, y = Math.floor(c / LARGE); return { x: k.x0 + (x + 0.5) * k.dx, y: k.y0 + (y + 0.5) * k.dy, rx: k.dx * 0.44, ry: Math.min(k.dy * 0.42, k.dx * 0.52) }; }
  protected art() { const p = Array.from({ length: CLAIRIERES }, (_, i) => this.at(i)); return { [`fond-${this.lune ? "l" : "n"}`]: foret(this.W, this.H, p.map((q) => [q.x, q.y] as const), p[0]!.rx, p[0]!.ry, this.lune), ...Object.fromEntries(EMPREINTE.map((d, k) => [`trace-${k}`, svg(100, 100, lueur(d, "#fffef2", 6))])), ...Object.fromEntries(sceaux.ESPECES.map((_, k) => [`bete-${k}`, beteSvg(k)])), inconnu: svg(240, 260, trait("M60 230C30 170 40 90 70 60 90 30 150 30 170 60 200 90 210 170 180 230", "#ff9ad0", 5, 0.9) + trait("M86 110C96 100 108 100 116 110 108 118 96 118 86 110ZM126 110C136 100 148 100 156 110 148 118 136 118 126 110Z", "#fffef2", 4)), fleche: svg(100, 100, trait("M12 50H84M60 26 86 50 60 74", "#fffef2", 11)) }; }
  protected draw() {
    const w = this.w, small = this.W < 520, pick = this.m.pick as { act?: string; at?: number; b?: number } | null, me = this.m.me === null ? null : w.agents[this.m.me]!, r = small ? 11 : 17; this.fond(`fond-${this.lune ? "l" : "n"}`); this.ambiance(this.H * 0.6, { n: 6 });
    for (let x = 0; x < LARGE; x++) this.mot(this.at(x).x, small ? 14 : 22, this.m.subjects[w.topics[x]!.subject] ?? "", { size: small ? 10.5 : 15, max: this.cadre.dx * 0.94, c: T.aube }).setDepth(810);
    for (let c = 0; c < CLAIRIERES; c++) {
      const p = this.at(c), near = !me || distance(me.at, c) <= w.reach, on = pick?.act === "fouiller" && pick.at === c; if (!near) this.add.ellipse(p.x, p.y, p.rx * 2, p.ry * 2, hex(T.abysse), 0.42).setDepth(119);
      this.text(p.x + p.rx * 0.8, p.y - p.ry * 0.72, `${"ABCD"[Math.floor(c / LARGE)]}${(c % LARGE) + 1}`, small ? 10 : 13, T.porcelaine, { ox: 1 }).setStroke(T.abysse, 3).setAlpha(near ? 0.95 : 0.5).setDepth(131);
      if (w.bare.includes(c)) this.add.ellipse(p.x, p.y, p.rx * 1.1, p.ry * 1.1).setStrokeStyle(1.5, hex(T.brume), 0.7).setDepth(130);
      // la trace la plus fraîche de chaque bête : le caractère, l'âge, et la direction quand la lune éclaire
      w.tracks.filter((t) => t.cell === c).sort((a, b) => a.age - b.age).slice(0, 2).forEach((t, q) => { const x = p.x - (q ? -1 : 1) * p.rx * 0.28, y = p.y - p.ry * 0.12, col = PISTE[t.b % 5]!, a = Math.max(0.42, 1 - (t.age - 1) / (w.fade + 1)), s = Math.min(p.ry * 0.95, small ? 30 : 48); this.add.circle(x, y, s * 0.62, hex(T.abysse), 0.72).setStrokeStyle(2, hex(col), a).setDepth(200); this.img(`trace-${t.trait}`, x, y, (s * 0.86) / 100).setTint(hex(col)).setAlpha(a).setDepth(201); this.text(x + s * 0.55, y + s * 0.5, String(t.age), small ? 12 : 16, col, { weight: 800 }).setStroke(T.abysse, 4).setDepth(204); if (t.to !== null) { const z = this.at(t.to), g = Math.atan2(z.y - p.y, z.x - p.x); this.img("fleche", x + Math.cos(g) * s * 0.92, y + Math.sin(g) * s * 0.92, s * 0.0046).setRotation(g).setTint(hex(col)).setAlpha(a).setDepth(203); } });
      if (on) this.add.ellipse(p.x, p.y, p.rx * 2, p.ry * 2).setStrokeStyle(4, hex(T.citron)).setDepth(800); if (near) this.zone(p.x, p.y, p.rx * 2, p.ry * 2, { act: "fouiller", at: c });
      const here = this.m.seats.filter((s) => w.agents[s.i]!.at === c).sort((a, b) => Number(b.me) - Number(a.me)); here.slice(0, 3).forEach((s, q) => this.tete(s, p.x - p.rx * 0.62 + q * r * 1.4, p.y + p.ry * 0.68, s.me ? r * 1.2 : r).forEach((o) => o.setDepth(620 - q))); if (here.length > 3) this.text(p.x - p.rx * 0.62 + 3 * r * 1.4, p.y + p.ry * 0.68, `+${here.length - 3}`, small ? 11 : 15, T.porcelaine, { weight: 700 }).setStroke(T.abysse, 3).setDepth(621);
    }
    if (me && pick?.act === "guetter") { const p = this.at(me.at); this.add.ellipse(p.x, p.y, p.rx * 2, p.ry * 2).setStrokeStyle(4, hex(T.aube)).setDepth(800); }
    // acculé : on le voit enfin, mais sans son nom tant que ses deux caractères ne sont pas sûrs
    for (const b of w.beasts) if (b.cell !== null) { const p = this.at(b.cell), fit = sceaux.ESPECES.map((_, k) => k).filter((k) => b.traits.every((t) => sceaux.ESPECES[k]!.includes(t))), h = p.ry * 2.3, g = this.img(fit.length === 1 ? `bete-${fit[0]}` : "inconnu", p.x, p.y - p.ry * 0.15, h / 260).setDepth(400); this.flotte(g, -4, 900); this.add.ellipse(p.x, p.y, p.rx * 2.1, p.ry * 2.1).setStrokeStyle(3, hex(T.corail)).setDepth(399); for (let k = 0; k < b.left; k++) this.add.circle(p.x + (k - (b.left - 1) / 2) * 11, p.y + p.ry * 0.98, 4, hex(T.corail)).setDepth(402); if (pick?.act === "nommer" && pick.b === b.b) this.choisi(p.x, p.y, p.ry * 1.25); this.zone(p.x, p.y, p.rx * 2, p.ry * 2.2, { act: "nommer", b: b.b }); }
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const was = this.w, now = next.world as View, r = this.W < 520 ? 12 : 18, of = (s = 0) => this.at(was.agents[s]!.at), run = this.m.seats.filter((s) => was.agents[s.i]!.at !== now.agents[s.i]!.at && !ev.some((e) => e.k === "rate" && e.s === s.i)).slice(0, 14);
    for (const e of ev.filter((x) => x.k === "rate").slice(0, 8)) { const p = of(e.s); this.rate({ x: p.x - p.rx * 0.5, y: p.y + p.ry * 0.4 }); if (e.s === this.m.me) await this.wait(360); }
    await Promise.all(run.map(async (s) => { const a = of(s.i), b = this.at(now.agents[s.i]!.at), parts = this.tete(s, a.x, a.y, r); parts.forEach((o) => o.setDepth(640)); this.o.sound("geste"); await this.move([...parts], { x: b.x, y: `+=${b.y - a.y}` }, 480); parts.forEach((o) => o.destroy()); }));
    const acts = ev.filter((e) => ["trace", "rien", "guette"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => { await this.pas(i, acts.length); const p = this.at(e.t!); if (e.k === "trace") { this.o.sound("lit"); const k = now.tracks.find((t) => t.cell === e.t); this.onde(p.x, p.y, p.rx * 1.2, T.aube, 520); if (k) { const g = this.img(`trace-${k.trait}`, p.x, p.y, 0.1).setTint(hex(PISTE[k.b % 5]!)).setDepth(705); await this.move(g, { scale: (g.scale * p.ry) / 9 }, 320, "Back.easeOut"); await this.wait(300); g.destroy(); } } else if (e.k === "rien") { this.o.sound("pose"); this.onde(p.x, p.y, p.rx * 0.8, T.brume, 360); } else this.onde(p.x, p.y, p.rx, T.aube, 700); }));
    for (const e of ev) {
      const p = e.t === undefined ? null : this.at(e.t); if (!p) continue;
      if (e.k === "debusque" || e.k === "tombe-dedans") { this.o.sound("alerte"); this.voile(T.orchidee, 0.35, 420); this.onde(p.x, p.y, p.rx * 2.2, T.corail, 620); const g = this.img("inconnu", p.x, p.y, (p.ry * 0.6) / 260).setDepth(706); this.secoue(6); await this.move(g, { scale: g.scale * 3.8 }, 340, "Back.easeOut"); this.chiffre(p.x, p.y - p.ry * 0.7, `+${e.n}`, T.citron, 26); await this.wait(360); g.destroy(); }
      if (e.k === "nomme") { const g = this.img(`bete-${e.x}`, p.x, p.y, (p.ry * 2.4) / 260).setDepth(706); this.o.sound("apaise"); this.voile("#fffef2", 0.5, 500); this.onde(p.x, p.y, this.W * 0.4, T.citron, 800); this.eclats(p.x, p.y, "c", 20); this.chiffre(p.x, p.y - p.ry * 0.8, `+${e.n}`, T.citron, 30); await this.move(g, { alpha: 0, y: p.y - 40 }, 820); g.destroy(); }
      if (e.k === "mauvais-nom" || e.k === "s-echappe") { this.o.sound("brise"); const g = this.img("inconnu", p.x, p.y, (p.ry * 2.2) / 260).setDepth(706); await this.move(g, { x: p.x + this.W * 0.2, alpha: 0, scale: g.scale * 0.5 }, 380, "Quad.easeIn"); g.destroy(); }
    }
    if (ev.some((e) => e.k === "arrive")) { this.o.sound("assaut"); this.voile(T.nuit, 0.7, 600); await this.wait(320); } if (ev.some((e) => e.k === "aube")) { this.voile(T.aube, 0.9, 1100); await this.wait(700); }
    await this.wait(320);
  }
}
