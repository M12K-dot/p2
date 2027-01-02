import { royaume } from "@p2/pedagogy/client";
import { Color, Group, InstancedMesh, MathUtils, Matrix4, Mesh, PointLight, Quaternion, Vector3, type BufferGeometry } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { Ressort, doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import { matiere } from "../trois-d/matiere";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place, Visee } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { GRADINS, REFLETS, ROSE, SALLE } from "./salle";
import type { DitRoyaume } from "./types";

const N = royaume.COTE, CASE = 0.62, DESSUS = 0.24, PIECES = ["cloche", "plume", "cle"] as const, PENTE = 0.95, MINI = 0.145, COUSSIN = 0.3;
const ou = (c: number, h = 0) => V(((c % N) - 1.5) * CASE, DESSUS + h, (Math.floor(c / N) - 1.5) * CASE), source = (p: number) => V((p - 1) * 0.8, COUSSIN, 2.02);
/** Places de la cour, derrière le plateau : soi au milieu, les autres de part et d'autre. */
const MOI = V(0, 0, -1.92), RANG: [number, number][] = [[-1.16, -2.34], [1.16, -2.34], [-2.16, -2.5], [2.16, -2.5], [-3.1, -2.3], [3.1, -2.3], [3.95, -1.9]];
type Lampion = { g: Group; clair: Mesh; nuit: Mesh; verre: ReturnType<typeof matiere>; lueur: { value: number }; flamme: Mesh; /** Allumée : 1. */ but: number; a: number; r: Ressort; v: number };
type Vue = royaume.InconnuView;
const M = new Matrix4(), Q = new Quaternion(), E = new Vector3(), P = new Vector3();

/**
 * Le Jeu inconnu, en volume. On tient une pièce au-dessus d'une case ; la question réussie, elle tombe, et les quatre
 * lanternes disent ce qu'elles savent. Ratée, elle retourne sur son coussin : rien ne bouge sur le plateau.
 */
export class InconnuScene extends CourScene {
  private pieces = new Map<number, { o: Mesh; p: number; r: Ressort }>(); private mienne: Mesh[] = []; private marque: Mesh; private buts: Mesh[] = []; private lampes: Lampion[] = []; private chaude = new PointLight(0xffb45a, 0, 7, 1.7); private instances: InstancedMesh[] = []; private pop = new Map<string, number>(); private lutrins = new Map<number, Mesh>(); private vus: number[] = []; private sceptre: Mesh; private tenue = 0; private hante = V(); private gagne = false; private perdu = false; private joue_ = false; private prise: number | null = null; private brumeT = 0; private regard: Vector3 | null = null;
  constructor(r: Rendu, private packs: { salle: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS); this.installe(packs.salle, SALLE, ROSE); this.assemble(packs.fete, GRADINS); const G = packs.jeu.geo, fixe = (k: string, p: Vector3) => { const x = this.piece(G[k]!, this.mat, { mobile: false, ombre: k !== "portique" || fin, reflet: k === "portique" }); x.position.copy(p); this.s.add(x); return x; }, fin = r.r.niveau !== "legere";
    fixe("plateau", V()); fixe("portique", V(0, 0, -2.86)); const coussins = new InstancedMesh(G.coussin!, this.mat, 3); coussins.frustumCulled = false; coussins.castShadow = fin; coussins.receiveShadow = true; this.s.add(coussins); for (let p = 0; p < 3; p++) { coussins.setMatrixAt(p, M.makeTranslation((p - 1) * 0.8, 0, 2.02)); const x = this.piece(G[PIECES[p]!]!, this.mat, { reflet: false }); this.mienne.push(x); this.s.add(x); }
    this.marque = this.piece(G.cadre!, this.mat, { mobile: false, ombre: false, reflet: false }); this.marque.visible = false; this.s.add(this.marque); for (let i = 0; i < 4; i++) { const x = this.piece(G.cadre!, this.mat, { mobile: false, ombre: false, reflet: false }); x.visible = false; this.buts.push(x); this.s.add(x); }
    for (let i = 0; i < 4; i++) { const g = new Group(), lueur = { value: 0.03 }, verre = this.tient(matiere({ ...this.c, lueur }, { fin: r.r.fin })), t = (i - 1.5) / 1.5, flamme = this.piece(G.flamme!, verre, { ombre: false, mobile: false, reflet: false }); flamme.position.y = -0.62; const clair = this.piece(G.verre!, verre, { mobile: false, ombre: false, reflet: false }), nuit = this.piece(G.nuit!, this.mat, { mobile: false, ombre: false, reflet: false }); g.add(this.piece(G.cage!, this.mat, { mobile: fin, ombre: fin, reflet: false }), clair, nuit, flamme); g.position.set(t * 1.06, 2.66 + 0.34 * (1 - (t * 0.6) ** 2) - 0.02, -2.86); g.scale.setScalar(1.08); this.s.add(g); this.lampes.push({ g, clair, nuit, verre, lueur, flamme, but: 0, a: 0, r: new Ressort(0, 34, 1.6), v: 0 }); }
    this.chaude.position.set(0, 1.9, -2.3); this.chaude.layers.enableAll(); this.s.add(this.chaude); this.sceptre = this.piece(G.sceptre!, this.mat, { ombre: fin, reflet: false }); this.s.add(this.sceptre);
    const inst = (g: BufferGeometry, n: number) => { const x = new InstancedMesh(g, this.mat, n); x.frustumCulled = false; x.receiveShadow = true; x.visible = false; this.s.add(x); this.instances.push(x); return x; }; for (let p = 0; p < 3; p++) inst(G[`mini-${p}`]!, 16 * RANG.length); inst(G.veilleuse!, 4 * RANG.length);
    this.pose(); for (const l of this.lampes) { l.a = l.but; l.v = l.but; } this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as { at?: number; p?: number }; }
  /** La pièce que l'élève tient : celle qu'il glisse, sinon celle de son choix. */
  private get tient_() { return this.prise ?? (typeof this.choix.p === "number" ? this.choix.p : null); }
  private neuve(p: number, c: number) { const o = this.piece(this.packs.jeu.geo[PIECES[p]!]!, this.mat, { reflet: false }); o.position.copy(ou(c)); o.rotation.y = this.biais(c); this.s.add(o); const x = { o, p, r: new Ressort(0, 190, 9) }; this.pieces.set(c, x); return x; }
  /** Chaque pièce est posée un peu de travers, toujours pareil. */
  private biais(c: number) { return Math.sin(c * 12.9) * 0.16; }

  protected pose() {
    const w = this.w, me = this.m.me; for (const [c, x] of [...this.pieces]) if (w.cases[c] !== x.p) { this.s.remove(x.o); this.pieces.delete(c); } w.cases.forEach((p, c) => { if (p !== null && !this.pieces.has(c)) this.neuve(p, c); });
    this.allume(w.lanternes, true); const autres = this.m.seats.filter((s) => s.i !== me).slice(0, Math.max(0, Math.min(this.r.r.agents, this.large ? 6 : 3) - 1)); this.vus = autres.map((s) => s.i);
    if (me !== null) { const a = this.enfant(me); if (!a.enRoute) a.place(MOI, 0); a.passe("sceptre"); a.humeur = "calme"; } for (const [i, a] of this.gens) a.g.visible = i === me || this.vus.includes(i); for (const [i, l] of this.lutrins) l.visible = this.vus.includes(i);
    autres.forEach((s, k) => { const [x, z] = RANG[k]!, a = this.enfant(s.i), cap = -x * 0.09; a.place(V(x, 0.2, z), cap); a.passe(k % 2 ? "mains" : "droit"); a.humeur = "calme"; let l = this.lutrins.get(s.i); if (!l) { l = this.piece(this.packs.jeu.geo.lutrin!, this.mat, { mobile: false, ombre: this.r.r.niveau !== "legere", reflet: false }); this.lutrins.set(s.i, l); this.s.add(l); } l.position.set(x + Math.sin(cap) * 0.6, 0, z + Math.cos(cap) * 0.6); l.rotation.y = cap; l.updateMatrixWorld(); }); this.minis(w);
    this.buts.forEach((b) => { b.visible = false; }); if (w.but && this.m.can === false && (this.gagne || this.perdu)) this.montreBut(w);
  }
  /** Les petits plateaux des autres : une seule passe par sorte de pièce. */
  private minis(w: Vue) {
    const n = [0, 0, 0, 0]; for (const i of this.vus) { const l = this.lutrins.get(i), v = w.autres[i]; if (!l || !v) continue; v.cases.forEach((p, c) => { if (p === null) return; const k = this.pop.get(`${i}/${c}`) ?? 1; this.sur(l, ((c % N) - 1.5) * MINI, 0.018 + (1 - Math.min(1, k)) * 0.3, (Math.floor(c / N) - 1.5) * MINI, 1.22 * k); this.instances[p]!.setMatrixAt(n[p]!++, M); }); for (let q = 0; q < (v.lanternes ?? 0); q++) { this.sur(l, (q - 1.5) * MINI, 0.045, -MINI * 2 - 0.1, 1); this.instances[3]!.setMatrixAt(n[3]!++, M); } }
    this.instances.forEach((x, k) => { x.count = n[k]!; x.visible = n[k]! > 0; x.instanceMatrix.needsUpdate = true; });
  }
  private sur(l: Mesh, x: number, y: number, z: number, e: number) { P.set(x, y * Math.cos(PENTE) - z * Math.sin(PENTE) + 0.5, y * Math.sin(PENTE) + z * Math.cos(PENTE) + 0.02); Q.setFromAxisAngle(V(1, 0, 0), PENTE); M.compose(P, Q, E.setScalar(Math.max(0.001, e))).premultiply(l.matrixWorld); }
  private allume(n: number | null, net = false) { this.lampes.forEach((l, i) => { l.but = n !== null && i < n ? 1 : 0; if (net && this.o.reduced) l.a = l.but; }); }
  /** Les cases que le but demandait : celles que l'élève a le mieux remplies. */
  private montreBut(w: Vue) { if (!w.but) return; const f = royaume.FORMES[w.but.forme]!, note = (l: readonly number[]) => { const p = l.map((c) => w.cases[c]).filter((x) => x !== null && x !== undefined); return w.but!.meme ? Math.max(...[0, 1, 2].map((k) => p.filter((x) => x === k).length)) : p.length; }, l = [...f].sort((a, b) => note(b) - note(a))[0]!; l.forEach((c, i) => { const b = this.buts[i]!; b.position.copy(ou(c, 0.012)); b.visible = true; }); }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const at = (pick as { at?: number } | null)?.at; return typeof at === "number" ? at : null; }
  override vise(v: Visee | null) { if (!v) { this.prise = null; return super.vise(null); } if (this.prise === null) { let b = 1e9; for (let p = 0; p < 3; p++) { const s = this.ecran(source(p).add(V(0, 0.22, 0))), d = Math.hypot(s.x - v.x0, s.y - v.y0); if (d < b) { b = d; this.prise = p; } } this.o.sound("glisse"); } return super.vise(v); }
  /** Dans l'ordre de la page : seize cases, trois pièces, puis les noms de la cour. */
  places(): Place[] {
    const w = this.w, p = this.tient_, l = Array.from({ length: N * N }, (_, c) => this.placeDe(ou(c), 0.27, w.cases[c] !== p)); for (let k = 0; k < 3; k++) l.push(this.placeDe(source(k).add(V(0, 0.2, 0)), 0.27, true, true));
    for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible ? this.placeDe(a.g.position.clone().add(V(0, 1.66, 0)), 0.1, true, true) : { x: 0, y: 0, r: 1, vu: false, source: true }); } return l;
  }
  protected override change(p: Phase) { if (p === "question") { this.moi?.passe("sceptre"); } }

  // ───── caméra : la plongée de l'échiquier ─────
  protected vueDe(): Camera {
    const L = this.large, at = this.accroche, pt = at === null ? V(0, DESSUS, 0) : ou(at);
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const p = V(pt.x * 0.45 + (L ? 0.5 : 0.35), 2.35, pt.z * 0.5 + 3.3); return { p, c: V(pt.x * 0.55, 0.72, pt.z * 0.55 - 0.55), f: this.champ(1.25, 1.0, 3.7, 30, 62) }; }
    if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.55; return this.perdu ? { p: V(0.5 + q, 3.3, 3.7), c: V(0, 0.55, -0.5), f: this.champ(1.6, 1.5, 4.7) } : L ? { p: V(0.45 + q, 1.35, 1.9), c: V(-0.1, 1.42, -2), f: this.champ(1.9, 1.32, 3.9) } : { p: V(0.3 + q, 1.3, 1.5), c: V(0, 1.45, -1.95), f: this.champ(1.24, 1.5, 3.5) }; }
    const k = this.viseur ? this.viseur.force : 0; return L ? { p: V(-0.35, 4.9 - k * 0.2, 6.5 - k * 0.3), c: V(-0.35, 1.06, -0.3), f: this.champ(2.7, 2.74, 7.6, 24, 58) } : { p: V(0, 5.5 - k * 0.25, 6.1 - k * 0.35), c: V(0, 0.73, 0.16), f: this.champ(1.6, 2.5, 7.4, 30, 62) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), L = this.lieu; L.lampe.intensity = L.plan.force * this.gain; let somme = 0;
    for (const [i, l] of this.lampes.entries()) { l.a += (l.but - l.a) * e(l.but ? 9 : 5); const f = l.a * (1 + b * (0.05 * Math.sin(t * 9 + i * 2) + 0.04 * Math.sin(t * 23 + i))); l.lueur.value = 0.03 + f * 0.3; l.flamme.visible = l.a > 0.1; l.clair.visible = l.a > 0.06; l.nuit.visible = !l.clair.visible; l.flamme.scale.set(1, 0.2 + 0.8 * l.a + b * 0.06 * Math.sin(t * 17 + i), 1); l.g.rotation.z = l.r.avance(dt) + b * Math.sin(t * 1.1 + i * 1.3) * 0.018; l.g.rotation.x = b * Math.sin(t * 0.9 + i) * 0.014; somme += l.a; }
    this.chaude.intensity = somme * 1.7;
    if (this.w.brume && this.w.lanternes === null && (this.brumeT -= dt) < 0) { this.brumeT = 0.24; const q = this.lampes[Math.floor(this.rnd(0, 4))]!.g.position; this.part.jette({ p: V(q.x + this.rnd(-0.3, 0.3), q.y - 0.5 + this.rnd(-0.2, 0.2), q.z + 0.3), v: V(this.rnd(-0.12, 0.12), 0.05, 0.04), vie: 2.6, taille: 0.42, c: T.brume, sorte: 2, grandit: 0.8, poids: -0.004, frein: 0.4 }); }
    for (const [c, x] of this.pieces) { const y = Math.max(0, x.r.avance(dt)); x.o.position.y = DESSUS + y; x.o.rotation.z = Math.sin(x.r.x * 6) * 0.05; void c; }
    // la pièce tenue flotte au-dessus de sa case ; les deux autres attendent sur leur coussin
    const p = this.tient_, at = this.accroche; if (!this.joue_) this.mienne.forEach((o, k) => { const s = source(k); let v = s, y = 0, q = 0.86; if (k === p && this.m.me !== null && this.ph !== "fin") { if (at !== null) { v = ou(at); y = (this.ph === "question" ? 0.34 : 0.2) + b * Math.sin(t * 2.6) * 0.03; q = 1; } else if (this.viseur) { v = this.auSol(this.viseur.x, this.viseur.y, DESSUS) ?? s; y = 0.26; q = 1; } else y = 0.1 + b * Math.abs(Math.sin(t * 2.4)) * 0.05; } const z = e(this.viseur && k === p ? 22 : 11); o.position.lerp(P.copy(v).setY(v.y + y), z); o.scale.setScalar(o.scale.x + (q - o.scale.x) * z); const ry = k === p && at === null && !this.viseur ? b * Math.sin(t * 1.5) * 0.35 : 0; o.rotation.set(0, o.rotation.y + (ry - o.rotation.y) * z, b * (k === p && at !== null ? Math.sin(t * 2.1) * 0.05 : 0)); });
    this.marque.visible = at !== null && p !== null && (this.ph === "choix" || this.ph === "question" || (this.ph === "attente" && this.m.pick !== null)); if (at !== null) { this.marque.position.copy(ou(at, 0.014)); this.marque.scale.setScalar(1 + b * 0.02 * Math.sin(t * 5)); }
    // la cour regarde ce qui se passe
    const but = this.regard ?? (at !== null ? ou(at, 0.3) : this.viseur ? this.mienne[p ?? 0]!.position : V(Math.sin(t * 0.4) * 0.7, 0.7, 1.2)); for (const [i, a] of this.gens) { a.vise.lerp(this.ph === "fin" ? V(a.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.4, 3) : i === this.m.me || this.regard ? but : V(a.g.position.x * 0.7 + Math.sin(t * 0.33 + i * 2) * 0.9, 0.7, 0.8), e(6)); }
    this.bougeGens(dt, t); this.bougeFete(dt, t); const a = this.moi, s = this.sceptre; s.visible = !!a; if (a) { const h = a.mains[1]; h.updateWorldMatrix(true, false); h.getWorldPosition(s.position); s.rotation.set(a.bassin.rotation.x * 0.8 + this.tenue + 0.06, 0, -0.16); s.position.y += 0.02; }
  }

  // ───── récit de la manche ─────
  protected override async arrive() {
    const L = this.large; this.tous("droit", "calme"); await this.plan(L ? { p: V(-1.9, 1.35, 1.6), c: V(0.2, 1.45, -2.4), f: 44 } : { p: V(-0.9, 1.5, 1.7), c: V(0.05, 1.62, -2.5), f: 58 }, { p: V(0.2, 1.7, 2.1), c: V(0, 1.5, -2.5) }, 950, droit); this.tous("salut", "calme"); await this.va(this.vueDe(), 1500, doux);
  }
  protected override apres() { this.joue_ = false; this.regard = null; this.tenue = 0; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, mien = ev.find((e) => e.k === "pose" && e.s === me), rate = ev.find((e) => e.k === "rate" && e.s === me), w1 = next.world as Vue;
    if (mien) await this.maPose(mien); else if (rate) await this.monRate();
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 1.9, -1)); await this.an.attend(900, true); }
    const eux = ev.filter((e) => e.k === "pose" && e.s !== me); for (const e of ev) if (e.k === "rate" && e.s !== me) { const a = this.gens.get(e.s!); a?.passe("oups"); if (a) a.humeur = "moue"; } if (eux.length) await this.leursPoses(eux, w1, !mien);
    for (const e of ev) if (e.k === "but-trouve") { if (e.s === me) { this.gagne = true; await this.trouve(w1); } else { const a = this.gens.get(e.s!); if (a?.g.visible) { a.passe(a.fete); a.humeur = "joie"; } this.dis("sien", this.tete(e.s, 1.75), undefined, e.s); this.o.sound("couronne"); await this.an.attend(500, true); } }
    if (ev.some((e) => e.k === "but-dit")) await this.finale(w1);
  }
  /** Le sceptre se lève, la pièce monte, puis elle tombe sur sa case ; ensuite seulement, les lanternes répondent. */
  private async maPose(e: Fait) {
    const c = e.t!, p = PIECES.indexOf(e.x as "cloche"), o = this.mienne[p]!, v = ou(c), a = this.moi!, L = this.large; this.joue_ = true; this.accroche = c; this.regard = o.position; this.conduit(); const cote = v.x > 0.1 ? -1 : 1;
    a.passe("ordonne"); a.humeur = "calme"; void this.va({ p: V(v.x * 0.5 + cote * 0.9, 1.85, v.z + 2.3), c: V(v.x * 0.72, 0.7, v.z * 0.6 - 0.45), f: L ? 42 : 58 }, 620); this.o.sound("saut"); await this.an.joue(560, (k) => { o.position.set(v.x, v.y + 0.3 + k * 0.5, v.z); o.scale.setScalar(1); o.rotation.set(-0.14 * k, k * 0.5, 0.1 * k); }, sort);
    await this.an.joue(190, (k) => { o.position.y = v.y + 0.8 * (1 - k); o.rotation.set(-0.14 * (1 - k), 0.5 * (1 - k) + this.biais(c) * k, 0.1 * (1 - k)); }, entre); const vieux = this.pieces.get(c); if (vieux) { this.s.remove(vieux.o); this.pieces.delete(c); } const x = this.neuve(p, c); x.r.x = -0.0; o.visible = false; o.position.copy(source(p)); o.scale.setScalar(0.01); this.o.sound("pose"); this.accroche = null;
    // le coup : la pierre tremble, les autres pièces sautent
    this.secoue(0.42); this.frappe(v, 0.5); this.an.ralentit(0.3, 260); this.onde(v.clone().setY(DESSUS + 0.02), T.or, 2.6, 0.5); this.lumiere(v.clone().add(V(0, 0.25, 0)), 7, T.or); this.eclats(v.clone().add(V(0, 0.06, 0)), 16, 2.6, T.or); this.fumee(v.clone().add(V(0, 0.05, 0)), 6, T.poudre, 0.55); for (const [k, y] of this.pieces) if (k !== c) { const d = ou(k).distanceTo(v); y.r.v += 1.5 * Math.exp(-d * 0.9); } await this.an.attend(420, true); o.visible = true;
    await this.lanternes(e.n!);
  }
  /** La caméra lève les yeux : une lanterne après l'autre. */
  private async lanternes(n: number) {
    const L = this.large, avant = this.lampes.filter((l) => l.but).length, a = this.moi; this.regard = V(0.35, 2.7, -0.9); this.o.sound("glisse"); await this.va(L ? { p: V(0.6, 1.8, 1.7), c: V(0, 1.62, -2.6), f: 46 } : { p: V(0.22, 1.95, 2.1), c: V(0, 1.66, -2.6), f: 59 }, 620); a?.passe("sceptre");
    if (n < 0) { for (const l of this.lampes) { l.but = 0; l.r.v += this.rnd(-0.8, 0.8); } for (let i = 0; i < 9; i++) { const q = this.lampes[i % 4]!.g.position; this.fumee(V(q.x, q.y - 0.45, q.z + 0.35), 3, T.brume, 0.8); } this.dis("brume", V(0, 2.35, -2.5)); await this.an.attend(1000, true); return; }
    for (let i = 0; i < 4; i++) { const l = this.lampes[i]!, on = i < n, q = V(l.g.position.x, l.g.position.y - 0.47, l.g.position.z + 0.2); if (on === !!l.but && !on) continue; if (on) { const neuve = !l.but; l.but = 1; l.a = neuve ? 0 : 0.35; l.r.v += i % 2 ? 1.5 : -1.5; this.o.sound("flamme"); if (neuve) { this.foule?.acclame(1.4); this.eclats(q, 12, 1.6, T.flamme); this.lumiere(q, 7, T.flamme); this.secoue(0.1); } await this.an.attend(neuve ? 330 : 190, true); } else { l.but = 0; l.r.v += 0.8; this.fumee(q, 3, T.poudre, 0.35); this.o.sound("bois"); await this.an.attend(220, true); } }
    this.dis("lanternes", V(0, 1.98, -2.2), n); if (a) { if (n > avant) { a.passe(a.fete); a.humeur = "joie"; } else if (n < avant) { a.passe("oups"); a.humeur = "oh"; } else { a.passe("sceptre"); a.humeur = "calme"; } } await this.an.attend(n > avant ? 1050 : 800, true);
  }
  /** Raté : la pièce penche, redescend et se recouche sur son coussin. Le plateau et les lanternes ne bougent pas. */
  private async monRate() {
    const p = this.tient_ ?? 0, o = this.mienne[p]!, s = source(p), de = o.position.clone(), a = this.moi, mi = de.clone().lerp(s, 0.5).add(V(0, 0.35, 0)); this.joue_ = true; this.accroche = null; this.regard = o.position; this.conduit(); a?.passe("oups"); if (a) a.humeur = "moue"; this.dis("rate", this.tete(this.m.me ?? undefined, 1.55)); this.o.sound("faux"); void this.va({ p: V(0.55, 2.3, 4.5), c: V(0, 0.62, -0.1), f: this.large ? 44 : 60 }, 800);
    await this.an.joue(200, (k) => { o.rotation.z = Math.sin(k * 9) * 0.14; }, droit); await this.an.joue(620, (k) => { const u = 1 - k; o.position.set(u * u * de.x + 2 * u * k * mi.x + k * k * s.x, u * u * de.y + 2 * u * k * mi.y + k * k * s.y, u * u * de.z + 2 * u * k * mi.z + k * k * s.z); o.scale.setScalar(MathUtils.lerp(1, 0.86, k)); o.rotation.z = Math.sin(k * 6.28) * 0.3; }, droit); this.o.sound("bois"); this.fumee(s.clone().add(V(0, 0.04, 0)), 3, T.poudre, 0.35); await this.an.joue(330, (k) => { o.rotation.z = Math.sin(k * 14) * 0.16 * (1 - k); o.position.y = s.y + Math.abs(Math.sin(k * 9)) * 0.06 * (1 - k); }, droit); await this.an.attend(300, true);
  }
  /** Les autres posent ensemble, sur leurs petits plateaux. */
  private async leursPoses(l: Fait[], next: Vue, seul: boolean) {
    this.regard = null; if (this.libre) void this.va(this.large ? { p: V(0.3, 2.5, 2.3), c: V(0, 0.95, -2.3), f: 52 } : { p: V(0, 2.9, 2.6), c: V(0, 0.95, -2.2), f: 58 }, seul ? 500 : 700); else if (seul) { this.conduit(); void this.va(this.large ? { p: V(0.3, 2.5, 2.3), c: V(0, 0.95, -2.3), f: 52 } : { p: V(0, 2.9, 2.6), c: V(0, 0.95, -2.2), f: 58 }, 500); } await this.an.attend(420, true);
    const vus = l.filter((e) => this.vus.includes(e.s!)), w = { ...this.w, autres: this.w.autres.map((x) => ({ ...x, cases: [...x.cases] })) } as Vue; for (const e of vus) { w.autres[e.s!]!.cases[e.t!] = PIECES.indexOf(e.x as "cloche"); this.pop.set(`${e.s}/${e.t}`, 0); this.gens.get(e.s!)?.passe("ordonne"); } this.m = { ...this.m, world: w }; this.o.sound("carte");
    await this.an.joue(520, (k) => { vus.forEach((e, i) => this.pop.set(`${e.s}/${e.t}`, elan(this.borne(k * 1.6 - i * 0.12, 0, 1)))); this.minis(w); }, droit); if (vus.length) this.o.sound("pose"); this.pop.clear(); for (const e of vus) { w.autres[e.s!]!.lanternes = next.autres[e.s!]!.lanternes; const a = this.gens.get(e.s!), plus = (next.autres[e.s!]!.lanternes ?? 0) > (this.w.autres[e.s!]!.lanternes ?? 0); if (a && plus) a.humeur = "joie"; } this.minis(w); await this.an.attend(vus.length ? 620 : 200, true);
  }
  /** Les quatre lanternes : le but est trouvé. */
  private async trouve(w: Vue) {
    const a = this.moi; this.montreBut(w); this.regard = null; this.tous("bravo", "joie", (i) => i !== this.m.me); a?.passe(a.fete); if (a) a.humeur = "joie"; this.o.sound("couronne"); this.dis("trouve", V(0, 2.05, -2)); for (const l of this.lampes) { l.r.v += this.rnd(-2, 2); this.eclats(V(l.g.position.x, l.g.position.y - 0.4, l.g.position.z + 0.2), 12, 2.6, T.flamme); } this.buts.forEach((b) => this.onde(b.position.clone().add(V(0, 0.02, 0)), T.or, 2, 0.7)); void this.confettis(PAPIERS, V(0, 0, -1.4), 3.2); if (!this.libre) this.conduit(); await this.va(this.large ? { p: V(0.9, 1.5, 1.0), c: V(0, 1.3, -2.1), f: 46 } : { p: V(0.5, 1.45, 1.05), c: V(0, 1.42, -2.1), f: 60 }, 900); await this.an.attend(900, true);
  }
  private async finale(w: Vue) {
    this.gagne = this.m.me !== null && w.autres[this.m.me]!.fini !== null; this.perdu = !this.gagne; this.regard = null; if (this.gagne) { this.o.sound("victoire"); const a = this.moi!; if (!this.libre) this.conduit(); for (const l of this.lutrins.values()) l.visible = false; this.instances.forEach((x) => { x.visible = false; }); for (const [c, x] of this.pieces) x.o.visible = c < N; this.mienne.forEach((x) => { x.visible = false; }); const ok = this.fete([V(-0.68, 0, -1.74), V(0.68, 0, -1.74), V(-1.35, 0, -2.1), V(1.35, 0, -2.1), V(1.9, 0, -1.9)]); void a; await this.va(this.vueFin(), 900); await ok; } else { this.montreBut(w); this.o.sound("defaite"); this.tous("salut", "calme"); if (this.moi) this.moi.humeur = "moue"; if (!this.libre) this.conduit(); await this.va(this.vueFin(), 900); await this.an.attend(700, true); } this.ph = "fin";
  }
  private vueFin(): Camera { const p = this.ph; this.ph = "fin"; const v = this.vueDe(); this.ph = p; return v; }
}
void Color;
