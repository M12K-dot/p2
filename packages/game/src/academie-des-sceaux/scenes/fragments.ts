import type { sceaux } from "@p2/pedagogy/client";
import type { FleauLook } from "../fleaux";
import { cloche, fragment, tour } from "../lieux";
import { SceauxScene, type Img, type Place } from "../scene";
import { LUMIERE, TEINTE as T, hex } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.FragmentsView;
/** La grande place. En quête : la cloche brisée et ses cinq sanctuaires. Au combat : le Sonneur, et le cercle. */
export class FragmentsScene extends SceauxScene {
  private crew = new Map<number, Place>(); private boss: Img | null = null; private bell!: Img; private seals: { x: number; y: number; r: number; img: Img }[] = [];
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.56; }
  private get look(): FleauLook { return { forme: "roi", nature: null, seed: 11 }; }
  protected override vues() { return [{ vu: "dos" as const, camp: false }]; }
  protected override fleaux() { return [this.look]; }
  protected art() { const on = this.w.phase === "combat", n = this.w.total; return { [`fond-${on ? "c" : "q"}`]: tour(this.W, this.H, this.sol, on), [`cloche-${n}${on ? "c" : ""}`]: cloche(n, on ? "#ff9ad0" : T.aube), eclat: fragment }; }
  private place(k: number) { const on = this.w.phase === "combat", n = Math.min(this.W, on ? 640 : 760), a = (k - 2) * (on ? 0.24 : 0.25), small = this.W < 520; return { x: this.W / 2 + Math.sin(a) * n * (small ? 0.82 : 0.9), y: this.H * (on ? 0.73 : 0.7) - (1 - Math.cos(a)) * n * (on ? 0.3 : 0.62), r: Math.min(n * (small ? 0.076 : 0.062), this.H * 0.08) }; }
  protected draw() {
    const w = this.w, on = w.phase === "combat", small = this.W < 520, agents = Math.min(this.H * 0.21, 130), pick = this.m.pick as { act?: string; at?: number } | null; this.fond(`fond-${on ? "c" : "q"}`); this.ambiance(this.sol, { c: on ? "o" : "c" });
    const bh = Math.min(this.H * (on ? 0.6 : 0.42), this.W * (on ? 0.66 : 0.48)), cx = this.W / 2; this.boss = null;
    if (on) { this.boss = this.fleau(this.look, cx, this.sol + this.H * 0.03, bh).setDepth(100); this.flotte(this.boss, -5); this.arc(cx, this.sol - bh * 0.42, bh * 0.56, w.hp / Math.max(1, w.max), T.orchidee, { w: 6, from: 215, to: 325 }).setDepth(120); this.text(cx, small ? 16 : 26, `${w.hp}`, small ? 15 : 22, "#ff9ad0", { weight: 800 }).setStroke(T.abysse, 4).setDepth(121); this.bell = this.img(`cloche-${w.total}c`, cx, this.sol - bh * 0.05, (bh * 0.28) / 200).setDepth(125); }
    else { this.bell = this.img(`cloche-${w.total}`, cx, this.H * 0.27, bh / 230).setDepth(125); this.flotte(this.bell, -3, 2600); this.text(cx, this.H * 0.27 + bh * 0.56, `${w.total}/20`, small ? 17 : 26, T.aube, { weight: 800 }).setStroke(T.abysse, 5).setDepth(126); }
    this.seals = w.seals.map((s, k) => {
      const p = this.place(k), chosen = pick?.at === k, dull = w.dull === k, full = s.frags >= 4, img = this.img(`sceau-${k}${chosen || full ? "-on" : ""}`, p.x, p.y, (p.r * (chosen ? 2.3 : 2)) / 120).setDepth(560).setAlpha(dull || (!on && full) ? 0.5 : 1);
      // ses quatre fragments, autour du sceau
      for (let q = 0; q < 4; q++) { const a = (-150 + q * 40) * (Math.PI / 180), x = p.x + Math.cos(a) * p.r * 1.34, y = p.y + Math.sin(a) * p.r * 1.34; if (q < s.frags) this.img("eclat", x, y, (small ? 11 : 18) / 60).setDepth(572); else this.add.circle(x, y, small ? 3 : 5).setStrokeStyle(1.2, hex(T.aube), 0.7).setDepth(571); }
      if (on) this.text(p.x, p.y, String(Math.round(s.force)), p.r * 0.85, "#fffef2", { weight: 800 }).setStroke(T.abysse, 5).setDepth(573).setAlpha(dull ? 0.4 : 1); if (dull) this.add.line(0, 0, p.x - p.r, p.y + p.r, p.x + p.r, p.y - p.r, hex("#ff9ad0")).setOrigin(0).setLineWidth(2.4).setDepth(574);
      this.mot(p.x, p.y + p.r * 1.22, this.m.subjects[s.subject] ?? "", { size: small ? 10.5 : 14, max: p.r * 2.3, c: LUMIERE[k] }).setDepth(810); if (chosen) this.choisi(p.x, p.y, p.r * 1.2, LUMIERE[k]); this.amis(p.x - p.r * 0.9, p.y + p.r * 0.72, (c) => c.at === k, small ? 9 : 13);
      if (!(on ? dull : full)) this.zone(p.x, p.y, p.r * 2.3, p.r * 2.7, { act: on ? "frapper" : "chercher", at: k }); return { ...p, img };
    });
    if (pick?.act === "defier") this.choisi(cx, this.H * 0.27, bh * 0.52, T.aube); if (!on && w.total) this.zone(cx, this.H * 0.27, bh * 0.9, bh, { act: "defier" });
    this.cercle(cx, this.H * 0.93, Math.min(this.W * 0.46, 420), this.H * 0.075, w.circle, w.circleMax).setDepth(490); this.crew = this.rangee(this.m.seats, this.H + agents * 0.2, agents);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    void next; const of = (s = 0) => this.crew.get(s) ?? { x: this.W / 2, y: this.H }, coeur = { x: this.W / 2, y: this.sol - this.H * 0.2 }, u = Math.min(0.56, this.W / 1000 + 0.16);
    const acts = ev.filter((e) => ["cherche", "frappe", "appelle", "rate"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => {
      await this.pas(i, acts.length); const a = of(e.s); if (e.k === "rate") return this.rate(a); if (e.k === "appelle") { this.o.sound("pose"); this.onde(a.x, a.y, 60, T.aube, 520); return; } const k = e.t!, j = ((i * 37) % 60) - 30, p = this.seals[k]!;
      if (e.k === "cherche") { await this.lancer(`sceau-${k}-on`, a, p, { c: String(k), u: u * 0.7 }); this.o.sound("lit"); this.onde(p.x, p.y, p.r * 1.8, LUMIERE[k]!); return; }
      await this.lancer(`sceau-${k}-on`, a, { x: coeur.x + j, y: coeur.y + j / 2 }, { c: String(k), u }); const fort = e.n! >= 12; this.o.sound(fort ? "forte" : "frappe"); this.onde(coeur.x + j, coeur.y, fort ? 120 : 60, LUMIERE[k]!); this.eclats(coeur.x + j, coeur.y, String(k), fort ? 14 : 6); this.chiffre(coeur.x + j, coeur.y - 22, `-${e.n}`, fort ? T.citron : T.porcelaine, fort ? 32 : 22); if (fort) this.secoue(6);
    }));
    for (const e of ev) {
      const p = e.t === undefined ? null : this.seals[e.t]!;
      if (e.k === "tinte" && p) { this.o.sound("compte"); this.onde(p.x, p.y, p.r * 1.4, T.brume, 420); await this.wait(180); }
      if (e.k === "fragment" && p) for (let i = 0; i < Math.min(2, e.n!); i++) { const g = this.img("eclat", p.x, p.y, 0.5).setDepth(705); this.o.sound("gong"); await this.move(g, { y: p.y - p.r * 2, scale: g.scale * 1.8, angle: 40 }, 300, "Back.easeOut"); await this.move(g, { x: this.bell.x, y: this.bell.y, scale: g.scale * 0.5, angle: 220 }, 420, "Quad.easeIn"); this.eclats(this.bell.x, this.bell.y, "c", 10); this.onde(this.bell.x, this.bell.y, this.W * 0.3, T.aube, 760); g.destroy(); this.tweens.add({ targets: this.bell, angle: 8, duration: 110, yoyo: true, repeat: 2 }); await this.wait(160); }
      if (e.k === "complet" && p) { this.o.sound("domaine"); this.voile(LUMIERE[e.t!]!, 0.35, 600); this.onde(p.x, p.y, 140, LUMIERE[e.t!]!, 760); this.eclats(p.x, p.y, String(e.t), 18); await this.wait(420); }
      if (e.k === "defi" || e.k === "eveil") { this.o.sound("alerte"); this.voile("#1a0a20", 1, 1200); this.secoue(14); await this.wait(760); }
      if (e.k === "glas" && this.boss) { this.o.sound("gong"); const y = this.boss.y; this.onde(this.bell.x, this.bell.y, this.W * 0.8, "#ff9ad0", 800); this.tweens.add({ targets: this.bell, angle: 16, duration: 120, yoyo: true, repeat: 3 }); await this.move(this.boss, { y: y + this.H * 0.05, scale: this.boss.scale * 1.08 }, 220, "Quad.easeIn"); this.secoue(10); this.voile(T.orchidee, 0.4); this.entame(e.n!); await this.move(this.boss, { y, scale: this.boss.scale / 1.08 }, 300); }
      if (e.k === "assourdit" && p) { this.o.sound("rate"); this.onde(p.x, p.y, p.r * 1.6, "#ff9ad0", 420); await this.move(p.img, { alpha: 0.4 }, 220); }
      if (e.k === "sonneur-tombe" && this.boss) { this.o.sound("victoire"); this.voile("#fffef2", 0.9, 900); this.onde(coeur.x, coeur.y, this.W, T.citron, 1000); this.eclats(coeur.x, coeur.y, "c", 24); await this.move(this.boss, { alpha: 0, y: this.boss.y - 30 }, 760); }
      if (e.k === "cercle-rompu") { this.o.sound("brise"); this.voile("#fffef2", 0.9, 700); this.secoue(16); await this.wait(500); } if (e.k === "aube") { this.voile(T.aube, 0.9, 1100); await this.wait(700); }
    }
    await this.wait(340);
  }
}
