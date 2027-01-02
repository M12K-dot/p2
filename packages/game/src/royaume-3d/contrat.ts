import type { royaume } from "@p2/pedagogy/client";
import { Group, MathUtils, Mesh, Quaternion, Vector3 } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { Ressort, doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { CHANCELLERIE, GREFFIERS, REFLETS_CHANCELLERIE } from "./chancellerie";
import type { DitRoyaume } from "./types";

type Vue = royaume.ContratView; type Choix = { clause?: string; signe?: boolean; t?: number; dur?: boolean };
/** Cotes de l'atelier (`atelier/royaume/chancellerie.ts`) : pivot du fléau, demi-fléau, fond des plateaux, dessus du bureau. */
const PIVOT = 2.05, BRAS = 0.95, FOND = 0.74, BUREAU = 0.72, FLEAU = V(0, PIVOT, -0.95), TABLE = V(0, 0, 1.35), PAS = 0.78, MAX = 16;
/** Les deux lignes du contrat, puis la place du grand cachet, en bas à droite. */
const LIGNE = [V(0, 3.98, -2.34), V(0, 3.52, -2.34)], BAS = V(0.42, 3.0, -2.3), EN_BAS = V(-0.42, 3.0, -2.3);
/** Le bureau selon le moment : ce qu'on peut sceller, de gauche à droite. */
const surTable = (k: number, n: number) => V((k - (n - 1) / 2) * PAS, BUREAU + 0.012, TABLE.z + 0.04);

/**
 * Le Contrat, en volume. Tout se fait au sceau : on le garde appuyé sur la clause qu'on propose, sur le contrat qu'on signe,
 * puis sur le registre de la question. Réussie, des poids de laiton tombent sur mon plateau ; ratée, le sceau glisse et rien ne tombe.
 */
export class ContratScene extends CourScene {
  private fleau: Mesh; private plats: [Group, Group]; private poids: Mesh[][] = [[], []]; private tasDe: (k: number) => Mesh; private bureau: Mesh; private feuillets: Mesh[]; private registres: Mesh[]; private sceau: Mesh; private plume: Mesh; private cires: Mesh[]; private lignes: Mesh[]; private traits: Mesh[]; private grand: [Mesh, Mesh]; private penche = new Ressort(0, 26, 3.4); private recit = false; private gagne = false; private perdu = false; private regard: Vector3 | null = null; private presse = 0; private cible = V(); private q0 = new Quaternion();
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_CHANCELLERIE, 0xcdb9e6, 0.55); this.installe(packs.lieu, CHANCELLERIE); this.assemble(packs.fete, GREFFIERS); r.grade = { ...r.grade, exposition: 0.68, ombres: [0.015, 0, 0.045], lumieres: [1.02, 1, 0.97], vignette: 0.22, halo: 0.26 }; this.c.lisere.value.setRGB(0.86, 0.82, 1).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.36, 0.5, 0.66); this.c.r1c.value.setRGB(0.5, 0.4, 0.3);
    const G = packs.jeu.geo, fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}) => { const x = this.piece(G[k]!, this.mat, { reflet: false, ...q }); this.s.add(x); return x; };
    const c = P("colonne", { mobile: false }); c.position.set(0, 0, FLEAU.z); this.fleau = P("fleau"); this.fleau.position.copy(FLEAU); this.plats = [0, 1].map((k) => { const g = new Group(), x = this.piece(G[`plateau-${k}`]!, this.mat, { reflet: false }); g.add(x); this.s.add(g); return g; }) as [Group, Group]; this.tasDe = (k) => { const x = this.piece(G.poids!, this.mat, { reflet: false, ombre: fin }); this.plats[k]!.add(x); return x; };
    this.bureau = P("bureau", { mobile: false }); this.bureau.position.copy(TABLE); this.feuillets = [0, 1, 2].map(() => P("feuillet")); this.registres = [0, 1, 2].map((k) => P(`registre-${k}`)); this.sceau = P("sceau"); this.plume = P("plume", { ombre: fin }); this.lignes = [0, 1].map((k) => P(`ligne-${k}`, { ombre: false })); this.cires = [0, 1].map((k) => P(`cire-${k}`, { ombre: false })); this.traits = [0, 1].map(() => P("trait", { ombre: false })); this.grand = [P("cire-0", { ombre: false }), P("cire-1", { ombre: false })]; for (const x of [...this.lignes, ...this.cires, ...this.traits, ...this.grand]) x.visible = false; this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as Choix; }
  /** Mon côté du contrat, 0 ou 1, et le plateau de chacun : le mien est toujours à gauche. */
  private get cote() { return this.w.mine ?? 0; }
  private duCote(i: number | undefined) { return i === this.w.moi ? 0 : 1; }
  private get n() { return this.w.phase === "signer" ? 2 : 3; }

  protected pose() {
    const w = this.w, L = this.large, fin = this.ph === "fin", a = this.enfant(w.moi), b = w.lui === null ? null : this.enfant(w.lui); for (const [i, x] of this.gens) x.g.visible = i === w.moi || i === w.lui; if (!fin) { a.place(V(L ? -1.5 : -0.92, 0, 0.12), 0.34); a.passe("mains"); a.humeur = "calme"; if (b) { b.place(V(L ? 1.5 : 0.92, 0, 0.12), -0.34); b.passe("droit"); b.humeur = "calme"; } }
    this.pese(w.pts[w.moi] ?? 0, 0); this.pese(w.lui === null ? 0 : w.pts[w.lui] ?? 0, 1);
    for (const x of [...this.traits, ...this.cires, ...this.lignes]) x.visible = false; w.clauses.forEach((x, k) => this.ecrit(k, x.de, x.rayee)); const signe = w.phase === "duel"; this.grand.forEach((x, k) => { x.visible = signe && (k === 0 || w.lui !== null); x.position.copy(k ? BAS : EN_BAS); x.scale.setScalar(1.45); });
    this.feuillets.forEach((x, k) => { x.visible = !fin && (w.phase === "proposer" ? k < w.offres.length : w.phase === "signer" && k < 2); x.position.copy(surTable(k, this.n)); x.scale.setScalar(w.phase === "signer" ? 1.25 : 1.12); x.rotation.set(0, ((k * 37) % 5) * 0.03 - 0.06, 0); }); this.registres.forEach((x, k) => { x.visible = !fin && w.phase === "duel"; x.position.copy(surTable(k, 3)); x.scale.setScalar(1.08); x.rotation.set(0, 0, 0); });
    this.sceau.visible = !fin || this.gagne; this.plume.visible = !fin && w.phase === "signer" && w.ratures > 0; this.sceau.scale.setScalar(1.15); this.bureau.visible = !fin || this.gagne;
  }
  /** Une ligne du contrat, avec son cachet, et son trait rouge si elle est rayée. */
  private ecrit(k: number, de: 0 | 1, rayee: boolean) { const p = LIGNE[k]; if (!p) return; const l = this.lignes[de]!, c = this.cires[de]!, t = this.traits[k]!; l.visible = c.visible = true; l.position.copy(p); l.rotation.set(0, 0, k ? 0.012 : -0.014); l.scale.setScalar(1); c.position.copy(p).add(V(0.56, -0.02, 0.03)); c.scale.setScalar(1); t.visible = rayee; t.position.copy(p).add(V(0, 0, 0.05)); t.scale.setScalar(1); }
  /** Autant de poids que de points, en deux couches, tant qu'il y a de la place. */
  private pese(n: number, k: number) { const l = this.poids[k]!, v = Math.min(MAX, n); while (l.length < v) l.push(this.tasDe(k)); l.forEach((x, i) => { x.visible = i < v; x.scale.setScalar(1.45); x.position.copy(this.lieuPoids(i)); x.rotation.set(0, i, 0); }); }
  private lieuPoids(i: number) { const e = i < 7 ? 0 : i < 13 ? 1 : 2, j = e === 0 ? i : e === 1 ? i - 7 : i - 13, n = e === 0 ? 7 : e === 1 ? 6 : 3, c = e === 0 && j === 6, a = (j / (e === 0 ? 6 : n)) * Math.PI * 2 + e * 0.5; return V(c ? 0 : Math.sin(a) * (0.2 - e * 0.05), -FOND + 0.005 + e * 0.185, c ? 0 : Math.cos(a) * (0.2 - e * 0.05)); }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const c = (pick ?? {}) as Choix; if (typeof c.clause === "string") { const k = this.w.offres.indexOf(c.clause as Vue["offres"][number]); return k < 0 ? null : k; } return typeof c.signe === "boolean" ? (c.signe ? 3 : 4) : typeof c.t === "number" ? c.t : null; }
  /** Où l'on appuie pour le point `k` de la page. */
  private lieu_(k: number) { return k < 3 ? surTable(k, 3).add(V(k === 1 || this.w.phase === "duel" ? 0 : 0, this.w.phase === "duel" ? 0.15 : 0.016, 0)) : surTable(k - 3, 2).add(V(0, 0.016, 0)); }
  /** Dans l'ordre de la page : trois clauses ou trois registres, signer, rayer, puis les deux noms. */
  places(): Place[] {
    const w = this.w, c = this.ph === "choix", vide = { x: 0, y: 0, r: 1, vu: false, source: true }, l: Place[] = [0, 1, 2].map((k) => (w.phase !== "signer" && (w.phase === "duel" || k < w.offres.length) ? this.placeDe(this.lieu_(k), 0.27, c) : vide)); for (const k of [3, 4]) l.push(w.phase === "signer" ? this.placeDe(this.lieu_(k), 0.3, c) : vide);
    for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible ? this.placeDe(a.g.position.clone().add(V(0, 1.72, 0)), 0.1, true, true) : vide); } return l;
  }
  protected override change(p: Phase) { if (p === "fin" && !this.gagne && !this.perdu) { this.juge(this.w); this.pose(); } }

  // ───── caméra : de face, du bureau au parchemin ─────
  protected vueDe(): Camera {
    const L = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.4; if (this.gagne) return L ? { p: V(q - 0.3, 1.5, 7.4), c: V(-0.3, 1.75, 0), f: this.champ(2.9, 2.05, 6.6) } : { p: V(q * 0.7, 1.35, 7), c: V(0, 1.62, 0), f: this.champ(1.4, 2.05, 6.2) }; return L ? { p: V(q, 1.7, 6.6), c: V(0, 1.55, 0), f: this.champ(2.5, 1.75, 6.2) } : { p: V(q * 0.7, 1.7, 6.5), c: V(0, 1.6, 0), f: this.champ(1.2, 2.05, 6.1) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return L ? { p: V(0.4, 2.1, 5.6), c: V(0.1, 1.85, -0.8), f: this.champ(1.9, 1.75, 5.9) } : { p: V(0.15, 2.2, 6.0), c: V(0, 2.1, -0.8), f: this.champ(1.35, 2.2, 6.6, 30, 66) };
    return L ? { p: V(-0.62, 2.75 - k * 0.12, 7.0 - k * 0.45), c: V(-0.62, 2.02, -0.4), f: this.champ(3.1, 2.42, 7.3, 24, 58) } : { p: V(0, 2.9 - k * 0.12, 6.9 - k * 0.45), c: V(0, 1.78, -0.4), f: this.champ(1.42, 2.9, 7.3, 30, 66) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), w = this.w, v = this.viseur, at = this.accroche, jeu = this.ph === "choix" || this.ph === "question" || this.ph === "attente"; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    // la balance penche vers qui mène, et ses plateaux restent d'aplomb
    const u = w.pts[w.moi] ?? 0, z = w.lui === null ? 0 : w.pts[w.lui] ?? 0; const a0 = this.penche.avance(dt, MathUtils.clamp((u - z) * 0.035, -0.26, 0.26)) + b * Math.sin(t * 0.9) * 0.008; this.fleau.rotation.z = a0; this.plats.forEach((g, k) => { const s = k ? 1 : -1; g.position.set(FLEAU.x + s * BRAS * Math.cos(a0), FLEAU.y + s * BRAS * Math.sin(a0) - 0.05, FLEAU.z); g.rotation.z = b * Math.sin(t * 1.3 + k * 2) * 0.02 - this.penche.v * 0.05; });
    if (!this.recit && jeu) {
      // le sceau flotte au-dessus de ce qu'on vise, et descend à mesure qu'on appuie
      const f = v && at !== null ? v.force : 0; this.presse += (f - this.presse) * e(20); const plume = at === 4, q = at === null || plume ? V(this.w.phase === "signer" ? 0 : -PAS / 2, BUREAU + 0.01, TABLE.z + 0.27) : this.lieu_(at).add(V(0, (w.phase === "duel" ? 0.14 : 0.3) * (1 - this.presse) + (this.ph === "choix" ? b * Math.sin(t * 2.4) * 0.018 : 0), 0)); this.cible.copy(q); this.sceau.position.lerp(q, e(13)); const c = at === null || plume ? 0 : 1 - this.presse; this.sceau.rotation.set(0.1 * c, 0, -0.12 * c + (at === null ? 0 : b * Math.sin(t * 1.7) * 0.03 * c));
      if (this.plume.visible) { const r = plume ? this.lieu_(4).add(V(0.1 * Math.sin(t * 9) * this.presse, 0.3 * (1 - this.presse), 0.04)) : surTable(1, 2).add(V(0.18, 0.02, -0.06)); this.plume.position.lerp(r, e(13)); this.plume.rotation.set(0, 0, plume ? 0.1 * Math.sin(t * 9) * this.presse : -0.5); }
      const l = w.phase === "duel" ? this.registres : this.feuillets; l.forEach((x, k) => { const moi = w.phase === "signer" ? at === k + 3 : at === k, o = (w.phase === "duel" ? 1.08 : w.phase === "signer" ? 1.25 : 1.12) * (moi ? 1.07 : 1); x.scale.setScalar(x.scale.x + (o - x.scale.x) * e(9)); });
    }
    const but = this.regard ?? (at !== null && this.ph === "choix" ? this.cible : V(Math.sin(t * 0.4) * 1.2, 1.5, 6)); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? V(x.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.4, 8) : i === this.m.me || this.regard ? but : V(-0.5 + Math.sin(t * 0.33) * 0.8, 1.3, 2.5), e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t); const moi = this.gens.get(w.moi); if (moi?.posture === "triomphe") { const h = moi.mains[1]; h.updateWorldMatrix(true, false); h.getWorldPosition(this.sceau.position); this.sceau.position.y -= 0.03; this.sceau.rotation.set(0.05, t * 0.5, -0.1 + moi.bassin.rotation.z); this.sceau.scale.setScalar(1.25); }
  }

  // ───── récit ─────
  protected override async arrive() { const L = this.large; this.tous("salut", "calme"); await this.plan({ p: V(0.4, 3.9, 1.6), c: V(0, 3.6, -2.4), f: L ? 40 : 52 }, { p: V(0.1, 3.3, 3.2), c: V(0, 2.7, -1.6) }, 1300, doux); this.o.sound("carte"); await this.va(this.vueDe(), 1300, doux); }
  protected override apres() { this.recit = false; this.regard = null; this.presse = 0; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, w = this.w, w1 = next.world as Vue, aNous = (e: Fait) => e.s === w.moi || e.s === w.lui, dernier = w.phase === "duel" && w.acte === w.actes && w.duel === w.duels; this.recit = true;
    for (const e of ev.filter((x) => x.k === "clause" && aNous(x))) await this.propose(e); const raye = ev.filter((e) => e.k === "rature" && aNous(e)); for (const e of raye) await this.rature(e); if (w.phase === "signer" && ev.some((e) => e.k === "signe")) await this.signe();
    if (w.phase === "duel") { const mien = ev.find((e) => e.k === "marque" && e.s === me), rate = ev.find((e) => e.k === "rate" && e.s === me), lui = ev.find((e) => e.k === "marque" && e.s === w.lui), luiRate = ev.find((e) => e.k === "rate" && e.s === w.lui); if (mien) await this.scelle(mien); else if (rate) await this.monRate(); if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2, 1)); await this.an.attend(700, true); } const b = w.lui === null ? undefined : this.gens.get(w.lui); if (lui) await this.depose(lui, 1); else if (luiRate && b) { b.passe("oups"); b.humeur = "moue"; await this.an.attend(300, true); } }
    if (dernier) await this.finale(w1);
  }
  private enHaut(): Camera { return this.large ? { p: V(0.5, 3.0, 3.6), c: V(0, 3.1, -2.2), f: 44 } : { p: V(0.15, 2.7, 4.3), c: V(0, 2.55, -2.2), f: this.champ(1.28, 2.2, 6.5) }; }
  private deTable(): Camera { return this.large ? { p: V(0.9, 2.05, 4.3), c: V(0, 1.05, 0.6), f: 44 } : { p: V(0.45, 2.3, 4.9), c: V(0, 1.25, 0.5), f: this.champ(1.2, 1.9, 4.6, 30, 66) }; }
  /** Un feuillet scellé s'envole et devient une ligne du contrat. */
  private async propose(e: Fait) {
    const w = this.w, moi = e.s === w.moi, de = (moi ? this.cote : 1 - this.cote) as 0 | 1, k = this.lignes.filter((x) => x.visible).length, a = this.gens.get(e.s!), at = moi ? Math.max(0, w.offres.indexOf(e.x as Vue["offres"][number])) : 0, f = this.feuillets[at]!; this.conduit(); this.regard = f.position; if (moi) { void this.va(this.deTable(), 380); this.sceau.position.copy(this.lieu_(at)); this.sceau.rotation.set(0, 0, 0); this.o.sound("sceau"); this.frappe(f.position, 0.3); this.secoue(0.25); this.eclats(f.position.clone().add(V(0, 0.05, 0.1)), 12, 1.6, T.or); a?.passe("ordonne"); await this.an.attend(260, true); void this.an.joue(420, (q) => { this.sceau.position.y = BUREAU + 0.03 + 0.5 * q; }, sort); }
    else { a?.passe("ordonne"); f.visible = true; f.position.copy(a?.g.visible ? a.g.position : V(1, 0, 0)).add(V(-0.1, 1.15, 0.35)); } const z = LIGNE[k] ?? LIGNE[1]!, d = f.position.clone(), vol = lance(d, z.clone().add(V(0, 0, 0.1)), 0.5); void this.va(this.enHaut(), 820); this.o.sound("carte"); await this.an.joue(620, (q) => { vol(q, f.position); f.rotation.set(q * (Math.PI / 2 + Math.PI * 2), 0, q * 0.1); f.scale.setScalar(1.12 + q * 0.5); }, droit); f.visible = false; this.ecrit(k, de, false); const l = this.lignes[de]!, c = this.cires[de]!; c.visible = false; this.o.sound("pose"); this.eclats(z, 12, 1.6, T.or);
    await this.an.joue(260, (q) => { l.scale.set(0.3 + 0.7 * q, 1, 1); }, elan); c.visible = true; this.o.sound("sceau"); this.dis("propose", z.clone().add(V(0, 0.34, 0.1)), de, e.s); await this.an.joue(240, (q) => c.scale.setScalar(2.4 - 1.4 * q), entre); this.onde(c.position, de ? T.lagune : T.flamme, 3, 0.45); await this.an.attend(560, true); this.regard = null;
  }
  /** La plume traverse la ligne d'en face : un trait rouge, et la cire se fend. */
  private async rature(e: Fait) {
    const w = this.w, moi = e.s === w.moi, k = Math.max(0, w.clauses.findIndex((x) => x.c === e.x)), p = LIGNE[k] ?? LIGNE[0]!, t = this.traits[k]!, pl = this.plume, d = moi ? pl.position.clone() : this.tete(e.s, 1.2), c = this.cires[w.clauses[k]?.de ?? 0]!; this.conduit(); this.regard = p; this.gens.get(e.s!)?.passe("ordonne"); void this.va(this.enHaut(), 650); pl.visible = true; const f = lance(d, p.clone().add(V(-0.7, 0, 0.16)), 0.5); this.o.sound("saut"); await this.an.joue(560, (q) => { f(q, pl.position); pl.scale.setScalar(1 + q * 0.6); pl.rotation.set(0, 0, -0.5 + q * 0.5 + Math.sin(q * 6) * 0.2); }, droit);
    this.o.sound("encre"); t.visible = true; t.position.copy(p).add(V(0, 0, 0.05)); await this.an.joue(340, (q) => { pl.position.x = p.x - 0.7 + 1.4 * q; pl.position.y = p.y + Math.sin(q * 9) * 0.05; t.scale.set(Math.max(0.01, q), 1, 1); t.position.x = p.x - 0.7 * (1 - q); this.eclats(pl.position, 1, 0.8, T.rose); }, droit); this.secoue(0.3); this.frappe(p, 0.25); this.o.sound("sceau"); this.dis("raye", p.clone().add(V(0, 0.36, 0.1)), undefined, e.s); const y = c.position.y; void this.an.joue(700, (q) => { c.position.y = y - 2.6 * q * q; c.rotation.z = q * 3; c.scale.setScalar(1 - q * 0.5); }, droit).then(() => { c.visible = false; c.rotation.z = 0; }); await this.an.joue(420, (q) => { pl.position.y = p.y + q * 1.5; pl.position.x = p.x + 0.7 + q * 0.6; }, entre); pl.visible = false; pl.scale.setScalar(1); await this.an.attend(360, true); this.regard = null;
  }
  /** Les deux grands cachets tombent au bas du parchemin : le contrat vaut. */
  private async signe() {
    const w = this.w, s = this.sceau; this.conduit(); this.regard = V(0, 3, -2.2); void this.va(this.enHaut(), 600); const l = w.lui === null ? [0] : [0, 1]; for (const k of l) { const p = k ? BAS : EN_BAS, c = this.grand[k]!, d = s.position.clone(), f = lance(d, p.clone().add(V(0, 0, 0.3)), 0.4); await this.an.joue(k ? 300 : 460, (q) => { f(q, s.position); s.rotation.set(q * (Math.PI / 2), 0, 0); }, droit); await this.an.joue(130, (q) => { s.position.z = p.z + 0.3 - 0.26 * q; }, entre); c.visible = true; c.position.copy(p); c.scale.setScalar(1.45); this.o.sound("sceau"); this.frappe(p, 0.4); this.secoue(0.4); this.eclats(p.clone().add(V(0, 0, 0.1)), 18, 2.2, T.or); this.onde(p, T.or, 4, 0.5); await this.an.joue(160, (q) => { s.position.z = p.z + 0.04 + 0.3 * q; }, sort); } this.dis("signe", V(0, 3.45, -2)); this.foule?.acclame(1.6); this.tous("bravo", "joie"); await this.an.attend(760, true); this.regard = null;
  }
  /** Mon sceau s'abat sur le registre, la question est gagnée : mes poids tombent. */
  private async scelle(e: Fait) {
    const k = this.choix.t ?? 1, p = this.lieu_(k), s = this.sceau, x = this.registres[k]!, a = this.moi; this.conduit(); this.regard = p; void this.va(this.deTable(), 380); a?.passe("ordonne"); s.position.copy(p).add(V(0, 0.4, 0)); s.rotation.set(0, 0, 0); await this.an.joue(260, (q) => { s.position.y = p.y + 0.4 + 0.16 * q; }, sort); await this.an.joue(110, (q) => { s.position.y = p.y + 0.56 * (1 - q); }, entre); this.o.sound("sceau"); this.o.sound("juste"); this.frappe(p, 0.55); this.secoue(0.5); this.an.ralentit(0.3, 180); this.lumiere(p, 5, T.or); this.eclats(p.clone().add(V(0, 0.05, 0.1)), 26, 2.8, T.or); this.onde(p, T.or, 4, 0.55); void this.an.joue(380, (q) => { const u = Math.exp(-q * 5) * Math.cos(q * 15); x.scale.set(1.15 + u * 0.1, 1.15 - u * 0.4, 1.15 + u * 0.1); }, droit); await this.an.attend(230, true); void this.an.joue(420, (q) => { s.position.y = p.y + 0.5 * q; }, sort); await this.depose(e, 0);
  }
  /** `n` poids volent jusqu'au plateau ; la balance penche à chacun. */
  private async depose(e: Fait, k: 0 | 1) {
    const w = this.w, i = e.s!, a = this.gens.get(i), n = e.n ?? 1, avant = w.pts[i] ?? 0; this.conduit(); this.regard = this.plats[k]!.position; void this.va(this.large ? { p: V(k ? 0.9 : -0.9, 2.2, 4.1), c: V(k ? 0.35 : -0.35, 1.75, -0.9), f: 46 } : { p: V(k ? 0.3 : -0.3, 2.35, 5.3), c: V(k ? 0.1 : -0.1, 1.72, -0.5), f: this.champ(1.45, 2.1, 5.9, 30, 64) }, 520); const d = k ? this.tete(i, 1.2) : this.sceau.position.clone(), m = Math.min(6, n); this.o.sound("saut"); await this.an.attend(200, true);
    await Promise.all(Array.from({ length: m }, async (_, q) => { await this.an.attend(q * 110); const j = Math.min(MAX - 1, avant + q), g = this.plats[k]!, l = this.poids[k]!; while (l.length <= j) l.push(this.tasDe(k)); const x = l[j]!; x.visible = true; x.scale.setScalar(1.45); const z = this.lieuPoids(j), o = g.worldToLocal(d.clone()), f = lance(o, z, 0.55); await this.an.joue(420, (u) => { f(u, x.position); x.rotation.set(u * 9, q, 0); }, droit); x.position.copy(z); x.rotation.set(0, q, 0); this.o.sound("piece"); w.pts[i] = avant + Math.round(((q + 1) / m) * n); this.penche.v += k ? -0.5 : 0.5; this.eclats(g.position.clone().add(V(0, -0.6, 0.2)), 5, 1.4, T.or); }));
    w.pts[i] = avant + n; this.pese(w.pts[i]!, k); this.dis("poids", V(k ? 0.75 : -0.75, 2.35, -0.3), n, i); if (a) { a.passe(a.fete); a.humeur = "joie"; } if (!k) this.foule?.acclame(1.6); await this.an.attend(k ? 560 : 760, true); this.regard = null;
  }
  /** Raté : le sceau glisse sur la couverture, tourne sur lui-même et se couche. Rien ne bouge sur la balance. */
  private async monRate() {
    const k = this.choix.t ?? 1, p = this.lieu_(k), s = this.sceau, a = this.moi; this.conduit(); this.regard = p; void this.va(this.deTable(), 420); a?.passe("oups"); if (a) a.humeur = "moue"; this.o.sound("faux"); this.dis("rate", V(0, 1.8, 1)); s.position.copy(p).add(V(0, 0.02, 0)); s.rotation.set(0, 0, 0); this.q0.copy(s.quaternion); await this.an.joue(420, (q) => { s.position.x = p.x + q * 0.16; s.rotation.set(Math.sin(q * 11) * 0.3 * q, q * 3, Math.sin(q * 9 + 1) * 0.3 * q); }, droit); await this.an.joue(380, (q) => { s.position.y = p.y + 0.02 + Math.sin(q * Math.PI) * 0.06 + q * 0.07; s.rotation.set(0, 3, -q * 1.5); }, entre); this.o.sound("bois"); await this.an.attend(620, true); this.regard = null;
  }
  private juge(w: Vue) { const me = this.m.me, x = w.pts[w.moi] ?? 0, y = w.lui === null ? 0 : w.pts[w.lui] ?? 0; this.gagne = me !== null && x > 0 && (w.lui === null || x > y); this.perdu = !this.gagne; }
  private async finale(w: Vue) {
    this.juge(w); this.conduit(); this.regard = null; const x = w.pts[w.moi] ?? 0, y = w.lui === null ? 0 : w.pts[w.lui] ?? 0, a = this.gens.get(w.moi), b = w.lui === null ? undefined : this.gens.get(w.lui); for (const q of [...this.feuillets, ...this.registres, this.plume]) q.visible = false; this.sceau.visible = this.bureau.visible = this.gagne; this.ph = "fin"; const vue = this.vueDe(); this.ph = "recit";
    if (this.gagne && a) { this.o.sound("victoire"); void this.va(vue, 1100); if (!this.o.reduced) { a.passe("bravo"); await a.va(V(-0.15, 0, 0.72), 2.6); a.face(V(0, 0, 9), true); const de = a.g.position.clone(), f = lance(de, V(0, BUREAU, TABLE.z), 1.1); a.passe("rebond"); this.o.sound("saut"); await this.an.joue(420, (q) => { f(q, a.g.position); }, droit); this.o.sound("pose"); this.secoue(0.3); this.onde(V(0, BUREAU + 0.03, TABLE.z), T.or, 3, 0.5); } a.place(V(0, BUREAU, TABLE.z), 0); void this.confettis(PAPIERS, V(0, 0.5, 0.6), 2.6); await this.fete([V(1.02, 0, 0.75)], 1500, { couronne: false, moi: "triomphe", sol: 0 }); }
    else { this.o.sound("defaite"); a?.place(V(b ? -0.5 : 0, 0, 0.5), b ? 0.25 : 0); b?.place(V(0.42, 0, 0.45), b ? -0.1 : 0); this.tous("salut", "calme"); if (b && y > x) { b.passe(b.fete); b.humeur = "joie"; } await this.va(vue, 850); await this.an.attend(900, true); } this.ph = "fin";
  }
}
