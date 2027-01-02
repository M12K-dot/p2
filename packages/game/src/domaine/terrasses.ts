import type { domaine } from "@p2/pedagogy/client";
import { arbre, boule, fenetre, herse, reverbere, veilleur } from "./decor";
import { C, MATS, disc, mix, stroke, type Ink } from "./iso";
import { DuskScene } from "./stage";
import type { SceneEvent } from "./types";

const DZ = 0.26;
/** Le Plan d'évasion : le jardin descend en terrasses, un fil rouge retient le trajet choisi. */
export class TerrassesScene extends DuskScene {
  private get w() { return this.m.world as domaine.PlanView; }
  private g() {
    const n = this.w.zones.length, side = this.px(18, 70), u = Math.min((this.W - side) / (n + 5.4), (this.H - this.px(20, 40)) / ((n + 3.4) / 2 + n * DZ + 1.7)), wide = (n + 5.2) * u, tall = ((n + 3) / 2 + n * DZ) * u;
    return { n, u, ox: (this.W - wide) / 2 + side / 2 + 3.6 * u, oy: Math.max(u * 1.75, (this.H - tall) / 2 + u * 0.9) + n * DZ * u };
  }
  private z(i: number) { return (this.w.zones.length - i) * DZ; }
  /** Le milieu d'un passage ; -1 : le perron, en haut. */
  private spot(i: number, p: number) { const { u, ox, oy } = this.g(), z = this.z(i); return { x: ox + (i + 0.5 - (p + 0.5)) * u, y: oy + ((i + 0.5 + p + 0.5) * u) / 2 - z * u }; }
  protected draw() {
    const w = this.w, { n, u, ox, oy } = this.g(), pick = this.m.pick as { observer?: number; tracer?: number; par?: number; couvrir?: number } | null;
    this.fond((ink) => {
      this.ciel(ink, "soir", this.H * 0.8, { lune: [this.W * 0.84, this.H * 0.15, this.px(17, 34)] });
      const g = this.iso(ink, u, ox, oy, 0.1), top = this.z(-1);
      // le manoir, en haut, d'où l'on part
      g.box(-2.7, -0.2, 0, 1.4, 3.3, top + 1.35, MATS.rose); g.roof(-2.7, -0.2, top + 1.35, 1.4, 3.3, 0.8, MATS.tuile); for (const k of [0.25, 2.25]) fenetre(g, 1, -1.3, -0.2 + k, top + 0.55, 0.5, 0.5, true); g.arch(1, -1.3, 1.1, top, 0.7, 1, C.encre);
      g.slab(-1.25, -0.2, 0, 1.25, 3.4, top, MATS.creme);
      for (let i = 0; i < n; i++) {
        const z = this.z(i), done = w.zones[i]!.done, soil = done ? MATS.creme : i % 2 ? MATS.herbe : ([mix(MATS.herbe[0], MATS.haie[0], 0.45), MATS.herbe[1], MATS.herbe[2]] as const);
        g.box(i, -0.2, 0, 1, 3.4, z, soil);
        for (let p = 0; p < 3; p++) this.pave(ink, i, p);
        // les haies laissent trois ouvertures d'une terrasse à l'autre
        for (const y of [-0.2, 0.86, 1.86, 2.86]) g.box(i + 0.86, y, z, 0.16, y < 0 ? 0.34 : 0.28, 0.24, MATS.haie);
      }
      herse(g, n + 0.35, 0.8, 0, 1.4, 1.15, 0.12); arbre(g, n - 0.4, 3.9, 0, 0.8, 1); boule(g, n + 0.6, 3.1, 0.2, 0.3, MATS.haie);
    });
    this.fil();
    w.zones.forEach((x, i) => {
      const next = w.next.includes(i), end = this.spot(i, 2.55), on = pick && (pick.observer === i || pick.tracer === i || pick.couvrir === i);
      if (!x.done && (!w.marche || next)) this.etiq(end.x - u * 0.12, end.y + u * 0.26, this.sujet(x.subject), { ox: end.x < this.px(66, 90) ? 0.62 : 1, max: Math.max(this.px(56, 90), end.x - 20), bg: on ? C.or : C.papier, size: this.px(10.5, 14) }).setDepth(60);
      for (let p = 0; p < 3; p++) {
        const s = this.spot(i, p); if (x.done) continue;
        if (x.votes[p]! > 0 && x.path === null) this.points(s.x, s.y + u * 0.02, 3, (x.votes[p]! / w.work) * 3, u * 0.08, C.corail).setDepth(40);
        if (pick?.tracer === i && pick.par === p) this.rond(s.x, s.y, u * 0.66, true)?.setDepth(45);
        if (!w.marche) { this.hotCase(s.x, s.y, u, u / 2, x.lit[p] !== null && x.path === null ? { tracer: i, par: p } : { observer: i }); this.amis((c) => c.tracer === i && c.par === p, s.x - u * 0.2, s.y + u * 0.2, u * 0.75); }
      }
      const mid = this.spot(i, 1);
      if (pick?.observer === i) { const q = this.signe("oeil", mid.x, mid.y - u * 0.2, u * 1.05).setDepth(70); this.loop(q, { scaleY: q.scaleY * 0.2 }, 160, { delay: 1200 }); }
      if (!w.marche && x.scout > 0) this.points(this.spot(i, -0.7).x + u * 0.1, this.spot(i, -0.7).y - u * 0.1, 3, (x.scout / w.work) * 3, u * 0.08, C.lueur).setDepth(40);
      this.amis((c) => c.observer === i || c.couvrir === i, mid.x - u * 0.9, mid.y - u * 0.05, u * 0.75);
      if (next) { this.rond(mid.x, mid.y, u * 1.35, pick?.couvrir === i, u * 1.1)?.setDepth(44); this.hot(mid.x, mid.y, u * 2.4, u * 1.4, { couvrir: i }); if (x.cover > 0) this.crans(mid.x - u, mid.y + u * 0.95, u * 2, 9, x.cover / w.coverNeed, C.menthe).setDepth(80); }
    });
    // le groupe : sur le perron, puis devant la prochaine terrasse
    const at = w.marche ? (w.next[0] ?? n) - 1 : -1, here = this.spot(at, 1), h = u * this.px(1.55, 1.6);
    this.rang(this.m.seats, here.y + u * 0.45, h, { from: here.x - u * 1.35, to: here.x + u * 1.25, depth: 200, gap: 0.24, pose: { lamp: false } });
    const v = this.spot(n - 1, -1.3), g = this.sprite(v.x + u * 0.3, v.y, [-u, -u * 2.2, u, u * 0.3], (ink) => veilleur(ink, 0, 0, u * 1.9, { flip: true })).setDepth(90); this.loop(g, { x: g.x + u * 0.35 }, 2400);
    this.phalenes(this.W * 0.72, this.H * 0.2);
  }
  /** Une dalle : inconnue, sombre, ou en pleine lumière. */
  private pave(ink: Ink, i: number, p: number) {
    const w = this.w, x = w.zones[i]!, { u, ox, oy } = this.g(), g = this.iso(ink, u, ox, oy, 0.1), z = this.z(i), lit = x.lit[p], a = 0.12, b = 0.72;
    if (lit === null) { g.top(i + a, p + a, z, b, b, "#c3bbe6"); const s = this.spot(i, p); ink.poly(disc(s.x - u * 0.12, s.y - u * 0.04, u * 0.34, u * 0.15), "#dcd6f3"); ink.poly(disc(s.x + u * 0.16, s.y - u * 0.1, u * 0.26, u * 0.14), C.papier); return; }
    if (lit) { g.glow([[i + a, p + a, z], [i + a + b, p + a, z], [i + a + b, p + a + b, z], [i + a, p + a + b, z]], C.or); g.glow([[i + a + 0.14, p + a + 0.14, z], [i + a + b - 0.14, p + a + 0.14, z], [i + a + b - 0.14, p + a + b - 0.14, z], [i + a + 0.14, p + a + b - 0.14, z]], C.lueur); reverbere(g, i + 0.2, p + 0.2, z, { on: !x.done, k: 0.62 }); }
    else { g.top(i + a, p + a, z, b, b, "#3b7c8c"); g.top(i + a + 0.12, p + a + 0.12, z, b - 0.24, b - 0.24, "#2f6179"); }
  }
  /** Le fil rouge : du perron à la grille, là où le trajet est encré. */
  private fil() {
    const w = this.w, { u, n } = this.g(), pts: number[] = []; let last = this.spot(-1, 1);
    const seg: number[][] = []; w.zones.forEach((x, i) => { const by = x.done ? x.done.by : x.path; if (by === null) { if (pts.length > 2) seg.push([...pts]); pts.length = 0; return; } const s = this.spot(i, by); if (!pts.length) pts.push(last.x, last.y); pts.push(s.x, s.y); last = s; }); if (pts.length > 2) { const e = this.spot(n, 1); if (w.zones.at(-1)!.path !== null) pts.push(e.x, e.y); seg.push([...pts]); }
    if (seg.length) this.sprite(0, 0, [0, 0, this.W, this.H], (ink) => { for (const s of seg) { stroke(ink, s.map((v, i) => v + (i % 2 ? 2 : 0)), u * 0.15, C.ombre, 0.3); stroke(ink, s, u * 0.13, C.corail); } }).setDepth(30);
    w.zones.forEach((x, i) => { if (x.path === null && !x.done) return; const s = this.spot(i, x.done?.by ?? x.path!), q = this.add.circle(s.x, s.y, u * 0.13, x.done?.seen ? 0xffc857 : 0xfff6ea).setStrokeStyle(u * 0.07, 0xef5b4c).setDepth(35); if (!x.done) this.loop(q, { scale: 1.25 }, 800, { delay: i * 90 }); });
  }
  protected async tell(ev: SceneEvent[]) {
    const { u } = this.g();
    await this.cascade(ev.filter((e) => ["observe", "trace", "couvre"].includes(e.k)), async (e) => {
      const a = this.de(e.s), z = this.spot(e.t!, e.k === "trace" ? e.n! : 1); this.hop(e.s); this.o.sound(e.k === "trace" ? "papier" : e.k === "couvre" ? "vent" : "chuchote");
      await this.lance(e.k === "observe" ? "oeil" : e.k === "trace" ? "encre" : "ombre", { x: a.x, y: a.y - a.h }, z, this.px(24, 34), 430); this.eclats(z.x, z.y, 6, e.k === "observe" ? C.lueur : e.k === "trace" ? C.corail : C.menthe);
    });
    for (const e of ev.filter((x) => x.k === "decouvre" || x.k === "encre")) { const z = this.spot(e.t!, e.n ?? 1); this.o.sound(e.k === "encre" ? "cle" : "lampe"); this.eclats(z.x, z.y, 14, e.k === "encre" ? C.corail : C.lueur); if (e.k === "encre") { const q = this.add.circle(z.x, z.y, u * 0.6).setStrokeStyle(4, 0xef5b4c).setDepth(700); void this.move(q, { scale: 0.2, alpha: 0 }, 380); } await this.wait(190); }
    if (ev.some((e) => e.k === "depart")) { this.o.sound("compte"); this.voile(C.papier, 0.5, 600); await this.wait(420); }
    // la marche : tout le groupe passe, terrasse après terrasse
    const team = [...this.crew.entries()].filter(([, c]) => c.img.alpha > 0);
    for (const e of ev.filter((x) => ["passe", "ombre", "vu"].includes(x.k))) {
      const z = this.spot(e.t!, e.n!); this.o.sound("pas"); await Promise.all(team.map(([i], k) => this.wait(k * 70).then(() => this.marche(i, z.x + (k - (team.length - 1) / 2) * u * 0.2, z.y + u * 0.3, 480))));
      if (e.k === "vu") { this.o.sound("lampe"); this.voile(C.lueur, 0.75, 520); this.secoue(4); this.pop(z.x, z.y - u * 1.6, "!", C.corail); await this.wait(380); }
      else { this.eclats(z.x, z.y - u * 0.4, e.k === "ombre" ? 16 : 9, e.k === "ombre" ? C.menthe : C.or); if (e.k === "ombre") { this.o.sound("vent"); this.voile("#1d1536", 0.35, 420); } }
    }
    if (ev.some((e) => e.k === "grille")) { const z = this.spot(this.w.zones.length, 1); this.o.sound("grille"); await Promise.all(team.map(([i], k) => this.marche(i, z.x + (k - 1) * u * 0.25, z.y + u * 0.2, 520))); this.eclats(z.x, z.y, 26); }
    await this.wait(460);
  }
}
