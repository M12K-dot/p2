/**
 * Jeux de manipulation : chaque réponse attendue est recalculée à partir de ce
 * que l'élève lit (énoncé anglais), par une autre méthode que le générateur
 * (évaluation numérique, dérivée approchée, intégrale de Simpson, balayage du
 * cercle). On vérifie aussi que chaque partie se gagne sur la grille, que la
 * position de départ n'est jamais déjà la réponse, et la correction des
 * erreurs fréquentes.
 */
import { describe, expect, it } from "vitest";
import { MANIP_NAMES, arcadeKey, generate, grade, type AnswerSpec, type Verdict } from "../src";
import { clean, eq, ev } from "./arcade-oracle";
import { curveFrom, idealBoard, memberOf, valueBoard } from "./board-answers";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const seeds = Array.from({ length: 150 }, (_, k) => 3 + k * 6007);
const D = [1, 2, 3] as const;

const after = (s: string, lead: string) => { const i = s.indexOf(lead); if (i < 0) throw new Error(`« ${lead} » absent de « ${s} »`); return s.slice(i + lead.length); };
const upto = (s: string, stop: RegExp) => s.split(stop)[0]!.trim();
const f = (expr: string) => (x: number) => ev(expr, { x });
/** Coefficients c0, c1, c2 d'une fonction de degré 2 au plus, par trois valeurs. */
const fit = (g: (x: number) => number) => { const a = g(0), b = g(1), c = g(-1); return [a, (b - c) / 2, (b + c) / 2 - a]; };
const nums = (s: string) => (clean(s).match(/-?\d+(?:\/\d+)?/g) ?? []).map((t) => { const [n, d] = t.split("/"); return Number(n) / Number(d ?? 1); });
const deg = (rad: number) => Math.round(((rad * 180) / Math.PI % 360 + 360) % 360);
const simpson = (g: (x: number) => number, a: number, b: number) => { const n = 200, h = (b - a) / n; let s = g(a) + g(b); for (let k = 1; k < n; k++) s += g(a + k * h) * (k % 2 ? 4 : 2); return (s * h) / 3; };
const ABS = (s: string) => s.replace(/\|([^|]+)\|/g, "√(($1)²)");
const holds = (cond: string): ((x: number) => boolean) => {
  const c = ABS(clean(cond));
  if (c.includes(" or ")) { const parts: ((x: number) => boolean)[] = c.split(" or ").map(holds); return (x: number) => parts.some((p) => p(x)); }
  if (c.includes(" and ")) { const parts: ((x: number) => boolean)[] = c.split(" and ").map(holds); return (x: number) => parts.every((p) => p(x)); }
  const m = /^(.*?) ([<>≤≥]) (.*?)(?: ([<>≤≥]) (.*))?$/.exec(c)!;
  const cmp = (l: number, s: string, r: number) => (s === ">" ? l > r + 1e-9 : s === "<" ? l < r - 1e-9 : s === "≥" ? l >= r - 1e-9 : l <= r + 1e-9);
  return (x: number) => cmp(ev(m[1]!, { x }), m[2]!, ev(m[3]!, { x })) && (!m[4] || cmp(ev(m[3]!, { x }), m[4], ev(m[5]!, { x })));
};
const SAMPLE = Array.from({ length: 601 }, (_, k) => (k - 300) / 12);
const sameSet = (want: (x: number) => boolean, got: (x: number) => boolean) => SAMPLE.every((x) => want(x) === got(x)) || "ensembles différents";
/** Complexe : « 1 + i√3 », « (1 + i)(√3 + i) », « (a) ÷ (b) », « (a)² ». */
const cx = (s: string): [number, number] => { const t = clean(s).replace(/ /g, ""); let re = 0, im = 0; for (const m of t.matchAll(/([+-]?)(\d*)(√3)?(i?)(√3)?/g)) { if (!m[0] || m[0] === "+" || m[0] === "-") continue; const v = (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1) * (m[3] || m[5] ? Math.sqrt(3) : 1); if (m[4]) im += v; else re += v; } return [re, im]; };
const argOf = (s: string) => {
  let m = /^\((.+)\)\((.+)\)$/.exec(s); if (m) { const [a, b] = cx(m[1]!), [c, d] = cx(m[2]!); return Math.atan2(a * d + b * c, a * c - b * d); }
  m = /^\((.+)\) ÷ \((.+)\)$/.exec(s); if (m) { const [a, b] = cx(m[1]!), [c, d] = cx(m[2]!); return Math.atan2(b * c - a * d, a * c + b * d); }
  m = /^\((.+)\)²$/.exec(s); if (m) { const [a, b] = cx(m[1]!); return Math.atan2(2 * a * b, a * a - b * b); }
  const [a, b] = cx(s); return Math.atan2(b, a);
};
const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
const SUB = "₀₁₂₃₄₅₆₇₈₉";

/** Ce que l'oracle recalcule : coefficients, ensemble, angles ou barres. */
const ORACLE: Record<string, (st: string, q: string, spec: Any) => Any> = {
  "manip-droite": (st) => fit(f(upto(after(st, "Draw the line y = "), /\.$/))),
  "manip-parallele": (st, q) => {
    const d = fit(f(upto(after(st, "equation y = "), /\. Point/))), [xa, ya] = nums(after(st, "Point A"));
    const m = q.includes("perpendicular") ? -1 / d[1]! : d[1]!;
    return [ya! - m * xa!, m, 0];
  },
  "manip-parabole": (st) => fit(f(upto(after(st, "f(x) = "), /\.$/))),
  "manip-sommet": (st) => fit(f(after(st, "f(x) = "))),
  "manip-tangente": (st) => {
    const g = f(upto(after(st, "f(x) = "), /\. Point/)), [a, b] = nums(after(st, "Point A"));
    if (!eq(g(a!), b!)) return "A n'est pas sur la courbe";
    const m = (g(a! + 1e-5) - g(a! - 1e-5)) / 2e-5;
    return [b! - m * a!, Math.round(m * 1e6) / 1e6, 0];
  },
  "manip-primitive": (st) => {
    const g = f(upto(after(st, "f(x) = "), / with F\(/)), [x0, y0] = nums(after(st, "with F("));
    return fit((x) => y0! + simpson(g, x0!, x));
  },
  "manip-intervalle": (st) => holds(upto(after(st, "such that "), /\.$/)),
  "manip-signe": (st) => holds(upto(after(st, "such that "), /\.$/)),
  "manip-ln": (st) => { const g = f(after(st, "f(x) = ")); return (x: number) => Number.isFinite(g(x)); },
  "manip-cercle": (st) => [deg(ev(upto(after(st, "The angle "), /\.$/)))],
  "manip-radian": (st) => [deg(ev(upto(after(st, "The angle "), /\.$/)))],
  "manip-equation-trigo": (st) => {
    const eqn = upto(after(st, "Solve "), / for x/), [l, r] = eqn.split(" = ");
    const out: number[] = [];
    for (let k = 0; k < 360; k++) if (Math.abs(ev(l!, { x: (k * Math.PI) / 180 }) - ev(r!, { x: (k * Math.PI) / 180 })) < 1e-9) out.push(k);
    return out;
  },
  "manip-argument": (st) => [deg(argOf(after(st, "z = ")))],
  "manip-suite": (st) => {
    const s = clean(st);
    let m = /first term u₀ = (-?\d+) and common difference (-?\d+)/.exec(s);
    if (m) return Array.from({ length: 6 }, (_, n) => +m![1]! + n * +m![2]!);
    m = /with u₀ = (-?\d+) and u₃ = (-?\d+)/.exec(s);
    if (m) { const r = (+m[2]! - +m[1]!) / 3; return Array.from({ length: 6 }, (_, n) => +m![1]! + n * r); }
    m = /common difference (-?\d+), and u([₀-₉]) = (-?\d+)/.exec(s);
    if (m) { const k = SUB.indexOf(m[2]!); return Array.from({ length: 6 }, (_, n) => +m![3]! + (n - k) * +m![1]!); }
    m = /first term u₀ = (\d+) and common ratio (\d+(?:\/\d+)?)/.exec(s);
    if (m) { const q = ev(m[2]!); return Array.from({ length: 6 }, (_, n) => +m![1]! * q ** n); }
    m = /u₀ = (\d+) and, for every n, uₙ₊₁ = 2uₙ - (\d+)/.exec(s);
    if (m) { const v = [+m[1]!]; for (let n = 1; n < 6; n++) v.push(2 * v[n - 1]! - +m[2]!); return v; }
    return `suite illisible : ${st}`;
  },
  "manip-inequation": (st) => holds(upto(after(st, "such that "), /\.$/)),
  "manip-diagramme": (st, q, spec) => {
    const s = clean(st), ans = /Answers: (.+)\.$/.exec(s);
    if (ans) { const xs = ans[1]!.split(", "); return spec.labels.map((l: string) => xs.filter((x) => x === l).length); }
    const v = nums(s.split("Frequencies: ")[1]!);
    return /cumulative/.test(q) ? v.map((_, i) => v.slice(0, i + 1).reduce((a, b) => a + b, 0)) : v;
  },
  "manip-pascal": (st) => { const n = nums(st)[0]!; return Array.from({ length: n + 1 }, (_, k) => choose(n, k)); },
  "manip-chemins": (st) => { const n = nums(st)[0]!; return Array.from({ length: n + 1 }, (_, k) => choose(n, k)); },
};

const agree = (o: Any, s: Any): true | string => {
  if (typeof o === "string") return o;
  if (typeof o === "function") return sameSet(o, memberOf(s));
  const v = valueBoard(s);
  return o.length === v.length && o.every((x: number, i: number) => eq(x, v[i])) ? true : `oracle ${JSON.stringify(o)} / moteur ${JSON.stringify(v)}`;
};

it("chaque manipulation a son oracle", () => { expect(Object.keys(ORACLE).sort()).toEqual([...MANIP_NAMES].sort()); });

describe.each(MANIP_NAMES.map((n) => [n] as const))("%s", (name) => {
  it("réponse recalculée, partie gagnable, départ jamais déjà juste", { timeout: 30_000 }, () => {
    for (const d of D) for (const seed of seeds) {
      const en = generate(arcadeKey(name, "en"), seed, d), s = en.spec as Any, at = `${name} d${d} graine ${seed} : ${en.statement} | ${en.question}`;
      const ok = agree(ORACLE[name]!(en.statement, en.question, s), s);
      if (ok !== true) expect.fail(`${at}\n  ${ok}`);
      // gagnable : une position des pièces donne la réponse, et elle est acceptée
      const r = grade(s as AnswerSpec, idealBoard(s)) as Verdict;
      if (!r.correct) expect.fail(`${at} : position gagnante refusée`);
      // le plateau ne s'ouvre pas sur la réponse
      if (s.type === "CURVE") {
        const c = curveFrom(s.family, s.start[0], s.start[1]);
        if (!c) expect.fail(`${at} : départ dégénéré`);
        const start = grade(s, `${s.start[0].x};${s.start[0].y}|${s.start[1].x};${s.start[1].y}`) as Verdict;
        if (start.correct) expect.fail(`${at} : le départ est déjà la réponse`);
      }
      if (s.type === "BARS") {
        const start = s.expected.map((v: number, i: number) => (s.given[i] ? v : Math.max(s.min, 0)));
        if ((grade(s, start.join(",")) as Verdict).correct) expect.fail(`${at} : barres déjà justes au départ`);
      }
    }
  });
});

describe("correction des manipulations", () => {
  const curve = (target: string[], family: "line" | "parabola" = "parabola") => ({ type: "CURVE", family, grid: { xmin: -6, xmax: 6, ymin: -6, ymax: 6 }, start: [{ x: 0, y: 0 }, { x: 2, y: 1 }], target: { kind: "equals", coeffs: target } });
  // y = 2(x − 1)² − 3 = 2x² − 4x − 1
  const P = curve(["-1", "-4", "2"]);
  const g = (s: Any, a: string, l: "fr" | "en" = "fr") => grade(s, a, l) as Verdict;
  it("parabole : juste, ouverture inversée, mauvais côté, sommet seul", () => {
    expect(g(P, "1;-3|2;-1").correct).toBe(true);
    expect(g(P, "1;-3|0;-1").correct).toBe(true); // n'importe quel second point de la courbe
    const flip = g(P, "1;-3|2;-5"); expect(flip.score).toBe(0.5); expect(flip.feedback).toMatch(/mauvais côté/);
    const side = g(P, "-1;-3|0;-1"); expect(side.correct).toBe(false); expect(side.feedback).toMatch(/décalé/);
    const wide = g(P, "1;-3|2;-2"); expect(wide.score).toBe(0.5); expect(wide.feedback).toMatch(/monter de 2/);
    expect(g(P, "1;-3|2;-1", "en").expected).toBe("y = 2(x − 1)² − 3");
  });
  it("droite : pente juste, ordonnée juste, pente inversée, déplacements inversés", () => {
    const L = curve(["1", "2", "0"], "line"); // y = 2x + 1
    expect(g(L, "0;1|1;3").correct).toBe(true);
    expect(g(L, "0;0|1;2").feedback).toMatch(/pente est la bonne/);
    expect(g(L, "0;1|1;-1").feedback).toMatch(/descend au lieu de monter/);
    expect(g(L, "0;1|2;2").feedback).toMatch(/inversé les deux déplacements/);
  });
  it("pièces impossibles : verticale, parabole plate, hors grille, point de contact déplacé", () => {
    expect(grade(curve(["1", "2", "0"], "line"), "1;1|1;4").status).toBe("unreadable");
    expect(grade(P, "1;-3|3;-3").status).toBe("unreadable");
    expect(grade(P, "1;-3|9;-1").status).toBe("unreadable");
    expect(grade({ ...curve(["1", "2", "0"], "line"), lockFirst: true }, "1;3|2;5").status).toBe("unreadable");
  });
  it("courbe qui doit passer par des points", () => {
    const T = { ...curve([], "parabola"), target: { kind: "through", points: [{ x: "2", y: "1" }, { x: "-2", y: "1" }] } };
    expect(g(T, "0;-3|2;1").correct).toBe(true);
    expect(g(T, "0;5|2;1").correct).toBe(true); // une autre parabole qui passe aussi par les deux points
    const miss = g(T, "1;-3|2;1"); expect(miss.correct).toBe(false); expect(miss.score).toBe(0.25); expect(miss.feedback).toMatch(/\(−2 ; 1\)/);
  });
  const I = (expected: Any[]) => ({ type: "INTERVAL", axis: { min: -6, max: 6, ticks: 1 }, expected });
  it("intervalles : écritures équivalentes, crochets, complémentaire, infini fermé", () => {
    const A = I([{ lo: "-2", hi: "3", loClosed: true, hiClosed: false }]);
    expect(g(A, "[-2;3[").correct).toBe(true);
    expect(g(A, "[-2;1]U]0;3[").correct).toBe(true); // deux morceaux qui se recouvrent
    const br = g(A, "]-2;3]"); expect(br.score).toBe(0.5); expect(br.feedback).toMatch(/crochets/);
    expect(g(A, "]-inf;-2[U[3;+inf[").feedback).toMatch(/contraire/);
    expect(grade(A, "[-inf;3[").status).toBe("unreadable");
    expect(g(A, "[-2;3[", "en").expected).toBe("[−2, 3)");
    const R = I([{ lo: "-inf", hi: "+inf", loClosed: false, hiClosed: false }]);
    expect(g(R, "]-inf;0]U]0;+inf[").correct).toBe(true);
    expect(g(I([]), "∅").correct).toBe(true);
    expect(g(I([]), "[0;1]").correct).toBe(false);
    const half = I([{ lo: "5/2", hi: "+inf", loClosed: false, hiClosed: false }]);
    expect(g(half, "]5/2;+inf[").correct).toBe(true);
    expect(g(half, "]5/2;+inf[").expected).toBe("]5/2 ; +∞[");
  });
  it("cercle : symétries reconnues, solutions manquantes ou en trop", () => {
    const one = { type: "ANGLES", step: 30, expected: [60], many: false };
    expect(g(one, "60").correct).toBe(true);
    expect(g(one, "300").feedback).toMatch(/opposé/);
    expect(g(one, "120").feedback).toMatch(/axe vertical/);
    expect(g(one, "240").feedback).toMatch(/diamétralement/);
    expect(grade(one, "45").status).toBe("unreadable"); // hors des crans
    const two = { type: "ANGLES", step: 15, expected: [60, 300], many: true };
    expect(g(two, "300,60").correct).toBe(true);
    expect(g(two, "60").feedback).toMatch(/il en manque/);
    expect(g(two, "60,300,90").feedback).toMatch(/en trop/);
    expect(g(two, "60,300").expected).toBe("π/3 ; 5π/3");
  });
  it("barres : barres posées ignorées, première barre fausse nommée", () => {
    const B = { type: "BARS", labels: ["u₀", "u₁", "u₂", "u₃"], expected: [3, 5, 7, 9], given: [true, false, false, false], min: 0, max: 12, step: 1 };
    expect(g(B, "0,5,7,9").correct).toBe(true); // la barre posée ne compte pas
    const one = g(B, "3,5,8,9"); expect(one.score).toBe(0.5); expect(one.feedback).toMatch(/u₂/);
    expect(grade(B, "3,5,7").status).toBe("unreadable");
    expect(grade(B, "3,5,7,40").status).toBe("unreadable");
  });
});
