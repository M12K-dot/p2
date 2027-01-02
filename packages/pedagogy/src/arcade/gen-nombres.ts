/** Nombres et calcul : CM2 / Class 6, puis 6e-5e / Form 1-2. */
import { type Gen, NAMES, type Q, decimal, distinct, formatQ, gcd, lcm, multi, num, order, pairs, par, q, sort, z } from "./core";

const FR_POS = ["unités", "dizaines", "centaines", "unités de mille", "dizaines de mille", "centaines de mille", "unités de millions", "dizaines de millions"];
const EN_POS = ["units", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions", "ten millions"];
const irreducible = (r: import("./core").Rng, max: number): [number, number] => {
  for (;;) { const b = r.int(2, max), a = r.int(1, b - 1); if (gcd(a, b) === 1) return [a, b]; }
};
const F = (a: number, b: number) => `${a}/${b}`;

export const nombres = {
  /** Valeur d'un chiffre selon sa position ; au niveau 3, « nombre de ». */
  numeration: (r, d, c) => {
    const len = d === 1 ? r.int(4, 6) : r.int(7, 8);
    const N = Array.from({ length: len }, (_, i) => (i === 0 ? r.int(1, 9) : r.int(0, 9))).reduce((a, b) => a * 10 + b, 0);
    if (d < 3) {
      const p = r.int(d === 1 ? 1 : 3, len - 1);
      const digit = Math.floor(N / 10 ** p) % 10;
      return {
        statement: c.t(`On considère le nombre ${c.n(N)}.`, `Look at the number ${c.n(N)}.`),
        question: c.t(`Quel est son chiffre des ${FR_POS[p]} ?`, `Which digit is in the ${EN_POS[p]} place?`),
        input: "number", spec: num(digit),
        solution: [c.t(`On compte les rangs depuis la droite : ${FR_POS.slice(0, p + 1).join(", ")}.`, `Count the places from the right: ${EN_POS.slice(0, p + 1).join(", ")}.`), c.t(`Le chiffre des ${FR_POS[p]} est ${digit}.`, `The ${EN_POS[p]} digit is ${digit}.`)],
        hints: [c.t("Pars toujours de la droite, avec les unités.", "Always start from the right, with the units.")],
      };
    }
    const p = r.int(1, 4), count = Math.floor(N / 10 ** p);
    return {
      statement: c.t(`On considère le nombre ${c.n(N)}.`, `Look at the number ${c.n(N)}.`),
      question: c.t(`Combien contient-il de ${["", "dizaines", "centaines", "milliers", "dizaines de mille"][p]} entières ?`.replace("milliers entières", "milliers entiers"), `How many whole ${["", "tens", "hundreds", "thousands", "ten thousands"][p]} does it contain?`),
      input: "number", spec: num(count, { pit: [[Math.floor(N / 10 ** p) % 10, c.t("C'est le chiffre de ce rang. On demande combien il y en a en tout.", "That is the digit in that place. The question asks how many there are in all.")]] }),
      solution: [c.t(`On cherche combien de fois ${c.n(10 ** p)} tient dans ${c.n(N)}.`, `Find how many times ${c.n(10 ** p)} fits into ${c.n(N)}.`), c.t(`On supprime ${p === 1 ? "le dernier chiffre" : `les ${p} derniers chiffres`} : ${c.n(count)}.`, `Remove the last ${p === 1 ? "digit" : `${p} digits`}: ${c.n(count)}.`)],
      hints: [c.t("« Nombre de dizaines » n'est pas « chiffre des dizaines ».", "\"Number of tens\" is not the same as \"tens digit\".")],
    };
  },

  operations: (r, d, c) => {
    if (d === 3) {
      const b = r.int(12, 49), k = r.int(21, 140), rest = r.int(1, b - 1), a = b * k + rest;
      return {
        statement: c.t(`On pose la division euclidienne de ${c.n(a)} par ${b}.`, `Divide ${c.n(a)} by ${b} (whole-number division).`),
        question: c.t("Donne le quotient et le reste.", "Give the quotient and the remainder."),
        ...multi([["q", c.t("Quotient", "Quotient"), num(k, { pit: [[k + 1, c.t("C'est un de trop : ce quotient dépasse le nombre de départ.", "One too many: this quotient goes past the starting number.")], [rest, c.t("C'est le reste, pas le quotient.", "That is the remainder, not the quotient.")]] })], ["r", c.t("Reste", "Remainder"), num(rest, { pit: [[k, c.t("C'est le quotient, pas le reste.", "That is the quotient, not the remainder.")]] })]]),
        solution: [`${c.n(a)} = ${b} × ${k} + ${rest}`, c.t(`Le reste ${rest} est bien plus petit que ${b}.`, `The remainder ${rest} is smaller than ${b}, as it must be.`)],
        hints: [c.t("Le reste est toujours plus petit que le diviseur.", "The remainder is always smaller than the divisor.")],
      };
    }
    const kind = d === 1 ? r.pick(["+", "−"] as const) : r.pick(["×", "÷"] as const);
    let a = r.int(120, 9800), b = r.int(120, 9800), v: number;
    if (kind === "+") v = a + b;
    else if (kind === "−") { if (a === b) a++; [a, b] = [Math.max(a, b), Math.min(a, b)]; v = a - b; }
    else if (kind === "×") { a = r.int(23, 480); b = r.int(12, 96); v = a * b; }
    else { b = r.int(6, 48); v = r.int(14, 260); a = b * v; }
    const back = kind === "+" ? `${c.n(v)} − ${c.n(b)} = ${c.n(a)}` : kind === "−" ? `${c.n(v)} + ${c.n(b)} = ${c.n(a)}` : kind === "×" ? `${c.n(v)} ÷ ${c.n(b)} = ${c.n(a)}` : `${c.n(v)} × ${c.n(b)} = ${c.n(a)}`;
    return {
      statement: `${c.n(a)} ${kind} ${c.n(b)}`, question: c.t("Calcule.", "Work it out."), input: "number", spec: num(v),
      solution: [`${c.n(a)} ${kind} ${c.n(b)} = ${c.n(v)}`, c.t(`Vérification : ${back}.`, `Check: ${back}.`)],
      hints: [c.t("Cherche d'abord un ordre de grandeur.", "Start with a rough estimate."), c.t("Vérifie avec l'opération inverse.", "Check with the inverse operation.")],
    };
  },

  priorites: (r, d, c) => {
    let text: string, steps: string[], v: number, slip: number;
    if (d === 1) {
      const a = r.int(3, 40), b = r.int(2, 9), e = r.int(2, 9), m = r.pick([true, false]);
      v = m ? a + b * e : b * e + a; text = m ? `${a} + ${b} × ${e}` : `${b} × ${e} + ${a}`;
      slip = m ? (a + b) * e : b * (e + a);
      steps = [`${b} × ${e} = ${b * e}`, `${b * e} + ${a} = ${v}`];
    } else if (d === 2) {
      const x = r.int(5, 15), y = r.int(1, x - 2), b = r.int(2, 7), a = b * (x - y) + r.int(1, 30);
      v = a - b * (x - y); text = `${a} − ${b} × (${x} − ${y})`;
      slip = (a - b) * (x - y);
      steps = [`${x} − ${y} = ${x - y}`, `${b} × ${x - y} = ${b * (x - y)}`, `${a} − ${b * (x - y)} = ${v}`];
    } else {
      const a = r.int(2, 9), b = r.int(2, 9), e = r.int(3, 8), g = r.int(2, 9), k = r.int(2, 6);
      v = (a + b) * e - k; text = `(${a} + ${b}) × ${e} − ${g * k} ÷ ${g}`;
      slip = a + b * e - k;
      steps = [`${a} + ${b} = ${a + b}`, `${a + b} × ${e} = ${(a + b) * e}`, `${g * k} ÷ ${g} = ${k}`, `${(a + b) * e} − ${k} = ${v}`];
    }
    return {
      statement: text, question: c.t("Calcule en respectant les priorités.", "Work it out in the right order."), input: "number", spec: num(v, { pit: [[slip, c.t("Tu as calculé dans l'ordre de lecture. Les parenthèses, puis × et ÷, passent avant + et −.", "You worked in reading order. Brackets, then × and ÷, come before + and −.")]] }),
      solution: steps, hints: [c.t("Les parenthèses d'abord, puis × et ÷, puis + et −.", "Brackets first, then × and ÷, then + and −.")],
    };
  },

  "decimaux-ranger": (r, d, c) => {
    const u = r.int(1, 30);
    const den = [10, 100, 1000];
    const xs = distinct(r, d === 1 ? 4 : 5, () => {
      const p = d === 1 ? 1 : r.pick(d === 2 ? [10, 100] : [10, 100, 1000]);
      const D = d === 1 ? den[0]! : p;
      return q(u * D + r.int(1, D - 1), D);
    }, (x) => x.toString());
    const dir = r.pick(["asc", "desc"] as const);
    const o = order(r, xs.map((x) => [c.dec(x), x.toNumber()] as const), dir);
    return {
      statement: c.t("Voici des nombres décimaux.", "Here are some decimal numbers."),
      question: dir === "asc" ? c.t("Range-les du plus petit au plus grand.", "Put them in order, smallest first.") : c.t("Range-les du plus grand au plus petit.", "Put them in order, largest first."),
      input: o.input, spec: o.spec,
      solution: [c.t("On compare la partie entière, puis les dixièmes, puis les centièmes.", "Compare the whole part, then the tenths, then the hundredths."), o.sorted.join(dir === "asc" ? "  <  " : "  >  ")],
      hints: [c.t("Ajoute des zéros à droite pour avoir autant de chiffres partout : 3,5 = 3,50.", "Add zeros on the right so that all have the same length: 3.5 = 3.50.")],
    };
  },

  "decimaux-calcul": (r, d, c) => {
    let a: Q, b: Q, v: Q, op: string, hint: string;
    if (d === 1) {
      a = q(r.int(11, 990), 10); b = q(r.int(11, 990), 10); op = r.pick(["+", "−"]);
      if (op === "−" && a.cmp(b) < 0) [a, b] = [b, a];
      v = op === "+" ? a.add(b) : a.sub(b); hint = c.t("Aligne les virgules.", "Line up the decimal points.");
    } else if (d === 2) {
      a = q(r.int(105, 9999), r.pick([10, 100])); b = r.pick([q(10), q(100), q(1000), q(1, 10), q(1, 100)]); op = "×"; v = a.mul(b);
      hint = c.t("Multiplier par 0,1 revient à diviser par 10.", "Multiplying by 0.1 is the same as dividing by 10.");
    } else {
      do { a = q(r.int(12, 95), 10); b = q(r.int(12, 95), 10); } while (a.d === 1n || b.d === 1n); op = "×"; v = a.mul(b);
      hint = c.t("Calcule sans la virgule, puis place-la : 1 chiffre + 1 chiffre après la virgule.", "Multiply without the point, then place it: 1 + 1 decimal places.");
    }
    return {
      statement: `${c.dec(a)} ${op} ${c.dec(b)}`, question: c.t("Calcule.", "Work it out."), input: "number", spec: num(v, { decimal: true, pit: op === "×" ? [[v.mul(q(10)), c.t("La virgule est un rang trop à droite : compte les chiffres après la virgule.", "The point is one place too far right: count the decimal places.")], [v.div(q(10)), c.t("La virgule est un rang trop à gauche : compte les chiffres après la virgule.", "The point is one place too far left: count the decimal places.")]] : [[op === "+" ? a.sub(b) : a.add(b), c.t("Relis le signe de l'opération.", "Read the operation sign again.")]] }),
      solution: [`${c.dec(a)} ${op} ${c.dec(b)} = ${c.dec(v)}`], hints: [hint],
    };
  },

  "fraction-figure": (r, d, c) => {
    if (d === 3) {
      const [a, b] = irreducible(r, 6), k = r.int(2, 3), T = b * k;
      return {
        statement: c.t(`Une barre est partagée en ${T} parts égales.`, `A bar is cut into ${T} equal parts.`),
        question: c.t(`Combien de parts faut-il colorier pour en avoir ${F(a, b)} ?`, `How many parts must be shaded to show ${F(a, b)} of it?`),
        input: "number", spec: num(a * k, { pit: [[a, c.t("C'est le numérateur. Mais ici, une part de la fraction regroupe plusieurs cases.", "That is the numerator. But here one part of the fraction covers several boxes.")], [T - a * k, c.t("Tu as compté les cases qui restent blanches.", "You counted the boxes that stay white.")]] }), figure: { kind: "parts", total: T, shaded: 0, alt: c.t(`Barre de ${T} parts égales, aucune coloriée.`, `Bar of ${T} equal parts, none shaded.`) },
        solution: [`${T} ÷ ${b} = ${k}`, `${k} × ${a} = ${a * k}`], hints: [c.t(`Trouve d'abord combien de parts font 1/${b} de la barre.`, `First find how many parts make 1/${b} of the bar.`)],
      };
    }
    const [a0, b0] = irreducible(r, d === 1 ? 9 : 5), k = d === 1 ? 1 : r.int(2, 3), a = a0 * k, b = b0 * k;
    const figure = { kind: "parts" as const, total: b, shaded: a, alt: c.t(`Barre de ${b} parts égales dont ${a} coloriée${a > 1 ? "s" : ""}.`, `Bar of ${b} equal parts, ${a} shaded.`) };
    if (d === 1) return {
      statement: c.t("La barre entière vaut 1.", "The whole bar is worth 1."), question: c.t("Quelle fraction de la barre est coloriée ?", "What fraction of the bar is shaded?"), figure,
      input: "number", spec: num(q(a, b), { pit: [[q(b - a, b), c.t("C'est la fraction qui n'est PAS coloriée.", "That is the fraction that is NOT shaded.")], [q(a, b - a || 1), c.t("Tu as comparé les parts coloriées aux blanches. Le bas compte TOUTES les parts.", "You compared shaded with white parts. The bottom counts ALL the parts.")]] }), solution: [c.t(`${a} part${a > 1 ? "s" : ""} coloriée${a > 1 ? "s" : ""} sur ${b} : ${F(a, b)}.`, `${a} part${a > 1 ? "s" : ""} shaded out of ${b}: ${F(a, b)}.`)], hints: [c.t("Parts coloriées / parts en tout.", "Shaded parts / total number of parts.")],
    };
    return {
      statement: c.t("La barre entière vaut 1. Écris la fraction coloriée avec les plus petits nombres possibles.", "The whole bar is worth 1. Write the shaded fraction in its lowest terms."), question: c.t("Donne le numérateur et le dénominateur.", "Give the numerator and the denominator."), figure,
      ...multi([["n", c.t("Numérateur", "Numerator"), num(a0)], ["d", c.t("Dénominateur", "Denominator"), num(b0)]]),
      solution: [`${F(a, b)}`, c.t(`On divise en haut et en bas par ${k} : ${F(a0, b0)}.`, `Divide top and bottom by ${k}: ${F(a0, b0)}.`)], hints: [c.t("Cherche un nombre qui divise à la fois le haut et le bas.", "Look for a number that divides both top and bottom.")],
    };
  },

  "fraction-egales": (r, d, c) => {
    const n = d === 1 ? 3 : 4;
    const fr = distinct(r, n, () => irreducible(r, d === 1 ? 6 : 9), ([a, b]) => F(a, b));
    const list = fr.map(([a, b]) => { const k = r.int(2, d === 1 ? 5 : 9); return [F(a, b), F(a * k, b * k)] as const; });
    const [a, b] = fr[0]!, twin = (x: number, y: number) => fr.some(([u, v]) => u * y === v * x);
    const trap = twin(a + 1, b + 1) ? F(2 * a + 1, 2 * b) : F(a + 1, b + 1);
    return {
      statement: c.t("Chaque fraction a une jumelle, égale mais écrite autrement.", "Each fraction has a twin: equal, but written differently."),
      question: c.t("Relie les fractions égales.", "Match the equal fractions."), ...pairs(r, list, d === 1 || twin(2 * a + 1, 2 * b) ? [] : [trap]),
      solution: list.map(([x, y]) => `${x} = ${y}`), hints: [c.t("On multiplie le haut ET le bas par le même nombre.", "Multiply the top AND the bottom by the same number."), c.t("Ajouter 1 en haut et en bas change la fraction.", "Adding 1 to top and bottom changes the fraction.")],
    };
  },

  "fraction-calcul": (r, d, c) => {
    let a: Q, b: Q, A: string, B: string, op: string, steps: string[];
    if (d === 1) {
      const D = r.int(5, 15), x = r.int(1, D - 1), y = r.int(1, D - 1);
      op = r.pick(["+", "−"]); const [m, n] = op === "−" ? [Math.max(x, y) + (x === y ? 1 : 0), Math.min(x, y)] : [x, y];
      a = q(m, D); b = q(n, D); A = F(m, D); B = F(n, D); const s = op === "+" ? m + n : m - n;
      steps = [`${A} ${op} ${B} = ${F(s, D)}`];
    } else if (d === 2) {
      const [x, D] = irreducible(r, 9); let [y, E] = irreducible(r, 9); while (E === D) [y, E] = irreducible(r, 9);
      op = r.pick(["+", "−"]); const big = q(x, D).cmp(q(y, E)) >= 0;
      const [m, D1, n, D2] = op === "−" && !big ? [y, E, x, D] : [x, D, y, E];
      a = q(m, D1); b = q(n, D2); A = F(m, D1); B = F(n, D2);
      const L = lcm(D1, D2), m2 = (m * L) / D1, n2 = (n * L) / D2;
      steps = [c.t(`Même dénominateur : ${L}.`, `Common denominator: ${L}.`), `${F(m2, L)} ${op} ${F(n2, L)} = ${F(op === "+" ? m2 + n2 : m2 - n2, L)}`];
    } else {
      const [x, D] = irreducible(r, 9), [y, E] = irreducible(r, 9); op = r.pick(["×", "÷"]);
      a = q(x, D); b = q(y, E); A = F(x, D); B = F(y, E);
      steps = op === "×" ? [`(${x} × ${y}) / (${D} × ${E}) = ${F(x * y, D * E)}`] : [c.t(`Diviser, c'est multiplier par l'inverse : ${A} × ${F(E, y)}.`, `Dividing is multiplying by the reciprocal: ${A} × ${F(E, y)}.`), `${F(x * E, D * y)}`];
    }
    const [n1, d1] = A.split("/").map(Number) as [number, number], [n2, d2] = B.split("/").map(Number) as [number, number];
    const slips: [Q, string][] = op === "+" ? [[q(n1 + n2, d1 + d2), c.t("On n'additionne jamais les dénominateurs : ils disent la taille des parts.", "Never add the denominators: they give the size of the parts.")]]
      : op === "−" ? (d1 === d2 ? [[q(n1 - n2), c.t("Le dénominateur ne disparaît pas : la taille des parts n'a pas changé.", "The denominator does not disappear: the size of the parts has not changed.")]] : [[q(n1 - n2, Math.abs(d1 - d2) || 1), c.t("On ne soustrait pas les dénominateurs : mets d'abord les fractions au même dénominateur.", "Do not subtract the denominators: use a common denominator first.")]])
      : op === "×" ? [[q(n1 * d2, d1 * n2), c.t("On ne retourne la deuxième fraction que pour diviser.", "You only flip the second fraction when you divide.")]] : [[q(n1 * n2, d1 * d2), c.t("Tu as multiplié sans retourner la deuxième fraction.", "You multiplied without flipping the second fraction.")], [q(d1 * n2, n1 * d2), c.t("C'est la deuxième fraction qu'on retourne, pas la première.", "Flip the second fraction, not the first.")]];
    const v = op === "+" ? a.add(b) : op === "−" ? a.sub(b) : op === "×" ? a.mul(b) : a.div(b);
    return {
      statement: `${A} ${op} ${B}`, question: c.t("Calcule. Donne une fraction ou un entier.", "Work it out. Give a fraction or a whole number."), input: "number", spec: num(v, { pit: slips }),
      solution: steps.at(-1)!.endsWith(formatQ(v)) ? steps : [...steps, c.t(`Forme la plus simple : ${formatQ(v)}.`, `Lowest terms: ${formatQ(v)}.`)],
      hints: [d === 3 ? c.t("Pour diviser, retourne la deuxième fraction puis multiplie.", "To divide, turn the second fraction upside down, then multiply.") : c.t("On n'additionne jamais les dénominateurs.", "Never add the denominators.")],
    };
  },

  "fraction-ranger": (r, d, c) => {
    const xs = distinct(r, d === 1 ? 3 : d === 2 ? 4 : 5, () => { const [a, b] = irreducible(r, d === 1 ? 8 : 9); return d === 3 && r.next() < 0.4 ? ([a + b, b] as [number, number]) : ([a, b] as [number, number]); }, ([a, b]) => q(a, b).toString());
    const o = order(r, xs.map(([a, b]) => [F(a, b), a / b] as const), "asc");
    const L = xs.reduce((m, [, b]) => lcm(m, b), 1);
    return {
      statement: c.t("Voici des fractions.", "Here are some fractions."), question: c.t("Range-les de la plus petite à la plus grande.", "Put them in order, smallest first."), input: o.input, spec: o.spec,
      solution: [c.t(`On les écrit toutes sur ${L} :`, `Write them all over ${L}:`), ...xs.map(([a, b]) => `${F(a, b)} = ${F((a * L) / b, L)}`), o.sorted.join("  <  ")],
      hints: [c.t("Compare d'abord à 1/2 et à 1.", "Compare with 1/2 and 1 first."), c.t("Sinon, mets-les au même dénominateur.", "Otherwise use a common denominator.")],
    };
  },

  "fraction-quantite": (r, d, c) => {
    const who = r.pick(NAMES), [a, b] = d === 1 ? [1, r.int(2, 9)] : irreducible(r, 9);
    const unit = 25 * r.int(2, 40), whole = unit * b, part = unit * a;
    if (d < 3) return {
      statement: c.t(`${who} a ${c.fcfa(whole)} et dépense ${F(a, b)} de cette somme au marché.`, `${who} has ${c.fcfa(whole)} and spends ${F(a, b)} of it at the market.`),
      question: c.t("Combien dépense cet élève, en FCFA ?", "How much is spent, in FCFA?"), input: "number", spec: num(part, { pit: [[whole - part, c.t("C'est ce qui reste, pas ce qui est dépensé.", "That is what is left, not what is spent.")], [unit, c.t("C'est une seule part. Il faut encore en prendre plusieurs.", "That is one part only. You still have to take several.")]] }),
      solution: [`${c.n(whole)} ÷ ${b} = ${c.n(unit)}`, `${c.n(unit)} × ${a} = ${c.n(part)}`], hints: [c.t(`Commence par 1/${b} de la somme.`, `Start with 1/${b} of the money.`)],
    };
    return {
      statement: c.t(`${who} a dépensé ${c.fcfa(part)}, soit ${F(a, b)} de son argent.`, `${who} spent ${c.fcfa(part)}, which is ${F(a, b)} of the money.`),
      question: c.t("Quelle somme avait cet élève au départ, en FCFA ?", "How much money was there at first, in FCFA?"), input: "number", spec: num(whole, { pit: [[unit, c.t("C'est la valeur d'une seule part. Il faut toutes les parts.", "That is the value of one part. You need all the parts.")], [q(part * a, b), c.t("Tu as pris la fraction de la dépense. Ici, on remonte vers le total.", "You took the fraction of the amount spent. Here you go back up to the total.")]] }),
      solution: [a === 1 ? c.t(`1/${b} vaut ${c.n(part)}.`, `1/${b} is ${c.n(part)}.`) : c.t(`${F(a, b)} vaut ${c.n(part)}, donc 1/${b} vaut ${c.n(part)} ÷ ${a} = ${c.n(unit)}.`, `${F(a, b)} is ${c.n(part)}, so 1/${b} is ${c.n(part)} ÷ ${a} = ${c.n(unit)}.`), `${c.n(unit)} × ${b} = ${c.n(whole)}`],
      hints: [c.t(`Cherche d'abord ce que vaut 1/${b}.`, `First find what 1/${b} is worth.`)],
    };
  },

  conversion: (r, d, c) => {
    const LEN = ["km", "hm", "dam", "m", "dm", "cm", "mm"], MASS = ["kg", "hg", "dag", "g", "dg", "cg", "mg"], CAP = ["hL", "daL", "L", "dL", "cL", "mL"];
    if (d === 3) {
      const [big, small, f] = r.pick([["m²", "cm²", 10_000], ["m²", "dm²", 100], ["ha", "m²", 10_000], ["km²", "ha", 100], ["dm²", "cm²", 100]] as const);
      const down = r.pick([true, false]), v = q(r.int(2, 95), r.pick([1, 10])), w = v.mul(q(f));
      const [from, to, x, y] = down ? [big, small, v, w] : [small, big, w, v];
      return {
        statement: `${c.dec(x)} ${from} = … ${to}`, question: c.t("Complète la conversion d'aire.", "Complete the area conversion."), input: "number", spec: num(y, { decimal: true, pit: [[down ? x.mul(q(Math.round(Math.sqrt(f)))) : x.div(q(Math.round(Math.sqrt(f)))), c.t("Tu as converti une longueur. Pour une aire, chaque rang compte deux fois.", "You converted a length. For an area, each step counts twice.")], [down ? x.div(q(f)) : x.mul(q(f)), c.t("Le sens est inversé : vers une unité plus petite, le nombre grandit.", "Wrong direction: towards a smaller unit, the number gets bigger.")]] }),
        solution: [`1 ${big} = ${c.n(f)} ${small}`, `${c.dec(x)} ${from} = ${c.dec(y)} ${to}`], hints: [c.t("Pour les aires, chaque rang compte deux chiffres.", "For areas, each step is worth two places.")],
      };
    }
    const U = r.pick([LEN, MASS, CAP]);
    const i = r.int(0, U.length - 2), j = Math.min(U.length - 1, i + r.int(1, 3)), f = 10 ** (j - i);
    const v = d === 1 ? q(r.int(2, 90)) : q(r.int(11, 990), r.pick([10, 100]));
    const down = d === 1 || r.pick([true, false]);
    const [from, to, x, y] = down ? [U[i]!, U[j]!, v, v.mul(q(f))] : [U[j]!, U[i]!, v, v.div(q(f))];
    return {
      statement: `${c.dec(x)} ${from} = … ${to}`, question: c.t("Complète la conversion.", "Complete the conversion."), input: "number", spec: num(y, { decimal: true, pit: [[down ? x.div(q(f)) : x.mul(q(f)), c.t("Le sens est inversé : vers une unité plus petite, le nombre grandit.", "Wrong direction: towards a smaller unit, the number gets bigger.")], [down ? x.mul(q(f * 10)) : x.div(q(f * 10)), c.t("Un rang de trop : recompte les unités entre les deux.", "One step too many: count the units in between again.")], [down ? x.mul(q(f, 10)) : x.div(q(f, 10)), c.t("Il manque un rang : recompte les unités entre les deux.", "One step short: count the units in between again.")]] }),
      solution: [`1 ${U[i]} = ${c.n(f)} ${U[j]}`, `${c.dec(x)} ${from} = ${c.dec(y)} ${to}`],
      hints: [c.t(`Ordre des unités : ${U.join(", ")}.`, `Order of the units: ${U.join(", ")}.`), c.t("Vers une unité plus petite, le nombre grandit.", "Going to a smaller unit makes the number bigger.")],
    };
  },

  duree: (r, d, c) => {
    const h = r.int(6, 13), m = 5 * r.int(0, 11), dh = r.int(d === 1 ? 0 : 1, 5), dm = d === 1 ? 5 * r.int(1, Math.max(1, 11 - m / 5)) : 5 * r.int(1, 11);
    const start = h * 60 + m, len = dh * 60 + dm, end = start + len;
    const hm = (x: number) => { const H = Math.floor(x / 60), M = String(x % 60).padStart(2, "0"); return c.l === "en" ? `${H}:${M}` : `${H} h ${M}`; };
    const from = r.pick(c.l === "en" ? ["Buea", "Bamenda", "Kumba"] : ["Yaoundé", "Bafoussam", "Édéa"]), to = "Douala";
    if (d < 3) return {
      statement: c.t(`Un car part ${from === "Édéa" ? "d'" : "de "}${from} à ${hm(start)}. Le trajet jusqu'à ${to} dure ${dh ? `${dh} h ` : ""}${dm} min.`, `A bus leaves ${from} at ${hm(start)}. The journey to ${to} takes ${dh ? `${dh} h ` : ""}${dm} min.`),
      question: c.t("À quelle heure arrive-t-il ?", "At what time does it arrive?"),
      ...multi([["h", c.t("Heures", "Hours"), num(Math.floor(end / 60))], ["m", "Minutes", num(end % 60)]]),
      solution: [`${m} + ${dm} = ${m + dm} min${m + dm >= 60 ? ` = 1 h ${m + dm - 60} min` : ""}`, `${hm(end)}`], hints: [c.t("60 minutes font 1 heure, pas 100.", "60 minutes make 1 hour, not 100.")],
    };
    return {
      statement: c.t(`Un car part ${from === "Édéa" ? "d'" : "de "}${from} à ${hm(start)} et arrive à ${to} à ${hm(end)}.`, `A bus leaves ${from} at ${hm(start)} and reaches ${to} at ${hm(end)}.`),
      question: c.t("Combien de temps dure le trajet ?", "How long is the journey?"),
      ...multi([["h", c.t("Heures", "Hours"), num(dh)], ["m", "Minutes", num(dm)]]),
      solution: [c.t(`De ${hm(start)} à ${hm(start + dh * 60)}, il y a ${dh} h.`, `From ${hm(start)} to ${hm(start + dh * 60)} is ${dh} h.`), c.t(`Il reste ${dm} min jusqu'à ${hm(end)}.`, `Then ${dm} min more until ${hm(end)}.`)], hints: [c.t("Avance d'heure en heure, puis ajoute les minutes.", "Move on hour by hour, then add the minutes.")],
    };
  },

  "perimetre-aire": (r, d, c) => {
    const w = r.int(d === 1 ? 4 : 12, d === 1 ? 20 : 60), h = r.int(3, w - 1), lab = { w: `${w} m`, h: `${h} m` };
    const figure = { kind: "rect" as const, w, h, labels: lab, alt: c.t(`Rectangle de ${w} m sur ${h} m.`, `Rectangle ${w} m by ${h} m.`) };
    if (d === 3) {
      if (r.pick([true, false])) return {
        statement: c.t(`Un champ rectangulaire a une aire de ${c.n(w * h)} m² et une longueur de ${w} m.`, `A rectangular field has an area of ${c.n(w * h)} m² and a length of ${w} m.`), question: c.t("Quelle est sa largeur, en mètres ?", "What is its width, in metres?"),
        input: "number", spec: num(h, { pit: [[w * h - w, c.t("L'aire s'obtient en multipliant : pour revenir en arrière, on divise.", "Area comes from multiplying: to go back, you divide.")]] }), solution: [`${c.n(w * h)} ÷ ${w} = ${h}`], hints: [c.t("Aire = longueur × largeur.", "Area = length × width.")],
      };
      const b = 2 * r.int(4, 25), H = r.int(3, 30);
      return {
        statement: c.t(`Un terrain triangulaire a une base de ${b} m et une hauteur de ${H} m.`, `A triangular plot has a base of ${b} m and a height of ${H} m.`), question: c.t("Quelle est son aire, en m² ?", "What is its area, in m²?"),
        input: "number", spec: num((b * H) / 2, { pit: [[b * H, c.t("C'est l'aire du rectangle entier. Le triangle en occupe la moitié : divise par 2.", "That is the area of the whole rectangle. The triangle fills half of it: divide by 2.")], [b + H, c.t("L'aire se calcule avec un produit, pas avec une somme.", "Area is a product, not a sum.")]] }), solution: [`(${b} × ${H}) ÷ 2 = ${(b * H) / 2}`], hints: [c.t("Un triangle est la moitié d'un rectangle : pense à diviser par 2.", "A triangle is half a rectangle: remember to divide by 2.")],
      };
    }
    const area = d === 2 ? true : r.pick([true, false]);
    const v = area ? w * h : 2 * (w + h);
    return {
      statement: c.t("Voici le plan d'une cour rectangulaire.", "Here is the plan of a rectangular yard."), figure,
      question: area ? c.t("Quelle est son aire, en m² ?", "What is its area, in m²?") : c.t("Quel est son périmètre, en mètres ?", "What is its perimeter, in metres?"),
      input: "number", spec: num(v, { pit: [[area ? 2 * (w + h) : w * h, c.t("Tu as confondu aire et périmètre : le périmètre fait le tour, l'aire couvre la surface.", "You mixed up area and perimeter: the perimeter goes round, the area covers the surface.")], [w + h, c.t("Tu n'as compté que deux côtés.", "You only counted two sides.")]] }), solution: [area ? `${w} × ${h} = ${c.n(v)}` : `2 × (${w} + ${h}) = ${v}`], hints: [c.t("Le périmètre fait le tour ; l'aire mesure la surface.", "The perimeter goes round the shape; the area covers it.")],
    };
  },

  commerce: (r, d, c) => {
    const buy = 500 * r.int(10, 90), cost = 250 * r.int(2, 16), gain = 250 * r.int(2, 30) * (d === 1 ? 1 : r.pick([1, 1, -1]));
    if (d === 3) {
      const k = r.int(12, 40), unit = 25 * r.int(8, 40), total = k * unit, sell = unit + 25 * r.int(1, 8);
      return {
        statement: c.t(`Une commerçante achète ${k} cahiers pour ${c.fcfa(total)}. Elle revend chaque cahier ${c.fcfa(sell)}.`, `A trader buys ${k} exercise books for ${c.fcfa(total)}. She sells each one for ${c.fcfa(sell)}.`),
        question: c.t("Quel est son bénéfice total, en FCFA ?", "What is her total profit, in FCFA?"), input: "number", spec: num(k * sell - total, { pit: [[sell - unit, c.t("C'est le bénéfice sur UN cahier. Multiplie par le nombre de cahiers.", "That is the profit on ONE exercise book. Multiply by how many there are.")], [k * sell, c.t("C'est l'argent reçu. Il faut encore enlever l'achat.", "That is the money received. You still have to take away what was paid.")]] }),
        solution: [c.t(`Vente : ${k} × ${sell} = ${c.n(k * sell)}.`, `Sales: ${k} × ${sell} = ${c.n(k * sell)}.`), c.t(`Bénéfice : ${c.n(k * sell)} − ${c.n(total)} = ${c.n(k * sell - total)}.`, `Profit: ${c.n(k * sell)} − ${c.n(total)} = ${c.n(k * sell - total)}.`)],
        hints: [c.t("Calcule d'abord ce que rapporte toute la vente.", "First work out how much all the sales bring in.")],
      };
    }
    const price = d === 1 ? buy : buy + cost, sell = price + gain;
    return {
      statement: d === 1
        ? c.t(`Un article acheté ${c.fcfa(buy)} est revendu ${c.fcfa(sell)}.`, `An item bought for ${c.fcfa(buy)} is sold for ${c.fcfa(sell)}.`)
        : c.t(`Un article est acheté ${c.fcfa(buy)}, avec ${c.fcfa(cost)} de transport. Il est revendu ${c.fcfa(sell)}.`, `An item is bought for ${c.fcfa(buy)}, plus ${c.fcfa(cost)} for transport. It is sold for ${c.fcfa(sell)}.`),
      question: gain > 0 ? c.t("Quel est le bénéfice, en FCFA ?", "What is the profit, in FCFA?") : c.t("Quelle est la perte, en FCFA ?", "What is the loss, in FCFA?"),
      input: "number", spec: num(Math.abs(gain), { pit: [[d === 1 ? sell + buy : Math.abs(sell - buy), c.t("Tu as oublié les frais de transport : ils font partie du prix de revient.", "You forgot the transport cost: it is part of the cost price.")]] }),
      solution: [...(d === 2 ? [c.t(`Prix de revient : ${c.n(buy)} + ${c.n(cost)} = ${c.n(price)}.`, `Cost price: ${c.n(buy)} + ${c.n(cost)} = ${c.n(price)}.`)] : []), gain > 0 ? `${c.n(sell)} − ${c.n(price)} = ${c.n(gain)}` : `${c.n(price)} − ${c.n(sell)} = ${c.n(-gain)}`],
      hints: [c.t("Prix de revient = prix d'achat + frais.", "Cost price = buying price + expenses.")],
    };
  },

  pourcentage: (r, d, c) => {
    const p = r.pick(d === 1 ? [10, 20, 25, 50] : [5, 8, 12, 15, 30, 35, 40]), N = 100 * r.int(5, 240), part = (N * p) / 100;
    if (d === 1) return {
      statement: c.t(`${p} % de ${c.n(N)}`, `${p}% of ${c.n(N)}`), question: c.t("Calcule.", "Work it out."), input: "number", spec: num(part, { pit: [[N - part, c.t("C'est ce qui reste quand on enlève le pourcentage.", "That is what is left once the percentage is taken off.")], [q(N, p), c.t("Diviser par le pourcentage ne marche que pour 10 % : passe par 1 %.", "Dividing by the percentage only works for 10%: go through 1%.")]] }),
      solution: [`${c.n(N)} × ${p} ÷ 100 = ${c.n(part)}`], hints: [c.t("1 % de la somme, c'est la somme divisée par 100.", "1% is the amount divided by 100.")],
    };
    if (d === 2) {
      const up = r.pick([true, false]), v = up ? N + part : N - part;
      return {
        statement: up ? c.t(`Un prix de ${c.fcfa(N)} augmente de ${p} %.`, `A price of ${c.fcfa(N)} goes up by ${p}%.`) : c.t(`Un prix de ${c.fcfa(N)} baisse de ${p} %.`, `A price of ${c.fcfa(N)} goes down by ${p}%.`),
        question: c.t("Quel est le nouveau prix, en FCFA ?", "What is the new price, in FCFA?"), input: "number", spec: num(v, { pit: [[part, c.t("C'est la variation seule. Le nouveau prix part du prix de départ.", "That is only the change. The new price starts from the old one.")], [up ? N - part : N + part, c.t("Le sens est inversé : relis si le prix monte ou descend.", "Wrong direction: check whether the price goes up or down.")], [up ? N + p : N - p, c.t("Un pourcentage n'est pas une somme en francs : calcule d'abord ce qu'il représente.", "A percentage is not an amount in francs: first work out what it is worth.")]] }),
        solution: [`${p} % : ${c.n(part)}`, `${c.n(N)} ${up ? "+" : "−"} ${c.n(part)} = ${c.n(v)}`], hints: [c.t("Calcule la variation, puis ajoute-la ou retire-la.", "Work out the change, then add or subtract it.")],
      };
    }
    return {
      statement: c.t(`Dans une commune, sur ${c.n(N)} élèves, ${c.n(part)} vont à l'école à pied.`, `In one district, out of ${c.n(N)} students, ${c.n(part)} walk to school.`), question: c.t("Quel pourcentage cela représente-t-il ?", "What percentage is that?"),
      input: "number", spec: num(p, { pit: [[100 - p, c.t("C'est le pourcentage de ceux qui ne sont PAS concernés.", "That is the percentage of those who do NOT.")]] }), solution: [`${c.n(part)} ÷ ${c.n(N)} × 100 = ${p}`], hints: [c.t("Partie ÷ total × 100.", "Part ÷ total × 100.")],
    };
  },

  partage: (r, d, c) => {
    if (d === 1) {
      const k = r.int(3, 5), m = r.int(8, 16), xs = Array.from({ length: k - 1 }, () => m + r.int(-4, 4)); const last = k * m - xs.reduce((a, b) => a + b, 0);
      if (last >= 0 && last <= 20) xs.push(last); else { xs.length = 0; for (let i = 0; i < k; i++) xs.push(m); xs[0] = m - 2; xs[1] = m + 2; }
      const S = xs.reduce((a, b) => a + b, 0);
      return {
        statement: c.t(`Notes sur 20 : ${xs.join(" ; ")}.`, `Marks out of 20: ${xs.join(", ")}.`), question: c.t("Quelle est la moyenne ?", "What is the average?"), input: "number", spec: num(q(S, k), { decimal: true, pit: [[S, c.t("C'est la somme. Il reste à diviser par le nombre de notes.", "That is the sum. You still have to divide by the number of marks.")]] }),
        solution: [`(${xs.join(" + ")}) ÷ ${k} = ${S} ÷ ${k} = ${c.dec(q(S, k))}`], hints: [c.t("Somme des notes ÷ nombre de notes.", "Sum of the marks ÷ number of marks.")],
      };
    }
    if (d === 2) {
      const m = r.int(11, 15), a = r.int(8, 14), b = r.int(8, 16), x = 3 * m - a - b;
      const M = x < 0 || x > 20 ? Math.round((a + b + 12) / 3) : m, X = 3 * M - a - b;
      return {
        statement: c.t(`Après deux devoirs notés ${a} et ${b} sur 20, ${r.pick(NAMES)} veut une moyenne de ${M} sur trois devoirs.`, `After two tests marked ${a} and ${b} out of 20, ${r.pick(NAMES)} wants an average of ${M} over three tests.`),
        question: c.t("Quelle note faut-il au troisième devoir ?", "What mark is needed in the third test?"), input: "number", spec: num(X, { pit: [[M, c.t("La moyenne voulue ne suffit pas : les autres notes la tirent vers le haut ou vers le bas.", "The target average is not enough: the other marks pull it up or down.")], [3 * M, c.t("C'est le total voulu. Enlève les deux notes déjà obtenues.", "That is the total you need. Take away the two marks already given.")]] }),
        solution: [c.t(`Total voulu : 3 × ${M} = ${3 * M}.`, `Total needed: 3 × ${M} = ${3 * M}.`), `${3 * M} − ${a} − ${b} = ${X}`], hints: [c.t("Cherche d'abord le total des trois notes.", "Find the total of the three marks first.")],
      };
    }
    const [a, b] = distinct(r, 2, () => r.int(2, 7)) as [number, number], u = 500 * r.int(2, 20), T = (a + b) * u;
    return {
      statement: c.t(`Deux associés se partagent ${c.fcfa(T)} : le premier reçoit ${a} parts et le second ${b} parts.`, `Two partners share ${c.fcfa(T)} in the ratio ${a} : ${b}.`), question: c.t("Combien reçoit chacun, en FCFA ?", "How much does each one get, in FCFA?"),
      ...multi([["a", c.t("Premier", "First"), num(a * u, { pit: [[b * u, c.t("Tu as inversé les deux personnes.", "You swapped the two people.")], [q(T, 2), c.t("Le partage n'est pas égal : compte les parts de chacun.", "The shares are not equal: count each person's parts.")]] })], ["b", c.t("Second", "Second"), num(b * u)]]),
      solution: [`${a} + ${b} = ${a + b}`, `${c.n(T)} ÷ ${a + b} = ${c.n(u)}`, `${a} × ${c.n(u)} = ${c.n(a * u)} ; ${b} × ${c.n(u)} = ${c.n(b * u)}`], hints: [c.t("Compte le nombre total de parts.", "Count the total number of shares.")],
    };
  },

  // ───────── 6e-5e / Form 1-2 ─────────

  relatifs: (r, d, c) => {
    let a = r.nz(-15, 15), b = r.nz(-15, 15), text: string, v: number, steps: string[] = [], slips: [number, number];
    if (d === 1) { if (a > 0 && b > 0) a = -a; text = `${z(a)} + ${par(b)}`; v = a + b; slips = [-a + b, Math.abs(a) + Math.abs(b)]; }
    else if (d === 2) { b = -Math.abs(b); text = `${z(a)} − ${par(b)}`; v = a - b; slips = [a + b, b - a]; steps = [c.t(`Soustraire ${par(b)}, c'est ajouter ${-b} : ${z(a)} + ${-b}.`, `Subtracting ${par(b)} is adding ${-b}: ${z(a)} + ${-b}.`)]; }
    else { a = r.nz(-9, 9); b = r.nz(-9, 9); const e = r.nz(-12, 12); text = `${z(a)} × ${par(b)} + ${par(e)}`; v = a * b + e; slips = [-a * b + e, a * b - e]; steps = [`${z(a)} × ${par(b)} = ${z(a * b)}`]; }
    return {
      statement: text, question: c.t("Calcule.", "Work it out."), input: "number", spec: num(v, { pit: [[slips[0], c.t("Un signe s'est perdu : − (−) devient +, et deux signes contraires donnent un produit négatif.", "A sign got lost: − (−) becomes +, and two different signs give a negative product.")], [slips[1], c.t("Refais-le sur la droite graduée : dans quel sens te déplaces-tu ?", "Do it again on the number line: which way do you move?")]] }), solution: [...steps, `${text} = ${z(v)}`],
      hints: [d === 3 ? c.t("Deux signes contraires donnent un produit négatif.", "Two different signs give a negative product.") : c.t("Déplace-toi sur une droite graduée.", "Move along a number line.")],
    };
  },

  "relatifs-ranger": (r, d, c) => {
    const den = d === 1 ? 1 : d === 2 ? 10 : 100;
    const xs = distinct(r, d === 1 ? 4 : 5, () => q(r.int(-9 * den, 6 * den), den), (x) => x.toString());
    if (!xs.some((x) => x.sign() < 0)) xs[0] = q(-7, 1);
    const o = order(r, xs.map((x) => [c.dec(x), x.toNumber()] as const), "asc");
    return {
      statement: c.t("Des températures relevées en montagne, en °C.", "Temperatures recorded in the mountains, in °C."), question: c.t("Range-les de la plus froide à la plus chaude.", "Put them in order, coldest first."), input: o.input, spec: o.spec,
      solution: [o.sorted.join("  <  ")], hints: [c.t("Entre deux nombres négatifs, le plus petit est le plus éloigné de zéro.", "Between two negative numbers, the smaller one is further from zero.")],
    };
  },

  divisibilite: (r, d, c) => {
    const k = r.pick(d === 1 ? [2, 5, 10] : d === 2 ? [3, 9] : [4, 6]);
    const max = d === 1 ? 200 : 900, yes = distinct(r, 3, () => k * r.int(4, Math.floor(max / k)));
    const no = distinct(r, 3, () => { let x: number; do x = r.int(20, max); while (x % k === 0); return x; });
    const rule: Record<number, [string, string]> = {
      2: ["le dernier chiffre est pair", "the last digit is even"], 5: ["le dernier chiffre est 0 ou 5", "the last digit is 0 or 5"], 10: ["le dernier chiffre est 0", "the last digit is 0"],
      3: ["la somme des chiffres est un multiple de 3", "the sum of the digits is a multiple of 3"], 9: ["la somme des chiffres est un multiple de 9", "the sum of the digits is a multiple of 9"],
      4: ["les deux derniers chiffres forment un multiple de 4", "the last two digits make a multiple of 4"], 6: ["il est divisible par 2 et par 3", "it is divisible by both 2 and 3"],
    };
    return {
      statement: c.t(`Trie ces nombres selon qu'ils sont divisibles par ${k} ou non.`, `Sort these numbers: divisible by ${k} or not.`), question: c.t("Place chaque nombre dans le bon panier.", "Put each number in the right basket."),
      ...sort(r, [...yes.map((x) => [c.n(x), 0] as const), ...no.map((x) => [c.n(x), 1] as const)], [c.t(`Divisible par ${k}`, `Divisible by ${k}`), c.t(`Non divisible par ${k}`, `Not divisible by ${k}`)]),
      solution: [c.t(`Règle : ${rule[k]![0]}.`, `Rule: ${rule[k]![1]}.`), c.t(`Divisibles : ${yes.map(c.n).join(" ; ")}.`, `Divisible: ${yes.map(c.n).join("; ")}.`)], hints: [c.t(`Un nombre est divisible par ${k} si ${rule[k]![0]}.`, `A number is divisible by ${k} if ${rule[k]![1]}.`)],
    };
  },

  premiers: (r, d, c) => {
    const isP = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
    if (d === 3) {
      const a = r.int(1, 4), b = r.int(1, 3), e = r.int(1, 2), N = 2 ** a * 3 ** b * 5 ** e;
      return {
        statement: c.t(`${c.n(N)} = 2ᵃ × 3ᵇ × 5ᶜ`, `${c.n(N)} = 2ᵃ × 3ᵇ × 5ᶜ`), question: c.t("Trouve les exposants a, b et c.", "Find the powers a, b and c."), ...multi([["a", "a", num(a)], ["b", "b", num(b)], ["c", "c", num(e)]]),
        solution: [c.t("On divise par 2 tant qu'on peut, puis par 3, puis par 5.", "Divide by 2 as long as you can, then by 3, then by 5."), `${c.n(N)} = ${[...Array(a).fill(2), ...Array(b).fill(3), ...Array(e).fill(5)].join(" × ")}`], hints: [c.t("L'exposant dit combien de fois le facteur apparaît.", "The power says how many times the factor appears.")],
      };
    }
    const max = d === 1 ? 40 : 110;
    const ps = distinct(r, 3, () => { let x: number; do x = r.int(2, max); while (!isP(x)); return x; });
    const cs = distinct(r, 3, () => { let x: number; do x = r.int(9, max); while (isP(x) || (x % 2 === 0 && r.next() < 0.7)); return x; });
    const div = (n: number) => { let i = 2; while (n % i) i++; return i; };
    return {
      statement: c.t("Un nombre premier a exactement deux diviseurs : 1 et lui-même.", "A prime number has exactly two factors: 1 and itself."), question: c.t("Place chaque nombre dans le bon panier.", "Put each number in the right basket."),
      ...sort(r, [...ps.map((x) => [String(x), 0] as const), ...cs.map((x) => [String(x), 1] as const)], [c.t("Premier", "Prime"), c.t("Non premier", "Not prime")]),
      solution: cs.map((x) => `${x} = ${div(x)} × ${x / div(x)}`), hints: [c.t("Essaie de diviser par 2, 3, 5 et 7.", "Try dividing by 2, 3, 5 and 7.")],
    };
  },

  "pgcd-ppcm": (r, d, c) => {
    const g = r.int(2, d === 1 ? 9 : 14), [x, y] = (() => { for (;;) { const a = r.int(2, d === 1 ? 7 : 11), b = r.int(2, d === 1 ? 7 : 11); if (a !== b && gcd(a, b) === 1) return [a, b] as const; } })();
    const a = g * x, b = g * y, m = g * x * y;
    if (d === 3) return {
      statement: c.t(`On répartit ${a} mangues et ${b} oranges en lots identiques, sans rien laisser. On veut le plus de lots possible.`, `${a} mangoes and ${b} oranges are shared into identical packs with nothing left over. We want as many packs as possible.`),
      question: c.t("Combien de lots, et combien de fruits de chaque sorte par lot ?", "How many packs, and how many of each fruit per pack?"),
      ...multi([["n", c.t("Nombre de lots", "Number of packs"), num(g)], ["m", c.t("Mangues par lot", "Mangoes per pack"), num(x)], ["o", c.t("Oranges par lot", "Oranges per pack"), num(y)]]),
      solution: [c.t(`PGCD(${a} ; ${b}) = ${g}.`, `HCF(${a}, ${b}) = ${g}.`), `${a} ÷ ${g} = ${x} ; ${b} ÷ ${g} = ${y}`], hints: [c.t("Le nombre de lots divise à la fois les mangues et les oranges.", "The number of packs divides both the mangoes and the oranges.")],
    };
    return {
      statement: c.t(`On considère les nombres ${a} et ${b}.`, `Take the numbers ${a} and ${b}.`), question: c.t("Donne leur PGCD et leur PPCM.", "Give their HCF and their LCM."),
      ...multi([["g", c.t("PGCD", "HCF"), num(g)], ["m", c.t("PPCM", "LCM"), num(m, { pit: [[a * b, c.t("Le produit est bien un multiple commun, mais pas le plus petit : divise-le par le PGCD.", "The product is a common multiple, but not the lowest: divide it by the HCF.")], [g, c.t("C'est le PGCD, il divise les deux nombres.", "That is the HCF: it divides both numbers.")]] })]]),
      solution: [`${a} = ${g} × ${x} ; ${b} = ${g} × ${y}`, c.t(`PGCD = ${g} ; PPCM = ${g} × ${x} × ${y} = ${c.n(m)}.`, `HCF = ${g}; LCM = ${g} × ${x} × ${y} = ${c.n(m)}.`)], hints: [c.t("PGCD × PPCM = produit des deux nombres.", "HCF × LCM = product of the two numbers.")],
    };
  },

  proportion: (r, d, c) => {
    const unit = 25 * r.int(4, 40), [a, b] = distinct(r, 2, () => r.int(2, d === 1 ? 9 : 25)) as [number, number];
    if (d === 3) {
      const cm = r.int(2, 14), e = r.pick([50_000, 100_000, 200_000, 250_000]), km = q(cm * e, 100_000);
      return {
        statement: c.t(`Sur une carte au 1/${c.n(e)}, deux villes sont à ${cm} cm l'une de l'autre.`, `On a map with scale 1 : ${c.n(e)}, two towns are ${cm} cm apart.`), question: c.t("Quelle est la distance réelle, en km ?", "What is the real distance, in km?"),
        input: "number", spec: num(km, { decimal: true, pit: [[cm * e, c.t("C'est la distance en centimètres. Convertis en kilomètres.", "That is the distance in centimetres. Convert it to kilometres.")], [q(cm * e, 1000), c.t("1 km vaut 100 000 cm, pas 1 000.", "1 km is 100,000 cm, not 1,000.")]] }), solution: [`${cm} × ${c.n(e)} = ${c.n(cm * e)} cm`, `${c.n(cm * e)} cm = ${c.dec(km)} km`], hints: [c.t("1 km = 100 000 cm.", "1 km = 100,000 cm.")],
      };
    }
    const what = r.pick([["kg de riz", "kg of rice"], ["litres d'huile", "litres of oil"], ["mètres de pagne", "metres of cloth"]] as const);
    return {
      statement: c.t(`${a} ${what[0]} coûtent ${c.fcfa(a * unit)}. Le prix est proportionnel à la quantité.`, `${a} ${what[1]} cost ${c.fcfa(a * unit)}. The price is proportional to the quantity.`),
      question: c.t(`Combien coûtent ${b} ${what[0]}, en FCFA ?`, `How much do ${b} ${what[1]} cost, in FCFA?`), input: "number", spec: num(b * unit, { pit: [[a * unit + (b - a), c.t("Le prix ne monte pas d'un franc par unité : cherche le prix d'une seule unité.", "The price does not go up one franc per unit: find the price of one unit.")], [unit, c.t("C'est le prix d'une seule unité. Multiplie par la quantité.", "That is the price of one unit. Multiply by the quantity.")]] }),
      figure: { kind: "table", head: [c.t("Quantité", "Quantity"), String(a), String(b)], rows: [[c.t("Prix (FCFA)", "Price (FCFA)"), c.n(a * unit), "?"]], alt: c.t(`Tableau : ${a} coûtent ${c.n(a * unit)}, ${b} coûtent ?`, `Table: ${a} cost ${c.n(a * unit)}, ${b} cost ?`) },
      solution: [`${c.n(a * unit)} ÷ ${a} = ${c.n(unit)}`, `${b} × ${c.n(unit)} = ${c.n(b * unit)}`], hints: [c.t("Cherche le prix d'une seule unité.", "Find the price of one unit.")],
    };
  },

  angles: (r, d, c) => {
    const a = 5 * r.int(5, 18), b = 5 * r.int(5, Math.min(18, (170 - a) / 5)), e = 180 - a - b;
    if (d === 1) return {
      statement: c.t("Dans ce triangle, deux angles sont connus.", "Two angles of this triangle are known."), figure: { kind: "triangle", angles: [a, b, e], labels: [`${a}°`, `${b}°`, "?"], alt: c.t(`Triangle avec des angles de ${a}° et ${b}°.`, `Triangle with angles ${a}° and ${b}°.`) },
      question: c.t("Combien mesure le troisième, en degrés ?", "What is the third angle, in degrees?"), input: "number", spec: num(e, { pit: [[a + b, c.t("C'est la somme des deux angles connus. Enlève-la de 180°.", "That is the sum of the two known angles. Take it away from 180°.")], [360 - a - b, c.t("360°, c'est pour un quadrilatère ou un tour complet. Un triangle fait 180°.", "360° is for a quadrilateral or a full turn. A triangle has 180°.")]] }), solution: [`180 − ${a} − ${b} = ${e}`], hints: [c.t("La somme des angles d'un triangle est 180°.", "The angles of a triangle add up to 180°.")],
    };
    const top = 2 * r.int(10, 65), base = (180 - top) / 2;
    if (d === 2) return {
      statement: c.t(`Un triangle isocèle a un angle au sommet de ${top}°.`, `An isosceles triangle has a top angle of ${top}°.`), figure: { kind: "triangle", angles: [base, base, top], labels: ["?", "?", `${top}°`], alt: c.t(`Triangle isocèle, angle au sommet ${top}°.`, `Isosceles triangle, top angle ${top}°.`) },
      question: c.t("Combien mesure chaque angle à la base, en degrés ?", "What is each base angle, in degrees?"), input: "number", spec: num(base, { pit: [[180 - top, c.t("C'est la somme des DEUX angles à la base : partage-la en deux.", "That is the sum of BOTH base angles: split it in two.")], [top, c.t("L'angle au sommet est seul : ce sont les deux angles à la base qui sont égaux.", "The top angle stands alone: the two base angles are the equal ones.")]] }), solution: [`(180 − ${top}) ÷ 2 = ${base}`], hints: [c.t("Les deux angles à la base sont égaux.", "The two base angles are equal.")],
    };
    const k = r.int(2, 5), x = r.pick([10, 12, 15, 18, 20].filter((v) => (1 + k) * v < 170)), last = 180 - (1 + k) * x;
    return {
      statement: c.t(`Dans un triangle, un angle mesure ${last}°. Des deux autres, l'un est ${k} fois plus grand que l'autre.`, `One angle of a triangle is ${last}°. Of the other two, one is ${k} times the other.`), question: c.t("Combien mesure le plus petit de ces deux angles, en degrés ?", "What is the smaller of these two angles, in degrees?"),
      input: "number", spec: num(x, { pit: [[k * x, c.t("C'est le plus grand des deux.", "That is the larger of the two.")], [q(180 - last, k), c.t("Il y a k + 1 parts, pas k : le petit angle compte aussi.", "There are k + 1 parts, not k: the small angle counts too.")]] }), solution: [`180 − ${last} = ${180 - last}`, `x + ${k}x = ${180 - last}`, `x = ${180 - last} ÷ ${k + 1} = ${x}`], hints: [c.t("Appelle x le plus petit angle.", "Call the smaller angle x.")],
    };
  },

  repere: (r, d, c) => {
    const x = r.nz(-6, 6), y = r.nz(-5, 5), g = { xmin: -6, xmax: 6, ymin: -5, ymax: 5 };
    if (d < 3) {
      const X = d === 1 ? Math.abs(x) : x, Y = d === 1 ? Math.abs(y) : y;
      return {
        statement: c.t(`Le trésor est au point de coordonnées (${z(X)} ; ${z(Y)}).`, `The treasure is at the point (${z(X)}, ${z(Y)}).`), question: c.t("Touche le bon point du quadrillage.", "Tap the right point on the grid."), input: "point", spec: { type: "POINT", x: X, y: Y, grid: g },
        solution: [c.t(`On va à ${z(X)} sur l'axe horizontal, puis à ${z(Y)} sur l'axe vertical.`, `Go to ${z(X)} along the horizontal axis, then to ${z(Y)} on the vertical axis.`)], hints: [c.t("La première coordonnée se lit sur l'axe horizontal.", "The first coordinate is read on the horizontal axis.")],
      };
    }
    const axis = r.pick(["x", "y", "o"] as const), X = axis === "x" ? x : -x, Y = axis === "y" ? y : -y;
    const name = { x: ["l'axe des abscisses", "the x-axis"], y: ["l'axe des ordonnées", "the y-axis"], o: ["l'origine O", "the origin O"] }[axis];
    return {
      statement: c.t(`On donne le point A(${z(x)} ; ${z(y)}).`, `Take the point A(${z(x)}, ${z(y)}).`), question: axis === "o" ? c.t("Place son symétrique par rapport à l'origine O.", "Mark its image under the half-turn about the origin O.") : c.t(`Place son symétrique par rapport à ${name![0]}.`, `Mark its mirror image in ${name![1]}.`),
      input: "point", spec: { type: "POINT", x: X, y: Y, grid: g }, solution: [c.t(`Le symétrique est (${z(X)} ; ${z(Y)}).`, `The image is (${z(X)}, ${z(Y)}).`)],
      hints: [axis === "x" ? c.t("L'abscisse ne change pas.", "The x-coordinate does not change.") : axis === "y" ? c.t("L'ordonnée ne change pas.", "The y-coordinate does not change.") : c.t("Les deux coordonnées changent de signe.", "Both coordinates change sign.")],
    };
  },

  diagramme: (r, d, c) => {
    const days = c.l === "en" ? ["Mon", "Tue", "Wed", "Thu", "Fri"] : ["lun.", "mar.", "mer.", "jeu.", "ven."], step = d === 1 ? 5 : 10;
    const v = distinct(r, 5, () => step * r.int(1, 9)), S = v.reduce((a, b) => a + b, 0);
    const figure = { kind: "bars" as const, labels: days, values: v, ymax: step * 10, step, alt: c.t(`Diagramme en bâtons : ${days.map((x, i) => `${x} ${v[i]}`).join(", ")}.`, `Bar chart: ${days.map((x, i) => `${x} ${v[i]}`).join(", ")}.`) };
    const statement = c.t("Livres empruntés chaque jour à la bibliothèque de l'école.", "Books borrowed each day from the school library.");
    if (d === 1) { const i = r.int(0, 4); return { statement, figure, question: c.t(`Combien de livres ont été empruntés (${days[i]}) ?`, `How many books were borrowed on ${days[i]}?`), input: "number", spec: num(v[i]!), solution: [c.t(`La barre s'arrête à ${v[i]}.`, `The bar stops at ${v[i]}.`)], hints: [c.t("Suis le haut de la barre jusqu'à l'axe vertical.", "Follow the top of the bar to the vertical axis.")] }; }
    if (d === 2) { const hi = Math.max(...v), lo = Math.min(...v); return { statement, figure, question: c.t("Quel est l'écart entre le jour le plus chargé et le jour le plus calme ?", "What is the difference between the busiest and the quietest day?"), input: "number", spec: num(hi - lo, { pit: [[hi, c.t("C'est le jour le plus chargé. On demande l'écart avec le plus calme.", "That is the busiest day. The question asks for the difference with the quietest.")], [hi + lo, c.t("Un écart se calcule avec une soustraction.", "A difference is a subtraction.")]] }), solution: [`${hi} − ${lo} = ${hi - lo}`], hints: [c.t("Repère la barre la plus haute et la plus basse.", "Find the tallest and the shortest bar.")] }; }
    return { statement, figure, question: c.t("Combien de livres par jour en moyenne ?", "How many books per day on average?"), input: "number", spec: num(q(S, 5), { decimal: true, pit: [[S, c.t("C'est le total de la semaine. Divise par 5 jours.", "That is the total for the week. Divide by 5 days.")]] }), solution: [`(${v.join(" + ")}) ÷ 5 = ${S} ÷ 5 = ${decimal(q(S, 5), c.l)}`], hints: [c.t("Additionne les cinq jours, puis divise par 5.", "Add the five days, then divide by 5.")] };
  },

  /** Choisir l'opération avant de calculer : le vrai piège des problèmes. */
  "quelle-operation": (r, d, c) => {
    const a = r.int(12, 48), b = r.int(3, 9), k = 25 * r.int(4, 20), n = r.int(2, 6), b2 = n * (Math.floor(a / n) + r.int(1, 4)) - a;
    const S = [
      [c.t(`${a} élèves se répartissent en équipes de ${b}. Combien d'équipes complètes ?`, `${a} students form teams of ${b}. How many full teams?`), `${a} ÷ ${b}`],
      [c.t(`Un cahier coûte ${c.fcfa(k)}. Combien coûtent ${b} cahiers ?`, `One exercise book costs ${c.fcfa(k)}. How much do ${b} cost?`), `${b} × ${k}`],
      [c.t(`Il reste ${b} km sur un trajet de ${a} km. Quelle distance est déjà faite ?`, `${b} km remain of a ${a} km journey. How far have we gone?`), `${a} − ${b}`],
      [c.t(`${a} poules, puis ${b} de plus au marché. Combien en tout ?`, `${a} hens, then ${b} more from the market. How many altogether?`), `${a} + ${b}`],
      [c.t(`${n} cartons de ${a} savons, dont ${b} sont abîmés. Combien de bons savons ?`, `${n} boxes of ${a} soaps, ${b} of which are damaged. How many good soaps?`), `${n} × ${a} − ${b}`],
      [c.t(`${a} mangues et ${b2} oranges, partagées entre ${n} paniers. Combien de fruits par panier ?`, `${a} mangoes and ${b2} oranges shared between ${n} baskets. How many fruits per basket?`), `(${a} + ${b2}) ÷ ${n}`],
    ] as const;
    const list = d === 1 ? r.shuffle(S.slice(0, 4)).slice(0, 3) : d === 2 ? S.slice(0, 4) : r.shuffle([...r.shuffle(S.slice(0, 4)).slice(0, 2), S[4], S[5]]);
    return {
      statement: c.t("Avant de calculer, il faut choisir le bon calcul.", "Before calculating, choose the right calculation."), question: c.t("Relie chaque situation à son calcul.", "Match each situation with its calculation."), ...pairs(r, list.map((x) => [x[0], x[1]] as const)),
      solution: list.map((x) => `${x[0]} → ${x[1]}`), hints: [c.t("Partager : ÷. Répéter : ×. Reste : −. Réunir : +.", "Sharing: ÷. Repeating: ×. What is left: −. Putting together: +.")],
    };
  },
} satisfies Record<string, Gen>;
