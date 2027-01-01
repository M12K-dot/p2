import { sceaux } from "@p2/pedagogy/client";
import { sanctuaire } from "../decor";
import { SceauxScene, type Img, type Place } from "../scene";
import { objet } from "../signes";
import { TEINTE as T } from "../trait";
import type { SceneEvent } from "../types";
type View = sceaux.ReliquesView;

/** Sous les racines : l'autel et ses reliques qui flottent, les élèves de dos avec ce qu'ils portent. */
export class ReliquesScene extends SceauxScene {
  private crew = new Map<number, Place>(); private things: { x: number; y: number; img: Img }[] = [];
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.55; }
  protected override vues() { return [{ vu: "dos" as const, camp: false }]; }
  protected art() { return { fond: sanctuaire(this.W, this.H, this.sol), ...Object.fromEntries(sceaux.RELICS.flatMap((id) => [[`rel-${id}`, objet(id)], [`rel-${id}-p`, objet(id, true)]])) }; }
  protected draw() {
    const w = this.w, small = this.W < 520, agents = Math.min(this.H * 0.24, 150), pick = this.m.pick as { take?: number; purify?: number; sell?: number } | null, n = w.altar.length, wide = Math.min(this.W * 0.94, 940), two = small && n > 4; this.fond(); this.ambiance(this.sol, { c: "o", n: 6 });
    this.things = w.altar.map((a, i) => {
      const row = two ? (i < Math.ceil(n / 2) ? 0 : 1) : 0, len = two ? (row ? n - Math.ceil(n / 2) : Math.ceil(n / 2)) : n, k = two && row ? i - Math.ceil(n / 2) : i, gap = wide / len, u = Math.min(gap * 0.92, this.H * (two ? 0.24 : 0.36), 190) / 140, x = this.W / 2 + (k - (len - 1) / 2) * gap, bow = ((k - (len - 1) / 2) / len) ** 2, y = two ? this.H * (row ? 0.43 : 0.15) : this.H * (0.3 + bow * 0.24), on = pick?.take === i;
      const img = this.img(`rel-${a.id}`, x, y, u).setDepth(200 + i); this.flotte(img, i % 2 ? -5 : 5, 1700 + i * 170);
      this.mot(x, y + 62 * u + (small ? 3 : 8), this.m.subjects[a.subject] ?? "", { size: small ? 11 : 15, max: gap * 0.8, c: on ? T.citron : "#f0a8cc", bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined }).setDepth(810);
      if (!a.known) this.text(x + 44 * u, y - 44 * u, "?", small ? 17 : 24, T.aube, { weight: 800 }).setDepth(811);
      if (on) this.choisi(x, y, 58 * u); this.zone(x, y, 124 * u, 150 * u, { take: i }); return { x, y, img };
    });
    this.crew = this.rangee(this.m.seats, this.H + agents * 0.08, agents);
    w.agents.forEach((a, i) => { const p = this.crew.get(i); if (!p) return; const me = i === this.m.me, size = small ? 24 : 36, list = a.bag.slice(-5); list.forEach((b, k) => { const g = this.img(`rel-${b.id}${b.pure ? "-p" : ""}`, p.x + (k - (list.length - 1) / 2) * size * 0.72, p.y - agents * 0.46, size / 140).setDepth(560 + k); if (me && pick && (pick.purify === a.bag.indexOf(b) || pick.sell === a.bag.indexOf(b))) this.choisi(g.x, g.y, size * 0.5, pick.sell !== undefined ? T.aube : T.citron); }); this.mot(p.x, this.H - (small ? 35 : 14), String(a.points), { size: small ? 11 : 15, c: me ? T.citron : T.brume }).setDepth(590); });
  }
  protected async tell(ev: SceneEvent[]) {
    const of = (s = 0) => this.crew.get(s) ?? { x: this.W / 2, y: this.H * 0.86 }, acts = ev.filter((e) => ["prend", "trop-tard", "rate", "purifie", "purifie-rate", "rend"].includes(e.k)), size = this.W < 520 ? 0.36 : 0.5;
    await Promise.all(acts.map(async (e, i) => {
      await this.pas(i, acts.length); const p = of(e.s), t = e.t === undefined ? null : this.things[e.t];
      if (e.k === "prend" && t) { const g = this.img(`rel-${e.x}`, t.x, t.y, size * 1.4).setDepth(700); this.o.sound("lit"); this.onde(t.x, t.y, 70, "#f0a8cc"); this.tweens.add({ targets: t.img, alpha: 0.25, duration: 200 }); await this.move(g, { x: p.x, y: p.y - 26, scale: g.scale * 0.55 }, 520, "Cubic.easeInOut"); this.eclats(p.x, p.y - 26, "o", 7); g.destroy(); return; }
      if (e.k === "purifie") { const g = this.img(`rel-${e.x}`, p.x, p.y - 20, size).setDepth(700); await this.move(g, { y: p.y - 70, scale: g.scale * 1.5 }, 320, "Back.easeOut"); g.destroy(); const h = this.img(`rel-${e.x}-p`, p.x, p.y - 70, size * 1.5).setDepth(701); this.o.sound("apaise"); this.onde(h.x, h.y, 90, T.citron, 520); this.eclats(h.x, h.y, "c", 12); await this.wait(360); await this.move(h, { alpha: 0, y: p.y - 20 }, 220); return; }
      if (e.k === "rend") { this.o.sound("indice"); this.chiffre(p.x, p.y, `+${e.n}`, T.aube, 22); return; }
      this.o.sound("rate"); this.chiffre(p.x, p.y, e.k === "trop-tard" ? "…" : "×", e.k === "trop-tard" ? T.brume : T.corail, 22);
    }));
    const pay = ev.filter((e) => ["mord", "perdue", "rente", "saigne", "sable", "sable-noir"].includes(e.k));
    await Promise.all(pay.map(async (e, i) => { await this.wait(Math.min(i, 10) * 90); const p = of(e.s), bad = ["mord", "perdue", "saigne", "sable-noir"].includes(e.k); if (e.k === "mord") { this.o.sound("assaut"); this.onde(p.x, p.y, 60, T.orchidee); if (e.s === this.m.me) this.secoue(6); } if (e.k === "perdue") this.o.sound("brise"); this.chiffre(p.x + (bad ? 18 : -14), p.y + 6, e.k === "perdue" ? "×" : `${bad ? "-" : "+"}${e.n}`, bad ? T.corail : T.citron, e.k.startsWith("sable") ? 28 : 19); }));
    await this.wait(700);
  }
}
