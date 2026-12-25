/** Les nouvelles méthodes en étapes : le résultat final est recalculé à partir de l'énoncé. */
import { describe, expect, it } from "vitest";
import { arcadeKey, generate, type BaseName } from "../src";
import { N, clean, eq, ev, same } from "./arcade-oracle";

const lines = (name: string, seed: number, d: 1 | 2 | 3) => {
  const i = generate(arcadeKey(name as BaseName, "en"), seed, d);
  if (i.spec.type !== "ORDER") throw new Error(name);
  const at = new Map(i.spec.items.map((x) => [x.id, x.label]));
  return { goal: clean(i.statement), seq: i.spec.expected.map((id) => clean(at.get(id)!)) };
};
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
const D = [1, 2, 3] as const;
const cmp = (l: number, R: string, r: number) => (R === "<" ? l < r - 1e-9 : R === "≤" ? l <= r + 1e-9 : R === ">" ? l > r + 1e-9 : l >= r - 1e-9);

describe("méthodes en étapes ajoutées", () => {
  it("factoriser : la forme factorisée vaut l'expression de départ", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-factoriser", s, d); expect(same(seq.at(-1)!, /factorise (.+)\.$/.exec(goal)![1]!), goal).toBe(true); } });
  it("équation produit : les deux solutions annulent le produit", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-equation-produit", s, d), f = /solve (.+) = 0\.$/.exec(goal)![1]!; for (const x of seq.at(-1)!.split(" or ").map((t) => ev(t.replace("x = ", "")))) expect(eq(ev(f, { x }), 0), goal).toBe(true); } });
  it("inéquation : même ensemble de solutions au départ et à l'arrivée", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-inequation", s, d), m = /solve (.+) ([<>≤≥]) (.+)\.$/.exec(goal)!, f = /^x ([<>≤≥]) (\S+)$/.exec(seq.at(-1)!)!; for (let k = -100; k <= 100; k++) { const x = k / 7; expect(cmp(ev(m[1]!, { x }), m[2]!, ev(m[3]!, { x })), `${goal} x=${x}`).toBe(cmp(x, f[1]!, +f[2]!)); } } });
  it("dériver : la dérivée annoncée est la vraie", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-derivee-poly", s, d), f = /f\(x\) = (.+)\.$/.exec(goal)![1]!, g = seq.at(-1)!.replace("f′(x) = ", ""); for (const x of [-1.3, 0.4, 2.2]) expect(Math.abs((ev(f, { x: x + 1e-5 }) - ev(f, { x: x - 1e-5 })) / 2e-5 - ev(g, { x })) < 1e-4, goal).toBe(true); } });
  it("tangente : même pente et passe par le point", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-tangente", s, d), f = /f\(x\) = (.+) at x = (\S+)\.$/.exec(goal)!, a = ev(f[2]!), t = seq.at(-1)!.replace("y = ", ""), F = (x: number) => ev(f[1]!, { x }); expect(eq(ev(t, { x: a }), F(a)), goal).toBe(true); expect(Math.abs(ev(t, { x: a + 1 }) - ev(t, { x: a }) - (F(a + 1e-5) - F(a - 1e-5)) / 2e-5) < 1e-4, goal).toBe(true); } });
  it("suites : le terme demandé est juste", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-suite-terme", s, d), n = N(goal), u = N(seq.at(-1)!).at(-1)!; const idx = "₀₁₂₃₄₅₆₇₈₉"; const k = Number([.../for u([₀-₉]+)\./.exec(goal)![1]!].map((x) => idx.indexOf(x)).join("")); expect(u, goal).toBe(/arithmetic/.test(goal) ? n[0]! + k * n[1]! : n[0]! * n[1]! ** k); } });
  it("moyenne et médiane", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-stats", s, d), xs = N(goal.split(/of /)[1]!).sort((a, b) => a - b), v = N(seq.at(-1)!).at(-1)!; expect(v, goal).toBe(/mean/.test(goal) ? xs.reduce((a, b) => a + b, 0) / xs.length : xs[2]!); } });
  it("équation de droite : passe par A et B", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-droite-lecture", s, d), [x1, y1, x2, y2] = N(goal) as [number, number, number, number], t = seq.at(-1)!.replace("y = ", ""); expect(eq(ev(t, { x: x1 }), y1) && eq(ev(t, { x: x2 }), y2), goal).toBe(true); } });
  it("équations différentielles : la solution vérifie l'équation et la condition", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-equa-diff", s, d), m = /solve y′ = (.+) with y\(0\) = (\S+)\.$/.exec(goal)!, y = seq.at(-1)!.replace("y = ", "").replace(/eˣ/g, "e^(x)"), Y = (x: number) => ev(y, { x }); expect(eq(Y(0), ev(m[2]!)), goal).toBe(true); for (const x of [-0.7, 0.3, 1.1]) expect(Math.abs((Y(x + 1e-6) - Y(x - 1e-6)) / 2e-6 - ev(m[1]!, { y: Y(x) })) < 1e-3 * Math.max(1, Math.abs(Y(x))), goal).toBe(true); } });
  it("distance et milieu", () => { for (const d of D) for (const s of SEEDS) { const { goal, seq } = lines("etapes-distance-milieu", s, d), [x1, y1, x2, y2] = N(goal) as [number, number, number, number], v = N(seq.at(-1)!); if (/midpoint/.test(goal)) expect([v[0], v[1]], goal).toEqual([(x1 + x2) / 2, (y1 + y2) / 2].map((x) => x)); else expect(v.at(-1), goal).toBe(Math.hypot(x2 - x1, y2 - y1)); } });
  it("intérêts et règle de trois : valeur finale", () => { for (const d of D) for (const s of SEEDS) { const p = lines("etapes-proportion", s, d), [a, T, b] = N(p.goal) as [number, number, number]; expect(N(p.seq.at(-1)!)[0], p.goal).toBe((T / a) * b); const i = lines("etapes-interets", s, d), [C, t] = N(i.goal) as [number, number]; expect(N(i.seq.at(-1)!)[0], i.goal).toBeCloseTo(C * (1 + t / 100) ** (/2 years/.test(i.goal) ? 2 : 1), 6); } });
});
