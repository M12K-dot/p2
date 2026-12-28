import type { RevolutionView } from "@p2/pedagogy/client";
import { M, hex } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

export const DECOUVERTES = ["levier", "engrenage", "moulin", "vapeur", "herbe", "savon", "microscope", "remedes", "carnet", "presse", "telegraphe", "ampoule", "etincelite"] as const satisfies readonly Objet[];
const TINT = ["#f0c9a6", "#cfe0a6", "#b9cdf0"] as const;
/** La Révolution scientifique : un arbre à trois branches, une découverte à chaque fourche, la synthèse à la cime. */
export class ArbreScene extends SparkScene {
  private get w() { return this.m.world as RevolutionView; }
  private spot: { x: number; y: number; r: number; img: Phaser.GameObjects.Image }[] = []; private book = { x: 0, y: 0 };
  protected needs() { return [...DECOUVERTES, "nuage", "verrou"] as const; }
  protected override poses(): Pose[] { return [{ kind: "sac", tool: "sac" }]; }
  protected override sky() { return "#dfe9d2"; }
  protected draw() {
    const w = this.w, { W, H } = this, m = w.mine, pick = this.m.pick as { vers?: number; enseigner?: boolean } | null, base = H - (this.big ? 92 : 54), top = this.big ? 56 : 34, step = (base - top - (this.big ? 40 : 18)) / 4.55, r = Math.min(step * 0.47, W / 9, 58), arm = Math.min(W * 0.335, 330);
    for (const [x, y, s] of [[0.1, 0.12, 50], [0.86, 0.2, 40]] as const) this.loop(this.thing("nuage", W * x, H * y, s).setAlpha(0.6), { x: `+=${W * 0.05}` }, 15_000);
    this.stratum(base, M.mousse, 4, { amp: 3, cut: M.malachite }); this.stratum(base + (this.big ? 44 : 26), M.terre, 5, { amp: 3, cut: M.argile });
    const at = (i: number) => (i === 12 ? { x: W / 2, y: top } : { x: W / 2 + (Math.floor(i / 4) - 1) * arm * (0.78 + (i % 4) * 0.075), y: base - step * ((i % 4) + 0.62) });
    // le feuillage, taillé en trois masses
    for (const [x, y, z] of [[-1, 2.9, 1.5], [1, 2.9, 1.5], [0, 3.9, 1.6], [-0.75, 1.5, 1.2], [0.75, 1.5, 1.2]] as const) { const q = this.add.graphics(), cx = W / 2 + x * arm * 0.92, cy = base - step * y; q.fillStyle(hex(M.basalte)); q.fillEllipse(cx, cy + 3, step * z * 2.1 + 6, step * z * 1.5 + 6); q.fillStyle(hex(x ? "#8fc08a" : "#a5cf92")); q.fillEllipse(cx, cy, step * z * 2.1, step * z * 1.5); for (let k = 0; k < 7; k++) { const a = k * 0.9 + x, gx = cx + Math.cos(a) * step * z * 0.72, gy = cy + Math.sin(a) * step * z * 0.48; q.fillStyle(0xf1f4ea, 0.5); q.fillTriangle(gx, gy, gx + 12, gy - 5, gx + 8, gy - 1); } }
    // le bois : un tronc, trois branches ; ce que le joueur sait déjà est vert
    const wood = (a: { x: number; y: number }, z: { x: number; y: number }, on: boolean, l: number) => { for (const [e, c] of [[6, M.basalte], [0, on ? M.malachite : M.terre]] as const) { const q = this.add.graphics(); q.lineStyle(l + e, hex(c)); q.beginPath(); q.moveTo(a.x, a.y); for (let k = 1; k <= 8; k++) { const u = k / 8; q.lineTo(a.x + (z.x - a.x) * u + Math.sin(u * Math.PI) * (a.x - W / 2) * 0.05, a.y + (z.y - a.y) * u); } q.strokePath(); } }, root = { x: W / 2, y: base + 8 };
    for (let b = 0; b < 3; b++) { wood(at(b * 4 + 3), at(12), !!m?.known[b * 4 + 3], 4); for (let t = 3; t >= 0; t--) wood(t ? at(b * 4 + t - 1) : root, at(b * 4 + t), !!m?.known[b * 4 + t], 11 - t * 2); }
    this.spot = w.nodes.map((n, i) => {
      const p = at(i), known = !!m?.known[i], open = !!m?.open.includes(i), on = pick?.vers === i, R = i === 12 ? r * 1.12 : r, veiled = !n.subject;
      const q = this.add.graphics(); q.fillStyle(hex(M.basalte)); q.fillCircle(p.x, p.y + 3, R + 3); q.fillStyle(hex(on ? M.soufre : known ? (i === 12 ? M.soufre : TINT[Math.floor(i / 4)]!) : open ? M.craie : "#b9c2b0")); q.fillCircle(p.x, p.y, R);
      if (open && m!.done[i]! > 0) { q.lineStyle(6, hex(M.cuivre)); q.beginPath(); q.arc(p.x, p.y, R - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, m!.done[i]! / n.need)); q.strokePath(); }
      const img = veiled ? this.thing("verrou", p.x, p.y, R * 0.95).setAlpha(0.4) : this.thing(DECOUVERTES[i]!, p.x, p.y, R * 1.42).setAlpha(known ? 1 : open ? 0.9 : 0.35);
      if (n.first !== null) { const s = this.m.seats[n.first]; if (s) this.artisan(s, p.x + R * 0.95, p.y + R * 0.2, R * 1.15).setDepth(60); }
      if (open) { this.plate(p.x, p.y + R + (this.big ? 6 : 3), this.m.subjects[n.subject] ?? n.subject, { size: this.big ? 14 : 10.500, max: W / 3.4, bg: on ? M.soufre : M.craie }).setDepth(130); this.hot(p.x, p.y, R * 2.2, R * 2.2, { vers: i }); if (!on) this.loop(img, { scale: img.scale * 1.06 }, 800); }
      return { ...p, r: R, img };
    });
    // enseigner : le grand livre, au pied de l'arbre
    const h = this.big ? 84 : 50; this.line(this.m.seats, H - 6, h, { from: W * 0.2, to: W - 6, max: this.big ? 12 : 7, pose: this.poses()[0] });
    this.book = { x: W * 0.1, y: H - h * 0.5 - 4 }; if (m) { const can = m.known.some(Boolean), img = this.thing("carnet", this.book.x, this.book.y, h * 0.95).setAlpha(can ? 1 : 0.35); if (pick?.enseigner) this.poly([this.book.x - 8, this.book.y - h * 0.62, this.book.x + 8, this.book.y - h * 0.62, this.book.x, this.book.y - h * 0.46], M.soufre, { line: 3 }); if (can) { this.hot(this.book.x, this.book.y, h, h, { enseigner: true }); this.loop(img, { angle: 4 }, 1400); } }
  }
  protected async tell(ev: SceneEvent[]) {
    await this.cascade(ev.filter((e) => e.s !== undefined && e.k !== "premier"), async (e) => {
      const a = this.from(e.s); this.hop(e.s);
      if (e.k === "impasse" || e.k === "enseigne-rate") { this.miss(e.s); return; }
      if (e.k === "enseigne") { this.o.sound("cloche"); this.sparks(this.book.x, this.book.y, 12, M.craie); this.pop(this.book.x, this.book.y - 30, "+", M.soufre, 16); return; }
      const z = this.spot[e.t!]!; if (e.k === "tatonne") { this.o.sound("compte"); this.pop(z.x, z.y, "…", M.craie, 14); return; }
      this.o.sound("souffle"); await this.toss("carnet", a, z, 24, 420); this.sparks(z.x, z.y, e.k === "decouvre" ? 18 : 6, e.k === "decouvre" ? M.soufre : M.craie);
      if (e.k === "decouvre") { this.o.sound("etincelle"); if (e.s === this.m.me) this.pop(z.x, z.y - z.r, `+${e.n}`, M.soufre, 18); await this.wait(160); }
    }, 130);
    for (const e of ev.filter((x) => x.k === "premier")) { const z = this.spot[e.t!]!, s = this.m.seats[e.s!]!, f = this.artisan(s, z.x, z.y + z.r, z.r * 2.4).setDepth(800); this.o.sound("cloche"); const k = f.scale; f.setScale(k * 0.2); this.sparks(z.x, z.y, 16); await this.move(f, { scale: k }, 260, "Back.easeOut"); await this.wait(420); }
    if (ev.some((e) => e.k === "decouvre" && e.t === 12)) { this.veil(M.soufre, 0.8, 700); this.o.sound("victoire"); await this.wait(500); }
    await this.wait(380);
  }
}
