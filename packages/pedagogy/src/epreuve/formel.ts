/**
 * Calcul formel réduit au nécessaire : lire une expression d'épreuve, la
 * mettre sous forme de fraction de polynômes à coefficients exacts, la
 * dériver, la factoriser, l'écrire comme au tableau.
 */
import { MathError, Q, type Real, add, div, exact, mul, neg, pow, rat, sqrt } from "../numbers";
import { formatPoly, formatQ, formatReal } from "../format";

export type E =
  | { k: "n"; v: Q }
  | { k: "v"; n: string }
  | { k: "c"; n: "π" | "e" }
  | { k: "b"; op: "+" | "-" | "*" | "/" | "^"; a: E; b: E }
  | { k: "neg"; a: E }
  | { k: "f"; n: Fonction; a: E };
export type Fonction = "ln" | "log" | "exp" | "cos" | "sin" | "tan" | "√" | "|";

type Tok = { t: "n"; v: Q } | { t: "q"; a: Q; b: Q } | { t: "v"; n: string } | { t: "c"; n: "π" | "e" } | { t: "f"; n: Fonction } | { t: "o"; v: string };

function jetons(s: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const r = s.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^\s+/.exec(r))) { i += m[0].length; continue; }
    const prec = out[out.length - 1];
    // « ÷ 19/15 » : une fraction de deux entiers est un seul nombre, sauf dans 10^5/10^2.
    if ((m = /^(\d+)\s*\/\s*(\d+)(?![\d.,]*\s*[\^/])(?![.,]\d)/.exec(r)) && !(prec?.t === "o" && (prec.v === "^" || prec.v === "/" && !s.slice(0, i).trimEnd().match(/[÷:]$/)))) out.push({ t: "q", a: new Q(BigInt(m[1]!)), b: new Q(BigInt(m[2]!)) });
    else if ((m = /^\d+(?:[.,]\d+)?/.exec(r))) out.push({ t: "n", v: Q.fromDecimal(m[0]) });
    else if ((m = /^(ln|log|exp|cos|sin|tan)(?![a-z])/i.exec(r))) out.push({ t: "f", n: m[1]!.toLowerCase() as Fonction });
    else if ((m = /^√/.exec(r))) out.push({ t: "f", n: "√" });
    else if ((m = /^π/.exec(r))) out.push({ t: "c", n: "π" });
    else if ((m = /^e(?=\s*\^)/.exec(r))) out.push({ t: "c", n: "e" });
    else if ((m = /^[a-zA-Zαβγθλω](?:_\(?\w+\)?)?/.exec(r))) out.push({ t: "v", n: m[0] });
    else if ((m = /^[+\-×*·÷:/^()[\]|]/.exec(r))) out.push({ t: "o", v: { "×": "*", "·": "*", "÷": "/", ":": "/", "[": "(", "]": ")" }[m[0]] ?? m[0] });
    else throw new MathError("SYNTAX", `Caractère non reconnu : « ${r[0]} »`);
    i += m[0].length;
  }
  return out;
}

/** Lit une expression déjà passée par canon(). */
export function lire(s: string): E {
  // « √2/2 » se lit (√2)/2, jamais √(2/2).
  s = s.replace(/√\s*(\d+)\s*\/\s*(\d+)/g, "(√$1)/$2");
  const T = jetons(s);
  let i = 0;
  const op = (v: string) => T[i]?.t === "o" && (T[i] as { v: string }).v === v;
  const facteur = () => { const t = T[i]; return !!t && (t.t !== "o" || t.v === "("); };
  function somme(): E {
    let n = produit();
    for (;;) {
      if (op("+")) { i++; n = { k: "b", op: "+", a: n, b: produit() }; }
      else if (op("-")) { i++; n = { k: "b", op: "-", a: n, b: produit() }; }
      else return n;
    }
  }
  function produit(): E {
    let n = signe();
    for (;;) {
      if (op("*") || op("/")) { const o = op("*") ? "*" : "/"; i++; n = { k: "b", op: o, a: n, b: signe() }; }
      else if (facteur()) n = { k: "b", op: "*", a: n, b: puissance() };
      else return n;
    }
  }
  function signe(): E {
    if (op("-")) { i++; return { k: "neg", a: signe() }; }
    if (op("+")) { i++; return signe(); }
    return puissance();
  }
  function puissance(): E {
    const b = atome();
    if (op("^")) { i++; const e = op("-") ? signe() : atome(); return { k: "b", op: "^", a: b, b: e }; }
    return b;
  }
  function atome(): E {
    const t = T[i++];
    if (!t) throw new MathError("SYNTAX", "Expression incomplète");
    if (t.t === "n") return { k: "n", v: t.v };
    if (t.t === "q") return { k: "b", op: "/", a: { k: "n", v: t.a }, b: { k: "n", v: t.b } };
    if (t.t === "v") return { k: "v", n: t.n };
    if (t.t === "c") return { k: "c", n: t.n };
    if (t.t === "f") {
      if (t.n !== "√" && op("^")) { i++; const e = atome(); return { k: "b", op: "^", a: { k: "f", n: t.n, a: argument() }, b: e }; }
      return { k: "f", n: t.n, a: t.n === "√" ? puissance() : argument() };
    }
    if (t.v === "(") { const n = somme(); if (!op(")")) throw new MathError("SYNTAX", "Parenthèse non fermée"); i++; return n; }
    if (t.v === "|") { const n = somme(); if (!op("|")) throw new MathError("SYNTAX", "Barre non fermée"); i++; return { k: "f", n: "|", a: n }; }
    throw new MathError("SYNTAX", "Expression mal formée");
  }
  /** « ln 2x » se lit ln(2x), « ln(x) + 1 » s'arrête à la parenthèse. */
  function argument(): E {
    if (op("(")) return atome();
    if (op("-")) { i++; return { k: "neg", a: argument() }; }
    let n = puissance();
    while (T[i] && (T[i]!.t === "v" || T[i]!.t === "c")) n = { k: "b", op: "*", a: n, b: puissance() };
    return n;
  }
  const n = somme();
  if (i < T.length) throw new MathError("SYNTAX", "Élément en trop");
  return n;
}

export function variables(e: E, s = new Set<string>()): Set<string> {
  if (e.k === "v") s.add(e.n);
  else if (e.k === "b") { variables(e.a, s); variables(e.b, s); }
  else if (e.k === "neg" || e.k === "f") variables(e.a, s);
  return s;
}
export function remplacer(e: E, nom: string, par: E): E {
  switch (e.k) {
    case "v": return e.n === nom ? par : e;
    case "b": return { ...e, a: remplacer(e.a, nom, par), b: remplacer(e.b, nom, par) };
    case "neg": case "f": return { ...e, a: remplacer(e.a, nom, par) };
    default: return e;
  }
}
export const contient = (e: E, test: (x: E) => boolean): boolean => test(e) || (e.k === "b" ? contient(e.a, test) || contient(e.b, test) : e.k === "neg" || e.k === "f" ? contient(e.a, test) : false);

/** Valeur approchée. */
export function valeur(e: E, env: Readonly<Record<string, number>> = {}): number {
  switch (e.k) {
    case "n": return e.v.toNumber();
    case "c": return e.n === "π" ? Math.PI : Math.E;
    case "v": { const x = env[e.n]; if (x === undefined) throw new MathError("UNKNOWN", e.n); return x; }
    case "neg": return -valeur(e.a, env);
    case "f": { const x = valeur(e.a, env); return { ln: Math.log, log: Math.log10, exp: Math.exp, cos: Math.cos, sin: Math.sin, tan: Math.tan, "√": Math.sqrt, "|": Math.abs }[e.n](x); }
    case "b": { const a = valeur(e.a, env), b = valeur(e.b, env); return e.op === "+" ? a + b : e.op === "-" ? a - b : e.op === "*" ? a * b : e.op === "/" ? a / b : a ** b; }
  }
}

/** Valeur exacte d'une expression sans variable (rationnels et un radical). */
export function valeurExacte(e: E): Real {
  switch (e.k) {
    case "n": return exact(e.v);
    case "neg": return neg(valeurExacte(e.a));
    case "f": {
      if (e.n === "√") return sqrt(valeurExacte(e.a));
      if (e.n === "|") { const v = valeurExacte(e.a); return valeur(e.a) < 0 ? neg(v) : v; }
      throw new MathError("UNSUPPORTED", e.n);
    }
    case "b": {
      const a = valeurExacte(e.a), b = valeurExacte(e.b);
      if (e.op === "+") return add(a, b);
      if (e.op === "-") return add(a, neg(b));
      if (e.op === "*") return mul(a, b);
      if (e.op === "/") return div(a, b);
      if (b.kind !== "exact" || !b.q.isZero() || !b.p.isInteger()) throw new MathError("BAD_EXPONENT", "");
      return pow(a, Number(b.p.n));
    }
    default: throw new MathError("UNSUPPORTED", "Variable");
  }
}

// ───────── polynômes à coefficients rationnels : p[i] est le coefficient de x^i ─────────

export type P = Q[];
const net = (p: P): P => { const r = [...p]; while (r.length > 1 && r[r.length - 1]!.isZero()) r.pop(); return r.length ? r : [Q.ZERO]; };
export const deg = (p: P) => (net(p).length === 1 && net(p)[0]!.isZero() ? -1 : net(p).length - 1);
export const estNul = (p: P) => deg(p) < 0;
export const pPlus = (a: P, b: P): P => net(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? Q.ZERO).add(b[i] ?? Q.ZERO)));
export const pFois = (a: P, k: Q): P => net(a.map((x) => x.mul(k)));
export const pMoins = (a: P, b: P): P => pPlus(a, pFois(b, new Q(-1n)));
export function pProduit(a: P, b: P): P {
  const r: P = Array.from({ length: a.length + b.length - 1 }, () => Q.ZERO);
  a.forEach((x, i) => b.forEach((y, j) => { r[i + j] = r[i + j]!.add(x.mul(y)); }));
  return net(r);
}
export function pDiviser(a: P, b: P): { q: P; r: P } {
  if (estNul(b)) throw new MathError("DIV_ZERO", "");
  let r = net(a);
  const B = net(b), q: P = Array.from({ length: Math.max(1, r.length - B.length + 1) }, () => Q.ZERO);
  while (deg(r) >= deg(B)) {
    const k = deg(r) - deg(B), c = r[r.length - 1]!.div(B[B.length - 1]!);
    q[k] = c;
    r = pMoins(r, [...Array.from({ length: k }, () => Q.ZERO), ...pFois(B, c)]);
  }
  return { q: net(q), r };
}
export const pUnitaire = (p: P): P => pFois(p, Q.ONE.div(net(p)[net(p).length - 1]!));
export function pPgcd(a: P, b: P): P { let x = net(a), y = net(b); while (!estNul(y)) [x, y] = [y, pDiviser(x, y).r]; return estNul(x) ? [Q.ONE] : pUnitaire(x); }
export const pDeriver = (p: P): P => net(p.slice(1).map((c, i) => c.mul(Q.of(i + 1))));
export const pEn = (p: P, x: Q): Q => [...p].reverse().reduce((s, c) => s.mul(x).add(c), Q.ZERO);
export const pEgal = (a: P, b: P) => estNul(pMoins(a, b));

/** Racines rationnelles, avec leur multiplicité, puis ce qui reste. */
export function racinesRationnelles(p: P): { racines: Q[]; reste: P } {
  let r = net(p);
  const out: Q[] = [];
  while (deg(r) > 0 && r[0]!.isZero()) { out.push(Q.ZERO); r = r.slice(1); }
  boucle: while (deg(r) > 0) {
    const D = r.reduce((l, c) => ppcm(l, c.d), 1n), z = r.map((c) => (c.n * D) / c.d), a0 = ab(z[0]!), an = ab(z[z.length - 1]!);
    if (a0 > 200_000n || an > 5_000n) break;
    for (const n of diviseurs(a0)) for (const d of diviseurs(an)) for (const s of [1n, -1n]) {
      const x = new Q(s * n, d);
      if (pEn(r, x).isZero()) { out.push(x); r = pDiviser(r, [x.neg(), Q.ONE]).q; continue boucle; }
    }
    break;
  }
  return { racines: out.sort((a, b) => a.cmp(b)), reste: r };
}
const ab = (x: bigint) => (x < 0n ? -x : x);
export const pgcd = (a: bigint, b: bigint): bigint => { a = ab(a); b = ab(b); while (b) [a, b] = [b, a % b]; return a; };
export const ppcm = (a: bigint, b: bigint) => (a / pgcd(a, b)) * b;
export function diviseurs(n: bigint): bigint[] { const o: bigint[] = []; for (let i = 1n; i * i <= n; i++) if (n % i === 0n) { o.push(i); if (i * i !== n) o.push(n / i); } return o.sort((a, b) => (a < b ? -1 : 1)); }

/** Racines réelles exactes d'un polynôme de degré ≤ 2 après retrait des racines rationnelles ; null si hors de portée. */
export function racinesReelles(p: P): Real[] | null {
  const { racines, reste } = racinesRationnelles(p), out: Real[] = [...new Map(racines.map((x) => [x.toString(), exact(x)])).values()];
  if (deg(reste) === 2) {
    const [c, b, a] = reste as [Q, Q, Q], d = b.mul(b).sub(a.mul(c).mul(Q.of(4)));
    if (d.sign() > 0) for (const s of [1, -1]) out.push(div(add(exact(b.neg()), s > 0 ? sqrt(exact(d)) : neg(sqrt(exact(d)))), exact(a.mul(Q.of(2)))));
  } else if (deg(reste) > 2) return null;
  return out.sort((a, b) => nombre(a) - nombre(b));
}
export const nombre = (x: Real) => (x.kind === "approx" ? x.value : x.p.toNumber() + x.q.toNumber() * Math.sqrt(Number(x.r)));

/** Fraction de polynômes en `v`, ou null si l'expression n'en est pas une. */
export type F = { n: P; d: P };
export const fNet = ({ n, d }: F): F => {
  const g = pPgcd(n, d);
  const N = pDiviser(n, g).q, D = pDiviser(d, g).q, c = net(D)[net(D).length - 1]!;
  // Dénominateur à coefficients entiers, sans facteur commun, de coefficient dominant positif.
  const L = D.reduce((l, x) => ppcm(l, x.d), 1n), G = D.reduce((x, y) => pgcd(x, (y.n * L) / y.d), 0n), k = new Q((c.sign() < 0 ? -1n : 1n) * L, G || 1n);
  return { n: pFois(N, k), d: pFois(D, k) };
};
export function fraction(e: E, v: string): F | null {
  const f = brut(e, v);
  return f && fNet(f);
}
function brut(e: E, v: string): F | null {
  const U: P = [Q.ONE];
  switch (e.k) {
    case "n": return { n: [e.v], d: U };
    case "v": return e.n === v ? { n: [Q.ZERO, Q.ONE], d: U } : null;
    case "c": return null;
    case "neg": { const a = brut(e.a, v); return a && { n: pFois(a.n, new Q(-1n)), d: a.d }; }
    case "f": {
      if (e.n !== "√" || variables(e.a).size) return null;
      const r = valeurExacte(e.a.k === "n" ? { k: "f", n: "√", a: e.a } : e);
      return r.kind === "exact" && r.q.isZero() ? { n: [r.p], d: U } : null;
    }
    case "b": {
      const a = brut(e.a, v), b = brut(e.b, v);
      if (!a || !b) return null;
      if (e.op === "+" || e.op === "-") return { n: (e.op === "+" ? pPlus : pMoins)(pProduit(a.n, b.d), pProduit(b.n, a.d)), d: pProduit(a.d, b.d) };
      if (e.op === "*") return { n: pProduit(a.n, b.n), d: pProduit(a.d, b.d) };
      if (e.op === "/") { if (estNul(b.n)) throw new MathError("DIV_ZERO", ""); return { n: pProduit(a.n, b.d), d: pProduit(a.d, b.n) }; }
      if (deg(b.n) > 0 || deg(b.d) > 0) return null;
      const x = (b.n[0] ?? Q.ZERO).div(b.d[0]!);
      if (!x.isInteger() || ab(x.n) > 12n) return null;
      const m = Number(ab(x.n));
      let N: P = U, D: P = U;
      for (let i = 0; i < m; i++) { N = pProduit(N, a.n); D = pProduit(D, a.d); }
      return x.sign() < 0 ? { n: D, d: N } : { n: N, d: D };
    }
  }
}
/** Polynôme en `v`, ou null. */
export function polynome(e: E, v: string): P | null {
  const f = fraction(e, v);
  return f && deg(f.d) === 0 ? pFois(f.n, Q.ONE.div(f.d[0]!)) : null;
}

// ───────── écriture ─────────

const HAUT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** x^4 → x⁴, 10^(−3) → 10⁻³ : comme sur une copie. */
export const beau = (s: string): string => s.replace(/\^\(?([-−]?)(\d+)\)?/g, (_, m: string, d: string) => `${m ? "⁻" : ""}${[...d].map((c) => HAUT[Number(c)]).join("")}`).replace(/(?<=[\d\s(a-z)=])-(?=[\s\d(a-z])/gi, "−").replace(/\*/g, "×");
export const ecrirePoly = (p: P, v = "x") => beau(formatPoly(net(p).map((c) => exact(c)), v)).replace(/(\d+)\/(\d+)(?=[a-z])/g, "($1/$2)");
export const ecrireF = (f: F, v = "x") => (deg(f.d) === 0 ? ecrirePoly(pFois(f.n, Q.ONE.div(f.d[0]!)), v) : `${enP(ecrirePoly(f.n, v))}/${enP(ecrirePoly(f.d, v))}`);
export const enP = (s: string) => (/ |^−/.test(s) ? `(${s})` : s);
export const ecrireQ = formatQ;
export const ecrireR = (x: Real) => beau(formatReal(x));

/** Forme factorisée sur ℚ : 3(x − 2)(2x + 1)², ou null si rien à factoriser. */
export function factoriser(p: P, v = "x"): string | null {
  if (deg(p) < 1) return null;
  const { racines, reste } = racinesRationnelles(p);
  if (!racines.length) return null;
  let k = net(reste)[net(reste).length - 1]!, irr = deg(reste) > 0 ? pUnitaire(reste) : null;
  if (irr) { const L = irr.reduce((l, c) => ppcm(l, c.d), 1n); irr = pFois(irr, new Q(L)); k = k.div(new Q(L)); }
  const lots = new Map<string, number>();
  for (const x of racines) {
    const f: P = [new Q(-x.n), new Q(x.d)];
    k = k.div(new Q(x.d));
    const s = ecrirePoly(f, v);
    lots.set(s, (lots.get(s) ?? 0) + 1);
  }
  const parts = [...lots].map(([s, m]) => `${s === v ? v : `(${s})`}${m > 1 ? beau(`^${m}`) : ""}`).sort((a, b) => Number(b.startsWith(v)) - Number(a.startsWith(v)));
  if (irr) parts.push(`(${ecrirePoly(irr, v)})`);
  if (parts.length === 1 && lots.size === 1 && [...lots.values()][0] === 1 && k.eq(Q.ONE)) return null;
  const c = k.eq(Q.ONE) ? "" : k.eq(new Q(-1n)) ? "−" : k.isInteger() ? formatQ(k) : `(${formatQ(k)})`;
  return `${c}${parts.join("")}`;
}

/** Écrit l'arbre tel qu'on le lirait au tableau. */
export function ecrire(e: E, parent = 0, fr = false): string {
  const p = (s: string, n: number) => (n < parent ? `(${s})` : s);
  switch (e.k) {
    case "n": return fr || e.v.isInteger() || !estDecimal(e.v) ? p(formatQ(e.v), e.v.isInteger() ? (e.v.sign() < 0 ? 1 : 9) : 2) : e.v.toNumber().toLocaleString("fr-FR", { maximumFractionDigits: 12, useGrouping: false }).replace("-", "−");
    case "v": case "c": return e.n;
    case "neg": return p(`−${ecrire(e.a, 3, fr)}`, 1);
    case "f": return e.n === "|" ? `|${ecrire(e.a, 0, fr)}|` : e.n === "√" ? `√${ecrire(e.a, 9, fr)}` : `${e.n}(${ecrire(e.a, 0, fr)})`;
    case "b":
      if (e.op === "+") return p(`${ecrire(e.a, 1, fr)} + ${ecrire(e.b, 2, fr)}`, 1);
      if (e.op === "-") return p(`${ecrire(e.a, 1, fr)} − ${ecrire(e.b, 2, fr)}`, 1);
      if (e.op === "*") { const b = ecrire(e.b, 3, fr); return p(/^[a-z(√]/i.test(b) && e.b.k !== "n" && (variables(e.b).size > 0 || b.startsWith("√") || contient(e.b, (x) => x.k === "c")) ? `${ecrire(e.a, 2, fr)}${b}` : `${ecrire(e.a, 2, fr)} × ${b}`, 2); }
      if (e.op === "/") return p(`${ecrire(e.a, 3, fr)}/${ecrire(e.b, 4, fr)}`, 3);
      return p(beau(`${ecrire(e.a, 9, fr)}^${e.b.k === "n" && e.b.v.isInteger() ? (e.b.v.sign() < 0 ? `(-${ab(e.b.v.n)})` : e.b.v.n) : e.b.k === "neg" && e.b.a.k === "n" && e.b.a.v.isInteger() ? `(-${e.b.a.v.n})` : `(${ecrire(e.b, 0, fr)})`}`), 8);
  }
}
export function estDecimal(q: Q): boolean { let d = q.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
/** 3/8 → « 0,375 » ; 1/3 → « 1/3 ». */
export const decimalOu = (q: Q): string => (estDecimal(q) ? decQ(q) : formatQ(q));
export const decQ = (q: Q): string => {
  let d = 0; while (d < 15 && (q.n * 10n ** BigInt(d)) % q.d !== 0n) d++;
  const s = ((ab(q.n) * 10n ** BigInt(d)) / q.d).toString().padStart(d + 1, "0"), ent = s.slice(0, s.length - d), f = s.slice(s.length - d);
  return `${q.sign() < 0 ? "−" : ""}${ent.replace(/\B(?=(\d{3})+$)/g, " ")}${d ? `,${f}` : ""}`;
};
export { Q, rat };
export type { Real };
