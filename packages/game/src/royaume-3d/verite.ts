import type { royaume } from "@p2/pedagogy/client";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, PointLight, Quaternion, Vector3 } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { Ressort, doux, droit, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { COULOIR, PORTE, PORTRAITS, REFLETS_COULOIR } from "./couloir";
import type { DitRoyaume } from "./types";

type Vue = royaume.VeriteView; type Fond = "salle" | "mur" | "ciel";
const K = [0, 1] as const, FONDS = ["salle", "mur", "ciel"] as const, NB = 8, cote = (k: number) => (k ? 1 : -1), MOI = V(0, 0, -1.55);
/** Les autres attendent dans l'intervalle, puis sur les côtés quand l'écran est large. */
const RANG: [number, number][] = [[-0.86, -2.1], [0.86, -2.1], [-2.25, -1.95], [2.25, -1.95], [3.0, -1.35]];
/** Devant une porte : où chacun se range quand sa voix compte. */
const FILE: [number, number][] = [[0, -1.72], [0.48, -1.95], [-0.48, -1.95], [0.86, -1.5], [-0.86, -1.5], [0.24, -1.2]];
const corde = (x: number) => 3.84 + 0.18 * (x / 1.2) ** 2;
/** Le haut de chaque bougie, sur l'arc d'une porte. */
const meche = (k: number, i: number) => { const a = Math.PI * (0.86 - (0.72 * i) / (NB - 1)), r = PORTE.arc + 0.115; return V(cote(k) * PORTE.x + Math.cos(a) * r, PORTE.h + 0.1 + Math.sin(a) * r + 0.185, PORTE.mur + 0.14); };
/** Chaque salle a sa lumière : on sent qu'on avance. */
const SALLES: [number, number, number][] = [[1, 1, 1], [1.02, 0.9, 0.94], [0.9, 1, 0.97], [1.04, 0.96, 0.8], [0.96, 0.91, 1.04], [1, 0.94, 0.88]];
const JETONS = ["ouvert", "brique", "verrou", "creux"] as const, M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), E = new Vector3(), HAUT = V(0, 1, 0), OR_CHAUD = new Color(1, 0.8, 0.45);

/**
 * La Double vérité, en volume. Un couloir, deux portes, une phrase chacune. On pousse celle qu'on croit ; la question
 * réussie, on se range devant et sa bougie s'allume. La table ouvre ensemble : la salle suivante, ou un mur de briques
 * qui tire la langue. Ratée, la main retombe : aucune bougie ne s'allume et rien d'autre ne bouge.
 */
export class VeriteScene extends CourScene {
  private battants: Mesh[] = []; /** Ouverture voulue de chaque porte, en radians : vers le fond, ou vers nous (négatif). */ private but = [0, 0]; private angle = [new Ressort(0, 60, 11), new Ressort(0, 60, 11)]; private fonds: Record<Fond, Mesh>[] = []; private flammes: InstancedMesh; private feu = Array.from({ length: NB * 2 }, () => ({ a: 0, b: 0 })); private jetons: InstancedMesh[] = []; private saute = new Map<number, number>(); private cachet: Mesh; private colonne: Mesh; private sceau: Mesh; private rais: Mesh[] = []; private chaude = new PointLight(0xffc676, 0, 7, 1.6); private vus: number[] = []; private joue_ = false; private gagne = false; private perdu = false; private regard: Vector3 | null = null; private chez: number | null = null; private ecrase = 0; private fete_ = false;
  constructor(r: Rendu, private packs: { couloir: Pieces; portes: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_COULOIR, 0xd9b48c, 0.52); this.installe(packs.couloir, COULOIR); this.assemble(packs.fete, PORTRAITS); this.s.background = new Color(0xf0cfa4); this.c.lisere.value.setRGB(1, 0.82, 0.6).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.6, 0.42, 0.3); this.c.r1c.value.setRGB(0.5, 0.36, 0.22);
    const G = packs.portes.geo, fin = r.r.niveau !== "legere", n = <X extends Mesh>(x: X) => { this.s.add(x); return x; }, inst = (k: string, c: number) => { const x = new InstancedMesh(G[k]!, this.mat, c); x.frustumCulled = false; x.receiveShadow = true; x.count = 0; return n(x); };
    for (const k of K) { const b = n(this.piece(G[`porte-${k}`]!, this.mat, { mobile: true, ombre: fin, reflet: true })); b.position.set(cote(k) * (PORTE.x + PORTE.l / 2), 0.015, PORTE.mur - 0.05); this.battants.push(b); this.fonds.push(Object.fromEntries(FONDS.map((f) => { const x = n(this.piece(G[`fond-${f}`]!, this.mat, { mobile: false, ombre: false, reflet: false })); x.position.set(cote(k) * PORTE.x, 0, PORTE.mur - (f === "mur" ? 0.1 : 0.32)); x.visible = false; return [f, x]; })) as Record<Fond, Mesh>); this.rais.push(n(this.rai(k))); }
    this.flammes = inst("flamme", NB * 2); for (const j of JETONS) this.jetons.push(inst(`jeton-${j}`, 20)); this.colonne = n(this.piece(G.colonne!, this.mat, { mobile: false, reflet: false })); this.cachet = n(this.piece(G.cachet!, this.mat, { reflet: false })); this.sceau = n(this.piece(G.sceau!, this.mat, { mobile: false, ombre: false, reflet: false })); this.sceau.visible = false; this.chaude.layers.enableAll(); this.s.add(this.chaude);
    r.grade = { ...r.grade, exposition: 0.62, halo: 0.2, saturation: 1.1 }; this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as { porte?: number; jure?: boolean }; }
  /** La lumière qui passe par une porte entrouverte : une nappe au sol, un voile debout. */
  private rai(k: number) {
    const s = cote(k), x = s * (PORTE.x - PORTE.l / 2), z = PORTE.mur + 0.1, l = s * 0.62, v = [[x, 0.045, z, 1], [x + l, 0.045, z, 1], [x - s * 0.42, 0.045, z + 2.1, 0], [x + l * 1.5, 0.045, z + 2.1, 0], [x, 0.05, z, 0.75], [x + l * 0.8, 0.05, z, 0.3], [x, PORTE.h, z, 0.6], [x + l * 0.8, PORTE.h, z, 0.2]] as const, g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(v.flatMap(([a, b, c]) => [a, b, c])), 3)); g.setAttribute("color", new BufferAttribute(new Float32Array(v.flatMap(([, , , f]) => [f, f * 0.78, f * 0.42])), 3)); g.setIndex([0, 1, 2, 1, 3, 2]); const m = new Mesh(this.tient(g), this.tient(new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, toneMapped: false }))); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; return m;
  }
  /** Le coussin du cachet : au premier plan, plus près sur un téléphone. */
  private get coussin() { return V(0, 0.6, this.large ? 0.35 : 1.2); }
  private montre(k: number, f: Fond | null) { for (const x of FONDS) this.fonds[k]![x].visible = x === f; }

  protected pose() {
    const w = this.w, me = this.m.me, q = this.coussin; this.chez = null; this.colonne.position.set(q.x, 0, q.z); this.cachet.position.copy(q); for (const k of K) { this.but[k] = 0; if (!this.fete_) this.montre(k, "salle"); } const [r, g, b] = SALLES[w.ouvertes % SALLES.length]!; this.lieu.teinte.setRGB(r, g, b); this.ecrase = 0;
    const autres = this.m.seats.filter((s) => s.i !== me).slice(0, Math.max(0, Math.min(this.r.r.agents, this.large ? 6 : 3) - 1)); this.vus = autres.map((s) => s.i); if (me !== null) { const a = this.enfant(me); a.place(MOI, 0); a.passe("droit"); a.humeur = "calme"; } for (const [i, a] of this.gens) a.g.visible = i === me || this.vus.includes(i);
    autres.forEach((s, k) => { const [x, z] = RANG[k]!, a = this.enfant(s.i); a.place(V(x, 0, z), -x * 0.12); a.passe(k % 2 ? "mains" : "droit"); a.humeur = "calme"; });
    // à « murmures », on voit où penchent les autres : ils se sont déjà approchés, et leurs bougies couvent
    const n = [0, 0]; for (const x of this.m.picks) { const p = (x.choice as { porte?: number } | null)?.porte; if (p !== 0 && p !== 1) continue; const a = this.gens.get(x.seat); if (a?.g.visible && x.seat !== me) { a.place(this.devant(p, n[p]! + 1), -cote(p) * 0.2); a.passe("regarde"); } n[p]!++; } this.feu.forEach((f, i) => { f.b = i % NB < Math.min(NB, n[Math.floor(i / NB)]!) ? 0.45 : 0; });
    this.chemin(w); if (this.ph === "fin") this.range_();
  }
  private devant(k: number, j: number) { const [x, z] = FILE[j % FILE.length]!; return V(cote(k) * PORTE.x - cote(k) * x, 0, z); }
  /** Le chemin parcouru : une salle ouverte brille, un mur est en briques, une égalité est un verrou ; puis les salles qui restent. */
  private chemin(w: Vue) {
    const l: (typeof JETONS)[number][] = [...w.traces.map((x) => (x.porte === null ? "verrou" : x.porte === x.vraie ? "ouvert" : "brique") as "ouvert"), ...Array.from({ length: Math.max(0, w.but - w.ouvertes) }, () => "creux" as const)], n = [0, 0, 0, 0], pas = Math.min(0.42, 2.2 / Math.max(1, l.length - 1)), e = Math.min(1.25, pas / 0.27);
    l.forEach((j, i) => { const x = (i - (l.length - 1) / 2) * pas, k = JETONS.indexOf(j), f = this.saute.get(i) ?? 1; M.compose(P.set(x, corde(x) - 0.15 * e, PORTE.mur + 0.21), Q.setFromAxisAngle(HAUT, (1 - f) * 6), E.setScalar(Math.max(0.01, e * f))); this.jetons[k]!.setMatrixAt(n[k]!++, M); }); this.jetons.forEach((x, k) => { x.count = n[k]!; x.visible = n[k]! > 0; x.instanceMatrix.needsUpdate = true; });
  }
  /** À l'écran de fin. */
  private range_() { if (this.gagne) for (const k of K) { this.montre(k, "ciel"); this.but[k] = 1.45; } this.cachet.visible = this.colonne.visible = false; this.sceau.visible = false; }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const p = (pick as { porte?: number } | null)?.porte; return typeof p === "number" ? p : null; }
  /** Dans l'ordre de la page : les deux portes, le cachet, puis les noms. */
  places(): Place[] {
    const l = K.map((k) => this.placeDe(V(cote(k) * PORTE.x, 1.45, PORTE.mur + 0.1), 0.72)); l.push(this.placeDe(this.coussin.add(V(0, 0.25, 0)), 0.27, this.cachet.visible, true));
    for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible && s.i !== this.m.me ? this.placeDe(a.g.position.clone().add(V(0, 1.6, 0)), 0.1, true, true) : { x: 0, y: 0, r: 1, vu: false, source: true }); } return l;
  }
  protected override change(p: Phase) { if (p === "fin") { const w = this.w; if (!this.gagne && !this.perdu) { this.gagne = w.ouvertes >= w.but; this.perdu = !this.gagne; this.range_(); } } }

  // ───── caméra ─────
  /** Décale le cadre pour que le couloir soit au milieu de ce que la planche laisse libre, à gauche. */
  private decale(v: Camera): Camera { const pan_ = Math.min(0.27 * this.W, 384) + 12, s = pan_ / this.W, d = v.p.distanceTo(v.c), x = -s * d * Math.tan((v.f * Math.PI) / 360) * (this.W / this.H); return { p: v.p.clone().setX(v.p.x + x), c: v.c.clone().setX(v.c.x + x), f: v.f }; }
  protected vueDe(): Camera {
    const L = this.large, at = this.accroche, s = at === null ? 0 : cote(at);
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return L ? { p: V(-s * 0.3, 1.5, 0.95), c: V(s * 0.95, 1.22, -2.9), f: this.champ(1.5, 1.35, 3.95) } : { p: V(-s * 0.25, 1.62, 0.9), c: V(s * 0.72, 1.12, -2.9), f: this.champ(0.98, 2.35, 3.8, 30, 66) };
    if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.4; return this.perdu ? { p: V(0.3 + q, 2.5, 4.9), c: V(0, 1.5, -3), f: this.champ(2.1, 2.2, 7.9) } : L ? { p: V(0.3 + q, 1.5, 2.3), c: V(0, 1.55, -2.6), f: this.champ(2.2, 1.65, 4.9) } : { p: V(0.1 + q, 1.45, 2.3), c: V(0, 1.6, -2.6), f: this.champ(1.62, 1.95, 4.9) }; }
    const k = this.viseur ? this.viseur.force : 0, v: Camera = L ? { p: V(s * k * 0.25, 2.1, 5.4 - k * 0.5), c: V(s * k * 0.25, 1.98, -3), f: this.champ(3.1, 2.55, 8.4 - k * 0.5) } : { p: V(s * k * 0.25, 2.3, 5.6 - k * 0.5), c: V(s * k * 0.3, 1.72, -3), f: this.champ(2.14, 2.6, 8.6, 30, 64) }; return L ? this.decale(v) : v;
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), L = this.lieu; L.lampe.intensity = L.plan.force * this.gain; const me = this.moi, at = this.accroche, actif = !this.joue_ && this.ph !== "fin" && this.ph !== "recit", f = this.viseur ? this.viseur.force : 0;
    // mon geste : je vais à la porte visée, je pousse, elle s'entrouvre
    if (actif && me) { const k = at, suspens = this.ph === "question" || (this.ph === "attente" && this.m.pick !== null); if (k !== this.chez) { this.chez = k; me.passe("droit"); if (k === null) { void me.va(MOI, 2.2).then(() => me.face(V(0, 0, 5))); } } for (const j of K) this.but[j] = j === k ? (suspens ? 0.36 : 0.05 + 0.3 * f) : 0; if (k !== null) { const x = cote(k) * (PORTE.x - 0.36), z = PORTE.mur + 0.42 - Math.sin(Math.max(0, this.angle[k]!.x)) * 0.62, v = P.set(x, 0, z), d = Math.hypot(me.g.position.x - x, me.g.position.z - z); if (d > 0.35 && !me.enRoute) { const but = v.clone(); void me.va(but, 2.4).then(() => { if (this.chez === k) me.passe(k ? "pousse-d" : "pousse-g"); }); } else if (!me.enRoute) { me.g.position.lerp(v, e(9)); me.face(V(x + (k ? 1.1 : -1.1), 0, z + 0.62)); me.passe(k ? "pousse-d" : "pousse-g"); } me.humeur = f > 0.25 || suspens ? "oh" : "calme"; } else if (!me.enRoute) { me.passe("droit"); me.humeur = "calme"; } }
    let chaud = 0, cx = 0; for (const k of K) { const a = this.angle[k]!.avance(dt, this.but[k]!), s = cote(k), q = Math.max(0, a), r = this.rais[k]!, n = MathUtils.clamp(q / 0.36, 0, 1); this.battants[k]!.rotation.y = -s * a; r.visible = n > 0.02 && this.fonds[k]!.mur.visible === false; (r.material as MeshBasicMaterial).color.copy(OR_CHAUD).multiplyScalar(0.62 * n * (1 + b * 0.05 * Math.sin(t * 7))); r.scale.set(1, 1, 1); if (q > chaud) { chaud = q; cx = s * (PORTE.x - PORTE.l * 0.35); } }
    this.chaude.position.set(cx, 1.35, PORTE.mur + 0.35); this.chaude.intensity += (Math.min(1.3, chaud) * 5.5 - this.chaude.intensity) * e(10);
    // les bougies des voix
    let n = 0; this.feu.forEach((x, i) => { x.a += (x.b - x.a) * e(x.b > x.a ? 12 : 7); if (x.a < 0.03) return; const q = meche(Math.floor(i / NB), i % NB), v = 1 + b * 0.12 * Math.sin(t * 15 + i * 2.1); M.compose(q, Q.setFromAxisAngle(HAUT, i), E.set(x.a * 1.25, x.a * v * 1.3, x.a * 1.25)); this.flammes.setMatrixAt(n++, M); }); this.flammes.count = n; this.flammes.visible = n > 0; this.flammes.instanceMatrix.needsUpdate = true;
    // le cachet : couché sur son coussin ; juré, il se dresse et attend ; la porte choisie porte le sceau
    const jure = !!this.choix.jure, c = this.cachet, leve = jure && this.ph !== "fin"; if (!this.joue_) { const q = this.coussin, y = q.y + (leve ? 0.16 + b * Math.sin(t * 2.6) * 0.025 : 0.015); c.position.lerp(P.set(q.x, y, q.z), e(9)); c.rotation.z += ((leve ? 0 : 0) - c.rotation.z) * e(9); c.rotation.y += leve ? dt * 1.4 * b : (0 - c.rotation.y) * e(6); } const voulu = jure && at !== null && this.ph !== "fin" && !this.joue_; if (voulu && !this.sceau.visible) { this.sceau.visible = true; this.ecrase = 0.001; this.o.sound("sceau"); } if (!voulu && !this.joue_) this.sceau.visible = false;
    if (this.sceau.visible) { const k = at ?? this.chez ?? 0; this.ecrase = Math.min(1, this.ecrase + dt / 0.16); const q = this.battants[k]!, u = this.ecrase, s = cote(k); P.set(-s * PORTE.l * 0.5, 2.24, 0.06).applyAxisAngle(HAUT, q.rotation.y).add(q.position); this.sceau.position.copy(P); this.sceau.rotation.set(0, q.rotation.y, 0.12 * s); this.sceau.scale.setScalar(1.15 * (1 + (1 - u) * 1.4)); }
    // chacun regarde ce qui se passe
    const but = this.regard ?? (at !== null ? V(cote(at) * PORTE.x, 1.3, -2.4) : null); for (const [i, a] of this.gens) { const mien = i === this.m.me; a.vise.lerp(this.ph === "fin" ? V(a.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.4, 3) : this.regard ? this.regard : mien ? (at !== null ? V(cote(at) * 0.35, 1.25, -0.4) : V(Math.sin(t * 0.5) * 1.3, 1.5, 2.6)) : but ?? V(a.g.position.x * 0.6 + Math.sin(t * 0.33 + i * 2) * 1.1, 1.4, 2.4), e(6)); }
    this.bougeGens(dt, t); this.bougeFete(dt, t);
  }

  // ───── récit de la manche ─────
  protected override async arrive() {
    const L = this.large; this.tous("droit", "calme"); await this.plan(L ? { p: V(-2.6, 1.5, 3.4), c: V(-0.6, 1.7, -3), f: 46 } : { p: V(-0.5, 1.5, 1.9), c: V(-1.0, 1.75, -3), f: 60 }, L ? { p: V(1.2, 1.6, 2.6), c: V(0.9, 1.7, -3) } : { p: V(0.45, 1.5, 1.7), c: V(0.95, 1.75, -3) }, 1150, doux); this.tous("salut", "calme"); await this.va(this.vueDe(), 1400, doux);
  }
  protected override apres() { this.joue_ = false; this.regard = null; }
  private face_(l = 2.1): Camera { return this.large ? { p: V(0.2, 1.75, 3.0), c: V(0, 1.72, -3), f: this.champ(3.1, 2.15, 6) } : { p: V(0.1, 1.85, 4.4), c: V(0, 1.75, -3), f: this.champ(l, 2.3, 7.4, 30, 64) }; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, mien = ev.find((e) => e.k === "voix" && e.s === me), rate = ev.find((e) => e.k === "rate" && e.s === me), fin = ev.find((e) => e.k === "bonne-porte" || e.k === "mauvaise-porte" || e.k === "portes-closes"), w1 = next.world as Vue; this.feu.forEach((f) => { f.b = 0; }); this.joue_ = true;
    const poids = [0, 0]; for (const e of ev) if (e.k === "voix") poids[e.t!]! += e.n ?? 1; const plein = Math.max(NB, ...poids), rang = [0, 0], cire = [0, 0], allume = (k: number, n: number) => { const de = cire[k]!; cire[k] = de + n; const a = Math.ceil((de * NB) / plein), b = Math.ceil((cire[k]! * NB) / plein); for (let i = a; i < b; i++) { this.feu[k * NB + i]!.b = 1; this.eclats(meche(k, i), 5, 1.1, T.flamme); } };
    if (mien) await this.maVoix(mien, allume, rang); else if (rate) await this.monRate(); this.but = [0, 0]; if (this.accroche !== null) this.accroche = null;
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 1.9, -1)); await this.an.attend(900, true); }
    for (const e of ev) if (e.k === "rate" && e.s !== me) { const a = this.gens.get(e.s!); a?.passe("oups"); if (a) a.humeur = "moue"; }
    const eux = ev.filter((e) => e.k === "voix" && e.s !== me); if (eux.length) await this.leursVoix(eux, allume, rang, !mien && !rate); if (!fin) return;
    const k = fin.t!; if (fin.k === "bonne-porte") await this.bonne(k, w1, next); else if (fin.k === "mauvaise-porte") await this.mauvaise(k, w1); else await this.closes(w1);
    if (w1.ouvertes < w1.but && !next.can && me !== null) await this.defaite();
  }
  /** Je prends ma place devant ma porte, et ma bougie s'allume ; jurée, il y en a deux. */
  private async maVoix(e: Fait, allume: (k: number, n: number) => void, rang: number[]) {
    const k = e.t!, a = this.moi!, L = this.large, s = cote(k); this.conduit(); this.regard = null; void this.va(L ? { p: V(s * 0.1, 1.55, 1.5), c: V(s * 1.05, 1.75, -3), f: 46 } : { p: V(s * 0.45, 1.55, 1.75), c: V(s * 1.12, 1.9, -3), f: 60 }, 720); this.but[k] = 0; this.o.sound("porte"); a.passe("droit"); a.humeur = "calme"; await a.va(this.devant(k, rang[k]!++), 2.3); a.face(V(a.g.position.x - s * 0.5, 0, 4)); a.passe("voix"); a.humeur = "joie"; await this.an.attend(260, true); this.regard = meche(k, 2);
    allume(k, e.n ?? 1); this.o.sound("flamme"); this.lumiere(meche(k, 1), 5, T.flamme); if (e.n === 2) { this.dis("double", V(s * PORTE.x, 2.5, -2.4)); this.o.sound("sceau"); } this.foule?.acclame(1); await this.an.attend(e.n === 2 ? 900 : 620, true); this.sceau.visible = false; this.regard = null;
  }
  /** Raté : ma main retombe, la porte se referme d'elle-même, je reviens à ma place. Aucune bougie, rien d'autre. */
  private async monRate() {
    const a = this.moi; this.conduit(); this.accroche = null; this.sceau.visible = false; if (!a) return; const s = a.g.position.x < 0 ? -1 : 1; this.but = [0, 0]; a.passe("oups"); a.humeur = "moue"; a.face(V(a.g.position.x - s * 0.8, 0, 2)); this.o.sound("faux"); void this.va(this.large ? { p: V(s * 0.1, 1.6, 2), c: V(s * 0.6, 1.35, -3), f: 46 } : { p: V(s * 0.2, 1.6, 2.1), c: V(s * 0.55, 1.5, -3), f: 60 }, 700); this.dis("rate", this.tete(this.m.me ?? undefined, 1.75)); await this.an.attend(850, true); this.o.sound("bois"); await a.va(MOI, 1.7); a.face(V(0, 0, 5)); a.passe("droit"); await this.an.attend(250, true);
  }
  /** Ceux qui ont réussi vont se ranger, tous ensemble, et leurs bougies s'allument l'une après l'autre. */
  private async leursVoix(l: Fait[], allume: (k: number, n: number) => void, rang: number[], seul: boolean) {
    if (seul) this.conduit(); void this.va(this.face_(), 800); const vus = l.filter((e) => this.vus.includes(e.s!)), caches = l.filter((e) => !this.vus.includes(e.s!)); await Promise.all([...vus.map(async (e, i) => { await this.an.attend(i * 130, true); const a = this.gens.get(e.s!)!, k = e.t!, v = this.devant(k, rang[k]!++); a.passe("droit"); await a.va(v, 2.5); a.face(V(v.x * 0.6, 0, 4)); a.passe("voix"); a.humeur = "joie"; allume(k, e.n ?? 1); this.o.sound("flamme"); }), (async () => { await this.an.attend(500, true); const pas = Math.min(160, 1100 / Math.max(1, caches.length)); for (const e of caches) { allume(e.t!, e.n ?? 1); await this.an.attend(pas, true); } })()]); await this.an.attend(480, true);
  }
  private async verite(w: Vue, ms: number) { if (w.passee) this.dis("vrai", V(0, 2.45, -2)); await this.an.attend(ms, true); }
  /** Le nouveau jeton se retourne au bout de la corde. */
  private jeton(w: Vue) { const i = w.traces.length - 1; if (i < 0) return; this.saute.set(i, 0); void this.an.joue(620, (k) => { this.saute.set(i, 1 + 0.35 * Math.sin(k * Math.PI) - (1 - k) ** 3); this.chemin(w); }, droit).then(() => { this.saute.clear(); this.chemin(w); }); }
  private ecarte(k: number) { for (const [i, a] of this.gens) if (a.g.visible && Math.abs(a.g.position.x - cote(k) * PORTE.x) < 0.75) void a.va(V(a.g.position.x + (i % 2 ? 0.12 : -0.12), 0, Math.max(a.g.position.z, -1.25) + 0.1), 2.6).then(() => a.face(V(cote(k) * PORTE.x, 0, -1.2 + 4))); }
  /** La porte s'ouvre en grand, la lumière entre, et toute la table s'engouffre dans la salle suivante. */
  private async bonne(k: number, w: Vue, next: RegleModel) {
    const s = cote(k), fin = w.ouvertes >= w.but, x = V(s * PORTE.x, 1.3, PORTE.mur + 0.2), L = this.large; this.conduit(); this.montre(k, fin ? "ciel" : "salle"); await this.va(L ? { p: V(s * 0.1, 1.6, 2.5), c: V(s * 0.8, 1.55, -3), f: 46 } : { p: V(s * 0.35, 1.65, 3.2), c: V(s * 0.85, 1.65, -3), f: 58 }, 560); this.regard = x; this.but[k] = 1.5; this.o.sound("porte"); await this.an.attend(260, true); this.o.sound("couronne"); this.secoue(0.18); this.lumiere(x, 9, T.or); this.eclats(x, 26, 3, T.or); this.onde(V(s * PORTE.x, 0.06, -2.3), T.or, 4, 0.7); this.foule?.acclame(2.6); this.jeton(w);
    for (const [, a] of this.gens) if (a.g.visible) { a.passe(a.fete); a.humeur = "joie"; } this.dis(fin ? "sortie" : "salle", V(s * 0.3, 3.0, -2.6), w.ouvertes + 1); if (fin) { this.gagne = true; await this.an.attend(700, true); await this.verite(w, 1700); await this.sortie(); return; }
    await this.an.attend(760, true); await this.verite(w, 2050);
    // on entre : la caméra passe la porte, un souffle de lumière, et l'on débouche dans un couloir d'une autre couleur
    for (const [, a] of this.gens) if (a.g.visible) { a.passe("court"); void a.va(V(s * PORTE.x, 0, PORTE.mur - 1.4), 4.2); } this.o.sound("glisse"); await this.va({ p: V(s * PORTE.x, 1.45, -1.0), c: V(s * PORTE.x, 1.3, -5), f: L ? 54 : 66 }, 620, entre); this.frappe(V(s * PORTE.x, 1.3, -5), 0.9); this.voile(1, 0.93, 0.74, 1); await this.va({ p: V(s * PORTE.x, 1.4, -3.5), c: V(s * PORTE.x, 1.3, -6) }, 240, droit);
    this.m = next; this.feu.forEach((f) => { f.a = f.b = 0; }); for (const a of this.angle) { a.x = a.v = 0; } this.pose(); this.voile(1, 0.93, 0.74, 1); this.regard = null; this.ph = "choix"; const v = this.vueDe(); this.ph = "recit"; await this.plan({ p: V(v.p.x, 1.6, 7.6), c: V(v.c.x, 1.5, -3), f: v.f + 8 }, v, 900, sort);
  }
  /** La porte claque vers nous : derrière, un mur peint qui tire la langue. On sursaute, puis on rit. */
  private async mauvaise(k: number, w: Vue) {
    const s = cote(k), L = this.large; this.conduit(); this.montre(k, "mur"); this.ecarte(k); await this.va(L ? { p: V(s * 0.0, 1.6, 2.5), c: V(s * 0.85, 1.5, -3), f: 44 } : { p: V(s * 0.25, 1.65, 3.1), c: V(s * 0.9, 1.6, -3), f: 57 }, 560); this.o.sound("porte"); const r = this.angle[k]!; await this.an.joue(240, (q) => { r.x = 0.03 * Math.sin(q * 20); r.v = 0; }, droit); this.but[k] = -1.75; r.v = -9; await this.an.attend(200, true); this.o.sound("sceau"); this.secoue(0.45); this.frappe(V(s * PORTE.x, 1.4, -3), 0.4); this.fumee(V(s * PORTE.x, 0.5, -2.7), 7, T.poudre, 0.7); this.regard = V(s * PORTE.x, 1.4, -3); this.jeton(w);
    for (const [, a] of this.gens) if (a.g.visible) { a.passe("oups"); a.humeur = "oh"; } this.dis("mur", V(s * 0.3, 3.0, -2.6)); await this.an.attend(900, true); this.regard = null; this.foule?.acclame(1.5); for (const [i, a] of this.gens) if (a.g.visible) { a.face(V(a.g.position.x * 0.6, 0, 4)); a.passe(i % 2 ? "joues" : "tourne"); a.humeur = "joie"; } await this.verite(w, 2050); this.but[k] = 0; this.o.sound("porte"); await this.an.attend(420, true);
  }
  /** Autant de voix de chaque côté : les deux verrous claquent, les portes tremblent, personne n'entre. */
  private async closes(w: Vue) {
    this.conduit(); await this.va(this.face_(), 500); this.o.sound("sceau"); this.secoue(0.3); this.jeton(w); this.dis("clos", V(0, 3.0, -2.6)); await this.an.joue(420, (q) => { for (const k of K) { this.angle[k]!.x = 0.05 * Math.sin(q * 30) * (1 - q); this.angle[k]!.v = 0; } }, droit); for (const [i, a] of this.gens) if (a.g.visible) { a.passe(i % 2 ? "mains" : "regarde"); a.humeur = "oh"; } await this.an.attend(300, true); await this.verite(w, 2050);
  }
  /** La dernière porte donnait sur le jardin : les deux s'ouvrent, et la cour fait la fête devant. */
  private async sortie() {
    this.fete_ = true; for (const k of K) { this.montre(k, "ciel"); this.but[k] = 1.45; } this.o.sound("victoire"); this.cachet.visible = this.colonne.visible = this.sceau.visible = false; this.regard = null; const a = this.moi; if (a) { a.passe("bravo"); await a.va(V(0, 0, -1.55), 2.8); a.face(V(0, 0, 5), true); } void this.confettis(PAPIERS, V(0, 0, -1.2), 3.2); const ok = this.fete([V(-PORTE.x, 0, PORTE.mur + 0.1), V(PORTE.x, 0, PORTE.mur + 0.1), V(-1.75, 0, -1.9), V(1.75, 0, -1.9), V(2.4, 0, -1.5)], 1500, { couronne: false, moi: "signe", eux: "signe" }); await this.va(this.vueFin(), 1000); await ok; this.ph = "fin";
  }
  private async defaite() {
    this.perdu = true; this.fete_ = false; this.o.sound("defaite"); this.cachet.visible = this.colonne.visible = this.sceau.visible = false; this.feu.forEach((f) => { f.b = 0; }); const l = [...this.gens.values()].filter((a) => a.g.visible), me = this.moi; await Promise.all(l.map((a, i) => { const [x, z] = a === me ? [0, -1.5] : RANG[i % RANG.length]!; return a.va(V(x, 0, z), 2.2).then(() => a.face(V(x * 0.7, 0, 5))); })); this.tous("salut", "calme"); await this.va(this.vueFin(), 1000); await this.an.attend(600, true); this.ph = "fin";
  }
  private vueFin(): Camera { const p = this.ph; this.ph = "fin"; const v = this.vueDe(); this.ph = p; return v; }
}
