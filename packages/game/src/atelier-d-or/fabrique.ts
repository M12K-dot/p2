import type { atelier } from "@p2/pedagogy/client";
import { C, CLAIR, TEINTE, at, cell, disc, dot, line, petale, ring, shape, shine, svg, wire } from "./email";
import { CARREAU_VIDE, carreauSvg, etabliBody, fourBody, galbeBody, pieceSvg, sablierBody } from "./objets";
import { AtelierScene, type Art, type P } from "./scene";
import type { AtelierEvent, AtelierModel } from "./types";

/** Les trois postes, cadre 120 × 120 : la scie qui coupe, le pinceau qui émaille, le four qui cuit. */
const POSTE = [
  svg(120, 120, shape("M10 84H110V112H10Z", C.prune) + shape(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, b = a + 0.3, q = (r: number, t: number) => `${(60 + Math.cos(t) * r).toFixed(1)} ${(56 + Math.sin(t) * r).toFixed(1)}`; return `${i ? "L" : "M"}${q(46, a)}L${q(36, b)}`; }).join("") + "Z", C.porcelaine, { w: 2.600, in: cell(ring(60, 56, 22), C.lilas) }) + disc(60, 56, 10, C.vermillon) + shape("M4 78H116V88H4Z", C.safran)),
  svg(120, 120, shape("M22 54H78V104C78 110 74 112 68 112H32C26 112 22 110 22 104Z", C.jade, { in: cell("M22 54H46V112H32C26 112 22 110 22 104Z", CLAIR[C.jade]!) }) + shape("M16 44H84V56H16Z", C.safran) + shape("M58 48C62 34 72 22 86 10L96 20C84 32 74 42 66 52Z", C.vermillon) + shape("M86 10C90 2 104-2 114 4 116 16 108 24 96 20Z", C.cobalt, { in: shine("M96 8C100 6 104 6 107 8") }) + dot(38, 82, 5, C.porcelaine) + dot(52, 92, 4, C.porcelaine)),
  svg(150, 170, fourBody(0.5)),
];
/** La Production sous pression : trois postes, un tapis, et un sablier qui ne remonte pas. */
export class PressionScene extends AtelierScene {
  private tk: P[] = []; private gens = new Map<number, P>();
  private get w() { return this.m.world as atelier.PressionView; }
  protected art(): Art { const t = Math.round(10 * Math.min(1, this.w.grain / Math.max(1, this.w.sand))); return { "po-0": POSTE[0]!, "po-1": POSTE[1]!, "po-2": POSTE[2]!, [`sab-${t}`]: svg(60, 90, sablierBody(t / 10)), ...Object.fromEntries([0, 1, 2, 3].map((t) => [`p-${t}`, pieceSvg(t, t % 3)])), felee: pieceSvg(1, 0, true) }; }
  protected decor() { return { motif: "flammes" as const, a: "#ffe0a8", b: "#ffecc8" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { tache?: number } | null, ph = Math.min(base * 0.36, W * 0.25), by = base * 0.6, t = Math.round(10 * Math.min(1, w.grain / Math.max(1, w.sand)));
    [0, 1, 2].forEach((i) => { const x = W * (0.2 + i * 0.235), on = i === w.poste; if (on) this.cadre(x - ph * 0.52, 8, ph * 1.04, ph * 1.02, 18); this.img(`po-${i}`, x, 10 + ph, ph / (i === 2 ? 172 : 122), 0.5, 1).setDepth(20).setAlpha(on ? 1 : 0.55); this.note(x, 10 + ph + (this.big ? 16 : 9), `${this.mot(["coupe", "email", "four"][i]!)} ${w.faites[i]}/${w.totaux[i]}`, { size: this.big ? 15 : 10, max: W * 0.24, fond: on ? C.safran : C.porcelaine }).setDepth(24); });
    this.img(`sab-${t}`, W * 0.89, 8, (ph * 0.86) / 90, 0.5, 0).setDepth(20); this.texte(W * 0.89, 12 + ph * 0.96, String(w.grain), this.big ? 26 : 17, { titre: true }).setDepth(22);
    for (let i = 0; i < w.max + 1; i++) this.nombre(W * 0.89 + (i - w.max / 2) * (this.big ? 24 : 15), 12 + ph * 0.96 + (this.big ? 30 : 19), "", this.big ? 9 : 5.5, i < w.felures ? C.nuit : C.porcelaine).setDepth(22);
    const n = w.taches.length, c = Math.max(1, Math.min(n, Math.ceil(n / 2))), rows = n > c ? 2 : 1, u = Math.min((W - 16) / c, (base - by) / rows, 96);
    for (let r = 0; r < rows; r++) { const y = by + u * (r + 0.5) + 2; this.plaque(-12, y + u * 0.3, W + 24, u * 0.18, C.nuit, { r: u }).setDepth(28); for (let k = 0; k < W / 34 + 1; k++) { const d = this.nombre(k * 34, y + u * 0.39, "", 5, C.safran).setDepth(29); if (!this.o.reduced) this.tweens.add({ targets: d, x: k * 34 + 34, duration: 2400, repeat: -1 }); } }
    this.tk = w.taches.map((x, i) => { const r = Math.floor(i / c), k = r ? n - c : c, p = { x: W / 2 + ((i % c) - (k - 1) / 2) * ((W - 16) / c), y: by + u * (r + 0.42) }; if (x.faite) { this.img("poincon", p.x, p.y, (u * 0.56) / 60).setDepth(32).setAlpha(0.9); return p; } if (pick?.tache === i) this.halo(p.x, p.y, u * 0.44, 30); this.img(`p-${i % 4}`, p.x, p.y, (u * 0.74) / 60).setDepth(32); this.nombre(p.x + u * 0.28, p.y - u * 0.26, i + 1, this.big ? 12 : 8.5, C.porcelaine).setDepth(34); this.touche(p.x - u / 2, p.y - u / 2, u, u, { tache: i }); return p; });
    this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0) });
  }
  protected async tell(ev: AtelierEvent[]) {
    for (const e of ev) {
      if (e.k === "tache") { const a = this.gens.get(e.s!), b = this.tk[e.t!]; if (b) { if (a && e.s === this.m.me) { const i = await this.vole("etincelle", a, b, 0.8, 300); i.destroy(); } this.sonne(b.x, b.y, 34); const p = this.img("poincon", b.x, b.y, 0.6).setDepth(860); this.o.sound("soude"); await this.wait(190); void p; } }
      if (e.k === "mal-regle") { const b = this.tk[e.t!]; if (b) { const i = this.img("felee", b.x, b.y, 0.9).setDepth(865); this.o.sound("casse"); this.dit(b.x, b.y - 24, this.mot("felee")); await this.wait(760); i.destroy(); } }
      if (e.k === "poste-fini") { await this.montre(`po-${e.t}`, this.mot("poste-fini", e.n), { u: 1.1, c: C.jade, ms: 820 }); }
      if (e.k === "sable-vide") { this.o.sound("tourne"); this.dit(this.W / 2, this.H * 0.4, this.mot("sable-vide", e.n), { fond: C.nuit, encre: C.porcelaine, size: this.big ? 22 : 16 }); await this.wait(1100); }
    }
    await this.wait(220);
  }
}

/** La toque d'or du chef, cadre 80 × 60. */
const TOQUE = svg(80, 60, shape("M16 56V34C4 30 6 12 20 14 24 2 56 2 60 14 74 12 76 30 64 34V56Z", C.safran, { in: cell("M16 56V34C4 30 6 12 20 14 24 5 38 3 44 5 34 20 32 38 32 56Z", "#ffe082") + line("M30 54V34M50 54V34", C.fil, 2) }) + shape("M12 48H68V57H12Z", C.vermillon, { w: 2 }));
const PANNEAU = (c: string, s: string) => svg(110, 84, shape("M8 6H102C105 6 106 8 106 10V74C106 77 104 78 102 78H8C5 78 4 76 4 74V10C4 8 6 6 8 6Z", c, { w: 2.800, in: cell("M4 6H106L4 78Z", CLAIR[c] ?? "#ffffff", 0.7) }) + disc(55, 6, 5, C.safran, 1.600) + s);
/** Le Chef d'équipe : le tableau des tâches, les établis, et qui porte la toque. */
export class ChefScene extends AtelierScene {
  private tk: P[] = []; private gens = new Map<number, P>();
  private get w() { return this.m.world as atelier.ChefView; }
  protected art(): Art { const ok = line("M40 44 51 56 72 30", "#ffffff", 8), ko = line("M42 30 68 56M68 30 42 56", "#ffffff", 8); return { toque: TOQUE, "pan-libre": PANNEAU(C.porcelaine, ""), "pan-livree": PANNEAU(C.safran, ""), "pan-validee": PANNEAU(C.jade, ok), "pan-felee": PANNEAU(C.nuit, ko), "pan-renvoyee": PANNEAU(C.rose, ""), "pan-pris": PANNEAU(C.ciel, ""), banc: svg(120, 50, etabliBody(C.cobalt)) }; }
  protected decor() { return { motif: "roues" as const, a: "#d9ecf9", b: "#eaf5fc" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot * 1.16, pick = this.m.pick as { valide?: (boolean | null)[]; taches?: number[] } | null, n = w.taches.length; let cols = 2, u = 0; for (let c = 2; c <= 6; c++) { const k = Math.min((W - 20) / c / 112, (base - 30) / (Math.ceil(n / c) || 1) / 90); if (k > u) { u = k; cols = c; } } u = Math.min(u, 2.1); const rows = Math.ceil(n / cols), y0 = Math.max(6, (base - 30 - rows * 90 * u) / 2), pour = pick?.taches ?? w.pour, back = w.taches.map((t, i) => ({ t, i })).filter(({ t }) => t.etat === "livree").map(({ i }) => i);
    this.plaque(6, y0, W - 12, rows * 90 * u + 12, C.prune, { r: 16, clair: true }).setDepth(8);
    this.tk = w.taches.map((t, i) => { const r = Math.floor(i / cols), k = Math.min(cols, n - r * cols), p = { x: W / 2 + ((i % cols) - (k - 1) / 2) * 112 * u, y: y0 + 8 + (r + 0.5) * 90 * u }, who = pour.findIndex((x) => x === i), mine = w.mienne === i, vj = back.indexOf(i), v = pick?.valide?.[vj]; if (mine) this.halo(p.x, p.y, 46 * u, 18); this.img(`pan-${t.etat === "libre" && who >= 0 ? "pris" : t.etat}`, p.x, p.y, u).setDepth(20).setAlpha(t.etat === "validee" ? 0.85 : 1); if (t.etat !== "validee" && t.etat !== "felee") { this.texte(p.x, p.y - 8 * u, String(i + 1), 34 * u, { titre: true }).setDepth(22); this.texte(p.x, p.y + 23 * u, this.matiere(t.subject), 12.500 * u, { w: 96 * u }).setDepth(22); } const s = who >= 0 ? this.m.seats[who] : t.by !== null && t.etat === "livree" ? this.m.seats[t.by] : undefined; if (s) this.personne(s, p.x + 36 * u, p.y + 6 * u, 46 * u).setDepth(24); if (vj >= 0 && typeof v === "boolean") this.nombre(p.x - 40 * u, p.y - 26 * u, v ? "+" : "-", 13 * u, v ? C.jade : C.vermillon).setDepth(25); return p; });
    for (let i = 0; i <= w.max; i++) this.nombre(W - 18 - i * (this.big ? 26 : 17), y0 + 16 + rows * 90 * u + (this.big ? 16 : 9), "", this.big ? 10 : 6, i < w.felures ? C.nuit : C.porcelaine).setDepth(22);
    this.gens = this.rangee({ sous: (s) => (s.i === w.chef ? null : pour[s.i]! >= 0 ? String(pour[s.i]! + 1) : null), lit: [w.chef] }); const q = this.gens.get(w.chef); if (q) this.img("toque", q.x, q.y - this.foot * 0.28, (this.foot * 0.46) / 80, 0.5, 1).setDepth(340);
  }
  protected async tell(ev: AtelierEvent[]) {
    for (const e of ev) {
      const p = e.t !== undefined ? this.tk[e.t] : undefined, g = e.s !== undefined ? this.gens.get(e.s) : undefined;
      if (e.k === "distribue" && g) { this.o.sound("papier"); this.dit(g.x, g.y - 40, this.mot("distribue", e.n)); await this.wait(900); }
      if (e.k === "livre" && p) { if (g) { const i = await this.vole("etincelle", g, p, 0.8, 300); i.destroy(); } this.sonne(p.x, p.y, 40); this.o.sound("frappe"); await this.wait(200); }
      if (e.k === "validee" && p) { await this.frappe(p.x, p.y, 0.9); await this.wait(240); }
      if (e.k === "validee-felee" && p) { this.o.sound("pose"); this.sonne(p.x, p.y, 24); await this.wait(300); }
      if ((e.k === "renvoyee" || e.k === "renvoyee-a-tort") && p) { this.o.sound("papier"); this.dit(p.x, p.y, this.mot(e.k === "renvoyee" ? "renvoyee" : "a-tort"), { fond: e.k === "renvoyee" ? C.safran : C.nuit, encre: e.k === "renvoyee" ? C.nuit : C.porcelaine }); await this.wait(760); }
      if (e.k === "commande-prete") await this.montre("toque", this.mot("commande-prete"), { u: 2, c: C.jade }); if (e.k === "commande-perdue") { this.o.sound("perdu"); this.dit(this.W / 2, this.H * 0.4, this.mot("commande-perdue", e.n), { size: this.big ? 22 : 16 }); await this.wait(1200); }
    }
    await this.wait(200);
  }
}

/** Ce que demande une consigne, en image : cinq cases vues de loin. Cadre 190 × 60. */
export function consigneSvg(k: string, n: number): string {
  const g = (x: number, c: string) => disc(x, 30, 11, c, 2), x = (i: number) => 23 + i * 36, flou = C.lilas2, t = TEINTE[n % 4]!;
  if (k === "voisines") return svg(190, 60, [0, 1, 2, 3, 4].map((i) => g(x(i), TEINTE[[0, 1, 0, 3, 2][i]!]!)).join("") + [0, 1, 2, 3].map((i) => line(`M${x(i) + 15} 26l6 8M${x(i) + 21} 26l-6 8`, C.nuit, 2)).join(""));
  if (k === "sans") return svg(190, 60, disc(95, 30, 20, t, 2.600, shine("M82 24C84 18 88 15 93 14")) + line("M68 52 122 8", "#fff", 8) + line("M68 52 122 8", C.nuit, 4.600));
  if (k === "galbe") return svg(190, 60, [0, 1, 2, 3, 4].map((i) => at(x(i) - 15, 15, galbeBody(n), { s: 0.75 })).join(""));
  if (k === "bouts") return svg(190, 60, [0, 1, 2, 3, 4].map((i) => g(x(i), i === 0 || i === 4 ? t : flou)).join(""));
  if (k === "duo") return svg(190, 60, disc(66, 30, 19, TEINTE[0], 2.600) + disc(124, 30, 19, TEINTE[1], 2.600) + line("M88 30H102M95 23V37", C.nuit, 3.400));
  return svg(190, 60, [0, 1, 3, 4].map((i) => g(x(i), flou)).join("") + at(x(2) - 20, 10, galbeBody(n)));
}
/** Le Changement de consigne : l'affiche tourne, et la frise doit suivre. */
export class ConsigneScene extends AtelierScene {
  private cases: P[] = []; private gens = new Map<number, P>(); private u = 50; private aff: P = { x: 0, y: 0 };
  private get w() { return this.m.world as atelier.ConsigneView; }
  protected art(): Art { const w = this.w; return { vide: CARREAU_VIDE, [`cs-${w.consigne.k}${w.consigne.n}`]: consigneSvg(w.consigne.k, w.consigne.n), ...(w.suivante ? { [`cs-${w.suivante.k}${w.suivante.n}`]: consigneSvg(w.suivante.k, w.suivante.n) } : {}), ...Object.fromEntries([0, 1, 2, 3].flatMap((t) => [0, 1, 2].map((g) => [`c-${t}${g}`, carreauSvg(t, g)]))) }; }
  protected decor() { return { motif: "ecailles" as const, a: "#cdeeee", b: "#e2f6f6" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { case?: number; teinte?: number; galbe?: number } | null, n = w.vitrail.length, aw = Math.min(W * 0.78, base * 1.15, 520), ah = aw * 0.34; this.aff = { x: W / 2, y: 14 + ah / 2 };
    this.fil(W / 2 - aw * 0.36, -4, W / 2 - aw * 0.36, 18, 3, 10); this.fil(W / 2 + aw * 0.36, -4, W / 2 + aw * 0.36, 18, 3, 10); this.plaque(W / 2 - aw / 2, 14, aw, ah, w.nouvelle ? C.safran : C.porcelaine, { r: 16, fil: 3.400 }).setDepth(12); this.img(`cs-${w.consigne.k}${w.consigne.n}`, W / 2, this.aff.y, (aw * 0.82) / 190).setDepth(14);
    if (w.reste !== null) this.note(W / 2 + aw * 0.42, 14 + ah, this.mot("change-dans", w.reste), { size: this.big ? 15 : 10.500, max: W * 0.5, ox: 0.9, fond: w.reste <= 1 ? C.vermillon : C.prune, encre: "#ffffff" }).setDepth(16); if (w.suivante) { this.plaque(W / 2 - aw / 2, 14 + ah - 4, aw * 0.3, aw * 0.12, C.lilas, { r: 8 }).setDepth(15); this.img(`cs-${w.suivante.k}${w.suivante.n}`, W / 2 - aw * 0.35, 14 + ah - 4 + aw * 0.06, (aw * 0.27) / 190).setDepth(16); }
    const y0 = 14 + ah + (this.big ? 34 : 18), mini = Math.min(this.big ? 15 : 9, (W / this.m.seats.length) / 6.6), u = (this.u = Math.min((W - 24) / n, base - y0 - mini * 2 - 10, 130)), fy = y0 + (base - mini * 2 - 6 - y0) / 2; this.plaque(W / 2 - (u * n) / 2 - 7, fy - u / 2 - 7, u * n + 14, u + 14, C.prune, { r: 12, fil: 3 }).setDepth(20);
    this.cases = w.vitrail.map((x, i) => { const p = { x: W / 2 + (i - (n - 1) / 2) * u, y: fy }, on = pick?.case === i; this.img(x ? `c-${x.teinte}${x.galbe}` : "vide", p.x, p.y, (u * 0.98) / 60).setDepth(24); if (on) { this.cadre(p.x - u * 0.38, p.y - u * 0.38, u * 0.76, u * 0.76, 25); this.img(pick?.teinte !== undefined && pick.galbe !== undefined ? `c-${pick.teinte}${pick.galbe}` : "vide", p.x, p.y, (u * 0.78) / 60).setDepth(26); } if (x && !w.conformes[i]) this.nombre(p.x + u * 0.34, p.y - u * 0.34, "!", this.big ? 15 : 9.5, C.nuit).setDepth(28); this.touche(p.x - u / 2, p.y - u / 2, u, u, { case: i }); return p; });
    this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0) }); for (const s of this.m.seats) { const g = this.gens.get(s.i)!, v = w.vitraux[s.i]; if (!v || this.m.seats.length > 8) continue; v.forEach((x, i) => { const q = { x: g.x + (i - (v.length - 1) / 2) * mini * 1.06, y: base - mini * 0.4 }; if (x) this.img(`c-${x.teinte}${x.galbe}`, q.x, q.y, mini / 60).setDepth(290); else this.plaque(q.x - mini * 0.45, q.y - mini * 0.45, mini * 0.9, mini * 0.9, C.porcelaine, { r: 2, fil: 0.800 }).setDepth(290); }); }
  }
  protected async tell(ev: AtelierEvent[], next: AtelierModel) {
    const me = this.m.me, nw = next.world as atelier.ConsigneView;
    for (const e of ev) {
      if (e.k === "carreau") { if (e.s === me) { const p = this.cases[e.t!]!, c = nw.vitrail[e.t!]; if (c) { const i = this.img(`c-${c.teinte}${c.galbe}`, p.x, -30, (this.u * 1.3) / 60).setDepth(860); await this.va(i, { y: p.y, scale: i.scale * 0.76 }, 340, "Bounce.easeOut"); this.o.sound("frappe"); this.sonne(p.x, p.y, this.u * 0.7); await this.wait(260); } } else { const g = this.gens.get(e.s!); if (g) this.sonne(g.x, g.y, 20); await this.wait(100); } }
      if (e.k === "vitrail-parfait") { const g = this.gens.get(e.s!); if (g) { await this.frappe(g.x, g.y, 0.7); this.dit(g.x, g.y - 30, this.mot("parfait")); } await this.wait(380); }
      if (e.k === "consigne-change") { this.o.sound("tourne"); const r = this.plaque(this.aff.x - 4, this.aff.y - 4, 8, 8, C.vermillon, { r: 8 }).setDepth(858).setAlpha(0.9); await this.va(r, { scaleX: 46, scaleY: 15, alpha: 1 }, 300, "Cubic.easeIn"); this.tremble(5); this.dit(this.aff.x, this.aff.y, this.mot("nouvelle-consigne"), { size: this.big ? 26 : 18, fond: C.safran }); await this.wait(1050); r.destroy(); }
    }
    await this.wait(200);
  }
}
void wire; void petale;
