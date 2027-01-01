/** Les candidats de l'examen, en volume : tunique croisée, grande écharpe, jambes bandées, rouleau dans le dos. Mêmes coiffures que leurs dessins (`../../src/trois-epreuves/personnages.ts`). */
import { ajoute, boite, boule, pose, rond, sdf, tore, tuyau, vide, type Champ, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { T, aplati, bois, corde, lueur, mat, taille, tissu } from "./outils";

/** Couleurs remplacées en jeu : cheveux, tunique, écharpe de l'équipe, peau. */
const cheveux: Matiere = { c: "#0000ff", r: 0.55, p: "cheveux", u: 0 }, tunique: Matiere = { c: "#0055ff", r: 0.88, p: "tissu", u: 0 }, echarpe: Matiere = { c: "#00aaff", r: 0.85, p: "tissu", u: 0 }, peau: Matiere = { c: "#00ffff", r: 0.58, p: "peau", u: 0 };
const S = sdf, lin = tissu(T.papier), pantalon = tissu("#2b4450"), paille: Matiere = { c: T.paille, r: 0.95, p: "tissu", u: 0 };

// ───── tête ronde, menton doux, joues pleines ; le cou descend à -0,2 ─────
const crane: Champ = S.union(0.07, S.boule([0, 0.022, -0.012], [0.16, 0.16, 0.16]), S.cone([0, -0.05, 0.035], [0, -0.108, 0.058], 0.098, 0.05), S.miroir(S.boule([0.066, -0.052, 0.062], 0.07)));
const tete: Champ = S.union(0.016, crane, S.cone([0, -0.028, 0.158], [0, -0.046, 0.17], 0.008, 0.0125), S.miroir(S.boule([0.162, -0.02, -0.008], [0.016, 0.034, 0.025])), S.cone([0, -0.08, -0.025], [0, -0.23, -0.03], 0.054, 0.056));
const surVisage = (f2: Champ, e: number): Champ => (x, y, z) => (z < 0.02 ? 1 : Math.max(crane(x, y, z) - e, f2(x, y, z)));
function visage(): Jeu {
  const t = vide(); ajoute(t, taille(tete, [-0.2, -0.25, -0.2], [0.2, 0.2, 0.22], 0.0115, 1300), peau);
  ajoute(t, taille(surVisage((x, y) => Math.max(Math.abs(x) - 0.024, Math.abs(y + 0.098 - x * x * 14) - 0.0036), 0.003), [-0.05, -0.12, 0.05], [0.05, -0.07, 0.17], 0.0048, 90), mat("#3d1712"));
  const j: Jeu = { tete: { m: t, avec: [] } };
  const blanc = mat("#f2eadb", 0.4), iris = mat("#1a0d08", 0.5), E = [-0.11, -0.05, 0.05] as V3, F = [0.11, 0.09, 0.2] as V3, disque = (cx: number, cy: number, rx: number, ry: number): Champ => (x0, y) => { const x = Math.abs(x0) - cx; return (Math.hypot(x / rx, (y - cy) / ry) - 1) * Math.min(rx, ry); }, sourcil = (a: number, h: number): Champ => (x0, y) => { const x = Math.abs(x0) - 0.06; return Math.max(Math.abs(y - h - x * a + x * x * 9) - 0.0062 + Math.abs(x) * 0.07, Math.abs(x) - 0.034); };
  // grands yeux ouverts, décidés, rieurs, ou petits et calmes
  for (const k of [0, 1, 2, 3]) {
    const m = vide(), p = (f: Champ, e: number, pas: number, n: number, q: Matiere) => ajoute(m, taille(surVisage(f, e), E, F, pas, n), q), ry = k === 3 ? 0.021 : 0.031, rx = k === 3 ? 0.019 : 0.0245, oeil = disque(0.06, 0.004, rx, ry), forme: Champ = k === 1 ? (x, y, z) => Math.max(oeil(x, y, z), y - 0.017 - (Math.abs(x) - 0.06) * 0.35) : oeil;
    if (k === 2) p((x0, y) => { const x = Math.abs(x0) - 0.06; return Math.max(Math.abs(y - 0.012 + x * x * 20) - 0.0052, Math.abs(x) - 0.03); }, 0.006, 0.0042, 160, iris);
    else { p(forme, 0.0065, 0.0046, 260, blanc); p((x, y, z) => Math.max(disque(0.057, 0.001, rx * 0.66, ry * 0.72)(x, y, z), forme(x, y, z) + 0.0012), 0.0088, 0.0038, 200, iris); for (const s of [0.064, -0.05]) p((x, y) => Math.hypot(x - s, y - 0.013) - 0.0062, 0.0112, 0.0028, 40, lueur("#ffffff", 0.42)); }
    p(sourcil(k === 1 ? 0.45 : k === 2 ? -0.1 : 0.06, k === 1 ? 0.046 : 0.052), 0.0055, 0.0046, 110, cheveux); j[`yeux-${k}`] = { m, avec: [] };
  }
  { const m = vide(), b: Champ = (x, y) => Math.max((Math.hypot(x / 0.044, (y + 0.074) / 0.044) - 1) * 0.044, y + 0.077 - x * x * 6); ajoute(m, taille(surVisage(b, 0.0045), [-0.06, -0.14, 0.04], [0.06, -0.06, 0.18], 0.0045, 160), mat("#5a1a16", 0.5)); ajoute(m, taille(surVisage((x, y, z) => Math.max(b(x, y, z) + 0.003, -(y + 0.09 - x * x * 6)), 0.0066), [-0.06, -0.14, 0.04], [0.06, -0.06, 0.18], 0.004, 90), mat("#f4ecdd", 0.4)); j.rire = { m, avec: [] }; }
  const v = (n: number, f: Champ, e: number, min: V3, max: V3, pas: number, tris: number, q: Matiere) => { const m = vide(); ajoute(m, taille(surVisage(f, e), min, max, pas, tris), q); j[`marque-${n}`] = { m, avec: [] }; };
  v(1, (x0, y) => Math.min(...[[0.094, -0.04], [0.108, -0.054], [0.083, -0.058]].map(([a, b]) => Math.hypot(Math.abs(x0) - a!, y - b!) - 0.0058)), 0.0035, [-0.14, -0.08, 0.02], [0.14, -0.02, 0.17], 0.0046, 130, mat("#4f2a18"));
  v(2, (x, y) => Math.max(Math.abs(y + 0.022) - 0.0105, Math.abs(x) - 0.075), 0.0042, [-0.09, -0.05, 0.05], [0.09, 0, 0.19], 0.0056, 130, echarpe);
  v(3, (x, y) => Math.hypot(x, y - 0.094) - 0.014, 0.0045, [-0.03, 0.07, 0.08], [0.03, 0.12, 0.19], 0.0045, 60, lueur(T.kaki, 0.25));
  v(4, (x, y) => Math.max(Math.abs(y + 0.045 - (x - 0.09) * 0.25) - 0.011, Math.abs(x - 0.09) - 0.026), 0.0055, [0.05, -0.08, 0.03], [0.13, -0.02, 0.17], 0.0052, 80, lin);
  return j;
}
/** Calotte de cheveux : couvre le crâne, dégage le front. */
const calotte = (e = 0.024, front = 0.72): Champ => (x, y, z) => { const a = crane(x, y, z) - e, bord = z > 0 ? -0.01 + front * z + Math.abs(x) * 0.1 : -0.01 + 1.25 * z; return Math.max(a, (bord - y) * 0.8); };
/** Une touche de pinceau : pleine au départ, pointue au bout, un peu cambrée. */
const meche = (a: V3, b: V3, r: number, creux = 0.02) => S.meche([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + creux, (a[2] + b[2]) / 2], b], [r, r * 0.78, 0.005]);
function coiffures(): Jeu {
  const j: Jeu = {}, fait = (k: number, f: Champ, min: V3, max: V3, pas = 0.0135, n = 1500, plus?: (m: ReturnType<typeof vide>) => void) => { const m = vide(); ajoute(m, taille(f, min, max, pas, n), cheveux); plus?.(m); j[`cheveux-${k}`] = { m, avec: [] }; };
  const frange = (n: number, y: number, r: number, bas = 0.02) => Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * 2 - 1; return meche([t * 0.1, 0.15 - Math.abs(t) * 0.035, 0.1 - Math.abs(t) * 0.05], [t * 0.142 + 0.014, y - (i % 2) * bas, 0.168 - Math.abs(t) * 0.066], r); });
  // 0 : mèches au vent, toutes vers l'arrière
  fait(0, S.union(0.028, calotte(0.028), ...frange(5, 0.07, 0.042), ...Array.from({ length: 15 }, (_, i) => { const a = (i % 5) / 4, r = Math.floor(i / 5), x = (a - 0.5) * 0.26, y = 0.16 - r * 0.085 - Math.abs(a - 0.5) * 0.06; return meche([x * 0.8, y, -0.03 - r * 0.045], [x * 1.55, y + 0.13 - r * 0.055 + (i % 2) * 0.03, -0.24 - r * 0.02 - (i % 3) * 0.035], 0.062, 0.03); })), [-0.3, -0.22, -0.38], [0.3, 0.36, 0.23], 0.014, 2000);
  // 1 : deux longues tresses nouées
  fait(1, S.union(0.022, calotte(0.026), ...frange(5, 0.055, 0.042, 0.012), S.miroir(S.meche([[0.125, 0.02, -0.02], [0.168, -0.06, 0.0], [0.172, -0.13, 0.03]], [0.05, 0.04, 0.036])), S.miroir(S.union(0.012, ...Array.from({ length: 6 }, (_, i) => S.boule([0.172 - i * 0.004, -0.15 - i * 0.05, 0.04 + Math.sin(i) * 0.006 + i * 0.006], [0.036 - i * 0.002, 0.034, 0.033 - i * 0.002])))), S.miroir(S.meche([[0.15, -0.45, 0.076], [0.147, -0.52, 0.08]], [0.022, 0.006]))), [-0.26, -0.55, -0.24], [0.26, 0.24, 0.23], 0.0125, 2000, (m) => { for (const s of [-1, 1]) ajoute(m, tore(0.027, 0.0095, 16, 6), echarpe, pose([s * 0.151, -0.435, 0.075], [Math.PI / 2, 0, 0])); });
  // 2 : grand rond
  fait(2, (x, y, z) => S.moins(0.03, S.union(0.05, S.boule([0, 0.085, -0.045], [0.262, 0.235, 0.235]), calotte(0.03)), S.boule([0, -0.07, 0.2], [0.14, 0.155, 0.16]))(x, y, z) - 0.012 * Math.sin(x * 62) * Math.sin(y * 58 + 1) * Math.sin(z * 60), [-0.31, -0.2, -0.32], [0.31, 0.35, 0.23], 0.0135, 2000);
  // 3 : chignon haut, traversé d'une baguette
  fait(3, S.union(0.026, calotte(0.022), ...[-1, 0, 1].map((k) => meche([k * 0.07, 0.15, 0.1], [k * 0.13 + 0.02, 0.09, 0.158 - Math.abs(k) * 0.03], 0.036)), S.boule([0, 0.24, -0.05], [0.085, 0.072, 0.082]), S.boule([0, 0.3, -0.055], [0.055, 0.045, 0.053])), [-0.21, -0.22, -0.22], [0.21, 0.37, 0.23], 0.0125, 1400, (m) => { ajoute(m, tore(0.062, 0.014, 22, 8), echarpe, pose([0, 0.195, -0.045], [Math.PI / 2, 0, 0])); ajoute(m, rond(0.0075, 0.34, 8, 0.003), bois(T.clair, "Y"), pose([0, 0.25, -0.05], [0, 0, 1.25])); ajoute(m, boule(0.016, 10, 8), lueur(T.kaki, 0.3), pose([0.165, 0.305, -0.05])); });
  // 4 : queue de côté
  fait(4, S.union(0.028, calotte(0.026), ...frange(4, 0.055, 0.046), S.boule([0.13, 0.13, -0.08], 0.045), S.meche([[0.14, 0.14, -0.08], [0.26, 0.21, -0.13], [0.33, 0.06, -0.17], [0.32, -0.14, -0.16], [0.38, -0.28, -0.13]], [0.042, 0.078, 0.084, 0.06, 0.006]), S.meche([[0.28, 0.1, -0.15], [0.27, -0.1, -0.18], [0.23, -0.24, -0.16]], [0.066, 0.055, 0.006])), [-0.22, -0.32, -0.3], [0.44, 0.34, 0.23], 0.014, 1600, (m) => { ajoute(m, tore(0.045, 0.013, 18, 7), echarpe, pose([0.16, 0.155, -0.088], [0.5, 1.2, 0.2])); });
  // 5 : carré net
  fait(5, S.union(0.016, calotte(0.03), S.moins(0.02, S.boite([0, -0.05, -0.035], [0.188, 0.155, 0.165], 0.085), S.boite([0, -0.12, 0.12], [0.128, 0.18, 0.14], 0.05)), S.inter(S.boule([0, 0.05, 0.01], [0.176, 0.155, 0.19]), (_x, y, z) => Math.max(0.056 - y, 0.06 - z))), [-0.23, -0.25, -0.24], [0.23, 0.25, 0.23], 0.0125, 1400);
  // 6 : deux houppes
  fait(6, (x, y, z) => S.union(0.024, calotte(0.022), ...[-1, 1].map((k) => meche([k * 0.03, 0.16, 0.1], [k * 0.12, 0.075, 0.155], 0.036)), S.miroir(S.boule([0.155, 0.19, -0.05], 0.105)))(x, y, z) - (y > 0.08 ? 0.008 * Math.sin(x * 66) * Math.sin(y * 62) * Math.sin(z * 64) : 0), [-0.3, -0.22, -0.22], [0.3, 0.33, 0.23], 0.013, 1900, (m) => { for (const s of [-1, 1]) ajoute(m, tore(0.055, 0.013, 18, 7), echarpe, pose([s * 0.108, 0.125, -0.035], [Math.PI / 2, 0, s * 0.75])); });
  // 7 : foulard noué à l'arrière
  { const m = vide(), f: Champ = (x, y, z) => { const a = crane(x, y, z) - 0.02 - 0.003 * Math.sin(y * 70 + x * 20), bord = 0.062 + 0.02 * z; return Math.max(a, (bord - 0.1 * (z < 0 ? -z * 3 : 0) - y) * 0.9); }; ajoute(m, taille(S.union(0.012, f, S.boule([0, 0.02, -0.19], [0.035, 0.03, 0.028]), aplati(S.meche([[0.01, 0.015, -0.2], [0.07, -0.05, -0.25], [0.11, -0.16, -0.24]], [0.02, 0.036, 0.03]), 1, 1, 0.7), aplati(S.meche([[-0.01, 0.01, -0.2], [-0.05, -0.08, -0.26], [-0.055, -0.2, -0.25]], [0.02, 0.034, 0.026]), 1, 1, 0.7)), [-0.21, -0.25, -0.3], [0.21, 0.23, 0.2], 0.0125, 1400), echarpe); for (const [x, y, z] of [[0, 0.118, 0.145], [-0.075, 0.118, 0.125], [0.075, 0.118, 0.125]] as V3[]) ajoute(m, boule(0.015, 10, 8), mat("#fffaf0"), pose([x, y, z], [0, 0, 0], [1, 1, 0.5])); j["cheveux-7"] = { m, avec: [] }; }
  return j;
}
/** Corps articulé : chaque segment pend le long de -Y depuis son articulation. */
function corps(): Jeu {
  const tr = vide(), br = vide(), av = vide(), cu = vide(), ti = vide();
  // buste fin, tunique croisée qui s'ouvre en basques
  const buste: Champ = S.union(0.05, aplati(S.meche([[0, 0.02, 0], [0, 0.18, 0], [0, 0.325, 0]], [0.128, 0.126, 0.148]), 1, 1, 0.72), S.cone([-0.128, 0.345, -0.005], [0.128, 0.345, -0.005], 0.058, 0.058)), jupe: Champ = (x, y, z) => { const r = Math.hypot(x, z * 1.2), a = Math.atan2(x, z); return Math.max(Math.abs(r - 0.135 - (0.05 - y) * 0.3 - 0.006 * Math.sin(a * 9)) - 0.0145, y - 0.06, -0.19 - y + 0.02 * Math.cos(a * 2), z > 0 ? (0.018 + (0.04 - y) * 0.28 - Math.abs(x)) * 0.8 : -1) * 0.8; };
  ajoute(tr, taille(buste, [-0.24, -0.13, -0.17], [0.24, 0.46, 0.17], 0.0155, 900), tunique); ajoute(tr, taille(jupe, [-0.26, -0.23, -0.23], [0.26, 0.08, 0.23], 0.0115, 1500), tunique);
  const surBuste = (f: Champ, e: number): Champ => (x, y, z) => Math.max(buste(x, y, z) - e, f(x, y, z));
  // le croisé : un large revers de lin, de l'épaule à la hanche
  ajoute(tr, taille(surBuste((x, y, z) => Math.max(Math.abs((x - 0.005) * 0.8 + (y - 0.2) * 0.6) - 0.021, -z + 0.01), 0.008), [-0.2, 0.05, 0], [0.2, 0.42, 0.17], 0.0105, 420), lin); ajoute(tr, taille(surBuste((x, y, z) => Math.max(Math.abs((x + 0.03) * 0.8 - (y - 0.3) * 0.6) - 0.02, -z + 0.01, x + 0.02, 0.25 - y), 0.006), [-0.2, 0.2, 0], [0.05, 0.42, 0.17], 0.0105, 240), lin);
  // ceinture enroulée, nœud dans le dos
  for (const [y, r] of [[0.03, 0.137], [0.056, 0.134], [0.082, 0.131]] as const) ajoute(tr, tore(r, 0.0175, 34, 7), corde, pose([0, y, 0], [Math.PI / 2 + (y - 0.05) * 1.5, 0, 0], [1, 0.76, 1])); ajoute(tr, taille(S.union(0.014, S.boule([0, 0.055, -0.125], [0.04, 0.032, 0.03]), S.meche([[0, 0.05, -0.13], [0.05, -0.04, -0.17], [0.06, -0.16, -0.18]], [0.02, 0.022, 0.014]), S.meche([[0, 0.05, -0.13], [-0.035, -0.06, -0.17], [-0.03, -0.2, -0.175]], [0.02, 0.021, 0.013])), [-0.08, -0.23, -0.21], [0.1, 0.1, -0.08], 0.0115, 420), corde);
  // le rouleau de l'examen, en travers du dos
  const R = pose([0.01, 0.25, -0.168], [0, 0, 0.72]); ajoute(tr, rond(0.047, 0.42, 20, 0.008), { ...mat("#efe0ba", 0.8) }, R); for (const s of [-1, 1]) { ajoute(tr, rond(0.056, 0.035, 20, 0.008), bois(T.bois), R.clone().multiply(pose([0, s * 0.21, 0]))); ajoute(tr, rond(0.022, 0.06, 12, 0.008), bois(T.brun), R.clone().multiply(pose([0, s * 0.25, 0]))); } ajoute(tr, rond(0.0495, 0.06, 20, 0.003), echarpe, R); ajoute(tr, boule(0.021, 12, 8), { c: T.braise, r: 0.4, p: "caoutchouc", u: 0 }, R.clone().multiply(pose([0, 0, -0.046], [0, 0, 0], [1, 1, 0.4])));
  ajoute(tr, tuyau([[-0.13, 0.12, -0.13], [-0.155, 0.13, 0.02], [-0.06, 0.24, 0.125], [0.07, 0.345, 0.1], [0.15, 0.405, -0.02], [0.14, 0.36, -0.14]], 0.0105, 30, 6), corde);
  // écharpe : un gros anneau souple, plissé
  ajoute(tr, taille((x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z * 1.08), q = Math.hypot(r - 0.098, (y - 0.43 + z * 0.2) * 0.82); return q - 0.055 - 0.009 * Math.sin(a * 5 + y * 42) - 0.004 * Math.sin(a * 13); }, [-0.19, 0.32, -0.19], [0.19, 0.55, 0.19], 0.0125, 1100), echarpe);
  // manche large, ouverte au coude
  ajoute(br, taille(S.moins(0.008, S.cone([0, 0.0, 0], [0, -0.245, 0.004], 0.058, 0.084), S.cone([0, -0.2, 0.004], [0, -0.38, 0.004], 0.052, 0.1), (_x, y) => y + 0.272), [-0.11, -0.3, -0.11], [0.11, 0.08, 0.11], 0.0125, 560), tunique); ajoute(br, tore(0.079, 0.0095, 24, 6), lin, pose([0, -0.262, 0.004], [Math.PI / 2, 0, 0]));
  // avant-bras nu, bandes de lin au poignet, main à demi fermée autour de l'axe Z
  ajoute(av, taille(S.cone([0, 0.03, 0], [0, -0.21, 0], 0.041, 0.03), [-0.07, -0.25, -0.07], [0.07, 0.09, 0.07], 0.012, 180), peau); for (let i = 0; i < 5; i++) ajoute(av, tore(0.0345 - i * 0.0006, 0.0085, 16, 5), lin, pose([0, -0.118 - i * 0.0175, 0], [Math.PI / 2 + (i % 2 ? 0.14 : -0.1), 0, 0]));
  const main: Champ = S.union(0.011, S.boite([0.008, -0.248, 0], [0.02, 0.036, 0.04], 0.018), S.cone([0, -0.19, 0], [0.003, -0.222, 0], 0.028, 0.029), ...[0, 1, 2, 3].map((i) => S.meche([[0.014, -0.28, 0.03 - i * 0.02], [-0.008, -0.308 + Math.abs(i - 1.5) * 0.004, 0.032 - i * 0.021], [-0.034, -0.302, 0.031 - i * 0.02], [-0.043, -0.277, 0.03 - i * 0.019]], [0.0128, 0.0128, 0.0118, 0.0095])), S.meche([[0.002, -0.226, 0.034], [-0.022, -0.242, 0.05], [-0.043, -0.262, 0.046]], [0.0155, 0.0145, 0.011])); ajoute(av, taille(main, [-0.07, -0.34, -0.06], [0.05, -0.17, 0.08], 0.0074, 900), peau);
  // pantalon large, serré sous le genou ; bandes de lin ; sandale de paille
  ajoute(cu, taille(S.union(0.03, S.cone([0, 0, 0], [0, -0.2, 0.0], 0.09, 0.1), S.cone([0, -0.2, 0], [0, -0.385, 0.006], 0.1, 0.082)), [-0.13, -0.49, -0.13], [0.13, 0.11, 0.13], 0.0165, 300), pantalon);
  ajoute(ti, taille(S.union(0.025, S.boule([0, 0.0, 0.004], [0.086, 0.08, 0.088]), S.cone([0, -0.04, 0], [0, -0.13, 0], 0.08, 0.05)), [-0.11, -0.2, -0.11], [0.11, 0.1, 0.12], 0.0155, 240), pantalon); ajoute(ti, tore(0.05, 0.013, 20, 6), corde, pose([0, -0.135, 0], [Math.PI / 2, 0, 0]));
  ajoute(ti, taille(S.cone([0, -0.12, 0], [0, -0.33, 0], 0.047, 0.035), [-0.07, -0.38, -0.07], [0.07, -0.06, 0.07], 0.0135, 160), lin); for (let i = 0; i < 7; i++) ajoute(ti, tore(0.049 - i * 0.0019, 0.0072, 16, 5), lin, pose([0, -0.158 - i * 0.026, 0], [Math.PI / 2 + (i % 2 ? 0.2 : -0.16), 0, 0]));
  ajoute(ti, taille(S.moins(0.005, S.union(0.026, S.boite([0, -0.43, 0.05], [0.04, 0.03, 0.1], 0.028), S.cone([0, -0.34, -0.004], [0, -0.405, 0.0], 0.034, 0.04), S.boule([0, -0.425, 0.13], [0.043, 0.026, 0.04])), (_x, y) => y + 0.45), [-0.07, -0.47, -0.08], [0.07, -0.3, 0.19], 0.0105, 480), peau);
  ajoute(ti, taille((x, y, z) => { const w = 0.05 + 0.012 * Math.sin((z + 0.05) * 11); return Math.max(Math.hypot(Math.max(0, Math.abs(x) - w + 0.02), Math.max(0, Math.abs(z - 0.052) - 0.1)) - 0.022, Math.abs(y + 0.46) - 0.013); }, [-0.09, -0.49, -0.1], [0.09, -0.43, 0.2], 0.0095, 300), paille); for (const s of [-1, 1]) ajoute(ti, tuyau([[0, -0.418, 0.118], [s * 0.028, -0.397, 0.085], [s * 0.05, -0.43, 0.03]], 0.0078, 10, 5), { ...echarpe });
  return { torse: { m: tr, avec: [] }, bras: { m: br, avec: [] }, avant: { m: av, avec: [] }, cuisse: { m: cu, avec: [] }, tibia: { m: ti, avec: [] } };
}
export const candidats = (): Jeu => ({ ...visage(), ...coiffures(), ...corps() });
void boite;
