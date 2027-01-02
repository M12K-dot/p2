import { Color, Group, MathUtils, Mesh, Vector3, type Material, type MeshStandardMaterial } from "three";
import type { SceneModel, SoundName } from "../furtive/types";
import { doux } from "../trois-d/anime";
import { reflets, type Carte, type Lieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import { Eleve } from "./agent";
import type { DitFurtif } from "./types";

export const TEINTES = { or: new Color(1, 0.62, 0.18), chaud: new Color(1, 0.42, 0.12), encre: new Color(0x120c1c), rouge: new Color(0x8c0f05), fumee: new Color(0.2, 0.17, 0.17), vapeur: new Color(0.3, 0.28, 0.27), bleu: new Color(0.35, 0.55, 1.2), vert: new Color(0.2, 1, 0.6) } as const;
export const PAPIERS = [0xf5b400, 0xc9250f, 0x0c6b58, 0xefe6cf].map((x) => new Color(x));
/** Les couleurs des sujets, dans l'ordre : les mêmes papiers que sur les dessins. */
export const COULEURS = ["#c9250f", "#0c7a64", "#6a3f7c", "#b5651d", "#1550b4", "#b8860b"] as const;
export type Rang = [x: number, z: number, /** Cap, en radians ; absent : vers l'action. */ cap?: number];

/**
 * Ce que partagent les modes de La Classe Furtive en volume, La Cible mise à part : la classe, ses places, la fête et le
 * dépit de la fin. Chaque mode garde son lieu, son objet, son geste et sa mise en scène.
 */
export abstract class ClasseScene extends SceneVolume<SceneModel, SoundName, DitFurtif> {
  protected lieu!: Lieu; protected mat: MeshStandardMaterial; protected gens = new Map<number, Eleve>(); protected gagne = false; /** Force de la lampe principale, réglée par les récits. */ protected gain = 1; protected override sonAccroche: SoundName = "verrou";
  constructor(r: Rendu, protected eleves: Pieces, m: SceneModel, o: Options3D<SoundName, DitFurtif>, cartes: Carte[], fond = 0x0a0810, force = 0.85) { super(r, m, o); this.s.environment = this.tient(reflets(r.gl, fond, cartes)).texture; this.s.environmentIntensity = force; this.mat = this.matiere(); }
  /** Une matière qui remplace les quatre couleurs réservées de l'atelier. */
  protected teintee(c: string, c2 = "#efe6cf", c3 = "#f5b400", c4 = "#1b1620") { return this.matiere({ couleurs: [new Color(c4), new Color(c), new Color(c2), new Color(c3)] }); }
  protected objet(p: Pieces, k: string, m: Material = this.mat, o: { mobile?: boolean; ombre?: boolean; reflet?: boolean } = {}) { return this.piece(p.geo[k]!, m, o); }
  protected get moi() { return this.m.me === null ? undefined : this.gens.get(this.m.me); }
  /** Les élèves à montrer : soi d'abord, puis les autres, dans la limite de l'appareil. */
  protected montres(max = this.r.r.agents, garde: (i: number) => boolean = () => true) { return [...this.m.seats].filter((x) => garde(x.i)).sort((a, b) => Number(b.me) - Number(a.me)).slice(0, max); }
  /** Crée l'élève s'il manque. */
  protected eleve(i: number, postures?: Record<string, Posture>, /** Habit aux couleurs d'un camp. */ camp?: readonly [string, string]) { let a = this.gens.get(i); if (!a) { const x = this.m.seats[i]!; a = new Eleve(this.eleves, x.look, this.c, this.r.r.fin, i, postures, camp); a.ombre(true); if (x.me) a.couches(MOBILE); this.gens.set(i, a); this.s.add(a.g); } return a; }
  protected bougeGens(dt: number, t: number) { for (const a of this.gens.values()) if (a.g.visible) a.avance(dt, t); }
  /** Une place au-dessus de la tête d'un élève, pour y écrire un mot. */
  protected tete(i: number | undefined, h = 1.85): Vector3 { const a = i === undefined ? undefined : this.gens.get(i); return a ? a.g.position.clone().add(V(0, h, 0)) : V(0, 1.8, 2); }
  protected bouffee(p: Vector3, n = 6, c: Color = TEINTES.fumee, k = 1) { this.fumee(p, n, c, k); }
  /** Petit ressort amorti : `v` rejoint `but`. */
  protected vers(v: number, but: number, k: number, dt: number) { return v + (but - v) * (1 - Math.exp(-dt * k)); }
  private ecartes = new Set<Eleve>();
  /** Efface le camarade qui passe juste devant la caméra, le temps qu'il gêne. */
  protected degage(min = 2, sauf?: Eleve) { for (const a of this.gens.values()) { const p = a.g.position, pres = a !== sauf && a !== this.moi && Math.hypot(this.cur.p.x - p.x, this.cur.p.y - p.y - 0.9, this.cur.p.z - p.z) < min; if (pres && a.g.visible) { a.g.visible = false; this.ecartes.add(a); } else if (!pres && this.ecartes.delete(a)) a.g.visible = true; } }
  /** Comment ce mode fête une victoire : une posture de `victoires.ts` par élève, à tour de rôle. */
  protected gestesFin: readonly string[] = ["joie"];
  /** La classe saute de joie devant la caméra, sous une lampe à elle. `dos` : vers où elle regardait. */
  protected async fete(centre?: Vector3, dos = -1, recul = 4.6) {
    this.gagne = true; let n = 0; for (const a of this.gens.values()) a.passe(this.gestesFin[n++ % this.gestesFin.length]!); this.o.sound("victoire"); const a = centre ?? this.moi?.g.position ?? V(0, 0, 3); void this.confettis(PAPIERS, V(a.x, 0, a.z + dos * 0.5), 3.5);
    for (const x of this.gens.values()) x.g.rotation.y = dos < 0 ? Math.PI : 0;
    if (this.libre) { this.coupe(); const d = dos; await this.an.joue(2400, (k) => { this.cur.p.set(a.x + 1.5 - k * 1.1, 1.15 + k * 0.25, a.z + d * (3.3 - k * 0.5)); this.cur.c.set(a.x + 0.15, 1.16, a.z); this.cur.f = this.large ? 42 : 56; this.eclaireGens(a, d, recul); }, doux, true); } else await this.an.attend(600, true); this.ph = "fin";
  }
  /** La lampe principale passe devant les visages. */
  protected eclaireGens(a: Vector3, dos = -1, recul = 4.6, force = 75) { const L = this.lieu.lampe; L.target.position.set(a.x, 1.35, a.z); L.position.set(a.x + 2.1, 3.1, a.z + dos * recul); this.gain = force / this.lieu.plan.force; }
  /** Le cadre qui tourne doucement autour de la classe à la fin. */
  protected autour(a = this.moi?.g.position ?? V(0, 0, 3), dos = -1, d = 2.9): Camera { const q = Math.sin(this.t * 0.22) * 0.5; return { p: V(a.x + 0.3 + Math.sin(q) * d, 1.35, a.z + dos * Math.cos(q) * d), c: V(a.x + 0.15, 1.16, a.z), f: this.champ(0.72, 1.05, d) }; }
  protected borne = MathUtils.clamp;
  protected override range() { this.lieu.detruit(); for (const a of this.gens.values()) a.detruit(); }
}
export { Group, Mesh };
