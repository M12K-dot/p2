/**
 * Oracles des compétences de gen-programmes.ts : la réponse est recalculée à
 * partir de l'énoncé anglais, sans importer le moteur.
 */
import { type Oracle, N, clean, each, eq, ev, only, same } from "./arcade-oracle";

const num = (s: string, re: RegExp) => ev(re.exec(clean(s))![1]!);
const shape = (p: string) =>
  /distance from the centre/.test(p) ? "circle" : /3 equal/.test(p) ? "equilateral triangle" : /exactly 2/.test(p) ? "isosceles triangle" : /right angle$/.test(p) && /^3/.test(p) ? "right-angled triangle"
    : /4 equal sides and 4 right/.test(p) ? "square" : /4 equal sides/.test(p) ? "rhombus" : /4 right angles/.test(p) ? "rectangle" : /parallel/.test(p) ? "parallelogram" : "?";
const PARENTS: Record<string, string[]> = { square: ["rectangle", "rhombus", "parallelogram"], rectangle: ["parallelogram"], rhombus: ["parallelogram"], "equilateral triangle": ["isosceles triangle"] };
const P3: Record<string, number[]> = { A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0], E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1] };
const minus = (a: number[], b: number[]) => a.map((x, k) => x - b[k]!);
const x3 = (a: number[], b: number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const d3 = (a: number[], b: number[]) => a.reduce((s, x, k) => s + x * b[k]!, 0);
const COMPASS: Record<string, number> = { North: 0, "North-east": 45, East: 90, "South-east": 135, South: 180, "South-west": 225, West: 270, "North-west": 315 };


/** Intervalle ou réunion lus en anglais : « [-1, 5] », « ]-inf, 2[ ∪ [6, +∞[ ». */
const inSet = (label: string, x: number) => clean(label).split(" ∪ ").some((part) => {
  const m = /^([[\]])(\S+), (\S+)([[\]])$/.exec(part)!; const v = (t: string) => (t === "+∞" ? Infinity : t === "-∞" ? -Infinity : Number(t));
  return (m[1] === "[" ? x >= v(m[2]!) : x > v(m[2]!)) && (m[4] === "]" ? x <= v(m[3]!) : x < v(m[3]!));
});
const GRID = Array.from({ length: 401 }, (_, k) => (k - 200) / 8);
const cmp = (l: number, R: string, r: number) => (R === "<" ? l < r - 1e-9 : R === "≤" ? l <= r + 1e-9 : R === ">" ? l > r + 1e-9 : l >= r - 1e-9);
const lin2 = (t: string) => { const m = /^(.*) ([<>≤≥]) (.*)$/.exec(t)!; return (x: number, y: number) => cmp(ev(m[1]!, { x, y }), m[2]!, ev(m[3]!, { x, y })); };
/** Complexe « 3 - 2i », « -i », « 1 + i√3 ». */
const cpx = (s: string): [number, number] => { const t = clean(s).replace(/ /g, "").replace(/i√3/g, "j"); let re = 0, im = 0; for (const m of t.matchAll(/([+-]?)(\d*)([ij]?)/g)) { if (!m[0] || m[0] === "+" || m[0] === "-") continue; const v = (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1); if (m[3] === "i") im += v; else if (m[3] === "j") im += v * Math.sqrt(3); else re += v; } return [re, im]; };
const triples = (s: string) => [...clean(s).matchAll(/\((-?\d+), (-?\d+), (-?\d+)\)/g)].map((m) => [+m[1]!, +m[2]!, +m[3]!]);
const pairsOf = (s: string) => [...clean(s).matchAll(/\((-?\d+), (-?\d+)\)/g)].map((m) => [+m[1]!, +m[2]!] as [number, number]);

export const ORACLES_PROGRAMMES: Record<string, Oracle> = {
  "figures-planes": (i, d) => {
    if (d === 1) return each(i, (p, n) => shape(p) === n);
    if (d === 2) return each(i, (s, b) => { const m = /^An? (.+) is always an? (.+)\.$/.exec(s)!; return ((PARENTS[m[1]!.toLowerCase()] ?? []).includes(m[2]!) ? "True" : "False") === b; });
    const no = /neither/.test(i.statement), e = !no && /same length/.test(i.statement), p = !no && /are perpendicular/.test(i.statement);
    return only(i, (l) => l === (e && p ? "square" : e ? "rectangle" : p ? "rhombus" : "parallelogram"));
  },
  "fraction-rationnelle": (i, d) => {
    const f = i.statement.replace("F(x) = ", ""), [top, bot] = /^\((.+)\)\/\((.+)\)$/.exec(f)!.slice(1) as [string, string];
    if (d === 1) { for (let x = -60; x <= 60; x++) if (Math.abs(ev(bot, { x })) < 1e-9) return x; return NaN; }
    if (d === 2) { const t = num(i.question, /F\((-?\d+)\)/); return ev(top, { x: t }) / ev(bot, { x: t }); }
    return only(i, (l) => same(l, f));
  },
  frequences: (i, d) => {
    const v = i.figure.head.slice(1).map(Number), f = i.figure.rows[0].slice(1).map(Number), n = f.reduce((a: number, b: number) => a + b, 0), X = num(i.question, /value (\d+)/), k = v.indexOf(X);
    const cum = f.slice(0, k + 1).reduce((a: number, b: number) => a + b, 0);
    return d === 1 ? (100 * f[k]) / n : d === 2 ? cum : [n, (100 * cum) / n];
  },
  "droites-remarquables": (i, d) => {
    if (d === 1) return each(i, (s, n) => n === (/midpoint of the opposite/.test(s) ? "median" : /Perpendicular to a side/.test(s) ? "perpendicular bisector" : /perpendicular to the opposite/.test(s) ? "altitude" : /equal angles/.test(s) ? "angle bisector"
      : /medians/.test(s) ? "centroid" : /altitudes/.test(s) ? "orthocentre" : /perpendicular bisectors/.test(s) ? "circumcentre" : /angle bisectors/.test(s) ? "incentre" : "?"));
    const v = N(i.statement).at(-1)!;
    if (d === 2) return /What is MN/.test(i.question) ? v / 2 : 2 * v;
    return /AG/.test(i.question) ? (2 * v) / 3 : v / 3;
  },
  homothetie: (i) => {
    const m = /centre O\((-?\d+), (-?\d+)\) and scale factor (\S+)\. Point A\((-?\d+), (-?\d+)\)/.exec(clean(i.statement))!, [ox, oy, k, ax, ay] = m.slice(1).map((x) => ev(x)) as [number, number, number, number, number];
    return [ox + k * (ax - ox), oy + k * (ay - oy)];
  },
  reduction: (i) => { const k = num(i.statement, /k = (\S+?)\./), m = /is (\d+) (cm³|cm²|cm)\./.exec(i.statement)!; return +m[1]! * k ** (m[2] === "cm³" ? 3 : m[2] === "cm²" ? 2 : 1); },
  "positions-espace": (i, d) => {
    if (d < 3) return each(i, (l, b) => {
      const [a, c] = [...l.matchAll(/\((\w\w)\)/g)].map((m) => m[1]!) as [string, string], u = minus(P3[a[1]!]!, P3[a[0]!]!), v = minus(P3[c[1]!]!, P3[c[0]!]!), w = minus(P3[c[0]!]!, P3[a[0]!]!);
      const par = x3(u, v).every((x) => x === 0);
      return b === (par ? "parallel" : d3(x3(u, v), w) === 0 ? "intersecting" : "skew");
    });
    return each(i, (l, b) => {
      const m = /^\((\w\w)\) and plane (\w\w\w)$/.exec(l)!, [p, q] = [P3[m[1]![0]!]!, P3[m[1]![1]!]!], [A, B, C] = [...m[2]!].map((x) => P3[x]!) as [number[], number[], number[]], n = x3(minus(B, A), minus(C, A));
      return b === (d3(n, minus(q, p)) !== 0 ? "meets the plane" : d3(n, minus(p, A)) === 0 ? "lies in the plane" : "parallel to the plane");
    });
  },
  relevements: (i, d) => {
    if (d === 1) return (N(i.statement)[0]! + 180) % 360;
    if (d === 2) return each(i, (dir, b) => COMPASS[dir] === N(b)[0]);
    const [a, b] = N(i.statement) as [number, number]; const g = Math.abs(b - a); return Math.min(g, 360 - g);
  },
  "arc-secteur": (i, d) => { const [R, th] = N(i.statement) as [number, number], arc = (th / 360) * 2 * (22 / 7) * R; return d === 1 ? arc : d === 2 ? (th / 360) * (22 / 7) * R * R : arc + 2 * R; },
  "valeur-absolue": (i, d) => {
    if (d === 1) { const t = clean(i.statement).slice(1, -1).replace(/\((-?\d+)\)/g, "$1"); const m = /^(-?\d+) - (-?\d+)$/.exec(t)!; return Math.abs(+m[1]! - +m[2]!); }
    const m = /^\|x(?: ([+-]) (\d+))?\| (=|<|≤|>|≥) (\d+)$/.exec(clean(i.statement))!, a = m[1] ? (m[1] === "-" ? +m[2]! : -m[2]!) : 0, r = +m[4]!;
    if (d === 2) return new Set([a - r, a + r]);
    return only(i, (l) => GRID.every((x) => inSet(l, x) === cmp(Math.abs(x - a), m[3]!, r)));
  },
  regionnement: (i) => { const cons = clean(i.statement).replace(/^System: /, "").replace(/\.$/, "").split(" and ").map(lin2); return each(i, (p, b) => { const [x, y] = pairsOf(p)[0]!; return b === (cons.every((f) => f(x, y)) ? "solution" : "not a solution"); }); },
  "ecart-type": (i, d) => { const xs = clean(i.statement).split(": ")[1]!.replace(/\.$/, "").split(", ").map(Number), m = xs.reduce((a, b) => a + b, 0) / xs.length, v = xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length; return d === 1 ? v : d === 2 ? [m, v] : Math.sqrt(v); },
  parite: (i) => each(i, (f, b) => { const g = f.replace("f(x) = ", ""), pts = [0.7, 1.3, 2.9, 0.37], e = pts.every((x) => Math.abs(ev(g, { x }) - ev(g, { x: -x })) < 1e-9), o = pts.every((x) => Math.abs(ev(g, { x }) + ev(g, { x: -x })) < 1e-9); return b === (e ? "even" : o ? "odd" : "neither"); }),
  barycentre: (i) => { const ps = [...clean(i.statement).matchAll(/\((-?\d+), (-?\d+)\) with weight (-?\d+)/g)].map((m) => [+m[1]!, +m[2]!, +m[3]!]), S = ps.reduce((a, p) => a + p[2]!, 0); return [ps.reduce((a, p) => a + p[0]! * p[2]!, 0) / S, ps.reduce((a, p) => a + p[1]! * p[2]!, 0) / S]; },
  transformations: (i) => {
    const s = clean(i.statement), [A, ...rest] = pairsOf(s), [x, y] = A!; let m: RegExpExecArray | null;
    if ((m = /reflection in the line x = (-?\d+)/.exec(s))) return [2 * +m[1]! - x, y];
    if ((m = /reflection in the line y = (-?\d+)/.exec(s))) return [x, 2 * +m[1]! - y];
    if (/half turn/.test(s)) { const [a, b] = rest[0]!; return [2 * a - x, 2 * b - y]; }
    if (/translation/.test(s)) { const [a, b] = rest[0]!; return [x + a, y + b]; }
    const [a, b] = /about O /.test(s) ? [0, 0] : rest[0]!, t = /anticlockwise/.test(s) ? Math.PI / 2 : -Math.PI / 2;
    return [Math.round(a + Math.cos(t) * (x - a) - Math.sin(t) * (y - b)), Math.round(b + Math.sin(t) * (x - a) + Math.cos(t) * (y - b))];
  },
  "fonction-rationnelle": (i, d) => {
    const f = i.statement.replace("f(x) = ", ""), bot = /\/\((.+)\)$/.exec(f)![1]!, g = (x: number) => ev(f, { x });
    const vx = (() => { for (let k = -600; k <= 600; k++) if (Math.abs(ev(bot, { x: k / 6 })) < 1e-9) return k / 6; return NaN; })();
    if (d === 1) return vx;
    if (d === 2) return [vx, Math.round(g(1e7) * 1e4) / 1e4];
    return Math.round(g(1e7) - 1e7);
  },
  sphere: (i, d) => {
    const s = clean(i.statement);
    if (d === 3) { const R2 = +/= (\d+)\./.exec(s)![1]!, c = (/\(z ([+-]) (\d+)\)²/.exec(s)), cz = c ? (c[1] === "-" ? +c[2]! : -c[2]!) : 0, h = +/z = (-?\d+)\.$/.exec(s)![1]!; return Math.sqrt(R2 - (h - cz) ** 2); }
    const e = s.replace(/^Sphere S: /, ""), [l, rr] = e.split(" = ") as [string, string], F = (x: number, y: number, z: number) => ev(l, { x, y, z }) - ev(rr);
    const c = [0, 0, 0].map((_, k) => { const u = [0, 0, 0]; const v = [0, 0, 0]; u[k] = 1; v[k] = -1; return (F(v[0]!, v[1]!, v[2]!) - F(u[0]!, u[1]!, u[2]!)) / 4; });
    return [...c, Math.sqrt(-F(c[0]!, c[1]!, c[2]!))];
  },
  rentabilite: (i, d) => {
    const n = N(i.statement.replace(/FCFA/g, ""));
    if (d === 3) { const f = /B\(q\) = (.+)\.$/.exec(i.statement)![1]!; let best = 0, bq = 0; for (let x = 0; x <= 200; x++) { const v = ev(f, { q: x }); if (x === 0 || v > best) { best = v; bq = x; } } return [bq, best]; }
    const [a, F, p] = n as [number, number, number];
    return d === 1 ? (p - a) * N(i.question)[0]! - F : Math.ceil(F / (p - a));
  },
  tvi: (i, d) => {
    if (d === 3) { const f = /= (.+) is continuous/.exec(i.statement)![1]!; for (let n = -20; n < 20; n++) if (ev(f, { x: n }) < 0 && ev(f, { x: n + 1 }) > 0) return n; return NaN; }
    const ys = i.figure.rows[0].slice(1).map((t: string) => ev(t)), k = ev(/f\(x\) = (\S+) have/.exec(i.question)![1]!);
    let n = 0; for (let j = 0; j + 1 < ys.length; j++) if (Math.min(ys[j], ys[j + 1]) < k && k < Math.max(ys[j], ys[j + 1])) n++; return n;
  },
  "suite-limite": (i, d) => {
    if (d === 1) { const u = (n: number) => ev(clean(i.statement).replace("uₙ = ", "").replace(/ⁿ/g, "^n"), { n }), a = u(60), b = u(61); const lab = Math.abs(b) > 1e6 ? (b > 0 ? "+∞" : "-∞") : String(Math.round(b)); return only(i, (l) => clean(l) === lab); }
    if (d === 2) { const s = clean(i.statement), u0 = +/u₀ = (-?\d+)/.exec(s)![1]!, m = /uₙ₊₁ = (.+?)uₙ ([+-]) (\S+)\./.exec(s)!, a = ev(m[1]!.replace(/[()]/g, "") || "1"), b = (m[2] === "-" ? -1 : 1) * ev(m[3]!); let u = u0; for (let k = 0; k < 400; k++) u = a * u + b; return Math.round(u * 1e6) / 1e6; }
    return each(i, (t, bin) => { const f = clean(t).replace("uₙ = ", "").replace(/ⁿ/g, "^n"); let up = true, down = true; for (let n = 0; n < 15; n++) { const g = ev(f, { n: n + 1 }) - ev(f, { n }); if (g <= 0) up = false; if (g >= 0) down = false; } return bin === (up ? "increasing" : down ? "decreasing" : "?"); });
  },
  "racines-complexes": (i, d) => {
    const s = clean(i.statement);
    if (d === 3) { const n = "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(/z(.)/.exec(s)![1]!), A = N(s.split("=")[1]!)[0]!; return [n, Math.round(A ** (1 / n))]; }
    const m = /z² (?:([+-]) (\d*)z )?\+ (\d+) = 0/.exec(s)!, b = m[1] ? (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1) : 0, c = +m[3]!;
    if (d === 1) return b * b - 4 * c;
    const re = -b / 2, im = Math.sqrt(4 * c - b * b) / 2;
    return only(i, (l) => { const zs = l.split(", ").map(cpx); return zs.length === 2 && zs.every(([x, y]) => Math.abs(x - re) < 1e-9 && Math.abs(Math.abs(y) - im) < 1e-9) && zs[0]![1] !== zs[1]![1]; });
  },
  similitude: (i, d) => {
    const s = clean(i.statement).replace("z′ = ", ""), m = /^\(?(.*?)\)?z(?: ([+-]) (.+))?$/.exec(s)!, a = cpx(m[1]!), b0 = m[3] ? cpx(m[3]) : [0, 0], b = m[2] === "-" ? [-b0[0]!, -b0[1]!] : b0;
    if (d === 1) return Math.hypot(a[0], a[1]);
    if (d === 2) return Math.round((Math.atan2(a[1], a[0]) * 180) / Math.PI);
    const den = [1 - a[0], -a[1]], dd = den[0]! ** 2 + den[1]! ** 2; return [(b[0]! * den[0]! + b[1]! * den[1]!) / dd, (b[1]! * den[0]! - b[0]! * den[1]!) / dd];
  },
  "plans-3d": (i, d) => {
    const s = clean(i.statement);
    if (d === 1) { const eqn = /Plane P: (.+) = 0/.exec(s)![1]!; return each(i, (p, bin) => { const [x, y, z] = triples(p)[0]!; return bin === (Math.abs(ev(eqn, { x: x!, y: y!, z: z! })) < 1e-9 ? "in P" : "not in P"); }); }
    if (d === 2) { const [A, n] = triples(s) as [number[], number[]]; return -(A[0]! * n[0]! + A[1]! * n[1]! + A[2]! * n[2]!); }
    const eqn = /Plane P: (.+) = 0\./.exec(s)![1]!, [M] = triples(s), f = (x: number, y: number, z: number) => ev(eqn, { x, y, z }), o = f(0, 0, 0), n = [f(1, 0, 0) - o, f(0, 1, 0) - o, f(0, 0, 1) - o];
    return Math.abs(f(M![0]!, M![1]!, M![2]!)) / Math.hypot(n[0]!, n[1]!, n[2]!);
  },
  bezout: (i, d) => {
    if (d === 1) return each(i, (p, b) => { const [x, y] = N(p) as [number, number]; const g = (u: number, v: number): number => (v ? g(v, u % v) : u); return b === (g(x, y) === 1 ? "coprime" : "not coprime"); });
    const [a, b] = N(i.statement) as [number, number];
    if (d === 2) { const u = N(i.question)[0]!; return (1 - a * u) / b; }
    return only(i, (l) => { const m = /x = (-?\d+) ([+-]) (\d+)k, y = (-?\d+) ([+-]) (\d+)k/.exec(clean(l))!; const X = (k: number) => +m[1]! + (m[2] === "-" ? -1 : 1) * +m[3]! * k, Y = (k: number) => +m[4]! + (m[5] === "-" ? -1 : 1) * +m[6]! * k; return [-2, -1, 0, 1, 2].every((k) => a * X(k) + b * Y(k) === 1) && +m[3]! === b && +m[6]! === a; });
  },
  "noyau-image": (i, d) => {
    const s = clean(i.statement), [p1, p2] = /\((.+), (.+)\)$/.exec(s.replace("f(x, y) = ", ""))!.slice(1) as [string, string], f = (x: number, y: number) => [ev(p1, { x, y }), ev(p2, { x, y })];
    if (d === 1) { const [u, v] = N(i.question) as [number, number]; return f(u, v); }
    if (d === 2) return each(i, (l, b) => { const [x, y] = pairsOf(l)[0]!; const w = f(x, y); return b === (w[0] === 0 && w[1] === 0 ? "in the kernel" : "not in the kernel"); });
    const [a, c] = f(1, 0) as [number, number], [b, e] = f(0, 1) as [number, number], rk = a * e - b * c !== 0 ? 2 : 1; return [2 - rk, rk];
  },
  graphes: (i, d) => {
    const s = clean(i.statement), V = /vertices (.+?) and edges/.exec(s)![1]!.split(", "), E = /edges (.+)\.$/.exec(s)![1]!.split(", "), deg = (v: string) => E.filter((e) => e.includes(v)).length;
    if (d === 1) { const v = /vertex (\w)/.exec(i.question)![1]!; return [deg(v), V.reduce((a, x) => a + deg(x), 0)]; }
    if (d === 2) { const odd = V.filter((v) => deg(v) % 2).length; return only(i, (l) => l === (odd === 0 ? "an Euler circuit" : odd === 2 ? "an Euler trail, but no circuit" : "neither an Euler trail nor an Euler circuit")); }
    const [x, y] = /from (\w) to (\w)/.exec(i.question)!.slice(1) as [string, string], M = V.map((p) => V.map((q) => (E.some((e) => e.includes(p) && e.includes(q) && p !== q) ? 1 : 0)));
    const ix = V.indexOf(x), iy = V.indexOf(y); return M[ix]!.reduce((a: number, _, k) => a + M[ix]![k]! * M[k]![iy]!, 0);
  },
  "methodes-numeriques": (i, d) => {
    if (d === 1) { const [K, a, b] = /x² - (\d+) has a root in \[(\d+), (\d+)\]/.exec(clean(i.statement))!.slice(1).map(Number) as [number, number, number]; const m = (a + b) / 2, f = (x: number) => x * x - K; return only(i, (l) => { const [u, v] = N(l) as [number, number]; return eq(u, f(a) * f(m) < 0 ? a : m) && eq(v, f(a) * f(m) < 0 ? m : b); }); }
    if (d === 2) { const [K, x0] = /x² - (\d+) = 0.*x₀ = (\d+)/.exec(clean(i.statement))!.slice(1).map(Number) as [number, number]; return x0 - (x0 * x0 - K) / (2 * x0); }
    const [a, b, x0] = /= (\d+) \+ (\d+)\/xₙ, with x₀ = (\d+)/.exec(clean(i.statement))!.slice(1).map(Number) as [number, number, number]; let x = x0!; for (let k = 0; k < 2; k++) x = a! + b! / x; return x;
  },
  "plan-incline": (i, d) => {
    const st = clean(i.statement), m = num(st, /A (\d+) kg/), s = ev(/sin α = ([\d/]+)/.exec(st)![1]!), co = ev(/cos α = ([\d/]+)/.exec(st)![1]!), g = 10;
    if (d === 1) return g * s;
    if (d === 2) return m * g * co;
    const mu = ev(/μ = ([\d/]+)/.exec(st)![1]!); return g * (s - mu * co);
  },
  projectile: (i, d) => {
    const st = clean(i.statement), u = num(st, /at (\d+) m\/s/), s = ev(/sin α = ([\d/]+)/.exec(st)![1]!), co = ev(/cos α = ([\d/]+)/.exec(st)![1]!), uy = u * s, ux = u * co, T = (2 * uy) / 10;
    return d === 1 ? T : d === 2 ? (uy * uy) / 20 : ux * T;
  },
  "travail-energie": (i, d) => {
    const st = clean(i.statement);
    if (d === 1) { const [m, v] = N(st) as [number, number]; return (m * v * v) / 2; }
    if (d === 2) { const F = num(st, /force of (\d+) N/), D = num(st, /crate (\d+) m/), c = ev(/cos θ = ([\d/]+)/.exec(st)![1]!); return F * D * c; }
    return num(st, /resistance of (\d+) N/) * num(st, /constant (\d+) m\/s/);
  },
  "loi-normale": (i, d) => {
    const st = clean(i.statement);
    if (d === 1) { const [mu, s] = N(st) as [number, number]; const x = N(i.question).at(-1)!; return (x - mu) / s; }
    const p = num(st, /= (0\.\d+)/);
    return d === 2 ? 1 - p : 2 * p - 1;
  },
  logique: (i, d) => {
    if (d === 1) { const P = /P is true/.test(i.statement), Q = /Q is true/.test(i.statement); const f: Record<string, boolean> = { "P ∧ Q": P && Q, "P ∨ Q": P || Q, "P ⇒ Q": !P || Q, "¬P": !P, "¬Q ∨ P": !Q || P, "P ⇔ Q": P === Q }; return each(i, (l, b) => (b === "true") === f[l]); }
    if (d === 2) {
      const S = /"(.+)"/.exec(i.statement)![1]!, flip: Record<string, string> = { ">": "≤", "≤": ">", "<": "≥", "≥": "<", "=": "≠", "≠": "=" };
      let n = S.replace(/[<>≤≥=≠]/g, (o) => flip[o]!).replace(/ and | or /g, (w) => (w === " and " ? " or " : " and "));
      n = n.replace(/^For every real x, /, "There is a real x with ").replace(/^There is a whole number n with /, "For every whole number n, ");
      if (n === S) n = "?"; return only(i, (l) => l === n);
    }
    const pairs = [...i.statement.matchAll(/\((\d), (\d)\)/g)].map((m) => [+m[1]!, +m[2]!] as const), has = (x: number, y: number) => pairs.some((p) => p[0] === x && p[1] === y), E = [1, 2, 3];
    const P: Record<string, boolean> = { reflexive: E.every((x) => has(x, x)), symmetric: pairs.every(([x, y]) => has(y, x)), transitive: pairs.every(([x, y]) => pairs.every(([u, v]) => u !== y || has(x, v))) };
    return each(i, (l, b) => (b === "holds") === P[l]);
  },
  poisson: (i, d) => {
    const st = clean(i.statement), fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
    if (d === 1) { const L = num(st, /λ = (\d+)/), k = N(i.question)[0]!; return only(i, (l) => clean(l) === `e^(-${L}) × ${L ** k}/${fact(k)}`); }
    if (d === 2) { const L = num(st, /λ = (\d+(?:\.\d+)?)/); return [L, L]; }
    if (/Po\(/.test(st)) { const [a, b] = [...st.matchAll(/Po\((\d+)\)/g)].map((m) => +m[1]!) as [number, number]; return a + b; }
    const [n, p] = /B\((\d+), (\d+(?:\.\d+)?)\)/.exec(st)!.slice(1).map(Number) as [number, number]; return n * p;
  },
  "intervalle-confiance": (i, d) => {
    const st = clean(i.statement), sig = num(st, /σ = (\d+)/), n = num(st, /size (\d+)/), se = sig / Math.sqrt(n);
    if (d === 1) return se;
    if (d === 2) { const m = num(st, /mean (\d+)/); return [m - 1.96 * se, m + 1.96 * se]; }
    const mu = num(st, /μ = (\d+)/), xbar = num(st, /has mean (-?\d+(?:\.\d+)?)/), z = (xbar - mu) / se; return only(i, (l) => (Math.abs(z) > 1.96 + 1e-9 ? /^Reject/ : /^Do not reject/).test(l));
  },
  moments: (i, d) => {
    const st = clean(i.statement);
    if (d === 1) return num(st, /force of (\d+) N/) * num(st, /spanner, (\d+(?:\.\d+)?) m/);
    if (d === 2) { const L = num(st, /AB, (\d+) m/), W = num(st, /weight (\d+) N/), P = num(st, /load of (\d+) N/), x = num(st, /N sits (\d+) m/), RB = (W * L / 2 + P * x) / L; return [W + P - RB, RB]; }
    const ms = [...st.matchAll(/(\d+) kg/g)].map((m) => +m[1]!), xs = [...st.matchAll(/(\d+) cm/g)].map((m) => +m[1]!); return ms.reduce((a, m, k) => a + m * xs[k]!, 0) / ms.reduce((a, b) => a + b, 0);
  },
  "coordonnees-polaires": (i, d) => {
    const st = clean(i.statement);
    if (d === 1) { const [x, y] = N(st) as [number, number]; return Math.hypot(x, y); }
    if (d === 2) { const R = num(st, /r = (\d+)/), t = (num(st, /θ = (\d+)/) * Math.PI) / 180; return [R * Math.cos(t), R * Math.sin(t)]; }
    const e = ev(/\(1 \+ \(?([\d/]*)\)?cos/.exec(st)![1]! || "1"); return only(i, (l) => l === (e < 1 ? "an ellipse" : e === 1 ? "a parabola" : "a hyperbola"));
  },
  mhs: (i, d) => {
    const st = clean(i.statement), a = num(st, /amplitude (\d+) cm/), w = num(st, /ω = (\d+)/);
    if (d === 1) return a * w;
    if (d === 2) return a * w * w;
    const x = N(i.question)[0]!; return w * Math.sqrt(a * a - x * x);
  },
  escompte: (i, d) => {
    const st = clean(i.statement);
    if (d < 3) { const V = num(st, /for (\d+) FCFA/), n = num(st, /discounted (\d+) days/), t = num(st, /at (\d+)% a year/), E = (V * t * n) / 36000; return d === 1 ? E : V - E; }
    const C = num(st, /^(\d+) FCFA/), t = num(st, /at (\d+)% a year/), m = num(st, /for (\d+) months/); return C * (1 + (t * m) / 1200);
  },
  emprunt: (i, d) => {
    const st = clean(i.statement), C = num(st, /loan of (\d+) FCFA/), r = num(st, /at (\d+)%/) / 100, a = num(st, /payments of (\d+) FCFA/), I = C * r;
    return d === 1 ? I : d === 2 ? a - I : C - (a - I);
  },
  douane: (i, d) => {
    const st = clean(i.statement);
    if (d === 1) { if (/€/.test(st)) return num(st, /€(\d+)/) * 655.957; return num(st, /FOB value (\d+)/) + num(st, /freight (\d+)/) + num(st, /insurance (\d+)/); }
    const caf = num(st, /CIF value (\d+)/), t = num(st, /duty (\d+)%/) / 100;
    return d === 2 ? caf * t : caf * (1 + t) * 0.1925;
  },
  "doses-soins": (i, d) => {
    const st = clean(i.statement);
    if (d === 1) return num(st, /is (\d+) mg per kg/) * num(st, /weighing (\d+) kg/);
    if (d === 2) return num(st, /\. (\d+(?:\.\d+)?) mg must/) / num(st, /holds (\d+) mg/);
    return (num(st, /^(\d+) mL/) * 20) / (num(st, /over (\d+) h/) * 60);
  },
};
