import type { StrategieView } from "@p2/pedagogy";
import { E, aplat, brume, courbe, degrade, estampe, filet, hex, main, mont, parasol, poser, rond, sapin, svg, tour } from "./encre";
import type { Pose } from "./personnages";
import { EpreuveScene, echarpe, type Art } from "./scene";
import type { SceneEvent, SceneModel, SceneSeat } from "./types";

const fanion = (c: string) => svg(34, 46, filet("M7 3V44", 3.6) + estampe("M8 4C16 1 22 9 31 5C28 12 28 17 31 23C22 27 16 18 8 22Z", c, 2.6));
/** Test de Stratégie : cinq collines vues d'en haut, un camp de chaque côté, et des fanions qu'on plante en secret. */
export class CollinesScene extends EpreuveScene {
  private get w() { return this.m.world as StrategieView; }
  protected override tint(s: SceneSeat) { return echarpe(s.team); }
  protected override poses(): Pose[] { return ["debout"]; }
  protected override art(): Art { return { "fanion-0": fanion(echarpe(0)), "fanion-1": fanion(echarpe(1)), etoile: svg(30, 30, estampe("M15 2L19 11L28 12L21 18L23 27L15 22L7 27L9 18L2 12L11 11Z", "#ffd277", 2.2)) }; }
  private colline(i: number) { const p = this.large ? [[0.17, 0.72], [0.31, 0.42], [0.5, 0.74], [0.69, 0.42], [0.83, 0.72]] : [[0.17, 0.77], [0.29, 0.44], [0.5, 0.79], [0.71, 0.44], [0.83, 0.77]]; const [x, y] = p[i]!; return { x: this.W * x!, y: this.H * y!, r: Math.min(this.W * 0.155, this.H * 0.17) }; }
  protected fond(): string {
    const { W, H } = this, r = main(44), big = this.large; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + mont(W, H * 0.13, H * 0.08, 6, H, E.celadon, { trait: 2, n: 6 }) + brume(W * 0.1, H * 0.13, W * 0.3, big ? 12 : 7, E.blanc, 0.9) + brume(W * 0.58, H * 0.11, W * 0.3, big ? 12 : 7, E.blanc, 0.9) + aplat(`M0 ${H * 0.17}C${W * 0.3} ${H * 0.15} ${W * 0.7} ${H * 0.19} ${W} ${H * 0.16}V${H}H0Z`, E.tendre) + filet(`M0 ${H * 0.17}C${W * 0.3} ${H * 0.15} ${W * 0.7} ${H * 0.19} ${W} ${H * 0.16}`, 3);
    // champs en bandes et rivière au milieu
    for (let i = 0; i < 9; i++) b += aplat(rond(r() * W, H * (0.24 + r() * 0.75), W * 0.16, H * 0.05, i), i % 2 ? "#b4cd84" : "#8bb062", 0.8);
    const river = `M${W * 0.5} ${H * 0.16}C${W * 0.44} ${H * 0.28} ${W * 0.56} ${H * 0.36} ${W * 0.5} ${H * 0.5}C${W * 0.42} ${H * 0.62} ${W * 0.28} ${H * 0.86} ${W * 0.36} ${H * 1.03}`; b += filet(river, big ? 44 : 24, E.encre) + filet(river, big ? 37 : 19, "#8fc6d6") + filet(river, big ? 4 : 2.5, E.blanc, 0.7);
    // les deux camps
    b += poser(W * (big ? 0.055 : 0.06), H * (big ? 0.33 : 0.31), tour(0, 0, big ? 0.72 : 0.38, 2, { fanion: echarpe(0), feu: true })) + poser(W * (big ? 0.945 : 0.935), H * (big ? 0.33 : 0.31), tour(0, 0, big ? 0.72 : 0.38, 2, { fanion: echarpe(1) }));
    const trees: [number, number][] = []; for (let i = 0; i < 120 && trees.length < (big ? 34 : 24); i++) { const x = r() * W, y = H * (0.24 + r() * 0.8); if ([0, 1, 2, 3, 4].every((k) => { const p = this.colline(k); return Math.hypot(x - p.x, (y - p.y) * 1.2) > p.r * 1.25; }) && Math.abs(x - W / 2) > 30 && trees.every(([a, c]) => Math.hypot(a - x, c - y) > (big ? 46 : 26))) trees.push([x, y]); }
    for (const [x, y] of trees.sort((p, q) => p[1] - q[1])) b += r() < 0.5 ? parasol(x, y, big ? 60 : 32, E.mousse, Math.round(x), 2.4) : sapin(x, y, big ? 64 : 34, E.pin);
    // les collines, en terrasses
    for (let i = 0; i < 5; i++) { const { x, y, r: R } = this.colline(i); b += aplat(rond(x + 4, y + R * 0.38, R * 1.12, R * 0.42, i), E.encre, 0.22) + estampe(courbe([[x - R * 1.06, y + R * 0.3], [x - R * 0.72, y - R * 0.28], [x - R * 0.34, y - R * 0.62], [x + R * 0.34, y - R * 0.62], [x + R * 0.72, y - R * 0.26], [x + R * 1.06, y + R * 0.3], [x + R * 0.6, y + R * 0.52], [x - R * 0.6, y + R * 0.52]]), E.mousse, 3.8) + filet(`M${x - R * 0.88} ${y + R * 0.02}C${x - R * 0.4} ${y + R * 0.2} ${x + R * 0.4} ${y + R * 0.2} ${x + R * 0.88} ${y + R * 0.02}`, 2.4, E.pin, 0.7) + estampe(rond(x, y - R * 0.53, R * 0.47, R * 0.17, i + 2), "#d9c48f", 3); }
    return svg(W, H, b, { defs: degrade("c", [[0, "#a7d2da"], [0.2, E.papier]]) });
  }
  private score(a: number, b: number) {
    const big = this.large, W = this.W, w = W * (big ? 0.44 : 0.46), h = big ? 20 : 14, y = big ? 20 : 13, x = (W - w) / 2, k = a + b ? a / (a + b) : 0.5, g = this.add.graphics().setDepth(815).setName("score"); g.fillStyle(hex(E.encre)).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3).fillStyle(hex(echarpe(1))).fillRoundedRect(x, y, w, h, h / 2).fillStyle(hex(echarpe(0))).fillRoundedRect(x, y, Math.max(h, w * k), h, h / 2).fillStyle(hex(E.encre)).fillRect(x + w * k - 1.5, y - 5, 3, h + 10);
    return [this.plaque(x - (big ? 34 : 22), y + h / 2, String(a), { size: big ? 25 : 18, titre: true, bg: echarpe(0) }).setDepth(816), this.plaque(x + w + (big ? 34 : 22), y + h / 2, String(b), { size: big ? 25 : 18, titre: true, bg: echarpe(1) }).setDepth(816)];
  }
  protected draw() {
    const w = this.w, big = this.large, mine = w.mine ?? 0, pick = this.m.pick as { met?: number[]; chef?: number | null } | null, met = pick?.met ?? [], me = this.seat(this.m.me);
    this.score(w.score[0], w.score[1]);
    w.hills.forEach((q, i) => {
      const { x, y, r } = this.colline(i), n = met[i] ?? 0, chef = pick?.chef === i, u = big ? 1 : 0.62;
      // fanions plantés, en éventail au sommet
      for (let k = 0; k < n; k++) { const t = n > 1 ? k / (n - 1) - 0.5 : 0, f = this.img(`fanion-${mine}`, x + t * Math.min(r * 1.5, n * 19 * u) + (chef ? -r * 0.12 : 0), y - r * 0.44 + Math.abs(t) * r * 0.34, u * 1.05, 0.2, 0.96).setDepth(310 + k); if (!this.o.reduced) this.tweens.add({ targets: f, angle: { from: -3, to: 4 }, duration: 700 + k * 90, yoyo: true, repeat: -1 }); }
      if (chef && me) this.perso(me, x + r * 0.36, y - r * 0.3, r * 1.0).setDepth(330);
      const v = q.value ?? 0, s = (big ? 0.95 : 0.58); if (q.value === null) this.plaque(x, y + r * 0.03, "?", { size: big ? 20 : 14, titre: true }).setDepth(340); else for (let k = 0; k < v; k++) this.img("etoile", x + (k - (v - 1) / 2) * 27 * s, y + r * 0.02, s).setDepth(340);
      this.plaque(x, y + r * 0.42, this.sujet(q.subject), { size: big ? 15 : 11.5, max: r * 1.7, bg: chef ? E.kaki : E.papier }).setDepth(341); if (chef) this.entoure(x, y - r * 0.05, r * 1.5, 1.18).setDepth(300);
      this.touche(x, y - r * 0.05, r * 2, r * 1.5, { plus: i });
    });
    const by = new Map<number, number>(); for (const p of this.m.picks) { const c = (p.choice as { chef?: number }).chef, s = this.seat(p.seat); if (c === undefined || !s) continue; const { x, y, r } = this.colline(c), k = by.get(c) ?? 0; by.set(c, k + 1); if (k < 4) this.tete(s, x - r * 0.82 + k * (big ? 26 : 16), y + r * 0.02, big ? 38 : 24).setDepth(345); }
    this.nappes(this.H * 0.95, 0.35);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const big = this.large, n = next.world as StrategieView, last = n.last, me = this.m.me, u = big ? 1 : 0.62, mine = this.w.mine ?? 0, score: [number, number] = [...this.w.score];
    const chief = ev.find((e) => e.s === me && e.s !== undefined && (e.k === "chef" || e.k === "chef-bloque")); if (chief?.t !== undefined) { const { x, y, r } = this.colline(chief.t), s = this.seat(me); if (s) { const f = this.perso(s, x, y - r * 0.4, r).setDepth(400); this.o.sound(chief.k === "chef" ? "juste" : "rate"); if (chief.k === "chef") { await this.move(f, { y: f.y - 16 }, 150, "Quad.easeOut"); await this.move(f, { y: f.y + 16 }, 150, "Quad.easeIn"); } else await this.move(f, { angle: 70 }, 260, "Bounce.easeOut"); await this.wait(320); f.destroy(); } }
    for (const e of ev.filter((x) => x.k === "colline" || x.k === "colline-nulle")) {
      const i = e.o ?? 0, { x, y, r } = this.colline(i), force = [last?.force[0][i] ?? 0, last?.force[1][i] ?? 0]; this.o.sound("tambour");
      const pair = ([0, 1] as const).map((t) => { const side = t ? 1 : -1, f = this.img(`fanion-${t}`, x + side * r * 1.4, y - r * 0.3, u * 1.25, 0.2, 0.96).setDepth(700 + t), l = this.plaque(x + side * r * 0.62, y - r * 0.12, String(force[t]).replace(".", this.m.words.virgule), { size: big ? 21 : 15, titre: true, bg: echarpe(t) }).setDepth(820); return { f, l }; }); await Promise.all(pair.map((p, t) => this.move(p.f, { x: x + (t ? 1 : -1) * r * 0.42 }, 260, "Quad.easeOut")));
      if (e.k === "colline" && e.t !== undefined) { const t = e.t as 0 | 1, lose = pair[1 - t]!; this.o.sound(t === mine ? "sceau" : "coup"); void this.move(lose.f, { angle: t ? -80 : 80, alpha: 0 }, 260); lose.l.destroy(); await this.move(pair[t]!.f, { x: x - 6 * u, scale: (u * 2) / this.res }, 240, "Back.easeOut"); this.monte(x, y - r * 0.9, `+${e.n}`, { bg: echarpe(t), size: big ? 24 : 18 }); score[t] += e.n ?? 0; this.children.getByName("score")?.destroy(); this.children.list.filter((c) => (c as { depth?: number }).depth === 816).forEach((c) => c.destroy()); this.score(score[0], score[1]); pair[t]!.l.destroy(); }
      else { this.o.sound("parade"); await this.wait(180); pair.forEach((p) => p.l.destroy()); }
      await this.wait(170);
    }
    await this.wait(420);
  }
}
