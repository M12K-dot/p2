/**
 * Page d'épreuve photographiée ou scannée : l'image devient des taches d'encre
 * propres. Poussières, filets de marge, codes QR et figures sont mis de côté.
 * Fonctions pures sur des octets : l'image ne quitte jamais l'appareil.
 */
export type Gris = { w: number; h: number; d: Uint8Array | Uint8ClampedArray };
export type Boite = { x0: number; y0: number; x1: number; y1: number };
/** Tache d'un seul tenant ; `t` liste ses traits horizontaux : ligne, début, fin (exclue). */
export type Tache = Boite & { n: number; t: number[] };
export type Encre = { w: number; h: number; /** Hauteur d'une petite lettre, en pixels. */ X: number; taches: Tache[]; figures: Boite[]; /** Tableaux tracés : une liste de cases par rangée. */ tableaux: Boite[][][] };

export const larg = (b: Boite) => b.x1 - b.x0;
export const haut = (b: Boite) => b.y1 - b.y0;
export const mx = (b: Boite) => (b.x0 + b.x1) / 2;
export const my = (b: Boite) => (b.y0 + b.y1) / 2;
export const mediane = (xs: readonly number[], q = 0.5) => { const t = [...xs].sort((a, b) => a - b); return t[Math.min(t.length - 1, Math.floor(t.length * q))] ?? 0; };
export const englobe = (bs: readonly Boite[]): Boite => ({ x0: Math.min(...bs.map((b) => b.x0)), y0: Math.min(...bs.map((b) => b.y0)), x1: Math.max(...bs.map((b) => b.x1)), y1: Math.max(...bs.map((b) => b.y1)) });
/** Part commune de deux intervalles, rapportée au plus petit. */
export const commun = (a0: number, a1: number, b0: number, b1: number) => (Math.min(a1, b1) - Math.max(a0, b0)) / Math.max(1, Math.min(a1 - a0, b1 - b0));

/** 1 où il y a de l'encre : chaque point est comparé à la lumière autour de lui, une ombre sur la photo ne gêne pas. */
export function binariser(g: Gris, durete?: number): Uint8Array {
  const { w, h, d } = g, o = new Uint8Array(w * h), n = w * h;
  let nets = 0; for (let i = 0; i < n; i += 7) if (d[i]! < 40 || d[i]! > 215) nets++;
  if (nets > (0.97 * n) / 7) { for (let i = 0; i < n; i++) o[i] = d[i]! < 128 ? 1 : 0; return o; }
  const r = Math.max(8, Math.round(Math.max(w, h) / 90)), col = new Float64Array(w), S = new Float64Array(w + 1), seuil = voile(g, durete);
  let y0 = 0, y1 = 0;
  for (let y = 0; y < h; y++) {
    const a = Math.max(0, y - r), b = Math.min(h, y + r + 1);
    while (y1 < b) { const k = y1 * w; for (let x = 0; x < w; x++) col[x]! += d[k + x]!; y1++; }
    while (y0 < a) { const k = y0 * w; for (let x = 0; x < w; x++) col[x]! -= d[k + x]!; y0++; }
    for (let x = 0; x < w; x++) S[x + 1] = S[x]! + col[x]!;
    const k = y * w, H = b - a, [haute, pale] = seuil(y);
    for (let x = 0; x < w; x++) { const p = Math.max(0, x - r), q = Math.min(w, x + r + 1), m = (S[q]! - S[p]!) / ((q - p) * H); const t = d[k + x]!; o[k + x] = t < haute[x]! && t < Math.max(0.8 * m - 4, Math.min(pale[x]!, 0.93 * m)) ? 1 : 0; }
  }
  return o;
}

/**
 * Déliés d'une écriture penchée : sur une page blanche et floue, le trait fin d'un x ou
 * d'un f pâlit et la lettre se casse. On suit donc l'encre sûre le long des creux de
 * lumière qui la prolongent, sans épaissir les traits. Rien ne change ailleurs.
 */
function delies({ w, h, d }: Gris, o: Uint8Array): Uint8Array {
  const n = w * h, e = Math.max(2, Math.round(Math.max(w, h) / 560)), pas = [1, w, w + 1, w - 1], file: number[] = [];
  const creux = (k: number) => { const v = d[k]!; if (v > 255 - DELIE) return false; for (const p of pas) if (d[k - e * p]! - v > CREUX && d[k + e * p]! - v > CREUX) return true; return false; };
  const bord = (k: number) => { const x = k % w, y = (k - x) / w; return x <= e || y <= e || x >= w - e - 1 || y >= h - e - 1; };
  for (let k = 0; k < n; k++) if (o[k]) file.push(k);
  while (file.length) { const k = file.pop()!; if (bord(k)) continue; for (const p of pas) for (const q of [k - p, k + p]) if (!o[q] && !bord(q) && creux(q)) { o[q] = 1; file.push(q); } }
  return o;
}
const DELIE = 34, CREUX = 16;
/** Papier blanc et encre pâle : rien n'y transparaît, un gris y est un trait fin. Une encre grasse, elle, ne ferait que baver davantage. */
const pale = ({ w, h, d }: Gris) => { let b = 0, noir = 0, gris = 0; for (let i = 0; i < w * h; i += 7) { const v = d[i]!; if (v > 244) b++; else if (v < 110) noir++; else if (v < 200) gris++; } return b > (0.8 * w * h) / 7 && gris > 2.4 * noir; };

/**
 * Seuil du filigrane : un tampon gris ou le verso vu par transparence est bien plus
 * pâle que l'écriture d'à côté. Donne, pour une ligne, la valeur au-dessus de laquelle
 * un point n'est pas de l'encre, lissée d'une case à l'autre de la page.
 */
function voile({ w, h, d }: Gris, durete?: number): (y: number) => readonly [Float64Array, Float64Array] {
  const c = Math.max(24, Math.round(Math.max(w, h) / 40)), W = Math.ceil(w / c), H = Math.ceil(h / c), fond = new Float64Array(W * H), noir = new Float64Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const t = new Uint32Array(256); let n = 0;
    for (let y = j * c; y < Math.min(h, (j + 1) * c); y += 2) for (let x = i * c; x < Math.min(w, (i + 1) * c); x++) { t[d[y * w + x]!]!++; n++; }
    let s = 0, v = 0; while (s < 0.012 * n) s += t[v++]!; noir[j * W + i] = v - 1;
    while (s < 0.8 * n) s += t[v++]!; fond[j * W + i] = v - 1;
  }
  const ecart = fond.map((f, k) => f - noir[k]!), page = [...ecart].sort((a, b) => a - b)[Math.floor(0.85 * W * H)]!, T = new Float64Array(W * H), D = new Float64Array(W * H), clair = mediane([...fond]);
  // un aplat de gris, ni encre ni papier, est un filigrane : son ton dit où mettre le seuil
  const teinte = new Uint32Array(256); let encre = 0;
  // une photo sombre ou délavée : son encre pâle n'est pas un filigrane, qu'on cherche donc plus large qu'un trait
  const photo = page < 0.88 * clair, e = photo ? Math.max(1, Math.round(Math.max(w, h) / 650)) : 1;
  for (let y = e; y < h - e; y += 2) for (let x = e, k = y * w + e; x < w - e; x++, k++) {
    const v = d[k]!; if (v < clair - 0.55 * page) { encre++; continue; }
    if (v < clair - 0.08 * page && Math.abs(d[k - e]! - v) < 8 && Math.abs(d[k + e]! - v) < 8 && Math.abs(d[k - e * w]! - v) < 8 && Math.abs(d[k + e * w]! - v) < 8) teinte[v]!++;
  }
  const somme = (a: number, b: number) => { let n = 0; for (let u = Math.max(0, a); u < Math.min(256, b); u++) n += teinte[u]!; return n; };
  let ton = 0; for (let v = 0; v < 244; v++) { const n = somme(v, v + 12); if (n > 0.03 * encre && n > 2 * somme(v - 14, v - 2) && n > 1.5 * somme(v + 14, v + 26)) { ton = (clair - v) / page; break; } }
  const part = durete ?? (ton > 0.2 ? 0.42 : 0.22), sol = ton > 0.08 ? 0.2 : 0.1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let m = 0; for (let v = Math.max(0, j - 2); v <= Math.min(H - 1, j + 2); v++) for (let u = Math.max(0, i - 2); u <= Math.min(W - 1, i + 2); u++) m = Math.max(m, ecart[v * W + u]!);
    let p = 0; for (let v = Math.max(0, j - 1); v <= Math.min(H - 1, j + 1); v++) for (let u = Math.max(0, i - 1); u <= Math.min(W - 1, i + 1); u++) p = Math.max(p, ecart[v * W + u]!);
    D[j * W + i] = fond[j * W + i]! - (photo && !ton ? 0.3 : 0.45) * p; // écriture pâle ou floue : le seuil suit l'encre d'à côté
    T[j * W + i] = fond[j * W + i]! - Math.max(part * m, sol * page);
  }
  const A = new Float64Array(w), B = new Float64Array(w);
  return (y) => {
    const fy = Math.min(H - 1, Math.max(0, y / c - 0.5)), j = Math.floor(fy), b = fy - j, J = Math.min(H - 1, j + 1);
    for (const [M, L] of [[T, A], [D, B]] as const) for (let x = 0; x < w; x++) { const fx = Math.min(W - 1, Math.max(0, x / c - 0.5)), i = Math.floor(fx), a = fx - i, I = Math.min(W - 1, i + 1); L[x] = (1 - b) * ((1 - a) * M[j * W + i]! + a * M[j * W + I]!) + b * ((1 - a) * M[J * W + i]! + a * M[J * W + I]!); }
    return [A, B];
  };
}

export function taches(b: Uint8Array, w: number, h: number): Tache[] {
  const pere: number[] = [], traits: [number, number, number][] = [];
  const racine = (i: number): number => { while (pere[i] !== i) { pere[i] = pere[pere[i]!]!; i = pere[i]!; } return i; };
  let avant = 0, fin = 0;
  for (let y = 0; y < h; y++) {
    const debut = traits.length, k = y * w; let p = avant;
    for (let x = 0; x < w; x++) {
      if (!b[k + x]) continue;
      let e = x; while (e < w && b[k + e]) e++;
      const i = traits.length; traits.push([y, x, e]); pere.push(i);
      while (p < fin && traits[p]![2] < x) p++;
      for (let q = p; q < fin && traits[q]![1] <= e; q++) { const u = racine(q), v = racine(i); if (u !== v) pere[Math.max(u, v)] = Math.min(u, v); }
      x = e;
    }
    avant = debut; fin = traits.length;
  }
  const out = new Map<number, Tache>();
  traits.forEach(([y, a, z], i) => {
    const r = racine(i); let c = out.get(r); if (!c) out.set(r, (c = { x0: a, y0: y, x1: z, y1: y + 1, n: 0, t: [] }));
    c.x0 = Math.min(c.x0, a); c.x1 = Math.max(c.x1, z); c.y1 = y + 1; c.n += z - a; c.t.push(y, a, z);
  });
  return [...out.values()];
}

/** Pente de l'écriture, en radians, lue sur les lettres voisines ; 0 quand la page est droite. */
export function pente(ts: readonly Tache[], X: number): number {
  const ls = ts.filter((t) => haut(t) > 0.8 * X && haut(t) < 1.15 * X && larg(t) < 2 * X).sort((a, b) => a.x0 - b.x0), ps: number[] = [];
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length && ls[j]!.x0 < ls[i]!.x1 + 14 * X; j++) {
    const a = ls[i]!, b = ls[j]!, dx = mx(b) - mx(a); if (dx < 5 * X) continue;
    const p = (b.y1 - a.y1) / dx; if (Math.abs(p) < 0.09) ps.push(p);
  }
  if (ps.length < 60) return 0;
  // le mode des pentes : les lignes voisines ne faussent pas la mesure
  const cases = new Map<number, number>(); for (const p of ps) { const k = Math.round(p / 0.004); cases.set(k, (cases.get(k) ?? 0) + 1); }
  const k = [...cases].map(([c]) => [c, [-1, 0, 1].reduce((s, e) => s + (cases.get(c + e) ?? 0), 0)] as const).sort((a, b) => b[1] - a[1])[0]![0];
  return Math.atan(mediane(ps.filter((p) => Math.abs(p / 0.004 - k) <= 1.5)));
}

export function tourner(g: Gris, a: number): Gris {
  const { w, h, d } = g, o = new Uint8Array(w * h).fill(255), c = Math.cos(a), s = Math.sin(a), cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = c * (x - cx) - s * (y - cy) + cx, v = s * (x - cx) + c * (y - cy) + cy, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) continue;
    const p = u - i, q = v - j, k = j * w + i;
    o[y * w + x] = (d[k]! * (1 - p) + d[k + 1]! * p) * (1 - q) + (d[k + w]! * (1 - p) + d[k + w + 1]! * p) * q;
  }
  return { w, h, d: o };
}

const proches = (a: Boite, b: Boite, dx: number, dy = dx) => a.x0 - dx < b.x1 && b.x0 - dx < a.x1 && a.y0 - dy < b.y1 && b.y0 - dy < a.y1;

/** Grille de recherche des voisines : évite de comparer toutes les taches entre elles. */
export function voisinage<T extends Boite>(ts: readonly T[], pas: number) {
  const m = new Map<string, T[]>(), k = (v: number) => Math.floor(v / pas);
  for (const t of ts) for (let i = k(t.x0); i <= k(t.x1); i++) for (let j = k(t.y0); j <= k(t.y1); j++) { const c = `${i},${j}`; const l = m.get(c); if (l) l.push(t); else m.set(c, [t]); }
  return (b: Boite, dx: number, dy = dx): T[] => { const s = new Set<T>(); for (let i = k(b.x0 - dx); i <= k(b.x1 + dx); i++) for (let j = k(b.y0 - dy); j <= k(b.y1 + dy); j++) for (const t of m.get(`${i},${j}`) ?? []) if (proches(b, t, dx, dy)) s.add(t); return [...s]; };
}

/** Recolle les éclats d'un signe mal imprimé : deux taches séparées par un ou deux points. */
export function recoller(ts: readonly Tache[], X: number): Tache[] {
  const d = Math.max(1, Math.round(0.07 * X)), out = new Set(ts), pres = voisinage(ts, 3 * X);
  const bord = (a: Tache, b: Tache) => { // vraie distance entre les deux encres
    const m = new Map<number, [number, number][]>(); for (let i = 0; i < b.t.length; i += 3) { const l = m.get(b.t[i]!); if (l) l.push([b.t[i + 1]!, b.t[i + 2]!]); else m.set(b.t[i]!, [[b.t[i + 1]!, b.t[i + 2]!]]); }
    let n = 0; for (let i = 0; i < a.t.length; i += 3) for (let y = a.t[i]! - d; y <= a.t[i]! + d; y++) for (const [u, v] of m.get(y) ?? []) if (u - d < a.t[i + 2]! && a.t[i + 1]! - d < v) n++;
    return n;
  };
  const joindre = (o: Tache, t: Tache) => { o.t.push(...t.t); o.n += t.n; o.x0 = Math.min(o.x0, t.x0); o.x1 = Math.max(o.x1, t.x1); o.y0 = Math.min(o.y0, t.y0); o.y1 = Math.max(o.y1, t.y1); out.delete(t); };
  for (const t of [...ts].sort((a, b) => a.n - b.n)) {
    // un éclat à l'intérieur d'une lettre lui appartient
    if (out.has(t) && Math.max(haut(t), larg(t)) < 0.5 * X) {
      const o = pres(t, 0).find((o) => o !== t && out.has(o) && haut(o) > 0.7 * X && haut(o) < 1.7 * X && larg(o) > 0.55 * X && larg(o) < 1.7 * X && t.x0 >= o.x0 && t.x1 <= o.x1 + 1 && t.y0 >= o.y0 && t.y1 <= o.y1 + 1);
      if (o) { joindre(o, t); continue; }
    }
    if (!out.has(t) || haut(t) > 1.6 * X || larg(t) > 1.6 * X || larg(t) > 3 * haut(t) || t.n < 0.01 * X * X) continue;
    const v = pres(t, d).filter((o) => o !== t && out.has(o) && o.n >= t.n && haut(o) < 2 * X && larg(o) < 1.8 * X && !(larg(o) > 3 * haut(o)) && !(larg(t) < 0.3 * X && haut(t) < 0.3 * X && (t.y1 <= o.y0 + 1 || t.y0 >= o.y1 - 1))).map((o) => ({ o, n: bord(t, o) })).filter((k) => k.n > 0.25 * Math.min(haut(t), larg(t))).sort((a, b) => b.n - a.n)[0];
    if (!v) continue;
    // la flèche d'un vecteur reste au-dessus de sa lettre
    if (larg(t) > 1.3 * haut(t) && larg(t) > 0.4 * X && t.y1 < v.o.y0 + 0.3 * haut(v.o) && larg(t) > 0.7 * larg(v.o)) continue;
    // deux lettres voisines se frôlent aussi : on ne recolle que des morceaux trop petits pour être une lettre à eux seuls
    if (haut(t) > 0.8 * X && haut(v.o) > 0.8 * X && commun(t.x0, t.x1, v.o.x0, v.o.x1) < 0.5 && v.n < 0.4 * (2 * d + 1) * haut(t)) continue;
    // une apostrophe en haut à droite reste un signe : f' n'est pas f
    if (haut(t) > 1.2 * larg(t) && haut(t) < 0.8 * X && t.x0 >= v.o.x1 - 0.12 * X && t.y1 < v.o.y0 + 0.6 * haut(v.o) && haut(v.o) > 0.9 * X) continue;
    joindre(v.o, t);
  }
  return [...out];
}

/** Points de conduite d'une ligne à remplir : une longue file de points égaux et réguliers. */
export function pointilles(ts: readonly Tache[], h: number): Set<Tache> {
  const c = ts.filter((t) => haut(t) < h / 150 && larg(t) < h / 150 && larg(t) > 1 && haut(t) > 1 && larg(t) < 1.7 * haut(t) && haut(t) < 1.7 * larg(t) && t.n > 0.6 * larg(t) * haut(t)).sort((a, b) => a.x0 - b.x0), out = new Set<Tache>(), vus = new Set<Tache>(), pres = voisinage(c, h / 60);
  for (const t of c) {
    if (vus.has(t)) continue; vus.add(t); const file = [t]; let pas = 0;
    for (let a = t; ;) {
      const g = Math.max(haut(a), larg(a)), n = pres(a, 3.5 * g, 0.3 * g).filter((b) => mx(b) - mx(a) > 0.8 * g && !vus.has(b) && Math.abs(my(b) - my(a)) < 0.45 * g && haut(b) < 1.5 * haut(a) + 1 && haut(a) < 1.5 * haut(b) + 1).sort((p, q) => p.x0 - q.x0)[0];
      if (!n) break; const d = mx(n) - mx(a); if (pas && Math.abs(d - pas) > 0.3 * pas + 1 && Math.abs(d - 2 * pas) > 0.3 * pas) break;
      if (!pas || d < 1.5 * pas) pas = pas ? 0.8 * pas + 0.2 * d : d; vus.add(n); file.push(n); a = n;
    }
    if (file.length >= 12) for (const f of file) out.add(f);
  }
  return out;
}

/** Valeurs où `v` dépasse `seuil`, regroupées : le milieu de chaque trait. */
function traitsDe(v: Float64Array, seuil: number, e: number): number[] {
  const o: number[] = []; let a = -1, z = -1;
  for (let i = 0; i <= v.length; i++) { if (i < v.length && v[i]! >= seuil) { if (a < 0) a = i; z = i; } else if (a >= 0 && (i - z > e || i === v.length)) { o.push((a + z) / 2); a = -1; } }
  return o;
}

/** Une grille tracée, lue comme un tableau : ses cases, et les lettres qui touchaient ses filets. */
function grille(t: Tache, X: number): { cases: Boite[][]; lettres: Tache[] } | null {
  const w = larg(t), h = haut(t); if (w < 6 * X || h < 1.7 * X || t.n > 0.3 * w * h) return null;
  const e = Math.max(1, Math.round(0.12 * X)), L = new Float64Array(h), glisse = (v: Float64Array) => { const o = new Float64Array(v.length); for (let i = 0; i < v.length; i++) for (let j = Math.max(0, i - e); j <= Math.min(v.length - 1, i + e); j++) o[i]! += v[j]!; return o; };
  for (let i = 0; i < t.t.length; i += 3) { const n = t.t[i + 2]! - t.t[i + 1]!; if (n > 0.6 * X) L[t.t[i]! - t.y0]! += n; }
  const ys = traitsDe(glisse(L), 0.7 * w, e); if (ys.length < 2) return null;
  const pres = (xs: readonly number[], x: number, d: number) => xs.some((u) => Math.abs(u - x) <= d);
  const bandes = ys.slice(1).map((z, r) => ({ a: ys[r]!, z })).map(({ a, z }) => {
    if (z - a < 1.2 * X) return { a, z, C: null, droit: () => false, xs: [] as number[] };
    const c = new Float64Array(w), bout = new Uint8Array(w), q = 0.12 * (z - a); for (let i = 0; i < t.t.length; i += 3) { const y = t.t[i]! - t.y0; if (y > a + e && y < z - e && t.t[i + 2]! - t.t[i + 1]! < 0.6 * X) for (let x = t.t[i + 1]!; x < t.t[i + 2]!; x++) { c[x - t.x0]!++; bout[x - t.x0]! |= y < a + e + q ? 1 : y > z - e - q ? 2 : 0; } }
    // un filet va d'un bord à l'autre de la rangée ; un crochet ou un 1, non
    const touche = (x: number) => { let m = 0; for (let k = Math.max(0, Math.floor(x - 2 * e)); k <= Math.min(w - 1, x + 2 * e); k++) m |= bout[k]!; return m === 3; }, C = glisse(c);
    return { a, z, C, droit: (x: number) => { let m = 0; for (let k = Math.max(0, Math.floor(x - 1.5 * e)); k <= Math.min(w - 1, x + 1.5 * e); k++) m = Math.max(m, c[k]!); return m > 0.8 * (z - a - 2 * e); }, xs: traitsDe(C, 0.93 * (z - a - 2 * e), e).filter(touche) };
  });
  // les rangées se confirment : un filet effacé par endroits est retrouvé, un crochet collé aux filets est écarté
  const cases: Boite[][] = [];
  const partages = bandes.flatMap((b, i) => b.xs.filter((x) => bandes.some((o, j) => j !== i && pres(o.xs, x, 0.35 * X))));
  const xsDe = bandes.map((b, i) => {
    if (!b.C) return []; const xs = b.xs.filter((x) => pres(partages, x, 0.35 * X) || (b.droit(x) && !pres(partages, x, 1.7 * X) && x > 1.7 * X && x < w - 1.7 * X));
    for (const x of bandes.flatMap((o, j) => (j === i ? [] : o.xs))) if (!pres(b.xs, x, 0.5 * X) && !pres(xs, x, 0.5 * X) && Math.max(...b.C.subarray(Math.max(0, Math.floor(x - 0.2 * X)), Math.ceil(x + 0.2 * X) + 1)) > 0.55 * (b.z - b.a - 2 * e)) xs.push(x);
    return xs.sort((p, q) => p - q);
  });
  bandes.forEach(({ a, z, C }, r) => {
    if (!C) return; const xs = xsDe[r]!, bords = [...(xs.length && xs[0]! < X ? [] : [0]), ...xs, ...(xs.length && xs[xs.length - 1]! > w - X ? [] : [w])];
    if (bords.length > 1) cases.push(bords.slice(1).map((x, i) => ({ x0: t.x0 + bords[i]!, x1: t.x0 + x, y0: t.y0 + a, y1: t.y0 + z })));
  });
  if (cases.flat().length < 4 || !cases.some((r) => r.length > 2) || Math.max(...cases.map((r) => r.length)) > 24) return null;
  const b = new Uint8Array(w * h); for (let i = 0; i < t.t.length; i += 3) b.fill(1, (t.t[i]! - t.y0) * w + t.t[i + 1]! - t.x0, (t.t[i]! - t.y0) * w + t.t[i + 2]! - t.x0);
  for (const y of ys) for (let k = Math.max(0, Math.floor(y - 1.6 * e)); k <= Math.min(h - 1, Math.ceil(y + 1.6 * e)); k++) b.fill(0, k * w, (k + 1) * w);
  xsDe.forEach((xs, r) => { for (const x of xs) for (let y = Math.max(0, Math.floor(ys[r]!)); y < Math.min(h, ys[r + 1]!); y++) b.fill(0, y * w + Math.max(0, Math.floor(x - 1.6 * e)), y * w + Math.min(w, Math.ceil(x + 1.6 * e) + 1)); });
  const lettres = taches(b, w, h).filter((c) => haut(c) > 0.4 * X && c.n > 0.05 * X * X).map((c) => { const u = c.t.map((v, i) => v + (i % 3 ? t.x0 : t.y0)); return { x0: c.x0 + t.x0, x1: c.x1 + t.x0, y0: c.y0 + t.y0, y1: c.y1 + t.y0, n: c.n, t: u }; });
  return { cases, lettres };
}

/** Garde l'écriture ; retire poussières, filets, codes QR et dessins. */
export function nettoyer(toutes: readonly Tache[], w: number, h: number): Encre {
  const file = pointilles(toutes, Math.max(w, h)); let ts = toutes.filter((t) => t.y0 > 0 && t.y1 < h && !file.has(t)); // une ligne coupée par le bord ne se lit pas
  const lettres = ts.filter((t) => haut(t) >= 7 && haut(t) < Math.max(h / 25, w / 30) && larg(t) < w / 15 && t.n > 14 && larg(t) > 1);
  // hauteur la plus fréquente parmi celles qui portent le plus d'encre : celle des petites lettres
  const H = new Float64Array(400); for (const t of lettres) H[Math.min(399, haut(t))]! += Math.min(haut(t), 40);
  let X = 12, best = 0; for (let i = 8; i < 398; i++) { const s = H[i - 1]! + H[i]! * 1.2 + H[i + 1]!; if (s > best) { best = s; X = i; } }
  const figures: Boite[] = [], tableaux: Boite[][][] = [];
  for (const t of ts.filter((t) => larg(t) >= 6 * X && haut(t) >= 1.7 * X)) { const g = grille(t, X); if (!g) continue; const z = englobe(g.cases.flat()), dans = ts.filter((c) => c !== t && haut(c) > 0.5 * X && haut(c) < 2.5 * X && larg(c) < 3 * X && mx(c) > z.x0 && mx(c) < z.x1 && my(c) > z.y0 && my(c) < z.y1); if (dans.length < 4) continue; tableaux.push(g.cases); ts = ts.filter((c) => c !== t).concat(g.lettres); }
  let gardees = ts.filter((t) => !(haut(t) > (larg(t) > 0.45 * X ? 14 : 9) * X && larg(t) < 1.4 * X) && !(larg(t) > 14 * X && haut(t) < 0.6 * X) && !((t.x0 < X || t.x1 > w - X) && haut(t) > 3 * X) && t.n > Math.max(3, 0.008 * X * X));
  // code QR : un amas carré, dense, fait de blocs
  const gros = gardees.filter((t) => haut(t) > 1.1 * X && larg(t) > 1.1 * X && Math.abs(haut(t) - larg(t)) < 0.25 * haut(t) && haut(t) < 6 * X), pres = voisinage(gardees, 4 * X);
  for (const t of gros) {
    if (figures.some((f) => proches(f, t, 0))) continue;
    let zone: Boite = t, amas: Tache[] = [];
    for (let k = 0; k < 12; k++) { const l = pres(zone, 0.3 * X); if (l.length === amas.length) break; amas = l; zone = englobe(l); if (larg(zone) > 14 * X) break; }
    const encre = amas.reduce((s, c) => s + c.n, 0) / (larg(zone) * haut(zone));
    if (haut(zone) > 2 * X && larg(zone) > 3 * X && larg(zone) < 14 * X && encre > 0.36 && amas.length > 6) figures.push(zone);
  }
  gardees = gardees.filter((t) => !figures.some((f) => proches(f, t, -0.05 * X)));
  // dessin : grand et creux ; un tableau n'y perd que ses filets, ses cases restent lues
  for (const t of gardees) if (haut(t) > 3.4 * X && larg(t) > 2.2 * X && !(haut(t) < 6 * X && larg(t) > 1.6 * haut(t) && t.n < 0.12 * larg(t) * haut(t) && contient(gardees, t))) figures.push({ x0: t.x0, y0: t.y0, x1: t.x1, y1: t.y1 });
  gardees = gardees.filter((t) => !(haut(t) > 3.4 * X && larg(t) > 2.2 * X && figures.some((f) => f.x0 === t.x0 && f.y0 === t.y0)));
  // poussière : petite et loin de toute lettre, ou seule sur sa ligne
  const corps = voisinage(gardees.filter((t) => haut(t) > 0.55 * X && haut(t) < (larg(t) < 0.9 * X ? 5 : 2.4) * X && larg(t) > 0.12 * X && t.n > 0.1 * X * X), 3 * X);
  gardees = gardees.filter((t) => {
    const grande = Math.max(haut(t), larg(t)) > 0.55 * X;
    if (!grande) return t.n > 0.012 * X * X && (corps(t, 0.8 * X, 0.7 * X).length > 0 || (t.n > 0.02 * X * X && corps(t, 1.7 * X, 0.05 * X).length > 0));
    return corps(t, 5.5 * X, 0.2 * X).length > 1 || (haut(t) < 2 * X && corps(t, 1.2 * X, 1.4 * X).length > 1);
  });
  return { w, h, X, taches: recoller(gardees, X), figures, tableaux };
}
const contient = (ts: readonly Tache[], r: Tache) => ts.some((t) => t !== r && haut(t) > 6 && t.x0 > r.x0 && t.x1 <= r.x1 + 4 && t.y0 >= r.y0 && t.y1 <= r.y1 + 4);

/** Un scan flou bouche les creux des lettres : on accentue ce qui dépasse de la moyenne d'à côté. */
export function accentuer(g: Gris, r: number, force: number): Gris {
  const { w, h, d } = g, m = new Float32Array(w * h), o = new Uint8Array(w * h), l = 2 * r + 1;
  for (let y = 0; y < h; y++) { const k = y * w; let s = 0; for (let x = -r; x <= r; x++) s += d[k + Math.min(w - 1, Math.max(0, x))]!; for (let x = 0; x < w; x++) { m[k + x] = s / l; s += d[k + Math.min(w - 1, x + r + 1)]! - d[k + Math.max(0, x - r)]!; } }
  const S = new Float32Array(w); for (let y = -r; y <= r; y++) { const k = Math.min(h - 1, Math.max(0, y)) * w; for (let x = 0; x < w; x++) S[x]! += m[k + x]!; }
  for (let y = 0; y < h; y++) { const k = y * w, a = Math.max(0, y - r) * w, b = Math.min(h - 1, y + r + 1) * w; for (let x = 0; x < w; x++) { const v = d[k + x]!; o[k + x] = Math.min(255, Math.max(0, v + force * (v - S[x]! / l))); S[x]! += m[b + x]! - m[a + x]!; } }
  return { w, h, d: o };
}

/** Largeur moyenne des bords de lettres, en points pour une page de 2 600 points de haut : une page nette est sous 1,2. */
function flou({ w, h, d }: Gris): number {
  let n = 0, s = 0;
  const suivre = (k: number, pas: number, fin: number) => { let v = d[k]!, avant = v < 90 ? 0 : v > 200 ? 2 : 1, long = 0; for (let i = 1; i < fin; i++) { v = d[(k += pas)]!; const c = v < 90 ? 0 : v > 200 ? 2 : 1; if (c === 1) { long++; continue; } if (c !== avant && avant !== 1) { n++; s += long; } avant = c; long = 0; } };
  for (let y = 0; y < h; y += 3) suivre(y * w, 1, w);
  for (let x = 0; x < w; x += 3) suivre(x, w, h);
  return ((s / Math.max(1, n)) * 2600) / Math.max(w, h);
}

/** Accentuation à donner à chacune des lectures d'une page ; rien pour une page nette. Un scan flou se lit aussi plus grand ; avec une encre pâle, −1 demande de suivre les déliés. */
export const forces = (g: Gris): number[] => (flou(g) <= 1.5 ? [] : pale(g) ? [-1, -1, -1, -1, -1] : [1.5, 2.5, 1, 2, 1.5]);

/** `force` : voir `forces`. */
/** `durete` : part du noir de l'encre voisine sous laquelle un gris est ignoré ; sans elle, la page décide. */
export function preparer(g0: Gris, force = 0, durete?: number): Encre & { gris: Gris } {
  const encre = (x: Gris) => { const b = binariser(x, durete); return force < 0 ? delies(x, b) : b; }, g = force > 0 ? accentuer(g0, Math.max(2, Math.round(Math.max(g0.w, g0.h) / 520)), force) : g0;
  let gris = g, ts = taches(encre(g), g.w, g.h), e = nettoyer(ts, g.w, g.h);
  const a = pente(e.taches, e.X);
  if (Math.abs(a) > 0.0035) { gris = tourner(g, a); ts = taches(encre(gris), g.w, g.h); e = nettoyer(ts, g.w, g.h); }
  return { ...e, gris };
}

/** La même page `k` fois plus grande. */
export function agrandir(g: Gris, k: number): Gris {
  if (k === 1) return g;
  const w = Math.round(g.w * k), h = Math.round(g.h * k), d = new Uint8Array(w * h);
  const xs = Float64Array.from({ length: w }, (_, x) => Math.min(g.w - 1.001, Math.max(0, (x + 0.5) / k - 0.5)));
  for (let y = 0; y < h; y++) {
    const fy = Math.min(g.h - 1.001, Math.max(0, (y + 0.5) / k - 0.5)), y0 = Math.floor(fy), b = fy - y0;
    for (let x = 0; x < w; x++) { const fx = xs[x]!, x0 = Math.floor(fx), a = fx - x0, i = y0 * g.w + x0, j = i + g.w; d[y * w + x] = (1 - b) * ((1 - a) * g.d[i]! + a * g.d[i + 1]!) + b * ((1 - a) * g.d[j]! + a * g.d[j + 1]!); }
  }
  return { w, h, d };
}

/** Image nette de l'écriture gardée, pour la lecture des mots. */
export function dessiner(e: { w: number; h: number; taches: readonly Tache[] }): Gris {
  const d = new Uint8Array(e.w * e.h).fill(255);
  for (const c of e.taches) for (let i = 0; i < c.t.length; i += 3) d.fill(0, c.t[i]! * e.w + c.t[i + 1]!, c.t[i]! * e.w + c.t[i + 2]!);
  return { w: e.w, h: e.h, d };
}

/** Morceau d'une tache entre deux colonnes. */
export function partie(t: Tache, a: number, z: number): Tache {
  const o: number[] = []; let n = 0, x0 = Infinity, x1 = 0, y0 = Infinity, y1 = 0;
  for (let i = 0; i < t.t.length; i += 3) { const u = Math.max(a, t.t[i + 1]!), v = Math.min(z, t.t[i + 2]!); if (v <= u) continue; o.push(t.t[i]!, u, v); n += v - u; x0 = Math.min(x0, u); x1 = Math.max(x1, v); y0 = Math.min(y0, t.t[i]!); y1 = Math.max(y1, t.t[i]! + 1); }
  return { x0, y0, x1, y1, n, t: o };
}
