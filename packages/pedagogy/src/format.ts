import { Q, type Real, isZero } from "./numbers";
import type { Poly } from "./expr";

const M = "−"; // signe moins typographique pour l'affichage
const absB = (x: bigint) => (x < 0n ? -x : x);
const lcm = (a: bigint, b: bigint) => {
  let x = a, y = b;
  while (y) [x, y] = [y, x % y];
  return (a / x) * b;
};

export function formatQ(q: Q, ascii = false): string {
  const minus = ascii ? "-" : M;
  const s = q.n < 0n ? minus : "";
  return q.d === 1n ? `${s}${absB(q.n)}` : `${s}${absB(q.n)}/${q.d}`;
}

/** 1 + √3 ; (−1 − √5)/2 ; 3√2/4 ; −7/3 ; ≈ 1,4142 */
export function formatReal(x: Real, ascii = false): string {
  const minus = ascii ? "-" : M;
  const root = ascii ? "√" : "√";
  if (x.kind === "approx") return `≈ ${x.value.toLocaleString("fr-FR", { maximumFractionDigits: 4 })}`;
  if (x.q.isZero()) return formatQ(x.p, ascii);
  const D = lcm(x.p.d, x.q.d);
  const P = (x.p.n * D) / x.p.d;
  const B = (x.q.n * D) / x.q.d;
  const surd = (b: bigint, lead: boolean) => {
    const a = absB(b);
    const coef = a === 1n ? "" : `${a}`;
    const sign = b < 0n ? (lead ? minus : ` ${minus} `) : lead ? "" : " + ";
    return `${sign}${coef}${root}${x.r}`;
  };
  if (P === 0n) return D === 1n ? surd(B, true) : `${surd(B, true)}/${D}`;
  const pStr = P < 0n ? `${minus}${absB(P)}` : `${P}`;
  const body = `${pStr}${surd(B, false)}`;
  return D === 1n ? body : `(${body})/${D}`;
}

const SUP: Record<string, string> = { "2": "²", "3": "³" };

export function formatPoly(p: Poly, v = "x"): string {
  const terms: string[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i]!;
    if (isZero(c)) continue;
    let coef = formatReal(c);
    const negative = coef.startsWith(M);
    if (negative) coef = coef.slice(1);
    const needsParen = coef.includes(" ") && !coef.startsWith("(");
    if (needsParen) coef = `(${coef})`;
    const pw = i === 0 ? "" : i === 1 ? v : `${v}${SUP[String(i)] ?? `^${i}`}`;
    const body = i === 0 ? coef : coef === "1" ? pw : `${coef}${pw}`;
    terms.push(terms.length === 0 ? (negative ? `${M}${body}` : body) : `${negative ? ` ${M} ` : " + "}${body}`);
  }
  return terms.length ? terms.join("") : "0";
}

/** Équation ax² + bx + c = 0 telle qu'on l'écrit au tableau. */
export function formatQuadratic(a: Q, b: Q, c: Q): string {
  return `${formatPoly([{ kind: "exact", p: c, q: Q.ZERO, r: 1n }, { kind: "exact", p: b, q: Q.ZERO, r: 1n }, { kind: "exact", p: a, q: Q.ZERO, r: 1n }])} = 0`;
}

/** Nombre entre parenthèses s'il est négatif : (−3)² */
export function paren(x: Q): string {
  return x.sign() < 0 ? `(${formatQ(x)})` : formatQ(x);
}
