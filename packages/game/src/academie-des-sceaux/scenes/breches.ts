import { sceaux } from "@p2/pedagogy/client";
import { QUARTIERS, quartiers } from "../decor";
import { SceauxScene, type Img } from "../scene";
import { TEINTE as T, fill, fondu, hasard, hex, svg, trait } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.BrechesView;
/** Une déchirure dans la nuit : un éclat noir aux bords cassés, de plus en plus large, d'où quelque chose regarde. */
const breche = (k: number) => {
  const r = hasard(k * 7 + 2), h = 5 + k * 5.5, n = 9, P = (s: number) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), m = Math.sin(t * Math.PI) * h; return `${(4 + t * 92).toFixed(1)} ${(50 + s * (m * (i % 2 ? 1.25 : 0.5) + (i && i < n - 1 ? 1.5 : 0)) + (i % 2 ? 4 : -4)).toFixed(1)}`; }), d = `M${[...P(-1), ...P(1).reverse()].join("L")}Z`, g = fondu([[0, "#4a1240"], [1, "#0a0410"]], { r: true });
  const fentes = Array.from({ length: k + 2 }, (_, i) => { const x = 18 + (i / (k + 1)) * 64, s = i % 2 ? 1 : -1, l = 10 + r() * 6 + k * 3; return `M${x.toFixed(1)} ${(50 + s * h * 0.8).toFixed(1)}l${(s * 5).toFixed(1)} ${(s * l * 0.5).toFixed(1)} ${(-s * 7).toFixed(1)} ${(s * l * 0.5).toFixed(1)}`; }).join("");
  const yeux = (k < 2 ? [] : k < 3 ? [50] : k < 4 ? [36, 64] : [28, 50, 72]).map((x) => fill(`M${x - 7} 50C${x - 3} 45 ${x + 3} 45 ${x + 7} 50 ${x + 3} 55 ${x - 3} 55 ${x - 7} 50Z`, "#fffef2") + fill(`M${x} 46.500V53.500L${x + 1.8} 50Z`, "#0a0410")).join("");
  return svg(100, 100, `<defs>${g.def}</defs>` + trait(d + fentes, T.orchidee, 9, 0.25) + trait(fentes, "#ff9ad0", 2.4) + fill(d, g.url) + trait(d, "#ff9ad0", 3) + yeux);
};
/** La ville serrée et ses neuf quartiers. Les brèches s'ouvrent sur les toits ; les équipes courent de l'un à l'autre. */
export class BrechesScene extends SceauxScene {
  private rips: (Img | null)[] = [];
  private get w() { return this.m.world as View; }
  protected override vues() { return [{ vu: "face" as const, camp: false }]; }
  protected art() { return { fond: quartiers(this.W, this.H, sceaux.STREETS), ...Object.fromEntries([1, 2, 3, 4].map((k) => [`breche-${k}`, breche(k)])), fil: svg(100, 100, trait("M10 62 90 38M22 40 32 72M42 34 52 66M62 28 72 60", T.citron, 5)) }; }
  private at(i: number) { const [x, y] = QUARTIERS[i]!; return { x: x * this.W, y: y * (this.W < 520 ? this.H - 22 : this.H), rx: Math.min(this.W * 0.15, 150), ry: Math.min(this.H * 0.12, 90) }; }
  protected draw() {
    const w = this.w, small = this.W < 520, pick = this.m.pick as { at?: number; how?: string } | null; this.fond(); this.ambiance(this.H * 0.55, { c: "o", n: 5 });
    this.rips = w.places.map((p, i) => {
      const { x, y, rx, ry } = this.at(i), on = pick?.at === i, fog = p.wide === null;
      if (p.lost) this.add.ellipse(x, y, rx * 2.1, ry * 2.1, 0x33164a, 0.9).setStrokeStyle(2, hex(T.orchidee), 0.8).setDepth(120); else if (p.wide) this.add.ellipse(x, y, rx * 2, ry * 2, hex(T.orchidee), 0.1 + p.wide * 0.1).setDepth(119); if (fog) this.add.ellipse(x, y, rx * 2.1, ry * 2.1, hex(T.nuit), 0.72).setDepth(121);
      if (!p.near && !p.lost) this.add.ellipse(x, y, rx * 2, ry * 2, hex(T.nuit), 0.34).setDepth(118); else if (!p.lost) this.add.ellipse(x, y, rx * 2, ry * 2).setStrokeStyle(2, hex(T.citron), 0.75).setDepth(118);
      const k = Math.min(4, p.wide ?? 0), rip = k ? this.img(`breche-${k}`, x, y - ry * 0.35, (ry * (1.55 + k * 0.2)) / 100).setDepth(200 + i) : null; if (rip) this.flotte(rip, -3, 1300 + i * 90);
      if (fog) this.text(x, y - ry * 0.3, "?", small ? 20 : 32, T.brume, { weight: 800 }).setDepth(210);
      if (k && !p.lost) for (let q = 0; q < Math.min(6, w.need); q++) this.add.circle(x + (q - (Math.min(6, w.need) - 1) / 2) * 8, y + ry * 0.42, 3, hex(q < p.done ? T.citron : T.abysse)).setStrokeStyle(1, hex(T.aube), 0.8).setDepth(300);
      this.mot(x, y + ry * 0.86, p.lost ? "×" : (this.m.subjects[p.subject] ?? ""), { size: small ? 10.5 : 15, max: rx * 1.7, c: on ? T.citron : p.wide ? "#ffc3df" : T.brume, bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined }).setDepth(810).setAlpha(p.near || p.lost ? 1 : 0.6);
      if (on) this.add.ellipse(x, y, rx * 2.16, ry * 2.16).setStrokeStyle(4, hex(pick?.how === "barrer" ? T.aube : T.citron)).setDepth(800); if (p.near && !p.lost) this.zone(x, y, rx * 2, ry * 2, { at: i });
      const here = this.m.seats.filter((s) => w.agents[s.i]!.at === i).sort((a, b) => Number(b.me) - Number(a.me)), r = small ? 11 : 17; here.slice(0, 3).forEach((s, q) => this.tete(s, x - rx * 0.74 + q * r * 1.5, y + ry * 0.28, s.me ? r * 1.18 : r).forEach((o) => o.setDepth(620 - q))); if (here.length > 3) this.text(x - rx * 0.74 + 3 * r * 1.5 + 2, y + ry * 0.28, `+${here.length - 3}`, small ? 11 : 15, T.porcelaine, { weight: 700 }).setStroke(T.abysse, 3).setDepth(621);
      return rip;
    });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const was = this.w, now = next.world as View, r = this.W < 520 ? 12 : 18, run = this.m.seats.filter((s) => was.agents[s.i]!.at !== now.agents[s.i]!.at).slice(0, 14);
    await Promise.all(run.map(async (s) => { const a = this.at(was.agents[s.i]!.at), b = this.at(now.agents[s.i]!.at), parts = this.tete(s, a.x, a.y, r); parts.forEach((o) => o.setDepth(640)); await this.move([...parts], { x: b.x, y: `+=${b.y - a.y}` }, 460); parts.forEach((o) => o.destroy()); }));
    const acts = ev.filter((e) => ["coud", "barre", "veille", "vacille"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => { await this.pas(i, acts.length); const p = this.at(e.t!), x = p.x + ((i * 37) % 40) - 20; if (e.k === "vacille") { this.o.sound("rate"); this.chiffre(x, p.y, "×", T.corail, 22); return; } this.o.sound(e.k === "coud" ? "frappe" : "pose"); if (e.k === "coud") { const f = this.img("fil", x, p.y - 30, 0.12).setDepth(705); await this.move(f, { y: p.y - p.ry * 0.3, scale: f.scale * 3.6, angle: 20 }, 240, "Back.easeOut"); this.eclats(x, p.y - p.ry * 0.3, "c", 6); await this.move(f, { alpha: 0 }, 200); f.destroy(); } else this.onde(p.x, p.y, p.rx * 1.3, T.aube, 600); }));
    for (const e of ev) {
      if (e.t === undefined || ["coud", "barre", "veille", "vacille"].includes(e.k)) continue; const p = this.at(e.t), rip = this.rips[e.t];
      if (e.k === "refermee") { this.o.sound("apaise"); this.onde(p.x, p.y, p.rx * 1.6, T.citron, 620); this.eclats(p.x, p.y, "c", 14); if (rip) await this.move(rip, { scaleX: 0.01, alpha: 0 }, 360); }
      if (e.k === "recule" && rip) { this.o.sound("lit"); await this.move(rip, { scaleX: rip.scaleX * 0.7, scaleY: rip.scaleY * 0.86 }, 260); }
      if (e.k === "contenue") this.onde(p.x, p.y, p.rx * 1.2, T.aube, 500);
      if (e.k === "passe" || e.k === "ouvre") { this.o.sound("alerte"); const b = this.img("breche-1", p.x, p.y - p.ry * 0.35, 0.05).setDepth(690); this.voile(T.orchidee, 0.25, 300); await this.move(b, { scale: (b.scale * p.ry * 1.8) / 5 }, 420, "Back.easeOut"); }
      if (e.k === "submerge") { this.o.sound("assaut"); this.secoue(12); const g = this.add.ellipse(p.x, p.y, 10, 6, 0x33164a, 0.95).setStrokeStyle(3, hex(T.orchidee)).setDepth(700); await this.move(g, { displayWidth: p.rx * 2.2, displayHeight: p.ry * 2.2 }, 480, "Quad.easeOut"); await this.wait(180); }
    }
    if (ev.some((e) => e.k === "ville-prise")) { this.o.sound("brise"); this.voile(T.orchidee, 0.95, 1000); this.secoue(16); await this.wait(700); } if (ev.some((e) => e.k === "aube-tenue")) { this.voile(T.aube, 0.9, 1100); await this.wait(700); }
    await this.wait(360);
  }
}
