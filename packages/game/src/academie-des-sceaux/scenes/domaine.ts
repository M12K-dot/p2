import type { sceaux } from "@p2/pedagogy/client";
import { TEINTE_LOI, terrain } from "../decor";
import { SceauxScene, type Place } from "../scene";
import { LOI, medaillon } from "../signes";
import { TEINTE as T, fill, hex, svg, trait } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.DomaineView;

/** Le terrain nu au petit matin ; dès qu'un domaine s'ouvre, tout le ciel obéit à sa loi. */
export class DomaineScene extends SceauxScene {
  private crew = new Map<number, Place>();
  private get w() { return this.m.world as View; }
  private get sol() { return this.H * 0.5; }
  protected override vues() { return [{ vu: "dos" as const, camp: false }, { vu: "face" as const, camp: false }]; }
  private fondKey(v: View) { return v.domain ? `fond-${v.domain.law}` : "fond"; }
  protected art() { const d = this.w.domain; return { [this.fondKey(this.w)]: terrain(this.W, this.H, this.sol, d?.law ?? null, d ? LOI[d.law]! : null), stele: svg(100, 100, fill("M20 94C22 70 20 48 22 28 24 10 76 10 78 28 80 48 78 70 80 94Z", "#1d4f4c") + fill("M66 16C76 20 78 28 78 34 80 52 78 72 80 94H70C72 68 72 40 66 16Z", T.nuit, 0.7) + trait("M20 94C22 70 20 48 22 28 24 10 76 10 78 28 80 48 78 70 80 94Z", T.aube, 2.4, 0.85) + trait("M34 40C42 36 54 44 64 39M34 54C42 50 54 58 64 53M34 68C40 65 46 70 52 67", T.citron, 2.6, 0.8)), ...Object.fromEntries(Object.entries(LOI).map(([k, g]) => [`loi-${k}`, medaillon(g, TEINTE_LOI[k]![2], true)])) }; }
  protected draw() {
    const w = this.w, d = w.domain, small = this.W < 520, agents = Math.min(this.H * 0.25, 160), pick = this.m.pick as { act?: string; at?: number; law?: string } | null, c = d ? TEINTE_LOI[d.law]![2] : T.porcelaine; this.fond(this.fondKey(w)); this.ambiance(this.sol + 10, { n: d ? 9 : 5, c: d ? "b" : "c" });
    if (d) {
      const o = this.m.seats[d.owner]!, h = Math.min(this.H * 0.32, 230), y = this.sol + this.H * 0.03; this.add.ellipse(this.W / 2, y, h * 0.8, h * 0.14, hex(T.abysse), 0.5).setDepth(149); this.eleve(o, this.W / 2, y, h, "face").setDepth(150);
      // les murs qui restent, en anneaux autour du maître ; les manches qui restent, en perles
      for (let k = 0; k < Math.min(d.walls, 8); k++) this.add.circle(this.W / 2, y - h * 0.5, h * (0.62 + k * 0.07)).setStrokeStyle(2, hex(c), 0.95 - k * 0.09).setDepth(148);
      for (let k = 0; k < Math.min(d.left, 5); k++) this.add.circle(this.W / 2 + (k - (Math.min(d.left, 5) - 1) / 2) * 13, 14, 4, hex(c)).setDepth(200);
    }
    // les quatre stèles : une par sujet
    w.topics.forEach((t, i) => {
      const wide = Math.min(this.W, 860), left = i < 2, x = this.W / 2 + (left ? -1 : 1) * wide * (i % 3 === 0 ? 0.39 : d ? 0.23 : 0.13), y = this.sol + this.H * (i % 3 === 0 ? 0.13 : d ? 0.03 : 0.08), u = (Math.min(this.H * 0.26, 150) * (i % 3 === 0 ? (d ? 0.96 : 1.1) : d ? 0.7 : 0.94)) / 100, on = pick?.at === i, law = d?.law === "unique" && d.topic === i;
      this.add.ellipse(x, y, 80 * u, 14 * u, hex(T.abysse), 0.35).setDepth(249); const s = this.img("stele", x, y, u, 0.5, 0.92).setDepth(250); if (d?.law === "unique" && !law) s.setAlpha(0.35); if (law) this.add.circle(x, y - 46 * u, 40 * u, hex(c), 0.3).setDepth(248);
      this.mot(x, y + (small ? 13 : 18), this.m.subjects[t.subject] ?? "", { size: small ? 11 : 15, max: wide * 0.22, c: on ? T.citron : c, bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined }).setDepth(810); if (on) this.choisi(x, y - 42 * u, 46 * u);
      this.zone(x, y - 34 * u, 84 * u, 110 * u, { at: i });
    });
    if (pick?.act === "ouvrir" && pick.law) this.flotte(this.img(`loi-${pick.law}`, this.W / 2, this.H * 0.7, small ? 0.62 : 0.9).setDepth(560), -5, 1300);
    this.crew = this.rangee(this.m.seats, this.H + agents * 0.06, agents);
    w.agents.forEach((a, i) => { const p = this.crew.get(i); if (!p || i === d?.owner) return; const me = i === this.m.me, y = this.H - 9; this.mot(p.x, y, String(a.points), { size: small ? 11 : 15, c: me ? T.citron : T.brume }).setDepth(570); for (let k = 0; k < w.holdMax; k++) this.add.circle(p.x + (k - (w.holdMax - 1) / 2) * (small ? 8 : 11), p.y - agents * 0.5, small ? 2.8 : 4, hex(k < a.hold ? T.citron : T.abysse), k < a.hold ? 1 : 0.45).setDepth(571); });
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const of = (s = 0) => this.crew.get(s) ?? { x: this.W / 2, y: this.H * 0.8 }, mid = { x: this.W / 2, y: this.sol - this.H * 0.12 }, acts = ev.filter((e) => ["frapper", "puiser", "fissure", "rate", "ouverture-ratee"].includes(e.k));
    await Promise.all(acts.map(async (e, i) => {
      await this.pas(i, acts.length); const p = of(e.s); if (e.k === "rate" || e.k === "ouverture-ratee") { this.o.sound("rate"); this.chiffre(p.x, p.y, "×", T.corail, 22); return; }
      if (e.k === "fissure") { await this.lancer("sceau-3-on", p, mid, { c: "3", u: 0.4 }); this.o.sound("brise"); this.onde(mid.x, mid.y, 110, T.porcelaine); this.secoue(5); return; }
      this.o.sound(e.k === "puiser" ? "lit" : "frappe"); this.onde(p.x, p.y + 10, e.k === "puiser" ? 34 : 54, e.k === "puiser" ? T.brume : T.citron); this.eclats(p.x, p.y, "c", 6); this.chiffre(p.x, p.y - 8, `+${e.n}`, e.k === "puiser" ? T.brume : T.citron, 16 + Math.min(12, e.n!)); await this.wait(120);
    }));
    for (const e of ev) {
      if (e.k === "tribut") { this.chiffre(mid.x, mid.y, `+${e.n}`, "#ffc3df", 30); await this.wait(320); }
      if (e.k === "domaine-brise") { this.o.sound("brise"); this.voile("#fffef2", 0.95, 800); this.secoue(14); this.eclats(mid.x, mid.y, "b", 18); await this.wait(560); }
      if (e.k === "domaine-fini") { this.voile(T.aube, 0.8, 800); await this.wait(420); }
      if (e.k === "choc") { this.o.sound("eclair"); for (let i = 0; i < 3; i++) { this.voile(i % 2 ? T.orchidee : T.citron, 0.6, 180); this.secoue(9); await this.wait(190); } }
      if (e.k === "domaine") {
        this.o.sound("domaine"); const p = of(e.s), g = this.img(`loi-${e.x}`, p.x, p.y, 0.3).setDepth(880), key = this.fondKey(next.world as View); void key; await this.move(g, { x: this.W / 2, y: this.H * 0.42, scale: g.scale * 4, angle: 360 }, 620, "Cubic.easeOut");
        // le terrain change d'un coup, depuis le centre
        const dome = this.add.circle(this.W / 2, this.H * 0.42, 10, hex(TEINTE_LOI[e.x!]![1])).setDepth(870); await this.move(dome, { radius: Math.hypot(this.W, this.H) }, 520, "Quad.easeIn"); await this.wait(360);
      }
    }
    await this.wait(360);
  }
}
