/**
 * Exercices graphiques où l'on cherche : placer un point qui respecte des
 * conditions (souvent plusieurs réponses), repérer sur une courbe, remplir un
 * tableau de signes, choisir une région du plan, délimiter une aire, compléter
 * un arbre. Corrigés par boards-plus.ts, en calcul exact.
 *
 * Chaque générateur travaille une compétence déjà au programme (PLATEAU_BASE).
 */
import { type ShapeRule, type ShapeSpec, type SignsSpec, type SpotsSpec, type TracedCurve, type TreeSpec, curveArea, curveValue, placed, polygonArea2, probText, rootText, shapeIssue } from "../boards-plus";
import { type Coeffs, curveText } from "../boards";
import { type Body, type Ctx, type Gen, type Rng, Q, distinct, formatQ, gcd, plus, poly, q, z } from "./core";
import type { BaseName } from "./registry";

export type P = { x: number; y: number };
const G6 = { xmin: -6, xmax: 6, ymin: -6, ymax: 6 };
const G8 = { xmin: 0, xmax: 9, ymin: 0, ymax: 8 };
const fq = (x: Q) => formatQ(x);
const S = (x: Q | number) => (typeof x === "number" ? q(x) : x).toString();
export const pt = (p: P, c: Ctx) => (c.l === "en" ? `(${z(p.x)}, ${z(p.y)})` : `(${z(p.x)} ; ${z(p.y)})`);
export const at = (n: string, p: P, c: Ctx) => `${n}${pt(p, c)}`;
export const add = (a: P, b: P, k = 1): P => ({ x: a.x + k * b.x, y: a.y + k * b.y });
export const vec = (a: P, b: P): P => ({ x: b.x - a.x, y: b.y - a.y });
export const same = (a: P, b: P) => a.x === b.x && a.y === b.y;
type Grid = typeof G6;
export const inside = (p: P, g: Grid = G6) => Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= g.xmin && p.x <= g.xmax && p.y >= g.ymin && p.y <= g.ymax;
export const cell = (r: Rng, m = 5): P => ({ x: r.int(-m, m), y: r.int(-m, m) });
/** Cherche un tirage qui convient ; un générateur sans issue est une erreur de programme. */
export function until<T>(draw: () => T | null): T { for (let i = 0; i < 4000; i++) { const x = draw(); if (x !== null) return x; } throw new Error("tirage impossible"); }

// ───────── figures ─────────

type Fig = { fixed: Record<string, P>; free: Record<string, P>; rules: ShapeRule[]; sides?: string[]; fill?: string; arrows?: string[]; pit?: [P[], string][]; grid?: Grid };
/** Points donnés, points à placer (avec une figure juste) ; le départ n'est jamais déjà la réponse. */
export function figure(r: Rng, f: Fig): { input: "shape"; spec: ShapeSpec } {
  const grid = f.grid ?? G6, names = Object.keys(f.free), sample = names.map((n) => f.free[n]!), split = (s: string): [string, string] => { const m = /^([A-Z]′?)([A-Z]′?)$/.exec(s)!; return [m[1]!, m[2]!]; };
  const make = (start: P[]): ShapeSpec => ({
    type: "SHAPE", grid, points: [...Object.entries(f.fixed).map(([name, p]) => ({ name, ...p, free: false })), ...names.map((name, i) => ({ name, ...start[i]!, free: true }))],
    sides: (f.sides ?? []).map(split), fill: f.fill ? [...f.fill] : [], arrows: (f.arrows ?? []).map(split), rules: f.rules, sample,
    pitfalls: (f.pit ?? []).filter(([ps]) => ps.every((p) => inside(p, grid)) && !ps.every((p, i) => same(p, sample[i]!))).map(([ps, why]) => ({ at: ps, why })),
  });
  const ok = (s: ShapeSpec, ps: P[]) => { const m = placed(s, ps); return f.rules.every((x) => shapeIssue(x, m, (a) => a) === null); };
  if (!ok(make(sample), sample)) throw new Error("figure modèle fausse");
  const start = until(() => {
    const ps = names.map(() => ({ x: r.int(grid.xmin + 1, grid.xmax - 1), y: r.int(grid.ymin + 1, grid.ymax - 1) })), all = [...Object.values(f.fixed), ...ps];
    return ps.some((p) => all.some((o) => o !== p && Math.hypot(p.x - o.x, p.y - o.y) < 1.5)) || ok(make(ps), ps) ? null : ps;
  });
  return { input: "shape", spec: make(start) };
}
/** Deux points distincts, écartés d'au moins `gap`. */
const twoPts = (r: Rng, m: number, gap: number, ok: (a: P, b: P) => boolean = () => true): [P, P] => until(() => { const a = cell(r, m), b = cell(r, m); return Math.hypot(a.x - b.x, a.y - b.y) >= gap && ok(a, b) ? [a, b] as [P, P] : null; });
export const only = (n: string, p: P): ShapeRule => ({ k: "at", p: n, ...p });

// ───────── courbes ─────────

export const trace = (cs: (Q | number)[]): TracedCurve => ({ coeffs: cs.map(S) });
const fx = (cs: Coeffs, f = "f") => curveText(cs).replace(/^y =/, `${f}(x) =`);
const quad = (a: Q, h: number, k: number): Coeffs => [a.mul(q(h * h)).add(q(k)), a.mul(q(-2 * h)), a];
export function spots(s: Omit<SpotsSpec, "type" | "grid" | "expected"> & { expected: (Q | number)[]; grid?: Grid }): { input: "spots"; spec: SpotsSpec } {
  return { input: "spots", spec: { type: "SPOTS", ...s, grid: s.grid ?? G6, expected: s.expected.map(S) } };
}
const list = (xs: (Q | number)[], c: Ctx) => xs.map((x) => `x = ${fq(typeof x === "number" ? q(x) : x)}`).join(c.t(" et ", " and "));

// ───────── tableaux ─────────

type Row = SignsSpec["rows"][number];
/** Ligne de signes d'un facteur (x − r) ou (r − x) sur les bornes `at`. */
const factorCells = (root: number, up: boolean, at: readonly number[]): string[] => Array.from({ length: 2 * at.length + 1 }, (_, i) => {
  if (i % 2) return at[(i - 1) / 2] === root ? "0" : "|";
  const right = i / 2 > at.indexOf(root); return right === up ? "+" : "-";
});
const product = (rows: readonly string[][], bars: readonly boolean[]): string[] => rows[0]!.map((_, i) => {
  const cs = rows.map((r) => r[i]!);
  if (i % 2) { const k = cs.findIndex((x, j) => x === "0" && bars[j]); return k >= 0 ? "!" : cs.includes("0") ? "0" : "|"; }
  return cs.filter((x) => x === "-").length % 2 ? "-" : "+";
});
const signs = (xs: readonly number[], rows: Row[], c: Ctx): { input: "signs"; spec: SignsSpec } => ({ input: "signs", spec: { type: "SIGNS", xs: ["−∞", ...xs.map(z), c.t("+∞", "+∞")], rows } });
const factorText = (root: number, up: boolean) => (up ? (root === 0 ? "x" : `x ${plus(-root)}`) : root === 0 ? "−x" : `${z(root)} − x`);
const inPar = (s: string) => (s === "x" ? s : `(${s})`);
const factorWhy = (root: number, up: boolean, c: Ctx) => c.t(`${factorText(root, up)} s'annule en ${z(root)} ; il est ${up ? "négatif avant, positif après" : "positif avant, négatif après"}, car le coefficient de x est ${up ? "positif" : "négatif"}.`, `${factorText(root, up)} is zero at ${z(root)}; it is ${up ? "negative before and positive after" : "positive before and negative after"}, because the coefficient of x is ${up ? "positive" : "negative"}.`);
const ruleProd = (c: Ctx) => c.t("Compte les facteurs négatifs de la colonne : un nombre pair donne +, un nombre impair donne −.", "Count the negative factors in the column: an even number gives +, an odd number gives −.");
const allGiven = (cs: string[], g: boolean) => cs.map(() => g);

// ───────── régions ─────────

type Half = { a: number; b: number; c: number; rel: "≤" | "≥" };
const halfText = ({ a, b, c, rel }: Half) => {
  const k = (n: number, v: string) => (n === 1 ? v : n === -1 ? `−${v}` : `${z(n)}${v}`);
  return `${a === 0 ? k(b, "y") : b === 0 ? k(a, "x") : `${k(a, "x")} ${b < 0 ? "−" : "+"} ${k(Math.abs(b), "y")}`} ${rel} ${z(c)}`;
};
const holdsAt = (h: Half, p: P) => (h.rel === "≤" ? h.a * p.x + h.b * p.y < h.c : h.a * p.x + h.b * p.y > h.c);
/** Points à coordonnées entières bien à l'intérieur de la région. */
const innerPoints = (hs: Half[], g: Grid) => { const out: P[] = []; for (let x = g.xmin; x <= g.xmax; x++) for (let y = g.ymin; y <= g.ymax; y++) if (hs.every((h) => holdsAt(h, { x, y }))) out.push({ x, y }); return out; };

function demiPlans(r: Rng, d: number, c: Ctx): Body {
  const n = d === 1 ? 2 : d === 2 ? 2 : 3;
  const hs = until(() => {
    const out: Half[] = [];
    for (let i = 0; i < n; i++) {
      const simple = d === 1 || (d === 3 && i > 0 && r.int(0, 1) === 0);
      const [a, b] = simple ? r.pick([[1, 0], [0, 1]] as const) : r.pick([[1, 1], [2, 1], [1, 2], [1, -1], [2, -1], [-1, 2], [3, 2]] as const);
      out.push({ a, b, c: r.int(-4, 6), rel: r.pick(["≤", "≥"] as const) });
    }
    if (out.some((h, i) => out.some((o, k) => k > i && h.a * o.b === h.b * o.a))) return null; // droites parallèles : écartées
    const cut = (h: Half) => { let lo = false, hi = false; for (const x of [-6, 6]) for (const y of [-6, 6]) { const v = h.a * x + h.b * y; if (v < h.c - 3) lo = true; if (v > h.c + 3) hi = true; } return lo && hi; };
    const k = innerPoints(out, G6).length;
    return out.every(cut) && k >= 6 && k <= 60 ? out : null;
  });
  const origin = hs.find((h) => h.c !== 0) ?? hs[0]!, O = origin.c !== 0 ? { x: 0, y: 0 } : { x: 1, y: 0 };
  const v = origin.a * O.x + origin.b * O.y, ok = holdsAt(origin, O), one = innerPoints(hs, G6)[0]!;
  return {
    statement: c.t(`On cherche les points (x ; y) qui vérifient à la fois : ${hs.map(halfText).join(" ; ")}.`, `Find the points (x, y) for which all of these hold: ${hs.map(halfText).join(" and ")}.`),
    question: c.t("Touche la région du plan où toutes ces inéquations sont vraies.", "Tap the region of the plane where every inequality holds."),
    input: "region", spec: { type: "REGION", grid: G6, lines: hs.map((h) => ({ ...h, text: halfText(h) })) },
    solution: [
      c.t("Chaque inéquation partage le plan en deux, le long de sa droite. Un seul point test dit quel côté garder.", "Each inequality cuts the plane in two along its line. One test point tells you which side to keep."),
      c.t(`Pour ${halfText(origin)}, avec le point ${pt(O, c)} : ${z(v)} ${origin.rel} ${z(origin.c)} est ${ok ? "vrai, on garde son côté" : "faux, on garde l'autre côté"}.`, `For ${halfText(origin)}, with the point ${pt(O, c)}: ${z(v)} ${origin.rel} ${z(origin.c)} is ${ok ? "true, so keep its side" : "false, so keep the other side"}.`),
      c.t(`La région cherchée est commune à tous les bons côtés ; elle contient par exemple ${pt(one, c)}.`, `The region you want is shared by all the right sides; it contains ${pt(one, c)}, for example.`),
    ],
    hints: [c.t("Teste (0 ; 0) dans chaque inéquation, sauf si la droite passe par l'origine.", "Test (0, 0) in each inequality, unless the line goes through the origin."), c.t("Une fois la région choisie, vérifie un de ses points dans toutes les inéquations.", "Once you have a region, check one of its points in every inequality.")],
  };
}

// ───────── arbres ─────────

const treeWhy = (c: Ctx, first: readonly [string, string]) => ({
  comp: c.t("les deux branches d'un même nœud font 1 à elles deux.", "the two branches from one point add up to 1."),
  given: (k: 0 | 1) => c.t(`cette branche part de « ${first[k]} » : on compte seulement parmi ces cas-là.`, `this branch starts from "${first[k]}": count only among those cases.`),
});
export function tree(r: Rng, o: { first: [string, string]; second: [string, string]; probs: Q[]; given: number[]; show: "frac" | "dec"; extra: Q[]; why: string[] }): { input: "tree"; spec: TreeSpec } {
  const need = o.probs.filter((_, i) => !o.given.includes(i)).map(S), seen = new Set(need), extra = o.extra.filter((x) => x.sign() > 0 && x.cmp(q(1)) < 0).map(S).filter((x) => !seen.has(x) && seen.add(x)).slice(0, Math.max(1, 6 - new Set(need).size));
  return { input: "tree", spec: { type: "TREE", first: o.first, second: o.second, probs: o.probs.map(S), given: o.probs.map((_, i) => o.given.includes(i)), tiles: r.shuffle([...new Set([...need, ...extra])]), show: o.show, why: o.why } };
}

export const plateaux = {
  /** Milieu, symétrique, puis triangle isocèle d'aire donnée. */
  "figure-milieu": (r, d, c) => {
    if (d < 3) {
      const [A, B] = twoPts(r, 5, 3, (a, b) => (a.x + b.x) % 2 === 0 && (a.y + b.y) % 2 === 0 && a.x !== b.x), Mi = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      if (d === 1) return {
        statement: c.t(`On donne ${at("A", A, c)} et ${at("B", B, c)}.`, `You are given ${at("A", A, c)} and ${at("B", B, c)}.`), question: c.t("Place M, le milieu de [AB].", "Place M, the midpoint of AB."),
        ...figure(r, { fixed: { A, B }, free: { M: Mi }, rules: [only("M", Mi)], sides: ["AB"], pit: [[[vec(A, B)], c.t("Tu as soustrait les coordonnées : cela donne le déplacement de A à B, pas le milieu. Il faut la moyenne.", "You subtracted the coordinates: that gives the move from A to B, not the midpoint. Take the mean.")], [[add(A, B)], c.t("Tu as ajouté les coordonnées sans diviser par 2.", "You added the coordinates but did not divide by 2.")]] }),
        solution: [c.t("Le milieu a pour coordonnées les moyennes : (x_A + x_B)/2 et (y_A + y_B)/2.", "The midpoint's coordinates are the means: (x_A + x_B)/2 and (y_A + y_B)/2.").replace(/_/g, ""), `x = (${z(A.x)} ${plus(B.x)})/2 = ${z(Mi.x)}`, `y = (${z(A.y)} ${plus(B.y)})/2 = ${z(Mi.y)}`, at("M", Mi, c)],
        hints: [c.t("Le milieu est à mi-chemin sur chaque axe : fais la moyenne des abscisses, puis celle des ordonnées.", "The midpoint is halfway along each axis: take the mean of the x's, then of the y's."), c.t("Compte les carreaux de A à B, puis fais la moitié du chemin.", "Count the squares from A to B, then go half of the way.")],
      } satisfies Body;
      return {
        statement: c.t(`On donne ${at("A", A, c)} et ${at("M", Mi, c)}. M est le milieu de [AB].`, `You are given ${at("A", A, c)} and ${at("M", Mi, c)}. M is the midpoint of AB.`), question: c.t("Place le point B.", "Place point B."),
        ...figure(r, { fixed: { A, M: Mi }, free: { B }, rules: [only("B", B)], sides: ["AB"], pit: [[[{ x: (A.x + Mi.x) / 2, y: (A.y + Mi.y) / 2 }], c.t("Tu as pris le milieu de [AM]. Ici M est déjà le milieu : B est de l'autre côté.", "You took the midpoint of AM. Here M is already the midpoint: B is on the other side.")]] }),
        solution: [c.t("De A à M, puis encore le même chemin de M à B.", "Go from A to M, then the same way again from M to B."), c.t(`De A à M : ${pt(vec(A, Mi), c)}.`, `From A to M: ${pt(vec(A, Mi), c)}.`), c.t(`Donc B = M + ce déplacement : ${at("B", B, c)}.`, `So B = M + that move: ${at("B", B, c)}.`)],
        hints: [c.t("B est le symétrique de A par rapport à M.", "B is the reflection of A in M."), c.t("Compte les carreaux de A à M et recommence à partir de M.", "Count the squares from A to M and repeat from M.")],
      } satisfies Body;
    }
    const w = r.pick([4, 6]), x0 = r.int(-5, 5 - w), y0 = r.int(-3, 3), A = { x: x0, y: y0 }, B = { x: x0 + w, y: y0 };
    const h = r.pick([2, 3, 4, 5].filter((k) => y0 + k <= 6 || y0 - k >= -6)), up = y0 + h <= 6, C = { x: x0 + w / 2, y: up ? y0 + h : y0 - h }, area = (w * h) / 2;
    return {
      statement: c.t(`On donne ${at("A", A, c)} et ${at("B", B, c)}.`, `You are given ${at("A", A, c)} and ${at("B", B, c)}.`), question: c.t(`Place C pour que ABC soit isocèle en C (CA = CB), avec une aire de ${area} carreaux.`, `Place C so that ABC is isosceles at C (CA = CB) with an area of ${area} squares.`),
      ...figure(r, { fixed: { A, B }, free: { C }, rules: [{ k: "iso", at: "C", b: "A", c: "B" }, { k: "area", of: ["A", "B", "C"], value: S(area) }], sides: ["AB", "BC", "CA"], fill: "ABC" }),
      solution: [c.t(`CA = CB : C est sur la médiatrice de [AB], donc x = ${z(C.x)}.`, `CA = CB: C is on the perpendicular bisector of AB, so x = ${z(C.x)}.`), c.t(`Aire = base × hauteur / 2 : ${w} × h / 2 = ${area}, donc h = ${h}.`, `Area = base × height / 2: ${w} × h / 2 = ${area}, so h = ${h}.`), c.t(`Par exemple ${at("C", C, c)} ; l'autre côté de [AB] convient aussi.`, `For example ${at("C", C, c)}; the other side of AB works too.`)],
      hints: [c.t("Tous les points à égale distance de A et de B sont sur une même droite : laquelle ?", "All points at the same distance from A and B lie on one line: which one?"), c.t("La base [AB] est connue : cherche la hauteur qui donne la bonne aire.", "The base AB is known: find the height that gives the right area.")],
    } satisfies Body;
  },

  /** Triangle, triangle rectangle, puis parallélogramme d'aire imposée : plusieurs figures conviennent. */
  "figure-aire": (r, d, c) => {
    const w = r.int(3, 6), x0 = r.int(0, 9 - w), y0 = r.int(1, 3), A = { x: x0, y: y0 }, B = { x: x0 + w, y: y0 };
    const st = c.t(`On donne ${at("A", A, c)} et ${at("B", B, c)}. Un carreau vaut 1.`, `You are given ${at("A", A, c)} and ${at("B", B, c)}. One square has area 1.`);
    if (d === 3) {
      const h = r.int(2, Math.min(5, 8 - y0)), sh = r.int(0, 9 - x0 - w), D = { x: x0 + sh, y: y0 + h }, C = { x: D.x + w, y: D.y };
      return {
        statement: st, question: c.t(`Place C et D pour que ABCD soit un parallélogramme d'aire ${w * h}.`, `Place C and D so that ABCD is a parallelogram of area ${w * h}.`),
        ...figure(r, { grid: G8, fixed: { A, B }, free: { C, D }, rules: [{ k: "para", of: ["A", "B", "C", "D"] }, { k: "area", of: ["A", "B", "C", "D"], value: S(w * h) }], sides: ["AB", "BC", "CD", "DA"], fill: "ABCD" }),
        solution: [c.t(`Aire d'un parallélogramme = base × hauteur : ${w} × h = ${w * h}, donc h = ${h}.`, `Area of a parallelogram = base × height: ${w} × h = ${w * h}, so h = ${h}.`), c.t(`[DC] est parallèle à [AB], de même longueur ${w}, à ${h} carreaux de haut.`, `DC is parallel to AB, with the same length ${w}, ${h} squares away.`), c.t(`Par exemple ${at("C", C, c)} et ${at("D", D, c)}. Glisser [DC] vers la gauche ou la droite ne change pas l'aire.`, `For example ${at("C", C, c)} and ${at("D", D, c)}. Sliding DC left or right does not change the area.`)],
        hints: [c.t("La hauteur seule compte : l'inclinaison des côtés ne change pas l'aire.", "Only the height matters: leaning the sides does not change the area."), c.t("De D à C, on avance comme de A à B.", "Going from D to C is the same move as from A to B.")],
      } satisfies Body;
    }
    const h = until(() => { const k = r.int(2, 8 - y0); return (w * k) % 2 === 0 || d === 2 ? k : null; }), area = q(w * h, 2), C = d === 2 ? { x: x0, y: y0 + h } : { x: r.int(x0, x0 + w), y: y0 + h };
    const twice = { x: C.x, y: y0 + h / 2 };
    return {
      statement: st, question: d === 1 ? c.t(`Place C pour que le triangle ABC ait une aire de ${fq(area)} carreaux.`, `Place C so that triangle ABC has an area of ${fq(area)} squares.`) : c.t(`Place C pour que ABC soit rectangle en A, avec une aire de ${fq(area)}.`, `Place C so that ABC has a right angle at A and an area of ${fq(area)}.`),
      ...figure(r, { grid: G8, fixed: { A, B }, free: { C }, rules: [...(d === 2 ? [{ k: "right", at: "A", b: "B", c: "C" } as const] : []), { k: "area", of: ["A", "B", "C"], value: S(area) }], sides: ["AB", "BC", "CA"], fill: "ABC", pit: d === 2 && h % 2 === 0 ? [[[twice], c.t("Tu as calculé base × hauteur sans diviser par 2 : un triangle est la moitié d'un rectangle.", "You worked out base × height without halving: a triangle is half of a rectangle.")]] : [] }),
      solution: [c.t(`Aire d'un triangle = base × hauteur / 2. Ici ${w} × h / 2 = ${fq(area)}, donc h = ${h}.`, `Area of a triangle = base × height / 2. Here ${w} × h / 2 = ${fq(area)}, so h = ${h}.`), d === 1 ? c.t(`C est donc à ${h} carreaux de la droite (AB), n'importe où sur cette hauteur : par exemple ${at("C", C, c)}.`, `So C is ${h} squares from line AB, anywhere at that height: for example ${at("C", C, c)}.`) : c.t(`L'angle droit en A impose la verticale de A : ${at("C", C, c)}.`, `The right angle at A puts C straight above A: ${at("C", C, c)}.`)],
      hints: [c.t("Prends [AB] comme base et cherche la hauteur.", "Take AB as the base and look for the height."), c.t("Le triangle est la moitié d'un rectangle de même base et de même hauteur.", "The triangle is half of a rectangle with the same base and height.")],
    } satisfies Body;
  },

  /** Construire un angle droit sur un quadrillage, avec la réciproque de Pythagore comme juge. */
  "figure-rectangle": (r, d, c) => {
    const v = d === 1 ? r.pick([{ x: 2, y: 1 }, { x: 3, y: 0 }, { x: 0, y: 3 }, { x: 1, y: 1 }, { x: 4, y: 0 }, { x: 2, y: 2 }]) : r.pick([{ x: 3, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 2 }, { x: 1, y: 3 }, { x: 4, y: 1 }, { x: 2, y: -1 }, { x: 3, y: -2 }]);
    const { A, B, C } = until(() => { const a = cell(r, 3), b = add(a, v), k = d === 3 ? r.pick([1, -1]) : r.pick([1, -1, 2, -2]), e = add(a, { x: -v.y * k, y: v.x * k }); return inside(b) && inside(e) ? { A: a, B: b, C: e } : null; });
    const u = vec(A, C), n = v.x * v.x + v.y * v.y, m = u.x * u.x + u.y * u.y;
    return {
      statement: c.t(`On donne ${at("A", A, c)} et ${at("B", B, c)}.`, `You are given ${at("A", A, c)} and ${at("B", B, c)}.`), question: d === 3 ? c.t("Place C pour que ABC soit rectangle et isocèle en A.", "Place C so that ABC has a right angle at A and AB = AC.") : c.t("Place C pour que ABC soit rectangle en A.", "Place C so that ABC has a right angle at A."),
      ...figure(r, { fixed: { A, B }, free: { C }, rules: [{ k: "right", at: "A", b: "B", c: "C" }, ...(d === 3 ? [{ k: "iso", at: "A", b: "B", c: "C" } as const] : [])], sides: ["AB", "BC", "CA"], fill: "ABC" }),
      solution: [c.t(`De A à B, on fait ${pt(v, c)}. Pour tourner d'un quart de tour, on échange les deux nombres et on change un signe.`, `From A to B the move is ${pt(v, c)}. For a quarter turn, swap the two numbers and change one sign.`), c.t(`Par exemple ${pt(u, c)} à partir de A : ${at("C", C, c)}.`, `For example ${pt(u, c)} from A: ${at("C", C, c)}.`), c.t(`On vérifie avec Pythagore : AB² + AC² = ${n} + ${m} = ${n + m} = BC².`, `Check with Pythagoras: AB² + AC² = ${n} + ${m} = ${n + m} = BC².`)],
      hints: [c.t("Un quart de tour transforme « 3 à droite, 1 en haut » en « 1 à gauche, 3 en haut ».", "A quarter turn changes \"3 right, 1 up\" into \"1 left, 3 up\"."), c.t("Vérifie : l'angle en A est droit si AB² + AC² = BC².", "Check: the angle at A is a right angle if AB² + AC² = BC².")],
    } satisfies Body;
  },

  /** Même déplacement, parallélogramme, puis combinaison de vecteurs. */
  "figure-vecteur": (r, d, c) => {
    const { A, B, C, D } = until(() => { const [a, b] = twoPts(r, 5, 2), e = cell(r, 5), v = vec(a, b), w = vec(a, e); if (v.x * w.y === v.y * w.x) return null; const f = d === 1 ? add(e, v) : d === 2 ? add(a, vec(b, e)) : add(add(a, v, 2), w, -1); return inside(f) && !same(f, a) && !same(f, b) && !same(f, e) ? { A: a, B: b, C: e, D: f } : null; });
    const v = vec(A, B), w = vec(A, C), st = c.t(`On donne ${at("A", A, c)}, ${at("B", B, c)} et ${at("C", C, c)}.`, `You are given ${at("A", A, c)}, ${at("B", B, c)} and ${at("C", C, c)}.`);
    if (d === 1) return {
      statement: st, question: c.t("Place D pour que le vecteur CD soit égal au vecteur AB.", "Place D so that vector CD equals vector AB."),
      ...figure(r, { fixed: { A, B, C }, free: { D }, rules: [only("D", D)], arrows: ["AB", "CD"], pit: [[[add(C, v, -1)], c.t("Bonne longueur, mais ta flèche part dans l'autre sens : c'est le vecteur BA.", "Right length, but your arrow points the other way: that is vector BA.")]] }),
      solution: [c.t(`Vecteur AB : ${pt(v, c)}, soit « arrivée − départ ».`, `Vector AB is ${pt(v, c)}: "end − start".`), c.t(`On fait le même déplacement à partir de C : ${at("D", D, c)}.`, `Make the same move from C: ${at("D", D, c)}.`)],
      hints: [c.t("Compte les carreaux de A à B : tant à droite ou à gauche, tant en haut ou en bas.", "Count the squares from A to B: so many right or left, so many up or down."), c.t("Recommence exactement le même chemin à partir de C.", "Repeat exactly the same move from C.")],
    } satisfies Body;
    if (d === 2) return {
      statement: st, question: c.t("Place D pour que ABCD soit un parallélogramme (attention à l'ordre des lettres).", "Place D so that ABCD is a parallelogram (mind the order of the letters)."),
      ...figure(r, { fixed: { A, B, C }, free: { D }, rules: [only("D", D)], sides: ["AB", "BC", "CD", "DA"], fill: "ABCD", pit: [[[add(C, v)], c.t("Ton parallélogramme est ABDC : en suivant A, B, C, D, les côtés se croisent. Il faut vecteur AD = vecteur BC.", "Your parallelogram is ABDC: following A, B, C, D the sides cross. You need vector AD = vector BC.")], [[add(B, vec(C, A))], c.t("Tu as construit ADBC. Dans ABCD, D est relié à C et à A.", "You built ADBC. In ABCD, D is joined to C and to A.")]] }),
      solution: [c.t("ABCD parallélogramme : vecteur AD = vecteur BC.", "ABCD is a parallelogram: vector AD = vector BC."), c.t(`Vecteur BC : ${pt(vec(B, C), c)}.`, `Vector BC is ${pt(vec(B, C), c)}.`), c.t(`On l'ajoute à A : ${at("D", D, c)}.`, `Add it to A: ${at("D", D, c)}.`)],
      hints: [c.t("Suis le tour A → B → C → D → A : les côtés ne doivent pas se croiser.", "Go round A → B → C → D → A: the sides must not cross."), c.t("De A à D, on fait le même déplacement que de B à C.", "The move from A to D is the same as from B to C.")],
    } satisfies Body;
    return {
      statement: st, question: c.t("Place D tel que : vecteur AD = 2 × vecteur AB − vecteur AC.", "Place D so that: vector AD = 2 × vector AB − vector AC."),
      ...figure(r, { fixed: { A, B, C }, free: { D }, rules: [only("D", D)], arrows: ["AB", "AC", "AD"], pit: [[[add(add(A, v, 2), w)], c.t("Tu as ajouté le vecteur AC au lieu de le retrancher.", "You added vector AC instead of subtracting it.")], [[add(add({ x: 0, y: 0 }, v, 2), w, -1)], c.t("Tu as trouvé les coordonnées du vecteur AD : il reste à partir de A, pas de l'origine.", "You found the coordinates of vector AD: you still have to start from A, not from the origin.")]] }),
      solution: [c.t(`Vecteurs AB ${pt(v, c)} et AC ${pt(w, c)}.`, `Vectors AB ${pt(v, c)} and AC ${pt(w, c)}.`), c.t(`2AB − AC : ${pt(add(add({ x: 0, y: 0 }, v, 2), w, -1), c)}.`, `2AB − AC is ${pt(add(add({ x: 0, y: 0 }, v, 2), w, -1), c)}.`), c.t(`À partir de A : ${at("D", D, c)}.`, `Starting from A: ${at("D", D, c)}.`)],
      hints: [c.t("Calcule d'abord les coordonnées des vecteurs AB et AC.", "First work out the coordinates of vectors AB and AC."), c.t("Retrancher AC, c'est ajouter le vecteur opposé.", "Subtracting AC means adding the opposite vector.")],
    } satisfies Body;
  },

  /** Alignement et parallélisme : le point qui rend deux vecteurs colinéaires. */
  "figure-colineaire": (r, d, c) => {
    if (d === 3) {
      const { A, B, D, k } = until(() => { const a = cell(r, 4), e = r.pick([2, 3]), v = { x: e * r.int(-1, 1), y: e * r.int(-1, 1) }, b = add(a, v), kk = q(r.pick([-1, 1, 2, 4, 5, -2]), e), m = { x: a.x + (v.x * Number(kk.n)) / Number(kk.d), y: a.y + (v.y * Number(kk.n)) / Number(kk.d) }; return (v.x || v.y) && kk.d !== 1n && inside(b) && inside(m) ? { A: a, B: b, D: m, k: kk } : null; });
      const v = vec(A, B);
      return {
        statement: c.t(`On donne ${at("A", A, c)} et ${at("B", B, c)}.`, `You are given ${at("A", A, c)} and ${at("B", B, c)}.`), question: c.t(`Place M tel que : vecteur AM = (${fq(k)}) × vecteur AB.`, `Place M so that: vector AM = (${fq(k)}) × vector AB.`),
        ...figure(r, { fixed: { A, B }, free: { M: D }, rules: [only("M", D)], arrows: ["AB", "AM"], pit: [[[{ x: A.x - (D.x - A.x), y: A.y - (D.y - A.y) }], c.t(`Bonne distance, mais du mauvais côté de A : le nombre ${fq(k)} est ${k.sign() > 0 ? "positif, M est du côté de B" : "négatif, M est à l'opposé de B"}.`, `Right distance, wrong side of A: ${fq(k)} is ${k.sign() > 0 ? "positive, so M is on B's side" : "negative, so M is on the side away from B"}.`)], [[{ x: B.x + (D.x - A.x), y: B.y + (D.y - A.y) }], c.t("Tu es parti de B : le vecteur AM part de A.", "You started from B: vector AM starts from A.")]] }),
        solution: [c.t(`Vecteur AB : ${pt(v, c)}.`, `Vector AB is ${pt(v, c)}.`), c.t(`On multiplie par ${fq(k)} : ${pt(vec(A, D), c)}.`, `Multiply by ${fq(k)}: ${pt(vec(A, D), c)}.`), c.t(`À partir de A : ${at("M", D, c)}, bien sur la droite (AB).`, `Starting from A: ${at("M", D, c)}, which is on line AB.`)],
        hints: [c.t("Un nombre négatif retourne la flèche ; une fraction plus petite que 1 la raccourcit.", "A negative number turns the arrow round; a fraction less than 1 makes it shorter."), c.t("Multiplie chaque coordonnée du vecteur AB.", "Multiply each coordinate of vector AB.")],
      } satisfies Body;
    }
    const { A, B, C, D } = until(() => { const a = cell(r, 5), v = r.pick([{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 1, y: -1 }, { x: 2, y: -1 }, { x: 1, y: -2 }, { x: 3, y: 1 }, { x: 3, y: -1 }]), k = d === 1 ? r.pick([1, 2]) : 1, b = add(a, v, k), base = d === 1 ? a : cell(r, 5), m = add(base, v, r.pick(d === 1 ? [-2, -1, 3, 4] : [-2, -1, 1, 2, 3])); const w = vec(a, base); return inside(b) && inside(m) && !same(m, b) && !same(m, a) && (d === 1 || v.x * w.y !== v.y * w.x) ? { A: a, B: b, C: base, D: m } : null; });
    const v = vec(A, B), n = d === 1 ? "M" : "D", from = d === 1 ? A : C, u = vec(from, D);
    return {
      statement: d === 1 ? c.t(`On donne ${at("A", A, c)} et ${at("B", B, c)}.`, `You are given ${at("A", A, c)} and ${at("B", B, c)}.`) : c.t(`On donne ${at("A", A, c)}, ${at("B", B, c)} et ${at("C", C, c)}.`, `You are given ${at("A", A, c)}, ${at("B", B, c)} and ${at("C", C, c)}.`),
      question: d === 1 ? c.t(`Place M, d'abscisse ${z(D.x)}, pour que A, B et M soient alignés.`, `Place M, with x-coordinate ${z(D.x)}, so that A, B and M are on one line.`) : c.t(`Place D, d'abscisse ${z(D.x)}, pour que (CD) soit parallèle à (AB).`, `Place D, with x-coordinate ${z(D.x)}, so that CD is parallel to AB.`),
      ...figure(r, { fixed: d === 1 ? { A, B } : { A, B, C }, free: { [n]: D }, rules: [only(n, D)], sides: d === 1 ? ["AB"] : ["AB", "CD"], arrows: d === 1 ? ["AM"] : [], pit: [[[{ x: D.x, y: from.y - (D.y - from.y) }], c.t("Ta pente a le signe contraire : quand x augmente, regarde si la droite (AB) monte ou descend.", "Your slope has the opposite sign: when x goes up, see whether line AB goes up or down.")]] }),
      solution: [c.t(`Vecteur AB : ${pt(v, c)}. On cherche un vecteur colinéaire dont la première coordonnée est ${z(D.x)} − ${from.x < 0 ? `(${z(from.x)})` : from.x} = ${z(u.x)}.`, `Vector AB is ${pt(v, c)}. You need a parallel vector whose first coordinate is ${z(D.x)} − ${from.x < 0 ? `(${z(from.x)})` : from.x} = ${z(u.x)}.`), c.t(`La seconde vaut donc ${z(u.x)} × (${fq(q(v.y, v.x))}) = ${z(u.y)}.`, `So the second one is ${z(u.x)} × (${fq(q(v.y, v.x))}) = ${z(u.y)}.`), at(n, D, c)],
      hints: [c.t("Deux vecteurs sont colinéaires quand leurs coordonnées sont proportionnelles.", "Two vectors are parallel when their coordinates are in proportion."), c.t("Avance de A vers B carreau par carreau : le même rythme mène au point cherché.", "Go from A to B square by square: the same rhythm leads to the point you want.")],
    } satisfies Body;
  },

  /** Symétries, translation, puis quart de tour : placer l'image. */
  "figure-image": (r, d, c) => {
    if (d === 1) {
      const A = { x: r.nz(-5, 5), y: r.nz(-5, 5) }; if (Math.abs(A.x) === Math.abs(A.y)) A.y = A.y > 0 ? (A.y % 5) + 1 : -((-A.y % 5) + 1);
      const k = r.int(0, 2), I = [{ x: A.x, y: -A.y }, { x: -A.x, y: A.y }, { x: -A.x, y: -A.y }][k]!;
      const by = [c.t("la symétrie d'axe (Ox), l'axe des abscisses", "reflection in the x-axis"), c.t("la symétrie d'axe (Oy), l'axe des ordonnées", "reflection in the y-axis"), c.t("la symétrie de centre O", "half turn about O")][k]!;
      const rule = [c.t("x ne change pas, y change de signe.", "x stays the same, y changes sign."), c.t("y ne change pas, x change de signe.", "y stays the same, x changes sign."), c.t("x et y changent tous les deux de signe.", "Both x and y change sign.")][k]!;
      return {
        statement: c.t(`On donne ${at("A", A, c)}.`, `You are given ${at("A", A, c)}.`), question: c.t(`Place A′, l'image de A par ${by}.`, `Place A′, the image of A under a ${by}.`),
        ...figure(r, { fixed: { O: { x: 0, y: 0 }, A }, free: { "A′": I }, rules: [only("A′", I)], pit: [[[{ x: A.x, y: -A.y }], c.t("C'est l'image par la symétrie d'axe (Ox). Relis quel axe, ou quel centre, est demandé.", "That is the image in the x-axis. Read again which axis or centre is asked for.")], [[{ x: -A.x, y: A.y }], c.t("C'est l'image par la symétrie d'axe (Oy). Relis quel axe, ou quel centre, est demandé.", "That is the image in the y-axis. Read again which axis or centre is asked for.")], [[{ x: -A.x, y: -A.y }], c.t("C'est l'image par la symétrie de centre O : un demi-tour, pas un pliage.", "That is the image under a half turn about O: a turn, not a fold.")]] }),
        solution: [rule, at("A′", I, c)], hints: [c.t("Une symétrie d'axe plie la feuille le long de l'axe ; une symétrie de centre fait un demi-tour.", "A reflection folds the page along the line; a half turn spins it round the centre."), rule],
      } satisfies Body;
    }
    if (d === 2) {
      const T = r.int(0, 1) === 0, { A, I, K } = until(() => { const a = cell(r, 5), k = T ? { x: r.nz(-5, 5), y: r.nz(-5, 5) } : cell(r, 3), i = T ? add(a, k) : { x: 2 * k.x - a.x, y: 2 * k.y - a.y }; return inside(i) && !same(a, k) && !same(a, i) && !same(k, { x: 0, y: 0 }) ? { A: a, I: i, K: k } : null; });
      return T ? {
        statement: c.t(`On donne ${at("A", A, c)} et la translation de vecteur ${pt(K, c)}.`, `You are given ${at("A", A, c)} and the translation by vector ${pt(K, c)}.`), question: c.t("Place A′, l'image de A.", "Place A′, the image of A."),
        ...figure(r, { fixed: { A }, free: { "A′": I }, rules: [only("A′", I)], arrows: ["AA′"], pit: [[[add(A, K, -1)], c.t("Tu es parti dans l'autre sens : on ajoute les coordonnées du vecteur.", "You went the other way: add the coordinates of the vector.")], [[K], c.t("Tu as placé le point de coordonnées du vecteur : le déplacement se fait à partir de A.", "You placed the point with the vector's coordinates: the move starts from A.")]] }),
        solution: [c.t("On ajoute le vecteur aux coordonnées de A.", "Add the vector to the coordinates of A."), `(${z(A.x)} ${plus(K.x)}${c.l === "en" ? "," : " ;"} ${z(A.y)} ${plus(K.y)})`, at("A′", I, c)], hints: [c.t("La première coordonnée du vecteur déplace à droite ou à gauche, la seconde en haut ou en bas.", "The first coordinate moves right or left, the second up or down."), c.t("Compte les carreaux à partir de A.", "Count the squares from A.")],
      } satisfies Body : {
        statement: c.t(`On donne ${at("A", A, c)} et le centre ${at("K", K, c)}.`, `You are given ${at("A", A, c)} and the centre ${at("K", K, c)}.`), question: c.t("Place A′, l'image de A par la symétrie de centre K.", "Place A′, the image of A under a half turn about K."),
        ...figure(r, { fixed: { A, K }, free: { "A′": I }, rules: [only("A′", I)], sides: ["AA′"], pit: [[[{ x: -A.x, y: -A.y }], c.t("Tu as pris le symétrique par rapport à l'origine, pas par rapport à K.", "You used the origin as the centre, not K.")]] }),
        solution: [c.t("K est le milieu de [AA′] : on refait à partir de K le chemin de A à K.", "K is the midpoint of AA′: repeat from K the move from A to K."), c.t(`De A à K : ${pt(vec(A, K), c)}.`, `From A to K: ${pt(vec(A, K), c)}.`), at("A′", I, c)], hints: [c.t("K doit être exactement au milieu de A et A′.", "K must be exactly halfway between A and A′."), c.t("Compte les carreaux de A à K, puis recommence à partir de K.", "Count the squares from A to K, then repeat from K.")],
      } satisfies Body;
    }
    const pos = r.int(0, 1) === 0, s = pos ? 1 : -1, turn = (p: P, k: P): P => ({ x: k.x - s * (p.y - k.y), y: k.y + s * (p.x - k.x) });
    const { K, A, B } = until(() => { const k = cell(r, 2), [a, b] = twoPts(r, 5, 2); return [a, b].every((p) => !same(p, k) && inside(turn(p, k))) && ![a, b].some((p) => same(p, turn(a, k)) || same(p, turn(b, k))) ? { K: k, A: a, B: b } : null; });
    const I = turn(A, K), J = turn(B, K), back = (p: P): P => ({ x: K.x + s * (p.y - K.y), y: K.y - s * (p.x - K.x) }), v = vec(K, A);
    return {
      statement: c.t(`On donne ${at("A", A, c)}, ${at("B", B, c)} et le centre ${at("K", K, c)}.`, `You are given ${at("A", A, c)}, ${at("B", B, c)} and the centre ${at("K", K, c)}.`),
      question: c.t(`Place A′ et B′, images de A et B par la rotation de centre K et d'angle ${pos ? "+90°" : "−90°"} (sens ${pos ? "direct" : "indirect"}).`, `Place A′ and B′, the images of A and B under a rotation of 90° ${pos ? "anticlockwise" : "clockwise"} about K.`),
      ...figure(r, { fixed: { K, A, B }, free: { "A′": I, "B′": J }, rules: [only("A′", I), only("B′", J)], sides: ["AB", "A′B′"], pit: [[[back(A), back(B)], c.t("Tu as tourné dans l'autre sens : le sens direct est l'inverse des aiguilles d'une montre.", "You turned the other way: anticlockwise is the opposite of the way clock hands move.")]] }),
      solution: [c.t(`On travaille depuis K : de K à A, ${pt(v, c)}.`, `Work from K: from K to A the move is ${pt(v, c)}.`), pos ? c.t("Quart de tour direct : (a ; b) devient (−b ; a).", "Quarter turn anticlockwise: (a, b) becomes (−b, a).") : c.t("Quart de tour indirect : (a ; b) devient (b ; −a).", "Quarter turn clockwise: (a, b) becomes (b, −a)."), c.t(`Donc ${at("A′", I, c)} et, de la même façon, ${at("B′", J, c)}.`, `So ${at("A′", I, c)} and, in the same way, ${at("B′", J, c)}.`)],
      hints: [c.t("KA′ = KA et l'angle entre les deux est droit.", "KA′ = KA and the angle between them is a right angle."), c.t("La longueur A′B′ doit être égale à AB : sers-t'en pour vérifier.", "The length A′B′ must equal AB: use that to check.")],
    } satisfies Body;
  },

  /** Homothétie : agrandir ou réduire depuis un centre. */
  "figure-homothetie": (r, d, c) => {
    const k = d === 1 ? q(r.pick([2, 3])) : d === 2 ? q(r.pick([-1, -2, -3])) : r.pick([q(1, 2), q(-1, 2), q(3, 2), q(-3, 2)]), two = d === 3, n = Number(k.n), e = Number(k.d);
    const im = (p: P, K: P): P => ({ x: K.x + (n * (p.x - K.x)) / e, y: K.y + (n * (p.y - K.y)) / e });
    const { K, A, B } = until(() => { const o = cell(r, 3), [a, b] = twoPts(r, 5, 2); return !same(a, o) && !same(b, o) && inside(im(a, o)) && inside(im(b, o)) && (!two || (vec(o, a).x * vec(o, b).y !== vec(o, a).y * vec(o, b).x)) && !same(im(a, o), b) && !same(im(b, o), a) ? { K: o, A: a, B: b } : null; });
    const I = im(A, K), J = im(B, K), v = vec(K, A), opp = (p: P): P => ({ x: 2 * K.x - p.x, y: 2 * K.y - p.y });
    return {
      statement: two ? c.t(`On donne ${at("A", A, c)}, ${at("B", B, c)} et le centre ${at("K", K, c)}.`, `You are given ${at("A", A, c)}, ${at("B", B, c)} and the centre ${at("K", K, c)}.`) : c.t(`On donne ${at("A", A, c)} et le centre ${at("K", K, c)}.`, `You are given ${at("A", A, c)} and the centre ${at("K", K, c)}.`),
      question: two ? c.t(`Place A′ et B′, images de A et B par l'homothétie de centre K et de rapport ${fq(k)}.`, `Place A′ and B′, the images of A and B under the enlargement with centre K and scale factor ${fq(k)}.`) : c.t(`Place A′, l'image de A par l'homothétie de centre K et de rapport ${fq(k)}.`, `Place A′, the image of A under the enlargement with centre K and scale factor ${fq(k)}.`),
      ...figure(r, { fixed: two ? { K, A, B } : { K, A }, free: two ? { "A′": I, "B′": J } : { "A′": I }, rules: two ? [only("A′", I), only("B′", J)] : [only("A′", I)], sides: two ? ["AB", "A′B′"] : [], arrows: two ? [] : ["KA", "KA′"], pit: [[two ? [opp(I), opp(J)] : [opp(I)], c.t(`Bonne distance, mauvais côté : un rapport ${k.sign() > 0 ? "positif garde l'image du même côté du centre" : "négatif envoie l'image de l'autre côté du centre"}.`, `Right distance, wrong side: a ${k.sign() > 0 ? "positive scale factor keeps the image on the same side of the centre" : "negative scale factor sends the image to the other side of the centre"}.`)], ...(two ? [] : [[[add(A, vec(K, I))], c.t("Tu as reporté la distance à partir de A : on la compte à partir du centre K.", "You measured from A: measure from the centre K.")] as [P[], string]])] }),
      solution: [c.t(`De K à A : ${pt(v, c)}.`, `From K to A: ${pt(v, c)}.`), c.t(`On multiplie par ${fq(k)} : ${pt(vec(K, I), c)}, à partir de K : ${at("A′", I, c)}.`, `Multiply by ${fq(k)}: ${pt(vec(K, I), c)}, starting from K: ${at("A′", I, c)}.`), ...(two ? [c.t(`De même ${at("B′", J, c)} ; (A′B′) est parallèle à (AB).`, `In the same way ${at("B′", J, c)}; A′B′ is parallel to AB.`)] : [])],
      hints: [c.t("Tout se mesure à partir du centre : vecteur KA′ = rapport × vecteur KA.", "Measure everything from the centre: vector KA′ = scale factor × vector KA."), c.t("Rapport négatif : l'image passe de l'autre côté du centre.", "Negative scale factor: the image goes to the other side of the centre.")],
    } satisfies Body;
  },

  /** Barycentre : trouver le point d'équilibre. */
  "figure-barycentre": (r, d, c) => {
    const names = d === 3 ? ["A", "B", "C"] : ["A", "B"];
    const { ps, ws, G } = until(() => {
      const w = names.map(() => (d === 1 ? r.int(1, 3) : r.pick([-2, -1, 1, 2, 3]))), s = w.reduce((a, b) => a + b, 0); if (Math.abs(s) < 1 || Math.abs(s) > 5 || (d === 1 && w[0] === w[1]) || (d === 2 && w.every((x) => x > 0))) return null;
      const p = names.map(() => cell(r, 5)), g = { x: p.reduce((t, a, i) => t + a.x * w[i]!, 0) / s, y: p.reduce((t, a, i) => t + a.y * w[i]!, 0) / s };
      const apart = p.every((a, i) => p.every((b, k) => k <= i || Math.hypot(a.x - b.x, a.y - b.y) >= 3)) && p.every((a) => !same(a, g)) && (d < 3 || polygonArea2(p) > 6);
      return inside(g) && apart ? { ps: p, ws: w, G: g } : null;
    });
    const s = ws.reduce((a, b) => a + b, 0), wp = (x: number) => (x < 0 ? `(${z(x)})` : String(x)), sum = (k: "x" | "y") => `(${ps.map((p, i) => `${wp(ws[i]!)} × ${wp(p[k])}`).join(" + ")})/${wp(s)}`;
    const swap = d < 3 ? { x: (ps[0]!.x * ws[1]! + ps[1]!.x * ws[0]!) / s, y: (ps[0]!.y * ws[1]! + ps[1]!.y * ws[0]!) / s } : null;
    return {
      statement: c.t(`On donne ${names.map((n, i) => at(n, ps[i]!, c)).join(", ")}.`, `You are given ${names.map((n, i) => at(n, ps[i]!, c)).join(", ")}.`), question: c.t(`Place G, barycentre de ${names.map((n, i) => `(${n} ; ${z(ws[i]!)})`).join(", ")}.`, `Place G, the centre of mass of ${names.map((n, i) => `(${n}, ${z(ws[i]!)})`).join(", ")}.`),
      ...figure(r, { fixed: Object.fromEntries(names.map((n, i) => [n, ps[i]!])), free: { G }, rules: [only("G", G)], sides: d === 3 ? ["AB", "BC", "CA"] : ["AB"], pit: swap ? [[[swap], c.t("Tu as échangé les coefficients : G est plus près du point qui a le plus grand poids.", "You swapped the weights: G is nearer the point with the larger weight.")]] : [] }),
      solution: [c.t(`Somme des coefficients : ${z(s)}, non nulle, donc G existe.`, `The weights add up to ${z(s)}, not zero, so G exists.`), `x = ${sum("x")} = ${z(G.x)}`, `y = ${sum("y")} = ${z(G.y)}`, at("G", G, c)],
      hints: [c.t("Les coordonnées de G sont la moyenne des coordonnées, pondérée par les coefficients.", "The coordinates of G are the weighted mean of the coordinates."), d === 1 ? c.t("G est sur [AB], plus près du point le plus lourd.", "G is on AB, nearer the heavier point.") : c.t("Avec un coefficient négatif, G peut sortir du segment.", "With a negative weight, G can lie outside the segment.")],
    } satisfies Body;
  },

  /** Produit scalaire : construire un point qui donne la valeur voulue. */
  "figure-scalaire": (r, d, c) => {
    const { A, B, C, D, v } = until(() => { const [a, b] = twoPts(r, 4, 2), e = cell(r, 5), w = vec(a, b), u = vec(a, e), dot = w.x * u.x + w.y * u.y; if (same(e, a) || same(e, b) || (d === 1 ? dot !== 0 || w.x * w.y === 0 : dot === 0 || Math.abs(dot) > 15)) return null; return { A: a, B: b, C: e, D: u, v: dot }; });
    const w = vec(A, B), n2 = D.x * D.x + D.y * D.y;
    return {
      statement: c.t(`On donne ${at("A", A, c)} et ${at("B", B, c)}.`, `You are given ${at("A", A, c)} and ${at("B", B, c)}.`),
      question: d === 1 ? c.t("Place C (différent de A) pour que le produit scalaire AB · AC soit nul.", "Place C (not at A) so that the scalar product AB · AC is zero.") : d === 2 ? c.t(`Place C pour que le produit scalaire AB · AC soit égal à ${z(v)}.`, `Place C so that the scalar product AB · AC equals ${z(v)}.`) : c.t(`Place C pour que AB · AC = ${z(v)} et AC = ${rootText(n2)}.`, `Place C so that AB · AC = ${z(v)} and AC = ${rootText(n2)}.`),
      ...figure(r, { fixed: { A, B }, free: { C }, rules: [{ k: "dot", at: "A", b: "B", c: "C", value: v }, ...(d === 3 ? [{ k: "dist", a: "A", b: "C", d2: n2 } as const] : [])], arrows: ["AB", "AC"] }),
      solution: [c.t(`Vecteur AB : ${pt(w, c)}. Avec AC (x ; y), le produit scalaire vaut (${z(w.x)})x + (${z(w.y)})y.`, `Vector AB is ${pt(w, c)}. With AC (x, y), the scalar product is (${z(w.x)})x + (${z(w.y)})y.`), c.t(`On cherche x et y entiers tels que cette somme fasse ${z(v)}${d === 3 ? ` et x² + y² = ${n2}` : ""} : par exemple ${pt(D, c)}.`, `Look for whole numbers x and y that make this sum ${z(v)}${d === 3 ? ` with x² + y² = ${n2}` : ""}: for example ${pt(D, c)}.`), c.t(`À partir de A : ${at("C", C, c)}.${d === 1 ? " (AC) est perpendiculaire à (AB)." : ""}`, `From A: ${at("C", C, c)}.${d === 1 ? " AC is perpendicular to AB." : ""}`)],
      hints: [c.t("AB · AC = xx′ + yy′, avec les coordonnées des deux vecteurs.", "AB · AC = xx′ + yy′, using the coordinates of the two vectors."), d === 1 ? c.t("Produit scalaire nul : vecteurs perpendiculaires. Échange les coordonnées et change un signe.", "Zero scalar product: perpendicular vectors. Swap the coordinates and change one sign.") : c.t("Glisser C perpendiculairement à (AB) ne change pas le produit scalaire.", "Sliding C at right angles to AB does not change the scalar product.")],
    } satisfies Body;
  },

  /** Lire un calcul complexe comme un geste : conjuguer, multiplier par i, tourner autour d'un point. */
  "figure-complexe": (r, d, c) => {
    const cx = (p: P) => (p.x === 0 && p.y === 0 ? "0" : `${p.x ? z(p.x) : ""}${p.y ? `${p.x ? (p.y < 0 ? " − " : " + ") : p.y < 0 ? "−" : ""}${Math.abs(p.y) === 1 ? "" : Math.abs(p.y)}i` : ""}`), al = (n: string, p: P) => c.t(`${n} d'affixe ${cx(p)}`, `${n} with complex number ${cx(p)}`);
    if (d < 3) {
      const A = until(() => { const p = { x: r.nz(-5, 5), y: r.nz(-5, 5) }; return Math.abs(p.x) !== Math.abs(p.y) ? p : null; });
      const kind = d === 1 ? r.int(0, 1) : r.int(2, 3), I = [{ x: A.x, y: -A.y }, { x: -A.x, y: -A.y }, { x: -A.y, y: A.x }, { x: A.y, y: -A.x }][kind]!, what = ["z̄", "−z", "iz", "−iz"][kind]!;
      const move = [c.t("Conjuguer, c'est changer le signe de la partie imaginaire : symétrie d'axe horizontal.", "Taking the conjugate changes the sign of the imaginary part: a reflection in the horizontal axis."), c.t("Prendre l'opposé, c'est faire un demi-tour autour de O.", "Taking the opposite is a half turn about O."), c.t("Multiplier par i, c'est tourner d'un quart de tour dans le sens direct autour de O.", "Multiplying by i is a quarter turn anticlockwise about O."), c.t("Multiplier par −i, c'est tourner d'un quart de tour dans le sens indirect autour de O.", "Multiplying by −i is a quarter turn clockwise about O.")][kind]!;
      const others = [{ x: A.x, y: -A.y }, { x: -A.x, y: -A.y }, { x: -A.y, y: A.x }, { x: A.y, y: -A.x }];
      return {
        statement: c.t(`Le point A a pour affixe z = ${cx(A)}.`, `Point A represents z = ${cx(A)}.`), question: c.t(`Place B, d'affixe ${what}.`, `Place B, which represents ${what === "z̄" ? "the conjugate of z" : what}.`),
        ...figure(r, { fixed: { O: { x: 0, y: 0 }, A }, free: { B: I }, rules: [only("B", I)], arrows: ["OA", "OB"], pit: d === 2 ? [[[others[kind === 2 ? 3 : 2]!], c.t("Tu as tourné dans l'autre sens. Calcule : i × i = −1.", "You turned the other way. Work it out: i × i = −1.")]] : [[[{ x: -A.x, y: A.y }], c.t("Tu as changé le signe de la partie réelle.", "You changed the sign of the real part.")]] }),
        solution: [move, d === 2 ? `${what} = ${what.replace("z", "")} × (${cx(A)}) = ${cx(I)}` : `${what} = ${cx(I)}`, at("B", I, c)], hints: [c.t("Écris le résultat sous la forme x + iy, puis place (x ; y).", "Write the result as x + iy, then place (x, y)."), move],
      } satisfies Body;
    }
    const pos = r.int(0, 1) === 0, s = pos ? 1 : -1, { A, B, C } = until(() => { const [a, b] = twoPts(r, 5, 2), v = vec(a, b), e = { x: a.x - s * v.y, y: a.y + s * v.x }; return inside(e) && !same(e, b) ? { A: a, B: b, C: e } : null; });
    const v = vec(A, B), w = vec(A, C);
    return {
      statement: c.t(`On donne ${al("A", A)} et ${al("B", B)}.`, `You are given ${al("A", A)} and ${al("B", B)}.`), question: c.t(`Place C, d'affixe c, tel que c − a = ${pos ? "" : "−"}i(b − a).`, `Place C, representing c, so that c − a = ${pos ? "" : "−"}i(b − a).`),
      ...figure(r, { fixed: { A, B }, free: { C }, rules: [only("C", C)], sides: ["AB", "BC", "CA"], fill: "ABC", pit: [[[w], c.t("Tu as placé c − a : il reste à ajouter a, puisque l'on tourne autour de A.", "You placed c − a: you still have to add a, because you are turning about A.")], [[{ x: A.x + s * v.y, y: A.y - s * v.x }], c.t("Tu as tourné dans l'autre sens autour de A.", "You turned the other way about A.")]] }),
      solution: [`b − a = ${cx(v)}`, `${pos ? "" : "−"}i(b − a) = ${cx(w)}`, `c = ${cx(w)} + (${cx(A)}) = ${cx(C)}`, c.t("ABC est donc rectangle et isocèle en A : multiplier par ±i, c'est un quart de tour.", "So ABC has a right angle at A and AB = AC: multiplying by ±i is a quarter turn.")],
      hints: [c.t("c − a et b − a sont les affixes des vecteurs AC et AB.", "c − a and b − a represent the vectors AC and AB."), c.t("Multiplier par i : quart de tour direct. Ici le centre est A.", "Multiplying by i: quarter turn anticlockwise. Here the centre is A.")],
    } satisfies Body;
  },

  /** Antécédents, puis croisement de deux courbes : lire avant de calculer. */
  "repere-antecedent": (r, d, c) => {
    if (d < 3) {
      const { cv, k, xs } = until(() => { const a = q(r.pick([1, -1]), r.pick(d === 1 ? [1] : [1, 2])), h = r.int(-3, 3), v = r.int(-4, 4), e = r.pick(a.d === 1n ? [1, 2] : [2, 4]), kk = v + (Number(a.n) * e * e) / Number(a.d); return kk >= -5 && kk <= 5 && Math.abs(h) + e <= 6 ? { cv: quad(a, h, v), k: kk, xs: [h - e, h + e] } : null; });
      return {
        statement: c.t(`Voici la courbe de la fonction ${fx(cv)}.`, `Here is the graph of ${fx(cv)}.`), question: c.t(`Pose un repère à chaque antécédent de ${z(k)}, c'est-à-dire partout où f(x) = ${z(k)}.`, `Put a marker at every x where f(x) = ${z(k)}.`),
        ...spots({ curve: trace(cv), ask: "level", level: k, guide: d === 1, ticks: 1, expected: xs }),
        solution: [c.t(`On imagine la droite horizontale y = ${z(k)} et on cherche où elle coupe la courbe.`, `Picture the horizontal line y = ${z(k)} and look where it meets the graph.`), c.t(`Elle la coupe pour ${list(xs, c)}.`, `They meet at ${list(xs, c)}.`), c.t(`Vérification : f(${z(xs[0]!)}) = ${z(k)}.`, `Check: f(${z(xs[0]!)}) = ${z(k)}.`)],
        hints: [c.t(`${z(k)} est une hauteur : elle se lit sur l'axe vertical.`, `${z(k)} is a height: read it on the vertical axis.`), c.t("Une parabole passe souvent deux fois à la même hauteur : cherche des deux côtés du sommet.", "A parabola often reaches the same height twice: look on both sides of the vertex.")],
      } satisfies Body;
    }
    const { cv, m, p, xs } = until(() => { const a = r.pick([1, -1]), u = r.int(-3, 2), v = r.int(u + 1, 4), mm = r.pick([-1, 1, 2, -2]), pp = r.int(-3, 3), f: Coeffs = [q(a * u * v + pp), q(-a * (u + v) + mm), q(a)]; const ok = [u, v].every((x) => Math.abs(mm * x + pp) <= 5), h = -(-a * (u + v) + mm) / (2 * a); return ok && Math.abs(h) <= 4 && Math.abs(a * h * h + (-a * (u + v) + mm) * h + a * u * v + pp) <= 6 ? { cv: f, m: mm, p: pp, xs: [u, v] } : null; });
    return {
      statement: c.t(`Voici les courbes de ${fx(cv)} et de ${fx([q(p), q(m), q(0)], "g")}.`, `Here are the graphs of ${fx(cv)} and ${fx([q(p), q(m), q(0)], "g")}.`), question: c.t("Pose un repère à chaque solution de f(x) = g(x).", "Put a marker at every solution of f(x) = g(x)."),
      ...spots({ curve: trace(cv), other: trace([p, m]), ask: "meet", guide: false, ticks: 1, expected: xs }),
      solution: [c.t("Résoudre f(x) = g(x), c'est chercher les abscisses des points communs aux deux courbes.", "Solving f(x) = g(x) means finding the x-coordinates of the points shared by the two graphs."), c.t(`Elles se croisent pour ${list(xs, c)}.`, `They meet at ${list(xs, c)}.`), c.t(`Vérification : f(${z(xs[0]!)}) = ${z(m * xs[0]! + p)} = g(${z(xs[0]!)}).`, `Check: f(${z(xs[0]!)}) = ${z(m * xs[0]! + p)} = g(${z(xs[0]!)}).`)],
      hints: [c.t("Suis la droite des yeux : elle traverse la parabole combien de fois ?", "Follow the line with your eyes: how many times does it cross the parabola?"), c.t("Le repère se pose sur l'abscisse du croisement.", "Put the marker at the x-coordinate of the crossing.")],
    } satisfies Body;
  },

  /** Tangentes horizontales, sur la courbe de f puis sur celle de sa dérivée. */
  "repere-extremum": (r, d, c) => {
    if (d === 1) {
      const a = q(r.pick([1, -1]), r.pick([1, 2])), h = r.int(-4, 4), k = r.int(-4, 4), cv = quad(a, h, k);
      return {
        statement: c.t(`Voici la courbe de ${fx(cv)}.`, `Here is the graph of ${fx(cv)}.`), question: c.t("Pose un repère là où f′(x) = 0.", "Put a marker where f′(x) = 0."), ...spots({ curve: trace(cv), ask: "flat", guide: false, ticks: 1, expected: [h] }),
        solution: [c.t("f′(x) est la pente de la tangente : f′(x) = 0 quand la tangente est horizontale.", "f′(x) is the gradient of the tangent: f′(x) = 0 where the tangent is horizontal."), c.t(`Sur une parabole, c'est au sommet : x = ${z(h)}.`, `On a parabola that is the vertex: x = ${z(h)}.`)],
        hints: [c.t("Ne confonds pas f(x) = 0 (la courbe coupe l'axe) et f′(x) = 0 (la courbe cesse de monter ou de descendre).", "Do not mix up f(x) = 0 (the graph meets the axis) and f′(x) = 0 (the graph stops going up or down)."), c.t("Fais glisser une règle le long de la courbe : où est-elle à plat ?", "Slide a ruler along the graph: where is it flat?")],
      } satisfies Body;
    }
    if (d === 2) {
      // f′ = 3a(x − u)(x − v)·k avec sommets sur la grille
      const { cs, u, v, up } = until(() => { const uu = r.int(-4, 2), w = r.pick([2, 4]), vv = uu + w, s = r.pick([1, -1]), den = w === 2 ? 2 : 16, kc = r.int(-3, 3), A = q(s * 2, den); // f = A(x³ − 3(u+v)/2 x² + 3uv x) + k
        const f = [q(0), A.mul(q(3 * uu * vv)), A.mul(q(-3 * (uu + vv), 2)), A], val = (x: number) => curveValue(trace(f), q(x))!, mid = val(uu).add(val(vv)).div(q(2)), k = q(kc).sub(mid), g = [k, f[1]!, f[2]!, f[3]!], y1 = curveValue(trace(g), q(uu))!, y2 = curveValue(trace(g), q(vv))!;
        return Math.abs(y1.toNumber()) <= 5 && Math.abs(y2.toNumber()) <= 5 && vv <= 5 ? { cs: g, u: uu, v: vv, up: s > 0 } : null; });
      return {
        statement: c.t("Voici la courbe d'une fonction f.", "Here is the graph of a function f."), question: c.t("Pose un repère à chaque solution de f′(x) = 0.", "Put a marker at every solution of f′(x) = 0."), ...spots({ curve: trace(cs), ask: "flat", guide: false, ticks: 1, expected: [u, v] }),
        solution: [c.t("f′(x) = 0 : la tangente est horizontale, la courbe change de sens.", "f′(x) = 0: the tangent is horizontal and the graph turns."), c.t(`Ici ${list([u, v], c)} : un ${up ? "maximum puis un minimum" : "minimum puis un maximum"} local.`, `Here ${list([u, v], c)}: a local ${up ? "maximum, then a minimum" : "minimum, then a maximum"}.`)],
        hints: [c.t("Cherche les « bosses » et les « creux » de la courbe.", "Look for the \"hills\" and \"valleys\" of the graph."), c.t("Là où la courbe coupe l'axe des abscisses, c'est f(x) = 0, pas f′(x) = 0.", "Where the graph meets the x-axis it is f(x) = 0, not f′(x) = 0.")],
      } satisfies Body;
    }
    const { u, v, a } = until(() => { const uu = r.int(-5, 3), vv = r.int(uu + 1, 5), s = r.pick([1, -1]); return ((vv - uu) / 2) ** 2 <= 6 ? { u: uu, v: vv, a: s } : null; }), top = { x: (u + v) / 2 };
    return {
      statement: c.t("Attention : la courbe tracée est celle de la dérivée f′, pas celle de f.", "Careful: the graph shown is that of the derivative f′, not of f."), question: c.t("Pose un repère à chaque x où f change de sens de variation.", "Put a marker at every x where f changes from going up to going down, or the other way."),
      ...spots({ curve: trace([a * u * v, -a * (u + v), a]), ask: "level", level: 0, guide: false, ticks: 1, expected: [u, v] }),
      solution: [c.t("f change de sens quand f′ change de signe : on regarde où la courbe de f′ traverse l'axe des abscisses.", "f changes direction when f′ changes sign: look where the graph of f′ crosses the x-axis."), c.t(`C'est pour ${list([u, v], c)}.`, `That is at ${list([u, v], c)}.`), c.t(`Le sommet de cette courbe (x = ${fq(q(u + v, 2))}) est un extremum de f′, pas de f.`, `The vertex of this graph (x = ${fq(q(u + v, 2))}) is a turning point of f′, not of f.`)],
      hints: [c.t("Au-dessus de l'axe, f′ est positive : f monte. En dessous, f descend.", "Above the axis f′ is positive: f goes up. Below it, f goes down."), Number.isInteger(top.x) ? c.t("Le sommet de la courbe tracée est un piège.", "The vertex of the graph shown is a trap.") : c.t("Cherche les passages par zéro de f′.", "Look for where f′ is zero.")],
    } satisfies Body;
  },

  /** Résolution graphique d'un système : le point commun de deux droites. */
  "repere-systeme": (r, d, c) => {
    const half = d === 3, { m, p, n, s, x } = until(() => { const xx = half ? q(2 * r.int(-4, 3) + 1, 2) : q(r.int(-4, 4)), mm = d === 1 ? r.pick([1, -1, 2]) : r.pick([1, -1, 2, -2, 3, -3]), nn = d === 1 ? r.pick([-1, 0, 1, -2]) : r.pick([1, -1, 2, -2, 4, -4]), pp = r.int(-5, 5), y = q(mm).mul(xx).add(q(pp)), ss = y.sub(q(nn).mul(xx)); return mm !== nn && Math.abs(mm - nn) >= (half ? 2 : 1) && ss.isInteger() && Math.abs(Number(ss.n)) <= 5 && Math.abs(y.toNumber()) <= 5 ? { m: mm, p: pp, n: nn, s: Number(ss.n), x: xx } : null; });
    const y = q(m).mul(x).add(q(p)), E = (a: number, b: number) => curveText([q(b), q(a), q(0)]);
    return {
      statement: c.t(`Les deux droites tracées ont pour équations ${E(m, p)} et ${E(n, s)}.`, `The two lines have equations ${E(m, p)} and ${E(n, s)}.`), question: c.t("Pose un repère à l'abscisse x de la solution du système.", "Put a marker at the x-value of the solution of the simultaneous equations."),
      ...spots({ curve: trace([p, m]), other: trace([s, n]), ask: "meet", guide: false, ticks: half ? 2 : 1, expected: [x] }),
      solution: [c.t("La solution du système est le point commun aux deux droites.", "The solution is the point the two lines share."), c.t(`Par le calcul : ${poly([p, m])} = ${poly([s, n])}, donc ${poly([0, m - n])} = ${z(s - p)} et x = ${fq(x)}.`, `By calculation: ${poly([p, m])} = ${poly([s, n])}, so ${poly([0, m - n])} = ${z(s - p)} and x = ${fq(x)}.`), c.t(`Alors y = ${fq(y)}.`, `Then y = ${fq(y)}.`)],
      hints: [c.t("Un point sur la première droite vérifie la première équation ; sur les deux droites, il vérifie les deux.", "A point on the first line fits the first equation; on both lines, it fits both."), c.t("Écris l'égalité des deux expressions de y pour vérifier ta lecture.", "Set the two expressions for y equal to check your reading.")],
    } satisfies Body;
  },

  /** Tableau de signes d'un produit, puis d'un trinôme à factoriser. */
  "tableau-produit": (r, d, c) => {
    const [a, b] = until(() => { const x = r.int(-5, 4), y = r.int(x + 1, 6); return x !== 0 || y !== 0 ? [x, y] as const : null; }), xs = [a, b], u1 = d === 1 ? true : r.int(0, 1) === 0, u2 = d === 1 ? true : r.int(0, 1) === 0 || !u1;
    const A = factorCells(a, u1, xs), B = factorCells(b, u2, xs), R = product([A, B], [false, false]), T1 = factorText(a, u1), T2 = factorText(b, u2), neg = u1 !== u2;
    const row = (label: string, cells: string[], given: boolean, why: string): Row => ({ label, kind: "sign", cells, given: allGiven(cells, given), why });
    const shown = d === 3 ? poly([(neg ? -1 : 1) * a * b, (neg ? 1 : -1) * (a + b), neg ? -1 : 1]) : `${inPar(T1)}${inPar(T2)}`, sgn = neg ? "-" : "+";
    return {
      statement: d === 3 ? c.t(`On étudie le signe de P(x) = ${shown}, qui s'écrit aussi ${inPar(T1)}${inPar(T2)}.`, `Study the sign of P(x) = ${shown}, which can also be written ${inPar(T1)}${inPar(T2)}.`) : c.t(`On étudie le signe de P(x) = ${shown}.`, `Study the sign of P(x) = ${shown}.`),
      question: d === 1 ? c.t("Complète la ligne du produit.", "Fill in the row for the product.") : c.t("Remplis tout le tableau de signes.", "Fill in the whole sign table."),
      ...signs(xs, [row(T1, A, d === 1, factorWhy(a, u1, c)), row(T2, B, d === 1, factorWhy(b, u2, c)), row("P(x)", R, false, ruleProd(c))], c),
      solution: [factorWhy(a, u1, c), factorWhy(b, u2, c), c.t(`P(x) est du signe de a (${sgn === "+" ? "positif" : "négatif"}) à l'extérieur des racines, et du signe contraire entre ${z(a)} et ${z(b)}.`, `P(x) has the sign of a (${sgn === "+" ? "positive" : "negative"}) outside the roots, and the opposite sign between ${z(a)} and ${z(b)}.`)],
      hints: [c.t("Un facteur change de signe là où il s'annule, et nulle part ailleurs.", "A factor changes sign where it is zero, and nowhere else."), ruleProd(c)],
    } satisfies Body;
  },

  /** Signe d'un quotient : la double barre sous la valeur interdite. */
  "tableau-quotient": (r, d, c) => {
    const n = d === 3 ? 3 : 2, xs = distinct(r, n, () => r.int(-5, 5)).sort((x, y) => x - y), den = r.int(0, n - 1), ups = xs.map(() => (d === 1 ? true : r.int(0, 2) > 0));
    const cells = xs.map((x, i) => factorCells(x, ups[i]!, xs)), R = product(cells, xs.map((_, i) => i === den)), T = xs.map((x, i) => factorText(x, ups[i]!)), top = T.filter((_, i) => i !== den);
    const row = (label: string, cs: string[], given: boolean, why: string): Row => ({ label, kind: "sign", cells: cs, given: allGiven(cs, given), why });
    const zero = xs.filter((_, i) => i !== den);
    return {
      statement: c.t(`On étudie le signe de Q(x) = ${top.length > 1 ? `[${top.map(inPar).join("")}]` : inPar(top[0]!)} ÷ ${inPar(T[den]!)}.`, `Study the sign of Q(x) = ${top.length > 1 ? `[${top.map(inPar).join("")}]` : inPar(top[0]!)} ÷ ${inPar(T[den]!)}.`), question: d === 1 ? c.t("Complète la ligne du quotient.", "Fill in the row for the quotient.") : c.t("Remplis tout le tableau de signes.", "Fill in the whole sign table."),
      ...signs(xs, [...cells.map((cs, i) => row(T[i]!, cs, d === 1, factorWhy(xs[i]!, ups[i]!, c))), row("Q(x)", R, false, c.t(`Même règle des signes que pour un produit. En ${z(xs[den]!)}, on diviserait par zéro : double barre, pas 0.`, `Same sign rule as for a product. At ${z(xs[den]!)} you would divide by zero: double bar, not 0.`))], c),
      solution: [c.t(`Valeur interdite : ${T[den]} = 0 pour x = ${z(xs[den]!)}, d'où la double barre.`, `Forbidden value: ${T[den]} = 0 at x = ${z(xs[den]!)}, hence the double bar.`), c.t(`Q(x) s'annule quand le numérateur s'annule : ${list(zero, c)}.`, `Q(x) is zero when the numerator is zero: ${list(zero, c)}.`), ruleProd(c)],
      hints: [c.t("Un quotient a le même signe que le produit de ses termes.", "A quotient has the same sign as the product of its terms."), c.t("0 sous le numérateur, double barre sous le dénominateur.", "0 where the numerator is zero, a double bar where the denominator is zero.")],
    } satisfies Body;
  },

  /** Du signe de f′ aux flèches de f. */
  "tableau-variations": (r, d, c) => {
    const row = (label: string, kind: "sign" | "var", cells: string[], given: boolean, why: string): Row => ({ label, kind, cells, given: cells.map((x) => given || x === "."), why });
    const arrowsWhy = c.t("f′ positive : f monte. f′ négative : f descend.", "f′ positive: f goes up. f′ negative: f goes down.");
    if (d === 1) {
      const a = r.pick([1, -1, 2, -2]), h = r.int(-5, 5), k = r.int(-6, 6), up = a > 0, cs = [q(a * h * h + k), q(-2 * a * h), q(a)], s = up ? ["-", "0", "+"] : ["+", "0", "-"];
      return {
        statement: c.t(`f(x) = ${poly(cs)}, donc f′(x) = ${poly([-2 * a * h, 2 * a])}.`, `f(x) = ${poly(cs)}, so f′(x) = ${poly([-2 * a * h, 2 * a])}.`), question: c.t("Remplis le signe de f′, puis les flèches de f.", "Fill in the sign of f′, then the arrows for f."),
        ...signs([h], [row("f′(x)", "sign", s, false, c.t(`f′(x) = 0 pour x = ${z(h)} ; f′ a une pente ${up ? "positive : négative avant, positive après" : "négative : positive avant, négative après"}.`, `f′(x) = 0 at x = ${z(h)}; f′ has a ${up ? "positive gradient: negative before, positive after" : "negative gradient: positive before, negative after"}.`)), row("f(x)", "var", s.map((x) => (x === "0" ? "." : x === "+" ? "u" : "d")), false, arrowsWhy)], c),
        solution: [c.t(`f′(x) = 0 donne x = ${z(h)}.`, `f′(x) = 0 gives x = ${z(h)}.`), arrowsWhy, c.t(`f a donc un ${up ? "minimum" : "maximum"} en x = ${z(h)}.`, `So f has a ${up ? "minimum" : "maximum"} at x = ${z(h)}.`)], hints: [arrowsWhy, c.t("Teste une valeur simple de x de chaque côté.", "Test an easy value of x on each side.")],
      } satisfies Body;
    }
    const [u, v] = until(() => { const x = r.int(-4, 3), y = r.int(x + 1, 5); return (x + y) % 2 === 0 ? [x, y] as const : null; }), s = r.pick([1, -1]), up = s > 0, k = r.int(-5, 5), f = [q(k), q(3 * s * u * v), q((-3 * s * (u + v)) / 2), q(s)], fp = [q(3 * s * u * v), q(-3 * s * (u + v)), q(3 * s)];
    const sg = up ? ["+", "0", "-", "0", "+"] : ["-", "0", "+", "0", "-"], fact = `${up ? "3" : "−3"}${inPar(factorText(u, true))}${inPar(factorText(v, true))}`;
    return {
      statement: d === 2 ? c.t(`f(x) = ${poly(f)}, donc f′(x) = ${poly(fp)} = ${fact}.`, `f(x) = ${poly(f)}, so f′(x) = ${poly(fp)} = ${fact}.`) : c.t(`f(x) = ${poly(f)}. Sa dérivée s'annule en ${z(u)} et ${z(v)}.`, `f(x) = ${poly(f)}. Its derivative is zero at ${z(u)} and ${z(v)}.`), question: c.t("Remplis le signe de f′, puis les flèches de f.", "Fill in the sign of f′, then the arrows for f."),
      ...signs([u, v], [row("f′(x)", "sign", sg, false, c.t(`f′ est un trinôme de coefficient ${up ? "3, positif" : "−3, négatif"} : il a ce signe à l'extérieur des racines.`, `f′ is a quadratic with leading coefficient ${up ? "3, positive" : "−3, negative"}: it has that sign outside the roots.`)), row("f(x)", "var", sg.map((x) => (x === "0" ? "." : x === "+" ? "u" : "d")), false, arrowsWhy)], c),
      solution: [`f′(x) = ${poly(fp)} = ${fact}`, c.t(`f′ est ${up ? "positive" : "négative"} à l'extérieur de ${z(u)} et ${z(v)}, ${up ? "négative" : "positive"} entre les deux.`, `f′ is ${up ? "positive" : "negative"} outside ${z(u)} and ${z(v)}, ${up ? "negative" : "positive"} between them.`), arrowsWhy], hints: [c.t("Commence par la dérivée : son signe décide de tout.", "Start with the derivative: its sign decides everything."), arrowsWhy],
    } satisfies Body;
  },

  "region-systeme": (r, d, c) => demiPlans(r, d, c),
  "region-demi-plan": (r, d, c) => demiPlans(r, d, c),

  /** L'intégrale comme aire : poser les bornes, puis trouver celle qui manque. */
  "aire-integrale": (r, d, c) => {
    const g = { xmin: 0, xmax: 8, ymin: 0, ymax: 8 };
    if (d === 1) {
      const m = r.pick([q(1, 2), q(1), q(-1, 2)]), p = m.sign() < 0 ? r.int(5, 7) : r.int(1, 3), a = r.int(0, 4), b = r.int(a + 2, Math.min(8, m.eq(q(1)) ? 8 - p : 8)), cv: Coeffs = [q(p), m, q(0)];
      const wrong = until(() => { const x = r.int(0, 5), y = r.int(x + 1, 7); return x !== a && y !== b ? [x, y] as const : null; });
      return {
        statement: c.t(`Voici la courbe de ${fx(cv)}.`, `Here is the graph of ${fx(cv)}.`), question: c.t(`Place les bornes pour colorier l'aire que mesure ∫ f(x) dx, de ${a} à ${b}.`, `Place the ends to shade the area measured by ∫ f(x) dx from ${a} to ${b}.`),
        input: "area", spec: { type: "AREA", grid: g, curve: trace([p, m]), ticks: 1, start: [S(wrong[0]), S(wrong[1])], lock: false, target: { k: "bounds", a: S(a), b: S(b) }, unit: "" },
        solution: [c.t(`L'intégrale de ${a} à ${b} mesure l'aire entre la courbe, l'axe des abscisses et les droites x = ${a} et x = ${b}.`, `The integral from ${a} to ${b} measures the area between the graph, the x-axis and the lines x = ${a} and x = ${b}.`), c.t(`Ici c'est un trapèze d'aire ${fq(curveArea(trace([p, m]), q(a), q(b)))}.`, `Here it is a trapezium of area ${fq(curveArea(trace([p, m]), q(a), q(b)))}.`)],
        hints: [c.t("Le nombre du bas est la borne de gauche, celui du haut la borne de droite.", "The lower number is the left end, the upper number the right end."), c.t("Les bornes sont des valeurs de x : elles se lisent sur l'axe horizontal.", "The ends are x-values: read them on the horizontal axis.")],
      } satisfies Body;
    }
    const { cs, a, b, v } = until(() => {
      const cv = d === 2 ? r.pick([[r.int(1, 4), 0], [r.int(0, 2), 1], [0, 2], [r.int(1, 3), q(1, 2)], [r.int(5, 8), -1]] as (Q | number)[][]) : r.pick([[0, 0, q(3, 4)], [0, 0, 3], [1, 0, q(3, 4)], [0, 3, q(-3, 8)], [0, 4, q(-1, 2)], [2, 0, q(3, 8)]] as (Q | number)[][]);
      const lo = d === 2 ? r.int(0, 3) : r.int(0, 2), hi = r.int(lo + 1, 7), area = curveArea(trace(cv), q(lo), q(hi)), at0 = Array.from({ length: 9 }, (_, x) => curveValue(trace(cv), q(x))!.toNumber()), fine = at0.every((y, x) => y >= 0 && (x < lo || x > hi || y <= 8)); // jamais sous l'axe : une seule borne convient
      return fine && area.isInteger() && area.cmp(q(2)) >= 0 && area.cmp(q(40)) <= 0 ? { cs: cv, a: lo, b: hi, v: area } : null;
    });
    const cv = cs.map((x) => (typeof x === "number" ? q(x) : x)), F = [q(0), ...cv.map((x, i) => x.div(q(i + 1)))], Fv = (x: number) => F.reduce((s, k, i) => s.add(k.mul(q(x).pow(i))), q(0)), start = until(() => { const y = r.int(a + 1, 7); return y !== b ? y : null; });
    return {
      statement: c.t(`Voici la courbe de f(x) = ${poly(cs)}.`, `Here is the graph of f(x) = ${poly(cs)}.`), question: c.t(`La borne de gauche reste en ${a}. Déplace l'autre pour que l'aire sous la courbe soit égale à ${fq(v)}.`, `The left end stays at ${a}. Move the other end so that the area under the graph equals ${fq(v)}.`),
      input: "area", spec: { type: "AREA", grid: g, curve: trace(cs), ticks: 1, start: [S(a), S(start)], lock: true, target: { k: "value", v: S(v), sample: [S(a), S(b)] }, unit: "" },
      solution: [c.t(`Une primitive de f est F(x) = ${poly(F)}.`, `An antiderivative of f is F(x) = ${poly(F)}.`), c.t(`L'aire de ${a} à b vaut F(b) − F(${a}), avec F(${a}) = ${fq(Fv(a))}.`, `The area from ${a} to b is F(b) − F(${a}), with F(${a}) = ${fq(Fv(a))}.`), c.t(`Il faut F(b) = ${fq(v.add(Fv(a)))}, donc b = ${b}.`, `You need F(b) = ${fq(v.add(Fv(a)))}, so b = ${b}.`)],
      hints: [c.t("Compte d'abord les carreaux pour avoir un ordre de grandeur.", "Count the squares first to get a rough idea."), c.t("Écris l'aire avec une primitive, puis essaie des valeurs entières de b.", "Write the area with an antiderivative, then try whole values of b.")],
    } satisfies Body;
  },

  /** Distance parcourue : l'aire sous la courbe de vitesse. */
  "aire-distance": (r, d, c) => {
    const { path, T, dist } = until(() => {
      const t1 = d === 1 ? 0 : r.int(1, 3), v = r.int(2, 7), t2 = r.int(t1 + 1, 7), end = d === 3 ? r.int(t2 + 1, 10) : 10, p: P[] = d === 1 ? [{ x: 0, y: v }, { x: 10, y: v }] : d === 2 ? [{ x: 0, y: 0 }, { x: t1, y: v }, { x: 10, y: v }] : [{ x: 0, y: r.int(0, 2) }, { x: t1, y: v }, { x: t2, y: v }, { x: end, y: r.int(0, 1) }, ...(end < 10 ? [{ x: 10, y: 0 }] : [])];
      if (d === 3 && end < 10) p[3]!.y = 0;
      const tt = r.int(d === 1 ? 2 : t1 + 1, d === 3 ? end : 10), s = curveArea({ path: p }, q(0), q(tt)); return s.isInteger() && s.cmp(q(4)) >= 0 && !curveValue({ path: p }, q(tt))!.isZero() ? { path: p, T: tt, dist: s } : null;
    });
    const g = { xmin: 0, xmax: 10, ymin: 0, ymax: 8 }, start = until(() => { const y = r.int(1, 9); return y !== T ? y : null; });
    const pieces = path.slice(1).flatMap((b, i) => { const a = path[i]!, hi = Math.min(b.x, T); if (hi <= a.x) return []; const yb = curveValue({ path }, q(hi))!, s = curveArea({ path }, q(a.x), q(hi)); return [c.t(`de ${a.x} s à ${hi} s : (${a.y} + ${fq(yb)}) × ${hi - a.x} / 2 = ${fq(s)} m`, `from ${a.x} s to ${hi} s: (${a.y} + ${fq(yb)}) × ${hi - a.x} / 2 = ${fq(s)} m`)]; });
    return {
      statement: c.t("La courbe donne la vitesse d'une moto (en m/s) en fonction du temps (en s).", "The graph shows the speed of a motorbike (in m/s) against time (in s)."), question: c.t(`Déplace la borne de droite jusqu'à l'instant où la moto a parcouru ${fq(dist)} m depuis le départ.`, `Move the right end to the moment when the motorbike has travelled ${fq(dist)} m from the start.`),
      input: "area", spec: { type: "AREA", grid: g, curve: { path }, ticks: 1, start: ["0", S(start)], lock: true, target: { k: "value", v: S(dist), sample: ["0", S(T)] }, unit: "m" },
      solution: [c.t("La distance parcourue est l'aire sous la courbe de vitesse.", "The distance travelled is the area under the speed graph."), ...pieces, c.t(`En tout ${fq(dist)} m à t = ${T} s.`, `That makes ${fq(dist)} m at t = ${T} s.`)],
      hints: [c.t("Un carreau représente 1 m/s pendant 1 s, donc 1 m.", "One square is 1 m/s for 1 s, so 1 m."), c.t("Découpe l'aire en rectangles, triangles et trapèzes.", "Cut the area into rectangles, triangles and trapeziums.")],
    } satisfies Body;
  },

  /** Arbre pondéré : compléter à partir d'un énoncé. */
  "arbre-conditionnel": (r, d, c) => {
    const ctx = r.pick([
      { first: [c.t("Vacciné", "Vaccinated"), c.t("Non vacciné", "Not vaccinated")], second: [c.t("Malade", "Ill"), c.t("Pas malade", "Not ill")], fr: (a: string, b: string, e: string) => `Dans un village, ${a} des habitants sont vaccinés contre une maladie. Parmi les vaccinés, ${b} tombent malades ; parmi les autres, ${e}.`, en: (a: string, b: string, e: string) => `In a village, ${a} of the people are vaccinated against a disease. Among the vaccinated, ${b} fall ill; among the others, ${e}.`, hi: false },
      { first: [c.t("Interne", "Boarder"), c.t("Externe", "Day pupil")], second: [c.t("Sport", "Sport"), c.t("Pas de sport", "No sport")], fr: (a: string, b: string, e: string) => `Dans un lycée, ${a} des élèves sont internes. Parmi les internes, ${b} font du sport ; parmi les externes, ${e}.`, en: (a: string, b: string, e: string) => `In a school, ${a} of the pupils are boarders. Among the boarders, ${b} play a sport; among the day pupils, ${e}.`, hi: true },
      { first: [c.t("Machine A", "Machine A"), c.t("Machine B", "Machine B")], second: [c.t("Défaut", "Faulty"), c.t("Bon", "Good")], fr: (a: string, b: string, e: string) => `Un atelier a deux machines. La machine A fabrique ${a} des pièces. Parmi celles de A, ${b} ont un défaut ; parmi celles de B, ${e}.`, en: (a: string, b: string, e: string) => `A workshop has two machines. Machine A makes ${a} of the parts. Among those from A, ${b} are faulty; among those from B, ${e}.`, hi: false },
    ]);
    const { a, b, e } = until(() => { const x = r.pick([2, 3, 4, 6, 7, 8]) * 10, y = ctx.hi ? r.int(4, 9) * 10 : r.pick([5, 10, 15, 20]), w = ctx.hi ? r.int(2, 8) * 10 : r.pick([10, 25, 30, 40]); return new Set([x, y, w, 100 - x, 100 - y, 100 - w]).size === 6 ? { a: x, b: y, e: w } : null; });
    const pc = (x: number) => c.t(`${x} %`, `${x}%`), Pr = [a, 100 - a, b, 100 - b, e, 100 - e].map((x) => q(x, 100)), W = (x: Q) => probText(S(x), "dec", c.l === "en"), why0 = treeWhy(c, ctx.first as [string, string]);
    const inter = Pr[0]!.mul(Pr[2]!), dec = c.t(`${W(inter)}`, `${W(inter)}`);
    const st = d < 3 ? c.t(ctx.fr(pc(a), pc(b), pc(e)), ctx.en(pc(a), pc(b), pc(e))) : c.t(`On sait que P(${ctx.first[0]}) = ${W(Pr[0]!)}, que P(${ctx.first[0]} et ${ctx.second[0]}) = ${dec}, et que parmi « ${ctx.first[1]} », ${pc(e)} sont « ${ctx.second[0]} ».`, `You know that P(${ctx.first[0]}) = ${W(Pr[0]!)}, that P(${ctx.first[0]} and ${ctx.second[0]}) = ${dec}, and that among "${ctx.first[1]}", ${pc(e)} are "${ctx.second[0]}".`);
    const condWhy = c.t(`probabilité conditionnelle : ${dec} ÷ ${W(Pr[0]!)} = ${W(Pr[2]!)}.`, `conditional probability: ${dec} ÷ ${W(Pr[0]!)} = ${W(Pr[2]!)}.`);
    return {
      statement: st, question: c.t("Pose les bonnes probabilités sur les branches vides de l'arbre.", "Put the right probabilities on the empty branches of the tree."),
      ...tree(r, { first: ctx.first as [string, string], second: ctx.second as [string, string], probs: Pr, given: d === 1 ? [0, 2, 4] : [], show: "dec", extra: d === 3 ? [inter, Pr[0]!.mul(Pr[4]!)] : [Pr[0]!.mul(Pr[2]!), Pr[1]!.mul(Pr[4]!), q(1, 2)], why: [c.t(`${W(Pr[0]!)} est donné dans l'énoncé.`, `${W(Pr[0]!)} is given in the question.`), why0.comp, d === 3 ? condWhy : why0.given(0), why0.comp, why0.given(1), why0.comp] }),
      solution: [c.t(`Premier niveau : ${W(Pr[0]!)} et 1 − ${W(Pr[0]!)} = ${W(Pr[1]!)}.`, `First level: ${W(Pr[0]!)} and 1 − ${W(Pr[0]!)} = ${W(Pr[1]!)}.`), ...(d === 3 ? [c.t(`P(${ctx.first[0]} et ${ctx.second[0]}) se lit au bout du chemin, pas sur la branche. Sur la branche : ${dec} ÷ ${W(Pr[0]!)} = ${W(Pr[2]!)}.`, `P(${ctx.first[0]} and ${ctx.second[0]}) belongs at the end of the path, not on the branch. On the branch: ${dec} ÷ ${W(Pr[0]!)} = ${W(Pr[2]!)}.`)] : [c.t(`Après « ${ctx.first[0]} » : ${W(Pr[2]!)} et ${W(Pr[3]!)}.`, `After "${ctx.first[0]}": ${W(Pr[2]!)} and ${W(Pr[3]!)}.`)]), c.t(`Après « ${ctx.first[1]} » : ${W(Pr[4]!)} et ${W(Pr[5]!)}.`, `After "${ctx.first[1]}": ${W(Pr[4]!)} and ${W(Pr[5]!)}.`)],
      hints: [c.t("« Parmi les… » annonce une branche du deuxième niveau.", "\"Among the…\" announces a branch on the second level."), c.t("À chaque nœud, les deux branches font 1 à elles deux.", "At each point, the two branches add up to 1.")],
    } satisfies Body;
  },

  /** Tirages successifs : l'arbre change selon qu'on remet ou non. */
  "arbre-tirage": (r, d, c) => {
    const R = r.int(2, d === 3 ? 6 : 4), N = until(() => { const n = r.int(2, d === 3 ? 7 : 5); return n !== R ? n : null; }), T = R + N, back = d === 1, A = c.t("Rouge", "Red"), B = c.t("Verte", "Green");
    const Pr = back ? [q(R, T), q(N, T), q(R, T), q(N, T), q(R, T), q(N, T)] : [q(R, T), q(N, T), q(R - 1, T - 1), q(N, T - 1), q(R, T - 1), q(N - 1, T - 1)];
    const f = (n: number, k: number) => (gcd(n, k) === 1 ? `${n}/${k}` : `${n}/${k} = ${fq(q(n, k))}`);
    const w1 = c.t(`il y a ${T} billes en tout au premier tirage.`, `there are ${T} marbles in all for the first draw.`), w2 = back ? c.t(`on a remis la bille : le sac n'a pas changé, toujours ${T} billes.`, `the marble was put back: the bag is the same, still ${T} marbles.`) : c.t(`une bille est sortie du sac : il n'en reste que ${T - 1}.`, `one marble is out of the bag: only ${T - 1} are left.`);
    return {
      statement: c.t(`Un sac contient ${R} billes rouges et ${N} vertes. On tire une bille${back ? ", on la remet," : " sans la remettre,"} puis on en tire une seconde.`, `A bag holds ${R} red marbles and ${N} green ones. You draw one marble${back ? ", put it back," : " and keep it out,"} then draw a second one.`),
      question: c.t("Pose les bonnes probabilités sur les branches de l'arbre.", "Put the right probabilities on the branches of the tree."),
      ...tree(r, { first: [A, B], second: [A, B], probs: Pr, given: d === 1 ? [0] : d === 2 ? [0, 1] : [], show: "frac", extra: back ? [q(R - 1, T - 1), q(N - 1, T - 1), q(1, T)] : [q(1, T - 1), q(R, T).eq(Pr[2]!) ? q(1, 2) : q(R - 1, T), q(N, T)], why: [w1, w1, w2, w2, w2, w2] }),
      solution: [c.t(`Premier tirage : rouge ${f(R, T)}, verte ${f(N, T)}.`, `First draw: red ${f(R, T)}, green ${f(N, T)}.`), back ? c.t("On remet la bille : les probabilités du second tirage sont les mêmes partout.", "The marble goes back: the second draw has the same probabilities everywhere.") : c.t(`Après une rouge : rouge ${f(R - 1, T - 1)}, verte ${f(N, T - 1)}.`, `After a red: red ${f(R - 1, T - 1)}, green ${f(N, T - 1)}.`), ...(back ? [] : [c.t(`Après une verte : rouge ${f(R, T - 1)}, verte ${f(N - 1, T - 1)}.`, `After a green: red ${f(R, T - 1)}, green ${f(N - 1, T - 1)}.`)])],
      hints: [back ? c.t("Avec remise, le sac est le même au second tirage.", "With replacement, the bag is the same for the second draw.") : c.t("Sans remise, il manque une bille au second tirage : laquelle ?", "Without replacement, one marble is missing for the second draw: which one?"), c.t("À chaque nœud, les deux branches font 1 à elles deux.", "At each point, the two branches add up to 1.")],
    } satisfies Body;
  },
} satisfies Record<string, Gen>;

export const PLATEAU_BASE = {
  "figure-milieu": "distance-milieu", "figure-aire": "perimetre-aire", "figure-rectangle": "pythagore", "figure-vecteur": "vecteur-point", "figure-colineaire": "colinearite",
  "figure-image": "transformations", "figure-homothetie": "homothetie", "figure-barycentre": "barycentre", "figure-scalaire": "scalaire", "figure-complexe": "complexe-point",
  "repere-antecedent": "courbe-reference", "repere-extremum": "extremum", "repere-systeme": "systeme",
  "tableau-produit": "signe-trinome", "tableau-quotient": "fonction-rationnelle", "tableau-variations": "derivee-poly",
  "region-systeme": "regionnement", "region-demi-plan": "inequation", "aire-integrale": "integrale", "aire-distance": "cinematique",
  "arbre-conditionnel": "arbre-proba", "arbre-tirage": "proba",
} as const satisfies Record<keyof typeof plateaux, BaseName>;
export type PlateauName = keyof typeof plateaux;
