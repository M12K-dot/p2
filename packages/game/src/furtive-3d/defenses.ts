import type { AnswerShape, DefensesView } from "@p2/pedagogy/client";
import { BufferGeometry, Group, MathUtils, PointLight, Vector3, type Mesh, type MeshStandardMaterial } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../furtive/types";
import { Ressort, doux, droit, sort } from "../trois-d/anime";
import { monteLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera, type Debris } from "../trois-d/scene";
import type { Options3D, Place } from "../trois-d/types";
import { ClasseScene, COULEURS, TEINTES as T, type Rang } from "./base";
import { CHAUFFERIE, REFLETS_CHAUFFERIE } from "./chaufferie";
import type { DitFurtif } from "./types";

const FORMES: AnswerShape[] = ["ranger", "ordonner", "regler", "calculer", "construire"], C = V(0, 2.5, 0), R = 1.32, CANON = V(0.5, 0.9, 3.75);
type Bouclier = { g: Group; x: Ressort; z: Ressort; recul: Ressort; tambour: Mesh; volet: Mesh; lampes: Mesh; but: number; tombe: boolean; coups: number };
/** Un gant au bout d'un ressort : le même objet pour l'élève et, plus petit, pour ses camarades. */
type Lanceur = { g: Group; canon: Mesh; gant: Mesh; fil: Mesh; /** Longueur sortie. */ l: number; mou: number };
const TIENT: Record<string, Posture> = {
  vanne: (o, { q, t }) => { o.suit = 0.5; o.tangue = 0.22; o.mg.set(0.16 + Math.cos(t * 2.2) * 0.02, 0.24, 0.36); o.md.set(0.32, 0.3 + Math.sin(t * 2.2) * 0.02, 0.3); void q; },
  epaule: (o, { haut }) => { o.suit = 0.85; o.tangue = 0.06 - haut * 0.2; o.acc = 0.25; o.mg.set(-0.1, 0.4 + haut * 0.3, 0.42); o.md.set(0.13, 0.36 + haut * 0.1, 0.16); },
};

/**
 * Les Défenses. Dans la chaufferie, sous l'école, cinq boucliers de tôle gardent le cœur de la chaudière. Le tambour de
 * chacun montre la façon de répondre. L'élève fait monter la pression d'un gant à ressort : réussi, il part cogner la
 * tôle ; raté, la vapeur s'échappe et le gant retombe devant lui.
 */
export class DefensesScene extends ClasseScene {
  protected override gestesFin = ["poings"];
  private b: Bouclier[] = []; private coeur = new Group(); private braise: Mesh; private feu = new PointLight(0xff6a20, 5, 7, 1.7); private moiG: Lanceur; private autres = new Map<number, Lanceur>(); private aiguille: Mesh; private volant: Mesh; private pression = 0; private tambours: MeshStandardMaterial[] = []; private joue = false; private affut: Mesh; private vif = 0; private calme = 0; private cap = { x: 0, y: 0 }; private ouvert = false; private balaye = -1;
  constructor(r: Rendu, private packs: { salle: Pieces; machine: Pieces; eleves: Pieces }, m: SceneModel, o: Options3D<SoundName, DitFurtif>) {
    super(r, packs.eleves, m, o, REFLETS_CHAUFFERIE, 0x080506, 0.8); this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, CHAUFFERIE); this.feu.layers.enableAll(); this.feu.position.set(0, C.y, 0.9); this.s.add(this.feu);
    const P = packs.machine, n = this.w.shields.length, piece = n > 3 ? 5 : 3; this.w.shields.forEach((_, i) => {
      const g = new Group(), a = (i / n) * Math.PI * 2, mt = this.teintee(COULEURS[i % 5]!); this.tambours.push(mt); const tole = this.objet(P, `bouclier-${piece}`, mt), q = new Group(); q.rotation.z = -a; q.add(tole); const lampes = this.piece(this.partage(P.geo[`voyants-${piece}`]!), this.mat, { ombre: false, mobile: false }); q.add(lampes); const S = { ombre: false, reflet: false }, tambour = this.objet(P, "tambour", this.mat, S), volet = this.objet(P, "volet", this.mat, S); tambour.position.set(0, 0, 0.19); volet.position.set(0, 0.02, 0.475); g.add(q, this.objet(P, "logement", this.mat, { ombre: false, mobile: false }), tambour, volet); g.position.set(Math.sin(a) * R, C.y + Math.cos(a) * R, 0.02); this.s.add(g); this.b.push({ g, x: new Ressort(0, 170, 10), z: new Ressort(0, 170, 10), recul: new Ressort(0, 220, 11), tambour, volet, lampes, but: 0, tombe: false, coups: 0 }); });
    this.braise = this.objet(P, "coeur", this.mat, { ombre: false }); this.coeur.add(this.braise, this.objet(P, "cage")); this.coeur.position.set(0, C.y, -0.34); this.s.add(this.coeur);
    this.moiG = this.lanceur(1); this.moiG.g.position.copy(CANON); this.affut = this.objet(P, "affut"); this.affut.position.set(CANON.x, 0, CANON.z); this.s.add(this.affut); this.aiguille = this.objet(P, "aiguille", this.mat, { ombre: false }); this.aiguille.position.set(0, 0.421, 0.382); this.aiguille.rotation.order = "XYZ"; this.volant = this.objet(P, "volant"); this.volant.position.set(-0.3, 0.02, 0.4); this.moiG.canon.add(this.aiguille, this.volant);
    r.grade = { exposition: 1.22, contraste: 1.07, saturation: 1.1, ombres: [0, 0.01, 0.022], lumieres: [1.05, 1, 0.92], vignette: 0.45, halo: 0.55, grain: 0.022 }; this.pose(); this.coupe();
  }
  /** La même géométrie, dont on choisit combien montrer. */
  private partage(g: BufferGeometry) { const x = this.tient(new BufferGeometry()); for (const k of ["position", "normal", "motif", "teinte", "matiere"]) x.setAttribute(k, g.getAttribute(k) as never); x.setIndex(g.index as never); x.boundingSphere = g.boundingSphere; return x; }
  private lanceur(e: number): Lanceur { const P = this.packs.machine, x = e < 1 ? { ombre: false, reflet: false } : {}, g = new Group(), canon = this.objet(P, "canon", this.mat, x), gant = this.objet(P, "gant", this.mat, x), fil = this.objet(P, "fil", this.mat, { ombre: false, reflet: false }); g.add(canon); canon.add(fil, gant); g.scale.setScalar(e); g.rotation.order = "YXZ"; this.s.add(g); return { g, canon, gant, fil, l: 0, mou: 0 }; }
  private get w() { return this.m.world as DefensesView; }

  protected pose() {
    const w = this.w; w.shields.forEach((q, i) => { const b = this.b[i]!; if (q.owner !== null) { if (!b.tombe) { b.tombe = true; if (b.g.parent === this.s && !this.debris.some((d) => d.o === b.g)) this.parTerre(b.g, i); } this.eclaireBouclier(b, 0); return; } this.eclaireBouclier(b, q.hp / q.max); b.volet.visible = !q.shape; if (q.shape) b.but = this.tour(b.but, q.shape); });
    this.ouvert = w.core; const P: Rang[] = this.large ? [[-0.12, 4.15], [2.2, 3.5], [-1.75, 3.6], [3.1, 3.0], [-2.7, 3.1], [3.7, 4.2], [-3.5, 3.9], [2.9, 4.9]] : [[-0.1, 4.2], [1.42, 3.05], [-1.3, 3.25], [2.15, 2.5], [-2.05, 2.55], [2.7, 3.2], [-2.9, 3.0], [3.2, 2.4]];
    this.montres().forEach((x, k) => { const a = this.eleve(x.i, TIENT), [px, pz] = P[k]!; a.g.position.set(px, 0, pz); a.vise.set(0, 2.4, 0); a.passe(x.me ? "vanne" : "epaule"); if (!x.me && !this.autres.has(x.i)) this.autres.set(x.i, this.lanceur(0.5)); });
  }
  private tour(de: number, s: AnswerShape) { const v = (FORMES.indexOf(s) / 5) * Math.PI * 2, k = Math.PI * 2; return v + Math.ceil((de - v) / k - 1e-6) * k; }
  private eclaireBouclier(b: Bouclier, part: number) { const n = part <= 0 ? 0 : Math.max(1, Math.ceil(part * 5 - 1e-6)), ix = b.lampes.geometry.index!.count; b.lampes.geometry.setDrawRange(0, Math.round((ix / 5) * n)); b.lampes.visible = n > 0; }
  private parTerre(g: Group, i: number) { const q = ([[1.5, 0.13, 1.1, 0.4], [2.35, 0.13, 0.9, 1.4], [-1.55, 0.13, 1.25, 2.6], [-2.35, 0.13, 0.7, -0.8], [0.1, 0.13, 0.95, 3.1]] as const)[i % 5]!; g.position.set(q[0], q[1], q[2]); g.rotation.set(-Math.PI / 2 + 0.05, 0, q[3]); this.debris.push({ o: g, v: V(), w: V(), r: 0.13, vie: 1e9, garde: true, pose: true } as Debris); }

  // ───── page ─────
  private cible(i: number) { return this.w.core ? V(0, C.y, 0.1) : this.b[i]!.g.position.clone().add(V(0, 0.02, 0.48)); }
  places(): Place[] { return this.w.core ? [this.placeDe(V(0, C.y, 0.1), 0.5)] : this.w.shields.map((q, i) => this.placeDe(this.cible(i), 0.4, q.owner === null && !this.b[i]!.tombe)); }
  protected override choisi(pick: unknown) { return this.w.core ? (pick ? 0 : null) : super.choisi(pick); }
  protected vueDe(): Camera {
    const at = this.accroche, pt = at === null ? C : this.cible(at), L = this.large;
    if (this.ph === "fin") return this.gagne ? this.autour(V(0, 0, 4.2)) : { p: V(-1.6 + Math.sin(this.t * 0.2) * 0.4, 1.7, 6.6), c: V(0.3, 1.9, 0), f: this.champ(1.9, 2, 6.6) };
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(pt.x * 0.55 - 0.2, pt.y * 0.6 + 0.9, 3.05), c: pt.clone().lerp(C, 0.1).add(V(0, 0.16, 0)), f: this.champ(0.95, 1, 3) };
    if (this.viseur) { const k = this.viseur.force; return { p: V(CANON.x - 0.12, 2.05 - k * 0.06, 6 - k * 0.3), c: V(pt.x * 0.3 + 0.1, 1.28 + (pt.y - 1.43) * 0.34, 0), f: this.champ(1.5, 2.45, 5.9) * (1 - k * 0.07) }; }
    return { p: V(0.16, 2.15, L ? 8 : 7.9), c: V(0, L ? 2.15 : 1.86, 0), f: this.champ(1.98, L ? 2.35 : 2.2, 7.9) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0.25 : 1, L = this.lieu, pouls = 0.5 + 0.5 * Math.sin(t * (this.ouvert ? 7 : 3.2)), nus = this.b.filter((x) => x.tombe).length / this.b.length;
    L.lampe.intensity = L.plan.force * this.gain * (1 - (this.gagne ? 0 : 0.5) * this.calme); L.teinte.setRGB(1.5, 1.42, 1.36).multiplyScalar(1 - 0.6 * this.calme); this.c.lueur.value = (0.78 + 0.22 * pouls) * (1 - 0.75 * this.calme); this.c.r0c.value.setRGB(0.35, 0.6, 1.2); this.c.r1c.value.setRGB(1.1, 0.42, 0.14); this.c.lisere.value.setRGB(0.5, 0.25, 0.1).multiplyScalar(0.35);
    this.feu.intensity = (1.2 + 5 * nus + (this.ouvert ? 7 : 0) + pouls * (0.6 + nus * 2)) * (1 - 0.8 * this.calme); this.braise.scale.setScalar(1 + (pouls - 0.5) * 0.08 * (1 + nus * 2)); this.braise.rotation.y = t * 0.4; this.coeur.children[1]!.rotation.y = -t * 0.25;
    this.b.forEach((x, i) => { const rx = x.x.avance(dt), rz = x.z.avance(dt), re = x.recul.avance(dt); if (x.tombe || x.g.parent !== this.s || this.debris.some((d) => d.o === x.g)) return; const vise = this.accroche === i && this.ph !== "recit" ? 1 : 0; x.g.rotation.set(rx + Math.sin(t * 1.3 + i) * 0.006 * b, 0, rz); x.g.position.z = 0.02 + re + vise * 0.05 + Math.sin(t * 2 + i * 1.3) * 0.008 * b; const d = x.but - x.tambour.rotation.x; x.tambour.rotation.x += d * (1 - Math.exp(-dt * 6)); if (this.balaye === i) x.tambour.rotation.x += dt * 2; });
    this.bougeLanceurs(dt, t); this.bougeGens(dt, t); if (this.r.r.eclats > 0.5 && this.rnd() < dt * 0.9) { const s = this.rnd() > 0.5 ? 1 : -1; this.fumee(V(s * 3.2, 2.2, -1.5), 1, T.vapeur, 0.6); }
  }
  private oriente(l: Lanceur, v: Vector3, k: number) { const d = v.clone().sub(l.g.position), y = Math.atan2(-d.x, -d.z), x = Math.atan2(d.y, Math.hypot(d.x, d.z)); l.g.rotation.y += (y - l.g.rotation.y) * k; l.g.rotation.x += (x - l.g.rotation.x) * k; }
  /** Le gant au bout de `l` mètres de ressort ; `mou` : il pend. */
  private etire(l: Lanceur, t: number, tremble: number) { const z = -0.72 - l.l, m = l.mou; l.gant.position.set(Math.sin(t * 61) * tremble, Math.cos(t * 53) * tremble - m * 0.55, z + 0.02); l.gant.rotation.set(-m * 1.1, 0, Math.sin(t * 9) * m * 0.25); l.fil.position.set(0, -m * 0.02, -0.5); const L = Math.hypot(l.l + 0.18, m * 0.55); l.fil.scale.set(1, 1, Math.max(0.12, L)); l.fil.rotation.x = -Math.atan2(m * 0.55, l.l + 0.18); }
  private bougeLanceurs(dt: number, t: number) {
    const k = 1 - Math.exp(-dt * 9), at = this.accroche, F = this.joue ? this.pression : this.viseur ? this.viseur.force : this.ph === "question" ? 1 : at !== null ? 0.32 : 0.06; if (!this.joue) this.pression += (F - this.pression) * (1 - Math.exp(-dt * 10));
    this.oriente(this.moiG, at === null ? V(Math.sin(t * 0.5) * 0.5, 2.5, 0) : this.cible(at), this.joue ? 1 : k); const p = this.pression; if (!this.joue) this.moiG.l = -0.1 * p; this.etire(this.moiG, t, this.joue ? 0 : p * p * 0.006); this.aiguille.rotation.set(-0.45, 0, 2.1 - p * 4 + Math.sin(t * 37) * 0.05 * p); this.volant.rotation.z = -t * (0.15 + p * 3.5); this.moiG.canon.position.z = this.vif; this.vif *= Math.exp(-dt * 8);
    if (p > 0.55 && !this.joue && this.rnd() < dt * 14) { const v = this.moiG.canon.localToWorld(V(-0.3, 0.26, 0.05)); this.fumee(v, 1, T.vapeur, 0.35); }
    const picks = new Map(this.m.picks.map((q) => [q.seat, this.choisi(q.choice)])); for (const [i, l] of this.autres) { const a = this.gens.get(i); if (!a) continue; const c = picks.get(i), v = typeof c === "number" && this.ph !== "recit" ? this.cible(c) : a.vise; if (typeof c === "number" && this.ph !== "recit") a.vise.copy(v); l.g.position.set(a.g.position.x, 1.12 - a.accroupi * 0.3, a.g.position.z).add(V(0.12, 0.02, -0.16)); this.oriente(l, v, k); this.etire(l, t, 0); l.g.visible = a.posture === "epaule" || l.l > 0.05; }
  }
  protected override tombe() { this.o.sound("metal"); this.secoue(0.3); }

  // ───── récit ─────
  protected override apres() { this.joue = false; this.balaye = -1; this.moiG.mou = 0; this.moiG.l = 0; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const me = this.m.me, w = next.world as DefensesView, coeur = this.w.core, mien = ev.find((e) => e.s === me && ["perce", "ricochet", "observe", "observe-rate", "coeur", "coeur-rate"].includes(e.k)); this.accroche = mien?.t ?? (coeur ? 0 : null);
    if (mien && (mien.k === "perce" || mien.k === "coeur")) await this.monCoup(mien); else if (mien?.k === "observe") await this.observe(w); else if (mien) await this.monRate(mien);
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2.6, 1)); await this.an.attend(800, true); }
    const autres = ev.filter((e) => e.s !== me && (e.k === "perce" || e.k === "coeur")); if (autres.length) await Promise.all(autres.map(async (e, i) => { await this.an.attend(Math.min(i, 12) * 120 + 30); await this.coupDe(e, autres.length); }));
    for (const e of ev) if (e.s !== me && (e.k === "ricochet" || e.k === "observe-rate" || e.k === "coeur-rate")) this.gens.get(e.s!)?.passe("rate");
    for (const e of ev) if (e.k === "eclat") await this.cede(e.t!, e.s!);
    if (ev.some((e) => e.k === "coeur-ouvert")) await this.ouvre();
    if (coeur) { if (ev.some((e) => e.k === "coeur")) await this.victoire(); else await this.referme(); return; }
    if (!ev.some((e) => e.k === "formes" || e.k === "coeur-ouvert")) { await this.referme(); return; }
    for (const a of this.gens.values()) if (a.posture === "rate") a.passe(a === this.moi ? "vanne" : "epaule"); this.libre = false;
    if (ev.some((e) => e.k === "formes")) await this.change2(w);
  }
  /** Les tambours tournent tous ensemble et s'arrêtent l'un après l'autre sur leur nouvelle forme. */
  private async change2(w: DefensesView) { await Promise.all(this.b.map(async (b, i) => { const q = w.shields[i]!; if (b.tombe || !q.shape) { if (!b.tombe && !this.o.reduced) { b.recul.v += 0.6; } return; } await this.an.attend(i * 110); b.volet.visible = false; b.but = this.tour(b.tambour.rotation.x + Math.PI * 2, q.shape); this.o.sound("verrou"); await this.an.attend(420); b.recul.v -= 0.7; })); await this.an.attend(180); }
  private async monCoup(e: SceneEvent) {
    const l = this.moiG, i = e.k === "coeur" ? 0 : e.t!, but = this.cible(i).add(V(this.rnd(-0.04, 0.04), this.rnd(-0.03, 0.03), 0.02)); this.accroche = i; this.joue = true; this.conduit(); this.o.sound("moteur"); await this.an.joue(300, (k) => { this.pression = Math.max(this.pression, k); l.l = -0.14 * k; }, doux, true);
    const D = but.distanceTo(CANON) - 0.72 - 0.42, c0 = { p: this.cur.p.clone(), c: this.cur.c.clone(), f: this.cur.f }, g = V(), q = V(); this.o.sound("tir"); this.o.sound("vapeur"); this.vif = 0.24; this.secoue(0.25); this.fumee(l.canon.localToWorld(V(0, 0, -0.7)), 5, T.vapeur, 0.45); this.pression = 0; let vu = false;
    await this.an.joue(560, (k) => { l.l = MathUtils.lerp(-0.14, D, k); l.gant.rotation.z = k * 5; if (k > 0.66 && !vu) { vu = true; this.an.ralentit(0.2, 380); this.o.sound("lent"); } if (!this.libre) return; l.gant.getWorldPosition(g); q.copy(g).add(V(but.x > 0.2 ? -0.72 : 0.75, 0.34, 1.25)); const s = doux(Math.min(1, k * 1.6)); this.cur.p.lerpVectors(c0.p, q, s); this.cur.c.lerpVectors(c0.c, but, s); this.cur.f = MathUtils.lerp(c0.f, this.large ? 42 : 56, s); }, (t) => t ** 1.25);
    this.impact(i, but, e.n!, true); void this.an.joue(260, (k) => { l.l = D - 0.22 * Math.sin(k * Math.PI); l.gant.scale.z = 1 - 0.4 * Math.sin(k * Math.PI); }, droit); await this.an.attend(620, true); void this.an.joue(420, (k) => { l.l = D * (1 - k); l.mou = Math.sin(k * 3.14) * 0.3; l.gant.rotation.z = 5 * (1 - k); }, doux); const v = { p: V(1.0, 2.5, 7.3), c: V(0, 2.2, 0), f: this.champ(2.05, 2.2, 7.3) }; await this.va(v, 460);
  }
  /** Raté : la pression retombe, le gant sort mollement et pend devant la machine. */
  private async monRate(e: SceneEvent) {
    const l = this.moiG, a = this.moi; this.joue = true; this.conduit(); this.o.sound("vapeur"); this.o.sound("rate"); a?.passe("rate"); this.lumiere(V(0.1, 1.7, 2.6), 7, T.or); this.dis("rate", this.tete(this.m.me ?? undefined)); const s = l.canon.localToWorld(V(-0.3, 0.3, 0.08)); this.fumee(s, 5, T.vapeur, 0.45); const p0 = this.pression; void this.plan({ p: V(0.05, 1.5, 1.05), c: V(0.2, 1.05, 4), f: this.large ? 42 : 56 }, { p: V(0.3, 1.35, 1.35) }, 1100);
    await this.an.joue(950, (k) => { this.pression = p0 * (1 - Math.min(1, k * 2)); l.l = Math.min(1, k * 2.2) * 0.42; l.mou = Math.min(1, Math.max(0, k - 0.18) * 2.1) + Math.exp(-k * 4) * Math.sin(k * 26) * 0.18 * k * 4; }, droit, true); this.o.sound("pas"); if (e.k !== "ricochet") await this.an.attend(150, true); this.libre = false;
  }
  /** Observer : une torche balaie les boucliers, et chaque tambour laisse voir sa prochaine face. */
  private async observe(w: DefensesView) {
    this.conduit(); this.moi?.passe("montre"); this.o.sound("indice"); const L = this.lieu.lampe, p0 = L.target.position.clone(), vus = w.shields.flatMap((q, i) => (q.owner === null ? [i] : [])); this.dis("vu", this.tete(this.m.me ?? undefined)); await this.va({ p: V(0, 2.5, 4.1), c: C.clone(), f: this.champ(1.5, 1.5, 4.1) }, 420);
    for (const i of vus) { const v = this.cible(i); this.balaye = i; this.o.sound("verrou"); this.lumiere(v.clone().add(V(0, 0, 0.3)), 9, T.or); await Promise.all([this.va({ p: V(v.x * 0.5, 2.5, 3.5), c: v.clone().lerp(C, 0.35) }, 240), this.an.joue(240, (k) => L.target.position.lerpVectors(p0, v, k), doux)]); } this.balaye = -1; L.target.position.copy(p0); await this.an.attend(160, true); this.moi?.passe("vanne");
  }
  private async coupDe(e: SceneEvent, n: number) {
    const l = this.autres.get(e.s!), a = this.gens.get(e.s!), i = e.k === "coeur" ? 0 : e.t!, but = this.cible(i).add(V(this.rnd(-0.16, 0.16), this.rnd(-0.12, 0.12), 0)); if (!l || !a) { this.impact(i, but, e.n!, false, n > 7 ? undefined : e.s); return; } a.vise.copy(but); this.oriente(l, but, 1); this.o.sound("tir"); const D = but.distanceTo(l.g.position) / 0.5 - 0.72 - 0.42; await this.an.joue(260, (k) => { l.l = D * k; this.oriente(l, but, 1); }, sort); this.impact(i, but, e.n!, false, n > 7 ? undefined : e.s); await this.an.joue(300, (k) => { l.l = D * (1 - k); }, doux); l.l = 0;
  }
  private impact(i: number, p: Vector3, n: number, moi: boolean, qui?: number) {
    if (this.w.core) { this.eclats(p, moi ? 34 : 12, moi ? 7 : 4.5, T.or); this.lumiere(p, moi ? 30 : 12, T.chaud); this.secoue(moi ? 0.7 : 0.2); this.o.sound(moi ? "choc" : "touche"); if (moi) this.frappe(p, 1.1); this.dis(moi ? "mien" : "degats", p.clone().add(V(0, 0.5, 0)), n, qui); return; }
    const b = this.b[i]!, q = this.w.shields[i]!; b.coups += n; this.eclaireBouclier(b, Math.max(0, q.hp - b.coups) / q.max); b.recul.v -= moi ? 5.5 : 2; b.x.v += (p.y - b.g.position.y) * (moi ? 9 : 4); b.z.v -= (p.x - b.g.position.x) * (moi ? 7 : 3); this.eclats(p, moi ? 26 : 9, moi ? 6 : 4, T.or); this.lumiere(p, moi ? 20 : 8, T.or); this.secoue(moi ? 0.6 : 0.15); this.o.sound(moi ? "choc" : "touche"); if (moi) { this.frappe(p, 1); this.o.sound("metal"); this.bouffee(p, 3, T.fumee, 0.5); const E = this.eleves.geo; this.volent(p, 4, [E.boulon!, E.boulon!, E.ressort!], this.mat); }
    this.dis(moi ? "mien" : "degats", p.clone().add(V(0, 0.34, 0)), n, qui);
  }
  /** Un bouclier cède : les verrous sautent, la tôle bascule et s'écrase ; derrière, la lumière du cœur gagne. */
  private async cede(i: number, qui: number) {
    const b = this.b[i]!, p = b.g.position.clone(), s = Math.sign(p.x) || 1; this.conduit(); void this.va({ p: V(p.x * 0.4 - s * 1.2, p.y * 0.7 + 0.6, 4.4), c: p.clone().lerp(C, 0.3), f: this.large ? 44 : 60 }, 320, sort); for (let k = 0; k < 4; k++) { this.eclats(p.clone().add(V(this.rnd(-0.4, 0.4), this.rnd(-0.4, 0.4), 0.2)), 5, 3.4, T.or); b.recul.v += 1.5 + k; this.o.sound("metal"); await this.an.attend(75, true); }
    this.an.ralentit(0.28, 560); this.o.sound("explosion"); this.lumiere(p, 30, T.chaud); this.frappe(p, 1.2); this.secoue(0.85); this.eclats(p, 30, 7, T.or); this.bouffee(p, 8); b.tombe = true; this.accroche = null; this.detache(b.g); this.lache(b.g, V(s * 1.1 + p.x * 0.35, 2.2, 2.3), V(-3.4, this.rnd(-1, 1), -s * 2.2), { r: 0.16, garde: true });
    const or = this.objet(this.eleves, "engrenage"), de = p.clone().add(V(0, 0, 0.4)), a = this.tete(qui, 1.9); or.scale.setScalar(2.1); this.s.add(or); this.o.sound("indice"); await this.an.joue(820, (k) => { or.position.lerpVectors(de, a, k); or.position.y += Math.sin(k * 3.14) * 0.7; or.rotation.set(k * 5, k * 9, 0); if (this.rnd() > 0.5) this.jette({ p: or.position.clone(), v: V(), vie: 0.4, taille: 0.05, c: T.or, sorte: 5 }); }, doux, true); this.dis("eclat", a, undefined, qui); this.s.remove(or); await this.an.attend(200, true);
  }
  private async ouvre() { this.conduit(); this.o.sound("alerte"); this.ouvert = true; void this.va({ p: V(0.5, 2.3, 3.6), c: C.clone(), f: this.large ? 42 : 58 }, 700); await this.an.attend(300, true); this.o.sound("moteur"); this.lumiere(V(0, C.y, 0.2), 46, T.chaud); this.onde(V(0, 0.1, 1.2), T.chaud, 7); this.secoue(0.5); this.eclats(V(0, C.y, 0.3), 24, 5, T.or); await this.an.attend(900, true); this.libre = false; }
  private async victoire() {
    const p = V(0, C.y, 0.1); this.conduit(); void this.va({ p: V(-1.9, 1.6, 5.6), c: p.clone(), f: this.large ? 46 : 64 }, 600); for (let i = 0; i < 6; i++) { this.eclats(p, 10, 5, T.or); this.lumiere(p, 30, i % 2 ? T.chaud : T.or); this.secoue(0.3); this.o.sound(i % 2 ? "metal" : "vapeur"); await this.an.attend(115, true); }
    this.an.ralentit(0.17, 1000); this.o.sound("explosion"); this.lumiere(p, 90, T.or); this.frappe(p, 2); this.secoue(1); this.voile(1, 0.8, 0.5, 0.75); this.eclats(p, 70, 10, T.or); this.bouffee(p, 14, T.vapeur, 1.6); this.onde(V(0, 0.14, 1), T.or, 9, 0.8); const E = this.eleves.geo; this.volent(p, 20, [E.engrenage!, E.ressort!, E.boulon!], this.mat); this.coeur.visible = false; await this.an.attend(1300, true); for (const l of this.autres.values()) l.g.visible = false; this.autres.clear(); this.affut.visible = this.moiG.g.visible = false; this.calme = 1; await this.fete(V(0, 0, 4.2), -1, 3.3);
  }
  /** Le temps est passé : la chaudière s'apaise, ses boucliers tiennent encore. */
  private async referme() { this.conduit(); this.o.sound("cloche"); for (const a of this.gens.values()) a.passe("triste"); this.ouvert = false; void this.va({ p: V(-1.6, 1.7, 6.6), c: V(0.3, 1.9, 0), f: this.champ(1.9, 2, 6.6) }, 1700); await this.an.joue(1900, (k) => { this.calme = k; if (this.rnd() > 0.7) this.fumee(V(this.rnd(-1.5, 1.5), 1.2, 0.5), 1, T.vapeur, 1); }, doux, true); this.o.sound("defaite"); this.ph = "fin"; }
  protected override async arrive() {
    const a = this.ph; this.ph = "choix"; const v = this.vueDe(); this.ph = a; this.c.lueur.value = 0.2; await this.plan({ p: V(0.9, 2.5, 1.9), c: C.clone(), f: 44 }, { p: V(-0.9, 2.3, 2.9), f: this.large ? 46 : 62 }, 1350); for (const b of this.b) { b.tambour.rotation.x -= Math.PI * 2; b.recul.v -= 0.8; } this.o.sound("moteur"); this.secoue(0.25); await this.plan({ p: V(2.6, 1.3, 5.2), c: V(0, 2.1, 0), f: this.large ? 46 : 62 }, v, 1250);
  }
}
