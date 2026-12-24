/**
 * Exercices paramétrés : un générateur + une graine donnent toujours le même
 * énoncé, la même correction et la même réponse attendue. Le serveur ne fait
 * jamais confiance à un énoncé envoyé par le navigateur : il le régénère.
 * « Exercice similaire » = même générateur, même difficulté, autre graine.
 */
import { Q, type Real, exact } from "./numbers";
import { formatPoly, formatQ, formatQuadratic, formatReal, paren } from "./format";
import { type Quadratic, discriminant, solve } from "./quadratic";
import type { AnswerSpec, SimpleSpec } from "./validate";
import { Rng, type Difficulty, type InputKind } from "./rng";
import { ARCADE_GENERATORS, isArcadeKey, runArcade, type ArcadeKey } from "./arcade/registry";
import type { Figure, Layout } from "./arcade/figures";

export { Rng } from "./rng";
export type { Difficulty, InputKind } from "./rng";

export type Instance = {
  generator: GeneratorKey;
  seed: number;
  difficulty: Difficulty;
  /** Énoncé (texte brut, les formules en notation usuelle). */
  statement: string;
  /** Ce qu'on attend de l'élève, en une phrase. */
  question: string;
  input: InputKind | "multi";
  spec: AnswerSpec;
  /** Correction rédigée, étape par étape. */
  solution: string[];
  hints: string[];
  /** Figure à dessiner avec l'énoncé (courbe, triangle, diagramme…). */
  figure?: Figure;
  /** Présentation des manches à plusieurs réponses : cartes à relier ou paniers de tri. */
  layout?: Layout;
};

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31) + 1;

// ───────── outils d'écriture ─────────

const q = (n: number, d = 1) => new Q(BigInt(n), BigInt(d));
const R = (x: Q): Real => exact(x);
const qs = (x: Q) => x.toString(); // forme machine « -3/2 » pour les spécifications
const ctx = (e: Quadratic) => ({ a: qs(e.a), b: qs(e.b), c: qs(e.c) });
const poly = (e: Quadratic) => formatPoly([R(e.c), R(e.b), R(e.a)]);
const eq = (e: Quadratic) => formatQuadratic(e.a, e.b, e.c);
const exprOf = (r: Real) => formatReal(r, true).replace(/−/g, "-");
/** a(x − r₁)(x − r₂) développé. */
const fromRoots = (a: Q, r1: Q, r2: Q): Quadratic => ({ a, b: a.mul(r1.add(r2)).neg(), c: a.mul(r1).mul(r2) });
/** (x − r) écrit proprement : x − 3, x + 2, x. */
const factor = (r: Q) => (r.isZero() ? "x" : r.sign() > 0 ? `x − ${formatQ(r)}` : `x + ${formatQ(r.neg())}`);

function rootsSpec(e: Quadratic, roots: Real[]): SimpleSpec {
  return { type: "ROOT_SET", expected: roots.map(exprOf), quadratic: ctx(e), allowApprox: false, tolerance: 0.01 };
}

// ───────── générateurs par compétence ─────────

/** 1. Reconnaître une équation du second degré. */
function reconnaitre(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  const a = rng.nz(-5, 6), b = rng.nz(-9, 9), c = rng.nz(-9, 9), k = rng.int(2, 7);
  const good = d === 1
    ? `${eq({ a: q(a), b: q(b), c: q(c) })}`
    : d === 2 ? `${formatPoly([R(q(-c)), R(q(0)), R(q(a))])} = ${formatPoly([R(q(0)), R(q(b))])}` // ax² − c = bx
    : `x(x ${b < 0 ? "−" : "+"} ${Math.abs(b)}) = ${k}`;
  const goodWhy = d === 3 ? `En développant : x² ${b < 0 ? "−" : "+"} ${Math.abs(b)}x − ${k} = 0, il y a bien un terme en x² avec a = 1.` : "Une fois tout passé du même côté, le plus grand exposant de x est 2 et a ≠ 0.";
  const distractors = [
    { label: `${formatPoly([R(q(c)), R(q(b))])} = 0`, why: "Il n'y a pas de terme en x² : c'est une équation du premier degré." },
    { label: `x³ ${b < 0 ? "−" : "+"} ${Math.abs(b)}x = 0`, why: "Le plus grand exposant est 3 : ce n'est pas une équation du second degré." },
    { label: `(x + ${k})² = x² + ${k}`, why: `En développant, x² + ${2 * k}x + ${k * k} = x² + ${k} : les x² s'annulent, il reste une équation du premier degré.` },
    { label: `1/x + x = ${k}`, why: "x apparaît au dénominateur : ce n'est pas un polynôme." },
  ];
  const pool = d === 1 ? distractors.slice(0, 2) : rng.shuffle(distractors).slice(0, 3);
  const options = rng.shuffle([{ id: "ok", label: good }, ...pool.map((p, i) => ({ id: `d${i}`, label: p.label }))]);
  const ids = new Map(options.map((o, i) => [o.id, String.fromCharCode(97 + i)]));
  return {
    statement: "Une équation du second degré peut s'écrire ax² + bx + c = 0 avec a ≠ 0.",
    question: "Laquelle de ces équations est du second degré ?",
    input: "choice",
    spec: {
      type: "MULTIPLE_CHOICE",
      options: options.map((o) => ({ id: ids.get(o.id)!, label: o.label })),
      correct: ids.get("ok")!,
      explanations: Object.fromEntries(pool.map((p, i) => [ids.get(`d${i}`)!, p.why])),
    },
    solution: [`La bonne réponse est ${good}.`, goodWhy],
    hints: ["Passe tous les termes du même côté et développe si besoin.", "Regarde le plus grand exposant de x : il doit valoir 2."],
  };
}

/** 2. Identifier a, b et c. */
function coefficients(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  let a = rng.nz(-6, 6), b = rng.nz(-9, 9), c = rng.nz(-9, 9);
  let shown: string;
  const steps: string[] = [];
  if (d === 1) {
    shown = eq({ a: q(a), b: q(b), c: q(c) });
  } else if (d === 2) {
    if (rng.next() < 0.5) b = 0; else c = 0;
    shown = eq({ a: q(a), b: q(b), c: q(c) });
    steps.push(b === 0 ? "Il n'y a pas de terme en x : b = 0." : "Il n'y a pas de terme constant : c = 0.");
  } else {
    // a x² + (b + m) x = m x − c   →   a x² + b x + c = 0
    const m = rng.nz(-5, 5);
    a = Math.abs(a);
    const left = formatPoly([R(q(0)), R(q(b + m)), R(q(a))]), right = formatPoly([R(q(-c)), R(q(m))]);
    shown = `${left} = ${right}`;
    steps.push(`On passe tout à gauche : ${left} − (${right}) = 0.`);
  }
  const e = { a: q(a), b: q(b), c: q(c) };
  steps.push(`Forme ax² + bx + c = 0 : ${eq(e)}.`, `Donc a = ${formatQ(q(a))}, b = ${formatQ(q(b))}, c = ${formatQ(q(c))}.`);
  return {
    statement: `On considère l'équation ${shown}.`,
    question: "Donne les coefficients a, b et c de sa forme ax² + bx + c = 0.",
    input: "coefficients",
    spec: { type: "COEFFICIENTS", expected: ctx(e), acceptProportional: true },
    solution: steps,
    hints: ["a est devant x², b devant x, c est le nombre seul.", "Le signe « − » devant un terme fait partie du coefficient."],
  };
}

/** Équation aléatoire selon la difficulté et le signe voulu de Δ. */
function quadFor(rng: Rng, d: Difficulty, sign: -1 | 0 | 1): Quadratic {
  for (let i = 0; i < 200; i++) {
    let e: Quadratic;
    if (sign === 0) {
      // racine double r = p/den, a multiple de den² pour garder des coefficients entiers
      const den = d === 1 ? 1 : rng.pick([1, 2, 3]);
      const r = q(rng.nz(-7, 7), den);
      e = fromRoots(q((d === 1 ? 1 : rng.nz(-2, 2)) * Number(r.d) ** 2), r, r);
    } else {
      const lim = d === 1 ? 6 : 9;
      e = { a: q(d === 1 ? 1 : rng.nz(-5, 5)), b: q(rng.int(-lim * 2, lim * 2)), c: q(rng.nz(-lim * 3, lim * 3)) };
    }
    const D = discriminant(e);
    if (D.sign() !== sign) continue;
    if (d === 1 && sign > 0 && !isSquare(D)) continue;
    return e;
  }
  return sign > 0 ? { a: q(1), b: q(-5), c: q(6) } : sign < 0 ? { a: q(1), b: q(1), c: q(1) } : { a: q(1), b: q(-2), c: q(1) };
}
const isSquare = (x: Q) => { if (x.sign() < 0 || x.d !== 1n) return false; const r = BigInt(Math.round(Math.sqrt(Number(x.n)))); return r * r === x.n; };

/** 3. Calculer Δ. */
function discriminantGen(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  const e = quadFor(rng, d, rng.pick([-1, 1, 1, 0] as const));
  if (d >= 2 && e.b.sign() > 0 && rng.next() < 0.6) e.b = e.b.neg(); // les b négatifs piègent plus souvent
  const s = solve(e);
  return {
    statement: `On considère l'équation ${eq(e)}.`,
    question: "Calcule son discriminant Δ.",
    input: "number",
    spec: { type: "NUMERIC", expected: qs(discriminant(e)), role: "delta", quadratic: ctx(e), excluded: [], allowApprox: false, tolerance: 0.01 },
    solution: s.steps.slice(1, 3),
    hints: ["Δ = b² − 4ac.", "Mets les nombres négatifs entre parenthèses : (−3)² = 9."],
  };
}

/** 4. Nombre de solutions. */
function nombreSolutions(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  const sign = rng.pick([-1, 0, 1] as const);
  const e = quadFor(rng, d, sign);
  const s = solve(e);
  return {
    statement: `On considère l'équation ${eq(e)}.`,
    question: "Combien a-t-elle de solutions réelles ? (0, 1 ou 2)",
    input: "number",
    spec: { type: "NUMERIC", expected: String(s.count), role: "count", quadratic: ctx(e), excluded: [], allowApprox: false, tolerance: 0.01 },
    solution: [s.steps[2]!, s.steps[3]!],
    hints: ["Calcule d'abord Δ.", "Seul le signe de Δ compte : positif, nul ou négatif."],
  };
}

/** 5. Calculer les racines. */
function racines(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  let e: Quadratic;
  if (d === 1) {
    const r1 = rng.int(-7, 7);
    let r2 = rng.int(-7, 7);
    if (r2 === r1) r2 = r1 + rng.pick([-3, 2, 5]);
    e = fromRoots(q(1), q(r1), q(r2));
  } else if (d === 2) {
    const kind = rng.pick(["rational", "rational", "double", "none"] as const);
    if (kind === "rational") {
      const den = rng.pick([2, 3]);
      let num = rng.nz(-7, 7);
      if (num % den === 0) num += 1;
      e = fromRoots(q(den), q(num, den), q(rng.int(-5, 5)));
    } else e = quadFor(rng, 2, kind === "double" ? 0 : -1);
  } else {
    // racines irrationnelles : Δ positif non carré
    for (;;) {
      const cand = { a: q(rng.pick([1, 1, 2, -1, 3])), b: q(rng.int(-8, 8)), c: q(rng.nz(-9, 9)) };
      const D = discriminant(cand);
      if (D.sign() > 0 && !isSquare(D)) { e = cand; break; }
    }
  }
  const s = solve(e);
  return {
    statement: `Résous dans ℝ l'équation ${eq(e)}.`,
    question: "Donne l'ensemble des solutions (valeurs exactes, séparées par « ; », ou ∅).",
    input: "roots",
    spec: rootsSpec(e, s.roots),
    solution: s.steps,
    hints: ["Commence par calculer Δ = b² − 4ac.", "Si Δ > 0 : x = (−b ± √Δ) / (2a). Garde les racines carrées sous forme exacte."],
  };
}

/** 6. Problèmes contextualisés (réponse entière, une seule solution acceptable). */
function probleme(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  const kind = rng.pick(d === 1 ? (["champ", "consecutifs"] as const) : (["champ", "consecutifs", "allee", "carre"] as const));
  let statement: string, question: string, e: Quadratic, good: number, bad: Q, reason: string, setup: string[];
  switch (kind) {
    case "champ": {
      const w = rng.int(d === 1 ? 4 : 8, d === 1 ? 15 : 40), k = rng.int(2, d === 1 ? 6 : 15), A = w * (w + k);
      statement = `Un champ rectangulaire a une longueur qui dépasse sa largeur de ${k} m. Son aire est de ${A} m².`;
      question = "Quelle est la largeur du champ, en mètres ?";
      e = { a: q(1), b: q(k), c: q(-A) }; good = w; bad = q(-w - k);
      reason = "une largeur ne peut pas être négative.";
      setup = [`On note x la largeur (x > 0). La longueur vaut x + ${k}.`, `Aire : x(x + ${k}) = ${A}, soit ${eq(e)}.`];
      break;
    }
    case "consecutifs": {
      const n = rng.int(d === 1 ? 5 : 12, d === 1 ? 20 : 60), P = n * (n + 1);
      statement = `Le produit de deux entiers naturels consécutifs vaut ${P}.`;
      question = "Quel est le plus petit de ces deux entiers ?";
      e = { a: q(1), b: q(1), c: q(-P) }; good = n; bad = q(-n - 1);
      reason = "on cherche un entier naturel, donc positif.";
      setup = [`On note n le plus petit entier ; le suivant est n + 1.`, `n(n + 1) = ${P}, soit ${eq(e)}.`];
      break;
    }
    case "allee": {
      const c = rng.pick([6, 8, 10, 12, 14, 20]), x = rng.int(1, 4), T = (c + 2 * x) ** 2;
      statement = `Un jardin carré de ${c} m de côté est entouré d'une allée de largeur constante. Le jardin et l'allée occupent ensemble ${T} m².`;
      question = "Quelle est la largeur de l'allée, en mètres ?";
      // (c + 2x)² = T  →  4x² + 4c x + c² − T = 0
      e = { a: q(4), b: q(4 * c), c: q(c * c - T) }; good = x; bad = q(-x - c);
      reason = "une largeur d'allée est positive.";
      setup = [`On note x la largeur de l'allée. Le grand carré a pour côté ${c} + 2x.`, `(${c} + 2x)² = ${T}, soit ${eq(e)}.`];
      break;
    }
    case "carre": {
      const m = rng.int(2, 6), x = rng.int(m + 2, 15), N = x * x - m * x;
      statement = `Le carré d'un nombre positif, diminué de ${m} fois ce nombre, vaut ${N}.`;
      question = "Quel est ce nombre ?";
      e = { a: q(1), b: q(-m), c: q(-N) }; good = x; bad = q(m - x);
      reason = "le nombre cherché est positif.";
      setup = [`On note x le nombre (x > 0).`, `x² − ${m}x = ${N}, soit ${eq(e)}.`];
      break;
    }
  }
  const s = solve(e);
  return {
    statement, question, input: "number",
    spec: { type: "NUMERIC", expected: String(good), role: "value", quadratic: ctx(e), excluded: [{ value: qs(bad), reason }], allowApprox: false, tolerance: 0.01 },
    solution: [...setup, ...s.steps.slice(1, -1), `${formatQ(bad)} ne convient pas : ${reason}`, `Réponse : ${good}.`],
    hints: ["Choisis une inconnue et écris l'égalité de l'énoncé.", "Résous l'équation, puis garde la solution qui a un sens."],
  };
}

/** 7. Exercice complexe en plusieurs étapes : forme développée, Δ, solutions. */
function complexe(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  // (x − p)² = m x + n  ou  (αx + β)(x − γ) = δ
  let shown: string, e: Quadratic;
  for (;;) {
    if (rng.next() < 0.5) {
      const p = rng.nz(-5, 5), m = rng.int(-6, 6), n = rng.int(-9, 9);
      shown = `(${factor(q(p))})² = ${formatPoly([R(q(n)), R(q(m))])}`;
      e = { a: q(1), b: q(-2 * p - m), c: q(p * p - n) };
    } else {
      const al = rng.nz(-3, 3), be = rng.nz(-6, 6), ga = rng.nz(-5, 5), de = rng.int(-9, 9);
      shown = `(${formatPoly([R(q(be)), R(q(al))])})(${factor(q(ga))}) = ${de}`;
      e = { a: q(al), b: q(be - al * ga), c: q(-be * ga - de) };
    }
    if (e.a.isZero()) continue;
    const D = discriminant(e);
    if (d === 3 ? D.sign() > 0 && !isSquare(D) : D.sign() >= 0) break;
  }
  const s = solve(e);
  return {
    statement: `Résous dans ℝ l'équation ${shown}.`,
    question: "Réponds étape par étape.",
    input: "multi",
    spec: {
      type: "MULTI_STEP",
      parts: [
        { id: "coef", label: "Forme ax² + bx + c = 0", spec: { type: "COEFFICIENTS", expected: ctx(e), acceptProportional: true } },
        { id: "delta", label: "Δ", spec: { type: "NUMERIC", expected: qs(discriminant(e)), role: "delta", quadratic: ctx(e), excluded: [], allowApprox: false, tolerance: 0.01 } },
        { id: "racines", label: "Solutions", spec: rootsSpec(e, s.roots) },
      ],
    },
    solution: [`On développe et on passe tout à gauche : ${poly(e)} = 0.`, ...s.steps.slice(1)],
    hints: ["Développe chaque membre, puis passe tout du même côté.", "Ensuite, méthode habituelle : a, b, c, puis Δ, puis les solutions."],
  };
}


// ───────── générateurs des mini-jeux (mêmes garanties : graine → énoncé, correction, réponse) ─────────

/** Équation à racines entières distinctes, coefficients raisonnables. */
function integerRootsEq(rng: Rng, d: Difficulty): { e: Quadratic; r1: number; r2: number } {
  for (;;) {
    const a = d === 1 ? 1 : rng.pick([1, 1, 2, -1, 3, -2]);
    const r1 = rng.int(-7, 7), r2 = rng.int(-7, 7);
    if (r1 === r2) continue;
    const e = fromRoots(q(a), q(r1), q(r2));
    if (e.b.isZero() || e.c.isZero()) continue; // les trois coefficients non nuls : chaque étape compte
    return { e, r1: Math.min(r1, r2), r2: Math.max(r1, r2) };
  }
}

/** 8. Chasse à l'erreur : une résolution contient une ligne fausse, l'élève la trouve. */
function erreur(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  const { e } = integerRootsEq(rng, d);
  const { a, b, c } = e;
  const D = discriminant(e);
  const sd = Math.round(Math.sqrt(D.toNumber()));
  const twoA = a.mul(q(2));
  const x1 = b.neg().sub(q(sd)).div(twoA), x2 = b.neg().add(q(sd)).div(twoA);
  const lines = {
    coef: `a = ${formatQ(a)}, b = ${formatQ(b)}, c = ${formatQ(c)}`,
    delta: `Δ = ${paren(b)}² − 4 × ${paren(a)} × ${paren(c)} = ${formatQ(D)}`,
    racine: `√Δ = ${sd}`,
    x1: `x₁ = (${formatQ(b.neg())} − ${sd}) / ${paren(twoA)} = ${formatQ(x1)}`,
    x2: `x₂ = (${formatQ(b.neg())} + ${sd}) / ${paren(twoA)} = ${formatQ(x2)}`,
  };
  const kinds = d === 1 ? ["delta", "x1"] as const : ["delta", "x1", "x2", "coef"] as const;
  const kind = rng.pick(kinds);
  let why: string, fix: string;
  if (kind === "delta" && b.sign() < 0) {
    const wrong = b.mul(b).neg().sub(q(4).mul(a).mul(c)); // −b² au lieu de (b)²
    lines.delta = `Δ = ${formatQ(b)}² − 4 × ${paren(a)} × ${paren(c)} = ${formatQ(wrong)}`;
    why = `Le carré d'un nombre est toujours positif : ${paren(b)}² = ${formatQ(b.mul(b))}. Écrire ${formatQ(b)}² sans parenthèses a fait perdre le signe.`;
    fix = `Δ = ${formatQ(D)}`;
  } else if (kind === "delta") {
    const wrong = b.mul(b).sub(a.mul(c)); // facteur 4 oublié
    lines.delta = `Δ = ${paren(b)}² − ${paren(a)} × ${paren(c)} = ${formatQ(wrong)}`;
    why = "La formule est Δ = b² − 4ac : le facteur 4 a été oublié.";
    fix = `Δ = ${formatQ(D)}`;
  } else if (kind === "x1") {
    const wrong = b.neg().sub(q(sd)).div(a); // oubli du 2 de 2a
    lines.x1 = `x₁ = (${formatQ(b.neg())} − ${sd}) / ${paren(a)} = ${formatQ(wrong)}`;
    why = `On divise par 2a = ${formatQ(twoA)}, pas par a.`;
    fix = `x₁ = ${formatQ(x1)}`;
  } else if (kind === "x2") {
    const wrong = b.add(q(sd)).div(twoA); // b au lieu de −b
    lines.x2 = `x₂ = (${formatQ(b)} + ${sd}) / ${paren(twoA)} = ${formatQ(wrong)}`;
    why = `La formule commence par −b, ici −b = ${formatQ(b.neg())}.`;
    fix = `x₂ = ${formatQ(x2)}`;
  } else {
    lines.coef = `a = ${formatQ(a)}, b = ${formatQ(b.neg())}, c = ${formatQ(c)}`;
    why = `Dans ${eq(e)}, le coefficient de x est ${formatQ(b)} : le signe fait partie du coefficient.`;
    fix = `b = ${formatQ(b)}`;
  }
  const order = ["coef", "delta", "racine", "x1", "x2"] as const;
  const ids = ["a", "b", "c", "d", "e"];
  const options = order.map((k, i) => ({ id: ids[i]!, label: lines[k] }));
  const correct = ids[order.indexOf(kind)]!;
  return {
    statement: `Un élève a résolu ${eq(e)}. Une seule ligne de sa résolution est fausse.`,
    question: "Quelle ligne contient l'erreur ?",
    input: "choice",
    spec: {
      type: "MULTIPLE_CHOICE", options, correct,
      explanations: Object.fromEntries(ids.filter((x) => x !== correct).map((x) => [x, "Cette ligne est juste : refais le calcul pour t'en convaincre, puis cherche plus loin."])),
    },
    solution: [`La ligne fausse : ${options.find((o) => o.id === correct)!.label}.`, why, `Correction : ${fix}.`, `Résultat : ${setNotationOf([x1, x2])}.`],
    hints: ["Refais chaque ligne dans l'ordre, sans regarder le résultat de l'élève.", "Pièges classiques : le signe de b, le carré d'un négatif, le 2 de 2a."],
  };
}
const setNotationOf = (xs: Q[]) => `S = {${[...xs].sort((u, v) => u.cmp(v)).map((x) => formatQ(x)).join(" ; ")}}`;

/** 9. Paires : relier chaque équation à son nombre de solutions. */
function paires(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  const want = rng.shuffle([0, 1, 2]);
  const eqs: Quadratic[] = [];
  for (const n of want) {
    for (;;) {
      const a = rng.nz(d === 1 ? 1 : -3, 3), r = rng.int(-6, 6);
      let e: Quadratic;
      if (n === 1) e = { a: q(a), b: q(-2 * a * r), c: q(a * r * r) };
      else if (n === 2) { const s = rng.int(-6, 6); if (s === r) continue; e = fromRoots(q(a), q(r), q(s)); }
      else { const k = rng.int(1, 9); e = { a: q(a), b: q(-2 * a * r), c: q(a * r * r + a * k) }; } // a(x − r)² + ak
      if (e.b.isZero() && d > 1) continue;
      eqs.push(e); break;
    }
  }
  const opts = [{ id: "s0", label: "Aucune solution" }, { id: "s1", label: "Une solution" }, { id: "s2", label: "Deux solutions" }];
  const names = ["e1", "e2", "e3"];
  return {
    statement: "Relie chaque équation à son nombre de solutions réelles.",
    question: "Pour chaque équation, choisis le bon nombre de solutions.",
    input: "multi",
    spec: {
      type: "MULTI_STEP",
      parts: eqs.map((e, i) => ({
        id: names[i]!, label: `${eq(e)}`,
        spec: { type: "MULTIPLE_CHOICE" as const, options: opts, correct: `s${want[i]}`, explanations: { s0: "Il faudrait Δ < 0.", s1: "Il faudrait Δ = 0.", s2: "Il faudrait Δ > 0." } },
      })),
    },
    solution: eqs.map((e, i) => { const D = discriminant(e); return `${eq(e)} : Δ = ${formatQ(D)} ${D.sign() > 0 ? "> 0, deux solutions" : D.isZero() ? "= 0, une solution" : "< 0, aucune solution"}${want[i] === 1 ? " (double)" : ""}.`; }),
    hints: ["Calcule Δ = b² − 4ac pour chaque équation.", "Δ > 0 : deux solutions ; Δ = 0 : une ; Δ < 0 : aucune."],
  };
}

/** 10. Forge de la formule : compléter −b, Δ et 2a, puis donner les solutions. */
function formule(rng: Rng, d: Difficulty): Omit<Instance, "generator" | "seed" | "difficulty"> {
  let e: Quadratic;
  if (d === 3) {
    for (;;) { e = { a: q(rng.nz(-3, 3)), b: q(rng.int(-7, 7)), c: q(rng.int(-6, 6)) }; const D = discriminant(e); if (D.sign() > 0 && !isSquare(D)) break; }
  } else e = integerRootsEq(rng, d).e;
  const s = solve(e);
  const num = (expected: Q) => ({ type: "NUMERIC" as const, expected: qs(expected), role: "value" as const, excluded: [], allowApprox: false, tolerance: 0.01 });
  return {
    statement: `On résout ${eq(e)} avec la formule x = (−b ± √Δ) / (2a).`,
    question: "Complète chaque morceau de la formule, puis donne les solutions.",
    input: "multi",
    spec: {
      type: "MULTI_STEP",
      parts: [
        { id: "moins_b", label: "−b", spec: num(e.b.neg()) },
        { id: "delta", label: "Δ", spec: { type: "NUMERIC", expected: qs(discriminant(e)), role: "delta", quadratic: ctx(e), excluded: [], allowApprox: false, tolerance: 0.01 } },
        { id: "deux_a", label: "2a", spec: num(e.a.mul(q(2))) },
        { id: "racines", label: "Solutions", spec: rootsSpec(e, s.roots) },
      ],
    },
    solution: [`−b = ${formatQ(e.b.neg())} ; 2a = ${formatQ(e.a.mul(q(2)))}.`, ...s.steps.slice(2)],
    hints: ["−b est l'opposé de b : si b est négatif, −b est positif.", "Δ = b² − 4ac, puis x = (−b ± √Δ) / (2a)."],
  };
}

export const GENERATORS = {
  "reconnaitre.v1": { skill: "EQ2_RECONNAITRE", run: reconnaitre },
  "coefficients.v1": { skill: "EQ2_COEFFICIENTS", run: coefficients },
  "discriminant.v1": { skill: "EQ2_DISCRIMINANT", run: discriminantGen },
  "nombre-solutions.v1": { skill: "EQ2_NB_SOLUTIONS", run: nombreSolutions },
  "racines.v1": { skill: "EQ2_RACINES", run: racines },
  "probleme.v1": { skill: "EQ2_PROBLEMES", run: probleme },
  "complexe.v1": { skill: "EQ2_COMPLEXES", run: complexe },
  "erreur.v1": { skill: "EQ2_RACINES", run: erreur },
  "paires.v1": { skill: "EQ2_NB_SOLUTIONS", run: paires },
  "formule.v1": { skill: "EQ2_RACINES", run: formule },
} as const;
/** Générateurs rattachés à une compétence dans le code (chapitre pilote). */
export type ChapterGeneratorKey = keyof typeof GENERATORS;
export const isChapterGenerator = (k: string): k is ChapterGeneratorKey => Object.hasOwn(GENERATORS, k);
/** Tous les générateurs jouables : chapitre pilote et arcade (bilingue, partagé entre classes). */
export type GeneratorKey = ChapterGeneratorKey | ArcadeKey;
export const isGeneratorKey = (k: string): k is GeneratorKey => isChapterGenerator(k) || isArcadeKey(k);
export const ARCADE_KEYS: readonly ArcadeKey[] = ARCADE_GENERATORS;

/** Langue des textes produits par un générateur. */
export const localeOfGenerator = (k: string): "fr" | "en" => (k.endsWith(".en.v1") ? "en" : "fr");

export function generate(key: GeneratorKey, seed: number, difficulty: Difficulty): Instance {
  if (!Number.isInteger(seed) || seed < 1 || seed > 2 ** 31) throw new Error("graine invalide");
  const rng = new Rng(seed * 7919 + difficulty);
  const body = isChapterGenerator(key) ? GENERATORS[key].run(rng, difficulty) : runArcade(key, rng, difficulty);
  return { generator: key, seed, difficulty, ...body };
}
