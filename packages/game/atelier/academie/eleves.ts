/** Les élèves de l'Académie, en volume : longue robe, cape agrafée d'or, manches larges et mains ouvertes. Mêmes coiffures que leurs dessins. */
import { ajoute, allege, boite, boule, bruit, pan, plie, pose, sculpte, sdf as S, tore, tour, tuyau, vide, type Champ, type Maille, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { OR } from "./sceaux";

/** Remplacées à l'écran : cheveux, cape, doublure, peau. */
const cheveux: Matiere = { c: "#0000ff", r: 0.58, p: "cheveux", u: 0 }, cape: Matiere = { c: "#0055ff", r: 0.78, p: "tissu", u: 0 }, doublure: Matiere = { c: "#00aaff", r: 0.6, p: "tissu", u: 0 }, peau: Matiere = { c: "#00ffff", r: 0.5, p: "peau", u: 0 }, robe: Matiere = { c: "#122c31", r: 0.86, p: "tissu", u: 0 }, sombre: Matiere = { c: "#0c1517", r: 0.7, p: "tissu", u: 0 }, nacre: Matiere = { c: "#f3ecd8", r: 0.3, p: "mat", u: 0 };
const taille = (f: Champ, min: V3, max: V3, pas: number, n: number) => allege(sculpte(f, min, max, pas), n, f);
const aplati = (f: Champ, kx: number, ky: number, kz: number): Champ => (x, y, z) => f(x / kx, y / ky, z / kz) * Math.min(kx, ky, kz);

/** Étoffe : une surface `f(u, v)`, une couleur dehors, une dedans, à `ep` mètres l'une de l'autre. */
function etoffe(m: Maille, f0: (u: number, v: number) => V3, nu: number, nv: number, ep: number, dehors: Matiere, dedans: Matiere) {
  const f = (u: number, v: number) => f0(u, Math.max(0, Math.min(1, v))), n = (u: number, v: number): V3 => { const e = 1e-3, a = f(u + e, v), b = f(u - e, v), c = f(u, v + e), d = f(u, v - e), x = a.map((k, i) => k - b[i]!) as V3, y = c.map((k, i) => k - d[i]!) as V3, w: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...w) || 1; return [w[0] / l, w[1] / l, w[2] / l]; };
  ajoute(m, plie(pan([0, 0, 0], [1, 0, 0], [0, 1, 0], nu, nv), (p) => { p.set(...f(p.x, p.y)); }, 1.4), dehors); ajoute(m, plie(pan([1, 0, 0], [-1, 0, 0], [0, 1, 0], nu, nv), (p) => { const [u, v] = [p.x, p.y], a = f(u, v), b = n(u, v); p.set(a[0] - b[0] * ep, a[1] - b[1] * ep, a[2] - b[2] * ep); }, 1.4), dedans);
}
const galon = (m: Maille, f: (t: number) => V3, n: number, r: number, mat: Matiere, k = 5) => ajoute(m, tuyau(Array.from({ length: n + 1 }, (_, i) => f(i / n)), r, n, k, false), mat);

// ───── tête, centrée sur le crâne ; le cou descend à -0,24 ─────
const crane: Champ = S.union(0.06, S.boule([0, 0.03, -0.014], [0.147, 0.15, 0.156]), S.boule([0, -0.088, 0.05], [0.05, 0.042, 0.055]), S.miroir(S.boule([0.06, -0.047, 0.05], [0.072, 0.064, 0.07])));
const tete: Champ = S.union(0.012, crane, S.boule([0, -0.03, 0.157], [0.0165, 0.0125, 0.0145]), S.miroir(S.boule([0.149, -0.012, -0.008], [0.017, 0.035, 0.026])), S.cone([0, -0.08, -0.03], [0, -0.26, -0.03], 0.046, 0.05));
/** Où passe la peau, vue de face. */
const devant = (x: number, y: number) => { let a = 0.02, b = 0.24; for (let i = 0; i < 22; i++) { const z = (a + b) / 2; if (crane(x, y, z) < 0) a = z; else b = z; } return a; };
const sur = (f2: Champ, e: number): Champ => (x, y, z) => (z < 0.02 ? 1 : Math.max(crane(x, y, z) - e, f2(x, y, z)));
/** Trois regards, tous grands ouverts : rond, en amande, à longs cils. Demi-largeur, demi-hauteur, pente du coin dehors. */
const REGARD = { 0: [0.0355, 0.041, 0.04], 1: [0.041, 0.036, 0.13], 3: [0.037, 0.0415, 0.08] } as const;
/** Ce que disent les sourcils : hauteur, pente (positive : le coin du nez descend), courbure. */
const HUMEUR = { franc: [0.071, 0.06, 7], ravi: [0.082, -0.04, 10], ferme: [0.066, 0.3, 3.5], doux: [0.074, -0.36, 4] } as const;
const ENCRE: Matiere = { c: "#160b12", r: 0.55, p: "mat", u: 0 }, LEVRE: Matiere = { c: "#8c3f3a", r: 0.42, p: "mat", u: 0 }, NUIT: Matiere = { c: "#3a0d10", r: 0.6, p: "mat", u: 0 };
/** Une pastille posée sur la peau, à `e` mètres d'elle : bord net, peu de triangles. */
const pastille = (m: Maille, f: (q: number, r: number) => [number, number], e: number, mat: Matiere, n = 26, k = 3) => ajoute(m, plie(pan([0, 0, 0], [1, 0, 0], [0, 1, 0], n, k), (q) => { const [x, y] = f(-q.x * Math.PI * 2, 0.02 + q.y * 0.98); q.set(x, y, devant(x, y) + e); }, 1.4), mat);
const trait = (m: Maille, f: (t: number) => [number, number], n: number, r: number, e: number, mat: Matiere) => ajoute(m, tuyau(Array.from({ length: n + 1 }, (_, i): V3 => { const [x, y] = f(i / n); return [x, y, devant(x, y) + e]; }), r, n, 6), mat);
function visage(): Jeu {
  const t = vide(), tb = vide(); ajoute(t, taille(tete, [-0.19, -0.28, -0.2], [0.19, 0.2, 0.2], 0.0115, 1500), peau);
  // l'autre tête : joues plus pleines en bas, menton plus large, toujours un visage d'enfant
  ajoute(tb, taille(S.union(0.02, tete, S.miroir(S.boule([0.062, -0.066, 0.035], [0.062, 0.05, 0.062])), S.cone([0, -0.1, -0.03], [0, -0.26, -0.03], 0.052, 0.058)), [-0.19, -0.28, -0.2], [0.19, 0.2, 0.2], 0.0115, 1500), peau);
  const j: Jeu = { tete: { m: t, avec: [] }, "tete-b": { m: tb, avec: [] } }, v = (nom: string, f: Champ, e: number, min: V3, max: V3, pas: number, n: number, mat: Matiere) => { const m = vide(); ajoute(m, taille(sur(f, e), min, max, pas, n), mat); j[nom] = { m, avec: [] }; };
  for (const k of [0, 1, 3] as const) {
    const m = vide(), [A, B, P] = REGARD[k], CX = 0.0605, CY = -0.001;
    for (const c of [-1, 1]) {
      const oeil = (g: number) => (q: number, r: number): [number, number] => { const x = Math.cos(q) * (A + g) * r, y = Math.sin(q) * (B + g) * r; return [c * CX + x, CY + y + c * x * P]; }, rond = (r0: number, dx = 0, dy = 0) => (q: number, r: number): [number, number] => [c * (CX - 0.003) + dx + Math.cos(q) * r0 * r, CY + 0.001 + dy + Math.sin(q) * r0 * 1.06 * r];
      pastille(m, oeil(0.0028), 0.0026, ENCRE); pastille(m, oeil(0), 0.0042, { c: "#f3ead9", r: 0.6, p: "mat", u: 0 }); pastille(m, rond(0.0305), 0.0058, { c: "#3a180c", r: 0.7, p: "mat", u: 0 }); pastille(m, rond(0.0262), 0.0068, { c: "#843c0c", r: 0.75, p: "mat", u: 0 }); pastille(m, rond(0.0178), 0.0078, { c: "#0a0406", r: 0.5, p: "mat", u: 0 }, 20, 2);
      pastille(m, rond(0.0082, -0.0095, 0.0125), 0.0092, { ...nacre, c: "#ffffff", e: 0.3, p: "lueur" }, 14, 2); pastille(m, rond(0.0036, 0.0085, -0.0105), 0.0092, { ...nacre, c: "#ffffff", e: 0.15, p: "lueur" }, 10, 2);
      // la paupière : un trait d'encre plus gras en haut, qui file au coin
      trait(m, (q) => { const a = Math.PI * (c > 0 ? 0.03 + q * 0.88 : 0.97 - q * 0.88), [x, y] = oeil(0.001)(a, 1); return [x, y]; }, 14, 0.0048, 0.0048, ENCRE); const coin = oeil(0.001)(c > 0 ? Math.PI * 0.05 : Math.PI * 0.95, 1); for (const d of k === 3 ? [0, 1, 2] : [0]) trait(m, (q) => { const b = oeil(0.001)(c > 0 ? Math.PI * (0.05 + d * 0.11) : Math.PI * (0.95 - d * 0.11), 1); return [b[0] + c * q * (0.013 - d * 0.003), b[1] + q * (0.005 + d * 0.004)]; }, 2, 0.0034 - d * 0.0005, 0.0046, ENCRE); void coin;
    }
    j[`yeux-${k}`] = { m, avec: [] };
  }
  { // les yeux qui rient : deux arcs pleins
    const m = vide(); for (const c of [-1, 1]) { trait(m, (q) => { const x = (q - 0.5) * 0.078; return [c * 0.0605 + x, 0.014 - x * x * 17]; }, 12, 0.0064, 0.0042, ENCRE); trait(m, (q) => [c * (0.0605 + 0.037 + q * 0.01), -0.008 + q * 0.006], 2, 0.004, 0.0042, ENCRE); } j["yeux-rit"] = { m, avec: [] }; }
  for (const [nom, [Y, P, K]] of Object.entries(HUMEUR)) for (const [suffixe, e] of [["", 0.0062], ["-b", 0.0086]] as const) { const m = vide(); for (const c of [-1, 1]) for (const [d, r] of [[0, e], [0.0035, e * 0.8]] as const) trait(m, (q) => { const x = (q - 0.5) * (0.056 - d * 2); return [c * (0.062 + x), Y + x * P - x * x * K + d]; }, 9, r, 0.0035, cheveux); j[`sourcils-${nom}${suffixe}`] = { m, avec: [] }; }
  { const m = vide(), f = (t: number): [number, number] => { const x = (t - 0.5) * 0.058; return [x, -0.0865 + x * x * 13]; }; trait(m, f, 12, 0.0038, 0.0024, NUIT); for (const c of [-1, 1]) trait(m, (q) => [c * (0.029 + q * 0.003), -0.0775 + q * 0.007], 2, 0.0032, 0.0022, NUIT); trait(m, (t) => { const x = (t - 0.5) * 0.026; return [x, -0.0965 + x * x * 8]; }, 6, 0.0042, 0.0008, LEVRE); j.bouche = { m, avec: [] }; }
  { const m = vide(), o = (g: number) => (q: number, r: number): [number, number] => [Math.cos(q) * (0.0135 + g) * r, -0.09 + Math.sin(q) * (0.0155 + g) * r]; pastille(m, o(0.0045), 0.0028, LEVRE, 20, 2); pastille(m, o(0), 0.0046, NUIT, 20, 2); j["bouche-oh"] = { m, avec: [] }; }
  { // les dents serrées par l'effort, un coin plus haut que l'autre
    const m = vide(), f = (t: number): [number, number] => { const x = (t - 0.5) * 0.052; return [x, -0.0875 + x * 0.16]; }; trait(m, f, 8, 0.0042, 0.0024, NUIT); trait(m, (t) => { const x = (t - 0.5) * 0.024; return [x, -0.0975 + x * 0.1]; }, 5, 0.0038, 0.0008, LEVRE); j["bouche-ferme"] = { m, avec: [] }; }
  { // un vrai sourire : la bouche s'ouvre en demi-lune, une rangée de dents lisse, la langue au fond
    const m = vide(), W = 0.053, haut = (x: number) => -0.0765 + x * x * 7.5, bas = (x: number) => haut(x) - 0.043 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2)), plaque = (x0: number, h: (x: number) => number, l: (x: number) => number, e: number, mat: Matiere, n = 16, k = 3) => ajoute(m, plie(pan([-x0, 0, 0], [2 * x0, 0, 0], [0, 1, 0], n, k), (q) => { const x = q.x, y = l(x) + (h(x) - l(x)) * q.y; q.set(x, y, devant(x, y) + e); }, 1.4), mat);
    plaque(W * 0.999, haut, bas, 0.0062, NUIT); plaque(W * 0.66, (x) => bas(x) + 0.0165 * Math.sqrt(Math.max(0, 1 - (x / W / 0.66) ** 2)), (x) => bas(x) + 0.001, 0.0076, { c: "#d8605a", r: 0.4, p: "mat", u: 0 }, 12, 2); plaque(W * 0.92, haut, (x) => Math.max(bas(x) + 0.001, haut(x) - 0.0135 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2)) ** 0.5), 0.009, { ...nacre, c: "#fffaf0", e: 0.04 });
    const bord = (t: number): V3 => { const q = t * Math.PI * 2, c = Math.cos(q), x = W * Math.sign(c) * Math.abs(c) ** 0.9, y = Math.sin(q) >= 0 ? haut(x) : bas(x); return [x, y, devant(x, y) + 0.006]; }; ajoute(m, tuyau(Array.from({ length: 33 }, (_, i) => bord(i / 32)), 0.0036, 32, 5, false), LEVRE); j.rire = { m, avec: [] }; }
  // marques peintes à la lumière, comme sur les dessins
  const or: Matiere = { c: "#ffe7b0", e: 0.22, r: 0.4, p: "lueur", u: 0 };
  v("marque-1", (x, y) => Math.max(Math.abs(x - 0.1 + y * 0.12) - 0.004, Math.abs(y + 0.068) - 0.02), 0.0055, [0.06, -0.11, 0.0], [0.14, -0.03, 0.15], 0.0045, 70, or);
  v("marque-2", (x0, y) => { const x = Math.abs(x0); return Math.max(Math.min(Math.abs(y + 0.057 - (x - 0.095) * 0.25), Math.abs(y + 0.072 - (x - 0.095) * 0.25)) - 0.0038, Math.abs(x - 0.098) - 0.018); }, 0.0055, [-0.14, -0.095, 0.01], [0.14, -0.035, 0.15], 0.0045, 150, or);
  v("marque-3", (x, y) => Math.min(Math.hypot(x, y - 0.088) - 0.0085, ...[-1, 0, 1].map((i) => Math.max(Math.abs((x - 0) * Math.cos(i * 0.6) - (y - 0.088) * Math.sin(i * 0.6)) - 0.0028, Math.abs(Math.hypot(x, y - 0.088) - 0.021) - 0.0065, 0.088 - y))), 0.0055, [-0.05, 0.06, 0.06], [0.05, 0.13, 0.18], 0.0045, 110, or);
  v("marque-4", (x0, y) => { const x = Math.abs(x0); return Math.min(Math.hypot(x - 0.088, y + 0.056) - 0.006, Math.hypot(x - 0.104, y + 0.064) - 0.006, Math.hypot(x - 0.09, y + 0.075) - 0.006); }, 0.0055, [-0.13, -0.095, 0.01], [0.13, -0.035, 0.15], 0.0045, 120, or);
  return j;
}
const calotte = (e = 0.02, front = 0.62): Champ => (x, y, z) => { const a = crane(x, y, z) - e, bord = z > 0 ? 0.004 + front * z + Math.abs(x) * 0.06 - Math.max(0, Math.abs(x) - 0.1) * 1.6 : 0.004 + 1.2 * z; return Math.max(a, (bord - y) * 0.8); };
function coiffures(): Jeu {
  const j: Jeu = {}, fait = (k: number, f: Champ, min: V3, max: V3, pas = 0.013, n = 1600, plus?: (m: ReturnType<typeof vide>) => void) => { const m = vide(); ajoute(m, taille(f, min, max, pas, n), cheveux); plus?.(m); j[`cheveux-${k}`] = { m, avec: [] }; };
  const perle = (m: ReturnType<typeof vide>, p: V3, r = 0.014) => ajoute(m, tour([[0, -r], [r, -r], [r * 1.2, 0], [r, r], [0, r]], 7, 0), OR, pose(p));
  // 0 : nuage de boucles courtes
  fait(0, S.union(0.02, calotte(0.018), ...Array.from({ length: 40 }, (_, i) => { const a = i * 2.399, h = 1 - ((i + 0.5) / 40) * 1.35, r = Math.sqrt(Math.max(0, 1 - h * h)), x = Math.cos(a) * r, z = Math.sin(a) * r, av = z > 0.35 && h < 0.5; return S.boule([x * 0.16, 0.035 + (av ? Math.max(h, 0.55) : h) * 0.165, (av ? z * 0.9 : z) * 0.165 - 0.014], 0.041 + 0.009 * Math.sin(i * 5)); })), [-0.25, -0.22, -0.26], [0.25, 0.3, 0.24], 0.0115, 1600);
  // 1 : longs et lisses, raie au milieu
  fait(1, S.union(0.025, calotte(0.02, 0.72), S.miroir(S.meche([[0.02, 0.172, 0.07], [0.105, 0.1, 0.105], [0.148, -0.03, 0.075], [0.158, -0.2, 0.055], [0.142, -0.34, 0.05]], [0.022, 0.034, 0.034, 0.032, 0.012])), aplati(S.meche([[0, 0.1, -0.09], [0, -0.1, -0.13], [0, -0.34, -0.15], [0, -0.58, -0.15]], [0.11, 0.115, 0.118, 0.07]), 1.3, 1, 0.66)), [-0.23, -0.68, -0.25], [0.23, 0.23, 0.22], 0.0135, 1350);
  // 2 : grand afro rond
  fait(2, (x, y, z) => S.moins(0.03, S.union(0.04, S.boule([0, 0.07, -0.04], [0.262, 0.245, 0.24]), calotte(0.025)), S.boule([0, -0.06, 0.2], [0.13, 0.155, 0.16]))(x, y, z) - 0.011 * (bruit(x * 30, y * 30, z * 30) + 0.5 * bruit(x * 60, y * 60, z * 60)), [-0.31, -0.2, -0.32], [0.31, 0.35, 0.24], 0.0125, 1800);
  // 3 : chignon haut, serré d'un anneau
  fait(3, (x, y, z) => S.union(0.02, calotte(0.016, 0.7), S.boule([0, 0.262, -0.045], [0.098, 0.088, 0.096]), S.cone([0, 0.15, -0.03], [0, 0.2, -0.04], 0.07, 0.05))(x, y, z) - 0.0016 * Math.sin(Math.atan2(x, z) * 26 + y * 24), [-0.19, -0.2, -0.2], [0.19, 0.38, 0.2], 0.0105, 1400, (m) => ajoute(m, tore(0.06, 0.014, 24, 7), OR, pose([0, 0.19, -0.038], [Math.PI / 2 - 0.15, 0, 0])));
  // 4 : longue queue ramenée sur le côté
  fait(4, S.union(0.025, calotte(0.019, 0.66), S.meche([[-0.1, 0.13, 0.1], [0.02, 0.15, 0.13], [0.11, 0.07, 0.11], [0.145, -0.02, 0.06]], [0.03, 0.034, 0.032, 0.016]), S.boule([0.13, 0.07, -0.11], 0.05), S.meche([[0.13, 0.08, -0.11], [0.22, 0.02, -0.14], [0.25, -0.16, -0.09], [0.235, -0.38, -0.05], [0.25, -0.54, -0.03]], [0.045, 0.07, 0.072, 0.056, 0.01])), [-0.2, -0.6, -0.26], [0.35, 0.23, 0.2], 0.013, 1400, (m) => { ajoute(m, tore(0.056, 0.013, 20, 7), OR, pose([0.172, 0.055, -0.125], [0, 0.4, 1.0])); ajoute(m, tore(0.062, 0.011, 20, 7), OR, pose([0.241, -0.3, -0.066], [Math.PI / 2, 0, 0])); });
  // 5 : carré au menton, frange droite
  fait(5, (x, y, z) => S.union(0.02, calotte(0.026), S.moins(0.02, S.boite([0, -0.035, -0.03], [0.178, 0.165, 0.16], 0.085), S.boite([0, -0.13, 0.13], [0.118, 0.19, 0.145], 0.05)), S.inter(S.boule([0, 0.04, 0.012], [0.16, 0.155, 0.172]), (_x, b, c) => Math.max(0.052 - b, 0.05 - c)))(x, y, z) - 0.0014 * Math.sin(Math.atan2(x, z) * 34), [-0.22, -0.24, -0.23], [0.22, 0.23, 0.22], 0.0115, 1700);
  // 8 : coupe courte en brosse, tempes rasées
  fait(8, (x, y, z) => S.union(0.012, calotte(0.007, 0.74), S.boite([0, 0.148, -0.022], [0.112, 0.062, 0.122], 0.04))(x, y, z) + 0.0035 * bruit(x * 60, y * 60, z * 60), [-0.2, -0.16, -0.2], [0.2, 0.26, 0.2], 0.0125, 1000);
  // 6 : deux chignons crépus
  fait(6, (x, y, z) => { const p = Math.hypot(Math.abs(x) - 0.19, y - 0.19, z + 0.03); return S.union(0.018, calotte(0.015, 0.7), S.miroir(S.boule([0.19, 0.19, -0.03], 0.115)))(x, y, z) - (p < 0.16 ? 0.011 * (bruit(x * 34, y * 34, z * 34) + 0.5 * bruit(x * 70, y * 70, z * 70)) : 0) + Math.max(0, 0.008 - Math.abs(x)) * 0.9; }, [-0.34, -0.2, -0.2], [0.34, 0.34, 0.2], 0.0115, 1700, (m) => { for (const s of [-1, 1]) ajoute(m, tore(0.062, 0.013, 20, 7), OR, pose([s * 0.122, 0.13, -0.022], [0.1, s * 1.15, s * 0.75])); });
  // 7 : tresses longues, perles d'or au bout
  { const n = 13, l = Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.04 + (i / (n - 1)) * 0.92), x = -Math.cos(a) * 0.145, z = -Math.sin(a) * 0.14 + 0.035, b = -0.3 - 0.07 * Math.sin(a) - 0.03 * (i % 2); return [[x * 0.9, 0.06, z * 0.9], [x * 1.1, -0.08, z * 1.1], [x * 1.2, b * 0.65, z * 1.18], [x * 1.16, b, z * 1.15]] as V3[]; }), brins = l.map((p) => S.meche(p, [0.027, 0.0235, 0.0225, 0.0195]));
    fait(7, (x, y, z) => { let m = calotte(0.017, 0.68)(x, y, z) - 0.0045 * Math.abs(Math.sin(Math.atan2(x, 0.16 - z) * 9)); const t = 0.0042 * Math.sin(y * 150 + Math.atan2(x, z) * 2); for (const f of brins) m = Math.min(m, f(x, y, z) - t); return m; }, [-0.23, -0.44, -0.24], [0.23, 0.22, 0.2], 0.0098, 2200, (m) => l.forEach((p) => perle(m, [p[3]![0], p[3]![1] + 0.012, p[3]![2]], 0.0215))); }
  return j;
}
/** Le corps. Le bassin est à l'origine, la base du cou à 0,47. */
function corps(): Jeu {
  const tr = vide(), br = vide(), av = vide(), cu = vide(), ti = vide(), ca = vide(), ro = vide();
  const buste: Champ = S.union(0.05, aplati(S.meche([[0, -0.03, 0], [0, 0.14, 0], [0, 0.34, 0]], [0.142, 0.118, 0.15]), 1, 1, 0.68), S.cone([-0.145, 0.395, -0.008], [0.145, 0.395, -0.008], 0.054, 0.054), S.cone([0, 0.4, -0.01], [0, 0.48, -0.02], 0.07, 0.055)); ajoute(tr, taille(buste, [-0.24, -0.16, -0.17], [0.24, 0.53, 0.17], 0.0155, 480), robe);
  // col montant, doublé, ouvert devant
  { const f = (u: number, v: number): V3 => { const q = 0.34 + u * (Math.PI * 2 - 0.68), R = 0.1 + v * 0.052 + 0.012 * v * v, h = 0.375 + v * (0.135 + 0.035 * Math.cos(q + Math.PI)); return [Math.sin(q) * R, h, Math.cos(q) * R * 0.95 - 0.018]; }; etoffe(tr, f, 26, 5, 0.007, cape, doublure); galon(tr, (t) => f(t, 1), 30, 0.008, doublure); }
  // épaules de la cape, agrafe d'or, large ceinture nouée
  ajoute(tr, taille(S.moins(0.01, S.union(0.05, S.cone([-0.165, 0.385, -0.012], [0.165, 0.385, -0.012], 0.078, 0.078), S.boule([0, 0.35, -0.03], [0.2, 0.085, 0.115])), (x, y, z) => Math.max(y - 0.315 - (z > 0 ? z * 0.5 : 0), -1)), [-0.29, 0.26, -0.18], [0.29, 0.5, 0.13], 0.014, 640), cape);
  for (const s of [-1, 1]) ajoute(tr, tuyau([[s * 0.085, 0.43, 0.085], [s * 0.12, 0.33, 0.115], [s * 0.1, 0.18, 0.108], [s * 0.07, 0.05, 0.11]], 0.016, 14, 6), doublure); ajoute(tr, tour([[0, -0.008], [0.036, -0.008], [0.042, 0], [0.03, 0.012], [0, 0.016]], 20, 0.003), OR, pose([0, 0.4, 0.118], [Math.PI / 2 - 0.25, 0, 0])); ajoute(tr, boule(0.014, 10, 8), { c: "#e6ff7a", e: 0.45, r: 0.3, p: "lueur", u: 0 }, pose([0, 0.404, 0.134]));
  ajoute(tr, taille((x, y, z) => { const r = Math.hypot(x, z * 1.42); return Math.max(Math.abs(r - 0.139 + Math.abs(y - 0.06) * 0.16) - 0.014, Math.abs(y - 0.06) - 0.062) - 0.005 * Math.sin(y * 105 + Math.atan2(x, z) * 2); }, [-0.18, -0.03, -0.14], [0.18, 0.15, 0.14], 0.0115, 560), doublure); ajoute(tr, tore(0.03, 0.011, 18, 6), OR, pose([0, 0.06, 0.112]));
  // bras : manche de la robe ; avant-bras : large manche en cloche, main ouverte
  ajoute(br, taille(S.union(0.03, S.cone([0, 0.01, 0], [0, -0.27, 0], 0.062, 0.052), S.boule([0, 0, 0], 0.07)), [-0.09, -0.35, -0.09], [0.09, 0.09, 0.09], 0.0145, 260), robe);
  { const f = (u: number, v: number): V3 => { const q = -u * Math.PI * 2, R = 0.05 + 0.072 * v * v + 0.005 * v * Math.cos(q * 5), L = 0.03 - v * (0.19 - 0.035 * Math.cos(q)); return [Math.sin(q) * R, L, Math.cos(q) * R * 1.12]; }; etoffe(av, f, 20, 6, 0.007, cape, doublure); galon(av, (t) => f(t, 1), 26, 0.0095, doublure); }
  ajoute(av, taille(S.cone([0, -0.06, 0], [0, -0.225, 0], 0.036, 0.026), [-0.05, -0.26, -0.05], [0.05, 0, 0.05], 0.011, 130), peau); ajoute(av, tore(0.0315, 0.0075, 18, 6), OR, pose([0, -0.212, 0], [Math.PI / 2, 0, 0]));
  const doigts = [-1.5, -0.5, 0.5, 1.5].map((i) => { const z = i * 0.0205, L = 0.078 - Math.abs(i + 0.3) * 0.009, e = i * 0.011; return S.meche([[0, -0.288, z], [0.004, -0.288 - L * 0.5, z + e * 0.6], [0.012, -0.288 - L, z + e]], [0.0115, 0.0102, 0.0078]); }), main: Champ = S.union(0.011, S.boite([0, -0.262, 0], [0.0135, 0.036, 0.038], 0.0125), S.cone([0, -0.215, 0], [0, -0.24, 0], 0.024, 0.024), ...doigts, S.meche([[0, -0.245, 0.032], [0.006, -0.272, 0.058], [0.012, -0.3, 0.07]], [0.0135, 0.0118, 0.0085])); ajoute(av, taille(main, [-0.04, -0.4, -0.07], [0.05, -0.2, 0.095], 0.0062, 1100), peau);
  // cape de dos : elle pend du col, large, avec son ourlet et le sceau vide brodé d'or
  const drape = (x: number, y: number): [number, number] => { const t = Math.max(0, Math.min(1, -y / 0.92)), L = 0.185 + 0.18 * t, p = 0.024 * (0.25 + t) * Math.cos((x / L) * 9.5) + 0.02 * t * Math.cos((x / L) * 4 + 1); return [L, -0.07 - 0.1 * t + 0.6 * x * x * (1 - t * 0.35) + p]; };
  { const f = (u: number, v: number): V3 => { const y = 0.012 - v * 0.95, [L] = drape(0, y), x = (u - 0.5) * 2 * L; return [x, y, drape(x, y)[1]]; }; etoffe(ca, f, 24, 11, 0.009, cape, doublure); galon(ca, (t) => f(0, t), 14, 0.0095, doublure); galon(ca, (t) => f(1, t), 14, 0.0095, doublure); galon(ca, (t) => f(t, 1), 26, 0.0105, doublure); galon(ca, (t) => { const q = f(t, 0.93); return [q[0], q[1], q[2] - 0.008]; }, 26, 0.0045, doublure); }
  const brode = (r: number, e: number, a0 = 0, a1 = Math.PI * 2, n = 40) => ajoute(ca, tuyau(Array.from({ length: n + 1 }, (_, i): V3 => { const a = a0 + ((a1 - a0) * i) / n, x = Math.cos(a) * r, y = -0.36 + Math.sin(a) * r; return [x, y, drape(x, y)[1] - 0.0125]; }), e, n, 5), OR); brode(0.112, 0.0062); brode(0.085, 0.0038); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2, p = (r: number): V3 => { const x = Math.cos(a) * r, y = -0.36 + Math.sin(a) * r; return [x, y, drape(x, y)[1] - 0.0125]; }; ajoute(ca, tuyau([p(0.097), p(0.142)], 0.0078, 2, 5), OR); }
  // robe : évasée jusqu'aux pieds, panneau devant, pointes des chaussures
  { const f = (u: number, v: number): V3 => { const q = -u * Math.PI * 2, R = 0.118 + 0.135 * v ** 0.9 + 0.011 * v * Math.cos(q * 9); return [Math.sin(q) * R, 0.03 - v * 0.85, Math.cos(q) * R * 0.86]; }; etoffe(ro, f, 54, 7, 0.006, cape, sombre); galon(ro, (t) => f(t, 0.985), 54, 0.0095, doublure); galon(ro, (t) => f(t, 0.93), 54, 0.0045, doublure); for (const s of [-1, 1]) galon(ro, (t) => { const q = f((s * (0.055 - t * 0.005) + 1) % 1, 0.06 + t * 0.87); return [q[0] * 1.02, q[1], q[2] * 1.02]; }, 12, 0.0085, doublure); } for (const s of [-1, 1]) ajoute(ro, boule(0.05, 14, 10), sombre, pose([s * 0.075, -0.835, 0.19], [0, 0, 0], [0.95, 0.55, 1.75]));
  // jambes : on ne les voit que sous une tunique. Pantalon ample serré sur la botte
  ajoute(cu, taille(S.cone([0, 0.03, 0], [0, -0.4, 0], 0.088, 0.072), [-0.12, -0.5, -0.12], [0.12, 0.14, 0.12], 0.02, 220), sombre); ajoute(ti, taille(S.union(0.02, S.cone([0, 0, 0], [0, -0.17, 0], 0.074, 0.06), S.cone([0, -0.17, 0], [0, -0.36, 0], 0.052, 0.046)), [-0.1, -0.44, -0.1], [0.1, 0.1, 0.1], 0.016, 260), sombre); ajoute(ti, taille(S.union(0.03, S.boule([0, -0.41, 0.05], [0.05, 0.04, 0.1]), S.boule([0, -0.38, -0.01], 0.05)), [-0.08, -0.47, -0.09], [0.08, -0.3, 0.18], 0.014, 180), sombre); ajoute(ti, tore(0.058, 0.009, 14, 5), OR, pose([0, -0.17, 0], [Math.PI / 2, 0, 0]));
  // une écharpe nouée devant, et une capuche couchée dans le dos : pour ceux qui n'ont pas de cape
  const ec = vide(), cp = vide(); ajoute(ec, plie(tore(0.122, 0.046, 26, 8), (p) => { p.z *= 0.72; p.y *= 0.92; }, 1.2), cape, pose([0, 0.452, 0.004], [Math.PI / 2 - 0.16, 0, 0])); ajoute(ec, plie(tore(0.142, 0.036, 26, 7), (p) => { p.z *= 0.7; }, 1.2), doublure, pose([0, 0.418, 0.01], [Math.PI / 2 - 0.1, 0, 0]));
  for (const [x, L, a, q] of [[0.055, 0.4, 0.1, cape], [0.095, 0.29, 0.26, doublure]] as const) { ajoute(ec, plie(boite(0.088, L, 0.026, 0.01, 2, 4), (p) => { p.z += 0.012 * Math.sin(p.y * 14) - 0.1 * Math.max(0, -p.y) ** 2; p.x += p.y * -0.1; }, 1.2), q, pose([x, 0.42 - L / 2, 0.142], [0.14, 0, a])); }
  { const f = (u: number, v: number): V3 => { const q = Math.PI * (0.16 + u * 1.68), R = 0.1 + 0.1 * Math.sin(v * Math.PI * 0.62), dos = 0.5 - 0.5 * Math.cos(u * Math.PI * 2); return [Math.sin(q) * R * 1.18, 0.5 - v * (0.05 + 0.2 * dos) + 0.05 * Math.sin(v * Math.PI), Math.cos(q) * R * (0.82 + 0.5 * dos) - 0.012]; }; etoffe(cp, f, 26, 8, 0.009, cape, doublure); galon(cp, (t) => f(t, 0), 26, 0.014, doublure); galon(cp, (t) => f(t, 1), 26, 0.011, doublure); }
  return { echarpe: { m: ec, avec: [] }, capuche: { m: cp, avec: [] }, torse: { m: tr, avec: [] }, bras: { m: br, avec: [] }, avant: { m: av, avec: [] }, cuisse: { m: cu, avec: [] }, tibia: { m: ti, avec: [] }, cape: { m: ca, avec: [] }, robe: { m: ro, avec: [] } };
}
export const eleves = (): Jeu => ({ ...visage(), ...coiffures(), ...corps() });
