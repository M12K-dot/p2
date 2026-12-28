import type { sceaux } from "@p2/pedagogy/client";
import { cour } from "../decor";
import { SILHOUETTES, type FleauLook } from "../fleaux";
import { SceauxScene, type Img, type Place } from "../scene";
import { sceauSvg, traceSvg } from "../signes";
import { LUMIERE, TEINTE as T, hex } from "../trait";
import type { SceneEvent, SceneModel } from "../types";

type View = sceaux.ExorcismeView;
/** La cour, un fléau devant le cercle, ses signes qui flottent, et l'éventail des cinq sceaux. */
export class ExorcismeScene extends SceauxScene {
  private crew = new Map<number, Place>(); private bete!: Img; private seals: Img[] = [];
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.56; }
  private look(at = this.w.at, nature: number | null = null): FleauLook { return { forme: SILHOUETTES[at % SILHOUETTES.length]!, nature, seed: 3 + at }; }
  protected override fleaux() { const n = this.w.total; return Array.from({ length: n }, (_, i) => this.look(i)).concat(this.w.possible.length === 1 ? [this.look(this.w.at, this.w.possible[0]!)] : []); }
  protected art() { return { fond: cour(this.W, this.H, this.sol), ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => [`trace-${k}`, traceSvg(k)])), petit: sceauSvg(0) }; }
  private centre() { const h = Math.min(this.H * 0.56, this.W * 0.62); return { x: this.W / 2, y: this.sol + this.H * 0.05, h }; }
  private place(k: number) { const n = Math.min(this.W, 620), a = (k - 2) * 0.23; return { x: this.W / 2 + Math.sin(a) * n * 0.92, y: this.H * 0.735 - (1 - Math.cos(a)) * n * 0.32 + this.H * 0.0, r: Math.min(n * 0.078, this.H * 0.085) }; }
  protected draw() {
    const w = this.w, c = this.centre(), known = w.possible.length === 1 ? w.possible[0]! : null, agents = Math.min(this.H * 0.21, 130), small = this.W < 520; this.fond(); this.ambiance(this.sol);
    this.bete = this.fleau(this.look(w.at, known), c.x, c.y, c.h).setDepth(100); this.flotte(this.bete, -6);
    // vie du fléau : un arc au-dessus de lui
    this.arc(c.x, c.y - c.h * 0.42, c.h * 0.56, w.hp / Math.max(1, w.max), known === null ? T.orchidee : LUMIERE[known]!, { w: 6, from: 215, to: 325 }).setDepth(120);
    // ses signes, à gauche et à droite ; ceux qu'on ignore restent un point d'interrogation
    [0, 1].forEach((i) => { const x = c.x + (i ? 1 : -1) * Math.min(this.W * 0.36, c.h * 0.74), y = c.y - c.h * 0.62, r = small ? 25 : 38, s = w.signs[i], ring = this.add.circle(x, y, r, hex(T.abysse), 0.62).setStrokeStyle(1.6, hex(s === undefined ? T.brume : T.aube)).setDepth(130), inner = s === undefined ? this.text(x, y, "?", r, T.brume).setDepth(131) : this.img(`trace-${s}`, x, y, (r * 1.35) / 100).setDepth(131); this.flotte([ring, inner], i ? 5 : -5, 2600); });
    w.past.forEach((k, i) => this.img(`sceau-${k}`, this.W - 24 - i * 34, 24, 0.24).setDepth(130)); for (let i = w.at; i < w.total; i++) this.add.circle(this.W - 24 - i * 34, 24, 13).setStrokeStyle(1.4, hex(T.brume), i === w.at ? 1 : 0.5);
    const pick = this.m.pick as { seal?: number } | null; this.seals = [0, 1, 2, 3, 4].map((k) => {
      const p = this.place(k), on = pick?.seal === k, i = this.img(`sceau-${k}${on ? "-on" : ""}`, p.x, p.y, (p.r * (on ? 2.3 : 2)) / 120).setDepth(560), t = w.tried.find((x) => x.seal === k);
      if (on) this.choisi(p.x, p.y, p.r * 1.2, LUMIERE[k]);
      this.mot(p.x, p.y + p.r * 1.18, this.m.subjects[w.seals[k]!.subject] ?? "", { size: small ? 10.5 : 14, max: p.r * 2.15, c: LUMIERE[k] }).setDepth(810);
      if (t) { const x = p.x + p.r * 0.76, y = p.y - p.r * 0.76; this.add.circle(x, y, 10, hex(t.eff === 2 ? T.citron : t.eff === 1 ? T.brume : T.orchidee)).setDepth(571); this.text(x, y, t.eff === 2 ? "×2" : t.eff === 1 ? "×1" : "½", 11, T.abysse, { weight: 800 }).setDepth(572); }
      this.amis(p.x - p.r * 0.9, p.y - p.r * 0.95, (c) => c.seal === k); this.zone(p.x, p.y, p.r * 2.2, p.r * 2.6, { seal: k }); return i;
    });
    this.cercle(this.W / 2, this.H * 0.93, Math.min(this.W * 0.46, 420), this.H * 0.075, w.circle, w.circleMax).setDepth(490);
    this.crew = this.rangee(this.m.seats, this.H + agents * 0.2, agents); w.agents.forEach((a, i) => { const p = this.crew.get(i); if (a.aura && p) this.img("grain-c", p.x, p.y - 26, 1.1).setAlpha(0.7).setDepth(499); });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const c = this.centre(), coeur = { x: c.x, y: c.y - c.h * 0.42 }, of = (s = 0) => this.crew.get(s) ?? { x: this.W / 2, y: this.H, img: null as unknown as Img }, big = Math.min(0.6, this.W / 900 + 0.18);
    const acts = ev.filter((e) => ["lit", "lit-rate"].includes(e.k)), hits = ev.filter((e) => ["frappe", "frappe-juste", "frappe-avalee", "sceau-brise"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => { await this.pas(i, acts.length); const a = of(e.s); if (e.k === "lit") { this.o.sound("lit"); const l = this.add.line(0, 0, a.x, a.y, coeur.x, coeur.y, hex(T.aube), 0.7).setOrigin(0).setLineWidth(2).setDepth(400); await this.move(l, { alpha: 0 }, 460); l.destroy(); } else this.chiffre(a.x, a.y, "×", T.corail, 20); }));
    const sign = ev.find((e) => e.k === "signe"); if (sign) { this.onde(coeur.x, coeur.y, c.h * 0.7, T.aube); const t = this.img(`trace-${sign.n}`, coeur.x, coeur.y, 0.3).setDepth(720); await this.move(t, { scale: t.scale * 3.4, alpha: 0.95 }, 420, "Back.easeOut"); await this.wait(380); t.destroy(); }
    await Promise.all(hits.map(async (e, i) => {
      await this.pas(i, hits.length); const a = of(e.s), k = e.t!, j = ((i * 41) % 60) - 30;
      if (e.k === "sceau-brise") return this.rate(a, `sceau-${k}`, big);
      await this.lancer(`sceau-${k}-on`, a, { x: coeur.x + j, y: coeur.y + j / 2 }, { c: String(k), u: big });
      this.o.sound(e.k === "frappe-juste" ? "forte" : "frappe"); this.onde(coeur.x + j, coeur.y + j / 2, e.k === "frappe-juste" ? c.h * 0.6 : c.h * 0.3, LUMIERE[k]!); this.eclats(coeur.x + j, coeur.y + j / 2, String(k), e.k === "frappe-juste" ? 12 : 6);
      this.chiffre(coeur.x + j, coeur.y - 20, String(e.n), e.k === "frappe-juste" ? T.citron : e.k === "frappe-avalee" ? "#f0a8cc" : T.porcelaine, e.k === "frappe-juste" ? 32 : 22); if (e.k === "frappe-juste") { this.secoue(5); this.tweens.add({ targets: this.bete, x: this.bete.x + 10, duration: 50, yoyo: true, repeat: 2 }); }
    }));
    for (const e of ev) {
      if (e.k === "accord") { this.chiffre(coeur.x, coeur.y + 30, `×${e.n}`, LUMIERE[e.t!]!, 28); await this.wait(180); }
      if (e.k === "nourri") { this.voile(T.orchidee, 0.3); await this.move(this.bete, { scale: this.bete.scale * 1.12 }, 260, "Back.easeOut"); this.chiffre(coeur.x, coeur.y - 40, `+${e.n}`, "#f0a8cc", 24); }
      if (e.k === "assaut") { this.o.sound("assaut"); const y = this.bete.y; await this.move(this.bete, { y: y + this.H * 0.12, scale: this.bete.scale * 1.22 }, 240, "Quad.easeIn"); this.secoue(10); this.voile(T.orchidee, 0.45); this.chiffre(this.W / 2, this.H * 0.86, `-${e.n}`, T.corail, 30); await this.move(this.bete, { y, scale: this.bete.scale / 1.22 }, 300); }
      if (e.k === "etourdi") { this.tweens.add({ targets: this.bete, angle: { from: -5, to: 5 }, duration: 130, yoyo: true, repeat: 2 }); await this.wait(420); }
      if (e.k === "change") { this.o.sound("alerte"); this.voile(T.orchidee, 0.7, 700); await this.move(this.bete, { scaleX: 0 }, 260); this.bete.setTexture(this.fleau(this.look(this.w.at), -999, 0, 10).texture.key); await this.move(this.bete, { scaleX: this.bete.scaleY }, 260); }
      if (e.k === "apaise") { this.o.sound("apaise"); const s = this.img(`sceau-${e.t}-on`, coeur.x, coeur.y, 0.2).setDepth(730); await this.move(s, { scale: s.scale * 9, angle: 72 }, 460, "Back.easeOut"); this.eclats(coeur.x, coeur.y, String(e.t), 16); await this.move(this.bete, { alpha: 0, y: this.bete.y - 50, scaleX: this.bete.scaleX * 0.5 }, 480); await this.move(s, { alpha: 0, scale: s.scale * 1.3 }, 300); }
      if (e.k === "arrive") { const n = (next.world as View).at, b = this.fleau(this.look(n), c.x, c.y, c.h).setAlpha(0).setDepth(100); this.o.sound("alerte"); await this.move(b, { alpha: 1, y: { from: c.y + 30, to: c.y } }, 620); }
      if (e.k === "cercle-rompu") { this.o.sound("brise"); this.voile("#fffef2", 0.9, 700); this.secoue(16); await this.wait(500); }
      if (e.k === "aube") { this.voile(T.aube, 0.9, 1100); await this.wait(700); }
    }
    await this.wait(380);
  }
}
