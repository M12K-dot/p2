/**
 * Réponses aux plateaux de manipulation, trouvées sans le moteur : on cherche
 * sur la grille, en nombres flottants, des poignées qui donnent la bonne
 * courbe. Si aucune n'existe, le jeu serait impossible à gagner : on le dit.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const rat = (s: string) => { const [n, d] = s.split("/"); return Number(n) / Number(d ?? 1); };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
type P = { x: number; y: number };

/** Courbe donnée par deux poignées : [c0, c1, c2], ou null. */
export function curveFrom(family: "line" | "parabola", p: P, q: P): [number, number, number] | null {
  if (p.x === q.x) return null;
  if (family === "line") { const m = (q.y - p.y) / (q.x - p.x); return [p.y - m * p.x, m, 0]; }
  if (q.y === p.y) return null;
  const a = (q.y - p.y) / (q.x - p.x) ** 2;
  return [a * p.x * p.x + p.y, -2 * a * p.x, a];
}
const at = (c: number[], x: number) => c[0]! + c[1]! * x + c[2]! * x * x;
const fits = (s: Any, c: [number, number, number]) => s.target.kind === "equals"
  ? s.target.coeffs.every((t: string, i: number) => near(rat(t), c[i]!))
  : s.target.points.every((p: Any) => near(at(c, rat(p.x)), rat(p.y)));

function solveCurve(s: Any): [P, P] | null {
  const g = s.grid, pts: P[] = [];
  for (let x = g.xmin; x <= g.xmax; x++) for (let y = g.ymin; y <= g.ymax; y++) pts.push({ x, y });
  const firsts = s.lockFirst ? [s.start[0]] : pts;
  for (const p of firsts) for (const q of pts) { const c = curveFrom(s.family, p, q); if (c && fits(s, c)) return [p, q]; }
  return null;
}
const handles = (h: [P, P]) => `${h[0].x};${h[0].y}|${h[1].x};${h[1].y}`;
const wire = (parts: Any[]) => (parts.length ? parts.map((p) => `${p.loClosed ? "[" : "]"}${p.lo};${p.hi}${p.hiClosed ? "]" : "["}`).join("U") : "∅");
/** Une unité plus loin, écrite comme le plateau l'écrit : « 17/2 » donne « 19/2 ». */
const shift = (b: string) => { if (b.endsWith("inf")) return b; const [n, d] = b.split("/").map(Number); return d ? `${n! + d}/${d}` : String(n! + 1); };

export function idealBoard(s: Any): string {
  if (isPlusType(s.type)) return idealPlus(s);
  switch (s.type) {
    case "CURVE": { const h = solveCurve(s); if (!h) throw new Error("courbe impossible à tracer sur la grille"); return handles(h); }
    case "INTERVAL": return wire(s.expected);
    case "ANGLES": return [...s.expected].join(",");
    case "BARS": return s.expected.join(",");
  }
  throw new Error(s.type);
}
export function wrongBoard(s: Any): string {
  if (isPlusType(s.type)) return wrongPlus(s);
  switch (s.type) {
    case "CURVE": { const [p, q] = solveCurve(s)!; const d = q.y + 1 <= s.grid.ymax && p.y + 1 <= s.grid.ymax ? 1 : -1; return s.lockFirst ? handles([p, { x: q.x, y: q.y + (q.y + 1 <= s.grid.ymax ? 1 : -1) }]) : handles([{ x: p.x, y: p.y + d }, { x: q.x, y: q.y + d }]); }
    case "INTERVAL": return s.expected.length === 0 ? "[0;1]" : s.expected.every((p: Any) => p.lo === "-inf" && p.hi === "+inf") ? "]-inf;0[" : wire(s.expected.map((p: Any) => ({ ...p, lo: shift(p.lo), hi: shift(p.hi) })));
    case "ANGLES": return s.expected.map((d: number) => (d + s.step) % 360).join(",");
    case "BARS": { const i = s.given.indexOf(false), v = [...s.expected]; v[i] = v[i] + s.step <= s.max ? v[i] + s.step : v[i] - s.step; return v.join(","); }
  }
  throw new Error(s.type);
}
/** Valeur à comparer à l'oracle. */
export function valueBoard(s: Any): Any {
  if (isPlusType(s.type)) return [idealPlus(s)];
  switch (s.type) {
    case "CURVE": return s.target.kind === "equals" ? s.target.coeffs.map(rat) : s.target.points.flatMap((p: Any) => [rat(p.x), rat(p.y)]);
    case "INTERVAL": return s.expected.flatMap((p: Any) => [p.lo === "-inf" ? -1e9 : rat(p.lo), p.loClosed ? 1 : 0, p.hi === "+inf" ? 1e9 : rat(p.hi), p.hiClosed ? 1 : 0]);
    case "ANGLES": return [...s.expected].sort((a: number, b: number) => a - b);
    case "BARS": return s.expected;
  }
  throw new Error(s.type);
}
/** Appartenance à l'ensemble attendu d'un plateau INTERVAL. */
export function memberOf(s: Any): (x: number) => boolean {
  return (x: number) => s.expected.some((p: Any) => (p.lo === "-inf" || (p.loClosed ? x >= rat(p.lo) - 1e-12 : x > rat(p.lo) + 1e-12)) && (p.hi === "+inf" || (p.hiClosed ? x <= rat(p.hi) + 1e-12 : x < rat(p.hi) - 1e-12)));
}
export const isBoardType = (t: string) => ["CURVE", "INTERVAL", "ANGLES", "BARS"].includes(t) || isPlusType(t);

// ───────── plateaux où l'on cherche ─────────
/*
 * Mêmes règles : tout est refait en nombres flottants, sans le moteur. Les
 * points libres sont cherchés sur toute la grille, avec des distances et des
 * angles recalculés ici ; les aires sont intégrées pas à pas.
 */
const EPS = 1e-6, close = (a: number, b: number) => Math.abs(a - b) < EPS;
type Pts = Record<string, P>;
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const shoelace = (ps: P[]) => Math.abs(ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]!; return s + (p.x * q.y - q.x * p.y); }, 0)) / 2;
const angleAt = (a: P, b: P, c: P) => { const t = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(c.y - a.y, c.x - a.x); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); };
/** La figure respecte-t-elle la contrainte ? Géométrie refaite avec des longueurs et des angles. */
export function shapeHolds(r: Any, at: Pts): boolean {
  const p = (n: string) => at[n]!;
  switch (r.k) {
    case "at": return close(p(r.p).x, r.x) && close(p(r.p).y, r.y);
    case "right": return dist(p(r.at), p(r.b)) > EPS && dist(p(r.at), p(r.c)) > EPS && close(angleAt(p(r.at), p(r.b), p(r.c)), Math.PI / 2);
    case "iso": return close(dist(p(r.at), p(r.b)), dist(p(r.at), p(r.c))) && shoelace([p(r.at), p(r.b), p(r.c)]) > EPS;
    case "area": return close(shoelace(r.of.map(p)), rat(r.value));
    case "para": { const [A, B, C, D] = r.of.map(p); return close((A.x + C.x) / 2, (B.x + D.x) / 2) && close((A.y + C.y) / 2, (B.y + D.y) / 2) && shoelace([A, B, C]) > EPS; }
    case "line": return shoelace([p(r.p), p(r.a), p(r.b)]) < EPS;
    case "dist": return close(dist(p(r.a), p(r.b)) ** 2, r.d2);
    case "dot": return dist(p(r.at), p(r.c)) > EPS && Math.abs(dist(p(r.at), p(r.b)) * dist(p(r.at), p(r.c)) * Math.cos(angleAt(p(r.at), p(r.b), p(r.c))) - r.value) < 1e-6;
  }
  throw new Error(r.k);
}
const freeNames = (s: Any): string[] => s.points.filter((p: Any) => p.free).map((p: Any) => p.name);
export const shapeAt = (s: Any, free: P[]): Pts => { let k = 0; return Object.fromEntries(s.points.map((p: Any) => [p.name, p.free ? free[k++]! : { x: p.x, y: p.y }])); };
export const shapeOk = (s: Any, free: P[]) => s.rules.every((r: Any) => shapeHolds(r, shapeAt(s, free)));
const lattice = (g: Any): P[] => { const out: P[] = []; for (let x = g.xmin; x <= g.xmax; x++) for (let y = g.ymin; y <= g.ymax; y++) out.push({ x, y }); return out; };
/** Toutes les figures justes (jusqu'à `cap`), trouvées en essayant les points de la grille. */
export function shapeAnswers(s: Any, cap = 400): P[][] {
  const g = lattice(s.grid), n = freeNames(s).length, out: P[][] = [];
  if (n === 1) { for (const p of g) if (shapeOk(s, [p])) out.push([p]); return out; }
  const uniq = s.rules.filter((r: Any) => r.k === "at");
  if (uniq.length === n) return [freeNames(s).map((m) => { const r = uniq.find((u: Any) => u.p === m); return { x: r.x, y: r.y }; })];
  for (const p of g) for (const q of g) { if (shapeOk(s, [p, q])) out.push([p, q]); if (out.length >= cap) return out; }
  return out;
}
const wirePts = (ps: P[]) => ps.map((p) => `${p.x};${p.y}`).join("|");
/** Valeur d'une courbe tracée (polynôme ou ligne brisée). */
export function curveAt(c: Any, x: number): number {
  if (c.coeffs) return c.coeffs.reduce((s: number, k: string, i: number) => s + rat(k) * x ** i, 0);
  for (let i = 1; i < c.path.length; i++) { const a = c.path[i - 1], b = c.path[i]; if (x >= a.x && x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x); }
  return NaN;
}
/** Aire par la méthode de Simpson, demi-unité par demi-unité (les cassures d'une ligne brisée tombent sur des entiers). */
export function areaOf(c: Any, a: number, b: number): number { let s = 0; for (let x = a; x < b - EPS; x += 0.5) s += (curveAt(c, x) + 4 * curveAt(c, x + 0.25) + curveAt(c, x + 0.5)) / 12; return s; }
const notches = (s: Any) => { const out: number[] = []; for (let k = s.grid.xmin * s.ticks; k <= s.grid.xmax * s.ticks; k++) out.push(k / s.ticks); return out; };
const wireX = (x: number) => (Number.isInteger(x) ? String(x) : `${Math.round(x * 2)}/2`);
/** Repères justes, cherchés cran par cran. */
export function spotsFound(s: Any): number[] {
  const f = (x: number) => curveAt(s.curve, x), slope = (x: number) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;
  return notches(s).filter((x) => { const y = f(x); if (Number.isNaN(y)) return false; return s.ask === "level" ? close(y, s.level) : s.ask === "meet" ? close(y, curveAt(s.other, x)) : Math.abs(slope(x)) < 1e-4; });
}
/** Bornes justes pour une aire donnée. */
export function areaFound(s: Any): [number, number][] {
  const xs = notches(s).filter((x) => !Number.isNaN(curveAt(s.curve, x))), out: [number, number][] = [];
  if (s.target.k === "bounds") return [[rat(s.target.a), rat(s.target.b)]];
  for (const a of s.lock ? [rat(s.start[0])] : xs) for (const b of xs) if (b > a && Math.abs(areaOf(s.curve, a, b) - rat(s.target.v)) < 1e-3) out.push([a, b]);
  return out;
}
/** Signes du point test, pour chaque droite. */
const sideOf = (l: Any, p: P) => (l.a * p.x + l.b * p.y > l.c ? "+" : "-");
export function regionFound(s: Any): string | null {
  for (let x = s.grid.xmin + 0.31; x < s.grid.xmax; x += 0.37) for (let y = s.grid.ymin + 0.29; y < s.grid.ymax; y += 0.41) if (s.lines.every((l: Any) => (l.rel === "≤" ? l.a * x + l.b * y < l.c : l.a * x + l.b * y > l.c))) return s.lines.map((l: Any) => sideOf(l, { x, y })).join("");
  return null;
}
const isPrime = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) }, (_, i) => i + 1).every((k) => k === 1 || n % k !== 0);
/** L'affirmation tient-elle pour cet essai ? null : l'essai ne respecte pas l'hypothèse. */
export function claimHolds(c: Any, xs: number[]): boolean | null {
  const [a = 0, b = 0] = xs, v = (p: number[]) => p.reduce((s, k, i) => s + k * a ** i, 0);
  switch (c.kind) {
    case "poly": { const l = v(c.l), r = v(c.r); return ({ "=": l === r, "<": l < r, "≤": l <= r, ">": l > r, "≥": l >= r } as Any)[c.rel]; }
    case "div": return a !== 0 && c.by.every((d: number) => Number.isInteger(a / d)) ? Number.isInteger(a / c.then) : null;
    case "multiple": return a < 0 ? null : Number.isInteger(v(c.p) / c.by);
    case "prime": return a < 0 ? null : isPrime(v(c.p));
  }
  switch (c.rule) {
    case "sqrt-sum": return a < 0 || b < 0 ? null : close(Math.sqrt(a + b), Math.sqrt(a) + Math.sqrt(b));
    case "square-sum": return (a + b) ** 2 === a ** 2 + b ** 2;
    case "square-product": return (a * b) ** 2 === a ** 2 * b ** 2;
    case "abs-sum": return Math.abs(a + b) === Math.abs(a) + Math.abs(b);
    case "abs-product": return Math.abs(a * b) === Math.abs(a) * Math.abs(b);
    case "square-order": return a < b ? a ** 2 < b ** 2 : null;
    case "inverse-order": return a < b && a !== 0 && b !== 0 ? 1 / a > 1 / b : null;
  }
  throw new Error(c.kind);
}
export function counterExamples(s: Any): number[][] {
  const xs = Array.from({ length: s.max - s.min + 1 }, (_, i) => s.min + i), all = s.start.length === 2 ? xs.flatMap((a) => xs.map((b) => [a, b])) : xs.map((a) => [a]);
  return all.filter((x) => claimHolds(s.claim, x) === false);
}
const PLUS = ["SHAPE", "SPOTS", "SIGNS", "REGION", "AREA", "TREE", "WITNESS"];
export const isPlusType = (t: string) => PLUS.includes(t);
export function idealPlus(s: Any): string {
  switch (s.type) {
    case "SHAPE": { const a = shapeAnswers(s, 1); if (!a.length) throw new Error("figure impossible"); return wirePts(a[0]!); }
    case "SPOTS": { const xs = spotsFound(s); return xs.length ? xs.map(wireX).join(",") : "∅"; }
    case "SIGNS": return s.rows.map((r: Any) => r.cells.join("")).join("/");
    case "REGION": { const r = regionFound(s); if (!r) throw new Error("région vide"); return r; }
    case "AREA": { const [a, b] = areaFound(s)[0]!; return `${wireX(a)};${wireX(b)}`; }
    case "TREE": return s.probs.join(",");
    case "WITNESS": { const c = counterExamples(s); return c.length ? c[c.length - 1]!.join(";") : "vrai"; }
  }
  throw new Error(s.type);
}
export function wrongPlus(s: Any): string {
  switch (s.type) {
    case "SHAPE": { const n = freeNames(s).length, start = s.points.filter((p: Any) => p.free); if (!shapeOk(s, start)) return wirePts(start); throw new Error(`départ déjà juste (${n})`); }
    case "SPOTS": { const xs = spotsFound(s), bad = notches(s).find((x) => !xs.includes(x) && !Number.isNaN(curveAt(s.curve, x)))!; return wireX(bad); }
    case "SIGNS": { const rows = s.rows.map((r: Any) => [...r.cells]); for (const [i, r] of s.rows.entries()) { const k = r.given.indexOf(false); if (k >= 0) { rows[i][k] = ({ "+": "-", "-": "+", "0": "!", "!": "0", "|": "0", u: "d", d: "u" } as Any)[r.cells[k]]; break; } } return rows.map((r: string[]) => r.join("")).join("/"); }
    case "REGION": { const r = regionFound(s)!; return (r[0] === "+" ? "-" : "+") + r.slice(1); }
    case "AREA": { const [a, b] = areaFound(s)[0]!, m = notches(s).find((x) => x > a && x !== b && !Number.isNaN(curveAt(s.curve, x)))!; return `${wireX(a)};${wireX(m)}`; }
    case "TREE": { const i = s.given.indexOf(false), v = [...s.probs]; v[i] = s.tiles.find((t: string) => rat(t) !== rat(s.probs[i])); return v.join(","); }
    case "WITNESS": return s.truth ? String(s.start.join(";")) : "vrai";
  }
  throw new Error(s.type);
}
