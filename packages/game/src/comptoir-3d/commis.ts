import { Color, Group, Mesh, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import type { Look } from "../grand-comptoir/gens";
import { fusionne, type Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, type Posture, type Squelette } from "../trois-d/personnage";
import { MINES_PLUS, assis, gestes as dehors, type Mine } from "./gestes";

/** Une majorité de peaux foncées, chacune sa teinte : du brun rouge au brun doré. */
const PEAU = ["#7a4730", "#92593a", "#ab6f47", "#c08a5c"], CHEVEUX = ["#1c1620", "#3d1d15", "#6a2517", "#17302e", "#3a2860", "#cfc3ba"];
/** Habit et garniture : encre et vermillon, vert et or, brique et pêche, violet et menthe, cuivre et nuit. */
const HABIT = [["#3b2a86", "#d8432a"], ["#0f7a60", "#edb945"], ["#b02a1c", "#ffd7b8"], ["#7a4cc0", "#8fd6b8"], ["#c8702f", "#2c2062"], ["#ead9c4", "#8f2a1c"], ["#1f5c8c", "#f4b26a"], ["#2a1d55", "#f0c04a"], ["#d9688a", "#4a2013"], ["#4f8a3a", "#ffe6c8"]] as const;
/** Élancés : grande tête, longues jambes, épaules nettes. */
export const ELANCE: Squelette = { hanche: 0.83, epaule: [0.198, 0.368], cou: 0.655, bras: 0.25, avant: 0.268, cuisse: 0.37, tibia: 0.37, ecart: 0.085, cheville: 0.11 };
const MINES: Record<string, Mine> = { salue: ["ravi", "rire"], jongle: [undefined, "rire"], fier: ["ravi", "rire"], applaudit: ["ravi", "rire"], rate: [undefined, "moue", "peine"], force: [undefined, "trait"], triste: [undefined, "moue", "peine"], surpris: [undefined, "oh", "haut"], serre: ["ravi", "rire"], crie: [undefined, "rire"], adjuge: [undefined, "oh"], ...MINES_PLUS };
/** Ce qu'une posture lit en plus : force du geste. */
type Geste = { force: number; /** Toutes ses postures se font assis, sur un siège de train. */ assis: boolean };
const gestes = (m: Geste): Record<string, Posture> => ({
  /** Au comptoir : les deux mains posées sur le bord. */
  comptoir: (o, { q, phase }) => { o.tangue = 0.07; o.suit = 0.3; o.roulis = Math.sin(q * 0.9 + phase) * 0.02; o.mg.set(-0.24, 0.24, 0.31); o.md.set(0.24, 0.24, 0.31); o.ag.set(1, 0.1, 0); o.ad.set(1, 0.1, 0); o.coudes = 0.7; },
  /** Un coude au comptoir, la palette contre l'épaule : il jauge la caisse. */
  jauge: (o, { q, phase }) => { const w = Math.sin(q * 1.1 + phase); o.tangue = 0.05; o.suit = 0.45; o.roulis = -0.05 + w * 0.012; o.tete = [-0.05, 0, 0.09 + w * 0.03]; o.mg.set(-0.23, 0.24, 0.3); o.ag.set(1, 0.1, 0); o.md.set(0.24, 0.34 + w * 0.008, 0.25); o.ad.set(0.12, 1, 0.05); o.coudes = 0.6; },
  /** La palette levée haut, le bras bien tendu. */
  leve: (o, { q, phase }) => { const w = Math.sin(q * 5 + phase); o.suit = 0.4; o.roulis = -0.07; o.tangue = -0.02; o.saut = 0.015; o.tete = [-0.06, 0, 0.06]; o.mg.set(-0.24, 0.24, 0.29); o.ag.set(1, 0.1, 0); o.md.set(0.27, 0.72 + w * 0.01, 0.16); o.ad.set(0.1 + w * 0.05, 1, 0.1); o.coudes = 0.5; },
  /** Il compte ses pièces, penché sur le plateau. */
  compte: (o, { q }) => { o.tangue = 0.2; o.suit = 0.2; o.tete = [0.24, 0.1, 0.03]; o.mg.set(-0.2, 0.25, 0.32); o.ag.set(1, 0.1, 0); o.md.set(0.13 + Math.sin(q * 5) * 0.03, 0.27 + Math.abs(Math.sin(q * 5)) * 0.04, 0.36); o.ad.set(0.5, 0.2, 1); o.coudes = 0.8; },
  /** Arc-bouté sur le pied-de-biche : plus il pèse, plus il descend. */
  force: (o, { q }) => { const f = m.force, v = Math.sin(q * 17) * 0.006 * f; o.suit = 0.35; o.lacet = 0.3; o.tangue = 0.08 + f * 0.22; o.roulis = -0.06 * f; o.mg.set(0.06 + v, 0.42 - f * 0.1, 0.32); o.md.set(0.21 + v, 0.5 - f * 0.14, 0.29); o.ad.set(0.2, 0.85 - f * 0.35, -0.5 - f * 0.35); o.ag.copy(o.ad); o.tete = [0.1, 0, 0.1 * f]; o.coudes = 0.95; },
  /** L'outil lui échappe : recul, grimace, la main secouée. */
  rate: (o, { q }) => { const s = Math.exp(-q * 4), w = Math.sin(q * 17) * Math.exp(-q * 1.7); o.suit = 0.3; o.recul = -0.12 * s; o.tangue = 0.08 - 0.25 * s; o.tete = [0.1, Math.sin(q * 9) * 0.2 * Math.exp(-q * 1.4), 0.06]; o.mg.set(-0.22, 0.24, 0.29); o.md.set(0.24 + w * 0.07, 0.46 + s * 0.08, 0.24); o.ad.set(0.2, 1, 0.3); o.coudes = 0.8; },
  /** Le chapeau qu'il n'a pas : main au cœur, l'autre balayée, une révérence. */
  salue: (o, { q }) => { const k = Math.min(1, q * 1.5), c = Math.sin(Math.min(1, q * 0.75) * 3.14); o.suit = 0.3; o.tangue = 0.04 + c * 0.42; o.tete = [0.08 * c - 0.05, 0, 0.05]; o.md.set(-0.05, 0.27, 0.2); o.ad.set(1, 0.3, 0); o.mg.set(-0.28 - k * 0.24, 0.1 + k * 0.16, 0.2 - k * 0.06); o.ag.set(0, 0.3, 1); o.coudes = 0.9; },
  /** Il fait sauter une pièce et la rattrape. */
  jongle: (o, { q }) => { const t = (q * 1.15) % 1, h = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) * 4); o.vif = true; o.suit = 0.4; o.roulis = 0.04; o.tete = [-0.1 - Math.sin(Math.min(1, t * 1.1) * 3.14) * 0.24, 0.12, 0.05]; o.mg.set(-0.25, 0.1, 0.1); o.md.set(0.2, 0.34 + h * 0.1, 0.34); o.ad.set(1, 0, 0); o.coudes = 0.7; },
  /** Une main sur son trésor, l'autre sur la hanche : voilà le travail. */
  fier: (o, { q }) => { const w = Math.sin(q * 2.6), s = Math.exp(-q * 5); o.suit = 0.4; o.tangue = -0.07; o.roulis = -0.07 + w * 0.02; o.saut = s * 0.04; o.tete = [-0.07 + Math.abs(w) * 0.03, 0, -0.1 + w * 0.05]; o.mg.set(-0.2, 0.05, 0.08); o.ag.set(0, 0.2, 1); o.md.set(0.33, 0.47, 0.27); o.ad.set(1, 0, 0.3); o.coudes = 1.1; },
  /** Il serre la caisse contre lui. */
  serre: (o, { q }) => { const w = Math.sin(q * 3.2); o.suit = 0.2; o.tangue = 0.12; o.roulis = w * 0.07; o.tete = [0.02, 0.1, 0.16]; o.mg.set(-0.28, 0.36, 0.36); o.md.set(0.28, 0.36, 0.36); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); o.coudes = 1; },
  /** La commissaire : le maillet en suspens. */
  preside: (o, { q, phase }) => { const w = Math.sin(q * 1.2 + phase); o.suit = 0.55; o.tangue = 0.1; o.tete = [0.02, 0, w * 0.04]; o.mg.set(-0.27, 0.28, 0.27); o.ag.set(1, 0, 0.2); o.md.set(0.24, 0.42 + w * 0.01, 0.28); o.ad.set(0.35, 0.9, 0.3); o.coudes = 0.8; },
  /** Elle appelle la salle, le bras ouvert. */
  crie: (o, { q }) => { const w = Math.sin(q * 4.5); o.suit = 0.5; o.tangue = 0.05; o.lacet = w * 0.16; o.tete = [-0.08, w * 0.12, 0]; o.mg.set(-0.36, 0.48 + w * 0.05, 0.3); o.ag.set(0.2, 0.3, 1); o.md.set(0.25, 0.5, 0.25); o.ad.set(0.2, 1, 0.15); o.coudes = 0.7; },
  /** Le coup : le maillet monte, puis s'abat. */
  adjuge: (o, { q }) => { const k = q < 0.34 ? Math.sin((q / 0.34) * 1.57) : Math.max(0, 1 - (q - 0.34) / 0.07), b = q > 0.41 ? Math.exp(-(q - 0.41) * 9) * Math.abs(Math.sin((q - 0.41) * 16)) * 0.1 : 0; o.vif = true; o.suit = 0.4; o.tangue = 0.2 - k * 0.3; o.lacet = k * 0.25; o.mg.set(-0.27, 0.28, 0.27); o.ag.set(1, 0, 0.2); o.md.set(0.15 + k * 0.11, 0.385 + k * 0.42 + b, 0.27 - k * 0.23); o.ad.set(0, 0.25 + k * 0.9 + b, 1 - k * 1.5); o.coudes = 0.6; },
  /** Les mains jointes, il applaudit le gagnant. */
  applaudit: (o, { q, phase }) => { const c = Math.abs(Math.sin(q * 9 + phase)); o.vif = true; o.suit = 0.5; o.tete = [-0.04, 0, Math.sin(q * 3) * 0.08]; o.mg.set(-0.035 - c * 0.1, 0.38, 0.32); o.md.set(0.035 + c * 0.1, 0.38, 0.32); o.ag.set(0, 0.6, 1); o.ad.set(0, 0.6, 1); o.coudes = 0.9; },
  surpris: (o, { q }) => { const s = Math.exp(-q * 2.6); o.recul = -0.06; o.tangue = -0.14 * s; o.tete = [-0.1, 0, 0]; o.mg.set(-0.2, 0.44 + s * 0.06, 0.26); o.md.set(0.2, 0.44 + s * 0.06, 0.26); o.ad.set(0, 1, 0.2); o.ag.set(0, 1, 0.2); o.coudes = 0.9; },
  triste: (o, { q }) => { o.tangue = 0.2; o.tete = [0.3, Math.sin(q * 1.4) * 0.12, 0.05]; o.mg.set(-0.22, 0.24, 0.3); o.md.set(0.22, 0.24, 0.3); o.ag.set(1, 0.1, 0); o.ad.set(1, 0.1, 0); o.coudes = 0.7; },
});

/** Une personne du Grand Comptoir, en volume, d'après son effigie gravée. */
export class Commis extends Personnage {
  readonly mat: MeshStandardMaterial; readonly teintes: [Color, Color, Color, Color]; readonly tient = new Group(); private moi: Geste; /** Les têtes déjà fondues, une par mine : changer de visage ne coûte aucun dessin de plus. */ private tetes = new Map<string, BufferGeometry>(); private cle = ""; private traits: [string, string, string[]]; private readonly pieces: Pieces; /** Impose une mine ; sinon celle de la posture. */ humeur: string | null = null;
  constructor(p: Pieces, look: Look, cm: Commun, fin: boolean, readonly i: number, o: { /** Coupe de l'habit. */ coupe?: number; couleurs?: [string, string, string, string] } = {}) {
    const k = look.outfit % 5, [h, g] = HABIT[k + ((look.eyes + look.hairColor) % 2) * 5]!, mk = look.mark % 5, hair = look.hair % 8, c = o.coupe ?? [0, 2, 3, 1][(look.hair + look.outfit * 2 + look.eyes) % 4]!, moi: Geste = { force: 0, assis: false }, teintes = (o.couleurs ?? [CHEVEUX[look.hairColor % 6]!, h, g, PEAU[look.skin % 4]!]).map((x) => new Color(x)) as [Color, Color, Color, Color], m = matiere(cm, { fin, couleurs: teintes });
    super({ pieces: p, matiere: m, squelette: ELANCE, tete: ["tete"], corps: { torse: `torse-${c}`, bras: `bras-${c}`, avant: `avant-${c}` }, phase: i * 1.7, postures: Object.fromEntries(Object.entries({ ...gestes(moi), ...dehors(moi) }).map(([k, f]) => [k, (o, i) => { f(o, i); if (moi.assis) assis(o); }] as [string, Posture])) });
    this.mat = m; this.teintes = teintes; this.moi = moi; this.pieces = p; this.traits = [`yeux-${look.eyes % 4}`, `sourcil-${look.eyes % 2}`, ["tete", `cheveux-${hair}`, ...(mk && !(mk === 4 && (hair === 2 || hair === 0)) ? [`marque-${mk}`] : [])]]; (this.tete.children[0] as Mesh).receiveShadow = false; this.visage([]); this.mains[1].add(this.tient); this.posture = "comptoir";
    // carrures : plus large, plus fine, plus petite
    const l = [1, 1.1, 0.94, 1.05][(look.eyes + look.hair) % 4]!, H = [1, 0.95, 1.04, 0.98][(look.skin + look.hair * 3) % 4]!; this.g.scale.set(l * H, H, l * H); this.tete.scale.set(1.02 / l, 1.02, 1.02 / l);
  }
  /** Ce qu'il tient dans la main droite ; `null` : rien. */
  prend(g: BufferGeometry | null) { let x = this.tient.children[0] as Mesh | undefined; if (!x) { if (!g) return; x = new Mesh(g, this.mat); x.castShadow = (this.tete.children[0] as Mesh).castShadow; this.tient.add(x); } x.visible = !!g; if (g) x.geometry = g; }
  /** Une ombre en peu de morceaux : la tête et le torse, puis les jambes si `jambes`. Les mains et les avant-bras n'en portent pas. */
  silhouette(jambes: boolean) { this.ombre(false); for (const x of [this.tete.children[0], this.torse, ...(jambes ? [...this.cu, ...this.ti] : [])]) if (x) x.castShadow = true; }
  set assis(v: boolean) { this.moi.assis = v; }
  get force() { return this.moi.force; } set force(v: number) { this.moi.force = v; }
  override passe(h: string) { if (h !== this.posture) this.humeur = null; super.passe(h); }
  private visage([y, b, s]: Mine) { const k = `${y}${b}${s}`; if (k === this.cle) return; this.cle = k; let g = this.tetes.get(k); if (!g) { const [yeux, sourcil, fixe] = this.traits; g = fusionne([...fixe, y ?? yeux, s || y === "ravi" ? `sourcil-${s ?? "haut"}` : sourcil, b ?? "calme"].map((n) => this.pieces.geo[n]!)); this.tetes.set(k, g); } (this.tete.children[0] as Mesh).geometry = g; }
  /** Une tête prend la lumière sans l'ombre de sa propre frange : sinon un bord net coupe le visage en deux. */
  override ombre(v: boolean) { super.ombre(v); const x = this.tete.children[0] as Mesh | undefined; if (x) x.receiveShadow = false; }
  override avance(dt: number, t: number) { super.avance(dt, t); const m = MINES[this.humeur ?? this.posture] ?? []; this.visage(!m[0] && (t * 0.25 + this.phase * 0.61) % 1 < 0.03 ? ["clos", m[1], m[2]] : m); }
  /** Secondes depuis que la posture dure. */
  get duree() { return this.t0; }
  /** Un point de sa main droite, dans le monde. */
  main(v = new Vector3()) { return v.setFromMatrixPosition(this.mains[1].matrixWorld); }
  override detruit() { super.detruit(); for (const g of this.tetes.values()) g.dispose(); this.mat.dispose(); }
}
