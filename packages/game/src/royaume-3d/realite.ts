import type { royaume } from "@p2/pedagogy/client";
import { Euler, Group, MathUtils, Mesh, Quaternion, Vector3, type BufferGeometry } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { ASTRONOMES, OBSERVATOIRE, REFLETS_OBSERVATOIRE } from "./observatoire";
import type { DitRoyaume } from "./types";

type Vue = royaume.RealiteView; type Choix = { suite?: number; vrai?: boolean }; type Camp = 0 | 1;
/** Rayon du petit monde (`atelier/royaume/observatoire.ts`), et de quel côté regarde chacun de ses six pays. */
const RM = 0.62, PAYS = 6, FACES = ([[0, 0], [0, 1], [0, 2], [0, 3], [-1, 0], [1, 0]] as const).map(([x, y]) => new Quaternion().setFromEuler(new Euler((x * Math.PI) / 2, (y * Math.PI) / 2, 0))), FACE = new Quaternion(), Z = V(0, 0, 1);

type Monde = { g: Group; coeur: Mesh; pays: Mesh[]; brumes: Mesh[]; cerceaux: Mesh[]; e: number; /** Tourne tout seul, sauf quand un pays s'y pose. */ libre: boolean };
/**
 * La Réalité inversée, en volume. Un petit monde en morceaux flotte au-dessus de la terrasse. On lance un pays à travers la porte
 * ronde (vrai là-bas) ou la porte en losange (faux là-bas) : bien jugé, il se colle au monde de son équipe ; mal jugé, sa place
 * reste dans la brume. Raté : le pays ne va pas jusqu'à la porte, il revient dans la main.
 */
export class RealiteScene extends CourScene {
  private G: Record<string, BufferGeometry>; private mien: Monde; private leur: Monde; private portes: Mesh[] = []; private main_: Mesh; private centre = V(); private tourne = new Quaternion(); private taille = 0.6; private tenu = -1; private manege: Mesh; private lunes: Mesh[] = []; private passagers: number[] = [];
  private recit = false; private gagne = false; private vite = 0.16; private ronde = 0; private regard: Vector3 | null = null;
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_OBSERVATOIRE, 0xd8c0d8, 0.5); this.installe(packs.lieu, OBSERVATOIRE); this.assemble(packs.fete, r.r.niveau === "haute" ? ASTRONOMES : ASTRONOMES.filter((_, i) => i % 2 === 0)); r.grade = { ...r.grade, exposition: 0.62, ombres: [0.02, 0.008, 0.045], lumieres: [1.03, 1, 0.97], vignette: 0.22, halo: 0.26 }; this.c.lisere.value.setRGB(1, 0.8, 0.74).multiplyScalar(0.34); this.c.r0c.value.setRGB(0.42, 0.42, 0.66); this.c.r1c.value.setRGB(0.62, 0.42, 0.34);
    this.G = packs.jeu.geo; this.mien = this.monde_(1); this.leur = this.monde_(0.5); for (const k of ["porte-vrai", "porte-faux"]) this.portes.push(this.neuf(k, { reflet: true })); this.main_ = this.neuf("pays-0"); this.manege = this.neuf("manege", { reflet: true }); for (let i = 0; i < 4; i++) this.lunes.push(this.neuf("lune")); this.centre.copy(this.repos); this.pose(); this.coupe();
  }
  private neuf(k: string, q: Parameters<CourScene["piece"]>[2] = {}) { const x = this.piece(this.G[k]!, this.mat, { reflet: false, ombre: this.r.r.niveau !== "legere", ...q }); this.s.add(x); return x; }
  private monde_(e: number): Monde { const g = new Group(), P = (k: string, ombre = true) => { const x = this.neuf(k, { ombre: ombre && this.r.r.niveau !== "legere" }); g.add(x); return x; }; const coeur = P("noyau"), pays = Array.from({ length: PAYS }, (_, i) => { const x = P(`pays-${i}`); x.quaternion.copy(FACES[i]!); return x; }), brumes = Array.from({ length: PAYS }, (_, i) => { const x = P("brouillard", false); x.quaternion.copy(FACES[i]!); return x; }), cerceaux = [0, 1].map((k) => this.neuf(`cerceau-${k}`, { ombre: false })); this.s.add(g); return { g, coeur, pays, brumes, cerceaux, e, libre: true }; }
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as Choix; }
  private get camp(): Camp { return this.w.mine ?? 0; }
  private get bx() { return this.large ? 0.6 : 0; }
  private get ici() { return this.large ? V(-1.3, 0, 1.2) : V(-0.98, 0, 1.55); }
  /** Le pays attend devant nous, à hauteur de main. */
  private get repos() { return this.large ? V(-0.55, 1.05, 1.5) : V(0, 1.12, 1.55); }
  private porte(k: number) { return V(this.bx + (k ? 0.98 : -0.98), this.large ? 1.95 : 1.98, -0.1); }
  private get haut() { return this.large ? V(this.bx, 3.15, -0.3) : V(-0.12, 3.12, -0.35); }
  private get loin() { return this.large ? V(3.05, 3.3, -1.2) : V(1.08, 3.72, -1.1); }
  /** Un équipier d'abord, puis ceux d'en face. */
  private get autres() { const me = this.m.me, t = this.camp, l = this.m.seats.filter((s) => s.i !== me); return [...l.filter((s) => s.team === t), ...l.filter((s) => s.team !== t)].map((s) => s.i).slice(0, this.large ? 4 : 1); }
  /** La suite qu'on tient : celle qu'on a choisie, sinon la première sur laquelle l'équipe ne s'est pas prononcée. */
  private get enMain() { const l = this.w.suites, c = this.choix.suite, k = l.findIndex((x) => x.k === c); return k >= 0 ? k : l.findIndex((x) => !x.prises[this.camp]); }

  protected pose() {
    const w = this.w, me = this.m.me, fin = this.ph === "fin", autres = this.autres; for (const [k, p] of this.portes.entries()) { p.position.copy(this.porte(k)); p.visible = !fin; } this.manege.visible = fin; this.manege.position.set(0, 0, -0.25); this.manege.scale.set(1, 1.07, 1); for (const x of this.lunes) x.visible = false; for (const [i, a] of this.gens) a.g.visible = i === me || autres.includes(i);
    if (!fin) { if (me !== null) { const a = this.enfant(me); if (!a.enRoute) a.place(this.ici, 0.5); a.passe("porte"); a.humeur = "calme"; } const ou = this.large ? [V(-2.25, 0, 0.6), V(2.45, 0, 1.15), V(3.05, 0, 0.5), V(-2.9, 0, 1.3)] : [V(0.98, 0, 1.55)]; autres.forEach((i, k) => { const neuf = !this.gens.has(i), a = this.enfant(i), p = ou[k]!; if (neuf) a.ombres(false); a.g.visible = true; if (!a.enRoute) a.place(p, p.x > this.bx ? -0.5 : 0.5); a.passe(["regarde", "droit", "mains", "regarde"][k]!); a.humeur = "calme"; }); }
    this.range_(this.mien, this.camp, w); this.range_(this.leur, (1 - this.camp) as Camp, w); this.mien.g.position.copy(fin ? V(0, 1.85, -0.25) : this.haut); this.leur.g.position.copy(this.loin); this.leur.g.visible = !fin; for (const c of this.leur.cerceaux) c.visible = !fin; for (const c of this.mien.cerceaux) c.visible = !fin; this.mien.libre = this.leur.libre = true; this.vite = 0.16; this.regard = null; this.prend();
  }
  /** Les pays gagnés par un camp, et ceux qui sont restés dans la brume. */
  private range_(m: Monde, t: Camp, w: Vue) { m.g.scale.setScalar(m.e); m.coeur.visible = true; w.suites.forEach((x, i) => { const p = x.prises[t]; m.pays[i]!.visible = !!p?.juste; m.pays[i]!.scale.setScalar(1); m.brumes[i]!.visible = !!p && !p.juste; m.brumes[i]!.scale.setScalar(1); }); }
  private prend() { const i = this.enMain; this.main_.visible = i >= 0 && this.ph !== "fin" && this.m.me !== null; if (i >= 0 && i !== this.tenu) { this.tenu = i; this.main_.geometry = this.G[`pays-${i}`]!; this.taille = 0.15; } }
  /** Pose un pays par son milieu, pas par le cœur du monde d'où il vient. */
  private montre(x: Mesh, c: Vector3, q: Quaternion, e: number) { x.quaternion.copy(q); x.scale.setScalar(e); x.position.copy(c).sub(Z.clone().applyQuaternion(q).multiplyScalar(RM * e)); }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const v = (pick as Choix | null)?.vrai; return v === undefined ? null : v ? 0 : 1; }
  /** Les deux portes, le pays en main, les deux mondes, puis un nom par joueur. */
  places(): Place[] {
    const c = this.ph === "choix" && this.main_.visible, jeu = this.ph !== "fin", l: Place[] = [0, 1].map((k) => this.placeDe(this.porte(k), 0.46, c)); l.push({ ...this.placeDe(this.centre, 0.3, c), source: true }, this.placeDe(this.haut.add(V(0, 0, 0.5)), 0.72, jeu, true), this.placeDe(this.loin.add(V(0, 0, 0.3)), 0.38, jeu, true)); for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible && jeu ? this.placeDe(a.g.position.clone().add(V(0, 1.66, 0)), 0.1, true, true) : { x: 0, y: 0, r: 1, vu: false }); } return l;
  }
  protected override change(p: Phase) { if (p === "fin" && !this.manege.visible) { this.juge(this.w); this.pose(); this.podium(); } }

  // ───── caméra ─────
  protected vueDe(): Camera {
    const g = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.22) * 0.5; return g ? { p: V(q, 1.9, 6.8), c: V(0, 1.85, 0), f: this.champ(3, 2.15, 6.8) } : { p: V(q * 0.7, 2, 7), c: V(0, 1.85, 0), f: this.champ(1.55, 2.6, 7, 24, 66) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return g ? { p: V(0.3, 2.2, 6), c: V(0.35, 2.15, 0), f: this.champ(2.3, 1.9, 6) } : { p: V(0, 2.4, 6.5), c: V(0, 2.3, 0), f: this.champ(1.62, 3.5, 6.5, 30, 72) };
    return g ? { p: V(0, 2.2, 6.6 - k * 0.2), c: V(0.15, 2.1, 0), f: this.champ(3.1, 2.15, 6.6) } : { p: V(0, 2.5, 6.9 - k * 0.2), c: V(0, 1.68, 0), f: this.champ(1.64, 2.6, 6.9, 26, 66) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), v = this.viseur, at = this.accroche, me = this.m.me, jeu = (this.ph === "choix" || this.ph === "question" || this.ph === "attente") && !this.recit; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    for (const [k, m] of [this.mien, this.leur].entries()) { if (m.libre) m.g.quaternion.premultiply(FACE.setFromAxisAngle(V(0.16, 1, 0.1).normalize(), dt * this.vite * (k ? -1.3 : 1) * (b || 0.3))); const c = m.g.position, y = Math.sin(t * 0.9 + k * 2) * 0.03 * b; if (jeu) c.y += ((k ? this.loin : this.haut).y + y - c.y) * e(5); m.cerceaux.forEach((x, i) => { x.position.copy(c); x.scale.setScalar(m.g.scale.x); x.rotation.set(1.15 + i * 0.5, i ? -0.5 : 0.35, 0); x.rotateZ(t * (i ? -0.25 : 0.33) * (this.vite / 0.16) ** 0.5 * (b || 0.2)); }); }
    this.portes.forEach((p, k) => { const s = at === k && (jeu || v) ? 1.08 : 1; p.scale.setScalar(p.scale.x + (s - p.scale.x) * e(10)); });
    if (jeu) { this.prend(); if (this.main_.visible) { let q = this.repos.add(V(0, Math.sin(t * 1.7) * 0.03 * b, 0)); if (v && at !== null && at < 2) q.lerp(this.porte(at), 0.12 + 0.3 * v.force); else if (!v && at !== null && at < 2) q = this.porte(at).add(V(0, -0.02, 0.5)); this.centre.lerp(q, e(v ? 14 : 8)); this.taille += ((at !== null && !v ? 0.52 : 0.62) - this.taille) * e(7); this.tourne.setFromEuler(new Euler(-0.2 + Math.sin(t * 1.1) * 0.1 * b, Math.sin(t * 0.8) * 0.35 * b, 0)); this.montre(this.main_, this.centre, this.tourne, this.taille); } }
    if (this.ph === "fin") { this.ronde += dt * 0.55 * (b || 0.1); const n = this.passagers.length; this.manege.rotation.y = this.ronde; this.passagers.forEach((i, k) => { const a = this.ronde + 0.5 + (k / n) * Math.PI * 2, x = Math.sin(a) * 1.02, z = Math.cos(a) * 1.02 - 0.25, y = 0.9 + Math.sin(t * 1.7 + k * 2.1) * 0.13 * b, l = this.lunes[k]!; l.visible = true; l.position.set(x, y, z); l.rotation.set(0, 0, Math.sin(t * 1.3 + k) * 0.03 * b); const g = this.gens.get(i); if (g) { g.g.position.set(x, y + 0.03, z); g.g.rotation.y = Math.sin(a) * -0.25; } }); }
    const but = this.regard ?? (jeu && this.main_.visible ? this.centre : this.haut); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? (this.passagers.includes(i) ? V(x.g.position.x * 0.5, 1.9, 8) : V(0, 1.7, 0.4)) : i === me || this.regard ? but : this.haut, e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t);
  }

  // ───── récit ─────
  protected override async arrive() { const g = this.large; this.tous("salut", "calme", (i) => i !== this.m.me); await this.plan({ p: V(1.9, 4.3, 3), c: V(-1.4, 4.4, -6), f: g ? 52 : 64 }, { p: V(-0.3, 3.2, 3.3), c: this.haut }, 1700, doux); this.o.sound("flamme"); this.vite = 1.4; await this.va(this.vueDe(), 1100, doux); }
  protected override apres() { this.recit = false; this.regard = null; }
  private pres(y: number): Camera { return this.large ? { p: V(0.4, 2.3, 5.2), c: V(this.bx * 0.8, y, 0), f: this.champ(2, 1.55, 5.2) } : { p: V(0, 2.5, 6.3), c: V(0, y, 0), f: this.champ(1.5, 2.3, 6.3, 26, 64) }; }
  /** Le monde `m` présente la place du pays `i` à l'élève. */
  private async presente(m: Monde, i: number, ms: number) { m.libre = false; const a = m.g.quaternion.clone(), z = new Quaternion().setFromEuler(new Euler(-0.1, 0.12, 0)).multiply(FACES[i]!.clone().invert()); await this.an.joue(ms, (u) => { m.g.quaternion.slerpQuaternions(a, z, u); }, doux); }
  /** Le pays file de `de` jusqu'à sa place dans le monde `m`, et s'y emboîte. */
  private async colle(x: Mesh, de: Vector3, m: Monde, i: number, e0: number, ms: number, arc: number) {
    const q0 = x.quaternion.clone(), z = m.g.position.clone().add(V(0, 0, RM * m.e)), f = lance(de, z, arc), c = V(); void this.presente(m, i, ms * 0.8); await this.an.joue(ms, (u) => { f(u, c); const q = m.g.quaternion.clone().multiply(FACES[i]!); this.montre(x, c, q0.clone().slerp(q, u), MathUtils.lerp(e0, m.e, u)); }, entre); x.visible = false; m.pays[i]!.visible = true; m.brumes[i]!.visible = false; this.o.sound("pose"); this.eclats(z, m.e === 1 ? 22 : 10, 1.9, T.or); this.onde(z, T.or, m.e === 1 ? 3.4 : 1.8, 0.5); void this.an.joue(420, (u) => { const s = m.e * (1 + 0.13 * Math.sin(u * Math.PI)); m.g.scale.setScalar(s); }, sort);
  }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const w = this.w, w1 = next.world as Vue, me = this.m.me, c = this.choix, rang = (k: number) => w.suites.findIndex((x) => x.k === k), mien = ev.find((e) => (e.k === "suite-juste" || e.k === "suite-fausse") && e.s === me), rate = ev.some((e) => e.k === "rate" && e.s === me), a = this.moi; this.recit = true; this.conduit();
    if (me !== null && (mien || rate) && c.vrai !== undefined) { const i = mien ? rang(mien.t!) : this.enMain, k = c.vrai ? 0 : 1, p = this.porte(k), x = this.main_, de0 = this.centre.clone(); void this.va(this.pres(2.05), 420); await this.an.joue(220, (u) => { this.centre.lerpVectors(de0, this.repos, u); this.montre(x, this.centre, this.tourne, this.taille); }, sort); a?.passe("jette"); await this.an.attend(170); this.o.sound("glisse"); if (mien) await this.franchit(x, p, i, mien, k); else await this.manque(x, p); }
    for (const e of ev) { const q = e.s === undefined || e.s === me ? undefined : this.gens.get(e.s); if (!q?.g.visible) continue; const ok = e.k === "suite-juste"; if (ok) { q.passe(q.fete); q.humeur = "joie"; } else if (e.k === "rate" || e.k === "suite-fausse") { q.passe("oups"); q.humeur = "oh"; } }
    // les autres pays, chacun vers le monde de son équipe
    const eux = ev.filter((e) => (e.k === "suite-juste" || e.k === "suite-fausse") && e.s !== me).slice(0, 8); if (eux.length) { void this.va(this.pres(2.6), 480); const camp = (s: number) => (this.m.seats[s]?.team === this.camp ? this.mien : this.leur); for (const [n, e] of eux.entries()) { const m = camp(e.s!), i = rang(e.t!); if (i < 0) continue; const q = this.gens.get(e.s!), de = q?.g.visible ? q.g.position.clone().add(V(0, 1.2, 0.3)) : V(n % 2 ? 2.4 : -2.4, 1.6, 0.5); if (e.k === "suite-juste") { const x = this.neuf(`pays-${i}`, { ombre: false }); this.montre(x, de, new Quaternion(), 0.35); this.o.sound("glisse"); await this.colle(x, de, m, i, 0.35, eux.length > 3 ? 300 : 460, 0.5); this.s.remove(x); if (n === 0 && m === this.leur) this.dis("ailleurs", m.g.position.clone().add(V(-0.1, 0.5, 0)), undefined, e.s); } else { m.brumes[i]!.visible = true; this.fumee(m.g.position.clone().add(V(0, 0, 0.4)), 3, T.brume, 0.3); await this.an.attend(200, true); } } await this.an.attend(360, true); }
    if (!mien && !rate && !eux.length) await this.an.attend(800, true); for (const e of ev) if (e.k === "monde-entier") { const m = e.t === this.camp ? this.mien : this.leur, p = m.g.position.clone(); this.vite = 3; m.libre = true; this.o.sound("victoire"); this.eclats(p, 40, 3, T.or); this.onde(p, T.or, 6, 0.8); this.dis("entier", p.add(V(0, 0.2, 0.6)), e.n, e.t); await this.an.attend(1200, true); }
    if (ev.some((e) => e.k === "fin")) { await this.finale(w1); return; } if (ev.some((e) => e.k === "monde-quitte") && w1.numero !== w.numero) await this.autreMonde(w1);
  }
  /** À travers la porte : bien jugé, le pays file se coller ; mal jugé, il se défait en brume de l'autre côté. */
  private async franchit(x: Mesh, p: Vector3, i: number, e: Fait, k: number) {
    const a = this.moi, ok = e.k === "suite-juste", c = V(), f = lance(this.repos, p.clone().add(V(0, 0, 0.05)), 0.35), e0 = this.taille; await this.an.joue(360, (u) => { f(u, c); this.montre(x, c, new Quaternion().setFromEuler(new Euler(u * 2, u * 5, 0)), MathUtils.lerp(e0, 0.42, u)); }, sort); this.centre.copy(c); this.eclats(p, 16, 1.8, k ? T.flamme : T.lagune); this.onde(p, k ? T.flamme : T.lagune, 3, 0.5);
    if (ok) { this.o.sound("juste"); this.regard = this.mien.g.position; void this.va(this.pres(2.75), 520); await this.colle(x, c.clone(), this.mien, i, 0.42, 560, 0.7); this.lumiere(this.mien.g.position.clone().add(V(0, 0, 0.7)), 1.6, T.or); this.frappe(this.mien.g.position, 0.22); if (a) { a.passe(a.fete); a.humeur = "joie"; } this.foule?.acclame(1.5); this.dis("collee", this.mien.g.position.clone().add(V(0, -0.1, 0.7)), 3, this.m.me!); await this.an.attend(1000, true); }
    else { this.o.sound("faux"); if (a) { a.passe("oups"); a.humeur = "oh"; } const z = p.clone().add(V(0, -0.1, -0.5)); this.fumee(p, 7, T.brume, 0.6); await this.an.joue(420, (u) => { this.montre(x, c.clone().lerp(z, u), new Quaternion().setFromEuler(new Euler(2 + u * 2, 5 + u * 3, 0)), 0.42 * (1 - u) + 0.01); }, entre); x.visible = false; void this.presente(this.mien, i, 420); this.mien.brumes[i]!.visible = true; this.fumee(this.mien.g.position.clone().add(V(0, 0, 0.6)), 4, T.brume, 0.4); this.dis("perdue", V(this.bx, 2.15, 0.6), e.n); await this.an.attend(1350, true); if (a) a.humeur = "calme"; }
  }
  /** Trop court : le pays retombe avant la porte et revient en boomerang. */
  private async manque(x: Mesh, p: Vector3) { const a = this.moi, m = this.repos.lerp(p, 0.55), f = lance(this.repos, m, 0.2), c = V(), e0 = this.taille; await this.an.joue(300, (u) => { f(u, c); this.montre(x, c, new Quaternion().setFromEuler(new Euler(u, u * 2, 0)), e0); }, sort); this.o.sound("faux"); this.fumee(m, 3, T.brume, 0.35); if (a) { a.passe("oups"); a.humeur = "oh"; } const g = lance(m, this.repos, -0.35); await this.an.joue(520, (u) => { g(u, c); this.montre(x, c, new Quaternion().setFromEuler(new Euler(1 - u, 2 + u * 4.28, 0)), e0); }, doux); this.centre.copy(c); this.dis("rate", V(this.bx, 2.1, 0.6)); await this.an.attend(560, true); if (a) a.humeur = "moue"; await this.an.attend(600, true); }
  /** On quitte ce monde : ses pays s'envolent, un nouveau cœur s'allume. */
  private async autreMonde(w1: Vue) { void this.va(this.pres(2.6), 500); this.o.sound("porte"); this.vite = 6; this.mien.libre = this.leur.libre = true; for (const m of [this.mien, this.leur]) m.pays.forEach((x, i) => { if (!x.visible) return; x.visible = false; const o = this.neuf(`pays-${i}`, { ombre: false }); x.getWorldPosition(o.position); x.getWorldQuaternion(o.quaternion); o.scale.setScalar(m.e); const d = Z.clone().applyQuaternion(o.quaternion); this.lache(o, d.multiplyScalar(2.2).add(V(0, 2.6, 0.4)), V(this.rnd(-5, 5), this.rnd(-5, 5), 3), { r: 0.2, vie: 1.3, sol: -4 }); }); for (const m of [this.mien, this.leur]) m.brumes.forEach((x) => { x.visible = false; }); await this.an.joue(480, (u) => { this.mien.g.scale.setScalar(1 - u * 0.96); this.leur.g.scale.setScalar(0.5 * (1 - u * 0.96)); }, entre); this.fumee(this.mien.g.position, 6, T.brume, 0.6); this.range_(this.mien, this.camp, w1); this.range_(this.leur, (1 - this.camp) as Camp, w1); this.o.sound("flamme"); await this.an.joue(620, (u) => { this.mien.g.scale.setScalar(0.04 + u * 0.96); this.leur.g.scale.setScalar(0.5 * (0.04 + u * 0.96)); }, elan); this.onde(this.mien.g.position, T.lagune, 4, 0.6); this.dis("quitte", this.mien.g.position.clone().add(V(0, 0, 0.7)), w1.monde); this.tenu = -1; await this.an.attend(900, true); }
  private juge(w: Vue) { const t = this.camp; this.gagne = this.m.me !== null && w.mine !== null && w.total[t] > w.total[1 - t]!; }
  /** Le manège des lunes : toute l'équipe qui a le mieux déduit tourne autour du monde qu'elle a recollé. */
  private podium() {
    const me = this.m.me, w = this.w, egal = w.total[0] === w.total[1], t = egal ? this.camp : w.total[0] > w.total[1] ? 0 : 1, ils = this.m.seats.filter((s) => s.team === t).map((s) => s.i), l = [...(me !== null && ils.includes(me) ? [me] : []), ...ils.filter((i) => i !== me)].slice(0, this.r.r.niveau === "legere" ? 2 : 3); this.passagers = l; this.ronde = -0.5; const sol = this.m.seats.map((s) => s.i).filter((i) => !ils.includes(i)).sort((a, b) => Number(b === me) - Number(a === me)).slice(0, this.large ? 3 : 2); for (const [i, a] of this.gens) a.g.visible = l.includes(i) || sol.includes(i);
    for (const i of l) { const a = this.enfant(i); a.g.visible = true; a.place(V(0, 0.75, 0.8), 0); a.passe("lune"); a.humeur = "joie"; } const ou = this.large ? [V(-2.1, 0, 0.9), V(2.1, 0, 0.9), V(2.8, 0, 0.3)] : [V(-0.86, 0, 2.5), V(0.86, 0, 2.5)]; sol.forEach((i, k) => { const a = this.enfant(i), p = ou[k]!; a.g.visible = true; a.place(p, p.x < 0 ? 0.6 : -0.6); a.passe(i === me ? "salut" : "bravo"); a.humeur = i === me ? "calme" : "joie"; }); for (const x of this.mien.pays) x.visible = true; for (const x of this.mien.brumes) x.visible = false;
  }
  private async finale(w: Vue) {
    this.m = { ...this.m, world: w }; this.juge(w); this.o.sound("porte"); void this.va(this.pres(2.9), 500); this.main_.visible = false; this.vite = 4; await this.an.joue(520, (u) => { for (const p of this.portes) p.position.y = 1.98 - 4 * u; }, entre); this.ph = "fin"; const vue = this.vueDe(); this.pose(); this.podium(); this.o.sound(this.gagne ? "victoire" : "defaite"); void this.va(vue, 1000); this.eclats(V(0, 1.7, 1), 26, 2.6, T.or); void this.an.joue(900, (u) => { this.manege.scale.set(0.3 + 0.7 * u, 0.3 + 0.77 * u, 0.3 + 0.7 * u); }, elan);
    if (this.gagne) { void this.confettis(PAPIERS, V(0, 0.5, 0.6), 2.6); await this.fete([], 1900, { couronne: false, moi: "lune", sol: 0 }); } else await this.an.attend(1600, true);
  }
}
