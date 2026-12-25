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
const shift = (b: string) => (b.endsWith("inf") ? b : String(rat(b) + 1));

export function idealBoard(s: Any): string {
  switch (s.type) {
    case "CURVE": { const h = solveCurve(s); if (!h) throw new Error("courbe impossible à tracer sur la grille"); return handles(h); }
    case "INTERVAL": return wire(s.expected);
    case "ANGLES": return [...s.expected].join(",");
    case "BARS": return s.expected.join(",");
  }
  throw new Error(s.type);
}
export function wrongBoard(s: Any): string {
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
export const isBoardType = (t: string) => ["CURVE", "INTERVAL", "ANGLES", "BARS"].includes(t);
