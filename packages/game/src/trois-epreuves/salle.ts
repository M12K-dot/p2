import type { EcritView } from "@p2/pedagogy";
import { E, aplat, brume, courbe, degrade, estampe, filet, main, mont, parasol, rond, svg, trait } from "./encre";
import { EpreuveScene, echarpe, maitreSvg, type Art } from "./scene";
import type { Pose } from "./personnages";
import type { SceneEvent, SceneModel } from "./types";

/**
 * Examen Écrit : la grande salle de bois du premier matin. Une feuille de neuf questions par
 * équipe, le maître qui surveille, et la dixième question, encore roulée.
 */
export class SalleScene extends EpreuveScene {
  private get w() { return this.m.world as EcritView; }
  protected override poses(): Pose[] { return ["assis"]; }
  protected override art(): Art {
    return {
      maitre: maitreSvg(0),
      dixieme: svg(210, 150, estampe("M26 34H184V112H26Z", E.papier, 4) + estampe("M14 22H34V126H14ZM176 22H196V126H176Z", E.bois, 4) + aplat("M82 34H128V112H82Z", E.braise) + filet("M82 34V112M128 34V112", 2.5) + aplat(rond(105, 73, 25, 25, 3), E.papier)),
      ouverte: svg(300, 200, estampe("M20 22H280C275 74 285 128 280 178H20C25 128 15 74 20 22Z", E.papier, 4) + estampe("M8 14H292V30H8ZM8 170H292V186H8Z", E.bois, 4)),
      oeil: svg(80, 46, aplat(courbe([[4, 23], [22, 8], [42, 4], [62, 10], [76, 23], [60, 36], [40, 41], [20, 36]]), E.blanc) + filet(courbe([[4, 23], [22, 8], [42, 4], [62, 10], [76, 23], [60, 36], [40, 41], [20, 36]]), 4) + aplat(rond(40, 22, 13, 13, 2), E.braise) + aplat(rond(40, 22, 6, 6, 4), E.encre)),
    };
  }
  /** Où tombe la feuille : tout le reste s'arrange autour. */
  private plan() {
    const big = this.large, w = Math.min(this.W - 28, big ? 600 : 430), top = big ? 128 : 60, bas = big ? 158 : 82, h = this.H - top - bas;
    return { x: (this.W - w) / 2, y: top, w, h, cw: (w - 30) / 3, ch: (h - 26) / 3, sol: this.H - 6 };
  }
  private cell(q: number) { const p = this.plan(); return { x: p.x + 15 + p.cw * (q % 3) + p.cw / 2, y: p.y + 13 + p.ch * Math.floor(q / 3) + p.ch / 2 }; }
  protected fond(): string {
    const { W, H } = this, p = this.plan(), r = main(4), sol = H * 0.62, n = this.large ? 5 : 3, gw = W / n; let b = `<rect width="${W}" height="${H}" fill="${E.bois}"/>`;
    // les fenêtres : le val au petit jour
    b += `<clipPath id="f">${Array.from({ length: n }, (_, i) => `<path d="M${i * gw + gw * 0.12} ${sol}V${H * 0.2}C${i * gw + gw * 0.12} ${H * 0.05} ${i * gw + gw * 0.88} ${H * 0.05} ${i * gw + gw * 0.88} ${H * 0.2}V${sol}Z"/>`).join("")}</clipPath><g clip-path="url(#f)"><rect width="${W}" height="${H}" fill="url(#c)"/>${aplat(rond(W * 0.72, H * 0.2, 30, 30), E.kaki, 0.9)}${mont(W, H * 0.34, H * 0.14, 5, H, E.celadon, { trait: 2 })}${brume(W * 0.05, H * 0.36, W * 0.5, 14, E.blanc, 0.8)}${mont(W, H * 0.45, H * 0.1, 9, H, E.mousse, { trait: 2.5 })}${brume(W * 0.5, H * 0.5, W * 0.46, 13, E.blanc, 0.8)}</g>`;
    for (let i = 0; i < n; i++) b += filet(`M${i * gw + gw * 0.12} ${sol}V${H * 0.2}C${i * gw + gw * 0.12} ${H * 0.05} ${i * gw + gw * 0.88} ${H * 0.05} ${i * gw + gw * 0.88} ${H * 0.2}V${sol}`, 5, E.brun);
    // poteaux et veines du bois
    for (let i = 0; i <= n; i++) b += estampe(`M${i * gw - 9} 0H${i * gw + 9}V${sol}H${i * gw - 9}Z`, E.brun, 3) + filet(`M${i * gw - 3} 6V${sol - 8}M${i * gw + 4} 20V${sol - 20}`, 1.4, E.encre, 0.5);
    b += estampe(`M-4 0H${W + 4}V15H-4Z`, E.brun, 3);
    // plancher
    b += `<path d="M0 ${sol}H${W}V${H}H0Z" fill="${E.lin}"/>`; for (let i = 1; i < 6; i++) { const y = sol + ((H - sol) * i * i) / 30; b += filet(`M0 ${y}H${W}`, 1.6, E.bois, 0.7); } for (let i = -6; i <= 6; i++) b += filet(`M${W / 2 + i * W * 0.09} ${sol}L${W / 2 + i * W * 0.2} ${H}`, 1.2, E.bois, 0.45);
    b += filet(`M0 ${sol}H${W}`, 4);
    // la feuille de l'équipe, clouée sur son cadre
    b += aplat(`M${p.x + 8} ${p.y + 8}H${p.x + p.w + 8}V${p.y + p.h + 8}H${p.x + 8}Z`, E.encre, 0.28) + estampe(`M${p.x} ${p.y}H${p.x + p.w}C${p.x + p.w - 7} ${p.y + p.h * 0.3} ${p.x + p.w + 6} ${p.y + p.h * 0.7} ${p.x + p.w} ${p.y + p.h}H${p.x}C${p.x + 7} ${p.y + p.h * 0.7} ${p.x - 6} ${p.y + p.h * 0.3} ${p.x} ${p.y}Z`, E.papier, 3.5);
    b += estampe(`M${p.x - 14} ${p.y - 7}H${p.x + p.w + 14}V${p.y + 6}H${p.x - 14}Z`, E.bois, 3) + estampe(`M${p.x - 14} ${p.y + p.h - 5}H${p.x + p.w + 14}V${p.y + p.h + 8}H${p.x - 14}Z`, E.bois, 3);
    for (const k of [1, 2]) b += trait([[p.x + 15 + p.cw * k, p.y + 16], [p.x + 14 + p.cw * k + r() * 3, p.y + p.h * 0.5], [p.x + 15 + p.cw * k, p.y + p.h - 14]], 2.4, E.encre, { a: 0.4, b: 0.3 }) + trait([[p.x + 14, p.y + 13 + p.ch * k], [p.x + p.w * 0.5, p.y + 12 + p.ch * k + r() * 3], [p.x + p.w - 14, p.y + 13 + p.ch * k]], 2.4, E.encre, { a: 0.4, b: 0.3 });
    if (this.large) b += parasol(W * 0.045, H - 4, 90, E.mousse, 3) + parasol(W * 0.955, H - 4, 100, E.foret, 8);
    return svg(W, H, b, { defs: degrade("c", [[0, E.lilas], [0.35, E.aube], [0.7, E.papier]]) });
  }
  private table(max: number) {
    const w = this.w, mine = w.mine ?? 0, team = this.m.seats.filter((s) => Math.floor(s.i / 3) === mine), h = this.large ? 128 : 74, y = this.H - 6, out = new Map<number, { x: number; y: number }>();
    const rest = this.m.seats.filter((s) => Math.floor(s.i / 3) !== mine).slice(0, Math.max(0, Math.floor((this.W - 40) / (h * 0.62)) - team.length)), line = [...rest.slice(0, Math.ceil(rest.length / 2)), ...team, ...rest.slice(Math.ceil(rest.length / 2))], gap = Math.min(h * 0.95, (this.W - 30) / line.length);
    line.slice(0, max).forEach((s, i) => { const x = this.W / 2 + (i - (line.length - 1) / 2) * gap, mate = team.includes(s); this.ombre(x, y - 2, h * 0.6); this.perso(s, x, y + (mate ? 0 : -4), h * (mate ? 1 : 0.84), "assis").setAlpha(1).setDepth(mate ? 20 : 10); out.set(s.i, { x, y: y - h * 0.55 }); if (s.me) this.plaque(x, y - 5, this.m.words.you, { size: 12, bg: E.kaki }).setDepth(30); });
    return out;
  }
  protected draw() {
    const w = this.w, p = this.plan(), big = this.large, mine = w.mine ?? 0, t = w.teams[mine]!;
    this.img("maitre", big ? this.W / 2 : 34, big ? 66 : 32, big ? 0.78 : 0.42);
    // le compte de l'équipe, avec la barre à atteindre
    const total = w.sheet.reduce((a, q) => a + (q.value ?? 2), 0), gx = big ? p.x : 62, gw = big ? p.w * 0.36 : this.W - 62 - 60; this.jauge(gx, big ? 84 : 30, gw, big ? 14 : 11, t.points / total, E.tendre, w.bar / total); this.plaque(gx + gw + 26, big ? 91 : 35, String(t.points), { size: 17, titre: true });
    if (big) w.teams.forEach((x, k) => { if (k !== mine) this.plaque(p.x + p.w - 18 - 46 * (w.teams.length - 1 - k - (k < mine ? 1 : 0)), 91, String(x.points), { size: 15, titre: true, bg: echarpe(k) }); });
    this.table(99);
    if (w.phase !== "feuille") {
      this.add.rectangle(p.x + 4, p.y + 8, p.w - 8, p.h - 14, 0xf7eed6, 0.86).setOrigin(0);
      const x = this.W / 2, y = p.y + p.h / 2, u = Math.min(1.5, (p.h - 20) / 150); if (w.phase === "vote") { this.invite(this.img("dixieme", x, y, u)); this.texte(x, y - 1, "10", 34 * u, { titre: true, c: E.braise }); }
      else { this.img("ouverte", x, y, Math.min(u * 0.8, (p.w - 20) / 300)); this.texte(x, y - 16 * u, "10", 40 * u, { titre: true, c: E.braise }); this.texte(x, y + 22 * u, this.sujet(w.tenth.subject), 15, { w: p.w * 0.6 }); }
      return;
    }
    const pick = this.m.pick as { q?: number } | null;
    w.sheet.forEach((q, i) => {
      const c = this.cell(i), by = t.done[i], tiny = p.ch < 54;
      const l = this.texte(c.x, c.y - (tiny ? 9 : p.ch * 0.16), this.sujet(q.subject), big ? 17 : 14, { w: p.cw - 14 });
      if (q.value === null) this.texte(c.x, c.y + (tiny ? 10 : p.ch * 0.2), "?", 22, { titre: true, c: E.braise }); else for (let k = 0; k < q.value; k++) this.add.ellipse(c.x + (k - (q.value - 1) / 2) * 15, c.y + (tiny ? 12 : p.ch * 0.2), 10, 9, 0xcf5526).setStrokeStyle(1.6, 0x1b2a2f);
      if (by !== null) { l.setAlpha(0.45); this.img("sceau", c.x + p.cw * 0.3, c.y + p.ch * 0.14, Math.min(46, p.ch * 0.7) / 64).setAngle(-9); const s = this.seat(by); if (s) this.tete(s, c.x - p.cw * 0.33, c.y + p.ch * 0.2, Math.min(34, p.ch * 0.5)); }
      else this.touche(c.x, c.y, p.cw - 6, p.ch - 6, { q: i });
      const mates = this.m.picks.filter((x) => (x.choice as { q?: number }).q === i); mates.forEach((x, k) => { const s = this.seat(x.seat); if (s) this.tete(s, c.x + p.cw * 0.34 - k * 22, c.y - p.ch * 0.26, 28).setDepth(40); });
      if (pick?.q === i) this.entoure(c.x, c.y, p.ch * 1.02, Math.min(1.7, p.cw / p.ch));
    });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const seats = this.table(0), sheet = this.w.phase === "feuille", n = next.world as EcritView; void seats;
    for (const e of ev) {
      const s = this.seat(e.s), k = e.s === undefined ? e.t ?? -1 : Math.floor(e.s / 3), mine = k === (this.w.mine ?? 0), c = sheet && e.t !== undefined && e.t < 9 && mine ? this.cell(e.t) : { x: this.W / 2, y: this.plan().y + this.plan().h / 2 };
      if (!mine && e.k !== "surpris") continue;
      if (e.k === "juste") { await this.tampon(c.x, c.y, true, 56); if (e.n) this.monte(c.x, c.y - 26, `+${e.n}`, { bg: E.tendre }); if (s) this.tete(s, c.x - 30, c.y + 14, 30).setDepth(860); await this.wait(320); }
      else if (e.k === "doublon") { this.monte(c.x, c.y, "=", { bg: E.lin }); await this.wait(260); }
      else if (e.k === "tache") { this.tache(c.x, c.y, 62); await this.wait(420); }
      else if (e.k === "souffle") { const v = this.img("volute", c.x, c.y, 0.8).setDepth(860).setAlpha(0); this.o.sound("souffle"); await this.move(v, { alpha: 1, x: c.x + 24 }, 320); v.destroy(); }
      else if (e.k === "surpris") { const x = this.large ? this.W / 2 : 34, o = this.img("oeil", x, this.large ? 66 : 34, this.large ? 1.2 : 0.8).setDepth(880); o.scaleY = 0; this.o.sound("corne"); await this.move(o, { scaleY: o.scaleX }, 160); if (mine) { this.eclair(E.braise, 0.4); this.secoue(); } await this.wait(420); o.destroy(); }
      else if (e.k === "dixieme") { await this.tampon(c.x, c.y, !!e.n, 84); await this.wait(420); }
      else if (e.k === "accepte" || e.k === "refuse") { this.o.sound("gong"); this.monte(c.x, c.y, e.k === "accepte" ? "10 !" : "9", { size: 34, bg: e.k === "accepte" ? E.kaki : E.celadon }); await this.wait(780); }
      else if (e.k === "double" || e.k === "moitie") { this.o.sound(e.k === "double" ? "juste" : "rate"); this.monte(c.x, c.y, String(n.teams[k]?.points ?? ""), { size: 36, bg: e.k === "double" ? E.tendre : E.lilas }); await this.wait(820); }
    }
  }
}
