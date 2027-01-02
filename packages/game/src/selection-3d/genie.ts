import type { GenieView } from "@p2/pedagogy/client";
import { Color, Group, type Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { doux, droit } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { Ampoules, BRAISE, CHAUX, CIEL, CITRON } from "./cratere";
import { SceneCratere, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

type Forme = GenieView["faces"][number]["shape"]; type Face = { g: Group; m: Mesh; c: Vector3; k: number; crac: number };
/** Le milieu de chaque face, dans le repère du masque. */
const MILIEU: Record<Forme, [number, number]> = { ranger: [0, 1.95], ordonner: [-0.92, 0.62], regler: [0.92, 0.62], calculer: [0, 0.05], construire: [0, -1.05] }, BLEU = new Color(0.25, 0.72, 1), C = V(0, 2.75, -4.3);
/**
 * Défi du Génie : Obsidienne, un masque de verre noir qui flotte au bout de l'arène. Chaque face est une façon de
 * répondre : la fendre ouvre le cœur. La Question, elle, vise droit entre les yeux.
 */
export class GenieScene extends SceneCratere<GenieView> {
  private tout = new Group(); private faces: Face[] = []; private coeur: Mesh; private yeux: [Mesh, Mesh]; private heurt = 0; private peine = 0; private vie = new Ampoules(40, 3); private barre: Mesh; private fendu = false; private regard = V(0, 1, 2); private e = 1.12;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "arene"); const gris = this.teintee(0.3, 0.3, 0.34); for (const f of this.w.faces) { const [x, y] = MILIEU[f.shape], g = new Group(), q = this.piece(this.O[`f-${f.shape}`]!, f.open ? this.mat : gris); g.position.set(x, y, 0); q.position.set(-x, -y, 0); g.add(q); this.tout.add(g); this.faces.push({ g, m: q, c: V(x, y, 0), k: 0, crac: f.crack }); }
    this.coeur = this.piece(this.O.coeur!, this.mat, { ombre: false }); this.coeur.position.set(0, 0.2, -0.55); const oeil = (s: number) => { const q = this.piece(this.O.oeil!, this.mat, { ombre: false }); q.position.set(s * 0.56, 0.92, -0.12); q.scale.set(s, 1, 1); this.tout.add(q); return q; }; this.yeux = [oeil(-1), oeil(1)]; this.tout.add(this.coeur); this.tout.position.copy(C); this.tout.scale.setScalar(this.e); this.barre = this.vie.plaque(2.6); this.barre.position.set(0, 5.75, -4.5); this.s.add(this.tout, this.barre); this.pret();
  }
  protected pose() { const w = this.w, me = this.m.me, l = this.choisis([me, ...this.m.seats.map((s) => s.i)], this.large ? 5 : 3); this.seuls(l); l.forEach((i, k) => { const a = this.joueur(i, 0, i !== me); a.g.rotation.z = 0; a.place(k === 0 ? V(-0.3, 0, 2.2) : V((k % 2 ? 1 : -1) * (2.1 + 0.9 * Math.floor((k - 1) / 2)), 0, 0.9 + 0.35 * Math.floor((k - 1) / 2)), Math.PI); a.vise.copy(C); a.passe("pret"); }); this.faces.forEach((f, i) => { f.crac = w.faces[i]!.crack; }); this.balle.visible = true; this.balle.position.copy(this.pied()); this.jauge(w.hp); this.coeur.visible = !this.fendu; }
  private pied() { return V(-0.14, 0.15, 1.5); }
  private jauge(hp: number) { const c = this.vie, n = Math.ceil((40 * hp) / Math.max(1, this.w.max)); c.efface(); for (let x = 0; x < n; x++) for (let y = 0; y < 3; y++) c.pt(x, y, n > 14 ? [110, 200, 255] : [255, 110, 40]); c.montre(); }
  private monde(x: number, y: number, z = 0.32) { return this.tout.localToWorld(V(x, y, z)); }
  /** Les cinq faces, dans leur ordre, puis l'entre-deux des yeux : la Question. */
  protected points(): Point[] { if (this.m.me === null) return []; return [...this.w.faces.map((f) => { const [x, y] = MILIEU[f.shape]; return { p: this.monde(x, y), r: 0.42, vu: f.open }; }), { p: this.monde(0, 1.02), r: 0.34, vu: (this.w.tries ?? 0) > 0 }]; }
  protected override choisi(pick: unknown) { const c = pick as { face?: number; question?: boolean } | null; return c?.question ? this.w.faces.length : (c?.face ?? null); }
  protected override get chaud() { return (this.m.pick as { question?: boolean } | null)?.question === true; }
  protected vue(): Camera { const L = this.large, f = this.champ.bind(this), at = this.accroche, P = at === null ? null : this.points()[at]?.p, x = P ? P.x * 0.1 : 0; if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return this.nous(0, 0.3); return L ? { p: V(1.1 + x, 1.3, 5.6), c: V(x, 2.55, -2.6), f: f(3.4, 2.9, 8.4) } : { p: V(0.5 + x, 1.5, 6.0), c: V(x, 2.75, -2.4), f: f(1.8, 3.6, 8.6) }; }
  protected override anime(dt: number, t: number) {
    const w = this.w, g = this.tout, k = 1 - Math.exp(-dt * 4), v = this.moi?.g.position ?? V(0, 0, 2); this.regard.lerp(this.enJeu ? this.balle.position : V(v.x + 1.1 * Math.sin(t * 0.5), 1, v.z), k); this.heurt *= Math.exp(-dt * 3.4); this.peine *= Math.exp(-dt * 1.6); g.position.set(C.x + 0.12 * Math.sin(t * 0.45), C.y + 0.12 * Math.sin(t * 0.8) - 0.3 * this.peine, C.z - 1.1 * this.heurt); const d = V().copy(this.regard).sub(g.position); g.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)) * 0.35 - 0.3 * this.heurt + 0.02 * Math.sin(t * 23) * this.heurt, Math.atan2(d.x, d.z) * 0.6, 0.03 * Math.sin(t * 0.6) + 0.12 * this.heurt * Math.sin(t * 15));
    this.faces.forEach((f, i) => { const o = f.crac / Math.max(1, w.depth), at = this.accroche === i ? 1 : 0; f.k += (o + 0.18 * at - f.k) * (1 - Math.exp(-dt * 7)); const u = V(f.c.x, f.c.y - 0.2, 0).normalize(); f.g.position.copy(f.c).addScaledVector(u, 0.34 * f.k).add(V(0, 0, 0.3 * f.k + 0.02 * Math.sin(t * 2.1 + i))); f.g.rotation.set(-u.y * 0.22 * f.k + 0.015 * Math.sin(t * 9 + i) * f.crac, u.x * 0.26 * f.k, 0.05 * f.k * (i % 2 ? 1 : -1)); });
    const b = 1 + 0.08 * Math.sin(t * (w.hp < w.max * 0.35 ? 9 : 4)); this.coeur.scale.setScalar(0.62 * b); this.coeur.rotation.y = t * 0.8; for (const [i, q] of this.yeux.entries()) q.scale.set(i ? 1 : -1, 1 - 0.85 * Math.max(0, Math.sin(t * 0.9) - 0.985) * 66 - 0.5 * this.peine, 1); if (this.fendu) return; if (this.rnd() < dt * (4 + 6 * this.faces.reduce((n, f) => n + f.crac, 0))) { const p = this.monde(this.rnd(-0.9, 0.9), this.rnd(-1, 1.7), -0.3); this.jette({ p, v: V(this.rnd(-0.6, 0.6), this.rnd(0.2, 1), this.rnd(0.6, 1.6)), vie: 0.8, taille: 0.05, c: BLEU, sorte: 0, poids: 0 }); }
  }
  protected override libere() { this.vie.libere(); this.barre.geometry.dispose(); }
  protected override depart() { return { p: V(-9, 2.2, 7), c: V(0, 2.6, -4) }; }
  protected override relais(): Partial<Camera> { return { p: V(0.3, 2.2, -0.4), c: V(0, 2.9, -4.3) }; }
  protected override ouvre() { this.heurt = -0.5; this.choc(this.monde(0, 0.9), 0.6, BLEU, "feu"); this.o.sound("gong"); }

  private async tir(a: Athlete, but: Vector3, c: Color, feu: boolean, ms: number) { const p = a.g.position; this.balle.visible = true; this.balle.position.set(p.x + 0.14, 0.15, p.z - 0.72); a.vise.copy(but); await this.shoote(a, but); this.choc(this.balle.position, feu ? 0.8 : 0.45, c); this.feu = feu ? 1 : 0; await this.vole(but, { ms, haut: 0.35, c, lent: feu ? [0.3, 420] : [0.5, 200] }); this.feu = 0; const q = this.balle.position.clone(); void this.an.joue(620, (k) => { this.balle.position.set(q.x + 0.9 * k, q.y + 1.2 * k - 3.6 * k * k, q.z + 2.2 * k); }, droit); }
  /** Le masque en haut, mes épaules en bas : on ne me perd jamais de vue. */
  private nous(x = 0, k = 0): Camera { const f = this.champ.bind(this), p = this.moi?.g.position ?? V(-0.3, 0, 2.2), L = this.large; return L ? { p: V(p.x + 1.5 + x * 0.15, 1.25, p.z + 3.1 - k), c: V(x * 0.25, 2.1, -2.2), f: f(2.9, 2.5, 7.2 - k) } : { p: V(p.x + 0.62, 1.3, p.z + 3.5 - k), c: V(p.x * 0.5 + 0.1 + x * 0.2, 2.3, -2.2), f: f(1.5, 2.95, 7.6 - k) }; }
  protected async recit(ev: SceneEvent[]) {
    const w = this.w, me = this.m.me, f = this.champ.bind(this), coups = ev.filter((e) => e.s !== undefined && ["fissure", "ecaille", "perce", "glisse", "silence"].includes(e.k) && this.gens.has(e.s)).sort((a, b) => Number(b.s === me) - Number(a.s === me)); let hp = w.hp;
    for (const e of coups.slice(0, 3)) {
      const a = this.gens.get(e.s!)!, moi = e.s === me, p = a.g.position; if (e.k === "glisse" || e.k === "silence") { if (moi) { void this.va({ p: V(1.3, 1.2, 4.2), c: V(0, 1.1, 2), f: f(1, 1.1, 2.6) }, 360); await this.rate(a, { chute: e.k === "silence", mot: e.k === "silence" ? "muet" : "rate", ms: 460 }); } else a.passe("tete"); continue; }
      if (moi) this.auraVers = 1; if (e.k === "perce") { const but = this.monde(0, 1.02, 0.1); void this.va(moi ? this.nous(0, 0.2) : { p: V(p.x + 1.2, 0.7, p.z + 1.6), c: V(0, 2, -3), f: f(1.8, 2.1, 5.5) }, 420); this.o.sound("monte"); for (let i = 0; i < 24; i++) { const q = this.rnd(0, 6.28); this.jette({ p: V(p.x + Math.cos(q) * 1.4, this.rnd(0, 1.6), p.z - 0.5 + Math.sin(q) * 1.4), v: V(-Math.cos(q) * 2, 0, -Math.sin(q) * 2), vie: 0.6, taille: 0.07, c: BRAISE, sorte: 0, poids: 0 }); } await this.an.attend(380); const t = this.tir(a, but, BRAISE, true, 620); await this.an.attend(520); void this.va(this.nous(0, 1.3), 620, doux); await t; this.heurt = 1.3; this.peine = 1.2; this.choc(but, 1, CHAUX, "brise"); this.lumiere(but, 40, BLEU); this.voile(0.7, 0.9, 1, 0.34); this.volent(but, 9, [this.O.tesson!], this.mat); hp = e.t ?? Math.max(0, hp - (e.n ?? 0)); this.jauge(hp); this.dis("perce", but.clone().add(V(0, 0.6, 0)), e.n, e.s); await this.an.attend(760); continue; }
      const F = this.faces[e.t!]!, [x, y] = MILIEU[w.faces[e.t!]!.shape], but = this.monde(x, y, 0.3), c = moi ? CITRON : CIEL; void this.va(this.nous(but.x, moi ? 0.5 : 0), 380); await this.an.attend(moi ? 180 : 60); const t = this.tir(a, but, c, false, moi ? 540 : 430); if (moi) { await this.an.attend(460); void this.va(this.nous(but.x * 1.6, 1.1), 520, doux); } await t; this.heurt = 0.45; if (e.k === "fissure") { F.crac = e.n ?? 1; this.choc(but, 0.8, c, "brise"); this.volent(but, 5, [this.O.tesson!], this.mat); this.lumiere(but, 22, BLEU); this.dis("fissure", but.clone().add(V(0, 0.45, 0)), e.n, e.s); } else { this.choc(but, 0.35, c); this.volent(but, 2, [this.O.tesson!], this.mat); hp -= e.n ?? 0; this.jauge(hp); this.dis("nombre", but.clone().add(V(0, 0.45, 0)), e.n, e.s); } await this.an.attend(moi ? 560 : 300);
    }
    for (const e of ev) { if (e.k === "fissure" && e.t !== undefined) this.faces[e.t]!.crac = Math.max(this.faces[e.t]!.crac, e.n ?? 0); if ((e.k === "ecaille" || e.k === "perce") && !coups.slice(0, 3).includes(e)) { hp = Math.max(0, hp - (e.n ?? 0)); this.jauge(hp); } }
    const ci = ev.find((e) => e.k === "cicatrise"); if (ci) { const F = this.faces[ci.t!]!, [x, y] = MILIEU[w.faces[ci.t!]!.shape]; void this.va(this.nous(x), 460); await this.an.attend(360); F.crac = Math.max(0, F.crac - 1); this.o.sound("monte"); this.choc(this.monde(x, y), 0.4, BLEU, "toucher"); this.dis("gene", this.monde(x, y + 0.5)); await this.an.attend(620); }
    if (ev.some((e) => e.k === "brisee")) { // le masque éclate, face après face, puis le cœur
      void this.va({ p: V(0.6, 1.3, 1.8), c: V(0, 2.7, -4.3), f: f(2.4, 2.9, 6.2) }, 600); this.o.sound("monte"); await this.an.joue(700, (k) => { this.heurt = 0.5 * k; this.peine = k; }, droit); this.an.ralentit(0.3, 900); for (const [i, F] of this.faces.entries()) { const q = F.m; this.detache(q); const u = V(F.c.x * 1.6, F.c.y + 1.2, 2.2 + 0.3 * i); this.lache(q, u, V(this.rnd(-3, 3), this.rnd(-3, 3), this.rnd(-3, 3)), { r: 0.3, vie: 2.2 }); } for (const q of [...this.yeux, this.coeur]) q.visible = false; this.fendu = true; const c = this.monde(0, 0.3); this.choc(c, 1.2, CHAUX, "brise"); this.lumiere(c, 60, BLEU); this.voile(0.8, 0.95, 1, 0.6); this.volent(c, 34, [this.O.tesson!], this.mat); for (let i = 0; i < 3; i++) this.onde(c.clone(), i % 2 ? BLEU : CHAUX, 10 + 4 * i); this.dis("brise", c); this.o.sound("foule"); for (const a of this.gens.values()) a.passe("sacre"); await this.an.attend(1500); }
  }
  protected override async bilan(g: boolean, next: SceneModel) { this.barre.visible = false; await super.bilan(g, next); }
}
