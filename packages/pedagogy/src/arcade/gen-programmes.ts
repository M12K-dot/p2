/**
 * Leçons des programmes que les autres jeux ne couvraient pas encore
 * (inventaire leçon par leçon : coverage.ts). Mêmes règles que les autres
 * générateurs : bilingues, exacts, sans connaître la classe qui les joue.
 */
import { type Gen, type Q, choice, distinct, formatQ, gcd, multi, num, pairs, point, poly, q, roots, sort, z } from "./core";
import { cplx } from "./gen-lycee";

const V2 = (x: number, y: number) => `(${z(x)} ; ${z(y)})`;
const pad3 = (x: number) => `${String(x).padStart(3, "0")}°`;
const V3 = (x: number, y: number, w: number) => `(${z(x)} ; ${z(y)} ; ${z(w)})`;
const par2 = (x: number) => (x < 0 ? `(${z(x)})` : String(x));
/** « + 3 », « − 3 » précédé d'une espace, rien pour 0. */
const sgnN = (v: number) => (v === 0 ? "" : ` ${v < 0 ? "−" : "+"} ${Math.abs(v)}`);
/** Terme « − 4x » à la suite d'une expression (rien si le coefficient est nul). */
const term = (k: number, v: string, first = false) => (k === 0 ? "" : `${first ? (k < 0 ? "−" : "") : k < 0 ? " − " : " + "}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`);
const lincomb = (ks: readonly number[], vs: readonly string[]) => { let out = ""; ks.forEach((k, i) => { out += term(k, vs[i]!, out === ""); }); return out || "0"; };
const poly2 = (a: number, b: number) => lincomb([a, b], ["x", "y"]);
const poly3 = (a: number, b: number, e: number) => lincomb([a, b, e], ["x", "y", "z"]);
const SUP = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"];
const cmpR = (l: number, R: string, v: number) => (R === "<" ? l < v : R === "≤" ? l <= v : R === ">" ? l > v : l >= v);

// ───────── figures planes ─────────
const SHAPES = [
  ["carré", "square", "4 côtés égaux et 4 angles droits", "4 equal sides and 4 right angles"],
  ["rectangle", "rectangle", "4 angles droits, côtés pas tous égaux", "4 right angles, sides not all equal"],
  ["losange", "rhombus", "4 côtés égaux, aucun angle droit", "4 equal sides, no right angle"],
  ["parallélogramme", "parallelogram", "côtés opposés parallèles, aucun angle droit, côtés pas tous égaux", "opposite sides parallel, no right angle, sides not all equal"],
  ["triangle équilatéral", "equilateral triangle", "3 côtés égaux", "3 equal sides"],
  ["triangle isocèle", "isosceles triangle", "3 côtés, exactement 2 égaux", "3 sides, exactly 2 of them equal"],
  ["triangle rectangle", "right-angled triangle", "3 côtés, un angle droit", "3 sides, one right angle"],
  ["cercle", "circle", "tous ses points à la même distance du centre", "every point the same distance from the centre"],
] as const;
/** « Un carré est toujours un rectangle » : vrai ou faux. */
const FAMILY = [
  [0, 1, true], [0, 2, true], [0, 3, true], [1, 3, true], [2, 3, true], [4, 5, true],
  [1, 0, false], [2, 0, false], [3, 1, false], [3, 2, false], [5, 4, false], [1, 2, false],
] as const;
const an = (en: string) => (/^[aeiou]/.test(en) ? `an ${en}` : `a ${en}`);
const un = (fr: string) => (/^(cercle|carré|rectangle|losange|parallélogramme|triangle)/.test(fr) ? `un ${fr}` : fr);

// ───────── espace : le cube ABCDEFGH ─────────
const CUBE: Record<string, readonly [number, number, number]> = { A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0], E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1] };
const sub3 = (a: readonly number[], b: readonly number[]) => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const cross3 = (a: readonly number[], b: readonly number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const dot3 = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const isZero3 = (a: readonly number[]) => a.every((x) => x === 0);
/** 0 parallèles, 1 sécantes, 2 non coplanaires ; null : la même droite. */
function lines(l: string, m: string): 0 | 1 | 2 | null {
  const [P, Q] = [CUBE[l[0]!]!, CUBE[l[1]!]!], [R, S] = [CUBE[m[0]!]!, CUBE[m[1]!]!], u = sub3(Q, P), v = sub3(S, R), w = sub3(R, P);
  if (isZero3(cross3(u, v))) return isZero3(cross3(u, w)) ? null : 0;
  return dot3(cross3(u, v), w) === 0 ? 1 : 2;
}
/** 0 parallèle au plan, 1 sécante, 2 contenue. */
function linePlane(l: string, p: string): 0 | 1 | 2 {
  const [P, Q] = [CUBE[l[0]!]!, CUBE[l[1]!]!], A = CUBE[p[0]!]!, B = CUBE[p[1]!]!, C = CUBE[p[2]!]!;
  const n = cross3(sub3(B, A), sub3(C, A));
  if (dot3(n, sub3(Q, P)) !== 0) return 1;
  return dot3(n, sub3(P, A)) === 0 ? 2 : 0;
}
const EDGES = ["AB", "BC", "CD", "DA", "EF", "FG", "GH", "HE", "AE", "BF", "CG", "DH"];
const DIAGS = ["AC", "BD", "EG", "FH", "AF", "BE", "CH", "DG", "AH", "DE", "BG", "CF", "AG", "BH"];
const PLANES = ["ABC", "EFG", "ABF", "BCG", "CDH", "ADH", "ACG", "BDH", "ABG", "EHC"];

// ───────── relèvements ─────────
const COMPASS = [["nord", "north", 0], ["nord-est", "north-east", 45], ["est", "east", 90], ["sud-est", "south-east", 135], ["sud", "south", 180], ["sud-ouest", "south-west", 225], ["ouest", "west", 270], ["nord-ouest", "north-west", 315]] as const;

export const programmes = {
  /** CEP : reconnaître les figures usuelles par leurs propriétés. */
  "figures-planes": (r, d, c) => {
    const name = (i: number) => c.t(SHAPES[i]![0], SHAPES[i]![1]);
    if (d === 1) {
      const ids = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4);
      const list = ids.map((i) => [c.t(SHAPES[i]![2], SHAPES[i]![3]), name(i)] as const);
      return { statement: c.t("Chaque figure se reconnaît à ses propriétés.", "Each shape can be recognised by its properties."), question: c.t("Relie chaque description à sa figure.", "Match each description to its shape."), ...pairs(r, list), solution: list.map(([p, n]) => `${p} : ${n}`), hints: [c.t("Compte d'abord les côtés, puis regarde les angles droits.", "Count the sides first, then look for right angles.")] };
    }
    if (d === 2) {
      const facts = r.shuffle(FAMILY).slice(0, 5);
      const items = facts.map(([a, b, ok]) => [c.t(`${un(SHAPES[a][0]).replace(/^./, (x) => x.toUpperCase())} est toujours ${un(SHAPES[b][0])}.`, `${an(SHAPES[a][1]).replace(/^./, (x) => x.toUpperCase())} is always ${an(SHAPES[b][1])}.`), ok ? 0 : 1] as const);
      return { statement: c.t("Les figures forment des familles : une figure peut appartenir à plusieurs.", "Shapes form families: one shape can belong to several."), question: c.t("Range chaque phrase : vraie ou fausse ?", "Sort each sentence: true or false?"), ...sort(r, items, [c.t("Vrai", "True"), c.t("Faux", "False")]), solution: facts.map(([a, b, ok]) => `${name(a)} → ${name(b)} : ${ok ? c.t("vrai", "true") : c.t("faux", "false")}`), hints: [c.t("Un carré a toutes les propriétés du rectangle et du losange.", "A square has every property of a rectangle and of a rhombus.")] };
    }
    const eqL = r.pick([true, false]), perp = r.pick([true, false]), good = eqL && perp ? 0 : eqL ? 1 : perp ? 2 : 3;
    const desc = c.t(`Les diagonales d'un quadrilatère se coupent en leur milieu${eqL ? ", ont la même longueur" : ""}${perp ? ", sont perpendiculaires" : ""}${!eqL && !perp ? ", sans être perpendiculaires ni de même longueur" : ""}.`, `The diagonals of a quadrilateral cross at their midpoints${eqL ? ", have the same length" : ""}${perp ? ", are perpendicular" : ""}${!eqL && !perp ? ", but are neither perpendicular nor the same length" : ""}.`);
    return {
      statement: desc, question: c.t("Quel est ce quadrilatère ?", "Which quadrilateral is it?"),
      ...choice(r, name(good), [0, 1, 2, 3].filter((i) => i !== good).map((i) => [name(i), c.t("Diagonales de même longueur : rectangle ; perpendiculaires : losange ; les deux : carré.", "Equal diagonals: rectangle; perpendicular: rhombus; both: square.")] as const)),
      solution: [c.t("Milieu commun : parallélogramme.", "Common midpoint: parallelogram."), c.t(`Donc : ${name(good)}.`, `So: ${name(good)}.`)], hints: [c.t("Pars du parallélogramme et ajoute une propriété à la fois.", "Start from the parallelogram and add one property at a time.")],
    };
  },

  /** BEPC : fraction rationnelle, condition d'existence, valeur et simplification. */
  "fraction-rationnelle": (r, d, c) => {
    if (d < 3) {
      let a: number, b: number, k: number, h: number;
      do { a = r.nz(-5, 5); b = r.int(-9, 9); k = r.pick([1, 2, 3]); h = r.nz(-6, 6); } while (a * h + b === 0);
      const F = `(${poly([b, a])})/(${poly([-k * h, k])})`;
      if (d === 1) return { statement: `F(x) = ${F}`, question: c.t("Pour quelle valeur de x la fraction F(x) n'existe-t-elle pas ?", "For which value of x is F(x) not defined?"), input: "number", spec: num(h, { pit: [[-h, c.t(`Résous ${poly([-k * h, k])} = 0 : attention au signe.`, `Solve ${poly([-k * h, k])} = 0: check the sign.`)], [q(-b, a), c.t("C'est le numérateur qui s'annule là. Seul le dénominateur interdit une valeur.", "The numerator is zero there. Only the denominator rules out a value.")]] }), solution: [`${poly([-k * h, k])} = 0`, `x = ${z(h)}`], hints: [c.t("On ne divise jamais par 0 : cherche quand le dénominateur vaut 0.", "You can never divide by 0: find when the denominator is 0.")] };
      let t: number; do t = r.int(-5, 5); while (t === h);
      const v = q(a * t + b, k * (t - h));
      return { statement: `F(x) = ${F}`, question: c.t(`Calcule F(${z(t)}), sous forme de fraction irréductible.`, `Work out F(${z(t)}), as a fraction in its lowest terms.`), input: "number", spec: num(v), solution: [`F(${z(t)}) = ${z(a * t + b)}/${z(k * (t - h))} = ${formatQ(v)}`], hints: [c.t("Remplace x partout, calcule le haut et le bas séparément, puis simplifie.", "Replace x everywhere, work out the top and the bottom separately, then simplify.")] };
    }
    const m = r.int(1, 9), kind = r.int(0, 2), s = r.pick([1, -1]);
    const [top, bot, good, w] = kind === 0 ? [poly([-m * m, 0, 1]), poly([s * m, 1]), poly([-s * m, 1]), [poly([s * m, 1]), poly([-m * m, 1]), poly([-s * m * m, 1])]]
      : kind === 1 ? [poly([m * m, 2 * s * m, 1]), poly([s * m, 1]), poly([s * m, 1]), [poly([-s * m, 1]), poly([m * m, 1]), poly([2 * s * m, 1])]]
      : [poly([s * m * m, m]), poly([s * m, 1]), String(m), [poly([s * m, m]), String(m * m), poly([0, m])]];
    return {
      statement: `F(x) = (${top})/(${bot})`, question: c.t(`Simplifie F(x), pour x ≠ ${z(-s * m)}.`, `Simplify F(x), for x ≠ ${z(-s * m)}.`),
      ...choice(r, good, (w as string[]).map((x) => [x, c.t("Factorise le numérateur avant de simplifier : on ne simplifie que des facteurs.", "Factorise the numerator before cancelling: only factors cancel.")] as const)),
      solution: [kind === 0 ? `${top} = (${poly([-m, 1])})(${poly([m, 1])})` : kind === 1 ? `${top} = (${bot})²` : `${top} = ${m}(${bot})`, `F(x) = ${good}`], hints: [c.t("Repère une identité remarquable ou un facteur commun au numérateur.", "Look for a special product or a common factor in the numerator.")],
    };
  },

  /** Effectifs, fréquences, effectifs et fréquences cumulés. */
  frequences: (r, d, c) => {
    const ctx = r.pick([
      [c.t("Nombre d'enfants par famille, dans un quartier de Garoua.", "Number of children per family in a district of Garoua."), c.t("Enfants", "Children"), 0],
      [c.t("Pointures relevées dans une classe de Bertoua.", "Shoe sizes in a class in Bertoua."), c.t("Pointure", "Size"), 37],
      [c.t("Nombre de frères et sœurs des élèves d'un club.", "Number of brothers and sisters of the members of a club."), c.t("Frères et sœurs", "Siblings"), 1],
    ] as const);
    const N = r.pick([20, 25, 50]), v = [0, 1, 2, 3, 4].map((x) => x + ctx[2]);
    const cut = distinct(r, 4, () => r.int(1, N - 1)).sort((a, b) => a - b), f = [cut[0]!, cut[1]! - cut[0]!, cut[2]! - cut[1]!, cut[3]! - cut[2]!, N - cut[3]!];
    const tab = { kind: "table" as const, head: [ctx[1], ...v.map(String)], rows: [[c.t("Effectif", "Frequency"), ...f.map(String)]], alt: v.map((x, i) => `${x} : ${f[i]}`).join(", ") };
    const i = r.int(d === 1 ? 0 : 1, 3), X = v[i]!, cum = f.slice(0, i + 1).reduce((s, x) => s + x, 0);
    if (d === 1) return { statement: ctx[0], figure: tab, question: c.t(`Quelle est la fréquence de la valeur ${X}, en pourcentage ?`, `What is the relative frequency of the value ${X}, as a percentage?`), input: "number", spec: num((f[i]! * 100) / N, { pit: [[f[i]!, c.t("C'est l'effectif. La fréquence le divise par l'effectif total.", "That is the frequency. The relative frequency divides it by the total.")]] }), solution: [c.t(`Effectif total : ${N}`, `Total: ${N}`), `${f[i]} ÷ ${N} × 100 = ${(f[i]! * 100) / N} %`], hints: [c.t("Fréquence = effectif de la valeur ÷ effectif total.", "Relative frequency = frequency of the value ÷ total.")] };
    if (d === 2) return { statement: ctx[0], figure: tab, question: c.t(`Quel est l'effectif cumulé croissant de la valeur ${X} ?`, `What is the cumulative frequency up to the value ${X}?`), input: "number", spec: num(cum, { pit: [[f[i]!, c.t("Cumuler, c'est ajouter tous les effectifs jusqu'à cette valeur.", "Cumulative means adding every frequency up to this value.")]] }), solution: [`${f.slice(0, i + 1).join(" + ")} = ${cum}`], hints: [c.t("Additionne les effectifs depuis la première colonne jusqu'à cette valeur.", "Add the frequencies from the first column up to this value.")] };
    return { statement: ctx[0], figure: tab, question: c.t(`Donne l'effectif total, puis la fréquence cumulée croissante de la valeur ${X}, en pourcentage.`, `Give the total, then the cumulative relative frequency up to the value ${X}, as a percentage.`), ...multi([["n", c.t("Effectif total", "Total"), num(N)], ["f", c.t("Fréquence cumulée (%)", "Cumulative relative frequency (%)"), num((cum * 100) / N)]]), solution: [`${f.join(" + ")} = ${N}`, `${cum} ÷ ${N} × 100 = ${(cum * 100) / N} %`], hints: [c.t("Cumule les effectifs, puis divise par le total.", "Add up the frequencies, then divide by the total.")] };
  },

  /** Droites remarquables du triangle, droite des milieux, centre de gravité. */
  "droites-remarquables": (r, d, c) => {
    if (d === 1) {
      const defs = r.pick([true, false]);
      const list = (defs ? [
        [c.t("Perpendiculaire à un côté en son milieu", "Perpendicular to a side through its midpoint"), c.t("médiatrice", "perpendicular bisector")],
        [c.t("Passe par un sommet et le milieu du côté opposé", "Through a vertex and the midpoint of the opposite side"), c.t("médiane", "median")],
        [c.t("Passe par un sommet, perpendiculaire au côté opposé", "Through a vertex, perpendicular to the opposite side"), c.t("hauteur", "altitude")],
        [c.t("Partage un angle en deux angles égaux", "Cuts an angle into two equal angles"), c.t("bissectrice", "angle bisector")],
      ] : [
        [c.t("Les trois médianes se coupent au…", "The three medians meet at the…"), c.t("centre de gravité", "centroid")],
        [c.t("Les trois hauteurs se coupent à l'…", "The three altitudes meet at the…"), c.t("orthocentre", "orthocentre")],
        [c.t("Les trois médiatrices se coupent au…", "The three perpendicular bisectors meet at the…"), c.t("centre du cercle circonscrit", "circumcentre")],
        [c.t("Les trois bissectrices se coupent au…", "The three angle bisectors meet at the…"), c.t("centre du cercle inscrit", "incentre")],
      ]) as [string, string][];
      return { statement: c.t("Chaque triangle a quatre familles de droites remarquables.", "Every triangle has four families of special lines."), question: c.t("Relie chaque phrase à ce qu'elle décrit.", "Match each sentence to what it describes."), ...pairs(r, list), solution: list.map(([a, b]) => `${a} : ${b}`), hints: [c.t("Médiane : milieu. Hauteur : angle droit. Médiatrice : les deux.", "Median: midpoint. Altitude: right angle. Perpendicular bisector: both.")] };
    }
    if (d === 2) {
      const m = r.int(3, 15), askMN = r.pick([true, false]), st = c.t(`Dans le triangle ABC, M est le milieu de [AB] et N le milieu de [AC]. ${askMN ? `BC = ${2 * m} cm.` : `MN = ${m} cm.`}`, `In triangle ABC, M is the midpoint of [AB] and N is the midpoint of [AC]. ${askMN ? `BC = ${2 * m} cm.` : `MN = ${m} cm.`}`);
      return { statement: st, question: askMN ? c.t("Combien mesure MN, en cm ?", "What is MN, in cm?") : c.t("Combien mesure BC, en cm ?", "What is BC, in cm?"), input: "number", spec: num(askMN ? m : 2 * m, { pit: [[askMN ? 2 * m : m, c.t("Le segment qui joint les milieux mesure la moitié du troisième côté.", "The segment joining the midpoints is half the third side.")]] }), solution: [c.t("(MN) est parallèle à (BC) et MN = BC ÷ 2.", "(MN) is parallel to (BC) and MN = BC ÷ 2."), askMN ? `MN = ${2 * m} ÷ 2 = ${m}` : `BC = 2 × ${m} = ${2 * m}`], hints: [c.t("Droite des milieux : moitié du troisième côté.", "Midpoint theorem: half the third side.")] };
    }
    const m = r.int(2, 12), askAG = r.pick([true, false]);
    return { statement: c.t(`Dans le triangle ABC, I est le milieu de [BC] et G le centre de gravité. AI = ${3 * m} cm.`, `In triangle ABC, I is the midpoint of [BC] and G is the centroid. AI = ${3 * m} cm.`), question: askAG ? c.t("Combien mesure AG, en cm ?", "What is AG, in cm?") : c.t("Combien mesure GI, en cm ?", "What is GI, in cm?"), input: "number", spec: num(askAG ? 2 * m : m, { pit: [[askAG ? m : 2 * m, c.t("G est aux deux tiers de la médiane en partant du sommet.", "G is two thirds of the way along the median from the vertex.")], [q(3 * m, 2), c.t("G n'est pas au milieu de la médiane.", "G is not the midpoint of the median.")]] }), solution: [`AG = 2/3 × ${3 * m} = ${2 * m}`, `GI = 1/3 × ${3 * m} = ${m}`].slice(askAG ? 0 : 1, askAG ? 1 : 2).concat(c.t("G est aux deux tiers de [AI] depuis A.", "G is two thirds of the way from A to I.")), hints: [c.t("AG = 2/3 de la médiane, GI = 1/3.", "AG = 2/3 of the median, GI = 1/3.")] };
  },

  /** Homothétie : placer l'image d'un point. */
  homothetie: (r, d, c) => {
    for (;;) {
      const [ox, oy] = d === 1 ? [0, 0] : [r.int(-3, 3), r.int(-2, 2)], k = d === 3 ? r.pick([q(1, 2), q(-1, 2), q(3, 2)]) : q(r.pick(d === 1 ? [2, -1, 3] : [2, -1, -2, 3]));
      const ax = ox + (d === 3 ? 2 * r.nz(-3, 3) : r.nz(-3, 3)), ay = oy + (d === 3 ? 2 * r.int(-2, 2) : r.int(-3, 3));
      const x = k.mul(q(ax - ox)).add(q(ox)), y = k.mul(q(ay - oy)).add(q(oy));
      if (x.d !== 1n || y.d !== 1n) continue;
      const X = Number(x.n), Y = Number(y.n);
      if (Math.abs(X) > 6 || Math.abs(Y) > 5 || (X === ax && Y === ay)) continue;
      const kt = formatQ(k);
      return {
        statement: c.t(`Homothétie de centre O${V2(ox, oy)} et de rapport ${kt}. Point A${V2(ax, ay)}.`, `Enlargement with centre O${V2(ox, oy)} and scale factor ${kt}. Point A${V2(ax, ay)}.`),
        question: c.t("Place l'image A′ de A.", "Mark the image A′ of A."), ...point(X, Y),
        solution: [c.t(`Vecteur OA = ${V2(ax - ox, ay - oy)}, donc vecteur OA′ = ${kt} × OA = ${V2(X - ox, Y - oy)}.`, `Vector OA = ${V2(ax - ox, ay - oy)}, so vector OA′ = ${kt} × OA = ${V2(X - ox, Y - oy)}.`), `A′${V2(X, Y)}`],
        hints: [c.t("Le vecteur OA′ vaut k fois le vecteur OA ; un rapport négatif passe de l'autre côté de O.", "Vector OA′ is k times vector OA; a negative factor goes to the other side of O.")],
      };
    }
  },

  /** Section parallèle à la base : longueurs × k, aires × k², volumes × k³. */
  reduction: (r, d, c) => {
    const [a, b] = r.pick(d === 3 ? [[1, 2], [1, 3], [2, 3], [3, 4]] as const : [[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5]] as const), k = q(a, b), pyr = r.pick([true, false]);
    const solid = pyr ? c.t("une pyramide", "a pyramid") : c.t("un cône", "a cone"), small = pyr ? c.t("petite pyramide", "small pyramid") : c.t("petit cône", "small cone"), big = pyr ? c.t("grande pyramide", "large pyramid") : c.t("grand cône", "large cone");
    const e = d, X = b ** e * r.int(2, d === 3 ? 6 : 9), unit = ["cm", "cm²", "cm³"][e - 1]!, val = q(X * a ** e, b ** e);
    const what = [pyr ? c.t("Une arête", "An edge") : c.t("Le rayon de la base", "The base radius"), c.t("L'aire de la base", "The base area"), c.t("Le volume", "The volume")][e - 1]!;
    return {
      statement: c.t(`On coupe ${solid} par un plan parallèle à sa base : le ${small} obtenu est une réduction de rapport k = ${formatQ(k)}. ${what} du ${big} vaut ${X} ${unit}.`, `${solid.replace(/^./, (x) => x.toUpperCase())} is cut by a plane parallel to its base: the ${small} is a reduction with scale factor k = ${formatQ(k)}. ${what} of the ${big} is ${X} ${unit}.`),
      question: c.t(`Quelle est la mesure correspondante dans le ${small}, en ${unit} ?`, `What is the matching measure in the ${small}, in ${unit}?`), input: "number",
      spec: num(val, { decimal: true, pit: e === 1 ? [] : [[k.mul(q(X)), c.t(`${e === 2 ? "Une aire" : "Un volume"} se multiplie par k${e === 2 ? "²" : "³"}, pas par k.`, `${e === 2 ? "An area" : "A volume"} is multiplied by k${e === 2 ? "²" : "³"}, not by k.`)], ...(e === 3 ? [[k.mul(k).mul(q(X)), c.t("Un volume se multiplie par k³, pas par k².", "A volume is multiplied by k³, not k².")] as const] : [])] }),
      solution: [`${X} × (${formatQ(k)})${["", "²", "³"][e - 1]} = ${c.dec(val)}`], hints: [c.t("Longueurs × k, aires × k², volumes × k³.", "Lengths × k, areas × k², volumes × k³.")],
    };
  },

  /** Positions relatives de droites et de plans dans un cube. */
  "positions-espace": (r, d, c) => {
    const st = c.t("ABCDEFGH est un cube : ABCD est la face du bas, EFGH celle du haut, avec E au-dessus de A, F de B, G de C et H de D.", "ABCDEFGH is a cube: ABCD is the bottom face, EFGH the top face, with E above A, F above B, G above C and H above D.");
    if (d < 3) {
      const pool = d === 1 ? EDGES : [...EDGES, ...DIAGS];
      const items = distinct(r, d === 1 ? 4 : 5, () => { for (;;) { const l = r.pick(pool), m = r.pick(pool), k = lines(l, m); if (k !== null && l < m) return [l, m, k] as const; } }, (x) => x[0] + x[1]);
      const bins = [c.t("parallèles", "parallel"), c.t("sécantes", "intersecting"), c.t("non coplanaires", "skew")];
      return { statement: st, question: c.t("Range chaque paire de droites.", "Sort each pair of lines."), ...sort(r, items.map(([l, m, k]) => [c.t(`(${l}) et (${m})`, `(${l}) and (${m})`), k] as const), bins), solution: items.map(([l, m, k]) => `(${l}), (${m}) : ${bins[k]}`), hints: [c.t("Deux droites qui ne se coupent pas ne sont pas forcément parallèles : elles peuvent être dans des plans différents.", "Two lines that never meet are not always parallel: they may lie in different planes.")] };
    }
    const items = distinct(r, 4, () => [r.pick([...EDGES, ...DIAGS]), r.pick(PLANES)] as const, (x) => x[0] + x[1]).map(([l, p]) => [l, p, linePlane(l, p)] as const);
    const bins = [c.t("parallèle au plan", "parallel to the plane"), c.t("sécante au plan", "meets the plane"), c.t("contenue dans le plan", "lies in the plane")];
    return { statement: st, question: c.t("Range chaque droite selon sa position par rapport au plan.", "Sort each line by its position relative to the plane."), ...sort(r, items.map(([l, p, k]) => [c.t(`(${l}) et le plan (${p})`, `(${l}) and plane ${p}`), k] as const), bins), solution: items.map(([l, p, k]) => `(${l}), ${p} : ${bins[k]}`), hints: [c.t("Une droite parallèle à une droite du plan est parallèle au plan, ou contenue dedans.", "A line parallel to a line of the plane is parallel to the plane, or lies in it.")] };
  },

  /** Relèvements (bearings) : relèvement retour, points cardinaux, angle entre deux directions. */
  relevements: (r, d, c) => {
    if (d === 1) {
      let t: number; do t = 5 * r.int(1, 71); while (t % 90 === 0);
      const back = (t + 180) % 360;
      return { statement: c.t(`Le relèvement de B depuis A est ${pad3(t)}.`, `The bearing of B from A is ${pad3(t)}.`), question: c.t("Quel est le relèvement de A depuis B, en degrés ?", "What is the bearing of A from B, in degrees?"), input: "number", spec: num(back, { pit: [[t, c.t("Depuis B, on regarde dans la direction opposée : ajoute ou retire 180°.", "From B you look the opposite way: add or take away 180°.")], [(360 - t) % 360, c.t("Ce n'est pas un symétrique : c'est un demi-tour, 180°.", "It is not a reflection: it is a half turn, 180°.")]] }), solution: [`${t} ${t < 180 ? "+" : "−"} 180 = ${back}`], hints: [c.t("Le relèvement retour diffère toujours de 180°.", "The back bearing always differs by 180°.")] };
    }
    if (d === 2) {
      const list = r.shuffle(COMPASS).slice(0, 4).map(([f, e, v]) => [c.t(f, e).replace(/^./, (x) => x.toUpperCase()), pad3(v)] as const);
      return { statement: c.t("Un relèvement se mesure depuis le nord, dans le sens des aiguilles d'une montre, avec trois chiffres.", "A bearing is measured from north, clockwise, with three figures."), question: c.t("Relie chaque direction à son relèvement.", "Match each direction to its bearing."), ...pairs(r, list), solution: list.map(([a, b]) => `${a} : ${b}`), hints: [c.t("Est : 090°, sud : 180°, ouest : 270°.", "East: 090°, south: 180°, west: 270°.")] };
    }
    let a: number, b: number, ang: number;
    do { [a, b] = distinct(r, 2, () => 5 * r.int(0, 71)).sort((x, y) => x - y) as [number, number]; ang = b - a > 180 ? 360 - (b - a) : b - a; } while (ang === 180);
    return { statement: c.t(`Depuis le port A, le relèvement du phare B est ${pad3(a)} et celui de l'île C est ${pad3(b)}.`, `From harbour A, the bearing of lighthouse B is ${pad3(a)} and the bearing of island C is ${pad3(b)}.`), question: c.t("Combien mesure l'angle BAC, en degrés ?", "What is angle BAC, in degrees?"), input: "number", spec: num(ang, { pit: ang !== b - a ? [[b - a, c.t("Prends le plus petit des deux angles : 360° moins celui-là.", "Take the smaller angle: 360° minus that one.")]] : [[a + b, c.t("On soustrait les deux relèvements.", "Subtract the two bearings.")]] }), solution: [ang === b - a ? `${b} − ${a} = ${ang}` : `360 − (${b} − ${a}) = ${ang}`], hints: [c.t("Les deux relèvements partent du même nord : l'angle est leur différence.", "Both bearings start from the same north: the angle is their difference.")] };
  },
  /** GCE O : arc et secteur en degrés, avec π = 22/7. */
  "arc-secteur": (r, d, c) => {
    const th = r.pick([45, 90, 135, 180, 270]), k = th % 90 ? 2 * r.int(1, 2) : r.int(1, 4), R = 7 * k, pi = q(22, 7), f = q(th, 360);
    const arc = f.mul(pi).mul(q(2 * R)), area = f.mul(pi).mul(q(R * R)), per = arc.add(q(2 * R));
    const st = c.t(`Un secteur de cercle a un rayon de ${R} cm et un angle de ${th}°. On prend π = 22/7.`, `A sector of a circle has radius ${R} cm and angle ${th}°. Take π = 22/7.`);
    const [ask, v, sol] = d === 1 ? [c.t("Quelle est la longueur de l'arc, en cm ?", "What is the arc length, in cm?"), arc, `${th}/360 × 2 × 22/7 × ${R} = ${c.dec(arc)}`]
      : d === 2 ? [c.t("Quelle est l'aire du secteur, en cm² ?", "What is the area of the sector, in cm²?"), area, `${th}/360 × 22/7 × ${R}² = ${c.dec(area)}`]
      : [c.t("Quel est le périmètre du secteur (arc et deux rayons), en cm ?", "What is the perimeter of the sector (arc and two radii), in cm?"), per, `${c.dec(arc)} + 2 × ${R} = ${c.dec(per)}`];
    return { statement: st, question: ask, input: "number", spec: num(v, { decimal: true, pit: d === 1 ? [[pi.mul(q(2 * R)), c.t("C'est le cercle entier : prends seulement la part angle ÷ 360.", "That is the whole circle: take only the fraction angle ÷ 360.")]] : d === 2 ? [[pi.mul(q(R * R)), c.t("C'est le disque entier : prends la part angle ÷ 360.", "That is the whole disc: take the fraction angle ÷ 360.")]] : [[arc, c.t("Le périmètre du secteur ajoute les deux rayons.", "The perimeter of a sector includes the two radii.")]] }), solution: [sol], hints: [c.t("Arc = angle/360 × 2πr ; aire = angle/360 × πr².", "Arc = angle/360 × 2πr; area = angle/360 × πr².")] };
  },

  // ═════════ Lot 2 : lycée francophone ═════════

  /** Valeur absolue : distance, équation, inéquation. */
  "valeur-absolue": (r, d, c) => {
    const a = r.int(-6, 6), rr = r.int(1, 6), A = a === 0 ? "|x|" : `|x ${a < 0 ? "+" : "−"} ${Math.abs(a)}|`;
    if (d === 1) { const u = r.int(-12, 12), v = r.int(-12, 12), w = Math.abs(u - v); return { statement: `|${z(u)} − ${par2(v)}|`, question: c.t("Combien vaut cette valeur absolue ?", "What is the value of this absolute value?"), input: "number", spec: num(w, { pit: [[u - v, c.t("Une valeur absolue n'est jamais négative.", "An absolute value is never negative.")]] }), solution: [`${z(u)} − ${par2(v)} = ${z(u - v)}`, `|${z(u - v)}| = ${w}`], hints: [c.t("Calcule d'abord l'intérieur, puis enlève le signe.", "Work out the inside first, then drop the sign.")] }; }
    if (d === 2) return { statement: `${A} = ${rr}`, question: c.t("Donne toutes les solutions (séparées par « ; »).", "Give every solution (separated by \";\")."), input: "roots", spec: roots([a - rr, a + rr]), solution: [c.t(`x est à la distance ${rr} de ${z(a)}.`, `x is at distance ${rr} from ${z(a)}.`), `x = ${z(a - rr)} ; x = ${z(a + rr)}`], hints: [c.t("|x − a| est la distance entre x et a : il y a deux points à cette distance.", "|x − a| is the distance between x and a: two points are at that distance.")] };
    const R = r.pick(["≤", "<", "≥", ">"] as const), lo = a - rr, hi = a + rr, inn = R === "≤" || R === "<", cl = R === "≤" || R === "≥";
    const I = (x: boolean) => (x ? "[" : "]"), J = (x: boolean) => (x ? "]" : "[");
    const good = inn ? `${I(cl)}${z(lo)} ; ${z(hi)}${J(cl)}` : `]−∞ ; ${z(lo)}${J(cl)} ∪ ${I(cl)}${z(hi)} ; +∞[`;
    const other = inn ? `]−∞ ; ${z(lo)}${J(!cl)} ∪ ${I(!cl)}${z(hi)} ; +∞[` : `${I(!cl)}${z(lo)} ; ${z(hi)}${J(!cl)}`;
    return {
      statement: `${A} ${R} ${rr}`, question: c.t("Quel est l'ensemble des solutions ?", "What is the solution set?"),
      ...choice(r, good, [[other, c.t(inn ? "« Plus petit que » : on reste près du centre, entre les deux bornes." : "« Plus grand que » : on s'éloigne du centre, des deux côtés.", inn ? "\"Less than\": stay close to the centre, between the two ends." : "\"Greater than\": move away from the centre, on both sides.")], [inn ? `${I(!cl)}${z(lo)} ; ${z(hi)}${J(!cl)}` : `]−∞ ; ${z(lo)}${J(!cl)} ∪ ${I(!cl)}${z(hi)} ; +∞[`, c.t("Regarde si les bornes sont comprises.", "Check whether the ends are included.")], [inn ? `${I(cl)}${z(-hi)} ; ${z(-lo)}${J(cl)}` : `]−∞ ; ${z(-hi)}${J(cl)} ∪ ${I(cl)}${z(-lo)} ; +∞[`, c.t(`Le centre est ${z(a)}, pas ${z(-a)}.`, `The centre is ${z(a)}, not ${z(-a)}.`)]]),
      solution: [c.t(`Centre ${z(a)}, rayon ${rr} : bornes ${z(lo)} et ${z(hi)}.`, `Centre ${z(a)}, radius ${rr}: ends ${z(lo)} and ${z(hi)}.`), `S = ${good}`], hints: [c.t("|x − a| ≤ r : à moins de r de a. |x − a| ≥ r : à au moins r de a.", "|x − a| ≤ r: within r of a. |x − a| ≥ r: at least r from a.")],
    };
  },

  /** Régionnement du plan : quels points vérifient le système ? */
  regionnement: (r, d, c) => {
    const rels = ["<", "≤", ">", "≥"] as const, bins = [c.t("solution", "solution"), c.t("pas solution", "not a solution")];
    for (;;) {
      const cons = Array.from({ length: d }, (_, k): [string, (x: number, y: number) => boolean] => {
        if (k === 2) return r.pick([["x ≥ 0", (x: number) => x >= 0], ["y ≥ 0", (_: number, y: number) => y >= 0], ["x < 3", (x: number) => x < 3]] as [string, (x: number, y: number) => boolean][]);
        const R = r.pick(rels);
        if (k === 1 && r.pick([true, false])) { const m = r.int(-2, 5); return [`x + y ${R} ${z(m)}`, (x, y) => cmpR(x + y, R, m)]; }
        const a1 = r.nz(-3, 3), b1 = r.int(-3, 3); return [`y ${R} ${poly([b1, a1])}`, (x, y) => cmpR(y, R, a1 * x + b1)];
      });
      const ok = (x: number, y: number) => cons.every(([, f]) => f(x, y));
      const pts = distinct(r, d === 1 ? 4 : 5, () => [r.int(-4, 4), r.int(-4, 4)] as const, (p) => p.join());
      if (!pts.some((p) => ok(...p)) || pts.every((p) => ok(...p))) continue;
      return {
        statement: c.t(`Système : ${cons.map((t) => t[0]).join(" et ")}.`, `System: ${cons.map((t) => t[0]).join(" and ")}.`), question: c.t("Range chaque point : est-il solution du système ?", "Sort each point: is it a solution of the system?"),
        ...sort(r, pts.map((p) => [V2(p[0], p[1]), ok(...p) ? 0 : 1] as const), bins),
        solution: pts.map((p) => `${V2(p[0], p[1])} : ${ok(...p) ? bins[0] : bins[1]}`), hints: [c.t("Remplace x et y par les coordonnées du point dans chaque inégalité : toutes doivent être vraies.", "Put the point's coordinates into each inequality: every one must be true.")],
      };
    }
  },

  /** Variance et écart type d'une petite série. */
  "ecart-type": (r, d, c) => {
    const pats: readonly (readonly [readonly number[], number | Q])[] = d === 3 ? [[[-3, -1, 0, 1, 3], 4], [[-2, -2, 2, 2], 4], [[-1, -1, 1, 1], 1], [[-3, -3, -3, 3, 3, 3], 9]] as const
      : [[[-2, -1, 0, 1, 2], 2], [[-3, -1, 1, 3], 5], [[-3, -1, 0, 1, 3], 4], [[-2, -2, 2, 2], 4], [[-4, 0, 0, 0, 4], q(32, 5)], [[-1, -1, 1, 1], 1], [[-2, 0, 0, 2], 2]] as const;
    const [pat, V0] = r.pick(pats), k = d === 3 ? r.int(1, 3) : r.int(1, 2), m = r.int(8, 14), xs = r.shuffle(pat.map((e) => m + k * e)), V = (typeof V0 === "number" ? q(V0) : V0).mul(q(k * k));
    const st = c.t(`Notes de ${xs.length} élèves : ${xs.join(" ; ")}.`, `Marks of ${xs.length} students: ${xs.join(", ")}.`);
    const sol = [c.t(`Moyenne : ${m}`, `Mean: ${m}`), c.t(`Écarts au carré : ${xs.map((x) => (x - m) ** 2).join(" ; ")}`, `Squared deviations: ${xs.map((x) => (x - m) ** 2).join(", ")}`), `V = ${c.dec(V)}`];
    if (d === 1) return { statement: st, question: c.t("La moyenne vaut " + m + ". Quelle est la variance ?", "The mean is " + m + ". What is the variance?"), input: "number", spec: num(V, { decimal: true }), solution: sol, hints: [c.t("Variance : moyenne des carrés des écarts à la moyenne.", "Variance: mean of the squared deviations from the mean.")] };
    if (d === 2) return { statement: st, question: c.t("Donne la moyenne, puis la variance.", "Give the mean, then the variance."), ...multi([["m", c.t("Moyenne", "Mean"), num(m)], ["v", c.t("Variance", "Variance"), num(V, { decimal: true })]]), solution: sol, hints: [c.t("Calcule la moyenne, puis la moyenne des carrés des écarts.", "Find the mean, then the mean of the squared deviations.")] };
    const s = Math.sqrt(V.toNumber());
    return { statement: st, question: c.t("Quel est l'écart type de la série ?", "What is the standard deviation?"), input: "number", spec: num(s, { pit: [[V, c.t("C'est la variance : l'écart type est sa racine carrée.", "That is the variance: the standard deviation is its square root.")]] }), solution: [...sol, `σ = √${c.dec(V)} = ${s}`], hints: [c.t("Écart type = racine carrée de la variance.", "Standard deviation = square root of the variance.")] };
  },

  /** Parité d'une fonction. */
  parite: (r, d, c) => {
    const even = () => { const cs = [r.int(-5, 5), 0, r.nz(-3, 3)]; if (d > 1 && r.pick([true, false])) cs.push(0, r.nz(-2, 2)); return poly(cs); };
    const odd = () => { const cs = [0, r.nz(-5, 5), 0, r.nz(-3, 3)]; return poly(cs); };
    const neither = () => { const cs = [r.nz(-5, 5), r.nz(-4, 4), r.pick([0, r.nz(-3, 3)])]; return poly(cs); };
    const rat = (): [string, number] => r.pick([[`${r.nz(2, 5)}/(x² + ${r.int(1, 4)})`, 0], [`x/(x² + ${r.int(1, 4)})`, 1], [`(x + ${r.int(1, 4)})/(x² + 1)`, 2], [`(x²${sgnN(r.int(1, 5))})/x`, 1], [`x³/(x² + ${r.int(1, 4)})`, 1]] as [string, number][]);
    const items = distinct(r, d === 1 ? 4 : 5, (): [string, number] => { const k = r.int(0, 2); if (d === 3 && r.pick([true, false])) return rat(); return [k === 0 ? even() : k === 1 ? odd() : neither(), k]; }, (x) => x[0]);
    const bins = [c.t("paire", "even"), c.t("impaire", "odd"), c.t("ni paire ni impaire", "neither")];
    return { statement: c.t("Chaque fonction est définie sur un ensemble symétrique par rapport à 0.", "Each function is defined on a set symmetric about 0."), question: c.t("Range chaque fonction selon sa parité.", "Sort each function by whether it is even or odd."), ...sort(r, items.map(([f, k]) => [`f(x) = ${f}`, k] as const), bins), solution: items.map(([f, k]) => `${f} : ${bins[k]}`), hints: [c.t("Calcule f(−x) : si f(−x) = f(x), elle est paire ; si f(−x) = −f(x), elle est impaire.", "Work out f(−x): if f(−x) = f(x) it is even; if f(−x) = −f(x) it is odd.")] };
  },

  /** Barycentre : placer le point. */
  barycentre: (r, d, c) => {
    for (;;) {
      const n = d === 3 ? 3 : 2, P = Array.from({ length: n }, () => [r.int(-5, 5), r.int(-4, 4)] as const), w = Array.from({ length: n }, () => (d === 2 ? r.nz(-3, 4) : r.int(1, 4)));
      const S = w.reduce((s, x) => s + x, 0); if (S === 0) continue;
      const gx = q(P.reduce((s, p, i) => s + w[i]! * p[0], 0), S), gy = q(P.reduce((s, p, i) => s + w[i]! * p[1], 0), S);
      if (gx.d !== 1n || gy.d !== 1n) continue;
      const X = Number(gx.n), Y = Number(gy.n); if (Math.abs(X) > 6 || Math.abs(Y) > 5 || P.some((p) => p[0] === X && p[1] === Y) || new Set(P.map((p) => p.join())).size < n) continue;
      const L = "ABC", list = P.map((p, i) => c.t(`${L[i]}${V2(p[0], p[1])} affecté du coefficient ${z(w[i]!)}`, `${L[i]}${V2(p[0], p[1])} with weight ${z(w[i]!)}`));
      return {
        statement: c.t(`G est le barycentre de ${list.join(", ").replace(/, ([^,]*)$/, " et $1")}.`, `G is the barycentre of ${list.join(", ").replace(/, ([^,]*)$/, " and $1")}.`),
        question: c.t("Place le point G.", "Mark the point G."), ...point(X, Y),
        solution: [`x = (${P.map((p, i) => `${par2(w[i]!)} × ${par2(p[0])}`).join(" + ")}) ÷ ${S} = ${X}`, `y = (${P.map((p, i) => `${par2(w[i]!)} × ${par2(p[1])}`).join(" + ")}) ÷ ${S} = ${Y}`], hints: [c.t("Coordonnées de G : moyenne des coordonnées pondérée par les coefficients.", "G's coordinates: the weighted mean of the coordinates.")],
      };
    }
  },

  /** Transformations du plan : placer l'image d'un point. */
  transformations: (r, d, c) => {
    for (;;) {
      const ax = r.int(-5, 5), ay = r.int(-4, 4), kind = d === 1 ? r.int(0, 2) : d === 2 ? r.int(3, 5) : r.int(6, 7), k = r.int(-3, 3), cx = d === 3 ? r.int(-2, 2) : 0, cy = d === 3 ? r.int(-2, 2) : 0, u = [r.nz(-4, 4), r.int(-3, 3)] as const;
      let X: number, Y: number, fr: string, en: string;
      switch (kind) {
        case 0: [X, Y] = [2 * k - ax, ay]; fr = `la symétrie d'axe la droite d'équation x = ${z(k)}`; en = `the reflection in the line x = ${z(k)}`; break;
        case 1: [X, Y] = [ax, 2 * k - ay]; fr = `la symétrie d'axe la droite d'équation y = ${z(k)}`; en = `the reflection in the line y = ${z(k)}`; break;
        case 2: [X, Y] = [2 * k - ax, 2 * cy - ay]; fr = `la symétrie de centre Ω${V2(k, cy)}`; en = `the half turn about Ω${V2(k, cy)}`; break;
        case 3: [X, Y] = [ax + u[0], ay + u[1]]; fr = `la translation de vecteur u${V2(u[0], u[1])}`; en = `the translation by vector u${V2(u[0], u[1])}`; break;
        case 4: [X, Y] = [-ay, ax]; fr = "la rotation de centre O et d'angle 90° (sens direct)"; en = "the rotation about O through 90° anticlockwise"; break;
        case 5: [X, Y] = [ay, -ax]; fr = "la rotation de centre O et d'angle −90° (sens indirect)"; en = "the rotation about O through 90° clockwise"; break;
        case 6: [X, Y] = [cx - (ay - cy), cy + (ax - cx)]; fr = `la rotation de centre Ω${V2(cx, cy)} et d'angle 90° (sens direct)`; en = `the rotation about Ω${V2(cx, cy)} through 90° anticlockwise`; break;
        default: [X, Y] = [ay - cy + cx, -(ax - cx) + cy]; fr = `la rotation de centre Ω${V2(cx, cy)} et d'angle −90° (sens indirect)`; en = `the rotation about Ω${V2(cx, cy)} through 90° clockwise`;
      }
      if (Math.abs(X) > 6 || Math.abs(Y) > 5 || (X === ax && Y === ay)) continue;
      return {
        statement: c.t(`Point A${V2(ax, ay)}. On applique ${fr}.`, `Point A${V2(ax, ay)}. Apply ${en}.`), question: c.t("Place l'image A′ de A.", "Mark the image A′ of A."), ...point(X, Y),
        solution: [`A′${V2(X, Y)}`], hints: [kind < 3 ? c.t("Le centre ou l'axe est au milieu de A et de A′.", "The centre or the mirror line is halfway between A and A′.") : kind === 3 ? c.t("Ajoute les coordonnées du vecteur.", "Add the vector's components.") : c.t("Un quart de tour direct : (x ; y) devient (−y ; x) autour du centre.", "A quarter turn anticlockwise: (x, y) becomes (−y, x) about the centre.")],
      };
    }
  },

  /** Fonctions rationnelles : asymptotes et centre de symétrie. */
  "fonction-rationnelle": (r, d, c) => {
    if (d < 3) {
      let a: number, b: number, cc: number, dd: number;
      do { a = r.nz(-5, 5); b = r.int(-6, 6); cc = r.pick([1, 2, -1]); dd = cc * r.nz(-4, 4); } while (a * dd - b * cc === 0 || a % cc !== 0);
      const st = `f(x) = (${poly([b, a])})/(${poly([dd, cc])})`, vx = -dd / cc, hy = a / cc;
      if (d === 1) return { statement: st, question: c.t("La courbe a une asymptote verticale x = k. Combien vaut k ?", "The graph has a vertical asymptote x = k. What is k?"), input: "number", spec: num(vx, { pit: [[-vx, c.t("Résous dénominateur = 0 : attention au signe.", "Solve denominator = 0: check the sign.")]] }), solution: [`${poly([dd, cc])} = 0 ⇔ x = ${z(vx)}`], hints: [c.t("L'asymptote verticale est là où le dénominateur s'annule.", "The vertical asymptote is where the denominator is zero.")] };
      return { statement: st, question: c.t("Donne le centre de symétrie de la courbe : intersection des deux asymptotes.", "Give the centre of symmetry of the graph: where the two asymptotes cross."), ...multi([["x", "x", num(vx)], ["y", "y", num(hy, { pit: [[q(b, dd), c.t("Pour x très grand, compare les termes en x : a/c.", "For very large x compare the x terms: a/c.")]] })]]), solution: [c.t(`Asymptote verticale x = ${z(vx)}`, `Vertical asymptote x = ${z(vx)}`), c.t(`Asymptote horizontale y = ${a}/${cc} = ${z(hy)}`, `Horizontal asymptote y = ${a}/${cc} = ${z(hy)}`)], hints: [c.t("Horizontale : rapport des coefficients de x. Verticale : valeur interdite.", "Horizontal: ratio of the x coefficients. Vertical: the excluded value.")] };
    }
    const h = r.nz(-4, 4), p = r.int(-5, 5), k = r.nz(-6, 6), top = poly([k - p * h, p - h, 1]), m = p;
    return { statement: `f(x) = (${top})/(${poly([-h, 1])})`, question: c.t("La droite y = x + m est asymptote oblique à la courbe. Combien vaut m ?", "The line y = x + m is an oblique asymptote of the graph. What is m?"), input: "number", spec: num(m), solution: [`f(x) = x${sgnN(p)} ${k < 0 ? "−" : "+"} ${Math.abs(k)}/(${poly([-h, 1])})`, `m = ${z(p)}`], hints: [c.t("Divise le numérateur par le dénominateur : le quotient donne l'asymptote.", "Divide the numerator by the denominator: the quotient is the asymptote.")] };
  },

  /** Première C et E : sphère, centre, rayon, section par un plan. */
  sphere: (r, d, c) => {
    const a = r.int(-4, 4), b = r.int(-4, 4), e = r.int(-4, 4), sq = (v: string, t: number) => (t === 0 ? `${v}²` : `(${v} ${t < 0 ? "+" : "−"} ${Math.abs(t)})²`);
    if (d < 3) {
      const R0 = r.int(1, 7);
      const st = d === 1 ? `${sq("x", a)} + ${sq("y", b)} + ${sq("z", e)} = ${R0 * R0}` : `x² + y² + z²${term(-2 * a, "x")}${term(-2 * b, "y")}${term(-2 * e, "z")}${sgnN(a * a + b * b + e * e - R0 * R0)} = 0`;
      return { statement: c.t(`Sphère S : ${st}`, `Sphere S: ${st}`), question: c.t("Donne les coordonnées du centre Ω et le rayon R.", "Give the coordinates of the centre Ω and the radius R."), ...multi([["a", "x", num(a)], ["b", "y", num(b)], ["c", "z", num(e)], ["r", "R", num(R0, { pit: [[R0 * R0, c.t("C'est R² : prends la racine.", "That is R²: take the square root.")]] })]]), solution: [d === 2 ? c.t("On complète les carrés.", "Complete the squares.") : c.t("Forme (x − a)² + (y − b)² + (z − c)² = R².", "Form (x − a)² + (y − b)² + (z − c)² = R²."), `Ω${V3(a, b, e)}, R = ${R0}`], hints: [c.t("(x − a)² : la coordonnée du centre est a, signe inversé dans la parenthèse.", "(x − a)²: the centre's coordinate is a, with the sign reversed in the bracket.")] };
    }
    const [dd, rho, R0] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]] as const), hplane = e + dd * r.pick([1, -1]);
    return { statement: c.t(`Sphère S : ${sq("x", a)} + ${sq("y", b)} + ${sq("z", e)} = ${R0 * R0}. Le plan P a pour équation z = ${z(hplane)}.`, `Sphere S: ${sq("x", a)} + ${sq("y", b)} + ${sq("z", e)} = ${R0 * R0}. Plane P has equation z = ${z(hplane)}.`), question: c.t("P coupe S selon un cercle. Quel est le rayon de ce cercle ?", "P cuts S in a circle. What is the radius of this circle?"), input: "number", spec: num(rho, { pit: [[R0, c.t("C'est le rayon de la sphère : le cercle est plus petit.", "That is the sphere's radius: the circle is smaller.")]] }), solution: [c.t(`Distance du centre au plan : |${z(hplane)} − ${par2(e)}| = ${dd}`, `Distance from the centre to the plane: |${z(hplane)} − ${par2(e)}| = ${dd}`), `r = √(${R0 * R0} − ${dd * dd}) = ${rho}`], hints: [c.t("Pythagore : r² = R² − d², avec d la distance du centre au plan.", "Pythagoras: r² = R² − d², where d is the distance from the centre to the plane.")] };
  },

  /** Bac A : coût, recette, bénéfice, seuil de rentabilité. */
  rentabilite: (r, d, c) => {
    const what = r.pick([[c.t("beignets", "doughnuts"), 25], [c.t("savons", "bars of soap"), 50], [c.t("pagnes cousus", "sewn wrappers"), 500]] as const), u = what[1], p = u * r.int(3, 6), a = u * r.int(1, 2), F = (p - a) * r.int(10, 60);
    const st = c.t(`Un atelier fabrique des ${what[0]}. Coût : ${c.fcfa(a)} par unité, plus ${c.fcfa(F)} de frais fixes. Prix de vente : ${c.fcfa(p)} l'unité.`, `A workshop makes ${what[0]}. Cost: ${c.fcfa(a)} per item, plus ${c.fcfa(F)} of fixed costs. Selling price: ${c.fcfa(p)} per item.`);
    if (d === 1) { const n = r.int(2, (2 * F) / (p - a)), B = (p - a) * n - F; return { statement: st, question: c.t(`Quel est le bénéfice pour ${n} unités vendues, en FCFA ? (Une perte est négative.)`, `What is the profit for ${n} items sold, in FCFA? (A loss is negative.)`), input: "number", spec: num(B, { pit: [[p * n - F, c.t("Il manque le coût de chaque unité.", "The cost of each item is missing.")], [(p - a) * n, c.t("Il manque les frais fixes.", "The fixed costs are missing.")]] }), solution: [`R = ${p} × ${n} = ${c.n(p * n)}`, `C = ${a} × ${n} + ${c.n(F)} = ${c.n(a * n + F)}`, `B = R − C = ${c.n(B)}`], hints: [c.t("Bénéfice = recette − coût total.", "Profit = revenue − total cost.")] }; }
    if (d === 2) return { statement: st, question: c.t("À partir de combien d'unités vendues l'atelier ne perd-il plus d'argent (seuil de rentabilité) ?", "From how many items sold does the workshop stop losing money (break-even point)?"), input: "number", spec: num(F / (p - a), { pit: [[q(F, p), c.t("Divise les frais fixes par ce que rapporte chaque unité, prix moins coût.", "Divide the fixed costs by what each item brings in: price minus cost.")]] }), solution: [`${c.n(p)} − ${c.n(a)} = ${c.n(p - a)}`, `${c.n(F)} ÷ ${c.n(p - a)} = ${F / (p - a)}`], hints: [c.t("Au seuil, recette = coût : (prix − coût unitaire) × q = frais fixes.", "At break-even, revenue = cost: (price − unit cost) × q = fixed costs.")] };
    const m = r.int(10, 40), K = r.int(1, 3), B0 = r.int(50, 400), Bm = K * m * m - B0;
    return { statement: c.t(`Le bénéfice journalier, en milliers de FCFA, pour q unités vendues est B(q) = ${poly([-B0, 2 * K * m, -K], "q")}.`, `The daily profit, in thousands of FCFA, for q items sold is B(q) = ${poly([-B0, 2 * K * m, -K], "q")}.`), question: c.t("Pour quelle quantité le bénéfice est-il maximal, et combien vaut-il ?", "For which quantity is the profit greatest, and what is it?"), ...multi([["q", "q", num(m)], ["b", c.t("Bénéfice maximal", "Greatest profit"), num(Bm)]]), solution: [`B′(q) = ${poly([2 * K * m, -2 * K], "q")} = 0 ⇔ q = ${m}`, `B(${m}) = ${c.n(Bm)}`], hints: [c.t("Le maximum est là où la dérivée s'annule.", "The maximum is where the derivative is zero.")] };
  },

  /** Théorème des valeurs intermédiaires : nombre de solutions, encadrement. */
  tvi: (r, d, c) => {
    if (d < 3) {
      const xs = d === 1 ? [r.int(-5, -1), r.int(1, 5)] : [r.int(-6, -3), r.int(-1, 1), r.int(3, 6)], up = r.pick([true, false]);
      let ys: number[]; do ys = xs.map((_, i) => ((i % 2 === 0) === up ? -1 : 1) * r.int(1, 9) * (i === 0 ? 1 : 1)); while (new Set(ys).size < ys.length);
      if (d === 2) ys[1] = (up ? 1 : -1) * r.int(4, 9);
      let k: number; do k = r.int(-9, 9); while (ys.includes(k));
      let n = 0; for (let i = 0; i + 1 < ys.length; i++) if ((ys[i]! - k) * (ys[i + 1]! - k) < 0) n++;
      return { statement: c.t("f est continue et strictement monotone entre deux valeurs consécutives du tableau.", "f is continuous and strictly monotonic between consecutive values in the table."), figure: { kind: "table", head: ["x", ...xs.map((x) => z(x))], rows: [["f(x)", ...ys.map((y) => z(y))]], alt: xs.map((x, i) => `f(${z(x)}) = ${z(ys[i]!)}`).join(", ") }, question: c.t(`Combien l'équation f(x) = ${z(k)} a-t-elle de solutions sur [${z(xs[0]!)} ; ${z(xs.at(-1)!)}] ?`, `How many solutions does f(x) = ${z(k)} have on [${z(xs[0]!)} ; ${z(xs.at(-1)!)}]?`), input: "number", spec: num(n), solution: xs.slice(1).map((x, i) => c.t(`Entre ${z(xs[i]!)} et ${z(x)} : f va de ${z(ys[i]!)} à ${z(ys[i + 1]!)}, ${(ys[i]! - k) * (ys[i + 1]! - k) < 0 ? "une solution" : "aucune solution"}.`, `Between ${z(xs[i]!)} and ${z(x)}: f goes from ${z(ys[i]!)} to ${z(ys[i + 1]!)}, ${(ys[i]! - k) * (ys[i + 1]! - k) < 0 ? "one solution" : "no solution"}.`)), hints: [c.t("Sur chaque morceau monotone, k est-il entre les deux valeurs extrêmes ?", "On each monotonic piece, is k between the two end values?")] };
    }
    let kk: number, f: (x: number) => number, n: number;
    do { const K = r.int(3, 60); kk = K; f = (x: number) => x ** 3 + x - K; n = -10; while (f(n + 1) < 0) n++; } while (f(n + 1) === 0);
    return { statement: c.t(`f(x) = x³ + x − ${kk} est continue et strictement croissante : l'équation f(x) = 0 a une seule solution α.`, `f(x) = x³ + x − ${kk} is continuous and strictly increasing: f(x) = 0 has exactly one solution α.`), question: c.t("Quel est l'entier n tel que n < α < n + 1 ?", "What is the whole number n such that n < α < n + 1?"), input: "number", spec: num(n, { pit: [[n + 1, c.t(`f(${n + 1}) est déjà positif : α est avant.`, `f(${n + 1}) is already positive: α comes before it.`)]] }), solution: [`f(${n}) = ${z(f(n))} < 0`, `f(${n + 1}) = ${z(f(n + 1))} > 0`], hints: [c.t("Cherche deux entiers consécutifs où f change de signe.", "Find two consecutive whole numbers where f changes sign.")] };
  },

  /** Suites : limite d'une suite géométrique ou récurrente, sens de variation. */
  "suite-limite": (r, d, c) => {
    if (d === 1) {
      const A = r.nz(-5, 5), B = r.int(-6, 6), [qt, qv] = r.pick([["1/2", 0.5], ["1/3", 1 / 3], ["2/5", 0.4], ["2", 2], ["3", 3], ["−1/2", -0.5]] as const);
      const lim = Math.abs(qv) < 1 ? z(B) : A > 0 ? "+∞" : "−∞", base = qv < 0 ? `(${qt})ⁿ` : qt.includes("/") ? `(${qt})ⁿ` : `${qt}ⁿ`;
      return { statement: `uₙ = ${A === 1 ? "" : A === -1 ? "−" : `${z(A)} × `}${base}${B ? ` ${B < 0 ? "−" : "+"} ${Math.abs(B)}` : ""}`, question: c.t("Quelle est la limite de la suite (uₙ) ?", "What is the limit of the sequence (uₙ)?"), ...choice(r, lim, [[Math.abs(qv) < 1 ? (A > 0 ? "+∞" : "−∞") : z(B), c.t("Regarde si la raison est entre −1 et 1.", "Check whether the ratio is between −1 and 1.")], ["0", c.t("qⁿ tend vers 0 si |q| < 1, mais le reste de l'expression compte.", "qⁿ tends to 0 if |q| < 1, but the rest of the expression counts.")], [z(A + B), c.t("Ce n'est pas u₀.", "That is not u₀.")], [Math.abs(qv) < 1 ? (A > 0 ? "−∞" : "+∞") : A > 0 ? "−∞" : "+∞", c.t("Regarde le signe du coefficient.", "Check the sign of the coefficient.")]]), solution: [Math.abs(qv) < 1 ? c.t(`|${qt}| < 1 donne ${base} → 0.`, `|${qt}| < 1 gives ${base} → 0.`) : c.t(`${qt} > 1 donne ${base} → +∞.`, `${qt} > 1 gives ${base} → +∞.`), `lim uₙ = ${lim}`], hints: [c.t("qⁿ → 0 si −1 < q < 1 ; qⁿ → +∞ si q > 1.", "qⁿ → 0 if −1 < q < 1; qⁿ → +∞ if q > 1.")] };
    }
    if (d === 2) {
      const [a, den] = r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [-1, 2]] as const), ell = r.nz(-8, 8), aq = q(a, den), b = q(ell).mul(q(1).sub(aq)), u0 = r.int(-5, 9);
      return { statement: c.t(`u₀ = ${z(u0)} et, pour tout n, uₙ₊₁ = ${formatQ(aq)}uₙ ${b.sign() < 0 ? "−" : "+"} ${formatQ(b.sign() < 0 ? b.neg() : b)}. On admet que (uₙ) converge.`, `u₀ = ${z(u0)} and, for every n, uₙ₊₁ = ${formatQ(aq)}uₙ ${b.sign() < 0 ? "−" : "+"} ${formatQ(b.sign() < 0 ? b.neg() : b)}. Take it as given that (uₙ) converges.`).replace(/^(.*?)(\d+\/\d+)uₙ/, "$1($2)uₙ"), question: c.t("Quelle est sa limite ℓ ?", "What is its limit ℓ?"), input: "number", spec: num(ell, { pit: [[u0, c.t("La limite ne dépend pas de u₀ : résous ℓ = aℓ + b.", "The limit does not depend on u₀: solve ℓ = aℓ + b.")]] }), solution: [`ℓ = ${formatQ(aq)}ℓ ${b.sign() < 0 ? "−" : "+"} ${formatQ(b.sign() < 0 ? b.neg() : b)}`, `ℓ = ${z(ell)}`], hints: [c.t("Une limite ℓ vérifie ℓ = f(ℓ).", "A limit ℓ satisfies ℓ = f(ℓ).")] };
    }
    const pool: [string, number][] = [[`uₙ = ${poly([r.int(-5, 5), r.int(2, 5)], "n")}`, 0], [`uₙ = ${poly([r.int(1, 9), -r.int(2, 5)], "n")}`, 1], [`uₙ = ${r.int(2, 4)}ⁿ`, 0], [`uₙ = (1/${r.int(2, 4)})ⁿ`, 1], [`uₙ = 1/(n + ${r.int(1, 5)})`, 1], [`uₙ = n² + ${r.int(1, 9)}`, 0], [`uₙ = ${r.int(2, 9)} − 1/(n + 1)`, 0], [`uₙ = −n²${sgnN(r.int(1, 9))}`, 1]];
    const items = r.shuffle(pool).slice(0, 5), bins = [c.t("croissante", "increasing"), c.t("décroissante", "decreasing")];
    return { statement: c.t("Chaque suite est définie pour tout entier n ≥ 0.", "Each sequence is defined for every whole number n ≥ 0."), question: c.t("Range chaque suite selon son sens de variation.", "Sort each sequence by whether it increases or decreases."), ...sort(r, items, bins), solution: items.map(([u, k]) => `${u} : ${bins[k]}`), hints: [c.t("Étudie le signe de uₙ₊₁ − uₙ.", "Look at the sign of uₙ₊₁ − uₙ.")] };
  },

  /** Équations du second degré à discriminant négatif ; racines n-ièmes. */
  "racines-complexes": (r, d, c) => {
    const p = r.int(-4, 4), qq = r.int(1, 5), b = -2 * p, cc = p * p + qq * qq, eqn = `z² ${b ? `${b < 0 ? "−" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}z ` : ""}+ ${cc} = 0`;
    if (d === 1) return { statement: eqn, question: c.t("Quel est le discriminant Δ ?", "What is the discriminant Δ?"), input: "number", spec: num(b * b - 4 * cc, { pit: [[4 * cc - b * b, c.t("Δ = b² − 4ac : ici il est négatif.", "Δ = b² − 4ac: here it is negative.")]] }), solution: [`Δ = ${par2(b)}² − 4 × ${cc} = ${z(b * b - 4 * cc)}`], hints: ["Δ = b² − 4ac"] };
    if (d === 2) {
      const R = (x: number, y: number) => `${cplx(x, y)} ; ${cplx(x, -y)}`;
      return { statement: eqn, question: c.t("Quelles sont les solutions dans ℂ ?", "What are the solutions in ℂ?"), ...choice(r, R(p, qq), [[R(-p, qq), c.t("La partie réelle vaut −b/2.", "The real part is −b/2.")], [R(p, 2 * qq), c.t("La partie imaginaire vaut √(−Δ)/2.", "The imaginary part is √(−Δ)/2.")], [R(qq, p || 1), c.t("Recalcule −b/2 et √(−Δ)/2.", "Work out −b/2 and √(−Δ)/2 again.")]]), solution: [`Δ = ${z(b * b - 4 * cc)} = (${2 * qq}i)²`, `z = (${z(-b)} ± ${2 * qq}i)/2`], hints: [c.t("Si Δ < 0, z = (−b ± i√(−Δ))/2a.", "If Δ < 0, z = (−b ± i√(−Δ))/2a.")] };
    }
    const n = r.pick([2, 3, 4, 5, 6]), m = r.int(2, n <= 3 ? 4 : 3), A = m ** n;
    return { statement: `z${SUP[n]} = ${c.n(A)}`, question: c.t("Combien l'équation a-t-elle de solutions dans ℂ, et quel est leur module ?", "How many solutions does the equation have in ℂ, and what is their modulus?"), ...multi([["n", c.t("Nombre de solutions", "Number of solutions"), num(n, { pit: [[n % 2 ? 1 : 2, c.t("Dans ℂ, zⁿ = a (a ≠ 0) a toujours n solutions.", "In ℂ, zⁿ = a (a ≠ 0) always has n solutions.")]] })], ["m", c.t("Module", "Modulus"), num(m)]]), solution: [c.t(`${n} solutions, toutes de module ${m}, régulièrement réparties sur un cercle.`, `${n} solutions, all with modulus ${m}, evenly spread on a circle.`), `${m}${SUP[n]} = ${c.n(A)}`], hints: [c.t("Les racines n-ièmes forment un polygone régulier à n sommets.", "The nth roots form a regular polygon with n vertices.")] };
  },

  /** Similitudes directes z′ = az + b : rapport, angle, centre. */
  similitude: (r, d, c) => {
    const A = d === 1 ? r.pick([[0, 2, 2], [0, -2, 2], [0, 3, 3], [-3, 0, 3], [2, 0, 2], [-2, 0, 2], [0, 1, 1]] as const) : r.pick([[0, 2, 90], [0, -2, -90], [-3, 0, 180], [1, 1, 45], [1, -1, -45], [-1, 1, 135], [-2, 0, 180], [0, 3, 90], [2, 2, 45]] as const);
    const [ar, ai] = A, wx = r.int(-3, 3), wy = r.int(-3, 3), br = wx * (1 - ar) + wy * ai, bi = wy * (1 - ar) - wx * ai, aT = cplx(ar, ai);
    const st = `z′ = ${/ [+−] /.test(aT) || aT.startsWith("−") ? `(${aT})` : aT}z${br < 0 || (br === 0 && bi < 0) ? ` − ${cplx(-br, -bi)}` : br || bi ? ` + ${cplx(br, bi)}` : ""}`;
    if (d === 1) return { statement: st, question: c.t("Quel est le rapport de cette similitude ?", "What is the ratio of this similarity?"), input: "number", spec: num(A[2]), solution: [`|${aT}| = ${A[2]}`], hints: [c.t("Le rapport est le module de a.", "The ratio is the modulus of a.")] };
    if (d === 2) return { statement: st, question: c.t("Quel est l'angle de cette similitude, en degrés, entre −180 et 180 ?", "What is the angle of this similarity, in degrees, between −180 and 180?"), input: "number", spec: num(A[2], { pit: [[-A[2], c.t("Place a dans le plan : au-dessus de l'axe, l'angle est positif.", "Plot a: above the real axis the angle is positive.")]] }), solution: [`arg(${aT}) = ${A[2]}°`], hints: [c.t("L'angle est un argument de a.", "The angle is an argument of a.")] };
    return { statement: st, question: c.t("Donne le centre Ω (point fixe) de cette similitude : partie réelle, partie imaginaire.", "Give the centre Ω (fixed point) of this similarity: real part, imaginary part."), ...multi([["x", c.t("Partie réelle", "Real part"), num(wx)], ["y", c.t("Partie imaginaire", "Imaginary part"), num(wy)]]), solution: [c.t("Le centre vérifie ω = aω + b, donc ω = b/(1 − a).", "The centre satisfies ω = aω + b, so ω = b/(1 − a)."), `ω = ${cplx(wx, wy)}`], hints: [c.t("Résous z = az + b.", "Solve z = az + b.")] };
  },

  /** Plans de l'espace : appartenance, équation, distance d'un point. */
  "plans-3d": (r, d, c) => {
    const [n1, n2, n3, N] = r.pick([[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 1, 2, 3], [2, 6, 9, 11]] as const), s = () => r.pick([1, -1]), a = n1 * s(), b = n2 * s(), e = n3 * s();
    const P = (k: number) => `${poly3(a, b, e)}${sgnN(k)} = 0`;
    if (d === 1) {
      const bins = [c.t("dans P", "in P"), c.t("hors de P", "not in P")];
      for (;;) {
        const k = r.int(-9, 9), inn = (p: readonly number[]) => a * p[0]! + b * p[1]! + e * p[2]! + k === 0;
        const items = distinct(r, 4, () => { const x = r.int(-3, 3), y = r.int(-3, 3), t = -(a * x + b * y + k); return r.pick([true, false]) && t % e === 0 ? [x, y, t / e] as const : [x, y, r.int(-3, 3)] as const; }, (p) => p.join());
        if (!items.some(inn) || items.every(inn)) continue;
        return { statement: c.t(`Plan P : ${P(k)}`, `Plane P: ${P(k)}`), question: c.t("Range chaque point.", "Sort each point."), ...sort(r, items.map((p) => [V3(p[0], p[1], p[2]), inn(p) ? 0 : 1] as const), bins), solution: items.map((p) => `${V3(p[0], p[1], p[2])} : ${z(a * p[0] + b * p[1] + e * p[2] + k)}${inn(p) ? " = 0" : " ≠ 0"}`), hints: [c.t("Remplace les coordonnées dans l'équation : le point est dans P si on trouve 0.", "Substitute the coordinates: the point is in P if you get 0.")] };
      }
    }
    const x0 = r.int(-4, 4), y0 = r.int(-4, 4), z0 = r.int(-4, 4);
    if (d === 2) { const k = -(a * x0 + b * y0 + e * z0); return { statement: c.t(`Le plan P passe par A${V3(x0, y0, z0)} et a pour vecteur normal n${V3(a, b, e)}. Son équation s'écrit ${poly3(a, b, e)} + k = 0.`, `Plane P goes through A${V3(x0, y0, z0)} and has normal vector n${V3(a, b, e)}. Its equation is ${poly3(a, b, e)} + k = 0.`), question: c.t("Combien vaut k ?", "What is k?"), input: "number", spec: num(k, { pit: [[-k, c.t("A est dans P : remplace ses coordonnées et résous pour k.", "A lies in P: substitute its coordinates and solve for k.")]] }), solution: [`${a * x0 + b * y0 + e * z0} + k = 0`, `k = ${z(k)}`], hints: [c.t("Les coefficients de x, y, z sont ceux du vecteur normal.", "The coefficients of x, y, z are those of the normal vector.")] }; }
    const dist = r.int(1, 4), sg = s(), k = sg * dist * N - (a * x0 + b * y0 + e * z0);
    return { statement: c.t(`Plan P : ${P(k)}. Point M${V3(x0, y0, z0)}.`, `Plane P: ${P(k)}. Point M${V3(x0, y0, z0)}.`), question: c.t("Quelle est la distance de M au plan P ?", "What is the distance from M to the plane P?"), input: "number", spec: num(dist, { pit: [[dist * N, c.t("Divise par la norme du vecteur normal.", "Divide by the length of the normal vector.")]] }), solution: [`|${a * x0 + b * y0 + e * z0}${sgnN(k)}| = ${dist * N}`, `√(${a * a} + ${b * b} + ${e * e}) = ${N}`, `d = ${dist * N} ÷ ${N} = ${dist}`], hints: ["d = |ax₀ + by₀ + cz₀ + d| / √(a² + b² + c²)"] };
  },

  /** PGCD, Bézout et Gauss. */
  bezout: (r, d, c) => {
    if (d === 1) {
      const items = distinct(r, 5, () => { const g = r.pick([1, 1, 2, 3, 5]), a = g * r.int(2, 15), b = g * r.int(2, 15); return [a, b] as const; }, (p) => p.join()).filter((p) => p[0] !== p[1]);
      const bins = [c.t("premiers entre eux", "coprime"), c.t("pas premiers entre eux", "not coprime")];
      return { statement: c.t("Deux entiers sont premiers entre eux quand leur PGCD vaut 1.", "Two whole numbers are coprime when their HCF is 1."), question: c.t("Range chaque paire.", "Sort each pair."), ...sort(r, items.map(([a, b]) => [`${a} ${c.t("et", "and")} ${b}`, gcd(a, b) === 1 ? 0 : 1] as const), bins), solution: items.map(([a, b]) => c.t(`PGCD(${a} ; ${b}) = ${gcd(a, b)}`, `HCF(${a} ; ${b}) = ${gcd(a, b)}`)), hints: [c.t("Cherche un diviseur commun autre que 1.", "Look for a common factor other than 1.")] };
    }
    let a: number, b: number; do { a = r.int(3, 17); b = r.int(2, 13); } while (gcd(a, b) !== 1 || a === b);
    let u0 = 0; while (((a * u0 - 1) % b + b) % b !== 0) u0++; const v0 = (1 - a * u0) / b;
    if (d === 2) { const t = r.int(-2, 2), u = u0 + b * t, v = v0 - a * t; return { statement: `${a}u + ${b}v = 1`, question: c.t(`Une solution a u = ${z(u)}. Quelle est la valeur de v ?`, `One solution has u = ${z(u)}. What is v?`), input: "number", spec: num(v, { pit: [[-v, c.t("Vérifie le signe : remplace u et calcule.", "Check the sign: substitute u and work it out.")]] }), solution: [`${b}v = 1 − ${a} × ${par2(u)} = ${z(1 - a * u)}`, `v = ${z(v)}`], hints: [c.t("Remplace u, puis isole v.", "Substitute u, then make v the subject.")] }; }
    const W = (x0: number, kx: number, y0: number, ky: number) => `x = ${z(x0)} ${kx < 0 ? "−" : "+"} ${Math.abs(kx)}k ; y = ${z(y0)} ${ky < 0 ? "−" : "+"} ${Math.abs(ky)}k`;
    return { statement: c.t(`Équation ${a}x + ${b}y = 1, avec x et y entiers. Une solution est (${z(u0)} ; ${z(v0)}).`, `Equation ${a}x + ${b}y = 1, with x and y whole numbers. One solution is (${z(u0)} ; ${z(v0)}).`), question: c.t("Quelles sont toutes les solutions (k entier relatif) ?", "What are all the solutions (k any integer)?"), ...choice(r, W(u0, b, v0, -a), [[W(u0, a, v0, -b), c.t("x avance du coefficient de y, et y recule du coefficient de x.", "x moves by the coefficient of y, and y moves back by the coefficient of x.")], [W(u0, b, v0, a), c.t("Si x augmente, y doit diminuer pour garder la somme.", "If x goes up, y must go down to keep the sum.")], [W(v0, b, u0, -a), c.t("Vérifie la solution de départ.", "Check the starting solution.")]]), solution: [c.t(`Gauss : ${a}(x − ${par2(u0)}) = −${b}(y − ${par2(v0)}), et ${a} est premier avec ${b}.`, `Gauss: ${a}(x − ${par2(u0)}) = −${b}(y − ${par2(v0)}), and ${a} is coprime with ${b}.`), W(u0, b, v0, -a)], hints: [c.t("Soustrais l'équation de la solution connue, puis utilise le théorème de Gauss.", "Subtract the equation for the known solution, then use Gauss's theorem.")] };
  },

  /** Applications linéaires du plan : image, noyau, rang. */
  "noyau-image": (r, d, c) => {
    const M = () => [r.int(-4, 4), r.int(-4, 4), r.int(-4, 4), r.int(-4, 4)];
    const F = (m: number[]) => `f(x ; y) = (${poly2(m[0]!, m[1]!)} ; ${poly2(m[2]!, m[3]!)})`;
    if (d === 1) { let m: number[]; do m = M(); while (m.every((x) => x === 0)); const u = r.int(-4, 4), v = r.int(-4, 4); return { statement: F(m), question: c.t(`Calcule l'image f(${z(u)} ; ${z(v)}).`, `Work out the image f(${z(u)} ; ${z(v)}).`), ...multi([["x", c.t("Première coordonnée", "First coordinate"), num(m[0]! * u + m[1]! * v)], ["y", c.t("Seconde coordonnée", "Second coordinate"), num(m[2]! * u + m[3]! * v)]]), solution: [`(${m[0]! * u + m[1]! * v} ; ${m[2]! * u + m[3]! * v})`], hints: [c.t("Remplace x et y dans chaque coordonnée.", "Put x and y into each coordinate.")] }; }
    if (d === 2) {
      const p = r.nz(-3, 3), qq = r.nz(-3, 3), k = r.nz(-2, 3), m = [p, qq, k * p, k * qq];
      const items = distinct(r, 4, () => { const t = r.nz(-2, 2); return r.pick([true, false]) ? [qq * t, -p * t] as const : [r.int(-5, 5), r.int(-5, 5)] as const; }, (x) => x.join()).filter((x) => x[0] || x[1]);
      const bins = [c.t("dans le noyau", "in the kernel"), c.t("pas dans le noyau", "not in the kernel")], inK = (x: readonly number[]) => p * x[0]! + qq * x[1]! === 0;
      return { statement: F(m), question: c.t("Range chaque vecteur : est-il dans le noyau de f ?", "Sort each vector: is it in the kernel of f?"), ...sort(r, items.map((x) => [`u${V2(x[0], x[1])}`, inK(x) ? 0 : 1] as const), bins), solution: items.map((x) => `f${V2(x[0], x[1])} = ${V2(p * x[0] + qq * x[1], k * (p * x[0] + qq * x[1]))}`), hints: [c.t("Un vecteur est dans le noyau si son image est le vecteur nul.", "A vector is in the kernel if its image is the zero vector.")] };
    }
    let m: number[]; do { m = M(); if (r.pick([true, false])) { const k = r.nz(-2, 2); m = [m[0]!, m[1]!, k * m[0]!, k * m[1]!]; } } while (m.every((x) => x === 0));
    const det = m[0]! * m[3]! - m[1]! * m[2]!, rk = det !== 0 ? 2 : 1;
    return { statement: F(m), question: c.t("Donne la dimension du noyau, puis celle de l'image (le rang).", "Give the dimension of the kernel, then that of the image (the rank)."), ...multi([["k", c.t("dim Ker f", "dim Ker f"), num(2 - rk)], ["i", c.t("dim Im f", "dim Im f"), num(rk)]]), solution: [`det = ${par2(m[0]!)} × ${par2(m[3]!)} − ${par2(m[1]!)} × ${par2(m[2]!)} = ${z(det)}`, c.t(`Rang ${rk}, et dim Ker + dim Im = 2.`, `Rank ${rk}, and dim Ker + dim Im = 2.`)], hints: [c.t("Déterminant non nul : f est bijective, noyau réduit à 0.", "Non-zero determinant: f is bijective and its kernel is just 0.")] };
  },

  /** Graphes : degrés, chaînes eulériennes, matrice d'adjacence. */
  graphes: (r, d, c) => {
    for (;;) {
      const V = "ABCDE".slice(0, r.int(4, 5)), all: [string, string][] = [];
      for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) all.push([V[i]!, V[j]!]);
      const E = r.shuffle(all).slice(0, r.int(V.length, Math.min(all.length - 1, V.length + 3)));
      const deg = (v: string) => E.filter((e) => e.includes(v)).length;
      const seen = new Set([V[0]!]); for (let k = 0; k < V.length; k++) for (const [x, y] of E) { if (seen.has(x)) seen.add(y); if (seen.has(y)) seen.add(x); }
      if (seen.size < V.length || [...V].some((v) => deg(v) === 0)) continue;
      const st = c.t(`Graphe de sommets ${[...V].join(", ")} et d'arêtes ${E.map((e) => e.join("")).join(", ")}.`, `Graph with vertices ${[...V].join(", ")} and edges ${E.map((e) => e.join("")).join(", ")}.`);
      if (d === 1) { const v = r.pick([...V]); return { statement: st, question: c.t(`Quel est le degré du sommet ${v}, puis la somme des degrés de tous les sommets ?`, `What is the degree of vertex ${v}, then the sum of the degrees of every vertex?`), ...multi([["d", c.t(`Degré de ${v}`, `Degree of ${v}`), num(deg(v))], ["s", c.t("Somme des degrés", "Sum of the degrees"), num(2 * E.length, { pit: [[E.length, c.t("Chaque arête compte pour ses deux extrémités.", "Each edge counts at both of its ends.")]] })]]), solution: [c.t(`${v} touche ${deg(v)} arêtes.`, `${v} touches ${deg(v)} edges.`), `2 × ${E.length} = ${2 * E.length}`], hints: [c.t("La somme des degrés vaut deux fois le nombre d'arêtes.", "The sum of the degrees is twice the number of edges.")] }; }
      if (d === 2) {
        const odd = [...V].filter((v) => deg(v) % 2).length, labels = [c.t("un cycle eulérien", "an Euler circuit"), c.t("une chaîne eulérienne, mais pas de cycle", "an Euler trail, but no circuit"), c.t("ni chaîne ni cycle eulérien", "neither an Euler trail nor an Euler circuit")], k = odd === 0 ? 0 : odd === 2 ? 1 : 2;
        return { statement: st, question: c.t("Ce graphe connexe admet-il…", "This connected graph has…"), ...choice(r, labels[k]!, labels.filter((_, i) => i !== k).map((l) => [l, c.t("Compte les sommets de degré impair : 0, 2, ou plus.", "Count the vertices of odd degree: 0, 2, or more.")] as const)), solution: [c.t(`Degrés : ${[...V].map((v) => `${v} ${deg(v)}`).join(", ")}`, `Degrees: ${[...V].map((v) => `${v} ${deg(v)}`).join(", ")}`), c.t(`${odd} sommets de degré impair.`, `${odd} vertices of odd degree.`)], hints: [c.t("Euler : 0 sommet impair donne un cycle, 2 donnent une chaîne.", "Euler: 0 odd vertices gives a circuit, 2 gives a trail.")] };
      }
      const [x, y] = r.shuffle([...V]) as [string, string], adj = (p: string, s: string) => E.some((e) => e.includes(p) && e.includes(s) && p !== s);
      const paths = [...V].filter((m) => adj(x, m) && adj(m, y)).length;
      return { statement: st, question: c.t(`Combien y a-t-il de chaînes de longueur 2 de ${x} à ${y} ? (C'est un coefficient de la matrice M², M matrice d'adjacence.)`, `How many walks of length 2 go from ${x} to ${y}? (It is an entry of M², where M is the adjacency matrix.)`), input: "number", spec: num(paths), solution: [c.t(`Sommets voisins de ${x} et de ${y} : ${[...V].filter((m) => adj(x, m) && adj(m, y)).join(", ") || "aucun"}.`, `Vertices next to both ${x} and ${y}: ${[...V].filter((m) => adj(x, m) && adj(m, y)).join(", ") || "none"}.`)], hints: [c.t("Une chaîne de longueur 2 passe par un sommet voisin des deux.", "A walk of length 2 goes through a vertex next to both.")] };
    }
  },

  // ═════════ Lot 3 : Sixth Form ═════════

  /** Méthodes numériques : dichotomie, Newton-Raphson, itération. */
  "methodes-numeriques": (r, d, c) => {
    if (d === 1) {
      const K = r.pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15]), a = Math.floor(Math.sqrt(K)), b = a + 1, m = q(2 * a + 1, 2), left = m.mul(m).toNumber() > K;
      const I = (x: string, y: string) => `[${x} ; ${y}]`, mt = c.dec(m);
      return { statement: c.t(`f(x) = x² − ${K} a une racine dans [${a} ; ${b}].`, `f(x) = x² − ${K} has a root in [${a} ; ${b}].`), question: c.t("Après une étape de dichotomie, dans quel intervalle est la racine ?", "After one step of interval bisection, which interval holds the root?"), ...choice(r, left ? I(String(a), mt) : I(mt, String(b)), [[left ? I(mt, String(b)) : I(String(a), mt), c.t(`Regarde le signe de f(${mt}) : la racine est du côté où f change de signe.`, `Check the sign of f(${mt}): the root is on the side where f changes sign.`)]]), solution: [`f(${mt}) = ${c.dec(m.mul(m).sub(q(K)))}`, left ? c.t(`f(${a}) < 0 < f(${mt})`, `f(${a}) < 0 < f(${mt})`) : c.t(`f(${mt}) < 0 < f(${b})`, `f(${mt}) < 0 < f(${b})`)], hints: [c.t("Calcule f au milieu, puis garde la moitié où f change de signe.", "Work out f at the midpoint, then keep the half where f changes sign.")] };
    }
    if (d === 2) {
      const K = r.int(2, 40), x0 = r.int(1, 7), x1 = q(x0 * x0 + K, 2 * x0);
      return { statement: c.t(`On résout x² − ${K} = 0 par la méthode de Newton-Raphson, en partant de x₀ = ${x0}.`, `Solve x² − ${K} = 0 by the Newton-Raphson method, starting from x₀ = ${x0}.`), question: c.t("Donne x₁, sous forme de fraction.", "Give x₁ as a fraction."), input: "number", spec: num(x1), solution: [`x₁ = x₀ − f(x₀)/f′(x₀) = ${x0} − (${x0 * x0 - K})/${2 * x0}`, `x₁ = ${formatQ(x1)}`], hints: ["xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ)"] };
    }
    const a = r.int(1, 4), b = r.int(2, 9), x0 = r.int(1, 4), g = (x: Q) => q(a).add(q(b).div(x)), x1 = g(q(x0)), x2 = g(x1);
    return { statement: c.t(`Itération xₙ₊₁ = ${a} + ${b}/xₙ, avec x₀ = ${x0}.`, `Iteration xₙ₊₁ = ${a} + ${b}/xₙ, with x₀ = ${x0}.`), question: c.t("Donne x₂, sous forme de fraction.", "Give x₂ as a fraction."), input: "number", spec: num(x2, { pit: [[x1, c.t("C'est x₁ : refais une étape.", "That is x₁: do one more step.")]] }), solution: [`x₁ = ${a} + ${b}/${x0} = ${formatQ(x1)}`, `x₂ = ${a} + ${b}/(${formatQ(x1)}) = ${formatQ(x2)}`], hints: [c.t("Remplace xₙ par la valeur précédente, une étape à la fois.", "Put the previous value in place of xₙ, one step at a time.")] };
  },

  /** Plan incliné, réaction, frottement (g = 10 m/s²). */
  "plan-incline": (r, d, c) => {
    const [s, co] = r.pick([[q(3, 5), q(4, 5)], [q(4, 5), q(3, 5)]] as const), m = r.int(2, 12), g = 10;
    const st = c.t(`Un bloc de ${m} kg est posé sur un plan incliné d'un angle α, avec sin α = ${formatQ(s)} et cos α = ${formatQ(co)}. On prend g = ${g} m/s².`, `A ${m} kg block is on a plane inclined at angle α, where sin α = ${formatQ(s)} and cos α = ${formatQ(co)}. Take g = ${g} m/s².`);
    if (d === 1) { const a = s.mul(q(g)); return { statement: st, question: c.t("Le plan est lisse. Quelle est l'accélération du bloc qui glisse, en m/s² ?", "The plane is smooth. What is the acceleration of the block as it slides, in m/s²?"), input: "number", spec: num(a, { pit: [[co.mul(q(g)), c.t("Le long du plan, c'est g sin α, pas g cos α.", "Along the plane it is g sin α, not g cos α.")], [a.mul(q(m)), c.t("C'est la force : divise par la masse.", "That is the force: divide by the mass.")]] }), solution: [`a = g sin α = ${g} × ${formatQ(s)} = ${c.dec(a)}`], hints: [c.t("Seule la composante du poids le long du plan accélère le bloc.", "Only the component of the weight along the plane accelerates the block.")] }; }
    if (d === 2) { const R = co.mul(q(m * g)); return { statement: st, question: c.t("Quelle est la réaction normale du plan, en N ?", "What is the normal reaction of the plane, in N?"), input: "number", spec: num(R, { pit: [[s.mul(q(m * g)), c.t("La réaction est perpendiculaire au plan : mg cos α.", "The reaction is perpendicular to the plane: mg cos α.")], [m * g, c.t("Sur un plan incliné, R est plus petit que le poids.", "On a slope, R is less than the weight.")]] }), solution: [`R = mg cos α = ${m} × ${g} × ${formatQ(co)} = ${c.dec(R)}`], hints: [c.t("Perpendiculairement au plan, les forces s'équilibrent.", "Perpendicular to the plane, the forces balance.")] }; }
    const mu = s.toNumber() > co.toNumber() ? r.pick([q(1, 4), q(1, 2)]) : r.pick([q(1, 4), q(1, 8)]), a = s.sub(mu.mul(co)).mul(q(g));
    return { statement: `${st} ${c.t(`Le coefficient de frottement vaut μ = ${formatQ(mu)}.`, `The coefficient of friction is μ = ${formatQ(mu)}.`)}`, question: c.t("Quelle est l'accélération du bloc qui glisse vers le bas, en m/s² ?", "What is the acceleration of the block sliding down, in m/s²?"), input: "number", spec: num(a, { decimal: true, pit: [[s.mul(q(g)), c.t("Tu as oublié le frottement μR.", "You left out the friction μR.")]] }), solution: [`ma = mg sin α − μ mg cos α`, `a = ${g}(${formatQ(s)} − ${formatQ(mu)} × ${formatQ(co)}) = ${c.dec(a)}`], hints: [c.t("Le frottement vaut μR et freine le bloc.", "Friction is μR and acts against the motion.")] };
  },

  /** Projectiles (g = 10 m/s²). */
  projectile: (r, d, c) => {
    const k = r.int(1, 6), sw = r.pick([true, false]), u = 5 * k, ux = (sw ? 3 : 4) * k, uy = (sw ? 4 : 3) * k, T = q(2 * uy, 10), H = q(uy * uy, 20), R = T.mul(q(ux));
    const st = c.t(`Une balle est lancée à ${u} m/s sous un angle α au-dessus de l'horizontale, avec sin α = ${sw ? "4/5" : "3/5"} et cos α = ${sw ? "3/5" : "4/5"}. On prend g = 10 m/s².`, `A ball is projected at ${u} m/s at an angle α above the horizontal, where sin α = ${sw ? "4/5" : "3/5"} and cos α = ${sw ? "3/5" : "4/5"}. Take g = 10 m/s².`);
    const [ask, v, sol, pit] = d === 1 ? [c.t("Quelle est la durée du vol, en s ?", "What is the time of flight, in s?"), T, `T = 2u sin α / g = 2 × ${uy} ÷ 10 = ${c.dec(T)}`, q(uy, 10)] : d === 2 ? [c.t("Quelle est la hauteur maximale, en m ?", "What is the greatest height, in m?"), H, `H = (u sin α)² / 2g = ${uy}² ÷ 20 = ${c.dec(H)}`, q(uy * uy, 10)] : [c.t("Quelle est la portée horizontale, en m ?", "What is the horizontal range, in m?"), R, `R = u cos α × T = ${ux} × ${c.dec(T)} = ${c.dec(R)}`, q(uy * ux, 10)];
    return { statement: st, question: ask, input: "number", spec: num(v, { decimal: true, pit: [[pit, d === 1 ? c.t("C'est le temps de montée : le vol dure le double.", "That is the time to the top: the flight lasts twice as long.") : d === 2 ? c.t("Il manque le 2 de 2g.", "The 2 in 2g is missing.") : c.t("Utilise la durée du vol entier.", "Use the time of the whole flight.")]] }), solution: [c.t(`Composantes : ${ux} m/s horizontalement, ${uy} m/s verticalement.`, `Components: ${ux} m/s across, ${uy} m/s up.`), sol], hints: [c.t("Sépare le mouvement : horizontal à vitesse constante, vertical avec g.", "Split the motion: horizontal at constant speed, vertical under g.")] };
  },

  /** Travail, énergie cinétique, puissance. */
  "travail-energie": (r, d, c) => {
    if (d === 1) { const m = r.int(1, 20), v = r.int(2, 15), E = q(m * v * v, 2); return { statement: c.t(`Un objet de ${m} kg se déplace à ${v} m/s.`, `A ${m} kg object moves at ${v} m/s.`), question: c.t("Quelle est son énergie cinétique, en J ?", "What is its kinetic energy, in J?"), input: "number", spec: num(E, { decimal: true, pit: [[m * v * v, c.t("Il manque le ½.", "The ½ is missing.")], [q(m * v, 2), c.t("La vitesse est au carré.", "The speed is squared.")]] }), solution: [`E = ½ × ${m} × ${v}² = ${c.dec(E)}`], hints: ["E = ½mv²"] }; }
    if (d === 2) { const F = r.int(2, 30) * 5, D = r.int(2, 20), [ct, cv] = r.pick([["4/5", q(4, 5)], ["3/5", q(3, 5)], ["1/2", q(1, 2)], ["1", q(1)]] as const), W = cv.mul(q(F * D)); return { statement: c.t(`Une force de ${F} N tire une caisse sur ${D} m ; l'angle θ entre la force et le déplacement vérifie cos θ = ${ct}.`, `A force of ${F} N pulls a crate ${D} m; the angle θ between the force and the motion has cos θ = ${ct}.`), question: c.t("Quel est le travail de la force, en J ?", "What work does the force do, in J?"), input: "number", spec: num(W, { decimal: true, pit: ct === "1" ? [] : [[F * D, c.t("Seule la composante dans le sens du déplacement travaille : × cos θ.", "Only the component along the motion does work: × cos θ.")]] }), solution: [`W = F d cos θ = ${F} × ${D} × ${ct} = ${c.dec(W)}`], hints: ["W = Fd cos θ"] }; }
    const R = r.int(2, 40) * 10, v = r.int(2, 30);
    return { statement: c.t(`Un camion roule à vitesse constante de ${v} m/s ; les forces de résistance valent ${R} N.`, `A lorry moves at a constant ${v} m/s against resistance of ${R} N.`), question: c.t("Quelle puissance développe le moteur, en W ?", "What power does the engine develop, in W?"), input: "number", spec: num(R * v, { pit: [[R, c.t("À vitesse constante, la force motrice égale la résistance ; P = F × v.", "At constant speed the driving force equals the resistance; P = F × v.")]] }), solution: [c.t(`Force motrice = ${R} N`, `Driving force = ${R} N`), `P = ${R} × ${v} = ${c.n(R * v)}`], hints: ["P = Fv"] };
  },

  /** Loi normale : centrer-réduire, symétrie. */
  "loi-normale": (r, d, c) => {
    const PHI = [[q(5, 10), q(6915, 10000)], [q(8, 10), q(7881, 10000)], [q(1), q(8413, 10000)], [q(12, 10), q(8849, 10000)], [q(15, 10), q(9332, 10000)], [q(2), q(9772, 10000)]] as const;
    if (d === 1) { const mu = r.int(20, 80), s = r.int(2, 10), [zv] = r.pick(PHI), x = zv.mul(q(s)).add(q(mu)).mul(q(r.pick([1, -1]) === 1 ? 1 : 1)); const neg = r.pick([true, false]), xx = neg ? q(2 * mu).sub(x) : x, zz = xx.sub(q(mu)).div(q(s)); return { statement: c.t(`X suit la loi normale N(${mu} ; ${s}²).`, `X follows the normal distribution N(${mu}, ${s}²).`), question: c.t(`Quelle valeur z de la loi normale centrée réduite correspond à x = ${c.dec(xx)} ?`, `Which standard normal value z matches x = ${c.dec(xx)}?`), input: "number", spec: num(zz, { decimal: true, pit: [[xx.sub(q(mu)).div(q(s * s)), c.t("On divise par l'écart type σ, pas par la variance.", "Divide by the standard deviation σ, not the variance.")]] }), solution: [`z = (${c.dec(xx)} − ${mu}) ÷ ${s} = ${c.dec(zz)}`], hints: ["z = (x − μ)/σ"] }; }
    const [zv, p] = r.pick(PHI);
    if (d === 2) { const kind = r.int(0, 1), v = q(1).sub(p); return { statement: c.t(`Z suit la loi normale centrée réduite et P(Z < ${c.dec(zv)}) = ${c.dec(p)}.`, `Z is standard normal and P(Z < ${c.dec(zv)}) = ${c.dec(p)}.`), question: kind ? c.t(`Calcule P(Z > ${c.dec(zv)}).`, `Work out P(Z > ${c.dec(zv)}).`) : c.t(`Calcule P(Z < −${c.dec(zv)}).`, `Work out P(Z < −${c.dec(zv)}).`), input: "number", spec: num(v, { decimal: true, pit: [[p, c.t("La courbe est symétrique : la queue vaut 1 moins P.", "The curve is symmetric: the tail is 1 minus P.")]] }), solution: [`1 − ${c.dec(p)} = ${c.dec(v)}`], hints: [c.t("L'aire totale vaut 1 et la courbe est symétrique autour de 0.", "The total area is 1 and the curve is symmetric about 0.")] }; }
    const mu = r.int(20, 80), s = r.int(2, 10), v = p.mul(q(2)).sub(q(1)), lo = q(mu).sub(zv.mul(q(s))), hi = q(mu).add(zv.mul(q(s)));
    return { statement: c.t(`X suit la loi normale N(${mu} ; ${s}²). On donne P(Z < ${c.dec(zv)}) = ${c.dec(p)} pour Z centrée réduite.`, `X follows N(${mu}, ${s}²). For standard normal Z, P(Z < ${c.dec(zv)}) = ${c.dec(p)}.`), question: c.t(`Calcule P(${c.dec(lo)} < X < ${c.dec(hi)}).`, `Work out P(${c.dec(lo)} < X < ${c.dec(hi)}).`), input: "number", spec: num(v, { decimal: true, pit: [[p, c.t("Il faut retirer la queue de gauche aussi : 2P − 1.", "You must remove the left-hand tail as well: 2P − 1.")]] }), solution: [`P(−${c.dec(zv)} < Z < ${c.dec(zv)}) = 2 × ${c.dec(p)} − 1 = ${c.dec(v)}`], hints: [c.t("Centre-réduis les deux bornes : elles sont symétriques.", "Standardise both ends: they are symmetric.")] };
  },

  /** Logique : tables de vérité, négations, relations. */
  logique: (r, d, c) => {
    const T = c.t("V", "T"), F = c.t("F", "F");
    if (d === 1) {
      const P = r.pick([true, false]), Q = r.pick([true, false]);
      const ops: [string, boolean][] = [["P ∧ Q", P && Q], ["P ∨ Q", P || Q], ["P ⇒ Q", !P || Q], ["¬P", !P], ["¬Q ∨ P", !Q || P], ["P ⇔ Q", P === Q]];
      const items = r.shuffle(ops).slice(0, 5);
      const bins = [c.t("vraie", "true"), c.t("fausse", "false")];
      return { statement: c.t(`P est ${P ? "vraie" : "fausse"} et Q est ${Q ? "vraie" : "fausse"}.`, `P is ${P ? "true" : "false"} and Q is ${Q ? "true" : "false"}.`), question: c.t("Range chaque proposition : vraie ou fausse ?", "Sort each statement: true or false?"), ...sort(r, items.map(([l, v]) => [l, v ? 0 : 1] as const), bins), solution: items.map(([l, v]) => `${l} : ${v ? T : F}`), hints: [c.t("P ⇒ Q n'est fausse que si P est vraie et Q fausse.", "P ⇒ Q is false only when P is true and Q is false.")] };
    }
    if (d === 2) {
      const a = r.int(-3, 6), kind = r.int(0, 2), S = [
        [c.t(`Pour tout réel x, x > ${z(a)}`, `For every real x, x > ${z(a)}`), c.t(`Il existe un réel x tel que x ≤ ${z(a)}`, `There is a real x with x ≤ ${z(a)}`), [c.t(`Pour tout réel x, x ≤ ${z(a)}`, `For every real x, x ≤ ${z(a)}`), c.t(`Il existe un réel x tel que x > ${z(a)}`, `There is a real x with x > ${z(a)}`), c.t(`Il existe un réel x tel que x < ${z(a)}`, `There is a real x with x < ${z(a)}`)]],
        [c.t(`Il existe un entier n tel que n² = ${a * a + 2}`, `There is a whole number n with n² = ${a * a + 2}`), c.t(`Pour tout entier n, n² ≠ ${a * a + 2}`, `For every whole number n, n² ≠ ${a * a + 2}`), [c.t(`Il existe un entier n tel que n² ≠ ${a * a + 2}`, `There is a whole number n with n² ≠ ${a * a + 2}`), c.t(`Pour tout entier n, n² = ${a * a + 2}`, `For every whole number n, n² = ${a * a + 2}`)]],
        [c.t(`x > ${z(a)} et y ≤ 0`, `x > ${z(a)} and y ≤ 0`), c.t(`x ≤ ${z(a)} ou y > 0`, `x ≤ ${z(a)} or y > 0`), [c.t(`x ≤ ${z(a)} et y > 0`, `x ≤ ${z(a)} and y > 0`), c.t(`x < ${z(a)} ou y > 0`, `x < ${z(a)} or y > 0`), c.t(`x ≤ ${z(a)} ou y ≥ 0`, `x ≤ ${z(a)} or y ≥ 0`)]],
      ][kind] as [string, string, string[]];
      return { statement: c.t(`Proposition : « ${S[0]} ».`, `Statement: "${S[0]}".`), question: c.t("Quelle est sa négation ?", "What is its negation?"), ...choice(r, S[1], S[2].map((w) => [w, c.t("Nier : « pour tout » devient « il existe », « et » devient « ou », et l'inégalité se retourne.", "Negating: \"for every\" becomes \"there is\", \"and\" becomes \"or\", and the inequality flips.")] as const)), solution: [S[1]], hints: [c.t("Change le quantificateur, puis nie ce qui suit.", "Swap the quantifier, then negate what follows.")] };
    }
    for (;;) {
      const E = [1, 2, 3], R: [number, number][] = [];
      for (const x of E) for (const y of E) if (r.int(0, 2) === 0 || (x === y && r.pick([true, true, false]))) R.push([x, y]);
      if (R.length < 2) continue;
      const has = (x: number, y: number) => R.some((p) => p[0] === x && p[1] === y);
      const refl = E.every((x) => has(x, x)), sym = R.every(([x, y]) => has(y, x)), tr = R.every(([x, y]) => R.every(([u, v]) => u !== y || has(x, v)));
      const bins = [c.t("vérifiée", "holds"), c.t("pas vérifiée", "fails")], items = [[c.t("réflexive", "reflexive"), refl ? 0 : 1], [c.t("symétrique", "symmetric"), sym ? 0 : 1], [c.t("transitive", "transitive"), tr ? 0 : 1]] as const;
      return { statement: c.t(`Sur E = {1 ; 2 ; 3}, la relation R contient les couples ${R.map((p) => `(${p[0]} ; ${p[1]})`).join(", ")}, et aucun autre.`, `On E = {1 ; 2 ; 3}, the relation R holds exactly for the pairs ${R.map((p) => `(${p[0]} ; ${p[1]})`).join(", ")}.`), question: c.t("Range chaque propriété.", "Sort each property."), ...sort(r, items, bins), solution: items.map(([l, k]) => `${l} : ${bins[k]}`), hints: [c.t("Réflexive : (x ; x) pour chaque x. Symétrique : (y ; x) avec chaque (x ; y). Transitive : (x ; y) et (y ; z) donnent (x ; z).", "Reflexive: (x, x) for every x. Symmetric: (y, x) with each (x, y). Transitive: (x, y) and (y, z) give (x, z).")] };
    }
  },

  /** Loi de Poisson. */
  poisson: (r, d, c) => {
    if (d === 1) {
      const L = r.int(1, 5), k = r.int(1, 4), F = [1, 1, 2, 6, 24][k]!, good = `e^(−${L}) × ${L ** k}/${F}`;
      return { statement: c.t(`X suit la loi de Poisson de paramètre λ = ${L}.`, `X follows a Poisson distribution with λ = ${L}.`), question: c.t(`Quelle expression donne P(X = ${k}) ?`, `Which expression gives P(X = ${k})?`), ...choice(r, good, [[`e^(−${L}) × ${k ** L}/${F}`, c.t("C'est λ puissance k, pas k puissance λ.", "It is λ to the power k, not k to the power λ.")], [`${L ** k}/${F}`, c.t("Il manque le facteur e^(−λ).", "The factor e^(−λ) is missing.")], [`e^(−${k}) × ${L ** k}/${F}`, c.t("L'exponentielle contient λ, pas k.", "The exponential uses λ, not k.")]]), solution: [`P(X = k) = e^(−λ) λᵏ / k!`, `P(X = ${k}) = ${good}`], hints: ["P(X = k) = e^(−λ) λᵏ / k!"] };
    }
    if (d === 2) { const L = q(r.int(5, 60), 10); return { statement: c.t(`X suit la loi de Poisson de paramètre λ = ${c.dec(L)}.`, `X follows a Poisson distribution with λ = ${c.dec(L)}.`), question: c.t("Donne l'espérance et la variance de X.", "Give the mean and the variance of X."), ...multi([["m", c.t("Espérance", "Mean"), num(L, { decimal: true })], ["v", c.t("Variance", "Variance"), num(L, { decimal: true, pit: [[L.mul(L), c.t("Pour Poisson, variance = λ, pas λ².", "For Poisson, the variance is λ, not λ².")]] })]]), solution: [`E(X) = Var(X) = λ = ${c.dec(L)}`], hints: [c.t("Pour une loi de Poisson, moyenne et variance sont égales.", "For a Poisson distribution the mean and variance are equal.")] }; }
    if (r.pick([true, false])) { const a = r.int(1, 6), b = r.int(1, 6); return { statement: c.t(`X et Y sont indépendantes, X suit Po(${a}) et Y suit Po(${b}).`, `X and Y are independent, X follows Po(${a}) and Y follows Po(${b}).`), question: c.t("X + Y suit une loi de Poisson : quel est son paramètre ?", "X + Y follows a Poisson distribution: what is its parameter?"), input: "number", spec: num(a + b, { pit: [[a * b, c.t("Les paramètres s'additionnent.", "The parameters add.")]] }), solution: [`λ = ${a} + ${b} = ${a + b}`], hints: [c.t("Somme de Poisson indépendantes : on ajoute les λ.", "Sum of independent Poisson variables: add the λs.")] }; }
    const n = r.pick([100, 200, 250, 400, 500]), p = q(r.int(1, 4), 100), L = p.mul(q(n));
    return { statement: c.t(`X suit la loi binomiale B(${n} ; ${c.dec(p)}).`, `X follows the binomial distribution B(${n}, ${c.dec(p)}).`), question: c.t("On l'approche par une loi de Poisson : quel est son paramètre λ ?", "It is approximated by a Poisson distribution: what is λ?"), input: "number", spec: num(L, { decimal: true }), solution: [`λ = np = ${n} × ${c.dec(p)} = ${c.dec(L)}`], hints: [c.t("n grand, p petit : λ = np.", "Large n, small p: λ = np.")] };
  },

  /** Échantillonnage, intervalle de confiance et test. */
  "intervalle-confiance": (r, d, c) => {
    const k = r.int(2, 9), n = k * k, sig = k * r.int(1, 6), se = q(sig, k), mean = r.int(40, 120);
    if (d === 1) return { statement: c.t(`Une population a un écart type σ = ${sig}. On prélève un échantillon de taille ${n}.`, `A population has standard deviation σ = ${sig}. A sample of size ${n} is taken.`), question: c.t("Quelle est l'erreur type de la moyenne σ/√n ?", "What is the standard error of the mean, σ/√n?"), input: "number", spec: num(se, { decimal: true, pit: [[q(sig, n), c.t("On divise par la racine de n.", "Divide by the square root of n.")]] }), solution: [`σ/√n = ${sig} ÷ ${k} = ${c.dec(se)}`], hints: ["SE = σ/√n"] };
    const w = q(196, 100).mul(se);
    if (d === 2) return { statement: c.t(`Échantillon de taille ${n}, de moyenne ${mean} ; σ = ${sig} est connu.`, `A sample of size ${n} has mean ${mean}; σ = ${sig} is known.`), question: c.t("Donne l'intervalle de confiance à 95 % de la moyenne : borne basse, puis borne haute (z = 1,96).", "Give the 95% confidence interval for the mean: lower end, then upper end (z = 1.96)."), ...multi([["l", c.t("Borne basse", "Lower end"), num(q(mean).sub(w), { decimal: true })], ["h", c.t("Borne haute", "Upper end"), num(q(mean).add(w), { decimal: true })]]), solution: [`1,96 × ${sig}/√${n} = ${c.dec(w)}`.replace("1,96", c.dec(q(196, 100))), `[${c.dec(q(mean).sub(w))} ; ${c.dec(q(mean).add(w))}]`], hints: ["x̄ ± 1.96 σ/√n".replace("1.96", c.dec(q(196, 100)))] };
    const zz = q(r.int(0, 35), 10).mul(q(r.pick([1, -1]))), xbar = q(mean).add(zz.mul(se)), rej = Math.abs(zz.toNumber()) > 1.96;
    const L = [c.t("On rejette H₀ au seuil de 5 %", "Reject H₀ at the 5% level"), c.t("On ne rejette pas H₀ au seuil de 5 %", "Do not reject H₀ at the 5% level")] as const;
    return { statement: c.t(`H₀ : μ = ${mean} contre H₁ : μ ≠ ${mean}, avec σ = ${sig}. Un échantillon de taille ${n} a pour moyenne ${c.dec(xbar)}.`, `H₀: μ = ${mean} against H₁: μ ≠ ${mean}, with σ = ${sig}. A sample of size ${n} has mean ${c.dec(xbar)}.`), question: c.t("Quelle est la conclusion du test (valeur critique 1,96) ?", "What does the test conclude (critical value 1.96)?").replace("1,96", c.dec(q(196, 100))), ...choice(r, rej ? L[0] : L[1], [[rej ? L[1] : L[0], c.t("Compare |z| à 1,96.", "Compare |z| with 1.96.").replace("1,96", c.dec(q(196, 100)))]]), solution: [`z = (${c.dec(xbar)} − ${mean}) ÷ ${c.dec(se)} = ${c.dec(zz)}`, rej ? `|z| > ${c.dec(q(196, 100))}` : `|z| ≤ ${c.dec(q(196, 100))}`], hints: ["z = (x̄ − μ₀)/(σ/√n)"] };
  },

  /** Moments, équilibre d'une poutre, centre de masse. */
  moments: (r, d, c) => {
    if (d === 1) { const F = r.int(2, 30) * 5, D = q(r.int(2, 30), 10); return { statement: c.t(`On applique une force de ${F} N perpendiculairement à une clé, à ${c.dec(D)} m de l'écrou.`, `A force of ${F} N is applied at right angles to a spanner, ${c.dec(D)} m from the nut.`), question: c.t("Quel est le moment de la force par rapport à l'écrou, en N·m ?", "What is the moment of the force about the nut, in N m?"), input: "number", spec: num(D.mul(q(F)), { decimal: true }), solution: [`M = F × d = ${F} × ${c.dec(D)} = ${c.dec(D.mul(q(F)))}`], hints: [c.t("Moment = force × distance perpendiculaire.", "Moment = force × perpendicular distance.")] }; }
    if (d === 2) {
      const L = 2 * r.int(2, 6), W = 10 * r.int(2, 10), x = r.int(1, L - 1), P = 10 * r.int(1, 8), RB = q(W * (L / 2) + P * x, L), RA = q(W + P).sub(RB);
      return { statement: c.t(`Une poutre uniforme AB de ${L} m et de poids ${W} N repose sur deux appuis en A et en B. Une charge de ${P} N est posée à ${x} m de A.`, `A uniform beam AB, ${L} m long and of weight ${W} N, rests on supports at A and B. A load of ${P} N sits ${x} m from A.`), question: c.t("Donne les réactions des appuis en A et en B, en N.", "Give the reactions of the supports at A and B, in N."), ...multi([["a", c.t("Réaction en A", "Reaction at A"), num(RA, { decimal: true })], ["b", c.t("Réaction en B", "Reaction at B"), num(RB, { decimal: true })]]), solution: [c.t(`Moments en A : ${L} R_B = ${W} × ${L / 2} + ${P} × ${x}`, `Moments about A: ${L} R_B = ${W} × ${L / 2} + ${P} × ${x}`), `R_B = ${c.dec(RB)}, R_A = ${W + P} − ${c.dec(RB)} = ${c.dec(RA)}`], hints: [c.t("Prends les moments autour d'un appui : son inconnue disparaît.", "Take moments about one support: its unknown drops out.")] };
    }
    for (;;) {
      const ms = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], xs = distinct(r, 3, () => r.int(0, 12)), S = ms.reduce((a, b) => a + b, 0), X = q(ms.reduce((a, m, i) => a + m * xs[i]!, 0), S);
      if (X.d > 5n) continue;
      return { statement: c.t(`Sur une tige légère, on fixe des masses de ${ms[0]} kg, ${ms[1]} kg et ${ms[2]} kg à ${xs[0]} cm, ${xs[1]} cm et ${xs[2]} cm de l'extrémité O.`, `Masses of ${ms[0]} kg, ${ms[1]} kg and ${ms[2]} kg are fixed to a light rod at ${xs[0]} cm, ${xs[1]} cm and ${xs[2]} cm from the end O.`), question: c.t("À quelle distance de O se trouve le centre de masse, en cm ?", "How far from O is the centre of mass, in cm?"), input: "number", spec: num(X, { decimal: true }), solution: [`x̄ = (${ms.map((m, i) => `${m} × ${xs[i]}`).join(" + ")}) ÷ ${S} = ${c.dec(X)}`], hints: ["x̄ = Σmx / Σm"] };
    }
  },

  /** Coordonnées polaires et coniques en polaire. */
  "coordonnees-polaires": (r, d, c) => {
    if (d === 1) { const [a, b, h] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]] as const), x = a * r.pick([1, -1]), y = b * r.pick([1, -1]); return { statement: c.t(`Point de coordonnées cartésiennes ${V2(x, y)}.`, `Point with Cartesian coordinates ${V2(x, y)}.`), question: c.t("Quelle est sa coordonnée polaire r ?", "What is its polar coordinate r?"), input: "number", spec: num(h, { pit: [[h * h, c.t("C'est r² : prends la racine.", "That is r²: take the square root.")]] }), solution: [`r = √(${x}² + ${y}²) = ${h}`.replace(/(−\d+)²/g, "($1)²")], hints: ["r = √(x² + y²)"] }; }
    if (d === 2) { const k = r.int(1, 6), R0 = 2 * k, [th, cx, cy] = r.pick([[60, k, `${k === 1 ? "" : k}√3`], [120, -k, `${k === 1 ? "" : k}√3`], [30, `${k === 1 ? "" : k}√3`, k], [150, `−${k === 1 ? "" : k}√3`, k]] as const); return { statement: c.t(`Point de coordonnées polaires r = ${R0}, θ = ${th}°.`, `Point with polar coordinates r = ${R0}, θ = ${th}°.`), question: c.t("Donne ses coordonnées cartésiennes x et y (valeurs exactes).", "Give its Cartesian coordinates x and y (exact values)."), ...multi([["x", "x", num(typeof cx === "number" ? cx : cx, { plain: false })], ["y", "y", num(cy, { plain: false })]]), solution: [`x = ${R0} cos ${th}° = ${typeof cx === "number" ? z(cx) : cx}`, `y = ${R0} sin ${th}° = ${cy}`], hints: ["x = r cos θ ; y = r sin θ"] }; }
    const e = r.pick([q(1, 2), q(1, 3), q(2, 3), q(1), q(2), q(3), q(3, 2)]), l = r.int(2, 9), name = e.toNumber() < 1 ? c.t("une ellipse", "an ellipse") : e.toNumber() === 1 ? c.t("une parabole", "a parabola") : c.t("une hyperbole", "a hyperbola");
    const ek = e.d === 1n ? (e.n === 1n ? "" : `${e.n}`) : `(${formatQ(e)})`;
    return { statement: c.t(`Courbe d'équation polaire r = ${l}/(1 + ${ek}cos θ).`, `Curve with polar equation r = ${l}/(1 + ${ek}cos θ).`), question: c.t("Quelle est cette conique ?", "Which conic is it?"), ...choice(r, name, [c.t("une ellipse", "an ellipse"), c.t("une parabole", "a parabola"), c.t("une hyperbole", "a hyperbola"), c.t("un cercle", "a circle")].filter((x) => x !== name).map((x) => [x, c.t("Regarde l'excentricité e : moins de 1, égale à 1, plus de 1.", "Look at the eccentricity e: less than 1, equal to 1, more than 1.")] as const)), solution: [`e = ${formatQ(e)}`, name], hints: [c.t("r = l/(1 + e cos θ) : e < 1 ellipse, e = 1 parabole, e > 1 hyperbole.", "r = l/(1 + e cos θ): e < 1 ellipse, e = 1 parabola, e > 1 hyperbola.")] };
  },

  /** Mouvement harmonique simple. */
  mhs: (r, d, c) => {
    const [a, x, v0] = r.pick([[5, 3, 4], [5, 4, 3], [10, 6, 8], [10, 8, 6], [13, 5, 12], [13, 12, 5]] as const), w = r.int(2, 6), A = q(a, 100), st = c.t(`Une particule oscille selon un mouvement harmonique simple d'amplitude ${a} cm et de pulsation ω = ${w} rad/s.`, `A particle moves with simple harmonic motion of amplitude ${a} cm and ω = ${w} rad/s.`);
    if (d === 1) return { statement: st, question: c.t("Quelle est sa vitesse maximale, en cm/s ?", "What is its greatest speed, in cm/s?"), input: "number", spec: num(a * w, { pit: [[a * w * w, c.t("Ça, c'est l'accélération maximale : aω².", "That is the greatest acceleration: aω².")]] }), solution: [`v max = aω = ${a} × ${w} = ${a * w}`], hints: ["v max = aω"] };
    if (d === 2) return { statement: st, question: c.t("Quelle est son accélération maximale, en cm/s² ?", "What is its greatest acceleration, in cm/s²?"), input: "number", spec: num(a * w * w, { pit: [[a * w, c.t("Ça, c'est la vitesse maximale. L'accélération est aω².", "That is the greatest speed. The acceleration is aω².")]] }), solution: [`a max = aω² = ${a} × ${w * w} = ${a * w * w}`], hints: ["a max = aω²"] };
    return { statement: st, question: c.t(`Quelle est sa vitesse quand elle est à ${x} cm du centre, en cm/s ?`, `What is its speed when it is ${x} cm from the centre, in cm/s?`), input: "number", spec: num(v0 * w, { pit: [[a * w, c.t("C'est la vitesse au centre : ici elle est plus petite.", "That is the speed at the centre: here it is smaller.")]] }), solution: [`v = ω√(a² − x²) = ${w} × √(${a * a} − ${x * x}) = ${v0 * w}`], hints: ["v² = ω²(a² − x²)"] };
  },

  // ═════════ Lot 4 : calculs professionnels (concours, technique) ═════════

  /** Intérêt simple, escompte commercial, valeur actuelle (année de 360 jours). */
  escompte: (r, d, c) => {
    const k = r.int(1, 20), V = 36000 * k, t = r.pick([6, 8, 9, 10, 12]), n = r.pick([30, 60, 90, 120]), E = k * t * n;
    const st = c.t(`Un effet de commerce de ${c.fcfa(V)} est escompté ${n} jours avant son échéance, au taux de ${t} % l'an (année de 360 jours).`, `A bill of exchange for ${c.fcfa(V)} is discounted ${n} days before it falls due, at ${t}% a year (360-day year).`);
    if (d === 1) return { statement: st, question: c.t("Quel est le montant de l'escompte, en FCFA ?", "What is the discount, in FCFA?"), input: "number", spec: num(E, { pit: [[V - E, c.t("Ça, c'est la valeur actuelle : l'escompte est ce qu'on retire.", "That is the present value: the discount is what is taken off.")], [(V * t) / 100, c.t("Le taux est annuel : multiplie par n/360.", "The rate is yearly: multiply by n/360.")]] }), solution: [`E = V × t × n / 36 000 = ${c.n(V)} × ${t} × ${n} / 36 000 = ${c.n(E)}`], hints: [c.t("Escompte = valeur nominale × taux × jours / 36 000.", "Discount = face value × rate × days / 36,000.")] };
    if (d === 2) return { statement: st, question: c.t("Quelle est la valeur actuelle de l'effet, en FCFA ?", "What is the present value of the bill, in FCFA?"), input: "number", spec: num(V - E, { pit: [[E, c.t("Ça, c'est l'escompte : retire-le de la valeur nominale.", "That is the discount: take it off the face value.")], [V + E, c.t("La valeur actuelle est plus petite que la valeur nominale.", "The present value is less than the face value.")]] }), solution: [`E = ${c.n(V)} × ${t} × ${n} / 36 000 = ${c.n(E)}`, `A = ${c.n(V)} − ${c.n(E)} = ${c.n(V - E)}`], hints: [c.t("Valeur actuelle = valeur nominale − escompte.", "Present value = face value − discount.")] };
    const C = 1200 * r.int(5, 100), m = r.pick([3, 4, 6, 8, 9]), I = (C * t * m) / 1200;
    return { statement: c.t(`On place ${c.fcfa(C)} à intérêt simple, au taux de ${t} % l'an, pendant ${m} mois.`, `${c.fcfa(C)} is invested at ${t}% a year simple interest for ${m} months.`), question: c.t("Quelle est la valeur acquise, en FCFA ?", "What is the final value, in FCFA?"), input: "number", spec: num(C + I, { pit: [[I, c.t("Ça, ce sont les intérêts seuls : ajoute le capital.", "That is the interest alone: add the capital.")], [C + (C * t) / 100, c.t("Le placement dure m mois, pas un an : × m/12.", "It lasts m months, not a year: × m/12.")]] }), solution: [`I = ${c.n(C)} × ${t} × ${m} / 1 200 = ${c.n(I)}`, `${c.n(C)} + ${c.n(I)} = ${c.n(C + I)}`], hints: [c.t("Intérêt = C × t × mois / 1 200.", "Interest = C × rate × months / 1,200.")] };
  },

  /** Emprunt à annuités constantes : intérêt, amortissement, capital restant dû. */
  emprunt: (r, d, c) => {
    const C = 100000 * r.int(2, 30), i = r.pick([5, 8, 10, 12]), n = r.int(3, 10), a = Math.round((C * (i / 100)) / (1 - (1 + i / 100) ** -n));
    const I1 = (C * i) / 100, A1 = a - I1, R1 = C - A1;
    const st = c.t(`Un emprunt de ${c.fcfa(C)} au taux de ${i} % est remboursé en ${n} annuités constantes de ${c.fcfa(a)}.`, `A loan of ${c.fcfa(C)} at ${i}% is repaid in ${n} equal yearly payments of ${c.fcfa(a)}.`);
    if (d === 1) return { statement: st, question: c.t("Quel est l'intérêt payé la première année, en FCFA ?", "How much interest is paid in the first year, in FCFA?"), input: "number", spec: num(I1, { pit: [[A1, c.t("Ça, c'est l'amortissement : l'intérêt porte sur le capital emprunté.", "That is the capital repaid: the interest is on the sum borrowed.")]] }), solution: [`I₁ = ${c.n(C)} × ${i} % = ${c.n(I1)}`], hints: [c.t("L'intérêt de l'année = capital restant dû × taux.", "Interest for the year = outstanding capital × rate.")] };
    if (d === 2) return { statement: st, question: c.t("Quelle part du capital est remboursée par la première annuité, en FCFA ?", "How much of the capital does the first payment repay, in FCFA?"), input: "number", spec: num(A1, { pit: [[I1, c.t("Ça, c'est l'intérêt : l'amortissement est le reste de l'annuité.", "That is the interest: the capital repaid is the rest of the payment.")], [Math.round(C / n), c.t("Les amortissements ne sont pas égaux : annuité − intérêt.", "The repayments are not equal: payment − interest.")]] }), solution: [`I₁ = ${c.n(I1)}`, `A₁ = ${c.n(a)} − ${c.n(I1)} = ${c.n(A1)}`], hints: [c.t("Amortissement = annuité − intérêt.", "Capital repaid = payment − interest.")] };
    return { statement: st, question: c.t("Quel capital reste dû après la première annuité, en FCFA ?", "How much capital is still owed after the first payment, in FCFA?"), input: "number", spec: num(R1, { pit: [[C - a, c.t("Seul l'amortissement réduit la dette, pas l'annuité entière.", "Only the capital repaid reduces the debt, not the whole payment.")]] }), solution: [`A₁ = ${c.n(a)} − ${c.n(I1)} = ${c.n(A1)}`, `${c.n(C)} − ${c.n(A1)} = ${c.n(R1)}`], hints: [c.t("Capital restant = capital − amortissement.", "Outstanding = capital − capital repaid.")] };
  },

  /** Douane : valeur CAF, droits, TVA à l'importation, devises. */
  douane: (r, d, c) => {
    const fob = 100000 * r.int(5, 60), fret = 10000 * r.int(2, 40), ass = 1000 * r.int(2, 50), cif = fob + fret + ass;
    // le franc CFA n'a pas de centimes en usage : au niveau 3, la valeur CAF est un multiple de 40 000, pour une TVA en francs entiers
    const caf = d === 3 ? 40000 * Math.round(cif / 40000) : cif;
    if (d === 1) {
      if (r.pick([true, false])) { const e = 1000 * r.int(1, 40); /* milliers d'euros : montant en francs entiers */ return { statement: c.t(`Un fournisseur facture ${c.n(e)} € (1 € = 655,957 FCFA).`, `A supplier invoices €${c.n(e)} (€1 = 655.957 FCFA).`), question: c.t("Combien cela fait-il en FCFA ?", "How much is that in FCFA?"), input: "number", spec: num(q(655957 * e, 1000), { decimal: true }), solution: [`${c.n(e)} × ${c.dec(q(655957, 1000))} = ${c.dec(q(655957 * e, 1000))}`], hints: [c.t("Euros vers FCFA : on multiplie par la parité fixe.", "Euros to FCFA: multiply by the fixed rate.")] }; }
      return { statement: c.t(`Marchandise : valeur FOB ${c.fcfa(fob)}, fret ${c.fcfa(fret)}, assurance ${c.fcfa(ass)}.`, `Goods: FOB value ${c.fcfa(fob)}, freight ${c.fcfa(fret)}, insurance ${c.fcfa(ass)}.`), question: c.t("Quelle est la valeur CAF, en FCFA ?", "What is the CIF value, in FCFA?"), input: "number", spec: num(caf, { pit: [[fob + fret, c.t("La valeur CAF compte aussi l'assurance.", "The CIF value includes the insurance too.")]] }), solution: [`CAF = ${c.n(fob)} + ${c.n(fret)} + ${c.n(ass)} = ${c.n(caf)}`], hints: [c.t("CAF = coût (FOB) + assurance + fret.", "CIF = cost (FOB) + insurance + freight.")] };
    }
    const t = r.pick([5, 10, 20, 30]), D = (caf * t) / 100;
    if (d === 2) return { statement: c.t(`Valeur CAF ${c.fcfa(caf)} ; droit de douane ad valorem ${t} %.`, `CIF value ${c.fcfa(caf)}; ad valorem duty ${t}%.`), question: c.t("Quel est le montant des droits de douane, en FCFA ?", "How much is the customs duty, in FCFA?"), input: "number", spec: num(D, { decimal: true, pit: [[caf + D, c.t("On demande les droits seuls, pas la valeur taxée.", "Only the duty is asked for, not the taxed value.")]] }), solution: [`${c.n(caf)} × ${t} % = ${c.n(D)}`], hints: [c.t("Ad valorem : un pourcentage de la valeur CAF.", "Ad valorem: a percentage of the CIF value.")] };
    const base = caf + D, tva = q(base * 1925, 10000);
    return { statement: c.t(`Valeur CAF ${c.fcfa(caf)}, droits de douane ${t} %. La TVA à l'importation, au taux de 19,25 %, porte sur la valeur CAF augmentée des droits.`, `CIF value ${c.fcfa(caf)}, customs duty ${t}%. Import VAT at 19.25% is charged on the CIF value plus the duty.`), question: c.t("Quel est le montant de la TVA à l'importation, en FCFA ?", "How much is the import VAT, in FCFA?"), input: "number", spec: num(tva, { decimal: true, pit: [[q(caf * 1925, 10000), c.t("La base de la TVA inclut les droits de douane.", "The VAT base includes the customs duty.")]] }), solution: [`${c.t("Base", "Base")} = ${c.n(caf)} + ${c.n(D)} = ${c.n(base)}`, `TVA = ${c.n(base)} × ${c.dec(q(1925, 100))} % = ${c.dec(tva)}`.replace("TVA", c.t("TVA", "VAT"))], hints: [c.t("D'abord les droits, puis la TVA sur la valeur augmentée des droits.", "First the duty, then the VAT on the value plus the duty.")] };
  },

  /** Calculs de soins : doses, dilutions, débits de perfusion. */
  "doses-soins": (r, d, c) => {
    if (d === 1) { const kg = r.int(8, 80), mk = r.pick([2, 5, 10, 15, 20]), dose = kg * mk; return { statement: c.t(`La prescription est de ${mk} mg par kg pour un patient de ${kg} kg.`, `The prescription is ${mk} mg per kg for a patient weighing ${kg} kg.`), question: c.t("Quelle dose faut-il donner, en mg ?", "What dose should be given, in mg?"), input: "number", spec: num(dose), solution: [`${kg} × ${mk} = ${dose} mg`], hints: [c.t("Dose = poids × dose par kg.", "Dose = weight × dose per kg.")] }; }
    if (d === 2) { const conc = r.pick([10, 20, 25, 50]), v = q(r.int(2, 40), 2), dose = v.mul(q(conc)); return { statement: c.t(`Une ampoule contient ${conc} mg de produit par mL. Il faut injecter ${c.dec(dose)} mg.`, `A vial holds ${conc} mg of drug per mL. ${c.dec(dose)} mg must be injected.`), question: c.t("Quel volume faut-il prélever, en mL ?", "What volume should be drawn up, in mL?"), input: "number", spec: num(v, { decimal: true, pit: [[dose.mul(q(conc)), c.t("On divise la dose par la concentration.", "Divide the dose by the concentration.")]] }), solution: [`V = ${c.dec(dose)} ÷ ${conc} = ${c.dec(v)} mL`], hints: [c.t("Volume = dose voulue ÷ concentration.", "Volume = dose wanted ÷ concentration.")] }; }
    const h = r.pick([1, 2, 4, 5, 8]), rate = r.int(5, 50), vol = (rate * h * 60) / 20;
    return { statement: c.t(`Il faut perfuser ${c.n(vol)} mL en ${h} h. Le perfuseur donne 20 gouttes par mL.`, `${c.n(vol)} mL must be infused over ${h} h. The giving set delivers 20 drops per mL.`), question: c.t("Quel débit régler, en gouttes par minute ?", "What rate should be set, in drops per minute?"), input: "number", spec: num(rate, { pit: [[q(vol * 20, h), c.t("Le débit se compte par minute : convertis les heures en minutes.", "The rate is per minute: turn the hours into minutes.")], [q(vol, h * 60), c.t("Compte les gouttes : × 20 par mL.", "Count drops: × 20 per mL.")]] }), solution: [`${c.n(vol)} × 20 = ${c.n(vol * 20)} ${c.t("gouttes", "drops")}`, `${c.n(vol * 20)} ÷ ${h * 60} min = ${rate}`], hints: [c.t("Débit = volume × gouttes par mL ÷ durée en minutes.", "Rate = volume × drops per mL ÷ time in minutes.")] };
  },
} satisfies Record<string, Gen>;
