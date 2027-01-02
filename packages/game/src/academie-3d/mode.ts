import { Color, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, type Object3D, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from "three";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { doux, droit, elan, entre } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Phase, Place } from "../trois-d/types";
import type { Exorciste } from "./eleve";
import { disque } from "./lumieres";
import { CrypteScene, FLAMME, type Decor } from "./salle";
import { Sceau, TEINTES } from "./sceau";
import type { DitAcademie, OptionsAcademie } from "./types";

/** Ce que charge un mode : son lieu, les élèves, les sceaux, et ses propres objets. */
export type PacksMode = { salle: Pieces; eleves: Pieces; sceaux: Pieces; jeu: Pieces } & Record<string, Pieces>;
/** Un point à toucher : sa place dans le monde, son rayon. */
export type Point = { p: Vector3; r: number; vu?: boolean; source?: boolean };
/** Un cadre qui montre toujours `l` mètres de chaque côté et `h` en haut et en bas, autour de `c`. */
export type Cadre = { p: Vector3; c: Vector3; l: number; h: number };
/** Un objet de lumière qu'un mode montre à la place du sceau. */
export type Corps = { o: Object3D; m: MeshBasicMaterial };
/** Une lumière qui part de mes mains. */
export type Coup = {
  c: Color; signe: BufferGeometry; but: Vector3; fort?: boolean; dit?: [DitAcademie, number?]; arc?: number; /** Rayon du sceau quand il touche. */ taille?: number; /** Postures de l'élan et du départ. */ arme?: string; part?: string; ms?: number;
  /** Au moment où ça touche. */ touche?: () => void; /** Où la caméra s'arrête, pour voir l'effet. */ fin?: Partial<Cadre>;
  /** Ce qui vole à la place du sceau. Il regarde toujours devant lui. */ corps?: Corps; /** Caméra pendant le vol, de 0 à 1. */ vue?: (k: number, p: Vector3) => Camera; /** Taille de ce qui vole. */ grand?: number;
};
const M = new Matrix4(), P = new Vector3(), S = new Vector3(), I = new Quaternion(), N = 14;
/**
 * Ce que partagent les modes de L'Académie en volume : on choisit un point, la lumière monte entre les mains, un fil de
 * grains montre où elle ira. Juste, elle part ; ratée, elle s'éteint chez l'élève et rien ne part.
 */
/** Les faits qui disent que mon geste a échoué. */
const RATE = /rat|vacille|manque|faux|glisse|bouscule|perdu|romp|mauvais|brise|absent|chute|barriere|avalee|gardee/;
export abstract class ModeScene<W extends { round: number } = { round: number }> extends CrypteScene<PacksMode> {
  protected joue_ = false; protected issue: "" | "gagne" | "perdu" = ""; /** La lumière que je tiens. */ protected mien: Sceau; /** Celles des autres. */ protected vols: Sceau[]; private halo: ReturnType<typeof disque>; private haloC = new Color(1, 1, 1); private fil: InstancedMesh; private filM: MeshBasicMaterial; /** Ce qui pend, tourne ou flotte dans le lieu. */ protected vivant: ((t: number, dt: number, b: number) => void)[] = [];
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie, decor: Decor, vols = 4) {
    super(r, packs, m, o, decor); this.mien = new Sceau(packs.sceaux, this.mat, 0, this.temps); this.mien.g.visible = false; this.mien.place(V(0, 1.4, 5), 0.01); this.vols = Array.from({ length: vols }, () => { const x = new Sceau(packs.sceaux, this.mat, 0, this.temps); x.libre = false; x.g.visible = false; return x; }); for (const x of [this.mien, ...this.vols]) this.s.add(x.g);
    this.halo = disque(this.haloC, this.temps); this.halo.u.fond.value = 0; this.halo.m.visible = false; this.s.add(this.halo.m); this.filM = this.tient(new MeshBasicMaterial({ toneMapped: false })); this.fil = new InstancedMesh(this.tient(new SphereGeometry(1, 8, 6)), this.filM, N); this.fil.frustumCulled = false; this.fil.visible = false; this.s.add(this.fil);
  }
  protected get w() { return this.m.world as W; }
  protected get places3() { return [[0, 5.8], [-1.06, 4.3], [1.06, 4.3], [-1.8, 3.9], [1.8, 3.9], [-2.5, 3.2], [2.5, 3.2], [-3.1, 2.4]] as [number, number][]; }
  protected get placesL() { return [[0, 5.85], [-1.75, 4.7], [1.75, 4.7], [-2.9, 4.1], [2.9, 4.1], [-3.9, 3.1], [3.9, 3.1], [-4.6, 2]] as [number, number][]; }

  // ───── ce qu'un mode écrit ─────
  /** Les points à toucher, dans l'ordre de la page. */ protected abstract points(): Point[];
  /** Range les objets du mode. */ protected abstract dispose(): void;
  /** Le signe et la couleur de la lumière qui vise le point `at`. */ protected abstract signe(at: number): { g: BufferGeometry; c: Color };
  /** Le cadre du choix, puis celui de la question. */ protected abstract cadres(): { choix: Cadre; question: Cadre; fin?: Cadre };
  /** Postures : je tiens la lumière, je vise, je la garde pendant la question. */ protected tenue: [repos: string, vise: string, garde: string] = ["pret", "trace", "tient"];
  /** Au téléphone, par-dessus quelle épaule on regarde pendant la question. */ protected epaule = 0.5;
  protected override sonAccroche = "geste" as const;
  /** Hauteur de la courbe du fil. */ protected arc = 0.5; /** Le mode montre le fil qui va jusqu'au point. */ protected avecFil = true; /** La lumière que je tiens est un sceau. Sinon, le mode dessine autre chose à sa place. */ protected get avecSceau() { return true; }
  /** Où flotte ma lumière, à côté de moi. */ protected paume(a: Exorciste, q: boolean): Vector3 { const p = a.g.position; return q ? V(p.x, p.y + 2.02, p.z - 1.35) : V(p.x, p.y + 1.24, p.z - 0.52); }

  protected pose() {
    if (this.issue) return; this.range2(this.large ? this.placesL : this.places3); for (const a of this.eleves.values()) a.passe(this.tenue[0]); this.dispose(); this.mien.libre = true;
  }
  places(): Place[] { return this.points().map((x) => this.placeDe(x.p, x.r, x.vu !== false, x.source)); }
  protected override change(p: Phase, avant: Phase) { if (p === "question" && avant !== "question" && this.accroche !== null) this.o.sound("pose"); }
  protected voit(c: Cadre, dx = 0, k = 0): Camera { const d = c.p.distanceTo(c.c); return { p: V(c.p.x + dx * 0.3, c.p.y, c.p.z - k * 0.4), c: V(c.c.x + dx * 0.25, c.c.y, c.c.z), f: this.champ(c.l, c.h, d, 20, 76) * (1 - k * 0.05) }; }
  protected vueDe(): Camera {
    const c = this.cadres(), at = this.accroche, k = this.viseur?.force ?? 0; if (this.ph === "fin" || this.issue) { const q = Math.sin(this.t * 0.2) * 0.3, v = this.voit(this.issue === "gagne" ? this.cadreFete() : (c.fin ?? c.choix)); v.p.x += q; return v; }
    if (this.ph === "question" || (this.ph === "attente" && Math.max(this.basV, this.droiteV) > 0.2)) { const q = c.question, tel = !this.large; if (tel) q.p.add(V(this.epaule, 0.75, 0.9)); return { p: q.p, c: q.c, f: this.champLibre(q.l, q.h, q.p.distanceTo(q.c)) }; }
    return this.voit(c.choix, at === null ? 0 : (this.points()[at]?.p.x ?? 0), k);
  }
  protected cadreFete(): Cadre { const l = this.large; return { p: V(0, 1.5, 8.5), c: V(0, l ? 1.7 : 1.95, 4.4), l: l ? 1.9 : 1.2, h: 1.45 }; }

  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0.25 : 1, me = this.moi, at = this.accroche, q = this.ph === "question", libre = !this.joue_ && !this.issue, k = this.viseur?.force ?? 0; this.bougeSalle(dt, t); if (this.issue === "gagne") { this.c.amb.value.multiplyScalar(1.7); this.c.r1c.value.multiplyScalar(1.5); } for (const f of this.vivant) f(t, dt, b);
    const pts = libre ? this.points() : [], but = at === null ? undefined : pts[at];
    if (libre) {
      const on = !!me && at !== null, x = this.mien; x.nu = !this.avecSceau; if (on) { const s = this.signe(at); x.montre(s.g, s.c); this.haloC.copy(s.c); if (!x.g.visible) { x.g.visible = true; x.place(this.paume(me, false), 0.01); } x.vers.copy(this.paume(me, q)).add(V(0, Math.sin(t * 1.3) * 0.012 * b, 0)); this.lampe.color.copy(s.c); this.lampe.position.copy(x.g.position).add(V(0, 0.1, 0.25)); }
      else if (x.lueur < 0.05 || !me) x.g.visible = false; x.taille = on ? (q ? 0.34 : 0.15 + k * 0.09) : 0.01; x.eclat = on ? 1.5 + k * 1.1 + (q ? 0.3 : 0) : 0; x.halo = on ? 0.9 : 0; x.trace = on ? (this.viseur ? k : 1) : 0; x.fond = 0.75; x.tour = 0.5 + k * 4; this.lampeV = on ? 0.9 + k * 1.5 + (q ? 1 : 0) : 0;
      if (me) { me.trace += ((this.viseur ? k : q ? 1 : on ? 0.22 : 0) - me.trace) * (1 - Math.exp(-dt * 12)); me.passe(!on ? this.tenue[0] : q ? this.tenue[2] : this.tenue[1]); if (but) me.vise.lerp(but.p, 1 - Math.exp(-dt * 6)); else me.vise.lerp(this.regard, 1 - Math.exp(-dt * 4)); }
      const choisi = new Set(this.m.picks.filter((p) => p.choice).map((p) => p.seat)); for (const [i, a] of this.eleves) if (a !== me) { a.trace += ((choisi.has(i) ? 0.8 : 0) - a.trace) * (1 - Math.exp(-dt * 4)); a.passe(a.trace > 0.06 ? this.tenue[1] : this.tenue[0]); a.vise.lerp(this.regard, 1 - Math.exp(-dt * 4)); }
    }
    for (const x of [this.mien, ...this.vols]) if (x.g.visible) x.avance(dt, t, b);
    const H = this.halo.m; H.visible = !!but && but.vu !== false; if (but) { H.position.copy(but.p); H.scale.setScalar(but.r * (1.02 - k * 0.1)); H.lookAt(this.cam.position); this.halo.u.force.value = 0.75 + k * 0.6; this.halo.u.trace.value = this.viseur ? 0.2 + k * 0.8 : 1; }
    const voir = this.avecFil && !!but && !!me && !!this.viseur && !q; this.fil.visible = voir; if (voir) { const c = lance(this.mien.g.position, but.p, this.arc); this.filM.color.copy(this.haloC).multiplyScalar(1.6 + k); for (let i = 0; i < N; i++) { const z = (i + ((t * 2.4) % 1)) / N; c(Math.min(1, 0.1 + z * 0.86), P); M.compose(P, I, S.setScalar(0.022 * (1 - z * 0.25) * (z < k * 1.15 ? 1 : 0.35))); this.fil.setMatrixAt(i, M); } this.fil.instanceMatrix.needsUpdate = true; }
  }
  /** Ce que l'équipe regarde quand rien n'est choisi. */ protected regard = V(0, 2.2, 0);

  // ───── récits tout prêts ─────
  protected override apres() { this.joue_ = false; for (const x of this.vols) { x.g.visible = false; x.nu = false; } if (!this.issue) { this.mien.libre = true; this.mien.vacille = 0; this.mien.g.visible = false; this.mien.g.rotation.set(0, 0, 0); } this.gainV = 1; this.lampeV = 0; }
  /** La partie s'arrête sur cette manche : le serveur n'a pas ouvert la suivante. */
  protected finit(next: SceneModel) { return (next.world as W).round === this.w.round; }
  /** Ma réussite de la manche, tant qu'on ne m'a pas montré de face ; et les gestes qu'elle me tire. */
  private reussi: Color | null = null; protected joies = ["poing", "leve", "vague", "danse"];
  override play(ev: SceneEvent[], next: SceneModel): Promise<void> { const me = this.m.me, l = ev.filter((e) => e.s === me && me !== null), at = this.choisi(this.m.pick); this.reussi = this.m.pick && l.length && !l.some((e) => RATE.test(e.k)) && !this.finit(next) ? (at === null ? FLAMME.clone() : this.signe(at).c.clone()) : null; return super.play(ev, next); }
  /** Retour au cadre du choix, après un regard de face si je viens de réussir. `sans` : pas tout de suite. */
  protected async recule(ms = 380, sans = false) { const moi = this.moi; if (this.reussi && !sans) { const c = this.reussi; this.reussi = null; if (moi?.g.visible) { const g = moi.posture; await this.face(moi, this.joies[(this.w.round + this.m.mode.length) % this.joies.length]!, c); moi.passe(g === "pousse" || g === "jette" ? this.tenue[0] : g); } } const v = this.voit(this.cadres().choix); if (this.libre && this.cur.p.distanceTo(v.p) > 2.6 && ms > 0) { this.cur.p.copy(v.p).add(V(0, -0.05, -0.4)); this.cur.c.copy(v.c); this.cur.f = v.f; this.coupe(); } await this.va(v, ms); }
  protected get lents() { return this.r.r.eclats; }
  /** Mon action : les mains se ramassent près du visage, le lieu baisse, puis la lumière file et s'imprime. */
  protected async monCoup(a: Exorciste, e: Coup) {
    const x = this.mien, C = e.c, large = this.large, me = a.g.position, y = me.y, arme = e.arme ?? "arme", part = e.part ?? "pousse"; x.libre = false; x.g.visible = true; x.montre(e.signe, C); x.nu = !!e.corps; x.g.rotation.set(0, 0, 0); const corps = e.corps?.o, suit = (r: number) => { if (corps) { e.corps!.m.color.copy(C).multiplyScalar(2.2); corps.visible = true; corps.position.copy(x.g.position); corps.scale.setScalar(r); } }; if (corps) corps.lookAt(e.but);
    const haut = V(me.x, y + 1.6, me.z - 0.6), pres = arme === "bande" ? V(me.x + 0.02, y + 1.34, me.z - 0.6) : arme === "recule" ? V(me.x + 0.3, y + 1.72, me.z + 0.02) : V(me.x, y + 1.32, me.z - 0.5), r0 = 0.34; this.gainV = 0.5; a.trace = 0.5; a.passe(this.tenue[1]); x.eclat = 2.6; x.halo = 0.9; x.trace = 1; x.fond = 0.75; x.tour = 7; x.g.position.copy(haut); x.g.scale.setScalar(r0); this.lampe.color.copy(C); this.lampeV = 2.6; this.o.sound("pose"); a.vise.copy(e.but);
    void this.plan({ p: V(me.x + (large ? 1.35 : 0.92), y + 1.38, me.z - 2.15), c: V(me.x, y + 1.42, me.z - 0.2), f: large ? 44 : 60 }, { p: V(me.x + (large ? 1.1 : 0.72), y + 1.46, me.z - 1.9), f: large ? 40 : 55 }, 760); await this.an.attend(150, true); a.passe(arme);
    await this.an.joue(540, (k) => { a.trace = 0.5 + k * 0.5; x.g.position.lerpVectors(haut, pres, k); x.g.scale.setScalar(r0 * (1 - 0.35 * k)); suit((e.grand ?? 1) * 0.8); this.lampe.position.copy(x.g.position).add(V(0, 0.15, -0.35)); if (Math.floor(k * 24) % 2 === 0) { const q = this.rnd(0, 6.28); this.jette({ p: x.g.position.clone().add(V(Math.cos(q) * 0.55, Math.sin(q) * 0.55, 0)), v: V(-Math.cos(q) * 2.2, -Math.sin(q) * 2.2, 0), vie: 0.24, taille: 0.026, c: C, sorte: 0, poids: 0, frein: 0 }); } }, doux, true); await this.an.attend(70, true);
    const but = e.but.clone(), arc = lance(pres, but, e.arc ?? this.arc), grand = e.taille ?? (e.fort ? 0.8 : 0.6), c0 = V(me.x + (large ? 0.75 : 0.5), y + 1.85, me.z + 0.25), v0 = V(but.x * 0.4, y + 1.9, me.z - 3.8), f0 = large ? 50 : 68, recul = but.clone().sub(c0).setY(0).normalize(), pf = e.fin?.p ?? but.clone().addScaledVector(recul, -3.9).add(V(large ? 0.7 : 0.35, 0.35, 0)), cf = e.fin?.c ?? but.clone(), ff = this.champ(e.fin?.l ?? 1.2, e.fin?.h ?? 1.5, pf.distanceTo(cf), 24, 70);
    a.passe(part); a.vent = 0.6; this.o.sound("frappe"); this.secoue(0.24); this.r.obturateur = 0.9; let lent = false; if (this.libre) { const v = e.vue?.(0, pres) ?? { p: c0, c: v0, f: f0 }; this.cur.p.copy(v.p); this.cur.c.copy(v.c); this.cur.f = v.f; this.coupe(); } const av = new Vector3();
    await this.an.joue(e.ms ?? 600, (k) => { arc(k, x.g.position); suit(e.grand ?? 1); if (corps) { arc(Math.min(1, k + 0.03), av); if (k < 0.96) corps.lookAt(av); } x.g.scale.setScalar(MathUtils.lerp(r0 * 0.65, grand, entre(k))); this.lampe.position.copy(x.g.position).add(V(0, 0, 0.5)); if (k > 0.74 && !lent) { lent = true; this.an.ralentit(0.2, 340); } this.jette({ p: x.g.position.clone().add(V(this.rnd(-1, 1) * x.g.scale.x, this.rnd(-1, 1) * x.g.scale.x, 0)), v: V(0, 0, 1.4), vie: 0.34, taille: 0.03, c: C, sorte: 0, poids: 0.05 }); if (!this.libre) return; if (e.vue) { const v = e.vue(k, x.g.position); this.cur.p.copy(v.p); this.cur.c.copy(v.c); this.cur.f = v.f; return; } const s = doux(Math.min(1, k * 1.25)); this.cur.p.lerpVectors(c0, pf, s); this.cur.c.lerpVectors(v0, cf, s); this.cur.f = MathUtils.lerp(f0, ff, s); }, (k) => k * k * (1.6 - 0.6 * k));
    this.r.obturateur = 0.55; this.lampeV = 0; this.gainV = 1; this.o.sound(e.fort ? "forte" : "frappe"); this.lumiere(but, e.fort ? 16 : 10, C); this.frappe(but, e.fort ? 0.9 : 0.55); this.secoue(e.fort ? 0.55 : 0.32); this.eclats(but, e.fort ? 28 : 15, e.fort ? 5.2 : 3.6, C); e.touche?.(); if (e.dit) this.dis(e.dit[0], but.clone().add(V(0, 0.15, 0)), e.dit[1]); x.eclat = 3; x.halo = 1; x.tour = 1; if (corps) { corps.visible = false; x.g.visible = false; await this.an.attend(e.fort ? 760 : 560, true); a.passe(this.tenue[0]); x.nu = false; return; }
    await this.an.attend(e.fort ? 620 : 420, true); await this.an.joue(300, (k) => { x.g.scale.setScalar(grand * (1 + k * 0.25)); x.eclat = 3 * (1 - k); x.halo = 1 - k; }, droit, true); x.g.visible = false; a.passe(this.tenue[0]);
  }
  /** Raté : la lumière vacille et s'éteint entre les mains. Rien ne part. */
  protected async monRate(a: Exorciste, c: Color, signe: BufferGeometry, corps?: Corps, grand = 0.2) {
    const suit = (v: number) => { if (corps) { corps.o.visible = true; corps.o.position.copy(this.mien.g.position); corps.o.scale.setScalar(grand); corps.m.color.copy(c).multiplyScalar(v); } };
    const me = a.g.position, y = me.y, large = this.large, x = this.mien; x.libre = false; x.montre(signe, c); x.g.visible = true; void this.va({ p: V(me.x + (large ? 1.1 : 0.72), y + 1.62, me.z - 2.05), c: V(me.x - 0.02, y + 1.36, me.z - 0.1), f: large ? 42 : 56 }, 1); this.coupe(); a.trace = 0.5; a.passe("trace"); x.eclat = 2.6; x.halo = 1; x.trace = 1; x.fond = 0.75; x.vacille = 0.9; x.nu = !!corps; x.g.scale.setScalar(0.3); x.g.position.set(me.x, y + 1.5, me.z - 0.5); this.lampe.color.copy(c); this.lampe.position.copy(x.g.position).add(V(0, 0, -0.3)); this.lampeV = 3; if (corps) { corps.o.rotation.set(0, 0.5, 0); await this.an.joue(430, () => suit(1.4 + Math.sin(this.t * 60) * 0.7), droit, true); } else await this.an.attend(430, true);
    a.passe("rate"); this.o.sound("rate"); this.dis("rate", V(me.x, y + 1.95, me.z - 0.3)); x.eclat = 0; x.halo = 0; x.tour = 0; this.lampe.color.copy(FLAMME); this.lampe.position.set(me.x + 0.5, y + 1.9, me.z - 1.5); this.lampeV = 1.5; const h0 = x.g.position.clone(), bas = V(me.x, y + 1.16, me.z - 0.46), F = new Color(0.05, 0.055, 0.055); this.fumee(h0.clone().add(V(-0.34, -0.3, 0)), 2, F, 0.2); this.fumee(h0.clone().add(V(0.34, -0.3, 0)), 2, F, 0.2);
    await this.an.joue(420, (k) => { x.g.position.lerpVectors(h0, bas, k); x.g.rotation.x = -1.25 * k; suit(0.12 * (1 - k)); if (corps) corps.o.rotation.x = 1.1 * k; }, entre, true); this.o.sound("compte"); await this.an.attend(600, true); this.lampeV = 0; x.vacille = 0; x.g.visible = false; x.nu = false; if (corps) corps.o.visible = false; x.g.rotation.x = 0; a.passe(this.tenue[0]); await this.recule(1);
  }
  /** La lumière d'un autre, depuis sa place. */
  protected async sonCoup(i: number, s: number, e: { c: Color; signe: BufferGeometry; but: Vector3; fort?: boolean; dit?: [DitAcademie, number?]; part?: string; touche?: () => void; de?: Vector3; corps?: Corps; grand?: number }) {
    const x = this.vols[i % this.vols.length]!, a = this.eleves.get(s), de = e.de ?? (a ? a.g.localToWorld(V(0, 1.4, 0.5)) : V((i % 2 ? 1 : -1) * 3.4, 1.7, 5)), r = e.fort ? 0.42 : 0.3, arc = lance(de, e.but, this.arc); a?.vise.copy(e.but); a?.passe(e.part ?? "pousse"); x.montre(e.signe, e.c); x.nu = !!e.corps; if (e.corps) { e.corps.o.visible = true; e.corps.o.position.copy(de); e.corps.o.scale.setScalar(e.grand ?? 1); e.corps.o.lookAt(e.but); e.corps.m.color.copy(e.c).multiplyScalar(1.9); } x.g.rotation.set(0, 0, 0); x.g.visible = true; x.eclat = 3; x.halo = 1; x.trace = 1; x.fond = 0.5; x.tour = 6; this.o.sound("pose");
    await this.an.joue(420, (k) => { arc(k, x.g.position); x.g.scale.setScalar(MathUtils.lerp(0.13, r, k)); e.corps?.o.position.copy(x.g.position); }, (k) => k * k * (1.5 - 0.5 * k)); if (e.corps) { e.corps.o.visible = false; x.g.visible = false; } this.o.sound("frappe"); this.lumiere(e.but, e.fort ? 13 : 8, e.c); this.eclats(e.but, e.fort ? 11 : 6, 3, e.c); this.secoue(0.12); e.touche?.(); if (e.dit) this.dis(e.dit[0], e.but.clone().add(V(this.rnd(-0.2, 0.2), 0.3, 0)), e.dit[1]);
    await this.an.joue(280, (k) => { x.eclat = 3 * (1 - k); x.halo = 1 - k; x.g.scale.setScalar(r * (1 + k * 0.3)); }, droit); x.g.visible = false; if (a && a.posture === (e.part ?? "pousse")) a.passe(this.tenue[0]);
  }
  /** Les autres, presque ensemble. */
  protected async volee(l: SceneEvent[], f: (e: SceneEvent, i: number) => Promise<void>, pas = 170) { const n = l.slice(0, this.r.r.niveau === "legere" ? 8 : 14); await Promise.all(n.map(async (e, i) => { await this.an.attend(Math.min(i * pas, 1500)); await f(e, i); })); }
  /** Ceux qui ont raté : leur lumière s'éteint chez eux. */
  protected ratent(l: SceneEvent[]) { for (const e of l) if (e.s !== undefined && e.s !== this.m.me) this.eleves.get(e.s)?.passe("rate"); }
  /** Victoire : `tous`, l'équipe entière, sinon moi devant. Chaque mode écrit sa `fete`. */
  protected async gagne(tous: SceneSeatLike[] = this.m.seats) {
    this.issue = "gagne"; this.gainV = 1.15; this.cercle(1); this.o.sound("victoire"); this.mien.g.visible = false; const me = this.moi, ok = new Set(tous.map((s) => s.i)), l = [...this.eleves.values()].filter((a) => a === me || ok.has(a.i)).sort((a, b) => Number(b === me) - Number(a === me)); for (const a of this.eleves.values()) { a.passe("pret"); if (!l.includes(a)) a.g.visible = false; } await this.an.attend(240, true); this.lampe.color.copy(FLAMME); this.lampeV = 2.6; await this.fete(l); this.ph = "fin";
  }
  /** Ce que fait l'équipe quand elle a gagné. Ici : on se retourne, on salue, on rit. */
  protected async fete(l: Exorciste[]) { this.aligne(l); const f = this.cadreFete(); this.cur.p.copy(f.p).add(V(0.5, -0.25, 0.3)); this.cur.c.copy(f.c); this.cur.f = this.voit(f).f + 5; if (this.decor.ouate !== false) void this.neige(4.5); this.lampe.position.copy(f.p).add(V(0.5, -0.3, -0.1)); void this.va(this.voit(f), 1500); await this.an.attend(420, true); for (const a of l) a.passe("salue"); await this.an.attend(760, true); for (const a of l) a.passe("bondit"); await this.an.attend(1000, true); }
  /** En triangle devant la caméra de fête, tournés vers elle. */
  protected aligne(l: Exorciste[], y = 0) { const f = this.cadreFete(), large = this.large; l.forEach((a, k) => { const z = Math.ceil(k / 2), s = k % 2 ? 1 : -1; a.g.visible = true; a.place(V(f.c.x + (k ? s * z * (large ? 0.95 : 0.64) : 0), y, f.c.z + 0.8 - z * 0.55)); a.vise.set(f.p.x, f.p.y, f.p.z + 0.5); a.face(V(f.p.x + (a.g.position.x - f.p.x) * 0.3, 1, f.p.z + 1), true); }); this.lieu.lampe.target.position.copy(f.c).setY(1.2); this.coupe(); }
  /** Perdu : la lumière baisse, l'équipe souffle. Personne n'est blessé, personne n'est moqué. */
  protected async perd() {
    this.issue = "perdu"; this.o.sound("defaite"); this.gainV = 0.42; this.mien.g.visible = false; for (let i = 0; i < this.feuV.length; i++) this.feuV[i] = i < this.nb ? 0 : this.feuV[i]!; const c = this.cadres(), v = this.voit(c.fin ?? c.choix); for (const a of this.eleves.values()) a.passe("las"); void this.va(v, 1900); await this.an.attend(1700, true); this.ph = "fin";
  }
  /** Fin chacun pour soi : je suis premier, ou je salue. */
  protected async conclut(premier: boolean) { if (premier) await this.gagne(this.m.seats.filter((s) => s.me)); else { this.issue = "gagne"; const a = this.moi; this.mien.g.visible = false; if (a) { const f = this.cadreFete(); a.place(V(f.c.x, a.g.position.y, f.c.z + 0.8)); a.vise.copy(f.p); a.face(V(f.p.x, 1, f.p.z + 1), true); for (const x of this.eleves.values()) if (x !== a) x.g.visible = false; this.coupe(); this.cur.p.copy(f.p); this.cur.c.copy(f.c); this.cur.f = this.voit(f).f; this.lampe.color.copy(FLAMME); this.lampe.position.copy(f.p).add(V(0.5, -0.3, -0.1)); this.lampeV = 2.2; this.gainV = 0.9; a.passe("salue"); await this.an.attend(1300, true); a.gai = true; a.passe("applaudit"); } this.ph = "fin"; } }
  /** Entrée commune : on part de bas, tout près, la lumière monte. */
  protected override async arrive() { const v = this.voit(this.cadres().choix); this.gain = 0.15; this.gainV = 1; this.cur.p.copy(v.p).add(V(-0.9, -1.1, -1.6)); this.cur.c.copy(v.c).add(V(0, 0.2, 0)); this.cur.f = Math.min(74, v.f + 12); this.coupe(); this.o.sound("lit"); await this.va(v, 2600); }
  protected teinte(k: number) { return TEINTES[k % TEINTES.length]!; }
  /** `n` objets de lumière de même forme, chacun sa couleur. */
  protected corps(nom: string, n: number, g: BufferGeometry = this.packs.jeu.geo[nom]!): Corps[] { return Array.from({ length: n }, () => { const m = this.tient(new MeshBasicMaterial({ toneMapped: false })), o = new Mesh(g, m); o.visible = false; o.layers.enable(MOBILE); this.s.add(o); return { o, m }; }); }
  /** Une pièce du mode, posée dans la scène. */
  protected objet(nom: string, mobile = true): Mesh { const x = this.piece(this.packs.jeu.geo[nom]!, this.mat, { mobile }); this.s.add(x); return x; }
  protected groupe(...o: Mesh[]) { const g = new Group(); g.add(...o); this.s.add(g); return g; }
  protected rebond = elan;
  protected override range() { super.range(); this.halo.detruit(); this.fil.dispose(); for (const x of [this.mien, ...this.vols]) x.detruit(); }
}
/** Beaucoup de petites lumières en un seul tirage : des vies, des nœuds, des grains. */
export class Lampes {
  readonly m: InstancedMesh; private n = 0; private mat = new MeshBasicMaterial({ toneMapped: false }); private c = new Color();
  constructor(g: BufferGeometry, readonly max: number) { this.m = new InstancedMesh(g, this.mat, max); this.m.frustumCulled = false; this.m.setColorAt(0, this.c); }
  debut() { this.n = 0; }
  pose(p: Vector3, r: number, c: Color, force = 1, q: Quaternion = I, haut = 1) { if (this.n >= this.max || r <= 0) return; M.compose(p, q, S.set(r, r * haut, r)); this.m.setMatrixAt(this.n, M); this.m.setColorAt(this.n, this.c.copy(c).multiplyScalar(force)); this.n++; }
  /** Éteintes le temps d'un plan de face. */ cache = false;
  fin() { this.m.count = this.n; this.m.visible = this.n > 0 && !this.cache; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
  detruit() { this.m.dispose(); this.mat.dispose(); this.m.removeFromParent(); }
}
type SceneSeatLike = { i: number };
/** Mon rang d'après des points. */
export const premier = (pts: number[], me: number | null) => me !== null && pts[me]! > 0 && pts.every((p) => p <= pts[me]!);
