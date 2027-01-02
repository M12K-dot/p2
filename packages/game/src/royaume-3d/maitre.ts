import type { royaume } from "@p2/pedagogy/client";
import { Group, InstancedMesh, MathUtils, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, elan, entre, sort } from "../trois-d/anime";
import { proche } from "../trois-d/gestes";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place, Visee } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { HORLOGE, HORLOGERS, REFLETS_HORLOGE } from "./horloge";
import type { DitRoyaume } from "./types";

type Vue = royaume.MaitreView; type Choix = { article?: number; position?: number; pari?: number; t?: number; dur?: boolean };
/** Cotes de la machine (`atelier/royaume/horloge.ts`) : leviers et crans, tirettes (au repos, simple, dure), demi-cadran. */
const COL = 0.52, CRANS = [2.71, 2.43, 2.15], TIR = 0.72, TIRS = [1.69, 1.37, 1.04], HAUT = 1.84, CADRAN = V(0, 3.28, -0.07), ARTICLES = 5, MANETTE = 15, CRAN = 20, POIGNEE = 26, NOMS = 29, M = new Matrix4(), Q = new Quaternion();
const artX = (k: number) => (k - 2) * COL, tirX = (t: number) => (t - 1) * TIR;

/**
 * Le Défi du maître du jeu, en volume. Une machine à cinq leviers tient la loi. L'arbitre en déplace un, et l'aiguille d'or dit
 * combien réussiront ; les autres tirent une poignée, d'un cran pour une question simple, de deux pour une dure.
 * Raté : la poignée glisse des doigts et remonte ; aucun rouage ne tourne.
 */
export class MaitreScene extends CourScene {
  private G: Record<string, BufferGeometry>; private bloc = new Group(); private manettes: Mesh[] = []; private poignees: Mesh[] = []; private chaines: Mesh[] = []; private or: Mesh; private rose: Mesh; private roues: { o: Mesh; v: number }[] = []; private cloches: { o: Mesh; a: number; v: number }[] = []; private potences: Mesh[] = []; private chiffres: InstancedMesh[] = []; private balancier: Mesh;
  private ly: number[] = []; private ty = [...TIRS.slice(0, 1), TIRS[0]!, TIRS[0]!]; private vit = 0.35; private angleOr = 0; private compte = 0; private recit = false; private saisi: number | null = null; private gagne = false; private roi: number | null = null; private ecrits = -1; private ample = 0.17; private appui = 0;
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_HORLOGE, 0xe0c4a4, 0.5); this.installe(packs.lieu, HORLOGE); this.assemble(packs.fete, r.r.niveau === "haute" ? HORLOGERS : HORLOGERS.filter((_, i) => i % 2 === 0)); r.grade = { ...r.grade, exposition: 0.62, ombres: [0.02, 0.008, 0.03], lumieres: [1.02, 1, 0.96], vignette: 0.24, halo: 0.26 }; this.c.lisere.value.setRGB(0.8, 0.9, 1).multiplyScalar(0.34); this.c.r0c.value.setRGB(0.4, 0.5, 0.62); this.c.r1c.value.setRGB(0.6, 0.38, 0.24);
    this.G = packs.jeu.geo; const fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}, dans = true) => { const x = this.piece(this.G[k]!, this.mat, { reflet: false, ombre: fin, ...q }); (dans ? this.bloc : this.s).add(x); return x; };
    this.s.add(this.bloc); P("machine", { mobile: false, reflet: true, ombre: true }); for (let k = 0; k < ARTICLES; k++) this.manettes.push(P(`manette-${k}`)); for (let t = 0; t < 3; t++) { this.poignees.push(P(`poignee-${t}`)); this.chaines.push(P("chaine", { ombre: false })); } this.or = P("annonce", { ombre: false }); this.rose = P("compte", { ombre: false });
    for (const [k, x, y, v] of [[0, 0, 1.3, 1], [1, 0.72, 1.18, -1.45], [1, -0.72, 1.42, -1.45], [2, 1.02, 1.62, 1.95], [2, -1.05, 1.0, 1.95]] as const) { const o = P(`roue-${k}`, { ombre: false }); o.position.set(x, y, -0.5); this.roues.push({ o, v }); } for (const s of [-1, 1]) { const p = P("potence", { mobile: false }); p.position.set(s * 1.3, 3.25, -0.2); p.rotation.y = s > 0 ? Math.PI : 0; this.potences.push(p); const o = P("cloche"); o.position.set(s * 1.0, 3.78, -0.2); o.scale.setScalar(0.78); this.cloches.push({ o, a: 0, v: 0 }); }
    for (let n = 0; n < 10; n++) { const x = new InstancedMesh(this.G[`chiffre-${n}`]!, this.mat, 12); x.frustumCulled = false; x.count = 0; this.bloc.add(x); this.chiffres.push(x); } this.balancier = P("balancier", { reflet: true }, false); this.balancier.position.set(0, 4.3, 0.1); this.balancier.visible = false; this.ly = this.w.loi.map((p) => CRANS[p]!); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get n() { return this.m.seats.length - 1; }
  private get bx() { return this.large ? 0.75 : 0; }
  private get choix() { return (this.m.pick ?? {}) as Choix; }
  private get jarbitre() { return this.w.arbitre === this.m.me; }
  private get ici() { return this.large ? V(-1.35, 0, 1.15) : V(-1, 0, 1.55); }
  /** L'arbitre d'abord : c'est lui qu'il faut voir. */
  private get autres() { const w = this.w, l = this.m.seats.map((s) => s.i).filter((i) => i !== this.m.me); return [...l.filter((i) => i === w.arbitre), ...l.filter((i) => i !== w.arbitre)].slice(0, this.large ? 4 : 1); }
  /** Ampleur du balancier : il ne sort jamais de l'écran. */
  private get elan_() { return this.large ? 0.32 : 0.15; }
  private angle(v: number) { return Math.PI * (0.92 - 0.84 * (this.n ? v / this.n : 0)) - Math.PI / 2; }

  protected pose() {
    const w = this.w, me = this.m.me, fin = this.ph === "fin", autres = this.autres; this.bloc.position.set(this.bx, 0, 0); this.bloc.visible = !fin; this.balancier.visible = fin; for (const [i, a] of this.gens) a.g.visible = i === me || autres.includes(i);
    if (!fin) { if (me !== null) { const a = this.enfant(me); if (!a.enRoute) a.place(this.ici, this.large ? 0.7 : 0.55); a.passe(this.jarbitre ? "fier" : "regarde"); a.humeur = this.jarbitre ? "joie" : "calme"; } const ou = this.large ? [V(2.75, 0, 1.1), V(-2.35, 0, 0.5), V(3.3, 0, 0.3), V(-2.9, 0, 1.3)] : [V(1, 0, 1.55)]; autres.forEach((i, k) => { const neuf = !this.gens.has(i), a = this.enfant(i), p = ou[k]!; if (neuf) a.ombres(false); a.g.visible = true; if (!a.enRoute) a.place(p, p.x > this.bx ? -0.55 : 0.5); a.passe(i === w.arbitre ? "fier" : ["regarde", "droit", "mains", "regarde"][k]!); a.humeur = i === w.arbitre ? "joie" : "calme"; }); }
    this.ly = w.loi.map((p) => CRANS[p]!); this.ty = [TIRS[0]!, TIRS[0]!, TIRS[0]!]; this.vit = 0.35; this.compte = 0; this.appui = 0; if (w.annonce !== null) this.angleOr = this.angle(w.annonce); this.grave();
  }
  /** Les nombres du demi-cadran : tous jusqu'à dix, un sur deux ou sur trois au-delà. */
  private grave() {
    if (this.ecrits === this.n) return; this.ecrits = this.n; const c = Array.from({ length: 10 }, () => 0), pas = Math.ceil((this.n + 1) / 9); for (let v = 0; v <= this.n; v += pas) { const a = this.angle(v) + Math.PI / 2, t = String(v), e = this.n > 8 ? 0.52 : 0.64; [...t].forEach((x, i) => { const d = Number(x); this.chiffres[d]!.setMatrixAt(c[d]!++, M.compose(V(CADRAN.x + Math.cos(a) * 0.585 + (i - (t.length - 1) / 2) * 0.118 * e, CADRAN.y + 0.02 + Math.sin(a) * 0.585, -0.09), Q.identity(), V(e, e, e))); }); } this.chiffres.forEach((x, k) => { x.count = c[k]!; x.visible = c[k]! > 0; x.instanceMatrix.needsUpdate = true; });
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const c = (pick ?? {}) as Choix; return typeof c.article === "number" && typeof c.position === "number" ? c.article * 3 + c.position : typeof c.t === "number" ? CRAN + c.t * 2 + (c.dur ? 1 : 0) : null; }
  private au(x: number, y: number, z = 0) { return V(this.bx + x, y, z); }
  /** Quinze crans, cinq manettes, six crans de tirette, trois poignées, puis un nom par joueur. */
  places(): Place[] {
    const w = this.w, jeu = this.ph !== "fin", c = jeu && w.arbitrage && this.jarbitre, j = jeu && !w.arbitrage && !this.jarbitre && this.m.me !== null, l: Place[] = []; for (let k = 0; k < ARTICLES; k++) for (const y of CRANS) l.push(this.placeDe(this.au(artX(k), y, 0.05), 0.11, c)); for (let k = 0; k < ARTICLES; k++) l.push(this.placeDe(this.au(artX(k), this.ly[k]!, 0.2), 0.15, c, true)); for (let t = 0; t < 3; t++) for (const y of TIRS.slice(1)) l.push(this.placeDe(this.au(tirX(t), y, 0.05), 0.13, j)); for (let t = 0; t < 3; t++) l.push(this.placeDe(this.au(tirX(t), this.ty[t]!, 0.06), 0.18, j, true));
    for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible && jeu ? this.placeDe(a.g.position.clone().add(V(0, 1.66, 0)), 0.1, true, true) : { x: 0, y: 0, r: 1, vu: false }); } return l;
  }
  /** La manette qu'on tient ne va que sur ses propres crans ; une poignée, que sur les siens. */
  override vise(v: Visee | null): number | null {
    if (!v) { this.saisi = null; return super.vise(v); } const l = this.places(); if (!this.viseur) { this.saisi = proche(l, v.x0, v.y0, 60, (i) => i >= MANETTE && !!l[i]!.source && i < NOMS && (i < CRAN || i >= POIGNEE)); } this.viseur = v; const d = this.saisi; if (d === null) return super.vise(v);
    const y = this.hauteur(v), ys = d < CRAN ? CRANS : TIRS; let b = 0; ys.forEach((q, i) => { if (Math.abs(q - y) < Math.abs(ys[b]! - y)) b = i; }); const at = d < CRAN ? (d - MANETTE) * 3 + b : b ? CRAN + (d - POIGNEE) * 2 + b - 1 : null; if (at !== this.accroche && at !== null) this.o.sound("bois"); this.accroche = at; return at;
  }
  private hauteur(v: { x: number; y: number }) { const a = this.cam.position, b = this.aDistance(v.x, v.y, 1).sub(a); return a.y + (b.y * (0.1 - a.z)) / b.z; }
  protected override change(p: Phase) { if (p === "fin" && !this.balancier.visible) { this.juge(this.w); this.pose(); this.podium(); } }

  // ───── caméra ─────
  protected vueDe(): Camera {
    const g = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.26) * 0.5; return g ? { p: V(q, 1.8, 6.6), c: V(0, 1.9, 0), f: this.champ(3, 2.15, 6.6) } : { p: V(q * 0.7, 1.9, 6.8), c: V(0, 1.75, 0), f: this.champ(1.66, 2.6, 6.8, 24, 66) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return g ? { p: V(0.4, 2.3, 5.8), c: V(0.35, 2.2, 0), f: this.champ(2.1, 1.9, 5.8) } : { p: V(0, 2.5, 6.4), c: V(0, 2.25, 0), f: this.champ(1.5, 3.5, 6.4, 30, 72) };
    return g ? { p: V(0.05, 2.3, 6.5 - k * 0.2), c: V(0, 2.15, 0), f: this.champ(2.95, 2.2, 6.5) } : { p: V(0, 2.55, 6.8 - k * 0.2), c: V(0, 1.95, 0), f: this.champ(1.66, 2.6, 6.8, 26, 66) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), w = this.w, v = this.viseur, c = this.choix, me = this.m.me, jeu = (this.ph === "choix" || this.ph === "question" || this.ph === "attente") && !this.recit; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    if (jeu) {
      const d = this.saisi; this.ly.forEach((y, k) => { const q = v && d === MANETTE + k ? MathUtils.clamp(this.hauteur(v), CRANS[2]! - 0.03, CRANS[0]! + 0.03) : CRANS[w.arbitrage && this.jarbitre && c.article === k && c.position !== undefined ? c.position : w.loi[k]!]!; this.ly[k] = y + (q - y) * e(v ? 26 : 11); }); this.ty.forEach((y, k) => { const q = v && d === POIGNEE + k ? MathUtils.clamp(this.hauteur(v), TIRS[2]! - 0.04, TIRS[0]!) : TIRS[!w.arbitrage && !this.jarbitre && c.t === k ? (c.dur ? 2 : 1) : 0]!; this.ty[k] = y + (q - y) * e(v ? 26 : 10); });
      const n = w.arbitrage ? (this.jarbitre ? c.pari ?? null : null) : w.annonce; this.or.visible = n !== null; if (n !== null) this.angleOr += (this.angle(n) - this.angleOr) * e(7); this.rose.visible = false;
    }
    const tenu = v ? this.saisi : c.article !== undefined && w.arbitrage && this.jarbitre ? MANETTE + c.article : null; this.manettes.forEach((x, k) => { const s = tenu === MANETTE + k ? 1.18 : 1; x.scale.setScalar(x.scale.x + (s - x.scale.x) * e(12)); x.position.set(artX(k), this.ly[k]!, 0.01); x.rotation.x = (2.43 - this.ly[k]!) * 0.5; }); this.poignees.forEach((x, k) => { const y = this.ty[k]!, s = tenu === POIGNEE + k ? 1.14 : 1; x.scale.setScalar(x.scale.x + (s - x.scale.x) * e(12)); x.position.set(tirX(k), y, 0); this.chaines[k]!.position.set(tirX(k), y + 0.13, 0); this.chaines[k]!.scale.set(1, Math.max(0.02, HAUT - y - 0.13), 1); });
    this.or.position.copy(CADRAN); this.or.rotation.z = this.angleOr + Math.sin(t * 9) * 0.008 * b; this.rose.position.copy(CADRAN).setZ(-0.04); this.rose.rotation.z = this.angle(this.compte); this.appui += dt * this.vit * (b || 0.2); for (const r of this.roues) r.o.rotation.z = this.appui * r.v; this.vit += (0.35 - this.vit) * e(0.9); for (const q of this.cloches) { q.v += (-q.a * 42 - q.v * 2.1) * dt; q.a += q.v * dt; q.o.rotation.z = q.a; }
    if (this.ph === "fin") { const a = Math.sin(t * 1.9) * this.ample * (b || 0.15); this.balancier.rotation.z = a; const r = this.roi === null ? undefined : this.gens.get(this.roi); if (r) { r.g.position.set(Math.sin(a) * 3.76 + Math.cos(a) * 0, 4.3 - Math.cos(a) * 3.76, 0.1 + 0.3); r.g.rotation.z = a; } }
    const but = jeu && tenu !== null ? (tenu < CRAN ? this.au(artX(tenu - MANETTE), this.ly[tenu - MANETTE]!, 0.2) : this.au(tirX(tenu - POIGNEE), this.ty[tenu - POIGNEE]!, 0.1)) : this.au(Math.sin(t * 0.35) * 0.9, 2.4, 0.2); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? (i === this.roi ? V(0, 1.7, 8) : this.roi === null ? V(0, 2.5, 1) : this.gens.get(this.roi)!.g.position.clone().add(V(0, 1.1, 0.4))) : i === me || this.recit ? but : V(this.bx + Math.sin(t * 0.3 + i * 2) * 1.1, 2.1, 1.4), e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t);
  }
  private sonne(s: number, f = 7) { for (const [k, q] of this.cloches.entries()) if (s === 0 || (s < 0) === (k === 0)) q.v += f * (k ? -1 : 1); this.o.sound("compte"); }

  // ───── récit ─────
  protected override async arrive() { const g = this.large; this.tous("salut", "calme", (i) => i !== this.m.me); await this.plan({ p: V(-2.3, 3.4, 2.4), c: V(0.5, 3.9, -3.2), f: g ? 50 : 62 }, { p: V(0.5, 3, 3.9), c: V(this.bx, 2.7, 0) }, 1700, doux); this.o.sound("levier"); this.vit = 5; await this.va(this.vueDe(), 1100, doux); }
  protected override apres() { this.recit = false; }
  private pres(y: number): Camera { return this.large ? { p: V(0.5, 2.4, 4.9), c: V(this.bx * 0.8, y * 0.5 + 1.15, 0), f: this.champ(1.95, 1.5, 4.9) } : { p: V(0, 2.5, 6.1), c: V(0, y * 0.45 + 1.1, 0), f: this.champ(1.42, 2.2, 6.1, 26, 64) }; }
  protected async raconte(ev: Fait[], next: RegleModel) { const w = this.w; this.recit = true; this.conduit(); if (w.arbitrage) await this.arbitrage(ev); else await this.manche(ev); if (ev.some((e) => e.k === "fin")) await this.finale(next.world as Vue); }
  /** L'arbitre déplace un levier, la machine s'emballe, et l'aiguille d'or va dire combien réussiront. */
  private async arbitrage(ev: Fait[]) {
    const e = ev.find((x) => x.k === "loi-changee"), p = ev.find((x) => x.k === "arbitre-annonce"), q = ev.find((x) => x.k === "loi-inchangee"), a = this.gens.get(e?.s ?? q?.s ?? -1); this.or.visible = false; if (!e) { void this.va(this.pres(2.4), 500); a?.passe("oups"); this.dis("figee", this.au(0, 2.9, 0.3)); await this.an.attend(1300, true); return; }
    const k = e.t!, y0 = this.ly[k]!, y1 = CRANS[e.n!]!, moi = e.s === this.m.me; void this.va(this.pres(2.5), 480); a?.passe("ordonne"); await this.an.attend(moi ? 160 : 420, true); this.o.sound("glisse"); await this.an.joue(moi ? 200 : 460, (u) => { this.ly[k] = MathUtils.lerp(y0, y1, u); this.manettes[k]!.scale.setScalar(1 + 0.3 * Math.sin(u * Math.PI)); }, entre); this.o.sound("levier"); const z = this.au(artX(k), y1, 0.3); this.eclats(z, 20, 1.9, T.or); this.onde(z, T.or, 2.6, 0.5); this.secoue(0.25); this.vit = 7; this.dis("loi", this.au(0, 3.05, 0.3), e.n, k); await this.an.attend(1250, true);
    if (!p) return; this.or.visible = true; void this.va(this.pres(3.2), 480); this.o.sound("compte"); this.angleOr = this.angle(0); const n = p.n!; await this.an.joue(260 + 90 * Math.min(6, n), (u) => { this.angleOr = this.angle(n * u); }, doux); this.sonne(0, 3); this.dis("parie", this.au(0, 4.05, 0.3), n, p.s); if (a) { a.passe("fier"); a.humeur = "joie"; } await this.an.attend(950, true);
  }
  /** Chacun tire sa poignée ; une cloche par réussite, et l'aiguille rose rejoint, ou non, l'aiguille d'or. */
  private async manche(ev: Fait[]) {
    const me = this.m.me, c = this.choix, mien = ev.find((e) => e.k === "marque" && e.s === me), rate = ev.some((e) => e.k === "rate" && e.s === me), a = this.moi, t = c.t ?? 0, bas = TIRS[c.dur ? 2 : 1]!; this.compte = 0; this.rose.visible = true;
    if (mien || rate) {
      void this.va(this.pres(1.9), 420); const y = this.ty[t]!; if (Math.abs(y - bas) > 0.03) await this.an.joue(260, (u) => { this.ty[t] = MathUtils.lerp(y, bas, u); }, doux); a?.passe("pese"); await this.an.attend(200, true);
      if (mien) { await this.an.joue(170, (u) => { this.ty[t] = bas - 0.1 * u; }, sort); this.o.sound("levier"); this.vit = 9; const z = this.au(tirX(t), bas, 0.2); this.eclats(z, 18, 2, T.or); void this.an.joue(520, (u) => { this.ty[t] = MathUtils.lerp(bas - 0.1, TIRS[0]!, u); }, elan); await this.an.attend(180, true); this.o.sound("juste"); this.sonne(-1, 9); this.sonne(1, 9); void this.va(this.pres(2.9), 420); if (a) { a.passe(a.fete); a.humeur = "joie"; } this.foule?.acclame(1.4); this.dis("gain", this.au(0, 3, 0.4), mien.n, me!); this.compte = 1; await this.an.attend(1050, true); }
      else { this.o.sound("faux"); if (a) { a.passe("oups"); a.humeur = "oh"; } this.fumee(this.au(tirX(t), bas, 0.2), 4, T.brume, 0.35); await this.an.joue(620, (u) => { this.ty[t] = MathUtils.lerp(bas, TIRS[0]!, u) + Math.sin(u * 26) * 0.03 * (1 - u); }, sort); this.dis("rate", this.au(0, 2.2, 0.5)); await this.an.attend(780, true); if (a) a.humeur = "moue"; }
    }
    // les autres, puis l'arbitre
    const eux = ev.filter((e) => e.k === "marque" && e.s !== me); for (const e of ev) { const q = e.s === undefined || e.s === me ? undefined : this.gens.get(e.s); if (!q?.g.visible) continue; if (e.k === "marque") { q.passe(q.fete); q.humeur = "joie"; } else if (e.k === "rate") { q.passe("oups"); q.humeur = "oh"; } }
    if (eux.length) { void this.va(this.pres(3.1), 420); const pas = Math.min(230, 1100 / eux.length); this.vit = 6; for (const [i, e] of eux.entries()) { const de = this.compte; if (i < 8) this.sonne(i % 2 ? 1 : -1, 6); const q = this.gens.get(e.s!); if (q?.g.visible) this.dis("gainLui", q.g.position.clone().add(V(0, 1.75, 0)), e.n, e.s); await this.an.joue(pas, (u) => { this.compte = de + u; }, sort); } await this.an.attend(300, true); }
    const j = ev.find((e) => e.k.startsWith("arbitre-") && e.k !== "arbitre-annonce"); if (!j) { if (!mien && !rate) await this.an.attend(700, true); return; } const r = this.gens.get(j.s!), z = this.au(0, 3.5, 0.3); if (j.k === "arbitre-rate") { if (r) { r.passe("oups"); r.humeur = "moue"; } await this.an.attend(450, true); return; } this.o.sound(j.k === "arbitre-juste" ? "juste" : "compte"); this.eclats(z, j.k === "arbitre-juste" ? 26 : 10, 2.1, T.or); if (j.k === "arbitre-juste") this.onde(z, T.or, 4, 0.6); if (r) { r.passe(r.fete); r.humeur = "joie"; } this.dis(j.k === "arbitre-juste" ? "pile" : "presque", this.au(0, 3.95, 0.3), j.n, j.s); await this.an.attend(1050, true);
  }
  private juge(w: Vue) { const me = this.m.me, p = w.pts, top = Math.max(...p), rang = (i: number) => p.filter((x) => x > p[i]!).length + 1; this.gagne = me !== null && p[me]! > 0 && rang(me) <= Math.ceil(p.length / 3); const r = this.gagne ? me! : p.findIndex((x, i) => x === top && i !== me); this.roi = top > 0 && r >= 0 ? r : null; }
  /** Le grand balancier se met en marche, et le maître du jeu se balance dessus comme sur une escarpolette. */
  private podium() {
    const me = this.m.me, l = [...new Set([...(me === null ? [] : [me]), ...(this.roi === null ? [] : [this.roi]), ...this.m.seats.map((s) => s.i)])].slice(0, this.large ? 5 : 3); for (const [i, a] of this.gens) a.g.visible = l.includes(i); const r = this.roi === null ? null : this.enfant(this.roi); if (r) { r.g.visible = true; r.place(V(0, 0.54, 0.4), 0); r.passe("balance"); r.humeur = "joie"; }
    const ou = this.large ? [V(-2.1, 0, 0.9), V(2.1, 0, 0.9), V(-2.8, 0, 0.3), V(2.8, 0, 0.3)] : [V(-0.86, 0, 2.3), V(0.86, 0, 2.3), V(-1.3, 0, 0.4), V(1.3, 0, 0.4)]; l.filter((i) => i !== this.roi).forEach((i, k) => { const a = this.enfant(i), p = ou[k]!; a.g.visible = true; a.place(p, p.x < 0 ? 0.6 : -0.6); a.passe(this.roi === null ? "mains" : i === me ? "salut" : "bravo"); a.humeur = this.roi === null || i === me ? "calme" : "joie"; });
  }
  private async finale(w: Vue) {
    this.juge(w); this.vit = 12; this.o.sound("levier"); this.sonne(0, 10); await this.an.attend(360, true); await this.an.joue(520, (u) => { this.bloc.position.y = -4.6 * u; }, entre); this.ph = "fin"; const vue = this.vueDe(); this.pose(); this.podium(); this.ample = 0; this.o.sound(this.gagne ? "victoire" : "defaite"); void this.va(vue, 1000); this.eclats(V(0, 1.6, 0.8), 26, 2.6, T.or); void this.an.joue(2200, (u) => { this.ample = this.elan_ * u; }, doux);
    if (this.gagne) { void this.confettis(PAPIERS, V(0, 0.5, 0.6), 2.6); await this.fete([], 1900, { couronne: false, moi: "balance", sol: 0 }); } else await this.an.attend(1600, true); this.ample = this.elan_;
  }
}
