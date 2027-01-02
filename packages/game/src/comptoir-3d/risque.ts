import type { comptoir } from "@p2/pedagogy/client";
import { Color, Group, type Mesh, type MeshStandardMaterial, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait } from "../trois-d/types";
import type { Commis } from "./commis";
import { FETE, OR, SceneComptoir, type Packs } from "./commun";
import { PORT } from "./lieux";
import { Monnaie } from "./monnaie";
import { BATEAUX, QUAI } from "./plan";
import type { OptionsComptoir } from "./types";

type Vue = comptoir.RisqueView; type Pick = { bateau: number } | null;
const ECUME = new Color(0.75, 0.9, 0.9), AIR = new Color(0.55, 0.6, 0.62);
type Bateau = { g: Group; coque: Mesh; fret: Mesh; drapeau: Mesh; base: Vector3; /** Éloignement du quai, de 0 à 1. */ loin: number; /** Ce qu'il prend de vent. */ vent: number; roule: number };
/**
 * L'Investissement risqué, en volume. Au port, le matin, on lance sa bourse sur le pont d'un des trois bateaux. Ceux qui ont
 * équipage prennent le large, et reviennent chargés. Un raté : la bourse retombe à ses pieds, le bateau part sans lui.
 */
export class RisqueScene extends SceneComptoir<Vue> {
  protected override jambes = true; private bateaux: Bateau[]; private foc!: Mesh; private bourses = new Map<number, Mesh>(); private argent: Monnaie; private mouettes: { g: Group; a: Mesh[]; f: number }[] = []; private vole = new Set<number>();
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, PORT); const noms = ["barge", "voilier", "navire"];
    this.bateaux = BATEAUX.map((b, i) => { const g = new Group(), base = V(b.p[0], QUAI.eau, b.p[1]), coque = this.obj(noms[i]!, g, { ombre: i < 2 }); g.position.copy(base); g.rotation.y = b.ry; this.s.add(g); const fret = this.obj("fret", g); fret.visible = false; fret.scale.setScalar(i === 2 ? 2.2 : 1.15); fret.position.set(b.pont[0], b.pont[1] + 0.02, 0); if (i === 1) { this.foc = this.obj("voile", g, { ombre: false }); this.foc.position.x = BATEAUX[1].t[0] * 0.06; } const drapeau = this.obj("drapeau", g); drapeau.position.fromArray([[1.26, 1.25, 0], [0.26, 5.1, 0], [3.22, 4.85, 0]][i]!); drapeau.scale.setScalar(i === 2 ? 1.6 : 0.8); return { g, coque, fret, drapeau, base, loin: 0, vent: 0, roule: 0 }; });
    this.argent = new Monnaie(this.s, packs.objets, this.mat, r.r.niveau === "legere" ? 40 : 80, (x, z) => this.sol(x, z));
    for (let i = 0; i < (r.r.niveau === "legere" ? 2 : 4); i++) { const g = new Group(); this.obj("mouette", g, { ombre: false }); const a = [1, -1].map((s) => { const x = this.obj("aile", g, { ombre: false }); x.scale.z = s; x.position.set(0.02, 0.05, s * 0.05); return x; }); this.s.add(g); this.mouettes.push({ g, a, f: i * 1.7 }); }
    this.pret();
  }
  protected override sol(x: number, z: number) { return x < QUAI.bord && z > -QUAI.long ? 0 : QUAI.eau - 0.3; }
  private bourse(i: number) { let b = this.bourses.get(i); if (!b) { const a = this.gens.get(i)!; b = this.obj("bourse", this.s, { mobile: true, mat: this.couleursDe(a) as MeshStandardMaterial }); this.bourses.set(i, b); } return b; }

  protected poste(k: number) { const L = this.large, l: [number, number, number][] = L ? [[-0.95, 0, 0.7], [-1.35, 0, -1.3], [-0.85, 0, -2.9], [-1.7, 0, -3.9], [-0.9, 0, -5.2], [-2.3, 0, 0.1], [-1.5, 0, -6.6], [-0.9, 0, -7.8]] : [[-0.72, 0, 0.5], [-1.02, 0, -1.6], [-0.72, 0, -3.2], [-1.35, 0, -4.4], [-0.75, 0, -5.8], [-1.7, 0, -6.8], [-0.8, 0, -8.2], [-1.3, 0, -9.6]]; const p = V(...l[k % l.length]!); return { p, vers: V(p.x + 1.1, 0, p.z + (k ? 0.9 : 1.15)) }; }
  /** Où tombe ce qu'on lance sur un bateau. */
  private pont(i: number, k = 0) { const b = BATEAUX[i]!, a = this.bateaux[i]!; return a.g.localToWorld(V(b.pont[0] + ((k % 4) - 1.5) * 0.24, b.pont[1] + 0.16, ((k * 7) % 5) * 0.09 - 0.18)); }
  places() { const libre = !this.issue; return this.bateaux.map((b, i) => this.placeDe(b.base.clone().add(V().fromArray([[0.1, 0.5, 0.95], [0.05, 1.7, 0], [-1.4, 3.6, 0]][i]!)), [0.26, 1.0, 2.0][i]!, libre)); }
  protected override choisi(pick: unknown) { return (pick as Pick)?.bateau ?? null; }
  protected pose() {
    if (this.issue) return; this.rangeGens(); if (this.joue_) return; this.vole.clear(); this.argent.efface(); for (const [i, b] of this.bateaux.entries()) { b.loin = 0; b.fret.visible = false; b.g.position.copy(b.base); b.g.visible = true; b.vent = this.w.vent === i ? 1 : 0; }
  }

  // ───── cadres ─────
  protected vueDe(): Camera {
    if (this.issue) return this.vueFin(); const L = this.large, q = this.ph === "question", at = this.accroche, f = this.champ.bind(this);
    if (q) return L ? { p: V(0.5, 2.0, 4.6), c: V(-0.1, 1.15, -1.5), f: f(1.7, 1.2, 4.6) } : { p: V(0.15, 2.0, 4.4), c: V(-0.42, 1.0, -0.6), f: f(0.72, 1.0, 4.2) };
    const b = at === null ? 0 : at * 0.06; return L ? { p: V(0.6, 2.9 + b, 6.4), c: V(0.5, 1.3 + b, -3), f: 42 } : { p: V(0.25, 3.1 + b, 6.4), c: V(0.06, 0.95 + b * 2, -3.2), f: f(1.22, 2.6, 6.2, 24, 62) };
  }
  private vueFin(): Camera {
    const L = this.large, t = this.t * 0.14; if (this.issue === "gagne") { const p = (this.moi ?? [...this.gens.values()][0]!).g.position; return { p: V(p.x + 1.7 + Math.sin(t) * 0.25, p.y + 1.35, p.z + 2.3), c: V(p.x - (L ? 0.1 : 0.15), p.y + (L ? 1.15 : 1.35), p.z), f: this.champ(0.62, L ? 0.85 : 1.1, 2.8) }; }
    const p = (this.moi ?? [...this.gens.values()][0]!).g.position; return { p: V(p.x + 0.9, p.y + 1.75, p.z + 3.1), c: V(p.x + 0.35, p.y + (L ? 1.2 : 1.5), p.z - 0.6), f: this.champ(0.78, L ? 0.9 : 1.25, 3.3) };
  }

  // ───── à chaque image ─────
  protected bouge(dt: number, t: number) {
    const pick = this.m.pick as Pick, f = this.viseur?.force ?? 0, w = this.w;
    this.bateaux.forEach((b, i) => { const k = [1, 0.8, 0.35][i]!, on = !this.joue_ && !this.issue && (this.accroche ?? pick?.bateau) === i; b.roule += ((on ? 1 : 0) - b.roule) * (1 - Math.exp(-dt * 5)); b.g.position.y = b.base.y + (Math.sin(t * 1.3 + i * 2) * 0.035 + b.roule * Math.sin(t * 3.4) * 0.03) * k * this.b; b.g.rotation.z = Math.sin(t * 1.05 + i) * 0.02 * k * this.b; b.g.rotation.x = (Math.sin(t * 0.9 + i * 1.3) * 0.03 + b.roule * Math.sin(t * 3.1) * 0.03) * k * this.b; const v = 0.35 + b.vent * 0.9; b.drapeau.rotation.y = -b.g.rotation.y + Math.sin(t * (3 + b.vent * 6) + i) * 0.3 * (0.5 + b.vent * 0.3) + 0.15; b.drapeau.rotation.z = -(1 - Math.min(1, v)) * 0.7 + Math.sin(t * 5 + i) * 0.06; if (i === 1) this.foc.rotation.y = -0.95 + Math.sin(t * 0.8) * 0.06 * this.b; if (i === 1) this.foc.scale.z = (0.35 + b.vent * 1.0) * (1 + Math.sin(t * 2.6) * 0.06 * this.b); });
    for (const m of this.mouettes) { const a = t * 0.34 + m.f, R = 4.5 + m.f; m.g.position.set(1.6 + Math.cos(a) * R, 4.4 + Math.sin(a * 1.7) * 0.5 + m.f * 0.35, -6 + Math.sin(a) * R * 0.7); m.g.rotation.y = -a - 1.57; const h = Math.sin(t * 7 + m.f * 3) * (Math.sin(t * 0.9 + m.f) > 0 ? 0.55 : 0.1); m.a[0]!.rotation.x = -h; m.a[1]!.rotation.x = h; }
    if (!this.joue_ && !this.issue) for (const [i, a] of this.gens) {
      const moi = i === this.m.me, at = moi ? this.accroche ?? pick?.bateau ?? null : (Math.floor(t * 0.28 + i * 0.7) + i) % 3, arme = moi && (f > 0.05 || this.ph === "question"); if (at !== null) a.vise.lerp(this.bateaux[at]!.g.position.clone().add(V(0, 1.1 + at * 0.6, 0)), 1 - Math.exp(-dt * 4)); else a.vise.lerp(V(0.4, 1.5, 4), 1 - Math.exp(-dt * 3));
      const q = this.poste(this.rang.get(i)!); a.face(moi && at !== null && (f > 0.05 || this.ph === "question") ? a.g.position.clone().add(V(1, 0, -0.1)) : q.vers); a.passe(arme ? "arme" : moi ? "soupese" : i % 2 ? "guette" : "soupese"); a.force += ((this.ph === "question" ? 0.75 + Math.sin(t * 2.6) * 0.06 * this.b : f) - a.force) * (1 - Math.exp(-dt * 10));
    }
    for (const [i, a] of this.gens) { a.avance(dt, t); if (this.vole.has(i)) continue; const h = a.posture, b = this.bourse(i), tenu = h === "soupese" || h === "arme" || h === "guette" || h === "jette"; b.visible = tenu && !this.issue; if (!tenu) continue; if (h === "guette") a.mains[0].localToWorld(b.position.set(0, -0.14, 0)); else a.main(b.position).add(V(0, h === "soupese" ? 0.11 : -0.04, 0.02)); b.rotation.set(0, a.g.rotation.y + 0.4, Math.sin(t * 2.6) * 0.06); }
    if (this.issue === "gagne") this.navigue(t); this.argent.avance(dt); void w;
  }
  /** La fin gagnée se joue au large : le navire file, l'écume saute à la proue. */
  private navigue(t: number) { const b = this.bateaux[2]!; if (Math.floor(t * 9) !== Math.floor((t - 0.02) * 9)) { const p = b.g.localToWorld(V(6.9, 0.25, 1.1)); this.eclats(p, 3, 2, ECUME, 1); } }
  protected override async arrive() { const v = this.vueDe(), L = this.large; for (const b of this.bateaux) b.loin = 0; await this.plan({ p: V(L ? 4.5 : 2.6, 5.6, 1.5), c: V(1.4, 2.6, -13), f: v.f + 4 }, { p: V(1.1, 4.0, 5.2), c: V(0.6, 1.7, -6) }, 1700, doux); await this.va(v, 1100, doux); }

  // ───── récits ─────
  /** La bourse part en cloche, tape le pont, se pose. */
  private async envoie(a: Commis, i: number, k: number) {
    const b = this.bourse(a.i); a.face(a.g.position.clone().add(V(1, 0, -0.35)), false); a.passe("arme"); await this.an.joue(260, (u) => { a.force = 0.5 + u * 0.5; }); a.passe("jette"); this.o.sound("papier"); await this.an.attend(90); this.vole.add(a.i); const de = a.main(), vers = this.pont(i, k), c = lance(de, vers, 1.6 + i * 1.1); b.visible = true;
    await this.an.joue(560 + i * 190, (u) => { c(u, b.position); b.rotation.set(u * 9, u * 4, 0); }, sort); this.o.sound("jeton"); const B = this.bateaux[i]!; B.roule = 1; this.fumee(vers, 1, AIR, 0.3); B.g.attach(b); b.rotation.set(0, k, 0.2);
  }
  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[], moi = this.m.me, L = this.large, rate = new Set(ev.filter((e) => e.k === "passe-pas").map((e) => e.s!)), choix = new Map(this.m.picks.map((p) => [p.seat, (p.choice as Pick)?.bateau ?? 0])); this.joue_ = true; this.conduit(); this.accroche = null; if (moi !== null && this.m.pick) choix.set(moi, (this.m.pick as { bateau: number }).bateau);
    for (const e of ev) if (e.s !== undefined && e.t !== undefined && (e.k === "passe-pas" || e.k === "debarque")) choix.set(e.s, e.t); const mien = moi === null ? null : choix.get(moi) ?? 0, a = this.moi;
    // mon lancer d'abord
    if (a && moi !== null) { if (rate.has(moi)) await this.echappe(a); else { void this.va(L ? { p: V(-2.3, 1.9, 3.3), c: V(0.5, 1.0, -2.2), f: 46 } : { p: V(-1.15, 2.2, 3.5), c: V(0.15, 1.35, -2.6 - mien! * 1.2), f: 56 }, 420); await this.envoie(a, mien!, 0); } }
    // les autres, ensemble ; qui rate garde sa bourse aux pieds
    const autres = [...this.gens.values()].filter((x) => x.i !== moi); this.conduit(); void this.va(this.vueDe(), 800); await Promise.all(autres.map(async (x, k) => { await this.an.attend(k * 90); if (rate.has(x.i)) { x.passe("rate"); return; } await this.envoie(x, choix.get(x.i) ?? 0, k + 1); }));
    // le vent se lève, les amarres tombent
    const vent = ev.find((e) => e.k === "vent")?.t ?? 0, reste = ev.find((e) => e.k === "reste-a-quai"), part = [0, 1, 2].filter((i) => ev.some((e) => e.k === "debarque" && e.t === i)); this.bateaux.forEach((b, i) => { void this.an.joue(500, (u) => { b.vent += ((i === vent ? 1 : 0.15) - b.vent) * u; }); }); const V0 = this.bateaux[vent]!; this.o.sound("eau"); this.dis("vent", V0.g.position.clone().add(V(0, [1.6, 3.2, 5.0][vent]!, 0))); for (let i = 0; i < 9; i++) this.fumee(V0.g.position.clone().add(V(-2 + i * 0.4, 1 + (i % 3) * 0.6, 0.6)), 1, AIR, 0.5); await this.an.attend(620, true);
    if (reste) { const q = this.bateaux[2]!.g.position; this.dis("quai", q.clone().add(V(-2.2, 3.4, 1.6)), reste.n, reste.o); this.o.sound("cloche"); for (const [i, k] of choix) if (k === 2 && !rate.has(i) && this.gens.has(i)) void this.rend(this.gens.get(i)!); await this.an.attend(900, true); }
    if (part.length) {
      this.o.sound("bois"); this.dis("larguez", V(0.3, 2.2, -2)); for (const x of this.gens.values()) if (!rate.has(x.i)) { x.passe("adieu"); x.vise.set(4, 1.5, -6); } await Promise.all(part.map((i) => this.an.joue(1150, (u) => this.ecarte(i, u), entre))); this.voile(1, 0.97, 0.9, 0.95); for (const i of part) for (const b of this.bourses.values()) if (b.parent === this.bateaux[i]!.g) b.visible = false;
      // le retour, chargés
      for (const i of part) this.bateaux[i]!.fret.visible = true; const gros = mien !== null && part.includes(mien) && !rate.has(moi!) ? mien : part[0]!, B = this.bateaux[gros]!; const p = B.base; void this.plan(L ? { p: V(p.x + 1.2, 2.4, p.z + 5.6), c: V(p.x - 0.4, 0.9, p.z), f: 44 } : { p: V(p.x + 0.5, 2.6 + gros * 0.9, p.z + 5.4 + gros * 1.6), c: V(p.x - 0.35 - gros * 0.5, 1.2 + gros * 0.5, p.z), f: 52 }, { p: V(p.x + 0.2, 2.1 + gros * 0.8, p.z + 4.6 + gros * 1.4) }, 1500); await Promise.all(part.map((i) => this.an.joue(950, (u) => this.ecarte(i, 1 - u), sort))); this.o.sound("chute"); this.secoue(0.25); for (let k = 0; k < 4; k++) this.eclats(V(p.x - 0.7 + k * 0.1, QUAI.eau + 0.1, p.z + 0.8 - k * 0.5), 5, 2.4, ECUME, 1);
      // l'or saute du pont au quai
      const g = ev.filter((e) => e.k === "debarque" && this.gens.has(e.s!)), ma = g.find((e) => e.s === moi); this.o.sound("pluie"); for (const i of part) { const o = this.pont(i, 1); this.lumiere(o, i === gros ? 7 : 2, OR); this.argent.jaillit(o, i === gros ? 30 : 10, this.rnd, { f: 1 + i * 0.16, large: 0.5, vers: V(-1.5 - i * 0.5, 0, 0.4), or: 0.7 }); } if (ma && a) { this.frappe(B.fret.getWorldPosition(V()), 0.5); this.dis("gain", B.fret.getWorldPosition(V()).add(V(0, 0.7 + gros * 0.5, 0)), ma.n ?? 0, moi!); await this.an.attend(780, true); const q = this.portrait(a, 2.5, 0.25, L ? 1.3 : 1.42); a.face(V(a.g.position.x + 0.8, 0, a.g.position.z + 2)); a.passe("fier"); a.vise.copy(q.p); void this.plan({ p: q.p.clone().add(V(0.3, 0.1, 0.3)), c: q.c, f: q.f }, q, 900); this.argent.jaillit(a.g.position.clone().add(V(0.5, 0.9, 0.3)), 8, this.rnd, { f: 0.7, large: 0.3 }); await this.an.attend(850, true); }
      const v = this.vueDe(); void this.plan({ p: v.p.clone().add(V(0, 0.2, 0.4)), c: v.c, f: v.f }, v, 700); for (const e of g) if (e.s !== moi) { const x = this.gens.get(e.s!)!; x.passe("salue"); this.dis("gain", this.dessus(x, 0.2), e.n ?? 0, e.s!); } await this.an.attend(g.length ? 900 : 250, true);
    }
    await this.retenue(ev, V(0.2, 2.2, -1)); if (this.fini(n)) await this.cloture(n);
  }
  private ecarte(i: number, u: number) { const b = this.bateaux[i]!; b.loin = u; b.g.position.x = b.base.x + [6, 8, 13][i]! * u; b.g.position.z = b.base.z + [0.5, -1.5, -2][i]! * u; b.g.rotation.y = BATEAUX[i]!.ry - (i < 2 ? 1.35 * Math.min(1, u * 1.6) : 0); }
  /** La bourse retombe à ses pieds : elle n'a pas quitté le quai. */
  private async echappe(a: Commis) { const b = this.bourse(a.i); await this.maladresse(a, "arme", { d: 2.9, cote: -0.1, x: 0.15, lache: () => { this.vole.add(a.i); b.position.copy(a.main()); this.lache(b, V(0.1, 0.9, 0.5), V(3, 2, 1), { r: 0.13, garde: true, sol: 0 }); } }); this.conduit(); }
  /** Le navire ne part pas : chacun rattrape sa bourse, rien n'est perdu. */
  private async rend(a: Commis) { const b = this.bourse(a.i), de = b.getWorldPosition(V()); this.s.attach(b); const c = lance(de, a.main(), 2.4); a.passe("guette"); await this.an.joue(800, (u) => { c(u, b.position); b.rotation.x = u * 8; }); this.vole.delete(a.i); this.o.sound("jeton"); a.passe("tantpis"); b.visible = false; }
  /** La fin : en mer, à la proue, pour qui a bien choisi ; sur le quai, un grand salut aux autres. */
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, a = this.moi ?? [...this.gens.values()][0]!, gagne = this.devant_(w.joueurs.map((j) => j.bourse)); for (const b of this.bourses.values()) b.visible = false; this.argent.efface(); this.voile(1, 0.97, 0.9, 1); const N = this.bateaux[2]!; N.fret.visible = true; this.issue = gagne ? "gagne" : "perdu";
    if (gagne) { N.g.position.set(4, QUAI.eau, -9); N.g.rotation.y = -0.15; N.base.copy(N.g.position); N.g.updateWorldMatrix(true, false); let k = 0; for (const x of this.gens.values()) { const q = N.g.localToWorld(x === a ? V(4.2, 1.56, 0.25) : V(2.7 - (k % 3) * 0.85, 1.56, 0.75 - Math.floor(k++ / 3) * 0.9)); x.place(q); x.face(V(q.x + (x === a ? 1.6 : 1.2), 0, q.z + 2.2), true); x.passe(x === a ? "proue" : "applaudit"); x.vise.copy(x === a ? V(q.x + 4, q.y + 1.5, q.z + 3) : a.g.position.clone().add(V(0, 1.4, 0))); } this.bateaux[0]!.g.visible = false; this.bateaux[1]!.g.position.set(-1.5, QUAI.eau, -15); }
    else { for (const b of this.bateaux.slice(0, 2)) b.g.position.x += 4; this.bateaux[1]!.g.rotation.y = 0.2; a.face(V(a.g.position.x + 1, 0, a.g.position.z + 1.6)); for (const x of this.gens.values()) { x.passe(x === a ? "tantpis" : "adieu"); x.vise.set(3, 1.6, -4); } a.vise.set(0.5, 1.4, 4); }
    this.o.sound(gagne ? "victoire" : "defaite"); const q = this.vueFin(); if (gagne) void this.confettis(FETE, a.g.position.clone().add(V(0.3, -1, 0.4)), 5); await this.plan({ p: q.p.clone().add(gagne ? V(3.2, 1.4, 2.4) : V(0.5, 0.5, 1.2)), c: q.c.clone().add(V(0, 0.2, 0)), f: q.f }, q, 1700);
  }
  protected override libere() { this.argent.detruit(); }
}
