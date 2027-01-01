import type { atelier } from "@p2/pedagogy/client";
import { C, TEINTE, svg } from "./email";
import { clientSvg } from "./gens";
import { CORBEILLE, FELURE, TOUR, etabliBody, medaillonBody, pieceSvg, voeuSvg } from "./objets";
import { artOeuvre, dessineOeuvre, type Forme } from "./oeuvre";
import { AtelierScene, type Art, type P } from "./scene";
import type { AtelierEvent, AtelierModel } from "./types";

const FORMES: readonly Forme[] = ["expose", "schema", "probleme"];
/** Le Défi : une œuvre sur son tour, que chaque soudure colore. */
export class DefiScene extends AtelierScene {
  private at: P[] = []; private gens = new Map<number, P>();
  private get w() { return this.m.world as atelier.DefiView; }
  protected art(): Art { return { ...artOeuvre(), tour: svg(200, 60, TOUR) }; }
  protected decor() { return { motif: "rayons" as const, a: "#cfeaf8", b: "#e6f5fc", y: 0.5 }; }
  private pick() { return this.m.pick as { forme?: number; case?: number; fil?: boolean } | null; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.pick();
    this.gens = this.rangee({ sous: (s) => { const e = w.etablis[s.i]!; return e.carats !== null ? this.mot("carats", e.carats) : e.forme === null ? null : String(e.pleines); }, fond: (s) => { const f = w.etablis[s.i]!.forme; return f === null ? null : [C.cobalt, C.jade, C.vermillon][f]!; } });
    if (w.phase === "forme") {
      const t = Math.min(W / 3.5, base * 0.52) * 0.5;
      FORMES.forEach((f, i) => { const x = W * (0.5 + (i - 1) * 0.315), y = base * 0.44, on = pick?.forme === i; if (on) this.halo(x, y, t * 1.28); dessineOeuvre(this, f, [0, 1, 2, 3], x, y, t); this.note(x, base * 0.84, this.mot(f), { size: this.big ? 18 : 12.5, max: W * 0.31, titre: true, fond: on ? C.safran : C.porcelaine }); this.touche(x - W * 0.155, 4, W * 0.31, base - 8, { forme: i }); });
      return;
    }
    const f = w.plan?.forme ?? FORMES[w.forme ?? 0]!, n = w.cases.length || 4, t = Math.min(W * 0.3, (base - 46) * 0.45), x = W / 2, y = (base - 24) / 2 + 2; this.img("tour", x, base - 16, (t * 2.300) / 200).setDepth(60);
    const o = dessineOeuvre(this, f, Array.from({ length: n }, (_, c) => (w.cases[c] ? c : null)), x, y, t); this.at = o.at;
    o.at.forEach((p, c) => {
      const it = w.cases[c], on = pick?.case === c, g = this.big ? 17 : 12; if (on) { this.halo(p.x, p.y, g * 1.7, 130); }
      if (it?.fil) this.img("cloison", p.x, p.y, (g * 3) / 40).setDepth(131); this.nombre(p.x, p.y, c + 1, g, w.solution ? (w.solution[c] ? C.jade : C.nuit) : on ? C.vermillon : it ? C.porcelaine : C.lilas2).setDepth(140);
      this.touche(p.x - t * 0.42, p.y - t * (f === "expose" ? 0.24 : 0.42), t * 0.84, t * (f === "expose" ? 0.48 : 0.84), { case: c });
    });
    if (w.sonne !== null) this.note(W - 8, 22, this.mot("sonnent", `${w.sonne}/${n}`), { size: this.big ? 18 : 13, ox: 1, titre: true, fond: w.sonne === n ? C.safran : C.porcelaine });
  }
  protected async tell(ev: AtelierEvent[]) {
    const me = this.m.me;
    for (const e of ev.filter((x) => x.k === "forme" || (x.k === "soude" && x.s !== me))) { const p = this.gens.get(e.s!); if (p) this.sonne(p.x, p.y, 22); await this.wait(120); }
    const mien = ev.find((e) => e.k === "soude" && e.s === me), cloche = ev.find((e) => e.k === "sonne");
    if (mien) { const a = this.gens.get(me!) ?? { x: this.W / 2, y: this.H }, b = this.at[mien.t!] ?? { x: this.W / 2, y: this.H * 0.36 }; const f = await this.vole("flamme", a, b, 0.9); this.o.sound("soude"); this.sonne(b.x, b.y, 44); await this.wait(240); f.destroy(); }
    if (cloche) { this.dit(this.W / 2, this.H * 0.22, this.mot("sonnent", `${cloche.n}/${this.w.cases.length}`), { size: this.big ? 22 : 16 }); for (let i = 0; i < cloche.n!; i++) { this.o.sound("sonne"); await this.wait(150); } await this.wait(420); }
    for (const e of ev.filter((x) => x.k === "poincon")) { const p = this.gens.get(e.s!); if (!p) continue; await this.frappe(p.x, p.y, 0.7); this.dit(p.x, p.y - 30, this.mot("carats", e.n)); await this.wait(260); }
    await this.wait(260);
  }
}

/** Le Panier imposé : les notions en médaillons, une seule corbeille pour toute l'équipe. */
export class PanierScene extends AtelierScene {
  private notion: P[] = []; private jeton: P[] = []; private gens = new Map<number, P>();
  private get w() { return this.m.world as atelier.PanierView; }
  protected art(): Art { return { corbeille: svg(200, 120, CORBEILLE), ...Object.fromEntries(TEINTE.flatMap((c, i) => [[`med-${i}`, svg(100, 100, medaillonBody(c, true))]])), "med-v": svg(100, 100, medaillonBody(C.lilas, false)), ...Object.fromEntries([0, 1, 2, 3].map((t) => [`p-${t}`, pieceSvg(t, t % 3)])), felee: pieceSvg(1, 0, true) }; }
  protected decor() { return { motif: "feuilles" as const, a: "#d3f0e2", b: "#e9f8f0" }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { piece?: number; notion?: number } | null, n = w.panier.length, r = Math.min(W / (n + 0.6) / 2, base * 0.19, 62), ty = base * 0.66;
    this.notion = w.panier.map((_, k) => ({ x: W / 2 + (k - (n - 1) / 2) * Math.min(W / (n + 0.25), r * 2.3), y: r + 8 + Math.abs(k - (n - 1) / 2) * r * 0.16 }));
    this.img("corbeille", W / 2, base * 0.53, Math.min((W * 0.62) / 200, (base * 0.34) / 120)).setDepth(20);
    w.panier.forEach((x, k) => {
      const p = this.notion[k]!; if (pick?.notion === k) this.halo(p.x, p.y, r * 1.08); this.fil(p.x, p.y + r * 0.8, W / 2 + (k - (n - 1) / 2) * 14, base * 0.42, 1.6, 10); this.img(x.servie ? `med-${k % 4}` : "med-v", p.x, p.y, (r * 2) / 100).setDepth(50);
      if (x.by !== null) { const s = this.m.seats[x.by]; if (s) this.personne(s, p.x, p.y + r * 0.5, r * 1.02).setDepth(52); } else this.texte(p.x, p.y, String(k + 1), r * 0.62, { titre: true, c: C.cobalt }).setDepth(52);
      this.note(p.x, p.y + r * 1.02, x.subject ? this.matiere(x.subject) : x.notion, { size: this.big ? 13 : 9, max: r * 2.15 }).setDepth(55); if (!x.servie) this.touche(p.x - r, p.y - r, r * 2, r * 2.2, { notion: k });
    });
    const c = Math.ceil(w.pieces.length / 2), u = Math.min(W / (c + 0.4), (base - ty) / 2, 74); this.plaque(6, ty - u * 0.1, W - 12, base - ty + u * 0.1, "#fbe3c2", { r: 14 }).setDepth(28); this.jeton = [];
    w.pieces.forEach((x, i) => {
      const row = Math.floor(i / c), p = { x: W / 2 + ((i % c) - (c - 1) / 2) * u + (row ? u * 0.18 : -u * 0.18), y: ty + u * (row + 0.5) - 2 }; this.jeton.push(p); const fel = w.felees?.includes(i); if (x.pris !== null) { this.plaque(p.x - u * 0.34, p.y - u * 0.34, u * 0.68, u * 0.68, "#f0cf9f", { r: u, fil: 1.2 }).setDepth(30); return; }
      if (pick?.piece === i) this.halo(p.x, p.y, u * 0.5, 31); this.img(fel ? "felee" : `p-${i % 4}`, p.x, p.y, (u * 0.86) / 60).setDepth(32); this.nombre(p.x + u * 0.26, p.y + u * 0.26, i + 1, this.big ? 12 : 8.5, C.porcelaine).setDepth(33); this.touche(p.x - u / 2, p.y - u / 2, u, u, { piece: i });
    });
    this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0) });
  }
  protected async tell(ev: AtelierEvent[]) {
    for (const e of ev) {
      if (e.k === "fixe") { const a = this.jeton[e.t!]!, b = this.notion[e.n!]!; const i = await this.vole(`p-${e.t! % 4}`, a, b, 1); this.sonne(b.x, b.y, 46); const g = this.gens.get(e.s!); if (g) this.dit(g.x, g.y - 30, this.mot("sert")); await this.wait(300); i.destroy(); }
      if (e.k === "ne-tient-pas") { const a = this.jeton[e.t!]!, b = this.notion[e.o!]!, i = await this.vole(e.x === "felee" ? "felee" : `p-${e.t! % 4}`, a, b, 1); this.o.sound("verre"); this.dit(b.x, b.y, this.mot(e.x === "felee" ? "felee" : "ailleurs")); await this.va(i, { y: a.y, x: a.x, alpha: 0.3 }, 420, "Quad.easeIn"); i.destroy(); await this.wait(300); }
      if (e.k === "panier-servi") await this.montre("corbeille", this.mot("panier-plein"), { u: 1.3 });
      if (e.k === "panier-incomplet") { this.dit(this.W / 2, this.H * 0.4, this.mot("manque", e.n), { size: this.big ? 22 : 16 }); await this.wait(1100); }
    }
    await this.wait(200);
  }
}

/** La Commande impossible : le client et ses vœux d'un côté, l'assemblage de l'autre. */
export class CommandeScene extends AtelierScene {
  private etag: P[] = []; private tas: P = { x: 0, y: 0 }; private gens = new Map<number, P>();
  private get w() { return this.m.world as atelier.CommandeView; }
  protected art(): Art { const w = this.w; return { client: clientSvg(w.client), "client-joie": clientSvg(w.client, "joie"), "client-moue": clientSvg(w.client, "moue"), table: svg(120, 50, etabliBody(C.jade)), ...Object.fromEntries(w.voeux.map((v) => [`v-${v.k}-${v.n}`, voeuSvg(v.k, v.n)])), ...Object.fromEntries(w.etagere.flatMap((b) => [[`b-${b.teinte}${b.galbe}`, pieceSvg(b.teinte, b.galbe)], [`c-${b.teinte}${b.galbe}`, pieceSvg(b.teinte, b.galbe, true)]])) }; }
  protected decor() { return { motif: "vagues" as const, a: "#ffe2d6", b: "#fff0e8" }; }
  private taille(t: number, u: number) { return u * (0.56 + t * 0.17); }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { pose?: number; ote?: number | null } | null, n = w.etagere.length, c = Math.ceil(n / 2), u = Math.min((W - 16) / c, base * 0.2, 84), top = 4;
    for (const r of [0, 1]) { this.plaque(6, top + u * (r + 0.86), W - 12, u * 0.12, C.prune, { r: 4, fil: 1.6 }); }
    this.etag = w.etagere.map((b, i) => { const r = Math.floor(i / c), k = r ? n - c : c, p = { x: W / 2 + ((i % c) - (k - 1) / 2) * ((W - 16) / c), y: top + u * (r + 0.48) }; if (pick?.pose === i) this.halo(p.x, p.y, u * 0.46, 20); if (b.etat !== "posee") this.img(`${b.etat === "cassee" ? "c" : "b"}-${b.teinte}${b.galbe}`, p.x, p.y, this.taille(b.taille, u) / 60).setDepth(30).setAlpha(b.etat === "cassee" ? 0.75 : 1); this.nombre(p.x + u * 0.34, p.y - u * 0.3, i + 1, this.big ? 11 : 8, C.porcelaine).setDepth(34); if (b.etat === "libre") this.touche(p.x - u / 2, p.y - u / 2, u, u, { pose: i }); return p; });
    const y0 = top + u * 2.1, h = base - y0, ch = Math.min(h * 1.02, W * 0.4); this.img(w.livre ? "client-joie" : "client", W * 0.2, base + 4, ch / 156, 0.5, 1).setDepth(40);
    const vu = Math.min(h * 0.3, W * 0.115, 92); w.voeux.forEach((v, i) => { const x = W * 0.38 + (i % 2) * vu * 1.16 - (i >= 4 ? -vu * 0.58 : 0), y = y0 + vu * 0.52 + Math.floor(i / 2) * vu * 1.08; this.plaque(x - vu / 2, y - vu / 2, vu, vu, v.ok ? "#c9f0dd" : "#ffffff", { r: vu * 0.3, fil: 1.8 }).setDepth(44); this.img(`v-${v.k}-${v.n}`, x, y, (vu * 0.72) / 44).setDepth(45); if (v.k !== "sans" && v.k !== "avec") this.nombre(x + vu * 0.36, y + vu * 0.34, v.n, vu * 0.19, C.nuit).setDepth(46); if (v.ok) this.img("poincon", x - vu * 0.4, y - vu * 0.38, (vu * 0.42) / 60).setDepth(47); });
    const tx = W * 0.79, tw = Math.min(W * 0.4, h * 1.3); this.img("table", tx, base + 2, tw / 120, 0.5, 1).setDepth(40); this.tas = { x: tx, y: base - tw * 0.46 }; const mine = w.etagere.flatMap((b, i) => (b.etat === "posee" ? [{ b, i }] : [])), pu = Math.min(tw * 0.34, h * 0.36); mine.forEach(({ b, i }, k) => { const p = { x: tx + ((k % 3) - (Math.min(3, mine.length - Math.floor(k / 3) * 3) - 1) / 2) * pu, y: base - tw * 0.41 - pu * 0.42 - Math.floor(k / 3) * pu * 0.9 }; if (pick?.ote === i) this.halo(p.x, p.y, pu * 0.5, 48); this.img(`b-${b.teinte}${b.galbe}`, p.x, p.y, this.taille(b.taille, pu) / 60).setDepth(50 + k); this.touche(p.x - pu / 2, p.y - pu / 2, pu, pu, { ote: pick?.ote === i ? null : i }); });
    if (!mine.length) this.note(tx, base - tw * 0.56, this.mot("vide"), { size: this.big ? 14 : 11, max: tw }).setDepth(50); this.gens = this.rangee({ sous: (s) => (w.etablis[s.i]!.livre ? this.mot("livre") : `${w.etablis[s.i]!.pieces}/${w.places}`), fond: (s) => (w.etablis[s.i]!.livre ? C.jade : null) });
  }
  protected async tell(ev: AtelierEvent[], next: AtelierModel) {
    void next; const me = this.m.me;
    for (const e of ev) {
      const b = e.t !== undefined ? this.w.etagere[e.t] : null;
      if (e.k === "monte" && e.s === me && b) { const i = await this.vole(`b-${b.teinte}${b.galbe}`, this.etag[e.t!]!, this.tas, 1); this.sonne(this.tas.x, this.tas.y, 44); await this.wait(220); i.destroy(); }
      else if (e.k === "monte") { const g = this.gens.get(e.s!); if (g) this.sonne(g.x, g.y, 20); await this.wait(110); }
      if (e.k === "casse" && b) { const p = this.etag[e.t!]!, i = this.img(`c-${b.teinte}${b.galbe}`, p.x, p.y, 1).setDepth(860), z = i.scale; this.o.sound("casse"); await this.va(i, { scale: z * 1.7, angle: 9 }, 220); this.dit(p.x, p.y + 30, this.mot("felee")); await this.wait(620); i.destroy(); }
      if (e.k === "ote" && b) { const i = await this.vole(`b-${b.teinte}${b.galbe}`, this.tas, this.etag[e.t!]!, 0.9, 320); i.destroy(); }
      if (e.k === "livree") { if (e.s === me) await this.montre("client-joie", this.mot("livree"), { u: 1.1, c: C.jade }); else { const g = this.gens.get(e.s!); if (g) { await this.frappe(g.x, g.y, 0.6); this.dit(g.x, g.y - 26, this.mot("livre")); } await this.wait(200); } }
    }
    await this.wait(240);
  }
}
export { FELURE };
