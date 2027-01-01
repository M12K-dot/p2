import type { MarcheView } from "@p2/pedagogy/client";
import { M } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

export const INVENTIONS = ["presse", "remedes", "telegraphe", "ampoule"] as const satisfies readonly Objet[];
const STORE = [M.cuivre, M.malachite, M.cobalt, M.cinabre] as const;
/** Le Marché des inventions : quatre étals, leur cours à la craie, et l'auteur du plan accroché au-dessus. */
export class HalleScene extends SparkScene {
  private get w() { return this.m.world as MarcheView; }
  private stall: { x: number; y: number; board: number; plan: { x: number; y: number } }[] = []; private purse = { x: 0, y: 0 };
  protected needs() { return [...INVENTIONS, "jeton", "plan", "microscope"] as const; }
  protected override poses(): Pose[] { return [{ kind: "sac", tool: "sac" }]; }
  protected override sky() { return "#efe0bd"; }
  protected draw() {
    const w = this.w, { W, H } = this, crew = this.big ? 108 : 64, floor = H - crew * 0.8, gap = this.big ? 18 : 6, sw = Math.min(230, (W - gap * 5) / 4), x0 = (W - sw * 4 - gap * 3) / 2, top = this.big ? 76 : 44, pick = this.m.pick as Record<string, number> | null, m = w.mine;
    // la halle : une charpente, puis le sol dallé
    for (let i = 0; i <= Math.ceil(W / 130); i++) { const x = i * 130 - 20; this.poly([x, 0, x + 12, 0, x + 76, top * 0.8, x + 64, top * 0.8], M.argile, { line: 2.5 }); this.poly([x + 130, 0, x + 118, 0, x + 54, top * 0.8, x + 66, top * 0.8], M.argile, { line: 2.5 }); } this.poly([-4, top * 0.74, W + 4, top * 0.74, W + 4, top * 0.94, -4, top * 0.94], M.terre, { line: 3 });
    this.stratum(floor, M.fonte, 4, { amp: 1.5, cut: M.cendre });
    this.stall = w.fields.map((f, i) => {
      const x = x0 + i * (sw + gap), cx = x + sw / 2, own = !!m?.plan[i], on = pick ? Object.values(pick)[0] === i : false, buy = !!m && !own && f.author !== null && m.tokens >= w.price, y = top + (this.big ? 34 : 24), desk = floor - (floor - y) * 0.27, aw = (floor - y) * 0.13;
      this.poly([x + 4, y, x + sw - 4, y, x + sw - 4, floor + 4, x + 4, floor + 4], on ? "#f7e48f" : own ? "#e6edca" : M.craie, { line: on ? 4 : 3 });
      // l'auvent rayé
      const n = 6; for (let k = 0; k < n; k++) { const a = x + (sw / n) * k; this.poly([a, y - 4, a + sw / n, y - 4, a + sw / n, y + aw, a + sw / n / 2, y + aw + 7, a, y + aw], k % 2 ? M.craie : STORE[i]!, { line: 2 }); }
      // le cours, écrit sur l'ardoise, et la tendance annoncée
      const by = y + aw + (floor - y) * 0.14, bh = (floor - y) * 0.17; this.poly([x + sw * 0.12, by - bh / 2, x + sw * 0.88, by - bh / 2, x + sw * 0.88, by + bh / 2, x + sw * 0.12, by + bh / 2], M.nuit, { line: 3, ink: M.terre }); const fs = Math.min(bh * 0.66, sw * 0.3); this.thing("jeton", x + sw * 0.25, by, Math.min(bh * 0.62, sw * 0.24)); this.text(x + sw * 0.53, by, String(f.quote), fs, M.soufre, { weight: 850 });
      const q = x + sw * 0.78, r = Math.min(bh * 0.19, sw * 0.08); this.poly(f.trend > 0 ? [q - r, by + r, q + r, by + r, q, by - r] : f.trend < 0 ? [q - r, by - r, q + r, by - r, q, by + r] : [q - r, by - r * 0.35, q + r, by - r * 0.35, q + r, by + r * 0.35, q - r, by + r * 0.35], f.trend > 0 ? M.mousse : f.trend < 0 ? M.cinabre : M.cendre);
      const iy = (by + bh / 2 + desk) / 2, is = Math.min(sw * 0.8, (desk - by - bh / 2) * 1.02); const img = this.thing(INVENTIONS[i]!, cx, iy, is).setAlpha(own ? 1 : 0.4); if (own) this.loop(img, { y: iy - 4 }, 900);
      // le comptoir : le plan en main, ou l'étude en cours
      this.poly([x, desk, x + sw, desk, x + sw, desk + (floor - desk) * 0.3, x, desk + (floor - desk) * 0.3], M.terre, { line: 3 }); const py = desk + (floor - desk) * 0.66; if (own) this.thing("plan", cx - sw * 0.2, py, (floor - desk) * 0.72); else if (m) { const steps = Math.max(1, Math.ceil(m.need)); this.gauge(x + sw * 0.1, py - (this.big ? 8 : 6), sw * (buy ? 0.42 : 0.8), this.big ? 16 : 12, m.study[i]! / m.need, STORE[i]!, steps); }
      if (buy) { const bx = x + sw * 0.76, s = Math.min(sw * 0.46, 64), sel = pick?.acheter === i; this.poly([bx - s / 2, py - s * 0.36, bx + s / 2, py - s * 0.36, bx + s / 2, py + s * 0.36, bx - s / 2, py + s * 0.36], sel ? M.soufre : M.craie, { line: 2.5 }).setDepth(40); this.thing("plan", bx - s * 0.2, py, s * 0.5).setDepth(41); this.text(bx + s * 0.24, py, String(w.price), this.big ? 17 : 12).setDepth(41); }
      this.hot(cx, (y + desk) / 2, sw, desk - y, own ? { fabriquer: i } : { etudier: i }); if (buy) this.hot(x + sw * 0.76, py, sw * 0.46, floor - desk, { acheter: i });
      const a = f.author === null ? null : this.m.seats[f.author]; if (a) { this.artisan(a, x + sw * 0.82, y + 3, this.big ? 58 : 36).setDepth(45); }
      this.plate(cx, desk + (floor - desk) * 0.15, this.m.subjects[f.subject] ?? f.subject, { size: this.big ? 15 : 11, max: sw - 8, bg: on ? M.soufre : M.craie }).setDepth(130);
      return { x: cx, y: iy, board: by, plan: { x: x + sw * 0.82, y: y - 6 } };
    });
    this.line(this.m.seats, H - 3, crew, { from: this.big ? 150 : 84, to: W - 4, max: this.big ? 12 : 7 }); this.purse = { x: this.big ? 70 : 40, y: H - crew * 0.36 };
    if (m) { this.thing("jeton", this.purse.x - (this.big ? 26 : 16), this.purse.y, this.big ? 60 : 38).setDepth(140); this.plate(this.purse.x + (this.big ? 24 : 14), this.purse.y, String(m.tokens), { size: this.big ? 25 : 17, bg: M.basalte, fg: M.soufre }).setDepth(140); }
  }
  protected async tell(ev: SceneEvent[]) {
    const size = this.big ? 34 : 23;
    await this.cascade(ev.filter((e) => e.s !== undefined && e.k !== "auteur" && e.k !== "droits"), async (e) => {
      const a = this.from(e.s), me = e.s === this.m.me; if (["etude-ratee", "achat-rate", "invendu"].includes(e.k)) { this.miss(e.s); return; } this.hop(e.s); const z = this.stall[e.t!]!;
      if (e.k === "vente") { this.o.sound("compte"); await this.toss(INVENTIONS[e.t!]!, a, z, size, 320); this.o.sound("etincelle"); await this.toss("jeton", z, me ? this.purse : a, size, 360); this.pop(a.x, a.y - 16, `+${e.n}`, M.soufre, me ? 19 : 13); return; }
      if (e.k === "achat") { this.o.sound("cloche"); await this.toss("jeton", a, z, size, 320); await this.toss("plan", z, a, size, 340); this.pop(a.x, a.y - 16, `-${e.n}`, M.craie, 13); return; }
      this.o.sound("souffle"); await this.toss("microscope", a, z, size, 340); this.sparks(z.x, z.y, e.k === "plan" ? 18 : 7); if (e.k === "plan" && me) this.pop(z.x, z.y, "+", M.soufre, 20);
    }, 140);
    for (const e of ev.filter((x) => x.k === "auteur")) { const z = this.stall[e.t!]!, s = this.m.seats[e.s!]!, f = this.artisan(s, z.x, z.y + 50, this.big ? 170 : 104).setDepth(800), k = f.scale; this.o.sound("victoire"); f.setScale(k * 0.2); this.sparks(z.x, z.y, 18); await this.move(f, { scale: k }, 260, "Back.easeOut"); await this.wait(420); await this.move(f, { x: z.plan.x, y: z.plan.y + 10, scale: k * 0.35 }, 260); }
    await this.cascade(ev.filter((x) => x.k === "droits"), async (e) => { const a = this.from(e.s); await this.toss("jeton", this.stall[e.t!]!.plan, e.s === this.m.me ? this.purse : a, size, 380); this.pop(a.x, a.y - 16, `+${e.n}`, M.mousse, 13); }, 120);
    if (ev.some((e) => e.k === "cours")) { this.o.sound("roue"); for (const z of this.stall) this.sparks(z.x, z.board, 5, M.craie); await this.wait(260); }
    await this.wait(420);
  }
}
