import type { sceaux } from "@p2/pedagogy/client";
import { stade } from "../decor";
import { ECOLE } from "../eleves";
import { SceauxScene, type Place } from "../scene";
import { EPREUVE, medaillon } from "../signes";
import { LUMIERE, TEINTE as T, hex } from "../trait";
import type { SceneEvent } from "../types";
type View = sceaux.TournoiView;

/** Deux terrasses, deux couleurs. Les écoles se font face, puis les champions s'avancent. */
export class TournoiScene extends SceauxScene {
  private who = new Map<number, Place>();
  private get w() { return this.m.world as View; }
  protected override vues() { return [{ vu: "face" as const, camp: true }]; }
  protected art() { return { fond: stade(this.W, this.H, this.H * 0.44, ECOLE), ...Object.fromEntries(Object.entries(EPREUVE).map(([k, d]) => [`epreuve-${k}`, medaillon(d, T.aube, true)])) }; }
  private coeurs(x: number, y: number, n: number, max: number, c: string, dir: 1 | -1, small: boolean) { const g = small ? 9 : 14; for (let i = 0; i < max; i++) this.add.circle(x + dir * i * g, y, small ? 3.4 : 5.4, hex(i < n ? c : T.abysse), i < n ? 1 : 0.6).setStrokeStyle(1, hex(T.porcelaine), i < n ? 0.9 : 0.3).setDepth(560); }
  protected draw() {
    const w = this.w, small = this.W < 520; this.fond(); this.ambiance(this.H * 0.44, { n: 5 }); this.who = new Map();
    // épreuves passées et duels : les lauriers de chaque école
    w.trials.forEach((t, i) => { const x = this.W / 2 + (i - (w.trials.length - 1) / 2) * (small ? 26 : 38); this.add.circle(x, 18, small ? 9 : 13, hex(t.won === null ? T.abysse : ECOLE[t.won as 0 | 1]), 0.95).setStrokeStyle(i === w.now && w.phase === "groupe" ? 2.4 : 1.2, hex(i === w.now && w.phase === "groupe" ? T.citron : T.brume)).setDepth(300); });
    if (w.phase === "groupe") this.groupe(small); else this.duel(small);
  }
  private groupe(small: boolean) {
    const w = this.w, t = w.trials[w.now]!, h = Math.min(this.H * 0.36, 210), pick = this.m.pick as { act?: string } | null, g = this.img(`epreuve-${t.kind}`, this.W / 2, this.H * 0.27, small ? 0.62 : 1.05).setDepth(310); this.flotte(g, -5);
    this.mot(this.W / 2, this.H * 0.27 + (small ? 50 : 82), this.m.subjects[t.subject] ?? "", { size: small ? 12.5 : 18, c: T.aube }).setDepth(312);
    for (const side of [0, 1] as const) {
      const list = this.m.seats.filter((s) => s.team === side), a = side ? this.W * 0.54 : 6, b = side ? this.W - 6 : this.W * 0.46, back = list.filter((s) => !s.me).slice(0, small ? 5 : 8), front = list.filter((s) => s.me), line = [...back, ...front];
      line.forEach((s, i) => { const n = line.length, x = a + ((i + 0.5) / n) * (b - a), y = this.H * (s.me ? 0.99 : 0.88 + (i % 2) * 0.05), H = h * (s.me ? 1.16 : 0.9), img = this.eleve(s, x, y, H, "face", true).setDepth(s.me ? 520 : 400 + i); this.who.set(s.i, { x, y: y - H * 0.6, img }); });
      for (const s of list) if (!this.who.has(s.i)) { const x = side ? this.W - 4 : 4, y = this.H * 0.7; this.who.set(s.i, { x, y, img: this.eleve(s, x, y, h * 0.6, "face", true).setDepth(390) }); }
      if (this.m.me !== null && this.m.seats[this.m.me]!.team === side) { const x = side ? this.W * 0.77 : this.W * 0.23; if (pick?.act) { const p = this.who.get(this.m.me)!; this.choisi(p.x, p.y, h * 0.36, pick.act === "elan" ? T.citron : T.aube); } this.zone(x, this.H * 0.8, this.W * 0.4, this.H * 0.4, { act: pick?.act === "elan" ? "appui" : "elan" }); }
    }
  }
  private duel(small: boolean) {
    const w = this.w, mine = w.mine ?? 0, others = w.duels.map((d, i) => ({ d, i })).filter((x) => x.i !== mine), h = Math.min(this.H * 0.42, 280), hit = Math.min(others.length, small ? 2 : 5), room = this.W * (small ? 0.34 : 0.46);
    // les autres duels, en petit, sur la ligne du fond
    others.slice(0, hit).forEach(({ d }, k) => { const gap = Math.min(room / hit, 170), x = this.W / 2 + (k - (hit - 1) / 2) * gap, y = this.H * 0.45, u = Math.min(gap * 0.56, this.H * 0.17); for (const [seat, dir] of [[d.a, -1], [d.b, 1]] as const) { const s = this.m.seats[seat]!, img = this.eleve(s, x + dir * u * 0.44, y, u, "face", true).setDepth(200).setAlpha((dir < 0 ? d.ha : d.hb) ? 1 : 0.35); if (!this.who.has(seat)) this.who.set(seat, { x: x + dir * u * 0.44, y: y - u * 0.5, img }); } this.mot(x, y + 9, `${d.ha} : ${d.hb}`, { size: small ? 10.5 : 14 }).setDepth(210); });
    const d = w.duels[mine]; if (!d) return;
    for (const [seat, side] of [[d.a, 0], [d.b, 1]] as const) {
      const s = this.m.seats[seat]!, x = this.W * (side ? 0.8 : 0.2), y = this.H * 0.8, n = side ? d.hb : d.ha, me = seat === this.m.me; this.add.ellipse(x, y, h * 0.7, h * 0.13, hex(T.abysse), 0.55).setDepth(399); const img = this.eleve(s, x, y, h, "face", true).setDepth(400); if (!n) img.setAlpha(0.4); this.who.set(seat, { x, y: y - h * 0.5, img });
      this.coeurs(side ? this.W - 16 : 16, this.H * 0.8 - h - (small ? 8 : 16), n, w.hearts, ECOLE[side], side ? -1 : 1, small); this.text(side ? this.W - 12 : 12, this.H * 0.8 - h - (small ? 24 : 40), me ? this.m.words.you : s.short, small ? 13 : 18, me ? T.citron : T.porcelaine, { ox: side ? 1 : 0, weight: 700 }).setStroke(T.abysse, 4).setDepth(560);
      const hot = w.heat[seat]; if (hot !== null && hot !== undefined) { const hx = this.W * (side ? 0.635 : 0.365), hy = this.H * 0.6, i = this.img(`sceau-${hot}`, hx, hy, small ? 0.3 : 0.5).setDepth(410).setAlpha(0.8); this.flotte(i, -3); this.add.circle(hx, hy, small ? 20 : 33).setStrokeStyle(2, hex(T.corail), 0.9).setDepth(411); }
    }
    // l'éventail des cinq sceaux, en bas
    const pick = this.m.pick as { seal?: number } | null, n = Math.min(this.W, 640), heat = this.m.me === null ? null : w.heat[this.m.me]; [0, 1, 2, 3, 4].forEach((k) => { const x = this.W / 2 + (k - 2) * n * 0.19, r = Math.min(n * 0.062, this.H * 0.065), y = this.H - r * 1.75, on = pick?.seal === k, off = heat === k; this.img(`sceau-${k}${on ? "-on" : ""}`, x, y - r * 0.45, (r * 2) / 120).setDepth(600).setAlpha(off ? 0.35 : 1); this.mot(x, y + r * 0.92, this.m.subjects[w.seals[k]!.subject] ?? "", { size: small ? 10 : 13, max: n * 0.17, c: LUMIERE[k] }).setDepth(810).setAlpha(off ? 0.45 : 1); if (on) this.choisi(x, y - r * 0.45, r * 1.2, LUMIERE[k]); if (!off) this.zone(x, y, r * 2.6, r * 3.2, { seal: k }); });
  }
  protected async tell(ev: SceneEvent[]) {
    const of = (s = 0) => this.who.get(s) ?? { x: this.W / 2, y: this.H * 0.6, img: null }, group = ev.filter((e) => ["elan", "appui", "faux-pas"].includes(e.k)), mid = { x: this.W / 2, y: this.H * 0.27 };
    await Promise.all(group.map(async (e, i) => { await this.pas(i, group.length); const p = of(e.s); if (e.k === "faux-pas") { this.o.sound("rate"); this.chiffre(p.x, p.y, "×", T.corail, 22); return; } const c = e.t ? "o" : "0"; this.o.sound("pose"); const g = this.img(`grain-${c}`, p.x, p.y, e.k === "elan" ? 1.5 : 0.9).setDepth(600); await this.move(g, { x: mid.x + (e.t ? 14 : -14), y: mid.y, alpha: 0.4 }, 420, "Quad.easeIn"); g.destroy(); this.onde(mid.x, mid.y, 40, ECOLE[e.t as 0 | 1]); }));
    const mine = this.w.phase === "duel" ? this.w.duels[this.w.mine ?? 0] : undefined, hits = ev.filter((e) => ["touche", "touche-forte"].includes(e.k)), near = hits.filter((e) => mine && [mine.a, mine.b].includes(e.s!) && [mine.a, mine.b].includes(e.o!)), far = hits.filter((e) => !near.includes(e));
    const blow = async (e: SceneEvent, u: number) => { const a = of(e.s), b = of(e.o); await this.lancer(`sceau-${e.t}-on`, a, b, { c: String(e.t), u }); this.o.sound(e.k === "touche-forte" ? "forte" : "frappe"); this.onde(b.x, b.y, e.k === "touche-forte" ? 90 : 50, LUMIERE[e.t!]!); this.eclats(b.x, b.y, String(e.t), e.k === "touche-forte" ? 12 : 6); this.chiffre(b.x, b.y - 10, `-${e.n}`, e.k === "touche-forte" ? T.citron : T.porcelaine, e.k === "touche-forte" ? 32 : 22); if (u > 0.4 && e.k === "touche-forte") this.secoue(7); if (b.img) this.tweens.add({ targets: b.img, x: b.img.x + 8, duration: 45, yoyo: true, repeat: 1 }); };
    await Promise.all([...near.map((e) => blow(e, Math.min(0.75, this.W / 700))), ...far.slice(0, 12).map(async (e, i) => { await this.pas(i, far.length); await blow(e, 0.2); })]);
    for (const e of ev) {
      if (e.k === "epreuve") { this.o.sound("gong"); const c = ECOLE[e.t as 0 | 1]; this.onde(mid.x, mid.y, this.W * 0.7, c, 800); this.voile(c, 0.4, 500); this.chiffre(this.W * (e.t ? 0.77 : 0.23), this.H * 0.5, "+1", T.citron, 40); await this.wait(720); }
      if (e.k === "epreuve-nulle") { this.o.sound("gong"); await this.wait(420); }
      if (e.k === "duels") { this.o.sound("alerte"); this.voile(T.abysse, 0.9, 700); await this.wait(520); }
    }
    await this.wait(380);
  }
}
