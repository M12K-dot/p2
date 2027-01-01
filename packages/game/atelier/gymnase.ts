/** Le gymnase de l'annexe, la nuit : murs, parquet, charpente, agrès, et sa lumière cuite. Mètres ; l'automate est à l'origine. */
import * as THREE from "three";
import { MOTIF, ajoute, boite, boule, bruit, plaque, pose, rond, tore, tour, tuyau, vide, type Maille, type Matiere, type V3 } from "./maille";
import { cuit, type Jeu, type Lampe } from "./paquet";

export const SALLE = { x: 8, h: 8, dos: -5.2, face: 10 } as const;
const J = { jaune: "#f5b400", encre: "#1b1620", rouge: "#c9250f", brique: "#8d1d0c", jade: "#0c6b58", fonce: "#084a3d", blanc: "#efe6cf", kraft: "#c39a62", bois: "#a87442", noyer: "#5d3a1f" } as const;
const p = (c: string, r = 0.5): Matiere => ({ c, r, p: "email", u: 1 }), acier: Matiere = { c: "#77797f", r: 0.45, m: 1, p: "acier", u: 0.5 }, sombre: Matiere = { c: "#2e2b33", r: 0.5, m: 0.8, p: "acier", u: 0.7 }, bois = (c: string = J.bois, a: "X" | "Y" | "Z" = "X"): Matiere => ({ c, r: 0.5, p: `bois${a}`, u: 0.4 }), cuir: Matiere = { c: "#6d3a1e", r: 0.5, p: "caoutchouc", u: 0.3 };
/** Grand plan découpé en carreaux : la lumière cuite se pose sur les sommets. */
function pan(o: V3, u: V3, v: V3, nu: number, nv: number): THREE.BufferGeometry { const pos: number[] = [], nor: number[] = [], idx: number[] = [], n = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { for (let k = 0; k < 3; k++) pos.push(o[k]! + (u[k]! * i) / nu + (v[k]! * j) / nv); nor.push(n.x, n.y, n.z); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }

export function gymnase(): Jeu {
  const sol = vide(), murs = vide(), objets = vide(), { x: X, h: H, dos: D, face: F } = SALLE, L = F - D;
  ajoute(sol, pan([-X, 0, F], [2 * X, 0, 0], [0, 0, -L], 64, 62), { c: "#7a4a28", r: 0.3 }); sol.mot.fill(11);
  ajoute(murs, pan([-X, 0, D], [2 * X, 0, 0], [0, H, 0], 64, 32), { c: J.jaune }); murs.mot.fill(12);
  const mur: Matiere = { c: "#b98f4a", r: 0.85, p: "mat", u: 0 }, bas: Matiere = { c: J.fonce, r: 0.6, p: "mat", u: 0 };
  // murs de côté : soubassement, haut, trois hautes fenêtres à gauche
  for (const s of [-1, 1]) { const o = (y0: number, y1: number, z0: number, z1: number, m: Matiere) => ajoute(murs, s < 0 ? pan([-X, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], Math.max(2, Math.round((z1 - z0) * 3)), Math.max(1, Math.round((y1 - y0) * 3))) : pan([X, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], Math.max(2, Math.round((z1 - z0) * 3)), Math.max(1, Math.round((y1 - y0) * 3))), m);
    o(0, 1.9, D, F, bas); o(1.9, 2.02, D, F, p(J.blanc)); if (s > 0) o(2.02, H, D, F, mur); else { o(2.02, 3, D, F, mur); o(7, H, D, F, mur); let z = D; for (const c of [-3.2, 0.2, 3.6]) { o(3, 7, z, c - 0.9, mur); z = c + 0.9; } o(3, 7, z, F, mur); } }
  for (const c of [-3.2, 0.2, 3.6]) { // vitres, menuiserie
    ajoute(objets, pan([-X - 0.14, 3, c + 0.9], [0, 0, -1.8], [0, 4, 0], 4, 8), { c: "#6f93d8", r: 0.2, e: 0.16, p: "lueur", u: 0 });
    for (const z of [-0.9, -0.3, 0.3, 0.9]) ajoute(objets, boite(0.12, 4, 0.06, 0.01, 1), p("#d8cba8"), pose([-X - 0.04, 5, c + z])); for (let y = 3; y <= 7; y += 0.8) ajoute(objets, boite(0.12, 0.06, 1.86, 0.01, 1), p("#d8cba8"), pose([-X - 0.04, y, c])); ajoute(objets, boite(0.34, 0.08, 2.1, 0.02, 1), p("#d8cba8"), pose([-X + 0.1, 2.98, c])); }
  ajoute(murs, pan([X, 0, F], [-2 * X, 0, 0], [0, 1.9, 0], 32, 5), bas); ajoute(murs, pan([X, 1.9, F], [-2 * X, 0, 0], [0, H - 1.9, 0], 32, 12), mur); for (let i = 0; i < 4; i++) ajoute(objets, boite(2 * X - 3, 0.1, 0.42, 0.02, 1), bois(J.bois), pose([0, 0.45 + i * 0.42, F - 1.9 + i * 0.5])); for (let i = 0; i < 9; i++) ajoute(objets, boite(0.08, 1.8, 2, 0.01, 1), sombre, pose([-6 + i * 1.5, 0.4, F - 1.05], [-0.69, 0, 0]));
  ajoute(murs, pan([-X, H, D], [2 * X, 0, 0], [0, 0, L], 20, 20), { c: "#3a2c33", r: 0.9, p: "mat", u: 0 });
  // plinthe et moulure au fond
  ajoute(objets, boite(2 * X, 0.16, 0.06, 0.012, 1), bois(J.noyer), pose([0, 0.08, D + 0.03])); ajoute(objets, boite(2 * X, 0.1, 0.09, 0.02, 2), bois(J.noyer), pose([0, 1.96, D + 0.045]));
  // charpente : fermes d'acier, lampes en cloche
  for (const z of [-3.6, 0, 3.6]) { for (const y of [6.7, 7.35]) ajoute(objets, boite(2 * X, 0.09, 0.14, 0.012, 1), sombre, pose([0, y, z])); for (let i = 0; i < 16; i++) { const a = -X + i + 0.5; ajoute(objets, boite(0.05, 0.86, 0.05, 0.008, 1), sombre, pose([a, 7.02, z], [0, 0, i % 2 ? 0.72 : -0.72])); } }
  for (const [x, z] of [[-4.6, -2.6], [4.6, -2.6], [-4.6, 2.6], [4.6, 2.6]] as const) { ajoute(objets, rond(0.012, 1.5, 6, 0), sombre, pose([x, 6.6, z])); ajoute(objets, tour([[0.05, 0.3], [0.07, 0.22], [0.2, 0.14], [0.34, 0], [0.33, 0], [0.19, 0.11], [0, 0.16]], 32, 0.006), p(J.fonce, 0.35), pose([x, 5.7, z])); ajoute(objets, boule(0.09, 16, 12), { c: "#ffcf80", r: 0.3, e: 0.9, p: "lueur", u: 0 }, pose([x, 5.72, z])); }
  // espaliers de part et d'autre de la cible peinte
  for (const s of [-1, 1]) for (const k of [0, 1]) { const c = s * (4.6 + k * 1.15 + 0.3); for (const e of [-0.5, 0.5]) ajoute(objets, boite(0.06, 3, 0.16, 0.012, 1), bois(J.kraft, "Y"), pose([c + e, 1.62, D + 0.14])); for (let i = 0; i < 13; i++) ajoute(objets, rond(0.021, 1, 8, 0), bois("#d1a869", "Y"), pose([c, 0.3 + i * 0.22, D + 0.19], [0, 0, Math.PI / 2])); }
  // estrade ronde : bord zébré, ampoules
  ajoute(objets, rond(2.05, 0.07, 64, 0.02), sombre, pose([0, 0.035, 0])); ajoute(objets, tour([[0, 0], [1.94, 0], [1.94, 0.02], [0, 0.02]], 64, 0.004), p("#3a2332", 0.55), pose([0, 0.068, 0])); ajoute(objets, tour([[1.72, 0], [1.8, 0], [1.8, 0.008], [1.72, 0.008]], 64, 0.002), p(J.jaune, 0.5), pose([0, 0.088, 0]));
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; ajoute(objets, boule(0.032, 10, 8), { c: i % 2 ? "#ffb648" : "#ff5a30", r: 0.3, e: 0.8, p: "lueur", u: 0 }, pose([Math.cos(a) * 1.99, 0.085, Math.sin(a) * 1.99])); }
  // cheval d'arçons, tapis, banc, ballons, cônes, cordes, panier
  { const a = pose([-5.3, 0, -1.7], [0, 0.5, 0]), g = (x: THREE.BufferGeometry, m: Matiere, t: THREE.Matrix4) => ajoute(objets, x, m, a.clone().multiply(t)); g(boite(1.5, 0.36, 0.38, 0.16, 5), cuir, pose([0, 1.12, 0])); for (const s of [-1, 1]) { g(tore(0.13, 0.022, 20, 8), acier, pose([s * 0.24, 1.28, 0])); for (const t of [-1, 1]) g(rond(0.035, 1.05, 12, 0.005), bois(J.kraft, "Y"), pose([s * 0.52, 0.52, t * 0.17], [t * 0.12, 0, s * 0.1])); } g(boite(1.2, 0.05, 0.05, 0.01, 1), acier, pose([0, 0.4, 0])); }
  for (let i = 0; i < 4; i++) ajoute(objets, boite(2, 0.14, 1.1, 0.05, 2), { c: i % 2 ? J.brique : "#25456b", r: 0.6, p: "caoutchouc", u: 0.2 }, pose([5.5 + bruit(i, 2, 3) * 0.1, 0.09 + i * 0.145, -2.6 + bruit(i, 5, 1) * 0.08], [0, -0.35 + bruit(i, 7, 7) * 0.12, 0]));
  { const a = pose([5.8, 0, 1.6], [0, -1.35, 0]), g = (x: THREE.BufferGeometry, m: Matiere, t: THREE.Matrix4) => ajoute(objets, x, m, a.clone().multiply(t)); for (const z of [-0.1, 0.1]) g(boite(2.6, 0.05, 0.17, 0.015, 2), bois(), pose([0, 0.44, z])); for (const s of [-1, 1]) g(boite(0.07, 0.42, 0.34, 0.015, 1), sombre, pose([s, 0.21, 0])); }
  for (const [x, z, r, c] of [[4.1, -3.8, 0.13, "#c4571c"], [4.45, -3.55, 0.13, "#c4571c"], [-3.9, -3.9, 0.12, J.blanc], [5.4, -2.5, 0.13, "#c4571c"]] as const) { const y = z === -2.5 ? 0.66 + r : r; ajoute(objets, boule(r, 24, 16), { c, r: 0.65, p: "caoutchouc", u: 0 }, pose([x, y, z])); for (const q of [0, Math.PI / 2]) ajoute(objets, tore(r + 0.001, 0.004, 28, 5), { c: "#1b1620", r: 0.8, p: "mat", u: 0 }, pose([x, y, z], [q, 0.5, 0.3])); }
  for (const [x, z] of [[-3, -3.4], [3.1, -3.3]] as const) { ajoute(objets, tour([[0, 0.42], [0.03, 0.42], [0.13, 0.04], [0.13, 0.03], [0, 0.03]], 24, 0.01), { c: "#dd5512", r: 0.5, p: "caoutchouc", u: 0.2 }, pose([x, 0, z])); ajoute(objets, boite(0.34, 0.03, 0.34, 0.012, 1), { c: "#dd5512", r: 0.5, p: "caoutchouc", u: 0.2 }, pose([x, 0.015, z])); ajoute(objets, tour([[0.07, 0.24], [0.045, 0.34]], 24, 0), p(J.blanc), pose([x, 0, z], [0, 0, 0], [1.1, 1, 1.1])); }
  for (const x of [-3.7, 3.7]) { ajoute(objets, tuyau([[x, 7, -2.4], [x + 0.05, 4.5, -2.38], [x - 0.04, 2.4, -2.42], [x, 1.1, -2.4]], 0.028, 20, 7), { c: "#b08d55", r: 0.95, p: "tissu", u: 0 }); ajoute(objets, boule(0.06, 12, 8), { c: "#b08d55", r: 0.95, p: "tissu", u: 0 }, pose([x, 1.08, -2.4])); }
  { ajoute(objets, boite(1.5, 1, 0.05, 0.01, 2), p(J.blanc, 0.4), pose([0, 6.9, D + 1.1])); for (const [w, h, x, y] of [[0.6, 0.03, 0, 7.0], [0.6, 0.03, 0, 6.6], [0.03, 0.43, -0.29, 6.8], [0.03, 0.43, 0.29, 6.8]] as const) ajoute(objets, boite(w, h, 0.01, 0.002, 1), p(J.rouge), pose([x, y, D + 1.13])); ajoute(objets, tore(0.23, 0.016, 32, 8), p("#dd5512", 0.4), pose([0, 6.55, D + 1.4], [Math.PI / 2, 0, 0])); for (const s of [-1, 1]) ajoute(objets, boite(0.05, 0.05, 1.1, 0.008, 1), sombre, pose([s * 0.3, 6.95, D + 0.55])); }
  // porte battante à droite, avec sa veilleuse
  for (const s of [-1, 1]) { ajoute(objets, boite(0.07, 2.5, 1, 0.015, 1), p(J.brique, 0.45), pose([X - 0.03, 1.25, 0.2 + s * 0.51])); ajoute(objets, boite(0.03, 0.5, 0.4, 0.01, 1), { c: "#223", r: 0.15, p: "email", u: 0 }, pose([X - 0.06, 1.75, 0.2 + s * 0.51])); ajoute(objets, boite(0.06, 0.05, 0.8, 0.02, 2), acier, pose([X - 0.1, 1.05, 0.2 + s * 0.51])); } ajoute(objets, boite(0.1, 0.24, 0.7, 0.02, 1), { c: "#17ff9a", r: 0.4, e: 0.5, p: "lueur", u: 0 }, pose([X - 0.05, 2.85, 0.2]));
  // gyrophare éteint au-dessus de la cible
  return { sol: { m: sol }, murs: { m: murs }, objets: { m: objets } };
}

/** Lampes du gymnase. La poursuite est une vraie lampe du jeu (avec ombres) : on n'en cuit que le rebond. */
export const POURSUITE = { p: [2.6, 7.4, 4.6] as V3, vers: [0, 1.35, 0] as V3, c: [1, 0.8, 0.56] as V3, force: 300, angle: 0.4, doux: 0.55 };
const dir = (a: V3, b: V3): V3 => { const d = b.map((x, i) => x - a[i]!) as V3, l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };
const lampes = (): Lampe[] => { const k = POURSUITE, mul = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f], l: Lampe[] = [{ p: k.p, d: dir(k.p, k.vers), c: mul(k.c, k.force), co: Math.cos(k.angle), ci: Math.cos(k.angle * (1 - k.doux)), seul: true }];
  for (const [x, z] of [[-4.6, -2.6], [4.6, -2.6], [-4.6, 2.6], [4.6, 2.6]] as const) l.push({ p: [x, 5.68, z], d: [0, -1, 0], c: mul([1, 0.66, 0.34], 17), co: 0.25, ci: 0.8 });
  for (const c of [-3.2, 0.2, 3.6]) l.push({ p: [-X0 - 9, 15, c + 1.5], d: dir([-X0 - 9, 15, c + 1.5], [-3.5, 0, c - 1]), c: mul([0.42, 0.62, 1.15], 620), co: 0.9, ci: 0.93 });
  for (const s of [-1, 1]) l.push({ p: [s * 3.4, 0.25, -4.1], d: dir([s * 3.4, 0.25, -4.1], [s * 0.6, 4.2, SALLE.dos]), c: mul([1, 0.42, 0.16], 9), co: 0.35, ci: 0.9 });
  return l; };
const X0 = SALLE.x;
/** Cuit la lumière du décor, sommet par sommet, automate et pupitres absents. */
export function eclaire(j: Jeu, rayons = 260) {
  const C = new THREE.Color(), mats = new Map<string, number>(), matieres: { al: V3; em: V3 }[] = [], tris: number[] = [], ids: number[] = [];
  for (const { m } of Object.values(j)) for (let t = 0; t < m.idx.length; t += 3) { const a = m.idx[t]!; for (let k = 0; k < 3; k++) { const i = m.idx[t + k]! * 3; tris.push(m.pos[i]!, m.pos[i + 1]!, m.pos[i + 2]!); }
    let hex = `${m.col[a * 4]!.toFixed(2)},${m.col[a * 4 + 1]!.toFixed(2)},${m.col[a * 4 + 2]!.toFixed(2)}`; const e = m.mot[a] === MOTIF.lueur ? m.mat[a * 4 + 2]! : 0; if (m.mot[a] === 12) { const x = m.pos[a * 3]!, y = m.pos[a * 3 + 1]! - 3.35, r = Math.hypot(x, y); hex = r < 3.2 ? (Math.floor(r / 0.64) % 2 ? "0.93,0.88,0.78" : "0.72,0.12,0.06") : m.pos[a * 3 + 1]! < 1.9 ? "0.03,0.29,0.24" : "0.8,0.6,0.25"; } if (m.mot[a] === 11) hex = "0.5,0.31,0.17";
    const cle = `${hex}|${e}`; let id = mats.get(cle); if (id === undefined) { const [r, g, b] = hex.split(",").map(Number) as V3; C.setRGB(r, g, b, THREE.SRGBColorSpace); const al: V3 = [C.r * 0.85, C.g * 0.85, C.b * 0.85]; id = matieres.length; mats.set(cle, id); matieres.push({ al: e ? [0, 0, 0] : al, em: [C.r * e * 6, C.g * e * 6, C.b * e * 6] }); } ids.push(id); }
  for (const q of Object.values(j)) q.lum = cuit({ mode: 1, tris, mats: ids, points: q.m.pos, normales: q.m.nor, rayons, matieres, lampes: lampes() });
}
