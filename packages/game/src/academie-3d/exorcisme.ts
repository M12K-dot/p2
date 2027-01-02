import type { sceaux } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Phase, Place } from "../trois-d/types";
import type { Exorciste } from "./eleve";
import { Fleau, nature } from "./fleau";
import { CENDRE, CrypteScene, FLAMME, LAGUNE, LILAS } from "./salle";
import { Sceau, TEINTES } from "./sceau";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.ExorcismeView;
const ORDRE = ["bosse", "echasse", "gueule", "nuee"] as const;
/** Le fléau qui se présente. Une partie en montre trois au plus, pas toujours les mêmes : ses matières en décident. */
export const silhouette = (w: Vue, at: number) => { let n = 0; for (const x of w.seals) for (const c of x.subject + x.topic) n = (n * 31 + c.charCodeAt(0)) >>> 0; return ORDRE[(n + (at % 2)) % ORDRE.length]!; };
type Packs = { salle: Pieces; eleves: Pieces; sceaux: Pieces } & Record<string, Pieces>;
/** Ce que fait voir chaque signe : buée, cendre, mousse, poussière, frisson. */
const SIGNE = [new Color(0.3, 0.75, 0.85), new Color(1, 0.42, 0.14), new Color(0.3, 0.75, 0.25), new Color(0.6, 0.48, 0.3), new Color(0.7, 0.62, 1)];
type Tablette = { g: Group; trace: Mesh; feu: MeshBasicMaterial; k: number | null; f: number };

/**
 * Exorcisme, en volume. Le fléau est suspendu dans la lune, le cercle de bougies le retient, cinq sceaux flottent à portée de
 * main. On garde le doigt sur un sceau : les deux mains l'ouvrent, son cercle se trace. Un sceau raté s'éteint dans les
 * mains : rien ne part, le fléau ne perd rien.
 */
export class ExorcismeScene extends CrypteScene<Packs> {
  private bete: Fleau | null = null; private betes = -1; private sceaux: Sceau[]; private vols: Sceau[]; private tabs: Tablette[]; private joue_ = false; private issue: "" | "apaise" | "rompu" | "aube" = ""; private brule: Sceau | null = null; private souf = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsAcademie) {
    super(r, packs, m, o); this.sceaux = [0, 1, 2, 3, 4].map((k) => new Sceau(packs.sceaux, this.mat, k, this.temps)); this.vols = [0, 1, 2, 3].map(() => { const x = new Sceau(packs.sceaux, this.mat, 0, this.temps); x.libre = false; x.g.visible = false; return x; }); for (const x of [...this.sceaux, ...this.vols]) this.s.add(x.g);
    this.sceaux.forEach((x, k) => x.place(this.siege(k), 0.01)); this.tabs = [-1, 1].map(() => { const g = new Group(), feu = this.tient(new MeshBasicMaterial({ toneMapped: false })), t = this.piece(packs.sceaux.geo.tablette!, this.mat, { mobile: false }), trace = new Mesh(packs.sceaux.geo["trace-0"]!, feu); g.add(t, trace); this.s.add(g); return { g, trace, feu, k: null, f: 0 }; });
    this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get connue() { const p = this.w.possible; return p.length === 1 ? p[0]! : null; }

  // ───── mise en place ─────
  /** Place d'un sceau : un éventail au-dessus des mains, les deux bouts un peu plus hauts et un peu en retrait. */
  private siege(k: number): Vector3 { const d = k - 2, l = this.large; return l ? V(d * 0.66, 1.98 + d * d * 0.045, 4.05 - d * d * 0.07) : V(d * 0.405, 1.93 + d * d * 0.03, 4.3 - d * d * 0.05); }
  /** Hauteur de la caméra au choix : au téléphone, plus haut, pour que ma tête ne cache pas le sceau du milieu. */ private get oeil() { return this.large ? 2.35 : 3.05; }
  private get rayon() { return this.large ? 0.235 : 0.184; }
  private appelle(at: number) { if (this.betes === at && this.bete) return; this.bete?.detruit(); this.bete = new Fleau(this.packs[`fleau-${silhouette(this.w, at)}`]!, this.packs.sceaux, this.c, this.r.r.fin, this.temps, this.mat); this.betes = at; this.s.add(this.bete.g); }
  protected pose() {
    if (this.issue) return; const w = this.w, large = this.large; this.appelle(w.at); const f = this.bete!; f.peau.ligne.copy(nature(this.connue)); f.peau.vif.value = 0.4 + 0.6 * (w.hp / Math.max(1, w.max)); f.enfle = 1; f.rage = 0;
    this.cercle(w.circle / Math.max(1, w.circleMax)); f.peau.dissous.value = 0;
    this.range2(large ? [[-0.2, 6], [-1.9, 4.4], [1.85, 4.4], [-2.9, 3.6], [2.9, 3.6], [-3.9, 2.5], [3.9, 2.5], [-4.6, 1.2]] : [[0, 5.8], [-1.06, 3.95], [1.06, 3.95], [-1.75, 3.7], [1.75, 3.7], [-2.5, 2.9], [2.5, 2.9], [-3.1, 2]]); for (const a of this.eleves.values()) a.passe("pret");
    this.tabs.forEach((t, i) => { const s = i ? 1 : -1; t.g.position.set(s * (large ? 2.75 : 1.56), large ? 4.1 : 5.05, large ? 0.2 : -0.2); t.g.scale.setScalar(large ? 0.46 : 0.4); t.g.visible = !this.issue; this.grave(t, w.signs[i] ?? null); });
    for (const x of this.sceaux) x.g.visible = !this.issue;
  }
  private grave(t: Tablette, k: number | null) { t.k = k; t.trace.visible = k !== null; if (k !== null) t.trace.geometry = this.packs.sceaux.geo[`trace-${k}`]!; }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const p = pick as { seal?: number; read?: boolean } | null; return typeof p?.seal === "number" ? p.seal : p?.read ? 5 : null; }
  protected override sonAccroche = "geste" as const;
  places(): Place[] { const f = this.bete!, lu = this.w.signs.length >= 2; return [...this.sceaux.map((x) => this.placeDe(x.g.position, this.rayon * 1.05)), this.placeDe(f.centre(V()), 0.62, !lu)]; }
  protected override change(p: Phase, avant: Phase) { if (p === "question" && avant !== "question" && this.accroche !== null) this.o.sound("pose"); }

  // ───── caméra : de face, lente, toujours dans l'axe ─────
  protected vueDe(): Camera {
    const large = this.large, at = this.accroche, f = this.champ.bind(this);
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const d = 7.4; return { p: V(0, 2.5, d), c: V(0, large ? 2.75 : 2.62, 0), f: this.champLibre(1.5, large ? 2.2 : 1.95, d - 0.6) }; }
    if (this.ph === "fin" || this.issue) { const q = Math.sin(this.t * 0.2) * 0.35; return this.issue === "apaise" ? { p: V(q, 1.5, 8.5), c: V(0, large ? 1.7 : 1.95, 4.4), f: f(large ? 1.5 : 0.95, 1.15, 3.3) } : { p: V(q, 2, 9.1), c: V(0, 2.7, 0), f: f(1.9, 2.9, 9.1) }; }
    const k = this.viseur?.force ?? 0, x = at !== null && at < 5 ? this.siege(at).x : 0, z = large ? 9.1 : 8.95; return { p: V(x * 0.42, this.oeil, z - k * 0.55), c: V(x * 0.34, large ? 2.62 : 2.66, 0), f: f(1.9, large ? 2.62 : 3.55, z) * (1 - k * 0.05) };
  }

  // ───── chaque image ─────
  private flammes2: { x: Mesh; a: Exorciste }[] = [];
  protected bouge(dt: number, t: number) {
    for (const [i, { x, a }] of this.flammes2.entries()) { const k = Math.min(1, x.scale.x / 0.045 + dt * 3), v = 0.9 + 0.1 * Math.sin(t * 13 + i * 3); x.position.copy(a.bassin.localToWorld(a.mg.clone().add(a.md).multiplyScalar(0.5).add(V(0, 0.08 + Math.sin(t * 1.7 + i) * 0.01, 0.05)))); x.scale.set(0.045 * k * v, 0.07 * k * v, 0.045 * k * v); if (this.rnd(0, 1) < dt * 5) this.jette({ p: x.position.clone(), v: V(this.rnd(-0.08, 0.08), 0.5, 0), vie: 0.8, taille: 0.014, c: FLAMME, sorte: 0, poids: -0.02 }); }
    const b = this.o.reduced ? 0.25 : 1, f = this.bete!, me = this.moi, at = this.accroche, q = this.ph === "question", libre = !this.joue_ && !this.issue, tenu = libre && q && at !== null && at < 5, k = this.viseur?.force ?? 0; this.bougeSalle(dt, t);
    // les sceaux : celui qu'on prend grandit et s'avance, les autres baissent d'un ton
    if (!this.joue_) { const pris = at !== null && at < 5 ? this.sceaux[at]! : null; for (const x of this.sceaux) { const on = x === pris, d = this.siege(x.k); x.libre = true; x.vacille = 0; d.y += Math.sin(t * 1.1 + x.k * 1.3) * 0.014 * b; if (on && tenu) d.set(0, this.large ? 2.0 : 2.02, 4.25); else if (on) d.add(V(0, 0.03 + k * 0.05, 0.08 + k * 0.12)); else if (q) d.add(V(Math.sign(x.k - 2) * 0.3, -0.5, -0.2)); x.vers.copy(d); x.taille = this.rayon * (on ? (tenu ? 1.55 : 1.2 + k * 0.25) : q ? 0.02 : 1); x.eclat = on ? 1.35 + k * 0.9 + (tenu ? 0.4 : 0) : at === null ? 1.05 : q ? 0.12 : 0.5; x.trace = on ? (this.viseur ? k : 1) : 0; x.halo = on ? 0.9 : 0; x.fond = on && tenu ? 0.66 : 0.93; x.tour = on ? 0.5 + k * 3.4 : 0.22; }
      if (pris) { this.lampe.color.copy(TEINTES[pris.k]!); this.lampe.position.copy(pris.g.position).add(V(0, 0, 0.3)); } this.lampeV = pris ? 0.7 + k * 1.6 + (tenu ? 1 : 0) : 0; }
    if (this.issue === "apaise") { this.lampe.color.copy(FLAMME); this.lampe.position.set(0.5, 1.15, 8.4); this.lampeV = 2.6; }
    for (const x of [...this.sceaux, ...this.vols]) if (x.g.visible) x.avance(dt, t, b);
    if (me && libre) { const lire = at === 5; me.trace += ((this.viseur && !lire ? k : tenu ? 1 : at !== null && !lire ? 0.16 : 0) - me.trace) * (1 - Math.exp(-dt * 12)); me.passe(lire && (this.viseur || q) ? "lit" : tenu ? "tient" : me.trace > 0.06 || this.viseur ? "trace" : "pret"); }
    if (libre) { const picks = new Map(this.m.picks.map((p) => [p.seat, p.choice as { seal?: number; read?: boolean } | null])); for (const [i, a] of this.eleves) if (a !== me) { const c = picks.get(i); a.trace += ((c && c.seal !== undefined ? 0.8 : 0) - a.trace) * (1 - Math.exp(-dt * 4)); a.passe(c?.read ? "lit" : a.trace > 0.05 ? "trace" : "pret"); } }
    const coeur = f.centre(V()); for (const a of this.eleves.values()) if (!this.issue) a.vise.lerp(a === me && at !== null && at < 5 && !q ? this.sceaux[at]!.g.position : coeur, 1 - Math.exp(-dt * 5)); f.vise.lerp(at === 5 ? V(0, 1.7, 7) : at !== null && !this.joue_ ? this.sceaux[at]!.g.position : V(Math.sin(t * 0.5) * 1.6, 1.5, 5.4), 1 - Math.exp(-dt * 3)); f.avance(dt, t, b);
    // tablettes : la cire garde la chaleur du signe qu'on y a lu
    this.tabs.forEach((x, i) => { x.f += ((x.k === null ? 0 : 1) - x.f) * (1 - Math.exp(-dt * 3)); if (x.k !== null) x.feu.color.copy(SIGNE[x.k]!).lerp(new Color(1, 0.85, 0.55), 0.45).multiplyScalar(0.25 + x.f * 1.5 * (0.88 + 0.12 * Math.sin(t * 2 + i))); x.g.rotation.set(Math.sin(t * 0.7 + i) * 0.04 * b, (i ? -0.32 : 0.32) + Math.sin(t * 0.5 + i * 2) * 0.1 * b, Math.sin(t * 0.6 + i * 1.4) * 0.035 * b); });
    // les signes connus se voient aussi autour de lui
    this.souf -= dt * b; if (this.souf < 0 && !this.issue && f.peau.dissous.value < 0.2) { this.souf = 0.11; const s = this.w.signs, n = s.length; if (n) this.trahit(s[Math.floor(this.rnd(0, n)) % n]!, coeur); }
    if (this.brule) { f.centre(this.brule.g.position).add(V(0, 0, 0.35)); }
  }
  /** Une trace du signe `k` s'échappe du fléau. */
  private trahit(k: number, c: Vector3) { const R = this.rnd, a = R(0, 6.28), p = V(c.x + Math.cos(a) * R(0.7, 1.25), c.y + Math.sin(a) * R(0.5, 1), c.z + R(-0.2, 0.25)), C = SIGNE[k]!; if (k === 0) this.jette({ p, v: V(0, -0.1, 0), vie: 1.1, taille: R(0.028, 0.05), c: C.clone().multiplyScalar(0.7), sorte: 1, poids: 0.22, frein: 0.4 }); else if (k === 1) this.jette({ p, v: V(R(-0.2, 0.2), R(0.3, 0.7), 0.1), vie: R(0.9, 1.6), taille: R(0.02, 0.034), c: C, sorte: 0, poids: -0.03, frein: 0.5 }); else if (k === 4) this.jette({ p, v: V(R(-1.2, 1.2), R(-0.1, 0.1), 0), vie: 0.5, taille: 0.03, c: C.clone().multiplyScalar(0.7), sorte: 0, frein: 0.3, poids: 0 }); else this.jette({ p, v: V(R(-0.15, 0.15), k === 2 ? 0.05 : -0.18, 0.1), vie: R(1.2, 2), taille: R(0.022, 0.045), c: C.clone().multiplyScalar(0.55), sorte: 1, poids: 0.01, frein: 0.6 }); }

  // ───── récit de la manche ─────
  protected override apres() { this.joue_ = false; this.brule = null; for (const x of this.vols) x.g.visible = false; for (const x of this.sceaux) x.g.visible = !this.issue; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const me = this.m.me, moi = this.moi, nx = next.world as Vue, est = (...k: string[]) => (e: SceneEvent) => k.includes(e.k), coups = ev.filter(est("frappe", "frappe-juste", "frappe-avalee")), mien = coups.find((e) => e.s === me), rate = ev.find((e) => e.s === me && (e.k === "sceau-brise" || e.k === "lit-rate")), lu = ev.find((e) => e.s === me && e.k === "lit");
    this.joue_ = true; this.conduit(); const autres = ev.filter((e) => e.s !== undefined && e.s !== me && e.k !== "lit"), lisent = ev.filter((e) => e.k === "lit" && e.s !== me);
    if (rate && moi) await this.monRate(moi, rate); if (lu && moi) await this.maLecture(moi); if (ev.some(est("retenue"))) { this.dis("tenu", V(0, 2.5, 2)); await this.an.attend(1100, true); }
    if (lisent.length) { for (const e of lisent) this.eleves.get(e.s!)?.passe("lit"); this.o.sound("lit"); await this.an.attend(260); } const signe = ev.find(est("signe")); if (signe) await this.revele(signe.n!);
    if (mien && moi) { await this.monSceau(moi, mien); if (mien.k !== "frappe-avalee" && !ev.some(est("apaise"))) { for (const x of this.sceaux) x.g.visible = false; await this.face(moi, ["poing", "leve", "vague"][this.m.picks.length % 3]!, TEINTES[mien.t!]!); moi.passe("pret"); this.autour(true); } }
    const partis = autres.filter((e) => e.k.startsWith("frappe")); for (const e of autres) if (!e.k.startsWith("frappe") && e.s !== undefined) { const a = this.eleves.get(e.s); a?.passe("rate"); }
    if (partis.length) { await this.recule(); await Promise.all(partis.map(async (e, i) => { await this.an.attend(Math.min(i, 9) * 170); await this.sceauDe(e, i); })); }
    for (const e of ev) if (e.k === "accord") { const c = this.bete!.centre(V()); this.dis("groupe", c.clone().add(V(0, 0.5, 0)), e.n); this.o.sound("forte"); this.lumiere(c, 12, TEINTES[e.t!]!); this.choque(c, TEINTES[e.t!]!); await this.an.attend(320, true); }
    for (const e of ev) {
      if (e.k === "nourri") await this.nourri(e.n!);
      else if (e.k === "assaut") await this.assaut(e.n!, nx);
      else if (e.k === "etourdi") await this.etourdi();
      else if (e.k === "change") await this.change2();
      else if (e.k === "apaise") await this.apaise(e.t!);
      else if (e.k === "arrive") await this.arriveFleau(nx.at);
      else if (e.k === "cercle-rompu") await this.rompu();
      else if (e.k === "aube") await this.leJour();
    }
    if (ev.some(est("apaise")) && !ev.some(est("arrive"))) await this.victoire(); else if (!this.issue) { await this.recule(420); }
  }
  /** Retour au cadre large, dans l'axe. */
  private async recule(ms = 380) { const v = { p: V(0, this.oeil, 9), c: V(0, 2.64, 0), f: this.champ(1.9, this.large ? 2.62 : 3.4, 9) }; if (this.libre && this.cur.p.z < 7.2) { this.cur.p.set(0, 2.3, 8.6); this.cur.c.copy(v.c); this.cur.f = v.f; this.coupe(); } await this.va(v, ms); }
  private choque(p: Vector3, c: Color, k = 1) { const f = this.bete!; f.peau.teinte.copy(c).multiplyScalar(1.6 * k); f.peau.frappe.value.set(p.x, p.y, p.z, 0); void this.an.joue(950, (q) => { f.peau.frappe.value.w = q; }, droit); }

  /** Mon sceau : les mains se ramassent, la lumière de la crypte baisse, puis tout part d'un coup. */
  private async monSceau(a: Exorciste, e: SceneEvent) {
    const x = this.sceaux[e.t!]!, C = TEINTES[e.t!]!, large = this.large, f = this.bete!, juste = e.k === "frappe-juste", avale = e.k === "frappe-avalee", me = a.g.position; this.accroche = e.t!; x.libre = false;
    // 1. élan : on passe devant, près de son visage ; le sceau revient entre ses mains, la crypte s'assombrit
    const r0 = x.g.scale.x, haut = V(me.x, 1.62, me.z - 0.62), pres = V(me.x, 1.34, me.z - 0.5); this.gainV = 0.5; a.trace = 0.62; a.passe("trace"); x.eclat = 2.6; x.halo = 0.9; x.trace = 1; x.tour = 7; x.g.position.copy(haut); this.lampe.color.copy(C); this.lampeV = 2.6; this.o.sound("pose"); this.autour(false);
    void this.plan({ p: V(large ? 1.35 : 0.92, 1.38, me.z - 2.15), c: V(me.x, 1.42, me.z - 0.2), f: large ? 44 : 60 }, { p: V(large ? 1.1 : 0.72, 1.46, me.z - 1.9), f: large ? 40 : 55 }, 760); await this.an.attend(150, true); a.passe("arme"); await this.an.joue(560, (k) => { x.g.position.lerpVectors(haut, pres, k); x.g.scale.setScalar(r0 * (1 - 0.3 * k)); this.lampe.position.copy(x.g.position).add(V(0, 0.15, -0.35)); if (Math.floor(k * 24) % 2 === 0) { const q = this.rnd(0, 6.28); this.jette({ p: x.g.position.clone().add(V(Math.cos(q) * 0.55, Math.sin(q) * 0.55, 0)), v: V(-Math.cos(q) * 2.2, -Math.sin(q) * 2.2, 0), vie: 0.24, taille: 0.026, c: C, sorte: 0, poids: 0, frein: 0 }); } }, doux, true); await this.an.attend(70, true);
    // 2. il part : coupe franche dans son dos, et on file derrière lui
    const but = f.centre(V()).add(V(0, 0, 0.55)), arc = lance(pres, but, 0.35), q = V(), grand = juste ? 0.92 : 0.68; a.passe("pousse"); a.vent = 0.6; this.o.sound("frappe"); this.secoue(0.24); this.r.obturateur = 0.9; let lent = false; const c0 = V(large ? 0.75 : 0.5, 1.85, me.z + 0.25), v0 = V(0, 1.9, 2), f0 = large ? 50 : 68; if (this.libre) { this.cur.p.copy(c0); this.cur.c.copy(v0); this.cur.f = f0; this.coupe(); }
    await this.an.joue(600, (k) => { arc(k, x.g.position); x.g.scale.setScalar(MathUtils.lerp(r0 * 0.7, grand, entre(k))); x.g.rotation.x = (1 - k) * -0.25; this.lampe.position.copy(x.g.position).add(V(0, 0, 0.5)); if (k > 0.74 && !lent) { lent = true; this.an.ralentit(0.2, 360); } this.jette({ p: x.g.position.clone().add(V(this.rnd(-1, 1) * x.g.scale.x, this.rnd(-1, 1) * x.g.scale.x, 0)), v: V(0, 0, 1.4), vie: 0.34, taille: 0.03, c: C, sorte: 0, poids: 0.05 }); if (!this.libre) return; const s = doux(Math.min(1, k * 1.25)); arc(Math.max(0, k - 0.1), q); this.cur.p.lerpVectors(c0, V(large ? 0.9 : 0.55, 2.2, 4.5), s); this.cur.c.lerpVectors(v0, but, s); this.cur.f = MathUtils.lerp(f0, large ? 44 : 60, s); }, (k) => k * k * (1.6 - 0.6 * k));
    // 3. il s'imprime
    this.r.obturateur = 0.55; x.g.rotation.x = 0; this.lampeV = 0; this.gainV = 1; if (avale) { await this.avale(x, e); return; }
    this.o.sound(juste ? "forte" : "frappe"); this.lumiere(but, juste ? 17 : 11, C); this.frappe(but, juste ? 1 : 0.6); this.secoue(juste ? 0.6 : 0.34); this.eclats(but, juste ? 30 : 16, juste ? 5.5 : 3.8, C); this.choque(but, C, juste ? 1.3 : 0.8); f.encaisse(juste ? 2.6 : 1.5, 0.2); this.dis(juste ? "double" : "mien", but.clone().add(V(0, 0.15, 0)), e.n); this.brule = x; x.eclat = 3; x.halo = 1; x.tour = 1; f.peau.vif.value = Math.max(0.25, f.peau.vif.value - 0.2);
    void this.va({ p: V(large ? 0.5 : 0.28, 2.3, 6.3), c: V(0, 2.9, 0), f: large ? 42 : 58 }, 900); await this.an.attend(juste ? 760 : 520, true); await this.an.joue(300, (k) => { x.g.scale.setScalar(grand * (1 + k * 0.25)); x.eclat = 3 * (1 - k); x.halo = 1 - k; }, droit, true); this.brule = null; x.g.visible = false; this.autour(true);
  }
  /** Les sceaux qui ne servent pas s'effacent le temps du récit : rien ne passe entre la caméra et l'action. */
  private autour(v: boolean) { for (const y of this.sceaux) { const pris = y.k === this.accroche; if (pris && !v) continue; if (v && !pris) { y.place(this.siege(y.k), 0.02); y.taille = this.rayon; y.eclat = 0.5; y.halo = 0; y.trace = 0; } if (!pris) y.g.visible = v; } }
  /** Avalé : le fléau ouvre la bouche, le sceau y tourne et s'éteint. */
  private async avale(x: Sceau, e: SceneEvent) { const f = this.bete!, b = x.g.position.clone(), r = x.g.scale.x; f.rage = 1; this.dis("degats", b.clone().add(V(0, 0.2, 0)), e.n); this.o.sound("rate"); await this.an.joue(620, (k) => { f.centre(x.g.position).add(V(0, -0.1, 0.55 - k * 0.75)); x.g.scale.setScalar(r * (1 - k * 0.9)); x.g.rotation.z = k * 6; x.eclat = 4 * (1 - k); x.halo = 1 - k; }, entre, true); x.g.visible = false; this.autour(true); x.g.rotation.z = 0; f.rage = 0; f.peau.vif.value = Math.min(1.3, f.peau.vif.value + 0.3); this.choque(f.centre(V()), LILAS, 0.7); await this.an.attend(260, true); }
  /** Raté : le sceau vacille, s'éteint, et l'anneau retombe dans les mains. Rien ne part. */
  private async monRate(a: Exorciste, e: SceneEvent) {
    const me = a.g.position, large = this.large; if (e.k === "lit-rate") { a.passe("rate"); this.o.sound("rate"); this.dis("rate", V(me.x, 2.1, me.z - 0.4)); this.gainV = 0.8; await this.an.attend(950, true); this.gainV = 1; return; }
    const x = this.sceaux[e.t!]!; this.accroche = e.t!; x.libre = false; const p0 = x.g.position.clone(), r0 = x.g.scale.x, bas = V(me.x, 1.16, me.z - 0.46); this.autour(false);
    void this.va({ p: V(large ? 1.1 : 0.72, 1.62, me.z - 2.05), c: V(me.x - 0.02, 1.36, me.z - 0.1), f: large ? 42 : 56 }, 1); this.coupe(); a.trace = 0.5; a.passe("trace"); x.eclat = 2.6; x.halo = 1; x.vacille = 0.9; x.g.position.set(me.x, 1.5, me.z - 0.5); this.lampe.color.copy(TEINTES[x.k]!); this.lampe.position.copy(x.g.position).add(V(0, 0, -0.3)); this.lampeV = 3; await this.an.attend(430, true);
    a.passe("rate"); this.bete!.rire = 1.4; this.o.sound("rate"); this.dis("rate", V(me.x, 1.95, me.z - 0.3)); x.eclat = 0; x.halo = 0; x.tour = 0; this.lampe.color.copy(FLAMME); this.lampe.position.set(me.x + 0.5, 1.9, me.z - 1.5); this.lampeV = 1.5; const h0 = x.g.position.clone(); this.fumee(h0.clone().add(V(-0.34, -0.3, 0)), 2, new Color(0.05, 0.055, 0.055), 0.2); this.fumee(h0.clone().add(V(0.34, -0.3, 0)), 2, new Color(0.05, 0.055, 0.055), 0.2); await this.an.joue(420, (k) => { x.g.position.lerpVectors(h0, bas, k); x.g.rotation.x = -1.25 * k; }, entre, true); this.o.sound("compte"); await this.an.attend(620, true); this.lampeV = 0; this.coupe();
    x.g.rotation.x = 0; x.g.position.copy(p0); x.g.scale.setScalar(r0); x.libre = true; x.vacille = 0; x.vers.copy(this.siege(x.k)); x.taille = this.rayon; x.eclat = 0.4; x.tour = 0.2; this.autour(true); const l = this.large; if (this.libre) { this.cur.p.set(0, this.oeil, 9); this.cur.c.set(0, 2.64, 0); this.cur.f = this.champ(1.9, l ? 2.62 : 3.4, 9); }
  }
  /** Je lis : ma main se lève, une nappe de clarté passe sur lui. */
  private async maLecture(a: Exorciste) { const f = this.bete!, c = f.centre(V()); a.passe("lit"); this.o.sound("lit"); void this.va({ p: V(0, 2.4, 6.4), c: V(0, 3, 0), f: this.large ? 46 : 62 }, 900); this.choque(V(c.x, c.y - 0.2, c.z + 1), LAGUNE, 0.9); f.sommeil = 0.3; this.lampe.color.copy(LAGUNE); this.lampe.position.set(0, 2.4, 2.4); this.lampeV = 8; await this.an.attend(780, true); this.lampeV = 0; f.sommeil = 0; }
  /** Une tablette de cire se grave. */
  private async revele(k: number) { const t = this.tabs.find((x) => x.k === null); if (!t) return; const p = t.g.position.clone(); this.o.sound("indice"); this.grave(t, k); t.f = 3.2; this.lumiere(p.clone().add(V(0, 0, 0.3)), 9, SIGNE[k]!); this.eclats(p.clone().add(V(0, 0, 0.15)), 9, 1.8, SIGNE[k]!); this.dis("signe", p.clone().add(V(0, -0.62, 0)), k); const e = t.g.scale.x; await this.an.joue(520, (q) => t.g.scale.setScalar(e * (1 + 0.28 * Math.sin(q * Math.PI))), doux, true); await this.an.attend(420, true); }
  /** Le sceau d'un autre, depuis sa place. */
  private async sceauDe(e: SceneEvent, i: number) {
    const x = this.vols[i % this.vols.length]!, a = this.eleves.get(e.s!), C = TEINTES[e.t!]!, f = this.bete!, de = a ? a.g.position.clone().add(V(0, 1.4, -0.5)) : V((i % 2 ? 1 : -1) * 3.2, 1.6, 5.5), dec = V(((i * 41) % 60) / 60 - 0.5, ((i * 23) % 50) / 50 - 0.45, 0.5), but = f.centre(V()).add(dec), r = e.k === "frappe-juste" ? 0.5 : 0.36, arc = lance(de, but, 0.5); a?.passe("pousse"); x.devient(e.t!); x.g.visible = true; x.eclat = 3.4; x.halo = 1.1; x.trace = 1; x.tour = 6; this.o.sound("pose");
    await this.an.joue(430, (k) => { arc(k, x.g.position); x.g.scale.setScalar(MathUtils.lerp(0.14, r, k)); }, (k) => k * k * (1.5 - 0.5 * k)); this.o.sound("frappe"); this.lumiere(but, e.k === "frappe-juste" ? 15 : 9, C); this.eclats(but, e.k === "frappe-juste" ? 12 : 7, 3.4, C); this.choque(but, C, 0.6); f.encaisse(0.9, dec.x); this.secoue(0.14); this.dis("degats", but.clone().add(V(dec.x * 0.6, 0.3, 0)), e.n); f.peau.vif.value = Math.max(0.22, f.peau.vif.value - 0.07); await this.an.joue(300, (k) => { x.eclat = 3.4 * (1 - k); x.halo = 1.1 * (1 - k); x.g.scale.setScalar(r * (1 + k * 0.3)); }, droit); x.g.visible = false; void this.an.attend(300).then(() => { if (a?.posture === "pousse") a.passe("pret"); });
  }
  private async nourri(n: number) { const f = this.bete!; f.rire = 1; await this.recule(300); this.o.sound("alerte"); f.enfle = 1.14; f.rage = 0.5; this.voile(0.5, 0.05, 0.3, 0.16); this.choque(f.centre(V()), LILAS, 1); f.peau.vif.value = Math.min(1.4, f.peau.vif.value + 0.35); this.dis("nourri", f.centre(V()).add(V(0, 0.7, 0)), n); await this.an.attend(560, true); f.rage = 0; f.enfle = 1.04; }
  /** Il souffle sur le cercle : les bougies s'éteignent une à une, l'équipe se protège. */
  private async assaut(_n: number, nx: Vue) {
    const f = this.bete!; await this.recule(160); void this.va({ p: V(0, 3.35, 8.7), c: V(0, 2.1, 0.4), f: this.champ(2.15, this.large ? 2.5 : 3.3, 8.7) }, 620); f.rage = 1; f.enfle = 1.1; this.o.sound("alerte"); this.gainV = 0.62; await this.an.joue(430, (k) => f.pos.set(0, 0.12 * k, -0.5 * k), doux, true); this.o.sound("assaut"); void this.an.joue(260, (k) => f.pos.set(0, 0.12 - 0.3 * k, -0.5 + 1.35 * k), entre, true);
    for (const a of this.eleves.values()) { a.passe("garde"); a.vent = 1; } await this.an.attend(190, true); const c = f.centre(V()); for (let i = 0; i < 16 * this.r.r.eclats; i++) { const q = this.rnd(-0.7, 0.7); this.jette({ p: c.clone().add(V(this.rnd(-0.5, 0.5), this.rnd(-0.5, 0.3), 0.5)), v: V(Math.sin(q) * 5, this.rnd(-2.2, -0.4), Math.cos(q) * 6.5), vie: this.rnd(0.5, 1), taille: this.rnd(0.5, 0.9), c: CENDRE, sorte: 2, frein: 1.1, grandit: 1.5, poids: 0 }); }
    this.secoue(0.5); this.voile(0.22, 0.02, 0.16, 0.3); this.frappe(c, 0.5); const avant = this.feuV.slice(0, this.nb).filter((v) => v > 0).length, apres = nx.circle <= 0 ? 0 : Math.max(1, Math.round((nx.circle / Math.max(1, nx.circleMax)) * this.nb)); for (let i = avant - 1; i >= apres; i--) { this.feuV[i] = 0; const p = this.bougie(i); this.fumee(p, 1, new Color(0.25, 0.27, 0.27), 0.35); this.o.sound("compte"); await this.an.attend(80, true); } await this.an.attend(360, true);
    f.rage = 0; f.enfle = 1; this.gainV = 1; await this.an.joue(420, (k) => f.pos.set(0, -0.18 * (1 - k), 0.85 * (1 - k)), doux, true); for (const a of this.eleves.values()) a.passe("pret");
  }
  /** Le bon sceau l'a figé : ses paupières tombent, un anneau le tient. */
  private async etourdi() { const f = this.bete!; f.vertige = 1; void this.an.attend(1500).then(() => this.an.joue(700, (k) => { f.vertige = 1 - k; })); const x = this.vols[0]!, c = f.centre(V()); await this.recule(300); f.sommeil = 1; this.o.sound("lit"); x.devient(this.accroche !== null && this.accroche < 5 ? this.accroche : x.k); x.g.visible = true; x.eclat = 0; x.halo = 1.2; x.trace = 1; x.tour = 1.4; await this.an.joue(760, (k) => { x.g.position.set(c.x, c.y - 0.55 + Math.sin(k * 3.1) * 0.2, c.z - 0.5); x.g.rotation.set(-1.25, 0, k * 1.4); x.g.scale.setScalar(1.55 * elan(Math.min(1, k * 2))); x.halo = k > 0.7 ? 1.2 * (1 - (k - 0.7) / 0.3) : 1.2; f.g.rotation.z = Math.sin(k * 14) * 0.05 * (1 - k); }, droit, true); x.g.visible = false; x.g.rotation.set(0, 0, 0); f.sommeil = 0; }
  private async change2() { const f = this.bete!; this.o.sound("alerte"); this.voile(0.5, 0.05, 0.3, 0.2); this.dis("nourri", f.centre(V()).add(V(0, 0.8, 0)), 0); await this.an.joue(380, (k) => { f.peau.dissous.value = k * 0.55; }, doux, true); f.peau.ligne.copy(nature(null)); await this.an.joue(420, (k) => { f.peau.dissous.value = 0.55 * (1 - k); }, doux, true); }
  /** Apaisé : son sceau s'ouvre derrière lui, il ferme les yeux et s'en va en cendres claires. */
  private async apaise(k: number) {
    const f = this.bete!, x = this.vols[0]!, C = TEINTES[k]!; await this.recule(360); this.o.sound("domaine"); f.sommeil = 1; f.peau.ligne.copy(C); f.peau.vif.value = 1.3; x.devient(k); x.g.visible = true; x.trace = 0; x.halo = 1.5; x.eclat = 0; x.tour = 0.8; const c = f.centre(V()); x.g.position.set(0, c.y - 0.05, -1); x.g.rotation.set(0, 0, 0); this.lampe.color.copy(C); this.lampe.position.set(0, c.y, 2); this.lampeV = 10; void this.va({ p: V(0, 2.3, 7.7), c: V(0, 2.95, 0), f: this.champ(1.75, 2.5, 7.7) }, 1900);
    await this.an.joue(760, (q) => { x.trace = q; x.g.scale.setScalar(1.55 + q * 0.15); }, doux, true); x.eclat = 2.4; this.o.sound("apaise"); this.lumiere(c, 14, C); let n = 0; await this.an.joue(1350, (q) => { f.peau.dissous.value = q; f.pos.y = q * 0.35; if (q * 60 > n) { n += 1.1 / this.r.r.eclats; const a = this.rnd(0, 6.28); this.jette({ p: c.clone().add(V(Math.cos(a) * this.rnd(0.2, 1.1), this.rnd(-1.4, 1.2), this.rnd(-0.3, 0.6))), v: V(this.rnd(-0.25, 0.25), this.rnd(0.5, 1.6), this.rnd(0, 0.3)), vie: this.rnd(1, 1.9), taille: this.rnd(0.03, 0.055), c: C, sorte: 0, poids: -0.05, frein: 0.7 }); } }, droit, true); this.lampeV = 0; await this.an.joue(420, (q) => { x.halo = 1.5 * (1 - q); x.eclat = 2.4 * (1 - q); x.g.scale.setScalar(1.7 + q * 0.5); }, sort, true); x.g.visible = false; f.pos.y = 0;
  }
  /** Le suivant monte de la brume. */
  private async arriveFleau(at: number) { this.appelle(at); const f = this.bete!; f.peau.ligne.copy(nature(null)); f.peau.dissous.value = 1; this.o.sound("alerte"); this.gainV = 0.55; for (const t of this.tabs) this.grave(t, null); this.cercle(1); await this.an.attend(160, true); await this.an.joue(1050, (k) => { f.peau.dissous.value = 1 - k; f.pos.y = -1.1 * (1 - k); f.rage = k > 0.75 ? 0.7 : 0; }, doux, true); this.gainV = 1; this.secoue(0.22); await this.an.attend(320, true); f.rage = 0; }
  private async victoire() {
    this.issue = "apaise"; this.cercle(1); this.gainV = 1.1; this.o.sound("victoire"); for (const x of this.sceaux) x.g.visible = false; for (const t of this.tabs) t.g.visible = false; const l = [...this.eleves.values()], me = this.moi; for (const a of l) a.passe("pret"); await this.an.attend(260, true);
    // ils se retournent, la lune dans le dos
    const large = this.large; for (const [i, a] of l.entries()) { const s = a === me ? 0 : i % 2 ? -1 : 1, n = Math.ceil(i / 2); a.place(V(s * n * (large ? 0.95 : 0.62), 0, 5.2 - n * 0.55)); a.vise.set(0, 1.55, 9); a.face(V(a.g.position.x * 0.3, 1, 9.5)); } this.lieu.lampe.target.position.set(0, 1.2, 4.8); void this.neige(4.5); void this.va({ p: V(0, 1.5, 8.5), c: V(0, large ? 1.7 : 1.95, 4.4), f: this.champ(large ? 1.5 : 0.95, 1.15, 3.3) }, 1500); await this.an.attend(620, true); for (const a of l) a.passe("salue"); await this.an.attend(760, true);
    // chacun remporte une flamme du cercle au creux des mains
    this.flammes2 = l.map((a) => { const x = new Mesh(this.tient(new SphereGeometry(1, 12, 9)), this.tient(new MeshBasicMaterial({ color: new Color(1, 0.62, 0.24).multiplyScalar(2.2), toneMapped: false }))); this.s.add(x); a.gai = true; a.passe("tientObjet"); return { x, a }; }); this.o.sound("lit"); await this.an.attend(700, true); for (const [i, a] of l.entries()) { a.passe("brandit"); await this.an.attend(i ? 130 : 260, true); } await this.an.attend(500, true); this.ph = "fin";
  }
  /** Le cercle est rompu : le noir, et ses yeux. */
  private async rompu() { const f = this.bete!; this.issue = "rompu"; for (let i = 0; i < this.feuV.length; i++) this.feuV[i] = 0; this.o.sound("brise"); this.secoue(0.5); for (const x of this.sceaux) x.eclat = 0; await this.an.attend(300, true); this.gainV = 0.07; f.rage = 0.6; f.vise.set(0, 1.5, 8); for (const a of this.eleves.values()) { a.passe("garde"); a.vent = 0.7; } this.o.sound("defaite"); void this.va({ p: V(0, 1.9, 9.1), c: V(0, 2.8, 0), f: this.champ(1.8, 2.7, 9.1) }, 1900); await this.an.joue(1500, (k) => f.pos.set(0, -0.2 * k, 1.1 * k), doux, true); for (const a of this.eleves.values()) a.passe("las"); for (const x of this.sceaux) x.g.visible = false; for (const t of this.tabs) t.g.visible = false; await this.an.attend(500, true); this.ph = "fin"; }
  /** L'aube se lève trop tôt : il se défait dans la lumière, sans avoir été scellé. */
  private async leJour() { const f = this.bete!; this.issue = "aube"; this.o.sound("gong"); this.aubeV = 1; this.gainV = 1.15; for (const x of this.sceaux) { x.eclat = 0; x.halo = 0; } f.sommeil = 0.8; void this.va({ p: V(0, 2, 9.1), c: V(0, 2.9, 0), f: this.champ(1.9, 2.9, 9.1) }, 2000); for (const a of this.eleves.values()) a.passe("las"); await this.an.attend(700, true); this.o.sound("defaite"); await this.an.joue(1500, (k) => { f.peau.dissous.value = k; f.pos.set(0, 0.5 * k, -1.2 * k); }, doux, true); for (const x of this.sceaux) x.g.visible = false; for (const t of this.tabs) t.g.visible = false; for (let i = 0; i < this.nb; i++) this.feuV[i] = 0; await this.an.attend(400, true); this.ph = "fin"; }
  /** Entrée : les bougies s'allument deux par deux, le fléau se forme dans la lune, les sceaux s'éveillent. */
  protected override async arrive() {
    const f = this.bete!, feu = [...this.feuV], v = (() => { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; })(); this.feux.force.fill(0); this.feuV.fill(0); this.gain = 0.2; this.gainV = 0.5; f.peau.dissous.value = 1; for (const x of this.sceaux) { x.place(V(0, 1.2, 4.4), 0.01); x.eclat = 0; } this.joue_ = true; this.cur.p.set(0, 0.55, 7.4); this.cur.c.set(0, 2.6, 0); this.cur.f = this.large ? 52 : 70; this.coupe(); void this.va({ p: v.p, c: v.c, f: v.f }, 3000, doux);
    for (let i = 0; i < this.feuV.length; i += 2) { this.feuV[i] = feu[i]!; this.feuV[i + 1] = feu[i + 1]!; if (i < this.nb) this.o.sound("geste"); await this.an.attend(95, true); } this.gainV = 1; this.o.sound("alerte"); f.rage = 0.6; await this.an.joue(950, (k) => { f.peau.dissous.value = 1 - k; f.pos.y = -0.7 * (1 - k); }, doux, true); f.rage = 0; this.joue_ = false; this.o.sound("lit"); await this.an.attend(500, true);
  }
  protected override range() { super.range(); this.bete?.detruit(); for (const x of [...this.sceaux, ...this.vols]) x.detruit(); }
}
