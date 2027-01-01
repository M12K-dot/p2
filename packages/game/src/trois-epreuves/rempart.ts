import type { GuetView } from "@p2/pedagogy";
import { E, aplat, brume, casePointue, courbe, degrade, estampe, filet, hex, main, mont, rond, sapin, svg } from "./encre";
import type { Pose } from "./personnages";
import { EpreuveScene, echarpe, type Art, type Img } from "./scene";
import type { SceneEvent } from "./types";

/** Mission d'Infiltration : le chemin de ronde, la nuit. L'entrée à gauche, la salle des cartes à droite, et deux lanternes qui balaient. */
export class RempartScene extends EpreuveScene {
  private get w() { return this.m.world as GuetView; }
  protected override poses(): Pose[] { return ["debout", "course", "victoire"]; }
  protected override ambiance() { return `${this.w.end}-${this.w.cells.map((c) => Number(c.bush)).join("")}`; }
  protected override art(): Art {
    return {
      guet: svg(70, 84, filet("M35 2V16", 3.5) + estampe("M16 22C10 34 10 54 17 64H53C60 54 60 34 54 22Z", "#ffd277", 3.6) + filet("M13 34H57M11 44H59M13 54H57", 2, E.braise, 0.75) + estampe("M18 15H52V23H18ZM20 63H50V71H20Z", E.brun, 3) + aplat("M28 72H42L39 82H31Z", E.brun)),
      carte: svg(54, 44, estampe("M5 9C18 5 34 13 49 8V35C34 40 18 31 5 36Z", E.papier, 3) + filet("M12 28C18 18 24 28 30 20S40 18 44 15", 2.4, E.braise) + filet("M40 11L47 18M47 11L40 18", 2.4)),
      buisson: svg(74, 46, estampe(courbe([[4, 42], [6, 24], [18, 18], [26, 7], [42, 5], [52, 14], [66, 19], [71, 34], [68, 43], [36, 45]]), E.mousse, 3.2) + filet("M18 30L22 24M34 22L38 15M50 30L55 25M28 37L32 32", 2.2, E.pin)),
      caillou: svg(16, 12, estampe(rond(8, 6, 5.4, 4), E.papier, 1.8)),
    };
  }
  private x(i: number) { const m = this.W * (this.large ? 0.075 : 0.065); return m + ((this.W - 2 * m) * i) / this.w.end; }
  private get sol() { return this.H * (this.large ? 0.77 : 0.74); }
  private get cellule() { return this.x(1) - this.x(0); }
  /** Le cône d'une lanterne qui éclaire les cases `at` et `at + 1`. */
  private cone(at: number, y: number) { const c = this.cellule, x = this.x(at) + c / 2; return { x, y, a: this.x(at) - c * 0.46, b: this.x(at + 1) + c * 0.46 }; }
  protected fond(): string {
    const { W, H } = this, r = main(13), big = this.large, sol = this.sol, mur = H * (big ? 0.5 : 0.47), c = this.cellule; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * 0.72, H * 0.13, big ? 40 : 23, big ? 40 : 23), E.papier) + aplat(rond(W * 0.72 + (big ? 14 : 8), H * 0.12, big ? 34 : 19, big ? 34 : 19), "#2b3b59");
    for (let i = 0; i < 34; i++) b += aplat(rond(r() * W, r() * H * 0.3, 1.5, 1.5), E.papier, 0.85);
    b += mont(W, H * 0.32, H * 0.1, 17, H, E.indigo, { trait: 2, n: 6 }) + brume(W * 0.05, H * 0.31, W * 0.32, big ? 13 : 8, E.celadon, 0.35) + brume(W * 0.56, H * 0.35, W * 0.36, big ? 13 : 8, E.celadon, 0.35);
    for (let i = 0; i < W / 20; i++) b += sapin(i * 21 + r() * 12, mur + 8, (big ? 74 : 44) * (0.7 + r() * 0.5), i % 2 ? "#17393a" : "#1c4441");
    // le mur de pisé, ses tuiles et ses poteaux
    b += estampe(`M-10 ${mur}H${W + 10}V${sol - 6}H-10Z`, "#b99a6b", 3.6); for (let i = 0; i < 26; i++) { const x = r() * W, y = mur + 16 + r() * (sol - mur - 34); b += filet(`M${x} ${y}h${10 + r() * 24}`, 2, E.brun, 0.32); }
    b += estampe(`M-10 ${mur + 4}L-10 ${mur - 12}C${W * 0.3} ${mur - 17} ${W * 0.7} ${mur - 9} ${W + 10} ${mur - 14}V${mur + 5}Z`, E.brun, 3.4); for (let x = 6; x < W; x += big ? 24 : 15) b += filet(`M${x} ${mur - 13}V${mur + 3}`, 2, E.encre, 0.55);
    // la corde où glissent les lanternes
    b += filet(`M-10 ${H * 0.2}C${W * 0.3} ${H * 0.225} ${W * 0.7} ${H * 0.225} ${W + 10} ${H * 0.2}`, 3.4, E.encre) + [0.015, 0.985].map((k) => estampe(`M${W * k - 5} ${mur}L${W * k - 4} ${H * 0.15}H${W * k + 4}L${W * k + 5} ${mur}Z`, E.bois, 3)).join("");
    // la salle des cartes, au bout, et la brèche par où l'on entre
    const e = this.x(this.w.end), s = big ? 2.5 : 1.35; b += casePointue(e - c * 0.05, sol + 2, s, { feu: true, toit: E.braise, mur: E.lin });
    const x0 = this.x(0), z = big ? 1.7 : 1; b += estampe(courbe([[x0 - 34 * z, sol], [x0 - 30 * z, sol - 40 * z], [x0 - 12 * z, sol - 62 * z], [x0 + 14 * z, sol - 58 * z], [x0 + 28 * z, sol - 34 * z], [x0 + 32 * z, sol]]), "#17393a", 3.4) + aplat(rond(x0 - 4 * z, sol - 30 * z, 11 * z, 14 * z), E.celadon, 0.25);
    // le chemin
    b += estampe(`M-10 ${sol}C${W * 0.25} ${sol - 7} ${W * 0.6} ${sol + 6} ${W + 10} ${sol - 3}V${H + 10}H-10Z`, "#6d7a63", 4) + aplat(`M-10 ${sol + H * 0.075}C${W * 0.3} ${sol + H * 0.05} ${W * 0.7} ${sol + H * 0.09} ${W + 10} ${sol + H * 0.06}V${H + 10}H-10Z`, "#47604f") + filet(`M-10 ${sol + H * 0.075}C${W * 0.3} ${sol + H * 0.05} ${W * 0.7} ${sol + H * 0.09} ${W + 10} ${sol + H * 0.06}`, 2.6, E.encre, 0.6);
    for (let i = 0; i <= this.w.end; i++) b += filet(`M${this.x(i) - 9} ${sol + 8}H${this.x(i) + 9}`, 3, E.papier, 0.55);
    for (let i = 0; i < 16; i++) { const x = r() * W, y = H * (0.9 + r() * 0.09); b += filet(`M${x - 4} ${y}L${x - 6} ${y - 9}M${x} ${y}V${y - 11}M${x + 4} ${y}L${x + 7} ${y - 8}`, 2.4, E.pin); }
    return svg(W, H, b, { defs: degrade("c", [[0, "#1b2740"], [0.3, E.indigo], [0.6, "#5a6f8f"]]) });
  }
  private place(i: number) { const w = this.w, a = w.agents[i]!, k = Math.floor(i / 3), same = w.agents.flatMap((x, j) => (Math.floor(j / 3) === k && !x.out && x.at === a.at ? [j] : [])), c = this.cellule; return { x: this.x(a.at) + (same.indexOf(i) - (same.length - 1) / 2) * Math.min(c * 0.5, this.large ? 34 : 17), y: this.sol + (this.large ? 16 : 9) + same.indexOf(i) * 3, h: this.large ? 124 : 66 }; }
  protected draw() {
    const w = this.w, mine = w.mine ?? 0, big = this.large, sol = this.sol, c = this.cellule, t = w.teams[mine]!, pick = this.m.pick as { pas?: number; attendre?: boolean; copier?: boolean } | null, at = w.at ?? 0, cord = this.H * 0.215;
    // la lumière d'aujourd'hui, et celle de la fin de la manche en pointillé
    for (const [j, l] of w.lamps.entries()) {
      const p = this.cone(l.at, cord), n = this.cone(l.next, cord), g = this.add.graphics().setDepth(100).setName(`cone${j}`); g.fillStyle(0xffd277, 0.3).fillPoints([{ x: p.x - 10, y: cord + 34 }, { x: p.x + 10, y: cord + 34 }, { x: p.b, y: sol + 12 }, { x: p.a, y: sol + 12 }] as never, true).fillStyle(0xffd277, 0.4).fillEllipse(p.x, sol + 12, p.b - p.a, big ? 34 : 20);
      const f = this.img("guet", p.x, cord, big ? 1 : 0.62, 0.5, 0.03).setDepth(120).setName(`lampe${j}`); this.flotte(f, { angle: 3, ms: 1300 });
      if (l.next !== l.at) { const d = this.add.graphics().setDepth(125); d.lineStyle(big ? 4 : 3, 0xffd277, 1); const rx = (n.b - n.a) / 2, ry = big ? 17 : 10; for (let k = 0; k < 18; k += 2) { d.beginPath(); for (let q = 0; q <= 4; q++) { const a = ((k + q / 4) / 18) * 2 * Math.PI, X = n.x + Math.cos(a) * rx, Y = sol + 12 + Math.sin(a) * ry; if (q) d.lineTo(X, Y); else d.moveTo(X, Y); } d.strokePath(); } const s = Math.sign(l.next - l.at), ax = p.x + s * (big ? 48 : 30), ay = cord + (big ? 46 : 28); d.fillStyle(0xffd277).fillTriangle(ax, ay - 8, ax + s * 13, ay, ax, ay + 8); }
    }
    w.cells.forEach((q, i) => { if (q.bush && i && i !== w.end) this.img("buisson", this.x(i), sol + (big ? 26 : 15), Math.min(c / 66, big ? 1.25 : 0.62), 0.5, 1).setDepth(330); });
    // les cartes : à recopier là-bas, rapportées ici
    for (let k = 0; k < w.need; k++) { const done = t.brought > k, u = big ? 0.8 : 0.5; this.img("carte", this.W - (big ? 40 : 24) - k * 56 * u, big ? 34 : 22, u).setDepth(820).setAlpha(done ? 1 : t.copied > k ? 0.75 : 0.5); if (done) this.img("sceau", this.W - (big ? 40 : 24) - k * 56 * u, big ? 38 : 25, u * 0.62).setDepth(821); }
    const gw = big ? 210 : 110; this.jauge(big ? 58 : 38, big ? 26 : 17, gw, big ? 15 : 11, t.calm / w.calmMax, t.calm / w.calmMax < 0.3 ? E.braise : E.tendre); this.img("volute", big ? 32 : 21, big ? 34 : 23, big ? 0.36 : 0.24).setDepth(820);
    for (const s of this.m.seats) { const a = w.agents[s.i]!; if (Math.floor(s.i / 3) !== mine) continue; if (a.out) { this.tete(s, this.x(0) - (big ? 26 : 8) + (s.i % 3) * (big ? 30 : 16), sol - (big ? 44 : 26), big ? 42 : 26).setDepth(140); continue; } const p = this.place(s.i); this.ombre(p.x, p.y - 2, p.h * 0.5).setDepth(299); this.perso(s, p.x, p.y, p.h).setDepth(300 + (s.me ? 8 : s.i % 3)).setData("i", s.i); if (a.pieces) this.img("carte", p.x + p.h * 0.2, p.y - p.h * 0.36, p.h / 190).setDepth(311); }
    // les autres équipes, en contrebas
    const far = new Map<number, number>(); w.agents.forEach((a, i) => { const k = Math.floor(i / 3); if (k !== mine) far.set(k, Math.max(far.get(k) ?? 0, a.at)); }); [...far].forEach(([k, i]) => { const g = this.add.graphics({ x: this.x(i) + (k % 3) * 6, y: this.H * 0.965 }).setDepth(335); g.fillStyle(hex(E.encre)).fillRect(-1.2, -22, 2.5, 22).fillStyle(hex(w.teams[k]!.state === "alerte" ? "#7d8a86" : echarpe(k))).fillTriangle(1, -22, 16, -17, 1, -10).lineStyle(1.6, hex(E.encre)).strokeTriangle(1, -22, 16, -17, 1, -10); });
    const ly = sol + (big ? 58 : 36);
    for (const m of w.moves) { const i = at + m, x = this.x(i), on = pick?.pas === m; for (let k = 0; k < Math.abs(m); k++) this.img("caillou", x + (k - (Math.abs(m) - 1) / 2) * (big ? 15 : 10), ly - (big ? 16 : 11), big ? 0.95 : 0.65).setDepth(340).setAlpha(on ? 1 : 0.85); this.touche(x, sol - (big ? 30 : 14), c, big ? 150 : 104, { pas: m }); if (on) { this.entoure(x, sol + (big ? 10 : 4), Math.min(110, c * 1.5), 1); this.plaque(Math.max(56, Math.min(this.W - 56, x)), ly + (big ? 8 : 6), this.sujet(w.cells[i]!.subject), { size: big ? 16 : 12.5, bg: E.kaki }); } }
    if (w.at !== null && this.m.can) { this.touche(this.x(at), sol - (big ? 30 : 14), c, big ? 150 : 104, w.canCopy ? { copier: true } : { attendre: true }); }
    if (w.canCopy) this.invite(this.img("carte", this.x(w.end), sol - (big ? 150 : 84), big ? 1.1 : 0.75).setDepth(341)); if (pick?.attendre || pick?.copier) this.entoure(this.x(at), sol - (big ? 40 : 18), big ? 140 : 78, 0.9);
    for (const x of this.m.picks) { const q = x.choice as { pas?: number }, s = this.seat(x.seat); if (s && q.pas) this.tete(s, this.x(w.agents[x.seat]!.at + q.pas), sol - (big ? 20 : 10), big ? 34 : 22).setDepth(345).setAlpha(0.75); }
  }
  private fig(i?: number) { return this.children.list.find((x) => (x as Img).getData?.("i") === i && i !== undefined) as Img | undefined; }
  protected async tell(ev: SceneEvent[]) {
    const w = this.w, mine = w.mine ?? 0, team = (e: SceneEvent) => (e.s !== undefined ? Math.floor(e.s / 3) === mine : e.t === mine), big = this.large, acts = ev.filter((e) => team(e) && !["vu", "rapporte", "alerte", "sortie"].includes(e.k));
    await Promise.all(acts.map(async (e, k) => {
      const f = this.fig(e.s); if (!f) return; await this.wait(k * 190);
      if (e.t !== undefined && ["rampe", "marche", "court", "bruit"].includes(e.k)) { const x = this.x(e.t), y0 = f.y, k0 = f.scaleY; if (x < f.x) f.setFlipX(true); this.o.sound("pas"); if (e.k === "rampe") f.setScale(f.scaleX, k0 * 0.72); await this.move(f, { x, y: y0 }, e.k === "court" ? 340 : e.k === "marche" ? 460 : 620, "Sine.easeInOut"); f.setScale(f.scaleX, k0); if (e.k === "bruit") { this.o.sound("tache"); const r = this.add.ellipse(f.x, f.y, 24, 10).setStrokeStyle(4, hex(E.braise)).setDepth(350); void this.move(r, { scale: big ? 6 : 4, alpha: 0 }, 480).then(() => r.destroy()); this.monte(f.x, f.y - f.displayHeight, `-${e.n}`, { bg: E.lilas, size: 18 }); await this.wait(360); } }
      else if (e.k === "copie") { this.o.sound("juste"); this.monte(f.x, f.y - f.displayHeight, "+1", { bg: E.kaki, size: 20 }); await this.wait(380); }
      else if (e.k === "guette") { this.o.sound("souffle"); this.monte(f.x, f.y - f.displayHeight, "+1", { bg: E.tendre, size: 17 }); await this.wait(260); }
      else { this.o.sound("rate"); this.monte(f.x, f.y - f.displayHeight, "?", { size: 17 }); await this.wait(260); }
    }));
    // puis les lanternes glissent, et l'on voit qui est pris dans la lumière
    this.o.sound("corne"); await Promise.all(w.lamps.map((l, j) => { const d = this.cone(l.next, 0).x - this.cone(l.at, 0).x, f = this.children.getByName(`lampe${j}`), g = this.children.getByName(`cone${j}`); return this.move([f, g].filter(Boolean) as object[], { x: `+=${d}` }, 720, "Sine.easeInOut"); }));
    for (const e of ev.filter((x) => x.k === "vu" && team(x))) { const f = this.fig(e.s); if (!f) continue; this.o.sound("tambour"); this.eclair("#ffd277", 0.35); this.monte(f.x, f.y - f.displayHeight, "!", { bg: E.braise, fg: E.blanc, size: big ? 28 : 22 }); await this.wait(420); }
    for (const e of ev.filter((x) => x.k === "rapporte" && team(x))) { const f = this.fig(e.s); this.o.sound("clochette"); if (f) this.monte(f.x + 20, f.y - f.displayHeight, `+${e.n}`, { bg: E.kaki, size: 22 }); await this.wait(420); }
    if (ev.some((e) => e.k === "alerte" && e.t === mine)) { this.o.sound("gong"); this.eclair(E.braise, 0.6); this.secoue(9); await this.wait(700); } else if (ev.some((e) => e.k === "sortie" && e.t === mine)) { this.o.sound("victoire"); await this.tampon(this.x(0) + 40, this.sol - 70, true, big ? 90 : 60); await this.wait(500); }
  }
}
