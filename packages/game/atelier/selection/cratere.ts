/**
 * Le Cratère : un terrain posé au-dessus de la lave. Colonnes de basalte en orgues, coulées, gradins, projecteurs.
 * Mètres ; la ligne de but est à z = -4, le point de tir à z = 2.
 */
import { ajoute, boite, bruit, lisse, pan, pose, rond, tour, vide, type Maille, type Matiere, type V3 } from "../maille";
import { ampoule, eclaire, lampeDuJeu, spot, type PlanLampe } from "../lumiere";
import type { Jeu } from "../paquet";

export const TERRAIN = { x: 7.2, avant: 8.4, fond: -8.2, lac: -1.15 } as const;
export const basalte = (k = 0): Matiere => ({ c: ["#37333d", "#2c2932", "#433d47", "#332c33"][k % 4]!, r: 0.78, p: "mat", u: 0 });
export const metal: Matiere = { c: "#8d949c", r: 0.34, m: 1, p: "acier", u: 0.6 }, nuit: Matiere = { c: "#1c2246", r: 0.45, p: "email", u: 0.8 }, blanc: Matiere = { c: "#f2efe6", r: 0.5, p: "email", u: 0.5 }, caoutchouc: Matiere = { c: "#15131b", r: 0.7, p: "caoutchouc", u: 0.2 };
/** Orgue de basalte : six pans, tête cassée, coupée en hauteur pour que la lueur du bas s'y dégrade. */
export function orgue(m: Maille, x: number, z: number, r: number, bas: number, haut: number, k: number, pas = 1.6) {
  const n = Math.max(2, Math.ceil((haut - bas) / pas)), pr: [number, number][] = []; for (let i = 0; i <= n; i++) pr.push([r, bas + ((haut - bas - 0.08) * i) / n]); pr.push([r * 0.9, haut], [0, haut + 0.04 * r]);
  const g = tour(pr, 6, 0); ajoute(m, lisse(g, 0.45), basalte(k), pose([x, 0, z], [bruit(x, 1, z) * 0.03, bruit(z, 3, x) * 1.5, bruit(x, 5, z) * 0.03]));
}
/** Une coulée : elle sort d'une gueule de roche et tombe dans le lac. */
export const COULEES: { x: number; z: number; l: number; h: number }[] = [{ x: -6.4, z: -19, l: 2.3, h: 10.5 }, { x: 5.2, z: -21, l: 1.5, h: 12.5 }, { x: -17.5, z: -6, l: 2.6, h: 9 }, { x: 18, z: -3, l: 2.2, h: 10 }, { x: 5.8, z: 20, l: 2.5, h: 10.5 }, { x: -5, z: 21.5, l: 1.5, h: 12 }];

export function cratere(): Jeu {
  const sol = vide(), murs = vide(), objets = vide(), lave = vide(), { x: X, avant: A, fond: F, lac } = TERRAIN;
  ajoute(sol, pan([-X, 0, A], [2 * X, 0, 0], [0, 0, F - A], 44, 50), { c: "#9a3c1c", r: 0.4 }); sol.mot.fill(11);
  // la tranche du terrain et ses orgues : le bord n'est jamais droit
  ajoute(murs, boite(2 * X, 1.6, A - F, 0.05, 1, 6), basalte(1), pose([0, -0.82, (A + F) / 2]));
  const bord = (x: number, z: number, i: number) => { const r = 0.46 + 0.1 * bruit(i, 2, 9), h = 0.06 + 0.3 * Math.max(0, bruit(i * 1.7, 4, 1) + 0.25); orgue(murs, x, z, r, -3, h, i, 1.1); };
  for (let i = 0; i <= 18; i++) { const x = -X + (i / 18) * 2 * X; bord(x + 0.1 * bruit(i, 1, 1), F - 0.25 - (i % 2) * 0.42, i); bord(x, A + 0.25 + (i % 2) * 0.42, i + 50); } for (let i = 1; i < 20; i++) { const z = F + (i / 20) * (A - F); bord(-X - 0.25 - (i % 2) * 0.42, z, i + 100); bord(X + 0.25 + (i % 2) * 0.42, z, i + 150); }
  // la paroi : deux rangs d'orgues, ouverts devant chaque coulée
  const pres = (x: number, z: number) => Math.min(...COULEES.map((c) => { const d = Math.hypot(c.x, c.z), ux = c.x / d, uz = c.z / d; return Math.abs(x * uz - z * ux) + (x * ux + z * uz < 0 ? 99 : 0) - c.l / 2; }));
  for (const [R, n, h0, r] of [[20, 62, 6.6, 1.12], [22.4, 60, 11.5, 1.3]] as const) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (R > 21 ? 0.05 : 0), rr = R + bruit(i * 1.3, R, 2) * 0.9, x = Math.cos(a) * rr, z = Math.sin(a) * rr, ouvert = pres(x, z); if (ouvert < r * 0.7) continue; orgue(murs, x, z, r * (0.92 + 0.14 * bruit(i, 8, R)), lac - 0.4, h0 * (1 + 0.42 * bruit(i * 0.55, R, 7) + 0.16 * bruit(i * 2.3, 3, R)) + (ouvert < 2.4 ? 1.2 : 0), i, 1.5);
  }
  // derrière chaque coulée, la paroi se referme
  for (const c of COULEES) { const a = Math.atan2(c.z, c.x), d = Math.hypot(c.x, c.z) + 2.6; for (let k = -3; k <= 3; k++) { const b = a + (k * 1.35) / d; orgue(murs, Math.cos(b) * d, Math.sin(b) * d, 0.98, lac, c.h + 1.2 + 1.6 * bruit(k * 2.1, c.x, 4), k + 7, 3); } }
  // îlots dans le lac, entre le terrain et la paroi
  for (let i = 0; i < 26; i++) { const a = i * 2.399 + 0.6, R = 12.5 + 3.4 * Math.abs(bruit(i, 6, 6)), x = Math.cos(a) * R * 0.95, z = Math.sin(a) * R; if (Math.abs(x) < X + 1.3 && z > F - 1.5 && z < A + 1.5) continue; for (let k = 0; k < 3; k++) orgue(murs, x + bruit(i, k, 1) * 1.1, z + bruit(k, i, 5) * 1.1, 0.5 + 0.12 * k, lac - 0.3, lac + 0.35 + 1.2 * Math.abs(bruit(i, k, 9)), i + k, 0.8); }
  // lave : le lac et les coulées
  ajoute(lave, pan([-26, lac, 26], [52, 0, 0], [0, 0, -52], 26, 26), { c: "#ff5a12", r: 0.5, e: 0.16, p: "lueur", u: 0 });
  for (const c of COULEES) { const a = Math.atan2(-c.x, -c.z), g = pan([-c.l / 2, lac, 0], [c.l, 0, 0], [0, c.h - lac, 0], 4, 14), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const y = (P.getY(i) - lac) / (c.h - lac); P.setXYZ(i, P.getX(i) * (1.25 - 0.45 * y + 0.06 * bruit(y * 7, c.x, P.getX(i))), P.getY(i), 0.9 - 1.5 * y * y + 0.18 * (1 - (P.getX(i) / c.l) ** 2 * 4)); } ajoute(lave, lisse(g, 1.2), { c: "#ff6a18", r: 0.5, e: 0.42, p: "lueur", u: 0 }, pose([c.x, 0, c.z], [0, a, 0])); }
  // gradins de basalte taillé, de part et d'autre, et les recalés qui regardent
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = s * (X + 2.3 + k * 1.05), y = 0.35 + k * 0.62; ajoute(objets, boite(1.05, 2.4, 12.4, 0.04, 1, 8), basalte(k + 1), pose([x, y - 1.2, 0.2])); ajoute(objets, boite(0.05, 0.05, 12.4, 0.012, 1, 6), k === 0 ? { c: "#d8ff3e", r: 0.4, e: 0.35, p: "lueur", u: 0 } : blanc, pose([x - s * 0.51, y + 0.01, 0.2]));
    for (let i = 0; i < 17; i++) { if (bruit(i * 3.1, k * 5.3, s * 7) > 0.34) continue; const z = -5.6 + i * 0.72 + 0.16 * bruit(i, k, s), t = 0.9 + 0.12 * bruit(i, s, k), c = [nuit, { c: "#7a2c16", r: 0.8, p: "tissu", u: 0 }, { c: "#27305f", r: 0.8, p: "tissu", u: 0 }, { c: "#5c6a1e", r: 0.8, p: "tissu", u: 0 }] as Matiere[], M = pose([x + s * 0.12, y, z], [0, (-s * Math.PI) / 2, 0], t);
      ajoute(objets, tour([[0, 0], [0.17, 0], [0.19, 0.34], [0.24, 0.62], [0.12, 0.76], [0, 0.78]], 8, 0), c[(i + k) % 4]!, M); ajoute(objets, tour([[0, 0.74], [0.11, 0.8], [0.135, 0.93], [0.1, 1.06], [0, 1.1]], 7, 0), { c: ["#5b3524", "#7a4a30", "#3d241a"][(i * 3 + k) % 3]!, r: 0.7, p: "peau", u: 0 }, M); } }
  // projecteurs : trois ronds, toujours trois, sur des bras d'acier
  const rampe = (x: number, y: number, z: number, ry: number) => { const M = pose([x, y, z], [0, ry, 0]); ajoute(objets, boite(2.1, 0.16, 0.16, 0.03, 1), metal, M.clone()); for (let i = -1; i <= 1; i++) { const q = M.clone().multiply(pose([i * 0.66, -0.12, 0.12], [Math.PI / 2 + 0.35, 0, 0])); ajoute(objets, tour([[0, -0.16], [0.16, -0.16], [0.29, 0.1], [0.29, 0.14], [0.25, 0.14], [0.25, 0.11]], 18, 0.01), caoutchouc, q); ajoute(objets, rond(0.25, 0.03, 18, 0), { c: "#eef4ff", r: 0.3, e: 1, p: "lueur", u: 0 }, q.clone().multiply(pose([0, 0.1, 0]))); } };
  for (const z of [-9.6, 9.8]) for (const x of [-4.6, 0, 4.6]) { const ry = z < 0 ? 0 : Math.PI; rampe(x, 7.4 - Math.abs(x) * 0.12, z, ry); }
  for (const z of [-9.9, 10.1]) for (const s of [-1, 1]) { ajoute(objets, rond(0.16, 9.5, 8, 0, 0.1), metal, pose([s * 7.3, 3.2, z])); ajoute(objets, boite(7.5, 0.1, 0.12, 0.02, 1), metal, pose([s * 3.65, 7.45 - 0.42, z - Math.sign(z) * 0.12], [0, 0, s * -0.11])); }
  // tableau d'affichage, derrière chaque but
  for (const z of [-8.9, 9.1]) { const q = Math.sign(z); ajoute(objets, boite(4.5, 1.5, 0.3, 0.05, 2), caoutchouc, pose([0, 4.45, z])); ajoute(objets, boite(4.7, 0.09, 0.36, 0.02, 1), { c: "#ff7a35", r: 0.45, p: "email", u: 0.8 }, pose([0, 5.24, z])); for (const s of [-1, 1]) ajoute(objets, rond(0.07, 4, 8, 0), metal, pose([s * 1.9, 1.75, z + q * 0.05])); }
  // bancs, ballons, plots
  for (const s of [-1, 1]) { ajoute(objets, boite(0.42, 0.07, 2.6, 0.02, 1), { c: "#ff7a35", r: 0.5, p: "email", u: 0.9 }, pose([s * 6.1, 0.44, -1.6])); for (const z of [-2.6, -0.6]) ajoute(objets, boite(0.36, 0.42, 0.08, 0.015, 1), metal, pose([s * 6.1, 0.21, z])); }
  for (const [x, z, c] of [[-5.2, -5.4, "#d8ff3e"], [-5.5, -4.6, "#d8ff3e"], [5.3, -5.2, "#ff7a35"], [5.6, 3.6, "#d8ff3e"], [-5.7, 4.4, "#ff7a35"]] as const) ajoute(objets, tour([[0, 0.07], [0.09, 0.07], [0.2, 0.01], [0.2, 0], [0, 0]], 18, 0.01), { c, r: 0.5, p: "caoutchouc", u: 0 }, pose([x, 0, z]));
  return { sol: { m: sol }, murs: { m: murs }, objets: { m: objets }, lave: { m: lave, avec: [] } };
}

/** Le projecteur qui suit le jeu : froid, haut, presque de face. C'est lui qui fait les ombres. */
export const PROJECTEUR: PlanLampe = { p: [-5.5, 10.5, 9.5] as V3, vers: [0.2, 0.4, -1.4] as V3, c: [0.86, 0.94, 1] as V3, force: 620, angle: 0.43, doux: 0.5 };
export const cuitCratere = (j: Jeu, rayons = 300) => eclaire(j, [lampeDuJeu(PROJECTEUR), ...[-4.6, 0, 4.6].flatMap((x) => [spot([x, 7, -9.3], [x * 0.5, 0, -3], [0.8, 0.9, 1], 46, 0.75, 0.8), spot([x, 7, 9.5], [x * 0.5, 0, 3], [0.8, 0.9, 1], 30, 0.75, 0.8)]), ...COULEES.map((c) => ampoule([c.x * 0.9, 1.5, c.z * 0.9], [1, 0.34, 0.07], 26))], rayons, { sol: () => "#94381b" });
export type { Jeu };
