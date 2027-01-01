import { royaume } from "@p2/pedagogy/client";
import { C } from "./bois";
import { BRIQUE, PIEGE } from "./objets";
import { RegleScene, type Art, type Boite, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Le Créateur de jeu : des tours de briques. Trois étages pour un défi dur, et son piège posé dessus. */
export class CreateurScene extends RegleScene {
  private tours: { x: number; y: number; h: number }[] = []; private gens = new Map<number, { x: number; y: number }>();
  private get w() { return this.m.world as royaume.CreateurView; }
  protected lieu(): Lieu { return { ciel: C.ivoire, bande: "#ffeccd", sol: [C.rose, C.ciel], y: 0.56 }; }
  protected art(): Art { return { ...Object.fromEntries(BRIQUE.map((b, i) => [`b${i}`, b])), ...Object.fromEntries(royaume.PIEGES.map((k, i) => [k, PIEGE[i]!])) }; }
  private get pied() { return Math.min(this.ts(70, 130), this.H * 0.24); }
  private couleur(subject: string) { return Object.keys(this.m.subjects).indexOf(subject) >= 0 ? Object.keys(this.m.subjects).indexOf(subject) % 5 : 0; }
  private tour(x: number, y: number, w: number, niveau: number, c: number, piege: string): Boite { const u = w / 100, b = this.add.container(x, y); for (let k = 0; k < niveau; k++) b.add(this.img(`b${(c + k * 0) % 5}`, (k % 2) * 4 * u - 2 * u, -k * 32 * u, u, 0.5, 1)); if (piege !== "simple") b.add(this.img(piege, 0, -(niveau * 32 + 17) * u, u * 0.62, 0.5, 1)); return b; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, y = H - this.pied * 1.05, pick = this.m.pick as Record<string, unknown> | null; this.tours = []; this.gens = this.rang(H - 3, this.pied, { note: (s) => `${s.me ? this.m.words.you : s.short} ${w.pts[s.i]}` });
    if (w.phase === "composer") {
      const n = Number(pick?.niveau ?? 1), t = Number(pick?.t ?? 0), piege = String(pick?.piege ?? "simple"), bw = Math.min(this.ts(150, 300), W * 0.42, (H - this.pied) / 1.75), b = this.tour(W / 2, y - 8, bw, n, this.couleur(w.sujets[t]?.subject ?? ""), piege).setDepth(30); if (!pick || pick.niveau === undefined) b.setAlpha(0.4);
      this.text(W / 2, y - 8 - bw * 0.19, this.m.subjects[w.sujets[t]?.subject ?? ""] ?? "", bw * 0.12, C.ivoire, { w: bw * 0.8 }).setDepth(31); this.text(W / 2 + 0.6, y - 8 - bw * 0.19, this.m.subjects[w.sujets[t]?.subject ?? ""] ?? "", bw * 0.12, C.encre, { w: bw * 0.8 }).setDepth(32);
      if (typeof pick?.part === "number") { const total = royaume.budget(n, piege as royaume.Piege); this.plaque(W / 2 + bw * 0.86, y - bw * 0.5, `${pick.part}`, { size: this.ts(20, 34), bg: C.citron }); this.plaque(W / 2 - bw * 0.86, y - bw * 0.5, `${this.m.words.you} ${total - pick.part}`, { size: this.ts(14, 24), bg: C.menthe, max: bw * 0.8 }); }
      return;
    }
    const vote = w.phase === "voter", list = [...w.defis.map((d, k) => ({ d, k })), ...(vote ? [] : [{ d: null, k: -1 }])], per = Math.min(list.length, Math.max(3, Math.floor(W / this.ts(84, 150)))), rows = Math.ceil(list.length / per), rh = (y - 4) / rows, chosen = pick ? Number(vote ? pick.voix : pick.defi) : null;
    list.forEach(({ d, k }, i) => {
      const r = Math.floor(i / per), n = Math.min(per, list.length - r * per), cw = Math.min(W / n, this.ts(130, 230)), x = W / 2 + ((i % per) - (n - 1) / 2) * cw, by = (r + 1) * rh - this.ts(14, 24), tw = Math.min(cw * 0.66, (rh - this.ts(30, 50)) / 1.75), off = d ? d.de === this.m.me || (!vote && w.joue.includes(k)) : false; this.tours[k < 0 ? w.defis.length : k] = { x, y: by, h: tw * 1.3 };
      if (chosen === k && pick) { const bord = this.ts(4, 6), lx = x - cw * 0.44, ly = by - tw * 1.72, lw = cw * 0.88, lh = tw * 1.72 + this.ts(12, 20); this.tuile(lx, ly, lw, lh, C.citron); this.tuile(lx + bord, ly + bord, lw - 2 * bord, lh - 2 * bord, C.encre, { ep: 0 }); }
      if (d) { const t = this.tour(x, by, tw, d.niveau, this.couleur(d.t.subject), d.piege).setDepth(20); if (off) t.setAlpha(0.45); this.plaque(x, by + this.ts(2, 4), vote ? `${d.voix || ""} ${d.de < 0 ? "?" : this.m.seats[d.de]!.short}`.trim() : `${d.gain} · ${this.m.subjects[d.t.subject] ?? ""}`, { size: this.ts(9.5, 14), max: cw - 6, bg: off ? C.lilas : C.violet }).setDepth(25); }
      else { this.img("couronne", x, by - tw * 0.2, (tw * 0.72) / 80, 0.5, 1).setDepth(20); this.plaque(x, by + this.ts(2, 4), `${w.royal} · ${this.m.words.royal}`, { size: this.ts(9.5, 14), max: cw - 6, bg: C.cerise }).setDepth(25); }
      if (!off) this.hot(x - cw / 2, by - rh + this.ts(12, 20), cw, rh, vote ? { voix: k } : { defi: k });
    });
  }
  protected async tell(ev: RegleEvent[], next: RegleModel) {
    const vite = this.m.seats.length > 6, pub = ev.filter((e) => e.k === "publie");
    if (pub.length) { this.children.list.filter((c) => (c as unknown as Boite).depth === 30).forEach((c) => (c as unknown as Boite).setVisible(false)); const w = next.world as royaume.CreateurView; for (const [k, e] of pub.entries()) { const n = pub.length, cw = Math.min(this.W / n, this.ts(120, 200)), x = this.W / 2 + (k - (n - 1) / 2) * cw, y = this.H - this.pied * 1.1, d = w.defis.find((z) => z.de === e.s) ?? w.defis[k], t = this.tour(x, y - this.H * 0.5, Math.min(cw * 0.66, this.H * 0.3), e.n ?? 1, this.couleur(d?.t.subject ?? ""), e.x ?? "simple").setDepth(300); await this.move(t, { y }, vite ? 160 : 300, "Quad.easeIn"); this.o.sound("pose"); if (w.defis.some((z) => z.de === e.s)) this.plaque(x, y + 4, this.m.seats[e.s!]!.short, { size: this.ts(10, 14), max: cw - 6 }).setDepth(301); } await this.wait(700); }
    for (const e of ev) {
      if (e.k === "defi-reussi" || e.k === "defi-royal") {
        const a = this.gens.get(e.s!), t = this.tours[e.k === "defi-royal" ? this.w.defis.length : e.t!]; if (!a || !t) continue; const s = this.m.seats[e.s!]!, h = this.pied * 0.8, g = this.pion(s, a.x, a.y + h * 0.4, h).setDepth(500); this.o.sound("saut"); await this.saut(g, { x: t.x, y: t.y - t.h * 0.6 }, 40, vite ? 220 : 380); this.o.sound("piece"); this.gain(t.x, t.y - t.h * 0.6 - h, `+${e.n}`);
        await this.wait(vite ? 260 : 760); g.destroy();
      }
      if (e.k === "defi-prefere" || e.k === "defi-aime") { const t = this.tours[e.t!]; if (t) { this.o.sound(e.k === "defi-prefere" ? "couronne" : "piece"); this.pop(t.x, t.y - t.h, e.k === "defi-prefere" ? "couronne" : "etoile", this.ts(0.6, 1)); } const b = this.places.get(e.s!); if (b) this.gain(b.x, b.y, `+${e.n}`); await this.wait(700); }
      if (e.k === "auteur") { const b = this.places.get(e.s!); if (b) { this.o.sound("piece"); this.gain(b.x, b.y, `+${e.n}`, C.menthe); await this.wait(520); } }
      if (e.k === "rien-publie") await this.wait(500);
    }
    await this.wait(200);
  }
}
