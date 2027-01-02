import { Color, Group, type Mesh, type MeshStandardMaterial, type Object3D, type Vector3 } from "three";
import type { SceneEvent, SceneModel, Son } from "../grand-comptoir/planche";
import { doux, droit, sort } from "../trois-d/anime";
import { monteLieu, reflets, type Carte, type Lieu, type PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, REFLETE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V, type Camera } from "../trois-d/scene";
import { Commis } from "./commis";
import type { DitComptoir, OptionsComptoir } from "./types";

export const OR = new Color(1, 0.72, 0.24), POUSSIERE = new Color(0.4, 0.29, 0.25), CIRE = new Color(0.85, 0.12, 0.06), FETE = [new Color(0.95, 0.62, 0.5), new Color(1, 0.93, 0.84), new Color(0.95, 0.72, 0.2), new Color(0.1, 0.5, 0.38), new Color(0.24, 0.12, 0.5)];
type RVB = [number, number, number];
/** Ce qui distingue un lieu : surfaces peintes, reflets, étalonnage. */
export type PlanScene = { lieu: PlanLieu; cartes: Carte[]; fond: number; env?: number; grade?: Partial<Rendu["grade"]>; lisere?: RVB; contre?: [RVB, RVB] };
export type Packs = { lieu: Pieces; gens: Pieces; objets: Pieces };

/** En image légère, seuls ces objets portent une ombre : les autres n'en coûtent pas le double. */
const OMBRES_LEGERES = new Set(["caisse", "couvercle"]);
/** La base des scènes du Grand Comptoir : un lieu, ses gens, ses objets, et les plans que tous les modes partagent. */
export abstract class SceneComptoir<W> extends SceneVolume<SceneModel, Son, DitComptoir> {
  protected lieu: Lieu; protected mat: MeshStandardMaterial; protected readonly packs: Packs; protected override sonAccroche: Son = "touche";
  protected gens = new Map<number, Commis>(); protected rang = new Map<number, number>(); protected issue: "gagne" | "perdu" | null = null; /** Un récit conduit les gens : `bouge` ne les range plus. */ protected joue_ = false;
 
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir, protected readonly P: PlanScene) {
    super(r, m, o); this.packs = packs; this.s.background = new Color(P.fond); const env = this.tient(reflets(r.gl, P.fond, P.cartes)); this.s.environment = env.texture; this.s.environmentIntensity = P.env ?? 0.9;
    this.lieu = monteLieu(r, this.s, this.c, packs.lieu, this.temps, P.lieu); this.mat = this.matiere();
    r.grade = { ...r.grade, exposition: 0.95, contraste: 1.1, saturation: 1.08, ombres: [0.012, 0, 0.03], lumieres: [1.03, 1, 0.95], vignette: 0.24, halo: 0.2, grain: 0.012, ...P.grade }; this.c.lisere.value.setRGB(...(P.lisere ?? [0.2, 0.15, 0.12])); const [a, b] = P.contre ?? [[0.3, 0.26, 0.5], [0.5, 0.32, 0.14]]; this.c.r0c.value.setRGB(...a); this.c.r1c.value.setRGB(...b);
  }
  /** L'étiquette d'un point s'écrit dessous : elle aussi reste au-dessus des commandes. */
  /** Au téléphone, une étiquette fait jusqu'à 94 pixels de large : un point trop près du bord rentre assez pour qu'elle tienne dans l'image. */
  protected override placeDe(v: Vector3, r: number, vu = true, source = false) { const q = super.placeDe(v, r, vu, source), b = 50; if (this.W < 700 && q.x > -24 && q.x < this.W + 24) q.x = Math.max(b, Math.min(this.W - b, q.x)); return q; }
  override cadre(bas: number, droite: number, panneau = 0, largeur = 1) { super.cadre(bas, droite, panneau > 0 ? panneau + 38 / Math.max(300, this.H) : 0, largeur); }
  protected get w() { return this.m.world as W; }
  /** Amplitude des petits mouvements : réduite si l'élève le demande. */
  protected get b() { return this.o.reduced ? 0.2 : 1; }
  protected get moi() { return this.m.me === null ? undefined : this.gens.get(this.m.me); }
  /** À appeler en dernier dans le constructeur d'un mode. */
  protected pret() { this.pose(); this.coupe(); }
  protected obj(nom: string, sur: Object3D | null = this.s, o: { mobile?: boolean; ombre?: boolean; mat?: MeshStandardMaterial } = {}): Mesh { const g = this.packs.objets.geo[nom]; if (!g) throw new Error(`Pas de pièce « ${nom} »`); const x = this.piece(g, o.mat ?? this.mat, { mobile: !!o.mobile, ombre: o.ombre }); if (this.r.r.niveau === "legere" && !OMBRES_LEGERES.has(nom)) x.castShadow = false; x.name = nom; const q = this.packs.objets.pivot[nom]; if (q) x.position.set(...q); sur?.add(x); return x; }
  /** Une matière à deux couleurs : peinture et garniture d'un objet. */
  protected teintee(a: string, b: string) { return this.matiere({ couleurs: [new Color(a), new Color(a), new Color(b), new Color(b)] }); }

  // ───── les gens ─────
  /** Où se tient le `k`-ième (0 : soi), et vers où il est tourné. */
  protected abstract poste(k: number): { p: Vector3; vers: Vector3 };
  /** Les jambes sont derrière un comptoir : on ne les dessine pas. */
  protected jambes = false;
  /** Combien il faut dessiner de joueurs, même en image légère : ceux qu'on peut viser. */
  protected presents = 0;
  protected rangeGens(net = !this.joue_) {
    const l = [...this.m.seats].sort((a, b) => Number(b.me) - Number(a.me)).slice(0, Math.max(this.presents, this.r.r.agents)), niv = this.r.r.niveau;
    l.forEach((x, k) => { let a = this.gens.get(x.i); if (!a) { a = new Commis(this.packs.gens, x.look, this.c, this.r.r.fin, x.i); a.jambes = this.jambes; if (k < 1) a.ombre(true); else if (niv === "legere") a.ombre(false); else a.silhouette(niv === "haute" && this.jambes); if (niv === "haute" && k < 1) a.couches(REFLETE); if (k === 0) a.couches(MOBILE); this.gens.set(x.i, a); this.rang.set(x.i, k); this.s.add(a.g); } const q = this.poste(k); if (net) { a.place(q.p); a.face(q.vers, true); } });
  }
  /** Le dessus de la tête, dans le monde : où écrire un mot. */
  protected dessus(a: Commis, h = 0.34) { return a.tete.getWorldPosition(V()).add(V(0, h, 0)); }

  // ───── plans partagés ─────
  /** Un cadre sur un visage : `cote` tourne autour de lui, `d` la distance. */
  protected portrait(a: Commis, d = 1.7, cote = 0.35, haut = 1.5): Camera { const p = a.g.position, k = a.g.rotation.y + cote; return { p: V(p.x + Math.sin(k) * d, p.y + haut + 0.06, p.z + Math.cos(k) * d), c: V(p.x, p.y + haut - 0.07, p.z), f: this.large ? 34 : 46 }; }
  /** Raté : l'élan, l'outil qui glisse, la grimace. Rien ne part, rien ne bouge ailleurs. */
  protected async maladresse(a: Commis, geste: string, o: { at?: Vector3; /** Hauteur du visage : plus bas s'il est assis. */ haut?: number; d?: number; cote?: number; /** Décale le cadre, pour garder l'objet à l'image. */ x?: number; /** Ce qui lui échappe des mains, à l'instant du raté. */ lache?: () => void } = {}) {
    this.conduit(); const d = V(o.x ?? 0), q = this.portrait(a, o.d ?? 2.2, o.cote ?? 0.4, (o.haut ?? 1.5) + (this.large ? -0.06 : 0.02)); void this.va({ p: q.p.add(d), c: q.c.add(d), f: q.f }, 460, sort); a.passe(geste); await this.an.joue(620, (k) => { a.force = k * 0.62; }, droit, true); a.force = 0; this.o.sound("rate"); o.lache?.(); if (o.at) { this.eclats(o.at, 5, 1.6, POUSSIERE); this.fumee(o.at, 2, POUSSIERE, 0.25); }
    a.passe("rate"); this.dis("rate", this.dessus(a)); await this.va({ p: this.portrait(a, (o.d ?? 2.2) * 0.8, (o.cote ?? 0.4) * 0.5, (o.haut ?? 1.5) + (this.large ? -0.04 : 0.06)).p.add(d) }, 1200, doux); this.libre = false;
  }
  /** La dernière manche vient de se jouer : le serveur n'en ouvre pas d'autre. */
  protected fini(n: SceneModel) { return (n.world as { round: number }).round === (this.m.world as { round: number }).round; }
  /** Suis-je dans la première moitié de la salle ? Sans joueur : oui. */
  protected devant_(scores: readonly number[]) { const moi = this.m.me; return moi === null || scores.filter((x) => x > scores[moi]!).length < Math.max(1, Math.floor(scores.length / 2)); }
  /** Les deux couleurs de l'habit de quelqu'un : ce qu'il tient les porte. */
  protected couleursDe(a: Commis) { return this.matiere({ couleurs: a.teintes }); }
  /** Le mot « rien n'avance » quand l'équipe attend une vraie bonne réponse. */
  protected async retenue(ev: SceneEvent[], v: Vector3) { if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", v); await this.an.attend(900, true); } }
  protected override apres() { this.joue_ = false; }
  protected override range() { for (const a of this.gens.values()) a.detruit(); this.lieu.detruit(); this.libere(); }
  protected libere(): void {}
}
export { Group };
