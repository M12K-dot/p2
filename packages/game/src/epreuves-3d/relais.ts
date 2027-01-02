import type { RelaisView } from "@p2/pedagogy/client";
import { Color, Mesh, Vector3 } from "three";
import { doux, droit, entre, sort } from "../trois-d/anime";
import { faisceau } from "../trois-d/effets";
import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import type { SceneModel, SoundName } from "../trois-epreuves/types";
import type { Candidat } from "./candidat";
import { Elan, Foule } from "./champ";
import { Halo, Trait } from "./traits";
import type { DitEpreuves } from "./types";
import { CRAIE, GRENADE, KAKI, LIN, OR, SOLEIL, SceneVal, TERRE, TURQUOISE, VA as A } from "./val";

const LIEU: PlanLieu = { nom: "crete", sol: "void main(){gl_FragColor=vec4(.5);}", cone: 0, poussiere: { boite: [[-5, 0, -8], [5, 4, 7]], c: 0xffd9a0 }, ombre: [14, 52] }, CARTES: Carte[] = [[0xffc98a, 8, [-5, 5, -9], 6, 3], [0xffe2b8, 1.5, [0, 3, -12], 24, 7], [0x86b4c8, 1, [0, 9, 4], 26, 20], [0xa9b8a8, 0.7, [0, -5, 0], 30, 30]];
/** Le coureur part d'ici et court vers nous ; les trois foulées ; le suivant attend plus loin. */
const DEPART = V(0, 0.03, -1.7), FOULEES = [V(-0.12, 0.05, -0.05), V(0.14, 0.05, 1.35), V(-0.1, 0.05, 2.75)], RELAIS = V(0.55, 0.03, 4.0), TAMBOURS = [V(-1.25, 0, 1.15), V(0, 0, 1.45), V(1.25, 0, 1.15)], TEINTES = [TURQUOISE, SOLEIL, GRENADE];
const sol = (z: number) => (z < -3 ? (z + 3) * 0.16 : 0), axe = (z: number) => Math.sin(z * 0.16) * (z < -4 ? (z + 4) * 0.28 : 0);
const GESTES: Record<string, Posture> = {
  /** Lancé, le témoin au bout du bras. */
  file: (o, { q }) => { o.suit = 0.3; o.tangue = 0.42; o.acc = 0.2; o.tete = [-0.3, 0, 0]; o.coudes = 0.6; o.mg.set(-0.3, 0.2, -0.38); o.md.set(0.16, 0.36 + Math.sin(q * 20) * 0.03, 0.44); },
  /** Il tend le témoin. */
  passe: (o) => { o.tangue = 0.36; o.acc = 0.3; o.tete = [-0.3, 0, 0]; o.mg.set(-0.28, 0.1, -0.3); o.md.set(0.1, 0.46, 0.56); o.pieds = [V(-0.12, 0.12, 0.32), V(0.13, 0.16, -0.34)]; },
  /** Il attend : tourné vers la suite, la main ouverte derrière lui. */
  tend: (o, { r }) => { o.suit = 0; o.tangue = 0.3; o.acc = 0.35 + r * 0.02; o.coudes = 0.5; o.tete = [-0.1, 0.5, 0]; o.mg.set(-0.28, 0.2, 0.26); o.md.set(0.3, 0.22, -0.44); o.pieds = [V(-0.13, 0.12, 0.26), V(0.14, 0.14, -0.24)]; },
  /** Il épaule : les deux mains dans le dos du coureur. */
  epaule: (o, { q }) => { o.suit = 0.8; o.tangue = 0.34; o.acc = 0.24; o.coudes = 0.5; o.mg.set(-0.13, 0.5, 0.42 + Math.sin(q * 5) * 0.015); o.md.set(0.13, 0.5, 0.42 + Math.sin(q * 5 + 1) * 0.015); o.pieds = [V(-0.13, 0.11, 0.18), V(0.14, 0.11, -0.28)]; },
  /** Les bras montent au-dessus du tambour ; `acc` donne la tension. */
  arme2: (o, { q }) => { const k = Math.min(1, q / 0.25); o.acc = 0.1; o.tangue = -0.1 * k; o.tete = [-0.1, 0, 0]; o.coudes = 0.9; o.mg.set(-0.24, 0.3 + 0.62 * k, 0.16); o.md.set(0.24, 0.3 + 0.62 * k, 0.16); },
  repos: (o, { r }) => { o.coudes = 0.6; o.tangue = 0.06; o.mg.set(-0.2, 0.06 + r * 0.01, 0.3); o.md.set(0.2, 0.06 + r * 0.01, 0.3); },
  tape: (o, { q }) => { const k = Math.min(1, q / 0.09); o.vif = true; o.suit = 0; o.acc = 0.12 + 0.3 * k; o.tangue = 0.1 + 0.42 * k; o.tete = [-0.3, 0, 0]; o.mg.set(-0.18, 0.9 - 0.98 * k, 0.2 + 0.34 * k); o.md.set(0.18, 0.9 - 0.98 * k, 0.2 + 0.34 * k); },
  souffrir: (o, { q }) => { o.acc = 0.35; o.tangue = 0.75; o.tete = [0.1 - Math.min(1, q) * 0.9, 0, 0]; o.coudes = 0.4; o.mg.set(-0.17, -0.3, 0.2); o.md.set(0.17, -0.3, 0.2); },
  rattrape: (o) => { o.suit = 0; o.tangue = 0.5; o.acc = 0.55; o.coudes = 0.4; o.mg.set(-0.2, 0.34, 0.46); o.md.set(0.2, 0.34, 0.46); o.pieds = [V(-0.2, 0.11, 0.3), V(0.2, 0.13, -0.3)]; },
};
/**
 * Équipes de Trois, en volume. Une crête au-dessus de la brume : le témoin passe de main en main. On retient sa foulée
 * comme un ressort et on la lâche vers une marque. À la quatrième manche, trois tambours, un seul coup.
 */
export class RelaisScene extends SceneVal {
  protected override postures = GESTES; private marques: Foule; private fanions: Foule; private tambours: Mesh[]; private temoin: Mesh; private elan = new Elan(13); private trait = new Trait(new Color(0.25, 1.7, 1.5)); private halos = [0, 1].map(() => new Halo(OR, true, true)); private colonne = new Trait(new Color(2, 1.3, 0.5), 20); private porte: Candidat | null = null; private pulse = [0, 0, 0]; private elanV = 0; private montee = new Map<number, number>();
  constructor(r: Rendu, packs: { crete: Pieces; objets: Pieces; vegetal: Pieces; candidats: Pieces }, m: SceneModel, o: Options3D<SoundName, DitEpreuves>) {
    super(r, { lieu: packs.crete, candidats: packs.candidats }, m, o, { plan: LIEU, cartes: CARTES, fond: 0x7595a0, env: 0.66, mer: [-4.2, -3.1], brume: { base: -2.6, pres: [9, 26] }, face: { f: 1.7 } });
    for (const x of this.lieu.groupe.children) if (x.name === "tour") { x.position.set(6.5, 0.5, -25); x.updateMatrix(); } const G = packs.objets.geo, P = packs.vegetal.geo, petit = r.r.niveau === "legere", f = (g: Pieces["geo"][string], n: number, ombre = true) => { const x = new Foule(g, this.mat, n, ombre); this.s.add(x.mesh); return x; };
    this.marques = f(G.marque!, 4, false); this.fanions = f(G.fanion!, 12); this.tambours = [0, 1, 2].map((k) => { const x = this.piece(G[`tambour-${k}`]!, this.mat, { reflet: false }); x.position.copy(TAMBOURS[k]!); this.s.add(x); return x; }); this.temoin = this.piece(G.temoin!, this.mat, { reflet: false }); this.s.add(this.temoin);
    const pins = [f(P["pin-0"]!, 6, !petit), f(P["pin-1"]!, 7, !petit)], cannes = f(P.bambous!, 8, !petit); pins.forEach((p) => p.debut()); cannes.debut(); for (const [x, z, k, e] of [[-3.3, -7.6, 0, 0.9], [3.6, -9.6, 1, 0.95], [-3.9, -12, 1, 1], [-4.2, -16, 0, 1.1], [1.4, -14, 1, 1], [-7.4, -19, 0, 1.1], [0.2, -20, 1, 1.05]] as const) pins[k]!.pose(V(x + axe(z) * 0.6, sol(z) - 0.25, z), x * 3, e); for (const [x, z] of [[-2.7, -1.2], [2.8, -2.2], [2.9, 3.5], [-2.9, 4.4], [3.3, -5], [-3.1, -9]] as const) cannes.pose(V(x, sol(z) - 0.25, z), z, 0.72); pins.forEach((p) => p.fin()); cannes.fin();
    this.s.add(this.elan.mesh, this.trait.mesh, this.colonne.mesh, ...this.halos.map((h) => h.mesh)); for (const [x, z, a] of [[-3, -7, 0.3], [2.5, -10, 0.22]] as const) this.s.add(faisceau(V(x - 6, 9, z - 11), V(x + 1, -0.6, z + 4), 0.7, 2.4, new Color(1, 0.74, 0.42), a * 0.7, this.temps)); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as RelaisView; }
  private get k() { return this.w.mine ?? 0; }
  private get court() { return this.w.mine === null ? this.w.teams[0]!.runner : this.w.runner; }
  /** Celui qui prendra le témoin : le suivant dans l'ordre de l'équipe. */
  private apresLui(i: number) { const l = this.trio, p = l.findIndex((s) => s.i === i); return l[(p + 1) % l.length]!.i; }
  /** Où se tient chacun avant la manche. */
  private place(i: number, v = V()) { const w = this.w; if (w.sync) { const t = TAMBOURS[i % 3]!; return v.set(t.x, 0.03, t.z - 0.72); } if (i === this.court) return v.copy(DEPART); if (w.agents[i]?.placed) return v.copy(RELAIS).add(A.set(i % 2 ? 0.1 : -0.1, 0, 0)); return v.set(this.apresLui(this.court ?? 0) === i ? 1.25 : -1.3, 0.03, this.apresLui(this.court ?? 0) === i ? 1.5 : -1.0); }
  protected pose() {
    const w = this.w, h = Math.max(1, w.height); this.fanions.debut(); w.teams.slice(0, 10).forEach((t, k) => { const z = -12 + 14 * Math.min(1, t.dist / h), x = k === this.k ? -2.05 : 2.05 + (k % 3) * 0.16; this.fanions.pose(V(x + axe(z), sol(z) - 0.05, z), 0.2, k === this.k ? 1.1 : 0.85, undefined, new Color(this.echarpe(k))); }); this.fanions.fin();
    this.tambours.forEach((x, i) => { x.visible = w.sync && !!this.trio[i]; }); if (this.fini) return; for (const s of this.trio) { const c = this.candidat(s, this.echarpe(this.k)); this.place(s.i, this.pos(s.i)); c.place(this.ou.get(s.i)!, 0); c.sol = 0; c.passe(w.sync ? "repos" : s.i === this.court ? "pret" : w.agents[s.i]?.placed ? "tend" : "pret"); } this.porte = w.sync ? null : this.gens.get(this.court ?? -1) ?? null; this.montee.clear();
  }
  // ───── ce que la page demande ─────
  private get coureur() { return this.m.me !== null && this.court === this.m.me; }
  protected override choisi(pick: unknown): number | null { const p = pick as { foulee?: number; epauler?: boolean; placer?: boolean; synchro?: boolean } | null; return !p ? null : typeof p.foulee === "number" ? p.foulee - 1 : p.epauler ? 0 : p.placer ? 1 : p.synchro ? 0 : null; }
  private points(): Vector3[] { const w = this.w; if (w.sync) return [V(TAMBOURS[(this.m.me ?? 0) % 3]!.x, 0.62, TAMBOURS[(this.m.me ?? 0) % 3]!.z)]; if (this.coureur) return FOULEES.map((v) => v.clone()); return [V(0.1, 0.75, DEPART.z - 0.1), V(RELAIS.x, 0.08, RELAIS.z)]; }
  places(): Place[] { return this.points().map((v, i) => this.placeDe(v, 0.48, !(i === 1 && !this.coureur && !this.w.sync && !!this.w.agents[this.m.me ?? 0]?.placed))); }
  protected vueDe(): Camera {
    const L = this.large, q = Math.sin(this.t * 0.17), w = this.w, me = this.moi; if (this.ph === "fin" || this.fini) return this.vueFin(q);
    if ((this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) && me) return w.sync ? this.prep_(me, 0.55 + q * 0.1, 2.05, 2.5, 1.2, 0.9, 1) : this.coureur ? this.prep_(me, 0.3 + q * 0.12, 0.5, 2.3, 0.98, 0.78, 0.85) : this.prep_(me, me.g.position.x > 0.5 ? -1.5 : 1.5, 1.25, 2.0, 1.2, 0.9, 0.95);
    const k = this.viseur?.force ?? 0; if (w.sync) return { p: V(q * 0.5, 2.15 - k * 0.3, (L ? 5.7 : 6.6) - k * 0.5), c: V(0, 1.02, 0.8), f: this.champ(L ? 2.5 : 2.05, 1.5, L ? 5 : 5.9, 26, 62) };
    return { p: V(0.95 + q * 0.3, L ? 1.95 : 2.55, (L ? 7.4 : 8.5) - k * 0.5), c: V(0.1, L ? 0.62 : 0.95, L ? 0.6 : 0.9), f: this.champ(L ? 2.6 : 1.55, 1.75, L ? 6.5 : 6.9, 26, 60) };
  }
  private vueFin(q: number): Camera { const L = this.large; if (this.fini === "perdu") return { p: V(0.9 + q * 0.4, 1.5, 4.2), c: V(0, L ? 1.4 : 1.05, 0.2), f: this.champ(L ? 2 : 1.5, L ? 1.4 : 1.2, 4) }; return { p: V(0.9 + q * 0.7, 1.75, L ? 4.9 : 6.2), c: V(0, L ? 1.05 : 1.25, 0.4), f: this.champ(L ? 2.3 : 1.9, 1.5, L ? 4.5 : 5.8, 20, 62) }; }
  protected override change(p: Phase) { const me = this.moi; if (!me || this.fini) return; if (p === "question") { this.o.sound("souffle"); } }
  protected override enPrep(c: Candidat) { c.passe(this.w.sync ? "arme2" : this.coureur ? "depart" : this.accroche === 0 ? "epaule" : "tend"); }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const w = this.w, b = this.o.reduced ? 0.3 : 1, me = this.moi, ok = this.ph === "choix" || this.ph === "question", a = this.accroche, f = this.viseur?.force ?? 0, raf = 0.8 + 0.4 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 1.9); this.vent.set(1.4 * raf * b, 1.0, (this.ph === "question" || this.joue_ ? -5.5 : -2.6) * (0.5 + raf * 0.5 * b)); /* derrière lui : l'écharpe ne passe jamais devant le coureur */
    this.marques.debut(); if (!w.sync && !this.fini && this.ph !== "question") { FOULEES.forEach((v, i) => { const on = ok && this.coureur && a === i && !this.joue_; this.marques.pose(v, t * (on ? 0.8 : 0), on ? 1.12 + 0.05 * Math.sin(t * 6) : 0.92, undefined, on ? KAKI : this.coureur ? TEINTES[i] : LIN); }); this.marques.pose(RELAIS, 0.4, ok && !this.coureur && a === 1 ? 1.15 : 0.95, undefined, ok && !this.coureur && a === 1 ? KAKI : TURQUOISE); } this.marques.fin();
    if (me && !this.joue_ && !this.fini && this.ph === "choix") { if (w.sync) me.passe(f > 0.05 ? "arme2" : "repos"); else if (this.coureur) me.passe(f > 0.15 ? "elan" : "pret"); else { const but = a === 0 ? V(0.05, 0.03, DEPART.z - 0.62) : a === 1 ? V(RELAIS.x, 0.03, RELAIS.z) : this.ou.get(me.i)!; if (me.g.position.distanceTo(but) > 0.06) { if (!me.enRoute) { void me.va(but, 3).then(() => me.face(V(but.x * 0.5, 0, 12))); } me.passe("court"); } else me.passe(a === 0 ? "epaule" : a === 1 || w.agents[me.i]?.placed ? "tend" : "pret"); } }
    const but = ok && this.coureur && !this.joue_ && a !== null ? (this.viseur ? f : this.ph === "question" ? 0 : 0.5) : 0; this.elanV += (but - this.elanV) * (1 - Math.exp(-dt * 10)); if (this.elanV > 0.03 && a !== null && a < 3 && me && !this.joue_) this.elan.suit(lance(me.g.position.clone().add(V(0, 0.25, 0)), FOULEES[a]!.clone().add(V(0, 0.1, 0)), 1.0 + a * 0.3), this.elanV, t); else this.elan.mesh.visible = false;
    this.tambours.forEach((x, i) => { this.pulse[i] = (this.pulse[i] ?? 0) * Math.exp(-dt * 6); const s = this.pulse[i]!; x.scale.set(1 + s * 0.14, 1 - s * 0.24, 1 + s * 0.14); }); this.halos.forEach((h, i) => { const on = ok && !this.joue_ && w.sync && i === 0 && !this.fini, c = TAMBOURS[(this.m.me ?? 0) % 3]!; h.regle(A.set(c.x, 0.05, c.z), 0.85 + 0.1 * Math.sin(t * 3) + f * 0.25, on ? 0.9 : 0, t); });
    for (const c of this.gens.values()) if (!this.joue_ && !this.fini) c.vise.lerp(c === me && this.coureur && a !== null && ok && this.ph === "choix" ? FOULEES[a]! : V(c.g.position.x * 0.5 + Math.sin(t * 0.4 + c.i * 2) * 0.8, 1.35, c.g.position.z + 5), 1 - Math.exp(-dt * 5)); this.avanceGens(dt, t);
    const p = this.porte; this.temoin.visible = !!p; if (p) { p.mains[1].getWorldPosition(this.temoin.position); p.mains[1].getWorldQuaternion(this.temoin.quaternion); } if (!this.o.reduced && this.rnd() < dt * 1.4 * this.r.r.eclats) { const M = this.cur.c; this.jette({ p: V(M.x + this.rnd(-5, -2), M.y + this.rnd(0.4, 2.6), M.z + this.rnd(-3, 2)), v: V(this.rnd(0.9, 1.7), this.rnd(-0.2, 0.05), this.rnd(0.2, 0.8)), vie: this.rnd(4, 6), taille: this.rnd(0.035, 0.06), c: this.rnd() > 0.5 ? SOLEIL : LIN, sorte: 3, poids: 0.008, frein: 0.02 }); }
  }

  // ───── récit ─────
  protected async raconte(ev: Fait[], next: SceneModel) {
    this.joue_ = true; const n = next.world as RelaisView, la = ev.filter((e) => e.t === this.k), g = (i?: number) => this.gens.get(i ?? -1); await this.retenue(ev, V(0, 2.2, 1)); const avant = this.w;
    const places = la.filter((e) => e.k === "place"), course = la.find((e) => e.k === "relais" || e.k === "rattrape" || e.k === "tombe");
    for (const e of places) { const c = g(e.s); if (c) void c.va(RELAIS.clone().add(V(c.i % 2 ? 0.1 : -0.1, 0, 0)), 3.4).then(() => { c.face(V(0, 0, 12)); c.passe("tend"); }); }
    if (course) { const qui = g(course.k === "rattrape" ? course.o : course.s); if (qui) { if (course.k === "relais") await this.courir(qui, course.n ?? 1); else if (course.k === "rattrape") await this.sauver(qui, g(course.s)!); else await this.tombe3(qui); } }
    const moiRate = this.m.me !== null && course && course.s !== this.m.me && course.o !== this.m.me && !places.some((e) => e.s === this.m.me) && avant.runner !== this.m.me && ev.some((e) => e.k === "retenue"); void moiRate;
    const bloc = la.find((e) => e.k === "unisson" || e.k === "synchro" || e.k === "silence"); if (bloc) await this.ensemble((bloc.x ?? "").split(",").filter(Boolean).map(Number), bloc);
    if (avant.sync && avant.leg >= avant.legs) { const best = Math.max(...n.teams.map((t) => t.dist)), d = n.teams[this.k]!.dist, won = d === best && d > 0; this.fini = won ? "gagne" : "perdu"; if (won) { let bat = -1; for (const s of this.trio) { const c = this.gens.get(s.i)!, t = TAMBOURS[s.i % 3]!; c.place(V(t.x, 0.03, t.z - 0.72), 0); } await this.final_(this.vueFin(0), V(0, 0, 0.6), () => "batteur", (q) => { const k = Math.floor(q * 9); if (k === bat) return; bat = k; const i = k % 3, t = TAMBOURS[i]!; if (!this.trio[i]) return; this.pulse[i] = 1; this.o.sound("tambour"); this.onde(V(t.x, 0.06, t.z), TEINTES[i]!, 4, 0.6); this.eclats(V(t.x, 0.66, t.z), 6, 2.6, TEINTES[i]!); }, 3400); } else { for (const x of this.tambours) x.visible = false; for (const s of this.trio) this.gens.get(s.i)!.place(V(this.rang(s.i) * 0.86, 0.03, s.me ? 0.9 : 0.35), 0); await this.defaite(); } }
  }
  /** La course, de face : les foulées, puis le témoin qui change de main, au ralenti. */
  private async courir(c: Candidat, n: number) {
    const moi = c.i === this.m.me, sui = this.gens.get(this.apresLui(c.i)), nb = Math.max(1, Math.min(3, n)), pas = FOULEES.slice(3 - nb), L = this.large; this.conduit(); this.porte = c; c.passe("elan"); c.vise.set(0, 1.3, 9); void this.va({ p: V(1.15, 0.95, 1.1), c: V(0, 1.0, -1.7), f: this.champ(0.95, 1.1, 3) }, 380); await this.an.attend(moi ? 520 : 300, true);
    if (sui && sui !== c) { void sui.va(RELAIS.clone(), 3.6).then(() => { sui.face(V(0, 0, 12)); sui.passe("tend"); }); sui.passe("court"); } this.o.sound("souffle"); this.fumee(c.g.position.clone(), 6, TERRE, 0.8);
    void this.va({ p: V(1.75, 1.35, 7.3), c: V(0.15, 1.05, 2.6), f: this.champ(L ? 1.5 : 1.15, 1.35, 4.6) }, 420 * nb + 480, doux);
    for (const [i, v] of pas.entries()) { const de = c.g.position.clone(), f = lance(de, v, 0.95); c.face(v.clone().add(V(0, 0, 3))); await this.an.joue(390, (k) => { f(k, c.g.position); c.passe(k < 0.82 ? "vole" : "file"); }, droit); this.o.sound("pas"); this.fumee(v.clone(), moi ? 6 : 4, TERRE, 0.8); this.onde(v.clone().add(V(0, 0.04, 0)), TEINTES[(3 - nb + i) % 3]!, 4, 0.5); this.eclats(v.clone().add(V(0, 0.05, 0)), 8, 2.4, CRAIE); if (moi) this.secoue(0.14); }
    if (!sui || sui === c) { c.passe("joie"); this.dis("elan", V(0, 2.1, 3), n); await this.an.attend(900, true); return; }
    c.passe("passe"); const z = RELAIS.clone().add(V(-0.28, 0, -0.95)), de = c.g.position.clone(); await this.an.joue(300, (k) => { c.g.position.lerpVectors(de, z, k); }, droit); this.an.ralentit(0.22, 520); this.o.sound("clochette"); const m = c.mains[1].getWorldPosition(V()); this.lumiere(m, 7, OR); this.eclats(m, 16, 3, OR); this.frappe(m, 0.35); this.dis("elan", m.clone().add(V(0, 0.75, 0)), n); await this.an.attend(150); this.porte = sui; sui.passe("file"); await this.an.attend(160); this.o.sound("souffle"); const s0 = sui.g.position.clone(); void this.an.joue(620, (k) => { sui.g.position.set(s0.x - k * 1.6, 0.03, s0.z + k * 4.6); }, (k) => k * k); c.passe("souffrir"); void this.va({ p: V(c.g.position.x + 0.75, 1.25, c.g.position.z + 2.5), c: V(c.g.position.x, 1.02, c.g.position.z), f: this.champ(0.75, 0.95, 2.5) }, 620, doux); await this.an.attend(680, true); c.passe("leve"); c.mine("joie"); c.vise.set(c.g.position.x + 0.7, 1.3, c.g.position.z + 4); await this.an.attend(moi ? 820 : 520, true);
  }
  /** Il part mal : le pied glisse, il se rattrape tout seul. Il ne bouge pas de sa place. */
  private async tombe3(c: Candidat) { c.passe("elan"); await this.an.attend(260); await this.moue(c, c.i === this.m.me || this.coureur); }
  /** Il part mal, un camarade le tient : ensemble ils repartent d'un pas. */
  private async sauver(c: Candidat, d: Candidat) { this.conduit(); c.passe("vacille"); this.o.sound("rate"); void d.va(V(c.g.position.x + 0.62, 0.03, c.g.position.z + 0.5), 5); void this.va({ p: V(1.5, 1.35, 1.9), c: V(0.25, 0.95, -1.5), f: this.champ(0.9, 1.05, 3.4) }, 420); await this.an.attend(420, true); d.face(c.g.position); d.passe("rattrape"); this.o.sound("parade"); this.an.ralentit(0.4, 320); this.eclats(c.g.position.clone().add(V(0.3, 1, 0.3)), 12, 2.2, TURQUOISE); this.dis("rattrape", c.g.position.clone().add(V(0.2, 1.95, 0)), 1); await this.an.attend(620, true); c.passe("leve"); c.mine("joie"); d.passe("leve"); d.mine("joie"); d.face(V(0, 0, 9)); await this.an.attend(850, true); }
  /** Un seul coup sur trois tambours. Qui a répondu faux garde les mains en l'air. */
  private async ensemble(l: number[], e: Fait) {
    const L = this.large; this.conduit(); for (const s of this.trio) { const c = this.gens.get(s.i)!; c.passe("arme2"); c.mine("decide"); c.vise.set(c.g.position.x * 0.6, 1.3, 6); } this.o.sound("tambour"); await this.plan({ p: V(-1.7, 1.25, 3.3), c: V(-0.9, 1.15, 0.5), f: this.champ(0.85, 0.9, 2.9) }, { p: V(1.7, 1.25, 3.3), c: V(0.9, 1.15, 0.5) }, 1050, entre); void this.va({ p: V(0, 1.1, L ? 5.2 : 6.0), c: V(0, 1.15, 0.8), f: this.champ(L ? 2.5 : 1.85, 1.5, L ? 4.6 : 5.3, 26, 62) }, 300); await this.an.attend(300, true); this.an.ralentit(0.35, 240); await this.an.attend(110);
    for (const s of this.trio) { const c = this.gens.get(s.i)!, ok = l.includes(s.i), p = TAMBOURS[s.i % 3]!; if (!ok) { c.passe("vacille"); if (s.me) this.dis("rate", V(p.x, 2, p.z)); continue; } c.passe("tape"); this.pulse[s.i % 3] = 1; }
    await this.an.attend(90); for (const i of l) { const p = TAMBOURS[i % 3]!; this.o.sound("tambour"); this.onde(V(p.x, 0.06, p.z), TEINTES[i % 3]!, 4 + l.length * 1.6, 0.8); this.eclats(V(p.x, 0.6, p.z), 14, 3.6, TEINTES[i % 3]!); this.fumee(V(p.x, 0.1, p.z), 5, TERRE, 0.9); } if (l.length) { this.secoue(0.2 + l.length * 0.16); this.o.sound(l.length > 2 ? "gong" : "coup"); this.lumiere(V(0, 0.9, 1.3), 4 + l.length * 4, OR); this.frappe(V(0, 0.8, 1.2), 0.2 + l.length * 0.15); }
    this.dis(e.k as DitEpreuves, V(0, 2.5, 0.8), e.n); if (l.length > 1) { const f = (k: number, v: Vector3) => v.set(Math.sin(k * 9) * 0.7 * (1 - k * 0.5), 0.5 + k * 5.5, 0.9 + Math.cos(k * 9) * 0.7 * (1 - k * 0.5)); await this.an.joue(720, (u) => this.colonne.suit(f, Math.max(0, u - 0.6), u, 0.3, this.cam, this.t), entre); void this.an.joue(300, (u) => this.colonne.suit(f, 0.4 + u * 0.6, 1, 0.3, this.cam, this.t, 1 - u)).then(() => this.colonne.cache()); } else await this.an.attend(600, true);
    for (const s of this.trio) { const c = this.gens.get(s.i)!; c.passe(l.includes(s.i) ? "joie" : "rate"); } await this.an.attend(900, true);
  }
  protected override async arrive() { const v = (() => { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; })(), c = this.gens.get(this.court ?? 0) ?? [...this.gens.values()][0]!; this.o.sound("gong"); await this.plan({ p: V(-5.5, 3.2, 9.5), c: V(1.5, 0.4, -9), f: this.champ(3, 3, 11) }, { p: V(-1.6, 1.5, 7.5), c: V(0.6, 1.5, -6) }, 1700); c.mine("decide"); await this.plan(this.deFace(c, 0.7, 2.1, 0.6, 0.75), { ...this.deFace(c, -0.35, 2.3, 0.6, 0.75) }, 1150); c.mine(null); await this.va({ p: v.p, c: v.c, f: v.f }, 850); void sort; }
  protected override libere() { this.elan.detruit(); this.trait.detruit(); this.colonne.detruit(); this.halos.forEach((h) => h.detruit()); void MOBILE; }
}
