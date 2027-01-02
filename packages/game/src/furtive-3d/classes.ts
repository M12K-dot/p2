import type { ClassesView } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, Mesh, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../furtive/types";
import { Ressort, doux, droit, entre, sort } from "../trois-d/anime";
import { monteLieu } from "../trois-d/lieu";
import { fusionne, type Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Options3D, Phase, Place } from "../trois-d/types";
import type { Eleve } from "./agent";
import { ClasseScene, TEINTES as T } from "./base";
import { COUR, REFLETS_COUR } from "./cour";
import type { DitFurtif } from "./types";

const Z = [2.2, -5.4] as const, CAMP = ["#d0220e", "#0c8a6c"] as const, ENCRE = CAMP.map((c) => new Color(c)), FIL = V(0, 4.42, -1.6);
/** Centre de chaque pièce de la barricade, pour la faire sauter. */
const PIECES = [[-1.62, 0.36], [-0.54, 0.36], [0.56, 0.36], [1.66, 0.36], [-2.35, 0.3], [0.06, 0.98], [-1.12, 1.14], [1.85, 0.98], [-1.86, 0.9], [1.02, 1]] as const;
/** L'ordre où elles sautent : le haut d'abord. */
const CHUTE = [9, 8, 7, 6, 5, 4, 3, 0, 2, 1];
type Mur = { g: Group; mesh: Mesh; n: number; mat: MeshStandardMaterial; x: Ressort; perte: number };
const HABITS = [["#c9230f", "#f5d9a0"], ["#0b7f63", "#f5b400"]] as const;
const GESTES: Record<string, Posture> = {
  guette: (o, { t, phase }) => { o.acc = 0.4; o.tangue = 0.2; o.suit = 0.5; o.mg.set(-0.18, 0.3, 0.34); o.md.set(0.2, 0.28 + Math.sin(t * 3 + phase) * 0.01, 0.3); },
  arme2: (o, { q }) => { const k = Math.min(1, q / 0.18); o.acc = 0.15; o.suit = 0.7; o.lacet = 0.55 * k; o.tangue = -0.12 * k; o.mg.set(-0.12, 0.44, 0.38); o.md.set(0.3, 0.3 + k * 0.48, 0.1 - k * 0.36); },
  jet: (o, { q }) => { const k = Math.min(1, q / 0.13); o.acc = 0.1; o.suit = 0.7; o.lacet = 0.55 - k; o.tangue = -0.12 + k * 0.42; o.mg.set(-0.22, 0.2, 0.16); o.md.set(0.24 - k * 0.14, 0.78 - k * 0.34, -0.26 + k * 0.76); },
  pare: (o) => { o.acc = 0.35; o.suit = 0.4; o.tangue = 0.05; o.mg.set(-0.02, 0.46, 0.27); o.md.set(0.05, 0.6, 0.27); },
};

/**
 * Classe contre classe. Dans la cour, au crépuscule, deux barricades de pupitres et une bataille de ballons d'encre.
 * Un coup de doigt vers l'autre mur : le ballon part. Vers le sien : les parapluies s'ouvrent et renvoient ce qui
 * tombe. Raté : le ballon se dégonfle dans la main.
 */
export class ClassesScene extends ClasseScene {
  protected override gestesFin = ["rangee"];
  private murs: Mur[] = []; private fanions: { m: Mesh; camp: number | null | undefined; tour: number }[] = []; private papier: MeshStandardMaterial[]; private balle: Mesh; private para = new Map<number, { g: Group; k: number; but: number }>(); private joue = false; private tailles: number[]; private pieces: Mesh[] = [];
  constructor(r: Rendu, private packs: { salle: Pieces; jeu: Pieces; eleves: Pieces }, m: SceneModel, o: Options3D<SoundName, DitFurtif>) {
    super(r, packs.eleves, m, o, REFLETS_COUR, 0x3a2848, 0.9); this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, COUR); this.s.background = new Color(0x3a2444); const P = packs.jeu.geo; this.tailles = PIECES.map((_, k) => P[`mur-${k}`]!.index!.count);
    for (const t of [0, 1]) { const g = new Group(), ordre = [...CHUTE].reverse(), geo = this.tient(fusionne(ordre.map((k) => P[`mur-${k}`]!))), mat = this.teintee(CAMP[t]!, t ? "#0a5f4c" : "#f0e2c4"), mesh = this.piece(geo, mat, { mobile: false }); g.add(mesh); this.s.add(g); this.murs.push({ g, mesh, n: 10, mat, x: new Ressort(0, 150, 9), perte: 0 }); }
    this.papier = [this.teintee(CAMP[0]), this.teintee(CAMP[1]), this.teintee("#efe6cf")]; const n = this.w.rounds; for (let i = 0; i < n; i++) { const x = this.piece(P.fanion!, this.papier[2]!, { ombre: false, reflet: false }), q = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; x.position.set(q * 2.05, FIL.y + q * q * 0.16 - 0.02, FIL.z); x.scale.setScalar(Math.min(1.05, 4 / n)); this.s.add(x); this.fanions.push({ m: x, camp: undefined, tour: 0 }); }
    this.balle = this.ballon(0); this.balle.visible = false; r.grade = { exposition: 1.12, contraste: 1.07, saturation: 1.16, ombres: [0.016, 0, 0.04], lumieres: [1.04, 1, 0.95], vignette: 0.36, halo: 0.45, grain: 0.02 }; this.pose(); this.coupe();
  }
  private get w() { return this.m.world as ClassesView; }
  /** Mon camp ; un spectateur regarde depuis le premier. */
  private get nous() { return this.m.me === null ? 0 : this.m.seats[this.m.me]!.team; }
  /** 0 : notre mur, devant la caméra ; 1 : celui d'en face. */
  private cote(t: number) { return t === this.nous ? 0 : 1; }
  private ballon(t: number, e = 1) { const b = this.piece(this.packs.jeu.geo.ballon!, this.murs[t]!.mat, { reflet: false, ombre: false }); b.scale.setScalar(e); this.s.add(b); return b; }

  protected pose() {
    const w = this.w; for (const t of [0, 1]) { const M = this.murs[t]!, c = this.cote(t); M.g.position.set(0, 0, Z[c]!); M.g.rotation.y = c ? 0 : Math.PI; M.perte = 0; this.reste(t, w.sides[t]!.wall); }
    w.flags.forEach((f, i) => { const x = this.fanions[i]; if (!x) return; const fait = i < w.round - 1 || f.side !== null; x.camp = fait ? f.side : undefined; x.m.material = this.papier[f.side ?? 2]!; x.m.visible = true; });
    for (const c of [0, 1]) { const t = c ? 1 - this.nous : this.nous, max = c ? Math.ceil((this.r.r.agents - 1) / 2) : Math.ceil(this.r.r.agents / 2), L = this.large, rang = c ? [0.55, -0.7, 1.75, -1.85] : L ? [-0.5, 1.2, -1.9, 2.5] : [-0.32, 1.25, -1.45, 2.1];
      this.montres(max, (i) => this.m.seats[i]!.team === t).forEach((x, k) => { const a = this.eleve(x.i, GESTES, HABITS[t]); a.g.position.set(rang[k]!, 0, c ? Z[1] - 0.95 - (k % 2) * 0.15 : Z[0] + (x.me ? 1.35 : 1.0)); a.g.rotation.y = c ? 0 : Math.PI; a.vise.set(rang[k]! * 0.5, 1.1, c ? Z[0] : Z[1]); if (a.posture !== "joie" && a.posture !== "triste") a.passe("guette"); this.ouvre(x.i, 0); }); }
  }
  /** Montre ce qui tient encore du mur : une pièce par dixième. */
  private reste(t: number, pv: number) { const M = this.murs[t]!, n = pv <= 0 ? 0 : Math.max(1, Math.ceil((pv / this.w.wallMax) * 10 - 1e-6)); M.n = n; let c = 0; for (const k of [...CHUTE].reverse().slice(0, n)) c += this.tailles[k]!; M.mesh.geometry.setDrawRange(0, c); M.mesh.visible = n > 0; return n; }
  private ouvre(i: number, but: number) { let p = this.para.get(i); if (!p) { if (!but) return; const a = this.gens.get(i); if (!a) return; const g = new Group(), t = this.m.seats[i]!.team, q = this.piece(this.packs.jeu.geo.parapluie!, this.murs[t]!.mat); q.position.y = 0.42; g.add(q); this.s.add(g); p = { g, k: 0, but }; this.para.set(i, p); } p.but = but; }

  // ───── page ─────
  private seul(i: number) { const o = this.w.only; return o === null || (o === "attaque") === (i === 0); }
  places(): Place[] { const t = 1 - this.nous; return [this.placeDe(V(0, 0.85, Z[1] + 0.3), 0.85, this.seul(0) && this.murs[t]!.n > 0), this.placeDe(V(this.large ? 0.9 : 0.62, 0.72, Z[0] + 0.1), 0.42, this.seul(1))]; }
  protected override choisi(pick: unknown) { const a = (pick as { act?: string } | null)?.act; return a === "attaque" ? 0 : a === "protege" ? 1 : null; }
  protected override change(p: Phase) { const a = this.moi; if (!a || this.joue) return; if (p === "choix" || p === "attente") { if (this.accroche === null) a.passe("guette"); } }
  protected vueDe(): Camera {
    const L = this.large, me = this.moi?.g.position ?? V(0, 0, 3.5), at = this.accroche;
    if (this.ph === "fin") return this.gagne ? this.autour() : { p: V(-1.8 + Math.sin(this.t * 0.2) * 0.4, 1.9, 6.4), c: V(0.4, 1.2, -3), f: this.champ(1.5, 1.8, 6) };
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return at === 1 ? { p: V(me.x + 1.9, 1.7, me.z + 2.1), c: V(me.x + 0.05, 0.95, Z[0] + 0.5), f: this.champ(0.9, 0.95, 2.6) } : { p: V(me.x + 0.75, 1.75, me.z + 1.9), c: V(0.1, 1.25, Z[1]), f: this.champ(1.5, 1.6, 5.6) };
    if (this.viseur) { const k = this.viseur.force; return { p: V(me.x + 0.5, 1.95 - k * 0.1, me.z + 2.9 - k * 0.3), c: V(0, at === 1 ? 1.1 : 1.35, at === 1 ? 0 : Z[1]), f: this.champ(1.9, 2.3, 7.5) * (1 - k * 0.06) }; }
    return { p: V(0.25, L ? 2.9 : 2.75, L ? 8.6 : 8.3), c: V(0, L ? 0.75 : 1.55, -3), f: this.champ(2.25, L ? 2.75 : 2.9, 9.9) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const L = this.lieu; L.lampe.intensity = L.plan.force * this.gain; L.teinte.setRGB(1.35, 1.25, 1.35); this.c.lueur.value = 0.92 + 0.08 * Math.sin(t * 2.3); this.c.r0c.value.setRGB(0.75, 0.42, 0.75); this.c.r1c.value.setRGB(1.2, 0.5, 0.2); this.c.lisere.value.setRGB(0.7, 0.35, 0.4).multiplyScalar(0.4);
    for (const M of this.murs) M.mesh.rotation.x = M.x.avance(dt); this.fanions.forEach((f, i) => { const now = i === this.w.round - 1 && this.ph !== "fin"; f.tour *= Math.exp(-dt * 5); f.m.rotation.set(Math.sin(t * 1.7 + i) * 0.09, f.tour * 12, Math.sin(t * 1.1 + i * 2) * 0.04); f.m.position.y = FIL.y - 0.02 + (this.fanions.length > 1 ? ((i / (this.fanions.length - 1)) * 2 - 1) ** 2 * 0.16 : 0) + (now ? Math.abs(Math.sin(t * 2.4)) * 0.07 : 0); });
    const me = this.moi, at = this.accroche; if (me && !this.joue && this.ph !== "recit" && this.ph !== "fin") { me.passe(at === 0 ? "arme2" : at === 1 ? "pare" : "guette"); this.ouvre(me.i, at === 1 ? (this.ph === "question" ? 1 : this.viseur ? this.viseur.force : 0.55) : 0); }
    const choix = new Map(this.m.picks.map((q) => [q.seat, this.choisi(q.choice)])); if (this.ph !== "recit" && this.ph !== "fin") for (const [i, a] of this.gens) if (a !== me && choix.has(i)) { a.passe(choix.get(i) === 1 ? "pare" : "arme2"); this.ouvre(i, choix.get(i) === 1 ? 0.6 : 0); }
    this.bougeGens(dt, t); if (me && !this.joue) { const tient = me.posture === "arme2"; this.balle.visible = tient; if (tient) { this.balle.material = this.murs[this.nous]!.mat; me.mains[1].getWorldPosition(this.balle.position); const f = this.viseur?.force ?? 0.3; this.balle.position.y += 0.13; this.balle.scale.set(1 + Math.sin(t * 9) * 0.05, 1 + Math.sin(t * 9 + 2) * 0.05 + f * 0.06, 1); } }
    for (const [i, p] of this.para) { const a = this.gens.get(i)!; p.k += (p.but - p.k) * (1 - Math.exp(-dt * 9)); p.g.visible = p.k > 0.02; if (!p.g.visible) continue; a.mains[1].getWorldPosition(p.g.position); const c = this.cote(this.m.seats[i]!.team); p.g.position.y += 0.12; p.g.rotation.set((c ? 1 : -1) * (0.62 + Math.sin(t * 1.9 + i) * 0.03), 0, 0); const q = p.g.children[0]!; q.scale.set(0.16 + p.k * 0.84, 1 + (1 - p.k) * 0.5, 0.16 + p.k * 0.84); }
  }

  // ───── récit ─────
  protected override apres() { this.joue = false; for (const q of this.pieces) this.s.remove(q); this.pieces = []; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const me = this.m.me, nous = this.nous, w = next.world as ClassesView, mien = ev.find((e) => e.s === me && ["assaut", "bouclier", "rate"].includes(e.k)), jets = ev.filter((e) => e.k === "assaut"), pare = ev.filter((e) => e.k === "bouclier"); this.joue = true; this.conduit();
    for (const e of ev) if (e.k === "synchro") { this.o.sound("indice"); this.onde(V(0, 0.06, Z[this.cote(e.t!)]! + (this.cote(e.t!) ? -0.9 : 1)), T.or, 6, 0.9); this.dis("synchro", V(0, 1.9, Z[this.cote(e.t!)]!), undefined, e.t); await this.an.attend(420, true); }
    for (const e of pare) { this.ouvre(e.s!, 1); this.gens.get(e.s!)?.passe("pare"); } if (pare.length) this.o.sound("abri"); for (const e of ev) if (e.k === "rate" && e.s !== me) { this.gens.get(e.s!)?.passe("rate"); this.ouvre(e.s!, 0); }
    if (ev.some((e) => e.k === "retenue")) this.dis("tenu", V(0, 1.9, Z[0]));
    if (mien?.k === "rate") await this.monRate(); else if (mien?.k === "assaut") await this.monJet(pare.some((e) => e.t !== nous)); else if (mien) await this.maGarde(jets.some((e) => e.t !== nous));
    // tous les autres lancent ensemble ; ce qui tombe sur des parapluies ouverts glisse dessus
    const autres = jets.filter((e) => e.s !== me); if (autres.length) { void this.va(this.ensemble(), 420); await Promise.all(autres.slice(0, 16).map(async (e, i) => { await this.an.attend(40 + (i % 8) * 130); await this.jetDe(e.s!, e.t!, pare.some((p) => p.t !== e.t)); })); }
    for (const e of ev) if (e.k === "renvoi") await this.renvoi(e.t!, e.n!);
    const murs = ev.filter((e) => e.k === "mur"); if (murs.length) { void this.va(this.ensemble(), 300); await Promise.all(murs.map((e) => this.perd(e.t!, e.n!))); }
    const d = ev.find((e) => e.k === "drapeau"), i = this.w.round - 1; if (d) await this.plante(i, d.t!); else if (ev.some((e) => e.k === "drapeau-nul")) await this.plante(i, null);
    for (const p of this.para.values()) p.but = 0; const fin = w.sides.some((x) => x.wall === 0) || (w.round === this.w.round && !next.can); if (fin) { const [a, b] = w.sides as [{ wall: number; flags: number }, { wall: number; flags: number }], k = (a.wall === 0 || b.wall === 0 ? Math.sign(a.wall - b.wall) : 0) || Math.sign(a.flags - b.flags) || Math.sign(a.wall - b.wall); await this.finit(k === 0 ? null : k > 0 ? 0 : 1); return; } for (const a of this.gens.values()) a.passe("guette"); this.libre = false; await this.an.attend(160);
  }
  private ensemble(): Partial<Camera> { return { p: V(0.9, 3.1, 7.9), c: V(0, 1.1, -2.2), f: this.champ(2.3, 2.5, 9.6) }; }
  /** Un point du mur, ou du parapluie ouvert qui le couvre. */
  private but(t: number, pare: boolean) { const c = this.cote(t), s = c ? 1 : -1; return pare ? V(this.rnd(-1, 1), 1.55 + this.rnd(0, 0.3), Z[c]! - s * 0.5) : V(this.rnd(-1.5, 1.5), this.rnd(0.35, 0.95), Z[c]! + s * 0.22); }
  private async monJet(pare: boolean) {
    const a = this.moi!, t = 1 - this.nous, but = this.but(t, pare); but.x *= 0.45; const b = this.balle; this.accroche = 0; a.vise.copy(but); a.passe("arme2"); b.visible = true; const suit = () => { a.mains[1].getWorldPosition(b.position); b.position.y += 0.13; }; await this.an.joue(280, suit, droit, true); a.passe("jet"); await this.an.joue(90, suit, droit, true);
    this.o.sound("tir"); const f = lance(b.position.clone(), but, 1.5), c0 = { p: this.cur.p.clone(), c: this.cur.c.clone(), f: this.cur.f }, q = V(), d = V(); let vu = false;
    await this.an.joue(760, (k) => { f(k, b.position); b.rotation.set(k * 9, k * 3, 0); const s = 1 + Math.sin(k * 40) * 0.12; b.scale.set(s, 2 - s, s); if (k > 0.74 && !vu) { vu = true; this.an.ralentit(0.22, 430); this.o.sound("lent"); } if (!this.libre) return; f(Math.max(0, k - 0.16), d); q.copy(d).add(V(0.42, 0.3, 1.15)); const e = doux(Math.min(1, k * 1.7)); this.cur.p.lerpVectors(c0.p, q, e); this.cur.c.lerpVectors(c0.c, but, e); this.cur.f = MathUtils.lerp(c0.f, this.large ? 42 : 56, e); }, droit);
    b.visible = false; this.eclabousse(but, this.nous, t, pare, true); await this.an.attend(680, true);
  }
  /** Raté : le ballon se vide en sifflant et pend au bout des doigts. Rien ne part. */
  private async monRate() {
    const a = this.moi!, b = this.balle, garde = this.accroche === 1; this.o.sound("rate"); a.passe("rate"); this.dis("rate", this.tete(a.i)); if (garde) { const p = this.para.get(a.i); if (p) p.but = 0.12; } void this.va({ p: V(a.g.position.x + 0.6, 1.72, a.g.position.z - 1.35), c: V(a.g.position.x + 0.08, 1.12, a.g.position.z), f: this.large ? 52 : 62 }, 700); b.visible = !garde; b.material = this.murs[this.nous]!.mat; this.o.sound("vapeur");
    await this.an.joue(1000, (k) => { a.mains[1].getWorldPosition(b.position); const s = Math.max(0.3, 1 - k * 1.1); b.scale.set(s, s * 1.2, s); b.position.x += Math.sin(k * 60) * 0.1 * (1 - k); b.position.y += 0.08 + Math.sin(k * 47) * 0.06 * (1 - k); b.rotation.z = Math.sin(k * 30) * 1.2 * (1 - k); if (this.rnd() > 0.72 && !garde) this.jette({ p: b.position.clone(), v: V(this.rnd(-0.4, 0.4), 0.2, 0), vie: 0.5, taille: 0.04, c: ENCRE[this.nous]!, sorte: 1, poids: 0.9 }); }, droit, true); b.visible = false;
  }
  /** Ma garde : on passe sous le parapluie, les ballons s'y écrasent et coulent. */
  private async maGarde(attaque: boolean) {
    const a = this.moi!; this.accroche = 1; a.passe("pare"); this.ouvre(a.i, 1); this.o.sound("abri"); this.dis("garde", this.tete(a.i, 2.1)); await this.va({ p: V(a.g.position.x + 1.6, 1.25, a.g.position.z + 1.2), c: V(a.g.position.x + 0.05, 1.35, a.g.position.z - 0.6), f: this.large ? 46 : 60 }, 420); if (attaque) for (let i = 0; i < 3; i++) { const p = this.para.get(a.i)!.g.position.clone().add(V(this.rnd(-0.35, 0.35), 0.62, -0.5)), b = this.ballon(1 - this.nous), f = lance(V(this.rnd(-1.5, 1.5), 1.6, Z[1]), p, 2); await this.an.joue(300, (k) => f(k, b.position), droit); this.s.remove(b); this.eclabousse(p, 1 - this.nous, this.nous, true, i === 0); await this.an.attend(110, true); } else await this.an.attend(420, true);
  }
  private async jetDe(i: number, t: number, pare: boolean) {
    const a = this.gens.get(i), autre = 1 - t, but = this.but(autre, pare), c = this.cote(t); if (a) { a.vise.copy(but); a.passe("arme2"); await this.an.attend(170); a.passe("jet"); await this.an.attend(60); } const de = a ? a.mains[1].getWorldPosition(V()) : V(this.rnd(-2.6, 2.6), 1.3, Z[c]! + (c ? -1.4 : 2.4)), b = this.ballon(t), f = lance(de, but, 1.7); this.o.sound("tir"); await this.an.joue(520, (k) => { f(k, b.position); b.rotation.x = k * 8; }, droit); this.s.remove(b); this.eclabousse(but, t, autre, pare, false); if (a) a.passe("guette");
  }
  /** L'encre éclate : gerbe, coulures, tache sur ce qu'elle touche. */
  private eclabousse(p: Vector3, camp: number, sur: number, pare: boolean, moi: boolean) {
    const c = ENCRE[camp]!, s = this.cote(sur) ? 1 : -1, clair = c.clone().multiplyScalar(1.3); this.eclats(p, moi ? 46 : 16, moi ? 5.2 : 3.6, c, 1); for (let i = 0; i < (moi ? 16 : 5); i++) this.jette({ p: p.clone(), v: V(this.rnd(-2.2, 2.2), this.rnd(-0.6, 2.6), s * this.rnd(0.3, 2.2)), vie: this.rnd(0.35, 0.8), taille: this.rnd(0.12, moi ? 0.34 : 0.22), c, sorte: 1, poids: 0.9, frein: 1.2 }); this.eclats(p, moi ? 16 : 5, moi ? 3.4 : 2.2, clair, 1); this.jette({ p: p.clone().add(V(0, 0, s * 0.1)), v: V(), vie: 0.22, taille: moi ? 0.5 : 0.3, c: clair, sorte: 5, grandit: 1.5 }); this.o.sound(moi ? "choc" : "tache"); this.secoue(moi ? 0.5 : 0.12); if (moi) this.frappe(p, 0.9);
    if (pare) { this.jette({ p: p.clone(), v: V(this.rnd(-0.5, 0.5), 1.5, s * 1.2), vie: 0.7, taille: 0.1, c, sorte: 1, poids: 0.9 }); return; } const M = this.murs[sur]!; if (!M.mesh.visible) return; M.x.v -= moi ? 0.5 : 0.2; M.g.updateWorldMatrix(true, false); const l = M.g.worldToLocal(p.clone()); l.z = (l.y < 0.68 ? 0.235 : 0.125) + this.rnd(0, 0.012); this.taches.pose(M.g, l, V(0, 0, 1), moi ? 0.55 : this.rnd(0.26, 0.38), c, this.rnd()); const g = V(p.x + this.rnd(-0.3, 0.3), 0.012 + this.rnd(0, 0.006), Z[this.cote(sur)]! + s * this.rnd(0.5, 1.1)); this.taches.pose(this.s, g, V(0, 1, 0), this.rnd(0.18, 0.36), c, this.rnd());
  }
  /** Les parapluies se détendent d'un coup : l'encre repart d'où elle vient. */
  private async renvoi(t: number, n: number) { const c = this.cote(t), s = c ? 1 : -1, l = [...this.para].filter(([i]) => this.m.seats[i]!.team === t); this.dis("renvoi", V(0, 2.3, Z[c]!), n, t); this.o.sound("ressort"); void this.va(this.ensemble(), 260); for (const [, p] of l) p.k = 1.25; await Promise.all([0, 1, 2].map(async (i) => { await this.an.attend(i * 90); const b = this.ballon(1 - t, 0.9), but = this.but(1 - t, false), f = lance(V(this.rnd(-0.8, 0.8), 1.8, Z[c]! + s * 0.4), but, 2.2); await this.an.joue(520, (k) => { f(k, b.position); b.rotation.x = k * 9; }, droit); this.s.remove(b); this.eclabousse(but, 1 - t, 1 - t, false, false); })); await this.an.attend(150, true); }
  /** Le mur perd des points : il s'ébranle, et les pièces du dessus sautent. */
  private async perd(t: number, n: number) {
    const M = this.murs[t]!, c = this.cote(t), s = c ? 1 : -1, avant = M.n, pv = Math.max(0, this.w.sides[t]!.wall - n), ap = this.reste(t, pv); M.x.v -= 1.2; this.o.sound("metal"); this.secoue(0.4); this.dis(c ? "mien" : "degats", V(0, 1.75, Z[c]! + s * 0.3), n); const P = this.packs.jeu.geo;
    for (let k = avant - 1; k >= ap; k--) { const id = [...CHUTE].reverse()[k]!, [x, y] = PIECES[id]!, o = new Group(), q = this.piece(P[`mur-${id}`] as BufferGeometry, M.mat); q.position.set(-x, -y, 0); o.add(q); o.position.set(c ? x : -x, y, Z[c]!); o.rotation.y = c ? 0 : Math.PI; this.s.add(o); this.lache(o, V(this.rnd(-1.6, 1.6), this.rnd(2.4, 3.6), s * this.rnd(0.8, 2)), V(this.rnd(-5, 5), this.rnd(-4, 4), this.rnd(-5, 5)), { r: 0.22, vie: 2.2 }); this.bouffee(o.position, 3, T.fumee, 0.7); this.o.sound("brise"); await this.an.attend(70); }
    if (pv === 0) { this.an.ralentit(0.25, 700); this.o.sound("explosion"); this.secoue(0.9); this.bouffee(V(0, 0.7, Z[c]!), 12, T.fumee, 1.4); } await this.an.attend(520, true);
  }
  /** Le fanion de la manche tourne et prend la couleur du camp qui a le mieux répondu. */
  private async plante(i: number, camp: number | null) { const f = this.fanions[i]; if (!f) return; const p = f.m.position; await this.va({ p: V(p.x * 0.6, 3.4, 3.4), c: V(p.x * 0.9, 3.9, FIL.z), f: this.champ(0.95, 1.1, 5) }, 480); f.tour = 1; this.o.sound("papier"); await this.an.attend(200, true); f.camp = camp; f.m.material = this.papier[camp ?? 2]!; this.lumiere(p.clone().add(V(0, -0.3, 0.3)), 10, camp === null ? T.or : ENCRE[camp]!); this.o.sound(camp === this.nous ? "cloche" : "verrou"); this.dis("fanion", p.clone().add(V(0, -0.95, 0)), undefined, camp ?? -1); await this.an.attend(780, true); }
  private async finit(k: number | null) { const nous = this.nous, moi = this.m.me === null || k === nous; for (const [i, a] of this.gens) a.passe(k === null ? "applaudit" : this.m.seats[i]!.team === k ? "rangee" : "triste"); this.balle.visible = false; for (const p of this.para.values()) p.g.visible = false; this.para.clear(); if (k !== null && moi) { this.murs[nous]!.g.visible = false; await this.fete(undefined, -1, 4.2); return; } this.o.sound(k === null ? "cloche" : "defaite"); await this.va({ p: V(-1.8, 1.9, 6.4), c: V(0.4, 1.2, -3), f: this.champ(1.5, 1.8, 6) }, 1400); this.ph = "fin"; }
  protected override async arrive() { const a = this.ph; this.ph = "choix"; const v = this.vueDe(); this.ph = a; await this.plan({ p: V(1.6, 5.4, -3.2), c: V(0.4, 5.6, -11), f: this.large ? 46 : 62 }, { p: V(0.2, 1.3, -7.9), c: V(0, 1.1, Z[1]) }, 1400, entre); this.o.sound("cloche"); await this.plan({ p: V(-3, 1.1, -1.6), c: V(0, 1.1, -5), f: this.large ? 46 : 62 }, v, 1250, sort); }
}
export type { Eleve };
