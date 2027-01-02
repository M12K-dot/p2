import type { DoubleView } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, Mesh, type MeshStandardMaterial, type Vector3 } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { Ressort, doux, droit, entre, sort } from "../trois-d/anime";
import { monteLieu, reflets, type Lieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V, lance, type Camera } from "../trois-d/scene";
import type { Options3D, Phase, Place } from "../trois-d/types";
import { Athlete } from "./athlete";
import { BRAISE, BUT, CAGE, CENDRE, CHAUX, CIEL, CITRON, CRATERE, LAVE, POINT, REFLETS, Tableau, auraMat, ciel, couloirs, filet, lave } from "./cratere";
import type { DitSelection } from "./types";

/** Où vise chaque tir, vu de celui qui tire : en bas à gauche, sous la barre, à droite. */
const COINS = [V(-1.72, 1.42, BUT), V(0, 1.76, BUT), V(1.72, 1.42, BUT)];
const R = 0.148, MARQUE = V(0, 0, POINT), BALLE = V(0, R, POINT);
type Issue = "but" | "but-appuye" | "arret" | "contre" | "a-cote" | "absent";
type Tir = { k: Issue; t: number; n?: number };

/**
 * Double Élimination : une séance de tirs au but au-dessus de la lave. À chaque manche, je tire, puis je garde.
 * Un tir raté ne part pas : le pied d'appui glisse, le ballon ne quitte pas son point.
 */
export class DoubleScene extends SceneVolume<SceneModel, SoundName, DitSelection> {
  protected override sonAccroche: SoundName = "toucher";
  private lieu: Lieu; private mat: MeshStandardMaterial; private cage: Mesh; private choc = { value: [0, 0, 0, 0] as [number, number, number, number] }; private creux = new Ressort(0, 210, 7); private tab = new Tableau(); private coulee = { value: 1 }; private balle: Mesh; private feu = 0;
  private aura = { value: 0 }; private auraVers = 0; private auraC = { value: CITRON.clone() }; private matAura; private cibles: { g: Group; vif: { value: number } }[] = []; private gens = new Map<number, Athlete>(); private duo: [Athlete | null, Athlete | null] = [null, null]; private paire: [number, number] | null = null; private public_: Athlete[] = [];
  private tirs: [number[], number[]] = [[], []]; private marque: [number, number] = [0, 0]; private joue_ = false; private gagne: boolean | null = null; private braises = 0;
  constructor(r: Rendu, private packs: { lieu: Pieces; joueurs: Pieces }, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, m, o); const env = this.tient(reflets(r.gl, 0x080c1e, REFLETS)); this.s.environment = env.texture; this.s.environmentIntensity = 0.95; this.s.add(ciel(this.temps));
    this.lieu = monteLieu(r, this.s, this.c, packs.lieu, this.temps, CRATERE); const coule = this.tient(lave(this.temps, this.coulee)); for (const x of this.lieu.groupe.children) if (x.name === "lave") (x as Mesh).material = coule; else if (x.name === "objets" || x.name === "murs") x.castShadow = false;
    this.mat = this.matiere(); this.matAura = this.tient(auraMat(this.temps, this.aura, this.auraC)); const J = packs.joueurs.geo;
    this.cage = this.piece(J.cage!, this.mat, { mobile: false }); this.cage.position.z = BUT; this.s.add(this.cage, filet(this.choc), ...this.tab.mailles); this.balle = this.piece(J.ballon!, this.mat); this.s.add(this.balle);
    COINS.forEach((p) => { const g = new Group(), vif = { value: 0 }; g.add(couloirs(this.temps, CITRON, vif)); g.position.copy(p).add(V(0, 0, 0.1)); this.cibles.push({ g, vif }); this.s.add(g); });
    r.grade = { exposition: 1.12, contraste: 1.1, saturation: 1.14, ombres: [0.0, 0.004, 0.03], lumieres: [1.03, 1, 0.94], vignette: 0.45, halo: 0.4, grain: 0.02 };
    this.pose(); this.coupe();
  }
  private get w() { return this.m.world as DoubleView; }
  private athlete(i: number, camp: 0 | 1, joue = true): Athlete { let a = this.gens.get(i); if (!a) { const s = this.m.seats[i]!; a = new Athlete(this.packs.joueurs, s.look, this.c, this.r.r.fin, i, camp, s.me && this.r.r.niveau !== "legere" ? this.matAura : undefined, !joue); a.ombre(joue); if (joue) a.mobile(); this.gens.set(i, a); this.s.add(a.g); } return a; }

  // ───── mise en place ─────
  /** Le match que l'on voit : le mien, ou celui de deux autres quand je me repose ou que je suis sorti. */
  private match(w = this.w): [number, number] | null { const me = this.m.me; if (me !== null && w.foe !== null) return [me, w.foe]; const a = w.players.findIndex((p, i) => p.losses < 2 && p.foe !== null && i !== me); return a < 0 ? null : [a, w.players[a]!.foe!]; }
  protected pose() {
    const w = this.w, n = this.match(w); const neuf = !this.paire || !n || this.paire[0] !== n[0] || this.paire[1] !== n[1]; if (neuf) { for (const [i, a] of this.gens) { a.detruit(); this.s.remove(a.g); this.gens.delete(i); } this.public_ = []; this.tirs = [Array(w.shots).fill(-1) as number[], Array(w.shots).fill(-1) as number[]]; this.paire = n; this.duo = [null, null]; }
    if (w.shot === 1 && !neuf) this.tirs = [Array(w.shots).fill(-1) as number[], Array(w.shots).fill(-1) as number[]];
    if (n) { this.duo = [this.athlete(n[0], 0), this.athlete(n[1], 1)]; this.marque = w.score && n[0] === this.m.me ? [...w.score] : [w.players[n[0]]!.goals, w.players[n[1]]!.goals]; } this.tab.ecrit(this.marque[0], this.marque[1], this.tirs);
    const reste = this.m.seats.filter((x) => w.players[x.i]!.losses < 2 && !n?.includes(x.i)).slice(0, Math.max(0, this.r.r.agents - 4)); if (!this.public_.length) this.public_ = reste.map((x, k) => { const a = this.athlete(x.i, (k % 2) as 0 | 1, false); const s = k % 2 ? 1 : -1, z = -2.9 + Math.floor(k / 2) * 1.5; a.place(V(s * (5.1 + (k % 3) * 0.2), 0, z), s * -1.2); a.vise.set(0, 1.2, -2); a.passe(k % 3 ? "bras" : "debout"); return a; });
    this.range_(); this.auraVers = 0; this.feu = 0;
  }
  /** Place le tireur derrière le ballon et l'autre dans la cage. `inverse` : l'autre tire, je garde. */
  private range_(inverse = false) {
    const [a, b] = inverse ? [this.duo[1], this.duo[0]] : this.duo; this.balle.position.copy(BALLE); this.balle.visible = true; this.balle.rotation.set(0.4, 0.3, 0); if (a) { a.gante = false; a.g.rotation.z = 0; a.place(V(this.large ? -1.15 : -0.7, 0, this.large ? POINT + 1.45 : POINT + 1.9), Math.PI - 0.34); a.vise.set(0, 0.9, BUT); a.passe("pret"); }
    if (b) { b.gante = true; b.g.rotation.set(0, 0, 0); b.place(V(0, 0, BUT + 0.12), 0); b.vise.set(0, 0.7, POINT); b.passe("garde"); }
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown): number | null { const t = (pick as { tir?: number } | null)?.tir; return typeof t === "number" ? t : null; }
  private get moi() { return this.m.me !== null && this.duo[0] && this.paire?.[0] === this.m.me ? this.duo[0] : null; }
  private get fort() { return (this.m.pick as { fort?: boolean } | null)?.fort === true; }
  private get garde() { const g = (this.m.pick as { garde?: number } | null)?.garde; return typeof g === "number" ? g : 1; }
  protected override change(p: Phase) { const a = this.moi; if (!a) return; if (p === "question") { a.passe("vise"); this.auraVers = this.fort ? 1 : 0.55; this.o.sound("compte"); } else if (p === "choix") { a.passe("pret"); this.auraVers = 0; } }
  places(): Place[] { return COINS.map((p) => this.placeDe(p, 0.3, !!this.moi)); }

  // ───── caméra ─────
  protected vueDe(): Camera {
    const L = this.large, f = this.champ.bind(this), at = this.accroche, pt = at === null ? V(0, 1.1, BUT) : COINS[at]!;
    if (this.ph === "fin") { const a = this.duo[0]?.g.position ?? V(), q = Math.sin(this.t * 0.25) * 0.45; return this.gagne ? { p: V(a.x + Math.sin(q) * 3.1, 0.75, a.z + Math.cos(q) * 3.1), c: V(a.x, 1.3, a.z), f: f(0.75, 1.25, 3.1) } : { p: V(3.2 + q, 1.5, a.z + 3.4), c: V(a.x + 0.4, 0.95, a.z), f: f(1.1, 1.2, 4.6) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const p = V(pt.x * 0.25 + 0.95, 1.15, POINT + 3.1); return { p, c: V(pt.x * 0.45 - 0.05, 1.12, BUT + 1), f: f(1.95, 1.5, p.z - BUT) }; }
    const k = this.viseur?.force ?? 0, x = (this.viseur ? pt.x : 0) * (L ? 0.12 : 0.03), p = L ? V(0.35 + x, 1.9, 8.6 - k * 0.5) : V(0.1 + x, 2.3, 8.2); return { p, c: V(x * 1.5, L ? 1.25 : 0.0, BUT), f: f(L ? 3.3 : 2.5, 3.5, p.z - BUT) * (1 - (L ? k * 0.05 : 0)) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const L = this.lieu, vif = this.o.reduced ? 0.3 : 1, b = 0.5 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1); this.coulee.value = 1 + 0.16 * b * vif; L.teinte.setRGB(1.16 + 0.1 * b, 1.1, 1.12); this.c.lueur.value = 0.9 + 0.1 * b;
    // liserés : la lave derrière soi, le projecteur froid de l'autre côté, quel que soit le plan
    const d = V().copy(this.cur.c).sub(this.cur.p).setY(0).normalize(), g = V(d.z, 0, -d.x); this.c.r0d.value.copy(d).addScaledVector(g, 0.95).add(V(0, -0.12, 0)).normalize(); this.c.r0c.value.setRGB(3.1, 0.8, 0.14).multiplyScalar(0.86 + 0.28 * b); this.c.r1d.value.copy(d).addScaledVector(g, -0.9).add(V(0, 0.75, 0)).normalize(); this.c.r1c.value.setRGB(0.42, 0.68, 1.25); this.c.amb.value.setRGB(0.95, 0.9, 1);
    const veut = this.viseur && !this.joue_ ? 0.15 + 0.6 * this.viseur.force : this.auraVers; this.aura.value += (veut - this.aura.value) * (1 - Math.exp(-dt * 5)); this.auraC.value.copy(this.fort ? BRAISE : CITRON); const me = this.moi; if (me) { me.aura = this.aura.value > 0.03; if (this.aura.value > 0.3 && this.rnd() < dt * 20 * this.aura.value * vif) { const p = me.g.position, a = this.rnd(0, 6.28), q = this.rnd(0.35, 0.6); this.jette({ p: V(p.x + Math.cos(a) * q, 0.03, p.z + Math.sin(a) * q), v: V(Math.cos(a) * 0.3, this.rnd(0.5, 1.3), Math.sin(a) * 0.3), vie: this.rnd(0.4, 0.8), taille: 0.03, c: this.auraC.value, sorte: 0 }); } }
    this.braises += dt * 9 * vif * this.r.r.eclats; while (this.braises > 1) { this.braises--; const a = this.rnd(0, 6.28), q = this.rnd(8.5, 12); this.jette({ p: V(Math.cos(a) * q, -1, Math.sin(a) * q - 1), v: V(this.rnd(-0.5, 0.5), this.rnd(1.1, 2.6), this.rnd(-0.5, 0.5)), vie: this.rnd(1.8, 3.6), taille: this.rnd(0.03, 0.06), c: LAVE, sorte: 0, poids: -0.03 }); }
    this.choc.value[3] = this.creux.avance(dt); const libre = this.ph === "choix" || this.ph === "question" || this.ph === "attente"; this.cibles.forEach((c, i) => { const on = !!this.moi && libre && this.m.can !== undefined && (this.ph !== "question" || this.accroche === i), v = this.accroche === i ? 1 : 0; c.vif.value += (v - c.vif.value) * (1 - Math.exp(-dt * 10)); const e = c.g.scale.x, x = on ? 1 + 0.12 * v : 0.001; c.g.scale.setScalar(e + (x - e) * (1 - Math.exp(-dt * 12))); c.g.visible = c.g.scale.x > 0.02; });
    if (!this.joue_) { const a = this.duo[0], k = this.duo[1]; if (a && this.viseur) a.vise.lerp(COINS[this.accroche ?? 1]!, 1 - Math.exp(-dt * 8)); if (k) { k.g.position.x = Math.sin(t * 1.3) * 0.34 * vif; k.vise.set(k.g.position.x * 0.5, 0.6, POINT); } }
    if (this.feu > 0) { const p = this.balle.position; for (let i = 0; i < 2; i++) this.jette({ p: p.clone().add(V(this.rnd(-0.08, 0.08), this.rnd(-0.08, 0.08), this.rnd(-0.08, 0.08))), v: V(this.rnd(-0.5, 0.5), this.rnd(0.1, 1), this.rnd(-0.5, 0.5)), vie: this.rnd(0.16, 0.34), taille: 0.16 * this.feu, c: this.rnd() > 0.4 ? LAVE : BRAISE, sorte: 5 }); this.eclat.color.copy(BRAISE); this.eclat.position.copy(p).add(V(0, 0.25, 0)); this.flash = Math.max(this.flash, 3.5 * this.feu); }
    for (const a of this.gens.values()) a.avance(dt, t);
  }
  protected override sol(x: number, z: number) { return Math.abs(x) > 7.4 || z < -8.4 || z > 8.6 ? -3 : 0; }

  // ───── récit ─────
  override play(faits: SceneEvent[], next: SceneModel) { const w = next.world as DoubleView; return super.play(w.high.length + w.low.length <= 1 && !faits.some((e) => e.k === "fin") ? [...faits, { k: "fin" }] : faits, next); }
  protected override apres() { this.coupe(); this.joue_ = false; this.feu = 0; this.auraVers = 0; }
  /** Ce qu'il advient du tir de `i`, d'après les faits. */
  private tirDe(ev: SceneEvent[], i: number): Tir | null { for (const e of ev) { if (e.s === i && (e.k === "but" || e.k === "but-appuye" || e.k === "a-cote" || e.k === "absent")) return { k: e.k, t: e.t ?? 1 }; if (e.o === i && (e.k === "arret" || e.k === "contre")) return { k: e.k, t: e.t ?? 1 }; } return null; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const n = this.paire, w = this.w; if (!n) { await this.an.attend(500); return; } const moi = n[0] === this.m.me, a = this.tirDe(ev, n[0]), b = this.tirDe(ev, n[1]), at = w.shot - 1; this.joue_ = true;
    if (a) { await this.tire(a, moi ? "moi" : "tele", 0, at); }
    if (b) { this.range_(true); await this.tire(b, moi ? "garde" : "tele", 1, at); }
    const g = ev.find((e) => (e.k === "gagne" || e.k === "au-souffle") && n.includes(e.s!)); if (g) await this.verdict(g.s === n[0] ? 0 : 1, moi, ev, next); else { this.conduit(false); }
  }
  /** Le score monte au tableau. */
  private inscrit(camp: 0 | 1, at: number, ok: boolean, n = 1) { this.tirs[camp][at] = ok ? 1 : 0; if (ok) this.marque[camp] += n; this.tab.ecrit(this.marque[0], this.marque[1], this.tirs); this.tab.eclat.value = 3; void this.an.joue(700, (k) => { this.tab.eclat.value = 3 - 2 * k; }, sort); }
  /**
   * Un tir, de l'élan au filet. `vue` : « moi », la caméra part derrière mon épaule et suit le ballon ; « garde », elle
   * est dans les filets, derrière mes gants ; « tele », au bord du terrain.
   */
  private async tire(x: Tir, vue: "moi" | "garde" | "tele", camp: 0 | 1, at: number) {
    const T = this.duo[camp]!, K = this.duo[1 - camp]!, L = this.large, f = this.champ.bind(this), b = this.balle, garde = vue === "garde", coin = COINS[garde ? 2 - x.t : x.t]!.clone(), appuye = x.k === "but-appuye", pare = x.k === "arret" || x.k === "contre", part = x.k !== "a-cote" && x.k !== "absent", cote = Math.sign(coin.x);
    this.conduit(); T.vise.copy(b.position); const d0 = V(-0.3, 0, POINT + 0.16);
    if (garde) void this.plan({ p: V(0.9, 1.75, BUT - 3.1), c: V(0, 1.1, POINT), f: f(1.15, 1.3, 2.3, 30, 62) }, { p: V(0.74, 1.62, BUT - 2.9), c: V(0, 1.0, POINT) }, 1000);
    else if (vue === "tele") void this.plan(L ? { p: V(4.9, 1.9, POINT + 3.2), c: V(-0.2, 0.95, -0.9), f: f(2.5, 1.7, 6.4) } : { p: V(2.5, 2.1, POINT + 4.6), c: V(-0.1, 0.8, -1.6), f: f(1.75, 1.6, 7.2, 30, 62) }, L ? { p: V(4.4, 1.5, POINT + 2.1), c: V(0, 0.95, -1.6) } : { p: V(1.9, 1.7, POINT + 3.9), c: V(0, 0.9, -2.2) }, 1300);
    else void this.va({ p: V(0.2, 0.72, POINT + 3.3), c: V(-0.16, 1.0, BUT + 1.5), f: f(1.3, 1.2, 2.9, 34, 62) }, 620);
    if (x.k === "absent") { this.o.sound("sifflet"); T.passe("tete"); this.dis("absent", T.g.position.clone().add(V(0, 1.95, 0))); await this.an.attend(1000); this.inscrit(camp, at, false); return; }
    if (vue === "moi") { this.auraVers = appuye ? 1 : part ? 0.7 : 0; this.o.sound(appuye ? "feu" : "monte"); } await this.an.attend(garde ? 380 : 260);
    T.passe("court"); this.o.sound("pas"); void this.an.attend(150).then(() => this.o.sound("pas")); if (appuye) this.feu = 0.35;
    if (!part) return this.glisse(T, K, vue, camp, at);
    await T.va(d0, 5); T.face(V(coin.x * 0.25, 0, BUT), true); T.passe("frappe"); await this.an.attend(200); // le pied touche
    const de = b.position.clone(), but = coin.clone().add(V(this.rnd(-0.08, 0.08), this.rnd(-0.06, 0.06), pare ? 0.42 : -CAGE.p * 0.62)), h = lance(de, but, appuye ? 0.12 : 0.5), courbe = (appuye ? 0.1 : 0.55) * -cote, der = V();
    this.o.sound("tir"); if (appuye) { this.feu = 1; this.o.sound("feu"); } this.lumiere(de, appuye ? 26 : 12, appuye ? BRAISE : CITRON); this.secoue(appuye ? 0.5 : 0.24); this.frappe(de, appuye ? 1 : 0.5); this.fumee(V(de.x, 0.05, de.z), appuye ? 7 : 4, new Color(0.3, 0.12, 0.07), 0.7); this.eclats(V(de.x, 0.05, de.z), appuye ? 16 : 7, 3, BRAISE); this.onde(V(de.x, 0.03, de.z), appuye ? BRAISE : CITRON, appuye ? 8 : 5);
    // le gardien : il va au bon coin s'il l'arrête, l'effleure sur un tir appuyé, sinon il part ailleurs
    const mien = this.garde, vers = pare || appuye ? cote : garde ? (mien === x.t ? 9 : Math.sign(COINS[2 - mien]!.x)) : cote === 0 ? 1 : -cote; void this.an.attend(pare ? 190 : 150).then(() => this.plonge(K, vers, pare || appuye ? coin : null));
    if (garde) void this.va({ p: V(coin.x * 0.5 + 0.3, 1.45, BUT - 2.9), c: V(coin.x * 0.36, 1.08, POINT) }, 560); const ms = appuye ? 520 : 660, c0 = { p: this.cur.p.clone(), c: this.cur.c.clone(), f: this.cur.f }; let lent = false;
    await this.an.joue(ms, (k) => {
      h(k, b.position); b.position.x += Math.sin(k * Math.PI) * courbe; b.rotation.x -= 0.42; b.rotation.y += 0.13 * -cote; if (!appuye && Math.floor(k * 40) % 2 === 0) this.jette({ p: b.position.clone(), v: V(), vie: 0.3, taille: 0.1, c: camp ? CIEL : CITRON, sorte: 5 });
      if (k > 0.66 && !lent) { lent = true; this.an.ralentit(appuye ? 0.3 : 0.2, garde ? 520 : 460); }
      if (!this.libre || garde) return; const q = Math.max(0, k - 0.24); h(q, der); der.x += Math.sin(q * Math.PI) * courbe; const s = doux(Math.min(1, k * 1.5));
      if (vue === "moi") { der.add(V(-cote * 0.7 + 0.1, 0.3, 2.25)); this.cur.p.lerpVectors(c0.p, der, s); this.cur.c.lerpVectors(c0.c, V(but.x * 0.56, but.y * 0.82, BUT), s); this.cur.f = MathUtils.lerp(c0.f, L ? 44 : 62, s); } else this.cur.c.lerpVectors(c0.c, V(but.x * 0.5, 1.1, BUT), s);
    }, droit);
    if (pare) return this.arrete(x, T, K, but, vue, camp, at); this.entre_(but, appuye, camp === 0 && vue === "moi");
    if (appuye && !garde) this.dis("appuye", but.clone().add(V(0, 0.55, 0.3))); else this.dis(garde ? "encaisse" : "but", but.clone().add(V(0, 0.55, 0.3))); this.inscrit(camp, at, true); await this.an.attend(garde ? 760 : 420, true);
    // le ballon retombe dans la cage
    void this.an.joue(420, (k) => { b.position.set(but.x * (1 - 0.1 * k), MathUtils.lerp(but.y, R, entre(k)), MathUtils.lerp(but.z, BUT - 0.55, k)); }, droit); if (garde) { K.passe("tete"); return; }
    if (vue === "tele") { T.passe("poing"); await this.an.attend(500, true); return; }
    T.face(V(0.2, 0, 9), true); T.passe("genoux"); this.o.sound("foule"); const z0 = T.g.position.z; void this.an.joue(900, (k) => { T.g.position.z = z0 + sort(k) * 1.3; if (k < 0.7) this.jette({ p: V(T.g.position.x + this.rnd(-0.2, 0.2), 0.04, T.g.position.z - 0.3), v: V(this.rnd(-0.6, 0.6), this.rnd(0.4, 1.4), -1), vie: 0.45, taille: 0.05, c: BRAISE, sorte: 0, poids: 0.7, rebond: true }); }, droit);
    await this.plan({ p: V(0.55, 0.55, POINT + 4), c: V(-0.22, 0.98, POINT), f: f(1.02, 1, 3.4, 34, 62) }, { p: V(0.05, 0.42, POINT + 3.7), c: V(-0.22, 1.05, POINT + 0.6) }, 1150, sort);
  }
  /** Raté : le pied d'appui glisse avant la frappe. Le ballon reste sur son point, le gardien n'a rien à faire. */
  private async glisse(T: Athlete, K: Athlete, vue: string, camp: 0 | 1, at: number) {
    await T.va(V(-0.34, 0, POINT + 0.62), 4.2); this.auraVers = 0; T.face(V(0, 0, BUT), true); T.passe("glisse"); this.o.sound("rate"); this.fumee(V(-0.3, 0.05, POINT + 0.5), 6, new Color(0.3, 0.12, 0.07), 0.7); this.eclats(V(-0.3, 0.04, POINT + 0.5), 8, 2.4, new Color(0.6, 0.2, 0.08)); const z = T.g.position.z; void this.an.joue(420, (k) => { T.g.position.z = z - 0.12 * sort(k); }, droit); void this.an.attend(300).then(() => { this.secoue(0.3); this.o.sound("impact"); this.dis("rate", T.g.position.clone().add(V(0, 1.5, 0))); K.passe(vue === "garde" ? "poing" : "debout"); });
    if (vue === "moi") await this.va({ p: V(1.5, 0.72, POINT + 2.3), c: V(-0.22, 0.62, POINT + 0.45), f: this.champ(0.85, 0.95, 2.6, 34, 60) }, 820); else await this.an.attend(820); this.inscrit(camp, at, false); await this.an.attend(520, true);
  }
  /** Plongeon : une courbe du corps entier, à l'horizontale à mi-vol. `v` : −1, 0, 1 ; 9 : il reste cloué sur place. */
  private async plonge(K: Athlete, v: number, but: Vector3 | null) {
    const x0 = K.g.position.x; if (v === 9) { K.passe("bras"); return; } K.passe("plonge"); this.o.sound("pas"); if (v === 0) { await this.an.joue(300, (k) => { K.g.position.y = 0.34 * Math.sin(k * 1.57); K.g.position.x = MathUtils.lerp(x0, 0, k); }, sort); await this.an.attend(160); await this.an.joue(260, (k) => { K.g.position.y = 0.34 * (1 - k); }, entre); return; }
    // le bassin s'écarte, le corps se couche, les gants arrivent sur le point visé
    const X = (but ? Math.abs(but.x) - 0.98 : 0.95) * v, Y = but ? but.y - 1.02 : 0.25; await this.an.joue(360, (k) => { K.g.rotation.z = -v * 1.16 * k; K.g.position.x = MathUtils.lerp(x0, X - v * 0.62, k); K.g.position.y = Math.max(0, Y) * k + 0.3 * Math.sin(k * Math.PI) * 0.4; }, sort); await this.an.attend(130);
    await this.an.joue(330, (k) => { K.g.rotation.z = -v * (1.16 + 0.34 * k); K.g.position.y = MathUtils.lerp(Math.max(0, Y), 0.16, entre(k)); K.g.position.x = X - v * (0.62 - 0.14 * k); }, droit); this.fumee(V(K.g.position.x + v, 0.08, K.g.position.z), 5, new Color(0.3, 0.12, 0.07), 0.8); this.secoue(0.14);
  }
  /** Un éclat se retient : on voit toujours le visage et le maillot de qui le reçoit. */
  protected override lumiere(p: Vector3, f: number, c: Color) { super.lumiere(p, f * 0.5, c); this.flash = Math.min(f, 8); }
  protected override voile(r: number, g: number, b: number, a: number) { super.voile(r, g, b, Math.min(a, 0.16)); }
  private entre_(p: Vector3, fort: boolean, moi: boolean) { this.choc.value = [p.x, p.y, p.z - BUT, 0]; this.creux.v = fort ? 13 : 9; this.o.sound("but"); this.lumiere(p, fort ? 46 : 26, fort ? BRAISE : CHAUX); this.frappe(p, fort ? 1.5 : 1); this.secoue(fort ? 0.8 : 0.45); this.eclats(p, fort ? 40 : 20, fort ? 7 : 4.5, fort ? BRAISE : CITRON); if (fort) this.fumee(p, 4, CENDRE, 0.6); this.voile(fort ? 1 : 0.8, fort ? 0.4 : 1, 0.15, fort ? 0.3 : 0.14); if (moi) this.o.sound("foule"); this.feu = 0; }
  /** Arrêt : les gants claquent sur le ballon. « contre » : il repart aussitôt et compte un but de plus. */
  private async arrete(x: Tir, T: Athlete, K: Athlete, p: Vector3, vue: string, camp: 0 | 1, at: number) {
    const b = this.balle, garde = vue === "garde", c = garde ? CITRON : CIEL; this.feu = 0; this.o.sound("impact"); this.lumiere(p, 34, c); this.frappe(p, 1.3); this.secoue(0.7); this.eclats(p, 30, 6, c); this.onde(p, c, 4); this.voile(c.r, c.g, c.b, 0.2); this.dis(x.k === "contre" ? "contre" : garde ? "stoppe" : "arret", p.clone().add(V(0, 0.55, 0.3))); this.an.ralentit(0.25, 300);
    const bas = V(p.x * 0.8 + 0.5 * Math.sign(p.x || 1), R, BUT + 1.5), h = lance(p, bas, 0.9); await this.an.joue(620, (k) => { h(k, b.position); b.rotation.x += 0.2; }, droit); this.inscrit(camp, at, false); T.passe("tete"); K.g.rotation.z = 0; K.place(V(p.x * 0.55, 0, BUT + 0.35), 0); K.passe("poing"); if (garde) { this.auraVers = 1; this.o.sound("foule"); }
    if (x.k === "contre") { b.position.set(K.g.position.x, 0.5, K.g.position.z + 0.5); const de = b.position.clone(), loin = lance(de, V(0, 1.2, 15), 5); K.passe("frappe"); await this.an.attend(200); this.o.sound("tir"); this.lumiere(de, 20, c); this.inscrit((1 - camp) as 0 | 1, at, true, 1); if (garde) void this.va({ c: V(0, 2.6, 6) }, 700); await this.an.joue(800, (k) => { loin(k, b.position); }, droit); K.passe("poing"); }
    await this.plan(garde ? { p: V(K.g.position.x + 0.9, 0.8, BUT + 2.9), c: V(K.g.position.x, 1.05, BUT), f: this.champ(0.8, 1, 2.6, 34, 60) } : { p: V(0.75, 0.95, POINT - 2.5), c: V(-0.25, 1.15, POINT), f: this.champ(0.8, 1, 2.6, 34, 60) }, garde ? { p: V(K.g.position.x + 0.4, 0.62, BUT + 2.6) } : { p: V(0.4, 0.9, POINT - 2.3) }, 800, sort);
  }
  /** Fin du match : le vainqueur salue, le vaincu baisse la tête ; le tableau dit le score. */
  private async verdict(g: 0 | 1, moi: boolean, ev: SceneEvent[], next: SceneModel) {
    const A = this.duo[0]!, B = this.duo[1]!, W = g ? B : A, P = g ? A : B, fin = ev.some((e) => e.k === "fin"), f = this.champ.bind(this); this.o.sound("sifflet"); this.balle.visible = false; for (const a of [A, B]) { a.g.rotation.z = 0; a.gante = false; } W.place(V(-0.55, 0, 0.4), 0.15); P.place(V(0.85, 0, -0.5), -0.1); W.vise.set(0, 1.6, 8); P.vise.set(0.9, 0, 2); W.passe("sacre"); P.passe("tete"); this.auraVers = moi && !g ? 1 : 0; for (const a of this.public_) a.passe("applaudit");
    this.dis(moi ? (g ? "perdu" : "gagne") : "journee", W.g.position.clone().add(V(0.4, 2.3, 0))); if (moi) this.o.sound(g ? "defaite" : "victoire"); if (!g || !moi) void this.confettis([CITRON, CIEL, BRAISE, CHAUX], V(0, 0, 0), fin ? 3.2 : 1.4);
    await this.plan({ p: V(-1.7, 0.5, 4.2), c: V(0.1, 1.7, -1), f: f(1.3, 1.5, 4.2) }, { p: V(0.4, 0.6, 4.5), c: V(0.1, 1.75, -1) }, fin ? 1900 : 1600, doux);
    if (fin) { const me = this.m.me, w = next.world as DoubleView; this.gagne = me !== null && w.players[me]!.losses < 2; if (moi && !this.gagne) { A.place(V(-0.2, 0, 0.9), 0.5); A.passe("tete"); W.place(V(-2.6, 0, -2.2), 0.3); } if (!moi) this.gagne = false; this.ph = "fin"; this.conduit(false); return; }
    if (ev.some((e) => e.k === "finale")) { this.o.sound("gong"); this.dis("finale", V(0, 2.2, 0)); this.voile(1, 0.35, 0.08, 0.3); await this.an.attend(500, true); }
  }
  /** Entrée : la caméra rase la lave, passe le bord du terrain et vient derrière l'épaule. */
  protected override async arrive() {
    const p0 = this.ph; this.ph = "choix"; const v = this.vueDe(); this.ph = p0; const L = this.large; this.coupe(); this.cur = { p: V(-13.5, 4.2, 13.5), c: V(-1, -0.6, 0), f: L ? 44 : 62 }; this.o.sound("feu");
    await this.va({ p: V(-4.4, 1.0, 7.6), c: V(0, 1.5, -3) }, 1350, entre); this.o.sound("gong"); this.lumiere(V(0, 4.6, -8.4), 22, CITRON); this.tab.eclat.value = 3; void this.an.joue(900, (k) => { this.tab.eclat.value = 3 - 2 * k; }); await this.va(v, 1250, sort);
  }
  protected override range() { this.lieu.detruit(); this.tab.detruit(); for (const a of this.gens.values()) a.detruit(); }
}
