import type { sceaux } from "@p2/pedagogy/client";
import { AdditiveBlending, BufferAttribute, Color, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { doux, droit, elan, entre } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V } from "../trois-d/scene";
import type { Exorciste } from "./eleve";
import { DECOR_BELVEDERE } from "./lieux";
import { Lampes, ModeScene, type Cadre, type Corps, type PacksMode, type Point } from "./mode";
import { CENDRE } from "./salle";
import { TEINTES } from "./sceau";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.BrechesView;
const PAS = 2.7, Y = -2.6, ZV = -2.4, MAL = new Color(1, 0.16, 0.52), FIL = new Color(1, 0.82, 0.42), GRILLE = new Color(0.35, 0.95, 1), LOIN = new Color(0.4, 0.45, 0.7), T = 9;
/**
 * La Nuit des Brèches. Du haut du belvédère on voit toute la ville, et les déchirures de lumière qui s'y ouvrent. On frotte un
 * quartier : on y vole, tout petit entre les toits, et l'on recoud la nuit avec un fil d'or.
 */
export class BrechesScene extends ModeScene<Vue> {
  private brs: Corps[]; private cols: { o: Mesh; m: MeshBasicMaterial }[]; private ronds: Corps[]; private points2: Lampes; private feux2: Lampes; private large3: number[] = []; private faits: number[] = []; private couds = -1; private coudK = 0; private voile2 = 0;
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) {
    super(r, packs, m, o, DECOR_BELVEDERE); this.brs = this.corps("breche", 9); this.ronds = this.corps("barriere", 9); const q = this.tient(new CylinderGeometry(1, 0.35, 1, 16, 1, true)); q.translate(0, 0.5, 0); { const y = q.getAttribute("position"), c = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) c.fill((1 - y.getY(i)) ** 1.5, i * 3, i * 3 + 3); q.setAttribute("color", new BufferAttribute(c, 3)); }
    this.cols = Array.from({ length: 9 }, () => { const mt = this.tient(new MeshBasicMaterial({ toneMapped: false, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending, side: DoubleSide })), x = new Mesh(q, mt); x.visible = false; this.s.add(x); return { o: x, m: mt }; }); this.points2 = new Lampes(packs.jeu.geo.couture!, 90); this.feux2 = new Lampes(this.tient(new SphereGeometry(1, 10, 8)), 24); this.s.add(this.points2.m, this.feux2.m); this.tenue = ["pret", "noue", "noue"]; this.avecFil = false; this.regard.set(0, -1.5, -3); this.pose(); this.coupe();
  }
  protected override get avecSceau() { return false; }
  protected override get places3() { return [[0.1, 4.05], [-1.35, 3.85], [1.55, 3.85], [-2.6, 4.1], [2.8, 4.1], [-3.8, 4.4], [4, 4.4], [-4.9, 4.6]] as [number, number][]; }
  protected override get placesL() { return [[0, 4.5], [-1.9, 4.4], [1.9, 4.4], [-3.5, 4.4], [3.5, 4.4], [-4.3, 4.5], [4.3, 4.5], [-5.2, 4.8]] as [number, number][]; }
  private ici(k: number) { return V(((k % 3) - 1) * PAS, Y, ZV + (Math.floor(k / 3) - 1) * PAS); }
  private get barre() { return (this.m.pick as { how?: string } | null)?.how === "barrer"; }
  protected dispose() { const w = this.w; this.large3 = w.places.map((p) => p.wide ?? 0); this.faits = w.places.map((p) => p.done); for (const x of this.ronds) x.o.visible = false; for (const a of this.eleves.values()) { a.g.scale.setScalar(a.g.userData.e0 ??= a.g.scale.x); a.face(V(a.g.position.x * 0.5, 0, -4), true); } }
  protected points(): Point[] { return this.w.places.map((p, i) => ({ p: this.ici(i).add(V(0, 0.35, 0)), r: 1.12, vu: p.near && !p.lost })); }
  protected signe(at: number) { void at; return { g: this.packs.jeu.geo[this.barre ? "signe-barrer" : "signe-coudre"]!, c: (this.barre ? GRILLE : FIL).clone().multiplyScalar(0.45) }; }
  protected cadres(): { choix: Cadre; question: Cadre; fin?: Cadre } { const l = this.large, at = this.accroche, c = at === null ? V(0, Y, ZV) : this.ici(at).lerp(V(0, Y, ZV), 0.35); return { choix: { p: V(0, l ? 7 : 8.4, l ? 6 : 4.6), c: V(0, l ? -2 : -1.6, l ? -1.05 : -1.55), l: l ? 5.2 : 3.75, h: l ? 3.75 : 4.6 }, question: { p: V(c.x * 0.8, 3, Math.min(1.7, c.z + 4.6)), c: V(c.x, Y + 0.4, c.z), l: 1.9, h: 1.7 } }; }
  protected override bouge(dt: number, t: number) {
    super.bouge(dt, t); const b = this.o.reduced ? 0.25 : 1, at = this.accroche, k = this.viseur?.force ?? 0, w = this.w, libre = !this.joue_ && !this.issue, q = this.ph === "question"; this.mien.nu = true; this.points2.debut(); this.feux2.debut();
    w.places.forEach((p, i) => {
      const c = this.ici(i), n = this.large3[i]!, x = this.brs[i]!, on = at === i && libre, noye = p.lost || n >= w.drown, e = n > 0 ? 0.3 + 0.2 * n : 0, s = x.o.scale.x + (e * (this.couds === i ? 1 - this.coudK * 0.35 : 1) * (1 + Math.sin(t * 3 + i) * 0.05 * b) - x.o.scale.x) * (1 - Math.exp(-dt * 6)); x.o.visible = s > 0.02 && this.issue !== "gagne"; x.o.position.set(c.x, Y + 0.26 + n * 0.05, c.z); x.o.rotation.y = i * 1.3 + t * 0.05 * b; x.o.scale.setScalar(Math.max(0.001, s)); x.m.color.copy(MAL).multiplyScalar((noye ? 0.5 : 1.5 + 0.35 * Math.sin(t * 5 + i * 2) * b) * (p.near || n > 0 ? 1 : 0.5));
      const g = this.cols[i]!; g.o.visible = x.o.visible; g.o.position.copy(x.o.position); g.o.scale.set(s * 1.1, s * 2.3, s * 1.1); g.m.color.copy(MAL).multiplyScalar(0.55 + 0.1 * Math.sin(t * 4 + i) * b); const r = this.ronds[i]!; if (r.o.visible) { r.o.rotation.y = t * 0.3 * b; r.m.color.copy(GRILLE).multiplyScalar(1.5); }
      // les points de couture : déjà faits, et ceux que le doigt pose
      if (n > 0 && !this.issue) { const need = w.need, fait = Math.min(1, this.faits[i]! / need), vise = on && !this.barre ? k : this.couds === i ? this.coudK : 0, m = Math.round(T * Math.max(fait, vise)), R = e * 0.95, a = i * 1.3 + 0.6; for (let j = 0; j < T; j++) { if (j >= m) continue; const u = ((j + 0.5) / T - 0.5) * 2 * R; this.points2.pose(V(c.x + Math.cos(a) * u, Y + 0.34 + n * 0.05, c.z + Math.sin(a) * u), 0.075 + n * 0.02, FIL, 1.25, TOURNE(a)); } }
      if (on) { const z = (this.barre ? 0.95 : 0.55) * (1 + Math.sin(t * 4) * 0.02); if (this.barre) { r.o.visible = true; r.o.position.set(c.x, Y + 0.05 + 0.3 * k, c.z); r.o.scale.set(z, 0.5 + k, z); r.m.color.copy(GRILLE).multiplyScalar(0.7 + k); } } else if (libre) r.o.visible = false;
      if (noye && this.rnd(0, 1) < dt * 5 * b) this.jette({ p: V(c.x + this.rnd(-0.8, 0.8), Y + 0.2, c.z + this.rnd(-0.8, 0.8)), v: V(0, 0.3, 0), vie: 2, taille: 0.5, c: CENDRE, sorte: 2, poids: 0, grandit: 0.8 }); else if (n > 0 && this.rnd(0, 1) < dt * n * 4 * b) this.jette({ p: V(c.x + this.rnd(-0.3, 0.3) * n * 0.5, Y + 0.3, c.z + this.rnd(-0.3, 0.3) * n * 0.5), v: V(0, this.rnd(0.5, 1.3), 0), vie: 1.1, taille: 0.03, c: MAL, sorte: 0, poids: 0 });
    });
    // une lumière par élève, au-dessus du quartier où il se tient
    if (!this.issue) { const par: Record<number, number> = {}; w.agents.slice(0, 20).forEach((a, i) => { const n = (par[a.at] = (par[a.at] ?? 0) + 1), c = this.ici(a.at), q2 = n * 2.1 + t * 0.4 * b, mien = i === this.m.me; if (mien && libre && at !== null && at !== a.at) { const g = this.ici(at); c.lerp(g, 0.25 + 0.2 * Math.sin(t * 3)); } this.feux2.pose(V(c.x + Math.cos(q2) * 0.62, Y + 0.95 + Math.sin(t * 1.6 + i) * 0.05 * b, c.z + Math.sin(q2) * 0.62), mien ? 0.1 : 0.062, mien ? FIL : TEINTES[i % 5]!, mien ? 1.9 : 1.1); }); } this.points2.fin(); this.feux2.fin(); void LOIN; void q;
  }
  /** Je vole jusque là-bas, tout petit, et je couds la déchirure. */
  private async couture(moi: Exorciste, k: number, barre: boolean, reste: number, vide: boolean) {
    const c = this.ici(k), l = this.large, e0 = moi.g.userData.e0 as number, place = moi.g.position.clone(), n = this.large3[k]!; moi.passe("recule"); this.o.sound("geste"); await this.plan({ p: V(place.x + 1.2, 1.2, place.z - 2.1), c: V(place.x, 1.5, place.z), f: l ? 46 : 62 }, { p: V(place.x + 0.9, 1, place.z - 2.3) }, 420); for (let i = 0; i < 14; i++) this.jette({ p: place.clone().add(V(this.rnd(-0.4, 0.4), this.rnd(0, 1.6), 0)), v: V(0, 0.6, -2), vie: 0.5, taille: 0.05, c: FIL, sorte: 0, poids: 0 });
    const la = V(c.x - 0.42, Y + 1.25, c.z + 0.35), cam = V(c.x + (l ? 1.7 : 0.8), Y + 2.15, Math.min(2.3, c.z + (l ? 2.7 : 2.9))); moi.g.scale.setScalar(e0 * 0.42); moi.place(la.clone().setY(Y + 0.78)); moi.face(V(c.x, Y, c.z), true); moi.vise.set(c.x, Y + 0.3, c.z); moi.passe("flotte"); this.lampe.color.copy(barre ? GRILLE : MAL); this.lampe.position.set(c.x, Y + 1, c.z + 0.4); this.lampeV = 3; this.r.obturateur = 0.9; if (this.libre) { this.cur.p.copy(cam).add(V(0.5, 2.6, 2)); this.cur.c.set(c.x, Y + 0.5, c.z); this.cur.f = l ? 46 : 60; this.coupe(); } void this.va({ p: cam, c: V(c.x - 0.08, Y + 0.85, c.z) }, 620); await this.an.attend(520, true); this.r.obturateur = 0.55; moi.passe("noue"); moi.trace = 1;
    if (barre) { const r = this.ronds[k]!; r.o.visible = true; r.o.position.set(c.x, Y, c.z); this.o.sound("domaine"); await this.an.joue(620, (q) => { r.o.scale.set(1.12, 0.1 + 1.3 * q, 1.12); r.o.position.y = Y + 0.05; }, elan, true); this.dis("mot", V(c.x, Y + 1.35, c.z), 1); this.lumiere(V(c.x, Y + 0.7, c.z), 8, GRILLE); await this.an.attend(460, true); }
    else if (vide) { this.o.sound("apaise"); this.lampe.color.copy(FIL); this.dis("mot", V(c.x, Y + 1.3, c.z), 2); await this.an.attend(760, true); }
    else { this.couds = k; let j = 0; await this.an.joue(1050, (q) => { this.coudK = q; if (q * T > j) { j++; this.o.sound("compte"); const a = k * 1.3 + 0.6, u = ((j - 0.5) / T - 0.5) * 2 * (0.3 + 0.2 * n) * 0.95, p = V(c.x + Math.cos(a) * u, Y + 0.4, c.z + Math.sin(a) * u); this.lumiere(p, 3, FIL); this.eclats(p, 4, 1.3, FIL); for (let i = 0; i < 8; i++) { const z = moi.g.position.clone().add(V(0.15, 0.55, 0.1)).lerp(p, i / 8); this.jette({ p: z, v: V(), vie: 0.3, taille: 0.02, c: FIL, sorte: 0, poids: 0 }); } } this.lampe.color.lerpColors(MAL, FIL, q); }, droit, true); this.an.ralentit(0.45, 320); this.large3[k] = reste; this.o.sound(reste ? "frappe" : "apaise"); const p = V(c.x, Y + 0.4, c.z); this.lumiere(p, reste < n ? 13 : 7, FIL); this.onde(p, FIL, reste < n ? 5 : 2.5, 0.8); this.frappe(p, 0.5); if (reste < n) this.eclats(p, 24, 2.6, FIL); this.dis("mot", V(c.x, Y + 1.3, c.z), reste === 0 ? 0 : reste < n ? 3 : 4); moi.passe("joie"); await this.an.attend(620, true); this.couds = -1; this.coudK = 0; }
    this.lampeV = 0; moi.g.scale.setScalar(e0); moi.place(place); moi.passe(this.tenue[0]);
  }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    this.joue_ = true; this.conduit(); const me = this.m.me, moi = this.moi, nx = next.world as Vue, mien = ev.find((e) => e.s === me && ["coud", "barre", "veille"].includes(e.k)), rate = ev.find((e) => e.s === me && e.k === "vacille"), at = this.accroche ?? 0, fin = this.finit(next);
    if (rate && moi) await this.monRate(moi, this.signe(at).c, this.signe(at).g); if (mien && moi) { const r = ev.find((e) => (e.k === "recule" || e.k === "refermee") && e.t === mien.t); await this.couture(moi, mien.t!, mien.k === "barre", r ? (r.n ?? 0) : this.large3[mien.t!]!, mien.k === "veille"); } for (const r of this.ronds) if (!(mien?.k === "barre" && r === this.ronds[mien.t!])) r.o.visible = false;
    await this.recule(mien || rate ? 620 : 260); this.ratent(ev.filter((e) => e.k === "vacille"));
    await this.volee(ev.filter((e) => e.s !== me && (e.k === "coud" || e.k === "barre" || e.k === "veille")), async (e, i) => { const c = this.ici(e.t!).add(V(0, 0.5, 0)), C = e.k === "barre" ? GRILLE : FIL; await this.sonCoup(i, e.s!, { c: C, signe: this.packs.jeu.geo[e.k === "barre" ? "signe-barrer" : "signe-coudre"]!, but: c, part: "pousse", touche: () => { if (e.k === "barre") { const r = this.ronds[e.t!]!; r.o.visible = true; r.o.position.set(c.x, Y + 0.05, c.z); r.o.scale.set(1.12, 1.2, 1.12); } else if (e.k === "coud") this.faits[e.t!]!++; } }); }, 240);
    for (const e of ev) {
      const c = e.t === undefined ? null : this.ici(e.t), h = c?.clone().add(V(0, 0.6, 0)); if (!c || !h) continue;
      if (e.k === "refermee" && mien?.t !== e.t) { this.large3[e.t!] = 0; this.o.sound("apaise"); this.lumiere(h, 11, FIL); this.onde(h, FIL, 6, 0.8); this.dis("mot", h, 0); await this.an.attend(420, true); } if (e.k === "recule" && mien?.t !== e.t) { this.large3[e.t!] = e.n!; this.o.sound("compte"); this.lumiere(h, 7, FIL); await this.an.attend(240, true); }
      if (e.k === "contenue") { const r = this.ronds[e.t!]!; r.o.visible = true; r.o.position.set(c.x, Y + 0.05, c.z); r.o.scale.set(1.12, 1.2, 1.12); this.o.sound("frappe"); this.onde(h, GRILLE, 3, 0.5); this.secoue(0.15); await this.an.attend(320, true); }
      if (e.k === "passe" || e.k === "ouvre") { this.o.sound("brise"); this.large3[e.t!] = 1; this.brs[e.t!]!.o.scale.setScalar(0.9); this.lumiere(h, 12, MAL); this.secoue(0.35); this.onde(h, MAL, 6, 0.7); this.loin!.u.eclair.value = 0.6; if (e.k === "passe") this.dis("mot", h, 5); await this.an.attend(480, true); }
      if (e.k === "submerge") { this.o.sound("assaut"); this.large3[e.t!] = this.w.drown; void this.va({ p: V(c.x * 0.6, 1.2, c.z + 6.2), c: h, f: this.large ? 44 : 60 }, 420); this.secoue(0.7); for (let i = 0; i < 3; i++) this.onde(h.clone().add(V(0, i * 0.1, 0)), MAL, 9 + i * 4, 0.9); this.fumee(h, 16, CENDRE, 2); this.voile(0.6, 0.05, 0.35, 0.3); this.dis("mot", h.clone().add(V(0, 0.6, 0)), 6); await this.an.attend(820, true); await this.recule(360); }
    }
    this.large3 = nx.places.map((p, i) => p.wide ?? this.large3[i]!); for (const r of this.ronds) r.o.visible = false; if (!fin) return void (await this.an.attend(200, true)); if (ev.some((e) => e.k === "ville-prise")) { this.voile(0.5, 0.05, 0.35, 0.35); await this.perd(); } else await this.gagne();
  }
  /** L'aube : assis au bord, de dos, on regarde la ville qui s'éveille. */
  protected override async fete(l: Exorciste[]) {
    const W = this.large, n = l.length; this.aubeV = 1; this.lampeV = 0; l.forEach((a, k) => { const s = k % 2 ? 1 : -1, z = Math.ceil(k / 2); a.g.visible = true; a.place(V(k ? s * z * (W ? 0.92 : 0.66) : 0, 0, 3.75 + (k % 2) * 0.1)); a.face(V(a.g.position.x * 0.6, 0, -6), true); a.vise.set(0, 1, -12); a.gai = true; a.passe("pret"); }); void n; const f = this.cadreFete(), v = this.voit(f); this.cur.p.set(0, 3.2, 2.2); this.cur.c.set(0, -1.4, -3); this.cur.f = W ? 54 : 70; this.coupe(); this.o.sound("apaise"); for (let i = 0; i < 9; i++) { const c = this.ici(i).add(V(0, 0.5, 0)); this.lumiere(c, 6, FIL); for (let j = 0; j < 7 * this.r.r.eclats; j++) this.jette({ p: c.clone().add(V(this.rnd(-0.8, 0.8), 0, this.rnd(-0.8, 0.8))), v: V(0, this.rnd(0.3, 0.9), 0), vie: 2.4, taille: 0.035, c: FIL, sorte: 0, poids: -0.03 }); await this.an.attend(110, true); } void this.va(v, 2600); await this.an.attend(1500, true); l.forEach((a, k) => { if (k) { a.vise.set(l[0]!.g.position.x, 1.5, 3.6); } }); l[0]!.passe("leve"); await this.an.attend(1200, true); void doux; void entre;
  }
  protected override cadreFete(): Cadre { const l = this.large; return { p: V(0, 1.75, 7.6), c: V(0, l ? 1.45 : 1.75, 0), l: l ? 3.8 : 1.9, h: l ? 1.9 : 2.7 }; }
  protected override range() { super.range(); this.points2.detruit(); this.feux2.detruit(); }
}
const AXE = new Vector3(0, 1, 0), QT = new Quaternion(), TOURNE = (a: number): Quaternion => QT.setFromAxisAngle(AXE, Math.PI / 2 - a);
