import type { EnergieView } from "@p2/pedagogy/client";
import { M, svg } from "./mineral";
import { OBJETS, type Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

const TOWN = ["marche", "ateliers", "maisons", "ecole", "puits", "hopital"] as const satisfies readonly Objet[], POWER = ["moulin", "miroirs", "barrage", "centrale"] as const satisfies readonly Objet[], SKY = ["soleil", "vent", "pluie", "nuage"] as const satisfies readonly Objet[];
/** Une part de courant s'écrit en dizaines : « 17 » se lit mieux que « 1,65 ». */
const U = (x: number) => String(Math.round(x * 10));
/** Le même quartier, lumières éteintes : chaque pigment tire vers la nuit. */
const dark = (k: Objet) => svg(100, 100, OBJETS[k].replace(/#[0-9a-f]{6}/g, (x) => { const n = Number.parseInt(x.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255], l = (v[0]! * 0.3 + v[1]! * 0.6 + v[2]! * 0.1) * 0.32; return `#${[l + 18, l + 24, l + 40].map((q) => Math.round(q).toString(16).padStart(2, "0")).join("")}`; }));
/** La Crise énergétique : la ville le soir, ses six quartiers sur un même fil, les quatre sources dans la roche. */
export class ReseauScene extends SparkScene {
  private get w() { return this.m.world as EnergieView; }
  private town: { x: number; y: number; img: Phaser.GameObjects.Image }[] = []; private src: { x: number; y: number }[] = []; private jar = { x: 0, y: 0 };
  protected needs() { return [...TOWN, ...POWER, ...SKY, "jarre", "coeur", "fumee", "lac"] as const; }
  protected override own() { return Object.fromEntries(TOWN.map((k) => [`${k}-noir`, dark(k)])); }
  protected override poses(): Pose[] { return [{ kind: "cle", tool: "cle" }]; }
  protected override sky() { return ["#8fbfd9", "#a9cfd0", "#5d7488", "#7f97a0"][this.w.sky]!; }
  protected draw() {
    const w = this.w, { W, H } = this, pads = H * (this.big ? 0.29 : 0.31), strip = this.big ? 86 : 58, ground = H - pads - strip - 8, pick = this.m.pick as { source?: number; eco?: number } | null, bar = this.big ? 46 : 32;
    // le ciel de la manche, et celui d'après en petit
    const sun = this.thing(SKY[w.sky]!, W * 0.5, H * 0.17 + 8, Math.min(H * 0.25, 120)); this.loop(sun, w.sky === 0 ? { angle: 30 } : { x: `+=${W * 0.05}` }, 4200);
    if (w.next !== null) { this.poly([W * 0.5 + 52, H * 0.12, W * 0.5 + 64, H * 0.17, W * 0.5 + 52, H * 0.22], M.basalte); this.thing(SKY[w.next]!, W * 0.5 + 90, H * 0.17, Math.min(H * 0.14, 62)).setAlpha(0.85); }
    this.poly([-4, ground - H * 0.16, W * 0.24, ground - H * 0.27, W * 0.5, ground - H * 0.15, W * 0.8, ground - H * 0.29, W + 4, ground - H * 0.17, W + 4, ground + 9, -4, ground + 9], M.malachite, { line: 3 }); this.stratum(ground - 4, M.fonte, 8, { amp: 2, cut: M.cendre }); this.stratum(H - pads - 6, M.terre, 9, { amp: 2, cut: M.argile });
    if (w.smoke) for (let i = 0; i < w.smoke; i++) this.loop(this.thing("fumee", ((i + 0.6) * W) / (w.smokeMax + 0.4), bar + H * 0.12 + (i % 2) * 14, Math.min(120, W * 0.24)).setAlpha(0.7), { x: `+=${18 + i * 5}` }, 3800 + i * 500);
    // moral, jarres et lac : trois jauges en tête
    const cell = W / 3, y = bar * 0.55, g = (x: number, icon: Objet, part: number, fill: string, label: string) => { const s = bar * 0.95, img = this.thing(icon, x + s * 0.55, y, s); this.gauge(x + s * 1.12, y - bar * 0.2, cell - s * 1.3 - 6, bar * 0.4, part, fill); this.text(x + s * 1.12 + (cell - s * 1.3 - 6) / 2, y, label, this.big ? 14 : 10.500, M.craie, { weight: 850 }); return img; };
    g(4, "coeur", w.moral / w.moralMax, w.moral / w.moralMax < 0.35 ? M.cinabre : M.cuivre, String(w.moral)); g(cell + 4, "jarre", w.jars ? w.stored / w.jars : 0, "#b38a00", U(w.stored)); g(cell * 2 + 4, "lac", w.lake / w.lakeMax, M.cobalt, U(w.lake)); this.jar = { x: cell + 4 + bar * 0.5, y };
    // les quartiers : allumés ils brillent, éteints ils ne sont plus que des silhouettes
    const n = 6, size = Math.min((W - 8) / n, H * 0.29, 132), gap = (W - 8) / n, wire = this.add.graphics(); wire.lineStyle(3, 0x20242d);
    this.town = TOWN.map((k, i) => {
      const q = w.quarters[i]!, x = 4 + gap * (i + 0.5), base = ground + (i % 2) * 5, on = pick?.eco === i, mid = base - size * 0.52; if (q.lit) this.add.circle(x, mid, size * 0.56, 0xf3cf3c, 0.28);
      const img = this.thing(q.lit ? k : `${k}-noir`, x, base, size * 0.98, 0.5, 0.92); if (i) { const px = 4 + gap * (i - 0.5); wire.beginPath(); for (let z = 0; z <= 8; z++) { const u = z / 8, yy = ground - size * 0.98 + Math.sin(u * Math.PI) * 9; if (z) wire.lineTo(px + (x - px) * u, yy); else wire.moveTo(px, yy); } wire.strokePath(); }
      this.plate(x, base + 5, U(q.need), { size: this.big ? 14 : 11, bg: on ? M.soufre : q.lit ? M.craie : M.cinabre }).setDepth(50); if (on) this.poly([x - 8, mid - size * 0.62, x + 8, mid - size * 0.62, x, mid - size * 0.5], M.soufre, { line: 3 }).setDepth(60);
      this.friends(this.mates((c) => c.eco === i), x - size * 0.4, mid - size * 0.3); this.hot(x, mid, gap, size, { eco: i }); return { x, y: mid, img };
    });
    const gp = 7, pw = Math.min(200, (W - gp * 5) / 4), x0 = (W - pw * 4 - gp * 3) / 2, py = H - pads + 8;
    this.src = POWER.map((k, i) => { const s = w.sources[i]!, x = x0 + i * (pw + gp); this.slab(x, py, pw, pads - 16, { icon: k, label: this.m.subjects[s.subject] ?? s.subject, count: s.closed ? "×" : `+${U(s.out)}`, on: pick?.source === i, off: s.closed, choice: { source: i }, friends: this.mates((c) => c.source === i) }); return { x: x + pw / 2, y: py + pads * 0.35 }; });
    // l'équipe au travail, devant les sources
    this.line(this.m.seats, H - pads - 1, strip * 0.66, { from: 8, to: W - 8, max: this.big ? 14 : 9 });
  }
  protected async tell(ev: SceneEvent[]) {
    await this.cascade(ev.filter((e) => ["courant", "panne", "economie", "economie-ratee"].includes(e.k)), async (e) => {
      this.hop(e.s); if (e.k === "panne" || e.k === "economie-ratee") { this.miss(e.s); return; }
      if (e.k === "courant") { const a = this.src[e.t!]!; this.o.sound(["roue", "etincelle", "goutte", "vapeur"][e.t!] as "roue"); this.pop(a.x, a.y - 10, `+${U(e.n!)}`, M.soufre, 15); await this.bolt(a, this.jar); } else { const z = this.town[e.t!]!; this.o.sound("compte"); this.pop(z.x, z.y, "-", M.mousse, 18); await this.wait(200); }
    }, 130);
    for (const e of ev) { if (e.k === "fumee") { this.o.sound("vapeur"); const f = this.thing("fumee", this.src[3]!.x, this.src[3]!.y, 40).setDepth(600); await this.move(f, { y: this.H * 0.16, scale: f.scale * 3, alpha: 0.7 }, 640); } if (e.k === "etouffe") { this.veil(M.fonte, 0.8, 600); await this.wait(280); } }
    // le courant part de l'hôpital vers le marché : ce qui manque manque au bout du fil
    for (let i = 5; i >= 0; i--) { const z = this.town[i]!, off = ev.find((e) => e.k === "eteint" && e.t === i); await this.wait(110); if (off) { this.o.sound("eteint"); z.img.setTexture(`${TOWN[i]}-noir`); this.pop(z.x, z.y - 14, `-${off.n}`, M.cinabre, 17); this.shake(3); await this.wait(150); } else { z.img.setTexture(TOWN[i]!); this.sparks(z.x, z.y - 10, 5); } }
    if (ev.some((e) => e.k === "tout-allume")) { this.o.sound("etincelle"); this.veil(M.soufre, 0.4); }
    await this.wait(480);
  }
  private async bolt(a: { x: number; y: number }, z: { x: number; y: number }) { if (this.o.reduced) return; const q = this.add.graphics().setDepth(700); for (const [w, c] of [[8, 0x20242d], [4, 0xf3cf3c]] as const) { q.lineStyle(w, c); q.beginPath(); q.moveTo(a.x, a.y); for (let i = 1; i < 6; i++) q.lineTo(a.x + ((z.x - a.x) * i) / 6 + (i % 2 ? 13 : -13), a.y + ((z.y - a.y) * i) / 6); q.lineTo(z.x, z.y); q.strokePath(); } await this.wait(170); q.destroy(); }
}
