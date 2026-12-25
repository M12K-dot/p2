/**
 * « Étapes dans l'ordre » : la rédaction d'une solution est découpée en lignes
 * mélangées, à remettre dans l'ordre. On apprend l'enchaînement d'une méthode
 * sans avoir encore à tout calculer.
 *
 * Règle d'écriture : chaque ligne doit venir de la précédente et mener à la
 * suivante. Un seul ordre est juste, sinon l'exercice n'a pas sa place ici.
 */
import { type Body, type Ctx, type Gen, type Rng, formatQ, gcd, lcm, order, par, plus, poly, q, z } from "./core";
import type { BaseName } from "./registry";
import { ETAPE_SKILLS_PLUS, type EtapeSkillPlus, G_PLUS, ITEMS } from "./gen-etapes-plus";
import { ETAPE_FORMS } from "./gen-etapes-forms";

const C = (n: number, k: number) => { let v = 1; for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1); return v; };
/** « x − 3 », « 2x − 3 ». */
const lin = (a: number, b: number) => poly([b, a]);
const pow = (b: number, e: number) => `${b}^${e < 0 ? `(${z(e)})` : e}`;

function steps(r: Rng, c: Ctx, goal: string, lines: readonly string[], hint: string): Body {
  const o = order(r, lines.map((x, i) => [x, i] as const), "asc");
  return {
    statement: goal, question: c.t("Remets les lignes dans l'ordre, de la première à la dernière.", "Put the lines in order, from first to last."), input: o.input, spec: o.spec,
    solution: [...lines], hints: [hint, c.t("Commence par repérer la dernière ligne : c'est le résultat seul.", "Start by spotting the last line: it is the result alone.")],
  };
}

export const ETAPE_SKILLS = [
  "operations", "priorites", "fraction-quantite", "fraction-calcul", "pgcd-ppcm", "pourcentage", "puissances", "equation-1", "developper", "pythagore", "thales", "trigo-rapport", "systeme",
  "signe-trinome", "extremum", "suite-somme", "ln-simplifier", "integrale", "complexe-calcul", "binomiale", "cinematique",
] as const satisfies readonly BaseName[];
export type EtapeSkill = (typeof ETAPE_SKILLS)[number];

const G: Record<EtapeSkill, Gen> = {
  operations: (r, d, c) => {
    const a = r.int(12, d === 1 ? 39 : 98), t = 10 * (d === 3 ? r.int(2, 9) : 1), u = r.int(2, 9);
    return steps(r, c, c.t(`On calcule ${a} × ${t + u} en coupant ${t + u} en deux morceaux.`, `We work out ${a} × ${t + u} by cutting ${t + u} into two pieces.`), [`${a} × (${t} + ${u})`, `${a} × ${t} + ${a} × ${u}`, `${c.n(a * t)} + ${a * u}`, c.n(a * (t + u))], c.t("On coupe, on distribue, on calcule, on additionne.", "Cut, share out, multiply, add."));
  },
  priorites: (r, d, c) => {
    const b = r.int(2, 6), e = r.int(2, 5), k = r.int(2, 4), s = b + e, a = s * k + r.int(3, 20), m = r.int(2, 9);
    if (d === 1) return steps(r, c, c.t(`On calcule ${a} − ${s} × ${k} + ${m}.`, `We work out ${a} − ${s} × ${k} + ${m}.`), [`${a} − ${s * k} + ${m}`, `${a - s * k} + ${m}`, `${a - s * k + m}`], c.t("La multiplication d'abord, puis de gauche à droite.", "Multiplication first, then from left to right."));
    if (d === 2) return steps(r, c, c.t(`On calcule ${a} − (${b} + ${e}) × ${k}.`, `We work out ${a} − (${b} + ${e}) × ${k}.`), [`${a} − ${s} × ${k}`, `${a} − ${s * k}`, `${a - s * k}`], c.t("Parenthèse, puis ×, puis −.", "Bracket, then ×, then −."));
    return steps(r, c, c.t(`On calcule (${b} + ${e})² − ${m} × ${k} + 1.`, `We work out (${b} + ${e})² − ${m} × ${k} + 1.`), [`${s}² − ${m} × ${k} + 1`, `${s * s} − ${m} × ${k} + 1`, `${s * s} − ${m * k} + 1`, `${z(s * s - m * k)} + 1`, z(s * s - m * k + 1)], c.t("Parenthèse, carré, multiplication, puis de gauche à droite.", "Bracket, square, multiplication, then from left to right."));
  },
  "fraction-quantite": (r, d, c) => {
    const b = r.pick([3, 4, 5, 8]), a = r.pick([2, 3, 5].filter((x) => x < b && gcd(x, b) === 1)), u = d === 1 ? 10 * r.int(2, 9) : 50 * r.int(3, 20), T = b * u, taken = a * u;
    const base = [`(${c.n(T)} ÷ ${b}) × ${a}`, `${c.n(u)} × ${a}`, c.fcfa(taken)];
    if (d < 3) return steps(r, c, c.t(`On cherche ${a}/${b} de ${c.fcfa(T)}.`, `We look for ${a}/${b} of ${c.fcfa(T)}.`), base, c.t("Une part d'abord, puis plusieurs parts.", "One part first, then several parts."));
    return steps(r, c, c.t(`On dépense ${a}/${b} de ${c.fcfa(T)} et on cherche ce qui reste.`, `We spend ${a}/${b} of ${c.fcfa(T)} and look for what is left.`), [c.t(`Une part : ${c.n(T)} ÷ ${b} = ${c.n(u)}`, `One part: ${c.n(T)} ÷ ${b} = ${c.n(u)}`), c.t(`Dépense : ${c.n(u)} × ${a} = ${c.n(taken)}`, `Spent: ${c.n(u)} × ${a} = ${c.n(taken)}`), c.t(`Reste : ${c.n(T)} − ${c.n(taken)}`, `Left: ${c.n(T)} − ${c.n(taken)}`), c.t(`Il reste ${c.fcfa(T - taken)}.`, `${c.fcfa(T - taken)} are left.`)], c.t("Une part, la dépense, puis le reste.", "One part, the amount spent, then what is left."));
  },
  "fraction-calcul": (r, d, c) => {
    for (;;) {
      const [b, e] = d === 3 ? r.pick([[6, 10], [10, 6], [10, 15], [15, 10], [6, 15], [15, 6], [12, 15], [10, 14]] as const) : [r.int(2, 9), r.int(2, 9)], a = r.int(1, b - 1), f = r.int(1, e - 1), sg = d === 1 ? 1 : r.pick([1, -1]), M = lcm(b, e), kb = M / b, ke = M / e, top = a * kb + sg * f * ke, v = q(top, M);
      if (b === e || kb === 1 || ke === 1 || gcd(a, b) !== 1 || gcd(f, e) !== 1 || top <= 0 || v.d === 1n) continue;
      if ((d === 3) !== (formatQ(v) !== `${top}/${M}`)) continue; // au niveau 3, le résultat se simplifie
      const s = sg > 0 ? "+" : "−";
      return steps(r, c, c.t(`On calcule ${a}/${b} ${s} ${f}/${e}.`, `We work out ${a}/${b} ${s} ${f}/${e}.`), [`(${a} × ${kb})/(${b} × ${kb}) ${s} (${f} × ${ke})/(${e} × ${ke})`, `${a * kb}/${M} ${s} ${f * ke}/${M}`, `(${a * kb} ${s} ${f * ke})/${M}`, `${top}/${M}`, ...(d === 3 ? [formatQ(v)] : [])], c.t("Même dénominateur, on réunit les numérateurs, puis on simplifie s'il le faut.", "Same denominator, join the numerators, then simplify if you can."));
    }
  },
  "pgcd-ppcm": (r, d, c) => {
    for (;;) {
      const g = r.int(2, d === 1 ? 9 : 15), x = r.int(2, d === 3 ? 20 : 12), y = r.int(2, d === 3 ? 20 : 12); let a = g * Math.max(x, y), b = g * Math.min(x, y); const A = a, B = b;
      if (gcd(x, y) !== 1 || x === y) continue;
      const lines: string[] = [];
      while (b) { lines.push(`${a} = ${b} × ${Math.floor(a / b)} + ${a % b}`); [a, b] = [b, a % b]; }
      if (lines.length < (d === 1 ? 2 : 3) || lines.length > (d === 1 ? 3 : 5)) continue;
      return steps(r, c, c.t(`On cherche le PGCD de ${A} et ${B} avec l'algorithme d'Euclide.`, `We look for the HCF of ${A} and ${B} with Euclid's algorithm.`), [...lines, c.t(`Le dernier reste non nul est ${g} : c'est le PGCD.`, `The last non-zero remainder is ${g}: that is the HCF.`)], c.t("Le diviseur d'une ligne devient le nombre à diviser de la suivante.", "The divisor of one line becomes the number to divide in the next."));
    }
  },
  pourcentage: (r, d, c) => {
    const k = d === 1 ? r.pick([2, 3, 4]) : r.pick([2, 3, 4, 6]), P = 1000 * r.int(2, 30), ten = P / 10, cut = k * ten, up = d === 3;
    const [IF, , IE, ie] = r.pick(ITEMS);
    return steps(r, c, up ? c.t(`${IF} à ${c.fcfa(P)} augmente de ${10 * k} %.`, `The price of ${ie}, ${c.fcfa(P)}, goes up by ${10 * k}%.`) : c.t(`${IF} à ${c.fcfa(P)} est soldé à −${10 * k} %.`, `${IE} at ${c.fcfa(P)} is reduced by ${10 * k}%.`), [
      c.t(`10 % : ${c.n(P)} ÷ 10 = ${c.n(ten)}`, `10%: ${c.n(P)} ÷ 10 = ${c.n(ten)}`), c.t(`${10 * k} % : ${c.n(ten)} × ${k} = ${c.n(cut)}`, `${10 * k}%: ${c.n(ten)} × ${k} = ${c.n(cut)}`), `${c.n(P)} ${up ? "+" : "−"} ${c.n(cut)}`, c.t(`Nouveau prix : ${c.fcfa(up ? P + cut : P - cut)}`, `New price: ${c.fcfa(up ? P + cut : P - cut)}`),
    ], c.t("10 % d'abord, puis le pourcentage demandé, puis le nouveau prix.", "10% first, then the percentage you need, then the new price."));
  },
  puissances: (r, d, c) => {
    const a = r.pick([2, 3, 5, 10]), m = r.int(2, 4), p = r.int(2, 3), t = m * p, n = r.int(2, d === 3 ? Math.min(5, t - 2) : 5), e = d === 3 ? t - n : t + n;
    if (d === 1) { const k = r.int(2, 6); return steps(r, c, c.t(`On écrit ${pow(a, m)} × ${pow(a, n)} × ${pow(a, k)} avec un seul exposant.`, `We write ${pow(a, m)} × ${pow(a, n)} × ${pow(a, k)} as a single power.`), [`${pow(a, m + n)} × ${pow(a, k)}`, `${a}^(${m + n} + ${k})`, pow(a, m + n + k)], c.t("On regroupe de gauche à droite en ajoutant les exposants.", "Join from left to right, adding the powers.")); }
    return steps(r, c, c.t(`On simplifie (${pow(a, m)})^${p} ${d === 3 ? "÷" : "×"} ${pow(a, n)}.`, `We simplify (${pow(a, m)})^${p} ${d === 3 ? "÷" : "×"} ${pow(a, n)}.`), [`${a}^(${m} × ${p}) ${d === 3 ? "÷" : "×"} ${pow(a, n)}`, `${pow(a, t)} ${d === 3 ? "÷" : "×"} ${pow(a, n)}`, `${a}^(${t} ${d === 3 ? "−" : "+"} ${n})`, pow(a, e)], c.t("La parenthèse d'abord : puissance de puissance.", "The bracket first: power of a power."));
  },
  "equation-1": (r, d, c) => {
    const a = r.int(2, 9), x = r.nz(-9, 12), b = r.nz(-15, 15);
    if (d === 1) return steps(r, c, c.t(`On résout ${lin(a, b)} = ${z(a * x + b)}.`, `We solve ${lin(a, b)} = ${z(a * x + b)}.`), [`${a}x = ${z(a * x + b)} ${plus(-b)}`, `${a}x = ${z(a * x)}`, `x = ${z(a * x)} ÷ ${a}`, `x = ${z(x)}`], c.t("On isole d'abord le terme en x, puis x.", "First isolate the x term, then x."));
    if (d === 2) { const e = a + r.int(2, 6), f = a * x + b - e * x || 1, g = f - (a * x + b - e * x); return steps(r, c, c.t(`On résout ${lin(e, f)} = ${lin(a, b + g)}.`, `We solve ${lin(e, f)} = ${lin(a, b + g)}.`), [`${e}x − ${a}x = ${z(b + g)} ${plus(-f)}`, `${e - a}x = ${z(b + g - f)}`, `x = ${z(b + g - f)} ÷ ${e - a}`, `x = ${z(x)}`], c.t("Les x d'un côté, les nombres de l'autre.", "The x terms on one side, the numbers on the other.")); }
    const k = r.int(2, 5), m = k + r.int(2, 6), h = r.nz(-6, 6), w0 = m * x - k * (x + h);
    if (w0 === 0) return G["equation-1"](r, d, c);
    const w = w0;
    return steps(r, c, c.t(`On résout ${lin(m, -w)} = ${k}(${lin(1, h)}).`, `We solve ${lin(m, -w)} = ${k}(${lin(1, h)}).`), [`${lin(m, -w)} = ${lin(k, k * h)}`, `${m}x − ${k}x = ${z(k * h)} ${plus(w)}`, `${m - k}x = ${z(k * h + w)}`, `x = ${z(k * h + w)} ÷ ${m - k}`, `x = ${z(x)}`], c.t("On développe, on regroupe, on réduit, on divise.", "Expand, collect, simplify, divide."));
  },
  developper: (r, d, c) => {
    const a = d === 1 ? 1 : r.int(2, 4), b = r.nz(-7, 7), e = d === 3 ? r.int(2, 3) : 1; let f = r.nz(-7, 7); if (a * f + b * e === 0) f = f === 7 ? 6 : f + 1 || 1;
    if (a * f + b * e === 0) f = 2;
    const X = (k: number) => (k === 1 ? "x" : `${k}x`);
    return steps(r, c, c.t(`On développe (${lin(a, b)})(${lin(e, f)}).`, `We expand (${lin(a, b)})(${lin(e, f)}).`), [`${X(a)} × ${X(e)} + ${X(a)} × ${par(f)} + ${par(b)} × ${X(e)} + ${par(b)} × ${par(f)}`, `${a * e === 1 ? "" : a * e}x² ${a * f < 0 ? "−" : "+"} ${Math.abs(a * f) === 1 ? "" : Math.abs(a * f)}x ${b * e < 0 ? "−" : "+"} ${Math.abs(b * e) === 1 ? "" : Math.abs(b * e)}x ${plus(b * f)}`, poly([b * f, a * f + b * e, a * e])], c.t("Quatre produits, puis on calcule chacun, puis on réduit.", "Four products, then work each one out, then simplify."));
  },
  pythagore: (r, d, c) => {
    const [a, b, h] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]] as const), k = r.int(1, d === 1 ? 2 : 4), [A, B, H] = [a * k, b * k, h * k];
    if (d === 2) return steps(r, c, c.t(`ABC est rectangle en A, AB = ${B} cm et BC = ${H} cm. On cherche AC.`, `ABC has a right angle at A, AB = ${B} cm and BC = ${H} cm. We look for AC.`), ["AC² = BC² − AB²", `AC² = ${H}² − ${B}²`, `AC² = ${c.n(H * H)} − ${c.n(B * B)}`, `AC² = ${c.n(A * A)}`, `AC = ${A} cm`], c.t("La formule, les valeurs, les carrés, la racine.", "The formula, the values, the squares, the root."));
    if (d === 1) return steps(r, c, c.t(`ABC est rectangle en A, AB = ${A} cm et AC = ${B} cm. On cherche BC.`, `ABC has a right angle at A, AB = ${A} cm and AC = ${B} cm. We look for BC.`), ["BC² = AB² + AC²", `BC² = ${A}² + ${B}²`, `BC² = ${c.n(A * A)} + ${c.n(B * B)}`, `BC² = ${c.n(H * H)}`, `BC = ${H} cm`], c.t("La formule, les valeurs, les carrés, la racine.", "The formula, the values, the squares, the root."));
    const S = r.pick([true, false]), w = S ? H : H + 1;
    return steps(r, c, c.t(`AB = ${A} cm, AC = ${B} cm et BC = ${w} cm. ABC est-il rectangle ?`, `AB = ${A} cm, AC = ${B} cm and BC = ${w} cm. Is ABC right-angled?`), [c.t("Le plus grand côté est BC : lui seul peut être l'hypoténuse.", "The longest side is BC: only BC can be the hypotenuse."), c.t(`On compare BC² = ${c.n(w * w)} et AB² + AC² = ${c.n(A * A)} + ${c.n(B * B)} = ${c.n(H * H)}.`, `Compare BC² = ${c.n(w * w)} with AB² + AC² = ${c.n(A * A)} + ${c.n(B * B)} = ${c.n(H * H)}.`), S ? c.t("Les deux nombres sont égaux.", "The two numbers are equal.") : c.t("Les deux nombres sont différents.", "The two numbers are different."), S ? c.t("Donc ABC est rectangle en A.", "So ABC has a right angle at A.") : c.t("Donc ABC n'est pas rectangle.", "So ABC is not right-angled.")], c.t("On repère le plus grand côté, on calcule, on compare, on conclut.", "Find the longest side, calculate, compare, conclude."));
  },
  thales: (r, d, c) => {
    const p = r.int(2, 4), t = p + r.pick([1, 3]) + (p % 2 === 0 && r.next() < 0.5 ? 2 : 0), g = gcd(p, t), P = p / g, T = t / g, k = r.int(P === 1 ? 2 : 1, d + 1), m = r.int(2, 6), AM = P * k, AB = T * k, MN = P * m, BC = T * m;
    const [known, find, kv, fv, x, y] = d === 2 ? (["BC", "MN", BC, MN, AM, AB] as const) : (["MN", "BC", MN, BC, AB, AM] as const);
    return steps(r, c, c.t(`(MN) est parallèle à (BC), AM = ${AM}, AB = ${AB} et ${known} = ${kv} (en cm). On cherche ${find}.`, `MN is parallel to BC, AM = ${AM}, AB = ${AB} and ${known} = ${kv} (in cm). We look for ${find}.`), [
      c.t("(MN) // (BC), donc AM/AB = AN/AC = MN/BC.", "MN // BC, so AM/AB = AN/AC = MN/BC."), d === 2 ? `${AM}/${AB} = MN/${BC}` : `${AM}/${AB} = ${MN}/BC`, `${find} = ${kv} × ${x} ÷ ${y}`, `${find} = ${kv * x} ÷ ${y}`, `${find} = ${fv} cm`,
    ], c.t("La condition, les rapports, les valeurs, le produit en croix, le résultat.", "The condition, the ratios, the values, the cross product, the result."));
  },
  "trigo-rapport": (r, d, c) => {
    const f = d === 1 ? "cos" : r.pick(["cos", "sin"] as const), deg = f === "cos" ? 60 : 30, H = 2 * r.int(3, 15), side = f === "cos" ? c.t("adjacent", "adjacent") : c.t("opposé", "opposite");
    if (d === 3) return steps(r, c, c.t(`Dans un triangle rectangle, le côté ${side} à un angle de ${deg}° mesure ${H / 2} cm. On cherche l'hypoténuse h.`, `In a right-angled triangle, the side ${side} to an angle of ${deg}° is ${H / 2} cm. We look for the hypotenuse h.`), [`${f} ${deg}° = ${side}/${c.t("hypoténuse", "hypotenuse")}`, `${f} ${deg}° = ${H / 2}/h`, `h = ${H / 2} ÷ ${f} ${deg}°`, `h = ${H / 2} ÷ ${c.dec(q(1, 2))}`, `h = ${H} cm`], c.t("Le bon rapport, les valeurs, on isole, on calcule.", "The right ratio, the values, isolate, calculate."));
    return steps(r, c, c.t(`Dans un triangle rectangle, l'hypoténuse mesure ${H} cm. On cherche le côté x, ${side} à un angle de ${deg}°.`, `In a right-angled triangle the hypotenuse is ${H} cm. We look for the side x, ${side} to an angle of ${deg}°.`), [`${f} ${deg}° = ${side}/${c.t("hypoténuse", "hypotenuse")}`, `${f} ${deg}° = x/${H}`, `x = ${H} × ${f} ${deg}°`, `x = ${H} × ${c.dec(q(1, 2))}`, `x = ${H / 2} cm`], c.t("Le bon rapport, les valeurs, on isole, on calcule.", "The right ratio, the values, isolate, calculate."));
  },
  systeme: (r, d, c) => {
    const x = r.nz(-6, 9), a = d === 1 ? 1 : r.int(2, 4), k = r.int(1, d + 1), e = r.nz(-9, 9), m = r.int(1, 3);
    // y = kx + e, puis a·x + m·y = s
    const Y = k * x + e, s = a * x + m * Y;
    const my = m === 1 ? "y" : `${m}y`, ax = a === 1 ? "x" : `${a}x`;
    return steps(r, c, c.t(`On résout le système y = ${lin(k, e)} et ${ax} + ${my} = ${z(s)}.`, `We solve y = ${lin(k, e)} and ${ax} + ${my} = ${z(s)}.`), [
      `${ax} + ${m === 1 ? "" : m}(${lin(k, e)}) = ${z(s)}`, `${a + m * k}x ${plus(m * e)} = ${z(s)}`, `${a + m * k}x = ${z(s - m * e)}`, `x = ${z(x)}`, c.t(`On remplace x par ${z(x)} : y = ${z(Y)}.`, `Put x = ${z(x)} back in: y = ${z(Y)}.`),
    ], c.t("On remplace y, on réduit, on isole x, puis on revient à y.", "Replace y, simplify, isolate x, then come back to y."));
  },
  "signe-trinome": (r, d, c) => {
    const x1 = r.int(-6, 4), x2 = x1 + r.int(1, 6), a = d === 1 ? 1 : r.pick([1, 2, -1]), cs = [a * x1 * x2, -a * (x1 + x2), a], D = cs[1]! ** 2 - 4 * a * cs[0]!;
    const lines = [`Δ = b² − 4ac`, `Δ = ${par(cs[1]!)}² − 4 × ${par(a)} × ${par(cs[0]!)}`, `Δ = ${D}`, c.t(`Δ > 0 : deux racines, ${z(x1)} et ${z(x2)}.`, `Δ > 0: two roots, ${z(x1)} and ${z(x2)}.`)];
    const sign = a > 0 ? c.t("négatif", "negative") : c.t("positif", "positive");
    return steps(r, c, d === 1 ? c.t(`On cherche les racines de ${poly(cs)}.`, `We look for the roots of ${poly(cs)}.`) : c.t(`On étudie le signe de ${poly(cs)}.`, `We study the sign of ${poly(cs)}.`), d === 1 ? lines : [...lines, c.t(`a = ${z(a)} : le trinôme est ${sign} entre ses racines.`, `a = ${z(a)}: the quadratic is ${sign} between its roots.`)], c.t("Le discriminant, les racines, puis le signe de a.", "The discriminant, the roots, then the sign of a."));
  },
  extremum: (r, d, c) => {
    const a = d === 1 ? 1 : r.nz(-4, 4), h = r.nz(-6, 6), k = r.nz(-9, 9), cs = [a * h * h + k, -2 * a * h, a], w = a > 0;
    return steps(r, c, c.t(`On cherche l'extremum de f(x) = ${poly(cs)}.`, `We look for the turning point of f(x) = ${poly(cs)}.`), [
      `f′(x) = ${poly([cs[1]!, 2 * a])}`, c.t(`f′(x) = 0 donne x = ${z(h)}.`, `f′(x) = 0 gives x = ${z(h)}.`),
      ...(d === 3 ? [w ? c.t(`f′ passe de − à + en ${z(h)}.`, `f′ goes from − to + at ${z(h)}.`) : c.t(`f′ passe de + à − en ${z(h)}.`, `f′ goes from + to − at ${z(h)}.`)] : []),
      w ? c.t(`Donc f a un minimum en ${z(h)}.`, `So f has a minimum at ${z(h)}.`) : c.t(`Donc f a un maximum en ${z(h)}.`, `So f has a maximum at ${z(h)}.`), c.t(`Il vaut f(${z(h)}) = ${z(k)}.`, `Its value is f(${z(h)}) = ${z(k)}.`),
    ], c.t("On dérive, on annule, on conclut, puis on calcule la valeur.", "Differentiate, set to zero, conclude, then find the value."));
  },
  "suite-somme": (r, d, c) => {
    const a = r.int(1, 12), k = r.int(2, 6), n = r.int(10, 30), l = a + (n - 1) * k;
    if (d === 3) { const u = r.int(1, 5), g = r.pick([2, 3]), m = r.int(5, 7), S = (u * (g ** m - 1)) / (g - 1); return steps(r, c, c.t(`S est la somme de ${m} termes géométriques : premier terme ${u}, raison ${g}.`, `S is the sum of ${m} geometric terms: first term ${u}, common ratio ${g}.`), [c.t("S = premier × (qᴺ − 1)/(q − 1)", "S = first × (rᴺ − 1)/(r − 1)"), `S = ${u} × (${g}^${m} − 1)/(${g} − 1)`, `S = ${u} × ${g ** m - 1}/${g - 1}`, `S = ${c.n(S)}`], c.t("La formule, les valeurs, la puissance, le résultat.", "The formula, the values, the power, the result.")); }
    return steps(r, c, `S = ${a} + ${a + k} + ${a + 2 * k} + … + ${l}`, [c.t(`La raison est ${k}.`, `The common difference is ${k}.`), c.t(`Nombre de termes : (${l} − ${a}) ÷ ${k} + 1 = ${n}`, `Number of terms: (${l} − ${a}) ÷ ${k} + 1 = ${n}`), `S = ${n} × (${a} + ${l}) ÷ 2`, ...(d === 2 ? [`S = ${n} × ${a + l} ÷ 2`] : []), `S = ${c.n((n * (a + l)) / 2)}`], c.t("La raison, le nombre de termes, la formule, le résultat.", "The difference, the number of terms, the formula, the result."));
  },
  "ln-simplifier": (r, d, c) => {
    const b = r.pick([2, 3, 5]), k = r.int(2, 6), m = r.int(2, 5), n = r.int(2, 3);
    if (d === 1) return steps(r, c, c.t(`On écrit ln ${b * k} − ln ${b} + ln ${m} avec un seul logarithme.`, `We write ln ${b * k} − ln ${b} + ln ${m} as a single logarithm.`), [`ln(${b * k}/${b}) + ln ${m}`, `ln ${k} + ln ${m}`, `ln(${k} × ${m})`, `ln ${k * m}`], c.t("− devient ÷, puis + devient ×.", "− becomes ÷, then + becomes ×."));
    return steps(r, c, c.t(`On écrit ${n} ln ${m} + ln ${b * k} − ln ${b} avec un seul logarithme.`, `We write ${n} ln ${m} + ln ${b * k} − ln ${b} as a single logarithm.`), [`ln(${m}^${n}) + ln ${b * k} − ln ${b}`, `ln ${m ** n} + ln ${b * k} − ln ${b}`, `ln(${m ** n} × ${b * k}) − ln ${b}`, `ln(${m ** n} × ${b * k}/${b})`, `ln ${c.n(m ** n * k)}`], c.t("Le coefficient monte en exposant, puis + et − deviennent × et ÷.", "The coefficient goes up as a power, then + and − become × and ÷."));
  },
  integrale: (r, d, c) => {
    const lo = d === 1 ? 0 : r.int(-1, 1), hi = lo + r.int(1, 3), a = 2 * r.int(1, 4), b = r.nz(-5, 6), e = d === 3 ? 3 * r.int(1, 2) : 0, F = (x: number) => (e / 3) * x ** 3 + (a / 2) * x * x + b * x;
    return steps(r, c, c.t(`I est l'intégrale de f(x) = ${poly([b, a, e])}, de ${z(lo)} à ${z(hi)}.`, `I is the integral of f(x) = ${poly([b, a, e])} from ${z(lo)} to ${z(hi)}.`), [c.t(`Une primitive de f est F(x) = ${poly([0, b, a / 2, e / 3])}.`, `An antiderivative of f is F(x) = ${poly([0, b, a / 2, e / 3])}.`), `I = F(${z(hi)}) − F(${z(lo)})`, `I = ${z(F(hi))} − ${par(F(lo))}`, `I = ${z(F(hi) - F(lo))}`], c.t("La primitive, la différence, les valeurs, le résultat.", "The antiderivative, the difference, the values, the result."));
  },
  "complexe-calcul": (r, d, c) => {
    const cx = (x: number, y: number) => (y === 0 ? z(x) : `${x === 0 ? (y < 0 ? "−" : "") : `${z(x)} ${y < 0 ? "−" : "+"} `}${Math.abs(y) === 1 ? "" : Math.abs(y)}i`);
    const [a, b, e, f] = [r.nz(-4, 5), r.nz(-4, 5), r.nz(-3, 3), r.nz(-3, 3)], g = d === 1 ? f : -f, R = a * e - b * g, I = a * g + b * e, D = e * e + f * f;
    const term = (v: number, s: string) => `${v < 0 ? "−" : "+"} ${Math.abs(v) === 1 ? "" : Math.abs(v)}${s}`, first = z(a * e);
    if (d === 1) return steps(r, c, c.t(`On calcule Z = (${cx(a, b)})(${cx(e, g)}).`, `We work out Z = (${cx(a, b)})(${cx(e, g)}).`), [`Z = ${first} ${term(a * g, "i")} ${term(b * e, "i")} ${term(b * g, "i²")}`, `Z = ${first} ${term(a * g, "i")} ${term(b * e, "i")} ${plus(-b * g)}`, `Z = ${cx(R, I)}`], c.t("On développe, on remplace i² par −1, on regroupe.", "Expand, replace i² with −1, collect."));
    return steps(r, c, c.t(`On écrit Z = (${cx(a, b)})/(${cx(e, f)}) sous la forme a + bi.`, `We write Z = (${cx(a, b)})/(${cx(e, f)}) in the form a + bi.`), [c.t(`On multiplie en haut et en bas par le conjugué ${cx(e, -f)}.`, `Multiply top and bottom by the conjugate ${cx(e, -f)}.`), c.t(`En bas : ${par(e)}² + ${par(f)}² = ${D}. En haut : ${cx(R, I)}.`, `Bottom: ${par(e)}² + ${par(f)}² = ${D}. Top: ${cx(R, I)}.`), `Z = (${cx(R, I)})/${D}`, c.t(`Partie réelle ${formatQ(q(R, D))}, partie imaginaire ${formatQ(q(I, D))}.`, `Real part ${formatQ(q(R, D))}, imaginary part ${formatQ(q(I, D))}.`)], c.t("Le conjugué, les produits, la fraction, les deux parties.", "The conjugate, the products, the fraction, the two parts."));
  },
  binomiale: (r, d, c) => {
    const [a, b] = r.pick([[1, 2], [1, 3], [2, 3], [1, 4]] as const), n = r.int(3, d === 1 ? 4 : 5), k = r.int(1, n - 1), s = b - a;
    if (d === 3) { const v = q(1).sub(q(s, b).pow(n)); return steps(r, c, c.t(`X suit la loi binomiale de paramètres n = ${n} et p = ${a}/${b}. On cherche P(X ≥ 1).`, `X is binomial with n = ${n} and p = ${a}/${b}. We look for P(X ≥ 1).`), [c.t("Le contraire de « au moins un » est « aucun ».", "The opposite of \"at least one\" is \"none\"."), "P(X ≥ 1) = 1 − P(X = 0)", `P(X ≥ 1) = 1 − (${s}/${b})^${n}`, `P(X ≥ 1) = ${formatQ(v)}`], c.t("Le contraire, la formule, les valeurs, le résultat.", "The opposite, the formula, the values, the result.")); }
    const v = q(C(n, k)).mul(q(a, b).pow(k)).mul(q(s, b).pow(n - k));
    return steps(r, c, c.t(`X suit la loi binomiale de paramètres n = ${n} et p = ${a}/${b}. On cherche P(X = ${k}).`, `X is binomial with n = ${n} and p = ${a}/${b}. We look for P(X = ${k}).`), ["P(X = k) = C(n, k) × pᵏ × (1 − p)ⁿ⁻ᵏ", `P(X = ${k}) = C(${n}, ${k}) × (${a}/${b})^${k} × (${s}/${b})^${n - k}`, `P(X = ${k}) = ${C(n, k)} × ${formatQ(q(a, b).pow(k))} × ${formatQ(q(s, b).pow(n - k))}`, `P(X = ${k}) = ${formatQ(v)}`], c.t("La formule, les valeurs, chaque morceau, le résultat.", "The formula, the values, each piece, the result."));
  },
  cinematique: (r, d, c) => {
    const u = 5 * r.int(2, 8), a = r.int(2, 5), t = 2 * r.int(2, 6);
    if (d === 1) return steps(r, c, c.t(`Un véhicule à ${u} m/s accélère de ${a} m/s² pendant ${t} s. On cherche sa vitesse.`, `A vehicle at ${u} m/s accelerates at ${a} m/s² for ${t} s. We look for its speed.`), ["v = u + at", `v = ${u} + ${a} × ${t}`, `v = ${u} + ${a * t}`, `v = ${u + a * t} m/s`], c.t("La formule, les valeurs, le produit, la somme.", "The formula, the values, the product, the sum."));
    if (d === 2) return steps(r, c, c.t(`Un véhicule à ${u} m/s accélère de ${a} m/s² pendant ${t} s. On cherche la distance.`, `A vehicle at ${u} m/s accelerates at ${a} m/s² for ${t} s. We look for the distance.`), ["s = ut + ½at²", `s = ${u} × ${t} + ½ × ${a} × ${t}²`, `s = ${u * t} + ${(a * t * t) / 2}`, `s = ${u * t + (a * t * t) / 2} m`], c.t("La formule, les valeurs, les deux morceaux, la somme.", "The formula, the values, the two pieces, the sum."));
    const dec = r.pick([1, 2, 5]), V = 10 * r.int(1, 4), s = (V * V) / (2 * dec); // toujours entier ici
    return steps(r, c, c.t(`Un véhicule à ${V} m/s freine à ${dec} m/s² jusqu'à l'arrêt. On cherche la distance de freinage.`, `A vehicle at ${V} m/s brakes at ${dec} m/s² until it stops. We look for the braking distance.`), ["v² = u² + 2as", `0 = ${V}² − 2 × ${dec} × s`, `${2 * dec}s = ${V * V}`, `s = ${s} m`], c.t("La formule sans t, l'arrêt donne v = 0, on isole s.", "The formula without t, stopping means v = 0, isolate s."));
  },
};

/** Toutes les méthodes en étapes ; ETAPE_SKILLS seul reste celui des chapitres mémo déjà publiés. */
export const ETAPE_ALL = [...ETAPE_SKILLS, ...ETAPE_SKILLS_PLUS] as const satisfies readonly BaseName[];
export type EtapeName = `etapes-${EtapeSkill | EtapeSkillPlus}`;
/** Au-dessus du niveau 1, une manche sur trois reprend la méthode du niveau d'en dessous : la partie varie davantage. */
/** D'autres rédactions de la même méthode, tirées à parts égales avec celle d'origine (gen-etapes-forms). */
const mixed = (k: string, g: Gen): Gen => (r, d, c) => {
  const dd = d > 1 && r.int(0, 2) === 0 ? ((d - 1) as 1 | 2) : d, more = ETAPE_FORMS[k]?.[dd] ?? [], i = r.int(0, more.length);
  return i < more.length ? more[i]!(r, c) : g(r, dd, c);
};
export const etapeGens = Object.fromEntries([...ETAPE_SKILLS.map((k) => [`etapes-${k}`, mixed(k, G[k])] as const), ...ETAPE_SKILLS_PLUS.map((k) => [`etapes-${k}`, mixed(k, G_PLUS[k])] as const)]) as Record<EtapeName, Gen>;
