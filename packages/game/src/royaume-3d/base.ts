import type { Look } from "@p2/pedagogy/client";
import { Color, MathUtils, Mesh, SpotLight, Vector3, type MeshStandardMaterial, type Texture, type WebGLRenderTarget } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { monteLieu, reflets, type Carte, type Lieu, type PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { peint } from "../trois-d/matiere";
import { MOBILE, REFLETE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import { Courtisan, type Humeur } from "./courtisan";
import { Foule, type Siege } from "./foule";
import type { DitRoyaume } from "./types";

export const T = { or: new Color(1, 0.72, 0.22), flamme: new Color(1, 0.66, 0.24), rose: new Color(1, 0.26, 0.5), lagune: new Color(0.1, 0.8, 0.78), poudre: new Color(0.62, 0.5, 0.52), brume: new Color(0.62, 0.55, 0.72) } as const;
export const PAPIERS = [0xff5c93, 0xffe14a, 0x00a7a5, 0x6a3cc0, 0xfff6e6, 0xff7a2f].map((x) => new Color(x));

/**
 * Ce que partagent les modes du Royaume en volume : le jour, le soleil à travers un vitrail, la cour. Chaque mode garde
 * son lieu, son objet, son geste et sa mise en scène.
 */
export abstract class CourScene extends SceneVolume<RegleModel, RegleSound, DitRoyaume> {
  protected lieu!: Lieu; protected mat: MeshStandardMaterial; protected gens = new Map<number, Courtisan>(); protected override sonAccroche: RegleSound = "bois"; /** Force du soleil, réglée par les récits. */ protected gain = 1; private verre: WebGLRenderTarget | null = null; protected foule: Foule | null = null; private grande: Mesh | null = null; private coiffe = -1; private couronne = true; private canons: Mesh[] = []; private salve = 0;
  constructor(r: Rendu, protected cour: Pieces, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>, cartes: Carte[], fond = 0xd9a8bb, force = 0.5) {
    super(r, m, o); this.s.background = new Color(0xf3b7cd); this.s.environment = this.tient(reflets(r.gl, fond, cartes)).texture; this.s.environmentIntensity = force; this.mat = this.matiere();
    r.grade = { exposition: 0.6, contraste: 1.1, saturation: 1.12, ombres: [0.02, 0, 0.045], lumieres: [1.02, 1, 0.97], vignette: 0.26, halo: 0.3, grain: 0.012 }; this.c.visage.value = 0.27; this.c.lisere.value.setRGB(1, 0.72, 0.8).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.55, 0.3, 0.5); this.c.r1c.value.setRGB(0.5, 0.36, 0.2);
  }
  /** Monte la salle, et pose un vitrail devant le soleil : il colore tout ce qu'il éclaire, sol, habits et visages. */
  protected installe(p: Pieces, plan: PlanLieu, vitrail?: string) { this.lieu = monteLieu(this.r, this.s, this.c, p, this.temps, plan); if (vitrail) { const k = this.r.r.niveau === "legere" ? 512 : 1024; this.verre = peint(this.r.gl, k, k, vitrail, { repete: false }); (this.lieu.lampe as SpotLight & { map: Texture | null }).map = this.verre.texture; } }
  protected get moi() { return this.m.me === null ? undefined : this.gens.get(this.m.me); }
  protected enfant(i: number) { let a = this.gens.get(i); if (!a) { const x = this.m.seats[i]!; a = new Courtisan(this.cour, this.habille(x.look), this.c, this.r.r.fin, i); a.ombres(this.r.r.niveau !== "legere"); if (x.me) a.couches(MOBILE, REFLETE); a.g.rotation.y = 0; this.gens.set(i, a); this.s.add(a.g); } return a; }
  /** Sur ordinateur, nos commandes sont rangées dans le coin gauche : la caméra n'a rien à éviter au milieu. */
  override cadre(bas: number, droite: number, panneau = 0, largeur = 1) { const p = this.W >= 900 && this.W >= this.H ? 0 : panneau; super.cadre(bas, droite, p, largeur); this.panneau = Math.max(0, Math.min(0.56, p)); /* nos planches à trois rangées dépassent les 45 % du code commun sur un petit téléphone */ }
  /** Deux voisins ne portent jamais la même coupe tant qu'il en reste une autre. */
  private habille(l: Look): Look { const pris = [...this.gens.values()].map((a) => a.look.outfit % 5); let k = l.outfit % 5; for (let i = 0; i < 5 && pris.includes(k); i++) k = (k + 1) % 5; return { ...l, outfit: k }; }
  protected bougeGens(dt: number, t: number) { for (const a of this.gens.values()) if (a.g.visible) a.avance(dt, t); }
  protected tous(posture: string, humeur: Humeur, garde: (i: number) => boolean = () => true) { for (const [i, a] of this.gens) if (garde(i)) { a.passe(posture); a.humeur = humeur; } }
  protected tete(i: number | undefined, h = 1.5): Vector3 { const a = i === undefined ? undefined : this.gens.get(i); return a ? a.g.position.clone().add(V(0, h, 0)) : V(0, 1.8, 0); }
  /** Le public, et de quoi faire la fête. */
  protected assemble(p: Pieces, l: Siege[]) { this.foule = new Foule(p, (couleurs) => this.matiere({ couleurs }), this.s, l, this.r.r.niveau); const x = this.piece(p.geo.grande!, this.mat, { reflet: false }); x.visible = false; this.grande = x; this.s.add(x); for (const s of [-1, 1]) { const c = this.piece(p.geo.canon!, this.mat, { mobile: false, reflet: false }); c.visible = false; c.rotation.z = -s * 0.22; this.canons.push(c); this.s.add(c); } }
  /**
   * La victoire : la cour accourt autour de l'élève, le public se lève, la grande couronne descend sur sa tête (dans la salle du trône et au jardin : ailleurs, le lieu a sa propre fin) et les
   * canons tirent leurs papiers tant que l'écran de fin est là. `autour` : des places de part et d'autre, dans le monde.
   */
  protected async fete(autour: Vector3[], ms = 1500, x0: { couronne?: boolean; /** Posture du gagnant, et de ceux qui l'entourent. */ moi?: string; eux?: string; /** Hauteur où sont posés les canons, s'il est monté sur quelque chose. */ sol?: number } = {}) {
    const a = this.moi; if (!a) return; if (this.foule) this.foule.joie = 1; const l = [...this.gens].filter(([i, x]) => i !== this.m.me && x.g.visible); l.forEach(([, x], k) => { const v = autour[k]; x.humeur = "joie"; if (v && !this.o.reduced) { x.passe("bravo"); void x.va(v, 2.6).then(() => { const u = Math.atan2(a.g.position.x - v.x, 1.6) * 0.5; x.face(v.clone().add(new Vector3(Math.sin(u), 0, Math.cos(u)))); x.passe(x0.eux ?? x.fete); }); } else x.passe(x0.eux ?? x.fete); });
    a.passe(x0.moi ?? a.fete); a.humeur = "joie"; this.couronne = x0.couronne !== false; this.canons.forEach((c, k) => { const s = k ? 1 : -1; c.position.set(a.g.position.x + s * 1.5, x0.sol ?? a.g.position.y, a.g.position.z + 0.75); c.visible = true; }); this.coiffe = 0; this.salve = 0.35; await this.an.attend(ms, true);
  }
  /** Couronne, papiers et public, à chaque image. */
  protected bougeFete(dt: number, t: number) {
    this.foule?.avance(dt, t, this.o.reduced); const a = this.moi, g = this.grande; if (this.coiffe < 0 || !a || !g) return; this.coiffe = Math.min(1, this.coiffe + (this.o.reduced ? 1 : dt / 1.15)); a.tete.updateWorldMatrix(true, false); const k = this.coiffe, c = k < 0.72 ? (k / 0.72) ** 2 : 1 - Math.abs(Math.sin(((k - 0.72) / 0.28) * Math.PI)) * 0.09; g.visible = this.couronne; a.tete.getWorldQuaternion(g.quaternion); g.position.set(0, 0.205, -0.01).applyQuaternion(g.quaternion).add(a.tete.getWorldPosition(new Vector3())); g.position.y += (1 - c) * 2.4; if (k < 0.72) g.rotateY((1 - k) * 5);
    if (this.o.reduced || (this.salve -= dt) > 0) return; this.salve = 1.25; this.o.sound("carte"); const R = this.rnd; for (const [i, x] of this.canons.entries()) { const s = i ? 1 : -1, b = x.position.clone().add(V(-s * 0.14, 0.62, 0)), n = Math.ceil(26 * this.r.r.eclats); this.eclats(b, 5, 2.4, T.or); for (let j = 0; j < n; j++) this.part.jette({ p: b.clone(), v: V(-s * R(0.1, 1.5), R(3.2, 5.6), R(-0.5, 0.9)), vie: R(2, 3.4), taille: R(0.05, 0.1), c: PAPIERS[(j + i) % PAPIERS.length]!, sorte: 3, poids: 0.3, frein: 1.1 }); }
  }
  protected borne = MathUtils.clamp;
  protected override range() { this.lieu.detruit(); this.foule?.detruit(); this.verre?.dispose(); for (const a of this.gens.values()) a.detruit(); }
}
