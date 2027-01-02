import { Color, Mesh, type Object3D, type BufferGeometry, type Material, type MeshStandardMaterial, Vector3 } from "three";
import type { Look } from "../selection/athlete";
import { fusionne, type Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, type Posture, type Squelette } from "../trois-d/personnage";
import { MOBILE } from "../trois-d/rendu";

const PEAU = ["#a06c4b", "#875a40", "#ba8a69", "#724a35"], CHEVEUX = ["#1b1724", "#efe8da", "#ff6a22", "#e6b32a", "#5a4fd0", "#1f9f92"], SHORT = ["#1a2150", "#2b3372", "#15131f", "#e9e4d6", "#454f96"], MAILLOT = ["#c9f02c", "#5cc6ff"];
export const CORPS: Squelette = { hanche: 0.92, epaule: [0.228, 0.4], cou: 0.69, bras: 0.3, avant: 0.305, cuisse: 0.425, tibia: 0.425, ecart: 0.098, cheville: 0.1 };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z), fond = (x: number) => x * x * (3 - 2 * x), E = (q: number, a: number, b: number) => fond(Math.max(0, Math.min(1, (q - a) / (b - a))));
/** Les postures des joueurs : appuis larges, buste engagé, bras en balancier. */
const POSES: Record<string, Posture> = {
  pret: (o, { q, r }) => { const s = Math.sin(q * 5.2); o.acc = 0.3 + 0.05 * s; o.tangue = 0.2; o.suit = 0.6; o.coudes = 0.9; o.mg.set(-0.34, 0.06 + 0.015 * r, 0.14); o.md.set(0.34, 0.06 - 0.015 * r, 0.1); o.pieds = [v(-0.23, 0.1, 0.16), v(0.24, 0.1 + Math.max(0, s) * 0.012, -0.16)]; },
  vise: (o, { q }) => { o.acc = 0.42; o.tangue = 0.32; o.suit = 0.7; o.lacet = -0.28; o.coudes = 1; o.mg.set(-0.42, 0.2, 0.26); o.md.set(0.38, 0.06, -0.2 + 0.01 * Math.sin(q * 9)); o.pieds = [v(-0.2, 0.1, 0.3), v(0.24, 0.12, -0.34)]; },
  frappe: (o, { q }) => { const b = E(q, 0.1, 0.24), f = E(q, 0.24, 0.5); o.vif = true; o.suit = 0; o.acc = 0.24 - 0.14 * f; o.tangue = -0.16 + 0.42 * b - 0.34 * f; o.lacet = 0.5 - 1.0 * b; o.roulis = 0.24; o.coudes = 0.9; o.mg.set(-0.5 + 0.1 * b, 0.42 - 0.1 * b, -0.12 + 0.42 * b); o.md.set(0.42, 0.2 + 0.1 * f, 0.22 - 0.5 * b); o.tete = [0.3 - 0.25 * f, 0, 0]; o.pieds = [v(-0.16, 0.1, 0.02), v(0.16 - 0.12 * b - 0.1 * f, 0.5 - 0.36 * b + 0.62 * f, -0.52 + 0.66 * b + 0.42 * f)]; },
  garde: (o, { q }) => { const s = Math.sin(q * 6.4); o.vif = true; o.acc = 0.52 + 0.07 * s; o.tangue = 0.36; o.suit = 0.5; o.coudes = 1; o.roulis = 0.05 * Math.sin(q * 3.2); o.mg.set(-0.5, 0.24 + 0.03 * s, 0.34); o.md.set(0.5, 0.24 - 0.03 * s, 0.34); o.pieds = [v(-0.34, 0.1, 0.06), v(0.34, 0.1, 0.06)]; },
  /** Le corps entier est tourné par la scène ; ici, tout s'allonge vers le ballon. */
  plonge: (o, { q }) => { const k = E(q, 0, 0.2); o.vif = true; o.suit = 0; o.acc = 0.5 * (1 - k); o.tangue = -0.12 * k; o.coudes = 0.4; o.mg.set(-0.14, 0.5 + 0.5 * k, 0.22); o.md.set(0.14, 0.5 + 0.52 * k, 0.2); o.ag.set(1, 0, 0.2); o.ad.set(1, 0, 0.2); o.tete = [-0.1, 0, 0]; o.pieds = [v(-0.2, 0.12 + 0.12 * k, -0.22 * k), v(0.2, 0.1, 0.1 - 0.42 * k)]; },
  tient: (o, { q }) => { o.acc = 1.05; o.tangue = 0.5 * Math.exp(-q * 2) + 0.25; o.suit = 0.2; o.mg.set(-0.13, 0.2, 0.3); o.md.set(0.13, 0.2, 0.3); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [v(-0.16, 0.1, 0.3), v(0.18, 0.12, -0.36)]; },
  /** Le pied d'appui se dérobe : assis par terre, une main derrière. */
  glisse: (o, { q }) => { const k = E(q, 0.02, 0.34); o.vif = true; o.suit = 0; o.saut = -0.73 * k; o.tangue = -0.55 * k + 0.25 * E(q, 0.5, 1); o.roulis = 0.3 * k * (1 - E(q, 0.5, 1)); o.coudes = 1; o.mg.set(-0.42 - 0.02 * k, 0.5 - 0.42 * k, 0.1 - 0.42 * k); o.md.set(0.46, 0.66 - 0.6 * E(q, 0.2, 0.5), -0.2 * k); o.tete = [0.35 * E(q, 0.5, 1), 0, 0]; o.pieds = [v(-0.2, 0.1 + 0.34 * k * (1 - E(q, 0.34, 0.6)), 0.34 + 0.42 * k), v(0.18, 0.12 + 0.02 * k, 0.1 + 0.5 * k)]; },
  /** À genoux, lancé sur la piste, bras ouverts. */
  genoux: (o, { q }) => { const k = E(q, 0, 0.22); o.vif = true; o.suit = 0; o.saut = -0.5 * k; o.tangue = -0.26 * k; o.coudes = 1; const s = Math.sin(q * 17) * 0.02; o.mg.set(-0.6 * k - 0.2 * (1 - k), 0.44 + 0.22 * k + s, 0.12); o.md.set(0.6 * k + 0.2 * (1 - k), 0.44 + 0.22 * k - s, 0.12); o.tete = [-0.42 * k, 0, 0]; o.pieds = [v(-0.2, 0.1, -0.42 * k), v(0.2, 0.1, -0.4 * k)]; },
  poing: (o, { q }) => { const k = Math.abs(Math.sin(q * 6)); o.vif = true; o.suit = 0.1; o.acc = 0.36; o.tangue = 0.16; o.coudes = 0.7; o.mg.set(-0.28, 0.3 + 0.16 * k, 0.32); o.md.set(0.28, 0.34 + 0.2 * k, 0.3); o.tete = [-0.16, 0, 0]; o.pieds = [v(-0.3, 0.1, 0.1), v(0.3, 0.1, -0.06)]; },
  sacre: (o, { q, phase }) => { o.vif = true; o.suit = 0; o.saut = Math.abs(Math.sin(q * 4.6 + phase)) * 0.2; o.tangue = -0.1; o.coudes = 0.8; o.mg.set(-0.36, 0.98, 0.06); o.md.set(0.36, 0.98, 0.06); o.tete = [-0.26, 0, 0]; },
  tete: (o) => { o.tangue = 0.12; o.coudes = 1; o.acc = 0.08; o.mg.set(-0.13, 0.82, 0.05); o.md.set(0.13, 0.82, 0.05); o.tete = [0.3, 0, 0]; },
  /** Le ballon contre le ventre, debout. */
  porte: (o, { q }) => { o.acc = 0.16 + 0.03 * Math.sin(q * 6); o.tangue = 0.12; o.suit = 0.5; o.coudes = 0.8; o.mg.set(-0.13, 0.14, 0.34); o.md.set(0.13, 0.14, 0.34); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [v(-0.18, 0.1, 0.14), v(0.2, 0.1, -0.16)]; },
  /** Une passe des deux mains, de la poitrine vers l'avant. */
  lance: (o, { q }) => { const b = E(q, 0, 0.13), f = E(q, 0.13, 0.27); o.vif = true; o.suit = 0.9; o.acc = 0.34 - 0.2 * f; o.tangue = -0.1 * b + 0.34 * f; o.coudes = 1 - 0.6 * f; o.mg.set(-0.13, 0.3 + 0.12 * f, 0.26 - 0.1 * b + 0.42 * f); o.md.set(0.13, 0.3 + 0.12 * f, 0.26 - 0.1 * b + 0.42 * f); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [v(-0.18, 0.1, 0.1 + 0.3 * f), v(0.2, 0.12, -0.24)]; },
  /** Il cueille le ballon au vol. */
  attrape: (o, { q }) => { const k = Math.exp(-q * 6); o.vif = true; o.acc = 0.3 + 0.3 * k; o.recul = -0.16 * k; o.tangue = -0.1 * k + 0.1; o.coudes = 0.8; o.mg.set(-0.14, 0.3, 0.36 - 0.14 * k); o.md.set(0.14, 0.3, 0.36 - 0.14 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [v(-0.24, 0.1, 0.1), v(0.24, 0.1, -0.16)]; },
  /** Viens : une main qui appelle, le menton haut. */
  defie: (o, { q }) => { o.tangue = -0.1; o.suit = 0.7; o.coudes = 0.9; o.acc = 0.1; o.mg.set(-0.36, 0.06, 0.06); const a = Math.max(0, Math.sin(q * 5)); o.md.set(0.26, 0.42 + 0.1 * a, 0.46 - 0.12 * a); o.ad.set(1, 0, 0); o.tete = [-0.14, 0, 0.06]; o.pieds = [v(-0.24, 0.1, 0.08), v(0.24, 0.1, -0.08)]; },
  recule: (o, { q }) => { o.vif = true; o.acc = 0.34; o.tangue = -0.06; o.recul = -0.1; o.coudes = 1; o.mg.set(-0.4, 0.34, 0.24); o.md.set(0.4, 0.36, 0.22); o.pieds = [v(-0.22, 0.1, 0.26), v(0.22, 0.1 + 0.05 * Math.max(0, Math.sin(q * 7)), -0.3)]; },
  appelle: (o, { q }) => { o.acc = 0.24; o.tangue = 0.1; o.suit = 0.8; o.coudes = 0.6; o.mg.set(-0.3, 0.1, 0.16); o.md.set(0.3, 0.94 + 0.03 * Math.sin(q * 9), 0.16); o.tete = [-0.1, 0, 0]; o.pieds = [v(-0.22, 0.1, 0.14), v(0.24, 0.1, -0.14)]; },
  marque: (o, { q }) => { const s = Math.sin(q * 7); o.acc = 0.44 + 0.03 * s; o.tangue = 0.26; o.suit = 0.8; o.coudes = 1; o.mg.set(-0.54, 0.3, 0.12); o.md.set(0.54, 0.34, 0.14); o.pieds = [v(-0.3, 0.1, 0.1), v(0.3, 0.1, -0.06)]; },
  /** Tout le poids dans les mains. */
  pousse: (o, { q }) => { const s = Math.sin(q * 11) * 0.02; o.vif = true; o.acc = 0.44; o.tangue = 0.6; o.suit = 0.2; o.coudes = 0.7; o.mg.set(-0.2, 0.3 + s, 0.52); o.md.set(0.2, 0.3 - s, 0.52); o.tete = [-0.2, 0, 0]; o.pieds = [v(-0.18, 0.1, 0.06), v(0.2, 0.14, -0.62)]; },
  assis: (o, { r }) => { o.saut = -0.06; o.acc = 0; o.tangue = -0.04; o.suit = 0.5; o.coudes = 0.9; o.mg.set(-0.42, 0.06, 0.24); o.md.set(0.42, 0.08 + r * 0.004, 0.24); o.pieds = [v(-0.17, 0.1, 0.5), v(0.2, 0.1, 0.44)]; },
  /** Face à la roche, une main plus haut que l'autre. */
  accroche: (o, { q, phase }) => { o.acc = 0.2 + 0.02 * Math.sin(q * 2.2 + phase); o.tangue = 0.06; o.suit = 0; o.coudes = 1; o.mg.set(-0.26, 0.88, 0.2); o.md.set(0.24, 0.72, 0.22); o.tete = [-0.35, 0.2 * Math.sin(q * 0.8 + phase), 0]; o.pieds = [v(-0.2, 0.14, 0.1), v(0.22, 0.34, 0.14)]; },
  hisse: (o, { q }) => { const k = E(q, 0, 0.16), f = E(q, 0.16, 0.5); o.vif = true; o.suit = 0; o.acc = 0.55 * k * (1 - f); o.tangue = 0.1; o.coudes = 1; o.mg.set(-0.24, 0.9 + 0.1 * f, 0.2); o.md.set(0.24, 0.9 + 0.12 * f, 0.2); o.tete = [-0.5, 0, 0]; o.pieds = [v(-0.2, 0.1 + 0.2 * f, 0.02 - 0.1 * f), v(0.22, 0.1, -0.16 * f)]; },
  /** La détente d'un saut : les bras tirent vers le haut. */
  saute: (o, { q }) => { const k = E(q, 0, 0.12), f = E(q, 0.12, 0.3); o.vif = true; o.suit = 0; o.acc = 0.5 * k * (1 - f); o.tangue = 0.3 * k - 0.24 * f; o.coudes = 0.8; o.mg.set(-0.34, 0.1 - 0.3 * k + 0.95 * f, -0.2 * k + 0.3 * f); o.md.set(0.34, 0.1 - 0.3 * k + 0.95 * f, -0.2 * k + 0.3 * f); o.pieds = [v(-0.16, 0.1 + 0.1 * f, 0.18 * f), v(0.18, 0.1, -0.36 * f)]; },
  tire: (o, { q }) => { const s = Math.sin(q * 7); o.vif = true; o.acc = 0.4; o.tangue = -0.3 + 0.06 * s; o.suit = 0.2; o.coudes = 0.9; o.mg.set(-0.06, 0.3 - 0.1 * s, 0.4); o.md.set(0.06, 0.3 + 0.1 * s, 0.36); o.pieds = [v(-0.22, 0.1, 0.34), v(0.22, 0.1, 0.1)]; },
  tend: (o) => { o.acc = 0.06; o.tangue = 0.12; o.suit = 0.8; o.coudes = 0.4; o.md.set(0.1, 0.22, 0.56); o.ad.set(0, 1, 0); o.mg.set(-0.26, -0.1, 0.02); },
  /** Un coup d'épaule vers l'avant, le poing suit. */
  heurte: (o, { q }) => { const b = E(q, 0, 0.14), f = E(q, 0.14, 0.26); o.vif = true; o.suit = 0.5; o.acc = 0.3 + 0.2 * f; o.lacet = -0.5 * b + 1.1 * f; o.tangue = 0.1 + 0.3 * f; o.coudes = 0.8; o.md.set(0.34 - 0.26 * f, 0.26 + 0.14 * f, -0.14 * b + 0.66 * f); o.mg.set(-0.36, 0.3, 0.2 - 0.3 * f); o.pieds = [v(-0.2, 0.1, 0.2 + 0.24 * f), v(0.22, 0.12, -0.34)]; },
  calme: (o, { q }) => { o.saut = -0.66; o.tangue = 0.02; o.suit = 0; o.coudes = 1; o.mg.set(-0.34, -0.02 + 0.006 * Math.sin(q * 1.6), 0.3); o.md.set(0.34, -0.02, 0.3); o.ag.set(1, 0, 0); o.ad.set(1, 0, 0); o.pieds = [v(0.16, 0.1, 0.34), v(-0.16, 0.12, 0.28)]; },
  bras: (o, { r }) => { o.tangue = -0.03; o.suit = 0.3; o.coudes = 1; o.mg.set(0.12, 0.26 + r * 0.005, 0.2); o.md.set(-0.12, 0.23 + r * 0.005, 0.22); },
};
/** Ce que dit son visage : sourcils (hauteur, pente vers le nez), yeux, bouche. */
type Mine = { h: number; p: number; yeux: "ouverts" | "rit" | "clos"; bouche: "bouche" | "crie" | "effort" | "moue" };
const MINES: Record<string, Mine> = { calme: { h: 0, p: 0, yeux: "ouverts", bouche: "bouche" }, attentif: { h: 0.003, p: 0.1, yeux: "ouverts", bouche: "bouche" }, effort: { h: -0.007, p: 0.3, yeux: "ouverts", bouche: "effort" }, joie: { h: 0.012, p: -0.12, yeux: "rit", bouche: "crie" }, fier: { h: 0.007, p: 0, yeux: "ouverts", bouche: "crie" }, decu: { h: 0.006, p: -0.38, yeux: "ouverts", bouche: "moue" }, surpris: { h: 0.014, p: -0.08, yeux: "ouverts", bouche: "moue" }, serein: { h: 0.004, p: -0.06, yeux: "clos", bouche: "bouche" } };
const HUMEUR: Record<string, string> = { pret: "attentif", garde: "attentif", vise: "effort", frappe: "effort", plonge: "effort", tient: "fier", glisse: "surpris", genoux: "joie", poing: "fier", sacre: "joie", joie: "joie", applaudit: "joie", tete: "decu", triste: "decu", court: "effort", porte: "attentif", lance: "effort", attrape: "fier", defie: "fier", recule: "surpris", appelle: "fier", marque: "attentif", pousse: "effort", assis: "fier", accroche: "effort", hisse: "effort", saute: "effort", tire: "effort", tend: "calme", heurte: "effort", calme: "serein" };
/** Un joueur du Cratère : son maillot, son numéro, ses gants s'il garde, son liseré de lumière. `loin` : au bord du terrain, tout est fondu en une pièce. */
export class Athlete extends Personnage {
  readonly mat: MeshStandardMaterial; private coque: Mesh[] = []; private gants: BufferGeometry; private nues: BufferGeometry; private torseGeo: BufferGeometry; private f: { yeux: Mesh; iris: Mesh; s: [Mesh, Mesh]; b: Mesh; G: Pieces["geo"]; yeuxG: BufferGeometry } | null = null; private mine = { h: 0, p: 0 }; /** Hors de l'image, sur ordre de la scène. */ cache = false; /** Une mine imposée par la scène, sinon celle de sa posture. */ humeur: string | null = null;
  constructor(p: Pieces, readonly look: Look, c: Commun, fin: boolean, readonly i: number, readonly camp: 0 | 1, aura?: Material, loin = false) {
    const mat = matiere(c, { fin, couleurs: [new Color(CHEVEUX[look.hairColor % 6]), new Color(MAILLOT[camp]), new Color(SHORT[look.outfit % 5]), new Color(PEAU[look.skin % 4])] }), n = (i % 99) + 1, G = p.geo, mk = look.mark % 5, torse = fusionne([G.torse!, ...(n < 10 ? [G[`n-${n}-c`]!] : [G[`n-${Math.floor(n / 10)}-g`]!, G[`n-${n % 10}-d`]!])]), yeux = `yeux-${look.eyes % 4}`;
    super({ pieces: { ...p, geo: { ...G, "torse-n": torse } }, matiere: mat, tete: ["tete", `cheveux-${look.hair % 8}`, ...(mk ? [`marque-${mk}`] : []), ...(loin ? [yeux, "iris", "sourcil-0", "sourcil-1", "bouche"] : [])], corps: { torse: "torse-n" }, squelette: CORPS, phase: i * 1.7, postures: POSES });
    this.mat = mat; this.torseGeo = torse; this.nues = G.avant!; this.gants = G.gant!; if (!loin) { const m = (k: string) => { const q = new Mesh(G[k]!, mat); this.tete.add(q); return q; }; this.f = { yeux: m(yeux), iris: m("iris"), s: [m("sourcil-0"), m("sourcil-1")], b: m("bouche"), G, yeuxG: G[yeux]! }; }
    if (aura) for (const m of [this.torse, ...this.br, ...this.cu, ...this.ti]) { const q = new Mesh(m.geometry, aura); q.renderOrder = 4; q.visible = false; q.userData.coque = true; m.add(q); this.coque.push(q); }
  }
  /** Liseré de lumière allumé ou non. */
  set aura(x: boolean) { for (const q of this.coque) q.visible = x; }
  set gante(x: boolean) { for (const m of this.av) m.geometry = x ? this.gants : this.nues; }
  override ombre(x: boolean) { super.ombre(x); for (const q of this.coque) q.castShadow = q.receiveShadow = false; for (const q of this.traits) q.castShadow = false; }
  /** Yeux, sourcils et bouche : posés sur la tête, qui porte déjà leur ombre et leur flou. */
  private get traits(): Mesh[] { const f = this.f; return f ? [f.yeux, f.iris, ...f.s, f.b] : []; }
  /** Aux niveaux modestes, les rôles de fond ne portent que l'ombre du corps et des jambes. */
  sobre(loin = false) { for (const m of [...this.br, ...this.av]) m.castShadow = false; if (loin) this.g.traverse((o) => { const m = o as Mesh; if (m.isMesh && m !== this.torse && !this.cu.includes(m)) m.castShadow = false; }); }
  mobile() { const t = new Set<Object3D>(this.traits); this.g.traverse((o) => { if (!o.userData.coque && !t.has(o)) o.layers.enable(MOBILE); }); }
  override avance(dt: number, t: number) {
    super.avance(dt, t); const f = this.f; if (!f) return; const q = this.t0, k = 1 - Math.exp(-dt * 12), M = MINES[this.humeur ?? (this.posture === "glisse" && q > 0.7 ? "decu" : HUMEUR[this.posture] ?? "calme")]!, b = (t + this.phase * 1.3) % 3.4, ferme = M.yeux === "clos" || (M.yeux === "ouverts" && (b < 0.11 || (this.i % 3 === 0 && b > 0.22 && b < 0.32)));
    // les sourcils vivent, l'iris cherche ce qu'il regarde, la paupière bat
    this.mine.h += (M.h + Math.sin(t * 1.1 + this.phase) * 0.0016 - this.mine.h) * k; this.mine.p += (M.p - this.mine.p) * k; f.s.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(s * 0.058, 0.041 + this.mine.h, 0); m.rotation.z = s * this.mine.p; m.position.x -= s * 0.058 * Math.cos(this.mine.p) - 0.041 * Math.sin(s * this.mine.p); m.position.y -= s * 0.058 * Math.sin(s * this.mine.p) + 0.041 * Math.cos(this.mine.p); });
    f.yeux.geometry = M.yeux === "rit" ? f.G.rit! : ferme ? f.G.clos! : f.yeuxG; f.iris.visible = M.yeux === "ouverts" && !ferme; const r = this.regard(); f.iris.position.x += (Math.max(-0.0075, Math.min(0.0075, r.x)) - f.iris.position.x) * k; f.iris.position.y += (Math.max(-0.005, Math.min(0.004, r.y)) - f.iris.position.y) * k; f.b.geometry = f.G[M.bouche]!;
  }
  private regard() { const v2 = this.vise.clone(); this.tete.updateWorldMatrix(true, false); this.tete.worldToLocal(v2); const d = Math.max(0.3, v2.z); return { x: (v2.x / d) * 0.016, y: (v2.y / d) * 0.012 }; }
  /** Le bout de ses mains, dans le monde. */
  paume(w: Vector3) { const a = this.mains[0].getWorldPosition(new Vector3()); return this.mains[1].getWorldPosition(w).add(a).multiplyScalar(0.5); }
  override detruit() { super.detruit(); this.mat.dispose(); this.torseGeo.dispose(); }
}
