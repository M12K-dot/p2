/**
 * Affirmations à juger : « toujours vrai », ou faux avec un contre-exemple.
 * Tout se vérifie en calcul exact sur des entiers : le navigateur s'en sert
 * pour montrer les deux membres pendant que l'élève cherche, le serveur pour
 * juger son contre-exemple. Rien ici ne dit si l'affirmation est vraie.
 */
import { z } from "zod";

const poly = z.array(z.int()).min(1).max(5);
export const Claim = z.discriminatedUnion("kind", [
  /** Pour tout entier x : l(x) rel r(x). Coefficients c0, c1, c2… */
  z.object({ kind: z.literal("poly"), l: poly, r: poly, rel: z.enum(["=", "<", "≤", ">", "≥"]) }),
  /** Si n est divisible par chacun de ces nombres, alors il l'est par `then`. */
  z.object({ kind: z.literal("div"), by: z.array(z.int().min(2)).min(1).max(3), then: z.int().min(2) }),
  /** Pour tout entier naturel n, ce polynôme est un multiple de `by`. */
  z.object({ kind: z.literal("multiple"), p: poly, by: z.int().min(2) }),
  /** Pour tout entier naturel n, ce polynôme est un nombre premier. */
  z.object({ kind: z.literal("prime"), p: poly }),
  /** Deux nombres a et b, une « règle » célèbre. */
  z.object({ kind: z.literal("pair"), rule: z.enum(["sqrt-sum", "square-sum", "abs-sum", "square-order", "inverse-order", "square-product", "abs-product"]) }),
]);
export type Claim = z.infer<typeof Claim>;
/** Ce que donne un essai : les deux membres écrits, et si l'affirmation tient ; `out` : l'essai ne respecte pas l'hypothèse. */
export type Trial = { left: string; right: string; ok: boolean; out: boolean };

export const arity = (c: Claim): 1 | 2 => (c.kind === "pair" ? 2 : 1);
const val = (p: readonly number[], x: number) => p.reduceRight((s, c) => s * x + c, 0);
const m = (x: number) => String(x).replace("-", "−");
const par = (x: number) => (x < 0 ? `(${m(x)})` : m(x));
const root = (n: number) => { const r = Math.round(Math.sqrt(n)); return r * r === n ? m(r) : `√${n}`; };
/** √a + √b, sous la forme la plus courte. */
const rootSum = (a: number, b: number) => { const s = (n: number) => { const r = Math.round(Math.sqrt(n)); return r * r === n ? r : null; }; const x = s(a), y = s(b); return x !== null && y !== null ? m(x + y) : `${root(a)} + ${root(b)}`; };
const cmp = (a: number, rel: string, b: number) => (rel === "=" ? a === b : rel === "<" ? a < b : rel === "≤" ? a <= b : rel === ">" ? a > b : a >= b);
const isPrime = (n: number) => { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; };
/** Plus petit diviseur d'un entier composé. */
const firstDivisor = (n: number) => { for (let k = 2; k * k <= n; k++) if (n % k === 0) return k; return n; };

export function tryClaim(c: Claim, xs: readonly number[]): Trial {
  const [a = 0, b = 0] = xs;
  if (c.kind === "poly") { const l = val(c.l, a), r = val(c.r, a); return { left: m(l), right: m(r), ok: cmp(l, c.rel, r), out: false }; }
  if (c.kind === "div") {
    const out = c.by.some((d) => a % d !== 0) || a === 0, q = (d: number) => { const k = Math.trunc(a / d), r = a - k * d; return `${m(a)} = ${d} × ${par(k)}${r ? ` + ${r}` : ""}`; };
    return { left: c.by.map(q).join(" ; "), right: q(c.then), ok: a % c.then === 0, out };
  }
  if (c.kind === "multiple") { const v = val(c.p, a), k = Math.floor(v / c.by), r = v - k * c.by; return { left: m(v), right: `${c.by} × ${par(k)}${r ? ` + ${r}` : ""}`, ok: r === 0, out: a < 0 }; }
  if (c.kind === "prime") { const v = val(c.p, a), ok = isPrime(v); return { left: m(v), right: ok || v < 2 ? "" : `${firstDivisor(v)} × ${v / firstDivisor(v)}`, ok, out: a < 0 }; }
  switch (c.rule) {
    case "sqrt-sum": return { left: a + b < 0 ? "" : root(a + b), right: a < 0 || b < 0 ? "" : rootSum(a, b), ok: a === 0 || b === 0, out: a < 0 || b < 0 };
    case "square-sum": return { left: m((a + b) ** 2), right: m(a * a + b * b), ok: a * b === 0, out: false };
    case "square-product": return { left: m((a * b) ** 2), right: m(a * a * b * b), ok: true, out: false };
    case "abs-sum": return { left: m(Math.abs(a + b)), right: m(Math.abs(a) + Math.abs(b)), ok: a * b >= 0, out: false };
    case "abs-product": return { left: m(Math.abs(a * b)), right: m(Math.abs(a) * Math.abs(b)), ok: true, out: false };
    case "square-order": return { left: m(a * a), right: m(b * b), ok: a * a < b * b, out: a >= b };
    case "inverse-order": return { left: a === 0 ? "" : a === 1 || a === -1 ? m(a) : a < 0 ? `−1/${-a}` : `1/${a}`, right: b === 0 ? "" : b === 1 || b === -1 ? m(b) : b < 0 ? `−1/${-b}` : `1/${b}`, ok: a !== 0 && b !== 0 && 1 / a > 1 / b, out: a >= b || a === 0 || b === 0 };
  }
}
