import type { ecole } from "@p2/pedagogy/client";
import { G, boite, cadre, cercle, colonne, filigrane, frise, hex, plein, rayons, rond, rosace, svg, tailles, trait } from "./gravure";
import { SceneEcole, type Dessins, type Pt } from "./scene";
import type { SceneEvent, SceneModel } from "./types";

/** Le Système des Dettes : le bureau des comptes. Un grand registre ouvert, trois titres de projet, un sablier par prêt. */
export class SceneDettes extends SceneEcole {
  private get v() { return this.m.world as ecole.DettesView; }
  protected override nuit() { return false; }
  protected override emblemes() { return ["sablier:prune", "sablier:encre", "registre:encre", "chance:vert"]; }
  protected override dessins(): Dessins {
    const t = [G.vert, G.laiton, G.prune];
    return { ...Object.fromEntries([0, 1, 2].map((k) => [`titre-${k}`, svg(120, 92, boite(1, 1, 118, 90, "#eef4ee", { s: t[k]!, sw: 1.4 }) + cadre(3, 3, 114, 86, t[k]!, { e: 7 }) + rosace(60, 47, 27, t[k]!, { p: 11 + k * 5, k: 6, a: 0.22, w: 0.7, o: 0.5 }) + Array.from({ length: k + 1 }, (_, i) => rond(60 + (i - k / 2) * 9, 15.5, 3, t[k]!)).join(""))])) };
  }
  protected fond(w: number, h: number) {
    const top = h * 0.56, L = w * 0.04;
    return svg(w, h, `<defs>${tailles("d1", "#8fb3a1", { a: 0, pas: 9, w: 0.7 })}</defs>${boite(0, 0, w, h, G.papier2)}${filigrane(w, h, G.mousse, 0.5)}`
      + plein(`M${L} ${top}Q${w * 0.27} ${top - h * 0.035} ${w / 2} ${top + h * 0.015}Q${w * 0.73} ${top - h * 0.035} ${w - L} ${top}V${h + 9}H${L}Z`, G.papier) + `<path d="M${L} ${top}Q${w * 0.27} ${top - h * 0.035} ${w / 2} ${top + h * 0.015}Q${w * 0.73} ${top - h * 0.035} ${w - L} ${top}V${h + 9}H${L}Z" fill="url(#d1)" stroke="${G.encre}" stroke-width="1.600"/>`
      + trait(`M${w / 2} ${top + h * 0.015}V${h}M${w / 2 - 3} ${top + h * 0.017}V${h}M${w / 2 + 3} ${top + h * 0.017}V${h}`, G.encre, 0.8));
  }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit, cw = Math.min(W * 0.3, H * 0.52), ch = cw * 0.767, pick = this.m.pick as { act?: string; projet?: number; pret?: number } | null;
    v.projets.forEach((x, k) => {
      const cx = W * (0.18 + k * 0.32), cy = H * 0.27, shut = k === 2 && v.moi?.tutelle; this.img(`titre-${k}`, cx, cy, cw / 120).setAlpha(shut ? 0.35 : 1);
      this.texte(cx, cy - ch * 0.12, this.matiere(x.subject), p ? 12 : 18, G.encre, { w: cw * 0.78, poids: 800 }); this.texte(cx, cy + ch * 0.1, `+${x.gain} %`, p ? 16 : 25, [G.vert, "#8a6413", G.prune][k]!, { poids: 900 }); this.texte(cx, cy + ch * 0.3, `−${x.perte} %`, p ? 11 : 15, G.encre);
      if (!shut) this.touche(cx - cw / 2, cy - ch / 2, cw, ch, { act: "projet", projet: k }); if (pick?.act === "projet" && pick.projet === k) this.contour(cx, cy, cw + 4, ch + 4, G.prune);
    });
    const y0 = H * 0.66, me = v.moi;
    if (me) {
      this.pile(W * 0.12, H * 0.93, me.bourse, { ton: "encre", w: p ? 34 : 58, par: 10, max: p ? 9 : 14 }); this.cartouche(W * 0.12, H * 0.94, `${me.bourse}`, { size: p ? 13 : 18, bg: G.or, fg: G.encre });
      me.prets.forEach((l, i) => { const x = W * (0.26 + i * 0.125), left = Math.max(0, l.echeance - v.round); this.emb(l.retard ? "sablier:prune" : "sablier:encre", x, H * 0.76, p ? 34 : 60); this.texte(x, H * 0.86, `${l.reste}`, p ? 14 : 20, l.retard ? G.prune : G.encre, { poids: 900 }); this.texte(x, H * 0.92, l.retard ? this.mot("retard") : `${left} ${this.mot(left > 1 ? "tours" : "tour")}`, p ? 10.5 : 14, l.retard ? G.prune : G.encre, { w: W * 0.12 }); if (!l.repris || l.retard) this.touche(x - W * 0.06, H * 0.68, W * 0.12, H * 0.3, { act: "mission", pret: i }); if (pick && pick.act !== "projet" && pick.pret === i) this.contour(x, H * 0.81, W * 0.115, H * 0.3, G.prune); });
      if (!me.prets.length) this.texte(W * 0.33, H * 0.8, this.mot("sans-dette"), p ? 12 : 17, G.encre, { w: W * 0.26 });
      if (me.tutelle) this.cartouche(W * 0.3, H * 0.62, this.mot("tutelle"), { size: p ? 11 : 15, bg: G.prune, fg: G.craie });
    }
    const list = [...this.m.seats].sort((a, b) => v.joueurs[b.i]!.bourse - v.joueurs[b.i]!.dette - v.joueurs[a.i]!.bourse + v.joueurs[a.i]!.dette).slice(0, 4), rh = (H - y0 - 4) / Math.max(4, list.length), x0 = W * 0.535;
    list.forEach((s, i) => { const j = v.joueurs[s.i]!, y = y0 + rh * (i + 0.3), net = j.bourse - j.dette, bw = W * 0.2; this.portrait(s, x0 + rh * 0.4, y, rh * 1.02); this.texte(x0 + rh * 0.95, y - rh * 0.17, s.me ? this.mot("toi") : s.short, p ? 10.5 : 14, s.me ? G.prune : G.encre, { ox: 0, w: W * 0.17 }); this.jauge(x0 + rh * 0.95, y + rh * 0.1, bw, p ? 5 : 8, net / v.objectif, net >= v.objectif ? G.laiton : G.vert); this.texte(x0 + rh * 0.95 + bw + 6, y + rh * 0.12, `${net}`, p ? 11 : 15, G.encre, { ox: 0, poids: 800 }); });
    this.texte(W * 0.935, y0 - H * 0.055, `${this.mot("objectif")} ${v.objectif}`, p ? 11 : 15, G.prune, { ox: 1, poids: 800 });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const W = this.W, H = this.H, n = next.world as ecole.DettesView, me = this.m.me, purse = { x: W * 0.12, y: H * 0.86 };
    if (me !== null) for (const e of ev.filter((x) => x.s === me)) {
      const c: Pt = { x: W * (0.18 + (e.t ?? 0) * 0.32), y: H * 0.27 };
      if (e.k === "emprunte") { await this.coule({ x: W * 0.5, y: H * 0.6 }, purse, e.n ?? 20); this.pop(purse.x + 20, purse.y - 30, `+${e.n}`); }
      if (e.k === "projet-reussi") { await this.coule(purse, c, 16, "encre"); this.o.sound("juste"); this.tampon(c.x, c.y, this.mot("reussi"), G.vert); await this.wait(320); await this.coule(c, purse, e.n ?? 10); this.pop(purse.x + 20, purse.y - 30, `+${e.n}`, "gain"); }
      if (e.k === "projet-rate") { await this.coule(purse, c, 16, "encre"); this.o.sound("rate"); this.tampon(c.x, c.y, this.mot("rate"), G.prune); this.pop(purse.x + 20, purse.y - 30, `−${e.n}`, "perte"); }
      if (e.k === "rembourse") { await this.coule(purse, { x: W * 0.3, y: H * 0.76 }, e.n ?? 10, "encre"); this.pop(W * 0.3, H * 0.76, `−${e.n}`); }
      if (e.k === "libre" || e.k === "renegocie" || e.k === "tutelle" || e.k === "refuse" || e.k === "mission") { this.o.sound(e.k === "libre" ? "cloche" : e.k === "tutelle" ? "chute" : "sceau"); this.tampon(W * 0.32, H * 0.78, this.mot(e.k), e.k === "libre" || e.k === "mission" || e.k === "renegocie" ? G.vert : G.prune); } await this.wait(360);
    }
    const best = n.joueurs.map((j, i) => ({ i, d: j.bourse - j.dette - this.v.joueurs[i]!.bourse + this.v.joueurs[i]!.dette })).filter((x) => x.i !== me).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2); best.forEach((x, k) => { if (x.d) this.pop(W * 0.72, H * (0.7 + k * 0.12), `${this.siege(x.i).short} ${x.d > 0 ? "+" : ""}${x.d}`, x.d > 0 ? "gain" : "perte"); }); await this.wait(900);
  }
}

/** Le Conseil des élèves : l'amphithéâtre. Les gradins sont le classement ; on y monte en défiant celui d'au-dessus. */
export class SceneConseil extends SceneEcole {
  private get v() { return this.m.world as ecole.ConseilView; }
  protected override emblemes() { return ["double:or", "audace:or", "treve:or", "solidaire:or", "etude:or", "couronne:or", "assaut:prune", "garde:vert"]; }
  protected override dessins(): Dessins { return { urne: svg(70, 60, `<path d="M8 18H62L56 58H14Z" fill="${G.laiton}" stroke="${G.encre}" stroke-width="1.200"/>` + boite(4, 10, 62, 10, G.or, { s: G.encre }) + boite(22, 13, 26, 3.4, G.encre) + rosace(35, 38, 11, G.encre, { p: 9, k: 4, a: 0.3, w: 0.8 })) }; }
  protected fond(w: number, h: number) {
    const rang = [0, 1, 2].map((r) => { const y = h * (0.36 + r * 0.25), hw = w * (0.17 + r * 0.155); return plein(`M${w / 2 - hw} ${y}H${w / 2 + hw}L${w / 2 + hw + w * 0.02} ${y + h * 0.27}H${w / 2 - hw - w * 0.02}Z`, ["#1f5a4d", "#184a40", "#123a33"][r]!) + trait(`M${w / 2 - hw} ${y}H${w / 2 + hw}`, G.or, 1.8) + Array.from({ length: 12 + r * 8 }, (_, i) => trait(`M${w / 2 - hw + 5 + (i * (hw * 2 - 10)) / (11 + r * 8)} ${y + h * 0.045}V${y + h * 0.25}`, "#0c2723", 0.9)).join(""); });
    return svg(w, h, boite(0, 0, w, h, G.nuit) + rayons(w / 2, h * 0.12, h * 0.1, w * 0.62, "#245a4f", { n: 72, w: 1 }) + rosace(w / 2, h * 0.12, h * 0.3, "#2f6a5e", { p: 28, k: 7, a: 0.14, w: 0.7 }) + [0.02, 0.9].map((x) => colonne(w * x, h * 0.05, w * 0.07, h, "#143f37", "#4b7d70")).join("") + rang.reverse().join("") + frise(0, h - 13, w, 11, G.or, { w: 0.7, o: 0.6, f: 24 }));
  }
  private get taille() { return Math.min(this.H * 0.225, this.W * 0.17); }
  /** Le médaillon se pose au-dessus de son gradin : le nom reste entier. */
  private place(r: number, n: number): Pt { const p = this.petit, rows = [[0, 1], [1, 3], [4, 8]], row = r === 0 ? 0 : r <= 3 ? 1 : 2, [from, len] = rows[row]!, count = Math.min(len!, Math.max(1, n - from!)), k = Math.min(len! - 1, r - from!); return { x: this.W * (0.5 + (k - (count - 1) / 2) * (row === 2 ? 0.72 / Math.max(3, count) : 0.19)), y: Math.min(this.H * (0.245 + row * 0.25), this.H * (0.36 + row * 0.25) - this.taille * (row ? 0.96 : 1.1) * 0.46 - (p ? 22 : 32)) }; }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, n = this.m.seats.length, p = this.petit, h = this.taille, pick = this.m.pick as { defi?: number; vote?: number; soutien?: number; garde?: boolean } | null, aimed = pick?.defi ?? pick?.vote ?? pick?.soutien;
    if (v.loi) { this.emb(`${v.loi}:or`, W * 0.13, H * 0.1, p ? 26 : 46); this.texte(W * 0.13, H * 0.2, this.mot(`loi-${v.loi}`), p ? 10.5 : 14, G.or, { w: W * 0.24 }); }
    this.cartouche(W * 0.86, H * 0.075, this.mot(`phase-${v.phase}`), { size: p ? 11 : 15, max: W * 0.26 });
    for (const s of this.m.seats) {
      const j = v.joueurs[s.i]!, at = this.place(j.rang, n), row = j.rang === 0 ? 1.1 : j.rang <= 3 ? 0.96 : Math.min(0.96, (W * 0.72) / Math.max(3, n - 4) / h * 1.1); this.portrait(s, at.x, at.y, h * row);
      this.cartouche(at.x, at.y + h * row * 0.46, `${j.prestige}`, { size: p ? 11 : 15, bg: s.me ? G.or : G.papier, fg: G.encre }); this.texte(at.x, at.y + h * row * 0.46 + (p ? 15 : 22), s.me ? this.mot("toi") : s.short, p ? 10.5 : 14, s.me ? G.or : G.craie, { w: W * (j.rang > 3 ? Math.min(0.16, 0.7 / Math.max(3, n - 4)) : 0.16) });
      if (j.rang === 0) this.emb("couronne:or", at.x, at.y - h * 0.62, p ? 20 : 36);
      if (v.phase === "vote" && v.candidats.includes(s.i)) { this.anneau(at.x, at.y, h * row * 0.45, h * row * 0.54, G.or, 3); if (!s.me) this.touche(at.x - h / 2, at.y - h / 2, h, h * 1.2, { vote: s.i }); }
      if (v.moi?.cibles.includes(s.i) && v.phase.startsWith("defi")) { this.emb("assaut:prune", at.x + h * 0.32, at.y - h * 0.35, p ? 18 : 30); this.touche(at.x - h / 2, at.y - h / 2, h, h * 1.2, { defi: s.i }); }
      if (v.phase === "pouvoir" && v.moi?.role === "conseil" && !s.me) this.touche(at.x - h / 2, at.y - h / 2, h, h * 1.2, { soutien: s.i });
      if (aimed === s.i) this.vise(at.x, at.y, h * 0.56);
    }
    if (v.phase === "vote" || v.phase === "motion") this.img("urne", W * 0.86, H * 0.23, p ? 0.75 : 1.4);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const n = this.m.seats.length, v = this.v, nv = next.world as ecole.ConseilView, at = (i: number) => this.place(v.joueurs[i]!.rang, n), W = this.W, H = this.H;
    for (const e of ev.filter((x) => x.k === "defi-rate").slice(0, 6)) { this.o.sound("rate"); this.pop(at(e.s!).x, at(e.s!).y, this.mot("rate"), "perte"); await this.wait(180); }
    for (const e of ev.filter((x) => x.k === "defie").slice(0, 6)) { this.o.sound("carte"); const a = at(e.s!), b = at(e.o!), im = this.emb("assaut:prune", a.x, a.y, 28).setDepth(700); await this.bouge(im, { x: b.x, y: b.y }, 260); im.destroy(); }
    const duel = ev.find((e) => (e.k === "renverse" || e.k === "resiste") && (e.s === this.m.me || e.o === this.m.me)) ?? ev.find((e) => e.k === "renverse" || e.k === "resiste"); if (duel) await this.regards([{ s: duel.s!, h: "dur" }, { s: duel.o!, h: "doute" }], 760);
    for (const e of ev) { if (e.k === "renverse") { this.o.sound("chute"); this.tampon(at(e.o!).x, at(e.o!).y, this.mot("renverse")); await this.wait(420); } if (e.k === "resiste") { this.o.sound("sceau"); this.tampon(at(e.s!).x, at(e.s!).y, this.mot("resiste"), G.vert); await this.wait(320); } if (e.k === "voix") { this.o.sound("carte"); this.pop(at(e.s!).x, at(e.s!).y, `${e.n} ${this.mot("voix")}`); await this.wait(380); } if (e.k === "elu") { this.o.sound("cloche"); this.tampon(at(e.s!).x, at(e.s!).y, this.mot("elu"), G.laiton); await this.wait(600); } if (e.k === "loi") { this.o.sound("marteau"); const im = this.emb(`${e.x}:or`, W / 2, H / 2, 40).setDepth(720); await this.bouge(im, { scale: im.scale * 3 }, 380, "Back.easeOut"); this.cartouche(W / 2, H * 0.78, this.mot(`loi-${e.x}`), { size: 17, bg: G.or, fg: G.encre }).setDepth(720); await this.wait(850); } if (e.k === "parjure") { this.tampon(W / 2, H * 0.6, this.mot("parjure")); await this.wait(500); } }
    const im = this.m.seats.filter((s) => v.joueurs[s.i]!.rang !== nv.joueurs[s.i]!.rang).map((s) => { const a = at(s.i), b = this.place(nv.joueurs[s.i]!.rang, n), x = this.portrait(s, a.x, a.y, Math.min(H * 0.22, W * 0.16)).setDepth(740); return this.bouge(x, { x: b.x, y: b.y }, 620); }); if (im.length) { this.o.sound("tour"); await Promise.all(im); }
    for (const s of this.m.seats) { const d = nv.joueurs[s.i]!.prestige - v.joueurs[s.i]!.prestige; if (d) { const b = this.place(nv.joueurs[s.i]!.rang, n); this.pop(b.x, b.y, `${d > 0 ? "+" : ""}${d}`, d > 0 ? "gain" : "perte"); } } await this.wait(750);
  }
}

/** La Révolution : le plan gravé du lycée. Quatre bastions aux coins, le Palais au centre, une bannière sur chaque prise. */
const BATIMENTS = [
  (c: string, t: string) => boite(6, 34, 88, 26, c, { s: t }) + [10, 26, 42, 58, 74].map((x) => plein(`M${x} 60V46a6 6 0 0 1 12 0V60Z`, t)).join("") + plein("M2 34 50 16 98 34Z", c) + trait("M2 34 50 16 98 34ZM18 34 50 22 82 34", t, 1.2),
  (c: string, t: string) => boite(12, 26, 76, 34, c, { s: t }) + [18, 32, 46, 60, 74].map((x) => boite(x, 31, 7, 24, t)).join("") + plein("M12 26Q50 0 88 26Z", c) + trait("M12 26Q50 0 88 26M50 13V4M30 26Q34 14 50 13 66 14 70 26", t, 1.3) + rond(50, 4, 3, t),
  (c: string, t: string) => plein("M4 60 14 40H86L96 60Z", c) + trait("M4 60 14 40H86L96 60ZM9 50H91M12 45H88M6 55H94", t, 1.2) + plein("M22 40V22H78V40Z", c) + trait("M22 40V22H78V40M22 22 50 10 78 22M36 40V22M50 40V22M64 40V22", t, 1.3),
  (c: string, t: string) => boite(30, 30, 40, 30, c, { s: t }) + plein("M26 30A24 24 0 0 1 74 30Z", c) + trait("M26 30A24 24 0 0 1 74 30ZM50 6V30M38 10 42 30M62 10 58 30", t, 1.3) + trait("M56 14 84 2", t, 5) + boite(44, 42, 12, 18, t) + boite(8, 44, 22, 16, c, { s: t }) + boite(70, 44, 22, 16, c, { s: t }),
  (c: string, t: string) => boite(14, 28, 72, 32, c, { s: t }) + plein("M14 28 24 6 34 28ZM66 28 76 6 86 28ZM38 28 50 0 62 28Z", c) + trait("M14 28 24 6 34 28M66 28 76 6 86 28M38 28 50 0 62 28", t, 1.4) + plein("M42 60V44a8 8 0 0 1 16 0V60Z", t) + [20, 30, 64, 74].map((x) => boite(x, 36, 6, 11, t)).join("") + trait("M14 52H42M58 52H86", t, 1),
];
export class SceneRevolution extends SceneEcole {
  private get v() { return this.m.world as ecole.RevolutionView; }
  protected override nuit() { return false; }
  protected override emblemes() { return ["soleil:prune", "vague:vert", "epine:or", "ordre:encre", "assaut:prune", "garde:vert", "soleil:craie", "vague:craie", "epine:encre"]; }
  private ton(b: number | null) { return b === null ? G.encre : [G.prune, G.vert, G.laiton][b]!; }
  protected override dessins(): Dessins { return Object.fromEntries(BATIMENTS.flatMap((f, i) => [["libre", G.papier, G.encre], ["0", "#f0d5dd", G.prune], ["1", "#cfe5d8", G.vert], ["2", "#f1e2b8", "#7a5a12"]].map(([k, c, t]) => [`bat-${i}-${k}`, svg(100, 64, f(c!, t!))]))); }
  protected fond(w: number, h: number) {
    const c = [[0.19, 0.26], [0.81, 0.26], [0.19, 0.72], [0.81, 0.72]].map(([x, y]) => [w * x!, h * y!] as const), m = [w / 2, h * 0.5] as const;
    return svg(w, h, boite(0, 0, w, h, G.papier) + filigrane(w, h, G.mousse, 0.45, 9) + cercle(m[0], m[1], h * 0.31, G.mousse, 1) + rosace(m[0], m[1], h * 0.3, G.mousse, { p: 24, k: 6, a: 0.1, w: 0.7 })
      + c.map(([x, y]) => trait(`M${x} ${y}Q${(x + m[0]) / 2} ${y} ${m[0]} ${m[1]}`, G.ombre, h * 0.05) + trait(`M${x} ${y}Q${(x + m[0]) / 2} ${y} ${m[0]} ${m[1]}`, G.papier, h * 0.034) + trait(`M${x} ${y}Q${(x + m[0]) / 2} ${y} ${m[0]} ${m[1]}`, G.encre, 0.8, { dash: "3 5" })).join("")
      + Array.from({ length: 15 }, (_, i) => { const x = (i * 137) % 100, y = (i * 61) % 100; return (Math.abs(x - 50) < 30 && Math.abs(y - 50) < 38) || (y > 34 && y < 48) || y > 84 || y < 6 ? "" : `<g transform="translate(${(w * x) / 100} ${(h * y) / 100})">${rond(0, 0, 5, G.papier2)}${trait("M-4 2a5 5 0 1 1 8 0M0 0V8M-2-2l2 2 3-3", G.vert, 0.8)}</g>`; }).join("") + trait(`M4 4H${w - 4}V${h - 4}H4Z`, G.encre, 1.4) + `<g transform="translate(${w / 2} ${h * 0.055})">${trait("M0-9V9M-9 0H9M-5-5 5 5M5-5-5 5", G.encre, 0.8)}</g>`);
  }
  private place(i: number): Pt { return [{ x: 0.19, y: 0.23 }, { x: 0.81, y: 0.23 }, { x: 0.19, y: 0.69 }, { x: 0.81, y: 0.69 }, { x: 0.5, y: 0.45 }].map((p) => ({ x: p.x * this.W, y: p.y * this.H }))[i]!; }
  private NOMS = ["soleil", "vague", "epine"]; private TONS = ["prune", "vert", "or"];
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit, pick = this.m.pick as { at?: number; banniere?: number } | null;
    if (v.choix) { v.effectifs.forEach((_, b) => { const n = v.effectifs.length, x = W * (0.5 + (b - (n - 1) / 2) * 0.29), w = Math.min(W * 0.24, H * 0.42); this.rect(x - w / 2, H * 0.1, w, H * 0.66, this.ton(b)); this.forme([x - w / 2, H * 0.76, x + w / 2, H * 0.76, x + w / 2, H * 0.88, x, H * 0.78, x - w / 2, H * 0.88], this.ton(b)); this.contour(x, H * 0.42, w - 14, H * 0.58, G.craie, 1.4); this.emb(["soleil:craie", "vague:craie", "epine:encre"][b]!, x, H * 0.36, w * 0.6); this.texte(x, H * 0.63, this.mot(`ban-${b}`), p ? 13 : 20, b === 2 ? G.encre : G.craie, { w: w - 18, poids: 800 }); this.touche(x - w / 2, H * 0.1, w, H * 0.78, { banniere: b }); if (pick?.banniere === b) this.vise(x, H * 0.36, w * 0.42, b === 2 ? G.encre : G.or); }); return; }
    v.lieux.forEach((l, i) => {
      const at = this.place(i), bw = Math.min(W * (i === 4 ? 0.27 : 0.25), H * (i === 4 ? 0.5 : 0.42)); if (l.ferme) this.add.circle(at.x, at.y, bw * 0.44, hex(G.papier)); this.img(`bat-${i}-${l.tenu ?? "libre"}`, at.x, at.y, bw / 100).setAlpha(l.ferme ? 0.55 : 1); if (l.tenu !== null) this.emb(`${this.NOMS[l.tenu]}:${this.TONS[l.tenu]}`, at.x + bw * 0.5, at.y - bw * 0.3, bw * 0.26);
      this.texte(at.x, at.y + bw * 0.4, this.mot(`lieu-${i}`), p ? 11.5 : 17, G.encre, { poids: 800, w: W * 0.32 }); this.jauge(at.x - bw * 0.42, at.y + bw * 0.4 + (p ? 9 : 14), bw * 0.84, p ? 6 : 10, l.pv / l.max, this.ton(l.tenu)); this.texte(at.x, at.y + bw * 0.4 + (p ? 23 : 36), l.ferme ? this.mot("ferme") : `${l.pv} · ${this.matiere(l.subject)}`, p ? 10.5 : 14, G.encre, { w: W * 0.32 });
      if (v.cible === i) { this.emb("ordre:encre", at.x - bw * 0.5, at.y - bw * 0.3, bw * 0.26); this.vise(at.x, at.y - bw * 0.04, bw * 0.4, G.encre); } if (!l.ferme) this.touche(at.x - bw / 2, at.y - bw * 0.4, bw, bw * 1.05, { at: i }); if (pick?.at === i) this.vise(at.x, at.y - bw * 0.04, bw * 0.46, G.prune);
      const mates = this.m.picks.filter((x) => (x.choice as { at?: number }).at === i); mates.slice(0, 4).forEach((x, k) => this.portrait(this.siege(x.seat), at.x - bw * 0.3 + k * bw * 0.22, at.y - bw * 0.36, bw * 0.26));
    });
    v.effectifs.forEach((n, b) => { const pow = v.joueurs.filter((j) => j.banniere === b).reduce((a, j) => a + j.pouvoir, 0), x = W * (0.5 + (b - (v.effectifs.length - 1) / 2) * 0.17); this.emb(`${this.NOMS[b]}:${this.TONS[b]}`, x - (p ? 14 : 24), H * 0.93, p ? 20 : 34); this.texte(x, H * 0.93, `${pow}`, p ? 14 : 20, this.ton(b), { ox: 0, poids: 900 }); if (v.ma === b) this.ligne([x - (p ? 25 : 42), H * 0.985, x + (p ? 26 : 40), H * 0.985], this.ton(b), 2.4); void n; });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const v = this.v, n = next.world as ecole.RevolutionView; if (v.choix) { this.o.sound("cloche"); for (const e of ev.filter((x) => x.k === "rejoint").slice(0, 10)) { const x = this.W * (0.5 + (e.t! - (v.effectifs.length - 1) / 2) * 0.29), im = this.portrait(this.siege(e.s!), this.W / 2, this.H + 30, 54).setDepth(600); void this.bouge(im, { x: x + ((e.s! * 23) % 40) - 20, y: this.H * (0.72 - (e.s! % 3) * 0.05) }, 420); await this.wait(170); } await this.wait(700); return; }
    // un raté reste à sa place : aucun assaut ne part. Il se montre d'abord, puis ceux qui ont réussi, avec leur nom
    for (const e of ev.filter((x) => x.k === "repousse").sort((a, b) => Number(b.s === this.m.me) - Number(a.s === this.m.me)).slice(0, 4)) { const x = this.W * (0.3 + ((e.s! * 37) % 40) / 100), im = this.portrait(this.siege(e.s!), x, this.H * 0.86, this.petit ? 34 : 58).setDepth(650); this.o.sound("rate"); this.pop(x, this.H * 0.86 - (this.petit ? 24 : 40), this.mot("rate"), "perte"); await this.wait(420); void this.bouge(im, { alpha: 0 }, 200).then(() => im.destroy()); }
    for (const e of ev.filter((x) => x.k === "attaque" || x.k === "defend").slice(0, 10)) { const b = this.place(e.t!), from = { x: this.W * (0.3 + ((e.s! * 37) % 40) / 100), y: this.H * 1.02 }, im = this.portrait(this.siege(e.s!), from.x, from.y, this.petit ? 34 : 58).setDepth(650); await this.bouge(im, { x: b.x, y: b.y }, 240, "Quad.easeIn"); this.o.sound("sceau"); this.tremble(3); this.pop(b.x + ((e.s! * 31) % 50) - 25, b.y, `${this.siege(e.s!).me ? this.mot("toi") : this.siege(e.s!).short} ${e.k === "defend" ? "+" : "−"}${e.n}`, e.k === "defend" ? "gain" : "neutre"); void this.bouge(im, { alpha: 0, y: b.y - 20 }, 200).then(() => im.destroy()); }
    for (const e of ev) { if (e.k === "synchro") { const b = this.place(e.t!); this.cartouche(b.x, b.y - 26, `${this.mot("ensemble")} ×${e.n}`, { size: 14, bg: G.or, fg: G.encre }).setDepth(800); await this.wait(420); } if (e.k === "contre-attaque") { this.o.sound("chute"); this.tremble(6); const b = this.place(e.t!); this.tampon(b.x, b.y, `−${e.n}`, G.encre); await this.wait(420); } if (e.k === "palais-ouvert") { this.o.sound("cloche"); this.tampon(this.W / 2, this.H * 0.45, this.mot("palais-ouvert"), G.laiton); await this.wait(800); } }
    for (const [i, l] of n.lieux.entries()) if (l.tenu !== v.lieux[i]!.tenu) { const b = this.place(i); this.eclat(this.ton(l.tenu)); this.o.sound(l.tenu === null ? "chute" : "cloche"); if (l.tenu !== null) { const im = this.emb(`${this.NOMS[l.tenu]}:${this.TONS[l.tenu]}`, b.x, b.y - 90, 60).setDepth(800); await this.bouge(im, { y: b.y - 10 }, 340, "Bounce.easeOut"); } else this.tampon(b.x, b.y, this.mot("perdu")); await this.wait(520); } await this.wait(500);
  }
}

