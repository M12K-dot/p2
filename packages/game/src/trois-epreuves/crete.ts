import type { RelaisView } from "@p2/pedagogy";
import { E, aplat, brume, courbe, degrade, estampe, filet, hex, main, mont, parasol, rond, sapin, svg, tour, type P } from "./encre";
import type { Pose } from "./personnages";
import { EpreuveScene, echarpe, type Art, type Img, type XY } from "./scene";
import type { SceneEvent, SceneModel } from "./types";

/** Équipes de Trois : la montée vers la crête. En haut, la montagne et toutes les équipes ; en bas, ton trio. */
export class CreteScene extends EpreuveScene {
  private get w() { return this.m.world as RelaisView; }
  protected override poses(): Pose[] { return ["debout", "course", "victoire"]; }
  protected override art(): Art {
    return {
      temoin: svg(60, 26, estampe("M4 9C20 5 40 5 56 9V18C40 21 20 21 4 18Z", E.kaki, 3) + aplat("M20 6.500H28V19.500H20ZM34 6.500H42V19.500H34Z", E.papier) + filet("M20 7V19M28 7V19M34 7V19M42 7V19", 1.8)),
      pas: svg(44, 40, [[12, 28], [30, 14]].map(([x, y]) => aplat(rond(x!, y!, 8, 5.5, x!), E.encre) + aplat(rond(x! + 9, y! - 3, 2.6, 2.4), E.encre)).join("")),
      tambour: svg(100, 96, estampe("M14 26C14 58 24 80 30 90H70C76 80 86 58 86 26Z", E.braise, 3.6) + filet("M20 34L40 86L50 36L60 86L80 34", 2.6, E.papier) + estampe(rond(50, 25, 37, 14, 3), E.papier, 3.6)),
      borne: svg(40, 48, estampe("M10 46C8 28 10 14 20 6C30 14 32 28 30 46Z", "#a99a86", 3)),
    };
  }
  private get coupe() { return this.H * (this.large ? 0.56 : 0.52); }
  /** Le sentier en lacets, de 0 (départ) à 1 (crête). */
  private lacet(t: number): XY { const k = Math.max(0, Math.min(1, t)), top = this.H * 0.13, bas = this.coupe - 14, y = bas + (top - bas) * k, a = this.W * (0.34 - 0.25 * k); return { x: this.W * 0.5 + Math.sin(k * Math.PI * 2.7 + 2.3) * a, y }; }
  protected override ambiance() { return String(this.w.legs); }
  protected fond(): string {
    const { W, H } = this, r = main(5), c = this.coupe; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * 0.16, H * 0.12, 24, 24), E.papier, 0.95) + mont(W, H * 0.25, H * 0.13, 4, H, E.celadon, { trait: 2, n: 5 }) + brume(W * 0.02, H * 0.27, W * 0.35, 12, E.blanc, 0.85) + brume(W * 0.66, H * 0.2, W * 0.32, 11, E.blanc, 0.85);
    // la montagne, d'un seul bloc
    const flank: P[] = [[-20, c + 20], [W * 0.1, c * 0.78], [W * 0.24, c * 0.5], [W * 0.37, H * 0.15], [W * 0.5, H * 0.075], [W * 0.63, H * 0.15], [W * 0.77, c * 0.52], [W * 0.92, c * 0.76], [W + 20, c + 20]]; b += estampe(`${courbe(flank, false)}V${H}H-20Z`, E.mousse, 4) + aplat(`${courbe([[W * 0.5, H * 0.08], [W * 0.62, H * 0.17], [W * 0.76, c * 0.55], [W + 20, c + 10]], false)}V${H}H${W * 0.55}C${W * 0.62} ${c * 0.8} ${W * 0.46} ${c * 0.5} ${W * 0.5} ${H * 0.08}Z`, E.foret, 0.6);
    const line = Array.from({ length: 60 }, (_, i): P => { const p = this.lacet(i / 59); return [p.x, p.y]; }), d = `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`; b += filet(d, this.large ? 19 : 12, E.encre, 0.4) + filet(d, this.large ? 14 : 8.5, E.lin);
    const near = (x: number, y: number) => Math.min(...line.map(([a, z]) => Math.hypot(a - x, (z - y) * 1.4))); const trees: P[] = []; for (let i = 0; i < 160; i++) { const y = H * 0.2 + r() * (c - H * 0.2), half = W * (0.1 + 0.42 * ((y - H * 0.08) / (c - H * 0.08))), x = W / 2 + (r() * 2 - 1) * half, s = this.large ? 1 : 0.66; if (near(x, y) > 22 * s && near(x, y - 24 * s) > 18 * s && trees.every(([a, z]) => Math.hypot(a - x, z - y) > 28 * s)) trees.push([x, y]); }
    for (const [x, y] of trees.sort((p, q) => p[1] - q[1])) b += r() < 0.55 ? sapin(x, y, (this.large ? 46 : 29) * (0.7 + y / c / 2), r() < 0.5 ? E.pin : E.foret) : parasol(x, y, (this.large ? 44 : 28) * (0.7 + y / c / 2), E.tendre, Math.round(x), 2.4);
    for (let i = 1; i < this.w.legs; i++) { const p = this.lacet(i / this.w.legs); b += aplat(rond(p.x, p.y, 7, 5), E.kaki) + filet(rond(p.x, p.y, 7, 5), 2); }
    b += tour(W * 0.5, H * 0.115, this.large ? 0.5 : 0.32, 2, { feu: true });
    // au premier plan, la piste où court le trio
    b += estampe(`M-10 ${c + 16}C${W * 0.2} ${c - 4} ${W * 0.42} ${c + 22} ${W * 0.62} ${c + 6}C${W * 0.8} ${c - 6} ${W * 0.94} ${c + 12} ${W + 10} ${c + 4}V${H + 10}H-10Z`, E.tendre, 4) + `<path d="M-10 ${H * 0.86}C${W * 0.3} ${H * 0.8} ${W * 0.7} ${H * 0.87} ${W + 10} ${H * 0.8}V${H + 10}H-10Z" fill="${E.lin}"/>` + filet(`M-10 ${H * 0.86}C${W * 0.3} ${H * 0.8} ${W * 0.7} ${H * 0.87} ${W + 10} ${H * 0.8}`, 3);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = c + 26 + r() * (H * 0.8 - c - 26); b += filet(`M${x - 4} ${y}L${x - 6} ${y - 8}M${x} ${y}V${y - 10}M${x + 4} ${y}L${x + 7} ${y - 7}`, 2, E.mousse, 0.8); }
    return svg(W, H, b, { defs: degrade("c", [[0, "#8fc6d6"], [0.25, E.brume], [0.5, E.papier]]) });
  }
  private trio() { const mine = this.w.mine ?? 0, big = this.large; return this.m.seats.filter((s) => Math.floor(s.i / 3) === mine).map((s, i, l) => ({ s, x: this.W / 2 + (i - (l.length - 1) / 2) * Math.min(this.W * 0.29, 210), y: this.H - (big ? 46 : 26), h: big ? this.H * 0.27 : this.H * 0.31 })); }
  protected draw() {
    const w = this.w, mine = w.mine ?? 0, big = this.large, pick = this.m.pick as { foulee?: number; epauler?: boolean; placer?: boolean; synchro?: boolean } | null, me = w.teams[mine]!;
    // toutes les équipes, sur la montagne
    w.teams.map((t, k) => ({ t, k })).sort((a, b) => (a.k === mine ? 1 : b.k === mine ? -1 : 0)).forEach(({ t, k }) => { const p = this.lacet(t.dist / w.height), g = this.add.container(p.x, p.y).setDepth(k === mine ? 210 : 200); if (k === mine) { const l = this.m.seats.filter((s) => Math.floor(s.i / 3) === k); g.add(l.map((s, i) => this.tete(s, (i - (l.length - 1) / 2) * (big ? 24 : 17), -(big ? 14 : 10), big ? 36 : 25))); this.flotte(g, { y: -3, ms: 700 }); } else { const f = this.add.graphics(); f.fillStyle(hex(E.encre)).fillRect(-1.2, -26, 2.5, 26).fillStyle(hex(echarpe(k))).fillTriangle(1, -26, 20, -20, 1, -12).lineStyle(1.6, hex(E.encre)).strokeTriangle(1, -26, 20, -20, 1, -12); g.add(f); } });
    // l'élan amassé pendant le relais
    const gw = big ? 220 : 88; this.jauge(14, 16, gw, big ? 15 : 12, me.drive / 15, E.kaki); this.img("temoin", 14 + gw + (big ? 30 : 22), big ? 23 : 21, big ? 0.75 : 0.56); this.plaque(14 + gw + (big ? 76 : 56), big ? 23 : 21, String(me.drive), { size: big ? 20 : 16, titre: true });
    if (!w.sync) this.plaque(this.W - 10, big ? 24 : 21, this.sujet(w.subject), { size: big ? 17 : 13, ox: 1, max: this.W * 0.3 });
    const line = this.trio();
    for (const { s, x, y, h } of line) {
      const run = w.runner === s.i, p = this.m.picks.find((q) => q.seat === s.i)?.choice as { epauler?: boolean; placer?: boolean } | undefined; this.ombre(x, y - 2, h * 0.5); if (w.agents[s.i]!.placed) this.img("borne", x + h * 0.3, y + 2, (h / 140) * 0.9, 0.5, 1).setDepth(259);
      this.perso(s, x, y, h * (run ? 1.06 : 0.94), run ? "course" : "debout").setDepth(260); if (run) { const t = this.img("temoin", x + h * 0.3, y - h * 0.46, big ? 1 : 0.7).setAngle(-28).setDepth(262); this.flotte(t, { angle: 0, y: -4, ms: 500 }); }
      this.plaque(x, y + (big ? 16 : 10), s.me ? this.m.words.you : s.short, { size: big ? 14 : 12, bg: s.me ? E.kaki : E.papier, max: 104 });
      if (p?.epauler || p?.placer) this.img(p.epauler ? "volute" : "borne", x, y - h - 8, big ? 0.6 : 0.42).setDepth(265);
      if (w.sync) { const d = this.img("tambour", x, y + 6, big ? 1 : 0.62, 0.5, 1).setDepth(270); if (s.me) { this.invite(d); this.touche(x, y - h * 0.3, h * 0.9, h, { synchro: true }); if (pick?.synchro) this.entoure(x, y - 24, big ? 110 : 74); } }
    }
    if (w.sync) return; const mineAt = line.find((l) => l.s.me); if (!mineAt) return;
    if (w.runner === this.m.me) {
      const y = this.coupe + (big ? 48 : 26); this.texte(this.W / 2, y - (big ? 38 : 24), this.sujet(w.subject), 1).setVisible(false);
      for (const f of [1, 2, 3]) { const x = this.W / 2 + (f - 2) * (big ? 150 : 104), u = big ? 0.72 : 0.5, bg = this.plaque(x, y, " ".repeat(f * 5), { size: big ? 27 : 20, bg: pick?.foulee === f ? E.kaki : E.papier }); for (let k = 0; k < f; k++) this.img("pas", x + (k - (f - 1) / 2) * 32 * u * 1.35, y, u).setDepth(806); void bg; this.touche(x, y, big ? 130 : 96, 50, { foulee: f }); if (pick?.foulee === f) this.entoure(x, y, big ? 88 : 62, 1.7); }
    } else {
      const r = line.find((l) => l.s.i === w.runner); if (r) { this.touche(r.x, r.y - r.h / 2, r.h * 0.8, r.h, { epauler: true }); if (pick?.epauler) this.entoure(r.x, r.y - r.h * 0.5, r.h * 1.1, 0.8); }
      if (!w.placed) this.touche(mineAt.x, mineAt.y - mineAt.h / 2, mineAt.h * 0.8, mineAt.h, { placer: true }); if (pick?.placer) this.entoure(mineAt.x, mineAt.y - mineAt.h * 0.5, mineAt.h * 1.1, 0.8);
    }
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, mine = w.mine ?? 0, line = this.trio(), at = (i?: number) => line.find((l) => l.s.i === i), n = next.world as RelaisView, figs = this.children.list.filter((x): x is Img => (x as Img).depth === 260), fig = (i?: number) => figs[line.findIndex((l) => l.s.i === i)];
    for (const e of ev.filter((x) => x.t === mine)) {
      const p = at(e.s), f = fig(e.s);
      if (e.k === "relais" && p && f) { this.o.sound("pas"); await this.move(f, { y: f.y - 16, x: f.x + 16 }, 170, "Quad.easeOut"); await this.move(f, { y: p.y, x: p.x }, 190, "Quad.easeIn"); this.nuage(p.x, p.y, 60); this.monte(p.x, p.y - p.h, `+${e.n}`, { bg: E.kaki, size: 24 }); this.o.sound("juste"); await this.wait(520); }
      else if (e.k === "rattrape" && p) { const o = at(e.o), g = fig(e.s); this.o.sound("parade"); if (o && g) { await this.move(g, { x: o.x - (o.x > p.x ? 40 : -40) }, 300); this.monte(o.x, o.y - o.h, "+1", { bg: E.tendre }); await this.wait(420); } }
      else if (e.k === "tombe" && p && f) { this.o.sound("rate"); await this.move(f, { angle: 78, y: p.y - 12 }, 260, "Bounce.easeOut"); this.nuage(p.x, p.y, 80); this.monte(p.x, p.y - p.h * 0.6, "...", { bg: E.lin }); await this.wait(480); }
      else if (e.k === "place" && p) { this.o.sound("bois"); await this.move(this.img("borne", p.x + p.h * 0.3, p.y - 60, p.h / 155, 0.5, 1).setDepth(261), { y: p.y + 2 }, 240, "Bounce.easeOut"); }
      else if (["unisson", "synchro", "silence"].includes(e.k)) {
        const good = new Set((e.x ?? "").split(",")); for (const l of line) { this.o.sound("tambour"); const r = this.add.ellipse(l.x, l.y - 40, 30, 14).setStrokeStyle(4, hex(good.has(String(l.s.i)) ? E.kaki : E.lilas)).setDepth(820); void this.move(r, { scale: 5, alpha: 0 }, 520).then(() => r.destroy()); await this.wait(e.k === "unisson" ? 40 : 190); }
        if (e.k === "unisson") { this.eclair(E.kaki, 0.4); this.secoue(8); this.o.sound("gong"); for (const g of figs) void this.move(g, { y: g.y - 34 }, 200, "Quad.easeOut").then(() => this.move(g, { y: g.y + 34 }, 220, "Quad.easeIn")); } await this.wait(360);
        const team = this.children.list.find((x) => (x as { depth?: number }).depth === 210) as unknown as object, d0 = w.teams[mine]!.dist, d1 = n.teams[mine]!.dist; if (team && d1 > d0) { const s = { t: d0 }; await new Promise<void>((r) => { this.tweens.add({ targets: s, t: d1, duration: this.o.reduced ? 1 : 1100, ease: "Sine.easeInOut", onUpdate: () => { const q = this.lacet(s.t / w.height); Object.assign(team, { x: q.x, y: q.y }); }, onComplete: () => r() }); }); const q = this.lacet(d1 / w.height); this.monte(q.x, q.y - 30, `+${e.n}`, { bg: E.kaki, size: 24 }); } else this.o.sound("rate"); await this.wait(520);
      }
    }
    if (ev.some((e) => e.k === "etape")) { this.o.sound("corne"); await this.wait(260); }
  }
}
