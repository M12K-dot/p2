import type { royaume } from "@p2/pedagogy/client";
import { C } from "./bois";
import { DRAPEAU_C, JETON, drapeau } from "./objets";
import { RegleScene, type Art, type Img, type Lieu } from "./scene";
import type { RegleEvent, RegleModel } from "./types";

/** Le Pari intellectuel : chacun plante un drapeau avec son chiffre, et pose ses jetons devant. */
export class PariScene extends RegleScene {
  private col = new Map<number, { x: number; y: number; w: number; h: number; img: Img; mise: Img[] }>();
  private get w() { return this.m.world as royaume.PariView; }
  protected lieu(): Lieu { return { ciel: C.citron, bande: "#ffd21f", sol: [C.lagune, C.violet], y: 0.46 }; }
  protected art(): Art { return { dr: drapeau(DRAPEAU_C[4], "encours"), dr0: drapeau(DRAPEAU_C[0], "encours"), j0: JETON[0]!, j1: JETON[1]!, j2: JETON[4]! }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, all = this.m.seats, per = Math.min(all.length, Math.max(3, Math.floor(W / this.ts(92, 150)))), rows = Math.ceil(all.length / per), rh = H / rows, pick = this.m.pick as { dit?: number; mise?: number } | null; this.col.clear();
    all.forEach((s, i) => {
      const r = Math.floor(i / per), n = Math.min(per, all.length - r * per), cw = Math.min(W / n, this.ts(150, 260)), x = W / 2 + ((i % per) - (n - 1) / 2) * cw, h = Math.min(rh * 0.5, cw * 0.76), y = r * rh + rh * (rows > 1 ? 0.62 : 0.6), v = w.joueurs[s.i]!, dit = s.me && w.annonce ? pick?.dit ?? null : v.dit, mise = s.me && w.annonce ? pick?.mise ?? 0 : v.mise;
      this.ombrePied(x - h * 0.28, y, h * 0.6); const img = this.pion(s, x - h * 0.28, y, h).setDepth(20);
      if (dit !== null) { this.img(s.me ? "dr" : "dr0", x + h * 0.08, y + 2, h / 120, 0.1, 1).setDepth(18); this.text(x + h * 0.36, y - h * 0.56, String(dit), h * 0.27, s.me ? C.ivoire : C.ivoire).setDepth(19); }
      const jw = Math.min(h * 0.42, cw * 0.3), coins: Img[] = []; for (let j = 0; j < mise; j++) coins.push(this.img(`j${s.me ? 0 : 1}`, x - jw * 0.75 + (j % 2) * 2, y + h * 0.24 - j * jw * 0.17, jw / 80).setDepth(24 + j));
      for (let j = 0; j < w.taille; j++) this.img(j < v.faits ? "etoile" : "etoile0", x + jw * 0.35 + j * jw * 0.52, y + h * 0.2, (jw * 0.5) / 80).setDepth(24);
      this.plaque(x, Math.min(y + h * 0.46, (r + 1) * rh - this.ts(9, 14)), `${s.me ? this.m.words.you : s.short} ${v.pts}`, { size: this.ts(10.5, 15), max: cw - 6, bg: s.me ? C.rose : C.violet }).setDepth(30);
      this.col.set(s.i, { x, y, w: cw, h, img, mise: coins }); this.places.set(s.i, { x, y: y - h * 0.98 });
    });
  }
  protected async tell(ev: RegleEvent[], _n: RegleModel) {
    void _n; const a = ev.filter((e) => e.k === "annonce"), r = ev.filter((e) => e.k === "reussi"), fin = ev.filter((e) => ["tenu", "depasse", "manque"].includes(e.k));
    if (a.length) { for (const e of a) { const q = this.col.get(e.s!)!; this.o.sound("pose"); const jw = Math.min(q.h * 0.42, q.w * 0.3); const f = this.img(e.s === this.m.me ? "dr" : "dr0", q.x + q.h * 0.08, q.y + 2, q.h / 120, 0.1, 1).setDepth(18), z = f.scale; f.setScale(z, z * 0.2); void this.move(f, { scaleY: z }, 240, "Back.easeOut"); this.text(q.x + q.h * 0.36, q.y - q.h * 0.56, String(e.n), q.h * 0.27, C.ivoire).setDepth(19); for (let j = 0; j < e.t!; j++) { const c = this.img(`j${e.s === this.m.me ? 0 : 1}`, q.x - jw * 0.75, q.y - q.h * 0.4, jw / 80).setDepth(24 + j); void this.move(c, { y: q.y + q.h * 0.24 - j * jw * 0.17, delay: j * 60 }, 220, "Quad.easeIn"); } await this.wait(this.m.seats.length > 6 ? 120 : 380); } await this.wait(500); }
    if (r.length) { this.o.sound("juste"); for (const e of r) { const q = this.col.get(e.s!)!, jw = Math.min(q.h * 0.42, q.w * 0.3); void this.saut(q.img, { x: q.img.x, y: q.img.y }, q.h * 0.16, 380); this.pop(q.x + jw * 0.35 + (e.n! - 1) * jw * 0.52, q.y + q.h * 0.2, "etoile", (jw * 0.62) / 80); } await this.wait(900); }
    for (const e of fin) {
      const q = this.col.get(e.s!)!; if (e.k === "manque") { for (const c of q.mise) void this.move(c, { alpha: 0 }, 420); await this.wait(this.m.seats.length > 6 ? 60 : 240); continue; }
      this.o.sound(e.k === "tenu" ? "couronne" : "piece"); for (let j = 0; j < Math.min(8, e.n!); j++) { const c = this.img("j2", q.x, q.y, (q.h * 0.3) / 80).setDepth(200 + j); void this.saut(c, { x: q.x + (((j * 37) % 10) / 10 - 0.5) * q.w * 0.8, y: q.y + q.h * 0.3 }, q.h * (0.5 + (j % 3) * 0.2), 460).then(() => c.destroy()); } this.gain(q.x, q.y - q.h, `+${e.n}`, e.k === "tenu" ? C.rose : C.ivoire); await this.wait(this.m.seats.length > 6 ? 260 : 720);
    }
    await this.wait(300);
  }
}
