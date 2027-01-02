/** Calcul mental et ordres de grandeur : on apprend une stratégie, pas seulement un résultat. */
import { type Gen, choice, num, q } from "./core";

export const mental = {
  /** Chaque question se fait de tête avec une astuce ; la correction la montre. */
  "calcul-mental": (r, d, c) => {
    const ask = c.t("Calcule de tête.", "Work it out in your head.");
    const S: Record<1 | 2 | 3, (() => [text: string, v: number, trick: string, steps: string[]])[]> = {
      1: [
        () => { const a = r.int(6, 9), b = r.int(3, 9); return [`${a} × ${b}`, a * b, c.t("Appuie-toi sur une table que tu connais : × 5, puis complète.", "Lean on a table you know: × 5, then add the rest."), [`${a} × ${b} = ${a} × ${b - 1} + ${a}`, `${a * (b - 1)} + ${a} = ${a * b}`]]; },
        () => { const a = 10 * r.int(1, 8) + r.int(1, 9); return [`100 − ${a}`, 100 - a, c.t("Complète à la dizaine, puis à 100.", "Go up to the next ten, then to 100."), [c.t(`De ${a} à ${Math.ceil(a / 10) * 10} : ${Math.ceil(a / 10) * 10 - a}`, `From ${a} to ${Math.ceil(a / 10) * 10}: ${Math.ceil(a / 10) * 10 - a}`), c.t(`De ${Math.ceil(a / 10) * 10} à 100 : ${100 - Math.ceil(a / 10) * 10}`, `From ${Math.ceil(a / 10) * 10} to 100: ${100 - Math.ceil(a / 10) * 10}`), `100 − ${a} = ${100 - a}`]]; },
        () => { const a = r.int(14, 67); return [`${a} + 9`, a + 9, c.t("Ajoute 10, puis enlève 1.", "Add 10, then take away 1."), [`${a} + 10 − 1`, `${a + 10} − 1 = ${a + 9}`]]; },
        () => { const a = r.int(23, 98), b = r.pick([9, 19, 29]); return [`${a + b} − ${b}`, a, c.t(`Enlever ${b}, c'est enlever ${b + 1} puis rajouter 1.`, `Taking away ${b} is taking away ${b + 1}, then adding 1.`), [`${a + b} − ${b + 1} = ${a - 1}`, `${a - 1} + 1 = ${a}`]]; },
        () => { const a = r.int(2, 9) * 10, b = r.int(2, 9); return [`${a} × ${b}`, a * b, c.t("Calcule sans le zéro, puis remets-le.", "Work it out without the zero, then put it back."), [`${a / 10} × ${b} = ${(a / 10) * b}`, `${(a / 10) * b} × 10 = ${a * b}`]]; },
        () => { const a = r.int(11, 49), b = r.int(11, 49); return [`${a} + ${b}`, a + b, c.t("Dizaines avec dizaines, unités avec unités.", "Tens with tens, units with units."), [`${a - (a % 10)} + ${b - (b % 10)} = ${a - (a % 10) + b - (b % 10)}`, `${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}`, `${a + b}`]]; },
        () => { const b = r.int(3, 9), a = b * r.int(3, 12); return [`${a} ÷ ${b}`, a / b, c.t("Cherche dans la table : quel nombre fois le diviseur donne le dividende ?", "Use the table: which number times the divisor gives the dividend?"), [`${b} × ${a / b} = ${a}`]]; },
        () => { const a = 20 * r.int(1, 4) + 2 * r.int(1, 4) + r.pick([0, 10]); return [`${a} ÷ 2`, a / 2, c.t("Coupe les dizaines et les unités en deux, séparément.", "Halve the tens and the units separately."), [`${a} = ${Math.floor(a / 10) * 10} + ${a % 10}`, `${(Math.floor(a / 10) * 10) / 2} + ${(a % 10) / 2} = ${a / 2}`]]; },
      ],
      2: [
        () => { const a = 4 * r.int(3, 16); return [`${a} × 25`, a * 25, c.t("× 25, c'est ÷ 4 puis × 100.", "× 25 is ÷ 4, then × 100."), [`${a} ÷ 4 = ${a / 4}`, `${a / 4} × 100 = ${c.n(a * 25)}`]]; },
        () => { const a = r.int(12, 45); return [`${a} × 9`, a * 9, c.t("× 9, c'est × 10 moins une fois le nombre.", "× 9 is × 10 minus the number once."), [`${a} × 10 = ${a * 10}`, `${a * 10} − ${a} = ${a * 9}`]]; },
        () => { const t = r.int(1, 8), u = r.int(1, 9 - t), a = 10 * t + u; return [`${a} × 11`, a * 11, c.t("× 11 : écarte les deux chiffres et glisse leur somme au milieu.", "× 11: pull the two digits apart and slip their sum in between."), [`${t} + ${u} = ${t + u}`, `${a} × 11 = ${a * 11}`]]; },
        () => { const a = 2 * r.int(8, 45); return [`${a} × 5`, a * 5, c.t("× 5, c'est la moitié de × 10.", "× 5 is half of × 10."), [`${a} × 10 = ${a * 10}`, `${a * 10} ÷ 2 = ${a * 5}`]]; },
        () => { const a = r.int(12, 49); return [`${a} × 4`, a * 4, c.t("× 4, c'est doubler deux fois.", "× 4 is doubling twice."), [`${a} × 2 = ${a * 2}`, `${a * 2} × 2 = ${a * 4}`]]; },
        () => { const a = r.int(12, 45); return [`${a} × 99`, a * 99, c.t("× 99, c'est × 100 moins une fois le nombre.", "× 99 is × 100 minus the number once."), [`${a} × 100 = ${c.n(a * 100)}`, `${c.n(a * 100)} − ${a} = ${c.n(a * 99)}`]]; },
        () => { const a = 8 * r.int(3, 25); return [`${a} ÷ 8`, a / 8, c.t("÷ 8, c'est la moitié trois fois.", "÷ 8 is halving three times."), [`${a} ÷ 2 = ${a / 2}`, `${a / 2} ÷ 2 = ${a / 4}`, `${a / 4} ÷ 2 = ${a / 8}`]]; },
        () => { const a = r.int(102, 998), b = r.pick([98, 99, 198, 199]); return [`${a} + ${b}`, a + b, c.t(`Ajoute ${Math.ceil(b / 100) * 100}, puis retire la différence.`, `Add ${Math.ceil(b / 100) * 100}, then take off the difference.`), [`${a} + ${Math.ceil(b / 100) * 100} = ${a + Math.ceil(b / 100) * 100}`, `${a + Math.ceil(b / 100) * 100} − ${Math.ceil(b / 100) * 100 - b} = ${a + b}`]]; },
        () => { const a = r.int(23, 79), b = r.pick([19, 29, 39, 49]); return [`${a} + ${b}`, a + b, c.t(`Ajoute ${b + 1}, puis enlève 1.`, `Add ${b + 1}, then take away 1.`), [`${a} + ${b + 1} = ${a + b + 1}`, `${a + b + 1} − 1 = ${a + b}`]]; },
      ],
      3: [
        () => { const t = r.int(1, 9), a = 10 * t + 5; return [`${a}²`, a * a, c.t("Carré d'un nombre qui finit par 5 : dizaine × (dizaine + 1), puis écris 25.", "Square of a number ending in 5: tens × (tens + 1), then write 25."), [`${t} × ${t + 1} = ${t * (t + 1)}`, `${a}² = ${c.n(a * a)}`]]; },
        () => { const m = 10 * r.int(2, 9), k = r.int(1, 4); return [`${m - k} × ${m + k}`, m * m - k * k, c.t("(a − b)(a + b) = a² − b² : cherche le nombre du milieu.", "(a − b)(a + b) = a² − b²: look for the number in the middle."), [`${m}² − ${k}²`, `${c.n(m * m)} − ${k * k} = ${c.n(m * m - k * k)}`]]; },
        () => { const p = r.pick([5, 15, 25, 75]), n = 40 * r.int(2, 20); return [c.t(`${p} % de ${n}`, `${p}% of ${n}`), (p * n) / 100, p === 25 || p === 75 ? c.t("25 %, c'est le quart ; 75 %, trois quarts.", "25% is a quarter; 75% is three quarters.") : c.t("Pars de 10 %, puis prends la moitié pour 5 %.", "Start from 10%, then halve it for 5%."), p === 25 || p === 75 ? [`${n} ÷ 4 = ${n / 4}`, ...(p === 75 ? [`3 × ${n / 4} = ${(3 * n) / 4}`] : [`25 % : ${n / 4}`])] : [`10 % : ${n / 10} ; 5 % : ${n / 20}`, ...(p === 15 ? [`${n / 10} + ${n / 20} = ${(15 * n) / 100}`] : [`${n / 10} ÷ 2 = ${n / 20}`])]]; },
        () => { const a = 8 * r.int(2, 12); return [`${a} × 125`, a * 125, c.t("× 125, c'est ÷ 8 puis × 1 000.", "× 125 is ÷ 8, then × 1,000."), [`${a} ÷ 8 = ${a / 8}`, `${a / 8} × ${c.n(1000)} = ${c.n(a * 125)}`]]; },
        () => { const m = r.int(2, 9), a = 10 * m + r.pick([1, 9]); return [`${a}²`, a * a, c.t(`Écris ${a} = ${10 * m} ${a % 10 === 1 ? "+" : "−"} 1, puis (a ± b)² = a² ± 2ab + b².`, `Write ${a} = ${10 * m} ${a % 10 === 1 ? "+" : "−"} 1, then (a ± b)² = a² ± 2ab + b².`), [`${(10 * m) ** 2} ${a % 10 === 1 ? "+" : "−"} ${20 * m} + 1 = ${c.n(a * a)}`]]; },
        () => { const a = r.int(11, 39), b = r.int(2, 9); return [`${a} × ${b} + ${a} × ${10 - b}`, a * 10, c.t("Mets le facteur commun en évidence : a × b + a × c = a × (b + c).", "Take out the common factor: a × b + a × c = a × (b + c)."), [`${a} × (${b} + ${10 - b}) = ${a} × 10 = ${a * 10}`]]; },
        () => { const a = 25 * r.int(2, 16), b = 4 * r.int(2, 9); return [`${a} × ${b}`, a * b, c.t("Fais apparaître 25 × 4 = 100.", "Make 25 × 4 = 100 appear."), [`${a / 25} × ${b / 4} × 100 = ${c.n(a * b)}`]]; },
      ],
    };
    const [text, v, trick, steps] = r.pick(d === 1 ? S[1] : [...S[(d - 1) as 1 | 2], ...S[d]])();
    return { statement: `${text} = ?`, question: ask, input: "number", spec: num(v), solution: [...steps, trick], hints: [trick] };
  },

  /** Choisir le bon ordre de grandeur : un filet contre les erreurs de calcul et de calculatrice. */
  estimation: (r, d, c) => {
    const kind = d === 1 ? "somme" : d === 2 ? r.pick(["somme", "produit", "quotient"] as const) : r.pick(["decimal", "produit", "quotient"] as const);
    let text: string, near: string, v: number;
    if (kind === "somme") { const a = 100 * r.int(2, 8), b = 100 * r.int(1, 9), x = r.nz(-9, 9), y = r.nz(-9, 9); text = `${a + x} + ${b + y}`; near = `${a} + ${b}`; v = a + b; }
    else if (kind === "produit") { const a = 10 * r.int(2, 9), b = (d === 3 ? 100 : 10) * r.int(2, 9), x = r.pick([-2, -1, 1, 2]), y = r.pick([-2, -1, 1, 2]); text = `${a + x} × ${b + y}`; near = `${a} × ${b}`; v = a * b; }
    else if (kind === "quotient") { const b = 10 * r.int(2, 6), k = 10 * r.int(2, 9), y = r.pick([-1, 1]); text = `${c.n(b * k + r.int(1, 9))} ÷ ${b + y}`; near = `${c.n(b * k)} ÷ ${b}`; v = k; }
    else { const a = 10 * r.int(3, 9) * 2, half = r.pick([true, false]); text = half ? `${c.dec(q(49, 100))} × ${a}` : `${c.dec(q(98, 100))} × ${a}`; near = half ? `${a} ÷ 2` : `1 × ${a}`; v = half ? a / 2 : a; }
    const ten = c.t("dix fois", "ten times");
    return {
      statement: `${text} = ?`, question: c.t("Sans poser l'opération, quel résultat est le plus proche ?", "Without written working, which result is closest?"),
      ...choice(r, c.n(v), [
        [c.n(v * 10), c.t(`${ten} trop grand : compte les zéros de ${near}.`, `${ten} too big: count the zeros in ${near}.`).replace(/^./, (x) => x.toUpperCase())],
        ...(v % 10 === 0 ? [[c.n(v / 10), c.t(`${ten} trop petit : compte les zéros de ${near}.`, `${ten} too small: count the zeros in ${near}.`).replace(/^./, (x) => x.toUpperCase())] as const] : []),
        [c.n(v * 2), c.t(`C'est le double : refais ${near} de tête.`, `That is double: do ${near} again in your head.`)],
      ]),
      solution: [`${text} ≈ ${near}`, `${near} = ${c.n(v)}`], hints: [c.t("Remplace chaque nombre par un nombre rond tout proche.", "Replace each number with a round number close to it.")],
    };
  },
} satisfies Record<string, Gen>;
