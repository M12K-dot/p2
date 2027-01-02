/**
 * L'élève devient le correcteur.
 *
 * - « copie » : la copie d'un élève, ligne par ligne ; il faut toucher la
 *   première ligne fausse (ou dire que tout est juste). L'erreur est une erreur
 *   classique, et la suite de la copie en découle, comme dans une vraie copie.
 * - « proces » : une affirmation « pour tout… » ; toujours vraie, ou fausse avec
 *   un contre-exemple que le correcteur vérifie par le calcul (claims.ts).
 */
import { type Claim, tryClaim } from "../claims";
import { type Body, type Ctx, type Gen, type Rng, Q, formatQ, gcd, isSq, par, plus, poly, q, z } from "./core";
import type { BaseName } from "./registry";

const fq = (x: Q) => formatQ(x);

// ───────── copies ─────────

/** Une erreur : à partir de la ligne `at`, la copie continue avec ces lignes-là. */
type Bug = { at: number; lines: string[]; why: string };
/** `lines` : le calcul juste, ligne par ligne. `task` : ce que l'élève devait faire. */
function copy(r: Rng, d: number, c: Ctx, o: { task: string; lines: string[]; bugs: Bug[]; hint: string }): Body | null {
  const usable = o.bugs.filter((b) => b.lines[0] !== o.lines[b.at]);
  if (!usable.length) return null;
  const bug = d > 1 && r.int(0, 5) === 0 ? null : r.pick(usable);
  const shown = bug ? [...o.lines.slice(0, bug.at), ...bug.lines] : o.lines, right = c.t("Tout est juste", "Everything is right"), id = (i: number) => String.fromCharCode(97 + i);
  const options = [...shown.map((label, i) => ({ id: id(i), label })), { id: id(shown.length), label: right }];
  if (new Set(options.map((x) => x.label)).size !== options.length) return null; // deux lignes identiques : copie ambiguë
  const explanations = Object.fromEntries(options.map((x, i) => [x.id,
    !bug ? (i === shown.length ? c.t("Chaque ligne découle de la précédente, sans erreur.", "Each line follows from the one before, with no mistake.") : c.t("Cette ligne est juste.", "This line is right."))
      : i === bug.at ? bug.why : i === shown.length ? c.t(`Il y a une erreur à la ligne ${bug.at + 1}. ${bug.why}`, `There is a mistake on line ${bug.at + 1}. ${bug.why}`)
      : i < bug.at ? c.t("Cette ligne est juste : l'erreur vient plus bas.", "This line is right: the mistake comes later.") : c.t("Cette ligne suit bien la précédente, mais l'erreur est déjà faite plus haut.", "This line does follow from the one before, but the mistake was made earlier.")]));
  return {
    statement: c.t(`Un élève devait ${o.task} Voici sa copie.`, `A pupil had to ${o.task} Here is their work.`), question: c.t("Touche la première ligne fausse, ou « Tout est juste ».", "Tap the first wrong line, or \"Everything is right\"."),
    input: "choice", layout: "copy", spec: { type: "MULTIPLE_CHOICE", options, correct: id(bug ? bug.at : shown.length), explanations },
    solution: [...(bug ? [c.t(`L'erreur est à la ligne ${bug.at + 1} : ${bug.why}`, `The mistake is on line ${bug.at + 1}: ${bug.why}`)] : [c.t("La copie est entièrement juste.", "The work is entirely right.")]), ...(bug ? [c.t("Le calcul juste :", "The right working:"), ...o.lines] : o.lines)],
    hints: [c.t("Refais chaque passage d'une ligne à la suivante, sans regarder la fin.", "Redo each step from one line to the next, without looking at the end."), o.hint],
  };
}
const eqn = (l: (number | Q)[], rr: (number | Q)[], rel = "=") => `${poly(l)} ${rel} ${poly(rr)}`;
const xEq = (v: Q) => `x = ${fq(v)}`;

// ───────── procès ─────────

type Case = { claim: Claim; say: readonly [string, string]; truth: boolean; why: readonly [string, string]; min: number; max: number };
const FR = 0, EN = 1;
function trial(r: Rng, d: number, c: Ctx, cs: Case): Body {
  const L = c.l === "en" ? EN : FR, two = cs.claim.kind === "pair", rng = Array.from({ length: cs.max - cs.min + 1 }, (_, i) => cs.min + i);
  const all = two ? rng.flatMap((a) => rng.map((b) => [a, b])) : rng.map((a) => [a]), bad = all.filter((xs) => { const t = tryClaim(cs.claim, xs); return !t.ok && !t.out; });
  if (cs.truth ? bad.length : !bad.length) throw new Error(`affirmation mal jugée : ${cs.say[0]}`);
  // le contre-exemple montré est le plus simple ; le départ est un essai qui ne tranche rien
  const size = (xs: number[]) => xs.reduce((s, x) => s + Math.abs(x) + (x < 0 ? 0.5 : 0), 0), sample = [...bad].sort((a, b) => size(a) - size(b))[0] ?? [], fine = all.filter((xs) => { const t = tryClaim(cs.claim, xs); return t.ok && !t.out; });
  const start = r.pick((fine.length ? fine : all).slice(0, 40));
  return {
    statement: c.t(`Affirmation : ${cs.say[0]}`, `Claim: ${cs.say[1]}`), question: c.t("Est-ce toujours vrai ? Sinon, trouve un contre-exemple.", "Is it always true? If not, find a counter-example."),
    input: "witness", spec: { type: "WITNESS", claim: cs.claim, truth: cs.truth, min: cs.min, max: cs.max, start, sample, why: cs.why[L], live: d < 3 },
    solution: [cs.truth ? c.t("L'affirmation est toujours vraie : des essais ne suffisent pas, il faut une raison.", "The claim is always true: trying cases is not enough, you need a reason.") : c.t(`L'affirmation est fausse : un seul contre-exemple suffit, par exemple ${two ? `a = ${z(sample[0]!)} et b = ${z(sample[1]!)}` : z(sample[0]!)}.`, `The claim is false: one counter-example is enough, for example ${two ? `a = ${z(sample[0]!)} and b = ${z(sample[1]!)}` : z(sample[0]!)}.`), cs.why[L]],
    hints: [c.t("Essaie les cas que l'on oublie : 0, 1, un nombre négatif, deux nombres égaux.", "Try the cases people forget: 0, 1, a negative number, two equal numbers."), c.t("Pour dire « toujours vrai », cherche une raison qui marche pour tous les nombres.", "To say \"always true\", look for a reason that works for every number.")],
  };
}
const F = (claim: Claim, truth: boolean, say: readonly [string, string], why: readonly [string, string], min = -10, max = 10): Case => ({ claim, truth, say, why, min, max });
const pairCase = (rule: Extract<Claim, { kind: "pair" }>["rule"]): Case => {
  const R = "pour tous les nombres a et b, ", E = "for all numbers a and b, ";
  switch (rule) {
    case "sqrt-sum": return F({ kind: "pair", rule }, false, ["pour tous a et b positifs, √(a + b) = √a + √b.", "for all a and b that are not negative, √(a + b) = √a + √b."], ["La racine d'une somme n'est pas la somme des racines : √(9 + 16) = 5, mais 3 + 4 = 7.", "The root of a sum is not the sum of the roots: √(9 + 16) = 5, but 3 + 4 = 7."], 0, 25);
    case "square-sum": return F({ kind: "pair", rule }, false, [`${R}(a + b)² = a² + b².`, `${E}(a + b)² = a² + b².`], ["Il manque le double produit : (a + b)² = a² + 2ab + b².", "The middle term is missing: (a + b)² = a² + 2ab + b²."]);
    case "square-product": return F({ kind: "pair", rule }, true, [`${R}(a × b)² = a² × b².`, `${E}(a × b)² = a² × b².`], ["(ab)² = ab × ab = a × a × b × b : dans un produit, on peut changer l'ordre.", "(ab)² = ab × ab = a × a × b × b: in a product you can change the order."]);
    case "abs-sum": return F({ kind: "pair", rule }, false, [`${R}|a + b| = |a| + |b|.`, `${E}|a + b| = |a| + |b|.`], ["Quand a et b sont de signes contraires, ils se compensent : |a + b| est plus petit. On a seulement |a + b| ≤ |a| + |b|.", "When a and b have opposite signs they cancel out: |a + b| is smaller. You only have |a + b| ≤ |a| + |b|."]);
    case "abs-product": return F({ kind: "pair", rule }, true, [`${R}|a × b| = |a| × |b|.`, `${E}|a × b| = |a| × |b|.`], ["La distance à zéro d'un produit est le produit des distances à zéro : seul le signe peut changer.", "The distance from zero of a product is the product of the distances: only the sign can change."]);
    case "square-order": return F({ kind: "pair", rule }, false, ["si a < b, alors a² < b².", "if a < b, then a² < b²."], ["C'est vrai entre nombres positifs, mais le carré renverse l'ordre des négatifs : −3 < 1 et pourtant 9 > 1.", "It holds for positive numbers, but squaring reverses the order of negative ones: −3 < 1 and yet 9 > 1."]);
    case "inverse-order": return F({ kind: "pair", rule }, false, ["si a < b, avec a et b non nuls, alors 1/a > 1/b.", "if a < b, with a and b not zero, then 1/a > 1/b."], ["C'est vrai si a et b ont le même signe. Si a est négatif et b positif, 1/a est négatif, donc plus petit que 1/b.", "It holds when a and b have the same sign. If a is negative and b positive, 1/a is negative, so it is less than 1/b."]);
  }
};
/** Pour tout entier naturel n, P(n) est un multiple de k. */
const multiple = (p: number[], by: number, truth: boolean, why: readonly [string, string]): Case => F({ kind: "multiple", p, by }, truth, [`pour tout entier naturel n, ${poly(p, "n")} est un multiple de ${by}.`, `for every natural number n, ${poly(p, "n")} is a multiple of ${by}.`], why, 0, 30);
const prime = (p: number[], why: readonly [string, string], max = 30): Case => F({ kind: "prime", p }, false, [`pour tout entier naturel n, ${poly(p, "n")} est un nombre premier.`, `for every natural number n, ${poly(p, "n")} is a prime number.`], why, 0, max);

/** Un tirage qui ne donne pas une copie nette (deux lignes égales, zéro…) rend null : on retire. */
type Try = (r: Rng, d: 1 | 2 | 3, c: Ctx) => Body | null;
const drafts = {
  "copie-equation": (r, d, c) => {
    const hint = c.t("Quand un terme change de côté, son signe change ; un facteur, lui, divise.", "When a term changes sides its sign changes; a factor divides.");
    if (d === 1) {
      const a = r.int(2, 9), x = r.nz(-9, 9), b = r.nz(-12, 12), s = a * x + b; if (b === a || s === 0) return null;
      const T = (v: number) => [`${poly([0, a])} = ${z(v)}`, xEq(q(v, a))];
      return copy(r, d, c, { task: c.t(`résoudre ${eqn([b, a], [s])}.`, `solve ${eqn([b, a], [s])}.`), hint, lines: [`${poly([0, a])} = ${z(s)} ${plus(-b)}`, ...T(s - b)],
        bugs: [{ at: 0, lines: [`${poly([0, a])} = ${z(s)} ${plus(b)}`, ...T(s + b)], why: c.t(`${plus(b)} passe de l'autre côté en changeant de signe.`, `${plus(b)} must change sign when it goes to the other side.`) },
          { at: 2, lines: [`x = ${z(s - b - a)}`], why: c.t(`${a} multiplie x : il faut diviser par ${a}, pas le soustraire.`, `${a} multiplies x: divide by ${a}, do not subtract it.`) }] });
    }
    const a = r.int(4, 9), e = r.int(1, a - 2), x = r.nz(-6, 6), k = a - e;
    if (d === 2) {
      const b = r.nz(-9, 9), f = k * x + b; if (f === 0 || k * x === b || Math.abs(k * x) === k) return null;
      const L = (m: number, v: number) => [`${poly([0, m])} = ${z(v)}`, xEq(q(v, m))];
      return copy(r, d, c, { task: c.t(`résoudre ${eqn([b, a], [f, e])}.`, `solve ${eqn([b, a], [f, e])}.`), hint, lines: [`${poly([0, a])} − ${poly([0, e])} = ${z(f)} ${plus(-b)}`, ...L(k, f - b)],
        bugs: [{ at: 0, lines: [`${poly([0, a])} + ${poly([0, e])} = ${z(f)} ${plus(-b)}`, ...L(a + e, f - b)], why: c.t(`${poly([0, e])} change de côté : il devient −${poly([0, e])}.`, `${poly([0, e])} changes sides: it becomes −${poly([0, e])}.`) },
          { at: 0, lines: [`${poly([0, a])} − ${poly([0, e])} = ${z(f)} ${plus(b)}`, ...L(k, f + b)], why: c.t(`${plus(b)} change de côté : son signe doit changer aussi.`, `${plus(b)} changes sides: its sign must change too.`) },
          { at: 2, lines: [xEq(q(k, f - b))], why: c.t(`Pour isoler x, on divise ${z(f - b)} par ${k}, et non l'inverse.`, `To get x alone, divide ${z(f - b)} by ${k}, not the other way round.`) }] });
    }
    const m = r.nz(-5, 5), f = k * x + a * m; if (f === 0 || a * m === f || k * x === 0 || m === a * m) return null;
    const L = (n: number) => [`${poly([0, a])} − ${poly([0, e])} = ${z(f)} ${plus(-n)}`, `${poly([0, k])} = ${z(f - n)}`, xEq(q(f - n, k))];
    return copy(r, d, c, { task: c.t(`résoudre ${a}(x ${plus(m)}) = ${poly([f, e])}.`, `solve ${a}(x ${plus(m)}) = ${poly([f, e])}.`), hint, lines: [eqn([a * m, a], [f, e]), ...L(a * m)],
      bugs: [{ at: 0, lines: [eqn([m, a], [f, e]), ...L(m)], why: c.t(`${a} multiplie toute la parenthèse : ${a} × ${par(m)} = ${z(a * m)}.`, `${a} multiplies the whole bracket: ${a} × ${par(m)} = ${z(a * m)}.`) },
        { at: 1, lines: L(-a * m), why: c.t(`${plus(a * m)} change de côté : son signe doit changer.`, `${plus(a * m)} changes sides: its sign must change.`) }] });
  },

  "copie-developper": (r, d, c) => {
    const hint = c.t("(a + b)² a trois termes ; un signe − devant une parenthèse change tous les signes.", "(a + b)² has three terms; a minus sign in front of a bracket changes every sign.");
    if (d === 1) {
      const k = r.int(2, 6), a = r.int(1, 7), m = r.int(2, 6), b = r.int(1, 7), S = (n: number) => poly([n, k - m]); if (k === m || k * a === m * b || k * a - m * b === a - b) return null;
      return copy(r, d, c, { task: c.t(`développer et réduire ${k}(x + ${a}) − ${m}(x + ${b}).`, `expand and simplify ${k}(x + ${a}) − ${m}(x + ${b}).`), hint, lines: [`${k}x + ${k * a} − ${m}x − ${m * b}`, `${k}x − ${m}x + ${k * a} − ${m * b}`, S(k * a - m * b)],
        bugs: [{ at: 0, lines: [`${k}x + ${k * a} − ${m}x + ${m * b}`, `${k}x − ${m}x + ${k * a} + ${m * b}`, S(k * a + m * b)], why: c.t(`Le − s'applique aux deux termes : −${m} × ${b} = −${m * b}.`, `The minus applies to both terms: −${m} × ${b} = −${m * b}.`) },
          { at: 0, lines: [`${k}x + ${a} − ${m}x − ${b}`, `${k}x − ${m}x + ${a} − ${b}`, S(a - b)], why: c.t(`${k} multiplie aussi ${a}, et ${m} multiplie aussi ${b}.`, `${k} also multiplies ${a}, and ${m} also multiplies ${b}.`) }].filter((b2) => new Set(b2.lines).size === 3) });
    }
    const a = r.int(2, 7), b = r.int(2, 7);
    if (d === 2) {
      const s = r.pick([1, -1]); if (a === b) return null;
      return copy(r, d, c, { task: c.t(`développer et réduire (x ${plus(s * a)})² + ${b}x.`, `expand and simplify (x ${plus(s * a)})² + ${b}x.`), hint, lines: [`x² ${s > 0 ? "+" : "−"} 2 × ${a} × x + ${a}² + ${b}x`, `x² ${plus(s * 2 * a)}x + ${a * a} + ${b}x`, poly([a * a, 2 * s * a + b, 1])],
        bugs: [{ at: 0, lines: [`x² + ${a}² + ${b}x`, poly([a * a, b, 1])], why: c.t(`Il manque le double produit : 2 × ${a} × x.`, `The middle term is missing: 2 × ${a} × x.`) },
          { at: 2, lines: [poly([a * a, 2 * s * a - b, 1])], why: c.t(`${z(2 * s * a)}x + ${b}x = ${poly([0, 2 * s * a + b])}.`, `${z(2 * s * a)}x + ${b}x = ${poly([0, 2 * s * a + b])}.`) },
          ...(s < 0 ? [{ at: 0, lines: [`x² − 2 × ${a} × x − ${a}² + ${b}x`, `x² − ${2 * a}x − ${a * a} + ${b}x`, poly([-a * a, b - 2 * a, 1])], why: c.t(`(−${a})² est positif : + ${a * a}.`, `(−${a})² is positive: + ${a * a}.`) }] : [])] });
    }
    if (a === b) return null;
    return copy(r, d, c, { task: c.t(`développer et réduire (x + ${a})² − (x + ${b})(x − ${b}).`, `expand and simplify (x + ${a})² − (x + ${b})(x − ${b}).`), hint, lines: [`x² + ${2 * a}x + ${a * a} − (x² − ${b * b})`, `x² + ${2 * a}x + ${a * a} − x² + ${b * b}`, poly([a * a + b * b, 2 * a])],
      bugs: [{ at: 0, lines: [`x² + ${a * a} − (x² − ${b * b})`, `x² + ${a * a} − x² + ${b * b}`, String(a * a + b * b)], why: c.t(`(x + ${a})² = x² + ${2 * a}x + ${a * a} : le double produit manque.`, `(x + ${a})² = x² + ${2 * a}x + ${a * a}: the middle term is missing.`) },
        { at: 1, lines: [`x² + ${2 * a}x + ${a * a} − x² − ${b * b}`, poly([a * a - b * b, 2 * a])], why: c.t(`Le − devant la parenthèse change aussi le signe de −${b * b} : il devient + ${b * b}.`, `The minus in front of the bracket also changes −${b * b} into + ${b * b}.`) }] });
  },

  "copie-fractions": (r, d, c) => {
    const hint = c.t("On n'additionne les numérateurs que si les dénominateurs sont égaux.", "Only add the numerators when the denominators are equal.");
    const b = r.int(2, d === 1 ? 6 : 9), e = r.int(2, d === 1 ? 6 : 9), a = r.int(1, b + 2), f = r.int(1, e + 2); if (gcd(b, e) !== 1 || gcd(a, b) !== 1 || gcd(f, e) !== 1 || a === b || f === e) return null;
    const D = b * e, N1 = a * e, N2 = f * b;
    if (d < 3) {
      const minus = d === 2, op = minus ? "−" : "+", N = minus ? N1 - N2 : N1 + N2; if (N === 0 || (minus && b === e) || D <= 1) return null;
      const end = (n: number, den: number) => { const t = `${z(n)}/${den}`, s = fq(q(n, den)); return s === t ? [t] : [t, s]; };
      const wrongD = minus ? b - e : b + e, top = minus ? a - f : a + f; if (top === N) return null; // une faute qui tomberait sur le bon résultat n'apprend rien
      const bugs: Bug[] = [
        ...(wrongD > 0 && top > 0 && top * D !== N * wrongD ? [{ at: 0, lines: [`(${a} ${op} ${f})/(${b} ${op} ${e})`, ...end(minus ? a - f : a + f, wrongD)], why: c.t(`On ne peut pas ${minus ? "soustraire" : "additionner"} les dénominateurs : il faut d'abord un dénominateur commun, ici ${D}.`, `You cannot ${minus ? "subtract" : "add"} the denominators: first find a common one, here ${D}.`) }] : []),
        { at: 0, lines: [`${a}/${D} ${op} ${f}/${D}`, ...end(minus ? a - f : a + f, D)], why: c.t(`En passant au dénominateur ${D}, le numérateur doit être multiplié aussi : ${a}/${b} = ${N1}/${D}.`, `When the denominator becomes ${D}, the numerator must be multiplied too: ${a}/${b} = ${N1}/${D}.`) }];
      if (minus && a === f) return null;
      return copy(r, d, c, { task: c.t(`calculer ${a}/${b} ${op} ${f}/${e}.`, `work out ${a}/${b} ${op} ${f}/${e}.`), hint, lines: [`${N1}/${D} ${op} ${N2}/${D}`, ...end(N, D)], bugs });
    }
    // a/b + f/e × g : la multiplication d'abord
    const g = r.int(2, 5), P = f * g; if (gcd(P, e) !== 1) return null;
    const N = N1 + P * b, W = (N1 + N2) * g;
    return copy(r, d, c, { task: c.t(`calculer ${a}/${b} + ${f}/${e} × ${g}.`, `work out ${a}/${b} + ${f}/${e} × ${g}.`), hint: c.t("La multiplication passe avant l'addition.", "Multiplication comes before addition."), lines: [`${a}/${b} + ${P}/${e}`, `${N1}/${D} + ${P * b}/${D}`, `${N}/${D}`],
      bugs: [{ at: 0, lines: [`(${N1}/${D} + ${N2}/${D}) × ${g}`, `${N1 + N2}/${D} × ${g}`, `${W}/${D}`], why: c.t(`La multiplication est prioritaire : on calcule d'abord ${f}/${e} × ${g}.`, `Multiplication comes first: work out ${f}/${e} × ${g} before adding.`) },
        { at: 0, lines: [`${a}/${b} + ${P}/${e * g}`, `${a * e * g}/${D * g} + ${P * b}/${D * g}`, `${a * e * g + P * b}/${D * g}`], why: c.t(`Multiplier une fraction par ${g}, c'est multiplier seulement le numérateur : ${P}/${e}.`, `Multiplying a fraction by ${g} multiplies the numerator only: ${P}/${e}.`) },
        { at: 2, lines: [`${N}/${2 * D}`], why: c.t(`Le dénominateur commun reste ${D} : on n'additionne que les numérateurs.`, `The common denominator stays ${D}: only add the numerators.`) }] });
  },

  "copie-relatifs": (r, d, c) => {
    const hint = c.t("Priorité à la multiplication ; soustraire un négatif, c'est ajouter son opposé.", "Multiplication first; subtracting a negative means adding its opposite."), a = r.nz(-12, 12), b = -r.int(2, 9), k = r.int(2, d === 1 ? 5 : 9);
    if (d === 1) return copy(r, d, c, { task: c.t(`calculer ${z(a)} − ${par(b)} + ${k}.`, `work out ${z(a)} − ${par(b)} + ${k}.`), hint, lines: [`${z(a)} + ${-b} + ${k}`, `${z(a - b)} + ${k}`, z(a - b + k)],
      bugs: [{ at: 0, lines: [`${z(a)} − ${-b} + ${k}`, `${z(a + b)} + ${k}`, z(a + b + k)], why: c.t(`Soustraire ${z(b)}, c'est ajouter ${-b}.`, `Subtracting ${z(b)} means adding ${-b}.`) },
        { at: 1, lines: [`${z(a - b + 1)} + ${k}`, z(a - b + 1 + k)], why: c.t(`${z(a)} + ${-b} = ${z(a - b)}.`, `${z(a)} + ${-b} = ${z(a - b)}.`) }] });
    if (a - b === 0 || a === 0) return null;
    if (d === 2) { const good = a - b * k; return copy(r, d, c, { task: c.t(`calculer ${z(a)} − ${par(b)} × ${k}.`, `work out ${z(a)} − ${par(b)} × ${k}.`), hint, lines: [`${z(a)} − ${par(b * k)}`, `${z(a)} + ${-b * k}`, z(good)],
      bugs: [{ at: 0, lines: [`${z(a - b)} × ${k}`, z((a - b) * k)], why: c.t(`La multiplication est prioritaire : on calcule d'abord ${par(b)} × ${k} = ${z(b * k)}.`, `Multiplication comes first: ${par(b)} × ${k} = ${z(b * k)}.`) },
        { at: 1, lines: [`${z(a)} − ${-b * k}`, z(a + b * k)], why: c.t(`Soustraire ${z(b * k)}, c'est ajouter ${-b * k}.`, `Subtracting ${z(b * k)} means adding ${-b * k}.`) }] }); }
    const m = -r.int(2, 6), P = b * m, good = a - P * k;
    return copy(r, d, c, { task: c.t(`calculer ${z(a)} − ${par(b)} × ${par(m)} × ${k}.`, `work out ${z(a)} − ${par(b)} × ${par(m)} × ${k}.`), hint, lines: [`${z(a)} − ${P} × ${k}`, `${z(a)} − ${P * k}`, z(good)],
      bugs: [{ at: 0, lines: [`${z(a)} − ${par(-P)} × ${k}`, `${z(a)} + ${P * k}`, z(a + P * k)], why: c.t(`Négatif × négatif donne positif : ${par(b)} × ${par(m)} = ${P}.`, `Negative × negative is positive: ${par(b)} × ${par(m)} = ${P}.`) },
        { at: 1, lines: [`${z(a - P)} × ${k}`, z((a - P) * k)], why: c.t(`La multiplication est prioritaire : ${P} × ${k} d'abord.`, `Multiplication comes first: ${P} × ${k} before subtracting.`) }] });
  },

  "copie-pythagore": (r, d, c) => {
    const [x, y, h] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [20, 21, 29], [10, 24, 26], [15, 20, 25]] as const), swap = r.int(0, 1) === 0, a = swap ? x : y, b = swap ? y : x, cm = " cm";
    const hint = c.t("Le carré de l'hypoténuse est la somme des deux autres carrés ; on finit par une racine carrée.", "The square of the hypotenuse is the sum of the other two squares; finish with a square root.");
    if (d === 1) return copy(r, d, c, { task: c.t(`calculer BC, dans un triangle ABC rectangle en A avec AB = ${a} cm et AC = ${b} cm.`, `find BC in a triangle ABC with a right angle at A, AB = ${a} cm and AC = ${b} cm.`), hint, lines: ["BC² = AB² + AC²", `BC² = ${a * a} + ${b * b}`, `BC² = ${h * h}`, `BC = ${h}${cm}`],
      bugs: [{ at: 1, lines: [`BC² = ${2 * a} + ${2 * b}`, `BC² = ${2 * a + 2 * b}`, `BC = √${2 * a + 2 * b}${cm}`], why: c.t(`${a}² = ${a} × ${a} = ${a * a}, et non ${a} × 2.`, `${a}² = ${a} × ${a} = ${a * a}, not ${a} × 2.`) }, { at: 3, lines: [`BC = ${h * h}${cm}`], why: c.t(`${h * h} est le carré de BC : il reste à prendre la racine, BC = ${h}.`, `${h * h} is the square of BC: you still need the square root, BC = ${h}.`) },
        { at: 0, lines: ["BC = AB + AC", `BC = ${a} + ${b}`, `BC = ${a + b}${cm}`], why: c.t("Ce sont les carrés des longueurs que l'on additionne, pas les longueurs.", "You add the squares of the lengths, not the lengths.") }] });
    const wrong = h * h + a * a;
    if (d === 2) return copy(r, d, c, { task: c.t(`calculer AC, dans un triangle ABC rectangle en A avec BC = ${h} cm et AB = ${a} cm.`, `find AC in a triangle ABC with a right angle at A, BC = ${h} cm and AB = ${a} cm.`), hint, lines: ["BC² = AB² + AC²", "AC² = BC² − AB²", `AC² = ${h * h} − ${a * a} = ${b * b}`, `AC = ${b}${cm}`],
      bugs: [{ at: 1, lines: ["AC² = BC² + AB²", `AC² = ${h * h} + ${a * a} = ${wrong}`, `AC = √${wrong}${cm}`], why: c.t("AC est un côté de l'angle droit, plus court que l'hypoténuse : on soustrait AB².", "AC is a side of the right angle, shorter than the hypotenuse: subtract AB².") }, { at: 3, lines: [`AC = ${b * b / 2 === Math.floor(b * b / 2) ? b * b / 2 : b * b}${cm}`], why: c.t(`Il faut le nombre dont le carré est ${b * b} : AC = ${b}.`, `You need the number whose square is ${b * b}: AC = ${b}.`) },
        { at: 0, lines: ["AC² = AB² + BC²", `AC² = ${a * a} + ${h * h}`, `AC² = ${wrong}`, `AC = √${wrong}${cm}`], why: c.t("L'hypoténuse est le côté opposé à l'angle droit : c'est BC, donc BC² = AB² + AC².", "The hypotenuse is opposite the right angle: it is BC, so BC² = AB² + AC².") }] });
    const off = r.pick([-1, 1]), hh = h + off, sum = a * a + b * b;
    return copy(r, d, c, { task: c.t(`dire si le triangle de côtés ${a} cm, ${b} cm et ${hh} cm est rectangle.`, `say whether the triangle with sides ${a} cm, ${b} cm and ${hh} cm has a right angle.`), hint: c.t("On compare le carré du plus grand côté à la somme des deux autres carrés, calculés séparément.", "Compare the square of the longest side with the sum of the other two squares, worked out separately."), lines: [`${hh}² = ${hh * hh}`, `${a}² + ${b}² = ${a * a} + ${b * b} = ${sum}`, `${hh * hh} ≠ ${sum}`, c.t("Le triangle n'est pas rectangle.", "The triangle has no right angle.")],
      bugs: [{ at: 1, lines: [`${a}² + ${b}² = (${a} + ${b})² = ${(a + b) ** 2}`, `${hh * hh} ≠ ${(a + b) ** 2}`, c.t("Le triangle n'est pas rectangle.", "The triangle has no right angle.")], why: c.t(`La somme de deux carrés n'est pas le carré de la somme : ${a * a} + ${b * b} = ${sum}. La conclusion est juste, mais pas le calcul.`, `The sum of two squares is not the square of the sum: ${a * a} + ${b * b} = ${sum}. The conclusion is right but the working is not.`) },
        { at: 3, lines: [c.t("Le triangle est rectangle.", "The triangle has a right angle.")], why: c.t("Les deux nombres sont différents : l'égalité de Pythagore est fausse, donc pas d'angle droit.", "The two numbers are different: Pythagoras' equality fails, so there is no right angle.") }] });
  },

  "copie-inequation": (r, d, c) => {
    const rel = r.pick(["<", ">", "≤", "≥"] as const), flip = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" }[rel], neg = d > 1 || r.int(0, 1) === 0, k = neg ? -r.int(2, 6) : r.int(2, 6), x = r.nz(-7, 7), hint = c.t("Diviser par un nombre négatif retourne le sens de l'inégalité.", "Dividing by a negative number turns the inequality round.");
    const fin = neg ? flip : rel;
    if (d < 3) {
      const b = r.nz(-9, 9), s = k * x + b; if (s === 0) return null;
      return copy(r, d, c, { task: c.t(`résoudre ${eqn([b, k], [s], rel)}.`, `solve ${eqn([b, k], [s], rel)}.`), hint, lines: [`${poly([0, k])} ${rel} ${z(s)} ${plus(-b)}`, `${poly([0, k])} ${rel} ${z(k * x)}`, `x ${fin} ${z(x)}`],
        bugs: [{ at: 2, lines: [`x ${neg ? rel : flip} ${z(x)}`], why: neg ? c.t(`On divise par ${z(k)}, négatif : le sens de l'inégalité change.`, `You divide by ${z(k)}, which is negative: the inequality turns round.`) : c.t(`On divise par ${k}, positif : le sens de l'inégalité ne change pas.`, `You divide by ${k}, which is positive: the inequality stays the same.`) },
          { at: 0, lines: [`${poly([0, k])} ${rel} ${z(s)} ${plus(b)}`, `${poly([0, k])} ${rel} ${z(s + b)}`, `x ${fin} ${fq(q(s + b, k))}`], why: c.t(`${plus(b)} change de côté : son signe change.`, `${plus(b)} changes sides: its sign changes.`) }] });
    }
    const e = r.int(1, 4), a = k + e, b = r.nz(-9, 9), s = k * x + b; if (a === 0 || s === 0) return null;
    return copy(r, d, c, { task: c.t(`résoudre ${eqn([b, a], [s, e], rel)}.`, `solve ${eqn([b, a], [s, e], rel)}.`), hint, lines: [`${poly([0, a])} − ${poly([0, e])} ${rel} ${z(s)} ${plus(-b)}`, `${poly([0, k])} ${rel} ${z(k * x)}`, `x ${flip} ${z(x)}`],
      bugs: [{ at: 2, lines: [`x ${rel} ${z(x)}`], why: c.t(`On divise par ${z(k)}, négatif : le sens change.`, `You divide by ${z(k)}, which is negative: the inequality turns round.`) }, { at: 1, lines: [`${poly([0, -k])} ${rel} ${z(k * x)}`, `x ${rel} ${z(-x)}`], why: c.t(`${poly([0, a])} − ${poly([0, e])} = ${poly([0, k])}.`, `${poly([0, a])} − ${poly([0, e])} = ${poly([0, k])}.`) }] });
  },

  "copie-trinome": (r, d, c) => {
    const [u, v] = (() => { const a = r.int(-6, 4); return [a, r.int(a + 1, 7)] as const; })(), s = u + v, p = u * v; if (s === 0 || p === 0) return null;
    const lead = d === 3 ? -1 : 1, rel = r.pick(["<", ">"] as const), inner = (rel === "<") === (lead > 0), cs = [lead * p, -lead * s, lead], D = s * s - 4 * p, sq = Math.sqrt(D);
    const o = c.l === "en" ? (a: string, b: string) => `(${a}, ${b})` : (a: string, b: string) => `]${a} ; ${b}[`, IN = `S = ${o(z(u), z(v))}`, OUT = `S = ${o("−∞", z(u))} ∪ ${o(z(v), c.t("+∞", "∞"))}`, sign = lead > 0 ? c.t("positif", "positive") : c.t("négatif", "negative");
    const dl = `Δ = ${par(cs[1]!)}² − 4 × ${par(lead)} × ${par(cs[0]!)} = ${D}`, wrongD = s * s + 4 * p, rootsL = c.t(`Racines : ${z(u)} et ${z(v)}`, `Roots: ${z(u)} and ${z(v)}`), signL = c.t(`Le trinôme est du signe de a (${sign}) à l'extérieur des racines`, `The quadratic has the sign of a (${sign}) outside the roots`), signW = c.t(`Le trinôme est du signe de a (${sign}) entre les racines`, `The quadratic has the sign of a (${sign}) between the roots`);
    return copy(r, d, c, { task: c.t(`résoudre ${poly(cs)} ${rel} 0.`, `solve ${poly(cs)} ${rel} 0.`), hint: c.t("Le trinôme a le signe de a partout, sauf entre ses racines.", "The quadratic has the sign of a everywhere except between its roots."), lines: [dl, rootsL, signL, inner ? IN : OUT],
      bugs: [{ at: 2, lines: [signW, inner ? OUT : IN], why: c.t("C'est l'inverse : signe de a à l'extérieur des racines, signe contraire entre elles.", "It is the other way round: the sign of a outside the roots, the opposite sign between them.") }, { at: 3, lines: [inner ? OUT : IN], why: c.t(`On veut ${poly(cs)} ${rel} 0 : relis le signe demandé.`, `You want ${poly(cs)} ${rel} 0: read the sign again.`) },
        { at: 1, lines: [c.t(`Racines : ${z(-v)} et ${z(-u)}`, `Roots: ${z(-v)} and ${z(-u)}`), signL, inner ? `S = ${o(z(-v), z(-u))}` : `S = ${o("−∞", z(-v))} ∪ ${o(z(-u), c.t("+∞", "∞"))}`], why: c.t(`La formule commence par −b, soit ${z(-cs[1]!)} : les racines sont ${z(u)} et ${z(v)}. On vérifie leur somme, ${z(s)}.`, `The formula starts with −b, which is ${z(-cs[1]!)}: the roots are ${z(u)} and ${z(v)}. Check their sum, ${z(s)}.`) },
        ...(wrongD > 0 && !isSq(wrongD) && Number.isInteger(sq) ? [{ at: 0, lines: [`Δ = ${par(cs[1]!)}² + 4 × ${par(lead)} × ${par(cs[0]!)} = ${wrongD}`, c.t(`Racines : (${z(-cs[1]!)} ± √${wrongD})/${par(2 * lead)}`, `Roots: (${z(-cs[1]!)} ± √${wrongD})/${par(2 * lead)}`), signL], why: c.t("Δ = b² − 4ac : c'est un signe moins.", "Δ = b² − 4ac: it is a minus sign.") }] : [])] });
  },

  "copie-derivee": (r, d, c) => {
    const a = r.int(2, 6), b = r.nz(-7, 7), k = r.nz(-6, 6);
    if (d < 3) {
      const e = d === 1 ? 1 : r.int(2, 4), fp = [a * k, 2 * e * b, 3 * e * a], U = `(${poly([b, a])})`, V = `(${poly([k, 0, e])})`;
      return copy(r, d, c, { task: c.t(`dériver f(x) = ${U}${V}.`, `differentiate f(x) = ${U}${V}.`), hint: c.t("(uv)′ = u′v + uv′ : deux termes, jamais u′ × v′.", "(uv)′ = u′v + uv′: two terms, never u′ × v′."), lines: [`u′ = ${a} ; v′ = ${2 * e}x`, `f′(x) = ${a}${V} + ${U} × ${2 * e}x`, `f′(x) = ${poly(fp)}`],
        bugs: [{ at: 1, lines: [`f′(x) = ${a} × ${2 * e}x`, `f′(x) = ${2 * e * a}x`], why: c.t("La dérivée d'un produit n'est pas le produit des dérivées : (uv)′ = u′v + uv′.", "The derivative of a product is not the product of the derivatives: (uv)′ = u′v + uv′.") }, { at: 0, lines: [`u′ = ${a} ; v′ = ${poly([k, 2 * e])}`, `f′(x) = ${a}${V} + ${U}(${poly([k, 2 * e])})`, `f′(x) = ${poly([a * k + b * k, 2 * e * b + a * k, 3 * e * a])}`], why: c.t(`La dérivée d'une constante est 0 : v′ = ${2 * e}x.`, `The derivative of a constant is 0: v′ = ${2 * e}x.`) },
          { at: 2, lines: [`f′(x) = ${poly([a * k, e * b, 3 * e * a])}`], why: c.t(`${poly([0, 2 * e])} × ${par(b)} = ${poly([0, 2 * e * b])}, pas ${poly([0, e * b])}.`, `${poly([0, 2 * e])} × ${par(b)} = ${poly([0, 2 * e * b])}, not ${poly([0, e * b])}.`) }] });
    }
    const m = r.int(1, 4), n = r.nz(-6, 6), det = a * n - b * m; if (det === 0) return null;
    const U = `(${poly([b, a])})`, V = `(${poly([n, m])})`;
    return copy(r, d, c, { task: c.t(`dériver f(x) = ${U}/${V}.`, `differentiate f(x) = ${U}/${V}.`), hint: c.t("(u/v)′ = (u′v − uv′)/v² : l'ordre et le signe moins comptent.", "(u/v)′ = (u′v − uv′)/v²: the order and the minus sign matter."), lines: [`u′ = ${a} ; v′ = ${m}`, `f′(x) = [${a}${V} − ${m === 1 ? "" : m}${U}]/${V}²`, `f′(x) = ${z(det)}/${V}²`],
      bugs: [{ at: 1, lines: [`f′(x) = [${a}${V} + ${m === 1 ? "" : m}${U}]/${V}²`, `f′(x) = (${poly([a * n + b * m, 2 * a * m])})/${V}²`], why: c.t("Pour un quotient, c'est un signe moins : u′v − uv′.", "For a quotient it is a minus sign: u′v − uv′.") }, { at: 1, lines: [`f′(x) = ${a}/${m}`], why: c.t("La dérivée d'un quotient n'est pas le quotient des dérivées.", "The derivative of a quotient is not the quotient of the derivatives.") }, { at: 2, lines: [`f′(x) = ${z(det)}/${V}`], why: c.t("Le dénominateur est v², pas v.", "The denominator is v², not v.") }] });
  },

  "copie-ln": (r, d, c) => {
    const hint = c.t("ln a + ln b = ln(ab). On vérifie à la fin que chaque ln existe.", "ln a + ln b = ln(ab). At the end, check that every ln exists.");
    if (d === 1) { const a = r.int(2, 6), b = r.int(2, 9), k = r.int(2, 4); return copy(r, d, c, { task: c.t(`écrire ${k} ln ${a} + ln ${b} sous la forme ln n.`, `write ${k} ln ${a} + ln ${b} as ln n.`), hint, lines: [`ln(${a}${["", "", "²", "³", "⁴"][k]}) + ln ${b}`, `ln ${a ** k} + ln ${b}`, `ln(${a ** k} × ${b})`, `ln ${a ** k * b}`],
      bugs: [{ at: 0, lines: [`ln(${k} × ${a}) + ln ${b}`, `ln ${k * a} + ln ${b}`, `ln(${k * a} × ${b})`, `ln ${k * a * b}`], why: c.t(`${k} ln ${a} = ln(${a} puissance ${k}) : le facteur devient un exposant.`, `${k} ln ${a} = ln(${a} to the power ${k}): the factor becomes an exponent.`) }, { at: 2, lines: [`ln(${a ** k} + ${b})`, `ln ${a ** k + b}`], why: c.t("Une somme de ln est le ln d'un produit, pas d'une somme.", "A sum of lns is the ln of a product, not of a sum.") }] }); }
    const v = r.int(2, 7), u = r.int(1, 5), a = v - u, p = u * v; if (a === 0 || v - a <= 0) return null; // racines −u et v
    const X = `x ${plus(-a)}`, t1 = `x(${X}) = ${p}`, t2 = `${poly([-p, -a, 1])} = 0`, sol = c.t(`x = ${z(-u)} ou x = ${v}`, `x = ${z(-u)} or x = ${v}`), keep = c.t(`x > 0 est nécessaire : S = {${v}}`, `x > 0 is needed: S = {${v}}`), both = `S = {${z(-u)}${c.l === "en" ? "," : " ;"} ${v}}`;
    if (d === 2) return copy(r, d, c, { task: c.t(`résoudre ln x + ln(${X}) = ln ${p}.`, `solve ln x + ln(${X}) = ln ${p}.`), hint, lines: [`ln[x(${X})] = ln ${p}`, t1, t2, sol, keep],
      bugs: [{ at: 4, lines: [both], why: c.t(`ln(${z(-u)}) n'existe pas : cette valeur doit être rejetée.`, `ln(${z(-u)}) does not exist: that value must be rejected.`) }, { at: 0, lines: [`ln(${poly([-a, 2])}) = ln ${p}`, `${poly([-a, 2])} = ${p}`, xEq(q(p + a, 2))], why: c.t("ln a + ln b = ln(a × b), pas ln(a + b).", "ln a + ln b = ln(a × b), not ln(a + b).") }] });
    const k = r.int(2, 5), m = r.nz(-6, 6), n = r.int(2, 9);
    return copy(r, d, c, { task: c.t(`résoudre e^(${poly([m, k])}) = ${n}.`, `solve e^(${poly([m, k])}) = ${n}.`), hint: c.t("ln annule exp : ln(e^A) = A.", "ln undoes exp: ln(e^A) = A."), lines: [`${poly([m, k])} = ln ${n}`, `${k}x = ln ${n} ${plus(-m)}`, `x = (ln ${n} ${plus(-m)})/${k}`],
      bugs: [{ at: 2, lines: [`x = ln ${n} ${plus(-m)}/${k}`], why: c.t(`${k} divise tout le membre : (ln ${n} ${plus(-m)})/${k}.`, `${k} divides the whole side: (ln ${n} ${plus(-m)})/${k}.`) }, { at: 1, lines: [`${k}x = ln ${n} ${plus(m)}`, `x = (ln ${n} ${plus(m)})/${k}`], why: c.t(`${plus(m)} change de côté : son signe change.`, `${plus(m)} changes sides: its sign changes.`) }, { at: 0, lines: [`${poly([m, k])} = e^${n}`, `${k}x = e^${n} ${plus(-m)}`, `x = (e^${n} ${plus(-m)})/${k}`], why: c.t("Pour défaire exp, on applique ln aux deux membres, pas exp.", "To undo exp, take ln of both sides, not exp.") }] });
  },

  "copie-evolutions": (r, d, c) => {
    const p = r.int(2, 40) * 1000, t = r.pick([10, 20, 25, 30, 40, 50]), k = (x: number) => c.dec(q(100 + x, 100)), M = (x: number) => c.fcfa(x), pc = (x: number) => c.t(`${z(x)} %`, `${z(x)}%`), hint = c.t("Une évolution se traduit par une multiplication : × (1 + t/100).", "A percentage change is a multiplication: × (1 + t/100).");
    const up = p * (100 + t) / 100;
    if (d === 1) return copy(r, d, c, { task: c.t(`calculer un prix de ${M(p)} après une hausse de ${pc(t)}.`, `work out a price of ${M(p)} after a rise of ${pc(t)}.`), hint, lines: [c.t(`On multiplie par ${k(t)}`, `Multiply by ${k(t)}`), `${c.n(p)} × ${k(t)} = ${c.n(up)}`, c.t(`Nouveau prix : ${M(up)}`, `New price: ${M(up)}`)],
      bugs: [{ at: 0, lines: [c.t(`On multiplie par ${c.dec(q(t, 100))}`, `Multiply by ${c.dec(q(t, 100))}`), `${c.n(p)} × ${c.dec(q(t, 100))} = ${c.n(p * t / 100)}`, c.t(`Nouveau prix : ${M(p * t / 100)}`, `New price: ${M(p * t / 100)}`)], why: c.t(`× ${c.dec(q(t, 100))} donne seulement la hausse. Pour le nouveau prix : × ${k(t)}.`, `× ${c.dec(q(t, 100))} gives only the rise. For the new price: × ${k(t)}.`) }, { at: 0, lines: [c.t(`On ajoute ${t} au prix`, `Add ${t} to the price`), `${c.n(p)} + ${t} = ${c.n(p + t)}`, c.t(`Nouveau prix : ${M(p + t)}`, `New price: ${M(p + t)}`)], why: c.t(`${pc(t)} n'est pas ${t} francs : c'est une part du prix.`, `${pc(t)} is not ${t} francs: it is a share of the price.`) }] });
    const back = up * (100 - t) / 100;
    if (d === 2) return copy(r, d, c, { task: c.t(`dire où en est un prix de ${M(p)} qui augmente de ${pc(t)}, puis baisse de ${pc(t)}.`, `say what becomes of a price of ${M(p)} that rises by ${pc(t)}, then falls by ${pc(t)}.`), hint, lines: [c.t(`Après la hausse : ${c.n(p)} × ${k(t)} = ${c.n(up)}`, `After the rise: ${c.n(p)} × ${k(t)} = ${c.n(up)}`), c.t(`Après la baisse : ${c.n(up)} × ${k(-t)} = ${c.n(back)}`, `After the fall: ${c.n(up)} × ${k(-t)} = ${c.n(back)}`), c.t(`Le prix final est ${M(back)}`, `The final price is ${M(back)}`)],
      bugs: [{ at: 0, lines: [c.t(`+${pc(t)} puis −${pc(t)} font 0 %`, `+${pc(t)} then −${pc(t)} make 0%`), c.t(`Le prix final est ${M(p)}`, `The final price is ${M(p)}`)], why: c.t(`La baisse se calcule sur un prix plus grand : elle retire plus que la hausse n'a ajouté.`, `The fall is taken from a bigger price: it removes more than the rise added.`) }, { at: 1, lines: [c.t(`Après la baisse : ${c.n(up)} − ${c.n(p * t / 100)} = ${c.n(p)}`, `After the fall: ${c.n(up)} − ${c.n(p * t / 100)} = ${c.n(p)}`), c.t(`Le prix final est ${M(p)}`, `The final price is ${M(p)}`)], why: c.t(`Les ${pc(t)} de baisse portent sur ${c.n(up)}, pas sur ${c.n(p)}.`, `The ${pc(t)} fall applies to ${c.n(up)}, not to ${c.n(p)}.`) }] });
    const fin = p * (100 + t) / 100;
    return copy(r, d, c, { task: c.t(`retrouver l'ancien prix d'un article qui coûte ${M(fin)} après une hausse de ${pc(t)}.`, `find the old price of an item that costs ${M(fin)} after a rise of ${pc(t)}.`), hint: c.t("Pour revenir en arrière, on divise par le coefficient.", "To go back, divide by the multiplier."), lines: [c.t(`Ancien prix × ${k(t)} = ${c.n(fin)}`, `Old price × ${k(t)} = ${c.n(fin)}`), c.t(`Ancien prix = ${c.n(fin)} ÷ ${k(t)}`, `Old price = ${c.n(fin)} ÷ ${k(t)}`), c.t(`Ancien prix = ${M(p)}`, `Old price = ${M(p)}`)],
      bugs: [{ at: 1, lines: [c.t(`Ancien prix = ${c.n(fin)} × ${k(-t)}`, `Old price = ${c.n(fin)} × ${k(-t)}`), c.t(`Ancien prix = ${M(fin * (100 - t) / 100)}`, `Old price = ${M(fin * (100 - t) / 100)}`)], why: c.t(`Enlever ${pc(t)} au prix final n'annule pas la hausse : il faut diviser par ${k(t)}.`, `Taking ${pc(t)} off the final price does not undo the rise: divide by ${k(t)}.`) }] });
  },

  "copie-suite": (r, d, c) => {
    const u = r.int(1, 9), k = d === 1 ? r.int(2, 6) : r.nz(-4, 7), n = d === 1 ? r.int(8, 20) : r.int(10, 30), last = u + n * k; if (Math.abs(k) < 2 || u + last === 0 || last === 0) return null;
    const sub = String(n).replace(/\d/g, (x) => "₀₁₂₃₄₅₆₇₈₉"[+x]!), hint = c.t("De u₀ à uₙ, il y a n + 1 termes.", "From u₀ to uₙ there are n + 1 terms.");
    const l1 = `u${sub} = ${u} + ${n} × ${par(k)} = ${z(last)}`, tn = (m: number) => c.t(`Nombre de termes : ${m}`, `Number of terms: ${m}`), Sm = (m: number, x = last) => `S = ${m} × (${u} ${plus(x)})/2 = ${fq(q(m * (u + x), 2))}`;
    const w = u + (n - 1) * k;
    return copy(r, d, c, { task: c.t(`calculer S = u₀ + u₁ + … + u${sub}, pour la suite arithmétique de premier terme u₀ = ${u} et de raison ${z(k)}.`, `find S = u₀ + u₁ + … + u${sub} for the arithmetic sequence with first term u₀ = ${u} and common difference ${z(k)}.`), hint, lines: [l1, tn(n + 1), Sm(n + 1)],
      bugs: [{ at: 1, lines: [tn(n), Sm(n)], why: c.t(`On compte aussi u₀ : de 0 à ${n}, il y a ${n + 1} termes.`, `u₀ counts too: from 0 to ${n} there are ${n + 1} terms.`) }, { at: 0, lines: [`u${sub} = ${u} + ${n - 1} × ${par(k)} = ${z(w)}`, tn(n + 1), Sm(n + 1, w)], why: c.t(`En partant de u₀, on ajoute ${n} fois la raison pour arriver à u${sub}.`, `Starting from u₀, you add the difference ${n} times to reach u${sub}.`) },
        ...(d > 1 ? [{ at: 2, lines: [`S = ${n + 1} × (${u} ${plus(last)}) = ${z((n + 1) * (u + last))}`], why: c.t("Il manque la division par 2 : S = nombre de termes × (premier + dernier)/2.", "The division by 2 is missing: S = number of terms × (first + last)/2.") }] : [])].filter((b) => new Set(b.lines).size === b.lines.length) });
  },

  "copie-complexe": (r, d, c) => {
    const cx = (a: number, b: number) => (b === 0 ? z(a) : `${a ? z(a) : ""}${a ? (b < 0 ? " − " : " + ") : b < 0 ? "−" : ""}${Math.abs(b) === 1 ? "" : Math.abs(b)}i`), a = r.nz(-5, 5), b = r.nz(-5, 5), e = r.nz(-4, 4), f = r.nz(-4, 4), hint = c.t("i² = −1 ; pour diviser, on multiplie par le conjugué du dénominateur.", "i² = −1; to divide, multiply by the conjugate of the denominator.");
    if (Math.abs(a) === Math.abs(b) || Math.abs(e) === Math.abs(f)) return null;
    const bi = (n: number) => `${Math.abs(n) === 1 ? "" : Math.abs(n)}i`, sg = (n: number) => (n < 0 ? "−" : "+");
    if (d < 3) {
      const re = a * e - b * f, im = a * f + b * e, sq2 = d === 1, X = sq2 ? a * a - b * b : re, Y = sq2 ? 2 * a * b : im; if (X === 0 || Y === 0) return null;
      const A = `(${cx(a, b)})`, B = sq2 ? "²" : `(${cx(e, f)})`, l1 = sq2 ? `${a * a} ${sg(2 * a * b)} ${bi(2 * a * b)} + ${b * b === 1 ? "" : b * b}i²` : `${z(a * e)} ${sg(a * f)} ${bi(a * f)} ${sg(b * e)} ${bi(b * e)} ${sg(b * f)} ${bi(b * f)}²`;
      const wr = sq2 ? a * a + b * b : a * e + b * f, l2 = sq2 ? `${a * a} ${sg(2 * a * b)} ${bi(2 * a * b)} − ${b * b}` : `${z(a * e)} ${sg(a * f)} ${bi(a * f)} ${sg(b * e)} ${bi(b * e)} ${plus(-b * f)}`, l2w = sq2 ? `${a * a} ${sg(2 * a * b)} ${bi(2 * a * b)} + ${b * b}` : `${z(a * e)} ${sg(a * f)} ${bi(a * f)} ${sg(b * e)} ${bi(b * e)} ${plus(b * f)}`;
      return copy(r, d, c, { task: c.t(`calculer ${A}${B}.`, `work out ${A}${B}.`), hint, lines: [l1, l2, cx(X, Y)],
        bugs: [{ at: 1, lines: [l2w, cx(wr, Y)], why: c.t("i² vaut −1 : le signe de ce terme change.", "i² is −1: the sign of that term changes.") }, ...(sq2 ? [{ at: 0, lines: [`${a * a} + ${b * b === 1 ? "" : b * b}i²`, `${a * a} − ${b * b}`, z(X)], why: c.t(`Il manque le double produit : 2 × ${par(a)} × ${par(b)}i.`, `The middle term is missing: 2 × ${par(a)} × ${par(b)}i.`) }] : [])] });
    }
    const n2 = e * e + f * f, re = a * e + b * f, im = b * e - a * f, wrong = e * e - f * f; if (re === 0 || im === 0 || wrong === 0) return null;
    const over = (x: number, y: number, m: number) => { const s = (v: number) => fq(q(v, m)), y0 = q(y, m), ab = y0.sign() < 0 ? y0.neg() : y0, i = ab.eq(q(1)) ? "i" : ab.d === 1n ? `${fq(ab)}i` : `(${fq(ab)})i`; return `${s(x)} ${y0.sign() < 0 ? "−" : "+"} ${i}`; };
    return copy(r, d, c, { task: c.t(`écrire (${cx(a, b)})/(${cx(e, f)}) sous la forme x + iy.`, `write (${cx(a, b)})/(${cx(e, f)}) in the form x + iy.`), hint, lines: [`(${cx(a, b)})(${cx(e, -f)})/[(${cx(e, f)})(${cx(e, -f)})]`, `(${cx(re, im)})/(${e * e} + ${f * f})`, over(re, im, n2)],
      bugs: [{ at: 1, lines: [`(${cx(re, im)})/(${e * e} − ${f * f})`, over(re, im, wrong)], why: c.t(`Un complexe fois son conjugué donne a² + b² : ici ${e * e} + ${f * f}.`, `A complex number times its conjugate gives a² + b²: here ${e * e} + ${f * f}.`) }, { at: 1, lines: [`(${cx(a * e - b * f, im)})/(${e * e} + ${f * f})`, over(a * e - b * f, im, n2)], why: c.t(`Partie réelle : ${par(b)}i × ${par(-f)}i = ${z(b * f)}, car i² = −1.`, `Real part: ${par(b)}i × ${par(-f)}i = ${z(b * f)}, because i² = −1.`) }].filter((x) => a * e - b * f !== 0 || x.lines[0]!.includes("−")) });
  },

  "copie-puissances": (r, d, c) => {
    const b = r.pick([2, 3, 5, 7, 10]), m = r.int(2, 6), n = r.int(2, 6), up = (x: number) => String(x).replace("-", "⁻").replace(/\d/g, (k) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+k]!), P = (x: number) => `${b}${up(x)}`, hint = c.t("Même base : × ajoute les exposants, ÷ les soustrait, une puissance de puissance les multiplie.", "Same base: × adds the exponents, ÷ subtracts them, a power of a power multiplies them.");
    if (m === n || m * n === m + n || m * n === m + n + 1) return null;
    if (d === 1) return copy(r, d, c, { task: c.t(`écrire ${P(m)} × ${P(n)} × ${b} sous la forme d'une puissance de ${b}.`, `write ${P(m)} × ${P(n)} × ${b} as a power of ${b}.`), hint, lines: [`${P(m)} × ${P(n)} × ${P(1)}`, `${b}${up(m)}⁺${up(n)}⁺¹`, P(m + n + 1)],
      bugs: [{ at: 0, lines: [`${P(m)} × ${P(n)} × ${P(0)}`, `${b}${up(m)}⁺${up(n)}⁺⁰`, P(m + n)], why: c.t(`${b} tout seul, c'est ${P(1)}, pas ${P(0)} (qui vaut 1).`, `${b} on its own is ${P(1)}, not ${P(0)} (which is 1).`) }, { at: 1, lines: [`${b}${up(m)}ˣ${up(n)}ˣ¹`, P(m * n)], why: c.t("Pour un produit de puissances, on additionne les exposants.", "For a product of powers, add the exponents.") }] });
    const k = r.int(2, 4), e = d === 2 ? r.int(1, m * k - 1) : m * k + r.int(1, 5); if (m * k === m + k || m + k - e === 0 || m * k - e === 0) return null;
    return copy(r, d, c, { task: c.t(`écrire (${P(m)})${up(k)} ÷ ${P(e)} sous la forme d'une puissance de ${b}.`, `write (${P(m)})${up(k)} ÷ ${P(e)} as a power of ${b}.`), hint, lines: [`${P(m * k)} ÷ ${P(e)}`, `${b}${up(m * k)}⁻${up(e)}`, P(m * k - e)],
      bugs: [{ at: 0, lines: [`${P(m + k)} ÷ ${P(e)}`, `${b}${up(m + k)}⁻${up(e)}`, P(m + k - e)], why: c.t(`Une puissance de puissance multiplie les exposants : ${m} × ${k} = ${m * k}.`, `A power of a power multiplies the exponents: ${m} × ${k} = ${m * k}.`) }, { at: 1, lines: [`${b}${up(m * k)}⁺${up(e)}`, P(m * k + e)], why: c.t("Pour un quotient, on soustrait les exposants.", "For a quotient, subtract the exponents.") }] });
  },

  "copie-proportion": (r, d, c) => {
    const n = r.int(3, 9), u = r.int(2, 12) * 50, m = d === 1 ? n * r.int(2, 4) : r.int(n + 1, 20), T = n * u, F = (x: number) => c.fcfa(x), hint = c.t("Dans une situation de proportionnalité, on multiplie ou on divise ; on n'ajoute pas la même chose partout.", "In a proportional situation you multiply or divide; you do not add the same amount everywhere."); if (m % n !== 0 && d === 1) return null;
    const it = c.t("cahiers", "exercise books");
    if (d < 3) return copy(r, d, c, { task: c.t(`trouver le prix de ${m} ${it}, sachant que ${n} ${it} coûtent ${F(T)}.`, `find the price of ${m} ${it}, given that ${n} ${it} cost ${F(T)}.`), hint, lines: [c.t(`Prix d'un cahier : ${c.n(T)} ÷ ${n} = ${c.n(u)}`, `Price of one book: ${c.n(T)} ÷ ${n} = ${c.n(u)}`), c.t(`Prix de ${m} cahiers : ${m} × ${c.n(u)}`, `Price of ${m} books: ${m} × ${c.n(u)}`), c.t(`Total : ${F(m * u)}`, `Total: ${F(m * u)}`)],
      bugs: [{ at: 0, lines: [c.t(`${m - n} cahiers de plus, donc ${m - n} francs de plus`, `${m - n} more books, so ${m - n} more francs`), c.t(`Total : ${F(T + m - n)}`, `Total: ${F(T + m - n)}`)], why: c.t("Un cahier de plus ne coûte pas un franc de plus : il faut le prix d'un cahier.", "One more book does not cost one more franc: you need the price of one book.") }, { at: 0, lines: [c.t(`Prix d'un cahier : ${n} ÷ ${c.n(T)}`, `Price of one book: ${n} ÷ ${c.n(T)}`), c.t(`Prix de ${m} cahiers : ${m} × ${n} ÷ ${c.n(T)}`, `Price of ${m} books: ${m} × ${n} ÷ ${c.n(T)}`)], why: c.t(`Pour un cahier, on partage le prix en ${n} : ${c.n(T)} ÷ ${n}.`, `For one book, share the price into ${n}: ${c.n(T)} ÷ ${n}.`) },
        { at: 1, lines: [c.t(`Prix de ${m} cahiers : ${m} + ${c.n(u)}`, `Price of ${m} books: ${m} + ${c.n(u)}`), c.t(`Total : ${F(m + u)}`, `Total: ${F(m + u)}`)], why: c.t(`${m} cahiers à ${c.n(u)} francs : on multiplie.`, `${m} books at ${c.n(u)} francs each: multiply.`) }] });
    const w = r.pick([2, 3, 4, 6]), days = r.pick([6, 12, 18, 24]), w2 = w * r.int(2, 3), good = q(w * days, w2); if (!good.isInteger() || w2 === w) return null;
    return copy(r, d, c, { task: c.t(`dire en combien de jours ${w2} ouvriers font un travail que ${w} ouvriers font en ${days} jours.`, `say how many days ${w2} workers need for a job that takes ${w} workers ${days} days.`), hint: c.t("Plus d'ouvriers, moins de jours : c'est le produit ouvriers × jours qui ne change pas.", "More workers, fewer days: the product workers × days stays the same."), lines: [c.t(`Travail total : ${w} × ${days} = ${w * days} journées`, `Total work: ${w} × ${days} = ${w * days} days of work`), c.t(`Avec ${w2} ouvriers : ${w * days} ÷ ${w2}`, `With ${w2} workers: ${w * days} ÷ ${w2}`), c.t(`Il faut ${fq(good)} jours`, `It takes ${fq(good)} days`)],
      bugs: [{ at: 0, lines: [c.t(`Pour un ouvrier : ${days} ÷ ${w} = ${fq(q(days, w))} jours`, `For one worker: ${days} ÷ ${w} = ${fq(q(days, w))} days`), c.t(`Pour ${w2} ouvriers : ${w2} × ${fq(q(days, w))}`, `For ${w2} workers: ${w2} × ${fq(q(days, w))}`), c.t(`Il faut ${days * w2 / w} jours`, `It takes ${days * w2 / w} days`)], why: c.t("Un ouvrier seul mettrait plus de temps, pas moins : ici on multiplie d'abord.", "One worker alone would take longer, not less time: here you multiply first.") }, { at: 1, lines: [c.t(`Avec ${w2} ouvriers : ${w * days} × ${w2}`, `With ${w2} workers: ${w * days} × ${w2}`), c.t(`Il faut ${c.n(w * days * w2)} jours`, `It takes ${c.n(w * days * w2)} days`)], why: c.t("On partage le travail entre les ouvriers : on divise.", "The work is shared between the workers: divide.") }] });
  },

  "proces-divisibilite": (r, d, c) => trial(r, d, c, (() => {
    const mk = (by: number[], then: number): Case => { const l = by.reduce((a, b) => (a * b) / gcd(a, b), 1), truth = l % then === 0, [x, y] = [by.join(" et par "), by.join(" and by ")];
      return F({ kind: "div", by, then }, truth, [`si un entier non nul est divisible par ${x}, alors il est divisible par ${then}.`, `if a non-zero whole number is divisible by ${y}, then it is divisible by ${then}.`], truth
        ? (by.length === 1 ? [`${by[0]} = ${then} × ${by[0]! / then} : tout multiple de ${by[0]} est donc un multiple de ${then}.`, `${by[0]} = ${then} × ${by[0]! / then}, so every multiple of ${by[0]} is a multiple of ${then}.`] : [`Les multiples communs de ${x} sont les multiples de ${l}, et ${l} est un multiple de ${then}.`, `The common multiples of ${y.replace(" and by ", " and ")} are the multiples of ${l}, and ${l} is a multiple of ${then}.`])
        : (by.length === 1 ? [`${by[0]} n'est pas un multiple de ${then} : ${l} lui-même est un contre-exemple.`, `${by[0]} is not a multiple of ${then}: ${l} itself is a counter-example.`] : [`${by.join(" et ")} ont un diviseur commun : leur plus petit multiple commun est ${l}, pas ${by.reduce((a, b) => a * b, 1)}.`, `${by.join(" and ")} share a factor: their lowest common multiple is ${l}, not ${by.reduce((a, b) => a * b, 1)}.`]), 1, 60); };
    if (d === 1) return r.pick([() => mk([6], 3), () => mk([3], 6), () => mk([10], 5), () => mk([5], 10), () => mk([4], 2), () => mk([2], 4), () => mk([9], 3), () => mk([3], 9), () => mk([12], 4), () => mk([4], 8)])();
    if (d === 2) return r.pick([() => mk([2, 3], 6), () => mk([4, 6], 24), () => mk([3, 5], 15), () => mk([6, 9], 54), () => mk([2, 5], 10), () => mk([4, 10], 40), () => mk([3, 4], 12), () => mk([2, 4], 8)])();
    return r.pick([() => mk([4, 6], 12), () => mk([6, 10], 60), () => mk([6, 15], 30), () => mk([8, 12], 48), () => mk([4, 9], 36), () => mk([6, 4], 8), () => mk([10, 15], 30), () => mk([9, 12], 27)])();
  })()),

  "proces-premiers": (r, d, c) => trial(r, d, c, r.pick(d === 1 ? [
    prime([1, 2], ["Un nombre impair n'est pas toujours premier : 9 = 3 × 3, 15 = 3 × 5.", "An odd number is not always prime: 9 = 3 × 3, 15 = 3 × 5."]), prime([3, 2], ["Un nombre impair n'est pas toujours premier : 9 = 3 × 3.", "An odd number is not always prime: 9 = 3 × 3."]), prime([5, 6], ["Cela marche pour 5, 11, 17, 23, 29, mais 35 = 5 × 7.", "It works for 5, 11, 17, 23, 29, but 35 = 5 × 7."]),
    multiple([2, 2], 2, true, ["2n + 2 = 2 × (n + 1) : c'est toujours un nombre pair.", "2n + 2 = 2 × (n + 1): it is always even."]), multiple([3, 6], 3, true, ["6n + 3 = 3 × (2n + 1) : toujours un multiple de 3, donc premier seulement quand n = 0.", "6n + 3 = 3 × (2n + 1): always a multiple of 3, so it is prime only when n = 0."]), multiple([1, 3], 2, false, ["3n + 1 est pair seulement quand n est impair.", "3n + 1 is even only when n is odd."]),
  ] : d === 2 ? [
    prime([5, 1, 1], ["Cela marche jusqu'à n = 3, puis 4² + 4 + 5 = 25 = 5 × 5.", "It works up to n = 3, then 4² + 4 + 5 = 25 = 5 × 5."]), prime([11, 1, 1], ["Cela marche jusqu'à n = 9, puis 10² + 10 + 11 = 121 = 11 × 11.", "It works up to n = 9, then 10² + 10 + 11 = 121 = 11 × 11."]), prime([3, 0, 1], ["Dès que n est impair, n² + 3 est pair : 1 + 3 = 4.", "As soon as n is odd, n² + 3 is even: 1 + 3 = 4."]),
    multiple([0, 1, 1], 2, true, ["n² + n = n(n + 1) : l'un des deux nombres qui se suivent est pair.", "n² + n = n(n + 1): one of two consecutive numbers is even."]), multiple([1, 1, 1], 3, false, ["Cela marche pour n = 1, pas pour n = 2 : 4 + 2 + 1 = 7.", "It works for n = 1 but not for n = 2: 4 + 2 + 1 = 7."]), multiple([1, 1, 1], 2, false, ["n² + n est toujours pair, donc n² + n + 1 est toujours impair.", "n² + n is always even, so n² + n + 1 is always odd."]),
  ] : [
    prime([17, 1, 1], ["Cela marche jusqu'à n = 15, puis pour n = 16 : 16 × 17 + 17 = 17 × 17.", "It works up to n = 15, then for n = 16: 16 × 17 + 17 = 17 × 17."]), prime([41, 1, 1], ["Le polynôme d'Euler donne 40 nombres premiers de suite, puis pour n = 40 : 40 × 41 + 41 = 41 × 41.", "Euler's polynomial gives 40 primes in a row, then for n = 40: 40 × 41 + 41 = 41 × 41."], 50), prime([7, 0, 0, 1], ["Dès que n est impair, n³ + 7 est pair : 1 + 7 = 8.", "As soon as n is odd, n³ + 7 is even: 1 + 7 = 8."]),
    multiple([0, -1, 0, 1], 6, true, ["n³ − n = (n − 1)n(n + 1) : parmi trois nombres qui se suivent, un est multiple de 3 et au moins un est pair.", "n³ − n = (n − 1)n(n + 1): among three consecutive numbers one is a multiple of 3 and at least one is even."]), multiple([0, -1, 0, 1], 12, false, ["n³ − n est toujours un multiple de 6, mais pour n = 2 on trouve 6.", "n³ − n is always a multiple of 6, but for n = 2 it is 6."]), multiple([0, 5, 0, 1], 6, true, ["n³ + 5n = (n³ − n) + 6n : deux multiples de 6.", "n³ + 5n = (n³ − n) + 6n: two multiples of 6."]),
  ])),

  "proces-carres": (r, d, c) => trial(r, d, c, (() => {
    const P = (l: number[], rel: "=" | "<" | "≤" | ">" | "≥", rr: number[], truth: boolean, why: readonly [string, string]) => F({ kind: "poly", l, r: rr, rel }, truth, [`pour tout entier relatif x, ${poly(l)} ${rel} ${poly(rr)}.`, `for every whole number x (positive, zero or negative), ${poly(l)} ${rel} ${poly(rr)}.`], why);
    return r.pick(d === 1 ? [
      P([0, 2], ">", [0, 1], false, ["Le double d'un nombre négatif est plus petit que lui : 2 × (−3) = −6.", "Twice a negative number is smaller than the number: 2 × (−3) = −6."]), P([1, 1], ">", [0, 1], true, ["Ajouter 1 donne toujours un nombre plus grand.", "Adding 1 always gives a larger number."]), P([0, 0, 1], ">", [0], false, ["Un carré n'est jamais négatif, mais il peut être nul : 0² = 0.", "A square is never negative, but it can be zero: 0² = 0."]),
      P([0, 0, 1], "≥", [0], true, ["Un nombre multiplié par lui-même donne un résultat positif ou nul, car les deux facteurs ont le même signe.", "A number times itself is never negative, because both factors have the same sign."]), P([0, 3], "≥", [0, 2], false, ["Pour x négatif, 3x est plus petit que 2x : −3 < −2.", "For a negative x, 3x is smaller than 2x: −3 < −2."]), P([0, -1], "<", [0], false, ["−x n'est pas toujours négatif : si x = −2, alors −x = 2.", "−x is not always negative: if x = −2, then −x = 2."]),
    ] : d === 2 ? [
      P([0, 0, 1], ">", [0, 1], false, ["Pour 0 et pour 1, x² est égal à x.", "For 0 and for 1, x² equals x."]), P([0, 0, 1], "≥", [0, 1], true, ["x² − x = x(x − 1) est un produit de deux entiers qui se suivent : jamais négatif.", "x² − x = x(x − 1) is a product of two consecutive whole numbers: never negative."]), P([0, 0, 1], "≥", [0, 2], false, ["Pour x = 1 : 1 est plus petit que 2.", "For x = 1: 1 is less than 2."]),
      P([0, 0, 0, 1], "≥", [0, 0, 1], false, ["Pour x négatif, x³ est négatif alors que x² est positif.", "For a negative x, x³ is negative while x² is positive."]), P([1, 0, 1], ">", [0, 1], true, ["x² + 1 dépasse x², qui est déjà au moins égal à x pour un entier.", "x² + 1 is more than x², which is already at least x for a whole number."]), P([0, 0, 4], "=", [0, 0, 2], false, ["(2x)² = 4x², et non 2x² : ces deux expressions ne sont égales que pour x = 0.", "(2x)² = 4x², not 2x²: these two expressions are equal only for x = 0."]),
    ] : [
      P([1, 0, 1], "≥", [0, 2], true, ["x² + 1 − 2x = (x − 1)², un carré, donc jamais négatif.", "x² + 1 − 2x = (x − 1)², a square, so never negative."]), P([4, 0, 1], "≥", [0, 4], true, ["x² + 4 − 4x = (x − 2)², jamais négatif.", "x² + 4 − 4x = (x − 2)², never negative."]), P([5, 0, 1], "≥", [0, 6], false, ["x² − 6x + 5 = (x − 1)(x − 5) est négatif entre 1 et 5.", "x² − 6x + 5 = (x − 1)(x − 5) is negative between 1 and 5."]),
      P([0, 0, 0, 1], "≥", [0, 1], false, ["Pour x = −2 : x³ = −8, plus petit que −2.", "For x = −2: x³ = −8, less than −2."]), P([0, 0, 0, 0, 1], "≥", [0, 0, 1], true, ["x⁴ − x² = x²(x² − 1) : pour un entier, x² vaut 0 ou au moins 1.", "x⁴ − x² = x²(x² − 1): for a whole number, x² is 0 or at least 1."]), P([6, 0, 1], ">", [0, 5], false, ["x² − 5x + 6 = (x − 2)(x − 3) s'annule en 2 et en 3.", "x² − 5x + 6 = (x − 2)(x − 3) is zero at 2 and at 3."]),
    ]);
  })()),

  "proces-identites": (r, d, c) => trial(r, d, c, (() => {
    const a = r.int(2, 7), k = r.int(2, 6), say = (L: string, R: string) => [`pour tout nombre x, ${L} = ${R}.`, `for every number x, ${L} = ${R}.`] as const, E = (l: number[], rr: number[], L: string, truth: boolean, why: readonly [string, string]) => F({ kind: "poly", l, r: rr, rel: "=" }, truth, say(L, poly(rr)), why);
    const dbl = (s: string): readonly [string, string] => [`Il manque le double produit : ${s}.`, `The middle term is missing: ${s}.`];
    if (d === 1) return r.pick([() => E([k * a, k], [a, k], `${k}(x + ${a})`, false, [`${k} multiplie les deux termes : ${k}(x + ${a}) = ${k}x + ${k * a}.`, `${k} multiplies both terms: ${k}(x + ${a}) = ${k}x + ${k * a}.`]), () => E([k * a, k], [k * a, k], `${k}(x + ${a})`, true, [`${k} × x + ${k} × ${a} : la distributivité marche pour tous les nombres.`, `${k} × x + ${k} × ${a}: this works for every number.`]), () => E([-a, -1], [a, -1], `−(x + ${a})`, false, [`Le − change les deux signes : −x − ${a}.`, `The minus changes both signs: −x − ${a}.`]), () => E([0, k + 1], [0, k], `${k}x + x`, false, [`x, c'est une fois x : ${k}x + x = ${k + 1}x.`, `x is one lot of x: ${k}x + x = ${k + 1}x.`])])();
    if (d === 2) return r.pick([() => E([a * a, 2 * a, 1], [a * a, 0, 1], `(x + ${a})²`, false, dbl(`(x + ${a})² = x² + ${2 * a}x + ${a * a}`)), () => E([a * a, 2 * a, 1], [a * a, 2 * a, 1], `(x + ${a})²`, true, [`x² + 2 × ${a} × x + ${a}² : c'est l'identité remarquable (a + b)².`, `x² + 2 × ${a} × x + ${a}²: this is the identity for (a + b)².`]), () => E([-a * a, 0, 1], [-a * a, 0, 1], `(x + ${a})(x − ${a})`, true, [`Les termes en x se compensent : − ${a}x + ${a}x = 0.`, `The x terms cancel: − ${a}x + ${a}x = 0.`]), () => E([a * a, -2 * a, 1], [-a * a, 0, 1], `(x − ${a})²`, false, dbl(`(x − ${a})² = x² − ${2 * a}x + ${a * a}`))])();
    return r.pick([() => E([a * a, 2 * a * k, k * k], [a * a, 2 * a * k, k], `(${k}x + ${a})²`, false, [`(${k}x)² = ${k * k}x², et non ${k}x².`, `(${k}x)² = ${k * k}x², not ${k}x².`]), () => E([a * a, -2 * a * k, k * k], [a * a, -2 * a * k, k * k], `(${k}x − ${a})²`, true, [`(a − b)² = a² − 2ab + b², avec a = ${k}x et b = ${a}.`, `(a − b)² = a² − 2ab + b², with a = ${k}x and b = ${a}.`]), () => E([2 * a + 1, 2], [2 * a + 1, 2], `(x + ${a + 1}) + (x + ${a})`, true, [`On regroupe : x + x et ${a + 1} + ${a}.`, `Collect the terms: x + x and ${a + 1} + ${a}.`]), () => E([-a * a, 0, k * k], [-a * a, 0, k], `(${k}x + ${a})(${k}x − ${a})`, false, [`(${k}x)² = ${k * k}x² : le ${k} est au carré aussi.`, `(${k}x)² = ${k * k}x²: the ${k} is squared too.`])])();
  })()),

  "proces-racines": (r, d, c) => trial(r, d, c, pairCase(r.pick(d === 1 ? ["square-sum", "square-product"] as const : d === 2 ? ["sqrt-sum", "square-product", "square-sum"] as const : ["sqrt-sum", "square-order", "square-product"] as const))),
  "proces-ordre": (r, d, c) => trial(r, d, c, pairCase(r.pick(d === 1 ? ["square-order", "square-product"] as const : d === 2 ? ["square-order", "inverse-order", "abs-product"] as const : ["inverse-order", "abs-sum", "square-product", "abs-product"] as const))),
  "proces-absolue": (r, d, c) => trial(r, d, c, pairCase(r.pick(d === 1 ? ["abs-sum", "abs-product"] as const : d === 2 ? ["abs-sum", "square-order", "abs-product"] as const : ["abs-sum", "abs-product", "inverse-order"] as const))),
} satisfies Record<string, Try>;
export type JugeName = keyof typeof drafts;
const again = (f: Try): Gen => (r, d, c) => { for (let i = 0; i < 2000; i++) { const b = f(r, d, c); if (b) return b; } throw new Error("tirage impossible"); };
export const juge = Object.fromEntries(Object.entries(drafts).map(([k, f]) => [k, again(f)])) as Record<JugeName, Gen>;

export const JUGE_BASE = {
  "copie-equation": "equation-1", "copie-developper": "developper", "copie-fractions": "fraction-calcul", "copie-relatifs": "relatifs", "copie-pythagore": "pythagore", "copie-inequation": "inequation", "copie-trinome": "signe-trinome",
  "copie-derivee": "derivee-composee", "copie-ln": "ln-exp-equation", "copie-evolutions": "evolutions", "copie-suite": "suite-somme", "copie-complexe": "complexe-calcul", "copie-puissances": "puissances", "copie-proportion": "proportion",
  "proces-divisibilite": "divisibilite", "proces-premiers": "premiers", "proces-carres": "puissances", "proces-identites": "developper", "proces-racines": "radicaux", "proces-ordre": "reels-ranger", "proces-absolue": "valeur-absolue",
} as const satisfies Record<JugeName, BaseName>;
