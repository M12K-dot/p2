/** Les joueurs du Cratère, le ballon et la cage. Corps d'athlètes, chasubles numérotées, yeux de la couleur du camp. */
import { Matrix4, Vector3 } from "three";
import { ajoute, allege, boite, boule, bruit, plaque, pose, rond, sculpte, sdf, tore, tour, tuyau, vide, type Champ, type Maille, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";

/** Couleurs remplacées en jeu : cheveux, chasuble, short, peau. */
const cheveux: Matiere = { c: "#0000ff", r: 0.46, p: "cheveux", u: 0 }, chasuble: Matiere = { c: "#0055ff", r: 0.62, p: "tissu", u: 0 }, short: Matiere = { c: "#00aaff", r: 0.7, p: "tissu", u: 0 }, peau: Matiere = { c: "#00ffff", r: 0.46, p: "peau", u: 0 }, oeil: Matiere = { c: "#0055ff", r: 0.3, e: 0.16, p: "lueur", u: 0 };
const blanc: Matiere = { c: "#f2efe6", r: 0.55, p: "mat", u: 0 }, noir: Matiere = { c: "#0b0e20", r: 0.6, p: "mat", u: 0 }, braise: Matiere = { c: "#ff6a22", r: 0.34, p: "email", u: 0.1 }, gomme: Matiere = { c: "#14121a", r: 0.7, p: "caoutchouc", u: 0 }, acier: Matiere = { c: "#9aa1a8", r: 0.3, m: 1, p: "acier", u: 0.5 }, citron: Matiere = { c: "#d8ff3e", r: 0.35, p: "email", u: 0.7 };
const S = sdf, taille = (f: Champ, min: V3, max: V3, pas: number, tris: number) => allege(sculpte(f, min, max, pas), tris, f);
const aplati = (f: Champ, kx: number, ky: number, kz: number): Champ => (x, y, z) => f(x / kx, y / ky, z / kz) * Math.min(kx, ky, kz);
const coupe = (f: Champ, g: (x: number, y: number, z: number) => number): Champ => (x, y, z) => Math.max(f(x, y, z), g(x, y, z));

// ───── tête : mâchoire nette, pommettes, arcade ; centrée sur le crâne ─────
const crane: Champ = S.union(0.05, S.boule([0, 0.028, -0.012], [0.134, 0.146, 0.15]), S.cone([0, -0.05, 0.035], [0, -0.13, 0.062], 0.088, 0.034), S.miroir(S.cone([0.07, -0.03, 0.05], [0.05, -0.1, 0.03], 0.052, 0.04)), S.miroir(S.boule([0.075, -0.02, 0.078], 0.04)));
const arcade: Champ = S.miroir(S.cone([0.022, 0.022, 0.13], [0.09, 0.04, 0.098], 0.014, 0.012));
const tete: Champ = S.union(0.022, crane, arcade, S.cone([0, 0.012, 0.136], [0, -0.04, 0.162], 0.011, 0.0185), S.miroir(S.boule([0.137, -0.018, -0.012], [0.017, 0.034, 0.024])), S.cone([0, -0.07, -0.03], [0, -0.25, -0.03], 0.062, 0.073));
const surVisage = (f2: Champ, e: number): Champ => (x, y, z) => (z < 0.02 ? 1 : Math.max(crane(x, y, z) - e, f2(x, y, z)));
/** Quatre regards, tous ouverts : en amande, rieur, vif, rond. Négatif dans l'œil. */
const REG = [[0.14, 0.0185, 0.0135], [0.02, 0.0175, 0.0125], [0.2, 0.0178, 0.014], [0.04, 0.0215, 0.0155]] as const;
const regard = (k: number): Champ => (x0, y0) => { const x = Math.abs(x0) - 0.057, y = y0 + 0.004, [p, haut, bas] = REG[k]!, l = 0.034, t = x / l, yy = y - x * p; return Math.max(Math.abs(x) - l, yy - haut * (1 - t * t * 0.8), -yy - bas * (1 - t * t * 0.8)); };
function visage(): Jeu {
  const t = vide(); ajoute(t, taille(tete, [-0.18, -0.27, -0.19], [0.18, 0.2, 0.21], 0.0115, 1300), peau);
  const j: Jeu = { tete: { m: t, avec: [] } }, v = (nom: string, l: [Champ, number, V3, V3, number, number, Matiere][]) => { const m = vide(); for (const [f, e, a, b, pas, n, mat] of l) ajoute(m, taille(surVisage(f, e), a, b, pas, n), mat); j[nom] = { m, avec: [] }; };
  const A: V3 = [-0.12, -0.05, 0.03], B: V3 = [0.12, 0.06, 0.19], cil: Matiere = { ...noir, c: "#1a1018" }, blancOeil: Matiere = { ...blanc, c: "#d6ccbd", r: 0.4 }, rond2 = (r: number, dx = 0, dy = 0): Champ => (x, y) => Math.hypot(Math.abs(x - dx) - 0.053, y - 0.002 - dy) - r;
  for (const k of [0, 1, 2, 3]) { const f = regard(k); v(`yeux-${k}`, [[(x, y, z) => Math.max(f(x, y, z) - 0.005, -(y + 0.002 - 0.004)), 0.0088, A, B, 0.0046, 220, cil], [f, 0.0105, A, B, 0.0042, 260, blancOeil]]); }
  // l'iris glisse dans l'œil : il regarde vraiment où il joue
  v("iris", [[rond2(0.0146), 0.0122, A, B, 0.0034, 190, { c: "#6b3a1c", r: 0.25, p: "mat", u: 0 }], [rond2(0.0078), 0.0134, A, B, 0.003, 70, noir], [(x, y) => Math.hypot(Math.abs(x - 0.005) - 0.053, y - 0.008) - 0.0036, 0.0148, A, B, 0.0024, 36, { ...blanc, c: "#ffffff", r: 0.2, e: 0.14, p: "lueur" }]]);
  // paupières : baissées, et en arc quand il rit
  v("clos", [[(x0, y) => { const x = (Math.abs(x0) - 0.057) / 0.034; return Math.max(Math.abs(x) * 0.034 - 0.034, Math.abs(y + 0.004 + 0.006 * (1 - x * x)) - 0.0042); }, 0.0105, A, B, 0.0042, 130, cil]]);
  v("rit", [[(x0, y) => { const x = (Math.abs(x0) - 0.057) / 0.034; return Math.max(Math.abs(x) * 0.034 - 0.034, Math.abs(y - 0.012 * (1 - x * x) + 0.003) - 0.0052); }, 0.0115, A, B, 0.0042, 150, cil]]);
  for (const q of [0, 1]) v(`sourcil-${q}`, [[(x0, y) => { if (x0 * (q ? 1 : -1) < 0) return 1; return ((x0: number, y: number) => { const t2 = (Math.abs(x0) - 0.058) / 0.036; return Math.max(Math.abs(t2) * 0.036 - 0.036, Math.abs(y - 0.041 + 0.006 * t2 * t2 - 0.002 * t2) - 0.0066 * (1 - 0.4 * Math.max(0, t2))); })(x0, y); }, 0.0135, [-0.12, 0.01, 0.02], [0.12, 0.08, 0.19], 0.005, 150, { ...noir, c: "#2e1e18" }]]);
  v("bouche", [[(x, y) => Math.max(Math.abs(x) - 0.029, Math.abs(y + 0.096 - 7 * x * x) - 0.0042), 0.0032, [-0.05, -0.12, 0.04], [0.05, -0.07, 0.16], 0.0042, 80, { c: "#4a1d18", r: 0.6, p: "mat", u: 0 }]]);
  { const b: Champ = (x, y) => { const q = Math.abs(x) / 0.044; return Math.max(Math.abs(x) - 0.044, y + 0.074 - 0.006 * q * q, -(y + 0.124 - 0.046 * q * q)); }; v("crie", [[b, 0.0045, [-0.06, -0.14, 0.03], [0.06, -0.05, 0.17], 0.0045, 160, { c: "#4a1414", r: 0.5, p: "mat", u: 0 }], [(x, y, z) => Math.max(b(x, y, z) + 0.002, -(y + 0.087)), 0.0065, [-0.06, -0.14, 0.03], [0.06, -0.05, 0.17], 0.004, 80, { ...blanc, c: "#fbf8f0" }], [(x, y, z) => Math.max(b(x, y, z) + 0.003, y + 0.108), 0.006, [-0.06, -0.14, 0.03], [0.06, -0.05, 0.17], 0.004, 50, { c: "#d8605a", r: 0.5, p: "mat", u: 0 }]]); }
  v("effort", [[(x, y) => Math.max(Math.abs(x) - 0.026, Math.abs(y + 0.094) - 0.0095 * (1 - (x / 0.03) ** 2)), 0.0038, [-0.05, -0.12, 0.04], [0.05, -0.07, 0.16], 0.0042, 80, { ...blanc, c: "#f6efe2" }]]);
  v("moue", [[(x, y) => Math.max(Math.abs(x) - 0.022, Math.abs(y + 0.094 + 9 * x * x) - 0.0042), 0.0032, [-0.05, -0.12, 0.04], [0.05, -0.07, 0.16], 0.0042, 70, { c: "#4a1d18", r: 0.6, p: "mat", u: 0 }]]);
  // pastilles de sport, un pansement, deux traits de craie, un bandeau : rien qui durcisse le visage
  v("marque-1", [[(x, y) => { const c = 0.5, X = (x - 0.085) * c + (y + 0.05) * 0.866, Y = (y + 0.05) * c - (x - 0.085) * 0.866; return Math.max(Math.abs(X) - 0.024, Math.abs(Y) - 0.0095); }, 0.004, [0.04, -0.09, 0.02], [0.13, -0.01, 0.16], 0.0046, 110, { ...blanc, c: "#e9c9a4" }]]);
  v("marque-2", [[(x0, y) => { const x = Math.abs(x0); return Math.hypot(x - 0.088, y + 0.05) - 0.0125; }, 0.004, [-0.14, -0.09, 0], [0.14, -0.02, 0.16], 0.0055, 110, braise]]);
  v("marque-4", [[(x0, y) => Math.max(Math.abs(Math.abs(y + 0.052) - 0.0095) - 0.0045, Math.abs(Math.abs(x0) - 0.088) - 0.021), 0.004, [-0.13, -0.09, 0], [0.13, -0.02, 0.16], 0.0046, 130, chasuble]]);
  { const m = vide(); ajoute(m, taille((x, y, z) => Math.max(crane(x, y, z) - 0.0205, Math.abs(y - 0.088 + z * 0.1) - 0.017), [-0.19, 0.03, -0.2], [0.19, 0.14, 0.2], 0.0085, 620), blanc); j["marque-3"] = { m, avec: [] }; }
  return j;
}
// ───── coiffures : de grandes masses, lisibles de dos ─────
const calotte = (e = 0.014, bas = 0): Champ => (x, y, z) => { const bord = z > 0.02 ? 0.06 + 0.24 * z - Math.abs(x) * 0.12 : 0.056 - bas + 1.15 * (z - 0.02) * 0.95; return Math.max(crane(x, y, z) - e, (Math.max(-0.085 - bas, bord) - y) * 0.75); };
const meche = (p: V3[], r: number[]) => S.meche(p, r), sens = (i: number, n: number, k: number): V3 => { const a = i * 2.399, h = 1 - ((i + 0.5) / n) * k, r = Math.sqrt(Math.max(0, 1 - h * h)); return [Math.cos(a) * r, h, Math.sin(a) * r]; };
function coiffures(): Jeu {
  const j: Jeu = {}, fait = (k: number, f: Champ, min: V3, max: V3, n = 1700, pas = 0.0135) => { const m = vide(); ajoute(m, taille(f, min, max, pas, n), cheveux); j[`cheveux-${k}`] = { m, avec: [] }; };
  // 0 : vanilles courtes, rangées du front à la nuque
  fait(0, S.union(0.008, calotte(0.012), ...Array.from({ length: 46 }, (_, i) => { const u = sens(i, 46, 1.3), av = u[2] > 0.45 && u[1] < 0.5; if (av) return S.boule([u[0] * 0.13, 0.11, 0.06], 0.02); const b: V3 = [u[0] * 0.132, 0.03 + u[1] * 0.142, u[2] * 0.14 - 0.012]; return S.cone(b, [b[0] * 1.3 + 0.012 * Math.sin(i * 7), b[1] + 0.045 * u[1] + 0.008, b[2] * 1.3 - 0.01], 0.021, 0.015); })), [-0.22, -0.16, -0.24], [0.22, 0.26, 0.19], 2100, 0.0115);
  // 1 : longs et lisses, jusqu'aux omoplates
  fait(1, S.union(0.03, calotte(0.024), S.miroir(meche([[0.03, 0.15, 0.1], [0.12, 0.09, 0.1], [0.152, -0.06, 0.055], [0.158, -0.24, 0.03], [0.14, -0.37, 0.02]], [0.03, 0.034, 0.032, 0.03, 0.006])), aplati(meche([[0, 0.08, -0.13], [0, -0.1, -0.19], [0, -0.3, -0.2], [0, -0.46, -0.17]], [0.1, 0.11, 0.1, 0.05]), 1.3, 1, 0.7)), [-0.22, -0.54, -0.25], [0.22, 0.22, 0.2], 1700);
  // 2 : trois nuages
  fait(2, (x, y, z) => S.union(0.03, calotte(0.03), S.boule([0, 0.19, -0.03], [0.15, 0.13, 0.15]), S.miroir(S.boule([0.155, 0.11, -0.05], [0.11, 0.115, 0.13])), S.boule([0, 0.08, -0.17], [0.16, 0.14, 0.09]))(x, y, z) - 0.011 * (bruit(x * 30, y * 30, z * 30) + 0.4 * bruit(x * 60, y * 60, z * 60)), [-0.31, -0.18, -0.31], [0.31, 0.36, 0.2], 2000);
  // 3 : dégradé, dessus haut et bombé, sillonné de vagues
  fait(3, S.union(0.02, calotte(0.009), (x, y, z) => Math.max(S.boite([0, 0.165, -0.022], [0.122, 0.062, 0.135], 0.05)(x, y, z) - 0.008 * Math.sin(z * 62 + Math.sin(x * 20) * 0.9), 0.095 - y)), [-0.2, -0.14, -0.22], [0.2, 0.28, 0.2], 1700, 0.0118);
  // 4 : haute queue de cheval, en fouet
  fait(4, S.union(0.022, calotte(0.019), S.boule([0, 0.16, -0.13], 0.045), meche([[0, 0.17, -0.14], [0.02, 0.26, -0.22], [0.05, 0.19, -0.33], [0.07, 0.02, -0.36], [0.1, -0.16, -0.31], [0.16, -0.29, -0.33]], [0.035, 0.062, 0.07, 0.062, 0.045, 0.005]), S.miroir(meche([[0.05, 0.13, 0.11], [0.12, 0.06, 0.09], [0.135, -0.06, 0.07]], [0.028, 0.024, 0.005]))), [-0.19, -0.32, -0.43], [0.21, 0.34, 0.2], 1500);
  // 5 : casque aux pointes relevées
  fait(5, S.union(0.026, calotte(0.032), ...Array.from({ length: 12 }, (_, i) => { const a = Math.PI * (1.02 + (i / 11) * 0.96), x = Math.cos(a), z = Math.sin(a); return meche([[x * 0.12, 0.05, z * 0.12], [x * 0.17, -0.08, z * 0.17], [x * 0.235, -0.15 - 0.03 * (i % 2), z * 0.235]], [0.06, 0.048, 0.005]); }), S.miroir(meche([[0.02, 0.16, 0.1], [0.09, 0.1, 0.125], [0.14, 0.0, 0.1], [0.19, -0.09, 0.09]], [0.035, 0.034, 0.03, 0.005]))), [-0.28, -0.24, -0.28], [0.28, 0.24, 0.2], 1700);
  // 6 : boucles serrées, courtes
  fait(6, S.union(0.014, calotte(0.018), ...Array.from({ length: 34 }, (_, i) => { const u = sens(i, 34, 1.28), av = u[2] > 0.5 && u[1] < 0.42; return S.boule([u[0] * 0.148, 0.035 + u[1] * 0.158, (av ? 0.1 : u[2]) * 0.158 - 0.012], av ? 0.01 : 0.041); })), [-0.22, -0.19, -0.22], [0.22, 0.25, 0.21], 2000, 0.0125);
  // 7 : carré sculpté, frange au cordeau
  fait(7, S.union(0.014, coupe(S.boite([0, 0.03, -0.026], [0.155, 0.158, 0.158], 0.1), (x, y, z) => Math.max(0, 0) + (z > 0.06 && Math.abs(x) < 0.118 ? 0.058 - y : -0.17 - y)), calotte(0.026)), [-0.2, -0.2, -0.22], [0.2, 0.23, 0.19], 1300, 0.0125);
  return j;
}
// ───── corps : bassin à l'origine du torse, épaules à 0,43, cou à 0,55 ─────
function corps(): Jeu {
  const tr = vide(), br = vide(), av = vide(), ga = vide(), cu = vide(), ti = vide(), j: Jeu = {};
  const buste: Champ = S.union(0.06, aplati(S.meche([[0, 0.02, 0], [0, 0.16, 0.004], [0, 0.33, 0]], [0.142, 0.132, 0.185]), 1, 1, 0.66), S.miroir(S.cone([0.05, 0.345, 0.03], [0.15, 0.37, 0.0], 0.085, 0.07)), S.miroir(S.cone([0.045, 0.3, -0.05], [0.12, 0.36, -0.045], 0.075, 0.07)));
  const cou: Champ = S.union(0.05, S.cone([0, 0.42, -0.012], [0, 0.56, -0.01], 0.085, 0.062), S.cone([-0.15, 0.405, -0.01], [0.15, 0.405, -0.01], 0.045, 0.045), S.miroir(S.cone([0.04, 0.46, -0.03], [0.16, 0.405, -0.02], 0.045, 0.035)));
  ajoute(tr, taille(coupe(cou, (_x, y) => 0.43 - y), [-0.2, 0.4, -0.17], [0.2, 0.6, 0.17], 0.0135, 260), peau);
  // le maillot : col rond au ras du cou, épaules couvertes, il flotte sur le short
  const epaules: Champ = S.union(0.05, buste, S.cone([-0.17, 0.4, -0.006], [0.17, 0.4, -0.006], 0.062, 0.062), S.cone([0, 0.38, -0.01], [0, 0.45, -0.012], 0.12, 0.078));
  const robe: Champ = (x, y, z) => { const pli = 0.004 * Math.sin(Math.atan2(x, z) * 9 + y * 14) * Math.max(0, 1 - y / 0.24); return Math.max(epaules(x, y, z) - 0.014 - 0.016 * Math.max(0, 1 - y / 0.22) - pli, 0.076 + 0.006 * Math.cos(x * 9) * -1 - y - 0.055, Math.abs(x) - 0.238, y - 0.487 + Math.max(0, z) * 0.28); };
  ajoute(tr, taille(robe, [-0.27, -0.02, -0.2], [0.27, 0.53, 0.2], 0.0135, 1500), chasuble);
  ajoute(tr, taille((x, y, z) => Math.hypot(Math.hypot(x, (z + 0.008) * 1.02) - 0.083, y - 0.478 + Math.max(0, z) * 0.28) - 0.0095, [-0.12, 0.42, -0.12], [0.12, 0.52, 0.12], 0.008, 260), blanc);
  ajoute(tr, taille(coupe(S.union(0.03, aplati(S.cone([0, -0.07, 0], [0, 0.06, 0], 0.175, 0.15), 1, 1, 0.74)), (_x, y) => Math.max(y - 0.075, -0.13 - y)), [-0.22, -0.16, -0.17], [0.22, 0.1, 0.17], 0.016, 420), short);
  // les numéros : de vrais chiffres ronds, taillés à même le tissu, devant et derrière
  const trait = (l: [number, number][]): Champ => (x, y) => { let d = 9; for (let i = 0; i + 1 < l.length; i++) { const [ax, ay] = l[i]!, [bx, by] = l[i + 1]!, ux = bx - ax, uy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(x - ax - ux * k, y - ay - uy * k)); } return d - 0.0155; }, arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 9): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const q = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + Math.cos(q) * rx, cy + Math.sin(q) * ry]; });
  const H = 0.082, CH: [number, number][][][] = [[arc(0, 0, 0.042, H, 0, 360, 16)], [[[-0.026, 0.05], [0.008, H], [0.008, -H]]], [[...arc(0, 0.04, 0.041, 0.042, 165, -35), [-0.042, -H], [0.044, -H]]], [arc(-0.002, 0.041, 0.04, 0.041, 150, -90), arc(-0.002, -0.041, 0.043, 0.041, 90, -150)], [[[0.02, -H], [0.02, H], [-0.046, -0.03], [0.046, -0.03]]], [[[0.038, H], [-0.032, H], [-0.037, 0.012], ...arc(-0.002, -0.031, 0.042, 0.05, 130, -140)]], [[[0.026, H], ...arc(0.004, 0.0, 0.046, 0.06, 130, 180, 3)], arc(0, -0.036, 0.042, 0.046, 0, 360, 14)], [[[-0.042, H], [0.042, H], [-0.012, -H]]], [arc(0, 0.043, 0.036, 0.039, 0, 360, 13), arc(0, -0.04, 0.043, 0.042, 0, 360, 13)], [arc(0, 0.036, 0.042, 0.046, 0, 360, 14), [[-0.026, -H], ...arc(-0.004, 0.0, 0.046, 0.06, -50, 0, 3)]]];
  for (let n = 0; n < 10; n++) { const l = CH[n]!.map(trait), d2: Champ = (x, y, z) => Math.min(...l.map((f) => f(x, y, z))); for (const [p, dx, e] of [["c", 0, 1.18], ["g", -0.058, 0.98], ["d", 0.058, 0.98]] as const) { const m = vide(); for (const q of [1, -1]) ajoute(m, taille((x, y, z) => (z * q < 0.03 ? 1 : Math.max(robe(x, y, z) - 0.0055, d2((x * q - dx) / e, (y - 0.262) / e, 0) * e)), [-0.13, 0.15, q > 0 ? 0.03 : -0.2], [0.13, 0.38, q > 0 ? 0.2 : -0.03], 0.0105, 120), noir); j[`n-${n}-${p}`] = { m, avec: [] }; } }
  // bras nus : deltoïde, biceps, avant-bras ; poignet éponge
  ajoute(br, taille(coupe((x, y, z) => S.union(0.03, S.boule([0, -0.008, 0], [0.074, 0.074, 0.074]), S.cone([0, -0.02, 0], [0, -0.19, 0], 0.066, 0.071))(x, y, z) - 0.006 - 0.003 * Math.sin(Math.atan2(x, z) * 5), (_x, y) => -0.175 - y), [-0.11, -0.2, -0.11], [0.11, 0.1, 0.11], 0.013, 460), chasuble); ajoute(br, taille((x, y, z) => Math.max(Math.abs(Math.hypot(x, z) - 0.0745) - 0.0055, Math.abs(y + 0.168) - 0.008), [-0.1, -0.19, -0.1], [0.1, -0.15, 0.1], 0.0078, 220), blanc);
  ajoute(br, taille(S.union(0.03, S.boule([0, -0.012, 0], [0.064, 0.07, 0.066]), S.cone([0, -0.05, 0], [0, -0.29, 0], 0.053, 0.043), S.boule([0, -0.14, 0.014], [0.05, 0.075, 0.052]), S.boule([0, -0.16, -0.016], [0.046, 0.08, 0.046])), [-0.1, -0.36, -0.1], [0.1, 0.1, 0.1], 0.0135, 420), peau);
  const avant: Champ = S.union(0.02, S.cone([0, 0, 0], [0, -0.25, 0], 0.043, 0.029), S.boule([0, -0.075, 0.004], [0.05, 0.08, 0.05])); ajoute(av, taille(avant, [-0.08, -0.31, -0.08], [0.08, 0.06, 0.08], 0.0125, 300), peau); ajoute(av, taille(coupe((x, y, z) => avant(x, y, z) - 0.011, (_x, y) => Math.abs(y + 0.215) - 0.026), [-0.07, -0.26, -0.07], [0.07, -0.17, 0.07], 0.009, 200), blanc);
  const doigts = (ouvre: number, k: number, pouce: number): Champ => S.union(0.01, S.boite([0.002, -0.3, 0], [0.021 * k, 0.04 * k, 0.042 * k], 0.019 * k), S.cone([0, -0.25, 0], [0, -0.285, 0], 0.028, 0.03 * k), ...[0, 1, 2, 3].map((i) => { const z = (0.032 - i * 0.0215) * k, e = (0.5 - i / 3) * ouvre; return ouvre ? S.meche([[0, -0.335 * 1, z], [-0.006, -0.335 - 0.032 * k, z + e * 0.022], [-0.016, -0.335 - 0.06 * k, z + e * 0.04]], [0.0135 * k, 0.0125 * k, 0.0105 * k]) : S.meche([[0.014, -0.335, z], [-0.016, -0.352, z], [-0.038, -0.328, z], [-0.028, -0.302, z]], [0.0135, 0.0138, 0.0132, 0.011]); }), S.meche([[0, -0.275, 0.034 * k], [-0.012 - 0.01 * (1 - ouvre), -0.3, 0.055 * k + pouce * 0.012], [-0.026, -0.326, (0.05 + pouce * 0.03) * k]], [0.0165 * k, 0.0145 * k, 0.0115 * k]));
  ajoute(av, taille(doigts(0, 1, 0), [-0.07, -0.38, -0.07], [0.06, -0.23, 0.09], 0.0078, 760), peau);
  // gants : de grandes mains ouvertes, orange, paume claire
  joue(ga, av, 500); ajoute(ga, taille(doigts(1, 1.55, 1), [-0.09, -0.47, -0.11], [0.07, -0.23, 0.14], 0.0098, 980), braise); ajoute(ga, taille(S.boite([-0.034, -0.318, 0], [0.008, 0.045, 0.045], 0.008), [-0.06, -0.38, -0.07], [0, -0.25, 0.07], 0.01, 120), blanc);
  ajoute(ga, taille(coupe((x, y, z) => avant(x, y, z) - 0.02, (_x, y) => Math.abs(y + 0.222) - 0.034), [-0.08, -0.27, -0.08], [0.08, -0.17, 0.08], 0.0095, 220), { ...gomme, c: "#1c2246" });
  // cuisse : muscle, et la jambe du short par-dessus
  const cuisse: Champ = S.union(0.03, S.cone([0, 0, 0], [0, -0.43, 0], 0.088, 0.055), S.boule([0, -0.17, 0.02], [0.084, 0.15, 0.085])); ajoute(cu, taille(coupe(cuisse, (_x, y) => y + 0.225), [-0.12, -0.51, -0.13], [0.12, -0.18, 0.13], 0.0155, 300), peau);
  ajoute(cu, taille(coupe((x, y, z) => S.union(0.03, S.cone([0, 0.0, 0], [0, -0.3, 0], 0.099, 0.1), S.boule([0, -0.15, 0.018], [0.098, 0.15, 0.098]))(x, y, z) - 0.0035 * Math.sin(Math.atan2(x, z) * 5), (_x, y) => Math.max(y - 0.07, -0.268 - y)), [-0.15, -0.3, -0.15], [0.15, 0.1, 0.15], 0.015, 480), short);
  for (const s of [-1, 1]) ajoute(cu, boite(0.006, 0.24, 0.024, 0.002, 1), blanc, pose([s * 0.1045, -0.14, 0], [0, 0, s * 0.007]));
  // jambe : mollet, chaussette à deux bandes, protège-tibia, chaussure à crampons
  const mollet: Champ = S.union(0.03, S.cone([0, 0, 0], [0, -0.38, 0], 0.054, 0.034), S.boule([0, -0.13, -0.024], [0.054, 0.11, 0.056])); ajoute(ti, taille(mollet, [-0.09, -0.2, -0.11], [0.09, 0.07, 0.09], 0.0145, 260), peau);
  ajoute(ti, taille(coupe(S.union(0.02, (x, y, z) => mollet(x, y, z) - 0.01, S.cone([0, -0.15, 0.026], [0, -0.3, 0.018], 0.036, 0.03)), (_x, y) => y + 0.095), [-0.1, -0.43, -0.12], [0.1, -0.07, 0.1], 0.0145, 420), blanc);
  for (const y of [-0.118, -0.15]) ajoute(ti, taille(coupe((x, yy, z) => mollet(x, yy, z) - 0.0155, (_x, yy) => Math.abs(yy - y) - 0.009), [-0.1, y - 0.03, -0.12], [0.1, y + 0.03, 0.1], 0.0095, 150), chasuble);
  const pied: Champ = S.moins(0.006, S.union(0.03, S.cone([0, -0.455, -0.03], [0.004, -0.478, 0.135], 0.05, 0.033), S.cone([0, -0.39, -0.008], [0, -0.44, -0.012], 0.045, 0.05)), (_x, y) => y + 0.497); ajoute(ti, taille(pied, [-0.08, -0.52, -0.1], [0.08, -0.34, 0.19], 0.0105, 560), braise);
  ajoute(ti, taille(coupe((x, y, z) => pied(x, y, z) - 0.006, (_x, y) => Math.abs(y + 0.489) - 0.011), [-0.09, -0.52, -0.11], [0.09, -0.46, 0.2], 0.0095, 220), blanc); for (const [x, z] of [[-0.024, 0.11], [0.024, 0.11], [-0.027, 0.05], [0.027, 0.05], [-0.022, -0.045], [0.022, -0.045]] as const) ajoute(ti, rond(0.009, 0.02, 6, 0, 0.011), gomme, pose([x, -0.507, z])); for (let i = 0; i < 3; i++) ajoute(ti, boite(0.045, 0.007, 0.012, 0.003, 1), blanc, pose([0, -0.43 - i * 0.008, 0.03 + i * 0.026], [0.3, 0, 0]));
  return { ...j, torse: { m: tr, avec: [] }, bras: { m: br, avec: [] }, avant: { m: av, avec: [] }, gant: { m: ga, avec: [] }, cuisse: { m: cu, avec: [] }, tibia: { m: ti, avec: [] } };
}
/** Recopie les premières faces d'une maille : l'avant-bras et son poignet, sans la main. */
function joue(a: Maille, b: Maille, faces: number) { let n = 0; const nb = Math.min(faces * 3, b.idx.length); for (let i = 0; i < nb; i++) n = Math.max(n, b.idx[i]! + 1); a.pos.push(...b.pos.slice(0, n * 3)); a.nor.push(...b.nor.slice(0, n * 3)); a.col.push(...b.col.slice(0, n * 4)); a.mat.push(...b.mat.slice(0, n * 4)); a.mot.push(...b.mot.slice(0, n)); a.idx.push(...b.idx.slice(0, nb)); }

function affaires(): Jeu {
  const ba = vide(), ca = vide(), ec = vide();
  // le ballon du Cratère : deux bouches de volcan en anneaux, une chaîne de montagnes autour de l'équateur, six éclats
  ajoute(ba, boule(0.148, 40, 26), { c: "#f6f2e6", r: 0.3, p: "email", u: 0 }); const sphere = (a: number, h: number, r = 0.149): V3 => { const c = Math.sqrt(Math.max(0, 1 - h * h)); return [Math.cos(a) * c * r, h * r, Math.sin(a) * c * r]; };
  for (const q of [1, -1]) { for (const [h, e, c] of [[0.9, 0.0075, "#ff6a22"], [0.74, 0.0062, "#141a3c"]] as const) ajoute(ba, tuyau(Array.from({ length: 33 }, (_, i) => sphere((i / 32) * Math.PI * 2, h * q, 0.1465)), e, 64, 6), { c, r: 0.4, p: "email", u: 0 }); ajoute(ba, tour([[0, 0.1525], [0.016, 0.152], [0.032, 0.1475], [0.034, 0.143]], 22, 0), { c: "#141a3c", r: 0.4, p: "email", u: 0 }, pose([0, 0, 0], [q > 0 ? 0 : Math.PI, 0, 0])); }
  ajoute(ba, tuyau(Array.from({ length: 49 }, (_, i) => sphere((i / 48) * Math.PI * 2, 0.3 * Math.asin(Math.sin((i / 48) * Math.PI * 12)) * 0.64, 0.1455)), 0.0085, 144, 6), { c: "#b93d17", r: 0.4, p: "email", u: 0 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.262, [x, y, z] = sphere(a + (i % 2 ? Math.PI / 6 : 0), i % 2 ? 0.44 : -0.44, 0.1455), m2 = new Matrix4().lookAt(new Vector3(x, y, z), new Vector3(), new Vector3(0, 1, 0)).setPosition(x, y, z); ajoute(ba, plaque([[0, 0.022], [0.016, 0], [0, -0.022], [-0.016, 0]], 0.006, 0.002), { c: "#141a3c", r: 0.4, p: "email", u: 0 }, m2); }
  // la cage : 4,6 mètres sur 2,15 ; poteaux citron, arrière d'acier
  const L = 2.3, H = 2.15, P = -1.05; for (const s of [-1, 1]) { ajoute(ca, tuyau([[s * L, 0, 0], [s * L, 0.7, 0], [s * L, 1.4, 0], [s * L, H, 0]], 0.062, 6, 14), citron); for (const y of [0.12, 0.46]) ajoute(ca, rond(0.067, 0.1, 14, 0), noir, pose([s * L, y, 0])); ajoute(ca, tuyau([[s * L, H, 0], [s * L, H - 0.05, P * 0.5], [s * L, H * 0.55, P * 0.92], [s * L, 0.03, P]], 0.026, 16, 8), acier); ajoute(ca, tuyau([[s * L, 0.03, 0], [s * L, 0.03, P / 2], [s * L, 0.03, P]], 0.026, 4, 8), acier); ajoute(ca, boite(0.34, 0.13, 0.5, 0.03, 1), gomme, pose([s * L, 0.065, P * 0.92])); }
  ajoute(ca, tuyau([[-L - 0.06, H, 0], [0, H, 0], [L + 0.06, H, 0]], 0.062, 6, 14), citron); for (const x of [-1.1, 1.1]) ajoute(ca, pose2(0.067), noir, pose([x, H, 0], [0, 0, Math.PI / 2])); ajoute(ca, tuyau([[-L, 0.03, P], [0, 0.03, P], [L, 0.03, P]], 0.026, 4, 8), acier);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ajoute(ec, plaque([[Math.cos(a) * 0.03, Math.sin(a) * 0.05], [-0.03, 0.01], [0.01, -0.04]], 0.02, 0.003), { c: i % 2 ? "#37333d" : "#5a3a30", r: 0.8, p: "mat", u: 0 }, pose([0, 0, 0], [a, a * 2, 0])); }
  return { ballon: { m: ba, avec: [] }, cage: { m: ca, avec: [] }, eclat: { m: ec, avec: [] } };
}
const pose2 = (r: number) => rond(r, 0.1, 14, 0);
export const joueurs = (): Jeu => ({ ...visage(), ...coiffures(), ...corps(), ...affaires() });
