import type { RessourcesView } from "@p2/pedagogy/client";
import { M } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import { TEAMS, type SceneEvent } from "./types";

const KIND = ["bois", "cuivre", "charbon", "sel", "etincelite"] as const satisfies readonly Objet[], SOIL = [M.vert, M.argile, M.cendre, "#dfe9e2", M.cobalt] as const;
const HEX = [-2, -1, 0, 1, 2].flatMap((r) => [-2, -1, 0, 1, 2].filter((q) => Math.abs(q + r) <= 2).map((q) => [q, r] as const));
/** La Course aux ressources : la carte vue de haut, dix-neuf terrains gravés. */
export class CarteScene extends SparkScene {
  private get w() { return this.m.world as RessourcesView; }
  private R = 30;
  protected needs() { return [...KIND, "maisons"] as const; }
  protected override poses(): Pose[] { return [{ kind: "pioche", tool: "pioche" }]; }
  protected override sky() { return M.malachite; }
  private spot(i: number) { const [q, r] = HEX[i]!, top = this.top; return { x: this.W / 2 + (q + r / 2) * this.R * 1.732, y: top + this.R + (r + 2) * this.R * 1.5 }; }
  private get foot() { return this.big ? 74 : 52; }
  private get top() { return Math.max(6, (this.H - this.foot - this.R * 8) / 2); }
  private tile(x: number, y: number, r: number) { return Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + (i * Math.PI) / 3; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }).flat(); }
  protected draw() {
    const w = this.w, { W, H } = this, pick = this.m.pick as { at?: number; troc?: number } | null; this.R = Math.min((H - this.foot - 14) / 8.1, (W - 12) / 8.75, 78); const R = this.R;
    const bg = this.add.graphics(); bg.fillStyle(0x5fb3a1, 0.35); for (let i = 0; i < 46; i++) { const x = (i * 83) % W, y = (i * 47) % H; bg.fillTriangle(x, y, x + 16, y - 2, x + 11, y + 2); }
    w.hexes.forEach((h, i) => {
      const p = this.spot(i), open = w.reach.includes(i), on = pick?.at === i, dead = h.village === null && h.qty === 0;
      this.poly(this.tile(p.x, p.y + 5, R * 0.97), M.basalte); this.poly(this.tile(p.x, p.y, R * 0.96), h.village !== null ? M.craie : dead ? M.fonte : on ? M.soufre : SOIL[h.kind]!, { line: on ? 5 : 2.5 });
      if (open && this.m.can && !on) this.poly(this.tile(p.x, p.y, R * 0.85), M.soufre, { a: 0, line: 3, ink: M.soufre });
      if (h.village !== null) { this.poly([p.x - R * 0.62, p.y + R * 0.36, p.x + R * 0.62, p.y + R * 0.36, p.x + R * 0.5, p.y + R * 0.62, p.x - R * 0.5, p.y + R * 0.62], TEAMS[h.village]!, { line: 2 }); this.thing("maisons", p.x, p.y - R * 0.08, R * 1.12); return; }
      if (dead) { const q = this.add.graphics(); q.lineStyle(3, 0x20242d, 0.8); q.lineBetween(p.x - R * 0.4, p.y - R * 0.1, p.x, p.y + R * 0.14); q.lineBetween(p.x, p.y + R * 0.14, p.x + R * 0.36, p.y - R * 0.2); q.lineBetween(p.x, p.y + R * 0.14, p.x + R * 0.08, p.y + R * 0.5); }
      else { this.thing(KIND[h.kind]!, p.x, p.y - R * 0.16, R * 0.98); this.text(p.x, p.y + R * 0.6, String(h.qty), Math.max(11, R * 0.36), h.kind === 4 ? M.soufre : M.basalte, { weight: 850 }); }
      h.flags.forEach((v, k) => { const x = p.x - R * 0.62 + k * R * 0.28, y = p.y - R * 0.34, q = this.add.graphics().setDepth(60); q.lineStyle(2.5, 0x20242d); q.lineBetween(x, y + R * 0.3, x, y - R * 0.34); this.poly([x, y - R * 0.34, x + R * 0.36, y - R * 0.2, x, y - R * 0.04], TEAMS[v]!, { line: 1.8 }).setDepth(61); });
      this.friends(this.mates((c) => c.at === i), p.x - R * 0.3, p.y - R * 0.2); if (open) this.hot(p.x, p.y, R * 1.6, R * 1.6, { at: i });
    });
    // les villages et leur score, au pied de la carte
    const n = w.villages.length, f = this.foot, pw = W / n;
    w.villages.forEach((v, i) => {
      const x = pw * i, me = i === w.mine; this.poly([x + 3, H - f + 4, x + pw - 3, H - f + 4, x + pw - 3, H + 6, x + 3, H + 6], me ? M.craie : M.fonte, { line: me ? 4 : 2, ink: M.basalte }); this.poly([x + 3, H - f + 4, x + pw - 3, H - f + 4, x + pw - 3, H - f + 11, x + 3, H - f + 11], TEAMS[i]!);
      const who = this.m.seats.filter((s) => v.members.includes(s.i)).sort((a, b) => Number(b.me) - Number(a.me)), shown = who.slice(0, Math.max(1, Math.floor((pw - 56) / 24))), hgt = f - 16;
      shown.forEach((s, k) => { const img = this.artisan(s, x + 22 + k * 22, H - 3, hgt, { kind: "pioche" }).setDepth(100); this.crew.set(s.i, { x: x + 22 + k * 22, y: H - f * 0.7, img }); }); for (const s of who.slice(shown.length)) this.crew.set(s.i, { x: x + 22, y: H - f * 0.7, img: this.artisan(s, x + 22, H, 20, { kind: "pioche" }).setAlpha(0) });
      this.text(x + pw - 10, H - f * 0.42, String(v.score), this.big ? 30 : 21, me ? M.basalte : M.craie, { ox: 1, weight: 850 });
    });
  }
  protected async tell(ev: SceneEvent[]) {
    const v = this.w; await this.cascade(ev.filter((e) => ["creuse", "creuse-rate", "troc", "troc-rate"].includes(e.k)), async (e) => {
      const a = this.from(e.s); if (e.k.endsWith("-rate")) { this.miss(e.s); return; } this.hop(e.s);
      if (e.k === "creuse") { const p = this.spot(e.t!); await this.toss(KIND[v.hexes[e.t!]!.kind]!, a, p, 20, 300); this.o.sound("pierre"); this.sparks(p.x, p.y, 8, M.craie); this.shake(2); this.pop(p.x, p.y - 12, `+${e.n}`, M.craie, 16); await this.toss(KIND[v.hexes[e.t!]!.kind]!, p, a, 28, 420); }
      else if (e.k === "troc") { this.o.sound("compte"); this.thing(KIND[e.t!]!, a.x, a.y - 20, 34).setDepth(700); this.pop(a.x, a.y - 40, "+1", M.mousse, 14); await this.wait(300); }
    }, 170);
    await this.cascade(ev.filter((e) => ["fanion", "part", "epuise", "camp"].includes(e.k)), async (e) => {
      const p = this.spot(e.t!);
      if (e.k === "fanion" || e.k === "camp") { const team = e.k === "camp" ? e.o! : v.villages.findIndex((x) => x.members.includes(e.s!)), q = this.poly([0, -this.R * 1.4, this.R * 0.5, -this.R * 1.2, 0, -this.R], TEAMS[team]!, { line: 2.5 }).setDepth(720); q.setPosition(p.x, p.y - 50); this.o.sound("marteau"); await this.move(q, { y: p.y + this.R * 0.6 }, 260, "Bounce.easeOut"); }
      if (e.k === "part") { const i = v.villages[e.o!]!.members[0]; this.pop(p.x + 14, p.y - 16, `+${e.n}`, TEAMS[e.o!]!, 13); if (i !== undefined) await this.toss(KIND[v.hexes[e.t!]!.kind]!, p, this.from(i), 20, 360); }
      if (e.k === "epuise") { this.o.sound("casse"); this.poly(this.tile(p.x, p.y, this.R * 0.96), M.fonte, { line: 2.5 }).setDepth(400); this.shake(4); await this.wait(140); }
    }, 90);
    await this.wait(460);
  }
}
