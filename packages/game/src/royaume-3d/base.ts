import type { Look } from "@p2/pedagogy/client";
import { Color, MathUtils, SpotLight, Vector3, type MeshStandardMaterial, type Texture, type WebGLRenderTarget } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { monteLieu, reflets, type Carte, type Lieu, type PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { peint } from "../trois-d/matiere";
import { MOBILE, REFLETE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import { Courtisan, type Humeur } from "./courtisan";
import type { DitRoyaume } from "./types";

export const T = { or: new Color(1, 0.72, 0.22), flamme: new Color(1, 0.66, 0.24), rose: new Color(1, 0.26, 0.5), lagune: new Color(0.1, 0.8, 0.78), poudre: new Color(0.62, 0.5, 0.52), brume: new Color(0.62, 0.55, 0.72) } as const;
export const PAPIERS = [0xff5c93, 0xffe14a, 0x00a7a5, 0x6a3cc0, 0xfff6e6, 0xff7a2f].map((x) => new Color(x));

/**
 * Ce que partagent les modes du Royaume en volume : le jour, le soleil à travers un vitrail, la cour. Chaque mode garde
 * son lieu, son objet, son geste et sa mise en scène.
 */
export abstract class CourScene extends SceneVolume<RegleModel, RegleSound, DitRoyaume> {
  protected lieu!: Lieu; protected mat: MeshStandardMaterial; protected gens = new Map<number, Courtisan>(); protected override sonAccroche: RegleSound = "bois"; /** Force du soleil, réglée par les récits. */ protected gain = 1; private verre: WebGLRenderTarget | null = null;
  constructor(r: Rendu, protected cour: Pieces, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>, cartes: Carte[], fond = 0xd9a8bb, force = 0.5) {
    super(r, m, o); this.s.background = new Color(0xf3b7cd); this.s.environment = this.tient(reflets(r.gl, fond, cartes)).texture; this.s.environmentIntensity = force; this.mat = this.matiere();
    r.grade = { exposition: 0.6, contraste: 1.1, saturation: 1.12, ombres: [0.02, 0, 0.045], lumieres: [1.02, 1, 0.97], vignette: 0.26, halo: 0.3, grain: 0.012 }; this.c.lisere.value.setRGB(1, 0.72, 0.8).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.55, 0.3, 0.5); this.c.r1c.value.setRGB(0.5, 0.36, 0.2);
  }
  /** Monte la salle, et pose un vitrail devant le soleil : il colore tout ce qu'il éclaire, sol, habits et visages. */
  protected monte(p: Pieces, plan: PlanLieu, vitrail?: string) { this.lieu = monteLieu(this.r, this.s, this.c, p, this.temps, plan); if (vitrail) { const k = this.r.r.niveau === "legere" ? 512 : 1024; this.verre = peint(this.r.gl, k, k, vitrail, { repete: false }); (this.lieu.lampe as SpotLight & { map: Texture | null }).map = this.verre.texture; } }
  protected get moi() { return this.m.me === null ? undefined : this.gens.get(this.m.me); }
  protected enfant(i: number) { let a = this.gens.get(i); if (!a) { const x = this.m.seats[i]!; a = new Courtisan(this.cour, this.habille(x.look), this.c, this.r.r.fin, i); a.ombres(this.r.r.niveau !== "legere"); if (x.me) a.couches(MOBILE, REFLETE); a.g.rotation.y = 0; this.gens.set(i, a); this.s.add(a.g); } return a; }
  /** Deux voisins ne portent jamais la même coupe tant qu'il en reste une autre. */
  private habille(l: Look): Look { const pris = [...this.gens.values()].map((a) => a.look.outfit % 5); let k = l.outfit % 5; for (let i = 0; i < 5 && pris.includes(k); i++) k = (k + 1) % 5; return { ...l, outfit: k }; }
  protected bougeGens(dt: number, t: number) { for (const a of this.gens.values()) if (a.g.visible) a.avance(dt, t); }
  protected tous(posture: string, humeur: Humeur, garde: (i: number) => boolean = () => true) { for (const [i, a] of this.gens) if (garde(i)) { a.passe(posture); a.humeur = humeur; } }
  protected tete(i: number | undefined, h = 1.5): Vector3 { const a = i === undefined ? undefined : this.gens.get(i); return a ? a.g.position.clone().add(V(0, h, 0)) : V(0, 1.8, 0); }
  protected borne = MathUtils.clamp;
  protected override range() { this.lieu.detruit(); this.verre?.dispose(); for (const a of this.gens.values()) a.detruit(); }
}
