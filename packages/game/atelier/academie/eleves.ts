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
const crane: Champ = S.union(0.055, S.boule([0, 0.022, -0.012], [0.138, 0.158, 0.156]), S.cone([0, -0.07, 0.042], [0, -0.124, 0.05], 0.074, 0.046), S.miroir(S.boule([0.062, -0.045, 0.062], 0.056)));
const tete: Champ = S.union(0.016, crane, S.cone([0, 0.012, 0.136], [0, -0.04, 0.163], 0.011, 0.0165), S.miroir(S.boule([0.0145, -0.045, 0.153], 0.0115)), S.miroir(S.boule([0.139, -0.02, -0.008], [0.015, 0.034, 0.024])), S.cone([0, -0.08, -0.03], [0, -0.26, -0.03], 0.05, 0.056));
/** Où passe la peau, vue de face. */
const devant = (x: number, y: number) => { let a = 0.02, b = 0.24; for (let i = 0; i < 22; i++) { const z = (a + b) / 2; if (crane(x, y, z) < 0) a = z; else b = z; } return a; };
const sur = (f2: Champ, e: number): Champ => (x, y, z) => (z < 0.02 ? 1 : Math.max(crane(x, y, z) - e, f2(x, y, z)));
/** Amande : coin dehors relevé. `k` 1 : paupière baissée sur un sourire ; 3 : mi-close. */
const amande = (k: number): Champ => (x0, y0) => { const x = Math.abs(x0) - 0.057, a = x * 0.985 + y0 * 0.17, b = y0 * 0.985 - x * 0.17 - 0.004, f = Math.max(Math.hypot(a, b + 0.022) - 0.0435, Math.hypot(a, b - 0.022) - 0.0435); return k === 3 ? Math.max(f, b - 0.006) : f; };
function visage(): Jeu {
  const t = vide(), tr = vide(); ajoute(t, taille(tete, [-0.19, -0.28, -0.2], [0.19, 0.2, 0.2], 0.0115, 1300), peau);
  const levre = (dy: number, e: number): Champ => (x, y) => Math.hypot(x / 0.034, (y + 0.0935 - dy + x * x * 4 * (dy > 0 ? 1 : -1.2)) / e) * e - e; ajoute(tr, taille(sur(S.union(0.003, levre(0.0058, 0.0062), levre(-0.0062, 0.0075)), 0.0075), [-0.05, -0.12, 0.05], [0.05, -0.07, 0.17], 0.0046, 170), { c: "#8a4238", r: 0.42, p: "mat", u: 0 }); ajoute(tr, taille(sur((x, y) => Math.max(Math.abs(x) - 0.03, Math.abs(y + 0.0935 - x * x * 5) - 0.0022), 0.0095), [-0.045, -0.11, 0.05], [0.045, -0.08, 0.17], 0.0042, 60), { c: "#2a0d0c", r: 0.7, p: "mat", u: 0 });
  ajoute(tr, taille(sur((x0, y) => { const x = Math.abs(x0) - 0.06; return Math.max(Math.abs(y - 0.05 + x * x * 7 - x * 0.12) - 0.0062 + Math.max(0, x) * 0.09, Math.abs(x) - 0.036); }, 0.0065), [-0.12, 0.02, 0.03], [0.12, 0.08, 0.18], 0.0052, 170), cheveux);
  const j: Jeu = { tete: { m: t, avec: [] }, traits: { m: tr, avec: [] } }, v = (nom: string, f: Champ, e: number, min: V3, max: V3, pas: number, n: number, mat: Matiere) => { const m = vide(); ajoute(m, taille(sur(f, e), min, max, pas, n), mat); j[nom] = { m, avec: [] }; };
  for (const k of [0, 1, 3]) {
    const m = vide(), met = (f: Champ, e: number, pas: number, n: number, mat: Matiere) => ajoute(m, taille(sur(f, e), [-0.13, -0.04, 0.04], [0.13, 0.05, 0.19], pas, n), mat), f = amande(k);
    if (k === 1) met((x0, y) => { const x = Math.abs(x0) - 0.057; return Math.max(Math.abs(y + 0.008 - x * x * 11) - 0.0045, Math.abs(x) - 0.038); }, 0.008, 0.0045, 130, { c: "#140a10", r: 0.7, p: "mat", u: 0 });
    else {
      met((x, y, z) => f(x, y, z) - 0.0042, 0.0065, 0.0052, 240, { c: "#140a10", r: 0.6, p: "mat", u: 0 }); met(f, 0.0085, 0.0048, 220, { c: "#eadfcb", r: 0.28, p: "mat", u: 0 }); const rondE = (r: number, dx = 0, dy = 0): Champ => (x0, y) => Math.hypot(Math.abs(x0) - 0.056 - dx, y - 0.003 - dy) - r;
      met((x, y, z) => Math.max(rondE(0.0185)(x, y, z), f(x, y, z) + 0.0008), 0.0105, 0.0042, 190, { c: "#7a3d14", r: 0.25, p: "mat", u: 0 }); met((x, y, z) => Math.max(rondE(0.0098)(x, y, z), f(x, y, z) + 0.001), 0.0122, 0.0038, 90, { c: "#0a0406", r: 0.2, p: "mat", u: 0 }); for (const s of [-1, 1]) met((x, y) => Math.hypot(x - s * 0.056 + 0.0065, y - 0.0105) - 0.0048, 0.014, 0.0028, 26, { ...nacre, c: "#ffffff", e: 0.55, p: "lueur" });
    }
    j[`yeux-${k}`] = { m, avec: [] };
  }
  { // un vrai sourire : la bouche s'ouvre en demi-lune, une rangée de dents lisse, la langue au fond
    const m = vide(), W = 0.043, haut = (x: number) => -0.083 + x * x * 7, bas = (x: number) => haut(x) - 0.036 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2)), plaque = (x0: number, h: (x: number) => number, l: (x: number) => number, e: number, mat: Matiere, n = 14, k = 3) => ajoute(m, plie(pan([-x0, 0, 0], [2 * x0, 0, 0], [0, 1, 0], n, k), (q) => { const x = q.x, y = l(x) + (h(x) - l(x)) * q.y; q.set(x, y, devant(x, y) + e); }, 1.4), mat);
    plaque(W * 0.999, haut, bas, 0.0098, { c: "#3a0d10", r: 0.6, p: "mat", u: 0 }); plaque(W * 0.62, (x) => bas(x) + 0.0125 * Math.sqrt(Math.max(0, 1 - (x / W / 0.62) ** 2)), (x) => bas(x) + 0.001, 0.0112, { c: "#b8524c", r: 0.45, p: "mat", u: 0 }, 10, 2); plaque(W * 0.9, haut, (x) => Math.max(bas(x) + 0.001, haut(x) - 0.0125 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2)) ** 0.5), 0.0125, { ...nacre, c: "#fbf5e6", e: 0.12 });
    const bord = (t: number): V3 => { const q = t * Math.PI * 2, c = Math.cos(q), x = W * Math.sign(c) * Math.abs(c) ** 0.9, y = Math.sin(q) >= 0 ? haut(x) : bas(x); return [x, y, devant(x, y) + 0.0095]; }; ajoute(m, tuyau(Array.from({ length: 29 }, (_, i) => bord(i / 28)), 0.0036, 28, 5, false), { c: "#7c3a31", r: 0.42, p: "mat", u: 0 }); j.rire = { m, avec: [] }; }
  // marques peintes à la lumière, comme sur les dessins
  const or: Matiere = { c: "#ffe7b0", e: 0.22, r: 0.4, p: "lueur", u: 0 };
  v("marque-1", (x, y) => Math.max(Math.abs(x - 0.088 + y * 0.12) - 0.004, Math.abs(y + 0.052) - 0.026), 0.0055, [0.05, -0.1, 0.02], [0.13, -0.01, 0.15], 0.0045, 70, or);
  v("marque-2", (x0, y) => { const x = Math.abs(x0); return Math.max(Math.min(Math.abs(y + 0.042 - (x - 0.09) * 0.25), Math.abs(y + 0.058 - (x - 0.09) * 0.25)) - 0.0038, Math.abs(x - 0.093) - 0.021); }, 0.0055, [-0.14, -0.08, 0.02], [0.14, -0.02, 0.15], 0.0045, 150, or);
  v("marque-3", (x, y) => Math.min(Math.hypot(x, y - 0.088) - 0.0085, ...[-1, 0, 1].map((i) => Math.max(Math.abs((x - 0) * Math.cos(i * 0.6) - (y - 0.088) * Math.sin(i * 0.6)) - 0.0028, Math.abs(Math.hypot(x, y - 0.088) - 0.021) - 0.0065, 0.088 - y))), 0.0055, [-0.05, 0.06, 0.06], [0.05, 0.13, 0.18], 0.0045, 110, or);
  v("marque-4", (x0, y) => { const x = Math.abs(x0); return Math.min(Math.hypot(x - 0.082, y + 0.04) - 0.0062, Math.hypot(x - 0.098, y + 0.05) - 0.0062, Math.hypot(x - 0.082, y + 0.06) - 0.0062); }, 0.0055, [-0.13, -0.08, 0.02], [0.13, -0.02, 0.15], 0.0045, 120, or);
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
  { const f = (u: number, v: number): V3 => { const q = -u * Math.PI * 2, R = 0.118 + 0.135 * v ** 0.9 + 0.011 * v * Math.cos(q * 9); return [Math.sin(q) * R, 0.03 - v * 0.85, Math.cos(q) * R * 0.86]; }; etoffe(ro, f, 54, 7, 0.006, robe, sombre); galon(ro, (t) => f(t, 0.985), 54, 0.0095, doublure); galon(ro, (t) => f(t, 0.93), 54, 0.0045, doublure); for (const s of [-1, 1]) galon(ro, (t) => { const q = f((s * (0.055 - t * 0.005) + 1) % 1, 0.06 + t * 0.87); return [q[0] * 1.02, q[1], q[2] * 1.02]; }, 12, 0.0085, doublure); } for (const s of [-1, 1]) ajoute(ro, boule(0.05, 14, 10), sombre, pose([s * 0.075, -0.835, 0.19], [0, 0, 0], [0.95, 0.55, 1.75]));
  // jambes : cachées sous la robe
  ajoute(cu, boite(0.05, 0.3, 0.05, 0.01, 1), sombre, pose([0, -0.18, 0])); ajoute(ti, boite(0.05, 0.3, 0.05, 0.01, 1), sombre, pose([0, -0.18, 0]));
  return { torse: { m: tr, avec: [] }, bras: { m: br, avec: [] }, avant: { m: av, avec: [] }, cuisse: { m: cu, avec: [] }, tibia: { m: ti, avec: [] }, cape: { m: ca, avec: [] }, robe: { m: ro, avec: [] } };
}
export const eleves = (): Jeu => ({ ...visage(), ...coiffures(), ...corps() });
