import type { ConseilView } from "@p2/pedagogy/client";
import { FENTE, M, b, g, hach, svg } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

export const BESOIN_ICONES = ["eau", "ampoule", "ble", "remedes", "ecole", "telegraphe"] as const satisfies readonly Objet[], MOYEN_ICONES = ["engrenage", "soleil", "vapeur", "herbe", "vent", "presse"] as const satisfies readonly Objet[];
export const TEINTES = [M.cuivre, M.cobalt, M.malachite, M.soufre, M.cinabre, M.vert] as const;
type Coin = { x: number; y: number; cols: { x: number; y: number }[] };
/** Le Conseil scientifique : chaque projet est un temple à cinq colonnes ; un doute y met une fissure. */
export class ConseilScene extends SparkScene {
  private get w() { return this.m.world as ConseilView; }
  private temple: Coin[] = [];
  protected needs() { return [...BESOIN_ICONES, ...MOYEN_ICONES, "bulletin", "bulle", "fissure"] as const; }
  protected override own() { return { fente: FENTE, colonne: svg(40, 100, b("M6 0H34V9H6ZM9 9H31V91H9ZM5 91H35V100H5Z", M.craie) + g(15, 84, 15, 18, 3, M.cendre) + g(24, 84, 24, 18, 3, M.cendre) + hach(12, 30, 0, 22, 8, -20, 3, M.basalte)) }; }
  protected override poses(): Pose[] { return [{ kind: "carnet", tool: "sac" }]; }
  protected override sky() { return "#b9cbd6"; }
  /** Un temple : un fronton qui porte l'idée, cinq colonnes à hauteur de ce qu'elles valent. */
  private build(k: number, x: number, y: number, W: number, H: number, big: boolean): Coin {
    const w = this.w, p = w.projects[k]!, roof = H * 0.36, base = y + H, step = W / 5, cols: { x: number; y: number }[] = [], fill = TEINTES[k]!;
    this.poly([x - 6, base, x + W + 6, base, x + W + 6, base + H * 0.07, x - 6, base + H * 0.07], M.fonte, { line: 2.5 }); this.poly([x - 2, y + roof, x + W / 2, y, x + W + 2, y + roof], fill, { line: 3 }); this.poly([x - 6, y + roof, x + W + 6, y + roof, x + W + 6, y + roof + H * 0.07, x - 6, y + roof + H * 0.07], M.craie, { line: 2.5 });
    const s = roof * 0.74; this.thing(BESOIN_ICONES[p.need]!, x + W / 2 - s * 0.42, y + roof * 0.66, s); this.thing(MOYEN_ICONES[p.way]!, x + W / 2 + s * 0.42, y + roof * 0.66, s);
    const room = H - roof - H * 0.07; p.pillars.forEach((v, i) => { const cx = x + step * (i + 0.5), h = Math.max(5, room * Math.min(1, v / w.pillarMax)), img = this.add.image(cx, base, "colonne").setOrigin(0.5, 1).setDisplaySize(step * 0.66, h).setAlpha(p.doubt[i] ? 0.5 : 1); this.poly([cx - step * 0.33, y + roof + H * 0.07, cx + step * 0.33, y + roof + H * 0.07, cx + step * 0.33, base, cx - step * 0.33, base], M.basalte, { a: 0.13 }); img.setDepth(5); if (p.doubt[i]) { const q = this.thing("fente", cx, base - room * 0.42, Math.min(step * 1.2, room * 0.84)).setDepth(20); if (big) this.loop(q, { angle: 7 }, 500); } cols.push({ x: cx, y: base - room * 0.5 }); });
    return { x: x + W / 2, y: y + H / 2, cols };
  }
  protected draw() {
    const w = this.w, { W, H } = this, pick = this.m.pick as Record<string, number> | null, lead = this.big ? 34 : 20;
    // l'hémicycle : des gradins qui se referment
    for (let i = 0; i < 6; i++) { const q = this.add.graphics(), y = H * 0.3 + i * H * 0.1; q.fillStyle(Number.parseInt((i % 2 ? "8a5a3a" : "a56f4a"), 16)); q.fillEllipse(W / 2, y + H * 0.5, W * (1.5 - i * 0.1), H); q.lineStyle(3, 0x20242d); q.strokeEllipse(W / 2, y + H * 0.5, W * (1.5 - i * 0.1), H); }
    const others = w.projects.map((_, k) => k).filter((k) => k !== w.mine); this.temple = [];
    if (w.phase === "projet") {
      // composer : un besoin, un moyen
      const gap = this.big ? 12 : 6, s = Math.min(130, (W - gap * 7) / 6), x0 = (W - s * 6 - gap * 5) / 2, y1 = H * 0.13, y2 = y1 + s + H * 0.09; for (const [icons, key, y] of [[BESOIN_ICONES, "besoin", y1], [MOYEN_ICONES, "moyen", y2]] as const) icons.forEach((k, i) => this.slab(x0 + i * (s + gap), y, s, s, { icon: k, on: pick?.[key] === i, choice: { [key]: i }, friends: this.mates((c) => c[key] === i) }));
      this.text(W / 2, y2 - H * 0.045, "+", this.big ? 34 : 22, M.craie); this.line(this.m.seats, H - 6, H * 0.24, { from: 6, to: W - 6, max: this.big ? 12 : 7 }); return;
    }
    const tall = H * (this.big ? 0.27 : 0.25), tw = Math.min((W - 16) / Math.max(1, others.length) - 14, tall * 1.25), gap = (W - 8) / Math.max(1, others.length);
    others.forEach((k, n) => {
      const x = 4 + gap * (n + 0.5) - tw / 2, y = lead * 0.4, on = pick?.objection === k || pick?.vote === k; if (on) this.poly([x - 10, y - 4, x + tw + 10, y - 4, x + tw + 10, y + tall * 1.32, x - 10, y + tall * 1.32], M.soufre, { line: 3 }); this.temple[k] = this.build(k, x, y, tw, tall, false);
      const p = w.projects[k]!, lone = this.m.seats[p.members[0]!]; this.plate(x + tw / 2, y + tall * 1.2, lone ? `${lone.short} ${Math.round(p.solid)}` : String(Math.round(p.solid)), { size: this.big ? 14 : 10.500, max: gap - 12, bg: on ? M.soufre : M.craie });
      const best = p.pillars.map((v, i) => (p.doubt[i] || v < 0.5 ? -1 : v)), at = best.indexOf(Math.max(...best)); if (w.phase === "vote") this.hot(x + tw / 2, y + tall * 0.6, gap * 0.95, tall * 1.3, { vote: k }); else if (Math.max(...best) > 0) this.hot(x + tw / 2, y + tall * 0.6, gap * 0.95, tall * 1.3, { objection: k, pilier: at }); if (typeof pick?.pilier === "number" && pick.objection === k) { const q = this.temple[k]!.cols[pick.pilier]!; this.poly([q.x - 6, y + tall + 14, q.x + 6, y + tall + 14, q.x, y + tall + 3], M.cinabre, { line: 2 }).setDepth(30); }
    });
    // son propre projet, en grand
    const crew = this.big ? 92 : 58, y = lead * 0.4 + tall * 1.42, bh = H - y - crew * 0.36 - (this.big ? 44 : 32), bw = Math.min(W * (this.big ? 0.56 : 0.72), bh * 2.1), mine = w.mine; if (mine === null) return void this.line(this.m.seats, H - 4, crew);
    this.temple[mine] = this.build(mine, W / 2 - bw / 2, y, bw, bh, true); const step = bw / 5, p = w.projects[mine]!;
    this.temple[mine]!.cols.forEach((q, i) => { const on = pick?.argument === i || pick?.repondre === i, ly = y + bh * 1.07 + (this.big ? 16 : 11); this.plate(q.x, ly, this.m.subjects[w.pillars[i]!.subject] ?? w.pillars[i]!.subject, { size: this.big ? 14 : 10.500, max: step - 10, bg: on ? M.soufre : p.doubt[i] ? "#f3b9a6" : M.craie }).setDepth(130); if (on) this.poly([q.x - 9, y + bh * 0.36, q.x + 9, y + bh * 0.36, q.x, y + bh * 0.36 + 12], M.soufre, { line: 2.5 }).setDepth(40); if (w.phase === "debat") this.hot(q.x, y + bh * 0.72, step, bh * 0.75, p.doubt[i] ? { repondre: i } : { argument: i }); });
    const team = this.m.seats.filter((s) => p.members.includes(s.i)), rest = this.m.seats.filter((s) => !p.members.includes(s.i)); this.line(team, H - 2, crew, { from: 0, to: (W - bw) / 2 + crew * 0.2, max: 2 }); this.line(rest, H - 2, crew, { from: (W + bw) / 2 - crew * 0.2, to: W, max: this.big ? 4 : 2 });
  }
  protected async tell(ev: SceneEvent[]) {
    const w = this.w, mine = w.mine, of = (s?: number) => w.projects.findIndex((p) => p.members.includes(s ?? -1)), size = this.big ? 34 : 24;
    if (ev.some((e) => e.k === "projet")) { this.o.sound("cloche"); this.sparks(this.W / 2, this.H * 0.4, 18); this.veil(M.craie, 0.4); await this.wait(420); return; }
    await this.cascade(ev.filter((e) => e.k !== "vote" && e.k !== "retenu"), async (e) => {
      const a = this.from(e.s), p = this.temple[of(e.s)]; if (e.k === "bafouille" || e.k === "doute-rate") { this.miss(e.s); return; } this.hop(e.s);
      if (e.k === "doute") { const z = this.temple[e.o!]?.cols[e.t!]; if (!z) return; this.o.sound("casse"); await this.toss("fissure", a, z, size, 420); if (e.o === mine) this.shake(6); this.pop(z.x, z.y, "?", M.cinabre, 17); return; }
      const z = p?.cols[e.t!]; if (!z) return; this.o.sound(e.k === "reponse" ? "etincelle" : "pierre"); await this.toss("bulle", a, z, size, 380); this.sparks(z.x, z.y, e.k === "reponse" ? 18 : 9); if (of(e.s) === mine) this.pop(z.x, z.y, "+", M.soufre, 17);
    }, 150);
    await this.cascade(ev.filter((e) => e.k === "vote"), async (e) => { const z = this.temple[e.o!]; if (z) { this.o.sound("compte"); await this.toss("bulletin", this.from(e.s), z, size, 420); this.pop(z.x, z.y, "+", M.craie, 13); } }, 140);
    const best = ev.find((e) => e.k === "retenu"); if (best) { const z = this.temple[best.o!]!; await this.wait(300); this.o.sound("victoire"); this.veil(TEINTES[best.o!]!, 0.7, 600); for (let i = 0; i < 3; i++) { this.sparks(z.x, z.y - 20, 20); await this.wait(220); } }
    await this.wait(420);
  }
}
