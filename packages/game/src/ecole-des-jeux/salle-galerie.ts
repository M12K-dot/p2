import { ecole } from "@p2/pedagogy/client";
import { emblemeSvg } from "./emblemes";
import { G, boite, cadre, cercle, colonne, filigrane, frise, plein, pose, rayons, rond, rosace, svg, tailles, trait } from "./gravure";
import { SceneEcole, type Dessins, type Pt } from "./scene";
import type { SceneEvent, SceneModel } from "./types";

/** Le Jeu des Mensonges : une galerie de nuit, cinq tableaux. Les faux se fendent quand la vérité tombe. */
export class SceneMensonges extends SceneEcole {
  private get v() { return this.m.world as ecole.MensongesView; }
  protected override emblemes() { return ["loupe:or", "plume:or"]; }
  protected override dessins(): Dessins {
    const base = (c: string) => boite(1, 1, 108, 88, G.laiton) + cadre(3, 3, 104, 84, G.encre, { e: 9 }) + boite(13, 13, 84, 64, c) + trait("M13 13H97V77H13Z", G.encre, 1);
    return { tableau: svg(110, 90, base(G.papier)), fendu: svg(110, 90, base("#e9d3da") + trait("M52 13 46 28 58 38 44 52 56 62 50 77M46 28 30 32M58 38 76 34M44 52 26 56M56 62 74 66", G.prune, 2.4)), franc: svg(110, 90, base("#d3e6d8")), bougie: svg(26, 54, `<path d="M13 2C18 9 19 12 19 15A6 6 0 0 1 7 15C7 12 8 9 13 2Z" fill="${G.or}"/>` + boite(9, 22, 8, 18, G.craie) + plein("M4 40H22L18 46H8Z", G.laiton) + trait("M13 46V53", G.laiton, 3)) };
  }
  protected fond(w: number, h: number) {
    return svg(w, h, boite(0, 0, w, h, "#0c2622") + trait(Array.from({ length: Math.ceil((w + h) / 15) }, (_, i) => `M${i * 15} 0L${i * 15 - h} ${h}M${i * 15 - h} 0L${i * 15} ${h}`).join(""), "#173f38", 1)
      + [0.18, 0.5, 0.82].map((x) => rayons(w * x, h * 0.02, 8, h * 0.72, "#4a8272", { n: 15, w: 0.9, de: 0.95, a: 2.2, o: 0.55 })).join("") + frise(0, 1, w, 9, G.or, { o: 0.7, f: 22 }) + boite(0, h * 0.8, w, h * 0.2, "#071714") + trait(`M0 ${h * 0.8}H${w}M0 ${h * 0.815}H${w}`, G.or, 1) + Array.from({ length: 15 }, (_, i) => trait(`M${w * (i / 14)} ${h * 0.82}L${w * (0.5 + (i / 14 - 0.5) * 1.9)} ${h}`, "#1c4a42", 1)).join(""));
  }
  private place(i: number): Pt & { w: number } { const p = this.petit, w = Math.min(this.W * 0.285, this.H * 0.42); return i < 3 ? { x: this.W * (0.18 + i * 0.32), y: this.H * (p ? 0.24 : 0.25), w } : { x: this.W * (0.34 + (i - 3) * 0.32), y: this.H * 0.59, w }; }
  private tableau(i: number, key = "tableau", v = this.v, table = v.table) {
    const at = this.place(i), u = at.w / 110, t = table[i]!, all = [this.img(key, at.x, at.y, u)] as { setDepth(d: number): unknown }[];
    all.push(this.texte(at.x, at.y - 17 * u, t.left, 11 * u + (this.petit ? 1 : 0), G.encre, { w: 80 * u, lignes: 2, poids: 800 }), this.texte(at.x, at.y + 14 * u, t.dit, 11 * u + (this.petit ? 1 : 0), G.prune, { w: 80 * u, lignes: 2, poids: 800 })); return { at, u, all };
  }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit, pick = this.m.pick as { at?: number; liste?: boolean[]; dit?: boolean } | null;
    for (const x of [0.02, 0.98]) { const b = this.img("bougie", W * x, H * 0.66, p ? 0.8 : 1.4); this.flotte(b, 1.5, 900); }
    v.table.forEach((_, i) => {
      const { at, u } = this.tableau(i); const s = v.su[i]; if (s !== undefined) this.cartouche(at.x, at.y - 46 * u, this.mot(s ? "vrai" : "faux"), { size: p ? 11 : 15, bg: s ? G.or : G.prune, fg: s ? G.encre : G.craie });
      const said = v.temoins.filter((x) => (x as { at?: number }).at === i) as { s?: number; seat?: number; dit?: boolean }[]; said.slice(0, 4).forEach((x, k) => { const who = x.seat ?? x.s!, px = at.x - at.w * 0.38 + k * at.w * 0.25, py = at.y + 45 * u; this.portrait(this.siege(who), px, py, p ? 25 : 44); this.add.circle(px + (p ? 9 : 16), py + (p ? 9 : 16), p ? 5 : 8, x.dit ? 0xdcb653 : 0x8a1c45).setStrokeStyle(1, 0xeef5ee); });
      if (pick?.liste ? !pick.liste[i] : false) this.cartouche(at.x, at.y + 30 * u, this.mot("mensonge"), { size: p ? 11.5 : 16, bg: G.prune, fg: G.craie }); if (pick?.at === i) this.contour(at.x, at.y, at.w + 5, 90 * u + 5, G.or); this.touche(at.x - at.w / 2, at.y - 45 * u, at.w, 90 * u, { at: i });
    });
    if (v.combien !== null) this.cartouche(W / 2, H * 0.835, this.mot("combien").replace("#", `${v.combien}`), { size: p ? 11.5 : 16, bg: G.or, fg: G.encre });
    const rows = this.m.seats.length > 8 && p ? 8 : 12; this.rangee(this.m.seats, W * 0.04, W * 0.96, H * 0.925, H * 0.125, { max: rows, nom: false, valeur: (s) => `${v.score[s.i]}` });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const n = next.world as ecole.MensongesView, W = this.W, H = this.H, N = this.m.seats.length, seat = (i: number): Pt => ({ x: W * (0.04 + (0.92 * (i + 0.5)) / N), y: H * 0.9 });
    for (const e of ev.filter((x) => x.k === "verifie" || x.k === "temoigne").slice(0, 9)) { const at = this.place(e.t!), im = this.emb(e.k === "verifie" ? "loupe:or" : "plume:or", seat(e.s!).x, seat(e.s!).y, 26).setDepth(700); this.o.sound("carte"); await this.bouge(im, { x: at.x + ((e.s! * 29) % 40) - 20, y: at.y + 10 }, 240); im.destroy(); if (e.k === "temoigne") this.pop(at.x, at.y, `${this.siege(e.s!).me ? this.mot("toi") : this.siege(e.s!).short} : ${this.mot(e.x!)}`, e.x === "vrai" ? "gain" : "perte"); }
    const c = ev.find((e) => e.k === "certifie"); if (c) { this.o.sound("revele"); const at = this.place(c.t!); this.tampon(at.x, at.y, this.mot(c.x!), c.x === "vrai" ? G.vert : G.prune); await this.wait(900); }
    if (ev.some((e) => e.k === "revele") && n.dernier) {
      const w = ev.find((e) => e.k === "egare" || e.k === "demasque"); await this.regards(w ? [{ s: w.s!, h: w.k === "egare" ? "dur" : "doute" }] : [], 800);
      for (const [i, ok] of n.dernier.vrais.entries()) { const { at, all } = this.tableau(i, ok ? "franc" : "fendu", this.v, n.dernier.table); all.forEach((x) => x.setDepth(600)); this.o.sound(ok ? "carte" : "chute"); if (!ok) this.tremble(4); this.cartouche(at.x, at.y + at.w * 0.38, this.mot(ok ? "vrai" : "faux"), { size: this.petit ? 12 : 17, bg: ok ? G.or : G.prune, fg: ok ? G.encre : G.craie }).setDepth(610); await this.wait(340); }
      for (const e of ev) { if (e.k === "egare") this.pop(seat(e.s!).x, H * 0.82, `${this.mot("egare")} +${e.n}`, "gain"); if (e.k === "demasque") this.pop(seat(e.s!).x, H * 0.82, `${this.mot("demasque")} −${e.n}`, "perte"); if (e.k === "eclaire") this.pop(seat(e.s!).x, H * 0.86, `+${e.n}`, "gain"); } await this.wait(1200);
    } else await this.wait(450);
  }
}

/** La Roue des Contraintes : un cadran solaire de laiton. Il choisit des règles, jamais des points. */
export class SceneRoue extends SceneEcole {
  private get v() { return this.m.world as ecole.RoueView; }
  protected override emblemes() { return [...ecole.CONTRAINTES.map((c) => `${c}:or`), ...ecole.CONTRAINTES.map((c) => `${c}:encre`)]; }
  protected override dessins(): Dessins {
    const n = 8, seg = (i: number) => { const a = ((i - 0.5) / n) * Math.PI * 2 - Math.PI / 2, b = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2, p = (t: number, r: number) => `${(150 + Math.cos(t) * r).toFixed(1)} ${(150 + Math.sin(t) * r).toFixed(1)}`, m = (a + b) / 2; return plein(`M${p(a, 46)}L${p(a, 132)}A132 132 0 0 1 ${p(b, 132)}L${p(b, 46)}A46 46 0 0 0 ${p(a, 46)}Z`, i % 2 ? "#6d1737" : "#123832") + trait(`M${p(a, 46)}L${p(a, 132)}`, G.or, 1.6) + rayons(150 + Math.cos(m) * 95, 150 + Math.sin(m) * 95, 25, 33, i % 2 ? "#b04e70" : "#4a8272", { n: 30, w: 0.8 }) + pose(150 + Math.cos(m) * 95, 150 + Math.sin(m) * 95, pose(-18, -18, emblemeSvg(ecole.CONTRAINTES[i]!, G.or, i % 2 ? "#6d1737" : "#123832", G.rose).replace(/^<svg[^>]*>|<\/svg>$/g, ""), { s: 0.75 }), { r: (i / n) * 360 }); };
    return { roue: svg(300, 300, rond(150, 150, 148, G.laiton) + rosace(150, 150, 146, G.encre, { p: 48, k: 5, a: 0.04, w: 1 }) + rond(150, 150, 134, G.encre) + ecole.CONTRAINTES.map((_, i) => seg(i)).join("") + rond(150, 150, 46, G.laiton) + rosace(150, 150, 43, G.encre, { p: 12, k: 7, a: 0.3, w: 0.9 }) + cercle(150, 150, 133, G.or, 2)), aiguille: svg(40, 60, plein("M20 58 6 14A15 15 0 0 1 34 14Z", G.craie) + trait("M20 58 6 14A15 15 0 0 1 34 14ZM20 52V20", G.encre, 1.6) + rond(20, 14, 6, G.prune)) };
  }
  protected fond(w: number, h: number) { return svg(w, h, `<defs>${tailles("r1", "#4a1029", { a: 0, pas: 6, w: 1 })}</defs>${boite(0, 0, w, h, "#2c0a19")}${boite(0, 0, w, h, "url(#r1)")}` + rayons(w * 0.3, h * 0.44, h * 0.38, w, "#5c1a37", { n: 84, w: 1.2 }) + cadre(3, 3, w - 6, h - 6, "#8a4a63", { e: Math.min(11, w * 0.022) })); }
  private get c() { return { x: this.W * 0.29, y: this.H * 0.45, r: Math.min(this.W * 0.27, this.H * 0.41) }; }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit, c = this.c, pick = this.m.pick as { secteur?: number; effort?: number } | null, k = pick?.secteur ?? 0, at = ecole.CONTRAINTES.indexOf(v.tirage[k]!);
    this.img("roue", c.x, c.y, (c.r * 2) / 300).setAngle(-(at / 8) * 360); this.img("aiguille", c.x, c.y - c.r * 0.93, c.r / 150);
    v.tirage.forEach((x, i) => { const x0 = W * 0.6, y = H * (0.06 + i * 0.205), w = W * 0.37, h = H * 0.185, on = pick?.secteur === i; this.rect(x0, y, w, h, on ? G.or : "#4a1029"); if (!on) this.contour(x0 + w / 2, y + h / 2, w, h, "#8a4a63", 1.2); this.emb(`${x}:${on ? "encre" : "or"}`, x0 + h * 0.48, y + h / 2, h * 0.68); this.texte(x0 + h, y + h * 0.36, this.mot(`con-${x}`), p ? 12.5 : 19, on ? G.encre : G.craie, { ox: 0, w: w - h - 5, poids: 800 }); this.texte(x0 + h, y + h * 0.72, `×${v.facteur[i]!.toFixed(2).replace(/\.?0+$/, "").replace(".", this.mot("decimale"))}`, p ? 12 : 17, on ? G.encre : G.or, { ox: 0, poids: 900 }); this.touche(x0, y, w, h, { secteur: i }); });
    if (v.moi) { const y = H * 0.715, n = v.energieMax, gw = (W * 0.37) / n; for (let i = 0; i < n; i++) this.rect(W * 0.6 + i * gw, y, gw - 2, p ? 10 : 18, i < v.moi.energie ? G.or : "#4a1029"); this.texte(W * 0.6, y - (p ? 8 : 13), `${this.mot("energie")} ${v.moi.energie}`, p ? 11 : 15, G.craie, { ox: 0 }); }
    this.rangee(this.m.seats, W * 0.03, W * 0.97, H * 0.885, H * 0.14, { valeur: (s) => `${v.joueurs[s.i]!.score}`, nom: !p, max: p ? 8 : 12 }); this.cartouche(c.x, H * 0.045, v.sujet.topic || this.matiere(v.sujet.subject), { size: p ? 11 : 15, max: W * 0.52 });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const v = this.v, n = next.world as ecole.RoueView, W = this.W, H = this.H, c = this.c, N = Math.min(this.m.seats.length, this.petit ? 8 : 12), seat = (i: number): Pt => { const g = Math.min((W * 0.94) / N, H * 0.14 * 1.35); return { x: W / 2 + (i - (N - 1) / 2) * g, y: H * 0.86 }; };
    for (const e of ev.filter((x) => x.s !== undefined && x.s < N)) { const d = n.joueurs[e.s!]!.score - v.joueurs[e.s!]!.score; this.o.sound(d > 0 ? "juste" : "rate"); this.pop(seat(e.s!).x, seat(e.s!).y, d ? `${d > 0 ? "+" : ""}${d}` : this.mot("rate"), d > 0 ? "gain" : "perte"); await this.wait(150); } await this.wait(600);
    if (ev.some((e) => e.k === "tourne")) { const w = this.img("roue", c.x, c.y, (c.r * 2) / 300).setDepth(400), stop = ecole.CONTRAINTES.indexOf(n.tirage[0]!); this.img("aiguille", c.x, c.y - c.r * 0.93, c.r / 150).setDepth(410); this.o.sound("tour"); await this.bouge(w, { angle: -(720 + (stop / 8) * 360) }, 1500, "Cubic.easeOut"); this.o.sound("cloche"); await this.wait(250); }
  }
}

/** Les Enchères : la salle des ventes. Trois avantages sur leurs socles, une palette par joueur, un marteau. */
export class SceneEncheres extends SceneEcole {
  private get v() { return this.m.world as ecole.EncheresView; }
  protected override emblemes() { return [...ecole.LOTS.map((l) => `${l}:encre`), ...ecole.LOTS.map((l) => `${l}:or`), "marteau:or"]; }
  protected override dessins(): Dessins { return { socle: svg(120, 92, `<ellipse cx="60" cy="12" rx="52" ry="10" fill="${G.craie}" stroke="${G.encre}" stroke-width="1.300"/>` + plein("M14 14C20 24 26 28 28 40L26 80H94L92 40C94 28 100 24 106 14A52 10 0 0 1 14 14Z", G.papier2) + trait("M36 34V78M46 36V78M56 37V78M66 37V78M76 36V78M86 34V78", G.encre, 1) + boite(18, 78, 84, 13, G.papier2, { s: G.encre, sw: 1.2 })), cloche: svg(90, 90, rond(45, 45, 43, G.papier) + rosace(45, 45, 43, G.laiton, { p: 22, k: 5, a: 0.09, w: 0.8 }) + cercle(45, 45, 34, G.encre, 1.2)), palette: svg(48, 76, `<ellipse cx="24" cy="26" rx="22" ry="25" fill="${G.or}" stroke="${G.encre}" stroke-width="1.600"/><ellipse cx="24" cy="26" rx="18" ry="21" fill="none" stroke="${G.encre}" stroke-width=".8"/>` + boite(20, 50, 8, 25, G.laiton, { s: G.encre })) }; }
  protected fond(w: number, h: number) {
    const drape = Array.from({ length: Math.ceil(w / 26) + 1 }, (_, i) => trait(`M${i * 26} -4C${i * 26 + 7} ${h * 0.3} ${i * 26 - 6} ${h * 0.5} ${i * 26} ${h * 0.64}`, i % 2 ? "#7a1a3e" : "#59102d", 26)).join("");
    return svg(w, h, boite(0, 0, w, h, "#3c0b1f") + drape + trait(`M0 ${h * 0.05}${Array.from({ length: 6 }, (_, i) => `Q${(w * (i + 0.5)) / 6} ${h * 0.17} ${(w * (i + 1)) / 6} ${h * 0.05}`).join("")}`, G.or, 3) + trait(`M0 ${h * 0.03}${Array.from({ length: 6 }, (_, i) => `Q${(w * (i + 0.5)) / 6} ${h * 0.14} ${(w * (i + 1)) / 6} ${h * 0.03}`).join("")}`, "#8f6a1c", 7) + boite(0, h * 0.63, w, h * 0.37, "#0e2a26") + frise(0, h * 0.635, w, 10, G.or, { f: 24, w: 0.8 }) + trait(`M0 ${h * 0.63}H${w}`, G.or, 2) + Array.from({ length: 13 }, (_, i) => trait(`M${(w * i) / 12} ${h * 0.67}L${w * (0.5 + (i / 12 - 0.5) * 1.6)} ${h}`, "#1d4b43", 1)).join(""));
  }
  private place(t: number): Pt { return { x: this.W * (0.2 + t * 0.3), y: this.H * 0.34 }; }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit, r = Math.min(W * 0.1, H * 0.14), pick = this.m.pick as { offres?: number[]; niveau?: number } | null;
    v.lots.forEach((l, t) => { const at = this.place(t), sold = v.phase === "epreuve" ? v.ventes[t] : undefined; this.img("socle", at.x, H * 0.49, (r * 2.3) / 120, 0.5, 0); this.img("cloche", at.x, at.y, (r * 2) / 90); this.emb(`${l}:encre`, at.x, at.y, r * 1.05); this.cartouche(at.x, H * 0.49 + r * 1.02, this.mot(`lot-${l}`), { size: p ? 11.5 : 17, max: W * 0.27, bord: G.or, bg: G.encre, fg: G.craie });
      const bid = pick?.offres?.[t] ?? v.moi?.offres?.[t]; if (bid) this.cartouche(at.x, at.y + r * 1.02, `${bid}`, { size: p ? 14 : 20, bg: G.or, fg: G.encre }); if (sold) { if (sold.gagnant !== null) { this.portrait(this.siege(sold.gagnant), at.x + r * 0.85, at.y - r * 0.6, r * 1.15); this.cartouche(at.x, at.y + r * 1.02, `${sold.prix}`, { size: p ? 13 : 18 }); } else this.cartouche(at.x, at.y + r * 1.02, this.mot("invendu"), { size: p ? 11 : 15 }); } if (v.phase !== "epreuve") this.touche(at.x - r * 1.4, at.y - r * 1.2, r * 2.8, r * 3.6, { lot: t }); });
    if (v.phase === "surenchere") this.m.seats.forEach((s) => { const o = v.joueurs[s.i]!.offres; o?.forEach((x, t) => { if (x > 0 && !s.me) { const at = this.place(t), k = this.m.seats.filter((q) => !q.me && q.i < s.i && (v.joueurs[q.i]!.offres?.[t] ?? 0) > 0).length; if (k < 3) { this.portrait(s, at.x - r * 1.05 + k * r * 0.62, at.y - r * 1.05, r * 0.72); this.texte(at.x - r * 1.05 + k * r * 0.62, at.y - r * 0.58, `${x}`, p ? 11 : 15, G.or, { poids: 900 }); } } }); });
    this.rangee(this.m.seats, W * 0.03, W * 0.97, H * 0.8, Math.min(H * 0.17, W * 0.12), { valeur: (s) => `${v.joueurs[s.i]!.budget}` });
    this.m.seats.slice(0, 8).forEach((s, i, all) => { const g = Math.min((W * 0.94) / all.length, Math.min(H * 0.17, W * 0.12) * 1.35); this.texte(W / 2 + (i - (all.length - 1) / 2) * g, H * 0.965, `${v.joueurs[s.i]!.score} ${this.mot("pts")}`, p ? 10.5 : 15, G.or, { poids: 800, w: g }); });
    this.cartouche(W / 2, p ? 12 : 20, v.sujet.topic || this.matiere(v.sujet.subject), { size: p ? 11 : 15, max: W * 0.7 });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const v = this.v, n = next.world as ecole.EncheresView, W = this.W, H = this.H, N = this.m.seats.length, g = Math.min((W * 0.94) / N, Math.min(H * 0.17, W * 0.12) * 1.35), seat = (i: number): Pt => ({ x: W / 2 + (i - (N - 1) / 2) * g, y: H * 0.8 });
    if (ev.some((e) => e.k === "offres")) { this.o.sound("revele"); const all = this.m.seats.slice(0, 8).map((s) => { const at = seat(s.i), im = this.img("palette", at.x, at.y + 40, this.petit ? 0.8 : 1.3).setDepth(500); return this.bouge(im, { y: at.y - H * 0.12 }, 300, "Back.easeOut"); }); await Promise.all(all); await this.wait(500); return; }
    const sales = ev.filter((e) => e.k === "adjuge" || e.k === "invendu"); if (sales.length) {
      const top = sales.filter((e) => e.s !== undefined).sort((a, b) => (b.n ?? 0) - (a.n ?? 0))[0]; if (top) await this.regards([{ s: top.s!, h: "dur" }], 620);
      for (const e of sales) { const at = this.place(e.t!), h = this.emb("marteau:or", at.x + 34, at.y - 34, this.petit ? 40 : 72).setDepth(700).setAngle(-35); await this.bouge(h, { angle: 12 }, 190, "Quad.easeIn"); this.o.sound("marteau"); this.tremble(3); if (e.k === "adjuge") { this.tampon(at.x, at.y, `${this.siege(e.s!).me ? this.mot("toi") : this.siege(e.s!).short} · ${e.n}`, G.vert, this.petit ? 13 : 19); await this.coule(seat(e.s!), at, e.n ?? 5); } else this.tampon(at.x, at.y, this.mot("invendu"), G.encre, this.petit ? 12 : 17); h.destroy(); await this.wait(260); } await this.wait(600); return;
    }
    for (const s of this.m.seats) { const d = n.joueurs[s.i]!.score - v.joueurs[s.i]!.score; this.o.sound(d > 0 ? "juste" : "rate"); this.pop(seat(s.i).x, seat(s.i).y, d ? `${d > 0 ? "+" : ""}${d}` : this.mot("rate"), d > 0 ? "gain" : "perte"); await this.wait(170); } await this.wait(900);
  }
}

/** Le Match à handicap : une balance haute comme la salle. L'un partage les poids, l'autre choisit son plateau. */
export class SceneHandicap extends SceneEcole {
  private get v() { return this.m.world as ecole.HandicapView; }
  protected override nuit() { return false; } protected override equipes() { return true; }
  protected override emblemes() { return [...ecole.AVANTAGES.map((a) => `${a}:encre`), ...ecole.AVANTAGES.map((a) => `${a}:craie`)]; }
  protected override dessins(): Dessins { return { plateau: svg(150, 44, `<ellipse cx="75" cy="10" rx="72" ry="8" fill="${G.or}" stroke="${G.encre}" stroke-width="1.300"/>` + plein("M4 12C16 44 134 44 146 12A72 8 0 0 1 4 12Z", G.laiton) + frise(30, 22, 90, 9, G.encre, { w: 0.8 })), poids: svg(60, 60, plein("M14 14H46L56 56H4Z", G.papier) + trait("M14 14H46L56 56H4Z", G.encre, 1.6) + cercle(30, 9, 6, G.encre, 3)), "poids-v": svg(60, 60, plein("M14 14H46L56 56H4Z", G.vert) + trait("M14 14H46L56 56H4Z", G.encre, 1.6) + cercle(30, 9, 6, G.vert, 3)), "poids-p": svg(60, 60, plein("M14 14H46L56 56H4Z", G.prune) + trait("M14 14H46L56 56H4Z", G.encre, 1.6) + cercle(30, 9, 6, G.prune, 3)) }; }
  protected fond(w: number, h: number) { return svg(w, h, boite(0, 0, w, h, G.papier) + filigrane(w, h, G.mousse, 0.4) + colonne(w * 0.46, h * 0.2, w * 0.08, h * 0.62, G.papier2, G.encre) + rosace(w / 2, h * 0.2, h * 0.14, G.laiton, { p: 16, k: 7, a: 0.22, w: 0.9 }) + rond(w / 2, h * 0.2, h * 0.055, G.or) + cercle(w / 2, h * 0.2, h * 0.055, G.encre, 1.4) + boite(w * 0.38, h * 0.81, w * 0.24, h * 0.035, G.papier2, { s: G.encre, sw: 1.2 }) + boite(w * 0.35, h * 0.845, w * 0.3, h * 0.035, G.papier2, { s: G.encre, sw: 1.2 }) + cadre(3, 3, w - 6, h - 6, G.vert, { e: Math.min(11, w * 0.022) })); }
  private penche = 0;
  private plateau(c: number, tilt: number): Pt { return { x: this.W * (c ? 0.77 : 0.23), y: this.H * (0.5 + (c ? 1 : -1) * tilt) }; }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit, pick = this.m.pick as { coupe?: boolean[]; lot?: number } | null, lots = v.lots ?? (pick?.coupe ? [v.pose.filter((_, i) => pick.coupe![i]), v.pose.filter((_, i) => !pick.coupe![i])] : null);
    this.penche = Math.max(-0.07, Math.min(0.07, (v.total[1] - v.total[0]) / 500)); const a = this.plateau(0, this.penche), b = this.plateau(1, this.penche), hub = { x: W / 2, y: H * 0.2 };
    this.ligne([a.x, a.y - H * 0.29, hub.x, hub.y, b.x, b.y - H * 0.29], G.encre, p ? 5 : 9); this.ligne([a.x, a.y - H * 0.29, hub.x, hub.y, b.x, b.y - H * 0.29], G.or, p ? 2 : 4); const pw = Math.min(W * 0.4, H * 0.62);
    for (const [c, at] of [a, b].entries()) {
      this.ligne([at.x - pw * 0.47, at.y, at.x, at.y - H * 0.29, at.x + pw * 0.47, at.y], G.encre, 1.3); this.img("plateau", at.x, at.y, pw / 150, 0.5, 0.22);
      const own = v.phase === "match" || v.miens ? (v.mine === c ? v.miens : v.leurs) : lots?.[c], side = v.phase === "match" || v.miens ? c : -1; (own ?? []).forEach((x, i, all) => { const s = Math.min(pw / 3.4, pw * 0.92 / all.length), px = at.x + (i - (all.length - 1) / 2) * s * 1.02; this.img(side < 0 ? "poids" : side ? "poids-p" : "poids-v", px, at.y - s * 0.44, s / 60); this.emb(`${x}:${side < 0 ? "encre" : "craie"}`, px, at.y - s * 0.32, s * 0.46); });
      if (v.phase === "choix") this.touche(at.x - pw / 2, at.y - H * 0.24, pw, H * 0.34, { lot: c }); if (v.phase === "choix" && pick?.lot === c) this.contour(at.x, at.y - H * 0.06, pw + 6, H * 0.3, G.prune);
      const team = this.m.seats.filter((s) => s.team === c); this.rangee(team, c ? W * 0.55 : 10, c ? W - 10 : W * 0.45, H * 0.79, H * 0.2, { max: p ? 3 : 5 }); this.cartouche(at.x, H * 0.63, `${v.total[c as 0 | 1]} ${this.mot("points")}${v.elan[c as 0 | 1] ? `  +${v.elan[c as 0 | 1]}` : ""}`, { size: p ? 13 : 20, bg: v.mine === c ? G.or : G.papier, fg: G.encre, bord: G.encre });
    }
    if (v.phase === "partage" && !lots) v.pose.forEach((x, i) => { const s = Math.min(W * 0.1, H * 0.14), px = W / 2 + (i - (v.pose.length - 1) / 2) * s * 1.15; this.img("poids", px, H * 0.42, s / 60); this.emb(`${x}:encre`, px, H * 0.42 + s * 0.12, s * 0.46); });
    this.cartouche(W / 2, H * 0.06 + (p ? 3 : 0), v.sujet.topic || this.matiere(v.sujet.subject), { size: p ? 11 : 15, max: W * 0.7 });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const n = next.world as ecole.HandicapView, W = this.W, H = this.H, p = this.petit;
    for (const e of ev) {
      if (e.k === "elan") { const at = this.plateau(e.t!, this.penche); this.o.sound("juste"); this.pop(at.x, at.y, `${this.mot("elan")} +${e.n}`, "gain"); await this.wait(400); }
      if (e.k === "coupe" && n.lots) { this.o.sound("sceau"); await Promise.all(n.lots.flatMap((l, c) => l.map(async (x, i) => { const s = Math.min(W * 0.1, H * 0.14), at = this.plateau(c, this.penche), g = this.add.container(W / 2, H * 0.4, [this.img("poids", 0, 0, s / 60), this.emb(`${x}:encre`, 0, s * 0.12, s * 0.46)]).setDepth(600); await this.bouge(g, { x: at.x + (i - (l.length - 1) / 2) * s * 1.05, y: at.y - s * 0.45 }, 460, "Bounce.easeOut"); }))); await this.wait(500); }
      if (e.k === "prend") { this.o.sound("cloche"); const at = this.plateau(e.n!, this.penche); this.tampon(at.x, at.y - H * 0.1, this.mot(e.t ? "camp-1" : "camp-0"), e.t ? G.prune : G.vert, p ? 14 : 21); await this.wait(850); }
      if (e.k === "points") { const at = this.plateau(e.t!, this.penche); this.o.sound(e.n ? "juste" : "rate"); this.pop(at.x, at.y - 20, `+${e.n}`, e.n ? "gain" : "neutre"); await this.wait(520); }
      if (e.k === "manche") { this.o.sound("cloche"); this.tampon(this.plateau(e.t!, 0).x, H * 0.36, this.mot("manche"), e.t ? G.prune : G.vert); await this.wait(750); } if (e.k === "manche-nulle") { this.tampon(W / 2, H * 0.42, this.mot("nulle"), G.encre); await this.wait(650); }
    } await this.wait(250);
  }
}
