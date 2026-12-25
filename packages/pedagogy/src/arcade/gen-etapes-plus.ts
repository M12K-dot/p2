/**
 * Étapes dans l'ordre, pour les méthodes que gen-etapes.ts ne couvrait pas :
 * factoriser, équation produit, inéquation, dériver, tangente, suites,
 * intérêts composés, moyenne, équation de droite, règle de trois, équations
 * différentielles, équations avec exp et ln, distance et milieu.
 * Même règle : chaque ligne vient de la précédente, un seul ordre est juste.
 */
import { type Body, type Ctx, type Gen, type Rng, order, poly, q, z } from "./core";

const P = (x: number) => (x < 0 ? `(${z(x)})` : String(x));
const sg = (v: number) => (v === 0 ? "" : ` ${v < 0 ? "−" : "+"} ${Math.abs(v)}`);
const kx = (k: number, v = "x") => (k === 1 ? v : k === -1 ? `−${v}` : `${z(k)}${v}`);
const lin = (a: number, b: number) => `${kx(a)}${sg(b)}`;

/** Objets du quotidien : la même méthode dans d'autres situations. */
export const ITEMS: readonly (readonly [string, string, string, string])[] = [
  ["Un article", "un article", "An item", "an item"], ["Un pagne", "un pagne", "A wrapper", "a wrapper"], ["Un téléphone", "un téléphone", "A phone", "a phone"],
  ["Un sac de riz", "un sac de riz", "A bag of rice", "a bag of rice"], ["Un vélo", "un vélo", "A bicycle", "a bicycle"], ["Une paire de chaussures", "une paire de chaussures", "A pair of shoes", "a pair of shoes"],
  ["Un cartable", "un cartable", "A school bag", "a school bag"], ["Une radio", "une radio", "A radio", "a radio"],
];
/** Lots vendus à l'unité : [français pluriel, anglais pluriel]. */
export const LOTS: readonly (readonly [string, string])[] = [["pagnes", "wrappers"], ["cahiers", "exercise books"], ["kilos de mangues", "kilos of mangoes"], ["litres d'essence", "litres of fuel"], ["sacs de ciment", "bags of cement"], ["régimes de plantain", "bunches of plantain"], ["stylos", "pens"]];

function steps(r: Rng, c: Ctx, goal: string, lines: readonly string[], hint: string): Body {
  if (new Set(lines).size !== lines.length) throw new Error(`étapes en double : ${lines.join(" / ")}`);
  const o = order(r, lines.map((x, i) => [x, i] as const), "asc");
  return {
    statement: goal, question: c.t("Remets les lignes dans l'ordre, de la première à la dernière.", "Put the lines in order, from first to last."), input: o.input, spec: o.spec,
    solution: [...lines], hints: [hint, c.t("Commence par repérer la dernière ligne : c'est le résultat seul.", "Start by spotting the last line: it is the result alone.")],
  };
}

export const ETAPE_SKILLS_PLUS = [
  "factoriser", "equation-produit", "inequation", "derivee-poly", "tangente", "suite-terme", "interets", "stats", "droite-lecture", "proportion", "equa-diff", "ln-exp-equation", "distance-milieu",
] as const;
export type EtapeSkillPlus = (typeof ETAPE_SKILLS_PLUS)[number];

export const G_PLUS: Record<EtapeSkillPlus, Gen> = {
  factoriser: (r, d, c) => {
    if (d === 1) { const k = r.int(2, 9), a = r.int(2, 9), b = r.nz(-9, 9); return steps(r, c, c.t(`On factorise ${k * a}x${sg(k * b)}.`, `We factorise ${k * a}x${sg(k * b)}.`), [c.t(`Facteur commun : ${k}`, `Common factor: ${k}`), `${k} × ${a}x${sg(b).replace(/(\d+)$/, `${k} × $1`)}`, `${k}(${lin(a, b)})`], c.t("Cherche le plus grand nombre qui divise les deux termes.", "Find the largest number that divides both terms.")); }
    if (d === 2) { const m = r.int(1, 9); return steps(r, c, c.t(`On factorise x² − ${m * m}.`, `We factorise x² − ${m * m}.`), [c.t(`On reconnaît a² − b², avec a = x et b = ${m}.`, `This is a² − b², with a = x and b = ${m}.`), `x² − ${m}²`, `(x − ${m})(x + ${m})`], c.t("a² − b² = (a − b)(a + b).", "a² − b² = (a − b)(a + b).")); }
    const a = r.int(1, 6), b = r.nz(-6, 6), e = r.nz(-6, 6); if (b === e) return G_PLUS.factoriser(r, 2, c);
    return steps(r, c, c.t(`On factorise (x${sg(a)})(x${sg(b)}) + (x${sg(a)})(x${sg(e)}).`, `We factorise (x${sg(a)})(x${sg(b)}) + (x${sg(a)})(x${sg(e)}).`), [c.t(`Facteur commun : (x${sg(a)})`, `Common factor: (x${sg(a)})`), `(x${sg(a)})[(x${sg(b)}) + (x${sg(e)})]`, `(x${sg(a)})(2x${sg(b + e)})`], c.t("Le même facteur apparaît dans les deux produits : mets-le devant.", "The same factor appears in both products: put it in front."));
  },
  "equation-produit": (r, d, c) => {
    const a = d === 1 ? 1 : r.int(1, 3), u = r.int(-6, 6) * a, v = r.nz(-6, 6), e = d === 3 ? r.int(2, 5) : 1;
    const f1 = lin(a, -u), f2 = d === 3 ? `${e}x${sg(-e * v)}` : lin(1, -v), r1 = u / a;
    if (r1 === v) return G_PLUS["equation-produit"](r, d === 3 ? 2 : 3, c);
    return steps(r, c, c.t(`On résout (${f1})(${f2}) = 0.`, `We solve (${f1})(${f2}) = 0.`), [c.t("Un produit est nul si l'un de ses facteurs est nul.", "A product is zero when one of its factors is zero."), c.t(`${f1} = 0 ou ${f2} = 0`, `${f1} = 0 or ${f2} = 0`), c.t(`x = ${z(r1)} ou x = ${z(v)}`, `x = ${z(r1)} or x = ${z(v)}`)], c.t("Sépare en deux équations simples.", "Split into two simple equations."));
  },
  inequation: (r, d, c) => {
    const k = d === 3 ? -r.int(2, 5) : r.int(2, 5), x0 = r.int(-6, 6), cc = r.int(1, 4), a = k + cc, b = r.nz(-9, 9), e = b + k * x0, R = r.pick(["<", "≤", ">", "≥"] as const), F = { "<": ">", "≤": "≥", ">": "<", "≥": "≤" } as const;
    const lhs = lin(a, b), rhs = lin(cc, e), fin = k < 0 ? F[R] : R;
    return steps(r, c, c.t(`On résout ${lhs} ${R} ${rhs}.`, `We solve ${lhs} ${R} ${rhs}.`), [`${kx(a)} − ${kx(cc)} ${R} ${z(e)} − ${P(b)}`, `${kx(k)} ${R} ${z(e - b)}`, `x ${fin} ${z(x0)}`], k < 0 ? c.t("On divise par un négatif : le sens change.", "Dividing by a negative turns the sign round.") : c.t("Les x d'un côté, les nombres de l'autre.", "x terms on one side, numbers on the other."));
  },
  "derivee-poly": (r, d, c) => {
    const n = d === 1 ? 2 : 3, cs = Array.from({ length: n + 1 }, (_, i) => (i === n ? r.nz(-4, 4) : r.nz(-6, 6))), terms = cs.map((k, i) => [k, i] as const).filter(([k]) => k !== 0).reverse();
    const F = poly(cs), dcs = cs.slice(1).map((k, i) => k * (i + 1)), D = poly(dcs);
    const each = terms.map(([k, i]) => (i === 0 ? c.t(`(${z(k)})′ = 0`, `(${z(k)})′ = 0`) : `(${poly(Array.from({ length: i + 1 }, (_, j) => (j === i ? k : 0)))})′ = ${poly(Array.from({ length: i }, (_, j) => (j === i - 1 ? k * i : 0)))}`));
    return steps(r, c, c.t(`On dérive f(x) = ${F}.`, `We differentiate f(x) = ${F}.`), [...each, `f′(x) = ${D}`], c.t("Terme par terme, du plus haut degré au plus bas.", "Term by term, from the highest power down."));
  },
  tangente: (r, d, c) => {
    const a = r.int(-3, 3), p = r.nz(-3, 3), s = r.int(-4, 4), t = r.int(-5, 5), f = (x: number) => p * x * x + s * x + t, m = 2 * p * a + s, ya = f(a), b0 = ya - m * a;
    return steps(r, c, c.t(`On cherche la tangente à f(x) = ${poly([t, s, p])} au point d'abscisse ${z(a)}.`, `We look for the tangent to f(x) = ${poly([t, s, p])} at x = ${z(a)}.`), [`f(${z(a)}) = ${z(ya)}`, `f′(x) = ${poly([s, 2 * p])}`, `f′(${z(a)}) = ${z(m)}`, `y = ${z(m)}(x − ${P(a)}) ${ya < 0 ? "−" : "+"} ${Math.abs(ya)}`, `y = ${poly([b0, m]) || "0"}`], c.t("y = f′(a)(x − a) + f(a).", "y = f′(a)(x − a) + f(a)."));
  },
  "suite-terme": (r, d, c) => {
    if (d < 3) { const u0 = r.int(-9, 15), k = r.nz(-6, 8), n = r.int(5, 40); return steps(r, c, c.t(`(uₙ) est arithmétique, u₀ = ${z(u0)}, raison ${z(k)}. On cherche u${sub(n)}.`, `(uₙ) is arithmetic, u₀ = ${z(u0)}, common difference ${z(k)}. We look for u${sub(n)}.`), ["uₙ = u₀ + nr", `u${sub(n)} = ${z(u0)} + ${n} × ${P(k)}`, `u${sub(n)} = ${z(u0)}${sg(n * k)}`, `u${sub(n)} = ${z(u0 + n * k)}`], c.t("Terme général d'abord, puis on remplace.", "General term first, then substitute.")); }
    const u0 = r.int(1, 5), k = r.pick([2, 3]), n = r.int(3, 6);
    return steps(r, c, c.t(`(uₙ) est géométrique, u₀ = ${u0}, raison ${k}. On cherche u${sub(n)}.`, `(uₙ) is geometric, u₀ = ${u0}, common ratio ${k}. We look for u${sub(n)}.`), ["uₙ = u₀ × qⁿ", `u${sub(n)} = ${u0} × ${k}^${n}`, `u${sub(n)} = ${u0} × ${k ** n}`, `u${sub(n)} = ${c.n(u0 * k ** n)}`], c.t("uₙ = u₀ × qⁿ.", "uₙ = u₀ × qⁿ."));
  },
  interets: (r, d, c) => {
    const C = 4000 * r.int(3, 50), t = r.pick([5, 10, 20]), n = d === 1 ? 1 : 2, k = q(100 + t, 100), V = Number(k.mul(k).mul(q(C)).toNumber());
    if (n === 1) return steps(r, c, c.t(`On place ${c.fcfa(C)} à ${t} % pendant un an.`, `We invest ${c.fcfa(C)} at ${t}% for one year.`), [c.t(`Intérêts : ${c.n(C)} × ${t} ÷ 100 = ${c.n((C * t) / 100)}`, `Interest: ${c.n(C)} × ${t} ÷ 100 = ${c.n((C * t) / 100)}`), `${c.n(C)} + ${c.n((C * t) / 100)}`, c.fcfa((C * (100 + t)) / 100)], c.t("Calcule les intérêts, puis ajoute-les.", "Work out the interest, then add it."));
    return steps(r, c, c.t(`On place ${c.fcfa(C)} à ${t} % d'intérêts composés pendant 2 ans.`, `We invest ${c.fcfa(C)} at ${t}% compound interest for 2 years.`), [c.t(`Coefficient : 1 + ${c.dec(q(t, 100))} = ${c.dec(k)}`, `Multiplier: 1 + ${c.dec(q(t, 100))} = ${c.dec(k)}`), c.t(`Après 1 an : ${c.n(C)} × ${c.dec(k)} = ${c.n((C * (100 + t)) / 100)}`, `After 1 year: ${c.n(C)} × ${c.dec(k)} = ${c.n((C * (100 + t)) / 100)}`), c.t(`Après 2 ans : ${c.n((C * (100 + t)) / 100)} × ${c.dec(k)}`, `After 2 years: ${c.n((C * (100 + t)) / 100)} × ${c.dec(k)}`), c.fcfa(V)], c.t("Les intérêts de la 2e année portent aussi sur ceux de la 1re.", "Second-year interest is also earned on the first year's interest."));
  },
  stats: (r, d, c) => {
    const n = d === 1 ? 4 : 5, xs = Array.from({ length: n }, () => r.int(4, 19)); while (xs.reduce((a, b) => a + b, 0) % n) xs[0] = 4 + ((xs[0]! - 3) % 16);
    const S = xs.reduce((a, b) => a + b, 0);
    if (d < 3) return steps(r, c, c.t(`On calcule la moyenne de ${xs.join(" ; ")}.`, `We work out the mean of ${xs.join(", ")}.`), [`${xs.join(" + ")} = ${S}`, c.t(`${n} valeurs`, `${n} values`), `${S} ÷ ${n} = ${S / n}`], c.t("Somme, puis divise par le nombre de valeurs.", "Add up, then divide by the number of values."));
    const so = [...xs].sort((a, b) => a - b);
    return steps(r, c, c.t(`On cherche la médiane de ${xs.join(" ; ")}.`, `We look for the median of ${xs.join(", ")}.`), [c.t(`Rangées : ${so.join(" ; ")}`, `In order: ${so.join(", ")}`), c.t(`${n} valeurs : la médiane est la 3e.`, `${n} values: the median is the 3rd.`), c.t(`Médiane = ${so[2]}`, `Median = ${so[2]}`)], c.t("Range d'abord, puis prends celle du milieu.", "Order first, then take the middle one."));
  },
  "droite-lecture": (r, d, c) => {
    for (;;) {
      const x1 = r.int(-5, 3), x2 = x1 + r.int(1, 4), m = r.nz(-3, 3), p = r.int(-5, 5), y1 = m * x1 + p, y2 = m * x2 + p;
      if (x1 === 0) continue;
      return steps(r, c, c.t(`On cherche l'équation de la droite passant par A(${z(x1)} ; ${z(y1)}) et B(${z(x2)} ; ${z(y2)}).`, `We look for the equation of the line through A(${z(x1)} ; ${z(y1)}) and B(${z(x2)} ; ${z(y2)}).`), [`m = (${z(y2)} − ${P(y1)}) ÷ (${z(x2)} − ${P(x1)}) = ${z(m)}`, `y = ${kx(m)} + p`, `${z(y1)} = ${z(m)} × ${P(x1)} + p`, `p = ${z(p)}`, `y = ${lin(m, p)}`], c.t("Le coefficient directeur d'abord, puis l'ordonnée à l'origine avec un point.", "Gradient first, then the intercept using a point."));
    }
  },
  proportion: (r, d, c) => {
    const u = d === 1 ? 50 * r.int(2, 20) : 25 * r.int(4, 60), a = r.int(2, 9), b = r.int(2, 15);
    if (a === b) return G_PLUS.proportion(r, d === 1 ? 2 : 1, c);
    const [lf, le] = r.pick(LOTS);
    return steps(r, c, c.t(`${a} ${lf} coûtent ${c.fcfa(a * u)}. On cherche le prix de ${b} ${lf}.`, `${a} ${le} cost ${c.fcfa(a * u)}. We look for the price of ${b} ${le}.`), [c.t(`Pour 1 : ${c.n(a * u)} ÷ ${a}`, `For 1: ${c.n(a * u)} ÷ ${a}`), c.t(`Pour 1 : ${c.fcfa(u)}`, `For 1: ${c.fcfa(u)}`), `${c.n(u)} × ${b}`, c.fcfa(b * u)], c.t("Retour à l'unité, puis on multiplie.", "Back to one item, then multiply."));
  },
  "equa-diff": (r, d, c) => {
    const a = r.nz(-4, 4), k = r.nz(-6, 6), e = (v: number) => (v === 1 ? "eˣ" : `e^(${kx(v)})`);
    if (d < 3) return steps(r, c, c.t(`On résout y′ = ${kx(a, "y")} avec y(0) = ${z(k)}.`, `We solve y′ = ${kx(a, "y")} with y(0) = ${z(k)}.`), [`y = C${e(a)}`, `y(0) = C × e⁰ = C`, `C = ${z(k)}`, `y = ${k === 1 ? "" : k === -1 ? "−" : z(k)}${e(a)}`], c.t("Solutions de y′ = ay : y = Ce^(ax) ; la condition fixe C.", "Solutions of y′ = ay: y = Ce^(ax); the condition fixes C."));
    const b = a * r.nz(-3, 3), cst = -b / a, C = k - cst;
    return steps(r, c, c.t(`On résout y′ = ${kx(a, "y")}${sg(b)} avec y(0) = ${z(k)}.`, `We solve y′ = ${kx(a, "y")}${sg(b)} with y(0) = ${z(k)}.`), [c.t(`Solution constante : ${kx(a, "y")}${sg(b)} = 0, y = ${z(cst)}`, `Constant solution: ${kx(a, "y")}${sg(b)} = 0, y = ${z(cst)}`), `y = C${e(a)}${sg(cst)}`, `C${sg(cst)} = ${z(k)}`, `C = ${z(C)}`, C === 0 ? `y = ${z(cst)}` : `y = ${C === 1 ? "" : C === -1 ? "−" : z(C)}${e(a)}${sg(cst)}`], c.t("Solution générale de l'équation sans second membre, plus une solution constante.", "General solution of the equation without the constant term, plus a constant solution."));
  },
  "ln-exp-equation": (r, d, c) => {
    const k = r.int(2, 20), a = r.int(2, 5), b = r.nz(-6, 6);
    if (d === 1) return steps(r, c, c.t(`On résout eˣ = ${k}.`, `We solve eˣ = ${k}.`), [c.t(`${k} > 0 : il y a une solution.`, `${k} > 0: there is one solution.`), `ln(eˣ) = ln ${k}`, `x = ln ${k}`], c.t("ln défait exp.", "ln undoes exp."));
    if (d === 2) return steps(r, c, c.t(`On résout ln x = ${z(b)}.`, `We solve ln x = ${z(b)}.`), [c.t("Condition : x > 0", "Condition: x > 0"), `e^(ln x) = e^(${z(b)})`, `x = e^(${z(b)})`], c.t("exp défait ln ; n'oublie pas x > 0.", "exp undoes ln; remember x > 0."));
    return steps(r, c, c.t(`On résout e^(${a}x${sg(b)}) = ${k}.`, `We solve e^(${a}x${sg(b)}) = ${k}.`), [`${a}x${sg(b)} = ln ${k}`, `${a}x = ln ${k}${sg(-b)}`, `x = (ln ${k}${sg(-b)})/${a}`], c.t("On prend ln des deux côtés, puis on isole x.", "Take ln of both sides, then make x the subject."));
  },
  "distance-milieu": (r, d, c) => {
    const [a, b, h] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [4, 3, 5]] as const), x1 = r.int(-5, 5), y1 = r.int(-5, 5), sx = r.pick([1, -1]), sy = r.pick([1, -1]), x2 = x1 + sx * a, y2 = y1 + sy * b;
    if (d === 1) { const mx = q(x1 + x2, 2), my = q(y1 + y2, 2); return steps(r, c, c.t(`On cherche le milieu I de [AB], A(${z(x1)} ; ${z(y1)}) et B(${z(x2)} ; ${z(y2)}).`, `We look for the midpoint I of [AB], A(${z(x1)} ; ${z(y1)}) and B(${z(x2)} ; ${z(y2)}).`), [`x = (${z(x1)} + ${P(x2)}) ÷ 2`, `y = (${z(y1)} + ${P(y2)}) ÷ 2`, `I(${c.dec(mx)} ; ${c.dec(my)})`], c.t("Le milieu est la moyenne des coordonnées.", "The midpoint is the mean of the coordinates.")); }
    return steps(r, c, c.t(`On calcule AB, avec A(${z(x1)} ; ${z(y1)}) et B(${z(x2)} ; ${z(y2)}).`, `We work out AB, with A(${z(x1)} ; ${z(y1)}) and B(${z(x2)} ; ${z(y2)}).`), [`AB² = (${z(x2)} − ${P(x1)})² + (${z(y2)} − ${P(y1)})²`, `AB² = ${a * a} + ${b * b}`, `AB² = ${h * h}`, `AB = ${h}`], c.t("Pythagore dans le repère.", "Pythagoras on the grid."));
  },
};

const SUBS = "₀₁₂₃₄₅₆₇₈₉";
function sub(n: number) { return [...String(n)].map((x) => SUBS[Number(x)]).join(""); }
