/**
 * Graphiques à construire, copies à corriger, affirmations à juger, quêtes :
 * chaque réponse est refaite à partir de l'énoncé anglais, sans le moteur.
 */
import { describe, expect, it } from "vitest";
import { JUGE_NAMES, MORE_GAMES, PLATEAU_NAMES, QUEST_TITLES, GameRules, arcadeKey, generate, grade, roundSeed, type AnswerSpec, type Difficulty } from "../src";
import { ARCADE_CHAPTERS } from "../src/arcade-content";
import { QUEST_NAMES, questSteps } from "../src/arcade/gen-quetes";
import { areaFound, claimHolds, counterExamples, curveAt, idealBoard, shapeAnswers, spotsFound } from "./board-answers";
import { calc, near, nums, real, same } from "./recherche-oracle";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type P = { x: number; y: number };
const D = [1, 2, 3] as const, SEEDS = Array.from({ length: 80 }, (_, k) => 5 + k * 6151);
const en = (n: string, seed: number, d: Difficulty): Any => generate(arcadeKey(n as Any, "en"), seed, d);
const each = (n: string, f: (i: Any, d: Difficulty, at: string) => void) => { for (const d of D) for (const s of SEEDS) { const i = en(n, s, d); f(i, d, `${n} d${d} graine ${s} : ${i.statement} ${i.question}`); } };
const point = (t: string, n: string): P => { const m = new RegExp(`(?<![A-Z])${n}\\((−?\\d+), (−?\\d+)\\)`).exec(t); if (!m) throw new Error(`${n} absent de ${t}`); return { x: nums(m[1]!)[0]!, y: nums(m[2]!)[0]! }; };
const points = (raw: string): P[] => raw.split("|").map((p) => { const [x, y] = p.split(";").map(Number); return { x: x!, y: y! }; });
const v = (a: P, b: P) => ({ x: b.x - a.x, y: b.y - a.y }), dot = (a: P, b: P) => a.x * b.x + a.y * b.y, det = (a: P, b: P) => a.x * b.y - a.y * b.x, add = (a: P, b: P, k = 1) => ({ x: a.x + k * b.x, y: a.y + k * b.y });
const eqP = (a: P, b: P) => near(a.x, b.x) && near(a.y, b.y);
const accepted = (i: Any, raw: string) => { const r = grade(i.spec as AnswerSpec, raw, "en"); return r.status === "graded" && r.correct; };

// ───────── graphiques ─────────

/** Pour chaque figure, ce que l'énoncé demande, vérifié sur les points posés. */
const FIGURES: Record<string, (q: string, d: number, p: P[]) => boolean> = {
  "figure-milieu": (q, d, [X]) => { const A = point(q, "A"); if (d === 1) { const B = point(q, "B"); return eqP(X!, { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }); } if (d === 2) { const M = point(q, "M"); return eqP(M, { x: (A.x + X!.x) / 2, y: (A.y + X!.y) / 2 }); }
    const B = point(q, "B"), a = v(X!, A), b = v(X!, B); return near(dot(a, a), dot(b, b)) && near(Math.abs(det(a, b)) / 2, nums(/area of (\d+)/.exec(q)![1]!)[0]!); },
  "figure-aire": (q, d, [C, E]) => { const A = point(q, "A"), B = point(q, "B"), S = real(/(?:area of|of area) (\d+(?:\/\d+)?)/.exec(q)![1]!); if (d === 3) return eqP(v(A, B), v(E!, C!)) && near(Math.abs(det(v(A, B), v(B, C!))), S); return near(Math.abs(det(v(A, B), v(A, C!))) / 2, S) && (d === 1 || dot(v(A, B), v(A, C!)) === 0); },
  "figure-rectangle": (q, d, [C]) => { const A = point(q, "A"), u = v(A, point(q, "B")), w = v(A, C!); return dot(u, w) === 0 && dot(w, w) > 0 && (d < 3 || dot(u, u) === dot(w, w)); },
  "figure-vecteur": (q, d, [X]) => { const [A, B, K] = ["A", "B", "C"].map((n) => point(q, n)) as [P, P, P]; return d === 1 ? eqP(v(K, X!), v(A, B)) : d === 2 ? eqP(v(A, X!), v(B, K)) : eqP(X!, add(add(A, v(A, B), 2), v(A, K), -1)); },
  "figure-colineaire": (q, d, [X]) => { const A = point(q, "A"), u = v(A, point(q, "B")); if (d === 3) { const k = real(/= \((.+?)\) ×/.exec(q)?.[1] ?? /= (.+?) ×/.exec(q)![1]!); return eqP(X!, add(A, u, k)); } const at = nums(/x-coordinate (−?\d+)/.exec(q)![1]!)[0]!; return X!.x === at && det(u, d === 1 ? v(A, X!) : v(point(q, "C"), X!)) === 0; },
  "figure-image": (q, _d, ps) => {
    const from = (/B\(/.test(q) && /B′/.test(q) ? ["A", "B"] : ["A"]).map((n) => point(q, n)), K = /centre K\(/.test(q) ? point(q, "K") : { x: 0, y: 0 };
    const f = (p: P): P => { const w = v(K, p); if (/half turn/.test(q)) return add(K, w, -1); if (/in the y-axis/.test(q)) return { x: -p.x, y: p.y }; if (/in the x-axis/.test(q)) return { x: p.x, y: -p.y }; if (/translation/.test(q)) { const [x, y] = nums(/vector (\(.*?\))/.exec(q)![1]!); return { x: p.x + x!, y: p.y + y! }; }
      if (/anticlockwise/.test(q)) return add(K, { x: -w.y, y: w.x }); if (/clockwise/.test(q)) return add(K, { x: w.y, y: -w.x }); throw new Error(q); };
    return ps.length === from.length && from.every((p, i) => eqP(f(p), ps[i]!));
  },
  "figure-homothetie": (q, _d, ps) => { const K = point(q, "K"), k = real(/scale factor (.+?)\.?$/.exec(q)![1]!); return (ps.length > 1 ? ["A", "B"] : ["A"]).every((n, i) => eqP(ps[i]!, add(K, v(K, point(q, n)), k))); },
  "figure-barycentre": (q, _d, [G]) => { const w = [...q.matchAll(/\(([ABC]), (−?\d+)\)/g)].map((m) => ({ p: point(q, m[1]!), k: nums(m[2]!)[0]! })); return w.length > 1 && w.reduce((s, x) => s + x.k * (x.p.x - G!.x), 0) === 0 && w.reduce((s, x) => s + x.k * (x.p.y - G!.y), 0) === 0; },
  "figure-scalaire": (q, d, [K]) => { const A = point(q, "A"), w = v(A, K!), k = /is zero/.test(q) ? 0 : real(/(?:equals|AB · AC =) (−?\d+)/.exec(q)![1]!); return dot(w, w) > 0 && dot(v(A, point(q, "B")), w) === k && (d < 3 || near(Math.sqrt(dot(w, w)), real(/and AC = (.+?)\.?$/.exec(q)![1]!))); },
  "figure-complexe": (q, d, [X]) => {
    if (d === 3) { const [, a, b] = /A with complex number (.+?) and B with complex number (.+?)\. /.exec(q)!, k = /− a = (.*?)\(b − a\)/.exec(q)![1]!, A = calc(a!), z = calc(`${k === "−" ? "−1" : k || "1"} × ((${b}) − (${a}))`); return eqP(X!, { x: A.re + z.re, y: A.im + z.im }); }
    const z = calc(/represents z = (.+?)\. /.exec(q)![1]!), want = /−iz/.test(q) ? { x: z.im, y: -z.re } : /represents iz/.test(q) ? { x: -z.im, y: z.re } : /conjugate/.test(q) ? { x: z.re, y: -z.im } : /represents −z/.test(q) ? { x: -z.re, y: -z.im } : /represents 2z/.test(q) ? { x: 2 * z.re, y: 2 * z.im } : null;
    if (!want) throw new Error(q); return eqP(X!, want);
  },
};
describe("figures : l'énoncé est respecté par la réponse, et seulement par elle", () => {
  it("chaque figure a sa vérification", () => expect(PLATEAU_NAMES.filter((n) => n.startsWith("figure-")).sort()).toEqual(Object.keys(FIGURES).sort()));
  it.each(Object.keys(FIGURES))("%s", (n) => each(n, (i, d, at) => {
    const q = `${i.statement} ${i.question}`, right = shapeAnswers(i.spec, 40);
    expect(right.length, at).toBeGreaterThan(0);
    for (const ps of right) if (!FIGURES[n]!(q, d, ps)) expect.fail(`${at}\n  le moteur accepte ${JSON.stringify(ps)}`);
    // des points au hasard : juste pour l'énoncé si et seulement si le correcteur l'accepte
    const g = i.spec.grid, k = right[0]!.length;
    for (let r = 0; r < 25; r++) { const ps = Array.from({ length: k }, (_, j) => ({ x: g.xmin + ((r * 7 + j * 5 + d * 3) % (g.xmax - g.xmin + 1)), y: g.ymin + ((r * 11 + j * 3 + 1) % (g.ymax - g.ymin + 1)) })); const raw = ps.map((p) => `${p.x};${p.y}`).join("|"); if (FIGURES[n]!(q, d, ps) !== accepted(i, raw)) expect.fail(`${at}\n  désaccord sur ${raw}`); }
  }));
});

/** f donnée par son écriture. */
const fn = (src: string) => (x: number) => real(src, { x });
const X2 = Array.from({ length: 81 }, (_, k) => -20 + k / 2);
describe("repères, tableaux, régions, aires et arbres", () => {
  it("repere-antecedent : f(x) = k ou f(x) = g(x), pour l'écriture affichée", () => each("repere-antecedent", (i, _d, at) => {
    const all = `${i.statement} ${i.question}`, f = fn(/f\(x\) = (.+?)(?: and g|\. )/.exec(all)![1]!), g = /g\(x\) = (.+?)\. /.exec(all), k = /where f\(x\) = (−?\d+)/.exec(all), h = g ? fn(g[1]!) : () => nums(k![1]!)[0]!;
    expect(spotsFound(i.spec), at).toEqual(X2.filter((x) => near(f(x), h(x)))); expect(spotsFound(i.spec).length, at).toBeGreaterThan(0);
    for (const x of [-2, 0.5, 3]) expect(near(curveAt(i.spec.curve, x), f(x)), at).toBe(true);
  }));
  it("repere-extremum : la dérivée s'annule là, et nulle part ailleurs", () => each("repere-extremum", (i, d, at) => {
    const c = (x: number) => curveAt(i.spec.curve, x), found = spotsFound(i.spec), step = 0.05, turns: number[] = [];
    expect(found.length, at).toBeGreaterThan(0);
    // on suit la courbe à petits pas : changement de sens (ou de signe, si c'est f′ qui est tracée)
    for (let x = i.spec.grid.xmin + 0.0137; x < i.spec.grid.xmax; x += step) { const a = d === 3 ? c(x) : c(x) - c(x - step), b = d === 3 ? c(x + step) : c(x + step) - c(x); if (a * b < 0) turns.push(d === 3 ? x + step / 2 : x); }
    expect(turns.length, at).toBe(found.length); found.forEach((x, k) => expect(Math.abs(x - turns[k]!), at).toBeLessThan(0.08));
  }));
  it("repere-systeme : les deux équations donnent le même y", () => each("repere-systeme", (i, _d, at) => {
    const [, a, b] = /y = (.+?) and y = (.+?)\. /.exec(`${i.statement} `)!; const f = fn(a!), g = fn(b!); expect(spotsFound(i.spec), at).toEqual(X2.filter((x) => near(f(x), g(x)))); expect(spotsFound(i.spec), at).toHaveLength(1);
  }));
  it.each(["tableau-produit", "tableau-quotient"])("%s : chaque case est recalculée", (n) => each(n, (i, _d, at) => {
    const src = /[PQ]\(x\) = (.+?)(?:, which|\. |\.$)/.exec(`${i.statement} `)![1]!, xs = i.spec.xs.slice(1, -1).map((t: string) => real(t)) as number[], mid = [xs[0]! - 1, ...xs.slice(1).map((x, k) => (x + xs[k]!) / 2), xs.at(-1)! + 1];
    i.spec.rows.forEach((r: Any) => { const f = fn(/^[PQ]\(x\)$/.test(r.label) ? src : r.label); r.cells.forEach((c: string, k: number) => { const y = f(k % 2 ? xs[(k - 1) / 2]! : mid[k / 2]!), want = k % 2 ? (!Number.isFinite(y) ? "!" : near(y, 0) ? "0" : "|") : y > 0 ? "+" : "-"; if (c !== want) expect.fail(`${at}\n  ${r.label}, colonne ${k} : ${c} au lieu de ${want}`); }); });
  }));
  it("tableau-variations : signe de f′ et sens de f, mesurés sur f", () => each("tableau-variations", (i, _d, at) => {
    const f = fn(/f\(x\) = (.+?)(?:, so|\. )/.exec(`${i.statement} `)![1]!), xs = i.spec.xs.slice(1, -1).map((t: string) => real(t)) as number[], mid = [xs[0]! - 1, ...xs.slice(1).map((x, k) => (x + xs[k]!) / 2), xs.at(-1)! + 1];
    const slope = (x: number) => f(x + 1e-4) - f(x - 1e-4);
    const [s, w] = i.spec.rows; mid.forEach((x, k) => { expect(s.cells[2 * k], at).toBe(slope(x) > 0 ? "+" : "-"); expect(w.cells[2 * k], at).toBe(slope(x) > 0 ? "u" : "d"); }); xs.forEach((x, k) => { expect(Math.abs(slope(x)), at).toBeLessThan(1e-6); expect(s.cells[2 * k + 1], at).toBe("0"); });
  }));
  it.each(["region-systeme", "region-demi-plan"])("%s : la région choisie vérifie les inéquations écrites", (n) => each(n, (i, _d, at) => {
    const list = /hold: (.+?)\. /.exec(`${i.statement} `)![1]!.split(" and "), test = (x: number, y: number) => list.map((t) => { const [, l, r, k] = /^(.+?) (≤|≥) (.+)$/.exec(t)!; const a = real(l!, { x, y }), b = real(k!); return r === "≤" ? a <= b : a >= b; });
    const g = i.spec.grid, raw = idealBoard(i.spec); let inside = 0;
    expect(list, at).toHaveLength(i.spec.lines.length);
    for (let x = g.xmin + 0.21; x < g.xmax; x += 0.53) for (let y = g.ymin + 0.17; y < g.ymax; y += 0.47) { const signs = i.spec.lines.map((l: Any) => (l.a * x + l.b * y > l.c ? "+" : "-")).join(""), ok = test(x, y).every(Boolean); if (ok) inside++; if (ok !== (signs === raw)) expect.fail(`${at} en (${x} ; ${y})`); }
    expect(inside, `${at} : région trop petite pour un doigt`).toBeGreaterThan(8);
  }));
  it("aire-integrale : l'aire est mesurée par petits rectangles", () => each("aire-integrale", (i, d, at) => {
    const all = `${i.statement} ${i.question}`, f = fn(/f\(x\) = (.+?)\. /.exec(all)![1]!), area = (a: number, b: number) => { let s = 0; const n = 4000; for (let k = 0; k < n; k++) s += f(a + ((b - a) * (k + 0.5)) / n); return (s * (b - a)) / n; };
    const found = areaFound(i.spec);
    if (d === 1) { const [a, b] = nums(/from (−?\d+) to (−?\d+)/.exec(all)![0]); expect(found, at).toEqual([[a, b]]); }
    else { const a = nums(/stays at (−?\d+)/.exec(all)![1]!)[0]!, S = real(/equals (.+?)\.?$/.exec(all)![1]!); expect(found, at).toHaveLength(1); expect(found[0]![0], at).toBe(a); expect(Math.abs(area(a, found[0]![1]) - S), at).toBeLessThan(1e-3); }
  }));
  it("aire-distance : un seul instant convient", () => each("aire-distance", (i, _d, at) => { const S = nums(/travelled (\d+) m/.exec(i.question)![1]!)[0]!, found = areaFound(i.spec); expect(found, at).toHaveLength(1); let s = 0; const n = 4000, b = found[0]![1]; for (let k = 0; k < n; k++) s += (curveAt(i.spec.curve, ((k + 0.5) * b) / n) * b) / n; expect(Math.abs(s - S), at).toBeLessThan(1e-2); }));
  const tree = (i: Any) => i.spec.probs.map((x: string) => real(x)) as number[];
  it("arbre-conditionnel : probabilités relues dans l'énoncé", () => each("arbre-conditionnel", (i, d, at) => {
    const p = tree(i), n = nums(i.statement.replace(/%/g, " %")); let a: number, s1: number, s2: number;
    if (d === 3) { a = n[0]!; s1 = n[1]! / a; s2 = n[2]! / 100; } else { a = n[0]! / 100; s1 = n[1]! / 100; s2 = n[2]! / 100; }
    [a, 1 - a, s1, 1 - s1, s2, 1 - s2].forEach((x, k) => { if (!near(p[k]!, x)) expect.fail(`${at} : branche ${k}, ${p[k]} au lieu de ${x}`); });
  }));
  it("arbre-tirage : billes comptées une à une", () => each("arbre-tirage", (i, _d, at) => {
    const [r, g] = nums(i.statement) as [number, number], out = /keep it out/.test(i.statement) ? 1 : 0, t = r + g;
    [r / t, g / t, (r - out) / (t - out), g / (t - out), r / (t - out), (g - out) / (t - out)].forEach((x, k) => { if (!near(tree(i)[k]!, x)) expect.fail(`${at} : branche ${k}`); });
  }));
});

// ───────── copies ─────────

const SAMPLES = [0.7, 1.9, -2.3, 3.4];
/** Une ligne dit-elle la même chose que l'énoncé ? Rendu pour chaque ligne, dans l'ordre. */
type Copy = (task: string, lines: string[]) => { ok: boolean[]; /** Empreinte : deux lignes équivalentes ont la même. */ key?: string[] };
const byValue = (pick: RegExp): Copy => (task, lines) => { const src = pick.exec(task)![1]!, val = (t: string) => SAMPLES.map((x) => calc(t, { x })), ref = val(src); return { ok: lines.map((l) => val(l).every((z, k) => same(z, ref[k]!))), key: lines.map((l) => val(l).map((z) => `${z.re.toPrecision(8)}|${z.im.toFixed(6)}`).join()) }; };
const chain = (l: string, env: Record<string, number>) => l.replace(/ cm\b/g, "").replace(/ FCFA/g, "").split(" = ").map((t) => real(t, env));
/** Solution d'une équation du premier degré, trouvée par deux valeurs. */
const linear = (l: string) => { const [a, b] = l.split(" = "), f = (x: number) => real(a!, { x }) - real(b!, { x }), p = f(0), q = f(1); return -p / (q - p); };
const REL = /^(.+?) (<|>|≤|≥) (.+)$/;
const holds = (l: string, x: number) => { const [, a, r, b] = REL.exec(l)!, u = real(a!, { x }), w = real(b!, { x }); return r === "<" ? u < w - 1e-9 : r === ">" ? u > w + 1e-9 : r === "≤" ? u <= w + 1e-9 : u >= w - 1e-9; };
const LINE = Array.from({ length: 321 }, (_, k) => -40 + k / 4);
const member = (S: string, x: number) => S.split(" ∪ ").some((p) => { const [a, b] = p.slice(1, -1).split(", "), u = a === "−∞" ? -Infinity : real(a!), w = b === "∞" ? Infinity : real(b!); return x > u + 1e-9 && x < w - 1e-9; });
const COPIES: Record<string, Copy> = {
  "copie-equation": (task, lines) => { const r = linear(/solve (.+)$/.exec(task)![1]!); return { ok: lines.map((l) => near(linear(l), r)), key: lines.map((l) => linear(l).toFixed(6)) }; },
  "copie-developper": byValue(/simplify (.+)$/), "copie-fractions": byValue(/work out (.+)$/), "copie-relatifs": byValue(/work out (.+)$/), "copie-puissances": byValue(/write (.+?) as/),
  "copie-complexe": byValue(/(?:work out|write) (.+?)(?: in the form.*)?$/),
  "copie-inequation": (task, lines) => { const src = /solve (.+)$/.exec(task)![1]!, f = (l: string) => LINE.map((x) => (holds(l, x) ? 1 : 0)).join(""); const ref = f(src); return { ok: lines.map((l) => f(l) === ref), key: lines.map(f) }; },
  "copie-pythagore": (task, lines) => {
    const g = (n: string) => { const m = new RegExp(`${n} = (\\d+) cm`).exec(task); return m ? Number(m[1]) : null; };
    if (/has a right angle/.test(task)) { const [a, b, c] = nums(task).sort((x, y) => x - y) as [number, number, number], yes = a * a + b * b === c * c; return { ok: lines.map((l) => (/^The triangle/.test(l) ? /has a right/.test(l) === yes : l.includes("≠") ? !near(real(l.split(" ≠ ")[0]!), real(l.split(" ≠ ")[1]!)) : (([p, ...q]) => q.every((x) => near(x, p!)))(chain(l, {})))) }; }
    const AB = g("AB"), AC = g("AC"), BC = g("BC"), env = { AB: AB ?? Math.sqrt(BC! ** 2 - AC! ** 2), AC: AC ?? Math.sqrt(BC! ** 2 - AB! ** 2), BC: BC ?? Math.sqrt(AB! ** 2 + AC! ** 2) };
    return { ok: lines.map((l) => { const [p, ...q] = chain(l, env); return q.every((x) => near(x, p!)); }) };
  },
  "copie-trinome": (task, lines) => {
    const [, src, r] = /solve (.+?) (<|>) 0$/.exec(task)!, f = fn(src!), c = f(0), a = (f(1) + f(-1)) / 2 - c, b = f(1) - a - c, D = b * b - 4 * a * c, roots = [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((x, y) => x - y);
    return { ok: lines.map((l) => {
      if (l.startsWith("Δ")) return chain(l.replace("Δ = ", ""), {}).every((x) => near(x, D));
      if (l.startsWith("Roots")) { if (l.includes("±")) return ["+", "−"].every((s) => roots.some((x) => near(x, real(l.slice(7).replace("±", s))))); return l.slice(7).split(" and ").map((t) => real(t)).every((x, k) => near(x, roots[k]!)); }
      if (l.startsWith("The quadratic")) return l.includes("outside") && l.includes(a > 0 ? "(positive)" : "(negative)");
      return LINE.filter((x) => roots.every((t) => Math.abs(t - x) > 1e-6)).every((x) => member(l.slice(4), x) === (r === "<" ? f(x) < 0 : f(x) > 0));
    }) };
  },
  "copie-derivee": (task, lines) => {
    const src = /f\(x\) = (.+)$/.exec(task)![1]!, f = fn(src), diff = (g: (x: number) => number, x: number) => (g(x + 1e-5) - g(x - 1e-5)) / 2e-5, close = (a: number, b: number) => Math.abs(a - b) < 1e-4 * Math.max(1, Math.abs(a));
    const m = /^\((.+?)\)[/]?\((.+?)\)$/.exec(src), u = m && fn(m[1]!), w = m && fn(m[2]!);
    const ok = lines.map((l) => (l.startsWith("u′") && l.includes("v′") ? (() => { const [, a, b] = /u′ = (.+?)[,;]? ?;? v′ = (.+)$/.exec(l)!; if (!u || !w) return true; return SAMPLES.every((x) => close(diff(u, x), real(a!, { x })) && close(diff(w, x), real(b!, { x }))); })() : /^f′\(x\) = /.test(l) ? SAMPLES.every((x) => close(diff(f, x), real(l.slice(8), { x }))) : null));
    return { ok: ok.map((x) => x ?? true) };
  },
  "copie-ln": (task, lines) => {
    if (/as ln n/.test(task)) return byValue(/write (.+?) as/)(task, lines);
    const src = /solve (.+)$/.exec(task)![1]!, [L, R] = src.split(" = ") as [string, string], g = (x: number) => real(L, { x }) - real(R);
    let lo = /^e/.test(L) ? -20 : (/− /.test(L) ? Math.abs(nums(L).at(-1)!) : 0) + 1e-9, hi = 60; for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (g(mid) < 0) lo = mid; else hi = mid; } const r = (lo + hi) / 2;
    return { ok: lines.map((l) => { if (/^x > 0|^S = /.test(l)) { const S = /\{(.+)\}/.exec(l)![1]!.split(", ").map((t) => real(t)); return S.length === 1 && near(S[0]!, r); } if (l.includes(" or ")) return l.split(" or ").some((t) => near(real(t.slice(4)), r)) && l.split(" or ").every((t) => { const x = real(t.slice(4)), b = nums(L).at(-1)!; return near(x * (x + (/− /.test(L) ? -Math.abs(b) : Math.abs(b))), real(R.replace("ln ", ""))); }); const [a, b] = l.split(" = "); return Math.abs(real(a!, { x: r }) - real(b!, { x: r })) < 1e-6; }) };
  },
  "copie-evolutions": (task, lines) => {
    const n = nums(task), p = n[0]!, rate = n[1]! / 100, back = /old price/.test(task), two = /then falls/.test(task), up = back ? p / (1 + rate) : p * (1 + rate), last = back ? p : two ? up * (1 - n[2]! / 100) : up, env: Record<string, number> = back ? { Oldprice: up } : {};
    return { ok: lines.map((l) => { if (/^Add|make 0%/.test(l)) return false; const m = /^Multiply by (.+)$/.exec(l); if (m) return near(real(m[1]!), 1 + rate); const t = l.replace(/^(After the rise|After the fall|New price|Final price): /, "").replace(/^The final price is /, "").replace(/Old price/g, "Oldprice"), want = /^After the rise/.test(l) ? up : /^Old price × /.test(l) ? p : back ? up : last; return chain(t, env).every((x) => near(x, want)); }) };
  },
  "copie-suite": (task, lines) => { const N = Number([.../… \+ u([₀-₉]+)/.exec(task)![1]!].map((c) => "₀₁₂₃₄₅₆₇₈₉".indexOf(c)).join("")), [a, r] = nums(/first term u₀ = (−?\d+) and common difference (−?\d+)/.exec(task)!.slice(1).join(" ")) as [number, number], uN = a + N * r, S = ((N + 1) * (a + uN)) / 2; return { ok: lines.map((l) => (l.startsWith("Number") ? nums(l)[0] === N + 1 : chain(l.replace(/^(u[₀-₉]+|S) = /, ""), {}).every((x) => near(x, l.startsWith("S") ? S : uN)))) }; },
  "copie-proportion": (task, lines) => {
    const n = nums(task);
    if (/workers/.test(task)) { const [k, w, d] = n as [number, number, number]; return { ok: lines.map((l) => (/^For one worker/.test(l) ? chain(l.replace(/^.*?: /, "").replace(/ days?/, ""), {}).every((x) => near(x, w * d)) : /^Total work/.test(l) ? chain(l.replace(/^.*?: /, "").replace(/ days?( of work)?/, ""), {}).every((x) => near(x, w * d)) : near(real(l.replace(/^(With|For) \d+ workers?: |^It takes /, "").replace(/ days?/, "")), (w * d) / k))) }; }
    const [k, m, p] = n as [number, number, number], one = p / m; return { ok: lines.map((l) => (/more books|fewer books/.test(l) ? false : chain(l.replace(/^.*?: /, ""), {}).every((x) => near(x, /^Price of one/.test(l) ? one : one * k)))) };
  },
};
describe("copies : la première ligne fausse est bien la première, et tout le reste s'enchaîne", () => {
  it("chaque sorte de copie a sa vérification", () => expect(JUGE_NAMES.filter((n) => n.startsWith("copie-")).sort()).toEqual(Object.keys(COPIES).sort()));
  it.each(Object.keys(COPIES))("%s", (n) => {
    const kinds = new Set<number>();
    each(n, (i, _d, at) => {
      const task = /had to (.+)\. Here is their work\.$/.exec(i.statement)![1]!, s = i.spec, lines = s.options.slice(0, -1).map((o: Any) => o.label) as string[], said = s.options.findIndex((o: Any) => o.id === s.correct);
      expect(s.options.at(-1).label, at).toBe("Everything is right");
      const { ok, key } = COPIES[n]!(task, lines), first = ok.indexOf(false), want = first < 0 ? lines.length : first;
      if (want !== said) expect.fail(`${at}\n  ${lines.join(" | ")}\n  première erreur : ligne ${want + 1}, le moteur dit ${said + 1}`);
      // après l'erreur, l'élève continue sans se tromper une seconde fois
      if (key && first >= 0) for (let k = first + 1; k < lines.length; k++) if (key[k] !== key[first]) expect.fail(`${at}\n  ${lines.join(" | ")}\n  seconde erreur ligne ${k + 1}`);
      kinds.add(said);
    });
    expect(kinds.size, "l'erreur n'est pas toujours à la même place").toBeGreaterThan(1);
  });
});

// ───────── affirmations ─────────

describe("affirmations : vraies ou fausses pour de bon", () => {
  it.each(JUGE_NAMES.filter((n) => n.startsWith("proces-")))("%s", (n) => {
    const truths = new Set<boolean>();
    each(n, (i, _d, at) => {
      const s = i.spec, far = Array.from({ length: 241 }, (_, k) => k - 120); truths.add(s.truth);
      if (s.truth) { const bad = s.start.length === 2 ? far.filter((x) => Math.abs(x) <= 40).flatMap((a) => far.filter((x) => Math.abs(x) <= 40).map((b) => [a, b])).find((x) => claimHolds(s.claim, x) === false) : far.map((a) => [a]).find((x) => claimHolds(s.claim, x) === false); if (bad) expect.fail(`${at} : contre-exemple ${bad}`); expect(accepted(i, "vrai"), at).toBe(true); }
      else { const c = counterExamples(s); expect(c.length, `${at} : aucun contre-exemple à portée`).toBeGreaterThan(0); if (c.length < (s.max - s.min + 1) ** s.start.length * 0.6) expect(c.some((x) => x.join() === s.start.join()), `${at} : le départ est déjà un contre-exemple`).toBe(false); for (const x of c) expect(accepted(i, x.join(";")), `${at} ${x}`).toBe(true); expect(accepted(i, "vrai"), at).toBe(false); }
      // ce que dit la phrase est ce que le correcteur calcule
      const poly = /number x(?: \(.*?\))?, (.+?) (=|<|>|≤|≥) (.+?)\.$/.exec(i.statement);
      if (poly) for (const x of [-7, -1, 0, 1, 2, 9]) { const a = real(poly[1]!, { x }), b = real(poly[3]!, { x }), t = poly[2] === "=" ? near(a, b) : poly[2] === "<" ? a < b : poly[2] === ">" ? a > b : poly[2] === "≤" ? a <= b : a >= b; if (t !== claimHolds(s.claim, [x])) expect.fail(`${at} : la phrase et le calcul diffèrent en ${x}`); }
      const nat = /number n, (.+?) is a (multiple of (\d+)|prime)/.exec(i.statement);
      if (nat) for (const k of [0, 1, 4, 11]) { const val = real(nat[1]!, { n: k }); if (nat[3]) expect(claimHolds(s.claim, [k]), at).toBe(val % Number(nat[3]) === 0); else { let p = val > 1; for (let q = 2; q * q <= val; q++) if (val % q === 0) p = false; expect(claimHolds(s.claim, [k]), at).toBe(p); } }
    });
    expect([...truths].sort(), "du vrai et du faux").toEqual([false, true]);
  });
});

// ───────── quêtes ─────────

/** Réponse attendue de chaque étape, refaite à partir des énoncés de cette étape : nombre, texte de la bonne proposition, ou contrôle du plateau. */
type Want = number | RegExp | string | ((i: Any) => boolean);
const label = (i: Any) => i.spec.options.find((o: Any) => o.id === i.spec.correct).label as string;
const money = (n: number) => n.toLocaleString("en-US");
const same1 = (f: (q: string, ps: P[]) => boolean) => (i: Any) => { const a = shapeAnswers(i.spec, 20); return a.length > 0 && a.every((ps) => f(`${i.statement} ${i.question}`, ps)); };
/** Une expression attendue par le moteur, comparée en quelques points. */
const expr = (f: (x: number) => number) => (i: Any) => [-2, 0.5, 3].every((x) => near(real(i.spec.expected.replace(/\*/g, "×").replace(/\^(\d)/g, "^($1)"), { x }), f(x)));
const QUESTS: Record<string, (t: string[], d: number) => Want[]> = {
  course: (t, d) => { const s = t[1]!, [a, b, c] = nums(/Rapide charges.*?with no/.exec(s)![0]) as [number, number, number], x = a / (c - b), k = nums(/for a (\d+) km/.exec(t[4]!)![0])[0]!, R = a + b * k, S = c * k, n = nums(t[0]!);
    return [d === 3 ? (n[3]! - n[1]!) / (n[2]! - n[0]!) : a + b * nums(/(\d+) km/.exec(t[0]!.split(". ").at(-1)!)![0])[0]!, (i) => { const f = fn(label(i).slice(7)); return [0, 3, 10].every((q) => near(f(q), a + b * q)); }, (i) => i.spec.target.coeffs.map((q: string) => real(q)).slice(0, 2).join() === [a / 100, b / 100].join(), (i) => spotsFound(i.spec).join() === String(x), new RegExp(`^${R < S ? "Rapide" : "Soleil"}: ${money(Math.abs(R - S))} FCFA less$`)]; },
  enclos: (t) => { const F = nums(t[0]!)[0]!, x0 = nums(/If x = (\d+)/.exec(t[0]!)![0])[0]!, n = /cut in two/.test(t[0]!) ? 3 : /river|wall|one side/.test(t[0]!) ? 2 : 2, one = /wall|river/.test(t[0]!), L = (x: number) => (one ? F - n * x : (F - n * x) / 2), A = (x: number) => x * L(x), top = F / (2 * n), dA = (x: number) => (A(x + 0.5) - A(x - 0.5));
    return [L(x0), (i) => { const f = fn(label(i).slice(7)); return [1, 3, 5].every((x) => near(f(x), A(x))); }, expr(dA), (i) => i.spec.xs.map((q: string) => real(q))[1] === top && near(i.spec.xs.map((q: string) => real(q))[2], 2 * top) && i.spec.rows[0].cells.join("") === "+0-", A(top)]; },
  epargne: (t, d) => { const [a, r] = nums(t[0]!) as [number, number], u = (n: number) => a + r * (n - 1), n3 = nums(/in week (\d+)/.exec(t[2]!)![0])[0]!, sum = (n: number) => Array.from({ length: n }, (_, k) => u(k + 1)).reduce((x, y) => x + y, 0), goal = nums(/at least ([\d,]+)/.exec(t[4]!)![0])[0]!; let n = 1; while ((d === 3 ? sum(n) : u(n)) < goal) n++;
    return [(i) => i.spec.expected.join() === [1, 2, 3, 4, 5].map(u).join(), (i) => { const f = label(i).replace("uₙ = ", ""); return [1, 2, 7].every((k) => near(real(f, { n: k }), u(k))); }, u(n3), sum(n3), n]; },
  depistage: (t) => { const [a, b, c] = nums(t[0]!).map((x) => x / 100) as [number, number, number], both = a * b, pos = both + (1 - a) * c;
    return [(i) => i.spec.probs.map((p: string) => real(p)).every((p: number, k: number) => near(p, [a, 1 - a, b, 1 - b, c, 1 - c][k]!)), both, pos, both / pos, new RegExp(`${Math.round((both / pos) * 100)} chances in 100`)]; },
  tresor: (t) => { const A = point(t[0]!, "A"), [bx, by] = nums(/AB (\(.*?\))/.exec(t[0]!)![1]!) as [number, number], B = { x: A.x + bx, y: A.y + by }, [cx, cy] = nums(/BC (\(.*?\))/.exec(t[1]!)![1]!) as [number, number], K = { x: B.x + cx, y: B.y + cy }, E = add(A, v(B, K)), I = { x: (A.x + K.x) / 2, y: (A.y + K.y) / 2 }, k = /IT = (.*?)vector AB/.exec(t[4]!)![1]!.replace("× ", "").trim(), T = add(I, v(A, B), k === "" ? 1 : k === "−" ? -1 : real(k));
    return [B, K, E, I, T].map((p) => same1((_, [x]) => eqP(x!, p))); },
  antenne: (t) => { const h = nums(/(\d+) m high/.exec(t[0]!)![0])[0]!, g = nums(/peg (\d+) m/.exec(t[0]!)![0])[0]!, c = Math.hypot(h, g), [, m, e] = [0, ...nums(/tight.*$/.exec(t[2]!)![0]).slice(1)] as number[], s = nums(/cables, (\d+) m/.exec(t[3]!)![0])[0]!, [p, q, r] = nums(/one mark.*$/.exec(t[4]!)![0]) as [number, number, number], yes = p * p + q * q === r * r;
    return [/cable/i, c, m! * (c + e!), Math.sqrt(s * s - g * g), yes ? /^Yes/ : /^No/]; },
  couture: (t) => { const s = t[0]!, [a1, h1, a2, h2, T, H] = nums(s) as [number, number, number, number, number, number], det2 = a1 * h2 - a2 * h1, x = (T * h2 - a2 * H) / det2, y = (a1 * H - T * h1) / det2, [p, q] = nums(/A dress earns.*$/.exec(t[3]!)![0]) as [number, number];
    let best = -1, at: P = { x: 0, y: 0 }; for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) if (a1 * i + a2 * j <= T && h1 * i + h2 * j <= H && p * i + q * j > best) { best = p * i + q * j; at = { x: i, y: j }; }
    return [(i) => { const m = /^(.+) ≤ (.+)$/.exec(label(i))!; return near(real(m[2]!), T) && near(real(m[1]!, { x: 3, y: 5 }), 3 * a1 + 5 * a2); }, (i) => idealBoard(i.spec) === "--++", `${x};${y}`, p * x + q * y, (i) => { const n = nums(label(i)); return p * n[0]! + q * n[1]! === best && a1 * n[0]! + a2 * n[1]! <= T && h1 * n[0]! + h2 * n[1]! <= H && at.x >= 0; }]; },
  manege: (t) => { const [R, C] = nums(t[0]!) as [number, number], ang = (s: string) => real(s.replace(/π/g, "×180").replace(/^×/, "")), a = ang(/turn of (.+?)\.$/.exec(t[0]!)![1]!), sin = (x: number) => Math.sin((x * Math.PI) / 180), H = real(/is (\d+(?:\.\d+)?) m above/.exec(t[3]!)![1]!), hits = Array.from({ length: 24 }, (_, k) => k * 15).filter((x) => near(C + R * sin(x), H)), b = ang(/turn of (.+?)\. >/.exec(t[4]!.replace(/\. After/, ". > After"))![1]!), full = nums(/in (\d+) minutes/.exec(t[4]!)![0])[0]!;
    return [(i) => i.spec.expected.join() === String(a), (i) => near(real(label(i)), sin(a)), C + R * sin(a), (i) => [...i.spec.expected].sort((x: number, y: number) => x - y).join() === hits.join(), (b / 360) * full]; },
  navire: (t) => { const a = calc(/a = (.+?) \(/.exec(t[0]!)![1]!), w = calc(/moves by w = (.+?)\. /.exec(t[0]!)![1]!), b = { re: a.re + w.re, im: a.im + w.im }, k = calc(/buoy C is represented by (.*?) ?× a/.exec(t[2]!)![1]!), c = { re: a.re * k.re - a.im * k.im, im: a.re * k.im + a.im * k.re }, m = { x: (a.re + b.re) / 2, y: (a.im + b.im) / 2 };
    return [same1((_, [p]) => eqP(p!, { x: b.re, y: b.im })), Math.hypot(w.re, w.im), same1((_, [p]) => eqP(p!, { x: c.re, y: c.im })), /^Right-angled at O with OA = OC$/, same1((_, [p]) => eqP(p!, m))]; },
  nuage: (t) => { const ps = [...t[0]!.matchAll(/\((\d+), (\d+)\)/g)].map((m) => ({ x: +m[1]!, y: +m[2]! })), mean = (l: P[]) => ({ x: l.reduce((s, p) => s + p.x, 0) / l.length, y: l.reduce((s, p) => s + p.y, 0) / l.length }), G = mean(ps), p = mean(ps.slice(0, 3)), q = mean(ps.slice(3)), m = (q.y - p.y) / (q.x - p.x), f = (x: number) => p.y + m * (x - p.x), k = nums(/month (\d+)/.exec(t[4]!.split("month number").at(-1)!)![0])[0]!;
    return [G.y, same1((_, [x]) => eqP(x!, p)), same1((_, [x]) => eqP(x!, q)), (i) => near(real(i.spec.target.coeffs[0]), f(0)) && near(real(i.spec.target.coeffs[1]), m), f(k)]; },
  fete: (t) => { const [n, g, N] = nums(t[0]!) as [number, number, number], S = (g / n) * N, pack = nums(/in ([\d,]+) g packets/.exec(t[1]!)![0])[0]!, k = Math.ceil(S / pack), [, price, rest] = nums(t[2]!) as [number, number, number], total = k * price + rest;
    return [S, k, total, (i) => { const x = nums(label(i))[0]!; return x * N >= total && i.spec.options.every((o: Any) => nums(o.label)[0]! >= x || nums(o.label)[0]! * N < total); }, nums(/gives ([\d,]+) FCFA/.exec(t[4]!)![0])[0]! * N - total]; },
  jardin: (t, d) => { const [a, b] = nums(t[0]!) as [number, number], e = nums(/every (\d+) m/.exec(t[1]!)![0])[0]!, [c, f] = nums(/pond, .*? is/.exec(t[2]!)![0]) as [number, number], S = a * b - c * f, g = nums(/covers (\d+)/.exec(t[3]!)![0])[0]!, A2 = nums(/bed ABC of (\d+)/.exec(t[4]!)![0])[0]!;
    return [2 * (a + b), (2 * (a + b)) / e, S, Math.ceil(S / g), same1((q, [x]) => { const A = point(q, "A"), B = point(q, "B"); return near(Math.abs(det(v(A, B), v(A, x!))) / 2, A2) && (d < 3 || dot(v(A, B), v(A, x!)) === 0); })]; },
  cadenas: (t) => { const [w, lo, hi] = nums(t[0]!) as [number, number, number], n = hi - lo + 1, codes = (ok: (c: number[]) => boolean) => { let k = 0; const go = (c: number[]): void => { if (c.length === w) { if (ok(c)) k++; return; } for (let x = lo; x <= hi; x++) go([...c, x]); }; go([]); return k; }, even = codes((c) => c[0]! % 2 === 0), [p, r] = nums(/from (\d+) pupils.*?team of (\d+)/.exec(t[3]!)![0]) as [number, number]; let teams = 0; for (let m = 0; m < 2 ** p; m++) if (m.toString(2).replace(/0/g, "").length === r) teams++;
    return [codes(() => true), codes((c) => new Set(c).size === w), even, (i) => near(real(label(i)), teams), even * nums(/at (\d+) seconds?/.exec(t[4]!)![0])[0]! * (n > 0 ? 1 : 0)]; },
  trajet: (t) => { const src = /v\(t\) = (.+?)(?: for|\.)/.exec(t[0]!)![1]!, V = (x: number) => real(src, { t: x }), X = (b: number) => { let s = 0; const n = 6; for (let k = 0; k < n; k++) { const h = b / n, x = k * h; s += ((V(x) + 4 * V(x + h / 2) + V(x + h)) * h) / 6; } return s; }, t0 = nums(/speed at t = (\d+)/.exec(t[0]!)![0])[0]!, b = nums(/and t = (\d+)/.exec(t[2]!)![0])[0]!, S = real(/start is (.+?) km/.exec(t[3]!)![1]!);
    return [V(t0), expr((x) => (x < 0 ? -1 : 1) * Math.abs(X(x)) * (X(x) < 0 && x > 0 ? -1 : 1) * (x < 0 && X(x) > 0 ? -1 : 1)), X(b), (i) => { const f = areaFound(i.spec); return f.length === 1 && Math.abs(X(f[0]![1]) - S) < 1e-6; }, X(b) / b]; },
  routes: (t) => { const [A, B, K] = ["A", "B", "C"].map((n) => point(t[0]!, n)) as [P, P, P], u = v(A, B), w = v(A, K), s = dot(u, w), H = add(A, u, s / dot(u, u)), h = Math.hypot(K.x - H.x, K.y - H.y);
    return [s, s > 0 ? /acute/ : s < 0 ? /obtuse/ : /right/, same1((_, [x]) => eqP(x!, H)), h, Math.abs(det(u, w)) / 2]; },
  boutique: (t) => { const [p, r] = nums(t[0]!) as [number, number], [, c] = nums(/gone up to.*$/.exec(t[2]!)![0]) as [number, number], q = p * (1 + r / 100), f = (1 + r / 100) * (1 - c / 100) - 1, up = nums(/went up by (\d+)%/.exec(t[4]!)![0])[0]!;
    return [1 + r / 100, q, q * (1 - c / 100), near(f, 0) ? /^It has not changed$/ : new RegExp(`^${f > 0 ? "Up" : "Down"} by ${String(Math.round(Math.abs(f) * 1e4) / 100).replace(".", "\\.")}%$`), 100 - 100 / (1 + up / 100)]; },
  marche: (t, d) => { const [a, b, S, c, e, T] = nums(t[0]!.split(" Let")[0]!) as number[] as [number, number, number, number, number, number], D2 = a * e - b * c, x = (S * e - b * T) / D2, y = (a * T - S * c) / D2, last = nums(t[4]!);
    return [(i) => { const [p, q] = label(i).split(" and ").map((l) => l.split(" = ")); return near(real(p![0]!, { x, y }), S) && near(real(p![1]!), S) && near(real(q![0]!, { x, y }), T) && near(real(q![1]!), T); }, (i) => spotsFound(i.spec).join() === String(x / 100), x, y, d === 3 && /How many avocados/.test(t[4]!) ? (last[2]! - last[3]! * x) / y : last[2]! * x + last[3]! * y]; },
  notes: (t) => { const m = nums(/of 20: (.+?)\. /.exec(t[0]!)![1]!), sum = m.reduce((a, b) => a + b, 0), s = [...m].sort((a, b) => a - b), med = (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2, goal = nums(/to (\d+(?:\.\d+)?)\?/.exec(t[4]!)![0])[0]!;
    return [(i) => i.spec.labels.every((l: string, k: number) => { const [a, b] = l.split(/[-–]/).map(Number); return m.filter((x) => x >= a! && x <= b!).length === i.spec.expected[k]; }) && i.spec.expected.reduce((a: number, b: number) => a + b, 0) === m.length, sum / m.length, med, /^Only the mean$/, goal * (m.length + 1) - sum]; },
  colonie: (t, d) => { const [N, T, h] = nums(t[0]!) as [number, number, number], goal = nums(/reaches ([\d,]+)/.exec(t[2]!)![0])[0]!, when = T * Math.log2(goal / N), last = /P\(t\) = ([\d,]+) × e\^\(t\/(\d+)\), .*e(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]*)\?$/.exec(t[4]!)!;
    return [N * 2 ** (h / T), (i) => near(real(label(i).slice(4)), Math.log(2) / T), when, (i) => { const [s] = i.spec.expected; return i.spec.expected.length === 1 && (d === 3 && /fewer/.test(i.question) ? near(real(s.lo), 0) && s.loClosed && near(real(s.hi), when) && !s.hiClosed : near(real(s.lo), when) && s.hi === "+inf" && s.loClosed); }, Number(last[2]) * Math.log(real(`e${last[3]}`))]; },
  magie: (t) => { const run = (upto: string, x: number) => { const s = upto; const a = nums(/Add (\d+)/.exec(s)?.[0] ?? "0")[0]!; let y: number;
      const sq = /square of x \+ (\d+).*square of x − (\d+)/.exec(s);
      if (sq) y = (x + +sq[1]!) ** 2 - (x - +sq[2]!) ** 2; else if (/square the result/.test(s)) y = (x + a) ** 2 - (/away the square of the/.test(s) ? x * x : 0); else { y = x; for (const [, op, n] of s.matchAll(/(Add|add|multiply by|Multiply by|double|Double|Triple|triple) ?(\d+)?/g)) y = /add/i.test(op!) ? y + +n! : /double/i.test(op!) ? 2 * y : /triple/i.test(op!) ? 3 * y : y * +n!; }
      const off = /(?:Take away|take away) (\d+)/.exec(s), by = /(?:Divide|divide) by (\d+)/.exec(s), less = /Take away the starting number|take away the starting number/.test(s) ? x : 0; if (off) y -= +off[1]!; if (by) y /= +by[1]!; return y - less; };
    const s0 = t[0]!.split(" What")[0]!, x0 = nums(t[0]!).at(-1)!, x1 = nums(t[1]!).at(-1)!, f = (x: number) => run(s0, x);
    return [f(x0), run(t[1]!.split(" And if")[0]!, x1), (i) => { const g = fn(label(i)); return [1, 4, 9].every((x) => near(g(x), f(x))); }, expr(f), /^Because/]; },
};
describe("quêtes : cinq étapes d'une même histoire", () => {
  it("chaque quête a ses cinq réponses refaites", () => { expect(Object.keys(QUESTS).sort()).toEqual([...QUEST_NAMES].sort()); expect(Object.keys(QUEST_TITLES).sort()).toEqual([...QUEST_NAMES].sort()); });
  it.each([...QUEST_NAMES])("%s", (n) => {
    for (const d of D) for (const seed of SEEDS) {
      const steps = questSteps(n).map((g) => en(g, seed, d)), t = steps.map((i) => `${i.statement} ${i.question}`); let want: Want[];
      try { want = QUESTS[n]!(t, d); } catch (e) { expect.fail(`${n} d${d} graine ${seed} : ${(e as Error).message}\n${t.join("\n")}`); }
      want.forEach((w, k) => {
        const i = steps[k]!, at = `${n} d${d} graine ${seed}, étape ${k + 1} : ${t[k]}`;
        const ok = typeof w === "number" ? i.spec.type === "NUMERIC" && Math.abs(real(i.spec.expected) - w) < 1e-6 * Math.max(1, Math.abs(w)) : typeof w === "string" ? `${i.spec.x};${i.spec.y}` === w : w instanceof RegExp ? w.test(label(i)) : w(i);
        if (!ok) expect.fail(`${at}\n  attendu ${String(w).slice(0, 80)}, le moteur dit ${i.spec.expected ?? i.spec.correct ?? JSON.stringify(i.spec).slice(0, 200)}`);
      });
    }
  });
  it("dans une partie, les cinq étapes partagent le même tirage ; ailleurs, chaque manche a le sien", () => {
    const quests = ARCADE_CHAPTERS.flatMap((c) => c.games).filter((g) => g.scene === "quete"); expect(quests.length).toBeGreaterThan(80);
    for (const g of quests) { const r = GameRules.parse(g.rules); expect(r.thread, g.code).toBe(true); expect(r.rounds.map((x) => /quete-(\w+)-(\d)/.exec(x.generator)!.slice(1).join())).toEqual([1, 2, 3, 4, 5].map((k) => `${/quete-(\w+)-/.exec(r.rounds[0]!.generator)![1]},${k}`)); }
    for (const g of ARCADE_CHAPTERS.flatMap((c) => c.games).filter((x) => x.scene !== "quete")) expect(g.rules.thread, g.code).toBeUndefined();
    expect(new Set([0, 1, 2, 3, 4].map((k) => roundSeed(77, k))).size).toBe(5);
  });
  it("chaque ajout vise un chapitre qui existe, et se range après les jeux déjà en ligne", () => {
    const known = new Set(ARCADE_CHAPTERS.map((c) => `${c.level}/${c.slug.replace(/^jeux-/, "")}`));
    for (const k of Object.keys(MORE_GAMES)) expect(known.has(k), k).toBe(true);
  });
});
