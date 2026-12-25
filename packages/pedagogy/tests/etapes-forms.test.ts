/** Les rédactions ajoutées aux méthodes en étapes arrivent au bon résultat (calcul indépendant). */
import { describe, expect, it } from "vitest";
import { ETAPE_FORMS } from "../src/arcade/gen-etapes-forms";
import { makeCtx } from "../src/arcade/core";
import { Rng } from "../src/rng";
import { N, clean, ev } from "./arcade-oracle";

const run = (k: string, d: 1 | 2 | 3, f: number, seed: number) => { const b = ETAPE_FORMS[k]![d]![f]!(new Rng(seed * 7919), makeCtx("en")); const at = new Map((b.spec as any).items.map((x: any) => [x.id, x.label])); return { goal: clean(b.statement), seq: (b.spec as any).expected.map((id: string) => clean(at.get(id) as string)) as string[] }; };
const S = Array.from({ length: 60 }, (_, i) => i + 1);

describe("rédactions ajoutées", () => {
  it("chaque forme se génère à son niveau, avec au moins trois lignes distinctes", () => {
    for (const [k, lv] of Object.entries(ETAPE_FORMS)) for (const [d, fs] of Object.entries(lv!)) fs!.forEach((_, f) => S.forEach((s) => { const { seq } = run(k, +d as 1, f, s); expect(seq.length, k).toBeGreaterThanOrEqual(3); expect(new Set(seq).size, k).toBe(seq.length); }));
  });
  it("sommes de Gauss et des impairs", () => S.forEach((s) => { const a = run("suite-somme", 1, 0, s), n = N(a.goal).at(-1)!; expect(N(a.seq.at(-1)!).at(-1)).toBe((n * (n + 1)) / 2); const b = run("suite-somme", 2, 0, s), l = N(b.goal).at(-1)!; expect(N(b.seq.at(-1)!).at(-1)).toBe(((l + 1) / 2) ** 2); }));
  it("espérance et variance binomiales", () => S.forEach((s) => { for (const d of [1, 2] as const) { const { goal, seq } = run("binomiale", d, 0, s), [n, a, b] = N(goal) as [number, number, number]; expect(ev(seq.at(-1)!.split(" = ")[1]!)).toBeCloseTo(d === 1 ? (n * a) / b : (n * a * (b - a)) / (b * b)); } }));
  it("chute libre et temps de freinage", () => S.forEach((s) => { const a = run("cinematique", 1, 0, s); expect(N(a.seq.at(-1)!)[0]).toBe(10 * N(a.goal)[0]!); const b = run("cinematique", 2, 0, s), [u, acc] = N(b.goal) as [number, number]; expect(N(b.seq.at(-1)!)[0]).toBe(u / acc); }));
  it("réciproque de Thalès : la conclusion suit les rapports", () => S.forEach((s) => { const { goal, seq } = run("thales", 3, 0, s), [am, ab, an, ac] = N(goal) as [number, number, number, number]; expect(/is not parallel/.test(seq.at(-1)!)).toBe(am * ac !== an * ab); }));
  it("logarithmes : même valeur au départ et à l'arrivée", () => S.forEach((s) => { const a = run("ln-simplifier", 1, 0, s), [v, , , b] = N(a.goal.replace(/ln /g, "")) as number[]; const [k] = N(a.seq.at(-1)!.split(" = ")[1]!); expect(k! * Math.log(N(a.goal).at(-1)!)).toBeCloseTo(Math.log(N(a.goal)[0]!)); void v; void b; const c = run("ln-simplifier", 2, 0, s), [m, e] = N(c.goal) as [number, number]; const [kk, mm] = N(c.seq.at(-1)!) as [number, number]; expect(kk + Math.log(mm)).toBeCloseTo(Math.log(m) + e); }));
});
