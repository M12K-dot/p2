/** Algèbre, géométrie et données : 4e-3e / Form 3-5, réutilisés en Seconde et au technique. */
import { type Gen, NAMES, choice, distinct, eqQ, formatQ, gcd, isSq, multi, num, order, pairs, par, plus, point, poly, q, roots, sort, surd, surdText, z } from "./core";

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]] as const;
/** Coefficients d'un polynôme demandés un par un : écrire la forme non développée ne suffit pas. */
const coefs = (cs: number[]): ReturnType<typeof multi> => multi(cs.map((x, i) => [`c${i}`, i === 0 ? "c" : i === 1 ? "b" : "a", num(x)] as [string, string, ReturnType<typeof num>]).reverse());
const inter = (l: "fr" | "en") => ({
  gt: (a: string) => (l === "en" ? `x > ${a}` : `]${a} ; +∞[`), lt: (a: string) => (l === "en" ? `x < ${a}` : `]−∞ ; ${a}[`),
  ge: (a: string) => (l === "en" ? `x ≥ ${a}` : `[${a} ; +∞[`), le: (a: string) => (l === "en" ? `x ≤ ${a}` : `]−∞ ; ${a}]`),
});

/** Couples d'articles du marché : [singulier, pluriel]. */
const GOODS: Record<"fr" | "en", readonly (readonly [readonly [string, string], readonly [string, string]])[]> = {
  fr: [[["mangue", "mangues"], ["ananas", "ananas"]], [["cahier", "cahiers"], ["stylo", "stylos"]], [["beignet", "beignets"], ["jus", "jus"]]],
  en: [[["mango", "mangoes"], ["pineapple", "pineapples"]], [["exercise book", "exercise books"], ["pen", "pens"]], [["puff-puff", "puff-puffs"], ["juice", "juices"]]],
};

export const college = {
  puissances: (r, d, c) => {
    const a = r.int(2, 9), m = r.int(2, 9), n = r.int(2, 9);
    const E = (e: number) => `${a}^${e < 0 ? `(${z(e)})` : e}`;
    const kind = d === 1 ? "mul" : d === 2 ? r.pick(["div", "pow"] as const) : "mix";
    const p = r.int(2, 4);
    const [text, v, step] = kind === "mul" ? [`${E(m)} × ${E(n)}`, m + n, `${m} + ${n} = ${m + n}`] as const
      : kind === "div" ? [`${E(m)} ÷ ${E(n)}`, m - n, `${m} − ${n} = ${z(m - n)}`] as const
      : kind === "pow" ? [`(${E(m)})^${p}`, m * p, `${m} × ${p} = ${m * p}`] as const
      : [`(${E(m)})^${p} × ${E(-n)}`, m * p - n, `${m} × ${p} − ${n} = ${z(m * p - n)}`] as const;
    return {
      statement: `${text} = ${a}^?`, question: c.t("Quel est l'exposant manquant ?", "What is the missing power?"), input: "number", spec: num(v, { pit: [[kind === "mul" ? m * n : kind === "div" ? q(m, n) : kind === "pow" ? m + p : m + p - n, c.t("Tu as mélangé deux règles : × additionne les exposants, une puissance de puissance les multiplie.", "You mixed up two rules: × adds the powers, a power of a power multiplies them.")]] }), solution: [c.t("Même base : on travaille sur les exposants.", "Same base: work with the powers."), step, `${text} = ${E(v)}`],
      hints: [c.t("× : on additionne. ÷ : on soustrait. Puissance de puissance : on multiplie.", "×: add. ÷: subtract. Power of a power: multiply.")],
    };
  },

  "notation-scientifique": (r, d, c) => {
    const lead = q(r.int(11, 99), 10), L = lead.isInteger() ? lead.add(q(1, 10)) : lead, e = d === 1 ? r.int(3, 7) : -r.int(2, 6);
    const p10 = (k: number) => (k >= 0 ? q(10 ** k) : q(1, 10 ** -k));
    if (d === 3) {
      const a = r.int(2, 4), b = 2, m = r.int(2, 6), n = -r.int(1, 5);
      return {
        statement: `(${a} × 10^${m}) × (${b} × 10^(${z(n)})) = a × 10^n`, question: c.t("Donne a et n, avec 1 ≤ a < 10.", "Give a and n, with 1 ≤ a < 10."), ...multi([["a", "a", num(a * b)], ["n", "n", num(m + n)]]),
        solution: [`${a} × ${b} = ${a * b}`, `${m} + ${par(n)} = ${z(m + n)}`], hints: [c.t("Multiplie les nombres, additionne les exposants.", "Multiply the numbers, add the powers.")],
      };
    }
    const N = L.mul(p10(e));
    return {
      statement: `${c.dec(N)} = a × 10^n`, question: c.t("Donne a et n, avec 1 ≤ a < 10.", "Give a and n, with 1 ≤ a < 10."), ...multi([["a", "a", num(L, { decimal: true })], ["n", "n", num(e)]]),
      solution: [c.t(`On place la virgule après le premier chiffre non nul : ${c.dec(L)}.`, `Place the point after the first non-zero digit: ${c.dec(L)}.`), `${c.dec(N)} = ${c.dec(L)} × 10^${e < 0 ? `(${z(e)})` : e}`], hints: [c.t("Compte de combien de rangs la virgule se déplace.", "Count how many places the point moves.")],
    };
  },

  radicaux: (r, d, c) => {
    const m = r.pick([2, 3, 5, 6, 7]), k = r.int(2, d === 1 ? 5 : 9), N = k * k * m;
    if (d < 3) return {
      statement: `√${N} = a√b`, question: c.t("Donne a et b, avec b le plus petit possible.", "Give a and b, with b as small as possible."), ...multi([["a", "a", num(k)], ["b", "b", num(m)]]),
      solution: [`${N} = ${k * k} × ${m}`, `√${N} = √${k * k} × √${m} = ${k}√${m}`], hints: [c.t("Cherche le plus grand carré parfait qui divise le nombre : 4, 9, 16, 25, 36…", "Find the largest square number that divides it: 4, 9, 16, 25, 36…")],
    };
    const a = r.int(2, 5), b = r.int(2, 5), sg = a === b ? 1 : r.pick([1, -1]), v = a + sg * b;
    return {
      statement: `√${a * a * m} ${sg > 0 ? "+" : "−"} √${b * b * m} = a√${m}`, question: c.t("Quelle est la valeur de a ?", "What is the value of a?"), input: "number", spec: num(v, { pit: [[a * a * m + sg * b * b * m, c.t("√a + √b n'est pas √(a + b) : simplifie chaque racine avant de regrouper.", "√a + √b is not √(a + b): simplify each root before you collect.")], [a * a + sg * b * b, c.t("Quand un carré sort de la racine, il devient sa racine : √9 = 3, pas 9.", "When a square leaves the root it becomes its root: √9 = 3, not 9.")]] }),
      solution: [`√${a * a * m} = ${a}√${m} ; √${b * b * m} = ${b}√${m}`, `${a} ${sg > 0 ? "+" : "−"} ${b} = ${z(v)}`], hints: [c.t("√a + √b n'est pas √(a + b) : simplifie chaque racine d'abord.", "√a + √b is not √(a + b): simplify each root first.")],
    };
  },

  developper: (r, d, c) => {
    if (d === 1) {
      const k = r.nz(-6, 7), a = r.int(2, 6), b = r.nz(-9, 9), K = k === 1 || k === -1 ? 3 : k;
      return {
        statement: `${z(K)}(${poly([b, a])}) = ax + b`, question: c.t("Développe : donne a et b.", "Expand: give a and b."), ...multi([["a", "a", num(K * a)], ["b", "b", num(K * b)]]),
        solution: [`${par(K)} × ${a}x = ${z(K * a)}x`, `${par(K)} × ${par(b)} = ${z(K * b)}`, `${poly([K * b, K * a])}`], hints: [c.t("Multiplie CHAQUE terme de la parenthèse.", "Multiply EVERY term in the bracket.")],
      };
    }
    const a = d === 2 ? 1 : r.int(2, 4), b = r.nz(-7, 7), e = d === 2 ? 1 : r.int(1, 3), f = r.nz(-7, 7), square = d === 3 && r.next() < 0.45;
    const A = a, B = b, E = square ? a : e, G = square ? b : f;
    return {
      statement: `${square ? `(${poly([B, A])})²` : `(${poly([B, A])})(${poly([G, E])})`} = ax² + bx + c`, question: c.t("Développe et réduis : donne a, b et c.", "Expand and simplify: give a, b and c."), ...coefs([B * G, A * G + B * E, A * E]),
      solution: [square ? `(${poly([B, A])})² = (${A}x)² ${B < 0 ? "−" : "+"} 2 × ${A}x × ${Math.abs(B)} + ${B * B}`.replace(/\(1x\)/g, "(x)").replace("× 1x", "× x") : `x² : ${A * E} ; x : ${A} × ${par(G)} + ${par(B)} × ${E} = ${z(A * G + B * E)} ; ${par(B)} × ${par(G)} = ${z(B * G)}`, poly([B * G, A * G + B * E, A * E])],
      hints: [square ? c.t("(u + v)² = u² + 2uv + v² : n'oublie pas le double produit.", "(u + v)² = u² + 2uv + v²: do not forget the middle term.") : c.t("Quatre produits à calculer, puis on regroupe les termes en x.", "Four products to work out, then collect the x terms.")],
    };
  },

  factoriser: (r, d, c) => {
    const n = d === 1 ? 3 : 4;
    const seen = distinct(r, n, () => {
      const kind = d === 1 ? 0 : d === 2 ? r.int(0, 1) : r.int(1, 3);
      if (kind === 0) { const k = r.int(2, 7), a = r.int(1, 5), b = r.nz(-7, 7); const g = gcd(a, Math.abs(b)); return [poly([k * (b / g), k * (a / g)]), `${k}(${poly([b / g, a / g])})`] as const; }
      if (kind === 1) { const a = r.int(2, 9); return [`x² − ${a * a}`, `(x − ${a})(x + ${a})`] as const; }
      if (kind === 2) { const a = r.nz(-8, 8); return [poly([a * a, 2 * a, 1]), `(${poly([a, 1])})²`] as const; }
      let a = r.nz(-6, 6), b = r.nz(-6, 6); while (a === b || a === -b) { a = r.nz(-6, 6); b = r.nz(-6, 6); } if (a > b) [a, b] = [b, a];
      return [poly([a * b, a + b, 1]), `(${poly([a, 1])})(${poly([b, 1])})`] as const;
    }, (x) => x[0]);
    // Intrus : une forme factorisée dont un signe a changé, à condition qu'elle ne redevienne pas juste.
    const [first] = seen, bad = first![1].replace(/([+−])/, (s) => (s === "+" ? "−" : "+")), twin = /^\((x [+−] \d+)\)\(\1\)$/.test(bad) ? bad.replace(/^(\(.*?\)).*$/, "$1²") : bad, key = (s: string) => (s.match(/\(.*?\)²?/g) ?? [s]).sort().join("");
    return {
      statement: c.t("Chaque expression développée a une forme factorisée.", "Each expanded expression has a factorised form."), question: c.t("Relie les expressions égales.", "Match the equal expressions."), ...pairs(r, seen, d === 1 || seen.some((s) => key(s[1]) === key(twin)) ? [] : [twin]),
      solution: seen.map(([x, y]) => `${x} = ${y}`), hints: [c.t("Développe mentalement la forme factorisée pour vérifier.", "Expand the factorised form in your head to check."), "a² − b² = (a − b)(a + b)"],
    };
  },

  "equation-1": (r, d, c) => {
    if (d === 1) {
      const a = r.int(2, 9), x = r.nz(-9, 12), b = r.nz(-15, 15), v = a * x + b;
      return { statement: `${poly([b, a])} = ${z(v)}`, question: c.t("Trouve x.", "Find x."), input: "number", spec: num(x, { pit: [[q(v + b, a), c.t("Le signe n'a pas changé : pour faire passer un terme de l'autre côté, fais l'opération contraire.", "The sign did not change: to move a term across, do the opposite operation.")], [v - b - a, c.t("Le nombre devant x multiplie : pour l'enlever, divise, ne soustrais pas.", "The number in front of x multiplies: to remove it, divide, do not subtract.")], [v - b, c.t("Tu as trouvé ax. Il reste à diviser par a.", "You found ax. You still have to divide by a.")]] }), solution: [`${a}x = ${z(v)} ${plus(-b)} = ${z(v - b)}`, `x = ${z(v - b)} ÷ ${a} = ${z(x)}`], hints: [c.t("Fais la même opération des deux côtés.", "Do the same thing to both sides.")] };
    }
    if (d === 2) {
      const [a, e] = distinct(r, 2, () => r.nz(-6, 9)) as [number, number], x = r.nz(-9, 9), b = r.nz(-12, 12), f = a * x + b - e * x;
      return { statement: `${poly([b, a])} = ${poly([f, e])}`, question: c.t("Trouve x.", "Find x."), input: "number", spec: num(x, { pit: [...(a + e === 0 ? [] : [[q(f - b, a + e), c.t("Le terme en x a changé de côté sans changer de signe.", "The x term moved across without changing sign.")] as const]), [q(f + b, a - e), c.t("Le nombre a changé de côté sans changer de signe.", "The number moved across without changing sign.")]] }), solution: [c.t("On regroupe les x d'un côté, les nombres de l'autre.", "Collect the x terms on one side, the numbers on the other."), `${z(a - e)}x = ${z(f - b)}`.replace(/^(−?)1x/, "$1x"), `x = ${z(x)}`], hints: [c.t("Un terme qui change de côté change de signe.", "A term that changes side changes sign.")] };
    }
    const k = r.int(2, 5), a = r.nz(-6, 6), m = r.int(1, 7) + k, b = r.nz(-20, 20), sol = q(b - k * a, k - m);
    return { statement: `${k}(${poly([a, 1])}) = ${poly([b, m])}`, question: c.t("Trouve x (fraction ou entier).", "Find x (fraction or whole number)."), input: "number", spec: num(sol, { pit: [[q(b - a, k - m), c.t("La parenthèse : k multiplie aussi le deuxième terme.", "The bracket: k also multiplies the second term.")], [q(b + k * a, k - m), c.t("Le nombre a changé de côté sans changer de signe.", "The number moved across without changing sign.")]] }), solution: [`${poly([k * a, k])} = ${poly([b, m])}`, `${z(k - m)}x = ${z(b - k * a)}`.replace(/^(−?)1x/, "$1x"), `x = ${formatQ(sol)}`], hints: [c.t("Développe d'abord la parenthèse.", "Expand the bracket first.")] };
  },

  /** Chasse à l'erreur dans une équation du premier degré. */
  "erreur-equation": (r, d, c) => {
    const k = r.int(2, 6), a = r.nz(-6, 6), x = r.nz(-8, 8), m = d === 1 ? 0 : r.pick([1, 2, 3, 7, 8].filter((v) => Math.abs(v - k) > 1)), b = k * (x + a) - m * x;
    const good = [`${k}(${poly([a, 1])}) = ${poly([b, m])}`, `${poly([k * a, k])} = ${poly([b, m])}`, m === 0 ? `${k}x = ${z(b)} ${plus(-k * a)}` : `${k}x − ${m === 1 ? "" : m}x = ${z(b)} ${plus(-k * a)}`, `${poly([0, k - m])} = ${z(b - k * a)}`, `x = ${z(x)}`];
    const where = r.int(1, d === 3 ? 3 : 2);
    const lines = [...good];
    let why: string;
    if (where === 1) { lines[1] = `${poly([a, k])} = ${poly([b, m])}`; why = c.t(`${k} multiplie aussi ${z(a)} : ${k} × ${par(a)} = ${z(k * a)}.`, `${k} also multiplies ${z(a)}: ${k} × ${par(a)} = ${z(k * a)}.`); }
    else if (where === 2) { lines[2] = (m === 0 ? `${k}x` : `${k}x − ${m === 1 ? "" : m}x`) + ` = ${z(b)} ${plus(k * a)}`; why = c.t(`En passant à droite, ${z(k * a)} change de signe.`, `When it moves to the right, ${z(k * a)} changes sign.`); }
    else { const w = b - k * a + (r.pick([true, false]) ? 2 : -2); lines[3] = `${poly([0, k - m])} = ${z(w)}`; why = c.t(`${z(b)} ${plus(-k * a)} = ${z(b - k * a)}, et non ${z(w)}.`, `${z(b)} ${plus(-k * a)} = ${z(b - k * a)}, not ${z(w)}.`); }
    const ids = ["a", "b", "c", "d"], shown = lines.slice(1);
    return {
      statement: c.t(`On résout ${good[0]}. Une seule ligne ne découle pas correctement de l'équation.`, `Someone solves ${good[0]}. Exactly one line contains a mistake.`), question: c.t("Quelle ligne est fausse ?", "Which line is wrong?"), input: "choice",
      spec: { type: "MULTIPLE_CHOICE", options: shown.map((label, i) => ({ id: ids[i]!, label })), correct: ids[where - 1]!, explanations: Object.fromEntries(ids.filter((_, i) => i !== where - 1).map((i) => [i, c.t("Cette ligne est juste pour l'équation de départ : vérifie les autres.", "This line is right for the starting equation: check the others.")])) },
      solution: [why, ...good.slice(1)], hints: [c.t(`La solution est x = ${z(x)} : remplace x dans chaque ligne.`, `The solution is x = ${z(x)}: substitute it into each line.`)],
    };
  },

  "equation-produit": (r, d, c) => {
    if (d === 1) { const [a, b] = distinct(r, 2, () => r.nz(-9, 9)) as [number, number]; return { statement: `(${poly([-a, 1])})(${poly([-b, 1])}) = 0`, question: c.t("Donne toutes les solutions (séparées par « ; »).", "Give all the solutions (separated by \";\")."), input: "roots", spec: roots([a, b]), solution: [c.t("Un produit est nul si l'un des facteurs est nul.", "A product is zero when one of its factors is zero."), `x = ${z(a)} ; x = ${z(b)}`], hints: [c.t("Résous chaque parenthèse = 0.", "Solve each bracket = 0.")] }; }
    if (d === 2) { const a = r.int(2, 5), b = r.nz(-9, 9), e = r.nz(-8, 8), s = q(-b, a), t = q(-e); const S = s.eq(t) ? [s] : [s, t]; return { statement: `(${poly([b, a])})(${poly([e, 1])}) = 0`, question: c.t("Donne toutes les solutions (séparées par « ; »).", "Give all the solutions (separated by \";\")."), input: "roots", spec: roots(S), solution: [`${poly([b, a])} = 0 : x = ${formatQ(s)}`, `${poly([e, 1])} = 0 : x = ${formatQ(t)}`], hints: [c.t("Une solution peut être une fraction.", "A solution can be a fraction.")] }; }
    const a = r.int(2, 9), kind = r.pick(["sq", "fac"] as const);
    return kind === "sq"
      ? { statement: `x² = ${a * a}`, question: c.t("Donne toutes les solutions (séparées par « ; »).", "Give all the solutions (separated by \";\")."), input: "roots", spec: roots([-a, a]), solution: [`x² − ${a * a} = (x − ${a})(x + ${a}) = 0`, `x = ${a} ; x = −${a}`], hints: [c.t("Deux nombres opposés ont le même carré.", "Two opposite numbers have the same square.")] }
      : { statement: `x² = ${a}x`, question: c.t("Donne toutes les solutions (séparées par « ; »).", "Give all the solutions (separated by \";\")."), input: "roots", spec: roots([0, a]), solution: [`x² − ${a}x = x(x − ${a}) = 0`, `x = 0 ; x = ${a}`], hints: [c.t("Ne divise pas par x : tu perdrais une solution.", "Do not divide by x: you would lose a solution.")] };
  },

  inequation: (r, d, c) => {
    const I = inter(c.l), a = d === 1 ? r.int(2, 8) : -r.int(2, 8), x = r.nz(-8, 8), b = r.nz(-12, 12), sym = r.pick([">", "<", "≥", "≤"] as const), v = a * x + b;
    const flip = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" } as const, res = a > 0 ? sym : flip[sym], f = { ">": I.gt, "<": I.lt, "≥": I.ge, "≤": I.le };
    const left = d === 3 ? r.int(1, 5) : 0, S = z(x);
    const good = f[res](S), closed = { ">": "≥", "<": "≤", "≥": ">", "≤": "<" } as const;
    return {
      statement: d === 3 ? `${poly([b, a + left])} ${sym} ${poly([v, left])}` : `${poly([b, a])} ${sym} ${z(v)}`, question: c.t("Quel est l'ensemble des solutions ?", "What is the solution set?"),
      ...choice(r, good, [[f[flip[res]](S), a < 0 ? c.t("En divisant par un nombre négatif, le sens de l'inégalité change.", "Dividing by a negative number reverses the inequality.") : c.t("On a divisé par un nombre positif : le sens ne change pas.", "We divided by a positive number: the direction stays the same.")], [f[closed[res]](S), c.t("Regarde si la borne est comprise ou non.", "Check whether the end value is included.")], [f[res](z(-x)), c.t("Vérifie le signe de la borne.", "Check the sign of the end value.")]]),
      solution: [`${z(a)}x ${sym} ${z(v - b)}`, a < 0 ? c.t(`On divise par ${z(a)}, négatif : le sens change.`, `Divide by ${z(a)}, which is negative: the direction changes.`) : c.t(`On divise par ${a}, positif.`, `Divide by ${a}, which is positive.`), `x ${res} ${S}`, ...(c.l === "fr" ? [`S = ${good}`] : [])],
      hints: [c.t("Diviser par un négatif retourne l'inégalité.", "Dividing by a negative number flips the inequality.")],
    };
  },

  systeme: (r, d, c) => {
    const x = r.nz(-7, 9), y = r.nz(-7, 9);
    let a: number, b: number, e: number, f: number;
    do { a = d === 1 ? 1 : r.int(1, 5); b = d === 1 ? 1 : r.nz(-5, 5); e = d === 1 ? r.int(1, 3) : r.nz(-5, 5); f = d === 1 ? -1 : r.nz(-5, 5); } while (a * f - b * e === 0);
    const L = (u: number, v: number) => `${poly([0, u])} ${v < 0 ? "−" : "+"} ${Math.abs(v) === 1 ? "" : Math.abs(v)}y`, D = a * f - b * e, s1 = a * x + b * y, s2 = e * x + f * y;
    return {
      statement: `${L(a, b)} = ${z(s1)}   ${c.t("et", "and")}   ${L(e, f)} = ${z(s2)}`, question: c.t("Trouve x et y.", "Find x and y."), ...multi([["x", "x", num(x)], ["y", "y", num(y)]]),
      solution: [c.t("On élimine y en combinant les deux équations :", "Eliminate y by combining the two equations:"), `${z(D)}x = ${z(s1 * f - s2 * b)}`.replace(/^(−?)1x/, "$1x"), `x = ${z(x)}`, c.t(`On remplace dans la première : y = ${z(y)}.`, `Substitute into the first one: y = ${z(y)}.`)], hints: [c.t("Multiplie chaque équation pour avoir le même nombre de y.", "Multiply each equation to get the same number of y's."), c.t("Vérifie dans les DEUX équations.", "Check in BOTH equations.")],
    };
  },

  "systeme-marche": (r, d, c) => {
    const [wa, wb] = r.pick(c.l === "en" ? GOODS.en : GOODS.fr);
    const x = 50 * r.int(2, 16), y = 50 * r.int(2, 16);
    let a: number, b: number, e: number, f: number;
    do { a = r.int(1, d + 3); b = r.int(1, d + 3); e = r.int(1, d + 3); f = r.int(1, d + 3); } while (a * f - b * e === 0 || (d === 1 && b !== f));
    const k1 = (k: number) => (k === 1 ? "" : String(k));
    const w = (k: number, n: readonly [string, string]) => `${k} ${k > 1 ? n[1] : n[0]}`;
    return {
      statement: c.t(`Au marché, ${w(a, wa)} et ${w(b, wb)} coûtent ${c.fcfa(a * x + b * y)}. Aux mêmes prix, ${w(e, wa)} et ${w(f, wb)} coûtent ${c.fcfa(e * x + f * y)}.`, `At the market, ${w(a, wa)} and ${w(b, wb)} cost ${c.fcfa(a * x + b * y)}. At the same prices, ${w(e, wa)} and ${w(f, wb)} cost ${c.fcfa(e * x + f * y)}.`),
      question: c.t("Quel est le prix de chaque article, en FCFA ?", "What is the price of each item, in FCFA?"), ...multi([["x", c.t(`Prix d'un article « ${wa[0]} »`, `Price of one ${wa[0]}`), num(x)], ["y", c.t(`Prix d'un article « ${wb[0]} »`, `Price of one ${wb[0]}`), num(y)]]),
      solution: [`${k1(a)}x + ${k1(b)}y = ${c.n(a * x + b * y)}`, `${k1(e)}x + ${k1(f)}y = ${c.n(e * x + f * y)}`, `x = ${c.n(x)} ; y = ${c.n(y)}`], hints: [c.t("Appelle x et y les deux prix, puis écris une équation par phrase.", "Call the two prices x and y, then write one equation per sentence.")],
    };
  },

  pythagore: (r, d, c) => {
    const [a0, b0, h0] = r.pick(TRIPLES), k = d === 1 ? r.int(1, 2) : r.int(1, 4), [a, b, h] = [a0 * k, b0 * k, h0 * k];
    const fig = (labels: { base?: string; height?: string; hyp?: string }, B = b, A = a) => ({ kind: "right-triangle" as const, base: B, height: A, labels, alt: c.t(`Triangle rectangle : ${Object.values(labels).join(", ")}.`, `Right-angled triangle: ${Object.values(labels).join(", ")}.`) });
    const hint = c.t("Le carré de l'hypoténuse est la somme des carrés des deux autres côtés.", "The square of the hypotenuse is the sum of the squares of the other two sides.");
    if (d === 1) return { statement: c.t("Voici un triangle rectangle (longueurs en cm).", "Here is a right-angled triangle (lengths in cm)."), figure: fig({ base: `${b}`, height: `${a}`, hyp: "?" }), question: c.t("Quelle est la longueur de l'hypoténuse ?", "What is the length of the hypotenuse?"), input: "number", spec: num(h, { pit: [[a + b, c.t("On additionne les CARRÉS, pas les longueurs.", "Add the SQUARES, not the lengths.")], [h * h, c.t("C'est le carré de l'hypoténuse. Prends la racine.", "That is the square of the hypotenuse. Take the square root.")]] }), solution: [`${a}² + ${b}² = ${a * a} + ${b * b} = ${h * h}`, `√${h * h} = ${h}`], hints: [hint] };
    if (d === 2) return { statement: c.t("Voici un triangle rectangle (longueurs en cm).", "Here is a right-angled triangle (lengths in cm)."), figure: fig({ base: `${b}`, height: "?", hyp: `${h}` }), question: c.t("Quelle est la longueur du côté manquant ?", "What is the length of the missing side?"), input: "number", spec: num(a, { pit: [[h - b, c.t("On soustrait les CARRÉS, pas les longueurs.", "Subtract the SQUARES, not the lengths.")], [a * a, c.t("C'est le carré du côté. Prends la racine.", "That is the square of the side. Take the square root.")], [`√(${h * h + b * b})`, c.t("Ici l'hypoténuse est connue : on soustrait les carrés, on ne les additionne pas.", "Here the hypotenuse is known: subtract the squares, do not add them.")]] }), solution: [`${h}² − ${b}² = ${h * h} − ${b * b} = ${a * a}`, `√${a * a} = ${a}`], hints: [hint, c.t("Ici l'hypoténuse est connue : on soustrait.", "Here the hypotenuse is known: subtract.")] };
    let u: number, v: number; do { u = r.int(1, 7); v = r.int(1, 7); } while (isSq(u * u + v * v)); const N = u * u + v * v, [s, m] = surd(N);
    return { statement: c.t("Voici un triangle rectangle (longueurs en cm).", "Here is a right-angled triangle (lengths in cm)."), figure: fig({ base: `${v}`, height: `${u}`, hyp: "?" }, v, u), question: c.t("Donne la valeur exacte de l'hypoténuse (avec √).", "Give the exact length of the hypotenuse (use √)."), input: "number", spec: num(`${s}√(${m})`), solution: [`${u}² + ${v}² = ${N}`, `√${N}${s > 1 ? ` = ${surdText(s, m)}` : ""}`], hints: [hint, c.t("Garde la racine : une valeur arrondie n'est pas exacte.", "Keep the root: a rounded value is not exact.")] };
  },

  thales: (r, d, c) => {
    const [p, t] = (() => { for (;;) { const a = r.int(1, 4), b = r.int(2, 7); if (a < b && gcd(a, b) === 1) return [a, b] as const; } })();
    const u = r.int(1, 4), v = r.int(1, 5), w = r.int(1, 4) + (u === v ? 1 : 0), AM = p * u, AB = t * u, AN = p * v, AC = t * v, MN = p * w, BC = t * w;
    const ask = d === 1 ? "BC" : d === 2 ? r.pick(["AC", "MN"] as const) : "NC";
    const val = { BC, AC, MN, NC: AC - AN }[ask], lab = { am: `${AM}`, ab: `${AB}`, an: ask === "AC" || ask === "NC" || ask === "MN" || ask === "BC" ? `${AN}` : "?", ac: ask === "AC" || ask === "NC" ? "?" : `${AC}`, mn: ask === "MN" ? "?" : `${MN}`, bc: ask === "BC" ? "?" : `${BC}` };
    return {
      statement: c.t(`(MN) est parallèle à (BC). AM = ${AM}, AB = ${AB}, AN = ${AN}${ask === "BC" ? `, MN = ${MN}` : ask === "MN" ? `, BC = ${BC}` : ""} (en cm).`, `MN is parallel to BC. AM = ${AM}, AB = ${AB}, AN = ${AN}${ask === "BC" ? `, MN = ${MN}` : ask === "MN" ? `, BC = ${BC}` : ""} (in cm).`),
      figure: { kind: "thales", labels: { am: lab.am, ab: lab.ab, an: lab.an, ac: ask === "AC" ? "?" : "", ...(ask === "BC" || ask === "MN" ? { mn: lab.mn, bc: lab.bc } : {}) }, ratio: p / t, alt: c.t("Triangle ABC, M sur [AB], N sur [AC], (MN) parallèle à (BC).", "Triangle ABC, M on AB, N on AC, MN parallel to BC.") },
      question: c.t(`Quelle est la longueur ${ask} ?`, `What is the length ${ask}?`), input: "number", spec: num(val, { pit: [[ask === "NC" ? AC : ask === "BC" ? MN + (AB - AM) : ask === "AC" ? AN + (AB - AM) : Math.abs(BC - (AB - AM)), c.t("Thalès compare des rapports : on multiplie ou on divise, on n'ajoute pas la différence. Relis aussi quelle longueur est demandée.", "These triangles compare ratios: multiply or divide, do not add the difference. Check which length is asked for, too.")]] }),
      solution: [`AM/AB = AN/AC = MN/BC = ${AM}/${AB}${u > 1 ? ` = ${p}/${t}` : ""}`, ask === "BC" ? `BC = ${MN} × ${t}/${p} = ${BC}` : ask === "MN" ? `MN = ${BC} × ${p}/${t} = ${MN}` : `AC = ${AN} × ${t}/${p} = ${AC}`, ...(ask === "NC" ? [`NC = AC − AN = ${AC} − ${AN} = ${AC - AN}`] : [])],
      hints: [c.t("Petit triangle sur grand triangle : le rapport est le même partout.", "Small triangle over big triangle: the ratio is the same everywhere.")],
    };
  },

  "trigo-rapport": (r, d, c) => {
    const [a, b, h] = r.pick(TRIPLES), k = r.int(1, 3), opp = a * k, adj = b * k, hyp = h * k;
    const fn = d === 1 ? r.pick(["cos", "sin"] as const) : r.pick(["cos", "sin", "tan"] as const), v = { cos: q(b, h), sin: q(a, h), tan: q(a, b) }[fn];
    if (d === 3) {
      const H1 = v.d === 1n ? q(r.int(2, 9)) : q(Number(v.d) * r.int(1, 4)), len = H1.mul(v);
      return {
        statement: c.t(`Dans un triangle rectangle, ${fn} α = ${formatQ(v)}. ${fn === "tan" ? `Le côté adjacent à α mesure ${formatQ(H1)} cm.` : `L'hypoténuse mesure ${formatQ(H1)} cm.`}`, `In a right-angled triangle, ${fn} α = ${formatQ(v)}. ${fn === "tan" ? `The side adjacent to α is ${formatQ(H1)} cm.` : `The hypotenuse is ${formatQ(H1)} cm.`}`),
        question: fn === "cos" ? c.t("Quelle est la longueur du côté adjacent à α ?", "What is the length of the side adjacent to α?") : c.t("Quelle est la longueur du côté opposé à α ?", "What is the length of the side opposite α?"), input: "number", spec: num(len, { pit: [[H1.div(v), c.t("Tu as divisé. Ici on connaît le bas de la fraction : on multiplie.", "You divided. Here the bottom of the fraction is known: multiply.")]] }),
        solution: [`${formatQ(H1)} × ${formatQ(v)} = ${formatQ(len)}`], hints: ["cos = adj/hyp ; sin = opp/hyp ; tan = opp/adj"],
      };
    }
    return {
      statement: c.t("Dans ce triangle rectangle, α est l'angle marqué.", "In this right-angled triangle, α is the marked angle."), figure: { kind: "right-triangle", base: adj, height: opp, labels: { base: `${adj}`, height: `${opp}`, hyp: `${hyp}`, angle: "α" }, alt: c.t(`Triangle rectangle : adjacent ${adj}, opposé ${opp}, hypoténuse ${hyp}.`, `Right-angled triangle: adjacent ${adj}, opposite ${opp}, hypotenuse ${hyp}.`) },
      question: c.t(`Donne ${fn} α sous forme de fraction.`, `Give ${fn} α as a fraction.`), input: "number", spec: num(v, { pit: [[{ cos: q(a, h), sin: q(b, h), tan: q(b, a) }[fn], c.t("Tu as échangé le côté adjacent et le côté opposé : pose le doigt sur α.", "You swapped the adjacent and opposite sides: put your finger on α.")], [{ cos: q(h, b), sin: q(h, a), tan: q(b, a) }[fn], c.t("La fraction est à l'envers : l'hypoténuse va en bas.", "The fraction is upside down: the hypotenuse goes on the bottom.")]] }), solution: [eqQ({ cos: `cos α = adj/hyp = ${adj}/${hyp}`, sin: `sin α = opp/hyp = ${opp}/${hyp}`, tan: `tan α = opp/adj = ${opp}/${adj}` }[fn], v)], hints: ["cos = adj/hyp ; sin = opp/hyp ; tan = opp/adj"],
    };
  },

  "angle-cercle": (r, d, c) => {
    const i = r.int(20, 75), ctr = 2 * i;
    if (d === 3) { const n = r.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]); return { statement: c.t(`Un polygone régulier a ${n} côtés.`, `A regular polygon has ${n} sides.`), question: c.t("Combien mesure l'angle au centre entre deux sommets voisins, et chaque angle intérieur (en degrés) ?", "What is the angle at the centre between two neighbouring vertices, and each interior angle (in degrees)?"), ...multi([["c", c.t("Angle au centre", "Angle at the centre"), num(360 / n)], ["i", c.t("Angle intérieur", "Interior angle"), num(180 - 360 / n)]]), solution: [`360 ÷ ${n} = ${360 / n}`, `180 − ${360 / n} = ${180 - 360 / n}`], hints: [c.t("Le tour complet du centre fait 360°.", "A full turn at the centre is 360°.")] }; }
    const askC = d === 1;
    return {
      statement: c.t("L'angle inscrit et l'angle au centre interceptent le même arc.", "The angle at the circumference and the angle at the centre stand on the same arc."), figure: { kind: "circle-angle", center: ctr, labels: { center: askC ? "?" : `${ctr}°`, inscribed: askC ? `${i}°` : "?" }, alt: c.t(askC ? `Angle inscrit ${i}°.` : `Angle au centre ${ctr}°.`, askC ? `Angle at the circumference ${i}°.` : `Angle at the centre ${ctr}°.`) },
      question: askC ? c.t("Combien mesure l'angle au centre, en degrés ?", "What is the angle at the centre, in degrees?") : c.t("Combien mesure l'angle inscrit, en degrés ?", "What is the angle at the circumference, in degrees?"), input: "number", spec: num(askC ? ctr : i, { pit: [[askC ? i : ctr, c.t("Ces deux angles ne sont pas égaux : celui du centre est le double.", "These two angles are not equal: the one at the centre is double.")], [askC ? q(i, 2) : 2 * ctr, c.t("C'est l'inverse : le centre a le grand angle, le bord a le petit.", "The other way round: the centre has the large angle, the edge the small one.")]] }),
      solution: [askC ? `2 × ${i} = ${ctr}` : `${ctr} ÷ 2 = ${i}`], hints: [c.t("L'angle au centre est le double de l'angle inscrit.", "The angle at the centre is twice the angle at the circumference.")],
    };
  },

  stats: (r, d, c) => {
    const n = d === 1 ? 5 : 6, xs = Array.from({ length: n }, () => r.int(4, 18)); while (xs.reduce((a, b) => a + b, 0) % n) xs[0] = 4 + ((xs[0]! - 4 + 1) % 15);
    const S = xs.reduce((a, b) => a + b, 0), so = [...xs].sort((a, b) => a - b), med = n % 2 ? q(so[(n - 1) / 2]!) : q(so[n / 2 - 1]! + so[n / 2]!, 2);
    if (d < 3) return {
      statement: c.t(`Notes sur 20 : ${xs.join(" ; ")}.`, `Marks out of 20: ${xs.join(", ")}.`), question: c.t("Donne la moyenne, la médiane et l'étendue.", "Give the mean, the median and the range."), ...multi([["m", c.t("Moyenne", "Mean"), num(q(S, n), { decimal: true })], ["e", c.t("Médiane", "Median"), num(med, { decimal: true })], ["r", c.t("Étendue", "Range"), num(so[n - 1]! - so[0]!)]]),
      solution: [`${S} ÷ ${n} = ${S / n}`, c.t(`Notes rangées : ${so.join(" ; ")} ; médiane ${c.dec(med)}.`, `In order: ${so.join(", ")}; median ${c.dec(med)}.`), `${so[n - 1]} − ${so[0]} = ${so[n - 1]! - so[0]!}`], hints: [c.t("Range les notes avant de chercher la médiane.", "Put the marks in order before finding the median.")],
    };
    const v = [8, 10, 12, 14].map((x) => x + r.int(0, 1)), f = v.map(() => r.int(2, 9)); let T = f.reduce((a, b) => a + b, 0); const sum = () => v.reduce((s, x, i) => s + x * f[i]!, 0); while (T !== 20) { if (T < 20) { const i = r.int(0, 3); f[i]!++; T++; } else { const i = f.indexOf(Math.max(...f)); f[i]!--; T--; } }
    const m = q(sum(), T), cum = (k: number) => { let s = 0; for (const [i, x] of v.entries()) { s += f[i]!; if (s >= k) return x; } return v[3]!; };
    const md = q(cum(10) + cum(11), 2);
    return {
      statement: c.t("Notes d'un groupe de 20 élèves.", "Marks of a group of 20 students."), figure: { kind: "table", head: [c.t("Note", "Mark"), ...v.map(String)], rows: [[c.t("Effectif", "Frequency"), ...f.map(String)]], alt: v.map((x, i) => `${x} : ${f[i]}`).join(", ") },
      question: c.t("Donne la moyenne et la médiane.", "Give the mean and the median."), ...multi([["m", c.t("Moyenne", "Mean"), num(m, { decimal: true })], ["e", c.t("Médiane", "Median"), num(md, { decimal: true })]]),
      solution: [`(${v.map((x, i) => `${x} × ${f[i]}`).join(" + ")}) ÷ 20 = ${sum()} ÷ 20 = ${c.dec(m)}`, c.t(`Médiane : entre la 10e et la 11e note, ${c.dec(md)}.`, `Median: between the 10th and 11th marks, ${c.dec(md)}.`)], hints: [c.t("Chaque note compte autant de fois que son effectif.", "Each mark counts as many times as its frequency.")],
    };
  },

  proba: (r, d, c) => {
    const [a, b, e] = [r.int(2, 9), r.int(2, 9), r.int(1, 7)], T = a + b + e;
    const statement = c.t(`Un sac contient ${a} jetons rouges, ${b} jetons verts et ${e} jetons jaunes. On tire un jeton au hasard.`, `A bag contains ${a} red, ${b} green and ${e} yellow counters. One counter is picked at random.`);
    const hints = [c.t("Cas favorables ÷ cas possibles.", "Favourable outcomes ÷ possible outcomes.")];
    if (d === 1) return { statement, question: c.t("Quelle est la probabilité d'obtenir un jeton rouge ?", "What is the probability of a red counter?"), input: "number", spec: num(q(a, T), { pit: [[q(a, b + e), c.t("Tu as comparé les rouges aux autres. En bas, il faut TOUS les jetons.", "You compared red with the others. The bottom needs ALL the counters.")], [q(1, 3), c.t("Trois couleurs, mais pas le même nombre de jetons : compte les jetons.", "Three colours, but not the same number of counters: count the counters.")], [a, c.t("Une probabilité est comprise entre 0 et 1 : divise par le total.", "A probability is between 0 and 1: divide by the total.")]] }), solution: [eqQ(`${a}/${T}`, q(a, T))], hints };
    if (d === 2) return { statement, question: c.t("Quelle est la probabilité de NE PAS obtenir un jeton vert ?", "What is the probability of NOT getting a green counter?"), input: "number", spec: num(q(a + e, T), { pit: [[q(b, T), c.t("C'est la probabilité d'obtenir un vert. On demande le contraire.", "That is the probability of green. The question asks for the opposite.")]] }), solution: [eqQ(`1 − ${b}/${T} = ${a + e}/${T}`, q(a + e, T))], hints: [...hints, c.t("P(contraire) = 1 − P.", "P(not A) = 1 − P(A).")] };
    const k = r.int(5, 9), cond = r.pick([0, 1]); const f = [...Array(36).keys()].filter((i) => { const s = Math.floor(i / 6) + (i % 6) + 2; return cond ? s >= k : s === k; }).length;
    return { statement: c.t("On lance deux dés à six faces et on additionne les points.", "Two six-sided dice are rolled and the scores are added."), question: cond ? c.t(`Quelle est la probabilité d'obtenir au moins ${k} ?`, `What is the probability of a total of at least ${k}?`) : c.t(`Quelle est la probabilité d'obtenir exactement ${k} ?`, `What is the probability of a total of exactly ${k}?`), input: "number", spec: num(q(f, 36), { pit: [[q(f, 12), c.t("Deux dés donnent 6 × 6 = 36 résultats, pas 12.", "Two dice give 6 × 6 = 36 outcomes, not 12.")], [q(1, 11), c.t("Les 11 totaux ne sont pas équiprobables : 7 sort bien plus souvent que 2.", "The 11 totals are not equally likely: 7 comes up far more often than 2.")]] }), solution: [c.t(`36 résultats équiprobables, dont ${f} favorables.`, `36 equally likely outcomes, ${f} of them favourable.`), eqQ(`${f}/36`, q(f, 36))], hints: [c.t("Fais un tableau 6 × 6.", "Draw a 6 × 6 table.")] };
  },

  "affine-image": (r, d, c) => {
    const a = r.nz(-6, 7), b = r.nz(-9, 9), x = r.nz(-7, 8), A = a === 1 ? 2 : a, Y = A * x + b, f = `f(x) = ${poly([b, A])}`;
    if (d === 1) return { statement: f, question: c.t(`Quelle est l'image de ${z(x)} ?`, `What is f(${z(x)})?`), input: "number", spec: num(Y, { pit: [[A + x + b, c.t("A x veut dire A FOIS x, pas A plus x.", "Ax means A TIMES x, not A plus x.")], [A * (x + b), c.t("Multiplie d'abord x, puis ajoute b.", "Multiply x first, then add b.")], [-A * x + b, c.t("Vérifie le signe du produit : mets x entre parenthèses.", "Check the sign of the product: put x in brackets.")]] }), solution: [`f(${z(x)}) = ${z(A)} × ${par(x)} ${plus(b)} = ${z(Y)}`], hints: [c.t("Remplace x par le nombre, avec des parenthèses s'il est négatif.", "Replace x with the number, in brackets if it is negative.")] };
    if (d === 2) return { statement: f, question: c.t(`Quel est l'antécédent de ${z(Y)} ?`, `For which x is f(x) = ${z(Y)}?`), input: "number", spec: num(x, { pit: [[A * Y + b, c.t("Tu as calculé l'image. L'antécédent, c'est le x de départ : résous une équation.", "You worked out f of that number. Here you look for the starting x: solve an equation.")], [q(Y + b, A), c.t("Le nombre b a changé de côté sans changer de signe.", "The number b moved across without changing sign.")]] }), solution: [`${poly([b, A])} = ${z(Y)}`, `x = ${z(x)}`], hints: [c.t("On connaît le résultat, on cherche x : c'est une équation.", "The result is known, x is not: it is an equation.")] };
    const [u, v] = distinct(r, 2, () => r.int(-5, 6)) as [number, number];
    return { statement: c.t(`f est une fonction affine : f(${z(u)}) = ${z(A * u + b)} et f(${z(v)}) = ${z(A * v + b)}.`, `f is a linear function f(x) = ax + b with f(${z(u)}) = ${z(A * u + b)} and f(${z(v)}) = ${z(A * v + b)}.`), question: c.t("Trouve a et b tels que f(x) = ax + b.", "Find a and b."), ...multi([["a", "a", num(A)], ["b", "b", num(b)]]), solution: [`a = (${z(A * v + b)} − ${par(A * u + b)}) ÷ (${z(v)} − ${par(u)}) = ${z(A)}`, `b = ${z(A * u + b)} − ${par(A)} × ${par(u)} = ${z(b)}`], hints: [c.t("a = variation de f ÷ variation de x.", "a = change in f ÷ change in x.")] };
  },

  "droite-lecture": (r, d, c) => {
    const a = d === 1 ? r.pick([1, 2, 3]) : r.nz(-3, 3), b = r.nz(-3, 3), half = d === 3;
    const A = half ? q(r.pick([-3, -1, 1, 3]), 2) : q(a), f = (m: typeof A, p: number) => `y = ${poly([p, m])}`;
    const good = f(A, b);
    const other = A.eq(q(b)) || b === 0 ? A.add(q(1)) : q(b);
    return {
      statement: c.t("Voici une droite tracée dans un repère.", "Here is a straight line on a grid."), figure: { kind: "plot", xmin: -6, xmax: 6, ymin: -6, ymax: 6, curves: [{ poly: [b, A.toNumber()] }], points: [{ x: 0, y: b }, half ? { x: 2, y: b + 2 * A.toNumber() } : { x: 1, y: b + a }], alt: c.t(`Droite passant par (0 ; ${z(b)}) et (${half ? 2 : 1} ; ${z(b + (half ? 2 : 1) * A.toNumber())}).`, `Line through (0, ${z(b)}) and (${half ? 2 : 1}, ${z(b + (half ? 2 : 1) * A.toNumber())}).`) },
      question: c.t("Quelle est son équation ?", "What is its equation?"), ...choice(r, good, [[f(A.neg(), b), c.t("Regarde si la droite monte ou descend.", "Check whether the line goes up or down.")], [f(A, -b), c.t("Regarde où la droite coupe l'axe vertical.", "Check where the line crosses the vertical axis.")], ...(other.isZero() ? [] : [[f(other, half ? b + 1 : a === b ? b + 1 : a), c.t("La pente et l'ordonnée à l'origine sont à revoir.", "Check both the gradient and the intercept.")] as const]), [f(A.add(q(1)).isZero() ? A.add(q(2)) : A.add(q(1)), b), c.t("Avance de 1 et compte de combien la droite monte.", "Move 1 across and count how far up the line goes.")]]),
      solution: [c.t(`Elle coupe l'axe vertical en ${z(b)}.`, `It crosses the vertical axis at ${z(b)}.`), half ? c.t(`Pour 2 pas à droite, elle varie de ${z(2 * A.toNumber())} : pente ${formatQ(A)}.`, `For 2 steps across it changes by ${z(2 * A.toNumber())}: gradient ${formatQ(A)}.`) : c.t(`Pour 1 pas à droite, elle varie de ${z(a)}.`, `For 1 step across it changes by ${z(a)}.`), good], hints: [c.t("b se lit sur l'axe vertical, a est la pente.", "b is read on the vertical axis, a is the gradient.")],
    };
  },

  volume: (r, d, c) => {
    const L = r.int(3, 12), W = r.int(2, 10), H = r.int(2, 9);
    if (d === 1) return { statement: c.t("Une caisse a la forme d'un pavé droit (dimensions en dm).", "A crate is a cuboid (lengths in dm)."), figure: { kind: "box", labels: { l: `${L}`, w: `${W}`, h: `${H}` }, alt: c.t(`Pavé droit ${L} × ${W} × ${H}.`, `Cuboid ${L} × ${W} × ${H}.`) }, question: c.t("Quel est son volume, en dm³ ?", "What is its volume, in dm³?"), input: "number", spec: num(L * W * H, { pit: [[L + W + H, c.t("Un volume est un produit, pas une somme.", "A volume is a product, not a sum.")], [L * W, c.t("C'est l'aire du fond. Multiplie encore par la hauteur.", "That is the area of the base. Multiply by the height as well.")]] }), solution: [`${L} × ${W} × ${H} = ${L * W * H}`], hints: [c.t("Longueur × largeur × hauteur.", "Length × width × height.")] };
    if (d === 2) { const R = r.int(2, 9), h = r.int(3, 15); return { statement: c.t(`Une citerne cylindrique a un rayon de ${R} dm et une hauteur de ${h} dm.`, `A cylindrical tank has radius ${R} dm and height ${h} dm.`), question: c.t("Son volume est kπ dm³. Combien vaut k ?", "Its volume is kπ dm³. What is k?"), input: "number", spec: num(R * R * h, { pit: [[2 * R * h, c.t("C'est le périmètre du disque (2πR) qui sert ici. Il faut son aire : πR².", "That uses the circumference (2πR). You need the area: πR².")], [R * h, c.t("Le rayon doit être au carré.", "The radius must be squared.")]] }), solution: [`V = π × R² × h = π × ${R * R} × ${h}`, `k = ${c.n(R * R * h)}`], hints: [c.t("Aire du disque : π × R², puis on multiplie par la hauteur.", "Area of the circle: π × R², then multiply by the height.")] }; }
    const s = 3 * r.int(1, 4), h = r.int(4, 15), cone = r.pick([true, false]);
    return { statement: cone ? c.t(`Un cône a un rayon de ${s} cm et une hauteur de ${h} cm.`, `A cone has radius ${s} cm and height ${h} cm.`) : c.t(`Une pyramide a pour base un carré de ${s} cm de côté et une hauteur de ${h} cm.`, `A pyramid has a square base of side ${s} cm and height ${h} cm.`), question: cone ? c.t("Son volume est kπ cm³. Combien vaut k ?", "Its volume is kπ cm³. What is k?") : c.t("Quel est son volume, en cm³ ?", "What is its volume, in cm³?"), input: "number", spec: num((s * s * h) / 3, { pit: [[s * s * h, c.t("C'est le volume du prisme ou du cylindre entier. Une pointe en remplit le tiers.", "That is the volume of the whole prism or cylinder. A pointed solid fills one third of it.")], [q(s * s * h, 2), c.t("On divise par 3, pas par 2 : la moitié, c'est pour l'aire d'un triangle.", "Divide by 3, not 2: a half is for the area of a triangle.")]] }), solution: [`${s}² × ${h} ÷ 3 = ${(s * s * h) / 3}`], hints: [c.t("Une pointe ne remplit qu'un tiers du prisme : on divise par 3.", "A pointed solid fills only one third of the prism: divide by 3.")] };
  },

  bases: (r, d, c) => {
    const b = d === 1 ? 2 : r.pick([2, 3, 5, 8]), N = r.int(d === 1 ? 5 : 20, d === 1 ? 31 : 150), s = N.toString(b);
    if (d < 3) return { statement: c.t(`Le nombre ${s} est écrit en base ${b}.`, `The number ${s} is written in base ${b}.`), question: c.t("Écris-le en base dix.", "Write it in base ten."), input: "number", spec: num(N, { pit: [[[...s].reduce((t, x) => t + Number(x), 0), c.t("Tu as additionné les chiffres. Chacun vaut selon son rang.", "You added the digits. Each is worth something according to its place.")]] }), solution: [[...s].map((x, i) => `${x} × ${b ** (s.length - 1 - i)}`).join(" + ") + ` = ${N}`], hints: [c.t(`Les rangs valent 1, ${b}, ${b * b}, ${b ** 3}…`, `The places are worth 1, ${b}, ${b * b}, ${b ** 3}…`)] };
    const div: string[] = []; for (let n = N; n > 0; n = Math.floor(n / b)) div.push(`${n} = ${b} × ${Math.floor(n / b)} + ${n % b}`);
    return { statement: c.t(`On écrit ${N} (base dix) en base ${b}.`, `Write ${N} (base ten) in base ${b}.`), question: c.t("Quelle est l'écriture obtenue ?", "What do you get?"), input: "number", spec: num(Number(s)), solution: [...div, c.t(`On lit les restes de bas en haut : ${s}.`, `Read the remainders from the bottom up: ${s}.`)], hints: [c.t(`Divise par ${b} plusieurs fois et garde les restes.`, `Divide by ${b} again and again and keep the remainders.`)] };
  },

  ensembles: (r, d, c) => {
    const both = r.int(3, 12), a = r.int(4, 18), b = r.int(4, 18), out = r.int(0, 9) + 1, T = a + b + both + out;
    const names: [string, string] = c.l === "en" ? ["Football", "Handball"] : ["Football", "Handball"];
    const statement = c.t(`Dans un groupe de ${T} élèves, ${a + both} jouent au football, ${b + both} au handball et ${out} à aucun des deux.`, `In a group of ${T} students, ${a + both} play football, ${b + both} play handball and ${out} play neither.`);
    if (d === 1) return { statement: c.t("Le diagramme montre combien d'élèves pratiquent chaque sport.", "The Venn diagram shows how many students play each sport."), figure: { kind: "venn", names, onlyA: `${a}`, both: `${both}`, onlyB: `${b}`, outside: `${out}`, alt: c.t(`Football seul ${a}, les deux ${both}, handball seul ${b}, aucun ${out}.`, `Football only ${a}, both ${both}, handball only ${b}, neither ${out}.`) }, question: c.t("Combien d'élèves pratiquent au moins un des deux sports ?", "How many students play at least one of the two sports?"), input: "number", spec: num(a + b + both, { pit: [[a + b, c.t("Ceux qui pratiquent les deux comptent aussi.", "Those who play both count too.")], [a + b + 2 * both, c.t("Ceux du milieu sont comptés deux fois.", "Those in the middle are counted twice.")], [a + b + both + out, c.t("Tu as compté aussi ceux qui ne pratiquent aucun sport.", "You also counted those who play neither.")]] }), solution: [`${a} + ${both} + ${b} = ${a + b + both}`], hints: [c.t("« Au moins un » : tout ce qui est dans les deux cercles.", "\"At least one\": everything inside the two circles.")] };
    const F = { kind: "venn" as const, names, onlyA: "", both: "?", onlyB: "", outside: `${out}`, alt: c.t("Deux cercles qui se coupent, intersection inconnue.", "Two overlapping circles, unknown intersection.") };
    if (d === 2) return { statement, figure: F, question: c.t("Combien d'élèves pratiquent les deux sports ?", "How many students play both sports?"), input: "number", spec: num(both, { pit: [[a + b + 2 * both - T, c.t("N'oublie pas d'enlever ceux qui ne pratiquent aucun sport.", "Do not forget to take away those who play neither.")]] }), solution: [`${T} − ${out} = ${T - out}`, `${a + both} + ${b + both} − ${T - out} = ${both}`], hints: ["n(A ∪ B) = n(A) + n(B) − n(A ∩ B)"] };
    return { statement, figure: F, question: c.t("Combien pratiquent les deux sports, et combien seulement le football ?", "How many play both sports, and how many play football only?"), ...multi([["b", c.t("Les deux", "Both"), num(both)], ["f", c.t("Football seulement", "Football only"), num(a)]]), solution: [`${a + both} + ${b + both} − ${T - out} = ${both}`, `${a + both} − ${both} = ${a}`], hints: ["n(A ∪ B) = n(A) + n(B) − n(A ∩ B)"] };
  },

  variation: (r, d, c) => {
    const inverse = d === 1 ? false : d === 2 ? true : r.pick([true, false]);
    if (d === 3 && !inverse) { const k = r.int(2, 6), [a, b] = distinct(r, 2, () => r.int(2, 9)) as [number, number]; return { statement: c.t(`y est proportionnel au carré de x. Quand x = ${a}, y = ${k * a * a}.`, `y varies directly as the square of x. When x = ${a}, y = ${k * a * a}.`), question: c.t(`Combien vaut y quand x = ${b} ?`, `What is y when x = ${b}?`), input: "number", spec: num(k * b * b, { pit: [[q(k * a * a * b, a), c.t("y suit le CARRÉ de x : si x double, y est multiplié par 4.", "y follows the SQUARE of x: if x doubles, y is multiplied by 4.")]] }), solution: [`y = kx², k = ${k * a * a} ÷ ${a * a} = ${k}`, `${k} × ${b * b} = ${k * b * b}`], hints: ["y = kx²"] }; }
    if (!inverse) { const k = r.int(2, 12), [a, b] = distinct(r, 2, () => r.int(2, 15)) as [number, number]; return { statement: c.t(`y est proportionnel à x. Quand x = ${a}, y = ${k * a}.`, `y varies directly as x. When x = ${a}, y = ${k * a}.`), question: c.t(`Combien vaut y quand x = ${b} ?`, `What is y when x = ${b}?`), input: "number", spec: num(k * b, { pit: [[k * a + (b - a), c.t("On n'ajoute pas la différence : on multiplie par le même coefficient.", "Do not add the difference: multiply by the same factor.")]] }), solution: [`k = ${k * a} ÷ ${a} = ${k}`, `${k} × ${b} = ${k * b}`], hints: ["y = kx"] }; }
    const [a, b] = distinct(r, 2, () => r.int(2, 12)) as [number, number], u = r.int(1, 6), men = a * u, days = b, men2 = b * u;
    return { statement: c.t(`${men} ouvriers font un travail en ${days} jours. Tous travaillent au même rythme.`, `${men} workers do a job in ${days} days. They all work at the same rate.`), question: c.t(`Combien de jours faut-il à ${men2} ouvriers ?`, `How many days would ${men2} workers take?`), input: "number", spec: num(a, { pit: [[q(days * men2, men), c.t("Plus il y a d'ouvriers, moins il faut de jours : ici, la proportion est inverse.", "The more workers, the fewer days: this is inverse proportion.")]] }), solution: [`${men} × ${days} = ${men * days}`, `${men * days} ÷ ${men2} = ${a}`], hints: [c.t("Plus d'ouvriers, moins de jours : le produit reste constant.", "More workers, fewer days: the product stays the same.")] };
  },

  formule: (r, d, c) => {
    const k = r.int(2, 9), S = [
      { f: "v = u + at", x: "a", good: "a = (v − u)/t", bad: ["a = v − u/t", "a = (u − v)/t", "a = t(v − u)"], l: 1 },
      { f: `P = 2(L + ${k})`, x: "L", good: `L = P/2 − ${k}`, bad: [`L = P − ${2 * k}`, `L = (P − ${k})/2`, `L = 2P − ${k}`], l: 1 },
      { f: `y = ${k}x + c`, x: "x", good: `x = (y − c)/${k}`, bad: [`x = y/${k} − c`, `x = ${k}(y − c)`, `x = (y + c)/${k}`], l: 1 },
      { f: "A = ½bh", x: "h", good: "h = 2A/b", bad: ["h = A/(2b)", "h = 2b/A", "h = 2Ab"], l: 1 },
      { f: "V = πr²h", x: "r", good: "r = √(V/(πh))", bad: ["r = V/(πh)", "r = √(Vπh)", "r = V/(2πh)"], l: 2 },
      { f: "E = ½mv²", x: "v", good: "v = √(2E/m)", bad: ["v = √(E/(2m))", "v = 2E/m", "v = √(2Em)"], l: 2 },
      { f: `y = √(x + ${k})`, x: "x", good: `x = y² − ${k}`, bad: [`x = y² + ${k}`, `x = (y − ${k})²`, `x = √y − ${k}`], l: 2 },
      { f: `T = ${k}√(L/g)`, x: "L", good: `L = gT²/${k * k}`, bad: [`L = gT²/${k}`, `L = T²/(${k * k}g)`, `L = gT/${k}`], l: 3 },
      { f: `y = (x + ${k})/(x − 1)`, x: "x", good: `x = (y + ${k})/(y − 1)`, bad: [`x = (y − ${k})/(y + 1)`, `x = (y − 1)/(y + ${k})`, `x = (y + ${k})/(1 − y)`], l: 3 },
      { f: `1/f = 1/u + 1/v`, x: "f", good: "f = uv/(u + v)", bad: ["f = u + v", "f = (u + v)/(uv)", "f = uv/(u − v)"], l: 3 },
      { f: `ax + ${k} = bx`, x: "x", good: `x = ${k}/(b − a)`, bad: [`x = ${k}/(a − b)`, `x = ${k}(b − a)`, `x = (b − a)/${k}`], l: 3 },
    ].filter((s) => s.l === d);
    const s = r.pick(S);
    return { statement: `${s.f}`, question: c.t(`Exprime ${s.x} en fonction du reste.`, `Make ${s.x} the subject of the formula.`), ...choice(r, s.good, s.bad.map((b) => [b, c.t("Vérifie en remplaçant les lettres par de petits nombres.", "Check by replacing the letters with small numbers.")] as const)), solution: [s.good], hints: [c.t(`Isole ${s.x} en défaisant les opérations dans l'ordre inverse.`, `Isolate ${s.x} by undoing the operations in reverse order.`)] };
  },

  /** Distance, milieu, vecteurs : le repère du collège au lycée. */
  "distance-milieu": (r, d, c) => {
    const xa = r.int(-6, 6), ya = r.int(-6, 6), P = (x: number, y: number) => `(${z(x)} ; ${z(y)})`;
    if (d === 1) { const dx = 2 * r.nz(-4, 4), dy = 2 * r.nz(-4, 4); return { statement: `A${P(xa, ya)}, B${P(xa + dx, ya + dy)}`, question: c.t("Donne les coordonnées du milieu de [AB].", "Give the coordinates of the midpoint of AB."), ...multi([["x", "x", num(xa + dx / 2)], ["y", "y", num(ya + dy / 2)]]), solution: [`x = (${z(xa)} + ${par(xa + dx)}) ÷ 2 = ${z(xa + dx / 2)}`, `y = (${z(ya)} + ${par(ya + dy)}) ÷ 2 = ${z(ya + dy / 2)}`], hints: [c.t("Le milieu est la moyenne des coordonnées.", "The midpoint is the average of the coordinates.")] }; }
    const [a, b, h] = r.pick(TRIPLES), sw = r.pick([true, false]); let dx = (sw ? a : b) * r.pick([1, -1]), dy = (sw ? b : a) * r.pick([1, -1]), N = h * h;
    if (d === 3) { do { dx = r.nz(-7, 7); dy = r.nz(-7, 7); N = dx * dx + dy * dy; } while (isSq(N)); }
    const [k, m] = surd(N);
    return { statement: `A${P(xa, ya)}, B${P(xa + dx, ya + dy)}`, question: d === 2 ? c.t("Calcule la distance AB.", "Work out the distance AB.") : c.t("Donne la distance AB, valeur exacte.", "Give the exact distance AB."), input: "number", spec: num(m === 1 ? k : `${k}√(${m})`, { pit: [[N, c.t("C'est AB². Prends la racine carrée.", "That is AB². Take the square root.")], [Math.abs(dx) + Math.abs(dy), c.t("On additionne les carrés, puis on prend la racine : la ligne droite est plus courte que le détour.", "Add the squares, then take the root: the straight line is shorter than the detour.")]] }), solution: [`AB² = ${par(dx)}² + ${par(dy)}² = ${N}`, `AB = ${m === 1 ? k : `√${N}${k > 1 ? ` = ${surdText(k, m)}` : ""}`}`], hints: ["AB² = (xB − xA)² + (yB − yA)²"] };
  },

  "vecteur-point": (r, d, c) => {
    for (;;) {
      const xa = r.int(-4, 4), ya = r.int(-3, 3), u = [r.nz(-4, 4), r.nz(-3, 3)] as const, v = [r.nz(-3, 3), r.nz(-3, 3)] as const, k = r.pick([2, -1, -2]);
      const [dx, dy] = d === 1 ? u : d === 2 ? [k * u[0], k * u[1]] : [u[0] + v[0], u[1] + v[1]];
      const x = xa + dx, y = ya + dy;
      if (Math.abs(x) > 6 || Math.abs(y) > 5 || (dx === 0 && dy === 0)) continue;
      const V = (w: readonly [number, number]) => `(${z(w[0])} ; ${z(w[1])})`, what = d === 1 ? "u" : d === 2 ? `${k === -1 ? "−" : z(k)}u` : "u + v";
      return {
        statement: c.t(`A${V([xa, ya])} et le vecteur u${V(u)}${d === 3 ? `, puis le vecteur v${V(v)}` : ""}.`, `A${V([xa, ya])} and the vector u${V(u)}${d === 3 ? `, and the vector v${V(v)}` : ""}.`), question: c.t(`Place le point B tel que le vecteur AB soit égal à ${what}.`, `Mark the point B so that the vector AB equals ${what}.`), ...point(x, y),
        solution: [`${what} = ${V([dx, dy])}`, `B(${z(xa)} ${plus(dx)} ; ${z(ya)} ${plus(dy)}) = ${V([x, y])}`], hints: [c.t("Pars de A, avance selon la première coordonnée, puis monte ou descends.", "Start from A, move across by the first component, then up or down.")],
      };
    }
  },

  /** Réels à comparer : fractions, racines, puissances. */
  "reels-ranger": (r, d, c) => {
    const pool: [string, number][] = [];
    for (let i = 0; i < 40; i++) {
      const k = r.int(0, d === 1 ? 1 : d === 2 ? 2 : 3);
      if (k === 0) { const b = r.int(2, 7), a = r.int(1, 5 * b); if (gcd(a, b) === 1) pool.push([`${a}/${b}`, a / b]); }
      else if (k === 1) { const n = r.int(2, 30); if (!isSq(n)) pool.push([`√${n}`, Math.sqrt(n)]); }
      else if (k === 2) { const a = r.int(2, 3), n = r.pick([2, 3, 5]); if (a * Math.sqrt(n) < 6) pool.push([`${a}√${n}`, a * Math.sqrt(n)]); }
      else { const n = r.pick([2, 3, 5, 7]); pool.push([`${n + 1} − √${n}`, n + 1 - Math.sqrt(n)]); }
    }
    pool.push(["1/2", 0.5], ["√2", Math.SQRT2], ["5/2", 2.5], ["√10", Math.sqrt(10)], ["9/2", 4.5]);
    const xs: [string, number][] = [];
    for (const p of pool) if (xs.length < (d === 1 ? 4 : 5) && xs.every((x) => Math.abs(x[1] - p[1]) > (d === 3 ? 0.08 : 0.15))) xs.push(p);
    const o = order(r, xs, "asc");
    return { statement: c.t("Voici des nombres réels.", "Here are some real numbers."), question: c.t("Range-les du plus petit au plus grand, sans calculatrice.", "Put them in order, smallest first, without a calculator."), input: o.input, spec: o.spec, solution: [o.sorted.join("  <  ")], hints: [c.t("Encadre chaque racine entre deux entiers : √10 est entre 3 et 4.", "Trap each root between two whole numbers: √10 is between 3 and 4."), c.t("Compare les carrés quand c'est serré.", "Compare the squares when it is close.")] };
  },

  /** Reconnaître des fonctions affines, linéaires, ni l'une ni l'autre. */
  "tri-fonctions": (r, d, c) => {
    const a = distinct(r, 6, () => r.int(2, 9));
    const items: [string, number][] = [[`f(x) = ${a[0]}x`, 0], [`g(x) = −${a[1]}x`, 0], [`h(x) = ${a[2]}x − ${a[3]}`, 1], [`k(x) = ${a[4]} − x`, 1], [`m(x) = x² + ${a[5]}`, 2], [d === 1 ? `p(x) = ${a[1]}/x` : d === 2 ? `p(x) = x(x + ${a[1]})` : `p(x) = (x + ${a[1]})² − x²`, d === 3 ? 1 : 2]];
    return { statement: c.t("Une fonction linéaire s'écrit ax ; une fonction affine s'écrit ax + b.", "Here, \"proportional\" means f(x) = ax; \"linear\" means f(x) = ax + b with b ≠ 0."), question: c.t("Range chaque fonction dans le panier le plus précis.", "Put each function in the most precise basket."), ...sort(r, items, c.l === "en" ? ["Proportional", "Linear, not proportional", "Neither"] : ["Linéaire", "Affine, non linéaire", "Ni l'une ni l'autre"]), solution: d === 3 ? [`(x + ${a[1]})² − x² = ${2 * a[1]!}x + ${a[1]! ** 2}`] : [c.t("Dès qu'il y a x² ou 1/x, la fonction n'est ni linéaire ni affine.", "As soon as there is x² or 1/x, it is neither.")], hints: [c.t("Développe avant de décider.", "Expand before you decide.")] };
  },

  expression: (r, d, c) => {
    const a = r.nz(-5, 6), b = r.nz(-7, 7), x = d === 1 ? r.int(2, 6) : r.nz(-6, -2), e = r.nz(-9, 9), A = a === 1 ? 2 : a, v = d === 3 ? A * x * x + b * x + e : A * x + b;
    return { statement: d === 3 ? `E = ${poly([e, b, A])}` : `E = ${poly([b, A])}`, question: c.t(`Combien vaut E quand x = ${z(x)} ?`, `What is E when x = ${z(x)}?`), input: "number", spec: num(v, { pit: [[d === 3 ? -A * x * x + b * x + e : A + x + b, c.t(`${d === 3 ? "Le carré d'un nombre négatif est positif : (−3)² = 9." : "Ax veut dire A fois x, pas A plus x."}`, `${d === 3 ? "The square of a negative number is positive: (−3)² = 9." : "Ax means A times x, not A plus x."}`)], [d === 3 ? A * x * x - b * x + e : -A * x + b, c.t("Vérifie les signes : mets x entre parenthèses avant de multiplier.", "Check the signs: put x in brackets before you multiply.")]] }), solution: [d === 3 ? `${par(A)} × ${x * x} + ${par(b)} × ${par(x)} ${plus(e)} = ${z(v)}` : `${par(A)} × ${par(x)} ${plus(b)} = ${z(v)}`], hints: [c.t("Mets x entre parenthèses : (−3)² = 9.", "Put x in brackets: (−3)² = 9.")] };
  },

  reduire: (r, d, c) => {
    const [a, b, e, f] = [r.nz(-9, 9), r.nz(-9, 9), r.nz(-9, 9), r.nz(-9, 9)], k = d === 3 ? r.pick([-1, 2, 3, -2]) : 1, m = d === 1 ? 0 : r.nz(-4, 4);
    const A = a + k * e, B = b + k * f;
    const text = `${poly([b, a])} ${k === 1 ? "+" : k === -1 ? "−" : k < 0 ? `− ${-k}` : `+ ${k}`}${k === 1 || k === -1 ? " " : ""}(${poly([f, e])})${m ? ` ${m < 0 ? "−" : "+"} ${Math.abs(m) === 1 ? "" : Math.abs(m)}x` : ""}`;
    return { statement: `${text} = ax + b`, question: c.t("Réduis : donne a et b.", "Simplify: give a and b."), ...multi([["a", "a", num(A + m)], ["b", "b", num(B)]]), solution: [`${poly([b, a])} ${k * e < 0 ? "−" : "+"} ${Math.abs(k * e) === 1 ? "" : Math.abs(k * e)}x ${plus(k * f)}${m ? ` ${m < 0 ? "−" : "+"} ${Math.abs(m) === 1 ? "" : Math.abs(m)}x` : ""}`, `a = ${z(A + m)} ; b = ${z(B)}`], hints: [c.t("Regroupe les x ensemble, les nombres ensemble.", "Collect the x terms together, the numbers together.")] };
  },

  interets: (r, d, c) => {
    const C = 10_000 * r.int(2, 40), t = r.pick([2, 4, 5, 10]), n = r.int(2, 6), who = r.pick(NAMES);
    if (d === 1) { const I = (C * t * n) / 100; return { statement: c.t(`${who} place ${c.fcfa(C)} à intérêts simples, au taux de ${t} % par an, pendant ${n} ans.`, `${who} invests ${c.fcfa(C)} at simple interest of ${t}% per year for ${n} years.`), question: c.t("Quel est le total des intérêts, en FCFA ?", "What is the total interest, in FCFA?"), input: "number", spec: num(I, { pit: [[(C * t) / 100, c.t("C'est l'intérêt d'UNE année. Multiplie par le nombre d'années.", "That is the interest for ONE year. Multiply by the number of years.")], [C + I, c.t("C'est le capital plus les intérêts. On demande les intérêts seuls.", "That is the capital plus the interest. The question asks for the interest only.")]] }), solution: [`${c.n(C)} × ${t} × ${n} ÷ 100 = ${c.n(I)}`], hints: [c.t("Intérêts simples : la même somme chaque année.", "Simple interest: the same amount every year.")] }; }
    const N = d === 2 ? 2 : 3, base = d === 2 ? C : 1_000_000 * r.int(1, 4), V = q(base).mul(q(100 + t, 100).pow(N)), CC = V.isInteger() ? base : 1_000_000, W = q(CC).mul(q(100 + t, 100).pow(N));
    return { statement: c.t(`On place ${c.fcfa(CC)} à intérêts composés, au taux de ${t} % par an.`, `${c.fcfa(CC)} is invested at compound interest of ${t}% per year.`), question: c.t(`Quelle est la valeur acquise au bout de ${N} ans, en FCFA ?`, `What is it worth after ${N} years, in FCFA?`), input: "number", spec: num(W, { pit: [[q(CC).add(q(CC * t * N, 100)), c.t("C'est le résultat à intérêts SIMPLES. En composés, les intérêts rapportent aussi.", "That is the result with SIMPLE interest. With compound interest the interest earns too.")]] }), solution: [`${c.n(CC)} × ${c.dec(q(100 + t, 100))}^${N} = ${c.dec(W)}`], hints: [c.t(`Chaque année, on multiplie par ${c.dec(q(100 + t, 100))}.`, `Every year you multiply by ${c.dec(q(100 + t, 100))}.`)] };
  },
} satisfies Record<string, Gen>;
