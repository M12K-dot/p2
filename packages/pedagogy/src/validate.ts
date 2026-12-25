/**
 * Correction déterministe. Une réponse mathématiquement équivalente est
 * toujours acceptée (0,5 = 1/2 = 2/4 ; (1+√5)/2 = 0,5 + √5/2 ; ordre des
 * solutions libre ; équation multipliée par une constante non nulle).
 * Les erreurs fréquentes sont reconnues par calcul, pas devinées.
 */
import { z } from "zod";
import { MathError, Q, type Real, add, div, equals, exact, isExact, isZero, mul, neg, sqrt, toNumber } from "./numbers";
import { evalNumber, evalPoly, normalizeInput, polyEquals } from "./expr";
import { formatPoly, formatQ, formatReal } from "./format";
import { parseRootSet, parseSingle } from "./answers";
import { type Quadratic, discriminant, setNotation, solve } from "./quadratic";
import { ERRORS, type ErrorCode } from "./errors";
import { ERRORS_EN } from "./errors-en";
import { formatDecimal, readError, readThousands, type GradeLocale } from "./reading";
import {
  AnglesSpec, BarsSpec, BoardSpec, CurveSpec, IntervalSpec, complement, curveOf, curveText, inGrid, intervalText, parseAngles, parseBars, parseHandles,
  parseIntervals, radText, ratOf, sameBounds, sameCoeffs, sameSet as sameIntervals, segOf, valueAt, vertexOf, type Coeffs,
} from "./boards";
import { PLUS_TYPES, PlusSpec, gradePlus } from "./boards-plus";
import { isPlus, type AnyBoardSpec } from "./boards-all";
import { LabSpec, gradeLab, isLab } from "./labo";

const rationalString = z.string().regex(/^-?\d+(\/\d+)?$/, "rationnel attendu, ex. -3/2");
export const QuadCtx = z.object({ a: rationalString, b: rationalString, c: rationalString });

const approxOpts = { allowApprox: z.boolean().default(false), tolerance: z.number().positive().max(1).default(0.01) };

const NumericSpec = z.object({
  type: z.literal("NUMERIC"),
  expected: z.string().min(1),
  role: z.enum(["value", "delta", "count", "root"]).default("value"),
  quadratic: QuadCtx.optional(),
  /** Solutions de l'équation rejetées par le contexte du problème (une longueur négative…). */
  excluded: z.array(z.object({ value: z.string(), reason: z.string().max(200) })).max(3).default([]),
  /** Résultats d'erreurs fréquentes : si l'élève tombe dessus, on lui dit ce qui a dérapé. */
  pitfalls: z.array(z.object({ value: z.string(), why: z.string().max(200) })).max(4).optional(),
  /** Écrit la correction en nombre décimal (« 2,5 ») plutôt qu'en fraction, quand c'est exact. */
  decimal: z.boolean().optional(),
  /** Un résultat, pas un calcul : « 3/7 + 2/7 » est renvoyé à l'élève sans être compté. */
  plain: z.boolean().optional(),
  ...approxOpts,
});
const RootSetSpec = z.object({
  type: z.literal("ROOT_SET"), expected: z.array(z.string()).max(6), quadratic: QuadCtx.optional(),
  /** Équation qui peut avoir plus de deux solutions (trigonométrie…). Sans ce drapeau, 2 au plus. */
  many: z.literal(true).optional(),
  ...approxOpts,
}).refine((s) => s.many || s.expected.length <= 2, "plus de deux solutions : préciser many");
const CoefficientsSpec = z.object({
  type: z.literal("COEFFICIENTS"),
  expected: QuadCtx,
  /** L'équation donnée n'est pas déjà sous forme ax²+bx+c=0 : tout multiple non nul est une bonne réponse. */
  acceptProportional: z.boolean().default(true),
});
const ChoiceSpec = z.object({
  type: z.literal("MULTIPLE_CHOICE"),
  options: z.array(z.object({ id: z.string(), label: z.string() })).min(2).max(6),
  correct: z.string(),
  explanations: z.record(z.string(), z.string()).default({}),
});
const ExpressionSpec = z.object({ type: z.literal("EXPRESSION"), expected: z.string().min(1) });
/**
 * Réponse courte en toutes lettres (langues, histoire, géographie, SVT…).
 * Comparée à une liste fermée de réponses acceptées, jamais « à peu près » :
 * casse, espaces et ponctuation finale ignorés ; accents ignorés sauf si
 * l'orthographe est évaluée (`strictAccents`).
 */
const ShortTextSpec = z.object({
  type: z.literal("SHORT_TEXT"),
  accepted: z.array(z.string().trim().min(1).max(120)).min(1).max(10),
  strictAccents: z.boolean().default(false),
  /** Réponses fausses fréquentes et leur explication. */
  explanations: z.array(z.object({ answer: z.string().trim().min(1).max(120), text: z.string().trim().min(1).max(300) })).max(5).default([]),
});

/** Remettre des étiquettes dans l'ordre. Réponse : identifiants séparés par des virgules. */
const OrderSpec = z.object({
  type: z.literal("ORDER"),
  items: z.array(z.object({ id: z.string().regex(/^[a-z0-9]+$/), label: z.string() })).min(3).max(7),
  expected: z.array(z.string()).min(3).max(7),
});
/** Placer un point à coordonnées entières sur une grille. Réponse : « x;y ». */
const PointSpec = z.object({
  type: z.literal("POINT"),
  x: z.int(), y: z.int(),
  grid: z.object({ xmin: z.int(), xmax: z.int(), ymin: z.int(), ymax: z.int() }),
});

const SimpleSpec = z.discriminatedUnion("type", [NumericSpec, RootSetSpec, CoefficientsSpec, ChoiceSpec, ExpressionSpec, ShortTextSpec, OrderSpec, PointSpec]);
const MultiStepSpec = z.object({
  type: z.literal("MULTI_STEP"),
  parts: z.array(z.object({ id: z.string().regex(/^[a-z0-9_]+$/), label: z.string(), spec: SimpleSpec })).min(2).max(6),
});
/** Plateaux de manipulation (boards.ts) : une réponse à eux seuls, jamais une étape d'un exercice à plusieurs cases. */
export const AnswerSpec = z.union([SimpleSpec, MultiStepSpec, BoardSpec, PlusSpec, LabSpec]);
export type AnswerSpec = z.infer<typeof AnswerSpec>;
export type SimpleSpec = z.infer<typeof SimpleSpec>;

export const Answer = z.union([
  z.string().max(240),
  z.object({ a: z.string().max(40), b: z.string().max(40), c: z.string().max(40) }),
  z.record(z.string(), z.union([z.string().max(200), z.object({ a: z.string().max(40), b: z.string().max(40), c: z.string().max(40) })])),
]);
export type Answer = z.infer<typeof Answer>;

export type Verdict = {
  status: "graded";
  correct: boolean;
  /** 0 à 1. Ne dépend jamais du temps de réponse. */
  score: number;
  errorType: ErrorCode | null;
  given: string;
  expected: string;
  feedback: string;
  method: string | null;
  parts?: Record<string, Verdict | Unreadable>;
};
export type Unreadable = { status: "unreadable"; message: string; partId?: string };
export type Result = Verdict | Unreadable;

const ctx = (q?: z.infer<typeof QuadCtx>): Quadratic | null =>
  q ? { a: qOf(q.a), b: qOf(q.b), c: qOf(q.c) } : null;
function qOf(s: string): Q {
  const [n, d] = s.split("/");
  return new Q(BigInt(n!), BigInt(d ?? "1"));
}

/**
 * Langue de la correction en cours. `grade` est synchrone et remet la valeur
 * en sortant : deux corrections ne peuvent pas se mélanger.
 */
let L: GradeLocale = "fr";
const tr = (fr: string, en: string) => (L === "en" ? en : fr);
const errorEntry = (c: ErrorCode) => (L === "en" ? ERRORS_EN[c] : ERRORS[c]);
/** « ≈ 1,41 » → « ≈ 1.41 » pour un élève anglophone. */
const show = (x: Real) => (L === "en" ? formatReal(x).replace(/(\d),(\d)/g, "$1.$2").replace(/(\d)[\u00a0\u202f](\d)/g, "$1,$2") : formatReal(x));
function verdict(correct: boolean, score: number, errorType: ErrorCode | null, given: string, expected: string, extra?: Record<string, string>): Verdict {
  const e = errorType ? errorEntry(errorType) : null;
  return {
    status: "graded", correct, score: Math.round(score * 10000) / 10000, errorType, given, expected,
    feedback: correct ? tr("Bonne réponse.", "Correct answer.") : e ? e.explain(extra ?? {}) : tr("Ce n'est pas la bonne réponse.", "This is not the right answer."),
    method: e?.method ?? null,
  };
}

const unreadable = (e: unknown): Unreadable => ({
  status: "unreadable",
  message: readError(e, L),
});

/** Point d'entrée unique. `answer` provient de l'élève : il est validé ici. */
export function grade(specInput: unknown, answerInput: unknown, locale: GradeLocale = "fr"): Result {
  const previous = L;
  L = locale;
  try { return gradeAny(specInput, answerInput); } finally { L = previous; }
}
function gradeAny(specInput: unknown, answerInput: unknown): Result {
  const spec = AnswerSpec.parse(specInput);
  const parsed = Answer.safeParse(answerInput);
  if (!parsed.success) return { status: "unreadable", message: tr("Réponse au mauvais format.", "Wrong answer format.") };
  if (spec.type === "MULTI_STEP") return gradeMulti(spec, parsed.data);
  if (isBoard(spec)) return gradeBoard(spec, parsed.data);
  if (isLab(spec)) return gradeLabSpec(spec, parsed.data);
  return gradeSimple(spec, parsed.data);
}

function gradeMulti(spec: z.infer<typeof MultiStepSpec>, answer: Answer): Result {
  if (typeof answer !== "object" || "a" in answer) return { status: "unreadable", message: tr("Réponds à chaque étape.", "Answer every part.") };
  const parts: Record<string, Result> = {};
  // Si l'élève a écrit une équation proportionnelle (k·(ax²+bx+c) = 0), son Δ vaut k²·Δ :
  // les étapes suivantes sont corrigées avec SES coefficients, pour ne jamais compter faux un calcul juste.
  let k: Real | null = null;
  for (const p of spec.parts) {
    let partSpec = p.spec;
    if (k && partSpec.type === "NUMERIC" && partSpec.role === "delta" && partSpec.quadratic) {
      const sq = mul(k, k);
      const qc = partSpec.quadratic;
      const scaled = (x: string) => scaleRational(x, k!);
      partSpec = { ...partSpec, expected: exprOf(mul(sq, evalNumber(partSpec.expected))), quadratic: { a: scaled(qc.a), b: scaled(qc.b), c: scaled(qc.c) } };
    }
    const r = gradeSimple(partSpec, (answer as Record<string, string>)[p.id] ?? "");
    if (p.spec.type === "COEFFICIENTS" && r.status === "graded" && r.correct) k = proportionalFactor(p.spec, (answer as Record<string, unknown>)[p.id]);
    if (r.status === "unreadable") return { ...r, partId: p.id, message: `${p.label} : ${r.message}` };
    parts[p.id] = r;
  }
  const verdicts = Object.values(parts) as Verdict[];
  const score = verdicts.reduce((s, v) => s + v.score, 0) / verdicts.length;
  const firstWrong = spec.parts.find((p) => !(parts[p.id] as Verdict).correct);
  const allOk = !firstWrong;
  return {
    status: "graded", correct: allOk, score: Math.round(score * 10000) / 10000,
    errorType: firstWrong ? (parts[firstWrong.id] as Verdict).errorType : null,
    given: spec.parts.map((p) => `${p.label} : ${(parts[p.id] as Verdict).given}`).join(" · "),
    expected: spec.parts.map((p) => `${p.label} : ${(parts[p.id] as Verdict).expected}`).join(" · "),
    feedback: allOk ? tr("Toutes les étapes sont justes.", "Every part is right.") : `${tr("Première étape à revoir :", "First part to check:")} ${firstWrong!.label}. ${(parts[firstWrong!.id] as Verdict).feedback}`,
    method: firstWrong ? (parts[firstWrong.id] as Verdict).method : null,
    parts: parts as Record<string, Verdict>,
  };
}

export function gradeSimple(spec: SimpleSpec, answer: Answer): Result {
  try {
    switch (spec.type) {
      case "NUMERIC": return gradeNumeric(spec, asText(answer));
      case "ROOT_SET": return gradeRootSet(spec, asText(answer));
      case "COEFFICIENTS": return gradeCoefficients(spec, answer);
      case "MULTIPLE_CHOICE": return gradeChoice(spec, asText(answer));
      case "EXPRESSION": return gradeExpression(spec, asText(answer));
      case "SHORT_TEXT": return gradeShortText(spec, asText(answer));
      case "ORDER": return gradeOrder(spec, asText(answer));
      case "POINT": return gradePoint(spec, asText(answer));
    }
  } catch (e) {
    if (e instanceof MathError) return unreadable(e);
    throw e;
  }
}

function asText(a: Answer): string {
  if (typeof a !== "string") throw new MathError("FORMAT", "Réponse au mauvais format.");
  if (!a.trim()) throw new MathError("EMPTY", "Réponse vide");
  return a;
}

/** Égalité exacte, ou approchée si l'élève a donné une valeur décimale. */
function match(given: Real, expected: Real, tol: number): "exact" | "approx" | null {
  if (equals(given, expected)) return "exact";
  const g = toNumber(given), e = toNumber(expected);
  return Math.abs(g - e) <= tol * Math.max(1, Math.abs(e)) ? "approx" : null;
}

// ───────── NUMERIC ─────────

function gradeNumeric(spec: z.infer<typeof NumericSpec>, raw: string): Result {
  const given = parseSingle(readThousands(raw, L));
  if (spec.plain) requireResult(raw, given);
  const expected = evalNumber(spec.expected);
  const w = (x: Real) => (spec.decimal ? formatDecimal(x, L) : null) ?? show(x);
  const G = w(given), E = w(expected);
  const m = match(given, expected, spec.tolerance);
  if (m === "exact") return verdict(true, 1, null, G, E);
  if (m === "approx") return spec.allowApprox ? verdict(true, 1, null, G, E) : verdict(false, 0.5, "APPROXIMATION", G, E, { expected: E });

  for (const x of spec.excluded) {
    if (equals(given, evalNumber(x.value))) return verdict(false, 0, "INVALID_IN_CONTEXT", G, E, { reason: x.reason, expected: E });
  }
  const q = ctx(spec.quadratic);
  if (q && spec.role === "delta") {
    const { a, b, c } = q;
    const four = new Q(4n);
    const cands: [Q, ErrorCode][] = [
      [b.mul(b).add(four.mul(a).mul(c)), "DELTA_SIGN"],
      [b.mul(b).neg().sub(four.mul(a).mul(c)), "SQUARE_OF_NEGATIVE"],
      [b.sub(four.mul(a).mul(c)), "FORGOT_SQUARE"],
      [b.mul(b).sub(new Q(2n).mul(a).mul(c)), "DELTA_FACTOR"],
    ];
    for (const [v, code] of cands) if (!v.eq(discriminant(q)) && equals(given, exact(v))) return verdict(false, 0, code, G, E, { a: formatQ(a), b: formatQ(b), c: formatQ(c), delta: E });
  }
  if (q && spec.role === "count") {
    const d = discriminant(q);
    return verdict(false, 0, "COUNT_RULE", G, E, { delta: formatQ(d), sign: d.sign() > 0 ? "positif" : d.isZero() ? "nul" : "négatif" });
  }
  for (const p of spec.pitfalls ?? []) if (equals(given, evalNumber(p.value))) return { ...verdict(false, 0, null, G, E), feedback: p.why };
  if (equals(given, neg(expected)) && !isZero(expected)) return verdict(false, 0, "SIGN_ERROR", G, E, { expected: E });
  return verdict(false, 0, null, G, E);
}

/** Refuse un calcul recopié (« 12 × 5 ») ou une écriture non simplifiée d'un entier (« 12/4 », « √16 »). */
function requireResult(raw: string, given: Real) {
  const t = normalizeInput(raw).replace(/^(x\s*[₀₁₂0-2]?|Δ|delta|d|n)\s*=\s*/i, "").replace(/\s/g, "").replace(/^[-+]/, "");
  const single = /^\(?-?[\d.,]*(√\(?[\d.,]+\)?)?(\/\(?-?\d+\)?)?\)?$/.test(t);
  const rational = given.kind === "exact" && given.q.isZero();
  if (!single) throw new MathError("NOT_A_RESULT", "Donne le résultat, pas le calcul.");
  if (rational && t.includes("√")) throw new MathError("SIMPLIFY", "Tu peux simplifier cette écriture : cette racine tombe juste.");
  if (rational && (given as { p: Q }).p.isInteger() && t.includes("/")) throw new MathError("SIMPLIFY", "Cette fraction est un nombre entier : simplifie-la.");
}

// ───────── ROOT_SET ─────────

function sameSet(given: Real[], expected: Real[], tol: number): "exact" | "approx" | null {
  const g = dedupe(given);
  if (g.length !== expected.length) return null;
  const used = new Set<number>();
  let approx = false;
  for (const x of g) {
    const j = expected.findIndex((y, k) => !used.has(k) && match(x, y, tol) !== null);
    if (j < 0) return null;
    if (match(x, expected[j]!, tol) === "approx") approx = true;
    used.add(j);
  }
  return approx ? "approx" : "exact";
}
function dedupe(xs: Real[]): Real[] {
  const out: Real[] = [];
  for (const x of xs) if (!out.some((y) => equals(x, y))) out.push(x);
  return out;
}

function gradeRootSet(spec: z.infer<typeof RootSetSpec>, raw: string): Result {
  const given = parseRootSet(raw);
  const expected = spec.expected.map(evalNumber);
  const G = setNotation(dedupe(given)), E = setNotation(expected);
  const m = sameSet(given, expected, spec.tolerance);
  if (m === "exact") return verdict(true, 1, null, G, E);
  if (m === "approx") return spec.allowApprox ? verdict(true, 1, null, G, E) : verdict(false, 0.5, "APPROXIMATION", G, E, { expected: E });

  const q = ctx(spec.quadratic);
  const extra: Record<string, string> = { expected: E };
  if (q) extra.delta = formatQ(discriminant(q));
  if (given.length === 0) return verdict(false, 0, "MISSED_ROOTS", G, E, extra);
  if (expected.length === 0) return verdict(false, 0, "ROOTS_WITH_NEGATIVE_DELTA", G, E, extra);

  const g = dedupe(given);
  const hits = g.filter((x) => expected.some((y) => match(x, y, spec.tolerance)));
  if (q) {
    for (const [cands, code] of wrongFormulaRoots(q)) {
      if (cands.length && sameSet(g, cands, 1e-9)) return verdict(false, 0, code, G, E, extra);
    }
  }
  if (hits.length === g.length && g.length < expected.length) return verdict(false, expected.length > 2 ? (0.5 * hits.length) / expected.length : 0.5, "MISSING_ROOT", G, E, extra);
  if (hits.length === expected.length && g.length > expected.length) return verdict(false, 0.5, "EXTRA_ROOT", G, E, extra);
  return verdict(false, hits.length / Math.max(expected.length, g.length) / 2, null, G, E);
}

/** Racines obtenues avec les erreurs de formule classiques. */
function wrongFormulaRoots({ a, b, c }: Quadratic): [Real[], ErrorCode][] {
  const out: [Real[], ErrorCode][] = [];
  const d = discriminant({ a, b, c });
  const twoA = exact(new Q(2n).mul(a)), A = exact(a);
  const pm = (center: Real, half: Real, den: Real): Real[] => [div(add(center, neg(half)), den), div(add(center, half), den)];
  const safe = (f: () => Real[]): Real[] => { try { return f(); } catch { return []; } };
  if (d.sign() >= 0) {
    const sd = sqrt(exact(d));
    out.push([safe(() => pm(exact(b), sd, twoA)), "SIGN_ERROR_B"]);
    out.push([safe(() => pm(exact(b.neg()), sd, A)), "FORGOT_2A"]);
    out.push([safe(() => pm(exact(b.neg()), exact(d), twoA)), "FORGOT_SQRT"]);
  }
  const d2 = b.mul(b).add(new Q(4n).mul(a).mul(c));
  if (d2.sign() >= 0 && !d2.eq(d)) out.push([safe(() => pm(exact(b.neg()), sqrt(exact(d2)), twoA)), "DELTA_SIGN"]);
  return out;
}

// ───────── COEFFICIENTS ─────────

function gradeCoefficients(spec: z.infer<typeof CoefficientsSpec>, answer: Answer): Result {
  if (typeof answer !== "object" || !("a" in answer)) throw new MathError("FORMAT", "Donne a, b et c.");
  const g = { a: parseSingle(String(answer.a)), b: parseSingle(String(answer.b)), c: parseSingle(String(answer.c)) };
  const e = { a: exact(qOf(spec.expected.a)), b: exact(qOf(spec.expected.b)), c: exact(qOf(spec.expected.c)) };
  const show = (t: { a: Real; b: Real; c: Real }) => `a = ${formatReal(t.a)} ; b = ${formatReal(t.b)} ; c = ${formatReal(t.c)}`;
  const G = show(g), E = show(e);
  const keys = ["a", "b", "c"] as const;
  if (keys.every((k) => equals(g[k], e[k]))) return verdict(true, 1, null, G, E);
  if (isZero(g.a)) return verdict(false, 0, "A_ZERO", G, E);
  if (spec.acceptProportional) {
    const k = div(g.a, e.a);
    if (!isZero(k) && keys.every((key) => equals(g[key], mul(k, e[key])))) {
      return { ...verdict(true, 1, null, G, E), feedback: `Bonne réponse : ton équation est l'équation attendue multipliée par ${formatReal(k)}, elle a exactement les mêmes solutions.` };
    }
  }
  if (equals(g.a, e.c) && equals(g.c, e.a) && !equals(e.a, e.c)) return verdict(false, 0, "ORDER_COEFF", G, E);
  const ok = keys.filter((k) => equals(g[k], e[k]));
  const flipped = keys.filter((k) => !equals(g[k], e[k]) && equals(g[k], neg(e[k])));
  if (flipped.length > 0 && ok.length + flipped.length === 3) return verdict(false, ok.length / 3, "SIGN_COEFF", G, E, { which: flipped.join(", ") });
  return verdict(false, ok.length / 3, null, G, E);
}

function proportionalFactor(spec: z.infer<typeof CoefficientsSpec>, answer: unknown): Real | null {
  if (!answer || typeof answer !== "object" || !("a" in answer)) return null;
  const k = div(parseSingle(String((answer as { a: unknown }).a)), exact(qOf(spec.expected.a)));
  return equals(k, exact(Q.ONE)) || !isExact(k) || !k.q.isZero() ? null : k;
}
function scaleRational(x: string, k: Real): string {
  const v = mul(exact(qOf(x)), k);
  if (!isExact(v)) throw new MathError("INTERNAL", "facteur non rationnel");
  return v.p.toString();
}
const exprOf = (r: Real) => formatReal(r, true).replace(/−/g, "-");

// ───────── QCM et expressions ─────────

function gradeChoice(spec: z.infer<typeof ChoiceSpec>, raw: string): Result {
  const opt = spec.options.find((o) => o.id === raw.trim());
  if (!opt) return { status: "unreadable", message: tr("Choisis une des propositions.", "Choose one of the options.") };
  const good = spec.options.find((o) => o.id === spec.correct)!;
  if (opt.id === good.id) return verdict(true, 1, null, opt.label, good.label);
  const v = verdict(false, 0, null, opt.label, good.label);
  const why = spec.explanations[opt.id];
  return why ? { ...v, feedback: why } : v;
}

function gradeExpression(spec: z.infer<typeof ExpressionSpec>, raw: string): Result {
  const given = evalPoly(raw), expected = evalPoly(spec.expected);
  const G = formatPoly(given), E = formatPoly(expected);
  if (polyEquals(given, expected)) return verdict(true, 1, null, G, E);
  if (polyEquals(given.map(neg), expected)) return verdict(false, 0, "SIGN_ERROR", G, E, { expected: E });
  return verdict(false, 0, "NOT_EQUIVALENT", G, E, { expected: E });
}

/** Forme comparable d'une réponse écrite. */
export function normalizeText(s: string, strictAccents: boolean): string {
  let t = s.normalize("NFC").toLocaleLowerCase("fr").replace(/[’‘`´]/g, "'").replace(/\s+/g, " ").trim().replace(/[.!?;:,]+$/u, "").trim();
  if (!strictAccents) t = t.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
  return t;
}

function gradeShortText(spec: z.infer<typeof ShortTextSpec>, raw: string): Result {
  if (raw.length > 200) return { status: "unreadable", message: "Réponse trop longue." };
  const given = normalizeText(raw, spec.strictAccents);
  const shown = raw.trim();
  const expected = spec.accepted[0]!;
  if (spec.accepted.some((a) => normalizeText(a, spec.strictAccents) === given)) return verdict(true, 1, null, shown, expected);
  // Orthographe évaluée : la bonne réponse sans ses accents est signalée comme telle.
  if (spec.strictAccents && spec.accepted.some((a) => normalizeText(a, false) === normalizeText(raw, false))) {
    return { ...verdict(false, 0.5, null, shown, expected), feedback: `Presque : vérifie les accents. On attendait « ${expected} ».` };
  }
  const v = verdict(false, 0, null, shown, expected);
  const why = spec.explanations.find((e) => normalizeText(e.answer, spec.strictAccents) === given);
  return why ? { ...v, feedback: why.text } : v;
}

/** Correction rédigée complète pour une équation (affichée après chaque réponse). */
export function worked(q: z.infer<typeof QuadCtx>): string[] {
  return solve(ctx(q)!).steps;
}

// ───────── ORDRE ET POINT ─────────

function gradeOrder(spec: z.infer<typeof OrderSpec>, raw: string): Result {
  const ids = raw.split(",").map((x) => x.trim()).filter(Boolean);
  const known = new Set(spec.items.map((i) => i.id));
  if (ids.length !== spec.items.length || new Set(ids).size !== ids.length || ids.some((i) => !known.has(i))) {
    return { status: "unreadable", message: tr("Place toutes les étiquettes, une seule fois chacune.", "Place every card, once each.") };
  }
  const label = new Map(spec.items.map((i) => [i.id, i.label]));
  const text = (xs: string[]) => xs.map((i) => label.get(i)).join("  →  ");
  const G = text(ids), E = text(spec.expected);
  if (ids.every((id, i) => id === spec.expected[i])) return verdict(true, 1, null, G, E);
  // part des paires bien rangées, plafonnée : presque juste vaut la moitié, jamais plus
  const rank = new Map(spec.expected.map((id, i) => [id, i]));
  let ok = 0, all = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { all++; if (rank.get(ids[i]!)! < rank.get(ids[j]!)!) ok++; }
  const share = ok / all;
  const reversed = ok === 0;
  const v = verdict(false, share >= 0.8 ? 0.5 : 0, null, G, E);
  return { ...v, feedback: reversed
    ? tr("Ton ordre est exactement l'inverse : relis bien le sens demandé.", "Your order is exactly reversed: read the direction again.")
    : share >= 0.8 ? tr("Presque : une ou deux étiquettes sont à échanger.", "Almost: one or two cards need swapping.")
    : tr("L'ordre n'est pas le bon : compare les étiquettes deux par deux.", "This is not the right order: compare the cards two by two.") };
}

function gradePoint(spec: z.infer<typeof PointSpec>, raw: string): Result {
  const m = /^\(?\s*([-−]?\d{1,3})\s*;\s*([-−]?\d{1,3})\s*\)?$/.exec(raw.trim());
  if (!m) return { status: "unreadable", message: tr("Choisis un point de la grille.", "Choose a point on the grid.") };
  const n = (t: string) => Number(t.replace("−", "-"));
  const x = n(m[1]!), y = n(m[2]!);
  const text = (a: number, b: number) => `(${String(a).replace("-", "−")} ; ${String(b).replace("-", "−")})`;
  const G = text(x, y), E = text(spec.x, spec.y);
  if (x === spec.x && y === spec.y) return verdict(true, 1, null, G, E);
  if (x === spec.y && y === spec.x) return verdict(false, 0, "SWAPPED_XY", G, E, { expected: E });
  return verdict(false, 0, null, G, E);
}

// ───────── PLATEAUX DE LABORATOIRE (labo.ts) ─────────

function gradeLabSpec(spec: LabSpec, answer: Answer): Result {
  if (typeof answer !== "string" || !answer.trim()) return { status: "unreadable", message: tr("Construis ta réponse sur le plateau.", "Build your answer on the board.") };
  const g = gradeLab(spec, answer.trim(), L === "en");
  if ("unreadable" in g) return { status: "unreadable", message: tr(...g.unreadable) };
  const v = verdict(g.ok, g.score, null, g.given, g.expected);
  return g.fb && !g.ok ? { ...v, feedback: tr(...g.fb) } : v;
}

// ───────── PLATEAUX DE MANIPULATION ─────────

const BOARD_TYPES = new Set<string>(["CURVE", "INTERVAL", "ANGLES", "BARS", ...PLUS_TYPES]);
export const isBoard = (s: AnswerSpec): s is AnyBoardSpec => BOARD_TYPES.has(s.type);

function gradeBoard(spec: AnyBoardSpec, answer: Answer): Result {
  try {
    const raw = asText(answer);
    if (isPlus(spec)) return gradePlus(spec, raw, { tr, en: L === "en", verdict: (ok, score, given, expected, feedback) => ({ ...verdict(ok, score, null, given, expected), ...(feedback ? { feedback } : {}) }) });
    switch (spec.type) {
      case "CURVE": return gradeCurve(spec, raw);
      case "INTERVAL": return gradeInterval(spec, raw);
      case "ANGLES": return gradeAngles(spec, raw);
      case "BARS": return gradeBars(spec, raw);
    }
  } catch (e) {
    if (e instanceof MathError) return unreadable(e);
    throw e;
  }
}
const said = (v: Verdict, fr: string, en: string): Verdict => ({ ...v, feedback: tr(fr, en) });
const num = (q: Q) => formatQ(q);

function gradeCurve(spec: z.infer<typeof CurveSpec>, raw: string): Result {
  const h = parseHandles(raw);
  if (!h || !h.every((p) => inGrid(p, spec.grid))) return { status: "unreadable", message: tr("Place les deux poignées sur la grille.", "Put both handles on the grid.") };
  if (spec.lockFirst && (h[0].x !== spec.start[0]!.x || h[0].y !== spec.start[0]!.y)) return { status: "unreadable", message: tr("Le point de contact ne se déplace pas.", "The point of contact stays where it is.") };
  const c = curveOf(spec.family, h);
  const line = spec.family === "line";
  if (c === "VERTICAL") return { status: "unreadable", message: line ? tr("Tes deux points sont l'un au-dessus de l'autre : cette droite n'est pas la courbe d'une fonction.", "Your two points are one above the other: that line is not the graph of a function.") : tr("Écarte le second point du sommet sur l'axe horizontal.", "Move the second point sideways, away from the vertex.") };
  if (c === "FLAT") return { status: "unreadable", message: tr("Le second point est à la hauteur du sommet : la parabole serait aplatie. Monte-le ou descends-le.", "The second point is level with the vertex: the parabola would be flat. Move it up or down.") };
  const G = curveText(c);
  if (spec.target.kind === "through") {
    const pts = spec.target.points.map((p) => ({ x: ratOf(p.x), y: ratOf(p.y) }));
    const missed = pts.filter((p) => !valueAt(c, p.x).eq(p.y));
    const E = tr(`passer par ${pts.map((p) => `(${num(p.x)} ; ${num(p.y)})`).join(", ")}`, `go through ${pts.map((p) => `(${num(p.x)}, ${num(p.y)})`).join(", ")}`);
    if (!missed.length) return verdict(true, 1, null, G, E);
    const m = missed[0]!, at = valueAt(c, m.x);
    const v = verdict(false, 0.5 * (1 - missed.length / pts.length), null, G, E);
    return said(v, `Ta courbe passe à côté du point (${num(m.x)} ; ${num(m.y)}) : pour x = ${num(m.x)}, elle vaut ${num(at)}, ${at.cmp(m.y) > 0 ? "trop haut" : "trop bas"}.`,
      `Your curve misses (${num(m.x)}, ${num(m.y)}): at x = ${num(m.x)} it is ${num(at)}, ${at.cmp(m.y) > 0 ? "too high" : "too low"}.`);
  }
  const e = spec.target.coeffs.map(ratOf) as Coeffs, E = curveText(e);
  if (sameCoeffs(c, e)) return verdict(true, 1, null, G, E);
  const v = (score: number) => verdict(false, score, null, G, E);
  if (line) {
    const [p0, m0] = e, [p, m] = c;
    if (m.eq(m0)) return said(v(0.5), `La pente est la bonne (${num(m0)}), mais ta droite coupe l'axe des ordonnées en ${num(p)} au lieu de ${num(p0)}.`, `The gradient is right (${num(m0)}), but your line crosses the y-axis at ${num(p)} instead of ${num(p0)}.`);
    if (p.eq(p0) && m.eq(m0.neg())) return said(v(0.5), `Bonne ordonnée à l'origine, mais ta droite descend au lieu de monter (ou l'inverse) : la pente est ${num(m0)}, pas ${num(m)}.`, `Right y-intercept, but your line slopes the wrong way: the gradient is ${num(m0)}, not ${num(m)}.`);
    if (!m0.isZero() && m.eq(Q.ONE.div(m0))) return said(v(p.eq(p0) ? 0.5 : 0), `Tu as inversé les deux déplacements : la pente est « variation de y ÷ variation de x ».`, `You swapped the two steps: the gradient is "change in y ÷ change in x".`);
    if (p.eq(p0)) return said(v(0.5), `Bonne ordonnée à l'origine. Pour la pente ${num(m0)} : quand x avance de 1, y doit changer de ${num(m0)}.`, `Right y-intercept. For gradient ${num(m0)}: when x goes up by 1, y must change by ${num(m0)}.`);
    return v(0);
  }
  const want = vertexOf(e), got = vertexOf(c);
  const sameV = got.h.eq(want.h) && got.k.eq(want.k);
  if (sameV && got.a.eq(want.a.neg())) return said(v(0.5), `Le sommet est juste, mais ta parabole est tournée du mauvais côté : a = ${num(want.a)} est ${want.a.sign() > 0 ? "positif, elle s'ouvre vers le haut" : "négatif, elle s'ouvre vers le bas"}.`, `The vertex is right, but your parabola opens the wrong way: a = ${num(want.a)} is ${want.a.sign() > 0 ? "positive, so it opens upwards" : "negative, so it opens downwards"}.`);
  const up = want.a.sign() > 0, abs = up ? want.a : want.a.neg();
  if (sameV) return said(v(0.5), `Le sommet est juste. Pour l'ouverture : à 1 carreau du sommet, la courbe doit ${up ? "monter" : "descendre"} de ${num(abs)}, car a = ${num(want.a)}.`, `The vertex is right. For the width: 1 square from the vertex, the curve must go ${up ? "up" : "down"} by ${num(abs)}, because a = ${num(want.a)}.`);
  const sq = want.h.sign() > 0 ? `(x − ${num(want.h)})²` : `(x + ${num(want.h.neg())})²`;
  if (got.a.eq(want.a) && got.h.eq(want.h.neg()) && got.k.eq(want.k) && !want.h.isZero()) return said(v(0), `Tu as décalé la courbe du mauvais côté : ${sq} place le sommet en x = ${num(want.h)}, pas en x = ${num(want.h.neg())}.`, `You shifted the curve the wrong way: ${sq} puts the vertex at x = ${num(want.h)}, not x = ${num(want.h.neg())}.`);
  if (got.a.eq(want.a)) return said(v(0.25), `L'ouverture est bonne, mais le sommet doit être en (${num(want.h)} ; ${num(want.k)}).`, `The width is right, but the vertex must be at (${num(want.h)}, ${num(want.k)}).`);
  return v(0);
}

function gradeInterval(spec: z.infer<typeof IntervalSpec>, raw: string): Result {
  const given = parseIntervals(raw), expected = spec.expected.map(segOf), en = L === "en";
  const G = intervalText(given, en), E = intervalText(expected, en);
  if (sameIntervals(given, expected)) return verdict(true, 1, null, G, E);
  const v = (score: number) => verdict(false, score, null, G, E);
  if (sameBounds(given, expected)) return said(v(0.5), "Les bornes sont justes ; revois les crochets : une valeur exclue (inégalité stricte, valeur interdite, infini) prend un crochet ouvert.", "The end points are right; check the brackets: an excluded value (strict inequality, forbidden value, infinity) gets an open end.");
  if (sameIntervals(given, complement(expected))) return said(v(0), "Tu as pris exactement le contraire : les valeurs que tu as gardées sont celles qu'il fallait exclure.", "You took exactly the opposite: the values you kept are the ones to leave out.");
  if (sameBounds(given, complement(expected))) return said(v(0), "Tu as gardé le mauvais côté des bornes : compare avec le signe demandé.", "You kept the wrong side of the end points: check the sign you need.");
  return v(0);
}

function gradeAngles(spec: z.infer<typeof AnglesSpec>, raw: string): Result {
  const given = parseAngles(raw, spec.step), want = [...spec.expected].sort((a, b) => a - b);
  const show = (xs: number[]) => xs.map(radText).join(" ; ");
  const G = show(given), E = show(want);
  if (given.length === want.length && given.every((d, i) => d === want[i])) return verdict(true, 1, null, G, E);
  const v = (score: number) => verdict(false, score, null, G, E);
  const hits = given.filter((d) => want.includes(d)).length;
  if (spec.many) {
    if (hits === given.length) return said(v(0.5 * hits / want.length), `Tes points sont justes, mais il en manque : l'équation a ${want.length} solutions sur un tour.`, `Your points are right, but some are missing: the equation has ${want.length} solutions in one turn.`);
    if (hits === want.length) return said(v(0.5), "Toutes les solutions y sont, plus un point en trop : vérifie chacun sur l'axe.", "All the solutions are there, plus an extra point: check each one on the axis.");
    return v(hits ? 0.25 : 0);
  }
  const e = want[0]!, d = given[0]!;
  if (given.length > 1) return said(v(0), "Un seul point est attendu.", "Only one point is expected.");
  if (d === (360 - e) % 360) return said(v(0), "Tu as pris l'angle opposé : ton point est le symétrique par rapport à l'axe horizontal (même cosinus, sinus opposé).", "You took the opposite angle: your point is the mirror image in the horizontal axis (same cosine, opposite sine).");
  if (d === (540 - e) % 360) return said(v(0), "Ton point est le symétrique par rapport à l'axe vertical : même sinus, cosinus opposé.", "Your point is the mirror image in the vertical axis: same sine, opposite cosine.");
  if (d === (e + 180) % 360) return said(v(0), "Ton point est diamétralement opposé : tu as ajouté un demi-tour (π).", "Your point is diametrically opposite: you added half a turn (π).");
  return v(0);
}

function gradeBars(spec: z.infer<typeof BarsSpec>, raw: string): Result {
  const given = parseBars(raw, spec.expected.length).map((x, i) => (spec.given[i] ? spec.expected[i]! : x));
  if (given.some((x) => x < spec.min || x > spec.max)) return { status: "unreadable", message: tr("Une barre sort du graphique.", "A bar is off the chart.") };
  const show = (xs: number[]) => xs.map((x, i) => `${spec.labels[i]} = ${String(x).replace("-", "−")}`).join(" ; ");
  const G = show(given), E = show(spec.expected);
  const free = spec.expected.map((_, i) => i).filter((i) => !spec.given[i]);
  const wrong = free.filter((i) => given[i] !== spec.expected[i]);
  if (!wrong.length) return verdict(true, 1, null, G, E);
  const i = wrong[0]!;
  const v = verdict(false, wrong.length === 1 && free.length > 2 ? 0.5 : 0, null, G, E);
  return said(v, `Première barre à revoir : ${spec.labels[i]} (${wrong.length} sur ${free.length} à corriger).`, `First bar to check: ${spec.labels[i]} (${wrong.length} of ${free.length} to fix).`);
}
