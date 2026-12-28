import type { CommerceView } from "@p2/pedagogy/client";
import { M, b, c, g, hach, svg, t } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

export const BIENS_ICONES = ["ble", "tissu", "cuivre", "sel", "verre"] as const satisfies readonly Objet[];
type Offre = { donne: number; veut: number };
/** Les quatre étages de la merveille, du socle à la coupole. */
export const ETAGES = [
  svg(160, 46, b("M4 14H156V44H4Z", M.argile) + b("M0 6H160V15H0Z", M.terre) + [22, 58, 94, 130].map((x) => b(`M${x - 9} 44V28C${x - 9} 18 ${x + 9} 18 ${x + 9} 28V44Z`, M.nuit, 2.4)).join("") + hach(10, 40, 36, 0, 12, -80, 5)),
  svg(160, 46, b("M20 12H140V44H20Z", M.soufre) + b("M14 4H146V13H14Z", M.cuivre) + [36, 58, 80, 102, 124].map((x) => b(`M${x - 5} 13H${x + 5}V44H${x - 5}Z`, M.craie, 2.4)).join("")),
  svg(160, 46, b("M36 12H124V44H36Z", M.cobalt) + b("M30 4H130V13H30Z", M.craie) + c(80, 28, 11, M.soufre) + t("M80 28V21M80 28 85 31", M.basalte, 2.4) + hach(44, 40, 14, 0, 12, -80, 2) + hach(104, 40, 9, 0, 12, -80, 2)),
  svg(160, 46, b("M50 44C50 16 66 10 80 10 94 10 110 16 110 44Z", M.vert) + b("M77 0H83V12H77Z", M.fonte) + b("M83 1 102 5 83 10Z", M.cinabre, 2.4) + g(62, 38, 68, 20, 4) + g(74, 34, 78, 18, 3)),
] as const;
/** Le Commerce des civilisations : des voiles au large, un quai, et sa merveille qui monte. */
export class PortScene extends SparkScene {
  private get w() { return this.m.world as CommerceView; }
  private pads: { x: number; y: number }[] = []; private ships = new Map<number, { x: number; y: number; img: Phaser.GameObjects.Image }>(); private tower = { x: 0, y: 0, h: 0 };
  protected needs() { return [...BIENS_ICONES, "bateau", "nuage", "etoile"] as const; }
  protected override own() { return Object.fromEntries(ETAGES.map((x, i) => [`etage-${i}`, x])); }
  protected override poses(): Pose[] { return [{ kind: "sac", tool: "sac" }]; }
  protected override sky() { return "#f3d9a6"; }
  protected draw() {
    const w = this.w, { W, H } = this, pads = H * (this.big ? 0.26 : 0.29), quay = H - pads - (this.big ? 74 : 46), sea = H * 0.27, me = w.mine === null ? null : w.traders[w.mine]!, pick = this.m.pick as (Partial<Offre> & { produire?: boolean; batir?: boolean }) | null, floor = (this.big ? 150 : 82), fh = floor * 0.29;
    for (const [x, y, s] of [[0.14, 0.1, 54], [0.5, 0.06, 40]] as const) this.loop(this.thing("nuage", W * x, H * y, s), { x: `+=${W * 0.06}` }, 14_000);
    this.stratum(sea, M.vert, 2, { amp: 3, cut: M.craie }); this.stratum(sea + (quay - sea) * 0.45, "#3f8f86", 5, { amp: 4, cut: M.craie }); this.stratum(quay, M.terre, 6, { amp: 1.5, cut: M.argile }); this.stratum(H - pads - 2, M.fonte, 3, { amp: 2, cut: M.cendre });
    // les autres civilisations : une voile, leur bien, et l'offre qu'elles affichent
    const others = this.m.seats.filter((s) => s.i !== w.mine).slice(0, this.big ? 6 : 4), room = W - floor * 1.15, gap = room / Math.max(1, others.length); this.ships = new Map();
    others.forEach((s, k) => {
      const x = gap * (k + 0.5) + 2, y = sea + (quay - sea) * (k % 2 ? 0.62 : 0.3), size = Math.min(gap * 0.92, this.big ? 128 : 78), img = this.thing("bateau", x, y, size); this.loop(img, { angle: 2.5, y: y - 3 }, 1500 + k * 170); this.ships.set(s.i, { x, y, img });
      this.thing(BIENS_ICONES[w.traders[s.i]!.good]!, x + size * 0.02, y - size * 0.22, size * 0.32); this.artisan(s, x - size * 0.28, y + size * 0.18, size * 0.5);
      const o = this.m.picks.find((p) => p.seat === s.i)?.choice as Partial<Offre> | undefined; if (o?.veut === undefined || o.donne === undefined) return;
      const bw = this.big ? 104 : 74, bh = this.big ? 42 : 29, by = Math.max(bh / 2 + 3, y - size * 0.62), mine = !!me && pick?.donne === o.veut && pick.veut === o.donne, can = !!me && me.stock[o.veut]! >= w.deal; this.poly([x - bw / 2, by - bh / 2, x + bw / 2, by - bh / 2, x + bw / 2, by + bh / 2, x + 6, by + bh / 2, x, by + bh / 2 + 8, x - 6, by + bh / 2, x - bw / 2, by + bh / 2], mine ? M.soufre : can ? M.craie : "#cdd3c6", { line: 3 }); this.thing(BIENS_ICONES[o.donne]!, x - bw * 0.29, by, bh * 0.86); this.thing(BIENS_ICONES[o.veut]!, x + bw * 0.29, by, bh * 0.86); this.poly([x - 7, by - 5, x + 3, by - 5, x + 3, by - 9, x + 10, by, x + 3, by + 9, x + 3, by + 5, x - 7, by + 5], M.cuivre, { line: 2 });
      if (can) this.hot(x, by + size * 0.3, gap * 0.95, size + bh, { donne: o.veut, veut: o.donne });
    });
    // la merveille du joueur, étage par étage
    const tx = W - floor * 0.56, stage = me?.stage ?? 0; this.tower = { x: tx, y: quay + 8, h: fh }; if (me && w.ready) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, x = tx, y = quay - fh * 2; this.poly([x, y, x + Math.cos(a) * floor * 0.8, y + Math.sin(a) * floor * 0.8, x + Math.cos(a + 0.3) * floor * 0.8, y + Math.sin(a + 0.3) * floor * 0.8], M.soufre, { a: 0.75 }); }
    for (let i = 0; i < 4; i++) { const img = this.add.image(tx, quay + 8 - fh * i, `etage-${i}`).setOrigin(0.5, 1).setScale(floor / 160 / this.res).setAlpha(i < stage ? 1 : 0.16); if (i === stage && pick?.batir) img.setAlpha(0.7); }
    if (me) { this.plate(tx, quay - fh * 4 - 6, String(me.points), { size: this.big ? 19 : 14, bg: pick?.batir ? M.soufre : M.basalte, fg: pick?.batir ? M.basalte : M.soufre }); if (w.ready) this.hot(tx, quay - fh * 2, floor, fh * 4.4, { batir: true }); }
    this.line(me ? this.m.seats.filter((s) => s.i === w.mine) : this.m.seats, quay + (this.big ? 66 : 40), this.big ? 88 : 54, { from: 0, to: W * 0.6 });
    // la réserve : son propre bien se produit, les autres se demandent
    const gp = this.big ? 12 : 5, pw = Math.min(170, (W - gp * 6) / 5), x0 = (W - pw * 5 - gp * 4) / 2, py = H - pads + 8, give = me ? Math.max(...me.stock.map((n, k) => (k === pick?.veut ? 0 : n))) : 0;
    this.pads = BIENS_ICONES.map((k, i) => { const x = x0 + i * (pw + gp), mine = me?.good === i; this.slab(x, py, pw, pads - 16, { icon: k, label: this.m.subjects[w.goods[i]!.subject] ?? w.goods[i]!.subject, count: me ? String(me.stock[i]) : undefined, bg: mine ? "#dfe8c0" : M.craie, on: mine ? !!pick?.produire : pick?.veut === i, off: !me || (!mine && give < Math.min(w.deal, w.counter)), choice: mine ? { produire: true } : { veut: i } }); if (pick?.donne === i) this.poly([x + pw / 2 - 9, py + 3, x + pw / 2 + 9, py + 3, x + pw / 2, py - 9], M.cuivre, { line: 2.5 }).setDepth(80); return { x: x + pw / 2, y: py + pads * 0.35 }; });
  }
  private at(i?: number) { const s = this.ships.get(i ?? -1); return s ? { x: s.x, y: s.y } : i === this.w.mine ? { x: this.tower.x - this.tower.h * 2, y: this.tower.y - 20 } : { x: this.W * 0.3, y: this.H * 0.12 }; }
  protected async tell(ev: SceneEvent[]) {
    const mine = this.w.mine;
    await this.cascade(ev, async (e) => {
      const a = this.at(e.s);
      if (["produit-rate", "batit-rate", "offre-ratee", "sans-preneur"].includes(e.k)) { this.o.sound(e.s === mine ? "rate" : "compte"); this.pop(a.x, a.y - 18, "×", M.cinabre, e.s === mine ? 17 : 12); return; }
      if (e.s === mine) this.hop(e.s); else this.tag(a.x, a.y + 24, e.s);
      if (e.k === "produit") { this.o.sound("pierre"); if (e.s === mine) { await this.toss(BIENS_ICONES[e.t!]!, a, this.pads[e.t!]!, 34, 340); this.sparks(this.pads[e.t!]!.x, this.pads[e.t!]!.y, 8); } this.pop(e.s === mine ? this.pads[e.t!]!.x : a.x, e.s === mine ? this.pads[e.t!]!.y : a.y - 18, `+${e.n}`, M.soufre, e.s === mine ? 17 : 12); return; }
      if (e.k === "echange") { const z = this.at(e.o); this.o.sound("cloche"); await Promise.all([this.toss(BIENS_ICONES[e.t!]!, a, z, 34, 520), this.toss(BIENS_ICONES[e.n!]!, z, a, 34, 520)]); this.sparks(a.x, a.y, 12); this.sparks(z.x, z.y, 12); return; }
      if (e.k === "comptoir") { this.o.sound("compte"); await this.toss(BIENS_ICONES[e.n!]!, { x: a.x, y: 0 }, a, 26, 380); return; }
      if (e.k === "etage") { this.o.sound("marteau"); if (e.s === mine) { const y = this.tower.y - this.tower.h * (e.t! - 1), img = this.add.image(this.tower.x, y - 70, `etage-${e.t! - 1}`).setOrigin(0.5, 1).setScale((this.tower.h / 0.29 / 160) / this.res).setDepth(400); await this.move(img, { y }, 420, "Bounce.easeOut"); this.shake(4); this.sparks(this.tower.x, y, 20); this.o.sound("etincelle"); } this.pop(e.s === mine ? this.tower.x : a.x, e.s === mine ? this.tower.y - this.tower.h * 4 : a.y - 18, `+${e.n}`, M.soufre, e.s === mine ? 20 : 13); }
    }, 170);
    await this.wait(480);
  }
}
