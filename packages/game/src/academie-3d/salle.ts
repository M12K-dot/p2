import { Color, MathUtils, Mesh, PointLight, Vector3, type MeshStandardMaterial } from "three";
import type { SceneModel, SceneSeat, SoundName } from "../academie-des-sceaux/types";
import type { Pieces } from "../trois-d/lire";
import { SURFACES, habille } from "./surfaces";
import { monteLieu, reflets, type Carte, type Lieu, type PlanLieu } from "../trois-d/lieu";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V } from "../trois-d/scene";
import { CRYPTE, REFLETS } from "./crypte";
import { Exorciste } from "./eleve";
import { arriere, brume, ciel, flammes } from "./lumieres";
import { pluie, voute, type Ciel, type Voute } from "./cieux";
import type { DitAcademie, OptionsAcademie } from "./types";

const DIR = new Vector3();
export const LAGUNE = new Color(0.34, 0.95, 0.92), FLAMME = new Color(1, 0.52, 0.2), LILAS = new Color(0.95, 0.24, 0.62), CENDRE = new Color(0.05, 0.03, 0.06), OUATE = new Color(0.95, 0.98, 0.92);
const BLANC = new Color(1, 1, 1);
/** Cape et liseré de chaque école. */
export const ECOLES = [["#14756a", "#9ff0dc"], ["#9c2f62", "#ffc3dc"]] as const;
const SOIR = { exposition: 1.3, contraste: 1.1, saturation: 1.1, ombres: [-0.006, 0.012, 0.02] as [number, number, number], lumieres: [1.02, 1.01, 0.95] as [number, number, number], vignette: 0.6, halo: 0.34, grain: 0.024 };

/** Un lieu de l'Académie : ses surfaces peintes, son ciel, ses couleurs de contre-jour. Le décor lui-même vient de l'atelier. */
export type Decor = {
  plan: PlanLieu; reflets: Carte[]; fond: number; env?: number; grade?: Partial<typeof SOIR>;
  ciel?: { p: [number, number, number]; r: number }; brume?: { r: number; y: number; c: [number, number, number] }; dos?: { p: [number, number, number]; r: number; h: number; froid?: [number, number, number]; chaud?: [number, number, number] } | null;
  /** Contre-jour froid, contre-jour chaud, lumière ambiante, liseré. */ froid?: [number, number, number]; chaud?: [number, number, number]; ambiant?: [number, number, number]; lisere?: [number, number, number]; /** Couleur de la lampe aux vraies ombres. */ lampe?: [number, number, number]; /** Flocons d'ouate qui tombent. */ ouate?: boolean; /** Les capes portent la couleur de l'école. */ ecoles?: boolean; /** Lieu ouvert : tout ce qui est au loin. */ voute?: Voute; /** Pluie : nombre de traits à la meilleure image, et couleur. */ pluie?: { n: number; c: [number, number, number]; boite?: [[number, number, number], [number, number, number]]; vite?: number; long?: number };
};
export const DECOR_CRYPTE: Decor = { plan: CRYPTE, reflets: REFLETS, fond: 0x04090b, ciel: { p: [0, 3.75, -6.7], r: 3.5 }, brume: { r: 4.6, y: 0.5, c: [0.1, 0.3, 0.3] }, dos: { p: [0, 0, 3.9], r: 5.95, h: 6.4 }, ouate: true };
/**
 * La crypte, commune aux modes qui s'y jouent : la lune dans l'ouverture ronde, le cercle de bougies qui protège l'équipe,
 * les élèves en robe autour du dais. Un mode y ajoute ses fléaux, ses sceaux et son récit.
 */
export abstract class CrypteScene<P extends { salle: Pieces; eleves: Pieces; sceaux: Pieces } = { salle: Pieces; eleves: Pieces; sceaux: Pieces }> extends SceneVolume<SceneModel, SoundName, DitAcademie> {
  protected lieu: Lieu; protected mat: MeshStandardMaterial; protected lune: ReturnType<typeof ciel> | null = null; protected feux: ReturnType<typeof flammes>; protected nappe: ReturnType<typeof brume> | null = null; /** Ce qu'il y a derrière l'équipe : on ne le voit que de face. */ private dos: ReturnType<typeof arriere> | null = null; /** Lueur d'un sceau sur les mains et le marbre : sa couleur, sa place, sa force. */ protected readonly lampe = new PointLight(0xffffff, 0, 7, 1.9); protected lampeV = 0;
  protected loin: Ciel | null = null; protected averse: ReturnType<typeof pluie> | null = null; protected eleves = new Map<number, Exorciste>(); protected readonly nb: number; /** Flammes voulues, 0 ou 1. */ protected feuV: number[] = []; /** Lumière générale et part d'aube : un récit les pousse, `bouge` les suit. */ protected gain = 1; protected gainV = 1; protected aube = 0; protected aubeV = 0; private ouate = 0;
  constructor(r: Rendu, protected packs: P, m: SceneModel, o: OptionsAcademie, protected decor: Decor = DECOR_CRYPTE) {
    super(r, m, o); const env = this.tient(reflets(r.gl, decor.fond, decor.reflets)); this.s.environment = env.texture; this.s.environmentIntensity = decor.env ?? 0.9; this.s.background = new Color(decor.fond).multiplyScalar(0.6);
    this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, { ...decor.plan, trace: (decor.plan.trace ?? "") + SURFACES }); this.mat = habille(this.matiere()); if (decor.ciel) { this.lune = ciel(V(...decor.ciel.p), decor.ciel.r, this.temps); this.s.add(this.lune.m); } if (decor.voute) { this.loin = voute(decor.voute, this.temps); this.s.add(this.loin.m); } if (decor.pluie) { const q = decor.pluie; this.averse = pluie(Math.round(q.n * (r.r.niveau === "haute" ? 1 : r.r.niveau === "moyenne" ? 0.6 : 0.3)), q.boite ?? [[-6, -0.5, -7], [6, 7, 8.5]], new Color(...q.c), this.temps, q.vite, q.long); this.s.add(this.averse.m); } if (decor.brume) { this.nappe = brume(decor.brume.r, decor.brume.y, new Color(...decor.brume.c), this.temps); this.s.add(this.nappe.m); }
    const b = (packs.salle.plus.bougies ?? []) as [number, number, number][], v = (packs.salle.plus.veilleuses ?? [[0, -50, 0]]) as [number, number, number][]; this.nb = b.length; this.feux = flammes([...b, ...v], this.temps); this.feuV = [...b, ...v].map(() => 1); if (decor.dos) { const d = decor.dos; this.dos = arriere(V(...d.p), d.r, d.h, this.temps, d.froid && new Color(...d.froid), d.chaud && new Color(...d.chaud)); this.s.add(this.dos.m); } this.s.add(this.feux.m); this.lampe.layers.enableAll(); this.s.add(this.lampe);
    this.c.r0d.value.set(-0.45, 0.55, -0.72).normalize(); this.c.r1d.value.set(0.6, 0.35, -0.72).normalize(); r.grade = { ...SOIR, ...decor.grade };
  }
  protected get moi() { return this.m.me === null ? undefined : this.eleves.get(this.m.me); }
  /** Les élèves en demi-cercle : soi au milieu, les autres de part et d'autre, toujours en nombre égal à gauche et à droite. */
  protected range2(places: [number, number][], qui: SceneSeat[] = this.m.seats) {
    const l: SceneSeat[] = [...qui].sort((a, b) => Number(b.me) - Number(a.me)).slice(0, this.r.r.agents);
    l.forEach((x, k) => { let a = this.eleves.get(x.i); const [px, pz] = places[k] ?? places.at(-1)!; if (!a) { a = new Exorciste(this.packs.eleves, x.look, this.c, this.r.r.fin, x.i, 1, this.decor.ecoles ? ECOLES[x.team] : undefined); a.ombre(false); if (x.me) a.couches(MOBILE); this.eleves.set(x.i, a); this.s.add(a.g); } a.place(V(px, 0, pz), Math.PI - px * 0.12); });
  }
  /** Part du cercle encore debout : autant de bougies allumées, éteintes des plus proches du fléau aux plus proches de l'équipe. */
  protected cercle(part: number) { const n = part <= 0 ? 0 : Math.max(1, Math.round(part * this.nb)); for (let i = 0; i < this.nb; i++) this.feuV[i] = i < n ? 1 : 0; }
  protected bougie(i: number) { const b = this.packs.salle.plus.bougies as [number, number, number][]; return V(...b[i]!); }
  protected bougeSalle(dt: number, t: number) {
    const b = this.o.reduced ? 0.25 : 1; this.gain += (this.gainV - this.gain) * (1 - Math.exp(-dt * 4)); this.aube += (this.aubeV - this.aube) * (1 - Math.exp(-dt * 1.6)); const G = this.gain, A = this.aube, L = this.lieu;
    let feu = 0; this.feuV.forEach((v, i) => { const f = this.feux.force; f[i] = f[i]! + (v - f[i]!) * (1 - Math.exp(-dt * (v ? 5 : 9))); if (i < this.nb) feu += f[i]!; }); feu = this.nb ? feu / this.nb : 1; this.feux.majeur();
    L.lampe.intensity = L.plan.force * G * (1 + A * 0.5); const D = this.decor, [lr, lv, lb] = D.lampe ?? [0.66, 0.9, 0.95], [fr, fv, fb] = D.froid ?? [0.5, 1.35, 1.4], [cr, cv, cb] = D.chaud ?? [1.1, 0.55, 0.22], [ar, av, ab] = D.ambiant ?? [0.75, 0.95, 0.95], [sr, sv, sb] = D.lisere ?? [0.25, 0.75, 0.75]; L.lampe.color.setRGB(lr + A * 0.34, lv - A * 0.12, lb - A * 0.35); L.teinte.setRGB(1 + A * 1.2, 1 + A * 0.15, 1 - A * 0.25).multiplyScalar(G * (0.72 + 0.28 * feu)); if (this.loin) { this.loin.u.aube.value = A; this.loin.u.force.value = 0.25 + 0.75 * Math.min(1.2, G); this.loin.u.eclair.value *= Math.exp(-dt * 5); } if (this.lune) { this.lune.u.aube.value = A; this.lune.u.force.value = 0.1 + 0.9 * Math.min(1.2, G); }
    this.c.r0c.value.setRGB(fr + A, fv - A * 0.4, fb - A * 0.9).multiplyScalar(0.9 * Math.min(1.2, G)); this.c.r1c.value.setRGB(cr, cv, cb).multiplyScalar(0.25 + 0.55 * feu * Math.min(1, G)); const face = this.cam.getWorldDirection(DIR).z > 0.2, Z = face ? 0.66 : -0.72; /* gros plan de face : la lumière froide passe derrière l'élève */ this.c.r0d.value.set(-0.62, 0.42, Z).normalize(); this.c.r1d.value.set(0.6, 0.35, Z).normalize(); if (face) { this.c.r0c.value.setRGB(fr, fv, fb).multiplyScalar(1.9); this.c.r1c.value.setRGB(cr, cv, cb).multiplyScalar(0.8); } if (this.dos) { this.dos.m.visible = DIR.z > -0.2; this.dos.u.force.value = 0.45 + 0.55 * G; } this.c.amb.value.setRGB(ar, av, ab).multiplyScalar(0.25 + 0.55 * G); this.c.lisere.value.setRGB(sr, sv, sb).multiplyScalar(0.34 * G); this.c.lueur.value = 0.9 + 0.1 * Math.sin(t * 2.2) * b;
    this.lampe.intensity += (this.lampeV - this.lampe.intensity) * (1 - Math.exp(-dt * 10)); for (const a of this.eleves.values()) a.avance(dt, t);
    // l'ouate du fromager descend doucement dans la lune
    this.ouate -= dt * b; if (this.ouate < 0 && D.ouate && this.r.r.niveau !== "legere") { this.ouate = 0.7; this.flocon(V(this.rnd(-2.2, 2.2), this.rnd(5.2, 6.6), this.rnd(-4.5, 0.5))); }
  }
  /** Réussi : une coupe de face, tout près. Il lève les yeux, son visage s'ouvre, la couleur du coup danse sur lui, puis on revient au jeu. */
  /** Distance de ce plan : moins de 1 là où le décor serre. */ protected presF = 1;
  /** Repères qui flottent près du visage : éteints pendant ce plan. */ protected gene(): { cache: boolean }[] { return []; }
  protected async face(a: Exorciste, geste: string, c: Color, ms = 760) {
    const e = a.g.scale.y / 1.05, K = this.presF, l = this.large, d = a.g.getWorldDirection(new Vector3()).setY(0).normalize(), q = new Vector3(d.z, 0, -d.x), t = a.g.position.clone().add(new Vector3(0, 1.47 * e, 0)), de = t.clone().addScaledVector(d, (l ? 2.05 : 1.95) * e * K).addScaledVector(q, 0.62 * e * K).add(new Vector3(0, -0.02 * e, 0)), vers = t.clone().addScaledVector(q, l ? 0.12 * e : 0).add(new Vector3(0, -0.04 * e, 0)), g0 = this.gainV, vis = [...this.eleves.values()].filter((x) => x !== a && x.g.visible && x.g.position.clone().sub(a.g.position).dot(d) > -0.9 * e && x.g.position.distanceTo(a.g.position) < 2.6 * e); for (const x of vis) x.g.visible = false;
    const o = this.cam as unknown as { near: number }, near0 = o.near, gene = this.gene(); for (const x of gene) x.cache = true; if (this.libre) o.near = de.distanceTo(t) * 0.5; // ni branche ni lampion entre la caméra et lui
    a.vise.copy(de); a.passe("arme"); a.gai = true; this.lampe.color.copy(c).lerp(BLANC, 0.62); this.lampe.position.copy(t).addScaledVector(d, 0.9 * e).addScaledVector(q, -0.55 * e).add(new Vector3(0, 0.25 * e, 0)); this.lampeV = 1.9 * e * e; this.gainV = 1.1; this.o.sound("compte");
    void this.an.attend(110, true).then(() => { a.passe(geste); this.eclats(t.clone().addScaledVector(d, -0.5 * e).add(new Vector3(0, 0.1, 0)), 14, 2.2 * e, c); }); await this.plan({ p: de, c: vers, f: (l ? 32 : 53) / K ** 0.9 }, { p: de.clone().addScaledVector(d, -0.26 * e).addScaledVector(q, -0.22 * e), c: vers, f: (l ? 30 : 50) / K ** 0.9 }, ms); await this.an.attend(140, true); a.gai = false; this.lampeV = 0; this.gainV = g0; o.near = near0; for (const x of gene) x.cache = false; for (const x of vis) x.g.visible = true;
  }
  /** Un flocon d'ouate. */
  protected flocon(p: Vector3, k = 1) { const R = this.rnd; this.jette({ p, v: V(R(-0.16, 0.16), R(-0.34, -0.16), R(-0.05, 0.14)), vie: R(5, 8), taille: R(0.035, 0.075) * k, c: OUATE.clone().multiplyScalar(0.5), sorte: 2, poids: 0, grandit: 0.1 }); }
  /** Victoire : l'ouate tombe à pleins bras. N'attend pas. */
  protected async neige(s: number) { const n = s * 9 * this.r.r.eclats; for (let i = 0; i < n && !this.mort; i++) { for (let k = 0; k < 2; k++) this.flocon(V(this.rnd(-2.6, 2.6), this.rnd(3.4, 5), this.rnd(1, 6.4)), 1.25); await this.an.attend(110); } }
  /** Angle qui montre `l` mètres de chaque côté et `h` en haut et en bas, à la distance `d`, dans la part d'écran que la question laisse libre. */
  protected champLibre(l: number, h: number, d: number, max = 76) { const H = Math.max(0.3, 1 - this.basV), W = Math.max(0.4, 1 - this.droiteV); return MathUtils.clamp((Math.atan(Math.max(h / d / H, l / d / (this.W / this.H) / W)) * 360) / Math.PI, 22, max); }
  protected override range() { this.lieu.detruit(); this.lune?.detruit(); this.loin?.detruit(); this.averse?.detruit(); this.feux.detruit(); this.nappe?.detruit(); this.dos?.detruit(); for (const a of this.eleves.values()) a.detruit(); }
}
export type { Mesh };
