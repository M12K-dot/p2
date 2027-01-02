import type { royaume } from "@p2/pedagogy/client";
import { Group, MathUtils, Mesh, Quaternion, Vector3 } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, droit, elan, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { BADAUDS_CHEMIN, BOUCLE, CHEMIN, DEBUT, NB_TRONCONS, REFLETS_CHEMIN, TRONCON } from "./chemin";
import type { DitRoyaume } from "./types";

type Vue = royaume.HandicapView; type Charge = Vue["offres"][number]; type Choix = { t?: number; a?: number; charge?: Charge };
/** Mètres de piste par case, écart entre deux coureurs par case, place du portique et des anneaux. */
const CASE = 1.5, ECART = 0.5, PORTIQUE = 1.55, BARRE = 2.74, ANX = 0.72, LANCE = 1.02, CHARGES: Charge[] = ["plomb", "brouillard", "sommet", "sans-indice"], HAUT = V(0, 1, 0), Q = new Quaternion();
/** Un cavalier : son cheval-jupon, sa lance, ce qu'il porte. `dz` : son avance sur moi, en mètres. */
type Cavalier = { i: number; x: number; dz: number; g: Group; lance: Mesh; charges: Record<Charge, Mesh>; plumes: Mesh[]; charge: Charge | null; panache: number; vit: number; cabre: number; ph: number };

/**
 * La Partie à handicap, en volume. Une course de bagues en chevaux-jupons sur le chemin de ronde : on recule son cheval, on vise
 * l'anneau de sa matière, on lâche. Réussi, la lance le décroche et la piste défile ; raté, le cheval se cabre et l'anneau reste pendu.
 */
export class HandicapScene extends CourScene {
  private troncons: Mesh[]; private portique: Mesh; private anneaux: Mesh[]; private arche: Mesh; private trophee: Mesh; private cavs = new Map<number, Cavalier>(); private neuf: (i: number) => Cavalier; private dist = 0; private zp = PORTIQUE; private elance = 0; private recit = false; private gagne = false; private perdu = false; private fini = false; private regard: Vector3 | null = null; private balance = [0, 0, 0]; private pris: number | null = null; private bague: number | null = null; private but = V();
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_CHEMIN, 0xf2cdb0, 0.55); this.installe(packs.lieu, CHEMIN); this.assemble(packs.fete, BADAUDS_CHEMIN); r.grade = { ...r.grade, exposition: 0.64, ombres: [0.015, 0.005, 0.04], lumieres: [1.03, 1, 0.95], vignette: 0.2, halo: 0.17 }; this.c.lisere.value.setRGB(1, 0.84, 0.66).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.3, 0.42, 0.56); this.c.r1c.value.setRGB(0.56, 0.4, 0.24);
    const G = packs.jeu.geo, fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}) => { const x = this.piece(G[k]!, this.mat, { reflet: false, ...q }); this.s.add(x); return x; };
    this.troncons = Array.from({ length: NB_TRONCONS }, () => P("troncon", { ombre: fin })); this.portique = P("portique"); this.anneaux = [0, 1, 2].map((k) => P(`anneau-${k}`, { ombre: fin })); this.arche = P("arrivee"); this.trophee = P("coupe"); this.trophee.visible = false;
    this.neuf = (i) => { const a = this.enfant(i), g = new Group(), ch = new Mesh(G.cheval!, a.mat); ch.castShadow = ch.receiveShadow = true; ch.layers.enable(MOBILE); g.add(ch); a.jambes = false; if (a.jupe) a.jupe.removeFromParent(); const charges = Object.fromEntries(CHARGES.map((k) => { const x = this.piece(G[k]!, this.mat, { reflet: false, ombre: fin }); x.visible = false; if (k === "sans-indice") a.tete.add(x); else g.add(x); return [k, x]; })) as Record<Charge, Mesh>; charges.plomb.position.set(0.56, 0, 0.3); charges.plomb.scale.setScalar(1.2); charges.brouillard.position.set(0, 1.72, 0.05); charges.brouillard.scale.setScalar(1.25); charges.sommet.position.set(0, 0, 0.72); charges.sommet.scale.setScalar(1.25);
      const plumes = Array.from({ length: 5 }, (_, k) => { const x = this.piece(G[`plume-${k % 3}`]!, this.mat, { reflet: false, ombre: false }); const u = k - 2; x.position.set(u * 0.035, 0.17, -0.1); x.rotation.set(0.1, 0, -u * 0.34); x.visible = false; a.tete.add(x); return x; }), lance = P("lance", { ombre: fin }); this.s.add(g); return { i, x: 0, dz: 0, g, lance, charges, plumes, charge: null, panache: 0, vit: 0, cabre: 0, ph: i * 1.3 }; };
    this.trophee.scale.setScalar(1.25); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as Choix; }
  private get mien() { return this.m.me === null ? undefined : this.cavs.get(this.m.me); }
  /** Cases parcourues par qui l'on suit : moi, ou la tête si je regarde. */
  private ou(w: Vue) { return this.m.me === null ? Math.max(...w.coureurs.map((c) => c.at)) : w.coureurs[this.m.me]!.at; }
  private ecart(w: Vue, i: number) { const d = w.coureurs[i]!.at - this.ou(w); return MathUtils.clamp(d * ECART, -2.6, 1.25); }

  protected pose() {
    const w = this.w, me = this.m.me, L = this.large, n = Math.min(L ? 5 : 3, this.r.r.agents), suit = this.m.seats.filter((s) => s.i !== me).sort((a, b) => Number(w.tete.includes(b.i)) - Number(w.tete.includes(a.i)) || a.i - b.i).map((s) => s.i), vus = [...(me === null ? [] : [me]), ...suit].slice(0, n), couloirs = L ? [0, -0.95, 0.95, -1.5, 1.5] : [0, -0.92, 0.92];
    for (const [i, c] of this.cavs) { const v = vus.includes(i); c.g.visible = c.lance.visible = v; const a = this.gens.get(i); if (a) a.g.visible = v; } this.dist = this.ou(w) * CASE;
    vus.forEach((i, k) => { const c = this.cavs.get(i) ?? this.neuf(i), a = this.enfant(i), q = w.coureurs[i]!; this.cavs.set(i, c); a.g.visible = c.g.visible = c.lance.visible = true; c.x = couloirs[k]!; c.dz = k > 2 ? Math.min(this.ecart(w, i), -0.9) : this.ecart(w, i); c.charge = i === me && this.ph !== "fin" ? this.choix.charge ?? null : this.ph === "fin" ? null : q.charge; c.panache = q.panache; if (this.ph !== "fin") { a.passe("cavalier"); a.humeur = "calme"; } c.lance.visible = this.ph !== "fin"; });
    this.zp = PORTIQUE; this.pris = null; if (!this.recit) this.bague = null; const c = this.ph !== "fin"; this.portique.visible = c; this.anneaux.forEach((x) => { x.visible = c; x.scale.setScalar(1.15); }); this.trophee.visible = this.ph === "fin" && (this.gagne || this.perdu);
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const t = (pick as Choix | null)?.t; return typeof t === "number" ? t : null; }
  private crochet(k: number) { return V((k - 1) * ANX, BARRE - 0.02, this.zp); }
  private centre(k: number) { return this.crochet(k).add(V(0, -0.35 * 1.15, 0)); }
  /** Dans l'ordre de la page : les trois anneaux, puis le nom de chacun. */
  places(): Place[] {
    const c = this.ph === "choix", brume = this.choix.charge === "brouillard", l = [0, 1, 2].map((k) => this.placeDe(this.centre(k), 0.3, c && (!brume || k === this.w.impose))); for (const s of this.m.seats) { const q = this.cavs.get(s.i); l.push(q?.g.visible ? this.placeDe(s.i === this.m.me ? V(q.x, 0.16, this.zDe(q) + 0.6) : V(q.x, 1.72, this.zDe(q)), 0.1, true, true) : { x: 0, y: 0, r: 1, vu: false, source: true }); } return l;
  }
  protected override change(p: Phase) { if (p === "fin" && !this.gagne && !this.perdu) { this.juge(this.w); this.range_(); } }
  private zDe(c: Cavalier) { return c.dz + (c.i === this.m.me ? -this.elance : 0); }

  // ───── caméra : devant les coureurs, un peu de côté ─────
  protected vueDe(): Camera {
    const L = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.5; return L ? { p: V(q, 1.55, 6.5), c: V(0, 1.5, 0), f: this.champ(2.6, 1.75, 6.2) } : { p: V(q * 0.6, 1.5, 6.5), c: V(0, 1.55, 0), f: this.champ(1.25, 1.95, 6.2) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return L ? { p: V(0.9, 1.9, 5.3), c: V(0.1, 1.55, 0.2), f: this.champ(1.8, 1.6, 5.3) } : { p: V(0.5, 2.0, 6.3), c: V(0, 1.75, 0.3), f: this.champ(1.3, 2.95, 6.1, 30, 66) };
    return L ? { p: V(-0.35, 2.35 - k * 0.1, 7.2 - k * 0.4), c: V(-0.35, 1.62, 0), f: this.champ(2.9, 2.0, 6.9, 24, 56) } : { p: V(0.12, 2.45 - k * 0.12, 7.2 - k * 0.4), c: V(0, 1.42, 0), f: this.champ(1.5, 2.5, 7, 30, 64) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), v = this.viseur, at = this.accroche, jeu = this.ph === "choix" || this.ph === "question" || this.ph === "attente", w = this.w, me = this.m.me; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    this.troncons.forEach((x, k) => { x.position.z = DEBUT + ((((k * TRONCON - this.dist) % BOUCLE) + BOUCLE) % BOUCLE); }); if (this.foule) this.foule.defile = { z: -this.dist, long: BOUCLE, de: DEBUT };
    const reste = w.piste * CASE - this.dist, za = reste < 14 && (reste < 1 || this.recit) ? reste : -this.dist > DEBUT ? -this.dist - 4 : 99; this.arche.visible = za < 9 && za > DEBUT; this.arche.position.z = this.ph === "fin" && this.fini ? -1.5 : za;
    if (!this.recit) this.elance += ((v && at !== null ? v.force * 0.62 : this.ph === "question" && at !== null ? 0.62 : 0) - this.elance) * e(v ? 18 : 6);
    this.portique.position.set(0, 0, this.zp); this.portique.visible = this.ph !== "fin" && this.zp > DEBUT && this.zp < 6; const brume = jeu && this.choix.charge === "brouillard"; this.anneaux.forEach((x, k) => { const moi = at === k && jeu, s = 1.15 * (moi ? 1.16 : brume && k !== w.impose ? 0.01 : 1); if (k === this.bague) return; this.balance[k]! *= Math.exp(-dt * 1.1); x.visible = this.portique.visible && s > 0.02; x.scale.setScalar(x.scale.x + (s - x.scale.x) * e(10)); x.position.copy(this.crochet(k)); x.rotation.set(Math.sin(t * 7 + k) * this.balance[k]!, b * Math.sin(t * 0.9 + k * 2) * 0.35 + (moi ? Math.sin(t * 3) * 0.2 * b : 0), Math.sin(t * 1.5 + k) * 0.05 * b); });
    for (const c of this.cavs.values()) {
      if (!c.g.visible) continue; const a = this.gens.get(c.i)!, moi = c.i === me, z = this.zDe(c), g = Math.min(1, c.vit), p = t * (6 + 7 * g) + c.ph, h = (Math.abs(Math.sin(p)) * 0.13 * g + Math.abs(Math.sin(t * 1.7 + c.ph)) * 0.012) * b, tg = (-Math.sin(p * 2) * 0.1 * g - c.cabre * 0.42 + (moi ? this.elance * 0.12 : 0)) * b; c.cabre *= this.recit && c.cabre > 0.9 ? 1 : Math.exp(-dt * 3.2);
      if (this.ph !== "fin" || !a.enRoute) { const cap = (this.ph === "fin" ? 0 : c.x < -0.2 ? 0.24 : c.x > 0.2 ? -0.24 : 0.2) * (1 - g * 0.7); a.g.position.set(c.x, h, z); a.g.rotation.y += (cap - a.g.rotation.y) * e(6); } c.g.position.copy(a.g.position); c.g.rotation.set(tg, a.g.rotation.y, Math.sin(p) * 0.03 * g); a.g.position.y = h + c.cabre * 0.1 + 0.03;
      for (const k of CHARGES) { const x = c.charges[k]; x.visible = c.charge === k; } c.charges.plomb.position.y = Math.abs(Math.sin(p * 0.9)) * 0.07 * g; c.charges.brouillard.rotation.y = t * 0.5; c.charges.brouillard.position.y = 1.74 + Math.sin(t * 1.6) * 0.03 * b; c.plumes.forEach((x, k) => { const rang = [2, 1, 3, 0, 4][k]!; x.visible = rang < Math.ceil(c.panache / 2); });
      if (c.lance.visible) { const m = a.mains[1]; m.updateWorldMatrix(true, false); m.getWorldPosition(c.lance.position); const k = moi && (jeu || this.recit) ? this.pris ?? (jeu ? at : null) : null; if (k !== null) this.but.copy(this.centre(k)); const vers = k === null ? V(0.16, 1, 0.1 + 0.35 * g) : this.but.clone().sub(c.lance.position); Q.setFromUnitVectors(HAUT, vers.normalize()); c.lance.quaternion.slerp(Q, e(k === null ? 8 : 16)); a.passe(k === null ? (c.cabre > 0.5 ? "oups" : a.posture === "oups" ? "oups" : "cavalier") : "vise_l"); if (this.bague !== null && moi) { const x = this.anneaux[this.bague]!; x.visible = true; x.position.copy(V(0, LANCE * 0.62, 0).applyQuaternion(c.lance.quaternion).add(c.lance.position)).add(V(0, 0.35 * 0.8, 0)); x.scale.setScalar(0.8); x.rotation.set(Math.PI / 2.6, t * 2, 0); } }
    }
    if (this.trophee.visible) { const g = [...this.gens.values()].find((a) => a.posture === "triomphe"); if (g) { const m = g.mains[1]; m.updateWorldMatrix(true, false); m.getWorldPosition(this.trophee.position); this.trophee.position.y -= 0.02; this.trophee.rotation.set(0, t * 0.9, g.bassin.rotation.z); } else this.trophee.visible = false; }
    const but = this.regard ?? (at !== null && jeu ? this.centre(at) : V(Math.sin(t * 0.4) * 1.4, 1.5, 7)); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? V(x.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.4, 8) : i === me || this.regard ? but : V(Math.sin(t * 0.33 + i * 2) * 1.5, 1.6, 5), e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t);
  }

  // ───── récit ─────
  protected override async arrive() { const L = this.large; for (const c of this.cavs.values()) c.vit = 0.7; await this.plan({ p: V(-1.5, 1.5, 3.6), c: V(0.2, 1.3, 0), f: L ? 42 : 56 }, { p: V(1.3, 1.9, 4.2), c: V(0, 1.45, 0) }, 1400, doux); this.o.sound("saut"); for (const c of this.cavs.values()) c.vit = 0; await this.va(this.vueDe(), 1200, doux); }
  protected override apres() { this.recit = false; this.regard = null; this.bague = this.pris = null; this.elance = 0; for (const c of this.cavs.values()) { c.vit = 0; c.cabre = 0; } }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, w = this.w, w1 = next.world as Vue, L = this.large, k = this.choix.t ?? 1, c = this.mien, a = this.moi, avance = new Map(ev.filter((e) => e.k === "avance").map((e) => [e.s!, e])), mien = me === null ? undefined : avance.get(me), rate = ev.some((e) => e.k === "rate" && e.s === me), arrive = ev.filter((e) => e.k === "arrive"), fini = arrive.length > 0 || (w1.tete.length === 0 && w1.coureurs.some((x) => x.at !== w1.coureurs[0]!.at)); this.recit = true;
    const base = this.ou(w), dz1 = (i: number) => MathUtils.clamp((w1.coureurs[i]!.at - this.ou(w1)) * ECART, -2.6, 1.25);
    if (rate && c) { await this.monRate(k, c); }
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2, 1)); await this.an.attend(800, true); }
    const autres = [...avance.keys()].some((i) => i !== me && this.cavs.get(i)?.g.visible);
    if (mien || autres) {
      this.conduit(); const de = new Map([...this.cavs].map(([i, x]) => [i, x.dz])), m = (mien ? this.ou(w1) - base : 0) * CASE, z0 = this.zp, d0 = this.dist, r0 = this.elance, ms = mien ? 1250 + m * 130 : 900; let vu = false;
      if (mien && c && a) { this.pris = k; this.regard = this.centre(k); this.o.sound("glisse"); void this.va(L ? { p: V(-1.5, 1.35, 4.5), c: V(0.1, 1.5, 0.1), f: 46 } : { p: V(-0.9, 1.35, 4.9), c: V(0, 1.55, 0.1), f: this.champ(1.15, 1.75, 4.9, 30, 66) }, 420); await this.an.joue(190, (q) => { this.elance = r0 + 0.16 * q; }, sort); a.humeur = "joie"; this.secoue(0.22); } else void this.va(this.plein(), 500);
      for (const [i, x] of this.cavs) if (avance.has(i)) { x.vit = 1; if (i !== me) this.gens.get(i)!.humeur = "joie"; } if (!mien) this.o.sound("glisse"); const saut = (q: number) => q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
      await this.an.joue(ms, (q0) => {
        const q = saut(q0); if (mien) { this.dist = d0 + m * q; this.zp = z0 - m * q; this.elance = (r0 + 0.16) * Math.max(0, 1 - q0 * 5); if (!vu && this.zp < (c?.dz ?? 0) + 0.95) { vu = true; this.decroche(k, mien); } } for (const [i, x] of this.cavs) { const u = i === me ? q : MathUtils.clamp(q * 1.05 - 0.03, 0, 1); x.dz = MathUtils.lerp(de.get(i)!, dz1(i), u); if (avance.has(i)) x.vit = 0.25 + 0.75 * Math.sin(Math.min(1, q0 * 1.05) * Math.PI); } if (q0 > 0.2 && Math.floor(q0 * 20) !== Math.floor((q0 - 0.02) * 20) && mien) this.fumee(V(c!.x + this.rnd(-0.3, 0.3), 0.08, -0.5), 1, T.poudre, 0.5);
      }, droit); for (const x of this.cavs.values()) x.vit = 0; this.regard = null;
      for (const e of ev) if (e.k === "panache") { const x = this.cavs.get(e.s!); if (x?.g.visible) { x.panache = w1.coureurs[e.s!]!.panache; if (e.s === me) { this.o.sound("couronne"); this.eclats(this.tete(me!, 1.7), 22, 2, T.or); this.dis("panache", this.tete(me!, 2.15), e.n, e.s); await this.an.attend(620, true); } else this.eclats(this.tete(e.s, 1.7), 8, 1.3, T.or); } }
      if (arrive.length) { this.o.sound("porte"); this.foule?.acclame(2); } await this.an.attend(260, true);
    }
    if (fini) await this.finale(w1, arrive.length > 0);
  }
  /** La lance passe dans l'anneau, le ruban lâche : il glisse jusqu'à la garde. */
  private decroche(k: number, e: Fait) { this.bague = k; this.pris = null; const p = this.centre(k); this.regard = null; this.o.sound("piece"); this.o.sound("juste"); this.frappe(p, 0.45); this.secoue(0.4); this.an.ralentit(0.32, 190); this.lumiere(p, 5, T.or); this.eclats(p, 26, 2.8, T.or); this.onde(p, T.or, 3.4, 0.5); this.dis("cases", V(0.25, 2.5, 0.6), e.n, e.s); this.foule?.acclame(1.8); }
  /** Raté : il s'élance, le cheval se cabre, la lance passe dessous. L'anneau reste pendu, personne ne recule. */
  private async monRate(k: number, c: Cavalier) {
    const a = this.moi!; this.conduit(); this.pris = k; this.regard = this.centre(k); void this.va(this.large ? { p: V(1.1, 1.8, 4.7), c: V(0, 1.45, 0.2), f: 44 } : { p: V(0.7, 1.9, 5.3), c: V(0, 1.55, 0.2), f: this.champ(1.2, 1.9, 5.3, 30, 66) }, 420); const r0 = this.elance; c.vit = 0.6; this.o.sound("glisse"); await this.an.joue(300, (q) => { this.elance = r0 * (1 - q); }, elan); c.vit = 0; this.pris = null; c.cabre = 1; this.regard = null; a.passe("oups"); a.humeur = "oh"; this.o.sound("faux"); this.balance[k] = 0.3; this.dis("rate", V(0, 2.05, 0.8)); await this.an.attend(420, true); c.cabre = 0.89; a.humeur = "moue"; await this.an.attend(900, true); a.passe("cavalier");
  }
  private plein(): Camera { return this.large ? { p: V(0.6, 2.2, 7.4), c: V(0, 1.4, 0), f: this.champ(2.9, 1.9, 7.2) } : { p: V(0.3, 2.5, 7.4), c: V(0, 1.35, 0), f: this.champ(1.5, 2.4, 7.2) }; }
  private juge(w: Vue) { const me = this.m.me, pts = w.coureurs.map((c) => c.at + c.panache), n = Math.ceil(pts.length / 3); this.gagne = me !== null && pts[me]! > 0 && pts.filter((p) => p > pts[me]!).length < n; this.perdu = !this.gagne; this.fini = w.coureurs.some((c) => c.at >= w.piste); }
  /** La fin : on descend de cheval, la coupe levée sous l'arche. */
  private range_() {
    const w = this.w, me = this.m.me, pts = w.coureurs.map((c) => c.at + c.panache); this.portique.visible = false; for (const x of this.anneaux) x.visible = false; for (const c of this.cavs.values()) { c.lance.visible = false; c.charge = null; } const roi = this.gagne ? me : [...this.cavs.keys()].filter((i) => this.cavs.get(i)!.g.visible && i !== me).sort((a, b) => pts[b]! - pts[a]!)[0] ?? null, autres = [...this.cavs.values()].filter((c) => c.g.visible && c.i !== roi && c.i !== me); const met = (i: number | null, x: number, z: number) => { const c = i === null ? undefined : this.cavs.get(i); if (c) { c.x = x; c.dz = z; } }; if (this.gagne) { met(me, 0, 0.2); autres.forEach((c, k) => met(c.i, [-0.95, 0.95, -1.5, 1.5][k] ?? 0, -0.35)); } else { met(me, -0.5, 0.1); met(roi, 0.5, 0.15); autres.forEach((c, k) => met(c.i, [1.35, -1.35, 0][k] ?? 0, -0.7)); }
    this.elance = 0; this.bague = this.pris = null; for (const [i, a] of this.gens) { a.passe(i === roi ? "triomphe" : this.gagne ? "bravo" : "cavalier"); a.humeur = i === roi || this.gagne ? "joie" : "calme"; } this.trophee.visible = roi !== null;
  }
  private async finale(w: Vue, arche: boolean) {
    this.juge(w); this.conduit(); this.regard = null; this.ph = "fin"; this.fini = arche; const vue = this.vueDe(); this.m = { ...this.m, world: w, pick: null }; this.voile(1, 0.93, 0.8, 0.5); this.range_(); if (this.gagne) { this.o.sound("victoire"); void this.confettis(PAPIERS, V(0, 0, 0), 2.8); await this.plan({ p: V(1.6, 0.9, 3.4), c: V(0, 1.4, 0.2), f: vue.f }, vue, 1300, doux); const c = this.mien; if (c) { c.cabre = 0.8; c.vit = 0.35; } await this.fete([], 1200, { couronne: false, moi: "triomphe", eux: "bravo" }); } else { this.o.sound("defaite"); await this.va(vue, 900); await this.an.attend(700, true); }
  }
}
