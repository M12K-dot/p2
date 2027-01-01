import type { CibleView } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, Mesh, Quaternion, Vector3, type MeshStandardMaterial, type Object3D } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../furtive/types";
import { Ressort, doux, droit, entre, sort } from "../trois-d/anime";
import { faisceau } from "../trois-d/effets";
import { monteLieu, reflets, type Lieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, REFLETE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V, lance, type Camera, type Debris } from "../trois-d/scene";
import type { Options3D, Phase, Place } from "../trois-d/types";
import { Agent } from "./agent";
import { GYMNASE, REFLETS } from "./gymnase";
import type { DitFurtif } from "./types";

/** Pièce touchée par chaque point : œil, bras, bras, dynamo, ressort. */
const PIECE = ["tete", "bras-g", "bras-d", "jambes", "corps"] as const;
const POINT = [V(0, 2.74, 0.42), V(-1.06, 1.74, 0.27), V(1.06, 1.74, 0.27), V(0, 0.52, 0.48), V(0, 1.6, 0.42)];
const ESTRADE = 0.09, ENCRE = new Color(0x120c1c), ROUGE = new Color(0x8c0f05), OR = new Color(1, 0.62, 0.18), CHAUD = new Color(1, 0.42, 0.12), FUMEE = new Color(0.2, 0.17, 0.17);

/**
 * La Cible, en volume. La scène ne décide de rien : le serveur a déjà joué la manche, elle la montre.
 * Un tir raté ne part jamais : l'élastique retombe et la boulette roule au sol.
 */
export class CibleScene extends SceneVolume<SceneModel, SoundName, DitFurtif> {
  private gym: Lieu; private mat: MeshStandardMaterial; private matA: MeshStandardMaterial; protected override sonAccroche: SoundName = "verrou";
  private auto = new Group(); private p: Record<string, Mesh> = {}; private repos: Record<string, Vector3> = {}; private ancre: Object3D[] = []; private res: Record<string, { x: Ressort; y: Ressort; z: Ressort }> = {}; private enfonce = 0;
  private agents = new Map<number, Agent>(); private place = new Map<number, Vector3>(); private pupitres = new Map<number, Mesh[]>(); private gardes: { g: Group; h: Mesh[]; vers: Vector3; a: number }[] = []; private balle: Mesh;
  private colere = 0; private colereV = 0; private noir = 0; private gyro: Mesh[] = []; private joue_ = false; private gagne = false; private gain = 1;
  constructor(r: Rendu, private packs: { salle: Pieces; automate: Pieces; eleves: Pieces }, m: SceneModel, o: Options3D<SoundName, DitFurtif>) {
    super(r, m, o); const env = this.tient(reflets(r.gl, 0x0a0810, REFLETS)); this.s.environment = env.texture; this.s.environmentIntensity = 0.85;
    this.gym = monteLieu(r, this.s, this.c, packs.salle, this.temps, GYMNASE); this.mat = this.matiere(); this.matA = this.matiere();
    for (const k of Object.keys(packs.automate.geo)) { const q = this.piece(packs.automate.geo[k]!, this.matA), v = V(...packs.automate.pivot[k]!); q.position.copy(v); this.repos[k] = v.clone(); this.p[k] = q; this.auto.add(q); this.res[k] = { x: new Ressort(0, 150, 9), y: new Ressort(0, 150, 9), z: new Ressort(0, 150, 9) }; }
    POINT.forEach((q, i) => { const a = new Group(), h = this.p[PIECE[i]!]!; a.position.copy(q).sub(this.repos[PIECE[i]!]!); h.add(a); this.ancre.push(a); }); this.auto.position.y = ESTRADE; this.s.add(this.auto);
    this.balle = this.boulette(); this.balle.visible = false;
    for (let i = 0; i < 2; i++) { const g = new Group(), d = this.piece(packs.eleves.geo.garde!, this.mat), h = [-1, 1].map((s) => { const x = this.piece(packs.eleves.geo.helice!, this.mat); x.position.set(s * 0.43, 0.375, -0.06); return x; }); g.add(d, ...h); g.position.set(i ? 0.9 : -0.9, 4.6, -0.8); g.visible = false; this.s.add(g); this.gardes.push({ g, h, vers: g.position.clone(), a: 0 }); }
    for (const s of [-1, 1]) { const f = faisceau(V(s * 3.4, 6.2, -2.4), V(s * 1.2, 0.4, 1.4), 0.1, 0.9, new Color(1, 0.08, 0.02), 0, this.temps); this.gyro.push(f); this.s.add(f); }
    r.grade = { exposition: 1.18, contraste: 1.06, saturation: 1.12, ombres: [0.012, 0, 0.032], lumieres: [1.03, 1, 0.95], vignette: 0.42, halo: 0.5, grain: 0.02 };
    this.pose(); this.coupe();
  }
  private boulette(e = 1) { const b = this.piece(this.packs.eleves.geo.boulette!, this.mat, { ombre: false, reflet: false }); b.scale.setScalar(e); this.s.add(b); return b; }
  private get w() { return this.m.world as CibleView; }
  private get nuit() { return this.w.points[0]!.guarded === null; }

  // ───── mise en place ─────
  /** Range la scène d'après l'état de la partie, sans rien animer. */
  protected pose() {
    const w = this.w, me = this.m.me; this.noir = this.nuit ? 1 : 0;
    w.points.forEach((q, i) => { if (i === 4) return; const o = this.p[PIECE[i]!]!; if (q.broken && o.parent === this.auto) { this.auto.remove(o); if (!this.debris.some((d) => d.o === o)) this.auSolDeja(o, i); } if (!q.broken) o.visible = true; });
    this.p.trappe!.visible = !w.open; this.p.ressort!.visible = true; this.enfonce = w.points[3]!.broken ? 0.55 : 0; this.auto.position.y = ESTRADE - this.enfonce; this.colereV = w.angry ? 1 : 0;
    const g = w.points.flatMap((q, i) => (q.guarded && !q.broken ? [i] : [])); this.gardes.forEach((x, k) => { const i = g[k]; x.g.visible = true; x.a = i === undefined ? 0 : 1; if (i === undefined) x.vers.set(k ? 1.5 : -1.5, 4.3, -1.6); else this.devant(i, x.vers); });
    // élèves : soi d'abord, puis les autres autour
    const large = this.W / this.H > 0.9, n = this.r.r.agents, l = [...this.m.seats].sort((a, b) => Number(b.me) - Number(a.me)).slice(0, n), rang: [number, number][] = large ? [[-0.95, 4.7], [0.75, 4.9], [-2.3, 4.6], [2.1, 4.7], [3.4, 4.3], [-3.6, 4.2], [4.6, 3.8], [-4.7, 3.7]] : [[-0.36, 4.75], [0.72, 4.35], [-1.3, 4.1], [1.75, 3.7], [-2.3, 3.5], [2.7, 3.2], [-3.3, 3], [3.6, 2.8]];
    l.forEach((x, k) => { let a = this.agents.get(x.i); const [px, pz] = rang[k]!; if (!a) { a = new Agent(this.packs.eleves, x.look, this.c, this.r.r.fin, x.i); a.ombre(false); a.g.traverse((q) => { if (x.me) q.layers.enable(MOBILE); }); a.jambes = large || k === 0; this.agents.set(x.i, a); this.s.add(a.g); } const v = this.place.get(x.i) ?? V(); v.set(px, 0, pz); this.place.set(x.i, v); a.g.position.copy(v); a.vise.copy(POINT[4]!); a.accroupi = k === 0 ? 0.3 : 0.55;
      const st = w.agents[x.i]!; a.passe(st.down ? "terre" : "pret"); this.abris(x.i, st.down ? 0 : st.cover, x.i === me); });
  }
  /** Pupitres renversés devant un élève : un par abri. */
  private abris(i: number, n: number, moi: boolean) {
    const l = this.pupitres.get(i) ?? [], v = this.place.get(i)!; while (l.length > n) this.s.remove(l.pop()!); while (l.length < n) { const q = new Mesh(this.packs.eleves.geo.pupitre!, this.mat); q.layers.enable(REFLETE); q.layers.enable(MOBILE); q.receiveShadow = true; l.push(q); this.s.add(q); }
    l.forEach((q, k) => { const c = moi ? ([[0.1, -1.15, 0.1], [-0.72, -0.98, 0.42], [0.86, -1.0, -0.34]] as const)[k] ?? ([0, -1.3, 0] as const) : ([[0, -0.95, 0], [-0.1, -1.06, 0.06], [0.1, -1.16, -0.05]] as const)[k] ?? ([0, -1.2, 0] as const); q.position.set(v.x + c[0], moi || k === 0 ? 0 : 0, v.z + c[1]); q.rotation.set(0, c[2], 0); q.scale.setScalar(moi ? 1 : 0.92); }); this.pupitres.set(i, l);
  }
  /** Le garde se tient devant un point. */
  private devant(i: number, v: Vector3) { this.ancre[i]!.getWorldPosition(v); v.z += 0.42; if (i === 1 || i === 2) v.x += i === 1 ? -0.02 : 0.02; return v; }
  private auSolDeja(o: Object3D, i: number) { const sol = ([[1.55, 0.42, 1.05, 1.2, 0.5, 0.9], [-1.95, 0.16, 1.15, 1.45, 0.3, 1.2], [1.95, 0.16, 0.7, 1.45, -0.4, -1.2], [-0.9, 0.3, 1.55, 1.3, 0.7, 0.3]] as const)[i]!; o.position.set(sol[0], sol[1], sol[2]); o.rotation.set(sol[3], sol[4], sol[5]); this.s.add(o); this.debris.push({ o, v: V(), w: V(), r: 0.3, vie: 1e9, garde: true, pose: true }); }

  // ───── ce que la page demande ─────
  protected override change(p: Phase) { const a = this.moi; if (a && p === "question" && a.humeur === "pret") this.o.sound("elastique"); }
  private get moi() { return this.m.me === null ? undefined : this.agents.get(this.m.me); }
  private cible(i: number) { return this.ancre[i]!.getWorldPosition(V()); }
  private ouvert(i: number) { const q = this.w.points[i]!; return !q.broken && !q.locked; }
  places(): Place[] { return this.ancre.map((a, i) => this.placeDe(a.getWorldPosition(V()), 0.19, this.ouvert(i) && a.parent!.parent === this.auto)); }

  // ───── caméra ─────
  protected vueDe(): Camera {
    const large = this.large, fov = this.champ.bind(this), me = this.moi?.g.position ?? V(0, 0, 4.8), at = this.accroche, pt = at === null ? V(0, 1.72, 0) : this.cible(at);
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const p = V(pt.x * 0.55 + 0.25, pt.y * 0.55 + 0.85, 3.9); return { p, c: pt.clone().lerp(V(0, 1.7, 0), 0.12), f: fov(0.95, 1.05, 3.9) / Math.max(0.55, 1 - this.basV * 0.12) }; }
    if (this.ph === "fin") { const q = Math.sin(this.t * 0.22) * 0.5; return this.gagne ? { p: V(me.x + 0.3 + Math.sin(q) * 2.9, 1.35, me.z - Math.cos(q) * 2.9), c: V(me.x + 0.15, 1.16, me.z), f: fov(0.72, 1.05, 2.9) } : { p: V(-0.9 + q, 1.5, 6.6), c: V(2, 1.5, -1), f: fov(1.6, 1.9, 6.6) }; }
    if (this.viseur) { const k = this.viseur.force, p = V(me.x - 0.1, 1.6, me.z + 0.66 - k * 0.16); return { p, c: V(0, 1.5, 0).lerp(pt, 0.3), f: fov(1.5, 1.95, p.z) * (1 - k * 0.07) }; }
    const p = large ? V(0.1, 2.1, 7.9) : V(0.06, 2.2, 7.35); return { p, c: V(0, large ? 1.72 : 1.52, 0), f: fov(1.62, large ? 2.2 : 1.95, p.z) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0.25 : 1; this.colere += (this.colereV - this.colere) * (1 - Math.exp(-dt * 3)); const q = this.colere, pouls = 0.5 + 0.5 * Math.sin(t * (4 + q * 7));
    // lumière : chaude, puis rouge quand l'automate s'emporte ; presque rien dans la variante de nuit
    const L = this.gym; L.lampe.color.setRGB(1, 0.8 - 0.3 * q, 0.56 - 0.4 * q); L.lampe.intensity = L.plan.force * this.gain * (1 - 0.35 * this.noir) * (this.o.reduced ? 1 : 1 - q * 0.12 * pouls); L.teinte.setRGB(1.25 + 0.15 * q, 1.2 - 0.55 * q, 1.15 - 0.6 * q).multiplyScalar(1 - 0.72 * this.noir); L.lueurCone.copy(L.lampe.color); this.c.lueur.value = (0.8 + 0.2 * pouls) * (1 + 0.7 * q); this.c.r1c.value.setRGB(0.9 + 1.6 * q * pouls, 0.32, 0.1); this.c.amb.value.setScalar(1 - 0.45 * this.noir); this.c.lisere.value.setRGB(0.25, 0.4, 0.9).multiplyScalar(0.28);
    this.gyro.forEach((g, i) => { (g.material as unknown as { uniforms: { f: { value: number } } }).uniforms.f.value = q * 0.55; g.visible = q > 0.02; g.lookAt(Math.sin(t * 3.1 + i * 3.14) * 4, 0.6, 1.5 + Math.cos(t * 3.1 + i * 3.14) * 3); });
    this.bougeAutomate(dt, t, b, q); this.bougeGardes(dt, t); this.bougeEleves(dt, t);
  }
  private bougeAutomate(dt: number, t: number, b: number, q: number) {
    const P = this.p, R = this.res, o = (k: string) => { const r = R[k]!; return [r.x.avance(dt), r.y.avance(dt), r.z.avance(dt)] as const; }, reg = this.accroche !== null && this.ph !== "recit" ? this.cible(this.accroche) : V(Math.sin(t * 0.5) * 1.2, 1.5, 5), rage = q * Math.sin(t * 38) * 0.012 * b;
    const pose = (k: string, x: number, y: number, z: number) => { const e = P[k]!; if (e.parent !== this.auto) return; const a = o(k); e.rotation.set(x + a[0], y + a[1], z + a[2]); };
    const loin = this.viseur ? this.cur.p : V(reg.x, 1.5, 6); pose("tete", 0.03 * Math.sin(t * 1.3) * b + MathUtils.clamp((2.6 - loin.y) * 0.05, -0.1, 0.16), MathUtils.clamp(loin.x * 0.16, -0.35, 0.35) + Math.sin(t * 0.8) * 0.09 * b, Math.sin(t * 1.1) * 0.035 * b + rage * 2); pose("bras-g", Math.sin(t * 1.4) * 0.05 * b, 0, Math.sin(t * 1.05) * 0.035 * b - q * 0.05 + rage * 3); pose("bras-d", Math.sin(t * 1.4 + 2) * 0.05 * b, 0, -Math.sin(t * 1.05 + 1) * 0.035 * b + q * 0.05 - rage * 3); pose("corps", Math.sin(t * 0.9) * 0.008 * b, Math.sin(t * 0.6) * 0.03 * b, rage); pose("jambes", 0, 0, 0);
    const c = P.corps!.rotation; for (const k of ["trappe", "ressort"]) { const e = P[k]!; if (e.parent === this.auto) { e.position.copy(this.repos[k]!).sub(this.repos.corps!).applyEuler(c).add(this.repos.corps!); if (k === "ressort") { e.rotation.set(c.x, c.y + t * 0.6, c.z); e.scale.y = 1 + Math.sin(t * (3 + q * 6)) * 0.05 * b; } else e.rotation.copy(c); } }
    const y = ESTRADE - this.enfonce + Math.sin(t * 1.8) * 0.006 * b; this.auto.position.y += (y - this.auto.position.y) * (1 - Math.exp(-dt * 14));
  }
  private bougeGardes(dt: number, t: number) { const g = this.w.points.flatMap((q, i) => (q.guarded && !q.broken ? [i] : [])); this.gardes.forEach((x, k) => { if (this.ph !== "recit" && g[k] !== undefined) this.devant(g[k]!, x.vers); const p = x.g.position, a = p.x, e = 1 - Math.exp(-dt * 4.5); p.lerp(x.vers, e); if (!this.o.reduced) p.y += Math.sin(t * 2.3 + k) * 0.0016; x.g.rotation.z = MathUtils.clamp((a - p.x) * 6, -0.5, 0.5) + Math.sin(t * 1.9 + k) * 0.03; x.g.rotation.x += ((x.a ? 0 : 0.3) - x.g.rotation.x) * e; x.h.forEach((h, i) => { h.rotation.y += dt * 34 * (i ? 1 : -1); }); }); }
  private bougeEleves(dt: number, t: number) {
    const me = this.moi, picks = new Map(this.m.picks.map((q) => [q.seat, (q.choice as { at?: number } | null)?.at]));
    for (const [i, a] of this.agents) { const at = a === me ? this.accroche : picks.get(i); a.vise.lerp(typeof at === "number" ? this.cible(at) : V(0, 1.7, 0), 1 - Math.exp(-dt * 8)); const T = a === me ? (this.viseur ? this.viseur.force : this.ph === "question" ? 1 : this.accroche !== null ? 0.35 : 0) : this.ph === "recit" ? a.tension : typeof at === "number" ? 0.85 : 0.1; if (!this.joue_ || a !== me) a.tension += (T - a.tension) * (1 - Math.exp(-dt * 9)); a.avance(dt, t); }
    if (me) { const x = this.viseur ? this.viseur.force : 0; me.leve += (x - me.leve) * (1 - Math.exp(-dt * 9)); me.oeil(x > 0.3); }
    const armee = me && me.humeur === "pret" && !this.joue_ && me.tension > 0.05; if (armee) { this.balle.visible = true; me.depart(this.balle.position); this.balle.position.z -= 0.02; this.balle.scale.setScalar(0.95); } else if (!this.joue_) this.balle.visible = false;
  }
  protected override sol(x: number, z: number) { return Math.hypot(x, z) < 2 ? ESTRADE : 0; }
  protected override tombe(d: Debris) { this.o.sound("metal"); this.secoue(0.22); this.poussiere(d.o.position, 5); }

  // ───── effets ─────
  private poussiere(p: Vector3, n: number, c = FUMEE, k = 1) { this.fumee(p, n, c, k); }
  private ferraille(p: Vector3, n: number) { const E = this.packs.eleves.geo; this.volent(p, n, [E.engrenage!, E.ressort!, E.boulon!, E.boulon!], this.mat); }
  private pousse(k: string, f: number, dx = 0) { const r = this.res[k]!; r.x.v -= f; r.y.v += dx * f * 0.7; r.z.v += dx * f * 0.5; if (k !== "corps") { this.res.corps!.x.v -= f * 0.25; this.res.tete!.x.v += f * 0.18; } }

  // ───── récit de la manche ─────
  protected override apres() { this.joue_ = false; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const me = this.m.me, tirs = ev.filter((e) => e.k === "touche"), mien = tirs.find((e) => e.s === me), rate = ev.find((e) => e.s === me && (e.k === "rate" || e.k === "riposte" || e.k === "abri-rate")), a = this.moi, abri = ev.find((e) => e.k === "abri" && e.s === me);
    for (const e of ev) if (e.k === "retour") this.agents.get(e.s!)?.passe("pret");
    if (mien && a) await this.monTir(a, mien); else if (rate && a) await this.monRate(a, rate); else if (abri && a) await this.monAbri(a);
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2.2, 1)); await this.an.attend(900, true); }
    // les autres tirent ensemble, chacun depuis sa place
    const autres = tirs.filter((e) => e !== mien); if (autres.length) await Promise.all(autres.map(async (e, i) => { await this.an.attend(Math.min(i, 12) * 125 + 40); await this.tirDe(e, autres.length); }));
    for (const e of ev) if (e.s !== me && (e.k === "rate" || e.k === "riposte" || e.k === "abri-rate")) this.agents.get(e.s!)?.passe("rate");
    for (const e of ev) if (e.s !== me && e.k === "abri") { this.agents.get(e.s!)?.passe("abri"); }
    for (const e of ev) if (e.k === "groupe") { const p = this.cible(e.t!); this.dis("groupe", p.clone().add(V(0, 0.45, 0)), e.n); this.o.sound("choc"); this.lumiere(p, 16, OR); this.frappe(p, 0.8); this.secoue(0.35); this.part.jette({ p: V(p.x, p.y, p.z + 0.2), v: V(), vie: 0.5, taille: 0.3, c: OR, sorte: 5, grandit: 3 }); await this.an.attend(260, true); }
    const rip = ev.filter((e) => e.k === "riposte"); if (rip.length) await this.ripostes(rip, ev, next);
    for (const e of ev) if (e.k === "brise") await this.brise(e.t!);
    if (ev.some((e) => e.k === "ressort")) await this.ouvre();
    if (ev.some((e) => e.k === "colere")) await this.gronde();
    if (ev.some((e) => e.k === "fin")) { await this.victoire(); return; }
    if ((next.world as CibleView).round === this.w.round && (next.world as CibleView).hp > 0 && !next.can && !ev.some((e) => e.k === "garde")) { await this.echappe(); return; }
    for (const x of this.agents.values()) if (x.humeur !== "terre") x.passe("pret");
    if (ev.some((e) => e.k === "garde")) { this.m = { ...this.m, world: { ...this.w, points: (next.world as CibleView).points } }; const g = (next.world as CibleView).points.flatMap((q, i) => (q.guarded && !q.broken ? [i] : [])); this.gardes.forEach((x, k) => { x.a = g[k] === undefined ? 0 : 1; if (g[k] === undefined) x.vers.set(k ? 1.5 : -1.5, 4.3, -1.6); else this.devant(g[k]!, x.vers); }); this.o.sound("moteur"); await this.an.attend(460); }
  }
  /** Mon tir : l'élastique claque, la caméra file derrière la boulette, l'impact se voit au ralenti. */
  private async monTir(a: Agent, e: SceneEvent) {
    const b = this.balle, but = this.cible(e.t!), j = V(this.rnd(-0.05, 0.05), this.rnd(-0.05, 0.05), 0), fin = but.clone().add(j); this.accroche = e.t!; this.joue_ = true; await this.an.joue(260, (k) => { a.tension = Math.max(a.tension, k); }, doux, true);
    const de = a.depart(V()); b.visible = true; b.position.copy(de); b.scale.setScalar(1); a.passe("tir"); a.tension = 0; a.recul = 1; this.o.sound("tir"); this.secoue(0.16); this.poussiere(de, 2, FUMEE, 0.4); this.libre = !this.o.reduced;
    const c0 = this.cur.p.clone(), v0 = this.cur.c.clone(), f0 = this.cur.f, som = de.clone().lerp(fin, 0.5).add(V(0, 0.35, 0)), sur = (k: number, v: Vector3) => { const u = 1 - k; return v.set(u * u * de.x + 2 * u * k * som.x + k * k * fin.x, u * u * de.y + 2 * u * k * som.y + k * k * fin.y, u * u * de.z + 2 * u * k * som.z + k * k * fin.z); }, q = V(), der = V(); let siffle = false;
    await this.an.joue(620, (k) => { sur(k, b.position); b.rotation.set(k * 19, k * 7, 0); if (k > 0.72 && !siffle) { siffle = true; this.an.ralentit(0.22, 420); this.o.sound("lent"); } if (!this.libre) return; sur(Math.max(0, k - 0.2), der); q.copy(der).add(V(0.34 * (fin.x > 0 ? -1 : 1) + 0.12, 0.3, 0.95)); const s = doux(Math.min(1, k * 1.7)); this.cur.p.lerpVectors(c0, q, s); this.cur.c.lerpVectors(v0, fin, s); this.cur.f = MathUtils.lerp(f0, this.W / this.H > 0.9 ? 40 : 52, s); if (Math.floor(k * 30) % 2 === 0) this.part.jette({ p: b.position.clone(), v: V(), vie: 0.35, taille: 0.05, c: ENCRE, sorte: 1, poids: 0.5 }); }, (t) => t);
    b.visible = false; this.impact(e.t!, fin, e.n!, true); await this.an.attend(560, true); if (this.libre) { const p1 = this.cur.p.clone(), c1 = this.cur.c.clone(), f1 = this.cur.f, v = this.W / this.H > 0.9 ? { p: V(1.3, 2.3, 7.6), c: V(0, 1.6, 0), f: 36 } : { p: V(0.25, 2.75, 7.2), c: V(0, 1.55, 0), f: 50 }; await this.an.joue(520, (k) => { this.cur.p.lerpVectors(p1, v.p, k); this.cur.c.lerpVectors(c1, v.c, k); this.cur.f = MathUtils.lerp(f1, v.f, k); }, doux, true); }
  }
  /** Raté : rien ne part. L'élastique s'emmêle, la boulette tombe et roule devant soi. */
  private async monRate(a: Agent, e: SceneEvent) {
    this.joue_ = true; const b = this.balle; a.depart(b.position); b.visible = true; a.passe("rate"); a.tension = 0; this.o.sound("rate"); this.dis("rate", a.g.position.clone().add(V(0, 1.75, 0))); const p0 = b.position.clone(), sol = V(p0.x + 0.35, 0.045, p0.z + 0.1); let q = 0; this.libre = !this.o.reduced; const c0 = this.cur.p.clone(), v0 = this.cur.c.clone(), f0 = this.cur.f, v1 = a.g.position.clone().add(V(0, 1.12, 0)), c1 = a.g.position.clone().add(V(1.35, 1.35, -2.1));
    await this.an.joue(950, (k) => { const h = k < 0.35 ? 1 - (k / 0.35) ** 2 : 0.13 * Math.abs(Math.sin(((k - 0.35) / 0.65) * Math.PI * 2)) * (1 - k); b.position.set(MathUtils.lerp(p0.x, sol.x, k), sol.y + (p0.y - sol.y) * h, MathUtils.lerp(p0.z, sol.z, k)); b.rotation.z = -k * 9; if (q === 0 && k >= 0.35) { q = 1; this.o.sound("pas"); } if (this.libre) { const s = doux(Math.min(1, k * 1.6)); this.cur.p.lerpVectors(c0, c1, s); this.cur.c.lerpVectors(v0, v1, s); this.cur.f = MathUtils.lerp(f0, 46, s); } }, droit, true); if (e.k === "abri-rate") await this.an.attend(200, true); this.libre = false;
  }
  private async monAbri(a: Agent) { const i = this.m.me!; a.passe("abri"); this.o.sound("abri"); const n = Math.min(3, (this.pupitres.get(i)?.length ?? 0) + 1); this.abris(i, n, true); const q = this.pupitres.get(i)![n - 1]!; this.dis("abri", q.position.clone().add(V(0, 0.9, 0))); await this.an.joue(420, (k) => { q.position.y = (1 - k) * 1.6; q.rotation.x = (1 - k) * 0.9; }, entre); this.o.sound("metal"); this.secoue(0.2); this.poussiere(q.position, 4); await this.an.attend(320); }
  private async tirDe(e: SceneEvent, n: number) {
    const a = this.agents.get(e.s!), but = this.cible(e.t!).add(V(this.rnd(-0.1, 0.1), this.rnd(-0.1, 0.1), 0)), de = a ? a.depart(V()) : V(this.rnd(-3, 3), 1.2, 5.6), b = new Mesh(this.packs.eleves.geo.boulette!, this.mat); b.layers.enable(MOBILE); b.position.copy(de); this.s.add(b); if (a) { a.tension = 1; a.passe("tir"); a.recul = 1; } this.o.sound("tir"); const som = de.clone().lerp(but, 0.5).add(V(0, 0.55, 0));
    await this.an.joue(330, (k) => { const u = 1 - k; b.position.set(u * u * de.x + 2 * u * k * som.x + k * k * but.x, u * u * de.y + 2 * u * k * som.y + k * k * but.y, u * u * de.z + 2 * u * k * som.z + k * k * but.z); b.rotation.x = k * 12; }, droit); this.s.remove(b); this.impact(e.t!, but, e.n!, false, n > 7 ? undefined : e.s);
  }
  private impact(t: number, p: Vector3, n: number, moi: boolean, qui?: number) {
    const k = PIECE[t]!, o = this.p[t === 4 && this.p.trappe!.visible ? "trappe" : k]!; this.pousse(k, moi ? 7.5 : 4, (p.x - this.p[k]!.position.x) * 1.4); this.eclats(p, moi ? 26 : 10, moi ? 6 : 4.2, OR); this.eclats(p, moi ? 20 : 9, moi ? 4 : 2.8, ENCRE, 1); this.lumiere(p, moi ? 20 : 9, OR); this.secoue(moi ? 0.55 : 0.14); this.o.sound(moi ? "choc" : "touche"); if (moi) { this.frappe(p, 1); this.o.sound("metal"); this.ferraille(p, 4); }
    if (o.parent) { const l = o.worldToLocal(p.clone()); l.z += 0.012 + (moi ? 0 : this.rnd(0, 0.004)); this.taches.pose(o, l, V(0, 0, 1), moi ? 0.24 : this.rnd(0.11, 0.17), ENCRE, this.rnd()); } this.dis(moi ? "mien" : "degats", p.clone().add(V(0, 0.26, 0)), n, qui);
  }
  /** L'automate répond : une boulette rouge fracasse un pupitre. Seul un tir raté l'y pousse. */
  private async ripostes(l: SceneEvent[], ev: SceneEvent[], next: SceneModel) {
    await Promise.all(l.map(async (e, i) => {
      await this.an.attend(i * 160); const a = this.agents.get(e.s!), de = this.cible(e.t!), pl = this.place.get(e.s!), moi = e.s === this.m.me; if (!a || !pl) return; const r = this.res[PIECE[e.t!]!]!; r.x.v += 5; this.lumiere(de, 20, CHAUD); this.o.sound("alerte"); await this.an.attend(200); const b = new Mesh(this.packs.eleves.geo.boulette!, this.mat); b.scale.setScalar(1.7); b.layers.enable(MOBILE); this.s.add(b); this.o.sound("tir"); const q = this.pupitres.get(e.s!) ?? [], d = q.at(-1), vers = d ? d.position.clone().add(V(0, 0.45, 0)) : pl.clone().add(V(0, 0.9, 0)), som = de.clone().lerp(vers, 0.5).add(V(0, 0.9, 0));
      await this.an.joue(380, (k) => { const u = 1 - k; b.position.set(u * u * de.x + 2 * u * k * som.x + k * k * vers.x, u * u * de.y + 2 * u * k * som.y + k * k * vers.y, u * u * de.z + 2 * u * k * som.z + k * k * vers.z); }, droit); this.s.remove(b); this.eclats(vers, 14, 4.5, CHAUD); this.eclats(vers, 14, 3.4, ROUGE, 1); this.poussiere(vers, 5); this.lumiere(vers, 18, CHAUD); this.o.sound("brise"); if (moi) { this.secoue(0.7); this.frappe(vers, 0.7); this.dis("choc", vers); this.r.voile.setRGB(0.55, 0.03, 0.01); this.r.voileA = this.o.reduced ? 0.12 : 0.34; }
      if (d) { q.pop(); d.userData.e = d.scale.x; this.debris.push({ o: d, v: V(this.rnd(-1.4, 1.4), this.rnd(2.6, 3.8), this.rnd(1.6, 2.8)), w: V(this.rnd(4, 8), this.rnd(-4, 4), this.rnd(-5, 5)), r: 0.2, vie: 1.5, garde: false, pose: false }); } if (ev.some((x) => x.k === "a-terre" && x.s === e.s)) { a.passe("terre"); this.o.sound("tampon"); } else if (!moi) a.passe("abri");
    })); void next; await this.an.attend(420);
  }
  /** Un point cède : la pièce se détache pour de bon et reste au sol. */
  private async brise(t: number) {
    const k = PIECE[t]!, o = this.p[k]!, p = this.cible(t), s = Math.sign(p.x) || (this.rnd() > 0.5 ? 1 : -1); this.libre = !this.o.reduced; const p0 = this.cur.p.clone(), c0 = this.cur.c.clone(), f0 = this.cur.f, p1 = V(p.x * 0.5 - s * 1.1, Math.max(1, p.y * 0.8), 3.6), f1 = this.W / this.H > 0.9 ? 42 : 58; if (this.libre) void this.an.joue(320, (q) => { this.cur.p.lerpVectors(p0, p1, q); this.cur.c.lerpVectors(c0, p, q); this.cur.f = MathUtils.lerp(f0, f1, q); }, sort, true);
    for (let i = 0; i < 5; i++) { this.eclats(p, 5, 3, OR); this.pousse(k, 3 + i, i % 2 ? 0.4 : -0.4); this.o.sound("touche"); await this.an.attend(70, true); }
    this.an.ralentit(0.25, 620); this.o.sound("explosion"); this.lumiere(p, 34, CHAUD); this.frappe(p, 1.3); this.secoue(0.9); this.eclats(p, 34, 7.5, OR); this.poussiere(p, 9); this.ferraille(p, 9); this.part.jette({ p: V(p.x, 0.12, p.z + 0.2), v: V(), vie: 0.55, taille: 0.3, c: OR, sorte: 4, grandit: 5 });
    o.updateWorldMatrix(true, false); const q = new Quaternion(), w = V(); o.getWorldPosition(w); o.getWorldQuaternion(q); this.s.add(o); o.position.copy(w); o.quaternion.copy(q); // le pivot devient le centre de la pièce, pour une chute crédible
    const rr = t === 3 ? 0.35 : 0.24; this.debris.push({ o, v: V(s * (t === 0 ? 1.9 : 1.5), t === 3 ? 1.6 : 3.1, 1.7), w: V(this.rnd(2, 4), this.rnd(-2, 2), -s * this.rnd(2.5, 4.5)), r: rr, vie: 1e9, garde: true, pose: false }); if (t === 3) { this.enfonce = 0.55; this.res.corps!.z.v += 2.4; } this.m = { ...this.m, world: { ...this.w, points: this.w.points.map((x, i) => (i === t ? { ...x, broken: true, guarded: false } : x)) } }; await this.an.attend(1150, true); this.libre = false;
  }
  private async ouvre() {
    const o = this.p.trappe!, p = this.cible(4); this.libre = !this.o.reduced; const p0 = this.cur.p.clone(), c0 = this.cur.c.clone(), f0 = this.cur.f; if (this.libre) void this.an.joue(500, (q) => { this.cur.p.lerpVectors(p0, V(0.7, 1.7, 3.5), q); this.cur.c.lerpVectors(c0, p, q); this.cur.f = MathUtils.lerp(f0, this.W / this.H > 0.9 ? 34 : 46, q); }, doux, true);
    this.o.sound("vapeur"); this.poussiere(p, 8, new Color(0.5, 0.46, 0.42), 1); await this.an.attend(360, true); this.o.sound("ressort"); this.lumiere(p, 44, OR); const w = o.getWorldPosition(V()); this.s.add(o); o.position.copy(w); this.debris.push({ o, v: V(-1.5, 2.9, 3.2), w: V(-5, 7, 2), r: 0.12, vie: 2.6, garde: false, pose: false }); o.userData.e = 1; this.eclats(p, 22, 5, OR); this.secoue(0.45); this.m = { ...this.m, world: { ...this.w, open: true } }; await this.an.attend(900, true); this.libre = false;
  }
  private async gronde() { this.o.sound("alerte"); this.colereV = 1; this.secoue(0.8); for (const k of ["tete", "bras-g", "bras-d"]) this.pousse(k, 8, this.rnd(-0.6, 0.6)); this.r.voile.setRGB(0.8, 0.06, 0.02); this.r.voileA = this.o.reduced ? 0.1 : 0.4; this.poussiere(V(0, 2.5, 0.2), 8, new Color(0.35, 0.3, 0.3)); this.o.sound("moteur"); await this.an.attend(900, true); }
  private async victoire() {
    this.gagne = true;    const p = V(0, 1.7, 0.2); this.libre = !this.o.reduced; const p0 = this.cur.p.clone(), c0 = this.cur.c.clone(), f0 = this.cur.f; if (this.libre) void this.an.joue(700, (q) => { this.cur.p.lerpVectors(p0, V(-2.3, 1.1, 5.1), q); this.cur.c.lerpVectors(c0, V(0, 1.55, 0), q); this.cur.f = MathUtils.lerp(f0, this.W / this.H > 0.9 ? 44 : 62, q); }, doux, true);
    for (let i = 0; i < 7; i++) { const q = V(this.rnd(-0.8, 0.8), this.rnd(0.8, 2.8), 0.4); this.eclats(q, 12, 5, OR); this.lumiere(q, 30, i % 2 ? CHAUD : OR); this.secoue(0.3); this.o.sound(i % 2 ? "metal" : "touche"); await this.an.attend(110, true); }
    this.an.ralentit(0.16, 1100); this.o.sound("explosion"); this.lumiere(p, 80, OR); this.frappe(p, 2); this.secoue(1); this.r.voile.setRGB(1, 0.86, 0.6); this.r.voileA = this.o.reduced ? 0.15 : 0.75; this.eclats(p, 70, 10, OR); this.poussiere(p, 16, FUMEE, 1.5); this.ferraille(p, 22); this.part.jette({ p: V(0, 0.14, 0), v: V(), vie: 0.8, taille: 0.5, c: OR, sorte: 4, grandit: 9 });
    for (const [k, o] of Object.entries(this.p)) { if (o.parent !== this.auto) continue; const w = o.getWorldPosition(V()), q = o.getWorldQuaternion(new Quaternion()); this.s.add(o); o.position.copy(w); o.quaternion.copy(q); o.userData.e = 1; this.debris.push({ o, v: V(k === "bras-g" ? -3 : k === "bras-d" ? 3 : this.rnd(-1.2, 1.2), k === "jambes" ? 1.5 : this.rnd(2.8, 4.6), k === "corps" ? -0.8 : this.rnd(0.4, 1.9)), w: V(this.rnd(-3, 3), this.rnd(-3, 3), this.rnd(-4, 4)), r: k === "corps" ? 0.3 : 0.22, vie: 1e9, garde: true, pose: false }); }
    for (const g of this.gardes) { g.vers.set(this.rnd(-3, 3), 0.2, this.rnd(-1, 2)); g.a = 0; } this.colereV = 0; this.noir = 0; for (const a of this.agents.values()) { a.passe("joie"); a.ombre(true); } await this.an.attend(1500, true); this.o.sound("victoire");
    const C = [0xf5b400, 0xc9250f, 0x0c6b58, 0xefe6cf].map((x) => new Color(x)); void (async () => { for (let i = 0; i < 46 * this.r.r.eclats; i++) { for (let k = 0; k < 3; k++) this.part.jette({ p: V(this.rnd(-3, 3), this.rnd(4.6, 6), this.rnd(0, 5)), v: V(this.rnd(-0.5, 0.5), this.rnd(-0.8, 0), this.rnd(-0.4, 0.4)), vie: this.rnd(3, 4.5), taille: this.rnd(0.06, 0.12), c: C[(i + k) % 4]!, sorte: 3, poids: 0.12, frein: 0.9 }); await this.an.attend(60); } })();
    // la classe saute de joie : on se retourne vers elle
    if (this.libre) { const a = this.moi?.g.position ?? V(0, 0, 4.8), large = this.W / this.H > 0.9; for (const l of this.pupitres.values()) for (const q of l) q.visible = false; this.coupe(); await this.an.joue(2600, (k) => { this.cur.p.set(a.x + 1.5 - k * 1.1, 1.15 + k * 0.25, a.z - 3.1 + k * 0.5 + (large ? 0 : 0.3)); this.cur.c.set(a.x + 0.15, 1.18, a.z); this.cur.f = large ? 42 : 56; this.gym.lampe.target.position.set(a.x, 1.35, a.z); this.gym.lampe.position.set(a.x + 2.1, 3.1, a.z - 4.6); this.gain = 0.25; }, doux, true); } else await this.an.attend(600, true); this.ph = "fin";
  }
  /** La cloche a sonné : l'automate rentre ses lumières et s'en va dans le noir. */
  private async echappe() { this.libre = !this.o.reduced; this.o.sound("cloche"); await this.an.attend(500, true); this.o.sound("moteur"); const p0 = this.cur.p.clone(), c0 = this.cur.c.clone(), f = this.gym.lampe.intensity; for (const a of this.agents.values()) a.passe("triste"); for (const g of this.gardes) g.vers.set(0, 5.4, -3.5); await this.an.joue(2300, (k) => { this.auto.position.x = Math.sin(k * 22) * 0.05 + k * k * 4.6; this.auto.position.z = -k * 2.4; this.auto.rotation.y = k * 1.2; this.noir = k; this.gym.lampe.intensity = f * (1 - k); if (this.libre) { this.cur.p.lerpVectors(p0, V(-0.9, 1.5, 6.6), k); this.cur.c.lerpVectors(c0, V(k * 2, 1.5, -1), k); } }, doux, true); this.ph = "fin"; }
  /** Entrée : la caméra descend des cintres et vient se poser derrière l'épaule. */
  protected override async arrive() { const v = (() => { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; })(), large = this.W / this.H > 0.9, A = V(-3.6, 0.5, 2.5), B = V(2.2, 1.9, 3.4), C = this.cible(0); this.c.lueur.value = 0; this.coupe();
    await this.an.joue(1500, (k) => { this.cur.p.lerpVectors(A, V(-1.5, 1.2, 2.6), k); this.cur.c.set(0, 0.9 + k * 1.3, 0); this.cur.f = large ? 42 : 60; }, doux, true); this.pousse("tete", 4, 0.3); this.lumiere(C, 30, CHAUD); this.o.sound("moteur"); this.secoue(0.3); this.coupe(); await this.an.joue(1150, (k) => { this.cur.p.lerpVectors(B, v.p, k); this.cur.c.lerpVectors(V(0, 2.2, 0), v.c, k); this.cur.f = MathUtils.lerp(large ? 40 : 56, v.f, k); }, doux, true); }
  protected override range() { this.gym.detruit(); for (const a of this.agents.values()) a.detruit(); }
}
