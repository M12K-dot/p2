import type { sceaux } from "@p2/pedagogy/client";
import { cour } from "../decor";
import type { FleauLook, Silhouette } from "../fleaux";
import { SceauxScene, type Img, type Place } from "../scene";
import { lignes } from "../signes";
import { TEINTE as T, hex } from "../trait";
import type { SceneEvent } from "../types";
type View = sceaux.CombatView;
const FORME: Record<sceaux.Job, Silhouette> = { belier: "belier", ravaudeur: "ravaudeur", ecran: "ecran" };
/** Ce que chacun prépare : une charge, une couture, un voile. */
const INTENTION: Record<sceaux.Job, string> = { belier: "M12 50H78M58 28 80 50 58 72M12 34H36M12 66H36", ravaudeur: "M14 78C30 40 46 90 58 50S78 20 86 24M20 34 36 28M66 74 82 68M74 14 88 24 76 36", ecran: "M20 16H80V60C80 76 64 86 50 90 36 86 20 76 20 60ZM36 40C42 34 46 46 52 40S62 34 66 40M36 56C42 50 46 62 52 56S62 50 66 56" };

/** L'orage sur la cour : trois fléaux de front, chacun avec ce qu'il prépare. */
export class CombatScene extends SceauxScene {
  private crew = new Map<number, Place>(); private foes: Img[] = [];
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.6; }
  private look(i: number): FleauLook { return { forme: FORME[this.w.foes[i]!.job], nature: null }; }
  protected override fleaux() { return this.w.foes.map((_, i) => this.look(i)); }
  protected art() { return { fond: cour(this.W, this.H, this.sol, "orage"), ...Object.fromEntries((Object.keys(INTENTION) as sceaux.Job[]).flatMap((j) => [[`int-${j}`, lignes(INTENTION[j], T.aube, 8)]])), tombe: lignes("M26 26 74 74M74 26 26 74", T.brume, 8) }; }
  private at(i: number) { const wide = Math.min(this.W, 900), h = Math.min(this.H * 0.44, wide * 0.36), mid = i === 1; return { x: this.W / 2 + (i - 1) * wide * 0.325, y: this.H * (mid ? 0.6 : 0.67), h: mid ? h * 1.04 : h }; }
  protected draw() {
    const w = this.w, agents = Math.min(this.H * 0.23, 140), small = this.W < 520, pick = this.m.pick as { at?: number; how?: string } | null; this.fond(); this.ambiance(this.sol, { c: "o" });
    this.foes = w.foes.map((f, i) => {
      const p = this.at(i), b = this.fleau(this.look(i), p.x, p.y, p.h).setDepth(i === 1 ? 100 : 110), top = p.y - p.h * 0.98, on = pick?.at === i;
      if (f.down) { b.setAlpha(0.16).setScale(b.scaleX, b.scaleY * 0.5); this.img("tombe", p.x, p.y - p.h * 0.24, 0.3).setAlpha(0.7).setDepth(120); return b; }
      this.flotte(b, i % 2 ? -5 : 5, 1900 + i * 260);
      const r = small ? 15 : 22, y = Math.max(r + 6, top - r * 0.3); this.add.circle(p.x, y, r, hex(T.abysse), 0.75).setStrokeStyle(1.4, hex(T.aube)).setDepth(130); this.img(`int-${f.job}`, p.x, y, (r * 1.3) / 100).setDepth(131);
      this.jauge(p.x - p.h * 0.32, p.y + 3, p.h * 0.64, f.hp / f.max, T.orchidee, small ? 7 : 10).setDepth(300);
      this.mot(p.x, p.y + (small ? 23 : 34), this.m.subjects[f.subject] ?? "", { size: small ? 11.5 : 16, max: p.h * 0.8, c: on ? T.citron : T.brume, bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined }).setDepth(810);
      if (on) this.choisi(p.x, p.y - p.h * 0.4, p.h * 0.42, pick?.how === "barre" ? T.aube : T.citron);
      this.amis(p.x - p.h * 0.34, p.y - p.h * 0.02, (c) => c.at === i, small ? 11 : 15); this.zone(p.x, p.y - p.h * 0.42, p.h * 0.8, p.h * 1.1, { at: i, how: "frappe" }); return b;
    });
    this.cercle(this.W / 2, this.H * 0.94, Math.min(this.W * 0.47, 460), this.H * 0.07, w.circle, w.circleMax).setDepth(490);
    this.crew = this.rangee(this.m.seats, this.H + agents * 0.14, agents);
  }
  protected async tell(ev: SceneEvent[]) {
    const of = (s = 0) => this.crew.get(s) ?? { x: this.W / 2, y: this.H }, heart = (i: number) => { const p = this.at(i); return { x: p.x, y: p.y - p.h * 0.42 }; }, u = Math.min(0.55, this.W / 1000 + 0.16);
    const veil = ev.find((e) => e.k === "voile"); if (veil) { this.o.sound("lit"); const c = heart(veil.t!); this.onde(c.x, c.y, this.W * 0.6, "#c58ab8", 700); this.voile("#8a3a78", 0.3, 600); await this.wait(360); }
    const acts = ev.filter((e) => ["frappe", "manque", "dresse", "bouscule"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => {
      await this.pas(i, acts.length); const a = of(e.s), ram = this.w.foes.findIndex((f) => f.job === "belier"), at = e.t ?? ram, b = heart(at), j = ((i * 37) % 50) - 25, seal = (e.s ?? 0) % 5;
      if (e.k === "dresse") { const s = this.img("sceau-3-on", a.x, a.y - 20, u).setDepth(690); this.o.sound("pose"); await this.move(s, { x: (a.x + b.x) / 2, y: this.H * 0.76, scale: s.scale * 1.5 }, 320); await this.wait(420); s.destroy(); return; }
      if (e.k === "bouscule") { this.o.sound("rate"); this.chiffre(a.x, a.y, "×", T.corail, 24); return; }
      await this.lancer(`sceau-${seal}-on`, a, { x: b.x + j, y: b.y + j / 2 }, { c: String(seal), u, ok: e.k === "frappe" }); if (e.k !== "frappe") return;
      this.o.sound("frappe"); this.onde(b.x + j, b.y, 60, T.citron); this.eclats(b.x + j, b.y, String(seal), 7); this.chiffre(b.x + j, b.y - 24, String(e.n), T.porcelaine, 22); const f = this.foes[at]; if (f) this.tweens.add({ targets: f, x: f.x + 7, duration: 50, yoyo: true, repeat: 1 });
    }));
    for (const e of ev) {
      const c = e.t === undefined ? { x: this.W / 2, y: this.H / 2 } : heart(e.t), f = e.t === undefined ? undefined : this.foes[e.t];
      if (e.k === "ensemble") this.chiffre(c.x, c.y + 26, `×${e.n}`, T.citron, 24);
      if (e.k === "charge" && f) { this.o.sound("assaut"); const y = f.y, x = f.x; await this.move(f, { y: y - 16 }, 180); await this.move(f, { y: this.H * 0.94, x: x + (this.W / 2 - x) * 0.4 }, 240, "Quad.easeIn"); this.secoue(12); this.voile(T.orchidee, 0.45); this.chiffre(this.W / 2, this.H * 0.82, `-${e.n}`, T.corail, 30); await this.move(f, { y, x }, 320); }
      if (e.k === "charge-arretee" && f) { const y = f.y; await this.move(f, { y: y + this.H * 0.08 }, 200, "Quad.easeIn"); this.o.sound("forte"); this.onde(f.x, y, 120, T.aube); this.secoue(5); await this.move(f, { y, angle: { from: -8, to: 0 } }, 320); }
      if (e.k === "recoud") { this.o.sound("lit"); this.onde(c.x, c.y, 80, T.orchidee, 520); this.chiffre(c.x, c.y - 20, `+${e.n}`, "#f0a8cc", 24); await this.wait(360); }
      if (e.k === "tombe" && f) { this.o.sound("apaise"); this.eclats(c.x, c.y, "o", 14); await this.move(f, { alpha: 0.12, scaleY: f.scaleY * 0.5, y: f.y + 8 }, 480); }
      if (e.k === "releve" && f) { this.o.sound("alerte"); this.voile(T.orchidee, 0.5, 500); await this.move(f, { alpha: 1, scaleY: f.scaleX }, 420, "Back.easeOut"); }
      if (e.k === "cercle-rompu") { this.o.sound("brise"); this.voile("#fffef2", 0.9, 700); this.secoue(16); await this.wait(500); }
      if (e.k === "aube") { this.voile(T.aube, 0.9, 1100); await this.wait(700); }
    }
    await this.wait(360);
  }
}
