import type { royaume } from "@p2/pedagogy/client";
import { MathUtils, Mesh, Quaternion, Vector3, type BufferGeometry } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { CHALANDS, PLACE, REFLETS_PLACE } from "./place";
import { ETALS } from "../royaume-des-regles/etals";
import type { DitRoyaume } from "./types";

type Vue = royaume.MarcheView; type Etal = Vue["etal"][number]["x"]; type Choix = { achat?: number | null; t?: number; dur?: boolean };
/** Cotes de l'étal (`atelier/royaume/marche.ts`) ; `TABLE` : la table de devant ; `TRINGLE` : où pendent les règles vendues. */
const GX = 0.5, LOTS = [V(-GX, 1.62, -0.5), V(GX, 1.62, -0.5), V(-GX, 0.99, -0.08), V(GX, 0.99, -0.08)], TABLE = V(0, 0.565, 1.14), TIRELIRE = 4, CAGEOTS = 5, PAS_C = 0.66, TRINGLE = V(0, 2.3, 0.37), R = 0.235, CAGES = [0, 1, 2].map((k) => V((k - 1) * PAS_C, 0.94, -0.08)), BOURSE = V(-0.36, 0.57, 1.14), COCHON = V(0.36, 0.57, 1.14), HOTE = V(0, 0.57, 1.18), POSES = [V(-1.06, 0, 1.2), V(1.08, 0, 1.15), V(-1.75, 0, -0.35), V(1.9, 0, -0.45)];

/**
 * Le Marché des règles, en volume. On prend un écu dans sa bourse et on le pose sur le médaillon d'une règle : elle s'accroche
 * au-dessus de l'étal et vaut pour tous. Puis on pose son panier devant un cageot ; réussi, il se remplit, raté, il se renverse, vide.
 */
export class MarcheScene extends CourScene {
  private etal: Mesh; private table: Mesh; private coussins: Mesh[]; private prix: Mesh[]; private G: Record<string, BufferGeometry>; private lots: (Mesh | null)[] = [null, null, null, null]; private lois: Mesh[] = []; private cages: Mesh[]; private panier: Mesh; private fruits: Mesh[] = []; private ecu: Mesh; private bourse: Mesh; private cochon: Mesh; private tas: Mesh; private volants: Mesh[] = []; private recit = false; private gagne = false; private perdu = false; private juste = false; private regard: Vector3 | null = null; private pluie = 0; private q0 = new Quaternion();
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_PLACE, 0xd9c9d6, 0.55); this.installe(packs.lieu, PLACE); this.assemble(packs.fete, CHALANDS); r.grade = { ...r.grade, exposition: 0.66, ombres: [0.01, 0.005, 0.04], lumieres: [1.02, 1, 0.97], vignette: 0.2, halo: 0.2 }; this.c.lisere.value.setRGB(0.95, 0.9, 1).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.4, 0.46, 0.6); this.c.r1c.value.setRGB(0.52, 0.42, 0.28);
    const G = (this.G = packs.jeu.geo), fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}) => this.neuf(k, { ombre: fin, ...q }); void G;
    this.etal = P("etal", { mobile: false, ombre: true }); this.table = P("table", { mobile: false, ombre: true }); this.table.position.set(TABLE.x, 0, TABLE.z); this.table.scale.x = 0.8; this.coussins = LOTS.map((p) => { const x = P("coussin", { mobile: false, ombre: false }); x.position.copy(p).add(V(0, -0.06, 0)); x.rotation.x = 0.18; return x; }); this.prix = LOTS.map((p) => { const x = P("prix-3", { ombre: false }); x.position.copy(p).add(V(0, -0.02, 0.26)); x.rotation.x = -0.12; return x; });
    this.cages = [0, 1, 2].map((k) => { const x = P(`cageot-${k}`, { ombre: false }); x.position.copy(CAGES[k]!); x.rotation.x = 0.2; return x; }); this.panier = P("panier"); this.ecu = P("ecu"); this.bourse = P("bourse"); this.cochon = P("tirelire"); this.tas = P("tas", { mobile: false }); this.tas.position.set(0, 0, 0.95); this.tas.visible = false; this.panier.position.copy(HOTE); this.ecu.position.copy(BOURSE); this.pose(); this.coupe();
  }
  private neuf(k: string, q: Parameters<CourScene["piece"]>[2] = {}) { const x = this.piece(this.G[k]!, this.mat, { reflet: false, ...q }); this.s.add(x); return x; }
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as Choix; }
  /** Place de la `k`-ième règle en vigueur, sous l'auvent. */
  private tringle(k: number, n: number) { return V((k - (n - 1) / 2) * Math.min(0.5, 2 / n), TRINGLE.y, TRINGLE.z); }

  protected pose() {
    const w = this.w, me = this.m.me, L = this.large, n = Math.min(L ? 4 : 2, this.r.r.agents), autres = this.m.seats.filter((s) => s.i !== me).map((s) => s.i), vus = [...(me === null ? [] : [me]), ...autres].slice(0, n), fin = this.ph === "fin"; for (const [i, a] of this.gens) a.g.visible = vus.includes(i);
    if (!fin) vus.forEach((i, k) => { const a = this.enfant(i); a.g.visible = true; if (!a.enRoute) a.place(POSES[k]!, POSES[k]!.x < 0 ? 0.3 : -0.3); a.passe(i === me ? "mains" : ["droit", "regarde", "mains"][k % 3]!); a.humeur = "calme"; });
    for (const x of this.lots) if (x) this.s.remove(x); this.lots = w.marche && !fin ? LOTS.map((p, k) => { const l = w.etal[k]; if (!l) return null; const x = this.neuf(`loi-${l.x}`, { ombre: this.r.r.niveau !== "legere" }); x.position.copy(p).add(V(0, R + 0.02, 0)); x.rotation.x = -0.1; return x; }) : [null, null, null, null];
    this.coussins.forEach((x, k) => { x.visible = w.marche && !fin && !!w.etal[k]; }); this.prix.forEach((x, k) => { const l = w.etal[k]; x.visible = w.marche && !fin && !!l; if (l) x.geometry = this.G[`prix-${MathUtils.clamp(l.prix, 1, 4)}`]!; });
    for (const x of this.lois) this.s.remove(x); this.lois = w.marche ? [] : w.lois.map((l, k) => { const x = this.neuf(`loi-${l.x}`, { ombre: false }); x.position.copy(this.tringle(k, w.lois.length)); return x; });
    for (const x of this.fruits) this.s.remove(x); this.fruits = []; for (const x of this.volants) this.s.remove(x); this.volants = []; this.cages.forEach((x) => { x.visible = !w.marche && !fin; }); this.table.visible = this.etal.visible = true; if (fin) this.table.visible = false; this.panier.visible = !w.marche && !fin; this.ecu.visible = this.bourse.visible = this.cochon.visible = !fin; this.ecu.visible &&= w.marche; this.ecu.scale.setScalar(1.35); this.panier.scale.setScalar(1.1); if (w.marche) { this.bourse.position.copy(BOURSE); this.cochon.position.copy(COCHON); } else { this.bourse.position.set(-0.62, 1.57, -0.5); this.cochon.position.set(0.62, 1.56, -0.5); } this.bourse.scale.setScalar(1.2); this.tas.visible = fin;
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const c = (pick ?? {}) as Choix; return "achat" in c ? (c.achat === null ? TIRELIRE : c.achat ?? null) : typeof c.t === "number" ? CAGEOTS + c.t : null; }
  /** Où se pose ce qu'on tient, pour le point `k`. */
  private lieu_(k: number) { return k < TIRELIRE ? LOTS[k]!.clone().add(V(0, 0.16, 0.3)) : k === TIRELIRE ? COCHON.clone().add(V(0, 0.46, 0)) : CAGES[k - CAGEOTS]!.clone().add(V(0, 0.02, 0.42)); }
  /** Dans l'ordre de la page : quatre règles, la tirelire, trois cageots, la bourse ou le panier, puis les noms. */
  places(): Place[] {
    const w = this.w, c = this.ph === "choix", vide = { x: 0, y: 0, r: 1, vu: false, source: true }, l: Place[] = LOTS.map((p, k) => (w.marche && w.etal[k] ? this.placeDe(p.clone().add(V(0, 0.2, 0.05)), 0.3, c) : vide)); l.push(w.marche ? this.placeDe(COCHON.clone().add(V(0, 0.2, 0)), 0.24, c) : vide); for (const p of CAGES) l.push(w.marche ? vide : this.placeDe(p.clone().add(V(0, 0.1, 0.05)), 0.32, c)); l.push(w.marche ? this.placeDe(BOURSE.clone().add(V(0, 0.16, 0)), 0.26, c, true) : this.placeDe(this.panier.position.clone().add(V(0, 0.15, 0)), 0.3, c, true));
    for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible ? this.placeDe(a.g.position.clone().add(V(0, 1.66, 0)), 0.1, true, true) : vide); } return l;
  }
  protected override change(p: Phase) { if (p === "fin" && !this.gagne && !this.perdu) { this.juge(this.w); this.pose(); this.podium(this.w, true); } }

  // ───── caméra : de face, de la table à l'auvent ─────
  protected vueDe(): Camera {
    const L = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.5; return L ? { p: V(q, 1.6, 6.9), c: V(0, 1.45, 0.6), f: this.champ(2.7, 1.85, 6.2) } : { p: V(q * 0.7, 1.45, 6.8), c: V(0, 1.5, 0.6), f: this.champ(1.35, 2.1, 6.2) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return L ? { p: V(0.5, 1.9, 5.1), c: V(0, 1.4, 0), f: this.champ(1.7, 1.6, 5.1) } : { p: V(0.2, 2.1, 5.7), c: V(0, 1.5, 0), f: this.champ(1.3, 2.5, 5.7, 30, 66) };
    return L ? { p: V(-0.5, 2.3 - k * 0.1, 6.5 - k * 0.3), c: V(-0.5, 1.52, 0), f: this.champ(2.7, 1.78, 6.4, 24, 56) } : { p: V(0, 2.4 - k * 0.1, 6.5 - k * 0.3), c: V(0, 1.34, 0), f: this.champ(1.42, 2.3, 6.2, 30, 64) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), w = this.w, v = this.viseur, at = this.accroche, me = this.m.me, jeu = this.ph === "choix" || this.ph === "question" || this.ph === "attente"; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    this.lots.forEach((x, k) => { if (!x || this.recit) return; const moi = at === k && jeu, cher = me !== null && w.etal[k]!.prix > w.ecus[me]!, s = (cher ? 0.84 : 1) * (moi ? 1.14 : 1); x.scale.setScalar(x.scale.x + (s - x.scale.x) * e(9)); x.rotation.y = b * Math.sin(t * 1.1 + k * 1.7) * 0.16 + (moi ? Math.sin(t * 3.2) * 0.25 * b : 0); x.position.y = LOTS[k]!.y + R * x.scale.x + 0.02 + (moi ? 0.05 : 0); });
    this.lois.forEach((x, k) => { if (x.userData.vol) return; const q = this.tringle(k, this.lois.length); x.position.lerp(q, e(8)); x.rotation.set(0, b * Math.sin(t * 0.8 + k) * 0.25, b * Math.sin(t * 1.3 + k * 2) * 0.05); }); this.cages.forEach((x, k) => { const s = at === CAGEOTS + k && jeu ? 1.08 : 1; x.scale.setScalar(x.scale.x + (s - x.scale.x) * e(9)); });
    if (!this.recit && jeu) {
      // l'écu, ou le panier, suit le doigt puis attend au-dessus de ce qu'on vise
      const o = w.marche ? this.ecu : this.panier, chez = w.marche ? BOURSE.clone().add(V(0, 0.34 + b * Math.sin(t * 2.3) * 0.02, 0.02)) : HOTE; let q = chez; if (at !== null && at !== CAGEOTS + 3) q = this.lieu_(at).add(V(0, b * Math.sin(t * 2.6) * 0.018, 0)); else if (v) q = this.aDistance(v.x, v.y, w.marche ? 5.6 : 5.4).add(V(0, w.marche ? 0 : -0.14, 0)); o.position.lerp(q, e(v ? 20 : 10)); if (w.marche) { o.rotation.set(Math.PI / 2 - 0.2, 0, 0); this.q0.setFromAxisAngle(V(0, 1, 0), t * 1.8 * b); o.quaternion.premultiply(this.q0); } else o.rotation.set(0, 0, v && at === null ? Math.sin(t * 6) * 0.08 * b : 0);
      const c = this.cochon, s = at === TIRELIRE ? 1.12 : 1; c.scale.setScalar(c.scale.x + (s - c.scale.x) * e(9)); c.rotation.y = -0.25 + b * Math.sin(t * 0.7) * 0.12;
    }
    const roi = this.ph === "fin" || this.pluie > 0 ? [...this.gens.values()].find((a) => a.posture === "pluie") : undefined; if (roi && b && (this.pluie -= dt) < 0) { this.pluie = 0.42; for (const m of roi.mains) { m.updateWorldMatrix(true, false); const p = m.getWorldPosition(V()); this.eclats(p, 4, 1.6, T.or); const x = this.neuf("ecu", { ombre: false }); x.scale.setScalar(0.8); x.position.copy(p); this.lache(x, V(this.rnd(-1, 1), this.rnd(2.2, 3.4), this.rnd(0, 0.9)), V(this.rnd(-9, 9), this.rnd(-9, 9), 3), { r: 0.05, vie: 1.7 }); } }
    const but = this.regard ?? (at !== null && jeu ? this.lieu_(at) : v ? (w.marche ? this.ecu : this.panier).position : V(Math.sin(t * 0.4) * 1.4, 1.4, 6)); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? V(x.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.4, 8) : i === me || this.regard ? but : V(Math.sin(t * 0.33 + i * 2) * 0.9, 1.3, 2.5), e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t);
  }

  // ───── récit ─────
  protected override async arrive() { const L = this.large; this.tous("salut", "calme"); await this.plan({ p: V(-2.2, 3.4, 2.6), c: V(0.6, 2.2, -3), f: L ? 44 : 58 }, { p: V(1.1, 1.8, 3.6), c: V(0, 1.55, -0.4) }, 1500, doux); this.o.sound("piece"); await this.va(this.vueDe(), 1200, doux); }
  protected override apres() { this.recit = false; this.regard = null; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const w = this.w, w1 = next.world as Vue, me = this.m.me; this.recit = true; if (w.marche) { await this.ventes(ev, w1); return; }
    const mien = ev.find((e) => e.k === "gagne" && e.s === me), rate = ev.some((e) => e.k === "rate" && e.s === me), t = this.choix.t ?? 1; if (mien) { this.juste = true; await this.remplit(t, mien, ev.filter((e) => e.k === "redevance" && e.s === me)); } else if (rate) await this.monRate(t); if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2, 1)); await this.an.attend(800, true); }
    const eux = ev.filter((e) => e.k === "gagne" && e.s !== me && this.gens.get(e.s!)?.g.visible); for (const e of ev) if (e.k === "rate" && e.s !== me) { const a = this.gens.get(e.s!); a?.passe("oups"); if (a) a.humeur = "moue"; } if (eux.length) { void this.va(this.plein(), 500); await Promise.all(eux.map(async (e, k) => { await this.an.attend(k * 140); const a = this.gens.get(e.s!)!; a.passe("bravo"); a.humeur = "joie"; await this.pieces(CAGES[e.t ?? 1]!.clone().add(V(0, 0.4, 0.2)), this.tete(e.s, 0.95).add(V(0, 0, 0.2)), Math.min(5, e.n ?? 1)); this.dis("gainLui", this.tete(e.s, 1.95), e.n, e.s); })); await this.an.attend(420, true); }
    if (w.manche === w.manches) await this.finale(w1);
  }
  private plein(): Camera { return this.large ? { p: V(0, 2.1, 6.7), c: V(0, 1.45, 0), f: this.champ(2.7, 1.8, 6.6) } : { p: V(0, 2.2, 6.9), c: V(0, 1.4, 0), f: this.champ(1.7, 2.2, 6.7) }; }
  /** `n` écus volent de `a` à `z`. */
  private async pieces(a: Vector3, z: Vector3, n: number, ms = 430) { await Promise.all(Array.from({ length: n }, async (_, k) => { await this.an.attend(k * 80); const x = this.neuf("ecu", { ombre: false }); this.volants.push(x); const d = z.clone().add(V(this.rnd(-0.05, 0.05), 0, this.rnd(-0.05, 0.05))), f = lance(a, d, 0.5); await this.an.joue(ms, (q) => { f(q, x.position); x.rotation.set(q * 12, k, q * 3); }, droit); x.visible = false; this.o.sound("piece"); this.eclats(d, 3, 1, T.or); })); }
  /** Une règle vendue quitte son coussin et s'accroche au-dessus de l'étal : elle vaut pour tous. */
  private async ventes(ev: Fait[], w1: Vue) {
    const w = this.w, me = this.m.me, L = this.large, c = this.choix, mien = c.achat === undefined ? undefined : c.achat, ventes = ev.filter((e) => e.k === "vendu"), dons = ev.filter((e) => e.k === "offert"), n = ventes.length + dons.length; this.conduit(); void w1;
    if (me !== null && mien !== undefined) { const k = mien === null ? TIRELIRE : mien, p = this.lieu_(k), a = this.moi; this.regard = p; void this.va(L ? { p: V(0.6, 1.7, 4.4), c: V(0, 1.3, 0), f: 44 } : { p: V(0.15, 1.9, 5.5), c: V(-0.15, 1.35, 0), f: this.champ(1.25, 1.8, 5.2, 30, 66) }, 420); a?.passe("ordonne"); const de = this.ecu.position.clone(), z = k === TIRELIRE ? COCHON.clone().add(V(0, 0.36, 0)) : LOTS[k]!.clone().add(V(0, 0.06, 0.26)); await this.an.joue(260, (q) => { this.ecu.position.lerpVectors(de, z, q); this.ecu.scale.setScalar(1.35 - (k === TIRELIRE ? 0.9 : 0.35) * q); }, entre); this.o.sound("piece"); this.eclats(z, 12, 1.6, T.or); if (k === TIRELIRE) { this.ecu.visible = false; void this.an.joue(420, (q) => { const u = Math.exp(-q * 4) * Math.cos(q * 16); this.cochon.scale.set(1 + u * 0.12, 1 - u * 0.16, 1 + u * 0.12); }, droit); } await this.an.attend(180, true); }
    let j = 0; if (n) void this.va(this.haut(), 620); for (const e of ventes) { const k = w.etal.findIndex((l) => l.x === e.x), x = this.lots[k] ?? null; if (k < 0) continue; if (x) this.lots[k] = null; const o = x ?? this.neuf(`loi-${e.x}`); this.prix[k]!.visible = false; if (e.s !== me) { const a = this.gens.get(e.s!); if (a?.g.visible) { a.passe("ordonne"); void this.pieces(this.tete(e.s, 1), LOTS[k]!.clone().add(V(0, 0.1, 0.2)), Math.min(3, e.n ?? 1), 320); await this.an.attend(260, true); } } await this.accroche_(o, j++, n, e); if (k === mien) this.ecu.visible = false; }
    for (const e of dons) { const o = this.neuf(`loi-${e.x}`, { ombre: false }); o.position.set(0, 3.6, 1.2); await this.accroche_(o, j++, n, e); } this.regard = null; if (!n) { await this.an.attend(420, true); } else await this.an.attend(360, true);
  }
  private haut(): Camera { return this.large ? { p: V(0.3, 2.0, 4.9), c: V(0, 1.75, 0), f: 46 } : { p: V(0.15, 2.0, 5.6), c: V(0, 1.72, 0), f: this.champ(1.22, 1.75, 5.5, 30, 66) }; }
  private async accroche_(x: Mesh, j: number, n: number, e: Fait) { const z = this.tringle(j, n), f = lance(x.position.clone(), z, 0.35); this.lois.push(x); x.userData.vol = true; this.regard = z; this.o.sound("carte"); await this.an.joue(520, (q) => { f(q, x.position); x.position.z += Math.sin(q * Math.PI) * 0.5; x.rotation.set(0, q * Math.PI * 4, 0); x.scale.setScalar(1 + Math.sin(q * Math.PI) * 0.35); }, sort); x.userData.vol = false; this.o.sound("sceau"); this.onde(z, T.or, 3, 0.45); this.eclats(z, 14, 1.8, T.or); this.dis("vendue", V(0, 1.62, 0.9), ETALS.indexOf(e.x as Etal), e.k === "offert" ? undefined : e.s); await this.an.attend(n > 2 ? 420 : 620, true); }
  /** Réussi : les fruits sautent dans mon panier, puis les écus dans ma bourse. */
  private async remplit(t: number, e: Fait, parts: Fait[]) {
    const p = this.panier, z = this.lieu_(CAGEOTS + t), c = CAGES[t]!, a = this.moi, L = this.large; this.conduit(); this.regard = z; void this.va(L ? { p: V(z.x * 0.5 + 0.5, 1.75, 4.4), c: V(z.x * 0.4 - 0.25, 1.2, 0.1), f: 46 } : { p: V(z.x * 0.3 + 0.1, 1.8, 5.2), c: V(z.x * 0.3 - 0.2, 1.3, 0.3), f: this.champ(1.16, 1.75, 4.8, 30, 66) }, 420); const de = p.position.clone(); await this.an.joue(200, (q) => p.position.lerpVectors(de, z, q), sort); this.o.sound("juste"); const n = 6, arr = V(0, 0.14, 0);
    await Promise.all(Array.from({ length: n }, async (_, k) => { await this.an.attend(k * 95); const x = this.neuf(`fruit-${t}`, { ombre: false }); this.fruits.push(x); const u = V(Math.cos(k * 2.4) * 0.09 * (k ? 1 : 0), 0.14 + k * 0.022, Math.sin(k * 2.4) * 0.07 * (k ? 1 : 0)), d = c.clone().add(V((k % 3 - 1) * 0.14, 0.2, 0)), f = lance(d, p.position.clone().add(u), 0.55); await this.an.joue(380, (q) => { f(q, x.position); x.rotation.set(q * 7, 0, k); }, droit); this.o.sound("graine"); void this.an.joue(160, (q) => { const s = 1.1 + Math.sin(q * Math.PI) * 0.06; p.scale.set(s, 2.2 - s, s); }, droit); })); void arr;
    this.frappe(p.position, 0.4); this.secoue(0.3); this.lumiere(p.position.clone().add(V(0, 0.3, 0)), 4, T.or); this.eclats(p.position.clone().add(V(0, 0.25, 0)), 24, 2.4, T.or); this.onde(p.position, T.or, 3.4, 0.5); if (a) { a.passe(a.fete); a.humeur = "joie"; } this.foule?.acclame(1.8); this.dis("gain", V(z.x * 0.4, 2.1, 0.8), e.n, e.s); await this.an.attend(260, true); await this.pieces(p.position.clone().add(V(0, 0.3, 0)), this.bourse.position.clone().add(V(0, 0.28, 0)), Math.min(8, e.n ?? 1), 460);
    if (parts.length) { const s = parts.reduce((x, y) => x + (y.n ?? 1), 0); this.dis("redevance", V(-0.2, 2.25, 0.8), s, this.m.me!); this.o.sound("couronne"); await this.pieces(TRINGLE.clone(), this.bourse.position.clone().add(V(0, 0.28, 0)), Math.min(5, s), 420); await this.an.attend(260, true); } this.regard = null; await this.an.attend(260, true);
  }
  /** Raté : le panier glisse du bord et se couche, vide. Aucun fruit ne bouge, aucun écu ne part. */
  private async monRate(t: number) { const p = this.panier, z = this.lieu_(CAGEOTS + t), a = this.moi; this.conduit(); this.regard = z; void this.va(this.large ? { p: V(z.x * 0.5 + 0.4, 1.6, 4.5), c: V(z.x * 0.4 - 0.25, 1.1, 0.4), f: 46 } : { p: V(z.x * 0.3 + 0.1, 1.75, 5.3), c: V(z.x * 0.3 - 0.2, 1.2, 0.4), f: this.champ(1.16, 1.75, 4.9, 30, 66) }, 420); a?.passe("oups"); if (a) a.humeur = "oh"; const de = p.position.clone(); await this.an.joue(220, (q) => p.position.lerpVectors(de, z, q), sort); this.o.sound("faux"); this.dis("rate", V(0, 2, 0.9)); const f = lance(p.position.clone(), V(z.x * 0.6, 0.57 + 0.2, 1.16), 0.32); await this.an.joue(460, (q) => { f(q, p.position); p.rotation.set(q * 1.42, 0, q * 0.25); }, droit); this.o.sound("bois"); if (a) a.humeur = "moue"; await this.an.joue(520, (q) => { p.rotation.z = 0.25 + Math.sin(q * 12) * 0.3 * (1 - q); }, droit); await this.an.attend(480, true); this.regard = null; }
  private juge(w: Vue) { const me = this.m.me, n = Math.ceil(w.ecus.length / 3); this.gagne = me !== null && (this.juste || w.ecus[me]! > 6) && w.ecus.filter((x) => x > w.ecus[me]!).length < n; this.perdu = !this.gagne; }
  /** Qui finit en tête est sur la montagne d'écus. */
  private podium(w: Vue, net: boolean) {
    const me = this.m.me, l = [...this.gens].filter(([, a]) => a.g.visible).map(([i]) => i), roi = this.gagne ? me! : l.filter((i) => i !== me).sort((a, b) => w.ecus[b]! - w.ecus[a]!)[0] ?? me!, r = this.gens.get(roi); this.tas.visible = true; this.table.visible = false; if (net) r?.place(V(0, 0.67, 0.95), 0); r?.passe("pluie"); if (r) r.humeur = "joie"; const cotes = [V(-1.22, 0, 1.3), V(1.22, 0, 1.25), V(-1.95, 0, 0.8), V(1.95, 0, 0.8)]; l.filter((i) => i !== roi).sort((a, b) => Number(b === me) - Number(a === me)).forEach((i, k) => { const a = this.gens.get(i)!; a.place(cotes[k] ?? V(0, 0, -1), (cotes[k]?.x ?? 0) < 0 ? 0.3 : -0.3); a.passe(this.gagne ? a.fete : i === me ? "salut" : "bravo"); a.humeur = this.gagne || i !== me ? "joie" : "calme"; });
  }
  private async finale(w: Vue) {
    this.juge(w); this.conduit(); this.regard = null; this.ph = "fin"; const vue = this.vueDe(); this.pose(); this.etal.visible = true; this.tas.scale.setScalar(0.01); this.podium(w, true); const r = [...this.gens.values()].find((a) => a.posture === "pluie"); this.pluie = 0.6; this.o.sound("piece"); const monte_ = this.an.joue(620, (q) => { this.tas.scale.setScalar(Math.max(0.01, q)); if (r) r.g.position.y = 0.67 * q; }, elan); void this.va(vue, 900);
    if (this.gagne) { this.o.sound("victoire"); void this.confettis(PAPIERS, V(0, 0, 0.5), 2.6); await monte_; this.secoue(0.3); await this.fete([], 1300, { couronne: false, moi: "pluie", sol: 0 }); } else { this.o.sound("defaite"); await monte_; await this.an.attend(900, true); }
  }
}
