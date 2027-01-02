import type { IndustrieView } from "@p2/pedagogy/client";
import { M, b, c, g, hex, svg } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

const JOBS = [["doux", "outils", { produire: "doux" }], ["fort", "centrale", { produire: "fort" }], ["replanter", "pousse", { replanter: true }], ["filtrer", "filtre", { filtrer: true }]] as const satisfies readonly (readonly [string, Objet, object])[];
const mix = (a: string, z: string, k: number) => { const x = hex(a), y = hex(z), q = (s: number) => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * k); return `#${((q(16) << 16) | (q(8) << 8) | q(0)).toString(16).padStart(6, "0")}`; };
/** L'Industrialisation : une forêt et une rivière que l'on voit reculer ou revenir, des ateliers sur la rive. */
export class ValleeScene extends SparkScene {
  private get w() { return this.m.world as IndustrieView; }
  private shops = new Map<number, { x: number; y: number }>(); private wood = { x: 0, y: 0 }; private stream = { x: 0, y: 0 }; private heap = { x: 0, y: 0 }; private trees: Phaser.GameObjects.Image[] = [];
  protected needs() { return ["outils", "centrale", "pousse", "filtre", "caisse", "ateliers", "fumee", "feuille", "nuage"] as const; }
  protected override own() { return { arbre: svg(60, 100, b("M26 62H34V98H26Z", M.terre) + b("M30 4 54 38H44L58 66H2L16 38H6Z", M.malachite) + g(20, 58, 28, 40, 4) + g(24, 34, 30, 18, 4)), souche: svg(60, 40, b("M14 14H46L50 38H10Z", M.terre) + c(30, 14, 0, M.argile, 0) + b("M14 14C14 8 46 8 46 14 46 20 14 20 14 14Z", M.argile, 2.4)) }; }
  protected override poses(): Pose[] { return [{ kind: "pioche", tool: "pioche" }]; }
  protected override sky() { return mix("#c9b58f", "#bfe0d4", Math.min(1, Math.min(this.w.forest, this.w.river) / 75)); }
  protected draw() {
    const w = this.w, { W, H } = this, pads = H * (this.big ? 0.27 : 0.3), head = this.big ? 56 : 36, land = head + (H - pads - head) * 0.44, foot = H - pads - 4, pick = this.m.pick as Record<string, unknown> | null, life = w.forest / 100, clean = w.river / 100;
    for (const [x, s] of [[0.2, 60], [0.72, 46]] as const) this.loop(this.thing("nuage", W * x, head * 1.4, s).setAlpha(0.8), { x: `+=${W * 0.06}` }, 13_000);
    this.poly([-4, land, W * 0.2, land - H * 0.13, W * 0.42, land - H * 0.02, W * 0.66, land - H * 0.16, W + 4, land - H * 0.03, W + 4, land + 40, -4, land + 40], mix("#9a8a5c", "#8fc08a", life), { line: 3 }); this.stratum(land, mix("#a9905a", M.mousse, life), 3, { amp: 3, cut: M.malachite });
    // la forêt à gauche : vingt arbres quand tout va bien, des souches quand on a trop pris
    const cols = 7, tall = (foot - land) * 0.46; this.wood = { x: W * 0.19, y: land + (foot - land) * 0.4 }; this.trees = []; for (let i = 0; i < 21; i++) { const x = W * 0.03 + (W * 0.33 * ((i % cols) + (Math.floor(i / cols) % 2) * 0.5)) / cols, y = land + (foot - land) * (0.28 + Math.floor(i / cols) * 0.27), alive = (i * 8) % 21 < Math.round(life * 21), q = this.add.image(x, y, alive ? "arbre" : "souche").setOrigin(0.5, 1).setScale((alive ? tall / 100 : tall / 130) / this.res).setDepth(10 + Math.floor(i / cols)); if (alive) { this.trees.push(q); this.loop(q, { angle: 1.6 }, 1500 + ((i * 97) % 600)); } }
    // la rivière au milieu : claire, puis brune
    const rx = W * 0.44, rw = W * 0.085, flow = this.add.graphics(), bank = (k: number, o: number) => { flow.beginPath(); for (let i = 0; i <= 14; i++) { const y = land - 2 + ((foot - land + 10) * i) / 14, x = rx + Math.sin(i * 0.6) * W * 0.025 - rw * (0.4 + i * 0.045) * k + o; if (i) flow.lineTo(x, y); else flow.moveTo(x, y); } for (let i = 14; i >= 0; i--) { const y = land - 2 + ((foot - land + 10) * i) / 14; flow.lineTo(rx + Math.sin(i * 0.6) * W * 0.025 + rw * (0.4 + i * 0.045) * k + o, y); } flow.closePath(); flow.fillPath(); }; flow.fillStyle(hex(M.basalte)); bank(1.12, 0); flow.fillStyle(hex(mix("#6d5a35", "#4aa7c0", clean))); bank(1, 0); this.stream = { x: rx, y: (land + foot) / 2 }; for (let i = 0; i < 5; i++) { const q = this.add.graphics(); q.fillStyle(0xf1f4ea, 0.3 + clean * 0.5); const y = land + 8 + i * ((foot - land) / 6); q.fillTriangle(rx - 10, y, rx + 14, y + 2, rx - 2, y + 5); this.loop(q, { y: (foot - land) / 6 }, 1100, { yoyo: false, ease: "Linear" }); }
    // les ateliers : à chacun le sien, avec sa pile de caisses
    const list = this.m.seats.slice(0, this.big ? 10 : 8), per = Math.ceil(list.length / 2), sw = (W * 0.48) / Math.max(2, per), size = Math.min(sw * 0.92, (foot - land) * 0.5, 104); this.shops = new Map();
    list.forEach((s, k) => { const x = W * 0.51 + sw * ((k % per) + 0.5), y = land + (foot - land) * (k < per ? 0.46 : 0.96), shop = w.shops[s.i]!; this.thing("ateliers", x, y, size, 0.5, 1).setDepth(20 + k); if (shop.filter) this.thing("filtre", x + size * 0.3, y - size * 0.72, size * 0.3).setDepth(40 + k); else this.loop(this.thing("fumee", x + size * 0.22, y - size * 0.92, size * 0.42).setDepth(19).setAlpha(0.7), { y: `-=6` }, 1000); const img = this.artisan(s, x - size * 0.34, y + 3, size * 0.72).setDepth(30 + k); this.crew.set(s.i, { x: x - size * 0.34, y: y - size * 0.4, img }); this.plate(x + size * 0.18, y - size * 0.12, String(Math.round(shop.goods)), { size: this.big ? 14 : 11, bg: s.me ? M.soufre : M.craie }).setDepth(50 + k); this.shops.set(s.i, { x, y: y - size * 0.4 }); });
    // les biens de la vallée, puis l'état de la nature
    const gw = W - (this.big ? 40 : 20), gy = 7, gh = this.big ? 22 : 15; this.gauge((W - gw) / 2, gy, gw, gh, w.made / w.quota, M.cuivre); this.thing("caisse", (W - gw) / 2 + gh * 0.6, gy + gh / 2, gh * 1.7).setDepth(30); this.plate(W / 2, gy + gh / 2, `${Math.round(w.made)}/${Math.round(w.quota)}`, { size: this.big ? 15 : 11, bg: M.craie }).setDepth(31); this.heap = { x: W / 2, y: gy + gh };
    const nw = W * 0.3, ny = head + (this.big ? 4 : 0); this.gauge(W * 0.04, ny, nw, this.big ? 17 : 12, life, w.forest < 30 ? M.cinabre : M.malachite, 4); this.thing("feuille", W * 0.04, ny + (this.big ? 8 : 6), this.big ? 34 : 24); this.gauge(W * 0.39, ny, nw * 0.8, this.big ? 17 : 12, clean, w.river < 30 ? M.cinabre : M.cobalt, 4);
    const gp = this.big ? 14 : 6, pw = Math.min(210, (W - gp * 5) / 4), px = (W - pw * 4 - gp * 3) / 2, mine = w.mine === null ? null : w.shops[w.mine]!; JOBS.forEach(([k, icon, choice], i) => this.slab(px + i * (pw + gp), H - pads + 8, pw, pads - 16, { icon, label: this.m.subjects[w.jobs[k].subject] ?? w.jobs[k].subject, count: i === 0 ? `+${w.soft}` : i === 1 ? `+${w.hard}` : i === 3 && mine ? `${mine.filter}/${w.filterMax}` : undefined, on: i < 2 ? pick?.produire === k : !!pick?.[k], off: i === 3 && (!mine || mine.filter >= w.filterMax), choice, friends: this.mates((x) => (i < 2 ? x.produire === k : !!x[k])) }));
  }
  protected async tell(ev: SceneEvent[]) {
    const at = (i?: number) => this.shops.get(i ?? -1) ?? { x: this.W * 0.9, y: this.H * 0.4 };
    await this.cascade(ev.filter((e) => e.s !== undefined), async (e) => {
      const a = at(e.s), me = e.s === this.m.me; if (["arret", "plant-rate", "filtre-rate"].includes(e.k)) { this.o.sound(me ? "rate" : "compte"); this.pop(a.x, a.y, "×", M.cinabre, me ? 17 : 12); return; }
      this.tag(a.x, a.y + 16, e.s);
      if (e.k === "plante") { this.o.sound("goutte"); await this.toss("pousse", a, { x: this.wood.x + ((e.s! * 37) % 60) - 30, y: this.wood.y }, this.big ? 40 : 28, 420); this.sparks(this.wood.x, this.wood.y, 9, M.mousse); return; }
      if (e.k === "filtre") { this.o.sound("cloche"); this.sparks(a.x, a.y, 14, M.vert); this.pop(a.x, a.y, "+", M.mousse, 16); return; }
      const hard = e.k === "fort"; this.o.sound(hard ? "vapeur" : "marteau"); if (hard) for (let k = 0; k < 3; k++) { const f = this.thing("fumee", a.x + 8, a.y - 10, 30).setDepth(500); void this.move(f, { y: a.y - 80 - k * 14, x: a.x + 24 * (k - 1), alpha: 0 }, 760); }
      const cut = hard ? this.trees.splice(-2) : []; if (cut.length) void this.move(cut, { angle: 80, alpha: 0 }, 420, "Quad.easeIn"); await this.toss("caisse", a, this.heap, hard ? 36 : 26, 420); if (me) this.pop(a.x, a.y, `+${e.n}`.replace(".", ","), M.soufre, 17);
    }, 140);
    const dead = ev.find((e) => e.k === "epuise"); if (dead) { this.o.sound("eteint"); this.shake(12); this.veil(M.terre, 0.85, 900); await this.wait(700); return; }
    if (ev.some((e) => e.k === "repousse")) { this.o.sound("souffle"); const z = [this.wood, this.stream]; for (const q of z) this.sparks(q.x, q.y, 12, M.mousse); await this.wait(260); }
    if (ev.some((e) => e.k === "alerte")) { this.o.sound("eteint"); this.veil(M.cinabre, 0.35, 500); this.shake(5); }
    await this.wait(420);
  }
}
