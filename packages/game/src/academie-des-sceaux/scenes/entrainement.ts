import type { sceaux } from "@p2/pedagogy/client";
import { directeur } from "../eleves";
import { PAILLE, mannequin, ruban, salle } from "../lieux";
import { SceauxScene, type Img } from "../scene";
import { FLEUR } from "../signes";
import { LUMIERE, TEINTE as T, fill, hex, svg, trait } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.EntrainementView;
/** La salle, le mannequin de paille et ses points. Maître Obam regarde, et noue un ruban là où ça résiste. */
export class EntrainementScene extends SceauxScene {
  private pts: { x: number; y: number; ruban: Img | null }[] = []; private paille!: Img; private maitre!: Img; private moi = { x: 0, y: 0 };
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.6; }
  private get haut() { return Math.min(this.H * 0.8, this.W * (this.W < 520 ? 0.86 : 0.6), 560); }
  protected override vues() { return [{ vu: "dos" as const, camp: false }, { vu: "face" as const, camp: false }]; }
  protected art() { return { fond: salle(this.W, this.H, this.sol), paille: mannequin, maitre: directeur, ruban, fleur: svg(100, 100, fill(FLEUR, T.citron) + trait(FLEUR, "#fffef2", 3)), vise: svg(100, 100, trait("M50 14V26M50 74V86M14 50H26M74 50H86", T.citron, 5)) }; }
  protected draw() {
    const w = this.w, small = this.W < 520, H = this.haut, u = H / 260, cx = this.W * (small ? 0.53 : 0.5), base = this.H * 0.9, pick = this.m.pick as { spot?: number; way?: string } | null; this.fond(); this.ambiance(this.sol, { n: 5 });
    this.maitre = this.img("maitre", this.W * (small ? 0.89 : 0.82), this.H * 0.88, (H * 0.86) / 300, 0.5, 1).setDepth(110); this.paille = this.img("paille", cx, base, u, 0.5, 1).setDepth(120);
    this.pts = w.spots.map((s, i) => {
      const [px, py] = PAILLE[w.spots.length <= 3 ? [3, 1, 2][i]! : i]!, x = cx + (px - 100) * u, y = base - (260 - py) * u, r = small ? 19 : 29, on = pick?.spot === i, shut = s.left === 0, c = s.anchored ? T.citron : shut ? "#8fd35a" : s.weak ? T.corail : LUMIERE[i % 5]!;
      this.add.circle(x, y, r, hex(T.abysse), 0.86).setDepth(200); if (s.anchored) this.img("fleur", x, y, (r * 1.5) / 100).setDepth(203); else if (shut) this.text(x, y, s.ripeIn ? String(s.ripeIn) : "✓", small ? 17 : 25, s.ripeIn ? T.brume : T.citron, { weight: 800 }).setDepth(203); else this.img("vise", x, y, (r * 1.7) / 100).setAlpha(s.open ? 1 : 0.3).setDepth(203);
      // deux arcs : ce qui reste à fermer
      [0, 1].forEach((k) => this.arc(x, y, r + 3, 2 - s.left > k || s.anchored ? 1 : 0, c, { w: small ? 4 : 5, from: k ? 100 : -80, to: k ? 260 : 80, bg: s.weak ? "#6d2410" : T.nuit }).setDepth(202));
      const tie = s.weak ? this.img("ruban", x + r * 0.95, y - r * 0.8, small ? 0.5 : 0.75).setDepth(205) : null; if (tie) this.flotte(tie, -2, 1200);
      this.mot(x, y + r + (small ? 10 : 15), this.m.subjects[s.subject] ?? "", { size: small ? 10.5 : 14, max: H * 0.3, c: on ? T.citron : s.open ? c : T.brume, bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined }).setDepth(810).setAlpha(s.open || shut ? 1 : 0.5);
      if (on) this.choisi(x, y, r * 1.3, pick?.way === "vif" ? T.aube : T.citron); if (s.open) this.zone(x, y, r * 2.6, r * 2.8, { spot: i }); return { x, y, ruban: tie };
    });
    const h = Math.min(this.H * 0.4, 230), me = this.m.seats.find((s) => s.me); this.moi = { x: this.W * (small ? 0.15 : 0.22), y: this.H - h * 0.4 }; if (me) this.eleve(me, this.moi.x, this.H + h * 0.12, h, "dos").setDepth(520);
    // les autres s'entraînent plus loin : une rangée de portraits et leurs points fermés
    w.agents.map((a, i) => ({ a, i })).filter((q) => q.i !== this.m.me).sort((a, b) => b.a.shut - a.a.shut || b.a.points - a.a.points).slice(0, small ? 5 : 9).forEach(({ a, i }, k) => { const r = small ? 11 : 16, y = 20 + k * r * 2.5; this.tete(this.m.seats[i]!, r + 8, y + r * 0.4, r).forEach((o) => o.setDepth(560)); this.text(r * 2 + 14, y + r * 0.4, `${a.shut}/${w.total}`, small ? 12 : 16, a.shut === w.total ? T.citron : T.porcelaine, { ox: 0, weight: 700 }).setStroke(T.abysse, 3).setDepth(561); });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    void next; const mine = ev.filter((e) => e.s === this.m.me || this.m.me === null);
    for (const e of mine) {
      const p = e.t === undefined ? null : this.pts[e.t]; if (!p) continue;
      if (e.k === "rate") { this.rate(this.moi); await this.wait(420); continue; }
      // le ruban n'est pas une punition : c'est l'endroit où l'on reviendra
      if (e.k === "ruban") { this.o.sound("indice"); const g = this.img("ruban", this.maitre.x - 20, this.maitre.y - this.haut * 0.4, 0.4).setDepth(705); await this.move(g, { x: p.x + 18, y: p.y - 16, scale: g.scale * 1.9 }, 480, "Cubic.easeInOut"); await this.wait(260); g.destroy(); continue; }
      if (e.k === "lent" || e.k === "vif") { const fort = e.k === "vif"; await this.lancer("sceau-0-on", this.moi, p, { u: fort ? 0.6 : 0.4, ms: fort ? 210 : 460 }); this.o.sound(fort ? "forte" : "frappe"); this.onde(p.x, p.y, fort ? 90 : 56, fort ? T.aube : LUMIERE[0]); this.eclats(p.x, p.y, "c", fort ? 14 : 7); this.chiffre(p.x, p.y - 18, `+${e.n}`, fort ? T.citron : T.porcelaine, fort ? 30 : 22); if (fort) this.secoue(4); await this.move(this.paille, { angle: fort ? 5 : 2.5 }, 80); void this.move(this.paille, { angle: 0 }, 500, "Elastic.easeOut"); await this.wait(260); continue; }
      if (e.k === "ferme") { this.o.sound("apaise"); this.onde(p.x, p.y, 70, "#8fd35a", 520); await this.wait(260); continue; }
      if (e.k === "faiblesse-vaincue") { this.o.sound("victoire"); if (p.ruban) void this.move(p.ruban, { y: p.y - 90, alpha: 0, angle: 120 }, 520); this.voile(T.aube, 0.3, 420); this.onde(p.x, p.y, 130, T.corail, 640); this.eclats(p.x, p.y, "c", 18); await this.move(this.maitre, { y: this.maitre.y - 12 }, 150); void this.move(this.maitre, { y: this.maitre.y + 12 }, 220, "Bounce.easeOut"); await this.wait(420); continue; }
      if (e.k === "ancre") { this.o.sound("domaine"); const g = this.img("fleur", p.x, p.y - 80, 0.9).setDepth(706); await this.move(g, { y: p.y, scale: g.scale * 0.5 }, 380, "Quad.easeIn"); this.onde(p.x, p.y, 110, T.citron, 560); this.chiffre(p.x, p.y - 20, `+${e.n}`, T.citron, 30); await this.wait(360); g.destroy(); }
    }
    await this.wait(300);
  }
}
