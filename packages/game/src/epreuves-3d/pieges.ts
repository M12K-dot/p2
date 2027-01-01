import type { PiegesView } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, Mesh, Quaternion, Vector3, type MeshStandardMaterial } from "three";
import { doux, droit, entre, sort } from "../trois-d/anime";
import { faisceau } from "../trois-d/effets";
import { monteLieu, reflets, type Lieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, REFLETE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { ECHARPES } from "../trois-epreuves/encre";
import type { SceneModel, SoundName } from "../trois-epreuves/types";
import { ASTRE, Brume, Ciel, LUMIERE, Mer } from "./brume";
import { Candidat } from "./candidat";
import { CHAMP, Cercle, DEPART, Elan, Foule, MONTE, PAS, REFLETS, Vol, arrivee, pierre } from "./champ";
import type { DitEpreuves } from "./types";

const OR = new Color(1, 0.66, 0.24), TERRE = new Color(0.5, 0.45, 0.36), BRUME = new Color(0.72, 0.78, 0.74), CRAIE = new Color(0.95, 0.88, 0.7), BRAISE = new Color(1, 0.3, 0.1), KAKI = new Color(1, 0.4, 0.05), LIN = new Color(0.92, 0.86, 0.68), Y = V(0, 1, 0);
const Q = new Quaternion(), Q2 = new Quaternion(), A = V(), B = V();
type Etat = PiegesView["agents"][number];

/**
 * Champ des Pièges, en volume. À l'aube, trois candidats traversent une mer de brume de pilier en pilier.
 * La scène raconte ce que le serveur a décidé : bien jugé, on bondit ou on jalonne le piège ; un doute, et le pied
 * reste où il est.
 */
export class PiegesScene extends SceneVolume<SceneModel, SoundName, DitEpreuves> {
  private brume = new Brume(); private ciel: Ciel; private mer: Mer; private lieu: Lieu; private mat: MeshStandardMaterial; protected override sonAccroche: SoundName = "pose";
  private piliers: Foule[]; private lointains: Foule[]; private ruines: Foule; private piquets: Foule; private feuilles: Foule; private lanternes: Foule; private chiffons: Foule; private fanions: Foule; private rubans: Foule; private pins: Foule[]; private cannes: Foule; private vol: Vol;
  private gens = new Map<number, Candidat>(); private ou = new Map<number, Vector3>(); private cercles: Cercle[] = []; private elan = new Elan(); private feux: Mesh[] = []; private cache = new Set<number>(); private penche = new Map<number, number>(); private joue_ = false; private monte = 0; private monteV = 0; private clos = false; private gain = 1; private fini: "gagne" | "perdu" | null = null; private elanV = 0; private vent = V(3.4, 1, 1.5); private cote = 1;
  constructor(r: Rendu, private packs: { champ: Pieces; pierres: Pieces; candidats: Pieces }, m: SceneModel, o: Options3D<SoundName, DitEpreuves>) {
    super(r, m, o); const petit = r.r.niveau === "legere", env = this.tient(reflets(r.gl, 0x6f8f96, REFLETS, 0.04)); this.s.environment = env.texture; this.s.environmentIntensity = 0.62;
    this.lieu = monteLieu(r, this.s, this.c, packs.champ, this.temps, CHAMP); const embrumees = new Set<unknown>(); this.lieu.groupe.traverse((x) => { const q = x as Mesh; if (q.isMesh && q.name) { q.layers.disable(REFLETE); if (!embrumees.has(q.material)) { embrumees.add(q.material); this.brume.pose(q.material); } } });
    this.ciel = new Ciel(r.gl, petit, this.brume); this.mer = new Mer(this.c.detail, this.brume, this.temps, petit ? [-1.75] : [-2.35, -1.45]); this.s.add(this.ciel.mesh, ...this.mer.l);
    this.mat = this.brume.pose(this.matiere()); const G = packs.pierres.geo, f = (k: string, n: number, ombre = true) => { const x = new Foule(G[k]!, this.mat, n, ombre); this.s.add(x.mesh); return x; };
    this.piliers = [0, 1, 2].map((k) => f(`pilier-${k}`, 16, !petit)); this.lointains = [0, 1, 2].map((k) => f(`pilier-${k}`, 9, false)); this.ruines = f("ruine", 34); this.piquets = f("piquet", 44); this.feuilles = f("feuille", 44); this.lanternes = f("lanterne", 34); this.chiffons = f("chiffon", 34); this.fanions = f("fanion", 12); this.rubans = f("ruban", 24, false); this.pins = [f("pin-0", 12, false), f("pin-1", 14, false)]; this.cannes = f("bambous", 9, !petit);
    this.vol = new Vol(G.oiseau!, G.aile!, this.mat, petit ? 3 : 7); this.s.add(this.vol.g, this.elan.mesh); for (let i = 0; i < 4; i++) { const c = new Cercle(i * 0.37); this.cercles.push(c); this.s.add(c.mesh); }
    for (const [x, z, a] of [[-5, -13, 0.32], [-2.2, -17, 0.24], [3.2, -15, 0.2]] as const) { const d = V(x, 1, z).addScaledVector(LUMIERE, 15), q = faisceau(d, V(x + 1.6, -1.4, z + 8), 0.7, 2.6, new Color(1, 0.74, 0.42), a, this.temps); this.feux.push(q); this.s.add(q); }
    // contre-jour : un trait d'or sur les épaules, le bleu du ciel de l'autre côté
    this.c.r0d.value.copy(ASTRE).add(V(-0.35, 0.4, 0)).normalize(); this.c.r0c.value.setRGB(2.3, 1.3, 0.55); this.c.r1d.value.set(0.7, 0.45, 0.6).normalize(); this.c.r1c.value.setRGB(0.3, 0.5, 0.62); this.c.lisere.value.setRGB(0.55, 0.42, 0.24);
    r.grade = { exposition: 0.94, contraste: 1.07, saturation: 1.16, ombres: [-0.012, 0.014, 0.03], lumieres: [1.03, 1, 0.94], vignette: 0.3, halo: 0.42, grain: 0.018 };
    this.plante(); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as PiegesView; }
  private get moi() { return this.m.me === null ? undefined : this.gens.get(this.m.me); }
  private get mienne() { return this.w.mine ?? 0; }
  private st(i: number): Etat { return this.w.agents[i]!; }
  private p(i: number, v = V()) { return pierre(i, this.w.width, v); }
  private bout(i: number, v = V()) { const k = this.m.me === null ? i : (i - (this.m.me % 3) + 4) % 3; return arrivee(this.w.rows, v).add(V((k - 1) * 0.95, 0.03, 0.55 + (k === 1 ? 0.3 : 0))); }

  // ───── mise en place ─────
  /** Ce qui ne change jamais pendant une partie : rives, arbres, piliers du lointain. */
  private plante() {
    const R = this.w.rows, a = arrivee(R), g = this.lieu.groupe; for (const x of g.children) { if (x.name === "depart") x.position.copy(DEPART); else if (x.name === "arrivee") x.position.copy(a); else if (x.name === "tour") x.position.set(a.x - 8.6, a.y + 2.2, a.z - 21); x.updateMatrix(); }
    const r = (i: number, k: number) => { const x = Math.sin(i * 91.7 + k * 47.3) * 9631.7; return x - Math.floor(x); }; this.pins.forEach((p) => p.debut()); this.cannes.debut();
    const arbres = this.r.r.niveau === "legere" ? 9 : 18; for (let i = 0; i < arbres; i++) { const s = i % 2 ? 1 : -1, z = 5 - i * (28 / arbres) - r(i, 1), x = s * (6.1 + r(i, 2) * 2.4), y = 1.3 + Math.sin(z * 0.24 + (s < 0 ? 2.3 : 6.1)) * 1.6 + r(i, 3) * 0.2; this.pins[i % 3 ? 1 : 0]!.pose(V(x, y, z), r(i, 4) * 6, 0.72 + r(i, 5) * 0.55); }
    for (let i = 0; i < 6; i++) { const s = i % 2 ? -1 : 1, z = 3.4 - i * 3.3; this.cannes.pose(V(s * (5.6 + r(i, 7) * 0.8), 0.6 + Math.sin(z * 0.24 + (s < 0 ? 2.3 : 6.1)) * 1.2, z), r(i, 8) * 6, 0.8 + r(i, 9) * 0.4); } this.pins[0]!.pose(V(-4.3, 0, a.z - 3.2), 1, 0.8); this.pins[1]!.pose(V(4.4, 0.2, a.z - 2.2), 2, 0.75); this.pins.forEach((p) => p.fin()); this.cannes.fin();
    // piliers du lointain : personne n'y va, mais le champ n'a pas de bord
    const n = this.r.r.niveau === "legere" ? 10 : 22; this.lointains.forEach((p) => p.debut()); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, z = 1.2 - i * 1.25, x = s * (this.w.width * 0.81 + 0.55 + ((i * 7) % 5) * 0.34), e = 0.62 + ((i * 3) % 4) * 0.14; this.lointains[(i * 5) % 3]!.pose(V(x, -0.7 - ((i * 11) % 7) * 0.24 + Math.max(0, -z / PAS) * MONTE, z), i, e); } this.lointains.forEach((p) => p.fin());
  }
  /** Piliers, feuilles, lanternes et chiffons, d'après ce que l'équipe sait. */
  private range_() {
    const w = this.w, n = w.width, L = [...this.piliers, this.ruines, this.piquets, this.lanternes, this.chiffons]; L.forEach((x) => x.debut());
    w.stones.forEach((s, i) => {
      const p = this.p(i, V()), t = (i * 2.399) % 6.28; if (this.cache.has(i)) { this.ruines.pose(p, t); return; }
      if (s.seen === "piege") { this.ruines.pose(p, t); this.chiffons.pose(p.add(V(0.12, 0.25, 0.1)), 0.2 + (i % 3) * 0.3, 0.95); return; }
      const e = this.penche.get(i) ?? 0; if (e) { Q.setFromAxisAngle(Y, t); Q2.setFromAxisAngle(A.set(1, 0, 0.4).normalize(), e * 0.1); this.piliers[i % 3]!.pose(p.add(V(0, -e * 0.3, 0)), 0, 1, Q2.multiply(Q)); } else this.piliers[i % 3]!.pose(p, t);
      if (s.seen === "sure") this.lanternes.pose(p.add(V(i % 2 ? 0.4 : -0.42, -0.01, -0.28)), t, 0.95); else if (!this.degage(i)) this.piquets.pose(p.add(V(0, -0.02, -0.42)), 0, 0.92);
    });
    L.forEach((x) => x.fin());
    // les autres équipes : un fanion par équipe, planté à la hauteur de sa rangée
    const o = new Map<number, number>(); w.agents.forEach((a, i) => { const k = Math.floor(i / 3); if (k !== this.mienne) o.set(k, Math.max(o.get(k) ?? -1, a.arrived ? w.rows : a.row)); }); this.fanions.debut(); [...o].slice(0, 9).forEach(([k, rg], j) => { const y = rg >= w.rows ? arrivee(w.rows).y : rg * MONTE; this.fanions.pose(V(n * 0.75 + 0.75 + (j % 3) * 0.3, y + 1.1 + (j % 2) * 0.16, rg < 0 ? 2.1 : rg >= w.rows ? arrivee(w.rows).z + 1.2 : -rg * PAS), 0.1, 0.9, undefined, new Color(ECHARPES[k % ECHARPES.length])); }); this.fanions.fin();
  }
  /** À l'arrivée, le dernier rang range ses feuilles : rien devant les vainqueurs. */
  private degage(i: number) { return this.fini === "gagne" && i >= this.w.stones.length - this.w.width; }
  private socle(i: number, v = V()) { const a = this.st(i), k = i % 3; if (a.arrived) return this.bout(k, v); if (a.row < 0) return v.set((k - 1) * 1.22, 0.02, 2.5 + (k === 1 ? -0.25 : 0.1)); this.p(a.row * this.w.width + a.col, v); const avec = this.w.agents.flatMap((x, j) => (Math.floor(j / 3) === this.mienne && !x.arrived && x.row === a.row && x.col === a.col ? [j] : [])); if (avec.length > 1) { const q = avec.indexOf(i) * (6.28 / avec.length) + 0.5; v.x += Math.sin(q) * 0.28; v.z += Math.cos(q) * 0.26; } return v; }
  protected pose() {
    const w = this.w; this.cache.clear(); this.penche.clear();
    const tous = w.agents.filter((_, i) => Math.floor(i / 3) === this.mienne), moi = this.m.me === null ? null : w.agents[this.m.me]!; this.fini = tous.every((a) => a.out || a.arrived) || this.clos ? (moi?.arrived ?? tous.some((a) => a.arrived) ? "gagne" : "perdu") : null;
    this.range_();
    for (const s of this.m.seats) {
      if (Math.floor(s.i / 3) !== this.mienne) continue; let c = this.gens.get(s.i); if (!c) { c = new Candidat(this.packs.candidats, s.look, ECHARPES[this.mienne % ECHARPES.length]!, this.c, this.r.r.fin, this.brume, s.i); c.ombre(true); if (s.me) c.g.traverse((x) => x.layers.enable(MOBILE)); c.dans(this.s); this.gens.set(s.i, c); c.g.rotation.y = Math.PI; }
      const a = w.agents[s.i]!, v = this.socle(s.i, this.ou.get(s.i) ?? V()); this.ou.set(s.i, v); c.g.position.copy(v); c.sol = v.y; c.g.rotation.x = 0; c.passe(a.out ? "souffle" : a.arrived ? "poing" : "pret"); if (a.arrived) c.face(V(0, v.y, v.z + 9), true); else c.face(A.set(v.x * 0.9, v.y, v.z - 4), true);
    }
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown): number | null { const p = (pick as { pierre?: number } | null)?.pierre, i = p === undefined ? -1 : this.w.exits.indexOf(p); return i < 0 ? null : i; }
  places(): Place[] { return this.w.exits.map((i) => this.placeDe(this.p(i, V()).add(V(0, 0.12, 0)), 0.5)); }
  private but() { const i = this.accroche === null ? undefined : this.w.exits[this.accroche]; return i === undefined ? null : this.p(i, V()); }

  // ───── caméra ─────
  protected vueDe(): Camera {
    const large = this.large, me = this.m.me === null ? null : this.st(this.m.me), actifs = this.w.agents.flatMap((a, i) => (Math.floor(i / 3) === this.mienne && !a.out && !a.arrived ? [i] : [])), q = Math.sin(this.t * 0.16);
    if (this.ph === "fin" || this.fini || !actifs.length) return this.vueFin(q);
    const qui = me && !me.out && !me.arrived ? this.m.me! : actifs[0]!, M = this.ou.get(qui) ?? V(), ex = this.w.exits.map((i) => this.p(i, V())), cx = ex.length ? ex.reduce((a, p) => a + p.x, 0) / ex.length : M.x, b = this.but();
    if ((this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) && b) { const g = this.gens.get(qui), m = M.clone().lerp(b, 0.5), d = 4.6, s = g ? this.flanc(g, M) : 1; return { p: V(m.x + s * 2.6 + q * 0.5, m.y + 1.55, m.z + d * 0.8), c: V(m.x, m.y + 0.72, m.z), f: this.champ(1.45, 1.45, d * 1.1) }; }
    const depart = (me?.row ?? 0) < 0, l = depart ? (large ? 3.75 : 3.3) : 2.35, k = this.viseur ? this.viseur.force : 0, D = depart ? (large ? 8.6 : 10.9) : 7.8, mx = depart ? cx : M.x * 0.45 + cx * 0.55, p = V(mx + (depart ? 0.2 : 0.5) + q * 0.25, M.y + (large ? 2.7 : depart ? 4.9 : 4.1) - k * 0.6, M.z + (depart && !large ? 6.9 : 4.9) - k * 0.7), c = V(mx - (large ? 0.3 : 0.15), M.y + (large ? 0.95 : 0.4), M.z - 3.1); if (b && k) c.lerp(b, 0.22 * k); return { p, c, f: this.champ(l, large ? 2.1 : 2.6, D, 30, 66) * (1 - k * 0.06) };
  }
  private vueFin(q: number): Camera {
    const a = arrivee(this.w.rows), large = this.large; if (this.fini === "perdu") { const M = this.moi?.g.position ?? V(); return { p: V(M.x + 2.4 + q * 0.4, M.y + 1.5, M.z + 3.9), c: V(M.x - 0.2, M.y + 0.55, M.z), f: this.champ(1.3, 1.5, 4.6) }; }
    return { p: V(a.x + 0.7 + q * 1.1, a.y + 0.95, a.z + (large ? 5.4 : 6.2)), c: V(a.x - 0.02, a.y + (large ? 1.55 : 1.35), a.z), f: this.champ(large ? 2.6 : 1.75, 1.9, large ? 5 : 5.8) };
  }
  protected override change(p: Phase) { if (p === "question" && this.moi && this.moi.posture === "pret") { this.moi.passe("elan"); this.o.sound("souffle"); } }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0.3 : 1, L = this.lieu, g = this.w; this.monte += (this.monteV - this.monte) * (1 - Math.exp(-dt * 0.9)); const m = this.monte; this.mer.monte.value = m * 1.75; this.brume.u.bBase.value = -1.1 + m * 1.9; this.brume.u.bDens.value = 0.075 + m * 0.12; this.brume.u.bFond.value = 0.006 + m * 0.045; this.brume.u.bChaud.value.setRGB(1.02 - m * 0.62, 0.66 - m * 0.2, 0.38 + m * 0.1); this.brume.u.bFroid.value.setRGB(0.36 - m * 0.1, 0.54 - m * 0.16, 0.57 - m * 0.13); this.ciel.u.jour!.value = 1 - m * 0.72; L.lampe.intensity = L.plan.force * this.gain * (1 - m * 0.72); L.teinte.setScalar(1 - m * 0.25); for (const f of this.feux) (f.material as unknown as { uniforms: { f: { value: number } } }).uniforms.f.value = 0.22 * (1 - m); this.c.lueur.value = 0.9 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    const raf = 0.75 + 0.45 * Math.sin(t * 0.6) + 0.25 * Math.sin(t * 1.7 + 1); this.vent.set(3.3 * raf * b, 1.1, 1.6 * raf * b);
    // feuilles et rubans au vent
    this.feuilles.debut(); g.stones.forEach((s, i) => { if (s.seen || this.cache.has(i) || this.degage(i)) return; const ex = g.exits.includes(i), v = this.accroche !== null && g.exits[this.accroche] === i, p = this.p(i, A).add(B.set(0, 0.775, -0.385)), a = Math.max(0.03, (Math.sin(t * 2.1 + i * 1.7) * 0.12 + 0.13 * raf) * b); Q.setFromAxisAngle(B.set(1, 0, 0), -a * 1.6); Q2.setFromAxisAngle(Y, Math.sin(t * 1.3 + i) * 0.07 * b); this.feuilles.pose(p, 0, ex ? (v ? 1.02 : 0.94) : 0.9, Q2.multiply(Q)); }); this.feuilles.fin();
    { const a = arrivee(g.rows), n = 9; this.rubans.debut(); for (let i = 0; i < n; i++) { const k = (i + 0.7) / (n + 0.4), x = -1.66 + 3.32 * k; Q.setFromAxisAngle(B.set(1, 0, 0), (Math.sin(t * 2.4 + i * 0.8) * 0.16 + 0.18 * raf) * b); Q2.setFromAxisAngle(B.set(0, 0, 1), Math.sin(t * 1.9 + i) * 0.1 * b); this.rubans.pose(A.set(a.x + x, a.y + 2.58 - Math.sin(k * Math.PI) * 0.42, a.z - 1.28), 0, i % 2 ? 0.85 : 1.1, Q2.multiply(Q)); } this.rubans.fin(); }
    this.vol.avance(t); this.bougeGens(dt, t); this.bougeCercles(dt, t); this.souffles(dt);
  }
  private souffles(dt: number) { if (this.rnd() < dt * 1.6 * this.r.r.eclats && !this.o.reduced) { const M = this.cur.c; this.jette({ p: V(M.x + this.rnd(-6, -2), M.y + this.rnd(0.5, 3.2), M.z + this.rnd(-3, 2)), v: V(this.rnd(0.9, 1.6), this.rnd(-0.25, 0.05), this.rnd(0, 0.5)), vie: this.rnd(4, 6), taille: this.rnd(0.035, 0.06), c: this.rnd() > 0.5 ? KAKI : LIN, sorte: 3, poids: 0.008, frein: 0.02 }); } }
  private bougeGens(dt: number, t: number) {
    const picks = new Map(this.m.picks.map((q) => [q.seat, (q.choice as { pierre?: number } | null)?.pierre])), me = this.moi;
    for (const [i, c] of this.gens) { const a = this.st(i), k = c === me ? (this.accroche === null ? undefined : this.w.exits[this.accroche]) : picks.get(i), but = k !== undefined ? this.p(k, V()).add(V(0, 0.4, 0)) : V(c.g.position.x * 0.6, c.g.position.y + 1.2, c.g.position.z - 5); if (!this.joue_) c.vise.lerp(a.arrived ? V(c.g.position.x + 0.5, c.g.position.y + 1.6, c.g.position.z + 6) : but, 1 - Math.exp(-dt * 6)); if (!this.joue_ && k !== undefined && !a.arrived && !a.out) c.face(but); c.vent.copy(this.vent); c.avance(dt, t); }
    if (me && !this.joue_ && !this.st(me.i).out && !this.st(me.i).arrived && this.ph !== "recit") { const f = this.viseur?.force ?? 0; if (this.ph === "choix" || this.ph === "attente") me.passe(f > 0.2 ? "elan" : "pret"); }
  }
  private bougeCercles(dt: number, t: number) {
    const ok = this.ph === "choix" || this.ph === "question", b = this.but(), me = this.moi; this.cercles.forEach((c, i) => { const e = this.w.exits[i], on = ok && e !== undefined && !this.joue_, v = this.accroche === i, u = c.u; c.mesh.visible = on; if (!on) { u.k.value = 0; return; } this.p(e, c.mesh.position).y += 0.05; c.mesh.scale.setScalar(v ? 0.8 : 0.5 + Math.sin(t * 2.4 + i) * 0.02); u.ep0.value = v ? 1.25 : 0.62; u.k.value += ((v ? 1 : 0.94) - u.k.value) * (1 - Math.exp(-dt * (v ? 9 : 4))); u.c.value.lerp(v ? KAKI : LIN, 1 - Math.exp(-dt * 10)); u.f.value = v ? 1 : 0.55; c.mesh.rotation.y = v ? t * 0.5 : 0; });
    const but = ok && b && me ? (this.viseur ? 0.35 + 0.65 * this.viseur.force : this.ph === "question" ? 1 : 0.55) : 0; this.elanV += (but - this.elanV) * (1 - Math.exp(-dt * 10)); if (b && me && this.elanV > 0.03 && !this.joue_) this.elan.suit(lance(me.g.position.clone().add(V(0, 0.25, 0)), b.add(V(0, 0.12, 0)), 1.35), this.elanV, t); else this.elan.mesh.visible = false;
  }

  // ───── récit ─────
  protected override apres() { this.joue_ = false; for (const c of this.gens.values()) c.g.rotation.x = 0; }
  protected async raconte(ev: Fait[], next: SceneModel) {
    this.joue_ = true; const me = this.m.me, n = next.world as PiegesView, mien = ev.filter((e) => e.s === me), autres = ev.filter((e) => e.s !== me && e.s !== undefined && this.gens.has(e.s)), g = (e: Fait) => this.gens.get(e.s!)!;
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", (this.moi?.g.position ?? V()).clone().add(V(0, 2.1, 0))); await this.an.attend(700, true); }
    const suite = async (c: Candidat, e: Fait, moi: boolean) => {
      const p = e.t === undefined ? null : this.p(e.t, V());
      switch (e.k) {
        case "passe": case "suit": await this.bond(c, p!, e, moi); break;
        case "desamorce": await this.jalonne(c, e.t!, p!, moi); break;
        case "effondre": await this.cede(c, e.t!, p!, moi); break;
        case "glisse": await this.glisse(c, p!, moi); break;
        case "hesite": await this.doute(c, p!, moi); break;
        case "arrive": await this.touche(c, moi); break;
        case "sorti": c.passe("souffle"); if (moi) { this.o.sound("souffle"); await this.an.attend(900, true); } break;
        case "recule": { const a = n.agents[c.i]!, v = a.row < 0 ? V((c.i % 3 - 1) * 1.22, 0.02, 2.5) : this.p(a.row * n.width + a.col, V()); await this.saut(c, v, 420, 0.5, false); if (moi) this.dis("recule", v.clone().add(V(0, 1.9, 0))); c.passe("pret"); break; }
      }
    };
    const a = this.moi; if (a) for (const e of mien) await suite(a, e, true);
    // les deux équipiers partent ensemble, à une respiration d'écart
    const par = new Map<number, Fait[]>(); for (const e of autres) par.set(e.s!, [...(par.get(e.s!) ?? []), e]); if (par.size) { const vus = [...par.keys()].map((i) => this.gens.get(i)!.g.position), c = vus.reduce((s, v) => s.add(v), V()).divideScalar(vus.length); if (!mien.length) { this.conduit(); void this.va({ p: V(c.x + 1.3, c.y + 3.3, c.z + 4.6), c: V(c.x, c.y + 0.3, c.z - 1.6), f: this.champ(2.2, 2.2, 6.6) }, 600); } else if (this.libre) void this.va({ p: V(c.x + 1.3, c.y + 3.5, c.z + 4.7), c: V(c.x * 0.75, c.y + 0.25, c.z - 2), f: this.champ(2.2, 2.3, 7) }, 800); await Promise.all([...par].map(async ([i, l], k) => { await this.an.attend(140 + k * 330); for (const e of l) await suite(this.gens.get(i)!, e, false); })); } void g;
    if (ev.some((e) => e.k === "brume-tombe")) { this.clos = true; if (me === null ? n.agents.some((x, i) => Math.floor(i / 3) === this.mienne && x.arrived) : n.agents[me]!.arrived) { this.o.sound("voile"); this.monteV = 0.28; await this.final(true); return; }
      this.conduit(); const M = a?.g.position ?? V(); this.o.sound("voile"); this.monteV = 1; this.fini = "perdu"; for (const c of this.gens.values()) if (!n.agents[c.i]!.arrived) c.passe("triste"); void this.va({ p: V(M.x + 3.2, M.y + 2.4, M.z + 6.4), c: V(M.x, M.y + 0.6, M.z - 1), f: this.champ(2, 2, 7) }, 2600); await this.an.attend(2600, true); this.o.sound("defaite"); return; }
    const mate = n.agents.filter((_, i) => Math.floor(i / 3) === this.mienne); if (mate.every((x) => x.out || x.arrived)) await this.final(n.agents[me ?? 0]?.arrived ?? mate.some((x) => x.arrived));
  }
  /** Un bond : appui, vol, réception. Rend la main au contact. `tours` : sauts périlleux. */
  private async saut(c: Candidat, v: Vector3, ms: number, haut: number, vrille: boolean, suit?: (k: number, p: Vector3) => void) {
    const de = c.g.position.clone(), f = lance(de, v, haut * 2), p = V(); c.face(A.copy(v)); c.passe(vrille ? "vrille" : "vole"); this.o.sound("souffle"); this.fumee(de, 2, TERRE, 0.5);
    await this.an.joue(ms, (k) => { f(k, p); const r = vrille ? doux(MathUtils.clamp((k - 0.08) / 0.78, 0, 1)) * Math.PI * 2 : 0; c.g.rotation.x = r; p.y += 0.92 * (1 - Math.cos(r)); const s = -0.92 * Math.sin(r), a = c.g.rotation.y; p.x += Math.sin(a) * s; p.z += Math.cos(a) * s; c.g.position.copy(p); c.sol = Math.min(de.y, v.y) - 2; if (vrille && k > 0.8) c.passe("vole"); suit?.(k, p); }, droit); c.g.rotation.x = 0; c.g.position.copy(v); c.sol = v.y; c.passe("recoit"); this.ou.get(c.i)?.copy(v);
  }
  /** Le côté d'où filmer : celui où aucun équipier ne passe devant. */
  private flanc(c: Candidat, p: Vector3) { let g = 0, d = 0; for (const x of this.gens.values()) { if (x === c || Math.abs(x.g.position.z - p.z) > 3.4) continue; if (x.g.position.x > p.x) d++; else g++; } return d > g ? -1 : 1; }
  private retombe(v: Vector3, moi: boolean) { this.o.sound("coup"); this.fumee(v.clone().add(V(0, 0.05, 0.1)), moi ? 9 : 4, TERRE, 0.8); this.eclats(v.clone().add(V(0, 0.08, 0)), moi ? 12 : 5, moi ? 3 : 2, CRAIE); this.onde(v.clone().add(V(0, 0.07, 0)), OR, moi ? 5.2 : 3, 0.6); if (moi) this.secoue(0.34); }
  /** Bien jugé : on y va. La caméra file de côté, le soleil derrière ; au sommet du saut, le temps s'étire. */
  private async bond(c: Candidat, v: Vector3, e: Fait, moi: boolean) {
    if (!moi) { c.passe("elan"); await this.an.attend(200); await this.saut(c, v, 560, 0.75, false); this.retombe(v, false); this.allume(e.t!, false); await this.an.attend(260); c.passe("pret"); return; }
    const de = c.g.position.clone(), m = de.clone().lerp(v, 0.5), s = (this.cote = this.flanc(c, de)), cad = this.champ(1.55, 1.6, 4.5); c.passe("elan"); this.conduit(); void this.va({ p: V(de.x + s * 3.5, de.y + 0.75, de.z + 2.6), c: V(de.x, de.y + 0.85, de.z - 0.3), f: cad }, 420); await this.an.attend(400, true);
    const p0 = this.cur.p.clone(), c0 = this.cur.c.clone(); let lent = false; await this.saut(c, v, 760, 1.15, true, (k, p) => { if (!lent && k > 0.36) { lent = true; this.an.ralentit(0.2, 620); this.o.sound("voile"); } if (this.libre) { const q = doux(k); this.cur.p.lerpVectors(p0, A.set(v.x + s * 3.3, v.y + 1.0, v.z + 2.9), q); this.cur.c.lerpVectors(c0, B.set(p.x, Math.max(m.y + 0.85, p.y + 0.92 * Math.cos(c.g.rotation.x) - 0.1), p.z), Math.min(1, k * 2.4)); } });
    this.retombe(v, true); this.frappe(v.clone().add(V(0, 0.3, 0)), 0.5); this.allume(e.t!, true); this.dis("juste", v.clone().add(V(0, 1.75, 0))); void this.va({ p: V(v.x + s * 2.7, v.y + 1.15, v.z + 2.5), c: V(v.x, v.y + 0.85, v.z) }, 700, sort); await this.an.attend(620, true); c.passe("pret"); await this.an.attend(260, true);
  }
  /** La feuille s'envole en lumière, la lanterne du passage sûr prend. */
  private allume(i: number, moi: boolean) { const s = this.w.stones[i]!, p = this.p(i, V()); if (s.seen === "sure") return; this.m = { ...this.m, world: { ...this.w, stones: this.w.stones.map((x, k) => (k === i ? { ...x, seen: "sure" as const } : x)) } }; this.range_(); this.o.sound(moi ? "juste" : "clochette"); const q = p.clone().add(V(i % 2 ? 0.4 : -0.42, 0.35, -0.28)); this.lumiere(q, moi ? 13 : 6, OR); for (let k = 0; k < (moi ? 12 : 5); k++) this.jette({ p: p.clone().add(V(this.rnd(-0.2, 0.2), this.rnd(0.3, 0.8), -0.38)), v: V(this.rnd(-0.6, 0.9), this.rnd(0.9, 2.2), this.rnd(-0.3, 0.5)), vie: this.rnd(0.8, 1.6), taille: this.rnd(0.05, 0.09), c: k % 3 ? CRAIE : KAKI, sorte: 3, poids: 0.05, frein: 0.8 }); }
  /** La copie était fausse : il reste à l'abri, son jalon file et se plante ; le pilier s'effondre tout seul. */
  private async jalonne(c: Candidat, i: number, v: Vector3, moi: boolean) {
    c.face(v); c.passe("arme"); c.vise.copy(v); const de = c.g.position, s = this.flanc(c, de); if (moi) { this.conduit(); void this.va({ p: V(de.x + s * 1.15, de.y + 1.75, de.z + 2.5), c: V(v.x, v.y + 0.55, v.z), f: this.champ(1.5, 1.6, 4.4) }, 420); } await this.an.attend(moi ? 430 : 260, moi);
    c.passe("jette"); await this.an.attend(80); const o = this.piece(this.packs.pierres.geo.marque!, this.mat, { reflet: false }); this.s.add(o); const a = c.mains[1].getWorldPosition(V()), z = v.clone().add(V(0.05, 0.16, 0.12)), f = lance(a, z, moi ? 0.5 : 0.35), d = V(); this.o.sound("souffle");
    const p0 = this.cur.p.clone(), f0 = this.cur.f; await this.an.joue(moi ? 430 : 330, (k) => { f(k, o.position); f(Math.min(1, k + 0.03), d).sub(o.position); if (k > 0.96) d.set(0.1, -1, -0.25); o.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); if (moi && this.libre) { this.cur.p.lerpVectors(p0, A.set(v.x + s * 1.5, v.y + 1.35, v.z + 2.9), doux(k)); this.cur.f = MathUtils.lerp(f0, this.champ(1.15, 1.2, 3.4), doux(k)); } }, droit);
    this.o.sound("bois"); this.eclats(z, moi ? 14 : 6, 3, OR); this.lumiere(z, moi ? 10 : 5, OR); if (moi) { this.secoue(0.2); this.dis("marque", v.clone().add(V(0, 1.35, 0))); } await this.an.attend(moi ? 380 : 200, true); this.s.remove(o); await this.ecroule(i, v, moi); c.passe("pret");
  }
  /** Le pilier se fend, descend, se disloque et disparaît dans la mer de brume. */
  private async ecroule(i: number, v: Vector3, moi: boolean) {
    this.o.sound("fele"); this.secoue(moi ? 0.35 : 0.1); await this.an.joue(moi ? 360 : 240, (k) => { this.penche.set(i, k * 0.35); this.range_(); }, entre); this.cache.add(i); this.penche.delete(i); this.range_(); this.o.sound("tambour"); const G = this.packs.pierres.geo, n = Math.ceil((moi ? 11 : 4) * (0.5 + this.r.r.eclats * 0.5)); if (moi) { this.an.ralentit(0.45, 500); this.secoue(0.5); }
    for (let k = 0; k < n; k++) { const o = this.piece(G[`eclat-${k % 3}`]!, this.mat, { reflet: false }); o.castShadow = moi; o.scale.setScalar(this.rnd(0.65, moi ? 1.5 : 1.8)); o.position.copy(v).add(V(this.rnd(-0.42, 0.42), -0.12 - k * 0.07, this.rnd(-0.42, 0.42))); this.s.add(o); this.lache(o, V(this.rnd(-1.5, 1.5), this.rnd(0.2, 2.2), this.rnd(-0.9, 1.6)), V(this.rnd(-6, 6), this.rnd(-6, 6), this.rnd(-6, 6)), { r: 0.1, vie: this.rnd(1.2, 1.9), sol: -30 }); }
    this.fumee(v, moi ? 12 : 5, TERRE, 1.1); const bas = V(v.x, -1.3, v.z + 0.4); void this.an.attend(560).then(() => { this.fumee(bas, moi ? 9 : 4, BRUME, 1.7); this.onde(bas, BRUME, 6, 0.9); }); if (moi && this.libre) void this.va({ c: V(v.x, v.y - 0.55, v.z) }, 700); await this.an.attend(moi ? 1150 : 500, true); this.m = { ...this.m, world: { ...this.w, stones: this.w.stones.map((x, k) => (k === i ? { ...x, seen: "piege" as const } : x)) } }; this.cache.delete(i); this.range_();
  }
  /** Piège pris pour une pierre sûre : le pied se pose, la pierre s'enfonce, il rebondit chez lui. Un souffle s'en va. */
  private async cede(c: Candidat, i: number, v: Vector3, moi: boolean) {
    const de = c.g.position.clone(); c.passe("elan"); if (moi) { this.conduit(); void this.va({ p: V(de.x + this.flanc(c, de) * 3.1, de.y + 1.3, de.z + 2.7), c: V((de.x + v.x) / 2, v.y + 0.7, (de.z + v.z) / 2), f: this.champ(1.7, 1.7, 4.3) }, 380); } await this.an.attend(moi ? 320 : 180, moi); await this.saut(c, v.clone().add(V(0, 0, 0.18)), 480, 0.6, false); c.passe("vacille"); this.o.sound("fele"); await this.an.joue(420, (k) => { this.penche.set(i, k * 0.8); this.range_(); c.g.position.y = v.y - k * 0.24; }, entre);
    void this.ecroule(i, v, false); await this.saut(c, de, 520, 0.85, false); c.passe("recoit"); this.fumee(de, 4, TERRE, 0.6); if (moi) { this.o.sound("rate"); this.dis("souffle", de.clone().add(V(0, 1.75, 0)), 1); this.voile(0.45, 0.16, 0.08, 0.22); } await this.an.attend(560, moi); c.passe("pret"); this.ou.get(c.i)?.copy(de);
  }
  /** On connaît la pierre, mais la réponse manque : un faux départ. */
  private async glisse(c: Candidat, v: Vector3, moi: boolean) { await this.doute(c, v, moi); }
  /** Raté : rien ne part. Il allait bondir, il se retient ; un caillou roule du bord et la brume l'avale. */
  private async doute(c: Candidat, v: Vector3, moi: boolean) {
    const de = c.g.position.clone(); c.face(v); c.passe("elan"); if (moi) { this.conduit(); void this.va({ p: V(de.x + this.flanc(c, de) * 2.1, de.y + 1.35, de.z + 2.3), c: V(de.x, de.y + 0.85, de.z - 0.2), f: this.champ(1.05, 1.2, 3.1) }, 450); } await this.an.attend(300, moi); const d = v.clone().sub(de).setY(0).normalize().multiplyScalar(0.3); await this.an.joue(170, (k) => { c.g.position.copy(de).addScaledVector(d, k); }, sort); c.passe("vacille"); this.o.sound("rate"); if (moi) this.dis("rate", de.clone().add(V(0, 1.95, 0)));
    for (let k = 0; k < (moi ? 3 : 1); k++) { const o = this.piece(this.packs.pierres.geo[`eclat-${k}`]!, this.mat, { reflet: false }); o.scale.setScalar(0.17 + k * 0.05); o.position.copy(de).addScaledVector(d, 1.9).add(V(this.rnd(-0.15, 0.15), 0.04, 0)); this.s.add(o); this.lache(o, d.clone().multiplyScalar(1.5 + k * 0.5).setY(0.5), V(4, 2, 5), { r: 0.03, vie: 1.5, sol: -30 }); }
    await this.an.attend(moi ? 620 : 350, moi); await this.an.joue(260, (k) => { c.g.position.copy(de).addScaledVector(d, 1 - k); }, doux); c.passe("rate"); await this.an.attend(moi ? 620 : 200, moi); c.passe("pret");
  }
  /** L'autre rive : un dernier grand saut, puis le poing levé sous le portique. */
  private async touche(c: Candidat, moi: boolean) {
    const k = c.i % 3, z = this.bout(k); c.passe("elan"); const a = arrivee(this.w.rows), q0 = c.g.position.clone(), s = q0.x > z.x ? -1 : 1, P = V(z.x + s * 2.5, z.y + 0.75, z.z + 3.1); if (moi) { this.conduit(); void this.va({ p: V(q0.x + s * 2.7, q0.y + 1.0, q0.z + 3.3), c: V(q0.x, q0.y + 1.0, q0.z - 0.9), f: this.champ(1.6, 1.8, 4.6) }, 380); } await this.an.attend(moi ? 420 : 200, moi); let l = false; const p0 = this.cur.p.clone(), c0 = this.cur.c.clone(); void a;
    await this.saut(c, z, moi ? 900 : 640, 1.35, moi, (q, p) => { if (!moi) return; if (!l && q > 0.4) { l = true; this.an.ralentit(0.28, 500); } if (this.libre) { const k = doux(q); this.cur.p.lerpVectors(p0, P, k); this.cur.c.lerpVectors(c0, B.set(p.x, p.y + 0.92 * Math.cos(c.g.rotation.x), p.z - 0.3), Math.min(1, q * 2.4)); } }); this.retombe(z, moi); if (moi) { this.o.sound("gong"); this.dis("arrive", z.clone().add(V(0, 1.9, 0))); } await this.an.attend(moi ? 420 : 200, moi); c.face(V(z.x * 0.4, z.y, z.z + 8)); c.passe("poing"); await this.an.attend(moi ? 420 : 100, moi);
  }
  private async final(gagne: boolean) {
    this.fini = gagne ? "gagne" : "perdu"; this.range_(); if (!gagne) { this.o.sound("defaite"); for (const c of this.gens.values()) if (c.posture !== "souffle") c.passe("triste"); this.libre = false; await this.an.attend(1500, true); return; }
    this.conduit(); const v = this.vueFin(0); for (const c of this.gens.values()) if (c.posture === "poing") c.passe("joie"); this.o.sound("victoire"); void this.va({ p: v.p, c: v.c, f: v.f }, 1500); void this.confettis([KAKI, LIN, BRAISE, new Color(0.25, 0.5, 0.4)], arrivee(this.w.rows).add(V(0, 0, 0.5)), 3); await this.an.attend(2100, true); for (const c of this.gens.values()) if (c.posture === "joie") c.passe("poing");
  }
  /** Entrée : la caméra sort de la brume, longe les piliers, et vient se poser derrière eux. */
  protected override async arrive() {
    const v = (() => { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; })(), a = arrivee(this.w.rows), f = this.champ(2, 2.4, 6); this.o.sound("gong"); await this.plan({ p: V(3.4, -0.75, a.z + 6.5), c: V(-0.6, 0.7, a.z), f }, { p: V(2.3, 0.35, a.z + 9.5), c: V(-0.3, 1.6, a.z) }, 1500); await this.plan({ p: V(4.2, 1.0, -1.2), c: V(-1.2, 0.9, 1.8), f: this.champ(1.9, 2.2, 5.5) }, v, 1350); void Group;
  }
  protected override range() { this.lieu.detruit(); this.ciel.detruit(); this.mer.detruit(); this.elan.detruit(); this.cercles.forEach((c) => c.detruit()); for (const c of this.gens.values()) c.detruit(); }
}
