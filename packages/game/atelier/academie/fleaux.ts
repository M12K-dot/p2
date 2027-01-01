/**
 * Les fléaux, sculptés d'après leurs dessins : des masses sombres, comme de l'encre prise en gelée, suspendues devant
 * l'ouverture. Leurs courbes de niveau ne sont pas sculptées, la matière du jeu les trace (`../../src/academie-3d/encre.ts`).
 * Mètres ; l'origine est au centre du dais, le corps flotte vers 3 m.
 */
import { ajoute, allege, boite, bruit, pose, sculpte, sdf as S, vide, type Champ, type Matiere, type V3 } from "../maille";
import type { Jeu } from "../paquet";

const PEAU: Matiere = { c: "#23102c", r: 0.34, p: "mat", u: 0 }, GRIFFE: Matiere = { c: "#d9c9a8", r: 0.4, p: "mat", u: 0 }, NOIR: Matiere = { c: "#08030c", r: 0.9, p: "caoutchouc", u: 0 }, VIF: Matiere = { c: "#ff7ac0", r: 0.4, e: 0.28, p: "lueur", u: 0 };
type Oeil = { p: V3; r: number; /** Paupière : 0 ouverte, 1 fermée. */ lourd: number };
/** Ce que la scène doit savoir en plus des pièces. */
export type Corps = { yeux: Oeil[]; coeur: V3; /** Ce qui pend ou s'agite : pièces et force du balancement. */ souple: Record<string, number> };
const taille = (f: Champ, min: V3, max: V3, pas: number, n: number) => allege(sculpte(f, min, max, pas), n, f);
const grain = (f: Champ, k = 0.03, e = 1.9): Champ => (x, y, z) => f(x, y, z) - k * bruit(x * e, y * e, z * e) - k * 0.4 * bruit(x * e * 2.3, y * e * 2.3, z * e * 2.3);
/** Des lambeaux qui descendent du corps vers le dais et s'y perdent. */
const lambeaux = (n: number, r: number, y0: number, y1: number, g: number, e = 0.24): Champ[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + g, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.75, t = Math.sin(i * 2.7 + g) * 0.16, b = y1 + (0.5 + 0.5 * Math.sin(i * 4.1)) * 0.5; return S.meche([[x, y0, z], [x * 1.15 + t, (y0 * 2 + b) / 3, z * 1.1], [x * 0.9 - t, (y0 + b * 2) / 3, z * 1.05], [x * 0.75 + t * 0.6, b, z * 0.8]], [e, e * 0.72, e * 0.42, 0.018]); });
const creux = (...o: Oeil[]): Champ[] => o.map((q) => S.boule([q.p[0], q.p[1], q.p[2] + q.r * 0.15], q.r * 1.06));
type Fleau = () => { jeu: Jeu; plus: { corps: Corps } };
const jeu = (o: Record<string, { g: [Parameters<typeof ajoute>[1], Matiere, ReturnType<typeof pose>?][]; pivot: V3 }>): Jeu => Object.fromEntries(Object.entries(o).map(([k, { g, pivot }]) => { const m = vide(); for (const [a, b, c] of g) ajoute(m, a, b, c); return [k, { m, pivot }]; }));
/** Une main à trois doigts, paume ouverte, au bout d'un bras. */
const main = (p: V3, s: number, k = 1): Champ[] => [S.boule(p, [0.19 * k, 0.2 * k, 0.15 * k]), ...[-1, 0, 1].map((i) => S.meche([[p[0] + i * 0.09 * k, p[1] - 0.1 * k, p[2]], [p[0] + i * 0.2 * k + s * 0.02, p[1] - 0.34 * k, p[2] + 0.1 * k], [p[0] + i * 0.2 * k, p[1] - 0.6 * k, p[2] + 0.22 * k]], [0.085 * k, 0.062 * k, 0.02]))];

/** La bosse : un dos immense, trois yeux de tailles différentes, une bouche cousue. */
const bosse: Fleau = () => {
  const yeux: Oeil[] = [{ p: [-0.38, 2.98, 0.72], r: 0.2, lourd: 0.32 }, { p: [0.17, 3.14, 0.8], r: 0.285, lourd: 0.12 }, { p: [0.64, 2.8, 0.62], r: 0.135, lourd: 0.25 }];
  const corps = S.moins(0.04, grain(S.union(0.42, S.boule([0, 3.35, -0.22], [1.08, 1.02, 0.88]), S.boule([0.05, 2.9, 0.22], [0.86, 0.72, 0.68]), S.boule([0, 2.3, 0], [0.66, 0.62, 0.5]), ...lambeaux(7, 0.48, 2.2, 0.5, 0.3, 0.27))), ...creux(...yeux), S.meche([[-0.48, 2.5, 0.84], [-0.1, 2.38, 0.93], [0.36, 2.46, 0.88], [0.56, 2.56, 0.76]], [0.03, 0.05, 0.05, 0.03]));
  const bras = (s: number) => grain(S.union(0.2, S.meche([[s * 0.92, 3.15, -0.05], [s * 1.42, 2.72, 0.12], [s * 1.5, 1.95, 0.36], [s * 1.28, 1.42, 0.62]], [0.38, 0.27, 0.19, 0.15]), ...main([s * 1.26, 1.28, 0.66], s)), 0.02);
  const fils = [-0.4, -0.2, 0, 0.2, 0.4].map((x): [Parameters<typeof ajoute>[1], Matiere, ReturnType<typeof pose>] => [boite(0.032, 0.24, 0.05, 0.012, 1), VIF, pose([x + 0.02, 2.43 + x * x * 0.45 - (0.4 - Math.abs(x)) * 0.05, 0.93 - x * x * 0.5], [-0.25, x * 0.5, x * 0.35])]);
  return { jeu: jeu({ corps: { g: [[taille(corps, [-1.35, 0.35, -1.25], [1.35, 4.55, 1.25], 0.062, 5000), PEAU], ...fils], pivot: [0, 3, 0] }, ...Object.fromEntries([-1, 1].map((s) => [s < 0 ? "bras-g" : "bras-d", { g: [[taille(bras(s), s < 0 ? [-1.95, 0.5, -0.55] : [0.5, 0.5, -0.55], s < 0 ? [-0.5, 3.65, 1.15] : [1.95, 3.65, 1.15], 0.05, 1700), PEAU]], pivot: [s * 0.95, 3.1, 0] as V3 }])) } as never), plus: { corps: { yeux, coeur: [0, 2.95, 0.7], souple: { "bras-g": 1, "bras-d": 1 } } } };
};
/** L'échasse : une tête ronde tout en haut de pattes sans fin, un seul grand œil. */
const echasse: Fleau = () => {
  const yeux: Oeil[] = [{ p: [0, 3.52, 0.56], r: 0.4, lourd: 0.06 }, { p: [-0.52, 3.05, 0.46], r: 0.12, lourd: 0.3 }, { p: [0.52, 3.05, 0.46], r: 0.12, lourd: 0.3 }];
  const corps = S.moins(0.04, grain(S.union(0.3, S.boule([0, 3.45, -0.05], [0.82, 0.86, 0.74]), S.boule([0, 2.72, 0], [0.4, 0.42, 0.36]), S.meche([[0, 4.1, -0.1], [0.14, 4.55, -0.16], [0.02, 4.86, -0.02]], [0.24, 0.1, 0.02]), S.miroir(S.meche([[0.4, 3.95, -0.1], [0.62, 4.36, -0.18], [0.6, 4.62, -0.06]], [0.18, 0.08, 0.018]))), 0.02), ...creux(...yeux), S.meche([[-0.2, 2.9, 0.62], [0, 2.84, 0.68], [0.2, 2.9, 0.62]], [0.02, 0.035, 0.02]));
  const patte = (a: number, i: number): Champ => { const c = Math.cos(a), s = Math.sin(a), g = 0.12 * Math.sin(i * 2.2); return S.meche([[c * 0.2, 2.68, s * 0.18], [c * 0.95, 2.95 + g, s * 0.8], [c * 1.28, 2.05, s * 1.05], [c * 1.1 + g, 1.1, s * 0.95], [c * 1.36, 0.4, s * 1.15]], [0.2, 0.125, 0.1, 0.07, 0.022]); };
  const angles = [-0.35, 0.95, Math.PI - 0.95, Math.PI + 0.35, -Math.PI / 2];
  return { jeu: jeu({ corps: { g: [[taille(corps, [-1.05, 2.15, -1], [1.05, 5, 1.05], 0.05, 4600), PEAU]], pivot: [0, 3.2, 0] }, ...Object.fromEntries(angles.map((a, i) => [`patte-${i}`, { g: [[taille(grain(patte(a, i), 0.012), [-1.7, 0.3, -1.45], [1.7, 3.3, 1.45], 0.055, 1000), PEAU]], pivot: [Math.cos(a) * 0.2, 2.68, Math.sin(a) * 0.18] as V3 }])) } as never), plus: { corps: { yeux, coeur: [0, 3.4, 0.5], souple: Object.fromEntries(angles.map((_, i) => [`patte-${i}`, 0.5])) } } };
};
/** La gueule : rien qu'une bouche, large comme une porte. */
const gueule: Fleau = () => {
  const yeux: Oeil[] = [{ p: [-0.62, 3.86, 0.52], r: 0.19, lourd: 0.3 }, { p: [0, 4.08, 0.5], r: 0.15, lourd: 0.1 }, { p: [0.62, 3.86, 0.52], r: 0.19, lourd: 0.3 }], bouche: Champ = S.boule([0, 2.92, 0.78], [0.98, 0.62, 0.95]);
  const masse = S.union(0.45, S.boule([0, 3.15, -0.15], [1.32, 1.08, 0.92]), S.boule([0, 3.72, 0], [0.9, 0.5, 0.62])), haut = S.moins(0.05, grain(S.union(0.3, masse, S.miroir(S.meche([[0.9, 3.9, -0.2], [1.3, 4.3, -0.3], [1.34, 4.72, -0.15]], [0.26, 0.13, 0.02])), ...lambeaux(8, 0.62, 2.3, 0.5, 0, 0.24))), bouche, ...creux(...yeux));
  const machoire = grain(S.moins(0.05, S.union(0.25, S.boule([0, 2.5, 0.28], [1.06, 0.42, 0.74])), S.boule([0, 2.98, 0.62], [0.9, 0.56, 0.86])), 0.02), dent = (x: number, h: number): Champ => { const z = 0.28 + Math.sqrt(Math.max(0, 1 - (x / 1.02) ** 2)) * 0.52; return S.cone([x, 0, z], [x * 0.97, h * 0.62, z + 0.02], 0.1, 0.055); };
  const dents = (y: number, h: number, xs: number[]): Champ => { const l = xs.map((x) => dent(x, h)); return (a, b, c) => { let m = 9; for (const f of l) m = Math.min(m, f(a, b - y, c)); return m; }; };
  return { jeu: jeu({ corps: { g: [[taille(haut, [-1.65, 0.35, -1.25], [1.65, 4.9, 1.1], 0.062, 5000), PEAU], [taille((x, y, z) => Math.max(bouche(x, y, z) - 0.02, -(bouche(x, y, z) + 0.03), masse(x, y, z) + 0.05), [-1.1, 2.2, -0.3], [1.1, 3.65, 0.8], 0.075, 900), NOIR], [taille(dents(3.44, -0.36, [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78]), [-1, 2.9, 0.3], [1, 3.6, 0.95], 0.032, 1100), GRIFFE]], pivot: [0, 3, 0] }, machoire: { g: [[taille(machoire, [-1.25, 1.95, -0.6], [1.25, 3, 1.15], 0.055, 1700), PEAU], [taille(dents(2.56, 0.32, [-0.65, -0.39, -0.13, 0.13, 0.39, 0.65]), [-0.9, 2.4, 0.3], [0.9, 3, 0.95], 0.032, 900), GRIFFE]], pivot: [0, 2.75, -0.35] } }), plus: { corps: { yeux, coeur: [0, 3.2, 0.7], souple: {} } } };
};
/** La nuée : un cœur à deux yeux, et des morceaux de lui-même qui tournent autour. */
const nuee: Fleau = () => {
  const yeux: Oeil[] = [{ p: [-0.27, 3.28, 0.6], r: 0.2, lourd: 0.25 }, { p: [0.3, 3.34, 0.58], r: 0.25, lourd: 0.1 }];
  const corps = S.moins(0.04, grain(S.union(0.3, S.boule([0, 3.2, 0], [0.84, 0.78, 0.7]), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, r = 0.74 + 0.1 * Math.sin(i * 3.3); return S.boule([Math.cos(a) * r, 3.2 + Math.sin(a) * r * 0.9, -0.12 + 0.16 * Math.sin(i * 1.7)], 0.26 + 0.07 * Math.sin(i * 2.1)); }), ...lambeaux(5, 0.34, 2.6, 0.7, 0.6, 0.2)), 0.05, 2.6), ...creux(...yeux), S.meche([[-0.34, 2.84, 0.66], [-0.17, 2.94, 0.7], [0, 2.82, 0.72], [0.17, 2.94, 0.7], [0.36, 2.86, 0.66]], [0.03, 0.035, 0.035, 0.035, 0.03]));
  const eclat = (k: number): Champ => grain(S.union(0.1, S.boule([0, 0, 0], [0.24, 0.19, 0.2]), S.boule([0.12, 0.08, 0], 0.12)), 0.05, 4 + k);
  return { jeu: { ...jeu({ corps: { g: [[taille(corps, [-1.35, 0.5, -1], [1.35, 4.5, 1.05], 0.055, 6000), PEAU]], pivot: [0, 3.2, 0] }, eclat: { g: [[taille(eclat(0), [-0.38, -0.34, -0.34], [0.38, 0.34, 0.34], 0.045, 380), PEAU]], pivot: [0, 0, 0] } }) }, plus: { corps: { yeux, coeur: [0, 3.2, 0.6], souple: {} } } };
};
export const FLEAUX: Record<string, Fleau> = { bosse, echasse, gueule, nuee };
