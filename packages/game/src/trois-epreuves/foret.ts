import type { ForetView } from "@p2/pedagogy/client";
import { E, aplat, bambou, brume, courbe, degrade, estampe, filet, main, mont, parasol, rond, sapin, svg, tour, trait, type P } from "./encre";
import { EpreuveScene, echarpe, type Art } from "./scene";
import type { SceneEvent, SceneModel } from "./types";

/** Forêt de la Mort : la carte peinte du val, de la lisière à la tour. On y avance de clairière en clairière. */
export class ForetScene extends EpreuveScene {
  private get w() { return this.m.world as ForetView; }
  protected override art(): Art {
    return {
      griffe: svg(20, 34, trait([[13, 2], [9, 14], [5, 32]], 9, E.encre, { a: 0.8, b: 0.05 }) + trait([[13, 3], [9.5, 14], [6, 29]], 6, E.braise, { a: 0.8, b: 0.05 })),
      fruit: svg(34, 36, estampe(courbe([[17, 11], [29, 14], [31, 25], [23, 33], [11, 33], [3, 24], [6, 14]]), E.kaki, 2.6) + trait([[17, 12], [18, 5], [24, 2]], 4, E.pin, { a: 1, b: 0.3 })),
      bete: svg(120, 90, aplat(courbe([[8, 78], [12, 44], [30, 26], [40, 6], [54, 24], [72, 24], [88, 8], [94, 32], [110, 50], [112, 80], [84, 70], [58, 82], [34, 70]]), E.nuit) + aplat(courbe([[34, 44], [46, 38], [54, 46], [44, 50]]), E.kaki) + aplat(courbe([[70, 46], [80, 38], [90, 44], [80, 50]]), E.kaki) + aplat("M44 60L50 68L56 60L62 69L68 60L74 68L80 60C72 56 52 56 44 60Z", E.papier)),
    };
  }
  protected override ambiance() { return this.w.map.map((c) => `${c.col}${c.row}${c.next.join("")}`).join("-").length + "x" + this.w.map.map((c) => c.next.join("")).join("."); }
  private place(i: number): { x: number; y: number } {
    const w = this.w, c = w.map[i]!, cols = w.map[w.goal]!.col, r = main(i + 11), left = this.large ? 60 : 34, right = this.large ? 104 : 46, x = left + ((this.W - left - right) * c.col) / cols + (c.col && i !== w.goal ? (r() - 0.5) * 10 : 0), top = this.H * 0.3, h = this.H * 0.56;
    return { x, y: c.rows === 1 ? this.H * 0.6 : top + (h * (c.row + 0.5)) / c.rows + (r() - 0.5) * this.H * 0.035 };
  }
  protected fond(): string {
    const { W, H } = this, w = this.w, r = main(21), pts = w.map.map((_, i) => this.place(i)), goal = pts[w.goal]!; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * 0.2, H * 0.11, 20, 20), E.papier, 0.9);
    b += mont(W, H * 0.17, H * 0.1, 3, H, E.celadon, { trait: 2, n: 7 }) + brume(W * 0.35, H * 0.17, W * 0.4, 11, E.blanc, 0.75) + mont(W, H * 0.24, H * 0.06, 14, H, E.mousse, { trait: 2.5, n: 9 }) + `<path d="M0 ${H * 0.27}H${W}V${H}H0Z" fill="url(#s)"/>`;
    // trouées de lumière sous les arbres
    for (let i = 0; i < 9; i++) b += aplat(rond(r() * W, H * (0.34 + r() * 0.6), 40 + r() * 60, 14 + r() * 14, i), E.mousse, 0.28);
    // les sentiers, d'un trait de terre
    w.map.forEach((c, i) => { for (const j of c.next) { const a = pts[i]!, z = pts[j]!, far = w.map[j]!.col - c.col > 1, bend = (r() - 0.5) * H * 0.06 + (far ? -H * 0.05 : 0), line: P[] = [[a.x, a.y], [(a.x * 2 + z.x) / 3, (a.y * 2 + z.y) / 3 + bend], [(a.x + 2 * z.x) / 3, (a.y + 2 * z.y) / 3 + bend], [z.x, z.y]]; b += filet(courbe(line, false), this.large ? 15 : 10, E.encre, 0.35) + filet(courbe(line, false), this.large ? 11 : 7, far ? E.kaki : E.lin, far ? 0.75 : 1) + (far ? `<path d="${courbe(line, false)}" fill="none" stroke="${E.brun}" stroke-width="2" stroke-dasharray="4 7"/>` : ""); } });
    pts.forEach((p, i) => { if (i !== w.goal) { const s = this.large ? 30 : 19; b += aplat(rond(p.x + 1, p.y + 4, s + 3, s * 0.62, i), E.encre, 0.35) + aplat(rond(p.x, p.y, s, s * 0.58, i), E.lin) + filet(rond(p.x, p.y, s, s * 0.58, i), 2); } });
    // les arbres se rangent du plus loin au plus près, jamais sur un chemin
    const seg = w.map.flatMap((c, i) => c.next.map((j) => [pts[i]!, pts[j]!] as const)), near = (x: number, y: number) => Math.min(...seg.map(([a, z]) => { const l = (z.x - a.x) ** 2 + (z.y - a.y) ** 2, t = Math.max(0, Math.min(1, ((x - a.x) * (z.x - a.x) + (y - a.y) * (z.y - a.y)) / l)); return Math.hypot(x - a.x - t * (z.x - a.x), (y - a.y - t * (z.y - a.y)) * 1.5); }));
    const trees: { x: number; y: number; k: number }[] = []; for (let i = 0; i < (this.large ? 420 : 260); i++) { const x = r() * (W + 30) - 15, y = H * (0.28 + r() * 0.8), k = r(), s = this.large ? 1 : 0.68; if (near(x, y) > (k < 0.5 ? 26 : 34) * s && near(x, y - 26 * s) > 27 * s && near(x, y - 48 * s) > 27 * s && pts.every((q) => Math.abs(x - q.x) > 58 * s || y < q.y - 14 * s || y > q.y + 88 * s) && Math.hypot(x - goal.x, y - goal.y) > 58 * s && trees.every((t) => Math.hypot(t.x - x, (t.y - y) * 1.6) > 30 * s)) trees.push({ x, y, k }); }
    for (const t of trees.sort((p, q) => p.y - q.y)) { const s = (this.large ? 1 : 0.68) * (0.7 + (t.y / H) * 0.5); b += t.k < 0.42 ? sapin(t.x, t.y, 66 * s, t.k < 0.2 ? E.pin : E.foret) : t.k < 0.86 ? parasol(t.x, t.y, 62 * s, t.k < 0.6 ? E.foret : t.k < 0.74 ? E.mousse : E.pin, Math.round(t.x), 2.4) : bambou(t.x, t.y, 60 * s, E.tendre, Math.round(t.y)); }
    b += tour(goal.x, goal.y + (this.large ? 22 : 14), this.large ? 0.95 : 0.6, 3, { feu: true }) + brume(W * 0.02, H * 0.9, W * 0.3, 12, E.blanc, 0.5);
    return svg(W, H, b, { defs: degrade("c", [[0, E.aube], [0.2, E.papier], [0.4, E.brume]]) + degrade("s", [[0, E.foret], [1, E.pin]]) });
  }
  private troupe(t: number, at: XYZ, size: number) {
    const mine = t === (this.w.mine ?? 0), list = this.m.seats.filter((s) => Math.floor(s.i / 3) === t);
    if (mine) return this.add.container(at.x, at.y, list.map((s, i) => this.tete(s, (i - (list.length - 1) / 2) * size * 0.62, (i % 2 ? -1 : 0) * size * 0.16, size * (s.me ? 1.12 : 0.92)))).setDepth(300);
    const g = this.add.graphics(); g.fillStyle(0x1b2a2f).fillRect(-1.2, -24, 2.5, 26); g.fillStyle(parseInt(echarpe(t).slice(1), 16)).fillTriangle(1, -24, 18, -18, 1, -11); g.lineStyle(1.6, 0x1b2a2f).strokeTriangle(1, -24, 18, -18, 1, -11); return this.add.container(at.x, at.y, [g]).setDepth(280);
  }
  private vivres(n: number, max: number) { for (let i = 0; i < Math.max(max, n); i++) this.img(i < n ? "gourde" : "gourde-vide", 20 + i * (this.large ? 30 : 23), this.large ? 32 : 24, this.large ? 0.86 : 0.66).setDepth(400); }
  protected draw() {
    const w = this.w, mine = w.mine ?? 0, me = w.teams[mine]!, pick = this.m.pick as { to?: number; cueillir?: boolean } | null, big = this.large;
    this.vivres(me.food, w.foodMax);
    w.map.forEach((c, i) => {
      const p = this.place(i), exit = w.exits.includes(i), past = c.col < w.map[me.at]!.col; if (i === w.goal) { if (exit) this.touche(p.x, p.y - 10, 70, 90, { to: i }); if (pick?.to === i) this.entoure(p.x, p.y - 24, big ? 110 : 74); return; }
      const a = past && i !== me.at ? 0.35 : 1, y = p.y - (big ? 2 : 1), u = big ? 0.72 : 0.5;
      if (c.danger === null) this.texte(p.x, y, "?", big ? 24 : 17, { titre: true }).setAlpha(a); else for (let k = 0; k < c.danger; k++) this.img("griffe", p.x + (k - (c.danger - 1) / 2) * (big ? 12 : 8), y, big ? 0.9 : 0.62).setAlpha(a);
      if (c.food && !(i === me.at && !w.canPick)) this.img("fruit", p.x + (big ? 25 : 16), y - (big ? 12 : 8), u).setAlpha(a);
      if (exit) {
        // deux sorties voisines : l'étiquette de la plus haute passe au-dessus, pour ne jamais couvrir l'autre
        const pres = w.exits.some((j) => { const q = this.place(j); return j !== i && j !== w.goal && Math.abs(q.x - p.x) < (big ? 126 : 86) && Math.abs(q.y - p.y) < (big ? 30 : 24) && (p.y < q.y || (p.y === q.y && i < j)); });
        const l = this.plaque(p.x, p.y + (pres ? (big ? -36 : -25) : big ? 33 : 22), this.sujet(c.subject), { size: big ? 15 : 12, max: big ? 120 : 82, bg: pick?.to === i ? E.kaki : E.papier }); this.invite(l); this.touche(p.x, p.y + 8, big ? 96 : 58, big ? 84 : 58, { to: i }); if (pick?.to === i) this.entoure(p.x, p.y - 2, big ? 66 : 44, 1.4); }
    });
    if (w.canPick) { const p = this.place(me.at); this.touche(p.x, p.y, 54, 48, { cueillir: true }); if (pick?.cueillir) this.entoure(p.x + (big ? 25 : 16), p.y - 10, big ? 46 : 32); }
    for (const x of this.m.picks) { const to = (x.choice as { to?: number }).to, s = this.seat(x.seat); if (to !== undefined && s) { const p = this.place(to), k = this.m.picks.filter((y) => (y.choice as { to?: number }).to === to).indexOf(x); this.tete(s, p.x - 14 + k * 20, p.y - (big ? 34 : 24), big ? 32 : 25).setDepth(360); } }
    w.teams.forEach((t, k) => { if (t.out) return; const p = this.place(t.at), off = k === mine ? 0 : ((k % 3) - 1) * 15; const c = this.troupe(k, { x: p.x + off, y: p.y - (k === mine ? (big ? 28 : 20) : 4) }, big ? 46 : 32); if (k === mine) this.flotte(c, { y: -3, ms: 1100 }); });
    this.nappes(this.H * 0.88, 0.5);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, mine = w.mine ?? 0, n = next.world as ForetView, from = this.place(w.teams[mine]!.at), to = this.place(n.teams[mine]!.at), team = this.children.list.filter((x) => (x as { depth?: number }).depth === 300)[0] as object | undefined, team0 = (e: SceneEvent) => (e.t !== undefined && e.s === undefined ? e.t : e.s === undefined ? mine : Math.floor(e.s / 3)) === mine;
    for (const e of ev.filter(team0)) {
      if (e.k === "tourne") { this.o.sound("rate"); this.monte(from.x, from.y - 40, "?", { bg: E.lin, size: 22 }); await this.wait(420); }
      else if (e.k === "cueille") { this.o.sound("juste"); const f = this.img("fruit", from.x + 16, from.y - 8, 0.9).setDepth(860); await this.move(f, { x: 26, y: 28, scale: f.scale * 0.8 }, 520); f.destroy(); this.monte(40, 46, "+1", { bg: E.tendre }); }
      else if (e.k === "marche" && team) { this.o.sound("pas"); const y = to.y - (this.large ? 28 : 20); void this.move(team, { y: y - 14 }, 330, "Quad.easeOut").then(() => this.move(team, { y }, 330, "Quad.easeIn")); await this.move(team, { x: to.x }, 660, "Sine.easeInOut"); this.nuage(to.x, to.y, 40); }
      else if (e.k === "attaque" || e.k === "evite") { const b = this.img("bete", to.x, to.y - 22, this.large ? 1 : 0.68).setDepth(820).setAlpha(0), s = b.scale; b.setScale(s * 0.5); this.o.sound("corne"); await this.move(b, { alpha: 1, scale: s }, 200, "Back.easeOut"); if (e.k === "attaque") { this.secoue(7); this.eclair(E.braise, 0.35); this.monte(to.x, to.y - 50, `-${e.n ?? 1}`, { bg: E.braise, fg: E.papier }); await this.wait(460); } else { this.o.sound("parade"); await this.wait(200); } await this.move(b, { alpha: 0, x: b.x + 40 }, 240); b.destroy(); }
      else if (e.k === "tour") { this.o.sound("gong"); this.eclair(E.kaki, 0.4); await this.tampon(to.x, to.y - 30, true, 70); await this.wait(500); }
      else if (e.k === "affame" || e.k === "nuit") { const v = this.add.rectangle(0, 0, this.W, this.H, 0x22304a, 0).setOrigin(0).setDepth(840); this.o.sound("defaite"); await this.move(v, { fillAlpha: 0.72 }, 700); await this.wait(400); }
    }
    const others = w.teams.map((t, k) => ({ t, k })).filter(({ t, k }) => k !== mine && n.teams[k]!.at !== t.at); if (others.length) await this.wait(260);
  }
}
type XYZ = { x: number; y: number };
