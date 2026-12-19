/**
 * Arithmétique exacte, sans IA ni flottants : rationnels (bigint) et nombres
 * de la forme p + q·√r (p, q rationnels, r entier sans facteur carré).
 * Quand deux radicaux différents se rencontrent (√2 + √3), on bascule sur
 * une valeur approchée marquée `approx` : la comparaison se fait alors avec
 * une tolérance contrôlée, jamais silencieusement.
 */

export class MathError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
  }
}

const abs = (x: bigint) => (x < 0n ? -x : x);
function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Rationnel normalisé : dénominateur > 0, fraction irréductible. */
export class Q {
  readonly n: bigint;
  readonly d: bigint;
  constructor(n: bigint, d: bigint = 1n) {
    if (d === 0n) throw new MathError("DIV_ZERO", "Division par zéro");
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  static of(x: number | bigint): Q {
    if (typeof x === "bigint") return new Q(x);
    if (!Number.isInteger(x)) throw new MathError("NOT_INTEGER", "Entier attendu");
    return new Q(BigInt(x));
  }
  /** "1.25" ou "1,25" → 5/4 (exact). */
  static fromDecimal(s: string): Q {
    const m = /^(\d*)[.,]?(\d*)$/.exec(s);
    if (!m || (m[1] === "" && m[2] === "")) throw new MathError("BAD_NUMBER", `Nombre illisible : ${s}`);
    const frac = m[2] ?? "";
    return new Q(BigInt((m[1] || "0") + frac), 10n ** BigInt(frac.length));
  }
  static readonly ZERO = new Q(0n);
  static readonly ONE = new Q(1n);
  add(o: Q) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Q) { return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o: Q) { return new Q(this.n * o.n, this.d * o.d); }
  div(o: Q) {
    if (o.n === 0n) throw new MathError("DIV_ZERO", "Division par zéro");
    return new Q(this.n * o.d, this.d * o.n);
  }
  neg() { return new Q(-this.n, this.d); }
  pow(k: number): Q {
    if (!Number.isInteger(k) || Math.abs(k) > 64) throw new MathError("BAD_EXPONENT", "Exposant entier attendu (|k| ≤ 64)");
    if (k < 0) return Q.ONE.div(this.pow(-k));
    let r: Q = Q.ONE;
    for (let i = 0; i < k; i++) r = r.mul(this);
    return r;
  }
  isZero() { return this.n === 0n; }
  isInteger() { return this.d === 1n; }
  sign() { return this.n === 0n ? 0 : this.n > 0n ? 1 : -1; }
  eq(o: Q) { return this.n === o.n && this.d === o.d; }
  cmp(o: Q) { return (this.n * o.d - o.n * this.d) > 0n ? 1 : this.eq(o) ? 0 : -1; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
}

/** Plus grand k tel que k² divise n, et le reste sans facteur carré : n = k²·m. */
export function extractSquare(n: bigint): { k: bigint; m: bigint } {
  if (n < 0n) throw new MathError("NEG_SQRT", "Racine d'un nombre négatif");
  if (n === 0n) return { k: 0n, m: 1n };
  let k = 1n;
  let m = n;
  for (let p = 2n; p * p <= m; p++) {
    while (m % (p * p) === 0n) {
      m /= p * p;
      k *= p;
    }
  }
  return { k, m };
}

/** Nombre réel manipulé par le moteur. */
export type Real =
  | { kind: "exact"; p: Q; q: Q; r: bigint } // p + q√r, r sans facteur carré (r = 1 ⇔ q = 0)
  | { kind: "approx"; value: number };

export const exact = (p: Q, q: Q = Q.ZERO, r: bigint = 1n): Real => {
  if (q.isZero() || r === 1n) return { kind: "exact", p: r === 1n ? p.add(q) : p, q: Q.ZERO, r: 1n };
  return { kind: "exact", p, q, r };
};
export const rat = (n: number | bigint, d: number | bigint = 1) => exact(new Q(BigInt(n), BigInt(d)));

export function toNumber(x: Real): number {
  return x.kind === "approx" ? x.value : x.p.toNumber() + x.q.toNumber() * Math.sqrt(Number(x.r));
}
const approx = (value: number): Real => {
  if (!Number.isFinite(value)) throw new MathError("NOT_FINITE", "Valeur non finie");
  return { kind: "approx", value };
};

function sameField(a: Real, b: Real): bigint | null {
  if (a.kind !== "exact" || b.kind !== "exact") return null;
  if (a.r === 1n) return b.r;
  if (b.r === 1n || b.r === a.r) return a.r;
  return null;
}

export function add(a: Real, b: Real): Real {
  const r = sameField(a, b);
  if (r === null || a.kind !== "exact" || b.kind !== "exact") return approx(toNumber(a) + toNumber(b));
  return exact(a.p.add(b.p), a.q.add(b.q), r);
}
export function neg(a: Real): Real {
  return a.kind === "approx" ? approx(-a.value) : exact(a.p.neg(), a.q.neg(), a.r);
}
export const sub = (a: Real, b: Real) => add(a, neg(b));

export function mul(a: Real, b: Real): Real {
  const r = sameField(a, b);
  if (r === null || a.kind !== "exact" || b.kind !== "exact") return approx(toNumber(a) * toNumber(b));
  const R = new Q(r);
  return exact(a.p.mul(b.p).add(a.q.mul(b.q).mul(R)), a.p.mul(b.q).add(a.q.mul(b.p)), r);
}

export function isZero(a: Real): boolean {
  return a.kind === "exact" ? a.p.isZero() && a.q.isZero() : Math.abs(a.value) < 1e-12;
}

export function div(a: Real, b: Real): Real {
  if (isZero(b)) throw new MathError("DIV_ZERO", "Division par zéro");
  if (b.kind === "approx" || a.kind === "approx") return approx(toNumber(a) / toNumber(b));
  // multiplication par le conjugué : (p + q√r)(p − q√r) = p² − q²r (rationnel non nul)
  const conj = exact(b.p, b.q.neg(), b.r);
  const den = mul(b, conj);
  if (den.kind !== "exact") return approx(toNumber(a) / toNumber(b));
  const num = mul(a, conj);
  if (num.kind !== "exact") return approx(toNumber(a) / toNumber(b));
  return exact(num.p.div(den.p), num.q.div(den.p), num.r);
}

export function sqrt(a: Real): Real {
  if (a.kind === "approx") {
    if (a.value < 0) throw new MathError("NEG_SQRT", "Racine carrée d'un nombre négatif : pas de solution réelle");
    return approx(Math.sqrt(a.value));
  }
  if (!a.q.isZero()) return approx(Math.sqrt(toNumber(a)));
  if (a.p.sign() < 0) throw new MathError("NEG_SQRT", "Racine carrée d'un nombre négatif : pas de solution réelle");
  // √(n/d) = √(n·d)/d = k√m / d
  const { k, m } = extractSquare(a.p.n * a.p.d);
  const coef = new Q(k, a.p.d);
  return m === 1n ? exact(coef) : exact(Q.ZERO, coef, m);
}

export function pow(a: Real, k: number): Real {
  if (!Number.isInteger(k) || Math.abs(k) > 64) throw new MathError("BAD_EXPONENT", "Exposant entier attendu");
  if (k < 0) return div(rat(1), pow(a, -k));
  let r: Real = rat(1);
  for (let i = 0; i < k; i++) r = mul(r, a);
  return r;
}

export function isExact(a: Real): a is Extract<Real, { kind: "exact" }> {
  return a.kind === "exact";
}
export function isRational(a: Real): boolean {
  return a.kind === "exact" && a.q.isZero();
}

/** Égalité : exacte si possible, sinon à tolérance relative/absolue. */
export function equals(a: Real, b: Real, tol = 1e-9): boolean {
  if (a.kind === "exact" && b.kind === "exact" && sameField(a, b) !== null) {
    const r = sameField(a, b)!;
    const A = exact(a.p, a.q, r), B = exact(b.p, b.q, r);
    return A.kind === "exact" && B.kind === "exact" && A.p.eq(B.p) && A.q.eq(B.q);
  }
  const x = toNumber(a), y = toNumber(b);
  return Math.abs(x - y) <= tol * Math.max(1, Math.abs(x), Math.abs(y));
}

export function compare(a: Real, b: Real): number {
  if (equals(a, b)) return 0;
  return toNumber(a) < toNumber(b) ? -1 : 1;
}
