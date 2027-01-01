import type { EveilView } from "@p2/pedagogy/client";
import { Color, Group, type Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { doux, droit, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { Ampoules, BRAISE, CHAUX, CIEL, CITRON } from "./cratere";
import { SceneCratere, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const PAS = 1.02, TOUR = 0.52, RAYON = 2.15, SOLEIL = new Color(1, 0.72, 0.25);
/** Le palier `k` : il tourne en montant autour du puits. `e` : vers le centre ou vers le mur. */
const palier = (k: number, e = 0) => { const a = -k * TOUR + 0.5; return V(Math.sin(a) * (RAYON + e), 0.3 + k * PAS, Math.cos(a) * (RAYON + e) - 0.9); };
type Dalle = { m: Mesh };
/**
 * Test d'Éveil : seul dans le puits, des dalles volantes qui tournent en montant vers le soleil. Deux dalles s'offrent
 * à chaque pas ; on saute sur l'une, l'autre s'éteint. Éveillé, on s'envole de deux paliers.
 */
export class EveilScene extends SceneCratere<EveilView> {
  private dalles: Dalle[] = []; private choix: [Dalle, Dalle]; private soleil: Mesh; private ancre: Mesh; private souffles: Mesh[] = []; private cadran = new Group(); private num = new Ampoules(16, 9); private plaque: Mesh;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "puits"); const teintes = [[0.1, 0.2, 0.42], [0.42, 0.62, 0.05], [0.62, 0.34, 0.06]].map(([a, b, d]) => { const c = new Color(a, b, d); return this.matiere({ couleurs: [c, c, c, c] }); }), dalle = (k = 0): Dalle => { const x = this.piece(this.O.dalle!, teintes[k]!); this.s.add(x); return { m: x }; }; for (let i = 0; i <= this.w.top; i++) { const d = dalle(i === this.w.goal ? 1 : i >= this.w.bare ? 2 : 0); d.m.position.copy(palier(i)); this.dalles.push(d); } this.choix = [dalle(1), dalle(1)];
    this.soleil = this.piece(this.O.soleil!, this.matiere({}), { mobile: false, ombre: false }); this.soleil.scale.setScalar(0.9); this.soleil.position.set(0, palier(this.w.top).y + 3.2, -1.2); this.ancre = this.piece(this.O.ancre!, this.mat); this.s.add(this.soleil, this.ancre, this.cadran); for (let i = 0; i < this.w.hearts; i++) { const c = new Color(1, 0.42, 0.12), x = this.piece(this.O.tesson ?? this.J.eclat!, this.matiere({ couleurs: [c, c, c, c] }), { ombre: false }); this.souffles.push(x); this.cadran.add(x); }
    this.plaque = this.num.plaque(0.62); this.s.add(this.plaque); this.pret();
  }
  private get at() { return this.w.mine?.at ?? 0; }
  private get saut() { return this.w.mine?.awake ? 2 : 1; }
  protected pose() {
    const w = this.w, me = this.m.me, p = w.mine; this.dalles.forEach((d, i) => { d.m.position.copy(palier(i)); d.m.visible = i !== this.at + this.saut || !p || p.at >= w.top; d.m.scale.setScalar(i === w.goal ? 1.22 : i > this.at + 4 || i < this.at - 3 ? 0.9 : 1); });
    this.choix.forEach((d, i) => { const to = this.at + this.saut; d.m.visible = !!p && p.hearts > 0 && p.at < w.top; d.m.position.copy(palier(Math.min(w.top, to), i ? 0.95 : -0.95)); d.m.scale.setScalar(0.96); }); this.ancre.visible = !!p && p.anchor > 0; if (p) this.ancre.position.copy(palier(p.anchor)).add(V(0.42, 0, 0.2));
    const rivaux = this.choisis(w.players.map((x, i) => (i === me ? -1 : i)).filter((i) => i >= 0).sort((a, b) => Math.abs(w.players[a]!.at - this.at) - Math.abs(w.players[b]!.at - this.at)), 3), l = me === null ? rivaux : [me, ...rivaux]; this.seuls(l); rivaux.forEach((i, k) => { const q = w.players[i]!, a = this.joueur(i, 1, true); a.place(palier(q.at, q.at === this.at ? (k % 2 ? 0.42 : -0.42) : 0), 0); a.face(palier(q.at + 1)); a.cache = q.at <= this.at && q.at > this.at - 3; a.passe(q.hearts > 0 ? "debout" : "tete"); a.vise.copy(palier(q.at + 2)).add(V(0, 2, 0)); });
    if (me !== null) { const a = this.joueur(me, 0), q = palier(this.at); a.g.rotation.z = 0; a.place(q); a.face(palier(this.at + 1), true); a.vise.copy(palier(this.at + 2)).add(V(0, 1.4, 0)); a.passe(p && p.hearts <= 0 ? "tete" : "pret"); this.auraVers = p?.awake ? 1 : 0; } this.souffles.forEach((x, i) => { x.visible = !!p && i < p.hearts; }); this.ecrit(this.at);
  }
  private ecrit(n: number) { const c = this.num, t = String(n); c.efface(); c.texte(t, Math.round((16 - c.largeur(t, 1)) / 2), 1, 1, n >= this.w.goal ? [255, 220, 90] : [224, 255, 70]); c.montre(); }
  /** Les deux voies, puis l'ancre et la pause quand elles sont permises. */
  protected points(): Point[] { const p = this.w.mine, a = this.moi; if (!p || !a) return []; const q = a.g.position, d = palier(this.at + 1).sub(palier(this.at)).setY(0).normalize(), g = V(-d.z, 0, d.x), e = this.large ? 0.95 : 0.62, l: Point[] = this.choix.map((x) => ({ p: x.m.position.clone().add(V(0, 0.45, 0)), r: 0.38 })); return p.anchors ? [...l, { p: q.clone().addScaledVector(g, e).add(V(0, 0.15, 0)), r: 0.27, vu: p.anchor <= 0 && p.at > 0 }, { p: q.clone().addScaledVector(g, -e).add(V(0, 0.95, 0)), r: 0.27, vu: p.hearts < this.w.hearts && p.rests > 0 }] : l; }
  protected override choisi(pick: unknown) { const c = pick as { act?: string; voie?: number } | null; return !c?.act ? null : c.act === "monter" ? (c.voie ?? null) : c.act === "ancrer" ? 2 : 3; }
  protected override get chaud() { return (this.w.level ?? 1) >= 3; }
  protected override change(p: Parameters<SceneCratere<EveilView>["change"]>[0]) { super.change(p); if (p === "choix" && this.w.mine?.awake) this.auraVers = 1; }
  protected override elan(a: Athlete) { const c = (this.m.pick as { act?: string } | null)?.act; a.passe(c === "monter" ? "vise" : "calme"); }
  /** Derrière moi, dans le sens de la montée. */
  protected vue(): Camera {
    const L = this.large, f = this.champ.bind(this), a = this.moi, p = a?.g.position ?? palier(this.at), d = palier(this.at + 1).sub(palier(this.at)).setY(0).normalize(), g = V(-d.z, 0, d.x), P = this.accroche === null ? null : this.points()[this.accroche]?.p, k = P ? g.dot(P.clone().sub(p)) * 0.12 : 0, o = (r: number, l: number, y: number) => p.clone().addScaledVector(d, r).addScaledVector(g, l).add(V(0, y, 0));
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: o(-2.0, 1.15, 1.35), c: o(1, -0.1, 1.35), f: f(1.2, 1.3, 2.7) }; return L ? { p: o(-3.4, 0.9 + k, 1.9), c: o(1.4, k, 1.35), f: f(2.5, 1.9, 4.8) } : { p: o(-3.5, 0.5 + k, 2.2), c: o(1.3, k, 1.5), f: f(1.45, 2.4, 4.9) };
  }
  protected override anime(dt: number, t: number) {
    const c = this.soleil; c.rotation.set(Math.sin(t * 0.2) * 0.4, t * 0.3, 0); this.dalles.forEach((d, i) => { const q = palier(i); d.m.position.y = q.y + 0.045 * Math.sin(t * 1.1 + i * 1.9) * (i === this.at ? 0.2 : 1); d.m.rotation.y = i * 0.7 + t * 0.06; }); this.choix.forEach((d, i) => { if (!this.enJeu) { const v = this.accroche === i ? 1 : 0; d.m.position.y = palier(Math.min(this.w.top, this.at + this.saut)).y + 0.05 * Math.sin(t * 1.5 + i * 3) + 0.08 * v; d.m.rotation.y += dt * (0.2 + v); } });
    const a = this.moi; if (a) { const p = a.g.position; this.cadran.position.set(p.x, p.y + 1.15, p.z); this.souffles.forEach((x, i) => { const b = t * 1.1 + (i / this.souffles.length) * 6.283; x.position.set(Math.cos(b) * 0.62, 0.12 * Math.sin(t * 2 + i), Math.sin(b) * 0.62); x.rotation.y = b; }); const q = palier(this.at); this.plaque.position.set(q.x, q.y - 0.3, q.z).addScaledVector(V(this.cam.position.x - q.x, 0, this.cam.position.z - q.z).normalize(), 0.72); this.plaque.quaternion.copy(this.cam.quaternion); if (!this.enJeu && this.accroche !== null && this.ph !== "fin") a.vise.lerp(this.points()[this.accroche]?.p ?? a.vise, 0.15); }
    if (this.w.mine?.awake && this.rnd() < dt * 16 && a) { const b = this.rnd(0, 6.28); this.jette({ p: a.g.position.clone().add(V(Math.cos(b) * 0.6, 0.05, Math.sin(b) * 0.6)), v: V(0, this.rnd(1.2, 2.4), 0), vie: 0.9, taille: 0.05, c: SOLEIL, sorte: 0, poids: -0.05 }); }
  }
  protected override libere() { this.num.libere(); this.plaque.geometry.dispose(); }
  protected override sol() { return -0.6; }
  protected override depart() { return { p: V(1.6, palier(this.w.top).y + 1.5, 3), c: V(0, palier(this.w.top).y + 3, -1.2) }; }
  protected override relais(): Partial<Camera> { return { p: V(2.6, 5.4, 3.2), c: V(0, 4.4, -1) }; }
  protected override podium() { const d = palier(this.at + 1).sub(palier(this.at)); return { p: palier(this.at), cap: Math.atan2(d.x, d.z) + Math.PI - 0.5 }; }

  private async vers(a: Athlete, b: Vector3, haut: number, ms: number, envol: boolean) { const h = lance(a.g.position.clone(), b, haut); a.face(b); a.passe("saute"); await this.an.attend(180); this.o.sound(envol ? "feu" : "pas"); let lent = false; await this.an.joue(ms, (k) => { h(k, a.g.position); if (k > 0.5 && !lent) { lent = true; this.an.ralentit(envol ? 0.25 : 0.4, envol ? 520 : 260); } this.jette({ p: a.g.position.clone().add(V(this.rnd(-0.1, 0.1), 0.5, 0)), v: V(0, -0.4, 0), vie: 0.45, taille: envol ? 0.26 : 0.16, c: envol ? SOLEIL : CITRON, sorte: 5 }); }, droit); }
  protected async recit(ev: SceneEvent[], next: SceneModel) {
    const me = this.m.me, n = next.world as EveilView, a = this.moi, w = this.w, f = this.champ.bind(this), mien = ev.filter((e) => e.s === me), has = (k: string) => mien.find((e) => e.k === k); for (const e of ev) { const x = e.s === me ? undefined : this.gens.get(e.s!); if (x && (e.k === "monte" || e.k === "envol")) { const q = palier(e.n ?? 0); void this.an.attend(this.rnd(0, 500)).then(() => this.vers(x, q, 0.5, 620, false)).then(() => { x.passe("debout"); }); } } if (!a || !w.mine) { await this.an.attend(900); return; }
    const p = a.g.position, d = palier(this.at + 1).sub(palier(this.at)).setY(0).normalize(), g = V(-d.z, 0, d.x), m = has("monte") ?? has("envol");
    if (m) {
      const envol = m.k === "envol", voie = (this.m.pick as { voie?: 0 | 1 } | null)?.voie ?? 0, D = this.choix[voie]!, autre = this.choix[1 - voie]!, but = D.m.position.clone(), fin = palier(m.n ?? this.at + 1); this.auraVers = 1; void this.va({ p: p.clone().addScaledVector(g, 2.6).addScaledVector(d, -0.9).add(V(0, 0.7, 0)).clampLength(0, 99), c: p.clone().lerp(but, 0.5).add(V(0, 1.2, 0)), f: f(1.5, 1.6 + (envol ? 0.6 : 0), 3) }, 420); await this.an.attend(220); void this.va({ p: but.clone().addScaledVector(g, 2.3).addScaledVector(d, -1.2).add(V(0, 1.1, 0)), c: but.clone().add(V(0, 1.1, 0)) }, envol ? 1300 : 900, doux); await this.vers(a, but, envol ? 1.5 : 0.75, envol ? 900 : 560, envol);
      this.choc(but, envol ? 1 : 0.5, envol ? SOLEIL : CITRON, envol ? "gong" : "impact"); this.onde(but.clone().add(V(0, 0.05, 0)), envol ? SOLEIL : CITRON, envol ? 9 : 6); if (envol) this.voile(1, 0.85, 0.4, 0.3); this.dis(envol ? "envol" : "monte", this.tete(a, 2.1), m.n); a.passe("poing"); const e0 = autre.m.position.clone(); void this.an.joue(700, (k) => { autre.m.position.y = e0.y - 3 * k * k; autre.m.scale.setScalar(Math.max(0.01, 1 - k)); }, droit); await this.an.joue(420, (k) => { D.m.position.lerpVectors(but, fin, k); p.copy(D.m.position); }, doux); this.ecrit(m.n ?? 0); await this.an.attend(260);
    } else if (has("ancre")) { void this.va({ p: p.clone().addScaledVector(g, 1.7).addScaledVector(d, 1.3).add(V(0, 1.1, 0)), c: p.clone().add(V(0, 0.7, 0)), f: f(1, 1.1, 2.6) }, 460); this.ancre.visible = true; a.passe("tend"); const q = p.clone().add(V(0.42, 0, 0.2)); await this.an.joue(420, (k) => { this.ancre.position.copy(q).add(V(0, 2.4 * (1 - k) ** 2, 0)); }, droit); this.choc(q, 0.7, CIEL); this.dis("ancre", this.tete(a)); a.passe("poing"); await this.an.attend(560); }
    else if (has("souffle")) { void this.va({ p: p.clone().addScaledVector(d, 2.2).addScaledVector(g, 0.7).add(V(0, 1.1, 0)), c: p.clone().add(V(0, 0.75, 0)), f: f(0.95, 1, 2.5) }, 500); a.passe("calme"); this.o.sound("monte"); for (let i = 0; i < 22; i++) { const b = this.rnd(0, 6.28); this.jette({ p: p.clone().add(V(Math.cos(b) * 1.5, this.rnd(0.3, 1.4), Math.sin(b) * 1.5)), v: V(-Math.cos(b) * 1.3, 0.1, -Math.sin(b) * 1.3), vie: 1.1, taille: 0.06, c: CIEL, sorte: 0, poids: 0 }); } await this.an.attend(700); const k = (has("souffle")!.n ?? 1) - 1, s = this.souffles[k]; if (s) { s.visible = true; await this.an.joue(360, (q) => s.scale.setScalar(Math.max(0.01, q)), sort); } this.onde(p.clone().add(V(0, 0.05, 0)), CIEL, 6); await this.an.attend(360); }
    else if (mien.length) { // raté : la dalle se dérobe sous l'élan, un souffle s'éteint, ou l'ancre retient
      const tenu = has("ancre-tient"), ind = has("indice"); void this.va({ p: p.clone().addScaledVector(g, 1.8).addScaledVector(d, -1.5).add(V(0, 1.5, 0)), c: p.clone().add(V(0, 0.95, 0)), f: f(1, 1.1, 2.7) }, 420); this.auraVers = 0; a.passe("recule"); this.o.sound("rate"); this.dis(tenu ? "ancre" : ind ? "indice" : "rate", this.tete(a)); const q = p.clone(); void this.an.joue(700, (k) => { p.x = q.x + 0.06 * Math.sin(k * 30) * (1 - k); a.g.rotation.z = 0.12 * Math.sin(k * 22) * (1 - k); }, droit); await this.an.attend(420); if (tenu) { this.choc(this.ancre.position, 0.6, CIEL); const y = this.ancre.position.clone(); void this.an.joue(520, (k) => { this.ancre.position.y = y.y - 1.6 * k * k; }, droit).then(() => { this.ancre.visible = false; }); } else { const s = this.souffles[n.mine?.hearts ?? 0]; if (s) { const o = s.getWorldPosition(V()); this.fumee(o, 5, new Color(0.2, 0.2, 0.24), 0.5); s.visible = false; } } a.passe("tete"); await this.an.attend(620); a.g.rotation.z = 0; }
    if (has("eveil")) { this.auraVers = 1; this.o.sound("victoire"); this.dis("eveil", this.tete(a, 2.2)); this.voile(1, 0.85, 0.4, 0.34); this.lumiere(p.clone().add(V(0, 1.2, 0)), 34, SOLEIL); for (let i = 0; i < 3; i++) this.onde(p.clone().add(V(0, 0.1 + i * 0.7, 0)), SOLEIL, 7 + i); a.passe("sacre"); const q = p.y; void this.an.joue(900, (k) => { p.y = q + 0.5 * Math.sin(k * Math.PI); }); await this.portrait(a, 1100, { q: 2.7, d: 2.6 }); }
    if (has("sommet")) { this.dis("sommet", this.soleil.position.clone()); this.o.sound("victoire"); void this.confettis([SOLEIL, CHAUX, CITRON, BRAISE], p.clone().add(V(0, 1, 0)), 1.6); await this.va({ p: p.clone().addScaledVector(d, -3).add(V(0, 0.4, 0)), c: this.soleil.position.clone().add(V(0, -1, 0)), f: 60 }, 1100, doux); } else if (has("limite")) { this.dis("muet", this.tete(a), has("limite")!.n); await this.portrait(a, 900, { q: 2.8 }); }
  }
  protected override async bilan(g: boolean, next: SceneModel) { this.choix.forEach((d) => { d.m.visible = false; }); this.dalles.forEach((d) => { d.m.visible = true; }); for (const [i, a] of this.gens) a.cache = i !== this.m.me; await super.bilan(g, next); }
}
