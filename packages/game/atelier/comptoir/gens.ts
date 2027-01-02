/**
 * Les gens du Grand Comptoir : élancés, grand front, regard vif, habits de négoce taillés. Quatre coupes d'habit, huit
 * coiffures et cinq signes, les mêmes que leurs effigies gravées (`../../src/grand-comptoir/gens.ts`).
 */
import { ajoute, boite, boule, bruit, pose, rond, sdf, tore, tour, tuyau, vide, type Champ, type Maille, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { K, aplati, cuivre, dans, drap, laiton, lueur, mat, or, taille, type Met } from "./matieres";

/** Remplacées à l'écran : cheveux, habit, garniture, peau. */
const cheveux: Matiere = { c: "#0000ff", r: 0.62, p: "cheveux", u: 0 }, habit: Matiere = { c: "#0055ff", r: 0.8, p: "tissu", u: 0 }, garni: Matiere = { c: "#00aaff", r: 0.7, p: "tissu", u: 0 }, peau: Matiere = { c: "#00ffff", r: 0.48, p: "peau", u: 0 };
const blanc: Matiere = { c: "#eee2d4", r: 0.3, p: "mat", u: 0 }, noir: Matiere = { c: "#140b10", r: 0.25, p: "mat", u: 0 }, lin: Matiere = { c: "#f6ead8", r: 0.85, p: "tissu", u: 0 }, levre: Matiere = { c: "#8a3f34", r: 0.6, p: "mat", u: 0 }, trait: Matiere = { c: "#2e1210", r: 0.7, p: "mat", u: 0 }, X = Math.PI / 2, S = sdf;

// ───── tête : centrée sur le crâne, le cou descend à -0,25 ─────
const crane: Champ = S.union(0.05, S.boule([0, 0.042, -0.018], [0.137, 0.148, 0.15]), S.boule([0, -0.046, 0.026], [0.12, 0.112, 0.113]), S.boule([0, -0.122, 0.064], [0.054, 0.034, 0.042]), S.miroir(S.boule([0.066, -0.042, 0.078], [0.047, 0.04, 0.044])));
const nez: Champ = S.union(0.014, S.meche([[0, 0.022, 0.128], [0, -0.02, 0.148], [0, -0.042, 0.162]], [0.011, 0.014, 0.02]), S.miroir(S.boule([0.02, -0.05, 0.146], [0.0155, 0.0135, 0.016])));
const orbite: Champ = S.miroir(S.boule([0.056, 0.012, 0.158], [0.044, 0.033, 0.03]));
const face: Champ = S.union(0.012, S.moins(0.03, crane, orbite), nez);
const tete: Champ = S.union(0.018, face, S.miroir(S.boule([0.139, -0.012, -0.008], [0.016, 0.036, 0.025])), S.cone([0, -0.09, -0.018], [0, -0.26, -0.022], 0.056, 0.062));
const sur = (f: Champ, e: number): Champ => (x, y, z) => (z < 0.02 ? 1 : Math.max(face(x, y, z) - e, f(x, y, z)));
const ell = (cx: number, cy: number, a: number, b: number, t = 0): Champ => (x0, y0) => { const x = Math.abs(x0) - cx, y = y0 - cy, u = x * Math.cos(t) + y * Math.sin(t), v = -x * Math.sin(t) + y * Math.cos(t); return (Math.hypot(u / a, v / b) - 1) * Math.min(a, b); };
const MIN: V3 = [-0.13, -0.16, 0.03], MAX: V3 = [0.13, 0.13, 0.2];
function visage(): Jeu {
  const t = vide(); ajoute(t, taille(tete, [-0.17, -0.3, -0.19], [0.17, 0.21, 0.2], 0.0098, 1900), peau);
  const j: Jeu = { tete: { m: t, avec: [] } }, met = (m: Maille, f: Champ, e: number, pas: number, n: number, k: Matiere, a = MIN, b = MAX) => ajoute(m, taille(sur(f, e), a, b, pas, n), k);
  const Y0: V3 = [-0.12, -0.04, 0.05], Y1: V3 = [0.12, 0.1, 0.19], iris = ["#4a2410", "#23170f", "#5e3212", "#3a2a18"];
  for (let k = 0; k < 4; k++) {
    // des amandes rondes, chacune sa pente ; un grand iris laisse peu de blanc
    const m = vide(), [a, b, ti, haut] = ([[0.034, 0.0275, 0.08, 0.031], [0.036, 0.0255, -0.05, 0.029], [0.034, 0.03, 0.12, 0.035], [0.0355, 0.0275, 0.02, 0.03]] as const)[k]!, forme: Champ = (x, y, z) => Math.max(ell(0.056, 0.012, a, b, ti)(x, y, z), y - haut);
    met(m, forme, 0.004, 0.0044, 340, blanc, Y0, Y1); met(m, (x, y, z) => Math.max(ell(0.054, 0.0125, 0.0245, 0.026)(x, y, z), forme(x, y, z) + 0.001), 0.0066, 0.0034, 200, { c: iris[k]!, r: 0.95, p: "lueur", e: 0.02, u: 0 }, Y0, Y1); met(m, (x, y, z) => Math.max(ell(0.0535, 0.0125, 0.0155, 0.017)(x, y, z), forme(x, y, z) + 0.001), 0.0084, 0.003, 120, { c: "#0c0609", r: 0.95, p: "lueur", u: 0 }, Y0, Y1);
    for (const s of [-1, 1]) { met(m, (x, y) => Math.hypot(x - s * 0.054 - 0.008, y - 0.022) - 0.0068, 0.0102, 0.0024, 44, lueur("#ffffff", 0.5), [s * 0.054 - 0.01, 0.005, 0.1], [s * 0.054 + 0.02, 0.036, 0.18]); met(m, (x, y) => Math.hypot(x - s * 0.054 + 0.007, y - 0.003) - 0.003, 0.0098, 0.002, 18, lueur("#ffe2b8", 0.35), [s * 0.054 - 0.014, -0.005, 0.1], [s * 0.054 + 0.006, 0.014, 0.18]); }
    // la paupière peinte et le cil relevé
    met(m, (x, y, z) => Math.max(Math.max(ell(0.056, 0.012, a + 0.0035, b + 0.0035, ti)(x, y, z), y - haut - 0.0038), -forme(x, y, z) - 0.0008, 0.0135 - y), 0.0062, 0.004, 170, noir, Y0, Y1);
    if (k % 2 === 0) for (const s of [-1, 1]) for (const q of [0, 1]) ajoute(m, tuyau([[s * (0.084 + q * 0.006), 0.03 - q * 0.007, 0.117 - q * 0.005], [s * (0.097 + q * 0.005), 0.038 - q * 0.009, 0.115 - q * 0.006]], (u) => 0.0026 * (1 - u * 0.8), 3, 4), noir);
    j[`yeux-${k}`] = { m, avec: [] };
  }
  // les sourcils, à part : doux, arqués, levés, ou inquiets (le côté du nez remonte). Jamais froncés.
  for (const [nom, pente, h, arc, e] of [["0", 0.02, 0.06, 7, 0.0062], ["1", -0.12, 0.062, 9, 0.0052], ["haut", -0.06, 0.073, 11, 0.0058], ["peine", -0.34, 0.063, 3, 0.0056]] as const) { const m = vide(); met(m, (x0, y) => { const x = Math.abs(x0) - 0.06, c = h + x * pente - x * x * arc; return Math.max(Math.abs(x) - 0.034, Math.abs(y - c) - e * (1 - 0.4 * (x / 0.034))); }, 0.0078, 0.0046, 190, { ...cheveux, r: 0.9, p: "cheveux" }, [-0.12, 0.03, 0.03], [0.12, 0.115, 0.19]); j[`sourcil-${nom}`] = { m, avec: [] }; }
  // les yeux fermés : un simple trait, posé sur la peau
  for (const [nom, arc] of [["clos", 1], ["ravi", -1]] as const) { const m = vide(); met(m, (x0, y) => { const x = Math.abs(x0) - 0.056; return Math.max(Math.abs(x) - 0.031, Math.abs(y - (arc > 0 ? 0.002 + x * x * 9 : 0.024 - x * x * 17)) - 0.0045 * (1 - (x / 0.04) ** 2)); }, 0.0045, 0.0034, 260, noir, Y0, Y1); j[nom] = { m, avec: [] }; }
  // les bouches, l'une à la place de l'autre : un trait sombre, une lèvre discrète dessous
  const bouche = (nom: string, l: (x: number) => number, w: number, bas: number) => { const m = vide(); if (bas) met(m, (x, y) => Math.max(Math.abs(x) - w * 0.72, Math.abs(y - l(x) + bas * 0.55) - bas * (1 - (x / (w * 0.78)) ** 2)), 0.0042, 0.0038, 170, levre, [-0.07, -0.135, 0.05], [0.07, -0.05, 0.19]); met(m, (x, y) => Math.max(Math.abs(x) - w, Math.abs(y - l(x)) - 0.0031 * (1 - (x / (w * 1.25)) ** 2)), 0.0062, 0.0027, 190, trait, [-0.07, -0.135, 0.05], [0.07, -0.05, 0.19]); j[nom] = { m, avec: [] }; };
  bouche("calme", (x) => -0.095 + x * x * 9, 0.041, 0.0085); bouche("trait", (x) => -0.094 + x * x * 1.5, 0.026, 0.007); bouche("moue", (x) => -0.09 - x * x * 9, 0.025, 0);
  { const m = vide(), b: Champ = (x, y) => Math.max(ell(0, -0.08, 0.052, 0.045)(x, y, 0), y + 0.081 - x * x * 7); met(m, b, 0.0055, 0.0042, 230, { c: "#4a1014", r: 0.6, p: "mat", u: 0 }); met(m, (x, y, z) => Math.max(b(x, y, z) + 0.0032, -(y + 0.098 - x * x * 7)), 0.0078, 0.0038, 130, { ...blanc, c: "#fbf3e8" }); met(m, (x, y, z) => Math.max(b(x, y, z) + 0.005, Math.hypot(x / 0.027, (y + 0.124) / 0.014) * 0.014 - 0.014), 0.007, 0.0038, 50, { c: "#c9564f", r: 0.5, p: "mat", u: 0 }); j.rire = { m, avec: [] }; }
  { const m = vide(); met(m, (x, y) => Math.hypot(x / 0.0155, (y + 0.097) / 0.0165) * 0.0155 - 0.0155, 0.0055, 0.0034, 90, { c: "#3c0e12", r: 0.6, p: "mat", u: 0 }); j.oh = { m, avec: [] }; }
  // signes : anneaux d'or, trois points, lunettes, visière de commis
  { const m = vide(); for (const s of [-1, 1]) ajoute(m, tore(0.021, 0.0042, 16, 6), or, pose([s * 0.147, -0.062, -0.004], [0, 1.2, 0])); j["marque-1"] = { m, avec: [] }; }
  { const m = vide(); met(m, (x, y) => Math.min(Math.hypot(x, y - 0.096), Math.hypot(Math.abs(x) - 0.024, y - 0.09)) - 0.0062, 0.004, 0.0032, 110, mat("#e8442a", 0.5), [-0.05, 0.07, 0.05], [0.05, 0.12, 0.19]); j["marque-2"] = { m, avec: [] }; }
  { const m = vide(); for (const s of [-1, 1]) { ajoute(m, tore(0.0405, 0.0042, 26, 6), or, pose([s * 0.0565, 0.008, 0.156], [0, s * 0.3, 0])); ajoute(m, tuyau([[s * 0.095, 0.014, 0.143], [s * 0.132, 0.012, 0.09], [s * 0.15, 0.006, -0.005]], 0.0034, 8, 5), or); } ajoute(m, tuyau([[-0.018, 0.012, 0.164], [0, 0.021, 0.17], [0.018, 0.012, 0.164]], 0.0036, 6, 5), or); j["marque-3"] = { m, avec: [] }; }
  { const m = vide(), e: Champ = (x, y, z) => { const d = crane(x, y - 0.0, z); return Math.max(Math.abs(d - 0.03) - 0.006, Math.abs(y - 0.088 + z * 0.1) - 0.016); }; ajoute(m, taille(e, [-0.2, 0.04, -0.22], [0.2, 0.14, 0.19], 0.0085, 520), { c: K.noyer, r: 0.5, p: "caoutchouc", u: 0.2 }); ajoute(m, taille(S.inter(aplati(S.boule([0, 0, 0], 0.16), 1, 0.3, 1.08), (_x, y, z) => Math.max(0.03 - z, -y - 0.006)), [-0.18, -0.02, 0.02], [0.18, 0.06, 0.19], 0.0085, 380), { c: "#1f9a6c", r: 0.16, e: 0.12, p: "lueur", u: 0 }, pose([0, 0.108, 0.074], [0.02, 0, 0])); j["marque-4"] = { m, avec: [] }; }
  return j;
}

// ───── coiffures ─────
/** Le crâne sans le visage ; `l` : hauteur de la ligne du front. */
const calotte = (e = 0.016, l = 0.098): Champ => (x, y, z) => { const a = crane(x, y, z) - e, bord = z > 0.03 ? l - Math.max(0, Math.abs(x) - 0.075) * 1.5 : -0.075 + Math.max(0, z + 0.07) * 1.7; return Math.max(a, (bord - y) * 0.75); };
const boucle = (f: Champ, a = 0.009, k = 38): Champ => (x, y, z) => { const d = f(x, y, z); return d > 0.05 ? d : d - a * (bruit(x * k, y * k, z * k) + 0.45 * bruit(x * k * 2.1, y * k * 2.1, z * k * 2.1)); };
const stries = (f: Champ, k: number, a: number): Champ => (x, y, z) => f(x, y, z) - a * Math.sin(Math.atan2(x, 0.1 - z) * k);
const natte = (p: V3[], r: number, n: number): Champ[] => Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(t)), u = t - k, a = p[k]!, b = p[k + 1]!; return S.boule([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], r * (1 - 0.3 * (i / n))); });
function coiffures(): Jeu {
  const j: Jeu = {}, fait = (k: number, f: Champ, min: V3, max: V3, pas: number, n: number) => { const m = vide(); ajoute(m, taille(f, min, max, pas, n), cheveux); j[`cheveux-${k}`] = { m, avec: [] }; return m; };
  // 0 : crête rejetée en arrière
  fait(0, boucle(S.union(0.03, calotte(0.007, 0.1), ...[0, 1, 2, 3, 4].map((i) => S.meche([[0, 0.14 - i * 0.012, 0.1 - i * 0.055], [0, 0.222 - i * 0.008, 0.062 - i * 0.062], [0, 0.235 - i * 0.03, -0.02 - i * 0.06]], [0.046, 0.044, 0.018]))), 0.007, 44), [-0.18, -0.12, -0.3], [0.18, 0.3, 0.2], 0.0105, 1300);
  // 1 : long, lisse, tombant dans le dos
  fait(1, stries(S.union(0.03, calotte(0.018, 0.104), S.miroir(S.meche([[0.03, 0.16, 0.05], [0.12, 0.09, 0.055], [0.146, -0.03, 0.01], [0.14, -0.18, -0.01], [0.125, -0.29, 0.0]], [0.03, 0.032, 0.034, 0.036, 0.012])), aplati(S.meche([[0, 0.02, -0.1], [0, -0.14, -0.13], [0, -0.3, -0.13]], [0.13, 0.13, 0.1]), 1.05, 1, 0.62)), 46, 0.0024), [-0.21, -0.42, -0.25], [0.21, 0.24, 0.16], 0.0115, 1300);
  // 2 : boule serrée
  fait(2, boucle(S.moins(0.03, S.union(0.04, S.boule([0, 0.092, -0.045], [0.222, 0.196, 0.212]), calotte(0.02)), S.boule([0, -0.045, 0.16], [0.132, 0.142, 0.14])), 0.0075, 30), [-0.27, -0.16, -0.3], [0.27, 0.32, 0.2], 0.0125, 1900);
  // 3 : tresses plaquées, haut chignon
  { const m = fait(3, S.union(0.02, (x, y, z) => calotte(0.014, 0.102)(x, y, z) - 0.005 * Math.abs(Math.sin(Math.atan2(x, 0.1 - z) * 8)), boucle(S.boule([0, 0.235, -0.07], [0.09, 0.08, 0.088]), 0.006, 50)), [-0.18, -0.13, -0.2], [0.18, 0.34, 0.18], 0.0105, 1500); ajoute(m, tore(0.066, 0.0125, 24, 7), or, pose([0, 0.176, -0.058], [X - 0.12, 0, 0])); ajoute(m, tuyau([[-0.13, 0.29, -0.06], [0.13, 0.2, -0.085]], 0.0052, 3, 6), cuivre); ajoute(m, boule(0.014, 10, 8), mat("#e8442a", 0.35), pose([-0.135, 0.292, -0.059])); }
  // 4 : carré net, frange droite
  fait(4, stries(S.union(0.012, calotte(0.02, 0.07), S.moins(0.012, S.boite([0, -0.015, -0.035], [0.168, 0.15, 0.142], 0.075), S.boite([0, -0.1, 0.12], [0.118, 0.19, 0.13], 0.03)), S.inter(S.boule([0, 0.055, 0.002], [0.152, 0.122, 0.155]), (_x, y, z) => Math.max(0.056 - y, 0.05 - z))), 52, 0.002), [-0.2, -0.2, -0.21], [0.2, 0.24, 0.2], 0.0108, 1200);
  // 5 : tresses tombantes, bagues de laiton
  { const B: Champ[] = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.04 + 0.115 * i), x = Math.cos(a), z = -Math.sin(a); B.push(...natte([[x * 0.145, 0.045, z * 0.15 - 0.012], [x * 0.172, -0.08, z * 0.165 - 0.018], [x * 0.185, -0.21, z * 0.17 - 0.02], [x * 0.18, -0.33 + 0.03 * Math.sin(i * 2), z * 0.17 - 0.02]], 0.0235, 15)); } const m = fait(5, S.union(0.007, (x, y, z) => calotte(0.016, 0.1)(x, y, z) - 0.005 * Math.abs(Math.sin(Math.atan2(x, 0.1 - z) * 9)), ...B), [-0.23, -0.39, -0.24], [0.23, 0.22, 0.19], 0.0108, 1900); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.04 + 0.115 * i); ajoute(m, rond(0.0185, 0.022, 10, 0.004), i % 2 ? laiton : or, pose([Math.cos(a) * 0.182, -0.3 + 0.03 * Math.sin(i * 2), -Math.sin(a) * 0.172 - 0.02])); } }
  // 6 : ras, deux traits rasés
  fait(6, (x, y, z) => { const c = calotte(0.0075, 0.1)(x, y, z); return x > 0.04 && z > -0.1 ? Math.max(c, 0.0045 - Math.min(Math.abs(y - 0.072 + z * 0.35), Math.abs(y - 0.05 + z * 0.35))) : c; }, [-0.17, -0.12, -0.19], [0.17, 0.21, 0.17], 0.0088, 900);
  // 7 : lourde mèche sur le côté
  fait(7, stries(S.union(0.024, calotte(0.013, 0.1), ...[0, 1, 2, 3].map((i) => S.meche([[-0.055 + i * 0.012, 0.17 - i * 0.004, 0.03 - i * 0.03], [0.035 + i * 0.01, 0.18 - i * 0.006, 0.105 - i * 0.035], [0.115 + i * 0.006, 0.118 - i * 0.008, 0.108 - i * 0.04], [0.15, 0.04 - i * 0.02, 0.06 - i * 0.045]], [0.03, 0.044, 0.038, 0.012]))), 30, 0.0028), [-0.19, -0.13, -0.2], [0.21, 0.26, 0.19], 0.0105, 1400);
  return j;
}

// ───── habits : chaque segment pend le long de -Y, squelette dans `../../src/comptoir-3d/commis.ts` ─────
const buste: Champ = S.union(0.05, aplati(S.meche([[0, 0.0, 0], [0, 0.15, 0.005], [0, 0.315, 0]], [0.142, 0.136, 0.156]), 1, 1, 0.74), S.cone([-0.135, 0.36, -0.006], [0.135, 0.36, -0.006], 0.062, 0.062));
const jupe = (r: number, bas = -0.3): Champ => aplati(S.cone([0, bas, 0], [0, 0.05, 0], r, 0.14), 1, 1, 0.8);
/** Une coque posée sur `f`, d'épaisseur `e`, là où `ou` est négatif. */
const coque = (f: Champ, e: number, ou: Champ): Champ => (x, y, z) => { const d = f(x, y, z); return Math.max(d - e, -d - 0.006, ou(x, y, z)); };
const B0: V3 = [-0.26, -0.36, -0.22], B1: V3 = [0.26, 0.46, 0.24], V0: V3 = [-0.24, -0.34, 0.02];
const boutons = (g: Met, l: V3[], r = 0.0135, k = or) => { for (const p of l) g(tour([[0, 0.009], [r * 0.7, 0.007], [r, 0], [0, 0]], 12, 0.002), k, p, [X, 0, 0]); };
/** Devant du buste : hauteur, puis profondeur de la surface. */
const z0 = (f: Champ, x: number, y: number) => { let a = 0, b = 0.3; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (f(x, y, m) < 0) a = m; else b = m; } return a; };
function habits(): Jeu {
  const j: Jeu = {}, t = (k: number, f: (g: Met, m: Maille) => void) => { const m = vide(); f(dans(m), m); j[`torse-${k}`] = { m, avec: [] }; };
  // 0 : gilet ajusté, chemise de lin, lavallière, chaîne de montre
  t(0, (g) => {
    g(taille(buste, [-0.24, -0.16, -0.18], [0.24, 0.45, 0.18], 0.0145, 900), lin);
    g(taille(coque(buste, 0.014, (x, y, z) => { const v = z > 0 ? y - 0.17 - Math.abs(x) * 2.35 : y - 0.36 + Math.abs(x) * 0.2; return Math.max(v, Math.abs(x) - 0.178, z > 0 ? -0.13 - y + Math.abs(Math.abs(x) - 0.05) * 0.7 : -0.1 - y); }), [-0.22, -0.18, -0.18], [0.22, 0.42, 0.18], 0.0115, 1000), habit);
    g(taille(coque(buste, 0.022, (x, y, z) => { const a = y - 0.17 - Math.abs(x) * 2.35; return Math.max(a, -a - 0.075, 0.02 - z, y - 0.37); }), [-0.2, 0.08, 0], [0.2, 0.4, 0.18], 0.0095, 620), garni);
    const f: Champ = (x, y, z) => buste(x, y, z) - 0.014; boutons(g, [0.13, 0.075, 0.02, -0.035].map((y): V3 => [0.006, y, z0(f, 0.006, y)])); g(tuyau([[0.006, 0.07, z0(f, 0, 0.07) + 0.006], [0.05, 0.03, z0(f, 0.05, 0.03) + 0.012], [0.095, 0.055, z0(f, 0.095, 0.055) + 0.006]], 0.0042, 12, 5), or);
    g(tour([[0.07, 0], [0.078, 0], [0.074, 0.05], [0.066, 0.05]], 24, 0.004), lin, [0, 0.398, -0.014], [-0.1, 0, 0]);
    for (const s of [-1, 1]) { g(taille(S.meche([[0, 0, 0], [0.045, 0.02, 0.004], [0.082, 0, 0]], [0.012, 0.03, 0.02]), [-0.03, -0.05, -0.05], [0.12, 0.07, 0.05], 0.0085, 200), garni, [0, 0.392, 0.098], [0, s > 0 ? 0.3 : Math.PI - 0.3, 0], [1, 1, 0.6]); g(taille(S.meche([[0, 0, 0], [0.03, -0.06, 0.004], [0.036, -0.12, -0.004]], [0.012, 0.024, 0.02]), [-0.03, -0.16, -0.04], [0.08, 0.04, 0.05], 0.0085, 180), garni, [0, 0.388, 0.1], [0, 0, 0], [s, 1, 0.55]); } g(boule(0.0215, 14, 10), garni, [0, 0.39, 0.106], [0, 0, 0], [1, 1, 0.7]);
  });
  // 1 : redingote à large col, plastron, double rangée de boutons
  t(1, (g) => {
    const f = S.union(0.05, (x, y, z) => buste(x, y, z) - 0.014, jupe(0.2)); g(taille(S.moins(0.006, f, S.boite([0, -0.4, 0], [0.4, 0.13, 0.4], 0.01), (x, y, z) => (z > 0.02 ? Math.max(y > 0.1 ? 0.105 - y + Math.abs(x) * 2.2 : 1, -0.05 - z) : 1)), B0, [0.26, 0.46, 0.22], 0.0145, 1100), habit);
    g(taille(S.union(0.01, buste), [-0.14, 0.08, 0.02], [0.14, 0.45, 0.18], 0.0135, 300), lin);
    g(taille(coque(f, 0.014, (x, y, z) => { const a = Math.abs(x), b = 0.1 + a * 2.2; return Math.max(y - b - 0.012, -(y - b) - 0.13 + Math.max(0, y - 0.3) * 0.6, 0.02 - z, y - 0.385, a - 0.165); }), V0, B1, 0.0105, 800), garni);
    g(taille((x, y, z) => { const a = Math.hypot(x, (z + 0.02) * 1.02) - 0.098 - (y - 0.38) * 0.2; return Math.max(Math.abs(a) - 0.009, Math.abs(y - 0.415 + Math.max(0, z) * 0.55) - 0.044, z - 0.08); }, [-0.16, 0.32, -0.15], [0.16, 0.49, 0.1], 0.0095, 420), garni);
    for (const s of [-1, 1]) boutons(g, [0.06, -0.005, -0.07, -0.135].map((y): V3 => [s * (0.05 - y * 0.06), y, z0(f, s * 0.05, y)]), 0.0155); boutons(g, [0.18, 0.235, 0.29].map((y): V3 => [0, y, z0(buste, 0, y)]), 0.008, laiton);
    g(taille(S.union(0.016, S.boule([0, 0.385, 0.096], [0.034, 0.024, 0.02]), S.meche([[0, 0.375, 0.104], [0.004, 0.32, 0.13], [-0.004, 0.265, 0.137]], [0.018, 0.03, 0.022])), [-0.05, 0.22, 0.06], [0.05, 0.43, 0.18], 0.0088, 280), lin); g(boule(0.0095, 10, 8), mat("#e8442a", 0.2), [0.002, 0.345, 0.146]);
  });
  // 2 : robe à taille haute, châle croisé, broche
  t(2, (g) => {
    const f = S.union(0.06, (x, y, z) => buste(x, y, z) - 0.008, jupe(0.245)); g(taille(S.moins(0.006, (x, y, z) => f(x, y, z) - (y < 0 ? 0.007 * Math.sin(Math.atan2(x, z) * 13) * Math.min(1, -y * 6) : 0), S.boite([0, -0.4, 0], [0.4, 0.1, 0.4], 0.01)), [-0.3, -0.34, -0.25], [0.3, 0.46, 0.25], 0.0148, 1150), habit);
    g(taille((x, y, z) => { const o = S.union(0.02, (a, b, c) => buste(a, b, c) - 0.008, S.cone([-0.19, 0.335, -0.002], [0.19, 0.335, -0.002], 0.074, 0.074))(x, y, z), a = Math.abs(x), bas = z > 0 ? 0.125 + a * 0.5 : 0.19 + a * 0.16, col = z > 0 ? 0.255 + a * 1.55 : 0.37 + a * 0.3, v = (y - bas) / Math.max(0.02, col - bas); return Math.max(Math.abs(o - 0.01) - 0.0125 - 0.0045 * Math.sin(v * 19), bas - y, (y - col) * 0.6, a - 0.262); }, [-0.3, 0.08, -0.17], [0.3, 0.46, 0.19], 0.0112, 1200), garni);
    g(taille(coque(f, 0.011, (_x, y) => Math.abs(y - 0.07) - 0.021), [-0.2, 0.03, -0.18], [0.2, 0.11, 0.18], 0.0105, 420), { c: "#e2a93a", r: 0.4, m: 0.6, p: "tissu", u: 0 }); g(tour([[0, 0.014], [0.015, 0.012], [0.027, 0.004], [0.03, 0], [0, 0]], 18, 0.003), or, [0, 0.2, z0(f, 0, 0.2) + 0.024], [X, 0, 0]); g(boule(0.0125, 12, 8), mat("#1f9a6c", 0.12), [0, 0.2, z0(f, 0, 0.2) + 0.038], [0, 0, 0], [1, 1, 0.6]);
    g(tour([[0.062, 0], [0.071, 0], [0.068, 0.036], [0.06, 0.036]], 22, 0.004), lin, [0, 0.402, -0.016], [-0.1, 0, 0]);
  });
  // 3 : tunique ample, plastron brodé
  t(3, (g) => {
    const f: Champ = S.union(0.08, aplati(S.cone([0, -0.3, 0], [0, 0.3, 0], 0.235, 0.165), 1, 1, 0.78), S.cone([-0.155, 0.345, -0.005], [0.155, 0.345, -0.005], 0.075, 0.075)); g(taille(S.moins(0.006, (x, y, z) => f(x, y, z) - 0.006 * Math.sin(Math.atan2(x, z) * 9 + 1) * Math.max(0, Math.min(1, 0.6 - y * 2.2)), S.boite([0, -0.42, 0], [0.4, 0.1, 0.4], 0.01)), [-0.29, -0.36, -0.24], [0.29, 0.46, 0.24], 0.0148, 1150), habit);
    const cle: Champ = (x, y) => Math.min(Math.hypot(x, y - 0.33) - 0.115, Math.max(Math.abs(x) - 0.045, Math.abs(y - 0.19) - 0.11)); g(taille(coque(f, 0.009, (x, y, z) => Math.max(cle(x, y, z), 0.02 - z)), [-0.15, 0.06, 0.02], [0.15, 0.44, 0.22], 0.0098, 560), garni);
    for (const [d, e] of [[-0.006, 0.0036], [-0.03, 0.0028]] as const) g(taille(coque(f, 0.0135, (x, y, z) => Math.max(Math.abs(cle(x, y, z) - d) - e, 0.02 - z)), [-0.15, 0.06, 0.02], [0.15, 0.44, 0.22], 0.006, 620), or); for (let i = 0; i < 4; i++) { const y = 0.13 + i * 0.045; g(tore(0.0125, 0.0032, 12, 5), or, [0, y, z0(f, 0, y) + 0.01]); }
    g(tour([[0.07, 0], [0.082, 0], [0.078, 0.028], [0.068, 0.028]], 24, 0.005), garni, [0, 0.398, -0.014], [-0.1, 0, 0]); g(tore(0.0765, 0.0036, 26, 5), or, [0, 0.427, -0.017], [X - 0.1, 0, 0]);
  });
  // manches
  const br = (k: number, f: (g: Met) => void) => { const m = vide(); f(dans(m)); j[`bras-${k}`] = { m, avec: [] }; }, av = (k: number, f: (g: Met) => void) => { const m = vide(); f(dans(m)); j[`avant-${k}`] = { m, avec: [] }; }, pli = (f: Champ, a: number, k: number): Champ => (x, y, z) => f(x, y, z) - a * Math.sin(y * k + Math.sin(x * 30) * 0.8);
  br(0, (g) => { g(taille(pli(S.cone([0, 0, 0], [0, -0.25, 0], 0.062, 0.05), 0.0028, 70), [-0.08, -0.32, -0.08], [0.08, 0.08, 0.08], 0.0115, 330), lin); g(tore(0.056, 0.0115, 18, 6), garni, [0, -0.13, 0], [X, 0, 0], [1, 1, 1.3]); g(boule(0.0095, 8, 6), or, [0, -0.13, 0.066]); });
  br(1, (g) => { g(taille(pli(S.cone([0, 0, 0], [0, -0.25, 0], 0.067, 0.053), 0.0018, 60), [-0.09, -0.32, -0.09], [0.09, 0.09, 0.09], 0.0115, 330), habit); });
  br(2, (g) => { g(taille(S.union(0.03, (x, y, z) => S.boule([0, -0.045, 0], [0.098, 0.1, 0.096])(x, y, z) - 0.0045 * Math.sin(Math.atan2(x, z) * 10), S.cone([0, -0.1, 0], [0, -0.25, 0], 0.052, 0.046)), [-0.12, -0.32, -0.12], [0.12, 0.08, 0.12], 0.0115, 480), habit); g(tore(0.055, 0.0085, 18, 6), garni, [0, -0.135, 0], [X, 0, 0]); });
  br(3, (g) => { g(taille(pli(S.cone([0, 0, 0], [0, -0.24, 0], 0.076, 0.09), 0.0034, 48), [-0.12, -0.35, -0.12], [0.12, 0.1, 0.12], 0.0128, 330), habit); });
  // la main, à demi fermée autour de ce qu'elle tient (le long de Z)
  const doigts = [0, 1, 2, 3].map((i) => { const z = 0.033 - i * 0.0225, l = [0, 0.004, 0.002, -0.006][i]!; return S.meche([[0.022, -0.29 - l, z], [-0.012, -0.314 - l, z], [-0.037, -0.294 - l, z], [-0.032, -0.266, z * 0.95]], [0.0135, 0.0135, 0.0125, 0.0105]); }), main: Champ = S.union(0.01, S.boite([0.014, -0.262, 0], [0.0215, 0.036, 0.043], 0.019), S.cone([0, -0.2, 0], [0.008, -0.235, 0], 0.029, 0.032), ...doigts, S.meche([[0.008, -0.24, 0.036], [-0.02, -0.252, 0.053], [-0.042, -0.272, 0.046]], [0.0165, 0.0145, 0.0115])), M: [V3, V3, number, number] = [[-0.07, -0.345, -0.07], [0.06, -0.185, 0.085], 0.0062, 620];
  const poing = (g: Met) => g(taille(main, ...M), peau);
  av(0, (g) => { poing(g); g(taille(pli(S.cone([0, 0, 0], [0, -0.17, 0], 0.05, 0.04), 0.0024, 76), [-0.07, -0.23, -0.07], [0.07, 0.07, 0.07], 0.0112, 260), lin); g(tour([[0.036, 0], [0.046, 0], [0.047, 0.042], [0.037, 0.042]], 20, 0.004), lin, [0, -0.222, 0]); g(boule(0.0078, 8, 6), or, [0.0, -0.2, 0.048]); });
  av(1, (g) => { poing(g); g(taille(S.cone([0, 0, 0], [0, -0.15, 0], 0.053, 0.044), [-0.07, -0.21, -0.07], [0.07, 0.07, 0.07], 0.0112, 230), habit); g(tour([[0.042, 0], [0.058, 0], [0.061, 0.07], [0.046, 0.07]], 22, 0.005), garni, [0, -0.208, 0]); g(tour([[0.033, 0], [0.042, 0], [0.042, 0.03], [0.034, 0.03]], 18, 0.003), lin, [0, -0.226, 0]); for (const y of [-0.155, -0.185]) g(boule(0.008, 8, 6), or, [0.03, y, 0.053]); });
  av(2, (g) => { poing(g); g(taille(S.cone([0, 0, 0], [0, -0.17, 0], 0.047, 0.035), [-0.07, -0.22, -0.07], [0.07, 0.07, 0.07], 0.0112, 230), habit); for (const [y, r] of [[-0.215, 0.053], [-0.2, 0.046]] as const) g(tour([[0.032, 0.02], [r, 0], [r * 0.97, -0.004], [0.03, 0.012]], 22, 0.002), lin, [0, y, 0]); g(tore(0.0385, 0.005, 16, 5), or, [0, -0.19, 0], [X, 0, 0]); });
  av(3, (g) => { poing(g); g(taille(S.cone([0, 0.0, 0], [0, -0.21, 0], 0.041, 0.03), [-0.06, -0.26, -0.06], [0.06, 0.06, 0.06], 0.0112, 190), peau); g(tour([[0.07, 0], [0.108, -0.012], [0.112, -0.002], [0.086, 0.12], [0.05, 0.12]].reverse() as [number, number][], 24, 0.005), habit, [0, -0.1, 0]); g(tore(0.1085, 0.0055, 26, 5), or, [0, -0.108, 0], [X, 0, 0]); for (const [y, k] of [[-0.19, or], [-0.203, cuivre], [-0.216, or]] as const) g(tore(0.0365, 0.005, 16, 5), k, [0, y, 0], [X, 0, 0]); });
  const cu = vide(), ti = vide(), nuit = drap("#2b2048"); ajoute(cu, taille(S.cone([0, 0, 0], [0, -0.36, 0], 0.088, 0.064), [-0.12, -0.45, -0.12], [0.12, 0.11, 0.12], 0.0165, 200), nuit); ajoute(ti, taille(S.cone([0, 0, 0], [0, -0.3, 0], 0.065, 0.054), [-0.09, -0.37, -0.09], [0.09, 0.08, 0.09], 0.0155, 170), nuit); ajoute(ti, taille(S.moins(0.004, S.union(0.03, S.boite([0, -0.43, 0.04], [0.048, 0.034, 0.108], 0.03), S.cone([0, -0.35, 0], [0, -0.41, 0], 0.044, 0.046)), S.boite([0, -0.49, 0], [0.3, 0.034, 0.3], 0.004)), [-0.08, -0.48, -0.1], [0.08, -0.31, 0.18], 0.0105, 380), { c: "#3a150c", r: 0.18, p: "caoutchouc", u: 0.3 }); ajoute(ti, boite(0.034, 0.022, 0.012, 0.004, 1), or, pose([0, -0.392, 0.104], [-0.5, 0, 0]));
  j.cuisse = { m: cu, avec: [] }; j.tibia = { m: ti, avec: [] }; return j;
}
export const gens = (): Jeu => ({ ...visage(), ...coiffures(), ...habits() });
