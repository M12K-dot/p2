/** Oracles des situations, lot 4 : chaque réponse est recalculée à partir du seul texte anglais. */
import { clean, ev, only, type Oracle, type Seen } from "./arcade-oracle";

const T = (i: Seen) => clean(`${i.statement} ${i.question}`);
const nums = (m: RegExpExecArray | null) => (m ? m.slice(1).map((x) => (x === undefined ? NaN : Number(x))) : []);
const fac = (n: number): number => (n <= 1 ? 1 : n * fac(n - 1));
const unknown = (t: string) => `situation inconnue : ${t}`;
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Arrondi à 4 décimales, en entiers : λ = a/2 et e^(−λ) ≈ E4/10⁴. */
const pois4 = (lam: number, e: number, kind: "eq" | "le" | "ge", k: number) => {
  const a = Math.round(lam * 2), E4 = Math.round(e * 10000);
  // P(X = j) × 10⁴ = E4 a^j / (2^j j!) ; dénominateur commun 2^k k!
  const D = 2 ** k * fac(k);
  let Nn = 0;
  if (kind === "eq") Nn = E4 * a ** k;
  else for (let j = 0; j <= k; j++) Nn += E4 * a ** j * 2 ** (k - j) * (fac(k) / fac(j));
  if (kind === "ge") Nn = 10000 * D - Nn;
  return Math.floor((2 * Nn + D) / (2 * D)) / 10000;
};
/** Complexe écrit « a + bi » (après clean). */
const cplx = (s: string): [number, number] => {
  const t = s.replace(/\s+/g, "");
  let m = /^([+-]?\d+)$/.exec(t);
  if (m) return [Number(m[1]), 0];
  m = /^([+-]?)(\d*)i$/.exec(t);
  if (m) return [0, (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1)];
  m = /^([+-]?\d+)([+-])(\d*)i$/.exec(t);
  if (m) return [Number(m[1]), (m[2] === "-" ? -1 : 1) * (m[3] ? Number(m[3]) : 1)];
  throw new Error(`complexe illisible : ${s}`);
};
const csqrt = ([a, b]: [number, number]): [number, number] => { const r = Math.hypot(a, b), x = Math.sqrt((r + a) / 2), y = Math.sqrt(Math.max(0, (r - a) / 2)); return [x, b < 0 ? -y : y]; };
/** Nombre de racines de g sur ]lo ; hi[, par changements de signe sur une grille fine décalée. */
const roots = (g: (x: number) => number, lo: number, hi: number) => { let n = 0; const h = 1e-3; for (let x = lo + 1.234e-5; x + h < hi; x += h) if (g(x) * g(x + h) < 0) n++; return n; };

/** Petit analyseur de propositions : ¬ ∧ ∨ ⇒ ⇔ et parenthèses. */
type Prop = (v: Record<string, boolean>) => boolean;
const logic = (src: string): Prop => {
  const s = src.replace(/\s+/g, "");
  let p = 0;
  const iff = (): Prop => { let a = imp(); while (s[p] === "⇔") { p++; const l = a, r = imp(); a = (v) => l(v) === r(v); } return a; };
  const imp = (): Prop => { const a = or(); if (s[p] === "⇒") { p++; const b = imp(); return (v) => !a(v) || b(v); } return a; };
  const or = (): Prop => { let a = and(); while (s[p] === "∨") { p++; const l = a, r = and(); a = (v) => l(v) || r(v); } return a; };
  const and = (): Prop => { let a = not(); while (s[p] === "∧") { p++; const l = a, r = not(); a = (v) => l(v) && r(v); } return a; };
  const not = (): Prop => { if (s[p] === "¬") { p++; const a = not(); return (v) => !a(v); } return atom(); };
  const atom = (): Prop => { if (s[p] === "(") { p++; const a = iff(); if (s[p++] !== ")") throw new Error(`) attendue : ${src}`); return a; } const c = s[p++]!; if (!/[PQR]/.test(c)) throw new Error(`« ${c} » dans ${src}`); return (v) => v[c]!; };
  const e = iff(); if (p !== s.length) throw new Error(`reste dans ${src}`); return e;
};
const predicate = (s: string): ((x: number) => boolean) => {
  let m: RegExpExecArray | null;
  if (s === "x is even") return (x) => x % 2 === 0;
  if (s === "x is odd") return (x) => x % 2 === 1;
  if ((m = /^x is a multiple of (\d+)$/.exec(s))) { const k = Number(m[1]); return (x) => x % k === 0; }
  if ((m = /^x < (\d+)$/.exec(s))) { const k = Number(m[1]); return (x) => x < k; }
  if ((m = /^x > (\d+)$/.exec(s))) { const k = Number(m[1]); return (x) => x > k; }
  throw new Error(`prédicat inconnu : ${s}`);
};

export const SITU_ORACLES_4: Record<string, Oracle> = {
  "situ-tvi": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /f\(x\) = x² - (\d+), which is continuous and changes sign on \[(\d+), (\d+)\]/.exec(t))) {
      const [N, a, b] = nums(m) as [number, number, number];
      if ((m = /After (\d+) halvings/.exec(t))) return 1 / 2 ** Number(m[1]);
      if ((m = /shorter than (\d+(?:\.\d+)?)\?/.exec(t))) { const e = Number(m[1]); let k = 0, w = b - a; while (w >= e) { w /= 2; k++; } return k; }
      if (/Do two halvings/.test(t)) { let lo = a, hi = b; for (let s = 0; s < 2; s++) { const mid = (lo + hi) / 2; if (mid * mid < N) lo = mid; else hi = mid; } return [lo, hi]; }
    }
    if ((m = /f\(x\) = x³ \+ (\d+)x is continuous and strictly increasing on ℝ\. We study it on \[(-?\d+), (-?\d+)\]/.exec(t))) {
      const [p, a, b] = nums(m) as [number, number, number], f = (x: number) => x ** 3 + p * x;
      if (/Give m and M/.test(t)) return [f(a), f(b)];
      if (/For how many whole numbers k/.test(t)) return range(Math.floor(f(a)) - 1, Math.ceil(f(b)) + 1).filter((k) => f(a) <= k && k <= f(b)).length;
      if ((m = /The equation f\(x\) = (-?\d+) has exactly one solution/.exec(t))) { const K = Number(m[1]); for (let c = a; c < b; c += 0.5) if (f(c) < K && K < f(c + 0.5)) return c; }
    }
    if (/monthly balance B\(t\)/.test(t)) {
      const vs = [...clean(i.statement).matchAll(/B\((\d+)\) = (-?\d+)/g)].map((x) => Number(x[2]));
      const cr = (k: number) => vs.slice(1).filter((v, j) => (vs[j]! - k) * (v - k) < 0).length;
      if ((m = /zero on \[0, \d+\], and at least how many solutions does B\(t\) = (-?\d+) have/.exec(t))) return [cr(0), cr(Number(m[1]))];
      if ((m = /solutions does B\(t\) = (-?\d+) have on/.exec(t))) return cr(Number(m[1]));
      if (/is the balance zero between/.test(t)) return cr(0);
    }
    if ((m = /f\(x\) = x³ - 3x(?: ([+-]) (\d+))? is continuous on ℝ/.exec(t))) {
      const c0 = m[1] ? (m[1] === "-" ? -1 : 1) * Number(m[2]) : 0, K = Number(/does f\(x\) = (-?\d+) have/.exec(t)![1]), g = (x: number) => x ** 3 - 3 * x + c0 - K;
      if (/have in \[1, \+∞\)/.test(t)) return roots(g, 1, 30);
      if (/lie in \(-1, 1\)/.test(t)) return [roots(g, -30, 30), roots(g, -1, 1)];
      if (/have in ℝ\?/.test(t)) return roots(g, -30, 30);
    }
    return unknown(t);
  },

  "situ-esperance": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /(\d+) raffle tickets are sold at (\d+) FCFA each\. There is 1 prize of (\d+) FCFA, (\d+) prizes of (\d+) FCFA and (\d+) prizes of (\d+) FCFA/.exec(t))) {
      const [N, p, P1, n2, P2, n3, P3] = nums(m) as [number, number, number, number, number, number, number];
      const prizes = [P1, ...Array<number>(n2).fill(P2), ...Array<number>(n3).fill(P3)], Ep = prizes.reduce((a, b) => a + b, 0) / N;
      if (/expected value of the prize/.test(t)) return Ep;
      if (/Give P\(X > 0\)/.test(t)) return [prizes.filter((x) => x > p).length / N, Ep - p, Ep];
      if (/What is E\(X\)/.test(t)) return Ep - p;
    }
    if ((m = /needs a repair during the year is (\d+(?:\.\d+)?), and a repair costs the shop (\d+) FCFA/.exec(t))) {
      const [pr, R] = nums(m) as [number, number];
      if ((m = /expect a gain of (\d+) FCFA/.exec(t))) return Number(m[1]) + pr * R;
      const price = Number(/sells the warranty for (\d+) FCFA/.exec(t)![1]), E = price * (1 - pr) + (price - R) * pr;
      if (/mean and the standard deviation of G/.test(t)) return [E, Math.sqrt(price ** 2 * (1 - pr) + (price - R) ** 2 * pr - E * E)];
      if (/mean of G/.test(t)) return E;
    }
    if ((m = /holds (\d+) ripe and (\d+) unripe avocados/.exec(t))) {
      const [r0, g0] = nums(m) as [number, number], items = [...Array<number>(r0).fill(1), ...Array<number>(g0).fill(0)], law = [0, 0, 0];
      let tot = 0; for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) { law[items[a]! + items[b]!]!++; tot++; }
      const P = law.map((x) => x / tot), E = P[1]! + 2 * P[2]!, V = P[1]! + 4 * P[2]! - E * E;
      if (/Give P\(X = 2\), E\(X\) and V\(X\)/.test(t)) return [P[2], E, V];
      if (/mean E\(X\)/.test(t)) return E;
      if (/What is P\(X = 1\)/.test(t)) return P[1];
    }
    if (/Garoua football team/.test(t)) {
      const P = [...t.matchAll(/P\(X = (\d)\) = (\d+(?:\.\d+)?)/g)].map((x) => Number(x[2])), E = P.reduce((s, p, k) => s + k * p, 0), V = P.reduce((s, p, k) => s + k * k * p, 0) - E * E;
      if ((m = /bonus Y = (\d+)X \+ (\d+)/.exec(t))) { const [a, b] = nums(m) as [number, number]; return [a * E + b, a * a * V]; }
      if (/variance of X/.test(t)) return V;
      if (/mean of X/.test(t)) return E;
    }
    return unknown(t);
  },

  "situ-poisson": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    const e = /Take e\^\(-(\d+(?:\.\d+)?)\) ≈ (\d+(?:\.\d+)?)/.exec(t), E = e ? Number(e[2]) : NaN;
    if ((m = /receives on average (\d+(?:\.\d+)?) calls per minute/.exec(t))) {
      const L = Number(m[1]);
      if ((m = /We watch a period of (\d+) minutes/.exec(t))) { const M = L * Number(m[1]); return [M, pois4(M, E, "eq", 1)]; }
      if ((m = /Work out P\(X = (\d)\)/.exec(t))) return pois4(L, E, "eq", Number(m[1]));
      if (/at least 2 calls/.test(t)) return pois4(L, E, "ge", 1);
      if (/at most 2 calls/.test(t)) return pois4(L, E, "le", 2);
    }
    if ((m = /faulty with probability (\d+(?:\.\d+)?), independently\. A box holds (\d+) bulbs/.exec(t))) {
      const [p, n] = nums(m) as [number, number], L = n * p;
      if (/What is its parameter λ/.test(t)) return L;
      if (/P\(X ≤ 1\)/.test(t)) return pois4(L, E, "le", 1);
      if (/exact variance/.test(t)) return [n * p * (1 - p), pois4(L, E, "eq", 2)];
    }
    if ((m = /Records give P\(X = (\d+)\) = (?:(\d+) × )?P\(X = (\d+)\)/.exec(t))) {
      // P(X = h)/P(X = l) = λ^(h − l) l!/h!
      const h = Number(m[1]), k = m[2] ? Number(m[2]) : 1, l = Number(m[3]), L = ((k * fac(h)) / fac(l)) ** (1 / (h - l));
      return /standard deviation/.test(t) ? [L, Math.sqrt(L)] : L;
    }
    if ((m = /breaks down on average (\d+(?:\.\d+)?) times a week and the oven (\d+(?:\.\d+)?) times a week/.exec(t))) {
      const L = Number(m[1]) + Number(m[2]);
      if ((m = /over (\d+) weeks/.exec(t))) return L * Number(m[1]);
      if (/at least 2 breakdowns/.test(t)) return [L, pois4(L, E, "ge", 1)];
      if (/in a week\?/.test(t)) return L;
    }
    return unknown(t);
  },

  "situ-intervalle-confiance": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /found that a proportion (\d+(?:\.\d+)?) of households use solar lamps.* to be at most (\d+(?:\.\d+)?)\?/.exec(t))) {
      const P = Math.round(Number(m[1]) * 10), e = Math.round(Number(m[2]) * 100), num = 38416 * P * (10 - P), den = 100 * e * e;
      return Math.floor((num + den - 1) / den);
    }
    if ((m = /survey of (\d+) households in Bamenda, (\d+) say/.exec(t))) {
      const [n, k] = nums(m) as [number, number], p = k / n, se = Math.sqrt((p * (1 - p)) / n);
      if (/standard error of the proportion/.test(t)) return se;
      if (/95% confidence interval for the proportion/.test(t)) return [p - 1.96 * se, p + 1.96 * se];
    }
    if ((m = /rice bags .* standard deviation σ = (\d+) g/.exec(t))) {
      const s = Number(m[1]), z = Number(/\(z = (\d+(?:\.\d+)?)\)/.exec(t)![1]);
      if ((m = /is (\d+(?:\.\d+)?) g wide/.exec(t))) return ((2 * z * s) / Number(m[1])) ** 2;
      const [n, mean] = nums(/A sample of (\d+) bags has mean mass (\d+) g/.exec(t)) as [number, number], mg = (z * s) / Math.sqrt(n);
      if (/margin of error/.test(t)) return mg;
      if (/confidence interval for the mean mass/.test(t)) return [mean - mg, mean + mg];
    }
    if ((m = /bottles hold μ = (\d+) mL on average, with σ = (\d+) mL.* A sample of (\d+) bottles has mean (\d+(?:\.\d+)?) mL/.exec(t))) {
      const [mu, s, n, x] = nums(m) as [number, number, number, number], se = s / Math.sqrt(n), z = (x - mu) / se;
      if (/test statistic/.test(t)) return z;
      if (/What does the test conclude/.test(t)) return only(i, (l) => (z < -1.645 ? /^Reject H₀: there is evidence of less/.test(l) : /^Do not reject H₀/.test(l)));
      if (/critical mean/.test(t)) return [mu - 1.645 * se, z];
    }
    if ((m = /(\d+) mangoes from a farm in Foumbot were weighed: Σx = (\d+) g and Σx² = (\d+) g²/.exec(t))) {
      const [n, Sx, Sx2] = nums(m) as [number, number, number], mean = Sx / n, ss = Sx2 - (Sx * Sx) / n;
      if (/Give the mean x̄/.test(t)) return [mean, ss / n, ss / (n - 1)];
      if (/unbiased estimate/.test(t)) return ss / (n - 1);
      if (/sample mean/.test(t)) return mean;
    }
    return unknown(t);
  },

  "situ-serie-somme": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    const sum = (a: number, b: number, f: (k: number) => number) => range(a, b).reduce((s, k) => s + f(k), 0);
    if (/tins of milk are stacked in a square pyramid/.test(t)) {
      const sq = (k: number) => k * k;
      if ((m = /The pyramid has (\d+) layers; the top (\d+) layers are sold/.exec(t))) { const [n, s] = nums(m) as [number, number]; return [sum(1, n, sq), sum(s + 1, n, sq)]; }
      if ((m = /pyramid of (\d+) layers/.exec(t))) return sum(1, Number(m[1]), sq);
      if ((m = /A full pyramid holds (\d+) tins/.exec(t))) { const N = Number(m[1]); let n = 0, s = 0; while (s < N) { n++; s += n * n; } return s === N ? n : NaN; }
    }
    if (/A frog jumps along a line/.test(t)) {
      if (/2\/\(k\(k \+ 2\)\)/.test(t)) { const n = Number(/after (\d+) jumps/.exec(t)![1]), big = 100000; return [sum(1, n, (k) => 2 / (k * (k + 2))), sum(1, big, (k) => 2 / (k * (k + 2))) + 1 / (big + 1) + 1 / (big + 2)]; }
      if ((m = /after (\d+) jumps, in m/.exec(t))) return sum(1, Number(m[1]), (k) => 1 / (k * (k + 1)));
      if ((m = /more than (\d+(?:\.\d+)?) m\?/.exec(t))) {
        const [ip, fp = ""] = m[1]!.split("."), b = 10 ** fp.length, a = Number(ip + fp);
        // après n sauts, par télescopage : n/(n + 1) ; on cherche le premier n avec n/(n + 1) > a/b
        let n = 1; while (n * b <= a * (n + 1)) n++; return n;
      }
    }
    if (/block k is a solid cube of side k/.test(t)) {
      const cube = (k: number) => k ** 3;
      if ((m = /blocks (\d+) to (\d+) only/.exec(t))) { const [a, b] = nums(m) as [number, number]; return sum(a, b, cube); }
      if ((m = /blocks 1 to (\d+)\?/.exec(t))) return sum(1, Number(m[1]), cube);
      if ((m = /(\d+) small cubes were used/.exec(t))) { const N = Number(m[1]); let n = 0, s = 0; while (s < N) { n++; s += n ** 3; } return s === N ? [n, sum(1, n, (k) => k)] : NaN; }
    }
    if ((m = /saves money every week: in week k, (\d+) × k \+ (\d+) FCFA/.exec(t))) {
      const [a, b] = nums(m) as [number, number], tot = (n: number) => sum(1, n, (k) => a * k + b);
      if ((m = /starts saving (\d+) FCFA every week/.exec(t))) { const c = Number(m[1]); for (let n = 1; n < 500; n++) if (tot(n) === c * n) return [n, c * n]; }
      if ((m = /after (\d+) weeks, in FCFA/.exec(t))) return tot(Number(m[1]));
      if ((m = /total saved reach (\d+) FCFA/.exec(t))) { const N = Number(m[1]); for (let n = 1; n < 500; n++) if (tot(n) === N) return n; }
    }
    return unknown(t);
  },

  "situ-racines-complexes": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /with real coefficients β and γ, has the root (.+?)\. Give/.exec(t))) { const [a, b] = cplx(m[1]!); return [-(2 * a), a * a + b * b]; }
    if ((m = /The equation z²(?: ([+-]) (\d+)z)? \+ (\d+) = 0 has real coefficients/.exec(t))) {
      const be = m[1] ? (m[1] === "-" ? -1 : 1) * Number(m[2]) : 0, ga = Number(m[3]), re = -be / 2, im = Math.sqrt(ga - re * re);
      const s = 2 * re, p = re * re + im * im, s2 = 2 * (re * re - im * im);
      return /z₁² \+ z₂²/.test(t) ? [s, p, s2] : [s, p];
    }
    if ((m = /The equation z² - \((.+?)\)z \+ \((.+?)\) = 0 has complex coefficients/.exec(t))) {
      const S = cplx(m[1]!), P = cplx(m[2]!), D: [number, number] = [S[0] ** 2 - S[1] ** 2 - 4 * P[0], 2 * S[0] * S[1] - 4 * P[1]];
      if ((m = /One root is z₁ = (.+?)\. Give/.exec(t))) { const u = cplx(m[1]!); return [S[0] - u[0], S[1] - u[1]]; }
      if (/discriminant/.test(t)) return D;
      if (/larger real part/.test(t)) { const d = csqrt(D), r1 = [(S[0] + d[0]) / 2, (S[1] + d[1]) / 2], r2 = [(S[0] - d[0]) / 2, (S[1] - d[1]) / 2]; return r1[0]! > r2[0]! ? r1 : r2; }
    }
    if ((m = /The solutions of z([⁰¹²³⁴⁵⁶⁷⁸⁹]+) = (.+?) are the vertices of a regular polygon/.exec(t))) {
      const n = Number([...m[1]!].map((ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join("")), [a, b] = cplx(m[2]!), R = Math.hypot(a, b);
      let th = (Math.atan2(b, a) * 180) / Math.PI; if (th < 0) th += 360;
      if (/angle, in degrees, separates/.test(t)) return 360 / n;
      if (/smallest argument/.test(t)) return th / n;
      if (/modulus of the solutions/.test(t)) return [R ** (1 / n), range(0, n - 1).filter((k) => Math.sin((((th + 360 * k) / n) * Math.PI) / 180) > 1e-9).length];
    }
    if ((m = /such that w² = (.+?)\. /.exec(t))) {
      const [a, b] = cplx(m[1]!), R = Math.hypot(a, b), [x, y] = csqrt([a, b]);
      if (/Using \|w\|²/.test(t)) return [R, x, y];
      if (/What is the modulus/.test(t)) return R;
      if (/positive real part: x, then y/.test(t)) return [x, y];
    }
    return unknown(t);
  },

  "situ-logique": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /truth table of the compound statement (.+?): each row gives (P, Q(?:, R)?) the value/.exec(t))) {
      const vars = m[2]!.split(", "), f = logic(m[1]!), all = range(0, 2 ** vars.length - 1).map((k) => Object.fromEntries(vars.map((v, j) => [v, ((k >> j) & 1) === 1])));
      const g = /We compare it with G = (.+?)\. In how/.exec(t);
      if (g) { const G = logic(g[1]!); return [all.filter(f).length, all.filter((v) => f(v) === G(v)).length]; }
      return all.filter(f).length;
    }
    if ((m = /On E = \{1, 2, …, (\d+)\}, P\(x\) is "(.+?)" and Q\(x\) is "(.+?)"/.exec(t))) {
      const E = range(1, Number(m[1])), P = predicate(m[2]!), Q = predicate(m[3]!), n = (f: (x: number) => boolean) => E.filter(f).length;
      if (/¬\(P\(x\) ∨ Q\(x\)\), then P\(x\) ⇔ Q\(x\)/.test(t)) return [n((x) => !P(x) && !Q(x)), n((x) => P(x) === Q(x))];
      if (/P\(x\) ∧ Q\(x\) true/.test(t)) return n((x) => P(x) && Q(x));
      if (/P\(x\) ⇒ Q\(x\) true/.test(t)) return n((x) => !P(x) || Q(x));
    }
    if ((m = /The (\d+) students of an Upper Sixth class in Maroua are numbered 1 to \d+\. .*a multiple of (\d+): this is an equivalence relation/.exec(t))) {
      const [N, k] = nums(m) as [number, number], E = range(1, N), rel = (x: number, y: number) => (x - y) % k === 0;
      const classes: number[][] = []; for (const x of E) { const c = classes.find((cl) => rel(cl[0]!, x)); if (c) c.push(x); else classes.push([x]); }
      if (/How many teams/.test(t)) return classes.length;
      if ((m = /team of student number (\d+)/.exec(t))) { const a = Number(m[1]); return E.filter((y) => rel(a, y)).length; }
      if (/How many ordered pairs/.test(t)) return [E.reduce((s, x) => s + E.filter((y) => rel(x, y)).length, 0), Math.max(...classes.map((c) => c.length))];
    }
    if ((m = /E is a set of (\d+) towns/.exec(t))) {
      // chaque couple (x, x) : 2 choix ; chaque paire {x, y} avec x ≠ y : 4 choix pour (x, y) et (y, x)
      const n = Number(m[1]), off = (n * (n - 1)) / 2, all = 2 ** n * 4 ** off;
      if (/both reflexive and symmetric/.test(t)) return [2 ** off, 2 ** n * 3 ** off];
      if (/are reflexive\?/.test(t)) return 4 ** off;
      if (/are symmetric\?/.test(t)) return 2 ** n * 2 ** off;
      if (/contain the pair/.test(t)) return all / 2;
      if (/How many relations on E are there/.test(t)) return all;
    }
    return unknown(t);
  },

  "situ-rentabilite": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /rents a motorbike for (\d+) FCFA a day\. Each trip costs (\d+) FCFA in fuel and brings in (\d+) FCFA/.exec(t))) {
      const [R, cf, f] = nums(m) as [number, number, number], B = (n: number) => n * f - n * cf - R, first = (ok: (n: number) => boolean) => { let n = 0; while (!ok(n)) n++; return n; };
      if ((m = /profit for a day of (\d+) trips/.exec(t))) return B(Number(m[1]));
      if ((m = /daily profit of at least (\d+) FCFA/.exec(t))) { const T0 = Number(m[1]); return first((n) => B(n) >= T0); }
      if ((m = /make a day of (\d+) trips break even/.exec(t))) { const n = Number(m[1]); return [first((k) => B(k) >= 0), (R + n * cf) / n]; }
    }
    if ((m = /total cost C\(q\) = (.+?) \(in thousands of FCFA\) for q tonnes made/.exec(t))) {
      const expr = m[1]!, Cq = (x: number) => ev(expr, { q: x });
      if ((m = /total cost of (\d+) tonnes/.exec(t))) return Cq(Number(m[1]));
      if ((m = /C\(q\)\/q, for (\d+) tonnes/.exec(t))) { const x = Number(m[1]); return Cq(x) / x; }
      if (/smallest, and what is that smallest value/.test(t)) { let best = 1; for (let x = 1; x <= 300; x++) if (Cq(x) / x < Cq(best) / best) best = x; return [best, Cq(best) / best]; }
    }
    if ((m = /price is p = (\d+) - (\d+)q FCFA per litre\. Each litre costs (\d+) FCFA to make, plus (\d+) FCFA of fixed costs/.exec(t))) {
      const [P0, k, cu, F] = nums(m) as [number, number, number, number], R = (x: number) => x * (P0 - k * x), B = (x: number) => R(x) - cu * x - F;
      const arg = (f: (x: number) => number) => { let b = 0; for (let x = 0; x <= P0 / k; x++) if (f(x) > f(b)) b = x; return b; };
      if ((m = /R\(q\) = q × p for q = (\d+)/.exec(t))) return R(Number(m[1]));
      if (/revenue greatest/.test(t)) return arg(R);
      if (/profit greatest/.test(t)) { const b = arg(B); return [b, B(b)]; }
    }
    if ((m = /daily profit B\(q\) = (.+?) \(in thousands of FCFA\) for q tonnes processed, 0 ≤ q ≤ (\d+)/.exec(t))) {
      const expr = m[1]!, top = Number(m[2]), B = (x: number) => ev(expr, { q: x }), ok = range(0, top).filter((x) => B(x) >= 0);
      if ((m = /profit for q = (\d+)\?/.exec(t))) return B(Number(m[1]));
      if (/stop losing money/.test(t)) return ok[0];
      if (/Between which quantities/.test(t)) { let b = 0; for (let x = 0; x <= top; x += 0.5) if (B(x) > B(b)) b = x; return [ok[0], ok.at(-1), b]; }
    }
    return unknown(t);
  },

  "situ-interets": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /put (\d+) FCFA at simple interest in a savings account/.exec(t))) {
      const C = Number(m[1]);
      if ((m = /in (\d+) months at (\d+)% a year/.exec(t))) { const [mo, r] = nums(m) as [number, number]; return (C * r * mo) / 1200; }
      if ((m = /After (\d+) years the account holds (\d+) FCFA\. What is the yearly rate/.exec(t))) { const [n, V] = nums(m) as [number, number]; return ((V - C) / (C * n)) * 100; }
      if ((m = /At (\d+)% a year, after how many years will the account hold (\d+) FCFA/.exec(t))) { const [r, V] = nums(m) as [number, number]; let n = 0; while (C + (C * r * n) / 100 < V) n++; return [n, (C * r) / 100]; }
    }
    if ((m = /(\d+) FCFA is invested at (\d+)% compound interest a year\./.exec(t))) {
      const [C, r] = nums(m) as [number, number], val = (n: number) => { let v = C; for (let k = 0; k < n; k++) v += (v * r) / 100; return v; };
      if (/second year only/.test(t)) return val(2) - val(1);
      if (/value after 3 years/.test(t)) return [val(3), val(3) - val(2)];
    }
    if ((m = /An account paying (\d+)% compound interest a year now holds (\d+) FCFA/.exec(t))) { const [r, V] = nums(m) as [number, number]; return V / (1 + r / 100) ** 2; }
    if ((m = /invest (\d+) FCFA for 2 years: bank A pays (\d+)% simple interest, bank B (\d+)% compound/.exec(t))) { const [C, s, r] = nums(m) as [number, number, number]; return C * (1 + r / 100) ** 2 - C * (1 + (2 * s) / 100); }
    if ((m = /invest (\d+) FCFA\. Bank A pays (\d+)% simple interest a year; bank B pays (\d+)% compound/.exec(t))) {
      const [C, s, r] = nums(m) as [number, number, number], A = (n: number) => C + (C * s * n) / 100, B = (n: number) => C * (1 + r / 100) ** n;
      if ((m = /in each bank after (\d+) years/.exec(t))) { const n = Number(m[1]); return [A(n), B(n)]; }
      if ((m = /Over (\d+) years, which bank pays more/.exec(t))) { const n = Number(m[1]); return only(i, (l) => l === (B(n) > A(n) ? "Bank B" : "Bank A")); }
    }
    if ((m = /pays (\d+) FCFA into an account that earns (\d+)% compound interest/.exec(t))) {
      const [D, r] = nums(m) as [number, number], after = (k: number) => { let v = 0; for (let j = 0; j < k; j++) v = v * (1 + r / 100) + D; return v; };
      if (/after the second payment/.test(t)) return after(2);
      if (/after the third payment/.test(t)) return after(3);
      if (/after the fourth payment/.test(t)) return [after(4), after(4) - 4 * D];
    }
    return unknown(t);
  },

  "situ-proba": (i) => {
    const t = T(i);
    let m: RegExpExecArray | null;
    if ((m = /class of (\d+) students in Nkongsamba, (\d+) study Spanish, (\d+) study German and (\d+) study both/.exec(t))) {
      const [N, S, G, B] = nums(m) as [number, number, number, number], kids = range(1, N).map((k) => [k <= S, k > S - B && k <= S - B + G] as const);
      const p = (f: (x: readonly [boolean, boolean]) => boolean) => kids.filter(f).length / N;
      if (/studies neither language/.test(t)) return [p(([s, g]) => !s && !g), p(([s, g]) => s !== g)];
      if (/studies Spanish and German\?/.test(t)) return p(([s, g]) => s && g);
      if (/studies Spanish or German\?/.test(t)) return p(([s, g]) => s || g);
    }
    if ((m = /tickets numbered 1 to (\d+); one ticket is drawn/.exec(t))) {
      const E = range(1, Number(m[1])), p = (f: (x: number) => boolean) => E.filter(f).length / E.length;
      if ((m = /multiple of both (\d+) and (\d+), then that it is a multiple of neither/.exec(t))) { const [a, b] = nums(m) as [number, number]; return [p((x) => x % a === 0 && x % b === 0), p((x) => x % a !== 0 && x % b !== 0)]; }
      if ((m = /multiple of (\d+) or of (\d+)\?/.exec(t))) { const [a, b] = nums(m) as [number, number]; return p((x) => x % a === 0 || x % b === 0); }
      if ((m = /multiple of (\d+)\?/.exec(t))) { const a = Number(m[1]); return p((x) => x % a === 0); }
    }
    if ((m = /radio quiz has (\d+) true\/false questions/.exec(t))) {
      const n = Number(m[1]), sheets = range(0, 2 ** n - 1).map((s) => range(0, n - 1).filter((j) => (s >> j) & 1).length), p = (f: (x: number) => boolean) => sheets.filter(f).length / sheets.length;
      if ((m = /exactly (\d+) right answers?, then that of more right/.exec(t))) { const k = Number(m[1]); return [p((x) => x === k), p((x) => x > n - x)]; }
      if ((m = /exactly (\d+) right answers?\?/.exec(t))) { const k = Number(m[1]); return p((x) => x === k); }
      if ((m = /at least (\d+) right answers?\?/.exec(t))) { const k = Number(m[1]); return p((x) => x >= k); }
    }
    if ((m = /A suitcase lock has (\d+) wheels/.exec(t))) {
      const w = Number(m[1]), codes = range(0, 10 ** w - 1).map((x) => String(x).padStart(w, "0")), p = (f: (s: string) => boolean) => codes.filter(f).length / codes.length;
      if ((m = /first digit is at least (\d+)\?/.exec(t))) { const k = Number(m[1]); return p((s) => Number(s[0]) >= k); }
      if (/digits are different\?/.test(t)) return p((s) => new Set(s).size === w);
      if (/all the digits are the same/.test(t)) return [p((s) => new Set(s).size === 1), p((s) => new Set(s).size < w)];
    }
    return unknown(t);
  },
};
