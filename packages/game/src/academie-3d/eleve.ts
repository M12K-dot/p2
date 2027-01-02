import { CircleGeometry, Color, Mesh, ShaderMaterial, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import type { StudentLook } from "../academie-des-sceaux/eleves";
import { Ressort } from "../trois-d/anime";
import { fusionne, type Pieces } from "../trois-d/lire";
import { matiere, type Commun } from "../trois-d/matiere";
import { Personnage, type Posture, type Squelette, type Tenue } from "../trois-d/personnage";

const PEAU = ["#b87449", "#935a3b", "#cc8e5e", "#7a4a35"], CHEVEUX = ["#1c1628", "#efe4cb", "#cf3f30", "#ec8330", "#3f5cc4", "#178069"], CAPE = [["#1d5a60", "#dff26a"], ["#7a2f5c", "#f6c9a0"], ["#22684a", "#f6c9a0"], ["#d5dccb", "#cf3f88"], ["#3a3d82", "#dff26a"]] as const;
/** Plus longs et plus droits que les agents de La Classe Furtive : la robe tombe jusqu'au sol. */
export const SILHOUETTE: Squelette = { hanche: 0.87, epaule: [0.175, 0.385], cou: 0.7, bras: 0.27, avant: 0.27, cuisse: 0.4, tibia: 0.4, ecart: 0.07, cheville: 0.08 };
/** Trois coupes : la longue robe, la tunique sur pantalon, le manteau droit. */
export type Coupe = "robe" | "tunique" | "manteau";
/** L'étoffe du bas : encre, prune, terre, lin, nuit, mousse. */
const ETOFFE = ["#16343a", "#4a2348", "#5c3620", "#b9ad8e", "#24356e", "#2f4a2c"] as const;
/** Le corps de chacun, tiré de son portrait : toujours le même pour le même élève. Petit trapu ou grand fil, trois coupes, cape entière, cape d'épaule ou écharpe. */
export function carrure(l: StudentLook): { garcon: boolean; taille: number; large: number; coupe: Coupe; cape: [number, number, number]; col: "cape" | "epaule" | "echarpe" | "capuche"; etoffe: string; cheveux: number } {
  const n = l.hair * 7 + l.hairColor * 3 + l.skin * 5 + l.eyes * 11 + l.mark * 2 + l.outfit, h = l.hair % 8, garcon = [0, 2, 3, 5].includes(h) || (h === 7 && n % 2 === 0), coupe = (garcon ? ["tunique", "manteau", "tunique", "robe"] : ["robe", "tunique", "robe", "manteau"])[n % 4] as Coupe, col = (["cape", "echarpe", "epaule", "capuche", "cape"] as const)[(n >> 1) % 5]!, g = (l.skin + l.eyes * 2 + l.hairColor) % 6;
  return { garcon, taille: [0.84, 1.04, 0.94, 1.13, 0.88, 1][g]! + (garcon ? 0.02 : 0), large: (garcon ? 1.06 : 0.9) + ((n >> 2) % 4) * 0.07, coupe, cape: [(coupe === "manteau" ? 0.86 : 1) * (col === "epaule" ? 0.56 : 1), coupe === "tunique" ? 0.56 : col === "epaule" ? 0.72 : 1, col === "epaule" ? 0.13 : 0], col, etoffe: ETOFFE[(l.outfit * 2 + l.hair + l.mark) % 6]!, cheveux: garcon && h === 5 ? 8 : h };
}
/** Cinq airs : franc, ravi, décidé, désolé, surpris. Chaque posture a le sien. */
type Air = "franc" | "ravi" | "ferme" | "doux";
const AIRS: Record<string, Air> = { trace: "ferme", tient: "ferme", arme: "ferme", pousse: "ferme", garde: "ferme", bande: "ferme", decoche: "ferme", recule: "ferme", jette: "ferme", rate: "doux", touche: "doux", souffle: "doux", las: "doux", brandit: "ravi", leve: "ravi", joie: "ravi", ...Object.fromEntries(["bondit", "danse", "poing", "topeD", "topeG", "epaules", "caresse", "serre", "vague", "ouvre", "applaudit"].map((x) => [x, "ravi"])) }, BOUCHE: Record<Air, string> = { franc: "bouche", ravi: "rire", ferme: "ferme", doux: "oh" };
/** Lève la main vers le voisin, frappe, repart. `c` : 1 à sa droite sur l'image, -1 à sa gauche. */
const tope = (o: Tenue, q: number, c: number, p: number) => { const w = (q * 0.95) % 1, k = Math.min(1, q * 3), f = Math.exp(-(((w - 0.35) / 0.1) ** 2)), loin = new Vector3(c * (p * 0.62 + p * 0.38 * f), 0.56 + 0.16 * k + 0.05 * f, 0.16), pres = new Vector3(-c * 0.22, 0.12, 0.16); o.suit = 0.2; o.vif = true; o.saut = 0.07 * f; o.acc = 0.1 * (1 - f); o.lacet = c * 0.3; o.roulis = -c * 0.06 * f; o.coudes = 0.6; o.tete = [-0.08, c * 0.25, 0]; if (c > 0) { o.md.copy(loin); o.mg.copy(pres); } else { o.mg.copy(loin); o.md.copy(pres); } o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); };
/** Une ombre douce sous les pieds : sans elle, on croit qu'il flotte. */
const TACHE = new CircleGeometry(0.46, 24).rotateX(-Math.PI / 2), OMBRE = () => new ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float k;void main(){float d=length(v);gl_FragColor=vec4(0.,.01,.015,k*.62*smoothstep(1.,.12,d));}" });
const s = (q: number, a = 1) => Math.sin(q * a), sm = (k: number) => k * k * (3 - 2 * k);
/**
 * Un exorciste : tout passe par ses mains. Il les ouvre, trace un cercle plus grand que lui, le tient, puis le pousse.
 * `trace` : avancée du tracé, de 0 à 1, que le doigt du joueur conduit.
 */
export class Exorciste extends Personnage {
  readonly mat: MeshStandardMaterial; private bas: MeshStandardMaterial; private cape: Mesh; private robe: Mesh; private rx = new Ressort(0, 46, 6); private rz = new Ressort(0, 40, 5); private dx = new Vector3(); private m: { k: number; p: number }; readonly corps_: ReturnType<typeof carrure>; /** Souffle qui prend les étoffes. */ vent = 0;
  constructor(p: Pieces, look: StudentLook, c: Commun, fin: boolean, readonly i: number, hausse = 1, equipe?: readonly [string, string]) {
    const m = { k: 0, p: 0.5 }, K = carrure(look), B = K.garcon ? "-b" : "", e = look.eyes % 4, mk = look.mark % 5, [v, l] = equipe ?? CAPE[look.outfit % 5]!, mat = matiere(c, { fin, couleurs: [new Color(CHEVEUX[look.hairColor % 6]), new Color(v), new Color(l), new Color(PEAU[look.skin % 4])] });
    const P: Record<string, Posture> = {
      // au repos : les paumes ouvertes devant soi, comme on présente une lampe
      pret: (o, { t, phase }) => { o.suit = 0.55; o.tangue = 0.02; o.coudes = 0.55; const y = 0.13 + s(t * 1.3 + phase) * 0.008; o.mg.set(-0.2, y, 0.3); o.md.set(0.2, y, 0.3); o.ag.set(0.3, 1, 0); o.ad.set(-0.3, 1, 0); },
      // le tracé : les deux mains partent du nombril et ouvrent un grand cercle jusqu'au-dessus de la tête
      trace: (o, { t }) => { const k = sm(Math.min(1, m.k)), a = k * 2.5; o.suit = 0.7; o.coudes = 0.6; o.tangue = 0.06 - k * 0.14; const x = 0.07 + Math.sin(a) * 0.37 + k * 0.1, y = 0.3 - Math.cos(a) * 0.37 + k * 0.03, z = 0.3 - k * 0.1; o.mg.set(-x, y + s(t * 9) * 0.006 * k, z); o.md.set(x, y + s(t * 9 + 2) * 0.006 * k, z); o.ag.set(0, 0.3, 1); o.ad.set(0, 0.3, 1); o.tete = [-0.1 * k, 0, 0]; },
      // le sceau est là : on le tient à bout de bras, il pousse
      tient: (o, { t }) => { o.suit = 0.7; o.coudes = 0.7; o.tangue = -0.05; const b = s(t * 2.1) * 0.016; o.mg.set(-0.45, 0.66 + b, 0.2); o.md.set(0.45, 0.66 - b, 0.2); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); o.tete = [-0.12, 0, 0]; },
      // l'élan : tout se ramasse contre la poitrine
      arme: (o) => { o.suit = 0.8; o.tangue = -0.12; o.coudes = 1; o.mg.set(-0.16, 0.34, 0.12); o.md.set(0.16, 0.34, 0.12); o.ag.set(0, 1, 0.3); o.ad.set(0, 1, 0.3); },
      pousse: (o, { q }) => { const k = Math.min(1, q / 0.12); o.suit = 0.9; o.vif = true; o.tangue = 0.26 * k; o.coudes = 0.6; o.mg.set(-0.13, 0.4, 0.12 + 0.4 * k); o.md.set(0.13, 0.4, 0.12 + 0.4 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [new Vector3(-0.1, 0.08, 0.2), new Vector3(0.1, 0.08, -0.22)]; },
      lit: (o, { t }) => { o.suit = 0.85; o.tangue = 0.05; o.coudes = 0.5; o.mg.set(-0.07, 0.32, 0.13); o.md.set(0.14, 0.62 + s(t * 1.9) * 0.012, 0.44); o.ag.set(0.6, 0.6, 0); o.ad.set(-0.3, 1, 0.1); },
      // raté : la lumière lui file entre les doigts, il secoue la main
      rate: (o, { q }) => { o.suit = 0.5; o.tangue = 0.12; o.tete = [0.24, Math.sin(q * 11) * 0.16 * Math.exp(-q * 2), 0]; o.coudes = 0.7; o.mg.set(-0.13, 0.22, 0.3); o.md.set(0.15 + Math.sin(q * 26) * 0.035 * Math.exp(-q * 2.4), 0.25, 0.3); o.ag.set(0.5, 1, 0); o.ad.set(-0.5, 1, 0); },
      garde: (o, { t }) => { o.suit = 0.7; o.tangue = 0.2; o.recul = -0.1; o.coudes = 0.9; o.mg.set(0.07, 0.5 + s(t * 22) * 0.005, 0.27); o.md.set(-0.07, 0.43, 0.31); o.ag.set(0, 0.4, 1); o.ad.set(0, 0.4, 1); o.tete = [0.22, 0, 0]; },
      // viser : le bras gauche tendu vers la cible, la main droite recule la lumière comme une corde
      bande: (o, { t }) => { const k = sm(Math.min(1, m.k)); o.suit = 0.9; o.lacet = 0.42 * k; o.tangue = -0.04 * k; o.coudes = 0.9; o.mg.set(-0.1, 0.42, 0.5); o.md.set(0.1 + 0.16 * k, 0.43, 0.42 - 0.44 * k + s(t * 23) * 0.004 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [new Vector3(-0.1, 0.08, 0.16), new Vector3(0.12, 0.08, -0.2)]; },
      decoche: (o, { q }) => { const k = Math.min(1, q / 0.1); o.suit = 0.9; o.vif = true; o.lacet = 0.34; o.tangue = 0.05; o.coudes = 0.9; o.mg.set(-0.1, 0.43, 0.53); o.md.set(0.26 + 0.1 * k, 0.45 + 0.08 * k, -0.06 - 0.18 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); o.pieds = [new Vector3(-0.1, 0.08, 0.16), new Vector3(0.12, 0.08, -0.2)]; },
      // lancer par-dessus l'épaule
      recule: (o) => { const k = sm(Math.min(1, m.k)); o.suit = 0.8; o.lacet = 0.5 * k; o.tangue = -0.1 * k; o.coudes = 0.7; o.mg.set(-0.18, 0.3 + 0.16 * k, 0.36); o.md.set(0.2 + 0.06 * k, 0.3 + 0.46 * k, 0.3 - 0.5 * k); o.ad.set(0, 1, 0); },
      jette: (o, { q }) => { const k = Math.min(1, q / 0.13); o.suit = 0.8; o.vif = true; o.lacet = 0.5 - k * 0.95; o.tangue = 0.24 * k; o.mg.set(-0.2, 0.34 - 0.2 * k, 0.3 - 0.2 * k); o.md.set(0.26 - 0.1 * k, 0.76 - 0.34 * k, -0.2 + 0.7 * k); o.pieds = [new Vector3(-0.1, 0.08, 0.24), new Vector3(0.1, 0.08, -0.22)]; },
      // dénouer, recoudre : les mains vont et viennent devant soi
      noue: (o, { t }) => { const k = 0.3 + m.k * 0.7, w = t * 13; o.suit = 0.85; o.tangue = 0.12; o.coudes = 0.75; o.tete = [0.12, 0, 0]; o.mg.set(-0.11 - s(w) * 0.07 * k, 0.36 + Math.cos(w) * 0.05 * k, 0.36); o.md.set(0.11 + s(w + 1.6) * 0.07 * k, 0.36 - Math.cos(w + 1.6) * 0.05 * k, 0.36); o.ag.set(0.4, 0.8, 0.3); o.ad.set(-0.4, 0.8, 0.3); },
      // tenir un objet à deux mains devant le cœur
      tientObjet: (o, { t }) => { o.suit = 0.5; o.tangue = -0.02; o.coudes = 0.6; const y = 0.24 + s(t * 1.7) * 0.008; o.mg.set(-0.13, y, 0.29); o.md.set(0.13, y, 0.29); o.ag.set(0.3, 1, 0); o.ad.set(-0.3, 1, 0); },
      brandit: (o, { q, t }) => { const k = sm(Math.min(1, q * 2.4)); o.suit = 0.2; o.tangue = -0.1 * k; o.coudes = 0.5; o.tete = [-0.16 * k, 0, 0]; o.acc = 0.1 * k * Math.abs(s(t * 3.4)); o.mg.set(-0.14, 0.24 + 0.68 * k, 0.28 - 0.2 * k); o.md.set(0.14, 0.24 + 0.68 * k + s(t * 2) * 0.01, 0.28 - 0.2 * k); o.ag.set(0, 1, 0); o.ad.set(0, 1, 0); },
      // lever un anneau à bout de bras
      leve: (o, { q, t }) => { const k = sm(Math.min(1, q * 2)); o.suit = 0.1; o.tangue = -0.05 * k; o.coudes = 0.4; o.tete = [-0.06 * k, 0, Math.sin(t * 2.2) * 0.04]; o.mg.set(-0.3, 0.3 + 0.62 * k, 0.24 - 0.16 * k); o.md.set(0.3, 0.3 + 0.62 * k + s(t * 2.2) * 0.02, 0.24 - 0.16 * k); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); },
      // touché : il recule d'un pas, un bras devant le visage
      touche: (o, { q }) => { const k = Math.exp(-q * 2.6); o.suit = 0.5; o.recul = -0.24 * k; o.tangue = -0.3 * k + 0.04; o.coudes = 0.8; o.tete = [-0.1 * k, 0.2 * k, 0]; o.mg.set(-0.12, 0.34 + 0.2 * k, 0.3); o.md.set(0.2 + 0.12 * k, 0.2, 0.1); },
      // assis dans l'air, les paumes vers le ciel
      flotte: (o, { t }) => { o.acc = 1.5; o.suit = 0.3; o.tangue = -0.02 + s(t * 1.3) * 0.02; o.tete = [-0.06, 0, 0]; o.coudes = 0.7; o.mg.set(-0.4, 0.26 + s(t * 1.1) * 0.02, 0.18); o.md.set(0.4, 0.26 + s(t * 1.1 + 1) * 0.02, 0.18); o.ag.set(0.3, 1, 0); o.ad.set(-0.3, 1, 0); },
      // les deux mains au bord de la table, penché en avant
      penche: (o, { t, phase }) => { o.suit = 0.8; o.tangue = 0.3 + s(t * 0.9 + phase) * 0.02; o.tete = [0.06, s(t * 0.5 + phase) * 0.2, 0]; o.coudes = 0.4; o.mg.set(-0.26, 0.02, 0.4); o.md.set(0.26, 0.02, 0.4); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); },
      // assis par terre, il souffle
      souffle: (o, { t }) => { o.acc = 1.75; o.suit = 0.2; o.tangue = 0.16 + s(t * 2.6) * 0.03; o.tete = [0.2, 0, 0]; o.coudes = 0.3; o.mg.set(-0.22, 0.02, 0.2); o.md.set(0.22, 0.02, 0.2); },
      joie: (o, { q, phase }) => { o.suit = 0; o.tangue = -0.07; o.roulis = Math.sin(q * 2.6 + phase) * 0.035; o.coudes = 0.6; o.tete = [-0.1, 0, Math.sin(q * 2.6 + phase) * 0.06]; const k = Math.min(1, q * 2.2), w = Math.sin(q * 5.2 + phase); o.mg.set(-0.3 - 0.12 * k, 0.2 + 0.6 * k + w * 0.02, 0.12); o.md.set(0.3 + 0.12 * k, 0.2 + 0.6 * k - w * 0.02, 0.12); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); },
      // ── les joies : une par victoire ──
      bondit: (o, { q, phase }) => { const w = Math.abs(Math.sin(q * 4.6 + phase * 0.5)); o.vif = true; o.suit = 0; o.saut = w * 0.24; o.acc = (1 - w) * 0.3; o.tangue = -0.06; o.coudes = 0.6; o.tete = [-0.16, 0, Math.sin(q * 4.6) * 0.06]; o.mg.set(-0.38, 0.62 + 0.2 * w, 0.1); o.md.set(0.38, 0.62 + 0.2 * w, 0.1); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); },
      danse: (o, { q }) => { const w = q * 4.8, c = Math.sin(w); o.suit = 0; o.acc = 0.1 + 0.16 * Math.abs(Math.cos(w)); o.roulis = c * 0.13; o.lacet = c * 0.34; o.coudes = 0.9; o.tete = [-0.06, -c * 0.2, -c * 0.12]; o.mg.set(-0.3, 0.28 + 0.26 * c, 0.24); o.md.set(0.3, 0.28 - 0.26 * c, 0.24); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); o.pieds = [new Vector3(-0.13, 0.08 + Math.max(0, c) * 0.12, 0.05), new Vector3(0.13, 0.08 + Math.max(0, -c) * 0.12, 0.05)]; },
      poing: (o, { q }) => { const k = sm(Math.min(1, q * 3)), w = Math.abs(Math.sin(q * 3.4)); o.suit = 0.1; o.vif = true; o.saut = w * 0.06 * k; o.acc = 0.14 * (1 - w); o.tangue = -0.1 * k; o.lacet = -0.2 * k; o.coudes = 0.8; o.tete = [-0.2 * k, 0.1, 0.06]; o.mg.set(-0.2, 0.16, 0.14); o.md.set(0.2 + 0.16 * k, 0.4 + (0.34 + 0.18 * w) * k, 0.1); o.ag.set(0.4, 0.2, 1); o.ad.set(0, 0, 1); },
      // taper dans la main du voisin : de son côté, encore et encore
      topeD: (o, { q }) => tope(o, q, 1, m.p), topeG: (o, { q }) => tope(o, q, -1, m.p),
      // bras dessus, bras dessous : tous se balancent ensemble
      epaules: (o, { q }) => { const w = Math.sin(q * 3.1); o.suit = 0; o.acc = 0.07 + 0.07 * Math.abs(Math.cos(q * 3.1)); o.roulis = w * 0.1; o.tangue = -0.05; o.coudes = 0.7; o.tete = [-0.1, 0, w * 0.1]; o.mg.set(-0.5, 0.4, 0.06); o.md.set(0.5, 0.4, 0.06); o.ag.set(0, 0, 1); o.ad.set(0, 0, 1); },
      caresse: (o, { t, phase }) => { o.acc = 1.05; o.suit = 0.7; o.tangue = 0.5; o.coudes = 0.6; o.tete = [0.1, 0, s(t * 1.2 + phase) * 0.06]; o.mg.set(-0.18, 0.02, 0.24); o.md.set(0.1 + s(t * 3.2 + phase) * 0.09, 0.04 + Math.abs(s(t * 3.2 + phase)) * 0.03, 0.46); o.ag.set(0, 0.2, 1); o.ad.set(0.3, 1, 0); },
      serre: (o, { q, t }) => { const k = sm(Math.min(1, q * 2)); o.suit = 0.1; o.roulis = s(t * 2.2) * 0.07 * k; o.coudes = 0.9; o.tangue = 0.06; o.tete = [0.1 * k, 0, 0.16 * k]; o.mg.set(-0.17 + 0.1 * k, 0.3, 0.26); o.md.set(0.17 - 0.1 * k, 0.22, 0.27); o.ag.set(0.6, 1, 0); o.ad.set(-0.6, 1, 0); },
      // la vague : chacun se lève un temps après son voisin
      vague: (o, { q, phase }) => { const w = Math.max(0, Math.sin(q * 3.6 - phase * 0.42)), k = w * w; o.suit = 0; o.vif = true; o.saut = 0.16 * k; o.acc = 0.24 * (1 - Math.min(1, w * 2)); o.tangue = -0.08 * k; o.coudes = 0.5; o.tete = [-0.16 * k, 0, 0]; o.mg.set(-0.32 - 0.06 * k, 0.14 + 0.66 * k, 0.16); o.md.set(0.32 + 0.06 * k, 0.14 + 0.66 * k, 0.16); o.ag.set(0, 0.2, 1); o.ad.set(0, 0.2, 1); },
      ouvre: (o, { q, t }) => { const k = sm(Math.min(1, q * 1.8)); o.suit = 0; o.tangue = -0.16 * k; o.coudes = 0.4; o.tete = [-0.22 * k, 0, s(t * 1.7) * 0.05]; o.mg.set(-0.2 - 0.3 * k, 0.16 + 0.36 * k, 0.12); o.md.set(0.2 + 0.3 * k, 0.16 + 0.36 * k, 0.12); o.ag.set(0.2, 1, 0.3); o.ad.set(-0.2, 1, 0.3); },
      salue: (o, { q }) => { const k = sm(Math.min(1, q * 1.8)); o.suit = 0; o.tangue = 0.42 * k; o.coudes = 0.8; o.mg.set(-0.025, 0.3, 0.2); o.md.set(0.025, 0.3, 0.2); o.ag.set(0, 0.8, 0.6); o.ad.set(0, 0.8, 0.6); o.tete = [0.3 * k, 0, 0]; },
      las: (o) => { o.suit = 0.1; o.tangue = 0.17; o.coudes = 0.35; o.tete = [0.34, 0, 0]; o.mg.set(-0.21, -0.1, 0.14); o.md.set(0.21, -0.1, 0.14); },
    };
    super({ pieces: p, matiere: mat, tete: [`tete${B}`, ...(mk ? [`marque-${mk}`] : []), `cheveux-${K.cheveux}`], phase: i * 1.7, postures: P, squelette: { ...SILHOUETTE, epaule: [SILHOUETTE.epaule[0] * K.large, SILHOUETTE.epaule[1]], ecart: K.coupe === "tunique" ? 0.082 : SILHOUETTE.ecart } });
    this.m = m; this.mat = mat; this.corps_ = K; this.jambes = K.coupe === "tunique"; this.g.scale.setScalar(K.taille * hausse); this.torse.scale.set(K.large, 1, 0.94 + K.large * 0.06); this.tete.scale.setScalar(1.22 / (0.55 + K.taille * 0.49)); this.cape = new Mesh(p.geo.cape!, mat); this.cape.position.set(K.cape[2] * K.large, 0.44, -0.045); this.cape.scale.set(K.cape[0] * K.large, K.cape[1], 1); this.cape.visible = K.col === "cape" || K.col === "epaule"; this.bas = matiere(c, { fin, couleurs: [new Color(CHEVEUX[look.hairColor % 6]), new Color(K.etoffe), new Color(l), new Color(PEAU[look.skin % 4])] }); this.robe = new Mesh(p.geo.robe!, this.bas); if (K.col === "echarpe" || K.col === "capuche") { const q = new Mesh(p.geo[K.col]!, mat); q.castShadow = true; this.torse.add(q); } this.bassin.add(this.cape); this.g.add(this.robe); this.pieds_ = K.coupe === "tunique" ? [0, 1].map(() => new Mesh(p.geo.pied!, this.bas)) : []; this.g.add(...this.pieds_, this.tache); this.figure(p, e === 1 ? 1 : e === 3 ? 3 : 0, B); this.posture = "pret";
  }
  /** Tape dans la main d'un autre, placé à côté de lui. */
  tape(x: Exorciste) { const a = this.g, d = x.g.position.clone().sub(a.position), c = d.x * Math.cos(a.rotation.y) - d.z * Math.sin(a.rotation.y); this.m.p = Math.max(0.24, Math.min(0.52, Math.abs(c) / 2 / a.scale.x)); this.passe(c > 0 ? "topeD" : "topeG"); }
  set trace(k: number) { this.m.k = k; } get trace() { return this.m.k; }
  override avance(dt: number, t: number) {
    super.avance(dt, t); this.mine(dt); const b = this.bassin, h = b.position.y;
    // le pied reste à plat tant qu'il touche le sol, et pique du bout quand il le quitte
    for (const [i, p] of this.pieds_.entries()) { const j = this.ti[i]!; p.position.set(0, -SILHOUETTE.tibia, 0).applyQuaternion(j.quaternion).add(j.position); p.rotation.set(Math.min(0.75, Math.max(0, p.position.y - 0.085) * 3.2), (i ? 1 : -1) * 0.16, 0); }
    const vol = Math.max(0, h - SILHOUETTE.hanche); this.tache.position.y = 0.012; this.tache.scale.setScalar(1 - Math.min(0.5, vol * 1.6)); (this.tache.material as ShaderMaterial).uniforms.k!.value = 1 - Math.min(0.75, vol * 2.4); this.robe.position.set(b.position.x, h, b.position.z * 0.5); const K = this.corps_, L = K.large, H = h / SILHOUETTE.hanche; if (K.coupe === "tunique") this.robe.scale.set(0.9 * L, 0.5 * H, 0.95); else if (K.coupe === "manteau") this.robe.scale.set(0.78 * L, H, 0.82); else this.robe.scale.set(1, H, 1); this.robe.rotation.y += (b.rotation.y * 0.45 - this.robe.rotation.y) * (1 - Math.exp(-dt * 6));
    // les étoffes suivent le corps avec un temps de retard, et prennent le vent du fléau
    const g = this.g.position, vx = dt > 0 ? (g.x - this.dx.x) / dt : 0, vz = dt > 0 ? (g.z - this.dx.z) / dt : 0; this.dx.copy(g); const av = Math.hypot(vx, vz); this.vent *= Math.exp(-dt * 1.6);
    const rx = this.rx.avance(dt, 0.05 + Math.min(0.5, av * 0.28) + this.vent * (0.75 + 0.2 * Math.sin(t * 17 + this.phase)) + Math.sin(t * 0.9 + this.phase) * 0.018), rz = this.rz.avance(dt, Math.sin(t * 0.7 + this.phase) * 0.02 + this.vent * 0.12 * Math.sin(t * 11)); this.cape.rotation.set(rx - b.rotation.x * 0.8, 0, rz); this.robe.rotation.x = -this.vent * 0.1 - b.rotation.x * 0.12;
  }
  /** Le visage : deux calques changés d'un coup, le regard avec ses sourcils, et la bouche. */
  private pieds_: Mesh[] = []; /** À cacher quand il n'a pas de sol sous lui. */ readonly tache = new Mesh(TACHE, OMBRE()); private regards: Record<string, BufferGeometry> = {}; private bouches: Record<string, BufferGeometry> = {}; private regard: Mesh | null = null; private bouche: Mesh | null = null; private air: Air = "franc"; private clin = 1.5; private eclat = 0;
  private figure(p: Pieces, yeux: number, b: string) {
    const G = p.geo; for (const [k, h, y] of [["franc", "franc", yeux], ["ravi", "ravi", yeux], ["rit", "ravi", "rit"], ["clin", "franc", "rit"], ["ferme", "ferme", yeux], ["doux", "doux", yeux]] as const) this.regards[k] = fusionne([G[`yeux-${y}`]!, G[`sourcils-${h}${b}`]!]); this.bouches = { bouche: G.bouche!, rire: G.rire!, oh: G["bouche-oh"]!, ferme: G["bouche-ferme"]! };
    this.regard = new Mesh(this.regards.franc, this.mat); this.bouche = new Mesh(G.bouche!, this.mat); this.tete.add(this.regard, this.bouche); this.clin = 1 + (this.phase % 2);
  }
  /** Il cligne, et quand il est ravi ses yeux rient par moments. */
  private mine(dt: number) {
    if (!this.regard) return; this.clin -= dt; this.eclat += dt; if (this.clin < -0.11) this.clin = 2.2 + ((this.phase * 3.7 + this.eclat) % 2.6); const a = this.air, k = this.clin < 0 ? (a === "ravi" ? "rit" : "clin") : a === "ravi" ? ((this.eclat + this.phase) % 2.7 > 1.75 ? "rit" : "ravi") : a; this.regard.geometry = this.regards[k]!; this.bouche!.geometry = this.bouches[BOUCHE[a]]!;
  }
  private heureux = false; /** Il garde son grand sourire, quelle que soit la posture. */
  get gai() { return this.heureux; } set gai(v: boolean) { this.heureux = v; this.passe(this.posture); }
  override passe(h: string) { super.passe(h); this.air = this.heureux ? "ravi" : AIRS[h] ?? "franc"; }
  override detruit() { super.detruit(); for (const g of Object.values(this.regards)) g.dispose(); this.mat.dispose(); this.bas.dispose(); (this.tache.material as ShaderMaterial).dispose(); }
}
