import { bat, type EliminatoiresView, type Geste, type TournoiView } from "@p2/pedagogy/client";
import { E, ECHARPES, aplat, brume, courbe, degrade, estampe, filet, hex, main, mont, poser, rond, svg, tour, trait } from "./encre";
import type { Pose } from "./personnages";
import { EpreuveScene, maitreSvg, type Art, type Img } from "./scene";
import type { SceneEvent, SceneModel, SceneSeat } from "./types";

const VENT = "M8 30C22 14 44 14 48 26C51 36 38 40 36 32M4 44C24 34 58 36 66 46C71 55 58 62 53 53M14 58C26 52 40 54 44 62";
/** Les trois gestes, gravés sur des médaillons. */
const GESTE: Record<Geste, string> = {
  rafale: poser(6, 4, filet(VENT, 8, E.encre) + filet(VENT, 4, "#8fc6d6")),
  liane: trait([[24, 72], [18, 52], [34, 42], [52, 34], [44, 18], [58, 8]], 9, E.foret, { a: 1, b: 0.4 }) + [[22, 54, -60], [38, 40, 30], [50, 28, -40], [50, 13, 60]].map(([x, y, a]) => poser(x!, y!, estampe("M0 0C6-12 20-12 26-2C16 6 6 6 0 0Z", E.tendre, 2), { r: a! })).join(""),
  roc: estampe(courbe([[14, 58], [12, 38], [26, 18], [46, 14], [64, 30], [68, 54], [54, 66], [28, 67]]), "#a99a86", 3) + filet("M28 22L36 38L28 52M36 38L52 42", 2.4, E.encre, 0.7),
};
const medaillon = (g: string, c: string) => svg(80, 80, aplat(rond(42, 43, 36, 35, 2), E.encre, 0.3) + estampe(rond(40, 40, 36, 35, 2), c, 3.4) + filet(rond(40, 40, 30, 29, 2), 1.6, E.encre, 0.35) + poser(8, 7, g, { s: 0.82 }));

/** L'arène du soir : gradins pleins, piste de sable, les trois tours au loin. */
abstract class AreneScene extends EpreuveScene {
  protected override tint(s: SceneSeat) { return s.me ? E.kaki : ECHARPES[1 + (s.i % (ECHARPES.length - 1))]!; }
  protected override poses(): Pose[] { return ["debout", "course", "victoire"]; }
  protected override art(): Art {
    return {
      bako: maitreSvg(2), ...Object.fromEntries(Object.entries(GESTE).map(([k, g]) => [`g-${k}`, medaillon(g, E.papier)])),
      epee: svg(60, 60, trait([[52, 8], [30, 30], [16, 44]], 10, E.encre, { a: 0.1, b: 1 }) + trait([[50, 10], [30, 30], [18, 42]], 6, E.papier, { a: 0.1, b: 1 }) + filet("M10 36L24 50", 6, E.encre) + filet("M10 36L24 50", 3, E.kaki) + filet("M16 44L8 52", 6, E.brun)),
      bouclier: svg(60, 60, estampe(rond(30, 30, 24, 23, 6), E.indigo, 3.4) + filet(rond(30, 30, 15, 14, 6), 3, E.papier) + aplat(rond(30, 30, 5, 5, 3), E.kaki)),
      touche: svg(70, 70, trait([[35, 4], [35, 20], [35, 28]], 8, E.kaki, { a: 0.2, b: 0.9 }) + [0, 60, 120, 180, 240, 300].map((a) => poser(35, 35, trait([[0, -12], [0, -22], [0, -33]], 9, a % 120 ? E.kaki : E.braise, { a: 0.9, b: 0.1 }), { r: a + 20 })).join("")),
    };
  }
  protected get sol() { return this.H * (this.large ? 0.72 : 0.7); }
  protected fond(): string {
    const { W, H } = this, r = main(31), sol = this.sol, haut = H * 0.27, bas = sol - H * 0.12, cx = W / 2; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * 0.5, H * 0.17, H * 0.1, H * 0.1), E.braise, 0.85);
    b += mont(W, H * 0.21, H * 0.09, 8, H, E.lilas, { trait: 2, n: 6 }) + brume(W * 0.04, H * 0.2, W * 0.36, 11, E.aube, 0.8) + brume(W * 0.6, H * 0.17, W * 0.34, 10, E.aube, 0.8);
    const ts = this.large ? 0.62 : 0.4; b += tour(W * 0.12, haut + 6, ts, 3, { feu: true }) + tour(W * 0.5, haut + 2, ts * 1.12, 3, { feu: true }) + tour(W * 0.88, haut + 6, ts, 3, { feu: true });
    // gradins en arc : du bois, et des têtes serrées
    const arc = (k: number) => { const y = haut + (bas - haut) * k, d = H * 0.055 * (1 - k * 0.3); return { y, d }; };
    for (let i = 0; i < 4; i++) { const { y, d } = arc(i / 4); b += estampe(`M-6 ${y - d * 0.4}Q${cx} ${y + d} ${W + 6} ${y - d * 0.4}V${H}H-6Z`, i % 2 ? E.bois : "#7a4c2c", 3); const step = this.large ? 21 : 15, rr = step * 0.4; for (let x = -4 + (i % 2) * step * 0.5; x < W + 10; x += step) { const t = x / W, yy = y - d * 0.4 + 4 * d * 0.7 * t * (1 - t) + (bas - haut) * 0.13 + r() * 3, c = [E.kaki, "#5aa9c4", E.tendre, E.lilas, E.lin, E.braise][Math.floor(r() * 6)]!; b += aplat(rond(x, yy + rr * 1.5, rr * 1.15, rr * 0.95, i), c) + aplat(rond(x, yy, rr, rr, i + 3), ["#4f2d1e", "#6b3e26", "#8a5230", "#a9683f"][Math.floor(r() * 4)]!) + aplat(`M${x - rr} ${yy - 1}C${x - rr} ${yy - rr * 1.5} ${x + rr} ${yy - rr * 1.5} ${x + rr} ${yy - 1}C${x + rr * 0.4} ${yy - rr * 0.5} ${x - rr * 0.4} ${yy - rr * 0.5} ${x - rr} ${yy - 1}Z`, [E.encre, "#2a1c18", E.braise, E.kaki][Math.floor(r() * 4)]!); } }
    // le mur de la piste et ses étendards
    b += estampe(`M-6 ${bas - 6}Q${cx} ${bas + H * 0.05} ${W + 6} ${bas - 6}V${sol + 30}H-6Z`, E.lin, 3.4);
    for (let i = 0; i < (this.large ? 9 : 6); i++) { const n = this.large ? 9 : 6, x = ((i + 0.5) / n) * W, t = x / W, y = bas - 6 + 4 * H * 0.028 * t * (1 - t), w = this.large ? 26 : 17, h = H * 0.085; b += estampe(`M${x - w / 2} ${y}H${x + w / 2}V${y + h}L${x} ${y + h * 0.78}L${x - w / 2} ${y + h}Z`, i % 2 ? E.indigo : E.braise, 2.4) + aplat(rond(x, y + h * 0.38, w * 0.2, w * 0.2, i), E.papier); }
    // le sable, ratissé en rond
    b += `<path d="M-6 ${sol - H * 0.05}Q${cx} ${sol - H * 0.01} ${W + 6} ${sol - H * 0.05}V${H}H-6Z" fill="url(#s)"/>` + filet(`M-6 ${sol - H * 0.05}Q${cx} ${sol - H * 0.01} ${W + 6} ${sol - H * 0.05}`, 3);
    for (let i = 1; i < 5; i++) b += filet(rond(cx, sol + H * 0.07, W * 0.13 * i, H * 0.036 * i, i), 1.6, E.bois, 0.35);
    return svg(W, H, b, { defs: degrade("c", [[0, E.indigo], [0.14, E.lilas], [0.3, E.aube]]) + degrade("s", [[0, "#ecd29a"], [1, "#d8b274"]]) });
  }
  /** Les deux adversaires. `null` en face : le maître d'arène. */
  protected face(foe: number | null, alone: boolean) {
    const big = this.large, h = big ? this.H * 0.3 : this.H * 0.34, y = this.sol + this.H * (big ? 0.03 : 0), dx = Math.min(this.W * 0.25, 190), me = this.seat(this.m.me), f = this.seat(foe), cx = this.W / 2, out: { me: Img | null; foe: Img | null; mx: number; fx: number; y: number; h: number } = { me: null, foe: null, mx: cx - dx, fx: cx + dx, y, h };
    if (me) { this.ombre(out.mx, y - 2, h * 0.52); out.me = this.perso(me, out.mx, y, h, "course").setDepth(60); this.plaque(out.mx, y + 14, this.m.words.you, { size: big ? 15 : 13, bg: E.kaki }); }
    if (f) { this.ombre(out.fx, y - 2, h * 0.52); out.foe = this.perso(f, out.fx, y, h, "course").setFlipX(true).setDepth(60); this.plaque(out.fx, y + 14, f.short, { size: big ? 15 : 13, max: 130 }); }
    else if (alone) { this.ombre(out.fx, y - 2, h * 0.6); out.foe = this.img("bako", out.fx, y + 4, (h / 144) * 1.05, 0.5, 1).setDepth(60); }
    return out;
  }
  /** Touches de chaque côté, en pastilles d'encre. */
  protected compte(x: number, y: number, n: number, c: string) { const l = this.plaque(x, y, String(n), { size: this.large ? 32 : 24, titre: true, bg: c }); return l; }
  protected bilan(x: number, y: number, wins: number, losses: number, u = 1) { for (let i = 0; i < wins + losses; i++) this.img(i < wins ? "sceau" : "sceau-non", x + (i - (wins + losses - 1) / 2) * 25 * u, y, 0.4 * u).setDepth(72); }
  /** Ceux qui ont mal répondu dans mon duel : leur attaque ne part pas. */
  protected ratees(ev: SceneEvent[], f: { me: Img | null; foe: Img | null }): Img[] {
    const me = this.m.me; return ev.flatMap((e) => (!e.k.endsWith("-rate") ? [] : (e.k === "geste-rate" || e.k === "assaut-rate") && e.s === me ? [f.me] : e.o === me ? [f.foe] : [])).filter((x): x is Img => !!x);
  }
  /** Une réponse ratée : on reste sur place, rien ne part vers l'autre. */
  protected async hesite(i: Img) { const x = i.x; this.o.sound("rate"); this.monte(x, i.y - i.displayHeight, "...", { bg: E.lin }); await this.move(i, { x: x - 6 }, 90); await this.move(i, { x: x + 6 }, 120); await this.move(i, { x }, 90); await this.wait(220); }
  /** Un échange : l'attaque part, touche ou glisse. */
  protected async echange(from: Img, to: Img, dir: 1 | -1, n: number, garde: boolean) {
    const x = from.x; await this.move(from, { x: x + dir * Math.abs(to.x - from.x) * 0.52, y: from.y - 10 }, 200, "Quad.easeIn"); const hx = to.x - dir * 14, hy = to.y - to.displayHeight * 0.5;
    if (n > 0) { this.o.sound("coup"); const t = this.img("touche", hx, hy, 1.2).setDepth(800), s = t.scale; t.setScale(s * 0.3); void this.move(t, { scale: s, angle: 40 }, 170, "Back.easeOut").then(() => this.move(t, { alpha: 0 }, 200)); this.secoue(3 + n); void this.move(to, { x: to.x + dir * 12 }, 90).then(() => this.move(to, { x: to.x - dir * 12 }, 140)); this.monte(hx, hy - 30, `+${n}`, { bg: E.kaki, size: 22 }); }
    else { this.o.sound(garde ? "parade" : "rate"); if (garde) { const t = this.img("bouclier", hx, hy, 1.1).setDepth(800); void this.move(t, { alpha: 0, scale: t.scale * 1.3 }, 420).then(() => t.destroy()); } else this.nuage(hx, to.y, 60); }
    await this.move(from, { x, y: from.y + 10 }, 240); await this.wait(150);
  }
  protected async fin(e: SceneEvent, f: { me: Img | null; foe: Img | null }) {
    const me = this.m.me, won = e.k === "vainqueur" && e.s === me, lost = (e.k === "vainqueur" && e.o === me) || (e.k === "maitre-gagne" && e.o === me) || (e.k === "nul" && (e.s === me || e.o === me)); if (!won && !lost) return;
    const w = won ? f.me : e.k === "nul" ? null : f.foe, s = this.seat(won ? me : e.s); this.o.sound(won ? "victoire" : "defaite");
    if (w && s) { const v = this.perso(s, w.x, w.y, w.displayHeight / 1.11, "victoire").setDepth(66); w.setVisible(false); await this.move(v, { y: v.y - 26 }, 220, "Quad.easeOut"); await this.move(v, { y: v.y + 26 }, 220, "Quad.easeIn"); }
    const x = won ? f.me!.x : f.me?.x ?? this.W / 2; await this.tampon(x, this.H * 0.4, won, 78); await this.wait(650);
  }
}

/** Éliminatoires : on lit l'autre, on choisit son geste. */
export class EliminatoiresScene extends AreneScene {
  private get w() { return this.m.world as EliminatoiresView; }
  private poste(i: number) { const n = 3, u = this.large ? 1.12 : 0.8; return { x: this.W / 2 + (i - (n - 1) / 2) * (this.large ? 122 : 88), y: this.H - (this.large ? 62 : 40), u }; }
  protected draw() {
    const w = this.w, me = this.m.me, d = w.duels.find((x) => x.a === me || x.b === me), pick = (this.m.pick as { geste?: Geste } | null)?.geste, big = this.large;
    this.rang();
    if (!d) { this.img("bako", this.W / 2, this.sol + 10, big ? 1.5 : 0.95, 0.5, 1); const s = this.seat(me); if (s && w.me) { const y = this.H - 10; this.perso(s, this.W * 0.22, y, this.H * 0.3, w.fighters[me!]!.state === "recu" ? "victoire" : "debout"); this.bilan(this.W * 0.22, y - this.H * 0.32, w.me.wins, w.me.losses, 1.3); } return; }
    const f = this.face(w.foe, w.alone), mine = d.a === me, top = f.y - f.h - (big ? 30 : 18);
    this.compte(f.mx, top, mine ? d.sa : d.sb, E.kaki); this.compte(f.fx, top, mine ? d.sb : d.sa, E.papier);
    this.plaque(this.W / 2, f.y - f.h * 0.52, this.sujet(w.subject), { size: big ? 19 : 15, max: this.W * 0.3 }); if (w.me) this.bilan(f.mx, f.y - f.h * 1.02 - (big ? 62 : 44), w.me.wins, w.me.losses);
    if (w.foe !== null) { const x = w.fighters[w.foe]!; this.bilan(f.fx, f.y - f.h * 1.02 - (big ? 62 : 44), x.wins, x.losses); x.past.slice(-3).forEach((g, i) => this.img(`g-${g}`, f.fx + (big ? 84 : 58), f.y - f.h * 0.86 + i * (big ? 40 : 28), big ? 0.44 : 0.32).setAlpha(0.95)); }
    (["rafale", "liane", "roc"] as const).forEach((g, i) => { const p = this.poste(i), m = this.img(`g-${g}`, p.x, p.y, p.u * (pick === g ? 1.12 : 1)).setDepth(400); if (this.m.can && !pick) this.invite(m); this.touche(p.x, p.y, 80 * p.u, 80 * p.u, { geste: g }); if (pick === g) this.entoure(p.x, p.y, 96 * p.u); });
  }
  /** Toute la promotion, en frise : reçus, arrêtés, encore en lice. */
  private rang() {
    const w = this.w, n = this.m.seats.length, size = Math.max(20, Math.min(this.large ? 44 : 32, (this.W - 16) / n)), max = Math.floor((this.W - 10) / size), list = this.m.seats.slice(0, max);
    this.add.rectangle(0, 0, this.W, size + (this.large ? 22 : 16), hex(E.nuit), 0.82).setOrigin(0).setDepth(200);
    list.forEach((s, i) => { const x = this.W / 2 + (i - (list.length - 1) / 2) * size, st = w.fighters[s.i]!, h = this.tete(s, x, size * 0.56, size * 0.94).setDepth(201); if (st.state === "arrete") h.setAlpha(0.35); if (st.state === "recu") this.img("sceau", x + size * 0.28, size * 0.82, size / 130).setDepth(202); for (let k = 0; k < st.wins + st.losses; k++) this.add.ellipse(x + (k - (st.wins + st.losses - 1) / 2) * 9, size + (this.large ? 12 : 9), 7, 7, hex(k < st.wins ? E.kaki : E.lilas)).setDepth(202); });
  }
  protected async tell(ev: SceneEvent[], _next: SceneModel) {
    const w = this.w, me = this.m.me, d = w.duels.find((x) => x.a === me || x.b === me); if (!d) { await this.wait(400); return; }
    const imgs = this.children.list.filter((x): x is Img => (x as Img).depth === 60 && "texture" in x), f = { me: imgs[0] ?? null, foe: imgs[1] ?? null }, mine = ev.find((e) => e.k === "geste" && e.s === me), foe = ev.find((e) => (e.k === "geste" && e.o === me && e.s !== me) || (e.k === "maitre" && e.o === me)), ratees = this.ratees(ev, f);
    const show = (e: SceneEvent | undefined, i: Img | null) => { if (!e?.x || !i) return null; const g = this.img(`g-${e.x}`, i.x, i.y - i.displayHeight * 1.05, this.large ? 1.1 : 0.78).setDepth(820), s = g.scale; g.setScale(0.01); void this.move(g, { scale: s }, 220, "Back.easeOut"); return g; };
    const a = show(mine, f.me), b = show(foe, f.foe); this.o.sound("tambour"); await this.wait(560);
    if (a && b && mine?.x && foe?.x) { const win = bat(mine.x as Geste, foe.x as Geste) ? b : bat(foe.x as Geste, mine.x as Geste) ? a : null; if (win) await this.move(win, { alpha: 0.25, scale: win.scale * 0.7 }, 240); }
    for (const i of ratees) await this.hesite(i);
    if (f.me && f.foe) { if (mine) await this.echange(f.me, f.foe, 1, mine.n ?? 0, false); if (foe) await this.echange(f.foe, f.me, -1, foe.n ?? 0, false); }
    a?.destroy(); b?.destroy();
    for (const e of ev) { if (["vainqueur", "maitre-gagne", "nul"].includes(e.k)) await this.fin(e, f); else if ((e.k === "recu" || e.k === "arrete") && e.s === me) { this.o.sound(e.k === "recu" ? "gong" : "corne"); await this.wait(300); } else if (e.k === "tirage") { this.o.sound("tambour"); await this.wait(300); } }
  }
}

/** Tournoi Final : un mois de préparation, puis l'arène. */
export class TournoiScene extends AreneScene {
  private get w() { return this.m.world as TournoiView; }
  protected override art(): Art {
    const panneau = (c: string, d: string) => svg(110, 130, estampe("M12 12C36 8 74 8 98 12L95 118C70 122 40 122 15 118Z", E.papier, 3.4) + estampe("M6 6H104V17H6Z", E.bois, 3) + aplat("M20 26H90V92H20Z", c) + d + filet("M20 26H90V92H20Z", 2.6));
    return { ...super.art(),
      "champ-0": panneau(E.celadon, mont(110, 64, 22, 3, 92, E.mousse, { trait: 2, n: 3 }).replace(/L130/g, "L90") ), "champ-1": panneau(E.lin, ""), "champ-2": panneau(E.lilas, ""),
      mannequin: svg(70, 96, filet("M35 40V92M18 92H52", 7, E.brun) + estampe(courbe([[35, 26], [52, 34], [54, 56], [35, 68], [16, 56], [18, 34]]), E.lin, 3) + estampe(rond(35, 16, 12, 12, 2), E.lin, 3) + filet("M6 40H18M52 40H64", 6, E.brun) + aplat(rond(35, 47, 7, 7, 4), E.braise)),
      longuevue: svg(84, 70, filet("M42 40L30 66M42 40L56 66", 5, E.brun) + estampe("M10 42L66 14L72 28L16 54Z", E.indigo, 3) + estampe("M64 12L76 7L82 24L71 30Z", E.kaki, 3)),
      natte: svg(90, 60, estampe("M8 40L24 22H82L70 50H14Z", E.celadon, 3) + filet("M22 28H78M18 36H75M14 44H72", 2, E.pin, 0.7) + brume(26, 12, 40, 7, E.blanc, 0.9)),
    };
  }
  private poste(i: number) { const big = this.large, n = 3; return { x: this.W / 2 + (i - (n - 1) / 2) * (big ? 190 : (this.W - 14) / 3), y: big ? this.H - 74 : this.H - 46, w: big ? 176 : (this.W - 26) / 3, h: big ? 116 : 74 }; }
  protected draw() {
    const w = this.w, me = this.m.me, pick = this.m.pick as { entraine?: number; observe?: boolean; souffle?: boolean; at?: number; garde?: number } | null, big = this.large, d = w.duels.find((x) => x.a === me || x.b === me), prep = w.phase === "prep";
    this.tableau();
    const f = this.face(w.foe, w.alone); if (d) { const mine = d.a === me, top = f.y - f.h - (big ? 26 : 12); this.compte(f.mx, top, mine ? d.sa : d.sb, E.kaki); this.compte(f.fx, top, mine ? d.sb : d.sa, E.papier); }
    if (prep) { const g = this.add.graphics().setDepth(100); g.fillStyle(hex(E.nuit), 0.16).fillRect(0, 0, this.W, this.H); }
    w.fields.forEach((q, i) => {
      const p = this.poste(i), name = q.subject ? this.sujet(q.subject) : "?", on = prep ? pick?.entraine === i : pick?.at === i, g = this.add.graphics().setDepth(400);
      g.fillStyle(hex(E.encre), 0.3).fillRoundedRect(p.x - p.w / 2 + 3, p.y - p.h / 2 + 4, p.w, p.h, { tl: 14, tr: 9, br: 16, bl: 10 }); g.fillStyle(hex(on ? "#ffd9a8" : E.papier)).fillRoundedRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, { tl: 14, tr: 9, br: 16, bl: 10 }); g.lineStyle(2.6, hex(on ? E.braise : E.encre)).strokeRoundedRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, { tl: 14, tr: 9, br: 16, bl: 10 });
      this.texte(p.x, p.y - p.h * 0.28, name, big ? 18 : 14, { w: p.w - 12 }).setDepth(401);
      if (prep) this.img("mannequin", p.x, p.y + p.h * 0.17, big ? 0.72 : 0.44).setDepth(401);
      else { this.img("epee", p.x - p.w * 0.22, p.y + p.h * 0.18, (big ? 0.95 : 0.62) * (pick?.at === i ? 1.1 : 1)).setAlpha(pick?.at === i ? 1 : 0.38).setDepth(401); this.img("bouclier", p.x + p.w * 0.22, p.y + p.h * 0.18, (big ? 0.95 : 0.62) * (pick?.garde === i ? 1.1 : 1)).setAlpha(pick?.garde === i ? 1 : 0.38).setDepth(401); if (w.me?.trained === i) this.img("mannequin", p.x, p.y + p.h * 0.2, big ? 0.4 : 0.26).setDepth(402); if (w.spied?.trained === i) this.img("longuevue", p.x + p.w * 0.36, p.y - p.h * 0.42, big ? 0.6 : 0.42).setDepth(403); }
      if (prep) this.touche(p.x, p.y, p.w, p.h, { entraine: i }); else { this.touche(p.x - p.w * 0.24, p.y, p.w * 0.48, p.h, { at: i }); this.touche(p.x + p.w * 0.24, p.y, p.w * 0.48, p.h, { garde: i }); }
      if (on && prep) this.entoure(p.x, p.y, p.h * 1.12, p.w / p.h);
    });
    if (prep) for (const [k, key, choice, x] of [["longuevue", "observe", { observe: true }, f.fx], ["natte", "souffle", { souffle: true }, f.mx]] as const) { const y = this.poste(0).y - this.poste(0).h / 2 - (big ? 44 : 24), i = this.img(k, x + (key === "observe" ? 1 : -1) * (big ? 118 : 62), y, big ? 1 : 0.62).setDepth(405); this.invite(i); this.touche(i.x, y, 60, 50, choice); if (pick?.[key]) this.entoure(i.x, y, big ? 100 : 66); }
  }
  /** L'arbre du tournoi, réduit à ce qui compte : qui a gagné combien de fois. */
  private tableau() {
    const w = this.w, n = this.m.seats.length, size = Math.max(19, Math.min(this.large ? 42 : 30, (this.W - 12) / n)), val = (i: number) => w.players[i]!.path.reduce((v, x) => v * 2 + x, 0) * 2 ** (w.stages - w.players[i]!.path.length), order = this.m.seats.map((s) => s.i).sort((a, b) => val(b) - val(a) || a - b);
    this.add.rectangle(0, 0, this.W, size + (this.large ? 22 : 15), hex(E.nuit), 0.82).setOrigin(0).setDepth(200);
    order.forEach((i, k) => { const s = this.seat(i)!, x = this.W / 2 + (k - (n - 1) / 2) * size; if (s.me) this.add.ellipse(x, size * 0.6, size * 1.02, size * 1.1, hex(E.kaki), 0.5).setDepth(200); this.tete(s, x, size * 0.56, size * 0.92).setDepth(201); w.players[i]!.path.forEach((p, j) => this.add.ellipse(x + (j - (w.players[i]!.path.length - 1) / 2) * 8, size + (this.large ? 12 : 8), 6.5, 6.5, hex(p ? E.kaki : E.lilas)).setDepth(202)); });
  }
  protected async tell(ev: SceneEvent[], _next: SceneModel) {
    const me = this.m.me, imgs = this.children.list.filter((x): x is Img => (x as Img).depth === 60 && "texture" in x), f = { me: imgs[0] ?? null, foe: imgs[1] ?? null }, foe = this.w.foe, my = (e: SceneEvent) => e.s === me;
    for (const e of ev) {
      if (["entraine", "observe", "souffle", "prep-rate"].includes(e.k) && (my(e) || (e.k === "souffle" && e.s === foe))) { const i = my(e) ? f.me : f.foe; if (!i) continue; if (e.k === "prep-rate") { this.o.sound("rate"); this.monte(i.x, i.y - i.displayHeight, "...", { bg: E.lilas }); } else { this.o.sound(e.k === "souffle" ? "souffle" : "juste"); const p = this.img(e.k === "entraine" ? "mannequin" : e.k === "observe" ? "longuevue" : "volute", i.x, i.y - i.displayHeight * 1.05, 0.9).setDepth(820).setAlpha(0); await this.move(p, { alpha: 1, y: p.y - 12 }, 260); if (e.k === "souffle") this.monte(i.x, i.y - i.displayHeight, `+${e.n ?? 1}`, { bg: E.tendre }); void this.move(p, { alpha: 0 }, 500); } await this.wait(420); }
      else if (e.k === "gong") { this.o.sound("gong"); this.secoue(4); this.eclair(E.kaki, 0.3); await this.wait(420); }
      else if (["assaut-rate", "maitre-rate"].includes(e.k)) { for (const i of this.ratees([e], f)) await this.hesite(i); }
      else if (e.k === "assaut" && my(e) && f.me && f.foe) await this.echange(f.me, f.foe, 1, e.n ?? 0, e.x === "garde");
      else if (((e.k === "assaut" && e.o === me && !my(e)) || (e.k === "maitre" && e.o === me)) && f.me && f.foe) await this.echange(f.foe, f.me, -1, e.n ?? 0, e.x === "garde");
      else if (e.k === "vainqueur" || e.k === "maitre-gagne") await this.fin(e, f);
      else if (e.k === "tableau") { this.o.sound("tambour"); await this.wait(350); }
    }
  }
}
