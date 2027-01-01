/** Les joueurs du Cratère, le ballon et la cage. Corps d'athlètes, chasubles numérotées, yeux de la couleur du camp. */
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
/** Quatre regards : en lame, mi-clos, perçant, rond. Négatif dans l'œil. */
const regard = (k: number): Champ => (x0, y0) => { const x = Math.abs(x0) - 0.057, y = y0 + 0.006, p = [0.34, 0.06, 0.5, 0.18][k]!, haut = [0.0165, 0.0095, 0.014, 0.021][k]!, l = 0.035, t = x / l, yy = y - x * p; return Math.max(Math.abs(x) - l, yy - haut * (1 - t * t * 0.75), -yy - 0.0125 * (1 - t * t)); };
function visage(): Jeu {
  const t = vide(); ajoute(t, taille(tete, [-0.18, -0.27, -0.19], [0.18, 0.2, 0.21], 0.0115, 1250), peau);
  const j: Jeu = { tete: { m: t, avec: [] } }, v = (nom: string, l: [Champ, number, V3, V3, number, number, Matiere][]) => { const m = vide(); for (const [f, e, a, b, pas, n, mat] of l) ajoute(m, taille(surVisage(f, e), a, b, pas, n), mat); j[nom] = { m, avec: [] }; };
  const A: V3 = [-0.12, -0.05, 0.03], B: V3 = [0.12, 0.06, 0.19];
  for (const k of [0, 1, 2, 3]) { const f = regard(k), ir: Champ = (x0, y) => Math.hypot(Math.abs(x0) - 0.05, y + 0.001) - 0.0135, pu: Champ = (x0, y) => Math.hypot(Math.abs(x0) - 0.05, y + 0.001) - 0.0062, p = [0.34, 0.06, 0.5, 0.18][k]!, h = [0.033, 0.026, 0.029, 0.037][k]!;
    v(`yeux-${k}`, [[(x, y, z) => f(x, y, z) - 0.0042, 0.0085, A, B, 0.0046, 260, noir], [f, 0.0105, A, B, 0.0042, 240, { ...blanc, c: "#f4efe2", r: 0.3 }], [(x, y, z) => Math.max(ir(x, y, z), f(x, y, z) + 0.0008), 0.0125, A, B, 0.0036, 170, oeil], [(x, y, z) => Math.max(pu(x, y, z), f(x, y, z) + 0.0008), 0.0138, A, B, 0.003, 60, noir],
      // les sourcils descendent vers le nez : on vient pour gagner
      [(x0, y) => { const x = Math.abs(x0) - 0.06, t2 = x / 0.045; return Math.max(Math.abs(t2) * 0.045 - 0.045, Math.abs(y - h - x * (p + 0.12)) - 0.0088 * (1 - 0.45 * Math.max(0, t2))); }, 0.0165, [-0.13, -0.01, 0.02], [0.13, 0.1, 0.19], 0.0052, 150, cheveux]]); }
  v("bouche", [[(x, y) => Math.max(Math.abs(x) - 0.027, Math.abs(y + 0.093 + x * 0.06) - 0.0042), 0.0025, [-0.05, -0.12, 0.04], [0.05, -0.07, 0.16], 0.0045, 70, { c: "#3a1613", r: 0.6, p: "mat", u: 0 }]]);
  { const b: Champ = (x, y) => { const q = Math.abs(x) / 0.041; return Math.max(Math.abs(x) - 0.041, y + 0.071 + 0.006 * q, -(y + 0.123 - 0.03 * q * q)); }; v("crie", [[b, 0.0045, [-0.06, -0.14, 0.03], [0.06, -0.05, 0.17], 0.0045, 150, { c: "#33100f", r: 0.5, p: "mat", u: 0 }], [(x, y, z) => Math.max(b(x, y, z) + 0.002, -(y + 0.086)), 0.0065, [-0.06, -0.14, 0.03], [0.06, -0.05, 0.17], 0.004, 80, blanc], [(x, y, z) => Math.max(b(x, y, z) + 0.003, y + 0.108), 0.006, [-0.06, -0.14, 0.03], [0.06, -0.05, 0.17], 0.004, 50, { c: "#c5483c", r: 0.5, p: "mat", u: 0 }]]); }
  v("marque-1", [[(x, y) => Math.max(Math.min(Math.abs(x - 0.085 - (y + 0.055)), Math.abs(x - 0.085 + (y + 0.055))) - 0.0052, Math.hypot(x - 0.085, y + 0.055) - 0.024), 0.004, [0.04, -0.09, 0.02], [0.13, -0.02, 0.16], 0.0046, 110, blanc]]);
  v("marque-2", [[(x0, y) => { const x = Math.abs(x0); return Math.max(Math.abs(y + 0.052 - (x - 0.08) * 0.35) - 0.0085, Math.abs(x - 0.088) - 0.033); }, 0.004, [-0.14, -0.09, 0], [0.14, -0.02, 0.16], 0.0055, 150, braise]]);
  v("marque-4", [[(x0, y) => Math.max(Math.min(Math.abs(Math.abs(x0) - 0.076), Math.abs(Math.abs(x0) - 0.094)) - 0.0042, Math.abs(y + 0.058) - 0.019), 0.004, [-0.13, -0.09, 0], [0.13, -0.03, 0.16], 0.0046, 130, chasuble]]);
  { const m = vide(); ajoute(m, taille((x, y, z) => Math.max(crane(x, y, z) - 0.0195, Math.abs(y - 0.082 + z * 0.1) - 0.0215), [-0.19, 0.03, -0.2], [0.19, 0.14, 0.2], 0.0085, 620), blanc); ajoute(m, tuyau([[0.05, 0.09, -0.17], [0.09, 0.06, -0.23], [0.1, -0.04, -0.26]], (k) => 0.014 * (1 - 0.6 * k), 8, 6), blanc); ajoute(m, tuyau([[0.05, 0.09, -0.17], [0.05, 0.03, -0.24], [0.03, -0.07, -0.25]], (k) => 0.014 * (1 - 0.6 * k), 8, 6), blanc); j["marque-3"] = { m, avec: [] }; }
  return j;
}
// ───── coiffures : de grandes masses, lisibles de dos ─────
const calotte = (e = 0.02, bas = 0): Champ => (x, y, z) => { const bord = z > 0.02 ? 0.055 + 0.3 * z - Math.abs(x) * 0.12 : -0.03 - bas + 1.1 * Math.min(0, z) * 0.6 + Math.max(0, z) * 3; return Math.max(crane(x, y, z) - e, (bord - y) * 0.75); };
const meche = (p: V3[], r: number[]) => S.meche(p, r), sens = (i: number, n: number, k: number): V3 => { const a = i * 2.399, h = 1 - ((i + 0.5) / n) * k, r = Math.sqrt(Math.max(0, 1 - h * h)); return [Math.cos(a) * r, h, Math.sin(a) * r]; };
function coiffures(): Jeu {
  const j: Jeu = {}, fait = (k: number, f: Champ, min: V3, max: V3, n = 1700, pas = 0.0135) => { const m = vide(); ajoute(m, taille(f, min, max, pas, n), cheveux); j[`cheveux-${k}`] = { m, avec: [] }; };
  // 0 : couronne de flammes, droite sur la tête
  fait(0, S.union(0.02, calotte(0.018), ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2 + 0.2, r = 0.1, c = Math.cos(a), s = Math.sin(a), h = 0.27 + 0.05 * Math.sin(i * 2.7); return meche([[c * r, 0.1, s * r - 0.02], [c * r * 1.35, 0.18, s * r * 1.35 - 0.03], [c * r * 1.3, h, s * r * 1.3 - 0.05]], [0.048, 0.04, 0.005]); }), meche([[0, 0.13, -0.02], [0, 0.22, -0.03], [0.01, 0.33, -0.05]], [0.07, 0.05, 0.006])), [-0.21, -0.16, -0.24], [0.21, 0.37, 0.2]);
  // 1 : longs et lisses, jusqu'aux omoplates
  fait(1, S.union(0.03, calotte(0.024), S.miroir(meche([[0.03, 0.15, 0.1], [0.12, 0.09, 0.1], [0.152, -0.06, 0.055], [0.158, -0.24, 0.03], [0.14, -0.37, 0.02]], [0.03, 0.034, 0.032, 0.03, 0.006])), aplati(meche([[0, 0.08, -0.13], [0, -0.1, -0.19], [0, -0.3, -0.2], [0, -0.46, -0.17]], [0.1, 0.11, 0.1, 0.05]), 1.3, 1, 0.7)), [-0.22, -0.54, -0.25], [0.22, 0.22, 0.2], 1700);
  // 2 : trois nuages
  fait(2, (x, y, z) => S.union(0.03, calotte(0.03), S.boule([0, 0.19, -0.03], [0.15, 0.13, 0.15]), S.miroir(S.boule([0.155, 0.11, -0.05], [0.11, 0.115, 0.13])), S.boule([0, 0.08, -0.17], [0.16, 0.14, 0.09]))(x, y, z) - 0.011 * (bruit(x * 30, y * 30, z * 30) + 0.4 * bruit(x * 60, y * 60, z * 60)), [-0.31, -0.18, -0.31], [0.31, 0.36, 0.2], 2000);
  // 3 : rafale, tout part en arrière
  fait(3, S.union(0.022, calotte(0.02), ...Array.from({ length: 15 }, (_, i) => { const u = sens(i, 15, 1.05); return meche([[u[0] * 0.1, 0.05 + u[1] * 0.1, u[2] * 0.1], [u[0] * 0.17, 0.08 + u[1] * 0.17, u[2] * 0.14 - 0.06], [u[0] * 0.2 + 0.02, 0.1 + u[1] * 0.2, u[2] * 0.14 - 0.2]], [0.055, 0.042, 0.005]); })), [-0.27, -0.16, -0.38], [0.27, 0.34, 0.2], 1900);
  // 4 : haute queue de cheval, en fouet
  fait(4, S.union(0.022, calotte(0.019), S.boule([0, 0.16, -0.13], 0.045), meche([[0, 0.17, -0.14], [0.02, 0.26, -0.22], [0.05, 0.19, -0.33], [0.07, 0.02, -0.36], [0.1, -0.16, -0.31], [0.16, -0.29, -0.33]], [0.035, 0.062, 0.07, 0.062, 0.045, 0.005]), S.miroir(meche([[0.05, 0.13, 0.11], [0.12, 0.06, 0.09], [0.135, -0.06, 0.07]], [0.028, 0.024, 0.005]))), [-0.19, -0.32, -0.43], [0.21, 0.34, 0.2], 1500);
  // 5 : casque aux pointes relevées
  fait(5, S.union(0.026, calotte(0.032), ...Array.from({ length: 12 }, (_, i) => { const a = Math.PI * (1.02 + (i / 11) * 0.96), x = Math.cos(a), z = Math.sin(a); return meche([[x * 0.12, 0.05, z * 0.12], [x * 0.17, -0.08, z * 0.17], [x * 0.235, -0.15 - 0.03 * (i % 2), z * 0.235]], [0.06, 0.048, 0.005]); }), S.miroir(meche([[0.02, 0.16, 0.1], [0.09, 0.1, 0.125], [0.14, 0.0, 0.1], [0.19, -0.09, 0.09]], [0.035, 0.034, 0.03, 0.005]))), [-0.28, -0.24, -0.28], [0.28, 0.24, 0.2], 1700);
  // 6 : boucles serrées, courtes
  fait(6, S.union(0.014, calotte(0.018), ...Array.from({ length: 34 }, (_, i) => { const u = sens(i, 34, 1.28), av = u[2] > 0.5 && u[1] < 0.42; return S.boule([u[0] * 0.148, 0.035 + u[1] * 0.158, (av ? 0.1 : u[2]) * 0.158 - 0.012], av ? 0.01 : 0.041); })), [-0.22, -0.19, -0.22], [0.22, 0.25, 0.21], 2000, 0.0125);
  // 7 : carré sculpté, frange au cordeau
  fait(7, S.union(0.014, coupe(S.boite([0, 0.03, -0.02], [0.17, 0.175, 0.175], 0.075), (x, y, z) => Math.max(0, 0) + (z > 0.06 && Math.abs(x) < 0.118 ? 0.058 - y : -0.17 - y)), calotte(0.026)), [-0.2, -0.2, -0.22], [0.2, 0.23, 0.19], 1300, 0.0125);
  return j;
}
// ───── corps : bassin à l'origine du torse, épaules à 0,43, cou à 0,55 ─────
const CHIFFRES = ["abcdef", "bcz", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
function corps(): Jeu {
  const tr = vide(), br = vide(), av = vide(), ga = vide(), cu = vide(), ti = vide(), j: Jeu = {};
  const buste: Champ = S.union(0.06, aplati(S.meche([[0, 0.02, 0], [0, 0.16, 0.004], [0, 0.33, 0]], [0.142, 0.132, 0.185]), 1, 1, 0.66), S.miroir(S.cone([0.05, 0.345, 0.03], [0.15, 0.37, 0.0], 0.085, 0.07)), S.miroir(S.cone([0.045, 0.3, -0.05], [0.12, 0.36, -0.045], 0.075, 0.07)));
  const cou: Champ = S.union(0.05, S.cone([0, 0.42, -0.012], [0, 0.56, -0.01], 0.085, 0.062), S.cone([-0.15, 0.405, -0.01], [0.15, 0.405, -0.01], 0.045, 0.045), S.miroir(S.cone([0.04, 0.46, -0.03], [0.16, 0.405, -0.02], 0.045, 0.035)));
  ajoute(tr, taille(S.union(0.03, cou, coupe(buste, (_x, y) => 0.3 - y)), [-0.26, 0.26, -0.17], [0.26, 0.6, 0.17], 0.0145, 620), peau);
  // la chasuble : large, échancrée aux bras, elle flotte sur le short
  const robe: Champ = (x, y, z) => { const pli = 0.0045 * Math.sin(Math.atan2(x, z) * 9 + y * 14) * Math.max(0, 1 - y / 0.3); return Math.max(buste(x, y, z) - 0.016 - 0.02 * Math.max(0, 1 - y / 0.22) - pli, y - 0.452 + 0.16 * Math.exp(-((x / 0.075) ** 2)) * (z > 0 ? 0.75 : 0.3) + 0.0, 0.035 - 0.012 * Math.cos(x * 9) - y, 0.088 - Math.hypot(Math.abs(x) - 0.262, (y - 0.385) * 0.72)); };
  ajoute(tr, taille(robe, [-0.28, -0.02, -0.2], [0.28, 0.5, 0.2], 0.0135, 1500), chasuble);
  ajoute(tr, taille(coupe(S.union(0.03, aplati(S.cone([0, -0.07, 0], [0, 0.06, 0], 0.175, 0.15), 1, 1, 0.74)), (_x, y) => Math.max(y - 0.075, -0.13 - y)), [-0.22, -0.16, -0.17], [0.22, 0.1, 0.17], 0.016, 420), short);
  for (const z of [-1, 1]) ajoute(tr, boite(0.3, 0.02, 0.006, 0.002, 1), noir, pose([0, 0.085, z * 0.139]));
  // les numéros, devant et derrière : au milieu, à gauche, à droite
  const seg: Record<string, [number, number, number, number]> = { a: [0, 0.088, 0.112, 0.03], g: [0, 0, 0.1, 0.028], d: [0, -0.088, 0.112, 0.03], f: [-0.043, 0.044, 0.032, 0.115], b: [0.043, 0.044, 0.032, 0.115], e: [-0.043, -0.044, 0.032, 0.115], c: [0.043, -0.044, 0.032, 0.115], z: [0, 0.082, 0.05, 0.03] };
  for (let n = 0; n < 10; n++) for (const [p, dx, e] of [["c", 0, 1.06], ["g", -0.067, 0.96], ["d", 0.067, 0.96]] as const) { const m = vide(); for (const k of CHIFFRES[n]!) { const [x1, y, w, h] = seg[k]!, x = n === 1 ? (k === "z" ? -0.02 : 0.012) : x1; for (const s of [-1, 1]) { const X = (dx + x * e) * -s, Y = 0.262 + y * e, xx = X; // posé contre le tissu, pas dedans
            let zz = 0.22; while (zz > 0 && robe(xx, Y, zz * -s) > 0.001) zz -= 0.002; ajoute(m, boite(w * e, h * e, 0.016, 0.0044, 1), noir, pose([X, Y, zz * -s])); } } j[`n-${n}-${p}`] = { m, avec: [] }; }
  // bras nus : deltoïde, biceps, avant-bras ; poignet éponge
  ajoute(br, taille(S.union(0.03, S.boule([0, -0.012, 0], [0.072, 0.078, 0.074]), S.cone([0, -0.05, 0], [0, -0.29, 0], 0.053, 0.043), S.boule([0, -0.14, 0.014], [0.05, 0.075, 0.052]), S.boule([0, -0.16, -0.016], [0.046, 0.08, 0.046])), [-0.1, -0.36, -0.1], [0.1, 0.1, 0.1], 0.0135, 420), peau);
  const avant: Champ = S.union(0.02, S.cone([0, 0, 0], [0, -0.25, 0], 0.043, 0.029), S.boule([0, -0.075, 0.004], [0.05, 0.08, 0.05])); ajoute(av, taille(avant, [-0.08, -0.31, -0.08], [0.08, 0.06, 0.08], 0.0125, 300), peau); ajoute(av, taille(coupe((x, y, z) => avant(x, y, z) - 0.011, (_x, y) => Math.abs(y + 0.215) - 0.026), [-0.07, -0.26, -0.07], [0.07, -0.17, 0.07], 0.009, 200), blanc);
  const doigts = (ouvre: number, k: number, pouce: number): Champ => S.union(0.01, S.boite([0.002, -0.3, 0], [0.021 * k, 0.04 * k, 0.042 * k], 0.019 * k), S.cone([0, -0.25, 0], [0, -0.285, 0], 0.028, 0.03 * k), ...[0, 1, 2, 3].map((i) => { const z = (0.032 - i * 0.0215) * k, e = (0.5 - i / 3) * ouvre; return ouvre ? S.meche([[0, -0.335 * 1, z], [-0.006, -0.335 - 0.032 * k, z + e * 0.022], [-0.016, -0.335 - 0.06 * k, z + e * 0.04]], [0.0135 * k, 0.0125 * k, 0.0105 * k]) : S.meche([[0.014, -0.335, z], [-0.016, -0.352, z], [-0.038, -0.328, z], [-0.028, -0.302, z]], [0.0135, 0.0138, 0.0132, 0.011]); }), S.meche([[0, -0.275, 0.034 * k], [-0.012 - 0.01 * (1 - ouvre), -0.3, 0.055 * k + pouce * 0.012], [-0.026, -0.326, (0.05 + pouce * 0.03) * k]], [0.0165 * k, 0.0145 * k, 0.0115 * k]));
  ajoute(av, taille(doigts(0, 1, 0), [-0.07, -0.38, -0.07], [0.06, -0.23, 0.09], 0.0078, 760), peau);
  // gants : de grandes mains ouvertes, orange, paume claire
  joue(ga, av, 500); ajoute(ga, taille(doigts(1, 1.55, 1), [-0.09, -0.47, -0.11], [0.07, -0.23, 0.14], 0.0098, 980), braise); ajoute(ga, taille(S.boite([-0.034, -0.318, 0], [0.008, 0.045, 0.045], 0.008), [-0.06, -0.38, -0.07], [0, -0.25, 0.07], 0.01, 120), blanc);
  ajoute(ga, taille(coupe((x, y, z) => avant(x, y, z) - 0.02, (_x, y) => Math.abs(y + 0.222) - 0.034), [-0.08, -0.27, -0.08], [0.08, -0.17, 0.08], 0.0095, 220), { ...gomme, c: "#1c2246" });
  // cuisse : muscle, et la jambe du short par-dessus
  const cuisse: Champ = S.union(0.03, S.cone([0, 0, 0], [0, -0.43, 0], 0.088, 0.055), S.boule([0, -0.17, 0.02], [0.084, 0.15, 0.085])); ajoute(cu, taille(cuisse, [-0.12, -0.51, -0.13], [0.12, 0.1, 0.13], 0.0165, 380), peau);
  ajoute(cu, taille(coupe((x, y, z) => S.cone([0, 0.0, 0], [0, -0.23, 0], 0.099, 0.118)(x, y, z) - 0.004 * Math.sin(Math.atan2(x, z) * 7), (_x, y) => Math.max(y - 0.07, -0.225 - y)), [-0.15, -0.25, -0.15], [0.15, 0.1, 0.15], 0.0165, 420), short);
  for (const s of [-1, 1]) ajoute(cu, boite(0.006, 0.2, 0.026, 0.002, 1), blanc, pose([s * 0.109, -0.115, 0], [0, 0, s * 0.082]));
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
  // le ballon : trois couloirs peints qui se croisent, et six ronds orange
  ajoute(ba, boule(0.148, 36, 24), { c: "#f4f1e8", r: 0.3, p: "email", u: 0 }); for (const r of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 2, 0]] as V3[]) for (const d of [-0.026, 0.026]) ajoute(ba, tore(Math.sqrt(0.1485 ** 2 - d * d), 0.0052, 44, 6), { c: "#141a3c", r: 0.4, p: "email", u: 0 }, pose([0, 0, 0], r).multiply(pose([0, 0, d])));
  for (const r of [[0, 0, 0], [Math.PI, 0, 0], [Math.PI / 2, 0, 0], [-Math.PI / 2, 0, 0], [0, 0, Math.PI / 2], [0, 0, -Math.PI / 2]] as V3[]) ajoute(ba, tour([[0, 0.1525], [0.02, 0.151], [0.036, 0.1455], [0.036, 0.14]], 18, 0), { c: "#ff6a22", r: 0.35, p: "email", u: 0 }, pose([0, 0, 0], r));
  // la cage : 4,6 mètres sur 2,15 ; poteaux citron, arrière d'acier
  const L = 2.3, H = 2.15, P = -1.05; for (const s of [-1, 1]) { ajoute(ca, tuyau([[s * L, 0, 0], [s * L, 0.7, 0], [s * L, 1.4, 0], [s * L, H, 0]], 0.062, 6, 14), citron); for (const y of [0.12, 0.46]) ajoute(ca, rond(0.067, 0.1, 14, 0), noir, pose([s * L, y, 0])); ajoute(ca, tuyau([[s * L, H, 0], [s * L, H - 0.05, P * 0.5], [s * L, H * 0.55, P * 0.92], [s * L, 0.03, P]], 0.026, 16, 8), acier); ajoute(ca, tuyau([[s * L, 0.03, 0], [s * L, 0.03, P / 2], [s * L, 0.03, P]], 0.026, 4, 8), acier); ajoute(ca, boite(0.34, 0.13, 0.5, 0.03, 1), gomme, pose([s * L, 0.065, P * 0.92])); }
  ajoute(ca, tuyau([[-L - 0.06, H, 0], [0, H, 0], [L + 0.06, H, 0]], 0.062, 6, 14), citron); for (const x of [-1.1, 1.1]) ajoute(ca, pose2(0.067), noir, pose([x, H, 0], [0, 0, Math.PI / 2])); ajoute(ca, tuyau([[-L, 0.03, P], [0, 0.03, P], [L, 0.03, P]], 0.026, 4, 8), acier);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ajoute(ec, plaque([[Math.cos(a) * 0.03, Math.sin(a) * 0.05], [-0.03, 0.01], [0.01, -0.04]], 0.02, 0.003), { c: i % 2 ? "#37333d" : "#5a3a30", r: 0.8, p: "mat", u: 0 }, pose([0, 0, 0], [a, a * 2, 0])); }
  return { ballon: { m: ba, avec: [] }, cage: { m: ca, avec: [] }, eclat: { m: ec, avec: [] } };
}
const pose2 = (r: number) => rond(r, 0.1, 14, 0);
export const joueurs = (): Jeu => ({ ...visage(), ...coiffures(), ...corps(), ...affaires() });
