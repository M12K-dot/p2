/** La salle du damier : pierre claire, velours et vitraux, en plein jour. Le plateau est à l'origine, la cour derrière lui, l'élève devant. */
import * as THREE from "three";
import { ajoute, boite, boule, pan, plaque, pose, rond, tore, tour, tuyau, vide, type Maille, type Matiere, type V3 } from "../maille";
import { ampoule, eclaire, lampeDuJeu, spot, type PlanLampe } from "../lumiere";
import type { Jeu } from "../paquet";
import { OR, R, couronne, drape, email, lueur, peinte, pierre, pion, velours } from "./commun";

export const SALLE = { x: 5.6, dos: -5.4, face: 7, h: 7.6 } as const;
/** Le soleil entre par la grande rose, derrière l'élève, à gauche : le jeu y pose ses vitraux. */
export const SOLEIL: PlanLampe = { p: [-4.6, 9.6, 7.4], vers: [0, 0.35, -0.55], c: [1, 0.93, 0.8], force: 620, angle: 0.4, doux: 0.1 };
const arc = (l: number, h: number, n = 14): [number, number][] => [[-l, 0], [l, 0], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (i / n) * Math.PI; return [Math.cos(a) * l, h - l + Math.sin(a) * l]; })];
/** Un vitrail en arc : quartiers de verre, plombs, encadrement de pierre. Posé dans le plan XY de `at`. */
function vitrail(o: Maille, at: THREE.Matrix4, l: number, h: number, verres: string[], e = 0.34) {
  const t = (g: THREE.BufferGeometry, m: Matiere, q = new THREE.Matrix4()) => ajoute(o, g, m, at.clone().multiply(q)), plomb: Matiere = { c: "#3a2a3e", r: 0.6, m: 0.4, p: "acier", u: 0 }, nx = 4, ny = Math.round(h / (l * 0.62)), pas = h / ny;
  const dedans = (x: number, y: number) => Math.abs(x) <= l && (y <= h - l || Math.hypot(x, y - (h - l)) <= l), bord = (x: number, y: number): [number, number] => { if (y <= h - l) return [Math.max(-l, Math.min(l, x)), y]; const d = Math.hypot(x, y - h + l); return d <= l ? [x, y] : [(x / d) * l, h - l + ((y - h + l) / d) * l]; };
  // des losanges de verre, chacun sa couleur
  for (let j = -1; j < ny * 2 + 1; j++) for (let i = -1; i <= nx; i++) { const cx = -l + ((i + (j % 2 ? 0.5 : 0) + 0.5) * 2 * l) / nx, cy = (j * pas) / 2, q = ([[0, -pas / 2], [l / nx, 0], [0, pas / 2], [-l / nx, 0]] as const).map(([a, b]) => bord(cx + a, Math.max(0, cy + b))); if (!q.some(([x, y]) => dedans(x * 0.99, y * 0.995)) || !dedans(...bord(cx, Math.max(0, cy)))) continue; const k = Math.abs((i * 2 + (j % 2 ? 1 : 0) - nx + 1)) + Math.abs(j - ny), g = new THREE.BufferGeometry(), z = 0; g.setAttribute("position", new THREE.Float32BufferAttribute(q.flatMap(([x, y]) => [x, y, z]), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); t(g, lueur(verres[Math.floor(k / 2) % verres.length]!, e)); }
  for (let j = -ny * 2; j <= ny * 2; j++) for (const s of [-1, 1]) { const P: V3[] = []; for (let k = 0; k <= 24; k++) { const x = -l + (2 * l * k) / 24, y = (j * pas) / 2 + pas / 2 + s * ((x / (l / nx)) * pas) / 2; if (dedans(x, y) && y >= 0) P.push([x, y, 0.012]); } if (P.length > 2) t(tuyau([P[0]!, P.at(-1)!], 0.014, 1, 4), plomb); }
  const A = arc(l, h, 20).slice(1), cadre = (r: number, z: number, d: number, m: Matiere) => t(tuyau([...A.map(([x, y]): V3 => [x * (1 + r / l), y + (y > h - l ? r : 0), z]), [-l - r, 0, z]], d, 36, 6), m); cadre(0.06, 0.05, 0.075, pierre(R.craie)); cadre(0.16, 0.0, 0.05, OR); t(boite(2 * l + 0.5, 0.14, 0.3, 0.04, 3), pierre(R.craie), pose([0, -0.07, 0.08]));
}
/** Écu d'émail : champ parti de deux couleurs, un meuble d'or. */
function ecu(o: Maille, at: THREE.Matrix4, h: number, a: string, b: string, meuble: 0 | 1 | 2) {
  const f = (k: number, d = 1): [number, number][] => { const l: [number, number][] = [[-0.42, 0.5], [0.42, 0.5]]; for (let i = 0; i <= 8; i++) { const t = i / 8; l.push([0.42 * (1 - t ** 2.2), 0.5 - 0.35 - t * 0.68 + 0.0]); } for (let i = 7; i >= 0; i--) { const t = i / 8; l.push([-0.42 * (1 - t ** 2.2), 0.15 - t * 0.68]); } return l.map(([x, y]) => [x * h * k * d, y * h * k]).reverse() as [number, number][]; }, t = (g: THREE.BufferGeometry, m: Matiere, q = new THREE.Matrix4()) => ajoute(o, g, m, at.clone().multiply(q));
  t(plaque(f(1.1), 0.05 * h, 0.012 * h), OR); peinte(o, plaque(f(1), 0.075 * h, 0.01 * h), (x) => email(x < 0 ? a : b, 0.16), at); const z = 0.052 * h;
  if (meuble === 0) couronne(o, at.clone().multiply(pose([0, -0.12 * h, z], [0, 0, 0], [1, 1, 0.35])), 0.2 * h, 0.26 * h, 5, [R.craie]); else if (meuble === 1) t(plaque([[0, -0.3], [0.17, 0], [0, 0.3], [-0.17, 0]].map(([x, y]) => [x! * h, y! * h]), 0.05 * h, 0.012 * h), OR, pose([0, 0.02 * h, z])); else t(pion(0.56 * h, 0.17 * h, 20), OR, pose([0, -0.27 * h, z], [0, 0, 0], [1, 1, 0.4]));
}
/** Bannière de velours : elle tombe d'une tringle d'or, bas en pointe, galon, frange. */
function banniere(o: Maille, at: THREE.Matrix4, l: number, h: number, c: string, galon: string) {
  const nu = 12, nv = 7, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, x = (u - 0.5) * l, bas = h * (1 - 0.16 * Math.abs(u - 0.5) * 2); pos.push(x, -v * bas, Math.sin(u * 15 + v * 1.4) * 0.03 * (0.4 + v) + 0.05 * v); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); peinte(o, g, (x, y) => (Math.abs(x) > l * 0.43 || y < -h * 0.9 + Math.abs(x) * 0.3 ? velours(galon) : velours(c)), at);
  ajoute(o, rond(0.035, l + 0.3, 12, 0.01), OR, at.clone().multiply(pose([0, 0.02, 0.02], [0, 0, Math.PI / 2]))); for (const s of [-1, 1]) ajoute(o, boule(0.065, 10, 7), OR, at.clone().multiply(pose([s * (l / 2 + 0.17), 0.02, 0.02])));
}
/** Un rideau relevé par une embrasse. */
const rideau = (o: Maille, p: V3, l: number, h: number, c: string, n = 9) => { const nu = n * 6, nv = 6, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; pos.push((u - 0.5) * l, h * (1 - v), Math.sin(u * n * Math.PI * 2) * 0.075 * (0.55 + 0.45 * v) + Math.sin(u * n * 3.1 + 1) * 0.03 * v); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); peinte(o, g, (_x, y) => (y < 0.14 ? velours(R.citron) : velours(c)), pose(p)); };

export function salle(): Jeu {
  const sol = vide(), murs = vide(), o = vide(), { x: X, dos: D, face: F, h: H } = SALLE, L = F - D, A = (g: THREE.BufferGeometry, m: Matiere, t = new THREE.Matrix4()) => ajoute(o, g, m, t);
  ajoute(sol, pan([-X, 0, F], [2 * X, 0, 0], [0, 0, -L], 44, 48), { c: R.pierre, r: 0.3 }); sol.mot.fill(11);
  // mur du fond : deux grands vitraux, le dais de velours au milieu
  const clair = pierre(R.craie), moyen = pierre(R.pierre), rosee = pierre("#eec3c2"); ajoute(murs, pan([-X, 0, D], [2 * X, 0, 0], [0, H, 0], 32, 22), clair); for (const s of [-1, 1]) ajoute(murs, s < 0 ? pan([-X, 0, F], [0, 0, -L], [0, H, 0], 28, 16) : pan([X, 0, D], [0, 0, L], [0, H, 0], 28, 16), rosee); ajoute(murs, pan([X, 0, F], [-2 * X, 0, 0], [0, H, 0], 16, 12), moyen); ajoute(murs, pan([-X, H, D], [2 * X, 0, 0], [0, 0, L], 16, 16), pierre("#f2d4dc"));
  for (const s of [-1, 1]) vitrail(o, pose([s * 3.15, 1.35, D + 0.1]), 0.95, 4.3, [R.citron, R.rose, "#18b5b0", "#7a46d6"], 0.3);
  // côtés : arches ouvertes sur le ciel rose, une ville de tours au loin
  for (const s of [-1, 1]) for (const z of [-3.1, -0.2, 2.7]) { const t = pose([s * (X - 0.05), 0.9, z], [0, -s * Math.PI / 2, 0]), c = arc(0.95, 4, 18), g = new THREE.ShapeGeometry(new THREE.Shape(c.map(([x, y]) => new THREE.Vector2(x, y)))); ajoute(o, g, lueur("#ff9fc0", 0.3), t); const q = t.clone().multiply(pose([0, 0, 0.03])); for (const [x, h, l, k] of [[-0.55, 1.7, 0.2, 0], [-0.1, 2.3, 0.24, 1], [0.45, 1.45, 0.3, 2], [0.75, 2.0, 0.13, 0]] as const) { ajoute(o, boite(l * 2, h, 0.02, 0.004, 1), lueur(["#d9679c", "#b65bb0", "#c95b93"][k]!, 0.17), q.clone().multiply(pose([x, h / 2, 0]))); ajoute(o, plaque([[-l * 1.25, 0], [l * 1.25, 0], [0, l * 2.6]], 0.02, 0.003), lueur(["#8b4bc2", "#00a7a5", "#7a46d6"][k]!, 0.16), q.clone().multiply(pose([x, h, 0]))); }
    ajoute(o, tuyau([...c.slice(1).map(([x, y]): V3 => [x * 1.06, y + 0.04, 0.05]), [-1.0, 0, 0.05]], 0.1, 24, 6), clair, t); ajoute(o, boite(2.3, 0.16, 0.34, 0.05, 2), clair, t.clone().multiply(pose([0, -0.06, 0.1]))); }
  // plinthe et corniche crénelée
  for (const [w, x, z, r] of [[2 * X, 0, D + 0.08, 0], [L, -X + 0.08, (F + D) / 2, Math.PI / 2], [L, X - 0.08, (F + D) / 2, Math.PI / 2]] as const) { const t = pose([x, 0, z], [0, r, 0]), q = (g: THREE.BufferGeometry, m: Matiere, p: V3) => ajoute(o, g, m, t.clone().multiply(pose(p))); q(boite(w, 0.5, 0.16, 0.03, 2), pierre("#c9a6c4"), [0, 0.25, 0]); q(boite(w, 0.07, 0.22, 0.025, 2), OR, [0, 0.53, 0]); q(boite(w, 0.16, 0.3, 0.05, 3), clair, [0, 6.1, 0]); for (let i = 0; i < Math.floor(w / 0.72); i++) q(boite(0.4, 0.36, 0.28, 0, 0), clair, [-w / 2 + 0.36 + i * 0.72, 6.36, 0]); }
  // colonnes : des pions géants
  for (const s of [-1, 1]) for (const [x, z] of [[1.78, D + 0.45], [4.55, D + 0.5], [X - 0.55, -1.65], [X - 0.55, 1.25]] as const) { A(pion(4.7, 0.46, 22), clair, pose([s * x, 0, z])); A(tore(0.255, 0.035, 22, 5), OR, pose([s * x, 1.45, z], [Math.PI / 2, 0, 0])); A(tore(0.215, 0.03, 22, 5), email(R.lagune), pose([s * x, 2.5, z], [Math.PI / 2, 0, 0])); }
  // le dais : velours violet, lambrequin, couronne
  rideau(o, [0, 0.05, D + 0.3], 2.9, 5.2, R.violet, 11); A(boite(3.5, 0.24, 0.9, 0.06, 3), email(R.cerise, 0.3), pose([0, 5.3, D + 0.55])); A(boite(3.6, 0.07, 1, 0.03, 2), OR, pose([0, 5.44, D + 0.55])); for (let i = 0; i < 7; i++) { const x = -1.5 + i * 0.5; A(plaque([[-0.25, 0.3], [-0.25, 0], [0, -0.28], [0.25, 0], [0.25, 0.3]].reverse().map(([a, b]) => [a!, b!]), 0.05, 0.015), velours(i % 2 ? R.citron : R.cerise), pose([x, 4.98, D + 1])); A(boule(0.05, 10, 6), OR, pose([x, 4.66, D + 1])); } couronne(o, pose([0, 5.5, D + 0.6]), 0.62, 0.95, 7, [R.rose, R.lagune, R.craie]);
  for (const s of [-1, 1]) { banniere(o, pose([s * 1.78, 4.0, D + 0.98]), 0.62, 1.9, s < 0 ? R.cerise : R.lagon, R.citron); ecu(o, pose([s * 1.78, 3.15, D + 1.1]), 0.5, R.craie, s < 0 ? R.rose : R.lagune, s < 0 ? 2 : 1); }
  for (const s of [-1, 1]) for (const [z, c] of [[-1.65, R.violet], [1.25, R.cerise]] as const) { const t = pose([s * (X - 1.08), 4.1, z], [0, -s * Math.PI / 2, 0]); banniere(o, t, 0.7, 2.1, c, R.citron); ecu(o, t.clone().multiply(pose([0, -0.85, 0.13])), 0.52, R.craie, c === R.violet ? R.lilas : R.mandarine, c === R.violet ? 0 : 2); }
  // tapis qui mène au plateau, et sa bordure
  for (const [y, l, c] of [[0.008, 1.02, R.citron], [0.014, 0.9, R.cerise]] as const) A(boite(l * 2, 0.012, 2.9, 0.004, 1), velours(c), pose([0, y, D + 2.1]));
  void drape; void tour; return { sol: { m: sol }, murs: { m: murs }, objets: { m: o } };
}
const clairDeVitrail = (x: number): Parameters<typeof spot> => [[x, 7.4, SALLE.dos - 3.4], [x * 0.55, 0, SALLE.dos + 3.1], [1, 0.72, 0.86], 210, 0.24, 0.5];
/** Le ciel entre par les arches, les vitraux colorent le dallage, le soleil rebondit partout. */
export const cuitSalle = (j: Jeu) => eclaire(j, [lampeDuJeu(SOLEIL), ...[-3.15, 3.15].map((x) => spot(...clairDeVitrail(x))), ampoule([0, 6.4, 2.6], [1, 0.9, 0.84], 30), ampoule([-3.4, 5.2, -2.6], [1, 0.8, 0.86], 9), ampoule([3.4, 5.2, -2.6], [1, 0.86, 0.8], 9), ...[-1, 1].map((s) => spot([s * 1.0, 0.5, -3.4], [0, 3.4, SALLE.dos], [1, 0.62, 0.85], 9, 0.9, 0.8))], 300, { sol: (x, _y, z) => ((Math.floor(x / 0.9 + 100.5) + Math.floor(z / 0.9 + 100.5)) % 2 ? "#e8b9bf" : "#f3e6cf") }, 6);
export { rond, plaque };
