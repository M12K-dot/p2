import { Q, type Real, add, compare, div, exact, neg, sqrt, toNumber } from "./numbers";
import { formatQ, formatQuadratic, formatReal, paren } from "./format";

export type Quadratic = { a: Q; b: Q; c: Q };

export type Solution = {
  delta: Q;
  count: 0 | 1 | 2;
  /** Racines exactes, de la plus petite à la plus grande. */
  roots: Real[];
  steps: string[];
};

export const quad = (a: number | Q, b: number | Q, c: number | Q): Quadratic => ({
  a: a instanceof Q ? a : Q.of(a),
  b: b instanceof Q ? b : Q.of(b),
  c: c instanceof Q ? c : Q.of(c),
});

export function discriminant({ a, b, c }: Quadratic): Q {
  return b.mul(b).sub(new Q(4n).mul(a).mul(c));
}

export function setNotation(roots: Real[]): string {
  return roots.length === 0 ? "S = ∅" : `S = { ${roots.map((r) => formatReal(r)).join(" ; ")} }`;
}

/** Résolution exacte avec la démarche rédigée, étape par étape. */
export function solve(e: Quadratic): Solution {
  const { a, b, c } = e;
  if (a.isZero()) throw new Error("a doit être non nul pour une équation du second degré");
  const delta = discriminant(e);
  const steps: string[] = [];
  steps.push(`On écrit l'équation sous la forme ax² + bx + c = 0 : ${formatQuadratic(a, b, c)}.`);
  steps.push(`On identifie les coefficients : a = ${formatQ(a)}, b = ${formatQ(b)}, c = ${formatQ(c)}.`);
  const b2 = b.mul(b), fac = new Q(4n).mul(a).mul(c);
  steps.push(`Δ = b² − 4ac = ${paren(b)}² − 4 × ${paren(a)} × ${paren(c)} = ${formatQ(b2)} − ${paren(fac)} = ${formatQ(delta)}.`);

  const twoA = exact(new Q(2n).mul(a));
  const minusB = exact(b.neg());
  let roots: Real[] = [];
  if (delta.sign() > 0) {
    const sd = sqrt(exact(delta));
    const sdTxt = formatReal(sd);
    steps.push(`Δ > 0 : l'équation a deux solutions réelles distinctes.`);
    if (sdTxt !== `√${formatQ(delta)}`) steps.push(`On simplifie : √${formatQ(delta)} = ${sdTxt}.`);
    const x1 = div(add(minusB, neg(sd)), twoA);
    const x2 = div(add(minusB, sd), twoA);
    steps.push(`x₁ = (−b − √Δ) / (2a) = (${formatQ(b.neg())} − ${sdTxt}) / ${paren(new Q(2n).mul(a))} = ${formatReal(x1)}.`);
    steps.push(`x₂ = (−b + √Δ) / (2a) = (${formatQ(b.neg())} + ${sdTxt}) / ${paren(new Q(2n).mul(a))} = ${formatReal(x2)}.`);
    roots = [x1, x2].sort(compare);
  } else if (delta.isZero()) {
    const x0 = div(minusB, twoA);
    steps.push(`Δ = 0 : l'équation a une seule solution (dite double).`);
    steps.push(`x₀ = −b / (2a) = ${formatQ(b.neg())} / ${paren(new Q(2n).mul(a))} = ${formatReal(x0)}.`);
    roots = [x0];
  } else {
    steps.push(`Δ < 0 : la racine carrée d'un nombre négatif n'existe pas dans ℝ, l'équation n'a aucune solution réelle.`);
  }
  steps.push(`Conclusion : ${setNotation(roots)}.`);
  return { delta, count: roots.length as 0 | 1 | 2, roots, steps };
}

/** Vérification indépendante : P(x) ≈ 0 pour chaque racine (contrôle de cohérence). */
export function checkRoot(e: Quadratic, x: Real): boolean {
  const v = toNumber(x);
  const r = e.a.toNumber() * v * v + e.b.toNumber() * v + e.c.toNumber();
  return Math.abs(r) < 1e-9 * Math.max(1, Math.abs(e.a.toNumber()), Math.abs(e.b.toNumber()), Math.abs(e.c.toNumber()));
}
