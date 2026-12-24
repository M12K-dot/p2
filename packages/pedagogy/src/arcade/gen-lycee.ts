/** Lycée et Sixth Form : analyse, suites, probabilités, trigonométrie, complexes, mécanique. */
import { type Gen, NAMES, choice, distinct, formatQ, gcd, multi, num, order, pairs, par, parQ, plus, point, poly, q, roots, sort, surd, z } from "./core";

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const C = (n: number, k: number) => fact(n) / fact(k) / fact(n - k);
const A = (n: number, k: number) => fact(n) / fact(n - k);
const sup = (e: number) => ({ 0: "", 1: "", 2: "²", 3: "³" })[e] ?? `^${e}`;
const P = (cs: readonly number[]) => (x: number) => cs.reduce((s, k, i) => s + k * x ** i, 0);
const dP = (cs: readonly number[]) => cs.slice(1).map((k, i) => k * (i + 1));
/** « 3 + 2i », « −i ». */
export const cplx = (a: number, b: number) => (b === 0 ? z(a) : `${a === 0 ? (b < 0 ? "−" : "") : `${z(a)} ${b < 0 ? "−" : "+"} `}${Math.abs(b) === 1 ? "" : Math.abs(b)}i`);
/** Valeurs remarquables en degrés : cos et sin, forme lisible. */
const COS: Record<number, string> = { 0: "1", 30: "√3/2", 45: "√2/2", 60: "1/2", 90: "0", 120: "−1/2", 135: "−√2/2", 150: "−√3/2", 180: "−1", 210: "−√3/2", 225: "−√2/2", 240: "−1/2", 270: "0", 300: "1/2", 315: "√2/2", 330: "√3/2" };
const SIN = (a: number) => COS[(((90 - a) % 360) + 360) % 360]!;
export const radian = (deg: number) => {
  const g = gcd(deg, 180), n = deg / g, d = 180 / g;
  return deg === 0 ? "0" : `${Math.abs(n) === 1 ? (n < 0 ? "−" : "") : z(n)}π${d === 1 ? "" : `/${d}`}`;
};
const lin = (a: number, b: number, v = "x") => poly([b, a], v);

const mat = (m: readonly string[]) => `[${m[0]}  ${m[1]} | ${m[2]}  ${m[3]}]`;
const SUB = (b: number) => [...String(b)].map((x) => "₀₁₂₃₄₅₆₇₈₉"[Number(x)]).join("");

export const lycee = {
  intervalles: (r, d, c) => {
    const a = r.int(-8, 5), b = a + r.int(2, 8), kinds = d === 1 ? [0, 3] : [0, 1, 2, 3, 4, 5, 6];
    const S = (k: number, u: number, v: number): [string, string] => [
      [`${z(u)} ≤ x ≤ ${z(v)}`, `[${z(u)} ; ${z(v)}]`], [`${z(u)} ≤ x < ${z(v)}`, `[${z(u)} ; ${z(v)}[`], [`${z(u)} < x ≤ ${z(v)}`, `]${z(u)} ; ${z(v)}]`], [`${z(u)} < x < ${z(v)}`, `]${z(u)} ; ${z(v)}[`],
      [`x ≥ ${z(u)}`, `[${z(u)} ; +∞[`], [`x < ${z(v)}`, `]−∞ ; ${z(v)}[`], [`x ≤ ${z(v)}`, `]−∞ ; ${z(v)}]`],
    ][k] as [string, string];
    if (d < 3) {
      const ks = d === 1 ? [0, 1, 3] : r.shuffle(kinds).slice(0, 4);
      const list = ks.map((k) => S(k, a, b));
      return { statement: c.t("Une inégalité décrit un intervalle.", "An inequality describes an interval. A bracket turned outwards means the end is excluded."), question: c.t("Relie chaque inégalité à son intervalle.", "Match each inequality to its interval."), ...pairs(r, list, d === 1 ? [S(2, a, b)[1]] : []), solution: list.map(([x, y]) => `${x} : ${y}`), hints: [c.t("Le crochet se tourne vers l'intérieur quand la borne est comprise.", "The bracket faces inwards when the end is included.")] };
    }
    const e = a + r.int(1, b - a - 1), f = b + r.int(1, 5), inter = r.pick([true, false]);
    const I = `[${z(a)} ; ${z(b)}]`, J = `]${z(e)} ; ${z(f)}[`, good = inter ? `]${z(e)} ; ${z(b)}]` : `[${z(a)} ; ${z(f)}[`;
    return {
      statement: `I = ${I}   J = ${J}`, question: inter ? c.t("Quelle est l'intersection I ∩ J ?", "What is the intersection I ∩ J?") : c.t("Quelle est la réunion I ∪ J ?", "What is the union I ∪ J?"),
      ...choice(r, good, [[inter ? `[${z(a)} ; ${z(f)}[` : `]${z(e)} ; ${z(b)}]`, inter ? c.t("C'est la réunion : tout ce qui est dans I ou dans J.", "That is the union: everything in I or in J.") : c.t("C'est l'intersection : ce qui est dans I et dans J à la fois.", "That is the intersection: what is in both I and J.")], [inter ? `[${z(e)} ; ${z(b)}]` : `]${z(a)} ; ${z(f)}]`, c.t("Regarde quelles bornes sont comprises.", "Check which ends are included.")], [inter ? `[${z(a)} ; ${z(e)}]` : `[${z(b)} ; ${z(f)}[`, c.t("Dessine les deux intervalles sur une droite graduée.", "Draw both intervals on a number line.")]]),
      solution: [good], hints: [c.t("∩ : dans les deux. ∪ : dans l'un ou l'autre.", "∩: in both. ∪: in one or the other.")],
    };
  },

  "courbe-reference": (r, d, c) => {
    const a = r.pick([1, -1]), h = r.nz(-3, 3), k = r.nz(-3, 3), deg3 = d === 3 && r.pick([true, false]);
    const cs = d === 1 ? [k, 0, a] : deg3 ? [k, 0, 0, a] : [a * h * h + k, -2 * a * h, a];
    const form = (s: number, u: number, v: number) => (d === 1 ? poly([v, 0, s]) : deg3 ? poly([v, 0, 0, s]) : `${s < 0 ? "−" : ""}(${lin(1, -u)})² ${plus(v)}`);
    const good = form(a, h, k);
    return {
      statement: c.t("Voici la courbe d'une fonction f.", "Here is the graph of a function f."), figure: { kind: "plot", xmin: -6, xmax: 6, ymin: -6, ymax: 6, curves: [{ poly: cs }], points: [{ x: d === 1 || deg3 ? 0 : h, y: k }], alt: deg3 ? c.t(`Courbe en S centrée en (0 ; ${z(k)}), ${a > 0 ? "croissante" : "décroissante"}.`, `S-shaped curve centred at (0, ${z(k)}), ${a > 0 ? "increasing" : "decreasing"}.`) : c.t(`Parabole de sommet (${z(d === 1 ? 0 : h)} ; ${z(k)}), ouverte vers le ${a > 0 ? "haut" : "bas"}.`, `Parabola with vertex (${z(d === 1 ? 0 : h)}, ${z(k)}), opening ${a > 0 ? "upwards" : "downwards"}.`) },
      question: c.t("Quelle est l'expression de f(x) ?", "What is f(x)?"), ...choice(r, good, [[form(-a, h, k), c.t("Regarde le sens : la courbe monte-t-elle ou descend-elle ?", "Check the direction: does it go up or down?")], [form(a, h, -k), c.t("Regarde la hauteur du point marqué.", "Check the height of the marked point.")], ...(d === 1 || deg3 ? [[form(-a, h, -k), c.t("Le signe et la hauteur sont inversés.", "Both the sign and the height are reversed.")] as const] : [[form(a, -h, k), c.t("(x − h)² donne un sommet d'abscisse h, pas −h.", "(x − h)² gives a vertex at x = h, not −h.")] as const])]),
      solution: [c.t(`Le point marqué donne le décalage ; le sens donne le signe.`, `The marked point gives the shift; the direction gives the sign.`), `f(x) = ${good}`], hints: [c.t("Teste ta réponse avec le point marqué.", "Test your answer with the marked point.")],
    };
  },

  colinearite: (r, d, c) => {
    const V = (x: number, y: number) => `(${z(x)} ; ${z(y)})`, [a, b] = [r.nz(-4, 4), r.nz(-4, 4)];
    const items = distinct(r, d === 1 ? 4 : 5, () => { const kind = r.int(0, 1); if (kind === 0) { const k = r.nz(-3, 4); return [V(k * a, k * b), 0] as const; } let x: number, y: number; do { x = r.nz(-9, 9); y = d === 1 ? r.nz(-9, 9) : b * Math.round(x / a) + r.pick([1, -1]); } while (a * y - b * x === 0); return [V(x, y), 1] as const; }, (i) => i[0]);
    if (!items.some((i) => i[1] === 0)) { items.pop(); items.push([V(2 * a, 2 * b), 0]); }
    if (!items.some((i) => i[1] === 1)) { items.pop(); items.push([V(a, b === 1 ? -1 : b + (b === -1 ? 2 : 1)), 1]); }
    return { statement: c.t(`On compare chaque vecteur au vecteur u${V(a, b)}.`, `Compare each vector with u${V(a, b)}.`), question: c.t("Colinéaire à u, ou non ?", "Parallel to u, or not?"), ...sort(r, items, [c.t("Colinéaire à u", "Parallel to u"), c.t("Non colinéaire", "Not parallel")]), solution: items.map(([v]) => { const [x, y] = v.slice(1, -1).split(" ; ").map((s) => Number(s.replace("−", "-"))) as [number, number]; const D = a * y - b * x; return `${v} : ${par(a)} × ${par(y)} − ${par(b)} × ${par(x)} = ${z(D)}`; }), hints: [c.t("u(a ; b) et v(x ; y) sont colinéaires quand ay − bx = 0.", "u(a, b) and v(x, y) are parallel when ay − bx = 0.")] };
  },

  "suite-terme": (r, d, c) => {
    const geo = r.pick([true, false]);
    if (d === 1) {
      const u0 = r.nz(-9, 12), ra = r.nz(-6, 9), n = r.int(8, 40);
      if (!geo) return { statement: c.t(`(uₙ) est arithmétique : u₀ = ${z(u0)}, raison r = ${z(ra)}.`, `(uₙ) is arithmetic with u₀ = ${z(u0)} and common difference ${z(ra)}.`), question: c.t(`Combien vaut le terme de rang ${n} ?`, `What is the term with index ${n}?`), input: "number", spec: num(u0 + n * ra), solution: ["uₙ = u₀ + n × r", `${z(u0)} + ${n} × ${par(ra)} = ${z(u0 + n * ra)}`], hints: [c.t(`De u₀ au rang ${n}, on ajoute ${n} fois la raison.`, `From u₀ to index ${n} you add the difference ${n} times.`)] };
      const v = r.int(1, 5), k = r.pick([2, 3, -2]), m = r.int(3, 6);
      return { statement: c.t(`(uₙ) est géométrique : u₀ = ${v}, raison q = ${z(k)}.`, `(uₙ) is geometric with u₀ = ${v} and common ratio ${z(k)}.`), question: c.t(`Combien vaut le terme de rang ${m} ?`, `What is the term with index ${m}?`), input: "number", spec: num(v * k ** m), solution: ["uₙ = u₀ × qⁿ", `${v} × ${par(k)}^${m} = ${z(v * k ** m)}`], hints: [c.t("On multiplie par q à chaque rang.", "Multiply by q at each step.")] };
    }
    if (d === 2) { const u1 = r.nz(-9, 12), ra = r.nz(-6, 9), [p, s] = [r.int(2, 6), r.int(8, 15)]; return { statement: c.t(`(uₙ) est arithmétique, de premier terme u₁. Son terme de rang ${p} vaut ${z(u1 + (p - 1) * ra)} et son terme de rang ${s} vaut ${z(u1 + (s - 1) * ra)}.`, `(uₙ) is arithmetic with first term u₁. The term with index ${p} is ${z(u1 + (p - 1) * ra)} and the term with index ${s} is ${z(u1 + (s - 1) * ra)}.`), question: c.t("Trouve la raison r et le premier terme u₁.", "Find the common difference r and the first term u₁."), ...multi([["r", "r", num(ra)], ["u", "u₁", num(u1)]]), solution: [`r = (${z(u1 + (s - 1) * ra)} − ${par(u1 + (p - 1) * ra)}) ÷ (${s} − ${p}) = ${z(ra)}`, `u₁ = ${z(u1 + (p - 1) * ra)} − ${p - 1} × ${par(ra)} = ${z(u1)}`], hints: [c.t(`Entre les rangs ${p} et ${s}, il y a ${s - p} pas.`, `There are ${s - p} steps between index ${p} and index ${s}.`)] }; }
    const a = r.pick([2, 3, -2]), b = r.nz(-6, 6), u0 = r.nz(-4, 5); let u = u0; const L = [`u₀ = ${z(u0)}`]; for (let i = 1; i <= 4; i++) { const v = a * u + b; L.push(`u${"₀₁₂₃₄"[i]} = ${par(a)} × ${par(u)} ${plus(b)} = ${z(v)}`); u = v; }
    return { statement: c.t(`u₀ = ${z(u0)} et, pour tout n, uₙ₊₁ = ${lin(a, b, "uₙ")}.`, `u₀ = ${z(u0)} and uₙ₊₁ = ${lin(a, b, "uₙ")} for all n.`), question: c.t("Combien vaut u₄ ?", "What is u₄?"), input: "number", spec: num(u), solution: L, hints: [c.t("Calcule les termes un par un.", "Work out the terms one by one.")] };
  },

  "suite-nature": (r, d, c) => {
    const s = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => c.n(f(i))).join(c.l === "en" ? ", " : " ; ") + (c.l === "en" ? ", …" : " ; …");
    const [a, b, k, m] = [r.nz(-8, 12), r.nz(-6, 9), r.int(1, 4), r.pick([2, 3, -2])];
    const items = (d < 3 ? [[s(4, (i) => a + b * i), 0], [s(4, (i) => k * m ** i), 1], [s(4, (i) => (i + k) ** 2), 2], [s(4, (i) => a + 20 - (b === 3 ? 4 : 3) * i), 0], [s(4, (i) => (k + 4) * 10 ** i), 1]] : [[`uₙ = ${lin(b, a, "n")}`, 0], [`uₙ = ${k + 1} × ${par(m)}ⁿ`, 1], [`uₙ = n² + ${k}`, 2], [`uₙ₊₁ = uₙ ${plus(b === 5 ? 6 : 5)}`, 0], [`uₙ₊₁ = −${k + 1}uₙ, u₀ = 1`, 1]]) as [string, number][];
    return { statement: d < 3 ? c.t("On regarde les premiers termes de chaque suite ; la régularité observée se poursuit.", "Look at the first terms of each sequence; the pattern continues.") : c.t("Chaque suite est donnée par une formule.", "Each sequence is given by a formula."), question: c.t("Arithmétique, géométrique ou ni l'une ni l'autre ?", "Arithmetic, geometric or neither?"), ...sort(r, d === 1 ? items.slice(0, 4) : items, [c.t("Arithmétique", "Arithmetic"), c.t("Géométrique", "Geometric"), c.t("Ni l'une ni l'autre", "Neither")]), solution: [c.t("Arithmétique : la différence est constante. Géométrique : le quotient est constant.", "Arithmetic: constant difference. Geometric: constant ratio.")], hints: [c.t("Calcule u₁ − u₀ et u₂ − u₁, puis u₁/u₀ et u₂/u₁.", "Work out u₁ − u₀ and u₂ − u₁, then u₁/u₀ and u₂/u₁.")] };
  },

  "suite-somme": (r, d, c) => {
    if (d === 1) { const n = r.int(15, 90); return { statement: `S = 1 + 2 + 3 + … + ${n}`, question: c.t("Calcule S.", "Work out S."), input: "number", spec: num((n * (n + 1)) / 2), solution: ["S = n(n + 1)/2", `${n} × ${n + 1} ÷ 2 = ${c.n((n * (n + 1)) / 2)}`], hints: [c.t("Écris la somme à l'endroit et à l'envers.", "Write the sum forwards and backwards.")] }; }
    if (d === 2) { const a = r.int(1, 12), ra = r.int(2, 7), n = r.int(10, 30), l = a + (n - 1) * ra; return { statement: `S = ${a} + ${a + ra} + ${a + 2 * ra} + … + ${l}`, question: c.t("Les termes sont en progression arithmétique. Donne le nombre de termes et S.", "The terms are in arithmetic progression. Give the number of terms and S."), ...multi([["n", c.t("Nombre de termes", "Number of terms"), num(n)], ["s", "S", num((n * (a + l)) / 2)]]), solution: [`(${l} − ${a}) ÷ ${ra} + 1 = ${n}`, `S = ${n} × (${a} + ${l}) ÷ 2 = ${c.n((n * (a + l)) / 2)}`], hints: [c.t("Nombre de termes = (dernier − premier) ÷ raison + 1.", "Number of terms = (last − first) ÷ difference + 1.")] }; }
    const a = r.int(1, 5), k = r.pick([2, 3]), n = r.int(5, k === 2 ? 9 : 7), S = (a * (k ** n - 1)) / (k - 1);
    return { statement: `S = ${a} + ${a * k} + ${a * k * k} + … + ${c.n(a * k ** (n - 1))}`, question: c.t("Les termes sont en progression géométrique. Donne le nombre de termes et S.", "The terms are in geometric progression. Give the number of terms and S."), ...multi([["n", c.t("Nombre de termes", "Number of terms"), num(n)], ["s", "S", num(S)]]), solution: [`${c.n(a * k ** (n - 1))} = ${a} × ${k}^${n - 1} : ${n} ${c.t("termes", "terms")}`, `S = ${a} × (${k}^${n} − 1) ÷ (${k} − 1) = ${c.n(S)}`], hints: ["S = u₀ × (qⁿ − 1)/(q − 1)"] };
  },

  "derivee-poly": (r, d, c) => {
    const cs = d === 1 ? [r.nz(-9, 9), r.nz(-9, 9), r.nz(-6, 6)] : [r.nz(-9, 9), r.nz(-9, 9), r.nz(-6, 6), r.nz(-4, 4)], D = dP(cs);
    if (d === 3) { const x = r.nz(-3, 3); return { statement: `f(x) = ${poly(cs)}`, question: c.t(`Combien vaut f′(${z(x)}) ?`, `What is f′(${z(x)})?`), input: "number", spec: num(P(D)(x)), solution: [`f′(x) = ${poly(D)}`, `f′(${z(x)}) = ${z(P(D)(x))}`], hints: [c.t("Dérive d'abord, remplace ensuite.", "Differentiate first, substitute afterwards.")] }; }
    return { statement: `f(x) = ${poly(cs)}`, question: d === 1 ? c.t("f′(x) = ax + b. Donne a et b.", "f′(x) = ax + b. Give a and b.") : c.t("f′(x) = ax² + bx + c. Donne a, b et c.", "f′(x) = ax² + bx + c. Give a, b and c."), ...multi([...D].reverse().map((v, i) => ["abc"[i]!, "abc"[i]!, num(v)])), solution: [c.t("(xⁿ)′ = nxⁿ⁻¹, et une constante a pour dérivée 0.", "(xⁿ)′ = nxⁿ⁻¹, and a constant has derivative 0."), `f′(x) = ${poly(D)}`], hints: [c.t("Dérive terme par terme.", "Differentiate term by term.")] };
  },

  tangente: (r, d, c) => {
    const cs = d === 1 ? [r.nz(-5, 5), r.nz(-5, 5), 1] : d === 2 ? [r.nz(-5, 5), r.nz(-5, 5), r.nz(-3, 3)] : [r.nz(-5, 5), r.nz(-5, 5), 0, r.pick([1, -1])], x = d === 1 ? r.int(1, 3) : r.nz(-3, 3), m = P(dP(cs))(x), y = P(cs)(x), p = y - m * x;
    return { statement: `f(x) = ${poly(cs)}`, question: c.t(`La tangente au point d'abscisse ${z(x)} a pour équation y = mx + p. Donne m et p.`, `The tangent at x = ${z(x)} has equation y = mx + p. Give m and p.`), ...multi([["m", "m", num(m)], ["p", "p", num(p)]]), solution: [`f′(x) = ${poly(dP(cs))}`, `m = f′(${z(x)}) = ${z(m)} ; f(${z(x)}) = ${z(y)}`, `p = ${z(y)} − ${par(m)} × ${par(x)} = ${z(p)}`], hints: ["y = f′(a)(x − a) + f(a)"] };
  },

  extremum: (r, d, c) => {
    if (d < 3) { const a = d === 1 ? r.pick([1, -1]) : r.nz(-4, 4), h = r.nz(-6, 6), k = r.nz(-9, 9), cs = [a * h * h + k, -2 * a * h, a]; return { statement: `f(x) = ${poly(cs)}`, question: c.t(`f admet un ${a > 0 ? "minimum" : "maximum"}. En quel x est-il atteint, et combien vaut-il ?`, `f has a ${a > 0 ? "minimum" : "maximum"}. For which x, and what is its value?`), ...multi([["x", "x", num(h)], ["y", "f(x)", num(k)]]), solution: [`f′(x) = ${poly(dP(cs))} = 0 : x = ${z(h)}`, `f(${z(h)}) = ${z(k)}`], hints: [c.t("Cherche où la dérivée s'annule.", "Find where the derivative is zero.")] }; }
    const [u, v] = (() => { for (;;) { const a = r.int(-5, 4), b = a + 2 * r.int(1, 3); if (b <= 6) return [a, b] as const; } })(), cs = [r.nz(-9, 9), 6 * u * v, -3 * (u + v), 2];
    return { statement: `f(x) = ${poly(cs)}`, question: c.t("En quelles valeurs de x la dérivée s'annule-t-elle ? Donne le maximum local puis le minimum local (abscisses).", "Where is the derivative zero? Give the x of the local maximum, then of the local minimum."), ...multi([["hi", c.t("Maximum local en x =", "Local maximum at x ="), num(u)], ["lo", c.t("Minimum local en x =", "Local minimum at x ="), num(v)]]), solution: [`f′(x) = ${poly(dP(cs))} = 6${u === 0 ? "x" : `(${lin(1, -u)})`}${v === 0 ? "x" : `(${lin(1, -v)})`}`, c.t(`f′ est positive, puis négative entre ${z(u)} et ${z(v)}, puis positive.`, `f′ is positive, then negative between ${z(u)} and ${z(v)}, then positive.`)], hints: [c.t("Le signe de f′ donne les variations.", "The sign of f′ tells you whether f goes up or down.")] };
  },

  "derivee-composee": (r, d, c) => {
    const a = r.pick([2, 3, 4, 5, -2, -3]), b = r.nz(-6, 6), n = r.int(3, 5), u = lin(a, b);
    const S = d === 1 ? [
      { f: `(${u})^${n}`, g: `${z(n * a)}(${u})^${n - 1}`, b: [`${n}(${u})^${n - 1}`, `${z(a)}(${u})^${n - 1}`, `${z(n * a)}(${u})^${n}`] },
      { f: `e^(${u})`, g: `${z(a)}e^(${u})`, b: [`e^(${u})`, `(${u})e^(${u})`, `${z(a)}e^(${z(a)}x)`] },
    ] : d === 2 ? [
      { f: `ln(${u})`, g: `${z(a)}/(${u})`, b: [`1/(${u})`, `${z(a)}ln(${u})`, `(${u})/${z(a)}`] },
      { f: `sin(${z(a)}x)`, g: `${z(a)}cos(${z(a)}x)`, b: [`cos(${z(a)}x)`, `${z(-a)}cos(${z(a)}x)`, `${z(a)}sin(${z(a)}x)`] },
      { f: `cos(${z(a)}x)`, g: `${z(-a)}sin(${z(a)}x)`, b: [`${z(a)}sin(${z(a)}x)`, `−sin(${z(a)}x)`, `${z(-a)}cos(${z(a)}x)`] },
    ] : [
      { f: `x·e^(${z(a)}x)`, g: `(1 ${a < 0 ? "−" : "+"} ${Math.abs(a)}x)e^(${z(a)}x)`, b: [`${z(a)}e^(${z(a)}x)`, `(1 + x)e^(${z(a)}x)`, `${z(a)}x·e^(${z(a)}x)`] },
      { f: `x²·ln x`, g: "2x·ln x + x", b: ["2x·ln x", "2", "2x + 1/x"] },
      { f: `(ln x)/x`, g: "(1 − ln x)/x²", b: ["1/x²", "(ln x − 1)/x²", "(1 + ln x)/x²"] },
      { f: `1/(x² + ${Math.abs(b)})`, g: `−2x/(x² + ${Math.abs(b)})²`, b: [`1/(2x)`, `2x/(x² + ${Math.abs(b)})²`, `−1/(x² + ${Math.abs(b)})²`] },
      { f: `x²·e^x`, g: "(x² + 2x)e^x", b: ["2x·e^x", "(x² + 2)e^x", "x²·e^x + 2"] },
    ];
    const s = r.pick(S);
    return { statement: `f(x) = ${s.f}`, question: c.t("Quelle est la dérivée f′(x) ?", "What is the derivative f′(x)?"), ...choice(r, s.g, s.b.map((x, i) => [x, i === 0 && d < 3 ? c.t("Il manque la dérivée de l'intérieur.", "The derivative of the inside is missing.") : c.t("Reprends la formule avec u et v bien identifiés.", "Go back to the formula with u and v clearly identified.")] as const)), solution: [d < 3 ? c.t("On dérive l'extérieur, puis on multiplie par la dérivée de l'intérieur.", "Differentiate the outside, then multiply by the derivative of the inside.") : "(uv)′ = u′v + uv′ ; (u/v)′ = (u′v − uv′)/v²", `f′(x) = ${s.g}`], hints: [c.t("N'oublie pas u′.", "Do not forget u′.")] };
  },

  denombrement: (r, d, c) => {
    const n = r.int(5, 10), k = r.int(2, d === 1 ? 2 : 4);
    const S = [
      { t: c.t(`On élit un bureau de ${k} personnes aux rôles différents parmi ${n} élèves.`, `A committee of ${k} people with different roles is chosen from ${n} students.`), v: A(n, k), w: `${Array.from({ length: k }, (_, i) => n - i).join(" × ")}`, l: 1 },
      { t: c.t(`On choisit une équipe de ${k} élèves parmi ${n}, sans rôle.`, `A team of ${k} students is chosen from ${n}, with no roles.`), v: C(n, k), w: `C(${n}, ${k}) = ${A(n, k)} ÷ ${fact(k)}`, l: 2 },
      { t: c.t(`Un code a ${k} chiffres, chacun choisi parmi ${n} chiffres, répétitions permises.`, `A code has ${k} digits, each chosen from ${n} digits; repeats are allowed.`), v: n ** k, w: `${n}^${k}`, l: 1 },
      { t: c.t(`On range ${k + 3} livres différents sur une étagère.`, `${k + 3} different books are placed on a shelf.`), v: fact(k + 3), w: `${k + 3}!`, l: 2 },
    ];
    if (d === 3) { const g = r.int(4, 7), f = r.int(4, 7), a = r.int(1, 2), b = r.int(1, 2); return { statement: c.t(`Un club compte ${g} joueurs de football et ${f} joueurs de handball, tous différents. On forme un groupe de ${a} footballeur${a > 1 ? "s" : ""} et ${b} handballeur${b > 1 ? "s" : ""}.`, `A club has ${g} football players and ${f} handball players, all different. A group of ${a} football player${a > 1 ? "s" : ""} and ${b} handball player${b > 1 ? "s" : ""} is formed.`), question: c.t("Combien de groupes sont possibles ?", "How many groups are possible?"), input: "number", spec: num(C(g, a) * C(f, b)), solution: [`C(${g}, ${a}) × C(${f}, ${b}) = ${C(g, a)} × ${C(f, b)} = ${C(g, a) * C(f, b)}`], hints: [c.t("Deux choix qui se suivent : on multiplie.", "Two choices one after the other: multiply.")] }; }
    const s = r.pick(S.filter((x) => x.l === d));
    return { statement: s.t, question: c.t("Combien de possibilités y a-t-il ?", "How many possibilities are there?"), input: "number", spec: num(s.v), solution: [`${s.w} = ${c.n(s.v)}`], hints: [c.t("L'ordre compte-t-il ? Les répétitions sont-elles permises ?", "Does order matter? Are repeats allowed?")] };
  },

  "denombrement-outil": (r, d, c) => {
    const n = r.int(6, 12), k = r.int(2, 4), bins = [c.t("Liste avec répétition : nᵏ", "Repeats allowed: nᵏ"), c.t("Ordonné sans répétition : A(n, k)", "Ordered, no repeats: P(n, k)"), c.t("Sans ordre : C(n, k)", "Order ignored: C(n, k)")];
    const all: [string, number][] = [
      [c.t(`Code de ${k} chiffres, répétitions permises`, `A ${k}-digit code, repeats allowed`), 0], [c.t(`Podium de 3 coureurs parmi ${n}`, `First, second and third among ${n} runners`), 1], [c.t(`${k} mangues choisies parmi ${n}`, `${k} mangoes picked from ${n}`), 2],
      [c.t(`Président et vice-président parmi ${n}`, `Chair and vice-chair from ${n} people`), 1], [c.t(`Une main de ${k} cartes`, `A hand of ${k} cards`), 2], [c.t(`Réponses à un QCM de ${n} questions`, `Answers to a ${n}-question multiple-choice test`), 0],
    ];
    const items = d === 1 ? r.shuffle([all[r.pick([0, 5])]!, all[r.pick([1, 3])]!, all[r.pick([2, 4])]!]) : d === 2 ? all.slice(0, 5) : all;
    return { statement: c.t("Avant de compter, on choisit l'outil.", "Before counting, choose the right tool."), question: c.t("Range chaque situation dans le bon panier.", "Put each situation in the right basket."), ...sort(r, items, bins), solution: [c.t("Rôles ou rangs : l'ordre compte. Simple groupe : l'ordre ne compte pas.", "Roles or ranks: order matters. Just a group: it does not.")], hints: [c.t("Si on échange deux éléments, le résultat change-t-il ?", "If you swap two elements, does the result change?")] };
  },

  "cercle-trigo": (r, d, c) => {
    const base = d === 1 ? [30, 45, 60, 90, 120, 135, 150, 180] : [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330], deg = r.pick(base), turn = d === 3 ? r.pick(deg > 180 ? [1, 2, -2] : [1, 2, -1]) : 0;
    if (d === 3) { const b = deg + 360 * turn, main = deg > 180 ? deg - 360 : deg; return { statement: c.t(`On considère l'angle ${radian(b)}.`, `Look at the angle ${radian(b)}.`), question: c.t("Quelle est sa mesure principale, dans ]−π ; π] ?", "Which angle in ]−π ; π] gives the same point?"), ...choice(r, radian(main), [[radian(-main), c.t("Le signe est inversé.", "The sign is reversed.")], [radian(main > 0 ? main - 180 : main + 180), c.t("On enlève des tours complets : 2π, pas π.", "Remove full turns: 2π, not π.")], [radian(main === 90 ? 60 : 90), c.t("Reprends la division par 2π.", "Divide by 2π again.")]]), solution: [c.t(`On enlève ou on ajoute des tours complets (2π = ${(2 * 180) / gcd(deg, 180)}π/${180 / gcd(deg, 180)}).`, `Remove or add full turns (2π = ${(2 * 180) / gcd(deg, 180)}π/${180 / gcd(deg, 180)}).`), `${radian(b)} → ${radian(main)}`], hints: [c.t("Ajoute ou enlève 2π jusqu'à tomber dans ]−π ; π].", "Add or subtract 2π until you land in ]−π ; π].")] }; }
    const wrong = r.shuffle(base.filter((x) => x !== deg)).slice(0, 3);
    return { statement: c.t("Un point est marqué sur le cercle trigonométrique.", "A point is marked on the unit circle."), figure: { kind: "unit-circle", deg, alt: c.t(`Point à ${deg}° sur le cercle trigonométrique.`, `Point at ${deg}° on the unit circle.`) }, question: c.t("Quel réel de [0 ; 2π[ lui correspond ?", "Which number in [0 ; 2π[ does it represent?"), ...choice(r, radian(deg), wrong.map((x) => [radian(x), c.t(`${radian(x)} correspond à ${x}°.`, `${radian(x)} is ${x}°.`)] as const)), solution: [`${deg}° = ${deg} × π/180 = ${radian(deg)}`], hints: [c.t("Un demi-tour vaut π, un quart de tour π/2.", "Half a turn is π, a quarter turn is π/2.")] };
  },

  "valeurs-trigo": (r, d, c) => {
    const A1 = [0, 30, 45, 60, 90], A2 = [120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330], used = new Set<string>(), list: [string, string][] = [];
    for (const a of r.shuffle(d === 1 ? A1 : d === 2 ? [...A1, 120, 135, 150, 180] : A2)) for (const f of r.shuffle(["cos", "sin"])) { const v = f === "cos" ? COS[a]! : SIN(a); if (list.length < (d === 1 ? 3 : 4) && !used.has(v) && !list.some((x) => x[0].includes(`(${radian(a)})`))) { used.add(v); list.push([`${f}(${radian(a)})`, v]); } }
    return { statement: c.t("Les valeurs remarquables se lisent sur le cercle.", "These exact values can be read on the unit circle."), question: c.t("Relie chaque expression à sa valeur.", "Match each expression to its value."), ...pairs(r, list, r.shuffle(["1/2", "√3/2", "−1/2", "−√2/2", "√2/2"].filter((x) => !used.has(x))).slice(0, 1)), solution: list.map(([a, b]) => `${a} = ${b}`), hints: [c.t("cos : abscisse. sin : ordonnée.", "cos: x-coordinate. sin: y-coordinate.")] };
  },

  scalaire: (r, d, c) => {
    const [a, b, e, f] = [r.nz(-6, 6), r.nz(-6, 6), r.nz(-6, 6), r.nz(-6, 6)], V = (x: number, y: number) => `(${z(x)} ; ${z(y)})`;
    if (d === 1) return { statement: `u${V(a, b)}, v${V(e, f)}`, question: c.t("Calcule le produit scalaire u · v.", "Work out the scalar product u · v."), input: "number", spec: num(a * e + b * f), solution: [`${par(a)} × ${par(e)} + ${par(b)} × ${par(f)} = ${z(a * e + b * f)}`], hints: ["u · v = xx′ + yy′"] };
    if (d === 2) { const m = q(-b * f, a); return { statement: `u${V(a, b)}, v(m ; ${z(f)})`, question: c.t("Pour quelle valeur de m les vecteurs sont-ils orthogonaux ?", "For which m are the vectors perpendicular?"), input: "number", spec: num(m), solution: [`${par(a)} × m + ${par(b)} × ${par(f)} = 0`, `m = ${formatQ(m)}`], hints: [c.t("Orthogonaux : produit scalaire nul.", "Perpendicular: scalar product zero.")] }; }
    const u = r.int(2, 9), v = r.int(2, 9), t = r.pick([60, 120, 90, 180, 0]), S = { 0: q(1), 60: q(1, 2), 90: q(0), 120: q(-1, 2), 180: q(-1) }[t]!.mul(q(u * v)); const B = S.mul(q(2)).add(q(u * u + v * v));
    return { statement: c.t(`‖u‖ = ${u}, ‖v‖ = ${v} et l'angle (u, v) mesure ${t}°.`, `‖u‖ = ${u}, ‖v‖ = ${v} and the angle between u and v is ${t}°.`), question: c.t("Calcule u · v, puis ‖u + v‖².", "Work out u · v, then ‖u + v‖²."), ...multi([["s", "u · v", num(S, { decimal: true })], ["n", "‖u + v‖²", num(B)]]), solution: [`u · v = ${u} × ${v} × cos ${t}° = ${formatQ(S)}`, `‖u + v‖² = ${u * u} + 2 × ${parQ(S)} + ${v * v} = ${formatQ(B)}`], hints: ["u · v = ‖u‖ × ‖v‖ × cos(u, v)", "‖u + v‖² = ‖u‖² + 2u · v + ‖v‖²"] };
  },

  /** Signe d'un trinôme et inéquations du second degré. */
  "signe-trinome": (r, d, c) => {
    const x1 = r.int(-6, 3), x2 = x1 + r.int(2, 7), a = d === 1 ? 1 : r.pick([1, 2, -1, -2]), cs = [a * x1 * x2, -a * (x1 + x2), a], gt = r.pick([true, false]), out = gt === a > 0;
    const IN = c.l === "en" ? `${z(x1)} < x < ${z(x2)}` : `]${z(x1)} ; ${z(x2)}[`, OUT = c.l === "en" ? `x < ${z(x1)} or x > ${z(x2)}` : `]−∞ ; ${z(x1)}[ ∪ ]${z(x2)} ; +∞[`, half = c.l === "en" ? [`x > ${z(x2)}`, `x < ${z(x1)}`] : [`]${z(x2)} ; +∞[`, `]−∞ ; ${z(x1)}[`];
    const lhs = d < 3 ? `${poly(cs)} ${gt ? ">" : "<"} 0` : `${poly([cs[0]! + 3, cs[1]!, a])} ${gt ? ">" : "<"} 3`;
    return { statement: lhs, ...(d === 1 ? { figure: { kind: "plot" as const, xmin: x1 - 2, xmax: x2 + 2, ymin: Math.floor(-((x2 - x1) ** 2) / 4) - 1, ymax: 6, curves: [{ poly: cs }], alt: c.t(`Parabole qui coupe l'axe en ${z(x1)} et ${z(x2)}.`, `Parabola crossing the axis at ${z(x1)} and ${z(x2)}.`) } } : {}), question: c.t("Quel est l'ensemble des solutions ?", "What is the solution set?"), ...choice(r, out ? OUT : IN, [[out ? IN : OUT, c.t("Le trinôme est du signe de a À L'EXTÉRIEUR des racines.", "The quadratic has the sign of a OUTSIDE the roots.")], [half[0]!, c.t("Il faut regarder des deux côtés des racines.", "Look on both sides of the roots.")], [half[1]!, c.t("Il faut regarder des deux côtés des racines.", "Look on both sides of the roots.")]]), solution: [c.t(`Racines : ${z(x1)} et ${z(x2)} ; a = ${z(a)}.`, `Roots: ${z(x1)} and ${z(x2)}; a = ${z(a)}.`), out ? OUT : IN], hints: [c.t("Trouve les racines, puis le signe de a.", "Find the roots, then look at the sign of a.")] };
  },

  "somme-produit": (r, d, c) => {
    const [u, v] = distinct(r, 2, () => r.nz(-9, 9)) as [number, number];
    if (d === 1) return { statement: c.t(`Deux nombres ont pour somme ${z(u + v)} et pour produit ${z(u * v)}.`, `Two numbers have sum ${z(u + v)} and product ${z(u * v)}.`), question: c.t("Quels sont ces deux nombres ? (séparés par « ; »)", "What are the two numbers? (separated by \";\")"), input: "roots", spec: roots([u, v]), solution: [`${poly([u * v, -(u + v), 1])} = 0`, `${z(u)} ; ${z(v)}`], hints: ["x² − Sx + P = 0"] };
    const a = d === 2 ? 1 : r.int(2, 4), S = u + v, Pp = u * v;
    if (d === 2) return { statement: `${poly([a * Pp, -a * S, a])} = 0`, question: c.t("Sans résoudre, donne la somme et le produit des racines.", "Without solving, give the sum and the product of the roots."), ...multi([["s", c.t("Somme", "Sum"), num(S)], ["p", c.t("Produit", "Product"), num(Pp)]]), solution: [`S = −b/a = ${z(S)}`, `P = c/a = ${z(Pp)}`], hints: ["S = −b/a ; P = c/a"] };
    return { statement: c.t(`α et β sont les racines de ${poly([a * Pp, -a * S, a])} = 0.`, `α and β are the roots of ${poly([a * Pp, -a * S, a])} = 0.`), question: c.t("Calcule α² + β², puis 1/α + 1/β.", "Work out α² + β², then 1/α + 1/β."), ...multi([["c", "α² + β²", num(S * S - 2 * Pp)], ["i", "1/α + 1/β", num(q(S, Pp))]]), solution: [`α + β = ${z(S)} ; αβ = ${z(Pp)}`, `α² + β² = ${par(S)}² − 2 × ${par(Pp)} = ${S * S - 2 * Pp}`, `1/α + 1/β = (α + β)/(αβ) = ${formatQ(q(S, Pp))}`], hints: ["α² + β² = (α + β)² − 2αβ"] };
  },

  evolutions: (r, d, c) => {
    const p = r.pick([5, 10, 20, 25, 30, 40, 50]), s = r.pick([1, -1]), who = r.pick(["Le prix du sac de riz", "Le prix du litre d'huile", "Le loyer d'une boutique"]), whoE = r.pick(["The price of a bag of rice", "The price of a litre of oil", "The rent of a shop"]);
    const dir = (k: number, v: number) => c.t(`${k > 0 ? "augmente" : "baisse"} de ${v} %`, `${k > 0 ? "goes up" : "goes down"} by ${v}%`);
    if (d === 1) return { statement: c.t(`${who} ${dir(s, p)}.`, `${whoE} ${dir(s, p)}.`), question: c.t("Par quel nombre est-il multiplié ?", "What number is it multiplied by?"), input: "number", spec: num(q(100 + s * p, 100), { decimal: true }), solution: [`1 ${s > 0 ? "+" : "−"} ${p}/100 = ${c.dec(q(100 + s * p, 100))}`], hints: [c.t("Une hausse donne un nombre plus grand que 1.", "An increase gives a number greater than 1.")] };
    const p2 = r.pick([10, 20, 25, 50]), s2 = r.pick([1, -1]), k = q(100 + s * p, 100).mul(q(100 + s2 * p2, 100)), t = k.sub(q(1)).mul(q(100));
    if (d === 2) return { statement: c.t(`${who} ${dir(s, p)}, puis ${dir(s2, p2)}.`, `${whoE} ${dir(s, p)}, then ${dir(s2, p2)}.`), question: c.t("Quel est le taux d'évolution global, en % (négatif pour une baisse) ?", "What is the overall percentage change (negative for a fall)?"), input: "number", spec: num(t, { decimal: true }), solution: [`${c.dec(q(100 + s * p, 100))} × ${c.dec(q(100 + s2 * p2, 100))} = ${c.dec(k)}`, `(${c.dec(k)} − 1) × 100 = ${c.dec(t)} %`], hints: [c.t("On multiplie les coefficients, on n'additionne pas les pourcentages.", "Multiply the multipliers, do not add the percentages.")] };
    const base = 1000 * r.int(2, 30), fin = (base * (100 + s * p)) / 100;
    return { statement: c.t(`${who} ${dir(s, p)} et vaut maintenant ${c.fcfa(fin)}.`, `${whoE} ${dir(s, p)} and is now ${c.fcfa(fin)}.`), question: c.t("Combien valait-il avant, en FCFA ?", "What was it before, in FCFA?"), input: "number", spec: num(base), solution: [`${c.n(fin)} ÷ ${c.dec(q(100 + s * p, 100))} = ${c.n(base)}`], hints: [c.t("Pour revenir en arrière, on divise par le coefficient.", "To go back, divide by the multiplier.")] };
  },

  limites: (r, d, c) => {
    const inf = ["+∞", "−∞", "0"], a = r.nz(-5, 5), b = r.nz(-6, 6), e = r.nz(-5, 5), f = r.nz(-6, 6), at = r.pick(["+∞", "−∞"] as const), sg = at === "+∞" ? 1 : -1;
    let ex: string, good: string, why: string, where: string = at;
    if (d === 1) { const n = r.pick([2, 3]); ex = poly(n === 2 ? [f, b, a] : [f, b, 0, a]); good = a * sg ** n > 0 ? "+∞" : "−∞"; why = c.t(`Le terme de plus haut degré, ${poly(n === 2 ? [0, 0, a] : [0, 0, 0, a])}, l'emporte.`, `The highest-degree term, ${poly(n === 2 ? [0, 0, a] : [0, 0, 0, a])}, wins.`); }
    else if (d === 2) { const kind = r.int(0, 2); if (kind === 0) { ex = `(${lin(a, b)})/(${lin(e, f)})`; good = formatQ(q(a, e)); why = c.t(`Même degré : quotient ${z(a)}/${par(e)}.`, `Same degree: ratio ${z(a)}/${par(e)}.`); } else if (kind === 1) { ex = `(${lin(a, b)})/(x² + ${Math.abs(f)})`; good = "0"; why = c.t("Le dénominateur a le plus grand degré.", "The denominator has the higher degree."); } else { ex = `(${poly([b, 0, a])})/(${lin(1, f)})`; good = a * sg > 0 ? "+∞" : "−∞"; why = c.t(`Se comporte comme ${z(a) === "1" ? "" : z(a) === "−1" ? "−" : z(a)}x.`, `Behaves like ${z(a) === "1" ? "" : z(a) === "−1" ? "−" : z(a)}x.`); } }
    else { const side = r.pick(["⁺", "⁻"] as const), v = r.nz(-4, 5), k = r.nz(-6, 6); where = `${z(v)}${side}`; ex = `${z(k)}/(${lin(1, -v)})`; good = k > 0 === (side === "⁺") ? "+∞" : "−∞"; why = c.t(`Le dénominateur tend vers 0 par valeurs ${side === "⁺" ? "positives" : "négatives"}.`, `The denominator tends to 0 through ${side === "⁺" ? "positive" : "negative"} values.`); }
    const extra = d === 2 ? [formatQ(q(b, f)), formatQ(q(a, e)), "1"] : [z(a)];
    return { statement: c.t(`f(x) = ${ex}`, `f(x) = ${ex}`), question: c.t(`Quelle est la limite de f quand x tend vers ${where} ?`, `What is the limit of f as x tends to ${where}?`), ...choice(r, good, [...inf, ...extra].map((x) => [x, why] as const)), solution: [why, `lim f(x) = ${good}`], hints: [d === 3 ? c.t("Cherche le signe du dénominateur juste à côté de la valeur.", "Find the sign of the denominator just next to the value.") : c.t("À l'infini, garde les termes de plus haut degré.", "At infinity, keep the highest-degree terms.")] };
  },

  "ln-simplifier": (r, d, c) => {
    const [a, b] = distinct(r, 2, () => r.pick([2, 3, 5, 7])) as [number, number], m = r.int(2, 4), n = r.int(1, 3);
    if (d === 1) { const k = r.int(2, 7), e = r.pick([`ln(e^${k})`, `e^(ln ${k})`, `ln(1/e^${k})`]); return { statement: `A = ${e}`, question: c.t("Combien vaut A ?", "What is A?"), input: "number", spec: num(e.includes("1/") ? -k : k), solution: [c.t("ln et exp se défont l'une l'autre.", "ln and exp undo each other."), `A = ${z(e.includes("1/") ? -k : k)}`], hints: ["ln(eˣ) = x ; e^(ln x) = x"] }; }
    if (d === 2) { const N = a ** m * b ** n; return { statement: `ln(${N}) = p·ln ${a} + q·ln ${b}`, question: c.t("Donne p et q.", "Give p and q."), ...multi([["p", "p", num(m)], ["q", "q", num(n)]]), solution: [`${N} = ${a}^${m} × ${b}^${n}`, `ln ${N} = ${m} ln ${a} + ${n} ln ${b}`.replace(/ 1 ln/g, " ln")], hints: ["ln(ab) = ln a + ln b ; ln(aⁿ) = n ln a"] }; }
    const N = q(a ** m, b ** n);
    return { statement: `A = ${m} ln ${a} − ${n === 1 ? "" : `${n} `}ln ${b} = ln K`, question: c.t("Quel est le nombre K ?", "What is the number K?"), input: "number", spec: num(N), solution: [`${m} ln ${a} = ln ${a ** m} ; ${n === 1 ? "" : `${n} `}ln ${b} = ln ${b ** n}`, `K = ${a ** m}/${b ** n}`], hints: ["ln a − ln b = ln(a/b)"] };
  },

  "ln-exp-equation": (r, d, c) => {
    if (d === 1) { const a = r.int(2, 5), x = r.nz(-5, 6), b = r.nz(-9, 9), k = a * x + b; const e = r.pick([true, false]); return e ? { statement: `e^(${lin(a, b)}) = e^(${z(k)})`.replace("e^(1)", "e"), question: c.t("Trouve x.", "Find x."), input: "number", spec: num(x), solution: [`${lin(a, b)} = ${z(k)}`, `x = ${z(x)}`], hints: [c.t("eᵃ = eᵇ équivaut à a = b.", "eᵃ = eᵇ means a = b.")] } : (() => { const K = r.int(2, 20), X = q(K - b, a); return { statement: `ln(${lin(a, b)}) = ln ${K}`, question: c.t("Trouve x.", "Find x."), input: "number" as const, spec: num(X), solution: [`${lin(a, b)} = ${K}`, `x = ${formatQ(X)}`], hints: [c.t("ln a = ln b équivaut à a = b, avec a et b positifs.", "ln a = ln b means a = b, with a and b positive.")] }; })(); }
    if (d === 2) { const x1 = r.int(1, 7), s = r.int(1, 6), P2 = x1 * (x1 + s); return { statement: `ln x + ln(x + ${s}) = ln ${P2}`, question: c.t("Trouve x. Attention à l'ensemble de validité.", "Find x. Watch the domain."), input: "number", spec: num(x1, { excluded: [{ value: -(x1 + s), reason: c.t("ln x n'existe que pour x > 0.", "ln x only exists for x > 0.") }] }), solution: [`x(x + ${s}) = ${P2}`, `x = ${x1} ${c.t("ou", "or")} x = ${z(-(x1 + s))}`, c.t(`Il faut x > 0 : seule x = ${x1} convient.`, `We need x > 0: only x = ${x1} works.`)], hints: ["ln a + ln b = ln(ab)"] }; }
    const [p, w] = distinct(r, 2, () => r.int(1, 7)) as [number, number], one = r.pick([true, false]), Y = one ? -w : w, exp = (n: number) => (n === 1 ? "0" : `ln ${n}`);
    const S = -(p + Y), Pp = p * Y; const good = Y > 0 ? `x = ${exp(Math.min(p, Y))} ${c.t("ou", "or")} x = ${exp(Math.max(p, Y))}` : `x = ${exp(p)}`;
    return { statement: `e^(2x) ${S === 0 ? "" : `${S < 0 ? "−" : "+"} ${Math.abs(S) === 1 ? "" : Math.abs(S)}eˣ `}${plus(Pp)} = 0`, question: c.t("Quelles sont les solutions ?", "What are the solutions?"), ...choice(r, good, [[Y > 0 ? `x = ${p} ${c.t("ou", "or")} x = ${Y}` : `x = ${exp(p)} ${c.t("ou", "or")} x = ${exp(w)}`, Y > 0 ? c.t("Ce sont les valeurs de eˣ, pas de x.", "Those are the values of eˣ, not of x.") : c.t(`eˣ = ${z(Y)} est impossible : eˣ est toujours positif.`, `eˣ = ${z(Y)} is impossible: eˣ is always positive.`)], [c.t("Aucune solution", "No solution"), c.t(`eˣ = ${p} a bien une solution.`, `eˣ = ${p} does have a solution.`)], [`x = ${p + 7}`, c.t("Pose X = eˣ.", "Let X = eˣ.")]]), solution: [c.t("On pose X = eˣ.", "Let X = eˣ."), `X = ${p} ${c.t("ou", "or")} X = ${z(Y)}`, good], hints: [c.t("eˣ est toujours strictement positif.", "eˣ is always positive.")] };
  },

  primitive: (r, d, c) => {
    if (d === 1) { const a = r.nz(-6, 6), b = r.nz(-9, 9), k = r.nz(-9, 9); return { statement: `f(x) = ${lin(2 * a, b)}`, question: c.t(`F est la primitive de f telle que F(0) = ${z(k)}. F(x) = ax² + bx + c. Donne a, b et c.`, `F is the antiderivative of f with F(0) = ${z(k)}. F(x) = ax² + bx + c. Give a, b and c.`), ...multi([["a", "a", num(a)], ["b", "b", num(b)], ["c", "c", num(k)]]), solution: [`F(x) = ${poly([k, b, a])}`], hints: [c.t("Dérive ta réponse : tu dois retrouver f.", "Differentiate your answer: you should get f back.")] }; }
    const a = r.pick([2, 3, 4, 5, -2, -3]), b = r.nz(-5, 5), u = lin(a, b), n = r.int(2, 4), inv = (k: number) => (k < 0 ? `−1/${-k}` : `1/${k}`);
    const S = d === 2 ? [
      { f: `e^(${u})`, g: `(${inv(a)})e^(${u})`, b: [`e^(${u})`, `${z(a)}e^(${u})`, `(${inv(a)})e^(${z(a)}x)`] }, { f: `cos(${z(a)}x)`, g: `(${inv(a)})sin(${z(a)}x)`, b: [`${z(a)}sin(${z(a)}x)`, `(${inv(-a)})sin(${z(a)}x)`, `sin(${z(a)}x)`] }, { f: `(${u})^${n}`, g: `(${inv(a * (n + 1))})(${u})^${n + 1}`, b: [`(${inv(n + 1)})(${u})^${n + 1}`, `${z(n * a)}(${u})^${n - 1}`, `(${u})^${n + 1}`] },
    ] : [
      { f: `2x/(x² + ${Math.abs(b)})`, g: `ln(x² + ${Math.abs(b)})`, b: [`1/(x² + ${Math.abs(b)})`, `x²·ln(x² + ${Math.abs(b)})`, `2ln(x² + ${Math.abs(b)})`] }, { f: "2x·e^(x²)", g: "e^(x²)", b: ["x²·e^(x²)", "2e^(x²)", "e^(x³/3)"] }, { f: "x·e^x", g: "(x − 1)e^x", b: ["x·e^x", "(x²/2)e^x", "(x + 1)e^x"] }, { f: "(ln x)/x", g: "(ln x)²/2", b: ["(ln x)²", "1/x²", "ln(ln x)"] }, { f: "ln x", g: "x·ln x − x", b: ["1/x", "x·ln x", "x·ln x + x"] },
    ];
    const s = r.pick(S);
    return { statement: `f(x) = ${s.f}`, question: c.t("Laquelle de ces fonctions est une primitive de f ?", "Which function is an antiderivative of f?"), ...choice(r, s.g, s.b.map((x) => [x, c.t("Dérive cette fonction : on ne retrouve pas f.", "Differentiate it: you do not get f.")] as const)), solution: [c.t(`En dérivant ${s.g}, on retrouve ${s.f}.`, `Differentiating ${s.g} gives ${s.f}.`)], hints: [c.t("Dérive chaque proposition.", "Differentiate each option.")] };
  },

  integrale: (r, d, c) => {
    const lo = r.int(-2, 1), hi = lo + r.int(1, 3), cs = d === 1 ? [r.nz(-6, 8), r.nz(-3, 4) * 2] : [r.nz(-6, 6), r.nz(-4, 4), r.nz(-3, 3)];
    const F = (x: number) => cs.reduce((s, k, i) => s.add(q(k * x ** (i + 1), i + 1)), q(0));
    if (d === 3) { const [u, v] = [r.int(-3, 0), r.int(1, 4)], ar = q((v - u) ** 3, 6); return { statement: c.t(`La parabole y = ${poly([-(u * v), u + v, -1])} coupe l'axe des abscisses en ${z(u)} et ${z(v)}.`, `The curve y = ${poly([-(u * v), u + v, -1])} meets the x-axis at ${z(u)} and ${z(v)}.`), figure: { kind: "plot", xmin: u - 1, xmax: v + 1, ymin: -3, ymax: Math.ceil((v - u) ** 2 / 4) + 1, curves: [{ poly: [-(u * v), u + v, -1] }], alt: c.t("Parabole tournée vers le bas.", "Parabola opening downwards.") }, question: c.t("Quelle est l'aire exacte entre la courbe et l'axe, en unités d'aire ?", "What is the exact area between the curve and the axis?"), input: "number", spec: num(ar), solution: [`∫ (${poly([-(u * v), u + v, -1])}) dx`, c.t(`entre ${z(u)} et ${z(v)} : ${formatQ(ar)}`, `from ${z(u)} to ${z(v)}: ${formatQ(ar)}`)], hints: [c.t("Entre les racines, la fonction est positive : l'aire est l'intégrale.", "Between the roots the function is positive: the area is the integral.")] }; }
    const v = F(hi).sub(F(lo));
    return { statement: `I = ∫ (${poly(cs)}) dx, ${c.t(`de ${z(lo)} à ${z(hi)}`, `from ${z(lo)} to ${z(hi)}`)}`, question: c.t("Calcule I (valeur exacte).", "Work out I (exact value)."), input: "number", spec: num(v), solution: [`F(x) = ${poly([q(0), ...cs.map((k, i) => q(k, i + 1))])}`, `I = F(${z(hi)}) − F(${z(lo)}) = ${formatQ(F(hi))} − ${parQ(F(lo))} = ${formatQ(v)}`], hints: ["∫ f = F(b) − F(a)"] };
  },

  "complexe-point": (r, d, c) => {
    for (;;) {
      const [a, b, e, f] = [r.int(-5, 5), r.nz(-4, 4), r.int(-3, 3), r.nz(-3, 3)];
      const [txt, x, y, why] = d === 1 ? [`z = ${cplx(a, b)}`, a, b, `Re(z) = ${z(a)} ; Im(z) = ${z(b)}`] as const : d === 2 ? r.pick([[`z = ${cplx(a, b)}, w = z̄`, a, -b, c.t(`Le conjugué change le signe de la partie imaginaire : ${cplx(a, -b)}.`, `The conjugate changes the sign of the imaginary part: ${cplx(a, -b)}.`)], [`w = (${cplx(a, b)}) + (${cplx(e, f)})`, a + e, b + f, `w = ${cplx(a + e, b + f)}`]] as const) : r.pick([[`w = i(${cplx(a, b)})`, -b, a, `i × (${cplx(a, b)}) = ${cplx(-b, a)}`], [`w = (${cplx(e, f)})(1 + i)`, e - f, e + f, `w = ${cplx(e - f, e + f)}`]] as const);
      if (Math.abs(x) > 6 || Math.abs(y) > 5) continue;
      return { statement: txt, question: d === 1 ? c.t("Place le point d'affixe z.", "Mark the point that represents z.") : c.t("Place le point d'affixe w.", "Mark the point that represents w."), ...point(x, y), solution: [why, `(${z(x)} ; ${z(y)})`], hints: [c.t("Partie réelle : horizontale. Partie imaginaire : verticale.", "Real part: across. Imaginary part: up.")] };
    }
  },

  "complexe-calcul": (r, d, c) => {
    const [a, b, e, f] = [r.nz(-5, 5), r.nz(-5, 5), r.nz(-4, 4), r.nz(-4, 4)], ask = c.t("Écris Z = a + bi : donne a et b.", "Write Z = a + bi: give a and b.");
    if (d < 3) return { statement: `Z = (${cplx(a, b)})(${cplx(e, d === 1 ? f : -f)})`, question: ask, ...(() => { const g = d === 1 ? f : -f; return multi([["a", "a", num(a * e - b * g)], ["b", "b", num(a * g + b * e)]]); })(), solution: [`i² = −1`, `Z = ${cplx(a * e - b * (d === 1 ? f : -f), a * (d === 1 ? f : -f) + b * e)}`], hints: [c.t("Développe comme d'habitude, puis remplace i² par −1.", "Expand as usual, then replace i² with −1.")] };
    const D = e * e + f * f, x = q(a * e + b * f, D), y = q(b * e - a * f, D);
    return { statement: `Z = (${cplx(a, b)})/(${cplx(e, f)})`, question: ask, ...multi([["a", "a", num(x)], ["b", "b", num(y)]]), solution: [c.t(`On multiplie en haut et en bas par ${cplx(e, -f)}.`, `Multiply top and bottom by ${cplx(e, -f)}.`), `Z = (${cplx(a * e + b * f, b * e - a * f)})/${D}`, `a = ${formatQ(x)} ; b = ${formatQ(y)}`], hints: [c.t("Le conjugué du dénominateur rend le dénominateur réel.", "The conjugate of the denominator makes it real.")] };
  },

  "module-argument": (r, d, c) => {
    const k = r.int(1, 5), F1: [string, string][] = [[cplx(k, k), `${k === 1 ? "" : k}√2 ; π/4`], [cplx(0, k + 1), `${k + 1} ; π/2`], [z(-(k + 2)), `${k + 2} ; π`], [cplx(k, -k), `${k === 1 ? "" : k}√2 ; −π/4`], [cplx(-k, k), `${k === 1 ? "" : k}√2 ; 3π/4`], [`${k} + ${k === 1 ? "" : k}i√3`, `${2 * k} ; π/3`], [`${k === 1 ? "" : k}√3 + ${k === 1 ? "" : k}i`, `${2 * k} ; π/6`], [`−${k} + ${k === 1 ? "" : k}i√3`, `${2 * k} ; 2π/3`]];
    if (d === 2) { const [a, b, h] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [2, 3, 0], [1, 4, 0], [2, 5, 0]] as const), x = a * r.pick([1, -1]), y = b * r.pick([1, -1]); const [s, m] = surd(a * a + b * b); return { statement: `z = ${cplx(x, y)}`, question: c.t("Quel est le module de z (valeur exacte) ?", "What is the modulus of z (exact value)?"), input: "number", spec: num(h || `${s}√(${m})`), solution: [`|z| = √(${par(x)}² + ${par(y)}²) = √${a * a + b * b}${h ? ` = ${h}` : ""}`], hints: ["|a + bi| = √(a² + b²)"] }; }
    const list = r.shuffle(d === 1 ? F1.slice(0, 3) : F1).slice(0, d === 1 ? 3 : 4);
    return { statement: c.t("Chaque nombre complexe a un module et un argument.", "Each complex number has a modulus and an argument."), question: c.t("Relie chaque nombre à « module ; argument ».", "Match each number to \"modulus ; argument\"."), ...pairs(r, list, [r.shuffle(F1.filter((x) => !list.includes(x)))[0]![1]]), solution: list.map(([a, b]) => `${a} : ${b}`), hints: [c.t("Place d'abord le point : tu vois son quadrant.", "Mark the point first: you will see its quadrant.")] };
  },

  "arbre-proba": (r, d, c) => {
    const p = 10 * r.int(2, 8), a = 10 * r.int(1, 9), b = 10 * r.int(1, 9), pct = (x: number) => c.dec(q(x, 100));
    const T = q(p * a + (100 - p) * b, 10_000), fig = { kind: "tree" as const, first: ["A", "Ā"] as [string, string], p: [pct(p), pct(100 - p)] as [string, string], second: ["B", "B̄"] as [string, string], q: [pct(a), pct(100 - a), pct(b), pct(100 - b)] as [string, string, string, string], alt: c.t(`Arbre : P(A) = ${pct(p)}, P(B sachant A) = ${pct(a)}, P(B sachant Ā) = ${pct(b)}.`, `Tree: P(A) = ${pct(p)}, P(B given A) = ${pct(a)}, P(B given Ā) = ${pct(b)}.`) };
    const J = q(p * a, 10_000), hint = c.t("Le long d'un chemin, on multiplie ; entre deux chemins, on additionne.", "Along a path multiply; between paths add.");
    if (d === 1) return { statement: c.t("On suit l'arbre de probabilités.", "Follow the probability tree."), figure: fig, question: c.t("Quelle est la probabilité de A ∩ B ?", "What is P(A ∩ B)?"), input: "number", spec: num(J, { decimal: true }), solution: [`${pct(p)} × ${pct(a)} = ${c.dec(J)}`], hints: [hint] };
    if (d === 2) return { statement: c.t("On suit l'arbre de probabilités.", "Follow the probability tree."), figure: fig, question: c.t("Quelle est la probabilité de B ?", "What is P(B)?"), input: "number", spec: num(T, { decimal: true }), solution: [`${pct(p)} × ${pct(a)} + ${pct(100 - p)} × ${pct(b)} = ${c.dec(T)}`], hints: [hint] };
    const V = J.div(T);
    return { statement: c.t("On suit l'arbre de probabilités. On sait que B est réalisé.", "Follow the probability tree. We know that B happened."), figure: fig, question: c.t("Quelle est la probabilité de A sachant B (fraction) ?", "What is the probability of A given B (as a fraction)?"), input: "number", spec: num(V), solution: [`P(A ∩ B) = ${c.dec(J)} ; P(B) = ${c.dec(T)}`, `${c.dec(J)} ÷ ${c.dec(T)} = ${formatQ(V)}`], hints: [c.t("P(A sachant B) = P(A ∩ B) ÷ P(B).", "P(A given B) = P(A ∩ B) ÷ P(B).")] };
  },

  binomiale: (r, d, c) => {
    const [a, b] = r.pick([[1, 2], [1, 3], [1, 4], [2, 3], [1, 5]] as const), n = d === 1 ? r.int(2, 3) : r.int(3, 5), k = r.int(1, n - 1), p = q(a, b), s = q(1).sub(p), Pk = (j: number) => q(C(n, j)).mul(p.pow(j)).mul(s.pow(n - j));
    if (d === 3) { const v = q(1).sub(Pk(0)); return { statement: c.t(`X suit la loi binomiale de paramètres n = ${n} et p = ${a}/${b}.`, `X has a binomial distribution with n = ${n} and p = ${a}/${b}.`), question: c.t("Calcule P(X ≥ 1) et l'espérance E(X).", "Work out P(X ≥ 1) and the mean E(X)."), ...multi([["p", "P(X ≥ 1)", num(v)], ["e", "E(X)", num(q(n).mul(p))]]), solution: [`P(X ≥ 1) = 1 − (${formatQ(s)})^${n} = ${formatQ(v)}`, `E(X) = np = ${formatQ(q(n).mul(p))}`], hints: [c.t("« Au moins un » : passe par le contraire.", "\"At least one\": use the complement.")] }; }
    return { statement: c.t(`On répète ${n} fois, de façon indépendante, une épreuve dont la probabilité de succès est ${a}/${b}.`, `An experiment with probability of success ${a}/${b} is repeated ${n} times independently.`), question: c.t(`Quelle est la probabilité d'obtenir exactement ${k} succès (fraction) ?`, `What is the probability of exactly ${k} success${k > 1 ? "es" : ""} (as a fraction)?`), input: "number", spec: num(Pk(k)), solution: [`C(${n}, ${k}) = ${C(n, k)}`, `${C(n, k)} × (${a}/${b})^${k} × (${formatQ(s)})^${n - k} = ${formatQ(Pk(k))}`], hints: ["P(X = k) = C(n, k) × pᵏ × (1 − p)ⁿ⁻ᵏ"] };
  },

  esperance: (r, d, c) => {
    const x = [-100 * r.int(1, 5), 0, 100 * r.int(1, 8), 100 * r.int(9, 20)], w = r.shuffle([[4, 3, 2, 1], [5, 2, 2, 1], [3, 3, 3, 1], [6, 2, 1, 1]])[0]!, E = q(x.reduce((s, v, i) => s + v * w[i]!, 0), 10);
    if (d === 2) { const miss = r.int(0, 3); return { statement: c.t("Loi de probabilité du gain X (en FCFA). Une case est effacée.", "Probability distribution of the winnings X (in FCFA). One box is missing."), figure: { kind: "table", head: ["X", ...x.map((v) => c.n(v))], rows: [["P", ...w.map((v, i) => (i === miss ? "?" : c.dec(q(v, 10))))]], alt: x.map((v, i) => `${z(v)} : ${i === miss ? "?" : c.dec(q(w[i]!, 10))}`).join(" ; ") }, question: c.t("Trouve la probabilité manquante et l'espérance de X.", "Find the missing probability and the mean of X."), ...multi([["p", c.t("Probabilité manquante", "Missing probability"), num(q(w[miss]!, 10), { decimal: true })], ["e", c.t("Espérance (FCFA)", "Mean (FCFA)"), num(E, { decimal: true })]]), solution: [c.t("La somme des probabilités vaut 1.", "The probabilities add up to 1."), `E(X) = ${c.dec(E)}`], hints: [c.t("Le total des probabilités est toujours 1.", "The probabilities always add up to 1.")] }; }
    if (d === 3) { const s0 = r.int(0, 4), e0 = r.int(1, 3), v = [s0, s0 + e0, s0 + 2 * e0], g = r.pick([[1, 2, 1], [1, 1, 2], [2, 1, 1]]), m = q(v.reduce((s, a, i) => s + a * g[i]!, 0), 4), V = q(v.reduce((s, a, i) => s + a * a * g[i]!, 0), 4).sub(m.pow(2)); return { statement: c.t("Loi de probabilité de X.", "Probability distribution of X."), figure: { kind: "table", head: ["X", ...v.map(String)], rows: [["P", ...g.map((k) => formatQ(q(k, 4)))]], alt: v.map((a, i) => `${a} : ${formatQ(q(g[i]!, 4))}`).join(" ; ") }, question: c.t("Calcule l'espérance et la variance de X (fractions).", "Work out the mean and the variance of X (fractions)."), ...multi([["e", "E(X)", num(m, { decimal: true })], ["v", "V(X)", num(V, { decimal: true })]]), solution: [`E(X) = ${formatQ(m)}`, `V(X) = E(X²) − E(X)² = ${formatQ(V)}`], hints: ["V(X) = E(X²) − [E(X)]²"] }; }
    return { statement: c.t("Loi de probabilité du gain X (en FCFA) à un jeu.", "Probability distribution of the winnings X (in FCFA) in a game."), figure: { kind: "table", head: ["X", ...x.map((v) => c.n(v))], rows: [["P", ...w.map((v) => c.dec(q(v, 10)))]], alt: x.map((v, i) => `${z(v)} : ${c.dec(q(w[i]!, 10))}`).join(" ; ") }, question: c.t("Quelle est l'espérance de X, en FCFA ?", "What is the mean of X, in FCFA?"), input: "number", spec: num(E, { decimal: true }), solution: [x.map((v, i) => `${par(v)} × ${c.dec(q(w[i]!, 10))}`).join(" + ") + ` = ${c.dec(E)}`], hints: [c.t("Multiplie chaque gain par sa probabilité, puis additionne.", "Multiply each value by its probability, then add.")] };
  },

  "point-moyen": (r, d, c) => {
    const n = 4, xs = [1, 2, 3, 4].map((x) => x + (d > 1 ? r.int(0, 1) * 4 : 0)).sort((a, b) => a - b), ys = xs.map(() => r.int(4, 20)); while (ys.reduce((a, b) => a + b, 0) % 4) ys[0]!++; const mx = q(xs.reduce((a, b) => a + b, 0), n), my = q(ys.reduce((a, b) => a + b, 0), n);
    const tab = { kind: "table" as const, head: ["x", ...xs.map(String)], rows: [["y", ...ys.map(String)]], alt: xs.map((x, i) => `(${x} ; ${ys[i]})`).join(", ") };
    if (d < 3) return { statement: c.t("Série statistique à deux variables.", "Bivariate data."), figure: tab, question: c.t("Donne les coordonnées du point moyen G.", "Give the coordinates of the mean point G."), ...multi([["x", "x", num(mx, { decimal: true })], ["y", "y", num(my, { decimal: true })]]), solution: [`G(${c.dec(mx)} ; ${c.dec(my)})`], hints: [c.t("G a pour coordonnées la moyenne des x et la moyenne des y.", "G is (mean of x, mean of y).")] };
    const a = r.nz(-3, 4), u = 2 * r.int(1, 2), b = r.int(5, 15), x1 = r.int(1, 4), x2 = x1 + u, t = x2 + r.int(3, 8), Y = (x: number) => a * x + b + 12;
    return { statement: c.t(`Méthode de Mayer : la droite passe par les deux points moyens G₁(${x1} ; ${Y(x1)}) et G₂(${x2} ; ${Y(x2)}).`, `The line of best fit passes through the two mean points G₁(${x1}, ${Y(x1)}) and G₂(${x2}, ${Y(x2)}).`), question: c.t(`Quelle valeur de y prévoit-elle pour x = ${t} ?`, `What value of y does it predict for x = ${t}?`), input: "number", spec: num(Y(t)), solution: [`a = (${Y(x2)} − ${Y(x1)}) ÷ (${x2} − ${x1}) = ${z(a)}`, `y = ${lin(a, b + 12)}`, `y(${t}) = ${z(Y(t))}`], hints: [c.t("Trouve d'abord l'équation de la droite.", "Find the equation of the line first.")] };
  },

  congruences: (r, d, c) => {
    const n = r.int(3, 13);
    if (d === 1) { const a = r.int(30, 400) * r.pick([1, -1]), v = ((a % n) + n) % n; return { statement: `${z(a)} ≡ r [${n}]`, question: c.t(`Quel est le reste r, avec 0 ≤ r < ${n} ?`, `What is r, with 0 ≤ r < ${n}?`), input: "number", spec: num(v), solution: [`${z(a)} = ${n} × ${par((a - v) / n)} + ${v}`], hints: [c.t("Le reste est toujours positif, même pour un nombre négatif.", "The remainder is never negative, even for a negative number.")] }; }
    if (d === 2) { let a: number; do a = r.int(2, 9); while (gcd(a, n) !== 1 || a % n === 1); const e = r.int(10, 60); let v = 1; for (let i = 0; i < e; i++) v = (v * a) % n; const cyc: string[] = []; let t = 1; for (let i = 1; i <= 6; i++) { t = (t * a) % n; cyc.push(`${a}^${i} ≡ ${t}`); } return { statement: `${a}^${e} ≡ r [${n}]`, question: c.t(`Quel est le reste r, avec 0 ≤ r < ${n} ?`, `What is r, with 0 ≤ r < ${n}?`), input: "number", spec: num(v), solution: [cyc.join(" ; ") + ` [${n}]`, `${a}^${e} ≡ ${v} [${n}]`], hints: [c.t("Cherche un cycle dans les premières puissances.", "Look for a cycle in the first powers.")] }; }
    let a: number; do a = r.int(2, 12); while (gcd(a, n) !== 1 || a % n === 1); const x = r.int(0, n - 1), b = (a * x) % n;
    return { statement: `${a}x ≡ ${b} [${n}]`, question: c.t(`Quel est l'entier x, avec 0 ≤ x < ${n} ?`, `What is x, with 0 ≤ x < ${n}?`), input: "number", spec: num(x), solution: [`${a} × ${x} = ${a * x} ≡ ${b} [${n}]`], hints: [c.t(`${a} et ${n} sont premiers entre eux : il y a une seule solution. Essaie les valeurs.`, `${a} and ${n} are coprime: there is exactly one solution. Try the values.`)] };
  },

  "equa-diff": (r, d, c) => {
    const a = r.nz(-5, 5), b = r.nz(-5, 5) * a, k = r.nz(-6, 6), K = (v: number) => (v === 1 ? "" : v === -1 ? "−" : z(v)), EX = (v: number) => (v === 1 ? "e^x" : `e^(${K(v)}x)`), e = EX(a), E1 = d === 1 ? `y′ = ${K(a)}y` : `y′ = ${K(a)}y ${plus(b)}`, y0 = d === 1 ? k : k - b / a, cst = -b / a;
    const g = d === 1 ? `${K(k)}${e}` : `${K(k)}${e} ${plus(cst)}`;
    if (d === 3) { const w = r.int(2, 6), A1 = r.nz(-5, 5), B = r.nz(-5, 5), T = (u: number, v: number, m: number) => `${K(u)}cos(${m}x) ${v < 0 ? "−" : "+"} ${Math.abs(v) === 1 ? "" : Math.abs(v)}sin(${m}x)`; return { statement: `y″ + ${w * w}y = 0, y(0) = ${z(A1)}, y′(0) = ${z(B * w)}`, question: c.t("Quelle est la solution ?", "What is the solution?"), ...choice(r, `y = ${T(A1, B, w)}`, [[`y = ${T(A1, B, w * w)}`, c.t(`ω² = ${w * w}, donc ω = ${w}.`, `ω² = ${w * w}, so ω = ${w}.`)], [`y = ${T(A1, B * w, w)}`, c.t("En dérivant sin(ωx), un facteur ω apparaît.", "Differentiating sin(ωx) brings out a factor ω.")], [`y = ${K(A1)}e^(${w}x) ${plus(B)}`, c.t("Le signe + donne des solutions en cos et sin.", "The + sign gives cos and sin solutions.")]]), solution: [`ω² = ${w * w}, ω = ${w}`, `y(0) = A = ${z(A1)} ; y′(0) = ${w}B = ${z(B * w)}, B = ${z(B)}`], hints: ["y″ + ω²y = 0 : y = A cos(ωx) + B sin(ωx)"] }; }
    return { statement: `${E1}, y(0) = ${z(y0)}`, question: c.t("Quelle est la solution ?", "What is the solution?"), ...choice(r, `y = ${g}`, [[`y = ${K(k)}${EX(-a)}${d === 1 ? "" : ` ${plus(cst)}`}`, c.t("Vérifie le signe dans l'exponentielle.", "Check the sign in the exponential.")], [d === 1 ? `y = ${e} ${plus(k)}` : `y = ${K(k)}${e} ${plus(b / a)}`, c.t("Vérifie en remplaçant dans l'équation.", "Check by substituting into the equation.")], [d === 1 ? `y = ${K(a)}${EX(k)}` : `y = ${K(y0 === 0 ? 7 : y0)}${e} ${plus(cst)}`, c.t("Vérifie la condition y(0).", "Check the condition y(0).")]]), solution: [d === 1 ? c.t("Les solutions de y′ = ay sont y = Ceᵃˣ.", "The solutions of y′ = ay are y = Ceᵃˣ.") : c.t(`Solution constante : y = ${z(cst)}. On ajoute C${e}.`, `Constant solution: y = ${z(cst)}. Add C${e}.`), `y = ${g}`], hints: [c.t("Utilise y(0) pour trouver la constante.", "Use y(0) to find the constant.")] };
  },

  radians: (r, d, c) => {
    const deg = r.pick([15, 20, 30, 36, 40, 45, 60, 72, 75, 90, 100, 108, 120, 135, 144, 150, 210, 225, 240, 270, 300, 315]);
    if (d === 1) return { statement: c.t(`On considère un angle de ${radian(deg)} radians.`, `Take an angle of ${radian(deg)} radians.`), question: c.t("Combien cela fait-il en degrés ?", "How many degrees is that?"), input: "number", spec: num(deg), solution: [`${radian(deg)} × 180/π = ${deg}`], hints: ["π rad = 180°"] };
    if (d === 2) return { statement: c.t(`Un angle mesure ${deg}°, soit kπ radians.`, `An angle is ${deg}°, which is kπ radians.`), question: c.t("Donne k sous forme de fraction irréductible.", "Give k as a fraction in its lowest terms."), input: "number", spec: num(q(deg, 180)), solution: [`${deg}/180 = ${formatQ(q(deg, 180))}`], hints: ["π rad = 180°"] };
    const R1 = r.int(2, 12), [a, b] = r.pick([[1, 2], [3, 2], [5, 4], [2, 5], [6, 5], [4, 5]] as const), th = q(a, b);
    return { statement: c.t(`Un secteur a un rayon de ${R1} cm et un angle de ${c.dec(th)} rad.`, `A sector has radius ${R1} cm and angle ${c.dec(th)} rad.`), question: c.t("Donne la longueur de l'arc et l'aire du secteur.", "Give the arc length and the area of the sector."), ...multi([["l", c.t("Arc (cm)", "Arc (cm)"), num(th.mul(q(R1)), { decimal: true })], ["a", c.t("Aire (cm²)", "Area (cm²)"), num(th.mul(q(R1 * R1, 2)), { decimal: true })]]), solution: [`${R1} × ${c.dec(th)} = ${c.dec(th.mul(q(R1)))}`, `½ × ${R1}² × ${c.dec(th)} = ${c.dec(th.mul(q(R1 * R1, 2)))}`], hints: ["ℓ = rθ ; A = ½r²θ"] };
  },

  "binome-newton": (r, d, c) => {
    const n = d === 1 ? r.int(3, 5) : r.int(4, 7), a = d === 1 ? 1 : d === 2 ? r.pick([2, 3]) : r.pick([-2, -1, 2, 3]), k = r.int(1, n - 1), u = d === 3 ? r.pick([2, 3]) : 1, v = C(n, k) * u ** k * a ** (n - k);
    return { statement: `(${lin(u, a)})^${n}`, question: c.t(`Quel est le coefficient de x${sup(k) || ""} dans le développement ?`, `What is the coefficient of x${sup(k) || ""} in the expansion?`), input: "number", spec: num(v), solution: [`C(${n}, ${k}) × ${u === 1 ? "" : `${u}^${k} × `}${par(a)}^${n - k} = ${C(n, k)} × ${u === 1 ? "" : `${u ** k} × `}${par(a ** (n - k))} = ${c.n(v)}`], hints: ["(a + b)ⁿ = Σ C(n, k) aᵏ bⁿ⁻ᵏ"] };
  },

  "reste-polynome": (r, d, c) => {
    const h = r.nz(-3, 3), cs = [r.nz(-9, 9), r.nz(-7, 7), r.nz(-5, 5), d === 1 ? 1 : r.nz(-3, 3)], v = P(cs)(h);
    if (d === 3) { const f = (x: number) => x ** 3 + cs[2]! * x ** 2 + cs[1]! * x, k = -f(h); return { statement: `P(x) = x³ ${cs[2]! < 0 ? "−" : "+"} ${Math.abs(cs[2]!) === 1 ? "" : Math.abs(cs[2]!)}x² ${cs[1]! < 0 ? "−" : "+"} ${Math.abs(cs[1]!) === 1 ? "" : Math.abs(cs[1]!)}x + k`, question: c.t(`Pour quelle valeur de k le polynôme P est-il divisible par ${lin(1, -h)} ?`, `For which k is ${lin(1, -h)} a factor of P(x)?`), input: "number", spec: num(k), solution: [`P(${z(h)}) = ${z(f(h))} + k = 0`, `k = ${z(k)}`], hints: [c.t("P est divisible par x − a quand P(a) = 0.", "x − a is a factor exactly when P(a) = 0.")] }; }
    return { statement: `P(x) = ${poly(cs)}`, question: c.t(`Quel est le reste de la division de P(x) par ${lin(1, -h)} ?`, `What is the remainder when P(x) is divided by ${lin(1, -h)}?`), input: "number", spec: num(v), solution: [`P(${z(h)}) = ${z(v)}`], hints: [c.t("Le reste de la division par x − a est P(a).", "The remainder on division by x − a is P(a).")] };
  },

  logarithmes: (r, d, c) => {
    const b = r.pick([2, 3, 5, 10]), n = r.int(1, b === 10 ? 4 : 5);
    if (d === 1) { const inv = r.pick([true, false]); return { statement: `A = log${SUB(b)}(${inv ? `1/${b ** n}` : b ** n})`, question: c.t(`Le logarithme est en base ${b}. Combien vaut A ?`, `The logarithm is to base ${b}. What is A?`), input: "number", spec: num(inv ? -n : n), solution: [`${b}^${inv ? `(−${n})` : n} = ${inv ? `1/${b ** n}` : b ** n}`], hints: [c.t("À quelle puissance élever la base ?", "What power of the base gives this number?")] }; }
    if (d === 2) { const e = r.int(1, 3), m = r.int(2, 6), v = b ** e; return { statement: `log${SUB(b)}(${v * m}) − log${SUB(b)}(${m})`, question: c.t(`Logarithmes en base ${b}. Combien cela vaut-il ?`, `Logarithms to base ${b}. What is the value?`), input: "number", spec: num(e), solution: [`log${SUB(b)}(${v * m}/${m}) = log${SUB(b)}(${v}) = ${e}`], hints: ["log x − log y = log(x/y)"] }; }
    const b2 = r.pick([2, 3]), e = r.int(2, 4), shift = r.int(1, 7), sol = b2 ** e - shift;
    return { statement: `log${SUB(b2)}(x + ${shift}) = ${e}`, question: c.t(`Logarithme en base ${b2}. Trouve x.`, `Logarithm to base ${b2}. Find x.`), input: "number", spec: num(sol), solution: [`x + ${shift} = ${b2}^${e} = ${b2 ** e}`, `x = ${z(sol)}`], hints: [c.t("Le logarithme de X en base b vaut n quand X = bⁿ.", "log X to base b is n when X = bⁿ.")] };
  },

  "equation-trigo": (r, d, c) => {
    const f = r.pick(["sin", "cos"] as const), vals = f === "sin" ? (d === 1 ? { "1/2": [30, 150], "√2/2": [45, 135], "√3/2": [60, 120] } : { "1/2": [30, 150], "√3/2": [60, 120], "−1/2": [210, 330], "−√2/2": [225, 315], "−√3/2": [240, 300] }) : d === 1 ? { "1/2": [60, 300], "√2/2": [45, 315], "√3/2": [30, 330] } : { "1/2": [60, 300], "√3/2": [30, 330], "−1/2": [120, 240], "−√2/2": [135, 225], "−√3/2": [150, 210] };
    const [v, s] = r.pick((Object.entries(vals) as [string, [number, number]][]).filter(([, a]) => d < 3 || a.every((x) => x % 2 === 0))), S = d === 3 ? s.map((x) => x / 2).flatMap((x) => [x, x + 180]).sort((a, b) => a - b) : s;
        return { statement: `${f} ${d === 3 ? "2x" : "x"} = ${v}`, question: c.t("Donne toutes les solutions en degrés, avec 0 ≤ x < 360 (séparées par « ; »).", "Give all the solutions in degrees, with 0 ≤ x < 360 (separated by \";\")."), input: "roots", spec: roots(S), solution: [...(d === 3 ? [`2x = ${s[0]} ; ${s[1]} ; ${s[0] + 360} ; ${s[1] + 360}`] : [f === "sin" ? c.t("sin x est une hauteur : deux points symétriques par rapport à l'axe vertical.", "sin x is a height: two points, mirror images in the vertical axis.") : c.t("cos x est une abscisse : deux points symétriques par rapport à l'axe horizontal.", "cos x is a horizontal position: two points, mirror images in the horizontal axis.")]), S.join(" ; ")], hints: [c.t("Il y a deux points sur le cercle, pas un seul.", "There are two points on the circle, not one."), ...(d === 3 ? [c.t("2x parcourt deux tours : il y a quatre solutions.", "2x goes round twice: there are four solutions.")] : [])] };
  },

  "vecteurs-3d": (r, d, c) => {
    const V = (v: readonly number[]) => `(${v.map(z).join(" ; ")})`, u = [r.nz(-5, 5), r.nz(-5, 5), r.nz(-5, 5)] as const, v = [r.nz(-5, 5), r.nz(-5, 5), r.nz(-5, 5)] as const;
    if (d === 1) return { statement: `u${V(u)}, v${V(v)}`, question: c.t("Calcule u · v.", "Work out u · v."), input: "number", spec: num(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]), solution: [`${u.map((x, i) => `${par(x)} × ${par(v[i]!)}`).join(" + ")} = ${z(u[0] * v[0] + u[1] * v[1] + u[2] * v[2])}`], hints: ["u · v = xx′ + yy′ + zz′"] };
    if (d === 2) { const w = r.pick([[1, 2, 2], [2, 3, 6], [1, 4, 8], [4, 4, 7], [2, 6, 9]] as const).map((x) => x * r.pick([1, -1])), n = Math.sqrt(w.reduce((s, x) => s + x * x, 0)); return { statement: `u${V(w)}`, question: c.t("Quelle est la norme de u ?", "What is the length of u?"), input: "number", spec: num(n), solution: [`√(${w.map((x) => x * x).join(" + ")}) = √${n * n} = ${n}`], hints: ["‖u‖ = √(x² + y² + z²)"] }; }
    const X = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
    return { statement: `u${V(u)}, v${V(v)}`, question: c.t("Calcule les coordonnées du produit vectoriel u ∧ v.", "Work out the components of the vector product u × v."), ...multi([["x", "x", num(X[0])], ["y", "y", num(X[1])], ["z", "z", num(X[2])]]), solution: [`x = ${par(u[1])} × ${par(v[2])} − ${par(u[2])} × ${par(v[1])} = ${z(X[0])}`, `y = ${par(u[2])} × ${par(v[0])} − ${par(u[0])} × ${par(v[2])} = ${z(X[1])}`, `z = ${par(u[0])} × ${par(v[1])} − ${par(u[1])} × ${par(v[0])} = ${z(X[2])}`], hints: [c.t("Vérifie : le résultat est orthogonal à u et à v.", "Check: the result is perpendicular to u and to v.")] };
  },

  "matrice-produit": (r, d, c) => {
    const M = () => [r.int(-4, 5), r.int(-4, 5), r.int(-4, 5), r.int(-4, 5)] as const, A1 = M(), B = M(), W = (m: readonly number[]) => mat(m.map(z));
    const note = c.t("Le trait | sépare les deux lignes de la matrice.", "The bar | separates the two rows of the matrix.");
    if (d === 1) { const D = A1[0] * A1[3] - A1[1] * A1[2]; return { statement: `${note} A = ${W(A1)}`, question: c.t("Quel est le déterminant de A ?", "What is the determinant of A?"), input: "number", spec: num(D), solution: [`${par(A1[0])} × ${par(A1[3])} − ${par(A1[1])} × ${par(A1[2])} = ${z(D)}`], hints: ["det = ad − bc"] }; }
    if (d === 2) { const X = [A1[0] * B[0] + A1[1] * B[2], A1[0] * B[1] + A1[1] * B[3], A1[2] * B[0] + A1[3] * B[2], A1[2] * B[1] + A1[3] * B[3]]; return { statement: `${note} A = ${W(A1)}, B = ${W(B)}`, question: c.t("Calcule le produit AB = [a  b | c  d].", "Work out AB = [a  b | c  d]."), ...multi(X.map((v, i) => ["abcd"[i]!, "abcd"[i]!, num(v)])), solution: [`AB = ${W(X)}`], hints: [c.t("Ligne de A par colonne de B.", "Row of A times column of B.")] }; }
    let m = A1; for (let i = 0; m[0] * m[3] - m[1] * m[2] === 0; i++) m = M(); const D = m[0] * m[3] - m[1] * m[2], I = [q(m[3], D), q(-m[1], D), q(-m[2], D), q(m[0], D)];
    return { statement: `${note} A = ${W(m)}`, question: c.t("Calcule l'inverse A⁻¹ = [a  b | c  d].", "Work out the inverse A⁻¹ = [a  b | c  d]."), ...multi(I.map((v, i) => ["abcd"[i]!, "abcd"[i]!, num(v)])), solution: [`det A = ${z(D)}`, `A⁻¹ = ${mat(I.map((x) => formatQ(x)))}`], hints: [c.t("Échange a et d, change le signe de b et c, divise par le déterminant.", "Swap a and d, change the signs of b and c, divide by the determinant.")] };
  },

  "serie-somme": (r, d, c) => {
    const [a, b] = r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [-1, 2], [-1, 3]] as const), u = r.int(1, 12), k = q(a, b), S = q(u).div(q(1).sub(k));
    if (d < 3) return { statement: c.t(`Suite géométrique : premier terme ${u}, raison ${formatQ(k)}.`, `Geometric series: first term ${u}, common ratio ${formatQ(k)}.`), question: d === 1 ? c.t("Quelle est la limite de la somme de ses termes ?", "What is the sum to infinity?") : c.t("Donne la somme des trois premiers termes, puis la limite de la somme.", "Give the sum of the first three terms, then the sum to infinity."), ...(d === 1 ? { input: "number" as const, spec: num(S) } : multi([["t", "S₃", num(q(u).mul(q(1).add(k).add(k.pow(2))))], ["s", "S∞", num(S)]])), solution: [`S∞ = ${u} ÷ (1 − ${parQ(k)}) = ${formatQ(S)}`], hints: ["S∞ = a/(1 − r), |r| < 1"] };
    const n = r.int(5, 14); return { statement: c.t(`On calcule Σ k(k + 1), pour k allant de 1 à ${n}.`, `Consider Σ k(k + 1), for k from 1 to ${n}.`), question: c.t("Quelle est la valeur de cette somme ?", "What is the value of this sum?"), input: "number", spec: num((n * (n + 1) * (n + 2)) / 3), solution: ["Σk² = n(n + 1)(2n + 1)/6 ; Σk = n(n + 1)/2", `${n} × ${n + 1} × ${n + 2} ÷ 3 = ${c.n((n * (n + 1) * (n + 2)) / 3)}`], hints: ["k(k + 1) = k² + k"] };
  },

  cinematique: (r, d, c) => {
    const u = r.int(0, 15), a = r.int(1, 5), t = 2 * r.int(1, 6), v = u + a * t, s = u * t + (a * t * t) / 2, st = c.t(`Un véhicule roule à ${u} m/s et accélère de façon constante de ${a} m/s².`, `A vehicle moving at ${u} m/s accelerates uniformly at ${a} m/s².`);
    if (d === 1) return { statement: st, question: c.t(`Quelle est sa vitesse après ${t} s, en m/s ?`, `What is its speed after ${t} s, in m/s?`), input: "number", spec: num(v), solution: [`v = u + at = ${u} + ${a} × ${t} = ${v}`], hints: ["v = u + at"] };
    if (d === 2) return { statement: st, question: c.t(`Quelle distance parcourt-il en ${t} s, en m ?`, `How far does it travel in ${t} s, in m?`), input: "number", spec: num(s), solution: [`s = ut + ½at² = ${u * t} + ${(a * t * t) / 2} = ${s}`], hints: ["s = ut + ½at²"] };
    const V = 5 * r.int(2, 8), D = V * r.int(2, 5), dec = q(V * V, 2 * D), T = q(2 * D, V);
    return { statement: c.t(`Un véhicule lancé à ${V} m/s freine de façon constante et s'arrête en ${D} m.`, `A vehicle at ${V} m/s brakes uniformly and stops in ${D} m.`), question: c.t("Donne la décélération (m/s²) et la durée du freinage (s).", "Give the deceleration (m/s²) and the braking time (s)."), ...multi([["a", c.t("Décélération", "Deceleration"), num(dec, { decimal: true })], ["t", c.t("Durée", "Time"), num(T, { decimal: true })]]), solution: [`0 = ${V}² − 2a × ${D} : a = ${c.dec(dec)}`, `t = ${V} ÷ ${c.dec(dec)} = ${c.dec(T)}`], hints: ["v² = u² + 2as"] };
  },

  "quantite-mouvement": (r, d, c) => {
    for (;;) {
      const m1 = r.int(1, 8), m2 = r.int(1, 8), u1 = r.int(2, 12), u2 = d === 1 ? 0 : r.nz(-8, 6);
      if (d < 3) { const V = q(m1 * u1 + m2 * u2, m1 + m2); if (V.isZero() || u2 >= u1) continue; return { statement: c.t(`Un chariot de ${m1} kg roule à ${u1} m/s et heurte un chariot de ${m2} kg ${u2 === 0 ? "immobile" : `de vitesse ${z(u2)} m/s sur la même droite (un signe − signifie : en sens contraire)`}. Ils restent accrochés.`, `A ${m1} kg trolley moving at ${u1} m/s hits a ${m2} kg trolley ${u2 === 0 ? "at rest" : `with velocity ${z(u2)} m/s along the same line (a − sign means the opposite direction)`}. They stick together.`), question: c.t("Quelle est leur vitesse commune, en m/s ?", "What is their common velocity, in m/s?"), input: "number", spec: num(V, { decimal: true }), solution: [`${m1} × ${u1} + ${m2} × ${par(u2)} = ${m1 + m2} × V`, `V = ${formatQ(V)}`], hints: [c.t("La quantité de mouvement totale se conserve.", "Total momentum is conserved.")] }; }
      const v1 = r.int(-4, 5), v2 = q(m1 * (u1 - v1), m2); if (v2.d !== 1n || v2.toNumber() <= v1) continue; const e = v2.sub(q(v1)).div(q(u1)); if (e.toNumber() > 1 || e.sign() < 0) continue;
      return { statement: c.t(`Une bille de ${m1} kg à ${u1} m/s heurte une bille de ${m2} kg immobile. Après le choc, la première a une vitesse de ${z(v1)} m/s sur la même droite.`, `A ${m1} kg ball at ${u1} m/s hits a ${m2} kg ball at rest. After the collision the first has velocity ${z(v1)} m/s along the same line.`), question: c.t("Donne la vitesse de la seconde, puis le coefficient de restitution e (fraction).", "Give the velocity of the second ball, then the coefficient of restitution e (as a fraction)."), ...multi([["v", c.t("Vitesse (m/s)", "Velocity (m/s)"), num(v2)], ["e", "e", num(e, { decimal: true })]]), solution: [`${m1} × ${u1} = ${m1} × ${par(v1)} + ${m2}v`, `v = ${formatQ(v2)}`, `e = (${formatQ(v2)} − ${par(v1)}) ÷ ${u1} = ${formatQ(e)}`], hints: ["e = (v₂ − v₁)/(u₁ − u₂)"] };
    }
  },

  /** Coniques : lire a, b ou le foyer (technique). */
  coniques: (r, d, c) => {
    const t = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17]] as const), k = r.int(1, 3), sw = r.pick([true, false]), x = k * (sw ? t[1] : t[0]), y = k * (sw ? t[0] : t[1]), h = k * t[2];
    const E1 = (a: number, b: number, s: string) => `x²/${a * a} ${s} y²/${b * b} = 1`;
    if (d === 1) { const [a, b] = distinct(r, 2, () => r.int(2, 9)).sort((p, w) => w - p) as [number, number]; const cen: [string, string][] = [[E1(a, b, "+"), c.t("Ellipse", "Ellipse")], [E1(a, b, "−"), c.t("Hyperbole", "Hyperbola")], [`y² = ${4 * b}x`, c.t("Parabole", "Parabola")], [`x² + y² = ${a * a}`, c.t("Cercle", "Circle")]]; return { statement: c.t("Chaque équation décrit une courbe.", "Each equation describes a curve."), question: c.t("Relie chaque équation à sa courbe.", "Match each equation to its curve."), ...pairs(r, cen), solution: cen.map(([p, w]) => `${p} : ${w}`), hints: [c.t("+ avec deux dénominateurs différents : ellipse. − : hyperbole.", "+ with two different denominators: ellipse. −: hyperbola.")] }; }
    if (d === 2) { const b = r.pick([x, y]), f = b === x ? y : x; return { statement: E1(h, b, "+"), question: c.t("Cette ellipse a pour foyers (c ; 0) et (−c ; 0), avec c > 0. Combien vaut c ?", "This ellipse has foci (c, 0) and (−c, 0), with c > 0. What is c?"), input: "number", spec: num(f), solution: [`c² = ${h * h} − ${b * b} = ${f * f}`, `c = ${f}`], hints: ["c² = a² − b²"] }; }
    return { statement: E1(x, y, "−"), question: c.t("Donne c (foyers (±c ; 0), c > 0) et l'excentricité e = c/a de cette hyperbole.", "Give c (foci (±c, 0), c > 0) and the eccentricity e = c/a of this hyperbola."), ...multi([["c", "c", num(h)], ["e", "e", num(q(h, x), { decimal: true })]]), solution: [`c² = ${x * x} + ${y * y} = ${h * h}, c = ${h}`, `e = ${formatQ(q(h, x))}`], hints: ["c² = a² + b² ; e = c/a"] };
  },

  amortissement: (r, d, c) => {
    const V = 100_000 * r.int(3, 40), n = r.pick([4, 5, 8, 10]), a = V / n, k = r.int(2, n - 1), who = r.pick(NAMES);
    const st = c.t(`L'atelier de ${who} achète une machine à ${c.fcfa(V)}, amortie de façon linéaire sur ${n} ans.`, `${who}'s workshop buys a machine for ${c.fcfa(V)}, depreciated in a straight line over ${n} years.`);
    if (d === 1) return { statement: st, question: c.t("Quelle est l'annuité d'amortissement, en FCFA ?", "What is the yearly depreciation, in FCFA?"), input: "number", spec: num(a), solution: [`${c.n(V)} ÷ ${n} = ${c.n(a)}`], hints: [c.t("Linéaire : la même somme chaque année.", "Straight line: the same amount each year.")] };
    if (d === 2) return { statement: st, question: c.t(`Quelle est sa valeur nette comptable au bout de ${k} ans, en FCFA ?`, `What is its book value after ${k} years, in FCFA?`), input: "number", spec: num(V - k * a), solution: [`${c.n(V)} − ${k} × ${c.n(a)} = ${c.n(V - k * a)}`], hints: [c.t("Valeur d'achat moins les amortissements cumulés.", "Cost minus accumulated depreciation.")] };
    const t = r.pick([20, 25, 40]), W = 1_000_000 * r.int(1, 5), v1 = (W * (100 - t)) / 100, v2 = (v1 * (100 - t)) / 100;
    return { statement: c.t(`Une machine achetée ${c.fcfa(W)} perd chaque année ${t} % de sa valeur de début d'année.`, `A machine bought for ${c.fcfa(W)} loses ${t}% of its start-of-year value every year.`), question: c.t("Combien vaut-elle au bout de 1 an, puis de 2 ans, en FCFA ?", "What is it worth after 1 year, then after 2 years, in FCFA?"), ...multi([["a", c.t("Après 1 an", "After 1 year"), num(v1)], ["b", c.t("Après 2 ans", "After 2 years"), num(v2)]]), solution: [`${c.n(W)} × ${c.dec(q(100 - t, 100))} = ${c.n(v1)}`, `${c.n(v1)} × ${c.dec(q(100 - t, 100))} = ${c.n(v2)}`], hints: [c.t("La deuxième année, on part de la nouvelle valeur.", "In the second year, start from the new value.")] };
  },

  /** Ordre de grandeur de fonctions : qui gagne à l'infini ? */
  "croissance-ranger": (r, d, c) => {
    const x = r.pick(d === 1 ? [2, 3] : [0.5, 4]), k = r.int(2, 3);
    const all: [string, number][] = [[`x²`, x * x], [`x³`, x ** 3], ["√x", Math.sqrt(x)], ["1/x", 1 / x], ...(d === 3 ? [[`x + ${k}`, x + k] as [string, number]] : [["x", x] as [string, number]])];
    const o = order(r, d === 1 ? all.slice(0, 4) : all, "asc"), X = x === 0.5 ? "1/2" : String(x);
    return { statement: c.t(`On prend x = ${X}.`, `Take x = ${X}.`), question: c.t("Range ces nombres du plus petit au plus grand.", "Put these numbers in order, smallest first."), input: o.input, spec: o.spec, solution: [o.sorted.join("  <  ")], hints: [x < 1 ? c.t("Entre 0 et 1, élever au carré rend plus petit.", "Between 0 and 1, squaring makes a number smaller.") : c.t("Au-delà de 1, les puissances grandissent.", "Beyond 1, powers get bigger.")] };
  },
} satisfies Record<string, Gen>;
