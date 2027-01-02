import type { RoiView } from "@p2/pedagogy/client";
import { Group, type Mesh } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { doux, droit, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { Ampoules, BRAISE, CHAUX, CIEL, CITRON } from "./cratere";
import { SceneCratere, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const TRONE = V(0, 0, -3.1), ASSISE = V(0, 0.56, -3.12), COURONNE = V(0, 3.75, -3.3), LIGNE = [V(-0.1, 0, 0.5), V(-1.55, 0, 0.15), V(1.45, 0, 0.1)], FILE = [V(-0.2, 0, 2.1), V(-2.8, 0, 1.2), V(2.7, 0, 1.1), V(-3.5, 0, 0.1), V(3.5, 0, 0)];
/**
 * Roi contre Tous : le trône au bout de l'arène, la couronne qui flotte au-dessus et perd ses pointes. De la file, on
 * court à l'assaut ; du trône, on regarde la file par-dessus sa propre épaule.
 */
export class RoiScene extends SceneCratere<RoiView> {
  private couronne = new Group(); private pointes: Mesh[] = []; private tab = new Ampoules(18, 9); private plaque: Mesh; private bascule = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "arene"); const t = this.piece(this.O.trone!, this.mat, { mobile: false }); t.position.copy(TRONE); this.couronne.add(this.piece(this.O.cercle!, this.mat)); this.couronne.scale.setScalar(1.5); this.couronne.position.copy(COURONNE); for (let i = 0; i < this.w.max; i++) { const p = this.piece(this.O.pointe!, this.mat), a = (i / this.w.max) * Math.PI * 2; p.position.set(Math.sin(a) * 0.34, 0.05, Math.cos(a) * 0.34); p.rotation.set(0.12, a, 0, "YXZ"); this.couronne.add(p); this.pointes.push(p); }
    this.plaque = this.tab.plaque(1.3); this.plaque.position.set(0, 5.1, -4.4); this.s.add(t, this.couronne, this.plaque); this.pret();
  }
  private vus: number[] = [];
  private ou(i: number, w = this.w) { if (i === w.king) return ASSISE; const k = this.vus.filter((x) => x !== w.king && w.queue.slice(0, w.front).includes(x)).sort((a, b) => Number(b === this.m.me) - Number(a === this.m.me) || w.queue.indexOf(a) - w.queue.indexOf(b)).indexOf(i); if (k >= 0) return LIGNE[k % 3]!; const f = this.vus.filter((x) => x !== w.king && !w.queue.slice(0, w.front).includes(x)).sort((a, b) => Number(b === this.m.me) - Number(a === this.m.me)).indexOf(i); return FILE[(f + (w.king === this.m.me || w.queue.slice(0, w.front).includes(this.m.me ?? -1) ? 1 : 0)) % FILE.length]!; }
  protected pose() {
    const w = this.w, me = this.m.me; this.vus = this.choisis([me, w.king, ...w.queue], this.r.r.niveau === "moyenne" ? 5 : this.r.r.agents); this.seuls(this.vus); for (const i of this.vus) { const roi = i === w.king, a = this.joueur(i, i === me ? 0 : 1, !roi && i !== me && !w.queue.slice(0, w.front).includes(i)), p = this.ou(i); a.g.rotation.z = 0; a.place(p.clone(), roi ? 0 : Math.PI); a.vise.copy(roi ? V(0, 1.2, 2) : V(0, 1.9, -3)); if (!roi) a.face(TRONE, true); a.passe(roi ? "assis" : w.queue.slice(0, w.front).includes(i) ? "pret" : "debout"); }
    this.pointes.forEach((p, i) => { p.visible = i < w.shards; p.scale.setScalar(1); }); const t = this.tab, r = String(w.players[w.king]!.reign); t.efface(); t.texte(r, Math.round((18 - t.largeur(r, 1)) / 2), 1, 1, w.king === me ? [224, 255, 70] : [110, 210, 255]); t.montre();
  }
  private get roi() { return this.m.me !== null && this.w.king === this.m.me; }
  /** De la file : l'assaut, puis l'élan. Du trône : garder, puis défier. */
  protected points(): Point[] { const me = this.moi; if (!me) return []; if (this.roi) return [{ p: V(0.02, 2.25, -2.75), r: 0.36 }, { p: V(-0.2, 1.1, 0.4), r: 0.5 }]; const p = me.g.position; return [{ p: V(0, 2.0, -2.7), r: 0.5 }, { p: V(p.x + (this.large ? 0.95 : 0.66), this.large ? 1.45 : 1.0, p.z + 0.1), r: this.large ? 0.34 : 0.28 }]; }
  protected override choisi(pick: unknown) { const a = (pick as { act?: string } | null)?.act; return a === "garde" || a === "assaut" ? 0 : a === "defi" || a === "elan" ? 1 : null; }
  protected override get chaud() { const a = (this.m.pick as { act?: string } | null)?.act; return a === "defi" || a === "assaut"; }
  protected override repos(a: Athlete) { a.passe(this.roi ? "assis" : "pret"); }
  protected override elan(a: Athlete) { if (!this.roi) a.passe(this.chaud ? "vise" : "calme"); }
  protected vue(): Camera {
    const L = this.large, f = this.champ.bind(this), P = this.accroche === null ? null : this.points()[this.accroche]?.p, k = this.viseur?.force ?? 0, x = P ? P.x * 0.08 : 0, me = this.moi?.g.position ?? V(0, 0, 1); if (this.roi) { if (this.ph === "question") return { p: V(1.9, 2.3, -0.9), c: V(-0.1, 1.55, -2.9), f: f(1.2, 1.3, 2.9) }; return L ? { p: V(1.5, 3.7, -4.9), c: V(-0.25, 0.75, 0.1), f: f(2.9, 1.9, 5.2) } : { p: V(1.0, 4.1, -5.2), c: V(0, 0.6, -0.1), f: 58 }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(me.x + 1.15, 1.35, me.z + 2.2), c: V(me.x * 0.5 - 0.1, 1.5, -2), f: f(1.35, 1.4, 2.8) }; return L ? { p: V(1.0 + x, 2.3, 5.6 - k * 0.4), c: V(0, 2.1, -2.4), f: f(3, 2.5, 7.9) } : { p: V(0.55 + x, 2.6, 5.9 - k * 0.4), c: V(0, 2.0, -2.2), f: f(1.95, 3.1, 8) };
  }
  protected override anime(dt: number, t: number) { const c = this.couronne; this.bascule *= Math.exp(-dt * 3); c.rotation.y = t * 0.45; c.rotation.z = Math.sin(t * 13) * 0.3 * this.bascule; c.position.y += (COURONNE.y + 0.06 * Math.sin(t * 1.3) - c.position.y) * (this.enJeu ? 0 : 1 - Math.exp(-dt * 4)); if (!this.enJeu && this.moi && this.accroche !== null && !this.roi && this.ph !== "fin") this.moi.vise.lerp(this.points()[this.accroche]!.p, 0.15); }
  protected override libere() { this.tab.libere(); this.plaque.geometry.dispose(); }
  protected override depart() { return { p: V(12.5, 4.6, 6), c: V(0, 0.5, 0) }; }
  protected override relais(): Partial<Camera> { return { p: V(1.9, 1.5, -0.2), c: V(0, 2.2, -3.2) }; }
  protected override podium() { return { p: V(0, 0, 1.0), cap: 0.1 }; }

  protected async recit(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, me = this.m.me, n = next.world as RoiView, G = (i?: number) => (i === undefined ? undefined : this.gens.get(i)), K = G(w.king), f = this.champ.bind(this), moiRoi = this.roi, coeur = V(0, 1.75, -2.5); const tient = ev.find((e) => e.k === "tient" || e.k === "defie"), eclat = ev.find((e) => e.k === "eclat");
    for (const e of ev) if (e.k === "elan" && e.s !== me) G(e.s)?.passe("calme");
    const mien = ev.find((e) => e.s === me && ["elan", "assaut-rate", "loupe"].includes(e.k)), M = this.moi; if (mien && M && !moiRoi) { const p = M.g.position; void this.va({ p: V(p.x + 1.5, 1.1, p.z - 1.9), c: V(p.x, 1.0, p.z), f: f(1, 1.05, 2.5) }, 460); if (mien.k === "elan") { M.passe("calme"); this.auraVers = 1; this.o.sound("monte"); this.dis("nombre", this.tete(M, 1.5), mien.n); for (let i = 0; i < 16; i++) { const a = this.rnd(0, 6.28); this.jette({ p: V(p.x + Math.cos(a) * 1.3, 0.1, p.z + Math.sin(a) * 1.3), v: V(-Math.cos(a) * 1.7, 0.9, -Math.sin(a) * 1.7), vie: 0.7, taille: 0.05, c: CITRON, sorte: 0, poids: 0 }); } this.onde(V(p.x, 0.03, p.z), CITRON, 6); await this.an.attend(900); } else await this.rate(M, { chute: mien.k === "assaut-rate" }); }
    // l'assaut : chacun son tour, le plus fort en dernier
    const A = ev.filter((e) => e.k === "assaut" && G(e.s)).sort((a, b) => Number(a.s === me) - Number(b.s === me)).slice(-3); if (A.length) { if (moiRoi) void this.va({ p: V(1.7, 2.5, -5.1), c: V(-0.1, 1.5, -1.4), f: f(1.8, 1.5, 3.8) }, 480); else void this.va({ p: V(2.9, 1.5, 1.6), c: V(0, 1.55, -2), f: f(2.1, 1.7, 4.6) }, 480); await this.an.attend(200); }
    for (const [j, e] of A.entries()) { const a = G(e.s)!, d = a.g.position.clone(), moi = e.s === me, c = moi ? CITRON : CIEL, but = V((j - (A.length - 1) / 2) * 0.55, 0.9, -2.0); if (moi) this.auraVers = 1; a.vise.copy(coeur); a.face(TRONE); a.passe("court"); this.o.sound("pas"); await a.va(d.clone().lerp(V(but.x, 0, -1.1), 0.72), 6.4); a.passe("heurte"); const h = lance(a.g.position.clone(), but, 0.7); let lent = false; await this.an.joue(380, (k) => { h(k, a.g.position); this.jette({ p: a.g.position.clone().add(V(0, 0.9, 0)), v: V(), vie: 0.3, taille: 0.2, c, sorte: 5 }); if (moi && k > 0.5 && !lent) { lent = true; this.an.ralentit(0.3, 360); } }, droit); this.choc(but.clone().add(V(0, 0.9, -0.4)), 0.45 + 0.18 * (e.n ?? 1), c); this.bascule = 1; if (moi) this.voile(0.8, 1, 0.2, 0.2); this.dis("nombre", but.clone().add(V(0, 1.6, 0)), e.n); K?.passe("recule"); const s = lance(a.g.position.clone(), V(but.x * 2.2, 0, -0.3), 0.5); a.passe("recule"); void this.an.joue(420, (k) => { s(k, a.g.position); }, droit).then(() => { this.poussiere(a.g.position, 3); a.passe("pret"); }); await this.an.attend(moi ? 360 : 180); }
    // le roi répond : un mur de lumière autour du trône, ou rien s'il vacille
    if (K) {
      if (moiRoi) { void this.va({ p: V(1.7, 1.9, -0.5), c: V(0, 1.9, -3.1), f: f(1.3, 1.4, 2.9) }, 420); this.auraVers = tient ? 1 : 0; }
      if (tient) { const c = tient.k === "defie" ? BRAISE : moiRoi ? CITRON : CIEL; K.g.position.copy(ASSISE).add(V(0, 0.1, 0.55)); K.passe(tient.k === "defie" ? "defie" : "garde"); this.choc(V(0, 1.8, -2.4), 0.7, c, "monte"); for (let i = 0; i < 3; i++) { void this.an.attend(i * 110).then(() => this.onde(V(0, 0.7 + i * 0.5, -3), c, 8, 0.7)); } this.dis(eclat ? "touche" : "repousse", this.tete(K, 2.1)); await this.an.attend(620); } else if (ev.some((e) => e.k === "vacille")) { K.g.position.copy(ASSISE).add(V(0, 0.1, 0.5)); await this.rate(K, { ms: 460 }); }
    }
    if (eclat) { void this.va({ p: V(1.4, 2.9, -0.4), c: COURONNE.clone().add(V(0, -0.3, 0)), f: f(1.3, 1.3, 3.2) }, 420); await this.an.attend(340); for (let i = w.shards - 1; i >= (eclat.t ?? 0); i--) { const p = this.pointes[i]; if (!p) continue; const q = this.piece(this.O.pointe!, this.mat); p.getWorldPosition(q.position); p.getWorldQuaternion(q.quaternion); q.scale.setScalar(1.5); this.s.add(q); p.visible = false; this.an.ralentit(0.25, 420); this.choc(q.position, 0.7, CHAUX, "brise"); this.bascule = 1.4; this.lache(q, V(this.rnd(-1.4, 1.4), 2.4, 1.8), V(this.rnd(-7, 7), 5, this.rnd(-7, 7)), { r: 0.1, vie: 3.4 }); this.dis("eclat", q.position.clone().add(V(0, 0.4, 0))); await this.an.attend(460); } }
    if (ev.some((e) => e.k === "recolle")) { const p = this.pointes[Math.min(this.pointes.length, n.shards) - 1]!; p.visible = true; void this.va({ p: V(1.4, 2.9, -0.4), c: COURONNE.clone().add(V(0, -0.3, 0)), f: f(1.3, 1.3, 3.2) }, 380); await this.an.joue(520, (k) => { p.scale.setScalar(Math.max(0.01, k)); }, sort); this.choc(COURONNE, 0.5, CITRON, "feu"); await this.an.attend(360); }
    const s = ev.find((e) => e.k === "sacre"), N = G(s?.s); if (s && N) { // l'ancien descend, le nouveau monte, la couronne se refait au-dessus de lui
      K?.passe("tete"); if (K) { void K.va(V(2.6, 0, 0.6), 3.6); K.g.position.y = 0; } void this.plan({ p: V(-2.6, 1.2, 1.4), c: V(0, 1.4, -2.2), f: f(1.9, 1.6, 4.6) }, { p: V(-1.5, 1.4, 0.9), c: V(0, 2.1, -3) }, 1900, doux); N.passe("court"); await N.va(V(0, 0, -1.2), 4.4); const h = lance(V(0, 0, -1.2), ASSISE, 0.5); N.passe("saute"); await this.an.joue(420, (k) => { h(k, N.g.position); }, droit); N.g.position.copy(ASSISE); this.tourne(N, 0); N.passe("assis"); N.vise.set(0, 1.4, 3); this.tourne(N, 0); this.pointes.forEach((p, i) => { p.visible = true; void this.an.joue(320 + i * 120, (k) => { p.scale.setScalar(Math.max(0.01, k)); }, sort); }); const y = this.couronne.position.y; await this.an.joue(620, (k) => { this.couronne.position.y = y - 0.5 * k; }, sort); this.choc(V(0, 2.9, -3), 0.9, BRAISE, "gong"); this.voile(1, 0.8, 0.3, 0.3); this.dis("sacre", this.tete(N, 2.5)); this.o.sound(s.s === me ? "victoire" : "foule"); void this.confettis([CITRON, CIEL, BRAISE, CHAUX], V(0, 0, -2.4), 1); for (const a of this.gens.values()) if (a !== N) a.passe(a === K ? "tete" : "applaudit"); await this.an.attend(900); }
  }
}
