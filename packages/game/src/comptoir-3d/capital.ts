import type { comptoir } from "@p2/pedagogy/client";
import { Color, Group, type Mesh, type MeshStandardMaterial } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, droit, elan, entre } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait } from "../trois-d/types";
import type { Commis } from "./commis";
import { FETE, OR, SceneComptoir, type Packs } from "./commun";
import { ATELIER } from "./lieux";
import { EP, Monnaie, RAYON } from "./monnaie";
import { ETABLI } from "./plan";
import type { OptionsComptoir } from "./types";

type Vue = comptoir.CapitalView; type Pick = { etal: number; place: number } | null;
const TONS = [["#e0553a", "#fff0cf"], ["#3c8f7c", "#f2b327"], ["#5a47b4", "#ffb9a0"], ["#e2a02a", "#2a6f8c"]] as const, SCIURE = new Color(0.9, 0.74, 0.48), B = ETABLI;
/** Les jetons d'une somme, du plus gros au plus petit. */
const jetons = (n: number) => { const l: (0 | 1 | 2)[] = []; for (const [v, k] of [[20, 2], [10, 1], [5, 0]] as const) while (n >= v) { l.push(k); n -= v; } return l; };
type Etal = { g: Group; etages: Mesh[]; toit: Mesh; girouette: Mesh; niveau: number; saut: number };
/**
 * Le Capital initial, en volume. Le matin, à l'atelier : quatre petits étals sur l'établi. On pose ses jetons, on scie, et sur une
 * bonne réponse un étage de plus se pose et l'étal rapporte. Un raté : la scie dérape, la moitié de la mise reste dans la sciure.
 */
export class CapitalScene extends SceneComptoir<Vue> {
  protected override jambes = true; private etals: Etal[]; private bille: Mesh; private argent: Monnaie; private maquettes = new Map<number, Mesh>(); private sciure = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, ATELIER); this.etals = B.etals.map(([x, z], i) => { const g = new Group(), mat = this.teintee(TONS[i]![0], TONS[i]![1]) as MeshStandardMaterial, p = (n: string) => this.obj(n, g, { mobile: true, mat }); g.position.set(x, B.y, z); g.rotation.y = -x * 0.35; this.s.add(g); p("rez"); const etages = [0, 1, 2].map((k) => { const e = p("etage"); e.position.y = B.rez + k * B.etage; e.visible = false; return e; }), toit = p("toit"), girouette = this.obj("girouette", toit, { mobile: true }); girouette.position.y = 0.16; girouette.visible = false; return { g, etages, toit, girouette, niveau: 0, saut: 0 }; });
    this.obj("sebile").position.set(...B.sebile); this.bille = this.obj("bille"); this.bille.position.set(0.0, B.y, 0.36); this.argent = new Monnaie(this.s, packs.objets, this.mat, r.r.niveau === "legere" ? 40 : 80, (x, z) => this.sol(x, z), () => this.o.sound("jeton")); this.pret();
  }
  protected override sol(x: number, z: number) { return Math.abs(x) < 1.26 && z > -0.24 && z < 1.05 ? B.y : 0; }
  protected poste(k: number) { const l: [number, number, number][] = this.large ? [[0, 0, -0.42], [-2.2, 0, -2.0], [2.2, 0, -2.0], [-0.5, 0, -3.45], [0.5, 0, -3.45], [-1.5, 0, -2.05], [1.5, 0, -2.05], [3.2, 0, -2.9]] : [[0, 0, -0.42], [-1.35, 0, -2.05], [1.35, 0, -2.05], [-0.42, 0, -3.45], [0.46, 0, -3.45], [-2.2, 0, -2.1], [2.2, 0, -2.1], [3, 0, -3]]; const p = V(...l[k % l.length]!); return { p, vers: V(p.x * 0.6, 0, p.z + 4) }; }
  private haut(e: Etal) { return B.rez + e.niveau * B.etage; }
  places() { const libre = !this.issue; return this.etals.map((e) => this.placeDe(e.g.position.clone().add(V(0, this.haut(e) * 0.55 + 0.05, 0.1)), 0.2, libre)); }
  protected override choisi(pick: unknown) { return (pick as Pick)?.etal ?? null; }
  protected pose() {
    if (this.issue) return; this.rangeGens(); const w = this.w, pick = this.m.pick as Pick, p = pick?.place ?? 0; if (!this.joue_) { this.argent.efface(); w.etals.forEach((e, i) => this.batit(this.etals[i]!, e.niveau)); this.tas(Math.min(w.bourse, Number.isFinite(p) ? p : 0)); for (const [i, k] of this.rang) if (k) this.maquette(i, k, Math.max(0, ...(w.joueurs[i]?.niveaux ?? [0]))); } w.etals.forEach((e, i) => { this.etals[i]!.girouette.visible = e.vogue; });
  }
  private batit(e: Etal, n: number) { e.niveau = n; e.etages.forEach((x, k) => { x.visible = k < n; x.position.y = B.rez + k * B.etage; x.rotation.set(0, 0, 0); }); e.toit.position.y = this.haut(e); }
  private tas(n: number, net = false) { const c: [number, number, number] = [0, 0, 0]; this.argent.range(jetons(n).map((k, i) => { const j = c[k]++, a = k * 2.09 + 0.4; return { cle: `${k}-${j}`, k, p: V(B.sebile[0] + Math.cos(a) * 0.062 + Math.sin(i * 7) * 0.004, B.sebile[1] + 0.016 + j * RAYON[k] * EP, B.sebile[2] + Math.sin(a) * 0.055) }; }), net); }
  private maquette(i: number, k: number, n: number) { let x = this.maquettes.get(i); const q = this.poste(k).p; if (!x) { x = this.obj("maquette-1", this.s); this.maquettes.set(i, x); } x.geometry = this.packs.objets.geo[`maquette-${Math.min(4, n + 1)}`]!; x.position.set(q.x + (q.x > 0.1 ? -0.36 : 0.36) * (k > 2 ? 0.7 : 1), 0.905, q.z + 0.5); x.rotation.y = -q.x * 0.1; }
  protected vueDe(): Camera {
    if (this.issue) return this.vueFin(); const L = this.large, q = this.ph === "question", f = this.champ.bind(this); if (q) return L ? { p: V(0.2, 2.0, 3.5), c: V(0, 1.22, 0), f: f(1.4, 0.85, 3.5) } : { p: V(0.1, 2.05, 3.2), c: V(0, 1.3, 0), f: f(0.9, 0.85, 3.2) };
    return L ? { p: V(0.3, 2.35, 4.2), c: V(0.36, 1.26, -0.2), f: f(1.7, 1.1, 4.2) } : { p: V(0, 2.5, 3.9), c: V(0, 1.24, 0), f: f(1.12, 1.35, 3.9, 24, 68) };
  }
  private vueFin(): Camera { const L = this.large, q = Math.sin(this.t * 0.22) * 0.5; return this.issue === "gagne" ? { p: V(q * 0.7 + 0.1, 1.8, 2.7), c: V(L ? 0 : 0.06, L ? 1.38 : 1.5, -0.2), f: L ? this.champ(0.92, 0.66, 2.9) : 46 } : { p: V(0.5 + q * 0.5, 1.85, 2.5), c: V(0, L ? 1.38 : 1.58, -0.3), f: this.champ(0.6, L ? 0.66 : 0.9, 2.9) }; }
  protected bouge(dt: number, t: number) {
    const pick = this.m.pick as Pick, at = this.accroche ?? pick?.etal ?? null, f = this.viseur?.force ?? 0, choix = !this.joue_ && !this.issue;
    this.etals.forEach((e, i) => { const on = choix && at === i ? 1 : 0, s = e.g.scale.x + ((on ? 1.1 + Math.sin(t * 4) * 0.008 * this.b : 1) - e.g.scale.x) * (1 - Math.exp(-dt * 9)); e.g.scale.setScalar(s); e.saut *= Math.exp(-dt * 5); if (choix) e.toit.position.y = this.haut(e) + on * (0.04 + f * 0.07 + Math.abs(Math.sin(t * 9)) * 0.02 * f) ; e.g.rotation.z = Math.sin(t * 30) * 0.03 * e.saut; e.girouette.rotation.y = t * 2.4; if (this.issue === "gagne") { e.toit.position.y = this.haut(e) + Math.abs(Math.sin(t * 3.2 + i * 0.8)) * 0.07 * this.b; e.toit.rotation.z = Math.sin(t * 3.2 + i * 0.8) * 0.06 * this.b; } });
    if (choix) for (const [i, a] of this.gens) { const moi = i === this.m.me, scie = moi && at !== null && (f > 0.02 || this.ph === "question"); a.vise.lerp(moi ? (at === null ? V(0, 1.3, 2.4) : scie ? this.bille.position : this.etals[at]!.g.position.clone().add(V(0, 0.3, 0))) : V(a.g.position.x, 0.9, a.g.position.z + 0.6), 1 - Math.exp(-dt * 5)); a.passe(moi ? (scie ? "scie" : at === null ? "etale" : "mesure") : i % 2 ? "scie" : "martele"); a.force = moi ? (this.ph === "question" ? 0.35 : 0.3 + f * 0.7) : 0.35 + 0.2 * Math.sin(t * 0.7 + i); if (scie && (this.sciure += dt) > 0.12) { this.sciure = 0; this.eclats(this.bille.position.clone().add(V(0.05, 0.1, 0.05)), 2, 0.8, SCIURE, 1); } }
    for (const a of this.gens.values()) { const g = this.packs.objets.geo, h = a.posture; a.prend(h === "scie" ? g.scie! : h === "martele" || h === "tape" || h === "epaule" ? g.maillet! : null); a.avance(dt, t); } this.bille.visible = !this.issue; this.argent.avance(dt);
  }
  protected override async arrive() { const v = this.vueDe(), L = this.large; this.etals.forEach((e, i) => { e.g.scale.setScalar(0.01); void this.an.attend(500 + i * 260).then(() => this.an.joue(420, (k) => { e.g.scale.setScalar(Math.max(0.01, k)); }, elan)).then(() => this.o.sound("bois")); }); await this.plan({ p: V(L ? 2.6 : 1.4, 3.1, 1.6), c: V(-1.6, 1.9, -4.6), f: v.f }, { p: V(0.5, 2.7, 3.5), c: V(0, 1.5, -1.4) }, 1600, doux); await this.va(v, 1000, doux); }
  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[], moi = this.m.me, a = this.moi, w = n.world as Vue, mien = ev.find((e) => e.s === moi && moi !== null && (e.k === "rapporte" || e.k === "place-perdue")), pick = this.m.pick as Pick; this.joue_ = true; this.conduit(); this.accroche = null;
    if (mien && a) { const e = this.etals[mien.t!]!; if (mien.k === "place-perdue") { await this.maladresse(a, "scie", { d: 2.6, cote: 0.12, lache: () => { this.eclats(this.bille.position.clone().add(V(0, 0.1, 0)), 10, 1.6, SCIURE, 1); this.fumee(this.bille.position, 3, SCIURE, 0.3); e.saut = 0.6; this.tas(Math.floor((pick?.place ?? 0) / 2)); } }); this.conduit(); } else await this.eleve(a, e, mien, ev.some((x) => x.k === "etage" && x.s === moi)); this.conduit(); }
    const autres = ev.filter((e) => e.s !== undefined && e.s !== moi && this.gens.has(e.s) && (e.k === "rapporte" || e.k === "place-perdue")); if (autres.length) { const L = this.large; void this.va(L ? { p: V(0, 2.5, 2.8), c: V(0, 1.35, -2.6), f: 44 } : { p: V(0, 2.8, 2.9), c: V(0, 1.4, -2.7), f: 54 }, 650); await this.an.attend(300); await Promise.all(autres.map(async (e, i) => { await this.an.attend(i * 150); const x = this.gens.get(e.s!)!, k = this.rang.get(e.s!)!; if (e.k === "place-perdue") { x.passe("rate"); return; } x.passe("tape"); await this.an.attend(260); this.o.sound("bois"); this.maquette(e.s!, k, Math.max(0, ...(w.joueurs[e.s!]?.niveaux ?? [0]))); const q = this.maquettes.get(e.s!)!; this.argent.jaillit(q.position.clone().add(V(0, 0.4, 0.1)), 5, this.rnd, { f: 0.6, large: 0.3, or: 0.4 }); this.dis("gain", this.dessus(x), e.n ?? 0, e.s!); x.passe("fier"); })); await this.an.attend(620, true); }
    await this.retenue(ev, V(0, 1.8, 0)); if (this.fini(n)) await this.cloture(n);
  }
  /** L'étage tombe du ciel, le toit saute et se repose ; les volets s'allument, les jetons sortent par la porte. */
  private async eleve(a: Commis, e: Etal, mien: SceneEvent, monte: boolean) {
    const p = e.g.position, L = this.large, x = p.x, h = this.haut(e), cadre: Camera = L ? { p: V(x * 0.7, B.y + h + 0.5, p.z + 2.2), c: V(x * 0.62, B.y + h * 0.7 + 0.1, p.z), f: 40 } : { p: V(x * 0.8, B.y + h + 0.55, p.z + 2.15), c: V(x * 0.72, B.y + h * 0.8 + 0.1, p.z), f: 50 }; a.passe("scie"); a.force = 1; for (let i = 0; i < 3; i++) this.eclats(this.bille.position.clone().add(V(0.05, 0.1, 0.05)), 5, 1.2, SCIURE, 1); void this.va(cadre, 560); this.o.sound("bois"); await this.an.attend(380);
    // les jetons filent de la sébile au comptoir
    this.tas(0); this.argent.jaillit(V(...B.sebile).add(V(0, 0.05, 0)), 6, this.rnd, { f: 0.7, large: 0.15, vers: V(x * 1.2, 0, (p.z - B.sebile[2]) * 1.2) }); a.passe("martele"); a.vise.copy(p); const T = e.toit; if (monte) { const E = e.etages[e.niveau]!, y = B.rez + e.niveau * B.etage; E.visible = true; await this.an.joue(260, (u) => { T.position.y = h + u * 0.75; T.rotation.z = u * 0.5; }, elan); await this.an.joue(420, (u) => { E.position.y = y + (1 - u) * 1.1; E.rotation.y = (1 - u) * 2.4; }, entre); this.o.sound("chute"); this.secoue(0.3); e.saut = 1; this.fumee(p.clone().add(V(0, y, 0.15)), 3, SCIURE, 0.3); this.frappe(p.clone().add(V(0, y, 0)), 0.4); e.niveau++; await this.an.joue(240, (u) => { T.position.y = h + 0.75 + (this.haut(e) - h - 0.75) * u; T.rotation.z = 0.5 * (1 - u); }, entre); this.o.sound("tampon"); this.dis("etage", p.clone().add(V(0, this.haut(e) + 0.3, 0)), e.niveau); await this.an.attend(260); } else { await this.an.joue(300, (u) => { T.position.y = h + Math.sin(u * Math.PI) * 0.2; }, droit); this.o.sound("tampon"); }
    const o = p.clone().add(V(0, 0.14, 0.24)); a.passe("tape"); this.lumiere(o, 5, OR); this.o.sound("pluie"); this.argent.jaillit(o, Math.min(30, 8 + Math.round((mien.n ?? 0) / 3)), this.rnd, { f: 0.6, large: 0.35, z: 0.5, or: 0.5 }); this.dis("gain", p.clone().add(V(0, this.haut(e) * 0.6, 0.2)), mien.n ?? 0, a.i); await this.an.attend(620, true); a.passe("epaule"); a.vise.copy(this.cur.p); void this.va(L ? { p: V(0.1, 1.9, 2.9), c: V(0, 1.35, -0.1), f: 40 } : { p: V(0.05, 1.95, 2.9), c: V(x * 0.25, 1.42, -0.1), f: 50 }, 700); await this.an.attend(900, true);
  }
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, a = this.moi ?? [...this.gens.values()][0]!, gagne = this.devant_(w.joueurs.map((j) => j.bourse + w.prime * j.niveaux.filter(Boolean).length)); this.issue = gagne ? "gagne" : "perdu"; this.tas(0); if (gagne) { a.passe("epaule"); a.vise.set(0.2, 1.6, 4); for (const x of this.gens.values()) if (x !== a) { x.passe("applaudit"); x.vise.copy(a.g.position).add(V(0, 1.4, 0)); } this.etals.forEach((e, i) => { if (e.niveau) void this.an.attend(300 + i * 240).then(() => { const o = e.g.position.clone().add(V(0, this.haut(e) + 0.1, 0.1)); this.argent.jaillit(o, 8, this.rnd, { f: 0.6, large: 0.3 }); this.o.sound("monte"); }); }); void this.confettis(FETE, V(0, -1.6, 0.3), 5); } else { a.passe("gratte"); a.vise.set(-0.4, 1.0, 1.2); for (const x of this.gens.values()) if (x !== a) x.passe("martele"); }
    this.o.sound(gagne ? "victoire" : "defaite"); const q = this.vueFin(); await this.plan({ p: q.p.clone().add(V(1.5, 0.9, 1)), c: q.c.clone().add(V(0, 0.15, 0)), f: q.f + 3 }, q, 1600);
  }
  protected override libere() { this.argent.detruit(); }
}
