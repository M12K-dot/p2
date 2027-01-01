import type { CentView, Shot } from "@p2/pedagogy/client";
import { SIDE, WALL, reach } from "@p2/pedagogy/client";
import { AdditiveBlending, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { doux, entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { BRAISE, BUT, CHAUX, CITRON, POINT, Tableau } from "./cratere";
import { R, SceneCratere, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const PAS = 0.37, Z = BUT + 0.12, lieu = (c: number) => V((c % SIDE - (SIDE - 1) / 2) * PAS, 0.45 + (SIDE - 1 - Math.floor(c / SIDE)) * PAS, Z), M = new Matrix4(), Q = new Quaternion(), UN = V(1, 1, 1);
/** Sélection des 100 : un mur de cent cibles à la place du but. Ce que le ballon touche s'envole, le reste se tasse. */
export class CentScene extends SceneCratere<CentView> {
  private debout: InstancedMesh; private blindees: InstancedMesh; private halos: InstancedMesh; private matHalo: MeshBasicMaterial; private tab = new Tableau(); private etat: string[] = []; /** Décalage de chaque cible vers le haut, pendant que le mur se tasse. */ private haut = new Float32Array(WALL); private sale = true; private compte = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "cratere"); const cadre = this.piece(this.O.cadre!, this.mat, { mobile: false }); cadre.position.z = BUT; this.matHalo = this.tient(new MeshBasicMaterial({ color: new Color(1.4, 2, 0.1), transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
    const t = (k: string, mat = this.mat as never) => { const x = new InstancedMesh(this.O[k]!, mat, WALL); x.frustumCulled = false; x.castShadow = x.receiveShadow = true; return x; }; this.debout = t("cible"); this.blindees = t("blindee"); this.halos = t("canon", this.matHalo as never); this.halos.castShadow = false; this.halos.renderOrder = 5; this.s.add(cadre, this.debout, this.blindees, this.halos, ...this.tab.mailles); this.pret();
  }
  protected pose() {
    const w = this.w, me = this.m.me; this.etat = [...(w.wall ?? "1".repeat(WALL))]; this.haut.fill(0); this.sale = true; this.balle.visible = true; this.balle.position.set(0, R, POINT); this.feu = w.hot ? 0.7 : 0; if (me !== null) { const p = w.players[me]!; this.compte = p.level > 1 ? WALL : p.down; } this.tab.compte(this.compte, w.hot ? [255, 120, 40] : undefined);
    const autres = this.choisis(this.m.seats.filter((s) => s.i !== me).map((s) => s.i), 4); this.seuls([...autres, ...(me === null ? [] : [me])]); autres.forEach((i, k) => { const a = this.joueur(i, 1, true), s = k % 2 ? 1 : -1; a.place(V(s * (3.9 + 0.5 * (k >> 1)), 0, -1.2 + (k >> 1) * 1.5), -s * 1.1); a.vise.set(0, 1.8, BUT); a.passe(k % 3 ? "bras" : "debout"); });
    if (me !== null) { const a = this.joueur(me, 0); a.g.rotation.z = 0; a.place(V(this.large ? -1.15 : -0.72, 0, POINT + (this.large ? 1.35 : 1.5)), Math.PI - 0.34); a.vise.set(0, 1.4, BUT); a.passe("pret"); }
  }
  private get tir() { const t = (this.m.pick as { tir?: number } | null)?.tir; return (typeof t === "number" ? t : 1) as Shot; }
  protected override get chaud() { return this.tir === 2 || this.w.hot; }
  protected points(): Point[] { return Array.from({ length: WALL }, (_, i) => ({ p: lieu(i), r: PAS / 2, nu: true })); }
  protected vue(): Camera { const L = this.large, f = this.champ.bind(this), P = this.accroche === null ? V(0, 2, BUT) : lieu(this.accroche), k = this.viseur?.force ?? 0; if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(1.15, 1.15, POINT + 2.9), c: V(P.x * 0.6, P.y * 0.55 + 0.9, BUT), f: f(2.1, 1.9, 8.8) }; return L ? { p: V(0.4 + P.x * 0.1, 1.75, 7.4 - k * 0.5), c: V(P.x * 0.1, 1.62, BUT), f: f(3.3, 3.1, 11.4) } : { p: V(0.15, 2.1, 6.6 - k * 0.4), c: V(0, 0.75, BUT), f: f(2.24, 3.3, 10.6) }; }
  /** Replace les cent cibles ; les absentes sont hors de vue. */
  private etale() { let a = 0, b = 0; this.etat.forEach((e, i) => { if (e === "0") return; const p = lieu(i); p.y += this.haut[i]!; M.compose(p, Q, UN); if (e === "2") this.blindees.setMatrixAt(b++, M); else this.debout.setMatrixAt(a++, M); }); this.debout.count = a; this.blindees.count = b; this.debout.instanceMatrix.needsUpdate = this.blindees.instanceMatrix.needsUpdate = true; this.sale = false; }
  private dernier = "";
  protected override anime(_dt: number, t: number) {
    if (this.sale) this.etale(); const libre = !this.enJeu && this.accroche !== null && this.m.me !== null && this.ph !== "fin", k = `${libre ? this.accroche : -1}/${this.tir}/${this.w.hot}`; if (k !== this.dernier) { this.dernier = k; const l = libre ? reach(this.accroche!, this.tir, this.w.hot).filter((c) => this.etat[c] !== "0") : []; l.forEach((c, i) => { M.compose(lieu(c).add(V(0, 0, 0.05)), Q, UN); this.halos.setMatrixAt(i, M); }); this.halos.count = l.length; this.halos.instanceMatrix.needsUpdate = true; }
    const q = 0.7 + 0.3 * Math.sin(t * 7); this.matHalo.color.set(this.chaud ? 0xff6a1a : 0xb6ff1a).multiplyScalar(1.6 * q); if (!this.enJeu && this.moi && this.accroche !== null) this.moi.vise.lerp(lieu(this.accroche), 0.15);
  }
  protected override libere() { this.tab.detruit(); this.debout.dispose(); this.blindees.dispose(); this.halos.dispose(); }
  protected override ouvre() { this.lumiere(V(0, 4.6, -8.4), 22, CITRON); }
  protected override relais(): Partial<Camera> { return { p: V(-3.4, 1.1, 1.2), c: V(0.4, 2, BUT) }; }

  protected async recit(ev: SceneEvent[], next: SceneModel) {
    const me = this.m.me, e = ev.find((x) => x.s === me && ["tir", "enflamme", "tir-rate"].includes(x.k)), A = this.moi, b = this.balle, L = this.large; if (!e || !A) { await this.an.attend(600); return; } const at = e.t ?? 44, tir = Number(e.x ?? 1) as Shot, but = lieu(at), feu = e.k === "enflamme", canon = tir === 2 || feu;
    A.vise.copy(b.position); void this.va({ p: V(0.35, 0.7, POINT + 3), c: V(but.x * 0.3, 1.3, BUT), f: L ? 48 : 62 }, 560); this.auraVers = canon ? 1 : 0.7; this.o.sound(canon ? "feu" : "monte"); if (canon) this.feu = Math.max(this.feu, 0.5);
    if (e.k === "tir-rate") { A.passe("court"); await A.va(V(-0.34, 0, POINT + 0.6), 4.6); void this.va({ p: V(1.5, 0.75, POINT + 2.3), c: V(-0.2, 0.62, POINT + 0.4), f: this.champ(0.85, 0.95, 2.6, 34, 60) }, 820); this.feu = 0; await this.rate(A, { chute: true }); await this.an.attend(300); return; }
    await this.shoote(A, but); this.choc(b.position, 0.2 + 0.35 * tir, canon ? BRAISE : CITRON, "tir"); this.poussiere(V(b.position.x, 0, b.position.z), 4 + 2 * tir); if (canon) this.feu = 1; const c0 = this.cur.p.clone(), v0 = this.cur.c.clone(), f0 = this.cur.f;
    await this.vole(but.clone().add(V(0, 0, 0.12)), { ms: 600 - 80 * tir, haut: tir ? 0.2 : 0.7, courbe: tir ? 0.1 : 0.45, feu: canon ? 1 : 0, lent: [0.3, 320], suit: (p, k) => { if (!this.libre) return; const s = doux(Math.min(1, k * 1.3)); this.cur.p.lerpVectors(c0, V(but.x * 0.4 + 0.5, Math.max(0.9, but.y * 0.7 + 0.3), BUT + 4.4), s); this.cur.c.lerpVectors(v0, but.clone().setX(but.x * 0.8), s); this.cur.f = f0 + ((L ? 50 : 60) - f0) * s; } });
    // l'impact : chaque cible touchée part en morceau entier, une blindée perd sa bague
    const zone = reach(at, tir, feu), pieces = zone.filter((c) => this.etat[c] === "1"); this.choc(but, 0.5 + 0.25 * tir, canon ? BRAISE : CHAUX, "brise"); this.secoue(0.3 + 0.2 * tir); this.voile(1, 0.8, 0.4, 0.16 + 0.08 * tir); this.an.ralentit(0.3, 260);
    for (const c of zone) if (this.etat[c] === "2") { this.etat[c] = "1"; this.eclats(lieu(c), 5, 3, new Color(0.7, 0.8, 1)); } const max = Math.round(26 * this.r.r.eclats); pieces.forEach((c, i) => { this.etat[c] = "0"; if (i >= max) return; const o = this.piece(this.O.cible!, this.mat), p = lieu(c), d = p.clone().sub(but); o.position.copy(p); this.s.add(o); this.lache(o, V(d.x * 3.4 + this.rnd(-0.8, 0.8), 1.5 + d.y * 2.4 + this.rnd(0, 2), 2.2 + this.rnd(0, 2.6) * (1.3 - d.length() * 0.3)), V(this.rnd(-9, 9), this.rnd(-9, 9), this.rnd(-6, 6)), { r: 0.06, vie: this.rnd(1.4, 2.4) }); }); this.sale = true;
    if (e.n) this.dis("nombre", but.clone().add(V(0, 0.7, 0.3)), e.n); void this.vole(V(but.x * 0.7 + 0.4, R, BUT + 2), { ms: 620, haut: 0.7 }); this.feu = 0; const d0 = this.compte; this.compte = Math.min(WALL, d0 + (e.n ?? 0)); void this.an.joue(600, (k) => { this.tab.compte(Math.round(d0 + (this.compte - d0) * k)); this.tab.eclat.value = 3 - 2 * k; }, sort); await this.an.attend(520, true);
    // le mur se tasse : dans chaque colonne, ce qui reste descend
    void this.va({ p: V(0.3, 1.7, 5.6), c: V(0, 1.7, BUT), f: this.champ(2.3, 2.3, 9.6) }, 620); const chute = new Float32Array(WALL), neuf = Array.from({ length: WALL }, () => "0"); let bouge = false; for (let x = 0; x < SIDE; x++) { let y = SIDE - 1; for (let k = SIDE - 1; k >= 0; k--) { const c = this.etat[k * SIDE + x]!; if (c === "0") continue; neuf[y * SIDE + x] = c; chute[y * SIDE + x] = (y - k) * PAS; if (y !== k) bouge = true; y--; } }
    if (bouge) { this.etat = neuf; await this.an.joue(360, (k) => { for (let i = 0; i < WALL; i++) this.haut[i] = chute[i]! * (1 - k); this.sale = true; }, entre); this.haut.fill(0); this.sale = true; this.secoue(0.35); this.o.sound("impact"); this.poussiere(V(-1, 0.2, BUT + 0.3), 5); this.poussiere(V(1, 0.2, BUT + 0.3), 5); }
    if (ev.some((x) => x.s === me && x.k === "feu")) { this.feu = 0.8; this.dis("feu", V(0, 2.6, BUT + 1)); this.o.sound("feu"); this.balle.position.set(0, R, POINT); await this.an.attend(360, true); }
    const niv = ev.find((x) => x.s === me && x.k === "niveau"); if (niv) { this.dis("niveau", V(0, 3, BUT + 0.5), niv.n); this.o.sound("victoire"); void this.confettis([CITRON, BRAISE, CHAUX], V(0, 0, BUT + 1), 1.4); A.passe("sacre"); await this.portrait(A, 1000, { q: 2.9 }); const n = next.world as CentView; this.etat = [...(n.wall ?? this.etat)]; await this.an.joue(520, (k) => { for (let i = 0; i < WALL; i++) this.haut[i] = (1 - k) * (3 + Math.floor(i / SIDE) * 0.1); this.sale = true; }, entre); this.secoue(0.4); this.o.sound("impact"); } else { A.passe(canon ? "poing" : "debout"); await this.an.attend(360); }

  }
  protected override podium() { return { p: V(0, 0, 1.2), cap: 0.1 }; }
  protected override elan(a: Athlete) { a.passe("vise"); }
}
