import type { CivilisationView } from "@p2/pedagogy/client";
import { M, hex } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

export const QUARTIER_ICONES = ["ble", "ateliers", "ecole", "maisons", "hopital", "phare"] as const satisfies readonly Objet[], RESERVE = ["vivres", "pierre", "carnet"] as const satisfies readonly Objet[], AVIS: Record<string, Objet> = { disette: "sac", orage: "pluie", fievre: "remedes", marchands: "bateau", fete: "etoile" };
/** Où se tient chaque quartier sur la colline, de 0 à 1 ; la ville s'étage du bas vers l'observatoire. */
const SITE = [[0.15, 0.9], [0.85, 0.9], [0.22, 0.54], [0.5, 0.66], [0.78, 0.54], [0.5, 0.33]] as const;
/** La Civilisation ultime : une colline où la ville du niveau s'étage, quartier par quartier, toute la saison. */
export class CiteScene extends SparkScene {
  private get w() { return this.m.world as CivilisationView; }
  private spot: { x: number; y: number; s: number }[] = []; private store: { x: number; y: number }[] = []; private sign = { x: 0, y: 0 };
  protected needs() { return [...new Set<Objet>([...QUARTIER_ICONES, ...RESERVE, ...Object.values(AVIS), "coeur", "nuage", "caisse"])]; }
  protected override poses(): Pose[] { return [{ kind: "marteau", tool: "marteau" }]; }
  protected override sky() { return "#f2c98f"; }
  protected draw() {
    const w = this.w, { W, H } = this, pads = H * (this.big ? 0.22 : 0.25), head = this.big ? 50 : 32, foot = H - pads - 4, pick = this.m.pick as { batir?: number; recolter?: number; soigner?: boolean } | null, tall = foot - head;
    // le soleil bas, les collines, la grande colline en terrasses
    const sun = this.add.circle(W * 0.72, head + tall * 0.24, tall * 0.17, hex(M.soufre)).setStrokeStyle(3, 0x20242d); this.loop(sun, { scale: 1.03 }, 2600);
    for (const [x, y, s] of [[0.12, 0.1, 52], [0.82, 0.05, 44]] as const) this.loop(this.thing("nuage", W * x, head + tall * y, s), { x: `+=${W * 0.05}` }, 15_000);
    this.poly([-4, head + tall * 0.58, W * 0.16, head + tall * 0.42, W * 0.36, head + tall * 0.6, W * 0.7, head + tall * 0.5, W * 0.9, head + tall * 0.36, W + 4, head + tall * 0.54, W + 4, foot, -4, foot], "#c98f62", { line: 3 });
    const hill = (x: number, y: number, rx: number, fill: string) => { const q = this.add.graphics(); q.fillStyle(hex(M.basalte)); q.fillEllipse(x, y, rx * 2 + 7, tall * 1.5 + 7); q.fillStyle(hex(fill)); q.fillEllipse(x, y, rx * 2, tall * 1.5); };
    hill(W / 2, head + tall * 1.03, W * 0.27, "#b9c974"); hill(W / 2, head + tall * 1.16, W * 0.6, "#9db866"); hill(W / 2, head + tall * 1.33, W * 0.44, M.mousse); hill(W / 2, head + tall * 1.5, W * 0.95, "#8fae58"); this.stratum(foot - 4, M.terre, 5, { amp: 2, cut: M.argile });
    const base = Math.min(tall * 0.3, W * 0.2);
    this.spot = w.quarters.map((q, i) => {
      const [fx, fy] = SITE[i]!, x = W * fx, y = head + tall * fy, on = pick?.batir === i, s = base * (0.62 + q.level * 0.12), shown = Math.max(1, Math.min(3, q.level)), span = base * 0.42;
      if (on) { const g = this.add.graphics().setDepth(10 + y / 10); g.fillStyle(hex(M.basalte)); g.fillEllipse(x, y - 2, base * 2.05, base * 0.62); g.fillStyle(hex(M.soufre)); g.fillEllipse(x, y - 4, base * 1.95, base * 0.54); }
      for (let k = shown - 1; k >= 0; k--) this.thing(QUARTIER_ICONES[i]!, x + (k ? (k % 2 ? -1 : 1) * span : 0), y - (k ? base * 0.1 : 0), s * (k ? 0.74 : 1), 0.5, 0.94).setAlpha(q.level ? 1 : 0.5).setDepth(12 + y / 10 - k);
      // rien encore, ou l'étage suivant en cours : un échafaudage
      if (q.to !== null && (q.built > 0 || !q.level)) { const g = this.add.graphics().setDepth(13 + y / 10), a = x - s * 0.5, z = x + s * 0.5, h = s * 0.8; for (const [l, c] of [[5, M.basalte], [2.2, M.argile]] as const) { g.lineStyle(l, hex(c)); for (const v of [a, z]) g.lineBetween(v, y, v, y - h); g.lineBetween(a - 4, y - h * 0.5, z + 4, y - h * 0.5); g.lineBetween(a - 4, y - h, z + 4, y - h); } }
      if (q.level >= 5) this.thing("etoile", x + s * 0.4, y - s * 0.86, s * 0.32).setDepth(90);
      const gw = base * 1.18, gy = y + 3; this.gauge(x - gw / 2, gy, gw, this.big ? 12 : 8, q.to === null ? 1 : (q.work - q.from) / (q.to - q.from), q.to === null ? M.soufre : M.cuivre).setDepth(95); this.plate(x, gy + (this.big ? 23 : 15), `${this.m.subjects[q.subject] ?? q.subject} ${q.level}`, { size: this.big ? 13 : 10, max: base * 1.6, bg: on ? M.soufre : M.craie }).setDepth(130);
      this.friends(this.mates((c) => c.batir === i), x - gw * 0.62, y - base * 0.1); if (q.to !== null && Math.min(w.stock[1]!, w.stock[2]!) >= w.cost * 0.5) this.hot(x, y - base * 0.3, base * 1.5, base * 1.1, { batir: i }); return { x, y: y - s * 0.4, s };
    });
    // en haut : le moral, le chantier du jour, l'avis cloué
    const hs = this.big ? 26 : 16; for (let i = 0; i < w.spiritMax; i++) this.thing("coeur", 5 + hs * (i + 0.5), head * 0.5, hs).setAlpha(i < Math.ceil(w.spirit) ? 1 : 0.2);
    const gx = 10 + hs * w.spiritMax, gw = W - gx - (this.big ? 118 : 74); this.gauge(gx + 6, head * 0.28, gw, head * 0.44, w.done / w.goal, M.cuivre); this.plate(gx + 6 + gw / 2, head * 0.5, `${Math.round(w.done)}/${Math.round(w.goal)}`, { size: this.big ? 15 : 11 });
    const bs = this.big ? 92 : 58, sx = W - bs * 0.6, sy = bs * 0.62; this.sign = { x: sx, y: sy }; this.poly([sx - bs / 2, sy - bs / 2, sx + bs / 2, sy - bs * 0.46, sx + bs * 0.48, sy + bs / 2, sx - bs * 0.47, sy + bs * 0.48], w.event.wait === 0 ? M.soufre : M.craie, { line: 3 }).setDepth(140); const note = this.thing(AVIS[w.event.kind] ?? "etoile", sx, sy - bs * 0.06, bs * 0.66).setDepth(141); if (w.event.wait === 0) this.loop(note, { angle: 8 }, 300); for (let i = 0; i < 3; i++) this.add.circle(sx + (i - 1) * bs * 0.2, sy + bs * 0.38, bs * 0.06, i < 3 - w.event.wait ? 0xb5322b : 0xf1f4ea).setStrokeStyle(2, 0x20242d).setDepth(142);
    this.line(this.m.seats, foot + (this.big ? 10 : 6), this.big ? 76 : 44, { from: W * 0.27, to: W * 0.73, max: this.big ? 10 : 6 });
    // la réserve commune, et le moral à soigner
    const gp = this.big ? 14 : 6, pw = Math.min(200, (W - gp * 5) / 4), x0 = (W - pw * 4 - gp * 3) / 2, py = H - pads + 8; this.store = [];
    RESERVE.forEach((k, i) => { const x = x0 + i * (pw + gp), low = i === 0 && w.stock[0]! < w.meal; this.slab(x, py, pw, pads - 16, { icon: k, label: this.m.subjects[w.quarters[i]!.subject] ?? w.quarters[i]!.subject, count: String(Math.round(w.stock[i]! * 10) / 10).replace(".", ","), bg: low ? "#f3b9a6" : M.craie, on: pick?.recolter === i, choice: { recolter: i }, friends: this.mates((c) => c.recolter === i) }); this.store.push({ x: x + pw / 2, y: py + pads * 0.3 }); });
    this.slab(x0 + 3 * (pw + gp), py, pw, pads - 16, { icon: "coeur", label: this.m.subjects[w.quarters[4]!.subject] ?? w.quarters[4]!.subject, on: !!pick?.soigner, off: w.spirit >= w.spiritMax, choice: { soigner: true }, friends: this.mates((c) => c.soigner === true) }); this.store.push({ x: x0 + 3 * (pw + gp) + pw / 2, y: py + pads * 0.3 });
  }
  protected async tell(ev: SceneEvent[]) {
    const size = this.big ? 36 : 25;
    await this.cascade(ev.filter((e) => e.s !== undefined), async (e) => {
      const a = this.from(e.s); if (e.k === "geste-rate" || e.k === "chantier-rate") { this.miss(e.s); return; } this.hop(e.s);
      if (e.k === "recolte") { const z = this.store[e.t!]!; this.o.sound(e.t === 1 ? "pierre" : e.t === 2 ? "etincelle" : "goutte"); await this.toss(RESERVE[e.t!]!, a, z, size, 360); this.pop(z.x, z.y, `+${Math.round(e.n! * 10) / 10}`.replace(".", ","), M.soufre, 14); return; }
      if (e.k === "soigne") { this.o.sound("cloche"); await this.toss("coeur", a, { x: 60, y: 20 }, size, 420); return; }
      const z = this.spot[e.t!]!; this.o.sound("marteau"); await this.toss("caisse", a, z, size, 380); this.sparks(z.x, z.y, 9); this.pop(z.x, z.y - z.s * 0.4, `+${Math.round(e.n! * 10) / 10}`.replace(".", ","), M.craie, 14);
    }, 130);
    for (const e of ev.filter((x) => x.k === "etage")) { const z = this.spot[e.t!]!, f = this.thing(QUARTIER_ICONES[e.t!]!, z.x, z.y, z.s * 0.5).setDepth(700), k = f.scale; this.o.sound("victoire"); this.veil(M.soufre, 0.45, 420); await this.move(f, { scale: k * 3 }, 320, "Back.easeOut"); this.sparks(z.x, z.y, 22); this.shake(4); await this.wait(420); await this.move(f, { scale: k * 2, alpha: 0 }, 220); }
    const hungry = ev.find((e) => e.k === "faim"), ate = ev.find((e) => e.k === "repas"), food = this.store[0]; if (food && (hungry || ate)) { this.o.sound(hungry ? "eteint" : "compte"); this.pop(food.x, food.y, hungry ? "0" : `-${Math.round(ate!.n! * 10) / 10}`.replace(".", ","), hungry ? M.cinabre : M.craie, 16); if (hungry) this.shake(5); await this.wait(300); }
    const news = ev.find((e) => e.k === "evenement"); if (news) { const good = news.x === "marchands" || news.x === "fete", q = this.thing(AVIS[news.x!] ?? "etoile", this.sign.x, this.sign.y, this.big ? 90 : 60).setDepth(800), k = q.scale; this.o.sound(good ? "cloche" : "casse"); await this.move(q, { x: this.W / 2, y: this.H * 0.4, scale: k * 2.2 }, 420, "Back.easeOut"); this.veil(good ? M.soufre : M.cobalt, 0.5, 520); if (!good) this.shake(9); this.sparks(this.W / 2, this.H * 0.4, 20, good ? M.soufre : M.cendre); await this.wait(420); }
    await this.wait(380);
  }
}
