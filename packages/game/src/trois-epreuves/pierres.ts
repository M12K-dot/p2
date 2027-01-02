import type { PiegesView } from "@p2/pedagogy";
import { E, aplat, bambou, brume, courbe, degrade, estampe, filet, hex, main, mont, parasol, rond, sapin, svg, tour, type P } from "./encre";
import type { Pose } from "./personnages";
import { EpreuveScene, echarpe, type Art, type Img } from "./scene";
import type { SceneEvent, SceneModel } from "./types";

/** Une dalle au sommet de son pilier, qui se perd dans la brume. */
export const dalle = (seed: number, top: string, extra = "") => { const r = main(seed), l = 14 + r() * 5, d = 104 + r() * 6; return svg(124, 118, aplat(`M${l} 34C${l + 5} 58 ${l + 9} 84 ${l + 12} 116H${d - 13}C${d - 9} 84 ${d - 4} 58 ${d} 34Z`, "url(#p)") + filet(`M${l} 36C${l + 5} 56 ${l + 8} 72 ${l + 10} 90M${d} 36C${d - 4} 56 ${d - 8} 70 ${d - 10} 86`, 3, E.encre, 0.85) + filet(`M${40 + r() * 8} 52C${42} 62 ${44} 70 ${43} 78M${74 + r() * 8} 50C${76} 60 ${74} 66 ${75} 72`, 2, E.encre, 0.35) + estampe(rond(61, 30, 48, 18, seed), top, 3.4) + extra, { defs: degrade("p", [[0, "#9a8f7c"], [0.55, "#a8a596"], [1, E.brume, 0]]) }); };
const PAS = [[46, 34], [66, 25], [84, 33]].map(([x, y]) => aplat(rond(x!, y!, 6, 3.6, x!), E.pin, 0.75)).join("");

/** Champ des Pièges : des piliers dans la brume, une rangée après l'autre, jusqu'au portique. */
export class PierresScene extends EpreuveScene {
  private get w() { return this.m.world as PiegesView; }
  protected override poses(): Pose[] { return ["debout", "victoire", "assis"]; }
  protected override ambiance() { return String(this.w.rows); }
  protected override art(): Art {
    return {
      "dalle-0": dalle(3, E.lin), "dalle-1": dalle(8, "#dccfa9"), "dalle-2": dalle(15, "#e6dabb"), "dalle-sure": dalle(5, E.tendre, PAS),
      // un piège marqué : il ne reste que le bord du pilier
      "dalle-piege": svg(124, 118, aplat("M20 40C26 60 30 84 32 116H92C95 84 98 60 104 40Z", "url(#p)", 0.75) + estampe(courbe([[18, 40], [30, 47], [44, 39], [58, 50], [74, 40], [90, 47], [105, 39], [98, 54], [62, 60], [26, 55]]), "#8b8375", 3) + estampe("M54 20H70V44H54Z", E.papier, 2.6) + filet("M62 44V56", 4, E.brun) + filet("M58 26L66 38M66 26L58 38", 3.4, E.braise), { defs: degrade("p", [[0, "#7d7668"], [1, E.brume, 0]]) }),
      eclat: svg(30, 24, estampe(courbe([[4, 14], [10, 4], [22, 5], [26, 15], [15, 21]]), E.lin, 2.6)),
    };
  }
  private get bas() { return this.H * (this.large ? 0.765 : 0.755); }
  private get haut() { return this.H * (this.large ? 0.32 : 0.345); }
  private pierre(i: number) { const w = this.w, row = Math.floor(i / w.width), col = i % w.width, k = w.rows > 1 ? row / (w.rows - 1) : 0, gap = Math.min(this.W * 0.225, (this.H * 0.86) / 3) * (1 - 0.2 * k); return { x: this.W / 2 + (col - (w.width - 1) / 2) * gap + (row % 2 ? 1 : -1) * gap * 0.07, y: this.bas - (this.bas - this.haut) * k, u: Math.min(gap / 116, ((this.bas - this.haut) / Math.max(1, w.rows - 1)) / 33) }; }
  /** Où se tient un joueur : sur sa pierre, au départ, ou de l'autre côté. */
  private place(i: number) {
    const w = this.w, a = w.agents[i]!, k = Math.floor(i / 3), at = i % 3, list = this.m.seats.filter((s) => Math.floor(s.i / 3) === k).length, off = at - (list - 1) / 2;
    if (a.arrived) return { x: this.W / 2 + off * (this.large ? 62 : 34), y: this.haut - this.H * (this.large ? 0.1 : 0.105), h: this.large ? 74 : 40 };
    if (a.row < 0) return { x: this.W / 2 + off * (this.large ? 110 : 62), y: this.H * 0.965, h: this.large ? 104 : 56 };
    const p = this.pierre(a.row * w.width + a.col), same = w.agents.flatMap((x, j) => (Math.floor(j / 3) === k && !x.arrived && x.row === a.row && x.col === a.col ? [j] : [])); return { x: p.x + (same.indexOf(i) - (same.length - 1) / 2) * 26 * p.u, y: p.y + 3 * p.u, h: this.large ? 74 : 40 };
  }
  protected fond(): string {
    const { W, H } = this, r = main(31), big = this.large, top = this.haut - H * 0.07; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * 0.2, H * 0.09, big ? 34 : 19, big ? 34 : 19), E.papier) + mont(W, H * 0.17, H * 0.1, 21, H, E.celadon, { trait: 2, n: 5 }) + mont(W, H * 0.23, H * 0.05, 9, H, "#8fb9a5", { trait: 2.4, n: 7 }) + brume(W * 0.04, H * 0.2, W * 0.3, 10, E.blanc, 0.9) + brume(W * 0.62, H * 0.17, W * 0.34, 11, E.blanc, 0.9);
    b += `<path d="M0 ${top}H${W}V${H}H0Z" fill="url(#g)"/>`;
    // la rive d'arrivée et son portique
    const e = this.haut - H * (big ? 0.075 : 0.08), l = W * (big ? 0.27 : 0.2); b += aplat(`M${l} ${e}C${l + 6} ${e + H * 0.05} ${l + 20} ${e + H * 0.09} ${l + 30} ${e + H * 0.16}H${W - l - 30}C${W - l - 20} ${e + H * 0.09} ${W - l - 6} ${e + H * 0.05} ${W - l} ${e}Z`, "url(#r)") + estampe(rond(W / 2, e - 2, W / 2 - l + 10, H * 0.036, 4), E.tendre, 3.4);
    const g = big ? 1.5 : 0.8, gy = e - 6; b += [-1, 1].map((k) => { const x = W / 2 + k * 56 * g; return estampe(`M${x - 7 * g} ${gy}L${x - 5 * g} ${gy - 70 * g}H${x + 5 * g}L${x + 7 * g} ${gy}Z`, E.bois, 3) + [16, 34, 52].map((h, i) => aplat(`M${x - 6 * g} ${gy - h * g}H${x + 6 * g}V${gy - (h + 8) * g}H${x - 6 * g}Z`, i % 2 ? E.papier : E.kaki)).join(""); }).join("") + estampe(`M${W / 2 - 84 * g} ${gy - 62 * g}C${W / 2 - 58 * g} ${gy - 72 * g} ${W / 2 - 46 * g} ${gy - 92 * g} ${W / 2 - 34 * g} ${gy - 98 * g}H${W / 2 + 34 * g}C${W / 2 + 46 * g} ${gy - 92 * g} ${W / 2 + 58 * g} ${gy - 72 * g} ${W / 2 + 84 * g} ${gy - 62 * g}C${W / 2 + 40 * g} ${gy - 66 * g} ${W / 2 - 40 * g} ${gy - 66 * g} ${W / 2 - 84 * g} ${gy - 62 * g}Z`, "#b98549", 3) + [-50, -30, -10, 10, 30, 50].map((k) => filet(`M${W / 2 + k * 0.7 * g} ${gy - 92 * g}L${W / 2 + k * 1.15 * g} ${gy - 70 * g}`, 2, E.brun, 0.7)).join("") + estampe(rond(W / 2, gy - 58 * g, 11 * g, 11 * g), E.papier, 2.6) + aplat(rond(W / 2, gy - 58 * g, 5 * g, 5 * g), E.braise);
    b += tour(W * (big ? 0.86 : 0.88), H * (big ? 0.27 : 0.25), big ? 0.62 : 0.34, 3, { feu: true }) + brume(W * 0.72, H * 0.28, W * 0.3, big ? 15 : 9, E.blanc, 0.95);
    // les parois, de part et d'autre du gouffre
    for (const s of [-1, 1]) { const x = (k: number) => (s < 0 ? W * k : W * (1 - k)), n = big ? 0.13 : 0.035; const pts: P[] = [[x(-0.05), H * 0.27], [x(n * 0.7), H * 0.3], [x(n), H * 0.44], [x(n * 0.75), H * 0.6], [x(n * 1.15), H * 0.76], [x(n * 0.9), H * 1.03], [x(-0.05), H * 1.03]]; b += estampe(courbe(pts), "#7d8f7c", 3.4) + aplat(courbe(pts.map(([a, c]): P => [a - s * -W * n * 0.38, c])), E.foret, 0.55); for (let i = 0; i < (big ? 15 : 7); i++) { const y = H * (0.34 + 0.68 * (i / (big ? 14 : 6))), q = x(n * (0.1 + r() * 0.65)); b += i % 3 === 1 ? parasol(q, y, big ? 74 : 40, E.mousse, i + 3) : i % 3 ? sapin(q, y, big ? 80 : 44, E.pin) : bambou(q, y, big ? 90 : 46, E.tendre, i); } }
    for (let i = 0; i < 6; i++) b += brume(W * (r() * 0.7 + 0.05), H * (0.42 + i * 0.095), W * (0.2 + r() * 0.2), big ? 13 : 8, E.blanc, 0.5);
    // la rive de départ
    b += estampe(`M-10 ${H * 0.91}C${W * 0.2} ${H * 0.885} ${W * 0.36} ${H * 0.925} ${W * 0.5} ${H * 0.905}C${W * 0.7} ${H * 0.885} ${W * 0.86} ${H * 0.92} ${W + 10} ${H * 0.9}V${H + 10}H-10Z`, E.tendre, 4); for (let i = 0; i < 12; i++) { const x = r() * W, y = H * (0.95 + r() * 0.04); b += filet(`M${x - 4} ${y}L${x - 6} ${y - 8}M${x} ${y}V${y - 10}M${x + 4} ${y}L${x + 7} ${y - 7}`, 2, E.mousse); }
    return svg(W, H, b, { defs: degrade("c", [[0, "#f4d9b4"], [0.28, E.papier]]) + degrade("g", [[0, "#cfe0d2", 0], [0.16, "#b9d3c5"], [0.6, "#a3c5b8"], [1, E.brume]]) + degrade("r", [[0, "#8b8375"], [1, "#b9d3c5", 0]]) });
  }
  protected draw() {
    const w = this.w, mine = w.mine ?? 0, big = this.large, me = this.m.me === null ? null : w.agents[this.m.me]!, pick = (this.m.pick as { pierre?: number } | null)?.pierre;
    w.stones.forEach((s, i) => {
      const p = this.pierre(i), open = w.exits.includes(i), img = this.img(s.seen === "sure" ? "dalle-sure" : s.seen === "piege" ? "dalle-piege" : `dalle-${(i * 7) % 3}`, p.x, p.y, p.u, 0.5, 30 / 118).setDepth(p.y); if (me && !open && !s.seen) img.setAlpha(0.86);
      if (!open) return;
      const l = this.plaque(p.x, p.y - (big ? 27 : 16), this.sujet(s.subject), { size: big ? 14.5 : 11.5, max: 100 * p.u, bg: pick === i ? E.kaki : s.seen === "sure" ? "#d6e8bd" : E.papier }); if (this.m.can) this.invite(l);
      this.touche(p.x, p.y - 4, 112 * p.u, (this.bas - this.haut) / Math.max(1, w.rows - 1), { pierre: i }); if (pick === i) this.entoure(p.x, p.y - 2, 92 * p.u, 1.3);
    });
    for (const s of this.m.seats) if (Math.floor(s.i / 3) === mine) { const p = this.place(s.i), a = w.agents[s.i]!; this.ombre(p.x, p.y - 1, p.h * 0.5).setDepth(p.y + 1); const f = this.perso(s, p.x, p.y, p.h, a.out ? "assis" : a.arrived ? "victoire" : "debout").setDepth(p.y + 2).setData("i", s.i); if (a.out) f.setAlpha(0.6); }
    // les autres équipes avancent sur leurs propres piliers : un fanion dit leur rang
    const others = new Map<number, number>(); w.agents.forEach((a, i) => { const k = Math.floor(i / 3); if (k !== mine) others.set(k, Math.max(others.get(k) ?? -1, a.arrived ? w.rows : a.row)); });
    [...others].forEach(([k, row], j) => { const y = row >= w.rows ? this.haut - this.H * 0.08 : row < 0 ? this.H * 0.93 : this.pierre(row * w.width).y, x = this.W - 24 - (j % 3) * 15, g = this.add.graphics({ x, y }).setDepth(790); g.fillStyle(hex(E.encre)).fillRect(-1.2, -24, 2.5, 24).fillStyle(hex(echarpe(k))).fillTriangle(1, -24, 17, -18, 1, -11).lineStyle(1.6, hex(E.encre)).strokeTriangle(1, -24, 17, -18, 1, -11); });
    for (const x of this.m.picks) { const c = (x.choice as { pierre?: number }).pierre, s = this.seat(x.seat); if (c !== undefined && s) { const p = this.pierre(c); this.tete(s, p.x + 40 * p.u, p.y - 2, big ? 36 : 24).setDepth(808); } }
    if (me) for (let k = 0; k < 3; k++) this.img(me.breath > k ? "lanterne-oui" : "lanterne-non", (big ? 30 : 20) + k * (big ? 40 : 25), big ? 38 : 25, big ? 0.95 : 0.6).setDepth(820).setAlpha(me.breath > k ? 1 : 0.6);
    this.nappes(this.H * 0.6, 0.45);
  }
  private fig(i?: number) { return this.children.list.find((x) => (x as Img).getData?.("i") === i && i !== undefined) as Img | undefined; }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, mine = w.mine ?? 0, n = next.world as PiegesView, team = ev.filter((e) => e.s !== undefined && Math.floor(e.s / 3) === mine);
    const saute = async (f: Img, x: number, y: number) => { const y0 = f.y, up = Math.min(y0, y) - 26; this.o.sound("pas"); f.setDepth(830); await this.move(f, { x: (f.x + x) / 2, y: up }, 190, "Quad.easeOut"); await this.move(f, { x, y }, 170, "Quad.easeIn"); this.nuage(x, y, 40); };
    for (const e of team) {
      const f = this.fig(e.s); if (!f) continue; const p = e.t === undefined ? null : this.pierre(e.t), x0 = f.x, y0 = f.y;
      if (p && (e.k === "passe" || e.k === "suit")) { await saute(f, p.x, p.y + 3); this.o.sound("juste"); if (e.k === "passe") this.img("dalle-sure", p.x, p.y, p.u, 0.5, 30 / 118).setDepth(p.y + 0.5); await this.wait(240); }
      else if (p && e.k === "desamorce") { this.o.sound("bois"); this.img("dalle-piege", p.x, p.y, p.u, 0.5, 30 / 118).setDepth(p.y + 0.5); await this.tampon(p.x, p.y - 6, true, 40); await this.wait(320); }
      else if (p && e.k === "effondre") {
        await saute(f, p.x, p.y + 3); this.o.sound("fele"); this.secoue(6); const d = this.img("dalle-0", p.x, p.y, p.u, 0.5, 30 / 118).setDepth(p.y + 0.6), bits = [-1, 0, 1].map((k) => this.img("eclat", p.x + k * 26 * p.u, p.y, p.u).setDepth(831)); this.img("dalle-piege", p.x, p.y, p.u, 0.5, 30 / 118).setDepth(p.y + 0.4);
        void this.move(d, { y: p.y + 90, alpha: 0 }, 460, "Quad.easeIn"); bits.forEach((b, k) => void this.move(b, { y: p.y + 70, x: b.x + (k - 1) * 22, angle: 120 * (k - 1) + 60, alpha: 0 }, 520, "Quad.easeIn")); await this.move(f, { y: p.y + 24, angle: 14 }, 150); this.monte(p.x, p.y - 30, "-1", { bg: E.lilas, size: 20 }); await this.move(f, { x: x0, y: y0, angle: 0 }, 300, "Back.easeOut"); await this.wait(260);
      }
      else if (p && e.k === "glisse") { await saute(f, p.x, p.y + 3); this.o.sound("rate"); await this.move(f, { angle: 18 }, 120); await this.move(f, { angle: 0, x: x0, y: y0 }, 260); }
      else if (e.k === "hesite") { this.o.sound("rate"); await this.move(f, { x: x0 + 7 }, 90); await this.move(f, { x: x0 - 7 }, 130); await this.move(f, { x: x0 }, 90); this.monte(x0, y0 - f.displayHeight, "?", { size: 20 }); await this.wait(320); }
      else if (e.k === "arrive") { this.o.sound("clochette"); await saute(f, this.W / 2 + ((e.s! % 3) - 1) * (this.large ? 62 : 34), this.haut - this.H * 0.1); this.monte(f.x, f.y - f.displayHeight, "!", { bg: E.kaki, size: 22 }); await this.wait(420); }
      else if (e.k === "sorti") { this.o.sound("souffle"); await this.move(f, { alpha: 0.4 }, 300); }
      else if (e.k === "recule") { const a = n.agents[e.s!]!, q = a.row < 0 ? { x: x0, y: this.H * 0.965 } : this.pierre(a.row * w.width + a.col); await saute(f, q.x, q.y + 3); }
    }
    if (ev.some((e) => e.k === "brume-tombe")) { this.o.sound("voile"); this.eclair(E.blanc, 0.85); await this.wait(420); } else await this.wait(160);
  }
}
