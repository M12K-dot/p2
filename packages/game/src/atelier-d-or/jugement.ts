import type { atelier } from "@p2/pedagogy/client";
import { C, CLAIR, TEINTE, cell, disc, line, petale, shape, shine, svg, wire, spirale } from "./email";
import { maitreSvg } from "./gens";
import { CADRAN, CLOCHE, MAIN_OR, lampionBody, rideauBody, socleBody } from "./objets";
import { AtelierScene, type Art, type P } from "./scene";
import type { AtelierEvent, AtelierModel } from "./types";

/** Un joyau d'un, deux ou trois éclats : ce qu'une affirmation rapporte. Cadre 60 × 60. */
const joyau = (c: string, n: number) => svg(60, 60, (n === 1 ? shape("M30 6 52 30 30 54 8 30Z", c, { w: 2.600, in: cell("M30 6 8 30 30 54Z", CLAIR[c] ?? c) + shine("M18 26 26 17") }) : n === 2 ? shape("M18 4H42L57 24 30 57 3 24Z", c, { w: 2.600, in: cell("M18 4H42L30 24ZM3 24H30L30 57Z", CLAIR[c] ?? c) + line("M3 24H57M18 4 30 24 42 4M30 24V57", C.fil, 1.600) }) : shape([0, 1, 2, 3, 4, 5].map((i) => petale(30, 30, 2, 28, (i / 6) * Math.PI * 2, 0.55)).join(""), c, { w: 2.400, in: [0, 2, 4].map((i) => cell(petale(30, 30, 2, 28, (i / 6) * Math.PI * 2, 0.55), CLAIR[c] ?? c)).join("") }) + disc(30, 30, 8.5, C.porcelaine, 2, wire(spirale(30, 30, 5, 1.300), 1.200))));
const joyaux = (): Art => Object.fromEntries([1, 2, 3].flatMap((n) => [["j", C.cobalt], ["jr", C.corail], ["jt", C.turquoise]].map(([k, c]) => [`${k}-${n}`, joyau(c!, n)])));
const TOILE = svg(200, 150, shape("M20 150 84 4H92L40 150ZM180 150 116 4H108L160 150Z", C.prune, { w: 2.200 }) + shape("M14 14H186V126H14Z", C.safran, { w: 3 }) + shape("M24 24H176V116H24Z", C.porcelaine, { w: 2.200 }) + shape("M4 122H196V134H4Z", C.vermillon, { w: 2.400 }));

/** Le Jury : trois maîtres, une œuvre sur le chevalet, trois cadrans dont l'aiguille obéit au doigt. */
export class JuryScene extends AtelierScene {
  private aig: { g: Phaser.GameObjects.Graphics; n: number }[] = []; private gens = new Map<number, P>(); private dial: P[] = []; private dr = 40;
  private get w() { return this.m.world as atelier.JuryView; }
  protected art(): Art { return { m0: maitreSvg(0), m1: maitreSvg(1), m2: maitreSvg(2), toile: TOILE, cadran: svg(100, 62, CADRAN), ...joyaux() }; }
  protected decor() { return { motif: "nuages" as const, a: "#dcd3f4", b: "#ece6fb" }; }
  protected override garde() { return { notes: this.w.corrige?.moi ?? null }; }
  private aiguille(k: number, v: number, c: string, long = 0.66) { const p = this.dial[k]!, g = this.add.graphics({ x: p.x, y: p.y }).setDepth(70), L = this.dr * long; g.lineStyle(this.big ? 7 : 5, 0x70420a).lineBetween(0, 0, 0, -L); g.lineStyle(this.big ? 4.5 : 3, parseInt(c.slice(1), 16)).lineBetween(0, 0, 0, -L); g.fillStyle(0x2a1436).fillCircle(0, 0, this.big ? 8 : 5.5); g.setRotation(this.angle(v)); return g; }
  private angle(v: number) { return ((v + 0.5) / 4) * Math.PI - Math.PI / 2; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { notes?: (number | null)[] | null } | null, mh = Math.min(base * 0.42, W * 0.3); this.dr = Math.min(W / 3.3 / 2, base * 0.2, 120);
    [0, 1, 2].forEach((i) => this.img(`m${i}`, W * (0.5 + (i - 1) * (this.big ? 0.26 : 0.3)), mh + 2, mh / 178, 0.5, 1).setDepth(10)); this.plaque(W * 0.05, mh - 6, W * 0.9, this.big ? 24 : 14, C.prune, { r: 6, clair: true }).setDepth(12);
    const th = base - mh - this.dr * 1.24 - 24, tw = Math.min(W * 0.66, th * 1.34), ty = mh + (this.big ? 26 : 12); this.img("toile", W / 2, ty, tw / 200, 0.5, 0).setDepth(20);
    const g = tw * 0.17; w.oeuvre.dits.forEach((_, i) => { const p = { x: W / 2 + (i - 1) * tw * 0.24, y: ty + tw * 0.235 }; this.img(`j-${1}`, p.x, p.y, g / 60).setDepth(24); this.nombre(p.x, p.y, i + 1, g * 0.24, C.porcelaine).setDepth(25); });
    const n = w.oeuvre.etapes.length; w.oeuvre.etapes.forEach((_, i) => { const s = tw * 0.13; this.plaque(W / 2 + (i - (n - 1) / 2) * tw * 0.17 - s / 2, ty + tw * 0.405, s, s * 0.72, TEINTE[i % 4]!, { r: 5, fil: 1.5, clair: true }).setDepth(24); });
    this.dial = [0, 1, 2].map((i) => ({ x: W * (0.5 + (i - 1) * 0.325), y: base - (this.big ? 34 : 22) })); this.aig = [];
    ["justesse", "sujet", "ordre"].forEach((k, i) => {
      const p = this.dial[i]!; this.img("cadran", p.x, p.y + this.dr * 0.08, (this.dr * 2.100) / 100, 0.5, 0.93).setDepth(60); for (const v of [0, 1, 2, 3]) { const a = this.angle(v) - Math.PI / 2, x = p.x + Math.cos(a) * this.dr * 0.72, y = p.y + Math.sin(a) * this.dr * 0.72; this.texte(x, y, String(v), this.dr * 0.28, { titre: true, c: v === 1 ? C.nuit : "#ffffff" }).setDepth(62); this.touche(x - this.dr * 0.26, y - this.dr * 0.3, this.dr * 0.52, this.dr * 0.6, { note: [i, v] }); }
      const v = pick?.notes?.[i]; this.aig.push({ g: this.aiguille(i, v ?? -0.4, C.vermillon), n: v ?? -0.4 }); this.note(p.x, p.y + (this.big ? 20 : 12), this.mot(k), { size: this.big ? 15 : 10.500, max: W * 0.32, titre: true }).setDepth(75);
    });
    this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0) });
  }
  protected async tell(ev: AtelierEvent[]) {
    const v = ev.find((e) => e.k === "verdict-maitres"), me = this.m.me;
    for (const e of ev.filter((x) => x.k === "note" || x.k === "oeil-d-or")) { const p = this.gens.get(e.s!); if (p) { this.dit(p.x, p.y - 20, `+${e.n}`, { fond: e.k === "oeil-d-or" ? C.safran : C.porcelaine }); if (e.s === me && e.k === "oeil-d-or") await this.frappe(p.x, p.y, 0.7); } await this.wait(90); }
    if (v) { this.o.sound("tourne"); const notes = [...v.x!].map(Number); await Promise.all(notes.map(async (n, i) => { const g = this.aiguille(i, -0.4, C.safran, 0.74).setDepth(72); await this.wait(i * 220); await this.va(g, { rotation: this.angle(n) }, 620, "Back.easeOut"); this.o.sound("frappe"); const p = this.dial[i]!; this.dit(p.x, p.y - this.dr * 1.1, String(n), { size: this.big ? 30 : 22, fond: C.safran }); })); await this.wait(1100); }
    await this.wait(200);
  }
}

const CLOCHE_SVG = svg(120, 96, CLOCHE);
/** Le Duel de production : on pose trois affirmations sur son socle ; puis deux œuvres sans nom, une seule voix. */
export class DuelScene extends AtelierScene {
  private gens = new Map<number, P>(); private socle: P[] = [];
  private get w() { return this.m.world as atelier.DuelView; }
  protected art(): Art { return { cloche: CLOCHE_SVG, "s-0": svg(130, 74, socleBody(C.cobalt)), "s-1": svg(130, 74, socleBody(C.prune)), rideau: svg(100, 300, rideauBody(C.vermillon)), ...joyaux() }; }
  protected decor() { return { motif: "losanges" as const, a: "#ffd9df", b: "#ffe9ec" }; }
  /** Une œuvre : trois joyaux empilés sur le socle. */
  private oeuvre(x: number, y: number, u: number, poses: ({ eclat: number } | null)[], depth = 50) { poses.forEach((p, i) => { const q = [{ x: x - u * 0.56, y: y - u * 0.5 }, { x: x + u * 0.56, y: y - u * 0.5 }, { x, y: y - u * 1.34 }][i]!; if (p) this.img(`j-${p.eclat}`, q.x, q.y, u / 60).setDepth(depth + i); else this.plaque(q.x - u * 0.28, q.y - u * 0.28, u * 0.56, u * 0.56, "#ffffff", { r: u, fil: 1.6, a: 0.45 }).setDepth(depth + i); }); }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { carte?: number; vote?: number } | null; this.img("rideau", 0, 0, (base + 6) / 300, 0, 0).setDepth(5); this.img("rideau", W, 0, (base + 6) / 300, 1, 0).setDepth(5).setFlipX(true);
    const vote = w.phase === "vote" && w.vote; this.gens = this.rangee({ sous: (s) => String(w.points[s.i] ?? 0) });
    if (vote) {
      const u = Math.min(W * 0.15, base * 0.2, 110); this.socle = [0, 1].map((i) => ({ x: W * (0.28 + i * 0.44), y: base - u * 0.9 }));
      this.socle.forEach((p, i) => { const on = pick?.vote === i; if (on) this.cadre(p.x - u * 1.25, p.y - u * 2.1, u * 2.5, u * 3, 20); this.img(`s-${i}`, p.x, base + 2, (u * 2.300) / 130, 0.5, 1).setDepth(40); this.oeuvre(p.x, p.y - u * 0.35, u, vote.oeuvres[i]!); this.nombre(p.x, 30, i ? "B" : "A", this.big ? 26 : 17, i ? C.prune : C.cobalt).setDepth(60); this.touche(p.x - u * 1.3, 4, u * 2.6, base - 6, { vote: i }); });
      this.note(W / 2, base * 0.2, this.mot("une-voix"), { size: this.big ? 18 : 12, max: W * 0.3, titre: true }).setDepth(62); return;
    }
    const u = Math.min(W * 0.14, base * 0.17, 92), x = W / 2; this.socle = [{ x, y: base - u * 1.15 }]; this.img("s-0", x, base + 2, (u * 2.300) / 130, 0.5, 1).setDepth(40); this.oeuvre(x, base - u * 1.2, u, w.mienne); this.img("cloche", x, base * 0.1, (u * 1.9) / 120).setDepth(70).setAngle(-6);
    const cw = Math.min(W * 0.2, base * 0.3, 150); w.choix.forEach((c, i) => { const p = { x: W * (0.5 + (i - 1) * 0.28), y: base * 0.4 - (i === 1 ? cw * 0.06 : 0) }, on = pick?.carte === i; if (on) this.cadre(p.x - cw / 2, p.y - cw * 0.58, cw, cw * 1.16, 44); this.plaque(p.x - cw / 2, p.y - cw * 0.58, cw, cw * 1.16, on ? "#fff3c4" : C.porcelaine, { r: 12 }).setDepth(46); this.img(`j-${c.eclat}`, p.x, p.y - cw * 0.12, (cw * 0.6) / 60).setDepth(47); this.note(p.x, p.y + cw * 0.4, this.mot(c.eclat > 1 ? "eclats" : "eclat", c.eclat), { size: this.big ? 14 : 10, max: cw * 0.96 }).setDepth(48); this.touche(p.x - cw / 2, p.y - cw * 0.6, cw, cw * 1.2, { carte: i }); });
  }
  protected async tell(ev: AtelierEvent[], next: AtelierModel) {
    const p0 = this.socle[0]!, bilan = (next.world as atelier.DuelView).bilan;
    for (const e of ev) {
      if (e.k === "pose" && e.s === this.m.me) { const i = await this.vole(`j-${e.n}`, { x: this.W / 2, y: 20 }, { x: p0.x, y: p0.y - 40 }, 1.1); this.sonne(p0.x, p0.y - 40, 46); await this.wait(260); i.destroy(); }
      if (e.k === "poses" && e.n) { this.dit(this.W / 2, this.H * 0.5, this.mot("posees", e.n)); await this.wait(420); }
      if (e.k === "au-vote") { const c = this.img("cloche", p0.x, -60, 2).setDepth(860); this.o.sound("rideau"); await this.va(c, { y: p0.y - 20 }, 420, "Bounce.easeOut"); await this.wait(360); c.destroy(); }
      if (e.k === "duel-gagne") { const g = this.gens.get(e.s!); if (g) { await this.frappe(g.x, g.y, 0.8); this.dit(g.x, g.y - 32, this.mot("duel-gagne", e.n)); } await this.wait(560); }
      if (e.k === "duel-nul") { this.o.sound("compte"); this.dit(this.W / 2, this.H * 0.45, this.mot("duel-nul")); await this.wait(500); }
      if (e.k === "bon-oeil") { this.dit(this.W / 2, this.H * 0.34, this.mot("bon-oeil"), { fond: C.safran, size: this.big ? 22 : 16 }); this.o.sound("or"); await this.wait(800); }
    }
    if (ev.some((e) => e.k.startsWith("duel-")) && bilan) await this.wait(200); await this.wait(200);
  }
}

/** Le Grand Duel d'Or : une scène, deux côtés sans nom, et toute la salle avec ses lampions. */
export class GrandDuelScene extends AtelierScene {
  private gens = new Map<number, P>(); private cote: P[] = []; private u = 40;
  private get w() { return this.m.world as atelier.GrandDuelView; }
  protected art(): Art { return { "rd": svg(100, 300, rideauBody(C.corail)), "rt": svg(100, 300, rideauBody(C.turquoise)), main: svg(120, 170, MAIN_OR), "sc-0": svg(130, 74, socleBody(C.corail)), "sc-1": svg(130, 74, socleBody(C.turquoise)), "l-0": svg(40, 56, lampionBody(C.corail, true)), "l-1": svg(40, 56, lampionBody(C.turquoise, true)), "l-n": svg(40, 56, lampionBody(C.safran, false)), cloche: CLOCHE_SVG, ...joyaux() }; }
  protected decor() { return { motif: "rayons" as const, a: "#47205c", b: "#5b2f73", y: 0.3, solc: C.prune }; }
  protected draw() {
    const w = this.w, W = this.W, base = this.H - this.foot, pick = this.m.pick as { carte?: number; soutien?: number } | null, rk = (base + 8) / 300; this.img("rd", 0, 0, rk, 0, 0).setDepth(5); this.img("rt", W, 0, rk, 1, 0).setDepth(5).setFlipX(true); this.plaque(-10, -12, W + 20, this.big ? 44 : 28, C.safran, { r: 14, clair: true }).setDepth(8); this.texte(W / 2, this.big ? 15 : 7.500, w.theme.notion, this.big ? 19 : 11.500, { titre: true, w: W - 30 }).setDepth(9);
    this.gens = this.rangee({ fond: (s) => (w.salle[s.i]?.scene ? C.prune : null) });
    const joue = w.scene.length > 0 && w.choix.length > 0, mh = Math.min(base * 0.36, W * 0.24, 230) * (joue ? 0.72 : 1), my = joue ? base * 0.1 + mh / 2 : base * 0.46 + (w.scene.length ? 0 : mh * 0.16); this.img("main", W / 2, my, mh / 170).setDepth(30);
    const u = (this.u = Math.min(W * 0.13, base * 0.15, 84)); this.cote = [0, 1].map((i) => ({ x: W * (0.24 + i * 0.52), y: base - u }));
    if (w.scene.length) this.cote.forEach((p, i) => { const on = pick?.soutien === i, x = w.scene[i]!; if (on) this.cadre(p.x - u * 1.5, base - u * 4.1, u * 3, u * 4.1, 20); this.img(`sc-${i}`, p.x, base + 2, (u * 2.300) / 130, 0.5, 1).setDepth(40); for (let k = 0; k < w.actes; k++) { const q = [{ x: p.x - u * 0.56, y: p.y - u * 0.66 }, { x: p.x + u * 0.56, y: p.y - u * 0.66 }, { x: p.x, y: p.y - u * 1.5 }, { x: p.x - u * 0.9, y: p.y - u * 1.7 }, { x: p.x + u * 0.9, y: p.y - u * 1.7 }][k]!, a = x.poses[k]; if (a) { const im = this.img(`${i ? "jt" : "jr"}-${a.eclat}`, q.x, q.y, u / 60).setDepth(50 + k); if (a.ok === false) im.setAlpha(0.35); } else this.plaque(q.x - u * 0.25, q.y - u * 0.25, u * 0.5, u * 0.5, "#ffffff", { r: u, fil: 1.4, a: 0.2 }).setDepth(50); } this.img(`l-${i}`, p.x - u * 0.34, base - u * (joue ? 4.5 : 3.5), (u * 0.9) / 56).setDepth(56); this.texte(p.x + u * 0.36, base - u * (joue ? 4.5 : 3.5), String(x.voix), u * 0.62, { titre: true, c: "#ffffff" }).setDepth(57); this.note(p.x, base - u * 0.34, this.mot(i ? "turquoise" : "corail"), { size: this.big ? 16 : 11, titre: true }).setDepth(58); if (w.cote === null) this.touche(p.x - u * 1.5, base - u * 4.1, u * 3, u * 4.1, { soutien: i }); });
    if (w.choix.length) { const cw = Math.min(W * 0.17, base * 0.26, 130), y = w.scene.length ? base * 0.56 : base * 0.8, k0 = w.scene.length ? 0.145 : 0.24; w.choix.forEach((c, i) => { const p = { x: W * (0.5 + (i - 1) * k0), y }, t = w.scene.length ? cw * 0.8 : cw, on = pick?.carte === i; if (on) this.cadre(p.x - t / 2, p.y - t / 2, t, t, 62); this.plaque(p.x - t / 2, p.y - t / 2, t, t, on ? "#fff3c4" : C.porcelaine, { r: 12 }).setDepth(64); this.img(`j-${c.eclat}`, p.x, p.y, (t * 0.72) / 60).setDepth(65); this.touche(p.x - t / 2, p.y - t / 2, t, t, { carte: i }); }); }
  }
  protected async tell(ev: AtelierEvent[], next: AtelierModel) {
    const fin = ev.find((e) => e.k === "fin-d-acte");
    for (const e of ev) {
      if (e.k === "qualif") { const g = this.gens.get(e.s!); if (g) this.sonne(g.x, g.y, 20); await this.wait(90); }
      if (e.k === "en-scene") { this.o.sound("rideau"); for (const s of [e.s!, e.o!]) { const g = this.gens.get(s); if (g) this.sonne(g.x, g.y, 40); } this.dit(this.W / 2, this.H * 0.56, this.mot("en-scene", `${this.m.seats[e.s!]!.short}, ${this.m.seats[e.o!]!.short}`), { size: this.big ? 20 : 14 }); await this.wait(1300); }
      if (e.k === "acte") { const p = this.cote[e.t!]!, c = this.img("cloche", p.x, p.y - this.u * 2, (this.u * 1.500) / 120).setDepth(855); this.o.sound("verre"); await this.va(c, { y: -60, angle: 20 }, 360, "Quad.easeIn"); c.destroy(); const i = this.img(`${e.t ? "jt" : "jr"}-${e.n}`, p.x, p.y - this.u, (this.u * 1.500) / 60).setDepth(860); this.sonne(p.x, p.y - this.u, 50); await this.wait(380); i.destroy(); }
      if (e.k === "voix") { const g = { x: this.W / 2 + Math.random() * 60 - 30, y: this.H - 8 }, p = this.cote[e.t!]!; if (p) void this.vole(`l-${e.t}`, g, { x: p.x, y: p.y - this.u * 2.4 }, 0.6, 520).then((i) => i.destroy()); await this.wait(110); }
      if (e.k === "titre") { const w = (next.world as atelier.GrandDuelView).vainqueur; this.o.sound("or"); await this.montre("main", this.mot(e.s === this.m.me ? "titre-toi" : "titre", this.m.seats[w ?? e.s!]!.short), { u: 1.3, ms: 1600 }); }
      if (e.k === "titre-garde") { this.dit(this.W / 2, this.H * 0.4, this.mot("titre-garde"), { size: this.big ? 20 : 15 }); await this.wait(1100); }
    }
    if (fin) { await this.wait(420); this.o.sound("foule"); this.dit(this.W / 2, this.H * 0.3, `${fin.n} · ${fin.t}`, { size: this.big ? 28 : 20 }); await this.wait(700); }
    await this.wait(200);
  }
}
