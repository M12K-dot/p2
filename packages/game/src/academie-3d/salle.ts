import { Color, MathUtils, Mesh, PointLight, Vector3, type MeshStandardMaterial } from "three";
import type { SceneModel, SceneSeat, SoundName } from "../academie-des-sceaux/types";
import type { Pieces } from "../trois-d/lire";
import { monteLieu, reflets, type Lieu } from "../trois-d/lieu";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V } from "../trois-d/scene";
import { CRYPTE, REFLETS } from "./crypte";
import { Exorciste } from "./eleve";
import { brume, ciel, flammes } from "./lumieres";
import type { DitAcademie, OptionsAcademie } from "./types";

export const LAGUNE = new Color(0.34, 0.95, 0.92), FLAMME = new Color(1, 0.52, 0.2), LILAS = new Color(0.95, 0.24, 0.62), CENDRE = new Color(0.05, 0.03, 0.06), OUATE = new Color(0.95, 0.98, 0.92);
const SOIR = { exposition: 1.3, contraste: 1.1, saturation: 1.1, ombres: [-0.006, 0.012, 0.02] as [number, number, number], lumieres: [1.02, 1.01, 0.95] as [number, number, number], vignette: 0.6, halo: 0.34, grain: 0.024 };

/**
 * La crypte, commune aux modes qui s'y jouent : la lune dans l'ouverture ronde, le cercle de bougies qui protège l'équipe,
 * les élèves en robe autour du dais. Un mode y ajoute ses fléaux, ses sceaux et son récit.
 */
export abstract class CrypteScene<P extends { salle: Pieces; eleves: Pieces; sceaux: Pieces } = { salle: Pieces; eleves: Pieces; sceaux: Pieces }> extends SceneVolume<SceneModel, SoundName, DitAcademie> {
  protected lieu: Lieu; protected mat: MeshStandardMaterial; protected lune: ReturnType<typeof ciel>; protected feux: ReturnType<typeof flammes>; protected nappe: ReturnType<typeof brume>; /** Le mur de cierges, derrière l'équipe : on ne le voit que de face. */ private cierges: ReturnType<typeof flammes>; /** Lueur d'un sceau sur les mains et le marbre : sa couleur, sa place, sa force. */ protected readonly lampe = new PointLight(0xffffff, 0, 7, 1.9); protected lampeV = 0;
  protected eleves = new Map<number, Exorciste>(); protected readonly nb: number; /** Flammes voulues, 0 ou 1. */ protected feuV: number[] = []; /** Lumière générale et part d'aube : un récit les pousse, `bouge` les suit. */ protected gain = 1; protected gainV = 1; protected aube = 0; protected aubeV = 0; private ouate = 0;
  constructor(r: Rendu, protected packs: P, m: SceneModel, o: OptionsAcademie) {
    super(r, m, o); const env = this.tient(reflets(r.gl, 0x04090b, REFLETS)); this.s.environment = env.texture; this.s.environmentIntensity = 0.9; this.s.background = new Color(0x020607);
    this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, CRYPTE); this.mat = this.matiere(); this.lune = ciel(V(0, 3.75, -6.7), 3.5, this.temps); this.s.add(this.lune.m); this.nappe = brume(4.6, 0.5, new Color(0.1, 0.3, 0.3), this.temps); this.s.add(this.nappe.m);
    const b = packs.salle.plus.bougies as [number, number, number][], v = packs.salle.plus.veilleuses as [number, number, number][]; this.nb = b.length; this.feux = flammes([...b, ...v], this.temps); this.feuV = [...b, ...v].map(() => 1); this.cierges = flammes(Array.from({ length: 44 }, (_, i): [number, number, number] => { const a = ((i * 0.618) % 1) * 2 - 1, e = i % 4; return [a * 6.6, 0.35 + e * 0.55 + ((i * 7) % 5) * 0.08, 9.45 + e * 0.13]; }), this.temps); this.cierges.force.fill(0.85); this.cierges.majeur(); this.s.add(this.cierges.m); this.s.add(this.feux.m); this.lampe.layers.enableAll(); this.s.add(this.lampe);
    this.c.r0d.value.set(-0.45, 0.55, -0.72).normalize(); this.c.r1d.value.set(0.6, 0.35, -0.72).normalize(); r.grade = { ...SOIR };
  }
  protected get moi() { return this.m.me === null ? undefined : this.eleves.get(this.m.me); }
  /** Les élèves en demi-cercle : soi au milieu, les autres de part et d'autre, toujours en nombre égal à gauche et à droite. */
  protected range2(places: [number, number][]) {
    const l: SceneSeat[] = [...this.m.seats].sort((a, b) => Number(b.me) - Number(a.me)).slice(0, this.r.r.agents);
    l.forEach((x, k) => { let a = this.eleves.get(x.i); const [px, pz] = places[k] ?? places.at(-1)!; if (!a) { a = new Exorciste(this.packs.eleves, x.look, this.c, this.r.r.fin, x.i); a.ombre(false); if (x.me) a.couches(MOBILE); this.eleves.set(x.i, a); this.s.add(a.g); } a.place(V(px, 0, pz), Math.PI - px * 0.12); });
  }
  /** Part du cercle encore debout : autant de bougies allumées, éteintes des plus proches du fléau aux plus proches de l'équipe. */
  protected cercle(part: number) { const n = part <= 0 ? 0 : Math.max(1, Math.round(part * this.nb)); for (let i = 0; i < this.nb; i++) this.feuV[i] = i < n ? 1 : 0; }
  protected bougie(i: number) { const b = this.packs.salle.plus.bougies as [number, number, number][]; return V(...b[i]!); }
  protected bougeSalle(dt: number, t: number) {
    const b = this.o.reduced ? 0.25 : 1; this.gain += (this.gainV - this.gain) * (1 - Math.exp(-dt * 4)); this.aube += (this.aubeV - this.aube) * (1 - Math.exp(-dt * 1.6)); const G = this.gain, A = this.aube, L = this.lieu;
    let feu = 0; this.feuV.forEach((v, i) => { const f = this.feux.force; f[i] = f[i]! + (v - f[i]!) * (1 - Math.exp(-dt * (v ? 5 : 9))); if (i < this.nb) feu += f[i]!; }); feu /= this.nb; this.feux.majeur();
    L.lampe.intensity = L.plan.force * G * (1 + A * 0.5); L.lampe.color.setRGB(0.66 + A * 0.34, 0.9 - A * 0.12, 0.95 - A * 0.35); L.teinte.setRGB(1 + A * 1.2, 1 + A * 0.15, 1 - A * 0.25).multiplyScalar(G * (0.72 + 0.28 * feu)); this.lune.u.aube.value = A; this.lune.u.force.value = 0.1 + 0.9 * Math.min(1.2, G);
    this.c.r0c.value.setRGB(0.5 + A, 1.35 - A * 0.4, 1.4 - A * 0.9).multiplyScalar(0.9 * Math.min(1.2, G)); this.c.r1c.value.setRGB(1.1, 0.55, 0.22).multiplyScalar(0.25 + 0.55 * feu * Math.min(1, G)); this.c.amb.value.setRGB(0.75, 0.95, 0.95).multiplyScalar(0.25 + 0.55 * G); this.c.lisere.value.setRGB(0.25, 0.75, 0.75).multiplyScalar(0.34 * G); this.c.lueur.value = 0.9 + 0.1 * Math.sin(t * 2.2) * b;
    this.lampe.intensity += (this.lampeV - this.lampe.intensity) * (1 - Math.exp(-dt * 10)); for (const a of this.eleves.values()) a.avance(dt, t);
    // l'ouate du fromager descend doucement dans la lune
    this.ouate -= dt * b; if (this.ouate < 0 && this.r.r.niveau !== "legere") { this.ouate = 0.7; this.flocon(V(this.rnd(-2.2, 2.2), this.rnd(5.2, 6.6), this.rnd(-4.5, 0.5))); }
  }
  /** Un flocon d'ouate. */
  protected flocon(p: Vector3, k = 1) { const R = this.rnd; this.jette({ p, v: V(R(-0.16, 0.16), R(-0.34, -0.16), R(-0.05, 0.14)), vie: R(5, 8), taille: R(0.035, 0.075) * k, c: OUATE.clone().multiplyScalar(0.5), sorte: 2, poids: 0, grandit: 0.1 }); }
  /** Victoire : l'ouate tombe à pleins bras. N'attend pas. */
  protected async neige(s: number) { const n = s * 9 * this.r.r.eclats; for (let i = 0; i < n && !this.mort; i++) { for (let k = 0; k < 2; k++) this.flocon(V(this.rnd(-2.6, 2.6), this.rnd(3.4, 5), this.rnd(1, 6.4)), 1.25); await this.an.attend(110); } }
  /** Angle qui montre `l` mètres de chaque côté et `h` en haut et en bas, à la distance `d`, dans la part d'écran que la question laisse libre. */
  protected champLibre(l: number, h: number, d: number, max = 76) { const H = Math.max(0.3, 1 - this.basV), W = Math.max(0.4, 1 - this.droiteV); return MathUtils.clamp((Math.atan(Math.max(h / d / H, l / d / (this.W / this.H) / W)) * 360) / Math.PI, 22, max); }
  protected override range() { this.lieu.detruit(); this.lune.detruit(); this.feux.detruit(); this.cierges.detruit(); this.nappe.detruit(); for (const a of this.eleves.values()) a.detruit(); }
}
export type { Mesh };
