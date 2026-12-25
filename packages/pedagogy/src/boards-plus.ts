/**
 * Plateaux où l'on cherche, au lieu de reproduire : construire une figure qui
 * respecte des contraintes (plusieurs réponses justes), repérer des points sur
 * une courbe, remplir un tableau de signes, choisir une région du plan,
 * délimiter une aire, compléter un arbre de probabilités, juger une affirmation.
 *
 * Même règle que boards.ts : le navigateur reçoit de quoi dessiner, jamais la
 * réponse ; la correction se fait ici, en calcul exact.
 */
import { z } from "zod";
import { MathError, Q } from "./numbers";
import { formatQ } from "./format";
import { GridSchema, inGrid, ratOf, type Grid } from "./boards";
import { arity, tryClaim, type Claim } from "./claims";
import { ClaimSchema } from "./claim-schema";
import type { Result, Verdict } from "./validate";

const rat = z.string().regex(/^-?\d+(\/\d+)?$/, "rationnel attendu, ex. -3/2");
const XY = z.object({ x: z.int(), y: z.int() });
type XY = z.infer<typeof XY>;
const M = "−";
const num = (q: Q) => formatQ(q);
const zed = (n: number) => (n < 0 ? `${M}${-n}` : String(n));

// ───────── courbe tracée : un polynôme, ou une ligne brisée ─────────

export const TracedCurve = z.union([
  z.object({ coeffs: z.array(rat).min(1).max(5) }),
  z.object({ path: z.array(XY).min(2).max(8) }).refine((c) => c.path.every((p, i) => i === 0 || p.x > c.path[i - 1]!.x), "ligne brisée : x croissants"),
]);
export type TracedCurve = z.infer<typeof TracedCurve>;
/** Valeur en x, ou null hors de la ligne brisée. */
export function curveValue(c: TracedCurve, x: Q): Q | null {
  if ("coeffs" in c) return c.coeffs.map(ratOf).reduceRight((s, k) => s.mul(x).add(k), Q.ZERO);
  for (let i = 1; i < c.path.length; i++) {
    const a = c.path[i - 1]!, b = c.path[i]!;
    if (x.cmp(Q.of(a.x)) >= 0 && x.cmp(Q.of(b.x)) <= 0) return Q.of(a.y).add(x.sub(Q.of(a.x)).mul(new Q(BigInt(b.y - a.y), BigInt(b.x - a.x))));
  }
  return null;
}
/** Aire algébrique sous la courbe entre a et b. */
export function curveArea(c: TracedCurve, a: Q, b: Q): Q {
  if ("coeffs" in c) { const F = (x: Q) => c.coeffs.map(ratOf).reduce((s, k, i) => s.add(k.mul(x.pow(i + 1)).div(Q.of(i + 1))), Q.ZERO); return F(b).sub(F(a)); }
  const s = a.cmp(b) <= 0 ? 1 : -1, lo = s > 0 ? a : b, hi = s > 0 ? b : a;
  const xs = [lo, ...c.path.map((p) => Q.of(p.x)).filter((x) => x.cmp(lo) > 0 && x.cmp(hi) < 0), hi];
  let t = Q.ZERO;
  for (let i = 1; i < xs.length; i++) t = t.add(curveValue(c, xs[i - 1]!)!.add(curveValue(c, xs[i]!)!).mul(xs[i]!.sub(xs[i - 1]!)).div(Q.of(2)));
  return s > 0 ? t : t.neg();
}

// ───────── figure sous contraintes ─────────

const Name = z.string().regex(/^[A-Z][′'₀-₉]?$/);
export const ShapeRule = z.discriminatedUnion("k", [
  z.object({ k: z.literal("at"), p: Name, x: z.int(), y: z.int() }),
  z.object({ k: z.literal("right"), at: Name, b: Name, c: Name }),
  z.object({ k: z.literal("iso"), at: Name, b: Name, c: Name }),
  /** Aire du polygone, sommets dans l'ordre. */
  z.object({ k: z.literal("area"), of: z.array(Name).min(3).max(4), value: rat }),
  /** Quadrilatère ABCD parallélogramme (non aplati). */
  z.object({ k: z.literal("para"), of: z.array(Name).length(4) }),
  z.object({ k: z.literal("line"), p: Name, a: Name, b: Name }),
  /** Distance au carré, donc entière. */
  z.object({ k: z.literal("dist"), a: Name, b: Name, d2: z.int().positive() }),
  /** Produit scalaire de deux vecteurs issus du même point. */
  z.object({ k: z.literal("dot"), at: Name, b: Name, c: Name, value: z.int() }),
  z.object({ k: z.literal("parallel"), a: Name, b: Name, c: Name, d: Name }),
]);
export type ShapeRule = z.infer<typeof ShapeRule>;
export const ShapeSpec = z.object({
  type: z.literal("SHAPE"), grid: GridSchema,
  points: z.array(z.object({ name: Name, x: z.int(), y: z.int(), free: z.boolean() })).min(2).max(7),
  /** Segments à tracer entre deux points, par leurs noms. */
  sides: z.array(z.tuple([Name, Name])).max(8).default([]),
  /** Polygone colorié. */
  fill: z.array(Name).max(5).default([]),
  /** Flèches (vecteurs). */
  arrows: z.array(z.tuple([Name, Name])).max(4).default([]),
  rules: z.array(ShapeRule).min(1).max(4),
  /** Une figure juste, pour la montrer après la correction. */
  sample: z.array(XY).min(1).max(3),
  /** Erreurs fréquentes : si les points mobiles sont là, on dit ce qui a dérapé. */
  pitfalls: z.array(z.object({ at: z.array(XY).min(1).max(3), why: z.string().max(240) })).max(4).default([]),
}).refine((s) => s.points.filter((p) => p.free).length === s.sample.length && s.points.every((p) => inGrid(p, s.grid)) && s.sample.every((p) => inGrid(p, s.grid)), "points invalides");
export type ShapeSpec = z.infer<typeof ShapeSpec>;

/** Positions de tous les points quand les mobiles sont en `free`. */
export const placed = (s: ShapeSpec, free: readonly XY[]): Map<string, XY> => { let k = 0; return new Map(s.points.map((p) => [p.name, p.free ? free[k++]! : { x: p.x, y: p.y }])); };
export const polygonArea2 = (ps: readonly XY[]) => Math.abs(ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]!; return s + p.x * q.y - q.x * p.y; }, 0));
const d2 = (a: XY, b: XY) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
/** √n simplifié, en texte : √20 → 2√5. */
export function rootText(n: number): string { let k = 1, r = n; for (let p = 2; p * p <= r; p++) while (r % (p * p) === 0) { r /= p * p; k *= p; } return r === 1 ? String(k) : k === 1 ? `√${r}` : `${k}√${r}`; }
type Tr = (fr: string, en: string) => string;
/** null si la contrainte est respectée, sinon ce qu'il faut revoir, mesuré sur la figure de l'élève. */
export function shapeIssue(r: ShapeRule, at: Map<string, XY>, tr: Tr): string | null {
  const P = (n: string) => at.get(n)!, seg = (a: string, b: string) => `${a}${b} = ${rootText(d2(P(a), P(b)))}`;
  switch (r.k) {
    case "at": { const p = P(r.p); return p.x === r.x && p.y === r.y ? null : tr(`${r.p} n'est pas au bon endroit.`, `${r.p} is not in the right place.`); }
    case "right": { const A = P(r.at), B = P(r.b), C = P(r.c); if (!d2(A, B) || !d2(A, C)) return tr(`Deux points sont confondus : écarte-les.`, `Two points are in the same place: move them apart.`);
      return (B.x - A.x) * (C.x - A.x) + (B.y - A.y) * (C.y - A.y) === 0 ? null : tr(`L'angle en ${r.at} n'est pas droit : ${r.at}${r.b}² + ${r.at}${r.c}² = ${d2(A, B) + d2(A, C)}, mais ${r.b}${r.c}² = ${d2(B, C)}.`, `The angle at ${r.at} is not a right angle: ${r.at}${r.b}² + ${r.at}${r.c}² = ${d2(A, B) + d2(A, C)}, but ${r.b}${r.c}² = ${d2(B, C)}.`); }
    case "iso": { const A = P(r.at), B = P(r.b), C = P(r.c); if (!d2(A, B) || polygonArea2([A, B, C]) === 0) return tr("Ton triangle est aplati : sors le point de la droite.", "Your triangle is flat: move the point off the line.");
      return d2(A, B) === d2(A, C) ? null : tr(`Les deux côtés n'ont pas la même longueur : ${seg(r.at, r.b)} et ${seg(r.at, r.c)}.`, `The two sides do not have the same length: ${seg(r.at, r.b)} and ${seg(r.at, r.c)}.`); }
    case "area": { const a2 = Q.of(polygonArea2(r.of.map(P))).div(Q.of(2)), want = ratOf(r.value); return a2.eq(want) ? null : tr(`L'aire de ${r.of.join("")} vaut ${num(a2)} carreau${a2.cmp(Q.of(2)) >= 0 ? "x" : ""}, il en faut ${num(want)}.`, `The area of ${r.of.join("")} is ${num(a2)} squares; it must be ${num(want)}.`); }
    case "para": { const [A, B, C, D] = r.of.map(P) as [XY, XY, XY, XY]; if (polygonArea2([A, B, C]) === 0) return tr("Ton quadrilatère est aplati.", "Your shape is flat.");
      const v = `(${zed(B.x - A.x)} ; ${zed(B.y - A.y)})`, w = `(${zed(C.x - D.x)} ; ${zed(C.y - D.y)})`; return B.x - A.x === C.x - D.x && B.y - A.y === C.y - D.y ? null : tr(`Pour aller de ${r.of[0]} à ${r.of[1]}, on fait ${v} ; de ${r.of[3]} à ${r.of[2]}, ${w}. Il faut le même déplacement.`, `From ${r.of[0]} to ${r.of[1]} the move is ${v.replace(" ;", ",")}; from ${r.of[3]} to ${r.of[2]} it is ${w.replace(" ;", ",")}. The two moves must be the same.`); }
    case "line": { const p = P(r.p), a = P(r.a), b = P(r.b); return (b.x - a.x) * (p.y - a.y) === (b.y - a.y) * (p.x - a.x) ? null : tr(`${r.p} n'est pas sur la droite (${r.a}${r.b}).`, `${r.p} is not on line ${r.a}${r.b}.`); }
    case "dist": { const got = d2(P(r.a), P(r.b)); return got === r.d2 ? null : tr(`${seg(r.a, r.b)}, il faut ${rootText(r.d2)}.`, `${seg(r.a, r.b)}; it must be ${rootText(r.d2)}.`); }
    case "dot": { const A = P(r.at), B = P(r.b), C = P(r.c); if (!d2(A, C)) return tr(`${r.c} est confondu avec ${r.at}.`, `${r.c} is in the same place as ${r.at}.`); const v = (B.x - A.x) * (C.x - A.x) + (B.y - A.y) * (C.y - A.y);
      return v === r.value ? null : tr(`Le produit scalaire vaut (${zed(B.x - A.x)}) × (${zed(C.x - A.x)}) + (${zed(B.y - A.y)}) × (${zed(C.y - A.y)}) = ${zed(v)}, il faut ${zed(r.value)}.`, `The scalar product is (${zed(B.x - A.x)}) × (${zed(C.x - A.x)}) + (${zed(B.y - A.y)}) × (${zed(C.y - A.y)}) = ${zed(v)}; it must be ${zed(r.value)}.`); }
    case "parallel": { const a = P(r.a), b = P(r.b), c = P(r.c), d = P(r.d); if (!d2(c, d)) return tr(`${r.c} et ${r.d} sont confondus.`, `${r.c} and ${r.d} are in the same place.`);
      return (b.x - a.x) * (d.y - c.y) === (b.y - a.y) * (d.x - c.x) ? null : tr(`(${r.a}${r.b}) et (${r.c}${r.d}) ne sont pas parallèles.`, `${r.a}${r.b} and ${r.c}${r.d} are not parallel.`); }
  }
}

// ───────── repères sur une courbe ─────────

export const SpotsSpec = z.object({
  type: z.literal("SPOTS"), grid: GridSchema, curve: TracedCurve, other: TracedCurve.optional(),
  /** Ce qu'on cherche : f(x) = k, f(x) = g(x), ou tangente horizontale. */
  ask: z.enum(["level", "meet", "flat"]), level: z.int().optional(),
  /** Montrer la droite y = k (premier niveau). */
  guide: z.boolean().default(false),
  /** Crans par unité. */
  ticks: z.union([z.literal(1), z.literal(2)]).default(1),
  expected: z.array(rat).max(4),
}).refine((s) => s.expected.every((x) => { const q = ratOf(x), y = curveValue(s.curve, q); return Number(q.d) <= s.ticks && y !== null && y.cmp(Q.of(s.grid.ymin)) >= 0 && y.cmp(Q.of(s.grid.ymax)) <= 0; }), "repère hors du tracé");
export type SpotsSpec = z.infer<typeof SpotsSpec>;

// ───────── tableau de signes ou de variations ─────────

/** Cases d'une ligne : intervalle, valeur, intervalle… « + », « - » ; « 0 », « ! » (double barre), « | » (rien) ; « u », « d » (flèches). */
const SIGN_CELL = /^[+\-0!|ud.]$/;
export const SignsSpec = z.object({
  type: z.literal("SIGNS"),
  /** Bornes affichées en tête : « −∞ », « −1 », « 3 », « +∞ ». */
  xs: z.array(z.string().min(1).max(8)).min(3).max(6),
  rows: z.array(z.object({ label: z.string().min(1).max(24), kind: z.enum(["sign", "var"]), cells: z.array(z.string().regex(SIGN_CELL)), given: z.array(z.boolean()), why: z.string().max(240) })).min(1).max(5),
}).refine((s) => s.rows.every((r) => r.cells.length === 2 * (s.xs.length - 1) - 1 && r.given.length === r.cells.length && r.cells.every((c, i) => (r.kind === "var" ? (i % 2 ? c === "." && r.given[i]! : /[ud]/.test(c)) : i % 2 ? /[0!|]/.test(c) : /[+-]/.test(c)))) && s.rows.some((r) => r.given.some((x) => !x)), "tableau invalide");
export type SignsSpec = z.infer<typeof SignsSpec>;

// ───────── région du plan ─────────

export const RegionSpec = z.object({
  type: z.literal("REGION"), grid: GridSchema,
  /** a·x + b·y ≤ c (ou ≥). `text` : l'inéquation telle qu'elle est écrite dans l'énoncé. */
  lines: z.array(z.object({ a: z.int(), b: z.int(), c: z.int(), rel: z.enum(["≤", "≥"]), text: z.string().min(1).max(30) }).refine((l) => l.a !== 0 || l.b !== 0)).min(1).max(4),
});
export type RegionSpec = z.infer<typeof RegionSpec>;

// ───────── aire à délimiter ─────────

export const AreaSpec = z.object({
  type: z.literal("AREA"), grid: GridSchema, curve: TracedCurve, ticks: z.union([z.literal(1), z.literal(2)]).default(1),
  start: z.tuple([rat, rat]),
  /** La borne de gauche ne bouge pas. */
  lock: z.boolean().default(false),
  target: z.discriminatedUnion("k", [z.object({ k: z.literal("bounds"), a: rat, b: rat }), z.object({ k: z.literal("value"), v: rat, sample: z.tuple([rat, rat]) })]),
  unit: z.string().max(20).default(""),
}).refine((s) => s.target.k === "bounds" || curveArea(s.curve, ratOf(s.target.sample[0]), ratOf(s.target.sample[1])).eq(ratOf(s.target.v)), "aire incohérente");
export type AreaSpec = z.infer<typeof AreaSpec>;

// ───────── arbre de probabilités ─────────

export const TreeSpec = z.object({
  type: z.literal("TREE"),
  first: z.tuple([z.string().min(1).max(14), z.string().min(1).max(14)]),
  second: z.tuple([z.string().min(1).max(14), z.string().min(1).max(14)]),
  /** Branches : P(A), P(Ā), puis après A (S, S̄), puis après Ā (S, S̄). */
  probs: z.array(rat).length(6), given: z.array(z.boolean()).length(6),
  /** Étiquettes à poser, mélangées, avec des intrus. */
  tiles: z.array(rat).min(2).max(8),
  show: z.enum(["frac", "dec"]),
  why: z.array(z.string().max(240)).length(6),
}).refine((s) => { const p = s.probs.map(ratOf); return [0, 2, 4].every((i) => p[i]!.add(p[i + 1]!).eq(Q.ONE)) && s.probs.every((x, i) => s.given[i] || s.tiles.includes(x)) && s.given.some((x) => !x); }, "arbre invalide");
export type TreeSpec = z.infer<typeof TreeSpec>;

// ───────── affirmation à juger ─────────

export const WitnessSpec = z.object({
  type: z.literal("WITNESS"), claim: ClaimSchema, truth: z.boolean(),
  /** Entiers proposés à l'essai. */
  min: z.int(), max: z.int(), start: z.array(z.int()).min(1).max(2),
  /** Un contre-exemple, si l'affirmation est fausse. */
  sample: z.array(z.int()).max(2),
  /** Pourquoi c'est toujours vrai, ou ce que le contre-exemple montre. */
  why: z.string().min(1).max(300),
  /** Les deux membres s'affichent pendant l'essai (premiers niveaux). */
  live: z.boolean().default(false),
}).refine((s) => s.min < s.max && s.max - s.min <= 60 && s.start.length === arity(s.claim) && (s.truth ? s.sample.length === 0 : (() => { const t = tryClaim(s.claim, s.sample); return s.sample.length === arity(s.claim) && !t.ok && !t.out && s.sample.every((x) => x >= s.min && x <= s.max); })()), "affirmation incohérente");
export type WitnessSpec = z.infer<typeof WitnessSpec>;

export const PlusSpec = z.discriminatedUnion("type", [ShapeSpec, SpotsSpec, SignsSpec, RegionSpec, AreaSpec, TreeSpec, WitnessSpec]);
export type PlusSpec = z.infer<typeof PlusSpec>;
export const PLUS_TYPES = ["SHAPE", "SPOTS", "SIGNS", "REGION", "AREA", "TREE", "WITNESS"] as const;

// ───────── ce que reçoit le navigateur ─────────

/** Courbe à dessiner : un polynôme (termes par degré croissant) ou une ligne brisée. */
type Traced = { poly: number[] } | { path: XY[] };
const traced = (c: TracedCurve): Traced => ("coeffs" in c ? { poly: c.coeffs.map((x) => ratOf(x).toNumber()) } : { path: c.path });
/** Probabilité telle qu'on l'écrit dans l'arbre. */
export function probText(x: string, show: "frac" | "dec", en: boolean): string {
  const v = ratOf(x);
  if (show === "frac") return formatQ(v);
  const s = String(v.toNumber()); return en ? s : s.replace(".", ",");
}
export type PlusBoard =
  | { kind: "shape"; grid: Grid; points: { name: string; x: number; y: number; free: boolean }[]; sides: [string, string][]; fill: string[]; arrows: [string, string][] }
  | { kind: "spots"; grid: Grid; curve: Traced; other: Traced | null; level: number | null; ticks: number }
  | { kind: "signs"; xs: string[]; rows: { label: string; kind: "sign" | "var"; cells: (string | null)[] }[] }
  | { kind: "region"; grid: Grid; lines: { a: number; b: number; c: number; text: string }[] }
  | { kind: "area"; grid: Grid; curve: Traced; ticks: number; start: [number, number]; lock: boolean }
  | { kind: "tree"; first: [string, string]; second: [string, string]; fixed: (string | null)[]; tiles: { v: string; text: { fr: string; en: string } }[] }
  | { kind: "witness"; claim: Claim; min: number; max: number; start: number[]; live: boolean };
export function plusBoardOf(s: PlusSpec): PlusBoard {
  switch (s.type) {
    case "SHAPE": return { kind: "shape", grid: s.grid, points: s.points, sides: s.sides, fill: s.fill, arrows: s.arrows };
    case "SPOTS": return { kind: "spots", grid: s.grid, curve: traced(s.curve), other: s.other ? traced(s.other) : null, level: s.guide ? s.level ?? null : null, ticks: s.ticks };
    case "SIGNS": return { kind: "signs", xs: s.xs, rows: s.rows.map((r) => ({ label: r.label, kind: r.kind, cells: r.cells.map((c, i) => (r.given[i] ? c : null)) })) };
    // l'inéquation est dans l'énoncé ; ici, seulement la droite
    case "REGION": return { kind: "region", grid: s.grid, lines: s.lines.map(({ a, b, c, text }) => ({ a, b, c, text })) };
    case "AREA": return { kind: "area", grid: s.grid, curve: traced(s.curve), ticks: s.ticks, start: [ratOf(s.start[0]).toNumber(), ratOf(s.start[1]).toNumber()], lock: s.lock };
    case "TREE": return { kind: "tree", first: s.first, second: s.second, fixed: s.probs.map((p, i) => (s.given[i] ? p : null)), tiles: [...new Set([...s.tiles, ...s.probs.filter((_, i) => s.given[i])])].map((v) => ({ v, text: { fr: probText(v, s.show, false), en: probText(v, s.show, true) } })).map((t) => t) };
    case "WITNESS": return { kind: "witness", claim: s.claim, min: s.min, max: s.max, start: s.start, live: s.live };
  }
}
export type PlusSolution =
  | { kind: "shape"; at: XY[] } | { kind: "spots"; at: number[] } | { kind: "signs"; rows: string[][] } | { kind: "region"; signs: string }
  | { kind: "area"; at: [number, number] } | { kind: "tree"; probs: string[] } | { kind: "witness"; truth: boolean; sample: number[] };
export function plusSolutionOf(s: PlusSpec): PlusSolution {
  switch (s.type) {
    case "SHAPE": return { kind: "shape", at: s.sample };
    case "SPOTS": return { kind: "spots", at: s.expected.map((x) => ratOf(x).toNumber()) };
    case "SIGNS": return { kind: "signs", rows: s.rows.map((r) => r.cells) };
    case "REGION": return { kind: "region", signs: s.lines.map((l) => (l.rel === "≤" ? "-" : "+")).join("") };
    case "AREA": { const [a, b] = s.target.k === "bounds" ? [s.target.a, s.target.b] : s.target.sample; return { kind: "area", at: [ratOf(a).toNumber(), ratOf(b).toNumber()] }; }
    case "TREE": return { kind: "tree", probs: s.probs };
    case "WITNESS": return { kind: "witness", truth: s.truth, sample: s.sample };
  }
}

// ───────── correction ─────────

export type Judge = { verdict: (correct: boolean, score: number, given: string, expected: string, feedback?: string) => Verdict; tr: Tr; en: boolean };
const bad = (msg: string): Result => ({ status: "unreadable", message: msg });
const pt = (p: XY, en: boolean) => `(${zed(p.x)}${en ? ", " : " ; "}${zed(p.y)})`;
const clean = (raw: string) => raw.replace(/−/g, "-").replace(/\s/g, "");
const half = (xs: number) => 0.5 * xs;

export function gradePlus(spec: PlusSpec, raw: string, j: Judge): Result {
  const { tr, en, verdict } = j, t = clean(raw);
  switch (spec.type) {
    case "SHAPE": {
      const free = t.split("|").map((p) => /^(-?\d{1,2});(-?\d{1,2})$/.exec(p)).map((m) => (m ? { x: +m[1]!, y: +m[2]! } : null)), names = spec.points.filter((p) => p.free).map((p) => p.name);
      if (free.length !== names.length || free.some((p) => !p || !inGrid(p, spec.grid))) return bad(tr("Place chaque point sur la grille.", "Put every point on the grid."));
      const show = (ps: XY[]) => ps.map((p, i) => `${names[i]}${pt(p, en)}`).join(en ? ", " : " ; ");
      const ps = free as XY[], at = placed(spec, ps), issues = spec.rules.map((r) => shapeIssue(r, at, tr)), first = issues.find((x) => x !== null);
      const unique = spec.rules.every((r) => r.k === "at"), E = unique ? show(spec.sample) : tr(`par exemple ${show(spec.sample)}`, `for example ${show(spec.sample)}`);
      if (!first) return verdict(true, 1, show(ps), show(ps), unique ? undefined : tr("Toutes les conditions sont respectées. D'autres figures conviennent aussi.", "Every condition is met. Other shapes work too."));
      const pit = spec.pitfalls.find((p) => p.at.every((q, i) => q.x === ps[i]!.x && q.y === ps[i]!.y));
      return verdict(false, half(issues.filter((x) => x === null).length / issues.length), show(ps), E, pit?.why ?? first);
    }
    case "SPOTS": {
      const xs = t === "∅" ? [] : t.split(",").map((x) => { if (!/^-?\d{1,2}(\/2)?$/.test(x)) throw new MathError("FORMAT", "Repère illisible."); return ratOf(x); });
      if (xs.some((x) => Number(x.d) > spec.ticks || x.cmp(Q.of(spec.grid.xmin)) < 0 || x.cmp(Q.of(spec.grid.xmax)) > 0 || curveValue(spec.curve, x) === null)) return bad(tr("Pose tes repères sur la courbe.", "Put your markers on the curve."));
      const uniq = xs.filter((x, i) => xs.findIndex((y) => y.eq(x)) === i).sort((a, b) => a.cmp(b)), want = spec.expected.map(ratOf).sort((a, b) => a.cmp(b));
      const show = (ys: Q[]) => (ys.length ? ys.map((x) => `x = ${num(x)}`).join(en ? ", " : " ; ") : tr("aucun point", "no point"));
      const G = show(uniq), E = show(want), has = (l: Q[], x: Q) => l.some((y) => y.eq(x)), wrong = uniq.find((x) => !has(want, x)), hits = uniq.filter((x) => has(want, x)).length;
      if (!wrong && hits === want.length) return verdict(true, 1, G, E);
      if (wrong) {
        const y = curveValue(spec.curve, wrong)!, X = num(wrong);
        const say = spec.ask === "level" ? tr(`Pour x = ${X}, la courbe est à la hauteur ${num(y)}, pas ${zed(spec.level!)}.`, `At x = ${X} the curve is at height ${num(y)}, not ${zed(spec.level!)}.`)
          : spec.ask === "meet" ? (() => { const g = curveValue(spec.other!, wrong); return g === null ? null : tr(`Pour x = ${X}, une courbe est à la hauteur ${num(y)} et l'autre à ${num(g)} : elles ne se croisent pas là.`, `At x = ${X} one curve is at ${num(y)} and the other at ${num(g)}: they do not meet there.`); })()
          : tr(`Pour x = ${X}, la courbe monte ou descend encore : sa tangente n'est pas horizontale.`, `At x = ${X} the curve is still going up or down: its tangent is not horizontal.`);
        return verdict(false, want.length ? half(Math.max(0, hits - 1) / want.length) : 0, G, E, say ?? undefined);
      }
      return verdict(false, half(hits / want.length), G, E, uniq.length ? tr(`Tes repères sont justes, mais il en manque : il y en a ${want.length}.`, `Your markers are right, but some are missing: there are ${want.length}.`) : tr(`Il y a bien une réponse : regarde où la courbe ${spec.ask === "flat" ? "cesse de monter ou de descendre" : "passe à cette hauteur"}.`, `There is an answer: look where the curve ${spec.ask === "flat" ? "stops going up or down" : "reaches that height"}.`));
    }
    case "SIGNS": {
      const rows = t.split("/").map((r) => [...r]);
      if (rows.length !== spec.rows.length || rows.some((r, i) => r.length !== spec.rows[i]!.cells.length)) return bad(tr("Remplis chaque case du tableau.", "Fill in every cell of the table."));
      if (rows.some((r) => r.includes("?"))) return bad(tr("Il reste une case vide : touche-la pour la remplir.", "One cell is still empty: tap it to fill it in."));
      const cell = (c: string) => ({ "+": "+", "-": M, "0": "0", "!": "‖", "|": "|", u: "↗", d: "↘", ".": "" })[c] ?? c, line = (cs: string[]) => cs.map(cell).filter(Boolean).join(" ");
      const open = spec.rows.map((r, i) => i).filter((i) => spec.rows[i]!.given.some((x) => !x)), G = open.map((i) => `${spec.rows[i]!.label} : ${line(rows[i]!)}`).join(" · "), E = open.map((i) => `${spec.rows[i]!.label} : ${line(spec.rows[i]!.cells)}`).join(" · ");
      let total = 0, good = 0, first: [number, number] | null = null;
      spec.rows.forEach((r, i) => r.cells.forEach((c, k) => { if (r.given[k]) return; total++; if (rows[i]![k] === c) good++; else first ??= [i, k]; }));
      if (!first) return verdict(true, 1, G, E);
      const [i, k] = first as [number, number], where = k % 2 ? tr(`en x = ${spec.xs[(k + 1) / 2]}`, `at x = ${spec.xs[(k + 1) / 2]}`) : tr(`entre ${spec.xs[k / 2]} et ${spec.xs[k / 2 + 1]}`, `between ${spec.xs[k / 2]} and ${spec.xs[k / 2 + 1]}`);
      return verdict(false, good * 2 >= total ? half(good / total) : 0, G, E, tr(`À revoir ${where}, ligne ${spec.rows[i]!.label}. ${spec.rows[i]!.why}`, `Check the row ${spec.rows[i]!.label} ${where}. ${spec.rows[i]!.why}`));
    }
    case "REGION": {
      if (t.length !== spec.lines.length || /[^+-]/.test(t)) return bad(tr("Touche une région du plan.", "Tap a region of the plane."));
      const want = spec.lines.map((l) => (l.rel === "≤" ? "-" : "+")).join(""), miss = [...t].map((c, i) => (c === want[i] ? -1 : i)).filter((i) => i >= 0);
      const E = tr("la région où toutes les inéquations sont vraies", "the region where every inequality holds");
      if (!miss.length) return verdict(true, 1, E, E);
      const G = tr(`une région où ${miss.map((i) => spec.lines[i]!.text).join(" et ")} ${miss.length > 1 ? "sont fausses" : "est fausse"}`, `a region where ${miss.map((i) => spec.lines[i]!.text).join(" and ")} ${miss.length > 1 ? "are" : "is"} false`);
      const l = spec.lines[miss[0]!]!, onLine = l.c === 0, p = onLine ? (l.a !== 0 ? { x: 1, y: 0 } : { x: 0, y: 1 }) : { x: 0, y: 0 }, v = l.a * p.x + l.b * p.y, ok = l.rel === "≤" ? v <= l.c : v >= l.c;
      return verdict(false, half(1 - miss.length / spec.lines.length), G, E, tr(`Pour ${l.text}, teste le point ${pt(p, en)} : l'inéquation y est ${ok ? "vraie, il faut donc prendre son côté" : "fausse, il faut donc prendre l'autre côté"}.`, `For ${l.text}, test the point ${pt(p, en)}: the inequality is ${ok ? "true there, so take its side" : "false there, so take the other side"}.`));
    }
    case "AREA": {
      const m = /^(-?\d{1,2}(?:\/2)?);(-?\d{1,2}(?:\/2)?)$/.exec(t);
      if (!m) return bad(tr("Place les deux bornes.", "Place both ends."));
      const a = ratOf(m[1]!), b = ratOf(m[2]!), inside = (x: Q) => x.cmp(Q.of(spec.grid.xmin)) >= 0 && x.cmp(Q.of(spec.grid.xmax)) <= 0 && Number(x.d) <= spec.ticks && curveValue(spec.curve, x) !== null;
      if (!inside(a) || !inside(b) || (spec.lock && !a.eq(ratOf(spec.start[0])))) return bad(tr("Une borne est hors de la courbe.", "One end is off the curve."));
      if (a.cmp(b) >= 0) return bad(tr("La borne de gauche doit être avant celle de droite.", "The left end must come before the right end."));
      const area = curveArea(spec.curve, a, b), u = spec.unit ? ` ${spec.unit}` : "", show = (x: Q, y: Q) => tr(`de ${num(x)} à ${num(y)}`, `from ${num(x)} to ${num(y)}`);
      if (spec.target.k === "bounds") {
        const A = ratOf(spec.target.a), B = ratOf(spec.target.b), okA = A.eq(a), okB = B.eq(b);
        if (okA && okB) return verdict(true, 1, show(a, b), show(A, B));
        return verdict(false, okA || okB ? 0.5 : 0, show(a, b), show(A, B), okA ? tr("La borne de gauche est juste, pas celle de droite.", "The left end is right, the right end is not.") : okB ? tr("La borne de droite est juste, pas celle de gauche.", "The right end is right, the left end is not.") : undefined);
      }
      const v = ratOf(spec.target.v), G = tr(`${show(a, b)}, l'aire vaut ${num(area)}${u}`, `${show(a, b)}, the area is ${num(area)}${u}`), [sa, sb] = spec.target.sample.map(ratOf) as [Q, Q], E = tr(`${show(sa, sb)}, l'aire vaut ${num(v)}${u}`, `${show(sa, sb)}, the area is ${num(v)}${u}`);
      if (area.eq(v)) return verdict(true, 1, G, G);
      return verdict(false, 0, G, E, tr(`Entre tes bornes, l'aire vaut ${num(area)}${u} : c'est ${area.cmp(v) > 0 ? "trop" : "trop peu"}, il faut ${num(v)}${u}.`, `Between your ends the area is ${num(area)}${u}: that is ${area.cmp(v) > 0 ? "too much" : "too little"}; it must be ${num(v)}${u}.`));
    }
    case "TREE": {
      const xs = t.split(",");
      if (xs.length !== 6 || xs.some((x) => !/^\d{1,4}(\/\d{1,4})?$/.test(x))) return bad(tr("Pose une étiquette sur chaque branche vide.", "Put a card on every empty branch."));
      const p = xs.map((x, i) => (spec.given[i] ? ratOf(spec.probs[i]!) : ratOf(x))), names = (i: number) => (i < 2 ? spec.first[i]! : `${spec.first[i < 4 ? 0 : 1]} → ${spec.second[i % 2]}`);
      const w = (q: Q) => probText(q.toString(), spec.show, en), free = [0, 1, 2, 3, 4, 5].filter((i) => !spec.given[i]), show = (v: Q[]) => free.map((i) => `${names(i)} : ${w(v[i]!)}`).join(" · ");
      const want = spec.probs.map(ratOf), miss = free.filter((i) => !p[i]!.eq(want[i]!)), G = show(p), E = show(want);
      if (!miss.length) return verdict(true, 1, G, E);
      const off = [0, 2, 4].find((i) => !p[i]!.add(p[i + 1]!).eq(Q.ONE)), first = miss[0]!;
      const sum = off === undefined ? "" : tr(` D'ailleurs, les deux branches d'un même nœud doivent faire 1 : ici ${w(p[off]!)} + ${w(p[off + 1]!)} = ${w(p[off]!.add(p[off + 1]!))}.`, ` Also, the two branches from one point must add up to 1: here ${w(p[off]!)} + ${w(p[off + 1]!)} = ${w(p[off]!.add(p[off + 1]!))}.`);
      return verdict(false, half(1 - miss.length / free.length), G, E, `${tr(`Branche ${names(first)} :`, `Branch ${names(first)}:`)} ${spec.why[first]}${sum}`);
    }
    case "WITNESS": {
      const n = arity(spec.claim), name = (xs: number[]) => (n === 1 ? `${spec.claim.kind === "poly" ? "x" : "n"} = ${zed(xs[0]!)}` : `a = ${zed(xs[0]!)}${en ? ", " : " ; "}b = ${zed(xs[1]!)}`);
      const E = spec.truth ? tr("toujours vrai", "always true") : tr(`faux, par exemple pour ${name(spec.sample)}`, `false, for example when ${name(spec.sample)}`);
      if (t === "vrai") return spec.truth ? verdict(true, 1, E, E, spec.why) : verdict(false, 0, tr("toujours vrai", "always true"), E, tr(`Un seul contre-exemple suffit à la faire tomber : ${name(spec.sample)}. ${spec.why}`, `One counter-example is enough to break it: ${name(spec.sample)}. ${spec.why}`));
      const xs = t.split(";").map(Number);
      if (xs.length !== n || xs.some((x) => !Number.isInteger(x) || x < spec.min || x > spec.max)) return bad(tr("Choisis « toujours vrai », ou donne un contre-exemple.", "Choose \"always true\", or give a counter-example."));
      const r = tryClaim(spec.claim, xs), G = tr(`faux, par exemple pour ${name(xs)}`, `false, for example when ${name(xs)}`);
      if (r.out) return bad(tr("Ton exemple ne respecte pas la condition de départ : choisis-en un autre.", "Your example does not meet the starting condition: choose another one."));
      if (!r.ok) return verdict(true, 1, G, G, spec.why); // un contre-exemple vérifié est toujours juste
      return verdict(false, spec.truth ? 0 : 0.5, G, E, spec.truth ? tr(`Pour ${name(xs)}, l'affirmation est vraie : ce n'est pas un contre-exemple. ${spec.why}`, `When ${name(xs)} the statement is true: that is not a counter-example. ${spec.why}`) : tr(`Tu as raison, elle est fausse, mais pour ${name(xs)} elle reste vraie. Il fallait un cas où elle tombe : ${name(spec.sample)}.`, `You are right that it is false, but it still holds when ${name(xs)}. You needed a case where it fails: ${name(spec.sample)}.`));
    }
  }
}
