import type { PremiereView } from "@p2/pedagogy/client";
import { Color, Group, Mesh } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { Ressort, droit, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { Ampoules, BRAISE, CHAUX, CITRON } from "./cratere";
import { SceneCratere, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const ACTES = ["parer", "loin", "provoquer"] as const, RAYON = 2.75;
/**
 * Première Sélection : une salle fermée, une balle brûlante qui passe de main en main, un gong au fond. Qui la tient
 * quand il sonne passe la porte. Une passe ratée reste dans les mains.
 */
export class PremiereScene extends SceneCratere<PremiereView> {
  private gong: Group; private balance = new Ressort(0, 34, 1.1); private porte: Mesh; private ouverte = 0; private tours = new Ampoules(16, 10); private plaque: Mesh; private main: number | null = null; private maillet: Mesh;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "salle"); this.gong = new Group(); this.gong.add(this.piece(this.O.gong!, this.mat, { mobile: false })); this.gong.position.set(0, 3.98, -5.42); this.gong.scale.setScalar(1.12); this.porte = this.piece(this.O.porte!, this.mat); this.porte.position.set(-5.5, 0, 0); this.maillet = this.piece(this.O.maillet!, this.mat); this.maillet.position.set(1.35, 1.1, -5.1); this.maillet.rotation.z = 0.2;
    this.plaque = this.tours.plaque(1.15); this.plaque.position.set(0, 4.9, -5.3); this.plaque.rotation.x = 0.12; this.s.add(this.gong, this.porte, this.maillet, this.plaque); this.pret();
  }
  /** Ma place est devant ; les autres ferment le cercle, dans l'ordre des sièges. */
  private place(i: number, l: number[], loin = false) { const me = this.m.me, autres = l.filter((x) => x !== me), k = autres.indexOf(i), rr = RAYON + (loin ? 0.95 : 0); if (i === me) return V(0, 0, RAYON - 0.35 + (loin ? 0.7 : 0)); const n = autres.length, a = n === 1 ? Math.PI : Math.PI + ((k + 0.5) / n - 0.5) * 4.3; return V(Math.sin(a) * rr, 0, Math.cos(a) * rr - 0.2); }
  private visibles(w = this.w) { const dans = this.m.seats.map((s) => s.i).filter((i) => w.players[i]!.in); return this.choisis([this.m.me, ...w.balls, ...w.targets, ...dans]).sort((a, b) => a - b); }
  private ligne: number[] = [];
  protected pose() {
    const w = this.w, l = (this.ligne = this.visibles()); this.seuls(l); for (const i of l) { const a = this.joueur(i, i === this.m.me ? 0 : 1, l.length > 5 && i !== this.m.me && !w.balls.includes(i)); a.place(this.place(i, l, w.players[i]!.away)); a.g.rotation.y = Math.atan2(-a.g.position.x, -a.g.position.z); a.vise.set(0, 1.2, 0); a.passe(w.balls.includes(i) ? "porte" : w.players[i]!.away ? "recule" : "pret"); }
    const b = w.balls.find((x) => l.includes(x)); this.main = b ?? null; this.balle.visible = b !== undefined; this.feu = b === undefined ? 0 : 0.5; this.compte();
  }
  private compte() { const w = this.w, c = this.tours, t = w.left === null ? "?" : String(w.left); c.efface(); c.texte(t, Math.round((16 - c.largeur(t, 1)) / 2), 1, 1, w.left === 1 ? [255, 90, 40] : [224, 255, 70]); c.montre(); }
  private get porteur() { return this.m.me !== null && this.w.balls.includes(this.m.me) && this.w.players[this.m.me]!.in; }
  protected points(): Point[] { const me = this.m.me; if (me === null || !this.w.players[me]!.in) return []; if (this.porteur) return this.w.targets.map((i) => { const a = this.gens.get(i); return { p: a ? a.g.position.clone().add(V(0, 1.2, 0)) : V(0, -9, 0), vu: !!a, r: 0.36, doux: true }; }); const p = this.place(me, this.ligne, this.w.players[me]!.away); const e = this.large ? 1.2 : 0.5; return [V(0, 0.95, p.z - 1.5), V(-e, this.large ? 1.0 : 0.72, p.z - 0.25), V(e, 1.5, p.z - 0.5)].map((q) => ({ p: q, r: this.large ? 0.36 : 0.27 })); }
  protected override choisi(pick: unknown) { const c = pick as { on?: number; act?: string } | null; if (!c) return null; if (typeof c.on === "number") { const k = this.w.targets.indexOf(c.on); return k < 0 ? null : k; } const k = ACTES.indexOf(c.act as "parer"); return k < 0 ? null : k; }
  protected override get chaud() { return this.porteur || (this.m.pick as { act?: string } | null)?.act === "provoquer"; }
  protected override repos(a: Athlete) { a.passe(this.porteur ? "porte" : "pret"); }
  protected override elan(a: Athlete) { const c = (this.m.pick as { act?: string } | null)?.act; a.passe(this.porteur ? "porte" : c === "loin" ? "recule" : c === "provoquer" ? "defie" : "garde"); }
  protected vue(): Camera {
    const L = this.large, f = this.champ.bind(this), at = this.accroche, me = this.moi; if (!me) return { p: V(0.6, 3.1, 4.4), c: V(0, 1.1, -1.5), f: f(3, 2, 5) }; const z = me.g.position.z, P = at === null ? null : this.points()[at]?.p;
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(-1.35, 1.6, z + 1.75), c: V(0.25, 1.25, z - 1.9), f: f(1.35, 1.25, 2.6) }; const x = P ? P.x * 0.14 : 0; return L ? { p: V(0.5 + x, 2.35, z + 2.35), c: V(x * 1.6, 1.15, -1.6), f: f(3.1, 2, 5.2) } : { p: V(0.1 + x, 2.7, z + 2.35), c: V(x * 1.4, 0.95, -1.2), f: 62 };
  }
  protected override anime(dt: number, t: number) {
    const b = this.balance.avance(dt); this.gong.rotation.x = b; this.gong.rotation.z = b * 0.16 * Math.sin(t * 9); this.porte.position.y = this.ouverte * 2.7; this.tours.eclat.value = 1 + 0.5 * (this.w.left === 1 ? Math.max(0, Math.sin(t * 7)) : 0);
    if (!this.enJeu) { const a = this.main === null ? null : this.gens.get(this.main); if (a) { this.tenu(a); this.feu = 0.42 + 0.14 * Math.sin(t * 9); } const P = this.accroche === null ? null : this.points()[this.accroche]?.p; for (const x of this.gens.values()) { const v = x === this.moi && P ? P : x === a ? (this.moi && x !== this.moi ? this.moi.g.position.clone().setY(1.3) : V(0, 1.2, -1)) : this.balle.position; x.vise.lerp(v, 1 - Math.exp(-dt * 5)); } }
  }
  protected override libere() { this.tours.libere(); this.plaque.geometry.dispose(); }
  protected override podium() { return { p: V(0.3, 0, 0.8), cap: 0.1 }; }
  protected override depart() { return { p: V(3.6, 4.6, -2.6), c: V(-1, 0.4, 0.6) }; }
  protected override relais(): Partial<Camera> { return { p: V(1.4, 1.5, -1.9), c: V(0, 2.6, -5.4) }; }
  protected override ouvre() { this.sonne(0.5); }
  private sonne(k: number) { this.balance.v = -2.6 * k; this.o.sound("gong"); const p = V(0, 2.8, -5.2); this.lumiere(p, 30 * k, new Color(1, 0.7, 0.3)); this.onde(V(0, 2.8, -5.1), new Color(1, 0.75, 0.4), 8, 0.8); this.secoue(0.3 * k); this.eclats(p, 16 * k, 4, new Color(1, 0.7, 0.3)); }

  protected async recit(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, me = this.m.me, G = (i?: number) => (i === undefined ? undefined : this.gens.get(i)), n = next.world as PremiereView, act = (i: number) => ev.some((e) => e.k === "provoque" && e.s === i);
    for (const from of w.balls) {
      const e = ev.find((x) => x.s === from && ["passe", "paree", "attrape", "rate", "garde", "rebond"].includes(x.k)), A = G(from); if (!e || !A) continue; const B = G(e.o), moiA = from === me, moiB = e.o === me; this.main = from; this.tenu(A); this.feu = 0.6;
      const pa = A.g.position, pb = B?.g.position ?? V(); if (B) { A.vise.copy(pb).setY(1.3); B.vise.copy(pa).setY(1.3); A.face(pb); }
      // le plan : derrière celui qui lance, ou derrière moi si elle vient vers moi
      if (moiB && B) void this.va({ p: V(pb.x + 0.95, 1.65, pb.z + 1.5), c: V(pa.x * 0.6, 1.25, pa.z * 0.6), f: this.champ(1.5, 1.2, 3, 30, 62) }, 520); else { const d = V(pa.x - pb.x, 0, pa.z - pb.z).normalize(), g = V(d.z, 0, -d.x), q = B ? V().copy(pa).addScaledVector(d, 1.55).addScaledVector(g, 0.85) : V(pa.x + 1.2, 0, pa.z + 1.8); q.setLength(Math.min(q.length(), 4.5)).setY(1.75); void this.va({ p: q, c: B ? V().copy(pa).lerp(pb, 0.62).setY(1.15) : V(pa.x, 1.15, pa.z), f: this.champ(1.45, 1.2, 3, 32, 62) }, 520); } await this.an.attend(440);
      if (e.k === "garde" || e.k === "rate" || !B) { A.humeur = "surpris"; this.o.sound("rate"); this.feu = 1; this.eclats(this.balle.position, 18, 2.4, BRAISE); this.dis(e.k === "garde" ? "garde" : "rate", this.tete(A)); const p0 = this.balle.position.clone(); await this.an.joue(620, (k) => { this.balle.position.copy(p0).add(V(Math.sin(k * 42) * 0.05 * (1 - k), Math.abs(Math.sin(k * 9.4)) * 0.2 * (1 - k), 0)); }, droit); A.humeur = null; await this.an.attend(200); continue; }
      A.passe("lance"); this.o.sound("monte"); await this.an.attend(190); this.choc(this.balle.position, 0.25, BRAISE, "tir"); this.main = null; this.feu = 1; const but = V(pb.x, 1.24, pb.z).lerp(V(pa.x, 1.24, pa.z), 0.1);
      if (e.k === "attrape" || act(e.o!)) B.passe("defie"); else if (e.k === "paree") B.passe("garde"); else B.passe("recule");
      await this.vole(but, { ms: 520, haut: 0.35, courbe: 0.2, feu: 1, lent: [moiB ? 0.28 : 0.45, 260] });
      if (e.k === "paree" || e.k === "rebond") { B.passe("heurte"); this.choc(but, 0.7, moiB ? CITRON : CHAUX); this.voile(1, 0.9, 0.6, 0.14); this.dis(e.k === "paree" ? "paree" : "garde", this.tete(B)); if (moiB) this.auraVers = 1; await this.vole(V(pa.x, 1.16, pa.z).lerp(V(pb.x, 1.16, pb.z), 0.09), { ms: 480, haut: 0.9, feu: 1 }); this.main = from; A.passe("attrape"); A.humeur = "surpris"; this.choc(this.balle.position, 0.4, BRAISE); await this.an.attend(360); A.humeur = null; continue; }
      B.passe("attrape"); this.main = e.o!; this.choc(but, e.k === "attrape" ? 0.9 : 0.55, BRAISE); this.voile(1, 0.45, 0.1, 0.2); this.dis(e.k === "attrape" ? "attrape" : "passe", this.tete(B)); if (e.k === "attrape") { B.humeur = "fier"; if (moiB) this.auraVers = 1; } else if (moiB) B.humeur = "surpris"; await this.an.attend(160, true); void this.va({ p: V(this.cur.p.x * 0.8, 1.4, this.cur.p.z * 0.8), c: V(pb.x, 1.25, pb.z) }, 620); await this.an.attend(560); B.humeur = null; if (moiA) A.passe("poing");
    }
    // chacun sa garde : on s'écarte, on provoque, on rate
    const mien = ev.find((e) => e.s === me && ["loin", "provoque", "loupe", "provoque-rate"].includes(e.k)), M = this.moi; if (mien && M) { void this.plan({ p: V(1.5, 1.35, M.g.position.z - 2.3), c: V(0, 1.15, M.g.position.z), f: this.champ(0.95, 1.05, 2.6, 30, 60) }, { p: V(0.9, 1.2, M.g.position.z - 2.1) }, 900); if (mien.k === "loin") { M.passe("recule"); this.o.sound("pas"); this.poussiere(M.g.position, 5); const z = M.g.position.z; await this.an.joue(420, (k) => { M.g.position.z = z + 0.7 * k; }, sort); await this.an.attend(300); } else if (mien.k === "provoque") { M.passe("defie"); this.auraVers = 1; this.o.sound("foule"); this.onde(V(0, 0.03, M.g.position.z), CITRON, 7); this.dis("nombre", this.tete(M), mien.n); await this.an.attend(760); } else await this.rate(M); }
    for (const e of ev) { const a = e.s === me ? undefined : G(e.s); if (a && e.k === "loin") { const p = a.g.position, q = p.clone().setLength(RAYON + 0.95); a.passe("recule"); void this.an.joue(380, (k) => { p.lerpVectors(p, q, k); }, sort); } }
    if (!ev.some((e) => e.k === "gong")) return;
    // le gong : il balance, toute la salle tremble, la porte s'ouvre pour celui qui brûle
    for (const a of this.gens.values()) a.vise.set(0, 2.8, -5.4); await this.plan({ p: V(1.1, 1.5, -1.9), c: V(0, 2.7, -5.4), f: 52 }, { p: V(0.4, 1.9, -2.5) }, 520); this.sonne(1.5); this.voile(1, 0.7, 0.3, 0.3); await this.an.attend(700, true); const S = ev.filter((e) => e.k === "sorti");
    for (const e of S) { const a = G(e.s); if (!a) continue; const moi = e.s === me; this.feu = 0; this.balle.visible = false; this.fumee(this.balle.position, 8, new Color(0.2, 0.16, 0.16), 0.9); a.passe("tete"); a.g.rotation.y = -Math.PI / 2; this.dis(moi ? "toi-sorti" : "sorti", this.tete(a)); await this.plan({ p: V(a.g.position.x + 1.9, 1.3, a.g.position.z + 1.8).clampLength(0, 4.6), c: V(a.g.position.x, 1.15, a.g.position.z), f: this.champ(1.1, 1.1, 2.6, 30, 60) }, {}, 620); void this.an.joue(700, (k) => { this.ouverte = k; }, sort); this.o.sound("pas"); this.lumiere(V(-5.2, 1.6, 0), 22, CHAUX); void this.va({ p: V(0.4, 2.5, 1.5), c: V(-5, 1.1, 0), f: 54 }, 900); a.passe("debout"); await a.va(V(-4.1, 0, 0), 4.6); await a.va(V(-6.6, 0, 0), 3.4); this.an.joue(420, (k) => { this.ouverte = 1 - k; }, droit).then(() => { this.secoue(0.35); this.o.sound("impact"); this.fumee(V(-5, 0.1, 0), 7, new Color(0.14, 0.1, 0.1)); }); await this.an.attend(430); }
    const s = ev.find((e) => e.k === "salle"); if (s && n.players[me ?? 0]?.in) { this.dis("salle", V(0, 1.9, -1), s.n); this.sonne(0.6); this.voile(0.9, 1, 0.3, 0.2); await this.an.attend(560, true); }
  }
}
