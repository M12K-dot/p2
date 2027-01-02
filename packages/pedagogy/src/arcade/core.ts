/**
 * Boîte à outils des générateurs de l'arcade. Chaque générateur est bilingue
 * (français, anglais) et calcule en exact ; il ne connaît ni la classe ni le
 * jeu qui l'utilise, pour que la même justesse serve à plusieurs classes.
 */
import { Q, type Real, exact } from "../numbers";
import { formatPoly, formatQ } from "../format";
import type { AnswerSpec, SimpleSpec } from "../validate";
import type { Difficulty, InputKind } from "../rng";
import { Rng } from "../rng";
import type { Figure, Layout } from "./figures";

export { Rng, Q, formatQ };
export type { Difficulty, Figure, Layout };

export type Loc = "fr" | "en";
export type Body = {
  statement: string; question: string; input: InputKind | "multi"; spec: AnswerSpec;
  solution: string[]; hints: string[]; figure?: Figure; layout?: Layout;
};
export type Ctx = {
  l: Loc;
  /** Texte dans la langue du jeu. */
  t: (fr: string, en: string) => string;
  /** Entier avec séparateur de milliers : 12 500 / 12,500. */
  n: (x: number) => string;
  /** Rationnel décimal : 2,5 / 2.5. */
  dec: (x: Q) => string;
  /** Somme en francs CFA. */
  fcfa: (x: number) => string;
};
export type Gen = (r: Rng, d: Difficulty, c: Ctx) => Body;

const group = (s: string, l: Loc) => s.replace(/\B(?=(\d{3})+(?!\d))/g, l === "en" ? "," : " ");
export function makeCtx(l: Loc): Ctx {
  const n = (x: number) => `${x < 0 ? "−" : ""}${group(String(Math.abs(x)), l)}`;
  return {
    l, n,
    t: (fr, en) => (l === "en" ? en : fr),
    dec: (x) => decimal(x, l),
    fcfa: (x) => (l === "en" ? `${n(x)} FCFA` : `${n(x)} FCFA`),
  };
}
export function decimal(x: Q, l: Loc): string {
  let k = 0, scale = 1n;
  while ((x.n * scale) % x.d !== 0n) { scale *= 10n; if (++k > 9) return formatQ(x); }
  const v = (x.n * scale) / x.d;
  const s = (v < 0n ? -v : v).toString().padStart(k + 1, "0");
  return `${v < 0n ? "−" : ""}${group(s.slice(0, s.length - k), l)}${k ? (l === "en" ? "." : ",") + s.slice(-k) : ""}`;
}

// ───────── nombres et expressions ─────────

export const q = (n: number, d = 1) => new Q(BigInt(n), BigInt(d));
/** « −3 », sans séparateur : pour les formules. */
export const z = (x: number) => (x < 0 ? `−${-x}` : String(x));
/** Négatif entre parenthèses : 5 × (−3). */
export const par = (x: number) => (x < 0 ? `(−${-x})` : String(x));
export const parQ = (x: Q) => (x.sign() < 0 || x.d !== 1n ? `(${formatQ(x)})` : formatQ(x));
/** « + 3 » ou « − 3 » (suite d'une expression). */
export const plus = (x: number) => (x < 0 ? `− ${-x}` : `+ ${x}`);
const R = (x: Q | number): Real => exact(typeof x === "number" ? q(x) : x);
/** Polynôme c0 + c1·x + … écrit proprement. */
export const poly = (cs: (Q | number)[], v = "x") => formatPoly(cs.map(R), v).replace(/(\d+\/\d+)(?=[a-zα])/g, "($1)");
/** « 6/8 = 3/4 », ou « 5/8 » si la fraction est déjà simple. */
export const eqQ = (text: string, v: Q) => (text.endsWith(formatQ(v)) ? text : `${text} = ${formatQ(v)}`);
/** Forme lisible par la machine : « 2x^2-3x+1 ». */
export const machine = (cs: (Q | number)[]) => cs.map((c, i) => { const x = typeof c === "number" ? q(c) : c; return `(${x.toString()})*x^${i}`; }).join("+");
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);
export const isSq = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n));
/** √n simplifié : [k, m] avec n = k²·m. */
export function surd(n: number): [number, number] {
  let k = 1, m = n;
  for (let p = 2; p * p <= m; p++) while (m % (p * p) === 0) { m /= p * p; k *= p; }
  return [k, m];
}
export const surdText = (k: number, m: number) => (m === 1 ? String(k) : k === 1 ? `√${m}` : `${k}√${m}`);

// ───────── réponses ─────────

/** Assez petit pour n'accepter que la valeur exacte : 1 003 n'est jamais « presque » 1 000. */
const EXACT = 1e-9;
export function num(expected: number | Q | string, o: { decimal?: boolean; /** false : accepte aussi une somme comme 1 + √3. */ plain?: boolean; excluded?: { value: number | Q; reason: string }[]; /** Résultats d'erreurs fréquentes, avec ce qui a dérapé. Une erreur qui tombe sur la bonne réponse est ignorée. */ pit?: readonly (readonly [value: number | Q | string, why: string])[] } = {}): Extract<SimpleSpec, { type: "NUMERIC" }> {
  const s = (x: number | Q | string) => (typeof x === "number" ? q(x).toString() : x.toString());
  const seen = new Set([s(expected)]);
  const pitfalls = (o.pit ?? []).map(([v, why]) => ({ value: s(v), why })).filter((p) => !seen.has(p.value) && seen.add(p.value));
  return {
    type: "NUMERIC", expected: s(expected), role: "value", allowApprox: false, tolerance: EXACT,
    excluded: (o.excluded ?? []).map((e) => ({ value: s(e.value), reason: e.reason })),
    ...(pitfalls.length ? { pitfalls } : {}),
    ...(o.decimal ? { decimal: true } : {}),
    ...(o.plain === false ? {} : { plain: true }),
  };
}
export const expression = (expected: string): SimpleSpec => ({ type: "EXPRESSION", expected });
export const roots = (xs: (number | Q)[]): SimpleSpec => ({
  type: "ROOT_SET", expected: xs.map((x) => (typeof x === "number" ? q(x) : x).toString()), ...(xs.length > 2 ? { many: true as const } : {}), allowApprox: false, tolerance: EXACT,
});

type Wrong = readonly [label: string, why?: string];
/** QCM : la bonne réponse et 1 à 5 leurres, dédoublonnés (un leurre égal à la bonne réponse disparaît). */
export function choice(r: Rng, good: string, wrongs: readonly Wrong[], max = 4): { input: "choice"; spec: SimpleSpec } {
  const seen = new Set([good]);
  const kept: Wrong[] = [];
  for (const w of wrongs) if (!seen.has(w[0])) { seen.add(w[0]); kept.push(w); }
  if (kept.length === 0) throw new Error(`QCM sans leurre : ${good}`);
  const all = r.shuffle([{ label: good, ok: true, why: undefined as string | undefined }, ...kept.slice(0, max - 1).map(([label, why]) => ({ label, ok: false, why }))]);
  const id = (i: number) => String.fromCharCode(97 + i);
  return {
    input: "choice",
    spec: {
      type: "MULTIPLE_CHOICE",
      options: all.map((o, i) => ({ id: id(i), label: o.label })),
      correct: id(all.findIndex((o) => o.ok)),
      explanations: Object.fromEntries(all.flatMap((o, i) => (o.why ? [[id(i), o.why]] : []))),
    },
  };
}

/** Plusieurs cases ; le préfixe évite toute confusion avec une réponse {a, b, c} de coefficients. */
export const multi = (parts: [id: string, label: string, spec: SimpleSpec][]): { input: "multi"; spec: AnswerSpec } => ({
  input: "multi", spec: { type: "MULTI_STEP", parts: parts.map(([id, label, spec]) => ({ id: `v_${id.toLowerCase()}`, label, spec })) },
});

/** Cartes à relier : chaque gauche a une seule droite, toutes différentes ; `extra` ajoute des intrus. */
export function pairs(r: Rng, list: readonly (readonly [string, string])[], extra: readonly string[] = []): { input: "multi"; spec: AnswerSpec; layout: Layout } {
  const lefts = list.map((p) => p[0]), rights = list.map((p) => p[1]);
  if (new Set(lefts).size !== lefts.length || new Set(rights).size !== rights.length) throw new Error("paires ambiguës");
  const labels = r.shuffle([...rights, ...extra.filter((x, i) => !rights.includes(x) && extra.indexOf(x) === i)].slice(0, 6));
  const options = labels.map((label, i) => ({ id: `r${i + 1}`, label }));
  const parts = r.shuffle(list).map(([left, right], i) => ({
    id: `p${i + 1}`, label: left,
    spec: { type: "MULTIPLE_CHOICE" as const, options, correct: options.find((o) => o.label === right)!.id, explanations: {} },
  }));
  return { input: "multi", layout: "pairs", spec: { type: "MULTI_STEP", parts } };
}

/** Tri : chaque étiquette va dans un panier. */
export function sort(r: Rng, items: readonly (readonly [label: string, bin: number])[], bins: readonly string[]): { input: "multi"; spec: AnswerSpec; layout: Layout } {
  if (new Set(items.map((i) => i[0])).size !== items.length) throw new Error("tri : étiquette en double");
  const options = bins.map((label, i) => ({ id: `b${i + 1}`, label }));
  return {
    input: "multi", layout: "sort",
    spec: { type: "MULTI_STEP", parts: r.shuffle(items).map(([label, bin], i) => ({ id: `t${i + 1}`, label, spec: { type: "MULTIPLE_CHOICE" as const, options, correct: `b${bin + 1}`, explanations: {} } })) },
  };
}

/** Ranger des étiquettes selon une valeur (toutes distinctes). */
export function order(r: Rng, items: readonly (readonly [label: string, value: number])[], dir: "asc" | "desc"): { input: "order"; spec: AnswerSpec; sorted: string[] } {
  if (new Set(items.map((i) => i[1])).size !== items.length) throw new Error("ordre ambigu");
  const right = [...items].sort((a, b) => (dir === "asc" ? a[1] - b[1] : b[1] - a[1]));
  let shown = r.shuffle(items);
  if (shown.every((x, i) => x === right[i])) shown = [...shown.slice(1), shown[0]!];
  const ids = new Map(shown.map((x, i) => [x, String.fromCharCode(97 + i)]));
  return {
    input: "order", sorted: right.map((x) => x[0]),
    spec: { type: "ORDER", items: shown.map((x) => ({ id: ids.get(x)!, label: x[0] })), expected: right.map((x) => ids.get(x)!) },
  };
}

export const GRID = { xmin: -6, xmax: 6, ymin: -5, ymax: 5 };
export const point = (x: number, y: number, grid = GRID): { input: "point"; spec: AnswerSpec } => ({ input: "point", spec: { type: "POINT", x, y, grid } });

/** Tire `k` valeurs distinctes. */
export function distinct<T>(r: Rng, k: number, draw: () => T, key: (x: T) => unknown = (x) => x): T[] {
  const out: T[] = [], seen = new Set<unknown>();
  for (let i = 0; out.length < k; i++) {
    if (i > 5000) throw new Error("tirage impossible");
    const x = draw();
    if (seen.has(key(x))) continue;
    seen.add(key(x)); out.push(x);
  }
  return out;
}
/** Prénoms camerounais courants, neutres dans les énoncés (« l'élève » reste la règle pour les pronoms). */
export const NAMES = ["Amina", "Brice", "Carine", "Emeka", "Fadimatou", "Hervé", "Ngono", "Sali", "Tabi", "Wirba"] as const;
