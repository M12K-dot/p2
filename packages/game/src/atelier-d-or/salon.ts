import type { atelier } from "@p2/pedagogy/client";
import { C, TEINTE, at, cell, disc, line, shape, svg } from "./email";
import { coffretBody, etabliBody, etalBody, lampionBody, pavillonBody } from "./objets";
import { artOeuvre, dessineOeuvre } from "./oeuvre";
import { AtelierScene, type Art, type P } from "./scene";
import type { AtelierEvent, AtelierModel } from "./types";

const TOILES = [C.cobalt, C.vermillon, C.jade, C.prune, C.turquoise] as const;
/** Le bijou : la couronne d'une énigme très jouée. Cadre 50 × 36. */
const BIJOU = svg(50, 36, shape("M5 32 3 10 15 19 25 3 35 19 47 10 45 32Z", C.safran, { w: 2.200, in: cell("M5 32 3 10 15 19 25 3V32Z", "#ffe082") + disc(25, 23, 4, C.vermillon, 1.200) }));
const GUIRLANDE = (w: number) => svg(w, 60, line(`M0 6Q${w / 4} 34 ${w / 2} 8T${w} 6`, C.fil, 2) + Array.from({ length: Math.floor(w / 62) }, (_, i) => at(20 + i * 62, 8 + Math.sin((i * 62 + 20) / w * Math.PI * 2) * 11, lampionBody(TOILES[i % 5]!, true), { s: 0.62 })).join(""));
/** Le Marché des créations : d'abord l'établi, puis la nuit du marché et ses étals. */
export class MarcheScene extends AtelierScene {
  private cof: P[] = []; private gens = new Map<number, P>(); private bu = 40;
  private get w() { return this.m.world as atelier.MarcheView; }
  private get nuit() { return this.w.phase === "marche"; }
  protected art(): Art { const e = ["ferme", "bon", "rate"] as const; return { ...Object.fromEntries(TOILES.map((c, i) => [`etal-${i}`, svg(130, 120, etalBody(c))])), ...Object.fromEntries(TOILES.flatMap((c, i) => e.map((x) => [`cf-${i}-${x}`, svg(60, 62, coffretBody(x === "bon" ? C.jade : x === "rate" ? C.ciel : c, x))]))), bijou: BIJOU, [`gui-${this.W}`]: GUIRLANDE(this.W), table: svg(120, 50, etabliBody(C.vermillon)) }; }
  protected decor() { return this.nuit ? { motif: "ecailles" as const, a: "#2c2a63", b: "#383678", solc: C.prune } : { motif: "feuilles" as const, a: "#ffe7b5", b: "#fff3d6" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { fait?: number; etal?: number } | null; this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0) }); this.cof = [];
    if (!this.nuit) {
      const u = Math.min(W * 0.34, base * 0.5, 230), ty = base + 2; this.note(W / 2, this.big ? 26 : 16, this.mot("faites", w.faites), { size: this.big ? 20 : 13, titre: true }).setDepth(30);
      w.atelier.forEach((x, i) => { const p = { x: W * (i ? 0.74 : 0.26), y: base - u * 0.94 }, on = pick?.fait === i; this.img("table", p.x, ty, (u * 1.24) / 120, 0.5, 1).setDepth(20); if (on) this.halo(p.x, p.y, u * 0.52, 18); this.img(`cf-${i}-ferme`, p.x, base - u * 0.5, u * 0.86 / 62, 0.5, 1).setDepth(24); this.note(p.x, base - u * 1.46, this.matiere(x.subject), { size: this.big ? 17 : 12, max: W * 0.46 }).setDepth(26); this.cof.push(p); this.touche(p.x - W * 0.24, base - u * 1.7, W * 0.48, u * 1.7, { fait: i }); });
      return;
    }
    this.img(`gui-${W}`, 0, 0, 1, 0, 0).setDepth(6); const n = w.etal.length; let cols = 3, u = 0; for (let c = 2; c <= 8; c++) { const k = Math.min((W - 8) / c, (base - 34) / (Math.ceil(n / c) || 1) / 1.02); if (k > u) { u = k; cols = c; } } u = Math.min(u, 190); this.bu = u; const rows = Math.ceil(n / cols), y0 = 30 + (base - 30 - rows * u * 1.02) / 2;
    w.etal.forEach((x, i) => { const r = Math.floor(i / cols), k = Math.min(cols, n - r * cols), p = { x: W / 2 + ((i % cols) - (k - 1) / 2) * u, y: y0 + (r + 0.5) * u * 1.02 }, on = pick?.etal === i, e = x.moi === "reussie" ? "bon" : x.moi === "ratee" ? "rate" : "ferme"; this.cof.push(p); if (on) this.halo(p.x, p.y, u * 0.48, 9); this.img(`etal-${i % 5}`, p.x, p.y + u * 0.48, (u * 0.94) / 130, 0.5, 1).setDepth(12 + r * 4); this.img(`cf-${(i + 2) % 5}-${e}`, p.x, p.y + u * 0.13, (u * 0.34) / 60, 0.5, 1).setDepth(13 + r * 4); this.note(p.x, p.y + u * 0.36, x.mienne ? this.mot("a-toi") : x.origine === "vitrine" ? this.mot("vitrine") : String(i + 1), { size: this.big ? 13 : 9.500, max: u * 0.9, fond: x.mienne || x.origine === "vitrine" ? C.safran : C.porcelaine }).setDepth(14 + r * 4); if (x.bijou) this.img("bijou", p.x, p.y - u * 0.42, (u * 0.3) / 50).setDepth(15 + r * 4); for (let j = 0; j < Math.min(5, x.joue); j++) this.nombre(p.x + (j - (Math.min(5, x.joue) - 1) / 2) * u * 0.12, p.y + u * 0.5, "", u * 0.04, C.safran).setDepth(15 + r * 4); if (!x.mienne && !x.moi) this.touche(p.x - u / 2, p.y - u / 2, u, u, { etal: i }); });
  }
  protected async tell(ev: AtelierEvent[]) {
    const me = this.m.me;
    for (const e of ev) {
      const g = e.s !== undefined ? this.gens.get(e.s) : undefined, p = e.t !== undefined ? this.cof[e.t] : undefined;
      if (e.k === "a-l-etal" && g) { if (e.s === me) await this.montre("cf-1-ferme", this.mot("a-l-etal"), { u: 1.6, c: C.prune, ms: 760 }); else { this.sonne(g.x, g.y, 22); await this.wait(130); } }
      if (e.k === "rendue") { this.o.sound("verre"); this.dit(this.W / 2, this.H * 0.4, this.mot(e.x === "reponse" ? "rendue-reponse" : "rendue-piege"), { fond: C.nuit, encre: C.porcelaine, size: this.big ? 20 : 14 }); await this.wait(1100); }
      if (e.k === "enigme-reussie") { if (p) { if (e.s === me && g) { const i = await this.vole("etincelle", g, p, 0.9, 320); i.destroy(); } this.sonne(p.x, p.y, this.bu * 0.4); } await this.wait(150); }
      if (e.k === "enigme-ratee") { this.o.sound("rate"); this.dit(this.W / 2, this.H * 0.4, this.mot("enigme-ratee"), { fond: C.nuit, encre: C.porcelaine, size: this.big ? 20 : 14 }); await this.wait(900); }
      if (e.k === "droit-d-auteur" && g) { this.o.sound("or"); this.dit(g.x, g.y - 30, this.mot("droit", e.n), { fond: C.safran }); await this.wait(640); }
      if (e.k === "marche-ouvert") { this.o.sound("foule"); await this.montre("etal-0", this.mot("marche-ouvert"), { u: 1.5, ms: 900 }); }
      if (e.k === "bijou" && g) { const i = this.img("bijou", p?.x ?? g.x, (p?.y ?? g.y) - 20, 1).setDepth(866); this.o.sound("or"); await this.va(i, { x: g.x, y: g.y - 26 }, 480, "Back.easeOut"); this.dit(g.x, g.y - 54, this.mot("bijou")); await this.wait(520); i.destroy(); }
    }
    await this.wait(200);
  }
}

/** La Bataille des spécialités : chacun son pavillon, et le public au milieu qui va où l'on parle juste. */
export class SpecialitesScene extends AtelierScene {
  private st: P[] = []; private gens = new Map<number, P>(); private centre: P = { x: 0, y: 0 };
  private get w() { return this.m.world as atelier.SpecialitesView; }
  protected art(): Art { return Object.fromEntries([...TOILES, C.safran].map((c, i) => [`pav-${i}`, svg(110, 130, pavillonBody(c))])); }
  protected decor() { return { motif: "roues" as const, a: "#d8f2dd", b: "#eaf9ed" }; }
  /** Le public : des têtes rondes, toujours aux mêmes places. */
  private foule(x: number, y: number, n: number, w: number, r: number, depth: number) { const per = Math.max(3, Math.floor(w / (r * 2.1))); for (let i = 0; i < Math.min(n, per * 3); i++) { const q = Math.floor(i / per), k = Math.min(per, n - q * per); this.nombre(x + ((i % per) - (k - 1) / 2) * r * 2.1 + (q % 2 ? r * 0.6 : 0), y - q * r * 1.5, "", r, TEINTE[(i * 7 + q) % 4]!).setDepth(depth - q); } }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { champ?: number; defie?: number; expose?: number } | null;
    if (w.phase === "choix") {
      const n = w.champs.length, cols = n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), u = Math.min((W - 10) / cols, (base - 10) / rows / 1.2, 190); w.champs.forEach((c, i) => { const r = Math.floor(i / cols), k = Math.min(cols, n - r * cols), p = { x: W / 2 + ((i % cols) - (k - 1) / 2) * ((W - 10) / cols), y: (base - rows * u * 1.2) / 2 + (r + 0.5) * u * 1.2 }, on = pick?.champ === i; if (on) this.halo(p.x, p.y, u * 0.56, 8); this.img(`pav-${i % 6}`, p.x, p.y + u * 0.5, (u * 0.84) / 110, 0.5, 1).setDepth(12); this.note(p.x, p.y + u * 0.5, this.matiere(c.subject), { size: this.big ? 15 : 10.500, max: (W - 10) / cols, fond: on ? C.safran : C.porcelaine }).setDepth(14); this.touche(p.x - (W - 10) / cols / 2, p.y - u * 0.6, (W - 10) / cols, u * 1.2, { champ: i }); }); this.st = []; this.gens = this.rangee(); return;
    }
    const n = w.stands.length, ch = base * 0.24; let cols = 2, u = 0; for (let c = 2; c <= 8; c++) { const k = Math.min((W - 8) / c, (base - ch) / (Math.ceil(n / c) || 1) / 1.16, 210); if (k > u + 2) { u = k; cols = c; } } this.centre = { x: W / 2, y: base - ch * 0.4 };
    this.st = w.stands.map((s, i) => { const r = Math.floor(i / cols), k = Math.min(cols, n - r * cols), p = { x: W / 2 + ((i % cols) - (k - 1) / 2) * ((W - 8) / cols), y: (r + 0.5) * u * 1.14 + 4 }, seat = this.m.seats[i]!, mine = i === this.m.me, on = pick?.defie === i || (mine && pick?.expose !== undefined); if (on) this.halo(p.x, p.y, u * 0.54, 8); this.img(`pav-${(s.champ ?? 0) % 6}`, p.x, p.y + u * 0.44, (u * 0.84) / 110, 0.5, 1).setDepth(12 + r * 5); this.personne(seat, p.x, p.y + u * 0.3, u * 0.42).setDepth(11 + r * 5); this.note(p.x, p.y + u * 0.36, mine ? this.mot("toi") : seat.short, { size: this.big ? 13 : 9, max: u * 0.94, fond: mine ? C.safran : C.porcelaine }).setDepth(15 + r * 5); this.nombre(p.x + u * 0.34, p.y - u * 0.3, s.public, this.big ? 17 : 11, C.nuit).setDepth(16 + r * 5); if (!mine) this.touche(p.x - u / 2, p.y - u / 2, u, u * 1.1, { defie: i }); return p; });
    this.foule(W / 2, base - 10, w.centre, W * 0.8, this.big ? 12 : 7.500, 40); this.note(W / 2, base - ch * 0.82, this.mot("au-centre", w.centre), { size: this.big ? 17 : 11.500, titre: true }).setDepth(44); this.gens = this.rangee({ sous: (s) => { const c = w.stands[s.i]?.champ; return c === null || c === undefined ? null : this.matiere(w.champs[c]!.subject).slice(0, 3); } });
  }
  protected async tell(ev: AtelierEvent[]) {
    const vers = async (a: P, b: P, n: number) => { const k = Math.min(6, Math.max(1, n)); await Promise.all(Array.from({ length: k }, async (_, i) => { await this.wait(i * 60); const d = this.nombre(a.x + (i - k / 2) * 9, a.y, "", this.big ? 11 : 7, TEINTE[i % 4]!).setDepth(862); await this.va(d, { x: b.x, y: b.y }, 420, "Sine.easeInOut"); d.destroy(); })); };
    for (const e of ev) {
      const p = this.st[e.s ?? -1];
      if (e.k === "stand") { const g = this.gens.get(e.s!); if (g) this.sonne(g.x, g.y, 24); await this.wait(110); }
      if (e.k === "expose" && p) { this.o.sound("foule"); if (e.n) await vers(this.centre, p, e.n); this.dit(p.x, p.y, `+${e.n}`, { fond: C.safran }); await this.wait(160); }
      if (e.k === "curieux" && p) { this.dit(p.x, p.y, "+1", { fond: C.ciel }); await this.wait(160); }
      if (e.k === "defi" && p) { const q = this.st[e.o!]!; await vers(q, p, e.n ?? 1); this.sonne(p.x, p.y, 34); this.dit(p.x, p.y, this.mot("defi", e.n), { fond: C.vermillon, encre: "#ffffff" }); await this.wait(260); }
      if (e.k === "defi-tenu") { const q = this.st[e.o!]!; this.o.sound("frappe"); this.dit(q.x, q.y, this.mot("defi-tenu")); await this.wait(520); }
      if (e.k === "argument-creux") { this.o.sound("verre"); this.dit(this.W / 2, this.H * 0.4, this.mot("argument-creux"), { fond: C.nuit, encre: C.porcelaine, size: this.big ? 20 : 14 }); await this.wait(1000); }
    }
    await this.wait(200);
  }
}

/** Le Championnat des créateurs : l'escalier de la saison, et deux œuvres face à face. */
export class ChampionnatScene extends AtelierScene {
  private gens = new Map<number, P>(); private moi: P = { x: 0, y: 0 }; private marche: P[] = [];
  private get w() { return this.m.world as atelier.ChampionnatView; }
  protected art(): Art { return { ...artOeuvre(), voile: svg(120, 120, shape("M60 6C92 6 112 40 110 84 110 104 96 112 60 112S10 104 10 84C8 40 28 6 60 6Z", C.prune, { w: 3, in: cell("M60 6C28 6 8 40 10 84 10 100 20 108 40 111 30 70 36 30 60 6Z", "#b56cc4") + line("M60 8C50 40 48 80 52 111M60 8C76 40 82 78 80 110", C.fil, 1.800) })) }; }
  protected decor() { return { motif: "rayons" as const, a: "#ffe3a3", b: "#fff0cb", x: 0.5, y: 0.1 }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { cases?: (number | null)[] } | null, n = 5, sw = W / n, sh = Math.min(base * 0.075, 40), top = base - sh * n; this.marche = [];
    for (let i = 0; i < n; i++) { const h = sh * (i + 1); this.plaque(i * sw + 1, base - h, sw - 2, h + 6, [C.terre, C.ciel, C.jade, C.cobalt, C.safran][i]!, { r: 4, clair: true }).setDepth(6); this.marche.push({ x: (i + 0.5) * sw, y: base - h }); this.texte((i + 0.5) * sw, base - sh * 0.48, this.mot(`palier-${i}`), this.big ? 14 : 9, { w: sw - 6, c: i === 3 ? "#ffffff" : C.nuit, titre: true }).setDepth(9); }
    const per = new Map<number, number>(); for (const s of this.m.seats) { const k = w.tableau[s.i]!.palier, q = per.get(k) ?? 0; per.set(k, q + 1); this.personne(s, this.marche[k]!.x + (q - 0.5) * sw * 0.34, this.marche[k]!.y + 2, Math.min(sw * 0.62, sh * 2.6)).setDepth(10 + q); }
    const t = Math.min(W * 0.2, (top - sh * 1.6) * 0.42, 150), y = t + 12, rival = w.rival !== null ? this.m.seats[w.rival] : undefined, bon = w.plan, c0 = pick?.cases ?? w.mienne?.cases ?? [], tons = bon.cases.map((_, c) => (c0[c] != null ? c : null)); this.moi = { x: W * 0.25, y }; dessineOeuvre(this, bon.forme, tons, W * 0.25, y, t, 30); this.img("voile", W * 0.75, y, (t * 2) / 120).setDepth(30);
    if (rival) this.personne(rival, W * 0.75, y + t * 0.56, t * 1.14).setDepth(44); this.texte(W / 2, y - t * 0.3, this.mot("contre"), this.big ? 30 : 18, { titre: true, c: C.vermillon }).setDepth(45); this.note(W / 2, y + t * 0.3, this.mot("tour", `${w.tour}/${w.tours}`), { size: this.big ? 17 : 11.500, titre: true }).setDepth(45); this.note(W * 0.25, y + t + (this.big ? 10 : 4), w.mienne ? this.mot("sonnent", `${w.mienne.n}/${bon.cases.length}`) : this.mot("ton-oeuvre"), { size: this.big ? 15 : 10.500, max: W * 0.44, fond: w.mienne ? C.safran : C.porcelaine }).setDepth(46); if (rival) this.note(W * 0.75, y + t + (this.big ? 10 : 4), rival.short, { size: this.big ? 15 : 10.500, max: W * 0.4 }).setDepth(46);
    this.gens = this.rangee({ sous: (s) => String(w.tableau[s.i]!.points), lit: w.rival !== null ? [w.rival] : [] });
  }
  protected async tell(ev: AtelierEvent[], next: AtelierModel) {
    const me = this.m.me; void next;
    for (const e of ev) {
      const g = e.s !== undefined ? this.gens.get(e.s) : undefined;
      if (e.k === "presente") { if (e.s === me) { this.o.sound("soude"); this.sonne(this.moi.x, this.moi.y, 60); await this.wait(300); } else if (g) { this.sonne(g.x, g.y, 20); await this.wait(90); } }
      if (e.k === "sonne") { this.dit(this.moi.x, this.moi.y, this.mot("sonnent", `${e.n}/${this.w.plan.cases.length}`), { size: this.big ? 20 : 15 }); for (let i = 0; i < e.n!; i++) { this.o.sound("sonne"); await this.wait(130); } await this.wait(420); }
      if (e.k === "tour-gagne" && g) { await this.frappe(g.x, g.y, 0.7); this.dit(g.x, g.y - 30, this.mot("gagne-tour")); await this.wait(420); }
      if (e.k === "tour-nul" && g) { this.o.sound("compte"); this.dit(g.x, g.y - 20, this.mot("duel-nul")); await this.wait(420); }
      if (e.k === "palier" && g) { const b = this.marche[Math.min(4, e.n!)]!; const i = await this.vole("etincelle", g, b, 1.4, 520); this.sonne(b.x, b.y, 50); this.o.sound("or"); this.dit(b.x, b.y - 30, this.mot(`palier-${Math.min(4, e.n!)}`), { fond: C.safran }); await this.wait(760); i.destroy(); }
    }
    await this.wait(200);
  }
}
