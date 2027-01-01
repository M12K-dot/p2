import type { ChaineView } from "@p2/pedagogy/client";
import { M, hex } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

const POSTE = ["outils", "four", "moule", "engrenage", "loupe"] as const satisfies readonly Objet[], CHOSE = ["cuivre", "lingot", "jarre", "lampes", "caisse"] as const satisfies readonly Objet[];
/** La Chaîne de production : un tapis, cinq postes, et ce qui attend devant chacun. */
export class ChaineScene extends SparkScene {
  private get w() { return this.m.world as ChaineView; }
  private post: { x: number; y: number; top: number; img: Phaser.GameObjects.Image }[] = []; private belt = 0; private door = { x: 0, y: 0 };
  protected needs() { return [...POSTE, ...CHOSE, "fumee", "etoile"] as const; }
  protected override poses(): Pose[] { return [{ kind: "marteau", tool: "marteau" }, { kind: "cle", tool: "cle" }]; }
  protected override sky() { return "#cddbd0"; }
  protected draw() {
    const w = this.w, { W, H } = this, pads = H * (this.big ? 0.3 : 0.31), head = this.big ? 62 : 40, cell = Math.min(W / 5, 210), x0 = (W - cell * 5) / 2, belt = (this.belt = H - pads - (this.big ? 64 : 44)), pick = this.m.pick as { poste?: number; regler?: number } | null;
    // l'atelier : de hautes fenêtres, des poutres
    for (let i = 0; i < Math.ceil(W / 96); i++) { const x = i * 96 + 14; this.poly([x, head + 6, x + 34, head - 8, x + 68, head + 6, x + 68, belt * 0.7, x, belt * 0.7], "#e6eee0", { line: 3 }); this.poly([x + 32, head - 4, x + 36, head - 4, x + 36, belt * 0.7, x + 32, belt * 0.7], M.basalte); }
    this.stratum(belt + 14, M.fonte, 3, { amp: 1.5, cut: M.cendre }); this.stratum(H - pads - 4, M.terre, 4, { amp: 2, cut: M.argile });
    // la commande : des caisses livrées sur celles à livrer
    const n = Math.max(1, Math.ceil(w.goal)), cw = Math.min(head * 0.86, (W - 90) / n); for (let i = 0; i < n; i++) this.thing("caisse", 10 + cw * (i + 0.5), head * 0.5, cw * 0.98).setAlpha(w.made >= i + 0.95 ? 1 : 0.22);
    this.door = { x: 10 + cw * (Math.min(n - 1, Math.floor(w.made)) + 0.5), y: head * 0.5 }; if (w.deadline !== null) { const x = 10 + cw * (n / 2); this.poly([x - 2, 3, x + 2, 3, x + 2, head - 3, x - 2, head - 3], M.cinabre, { line: 1.5 }); this.plate(Math.min(W - 40, 10 + cw * n + 34), head * 0.5, `${w.round}/${w.deadline}`, { size: this.big ? 16 : 12, bg: M.cinabre }); }
    // le tapis
    this.poly([-4, belt, W + 4, belt, W + 4, belt + 13, -4, belt + 13], M.basalte); for (let x = 6; x < W; x += 24) this.add.circle(x, belt + 13, 6, hex(M.cendre)).setStrokeStyle(2.5, 0x20242d);
    const size = Math.min(cell * 0.86, belt - head - 26, 140);
    this.post = w.stations.map((s, i) => {
      const x = x0 + cell * (i + 0.5), top = belt - size * 0.62; this.poly([x - size * 0.4, belt + 1, x - size * 0.4, top - size * 0.12, x - size * 0.28, top - size * 0.26, x + size * 0.28, top - size * 0.26, x + size * 0.4, top - size * 0.12, x + size * 0.4, belt + 1], s.state < 0 ? M.cinabre : s.state > 0 ? M.malachite : M.cuivre, { line: 3 });
      const img = this.thing(POSTE[i]!, x, top + size * 0.18, size * 0.56); if (s.state >= 0) this.loop(img, { angle: s.state ? 14 : 6 }, s.state ? 380 : 760);
      if (s.state < 0) this.loop(this.thing("fumee", x + size * 0.22, top - size * 0.34, size * 0.5).setAlpha(0.8), { y: `-=8` }, 900); if (s.state > 0) this.thing("etoile", x + size * 0.3, top - size * 0.22, size * 0.26);
      if (s.state < 1) { const on = pick?.regler === i, kx = x - size * 0.34, ky = top - size * 0.24, q = this.plate(kx, ky, "+", { size: this.big ? 18 : 13, bg: on ? M.soufre : M.craie }).setDepth(80); void q; this.hot(x, top, cell * 0.9, size * 0.9, { regler: i }); } this.friends(this.mates((c) => c.regler === i), x - 10, top - size * 0.4);
      // ce qui attend devant le poste
      if (s.stock !== null) { const k = Math.min(4, Math.ceil(s.stock)), px = x0 + cell * i; for (let z = 0; z < k; z++) this.thing(CHOSE[i - 1]!, px + ((z % 2) - 0.5) * 15, belt - 9 - Math.floor(z / 2) * 13, this.big ? 34 : 23).setDepth(40); this.plate(px, belt + 7, String(Math.round(s.stock * 10) / 10).replace(".", ","), { size: this.big ? 13 : 10.500, bg: s.idle ? M.cinabre : w.store - s.stock < 0.5 ? M.soufre : M.craie }).setDepth(130); }
      return { x, y: top + size * 0.2, top, img };
    });
    const g = this.big ? 10 : 5, py = H - pads + 8; w.stations.forEach((s, i) => { const x = x0 + cell * i + g / 2; this.slab(x, py, cell - g, pads - 16, { icon: POSTE[i]!, label: this.m.subjects[s.subject] ?? s.subject, count: `${Math.round(s.rate * 10) / 10}`.replace(".", ","), on: pick?.poste === i, off: s.idle || s.blocked, choice: { poste: i }, friends: this.mates((c) => c.poste === i) }); });
    this.line(this.m.seats, H - pads + 1, this.big ? 56 : 36, { from: 6, to: W - 6, max: this.big ? 14 : 9 });
  }
  protected async tell(ev: SceneEvent[]) {
    await this.cascade(ev.filter((e) => e.s !== undefined), async (e) => {
      const p = this.post[e.t!]!; if (e.k === "grain" || e.k === "regle-rate") { this.miss(e.s); return; } this.hop(e.s);
      if (e.k === "regle") { this.o.sound("cloche"); this.sparks(p.x, p.y, 12, M.craie); this.pop(p.x, p.top, "+", M.mousse, 16); return; }
      this.o.sound((["pierre", "souffle", "goutte", "roue", "compte"] as const)[e.t!]!); this.sparks(p.x, p.y, 7); await this.wait(120);
    }, 110);
    // le tapis avance d'un poste : chacun voit partir ce qu'il a fait
    const moved = [0, 1, 2, 3, 4].filter((k) => ev.some((e) => e.k === "passe" && e.t === k && (e.n ?? 0) > 0)); if (moved.length) { this.o.sound("roue"); await Promise.all(moved.map(async (k) => { const p = this.post[k]!, q = this.thing(CHOSE[k]!, p.x, this.belt - 12, this.big ? 46 : 32).setDepth(300), next = this.post[k + 1]; await this.move(q, next ? { x: (p.x + next.x) / 2 } : { x: this.door.x, y: this.door.y }, next ? 460 : 620); if (!next) { this.sparks(this.door.x, this.door.y, 14); this.o.sound("etincelle"); } })); }
    for (const e of ev) { if (e.k === "grippe") { const p = this.post[e.t!]!; this.o.sound("casse"); this.shake(5); this.pop(p.x, p.y, "×", M.cinabre, 20); await this.wait(300); } if (e.k === "attend") { const p = this.post[e.t!]!; this.pop(p.x, p.y + 10, "…", M.craie, 14); } if (e.k === "acompte") { this.veil(M.soufre, 0.5); this.o.sound("cloche"); } if (e.k === "retard") { this.veil(M.cinabre, 0.5); this.o.sound("eteint"); this.shake(6); } }
    await this.wait(460);
  }
}
