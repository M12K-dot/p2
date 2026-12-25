/**
 * Oracles de l'arcade : pour chaque type de question, on recalcule la réponse
 * à partir de ce que l'élève VOIT (énoncé anglais, figure), par une méthode
 * différente du générateur : évaluation numérique, énumération, dérivée ou
 * intégrale approchée. Aucun import du moteur ici, exprès.
 */
import { ORACLES_PROGRAMMES } from "./oracle-programmes";

export type Seen = { statement: string; question: string; figure?: any; spec: any; solution: string[] };
export type Oracle = (i: Seen, d: 1 | 2 | 3) => unknown;

// ───────── lecture de l'énoncé ─────────
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUBS = "₀₁₂₃₄₅₆₇₈₉";
export const clean = (s: string) => s.replace(/(?<=\d),(?=\d{3}(?!\d))/g, "").replace(/−/g, "-");
/** Tous les nombres visibles (un « − » collé au nombre est un signe). */
export const N = (s: string) => (clean(s).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

// ───────── petit évaluateur d'expressions, indépendant du moteur ─────────
type V = Record<string, number>;
export function ev(src: string, vars: V = {}): number {
  const s = clean(src).replace(/\s+/g, " ").trim();
  let p = 0;
  const sp = () => { while (s[p] === " ") p++; };
  const at = (t: string) => { sp(); if (s.startsWith(t, p)) { p += t.length; return true; } return false; };
  const sum = (): number => { let v = prod(); for (;;) { if (at("+")) v += prod(); else if (at("-")) v -= prod(); else return v; } };
  const starts = () => { sp(); return p < s.length && /[\d(√a-zπ½α]/i.test(s[p]!); };
  const prod = (): number => { let v = un(); for (;;) { if (at("×") || at("·")) v *= un(); else if (at("÷") || at("/")) v /= un(); else if (starts()) v *= pow(); else return v; } };
  const un = (): number => (at("-") ? -un() : at("+") ? un() : pow());
  const pow = (): number => {
    let v = atom();
    for (;;) {
      if (s[p] === "^") { p++; v = v ** (s[p] === "(" ? paren() : /\d/.test(s[p]!) ? numb() : atom()); continue; }
      let e = ""; while (p < s.length && SUPS.includes(s[p]!)) e += SUPS.indexOf(s[p++]!);
      if (s[p] === "ˣ") { p++; v = v ** vars.x!; }
      if (e) { v = v ** Number(e); continue; }
      return v;
    }
  };
  const paren = () => { p++; const v = sum(); if (!at(")")) throw new Error(`) attendue : ${s} @${p}`); return v; };
  const numb = () => { const m = /^\d+(?:\.\d+)?/.exec(s.slice(p))!; p += m[0].length; return Number(m[0]); };
  const arg = () => { sp(); return s[p] === "(" ? paren() : un0(); };
  const un0 = () => { let v = pow(); while (starts() && s[p] !== "(") v *= pow(); return v; };
  const atom = (): number => {
    sp();
    if (s[p] === "(") return paren();
    if (/\d/.test(s[p] ?? "")) return numb();
    for (const [n, f] of [["sin", Math.sin], ["cos", Math.cos], ["ln", Math.log]] as const) if (s.startsWith(n, p)) { p += n.length; return f(arg()); }
    if (s.startsWith("log", p)) { p += 3; let b = ""; while (SUBS.includes(s[p]!)) b += SUBS.indexOf(s[p++]!); return Math.log(arg()) / Math.log(Number(b)); }
    const c = s[p++]!;
    if (c === "√") return Math.sqrt(s[p] === "(" ? paren() : atom());
    if (c === "π") return Math.PI;
    if (c === "½") return 0.5;
    if (c in vars) return vars[c]!;
    if (c === "e") return Math.E;
    throw new Error(`« ${c} » inattendu dans « ${s} »`);
  };
  const v = sum(); sp();
  if (p < s.length) throw new Error(`reste « ${s.slice(p)} » dans « ${s} »`);
  return v;
}
export const eq = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const close = (a: number, b: number, e = 1e-4) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
/** Deux expressions égales partout où elles existent. */
export const same = (f: string, g: string, v = "x", at = [0.37, 1.23, 2.71, 5.9, -1.4, -3.3]) => {
  let n = 0;
  for (const x of at) { const a = ev(f, { [v]: x }), b = ev(g, { [v]: x }); if (!Number.isFinite(a) || !Number.isFinite(b)) continue; n++; if (!close(a, b, 1e-7)) return false; }
  if (n < 2) throw new Error(`trop peu de points : ${f} / ${g}`);
  return true;
};
const deriv = (f: (x: number) => number, x: number) => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4;
const isDeriv = (F: string, f: string) => { let n = 0; for (const x of [0.37, 1.23, 2.71, 1.9, 5.3, 7.1, 9.3, -1.4, -2.2, -4.6, -5.7]) { const a = deriv((t) => ev(F, { x: t }), x), b = ev(f, { x }); if (!Number.isFinite(a) || !Number.isFinite(b)) continue; n++; if (!close(a, b, 1e-4)) return false; } if (n < 2) throw new Error(`trop peu de points : ${F} / ${f}`); return true; };
const body = (s: string) => s.split(/ = /).slice(1).join(" = ");
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const vec = (s: string) => (clean(s).match(/\((-?\d+(?:, -?\d+)+)\)/g) ?? []).map((v) => v.slice(1, -1).split(", ").map(Number));
/** Racines entières ou demi-entières… d'une fonction, par balayage fin. */
const scan = (f: (x: number) => number, lo = -60, hi = 60, den = 60) => { const out: number[] = []; for (let k = lo * den; k <= hi * den; k++) if (Math.abs(f(k / den)) < 1e-7) out.push(k / den); return out; };
/** QCM : l'étiquette qui vérifie le critère doit être la bonne, et la seule. */
export const only = (i: Seen, ok: (label: string) => boolean) => { const good = i.spec.options.filter((o: any) => ok(o.label)); return good.length === 1 && good[0].id === i.spec.correct ? "ok" : `QCM : ${good.map((g: any) => g.label).join(" | ") || "aucune"} pour ${i.statement} / ${i.question}`; };
/** Paires, tris : chaque ligne, et elle seule, va avec sa réponse. */
export const each = (i: Seen, ok: (left: string, right: string) => boolean) => {
  for (const p of i.spec.parts) { const good = p.spec.options.filter((o: any) => ok(p.label, o.label)); if (good.length !== 1 || good[0].id !== p.spec.correct) return `« ${p.label} » : ${good.map((g: any) => g.label).join(" | ") || "rien"}`; }
  return "ok";
};
const labels = (i: Seen) => i.spec.items.map((x: any) => [x.id, x.label] as [string, string]);
const sorted = (i: Seen, f: (l: string) => number, desc = false) => labels(i).sort((a: any, b: any) => (desc ? -1 : 1) * (f(a[1]) - f(b[1]))).map((x: any) => x[0]);
/** Ensemble décrit par « −3 < x ≤ 4 », « x < 1 or x > 2 » ou un crochet. */
const inside = (set: string, x: number): boolean => {
  const s = clean(set);
  if (s.includes(" or ")) return s.split(" or ").some((t) => inside(t, x));
  let m = /^(\S+) ([<≤]) x ([<≤]) (\S+)$/.exec(s);
  if (m) return (m[2] === "<" ? +m[1]! < x : +m[1]! <= x) && (m[3] === "<" ? x < +m[4]! : x <= +m[4]!);
  m = /^x ([<≤>≥]) (\S+)$/.exec(s);
  if (m) { const b = +m[2]!; return m[1] === "<" ? x < b : m[1] === "≤" ? x <= b : m[1] === ">" ? x > b : x >= b; }
  m = /^([[\]])(\S+), (\S+)([[\]])$/.exec(s);
  if (m) { const v = (t: string) => (t === "+∞" ? Infinity : t === "-∞" ? -Infinity : Number(t)); return (m[1] === "[" ? x >= v(m[2]!) : x > v(m[2]!)) && (m[4] === "]" ? x <= v(m[3]!) : x < v(m[3]!)); }
  throw new Error(`ensemble illisible : ${set}`);
};
const SAMPLE = Array.from({ length: 241 }, (_, k) => (k - 120) / 4);
const setIs = (label: string, ok: (x: number) => boolean) => SAMPLE.every((x) => inside(label, x) === ok(x));
const cmp = (l: number, s: string, r: number) => (s === ">" ? l > r + 1e-9 : s === "<" ? l < r - 1e-9 : s === "≥" ? l >= r - 1e-9 : l <= r + 1e-9);
const solveIneq = (st: string) => { const m = /^(.*) ([<>≤≥]) (.*)$/.exec(st)!; return (x: number) => cmp(ev(m[1]!, { x }), m[2]!, ev(m[3]!, { x })); };
const count = (n: number, f: (i: number) => boolean) => { let c = 0; for (let i = 0; i < n; i++) if (f(i)) c++; return c; };
const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
/** Nombre complexe lu « 3 − 2i ». */
type C = [number, number];
const cx = (s: string): C => { const t = clean(s).replace(/ /g, ""); let re = 0, im = 0; for (const m of t.matchAll(/([+-]?)(\d*)(√3)?(i?)(√3)?/g)) { if (!m[0] || m[0] === "+" || m[0] === "-") continue; const v = (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1) * (m[3] || m[5] ? Math.sqrt(3) : 1); if (m[4]) im += v; else re += v; } return [re, im]; };
const mul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const simpson = (f: (x: number) => number, a: number, b: number) => { const n = 200, h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += f(a + k * h) * (k % 2 ? 4 : 2); return (s * h) / 3; };
const PLACE: Record<string, number> = { units: 0, tens: 1, hundreds: 2, thousands: 3, "ten thousands": 4, "hundred thousands": 5, millions: 6, "ten millions": 7 };
const UNIT: Record<string, number> = { km: 1e6, hm: 1e5, dam: 1e4, m: 1e3, dm: 100, cm: 10, mm: 1, kg: 1e6, hg: 1e5, dag: 1e4, g: 1e3, dg: 100, cg: 10, mg: 1, hL: 1e5, daL: 1e4, L: 1e3, dL: 100, cL: 10, mL: 1, "km²": 1e12, ha: 1e10, "m²": 1e6, "dm²": 1e4, "cm²": 100 };
const spread = (head: string[], row: string[]) => head.slice(1).flatMap((h, k) => Array(Number(row[k + 1])).fill(Number(h)) as number[]);
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
const med = (x: number[]) => { const s = [...x].sort((a, b) => a - b), n = s.length; return (s[(n - 1) >> 1]! + s[n >> 1]!) / 2; };
const cells = (row: string[]) => row.slice(1).map((x) => ev(x));
const mat = (s: string) => (clean(s).match(/\[[^\]]+\|[^\]]+\]/g) ?? []).map((m) => m.slice(1, -1).split(/[|\s]+/).filter(Boolean).map(Number)).filter((m) => m.every(Number.isFinite));

// ───────── un oracle par type de question ─────────
export const ORACLES: Record<string, Oracle> = {
  ...ORACLES_PROGRAMMES,
  // calcul mental : le texte affiché est évalué tel quel ; l'estimation gagnante est la plus proche de la valeur exacte
  "calcul-mental": (i) => { const t = i.statement.replace(" = ?", ""), m = /^(\d+)% of (\d+)$/.exec(t); return m ? (+m[1]! * +m[2]!) / 100 : ev(t); },
  estimation: (i) => { const v = ev(i.statement.replace(" = ?", "")), gap = (l: string) => Math.abs(ev(l) - v), best = Math.min(...i.spec.options.map((o: any) => gap(o.label))); return only(i, (l) => gap(l) === best); },
  // nombres
  numeration: (i, d) => { const n = String(N(i.statement)[0]); const w = /(?:the|whole) ([a-z ]+?) (?:place|does)/.exec(i.question)![1]!; const p = PLACE[w]!; return d < 3 ? Number(n[n.length - 1 - p]) : Math.floor(Number(n) / 10 ** p); },
  operations: (i, d) => { if (d < 3) return ev(i.statement); const [a, b] = N(i.statement) as [number, number]; return [Math.trunc(a / b), a % b]; },
  priorites: (i) => ev(i.statement),
  "decimaux-ranger": (i) => sorted(i, (l) => ev(l), /largest first/.test(i.question)),
  "decimaux-calcul": (i) => ev(i.statement),
  "fraction-figure": (i, d) => { const f = i.figure; if (d === 1) return f.shaded / f.total; if (d === 2) { for (let b = 1; ; b++) { const a = (f.shaded * b) / f.total; if (eq(a, Math.round(a))) return [Math.round(a), b]; } } const [, p, r] = /show (\d+)\/(\d+)/.exec(i.question)!; return (f.total * +p!) / +r!; },
  "fraction-egales": (i) => each(i, (a, b) => eq(ev(a), ev(b))),
  "fraction-calcul": (i) => { const [a, op, b] = i.statement.split(" ") as [string, string, string]; const x = ev(a), y = ev(b); return op === "+" ? x + y : op === "−" ? x - y : op === "×" ? x * y : x / y; },
  "fraction-ranger": (i) => sorted(i, (l) => ev(l)),
  "fraction-quantite": (i, d) => { const t = clean(i.statement), f = ev(/\d+\/\d+/.exec(t)![0]), n = Number(/(\d+) FCFA/.exec(t)![1]); return d < 3 ? n * f : n / f; },
  conversion: (i) => { const [, v, a, b] = /^([\d,.]+) (\S+) = … (\S+)$/.exec(i.statement)!; return (ev(v!) * UNIT[a!]!) / UNIT[b!]!; },
  duree: (i, d) => { const h = [...i.statement.matchAll(/(\d+):(\d\d)/g)].map((m) => +m[1]! * 60 + +m[2]!); const v = d === 3 ? h[1]! - h[0]! : h[0]! + Number(/(\d+) h /.exec(i.statement)?.[1] ?? 0) * 60 + Number(/(\d+) min/.exec(i.statement)![1]); return [Math.floor(v / 60), v % 60]; },
  "perimetre-aire": (i) => {
    if (i.figure?.kind === "rect") { const w = N(i.figure.labels.w)[0]!, h = N(i.figure.labels.h)[0]!; return /perimeter|fence|around/i.test(i.question + i.statement) ? 2 * (w + h) : w * h; }
    const n = N(i.statement.replace(/m²/g, "")); return /triang/.test(i.statement) ? (n[0]! * n[1]!) / 2 : /perimeter/i.test(i.statement) ? n[0]! / 2 - n[1]! : n[0]! / n[1]!;
  },
  commerce: (i, d) => { const n = N(i.statement); if (d === 3) return n[0]! * n[2]! - n[1]!; const gain = d === 1 ? n[1]! - n[0]! : n[2]! - n[0]! - n[1]!; return /loss/.test(i.question) ? -gain : gain; },
  pourcentage: (i, d) => { const n = N(i.statement); return d === 1 ? (n[0]! / 100) * n[1]! : d === 2 ? n[0]! * (1 + (/down|falls|reduced/.test(i.statement) ? -1 : 1) * n[1]! / 100) : (n[1]! / n[0]!) * 100; },
  partage: (i, d) => { const n = N(i.statement); if (d === 1) return mean(n.slice(1)); if (d === 2) return n[3]! * 3 - n[0]! - n[1]!; const u = n[0]! / (n[1]! + n[2]!); return [u * n[1]!, u * n[2]!]; },
  relatifs: (i) => ev(i.statement),
  "relatifs-ranger": (i) => sorted(i, (l) => ev(l)),
  divisibilite: (i) => { const k = Number(/divisible by (\d+)/.exec(i.statement)![1]); return each(i, (n, b) => (N(n)[0]! % k === 0) === !b.startsWith("Not")); },
  premiers: (i, d) => { if (d < 3) return each(i, (n, b) => (count(+n, (k) => +n % (k + 1) === 0) === 2) === (b === "Prime")); let n = N(i.statement)[0]!; const e = [2, 3, 5].map((p) => { let k = 0; while (n % p === 0) { n /= p; k++; } return k; }); return n === 1 ? e : "reste"; },
  "pgcd-ppcm": (i, d) => { const [a, b] = N(i.statement) as [number, number]; let g = Math.min(a, b); while (a % g || b % g) g--; let m = Math.max(a, b); while (m % a || m % b) m++; return d < 3 ? [g, m] : [g, a / g, b / g]; },
  proportion: (i, d) => { const n = N(i.statement); if (d === 3) return (n[1]! * n[2]!) / 100_000; return (n[1]! / n[0]!) * N(i.question)[0]!; },
  angles: (i, d) => { const n = N(i.statement); if (d === 1) { const k = (i.figure.labels as string[]).flatMap((l) => (l.includes("?") ? [] : N(l))); return 180 - k[0]! - k[1]!; } return d === 2 ? (180 - n[0]!) / 2 : (180 - n[0]!) / (1 + n[1]!); },
  repere: (i, d) => { const [[x, y]] = vec(i.statement) as [[number, number]]; return d < 3 ? [x, y] : /x-axis/.test(i.question) ? [x, -y] : /y-axis/.test(i.question) ? [-x, y] : [-x, -y]; },
  diagramme: (i, d) => { const { labels: l, values: v } = i.figure; return d === 1 ? v[l.findIndex((x: string) => i.question.includes(x))] : d === 2 ? Math.max(...v) - Math.min(...v) : mean(v); },
  "quelle-operation": (i) => each(i, (t, calc) => { const n = N(t); const v = /form teams/.test(t) ? n[0]! / n[1]! : /exercise book/.test(t) ? N(t.replace("One", ""))[0]! * n[1]! : /remain/.test(t) ? n[1]! - n[0]! : /hens/.test(t) ? n[0]! + n[1]! : /boxes/.test(t) ? n[0]! * n[1]! - n[2]! : (n[0]! + n[1]!) / n[2]!; return eq(ev(calc), v) && N(calc.replace(/− /g, "")).sort().join() === n.filter((x) => x !== 0).sort().join(); }),
  // collège
  puissances: (i) => { const [l, r] = i.statement.split(" = ") as [string, string]; return Math.round((Math.log(ev(l)) / Math.log(N(r)[0]!)) * 1e6) / 1e6; },
  "notation-scientifique": (i) => { const v = ev(i.statement.split(" = ")[0]!); const n = Math.floor(Math.log10(v) + 1e-12); return [v / 10 ** n, n]; },
  radicaux: (i, d) => { const [l, r] = i.statement.split(" = ") as [string, string]; const v = ev(l); if (d === 3) return v / Math.sqrt(N(r)[0]!); const n = Math.round(v * v); for (let a = 99; ; a--) if (n % (a * a) === 0) return [a, n / (a * a)]; },
  developper: (i, d) => { const f = (x: number) => ev(i.statement.split(" = ")[0]!, { x }); const c = f(0); if (d === 1) return [f(1) - c, c]; const a = (f(1) + f(-1) - 2 * c) / 2; return [a, f(1) - a - c, c]; },
  factoriser: (i) => each(i, (a, b) => same(a, b)),
  "equation-1": (i) => { const [l, r] = i.statement.split(" = ") as [string, string]; const f = (x: number) => ev(l, { x }) - ev(r, { x }); return f(0) / (f(0) - f(1)); },
  "erreur-equation": (i) => { const e = /solves (.*?)\. /.exec(i.statement)![1]!; const sol = ORACLES["equation-1"]!({ ...i, statement: e }, 1) as number; return only(i, (l) => { const [a, b] = l.split(" = ") as [string, string]; return !eq(ev(a, { x: sol }), ev(b, { x: sol })); }); },
  "equation-produit": (i) => { const [l, r] = i.statement.split(" = ") as [string, string]; return new Set(scan((x) => ev(l, { x }) - ev(r, { x }), -20, 20)); },
  inequation: (i) => { const f = solveIneq(i.statement); return only(i, (l) => setIs(l, f)); },
  systeme: (i) => { const E = i.statement.split(/\s+and\s+/).map((e) => { const [l, r] = e.split(" = ") as [string, string]; const f = (x: number, y: number) => ev(l, { x, y }); return [f(1, 0), f(0, 1), ev(r)]; }); const s: number[][] = []; for (let x = -20; x <= 20; x++) for (let y = -20; y <= 20; y++) if (E.every(([a, b, k]) => eq(a! * x + b! * y, k!))) s.push([x, y]); return s.length === 1 ? s[0] : s; },
  "systeme-marche": (i) => { const [a, b, s, e, f, t] = N(i.statement) as number[]; const out: number[][] = []; for (let x = 50; x <= 2000; x += 50) { const y = (s! - a! * x) / b!; if (y > 0 && eq(e! * x + f! * y, t!)) out.push([x, y]); } return out.length === 1 ? out[0] : out; },
  pythagore: (i) => { const l = i.figure.labels; return l.hyp === "?" ? Math.hypot(+l.base, +l.height) : Math.sqrt((+l.hyp) ** 2 - (+l.base) ** 2); },
  thales: (i, d) => { const g = (k: string) => Number(new RegExp(`${k} = (\\d+)`).exec(i.statement)?.[1]); const k = g("AM") / g("AB"); return d === 1 ? g("MN") / k : /MN\?/.test(i.question) ? g("BC") * k : /AC\?/.test(i.question) ? g("AN") / k : g("AN") / k - g("AN"); },
  "trigo-rapport": (i, d) => { if (d === 3) { const [, f, r] = /(cos|sin|tan) α = (\S+)\./.exec(i.statement)!; void f; return ev(r!) * Number(/is (\d+) cm/.exec(i.statement)![1]); } const { base, height } = i.figure, a = Math.atan2(height, base), l = i.figure.labels; if (!eq(Math.hypot(+l.base, +l.height), +l.hyp)) return "triangle impossible"; return i.question.includes("cos") ? Math.cos(a) : i.question.includes("sin") ? Math.sin(a) : Math.tan(a); },
  "angle-cercle": (i, d) => { if (d < 3) { const l = i.figure.labels; return l.center === "?" ? 2 * N(l.inscribed)[0]! : N(l.center)[0]! / 2; } const n = N(i.statement)[0]!; return [360 / n, ((n - 2) * 180) / n]; },
  stats: (i, d) => { const x = d < 3 ? N(i.statement).slice(1) : spread(i.figure.head, i.figure.rows[0]); if (d === 3 && x.length !== 20) return "effectif"; return d < 3 ? [mean(x), med(x), Math.max(...x) - Math.min(...x)] : [mean(x), med(x)]; },
  proba: (i, d) => { const n = N(i.statement); if (d === 1) return n[0]! / (n[0]! + n[1]! + n[2]!); if (d === 2) return (n[0]! + n[2]!) / (n[0]! + n[1]! + n[2]!); const k = N(i.question)[0]!; let f = 0; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) if (/at least/.test(i.question) ? a + b >= k : a + b === k) f++; return f / 36; },
  "affine-image": (i, d) => { if (d === 3) { const [u, fu, v, fv] = N(i.statement.replace(/^.*with/, "")) as [number, number, number, number]; const a = (fv - fu) / (v - u); return [a, fu - a * u]; } const f = (x: number) => ev(body(i.statement), { x }); if (d === 1) return f(N(i.question)[0]!); const y = N(i.question)[0]!; return (y - f(0)) / (f(1) - f(0)); },
  "droite-lecture": (i) => { const [b, a] = i.figure.curves[0].poly; if (!i.figure.points.every((p: any) => eq(a * p.x + b, p.y) && Number.isInteger(p.x) && Number.isInteger(p.y) && Math.abs(p.y) <= 6)) return "points illisibles"; return only(i, (l) => [0, 1, 5].every((x) => eq(ev(body(l), { x }), a * x + b))); },
  volume: (i, d) => { if (d === 1) { const l = i.figure.labels; return +l.l * +l.w * +l.h; } const [a, h] = N(i.statement) as [number, number]; return d === 2 ? a * a * h : (a * a * h) / 3; },
  bases: (i, d) => { const [a, b] = N(i.statement); return d < 3 ? parseInt(String(a), b) : Number(a!.toString(N(i.statement)[1]!)); },
  ensembles: (i, d) => { if (d === 1) { const f = i.figure; return +f.onlyA + +f.both + +f.onlyB; } const [T, a, b, o] = N(i.statement) as [number, number, number, number]; const x = a + b - (T - o); return d === 2 ? x : [x, a - x]; },
  variation: (i) => { const n = N(i.statement), t = N(i.question).at(-1)!; if (/workers/.test(i.statement)) return (n[0]! * n[1]!) / N(i.question)[0]!; return /square/.test(i.statement) ? (n[1]! / n[0]! ** 2) * t * t : (n[1]! / n[0]!) * t; },
  formule: (i) => { const x = /Make (\S+) the/.exec(i.question)![1]!; const V: V = { t: 1.7, u: 2.3, a: 0.8, L: 3.1, b: 2.9, c: 1.1, A: 4.3, h: 1.9, V: 7.7, E: 5.3, m: 1.3, v: 3.7, y: 6.1, T: 9.7, g: 2.1, r: 1.5, P: 41, x: 4.7, f: 0.9 }; const S = i.statement.replace("ax +", "a·x +").replace("bx", "b·x"); const [l, r] = S.split(" = ") as [string, string]; return only(i, (o) => { const w = ev(o.split(" = ")[1]!, V); if (!Number.isFinite(w)) return false; const W = { ...V, [x]: w }; return close(ev(l, W), ev(r, W), 1e-9); }); },
  "distance-milieu": (i, d) => { const [[a, b], [e, f]] = vec(i.statement) as [[number, number], [number, number]]; return d === 1 ? [(a + e) / 2, (b + f) / 2] : Math.hypot(e - a, f - b); },
  "vecteur-point": (i, d) => { const [A, u, v] = vec(i.statement) as number[][]; const k = d === 2 ? ({ "−u": -1, "2u": 2, "−2u": -2 } as V)[/equals (\S+?)\.$/.exec(i.question)![1]!]! : 1; return [0, 1].map((j) => A![j]! + k * u![j]! + (d === 3 ? v![j]! : 0)); },
  "reels-ranger": (i) => sorted(i, (l) => ev(l)),
  "tri-fonctions": (i) => each(i, (f, b) => { const g = (x: number) => ev(body(f), { x }); const aff = eq(g(2) - g(1), g(5) - g(4)) && eq(g(7) - g(4), 3 * (g(2) - g(1))); const lin = aff && eq(g(2), 2 * g(1)); return b === (lin ? "Proportional" : aff ? "Linear, not proportional" : "Neither"); }),
  expression: (i) => ev(body(i.statement), { x: N(i.question)[0]! }),
  reduire: (i) => { const f = (x: number) => ev(i.statement.split(" = ")[0]!, { x }); return [f(1) - f(0), f(0)]; },
  interets: (i, d) => { const s = N(i.statement), [C, t] = s as [number, number]; if (d === 1) return (C * t * s[2]!) / 100; let v = C; for (let k = 0; k < N(i.question)[0]!; k++) v += (v * t) / 100; return v; },
  // lycée
  intervalles: (i, d) => { if (d < 3) return each(i, (a, b) => SAMPLE.every((x) => inside(a, x) === inside(b, x))); const [I, J] = i.statement.split(/\s{3}/).map((x) => x.split(" = ")[1]!) as [string, string]; const f = i.question.includes("∩") ? (x: number) => inside(I, x) && inside(J, x) : (x: number) => inside(I, x) || inside(J, x); return only(i, (l) => setIs(l, f)); },
  "courbe-reference": (i) => { const c = i.figure.curves[0].poly as number[], f = (x: number) => c.reduce((s, k, j) => s + k * x ** j, 0); if (!i.figure.points.every((p: any) => eq(f(p.x), p.y))) return "point hors courbe"; return only(i, (l) => [-2, -1, 0, 1, 3].every((x) => eq(ev(l, { x }), f(x)))); },
  colinearite: (i) => { const [u] = vec(i.statement) as [[number, number]]; return each(i, (v, b) => { const [w] = vec(v) as [[number, number]]; return eq(Math.abs(Math.sin(Math.atan2(w[1], w[0]) - Math.atan2(u[1], u[0]))), 0) === (b === "Parallel to u"); }); },
  "suite-terme": (i, d) => { const s = clean(i.statement); if (d === 1) { const [u, k] = N(s.replace(/u₀/g, "")) as [number, number]; let v = u; for (let n = 0; n < N(i.question)[0]!; n++) v = /arithmetic/.test(s) ? v + k : v * k; return v; } if (d === 2) { const [p, up, q, uq] = N(s.replace(/u₁/g, "")) as [number, number, number, number]; const r = (uq - up) / (q - p); return [r, up - (p - 1) * r]; } let u = Number(/u₀ = (-?\d+)/.exec(s)![1]); const f = /uₙ₊₁ = (.*?) for/.exec(s)![1]!.replace("uₙ", "x"); for (let k = 0; k < 4; k++) u = ev(f, { x: u }); return u; },
  "suite-nature": (i, d) => each(i, (l, b) => { let t: number[]; if (d < 3) t = N(l.replace(", …", "")); else { const f = body(l).split(", ")[0]!; if (l.startsWith("uₙ₊₁")) { t = [/u₀ = (\d+)/.test(l) ? 1 : 3]; for (let k = 0; k < 4; k++) t.push(ev(f.replace("uₙ", "x"), { x: t.at(-1)! })); } else t = [0, 1, 2, 3, 4].map((n) => ev(f.replace("ⁿ", "^n"), { n })); } const ar = t.every((x, k) => k < 2 || eq(x - t[k - 1]!, t[1]! - t[0]!)), ge = t.every((x, k) => k < 2 || eq(x * t[0]!, t[k - 1]! * t[1]!)) && t[0] !== 0; if (ar && ge) return false; return b === (ar ? "Arithmetic" : ge ? "Geometric" : "Neither"); }),
  "suite-somme": (i, d) => { const [a, b, , l] = N(i.statement) as [number, number, number, number]; let s = 0, n = 0; if (d < 3) for (let x = a; x <= l; x += b - a) { s += x; n++; } else for (let x = a; x <= l; x *= b / a) { s += x; n++; } return d === 1 ? s : [n, s]; },
  "derivee-poly": (i, d) => { const f = (x: number) => ev(body(i.statement), { x }), g = (x: number) => Math.round(deriv(f, x) * 1000) / 1000; if (d === 3) return g(N(i.question)[0]!); if (d === 1) return [g(1) - g(0), g(0)]; const a = (g(1) + g(-1) - 2 * g(0)) / 2; return [a, g(1) - a - g(0), g(0)]; },
  tangente: (i) => { const f = (x: number) => ev(body(i.statement), { x }), x = N(i.question)[0]!, m = Math.round(deriv(f, x) * 1000) / 1000; return [m, f(x) - m * x]; },
  extremum: (i, d) => { const f = (x: number) => ev(body(i.statement), { x }); const P = Array.from({ length: 41 }, (_, k) => k - 20), max = P.filter((x) => f(x) > f(x - 0.1) && f(x) > f(x + 0.1)), min = P.filter((x) => f(x) < f(x - 0.1) && f(x) < f(x + 0.1)); if (d === 3) return [max[0], min[0]]; const x = (/maximum/.test(i.question) ? max : min)[0]!; return [x, f(x)]; },
  "derivee-composee": (i) => only(i, (l) => isDeriv(body(i.statement), l)),
  denombrement: (i, d) => {
    const n = N(i.statement); if (d === 3) return choose(n[0]!, n[2]!) * choose(n[1]!, n[3]!);
    const t = i.statement; let list = 0; const kinds = /committee/.test(t) ? "A" : /team/.test(t) ? "C" : /code/.test(t) ? "L" : "P";
    const [k, m] = kinds === "P" ? [n[0]!, n[0]!] : [n[0]!, n[1]!]; const go = (left: number, last: number, used: number): void => { if (!left) { list++; return; } for (let x = 0; x < m; x++) { if (kinds !== "L" && used & (1 << x)) continue; if (kinds === "C" && x < last) continue; go(left - 1, x, used | (1 << x)); } }; go(k, -1, 0); return list;
  },
  "denombrement-outil": (i) => each(i, (t, b) => (b.startsWith("Repeats") ? /repeats allowed|multiple-choice/ : b.startsWith("Ordered") ? /First, second|Chair/ : /picked|hand of/).test(t)),
  "cercle-trigo": (i, d) => { if (d < 3) return only(i, (l) => eq(ev(l), (i.figure.deg * Math.PI) / 180)); let a = ev(/angle (.*)\.$/.exec(i.statement)![1]!); if (a > -Math.PI && a <= Math.PI) return "déjà principale"; while (a > Math.PI + 1e-9) a -= 2 * Math.PI; while (a <= -Math.PI + 1e-9) a += 2 * Math.PI; return only(i, (l) => eq(ev(l), a)); },
  "valeurs-trigo": (i) => each(i, (a, b) => Math.abs(ev(a) - ev(b)) < 1e-9),
  scalaire: (i, d) => { if (d === 1) { const [u, v] = vec(i.statement) as [number[], number[]]; return u[0]! * v[0]! + u[1]! * v[1]!; } const n = N(i.statement); if (d === 2) return (-n[1]! * n[2]!) / n[0]!; const [a, b, t] = n as [number, number, number], r = (t * Math.PI) / 180, s = [a + b * Math.cos(r), b * Math.sin(r)]; return [a * b * Math.cos(r), s[0]! ** 2 + s[1]! ** 2]; },
  "signe-trinome": (i) => { const f = solveIneq(i.statement); return only(i, (l) => setIs(l, f)); },
  "somme-produit": (i, d) => { const eqn = d === 1 ? null : /([^.]*x²[^=]*) = 0/.exec(i.statement.replace(/^.*roots of /, ""))![1]!; const [S, P] = N(i.statement); const r = d === 1 ? scan((x) => x * (S! - x) - P!, -20, 20, 1) : scan((x) => ev(eqn!, { x }), -20, 20, 1); if (r.length !== 2) return "racines"; return d === 1 ? new Set(r) : d === 2 ? [r[0]! + r[1]!, r[0]! * r[1]!] : [r[0]! ** 2 + r[1]! ** 2, 1 / r[0]! + 1 / r[1]!]; },
  evolutions: (i, d) => { let v = 1; for (const m of i.statement.matchAll(/goes (up|down) by (\d+)%/g)) v += (v * (m[1] === "up" ? 1 : -1) * +m[2]!) / 100; return d === 1 ? v : d === 2 ? (v - 1) * 100 : N(i.statement)[1]! / v; },
  limites: (i, d) => { const w = /tends to (\S+)\?/.exec(i.question)![1]!, f = (x: number) => ev(body(i.statement), { x }); let v: number; if (d === 3) { const a = N(w)[0]!; v = f(a + (w.endsWith("⁺") ? 1e-9 : -1e-9)); } else v = f(w.startsWith("+") ? 1e9 : -1e9); const L = Math.abs(v) > 1e6 ? (v > 0 ? "+∞" : "−∞") : v; return only(i, (l) => (typeof L === "string" ? l === L : !l.includes("∞") && Math.abs(ev(l) - L) < 1e-5)); },
  "ln-simplifier": (i, d) => { if (d === 1) return ev(body(i.statement)); if (d === 2) { const [n, a, b] = N(i.statement) as [number, number, number]; let m = n, p = 0, r = 0; while (m % a === 0) { m /= a; p++; } while (m % b === 0) { m /= b; r++; } return m === 1 ? [p, r] : "reste"; } return Math.exp(ev(/A = (.*) = ln K/.exec(i.statement)![1]!)); },
  "ln-exp-equation": (i, d) => { const [l, r] = i.statement.split(" = ") as [string, string]; const g = (x: number) => (d === 1 ? ev(l, { x }) / ev(r, { x }) - 1 : ev(l, { x }) - ev(r, { x })); if (d === 3) { const roots = Array.from({ length: 14 }, (_, k) => k + 1).filter((k) => Math.abs(g(Math.log(k))) < 1e-7); return only(i, (o) => { if (o === "No solution") return roots.length === 0; const v = o.replace(/x = /g, "").split(" or ").map((t) => ev(t)); return v.length === roots.length && v.every((x) => Math.abs(g(x)) < 1e-7); }); } const s = d === 1 ? scan((x) => { const v = g(x); return Number.isFinite(v) ? v : 1; }, -15, 15) : Array.from({ length: 40 }, (_, k) => k - 20).filter((x) => { const v = g(x); return Number.isFinite(v) && Math.abs(v) < 1e-9; }); return s.length === 1 ? s[0] : s; },
  primitive: (i, d) => { if (d === 1) { const f = (x: number) => ev(body(i.statement), { x }); return [(f(1) - f(0)) / 2, f(0), Number(/F\(0\) = (-?\d+)/.exec(clean(i.question))![1])]; } return only(i, (l) => isDeriv(l, body(i.statement))); },
  integrale: (i, d) => { if (d === 3) { const c = i.figure.curves[0].poly as number[], f = (x: number) => c.reduce((s, k, j) => s + k * x ** j, 0), [a, b] = N(/at (.*)\.$/.exec(i.statement)![1]!) as [number, number]; if (!eq(f(a), 0) || !eq(f(b), 0) || !same(/y = (.*) meets/.exec(i.statement)![1]!, c.map((k, j) => `(${k})*`.replace("*", "×") + `x^${j}`).join("+"))) return "figure"; return simpson(f, a, b); } const [, e, a, b] = /∫ \((.*)\) dx, from (\S+) to (\S+)$/.exec(i.statement)!; return simpson((x) => ev(e!, { x }), ev(a!), ev(b!)); },
  "complexe-point": (i, d) => { const s = i.statement; if (d === 1) return cx(body(s)); if (s.includes("z̄")) { const [a, b] = cx(/z = (.*?), w/.exec(s)![1]!); return [a, -b]; } const p = [...s.matchAll(/\(([^()]*)\)/g)].map((m) => cx(m[1]!)); return s.includes("w = i(") ? mul([0, 1], p[0]!) : s.includes(") + (") ? [p[0]![0] + p[1]![0], p[0]![1] + p[1]![1]] : mul(p[0]!, p[1]!); },
  "complexe-calcul": (i, d) => { const [a, b] = [...i.statement.matchAll(/\(([^()]*)\)/g)].map((m) => cx(m[1]!)) as [C, C]; if (d < 3) return mul(a, b); const n = b[0] ** 2 + b[1] ** 2, r = mul(a, [b[0], -b[1]]); return [r[0] / n, r[1] / n]; },
  "module-argument": (i, d) => { if (d === 2) return Math.hypot(...cx(body(i.statement))); return each(i, (l, b) => { const [x, y] = cx(l), [m, t] = b.split(", ") as [string, string]; return eq(Math.hypot(x, y), ev(m)) && eq(Math.atan2(y, x), ev(t)); }); },
  "arbre-proba": (i, d) => { const f = i.figure, [p, np] = f.p.map(Number), [a, na, b, nb] = f.q.map(Number); if (![p + np, a + na, b + nb].every((x) => eq(x, 1))) return "arbre"; return d === 1 ? p * a : d === 2 ? p * a + np * b : (p * a) / (p * a + np * b); },
  binomiale: (i, d) => { const p = ev(/\d+\/\d+/.exec(i.statement)![0]), n = Number(d === 3 ? /n = (\d+)/.exec(i.statement)![1] : /repeated (\d+)/.exec(i.statement)![1]); const dist = Array(n + 1).fill(0) as number[]; let mean0 = 0; for (let m = 0; m < 1 << n; m++) { const k = count(n, (j) => !!(m & (1 << j))), w = p ** k * (1 - p) ** (n - k); dist[k]! += w; mean0 += w * k; } return d === 3 ? [1 - dist[0]!, mean0] : dist[N(i.question)[0]!]; },
  esperance: (i, d) => { const x = cells(i.figure.head), P = i.figure.rows[0].slice(1).map((c: string) => (c === "?" ? NaN : ev(c))) as number[]; const miss = 1 - P.reduce((s, v) => s + (Number.isNaN(v) ? 0 : v), 0); const Q = P.map((v) => (Number.isNaN(v) ? miss : v)); if (!eq(Q.reduce((a, b) => a + b, 0), 1) || (d !== 2 && !eq(miss, 0))) return "loi"; const E = x.reduce((s, v, k) => s + v * Q[k]!, 0); return d === 1 ? E : d === 2 ? [miss, E] : [E, x.reduce((s, v, k) => s + (v - E) ** 2 * Q[k]!, 0)]; },
  "point-moyen": (i, d) => { if (d < 3) return [mean(cells(i.figure.head)), mean(cells(i.figure.rows[0]))]; const [[a, b], [e, f]] = vec(i.statement) as [[number, number], [number, number]]; return b + ((f - b) / (e - a)) * (N(i.question)[0]! - a); },
  congruences: (i, d) => { const s = clean(i.statement), m = Number(/\[(\d+)\]/.exec(s)![1]); if (d === 1) { const a = N(s)[0]!; for (let r = 0; r < m; r++) if (Number.isInteger((a - r) / m)) return r; } if (d === 2) { const [a, e] = N(s) as [number, number]; return Number(BigInt(a) ** BigInt(e) % BigInt(m)); } const [a, b] = N(s.replace("x", " ")) as [number, number]; const sol = Array.from({ length: m }, (_, x) => x).filter((x) => (a * x - b) % m === 0); return sol.length === 1 ? sol[0] : sol; },
  "equa-diff": (i, d) => only(i, (l) => { const y = (x: number) => ev(body(l), { x }), s = clean(i.statement); const y0 = Number(/y\(0\) = (-?\d+)/.exec(s)![1]); if (!eq(y(0), y0)) return false; if (d === 3) { const w = Number(/\+ (\d+)y/.exec(s)![1]), v0 = Number(/y′\(0\) = (-?\d+)/.exec(s)![1]); const h = 1e-3; return close(deriv(y, 0), v0, 1e-3) && [0.2, 0.31].every((x) => Math.abs((y(x + h) - 2 * y(x) + y(x - h)) / h ** 2 + w * y(x)) < 0.05 * (1 + w * Math.abs(y0) + Math.abs(v0) * Math.sqrt(w))); } const rhs = /y′ = (.*?), y\(0\)/.exec(i.statement)![1]!; return [0.1, 0.2, -0.3].every((x) => close(deriv(y, x), ev(rhs, { y: y(x) }), 1e-3)); }),
  radians: (i, d) => { if (d === 1) return (ev(/angle of (.*) radians/.exec(i.statement)![1]!) * 180) / Math.PI; const n = N(i.statement); return d === 2 ? n[0]! / 180 : [n[0]! * n[1]!, (n[0]! ** 2 * n[1]!) / 2]; },
  "binome-newton": (i) => { const [, e, n] = /^\((.*)\)\^(\d+)$/.exec(i.statement)!; const b = ev(e!, { x: 0 }), a = ev(e!, { x: 1 }) - b; let P = [1]; for (let k = 0; k < +n!; k++) P = Array.from({ length: P.length + 1 }, (_, j) => (P[j] ?? 0) * b + (P[j - 1] ?? 0) * a); const t = /of x(\S*) in/.exec(i.question)![1]!; return P[t === "" ? 1 : t[0] === "^" ? +t.slice(1) : SUPS.indexOf(t)]; },
  "reste-polynome": (i, d) => { const h = -ev(/x [+−] \d+/.exec(i.question)![0], { x: 0 }); const c = [0, 1, 2, 3].map(() => 0); const e = body(i.statement), f = (x: number) => ev(e, { x, k: 0 }); c[0] = f(0); const g = (x: number) => (f(x) - c[0]!) / x; c[2] = (g(1) - g(-1)) / 2; c[3] = (g(2) - g(-2)) / 4 === c[2] ? (g(1) + g(-1) - (g(2) + g(-2))) / 2 / -3 : NaN; c[1] = (g(1) + g(-1)) / 2 - c[3]!; /* division de Horner */ let r = 0; for (const k of [3, 2, 1, 0]) r = r * h + c[k]!; return d < 3 ? r : -r; },
  logarithmes: (i, d) => (d === 3 ? (() => { const e = i.statement.split(" = "); return scan((x) => { const v = ev(e[0]!, { x }) - +e[1]!; return Number.isFinite(v) ? v : 1; }, -10, 90, 1)[0]; })() : ev(d === 1 ? body(i.statement) : i.statement)),
  "equation-trigo": (i) => { const [l, r] = i.statement.split(" = ") as [string, string]; const f = l.startsWith("sin") ? Math.sin : Math.cos, k = l.includes("2x") ? 2 : 1, v = ev(r); return new Set(Array.from({ length: 360 }, (_, x) => x).filter((x) => Math.abs(f((k * x * Math.PI) / 180) - v) < 1e-9)); },
  "vecteurs-3d": (i, d) => { const [u, v] = vec(i.statement) as [number[], number[]]; if (d === 1) return u.reduce((s, x, k) => s + x * v[k]!, 0); if (d === 2) return Math.hypot(...u); const w = i.spec.parts.map((p: any) => Number(p.spec.expected)) as number[]; const dot = (a: number[], b: number[]) => a.reduce((s, x, k) => s + x * b[k]!, 0); /* orthogonal aux deux, bonne aire, base directe */ const area = dot(u, u) * dot(v, v) - dot(u, v) ** 2; const e = [1, 0, 0], det = u[1]! * v[2]! - u[2]! * v[1]!; return dot(w, u) === 0 && dot(w, v) === 0 && dot(w, w) === area && dot(w, e) === det ? "ok" : "produit vectoriel"; },
  "matrice-produit": (i, d) => { const [A, B] = mat(i.statement) as [number[], number[]]; if (d === 1) return A[0]! * A[3]! - A[1]! * A[2]!; const P = (x: number[], y: number[]) => [x[0]! * y[0]! + x[1]! * y[2]!, x[0]! * y[1]! + x[1]! * y[3]!, x[2]! * y[0]! + x[3]! * y[2]!, x[2]! * y[1]! + x[3]! * y[3]!]; if (d === 2) return P(A, B); const I = i.spec.parts.map((p: any) => ev(p.spec.expected)); return P(A, I).every((x, k) => eq(x, [1, 0, 0, 1][k]!)) ? "ok" : "inverse"; },
  "serie-somme": (i, d) => { if (d === 3) { let s = 0; for (let k = 1; k <= N(i.statement).at(-1)!; k++) s += k * (k + 1); return s; } const m = /term (\S+), common ratio (\S+)\.$/.exec(i.statement)!; let t = ev(m[1]!), s = 0, s3 = 0; const k = ev(m[2]!); for (let n = 0; n < 200; n++) { s += t; if (n === 2) s3 = s; t *= k; } return d === 1 ? s : [s3, s]; },
  cinematique: (i, d) => { const s = N(i.statement.replace(/m\/s²?/g, "")); if (d === 3) { const [v, D] = s as [number, number]; const t = D / (v / 2); return [v / t, t]; } const [u, a] = s as [number, number], t = N(i.question)[0]!; return d === 1 ? u + a * t : simpson((x) => u + a * x, 0, t); },
  "quantite-mouvement": (i, d) => { const s = clean(i.statement).replace(/a − sign/, ""); const [m1, u1, m2] = N(s) as [number, number, number]; if (d < 3) { const u2 = d === 1 ? 0 : Number(/velocity (-?\d+)/.exec(s)![1]); return (m1 * u1 + m2 * u2) / (m1 + m2); } const v1 = Number(/velocity (-?\d+)/.exec(s)![1]), v2 = (m1 * (u1 - v1)) / m2, e = (v2 - v1) / u1; return e >= 0 && e <= 1 && v2 >= v1 ? [v2, e] : "choc impossible"; },
  coniques: (i, d) => { if (d === 1) return each(i, (l, b) => b === (l.startsWith("y²") ? "Parabola" : l.includes("−") ? "Hyperbola" : l.includes("/") ? "Ellipse" : "Circle")); const [a2, b2] = [...i.statement.matchAll(/²\/(\d+)/g)].map((m) => +m[1]!) as [number, number]; const c = Math.sqrt(d === 2 ? a2 - b2 : a2 + b2); return d === 2 ? c : [c, c / Math.sqrt(a2)]; },
  amortissement: (i, d) => { const [V, k] = N(i.statement) as [number, number]; if (d === 3) { const a = V - (V * k) / 100; return [a, a - (a * k) / 100]; } return d === 1 ? V / k : V - (V / k) * N(i.question)[0]!; },
  "croissance-ranger": (i) => { const x = ev(/x = (\S+)\.$/.exec(i.statement)![1]!); return sorted(i, (l) => ev(l, { x })); },
};
