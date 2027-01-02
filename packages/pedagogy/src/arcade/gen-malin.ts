/**
 * Calcul malin : des astuces de calcul propres à chaque leçon. Chaque variante
 * se rattache à une compétence du programme (MALIN_BASE) : une classe ne la
 * joue que si elle travaille cette compétence. Chaque niveau tire parmi
 * plusieurs formes de question, pour qu'une partie ne ressemble pas à la
 * précédente. La correction montre l'astuce, pas seulement le résultat.
 *
 * `check` : la même valeur écrite autrement, en anglais, que le test évalue
 * sans le moteur (tests/malin.test.ts).
 */
import { type Ctx, type Gen, type Q, type Rng, formatQ, num, q, z } from "./core";
import type { BaseName } from "./registry";

/** [question affichée, valeur, astuce, étapes, contrôle en anglais]. */
export type Trick = [text: string, value: number | Q, trick: string, steps: string[], check: string];
type T = (r: Rng, c: Ctx) => Trick;
type Topic = { base: BaseName; levels: Record<1 | 2 | 3, readonly T[]> };

const P = (x: number) => (x < 0 ? `(${z(x)})` : String(x));
const SUP: Record<string, string> = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };
const sup = (n: number) => [...String(n)].map((d) => SUP[d] ?? d).join("");
const fq = (x: Q) => formatQ(x);
/** « + 3 », « − 3 » collé derrière un terme. */
const sg = (v: number) => (v === 0 ? "" : ` ${v < 0 ? "−" : "+"} ${Math.abs(v)}`);
const pct = (c: Ctx, p: number | string, n: number | string) => c.t(`${p} % de ${n}`, `${p}% of ${n}`);

export const TOPICS = {
  "malin-fractions": { base: "fraction-calcul", levels: {
    1: [
      (r, c) => { const n = r.int(5, 15), a = r.int(1, n - 2), b = r.int(1, n - 1 - a); return [`${a}/${n} + ${b}/${n}`, q(a + b, n), c.t("Même dénominateur : on ajoute les numérateurs, le dénominateur ne bouge pas.", "Same denominator: add the numerators, the denominator stays."), [`(${a} + ${b})/${n} = ${fq(q(a + b, n))}`], `(${a} + ${b})/${n}`]; },
      (r, c) => { const a = r.int(1, 6), b = a + r.int(1, 6), k = r.int(2, 9); return [`${k * a}/${k * b}`, q(a, b), c.t(`Divise le haut et le bas par ${k}.`, `Divide the top and the bottom by ${k}.`), [`${k * a}/${k * b} = ${fq(q(a, b))}`], `${a}/${b}`]; },
      (r, c) => { const m = r.int(2, 9); return [`1/${m} + 1/${2 * m}`, q(3, 2 * m), c.t(`Écris 1/${m} = 2/${2 * m}.`, `Write 1/${m} = 2/${2 * m}.`), [`2/${2 * m} + 1/${2 * m} = ${fq(q(3, 2 * m))}`], `1/${m} + 1/${2 * m}`]; },
      (r, c) => { const b = r.int(3, 9), a = r.int(1, b - 1); return [`1 − ${a}/${b}`, q(b - a, b), c.t(`1 = ${b}/${b} : il reste ${b - a} parts.`, `1 = ${b}/${b}: ${b - a} parts are left.`), [`${b}/${b} − ${a}/${b} = ${fq(q(b - a, b))}`], `(${b} − ${a})/${b}`]; },
    ],
    2: [
      (r, c) => { const a = r.int(1, 9), b = r.int(2, 9), e = r.int(2, 9); return [`${a}/${b} × ${b}/${e}`, q(a, e), c.t(`Le ${b} du haut et le ${b} du bas se simplifient avant de calculer.`, `The ${b} on top and the ${b} below cancel before you multiply.`), [`${a}/${e}`], `${a}/${e}`]; },
      (r, c) => { const a = r.int(1, 9), b = r.int(2, 9), e = r.int(2, 9); return [`${a}/${b} ÷ ${a}/${e}`, q(e, b), c.t("Diviser par une fraction, c'est multiplier par son inverse ; ici les a se simplifient.", "Dividing by a fraction means multiplying by its reciprocal; here the numerators cancel."), [`${a}/${b} × ${e}/${a} = ${fq(q(e, b))}`], `${e}/${b}`]; },
      (r, c) => { const b = r.pick([3, 4, 5, 6, 8]), a = r.int(1, b - 1), n = b * r.int(2, 12); return [c.t(`${a}/${b} de ${n}`, `${a}/${b} of ${n}`), (a * n) / b, c.t(`Divise d'abord par ${b}, puis multiplie par ${a}.`, `Divide by ${b} first, then multiply by ${a}.`), [`${n} ÷ ${b} = ${n / b}`, `${n / b} × ${a} = ${(a * n) / b}`], `${n} ÷ ${b} × ${a}`]; },
      (r, c) => { const b = r.int(2, 7); return [`${b}/${b + 1} + 1/${b + 1}`, 1, c.t("Les deux parts complètent l'unité.", "The two parts make one whole."), [`${b + 1}/${b + 1} = 1`], `${b}/${b + 1} + 1/${b + 1}`]; },
    ],
    3: [
      (r, c) => { const b = r.int(2, 9), a = r.int(1, 2 * b - 1), e = r.int(1, 2 * b - 1); return [`${a}/${b} − ${e}/${2 * b}`, q(2 * a - e, 2 * b), c.t(`Un seul dénominateur à changer : ${a}/${b} = ${2 * a}/${2 * b}.`, `Only one denominator changes: ${a}/${b} = ${2 * a}/${2 * b}.`), [`${2 * a}/${2 * b} − ${e}/${2 * b} = ${fq(q(2 * a - e, 2 * b))}`], `${a}/${b} − ${e}/${2 * b}`]; },
      (r, c) => { const a = r.int(1, 5), b = a + r.int(1, 5); return [`(${a}/${b})²`, q(a * a, b * b), c.t("Le carré d'une fraction : carré du haut sur carré du bas.", "Square of a fraction: square the top and the bottom."), [`${a * a}/${b * b}`], `${a * a}/${b * b}`]; },
      (r, c) => { const [a, b, e, g] = [r.int(1, 9), r.int(2, 9), r.int(2, 9), r.int(2, 9)]; return [`${a}/${b} × ${b}/${e} × ${e}/${g}`, q(a, g), c.t("Les facteurs du milieu s'annulent en chaîne : il reste le premier numérateur et le dernier dénominateur.", "The middle factors cancel in a chain: only the first numerator and the last denominator are left."), [`${a}/${g}`], `${a}/${g}`]; },
      (r, c) => { const n = r.int(2, 9); return [`1/${n} − 1/${n + 1}`, q(1, n * (n + 1)), c.t("1/n − 1/(n + 1) = 1/(n(n + 1)) : c'est l'astuce des sommes télescopiques.", "1/n − 1/(n + 1) = 1/(n(n + 1)): the trick behind telescoping sums."), [`(${n + 1} − ${n})/${n * (n + 1)} = 1/${n * (n + 1)}`], `1/(${n} × ${n + 1})`]; },
    ],
  } },

  "malin-pourcentages": { base: "pourcentage", levels: {
    1: [
      (r, c) => { const n = 10 * r.int(2, 90); return [pct(c, 10, c.n(n)), n / 10, c.t("10 %, c'est diviser par 10.", "10% means divide by 10."), [`${c.n(n)} ÷ 10 = ${n / 10}`], `${n} ÷ 10`]; },
      (r, c) => { const n = 2 * r.int(10, 400); return [pct(c, 50, c.n(n)), n / 2, c.t("50 %, c'est la moitié.", "50% is half."), [`${c.n(n)} ÷ 2 = ${n / 2}`], `${n} ÷ 2`]; },
      (r, c) => { const n = 4 * r.int(5, 200); return [pct(c, 25, c.n(n)), n / 4, c.t("25 %, c'est le quart : la moitié de la moitié.", "25% is a quarter: half of half."), [`${c.n(n)} ÷ 2 = ${n / 2}`, `${n / 2} ÷ 2 = ${n / 4}`], `${n} ÷ 4`]; },
      (r, c) => { const n = 100 * r.int(2, 90); return [pct(c, 1, c.n(n)), n / 100, c.t("1 %, c'est diviser par 100.", "1% means divide by 100."), [`${c.n(n)} ÷ 100 = ${n / 100}`], `${n} ÷ 100`]; },
    ],
    2: [
      (r, c) => { const n = 20 * r.int(2, 90); return [pct(c, 5, c.n(n)), n / 20, c.t("5 %, c'est la moitié de 10 %.", "5% is half of 10%."), [`10 % = ${n / 10}`, `5 % = ${n / 20}`], `${n} ÷ 20`]; },
      (r, c) => { const n = 10 * r.int(2, 90); return [pct(c, 20, c.n(n)), n / 5, c.t("20 %, c'est deux fois 10 %, ou un cinquième.", "20% is twice 10%, or a fifth."), [`10 % = ${n / 10}`, `20 % = ${n / 5}`], `${n} ÷ 5`]; },
      (r, c) => { const n = 20 * r.int(2, 60); return [pct(c, 15, c.n(n)), (15 * n) / 100, c.t("15 % = 10 % + 5 %.", "15% = 10% + 5%."), [`10 % = ${n / 10}`, `5 % = ${n / 20}`, `${n / 10} + ${n / 20} = ${(15 * n) / 100}`], `${n} × 15 ÷ 100`]; },
      (r, c) => { const n = 4 * r.int(5, 100); return [pct(c, 75, c.n(n)), (3 * n) / 4, c.t("75 %, c'est trois quarts : un quart, fois trois.", "75% is three quarters: a quarter, times three."), [`${c.n(n)} ÷ 4 = ${n / 4}`, `${n / 4} × 3 = ${(3 * n) / 4}`], `${n} × 3 ÷ 4`]; },
    ],
    3: [
      (r, c) => { const [p, n] = r.pick([[8, 50], [16, 25], [12, 50], [4, 75], [32, 25], [18, 50], [44, 25]] as const); return [pct(c, p, n), (p * n) / 100, c.t(`a % de b = b % de a : ${n} % de ${p} est plus simple.`, `a% of b = b% of a: ${n}% of ${p} is easier.`), [c.t(`${n} % de ${p} = ${(p * n) / 100}`, `${n}% of ${p} = ${(p * n) / 100}`)], `${p} × ${n} ÷ 100`]; },
      (r, c) => { const p = r.pick([10, 20, 25, 50]), v = r.int(2, 40) * (100 / p > 4 ? 1 : 2), n = (v * 100) / p; return [c.t(`${v} représente ${p} % de quel nombre ?`, `${v} is ${p}% of which number?`), n, c.t(`${p} % est ${100 / p} fois plus petit que 100 % : multiplie par ${100 / p}.`, `${p}% is ${100 / p} times smaller than 100%: multiply by ${100 / p}.`), [`${v} × ${100 / p} = ${n}`], `${v} ÷ ${p} × 100`]; },
      (r, c) => { const n = 100 * r.int(2, 50), t = r.pick([10, 20, 50]), v = q(n * (100 + t) * (100 - t), 10000); return [c.t(`${c.n(n)} augmenté de ${t} %, puis diminué de ${t} %`, `${c.n(n)} increased by ${t}%, then decreased by ${t}%`), v, c.t(`On ne revient pas au départ : × ${(100 + t) / 100} puis × ${(100 - t) / 100}.`, `You do not get back to the start: × ${(100 + t) / 100} then × ${(100 - t) / 100}.`), [`${c.n(n)} × ${c.dec(q(100 + t, 100))} × ${c.dec(q(100 - t, 100))} = ${c.dec(v)}`], `${n} × ${(100 + t) / 100} × ${(100 - t) / 100}`]; },
    ],
  } },

  "malin-evolutions": { base: "evolutions", levels: {
    1: [
      (r, c) => { const t = r.int(1, 19) * 5; return [c.t(`Coefficient multiplicateur d'une baisse de ${t} %`, `Multiplier for a decrease of ${t}%`), q(100 - t, 100), c.t(`Baisser de ${t} %, c'est garder ${100 - t} %.`, `Decreasing by ${t}% keeps ${100 - t}%.`), [`1 − ${c.dec(q(t, 100))} = ${c.dec(q(100 - t, 100))}`], `1 − ${t}/100`]; },
      (r, c) => { const t = r.int(1, 40) * 5; return [c.t(`Coefficient multiplicateur d'une hausse de ${t} %`, `Multiplier for an increase of ${t}%`), q(100 + t, 100), c.t(`Augmenter de ${t} %, c'est passer à ${100 + t} %.`, `Increasing by ${t}% takes you to ${100 + t}%.`), [`1 + ${c.dec(q(t, 100))} = ${c.dec(q(100 + t, 100))}`], `1 + ${t}/100`]; },
      (r, c) => { const k = r.pick([110, 120, 125, 150, 80, 75, 90, 95]); return [c.t(`Le coefficient vaut ${c.dec(q(k, 100))}. Évolution en % (négatif si baisse) ?`, `The multiplier is ${c.dec(q(k, 100))}. Change as a % (negative for a decrease)?`), k - 100, c.t("Retire 1 et lis en pourcentage.", "Take away 1 and read it as a percentage."), [`${c.dec(q(k, 100))} − 1 = ${c.dec(q(k - 100, 100))}`], `(${k / 100} − 1) × 100`]; },
    ],
    2: [
      (r, c) => { const t = r.pick([10, 20, 30, 50]); return [c.t(`Hausse de ${t} %, puis baisse de ${t} % : évolution globale en % ?`, `Up ${t}%, then down ${t}%: overall change as a %?`), -(t * t) / 100, c.t("Multiplie les coefficients : on perd toujours un peu.", "Multiply the multipliers: you always lose a little."), [`${c.dec(q(100 + t, 100))} × ${c.dec(q(100 - t, 100))} = ${c.dec(q((100 + t) * (100 - t), 10000))}`], `((1 + ${t}/100)(1 − ${t}/100) − 1) × 100`]; },
      (r, c) => { const t = r.pick([10, 20, 50, 100]); return [c.t(`Deux hausses successives de ${t} % : évolution globale en % ?`, `Two increases of ${t}% in a row: overall change as a %?`), 2 * t + (t * t) / 100, c.t("Les hausses ne s'additionnent pas : multiplie les coefficients.", "Increases do not add: multiply the multipliers."), [`${c.dec(q(100 + t, 100))}² = ${c.dec(q((100 + t) ** 2, 10000))}`], `((1 + ${t}/100)² − 1) × 100`]; },
      (r, c) => { const n = 100 * r.int(2, 90), t = r.pick([5, 10, 20, 25]); return [c.t(`Prix de ${c.n(n)} FCFA après une hausse de ${t} %`, `Price of ${c.n(n)} FCFA after a ${t}% increase`), (n * (100 + t)) / 100, c.t(`Calcule ${t} % puis ajoute-le.`, `Work out ${t}% then add it.`), [`${t} % = ${(n * t) / 100}`, `${c.n(n)} + ${(n * t) / 100} = ${c.n((n * (100 + t)) / 100)}`], `${n} × (1 + ${t}/100)`]; },
    ],
    3: [
      (r, c) => { const [t, back] = r.pick([[25, -20], [100, -50], [-20, 25], [-50, 100], [50, q(-100, 3)]] as const); const v = typeof back === "number" ? back : back; return [c.t(`Après une évolution de ${t > 0 ? "+" : ""}${t} %, quelle évolution ramène au départ (en %) ?`, `After a change of ${t > 0 ? "+" : ""}${t}%, which change brings it back (as a %)?`), v, c.t("Le coefficient réciproque est l'inverse : 1/k.", "The reverse multiplier is the reciprocal: 1/k."), [`1 ÷ ${c.dec(q(100 + t, 100))} = ${typeof v === "number" ? c.dec(q(100 + v, 100)) : fq(v.add(q(100)).div(q(100)))}`], `(1/(1 + ${t}/100) − 1) × 100`]; },
      (r, c) => { const t = r.pick([10, 20, 50]), n = r.int(2, 3); return [c.t(`${n} baisses successives de ${t} % : coefficient global ?`, `${n} decreases of ${t}% in a row: overall multiplier?`), q((100 - t) ** n, 100 ** n), c.t("Un coefficient par baisse, et on les multiplie.", "One multiplier per decrease, multiplied together."), [`${c.dec(q(100 - t, 100))}${sup(n)} = ${c.dec(q((100 - t) ** n, 100 ** n))}`], `(1 − ${t}/100)^${n}`]; },
    ],
  } },

  "malin-puissances": { base: "puissances", levels: {
    1: [
      (r, c) => { const n = r.int(3, 10); return [`2${sup(n)}`, 2 ** n, c.t("Double à chaque étape : 2, 4, 8, 16, 32, 64, 128, 256, 512, 1 024.", "Double at each step: 2, 4, 8, 16, 32, 64, 128, 256, 512, 1,024."), [`2${sup(n)} = ${c.n(2 ** n)}`], `2^${n}`]; },
      (r, c) => { const a = r.int(2, 99); return [`${a}⁰`, 1, c.t("Tout nombre non nul à la puissance 0 vaut 1.", "Any non-zero number to the power 0 is 1."), [`${a}⁰ = 1`], `1`]; },
      (r, c) => { const n = r.int(2, 9); return [`(−1)${sup(n)}`, n % 2 ? -1 : 1, c.t("Exposant pair : 1. Exposant impair : −1.", "Even power: 1. Odd power: −1."), [c.t(n % 2 ? `${n} est impair` : `${n} est pair`, n % 2 ? `${n} is odd` : `${n} is even`)], `(-1)^${n}`]; },
      (r, c) => { const n = r.int(2, 6); return [`10${sup(n)}`, 10 ** n, c.t(`10 puissance n : un 1 suivi de n zéros.`, "10 to the power n: a 1 followed by n zeros."), [c.n(10 ** n)], `10^${n}`]; },
    ],
    2: [
      (r, c) => { const n = r.int(2, 5); return [`5${sup(n)} × 2${sup(n)}`, 10 ** n, c.t("Même exposant : multiplie d'abord les bases, 5 × 2 = 10.", "Same power: multiply the bases first, 5 × 2 = 10."), [`(5 × 2)${sup(n)} = 10${sup(n)} = ${c.n(10 ** n)}`], `10^${n}`]; },
      (r, c) => { const a = r.int(2, 5), m = r.int(4, 9), n = r.int(1, m - 2); return [`${a}${sup(m)} ÷ ${a}${sup(n)}`, a ** (m - n), c.t("Même base : on soustrait les exposants.", "Same base: subtract the powers."), [`${a}${sup(m - n)} = ${a ** (m - n)}`], `${a}^${m - n}`]; },
      (r, c) => { const n = r.int(2, 4); return [`25${sup(n)} × 4${sup(n)}`, 100 ** n, c.t("25 × 4 = 100 : regroupe-les.", "25 × 4 = 100: pair them up."), [`100${sup(n)} = ${c.n(100 ** n)}`], `100^${n}`]; },
      (r, c) => { const a = r.int(2, 3), m = r.int(1, 3), n = r.int(1, 3); return [`${a}${sup(m)} × ${a}${sup(n)}`, a ** (m + n), c.t("Même base : on ajoute les exposants.", "Same base: add the powers."), [`${a}${sup(m + n)} = ${a ** (m + n)}`], `${a}^${m + n}`]; },
    ],
    3: [
      (r, c) => { const n = r.int(2, 9); return [`2${sup(n)} + 2${sup(n)}`, 2 ** (n + 1), c.t("Deux fois 2ⁿ, c'est 2ⁿ⁺¹.", "Twice 2ⁿ is 2ⁿ⁺¹."), [`2 × 2${sup(n)} = 2${sup(n + 1)} = ${c.n(2 ** (n + 1))}`], `2^${n + 1}`]; },
      (r, c) => { const a = r.int(2, 3), m = r.int(2, 3), n = r.int(2, 3); return [`(${a}${sup(m)})${sup(n)}`, a ** (m * n), c.t("Puissance de puissance : on multiplie les exposants.", "Power of a power: multiply the powers."), [`${a}${sup(m * n)} = ${c.n(a ** (m * n))}`], `${a}^${m * n}`]; },
      (r, c) => { const n = r.int(2, 6); return [`2${sup(n)} × 5${sup(n + 1)}`, 5 * 10 ** n, c.t("Fais des paires 2 × 5 = 10, il reste un 5.", "Make pairs 2 × 5 = 10; one 5 is left over."), [`10${sup(n)} × 5 = ${c.n(5 * 10 ** n)}`], `5 × 10^${n}`]; },
      (r, c) => { const a = r.pick([2, 3, 5]), n = r.int(2, 4); return [`${a}${sup(-n)}`, q(1, a ** n), c.t("Exposant négatif : c'est l'inverse.", "A negative power is the reciprocal."), [`1/${a}${sup(n)} = 1/${a ** n}`], `1/${a}^${n}`]; },
    ],
  } },

  "malin-identites": { base: "developper", levels: {
    1: [
      (r, c) => { const t = r.int(2, 9); return [`${10 * t + 1}²`, (10 * t + 1) ** 2, c.t(`(${10 * t} + 1)² = ${10 * t}² + 2 × ${10 * t} + 1.`, `(${10 * t} + 1)² = ${10 * t}² + 2 × ${10 * t} + 1.`), [`${(10 * t) ** 2} + ${20 * t} + 1 = ${c.n((10 * t + 1) ** 2)}`], `${(10 * t) ** 2} + ${20 * t} + 1`]; },
      (r, c) => { const m = 10 * r.int(2, 9); return [`${m - 1} × ${m + 1}`, m * m - 1, c.t("(a − 1)(a + 1) = a² − 1.", "(a − 1)(a + 1) = a² − 1."), [`${m}² − 1 = ${c.n(m * m - 1)}`], `${m}^2 − 1`]; },
      (r, c) => { const t = r.int(2, 9); return [`${10 * t - 1}²`, (10 * t - 1) ** 2, c.t(`(${10 * t} − 1)² = ${10 * t}² − 2 × ${10 * t} + 1.`, `(${10 * t} − 1)² = ${10 * t}² − 2 × ${10 * t} + 1.`), [`${(10 * t) ** 2} − ${20 * t} + 1 = ${c.n((10 * t - 1) ** 2)}`], `${(10 * t) ** 2} − ${20 * t} + 1`]; },
    ],
    2: [
      (r, c) => { const k = r.int(1, 3), a = 100 - k; return [`${a}²`, a * a, c.t(`(100 − ${k})² = 10 000 − ${200 * k} + ${k * k}.`, `(100 − ${k})² = 10,000 − ${200 * k} + ${k * k}.`), [c.n(a * a)], `10000 − ${200 * k} + ${k * k}`]; },
      (r, c) => { const k = r.int(1, 3), a = 100 + k; return [`${a}²`, a * a, c.t(`(100 + ${k})² = 10 000 + ${200 * k} + ${k * k}.`, `(100 + ${k})² = 10,000 + ${200 * k} + ${k * k}.`), [c.n(a * a)], `10000 + ${200 * k} + ${k * k}`]; },
      (r, c) => { const m = 10 * r.int(3, 9), k = r.int(1, 4); return [`${m - k} × ${m + k}`, m * m - k * k, c.t("(a − b)(a + b) = a² − b² : cherche le nombre du milieu.", "(a − b)(a + b) = a² − b²: find the number in the middle."), [`${m}² − ${k}² = ${c.n(m * m - k * k)}`], `${m}^2 − ${k}^2`]; },
      (r, c) => { const t = r.int(1, 9), a = 10 * t + 5; return [`${a}²`, a * a, c.t("Finit par 5 : dizaine × (dizaine + 1), puis 25.", "Ends in 5: tens × (tens + 1), then 25."), [`${t} × ${t + 1} = ${t * (t + 1)}`, c.n(a * a)], `${t * (t + 1)} × 100 + 25`]; },
    ],
    3: [
      (r, c) => { const k = r.int(1, 5); return [`${1000 - k} × ${1000 + k}`, 1e6 - k * k, c.t("a² − b², avec a = 1 000.", "a² − b², with a = 1,000."), [`${c.n(1e6)} − ${k * k} = ${c.n(1e6 - k * k)}`], `1000^2 − ${k}^2`]; },
      (r, c) => { const a = r.int(30, 89), b = r.int(11, a - 5); return [`${a}² − ${b}²`, a * a - b * b, c.t("a² − b² = (a − b)(a + b).", "a² − b² = (a − b)(a + b)."), [`(${a} − ${b})(${a} + ${b}) = ${a - b} × ${a + b} = ${c.n(a * a - b * b)}`], `(${a} − ${b})(${a} + ${b})`]; },
      (r, c) => { const a = r.int(11, 49); return [`${a}² − ${a - 1}²`, 2 * a - 1, c.t("Deux carrés voisins : leur écart est la somme des deux nombres.", "Two neighbouring squares: their gap is the sum of the two numbers."), [`${a} + ${a - 1} = ${2 * a - 1}`], `${a} + ${a - 1}`]; },
    ],
  } },

  "malin-racines": { base: "radicaux", levels: {
    1: [
      (r, c) => { const k = r.int(2, 20); return [`√${k * k}`, k, c.t("Récite les carrés parfaits : 1, 4, 9, 16, 25, 36, 49, 64, 81, 100…", "Recite the perfect squares: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100…"), [`${k}² = ${k * k}`], `${k}`]; },
      (r, c) => { const a = r.int(2, 30); return [`√${a} × √${a}`, a, c.t("√a × √a = a.", "√a × √a = a."), [`${a}`], `${a}`]; },
      (r, c) => { const a = r.int(2, 9), b = r.int(2, 9); return [`√(${a * a} × ${b * b})`, a * b, c.t("La racine d'un produit est le produit des racines.", "The root of a product is the product of the roots."), [`√${a * a} × √${b * b} = ${a} × ${b} = ${a * b}`], `${a} × ${b}`]; },
    ],
    2: [
      (r, c) => { const m = r.pick([2, 3, 5, 6, 7]), k = r.int(2, 9); return [c.t(`√${k * k * m} = k√${m}. Combien vaut k ?`, `√${k * k * m} = k√${m}. What is k?`), k, c.t(`Cherche le plus grand carré qui divise ${k * k * m} : ${k * k}.`, `Find the largest square that divides ${k * k * m}: ${k * k}.`), [`√${k * k * m} = √${k * k} × √${m} = ${k}√${m}`], `√${k * k * m}/√${m}`]; },
      (r, c) => { const k = r.pick([2, 3, 4, 5, 6, 7, 8, 9]); return [`√(1/${k * k})`, q(1, k), c.t("Racine du haut sur racine du bas.", "Root of the top over root of the bottom."), [`1/${k}`], `1/${k}`]; },
      (r, c) => { const [v, s] = r.pick([[q(25, 100), q(5, 10)], [q(9, 100), q(3, 10)], [q(49, 100), q(7, 10)], [q(16, 100), q(4, 10)], [q(36, 100), q(6, 10)]] as const); return [`√${c.dec(v)}`, s, c.t("Écris le décimal en fraction sur 100.", "Write the decimal as a fraction over 100."), [`√(${fq(v.mul(q(100)))}/100) = ${c.dec(s)}`], `√${v.toNumber()}`]; },
    ],
    3: [
      (r, c) => { const a = r.int(5, 30), b = r.int(2, a - 1); return [`(√${a} + √${b})(√${a} − √${b})`, a - b, c.t("(x + y)(x − y) = x² − y², et (√a)² = a.", "(x + y)(x − y) = x² − y², and (√a)² = a."), [`${a} − ${b} = ${a - b}`], `${a} − ${b}`]; },
      (r, c) => { const k = r.int(2, 9), m = r.pick([2, 3, 5]); return [`(${k}√${m})²`, k * k * m, c.t("On met au carré chaque facteur.", "Square each factor."), [`${k}² × ${m} = ${k * k * m}`], `${k}^2 × ${m}`]; },
      (r, c) => { const m = r.pick([2, 3, 5, 6]), a = r.int(1, 6), b = r.int(1, 6); return [c.t(`√${a * a * m} + √${b * b * m} = k√${m}. k = ?`, `√${a * a * m} + √${b * b * m} = k√${m}. k = ?`), a + b, c.t(`Écris chaque racine sous la forme k√${m}.`, `Write each root as k√${m}.`), [`${a}√${m} + ${b}√${m} = ${a + b}√${m}`], `(√${a * a * m} + √${b * b * m})/√${m}`]; },
    ],
  } },

  "malin-relatifs": { base: "relatifs", levels: {
    1: [
      (r, c) => { const a = r.int(2, 30), b = r.int(1, 30); return [`${z(-a)} + ${a} + ${b}`, b, c.t("Deux opposés s'annulent : barre-les.", "Two opposites cancel: cross them out."), [`0 + ${b} = ${b}`], `${b}`]; },
      (r, c) => { const a = r.int(2, 12), b = r.int(2, 12); return [`(${z(-a)}) × (${z(-b)})`, a * b, c.t("Moins par moins donne plus.", "Minus times minus is plus."), [`${a} × ${b} = ${a * b}`], `${a * b}`]; },
      (r, c) => { const a = r.int(5, 40), b = r.int(1, a - 1); return [`${z(-a)} + ${b}`, b - a, c.t("Signe du plus grand, puis la différence.", "Sign of the larger one, then the difference."), [`${a} − ${b} = ${a - b}`, z(b - a)], `${b} − ${a}`]; },
    ],
    2: [
      (r, c) => { const [a, b, e] = [r.int(2, 6), r.int(2, 6), r.int(2, 6)], k = r.int(0, 3), s = [-1, -1, -1].map((x, i) => (i < k ? x : 1)); const v = s[0]! * a * s[1]! * b * s[2]! * e; return [`${P(s[0]! * a)} × ${P(s[1]! * b)} × ${P(s[2]! * e)}`, v, c.t("Compte les signes moins : pair, résultat positif ; impair, négatif.", "Count the minus signs: even, positive answer; odd, negative."), [c.t(`${k} signe(s) moins`, `${k} minus sign(s)`), z(v)], `${P(s[0]! * a)} × ${P(s[1]! * b)} × ${P(s[2]! * e)}`]; },
      (r, c) => { const a = r.int(2, 30), b = r.int(2, 30); return [`${z(-a)} − (${z(-b)})`, b - a, c.t("Soustraire un négatif, c'est ajouter son opposé.", "Taking away a negative is adding its opposite."), [`${z(-a)} + ${b} = ${z(b - a)}`], `${b} − ${a}`]; },
      (r, c) => { const a = r.int(2, 12), b = r.int(2, 9); return [`(${z(-a * b)}) ÷ (${z(-b)})`, a, c.t("Deux négatifs : le quotient est positif.", "Two negatives: the quotient is positive."), [`${a * b} ÷ ${b} = ${a}`], `${a}`]; },
    ],
    3: [
      (r, c) => { const a = r.int(2, 9); return [`−${a}²`, -a * a, c.t("Attention : −a², c'est −(a²), le carré passe avant le signe.", "Careful: −a² means −(a²); the square comes before the sign."), [`−(${a * a})`], `−(${a * a})`]; },
      (r, c) => { const a = r.int(2, 5), n = r.pick([2, 3]); return [`(${z(-a)})${sup(n)}`, (-a) ** n, c.t("Puissance d'un négatif : signe moins seulement si l'exposant est impair.", "Power of a negative: minus only if the power is odd."), [z((-a) ** n)], `(-${a})^${n}`]; },
      (r, c) => { const n = r.int(10, 60); return [`1 − 2 + 3 − 4 + … + ${2 * n - 1} − ${2 * n}`, -n, c.t("Groupe par deux : chaque paire vaut −1.", "Group in pairs: each pair is −1."), [c.t(`${n} paires × (−1)`, `${n} pairs × (−1)`), z(-n)], `−${n}`]; },
    ],
  } },

  "malin-equations": { base: "equation-1", levels: {
    1: [
      (r, c) => { const x = r.int(-9, 20), a = r.int(2, 30); return [c.t(`x + ${a} = ${x + a}. x = ?`, `x + ${a} = ${x + a}. x = ?`), x, c.t(`Défais l'addition : retire ${a}.`, `Undo the addition: take away ${a}.`), [`${x + a} − ${a} = ${z(x)}`], `${x + a} − ${a}`]; },
      (r, c) => { const x = r.int(-9, 15), a = r.int(2, 9); return [c.t(`${a}x = ${a * x}. x = ?`, `${a}x = ${a * x}. x = ?`), x, c.t(`Défais la multiplication : divise par ${a}.`, `Undo the multiplication: divide by ${a}.`), [`${a * x} ÷ ${a} = ${z(x)}`], `${a * x} ÷ ${a}`]; },
      (r, c) => { const b = r.int(2, 12), a = r.int(2, 6); return [c.t(`x ÷ ${a} = ${b}. x = ?`, `x ÷ ${a} = ${b}. x = ?`), a * b, c.t(`Défais la division : multiplie par ${a}.`, `Undo the division: multiply by ${a}.`), [`${b} × ${a} = ${a * b}`], `${b} × ${a}`]; },
    ],
    2: [
      (r, c) => { const x = r.int(-6, 12), a = r.int(2, 9), b = r.nz(-15, 15); return [`${a}x${sg(b)} = ${z(a * x + b)}. x = ?`, x, c.t("Défais dans l'ordre inverse : d'abord le +, puis le ×.", "Undo in reverse order: first the +, then the ×."), [`${a}x = ${a * x}`, `x = ${z(x)}`], `(${a * x + b} − ${P(b)}) ÷ ${a}`]; },
      (r, c) => { const x = r.int(-6, 10), a = r.int(2, 6), b = r.int(1, 9); return [c.t(`${a}(x + ${b}) = ${a * (x + b)}. x = ?`, `${a}(x + ${b}) = ${a * (x + b)}. x = ?`), x, c.t(`Divise d'abord par ${a}, sans développer.`, `Divide by ${a} first, without expanding.`), [`x + ${b} = ${x + b}`, `x = ${z(x)}`], `${a * (x + b)} ÷ ${a} − ${b}`]; },
      (r, c) => { const x = r.int(-9, 9), a = r.int(2, 30); return [`${a} − x = ${z(a - x)}. x = ?`, x, c.t("Le nombre qu'on retire est ce qui manque pour aller de l'un à l'autre.", "The number taken away is the gap between the two."), [`x = ${a} − ${P(a - x)} = ${z(x)}`], `${a} − ${P(a - x)}`]; },
    ],
    3: [
      (r, c) => { const x = r.int(-6, 10), a = r.int(4, 9), k = r.int(1, a - 1), b = r.nz(-9, 9), e = (a - k) * x + b, L = `${a}x${sg(b)}`, R = `${k === 1 ? "" : k}x${sg(e)}`; return [`${L} = ${R}. x = ?`, x, c.t(`Regroupe les x : ${a}x − ${k === 1 ? "" : k}x = ${a - k === 1 ? "" : a - k}x.`, `Gather the x terms: ${a}x − ${k === 1 ? "" : k}x = ${a - k === 1 ? "" : a - k}x.`), [`${a - k === 1 ? "" : a - k}x = ${z(e - b)}`, `x = ${z(x)}`], `(${e} − ${P(b)}) ÷ ${a - k}`]; },
      (r, c) => { const x = r.int(-6, 10), a = r.pick([2, 3, 4, 5]), b = r.int(1, 9); return [c.t(`(x + ${b}) ÷ ${a} = ${q(x + b, a).d === 1n ? (x + b) / a : fq(q(x + b, a))}. x = ?`, `(x + ${b}) ÷ ${a} = ${q(x + b, a).d === 1n ? (x + b) / a : fq(q(x + b, a))}. x = ?`), x, c.t(`Multiplie par ${a}, puis retire ${b}.`, `Multiply by ${a}, then take away ${b}.`), [`x + ${b} = ${x + b}`, `x = ${z(x)}`], `${x + b} − ${b}`]; },
      (r, c) => { const x = r.int(1, 12); return [`x² = ${x * x}, x > 0. x = ?`, x, c.t("Cherche le carré parfait.", "Look for the perfect square."), [`√${x * x} = ${x}`], `√${x * x}`]; },
    ],
  } },

  "malin-pythagore": { base: "pythagore", levels: {
    1: [
      (r, c) => { const k = r.int(1, 9); return [c.t(`Triangle rectangle de côtés de l'angle droit ${3 * k} et ${4 * k}. Hypoténuse ?`, `Right-angled triangle with shorter sides ${3 * k} and ${4 * k}. Hypotenuse?`), 5 * k, c.t("Le trio 3, 4, 5, multiplié par le même nombre.", "The 3, 4, 5 trio, multiplied by the same number."), [`${k} × (3 ; 4 ; 5)`, `${5 * k}`], `√(${3 * k}^2 + ${4 * k}^2)`]; },
      (r, c) => { const k = r.int(1, 9); return [c.t(`Triangle rectangle d'hypoténuse ${5 * k} et d'un côté ${4 * k}. Troisième côté ?`, `Right-angled triangle with hypotenuse ${5 * k} and one side ${4 * k}. Third side?`), 3 * k, c.t("Reconnais 3, 4, 5.", "Spot 3, 4, 5."), [`${k} × 3 = ${3 * k}`], `√(${5 * k}^2 − ${4 * k}^2)`]; },
      (r, c) => { const k = r.int(1, 6); return [c.t(`Côtés ${6 * k}, ${8 * k} et ${10 * k} : carré de l'hypoténuse ?`, `Sides ${6 * k}, ${8 * k} and ${10 * k}: square of the hypotenuse?`), 100 * k * k, c.t("L'hypoténuse est le plus grand côté : élève-le au carré.", "The hypotenuse is the longest side: square it."), [`${10 * k}² = ${100 * k * k}`], `${10 * k}^2`]; },
    ],
    2: [
      (r, c) => { const [a, b, h] = r.pick([[5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]] as const), k = r.int(1, 3); return [c.t(`Triangle rectangle de côtés de l'angle droit ${a * k} et ${b * k}. Hypoténuse ?`, `Right-angled triangle with shorter sides ${a * k} and ${b * k}. Hypotenuse?`), h * k, c.t(`Retiens les trios : 5-12-13, 8-15-17, 7-24-25, 20-21-29.`, `Remember the trios: 5-12-13, 8-15-17, 7-24-25, 20-21-29.`), [`${k} × (${a} ; ${b} ; ${h})`, `${h * k}`], `√(${a * k}^2 + ${b * k}^2)`]; },
      (r, c) => { const [a, b, h] = r.pick([[5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]] as const); return [c.t(`Hypoténuse ${h}, un côté ${b}. Troisième côté ?`, `Hypotenuse ${h}, one side ${b}. Third side?`), a, c.t("Retire les carrés : h² − b².", "Subtract the squares: h² − b²."), [`${h * h} − ${b * b} = ${a * a}`, `√${a * a} = ${a}`], `√(${h}^2 − ${b}^2)`]; },
    ],
    3: [
      (r, c) => { const k = r.int(1, 6); return [c.t(`Diagonale d'un carré de côté ${k}, au carré ?`, `Diagonal of a square of side ${k}, squared?`), 2 * k * k, c.t("d² = c² + c² = 2c².", "d² = s² + s² = 2s²."), [`2 × ${k}² = ${2 * k * k}`], `2 × ${k}^2`]; },
      (r, c) => { const [a, b, e] = r.pick([[1, 2, 2], [2, 3, 6], [1, 4, 8], [4, 4, 7], [2, 6, 9]] as const), h = Math.sqrt(a * a + b * b + e * e); return [c.t(`Diagonale d'un pavé de ${a} × ${b} × ${e} ?`, `Space diagonal of a ${a} × ${b} × ${e} cuboid?`), h, c.t("Dans l'espace : d² = a² + b² + c².", "In space: d² = a² + b² + c²."), [`${a * a} + ${b * b} + ${e * e} = ${h * h}`, `${h}`], `√(${a}^2 + ${b}^2 + ${e}^2)`]; },
    ],
  } },

  "malin-trigo": { base: "valeurs-trigo", levels: {
    1: [
      (r, c) => { const a = r.int(5, 85); return [`cos²(${a}°) + sin²(${a}°)`, 1, c.t("Quel que soit l'angle, cos² + sin² = 1.", "Whatever the angle, cos² + sin² = 1."), ["1"], `cos(${a}π/180)^2 + sin(${a}π/180)^2`]; },
      (r, c) => { const [t, v, chk] = r.pick([["sin 30°", q(1, 2), "sin(π/6)"], ["cos 60°", q(1, 2), "cos(π/3)"], ["cos 0°", q(1), "cos(0)"], ["sin 90°", q(1), "sin(π/2)"], ["cos 90°", q(0), "cos(π/2)"], ["sin 0°", q(0), "sin(0)"]] as const); return [t, v, c.t("Main gauche : les doigts 0°, 30°, 45°, 60°, 90° donnent √0/2, √1/2, √2/2, √3/2, √4/2 pour le sinus.", "Left hand: fingers 0°, 30°, 45°, 60°, 90° give √0/2, √1/2, √2/2, √3/2, √4/2 for sine."), [fq(v)], chk]; },
      (r, c) => { const a = r.int(5, 85); return [c.t(`sin(${a}°) − cos(${90 - a}°)`, `sin(${a}°) − cos(${90 - a}°)`), 0, c.t("Le sinus d'un angle est le cosinus de son complémentaire.", "The sine of an angle is the cosine of its complement."), ["0"], `sin(${a}π/180) − cos(${90 - a}π/180)`]; },
    ],
    2: [
      (r, c) => { const [t, v, chk] = r.pick([["cos 120°", q(-1, 2), "cos(2π/3)"], ["sin 150°", q(1, 2), "sin(5π/6)"], ["cos 180°", q(-1), "cos(π)"], ["sin 210°", q(-1, 2), "sin(7π/6)"], ["cos 240°", q(-1, 2), "cos(4π/3)"], ["sin 330°", q(-1, 2), "sin(11π/6)"]] as const); return [t, v, c.t("Ramène l'angle à 30°, 45° ou 60°, puis lis le signe sur le cercle.", "Bring the angle back to 30°, 45° or 60°, then read the sign on the circle."), [c.dec(v)], chk]; },
      (r, c) => { const k = r.pick([q(3, 5), q(4, 5), q(5, 13), q(12, 13)]), other = k.eq(q(3, 5)) ? q(4, 5) : k.eq(q(4, 5)) ? q(3, 5) : k.eq(q(5, 13)) ? q(12, 13) : q(5, 13); return [c.t(`x est aigu et cos x = ${fq(k)}. sin x = ?`, `x is acute and cos x = ${fq(k)}. sin x = ?`), other, c.t("sin² x = 1 − cos² x, et sin x > 0 pour un angle aigu.", "sin² x = 1 − cos² x, and sin x > 0 for an acute angle."), [`√(1 − ${fq(k.mul(k))}) = ${fq(other)}`], `√(1 − (${fq(k)})^2)`]; },
    ],
    3: [
      (r, c) => { const s = r.pick([q(3, 5), q(1, 3), q(2, 7), q(5, 13)]); return [c.t(`sin x = ${fq(s)}. Que vaut sin(π − x) ?`, `sin x = ${fq(s)}. What is sin(π − x)?`), s, c.t("sin(π − x) = sin x : symétrie par rapport à l'axe vertical.", "sin(π − x) = sin x: reflection in the vertical axis."), [fq(s)], `${fq(s)}`]; },
      (r, c) => { const s = r.pick([q(3, 5), q(1, 3), q(2, 7), q(5, 13)]); return [c.t(`cos x = ${fq(s)}. Que vaut cos(π + x) ?`, `cos x = ${fq(s)}. What is cos(π + x)?`), s.neg(), c.t("cos(π + x) = −cos x : un demi-tour change le signe.", "cos(π + x) = −cos x: a half turn changes the sign."), [fq(s.neg())], `−${fq(s)}`]; },
      (r, c) => { const s = r.pick([q(3, 5), q(1, 3), q(2, 7)]); return [c.t(`sin x = ${fq(s)}. Que vaut cos(π/2 − x) ?`, `sin x = ${fq(s)}. What is cos(π/2 − x)?`), s, c.t("cos(π/2 − x) = sin x : angles complémentaires.", "cos(π/2 − x) = sin x: complementary angles."), [fq(s)], `${fq(s)}`]; },
    ],
  } },

  "malin-derivees": { base: "derivee-poly", levels: {
    1: [
      (r, c) => { const a = r.nz(-9, 9), b = r.nz(-9, 9), x = r.int(-5, 5); return [`f(x) = ${a === 1 ? "" : a === -1 ? "−" : z(a)}x${sg(b)}. f′(${z(x)}) = ?`, a, c.t("Une fonction affine a une dérivée constante : son coefficient directeur.", "A linear function has a constant derivative: its gradient."), [`f′(x) = ${z(a)}`], `${a}`]; },
      (r, c) => { const x = r.int(-6, 6); return [c.t(`f(x) = x². f′(${z(x)}) = ?`, `f(x) = x². f′(${z(x)}) = ?`), 2 * x, c.t("(x²)′ = 2x.", "(x²)′ = 2x."), [`2 × ${P(x)} = ${z(2 * x)}`], `2 × ${P(x)}`]; },
      (r, c) => { const k = r.nz(-9, 9), x = r.int(-5, 5); return [c.t(`f(x) = ${k}. f′(${z(x)}) = ?`, `f(x) = ${k}. f′(${z(x)}) = ?`).replace(`= ${k}.`, `= ${z(k)}.`), 0, c.t("La dérivée d'une constante est nulle.", "The derivative of a constant is zero."), ["0"], "0"]; },
    ],
    2: [
      (r, c) => { const a = r.nz(-5, 5), n = r.int(2, 5), x = r.pick([-1, 1, 2]); return [c.t(`f(x) = ${a === 1 ? "" : a === -1 ? "−" : z(a)}x${sup(n)}. f′(${z(x)}) = ?`, `f(x) = ${a === 1 ? "" : a === -1 ? "−" : z(a)}x${sup(n)}. f′(${z(x)}) = ?`), a * n * x ** (n - 1), c.t("L'exposant descend devant et diminue de 1.", "The power comes down in front and drops by 1."), [`f′(x) = ${z(a * n)}x${n - 1 === 1 ? "" : sup(n - 1)}`, z(a * n * x ** (n - 1))], `${a * n} × ${P(x)}^${n - 1}`]; },
      (r, c) => { const k = r.nz(-9, 9), x = r.int(-5, 5); return [`f(x) = x² ${k < 0 ? "−" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}x. f′(${z(x)}) = ?`, 2 * x + k, c.t("Dérive terme à terme : 2x + k.", "Differentiate term by term: 2x + k."), [`2 × ${P(x)} ${k < 0 ? "−" : "+"} ${Math.abs(k)} = ${z(2 * x + k)}`], `2 × ${P(x)} + ${P(k)}`]; },
    ],
    3: [
      (r, c) => { const a = r.nz(-5, 5), b = r.int(-5, 5); return [`f(x) = (x ${a < 0 ? "+" : "−"} ${Math.abs(a)})². f′(${z(b)}) = ?`, 2 * (b - a), c.t("(u²)′ = 2uu′, sans développer.", "(u²)′ = 2uu′, without expanding."), [`2(${z(b)} − ${P(a)}) = ${z(2 * (b - a))}`], `2 × (${b} − ${P(a)})`]; },
      (r, c) => { const k = r.pick([1, 4, 9, 16]), s = Math.sqrt(k); return [c.t(`f(x) = x³ − ${3 * k}x. Pour quel x > 0 a-t-on f′(x) = 0 ?`, `f(x) = x³ − ${3 * k}x. For which x > 0 is f′(x) = 0?`), s, c.t(`f′(x) = 3x² − ${3 * k} = 3(x² − ${k}).`, `f′(x) = 3x² − ${3 * k} = 3(x² − ${k}).`), [`x² = ${k}`, `x = ${s}`], `√${k}`]; },
    ],
  } },

  "malin-primitives": { base: "primitive", levels: {
    1: [
      (r, c) => { const a = r.int(1, 6); return [c.t(`∫ de 0 à ${a} de 2x dx`, `∫ from 0 to ${a} of 2x dx`), a * a, c.t("Une primitive de 2x est x².", "An antiderivative of 2x is x²."), [`[x²] = ${a}² − 0 = ${a * a}`], `${a}^2`]; },
      (r, c) => { const a = r.int(1, 4); return [c.t(`∫ de 0 à ${a} de 3x² dx`, `∫ from 0 to ${a} of 3x² dx`), a ** 3, c.t("Une primitive de 3x² est x³.", "An antiderivative of 3x² is x³."), [`${a}³ = ${a ** 3}`], `${a}^3`]; },
      (r, c) => { const k = r.int(1, 9), a = r.int(1, 6); return [c.t(`∫ de 0 à ${a} de ${k} dx`, `∫ from 0 to ${a} of ${k} dx`), k * a, c.t("L'aire d'un rectangle : hauteur × largeur.", "The area of a rectangle: height × width."), [`${k} × ${a} = ${k * a}`], `${k} × ${a}`]; },
    ],
    2: [
      (r, c) => { const a = r.int(1, 5); return [c.t(`∫ de −${a} à ${a} de x³ dx`, `∫ from −${a} to ${a} of x³ dx`), 0, c.t("Fonction impaire sur un intervalle symétrique : l'intégrale est nulle.", "Odd function on a symmetric interval: the integral is zero."), ["0"], `(${a}^4 − ${a}^4)/4`]; },
      (r, c) => { const k = r.pick([1, 2, 3]); return [c.t(`∫ de 1 à e${k === 1 ? "" : sup(k)} de 1/x dx`, `∫ from 1 to e${k === 1 ? "" : sup(k)} of 1/x dx`), k, c.t("Une primitive de 1/x est ln x.", "An antiderivative of 1/x is ln x."), [`ln(e${k === 1 ? "" : sup(k)}) − ln 1 = ${k}`], `ln(e^${k})`]; },
      (r, c) => { const n = r.int(1, 3); return [c.t(`∫ de 0 à ${2 * n}π de sin x dx`, `∫ from 0 to ${2 * n}π of sin x dx`), 0, c.t("Sur des périodes entières, les bosses et les creux se compensent.", "Over whole periods the humps and dips cancel."), ["0"], `cos(0) − cos(${2 * n}π)`]; },
    ],
    3: [
      (r, c) => { const a = r.int(1, 6); return [c.t(`∫ de 0 à ${a} de (2x + 1) dx`, `∫ from 0 to ${a} of (2x + 1) dx`), a * a + a, c.t("Une primitive de 2x + 1 est x² + x.", "An antiderivative of 2x + 1 is x² + x."), [`${a}² + ${a} = ${a * a + a}`], `${a}^2 + ${a}`]; },
      (r, c) => { const a = r.int(1, 4), k = r.int(2, 4); return [c.t(`∫ de 0 à ${a} de ${k}x dx`, `∫ from 0 to ${a} of ${k}x dx`), q(k * a * a, 2), c.t("Aire d'un triangle : base × hauteur ÷ 2.", "Area of a triangle: base × height ÷ 2."), [`${a} × ${k * a} ÷ 2 = ${c.dec(q(k * a * a, 2))}`], `${k} × ${a}^2/2`]; },
    ],
  } },

  "malin-ln": { base: "ln-simplifier", levels: {
    1: [
      (r, c) => { const k = r.int(2, 9); return [`ln(e${sup(k)})`, k, c.t("ln et exp se défont : ln(eᵏ) = k.", "ln and exp undo each other: ln(eᵏ) = k."), [`${k}`], `${k}`]; },
      (r, c) => { const k = r.int(2, 30); return [`e^(ln ${k})`, k, c.t("e^(ln a) = a.", "e^(ln a) = a."), [`${k}`], `e^(ln(${k}))`]; },
      (r, c) => { const n = r.int(2, 9); return [`ln 1 × ${n}`, 0, c.t("ln 1 = 0.", "ln 1 = 0."), ["0"], `ln(1) × ${n}`]; },
    ],
    2: [
      (r, c) => { const [a, n] = r.pick([[2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [5, 2]] as const); return [`ln ${a ** n} ÷ ln ${a}`, n, c.t(`${a ** n} = ${a}${sup(n)}, donc ln ${a ** n} = ${n} ln ${a}.`, `${a ** n} = ${a}${sup(n)}, so ln ${a ** n} = ${n} ln ${a}.`), [`${n}`], `ln(${a ** n})/ln(${a})`]; },
      (r, c) => { const a = r.int(2, 6), b = r.int(2, 6); return [`ln(e${sup(a)}) + ln(e${sup(b)})`, a + b, c.t("ln transforme les produits en sommes.", "ln turns products into sums."), [`${a} + ${b} = ${a + b}`], `${a + b}`]; },
      (r, c) => { const k = r.pick([2, 3, 4]); return [`ln(e^(1/${k}))`, q(1, k), c.t(`e^(1/${k}) est la racine ${k}-ième de e.`, `e^(1/${k}) is the ${k}th root of e.`), [`1/${k}`], `1/${k}`]; },
    ],
    3: [
      (r, c) => { const a = r.int(2, 9), b = r.int(2, 9); return [`ln ${a * b} − ln ${a} − ln ${b}`, 0, c.t("ln(ab) = ln a + ln b : tout s'annule.", "ln(ab) = ln a + ln b: everything cancels."), [`ln(${a * b}/(${a} × ${b})) = ln 1 = 0`], `ln(${a * b}) − ln(${a}) − ln(${b})`]; },
      (r, c) => { const n = r.int(2, 6); return [`e^(${n} ln 2)`, 2 ** n, c.t("n ln 2 = ln 2ⁿ, puis e^(ln a) = a.", "n ln 2 = ln 2ⁿ, then e^(ln a) = a."), [`2${sup(n)} = ${2 ** n}`], `e^(${n} × ln(2))`]; },
    ],
  } },

  "malin-complexes": { base: "complexe-calcul", levels: {
    1: [
      (r, c) => { const k = 2 * r.int(1, 20); return [c.t(`i${sup(k)} (nombre réel)`, `i${sup(k)} (a real number)`), (k / 2) % 2 ? -1 : 1, c.t("Les puissances de i tournent par 4 : i, −1, −i, 1.", "Powers of i cycle every 4: i, −1, −i, 1."), [c.t(`${k} = 4 × ${Math.floor(k / 4)} + ${k % 4}`, `${k} = 4 × ${Math.floor(k / 4)} + ${k % 4}`)], `(-1)^${k / 2}`]; },
      (r, c) => { const [a, b, h] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [0, 7, 7]] as const); return [`|${a} + ${b}i|`, h, c.t("Module : Pythagore sur la partie réelle et la partie imaginaire.", "Modulus: Pythagoras on the real and imaginary parts."), [`√(${a * a} + ${b * b}) = ${h}`], `√(${a}^2 + ${b}^2)`]; },
      (r, c) => { const a = r.int(1, 9), b = r.int(1, 9); return [c.t(`Partie réelle de (${a} + ${b}i) + (${a} − ${b}i)`, `Real part of (${a} + ${b}i) + (${a} − ${b}i)`), 2 * a, c.t("z + z̄ = 2 × partie réelle.", "z + z̄ = 2 × the real part."), [`${2 * a}`], `2 × ${a}`]; },
    ],
    2: [
      (r, c) => { const a = r.int(1, 9), b = r.int(1, 9); return [`(${a} + ${b}i)(${a} − ${b}i)`, a * a + b * b, c.t("z × z̄ = a² + b² : toujours un réel positif.", "z × z̄ = a² + b²: always a positive real."), [`${a * a} + ${b * b} = ${a * a + b * b}`], `${a}^2 + ${b}^2`]; },
      (r, c) => { const n = r.int(1, 3); return [c.t(`Partie imaginaire de (1 + i)${sup(2 * n)}`, `Imaginary part of (1 + i)${sup(2 * n)}`), n % 2 ? 2 ** n * (n % 4 === 1 ? 1 : -1) : 0, c.t("(1 + i)² = 2i : élève 2i à la puissance voulue.", "(1 + i)² = 2i: raise 2i to the power you need."), [`(2i)${sup(n)}`], n === 1 ? "2" : n === 2 ? "0" : "−8"]; },
    ],
    3: [
      (r, c) => { const n = r.int(2, 9); return [c.t(`Module de (1 + i)${sup(2 * n)}`, `Modulus of (1 + i)${sup(2 * n)}`), 2 ** n, c.t("|(1 + i)| = √2 : le module d'une puissance est la puissance du module.", "|1 + i| = √2: the modulus of a power is the power of the modulus."), [`(√2)${sup(2 * n)} = 2${sup(n)} = ${2 ** n}`], `2^${n}`]; },
      (r, c) => { const k = r.int(1, 9); return [c.t(`Somme 1 + i + i² + i³, multipliée par ${k}`, `The sum 1 + i + i² + i³, times ${k}`), 0, c.t("Quatre puissances consécutives de i s'annulent.", "Four consecutive powers of i cancel out."), ["1 + i − 1 − i = 0"], `0 × ${k}`]; },
    ],
  } },

  "malin-suites": { base: "suite-somme", levels: {
    1: [
      (r, c) => { const n = 10 * r.int(1, 10); return [`1 + 2 + 3 + … + ${n}`, (n * (n + 1)) / 2, c.t("Gauss : le premier plus le dernier, fois le nombre de termes, divisé par 2.", "Gauss: first plus last, times the number of terms, divided by 2."), [`${n} × ${n + 1} ÷ 2 = ${c.n((n * (n + 1)) / 2)}`], `${n} × ${n + 1}/2`]; },
      (r, c) => { const n = r.int(4, 30); return [`1 + 3 + 5 + … + ${2 * n - 1}`, n * n, c.t("La somme des n premiers impairs vaut n².", "The sum of the first n odd numbers is n²."), [c.t(`${n} termes`, `${n} terms`), `${n}² = ${n * n}`], `${n}^2`]; },
      (r, c) => { const n = r.int(5, 50); return [`2 + 4 + 6 + … + ${2 * n}`, n * (n + 1), c.t("C'est 2 × (1 + 2 + … + n).", "It is 2 × (1 + 2 + … + n)."), [`2 × ${n} × ${n + 1} ÷ 2 = ${n * (n + 1)}`], `${n} × ${n + 1}`]; },
      (r, c) => { const a = r.int(1, 30), n = r.int(5, 30); return [c.t(`Nombre de termes de ${a} + ${a + 1} + … + ${a + n - 1}`, `Number of terms in ${a} + ${a + 1} + … + ${a + n - 1}`), n, c.t("Dernier − premier + 1.", "Last − first + 1."), [`${a + n - 1} − ${a} + 1 = ${n}`], `${a + n - 1} − ${a} + 1`]; },
    ],
    2: [
      (r, c) => { const k = r.int(3, 10); return [`1 + 2 + 4 + … + 2${sup(k)}`, 2 ** (k + 1) - 1, c.t("Une somme de puissances de 2 vaut la suivante moins 1.", "A sum of powers of 2 is the next power minus 1."), [`2${sup(k + 1)} − 1 = ${c.n(2 ** (k + 1) - 1)}`], `2^${k + 1} − 1`]; },
      (r, c) => { const a = r.int(1, 20), s = r.int(2, 9), n = r.int(5, 20), l = a + (n - 1) * s; return [c.t(`${a} + ${a + s} + ${a + 2 * s} + … + ${l}`, `${a} + ${a + s} + ${a + 2 * s} + … + ${l}`), (n * (a + l)) / 2, c.t(`${n} termes ; (premier + dernier) × nombre ÷ 2.`, `${n} terms; (first + last) × number ÷ 2.`), [`${n} × (${a} + ${l}) ÷ 2 = ${c.n((n * (a + l)) / 2)}`], `${n} × (${a} + ${l})/2`]; },
      (r, c) => { const u0 = r.int(1, 9), k = r.int(2, 9), n = r.int(10, 60); return [c.t(`Suite arithmétique, u₀ = ${u0}, raison ${k}. u${sub(n)} = ?`, `Arithmetic sequence, u₀ = ${u0}, common difference ${k}. u${sub(n)} = ?`), u0 + n * k, c.t("uₙ = u₀ + n × r.", "uₙ = u₀ + n × r."), [`${u0} + ${n} × ${k} = ${u0 + n * k}`], `${u0} + ${n} × ${k}`]; },
    ],
    3: [
      (r, c) => { const k = r.int(2, 8); return [`1 + 1/2 + 1/4 + … + 1/2${sup(k)}`, q(2 ** (k + 1) - 1, 2 ** k), c.t("Il manque exactement le dernier terme pour atteindre 2.", "It falls short of 2 by exactly the last term."), [`2 − 1/2${sup(k)} = ${fq(q(2 ** (k + 1) - 1, 2 ** k))}`], `2 − 1/2^${k}`]; },
      (r, c) => { const n = r.int(3, 9); return [`1/(1 × 2) + 1/(2 × 3) + … + 1/(${n} × ${n + 1})`, q(n, n + 1), c.t("Chaque terme vaut 1/k − 1/(k + 1) : tout s'annule sauf le début et la fin.", "Each term is 1/k − 1/(k + 1): everything cancels except the ends."), [`1 − 1/${n + 1} = ${fq(q(n, n + 1))}`], `1 − 1/${n + 1}`]; },
      (r, c) => { const a = r.int(1, 5), k = r.pick([2, 3]), n = r.int(3, 6); return [`${a} + ${a * k} + ${a * k * k} + … + ${a * k ** n}`, (a * (k ** (n + 1) - 1)) / (k - 1), c.t("Somme géométrique : premier terme × (qⁿ⁺¹ − 1)/(q − 1).", "Geometric sum: first term × (qⁿ⁺¹ − 1)/(q − 1)."), [`${a} × (${k}${sup(n + 1)} − 1) ÷ ${k - 1}`], `${a} × (${k}^${n + 1} − 1)/${k - 1}`]; },
    ],
  } },

  "malin-denombrement": { base: "denombrement", levels: {
    1: [
      (r, c) => { const n = r.int(3, 7); return [`${n}!`, [1, 1, 2, 6, 24, 120, 720, 5040][n]!, c.t("Retiens : 3! = 6, 4! = 24, 5! = 120, 6! = 720.", "Remember: 3! = 6, 4! = 24, 5! = 120, 6! = 720."), [Array.from({ length: n }, (_, i) => n - i).join(" × ")], Array.from({ length: n }, (_, i) => n - i).join(" × ")]; },
      (r, c) => { const n = r.int(3, 9); return [c.t(`Nombre de sous-ensembles d'un ensemble à ${n} éléments`, `Number of subsets of a set with ${n} elements`), 2 ** n, c.t("Chaque élément est dedans ou dehors : 2 choix chacun.", "Each element is in or out: 2 choices each."), [`2${sup(n)} = ${2 ** n}`], `2^${n}`]; },
      (r, c) => { const a = r.int(2, 6), b = r.int(2, 6), e = r.int(2, 5); return [c.t(`${a} entrées, ${b} plats et ${e} desserts : nombre de menus ?`, `${a} starters, ${b} mains and ${e} desserts: number of menus?`), a * b * e, c.t("Principe multiplicatif : on multiplie les choix.", "Multiplication principle: multiply the choices."), [`${a} × ${b} × ${e} = ${a * b * e}`], `${a} × ${b} × ${e}`]; },
    ],
    2: [
      (r, c) => { const n = r.int(4, 20); return [c.t(`Nombre de poignées de main entre ${n} personnes`, `Number of handshakes between ${n} people`), (n * (n - 1)) / 2, c.t("C(n ; 2) = n(n − 1)/2.", "C(n, 2) = n(n − 1)/2."), [`${n} × ${n - 1} ÷ 2 = ${(n * (n - 1)) / 2}`], `${n} × ${n - 1}/2`]; },
      (r, c) => { const n = r.int(5, 30); return [`C(${n} ; ${n - 1})`, n, c.t("Choisir n − 1 éléments, c'est choisir celui qu'on laisse.", "Choosing n − 1 items is choosing the one you leave out."), [`C(${n} ; 1) = ${n}`], `${n}`]; },
      (r, c) => { const n = r.int(4, 9); return [c.t(`Nombre de façons de ranger ${n} livres différents sur une étagère, divisé par ${n - 1}!`, `Ways to arrange ${n} different books on a shelf, divided by ${n - 1}!`), n, c.t("n! ÷ (n − 1)! = n.", "n! ÷ (n − 1)! = n."), [`${n}`], `${n}`]; },
    ],
    3: [
      (r, c) => { const n = r.int(6, 12); return [`${n}! ÷ ${n - 2}!`, n * (n - 1), c.t("Les facteurs communs s'annulent : il reste n × (n − 1).", "The common factors cancel: n × (n − 1) is left."), [`${n} × ${n - 1} = ${n * (n - 1)}`], `${n} × ${n - 1}`]; },
      (r, c) => { const n = r.int(4, 10); return [c.t(`Somme C(${n} ; 0) + C(${n} ; 1) + … + C(${n} ; ${n})`, `Sum C(${n}, 0) + C(${n}, 1) + … + C(${n}, ${n})`), 2 ** n, c.t("La somme d'une ligne du triangle de Pascal est une puissance de 2.", "Each row of Pascal's triangle adds up to a power of 2."), [`2${sup(n)} = ${2 ** n}`], `2^${n}`]; },
    ],
  } },

  "malin-conversions": { base: "conversion", levels: {
    1: [
      (r, c) => { const k = r.int(2, 90); return [c.t(`${k} m en cm`, `${k} m in cm`), 100 * k, c.t("1 m = 100 cm : deux zéros de plus.", "1 m = 100 cm: two more zeros."), [`${k} × 100 = ${100 * k}`], `${k} × 100`]; },
      (r, c) => { const k = r.int(2, 20) * 1000; return [c.t(`${c.n(k)} g en kg`, `${c.n(k)} g in kg`), k / 1000, c.t("1 kg = 1 000 g : divise par 1 000.", "1 kg = 1,000 g: divide by 1,000."), [`${c.n(k)} ÷ 1 000 = ${k / 1000}`.replace("1 000", c.n(1000))], `${k} ÷ 1000`]; },
      (r, c) => { const h = r.pick([q(1, 4), q(1, 2), q(3, 4), q(3, 2), q(5, 2), q(1, 10)]); return [c.t(`${c.dec(h)} h en minutes`, `${c.dec(h)} h in minutes`), h.mul(q(60)), c.t("Une heure, c'est 60 minutes, pas 100.", "An hour is 60 minutes, not 100."), [`${c.dec(h)} × 60 = ${c.dec(h.mul(q(60)))}`], `${h.toNumber()} × 60`]; },
    ],
    2: [
      (r, c) => { const v = 18 * r.int(1, 8); return [c.t(`${v} km/h en m/s`, `${v} km/h in m/s`), q(10 * v, 36), c.t("km/h vers m/s : divise par 3,6.", "km/h to m/s: divide by 3.6."), [`${v} ÷ ${c.dec(q(36, 10))} = ${c.dec(q(10 * v, 36))}`], `${v} ÷ 3.6`]; },
      (r, c) => { const v = 5 * r.int(1, 12); return [c.t(`${v} m/s en km/h`, `${v} m/s in km/h`), q(36 * v, 10), c.t("m/s vers km/h : multiplie par 3,6.", "m/s to km/h: multiply by 3.6."), [`${v} × ${c.dec(q(36, 10))} = ${c.dec(q(36 * v, 10))}`], `${v} × 3.6`]; },
      (r, c) => { const k = r.int(2, 30); return [c.t(`${k} m² en dm²`, `${k} m² in dm²`), 100 * k, c.t("Pour les aires, chaque unité compte double : × 100.", "For areas each unit step counts twice: × 100."), [`${k} × 100 = ${100 * k}`], `${k} × 100`]; },
    ],
    3: [
      (r, c) => { const k = r.int(2, 20); return [c.t(`${k} dm³ en L`, `${k} dm³ in L`), k, c.t("1 dm³ = 1 L.", "1 dm³ = 1 L."), [`${k}`], `${k}`]; },
      (r, c) => { const k = r.int(2, 40); return [c.t(`${k} m³ en L`, `${k} m³ in L`), 1000 * k, c.t("1 m³ = 1 000 L : un cube de 10 dm de côté.", "1 m³ = 1,000 L: a cube 10 dm on each side."), [`${k} × 1 000 = ${c.n(1000 * k)}`.replace("1 000", c.n(1000))], `${k} × 1000`]; },
      (r, c) => { const k = r.int(2, 9); return [c.t(`${k} ha en m²`, `${k} ha in m²`), 10000 * k, c.t("1 ha = 1 hm² = 10 000 m², un carré de 100 m.", "1 ha = 1 hm² = 10,000 m², a 100 m square."), [c.n(10000 * k)], `${k} × 10000`]; },
    ],
  } },

  "malin-proportion": { base: "proportion", levels: {
    1: [
      (r, c) => { const u = 25 * r.int(2, 20), a = r.int(2, 6), b = r.int(2, 12); return [c.t(`${a} cahiers coûtent ${c.n(a * u)} FCFA. Prix de ${b} cahiers ?`, `${a} exercise books cost ${c.n(a * u)} FCFA. Price of ${b}?`), b * u, c.t("Passe par le prix d'un seul.", "Go through the price of one."), [`${c.n(a * u)} ÷ ${a} = ${u}`, `${u} × ${b} = ${c.n(b * u)}`], `${a * u} ÷ ${a} × ${b}`]; },
      (r, c) => { const u = r.int(2, 9), a = r.int(2, 9), k = r.int(2, 5); return [c.t(`${a} kg de riz pour ${a * u} personnes. Pour ${k * a * u} personnes ?`, `${a} kg of rice for ${a * u} people. For ${k * a * u} people?`), k * a, c.t(`${k} fois plus de personnes, donc ${k} fois plus de riz.`, `${k} times as many people, so ${k} times as much rice.`), [`${a} × ${k} = ${k * a}`], `${a} × ${k}`]; },
      (r, c) => { const p = 100 * r.int(1, 9), k = r.int(2, 9); return [c.t(`Un kilo coûte ${c.fcfa(p)}. Prix de ${k} kilos ?`, `One kilo costs ${c.fcfa(p)}. Price of ${k} kilos?`), p * k, c.t("Prix unitaire × quantité.", "Unit price × quantity."), [`${p} × ${k} = ${c.n(p * k)}`], `${p} × ${k}`]; },
    ],
    2: [
      (r, c) => { const s = r.pick([1000, 10000, 50000, 100000]), cm = r.int(2, 15); return [c.t(`Échelle 1/${c.n(s)} : ${cm} cm sur la carte, combien de mètres en vrai ?`, `Scale 1:${c.n(s)}: ${cm} cm on the map is how many metres?`), (cm * s) / 100, c.t("Multiplie par l'échelle, puis convertis les cm en m.", "Multiply by the scale, then convert cm to m."), [`${cm} × ${c.n(s)} = ${c.n(cm * s)} cm = ${c.n((cm * s) / 100)} m`], `${cm} × ${s} ÷ 100`]; },
      (r, c) => { const t = r.int(2, 6), w = r.int(2, 6) * t; return [c.t(`${t} ouvriers font un travail en ${w} jours. Combien de jours pour ${w} ouvriers, au même rythme ?`, `${t} workers do a job in ${w} days. How many days for ${w} workers at the same rate?`), t, c.t("Plus d'ouvriers, moins de jours : le produit ouvriers × jours ne change pas.", "More workers, fewer days: workers × days stays the same."), [`${t} × ${w} = ${t * w}`, `${t * w} ÷ ${w} = ${t}`], `${t} × ${w} ÷ ${w}`]; },
      (r, c) => { const a = r.int(2, 9), b = r.int(2, 9), T = (a + b) * 500 * r.int(1, 10); return [c.t(`On partage ${c.fcfa(T)} dans le rapport ${a} : ${b}. Part la plus petite ?`, `${c.fcfa(T)} is shared in the ratio ${a} : ${b}. Smaller share?`), (Math.min(a, b) * T) / (a + b), c.t(`${a + b} parts en tout : une part vaut ${c.n(T / (a + b))}.`, `${a + b} parts in all: one part is ${c.n(T / (a + b))}.`), [`${c.n(T)} ÷ ${a + b} × ${Math.min(a, b)} = ${c.n((Math.min(a, b) * T) / (a + b))}`], `${T}/${a + b} × ${Math.min(a, b)}`]; },
    ],
    3: [
      (r, c) => { const a = r.int(2, 9), b = r.int(2, 9), k = r.int(2, 9); return [c.t(`a/${a} = ${b * k}/${b}. a = ?`, `a/${a} = ${b * k}/${b}. a = ?`), a * k, c.t("Produit en croix, ou repère le coefficient de proportionnalité.", "Cross-multiply, or spot the scale factor."), [`${b * k}/${b} = ${k}`, `a = ${a} × ${k} = ${a * k}`], `${a} × ${b * k} ÷ ${b}`]; },
      (r, c) => { const v = 6 * r.int(5, 20), t = r.pick([q(1, 2), q(1, 3), q(2, 3), q(3, 2)]); return [c.t(`Une voiture roule à ${v} km/h pendant ${c.dec(t)} h. Distance en km ?`, `A car drives at ${v} km/h for ${c.dec(t)} h. Distance in km?`), t.mul(q(v)), c.t("Distance = vitesse × durée, la durée en heures.", "Distance = speed × time, with time in hours."), [`${v} × ${c.dec(t)} = ${c.dec(t.mul(q(v)))}`], `${v} × ${t.toNumber()}`]; },
      (r, c) => { const d0 = 6 * r.int(5, 30), v = r.pick([30, 60, 90, 120]); return [c.t(`Combien de minutes pour faire ${d0} km à ${v} km/h ?`, `How many minutes to cover ${d0} km at ${v} km/h?`), (d0 * 60) / v, c.t("Durée = distance ÷ vitesse, puis en minutes.", "Time = distance ÷ speed, then in minutes."), [`${d0} ÷ ${v} h = ${c.dec(q(d0 * 60, v))} min`], `${d0} ÷ ${v} × 60`]; },
    ],
  } },

  "malin-stats": { base: "stats", levels: {
    1: [
      (r, c) => { const m = r.int(5, 15), d = r.int(1, 4); return [c.t(`Moyenne de ${m - d} ; ${m} ; ${m + d}`, `Mean of ${m - d}, ${m}, ${m + d}`), m, c.t("Les écarts autour du milieu s'annulent.", "The gaps around the middle cancel out."), [`${m}`], `(${m - d} + ${m} + ${m + d})/3`]; },
      (r, c) => { const xs = distinct2(r, 5).sort((a, b) => a - b), sh = r.shuffle(xs); return [c.t(`Médiane de ${sh.join(" ; ")}`, `Median of ${sh.join(", ")}`), xs[2]!, c.t("Range les valeurs : la médiane est celle du milieu.", "Put the values in order: the median is the middle one."), [xs.join(" ; ")], `${xs[2]}`]; },
      (r, c) => { const xs = distinct2(r, 4), m = Math.max(...xs), n = Math.min(...xs); return [c.t(`Étendue de ${xs.join(" ; ")}`, `Range of ${xs.join(", ")}`), m - n, c.t("Étendue : plus grande valeur moins plus petite.", "Range: largest minus smallest."), [`${m} − ${n} = ${m - n}`], `${m} − ${n}`]; },
    ],
    2: [
      (r, c) => { const b = 10 * r.int(5, 20), d = [r.int(-4, 4), r.int(-4, 4), r.int(-4, 4)]; d.push(-d[0]! - d[1]! - d[2]!); return [c.t(`Moyenne de ${d.map((x) => b + x).join(" ; ")}`, `Mean of ${d.map((x) => b + x).join(", ")}`), b, c.t(`Prends ${b} comme base : les écarts ${d.map(z).join(", ")} s'annulent.`, `Use ${b} as a base: the gaps ${d.map(z).join(", ")} cancel out.`), [`${b}`], `(${d.map((x) => b + x).join(" + ")})/4`]; },
      (r, c) => { const n = r.int(3, 8), m = r.int(8, 15), x = r.int(5, 18); return [c.t(`${n} notes ont pour moyenne ${m}. On ajoute la note ${x}. Nouvelle somme ?`, `${n} marks have mean ${m}. The mark ${x} is added. New total?`), n * m + x, c.t("Somme = moyenne × effectif.", "Total = mean × number of values."), [`${n} × ${m} + ${x} = ${n * m + x}`], `${n} × ${m} + ${x}`]; },
      (r, c) => { const m = r.int(10, 15), n = r.int(3, 6), T = m * n; return [c.t(`${n} élèves ont une moyenne de ${m}. Somme de leurs notes ?`, `${n} students have a mean mark of ${m}. Total of their marks?`), T, c.t("Somme = moyenne × effectif.", "Total = mean × number."), [`${m} × ${n} = ${T}`], `${m} × ${n}`]; },
    ],
    3: [
      (r, c) => { const m = r.int(8, 14), k = r.int(2, 5), a = r.int(1, 6); return [c.t(`Une série a pour moyenne ${m}. On multiplie chaque valeur par ${k} puis on ajoute ${a}. Nouvelle moyenne ?`, `A data set has mean ${m}. Each value is multiplied by ${k}, then ${a} is added. New mean?`), k * m + a, c.t("La moyenne suit les mêmes opérations que les valeurs.", "The mean follows the same operations as the values."), [`${k} × ${m} + ${a} = ${k * m + a}`], `${k} × ${m} + ${a}`]; },
      (r, c) => { const a = r.int(8, 14), b = r.int(8, 14), na = r.int(1, 4), nb = r.int(1, 4), S = a * na + b * nb; return [c.t(`Moyenne pondérée : note ${a} (coefficient ${na}) et note ${b} (coefficient ${nb})`, `Weighted mean: mark ${a} (weight ${na}) and mark ${b} (weight ${nb})`), q(S, na + nb), c.t("Somme des notes × coefficients, divisée par la somme des coefficients.", "Sum of marks × weights, divided by the sum of the weights."), [`(${a} × ${na} + ${b} × ${nb}) ÷ ${na + nb} = ${c.dec(q(S, na + nb)).length < 7 ? c.dec(q(S, na + nb)) : fq(q(S, na + nb))}`], `(${a} × ${na} + ${b} × ${nb})/${na + nb}`]; },
    ],
  } },

  "malin-probas": { base: "proba", levels: {
    1: [
      (r, c) => { const p = q(r.int(1, 9), 10); return [c.t(`P(A) = ${c.dec(p)}. P(contraire de A) ?`, `P(A) = ${c.dec(p)}. P(not A)?`), q(1).sub(p), c.t("A et son contraire se partagent 1.", "A and not A share 1 between them."), [`1 − ${c.dec(p)} = ${c.dec(q(1).sub(p))}`], `1 − ${p.toNumber()}`]; },
      (r, c) => { const n = r.int(1, 4); return [c.t(`On lance une pièce ${n} fois. Probabilité d'obtenir pile à chaque fois ?`, `A coin is tossed ${n} times. Probability of heads every time?`), q(1, 2 ** n), c.t("Une chance sur deux à chaque lancer : on multiplie.", "One chance in two each toss: multiply."), [`(1/2)${sup(n)} = 1/${2 ** n}`], `1/2^${n}`]; },
    ],
    2: [
      (r, c) => { const s = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), ways = 6 - Math.abs(7 - s); return [c.t(`Deux dés : probabilité que la somme fasse ${s} ?`, `Two dice: probability that the total is ${s}?`), q(ways, 36), c.t("36 cas ; 7 est la somme la plus probable (6 façons).", "36 outcomes; 7 is the most likely total (6 ways)."), [c.t(`${ways} façons sur 36`, `${ways} ways out of 36`), fq(q(ways, 36))], `${ways}/36`]; },
      (r, c) => { const a = q(r.int(1, 9), 10), b = q(r.int(1, 9), 10); return [c.t(`A et B indépendants, P(A) = ${c.dec(a)}, P(B) = ${c.dec(b)}. P(A et B) ?`, `A and B independent, P(A) = ${c.dec(a)}, P(B) = ${c.dec(b)}. P(A and B)?`), a.mul(b), c.t("Indépendants : on multiplie.", "Independent: multiply."), [`${c.dec(a)} × ${c.dec(b)} = ${c.dec(a.mul(b))}`], `${a.toNumber()} × ${b.toNumber()}`]; },
    ],
    3: [
      (r, c) => { const n = r.int(2, 4), p = q(5, 6); return [c.t(`On lance un dé ${n} fois. Probabilité d'avoir au moins un 6 ?`, `A dice is rolled ${n} times. Probability of at least one 6?`), q(1).sub(q(5 ** n, 6 ** n)), c.t("« Au moins un » : 1 moins la probabilité de n'en avoir aucun.", "\"At least one\": 1 minus the probability of none."), [`1 − (5/6)${sup(n)} = ${fq(q(1).sub(q(5 ** n, 6 ** n)))}`], `1 − (5/6)^${n}`]; },
      (r, c) => { const a = q(r.int(2, 6), 10), b = q(r.int(2, 6), 10), i = q(r.int(1, 2), 10); return [c.t(`P(A) = ${c.dec(a)}, P(B) = ${c.dec(b)}, P(A et B) = ${c.dec(i)}. P(A ou B) ?`, `P(A) = ${c.dec(a)}, P(B) = ${c.dec(b)}, P(A and B) = ${c.dec(i)}. P(A or B)?`), a.add(b).sub(i), c.t("On ajoute, puis on retire ce qu'on a compté deux fois.", "Add, then remove what was counted twice."), [`${c.dec(a)} + ${c.dec(b)} − ${c.dec(i)} = ${c.dec(a.add(b).sub(i))}`], `${a.toNumber()} + ${b.toNumber()} − ${i.toNumber()}`]; },
      (r, c) => { const pa = q(r.int(2, 8), 10), pb = q(r.pick([1, 2, 4, 5]), 10); return [c.t(`P(A) = ${c.dec(pa)} et P(B sachant A) = ${c.dec(pb)}. P(A et B) ?`, `P(A) = ${c.dec(pa)} and P(B given A) = ${c.dec(pb)}. P(A and B)?`), pa.mul(pb), c.t("On multiplie le long de la branche de l'arbre.", "Multiply along the branch of the tree."), [`${c.dec(pa)} × ${c.dec(pb)} = ${c.dec(pa.mul(pb))}`], `${pa.toNumber()} × ${pb.toNumber()}`]; },
    ],
  } },

  "malin-divisibilite": { base: "divisibilite", levels: {
    1: [
      (r, c) => { const n = r.int(100, 99999); return [c.t(`Reste de ${c.n(n)} divisé par 10`, `Remainder when ${c.n(n)} is divided by 10`), n % 10, c.t("Le reste par 10 est le chiffre des unités.", "The remainder by 10 is the units digit."), [`${n % 10}`], `${n % 10}`]; },
      (r, c) => { const n = r.int(100, 99999); return [c.t(`Reste de ${c.n(n)} divisé par 5`, `Remainder when ${c.n(n)} is divided by 5`), n % 5, c.t("Regarde seulement le chiffre des unités.", "Look only at the units digit."), [`${n % 10} → ${n % 5}`], `${n % 5}`]; },
    ],
    2: [
      (r, c) => { const n = r.int(1000, 999999); return [c.t(`Reste de ${c.n(n)} divisé par 9`, `Remainder when ${c.n(n)} is divided by 9`), n % 9, c.t("Additionne les chiffres, puis recommence : le reste par 9 reste le même.", "Add the digits, and again: the remainder by 9 stays the same."), [c.t(`Somme des chiffres : ${[...String(n)].reduce((s, x) => s + +x, 0)}`, `Digit sum: ${[...String(n)].reduce((s, x) => s + +x, 0)}`)], `${n % 9}`]; },
      (r, c) => { const n = r.int(1000, 999999); return [c.t(`Reste de ${c.n(n)} divisé par 4`, `Remainder when ${c.n(n)} is divided by 4`), n % 4, c.t("Seuls les deux derniers chiffres comptent.", "Only the last two digits matter."), [`${n % 100} → ${n % 4}`], `${n % 4}`]; },
      (r, c) => { const n = r.int(1000, 999999); return [c.t(`Reste de ${c.n(n)} divisé par 3`, `Remainder when ${c.n(n)} is divided by 3`), n % 3, c.t("Somme des chiffres, puis son reste par 3.", "Digit sum, then its remainder by 3."), [c.t(`Somme des chiffres : ${[...String(n)].reduce((s, x) => s + +x, 0)}`, `Digit sum: ${[...String(n)].reduce((s, x) => s + +x, 0)}`)], `${n % 3}`]; },
    ],
    3: [
      (r, c) => { const n = r.int(1000, 999999); return [c.t(`Reste de ${c.n(n)} divisé par 8`, `Remainder when ${c.n(n)} is divided by 8`), n % 8, c.t("Seuls les trois derniers chiffres comptent.", "Only the last three digits matter."), [`${n % 1000} → ${n % 8}`], `${n % 8}`]; },
      (r, c) => { const n = r.int(1000, 99999); return [c.t(`Reste de ${c.n(n)} divisé par 11`, `Remainder when ${c.n(n)} is divided by 11`), n % 11, c.t("Somme alternée des chiffres en partant des unités : plus, moins, plus, moins.", "Alternating digit sum from the units: plus, minus, plus, minus."), [`${n % 11}`], `${n % 11}`]; },
    ],
  } },

  "malin-notation": { base: "notation-scientifique", levels: {
    1: [
      (r, c) => { const a = r.int(11, 99), k = r.int(2, 5); return [`${c.dec(q(a, 10))} × 10${sup(k)}`, (a * 10 ** k) / 10, c.t(`× 10${sup(k)} : la virgule avance de ${k} rangs.`, `× 10${sup(k)}: the decimal point moves ${k} places right.`), [c.n((a * 10 ** k) / 10)], `${a / 10} × 10^${k}`]; },
      (r, c) => { const k = r.int(2, 6), a = r.int(2, 9); return [c.t(`${c.n(a * 10 ** k)} = ${a} × 10ⁿ. n = ?`, `${c.n(a * 10 ** k)} = ${a} × 10ⁿ. n = ?`), k, c.t("Compte les zéros après le premier chiffre.", "Count the zeros after the first digit."), [`${k}`], `${k}`]; },
    ],
    2: [
      (r, c) => { const k = r.int(2, 5), a = r.int(11, 99); return [c.t(`${c.dec(q(a, 10 ** (k + 1)))} = ${c.dec(q(a, 10))} × 10ⁿ. n = ?`, `${c.dec(q(a, 10 ** (k + 1)))} = ${c.dec(q(a, 10))} × 10ⁿ. n = ?`), -k, c.t("Petit nombre : l'exposant est négatif, autant de rangs que la virgule recule.", "Small number: the power is negative, as many places as the point moves."), [`n = ${z(-k)}`], `−${k}`]; },
      (r, c) => { const a = r.int(2, 4), b = r.int(2, 4), m = r.int(2, 5), n = r.int(2, 5); return [`(${a} × 10${sup(m)}) × (${b} × 10${sup(n)})`, a * b * 10 ** (m + n), c.t("Multiplie les nombres devant, ajoute les exposants.", "Multiply the front numbers, add the powers."), [`${a * b} × 10${sup(m + n)}`], `${a * b} × 10^${m + n}`]; },
    ],
    3: [
      (r, c) => { const a = r.pick([6, 8, 9]), b = r.pick([2, 3]), m = r.int(5, 9), n = r.int(1, 4); return [`(${a} × 10${sup(m)}) ÷ (${b} × 10${sup(n)})`, q(a, b).mul(q(10 ** (m - n))), c.t("Divise les nombres devant, soustrais les exposants.", "Divide the front numbers, subtract the powers."), [`${fq(q(a, b))} × 10${sup(m - n)}`], `${a}/${b} × 10^${m - n}`]; },
      (r, c) => { const a = r.int(2, 9), m = r.int(2, 6); return [c.t(`(${a} × 10${sup(m)})² = ? (écriture décimale)`, `(${a} × 10${sup(m)})² = ? (as a whole number)`), a * a * 10 ** (2 * m), c.t("On met au carré le nombre devant et on double l'exposant.", "Square the front number and double the power."), [`${a * a} × 10${sup(2 * m)}`], `${a * a} × 10^${2 * m}`]; },
    ],
  } },

  "malin-logarithmes": { base: "logarithmes", levels: {
    1: [
      (r, c) => { const k = r.int(1, 6); return [`log₁₀(${c.n(10 ** k)})`, k, c.t("log₁₀ d'une puissance de 10 : compte les zéros.", "log₁₀ of a power of 10: count the zeros."), [`10${sup(k)}`], `${k}`]; },
      (r, c) => { const k = r.int(1, 8); return [`log₂(${2 ** k})`, k, c.t("Combien de fois 2 se multiplie-t-il pour faire ce nombre ?", "How many 2s multiply to make this number?"), [`2${sup(k)} = ${2 ** k}`], `${k}`]; },
    ],
    2: [
      (r, c) => { const b = r.pick([2, 3, 5]), k = r.int(1, 4); return [`log${["", "", "₂", "₃", "", "₅"][b]}(1/${b ** k})`, -k, c.t("Un inverse donne un logarithme négatif.", "A reciprocal gives a negative logarithm."), [`1/${b ** k} = ${b}${sup(-k)}`], `−${k}`]; },
      (r, c) => { const a = r.int(2, 9), b = r.int(2, 9); return [`log₁₀(${a * 10}) + log₁₀(${b * 10}) − log₁₀(${a * b})`, 2, c.t("Somme de logs : log du produit. Différence : log du quotient.", "Sum of logs: log of the product. Difference: log of the quotient."), [`log₁₀(${a * b * 100}/${a * b}) = log₁₀ 100 = 2`], `2`]; },
    ],
    3: [
      (r, c) => { const [b, n] = r.pick([[4, 2], [8, 3], [9, 2], [27, 3], [16, 4]] as const), root = Math.round(b ** (1 / n)); return [`log${b === 4 ? "₄" : b === 8 ? "₈" : b === 9 ? "₉" : b === 27 ? "₂₇" : "₁₆"}(${root})`, q(1, n), c.t(`${root} est la racine ${n}-ième de ${b}.`, `${root} is the ${n}th root of ${b}.`), [`${b}^(1/${n}) = ${root}`], `1/${n}`]; },
      (r, c) => { const m = r.int(1, 5), n = r.int(1, 5); return [`log₂(${2 ** m}) + log₂(${2 ** n})`, m + n, c.t("Chaque log₂ compte les facteurs 2.", "Each log₂ counts the factors of 2."), [`${m} + ${n} = ${m + n}`], `${m} + ${n}`]; },
      (r, c) => { const k = r.int(2, 9); return [`log₁₀(${k}) + log₁₀(${c.n(10 ** 3 / (k % 2 === 0 ? 1 : 1))}) − log₁₀(${k})`, 3, c.t("Les deux log₁₀ de même nombre s'annulent.", "The two equal logs cancel out."), ["3"], "3"]; },
    ],
  } },

  "malin-congruences": { base: "congruences", levels: {
    1: [
      (r, c) => { const n = r.int(10, 99); return [c.t(`Chiffre des unités de 5${sup(n)}`, `Units digit of 5${sup(n)}`), 5, c.t("Toute puissance de 5 finit par 5.", "Every power of 5 ends in 5."), ["5"], "5"]; },
      (r, c) => { const n = r.int(10, 99); return [c.t(`Chiffre des unités de 6${sup(n)}`, `Units digit of 6${sup(n)}`), 6, c.t("Toute puissance de 6 finit par 6.", "Every power of 6 ends in 6."), ["6"], "6"]; },
      (r, c) => { const n = r.int(10, 99); return [c.t(`Chiffre des unités de 1${sup(n)} + 10${sup(2)}`, `Units digit of 1${sup(n)} + 10${sup(2)}`), 1, c.t("1ⁿ = 1 et 100 finit par 0.", "1ⁿ = 1 and 100 ends in 0."), ["1"], "1"]; },
    ],
    2: [
      (r, c) => { const b = r.pick([2, 3, 7, 8]), n = r.int(10, 99), cyc = [1, 2, 3, 4].map((k) => b ** k % 10), v = cyc[(n - 1) % 4]!; return [c.t(`Chiffre des unités de ${b}${sup(n)}`, `Units digit of ${b}${sup(n)}`), v, c.t(`Les unités des puissances de ${b} tournent par 4 : ${cyc.join(", ")}.`, `The units digits of powers of ${b} cycle every 4: ${cyc.join(", ")}.`), [c.t(`${n} = 4 × ${Math.floor(n / 4)} + ${n % 4}`, `${n} = 4 × ${Math.floor(n / 4)} + ${n % 4}`), `${v}`], `${v}`]; },
      (r, c) => { const n = r.int(10, 99); return [c.t(`Reste de 9${sup(n)} divisé par 8`, `Remainder when 9${sup(n)} is divided by 8`), 1, c.t("9 ≡ 1 [8], donc 9ⁿ ≡ 1ⁿ = 1.", "9 ≡ 1 mod 8, so 9ⁿ ≡ 1ⁿ = 1."), ["1"], "1"]; },
    ],
    3: [
      (r, c) => { const n = r.int(10, 99); return [c.t(`Reste de 10${sup(n)} divisé par 11 (0 ou 1, ou 10)`, `Remainder when 10${sup(n)} is divided by 11 (0, 1 or 10)`), n % 2 ? 10 : 1, c.t("10 ≡ −1 [11] : 10ⁿ ≡ (−1)ⁿ.", "10 ≡ −1 mod 11: 10ⁿ ≡ (−1)ⁿ."), [n % 2 ? "−1 ≡ 10" : "1"], n % 2 ? "10" : "1"]; },
      (r, c) => { const k = r.int(2, 6), n = r.int(10, 60); return [c.t(`Reste de ${k * 7 + 1}${sup(n)} divisé par 7`, `Remainder when ${k * 7 + 1}${sup(n)} is divided by 7`), 1, c.t(`${k * 7 + 1} ≡ 1 [7].`, `${k * 7 + 1} ≡ 1 mod 7.`), ["1"], "1"]; },
    ],
  } },

  "malin-interets": { base: "interets", levels: {
    1: [
      (r, c) => { const C = 10000 * r.int(1, 50), t = r.int(2, 10), n = r.int(1, 5); return [c.t(`Intérêts simples de ${c.fcfa(C)} placés à ${t} % pendant ${n} ans`, `Simple interest on ${c.fcfa(C)} at ${t}% for ${n} years`), (C * t * n) / 100, c.t(`1 % de ${c.n(C)}, c'est ${c.n(C / 100)} : multiplie par le taux et par les années.`, `1% of ${c.n(C)} is ${c.n(C / 100)}: multiply by the rate and the years.`), [`${c.n(C / 100)} × ${t} × ${n} = ${c.n((C * t * n) / 100)}`], `${C} × ${t} × ${n}/100`]; },
      (r, c) => { const C = 1000 * r.int(10, 300), t = r.pick([10, 20, 5, 50]); return [c.t(`Intérêts d'un an sur ${c.fcfa(C)} à ${t} %`, `One year's interest on ${c.fcfa(C)} at ${t}%`), (C * t) / 100, c.t(`${t} %, c'est ${t === 10 ? "÷ 10" : t === 20 ? "÷ 5" : t === 5 ? "÷ 20" : "÷ 2"}.`, `${t}% means ${t === 10 ? "÷ 10" : t === 20 ? "÷ 5" : t === 5 ? "÷ 20" : "÷ 2"}.`), [c.n((C * t) / 100)], `${C} × ${t}/100`]; },
      (r, c) => { const I = 1000 * r.int(2, 50), n = r.int(2, 5); return [c.t(`Un placement rapporte ${c.fcfa(I)} d'intérêts simples par an. Intérêts sur ${n} ans ?`, `An investment earns ${c.fcfa(I)} simple interest a year. Interest over ${n} years?`), I * n, c.t("Intérêts simples : la même somme chaque année.", "Simple interest: the same amount every year."), [`${c.n(I)} × ${n} = ${c.n(I * n)}`], `${I} × ${n}`]; },
    ],
    2: [
      (r, c) => { const C = 100 * r.int(10, 500), t = r.pick([10, 20, 50]); return [c.t(`${c.fcfa(C)} à ${t} % d'intérêts composés pendant 2 ans : valeur acquise ?`, `${c.fcfa(C)} at ${t}% compound interest for 2 years: final value?`), (C * (100 + t) ** 2) / 10000, c.t(`Deux fois × ${c.dec(q(100 + t, 100))}.`, `Two lots of × ${c.dec(q(100 + t, 100))}.`), [`${c.n(C)} × ${c.dec(q(100 + t, 100))}² = ${c.n((C * (100 + t) ** 2) / 10000)}`], `${C} × (1 + ${t}/100)^2`]; },
      (r, c) => { const C = 1000 * r.int(10, 200), t = r.pick([2, 4, 5, 10]), n = r.int(2, 6); return [c.t(`Valeur acquise de ${c.fcfa(C)} à ${t} % d'intérêts simples pendant ${n} ans`, `Final value of ${c.fcfa(C)} at ${t}% simple interest for ${n} years`), C + (C * t * n) / 100, c.t("Capital + intérêts : C(1 + nt).", "Capital + interest: C(1 + nt)."), [`${c.n(C)} + ${c.n((C * t * n) / 100)} = ${c.n(C + (C * t * n) / 100)}`], `${C} × (1 + ${n} × ${t}/100)`]; },
    ],
    3: [
      (r, c) => { const t = r.pick([1, 2, 4, 8, 6, 9, 12]); return [c.t(`Règle de 72 : à ${t} % par an, en combien d'années un capital double-t-il, environ ?`, `Rule of 72: at ${t}% a year, roughly how many years does money take to double?`), 72 / t, c.t("72 divisé par le taux donne la durée de doublement.", "72 divided by the rate gives the doubling time."), [`72 ÷ ${t} = ${72 / t}`], `72 ÷ ${t}`]; },
      (r, c) => { const C = 100 * r.int(10, 300), t = r.pick([10, 20]), n = 3; return [c.t(`${c.fcfa(C)} à ${t} % d'intérêts composés pendant ${n} ans : valeur acquise ?`, `${c.fcfa(C)} at ${t}% compound interest for ${n} years: final value?`), q(C * (100 + t) ** 3, 1e6), c.t(`Trois fois × ${c.dec(q(100 + t, 100))}.`, `Three lots of × ${c.dec(q(100 + t, 100))}.`), [c.dec(q(C * (100 + t) ** 3, 1e6))], `${C} × (1 + ${t}/100)^3`]; },
    ],
  } },
} satisfies Record<string, Topic>;

/** Indice écrit en petits chiffres : u₁₂. */
const sub = (n: number) => [...String(n)].map((x) => "₀₁₂₃₄₅₆₇₈₉"[Number(x)]).join("");
/** Cinq valeurs entières distinctes. */
function distinct2(r: Rng, k: number): number[] { const s = new Set<number>(); while (s.size < k) s.add(r.int(1, 20)); return [...s]; }

export type MalinName = keyof typeof TOPICS;
export const MALIN_BASE = Object.fromEntries(Object.entries(TOPICS).map(([k, v]) => [k, v.base])) as Record<MalinName, BaseName>;

/** Un niveau tire aussi dans les formes du niveau d'en dessous : plus de variété d'une partie à l'autre. */
const make = (t: Topic): Gen => (r, d, c) => {
  const pool = d === 1 ? t.levels[1] : [...t.levels[(d - 1) as 1 | 2], ...t.levels[d]];
  const [text, v, trick, steps] = r.pick(pool)(r, c);
  return { statement: text.endsWith("?") ? text : `${text} = ?`, question: c.t("Calcule de tête, avec l'astuce.", "Work it out in your head, with the trick."), input: "number", spec: num(v, { decimal: true }), solution: [...steps, trick], hints: [trick] };
};
export const malinGens = Object.fromEntries(Object.entries(TOPICS).map(([k, t]) => [k, make(t as Topic)])) as Record<MalinName, Gen>;
