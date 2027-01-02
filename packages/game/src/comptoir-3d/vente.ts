import type { comptoir } from "@p2/pedagogy/client";
import { Color, Group, type Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Visee } from "../trois-d/types";
import { Commis } from "./commis";
import { CIRE, FETE, OR, POUSSIERE, SceneComptoir, type Packs } from "./commun";
import { SALLE_DES_VENTES } from "./lieux";
import { EP, Monnaie, RAYON } from "./monnaie";
import { CAISSE, CHAIRE, COMPTOIR, GRADIN, PLATEAU, TAS } from "./plan";
import { PIECES, type OptionsComptoir } from "./types";

/** Échelle d'une petite caisse. */
const PETITE = 0.37;
type Vue = comptoir.VenteView; type Pick = { mise: number } | { ouvre: true; porteur: boolean } | { petite: number } | null;
/** La peinture des cadres, d'après la matière du lot. */
const PEINTURE: Record<string, [string, string]> = { MATH: ["#4a33a8", "#ffd7b8"], FRENCH: ["#c92a14", "#fff0dc"], SCIENCE: ["#0f7a60", "#f0c04a"], HISTORY: ["#a8541c", "#ffe0b0"], ENGLISH: ["#2a5aa8", "#ffd7b8"], CIVICS: ["#8a2a6a", "#f6d6a0"], GEOGRAPHY: ["#1c7f8a", "#ffe0b0"], PHYSICS: ["#274c9a", "#f0c04a"], CHEMISTRY: ["#4c8a1e", "#fff0dc"] }, AUTRES: [string, string][] = Object.values(PEINTURE) as [string, string][];
const peinture = (s: string): [string, string] => PEINTURE[s] ?? AUTRES[[...s].reduce((n, c) => n + c.charCodeAt(0), 0) % AUTRES.length]!;
const Y = COMPTOIR.y, CROCHET = CAISSE.h / 2 + 0.66;

/** Une caisse, son couvercle qui bascule, son cachet, ses pierres. */
class Caisse {
  readonly g = new Group(); readonly couvercle: Mesh; readonly cachet: Mesh | null; readonly tresor: Mesh; private pierres: { vive: Mesh; pale: Mesh }[] = []; teintes: Color[] = []; ouvre = 0; tremble = 0; /** Avancée de l'ouverture forcée, de 0 à 1. */ bailleV = 0;
  constructor(f: (nom: string, sur: Group, mobile?: boolean) => Mesh, grande: boolean) {
    f("caisse", this.g, true); this.couvercle = f("couvercle", this.g, true); this.tresor = f("tresor", this.g); this.tresor.position.set(0, CAISSE.h * 0.3, 0); this.tresor.visible = false; this.cachet = grande ? f("cachet", this.g, true) : null; this.cachet?.position.set(0, 0.06, CAISSE.p / 2 + 0.012);
    if (grande) { const p = f("plaque", this.g); p.position.set(0, -CAISSE.h * 0.345, CAISSE.p / 2 + 0.03); for (const x of [-0.125, 0, 0.125]) { const vive = f("pierre", this.g), pale = f("pierre-pale", this.g); for (const q of [vive, pale]) { q.position.set(x, -CAISSE.h * 0.345, CAISSE.p / 2 + 0.05); q.castShadow = false; } this.pierres.push({ vive, pale }); } }
  }
  /** Le cachet dit entre quelles bornes : pierres vives jusqu'à `de`, pâles jusqu'à `a`. */
  borne(de: number, a: number) { this.pierres.forEach((p, i) => { p.vive.visible = i < de; p.pale.visible = i >= de && i < a; }); }
  avance(t: number, b: number) { const x = this.tremble * b; this.couvercle.rotation.x = -this.ouvre * 2.05 - this.bailleV * 0.16 * (1 + 0.2 * Math.sin(t * 50)); this.tresor.visible = this.ouvre > 0.05; if (x > 0.001) { this.g.rotation.z = Math.sin(t * 46) * 0.035 * x; this.g.rotation.x = Math.sin(t * 39 + 1) * 0.02 * x; } else if (this.tremble === 0) { this.g.rotation.x *= 0.8; } }
}

/**
 * La Vente aux enchères, en volume. La caisse pend au palan, son cachet sous le soleil ; on pousse ses pièces sur le
 * plateau de mise. Le maillet tombe, la caisse descend chez qui l'emporte, et c'est au pied-de-biche, sur une bonne
 * réponse, qu'elle s'ouvre. Un raté : l'outil glisse, la caisse reste close, personne ne perd rien de plus.
 */
export class VenteScene extends SceneComptoir<Vue> {
  private palan = new Group(); private lot: Caisse; private elingue: Mesh; private petites: Caisse[]; private voisines = new Map<number, Caisse>(); private plateau: Mesh; private argent: Monnaie; private dame: Commis; private cires: Mesh[] = []; private compte: [number, number, number] = [0, 0, 0]; private pris: number | null = null; private chez: number | null = null; private ballant = 0; private pendule = { x: 0, v: 0 }; private tinte = 0; private rendu_ = false; private lotCle = "";
  private readonly haut = V(0, 2.78 + CROCHET, -1.2);
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, SALLE_DES_VENTES); const w = this.w;
    this.lot = this.cree(peinture(w.lot.subject), true); this.elingue = this.obj("elingue", this.lot.g); this.s.add(this.palan); this.obj("chaine", this.palan, { ombre: false }); this.palan.position.copy(this.haut); this.palan.add(this.lot.g); this.lot.g.position.y = -CROCHET;
    this.petites = [0, 1].map((i) => { const c = this.cree(peinture(w.petites[i]?.subject ?? "x"), false); c.g.scale.setScalar(PETITE); this.s.add(c.g); return c; });
    this.plateau = this.obj("plateau"); this.plateau.position.set(PLATEAU[0], Y, PLATEAU[1]); this.argent = new Monnaie(this.s, packs.objets, this.mat, r.r.niveau === "legere" ? 46 : 90, (x, z) => this.sol(x, z), (k) => { if (this.t > this.tinte) { this.tinte = this.t + 0.07; this.o.sound(k > 0.5 ? "jeton" : "touche"); } });
    const q = CHAIRE; this.dame = new Commis(packs.gens, { hair: 3, hairColor: 5, skin: 1, eyes: 2, mark: 3, outfit: 3 }, this.c, r.r.fin, 99, { coupe: 1, couleurs: ["#d9d0cc", "#4b2a86", "#e9b23c", "#7a4630"] }); this.dame.jambes = false; this.dame.ombre(r.r.niveau !== "legere"); this.dame.place(V(q.x - 0.02, q.y, q.z - 0.06)); this.dame.face(V(0.3, 0, 4), true); this.dame.passe("preside"); this.dame.prend(packs.objets.geo.marteau!); this.s.add(this.dame.g); const so = this.obj("socle"); so.position.set(q.x + 0.1, q.y + 1.07, q.z + 0.56);
    for (let i = 0; i < 3; i++) { const c = this.obj(`cire-${i}`, this.s, { mobile: true }); c.visible = false; this.cires.push(c); } this.pret();
  }
  protected override sol(x: number, z: number) { const a = Math.abs(x), d = z - (a > COMPTOIR.aile ? -(a - COMPTOIR.aile) * Math.tan(COMPTOIR.angle) : 0); return a < 3.2 && d > COMPTOIR.dos - 0.05 && d < COMPTOIR.face + 0.04 ? Y : 0; }

  // ───── places ─────
  protected poste(k: number) {
    const L = this.large, g = GRADIN.y, l: [number, number, number][] = L ? [[0, 0, -0.4], [-1.52, 0, -0.78], [1.5, 0, -0.78], [-0.74, g, -2.18], [0.66, g, -2.18], [-1.95, g, -2.2], [-2.5, 0, -1.08], [2.5, 0, -1.08]] : [[0, 0, -0.4], [-0.88, 0, -0.66], [0.88, 0, -0.66], [-0.6, g, -2.18], [0.5, g, -2.18], [-1.5, g, -2.2], [-1.9, 0, -0.9], [1.9, 0, -0.9]]; const p = V(...l[k % l.length]!); return { p, vers: V(p.x * 0.35, 0, p.z + 3) };
  }
  /** Où la caisse se pose, devant quelqu'un. Au gradin, du côté extérieur : sinon l'or des autres semble sortir de la mienne. */
  private devant(k: number) { const { p } = this.poste(k); const s = p.x > 0.1 ? -1 : 1; return p.y > 0.1 ? { p: V(p.x - s * 0.38, p.y + 0.97, GRADIN.z + 0.02), e: 0.38, ry: s * 0.12 } : k === 0 ? { p: V(0.43, Y, 0.22), e: 0.54, ry: -0.3 } : { p: V(p.x + s * 0.38, Y, p.z + 0.62), e: 0.46, ry: -s * 0.3 }; }
  private posee(k: number) { const d = this.devant(k); return { v: d.p.clone().add(V(0, (CAISSE.h / 2) * d.e, 0)), ...d }; }
  private petitP(i: number) { return V(i ? 0.43 : -0.43, Y + (CAISSE.h / 2) * PETITE, 0.3); }

  protected pose() {
    if (this.issue) return; const w = this.w, pick = this.m.pick as Pick, net = !this.joue_; this.rangeGens(); const cle = `${w.vente}`, enchere = w.phase === "enchere";
    if (cle !== this.lotCle) { this.lotCle = cle; this.lot.ouvre = 0; this.lot.bailleV = 0; this.lot.cachet!.visible = enchere; this.peins(this.lot, w.lot.subject); this.petites.forEach((c, i) => { c.ouvre = 0; this.peins(c, w.petites[i]?.subject ?? "x"); }); for (const c of this.voisines.values()) { c.ouvre = 0; } this.chez = null; }
    this.lot.borne(w.lot.dur ?? w.lot.de, w.lot.dur ?? w.lot.a); if (!enchere) { this.lot.cachet!.visible = false; if (this.chez === null) this.chez = this.gagnant(w); }
    const seul = !enchere && !w.gagne && this.m.me !== null; this.petites.forEach((c, i) => { c.g.visible = seul; if (net) { c.g.position.copy(this.petitP(i)); c.g.rotation.y = i ? -0.22 : 0.22; c.g.scale.setScalar(PETITE); } });
    if (net) this.posePalan(enchere ? null : this.chez); this.plateau.visible = enchere;
    if (enchere && net) { this.argent.efface(); for (const c of this.voisines.values()) c.g.visible = false; } // les pièces : trois tas devant soi, la mise sur le plateau
    const mise = enchere && pick && "mise" in pick ? pick.mise : 0; this.composition(mise); if (!enchere) this.argent.range([], true); else this.argent.range(this.rangees(w.bourse - mise), !this.rendu_); this.rendu_ = true;
  }
  /** Une caisse et ses deux couleurs, qui changent avec la matière du lot. */
  private cree(sujet: [string, string], grande: boolean) { const [a, b] = sujet, l = [new Color(a), new Color(a), new Color(b), new Color(b)] as [Color, Color, Color, Color], mat = this.matiere({ couleurs: l }), c = new Caisse((nom, sur, mobile = false) => this.obj(nom, sur, { mobile, mat }), grande); c.teintes = l; return c; }
  private peins(c: Caisse, sujet: string) { const [a, b] = peinture(sujet); c.teintes.forEach((x, i) => x.set(i < 2 ? a : b)); }
  /** Pose d'un coup le palan : caisse pendue, ou posée chez quelqu'un. */
  private posePalan(chez: number | null) { const k = chez === null ? undefined : this.rang.get(chez); this.lot.g.rotation.set(0, 0, 0); if (chez === null) { this.palan.position.copy(this.haut); this.accrocheLot(true); this.lot.g.scale.setScalar(1); this.lot.g.position.set(0, -CROCHET, 0); this.lot.g.visible = true; return; } this.accrocheLot(false); this.palan.position.copy(this.haut).add(V(0, 1.6, 0)); if (k === undefined) { this.lot.g.visible = false; return; } const d = this.posee(k); this.lot.g.visible = true; this.lot.g.position.copy(d.v); this.lot.g.scale.setScalar(d.e); this.lot.g.rotation.y = d.ry; }
  private accrocheLot(oui: boolean) { this.elingue.visible = oui; if (oui) this.palan.add(this.lot.g); else this.s.add(this.lot.g); }
  private gagnant(w: Vue) { if (this.m.me !== null && w.gagne) return this.m.me; const l = w.joueurs.flatMap((j, i) => (j.gagne ? [i] : [])); return l.find((i) => this.rang.has(i)) ?? l[0] ?? null; }
  /** Garde les pièces telles qu'on les a poussées ; refait l'appoint si la mise change d'un coup. */
  private composition(n: number) { const c = this.compte, s = c.reduce((a, x, i) => a + x * PIECES[i]!, 0), d = n - s, k = PIECES.indexOf(Math.abs(d) as 5); if (!d) return; if (k >= 0 && (d > 0 || c[k]! > 0)) { c[k]! += Math.sign(d); return; } let r = n; for (const i of [2, 1, 0]) { c[i] = Math.floor(r / PIECES[i]!); r -= c[i]! * PIECES[i]!; } if (r > 0) c[0]!++; }
  private rangees(reste: number) {
    const l: { cle: string; k: 0 | 1 | 2; p: Vector3 }[] = []; for (const k of [0, 1, 2] as const) { const r = RAYON[k], e = r * EP, sur = Math.min(k === 2 ? 15 : 10, this.compte[k]), n = sur + Math.max(0, Math.min(6, Math.floor(reste / PIECES[k]))); for (let i = 0; i < n; i++) { const a = k * 2.09 + 0.6, h = n - 1 - i, s = Math.floor(i / 5), b = a + s * 0.95; l.push({ cle: `${k}-${i}`, k, p: i < sur ? V(PLATEAU[0] + Math.cos(b) * 0.115 + Math.sin(i * 7) * 0.005, Y + 0.013 + (i % 5) * e, PLATEAU[1] + Math.sin(b) * 0.1) : V(TAS[k]![0] + Math.sin(i * 5) * 0.004, Y + 0.002 + h * e, TAS[k]![1] + Math.cos(i * 4) * 0.004) }); } } return l;
  }

  // ───── points ─────
  /** Enchère : trois tas puis le plateau. Ensuite : la caisse gagnée, ou les deux petites. */
  places() {
    const w = this.w, libre = !this.issue; if (w.phase === "enchere") { const pick = this.m.pick as Pick, r = w.bourse - (pick && "mise" in pick ? pick.mise : 0); return [...TAS.map(([x, z], k) => this.placeDe(V(x, Y + 0.06, z), 0.115, libre && r >= PIECES[k]!, true)), this.placeDe(V(PLATEAU[0], Y + 0.04, PLATEAU[1]), 0.24, libre)]; }
    return w.gagne ? [this.placeDe(this.posee(0).v, 0.3, libre)] : [0, 1].map((i) => this.placeDe(this.petitP(i), 0.21, libre));
  }
  protected override choisi(pick: unknown) { const p = pick as Pick; return !p ? null : "petite" in p ? p.petite : "ouvre" in p ? 0 : null; }
  override vise(v: Visee | null) { if (!v) { this.pris = null; return super.vise(null); } if (this.w.phase === "enchere" && this.pris === null) { let b = 60; this.places().forEach((p, i) => { const d = Math.hypot(p.x - v.x0, p.y - v.y0) - p.r * 0.5; if (p.vu && p.source && d < b) { b = d; this.pris = i; } }); } return super.vise(v); }

  // ───── cadres ─────
  protected vueDe(): Camera {
    const L = this.large, w = this.w, f = this.champ.bind(this); if (this.issue) return this.vueFin();
    if (w.phase === "enchere") return L ? { p: V(0, 2.1, 4.7), c: V(0.1, 1.86, -0.9), f: f(2.2, 1.42, 5.1) } : { p: V(0, 2.16, 4.6), c: V(0, 1.97, -0.9), f: f(0.87, Math.max(1.6, 1.17 / Math.max(0.35, 0.86 - this.panneau)), 5) };
    const q = this.ph === "question", k = this.viseur?.force ?? 0; return L ? { p: V(0.3, 1.95, q ? 2.9 : 3.5 - k * 0.3), c: V(w.gagne ? 0.14 : 0, 1.42, -0.1), f: f(1.3, 0.78, 3.2) } : q ? { p: V(0.14, 2.0, 2.75), c: V(w.gagne ? 0.18 : 0, 1.47, -0.1), f: f(0.66, 0.62, 2.7) } : { p: V(0.12, 2.06, 3.4 - k * 0.3), c: V(0, 1.5, -0.2), f: f(0.78, 1.15, 3.4) };
  }
  private vueFin(): Camera { const q = this.t * 0.16, a = this.gens.get(this.chez ?? -1) ?? this.moi!, p = a.g.position; const L = this.large; return { p: V(p.x * 0.7 + Math.sin(q) * 0.35, p.y + (L ? 1.66 : 1.6), p.z + 2.9), c: V(p.x + (this.issue === "perdu" ? -Math.sign(p.x) * 0.24 : L ? 0.1 : 0.12), p.y + (L ? 1.5 : 1.78), p.z), f: this.champ(this.issue === "perdu" ? 0.66 : 0.5, L ? 0.64 : 0.8, 2.9) }; }

  // ───── à chaque image ─────
  protected bouge(dt: number, t: number) {
    const w = this.w, pick = this.m.pick as Pick, f = this.viseur?.force ?? 0, enchere = w.phase === "enchere";
    // le ballant de la caisse au bout de sa chaîne
    { const s = this.pendule; s.v += (-9.8 * s.x - 0.5 * s.v + Math.sin(t * 1.15) * 0.1 * this.b) * dt; s.x += s.v * dt; this.ballant = s.x; this.palan.rotation.z = this.ballant; this.palan.rotation.x = Math.sin(t * 0.8) * 0.012 * this.b; if (this.lot.g.parent === this.palan) this.lot.g.rotation.y = Math.sin(t * 0.45) * 0.14 * this.b; }
    if (!this.joue_ && !this.issue) for (const [i, a] of this.gens) {
      const k = this.rang.get(i)!, moi = i === this.m.me; a.vise.lerp(enchere ? V(a.g.position.x * 0.3, k ? 1.95 : 1.7, 0.4) : moi ? V(0, 1.25, 1.2) : V(a.g.position.x * 0.5, 1.3, 1), 1 - Math.exp(-dt * 4));
      if (moi && !enchere) { const pret = w.gagne || (pick && "petite" in pick) || this.accroche !== null; a.passe(pret ? "force" : "comptoir"); a.force += ((this.ph === "question" ? 0.5 + Math.sin(t * 3) * 0.05 * this.b : f * 0.8) - a.force) * (1 - Math.exp(-dt * 9)); } else if (moi && enchere) a.passe(this.pris !== null || (pick && "mise" in pick && pick.mise > 0) ? "compte" : "jauge"); else a.passe(enchere ? "jauge" : w.joueurs[i]?.gagne ? "force" : "comptoir");
      if (!moi) a.force = 0.35 + 0.15 * Math.sin(t * 1.3 + i);
    }
    // ce que chacun tient suit son geste
    for (const [i, a] of this.gens) { const h = a.posture, g = this.packs.objets.geo; a.prend(h === "jauge" || h === "leve" ? g[i === this.m.me ? "palette-or" : "palette"]! : h === "force" ? g["pied-de-biche"]! : null); a.avance(dt, t); } this.dame.vise.lerp(V(0, 1.6, 0.5), 1 - Math.exp(-dt * 3)); this.dame.avance(dt, t);
    if (!this.joue_ && !this.issue && !enchere) { const at = this.accroche ?? this.choisi(pick), g = w.gagne ? [this.lot] : this.petites; g.forEach((c, i) => { const on = at === i, v = on ? (this.ph === "question" ? 0.5 : f) : 0; c.bailleV += (v - c.bailleV) * (1 - Math.exp(-dt * 9)); c.tremble = on ? v * 0.5 : 0; if (!w.gagne) { const p = this.petitP(i); c.g.position.lerp(on ? V(p.x * 0.72, p.y, p.z - 0.02) : p, 1 - Math.exp(-dt * 7)); const e = on ? PETITE * 1.16 : this.ph === "question" && at !== null ? PETITE * 0.86 : PETITE; c.g.scale.setScalar(c.g.scale.x + (e - c.g.scale.x) * (1 - Math.exp(-dt * 7))); } }); }
    for (const c of [this.lot, ...this.petites, ...this.voisines.values()]) c.avance(t, this.b);
    // la pièce saisie suit le doigt
    if (this.pris !== null && this.viseur && enchere) { const k = this.pris, p = this.auSol(this.viseur.x, this.viseur.y, Y + 0.16) ?? V(TAS[k]![0], Y, TAS[k]![1]); this.argent.tiens(`${k}-${Math.min(k === 2 ? 15 : 10, this.compte[k as 0]!)}`, V(Math.max(-1.2, Math.min(1.2, p.x)), Y + 0.16, Math.max(0, Math.min(0.9, p.z))), 1 - Math.exp(-dt * 24)); this.plateau.scale.setScalar(1 + (this.accroche === 3 ? 0.07 : 0.03) + Math.sin(t * 9) * 0.008); } else this.plateau.scale.setScalar(1);
    for (const a of this.gens.values()) if (a.posture === "jongle") { const q = (a.duree * 1.15) % 1, h = q < 0.2 ? 0 : Math.sin(((q - 0.2) / 0.8) * Math.PI) * 0.42; this.argent.montre(2, a.main().add(V(0, 0.07 + h, 0.02)), q < 0.2 ? 0 : q * 25); } this.argent.avance(dt);
  }
  protected override async arrive() {
    this.libre = true; const L = this.large, v = this.vueDe(); this.palan.position.copy(this.haut).add(V(0, 2.4, 0)); this.dame.passe("crie"); void this.an.joue(1900, (k) => { this.palan.position.y = this.haut.y + 2.4 * (1 - k); }, sort).then(() => { this.pendule.v += 0.5; this.o.sound("bois"); });
    await this.plan({ p: V(L ? -2.2 : -0.9, 3.9, 2.6), c: V(0.7, 2.5, -3.2), f: v.f + 4 }, { p: V(0, 2.9, 3.7), c: V(0.2, 2.2, -1.6) }, 1500, doux); this.dame.passe("preside"); await this.va(v, 1100, doux);
  }

  // ───── récits ─────
  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[]; this.joue_ = true; this.conduit(); this.accroche = null; if (ev.some((e) => e.k === "cachet-rompu")) await this.marteau(ev, n); else await this.ouvertures(ev); await this.retenue(ev, V(0, 2.2, -0.5)); if (this.w.phase === "epreuve" && this.w.vente >= this.w.ventes) await this.cloture(n);
  }
  /** Le maillet : les palettes se lèvent, la salle retient son souffle, la caisse descend chez qui l'emporte. */
  private async marteau(ev: SceneEvent[], n: SceneModel) {
    const w = n.world as Vue, L = this.large, vus = [...this.gens.entries()], sien = ev.filter((e) => e.k === "adjuge"), gagnant = sien.length ? this.gagnant(w) : null, a = gagnant === null ? undefined : this.gens.get(gagnant), dame = this.dame, dur = ev.find((e) => e.k === "cachet-rompu")?.n ?? 1;
    this.chez = gagnant; void this.va(L ? { p: V(0, 2.1, 4.3), c: V(0, 1.95, -1.1), f: 42 } : { p: V(0, 2.1, 4.5), c: V(0, 2.16, -1.2), f: this.champ(0.88, 1.5, 5) }, 700); this.o.sound("papier");
    await Promise.all(vus.map(async ([i, g]) => { const k = this.rang.get(i)!, m = w.joueurs[i]?.mise ?? 0; await this.an.attend(k * 110); g.vise.copy(V(0.3, 2.2, 1)); if (m > 0) { g.passe("leve"); this.dis("mise", g.g.localToWorld(V(0.3, 1.86, 0.1)), m, i); } else g.passe("comptoir"); })); await this.an.attend(620);
    // l'appel, puis le coup
    for (const [, g] of vus) if (g.g.position.y > 0.1) g.passe("comptoir"); dame.passe("crie"); const p = dame.g.position, cadre = (d: number, x: number, y = 1.5): Camera => ({ p: V(p.x + x, p.y + y + 0.06, p.z + d), c: V(p.x - 0.02, p.y + 1.4, p.z), f: L ? 36 : 48 }); void this.plan(cadre(2.5, 0.62), { p: cadre(2.15, 0.28, 1.44).p }, 1700, droit); this.dis("une", this.dessus(dame, 0.12)); this.o.sound("cloche"); await this.an.attend(720, true); this.dis("deux", this.dessus(dame, 0.12)); this.o.sound("cloche"); await this.an.attend(680, true);
    dame.passe("adjuge"); await this.an.attend(400, true); const so = V(CHAIRE.x + 0.1, CHAIRE.y + 1.12, CHAIRE.z + 0.56); this.argent.range([]); this.plateau.visible = false; this.o.sound("marteau"); this.secoue(0.42); this.frappe(so, 0.5); this.eclats(so, 14, 2.6, OR); this.fumee(so, 2, POUSSIERE, 0.16); this.lumiere(so, 5, OR); this.dis(a || sien.length ? "adjuge" : "invendue", this.dessus(dame, 0.16)); await this.an.attend(560, true); dame.passe("preside");
    for (const [i, g] of vus) if (i !== gagnant) g.passe("comptoir");
    if (gagnant === null || this.rang.get(gagnant) === undefined) { await this.sceau(dur, w, null); if (sien.length) await this.an.joue(700, (k) => { this.palan.position.y = this.haut.y + k * 2.6; }, entre); return; }
    // la caisse descend
    const k = this.rang.get(gagnant)!, d = this.posee(k), de = this.palan.position.clone(), vers = d.v.clone().add(V(0, CROCHET * d.e, 0)), g = this.gens.get(gagnant)!; g.vise.copy(vers); g.passe("surpris"); this.o.sound("bois"); const cam = this.cadreCaisse(k); void this.plan({ p: cam.p.clone().add(V(0.5, 0.7, 1.1)), c: V(vers.x * 0.7, 2.1, -0.4), f: cam.f + 5 }, cam, 1200, doux);
    await this.an.joue(950, (u) => { const e = doux(u); this.palan.position.set(de.x + (vers.x - de.x) * e, de.y + (vers.y - de.y) * u, de.z + (vers.z - de.z) * e); const s = 1 + (d.e - 1) * e; this.palan.scale.setScalar(s); }, entre); this.palan.scale.setScalar(1); this.accrocheLot(false); this.lot.g.position.copy(d.v); this.lot.g.scale.setScalar(d.e); this.lot.g.rotation.set(0, d.ry, 0); this.o.sound("chute"); this.secoue(0.3); for (const x of [-0.5, 0.5]) this.fumee(d.p.clone().add(V(x * d.e, 0.02, 0.24)), 2, POUSSIERE, 0.22);
    void this.an.joue(700, (u) => { this.palan.position.set(vers.x, vers.y + u * 3.4, vers.z); }, entre); g.passe("fier"); g.vise.copy(this.cur.p); await this.an.attend(420); await this.sceau(dur, w, d);
  }
  private cadreCaisse(k: number): Camera { const { p } = this.poste(k), L = this.large; return k === 0 ? { p: V(0.34, 1.92, 2.5), c: V(0.19, 1.42, -0.1), f: L ? 36 : 48 } : p.y > 0.1 ? { p: V(p.x * 0.6, p.y + 1.62, p.z + 2.9), c: V(p.x, p.y + 1.3, p.z), f: L ? 36 : 48 } : { p: V(p.x * 0.45, 1.84, p.z + 2.75), c: V(p.x, 1.38, p.z + 0.1), f: L ? 38 : 50 }; }
  /** Le cachet se brise : la vraie difficulté, et ce que vaut la caisse. */
  private async sceau(dur: number, w: Vue, d: ReturnType<VenteScene["posee"]> | null) {
    if (!d) { const c = this.haut.clone().add(V(0, -CROCHET, 0)); await this.plan({ p: V(0.5, c.y - 0.2, c.z + 3), c, f: this.large ? 34 : 46 }, { p: V(0.2, c.y - 0.1, c.z + 2.5) }, 700); }
    const c = this.lot.cachet!, o = c.getWorldPosition(V()), e = d?.e ?? 1; this.lot.tremble = 1; await this.an.attend(260); this.lot.tremble = 0; c.visible = false; this.o.sound("tampon"); this.frappe(o, 0.4); this.eclats(o, 12, 2.2, CIRE, 1); this.lumiere(o.clone().add(V(0, 0, 0.1)), 4, OR);
    this.cires.forEach((x, i) => { x.visible = true; x.scale.setScalar(e * 1.1); x.position.copy(o).add(V((i - 1) * 0.05, 0.02 * i, 0.03)); this.s.add(x); this.lache(x, V((i - 1) * 1.1, 1.9 + i * 0.3, 1.2), V(7 - i * 5, 5, 9 - i * 6), { r: 0.02, vie: 1.5 }); }); this.lot.borne(0, 0); for (let i = 1; i <= dur; i++) { await this.an.attend(130); this.lot.borne(i, i); this.o.sound("monte"); } this.dis("valeur", o.clone().add(V(0, 0.3 * e + 0.1, 0)), w.valeurs[dur - 1] ?? 0); await this.an.attend(820, true);
  }
  protected override apres(f: Fait[] = []) { void f; super.apres(); this.cires = this.cires.map((_, i) => { const c = this.obj(`cire-${i}`, this.s, { mobile: true }); c.visible = false; return c; }); }
  /** Ouvre une caisse : les clous cèdent, le couvercle bascule, l'or jaillit. */
  private async ouvre(c: Caisse, a: Commis, n: number, gros: boolean) {
    a.passe("force"); await this.an.joue(gros ? 760 : 520, (k) => { a.force = k; c.bailleV = k; c.tremble = k; }, entre); this.o.sound("verrou"); c.tremble = 0; c.bailleV = 0; const o = c.g.localToWorld(V(0, CAISSE.h * 0.4, 0)); if (gros) this.an.ralentit(0.35, 380); this.frappe(o, gros ? 0.75 : 0.4); this.secoue(gros ? 0.5 : 0.22); this.lumiere(o, gros ? 9 : 5, OR); this.eclats(o, gros ? 24 : 12, gros ? 4 : 2.6, OR); if (gros) this.volent(o, 7, [this.packs.objets.geo.eclat!], this.mat); void this.an.joue(420, (k) => { c.ouvre = k; }, elan); this.o.sound("pluie"); this.argent.jaillit(o, Math.min(gros ? 46 : 14, Math.max(6, Math.round(n / (gros ? 2 : 1)))), this.rnd, { f: gros ? 1 : 0.78, large: gros ? 0.85 : 0.5, or: gros ? 0.75 : 0.3 }); if (gros) for (let i = 0; i < 3; i++) void this.an.attend(140 * (i + 1)).then(() => { if (!this.mort) this.argent.jaillit(o, 8, this.rnd, { f: 0.9 - i * 0.12, large: 0.6, or: 0.8 }); });
  }
  private async ouvertures(ev: SceneEvent[]) {
    const moi = this.m.me, mien = ev.find((e) => e.s === moi && moi !== null && /^(caisse|petite)/.test(e.k)), a = this.moi;
    if (mien && a) {
      const gros = mien.k.startsWith("caisse"), c = gros ? this.lot : this.petites[mien.t ?? 0]!; a.vise.copy(c.g.position);
      if (!gros) { const ry = c.g.rotation.y, autre = this.petites[1 - (mien.t ?? 0)]!, de = c.g.position.clone(); void this.an.joue(360, (k) => { c.g.position.lerpVectors(de, V(0.43, Y + (CAISSE.h / 2) * 0.46, 0.22), k); c.g.scale.setScalar(PETITE + 0.09 * k); c.g.rotation.y = ry + (-0.3 - ry) * k; autre.g.scale.setScalar(PETITE * (1 - k) + 0.001); }).then(() => { autre.g.visible = false; }); }
      if (mien.k.endsWith("ratee")) { await this.maladresse(a, "force", { at: c.g.localToWorld(V(0.2, CAISSE.h * 0.5, CAISSE.p * 0.4)), d: 2.5, cote: -0.12, x: 0.2 }); this.conduit(); }
      else {
        const q = this.cadreCaisse(0); void this.plan({ p: V(-0.35, 1.74, 2.5), c: V(0.2, 1.36, -0.05), f: q.f - 2 }, { p: V(0.3, 1.82, gros ? 2.25 : 2.4), c: V(0.19, 1.44, -0.1) }, gros ? 1300 : 900, doux); await this.ouvre(c, a, mien.n ?? 0, gros); this.dis("gain", c.g.localToWorld(V(0, CAISSE.h * 1.15, 0)), mien.n ?? 0, moi!); await this.an.attend(260, true); a.vise.copy(this.cur.p); a.passe(gros ? "fier" : "jongle"); if (gros) { void this.va({ p: V(0.3, 1.84, 1.95), c: V(0.15, 1.5, -0.2), f: q.f - 4 }, 1100, doux); await this.an.attend(1250, true); } else await this.an.attend(800, true);
      }
    }
    // les autres : on ne montre que ce qui s'ouvre
    const bons = ev.filter((e) => (e.k === "caisse" || e.k === "petite") && e.s !== undefined && e.s !== moi && this.gens.has(e.s)); for (const e of ev) if (e.k.endsWith("ratee") && e.s !== undefined && e.s !== moi) this.gens.get(e.s)?.passe("rate"); if (!bons.length) { await this.an.attend(200); return; }
    const grand = bons.find((e) => e.k === "caisse"), L = this.large; for (const e of bons) if (e.k === "petite") { const k = this.rang.get(e.s!)!, d = this.posee(k), c = this.voisine(e.s!); c.g.visible = true; const q = this.poste(k).p; c.g.position.copy(d.v).setY(d.p.y + (CAISSE.h / 2) * 0.34); if (k && q.y < 0.1) c.g.position.x = q.x + Math.sign(q.x) * 0.1; /* loin de ma caisse : son or n'est pas le mien */ c.g.scale.setScalar(0.34); c.g.rotation.y = d.ry; c.ouvre = 0; }
    if (grand) { const k = this.rang.get(grand.s!)!, g = this.gens.get(grand.s!)!, q = this.cadreCaisse(k); void this.plan({ p: q.p.clone().add(V(0.5, 0.1, 0.3)), c: q.c, f: q.f }, { p: q.p }, 1100); await this.ouvre(this.lot, g, grand.n ?? 0, true); this.dis("gain", this.dessus(g), grand.n ?? 0, grand.s!); g.passe("fier"); g.vise.copy(this.cur.p); await this.an.attend(900, true); }
    const petits = bons.filter((e) => e.k === "petite"); if (!petits.length) return; const v: Camera = L ? { p: V(0, 2.15, 4.3), c: V(0, 1.55, -1.1), f: 42 } : { p: V(0, 2.2, 4.5), c: V(0, 2.3, -1.1), f: this.champ(0.9, 1.15, 5) }; void this.plan({ p: v.p.clone().add(V(0, 0.15, 0.4)), c: v.c, f: v.f }, v, 900); await Promise.all(petits.map(async (e, i) => { await this.an.attend(120 + i * 200); const g = this.gens.get(e.s!)!; await this.ouvre(this.voisine(e.s!), g, e.n ?? 0, false); this.dis("gain", this.dessus(g), e.n ?? 0, e.s!); g.passe("jongle"); })); await this.an.attend(560, true);
  }
  private voisine(s: number) { let c = this.voisines.get(s); if (!c) { c = this.cree(AUTRES[this.rang.get(s)! % AUTRES.length]!, false); this.s.add(c.g); this.voisines.set(s, c); } return c; }
  /** Dernier coup de maillet : qui a la plus grosse bourse salue, la salle applaudit sous une pluie de billets. */
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, max = Math.max(...w.joueurs.map((j) => j.bourse)), moi = this.m.me, mien = moi !== null && w.joueurs[moi]!.bourse >= max, s = mien ? moi! : w.joueurs.findIndex((j, i) => j.bourse >= max && this.gens.has(i)), a = this.gens.get(s) ?? this.moi; this.chez = a?.i ?? null; this.petites.forEach((c) => { c.g.visible = false; }); for (const c of this.voisines.values()) c.g.visible = false; if (this.lot.g.parent !== this.palan) this.lot.g.visible = this.rang.get(s) === 0 && this.lot.ouvre > 0.5;
    this.dame.passe("adjuge"); await this.an.attend(400, true); this.o.sound("marteau"); this.secoue(0.3); for (const g of this.gens.values()) { g.passe(g === a ? "salue" : "applaudit"); if (a) g.vise.copy(a.g.position).add(V(0, 1.5, g === a ? 3 : 0)); } this.issue = mien || moi === null ? "gagne" : "perdu"; this.dame.passe("applaudit"); this.o.sound(this.issue === "gagne" ? "victoire" : "defaite"); if (a) { void this.confettis(FETE, a.g.position.clone().add(V(0, -1.2, -0.7)), 6); for (const x of [-0.55, 0.55]) this.argent.jaillit(a.g.position.clone().add(V(x, 1.1, 0.5)), 12, this.rnd, { f: 1.12, large: 0.35 }); const q = this.vueFin(); await this.plan({ p: q.p.clone().add(V(-0.9, 0.5, 1.1)), c: q.c.clone().add(V(0, 0.25, 0)), f: q.f + 4 }, q, 1500); }
  }
  protected override libere() { this.dame.detruit(); this.argent.detruit(); }
}
