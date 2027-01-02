import type { royaume } from "@p2/pedagogy/client";
import { Color, MathUtils, Mesh, Vector3 } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { BADAUDS, FOIRE, REFLETS_FOIRE } from "./foire";
import type { DitRoyaume } from "./types";

type Vue = royaume.PariView; type Choix = { dit?: number; mise?: number; t?: number };
/** Cotes du jeu, les mêmes que l'atelier (`atelier/royaume/foire.ts`) : dessus d'un tampon, du guéridon, longueur du manche. */
const TAMPON = 0.3, GUERIDON = 0.62, PAS_X = 0.84, AVANT = 1.5, RECUL = -0.3, MANCHE = 0.74, MAX = 3;
/** Hauteurs du palet : au repos, puis à chaque réussite. */
const MARCHES: Record<number, number[]> = { 2: [0.9, 2.05, 3.2], 3: [0.9, 1.75, 2.55, 3.35] };
/** Un mât et qui le tient. `h` : hauteur du palet ; `cloche` : où elle pend, null sur le guéridon. */
type Piste = { i: number; x: number; z: number; e: number; mat: Mesh; paliers: Mesh[]; palet: Mesh; cloche: Mesh; maillet: Mesh; h: number; sonne: number; choc: number; cy: number };
const TABLE = V(1.02, GUERIDON, 0.5), ACIER = new Color(1, 0.9, 0.6);

/**
 * Le Pari intellectuel, en volume. Au jeu du maillet, on accroche sa cloche à la hauteur qu'on annonce ; puis chaque bonne
 * réponse est un coup de maillet qui fait monter le palet d'un palier. Raté, le maillet glisse : le palet ne bouge pas.
 */
export class PariScene extends CourScene {
  private pistes = new Map<number, Piste>(); private tampons: Mesh[]; private jetons: Mesh[]; private table: Mesh; private lot: Mesh; private arme = 0; private tire = V(); private recit = false; private gagne = false; private perdu = false; private regard: Vector3 | null = null; private enfonce = [0, 0, 0];
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_FOIRE, 0xaee3e2, 0.55); this.installe(packs.lieu, FOIRE); this.assemble(packs.fete, BADAUDS); r.grade = { ...r.grade, exposition: 0.66, ombres: [0.01, 0.01, 0.035], lumieres: [1.02, 1, 0.96], vignette: 0.2, halo: 0.24 }; this.c.lisere.value.setRGB(1, 0.92, 0.84).multiplyScalar(0.3);
    const G = packs.jeu.geo, fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}) => this.piece(G[k]!, this.mat, { reflet: false, ...q }); this.neuve = (i) => { const p: Piste = { i, x: 0, z: RECUL, e: 1, mat: P("mat", { mobile: false }), paliers: [1, 2, 3].map((n) => P(`palier-${n}`, { mobile: false, ombre: false })), palet: P("palet", { ombre: fin }), cloche: P("cloche", { ombre: fin }), maillet: P("maillet"), h: 0.9, sonne: 0, choc: 0, cy: 0 }; this.s.add(p.mat, ...p.paliers, p.palet, p.cloche, p.maillet); return p; };
    this.tampons = [0, 1, 2].map((k) => { const x = P(`tampon-${k}`); x.position.set((k - 1) * PAS_X, 0.06, AVANT); this.s.add(x); return x; }); this.lot = P("lot"); this.lot.visible = false; this.s.add(this.lot); this.table = P("gueridon", { mobile: false }); this.table.position.set(TABLE.x, 0.06, TABLE.z); this.s.add(this.table); this.jetons = Array.from({ length: 12 }, () => { const x = P("jeton", { ombre: fin }); x.visible = false; this.s.add(x); return x; }); this.pose(); this.coupe();
  }
  private neuve: (i: number) => Piste;
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as Choix; }
  private get marches() { return MARCHES[this.w.taille] ?? MARCHES[3]!; }
  private get mien() { return this.m.me === null ? undefined : this.pistes.get(this.m.me); }
  /** Où pend la cloche d'un mât : à la hauteur annoncée, sur le côté droit du rail. */
  private crochet(p: Piste, dit: number) { return V(p.x + 0.43 * p.e, 0.06 + (this.marches[dit]! + 0.2) * p.e, p.z + 0.12 * p.e); }
  /** Sa place au repos, à gauche du mât, et derrière le tampon qu'il va frapper. */
  private pied(t: number | null) { return t === null ? V(-0.74, 0.06, 0.46) : V((t - 1) * PAS_X * 0.9 - 0.06, 0.06, AVANT - 0.98); }

  protected pose() {
    const w = this.w, me = this.m.me, L = this.large, n = Math.min(MAX, Math.max(1, this.r.r.agents - 1)), autres = this.m.seats.filter((s) => s.i !== me).slice(0, me === null ? n + 1 : n), vus = [...(me === null ? [] : [me]), ...autres.map((s) => s.i)];
    for (const [i, p] of this.pistes) { const v = vus.includes(i); for (const x of [p.mat, p.palet, p.cloche, p.maillet]) x.visible = v; if (!v) for (const x of p.paliers) x.visible = false; const a = this.gens.get(i); if (a) a.g.visible = v; }
    vus.forEach((i, k) => {
      const p = this.pistes.get(i) ?? this.neuve(i), j = w.joueurs[i]!; this.pistes.set(i, p); const moi = k === 0; if (moi) { p.x = 0; p.z = RECUL; p.e = 1; } else { const s = k % 2 ? 1 : -1, r = Math.ceil(k / 2); p.x = s * (L ? 2.35 + (r - 1) * 1.5 : 1.5); p.z = (L ? -1.35 : -2.1) - (r - 1) * 1.1; p.e = L ? 0.84 : 0.8; }
      for (const x of [p.mat, p.palet, p.cloche, p.maillet]) { x.visible = true; x.scale.setScalar(p.e); } p.mat.position.set(p.x, 0.06, p.z); p.paliers.forEach((x, q) => { x.visible = q < w.taille; x.scale.setScalar(p.e); x.position.set(p.x, 0.06 + (this.marches[q + 1] ?? 1) * p.e, p.z + 0.04 * p.e); }); p.h = this.marches[Math.min(w.taille, j.faits)]!; if (this.ph === "fin") return;
      const a = this.enfant(i); a.g.visible = true; a.g.scale.setScalar(moi ? 1 : 0.94); if (moi) { const t = w.annonce ? null : this.choix.t ?? null; if (!a.enRoute) a.place(this.pied(t), t === null ? 0.3 : 0.08); } else a.place(L ? V(p.x + (p.x > 0 ? 0.72 : -0.72), 0, p.z + 0.62) : V(p.x * 0.93, 0, p.z + 0.95), p.x > 0 ? -0.28 : 0.28); a.passe(moi && !w.annonce && this.choix.t !== undefined ? "arme" : "maillet"); a.humeur = "calme"; a.mains[1].add(p.maillet); p.maillet.position.set(0, 0, 0); p.maillet.rotation.set(0, 0, 0); p.maillet.scale.setScalar(moi ? 1 : 0.9);
    });
    this.rangeJetons();
  }
  /** Ce que je mise, en pile devant ; ma réserve derrière. */
  private rangeJetons() { const w = this.w, me = this.m.me, j = me === null ? null : w.joueurs[me]!, mise = w.annonce ? Math.min(w.maxMise, this.choix.mise ?? 0) : j?.mise ?? 0, reste = Math.max(0, w.reserve - (w.annonce ? mise : 0)); this.jetons.forEach((x, k) => { const a = k < 5, n = a ? k : k - 5; x.visible = a ? n < mise : n < Math.min(7, reste); x.scale.setScalar(a ? 1.15 : 0.9); x.position.set(TABLE.x + (a ? 0.13 : -0.13) + Math.sin(k * 5) * 0.008, 0.06 + GUERIDON + 0.018 + n * (a ? 0.036 : 0.028), TABLE.z + (a ? 0.14 : -0.02)); x.rotation.y = k; }); }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const c = (pick ?? {}) as Choix; return typeof c.t === "number" ? MAX + 1 + c.t : typeof c.dit === "number" ? c.dit - 1 : null; }
  /** Dans l'ordre de la page : trois hauteurs, la cloche, trois tampons, puis le nom de chacun au pied de son mât. */
  places(): Place[] {
    const w = this.w, choix = this.ph === "choix", vide = { x: 0, y: 0, r: 1, vu: false, source: true }, l: Place[] = [1, 2, 3].map((k) => (k <= w.taille ? this.placeDe(V(0.05, 0.06 + this.marches[k]!, RECUL + 0.1), 0.34, choix && w.annonce) : vide)); const p = this.mien; l.push(p ? this.placeDe(p.cloche.position.clone().add(V(0, -0.2, 0)), 0.26, choix && w.annonce, true) : vide); for (let k = 0; k < 3; k++) l.push(this.placeDe(V((k - 1) * PAS_X, 0.3, AVANT), 0.34, choix && !w.annonce));
    for (const s of this.m.seats) { const q = this.pistes.get(s.i), a = this.gens.get(s.i); l.push(q?.mat.visible && a?.g.visible ? this.placeDe(s.i === this.m.me ? a.g.position.clone().add(V(0, -0.02, 0.1)) : V(q.x, 0.02, q.z + 0.5), 0.1, true, true) : vide); } return l;
  }
  protected override change(p: Phase) { if (p === "fin" && !this.gagne && !this.perdu) this.juge(this.w); }

  // ───── caméra : de face, du tampon à l'étoile du mât ─────
  protected vueDe(): Camera {
    const L = this.large, w = this.w, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.5; return L ? { p: V(q, 1.6, 6.9), c: V(0, 1.45, 0.6), f: this.champ(2.6, 1.7, 6.2) } : { p: V(q * 0.7, 1.55, 6.6), c: V(0, 1.4, 0.6), f: this.champ(1.18, 1.95, 6) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return L ? { p: V(0.9, 1.7, 5.9), c: V(0.1, 1.75, 0), f: this.champ(1.9, 2.1, 5.9) } : { p: V(0.35, 1.9, 6.2), c: V(0.02, 1.9, 0), f: this.champ(1.2, 2.15, 6.2, 30, 66) };
    if (w.annonce) return L ? { p: V(-0.5, 2.3, 8.6), c: V(-0.5, 2.06, 0), f: this.champ(3.2, 2.35, 8.3, 24, 56) } : { p: V(0.05, 2.35, 8.3), c: V(0.05, 1.62, 0), f: this.champ(1.42, 2.95, 8.2, 30, 64) };
    return L ? { p: V(-0.5, 2.5 - k * 0.15, 8.3 - k * 0.5), c: V(-0.5, 1.95, 0), f: this.champ(3.2, 2.35, 8, 24, 56) } : { p: V(0, 2.5 - k * 0.15, 7.9 - k * 0.5), c: V(0, 1.5, 0.1), f: this.champ(1.42, 2.95, 7.9, 30, 64) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), w = this.w, me = this.m.me, L = this.lieu, v = this.viseur; L.lampe.intensity = L.plan.force * this.gain; const at = this.accroche, jeu = this.ph === "choix" || this.ph === "question" || this.ph === "attente";
    for (const p of this.pistes.values()) {
      if (!p.mat.visible) continue; const moi = p.i === me, j = w.joueurs[p.i]!, dit = moi && w.annonce && jeu ? (at !== null && at < MAX ? at + 1 : null) : j.dit; if (!this.recit || !moi) p.palet.position.set(p.x, 0.06 + p.h * p.e + Math.abs(Math.sin(p.choc * 14)) * p.choc * 0.1, p.z + 0.03); else p.palet.position.set(p.x, 0.06 + p.h * p.e, p.z + 0.03); p.choc *= Math.exp(-dt * 5); p.palet.rotation.z = b * Math.sin(t * 1.4 + p.i) * 0.08;
      // la cloche : sur le guéridon, au bout du doigt, ou pendue à sa hauteur
      let q = dit ? this.crochet(p, dit) : moi ? V(TABLE.x, 0.06 + GUERIDON + 0.39, TABLE.z - 0.08) : V(p.x + 0.43 * p.e, 0.06 + 0.95 * p.e, p.z + 0.12); if (moi && v && w.annonce) { const u = this.aDistance(v.x, v.y, 7.4); q = at !== null && at < MAX ? this.crochet(p, at + 1).add(V(0, 0.05, 0.14)) : u; } p.cloche.position.lerp(q, e(v && moi ? 22 : 9)); p.sonne *= Math.exp(-dt * 1.7); p.cloche.rotation.z = Math.sin(t * 17) * 0.55 * p.sonne + b * Math.sin(t * 1.7 + p.i * 2) * (dit ? 0.05 : 0); p.cloche.visible = this.ph === "fin" ? !!dit : moi || !!dit;
    }
    this.tampons.forEach((x, k) => { const vise = !w.annonce && at === MAX + 1 + k && jeu; this.enfonce[k]! += ((vise ? 0.06 : 0) - this.enfonce[k]!) * e(9); const o = w.annonce && this.ph !== "fin" ? 0.94 : 1 + this.enfonce[k]! + (vise ? Math.sin(t * 5) * 0.012 * b : 0); x.scale.set(o, o, o); x.visible = this.ph !== "fin"; }); this.table.visible = this.ph !== "fin"; if (this.ph === "fin") for (const x of this.jetons) x.visible = false;
    // j'arme le maillet au-dessus du tampon visé
    const a = this.moi; if (a && !this.recit && jeu && !w.annonce) { const k = at !== null && at > MAX ? at - MAX - 1 : null, q = this.pied(k); if (a.g.position.distanceTo(q) > 0.05) { if (!a.enRoute || this.tire.distanceTo(q) > 0.02) { this.tire.copy(q); void a.va(q, 2.6).then(() => a.face(V(q.x + (k === null ? 2 : 0.3), 0, 6))); } } a.passe(k === null ? "maillet" : "arme"); this.arme = k === null ? 0 : 1; }
    const but = this.regard ?? (w.annonce && at !== null && at < MAX ? V(0.4, this.marches[at + 1]!, 0.2) : V(Math.sin(t * 0.4) * 1.5, 1.5, 7)); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? V(x.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.4, 8) : i === me || this.regard ? but : V(Math.sin(t * 0.33 + i * 2) * 1.5, 1.6, 4), e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t); if (this.lot.visible && this.moi) { const a = this.moi, z = a.bassin.rotation.z; this.lot.position.copy(a.g.position).add(V(Math.sin(t * 2.6) * 0.03, 0.43 + Math.abs(Math.sin(t * 2.6)) * 0.02, 0.33)); this.lot.rotation.set(-0.06, a.g.rotation.y, z + Math.sin(t * 2.6) * 0.07); }
  }

  // ───── récit ─────
  protected override async arrive() { const L = this.large; this.tous("maillet", "calme"); await this.plan({ p: V(1.3, 3.9, 3.3), c: V(0, 3.5, -0.3), f: L ? 40 : 52 }, { p: V(0.9, 2.2, 4.6), c: V(0, 2.0, 0) }, 1300, doux); this.o.sound("couronne"); await this.va(this.vueDe(), 1300, doux); }
  protected override apres() { this.recit = false; this.regard = null; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, w = this.w, w1 = next.world as Vue, dernier = w.donne === w.donnes && !w.annonce && w.tour === w.taille; this.recit = true;
    if (w.annonce) await this.annonces(ev); else { const mien = ev.find((e) => e.s === me && e.k === "reussi"), rate = ev.find((e) => e.s === me && e.k === "rate"); if (mien) await this.monCoup(mien, ev.find((e) => e.s === me && (e.k === "tenu" || e.k === "depasse"))); else if (rate) await this.monRate(); if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2, 1)); await this.an.attend(800, true); } await this.lesAutres(ev); }
    const manque = ev.filter((e) => e.k === "manque"); if (manque.length && !dernier) await this.redescend(manque); if (dernier) await this.finale(w1);
  }
  /** Chacun accroche sa cloche ; les jetons sonnent sur le guéridon. */
  private async annonces(ev: Fait[]) {
    const me = this.m.me, l = ev.filter((e) => e.k === "annonce"), mien = l.find((e) => e.s === me), p = this.mien; this.conduit(); if (mien && p) { const a = this.moi, q = this.crochet(p, mien.n!); this.regard = q; w_(this.w, me!, mien.n!, mien.t!); void this.va(this.large ? { p: V(0.9, 2.1, 5.6), c: V(0.1, 1.9, 0), f: 44 } : { p: V(0.5, 2.2, 6.4), c: V(0.05, 1.85, 0), f: 60 }, 600); this.o.sound("pose"); p.sonne = 0.7; this.eclats(q, 14, 1.8, T.or); this.dis("annonce", q.clone().add(V(0, 0.55, 0.2)), mien.n, mien.s); a?.passe("ordonne"); if (a) a.humeur = "joie"; await this.an.attend(620, true); this.o.sound("piece"); }
    const eux = l.filter((e) => e.s !== me && this.pistes.get(e.s!)?.mat.visible); if (eux.length) { void this.va(this.plein(), 620); await Promise.all(eux.map(async (e, k) => { await this.an.attend(160 + k * 150); const q = this.pistes.get(e.s!)!; w_(this.w, e.s!, e.n!, e.t!); q.sonne = 0.6; this.o.sound("pose"); this.eclats(this.crochet(q, e.n!), 7, 1.2, T.or); this.gens.get(e.s!)?.passe("ordonne"); })); } await this.an.attend(560, true);
  }
  private plein(): Camera { return this.large ? { p: V(0, 2.4, 8.6), c: V(0, 2, 0), f: this.champ(3.6, 2.3, 8.6) } : { p: V(0, 2.5, 8.6), c: V(0, 1.85, 0), f: this.champ(1.6, 2.7, 8.6, 30, 64) }; }
  private serre(): Camera { return this.large ? { p: V(1.5, 1.35, 5.1), c: V(0, 1.35, 0.3), f: 46 } : { p: V(0.85, 1.3, 5.4), c: V(0, 1.4, 0.3), f: this.champ(1.25, 2.0, 5.2, 30, 66) }; }
  /** Le maillet tombe, le tampon s'écrase, et le palet file d'un palier. */
  private async monCoup(e: Fait, cloche: Fait | undefined) {
    const p = this.mien, a = this.moi; if (!p || !a) return; const t = this.choix.t ?? 1, q = V((t - 1) * PAS_X, 0.3, AVANT), n = Math.min(this.w.taille, e.n!), y0 = this.marches[n - 1]!, y1 = this.marches[n]!, j = this.w.joueurs[p.i]!, sonne = j.dit !== null && n >= j.dit; this.regard = q; this.conduit(); if (a.g.position.distanceTo(this.pied(t)) > 0.06) a.place(this.pied(t), 0.05); a.passe("arme"); a.humeur = "calme"; void this.va(this.serre(), 380); await this.an.attend(330, true);
    a.passe("abat"); this.o.sound("saut"); await this.an.attend(150, true); this.o.sound("bois"); this.frappe(q, 0.6); this.secoue(0.55); this.an.ralentit(0.25, 190); this.fumee(q.clone().add(V(0, -0.1, 0.1)), 6, T.poudre, 0.6); this.eclats(q, 20, 3, ACIER); this.onde(q, T.or, 4, 0.5); void this.ecrase(t); this.foule?.acclame(1.4); await this.an.attend(150, true);
    this.regard = p.palet.position; void this.va(this.large ? { p: V(0.9, 2.0, 5.2), c: V(0, 0.06 + y1, 0), f: 44 } : { p: V(0.5, 2.1, 5.6), c: V(0.02, 0.1 + y1 * 0.9, 0), f: 54 }, 620, sort); this.o.sound("glisse"); const haut = sonne ? y1 : y1 + 0.2; await this.an.joue(560, (k) => { p.h = MathUtils.lerp(y0, haut, k); if (Math.random() < 0.5) this.eclats(p.palet.position.clone().add(V(0, -0.15, 0.1)), 1, 0.5, T.or); }, sort); a.humeur = "joie"; a.passe("fier");
    if (sonne && cloche) { const c = this.crochet(p, j.dit!); p.sonne = 1.4; this.o.sound("couronne"); this.o.sound("juste"); this.lumiere(c, 6, T.or); this.frappe(c, 0.45); this.eclats(c, 34, 3.4, T.or); this.onde(c, T.or, 5, 0.7); this.dis(cloche.k === "tenu" ? "cloche" : "deplus", c.clone().add(V(-0.3, 0.45, 0.3)), cloche.n, cloche.s); this.foule?.acclame(3); a.passe(a.fete); await this.pluie(Math.min(12, 3 + cloche.n! / 2)); await this.an.attend(760, true); }
    else { void this.an.joue(260, (k) => { p.h = MathUtils.lerp(haut, y1, k); }, entre).then(() => { p.choc = 0.5; this.o.sound("pose"); }); this.o.sound("juste"); this.dis("monte", V(0.1, 0.5 + y1, 0.4), n, e.s); await this.an.attend(820, true); }
  }
  /** Des jetons jaillissent de la cloche et retombent autour de l'élève. */
  private async pluie(n: number) { const l = this.jetons.slice(0, Math.ceil(n)), R = this.rnd, c = this.crochet(this.mien!, 1), d = l.map(() => V(R(-1.1, 1.1), R(1.2, 2.3), R(0.9, 1.9))); const y = this.mien!.cloche.position.y; void c; l.forEach((x) => { x.visible = true; x.scale.setScalar(1.2); }); await this.an.joue(1050, (k) => l.forEach((x, i) => { const v = d[i]!, h = y + v.y * k * 1.6 - 5.2 * k * k * (y / 3 + 0.35); x.position.set(0.4 + v.x * k * 1.3, Math.max(0.09, h), 0.1 + v.z * k); x.rotation.set(h > 0.1 ? k * 14 + i : 0, i, h > 0.1 ? k * 9 : 0); }), droit); this.o.sound("piece"); }
  private async ecrase(t: number) { const x = this.tampons[t]!; await this.an.joue(420, (k) => { const u = Math.exp(-k * 5) * Math.cos(k * 16); x.scale.set(1 + u * 0.14, 1 - u * 0.42, 1 + u * 0.14); }, droit); }
  /** Raté : le maillet glisse du manche et tombe à côté. Le palet n'a pas bougé. */
  private async monRate() {
    const a = this.moi, p = this.mien, t = this.choix.t ?? 1; if (!a || !p) return; this.regard = V((t - 1) * PAS_X + 0.4, 0.2, AVANT); this.conduit(); void this.va(this.serre(), 420); a.passe("arme"); await this.an.attend(360, true); const m = p.maillet, d = new Vector3(); m.getWorldPosition(d); const q = m.getWorldQuaternion(m.quaternion.clone()); this.s.attach(m); a.passe("oups"); a.humeur = "moue"; this.o.sound("faux"); this.dis("rate", V(0, 1.9, 1)); const z = V((t - 1) * PAS_X + 0.46, 0.2, AVANT + 0.1);
    await this.an.joue(520, (k) => { m.position.lerpVectors(d, z, k); m.position.y += Math.sin(k * Math.PI) * 0.35; m.quaternion.copy(q); m.rotateX(k * 1.4); m.rotateZ(k * 2.2); }, droit); this.o.sound("bois"); this.fumee(z, 3, T.poudre, 0.35); await this.an.joue(300, (k) => { m.position.y = z.y + Math.sin(k * Math.PI) * 0.1 - k * 0.06; }, droit); await this.an.attend(520, true);
  }
  /** Les autres frappent ensemble, sur un plan large. */
  private async lesAutres(ev: Fait[]) {
    const me = this.m.me, ok = ev.filter((e) => e.k === "reussi" && e.s !== me && this.pistes.get(e.s!)?.mat.visible), ko = ev.filter((e) => e.k === "rate" && e.s !== me); for (const e of ko) { const a = this.gens.get(e.s!); if (a?.g.visible) { a.passe("oups"); a.humeur = "moue"; } } if (!ok.length) { if (ko.length) await this.an.attend(260, true); return; }
    this.regard = null; this.conduit(); void this.va(this.plein(), 620); await this.an.attend(260, true); await Promise.all(ok.map(async (e, k) => { const p = this.pistes.get(e.s!)!, a = this.gens.get(e.s!)!, n = Math.min(this.w.taille, e.n!), y1 = this.marches[n]!, y0 = p.h, c = ev.find((x) => x.s === e.s && (x.k === "tenu" || x.k === "depasse")); await this.an.attend(k * 170); a.passe("abat"); await this.an.attend(150); this.o.sound("bois"); this.fumee(a.g.position.clone().add(V(0, 0.1, 0.7)), 3, T.poudre, 0.4); await this.an.joue(440, (q) => { p.h = MathUtils.lerp(y0, y1, q); }, sort); a.humeur = "joie"; a.passe(a.fete); if (c) { p.sonne = 1; this.o.sound("couronne"); const q = this.crochet(p, n); this.eclats(q, 12, 2, T.or); this.onde(q, T.or, 3, 0.5); } })); await this.an.attend(560, true);
  }
  /** La donne finit sous la cloche : le palet redescend, la cloche revient. Rien n'est perdu de plus. */
  private async redescend(l: Fait[]) { const me = this.m.me, mien = l.find((e) => e.s === me), p = this.mien; if (!mien || !p) return; this.conduit(); this.regard = p.cloche.position; void this.va(this.plein(), 500); this.dis("manquee", V(0, 2.2, 0.8)); this.o.sound("glisse"); const y = p.h; await this.an.joue(700, (k) => { p.h = MathUtils.lerp(y, this.marches[0]!, k); }, entre); this.o.sound("pose"); await this.an.attend(260, true); }
  private juge(w: Vue) { const me = this.m.me, top = Math.max(...w.joueurs.map((j) => j.pts)); this.gagne = me !== null && top > 0 && w.joueurs[me]!.pts === top; this.perdu = !this.gagne; }
  private async finale(w: Vue) {
    this.juge(w); this.regard = null; this.conduit(); const top = Math.max(...w.joueurs.map((j) => j.pts)); for (const p of this.pistes.values()) p.maillet.visible = false; this.ph = "fin"; const vue = this.vueDe(); this.ph = "recit"; for (const x of this.jetons) x.visible = false; for (const x of this.tampons) x.visible = false; this.table.visible = false;
    if (this.gagne) { this.o.sound("victoire"); const a = this.moi!; if (!this.o.reduced) { a.passe("bravo"); void a.va(V(0, 0.06, 1.05), 2.4).then(() => { a.face(V(0, 0, 9)); a.passe("serre"); this.lot.visible = true; }); } else a.place(V(0, 0.06, 1.05), 0); void this.confettis(PAPIERS, V(0, 0, 0.5), 2.6); await this.va(vue, 850); await this.fete([V(0.84, 0.06, 0.95), V(-0.84, 0.06, 0.95), V(1.6, 0.06, 0.7), V(-1.6, 0.06, 0.7)], 1500, { couronne: false, moi: "serre" }); this.lot.visible = true; }
    else { this.o.sound("defaite"); const g = [...this.pistes.keys()].find((i) => i !== this.m.me && w.joueurs[i]!.pts === top && top > 0), a = this.moi; if (g !== undefined) { const b = this.gens.get(g)!; b.place(V(0.45, 0.06, 1.0), 0); b.passe(b.fete); b.humeur = "joie"; } if (a) { a.place(V(g === undefined ? 0 : -0.5, 0.06, 1.05), 0.2); a.passe("salut"); a.humeur = "calme"; } await this.va(vue, 850); await this.an.attend(700, true); } this.ph = "fin";
  }
}
/** Pendant le récit, l'annonce vient d'être dite : la cloche et les jetons la montrent tout de suite. */
function w_(w: Vue, i: number, dit: number, mise: number) { const j = w.joueurs[i]!; j.dit = dit; j.mise = mise; }
