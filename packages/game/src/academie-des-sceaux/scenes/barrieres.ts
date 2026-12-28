import type { sceaux } from "@p2/pedagogy/client";
import { PEAU, colonie, domeSvg, drapeau, eclat, piegeSvg } from "../colonies";
import { SceauxScene, type Img, type Place } from "../scene";
import { lignes } from "../signes";
import { TEINTE as T, hex } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
/** En campagne : ceux d'ici sont présents, les autres ne comptent que par leur nombre. */
export type CampagneScene = { captif: boolean; roi: { vie: number; max: number } | null; /** Nombre de personnes par colonie. */ monde: number[]; /** Places capturées, puis au repos. */ captifs: number[]; repos: number[] };
type View = sceaux.BarrieresView & { campagne?: CampagneScene };
const ROI = { forme: "roi", nature: null, seed: 9 } as const;
type Code = sceaux.loi.Colonie;
const LOI = "M28 12H78V74C78 84 70 88 62 88H22C30 88 34 84 34 76V22C34 14 26 12 22 18V30H34M44 30H68M44 44H68M44 58H60", COURONNE = "M14 74V34L34 52 50 22 66 52 86 34V74ZM14 86H86", CADENAS = "M26 46H74V84H26ZM34 46V32C34 12 66 12 66 32V46";
/** Couleurs des alliances, dans l'ordre où elles naissent. */
const CAMP = ["#59d2e0", "#ff8a4a", "#8fd35a", "#c9b8ff", "#ff9ad0", "#ffe27a"] as const;

/** Dans sa colonie, face aux autres ; au-dessus, les dômes voisins et ceux qu'on ne peut pas encore franchir. */
export class BarrieresScene extends SceauxScene {
  private who = new Map<number, Place>(); private domes: { x: number; y: number; r: number; img: Img }[] = [];
  private get w() { return this.m.world as View; }
  private get here() { return this.w.moi?.colonie ?? 0; }
  /** Trop de colonies pour une frise : on ne montre que la sienne et celles où l'on peut aller. */
  private get frise() { const z = this.w.zones; return z.length <= 6 ? z.map((_, i) => i) : z.flatMap((x, i) => (i === this.here || x.passage ? [i] : [])).slice(0, this.W < 520 ? 5 : 8); }
  protected override fleaux() { return this.w.campagne?.roi ? [ROI] : []; }
  private get code(): Code { return this.w.zones[this.here]!.code; }
  private get sol() { return this.H * (this.W < 520 ? 0.6 : 0.58); }
  protected art() {
    const w = this.w; return {
      [`fond-${this.code}`]: colonie(this.code, this.W, this.H, Math.round(this.sol)), ...Object.fromEntries(w.zones.flatMap((z, i) => [[`dome-${z.code}`, domeSvg(z.code)], [`dome-${z.code}-x`, domeSvg(z.code, { ferme: true })], ...(i === this.here ? [[`dome-${z.code}-ici`, domeSvg(z.code, { ici: true })]] : [])])),
      eclat, piege: piegeSvg, ...Object.fromEntries([...CAMP, T.brume].map((c, i) => [`drapeau-${i}`, drapeau(c)])), loi: lignes(LOI, "#fff3a0", 6), couronne: lignes(COURONNE, "#ffe27a", 7), cadenas: lignes(CADENAS, "#fffef2", 8),
    };
  }
  private camp(a: number | null | undefined) { return a === null || a === undefined ? T.brume : CAMP[(a - 1) % CAMP.length]!; }
  protected draw() {
    const w = this.w, small = this.W < 520, pick = this.m.pick as { act?: string; on?: number; to?: number } | null, me = this.m.me, p = PEAU[this.code]; this.who = new Map(); this.fond(`fond-${this.code}`); this.ambiance(this.sol + 10, { c: "b", n: 6 });
    if (w.evenement?.k === "eclipse") { this.add.rectangle(0, 0, this.W, this.H, 0x080414, 0.46).setOrigin(0).setDepth(90); this.add.circle(this.W * 0.5, this.H * 0.36, small ? 24 : 44, 0x080414).setStrokeStyle(4, hex("#ffd0a0")).setDepth(91); }
    if (w.evenement?.k === "calme") this.add.rectangle(0, 0, this.W, this.H, 0xf3f7ea, 0.13).setOrigin(0).setDepth(90);
    // les dômes, en frise
    if (w.campagne?.roi) { const b = w.campagne.roi, big = Math.min(this.H * 0.56, this.W * 0.62), f = this.fleau(ROI, this.W / 2, this.sol + big * 0.06, big).setDepth(110).setAlpha(b.vie ? 1 : 0.35); this.flotte(f, -4, 2600); this.jauge(this.W / 2 - big * 0.32, Math.min(this.W * 0.13, small ? 40 : 64) * 1.62 + 6, big * 0.64, b.vie / b.max, T.orchidee, small ? 6 : 10); }
    const vus = this.frise, n = vus.length, gap = Math.min(this.W / n, small ? 96 : 150), r = Math.min(gap * 0.46, small ? 38 : 58), y = r * 0.86 + 4; this.add.rectangle(0, 0, this.W, y + r * 0.52, hex(T.abysse), 0.42).setOrigin(0).setDepth(290);
    this.domes = w.zones.map((z, i) => {
      const at = vus.indexOf(i); if (at < 0) return { x: this.W / 2, y: -r * 2, r, img: this.img(`dome-${z.code}`, -300, -300) };
      const x = this.W / 2 + (at - (n - 1) / 2) * gap, on = pick?.act === "aller" && pick.to === i, mine = i === this.here, img = this.img(`dome-${z.code}${z.fermee ? "-x" : mine ? "-ici" : ""}`, x, y, (r * 2) / 120, 0.5, 0.62).setDepth(300).setAlpha(mine || z.passage || z.fermee ? 1 : 0.62);
      if (z.passage) { this.flotte(img, -2.5, 1500 + i * 170); this.zone(x, y, gap, r * 2.2, { act: "aller", to: i }); } if (on) this.choisi(x, y, r * 0.98, PEAU[z.code].barre);
      if (!z.passage && !mine && !z.fermee) { this.img("cadenas", x, y - r * 0.18, (r * 0.52) / 100).setDepth(305); if (z.seuil > (w.moi?.points ?? 0)) this.text(x, y + r * 0.14, String(z.seuil), small ? 11 : 15, "#fff3a0", { weight: 800 }).setStroke(T.abysse, 4).setDepth(306); }
      if (z.tenue) this.img(`drapeau-${z.tenue.alliance === null ? CAMP.length : (z.tenue.alliance - 1) % CAMP.length}`, x + r * 0.62, y - r * 0.44, (r * 0.7) / 80).setDepth(306);
      if (w.evenement?.k === "offrande" && w.evenement.colonie === i) this.add.circle(x, y - r * 0.1, r * 1.05).setStrokeStyle(3, hex("#ffe27a"), 0.9).setDepth(299);
      const many = w.campagne?.monde[i] ?? w.joueurs.filter((j) => j.colonie === i).length; this.text(x, y + r * 0.42, `${this.m.words.colonies?.[z.code] ?? ""} ${many}`.trim(), small ? 10.5 : 14, mine ? T.citron : T.porcelaine, { w: gap - 6, weight: 700 }).setStroke(T.abysse, 4).setDepth(307); return { x, y: y - r * 0.1, r, img };
    });
    w.joueurs.forEach((j, i) => { if (j.colonie !== this.here) { const d = this.domes[j.colonie]!; this.who.set(i, { x: d.x, y: d.y, img: d.img }); } });
    const z = w.zones[this.here]!, mine = me === null ? null : w.joueurs[me]!, inside = this.m.seats.filter((s) => w.joueurs[s.i]!.colonie === this.here && s.i !== me), allies = inside.filter((s) => mine?.alliance !== null && mine !== null && w.joueurs[s.i]!.alliance === mine.alliance), foes = inside.filter((s) => !allies.includes(s));
    if (z.piege) this.img("piege", this.W * 0.2, this.sol + (this.H - this.sol) * 0.5, (small ? 90 : 170) / 120).setDepth(120);
    if (z.tenue) this.img(`drapeau-${z.tenue.alliance === null ? CAMP.length : (z.tenue.alliance - 1) % CAMP.length}`, this.W * 0.07, this.sol + 8, (small ? 62 : 110) / 80, 0.24, 0.95).setDepth(130);
    if (z.relique) { const e = this.img("eclat", this.W * 0.93, this.sol + (small ? 26 : 44), (small ? 48 : 84) / 100, 0.5, 0.95).setDepth(400); this.flotte(e, -6, 1500); if (pick?.act === "capture") this.choisi(e.x, e.y - (small ? 24 : 42), small ? 26 : 46, "#ffe27a"); if (!mine?.relique) this.zone(e.x, e.y - 20, small ? 52 : 90, small ? 60 : 100, { act: "capture" }); }
    // ceux d'en face
    const roi = !!w.campagne?.roi, max = roi ? 4 : small ? 5 : 8, line = foes.slice(0, max), h = Math.min(this.H * (roi ? 0.25 : 0.31), 220, (this.W * 0.98) / Math.max(3, line.length)), base = this.sol + h * (small ? 0.04 : 0.14), lead = Math.max(...w.joueurs.map((j) => j.points ?? 0)), span = Math.min(this.W * 0.78, line.length * h * 0.98);
    line.forEach((s, k) => {
      const j = w.joueurs[s.i]!, x = roi ? this.W / 2 + (k % 2 ? 1 : -1) * (this.W * (small ? 0.24 : 0.22) + (k >> 1) * Math.min(h * 0.92, this.W * 0.19)) : this.W / 2 + (k - (line.length - 1) / 2) * (span / line.length), yy = base + (k % 2 ? h * 0.07 : 0), on = (pick?.act === "duel" || pick?.act === "equipe") && pick.on === s.i; this.add.ellipse(x, yy, h * 0.7, h * 0.12, hex(T.abysse), 0.5).setDepth(199);
      const img = this.eleve(s, x, yy, h, "face").setDepth(200 + k); this.who.set(s.i, { x, y: yy - h * 0.55, img }); if (j.alliance !== null) this.add.circle(x + h * 0.32, yy - h * 0.1, small ? 5 : 8, hex(this.camp(j.alliance))).setStrokeStyle(2, hex(T.abysse)).setDepth(240);
      if (w.campagne?.captifs.includes(s.i)) { img.setTint(0x7fa8a0); this.img("cadenas", x, yy - h * 0.34, (h * 0.34) / 100).setDepth(241); } else if (w.campagne?.repos.includes(s.i)) img.setAlpha(0.5);
      if (j.relique) this.img("eclat", x - h * 0.36, yy - h * 0.12, (h * 0.24) / 100).setDepth(241); if (j.points !== null && j.points > 0 && j.points === lead) this.img("couronne", x, yy - h * 1.03, (h * 0.22) / 100).setDepth(242);
      this.text(x, yy + (small ? 9 : 15), s.short, small ? 11.5 : 17, T.porcelaine, { w: span / line.length - 2, weight: 700 }).setStroke(T.abysse, 4).setDepth(243); this.text(x, yy + (small ? 22 : 34), j.points === null ? "?" : String(j.points), small ? 11.5 : 16, "#fff3a0", { weight: 800 }).setStroke(T.abysse, 4).setDepth(243);
      if (on) this.choisi(x, yy - h * 0.5, h * 0.48, T.corail); this.amis(x - h * 0.3, yy - h * 0.9, (c) => c.on === s.i && (c.act === "duel" || c.act === "equipe"), small ? 9 : 14); if (!z.treve) this.zone(x, yy - h * 0.42, span / line.length, h * 1.1, { act: "duel", on: s.i });
    });
    for (const s of foes.slice(max)) this.who.set(s.i, { x: this.W - 14, y: base - h * 0.5, img: this.domes[this.here]!.img }); if (foes.length > max) this.text(this.W - 6, base - h * 0.95, `+${foes.length - max}`, small ? 13 : 18, T.porcelaine, { ox: 1, weight: 800 }).setStroke(T.abysse, 4).setDepth(244);
    // moi et mes alliés, de dos
    const mh = Math.min(this.H * (small ? 0.27 : 0.3), 210), front = this.m.seats.filter((s) => s.me || allies.includes(s)); for (const [i, v] of this.rangee(front, this.H + mh * 0.16, mh)) this.who.set(i, v);
    if (mine?.relique && me !== null) { const a = this.who.get(me)!; this.img("eclat", a.x + mh * 0.42, a.y + mh * 0.1, (mh * 0.24) / 100).setDepth(530); } if (mine?.alliance != null && me !== null) { const a = this.who.get(me)!; this.add.ellipse(a.x, this.H - 4, Math.min(this.W * 0.9, mh * 0.95 * front.length), mh * 0.24).setStrokeStyle(3, hex(this.camp(mine.alliance)), 0.9).setDepth(495); }
    if (w.campagne?.captif && me !== null) { const a = this.who.get(me)!, g = this.add.graphics().setDepth(540), l = Math.min(this.W * 0.42, mh * 1.05); for (let k = 0; k < 7; k++) { const x = a.x - l / 2 + (k * l) / 6; g.lineStyle(small ? 7 : 11, hex(p.barre), 0.28).lineBetween(x, this.H - mh * 1.08, x, this.H); g.lineStyle(small ? 2.5 : 4, hex("#fffef2"), 0.95).lineBetween(x, this.H - mh * 1.08, x, this.H); } this.tweens.add({ targets: g, alpha: { from: 1, to: 0.62 }, duration: 900, yoyo: true, repeat: -1 }); }
    if (w.moi?.cagnotte) this.mot(this.W * 0.86, this.H - (small ? 46 : 60), `+${w.moi.cagnotte}`, { size: small ? 15 : 22, c: p.barre }).setDepth(560);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const of = (s = 0) => this.who.get(s) ?? { x: this.W / 2, y: this.H * 0.6, img: this.domes[0]!.img }, mid = { x: this.W / 2, y: this.H * 0.5 }, near = (s?: number) => s !== undefined && this.w.joueurs[s]?.colonie === this.here, u = Math.min(0.55, this.W / 1100 + 0.18), me = this.m.me;
    const pacts = ev.filter((e) => ["alliance", "rupture", "trahison", "don", "invite"].includes(e.k));
    for (const e of pacts.slice(0, 8)) {
      const a = of(e.s), b = of(e.o); if (e.k === "invite") { this.o.sound("pose"); this.onde(b.x, b.y, 40, T.citron); continue; }
      if (e.k === "don") { const g = this.img("grain-c", a.x, a.y, 1).setDepth(690); this.o.sound("compte"); await this.move(g, { x: b.x, y: b.y }, 300); g.destroy(); this.chiffre(b.x, b.y, `+${e.n}`, "#fff3a0", 18); continue; }
      if (e.k === "alliance") { this.o.sound("indice"); const g = this.add.graphics().setDepth(695); g.lineStyle(4, hex(T.citron), 1).lineBetween(a.x, a.y, b.x, b.y); this.onde(a.x, a.y, 46, T.citron); this.onde(b.x, b.y, 46, T.citron); this.tweens.add({ targets: g, alpha: 0, duration: 620, onComplete: () => g.destroy() }); await this.wait(240); continue; }
      this.o.sound(e.k === "trahison" ? "brise" : "rate"); this.eclats(a.x, a.y, "o", 10); if (e.k === "trahison") this.voile(T.orchidee, 0.4, 420); await this.wait(220);
    }
    for (const e of ev.filter((x) => x.k === "loi")) { this.o.sound("domaine"); this.voile("#fff3a0", 0.35, 700); const a = of(e.s), g = this.img("loi", a.x, a.y, 0.24).setDepth(860); this.onde(mid.x, mid.y, this.W * 0.7, "#fff3a0", 760); await this.move(g, { x: mid.x, y: this.H * 0.42, scale: g.scale * (this.W < 520 ? 4.2 : 6.5), angle: { from: -14, to: 0 } }, 420, "Back.easeOut"); await this.wait(360); await this.move(g, { alpha: 0, y: this.H * 0.12 }, 260); g.destroy(); }
    const fights = ev.filter((e) => ["duel", "duel-equipe", "egalite", "pare", "melee", "embuscade", "absent"].includes(e.k));
    await Promise.all(fights.map(async (e, i) => {
      await this.pas(i, fights.length); const a = of(e.s), b = of(e.o), close = near(e.s) || near(e.o);
      if (!close) { this.onde(a.x, a.y, 26, T.corail); return; }
      if (e.k === "embuscade") { this.o.sound("alerte"); const t = this.img("piege", b.x, b.y + 26, 0.2).setDepth(680); await this.move(t, { scale: t.scale * 4, alpha: 0 }, 460, "Quad.easeOut"); t.destroy(); this.eclats(b.x, b.y, "o", 12); this.chiffre(a.x, a.y, `+${e.n}`, "#fff3a0", 24); return; }
      if (e.k === "pare") { await this.lancer(`sceau-${(e.o ?? 0) % 5}-on`, b, a, { u, c: String((e.o ?? 0) % 5) }); this.o.sound("lit"); this.onde(a.x, a.y, 64, "#fffef2"); return; }
      if (e.k === "egalite") { this.o.sound("pose"); await Promise.all([this.lancer(`sceau-${(e.s ?? 0) % 5}-on`, a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, { u }), this.lancer(`sceau-${(e.o ?? 0) % 5}-on`, b, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, { u })]); this.o.sound("frappe"); this.onde((a.x + b.x) / 2, (a.y + b.y) / 2, 50, T.brume); return; }
      if (e.k === "melee" || e.k === "absent") { this.onde(b.x, b.y, 34, T.brume); return; }
      await this.lancer(`sceau-${(e.s ?? 0) % 5}-on`, a, b, { c: String((e.s ?? 0) % 5), u: e.k === "duel-equipe" ? u * 1.4 : u }); this.o.sound(e.k === "duel-equipe" ? "forte" : "frappe"); this.onde(b.x, b.y, 74, T.corail); this.eclats(b.x, b.y, String((e.s ?? 0) % 5), 10); this.chiffre(a.x, a.y - 8, `+${e.n}`, "#fff3a0", 24); if (e.o === me || e.s === me) this.secoue(6);
    }));
    const solo = ev.filter((e) => ["mission", "territoire", "defense", "mosaique", "conditions", "conditions-ratees", "survit", "chute", "encaisse", "rate", "capture", "trop-tard", "piege", "offrande", "relique-volee", "survie", "chantier", "enquete", "sauvetage", "coup-au-roi", "evasion"].includes(e.k));
    await Promise.all(solo.map(async (e, i) => {
      await this.pas(i, solo.length); const a = of(e.s), close = near(e.s), bad = ["rate", "chute", "conditions-ratees", "trop-tard"].includes(e.k);
      if (bad) { if (close) { this.o.sound("rate"); this.chiffre(a.x, a.y, "×", T.corail, 20); } return; }
      if (e.k === "capture" && close) { this.o.sound("apaise"); const g = this.img("eclat", this.W * 0.93, this.sol, 0.5).setDepth(690); await this.move(g, { x: a.x, y: a.y }, 380, "Quad.easeIn"); g.destroy(); }
      if (e.k === "relique-volee" && close) { this.o.sound("forte"); const b = of(e.o), g = this.img("eclat", b.x, b.y, 0.4).setDepth(690); await this.move(g, { x: a.x, y: a.y }, 320); g.destroy(); return; }
      if (e.k === "coup-au-roi") { const top = { x: this.W / 2, y: this.sol - Math.min(this.H * 0.56, this.W * 0.62) * 0.4 }; await this.lancer(`sceau-${(e.s ?? 0) % 5}-on`, a, top, { u, c: String((e.s ?? 0) % 5) }); this.o.sound("forte"); this.onde(top.x, top.y, 80, T.orchidee); this.eclats(top.x, top.y, "o", 12); this.chiffre(top.x, top.y - 10, `-${e.n}`, "#ff9ad0", 30); if (e.s === me) this.secoue(6); return; }
      if (e.k === "evasion") { if (close) { this.o.sound("brise"); this.onde(a.x, a.y, 90, T.citron, 600); this.eclats(a.x, a.y, "c", 12); } return; }
      if (e.k === "piege") { this.o.sound("pose"); this.onde(a.x, a.y, 60, T.orchidee); return; } if (close) { this.o.sound("compte"); this.eclats(a.x, a.y, "c", 6); } this.chiffre(a.x, a.y, `+${e.n ?? ""}`, e.s === me ? T.citron : "#fff3a0", close ? (e.s === me ? 26 : 19) : 13);
    }));
    const go = ev.filter((e) => e.k === "franchit" || e.k === "emporte" || e.k === "barriere");
    await Promise.all(go.map(async (e, i) => {
      await this.pas(i, go.length); const a = of(e.s), d = this.domes[e.t!]!, c = PEAU[this.w.zones[e.t!]!.code].barre, s = this.m.seats[e.s!]!; if (e.k === "barriere") { this.onde(d.x, d.y, d.r * 1.3, T.corail); if (e.s === me) this.o.sound("rate"); return; }
      const parts = this.tete(s, a.x, a.y, this.W < 520 ? 13 : 18); parts.forEach((o) => o.setDepth(740)); if (near(e.s) && a.img && a.img !== this.domes[this.here]!.img) this.tweens.add({ targets: a.img, alpha: 0, duration: 240 }); await this.move([...parts], { x: d.x, y: d.y }, 460); parts.forEach((o) => o.destroy()); this.onde(d.x, d.y, d.r * 1.2, c); if (e.s === me) this.o.sound("domaine");
    }));
    for (const e of ev) {
      if (e.k === "tenue") { const d = this.domes[e.t!]!; this.o.sound("gong"); this.onde(d.x, d.y, d.r * 2, T.citron, 600); await this.wait(200); }
      if (e.k === "objectif" && e.s === me) { this.o.sound("indice"); this.chiffre(this.W / 2, this.H * 0.44, `+${e.n}`, T.citron, 40); this.eclats(this.W / 2, this.H * 0.44, "c", 18); await this.wait(420); }
      if (e.k === "evenement") { this.o.sound("alerte"); const c = { eclipse: "#080414", maree: "#1c6a86", chasse: T.corail, calme: "#fffef2", offrande: "#ffe27a" }[e.x!] ?? T.aube; this.voile(c, 0.75, 760); if (e.x === "maree" || e.x === "offrande") { const d = this.domes[e.t!]!; this.onde(d.x, d.y, this.W * 0.4, c, 700); } if (e.x === "chasse") this.secoue(6); await this.wait(420); }
      if (e.k === "capture-joueur" && near(e.o)) { const b = of(e.o); this.o.sound("pose"); this.onde(b.x, b.y, 60, T.brume, 520); await this.wait(260); }
      if (e.k === "titre" && e.s === me) { this.o.sound("indice"); this.eclats(this.W / 2, this.H * 0.5, "c", 16); await this.wait(260); }
      if (e.k === "roi" || e.k === "roi-tombe") { this.o.sound(e.k === "roi" ? "alerte" : "victoire"); this.voile(T.orchidee, 0.8, 900); this.secoue(8); await this.wait(500); }
      if (e.k === "levee") { this.o.sound("domaine"); this.voile("#fffef2", 0.95, 1200); this.onde(mid.x, this.sol, this.W, PEAU[this.code].barre, 1000); await this.wait(700); }
    }
    // passer une barrière : on traverse sa lumière
    const to = (next.world as View).moi?.colonie; if (to !== undefined && to !== this.here) { const c = PEAU[this.w.zones[to]!.code].barre, r = this.add.circle(this.W / 2, this.H / 2, 10, hex(c), 0.95).setDepth(895); await this.move(r, { radius: Math.hypot(this.W, this.H) }, 420, "Quad.easeIn"); }
    await this.wait(240);
  }
}
