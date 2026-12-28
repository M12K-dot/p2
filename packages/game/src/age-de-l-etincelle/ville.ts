import type { CatastropheView } from "@p2/pedagogy/client";
import { FENTE, M, hex } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

export const VILLE = ["marche", "ateliers", "ecole", "moulin", "maisons", "four", "puits", "hopital"] as const satisfies readonly Objet[];
const COUP: Record<string, Objet> = { tempete: "vent", inondation: "vague", incendie: "flamme", seisme: "fissure" }, CIEL: Record<string, string> = { tempete: "#8fa3ad", inondation: "#7f9aa6", incendie: "#e3a46a", seisme: "#cdbf9a" };
/** La Catastrophe : la ville sur deux terrasses, et ce qui s'apprête à la frapper. */
export class VilleScene extends SparkScene {
  private get w() { return this.m.world as CatastropheView; }
  private spot: { x: number; y: number; s: number; img: Phaser.GameObjects.Image }[] = [];
  protected needs() { return [...VILLE, "vent", "vague", "flamme", "fissure", "nuage", "blindage", "outils", "abri", "coeur", "fumee"] as const; }
  protected override own() { return { fente: FENTE }; }
  protected override poses(): Pose[] { return [{ kind: "marteau", tool: "marteau" }]; }
  protected override sky() { return CIEL[this.w.kind] ?? M.ciel; }
  protected draw() {
    const w = this.w, { W, H } = this, crew = this.big ? 96 : 60, head = this.big ? 42 : 28, low = H - crew * 1.12, row = (low - head) / 2, cell = W / 4, size = Math.min(cell * 0.74, row * 0.7), pick = this.m.pick as Record<string, number> | null, hit = COUP[w.kind] ?? "vent";
    for (let i = 0; i < 5; i++) this.loop(this.thing("nuage", W * (0.1 + i * 0.2), head * 0.9 + (i % 2) * 14, this.big ? 86 : 56).setTint(w.kind === "tempete" || w.kind === "inondation" ? 0x6b7886 : 0xffffff).setAlpha(0.8), { x: `+=${i % 2 ? 26 : -26}` }, w.kind === "tempete" ? 1600 : 9000);
    this.stratum(head + row * 0.86, M.mousse, 3, { amp: 3, cut: M.malachite }); this.stratum(head + row, M.argile, 4, { amp: 3, cut: M.terre }); this.stratum(head + row * 1.86, "#8fae58", 8, { amp: 3, cut: M.malachite }); this.stratum(low + 2, M.terre, 5, { amp: 3, cut: M.argile });
    if (w.kind === "inondation") { const up = w.town.some((t, i) => i < 4 && (t.now || t.next)), y = up ? head + row * 0.94 : head + row * 1.78, q = this.add.graphics().setDepth(12); q.fillStyle(hex(M.cobalt), 0.5); q.fillRect(0, y, W, low - y + 4); this.loop(q, { y: 4 }, 900); }
    if (w.kind === "seisme") for (let i = 0; i < 4; i++) this.thing("fissure", W * (0.13 + i * 0.25), head + row * (i % 2 ? 1.94 : 0.97), row * 0.3).setAlpha(0.7);
    this.spot = w.town.map((b, i) => {
      const x = cell * ((i % 4) + 0.5), y = head + row * (Math.floor(i / 4) + 0.88) - size * 0.46, up = b.hp > 0, at = pick && Object.values(pick)[0] === i, tag = this.big ? 14 : 11;
      if (at) this.poly([x - cell * 0.46, y - size * 0.6, x + cell * 0.46, y - size * 0.6, x + cell * 0.46, y + size * 0.62, x - cell * 0.46, y + size * 0.62], M.soufre, { line: 3 });
      const img = this.thing(VILLE[i]!, x, up ? y : y + size * 0.24, size).setDepth(20); if (!up) { img.setTint(0x55505a).setAlpha(0.55).setAngle(9); this.loop(this.thing("fumee", x, y - size * 0.1, size * 0.5).setDepth(21).setAlpha(0.8), { y: `-=8` }, 1100); return { x, y, s: size, img }; }
      if (b.hp < w.walls - 0.05) this.thing("fente", x + size * 0.06, y + size * 0.08, size * 0.74).setDepth(22).setAlpha(Math.min(1, 1 - b.hp / w.walls + 0.35));
      // la protection posée devant : une palissade, d'autant plus haute qu'elle encaisse
      if (b.shield > 0.05) { const n = 5, hgt = size * 0.13 * (1 + Math.min(4, b.shield) * 0.75), foot = y + size * 0.52; for (let k = 0; k < n; k++) { const px = x - size * 0.5 + (size / n) * k; this.poly([px, foot, px, foot - hgt, px + size / n / 2, foot - hgt - 5, px + size / n - 1, foot - hgt, px + size / n - 1, foot], M.cuivre, { line: 2 }).setDepth(26); } }
      if (b.empty) this.thing("abri", x - size * 0.42, y + size * 0.36, size * 0.36).setDepth(28);
      const top = y - size * 0.52; if (b.now) { const f = this.thing(hit, x + size * 0.34, top + size * 0.1, size * 0.5).setDepth(40); this.loop(f, { scale: f.scale * 1.16 }, 420); this.plate(x - size * 0.2, top, `-${Math.round(b.now * 10) / 10}`.replace(".", ","), { size: this.big ? 16 : 12, bg: M.cinabre }).setDepth(42); } else if (b.next) { this.thing(hit, x + size * 0.38, top + size * 0.08, size * 0.3).setAlpha(0.65).setDepth(40); }
      const gy = y + size * 0.56; this.gauge(x - size * 0.5, gy, size, this.big ? 13 : 9, b.hp / w.walls, b.hp > w.walls * 0.6 ? M.malachite : b.hp > w.walls * 0.3 ? M.soufre : M.cinabre, w.walls).setDepth(44); this.plate(x, gy + (this.big ? 24 : 16), this.m.subjects[b.subject] ?? b.subject, { size: tag, max: cell - 14, bg: at ? M.soufre : M.craie }).setDepth(130);
      this.friends(this.mates((c) => Object.values(c)[0] === i), x - size * 0.5, y + size * 0.2); this.hot(x, y, cell * 0.96, row * 0.95, { proteger: i }); return { x, y, s: size, img };
    });
    const left = Math.max(0, w.limit - w.lost), hs = this.big ? 30 : 19; for (let i = 0; i < w.limit; i++) this.thing("coeur", 6 + hs * (i + 0.5), head * 0.5, hs).setAlpha(i < left ? 1 : 0.2).setDepth(50);
    this.line(this.m.seats, H - 3, crew, { from: 4, to: W - 4, max: this.big ? 14 : 8 });
  }
  protected async tell(ev: SceneEvent[]) {
    await this.cascade(ev.filter((e) => e.s !== undefined), async (e) => {
      const z = this.spot[e.t!]!; if (e.k === "geste-rate") { this.miss(e.s); return; } this.hop(e.s);
      this.o.sound(e.k === "abrite" ? "cloche" : "marteau"); await this.toss(e.k === "protege" ? "blindage" : e.k === "repare" ? "outils" : "abri", this.from(e.s), z, this.big ? 40 : 28, 360); this.sparks(z.x, z.y, 9, e.k === "repare" ? M.mousse : M.soufre);
    }, 120);
    const hits = ev.filter((e) => ["tient", "fend", "tombe"].includes(e.k)), kind = this.w.kind; if (!ev.some((e) => e.k === "frappe")) return; await this.wait(240);
    // le coup : chacun a sa façon d'arriver
    if (kind === "seisme") { this.o.sound("eteint"); for (let i = 0; i < 4; i++) { this.shake(14); await this.wait(150); } }
    else if (kind === "tempete") { this.o.sound("souffle"); const fly = Array.from({ length: 7 }, (_, i) => this.thing("vent", -60 - i * 40, this.H * (0.12 + i * 0.1), 74).setDepth(600)); await this.move(fly, { x: `+=${this.W + 380}` }, 760, "Quad.easeIn"); fly.forEach((x) => x.destroy()); }
    else if (kind === "inondation") { this.o.sound("goutte"); const fly = Array.from({ length: 6 }, (_, i) => this.thing("vague", (this.W / 5) * i, this.H + 60, this.W / 3).setDepth(600)); await this.move(fly, { y: this.H * 0.56 }, 420); await this.move(fly, { y: this.H + 90 }, 380); fly.forEach((x) => x.destroy()); }
    else { this.o.sound("souffle"); this.veil(M.cuivre, 0.6, 420); await this.wait(260); }
    await this.cascade(hits, async (e) => {
      const z = this.spot[e.t!]!; if (e.k === "tient") { this.o.sound("pierre"); this.sparks(z.x, z.y, 14, M.craie); this.pop(z.x, z.y, "0", M.mousse, 16); return; }
      if (e.k === "fend") { this.o.sound("casse"); this.shake(5); this.pop(z.x, z.y, `-${Math.round(e.n! * 10) / 10}`.replace(".", ","), M.cinabre, 17); return; }
      this.o.sound("eteint"); this.shake(12); this.sparks(z.x, z.y, 20, M.cendre); await this.move(z.img, { y: z.y + z.s * 0.3, angle: 12, alpha: 0.4 }, 420, "Quad.easeIn"); this.pop(z.x, z.y - 10, `-${e.n}`.replace(".", ","), M.cinabre, 22);
    }, 200);
    await this.wait(520);
  }
}
