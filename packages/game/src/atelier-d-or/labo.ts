import type { atelier } from "@p2/pedagogy/client";
import { C, CLAIR, TEINTE, disc, line, shape, svg } from "./email";
import { CLOCHE, bocalBody, creusetBody, doseBody } from "./objets";
import { AtelierScene, type Art, type P } from "./scene";
import type { AtelierEvent, AtelierModel } from "./types";

const TEINTES_BOCAL = [C.cobalt, C.vermillon, C.jade, C.prune] as const;
/** Le Produit mystère : quatre bocaux voilés sur l'étagère, et une cloche qui cache le nom. */
export class MystereScene extends AtelierScene {
  private boc: P[] = []; private noms: P[] = []; private gens = new Map<number, P>(); private cl: P = { x: 0, y: 0 };
  private get w() { return this.m.world as atelier.MystereView; }
  protected art(): Art { return { cloche: svg(120, 96, CLOCHE), ...Object.fromEntries(TEINTES_BOCAL.flatMap((c, i) => [[`bf-${i}`, svg(70, 92, bocalBody(c, false))], [`bo-${i}`, svg(70, 92, bocalBody(c, true))]])), cuillere: svg(40, 44, doseBody(1)) }; }
  protected decor() { return { motif: "nuages" as const, a: "#e3cfee", b: "#efe1f5" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { gouter?: number; nommer?: number } | null, n = w.bocaux.length, u = Math.min((W - 20) / n, base * 0.44, 170), y = u * 1.28 + 6; this.plaque(4, y - 3, W - 8, this.big ? 18 : 11, C.prune, { r: 5, clair: true }).setDepth(10);
    this.boc = w.bocaux.map((b, i) => { const p = { x: W / 2 + (i - (n - 1) / 2) * ((W - 20) / n), y: y - u * 0.58 }; if (pick?.gouter === i) this.halo(p.x, p.y, u * 0.56, 11); this.img(`${b ? "bo" : "bf"}-${i % 4}`, p.x, y - 2, (u * 1.18) / 92, 0.5, 1).setDepth(14); this.nombre(p.x, b ? y - u * 0.2 : p.y + u * 0.16, i + 1, u * 0.13, C.porcelaine).setDepth(16); if (!b && !w.trouve) this.touche(p.x - u / 2, 4, u, y, { gouter: i }); return p; });
    const k = w.noms.length, y1 = y + (this.big ? 34 : 18), cw = this.big ? Math.min(W * 0.24, 190) : W * 0.21, cols = this.big ? 2 : 2, rows = Math.ceil(k / cols), rh = (base - y1 - 4) / rows, nw = (W - cw - 20) / cols; this.cl = { x: W - cw / 2 - 6, y: y1 + (base - y1) * 0.5 }; this.img("cloche", this.cl.x, this.cl.y, cw / 120).setDepth(20); this.texte(this.cl.x, this.cl.y + cw * 0.06, w.trouve ? "!" : "?", cw * 0.36, { titre: true, c: C.vermillon }).setDepth(22); this.note(this.cl.x, this.cl.y + cw * 0.52, this.mot("prix", w.prix), { size: this.big ? 16 : 11, max: cw * 1.1, titre: true }).setDepth(22);
    this.noms = w.noms.map((t, i) => { const p = { x: 8 + nw * ((i % cols) + 0.5), y: y1 + rh * (Math.floor(i / cols) + 0.5) }, non = w.faux.includes(i), on = pick?.nommer === i, h = Math.min(rh - 5, this.big ? 52 : 34); if (on) this.cadre(p.x - nw / 2 + 4, p.y - h / 2, nw - 8, h, 18); this.plaque(p.x - nw / 2 + 4, p.y - h / 2, nw - 8, h, non ? C.lilas2 : on ? C.safran : C.porcelaine, { r: 9, fil: 1.800 }).setDepth(20).setAlpha(non ? 0.6 : 1); this.texte(p.x, p.y, t, this.big ? 16 : 11, { w: nw - 18, lignes: 2 }).setDepth(21).setAlpha(non ? 0.45 : 1); if (non) this.fil(p.x - nw * 0.4, p.y, p.x + nw * 0.4, p.y, 1.600, 22); else if (!w.trouve) this.touche(p.x - nw / 2, p.y - rh / 2, nw, rh, { nommer: i }); return p; });
    this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0), fond: (s) => (w.trouves[s.i] ? C.jade : null) });
  }
  protected async tell(ev: AtelierEvent[], next: AtelierModel) {
    const me = this.m.me;
    for (const e of ev) {
      const g = e.s !== undefined ? this.gens.get(e.s) : undefined;
      if (e.k === "goute") { if (e.s === me) { const p = this.boc[e.t!]!, i = await this.vole("cuillere", g ?? this.cl, p, 1.3); this.o.sound("goutte"); this.sonne(p.x, p.y, 40); await this.wait(280); i.destroy(); } else if (g) { this.sonne(g.x, g.y, 20); await this.wait(90); } }
      if (e.k === "nomme" && g) { await this.frappe(g.x, g.y, 0.7); this.dit(g.x, g.y - 32, this.mot(e.s === me ? "trouve-toi" : "trouve", e.n)); await this.wait(460); }
      if (e.k === "pas-ca") { const p = this.noms[e.t!]!; this.o.sound("verre"); this.dit(p.x, p.y, this.mot("pas-ca", e.n), { fond: C.nuit, encre: C.porcelaine }); await this.wait(820); }
      if (e.k === "cloche-levee") { const t = this.w.noms[e.t!] ?? "", c = this.img("cloche", this.W / 2, this.H * 0.42, 1.8).setDepth(862); void next; const l = this.note(this.W / 2, this.H * 0.44, t, { size: this.big ? 26 : 17, max: this.W - 24, titre: true, fond: C.safran }).setDepth(861); this.o.sound("rideau"); await this.wait(360); await this.va(c, { y: -80, angle: 16 }, 460, "Quad.easeIn"); this.sonne(this.W / 2, this.H * 0.44, 80); await this.wait(1000); c.destroy(); l.destroy(); }
    }
    await this.wait(200);
  }
}

/** La Recette secrète : le creuset, l'ordre des étapes, les doses, et la mémoire des goûts. */
export class RecetteScene extends AtelierScene {
  private gens = new Map<number, P>(); private cr: P = { x: 0, y: 0 };
  private get w() { return this.m.world as atelier.RecetteView; }
  protected art(): Art { return { creuset: svg(160, 130, creusetBody(C.jade)), ...Object.fromEntries([1, 2, 3].map((n) => [`dose-${n}`, svg(40, 44, doseBody(n))])), etiq: svg(60, 60, shape("M6 12 30 4 54 12V50C54 54 52 56 48 56H12C8 56 6 54 6 50Z", C.porcelaine, { w: 2.200 }) + disc(30, 13, 3.400, C.fil, 1)) }; }
  protected decor() { return { motif: "flammes" as const, a: "#f9d3ca", b: "#fde6e0" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { ordre?: number[]; doses?: number[] } | null, n = w.etapes.length, last = w.gouts.at(-1), o = pick?.ordre?.length ? pick.ordre : last?.ordre ?? w.etapes.map((_, i) => i), d = pick?.doses?.length ? pick.doses : last?.doses ?? [];
    const nd = n, right = W * 0.34, lw = W - right - 12, u = Math.min(lw / n, base * 0.32, 130); this.fil(0, 16, lw + 14, 16, 3, 8);
    for (let i = 0; i < n; i++) { const e = o[i], x = 8 + lw * ((i + 0.5) / n); this.img("etiq", x, 14, (u * 0.96) / 60, 0.5, 0).setDepth(12); if (e !== undefined) this.nombre(x, 14 + u * 0.56, String.fromCharCode(65 + e), u * 0.25, TEINTE[e % 4]!).setDepth(14); const v = e === undefined ? undefined : d[e]; this.img(`dose-${v ?? 1}`, x, 14 + u * 1.2, (u * 0.7) / 40).setDepth(14).setAlpha(v === undefined ? 0.35 : 1); this.texte(x, 14 + u * 1.37, v === undefined ? "?" : String(v), u * 0.24, { titre: true }).setDepth(15); }
    const cw = Math.min(lw * 0.72, (base - u * 1.8) * 1.24); this.cr = { x: 8 + lw / 2, y: base - cw * 0.72 }; this.img("creuset", this.cr.x, base + 4, cw / 160, 0.5, 1).setDepth(20);
    if (w.mesures) this.note(this.cr.x, base - cw * 0.28, this.mot("total", w.mesures), { size: this.big ? 17 : 11, titre: true, max: cw * 0.7 }).setDepth(25);
    // la mémoire : un goût par ligne, or pour l'ordre, vermillon pour les doses
    this.plaque(W - right, 8, right - 6, base - 14, C.porcelaine, { r: 12 }).setDepth(10); const rows = Math.max(5, w.rounds), rh = Math.min((base - 30) / rows, this.big ? 54 : 34), r = Math.min(rh * 0.24, (right - 30) / (n + nd) / 2.5); w.gouts.slice(-rows).forEach((g, k) => { const y = 18 + rh * (k + 0.5); this.texte(W - right + (this.big ? 18 : 11), y, String(Math.max(0, w.gouts.length - rows) + k + 1), this.big ? 16 : 11, { titre: true }).setDepth(12); for (let i = 0; i < n + nd; i++) { const x = W - right + (this.big ? 40 : 24) + i * r * 2.3 + (i >= n ? r * 1.2 : 0), on = i < n ? i < g.place : i - n < g.justes; this.nombre(x, y, "", r, on ? (i < n ? C.safran : C.vermillon) : C.lilas).setDepth(12); } });
    if (!w.gouts.length) this.texte(W - right / 2, base * 0.46, this.mot("rien-goute"), this.big ? 15 : 11, { w: right - 26, lignes: 4, gras: 600 }).setDepth(12); if (w.trouve !== null) this.img("poincon", this.cr.x + cw * 0.3, base - cw * 0.5, (cw * 0.34) / 60).setDepth(30);
    this.gens = this.rangee({ sous: (s) => { const e = w.etablis[s.i]!; return e.gouts ? `${e.place + e.justes}/${n + nd}` : null; }, fond: (s) => (w.etablis[s.i]!.trouve ? C.jade : null) });
  }
  protected async tell(ev: AtelierEvent[]) {
    const me = this.m.me, n = this.w.etapes.length, nd = n;
    for (const e of ev) {
      const g = e.s !== undefined ? this.gens.get(e.s) : undefined;
      if (e.k === "mijote") { if (e.s === me) { this.o.sound("feu"); for (let i = 0; i < 4; i++) { const b = this.nombre(this.cr.x + (i - 1.5) * 24, this.cr.y, "", 7, CLAIR[C.jade]!).setDepth(860); this.tweens.add({ targets: b, y: this.cr.y - 70, alpha: 0, duration: 620, delay: i * 90 }); } await this.wait(640); } else if (g) { this.sonne(g.x, g.y, 20); await this.wait(90); } }
      if (e.k === "gout") { this.o.sound("goutte"); const bits = [...Array.from({ length: n }, (_, i) => (i < e.n! ? C.safran : C.lilas)), ...Array.from({ length: nd }, (_, i) => (i < e.t! ? C.vermillon : C.lilas))]; for (const [i, c] of bits.entries()) { const b = this.nombre(this.cr.x + (i - (bits.length - 1) / 2) * (this.big ? 40 : 26), this.H * 0.36, "", this.big ? 15 : 10, c).setDepth(866).setScale(0.1); await this.va(b, { scale: 1 }, 130, "Back.easeOut"); if (c !== C.lilas) this.o.sound("sonne"); } this.dit(this.cr.x, this.H * 0.5, this.mot("gout", `${e.n}/${n} · ${e.t}/${nd}`), { size: this.big ? 18 : 13 }); await this.wait(900); }
      if (e.k === "recette-trouvee") { if (e.s === me) await this.montre("creuset", this.mot("recette-trouvee"), { u: 1.3, c: C.jade }); else if (g) { await this.frappe(g.x, g.y, 0.6); await this.wait(240); } }
    }
    await this.wait(200);
  }
}

/** L'Innovation : un mur d'œuvres de quatre cases. On en cite une, on en change une autre. */
export class InnovationScene extends AtelierScene {
  private cel = new Map<string, P>(); private gens = new Map<number, P>(); private u = 30;
  private get w() { return this.m.world as atelier.InnovationView; }
  protected art(): Art { const q = (c: string) => svg(50, 50, shape("M4 4H46V46H4Z", c, { w: 2.400, in: `<path d="M4 4H46L4 46Z" fill="${CLAIR[c] ?? "#fff"}" opacity=".7"/>` })); return Object.fromEntries([...TEINTE.map((c, i) => [`q-${i}`, q(c)] as const), ["q-or", svg(50, 50, shape("M4 4H46V46H4Z", C.safran, { w: 2.400, in: `<path d="M4 4H46L4 46Z" fill="#ffe082"/>` + line("M16 25 23 33 35 17", C.nuit, 4) }))]]); }
  protected decor() { return { motif: "losanges" as const, a: "#e4ddf7", b: "#f2eefc" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { oeuvre?: number; cite?: number; change?: number } | null, n = w.mur.length; let cols = 2, f = 0; for (let c = 2; c <= 6; c++) { const k = Math.min((W - 10) / c, (base - 8) / (Math.ceil(n / c) || 1) / 1.24); if (k > f) { f = k; cols = c; } } f = Math.min(f, 250); const rows = Math.ceil(n / cols), u = (this.u = f * 0.36); this.cel.clear();
    w.mur.forEach((o, i) => {
      const r = Math.floor(i / cols), k = Math.min(cols, n - r * cols), x = W / 2 + ((i % cols) - (k - 1) / 2) * f, y = (base - rows * f * 1.2) / 2 + (r + 0.46) * f * 1.2, on = pick?.oeuvre === i, t = u * 2 + f * 0.1; if (on) this.cadre(x - t / 2, y - t / 2, t, t, 10); this.fil(x, y - t / 2 - f * 0.08, x, y - t / 2, 2, 9);
      this.plaque(x - t / 2, y - t / 2, t, t, o.or ? C.safran : o.mienne ? C.cobalt : C.prune, { r: 9, fil: 2.800, clair: true }).setDepth(12); if (!o.or && !o.mienne) this.touche(x - f / 2, y - f * 0.6, f, f * 1.2, { oeuvre: i });
      o.cellules.forEach((c, j) => { const p = { x: x + (j % 2 ? 0.5 : -0.5) * u * 1.02, y: y + (j > 1 ? 0.5 : -0.5) * u * 1.02 }; this.cel.set(`${i}.${j}`, p); this.img(c.ok ? "q-or" : `q-${(i + j) % 4}`, p.x, p.y, u / 50).setDepth(16); if (!c.ok) this.texte(p.x, p.y, String(j + 1), u * 0.42, { titre: true, c: "#ffffff" }).setDepth(17); if (c.moi) this.nombre(p.x + u * 0.34, p.y - u * 0.34, "", Math.max(4, u * 0.1), C.porcelaine).setDepth(18); if (on && pick?.cite === j) this.nombre(p.x - u * 0.3, p.y + u * 0.3, "«", Math.max(8, u * 0.22), C.jade).setDepth(19); if (on && pick?.change === j) this.nombre(p.x - u * 0.3, p.y + u * 0.3, "+", Math.max(8, u * 0.22), C.vermillon).setDepth(19); });
      this.note(x, y + t / 2 + (this.big ? 8 : 3), o.mienne ? this.mot("a-toi") : this.matiere(o.subject), { size: this.big ? 13 : 9, max: f * 0.96, fond: o.mienne ? C.safran : C.porcelaine }).setDepth(20);
    });
    this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0) });
  }
  protected async tell(ev: AtelierEvent[]) {
    for (const e of ev) {
      const p = this.cel.get(`${e.t}.${e.n}`), g = e.s !== undefined ? this.gens.get(e.s) : undefined;
      if (e.k === "cite" && p) { this.o.sound("papier"); const b = this.nombre(p.x, p.y, "«", this.big ? 20 : 13, C.jade).setDepth(861); await this.va(b, { y: p.y - 18 }, 200, "Back.easeOut"); await this.wait(140); b.destroy(); }
      if (e.k === "innove" && p) { if (g) { const i = await this.vole("etincelle", g, p, 0.9, 340); i.destroy(); } this.sonne(p.x, p.y, this.u); await this.wait(260); }
      if (e.k === "oeuvre-d-or") { const c = this.cel.get(`${e.t}.0`); if (c) { await this.frappe(c.x + this.u / 2, c.y + this.u / 2, 1.3); this.o.sound("or"); await this.wait(420); } }
      if (e.k === "on-te-cite" && g) { this.dit(g.x, g.y - 34, this.mot("on-te-cite"), { fond: C.jade, encre: "#ffffff" }); this.o.sound("or"); await this.wait(800); }
      if (e.k === "citation-refusee" || e.k === "pas-mieux") { this.o.sound("verre"); this.dit(this.W / 2, this.H * 0.4, this.mot(e.k === "pas-mieux" ? "pas-mieux" : "citation-refusee"), { fond: C.nuit, encre: C.porcelaine, size: this.big ? 20 : 14 }); await this.wait(900); }
    }
    await this.wait(200);
  }
}
