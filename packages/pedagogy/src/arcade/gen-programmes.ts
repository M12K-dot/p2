/**
 * Leçons des programmes que les autres jeux ne couvraient pas encore
 * (inventaire leçon par leçon : coverage.ts). Mêmes règles que les autres
 * générateurs : bilingues, exacts, sans connaître la classe qui les joue.
 */
import { type Gen, choice, distinct, formatQ, multi, num, pairs, point, poly, q, sort, z } from "./core";

const V2 = (x: number, y: number) => `(${z(x)} ; ${z(y)})`;
const pad3 = (x: number) => `${String(x).padStart(3, "0")}°`;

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
} satisfies Record<string, Gen>;
