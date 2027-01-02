/**
 * Situations, lot 1 : nombres et ensembles (voir gen-situ-kit.ts pour les règles).
 * Chaque situation est une vraie scène différente, pas le même énoncé avec d'autres nombres.
 */
import { choice, multi, num } from "./core";
import { type Case, situ, two } from "./gen-situ-kit";

// ── Bases de numération ──
const bits = (n: number, len: number) => n.toString(2).padStart(len, "0").split("").map(Number);

/** Une rangée de lampes allumées ou éteintes code un nombre en base deux. */
const lampes: Case = (r, d, c) => {
  const len = d === 1 ? 4 : d === 2 ? 6 : 7, n = r.int(2 ** (len - 1) + 1, 2 ** len - 1), b = bits(n, len), s = b.join("");
  const words = b.map((x) => (x ? c.t("allumée", "on") : c.t("éteinte", "off"))).join(", ");
  if (d < 3) return {
    statement: c.t(`Sur le tableau d'une salle de classe, ${len} lampes forment un code : ${words} (allumée = 1, éteinte = 0, la plus forte à gauche).`, `On a classroom board, ${len} lamps form a code: ${words} (on = 1, off = 0, the largest place on the left).`),
    question: c.t("Quel nombre en base dix ces lampes affichent-elles ?", "Which base ten number do the lamps show?"), input: "number",
    spec: num(n, { pit: [[b.reduce((t, x) => t + x, 0), c.t("Tu as compté les lampes allumées : chaque place vaut une puissance de 2.", "You counted the lamps that are on: each place is worth a power of 2.")]] }),
    solution: [c.t(`On lit ${s} en base deux.`, `Read ${s} in base two.`), `${b.map((x, k) => `${x} × ${2 ** (len - 1 - k)}`).join(" + ")} = ${n}`],
    hints: [c.t("De droite à gauche, les places valent 1, 2, 4, 8, 16…", "From right to left, the places are worth 1, 2, 4, 8, 16…")],
  };
  return {
    statement: c.t(`Le tableau de la classe a ${len} lampes (allumée = 1, éteinte = 0). On veut afficher le nombre ${n}.`, `The class board has ${len} lamps (on = 1, off = 0). We want it to show the number ${n}.`),
    question: c.t("Écris le code des lampes en base deux, sous la forme d'une suite de 0 et de 1.", "Write the lamp code in base two, as a row of 0s and 1s."), input: "number", spec: num(Number(s)),
    solution: [c.t(`${n} = ${b.map((x, k) => (x ? 2 ** (len - 1 - k) : 0)).filter((x) => x).join(" + ")}`, `${n} = ${b.map((x, k) => (x ? 2 ** (len - 1 - k) : 0)).filter((x) => x).join(" + ")}`), c.t(`Le code est ${s}.`, `The code is ${s}.`)],
    hints: [c.t(`Commence par la plus grande puissance de 2 qui ne dépasse pas ${n}.`, `Start with the largest power of 2 that is not more than ${n}.`)],
  };
};

/** Mangues rangées en sachets et en cageots : la base est la taille du paquet. */
const mangues: Case = (r, d, c) => {
  const b = d === 1 ? 5 : r.pick([5, 6, 8]), cr = r.int(1, b - 1), sa = r.int(0, b - 1), lo = r.int(1, b - 1), N = cr * b * b + sa * b + lo;
  const pack = c.t(`Au marché de Mokolo, une vendeuse range ses mangues par sachets de ${b}, et ${b} sachets remplissent un cageot.`, `At Mokolo market, a seller packs her mangoes in bags of ${b}, and ${b} bags fill one crate.`);
  if (d < 3) return {
    statement: `${pack} ${c.t(`Elle a ${cr} cageots, ${sa} sachets et ${lo} mangues en vrac.`, `She has ${cr} crates, ${sa} bags and ${lo} loose mangoes.`)}`,
    question: c.t("Combien de mangues a-t-elle en tout ?", "How many mangoes does she have in all?"), input: "number",
    spec: num(N, { pit: [[cr * b + sa * b + lo, c.t(`Un cageot contient ${b} × ${b} = ${b * b} mangues, pas ${b}.`, `A crate holds ${b} × ${b} = ${b * b} mangoes, not ${b}.`)]] }),
    solution: [c.t(`Un cageot = ${b} × ${b} = ${b * b} mangues.`, `One crate = ${b} × ${b} = ${b * b} mangoes.`), `${cr} × ${b * b} + ${sa} × ${b} + ${lo} = ${N}`, c.t(`C'est le nombre ${cr}${sa}${lo} écrit en base ${b}.`, `That is the number ${cr}${sa}${lo} written in base ${b}.`)],
    hints: [c.t("Compte d'abord combien de mangues tient un cageot.", "First work out how many mangoes fit in a crate.")],
  };
  return {
    statement: `${pack} ${c.t(`Elle reçoit ${N} mangues et remplit d'abord les cageots, puis les sachets.`, `She receives ${N} mangoes and fills the crates first, then the bags.`)}`,
    question: c.t("Combien de cageots pleins, de sachets pleins et de mangues en vrac ?", "How many full crates, full bags and loose mangoes?"),
    ...multi([["c", c.t("Cageots", "Crates"), num(cr)], ["s", c.t("Sachets", "Bags"), num(sa)], ["v", c.t("En vrac", "Loose"), num(lo)]]),
    solution: [`${N} = ${cr} × ${b * b} + ${sa * b + lo}`, `${sa * b + lo} = ${sa} × ${b} + ${lo}`, c.t(`En base ${b}, ${N} s'écrit ${cr}${sa}${lo}.`, `In base ${b}, ${N} is written ${cr}${sa}${lo}.`)],
    hints: [c.t(`Divise ${N} par ${b * b}, puis le reste par ${b}.`, `Divide ${N} by ${b * b}, then divide the remainder by ${b}.`)],
  };
};

/** Le compteur d'une machine qui compte dans une autre base : quel nombre vient après ? */
const compteur: Case = (r, d, c) => {
  const b = d === 1 ? 2 : d === 2 ? r.pick([5, 8]) : 2;
  if (d < 3) {
    const n = r.int(b === 2 ? 9 : 2 * b + 1, b === 2 ? 30 : b * b * b - 2), m = (n + 1).toString(b), s = n.toString(b);
    return {
      statement: c.t(`Le compteur d'une machine à coudre compte en base ${b}. Il affiche ${s}.`, `The counter of a sewing machine counts in base ${b}. It shows ${s}.`),
      question: c.t(`Qu'affiche-t-il après un point de plus (en base ${b}) ?`, `What does it show after one more stitch (in base ${b})?`), input: "number",
      spec: num(Number(m), { pit: [[Number(s) + 1, c.t(`En base ${b}, le chiffre ${b} n'existe pas : on retient 1.`, `In base ${b}, there is no digit ${b}: carry 1.`)]] }),
      solution: [c.t(`${s} (base ${b}) = ${n} en base dix.`, `${s} (base ${b}) = ${n} in base ten.`), `${n} + 1 = ${n + 1}`, c.t(`${n + 1} s'écrit ${m} en base ${b}.`, `${n + 1} is written ${m} in base ${b}.`)],
      hints: [c.t(`Quand un chiffre atteint ${b}, il repasse à 0 et on ajoute 1 à gauche.`, `When a digit reaches ${b}, it goes back to 0 and 1 is carried to the left.`)],
    };
  }
  const [x, y] = two(r, () => r.int(5, 31)), sx = x.toString(2), sy = y.toString(2), sm = (x + y).toString(2);
  return {
    statement: c.t(`Deux compteurs en base deux affichent ${sx} et ${sy}.`, `Two base two counters show ${sx} and ${sy}.`),
    question: c.t("Quelle est leur somme, écrite en base deux ?", "What is their sum, written in base two?"), input: "number", spec: num(Number(sm)),
    solution: [c.t(`${sx} = ${x} et ${sy} = ${y} en base dix.`, `${sx} = ${x} and ${sy} = ${y} in base ten.`), `${x} + ${y} = ${x + y}`, c.t(`${x + y} s'écrit ${sm} en base deux.`, `${x + y} is written ${sm} in base two.`)],
    hints: [c.t("1 + 1 = 10 en base deux : on pose 0 et on retient 1.", "1 + 1 = 10 in base two: write 0 and carry 1.")],
  };
};

/** Trois cadenas portent un code écrit dans trois bases : lequel a le plus grand nombre ? */
const cadenas: Case = (r, d, c) => {
  const bs = d === 1 ? [2, 10, 5] : d === 2 ? [2, 8, 5] : [3, 8, 6];
  let vs: number[] = [];
  do vs = bs.map(() => r.int(d === 1 ? 10 : 20, d === 1 ? 40 : 120)); while (new Set(vs).size < 3);
  const labels = vs.map((v, k) => c.t(`${v.toString(bs[k]!)} en base ${bs[k]}`, `${v.toString(bs[k]!)} in base ${bs[k]}`)), best = vs.indexOf(Math.max(...vs));
  const worst = vs.indexOf(Math.min(...vs)), mid = 3 - best - worst;
  return {
    statement: c.t(`Trois cadenas de la coopérative portent chacun un numéro : ${labels.join(" ; ")}.`, `Three padlocks at the cooperative each carry a number: ${labels.join("; ")}.`),
    question: c.t("Lequel porte le plus grand nombre ?", "Which one carries the largest number?"),
    ...choice(r, labels[best]!, [[labels[mid]!, c.t(`Il vaut ${vs[mid]} en base dix, moins que ${vs[best]}.`, `It is ${vs[mid]} in base ten, less than ${vs[best]}.`)], [labels[worst]!, c.t(`Il vaut ${vs[worst]} en base dix, le plus petit.`, `It is ${vs[worst]} in base ten, the smallest.`)]]),
    solution: vs.map((v, k) => `${labels[k]} = ${v}`),
    hints: [c.t("Écris d'abord les trois nombres en base dix.", "First write all three numbers in base ten.")],
  };
};

// ── Ensembles ──
/** Inscriptions à deux clubs : intersection, seulement l'un, aucun. */
const clubs: Case = (r, d, c) => {
  const both = r.int(2, 9), a = r.int(4, 15), b = r.int(4, 15), out = r.int(1, 8), T = a + b + both + out;
  const st = c.t(`Au lycée de Bafang, sur ${T} élèves de Seconde, ${a + both} sont au club de théâtre, ${b + both} au club de chimie et ${out} à aucun club.`, `At Bafang high school, out of ${T} Form 4 students, ${a + both} are in the drama club, ${b + both} in the chemistry club and ${out} in neither.`);
  if (d === 1) return { statement: st, question: c.t("Combien d'élèves sont dans au moins un des deux clubs ?", "How many students are in at least one of the two clubs?"), input: "number", spec: num(T - out), solution: [`${T} − ${out} = ${T - out}`], hints: [c.t("Enlève ceux qui ne sont dans aucun club.", "Take away those in neither club.")] };
  if (d === 2) return { statement: st, question: c.t("Combien sont dans les deux clubs ?", "How many are in both clubs?"), input: "number", spec: num(both, { pit: [[a + b + 2 * both, c.t("Tu as ajouté les deux clubs sans enlever ceux comptés deux fois.", "You added both clubs without removing those counted twice.")]] }), solution: [`${T} − ${out} = ${T - out}`, `${a + both} + ${b + both} − ${T - out} = ${both}`], hints: [c.t("Ceux des deux clubs sont comptés deux fois dans la somme.", "Students in both clubs are counted twice in the sum.")] };
  return { statement: st, question: c.t("Combien sont dans les deux clubs, et combien seulement au club de théâtre ?", "How many are in both clubs, and how many are in the drama club only?"), ...multi([["d", c.t("Les deux", "Both"), num(both)], ["t", c.t("Théâtre seulement", "Drama only"), num(a)]]), solution: [`${a + both} + ${b + both} − ${T - out} = ${both}`, `${a + both} − ${both} = ${a}`], hints: [c.t("Trouve d'abord l'intersection.", "Find the intersection first.")] };
};

/** Diviseurs et multiples : l'intersection de deux ensembles de nombres. */
const diviseurs: Case = (r, d, c) => {
  const [m, n] = d === 1 ? r.pick([[12, 18], [8, 12], [10, 15], [12, 20]]) : d === 2 ? r.pick([[24, 36], [18, 30], [20, 30], [16, 24]]) : r.pick([[36, 48], [30, 45], [28, 42], [40, 60]]);
  const div = (x: number) => Array.from({ length: x }, (_, k) => k + 1).filter((k) => x % k === 0), A = div(m), B = div(n), I = A.filter((x) => B.includes(x)), U = new Set([...A, ...B]);
  const st = c.t(`A est l'ensemble des diviseurs de ${m} et B celui des diviseurs de ${n}.`, `A is the set of divisors of ${m} and B is the set of divisors of ${n}.`);
  if (d < 3) return { statement: st, question: c.t("Combien d'éléments a A ∩ B ?", "How many elements does A ∩ B have?"), input: "number", spec: num(I.length, { pit: [[U.size, c.t("Ça, c'est A ∪ B : l'intersection garde les nombres communs.", "That is A ∪ B: the intersection keeps the common numbers.")]] }), solution: [`A = {${A.join(", ")}}`, `B = {${B.join(", ")}}`, `A ∩ B = {${I.join(", ")}}`], hints: [c.t("Écris les deux listes et entoure les nombres communs.", "Write both lists and circle the common numbers.")] };
  return { statement: st, question: c.t("Combien d'éléments ont A ∪ B et A ∩ B ?", "How many elements do A ∪ B and A ∩ B have?"), ...multi([["u", "A ∪ B", num(U.size)], ["i", "A ∩ B", num(I.length)]]), solution: [`n(A) = ${A.length}, n(B) = ${B.length}, n(A ∩ B) = ${I.length}`, `n(A ∪ B) = ${A.length} + ${B.length} − ${I.length} = ${U.size}`], hints: [c.t("n(A ∪ B) = n(A) + n(B) − n(A ∩ B).", "n(A ∪ B) = n(A) + n(B) − n(A ∩ B).")] };
};

/** Complémentaire : ceux qui n'ont pas une propriété, dans un groupe connu. */
const complement: Case = (r, d, c) => {
  const T = r.int(30, 60), v = r.int(8, T - 10), m = r.int(3, Math.min(v, T - v) - 1);
  if (d === 1) return { statement: c.t(`Dans un car de ${T} voyageurs entre Yaoundé et Douala, ${v} ont un bagage en soute.`, `In a coach of ${T} passengers from Yaounde to Douala, ${v} have a bag in the hold.`), question: c.t("Combien de voyageurs n'ont pas de bagage en soute ?", "How many passengers have no bag in the hold?"), input: "number", spec: num(T - v), solution: [c.t(`Le complémentaire : ${T} − ${v} = ${T - v}.`, `The complement: ${T} − ${v} = ${T - v}.`)], hints: [c.t("Le complémentaire, c'est tout le groupe moins l'ensemble.", "The complement is the whole group minus the set.")] };
  const st = c.t(`Dans un car de ${T} voyageurs, ${v} ont un bagage en soute (ensemble S) et ${v + m} ont un billet aller-retour (ensemble R). ${m + 2} ont les deux.`, `In a coach of ${T} passengers, ${v} have a bag in the hold (set S) and ${v + m} have a return ticket (set R). ${m + 2} have both.`);
  const both = m + 2, union = v + (v + m) - both;
  if (d === 2) return { statement: st, question: c.t("Combien n'ont ni bagage ni aller-retour, n((S ∪ R)′) ?", "How many have neither a bag nor a return ticket, n((S ∪ R)′)?"), input: "number", spec: num(T - union, { pit: [[T - v - (v + m), c.t("Ceux des deux ensembles ont été enlevés deux fois.", "Those in both sets were taken away twice.")]] }), solution: [`n(S ∪ R) = ${v} + ${v + m} − ${both} = ${union}`, `${T} − ${union} = ${T - union}`], hints: [c.t("Calcule d'abord n(S ∪ R).", "Work out n(S ∪ R) first.")] };
  return { statement: st, question: c.t("Combien ont un aller-retour sans bagage, n(R ∩ S′), et combien n'ont ni l'un ni l'autre ?", "How many have a return ticket but no bag, n(R ∩ S′), and how many have neither?"), ...multi([["a", "n(R ∩ S′)", num(v + m - both)], ["n", c.t("Ni l'un ni l'autre", "Neither"), num(T - union)]]), solution: [`n(R ∩ S′) = ${v + m} − ${both} = ${v + m - both}`, `n(S ∪ R) = ${union}`, `${T} − ${union} = ${T - union}`], hints: [c.t("Place d'abord l'intersection dans le diagramme.", "Put the intersection in the diagram first.")] };
};

/** Sous-ensembles : choisir des garnitures, compter les choix possibles. */
const garnitures: Case = (r, d, c) => {
  const items = c.l === "en" ? ["onion", "pepper", "avocado", "tomato", "egg", "fish"] : ["oignon", "piment", "avocat", "tomate", "œuf", "poisson"];
  const n = d === 1 ? 3 : d === 2 ? 4 : r.pick([5, 6]), list = items.slice(0, n).join(", ");
  const st = c.t(`Une vendeuse de beignets-haricots propose ${n} garnitures : ${list}. Un client prend les garnitures qu'il veut, aucune ou plusieurs.`, `A puff-puff and beans seller offers ${n} toppings: ${list}. A customer picks any toppings he wants, none or several.`);
  if (d < 3) return { statement: st, question: c.t("Combien de choix différents sont possibles (le choix « aucune » compte) ?", "How many different choices are possible (choosing none counts)?"), input: "number", spec: num(2 ** n, { pit: [[2 ** n - 1, c.t("Le choix sans garniture (l'ensemble vide) compte aussi.", "Choosing no topping (the empty set) also counts.")], [n, c.t("Ça, c'est le nombre de garnitures, pas de choix.", "That is the number of toppings, not of choices.")]] }), solution: [c.t(`Chaque garniture est prise ou non : 2 possibilités, ${n} fois.`, `Each topping is taken or not: 2 options, ${n} times.`), `2^${n} = ${2 ** n}`], hints: [c.t("Un ensemble à n éléments a 2^n sous-ensembles.", "A set with n elements has 2^n subsets.")] };
  return { statement: st, question: c.t("Combien de choix contiennent au moins une garniture, et combien en contiennent exactement une ?", "How many choices have at least one topping, and how many have exactly one?"), ...multi([["a", c.t("Au moins une", "At least one"), num(2 ** n - 1)], ["e", c.t("Exactement une", "Exactly one"), num(n)]]), solution: [`2^${n} − 1 = ${2 ** n - 1}`, c.t(`Exactement une : ${n} choix.`, `Exactly one: ${n} choices.`)], hints: [c.t("Enlève l'ensemble vide du total.", "Remove the empty set from the total.")] };
};

export const SITU_1 = {
  "situ-bases": situ("bases", [lampes, mangues, compteur, cadenas]),
  "situ-ensembles": situ("ensembles", [clubs, diviseurs, complement, garnitures]),
} as const;
