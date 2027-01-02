import type { royaume } from "@p2/pedagogy/client";
import { C, hex } from "./bois";
import { JETON, PARCHEMIN, SCEAU } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Le Contrat : deux pions sur leurs piles de jetons, et entre eux une feuille qui décide de tout. */
export class ContratScene extends RegleScene {
  private hommes = new Map<number, { img: Img; x: number; y: number; h: number }>(); private feuille = { x: 0, y: 0, w: 0, h: 0 };
  private get w() { return this.m.world as royaume.ContratView; }
  protected override enCamps() { return true; }
  protected lieu(): Lieu { return { ciel: C.lagune, bande: "#0fb3b0", sol: [C.ivoire, C.lagon], y: 0.74 }; }
  protected art(): Art { return { feuille: PARCHEMIN, sceau: SCEAU, j0: JETON[1]!, j1: JETON[4]! }; }
  private get cotes() { return Math.min(this.W * 0.17, 150); }
  /** Hauteur d'une pile : la plus haute touche presque le haut du décor. */
  private pile(n: number, max: number) { return Math.round((n / Math.max(14, max)) * ((this.H * 0.42) / this.ts(7, 11))); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, ph = Math.min(this.ts(104, 210), H * 0.34), fw = Math.min(W - this.cotes * 2 - 14, H * 0.9, 520), fh = fw * 0.7, sol = H * 0.93, max = Math.max(...w.pts); this.feuille = { x: W / 2, y: Math.min(H * 0.44, H - fh / 2 - 20), w: fw, h: fh };
    this.hommes.clear(); for (const [k, i] of [w.moi, w.lui].entries()) {
      if (i === null) continue; const s = this.m.seats[i]!, x = k ? W - this.cotes * 0.62 : this.cotes * 0.62, n = this.pile(w.pts[i]!, max), jw = ph * 0.62, step = this.ts(7, 11); this.ombrePied(x, sol + 4, jw * 1.2); for (let j = 0; j < n; j++) this.img(`j${s.team}`, x + ((j * 7) % 3) - 1, sol - j * step, jw / 80, 0.5, 0.62).setDepth(20 + j);
      const y = sol - n * step + (n ? step * 0.4 : 4), img = this.pion(s, x, y, ph).setDepth(120); if (k) img.setFlipX(true); this.hommes.set(i, { img, x, y, h: ph }); this.places.set(i, { x, y: y - ph * 1.05 });
      this.plaque(x, Math.min(H - 12, sol + this.ts(12, 20)), `${s.me ? this.m.words.you : s.short} ${w.pts[i]}`, { size: this.ts(11, 15), max: this.cotes * 1.2, bg: s.me ? C.citron : s.team ? C.brique : C.lagon }).setDepth(130);
    }
    const f = this.feuille; this.img("feuille", f.x, f.y, f.w / 220).setDepth(40); w.clauses.forEach((c, k) => this.ligne(c, k, w.clauses.length)); const pick = this.m.pick as { clause?: string; signe?: boolean } | null;
    if (w.phase === "proposer" && pick?.clause) this.ligne({ c: pick.clause as royaume.Clause, de: w.mine ?? 0, rayee: false }, 0, 1); if (w.phase === "signer" && pick) { if (pick.signe) this.img("sceau", f.x + f.w * 0.43, f.y + f.h * 0.4, this.ts(0.6, 1)).setDepth(60).setAlpha(0.6); else w.clauses.forEach((c, k) => { if (c.de !== w.mine) this.rature(k, w.clauses.length).setAlpha(0.6); }); }
    if (w.phase === "duel") { this.img("sceau", f.x + f.w * 0.43, f.y + f.h * 0.4, this.ts(0.62, 1.1)).setDepth(60); if (!w.clauses.length) this.text(f.x, f.y, "…", this.ts(22, 34)).setDepth(50); }
    // les autres tables, d'un coup d'œil
    const eux = w.tables.filter((t) => t.a !== w.moi && t.b !== w.moi).slice(0, this.big ? 5 : 3); eux.forEach((t, k) => { const x = W / 2 + (k - (eux.length - 1) / 2) * this.ts(74, 120), n = (i: number | null) => (i === null ? "" : `${this.m.seats[i]!.short.slice(0, 7)} ${w.pts[i]}`); this.plaque(x, H - this.ts(26, 40), n(t.a), { size: this.ts(8.5, 12), bg: this.m.seats[t.a]!.team ? C.brique : C.lagon, max: this.ts(72, 116) }); if (t.b !== null) this.plaque(x, H - this.ts(10, 16), n(t.b), { size: this.ts(8.5, 12), bg: this.m.seats[t.b]!.team ? C.brique : C.lagon, max: this.ts(72, 116) }); });
  }
  private yl(k: number, n: number) { return this.feuille.y + (k - (n - 1) / 2) * this.feuille.h * 0.32 - this.feuille.h * 0.01; }
  private ligne(c: { c: royaume.Clause; de: 0 | 1; rayee: boolean }, k: number, n: number) { const f = this.feuille, [t, x] = this.m.words.clauses[c.c]!, y = this.yl(k, n), w = f.w * 0.78, a = this.text(f.x, y - f.h * 0.07, t, this.ts(14, 24), c.de ? C.brique : C.lagon, { w }).setDepth(50), b = this.text(f.x, y + f.h * 0.075, x, this.ts(9.5, 15), C.encre, { w, weight: 600, lignes: 2 }).setDepth(50); if (c.rayee) this.rature(k, n); return [a, b]; }
  private rature(k: number, n: number) { const f = this.feuille, g = this.add.graphics().setDepth(55), y = this.yl(k, n); g.lineStyle(this.ts(4, 7), hex(C.cerise)).lineBetween(f.x - f.w * 0.36, y + 6, f.x + f.w * 0.36, y - 8); return g; }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const f = this.feuille, w = this.w, clauses = ev.filter((e) => e.k === "clause");
    for (const [k, e] of clauses.entries()) { const h = this.hommes.get(e.s!), de = (h?.x ?? 0) > this.W / 2 ? 1 : 0; this.o.sound("encre"); const l = this.ligne({ c: e.x as royaume.Clause, de: de as 0 | 1, rayee: false }, k, clauses.length); for (const x of l) { x.setAlpha(0); void this.move(x, { alpha: 1 }, 300); } if (h) void this.saut(h.img, { x: h.x, y: h.y }, 16, 300); await this.wait(800); }
    for (const e of ev) {
      if (e.k === "rature") { const k = w.clauses.findIndex((c) => c.c === e.x), h = this.hommes.get(e.s!); if (h) void this.saut(h.img, { x: h.x, y: h.y }, 18, 300); this.o.sound("encre"); if (k >= 0) this.rature(k, w.clauses.length); await this.wait(700); }
      if (e.k === "signe") { const i = this.img("sceau", f.x + f.w * 0.43, f.y + f.h * 0.4, this.ts(1.5, 2.6)).setDepth(60); this.o.sound("sceau"); await this.move(i, { scale: this.ts(0.62, 1.1) / this.res }, 200, "Quad.easeIn"); await this.wait(360); }
    }
    const marks = ev.filter((e) => e.k === "marque"); if (marks.length) { this.o.sound("piece"); for (const e of marks) { const h = this.hommes.get(e.s!); if (!h) continue; void this.saut(h.img, { x: h.x, y: h.y }, 26, 420); this.gain(h.x, h.y - h.h * 1.08, `+${e.n}`); } await this.wait(1050); }
    void next; await this.wait(150);
  }
}
