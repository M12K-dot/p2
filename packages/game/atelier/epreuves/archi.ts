/**
 * L'architecture du val, inventée pour cet univers : rien de charpenté ni de droit, tout est tressé. Des ruches de chaume
 * enroulé, des arches de roseaux en botte, des anneaux de corde, et trois disques qui reviennent partout (les trois épreuves).
 */
import * as THREE from "three";
import { ajoute, boite, boule, pose, rond, tore, tour, tuyau, type Maille, type Matiere, type V3 } from "../maille";
import { T, bois, corde, lueur } from "./outils";

/** Peintures des tressages : turquoise, grenade, soleil, craie. */
export const P = { turquoise: "#178f94", grenade: "#b3303f", soleil: "#e0a92e", craie: "#f2e6c8", nuit: "#23324f" } as const;
const email = (c: string): Matiere => ({ c, r: 0.66, p: "email", u: 0.55 }), paille = (c: string): Matiere => ({ c, r: 0.97, p: "tissu", u: 0 });
const M4 = (base: THREE.Matrix4 | undefined, l: THREE.Matrix4) => (base ? base.clone().multiply(l) : l);
/** Un rang de triangles peints autour d'un cercle : la frise du val. `dr` : pente du mur. */
export function frise(m: Maille, R: number, y: number, h: number, n: number, c1: string, c2: string | null, at?: THREE.Matrix4, dr = 0) {
  for (let q = 0; q < n; q++) for (const haut of c2 ? [false, true] : [false]) { const a = ((q + (haut ? 0.5 : 0)) / n) * 6.2832, g = new THREE.BufferGeometry(), w = (Math.PI * R) / n, s = haut ? -1 : 1, e = 0.012; g.setAttribute("position", new THREE.Float32BufferAttribute([-w, (-s * h) / 2, e + (s * dr) / 2, w, (-s * h) / 2, e + (s * dr) / 2, 0, (s * h) / 2, e - (s * dr) / 2], 3)); g.setIndex(haut ? [1, 0, 2] : [0, 1, 2]); g.computeVertexNormals(); g.translate(0, 0, R); ajoute(m, g, email(haut ? c2! : c1), M4(at, pose([0, y, 0], [0, a, 0]))); }
}
/** Trois disques cerclés de corde, posés en triangle : l'emblème de l'examen. */
export function embleme(m: Maille, at: THREE.Matrix4, k = 1, allume = false) {
  const C: [V3, string][] = [[[0, 0.27, 0], P.soleil], [[-0.235, -0.135, 0], P.turquoise], [[0.235, -0.135, 0], P.grenade]];
  for (const [p, c] of C) { const q = p.map((x) => x * k) as V3; ajoute(m, rond(0.185 * k, 0.07 * k, 26, 0.012 * k), allume ? lueur(c, 0.55) : email(c), M4(at, pose(q, [Math.PI / 2, 0, 0]))); ajoute(m, tore(0.195 * k, 0.04 * k, 26, 7), corde, M4(at, pose([q[0], q[1], q[2] + 0.012 * k]))); ajoute(m, boule(0.05 * k, 12, 8), email(P.craie), M4(at, pose([q[0], q[1], q[2] + 0.035 * k], [0, 0, 0], [1, 1, 0.5]))); }
}
/**
 * Une ruche : un seul long boudin de chaume enroulé, du sol à la pointe. `R` rayon, `h` hauteur, `n` tours.
 * Elle a une porte ronde éclairée par lampe (`porte` : angles) et une frise peinte à mi-hauteur.
 */
export function ruche(m: Maille, at: THREE.Matrix4 | undefined, R: number, h: number, o: { n?: number; seg?: number; porte?: number[]; frise?: boolean; c?: [string, string]; pointe?: boolean; socle?: boolean } = {}) {
  const n = o.n ?? 9, seg = o.seg ?? 22, c = o.c ?? ["#b98d43", "#d2a856"], prof = (t: number) => R * Math.pow(Math.max(0, 1 - Math.pow(t, 2.3)), 0.55) * (1 + 0.1 * Math.sin(t * 3.1)) + 0.02;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, r0 = prof(t0), r1 = prof(t1), e = (h / n) * 0.5, q = i === n - 1 ? 0 : Math.max(0, r1 - 0.06); ajoute(m, tour([[r0 * 0.9, t0 * h - 0.02], [r0 + e * 0.35, t0 * h + e * 0.25], [(r0 + r1) / 2 + e * 0.62, (t0 + t1) * 0.5 * h], [r1 + e * 0.2, t1 * h - e * 0.1], [q, t1 * h + (i === n - 1 ? 0.06 : 0)]], seg, 0.02), paille(c[i % 2]!), at); }
  if (o.frise !== false) { const k = Math.round(n * 0.42), t = (k + 0.5) / n, r = prof(t) + (h / n) * 0.34; ajoute(m, tour([[r - 0.06, (k / n) * h], [r + 0.02, (k / n) * h + 0.02], [prof((k + 1) / n) + (h / n) * 0.2, ((k + 1) / n) * h - 0.02], [r - 0.12, ((k + 1) / n) * h]], seg, 0.01), email(P.craie), at); frise(m, (r + prof((k + 1) / n) + (h / n) * 0.2) / 2 + 0.02, ((k + 0.5) / n) * h, (h / n) * 0.72, Math.max(8, Math.round(R * 11)), P.turquoise, P.grenade, at, r - prof((k + 1) / n)); }
  for (const a of o.porte ?? []) { const y = h * 0.2, r = prof(0.2) + (h / n) * 0.42, k = Math.min(R * 0.42, h * 0.19); ajoute(m, rond(k, 0.05, 26, 0.01), lueur("#ffb65a", 0.5), M4(at, pose([Math.sin(a) * r, y, Math.cos(a) * r], [Math.PI / 2, 0, -a]).multiply(new THREE.Matrix4()))); ajoute(m, tore(k * 1.06, k * 0.19, 26, 8), { ...corde, c: "#c09448" }, M4(at, pose([Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0]))); for (const s of [-1, 1]) ajoute(m, boite(0.035, k * 1.9, 0.04, 0.01, 1), bois(T.brun), M4(at, pose([Math.sin(a) * (r + 0.03) + Math.cos(a) * s * k * 0.34, y, Math.cos(a) * (r + 0.03) - Math.sin(a) * s * k * 0.34], [0, a, 0]))); }
  if (o.pointe !== false) { for (let i = 0; i < 3; i++) ajoute(m, tore(R * (0.14 - i * 0.032), R * 0.038, 18, 7), i === 1 ? email(P.grenade) : corde, M4(at, pose([0, h + 0.03 + i * R * 0.075, 0], [Math.PI / 2, 0, 0]))); ajoute(m, tour([[0, h], [R * 0.035, h], [R * 0.02, h + R * 0.55], [0, h + R * 0.6]], 8, 0.006), bois(T.brun), at); for (let i = 0; i < 3; i++) ajoute(m, boule(R * (0.085 - i * 0.018), 12, 8), email([P.soleil, P.turquoise, P.grenade][i]!), M4(at, pose([0, h + R * (0.34 + i * 0.13), 0]))); }
}
/** Une arche de roseaux : trois bottes courbées ensemble, serrées par des anneaux de corde et des bandes peintes. */
export function arche(m: Maille, L: number, H: number, o: { r?: number; at?: THREE.Matrix4; anneaux?: number } = {}) {
  const r = o.r ?? 0.2, N = 34, pt = (t: number): V3 => { const a = Math.PI * (1 - t), c = Math.cos(a), s = Math.sin(a); return [L * Math.sign(c) * Math.pow(Math.abs(c), 0.82), H * Math.pow(s, 0.86), 0]; }, L0 = Array.from({ length: N + 1 }, (_, i) => pt(i / N)); L0[0]![1] = L0[N]![1] = -0.3;
  for (const [dx, dz, c] of [[0.0, 0.62, "#c19a4c"], [0.54, -0.31, "#a9823c"], [-0.54, -0.31, "#d2ad5f"]] as const) ajoute(m, tuyau(L0.map(([x, y]): V3 => { const l = Math.hypot(x / L, y / H) || 1; return [x + (x / L / l) * dx * r, y + (y / H / l) * dx * r, dz * r]; }), r * 0.66, N * 2, 9), paille(c), o.at);
  const K = o.anneaux ?? 13; for (let i = 0; i < K; i++) { const t = 0.06 + (i / (K - 1)) * 0.88, a = pt(t), b = pt(t + 0.01), an = Math.atan2(b[1] - a[1], b[0] - a[0]), peint = i % 3 === 1, g = pose(a, [0, 0, an + Math.PI / 2]); if (peint) { ajoute(m, tour([[r * 1.18, -0.15], [r * 1.3, -0.13], [r * 1.3, 0.13], [r * 1.18, 0.15]], 18, 0.01), email(P.craie), M4(o.at, g)); frise(m, r * 1.31, 0, 0.22, 9, i % 2 ? P.turquoise : P.grenade, null, M4(o.at, g)); } else for (const d of [-0.045, 0.045]) ajoute(m, tore(r * 1.18, 0.034, 18, 6), corde, M4(o.at, pose([a[0] + Math.cos(an) * d, a[1] + Math.sin(an) * d, 0], [0, 0, an + Math.PI / 2]).multiply(pose([0, 0, 0], [Math.PI / 2, 0, 0])))); }
}
/** Une corde à nœuds : un nœud, une perle de terre, encore un nœud. Pend depuis l'origine. */
export function cordelette(m: Maille, n = 4, pas = 0.13, couleurs: readonly string[] = [P.grenade, P.soleil, P.turquoise, P.craie], at?: THREE.Matrix4) {
  ajoute(m, tuyau([[0, 0, 0], [0.006, -n * pas * 0.5, 0], [0, -n * pas - 0.08, 0]], 0.011, 6, 5), corde, at); for (let i = 0; i < n; i++) ajoute(m, boule(0.036 - i * 0.003, 10, 7), email(couleurs[i % couleurs.length]!), M4(at, pose([0, -(i + 0.8) * pas, 0], [0, 0, 0], [1, 0.82, 1]))); ajoute(m, tour([[0, 0], [0.03, 0.0], [0.012, 0.1], [0, 0.11]], 8, 0.004), corde, M4(at, pose([0, -n * pas - 0.15, 0])));
}
