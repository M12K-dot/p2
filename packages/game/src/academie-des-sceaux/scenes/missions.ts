import type { sceaux } from "@p2/pedagogy/client";
import { BATISSE, LIEUX, ville } from "../decor";
import { SceauxScene, type Img } from "../scene";
import { fleurSvg, lignes } from "../signes";
import { TEINTE as T, hex } from "../trait";
import type { SceneEvent, SceneModel } from "../types";
type View = sceaux.MissionsView;
/** Du calme au danger. */
export const RANG = ["#8fd35a", "#e6ff7a", "#ff8a4a", "#d6468f"] as const;

/** Le plan de la ville, la nuit : huit lieux, leur rang en anneaux, leurs nœuds en perles, l'attente en arc. */
export class MissionsScene extends SceauxScene {
  private spots: { x: number; y: number; r: number; icon: Img }[] = [];
  private get w() { return this.m.world as View; }
  protected override vues() { return [{ vu: "face" as const, camp: false }]; }
  protected art() { return { fond: ville(this.W, this.H), fleur: fleurSvg(true), ...Object.fromEntries(BATISSE.flatMap((d, i) => [[`lieu-${i}`, lignes(d, T.porcelaine, 5)], [`lieu-${i}-x`, lignes(d, T.brume, 4)]])) }; }
  private at(i: number) { const [x, y] = LIEUX[i]!; return { x: x * this.W, y: 22 + y * (this.H - 34), r: Math.min(this.W * 0.068, this.H * 0.075, 46) }; }
  protected draw() {
    const w = this.w, small = this.W < 520, pick = this.m.pick as { at?: number } | null; this.fond(); if (!this.o.reduced) this.ambiance(this.H * 0.8, { n: 4 });
    this.spots = w.places.map((p, i) => {
      const { x, y, r } = this.at(i), on = pick?.at === i, c = RANG[p.rank - 1]!;
      if (!p.open) { const icon = this.img(`lieu-${i}-x`, x, y, (r * 1.1) / 100).setAlpha(0.55).setDepth(100); this.add.circle(x, y, r * 0.8, hex(T.abysse), 0.35).setDepth(99); return { x, y, r, icon }; }
      this.add.circle(x, y, r * 1.7, hex(c), 0.14).setDepth(98); this.add.circle(x, y, r, hex(T.abysse), 0.92).setStrokeStyle(2, hex(c)).setDepth(99); for (let k = 1; k < p.rank; k++) this.add.circle(x, y, r + k * 3.6).setStrokeStyle(1.6, hex(c), 0.95 - k * 0.15).setDepth(99);
      const icon = this.img(`lieu-${i}`, x, y, (r * 1.24) / 100).setDepth(101).setAlpha(p.allowed ? 1 : 0.4); this.flotte(icon, -2.5, 1700 + i * 130);
      // l'attente : un arc qui se vide
      this.arc(x, y, r + p.rank * 3.6 + 3, p.wait / 5, p.wait <= 1 ? T.corail : T.aube, { w: 3.5, from: -90, to: 270 }).setDepth(102);
      for (let k = 0; k < Math.min(p.knots, 8); k++) this.add.circle(x + (k - (Math.min(p.knots, 8) - 1) / 2) * 8, y - r - p.rank * 3.6 - 11, 3, hex(c)).setStrokeStyle(1, hex(T.abysse)).setDepth(103);
      this.mot(x, y + r + p.rank * 3.6 + (small ? 13 : 18), this.m.subjects[p.subject] ?? "", { size: small ? 10.5 : 14, max: this.W * 0.22, c: on ? T.citron : c, bg: on ? T.citron : undefined, fg: on ? T.abysse : undefined, a: 0.9 }).setDepth(810).setAlpha(p.allowed ? 1 : 0.55);
      if (on) this.choisi(x, y, r + p.rank * 3.6 + 8); this.amis(x + r * 0.9, y - r * 0.9, (ch) => ch.at === i, small ? 10 : 14);
      if (p.allowed) this.zone(x, y, r * 2.8, r * 3, { at: i }); return { x, y, r, icon };
    });
    // le calme de la ville, en haut à gauche ; les rangs apaisés, en haut à droite
    this.jauge(12, 12, this.W * 0.4, w.calm / w.calmMax, w.calm <= w.calmMax / 3 ? T.corail : T.brume, 9).setDepth(300); this.jauge(this.W * 0.6 - 12, 12, this.W * 0.4, w.cleared / w.quota, T.citron, 9).setDepth(300);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const go = ev.filter((e) => e.k === "noeud" || e.k === "rate"), coups = ev.filter((e) => e.k === "blesse"), rest = ev.filter((e) => ["souffle", "souffle-rate", "retour"].includes(e.k)), base = { x: this.W / 2, y: this.H + 20 };
    await Promise.all(rest.map(async (e, i) => { await this.pas(i, rest.length); const x = this.W * (0.3 + 0.4 * ((i * 0.37) % 1)), y = this.H - 30; this.tete(this.m.seats[e.s!]!, x, y, 15).forEach((o) => o.setDepth(600)); this.chiffre(x, y - 22, e.k === "souffle" ? "+2" : e.k === "retour" ? "…" : "×", e.k === "souffle-rate" ? T.corail : T.citron, 18); }));
    await Promise.all(go.map(async (e, i) => {
      await this.pas(i, go.length); const p = this.spots[e.t!]!, s = this.m.seats[e.s!]!, tx = p.x + ((i % 3) - 1) * p.r * 0.9, ty = p.y + p.r * 0.5, parts = this.tete(s, base.x, base.y, this.W < 520 ? 14 : 20); parts.forEach((o) => o.setDepth(650));
      await this.move([...parts], { x: tx, y: (o: unknown, _k: unknown, _v: unknown, n: number) => (n ? ty + (this.W < 520 ? 14 : 20) * 0.98 : ty) }, 420);
      if (e.k === "noeud") { this.o.sound("frappe"); this.onde(p.x, p.y, p.r * 2, T.citron); this.eclats(p.x, p.y, "c", 7); } else this.rate({ x: tx, y: ty - 18 });
    }));
    // ensuite, et seulement là où personne n'a réussi, le fléau du lieu frappe
    if (coups.length) { await this.wait(260); this.o.sound("assaut"); for (const t of new Set(coups.map((e) => e.t!))) { const p = this.spots[t]!, l = coups.filter((e) => e.t === t); this.onde(p.x, p.y, p.r * 2.2, T.orchidee, 560); this.eclats(p.x, p.y, "o", 8); this.chiffre(p.x, p.y - p.r, `-${l[0]!.n}`, T.corail, 24); } await this.wait(420); }
    for (const e of ev) {
      const p = e.t === undefined ? null : this.spots[e.t]!;
      if (e.k === "lieu-calme" && p) { this.o.sound("apaise"); const c = RANG[Math.min(3, e.n! - 1)]!; this.onde(p.x, p.y, p.r * 4, c, 620); this.eclats(p.x, p.y, "c", 14); this.chiffre(p.x, p.y - 10, `+${e.n}`, T.citron, 30); await this.wait(440); }
      if (e.k === "deborde" && p) { this.o.sound("assaut"); this.voile(T.orchidee, 0.35); this.secoue(7); this.onde(p.x, p.y, this.W * 0.5, T.orchidee, 700); this.chiffre(p.x, p.y, `-${e.n}`, T.corail, 30); await this.wait(420); }
      if (e.k === "alerte" && p) { this.o.sound("alerte"); const q = (next.world as View).places[e.t!]!; this.onde(p.x, p.y, p.r * 2.4, RANG[q.rank - 1]!, 600); await this.wait(200); }
      if (e.k === "promu") { const f = this.img("fleur", this.W / 2, this.H * 0.5, 0.2).setDepth(860); this.o.sound("indice"); await this.move(f, { scale: f.scale * 6, angle: 72 }, 420, "Back.easeOut"); await this.move(f, { alpha: 0 }, 260); }
      if (e.k === "ville-prise") { this.voile(T.orchidee, 0.9, 900); this.secoue(14); await this.wait(600); } if (e.k === "tournee-faite" || e.k === "nuit-tombee") { this.voile(T.aube, 0.8, 900); await this.wait(500); }
    }
    await this.wait(360);
  }
}
