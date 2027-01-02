import type { CampsView } from "@p2/pedagogy/client";
import { Color, Group, InstancedMesh, MathUtils, Matrix4, Mesh, PointLight, Quaternion, Vector3, type MeshStandardMaterial, type Object3D } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../furtive/types";
import { Ressort, doux, droit, entre, sort } from "../trois-d/anime";
import { monteLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Options3D, Place } from "../trois-d/types";
import { BALANCE, GRADINS, REFLETS_BALANCE } from "./balance";
import { ClasseScene, TEINTES as T } from "./base";
import type { DitFurtif } from "./types";

const COULEUR = [new Color(1, 0.26, 0.08), new Color(0.1, 0.85, 0.6)] as const, PIVOT = V(0, 2.92, 0), BRAS = 1.5, PUPITRE = V(0, 0, 3.15), OUTILS = ["poids", "lanterne", "ruban"] as const, AXE = [V(-0.22, 1.02, 3.12), V(0.27, 1.02, 3.12), V(0.68, 1.02, 3.04)] as const;
type Masque = { o: Group; /** 0 Renards, 1 Chouettes, null inconnu. */ camp: 0 | 1 | null; mesh: Mesh; baisse: boolean };
const POSTES: Record<string, Posture> = {
  masque: (o, { t, phase }) => { o.suit = 0.3; o.coudes = 0.5; o.mg.set(-0.22, -0.1, 0.08); o.md.set(0.03, 0.24 + Math.sin(t * 1.3 + phase) * 0.006, 0.26); o.ad.set(0, 1, 0); },
  baisse: (o) => { o.suit = 0.3; o.coudes = 0.5; o.mg.set(-0.22, -0.1, 0.08); o.md.set(0.14, -0.06, 0.28); o.ad.set(0, 1, 0); },
};

/**
 * Les Deux Camps. Une bibliothèque endormie, une grande balance, et des gradins de masques blancs. L'élève prend un
 * objet sur son lutrin et le pose où il veut : le poids sur la balance, la lanterne sous un masque, le ruban de cire
 * au cou d'un adversaire. Au tout début, on tient son doigt sur un masque et il vient se poser sur ses yeux.
 */
export class CampsScene extends ClasseScene {
  protected override gestesFin = ["poings"];
  private fleau: Mesh; private plats: { g: Group; x: Ressort; z: Ressort; tas: Mesh[] }[] = []; private angle = new Ressort(0, 42, 4.2); private but = 0; private masques = new Map<number, Masque>(); private place = new Map<number, Vector3>(); private choixM: Group[] = []; private outils: Mesh[] = []; private mien: Masque; private lutrin: Mesh; private flamme = new PointLight(0xffa040, 2.2, 4.5, 1.8); private saisi: number | null = null; private mantes: InstancedMesh | null = null; private ruban: [MeshStandardMaterial, MeshStandardMaterial]; private tenu = false; private nuitee = 0; private force = 0;
  constructor(r: Rendu, private packs: { salle: Pieces; jeu: Pieces; eleves: Pieces }, m: SceneModel, o: Options3D<SoundName, DitFurtif>) {
    super(r, packs.eleves, m, o, REFLETS_BALANCE, 0x0a0814, 0.95); this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, BALANCE); const P = packs.jeu; this.ruban = [this.teintee("#c9250f"), this.teintee("#0c8a6c")];
    this.s.add(this.objet(P, "pied", this.mat, { mobile: false })); this.fleau = this.objet(P, "fleau"); this.fleau.position.copy(PIVOT); this.s.add(this.fleau); for (let i = 0; i < 2; i++) { const g = new Group(); g.add(this.objet(P, "plateau")); this.s.add(g); this.plats.push({ g, x: new Ressort(0, 30, 2.4), z: new Ressort(0, 30, 2.4), tas: [] }); }
    this.lutrin = this.objet(P, "lutrin", this.mat, { mobile: false }); this.lutrin.position.copy(PUPITRE); this.s.add(this.lutrin); OUTILS.forEach((k, i) => { const q = this.objet(P, k, i === 2 ? this.ruban[0] : this.mat); q.position.copy(AXE[i]!); this.s.add(q); this.outils.push(q); }); this.outils[1]!.add(this.flamme); this.flamme.position.set(0, 0.2, 0); this.flamme.layers.enableAll();
    this.mien = this.masque(null); this.mien.o.position.set(-0.7, 1.52, 3.1); this.mien.o.rotation.set(-0.16, 0.24, 0); this.s.add(this.mien.o); for (const c of [0, 1] as const) { const q = this.masque(c).o; q.scale.setScalar(2.5); this.s.add(q); this.choixM.push(q); }
    r.grade = { exposition: 1.3, contraste: 1.08, saturation: 1.12, ombres: [0.005, 0.006, 0.045], lumieres: [1.03, 1, 0.94], vignette: 0.5, halo: 0.6, grain: 0.022 }; this.pose(); this.coupe(); const g = this.w.gauge; this.angle.x = (g / 100) * 0.3;
  }
  private get w() { return this.m.world as CampsView; }
  private masque(camp: 0 | 1 | null): Masque { const o = new Group(), mesh = this.objet(this.packs.jeu, `masque-${camp ?? "n"}`); o.add(mesh); return { o, camp, mesh, baisse: false }; }
  private change2(k: Masque, camp: 0 | 1 | null) { if (k.camp === camp) return; k.camp = camp; k.mesh.geometry = this.packs.jeu.geo[`masque-${camp ?? "n"}`]!; }

  protected pose() {
    const w = this.w, me = this.m.me, camp = w.phase === "camp"; this.but = (w.gauge / 100) * 0.3; this.choixM.forEach((q) => { q.visible = camp; }); this.lutrin.visible = !camp; this.outils.forEach((q) => { q.visible = !camp && (w.phase !== "final" || q === this.outils[0]); }); this.mien.o.visible = !camp; this.change2(this.mien, w.mine); if (w.mine !== null) this.outils[2]!.material = this.ruban[w.mine]!; if (!this.tenu) OUTILS.forEach((_, i) => { this.outils[i]!.position.copy(AXE[i]!); this.outils[i]!.rotation.set(0, i === 2 ? 0.5 : 0, 0); });
    const autres = this.m.seats.filter((x) => x.i !== me).map((x) => x.i), n = autres.length, par = n <= 10 ? 2 : n <= 20 ? 4 : 8, L = this.large ? 1.35 : 1, corps = new Set(autres.slice(0, this.r.r.agents - 1)), sans: Vector3[] = [];
    autres.forEach((i, k) => { const r = Math.floor(k / par), d = Math.min(par, n - r * par), [h, z] = GRADINS[r]!, e = par === 2 ? 1.62 * L : par === 4 ? 1.15 * L : 0.66 * L, c = k % par, x = d % 2 ? (Math.floor(c / 2) + 0.5) * e * ((c + r) % 2 ? 1 : -1) : (c - (d - 1) / 2) * e + (r % 2 ? 0.1 : -0.06), p = V(x, h, z + 0.12), a = w.agents[i]!; this.place.set(i, p); let q = this.masques.get(i); if (!q) { q = this.masque(null); this.masques.set(i, q); }
      this.change2(q, a.camp); q.baisse = a.shown; if (corps.has(i)) { const g = this.eleve(i, POSTES); g.ombre(false); g.g.position.copy(p); g.g.rotation.y = -x * 0.08; g.vise.set(0, 1.9, 1.5); g.passe(a.shown ? "baisse" : "masque"); g.jambes = r === 0; this.tient2(q, g); } else { sans.push(p); if (q.o.parent !== this.s) this.s.add(q.o); q.o.position.copy(p).add(V(0, 1.06, 0.17)); q.o.rotation.set(a.shown ? 0.5 : 0, 0, 0); } q.o.visible = !camp; });
    if (sans.length && !this.mantes) { const g = this.packs.jeu.geo.mante!, m = (this.mantes = new InstancedMesh(g, this.teintee("#33203f"), sans.length)); m.receiveShadow = true; this.s.add(m); sans.forEach((p, k) => m.setMatrixAt(k, new Matrix4().makeTranslation(p.x, p.y, p.z))); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; }
  }
  /** Le masque suit la tête, ou la main quand il est baissé. */
  private tient2(q: Masque, a: { tete: Group; mains: readonly Group[] }) { if (q.baisse) { a.mains[1]!.add(q.o); q.o.position.set(0, 0.44, 0.02); q.o.rotation.set(0.1, 0, 0); } else { a.tete.add(q.o); q.o.position.set(0, -0.005, 0.135); q.o.rotation.set(0, 0, 0); } }

  // ───── page ─────
  /** Masques du premier choix ; ou la balance, puis chaque siège dans l'ordre, puis les trois objets. */
  places(): Place[] {
    const w = this.w; if (w.phase === "camp") return this.choixM.map((q) => this.placeDe(q.position.clone(), 0.62)); const o = (i: number) => this.placeDe(this.outils[i]!.getWorldPosition(V()).add(V(0, 0.16, 0)), 0.2, this.outils[i]!.visible && !this.tenu, true); const sa = this.viseur ? this.saisi : null; return [this.placeDe(V(0, 1.9, 0), 0.8, sa === null || sa === 0), ...this.m.seats.map((x) => { const p = this.place.get(x.i); return p ? this.placeDe(p.clone().add(V(0, 1.1, 0.15)), 0.24, w.phase === "ombre" && sa !== 0 && (sa !== 1 || w.agents[x.i]!.camp === null)) : { x: 0, y: 0, r: 0, vu: false }; }), o(0), o(1), o(2)];
  }
  protected override choisi(pick: unknown) { const p = pick as { camp?: number; act?: string; on?: number } | null; return !p ? null : p.camp !== undefined ? p.camp : p.act === "peser" ? 0 : p.on !== undefined ? 1 + p.on : null; }
  private outilDe(pick: unknown) { const a = (pick as { act?: string } | null)?.act; return a === "peser" ? 0 : a === "observer" ? 1 : a === "rallier" ? 2 : null; }
  override vise(v: Parameters<ClasseScene["vise"]>[0]) { if (v && this.saisi === null && this.w.phase !== "camp") { let d0 = 1e9; OUTILS.forEach((_, i) => { const p = this.places()[1 + this.m.seats.length + i]!, d = Math.hypot(p.x - v.x0, p.y - v.y0); if (p.vu && d < d0) { d0 = d; this.saisi = i; } }); } if (!v) this.saisi = null; return super.vise(v); }
  protected vueDe(): Camera {
    const L = this.large, at = this.accroche, camp = this.w.phase === "camp"; if (this.ph === "fin") return this.gagne ? this.autour(V(0, 0, 3)) : { p: V(Math.sin(this.t * 0.18) * 0.7, 2.3, 6.4), c: V(0, 1.9, -1), f: this.champ(1.9, 2.1, 7) };
    if (camp) return { p: V(0, 1.95, 7.6), c: V(0, 1.8, 0), f: this.champ(1.55, 2.3, 6.2) };
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const p = at && at > 0 ? this.place.get(at - 1) : undefined; return p ? { p: V(p.x * 0.6, p.y + 1.35, p.z + 3.1), c: V(p.x, p.y + 1.02, p.z), f: this.champ(0.85, 0.9, 3) } : { p: V(0.3, 2.5, 5.2), c: V(0, 2.1, 0), f: this.champ(1.9, 1.5, 5.2) }; }
    return { p: V(0, L ? 2.5 : 2.62, L ? 7.6 : 7.9), c: V(0, L ? 1.85 : 1.72, 0), f: this.champ(2.15, L ? 2.2 : 2.5, 7.9) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const L = this.lieu, v = this.viseur, b = this.o.reduced ? 0.3 : 1; this.nuitee = MathUtils.clamp(this.nuitee, 0, 1); L.lampe.intensity = L.plan.force * this.gain * (1 - 0.85 * this.nuitee); L.teinte.setRGB(1.35, 1.35, 1.6).multiplyScalar(1 - 0.7 * this.nuitee); this.c.lueur.value = 0.86 + 0.14 * Math.sin(t * 9 + Math.sin(t * 23)) * b; this.c.r0c.value.setRGB(0.4, 0.55, 1.35); this.c.r1c.value.setRGB(1.1, 0.5, 0.18); this.c.lisere.value.setRGB(0.3, 0.42, 1).multiplyScalar(0.5); this.flamme.intensity = (2 + Math.sin(t * 13) * 0.25 + Math.sin(t * 31) * 0.15) * (this.outils[1]!.visible ? 1 : 0);
    const a = this.angle.avance(dt, this.but) + Math.sin(t * 0.8) * 0.006 * b; this.fleau.rotation.z = -a; this.plats.forEach((p, i) => { const s = i ? 1 : -1; p.g.position.set(PIVOT.x + s * BRAS * Math.cos(a) , PIVOT.y - 0.05 - s * BRAS * Math.sin(a), 0); p.z.v += this.angle.v * dt * 3; p.g.rotation.set(p.x.avance(dt) + Math.sin(t * 1.1 + i) * 0.01 * b, 0, p.z.avance(dt) + Math.sin(t * 0.9 + i * 2) * 0.012 * b); });
    if (this.w.phase === "camp") { this.force += ((v && this.accroche !== null ? v.force : this.ph === "question" || (this.ph === "attente" && this.accroche !== null) ? 1 : 0) - this.force) * (1 - Math.exp(-dt * 9)); this.choixM.forEach((q, i) => { const s = i ? 1 : -1, on = this.accroche === i ? 1 : 0, k = on * doux(this.force); if (this.tenu) return; const p = V(s * (this.large ? 1.25 : 0.82), 1.9 + Math.sin(t * 1.3 + i * 2) * 0.05 * b + on * 0.08, 1.6).lerp(V(0, 1.92, 6.5), k * 0.72); q.position.lerp(p, 1 - Math.exp(-dt * 10)); q.rotation.set(0, Math.sin(t * 0.7 + i) * 0.22 * (1 - k) - s * 0.14, 0); const e = 2.5 * (on || this.accroche === null ? 1 : 0.82); q.scale.setScalar(q.scale.x + (e - q.scale.x) * (1 - Math.exp(-dt * 8))); }); }
    else if (!this.tenu) this.bougeOutils(dt, t); this.mien.o.position.y = 1.52 + Math.sin(t * 1.5) * 0.006 * b; this.bougeGens(dt, t);
  }
  private bougeOutils(dt: number, t: number) {
    const v = this.viseur, on = this.saisi ?? (this.ph === "recit" ? null : this.outilDe(this.m.pick)), at = this.accroche; this.outils.forEach((q, i) => { let p: Vector3 = AXE[i]!; if (i === on) { if (v && at === null) p = this.aDistance(v.x, v.y, 4.3); else if (at !== null) p = this.devant(at, i); else if (!v) p = AXE[i]!.clone().add(V(0, 0.16, 0.05)); } q.position.lerp(p, 1 - Math.exp(-dt * (v ? 16 : 7))); q.rotation.z = Math.sin(t * 2.6) * (i === on ? 0.1 : 0); });
  }
  /** Où l'objet attend, tout près de ce qu'il vise. */
  private devant(at: number, i: number) { if (at === 0) return V(i === 0 ? (this.w.mine ? 1 : -1) * 0.5 : 0, 1.9, 1.5); const p = this.place.get(at - 1) ?? V(); return p.clone().add(i === 1 ? V(0.34, 0.72, 0.75) : V(0, 0.62, 0.7)); }

  // ───── récit ─────
  protected override apres() { this.tenu = false; this.saisi = null; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const w = next.world as CampsView; if (this.w.phase === "camp") { await this.prendMasque(ev, next); return; }
    const me = this.m.me, pick = this.m.pick as { act?: string; on?: number } | null, act = this.w.phase === "final" ? "peser" : pick?.act, mien = w.mine ?? this.w.mine ?? 0, juste = me !== null && (w.agents[me]!.points > this.w.agents[me]!.points || ev.some((e) => e.s === me && ["observe", "rallie", "resiste", "demasque"].includes(e.k))), b = ev.find((e) => e.k === "balance"), force = b?.n ?? 0; this.conduit(); this.tenu = true;
    if (me !== null && this.m.pick) { const obs = ev.find((e) => e.k === "observe" && e.s === me), ral = ev.find((e) => e.k === "rallie" && e.s === me), res = ev.find((e) => e.k === "resiste" && e.s === me), dem = ev.find((e) => e.k === "demasque" && e.s === me); if (obs) await this.eclaire(obs.o!, obs.t as 0 | 1); else if (ral) await this.noue(ral.o!, mien as 0 | 1, true); else if (res) await this.noue(res.o!, mien as 0 | 1, false); else if (dem) await this.noue(pick!.on!, mien as 0 | 1, false); else if (juste && act === "peser") await this.pose2(mien, this.w.phase === "final"); else if (!juste) await this.monRate(OUTILS.findIndex((_, i) => i === (act === "observer" ? 1 : act === "rallier" ? 2 : 0))); }
    if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2.6, 1)); await this.an.attend(600, true); }
    const pris = ev.find((e) => e.k === "rallie" && e.o === me); if (pris) { this.o.sound("alerte"); await this.va({ p: V(-0.3, 2, 5.2), c: V(-0.65, 1.4, 3.1), f: this.large ? 34 : 44 }, 420); await this.retourne(this.mien, pris.t as 0 | 1); this.dis("rallie", V(-0.6, 1.85, 3.1), undefined, pris.t); await this.an.attend(600, true); }
    for (const e of ev) if (e.k === "demasque") await this.demasque(e.s!, e.t as 0 | 1); for (const e of ev) if (e.k === "ralliement" && !ev.some((x) => x.k === "rallie")) { this.o.sound("papier"); this.voile(...(e.t ? [0.02, 0.4, 0.28] : [0.5, 0.08, 0.02]) as [number, number, number], 0.18); }
    await this.penche(force, w); if (ev.some((e) => e.k === "masques")) await this.tombent(next);
    if (this.w.phase === "final" || w.round === this.w.round) { await this.finit(w, mien); return; } this.libre = false;
  }
  /** Le masque choisi vient sur le visage ; les autres, dans les gradins, mettent le leur sans qu'on sache lequel. */
  private async prendMasque(ev: SceneEvent[], next: SceneModel) {
    const w = next.world as CampsView, c = ((this.m.pick as { camp?: number } | null)?.camp ?? w.mine ?? 0) as 0 | 1, q = this.choixM[c]!, autre = this.choixM[1 - c]!; this.conduit(); this.tenu = true; this.accroche = c; const p0 = q.position.clone(), r0 = q.rotation.y; this.o.sound("papier"); void this.an.joue(700, (k) => { autre.position.y = 1.9 + k * k * 4; autre.rotation.z = k * 2; }, droit); await this.an.joue(780, (k) => { q.position.lerpVectors(p0, this.cur.p.clone().add(V(0, -0.06, -0.3)), k); q.rotation.y = MathUtils.lerp(r0, Math.PI, k); q.scale.setScalar(MathUtils.lerp(2.5, 1.5, k)); }, entre, true); this.o.sound("tampon"); this.voile(0, 0, 0, 1); q.visible = autre.visible = false;
    this.m = { ...next, pick: null }; this.pose(); this.coupe(); this.cur = { p: V(0, 2.2, 3.2), c: V(0, 1.9, -3.4), f: this.large ? 46 : 62 }; this.nuitee = 1; await this.an.attend(160); this.o.sound("cloche"); void this.an.joue(1300, (k) => { this.nuitee = 1 - k; }, doux); const v = this.libre ? (() => { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; })() : null; if (v) await this.va(v, 1700); else await this.an.attend(700);
    if (ev.some((e) => e.k === "agent-double")) { await this.va({ p: V(-0.3, 2, 5.2), c: V(-0.65, 1.4, 3.1), f: this.large ? 34 : 44 }, 420); this.o.sound("alerte"); await this.retourne(this.mien, w.mine!); await this.an.attend(500, true); } this.libre = false;
  }
  /** Un masque tourne sur lui-même et change de visage à mi-tour. */
  private async retourne(q: Masque, camp: 0 | 1 | null) { const r0 = q.o.rotation.y; let fait = false; this.o.sound("papier"); await this.an.joue(520, (k) => { q.o.rotation.y = r0 + k * Math.PI * 2; if (k > 0.25 && !fait) { fait = true; this.change2(q, camp); } }, doux, true); q.o.rotation.y = r0; }
  private async vol(i: number, vers: Vector3, haut: number, ms: number, e: (t: number) => number = doux) { const q = this.outils[i]!, f = lance(q.position.clone(), vers, haut); await this.an.joue(ms, (k) => f(k, q.position), e, true); }
  /** Poser : le poids quitte la main, tombe dans le plateau de son camp, tout le laiton tremble. */
  private async pose2(camp: number, lourd: boolean) {
    const p = this.plats[camp]!, v = p.g.position.clone().add(V(0, -1.22, 0.02)), q = this.outils[0]!; this.accroche = 0; void this.va({ p: V(v.x * 1.25, 1.75, 3.3), c: V(v.x * 0.85, 1.75, 0), f: this.large ? 42 : 58 }, 520); await this.vol(0, v.clone().add(V(0, 0.85, 0)), 0.35, 520); this.an.ralentit(0.35, 260); await this.an.joue(210, (k) => { q.position.y = v.y + 0.85 * (1 - k * k); }, droit, true);
    this.o.sound("tampon"); this.o.sound("metal"); this.secoue(lourd ? 0.6 : 0.35); this.lumiere(v.clone().add(V(0, 0.15, 0.25)), lourd ? 18 : 11, COULEUR[camp]!); this.eclats(v.clone().add(V(0, 0.06, 0)), 12, 2.6, T.or); p.x.v += 1.6; p.z.v += 1.4; this.angle.v += (camp ? 1 : -1) * 0.5; q.visible = false; this.empile(camp, lourd ? 1.25 : 1); await this.an.attend(460, true);
  }
  private empile(c: number, e: number) { const l = this.plats[c]!.tas; if (l.length > 8) return; const q = this.objet(this.packs.jeu, "poids"), k = l.length, a = k * 2.4, r = k ? 0.24 + (k % 2) * 0.08 : 0; q.position.set(Math.cos(a) * r, -1.33 + (r ? 0.02 : 0), Math.sin(a) * r); q.scale.setScalar(e * (0.85 + (k % 3) * 0.1)); this.plats[c]!.g.add(q); l.push(q); }
  /** Observer : la lanterne se glisse sous le masque, et la lumière passe au travers. */
  private async eclaire(on: number, camp: 0 | 1) { const p = this.place.get(on)!, q = this.masques.get(on)!; this.accroche = 1 + on; void this.va({ p: V(p.x * 0.7, p.y + 1.25, p.z + 2.3), c: V(p.x, p.y + 1.0, p.z), f: this.large ? 34 : 46 }, 620); await this.vol(1, this.devant(1 + on, 1), 0.3, 620); this.o.sound("indice"); this.lumiere(p.clone().add(V(0, 1, 0.5)), 12, T.or); await this.retourne(q, camp); this.dis("decouvre", p.clone().add(V(0, 1.55, 0)), undefined, camp); this.eclats(p.clone().add(V(0, 1.05, 0.3)), 8, 1.6, COULEUR[camp]!); await this.an.attend(780, true); }
  /** Rallier : le ruban de cire file au cou de l'adversaire. S'il ne s'est pas trompé, le ruban glisse et tombe. */
  private async noue(on: number, camp: 0 | 1, tient: boolean) {
    const p = this.place.get(on)!, q = this.masques.get(on)!, r = this.outils[2]!; this.accroche = 1 + on; void this.va({ p: V(p.x * 0.7 + 0.3, p.y + 1.3, p.z + 2.4), c: V(p.x, p.y + 0.95, p.z), f: this.large ? 36 : 48 }, 620); const but = p.clone().add(V(0, 0.72, 0.3)); await this.vol(2, but, 0.5, 620); void this.an.joue(420, (k) => { r.rotation.y = 0.5 + k * 9; r.scale.setScalar(1 - k * 0.5); }, doux); this.o.sound("papier"); await this.an.attend(360, true);
    if (tient) { this.o.sound("cloche"); this.lumiere(but, 16, COULEUR[camp]!); this.eclats(but, 18, 2.8, COULEUR[camp]!); await this.retourne(q, camp); this.dis("rallie", p.clone().add(V(0, 1.55, 0)), undefined, camp); r.visible = false; await this.an.attend(640, true); } else { this.o.sound("rate"); this.dis("resiste", p.clone().add(V(0, 1.5, 0)), undefined, on); await this.an.joue(620, (k) => { r.position.y = but.y - k * k * (but.y - p.y - 0.05); r.rotation.z = k * 2; }, droit, true); } r.scale.setScalar(1);
  }
  /** Raté : l'objet glisse des doigts et retombe sur le lutrin. La balance ne bouge pas. */
  private async monRate(i: number) {
    const q = this.outils[i]!; this.accroche = null; this.o.sound("rate"); void this.va({ p: V(0.5, 1.95, 5.4), c: V(AXE[i]!.x * 0.6, 1.2, 3.1), f: this.large ? 36 : 48 }, 480); const de = q.position.clone().lerp(AXE[i]!, 0.72).add(V(0, 0.32, 0)); await this.an.joue(260, (k) => { q.position.lerp(de, k); }, doux, true); this.dis("rate", AXE[i]!.clone().add(V(0, 0.55, 0)));
    await this.an.joue(820, (k) => { const h = k < 0.4 ? 1 - (k / 0.4) ** 2 : 0.16 * Math.abs(Math.sin(((k - 0.4) / 0.6) * Math.PI * 2)) * (1 - k); q.position.lerpVectors(de, AXE[i]!, Math.min(1, k * 2)); q.position.y = AXE[i]!.y + 0.3 * h; q.rotation.z = Math.sin(k * 14) * 0.5 * (1 - k); if (i === 1) this.flamme.intensity = 0.2; if (k > 0.38 && k < 0.45) this.o.sound(i === 2 ? "pas" : "tampon"); }, droit, true); if (i === 1) this.fumee(AXE[i]!.clone().add(V(0, 0.35, 0)), 2, T.vapeur, 0.25); await this.an.attend(160, true);
  }
  private async demasque(i: number, camp: 0 | 1) { const moi = i === this.m.me, q = moi ? this.mien : this.masques.get(i); if (!q) return; const p = moi ? V(-0.65, 0.5, 3.1) : this.place.get(i)!; this.o.sound("alerte"); void this.va(moi ? { p: V(-0.3, 2, 5.2), c: V(-0.65, 1.45, 3.1), f: this.large ? 34 : 46 } : { p: V(p.x * 0.6, p.y + 1.3, p.z + 2.9), c: V(p.x, p.y + 1, p.z), f: this.large ? 36 : 50 }, 420); await this.an.attend(300, true); this.change2(q, camp); this.lumiere(p.clone().add(V(0, 1, 0.5)), 14, COULEUR[camp]!); const a = this.gens.get(i); if (a && !moi) { q.baisse = true; a.passe("baisse"); this.tient2(q, a); } this.dis("demasque", p.clone().add(V(0, 1.55, 0)), undefined, i); await this.an.attend(820, true); }
  /** La lune se voile, on entend le laiton : chacun a posé son poids sans être vu. Puis la balance penche. */
  private async penche(n: number, w: CampsView) {
    await this.va({ p: V(0.6, 2.15, 5.6), c: V(0, 2.05, 0), f: this.champ(2.05, 1.7, 5.6) }, 480); await this.an.joue(260, (k) => { this.nuitee = k; }, doux); if (n) { const c = n > 0 ? 1 : 0; for (let i = 0; i < Math.min(3, 1 + Math.floor(Math.abs(n) / 7)); i++) { this.o.sound("metal"); this.empile(c, 0.9); await this.an.attend(130); } } await this.an.joue(380, (k) => { this.nuitee = 1 - k; }, doux); this.o.sound("balance"); this.but = (w.gauge / 100) * 0.3; const c = n > 0 ? 1 : 0; if (n) { this.dis("pese", this.plats[c]!.g.position.clone().add(V(0, -0.75, 0.3)), Math.ceil(Math.abs(n)), c); this.lumiere(this.plats[c]!.g.position.clone().add(V(0, -1.2, 0.3)), 9, COULEUR[c]!); } await this.an.attend(1050, true);
  }
  private async tombent(next: SceneModel) { const w = next.world as CampsView; this.o.sound("alerte"); void this.va({ p: V(0, 2.9, 3.6), c: V(0, 2, -3.6), f: this.large ? 52 : 66 }, 620); await this.an.attend(420, true); this.voile(0.7, 0.8, 1, 0.3); for (const [i, q] of this.masques) { this.change2(q, w.agents[i]!.camp); q.baisse = true; const a = this.gens.get(i); if (a) { a.passe("baisse"); this.tient2(q, a); } else q.o.rotation.x = 0.5; } this.o.sound("papier"); await this.an.attend(1250, true); }
  private async finit(w: CampsView, mien: number) {
    const g = w.gauge, c = g === 0 ? null : g > 0 ? 1 : 0, gagne = c !== null && c === mien; if (c !== null) { const p = this.plats[c]!; this.o.sound("explosion"); this.lumiere(p.g.position.clone().add(V(0, -1, 0.4)), 30, COULEUR[c]!); this.secoue(0.6); this.eclats(p.g.position.clone().add(V(0, -1, 0)), 40, 5, T.or); await this.an.attend(700, true); } for (const [i, a] of this.gens) a.passe(c === null ? "applaudit" : w.agents[i]!.camp === c ? "poings" : "triste"); for (const q of this.masques.values()) if (q.o.parent !== this.s) q.o.visible = false;
    if (gagne && this.m.me !== null) { const a = this.eleve(this.m.me, POSTES); a.g.position.set(0, 0, 3); this.lutrin.visible = this.mien.o.visible = false; for (const q of this.outils) q.visible = false; this.fleau.visible = true; const l = [...this.gens].filter(([i]) => i !== this.m.me && w.agents[i]!.camp === c).slice(0, 2); l.forEach(([, x], k) => { x.g.position.set(k ? 1 : -1, 0, 3.5); x.jambes = true; }); await this.fete(V(0, 0, 3), -1, 4); return; }
    this.o.sound(c === null ? "cloche" : "defaite"); await this.va({ p: V(0, 2.3, 6.4), c: V(0, 1.9, -1), f: this.champ(1.9, 2.1, 7) }, 1300); this.ph = "fin";
  }
  protected override async arrive() { const a = this.ph; this.ph = "choix"; const v = this.vueDe(); this.ph = a; this.nuitee = 1; void this.an.joue(1600, (k) => { this.nuitee = 1 - k; }, doux); await this.plan({ p: V(0.2, 4.8, -2.2), c: V(0, 5.9, -8.5), f: this.large ? 46 : 62 }, { p: V(0.9, 3.4, 2.6), c: V(0, 2.5, 0) }, 1500, entre); this.angle.v += 0.35; this.o.sound("balance"); await this.va(v, 1150, sort); }
  protected override range() { super.range(); this.mantes?.dispose?.(); }
}
export type { Object3D, Quaternion };
