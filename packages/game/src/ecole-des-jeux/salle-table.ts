import type { ecole } from "@p2/pedagogy/client";
import { G, boite, cadre, colonne, filigrane, frise, pose, rayons, rond, rosace, sceau, svg, tailles, trait } from "./gravure";
import { SceneEcole, cartonSvg, type Dessins, type Pt } from "./scene";
import type { SceneEvent, SceneModel } from "./types";

/** La Table des Engagements : la grande table ronde, deux camps, deux enveloppes et la réserve au milieu. */
export class SceneTable extends SceneEcole {
  private get v() { return this.m.world as ecole.TableView; }
  protected override equipes() { return true; }
  protected override emblemes() { return ["indice:or", "treve:craie", "audace:or"]; }
  protected override dessins(): Dessins { return { enveloppe: svg(64, 46, boite(1, 1, 62, 44, G.papier, { r: 3, s: G.encre, sw: 1.4 }) + trait("M2 3 32 27 62 3M2 44 24 21M62 44 40 21", G.encre, 1.2) + pose(32, 24, sceau(G.prune, G.papier), { s: 0.2 }).replace("scale(0.2 0.2)", "translate(-9 -9) scale(0.18 0.18)")), coupe: svg(90, 40, `<path d="M4 6C10 44 80 44 86 6Z" fill="${G.laiton}"/><ellipse cx="45" cy="7" rx="42" ry="6.500" fill="${G.encre}" stroke="${G.or}" stroke-width="2.200"/>` + frise(16, 18, 58, 9, G.encre, { w: 0.9 })) }; }
  protected fond(w: number, h: number) {
    const rx = w * 0.47, ry = h * 0.3, cy = h * 0.66;
    return svg(w, h, `<defs>${tailles("t1", "#1d4d44", { a: 0, pas: 5, w: 1 })}</defs>${boite(0, 0, w, h, G.nuit)}${boite(0, 0, w, h * 0.42, "url(#t1)")}${rayons(w / 2, -20, 20, h * 0.62, "#2f6a5e", { n: 46, w: 1, de: 0.35, a: Math.PI - 0.35 })}`
      + [0.03, 0.17, 0.77, 0.91].map((x) => colonne(w * x, -8, w * 0.06, h * 0.44, "#16423a", "#5f8f80")).join("")
      + `<ellipse cx="${w / 2}" cy="${cy + h * 0.045}" rx="${rx}" ry="${ry}" fill="#061412"/><ellipse cx="${w / 2}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${G.nuit2}" stroke="${G.or}" stroke-width="2.200"/><g transform="translate(${w / 2} ${cy}) scale(1 ${ry / rx})">${rosace(0, 0, rx * 0.94, "#3d7a6c", { p: 36, k: 7, a: 0.09, w: 0.9 })}${rosace(0, 0, rx * 0.46, "#3d7a6c", { p: 16, k: 8, a: 0.24, w: 0.9 })}</g>` + trait(`M${w / 2} ${cy - ry * 0.95}V${cy - ry * 0.52}M${w / 2} ${cy + ry * 0.52}V${cy + ry * 0.95}`, G.or, 1.2));
  }
  private place(c: number): Pt { return { x: this.W * (c ? 0.79 : 0.21), y: this.H * 0.68 }; }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit;
    for (const c of [0, 1]) {
      const at = this.place(c), camp = v.camps[c]!, team = this.m.seats.filter((s) => s.team === c), mine = v.mine === c, half = W * 0.44;
      this.rangee(team, c ? W - half - 4 : 4, c ? W - 4 : half + 4, H * (p ? 0.23 : 0.21), Math.min(H * 0.27, p ? 68 : 150), { max: p ? 3 : 5 });
      const k = Math.min(3, Math.ceil(camp.bourse / 90)); for (let i = 0; i < k; i++) this.pile(at.x + (i - (k - 1) / 2) * (p ? 30 : 56), at.y + H * 0.1 + (i % 2) * 5, Math.min(90, camp.bourse - i * 90), { ton: c ? "prune" : "vert", w: p ? 28 : 52, par: 10, max: 9 });
      this.cartouche(at.x, at.y + H * 0.17, `${camp.bourse}`, { size: p ? 15 : 22, bg: mine ? G.or : G.papier, fg: G.encre });
      if (camp.offre) { this.img("enveloppe", W / 2 + (c ? 1 : -1) * W * 0.12, H * 0.58, p ? 0.7 : 1.2).setAngle(c ? 5 : -5); this.cartouche(W / 2 + (c ? 1 : -1) * W * 0.12, H * 0.58 + (p ? 24 : 42), `${camp.offre.mise} · ${this.mot("niveau")} ${camp.offre.niveau}`, { size: p ? 11 : 15 }); }
    }
    this.img("coupe", W / 2, H * 0.82, p ? 0.75 : 1.3); if (v.reserve) this.cartouche(W / 2, H * 0.82 - (p ? 20 : 34), `${this.mot("reserve")} ${v.reserve}`, { size: p ? 11 : 15, bg: G.or, fg: G.encre });
    const pick = this.m.pick as { mise?: number; niveau?: number } | null;
    if (v.phase === "engager" && pick?.mise && v.mine !== null) { const at = this.place(v.mine), x = W / 2 + (v.mine ? 1 : -1) * W * 0.11; this.pile(x, H * 0.66, pick.mise, { ton: "or", w: p ? 26 : 44, par: 10, max: 9 }); this.ligne([at.x, at.y, x, H * 0.66], G.or, 1, 0.5); }
    this.cartouche(W / 2, p ? 13 : 24, this.v.sujet.topic || this.matiere(v.sujet.subject), { size: p ? 11 : 15, max: W * 0.8 });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const W = this.W, H = this.H, n = next.world as ecole.TableView, last = n.passe.at(-1), engage = ev.filter((e) => e.k === "engage");
    if (engage.length) {
      const e = [0, 1].map((c) => this.img("enveloppe", c ? W + 60 : -60, H * 0.58, this.petit ? 0.9 : 1.5).setDepth(600)); this.o.sound("carte"); await Promise.all(e.map((x, c) => this.bouge(x, { x: W / 2 + (c ? 1 : -1) * W * 0.13, angle: c ? 6 : -6 }, 420)));
      await this.regards([0, 1].flatMap((c) => { const s = this.m.seats.find((x) => x.team === c && x.me) ?? this.m.seats.find((x) => x.team === c); return s ? [{ s: s.i, h: c ? "dur" as const : "calme" as const }] : []; }), 760);
      this.o.sound("revele"); for (const x of engage) { const px = W / 2 + (x.t ? 1 : -1) * W * 0.13; this.pop(px, H * 0.5, `${x.n} · ${this.mot("niveau")} ${x.x}`); } await this.wait(1000); return;
    }
    if (!last) { await this.wait(500); return; }
    for (const c of [0, 1]) { const at = this.place(c), g = last.gestes[c]!; this.cartouche(at.x, at.y - H * 0.1, this.mot(g), { size: this.petit ? 13 : 18, bg: g === "relancer" ? G.or : G.papier, fg: G.encre }).setDepth(600); } this.o.sound("carte"); await this.wait(620);
    for (const c of [0, 1]) if (last.gestes[c] !== "retirer") { this.tampon(this.place(c).x, H * 0.5, this.mot(last.ok[c] ? "reussi" : "rate"), last.ok[c] ? G.vert : G.prune); this.o.sound(last.ok[c] ? "juste" : "rate"); await this.wait(420); }
    const d = [0, 1].map((c) => n.camps[c]!.bourse - this.v.camps[c]!.bourse), cup = { x: W / 2, y: H * 0.8 };
    for (const c of [0, 1]) if (d[c]! < 0) await this.coule(this.place(c), d[1 - c]! > 0 ? this.place(1 - c) : cup, -d[c]!, c ? "prune" : "vert");
    for (const c of [0, 1]) if (d[c]) { if (d[c]! > 0 && d[1 - c]! >= 0) await this.coule(cup, this.place(c), d[c]!); this.pop(this.place(c).x, this.place(c).y, `${d[c]! > 0 ? "+" : ""}${d[c]}`, d[c]! > 0 ? "gain" : "perte"); }
    for (const e of ev) if (e.k === "reserve") this.pop(cup.x, cup.y, `${this.mot("reserve")} ${e.n}`); await this.wait(950);
  }
}

/** Le Bluff : le Salon des Regards. Chacun derrière son pupitre, une carte devant lui, un faisceau au-dessus. */
export class SceneBluff extends SceneEcole {
  private get v() { return this.m.world as ecole.BluffView; }
  protected override emblemes() { return ["voile:or", "loupe:or"]; }
  protected override dessins(): Dessins { return { pupitre: svg(80, 46, `<path d="M8 4H72L80 14H0Z" fill="${G.laiton}"/><path d="M4 14H76L70 46H10Z" fill="#1b4a41" stroke="${G.or}" stroke-width="1.200"/>` + rosace(40, 30, 12, G.or, { p: 10, k: 4, a: 0.3, w: 0.8 })), carton: cartonSvg(46, 58, G.encre), dos: cartonSvg(46, 58, G.prune, { dos: true }) }; }
  protected fond(w: number, h: number) {
    const rideau = (x: number, s: number) => Array.from({ length: 9 }, (_, i) => trait(`M${x + s * i * w * 0.022} -4C${x + s * (i * w * 0.022 + 8)} ${h * 0.3} ${x + s * (i * w * 0.018 - 6)} ${h * 0.6} ${x + s * i * w * 0.02} ${h}`, i % 2 ? "#6e1636" : "#4a0e27", w * 0.022)).join("");
    return svg(w, h, `<defs>${tailles("b1", "#1a4a41", { a: 90, pas: 7, w: 1 })}</defs>${boite(0, 0, w, h, "#07130f")}${boite(0, h * 0.7, w, h * 0.3, "url(#b1)")}` + [0.2, 0.4, 0.6, 0.8].map((x) => rayons(w * x, -30, 30, h * 0.86, "#33695d", { n: 11, w: 1.1, de: 1.32, a: 1.82 })).join("") + frise(0, h * 0.68, w, 10, G.or, { o: 0.5, f: 26 }) + rideau(-4, 1) + rideau(w + 4, -1) + rosace(w / 2, 4, w * 0.13, "#7b2a48", { p: 20, k: 6, a: 0.2, w: 0.8 }));
  }
  private spots(): Map<number, Pt> { const n = this.v.cartes.length, rows = n > 4 && this.petit ? 2 : 1, out = new Map<number, Pt>(), per = Math.ceil(n / rows); this.v.cartes.forEach((_, i) => { const r = Math.floor(i / per), k = i % per, len = Math.min(per, n - r * per); out.set(i, { x: this.W * (0.5 + (k - (len - 1) / 2) * (0.84 / per)), y: this.H * (rows === 2 ? 0.26 + r * 0.44 : 0.46) }); }); return out; }
  protected draw() {
    const v = this.v, at = this.spots(), n = v.cartes.length, dense = n > 4 && this.petit, h = Math.min(this.H * (dense ? 0.24 : 0.36), this.W * 0.84 / Math.ceil(n / (dense ? 2 : 1)) * 1.1), pick = this.m.pick as { cible?: number; avis?: number[]; dit?: boolean } | null;
    for (const [i, p] of at) {
      const s = this.siege(i), c = v.cartes[i]!, big = h / 100; this.portrait(s, p.x, p.y, h); this.img("pupitre", p.x, p.y + h * 0.62, big * 0.95);
      const known = v.moi?.su[i]; this.img(c.dit === null ? "dos" : "carton", p.x, p.y + h * 0.7, big * 0.72);
      if (c.dit !== null) { this.texte(p.x, p.y + h * 0.63, this.mot(c.dit ? "vrai" : "faux"), 11 * big + 2, c.dit ? G.vert : G.prune, { poids: 900, w: 30 * big }); this.texte(p.x, p.y + h * 0.77, `${c.mise}`, 12 * big + 2, G.encre); }
      if (known !== undefined) this.cartouche(p.x + h * 0.3, p.y - h * 0.34, this.mot(known === c.dit ? "franc" : "menteur"), { size: 11, bg: known === c.dit ? G.or : G.prune, fg: known === c.dit ? G.encre : G.craie });
      this.texte(p.x, p.y + h * 1.0, s.me ? this.mot("toi") : s.short, this.petit ? 11 : 14, s.me ? G.or : G.craie, { w: this.W * 0.84 / n * (dense ? 2 : 1) }); this.cartouche(p.x, p.y - h * 0.58, `${v.bourses[i]}`, { size: this.petit ? 11 : 14, bg: s.me ? G.or : G.papier, fg: G.encre });
      if (v.phase !== "annonce" && !s.me) this.touche(p.x - h * 0.45, p.y - h * 0.6, h * 0.9, h * 1.7, { cible: i });
      if (pick?.cible === i) this.vise(p.x, p.y, h * 0.54); const a = pick?.avis?.[i]; if (a === 0 || a === 1) this.cartouche(p.x, p.y + h * 0.42, this.mot(a ? "crois" : "accuse"), { size: this.petit ? 11 : 14, bg: a ? G.or : G.prune, fg: a ? G.encre : G.craie }).setDepth(400);
    }
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const at = this.spots(), n = next.world as ecole.BluffView, of = (i: number) => at.get(i)!;
    if (ev.some((e) => e.k === "annonce")) { for (const e of ev) if (e.k === "annonce") { this.o.sound("carte"); this.pop(of(e.s!).x, of(e.s!).y, `${this.mot(e.x!)} · ${e.n}`); await this.wait(230); } await this.wait(700); return; }
    if (ev.some((e) => e.k === "interroge")) { for (const e of ev) if (e.k === "interroge") { const l = this.ligne([of(e.s!).x, of(e.s!).y, of(e.o!).x, of(e.o!).y], G.or, 1.6, 0.75).setDepth(500); const im = this.emb("loupe:or", of(e.s!).x, of(e.s!).y, 28).setDepth(600); await this.bouge(im, { x: of(e.o!).x, y: of(e.o!).y }, 300); im.destroy(); l.setAlpha(0.35); } const d = ev.find((e) => e.k === "decouvre"); if (d) { this.o.sound("revele"); this.tampon(of(d.o!).x, of(d.o!).y, this.mot(d.x!), d.x === "vrai" ? G.vert : G.prune); } await this.wait(900); return; }
    const liars = n.dernier.filter((d) => d.dit !== d.vrai).map((d) => d.seat); await this.regards([...liars.slice(0, 2).map((s) => ({ s, h: "doute" as const })), ...(liars.length < 2 && this.m.me !== null ? [{ s: this.m.me, h: "dur" as const }] : [])], 900);
    this.o.sound("revele"); for (const d of n.dernier) this.tampon(of(d.seat).x, of(d.seat).y + 16, this.mot(d.vrai ? "vrai" : "faux"), d.vrai ? G.vert : G.prune, this.petit ? 14 : 20); await this.wait(850);
    for (const e of ev.filter((x) => ["perce", "accuse-a-tort", "trompe"].includes(x.k)).slice(0, 7)) await this.coule(e.k === "perce" ? of(e.o!) : of(e.s!), e.k === "perce" ? of(e.s!) : of(e.o!), e.n ?? 0);
    for (const [i, p] of at) { const d = n.bourses[i]! - this.v.bourses[i]!; if (d) this.pop(p.x, p.y, `${d > 0 ? "+" : ""}${d}`, d > 0 ? "gain" : "perte"); } await this.wait(1000);
  }
}

/** La Main Secrète : un plateau de marbre clair, cinq cartes communes, deux cartes à soi. */
export class SceneMain extends SceneEcole {
  private get v() { return this.m.world as ecole.MainView; }
  protected override nuit() { return false; }
  protected override emblemes() { return ["registre:prune"]; }
  private teinte(f: number) { return [G.vert, G.prune, G.laiton, "#35505a"][f % 4]!; }
  protected override dessins(): Dessins {
    const signe = [rosace, (x: number, y: number, r: number, c: string) => trait(`M${x - r} ${y}q${r / 2} ${-r} ${r} 0t${r} 0M${x - r} ${y + r * 0.5}q${r / 2} ${-r} ${r} 0t${r} 0M${x - r} ${y - r * 0.5}q${r / 2} ${-r} ${r} 0t${r} 0`, c, 2), (x: number, y: number, r: number, c: string) => rayons(x, y, r * 0.35, r, c, { n: 16, w: 2 }), (x: number, y: number, r: number, c: string) => trait(`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}ZM${x} ${y - r * 0.55}L${x + r * 0.55} ${y}L${x} ${y + r * 0.55}L${x - r * 0.55} ${y}Z`, c, 1.8)];
    return { ...Object.fromEntries([0, 1, 2, 3].map((f) => [`fam-${f}`, cartonSvg(60, 84, this.teinte(f)).replace("</svg>", (f === 0 ? rosace(30, 51, 13, this.teinte(0), { p: 9, k: 5, a: 0.3, w: 1 }) : signe[f]!(30, 51, 10, this.teinte(f))) + "</svg>")])), dos: cartonSvg(60, 84, G.encre, { dos: true }) };
  }
  protected fond(w: number, h: number) { return svg(w, h, boite(0, 0, w, h, G.papier) + filigrane(w, h, G.mousse, 0.4) + `<ellipse cx="${w / 2}" cy="${h * 0.47}" rx="${w * 0.46}" ry="${h * 0.24}" fill="${G.papier2}" stroke="${G.encre}" stroke-width="1.500"/>` + `<g transform="translate(${w / 2} ${h * 0.47}) scale(1 ${(h * 0.24) / (w * 0.46)})">${rosace(0, 0, w * 0.44, G.mousse, { p: 40, k: 6, a: 0.08, w: 0.8 })}</g>` + cadre(4, 4, w - 8, h - 8, G.vert, { e: Math.min(12, w * 0.022) })); }
  private carte(x: number, y: number, h: number, c: ecole.CarteMain | null, scelle = 0) {
    const u = h / 84, all = [this.img(c ? `fam-${c.f}` : "dos", x, y, u)] as { setDepth(n: number): unknown }[];
    if (c) { all.push(this.texte(x, y - h * 0.2, `${c.v}`, 34 * u, this.teinte(c.f), { poids: 900 })); all.push(this.texte(x, y + h * 0.345, this.matiere(this.v.familles[c.f]?.subject ?? ""), Math.max(8, 9 * u), G.encre, { w: 56 * u })); }
    if (scelle) all.push(this.img(scelle > 0 ? "jeton-prune" : "jeton-encre", x + h * 0.27, y - h * 0.4, u * 0.62)); return all;
  }
  protected draw() {
    const v = this.v, W = this.W, H = this.H, p = this.petit, others = this.m.seats.filter((s) => !s.me), ch = Math.min(H * 0.27, W * 0.17);
    this.rangee(others, 14, W - 14, H * 0.155, Math.min(H * 0.21, 110), { max: p ? 5 : 7, valeur: (s) => (v.joueurs[s.i]!.couche ? this.mot("couche") : `${v.bourses[s.i]}`) });
    v.communes.forEach((c, i) => this.carte(W / 2 + (i - (v.communes.length - 1) / 2) * ch * 0.82, H * 0.47, ch, c));
    this.cartouche(W / 2, H * 0.47 + ch * 0.66, `${this.mot("pot")} ${v.pot}`, { size: p ? 13 : 18, bg: G.or, fg: G.encre });
    if (v.moi) {
      const mh = Math.min(H * 0.33, W * 0.2), pick = this.m.pick as { carte?: number; geste?: string } | null; v.moi.cartes.forEach((c, i) => { const x = W / 2 + (i ? 1 : -1) * mh * 0.44, y = H * 0.83 - (pick?.carte === i && pick.geste !== "coucher" ? 8 : 0); this.carte(x, y, mh, c, v.moi!.scelle[i]); if (!v.moi!.scelle[i]) this.touche(x - mh * 0.36, y - mh / 2, mh * 0.72, mh, { carte: i }); if (pick?.carte === i && pick.geste !== "coucher") this.contour(x, y, mh * 0.78, mh * 1.07, G.prune); });
      this.cartouche(W / 2 + mh * 1.05, H * 0.8, this.mot(`fig-${v.moi.figure}`), { size: p ? 12 : 17, ox: 0, bg: G.prune, fg: G.craie, max: W / 2 - mh * 1.05 - 14 }); this.texte(W / 2 + mh * 1.05 + 2, H * 0.8 + (p ? 20 : 30), `${v.moi.total} ${this.mot("points")}`, p ? 12 : 16, G.encre, { ox: 0 });
      this.pile(W / 2 - mh * 1.35, H * 0.93, v.bourses[this.m.me!]!, { ton: "encre", w: p ? 34 : 54, par: 10, max: 10 }); this.cartouche(W / 2 - mh * 1.35, H * 0.93 + 3, `${v.bourses[this.m.me!]}`, { size: p ? 12 : 16, bg: G.or, fg: G.encre });
    }
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const W = this.W, H = this.H, n = next.world as ecole.MainView, others = this.m.seats.filter((s) => !s.me), where = (i: number): Pt => { if (i === this.m.me) return { x: W / 2, y: H * 0.8 }; const k = others.findIndex((s) => s.i === i), len = Math.min(others.length, this.petit ? 5 : 7); return { x: W / 2 + (Math.min(k, len - 1) - (len - 1) / 2) * ((W - 28) / len) * 0.9, y: H * 0.18 }; };
    for (const e of ev) { if (e.k === "couche") { this.pop(where(e.s!).x, where(e.s!).y + 20, this.mot("couche")); this.o.sound("carte"); await this.wait(220); } if (e.k === "scelle" || e.k === "sceau-rate") { this.o.sound(e.k === "scelle" ? "sceau" : "rate"); const p = where(e.s!), j = this.img(e.k === "scelle" ? "jeton-prune" : "jeton-encre", p.x, p.y, 1).setDepth(700).setScale(0.1); await this.bouge(j, { scale: 1.1 / this.res }, 170, "Back.easeOut"); await this.wait(110); } }
    const a = n.abat && ev.some((e) => e.k === "abattage" || e.k === "emporte") ? n.abat : null;
    if (a) {
      const show = a.mains.flatMap((x, i) => (x.cartes ? [i] : [])); await this.regards(show.slice(0, 2).map((s, k) => ({ s, h: k ? "dur" as const : "calme" as const })), 850); this.o.sound("revele");
      this.rect(0, 0, W, H, G.papier, 0.95).setDepth(600); const row = Math.min(H / (show.length + 0.6), H * 0.3); let k = 0;
      for (const i of show) { const x = a.mains[i]!, y = row * (k + 0.75), s = this.siege(i); this.portrait(s, W * 0.1, y, row * 0.86).setDepth(610); x.cartes!.forEach((c, j) => this.carte(W * 0.24 + j * row * 0.66, y, row * 0.86, c, x.scelle[j]).forEach((o) => o.setDepth(611 + j))); this.texte(W * 0.24 + row * 1.5, y - row * 0.14, this.mot(`fig-${x.figure}`), this.petit ? 13 : 19, G.encre, { ox: 0, poids: 800, w: W * 0.36 }).setDepth(620); this.texte(W * 0.24 + row * 1.5, y + row * 0.2, `${x.total} ${this.mot("points")}`, this.petit ? 12 : 16, G.encre, { ox: 0 }).setDepth(620); k++; await this.wait(430); }
      for (const [q, i] of show.entries()) if (a.mains[i]!.gain > 0) this.cartouche(W * 0.88, row * (q + 0.75), `+${a.mains[i]!.gain}`, { size: this.petit ? 16 : 22, bg: G.or, fg: G.encre }).setDepth(630); this.o.sound("jeton"); await this.wait(1300); return;
    }
    if (ev.some((e) => e.k === "decouvre")) { this.o.sound("revele"); } const w = ev.find((e) => e.k === "emporte"); if (w) { await this.coule({ x: W / 2, y: H * 0.5 }, where(w.s!), w.n ?? 10); this.pop(where(w.s!).x, where(w.s!).y, `+${w.n}`, "gain"); } await this.wait(600);
  }
}
