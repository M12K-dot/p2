import type { royaume } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, type BufferGeometry, type Mesh, type MeshStandardMaterial, type Vector3 } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { ARENE, REFLETS_ARENE, TRIBUNES } from "./arene";
import { CourScene, PAPIERS, T } from "./base";
import type { DitRoyaume } from "./types";

type Vue = royaume.TournoiView;
/** Une bannière : son étoffe, le rouleau qui la finit, le médaillon de son épreuve, ses lauriers. `k` : ce qui est déroulé, de 0 à 1. */
type Banniere = { g: Group; etoffe: Mesh; rouleau: Mesh; med: Mesh; laur: Mesh; k: number; emb: number; lau: number; nom: string };
type Colonne = { x: number; z: number; h: number; m: Mesh; bord: Mesh };
/** Comme à l'atelier (`atelier/royaume/arene.ts`) : l'écart des arcades, leur tringle, la longueur d'une étoffe. */
const PAS = 0.9, TRINGLE = 4.62, FOND = -2.66, LONG = 1.62, TEINTES = ["#e23a70", "#f07a24", "#0f9a96", "#6a3cc0", "#e0a01c"], BLANC = new Color("#fff3dc"), SUR = 0.88;

/**
 * Entre deux épreuves du Grand tournoi : l'arène. La bannière de l'épreuve finie prend ses lauriers et lâche ses couronnes,
 * chaque colonne pousse d'autant, puis la bannière suivante se déroule. À la fin, le char vient chercher qui en a le plus.
 */
export class BanniereScene extends CourScene {
  private G: Record<string, BufferGeometry>; private teintes: MeshStandardMaterial[]; private ban: Banniere[] = []; private col = new Map<number, Colonne>(); private vus: number[] = []; private max = 18; private char = new Group(); private roues: Mesh[] = []; private x = 0; private sur = -1; private gagne = false; private recit = false;
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_ARENE, 0xd8dfd0, 0.55); this.installe(packs.lieu, ARENE); this.assemble(packs.fete, TRIBUNES); r.grade = { ...r.grade, exposition: 0.6, ombres: [0.012, 0.006, 0.038], lumieres: [1.03, 1, 0.96], vignette: 0.2, halo: 0.16 }; this.c.lisere.value.setRGB(1, 0.9, 0.78).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.34, 0.5, 0.56); this.c.r1c.value.setRGB(0.58, 0.42, 0.26);
    this.G = packs.jeu.geo; this.teintes = TEINTES.map((c) => this.matiere({ couleurs: [BLANC, new Color(c), BLANC, BLANC] }));
    for (let k = 0; k < 5; k++) { const g = new Group(), P = (nom: string, mat = this.mat, ombre = false) => { const x = this.piece(this.G[nom]!, mat, { ombre: ombre && r.r.niveau !== "legere", reflet: false }); g.add(x); return x; }, b: Banniere = { g, etoffe: P("etoffe", this.teintes[k]!, true), rouleau: P("rouleau", this.teintes[k]!), med: P("e-surprise"), laur: P("laurier"), k: 0, emb: 0, lau: 0, nom: "surprise" }; g.position.set((k - 2) * PAS, TRINGLE, FOND); b.med.position.set(0, -0.68, 0.075); b.laur.position.set(0, -0.68, 0.08); this.ban.push(b); this.s.add(g); }
    this.char.add(this.piece(this.G.char!, this.mat)); for (const [x, z] of [[-0.66, 0.7], [0.66, 0.7]] as const) { const q = this.piece(this.G.roue!, this.mat); q.position.set(x, 0.29, z); this.roues.push(q); this.char.add(q); } this.s.add(this.char); this.choisit(this.w); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  /** Qui l'on montre : soi, et ceux qui ont le plus de couronnes. L'ordre des places ne change jamais. */
  private choisit(w: Vue) { const n = this.large ? 7 : 4, me = this.m.me, l = this.m.seats.map((s) => s.i).sort((a, b) => Number(b === me) - Number(a === me) || w.pts[b]! - w.pts[a]! || a - b).slice(0, n); this.vus = l.sort((a, b) => a - b); this.max = Math.max(18, ...w.pts); }
  private haut(n: number) { return 0.14 + (n / this.max) * 1.3; }
  /** Une bannière dans l'état que dit la partie : à venir, en cours, finie. */
  private etat(b: Banniere, k: number, w: Vue) { const fini = w.places.length > k, la = fini || (k === w.k && w.places.length <= k); b.k = la ? 1 : 0.13; b.emb = la ? 1 : 0; b.lau = fini ? 1 : 0; this.nomme(b, w.tirage[k] ?? null); }
  private nomme(b: Banniere, x: string | null) { const n = x ? x.split("/")[1]! : "surprise"; if (n !== b.nom) { b.nom = n; b.med.geometry = this.G[`e-${n}`] ?? this.G["e-surprise"]!; } }

  protected pose() {
    const w = this.w, fin = this.ph === "fin"; this.ban.forEach((b, k) => this.etat(b, k, w)); this.char.visible = fin; if (fin) return;
    const pas = this.large ? 0.86 : 0.8, n = this.vus.length; for (const c of this.col.values()) c.m.visible = c.bord.visible = false; for (const [i, a] of this.gens) a.g.visible = this.vus.includes(i);
    this.vus.forEach((i, k) => { let c = this.col.get(i); if (!c) { const m = this.piece(this.G.colonne!, this.teintes[i % 5]!, { ombre: this.r.r.niveau !== "legere", reflet: false }), bord = this.piece(this.G.margelle!, this.mat, { mobile: false, reflet: false }); this.s.add(m, bord); c = { x: 0, z: 0, h: 0, m, bord }; this.col.set(i, c); } c.x = (k - (n - 1) / 2) * pas; c.z = 0.55 - Math.abs(k - (n - 1) / 2) * (this.large ? 0.1 : 0.06); c.h = this.haut(w.pts[i]!); c.m.visible = c.bord.visible = true; c.bord.position.set(c.x, 0, c.z); const a = this.enfant(i); a.g.visible = true; a.place(V(c.x, c.h, c.z), 0); a.passe(i === this.m.me ? "mains" : ["droit", "regarde", "mains", "fier"][i % 4]!); a.humeur = "calme"; });
  }
  places(): Place[] { return []; }
  protected override change(p: Phase) { if (p === "fin" && !this.char.visible) { this.juge(this.w); this.pose(); this.podium(); this.coupe(); } }

  // ───── caméra ─────
  protected vueDe(): Camera {
    const g = this.large, t = this.t; if (this.ph === "fin") { const q = Math.sin(t * 0.21) * 0.4; return g ? { p: V(q, 1.9, 7), c: V(0, 1.85, 0), f: this.champ(3, 2.15, 7) } : { p: V(q * 0.7, 2, 7.4), c: V(0, 1.62, 0), f: this.champ(1.56, 2.6, 7.2, 24, 66) }; }
    return g ? { p: V(0, 2.5, 7.4), c: V(0, 2.3, 0), f: this.champ(3.4, 2.75, 7.4) } : { p: V(0, 2.6, 7.4), c: V(0, 2.5, 0), f: this.champ(1.7, 2.95, 7.4, 26, 66) };
  }
  private devant(k: number, d = 4.2): Camera { const x = (k - 2) * PAS; return { p: V(x * 0.55, 3.3, FOND + d + 0.8), c: V(x * (this.large ? 0.9 : 1), 3.78, FOND), f: this.champ(this.large ? 1.9 : 0.85, 1.25, d, 24, 60) }; }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k); this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    this.ban.forEach((x, k) => { const v = Math.sin(t * 1.1 + k * 1.3) * 0.035 * b; x.g.rotation.x = v * 0.7; x.etoffe.scale.set(1, x.k, 1); x.etoffe.rotation.y = v; x.rouleau.visible = x.k < 0.985; x.rouleau.position.set(0, -LONG * x.k, 0.05); x.rouleau.rotation.x = x.k * 14; x.rouleau.scale.set(1, 1.25 - 0.45 * x.k, 1.25 - 0.45 * x.k); x.med.visible = x.emb > 0.01; x.med.scale.setScalar(Math.max(0.01, x.emb)); x.med.rotation.y = v * 1.6; x.laur.visible = x.lau > 0.01; x.laur.scale.setScalar(Math.max(0.01, x.lau)); });
    for (const [i, c] of this.col) { if (!c.m.visible) continue; c.m.position.set(c.x, c.h, c.z); const a = this.gens.get(i); if (a && i !== this.sur && this.ph !== "fin" && !a.enRoute) a.g.position.set(c.x, Math.max(0, c.h), c.z); }
    if (this.char.visible) { if (this.ph === "fin" && !this.recit) { const x = Math.sin(t * 0.55) * 0.3 * b; this.roule(x + (this.x - x) * Math.exp(-dt * 2.5)); this.char.rotation.y = Math.sin(t * 0.55 + 0.9) * 0.16 * b; } const a = this.gens.get(this.sur); if (a && this.ph === "fin") { a.g.position.set(this.char.position.x + Math.sin(this.char.rotation.y) * 0.06, SUR + Math.abs(Math.sin(t * 2.2)) * 0.012 * b, this.char.position.z + 0.06); a.g.rotation.y = this.char.rotation.y; } }
    for (const [i, a] of this.gens) a.vise.lerp(this.ph === "fin" ? (i === this.sur ? V(0, 1.9, 8) : V(0, 2, 0.5)) : V(Math.sin(t * 0.5 + i) * 0.8, 2, 8), e(5)); this.bougeGens(dt, t); this.bougeFete(dt, t);
  }
  private roule(x: number) { const d = x - this.x; this.x = x; this.char.position.set(x, 0, 0.5); for (const q of this.roues) q.rotation.z -= d / 0.29; }

  // ───── récit ─────
  protected override async arrive() { await this.plan({ p: V(1.6, 5.2, 2.6), c: V(-0.8, 4.4, FOND), f: 58 }, this.vueDe(), 2200, doux); }
  protected override apres() { this.recit = false; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const w = this.w, w1 = next.world as Vue, me = this.m.me, k = (ev.find((e) => e.k === "epreuve-finie")?.n ?? w.k + 1) - 1, b = this.ban[k]!, parts = ev.filter((e) => e.k === "couronnes"), ouvre = ev.find((e) => e.k === "epreuve-ouvre"); this.choisit(w1); this.pose(); this.recit = true; this.conduit(); this.etat(b, k, w); this.nomme(b, w.tirage[k] ?? w1.tirage[k] ?? null);
    // la bannière de l'épreuve prend ses lauriers
    const pres = this.devant(k); void this.plan({ ...pres, p: pres.p.clone().add(V(0.35, 0.25, 0.7)) }, pres, 700, sort); await this.an.attend(160); this.o.sound("sceau"); await this.an.joue(340, (u) => { b.lau = u; }, elan); const cx = V((k - 2) * PAS, TRINGLE - 0.68, FOND + 0.2); this.eclats(cx, 18, 1.9, T.or); this.onde(cx, T.or, 2.6, 0.5); await this.an.attend(160);
    // puis elle lâche ses couronnes, une par une, vers chaque colonne
    void this.va(this.vueDe(), 460, doux); await this.an.attend(180); const vus = parts.filter((e) => this.vus.includes(e.s!)), groupe = this.r.r.niveau === "legere" ? 3 : vus.length > 5 ? 2 : 1, vols: Promise<void>[] = [], serre = Math.min(95, 420 / Math.max(1, ...vus.map((e) => Math.ceil((e.n ?? 0) / groupe)))); let d = 0;
    for (const e of vus) { const c = this.col.get(e.s!)!, n = e.n ?? 0, lots = Math.ceil(n / groupe), h0 = c.h; for (let j = 0; j < lots; j++) vols.push(this.vole(cx, c, e.s!, d + j * serre, () => { c.h = MathUtils.lerp(h0, this.haut(w1.pts[e.s!]!), (j + 1) / lots); })); d += Math.min(90, 270 / vus.length); }
    await Promise.all(vols); await this.an.attend(60); const tete = Math.max(...w1.pts); for (const e of vus) { const a = this.gens.get(e.s!)!, n = e.n ?? 0, p = V(this.col.get(e.s!)!.x, a.g.position.y + 1.72, 0.7); this.dis("couronnes", p, n, e.s); if (n) { const mene = w1.pts[e.s!] === tete; a.passe(mene || e.s === me ? a.fete : "bravo"); a.humeur = "joie"; } else { a.passe("oups"); a.humeur = "moue"; } } this.foule?.acclame(1.6); this.o.sound("juste"); await this.an.attend(ouvre ? 540 : 480, true);
    if (!ouvre) { await this.finale(w1); return; }
    // la suivante se déroule
    const s = ouvre.n! - 1, q = this.ban[s]!; this.nomme(q, w1.tirage[s] ?? null); await this.va(this.devant(s), 440, doux); this.o.sound("porte"); await this.an.joue(420, (u) => { q.k = 0.13 + 0.87 * u; }, entre); this.o.sound("carte"); await this.an.joue(300, (u) => { q.emb = u; }, elan); const z = V((s - 2) * PAS, TRINGLE - 0.68, FOND + 0.2); this.eclats(z, 14, 1.6, T.or); this.dis("epreuve", V((s - 2) * PAS, TRINGLE - 1.75, FOND + 0.2), s + 1); await this.an.attend(500, true);
  }
  private async vole(de: Vector3, c: Colonne, i: number, retard: number, la: () => void) {
    await this.an.attend(retard); if (this.mort) return; const x = this.piece(this.G.petite!, this.mat, { ombre: false, reflet: false }), R = this.rnd, f = lance(de.clone().add(V(R(-0.15, 0.15), R(-0.15, 0.15), 0)), V(c.x, c.h + 1.66, c.z), 0.9), v = V(), w = R(5, 9); this.s.add(x); await this.an.joue(440, (u) => { f(u, v); x.position.copy(v); x.rotation.set(0.35 * Math.sin(u * 6), u * w, 0.3 * Math.sin(u * 5)); x.scale.setScalar(0.75 + 0.35 * Math.sin(u * Math.PI)); }, entre); this.s.remove(x); this.o.sound("piece"); this.eclats(v, 4, 1.1, T.or); const h0 = c.h; la(); const h1 = c.h; c.h = h0; void this.an.joue(170, (u) => { c.h = h0 + (h1 - h0) * u; }, sort); void i; await this.an.attend(90);
  }
  private juge(w: Vue) { const haut = Math.max(...w.pts), l = this.m.seats.map((s) => s.i).filter((i) => w.pts[i] === haut); this.gagne = this.m.me !== null && l.includes(this.m.me); this.sur = this.gagne ? this.m.me! : l[0]!; }
  /** Qui a le plus de couronnes monte sur le char ; les suivants l'accompagnent à pied. */
  private podium() {
    const me = this.m.me, w = this.w, suite = this.m.seats.map((s) => s.i).filter((i) => i !== this.sur).sort((a, b) => Number(b === me) - Number(a === me) || w.pts[b]! - w.pts[a]!).slice(0, this.large ? 4 : 2); for (const c of this.col.values()) c.m.visible = c.bord.visible = false; for (const [i, a] of this.gens) a.g.visible = i === this.sur || suite.includes(i); this.char.visible = true; this.roule(0); const a = this.enfant(this.sur); a.g.visible = true; a.place(V(0, SUR, 0.56), 0); a.passe("parade"); a.humeur = "joie"; const ou = this.large ? [V(-2.05, 0, 0.9), V(2.05, 0, 0.9), V(-2.75, 0, 0.4), V(2.75, 0, 0.4)] : [V(-1.08, 0, 1.75), V(1.08, 0, 1.75)]; suite.forEach((i, k) => { const x = this.enfant(i), p = ou[k]!; x.g.visible = true; x.place(p, p.x < 0 ? 0.55 : -0.55); x.passe(i === me ? "salut" : k % 2 ? "signe" : "bravo"); x.humeur = i === me && !this.gagne ? "calme" : "joie"; });
  }
  private async finale(w: Vue) {
    this.juge(w); this.m = { ...this.m, world: w }; const a = this.enfant(this.sur), c = this.col.get(this.sur); void this.va(this.large ? { p: V(0.3, 2.1, 6.4), c: V(0, 1.7, 0), f: this.champ(2.7, 2.1, 6.4) } : { p: V(0.2, 2.2, 7), c: V(0, 1.9, 0), f: this.champ(1.6, 2.7, 7, 24, 66) }, 700);
    // les autres colonnes rentrent sous terre ; le char arrive en roulant
    const bas = [...this.col].filter(([i, x]) => i !== this.sur && x.m.visible).map(([, x]) => ({ x, h: x.h })), h = c?.h ?? 1, dep = this.large ? -6 : -4.2; this.o.sound("porte"); this.char.visible = true; this.char.rotation.y = 0; this.roule(dep); const vient = this.an.joue(900, (u) => { this.roule(dep * (1 - u)); }, doux), de = V(c?.x ?? 0, h, c?.z ?? 0.5); await this.an.joue(480, (u) => { for (const { x, h: q } of bas) x.h = q * (1 - u) - 0.16 * u; }, entre); for (const { x } of bas) x.m.visible = x.bord.visible = false;
    for (const [i, x] of this.gens) if (i !== this.sur && x.g.visible) { x.passe("bravo"); void x.va(V(x.g.position.x < 0 ? -1.3 : 1.3, 0, 1.5), 3); } await vient; this.o.sound("saut"); a.passe("poing"); if (c) void this.an.joue(420, (u) => { c.h = h * (1 - u) - 0.16 * u; }, entre).then(() => { c.m.visible = c.bord.visible = false; }); const sur = this.sur, f = lance(de, V(0, SUR, 0.56), 1.1), v = V(); this.sur = sur; await this.an.joue(440, (u) => { f(u, v); a.g.position.copy(v); }, doux); this.fumee(V(0, 1, 0.5), 3, T.poudre, 0.3);
    this.ph = "fin"; const vue = this.vueDe(); this.pose(); this.podium(); this.eclats(V(0, 1.6, 0.9), 30, 2.8, T.or); this.onde(V(0, 1.5, 0), T.or, 7, 0.8); this.o.sound(this.gagne ? "victoire" : "defaite"); void this.va(vue, 900); this.dis("sacre", V(0, 3, 0.4), w.pts[this.sur], this.sur); if (this.foule) this.foule.joie = 1;
    if (this.gagne) { void this.confettis(PAPIERS, V(0, 0.5, 0.6), 2.6); await this.fete([], 1000, { couronne: false, moi: "parade", sol: 0 }); } else await this.an.attend(900, true);
  }
}
