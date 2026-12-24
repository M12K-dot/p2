/**
 * Lecture des réponses tapées par l'élève : nombres (2 ; -3/4 ; 1,5),
 * radicaux (2√3, √(5), racine(5), sqrt 5), puissances (x², x^2),
 * multiplication implicite (3x, 2(x+1)) et la variable x.
 * Chaque expression est évaluée exactement en nombre réel ou en polynôme.
 */
import { MathError, Q, type Real, add, div, equals, exact, isZero, mul, neg, pow, rat, sqrt, sub } from "./numbers";

type Tok =
  | { t: "num"; v: Q; pos: number }
  | { t: "var"; pos: number }
  | { t: "op"; v: "+" | "-" | "*" | "/" | "^"; pos: number }
  | { t: "sqrt"; pos: number }
  | { t: "("; pos: number }
  | { t: ")"; pos: number };

export function normalizeInput(s: string): string {
  // Les exposants passent avant NFKC, qui transformerait « x² » en « x2 » (= 2x).
  return s
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .normalize("NFKC")
    // « 12 500 » : l'espace des milliers n'est pas une multiplication.
    .replace(/(?<![\d.,])\d{1,3}(?: \d{3})+(?![\d])/g, (m) => m.replace(/ /g, ""))
    .replace(/[−–—]/g, "-")
    .replace(/[×·∙]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\bsqrt\b|\bracine\b|\brac\b/gi, "√")
    .replace(/X/g, "x")
    .trim();
}

function tokenize(input: string, variable: string | null): Tok[] {
  const s = normalizeInput(input);
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.,]/.test(c)) {
      const m = /^\d*(?:[.,]\d+)?/.exec(s.slice(i))!;
      if (!m[0] || m[0] === "." || m[0] === ",") throw new MathError("SYNTAX", `Nombre mal écrit près de « ${s.slice(i, i + 4)} »`);
      out.push({ t: "num", v: Q.fromDecimal(m[0]), pos: i });
      i += m[0].length;
      continue;
    }
    if (variable && c === variable) { out.push({ t: "var", pos: i }); i++; continue; }
    if ("+-*/^".includes(c)) { out.push({ t: "op", v: c as "+", pos: i }); i++; continue; }
    if (c === "√") { out.push({ t: "sqrt", pos: i }); i++; continue; }
    if (c === "(" || c === "[") { out.push({ t: "(", pos: i }); i++; continue; }
    if (c === ")" || c === "]") { out.push({ t: ")", pos: i }); i++; continue; }
    throw new MathError("SYNTAX", `Caractère non reconnu : « ${c} »`);
  }
  return out;
}

export type Node =
  | { k: "num"; v: Q }
  | { k: "var" }
  | { k: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: Node; b: Node }
  | { k: "neg"; a: Node }
  | { k: "sqrt"; a: Node };

export function parse(input: string, opts: { variable?: string | null } = {}): Node {
  const toks = tokenize(input, opts.variable === undefined ? "x" : opts.variable);
  if (toks.length === 0) throw new MathError("EMPTY", "Réponse vide");
  let i = 0;
  const peek = () => toks[i];
  const startsPrimary = (t: Tok | undefined) => !!t && (t.t === "num" || t.t === "var" || t.t === "(" || t.t === "sqrt");

  function expr(): Node {
    let n = term();
    for (let t = peek(); t && t.t === "op" && (t.v === "+" || t.v === "-"); t = peek()) {
      i++;
      n = { k: "bin", op: t.v, a: n, b: term() };
    }
    return n;
  }
  function term(): Node {
    let n = unary();
    for (;;) {
      const t = peek();
      if (t && t.t === "op" && (t.v === "*" || t.v === "/")) { i++; n = { k: "bin", op: t.v, a: n, b: unary() }; continue; }
      if (startsPrimary(t)) { n = { k: "bin", op: "*", a: n, b: power() }; continue; }
      return n;
    }
  }
  function unary(): Node {
    const t = peek();
    if (t && t.t === "op" && (t.v === "-" || t.v === "+")) {
      i++;
      const a = unary();
      return t.v === "-" ? { k: "neg", a } : a;
    }
    return power();
  }
  function power(): Node {
    const base = primary();
    const t = peek();
    if (t && t.t === "op" && t.v === "^") { i++; return { k: "bin", op: "^", a: base, b: unary() }; }
    return base;
  }
  function primary(): Node {
    const t = toks[i++];
    if (!t) throw new MathError("SYNTAX", "Expression incomplète");
    if (t.t === "num") return { k: "num", v: t.v };
    if (t.t === "var") return { k: "var" };
    if (t.t === "sqrt") return { k: "sqrt", a: power() };
    if (t.t === "(") {
      const n = expr();
      const c = toks[i++];
      if (!c || c.t !== ")") throw new MathError("SYNTAX", "Parenthèse non fermée");
      return n;
    }
    throw new MathError("SYNTAX", "Expression mal formée");
  }
  const n = expr();
  if (i < toks.length) throw new MathError("SYNTAX", "Expression mal formée (élément en trop)");
  return n;
}

// ───────── Polynômes en x à coefficients réels exacts ─────────

export type Poly = Real[]; // coefficient de x^i à l'indice i

const trim = (p: Poly): Poly => {
  const r = [...p];
  while (r.length > 1 && isZero(r[r.length - 1]!)) r.pop();
  return r.length ? r : [rat(0)];
};
const pAdd = (a: Poly, b: Poly): Poly => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => add(a[i] ?? rat(0), b[i] ?? rat(0))));
const pNeg = (a: Poly): Poly => a.map(neg);
function pMul(a: Poly, b: Poly): Poly {
  const r: Poly = Array.from({ length: a.length + b.length - 1 }, () => rat(0));
  a.forEach((x, i) => b.forEach((y, j) => { r[i + j] = add(r[i + j]!, mul(x, y)); }));
  return trim(r);
}
export const degree = (p: Poly) => trim(p).length - 1;
const constOf = (p: Poly): Real | null => (degree(p) === 0 ? p[0]! : null);

/** Évalue en polynôme (un nombre est un polynôme de degré 0). */
export function toPoly(n: Node): Poly {
  switch (n.k) {
    case "num": return [exact(n.v)];
    case "var": return [rat(0), rat(1)];
    case "neg": return pNeg(toPoly(n.a));
    case "sqrt": {
      const c = constOf(toPoly(n.a));
      if (!c) throw new MathError("UNSUPPORTED", "La racine carrée ne s'applique qu'à un nombre");
      return [sqrt(c)];
    }
    case "bin": {
      const a = toPoly(n.a), b = toPoly(n.b);
      switch (n.op) {
        case "+": return pAdd(a, b);
        case "-": return pAdd(a, pNeg(b));
        case "*": return pMul(a, b);
        case "/": {
          const c = constOf(b);
          if (!c) throw new MathError("UNSUPPORTED", "Division par une expression contenant x non prise en charge");
          return trim(a.map((x) => div(x, c)));
        }
        case "^": {
          const e = constOf(b);
          if (!e || e.kind !== "exact" || !e.q.isZero() || !e.p.isInteger()) throw new MathError("BAD_EXPONENT", "L'exposant doit être un entier");
          const k = Number(e.p.n);
          if (k < 0) {
            const c = constOf(a);
            if (!c) throw new MathError("UNSUPPORTED", "Exposant négatif sur une expression en x");
            return [pow(c, k)];
          }
          if (k > 12) throw new MathError("BAD_EXPONENT", "Exposant trop grand");
          let r: Poly = [rat(1)];
          for (let j = 0; j < k; j++) r = pMul(r, a);
          return r;
        }
      }
    }
  }
}

/** Valeur numérique d'une réponse ; refuse la présence de x. */
export function evalNumber(input: string): Real {
  const p = toPoly(parse(input, { variable: null }));
  return p[0]!;
}

export function evalPoly(input: string): Poly {
  return toPoly(parse(input, { variable: "x" }));
}

export function polyEquals(a: Poly, b: Poly, tol?: number): boolean {
  const A = trim(a), B = trim(b);
  if (A.length !== B.length) return false;
  return A.every((x, i) => equals(x, B[i]!, tol));
}

export { sub };
