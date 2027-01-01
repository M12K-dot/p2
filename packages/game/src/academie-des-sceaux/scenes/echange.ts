import type { sceaux } from "@p2/pedagogy/client";
import { ECOLE } from "../eleves";
import { fragment, lanterne, pont } from "../lieux";
import { SceauxScene, type Img } from "../scene";
import { TEINTE as T, hex } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.EchangeView;
type P = { x: number; y: number };
/** Un pont de corde entre deux falaises. En face, son équipier et ses lanternes ; devant, les siennes. */
export class EchangeScene extends SceauxScene {
  private lamps = new Map<string, { x: number; y: number; img: Img }>(); private moi: P = { x: 0, y: 0 }; private lui: P = { x: 0, y: 0 };
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.42; }
  protected override vues() { return [{ vu: "dos" as const, camp: true }, { vu: "face" as const, camp: true }]; }
  protected art() { return { fond: pont(this.W, this.H, this.sol, ECOLE), grain: fragment, ...Object.fromEntries([0, 1].flatMap((t) => [[`lampe-${t}`, lanterne(false, ECOLE[t]!)], [`lampe-${t}-on`, lanterne(true, t ? "#ff9ad0" : "#7de3c8")]])) }; }
  private corde(a: P, b: P, knots: number) {
    const g = this.add.graphics().setDepth(300), q = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * this.H * 0.05 }), n = 22;
    for (const [c, w, o] of [[T.abysse, 9, 0.6], [T.aube, 4, 1]] as const) { g.lineStyle(w, hex(c), o).beginPath(); for (let i = 0; i <= n; i++) { const p = q(i / n); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); } g.strokePath(); }
    for (let k = 0; k < Math.min(knots, 9); k++) { const p = q((k + 1) / (Math.min(knots, 9) + 1)); this.add.circle(p.x, p.y, 7, hex(T.aube)).setStrokeStyle(2.5, hex(T.abysse)).setDepth(302); this.add.circle(p.x, p.y, 3, hex(T.citron)).setDepth(303); }
    return q;
  }
  protected draw() {
    const w = this.w, small = this.W < 520, h = Math.min(this.H * 0.34, 210), me = this.m.me === null ? 0 : this.m.me, team = this.m.seats[me]!.team, p = w.partner ?? 1, pick = this.m.pick as { from?: string; card?: number } | null; this.fond(); this.ambiance(this.sol + 20); this.lamps.clear();
    this.lui = { x: this.W * (small ? 0.76 : 0.72), y: this.sol + h * 0.12 }; this.moi = { x: this.W * (small ? 0.2 : 0.26), y: this.H + h * 0.1 };
    this.corde({ x: this.moi.x, y: this.moi.y - h * 0.62 }, { x: this.lui.x, y: this.lui.y - h * 0.28 }, w.crew === null ? 0 : w.crews[w.crew]!.knots);
    this.eleve(this.m.seats[p]!, this.lui.x, this.lui.y, h * 0.8, "face", true).setDepth(290); this.mot(this.lui.x, this.lui.y + 12, this.m.seats[p]!.short, { size: small ? 11 : 15, max: this.W * 0.3 }).setDepth(560);
    if (this.m.me !== null) this.eleve(this.m.seats[me]!, this.moi.x, this.moi.y, h * 1.06, "dos", true).setDepth(520);
    const row = (list: View["mine"], from: "mien" | "autre", t: number, y: number, x0: number, x1: number) => list.forEach((c, i) => {
      const gap = (x1 - x0) / list.length, x = x0 + gap * (i + 0.5), u = Math.min(gap * 0.82, this.H * 0.2, 104) / 100, on = pick?.from === from && pick.card === i, off = from === "mien" && c.lit;
      const img = this.img(`lampe-${t}${c.lit ? "-on" : ""}`, x, y, u).setDepth(570); this.flotte(img, i % 2 ? -3 : 3, 1900 + i * 210); if (c.lit) this.add.circle(x, y, 52 * u, hex(t ? "#ff9ad0" : "#7de3c8"), 0.16).setDepth(569);
      this.mot(x, y + 60 * u + (small ? 6 : 12), this.m.subjects[c.subject] ?? "", { size: small ? 11 : 15, max: gap * 0.92, c: on ? T.citron : c.lit ? T.aube : T.brume, bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined }).setDepth(810);
      if (on) this.choisi(x, y + 6 * u, 56 * u); if (!off) this.zone(x, y + 10 * u, gap * 0.95, 140 * u, { from, card: i }); this.lamps.set(`${from}${i}`, { x, y, img });
    });
    row(w.theirs, "autre", 1 - team, this.H * (small ? 0.15 : 0.2), this.W * 0.03, this.W * (small ? 0.62 : 0.56)); row(w.mine, "mien", team, this.H * (small ? 0.72 : 0.7), this.W * (small ? 0.37 : 0.44), this.W * 0.98);
    // les autres binômes, en petit, chacun avec sa corde : sur la falaise de gauche
    [...w.crews].map((c, k) => ({ c, k })).sort((a, b) => b.c.points - a.c.points).slice(0, small ? 4 : 5).forEach(({ c, k }, i) => { const r = small ? 9 : 13, x = small ? 14 : 26, y = this.H * (small ? 0.37 : 0.42) + i * r * 2.35, mine = k === w.crew; c.seats.slice(0, 2).forEach((s, q) => this.tete(this.m.seats[s]!, x + q * r * 1.7, y, r, true).forEach((o) => o.setDepth(560 + q))); this.text(x + r * 3.2, y, String(c.points), small ? 14 : 19, mine ? T.citron : T.porcelaine, { ox: 0, weight: 800 }).setStroke(T.abysse, 4).setDepth(563); });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    void next; const w = this.w, me = this.m.me, h = Math.min(this.H * 0.34, 210), qui = (s?: number) => (s === me ? { x: this.moi.x, y: this.moi.y - h * 0.7 } : s === w.partner ? { x: this.lui.x, y: this.lui.y - h * 0.4 } : null);
    const acts = ev.filter((e) => ["eclaire", "recoit", "arrache", "rate"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => {
      await this.pas(i, acts.length); const p = qui(e.s); if (!p) return; if (e.k === "rate") return this.rate(p); const mine = e.s === me, team = this.m.seats[mine ? me! : w.partner!]!.team, d = this.lamps.get(e.k === "eclaire" ? `${mine ? "mien" : "autre"}${e.t}` : `${mine ? "autre" : "mien"}${e.t}`); if (!d) return;
      if (e.k === "eclaire") { this.o.sound("lit"); await this.lancer("grain-c", p, d, { u: 2, ms: 260 }); const g = this.img(`lampe-${team}-on`, d.x, d.y, d.img.scale * this.dens).setDepth(700).setAlpha(0); this.onde(d.x, d.y, 80, team ? "#ff9ad0" : "#7de3c8", 560); await this.move(g, { alpha: 1 }, 320); this.chiffre(p.x, p.y, `+${e.n}`, T.porcelaine, 20); await this.wait(260); g.destroy(); return; }
      this.o.sound(e.k === "recoit" ? "forte" : "frappe"); d.img.setDepth(701); await this.move(d.img, { x: p.x, y: p.y, scale: d.img.scale * 0.55 }, 520, "Cubic.easeInOut"); this.eclats(p.x, p.y, e.k === "recoit" ? "c" : "o", e.k === "recoit" ? 14 : 6); if (e.k === "recoit") this.onde(p.x, p.y, 110, T.citron, 520); this.chiffre(p.x, p.y - 8, `+${e.n}`, e.k === "recoit" ? T.citron : T.porcelaine, e.k === "recoit" ? 32 : 22); d.img.setAlpha(0);
    }));
    for (const e of ev) {
      if (e.k === "noue" && w.crew !== null && w.crews[w.crew]!.seats.includes(e.s!)) { this.o.sound("apaise"); const x = (this.moi.x + this.lui.x) / 2, y = (this.moi.y - h * 0.62 + this.lui.y - h * 0.28) / 2 + this.H * 0.05, k = this.add.circle(x, y, 2, hex(T.aube)).setStrokeStyle(3, hex(T.citron)).setDepth(705); this.onde(x, y, this.W * 0.4, T.aube, 700); this.eclats(x, y, "c", 16); await this.move(k, { radius: 13 }, 320, "Back.easeOut"); this.chiffre(x, y - 16, `+${e.n}`, T.citron, 28); await this.wait(420); }
      if (e.k === "ronde") { this.o.sound("gong"); this.voile(T.aube, 0.4, 600); await this.wait(420); }
    }
    await this.wait(340);
  }
}
