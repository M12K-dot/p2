import type { royaume } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, Mesh, Vector3 } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Place } from "../trois-d/types";
import { CourScene, T } from "./base";
import type { Courtisan } from "./courtisan";
import { PUBLIC_TOUR, REFLETS_TOUR, TOUR3D } from "./tour";
import type { DitRoyaume } from "./types";

type Vue = royaume.InverseView;
/** Plafond, pieds de qui n'a pas encore bougé, pieds au dernier cran, dessus du coussin. */
const H = 6.4, HAUT = 4.04, BAS = 0.74, COUSSIN = 0.47, PLAN = 0.25, AVANT = 2.36, POIGNEE = -0.27, ECART = 1.16, TRINGLE = -0.17;
const DEVANT = 0.72, MIEL = new Color(1, 0.8, 0.42), PLUME = new Color(1, 0.97, 0.9);
/** À la dernière manche, et là seulement, la question dévoilée est celle de la carte en cours. */
const finie = (w: Vue) => w.passee !== null && w.passee.reponse === w.carte.reponse && w.carte.questions.includes(w.passee.question);
/** Une nacelle et qui s'y tient : hauteur, vitesse, balancement autour de la poulie. */
type Nacelle = { i: number; x: number; z: number; g: Group; corde: Mesh; poulie: Mesh; y: number; v: number; a: number; w: number; /** Au sol, sur le coussin. */ sol: boolean; /** La scène l'anime elle-même. */ pris: boolean };

/**
 * Le Jeu inversé, en volume. Tout est tête en bas, sauf nous : chacun descend du plafond dans sa nacelle. On tire une
 * poignée, une par question ; juste, le treuil lâche du ruban. Ratée, la poulie grince et personne ne bouge.
 */
export class InverseScene extends CourScene {
  private nac = new Map<number, Nacelle>(); private hauts = new Map<number, number>(); private poignees: { o: Mesh; c: Mesh; p: Mesh; y: number; b: number }[] = []; private halo: Mesh; private coussin: Mesh; private creux = 0; private creuxV = 0; private aig: [Mesh, Mesh]; private bonne: number | null = null; private gagne = false; private perdu = false; private regard: Vector3 | null = null; private plumes: { o: Mesh; v: Vector3; w: number; vie: number }[] = []; private vent = 0; private suivi = false;
  constructor(r: Rendu, private packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_TOUR, 0xe0a890, 0.55); this.s.background = new Color(0xffc79a); this.c.lisere.value.setRGB(1, 0.72, 0.42).multiplyScalar(0.42); r.grade = { ...r.grade, exposition: 0.54, saturation: 1.1, ombres: [0.03, 0.004, 0.045], lumieres: [1.03, 1, 0.93] };
    this.installe(packs.lieu, TOUR3D); this.assemble(packs.fete, PUBLIC_TOUR); const G = packs.jeu.geo; this.coussin = this.piece(G.coussin!, this.mat, { mobile: false }); this.coussin.position.set(0, 0, DEVANT); this.s.add(this.coussin);
    for (let k = 0; k < 4; k++) { const x = this.piece(G[`poignee-${k}`]!, this.mat, { reflet: false }), c = this.piece(G.cordon!, this.mat, { mobile: false, ombre: false, reflet: false }), p = this.piece(G.poulie!, this.mat, { mobile: false, ombre: false, reflet: false }); this.s.add(x, c, p); this.poignees.push({ o: x, c, p, y: 0, b: 0 }); }
    this.halo = this.piece(G.halo!, this.mat, { mobile: false, ombre: false, reflet: false }); this.halo.visible = false; this.s.add(this.halo); this.aig = [this.piece(G["aiguille-h"]!, this.mat, { mobile: false, ombre: false, reflet: false }), this.piece(G["aiguille-m"]!, this.mat, { mobile: false, ombre: false, reflet: false })]; this.aig.forEach((x, k) => { x.position.set(0, 4.05, -2.84 + k * 0.02); this.s.add(x); });
    this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get choix() { const q = (this.m.pick as { q?: number } | null)?.q; return typeof q === "number" ? q : null; }
  private get nq() { return this.w.carte.questions.length; }
  private xq(k: number) { return (k - (this.nq - 1) / 2) * (this.nq > 3 ? 0.9 : ECART); }
  /** Où sont les pieds à `h` crans du sol. */
  private ou(h: number) { return h <= 0 ? COUSSIN : BAS + (HAUT - BAS) * (h / this.w.haut); }
  private nacelle(i: number, x: number, z: number): Nacelle { let n = this.nac.get(i); if (!n) { const G = this.packs.jeu.geo, a = this.enfant(i), g = new Group(), k = this.piece(G.nacelle!, a.mat, { reflet: i === this.m.me }); g.add(k); g.rotation.order = "YXZ"; const corde = this.piece(G.corde!, this.mat, { mobile: false, ombre: false, reflet: false }), poulie = this.piece(G.poulie!, this.mat, { mobile: false, ombre: false, reflet: false }); this.s.add(g, corde, poulie); n = { i, x, z, g, corde, poulie, y: this.ou(this.w.h[i]!), v: 0, a: 0, w: 0, sol: false, pris: false }; this.nac.set(i, n); } n.x = x; n.z = z; return n; }

  protected pose() {
    const w = this.w, me = this.m.me, autres = this.m.seats.filter((s) => s.i !== me).slice(0, Math.max(0, Math.min(this.r.r.agents, this.large ? 5 : 3) - (me === null ? 0 : 1))), l = [...(me === null ? [] : [{ i: me, x: 0, z: PLAN + 0.12 }]), ...autres.map((s, k) => ({ i: s.i, x: (k % 2 ? 1 : -1) * (1.3 + Math.floor(k / 2) * 1.02), z: PLAN - 0.1 - Math.floor(k / 2) * 0.35 }))], vus = new Set(l.map((x) => x.i));
    for (const p of l) { const n = this.nacelle(p.i, p.x, p.z), a = this.enfant(p.i), sol = w.h[p.i]! <= 0; n.sol = sol; n.y = this.ou(w.h[p.i]!); n.v = 0; a.passe(sol ? a.fete : "suspendu"); a.humeur = sol ? "joie" : "calme"; if (sol) this.auSolPose(n, a); }
    for (const [i, n] of this.nac) { const v = vus.has(i); n.g.visible = n.corde.visible = n.poulie.visible = v && !n.sol; n.poulie.visible = v; this.gens.get(i)!.g.visible = v; } this.bonne = null; this.poignees.forEach((p, k) => { const v = k < this.nq && !(this.gagne || this.perdu); p.o.visible = p.c.visible = p.p.visible = v; });
  }
  private auSolPose(n: Nacelle, a: Courtisan) { a.place(V(n.x, COUSSIN, DEVANT), -n.x * 0.1); a.g.rotation.z = 0; }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const q = (pick as { q?: number } | null)?.q; return typeof q === "number" ? q : null; }
  /** Dans l'ordre de la page : une poignée par question, puis les noms et ce qu'il leur reste à descendre. */
  places(): Place[] {
    const l = Array.from({ length: this.nq }, (_, k) => this.placeDe(V(this.xq(k), POIGNEE - 0.3 - (this.poignees[k]?.y ?? 0), AVANT), 0.33, this.ph === "choix"));
    for (const s of this.m.seats) { const n = this.nac.get(s.i), a = this.gens.get(s.i); l.push(n && a?.g.visible ? this.placeDe(V(n.g.visible ? n.g.position.x : a.g.position.x, (n.g.visible ? n.y - 0.3 : a.g.position.y - 0.14), a.g.position.z + 0.3), 0.1, true, true) : { x: 0, y: 0, r: 1, vu: false, source: true }); } return l;
  }

  // ───── caméra : de face, la tour du plafond au sol ─────
  protected vueDe(): Camera {
    const L = this.large, n = this.m.me === null ? undefined : this.nac.get(this.m.me), y = n?.y ?? 2.4, x = n?.g.position.x ?? 0;
    if (this.ph === "fin") { const q = Math.sin(this.t * 0.26) * 0.5, b = this.gagne ? COUSSIN : y; return this.gagne ? (L ? { p: V(q, 1.55, 6.3), c: V(-0.35, 1.72, 0), f: this.champ(2.7, 1.75, 6) } : { p: V(q * 0.7, 1.45, 5.9), c: V(0, 1.78, 0), f: this.champ(1.5, 1.95, 5.4) }) : { p: V(0.5 + q, Math.max(1.6, b * 0.6 + 0.9), 9.2), c: V(0, b * 0.62 + 0.55, 0), f: this.champ(L ? 3.6 : 2.3, 2.7, 9) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(0.5, y + 0.95, 5.1), c: V(x * 0.6, y + 0.66, 0), f: this.champ(1.5, 1.42, 4.9) };
    if (L) return { p: V(-2.15, 2.9, 12.2), c: V(-2.15, 2.3, 0), f: this.champ(5.2, 4.5, 12.2, 24, 50) };
    return { p: V(0, 3.0, 11.6), c: V(0, 0.68, 0), f: this.champ(2.45, 6.1, 11.6, 30, 66) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), vise = this.viseur ? this.accroche : null, force = this.viseur?.force ?? 0, at = this.accroche ?? this.choix; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    this.aig[1].rotation.z = t * 0.5 * b; this.aig[0].rotation.z = 1.1 + t * 0.042 * b; this.vent *= Math.exp(-dt * 2.4);
    this.poignees.forEach((p, k) => {
      const choisie = k === at, tire = k === vise ? 0.08 + force * 0.3 : choisie && this.ph !== "fin" ? (this.ph === "question" ? 0.4 : 0.14) : 0; p.y += (tire - p.y) * e(k === vise ? 18 : 8); const x = this.xq(k), q = 1.22 + (choisie ? 0.14 : 0) + (this.bonne === k ? 0.2 : 0), s = p.o.scale.x + (q - p.o.scale.x) * e(10), y = POIGNEE - p.y; p.o.scale.setScalar(s); p.b = b * Math.sin(t * 1.3 + k * 1.9) * 0.05 * (k === vise ? 0.2 : 1); p.o.position.set(x + Math.sin(p.b) * 0.2, y, AVANT); p.o.rotation.set(0, b * Math.sin(t * 0.8 + k) * 0.3, p.b); p.p.position.set(x, TRINGLE - 0.02, AVANT - 0.02); p.p.scale.setScalar(0.72); p.c.position.set(x + Math.sin(p.b) * 0.2, y, AVANT); p.c.scale.set(1, TRINGLE - y, 1); p.c.rotation.z = Math.sin(p.b) * 0.6;
    });
    const h = this.bonne ?? at; this.halo.visible = h !== null && h < this.nq && this.poignees[h]!.o.visible && (this.ph === "choix" || this.ph === "question" || this.bonne !== null); if (this.halo.visible) { const p = this.poignees[h!]!; this.halo.position.copy(p.o.position).add(V(0, -0.3 * p.o.scale.x, -0.05)); this.halo.rotation.z = t * 0.5 * b; this.halo.scale.setScalar((1 + b * 0.04 * Math.sin(t * 5)) * p.o.scale.x * (this.bonne !== null ? 1.15 : 1)); }
    for (const n of this.nac.values()) {
      const a = this.gens.get(n.i)!; if (!a.g.visible || n.sol) continue; n.w += (-n.a * 7 - n.w * 1.1) * dt; n.a += n.w * dt; const g = n.a + b * Math.sin(t * 0.9 + n.i * 1.7) * 0.022, L = H - 0.4 - n.y, x = n.x + Math.sin(g) * L * 0.35, tire = n.i === this.m.me && vise !== null ? -0.02 - force * 0.05 : 0, y = n.y + tire + b * Math.sin(t * 1.25 + n.i) * 0.014;
      n.g.position.set(x, y, n.z); n.g.rotation.set(0, b * Math.sin(t * 0.37 + n.i * 2) * 0.13, g); n.poulie.position.set(n.x, H - 0.3, n.z); const haut = y + 1.86 * Math.cos(g), cx = x - Math.sin(g) * 1.86; n.corde.position.set(cx, haut, n.z); n.corde.scale.set(1, Math.max(0.01, Math.hypot(H - 0.4 - haut, n.x - cx)), 1); n.corde.rotation.z = -Math.atan2(n.x - cx, H - 0.4 - haut);
      if (n.pris) continue; a.g.position.set(x, y, n.z); a.g.rotation.y = n.g.rotation.y; a.g.rotation.z = g; if (a.jupe) { const k = 1 + Math.min(0.28, Math.abs(n.v) * 0.09); a.jupe.scale.x = a.jupe.scale.z = k; }
    }
    if (this.ph === "fin" && this.gagne && b) for (const [i, a] of this.gens) { const h = a.bassin.position.y, k = this.hauts.get(i) ?? h; if (a.g.visible && h < 0.64 && k >= 0.64) { this.creuxV = Math.min(this.creuxV, -2.3); if (i === this.m.me) this.duvet(a.g.position, 3); } this.hauts.set(i, h); }
    this.creuxV += (-this.creux * 130 - this.creuxV * 9) * dt; this.creux += this.creuxV * dt; this.coussin.scale.set(1 - this.creux * 0.05, 1 + this.creux, 1 - this.creux * 0.12);
    for (const p of [...this.plumes]) { p.vie -= dt; p.v.multiplyScalar(Math.exp(-dt * 1.9)); p.v.y -= dt * 0.75; p.o.position.addScaledVector(p.v, dt); p.o.position.x += Math.sin(t * 3 + p.w * 5) * dt * 0.35; p.o.rotation.set(Math.sin(t * 2.4 + p.w) * 1.1, t * p.w, Math.cos(t * 2 + p.w) * 0.8); if (p.vie < 0 || p.o.position.y < 0.03) { this.s.remove(p.o); this.plumes.splice(this.plumes.indexOf(p), 1); } }
    const moi = this.m.me === null ? undefined : this.nac.get(this.m.me), cible = this.regard ?? (at !== null && this.ph === "choix" ? V(this.xq(at), 0.4, AVANT + 1.5) : null); for (const [i, a] of this.gens) a.vise.lerp(this.ph === "fin" ? V(a.g.position.x * 0.5 + this.cur.p.x * 0.5, 1.5, 5) : i === this.m.me && cible ? cible : cible && this.regard ? cible : V(a.g.position.x + Math.sin(t * 0.35 + i * 2) * 1.1, a.g.position.y + 0.9 + Math.sin(t * 0.5 + i) * 0.35, 5), e(6)); void moi;
    this.bougeGens(dt, t); this.bougeFete(dt, t);
  }
  /** Descend une nacelle de `h` crans à `vers`, d'un bond. */
  private async glisse(n: Nacelle, vers: number, ms: number, grand: boolean, attend = 0) {
    const y0 = n.y, y1 = this.ou(vers), a = this.gens.get(n.i)!; if (attend) await this.an.attend(attend); a.passe(grand ? "glissade" : "suspendu"); if (grand) a.humeur = "joie"; let avant = y0; await this.an.joue(ms, (k) => { n.y = MathUtils.lerp(y0, vers <= 0 ? BAS - 0.06 : y1, k); n.v = (n.y - avant) * 40; avant = n.y; }, grand ? entre : sort); n.v = 0;
    if (grand && !this.o.reduced && vers > 0) { const r = n.y; await this.an.joue(620, (k) => { n.y = r - Math.sin(k * Math.PI * 2.5) * 0.34 * (1 - k) ** 1.6; n.v = Math.cos(k * 7.8) * 2 * (1 - k); }, droit); } n.w += (n.i % 2 ? 1 : -1) * (grand ? 0.5 : 0.25); if (vers > 0) a.passe("suspendu");
  }
  /** Le dernier cran : il saute de sa nacelle dans le coussin, qui crache ses plumes. */
  private async tombeDans(n: Nacelle, moi: boolean) {
    const a = this.gens.get(n.i)!, de = a.g.position.clone(), v = V(n.x, COUSSIN, DEVANT); n.pris = true; a.passe("plongeon"); a.humeur = "oh"; this.o.sound("saut"); await this.an.joue(moi ? 520 : 400, (k) => { a.g.position.set(MathUtils.lerp(de.x, v.x, k), de.y + (v.y - 0.2 - de.y) * k + Math.sin(k * Math.PI) * 0.62, MathUtils.lerp(de.z, v.z, k)); a.g.rotation.z *= 1 - k; }, droit);
    this.creuxV = -(moi ? 4.6 : 3); this.o.sound("pose"); if (moi) { this.secoue(0.3); this.onde(v.clone().add(V(0, 0.1, 0)), MIEL, 2.4, 0.5); } this.fumee(v.clone().add(V(0, 0.1, 0.1)), moi ? 5 : 2, PLUME, 0.55); this.duvet(v, moi ? 26 : 10); n.g.visible = n.corde.visible = false; n.sol = true; n.pris = false;
    await this.an.joue(360, (k) => { a.g.position.y = v.y - 0.2 + 0.2 * elan(k); }, droit); this.auSolPose(n, a); a.passe(a.fete); a.humeur = "joie";
  }
  private duvet(p: Vector3, n: number) { const R = this.rnd; for (let i = 0; i < Math.ceil(n * this.r.r.eclats); i++) { const o = this.piece(this.packs.jeu.geo.duvet!, this.mat, { ombre: false, reflet: false }); o.position.copy(p).add(V(R(-0.5, 0.5), 0.1, R(-0.2, 0.4))); o.scale.setScalar(R(0.7, 1.5)); this.s.add(o); this.plumes.push({ o, v: V(R(-1.7, 1.7), R(1.8, 4.2), R(-0.3, 1.4)), w: R(-3, 3), vie: R(3, 5) }); } }

  // ───── récit de la manche ─────
  protected override async arrive() {
    // tous tête en bas sur le damier du plafond, puis tout bascule : c'est la tour qui est à l'envers, pas eux
    const L = this.large, l = [...this.nac.values()].filter((n) => this.gens.get(n.i)!.g.visible && !n.sol), y = l[0]?.y ?? HAUT; await this.plan({ p: V(0.2, y + 0.5, 4.6), c: V(0, y + 0.75, 0), f: L ? 46 : 62 }, { p: V(0, y + 0.3, 5.4) }, 700, droit); for (const n of l) { const a = this.gens.get(n.i)!; a.passe("glissade"); a.humeur = "joie"; n.w += (n.i % 2 ? 1 : -1) * 0.9; } this.o.sound("glisse"); await this.va(this.vueDe(), 1700, doux); for (const n of l) { const a = this.gens.get(n.i)!; a.passe("suspendu"); a.humeur = "calme"; }
  }
  protected override apres() { this.regard = null; this.bonne = null; this.suivi = false; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, w1 = next.world as Vue, moi = me === null ? undefined : this.nac.get(me), q = ev.find((e) => e.k === "question"), pas = ev.filter((e) => e.k === "descend" || e.k === "glisse"), mien = pas.find((e) => e.s === me), rate = ev.some((e) => e.k === "rate" && e.s === me), L = this.large, de = this.choix;
    // mon dernier coup peut dater d'une manche d'avant : la question de la fin n'est alors pas la mienne
    if (q && (!mien || ev.indexOf(q) < ev.indexOf(mien))) await this.revele(q.t!, de);
    if (mien || rate) this.conduit();
    if (mien && moi) await this.maDescente(mien, moi, w1); else if (rate && moi) await this.monRate(moi);
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2.4, 1)); await this.an.attend(900, true); }
    const eux = pas.filter((e) => e.s !== me && this.nac.has(e.s!)); for (const e of ev) if (e.k === "rate" && e.s !== me) { const a = this.gens.get(e.s!); if (a?.g.visible && !this.nac.get(e.s!)?.sol) { a.passe("grince"); a.humeur = "moue"; } }
    if (eux.length || !mien) { if (this.libre) void this.va(this.ph === "fin" ? {} : this.plein(), 700); await this.an.attend(L ? 200 : 350, true); this.o.sound("glisse"); await Promise.all(eux.map(async (e, k) => { const n = this.nac.get(e.s!)!; if (n.sol) return; const h = w1.h[e.s!]!; await this.glisse(n, h, e.k === "descend" ? 620 : 300, e.k === "descend", k * 90); if (h <= 0) { await this.tombeDans(n, false); this.dis("sien", this.tete(e.s, 1.9), undefined, e.s); this.o.sound("couronne"); } })); await this.an.attend(380, true); }
    this.ph = "recit"; if (finie(w1)) await this.finale(w1);
  }
  /** La vue d'ensemble, quelle que soit la phase. */
  private plein(): Camera { const p = this.ph; this.ph = "choix"; const v = this.vueDe(); this.ph = p; return v; }
  /** La bonne poignée s'allume ; les autres se balancent à peine. */
  private async revele(k: number, mienne: number | null) { this.bonne = k; this.conduit(); const p = V(this.xq(k), POIGNEE - 0.3, AVANT); void this.va({ p: V(this.xq(k) * 0.4, 1.1, 8.2), c: V(this.xq(k) * 0.5, 0.45, 0.5), f: this.large ? 34 : 54 }, 420); await this.an.attend(260, true); this.o.sound(mienne === k ? "juste" : "carte"); this.eclats(p, mienne === k ? 16 : 7, 2, T.or); this.lumiere(p, mienne === k ? 5 : 3, MIEL); this.dis("bonne", p.clone().add(V(0, 0.75, 0)), k, mienne === k ? 1 : 0); await this.an.attend(640, true); }
  /** La caméra tombe avec lui : plusieurs crans d'un coup, ou un seul, sagement. */
  private async maDescente(e: Fait, n: Nacelle, w1: Vue) {
    const grand = e.k === "descend", h = w1.h[n.i]!, y0 = n.y, y1 = this.ou(h), L = this.large, a = this.gens.get(n.i)!, d = Math.max(1.2, y0 - y1), cam = (y: number, z: number): Partial<Camera> => ({ p: V(n.x + 0.75, y + 0.85, z), c: V(n.x, y + 0.72, 0), f: L ? 44 : 58 }); this.regard = null; await this.va(cam(y0, grand ? 4.1 : 4.6), 460); this.o.sound(grand ? "saut" : "bois");
    if (!grand) { void this.va(cam(y1, 4.6), 420); await this.glisse(n, h, 340, false); this.dis("cran", V(n.x, n.y + 1.5, 0.6), e.n); if (h <= 0) await this.tombeDans(n, true); await this.an.attend(620, true); return; }
    // un petit élan vers le haut, puis le treuil lâche tout
    a.passe("glissade"); a.humeur = "oh"; await this.an.joue(260, (k) => { n.y = y0 + Math.sin(k * 1.57) * 0.16; }, sort); this.o.sound("glisse"); this.vent = 1; this.frappe(V(n.x, n.y + 0.9, 0), 0.75); const ms = 360 + d * 210; this.traine(n, ms); void this.va(cam(y1, 3.9), ms + 60, entre); a.humeur = "joie"; this.foule?.acclame(1.5); await this.glisse(n, h, ms, true); this.secoue(0.22); this.dis("crans", V(n.x, n.y + 1.55, 0.6), e.n);
    if (h <= 0) { this.conduit(); void this.va({ p: V(0.4, 1.5, 5.2), c: V(n.x * 0.6, 1.05, 0.4), f: L ? 42 : 58 }, 500); await this.tombeDans(n, true); this.dis("sol", V(n.x, 2.5, 0.6)); this.o.sound("couronne"); this.foule?.acclame(2.4); await this.an.attend(1100, true); } else { a.humeur = "joie"; await this.an.attend(760, true); }
  }
  /** Rubans de papier et filets d'air qui remontent pendant la chute. */
  private async traine(n: Nacelle, ms: number) { if (this.o.reduced) return; const R = this.rnd, N = Math.ceil((ms / 34) * this.r.r.eclats); for (let i = 0; i < N && !this.mort; i++) { const p = V(n.x + R(-0.9, 0.9), n.y + R(-0.3, 1.6), n.z + R(0, 0.9)); this.part.jette({ p, v: V(0, R(2.5, 4.5), 0), vie: R(0.25, 0.5), taille: R(0.04, 0.07), c: MIEL, sorte: 0, poids: 0, frein: 1 }); if (i % 3 === 0) this.part.jette({ p: p.clone(), v: V(R(-0.5, 0.5), R(1, 2.4), R(0, 0.5)), vie: R(1.2, 2), taille: R(0.05, 0.09), c: [T.rose, T.lagune, T.or][i % 9 / 3]!, sorte: 3, poids: 0.1, frein: 1.4 }); await this.an.attend(34); } }
  /** Raté : la poulie grince, la nacelle frémit, et l'on reste exactement où l'on était. */
  private async monRate(n: Nacelle) {
    const a = this.gens.get(n.i)!, L = this.large; void this.va({ p: V(n.x + 0.6, n.y + 1.0, 4.9), c: V(n.x, n.y + 0.95, 0), f: L ? 44 : 60 }, 460); await this.an.attend(220, true); a.passe("grince"); a.humeur = "moue"; this.o.sound("faux"); this.dis("rate", V(n.x, n.y + 1.45, 0.5)); this.regard = V(n.x + 0.5, H, 1.5); this.fumee(V(n.x, H - 0.45, n.z + 0.1), 3, T.poudre, 0.35); const r = n.w; await this.an.joue(620, (k) => { n.w = r + Math.sin(k * 40) * 0.55 * (1 - k); }, droit); this.regard = null; await this.an.attend(900, true);
  }
  private async finale(w: Vue) {
    const me = this.m.me, moi = me === null ? undefined : this.nac.get(me); this.gagne = me !== null && w.fini[me] !== null; this.perdu = !this.gagne; this.regard = null; this.bonne = null; this.poignees.forEach((p) => { p.o.visible = p.c.visible = false; }); if (!this.libre) this.conduit();
    if (this.gagne) { this.o.sound("victoire"); void this.va(this.finVue(), 1000); await Promise.all([...this.nac.values()].filter((n) => !n.sol && this.gens.get(n.i)!.g.visible).map(async (n, k) => { await this.glisse(n, 0, 520, true, k * 120); await this.tombeDans(n, false); })); const x = moi!.x; await this.fete([V(x - 0.86, COUSSIN, DEVANT - 0.06), V(x + 0.86, COUSSIN, DEVANT - 0.06), V(x - 1.7, COUSSIN, DEVANT - 0.2), V(x + 1.7, COUSSIN, DEVANT - 0.2)], 1300, { couronne: false, moi: "rebond", eux: "rebond" }); }
    else { this.o.sound("defaite"); if (moi) { const a = this.gens.get(moi.i)!; a.passe("suspendu"); a.humeur = "moue"; } await this.va(this.finVue(), 1000); await this.an.attend(700, true); } this.ph = "fin";
  }
  private finVue(): Camera { const p = this.ph; this.ph = "fin"; const v = this.vueDe(); this.ph = p; return v; }
}
