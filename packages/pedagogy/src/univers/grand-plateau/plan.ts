/**
 * Les plateaux du Grand Plateau : quelles cases existent, où elles sont, lesquelles se touchent.
 * Une case est un simple numéro, ligne après ligne. Le navigateur dessine avec les mêmes fonctions
 * que le serveur arbitre. Pur, sans secret.
 */
export type Forme = "carre" | "ruche" | "colline" | "mur";
/** `carre` : quatre voisines. `ruche` : lignes décalées, six voisines. `colline` : un grand hexagone de rayon `w`. `mur` : un appareil de blocs, vu de face. */
export type Carte = { forme: Forme; w: number; h: number };
export const carre = (w: number, h = w): Carte => ({ forme: "carre", w, h });

type XY = { x: number; y: number };
/** Cases d'une colline : coordonnées axiales, du haut vers le bas. */
const axial = (R: number) => { const out: [number, number][] = []; for (let r = -R; r <= R; r++) for (let q = Math.max(-R, -r - R); q <= Math.min(R, -r + R); q++) out.push([q, r]); return out; };
const keep = new Map<string, { xy: XY[]; near: number[][]; around: number[][] }>();

function build(c: Carte): { xy: XY[]; near: number[][]; around: number[][] } {
  if (c.forme === "colline") {
    const all = axial(c.w), at = new Map(all.map(([q, r], i) => [`${q},${r}`, i])), near = all.map(([q, r]) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].flatMap(([a, b]) => { const i = at.get(`${q + a!},${r + b!}`); return i === undefined ? [] : [i]; }).sort((x, y) => x - y));
    return { xy: all.map(([q, r]) => ({ x: q + r / 2, y: r * (Math.sqrt(3) / 2) })), near, around: near };
  }
  const n = c.w * c.h, get = (x: number, y: number) => (x < 0 || y < 0 || x >= c.w || y >= c.h ? [] : [y * c.w + x]), cells = Array.from({ length: n }, (_, i) => ({ x: i % c.w, y: Math.floor(i / c.w) }));
  if (c.forme === "carre") {
    const near = cells.map(({ x, y }) => [...get(x, y - 1), ...get(x - 1, y), ...get(x + 1, y), ...get(x, y + 1)]);
    return { xy: cells, near, around: cells.map(({ x, y }) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].flatMap((a) => (a || b ? get(x + a, y + b) : [])))) };
  }
  // ruche et mur : les lignes impaires avancent d'une demi-case
  const near = cells.map(({ x, y }) => { const o = y % 2 ? 0 : -1; return [...get(x + o, y - 1), ...get(x + o + 1, y - 1), ...get(x - 1, y), ...get(x + 1, y), ...get(x + o, y + 1), ...get(x + o + 1, y + 1)]; });
  return { xy: cells.map(({ x, y }) => ({ x: x + (y % 2) / 2, y: c.forme === "mur" ? y : y * (Math.sqrt(3) / 2) })), near, around: near };
}
const of = (c: Carte) => { const k = `${c.forme}${c.w}x${c.h}`; let v = keep.get(k); if (!v) keep.set(k, (v = build(c))); return v; };
/** Centre de chaque case, en largeurs de case. */
export const centres = (c: Carte): readonly XY[] => of(c).xy;
/** Cases qui se touchent par un côté. */
export const voisines = (c: Carte): readonly (readonly number[])[] => of(c).near;
/** Cases qui se touchent, coins compris. */
export const autour = (c: Carte): readonly (readonly number[])[] => of(c).around;
export const taille = (c: Carte) => of(c).xy.length;

/** Case libre ; rocher : ni libre, ni à personne. */
export const LIBRE = -1, ROCHER = -2, /** Emplacement sous l'eau, à La Reconstruction. */ NOYE = -3;
export type Groupe = { own: number; cells: number[]; /** Cases libres qui le touchent. */ libertes: number[] };
/** Les groupes de pierres d'une même couleur qui se tiennent, par les côtés, ou aussi par les coins. */
export function groupes(c: Carte, own: readonly number[], corners = false): Groupe[] {
  const near = corners ? autour(c) : voisines(c), seen = new Set<number>(), out: Groupe[] = [];
  own.forEach((o, i) => {
    if (o < 0 || seen.has(i)) return;
    const cells = [i], free = new Set<number>(); seen.add(i);
    for (const x of cells) for (const y of near[x]!) if (own[y] === o) { if (!seen.has(y)) { seen.add(y); cells.push(y); } } else if (own[y] === LIBRE) free.add(y);
    out.push({ own: o, cells: cells.sort((a, b) => a - b), libertes: [...free].sort((a, b) => a - b) });
  });
  return out;
}
/** À qui revient chaque case libre : à la couleur qui la touche par deux côtés au moins, si aucune autre ne la touche. Sinon LIBRE. */
export function clairieres(c: Carte, own: readonly number[]): number[] {
  const near = voisines(c);
  return own.map((o, i) => { if (o !== LIBRE) return LIBRE; const who = near[i]!.flatMap((j) => (own[j]! >= 0 ? [own[j]!] : [])); return who.length >= 2 && who.every((x) => x === who[0]) ? who[0]! : LIBRE; });
}

/** Les pouvoirs des Zones spéciales, dans l'ordre des textes. */
export const POUVOIRS = ["source", "pont", "phare", "forge", "eboulis", "miroir"] as const;
export type Pouvoir = (typeof POUVOIRS)[number];
/** Les pièces de La Conquête chronométrée et du Territoire partagé : la case touchée, puis les autres, tournées d'un quart de tour. */
export const PIECES = [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [1, 0], [0, 1]]] as const;
/** Les cases d'une pièce posée en `at` ; null si elle dépasse du plateau. */
export function piece(c: Carte, at: number, taille: number, sens: number): number[] | null {
  const x = at % c.w, y = Math.floor(at / c.w), out: number[] = [];
  for (const [a, b] of PIECES[taille - 1]!) { let p = [a, b] as [number, number]; for (let k = 0; k < sens; k++) p = [-p[1], p[0]]; const u = x + p[0], v = y + p[1]; if (u < 0 || v < 0 || u >= c.w || v >= c.h) return null; out.push(v * c.w + u); }
  return out;
}

/** Ce qui va bouger sur Le Plateau vivant : une ligne ou une colonne qui glisse, un carré qui tourne. */
export type Mouvement = { k: "ligne"; i: number; d: 1 | -1 } | { k: "colonne"; i: number; d: 1 | -1 } | { k: "tour"; x: number; y: number; n: number; d: 1 | -1 };
/** Où va chaque case : `out[i]` est la nouvelle place de ce qui était en `i`. */
export function bouge(c: Carte, m: Mouvement): number[] {
  const out = Array.from({ length: c.w * c.h }, (_, i) => i);
  if (m.k === "ligne") for (let x = 0; x < c.w; x++) out[m.i * c.w + x] = m.i * c.w + ((x + m.d + c.w) % c.w);
  else if (m.k === "colonne") for (let y = 0; y < c.h; y++) out[y * c.w + m.i] = ((y + m.d + c.h) % c.h) * c.w + m.i;
  else for (let b = 0; b < m.n; b++) for (let a = 0; a < m.n; a++) { const [u, v] = m.d > 0 ? [m.n - 1 - b, a] : [b, m.n - 1 - a]; out[(m.y + b) * c.w + m.x + a] = (m.y + v!) * c.w + m.x + u!; }
  return out;
}

/** Les trois gestes du Duel des stratèges, et le grade le plus haut du vieux Socle. */
export const GESTES = ["poser", "contrer", "relier"] as const;
export type Geste = (typeof GESTES)[number];
export const GRADES = 9;
