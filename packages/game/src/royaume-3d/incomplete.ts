import type { royaume } from "@p2/pedagogy/client";
import { Group, InstancedMesh, MathUtils, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place, Visee } from "../trois-d/types";
import { ARCHIVES, REFLETS_ARCHIVES, SCRIBES } from "./archives";
import { CourScene, PAPIERS, T } from "./base";
import type { DitRoyaume } from "./types";

type Vue = royaume.IncompleteView; type Choix = { demande?: number; tranche?: number };
/** Cotes du tableau (`atelier/royaume/archives.ts`) : cinq rangs à épousseter, quatre médaillons au-dessus. */
const Y = 2.3, L = 2.62, COL = 0.58, RANG = 0.38, HAUT = 0.65, MED = 1.06, FACE = 0.033, RANGS = 5, COLS = 4, M = new Matrix4(), Q = new Quaternion(), E = new Vector3(), BAS = V(0, -1, 0);
const rangY = (k: number) => HAUT - RANG * (k + 0.5), colX = (k: number) => (k - 1.5) * COL;

/**
 * Le Jeu à information incomplète, en volume. Aux archives, tout est sous la poussière : on frotte un rang du tableau pour
 * découvrir ses quatre nombres, ou un médaillon pour donner son avis à la reine. Le tableau bascule alors sur le dossier suivant.
 * Raté : la poussière s'envole, puis retombe au même endroit ; rien n'est découvert, rien n'est perdu.
 */
export class IncompleteScene extends CourScene {
  private G: Record<string, BufferGeometry>; private tableau = new Group(); private gris: Mesh[] = []; private medailles: Mesh[] = []; private chiffres: InstancedMesh[] = []; private filet: Mesh; private support: Mesh; private plumes: Mesh; private manche: Mesh; private portrait_: Mesh;
  /** Ce qui est écrit au tableau, et de combien chaque nombre est sorti. */ private valeurs: (number[] | null)[] = []; private sorti: number[][] = []; private pointe = V(); private recit = false; private bascule = 0; private main_ = V(); private vole: number | null = null; private gagne = false; private roi: number | null = null; private eclair = 1.7;
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_ARCHIVES, 0xd9c7a8, 0.5); this.installe(packs.lieu, ARCHIVES); this.assemble(packs.fete, r.r.niveau === "haute" ? SCRIBES : SCRIBES.filter((_, i) => i % 2 === 0)); r.grade = { ...r.grade, exposition: 0.62, ombres: [0.02, 0.01, 0.02], lumieres: [1.03, 1, 0.94], vignette: 0.24, halo: 0.26 }; this.c.lisere.value.setRGB(1, 0.86, 0.6).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.3, 0.5, 0.52); this.c.r1c.value.setRGB(0.6, 0.42, 0.24);
    this.G = packs.jeu.geo; const fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}) => { const x = this.piece(this.G[k]!, this.mat, { reflet: false, ombre: fin, ...q }); this.s.add(x); return x; };
    this.support = P("portant", { mobile: false, reflet: true }); this.tableau.add(P("tableau", { reflet: true })); this.s.add(this.tableau); for (let k = 0; k < RANGS; k++) { const x = P("poussiere", { ombre: false }); this.gris.push(x); this.tableau.add(x); } for (let k = 0; k < COLS; k++) { const x = P(`medaillon-${k}`); this.medailles.push(x); this.tableau.add(x); } this.filet = P("filet", { ombre: false }); this.tableau.add(this.filet);
    for (let n = 0; n < 10; n++) { const x = new InstancedMesh(this.G[`chiffre-${n}`]!, this.mat, 40); x.frustumCulled = false; x.count = 0; x.visible = false; this.tableau.add(x); this.chiffres.push(x); } this.plumes = P("plumeau"); this.manche = P("perche"); this.portrait_ = P("cadre", { mobile: false, reflet: true }); this.pointe.copy(this.repos); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get bx() { return this.large ? 0.75 : 0; }
  private get ici() { return this.large ? V(-1.35, 0, 1.15) : V(-0.86, 0, 1.55); }
  /** Où les plumes attendent, au-dessus de l'épaule. */
  private get repos() { const p = this.ici; return this.large ? V(p.x + 0.35, 2.1, p.z + 0.1) : V(p.x + 0.5, 0.62, p.z + 0.3); }
  private get autres() { return this.m.seats.filter((s) => s.i !== this.m.me).map((s) => s.i).slice(0, this.large ? 4 : 2); }
  private bureau(k: number) { return this.large ? [V(2.75, 0, 1.15), V(-2.35, 0, 0.5), V(3.3, 0, 0.35), V(-2.9, 0, 1.3)][k]! : [V(0.86, 0, 1.5), V(0.1, 0, 1.15)][k]!; }

  protected pose() {
    const w = this.w, me = this.m.me, fin = this.ph === "fin", autres = this.autres; this.tableau.position.set(this.bx, Y, 0); this.support.position.set(this.bx, 0, 0); this.tableau.visible = this.support.visible = !fin; this.portrait_.visible = fin; this.portrait_.position.set(0, 0, 0.1); this.portrait_.scale.setScalar(0.86); this.plumes.visible = this.manche.visible = !fin && me !== null && !w.fini; for (const [i, a] of this.gens) a.g.visible = i === me || autres.includes(i);
    if (!fin) { if (me !== null) { const a = this.enfant(me); if (!a.enRoute) a.place(this.ici, this.large ? 0.75 : 0.62); a.passe(w.fini ? "mains" : "perche"); a.humeur = "calme"; } autres.forEach((i, k) => { const neuf = !this.gens.has(i), a = this.enfant(i), p = this.bureau(k); if (neuf) a.ombres(false); a.g.visible = true; if (!a.enRoute) a.place(p, p.x > this.bx ? -0.6 : 0.5); a.passe(["regarde", "droit", "mains", "regarde"][k]!); a.humeur = "calme"; }); }
    this.ecrit(w.donnees); this.bascule = 0; this.vole = null; this.medailles.forEach((x, k) => { x.position.set(colX(k), MED, FACE); x.rotation.set(0, 0, 0); x.scale.setScalar(0.92); x.visible = true; });
  }
  /** Écrit au tableau ce que l'élève sait ; le reste est sous la poussière. */
  private ecrit(d: (number[] | null)[]) { this.valeurs = d.map((x) => (x ? [...x] : null)); this.sorti = d.map((x) => Array.from({ length: COLS }, () => (x ? 1 : 0))); this.gris.forEach((x, k) => { x.visible = !d[k]; x.position.set(0, rangY(k), FACE); x.scale.set(1, 1, 1); x.rotation.z = k % 2 ? Math.PI : 0; }); this.grave(); }
  private grave() {
    const n = Array.from({ length: 10 }, () => 0); this.valeurs.forEach((l, k) => l?.forEach((v, c) => { const q = this.sorti[k]![c]!; if (q < 0.01) return; const t = String(v), e = t.length > 3 ? 0.95 : 1.1, pas = 0.118 * e; [...t].forEach((x, i) => { const d = Number(x), m = this.chiffres[d]!; if (Number.isNaN(d) || n[d]! >= 40) return; m.setMatrixAt(n[d]!++, M.compose(E.set(colX(c) + (i - (t.length - 1) / 2) * pas, rangY(k) - 0.055, FACE + 0.02 + 0.12 * (1 - q)).clone(), Q.identity(), V(e * q, e * q, e))); }); }));
    this.chiffres.forEach((x, k) => { x.count = n[k]!; x.visible = n[k]! > 0; x.instanceMatrix.needsUpdate = true; });
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const c = (pick ?? {}) as Choix; return typeof c.demande === "number" ? c.demande : typeof c.tranche === "number" ? RANGS + c.tranche : null; }
  /** Un point du tableau, dans la salle. */
  private au(x: number, y: number, z = 0) { return this.tableau.localToWorld(V(x, y, FACE + z)); }
  /** Dans l'ordre de la page : cinq rangs, puis quatre médaillons. Un rang découvert porte son nom au-dessus de ses nombres. */
  places(): Place[] {
    const jeu = this.ph !== "fin"; this.tableau.updateWorldMatrix(true, false);
    return [...Array.from({ length: RANGS }, (_, k) => this.placeDe(this.au(0, rangY(k) + (this.valeurs[k] ? 0.125 : 0), 0.05), 1.35, jeu)), ...Array.from({ length: COLS }, (_, k) => this.placeDe(this.au(colX(k), MED, 0.05), 0.36, jeu))];
  }
  /** Tout le rang répond, d'un bord à l'autre du tableau. */
  override vise(v: Visee | null): number | null {
    if (!v) return super.vise(v); this.viseur = v; const p = this.surTableau(v); let at: number | null = null; if (Math.abs(p.x) < L / 2 + 0.15) { if (p.y > HAUT && p.y < 1.55) at = RANGS + MathUtils.clamp(Math.round(p.x / COL + 1.5), 0, COLS - 1); else if (p.y <= HAUT && p.y > HAUT - RANGS * RANG - 0.15) { const k = Math.min(RANGS - 1, Math.floor((HAUT - p.y) / RANG)); at = this.valeurs[k] ? null : k; } }
    if (at !== this.accroche && at !== null) this.o.sound(this.sonAccroche!); this.accroche = at; return at;
  }
  private surTableau(v: { x: number; y: number }) { const a = this.cam.position, b = this.aDistance(v.x, v.y, 1).sub(a), k = (0.1 - a.z) / b.z; return V(a.x + b.x * k - this.bx, a.y + b.y * k - Y, 0); }
  protected override change(p: Phase) { if (p === "fin" && !this.portrait_.visible) { this.juge(this.w); this.pose(); this.podium(); } }

  // ───── caméra ─────
  protected vueDe(): Camera {
    const g = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.26) * 0.5; return g ? { p: V(q, 1.7, 6.2), c: V(0, 1.62, 0), f: this.champ(2.9, 1.95, 6.2) } : { p: V(q * 0.7, 1.75, 6.4), c: V(0, 1.5, 0), f: this.champ(1.2, 2.1, 6.4, 24, 66) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const at = this.accroche, y = at === null ? 2.2 : at < RANGS ? Y + rangY(at) * 0.35 : 2.6; return g ? { p: V(0.4, 2.2, 5.4), c: V(0.35, y * 0.5 + 1.05, 0), f: this.champ(2.1, 1.7, 5.4) } : { p: V(0, 2.6, 6.3), c: V(0, y * 0.4 + 1.72, 0), f: this.champ(1.5, 3.5, 6.3, 30, 72) }; }
    return g ? { p: V(0.05, 2.3, 6.3 - k * 0.2), c: V(0, 2.0, 0), f: this.champ(2.9, 2.06, 6.3) } : { p: V(0, 2.55, 6.7 - k * 0.2), c: V(0, 1.72, 0), f: this.champ(1.46, 2.5, 6.7, 26, 66) };
  }

  // ───── chaque image ─────
  /** Les plumes à `p`, la perche jusqu'à la main de l'élève. */
  private tend(p: Vector3) { const a = this.moi; if (!a) return; const h = this.main_; a.mains[1]!.updateWorldMatrix(true, false); a.mains[1]!.getWorldPosition(h); const d = h.clone().sub(p), l = d.length(); d.divideScalar(l || 1); this.plumes.position.copy(p); this.plumes.quaternion.setFromUnitVectors(BAS, d); this.manche.position.copy(p).addScaledVector(d, 0.03); this.manche.quaternion.copy(this.plumes.quaternion); this.manche.scale.set(1, l + (p.y < 1 ? 0.05 : 0.22), 1); }
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), v = this.viseur, at = this.accroche, me = this.m.me, jeu = (this.ph === "choix" || this.ph === "question" || this.ph === "attente") && !this.recit; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain; this.tableau.rotation.x = this.bascule + Math.sin(t * 0.6) * 0.006 * b;
    const k = at !== null && at < RANGS ? at : null, m = at !== null && at >= RANGS ? at - RANGS : null, f = v?.force ?? 0; this.filet.visible = jeu && k !== null && !this.valeurs[k]; if (k !== null) this.filet.position.set(0, rangY(k), FACE + 0.03);
    if (jeu) { this.gris.forEach((x, i) => { const s = i === k && v ? 1 - 0.22 * f : 1; x.scale.set(1, s, 1 + (i === k ? 0.5 + f : 0)); x.position.x = i === k && v ? Math.sin(t * 34) * 0.006 * f * b : 0; }); this.medailles.forEach((x, i) => { const s = i === m ? 1.14 + 0.14 * f : 0.92; x.scale.setScalar(x.scale.x + (s - x.scale.x) * e(10)); x.position.z += (FACE + (i === m ? 0.07 : 0) - x.position.z) * e(10); x.rotation.y = i === m && !v ? Math.sin(t * 2.2) * 0.3 * b : x.rotation.y * (1 - e(8)); }); }
    if (this.plumes.visible) {
      if (jeu) { let q = this.repos.add(V(0, Math.sin(t * 1.6) * 0.02 * b, 0)); if (v) { const p = this.surTableau(v); q = V(this.bx + MathUtils.clamp(p.x, -1.35, 1.35), Y + MathUtils.clamp(p.y, -1.3, 1.45), 0.2); if (at !== null && b && this.rnd() < dt * (8 + 30 * f)) { if (k !== null) this.fumee(q.clone(), 1, T.poudre, 0.24); else this.eclats(q.clone(), 1, 0.9, T.or); } } else if (k !== null) q = V(this.bx - 0.95 + Math.sin(t * 3) * 0.05 * b, Y + rangY(k), 0.22); else if (m !== null) q = V(this.bx + colX(m) - 0.16, Y + MED - 0.2, 0.26); this.pointe.lerp(q, e(v ? 24 : 8)); }
      this.tend(this.pointe);
    }
    if (this.ph === "fin" && this.roi !== null && b && (this.eclair -= dt) < 0) { this.eclair = 1.7; this.lumiere(V(0, 1.7, 0.9), 1.6, T.or); this.o.sound("carte"); this.eclats(V(this.rnd(-0.7, 0.7), 2.5, 0.3), 9, 1.3, T.or); }
    const but = this.plumes.visible ? this.pointe : V(this.bx, Y, 0.3); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? (i === this.roi ? V(0, 1.7, 8) : V(0, 1.6, 2.5)) : i === me ? but : V(this.bx + Math.sin(t * 0.3 + i * 2) * 1.1, 1.7, 2.4), e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t);
  }

  // ───── récit ─────
  protected override async arrive() { const g = this.large; this.tous("salut", "calme", (i) => i !== this.m.me); await this.plan({ p: V(2.1, 4.2, 2.2), c: V(-0.9, 3.4, -3), f: g ? 48 : 60 }, { p: V(-0.3, 2.5, 3.7), c: V(this.bx, 2.3, 0) }, 1700, doux); this.o.sound("porte"); await this.va(this.vueDe(), 1100, doux); }
  protected override apres() { this.recit = false; }
  private pres(y: number): Camera { return this.large ? { p: V(0.45, 2.1, 5), c: V(this.bx * 0.75, 1.3 + y * 0.35, 0), f: this.champ(1.95, 1.55, 5) } : { p: V(0, 2.4, 6.2), c: V(0, 1.35 + y * 0.3, 0), f: this.champ(1.42, 2.2, 6.2, 26, 64) }; }
  private async vers(p: Vector3, ms: number) { const a = this.pointe.clone(); await this.an.joue(ms, (k) => { this.pointe.lerpVectors(a, p, k); }, doux); }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const w1 = next.world as Vue, me = this.m.me, d = ev.find((e) => e.k === "donnee" && e.s === me), a = ev.find((e) => (e.k === "avis-juste" || e.k === "avis-faux") && e.s === me), c = (this.m.pick ?? {}) as Choix; this.recit = true; this.conduit(); this.filet.visible = false; for (const e of ev) if (e.s !== undefined && e.s !== me) this.voisin(e);
    if (me !== null && d) await this.epoussette(d.t!, w1.donnees[d.t!] ?? null); else if (me !== null && a) await this.avis(a, c.tranche ?? a.t!, w1); else if (me !== null && ev.some((e) => e.k === "rate" && e.s === me)) await this.manque(c); else await this.an.attend(900, true);
    if (ev.some((e) => e.k === "fin")) await this.finale(w1);
  }
  /** Les autres travaillent à leur propre dossier : on voit qu'ils ont trouvé, jamais quoi. */
  private voisin(e: Fait) { const a = this.gens.get(e.s!); if (!a?.g.visible) return; const p = a.g.position.clone().add(V(0, 1, 0.3)); if (e.k === "donnee") { a.passe("seme"); this.fumee(p, 3, T.poudre, 0.3); } else if (e.k === "avis-juste") { a.passe(a.fete); a.humeur = "joie"; this.eclats(p, 12, 1.6, T.or); } else if (e.k === "rate" || e.k === "avis-faux") { a.passe("oups"); a.humeur = "oh"; } }
  /** Les plumes traversent le rang ; la poussière s'entasse devant elles et tombe au bout. */
  private async epoussette(k: number, l: number[] | null) {
    const a = this.moi, y = rangY(k), x = this.gris[k]!, l2 = (L - 0.26) / 2, P = (u: number) => V(this.bx + MathUtils.lerp(-1.18, 1.22, u), Y + y, 0.17); void this.va(this.pres(y), 460); await this.vers(P(0), 260); this.o.sound("juste"); this.valeurs[k] = l; this.sorti[k] = [0, 0, 0, 0]; let vu = -1;
    await this.an.joue(780, (u) => { this.pointe.copy(P(u)); this.pointe.y += Math.sin(u * 34) * 0.07; x.scale.set(Math.max(0.02, 1 - u), 1, 1 + u * 2.4); x.position.x = l2 * u; for (let c = 0; c < COLS; c++) { const q = MathUtils.clamp((u - (colX(c) + 1.3) / 2.5) * 6, 0, 1); this.sorti[k]![c] = q; if (q > 0 && c > vu) { vu = c; this.o.sound("compte"); this.eclats(this.au(colX(c), y, 0.1), 8, 1.2, T.or); } } this.grave(); if (this.rnd() < 0.7) this.fumee(this.pointe.clone(), 1, T.poudre, 0.3); }, entre);
    x.visible = false; this.sorti[k] = [1, 1, 1, 1]; this.grave(); this.fumee(P(1), 7, T.poudre, 0.5); this.o.sound("glisse"); if (a) { a.passe("hisse"); a.humeur = "joie"; } this.foule?.acclame(1); this.dis("revele", this.au(0, y + 0.3, 0.1), undefined, k); void this.vers(this.repos, 400); await this.an.attend(1050, true);
  }
  /** La poussière s'envole, tout le monde éternue, et elle retombe au même endroit. */
  private async manque(c: Choix) {
    const a = this.moi, k = c.demande, p = k !== undefined ? V(this.bx, Y + rangY(k), 0.2) : V(this.bx + colX(c.tranche ?? 0), Y + MED, 0.25); void this.va(this.pres(k !== undefined ? rangY(k) : 0.8), 420); await this.vers(p, 260); this.o.sound("faux");
    for (const s of [-0.9, 0, 0.9]) if (k !== undefined || s === 0) this.fumee(p.clone().add(V(s, 0, 0.05)), 5, T.poudre, 0.55); if (a) { a.passe("oups"); a.humeur = "oh"; } const x = k === undefined ? null : this.gris[k]!; await this.an.joue(520, (u) => { if (x) { x.position.z = FACE + Math.sin(u * Math.PI) * 0.3; x.scale.z = 1 + Math.sin(u * Math.PI) * 2; } this.pointe.copy(p).add(V(Math.sin(u * 22) * 0.1, 0, 0.1)); }, sort); if (x) { x.position.z = FACE; x.scale.set(1, 1, 1); } this.dis("rate", V(this.bx, 2.2, 0.4)); void this.vers(this.repos, 420); await this.an.attend(620, true); if (a) a.humeur = "moue"; await this.an.attend(620, true);
  }
  /** L'avis : le médaillon choisi se détache et part pour la reine ; puis le tableau bascule sur le dossier suivant. */
  private async avis(e: Fait, dit: number, w1: Vue) {
    const ok = e.k === "avis-juste", a = this.moi, x = this.medailles[dit]!, p0 = x.position.clone(), z = V(0, 0.5, 0.95); void this.va(this.pres(0.9), 460); await this.vers(V(this.bx + colX(dit) - 0.1, Y + MED - 0.12, 0.25), 240); this.o.sound("bois"); await this.an.joue(520, (u) => { x.position.lerpVectors(p0, z, u); x.rotation.y = u * Math.PI * 2; x.scale.setScalar(0.92 + u * 0.95); }, elan); this.o.sound("compte"); await this.an.attend(280, true); const q = this.tableau.localToWorld(z.clone());
    if (ok) { this.o.sound("juste"); this.eclats(q, 30, 2.6, T.or); this.onde(q, T.or, 4, 0.6); this.lumiere(q, 1.3, T.or); this.frappe(q, 0.25); if (a) { a.passe("hisse"); a.humeur = "joie"; } this.foule?.acclame(1.6); this.dis("bonAvis", q.clone().add(V(0, 0.55, 0)), e.n); await this.an.attend(1150, true); await this.an.joue(340, (u) => { x.position.y = z.y + u * 2.6; x.scale.setScalar(1.87 * (1 - u * 0.6)); x.rotation.y = u * 9; }, entre); x.visible = false; this.o.sound("carte"); }
    else { // celui qu'il fallait s'éclaire ; l'autre retourne à sa place
      this.o.sound("faux"); if (a) { a.passe("oups"); a.humeur = "oh"; } const y = this.medailles[e.t!]!; await this.an.joue(420, (u) => { x.position.lerpVectors(z, p0, u); x.scale.setScalar(1.87 - u * 0.95); }, doux); this.o.sound("compte"); const r = this.au(colX(e.t!), MED, 0.2); this.eclats(r, 12, 1.4, T.or); this.onde(r, T.or, 2.6, 0.5); void this.an.joue(420, (u) => { y.scale.setScalar(0.92 + 0.5 * u); y.position.z = FACE + 0.2 * u; }, elan); this.dis("mauvaisAvis", V(this.bx, Y + 0.15, 0.4), undefined, e.t); await this.an.attend(1300, true); if (a) a.humeur = "calme"; }
    if (w1.avis === this.w.avis || w1.fini) return; void this.vers(this.repos, 400); void this.va(this.vueDe(), 700); this.o.sound("levier"); await this.an.joue(380, (u) => { this.bascule = (Math.PI / 2) * u; }, entre); this.ecrit(w1.donnees); this.medailles.forEach((m, k) => { m.visible = true; m.position.set(colX(k), MED, FACE); m.rotation.set(0, 0, 0); m.scale.setScalar(0.92); }); await this.an.joue(520, (u) => { this.bascule = (-Math.PI / 2) * (1 - u); }, elan); this.bascule = 0; this.o.sound("porte"); this.fumee(V(this.bx, Y - 0.6, 0.3), 9, T.poudre, 0.7); await this.an.attend(320, true);
  }
  private juge(w: Vue) { const me = this.m.me, j = w.joueurs, top = Math.max(...j.map((x) => x.pts)); this.gagne = me !== null && w.passes.filter((p) => p.dit === p.bon).length >= Math.ceil(w.avisMax / 2); const r = this.gagne ? me! : j.findIndex((x, i) => x.pts === top && i !== me); this.roi = top > 0 && r >= 0 ? r : null; }
  /** Le bon conseiller entre dans la galerie : il pose dans le grand cadre, et les autres viennent l'admirer. */
  private podium() {
    const me = this.m.me, l = [...new Set([...(me === null ? [] : [me]), ...(this.roi === null ? [] : [this.roi]), ...this.autres])].slice(0, 5); for (const [i, a] of this.gens) a.g.visible = l.includes(i); const r = this.roi === null ? null : this.enfant(this.roi); if (r) { r.g.visible = true; r.place(V(0, 0.37, -0.08), 0); r.passe("portrait"); r.humeur = "joie"; }
    const places = this.large ? [V(-1.65, 0, 0.7), V(1.65, 0, 0.7), V(-2.35, 0, 0.3), V(2.35, 0, 0.3)] : [V(-0.82, 0, 1.15), V(0.82, 0, 1.15), V(-1.3, 0, 0.4), V(1.3, 0, 0.4)]; l.filter((i) => i !== this.roi).forEach((i, k) => { const a = this.enfant(i), p = places[k]!; a.g.visible = true; a.place(p, p.x < 0 ? 0.75 : -0.75); a.passe(this.roi === null ? "mains" : i === me ? "salut" : "bravo"); a.humeur = this.roi === null || i === me ? "calme" : "joie"; });
  }
  private async finale(w: Vue) {
    this.juge(w); this.plumes.visible = this.manche.visible = false; await this.an.joue(420, (u) => { this.tableau.rotation.y = u * Math.PI * 0.5; this.support.rotation.y = u * Math.PI * 0.5; }, entre); this.ph = "fin"; const vue = this.vueDe(); this.pose(); this.tableau.rotation.y = this.support.rotation.y = 0; this.podium(); this.o.sound(this.gagne ? "victoire" : "defaite"); void this.va(vue, 1000); await this.an.joue(620, (u) => { this.portrait_.rotation.y = (1 - u) * -Math.PI * 0.5; }, elan); this.portrait_.rotation.y = 0; this.eclats(V(0, 1.6, 0.6), 26, 2.6, T.or);
    if (this.gagne) { void this.confettis(PAPIERS, V(0, 0.5, 0.6), 2.6); await this.fete([], 1700, { couronne: false, moi: "portrait", sol: 0 }); } else await this.an.attend(1500, true);
  }
}
