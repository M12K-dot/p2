/**
 * Oracles des compétences de gen-programmes.ts : la réponse est recalculée à
 * partir de l'énoncé anglais, sans importer le moteur.
 */
import { type Oracle, N, clean, each, ev, only, same } from "./arcade-oracle";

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
};
