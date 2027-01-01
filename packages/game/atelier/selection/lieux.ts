/**
 * Les trois autres lieux du Cratère : la salle du gong, l'arène suspendue, le puits. Même roche, même lave que le
 * terrain, mais chacun sa forme, sa hauteur et sa lumière. Mètres ; on regarde toujours vers -z.
 */
import { ampoule, eclaire, lampeDuJeu, spot, type PlanLampe } from "../lumiere";
import { ajoute, boite, bruit, lisse, pan, plaque, plie, pose, rond, tore, tour, tuyau, vide, type Maille, type V3 } from "../maille";
import type { Jeu } from "../paquet";
import { basalte, blanc, caoutchouc, metal, orgue } from "./cratere";

const bronze = { c: "#b9772e", r: 0.36, m: 1, p: "acier", u: 0.5 } as const, feu = (e = 0.4, c = "#ff6a18") => ({ c, r: 0.5, e, p: "lueur", u: 0 }) as const;
/** Un disque finement découpé, pour que la lumière cuite y dessine quelque chose. */
function disque(m: Maille, R: number, y: number, n: number, mot?: number, c = "#9a3c1c") { const g = plie(pan([-1, y, 1], [2, 0, 0], [0, 0, -2], n, n), (p) => { const a = p.x, b = p.z; p.x = a * Math.sqrt(1 - (b * b) / 2) * R; p.z = b * Math.sqrt(1 - (a * a) / 2) * R; }); ajoute(m, lisse(g, 0.5), { c, r: 0.4 }); if (mot !== undefined) m.mot.fill(mot); }
const lac = (m: Maille, R: number, y: number) => ajoute(m, pan([-R, y, R], [2 * R, 0, 0], [0, 0, -2 * R], 22, 22), feu(0.16, "#ff5a12"));
/** Une lampe de fer suspendue : une coupe et sa braise. */
function brasero(m: Maille, x: number, y: number, z: number, s = 1) { const M = pose([x, y, z], [0, 0, 0], s); ajoute(m, tour([[0, -0.1], [0.16, -0.08], [0.34, 0.12], [0.37, 0.2], [0.32, 0.2], [0.28, 0.13], [0, 0.1]], 18, 0.01), caoutchouc, M); ajoute(m, tour([[0, 0.24], [0.14, 0.2], [0.28, 0.14], [0, 0.12]], 14, 0), feu(1), M); }

// ───── la salle du gong ─────
export const SALLE = { r: 5, mur: 6.3, haut: 6 } as const;
export const LAMPE_SALLE: PlanLampe = { p: [1.2, 8.2, 2.2] as V3, vers: [-0.1, 0, -0.6] as V3, c: [1, 0.9, 0.74] as V3, force: 300, angle: 0.62, doux: 0.55 };
/** Une salle ronde et fermée : un anneau de lave court au pied du mur, le gong pend au fond, une porte de pierre à gauche. */
export function salle(): Jeu {
  const sol = vide(), murs = vide(), objets = vide(), lave = vide(), { r: R, mur: W, haut: H } = SALLE; disque(sol, R, 0, 44, 11);
  ajoute(murs, tour([[R - 0.02, -1.2], [R + 0.16, -1.1], [R + 0.16, -0.05], [R + 0.1, 0.03], [R - 0.06, 0.03], [R - 0.06, -0.1]], 96, 0), basalte(1)); lac(lave, 7.4, -0.55);
  for (const [rr, n, k] of [[W, 46, 1], [W + 1, 42, 1.16]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr, fond = Math.abs(x) < 1.75 && z < 0, porte = Math.abs(z) < 1.05 && x < 0; if (rr === W && (fond || porte)) continue; orgue(murs, x, z, 0.47 * k, -1, H * (rr === W ? 0.74 + 0.2 * bruit(i * 1.9, 2, 4) : 1.1) + 0.2 * bruit(i, 1, 3), i, 0.8); }
  // le plafond : des orgues qui pendent autour d'un œil ouvert
  for (let k = 0; k < 3; k++) { const rr = 3.1 + k * 1.25, n = 20 + k * 9; for (let i = 0; i < n; i++) { const a = ((i + k * 0.4) / n) * Math.PI * 2; ajoute(murs, lisse(tour([[0, 6.1 + 0.5 * bruit(i * 1.3, k, 5) + (2 - k) * 0.25], [0.44, 6.2 + 0.5 * bruit(i * 1.3, k, 5) + (2 - k) * 0.25], [0.48, 8.4], [0, 8.4]], 6, 0), 0.4), basalte(i + k), pose([Math.cos(a) * rr, 0, Math.sin(a) * rr], [0, i, 0])); } }
  // l'alcôve du gong : deux piliers, un linteau, et la pierre où l'on compte les salles
  for (const s of [-1, 1]) { ajoute(murs, boite(0.42, 4.5, 0.5, 0.05, 2, 4), basalte(2), pose([s * 1.72, 2.2, -5.75])); ajoute(objets, tore(0.06, 0.018, 16, 6), bronze, pose([s * 0.92, 3.98, -5.5], [0, Math.PI / 2, 0])); brasero(objets, s * 2.5, 1.15, -5.05); ajoute(objets, rond(0.05, 1.2, 10, 0), metal, pose([s * 2.5, 0.52, -5.05])); } ajoute(murs, boite(4.1, 0.46, 0.66, 0.06, 2, 4), basalte(3), pose([0, 4.3, -5.72]));
  // la porte : son cadre et ses rails ; le battant est un objet à part
  for (const s of [-1, 1]) ajoute(murs, boite(0.6, 3.2, 0.34, 0.05, 2, 3), basalte(2), pose([-5.72, 1.5, s * 1.08])); ajoute(murs, boite(0.7, 0.44, 2.6, 0.05, 2, 3), basalte(0), pose([-5.72, 3.2, 0])); ajoute(objets, boite(0.05, 0.06, 1.8, 0.015, 1), feu(0.5, "#d8ff3e"), pose([-5.4, 2.94, 0])); ajoute(murs, boite(1.2, 0.5, 2, 0.04, 2, 3), basalte(1), pose([-5.5, -0.26, 0]));
  // bancs de pierre et braseros le long du mur
  for (const a of [0.55, 2.6, 5.75]) { ajoute(objets, boite(1.5, 0.12, 0.42, 0.03, 2), basalte(3), pose([Math.cos(a) * 4.5, 0.44, Math.sin(a) * 4.5], [0, Math.PI / 2 - a, 0])); for (const s of [-0.55, 0.55]) ajoute(objets, boite(0.16, 0.4, 0.34, 0.02, 1), basalte(1), pose([Math.cos(a) * 4.5 - Math.sin(a) * s, 0.2, Math.sin(a) * 4.5 + Math.cos(a) * s], [0, Math.PI / 2 - a, 0])); }
  return { sol: { m: sol }, murs: { m: murs }, objets: { m: objets }, lave: { m: lave, avec: [] } };
}
export const cuitSalle = (j: Jeu, rayons = 300) => eclaire(j, [lampeDuJeu(LAMPE_SALLE), spot([0, 9, 0], [0, 0, 0], [0.62, 0.74, 1], 110, 0.8, 0.9), ...[-1, 1].map((s) => ampoule([s * 2.5, 1.7, -4.9], [1, 0.46, 0.14], 15)), ...Array.from({ length: 10 }, (_, i) => ampoule([Math.cos(i * 0.628) * 5.62, -0.2, Math.sin(i * 0.628) * 5.62], [1, 0.3, 0.06], 17))], rayons, { sol: () => "#3d2a2c" });

// ───── l'arène suspendue ─────
export const ARENE = { r: 5.2 } as const;
export const LAMPE_ARENE: PlanLampe = { p: [-4.5, 11, 7.5] as V3, vers: [0, 0.3, -0.8] as V3, c: [1, 0.93, 0.84] as V3, force: 600, angle: 0.42, doux: 0.5 };
/** Un disque de roche tenu par huit chaînes au-dessus du lac ; un cercle d'aiguilles autour, des coulées entre elles. */
export function arene(): Jeu {
  const sol = vide(), murs = vide(), objets = vide(), lave = vide(), R = ARENE.r; disque(sol, R, 0, 46, 11); lac(lave, 24, -3.4);
  ajoute(murs, tour([[0, -2.7], [1.2, -2.4], [3.4, -1.5], [R - 0.1, -0.7], [R + 0.05, -0.1], [R - 0.05, 0.02], [R - 0.2, 0.02]], 60, 0), basalte(1));
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, r = 0.3 + 0.06 * bruit(i, 4, 4), d = R + 0.12 + (i % 2) * 0.28; orgue(murs, Math.cos(a) * d, Math.sin(a) * d, r, -1.2 - 0.9 * Math.abs(bruit(i * 1.4, 2, 8)), 0.05 + 0.24 * Math.max(0, bruit(i * 1.7, 3, 2) + 0.2), i, 0.7); }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), A: V3 = [c * (R + 0.15), 0.1, s * (R + 0.15)], B: V3 = [c * 12.4, 8.6, s * 12.4], N = 30;
    for (let k = 0; k < N; k++) { const t = (k + 0.5) / N, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = A[1] + (B[1] - A[1]) * t - 1.1 * Math.sin(t * Math.PI); ajoute(objets, tore(0.15, 0.042, 9, 5), metal, pose([x, y, z], [0, -a, 0.78], [1.5, 1, 1]).multiply(pose([0, 0, 0], [k % 2 ? Math.PI / 2 : 0, 0, 0]))); }
    for (let k = 0; k < 7; k++) { const b = a + (k - 3) * 0.055, d = 13 + 0.9 * (k % 2) + 0.4 * bruit(k, i, 1); orgue(murs, Math.cos(b) * d, Math.sin(b) * d, 0.52, -3.6, 9.6 + 2.6 * bruit(i * 2.1, k, 5) - Math.abs(k - 3) * 1.15, k + i, 1.5); }
    if (i % 2) { brasero(objets, c * (R - 0.42), 0.95, s * (R - 0.42), 1.1); ajoute(objets, tour([[0, 0], [0.2, 0], [0.07, 0.16], [0.06, 0.85], [0, 0.86]], 10, 0.01), caoutchouc, pose([c * (R - 0.42), 0, s * (R - 0.42)])); }
  }
  // les bannières du stade, tendues entre les aiguilles
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.02, c = Math.cos(a), s = Math.sin(a), g = plie(plaque([[-0.75, 2.2], [0.75, 2.2], [0.75, -1.5], [0, -2.2], [-0.75, -1.5]], 0.04, 0.01), (p) => { p.z += 0.13 * Math.sin(p.y * 1.7 + i) * (1 - (p.y + 2.2) / 4.6); }); ajoute(objets, g, { c: ["#c94a1a", "#9cc216", "#2b5fae", "#e9e2d0"][i % 4]!, r: 0.85, p: "tissu", u: 0 }, pose([c * 13.2, 5, s * 13.2], [0, -a - Math.PI / 2, 0])); ajoute(objets, tuyau([[c * 13.2 - s * 2.9, 7.3, s * 13.2 + c * 2.9], [c * 13.2, 7.2, s * 13.2], [c * 13.2 + s * 2.9, 7.3, s * 13.2 - c * 2.9]], 0.04, 8, 5), metal); }
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, d = 21 + 1.4 * bruit(i * 1.2, 3, 3); orgue(murs, Math.cos(a) * d, Math.sin(a) * d, 1.5, -3.6, 7 + 4.5 * bruit(i * 0.9, 5, 5), i, 2.4); }
  return { sol: { m: sol }, murs: { m: murs }, objets: { m: objets }, lave: { m: lave, avec: [] } };
}
export const cuitArene = (j: Jeu, rayons = 280) => eclaire(j, [lampeDuJeu(LAMPE_ARENE), spot([5, 9, -8], [0, 0, 0], [0.5, 0.68, 1], 150, 0.6, 0.8), ...[1, 3, 5, 7].map((i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return ampoule([Math.cos(a) * 4.7, 1.5, Math.sin(a) * 4.7], [1, 0.5, 0.16], 6); }), ...Array.from({ length: 6 }, (_, i) => ampoule([Math.cos(i * 1.047) * 9, -2.4, Math.sin(i * 1.047) * 9], [1, 0.3, 0.06], 30))], rayons, { sol: () => "#7a4a34" });

// ───── le puits ─────
export const PUITS = { r: 4.6, haut: 17 } as const;
export const LAMPE_PUITS: PlanLampe = { p: [2.6, 20, 6] as V3, vers: [-0.2, 3.5, -2.6] as V3, c: [0.95, 0.95, 1] as V3, force: 1500, angle: 0.4, doux: 0.6 };
/** Un puits de roche, ouvert vers nous : la paroi monte d'une traite jusqu'au jour. */
export function puits(): Jeu {
  const sol = vide(), murs = vide(), objets = vide(), { r: R, haut: H } = PUITS; ajoute(sol, pan([-6, -0.6, 6], [12, 0, 0], [0, 0, -12], 20, 20), { c: "#4a3a3c", r: 0.6 }); sol.mot.fill(11);
  for (const [rr, n] of [[R, 30], [R + 0.9, 28]] as const) for (let i = 0; i <= n; i++) { const a = Math.PI * (0.94 + (1.12 * i) / n), q = 0.56 + 0.06 * bruit(i, rr, 2), x = Math.cos(a) * rr, z = Math.sin(a) * rr; let y = -1; for (let k = 0; y < H - 0.9 && k < 14; k++) { const h = 2.6 + 1.5 * bruit(i * 1.7, k, rr), haut = Math.min(H + 0.8 * bruit(i, 7, 7), y + h); orgue(murs, x * (1 + 0.035 * bruit(i * 2.3, k * 1.9, 4)), z * (1 + 0.035 * bruit(i * 2.3, k * 1.9, 4)), q, y, haut, i + k, 0.9); y = haut - 0.02; } }
  // veines de lave dans la paroi : elles éclairent la montée
  for (const [a0, y0, l] of [[1.16, 1, 5], [1.84, 3.5, 6], [1.32, 8.5, 5]] as const) ajoute(objets, tuyau(Array.from({ length: 12 }, (_, i): V3 => { const t = i / 11, a = Math.PI * (a0 + 0.03 * Math.sin(t * 9)), d = R - 0.5 + 0.08 * Math.sin(t * 17); return [Math.cos(a) * d, y0 + l * t, Math.sin(a) * d]; }), (t) => 0.03 + 0.05 * Math.sin(t * Math.PI), 26, 6), feu(0.6));
  // poutres de fer coincées en travers, lanternes, une vieille échelle qui n'arrive plus en haut
  for (const [y, s] of [[3.1, 1], [7.4, -1], [11.6, 1]] as const) { ajoute(objets, boite(0.16, 0.2, 3.1, 0.02, 1, 3), metal, pose([s * 3.5, y, -2.2], [0, s * 0.5, 0])); ajoute(objets, rond(0.012, 0.7, 6, 0), metal, pose([s * 3, y - 0.45, -1.3])); brasero(objets, s * 3, y - 0.95, -1.3, 0.6); }
  for (const s of [-1, 1]) ajoute(objets, tuyau([[-3.1 + s * 0.2, -0.6, -2.55], [-3.1 + s * 0.2, 2, -2.62], [-3.05 + s * 0.2, 4.6, -2.7]], 0.03, 12, 6), metal); for (let i = 0; i < 12; i++) ajoute(objets, rond(0.018, 0.4, 6, 0), metal, pose([-3.09, -0.2 + i * 0.4, -2.6], [0, 0, Math.PI / 2]));
  ajoute(objets, tore(R - 0.1, 0.07, 60, 6), blanc, pose([0, H - 0.6, 0], [Math.PI / 2, 0, 0]));
  return { sol: { m: sol }, murs: { m: murs }, objets: { m: objets } };
}
export const cuitPuits = (j: Jeu, rayons = 280) => eclaire(j, [lampeDuJeu(LAMPE_PUITS), spot([0, 22, 1], [0, 8, -2], [0.66, 0.8, 1], 420, 0.5, 0.9), ...[[1.16, 3.4], [1.84, 6.5], [1.32, 11]].map(([a, y]) => ampoule([Math.cos(Math.PI * a!) * 3.6, y!, Math.sin(Math.PI * a!) * 3.6], [1, 0.36, 0.08], 9)), ...([[3, 2.5], [-3, 6.8], [3, 11]] as const).map(([x, y]) => ampoule([x, y, -1.2], [1, 0.55, 0.2], 8)), ampoule([0, 0.4, 2], [1, 0.42, 0.14], 12)], rayons, { sol: () => "#4a3a3c" });
