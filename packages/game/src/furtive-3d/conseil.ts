import type { ElitesView } from "@p2/pedagogy/client";
import { AdditiveBlending, CircleGeometry, Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from "three";
import type { AgentLook } from "../furtive/agents";
import type { SceneEvent, SceneModel, SoundName } from "../furtive/types";
import { doux, droit, entre, sort } from "../trois-d/anime";
import { monteLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture, Tenue } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Options3D, Place, Visee } from "../trois-d/types";
import { Eleve } from "./agent";
import { ClasseScene, PAPIERS, TEINTES as T } from "./base";
import { Trainee } from "./trainee";
import { BOUGIES, PISTE_X, REFLETS_TRIBUNAL, SIEGE, TRIBUNAL, TRIBUNE } from "./tribunal";
import type { DitFurtif } from "./types";

const OR = new Color(1.7, 1, 0.34), ROUGE = new Color(1.5, 0.2, 0.12), BLEU = new Color(0.4, 0.8, 1.5), ENCRE = new Color(0.05, 0.02, 0.1), SOMBRE_ENCRE = new Color(0.5, 0.14, 0.8);
/** Force, finesse, patience : dans l'ordre des points que la page nomme. */
const BOTTES = ["force", "finesse", "patience"] as const;
type Code = "basalte" | "rafale" | "miroir" | "ortie" | "doyenne"; const CODES: Code[] = ["basalte", "rafale", "miroir", "ortie", "doyenne"];
/** Les cinq du conseil : allure, habit, taille, longueur de l'arme. */
const JURY: Record<Code, { look: AgentLook; habit: readonly [string, string]; taille: number; arme: number; c: Color }> = {
  basalte: { look: { hair: 7, hairColor: 0, skin: 3, eyes: 3, mark: 0, outfit: 0 }, habit: ["#4c5158", "#c9a24a"], taille: 1.17, arme: 0.72, c: new Color(1, 0.8, 0.4) }, rafale: { look: { hair: 3, hairColor: 4, skin: 2, eyes: 0, mark: 0, outfit: 0 }, habit: ["#2f6fc0", "#f3ead6"], taille: 0.97, arme: 0.69, c: new Color(0.4, 0.9, 1.7) },
  miroir: { look: { hair: 6, hairColor: 1, skin: 0, eyes: 0, mark: 0, outfit: 0 }, habit: ["#6a3f7c", "#dfe6ee"], taille: 1, arme: 0.86, c: new Color(1, 1, 1.4) }, ortie: { look: { hair: 7, hairColor: 5, skin: 1, eyes: 1, mark: 0, outfit: 0 }, habit: ["#3d6b2e", "#d8e06a"], taille: 1, arme: 0.84, c: new Color(0.7, 1.4, 0.3) }, doyenne: { look: { hair: 7, hairColor: 1, skin: 1, eyes: 0, mark: 0, outfit: 0 }, habit: ["#2a2233", "#c9250f"], taille: 1.06, arme: 0.72, c: new Color(1.7, 0.35, 0.2) },
};
const q0 = (a: number, b: number, x: number) => MathUtils.clamp((x - a) / (b - a), 0, 1);
/** Les postures d'un duel vu de profil. `s` : la main armée, du côté de la caméra ; le buste s'ouvre vers nous. */
function escrime(s: -1 | 1): Record<string, Posture> {
  const A = new Vector3(0, 1, 0), M = s < 0 ? "mg" : "md", N = s < 0 ? "md" : "mg", X = s < 0 ? "ag" : "ad";
  /** Main armée, axe de la lame, main libre : donnés dans le plan du duel, puis tournés avec le buste. */
  const tient = (o: Tenue, m: [number, number, number], ax: [number, number, number], n: [number, number, number] = [-0.28, 0.42, -0.24], ouvre = 0.42) => { o.lacet = s * ouvre; o.suit = 0; o.coudes = 0.6; o[M].set(s * m[0], m[1], m[2]).applyAxisAngle(A, -o.lacet); o[X].set(s * ax[0], ax[1], ax[2]).applyAxisAngle(A, -o.lacet); o[N].set(s * n[0], n[1], n[2]); };
  const pieds = (o: Tenue, av: number, ar: number) => { const a = V(-0.1, 0.11, av), b = V(0.1, 0.11, -ar); o.pieds = s < 0 ? [a, b] : [V(-0.1, 0.11, -ar), V(0.1, 0.11, av)]; };
  return {
    attend: (o, { t, phase }) => { o.acc = 0.2 + Math.sin(t * 3.4 + phase) * 0.035; o.tangue = 0.06; pieds(o, 0.27, 0.25); tient(o, [0.14, 0.4 + Math.sin(t * 3.4 + phase) * 0.015, 0.4], [0, 0.5, 0.87]); },
    haute: (o, { t }) => { o.acc = 0.26; o.tangue = -0.12; pieds(o, 0.3, 0.28); tient(o, [0.14, 0.86, -0.06 + Math.sin(t * 24) * 0.006], [0, 0.72, -0.7], [-0.16, 0.66, 0.2]); },
    taille: (o, { q }) => { const k = q0(0, 0.17, q); o.vif = true; o.acc = 0.1 + k * 0.45; o.tangue = -0.2 + k * 0.65; pieds(o, 0.42, 0.36); tient(o, [0.1, 0.86 - k * 0.62, -0.06 + k * 0.52], [0, 0.72 - k * 1.1, -0.7 + k * 1.6], [-0.3, 0.3 + k * 0.3, -0.2]); },
    pointe: (o, { t }) => { o.acc = 0.34; o.tangue = 0.1; pieds(o, 0.3, 0.32); tient(o, [0.14, 0.42, 0.12 + Math.sin(t * 22) * 0.005], [0, 0.06, 1], [-0.3, 0.62, -0.2]); },
    fente: (o, { q }) => { const k = q0(0, 0.09, q); o.vif = true; o.acc = 0.34 + k * 0.2; o.tangue = 0.1 + k * 0.3; pieds(o, 0.3 + k * 0.3, 0.32 + k * 0.28); tient(o, [0.1, 0.42, 0.12 + k * 0.41], [0, 0.04, 1], [-0.34, 0.5 - k * 0.2, -0.3]); },
    pare: (o, { t }) => { o.acc = 0.28; o.tangue = -0.05; pieds(o, 0.2, 0.34); tient(o, [0.06, 0.34 + Math.sin(t * 2.4) * 0.01, 0.38], [-0.28, 0.95, 0.12], [-0.02, 0.5, 0.33], 0.3); },
    cercle: (o, { q }) => { const a = q * 11; o.acc = 0.24; pieds(o, 0.24, 0.3); tient(o, [0.1 + Math.cos(a) * 0.1, 0.44 + Math.sin(a) * 0.12, 0.46], [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.8]); },
    volte: (o, { q }) => { const k = q0(0, 0.2, q); o.vif = true; o.acc = 0.3 - k * 0.1; o.tangue = 0.1; pieds(o, 0.3, 0.3); tient(o, [0.26 - k * 0.2, 0.5 - k * 0.12, 0.3 + k * 0.16], [0.9 - k * 1.1, 0.2, 0.3 + k * 0.6], [-0.32, 0.56, -0.16]); },
    charge: (o, { t }) => { o.acc = 0.5; o.tangue = 0.3; pieds(o, 0.3, 0.46); tient(o, [0.24, 0.42, -0.2 + Math.sin(t * 30) * 0.008], [0, 0.18, 1], [-0.12, 0.34, 0.42], 0.55); o.tete = [-0.2, 0, 0]; },
    garde: (o, { t, phase }) => { o.acc = 0.26 + Math.sin(t * 1.8 + phase) * 0.02; pieds(o, 0.22, 0.28); tient(o, [0.02, 0.36, 0.4], [-0.2, 1, 0.06], [-0.1, 0.5, 0.36], 0.25); },
    souffle: (o, { t }) => { const k = Math.sin(t * 5); o.acc = 0.22 + k * 0.03; o.tangue = 0.42 + k * 0.04; pieds(o, 0.18, 0.2); tient(o, [0.2, 0.2, 0.34], [0.05, -0.9, 0.35], [-0.16, 0.02, 0.24], 0.3); o.tete = [0.1 + k * 0.05, 0, 0]; },
    cachee: (o, { t, phase }) => { const k = Math.sin(t * 1.6 + phase); o.acc = 0.16; o.roulis = k * 0.05; pieds(o, 0.16, 0.2); tient(o, [0.14, 0.12, -0.24], [0.2, 1, -0.3], [0.02, 0.36, 0.3], -0.1); o.tete = [0.12, k * 0.12, 0]; },
    touche: (o, { q }) => { const k = Math.exp(-q * 2.6); o.acc = 0.16 + k * 0.1; o.tangue = -0.5 * k; pieds(o, 0.2, 0.24 + k * 0.2); tient(o, [0.3, 0.3 + k * 0.4, 0.2 - k * 0.2], [0.5 * k, 0.9, 0.5 - k], [-0.34, 0.3 + k * 0.4, 0.1]); o.tete = [-0.3 * k, 0, 0]; },
    salue: (o, { q }) => { const k = q0(0.45, 0.8, q); o.acc = 0; o.tangue = k * 0.28; tient(o, [0.06 + k * 0.28, 0.46 - k * 0.3, 0.26], [k * 0.9, 1 - k * 1.5, 0.05 + k * 0.3], [-0.2, 0.06, 0.06], 0.25); o.tete = [k * 0.3, 0, 0]; },
    gicle: (o, { q }) => { o.acc = 0.1; o.tangue = -0.12 * Math.exp(-q * 2); tient(o, [0.1, 0.36, 0.34], [0, 0.9, -0.5], [-0.2, 0.42, 0.3]); o.tete = [-0.1, Math.sin(q * 15) * 0.25 * Math.exp(-q * 2), 0]; },
    brandit: (o, { q, phase }) => { o.vif = true; o.saut = Math.abs(Math.sin(q * 4.6 + phase)) * 0.1; tient(o, [0.2, 0.9, 0.06], [0.05, 1, 0.1], [-0.28, 0.72 + Math.sin(q * 9) * 0.05, 0.1], 0.1); o.tete = [-0.2, 0, 0]; },
    bond: (o, { q }) => { const k = Math.min(1, q * 2.6); o.vif = true; o.acc = 0.1; o.tangue = -0.15 + k * 0.2; tient(o, [0.14, 0.9, -0.06], [0, 0.72, -0.7], [-0.24, 0.7, 0.24]); o.pieds = [V(-0.12, 0.34, 0.2), V(0.12, 0.28, -0.28)]; },
    juge: (o, { t, phase }) => { o.acc = 0.92; o.mg.set(-0.16, 0.26, 0.38); o.md.set(0.16, 0.26, 0.38); o.tangue = 0.1; o.pieds = [V(-0.12, 0.11, 0.36), V(0.12, 0.11, 0.36)]; o.tete = [0, Math.sin(t * 0.6 + phase) * 0.2, 0]; },
    conquis: (o, { q }) => { const k = Math.abs(Math.sin(q * 7)) * 0.07; o.acc = 0.92; o.mg.set(-0.03 - k, 0.44, 0.32); o.md.set(0.03 + k, 0.44, 0.32); o.pieds = [V(-0.12, 0.11, 0.36), V(0.12, 0.11, 0.36)]; },
  };
}
const HEROS = escrime(-1), RIVAL = escrime(1), POSE = { garde: "garde", elan: "charge", repos: "souffle" } as const;
type Champion = { a: Eleve; code: Code; arme: Mesh; L: number; echarpe?: Mesh };

/**
 * Conseil des Élites. Un duel au stylo-plume, vu de profil comme une vraie assaut : à gauche l'élève, à droite un des
 * champions, sur la piste rouge devant la table. Le doigt tranche l'air : vers le bas, la force ; vers l'autre, la finesse ;
 * vers soi, la patience. La posture du champion se lit sur tout son corps, et les bougies comptent les touches.
 */
export class ConseilScene extends ClasseScene {
  private jury: Champion[] = []; private fanions: { f: Mesh; s: Mesh }[] = []; private plume: Mesh; private bougies: { f: Mesh; y: number; p: Vector3; lui: boolean; k: number; on: number }[] = []; private feux = { moi: 0, lui: 0 }; private tr = [new Trainee(), new Trainee()]; private face2: Champion | null = null; private joue = false; private heros: Eleve | null = null; private bulle = new Group(); private bulleM: MeshBasicMaterial; private bulleK = 0; private guide = 0;
  constructor(r: Rendu, private packs: { salle: Pieces; jeu: Pieces; eleves: Pieces }, m: SceneModel, o: Options3D<SoundName, DitFurtif>) {
    super(r, packs.eleves, m, o, REFLETS_TRIBUNAL, 0x120806, 0.95); this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, TRIBUNAL); this.plume = this.objet(packs.jeu, "plume"); for (const t of this.tr) this.s.add(t.mesh);
    this.bulleM = this.tient(new MeshBasicMaterial({ color: OR, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide })); const voile = this.tient(new MeshBasicMaterial({ color: new Color(0.5, 0.26, 0.06), transparent: true, opacity: 0.28, depthWrite: false, side: DoubleSide, blending: AdditiveBlending })); for (const [a, b, n] of [[0.158, 0.17, 48], [0.128, 0.133, 48], [0.118, 0.126, 5], [0.05, 0.056, 24]] as const) this.bulle.add(new Mesh(this.tient(new RingGeometry(a, b, n)), this.bulleM)); this.bulle.add(new Mesh(this.tient(new CircleGeometry(0.165, 40)), voile)); this.bulle.visible = false; this.s.add(this.bulle); r.grade = { exposition: 1.14, contraste: 1.08, saturation: 1.12, ombres: [0.02, 0.006, 0.01], lumieres: [1.06, 1, 0.9], vignette: 0.44, halo: 0.46, grain: 0.02 }; this.dresse(); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as ElitesView; }
  /** Celui qu'on suit : soi, ou le plus avancé quand on regarde. */
  private get suivi() { const w = this.w; if (this.m.me !== null) return this.m.me; let b = 0; w.climbs.forEach((c, i) => { const d = w.climbs[b]!; if (c.at > d.at || (c.at === d.at && c.points > d.points)) b = i; }); return b; }
  private get duel() { const w = this.w, c = w.climbs[this.suivi]!, n = w.champions.length, fini = c.done || c.at >= n; return { at: fini ? n - 1 : c.at, mine: c.mine, his: c.his, fini, stance: w.me?.stance ?? null, set: !!w.me?.set, but: w.champions[Math.min(c.at, n - 1)]!.goal }; }
  private siege(k: number): Vector3 { const n = this.w.champions.length; return V((k - (n - 1) / 2) * SIEGE.pas, SIEGE.y, SIEGE.z); }
  private get ici() { return V(-PISTE_X, 0, 0); } private get la() { return V(PISTE_X, 0, 0); }

  /** Les champions, leurs fanions et les bougies : une fois pour toute la partie. */
  private dresse() {
    const J = this.packs.jeu; this.w.champions.forEach((c, k) => {
      const code = c.code as Code, j = JURY[code], n = CODES.indexOf(code), a = new Eleve(this.eleves, j.look, this.c, this.r.r.fin, 40 + k, RIVAL, j.habit); a.bassin.add(this.objet(J, `buste-${n}`)); const t = this.objet(J, `tete-${n}`); a.tete.add(t); const arme = this.objet(J, `arme-${n}`); a.mains[1].add(arme); a.ombre(true); a.g.scale.setScalar(j.taille); this.s.add(a.g); const ch: Champion = { a, code, arme, L: j.arme };
      if (code === "rafale") { ch.echarpe = this.objet(J, "echarpe"); ch.echarpe.position.set(0, 0.5, -0.14); a.bassin.add(ch.echarpe); } this.jury.push(ch); const x = this.siege(k).x, f = this.objet(J, `fanion-${n}`, this.mat, { mobile: false }); f.position.set(x, TRIBUNE.y + 0.02, -4.44); f.scale.setScalar(0.92); this.s.add(f); const s = this.objet(J, "sceau"); s.position.set(x + 0.17, TRIBUNE.y - 0.28, -4.4); s.visible = false; this.s.add(s); this.fanions.push({ f, s });
    });
    const feu = (c: Color) => this.tient(new MeshBasicMaterial({ color: c })), F = [feu(new Color(3.4, 1.7, 0.5)), feu(new Color(3.2, 0.34, 0.5))] as const, max = Math.max(...this.w.champions.map((c) => c.goal));
    for (const lui of [false, true]) for (let k = 0; k < (lui ? this.w.goal : max); k++) { const p = V((lui ? 1 : -1) * (BOUGIES.x + k * BOUGIES.pas), 0, BOUGIES.z + k * 0.03), b = this.objet(J, "bougie", this.mat, { mobile: false }); b.position.copy(p); this.s.add(b); const f = new Mesh(J.geo["flamme"]!, F[lui ? 1 : 0]); f.position.copy(p).setY(0.262); f.scale.setScalar(0.01); f.layers.enable(1); this.s.add(f); b.userData.k = k; this.bougies.push({ f, y: 0, p, lui, k, on: 0 }); if (!lui) f.userData.b = b; }
  }
  protected pose() {
    const w = this.w, d = this.duel, s = this.suivi; this.feux = { moi: d.mine, lui: d.his }; this.face2 = d.fini ? null : this.jury[d.at]!; const h = this.eleve(s, HEROS); this.heros = h; if (this.plume.parent !== h.mains[0]) h.mains[0].add(this.plume); h.g.scale.setScalar(1); h.place(this.ici, Math.PI / 2); this.plume.visible = true;
    for (const b of this.bougies) if (!b.lui) { const o = b.f.userData.b as Mesh; o.visible = b.f.visible = b.k < d.but; }
    this.jury.forEach((c, k) => { const dehors = c === this.face2; c.arme.visible = dehors; c.a.place(dehors ? this.la : this.siege(k), dehors ? -Math.PI / 2 : 0); const bat = k < w.climbs[s]!.at; this.fanions[k]!.s.visible = bat; if (!dehors) c.a.passe(bat ? "conquis" : "juge"); });
    for (const x of this.montres(this.r.r.agents, (i) => i !== s)) { const a = this.eleve(x.i, HEROS); a.g.scale.setScalar(0.86); if (!a.enRoute) a.place(this.gradin(x.i, w), 0); }
  }
  /** La tribune : chacun se tient au-dessus du champion qu'il affronte ; tout au bout, ceux qui ont fini. */
  private gradin(i: number, w: ElitesView): Vector3 { const at = w.climbs[i]!.at, n = w.champions.length, l = this.m.seats.map((x) => x.i).filter((x) => x !== this.suivi && w.climbs[x]!.at === at), k = l.indexOf(i), x = at >= n ? this.siege(n - 1).x + 0.95 : this.siege(at).x; return V(x + ((k % 3) - Math.min(2, l.length - 1) / 2) * 0.4, TRIBUNE.y, TRIBUNE.z - Math.floor(k / 3) * 0.36); }

  // ───── page ─────
  places(): Place[] { const d = this.duel, on = this.m.me !== null && !d.fini; return [this.placeDe(V(0.5, 1.72, 0.1), 0.24, on), this.placeDe(V(0.3, 0.98, 0.25), 0.24, on), this.placeDe(V(-0.95, 1.72, 0.1), 0.24, on)]; }
  protected override choisi(pick: unknown) { const k = BOTTES.indexOf((pick as { play?: (typeof BOTTES)[number] } | null)?.play as never); return k < 0 ? null : k; }
  /** Le doigt tranche l'air n'importe où : c'est son sens qui choisit la botte. */
  override vise(v: Visee | null): number | null { if (!v || this.duel.fini || this.m.me === null) return super.vise(null); this.viseur = v; const dx = v.x - v.x0, dy = v.y - v.y0, at = v.force < 0.22 ? null : Math.abs(dy) > Math.abs(dx) * 1.1 ? 0 : dx > 0 ? 1 : 2; if (at !== null && at !== this.accroche) this.o.sound("papier"); this.accroche = at; return at; }
  private large3(): Camera { const L = this.large; return { p: V(L ? -0.5 : -0.25, L ? 1.35 : 1.5, L ? 4.7 : 5.3), c: V(0, L ? 1.02 : 1.16, 0), f: this.champ(1.42, 1.18, L ? 4.7 : 5.3, 24, 62) }; }
  protected vueDe(): Camera {
    const at = this.accroche, v = this.large3(); if (this.ph === "fin") { const a = this.heros!.g.position, q = Math.sin(this.t * 0.22) * 0.4; return { p: V(a.x + 0.5 + Math.sin(q) * 3.1, 1.3, a.z + Math.cos(q) * 3.1), c: V(a.x + 0.1, 1.15, a.z), f: this.champ(0.95, 1.1, 3.1) }; }
    if ((this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) && at !== null) { const x = at === 2 ? -0.35 : 0.15; return { p: V(x - 0.4, 1.3, 4.9), c: V(x * 0.5, 1, 0), f: this.champ(this.large ? 2.2 : 1.32, 1.1, 4.9, 24, 62) }; }
    if (at !== null) { const k = this.viseur?.force ?? 0.4; v.p.z -= 0.35 * k; v.p.x += at === 2 ? -0.35 * k : 0.25 * k; v.c.x += at === 2 ? -0.1 * k : 0.1 * k; } return v;
  }

  // ───── chaque image ─────
  private bout(c: Eleve, m: 0 | 1, L: number, k: number) { return c.mains[m].localToWorld(V(0, L * k, 0)); }
  protected bouge(dt: number, t: number) {
    const L = this.lieu, b = this.o.reduced ? 0.25 : 1, h = this.heros!, f = this.face2; L.lampe.intensity = L.plan.force * this.gain; L.teinte.setRGB(1.3, 1.22, 1.14); this.c.lueur.value = 0.94 + Math.sin(t * 9) * 0.03 * b; this.c.r0c.value.setRGB(0.5, 0.7, 1.3); this.c.r1c.value.setRGB(1.2, 0.5, 0.25); this.c.lisere.value.setRGB(0.75, 0.5, 0.3).multiplyScalar(0.5); this.c.visage.value = 0.34;
    const d = this.duel; if (!this.joue && this.ph !== "recit" && this.ph !== "fin") {
      const at = this.accroche; if (d.fini) { h.passe("brandit"); h.g.rotation.y = 0.2; } else { h.passe(at === 0 ? "haute" : at === 1 ? "pointe" : at === 2 ? "pare" : "attend"); if (f) f.a.passe(d.stance ? POSE[d.stance] : "cachee"); }
      if (f && d.stance === "elan" && this.rnd() < dt * 26) { const p = this.bout(f.a, 1, f.L, this.rnd(0.5, 1)); this.jette({ p, v: V(this.rnd(-0.2, 0.2), this.rnd(0.2, 0.7), 0.1), vie: 0.45, taille: 0.06, c: ROUGE, sorte: 5 }); }
      if (f && d.stance === "repos" && this.rnd() < dt * 3) this.jette({ p: f.a.g.position.clone().add(V(-0.32, 1.05, 0.15)), v: V(-0.35, 0.12, 0.1), vie: 0.8, taille: 0.16, c: T.vapeur, sorte: 2, grandit: 1.5 });
      if (f && d.stance === "garde" && this.rnd() < dt * 9) { const k = this.rnd(-1, 1); this.jette({ p: f.a.g.position.clone().add(V(-0.55 + Math.abs(k) * 0.14, 1.05 + k * 0.5, 0.12)), v: V(), vie: 0.5, taille: 0.07, c: f ? JURY[f.code].c : OR, sorte: 5 }); } if (this.ph === "choix" && at === null && !d.fini && this.m.me !== null) this.montre(dt);
    }
    for (const x of this.jury) { const e = x.echarpe; if (e) { const v = x === f ? 1 : 0.2; e.rotation.set(0.35 + v * 0.5 + Math.sin(t * 4.2) * 0.12 * b, 0, Math.sin(t * 2.7) * 0.18 * b); } }
    for (const q of this.bougies) { const on = q.k < (q.lui ? this.feux.lui : this.feux.moi) ? 1 : 0; if (on && !q.on) { this.eclats(q.f.position, 5, 0.7, q.lui ? ROUGE : OR); } else if (!on && q.on) this.fumee(q.f.position, 1, T.fumee, 0.25); q.on = on; q.y += (on - q.y) * (1 - Math.exp(-dt * 10)); const s = Math.max(0.01, q.y * 1.5); q.f.scale.set(s, s * (1 + Math.sin(t * 13 + q.k * 2 + (q.lui ? 1 : 0)) * 0.14 * b), s); q.f.rotation.z = Math.sin(t * 5 + q.k) * 0.08 * b; }
    if (!this.joue) for (const [i, a] of this.gens) if (a !== h && !a.enRoute) { const c = this.w.climbs[i]!; a.passe(c.done ? "applaudit" : Math.sin(t * 0.3 + i * 2.1) > 0.7 ? "leve" : "pense"); a.face(V(0, 0, 1)); a.vise.set(0, 0.9, 0); } for (const c of this.jury) if (c !== f) c.a.vise.set(0, 1, 0.2);
    h.vise.copy(f ? f.a.g.position : V(0, 0, 4)).setY(1.15); if (f) f.a.vise.copy(h.g.position).setY(1.15); if (d.set && !this.joue && this.rnd() < dt * 30) this.jette({ p: this.bout(h, 0, 0.86, this.rnd(0.55, 1)), v: V(0, 0.25, 0), vie: 0.5, taille: 0.05, c: OR, sorte: 5 });
    this.bulle.visible = this.bulleK > 0.01; this.bulleM.opacity = this.bulleK * 0.9; this.bulle.rotation.z = t * 2; this.bougeGens(dt, t); for (const c of this.jury) c.a.avance(dt, t); this.s.updateMatrixWorld(); this.tr[0]!.avance(dt, this.bout(h, 0, 0.86, 0.3), this.bout(h, 0, 0.86, 1)); if (f) this.tr[1]!.avance(dt, this.bout(f.a, 1, f.L, 0.3), this.bout(f.a, 1, f.L, 1)); for (const x of this.tr) x.force *= Math.exp(-dt * 7);
  }
  /** Sans rien choisi, l'air montre les trois coups : un trait qui descend, un qui file, un rond. */
  private montre(dt: number) { const T3 = 1.5, k0 = Math.floor(this.guide / T3) % 3, u = (this.guide % T3) / 0.55; this.guide += dt; if (u > 1 || this.o.reduced) return; const e = doux(u), p = k0 === 0 ? V(-0.35 + Math.sin(e * 1.9) * 0.95, 1.95 - e * 0.95, 0.15) : k0 === 1 ? V(-0.3 + e * 0.85, 0.98, 0.25) : V(-0.42 + Math.cos(e * 6.28 + 1) * 0.3, 1 + Math.sin(e * 6.28 + 1) * 0.3, 0.25); for (let i = 0; i < 2; i++) this.jette({ p, v: V(), vie: 0.5, taille: 0.075 + i * 0.05, c: [T.or, BLEU, T.vert][k0]!, sorte: 5 }); }

  // ───── récit ─────
  protected override apres() { this.joue = false; this.bulleK = 0; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const s = this.suivi, mien = ev.filter((e) => e.s === s), w = next.world as ElitesView, stance = this.duel.stance; this.joue = true; this.conduit(); if (ev.some((e) => e.k === "retenue")) this.dis("tenu", this.tete(s, 1.7)); const h = this.heros!;
    for (const e of mien) {
      if (!this.face2 && e.k !== "sommet") break; if (e.k === "rate") await this.gicle(h); else if (e.k === "botte") { if ((e.n ?? 1) > 1 || this.accroche === 0) await this.taille(e.n ?? 2); else await this.fente(e.n ?? 1); } else if (e.k === "contre") await this.volte(e.n ?? 2); else if (e.k === "pare") await this.rebond(false); else if (e.k === "copie") await this.rebond(true); else if (e.k === "patience") await this.patience(stance !== "repos");
      else if (e.k === "champion") await this.riposte(e.n ?? 1); else if (e.k === "repousse") await this.repousse(); else if (e.k === "battu") await this.battu(e.t ?? 0, w); else if (e.k === "sommet") { await this.sommet(); }
    }
    const autres = ev.filter((e) => e.s !== s && e.k === "battu" && this.gens.has(e.s!)).slice(0, 4); if (autres.length && this.ph !== "fin") { void this.va({ p: V(0, 2.7, 0.9), c: V(0, 2.9, -5), f: this.champ(2.6, 1.3, 6.6, 24, 62) }, 700, entre); await Promise.all(autres.map(async (e, k) => { await this.an.attend(260 + k * 220); const a = this.gens.get(e.s!)!, de = a.g.position.clone(), but = this.gradin(e.s!, w), f = lance(de, but, 0.5); a.passe("joie"); this.o.sound("indice"); this.eclats(de.clone().add(V(0, 1, 0.3)), 10, 1.8, T.or); this.dis("passe", de.clone().add(V(0, 1.9, 0)), e.t, e.s); await this.an.joue(620, (q) => f(q, a.g.position)); })); await this.an.attend(300); }
    if (ev.some((e) => e.k === "fin") && (this.ph as string) !== "fin") { if (!w.climbs[s]!.done) { h.passe("salue"); this.face2?.a.passe("salue"); this.o.sound("cloche"); await this.va({ p: V(0.1, 1.2, 4), c: V(0, 1, 0), f: this.champ(1.35, 1.1, 4) }, 900, entre); await this.an.attend(600, true); } this.ph = "fin"; }
  }
  private pres(x: number, y: number, z: number, cx: number, cy: number, l = 1.15, ms = 320) { z = Math.max(z, l / (0.61 * (this.W / this.H))); return this.va({ p: V(x, y, z), c: V(cx, cy, 0), f: this.champ(l, l * 0.92, z, 24, 64) }, ms, sort); }
  private touche(p: Vector3, c: Color, k: number) { this.frappe(p, 0.35 + k * 0.2); this.secoue(0.25 + k * 0.12); this.lumiere(p, 8 + k * 5, c); this.eclats(p, 10 + k * 7, 2 + k * 0.7, c); this.onde(p, c, 2.2 + k * 0.6, 0.35); this.o.sound("choc"); }
  /** Il recule d'un pas sous le coup, puis revient. */
  private async secoueLe(a: Eleve, dir: number, k: number) { a.passe("touche"); const x0 = a.g.position.x; await this.an.joue(150, (q) => { a.g.position.x = x0 + dir * 0.16 * k * q; }, sort, true); }
  /** La force : il saute, le temps s'étire, et la plume s'abat. */
  private async taille(n: number) {
    const h = this.heros!, f = this.face2!, p0 = this.ici, c = V(PISTE_X - 0.1, 1.2, 0.1); h.passe("haute"); void this.pres(-0.9, 0.55, 3, 0.05, 1.3, 1.25, 420); await this.an.attend(260, true); this.o.sound("ressort"); this.fumee(p0, 4, T.fumee, 0.4); h.passe("bond"); const but = V(0.02, 0, 0), g = lance(p0, but, 0.62); let lent = false; await this.an.joue(520, (k) => { g(k, h.g.position); if (k > 0.4 && !lent) { lent = true; this.an.ralentit(0.28, 330); this.o.sound("lent"); } }, droit, true);
    h.passe("taille"); this.tr[0]!.force = 1.5; this.o.sound("tir"); await this.an.attend(140, true); this.touche(c, OR, n); this.dis("botte", c.clone().setY(1.95), n); this.feux.moi += n; await Promise.all([this.secoueLe(f.a, 1, 1 + n * 0.3), this.pres(-0.5, 1.15, 3.4, 0.35, 1, 1.15, 180)]); await this.an.attend(420, true); await this.retour();
  }
  private async fente(n: number) { const h = this.heros!, f = this.face2!, c = V(PISTE_X - 0.14, 1.05, 0.12); h.passe("pointe"); void this.pres(-0.7, 1, 3.1, 0.15, 1, 1.15, 320); await this.an.attend(240, true); h.passe("fente"); this.tr[0]!.force = 1.2; this.o.sound("tir"); await this.an.joue(130, (k) => { h.g.position.x = -PISTE_X + k * 0.52; }, droit, true); this.touche(c, OR, n); this.dis("botte", c.clone().setY(1.9), n); this.feux.moi += n; await this.secoueLe(f.a, 1, 1); await this.an.attend(440, true); await this.retour(); }
  /** Le contre : il s'élance, on s'efface, et son élan se retourne contre lui. */
  private async volte(n: number) {
    const h = this.heros!, f = this.face2!; h.passe("attend"); f.a.passe("charge"); void this.pres(-0.3, 1.05, 3.2, -0.25, 1.05, 1.25, 340); await this.an.attend(260, true); f.a.passe("fente"); this.tr[1]!.couleur.copy(ROUGE); this.tr[1]!.force = 1.3; this.o.sound("alerte"); this.an.ralentit(0.35, 420); await this.an.joue(260, (k) => { f.a.g.position.x = PISTE_X - k * 0.92; h.g.position.z = -k * 0.42; h.g.position.x = -PISTE_X + k * 0.3; if (k > 0.35) h.passe("volte"); }, entre, true);
    this.tr[0]!.force = 1.6; const c = V(-0.2, 1.1, 0.05); this.o.sound("ressort"); this.touche(c, BLEU, n); this.eclats(c, 14, 3, OR); this.dis("contre", c.clone().setY(1.95), n); this.feux.moi += n; const a = f.a; a.passe("touche"); await this.an.joue(520, (k) => { a.g.position.x = -0.1 + k * (PISTE_X + 0.3); a.g.rotation.y = -Math.PI / 2 + k * Math.PI * 2; a.g.position.y = Math.sin(k * 3.14) * 0.22; }, sort, true); a.g.rotation.y = -Math.PI / 2; this.fumee(a.g.position, 4, T.fumee, 0.4); await this.an.attend(360, true); await this.retour();
  }
  /** Sa garde tient, ou bien il a déjà vu le coup et le rend tel quel : les deux lames se repoussent. */
  private async rebond(copie: boolean) { const h = this.heros!, f = this.face2!, c = V(0.22, 1.08, 0.15); h.passe("pointe"); f.a.passe(copie ? "pointe" : "garde"); void this.pres(-0.4, 1.05, 3, 0.1, 1.05, 1.15, 300); await this.an.attend(240, true); h.passe("fente"); this.tr[0]!.force = 1; if (copie) { f.a.passe("fente"); this.tr[1]!.couleur.copy(JURY[f.code].c); this.tr[1]!.force = 1; } this.o.sound("tir"); await this.an.joue(130, (k) => { h.g.position.x = -PISTE_X + k * 0.36; if (copie) f.a.g.position.x = PISTE_X - k * 0.2; }, droit, true); this.o.sound("ressort"); this.eclats(c, 22, 2.6, copie ? BLEU : T.or); this.onde(c, JURY[f.code].c, 2.6, 0.4); this.secoue(0.25); this.dis(copie ? "copie" : "bloque", c.clone().setY(1.95)); await this.secoueLe(h, -1, 1.8); await this.an.attend(420, true); await this.retour(); }
  /** La patience : un cercle d'encre claire l'arrête net, et la plume garde la lumière. */
  private async patience(vient: boolean) {
    const h = this.heros!, f = this.face2!, c = V(-0.28, 1.05, 0.12); h.passe("cercle"); void this.pres(-0.55, 1.1, 3.1, -0.3, 1.05, 1.15, 380); this.o.sound("papier"); this.bulle.position.copy(c); this.bulle.rotation.set(0, Math.PI / 2 - 0.5, 0); this.tr[0]!.force = 1; await this.an.joue(520, (k) => { this.bulleK = k; this.bulle.scale.setScalar(0.4 + k * 2.3); this.tr[0]!.force = 1; const a = k * 12; this.jette({ p: c.clone().add(V(Math.cos(a) * 0.12, Math.sin(a) * 0.42, Math.cos(a) * 0.3)), v: V(), vie: 0.6, taille: 0.1, c: OR, sorte: 5 }); }, doux, true);
    if (vient) { f.a.passe("fente"); this.tr[1]!.couleur.copy(ROUGE); this.tr[1]!.force = 1.2; this.o.sound("tir"); await this.an.joue(160, (k) => { f.a.g.position.x = PISTE_X - k * 0.36; }, droit, true); this.eclats(c, 20, 2.6, OR); this.onde(c, OR, 3, 0.5); this.o.sound("verrou"); this.secoue(0.2); await this.secoueLe(f.a, 1, 2); } this.dis("pare", c.clone().setY(1.95)); h.passe("brandit"); this.o.sound("indice"); await this.an.joue(360, (k) => { this.bulleK = 1 - k; this.bulle.scale.setScalar(2.7 - k * 2.5); this.bulle.position.lerpVectors(c, this.bout(h, 0, 0.86, 1), k); }, doux, true); this.bulleK = 0; this.lumiere(this.bout(h, 0, 0.86, 1), 9, OR); await this.an.attend(260, true); await this.retour();
  }
  /** On s'est trompé : la plume crache sur nos propres mains, et rien ne part. */
  private async gicle(h: Eleve) { void this.pres(-0.9, 1.15, 2.6, -0.6, 1.1, 0.85, 320); h.passe("pointe"); await this.an.attend(220, true); h.passe("gicle"); this.o.sound("rate"); await this.an.attend(110, true); const p = h.g.position.clone().add(V(0.16, 1.28, 0.22)); this.eclats(p, 20, 1.5, ENCRE, 1); this.eclats(p, 16, 1.4, SOMBRE_ENCRE, 1); this.fumee(p, 3, SOMBRE_ENCRE, 0.3); this.dis("rate", this.tete(h.i, 1.9)); await this.an.attend(780, true); h.passe("attend"); void this.va(this.large3(), 300); }
  /** Le champion, lui, continue son assaut. */
  private async riposte(n: number) { const h = this.heros!, f = this.face2!, c = V(-PISTE_X + 0.16, 1.08, 0.14), col = JURY[f.code].c; h.passe("attend"); f.a.passe(f.code === "basalte" ? "haute" : "charge"); void this.pres(0.5, 1.05, 3.2, -0.15, 1.05, 1.2, 340); this.o.sound("alerte"); await this.an.attend(300, true); f.a.passe(f.code === "basalte" ? "taille" : "fente"); this.tr[1]!.couleur.copy(ROUGE).lerp(col, 0.25); this.tr[1]!.force = 1.5; await this.an.joue(150, (k) => { f.a.g.position.x = PISTE_X - k * 0.62; }, droit, true); this.touche(c, ROUGE, n); this.eclats(c, 14, 2, ENCRE, 1); this.voile(0.35, 0.02, 0.05, 0.35); this.dis("riposte", c.clone().setY(1.95), n); this.feux.lui += n; await this.secoueLe(h, -1, 1 + n * 0.3); await this.an.attend(460, true); await this.retour(); }
  private async repousse() { const h = this.heros!, f = this.face2!, de = h.g.position.clone(), g = lance(de, V(-1.72, 0, 0.1), 0.45); this.o.sound("defaite"); h.passe("touche"); void this.pres(-1, 0.9, 3.3, -1, 0.85, 1.15, 520); await this.an.joue(460, (k) => { g(k, h.g.position); }, droit, true); h.passe("terre"); this.fumee(h.g.position, 6, T.fumee, 0.6); this.secoue(0.35); f.a.passe("salue"); this.feux.moi = Math.floor(this.feux.moi / 2); this.feux.lui = 0; this.dis("repousse", V(-1.3, 1.5, 0)); await this.an.attend(900, true); h.passe("attend"); await this.an.joue(520, (k) => { h.g.position.x = -1.72 + k * (1.72 - PISTE_X); h.g.position.z = 0.1 * (1 - k); }, doux, true); }
  /** Chacun reprend sa marque. */
  private async retour() { const h = this.heros!, f = this.face2, a = h.g.position.clone(), b = f?.a.g.position.clone(); h.passe("attend"); f?.a.passe("attend"); void this.va(this.large3(), 320); await this.an.joue(280, (k) => { h.g.position.lerpVectors(a, this.ici, k); if (f && b) f.a.g.position.lerpVectors(b, this.la, k); }, doux, true); }
  /** La touche de trop : son arme s'envole et se plante dans le tapis ; il salue, regagne sa stalle, et le suivant saute la table. */
  private async battu(k: number, w: ElitesView) {
    const f = this.face2!, h = this.heros!, m = new Mesh(f.arme.geometry, f.arme.material as Mesh["material"]); m.castShadow = true; m.layers.enable(1); const de = this.bout(f.a, 1, f.L, 0.3); f.arme.visible = false; this.s.add(m); this.o.sound("brise"); this.touche(de, OR, 3); f.a.passe("touche"); const but = V(0.1, f.L * 0.72, 0.32), g = lance(de, but, 1.5); void this.va({ p: V(-0.4, 1.1, 4.1), c: V(0.1, 1.35, 0), f: this.champ(1.35, 1.35, 4.1, 24, 64) }, 380, sort); this.an.ralentit(0.5, 500); await this.an.joue(880, (q) => { g(q, m.position); m.rotation.z = q * 15.708 + Math.PI * 0; }, droit, true); m.rotation.z = Math.PI + 0.14; this.o.sound("tampon"); this.secoue(0.2); this.fumee(but.clone().setY(0.05), 3, T.fumee, 0.3);
    f.a.passe("salue"); h.passe("salue"); this.dis("vaincu", f.a.g.position.clone().add(V(0, 1.95, 0)), k); this.feux.moi = this.feux.lui = 0; await this.an.attend(760, true); this.s.remove(m); const s = this.siege(k), v = lance(this.la, s, 1.1), a = f.a; this.face2 = null; const S = this.fanions[k]!.s; void this.va({ p: V(s.x * 0.5, 2, 1.4), c: V(s.x * 0.8, 1.9, -4), f: this.champ(1.5, 1.35, 5.4, 24, 62) }, 620, entre); a.passe("marche"); await this.an.joue(620, (q) => { v(q, a.g.position); a.g.rotation.y = -Math.PI / 2 * (1 - q); }, doux, true); a.passe("conquis"); S.visible = true; const z = S.position.z; await this.an.joue(190, (q) => { S.scale.setScalar(2.6 - q * 1.6); S.position.z = z + (1 - q) * 0.9; }, droit, true); this.o.sound("tampon"); this.secoue(0.2); this.eclats(S.position, 16, 2, T.or); await this.an.attend(420, true); h.passe("attend"); const c = w.climbs[this.suivi]!; if (!c.done && c.at > k && c.at < w.champions.length) await this.entreLe(c.at, w);
  }
  private async entreLe(k: number, w: ElitesView) { const c = this.jury[k]!, s = this.siege(k), g = lance(s, this.la, 1.25); for (const b of this.bougies) if (!b.lui) { (b.f.userData.b as Mesh).visible = b.f.visible = b.k < w.champions[k]!.goal; } c.arme.visible = true; c.a.passe("salue"); this.o.sound("cloche"); await this.an.attend(360, true); c.a.passe("bond"); void this.va({ p: V(-0.2, 0.75, 3.3), c: V(PISTE_X * 0.6, 1.15, 0), f: this.champ(1.05, 1.1, 3.3, 24, 64) }, 700, doux); this.o.sound("ressort"); await this.an.joue(760, (q) => { g(q, c.a.g.position); c.a.g.rotation.y = -Math.PI / 2 * Math.min(1, q * 1.4); }, droit, true); this.face2 = c; c.a.passe("attend"); this.o.sound("choc"); this.secoue(c.code === "basalte" ? 0.5 : 0.22); this.fumee(this.la, 7, T.fumee, 0.6); this.onde(this.la.setY(0.03), JURY[c.code].c, 4, 0.6); this.dis("champion", this.la.setY(2.05), k); await this.an.attend(900, true); }
  /** Le conseil entier se lève. */
  private async sommet() {
    const h = this.heros!; this.gagne = true; this.face2 = null; this.o.sound("victoire"); void this.confettis(PAPIERS, V(0, 0.6, 0), 4); for (const c of this.jury) { c.a.passe("applaudit"); c.a.g.position.y = SIEGE.y; } for (const a of this.gens.values()) a.passe(a === h ? "brandit" : "reverence"); this.coupe(); h.g.rotation.y = 0.25; h.g.position.set(-0.2, 0, 0.3); this.lumiere(V(-0.2, 1.7, 0.4), 14, T.or); this.dis("sommet", V(-0.2, 2.1, 0.3)); this.feux.moi = this.feux.lui = 9; this.cur.p.set(-0.9, 0.5, 2.9); this.cur.c.set(-0.1, 1.2, 0); this.cur.f = this.champ(0.95, 1.15, 3, 24, 64); await this.va({ p: V(0.6, 1.5, 3.9), c: V(-0.1, 1.5, -0.6), f: this.champ(1.3, 1.5, 4, 24, 62) }, 2600, doux); this.ph = "fin";
  }
  protected override async arrive() {
    const f = this.face2; if (!f) return; const k = this.jury.indexOf(f), s = this.siege(k); f.a.place(s, 0); f.a.passe("juge"); f.arme.visible = false; this.joue = true; this.heros!.passe("salue"); this.o.sound("cloche"); await this.plan({ p: V(-2.3, 2.9, -0.4), c: V(-1.6, 2.1, -4.4), f: this.large ? 42 : 58 }, { p: V(2.1, 2.1, -0.2), c: V(1.4, 1.5, -4.2) }, 1700, entre); void this.va({ p: V(-0.2, 1, 3.6), c: V(0.2, 1.2, -1), f: this.champ(1.3, 1.2, 4, 24, 62) }, 700, entre); await this.entreLe(k, this.w); this.joue = false; const a = this.ph; this.ph = "choix"; const v = this.vueDe(); this.ph = a; await this.va(v, 600, sort);
  }
  protected override range() { super.range(); for (const c of this.jury) c.a.detruit(); for (const t of this.tr) t.detruit(); }
}
