/**
 * Plateaux de manipulation : l'élève façonne une courbe, pose un intervalle sur
 * une droite graduée, place des points sur le cercle trigonométrique ou monte
 * des barres. La réponse est la position de ses pièces, toujours corrigée ici,
 * côté serveur, en calcul exact.
 *
 * Ce fichier ne connaît pas la langue de la correction : il décrit, mesure et
 * compare ; validate.ts rédige le verdict.
 */
import { z } from "zod";
import { MathError, Q } from "./numbers";
import { formatQ } from "./format";

const rat = z.string().regex(/^-?\d+(\/\d+)?$/, "rationnel attendu, ex. -3/2");
export const GridSchema = z.object({ xmin: z.int(), xmax: z.int(), ymin: z.int(), ymax: z.int() })
  .refine((g) => g.xmin < g.xmax && g.ymin < g.ymax && g.xmax - g.xmin <= 24 && g.ymax - g.ymin <= 24, "grille invalide");
export type Grid = z.infer<typeof GridSchema>;
const IntPoint = z.object({ x: z.int(), y: z.int() });
export type IntPoint = z.infer<typeof IntPoint>;

// ───────── courbe à façonner ─────────

/**
 * Deux poignées à coordonnées entières. Droite : deux de ses points.
 * Parabole : le sommet, puis un autre point. Réponse : « x;y|x;y ».
 */
export const CurveSpec = z.object({
  type: z.literal("CURVE"),
  family: z.enum(["line", "parabola"]),
  grid: GridSchema,
  start: z.array(IntPoint).length(2),
  /** La première poignée ne bouge pas (une tangente pivote autour du point de contact). */
  lockFirst: z.boolean().default(false),
  /** L'équation s'affiche pendant qu'on déplace (premier niveau). */
  readout: z.boolean().default(false),
  /** Courbe déjà tracée, que l'élève doit croiser ou toucher (sa formule est dans l'énoncé). */
  backdrop: z.array(z.array(rat).min(1).max(4)).max(2).default([]),
  /** Points repères affichés (A, B…), qui ne sont pas des poignées. */
  marks: z.array(z.object({ x: z.int(), y: z.int(), label: z.string().min(1).max(3) })).max(4).default([]),
  target: z.discriminatedUnion("kind", [
    /** Une seule bonne courbe : c0 + c1·x + c2·x². */
    z.object({ kind: z.literal("equals"), coeffs: z.array(rat).length(3) }),
    /** Toute courbe de la famille qui passe par ces points (affichés). */
    z.object({ kind: z.literal("through"), points: z.array(z.object({ x: rat, y: rat })).min(1).max(4) }),
  ]),
}).refine((s) => s.start.every((p) => inGrid(p, s.grid)), "poignée hors de la grille")
  .refine((s) => s.target.kind !== "equals" || (s.family === "line") === (s.target.coeffs[2] === "0"), "famille et coefficients incompatibles");
export type CurveSpec = z.infer<typeof CurveSpec>;

export const inGrid = (p: IntPoint, g: Grid) => p.x >= g.xmin && p.x <= g.xmax && p.y >= g.ymin && p.y <= g.ymax;
export type Coeffs = [c0: Q, c1: Q, c2: Q];
export const ratOf = (s: string): Q => { const [n, d] = s.split("/"); return new Q(BigInt(n!), BigInt(d ?? "1")); };

/** Courbe définie par deux poignées, ou la raison pour laquelle elle n'existe pas. */
export function curveOf(family: CurveSpec["family"], [p, q]: readonly [IntPoint, IntPoint]): Coeffs | "VERTICAL" | "FLAT" {
  if (p.x === q.x) return "VERTICAL";
  const dx = Q.of(q.x - p.x), dy = Q.of(q.y - p.y);
  if (family === "line") {
    const m = dy.div(dx);
    return [Q.of(p.y).sub(m.mul(Q.of(p.x))), m, Q.ZERO];
  }
  if (dy.isZero()) return "FLAT";
  const a = dy.div(dx.mul(dx)), h = Q.of(p.x);
  return [a.mul(h).mul(h).add(Q.of(p.y)), a.mul(h).mul(Q.of(-2)), a];
}
export const valueAt = ([c0, c1, c2]: Coeffs, x: Q) => c0.add(c1.mul(x)).add(c2.mul(x).mul(x));
export const sameCoeffs = (a: Coeffs, b: Coeffs) => a.every((c, i) => c.eq(b[i]!));
/** Sommet d'une parabole (c2 ≠ 0). */
export function vertexOf([c0, c1, c2]: Coeffs): { a: Q; h: Q; k: Q } {
  const h = c1.neg().div(c2.mul(Q.of(2)));
  return { a: c2, h, k: c0.sub(c2.mul(h).mul(h)) };
}

const M = "−";
const term = (q: Q) => formatQ(q);
/** « y = 2x − 3 » ; « y = −(x + 1)² + 4 » : la forme qui se lit sur le graphique. */
export function curveText(c: Coeffs): string {
  const [c0, c1, c2] = c;
  const signed = (q: Q) => (q.sign() < 0 ? ` ${M} ${term(q.neg())}` : ` + ${term(q)}`);
  const lead = (q: Q, rest: string) => (q.eq(Q.ONE) ? rest : q.eq(Q.of(-1)) ? `${M}${rest}` : `${q.d === 1n ? term(q) : `(${term(q)})`}${rest}`);
  if (c2.isZero()) {
    if (c1.isZero()) return `y = ${term(c0)}`;
    return `y = ${lead(c1, "x")}${c0.isZero() ? "" : signed(c0)}`;
  }
  const { h, k } = vertexOf(c);
  const inner = h.isZero() ? "x²" : `(x ${h.sign() > 0 ? M : "+"} ${term(h.sign() > 0 ? h : h.neg())})²`;
  return `y = ${lead(c2, inner)}${k.isZero() ? "" : signed(k)}`;
}

/** « 1;2|3;-1 » → deux poignées, ou null si illisible. */
export function parseHandles(raw: string): [IntPoint, IntPoint] | null {
  const m = /^\s*(-?\d{1,2});(-?\d{1,2})\|(-?\d{1,2});(-?\d{1,2})\s*$/.exec(raw.replace(/−/g, "-"));
  if (!m) return null;
  const n = m.slice(1).map(Number);
  return [{ x: n[0]!, y: n[1]! }, { x: n[2]!, y: n[3]! }];
}

// ───────── intervalle sur la droite graduée ─────────

const Bound = z.union([rat, z.literal("-inf"), z.literal("+inf")]);
const Part = z.object({ lo: Bound, hi: Bound, loClosed: z.boolean(), hiClosed: z.boolean() });
export type IntervalPart = z.infer<typeof Part>;
/** Réponse : « [-2;3[ », « ]-inf;1]U[4;+inf[ » ou « ∅ ». */
export const IntervalSpec = z.object({
  type: z.literal("INTERVAL"),
  /** Graduations : de min à max, `ticks` crans par unité. */
  axis: z.object({ min: z.int(), max: z.int(), ticks: z.int().min(1).max(4).default(1) }).refine((a) => a.min < a.max && a.max - a.min <= 20),
  expected: z.array(Part).max(2),
});
export type IntervalSpec = z.infer<typeof IntervalSpec>;

/** Borne : un rationnel, ou null pour l'infini. */
type B = { v: Q | null; closed: boolean };
export type Seg = { lo: B; hi: B };
const boundOf = (s: string, closed: boolean): B => (s === "-inf" || s === "+inf" ? { v: null, closed: false } : { v: ratOf(s), closed });
export const segOf = (p: IntervalPart): Seg => ({ lo: boundOf(p.lo, p.loClosed), hi: boundOf(p.hi, p.hiClosed) });

/** Lecture de la notation transmise par le plateau. */
export function parseIntervals(raw: string): Seg[] {
  const t = raw.replace(/\s/g, "").replace(/−/g, "-").replace(/∞/g, "inf").replace(/∪/g, "U");
  if (t === "∅" || t === "") return [];
  return t.split("U").map((part) => {
    const m = /^([[\]])(-inf|-?\d+(?:\/\d+)?);(\+inf|-?\d+(?:\/\d+)?)([[\]])$/.exec(part);
    if (!m) throw new MathError("FORMAT", "Intervalle illisible.");
    if ((m[2] === "-inf" && m[1] === "[") || (m[3] === "+inf" && m[4] === "]")) throw new MathError("INFINITE_CLOSED", "Un crochet ne se ferme jamais sur l'infini.");
    return { lo: boundOf(m[2]!, m[1] === "["), hi: boundOf(m[3]!, m[4] === "]") };
  });
}

/** Compare deux extrémités inférieures (null = −∞). */
const loKey = (b: B) => b.v;
/** Ensemble vide ? */
function empty(s: Seg): boolean {
  if (!s.lo.v || !s.hi.v) return false;
  const c = s.lo.v.cmp(s.hi.v);
  return c > 0 || (c === 0 && !(s.lo.closed && s.hi.closed));
}
/** Réunion triée, sans recouvrement : deux écritures du même ensemble donnent la même liste. */
export function normalize(xs: Seg[]): Seg[] {
  const live = xs.filter((s) => !empty(s)).sort((a, b) => {
    const x = loKey(a.lo), y = loKey(b.lo);
    if (!x || !y) return x === y ? 0 : x ? 1 : -1;
    const c = x.cmp(y);
    return c !== 0 ? c : a.lo.closed === b.lo.closed ? 0 : a.lo.closed ? -1 : 1;
  });
  const out: Seg[] = [];
  for (const s of live) {
    const last = out.at(-1);
    // recouvre ou touche la précédente (un point commun suffit)
    const touches = last && (!last.hi.v || !s.lo.v || last.hi.v.cmp(s.lo.v) > 0 || (last.hi.v.eq(s.lo.v) && (last.hi.closed || s.lo.closed)));
    if (!last || !touches) { out.push({ lo: { ...s.lo }, hi: { ...s.hi } }); continue; }
    if (!last.hi.v) continue;
    if (!s.hi.v) { last.hi = { v: null, closed: false }; continue; }
    const c = s.hi.v.cmp(last.hi.v);
    if (c > 0) last.hi = { ...s.hi };
    else if (c === 0) last.hi = { v: last.hi.v, closed: last.hi.closed || s.hi.closed };
  }
  return out;
}
const sameB = (a: B, b: B) => (a.v === null ? b.v === null : b.v !== null && a.v.eq(b.v) && a.closed === b.closed);
export const sameSet = (a: Seg[], b: Seg[]) => { const x = normalize(a), y = normalize(b); return x.length === y.length && x.every((s, i) => sameB(s.lo, y[i]!.lo) && sameB(s.hi, y[i]!.hi)); };
/** Mêmes bornes, crochets éventuellement différents. */
export const sameBounds = (a: Seg[], b: Seg[]) => {
  const x = normalize(a), y = normalize(b), v = (p: B, q: B) => (p.v === null ? q.v === null : q.v !== null && p.v.eq(q.v));
  return x.length === y.length && x.every((s, i) => v(s.lo, y[i]!.lo) && v(s.hi, y[i]!.hi));
};
/** Complémentaire dans ℝ. */
export function complement(xs: Seg[]): Seg[] {
  const n = normalize(xs), out: Seg[] = [];
  let lo: B = { v: null, closed: false };
  for (const s of n) {
    if (s.lo.v) out.push({ lo, hi: { v: s.lo.v, closed: !s.lo.closed } });
    if (!s.hi.v) return normalize(out);
    lo = { v: s.hi.v, closed: !s.hi.closed };
  }
  out.push({ lo, hi: { v: null, closed: false } });
  return normalize(out);
}
/** « [−2 ; 3[ ∪ [4 ; +∞[ » en français ; « [−2, 3) ∪ [4, ∞) » en anglais. */
export function intervalText(xs: Seg[], en = false): string {
  const n = normalize(xs);
  if (!n.length) return "∅";
  const num = (q: Q) => formatQ(q);
  return n.map((s) => {
    const open = en ? "(" : "]", close = en ? ")" : "[";
    const l = s.lo.v ? `${s.lo.closed ? "[" : open}${num(s.lo.v)}` : `${open}${M}∞`;
    const r = s.hi.v ? `${num(s.hi.v)}${s.hi.closed ? "]" : close}` : `${en ? "" : "+"}∞${close}`;
    return en ? `${l}, ${r}` : `${l} ; ${r}`;
  }).join(" ∪ ");
}

// ───────── cercle trigonométrique ─────────

/** Points à poser sur le cercle, en degrés. Réponse : « 30,150 ». */
export const AnglesSpec = z.object({
  type: z.literal("ANGLES"),
  /** Pas d'aimantation, en degrés. */
  step: z.union([z.literal(15), z.literal(30), z.literal(45)]),
  expected: z.array(z.int().min(0).max(359)).min(1).max(8),
  /** Plusieurs points à poser (solutions d'une équation). */
  many: z.boolean().default(false),
}).refine((s) => s.expected.every((d) => d % s.step === 0) && new Set(s.expected).size === s.expected.length && (s.many || s.expected.length === 1), "angles invalides");
export type AnglesSpec = z.infer<typeof AnglesSpec>;

export function parseAngles(raw: string, step: number): number[] {
  const xs = raw.split(",").map((x) => x.trim()).filter(Boolean);
  if (!xs.length) throw new MathError("EMPTY", "Pose au moins un point.");
  const out = xs.map((x) => {
    if (!/^\d{1,3}$/.test(x)) throw new MathError("FORMAT", "Point illisible.");
    const d = Number(x);
    if (d >= 360 || d % step !== 0) throw new MathError("FORMAT", "Point hors du cercle.");
    return d;
  });
  return [...new Set(out)].sort((a, b) => a - b);
}
const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
/** 150 → « 5π/6 » ; 0 → « 0 » ; 180 → « π ». */
export function radText(deg: number): string {
  if (deg === 0) return "0";
  const k = g(deg, 180), n = deg / k, d = 180 / k;
  return `${n === 1 ? "" : n}π${d === 1 ? "" : `/${d}`}`;
}

// ───────── barres à monter ─────────

/** Hauteurs entières (termes d'une suite, effectifs…). Réponse : « 3,5,7,9 ». */
export const BarsSpec = z.object({
  type: z.literal("BARS"),
  labels: z.array(z.string().min(1).max(14)).min(2).max(8),
  expected: z.array(z.int()).min(2).max(8),
  /** Barres déjà posées, que l'élève ne déplace pas. */
  given: z.array(z.boolean()).min(2).max(8),
  min: z.int().default(0), max: z.int(), step: z.int().positive().default(1),
}).refine((s) => s.labels.length === s.expected.length && s.given.length === s.expected.length && s.given.some((x) => !x)
  && s.min < s.max && (s.max - s.min) / s.step <= 40 && s.expected.every((v) => v >= s.min && v <= s.max && (v - s.min) % s.step === 0), "barres invalides");
export type BarsSpec = z.infer<typeof BarsSpec>;

export function parseBars(raw: string, n: number): number[] {
  const xs = raw.replace(/−/g, "-").split(",").map((x) => x.trim());
  if (xs.length !== n || xs.some((x) => !/^-?\d{1,4}$/.test(x))) throw new MathError("FORMAT", "Monte chaque barre.");
  return xs.map(Number);
}

export const BoardSpec = z.discriminatedUnion("type", [CurveSpec, IntervalSpec, AnglesSpec, BarsSpec]);
export type BoardSpec = z.infer<typeof BoardSpec>;
export const BOARD_TYPES = ["CURVE", "INTERVAL", "ANGLES", "BARS"] as const;

/** Ce que reçoit le navigateur pour dessiner le plateau : jamais la réponse attendue. */
export type Board =
  | { kind: "curve"; family: "line" | "parabola"; grid: Grid; start: IntPoint[]; lockFirst: boolean; readout: boolean; backdrop: number[][]; marks: { x: number; y: number; label: string }[]; targets: { x: number; y: number }[] }
  | { kind: "interval"; axis: { min: number; max: number; ticks: number } }
  | { kind: "angles"; step: number; many: boolean }
  | { kind: "bars"; labels: string[]; min: number; max: number; step: number; fixed: (number | null)[] };
export function boardOf(spec: BoardSpec): Board {
  switch (spec.type) {
    case "CURVE": return {
      kind: "curve", family: spec.family, grid: spec.grid, start: spec.start, lockFirst: spec.lockFirst, readout: spec.readout,
      backdrop: spec.backdrop.map((cs) => cs.map((c) => ratOf(c).toNumber())), marks: spec.marks,
      targets: spec.target.kind === "through" ? spec.target.points.map((p) => ({ x: ratOf(p.x).toNumber(), y: ratOf(p.y).toNumber() })) : [],
    };
    case "INTERVAL": return { kind: "interval", axis: spec.axis };
    case "ANGLES": return { kind: "angles", step: spec.step, many: spec.many };
    case "BARS": return { kind: "bars", labels: spec.labels, min: spec.min, max: spec.max, step: spec.step, fixed: spec.expected.map((v, i) => (spec.given[i] ? v : null)) };
  }
}

/**
 * La bonne réponse, telle que le plateau sait la dessiner. Envoyée seulement
 * APRÈS la correction (review.ts), jamais avec l'énoncé.
 */
export type BoardSolution =
  | { kind: "curve"; /** null : plusieurs courbes conviennent. */ coeffs: number[] | null }
  | { kind: "interval"; /** Notation du plateau : « [-2;3[ ». */ value: string }
  | { kind: "angles"; at: number[] }
  | { kind: "bars"; values: number[] };
export function solutionOf(spec: BoardSpec): BoardSolution {
  switch (spec.type) {
    case "CURVE": return { kind: "curve", coeffs: spec.target.kind === "equals" ? spec.target.coeffs.map((c) => ratOf(c).toNumber()) : null };
    case "INTERVAL": return { kind: "interval", value: spec.expected.map((p) => `${p.loClosed ? "[" : "]"}${p.lo};${p.hi}${p.hiClosed ? "]" : "["}`).join("U") || "∅" };
    case "ANGLES": return { kind: "angles", at: spec.expected };
    case "BARS": return { kind: "bars", values: spec.expected };
  }
}
