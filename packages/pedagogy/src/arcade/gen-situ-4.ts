/**
 * Situations, lot 4 : analyse, probabilités, statistiques, logique et mathématiques financières
 * (voir gen-situ-kit.ts pour les règles). Chaque situation est une vraie scène différente.
 */
import { NAMES, Q, choice, formatQ, multi, num, poly, q, z } from "./core";
import type { Ctx } from "./core";
import { type Case, situ } from "./gen-situ-kit";

const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).split("").map((d) => SUPS[Number(d)]).join("");
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const C = (n: number, k: number) => (k < 0 || k > n ? 0 : fact(n) / (fact(k) * fact(n - k)));
/** Arrondi au plus proche à 10⁻⁴ (moitié vers le haut), pour un rationnel positif. */
const round4 = (x: Q) => new Q((2n * x.n * 10000n + x.d) / (2n * x.d), 10000n);
/** Complexe a + bi écrit proprement. */
const cx = (a: number, b: number) => {
  if (b === 0) return z(a);
  const im = `${Math.abs(b) === 1 ? "" : Math.abs(b)}i`;
  if (a === 0) return b < 0 ? `−${im}` : im;
  return `${z(a)} ${b < 0 ? "−" : "+"} ${im}`;
};
const sgn = (x: number) => (x < 0 ? `− ${-x}` : `+ ${x}`);
const gcd2 = (a: number, b: number): number => (b ? gcd2(b, a % b) : a);
const PAIRS = [2, 3, 4, 5, 6, 7].flatMap((a) => [2, 3, 4, 5, 6, 7].filter((b) => a % b !== 0 && b % a !== 0).map((b) => [a, b] as const));
const par0 = (x: number) => (x < 0 ? `(−${-x})` : String(x));

// ═════════════ Théorème des valeurs intermédiaires ═════════════

/** Dichotomie : encadrer √N en coupant l'intervalle en deux. */
const dicho: Case = (r, d, c) => {
  let N = 0; do N = r.int(5, 99); while (Number.isInteger(Math.sqrt(N)));
  const m = Math.floor(Math.sqrt(N)), who = r.pick(NAMES);
  const st = c.t(`Pour trouver √${N} sans touche racine, ${who} utilise la dichotomie sur f(x) = x² − ${N}, continue, qui change de signe sur [${m} ; ${m + 1}].`, `To find √${N} without a square root key, ${who} uses bisection on f(x) = x² − ${N}, which is continuous and changes sign on [${m}, ${m + 1}].`);
  if (d === 1) {
    const k = r.int(3, 8), w = q(1, 2 ** k);
    return { statement: st, question: c.t(`Après ${k} coupures en deux, quelle est la largeur de l'intervalle ?`, `After ${k} halvings, what is the width of the interval?`), input: "number", spec: num(w, { decimal: true, pit: [[q(1, 2 * k), c.t("Chaque coupure divise la largeur par 2 : c'est 1/2 puissance k.", "Each halving divides the width by 2: it is 1/2 to the power k.")]] }), solution: [c.t(`Largeur de départ : 1. Après ${k} coupures : 1 ÷ 2^${k}.`, `Starting width: 1. After ${k} halvings: 1 ÷ 2^${k}.`), `1 ÷ ${2 ** k} = ${c.dec(w)}`], hints: [c.t("Chaque étape garde la moitié de l'intervalle où f change de signe.", "Each step keeps the half of the interval where f changes sign.")] };
  }
  if (d === 2) {
    const eps = r.pick([q(1, 10), q(1, 20), q(1, 100), q(1, 1000), q(1, 50)]);
    let k = 0; while (q(1, 2 ** k).cmp(eps) >= 0) k++;
    return { statement: st, question: c.t(`Combien de coupures au minimum pour obtenir un intervalle de largeur inférieure à ${c.dec(eps)} ?`, `What is the least number of halvings that gives an interval shorter than ${c.dec(eps)}?`), input: "number", spec: num(k, { pit: [[k - 1, c.t(`Après ${k - 1} coupures, la largeur vaut 1/${2 ** (k - 1)}, pas encore assez petite.`, `After ${k - 1} halvings the width is 1/${2 ** (k - 1)}, not yet small enough.`)]] }), solution: [c.t(`On veut 1/2^k < ${c.dec(eps)}.`, `We need 1/2^k < ${c.dec(eps)}.`), `1/2^${k - 1} = ${c.dec(q(1, 2 ** (k - 1)))} ; 1/2^${k} = ${c.dec(q(1, 2 ** k))}`, c.t(`Il faut ${k} coupures.`, `${k} halvings are needed.`)], hints: [c.t("Divise 1 par 2 jusqu'à passer sous la largeur voulue.", "Keep dividing 1 by 2 until you get below the width wanted.")] };
  }
  let lo = q(m), hi = q(m + 1);
  const lines: string[] = [];
  for (let s = 0; s < 2; s++) {
    const mid = lo.add(hi).div(q(2)), v = mid.mul(mid).sub(q(N)), neg = v.sign() < 0;
    lines.push(c.t(`f(${c.dec(mid)}) = ${c.dec(v)} ${neg ? "< 0" : "> 0"}, on garde [${c.dec(neg ? mid : lo)} ; ${c.dec(neg ? hi : mid)}].`, `f(${c.dec(mid)}) = ${c.dec(v)} ${neg ? "< 0" : "> 0"}, keep [${c.dec(neg ? mid : lo)}, ${c.dec(neg ? hi : mid)}].`));
    if (neg) lo = mid; else hi = mid;
  }
  return { statement: st, question: c.t(`Fais deux coupures en deux. Donne les bornes de l'intervalle obtenu, qui contient √${N}.`, `Do two halvings. Give the ends of the interval you get, which contains √${N}.`), ...multi([["a", c.t("Borne basse", "Lower end"), num(lo, { decimal: true })], ["b", c.t("Borne haute", "Upper end"), num(hi, { decimal: true })]]), solution: lines, hints: [c.t("Calcule f au milieu : son signe dit de quel côté se trouve la racine.", "Work out f at the midpoint: its sign tells you which side the root is on.")] };
};

/** Bijection : f continue strictement croissante envoie [a ; b] sur [f(a) ; f(b)]. */
const image: Case = (r, d, c) => {
  const p = r.int(2, 5), a = r.int(-3, 0), b = r.int(1, 3), f = (x: Q) => x.pow(3).add(x.mul(q(p))), fa = f(q(a)).toNumber(), fb = f(q(b)).toNumber();
  const iv = c.t(`[${z(a)} ; ${b}]`, `[${z(a)}, ${b}]`);
  const st = c.t(`La fonction f(x) = x³ + ${p}x est continue et strictement croissante sur ℝ. On l'étudie sur ${iv}.`, `The function f(x) = x³ + ${p}x is continuous and strictly increasing on ℝ. We study it on ${iv}.`);
  if (d === 1) return { statement: st, question: c.t("f est une bijection de cet intervalle sur un intervalle [m ; M]. Donne m et M.", "f is a bijection from this interval onto an interval [m, M]. Give m and M."), ...multi([["m", "m", num(fa)], ["n", "M", num(fb)]]), solution: [`f(${z(a)}) = ${z(fa)}`, `f(${b}) = ${fb}`, c.t("f croissante : l'image est [f(a) ; f(b)].", "f is increasing: the image is [f(a), f(b)].")], hints: [c.t("Pour une fonction continue croissante, l'image d'un intervalle se lit aux bornes.", "For a continuous increasing function, the image of an interval comes from its ends.")] };
  if (d === 2) return { statement: st, question: c.t(`Pour combien d'entiers k l'équation f(x) = k a-t-elle une solution dans ${iv} ?`, `For how many whole numbers k does f(x) = k have a solution in ${iv}?`), input: "number", spec: num(fb - fa + 1, { pit: [[fb - fa, c.t("Les deux bornes f(a) et f(b) comptent aussi.", "The two ends f(a) and f(b) count as well.")]] }), solution: [`f(${z(a)}) = ${z(fa)} ; f(${b}) = ${fb}`, c.t(`Il faut ${z(fa)} ≤ k ≤ ${fb} : ${fb} − ${par0(fa)} + 1 = ${fb - fa + 1} entiers.`, `We need ${z(fa)} ≤ k ≤ ${fb}: ${fb} − ${par0(fa)} + 1 = ${fb - fa + 1} whole numbers.`)], hints: [c.t("D'après le théorème, f(x) = k a une solution dès que k est entre f(a) et f(b).", "By the theorem, f(x) = k has a solution as soon as k lies between f(a) and f(b).")] };
  const cc = q(2 * r.int(a, b - 1) + r.int(0, 1), 2), K = Math.floor(f(cc).toNumber()) + 1, c2 = cc.add(q(1, 2));
  return { statement: st, question: c.t(`L'équation f(x) = ${z(K)} a une seule solution α dans ${iv}. Donne le nombre c, multiple de 0,5, tel que c < α < c + 0,5.`, `The equation f(x) = ${z(K)} has exactly one solution α in ${iv}. Give the number c, a multiple of 0.5, such that c < α < c + 0.5.`), input: "number", spec: num(cc, { decimal: true, pit: [[c2, c.t(`f(${c.dec(c2)}) est déjà plus grand que ${z(K)} : α est avant.`, `f(${c.dec(c2)}) is already more than ${z(K)}: α comes before it.`)]] }), solution: [`f(${c.dec(cc)}) = ${c.dec(f(cc))} < ${z(K)}`, `f(${c.dec(c2)}) = ${c.dec(f(c2))} > ${z(K)}`], hints: [c.t("Calcule f de 0,5 en 0,5 et repère où l'on dépasse k.", "Work out f every 0.5 and spot where it goes past k.")] };
};

/** Bilan d'une coopérative : une fonction continue qui change de signe s'annule au moins une fois. */
const signes: Case = (r, d, c) => {
  const n = d === 3 ? 5 : 4, ts: number[] = [0];
  while (ts.length < n) ts.push(ts.at(-1)! + r.int(1, 3));
  const vs = ts.map(() => r.nz(-9, 9)), T = ts.at(-1)!;
  const rec = ts.map((t, k) => `B(${t}) = ${z(vs[k]!)}`).join(", ");
  const st = c.t(`Une coopérative de cacao d'Ebolowa suit son solde mensuel B(t), en millions de FCFA (t en mois) ; B est continue. Relevés : ${rec}.`, `A cocoa cooperative in Ebolowa follows its monthly balance B(t), in millions of FCFA (t in months); B is continuous. Records: ${rec}.`);
  const cross = (k: number) => { let s = 0; for (let i = 0; i + 1 < n; i++) if ((vs[i]! - k) * (vs[i + 1]! - k) < 0) s++; return s; };
  let K = 0; do K = r.int(-6, 6); while (vs.includes(K) || K === 0);
  const lines = (k: number) => ts.slice(1).map((t, i) => c.t(`Sur [${ts[i]} ; ${t}] : de ${z(vs[i]!)} à ${z(vs[i + 1]!)}, ${(vs[i]! - k) * (vs[i + 1]! - k) < 0 ? `${z(k)} est atteint` : "rien de garanti"}.`, `On [${ts[i]}, ${t}]: from ${z(vs[i]!)} to ${z(vs[i + 1]!)}, ${(vs[i]! - k) * (vs[i + 1]! - k) < 0 ? `${z(k)} is reached` : "nothing is guaranteed"}.`));
  const hint = c.t("Théorème des valeurs intermédiaires : si B passe d'un côté de k à l'autre sur un intervalle, B(t) = k y a une solution.", "Intermediate value theorem: if B goes from one side of k to the other on an interval, B(t) = k has a solution there.");
  if (d === 1) return { statement: st, question: c.t(`Au moins combien de fois le solde est-il nul entre t = 0 et t = ${T} ?`, `At least how many times is the balance zero between t = 0 and t = ${T}?`), input: "number", spec: num(cross(0)), solution: lines(0), hints: [hint] };
  if (d === 2) return { statement: st, question: c.t(`Au moins combien de solutions l'équation B(t) = ${z(K)} a-t-elle sur [0 ; ${T}] ?`, `At least how many solutions does B(t) = ${z(K)} have on [0, ${T}]?`), input: "number", spec: num(cross(K), { pit: [[cross(0), c.t(`Ici on compare à ${z(K)}, pas à 0.`, `Here you compare with ${z(K)}, not with 0.`)]] }), solution: lines(K), hints: [hint, c.t(`Regarde le signe de B(t) − ${par0(K)}.`, `Look at the sign of B(t) − ${par0(K)}.`)] };
  return { statement: st, question: c.t(`Au moins combien de fois le solde est-il nul sur [0 ; ${T}], et au moins combien de solutions a B(t) = ${z(K)} ?`, `At least how many times is the balance zero on [0, ${T}], and at least how many solutions does B(t) = ${z(K)} have?`), ...multi([["z", "B(t) = 0", num(cross(0))], ["k", `B(t) = ${z(K)}`, num(cross(K))]]), solution: [...lines(0), c.t(`Pour ${z(K)} : ${cross(K)} changement(s) de côté.`, `For ${z(K)}: ${cross(K)} change(s) of side.`)], hints: [hint] };
};

/** Fonction cubique : tableau de variations et nombre de solutions de f(x) = k. */
const cubique: Case = (r, d, c) => {
  const cc = r.int(-5, 5), hi = cc + 2, lo = cc - 2, fx = `x³ − 3x${cc ? ` ${sgn(cc)}` : ""}`;
  const st = c.t(`f(x) = ${fx} est continue sur ℝ, de dérivée f′(x) = 3(x − 1)(x + 1) ; f tend vers −∞ en −∞ et vers +∞ en +∞.`, `f(x) = ${fx} is continuous on ℝ, with f′(x) = 3(x − 1)(x + 1); f tends to −∞ at −∞ and to +∞ at +∞.`);
  const vari = c.t(`f croît jusqu'à f(−1) = ${z(hi)}, décroît jusqu'à f(1) = ${z(lo)}, puis croît.`, `f increases up to f(−1) = ${z(hi)}, decreases down to f(1) = ${z(lo)}, then increases.`);
  const hint = c.t("Sur chaque intervalle où f est strictement monotone, f(x) = k a au plus une solution, et exactement une si k est entre les valeurs aux bornes.", "On each interval where f is strictly monotonic, f(x) = k has at most one solution, and exactly one if k lies between the end values.");
  let K = 0;
  if (d === 1) {
    do K = r.int(lo - 6, lo + 8); while (K === lo);
    return { statement: st, question: c.t(`Combien de solutions l'équation f(x) = ${z(K)} a-t-elle dans [1 ; +∞[ ?`, `How many solutions does f(x) = ${z(K)} have in [1, +∞)?`), input: "number", spec: num(K > lo ? 1 : 0), solution: [vari, c.t(`Sur [1 ; +∞[, f croît de ${z(lo)} à +∞ : ${K > lo ? "une solution" : "aucune solution"}.`, `On [1, +∞), f increases from ${z(lo)} to +∞: ${K > lo ? "one solution" : "no solution"}.`)], hints: [hint] };
  }
  do K = r.int(lo - 5, hi + 5); while (K === lo || K === hi);
  const n = K > lo && K < hi ? 3 : 1, mid = K > lo && K < hi ? 1 : 0;
  if (d === 2) return { statement: st, question: c.t(`Combien de solutions l'équation f(x) = ${z(K)} a-t-elle dans ℝ ?`, `How many solutions does f(x) = ${z(K)} have in ℝ?`), input: "number", spec: num(n), solution: [vari, n === 3 ? c.t(`${z(lo)} < ${z(K)} < ${z(hi)} : une solution sur chaque morceau, 3 en tout.`, `${z(lo)} < ${z(K)} < ${z(hi)}: one solution on each piece, 3 in all.`) : c.t(`${z(K)} n'est pas entre ${z(lo)} et ${z(hi)} : une seule solution.`, `${z(K)} is not between ${z(lo)} and ${z(hi)}: only one solution.`)], hints: [hint] };
  return { statement: st, question: c.t(`Combien de solutions f(x) = ${z(K)} a-t-elle dans ℝ, et combien d'entre elles sont dans ]−1 ; 1[ ?`, `How many solutions does f(x) = ${z(K)} have in ℝ, and how many of them lie in (−1, 1)?`), ...multi([["n", c.t("Dans ℝ", "In ℝ"), num(n)], ["m", c.t("Dans ]−1 ; 1[", "In (−1, 1)"), num(mid)]]), solution: [vari, c.t(`Sur ]−1 ; 1[, f décroît de ${z(hi)} à ${z(lo)} : ${mid ? "une solution" : "aucune"}.`, `On (−1, 1), f decreases from ${z(hi)} to ${z(lo)}: ${mid ? "one solution" : "none"}.`), c.t(`En tout : ${n}.`, `In all: ${n}.`)], hints: [hint] };
};

// ═════════════ Espérance, variance ═════════════

/** Tombola d'une kermesse : espérance du lot, du gain, prix équitable. */
const tombola: Case = (r, d, c) => {
  const N = r.pick([50, 100, 200]), t = r.pick([100, 200, 250, 300]), P1 = 1000 * r.int(5, 20), P2 = 1000 * r.int(1, 3), n2 = r.int(2, 5), n3 = r.int(5, 15), P3 = 500;
  const tot = P1 + n2 * P2 + n3 * P3, Ep = q(tot, N), EX = Ep.sub(q(t));
  const st = c.t(`À la kermesse d'un lycée de Dschang, on vend ${N} billets de tombola à ${t} FCFA. Il y a 1 lot de ${c.n(P1)} FCFA, ${n2} lots de ${c.n(P2)} FCFA et ${n3} lots de ${P3} FCFA ; un billet gagne au plus un lot.`, `At a school fair in Dschang, ${N} raffle tickets are sold at ${t} FCFA each. There is 1 prize of ${c.n(P1)} FCFA, ${n2} prizes of ${c.n(P2)} FCFA and ${n3} prizes of ${P3} FCFA; a ticket wins at most one prize.`);
  const s1 = `(${c.n(P1)} + ${n2} × ${c.n(P2)} + ${n3} × ${P3}) ÷ ${N} = ${c.dec(Ep)}`;
  if (d === 1) return { statement: st, question: c.t("Quelle est l'espérance du lot gagné par un billet, en FCFA ?", "What is the expected value of the prize won by one ticket, in FCFA?"), input: "number", spec: num(Ep, { decimal: true, pit: [[q(P1 + P2 + P3, N), c.t("Chaque sorte de lot compte autant de fois qu'il y a de lots.", "Each kind of prize counts as many times as there are prizes.")]] }), solution: [s1], hints: [c.t("Additionne la valeur de tous les lots, puis divise par le nombre de billets.", "Add up the value of all the prizes, then divide by the number of tickets.")] };
  if (d === 2) return { statement: st, question: c.t("X est le gain net d'un billet (lot moins prix du billet). Quelle est E(X), en FCFA ?", "X is the net gain of one ticket (prize minus ticket price). What is E(X), in FCFA?"), input: "number", spec: num(EX, { decimal: true, pit: [[Ep, c.t("Il faut enlever le prix du billet.", "The ticket price must be taken away.")]] }), solution: [s1, `E(X) = ${c.dec(Ep)} − ${t} = ${c.dec(EX)}`], hints: [c.t("E(lot − prix) = E(lot) − prix.", "E(prize − price) = E(prize) − price.")] };
  return { statement: st, question: c.t("X est le gain net d'un billet. Donne P(X > 0), E(X), et le prix du billet qui rendrait le jeu équitable.", "X is the net gain of one ticket. Give P(X > 0), E(X), and the ticket price that would make the game fair."), ...multi([["p", "P(X > 0)", num(q(1 + n2 + n3, N), { decimal: true })], ["e", "E(X)", num(EX, { decimal: true })], ["f", c.t("Prix équitable (FCFA)", "Fair price (FCFA)"), num(Ep, { decimal: true })]]), solution: [c.t(`${1 + n2 + n3} billets gagnants sur ${N}.`, `${1 + n2 + n3} winning tickets out of ${N}.`), s1, `E(X) = ${c.dec(EX)}`, c.t(`Équitable si E(X) = 0 : prix = ${c.dec(Ep)}.`, `Fair when E(X) = 0: price = ${c.dec(Ep)}.`)], hints: [c.t("Un jeu est équitable quand l'espérance du gain est nulle.", "A game is fair when the expected gain is zero.")] };
};

/** Garantie d'un téléphone : gain du vendeur, prix minimal, écart type. */
const garantie: Case = (r, d, c) => {
  const k = d === 3 ? r.pick([2, 10, 20]) : r.pick([5, 10, 15, 20, 25]), R = 5000 * r.int(2, 12), pr = q(k, 100), cost = (k * R) / 100;
  const st = c.t(`Une boutique de téléphones de Douala vend une garantie d'un an. La probabilité qu'un téléphone ait besoin d'une réparation dans l'année est ${c.dec(pr)}, et une réparation coûte ${c.n(R)} FCFA à la boutique.`, `A phone shop in Douala sells a one-year warranty. The probability that a phone needs a repair during the year is ${c.dec(pr)}, and a repair costs the shop ${c.n(R)} FCFA.`);
  if (d === 2) {
    const m = 500 * r.int(1, 6);
    return { statement: st, question: c.t(`Quel prix minimal la boutique doit-elle demander pour espérer gagner ${c.n(m)} FCFA par garantie ?`, `What is the lowest price the shop must charge to expect a gain of ${c.n(m)} FCFA per warranty?`), input: "number", spec: num(m + cost, { pit: [[m + R, c.t("La réparation n'arrive qu'avec la probabilité donnée.", "The repair only happens with the given probability.")]] }), solution: [c.t(`Coût moyen d'une garantie : ${c.dec(pr)} × ${c.n(R)} = ${c.n(cost)}`, `Mean cost of a warranty: ${c.dec(pr)} × ${c.n(R)} = ${c.n(cost)}`), c.t(`Prix − ${c.n(cost)} = ${c.n(m)}, donc prix = ${c.n(m + cost)}`, `Price − ${c.n(cost)} = ${c.n(m)}, so price = ${c.n(m + cost)}`)], hints: [c.t("Le gain espéré est le prix moins le coût moyen de réparation.", "The expected gain is the price minus the mean repair cost.")] };
  }
  const p = 500 * r.int(2, 30), E = p - cost;
  const q2 = c.t(`Elle vend la garantie ${c.n(p)} FCFA ; G est son gain sur une garantie.`, `It sells the warranty for ${c.n(p)} FCFA; G is its gain on one warranty.`);
  const law = c.t(`G = ${c.n(p)} avec la probabilité ${c.dec(q(100 - k, 100))}, G = ${c.n(p - R)} avec la probabilité ${c.dec(pr)}.`, `G = ${c.n(p)} with probability ${c.dec(q(100 - k, 100))}, G = ${c.n(p - R)} with probability ${c.dec(pr)}.`);
  if (d === 1) return { statement: `${st} ${q2}`, question: c.t("Quelle est l'espérance de G, en FCFA ?", "What is the mean of G, in FCFA?"), input: "number", spec: num(E, { pit: [[p - R, c.t("La réparation n'arrive pas à chaque fois : pondère par sa probabilité.", "The repair does not happen every time: weight it by its probability.")]] }), solution: [law, `E(G) = ${c.n(p)} − ${c.dec(pr)} × ${c.n(R)} = ${c.n(E)}`], hints: [c.t("Liste les valeurs de G et leurs probabilités.", "List the values of G and their probabilities.")] };
  const s = Math.sqrt(k * (100 - k)), sd = (R * s) / 100;
  return { statement: `${st} ${q2}`, question: c.t("Donne l'espérance et l'écart type de G, en FCFA.", "Give the mean and the standard deviation of G, in FCFA."), ...multi([["e", "E(G)", num(E)], ["s", c.t("Écart type", "Standard deviation"), num(sd, { pit: [[sd * sd, c.t("Ça, c'est la variance : prends sa racine.", "That is the variance: take its square root.")]] })]]), solution: [law, `E(G) = ${c.n(E)}`, `V(G) = ${c.n(R)}² × ${c.dec(pr)} × ${c.dec(q(100 - k, 100))} = ${c.n(sd * sd)}`, `σ(G) = ${c.n(sd)}`], hints: [c.t("G ne prend que deux valeurs, distantes du coût de réparation : V = R² p(1 − p).", "G takes only two values, a repair cost apart: V = R² p(1 − p).")] };
};

/** Deux avocats pris au hasard dans un panier : loi du nombre d'avocats mûrs. */
const avocats: Case = (r, d, c) => {
  const m = r.int(2, 6), g = r.int(2, 6), n = m + g, tot = C(n, 2), p1 = q(m * g, tot), p2 = q(C(m, 2), tot), E = q(2 * m, n), V = p1.add(p2.mul(q(4))).sub(E.mul(E));
  const st = c.t(`Un panier du marché de Mfoundi contient ${m} avocats mûrs et ${g} avocats verts. Une cliente prend 2 avocats à la fois, au hasard. X est le nombre d'avocats mûrs pris.`, `A basket at Mfoundi market holds ${m} ripe and ${g} unripe avocados. A customer takes 2 avocados at once, at random. X is the number of ripe avocados taken.`);
  const pairs = c.t(`Nombre de paires possibles : C(${n}, 2) = ${tot}.`, `Number of possible pairs: C(${n}, 2) = ${tot}.`);
  if (d === 1) return { statement: st, question: c.t("Quelle est P(X = 1) ?", "What is P(X = 1)?"), input: "number", spec: num(p1, { pit: [[q(m, n), c.t("On prend deux avocats : compte les paires, un mûr et un vert.", "Two avocados are taken: count the pairs with one ripe and one unripe.")]] }), solution: [pairs, c.t(`Paires « un mûr, un vert » : ${m} × ${g} = ${m * g}.`, `Pairs with one ripe and one unripe: ${m} × ${g} = ${m * g}.`), `P(X = 1) = ${m * g}/${tot} = ${formatQ(p1)}`], hints: [c.t("Équiprobabilité : paires favorables ÷ paires possibles.", "Equally likely: favourable pairs ÷ possible pairs.")] };
  const law = `P(X = 0) = ${formatQ(q(C(g, 2), tot))}, P(X = 1) = ${formatQ(p1)}, P(X = 2) = ${formatQ(p2)}`;
  if (d === 2) return { statement: st, question: c.t("Quelle est l'espérance E(X) ?", "What is the mean E(X)?"), input: "number", spec: num(E, { pit: [[q(1), c.t("X n'est pas uniforme sur {0 ; 1 ; 2} : calcule sa loi.", "X is not uniform on {0, 1, 2}: work out its distribution.")]] }), solution: [pairs, law, `E(X) = ${formatQ(p1)} + 2 × ${formatQ(p2)} = ${formatQ(E)}`], hints: [c.t("Trouve d'abord la loi de X, puis E(X) = Σ x P(X = x).", "Find the distribution of X first, then E(X) = Σ x P(X = x).")] };
  return { statement: st, question: c.t("Donne P(X = 2), E(X) et V(X) (fractions).", "Give P(X = 2), E(X) and V(X) (fractions)."), ...multi([["p", "P(X = 2)", num(p2)], ["e", "E(X)", num(E)], ["v", "V(X)", num(V)]]), solution: [pairs, law, `E(X) = ${formatQ(E)}`, `E(X²) = ${formatQ(p1.add(p2.mul(q(4))))}`, `V(X) = E(X²) − E(X)² = ${formatQ(V)}`], hints: ["V(X) = E(X²) − [E(X)]²"] };
};

/** Buts d'une équipe de football : espérance, variance, puis prime affine. */
const buts: Case = (r, d, c) => {
  let w: number[] = [];
  do w = [r.int(1, 5), r.int(1, 5), r.int(1, 4), r.int(1, 3)]; while (w.reduce((s, x) => s + x, 0) !== 10);
  const E = q(w.reduce((s, x, i) => s + i * x, 0), 10), E2 = q(w.reduce((s, x, i) => s + i * i * x, 0), 10), V = E2.sub(E.mul(E));
  const law = w.map((x, i) => `P(X = ${i}) = ${c.dec(q(x, 10))}`).join(", ");
  const st = c.t(`Le nombre X de buts marqués par une équipe de football de Garoua en un match suit la loi : ${law}.`, `The number X of goals a Garoua football team scores in a match has this distribution: ${law}.`);
  const sE = `E(X) = ${w.map((x, i) => `${i} × ${c.dec(q(x, 10))}`).join(" + ")} = ${c.dec(E)}`;
  if (d === 1) return { statement: st, question: c.t("Quelle est l'espérance de X ?", "What is the mean of X?"), input: "number", spec: num(E, { decimal: true, pit: [[q(3, 2), c.t("Les valeurs 0, 1, 2, 3 n'ont pas la même probabilité.", "The values 0, 1, 2, 3 do not have the same probability.")]] }), solution: [sE], hints: [c.t("Multiplie chaque valeur par sa probabilité, puis additionne.", "Multiply each value by its probability, then add.")] };
  if (d === 2) return { statement: st, question: c.t("Quelle est la variance de X ?", "What is the variance of X?"), input: "number", spec: num(V, { decimal: true, pit: [[E2, c.t("C'est E(X²) : il faut encore enlever E(X)².", "That is E(X²): you still have to take away E(X)².")]] }), solution: [sE, `E(X²) = ${c.dec(E2)}`, `V(X) = ${c.dec(E2)} − ${c.dec(E)}² = ${c.dec(V)}`], hints: ["V(X) = E(X²) − [E(X)]²"] };
  const a = r.pick([2, 5, 10]), b = r.pick([5, 10, 20]);
  return { statement: `${st} ${c.t(`Chaque joueur reçoit une prime Y = ${a}X + ${b} (en milliers de FCFA) par match.`, `Each player gets a bonus Y = ${a}X + ${b} (in thousands of FCFA) per match.`)}`, question: c.t("Donne E(Y) et V(Y).", "Give E(Y) and V(Y)."), ...multi([["e", "E(Y)", num(E.mul(q(a)).add(q(b)), { decimal: true })], ["v", "V(Y)", num(V.mul(q(a * a)), { decimal: true, pit: [[V.mul(q(a)), c.t("V(aX + b) = a² V(X) : le coefficient est au carré.", "V(aX + b) = a² V(X): the coefficient is squared.")]] })]]), solution: [sE, `V(X) = ${c.dec(V)}`, `E(Y) = ${a} × ${c.dec(E)} + ${b} = ${c.dec(E.mul(q(a)).add(q(b)))}`, `V(Y) = ${a}² × ${c.dec(V)} = ${c.dec(V.mul(q(a * a)))}`], hints: [c.t("E(aX + b) = aE(X) + b et V(aX + b) = a²V(X).", "E(aX + b) = aE(X) + b and V(aX + b) = a²V(X).")] };
};

// ═════════════ Loi de Poisson ═════════════

/** e^(−λ) arrondi à 10⁻⁴, pour les λ des énoncés. */
const EXP: Record<string, number> = { "1/2": 6065, "1": 3679, "3/2": 2231, "2": 1353, "5/2": 821, "3": 498, "7/2": 302, "4": 183, "9/2": 111, "5": 67, "6": 25 };
const eTab = (L: Q) => q(EXP[L.toString()]!, 10000);
const LAMS = Object.keys(EXP).map((s) => { const [a, b] = s.split("/"); return q(Number(a), Number(b ?? 1)); });
const LAM5 = LAMS.filter((x) => x.cmp(q(5)) <= 0);
/** P(X = k) et P(X ≤ k) calculés avec la valeur donnée de e^(−λ). */
const pk = (L: Q, k: number) => eTab(L).mul(L.pow(k)).div(q(fact(k)));
const pLe = (L: Q, k: number) => { let s = q(0); for (let j = 0; j <= k; j++) s = s.add(pk(L, j)); return s; };
const take = (L: Q, c: Ctx) => c.t(`On prend e^(−${c.dec(L)}) ≈ ${c.dec(eTab(L))}.`, `Take e^(−${c.dec(L)}) ≈ ${c.dec(eTab(L))}.`);
const dp4 = (c: Ctx) => c.t("arrondie à 4 décimales", "to 4 decimal places");

/** Standard téléphonique : appels par minute. */
const appels: Case = (r, d, c) => {
  if (d < 3) {
    const L = r.pick(LAM5), st = c.t(`Le standard d'une compagnie de téléphone de Yaoundé reçoit en moyenne ${c.dec(L)} appels par minute ; le nombre X d'appels en une minute suit une loi de Poisson. ${take(L, c)}`, `The switchboard of a telephone company in Yaounde receives on average ${c.dec(L)} calls per minute; the number X of calls in one minute follows a Poisson distribution. ${take(L, c)}`);
    if (d === 1) { const k = r.int(1, 3), v = round4(pk(L, k)); return { statement: st, question: c.t(`Calcule P(X = ${k}), ${dp4(c)}.`, `Work out P(X = ${k}), ${dp4(c)}.`), input: "number", spec: num(v, { decimal: true }), solution: [`P(X = ${k}) = e^(−λ) λ${sup(k)}/${k}!`, `${c.dec(eTab(L))} × ${c.dec(L.pow(k))} ÷ ${fact(k)} ≈ ${c.dec(v)}`], hints: ["P(X = k) = e^(−λ) λᵏ / k!"] }; }
    const atLeast = r.pick([true, false]), v = round4(atLeast ? q(1).sub(pLe(L, 1)) : pLe(L, 2));
    return { statement: st, question: atLeast ? c.t(`Calcule la probabilité d'au moins 2 appels en une minute, ${dp4(c)}.`, `Work out the probability of at least 2 calls in one minute, ${dp4(c)}.`) : c.t(`Calcule la probabilité d'au plus 2 appels en une minute, ${dp4(c)}.`, `Work out the probability of at most 2 calls in one minute, ${dp4(c)}.`), input: "number", spec: num(v, { decimal: true }), solution: atLeast ? ["P(X ≥ 2) = 1 − P(X = 0) − P(X = 1)", `1 − ${c.dec(eTab(L))} × (1 + ${c.dec(L)}) ≈ ${c.dec(v)}`] : ["P(X ≤ 2) = P(X = 0) + P(X = 1) + P(X = 2)", `${c.dec(eTab(L))} × (1 + ${c.dec(L)} + ${c.dec(L.pow(2))}/2) ≈ ${c.dec(v)}`], hints: [c.t("« Au moins » : passe par l'événement contraire.", "\"At least\": use the complementary event.")] };
  }
  const L = r.pick([q(1, 2), q(1), q(3, 2), q(2)]), t = r.pick([2, 3]), M = L.mul(q(t)), v = round4(pk(M, 1));
  return { statement: c.t(`Le standard d'une compagnie de téléphone de Yaoundé reçoit en moyenne ${c.dec(L)} appels par minute, selon une loi de Poisson. On observe une période de ${t} minutes. ${take(M, c)}`, `The switchboard of a telephone company in Yaounde receives on average ${c.dec(L)} calls per minute, following a Poisson distribution. We watch a period of ${t} minutes. ${take(M, c)}`), question: c.t(`Donne le paramètre de la loi sur ${t} minutes, puis la probabilité d'exactement 1 appel pendant ces ${t} minutes, ${dp4(c)}.`, `Give the parameter for ${t} minutes, then the probability of exactly 1 call in those ${t} minutes, ${dp4(c)}.`), ...multi([["l", "λ", num(M, { decimal: true, pit: [[L, c.t("Sur une période plus longue, la moyenne est multipliée.", "Over a longer period the mean is multiplied.")]] })], ["p", "P", num(v, { decimal: true })]]), solution: [`λ = ${t} × ${c.dec(L)} = ${c.dec(M)}`, `P(Y = 1) = ${c.dec(eTab(M))} × ${c.dec(M)} ≈ ${c.dec(v)}`], hints: [c.t("Le paramètre est proportionnel à la durée.", "The parameter is proportional to the length of time.")] };
};

/** Ampoules défectueuses : approximation d'une loi binomiale. */
const ampoules: Case = (r, d, c) => {
  const L = r.pick(LAM5), n = r.pick([100, 200, 250, 500, 1000]), p = L.div(q(n));
  const st = c.t(`Une usine d'Édéa fabrique des ampoules ; chacune est défectueuse avec la probabilité ${c.dec(p)}, indépendamment. Un carton contient ${n} ampoules ; X est le nombre d'ampoules défectueuses du carton.`, `A factory in Édéa makes light bulbs; each one is faulty with probability ${c.dec(p)}, independently. A box holds ${n} bulbs; X is the number of faulty bulbs in the box.`);
  const sL = `λ = np = ${n} × ${c.dec(p)} = ${c.dec(L)}`;
  if (d === 1) return { statement: st, question: c.t("X suit une loi binomiale, que l'on approche par une loi de Poisson. Quel est son paramètre λ ?", "X is binomial and is approximated by a Poisson distribution. What is its parameter λ?"), input: "number", spec: num(L, { decimal: true }), solution: [sL], hints: [c.t("n grand et p petit : λ = np.", "Large n and small p: λ = np.")] };
  const v1 = round4(pLe(L, 1)), v2 = round4(pk(L, 2));
  if (d === 2) return { statement: `${st} ${take(L, c)}`, question: c.t(`Avec l'approximation de Poisson, calcule P(X ≤ 1), ${dp4(c)}.`, `Using the Poisson approximation, work out P(X ≤ 1), ${dp4(c)}.`), input: "number", spec: num(v1, { decimal: true, pit: [[eTab(L), c.t("C'est P(X = 0) : ajoute P(X = 1).", "That is P(X = 0): add P(X = 1).")]] }), solution: [sL, `P(X ≤ 1) = e^(−λ)(1 + λ) = ${c.dec(eTab(L))} × ${c.dec(L.add(q(1)))} ≈ ${c.dec(v1)}`], hints: [c.t("Calcule d'abord λ = np.", "Work out λ = np first.")] };
  const vb = L.mul(q(1).sub(p));
  return { statement: `${st} ${take(L, c)}`, question: c.t(`Donne la variance exacte de X (loi binomiale), puis P(X = 2) avec l'approximation de Poisson, ${dp4(c)}.`, `Give the exact variance of X (binomial), then P(X = 2) using the Poisson approximation, ${dp4(c)}.`), ...multi([["v", c.t("Variance binomiale", "Binomial variance"), num(vb, { decimal: true, pit: [[L, c.t("Ça, c'est la variance de la loi de Poisson ; la binomiale vaut np(1 − p).", "That is the Poisson variance; the binomial one is np(1 − p).")]] })], ["p", "P(X = 2)", num(v2, { decimal: true })]]), solution: [`np(1 − p) = ${c.dec(L)} × ${c.dec(q(1).sub(p))} = ${c.dec(vb)}`, sL, `P(X = 2) ≈ ${c.dec(eTab(L))} × ${c.dec(L.pow(2))} ÷ 2 ≈ ${c.dec(v2)}`], hints: [c.t("Variance binomiale : np(1 − p), proche de λ quand p est petit.", "Binomial variance: np(1 − p), close to λ when p is small.")] };
};

/** Retrouver λ à partir d'une relation entre deux probabilités. */
const accidents: Case = (r, d, c) => {
  const [m, k] = d === 1 ? [1, r.int(0, 5)] : d === 2 ? [r.int(2, 4), r.int(0, 4)] : r.pick([[1, 3], [2, 1], [4, 0], [3, 2], [1, 8], [4, 3], [8, 1], [5, 4], [6, 5], [12, 2], [9, 3], [2, 7]] as const);
  const L = m * (k + 1), rel = m === 1 ? `P(X = ${k + 1}) = P(X = ${k})` : `P(X = ${k + 1}) = ${m} × P(X = ${k})`;
  const st = c.t(`Sur un tronçon de la route Douala–Yaoundé, le nombre X d'accidents par mois suit une loi de Poisson de paramètre λ. Les relevés donnent ${rel}.`, `On a stretch of the Douala–Yaounde road, the number X of accidents per month follows a Poisson distribution with parameter λ. Records give ${rel}.`);
  const sol = [`P(X = ${k + 1}) ÷ P(X = ${k}) = λ/${k + 1}`, `λ/${k + 1} = ${m}`, `λ = ${L}`];
  const hint = c.t("Fais le quotient des deux probabilités : presque tout se simplifie.", "Divide one probability by the other: almost everything cancels.");
  const pit = k > 0 ? [[m * k, c.t(`Le quotient vaut λ/${k + 1}, pas λ/${k}.`, `The quotient is λ/${k + 1}, not λ/${k}.`)] as const] : [];
  if (d < 3) return { statement: st, question: c.t("Quelle est la valeur de λ ?", "What is the value of λ?"), input: "number", spec: num(L, { pit }), solution: sol, hints: [hint] };
  return { statement: st, question: c.t("Donne λ et l'écart type de X.", "Give λ and the standard deviation of X."), ...multi([["l", "λ", num(L, { pit })], ["s", c.t("Écart type", "Standard deviation"), num(Math.sqrt(L), { pit: [[L, c.t("La variance vaut λ ; l'écart type est sa racine.", "The variance is λ; the standard deviation is its square root.")]] })]]), solution: [...sol, `σ = √${L} = ${Math.sqrt(L)}`], hints: [hint, c.t("Pour une loi de Poisson, V(X) = λ.", "For a Poisson distribution, V(X) = λ.")] };
};

/** Pannes de deux machines indépendantes : somme de lois de Poisson. */
const pannes: Case = (r, d, c) => {
  let a = 0, b = 0;
  do { a = r.int(1, 6); b = r.int(1, 6); } while (d === 3 && a + b > 10 && a + b !== 12);
  const A = q(a, 2), B = q(b, 2), L = A.add(B);
  const st = c.t(`Dans une boulangerie de Bafoussam, le pétrin tombe en panne en moyenne ${c.dec(A)} fois par semaine et le four ${c.dec(B)} fois par semaine, indépendamment ; chaque nombre de pannes suit une loi de Poisson.`, `In a bakery in Bafoussam, the kneading machine breaks down on average ${c.dec(A)} times a week and the oven ${c.dec(B)} times a week, independently; each number of breakdowns follows a Poisson distribution.`);
  const sL = `λ = ${c.dec(A)} + ${c.dec(B)} = ${c.dec(L)}`;
  if (d === 1) return { statement: st, question: c.t("Quel est le paramètre de la loi du nombre total de pannes en une semaine ?", "What is the parameter of the total number of breakdowns in a week?"), input: "number", spec: num(L, { decimal: true, pit: [[A.mul(B), c.t("Pour des lois de Poisson indépendantes, les paramètres s'additionnent.", "For independent Poisson variables, the parameters add.")]] }), solution: [sL], hints: [c.t("Somme de lois de Poisson indépendantes : on additionne les λ.", "Sum of independent Poisson variables: add the λs.")] };
  if (d === 2) { const w = r.int(2, 6), M = L.mul(q(w)); return { statement: st, question: c.t(`Quel est le paramètre de la loi du nombre total de pannes sur ${w} semaines ?`, `What is the parameter of the total number of breakdowns over ${w} weeks?`), input: "number", spec: num(M, { decimal: true, pit: [[L, c.t("C'est pour une seule semaine.", "That is for one week only.")]] }), solution: [sL, `${w} × ${c.dec(L)} = ${c.dec(M)}`], hints: [c.t("Additionne les deux machines, puis multiplie par le nombre de semaines.", "Add the two machines, then multiply by the number of weeks.")] }; }
  const v = round4(q(1).sub(pLe(L, 1)));
  return { statement: `${st} ${take(L, c)}`, question: c.t(`Donne le paramètre λ du total hebdomadaire, puis la probabilité d'au moins 2 pannes dans la semaine, ${dp4(c)}.`, `Give the parameter λ of the weekly total, then the probability of at least 2 breakdowns in the week, ${dp4(c)}.`), ...multi([["l", "λ", num(L, { decimal: true })], ["p", "P(T ≥ 2)", num(v, { decimal: true })]]), solution: [sL, `P(T ≥ 2) = 1 − e^(−λ)(1 + λ) = 1 − ${c.dec(eTab(L))} × ${c.dec(L.add(q(1)))} ≈ ${c.dec(v)}`], hints: [c.t("« Au moins 2 » : enlève P(T = 0) et P(T = 1).", "\"At least 2\": take away P(T = 0) and P(T = 1).")] };
};

// ═════════════ Échantillonnage, intervalles de confiance, tests ═════════════

const Z95 = q(196, 100);

/** Sondage sur l'éclairage solaire : proportion, intervalle, taille d'échantillon. */
const sondage: Case = (r, d, c) => {
  if (d === 3) {
    const P = r.int(1, 9), e = r.int(2, 5), E = q(e, 100), num0 = 38416 * P * (10 - P), den = 100 * e * e, n = Math.ceil(num0 / den);
    return { statement: c.t(`Un sondage test à Bamenda a montré qu'une proportion ${c.dec(q(P, 10))} des ménages utilisent des lampes solaires.`, `A pilot survey in Bamenda found that a proportion ${c.dec(q(P, 10))} of households use solar lamps.`), question: c.t(`Combien de ménages faut-il interroger au minimum pour que la marge d'erreur ${c.dec(Z95)} × √(p(1 − p)/n) soit au plus ${c.dec(E)} ?`, `How many households must be asked, at least, for the margin of error ${c.dec(Z95)} × √(p(1 − p)/n) to be at most ${c.dec(E)}?`), input: "number", spec: num(n, { pit: [[Math.ceil((P * (10 - P) * 100) / (e * e)), c.t(`N'oublie pas le facteur ${c.dec(Z95)}², qui vaut ${c.dec(Z95.mul(Z95))}.`, `Do not forget the factor ${c.dec(Z95)}², which is ${c.dec(Z95.mul(Z95))}.`)]] }), solution: [`n ≥ ${c.dec(Z95)}² × ${c.dec(q(P, 10))} × ${c.dec(q(10 - P, 10))} ÷ ${c.dec(E)}²`, `n ≥ ${c.dec(q(num0, den))}`, `n = ${n}`], hints: [c.t("Isole n dans l'inégalité, puis arrondis à l'entier supérieur.", "Solve the inequality for n, then round up to the next whole number.")] };
  }
  const [P, n] = r.pick([[1, 100], [1, 400], [1, 900], [2, 100], [2, 400], [2, 625], [2, 1600], [5, 100], [5, 400], [5, 900], [5, 2500], [8, 400], [8, 625], [9, 900], [9, 1600], [1, 2500]] as const);
  const k = (P * n) / 10, ph = q(P, 10), rt = P === 5 ? q(1, 2) : P === 2 || P === 8 ? q(2, 5) : q(3, 10), se = rt.div(q(Math.sqrt(n)));
  const st = c.t(`Dans un sondage auprès de ${n} ménages de Bamenda, ${k} disent utiliser des lampes solaires.`, `In a survey of ${n} households in Bamenda, ${k} say they use solar lamps.`);
  const s1 = [`p̂ = ${k}/${n} = ${c.dec(ph)}`, `√(${c.dec(ph)} × ${c.dec(q(1).sub(ph))} / ${n}) = ${c.dec(rt)}/${Math.sqrt(n)} = ${c.dec(se)}`];
  if (d === 1) return { statement: st, question: c.t("Quelle est l'erreur type estimée de la proportion, √(p̂(1 − p̂)/n) ?", "What is the estimated standard error of the proportion, √(p̂(1 − p̂)/n)?"), input: "number", spec: num(se, { decimal: true, pit: [[ph.mul(q(1).sub(ph)).div(q(n)), c.t("Il faut prendre la racine carrée.", "You must take the square root.")]] }), solution: s1, hints: [c.t("Calcule d'abord la proportion de l'échantillon p̂.", "First work out the sample proportion p̂.")] };
  const w = Z95.mul(se);
  return { statement: st, question: c.t(`Donne l'intervalle de confiance à 95 % de la proportion (z = ${c.dec(Z95)}) : borne basse, puis borne haute.`, `Give the 95% confidence interval for the proportion (z = ${c.dec(Z95)}): lower end, then upper end.`), ...multi([["l", c.t("Borne basse", "Lower end"), num(ph.sub(w), { decimal: true })], ["h", c.t("Borne haute", "Upper end"), num(ph.add(w), { decimal: true })]]), solution: [...s1, `${c.dec(Z95)} × ${c.dec(se)} = ${c.dec(w)}`, `[${c.dec(ph.sub(w))} ; ${c.dec(ph.add(w))}]`], hints: ["p̂ ± z √(p̂(1 − p̂)/n)"] };
};

const LEVELS = [[90, q(1645, 1000)], [95, q(196, 100)], [99, q(2576, 1000)]] as const;

/** Sacs de riz : marge d'erreur à différents niveaux, puis retrouver n. */
const riz: Case = (r, d, c) => {
  const [lvl, zz] = r.pick(LEVELS), k = r.pick([4, 5, 8, 10, 20, 25]), n = k * k, s = r.int(5, 40), mean = r.int(4970, 5030), lv = c.t(`${lvl} %`, `${lvl}%`);
  const base = c.t(`Les masses des sacs de riz remplis par une machine d'une rizerie de Douala ont un écart type σ = ${s} g.`, `The masses of the rice bags filled by a machine at a Douala rice mill have standard deviation σ = ${s} g.`), mg = zz.mul(q(s, k));
  if (d === 3) {
    const W = mg.mul(q(2));
    return { statement: base, question: c.t(`Un intervalle de confiance à ${lv} de la moyenne (z = ${c.dec(zz)}), calculé avec ce σ, a une largeur de ${c.dec(W)} g. Quelle était la taille de l'échantillon ?`, `A ${lv} confidence interval for the mean (z = ${c.dec(zz)}), worked out with this σ, is ${c.dec(W)} g wide. What was the sample size?`), input: "number", spec: num(n, { pit: [[k, c.t("Tu as trouvé √n : élève au carré.", "You found √n: square it.")], [n * 4, c.t("La largeur vaut deux fois la marge d'erreur.", "The width is twice the margin of error.")]] }), solution: [c.t(`Largeur = 2 × ${c.dec(zz)} × ${s}/√n`, `Width = 2 × ${c.dec(zz)} × ${s}/√n`), `√n = 2 × ${c.dec(zz)} × ${s} ÷ ${c.dec(W)} = ${k}`, `n = ${n}`], hints: [c.t("La largeur de l'intervalle est 2zσ/√n.", "The width of the interval is 2zσ/√n.")] };
  }
  const st = `${base} ${c.t(`Un échantillon de ${n} sacs a une masse moyenne de ${c.n(mean)} g.`, `A sample of ${n} bags has mean mass ${c.n(mean)} g.`)}`, s1 = `${c.dec(zz)} × ${s}/√${n} = ${c.dec(zz)} × ${s}/${k} = ${c.dec(mg)}`;
  if (d === 1) return { statement: st, question: c.t(`Quelle est la marge d'erreur z × σ/√n au niveau ${lv} (z = ${c.dec(zz)}) ?`, `What is the margin of error z × σ/√n at the ${lv} level (z = ${c.dec(zz)})?`), input: "number", spec: num(mg, { decimal: true, pit: [[zz.mul(q(s, n)), c.t("On divise par √n, pas par n.", "Divide by √n, not by n.")]] }), solution: [s1], hints: [c.t("√n est un entier ici.", "√n is a whole number here.")] };
  return { statement: st, question: c.t(`Donne l'intervalle de confiance à ${lv} de la masse moyenne (z = ${c.dec(zz)}) : borne basse, puis borne haute.`, `Give the ${lv} confidence interval for the mean mass (z = ${c.dec(zz)}): lower end, then upper end.`), ...multi([["l", c.t("Borne basse", "Lower end"), num(q(mean).sub(mg), { decimal: true })], ["h", c.t("Borne haute", "Upper end"), num(q(mean).add(mg), { decimal: true })]]), solution: [s1, `[${c.n(mean)} − ${c.dec(mg)} ; ${c.n(mean)} + ${c.dec(mg)}]`], hints: ["x̄ ± z σ/√n"] };
};

/** Test unilatéral sur des bouteilles de jus. */
const jus: Case = (r, d, c) => {
  const mu = r.pick([330, 500, 750, 1000]), s = r.int(4, 20), k = r.pick([4, 5, 8, 10]), n = k * k, zs = q(-r.int(-5, 30), 10), se = q(s, k), xbar = q(mu).add(zs.mul(se)), crit = q(-1645, 1000), rej = zs.cmp(crit) < 0;
  const st = c.t(`Une usine de jus de Mbalmayo annonce des bouteilles de μ = ${c.n(mu)} mL en moyenne, avec σ = ${s} mL. Un inspecteur soupçonne qu'il y a moins de jus : il teste H₀ : μ = ${c.n(mu)} contre H₁ : μ < ${c.n(mu)} au seuil de 5 % (valeur critique −1,645). Un échantillon de ${n} bouteilles a une moyenne de ${c.dec(xbar)} mL.`, `A juice factory in Mbalmayo states that its bottles hold μ = ${c.n(mu)} mL on average, with σ = ${s} mL. An inspector suspects less juice: the test is H₀: μ = ${c.n(mu)} against H₁: μ < ${c.n(mu)} at the 5% level (critical value −1.645). A sample of ${n} bottles has mean ${c.dec(xbar)} mL.`);
  const sz = `z = (${c.dec(xbar)} − ${c.n(mu)}) ÷ (${s}/${k}) = ${c.dec(zs)}`;
  if (d === 1) return { statement: st, question: c.t("Quelle est la statistique de test z = (x̄ − μ)/(σ/√n) ?", "What is the test statistic z = (x̄ − μ)/(σ/√n)?"), input: "number", spec: num(zs, { decimal: true, pit: [[zs.neg(), c.t("Attention au signe : x̄ − μ, dans cet ordre.", "Watch the sign: x̄ − μ, in that order.")]] }), solution: [`σ/√n = ${s}/${k} = ${c.dec(se)}`, sz], hints: [c.t("Divise l'écart x̄ − μ par l'erreur type σ/√n.", "Divide the gap x̄ − μ by the standard error σ/√n.")] };
  if (d === 2) {
    const L = [c.t("On rejette H₀ : il y a bien moins de jus", "Reject H₀: there is evidence of less juice"), c.t("On ne rejette pas H₀ : pas de preuve qu'il y ait moins de jus", "Do not reject H₀: no evidence of less juice"), c.t("On rejette H₀ : il y a plus de jus", "Reject H₀: there is evidence of more juice")] as const;
    return { statement: st, question: c.t("Quelle est la conclusion du test ?", "What does the test conclude?"), ...choice(r, rej ? L[0] : L[1], [[rej ? L[1] : L[0], c.t("Compare z à la valeur critique −1,645.", "Compare z with the critical value −1.645.")], [L[2], c.t("H₁ parle de moins de jus, pas de plus.", "H₁ is about less juice, not more.")]]), solution: [sz, rej ? c.t(`${c.dec(zs)} < −1,645 : on rejette H₀.`, `${c.dec(zs)} < −1.645: reject H₀.`) : c.t(`${c.dec(zs)} ≥ −1,645 : on ne rejette pas H₀.`, `${c.dec(zs)} ≥ −1.645: do not reject H₀.`)], hints: [c.t("Test unilatéral à gauche : on rejette si z est sous la valeur critique.", "One-tailed test on the left: reject when z is below the critical value.")] };
  }
  const cv = q(mu).add(crit.mul(se));
  return { statement: st, question: c.t("Donne la moyenne critique (on rejette H₀ si x̄ est en dessous), puis la statistique z.", "Give the critical mean (H₀ is rejected when x̄ is below it), then the statistic z."), ...multi([["c", c.t("Moyenne critique (mL)", "Critical mean (mL)"), num(cv, { decimal: true, pit: [[q(mu).sub(crit.mul(se)), c.t("La région de rejet est à gauche : μ moins 1,645 σ/√n.", "The rejection region is on the left: μ minus 1.645 σ/√n.")]] })], ["z", "z", num(zs, { decimal: true })]]), solution: [c.t(`Moyenne critique : ${c.n(mu)} − 1,645 × ${c.dec(se)} = ${c.dec(cv)}`, `Critical mean: ${c.n(mu)} − 1.645 × ${c.dec(se)} = ${c.dec(cv)}`), sz], hints: [c.t("Résous (x̄ − μ)/(σ/√n) = −1,645.", "Solve (x̄ − μ)/(σ/√n) = −1.645.")] };
};

/** Mangues de Foumbot : estimations sans biais de la moyenne et de la variance. */
const mangues: Case = (r, d, c) => {
  const n = r.pick([5, 6, 9, 11]), M = r.int(150, 250);
  let ds: number[] = [];
  do { ds = Array.from({ length: n - 1 }, () => r.int(-8, 8)); ds.push(-ds.reduce((a, b) => a + b, 0)); } while (Math.abs(ds.at(-1)!) > 12 || ds.every((x) => x === 0));
  const xs = ds.map((x) => M + x), Sx = xs.reduce((a, b) => a + b, 0), Sx2 = xs.reduce((a, b) => a + b * b, 0), mean = q(Sx, n), dev = q(Sx2).sub(q(Sx * Sx, n)), s2 = dev.div(q(n - 1)), b2 = dev.div(q(n));
  const st = c.t(`On a pesé ${n} mangues d'une ferme de Foumbot : Σx = ${c.n(Sx)} g et Σx² = ${c.n(Sx2)} g².`, `${n} mangoes from a farm in Foumbot were weighed: Σx = ${c.n(Sx)} g and Σx² = ${c.n(Sx2)} g².`);
  const sm = `x̄ = ${c.n(Sx)} ÷ ${n} = ${c.dec(mean)}`, sv = `Σx² − (Σx)²/n = ${c.n(Sx2)} − ${c.n(Sx)}²/${n} = ${c.dec(dev)}`;
  if (d === 1) return { statement: st, question: c.t("Quelle est la moyenne de l'échantillon, en g ?", "What is the sample mean, in g?"), input: "number", spec: num(mean, { decimal: true }), solution: [sm], hints: ["x̄ = Σx / n"] };
  if (d === 2) return { statement: st, question: c.t("Quelle est l'estimation sans biais de la variance de la population, s² ?", "What is the unbiased estimate s² of the population variance?"), input: "number", spec: num(s2, { decimal: true, pit: [[b2, c.t("Pour une estimation sans biais, on divise par n − 1, pas par n.", "For an unbiased estimate, divide by n − 1, not by n.")]] }), solution: [sm, sv, `s² = ${c.dec(dev)} ÷ ${n - 1} = ${formatQ(s2)}`], hints: ["s² = [Σx² − (Σx)²/n] / (n − 1)"] };
  return { statement: st, question: c.t("Donne la moyenne x̄, la variance de l'échantillon (division par n) et l'estimation sans biais s² (division par n − 1).", "Give the mean x̄, the sample variance (dividing by n) and the unbiased estimate s² (dividing by n − 1)."), ...multi([["m", "x̄", num(mean, { decimal: true })], ["b", c.t("Variance (÷ n)", "Variance (÷ n)"), num(b2, { decimal: true })], ["s", "s²", num(s2, { decimal: true })]]), solution: [sm, sv, `${c.dec(dev)} ÷ ${n} = ${formatQ(b2)}`, `s² = ${c.dec(dev)} ÷ ${n - 1} = ${formatQ(s2)}`], hints: [c.t("s² = n/(n − 1) × la variance de l'échantillon.", "s² = n/(n − 1) × the sample variance.")] };
};

// ═════════════ Sommes de séries finies ═════════════

const S1 = (n: number) => (n * (n + 1)) / 2, S2 = (n: number) => (n * (n + 1) * (2 * n + 1)) / 6, S3 = (n: number) => S1(n) ** 2;

/** Pyramide de boîtes de lait : Σk². */
const pyramide: Case = (r, d, c) => {
  const n = r.int(4, 15), st = c.t("Dans une boutique de Kumba, des boîtes de lait sont empilées en pyramide à base carrée : 1 boîte en haut, puis 4, puis 9… ; la couche k contient k² boîtes.", "In a shop in Kumba, tins of milk are stacked in a square pyramid: 1 tin on top, then 4, then 9, and so on; layer k holds k² tins.");
  const f = "Σk² = n(n + 1)(2n + 1)/6";
  if (d === 1) return { statement: st, question: c.t(`Combien de boîtes contient une pyramide de ${n} couches ?`, `How many tins are there in a pyramid of ${n} layers?`), input: "number", spec: num(S2(n), { pit: [[n * n, c.t("Ça, c'est seulement la dernière couche.", "That is only the bottom layer.")], [S1(n), c.t("Chaque couche a k² boîtes, pas k.", "Each layer has k² tins, not k.")]] }), solution: [f, `${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${S2(n)}`], hints: [c.t("Utilise la formule de la somme des carrés.", "Use the formula for the sum of squares.")] };
  if (d === 2) return { statement: st, question: c.t(`Une pyramide complète contient ${c.n(S2(n))} boîtes. Combien a-t-elle de couches ?`, `A full pyramid holds ${c.n(S2(n))} tins. How many layers does it have?`), input: "number", spec: num(n), solution: [f, `${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${S2(n)}`, c.t(`Il y a ${n} couches.`, `There are ${n} layers.`)], hints: [c.t("Essaie des valeurs de n dans la formule, ou ajoute les carrés un par un.", "Try values of n in the formula, or add the squares one by one.")] };
  const m = r.int(2, n - 2);
  return { statement: st, question: c.t(`La pyramide a ${n} couches ; on vend les ${m} couches du haut. Combien y avait-il de boîtes, et combien en reste-t-il ?`, `The pyramid has ${n} layers; the top ${m} layers are sold. How many tins were there, and how many are left?`), ...multi([["t", c.t("Au départ", "At first"), num(S2(n))], ["r", c.t("Restantes", "Left"), num(S2(n) - S2(m), { pit: [[S2(n - m), c.t(`Les couches restantes sont celles du bas : de k = ${m + 1} à ${n}.`, `The layers left are the bottom ones: from k = ${m + 1} to ${n}.`)]] })]]), solution: [`Σ(k = 1 → ${n}) k² = ${S2(n)}`, `Σ(k = 1 → ${m}) k² = ${S2(m)}`, `${S2(n)} − ${S2(m)} = ${S2(n) - S2(m)}`], hints: [c.t("Somme de m + 1 à n = somme de 1 à n moins somme de 1 à m.", "Sum from m + 1 to n = sum from 1 to n minus sum from 1 to m.")] };
};

/** Une grenouille saute de 1/(k(k + 1)) m : méthode des différences. */
const grenouille: Case = (r, d, c) => {
  if (d < 3) {
    const st = c.t("Une grenouille saute le long d'une ligne : son k-ième saut mesure 1/(k(k + 1)) m. On utilise 1/(k(k + 1)) = 1/k − 1/(k + 1).", "A frog jumps along a line: its k-th jump is 1/(k(k + 1)) m long. Use 1/(k(k + 1)) = 1/k − 1/(k + 1).");
    if (d === 1) { const n = r.int(3, 40), S = q(n, n + 1); return { statement: st, question: c.t(`Quelle distance a-t-elle parcourue après ${n} sauts, en m (fraction) ?`, `How far has it gone after ${n} jumps, in m (as a fraction)?`), input: "number", spec: num(S, { pit: [[q(1, n * (n + 1)), c.t("Ça, c'est seulement le dernier saut.", "That is only the last jump.")]] }), solution: [c.t("Les termes s'éliminent deux à deux :", "The terms cancel in pairs:"), `(1 − 1/2) + (1/2 − 1/3) + … + (1/${n} − 1/${n + 1}) = 1 − 1/${n + 1}`, `= ${formatQ(S)}`], hints: [c.t("Écris les premiers termes : que reste-t-il ?", "Write out the first few terms: what is left?")] }; }
    const rr = r.pick([q(9, 10), q(19, 20), q(49, 50), q(99, 100), q(199, 200), q(999, 1000), q(24, 25), q(39, 40)]), lim = rr.div(q(1).sub(rr)), n = Number(lim.n / lim.d) + 1;
    return { statement: st, question: c.t(`Après combien de sauts au minimum a-t-elle parcouru plus de ${c.dec(rr)} m ?`, `After how many jumps, at least, has it gone more than ${c.dec(rr)} m?`), input: "number", spec: num(n, { pit: [[n - 1, c.t(`Après ${n - 1} sauts, la distance vaut exactement ${formatQ(q(n - 1, n))} : pas encore plus.`, `After ${n - 1} jumps the distance is exactly ${formatQ(q(n - 1, n))}: not more yet.`)]] }), solution: [c.t("Après n sauts : 1 − 1/(n + 1) = n/(n + 1).", "After n jumps: 1 − 1/(n + 1) = n/(n + 1)."), `n/(n + 1) > ${c.dec(rr)} ⇔ n > ${formatQ(lim)}`, `n = ${n}`], hints: [c.t("Trouve d'abord la distance après n sauts.", "First find the distance after n jumps.")] };
  }
  const n = r.int(3, 30), S = q(3, 2).sub(q(1, n + 1)).sub(q(1, n + 2));
  return { statement: c.t("Une grenouille saute le long d'une ligne : son k-ième saut mesure 2/(k(k + 2)) m. On utilise 2/(k(k + 2)) = 1/k − 1/(k + 2).", "A frog jumps along a line: its k-th jump is 2/(k(k + 2)) m long. Use 2/(k(k + 2)) = 1/k − 1/(k + 2)."), question: c.t(`Donne la distance parcourue après ${n} sauts (fraction), puis la limite de cette distance quand le nombre de sauts grandit.`, `Give the distance gone after ${n} jumps (as a fraction), then the limit of this distance as the number of jumps grows.`), ...multi([["s", c.t(`Après ${n} sauts`, `After ${n} jumps`), num(S)], ["l", c.t("Limite", "Limit"), num(q(3, 2), { pit: [[1, c.t("Deux termes restent au début : 1 et 1/2.", "Two terms are left at the start: 1 and 1/2.")]] })]]), solution: [c.t("Les termes s'éliminent de deux en deux ; il reste :", "The terms cancel two places apart; what is left is:"), `1 + 1/2 − 1/${n + 1} − 1/${n + 2} = ${formatQ(S)}`, c.t("Quand n grandit, la distance tend vers 3/2.", "As n grows, the distance tends to 3/2.")], hints: [c.t("Écris les termes k = 1, 2, 3, 4 : lesquels ne s'éliminent pas ?", "Write the terms for k = 1, 2, 3, 4: which ones do not cancel?")] };
};

/** Blocs cubiques d'un artisan de Foumban : Σk³ = (Σk)². */
const blocs: Case = (r, d, c) => {
  const st = c.t("Un artisan de Foumban fabrique des blocs : le bloc k est un cube plein de côté k, fait de k³ petits cubes.", "A craftsman in Foumban makes blocks: block k is a solid cube of side k, made of k³ small cubes.");
  const f = "Σk³ = [n(n + 1)/2]²";
  if (d === 1) { const n = r.int(3, 15); return { statement: st, question: c.t(`Combien de petits cubes faut-il pour les blocs 1 à ${n} ?`, `How many small cubes are needed for blocks 1 to ${n}?`), input: "number", spec: num(S3(n), { pit: [[S1(n), c.t("Chaque bloc a k³ cubes, pas k.", "Each block has k³ cubes, not k.")], [n ** 3, c.t("Ça, c'est seulement le dernier bloc.", "That is only the last block.")]] }), solution: [f, `(${n} × ${n + 1} ÷ 2)² = ${S1(n)}² = ${c.n(S3(n))}`], hints: [c.t("La somme des cubes est le carré de la somme des entiers.", "The sum of the cubes is the square of the sum of the whole numbers.")] }; }
  if (d === 2) { const n = r.int(6, 15), m = r.int(2, n - 2); return { statement: st, question: c.t(`Combien de petits cubes faut-il pour les blocs ${m} à ${n} seulement ?`, `How many small cubes are needed for blocks ${m} to ${n} only?`), input: "number", spec: num(S3(n) - S3(m - 1), { pit: [[S3(n) - S3(m), c.t(`Le bloc ${m} fait partie de la commande.`, `Block ${m} is part of the order.`)]] }), solution: [`Σ(k = 1 → ${n}) k³ = ${c.n(S3(n))}`, `Σ(k = 1 → ${m - 1}) k³ = ${c.n(S3(m - 1))}`, `${c.n(S3(n))} − ${c.n(S3(m - 1))} = ${c.n(S3(n) - S3(m - 1))}`], hints: [c.t(`Enlève les blocs 1 à ${m - 1} du total.`, `Take blocks 1 to ${m - 1} away from the total.`)] }; }
  const n = r.int(3, 16);
  return { statement: st, question: c.t(`Pour une série de blocs 1 à n, il a utilisé ${c.n(S3(n))} petits cubes. Combien de blocs, et quelle est la somme de leurs côtés ?`, `For a set of blocks 1 to n, ${c.n(S3(n))} small cubes were used. How many blocks, and what is the sum of their sides?`), ...multi([["n", c.t("Nombre de blocs", "Number of blocks"), num(n)], ["s", c.t("Somme des côtés", "Sum of the sides"), num(S1(n), { pit: [[S3(n), c.t("La somme des côtés est Σk, dont le carré donne les cubes.", "The sum of the sides is Σk, whose square gives the cubes.")]] })]]), solution: [f, `√${c.n(S3(n))} = ${S1(n)} = Σk`, `n(n + 1)/2 = ${S1(n)} ⇔ n = ${n}`], hints: [c.t("Prends d'abord la racine carrée du nombre de cubes.", "Take the square root of the number of cubes first.")] };
};

/** Épargne hebdomadaire croissante : Σ(ak + b). */
const epargne: Case = (r, d, c) => {
  const a = r.pick([50, 100, 150, 200]), b = r.pick([100, 200, 250, 500]), who = r.pick(NAMES), T = (n: number) => a * S1(n) + b * n;
  const st = c.t(`${who} épargne chaque semaine : la semaine k, ${a} × k + ${b} FCFA.`, `${who} saves money every week: in week k, ${a} × k + ${b} FCFA.`), f = "Σ(ak + b) = a × n(n + 1)/2 + bn";
  if (d === 1) { const n = r.int(4, 20); return { statement: st, question: c.t(`Combien a été épargné en tout après ${n} semaines, en FCFA ?`, `How much has been saved in all after ${n} weeks, in FCFA?`), input: "number", spec: num(T(n), { pit: [[a * S1(n) + b, c.t(`Les ${b} FCFA reviennent chaque semaine : ${n} fois.`, `The ${b} FCFA come back every week: ${n} times.`)], [a * n + b, c.t("Ça, c'est la dernière semaine seulement.", "That is the last week only.")]] }), solution: [f, `${a} × ${S1(n)} + ${b} × ${n} = ${c.n(T(n))}`], hints: [c.t("Sépare la somme : a × Σk + Σb.", "Split the sum: a × Σk + Σb.")] }; }
  if (d === 2) { const n = r.int(5, 25); return { statement: st, question: c.t(`Au bout de combien de semaines le total épargné atteint-il ${c.n(T(n))} FCFA ?`, `After how many weeks does the total saved reach ${c.n(T(n))} FCFA?`), input: "number", spec: num(n), solution: [f, `${a} × n(n + 1)/2 + ${b}n = ${c.n(T(n))}`, `n = ${n}`], hints: [c.t("Écris le total après n semaines, puis résous l'équation du second degré.", "Write the total after n weeks, then solve the quadratic equation.")] }; }
  const n = r.int(3, 20), cc = (a * (n + 1)) / 2 + b, other = r.pick(NAMES.filter((x) => x !== who));
  return { statement: `${st} ${c.t(`La même semaine, ${other} commence à épargner ${c.n(cc)} FCFA chaque semaine.`, `In the same week, ${other} starts saving ${c.n(cc)} FCFA every week.`)}`, question: c.t("Après combien de semaines les deux totaux sont-ils égaux, et quel est ce total ?", "After how many weeks are the two totals equal, and what is that total?"), ...multi([["n", c.t("Semaines", "Weeks"), num(n)], ["t", c.t("Total (FCFA)", "Total (FCFA)"), num(T(n))]]), solution: [`${a} × n(n + 1)/2 + ${b}n = ${cc}n`, `${a}(n + 1)/2 = ${cc - b}`, `n = ${n}`, `${cc} × ${n} = ${c.n(T(n))}`], hints: [c.t("Égale les deux totaux, puis divise par n.", "Set the two totals equal, then divide by n.")] };
};

// ═════════════ Équations dans ℂ, racines n-ièmes ═════════════

/** Équation à coefficients réels : somme et produit des racines conjuguées. */
const viete: Case = (r, d, c) => {
  const a = r.int(-5, 5), b = r.int(1, 6), be = -2 * a, ga = a * a + b * b;
  const eq = `z²${be ? ` ${be < 0 ? "−" : "+"} ${Math.abs(be)}z` : ""} + ${ga} = 0`;
  if (d === 2) return { statement: c.t(`Une équation z² + βz + γ = 0, à coefficients réels β et γ, a pour racine ${cx(a, b)}.`, `A quadratic equation z² + βz + γ = 0, with real coefficients β and γ, has the root ${cx(a, b)}.`), question: c.t("Donne β et γ.", "Give β and γ."), ...multi([["b", "β", num(be, { pit: [[2 * a, c.t("La somme des racines vaut −β.", "The sum of the roots is −β.")]] })], ["g", "γ", num(ga, { pit: [[a * a - b * b, c.t("(a + bi)(a − bi) = a² + b².", "(a + bi)(a − bi) = a² + b².")]] })]]), solution: [c.t(`Coefficients réels : l'autre racine est le conjugué ${cx(a, -b)}.`, `Real coefficients: the other root is the conjugate ${cx(a, -b)}.`), `z₁ + z₂ = ${z(2 * a)} = −β ; z₁z₂ = ${ga} = γ`, `β = ${z(be)}, γ = ${ga}`], hints: [c.t("Si les coefficients sont réels, les racines non réelles sont conjuguées.", "With real coefficients, non-real roots come in conjugate pairs.")] };
  const st = c.t(`L'équation ${eq} a des coefficients réels et deux racines complexes z₁ et z₂.`, `The equation ${eq} has real coefficients and two complex roots z₁ and z₂.`);
  const sp = [`z₁ + z₂ = −(${z(be)}) = ${z(2 * a)}`.replace("−(0)", "0"), `z₁z₂ = ${ga}`];
  if (d === 1) return { statement: st, question: c.t("Sans résoudre, donne z₁ + z₂ et z₁z₂.", "Without solving it, give z₁ + z₂ and z₁z₂."), ...multi([["s", "z₁ + z₂", num(2 * a, { pit: [[be, c.t("La somme vaut −b/a : attention au signe.", "The sum is −b/a: watch the sign.")]] })], ["p", "z₁z₂", num(ga)]]), solution: sp, hints: [c.t("Pour az² + bz + c = 0 : somme −b/a, produit c/a.", "For az² + bz + c = 0: sum −b/a, product c/a.")] };
  return { statement: st, question: c.t("Donne z₁ + z₂, z₁z₂ et z₁² + z₂².", "Give z₁ + z₂, z₁z₂ and z₁² + z₂²."), ...multi([["s", "z₁ + z₂", num(2 * a)], ["p", "z₁z₂", num(ga)], ["q", "z₁² + z₂²", num(4 * a * a - 2 * ga, { pit: [[4 * a * a, c.t("z₁² + z₂² = (z₁ + z₂)² − 2z₁z₂.", "z₁² + z₂² = (z₁ + z₂)² − 2z₁z₂.")]] })]]), solution: [...sp, `z₁² + z₂² = (z₁ + z₂)² − 2z₁z₂ = ${4 * a * a} − ${2 * ga} = ${z(4 * a * a - 2 * ga)}`], hints: [c.t("Développe (z₁ + z₂)².", "Expand (z₁ + z₂)².")] };
};

/** Équation à coefficients complexes, construite à partir de ses racines. */
const coefsComplexes: Case = (r, d, c) => {
  let u = [0, 0], v = [0, 0], S = [0, 0], P = [0, 0];
  for (;;) {
    u = [r.int(-4, 4), r.int(-4, 4)]; v = [r.int(-4, 4), r.int(-4, 4)];
    S = [u[0]! + v[0]!, u[1]! + v[1]!]; P = [u[0]! * v[0]! - u[1]! * v[1]!, u[0]! * v[1]! + u[1]! * v[0]!];
    if (u[0] !== v[0] && S[1] !== 0 && P[1] !== 0) break;
  }
  const [u0, u1] = u as [number, number], [v0, v1] = v as [number, number], dr = u0 - v0, di = u1 - v1, D = [dr * dr - di * di, 2 * dr * di] as const;
  const st = c.t(`L'équation z² − (${cx(S[0]!, S[1]!)})z + (${cx(P[0]!, P[1]!)}) = 0 a des coefficients complexes.`, `The equation z² − (${cx(S[0]!, S[1]!)})z + (${cx(P[0]!, P[1]!)}) = 0 has complex coefficients.`);
  if (d === 1) return { statement: st, question: c.t(`Une racine est z₁ = ${cx(u0, u1)}. Donne l'autre racine z₂ : partie réelle, partie imaginaire.`, `One root is z₁ = ${cx(u0, u1)}. Give the other root z₂: real part, imaginary part.`), ...multi([["x", c.t("Partie réelle", "Real part"), num(v0)], ["y", c.t("Partie imaginaire", "Imaginary part"), num(v1)]]), solution: [c.t(`z₁ + z₂ = ${cx(S[0]!, S[1]!)}`, `z₁ + z₂ = ${cx(S[0]!, S[1]!)}`), `z₂ = ${cx(S[0]!, S[1]!)} − (${cx(u0, u1)}) = ${cx(v0, v1)}`], hints: [c.t("La somme des racines de z² − Sz + P = 0 vaut S.", "The roots of z² − Sz + P = 0 add up to S.")] };
  if (d === 2) return { statement: st, question: c.t("Calcule le discriminant Δ = b² − 4ac : partie réelle, partie imaginaire.", "Work out the discriminant Δ = b² − 4ac: real part, imaginary part."), ...multi([["x", c.t("Partie réelle", "Real part"), num(D[0])], ["y", c.t("Partie imaginaire", "Imaginary part"), num(D[1])]]), solution: [`(${cx(S[0]!, S[1]!)})² = ${cx(S[0]! ** 2 - S[1]! ** 2, 2 * S[0]! * S[1]!)}`, `4 × (${cx(P[0]!, P[1]!)}) = ${cx(4 * P[0]!, 4 * P[1]!)}`, `Δ = ${cx(D[0], D[1])}`], hints: [c.t("Ici b = −S et c = P : Δ = S² − 4P.", "Here b = −S and c = P: Δ = S² − 4P.")] };
  const [g0, g1] = u0 > v0 ? [u0, u1] : [v0, v1];
  return { statement: st, question: c.t("Résous-la : donne la racine de plus grande partie réelle (partie réelle, partie imaginaire).", "Solve it: give the root with the larger real part (real part, imaginary part)."), ...multi([["x", c.t("Partie réelle", "Real part"), num(g0)], ["y", c.t("Partie imaginaire", "Imaginary part"), num(g1)]]), solution: [`Δ = ${cx(D[0], D[1])} = (${cx(dr, di)})²`, `z = [${cx(S[0]!, S[1]!)} ± (${cx(dr, di)})] ÷ 2`, `z₁ = ${cx(u0, u1)} ; z₂ = ${cx(v0, v1)}`], hints: [c.t("Cherche δ = x + iy avec δ² = Δ, puis z = (S ± δ)/2.", "Find δ = x + iy with δ² = Δ, then z = (S ± δ)/2.")] };
};

/** Les racines n-ièmes forment un polygone régulier. */
const polygone: Case = (r, d, c) => {
  const n = r.pick([3, 4, 5, 6, 8, 9, 10, 12]), m = r.int(1, n <= 6 ? 3 : 2), A = m ** n, w = r.int(0, 3), th = 90 * w;
  const at = A === 1 ? "" : c.n(A), rhs = [c.n(A), `${at}i`, `−${c.n(A)}`, `−${at}i`][w]!;
  const st = c.t(`Les solutions de z${sup(n)} = ${rhs} sont les sommets d'un polygone régulier centré en l'origine.`, `The solutions of z${sup(n)} = ${rhs} are the vertices of a regular polygon centred at the origin.`);
  const args = Array.from({ length: n }, (_, k) => th + 360 * k), up = args.filter((x) => x > 0 && x < 180 * n).length;
  const hint = c.t(`Écris ${rhs} sous la forme r e^(iθ) : les racines ont pour module r^(1/n) et pour arguments (θ + 360k)/n.`, `Write ${rhs} as r e^(iθ): the roots have modulus r^(1/n) and arguments (θ + 360k)/n.`);
  if (d === 1) return { statement: st, question: c.t("Quel angle, en degrés, sépare deux sommets consécutifs vus depuis l'origine ?", "What angle, in degrees, separates two consecutive vertices seen from the origin?"), input: "number", spec: num(q(360, n), { decimal: true, pit: [[q(180, n), c.t("Un tour complet fait 360°, pas 180°.", "A full turn is 360°, not 180°.")]] }), solution: [c.t(`${n} solutions régulièrement réparties sur un cercle.`, `${n} solutions evenly spread on a circle.`), `360 ÷ ${n} = ${c.dec(q(360, n))}`], hints: [hint] };
  if (d === 2) return { statement: st, question: c.t("Quel est le plus petit argument d'une solution, en degrés, dans [0 ; 360[ ?", "What is the smallest argument of a solution, in degrees, in [0, 360)?"), input: "number", spec: num(q(th, n), { decimal: true, pit: [[th, c.t(`Divise l'argument de ${rhs} par ${n}.`, `Divide the argument of ${rhs} by ${n}.`)]] }), solution: [c.t(`arg(${rhs}) = ${th}°`, `arg(${rhs}) = ${th}°`), `${th} ÷ ${n} = ${c.dec(q(th, n))}`], hints: [hint] };
  return { statement: st, question: c.t("Donne le module des solutions, puis le nombre de solutions de partie imaginaire strictement positive.", "Give the modulus of the solutions, then the number of solutions with a strictly positive imaginary part."), ...multi([["m", c.t("Module", "Modulus"), num(m, { pit: [[A, c.t(`C'est |z|${sup(n)} : prends la racine ${n}-ième.`, `That is |z|${sup(n)}: take the ${n}th root.`)]] })], ["k", c.t("Partie imaginaire > 0", "Imaginary part > 0"), num(up)]]), solution: [`|z|${sup(n)} = ${c.n(A)} ⇒ |z| = ${m}`, c.t(`Arguments : ${args.map((x) => c.dec(q(x, n))).join(", ")} (degrés)`, `Arguments: ${args.map((x) => c.dec(q(x, n))).join(", ")} (degrees)`), c.t(`Strictement entre 0° et 180° : ${up}.`, `Strictly between 0° and 180°: ${up}.`)], hints: [hint] };
};

/** Racines carrées d'un complexe par la méthode algébrique. */
const racineCarree: Case = (r, d, c) => {
  const x = r.int(1, 6), y = r.nz(-6, 6), a = x * x - y * y, b = 2 * x * y, w = cx(a, b);
  const st = c.t(`On cherche les complexes w = x + iy (x, y réels) tels que w² = ${w}.`, `We look for the complex numbers w = x + iy (x, y real) such that w² = ${w}.`);
  const sys = [`x² − y² = ${z(a)}`, `2xy = ${z(b)}`, `x² + y² = |${w}| = ${x * x + y * y}`];
  if (d === 1) return { statement: st, question: c.t(`Quel est le module de ${w} ?`, `What is the modulus of ${w}?`), input: "number", spec: num(x * x + y * y, { pit: [[a * a + b * b, c.t("C'est le carré du module : prends la racine.", "That is the square of the modulus: take the square root.")]] }), solution: [`|${w}| = √(${par0(a)}² + ${par0(b)}²) = √${a * a + b * b} = ${x * x + y * y}`], hints: ["|a + bi| = √(a² + b²)"] };
  if (d === 2) return { statement: st, question: c.t("Donne la solution w de partie réelle positive : x, puis y.", "Give the solution w with positive real part: x, then y."), ...multi([["x", "x", num(x)], ["y", "y", num(y, { pit: [[-y, c.t("2xy doit avoir le signe de la partie imaginaire.", "2xy must have the sign of the imaginary part.")]] })]]), solution: [...sys, `x² = ${x * x}, y² = ${y * y}`, `w = ${cx(x, y)}`], hints: [c.t("Identifie parties réelles et imaginaires de (x + iy)², et utilise le module.", "Match the real and imaginary parts of (x + iy)², and use the modulus.")] };
  return { statement: st, question: c.t("Avec |w|² = |w²| et Re(w²) = x² − y², donne x² + y², puis la solution de partie réelle positive (x, puis y).", "Using |w|² = |w²| and Re(w²) = x² − y², give x² + y², then the solution with positive real part (x, then y)."), ...multi([["s", "x² + y²", num(x * x + y * y)], ["x", "x", num(x)], ["y", "y", num(y)]]), solution: [...sys, c.t(`En ajoutant : 2x² = ${2 * x * x}, x = ${x} ; puis y = ${z(b)} ÷ ${2 * x} = ${z(y)}`, `Adding: 2x² = ${2 * x * x}, x = ${x}; then y = ${z(b)} ÷ ${2 * x} = ${z(y)}`)], hints: [c.t("Ajoute et soustrais les équations x² − y² = a et x² + y² = |w²|.", "Add and subtract the equations x² − y² = a and x² + y² = |w²|.")] };
};

// ═════════════ Logique, relations ═════════════

type F = (p: boolean, q: boolean, s: boolean) => boolean;
const F2: [string, F][] = [["P ⇒ Q", (p, q) => !p || q], ["P ⇔ Q", (p, q) => p === q], ["¬(P ∧ Q)", (p, q) => !(p && q)], ["P ∧ ¬Q", (p, q) => p && !q], ["(P ∨ Q) ⇒ P", (p, q) => !(p || q) || p], ["¬P ⇒ Q", (p, q) => p || q], ["¬P ∨ ¬Q", (p, q) => !p || !q], ["(P ⇒ Q) ∧ Q", (p, q) => (!p || q) && q]];
const F3: [string, F][] = [["(P ∧ Q) ⇒ R", (p, q, s) => !(p && q) || s], ["P ∨ (Q ∧ R)", (p, q, s) => p || (q && s)], ["(P ⇒ Q) ∧ (Q ⇒ R)", (p, q, s) => (!p || q) && (!q || s)], ["(P ∨ Q) ∧ ¬R", (p, q, s) => (p || q) && !s], ["P ⇒ (Q ∨ R)", (p, q, s) => !p || q || s], ["(P ⇔ Q) ∨ R", (p, q, s) => p === q || s], ["¬P ∧ (Q ⇒ R)", (p, q, s) => !p && (!q || s)], ["(P ⇒ R) ∨ (Q ⇒ R)", (p, q, s) => !p || !q || s], ["P ⇒ (Q ⇒ R)", (p, q, s) => !p || !q || s], ["(P ∧ ¬Q) ∨ R", (p, q, s) => (p && !q) || s]];
const rows = (v: number) => Array.from({ length: 2 ** v }, (_, i) => [(i & 4) > 0, (i & 2) > 0, (i & 1) > 0] as const).map(([a, b, e]) => (v === 2 ? [b, e, false] : [a, b, e]) as [boolean, boolean, boolean]);

/** Table de vérité : sur combien de lignes une proposition est-elle vraie ? */
const tableVerite: Case = (r, d, c) => {
  const vars = d === 1 ? 2 : 3, list = d === 1 ? F2 : F3, R = rows(vars), cnt = (f: F) => R.filter((x) => f(...x)).length;
  const names = vars === 2 ? "P, Q" : "P, Q, R";
  const intro = (f: string) => c.t(`On dresse la table de vérité de la proposition ${f} : chaque ligne donne à ${names} la valeur vrai ou faux.`, `We draw the truth table of the compound statement ${f}: each row gives ${names} the value true or false.`);
  const lineOf = (f: F) => c.t(`${R.length} lignes, dont ${cnt(f)} où elle est vraie.`, `${R.length} rows, ${cnt(f)} of them true.`);
  const hint = c.t("A ⇒ B n'est fausse que si A est vraie et B fausse.", "A ⇒ B is false only when A is true and B is false.");
  if (d < 3) { const [s, f] = r.pick(list); return { statement: intro(s), question: c.t(`Sur combien de lignes ${s} est-elle vraie ?`, `In how many rows is ${s} true?`), input: "number", spec: num(cnt(f), { pit: [[R.length - cnt(f), c.t("Ça, ce sont les lignes où elle est fausse.", "Those are the rows where it is false.")]] }), solution: [lineOf(f)], hints: [hint, c.t(`Il y a ${R.length} lignes en tout.`, `There are ${R.length} rows in all.`)] }; }
  const [[s, f], [s2, g]] = r.shuffle(list).slice(0, 2) as [[string, F], [string, F]], same = R.filter((x) => f(...x) === g(...x)).length;
  return { statement: `${intro(s)} ${c.t(`On compare avec G = ${s2}.`, `We compare it with G = ${s2}.`)}`, question: c.t(`Sur combien de lignes ${s} est-elle vraie, et sur combien de lignes ${s} et G ont-elles la même valeur ?`, `In how many rows is ${s} true, and in how many rows do ${s} and G take the same value?`), ...multi([["v", c.t("Vraie", "True"), num(cnt(f))], ["s", c.t("Même valeur", "Same value"), num(same)]]), solution: [lineOf(f), c.t(`G est vraie sur ${cnt(g)} lignes ; même valeur sur ${same} lignes.`, `G is true in ${cnt(g)} rows; same value in ${same} rows.`), same === 8 ? c.t("Elles sont équivalentes.", "They are equivalent.") : c.t("Elles ne sont pas équivalentes.", "They are not equivalent.")], hints: [hint, c.t("Deux propositions sont équivalentes si elles ont la même valeur sur toutes les lignes.", "Two statements are equivalent when they agree in every row.")] };
};

/** Prédicats sur {1, …, N} : pour combien de x la proposition est-elle vraie ? */
const predicats: Case = (r, d, c) => {
  const N = r.int(10, 30), kind = r.int(0, 2), m = r.int(3, 5), k = r.int(3, N - 3), less = r.pick([true, false]);
  const P = kind === 0 ? (x: number) => x % 2 === 0 : kind === 1 ? (x: number) => x % 2 === 1 : (x: number) => x % m === 0;
  const Qf = less ? (x: number) => x < k : (x: number) => x > k;
  const pt = [c.t("x est pair", "x is even"), c.t("x est impair", "x is odd"), c.t(`x est un multiple de ${m}`, `x is a multiple of ${m}`)][kind]!, qt = less ? `x < ${k}` : `x > ${k}`;
  const E = Array.from({ length: N }, (_, i) => i + 1), count = (f: (x: number) => boolean) => E.filter(f).length;
  const st = c.t(`Sur E = {1 ; 2 ; … ; ${N}}, P(x) est « ${pt} » et Q(x) est « ${qt} ».`, `On E = {1, 2, …, ${N}}, P(x) is "${pt}" and Q(x) is "${qt}".`);
  const sets = c.t(`P vraie pour ${count(P)} valeurs, Q vraie pour ${count(Qf)} valeurs.`, `P is true for ${count(P)} values, Q is true for ${count(Qf)} values.`);
  if (d === 1) { const v = count((x) => P(x) && Qf(x)); return { statement: st, question: c.t("Pour combien de x de E la proposition P(x) ∧ Q(x) est-elle vraie ?", "For how many x in E is P(x) ∧ Q(x) true?"), input: "number", spec: num(v, { pit: [[count((x) => P(x) || Qf(x)), c.t("∧ veut dire « et » : les deux à la fois.", "∧ means \"and\": both at once.")]] }), solution: [sets, c.t(`Les deux à la fois : ${v}.`, `Both at once: ${v}.`)], hints: [c.t("Liste les x qui vérifient P, puis garde ceux qui vérifient aussi Q.", "List the x that satisfy P, then keep those that also satisfy Q.")] }; }
  if (d === 2) { const v = count((x) => !P(x) || Qf(x)); return { statement: st, question: c.t("Pour combien de x de E la proposition P(x) ⇒ Q(x) est-elle vraie ?", "For how many x in E is P(x) ⇒ Q(x) true?"), input: "number", spec: num(v, { pit: [[count((x) => P(x) && Qf(x)), c.t("Une implication est aussi vraie quand P(x) est fausse.", "An implication is also true when P(x) is false.")]] }), solution: [sets, c.t(`P(x) ⇒ Q(x) n'est fausse que si P(x) est vraie et Q(x) fausse : ${N - v} cas.`, `P(x) ⇒ Q(x) is false only when P(x) is true and Q(x) false: ${N - v} cases.`), `${N} − ${N - v} = ${v}`], hints: [c.t("Compte plutôt les x qui rendent l'implication fausse.", "Count instead the x that make the implication false.")] }; }
  const a = count((x) => !(P(x) || Qf(x))), b = count((x) => P(x) === Qf(x));
  return { statement: st, question: c.t("Pour combien de x de E sont vraies ¬(P(x) ∨ Q(x)), puis P(x) ⇔ Q(x) ?", "For how many x in E are ¬(P(x) ∨ Q(x)), then P(x) ⇔ Q(x), true?"), ...multi([["a", "¬(P ∨ Q)", num(a)], ["b", "P ⇔ Q", num(b)]]), solution: [sets, c.t(`¬(P ∨ Q) = ¬P ∧ ¬Q : ${a} valeurs.`, `¬(P ∨ Q) = ¬P ∧ ¬Q: ${a} values.`), c.t(`P ⇔ Q : P et Q toutes deux vraies ou toutes deux fausses, ${b} valeurs.`, `P ⇔ Q: P and Q both true or both false, ${b} values.`)], hints: [c.t("Loi de De Morgan : ¬(P ∨ Q) équivaut à ¬P ∧ ¬Q.", "De Morgan's law: ¬(P ∨ Q) is equivalent to ¬P ∧ ¬Q.")] };
};

/** Relation d'équivalence « même reste » : des équipes dans une classe. */
const equipes: Case = (r, d, c) => {
  const N = r.int(15, 40), m = r.int(3, 7), sizes = Array.from({ length: m }, (_, j) => Array.from({ length: N }, (_, i) => i + 1).filter((x) => x % m === j).length);
  const st = c.t(`Les ${N} élèves d'une classe de Terminale de Maroua sont numérotés de 1 à ${N}. Deux élèves sont dans la même équipe quand la différence de leurs numéros est un multiple de ${m} : c'est une relation d'équivalence R.`, `The ${N} students of an Upper Sixth class in Maroua are numbered 1 to ${N}. Two students are in the same team when the difference of their numbers is a multiple of ${m}: this is an equivalence relation R.`);
  const hint = c.t(`x R y quand x et y ont le même reste dans la division par ${m}.`, `x R y when x and y leave the same remainder on division by ${m}.`);
  if (d === 1) return { statement: st, question: c.t("Combien y a-t-il d'équipes (classes d'équivalence) ?", "How many teams (equivalence classes) are there?"), input: "number", spec: num(m, { pit: [[Math.ceil(N / m), c.t("Ça, c'est la taille d'une équipe, pas le nombre d'équipes.", "That is the size of a team, not the number of teams.")]] }), solution: [c.t(`Une classe par reste possible : 0, 1, …, ${m - 1}.`, `One class for each possible remainder: 0, 1, …, ${m - 1}.`), c.t(`${m} équipes.`, `${m} teams.`)], hints: [hint] };
  if (d === 2) { const a = r.int(1, N), s = sizes[a % m]!; return { statement: st, question: c.t(`Combien d'élèves sont dans l'équipe de l'élève n° ${a}, en comptant cet élève ?`, `How many students are in the team of student number ${a} (counting that student)?`), input: "number", spec: num(s), solution: [c.t(`Reste de ${a} : ${a % m}.`, `Remainder of ${a}: ${a % m}.`), c.t(`Numéros de même reste entre 1 et ${N} : ${s}.`, `Numbers with that remainder from 1 to ${N}: ${s}.`)], hints: [hint] }; }
  const pairsN = sizes.reduce((s, x) => s + x * x, 0), big = Math.max(...sizes);
  return { statement: st, question: c.t("Combien de couples (x ; y) vérifient x R y (x = y compris), et combien d'élèves compte la plus grande équipe ?", "How many ordered pairs (x, y) satisfy x R y (x = y included), and how many students are in the largest team?"), ...multi([["p", c.t("Couples", "Pairs"), num(pairsN, { pit: [[N, c.t("Il y a aussi les couples de deux élèves différents de la même équipe.", "There are also the pairs of two different students in the same team.")]] })], ["g", c.t("Plus grande équipe", "Largest team"), num(big)]]), solution: [c.t(`Tailles des équipes : ${sizes.join(", ")}.`, `Team sizes: ${sizes.join(", ")}.`), c.t(`Une équipe de s élèves donne s² couples : ${sizes.map((x) => `${x}²`).join(" + ")} = ${pairsN}.`, `A team of s students gives s² pairs: ${sizes.map((x) => `${x}²`).join(" + ")} = ${pairsN}.`)], hints: [hint] };
};

/** Compter les relations binaires sur un ensemble de villes. */
const relations: Case = (r, d, c) => {
  const n = d === 1 ? r.int(2, 6) : r.int(2, 5), towns = ["Buea", "Kumba", "Limbe", "Tiko", "Mamfe", "Kribi"].slice(0, n);
  const st = c.t(`E est un ensemble de ${n} villes : ${towns.join(", ")}. Une relation sur E est n'importe quel ensemble de couples (x ; y) de villes de E, par exemple « x a un car direct pour y » (le couple (x ; x) est permis).`, `E is a set of ${n} towns: ${towns.join(", ")}. A relation on E is any set of ordered pairs (x, y) of towns of E, for example "x has a direct bus to y" (the pair (x, x) is allowed).`);
  const sq = n * n, hint = c.t(`E × E a ${sq} couples ; une relation choisit, pour chacun, de le prendre ou non.`, `E × E has ${sq} pairs; a relation decides, for each one, whether to take it or not.`);
  if (d === 1) {
    const one = r.pick([true, false]), v = 2 ** (one ? sq - 1 : sq);
    return { statement: st, question: one ? c.t(`Combien de relations sur E contiennent le couple (${towns[0]} ; ${towns[1]}) ?`, `How many relations on E contain the pair (${towns[0]}, ${towns[1]})?`) : c.t("Combien y a-t-il de relations sur E ?", "How many relations on E are there?"), input: "number", spec: num(v, { pit: [[sq, c.t("Ça, c'est le nombre de couples ; une relation est un ensemble de couples.", "That is the number of pairs; a relation is a set of pairs.")]] }), solution: [`n(E × E) = ${n}² = ${sq}`, one ? c.t(`Ce couple est imposé ; les ${sq - 1} autres sont libres : 2^${sq - 1} = ${c.n(v)}.`, `That pair is forced; the other ${sq - 1} are free: 2^${sq - 1} = ${c.n(v)}.`) : `2^${sq} = ${c.n(v)}`], hints: [hint] };
  }
  if (d === 2) {
    const refl = r.pick([true, false]), e = refl ? sq - n : (n * (n + 1)) / 2, v = 2 ** e;
    return { statement: st, question: refl ? c.t("Combien de relations sur E sont réflexives ?", "How many relations on E are reflexive?") : c.t("Combien de relations sur E sont symétriques ?", "How many relations on E are symmetric?"), input: "number", spec: num(v, { pit: [[2 ** sq, c.t("Ça, c'est le nombre de toutes les relations.", "That is the number of all relations.")]] }), solution: refl ? [c.t(`Les ${n} couples (x ; x) sont imposés ; ${sq - n} couples restent libres.`, `The ${n} pairs (x, x) are forced; ${sq - n} pairs stay free.`), `2^${e} = ${c.n(v)}`] : [c.t(`On choisit librement les ${n} couples (x ; x) et les ${(n * (n - 1)) / 2} paires {x ; y} avec x ≠ y.`, `We choose freely the ${n} pairs (x, x) and the ${(n * (n - 1)) / 2} pairs {x, y} with x ≠ y.`), `2^${e} = ${c.n(v)}`], hints: [hint] };
  }
  const h = (n * (n - 1)) / 2, rs = 2 ** h, an = 2 ** n * 3 ** h;
  return { statement: st, question: c.t("Combien de relations sur E sont à la fois réflexives et symétriques, et combien sont antisymétriques ?", "How many relations on E are both reflexive and symmetric, and how many are antisymmetric?"), ...multi([["r", c.t("Réflexives et symétriques", "Reflexive and symmetric"), num(rs)], ["a", c.t("Antisymétriques", "Antisymmetric"), num(an, { pit: [[2 ** n * 2 ** h, c.t("Pour chaque paire {x ; y}, il y a 3 choix : aucun couple, (x ; y) seul, ou (y ; x) seul.", "For each pair {x, y} there are 3 choices: neither pair, (x, y) only, or (y, x) only.")]] })]]), solution: [c.t(`Réflexive et symétrique : les (x ; x) sont imposés, chacune des ${h} paires {x ; y} est prise ou non : 2^${h} = ${c.n(rs)}.`, `Reflexive and symmetric: the (x, x) are forced, each of the ${h} pairs {x, y} is taken or not: 2^${h} = ${c.n(rs)}.`), c.t(`Antisymétrique : 2 choix pour chaque (x ; x), 3 choix pour chaque paire {x ; y} : 2^${n} × 3^${h} = ${c.n(an)}.`, `Antisymmetric: 2 choices for each (x, x), 3 choices for each pair {x, y}: 2^${n} × 3^${h} = ${c.n(an)}.`)], hints: [hint] };
};

// ═════════════ Rentabilité ═════════════

/** Moto-taxi : location, carburant, nombre de courses. */
const moto: Case = (r, d, c) => {
  const R = r.pick([2000, 2500, 3000, 4000, 5000]), cf = r.pick([50, 100, 150]), f = r.pick([200, 250, 300, 400, 500]), u = f - cf;
  const st = c.t(`Un conducteur de moto-taxi de Douala loue sa moto ${c.n(R)} FCFA par jour. Chaque course lui coûte ${cf} FCFA de carburant et lui rapporte ${f} FCFA.`, `A moto-taxi driver in Douala rents a motorbike for ${c.n(R)} FCFA a day. Each trip costs ${cf} FCFA in fuel and brings in ${f} FCFA.`);
  if (d === 1) { const n = r.int(5, 30), B = u * n - R; return { statement: st, question: c.t(`Quel est le bénéfice d'une journée de ${n} courses, en FCFA ? (Une perte est négative.)`, `What is the profit for a day of ${n} trips, in FCFA? (A loss is negative.)`), input: "number", spec: num(B, { pit: [[f * n - R, c.t("Il manque le carburant de chaque course.", "The fuel for each trip is missing.")], [u * n, c.t("Il manque la location de la moto.", "The motorbike rent is missing.")]] }), solution: [`B = (${f} − ${cf}) × ${n} − ${c.n(R)}`, `B = ${c.n(B)}`], hints: [c.t("Bénéfice = recettes − carburant − location.", "Profit = takings − fuel − rent.")] }; }
  if (d === 2) { const T = 500 * r.int(2, 10), n = Math.ceil((R + T) / u); return { statement: st, question: c.t(`Combien de courses au minimum pour un bénéfice d'au moins ${c.n(T)} FCFA dans la journée ?`, `What is the least number of trips for a daily profit of at least ${c.n(T)} FCFA?`), input: "number", spec: num(n, { pit: [[Math.ceil(T / u), c.t("Il faut d'abord payer la location.", "The rent has to be paid first.")]] }), solution: [`${u} × n − ${c.n(R)} ≥ ${c.n(T)}`, `n ≥ ${c.n(R + T)} ÷ ${u} = ${c.dec(q(R + T, u))}`, `n = ${n}`], hints: [c.t("Résous l'inégalité, puis arrondis à l'entier supérieur.", "Solve the inequality, then round up to a whole number.")] }; }
  const be = Math.ceil(R / u), n = r.pick([8, 10, 16, 20, 25]), fare = q(R, n).add(q(cf));
  return { statement: st, question: c.t(`Combien de courses au minimum pour ne pas perdre d'argent ? Et quel prix de course faudrait-il pour équilibrer une journée de ${n} courses ?`, `What is the least number of trips that avoids a loss? And what fare would make a day of ${n} trips break even?`), ...multi([["n", c.t("Courses (seuil)", "Trips (break-even)"), num(be)], ["p", c.t("Prix de course (FCFA)", "Fare (FCFA)"), num(fare, { decimal: true, pit: [[q(R, n), c.t("Le prix doit aussi couvrir le carburant de la course.", "The fare must also cover the fuel for the trip.")]] })]]), solution: [`${u} × n ≥ ${c.n(R)} ⇔ n ≥ ${c.dec(q(R, u))}, n = ${be}`, `(p − ${cf}) × ${n} = ${c.n(R)} ⇔ p = ${cf} + ${c.n(R)} ÷ ${n} = ${c.dec(fare)}`], hints: [c.t("Au seuil de rentabilité, le bénéfice est nul.", "At break-even the profit is zero.")] };
};

/** Coût moyen d'une savonnerie : minimum de C(q)/q. */
const coutMoyen: Case = (r, d, c) => {
  const a = r.pick([1, 2, 5]), m = r.int(5, 30), F = a * m * m, b = 10 * r.int(1, 20), Cq = (x: number) => a * x * x + b * x + F;
  const st = c.t(`Une petite savonnerie de Limbé a un coût total C(q) = ${poly([F, b, a], "q")} (en milliers de FCFA) pour q tonnes produites.`, `A small soap factory in Limbe has total cost C(q) = ${poly([F, b, a], "q")} (in thousands of FCFA) for q tonnes made.`);
  const q0 = r.pick(Array.from({ length: 60 }, (_, i) => i + 2).filter((x) => F % x === 0));
  if (d === 1) return { statement: st, question: c.t(`Quel est le coût total de ${q0} tonnes ?`, `What is the total cost of ${q0} tonnes?`), input: "number", spec: num(Cq(q0), { pit: [[a * q0 * q0 + b * q0, c.t("Les frais fixes comptent aussi.", "The fixed costs count too.")]] }), solution: [`C(${q0}) = ${a === 1 ? "" : `${a} × `}${q0}² + ${b} × ${q0} + ${c.n(F)} = ${c.n(Cq(q0))}`], hints: [c.t("Remplace q par la quantité.", "Replace q with the quantity.")] };
  if (d === 2) return { statement: st, question: c.t(`Quel est le coût moyen par tonne, C(q)/q, pour ${q0} tonnes ?`, `What is the average cost per tonne, C(q)/q, for ${q0} tonnes?`), input: "number", spec: num(q(Cq(q0), q0), { decimal: true, pit: [[Cq(q0), c.t("C'est le coût total : divise par la quantité.", "That is the total cost: divide by the quantity.")]] }), solution: [`C(${q0}) = ${c.n(Cq(q0))}`, `${c.n(Cq(q0))} ÷ ${q0} = ${c.dec(q(Cq(q0), q0))}`], hints: [c.t("Coût moyen = coût total ÷ quantité.", "Average cost = total cost ÷ quantity.")] };
  return { statement: st, question: c.t("Pour quelle quantité le coût moyen C(q)/q est-il minimal, et que vaut ce minimum ?", "For which quantity is the average cost C(q)/q smallest, and what is that smallest value?"), ...multi([["q", "q", num(m)], ["c", c.t("Coût moyen minimal", "Smallest average cost"), num(2 * a * m + b)]]), solution: [`C(q)/q = ${a === 1 ? "" : a}q + ${b} + ${c.n(F)}/q`, `(C/q)′ = ${a} − ${c.n(F)}/q² = 0 ⇔ q² = ${m * m} ⇔ q = ${m}`, `${a} × ${m} + ${b} + ${c.n(F)} ÷ ${m} = ${2 * a * m + b}`], hints: [c.t("Dérive le coût moyen aq + b + F/q.", "Differentiate the average cost aq + b + F/q.")] };
};

/** Prix qui baisse avec la quantité vendue : recette et bénéfice maximaux. */
const demande: Case = (r, d, c) => {
  const k = r.pick([5, 10, 20, 25]), j = r.int(1, 3), cu = 2 * k * j, m2 = r.int(10, 40), P0 = cu + 2 * k * m2, F = 100 * r.int(5, Math.max(6, Math.floor((k * m2 * m2) / 200)));
  const st = c.t(`Un stand de jus de Kribi vend q litres par jour quand le prix est p = ${c.n(P0)} − ${k}q FCFA le litre. Chaque litre coûte ${cu} FCFA à produire, plus ${c.n(F)} FCFA de frais fixes par jour.`, `A juice stall in Kribi sells q litres a day when the price is p = ${c.n(P0)} − ${k}q FCFA per litre. Each litre costs ${cu} FCFA to make, plus ${c.n(F)} FCFA of fixed costs a day.`);
  if (d === 1) { const q0 = r.int(5, Math.floor(P0 / k) - 5); return { statement: st, question: c.t(`Quelle est la recette journalière R(q) = q × p pour q = ${q0}, en FCFA ?`, `What is the daily revenue R(q) = q × p for q = ${q0}, in FCFA?`), input: "number", spec: num(q0 * (P0 - k * q0), { pit: [[q0 * P0, c.t("Le prix baisse quand q augmente : calcule p d'abord.", "The price drops as q grows: work out p first.")]] }), solution: [`p = ${c.n(P0)} − ${k} × ${q0} = ${c.n(P0 - k * q0)}`, `R = ${q0} × ${c.n(P0 - k * q0)} = ${c.n(q0 * (P0 - k * q0))}`], hints: [c.t("Recette = quantité × prix.", "Revenue = quantity × price.")] }; }
  if (d === 2) { const qm = P0 / (2 * k); return { statement: st, question: c.t("Pour quelle quantité la recette est-elle maximale ?", "For which quantity is the revenue greatest?"), input: "number", spec: num(qm, { pit: [[P0 / k, c.t("Là, la recette est nulle : le maximum est au milieu.", "There the revenue is zero: the maximum is halfway.")]] }), solution: [`R(q) = ${c.n(P0)}q − ${k}q²`, `R′(q) = ${c.n(P0)} − ${2 * k}q = 0 ⇔ q = ${qm}`], hints: [c.t("Développe R(q), puis annule sa dérivée.", "Expand R(q), then set its derivative to zero.")] }; }
  const Bm = k * m2 * m2 - F;
  return { statement: st, question: c.t("Pour quelle quantité le bénéfice est-il maximal, et que vaut ce bénéfice maximal, en FCFA ?", "For which quantity is the profit greatest, and what is that greatest profit, in FCFA?"), ...multi([["q", "q", num(m2, { pit: [[P0 / (2 * k), c.t("Ça, c'est le maximum de la recette ; le bénéfice tient compte des coûts.", "That maximises the revenue; the profit takes the costs into account.")]] })], ["b", c.t("Bénéfice maximal", "Greatest profit"), num(Bm)]]), solution: [`B(q) = q(${c.n(P0)} − ${k}q) − ${cu}q − ${c.n(F)} = ${poly([-F, P0 - cu, -k], "q")}`, `B′(q) = ${c.n(P0 - cu)} − ${2 * k}q = 0 ⇔ q = ${m2}`, `B(${m2}) = ${c.n(Bm)}`], hints: [c.t("Bénéfice = recette − coût total ; cherche où B′ s'annule.", "Profit = revenue − total cost; find where B′ is zero.")] };
};

/** Coopérative de cacao : intervalle de quantités rentables. */
const zoneRentable: Case = (r, d, c) => {
  const k = r.pick([1, 2, 3, 5]), q1 = r.int(2, 10), q2 = q1 + r.int(4, 20), B = (x: number) => -k * (x - q1) * (x - q2);
  const st = c.t(`Une coopérative qui transforme le cacao à Mbalmayo a un bénéfice journalier B(q) = ${poly([-k * q1 * q2, k * (q1 + q2), -k], "q")} (en milliers de FCFA) pour q tonnes transformées, 0 ≤ q ≤ ${q2 + 5}.`, `A cooperative that processes cocoa in Mbalmayo has daily profit B(q) = ${poly([-k * q1 * q2, k * (q1 + q2), -k], "q")} (in thousands of FCFA) for q tonnes processed, 0 ≤ q ≤ ${q2 + 5}.`);
  const fac = `B(q) = ${k === 1 ? "−" : `−${k}`}(q − ${q1})(q − ${q2})`;
  if (d === 1) { const q0 = r.int(0, q2 + 5); return { statement: st, question: c.t(`Quel est le bénéfice pour q = ${q0} ? (Une perte est négative.)`, `What is the profit for q = ${q0}? (A loss is negative.)`), input: "number", spec: num(B(q0)), solution: [`B(${q0}) = ${c.n(B(q0))}`], hints: [c.t("Remplace q par la valeur, en respectant les priorités.", "Replace q with the value, following the order of operations.")] }; }
  if (d === 2) return { statement: st, question: c.t("À partir de quelle quantité la coopérative cesse-t-elle de perdre de l'argent ?", "From which quantity does the cooperative stop losing money?"), input: "number", spec: num(q1, { pit: [[q2, c.t("C'est là qu'elle recommence à perdre de l'argent.", "That is where it starts losing money again.")]] }), solution: [fac, c.t(`B s'annule en ${q1} et ${q2}, et B > 0 entre les deux.`, `B is zero at ${q1} and ${q2}, and B > 0 between them.`)], hints: [c.t("Cherche les racines de B (discriminant ou factorisation).", "Find the roots of B (discriminant or factorising).")] };
  return { statement: st, question: c.t("Entre quelles quantités l'activité est-elle rentable, et pour quelle quantité le bénéfice est-il maximal ?", "Between which quantities is the business profitable, and for which quantity is the profit greatest?"), ...multi([["a", c.t("De", "From"), num(q1)], ["b", c.t("À", "To"), num(q2)], ["m", c.t("Bénéfice maximal pour q =", "Greatest profit at q ="), num(q(q1 + q2, 2), { decimal: true })]]), solution: [fac, c.t(`Rentable pour ${q1} < q < ${q2}.`, `Profitable for ${q1} < q < ${q2}.`), c.t(`Maximum au milieu des racines : q = ${c.dec(q(q1 + q2, 2))}.`, `Greatest halfway between the roots: q = ${c.dec(q(q1 + q2, 2))}.`)], hints: [c.t("Une parabole tournée vers le bas est positive entre ses racines.", "A downward parabola is positive between its roots.")] };
};

// ═════════════ Intérêts simples et composés ═════════════

/** Intérêts simples : sur quelques mois, retrouver le taux ou la durée. */
const livret: Case = (r, d, c) => {
  const K = r.int(5, 50), Cap = 6000 * K, t = r.pick([2, 3, 4, 5, 6, 8, 10]), who = r.pick(NAMES), yr = (Cap * t) / 100;
  const st = c.t(`${who} a placé ${c.fcfa(Cap)} à intérêts simples sur un livret d'épargne à Bertoua.`, `${who} put ${c.fcfa(Cap)} at simple interest in a savings account in Bertoua.`);
  if (d === 1) { const mo = r.int(3, 11), I = (Cap * t * mo) / 1200; return { statement: st, question: c.t(`Quels intérêts rapporte-t-il en ${mo} mois, au taux de ${t} % par an, en FCFA ?`, `What interest does it earn in ${mo} months at ${t}% a year, in FCFA?`), input: "number", spec: num(I, { pit: [[yr * mo, c.t("Le taux est annuel : une année compte 12 mois.", "The rate is per year: a year has 12 months.")], [yr, c.t("Ça, c'est pour une année entière.", "That is for a whole year.")]] }), solution: [`${c.n(Cap)} × ${t}/100 × ${mo}/12 = ${c.n(I)}`], hints: [c.t("Intérêts = capital × taux × durée en années.", "Interest = capital × rate × time in years.")] }; }
  if (d === 2) { const n = r.int(2, 6), V = Cap + yr * n; return { statement: st, question: c.t(`Au bout de ${n} ans, le livret contient ${c.fcfa(V)}. Quel est le taux annuel, en % ?`, `After ${n} years the account holds ${c.fcfa(V)}. What is the yearly rate, in %?`), input: "number", spec: num(t, { pit: [[t * n, c.t("Ça, c'est le taux sur toute la durée : divise par le nombre d'années.", "That is the rate over the whole period: divide by the number of years.")]] }), solution: [c.t(`Intérêts : ${c.n(V)} − ${c.n(Cap)} = ${c.n(V - Cap)}`, `Interest: ${c.n(V)} − ${c.n(Cap)} = ${c.n(V - Cap)}`), c.t(`Par an : ${c.n(V - Cap)} ÷ ${n} = ${c.n(yr)}`, `Per year: ${c.n(V - Cap)} ÷ ${n} = ${c.n(yr)}`), `${c.n(yr)} ÷ ${c.n(Cap)} × 100 = ${t}`], hints: [c.t("Trouve d'abord les intérêts d'une année.", "First find the interest for one year.")] }; }
  const n = r.int(2, 10), V = Cap + yr * n;
  return { statement: st, question: c.t(`Au taux de ${t} % par an, après combien d'années le livret contiendra-t-il ${c.fcfa(V)} ? Donne aussi les intérêts d'une année.`, `At ${t}% a year, after how many years will the account hold ${c.fcfa(V)}? Give also the interest for one year.`), ...multi([["n", c.t("Années", "Years"), num(n)], ["i", c.t("Intérêts annuels (FCFA)", "Yearly interest (FCFA)"), num(yr)]]), solution: [c.t(`Intérêts d'une année : ${c.n(Cap)} × ${t}/100 = ${c.n(yr)}`, `Interest for one year: ${c.n(Cap)} × ${t}/100 = ${c.n(yr)}`), `${c.n(V - Cap)} ÷ ${c.n(yr)} = ${n}`], hints: [c.t("À intérêts simples, chaque année rapporte la même somme.", "With simple interest, every year earns the same amount.")] };
};

/** Intérêts composés : intérêts d'une année, capital de départ, valeur après 3 ans. */
const compose: Case = (r, d, c) => {
  const t = r.pick([5, 10, 20]), K = q(100 + t, 100), Cap = 40000 * r.int(2, 25);
  if (d === 1) { const I2 = q(Cap).mul(K).mul(q(t, 100)); return { statement: c.t(`On place ${c.fcfa(Cap)} à ${t} % d'intérêts composés par an.`, `${c.fcfa(Cap)} is invested at ${t}% compound interest a year.`), question: c.t("Combien d'intérêts rapporte la deuxième année seulement, en FCFA ?", "How much interest is earned in the second year only, in FCFA?"), input: "number", spec: num(I2, { decimal: true, pit: [[(Cap * t) / 100, c.t("La deuxième année, les intérêts portent aussi sur ceux de la première.", "In the second year, interest is also earned on the first year's interest.")]] }), solution: [c.t(`Après 1 an : ${c.n(Cap)} × ${c.dec(K)} = ${c.dec(q(Cap).mul(K))}`, `After 1 year: ${c.n(Cap)} × ${c.dec(K)} = ${c.dec(q(Cap).mul(K))}`), c.t(`Intérêts de la 2e année : ${c.dec(q(Cap).mul(K))} × ${c.dec(q(t, 100))} = ${c.dec(I2)}`, `Second-year interest: ${c.dec(q(Cap).mul(K))} × ${c.dec(q(t, 100))} = ${c.dec(I2)}`)], hints: [c.t("Calcule d'abord le capital au bout d'un an.", "First work out the capital after one year.")] }; }
  if (d === 2) { const V = q(Cap).mul(K.pow(2)); return { statement: c.t(`Un compte rémunéré à ${t} % d'intérêts composés par an contient aujourd'hui ${c.fcfa(Number(V.n / V.d))}.`, `An account paying ${t}% compound interest a year now holds ${c.fcfa(Number(V.n / V.d))}.`), question: c.t("Quelle somme y avait-on placée il y a 2 ans, en FCFA ?", "How much was put in 2 years ago, in FCFA?"), input: "number", spec: num(Cap, { pit: [[V.mul(q(100 - 2 * t, 100)), c.t("On ne retire pas 2 fois le taux : on divise par le coefficient au carré.", "Do not take away twice the rate: divide by the multiplier squared.")]] }), solution: [`C × ${c.dec(K)}² = ${c.dec(V)}`, `C = ${c.dec(V)} ÷ ${c.dec(K.pow(2))} = ${c.n(Cap)}`], hints: [c.t("Valeur acquise = capital × (1 + t)ⁿ : divise.", "Final value = capital × (1 + t)ⁿ: divide.")] }; }
  const V3 = q(Cap).mul(K.pow(3)), V2 = q(Cap).mul(K.pow(2));
  return { statement: c.t(`On place ${c.fcfa(Cap)} à ${t} % d'intérêts composés par an.`, `${c.fcfa(Cap)} is invested at ${t}% compound interest a year.`), question: c.t("Donne la valeur acquise au bout de 3 ans, puis les intérêts rapportés pendant la 3e année.", "Give the value after 3 years, then the interest earned during the third year."), ...multi([["v", c.t("Valeur après 3 ans", "Value after 3 years"), num(V3, { decimal: true, pit: [[q(Cap).mul(q(100 + 3 * t, 100)), c.t("C'est le résultat à intérêts simples.", "That is the simple interest result.")]] })], ["i", c.t("Intérêts de la 3e année", "Third-year interest"), num(V3.sub(V2), { decimal: true })]]), solution: [`${c.n(Cap)} × ${c.dec(K)}³ = ${c.dec(V3)}`, `${c.n(Cap)} × ${c.dec(K)}² = ${c.dec(V2)}`, `${c.dec(V3)} − ${c.dec(V2)} = ${c.dec(V3.sub(V2))}`], hints: [c.t("Les intérêts de la 3e année = valeur après 3 ans − valeur après 2 ans.", "Third-year interest = value after 3 years − value after 2 years.")] };
};

/** Deux banques : intérêts simples contre intérêts composés. */
const banques: Case = (r, d, c) => {
  const Cap = 40000 * r.int(2, 25), who = r.pick(NAMES);
  if (d === 1) { const t = r.pick([4, 5, 6, 8, 10, 12, 15]), D = q(Cap).mul(q(t * t, 10000)); return { statement: c.t(`${who} hésite entre deux banques pour placer ${c.fcfa(Cap)} pendant 2 ans : la banque A paie ${t} % d'intérêts simples, la banque B ${t} % d'intérêts composés.`, `${who} cannot decide between two banks to invest ${c.fcfa(Cap)} for 2 years: bank A pays ${t}% simple interest, bank B ${t}% compound interest.`), question: c.t("Combien la banque B rapporte-t-elle de plus que la banque A, en FCFA ?", "How much more does bank B pay than bank A, in FCFA?"), input: "number", spec: num(D, { decimal: true }), solution: [`A${c.t(" :", ":")} ${c.n(Cap)} × (1 + 2 × ${c.dec(q(t, 100))}) = ${c.dec(q(Cap).mul(q(100 + 2 * t, 100)))}`, `B${c.t(" :", ":")} ${c.n(Cap)} × ${c.dec(q(100 + t, 100))}² = ${c.dec(q(Cap).mul(q(100 + t, 100).pow(2)))}`, c.t(`Différence : ${c.dec(D)}`, `Difference: ${c.dec(D)}`)], hints: [c.t("La différence vient des intérêts de la 1re année, qui rapportent la 2e année.", "The difference comes from the first year's interest, which earns in the second year.")] }; }
  const s = r.pick([6, 8, 10, 12]), t = r.pick([4, 5, 6, 8, 10].filter((x) => x <= s));
  const st = c.t(`${who} veut placer ${c.fcfa(Cap)}. La banque A paie ${s} % d'intérêts simples par an ; la banque B paie ${t} % d'intérêts composés par an.`, `${who} wants to invest ${c.fcfa(Cap)}. Bank A pays ${s}% simple interest a year; bank B pays ${t}% compound interest a year.`);
  const A = (n: number) => q(Cap).mul(q(100 + s * n, 100)), B = (n: number) => q(Cap).mul(q(100 + t, 100).pow(n));
  if (d === 2) { const n = r.pick([2, 3]); return { statement: st, question: c.t(`Quelle somme aura-t-on dans chaque banque au bout de ${n} ans ?`, `How much will there be in each bank after ${n} years?`), ...multi([["a", c.t("Banque A", "Bank A"), num(A(n), { decimal: true })], ["b", c.t("Banque B", "Bank B"), num(B(n), { decimal: true })]]), solution: [`A${c.t(" :", ":")} ${c.n(Cap)} × (1 + ${n} × ${c.dec(q(s, 100))}) = ${c.dec(A(n))}`, `B${c.t(" :", ":")} ${c.n(Cap)} × ${c.dec(q(100 + t, 100))}${sup(n)} = ${c.dec(B(n))}`], hints: [c.t("Simples : C(1 + nt). Composés : C(1 + t)ⁿ.", "Simple: C(1 + nt). Compound: C(1 + t)ⁿ.")] }; }
  let n = 0; do n = r.int(3, 15); while (A(n).eq(B(n)));
  const bWins = B(n).cmp(A(n)) > 0, L = [c.t("La banque A", "Bank A"), c.t("La banque B", "Bank B"), c.t("Les deux donnent autant", "Both give the same amount")] as const;
  const round = (x: Q) => c.n(Math.round(x.toNumber()));
  return { statement: st, question: c.t(`Sur ${n} ans, quelle banque rapporte le plus ?`, `Over ${n} years, which bank pays more?`), ...choice(r, bWins ? L[1] : L[0], [[bWins ? L[0] : L[1], c.t("Calcule les deux valeurs acquises.", "Work out both final values.")], [L[2], c.t("Les deux valeurs ne sont pas égales.", "The two values are not equal.")]]), solution: [`A${c.t(" :", ":")} ${c.n(Cap)} × (1 + ${n} × ${c.dec(q(s, 100))}) = ${c.dec(A(n))}`, `B${c.t(" :", ":")} ${c.n(Cap)} × ${c.dec(q(100 + t, 100))}^${n} ≈ ${round(B(n))}`, bWins ? c.t("La banque B rapporte plus.", "Bank B pays more.") : c.t("La banque A rapporte plus.", "Bank A pays more.")], hints: [c.t("À long terme, les intérêts composés finissent par dépasser les simples.", "In the long run, compound interest ends up beating simple interest.")] };
};

/** Versements réguliers chaque 1er janvier. */
const versements: Case = (r, d, c) => {
  const t = r.pick([5, 10, 20]), K = q(100 + t, 100), D = 8000 * r.int(2, 30), who = r.pick(NAMES);
  const st = c.t(`Chaque 1er janvier, ${who} verse ${c.fcfa(D)} sur un compte qui rapporte ${t} % d'intérêts composés par an.`, `Every 1 January, ${who} pays ${c.fcfa(D)} into an account that earns ${t}% compound interest a year.`);
  const after = (k: number) => { let s = q(0); for (let j = 0; j < k; j++) s = s.add(K.pow(j)); return s.mul(q(D)); };
  const hint = c.t(`Chaque versement grossit de ${c.dec(K)} par an : le premier a ${c.dec(K)} puissance (nombre d'années écoulées).`, `Each payment grows by ${c.dec(K)} each year: the first one gets ${c.dec(K)} to the power (number of years gone by).`);
  const terms = (k: number) => Array.from({ length: k }, (_, j) => (j === 0 ? c.n(D) : `${c.n(D)} × ${c.dec(K)}${j > 1 ? sup(j) : ""}`)).reverse().join(" + ");
  if (d < 3) { const k = d + 1, v = after(k); return { statement: st, question: k === 2 ? c.t("Combien y a-t-il sur le compte juste après le deuxième versement ?", "How much is in the account just after the second payment?") : c.t("Combien y a-t-il sur le compte juste après le troisième versement ?", "How much is in the account just after the third payment?"), input: "number", spec: num(v, { decimal: true, pit: [[q(k * D), c.t("Les versements précédents ont rapporté des intérêts.", "The earlier payments have earned interest.")]] }), solution: [`${terms(k)} = ${c.dec(v)}`], hints: [hint] }; }
  const v = after(4);
  return { statement: st, question: c.t("Juste après le quatrième versement, combien y a-t-il sur le compte, et combien d'intérêts ont été gagnés en tout ?", "Just after the fourth payment, how much is in the account, and how much interest has been earned in all?"), ...multi([["v", c.t("Sur le compte", "In the account"), num(v, { decimal: true })], ["i", c.t("Intérêts", "Interest"), num(v.sub(q(4 * D)), { decimal: true, pit: [[v, c.t("Enlève les 4 versements.", "Take away the 4 payments.")]] })]]), solution: [`${terms(4)} = ${c.dec(v)}`, c.t(`Somme géométrique : ${c.n(D)} × (${c.dec(K)}⁴ − 1) ÷ ${c.dec(q(t, 100))}`, `Geometric sum: ${c.n(D)} × (${c.dec(K)}⁴ − 1) ÷ ${c.dec(q(t, 100))}`), `${c.dec(v)} − 4 × ${c.n(D)} = ${c.dec(v.sub(q(4 * D)))}`], hints: [hint] };
};

// ═════════════ Probabilités (équiprobabilité) ═════════════

/** Langues étudiées dans une classe : intersection, réunion, contraire. */
const langues: Case = (r, d, c) => {
  const B = r.int(2, 8), s = r.int(3, 12), g = r.int(3, 12), none = r.int(1, 10), N = B + s + g + none, S = s + B, G = g + B;
  const st = c.t(`Dans une classe de ${N} élèves de Nkongsamba, ${S} étudient l'espagnol, ${G} l'allemand et ${B} les deux. On choisit un élève au hasard.`, `In a class of ${N} students in Nkongsamba, ${S} study Spanish, ${G} study German and ${B} study both. One student is picked at random.`);
  const un = `P(${c.t("E ∪ A", "S ∪ G")}) = ${S}/${N} + ${G}/${N} − ${B}/${N} = ${formatQ(q(S + G - B, N))}`;
  if (d === 1) return { statement: st, question: c.t("Quelle est la probabilité qu'il étudie l'espagnol et l'allemand ?", "What is the probability that the student studies Spanish and German?"), input: "number", spec: num(q(B, N), { pit: [[q(S + G - B, N), c.t("« Et » : les deux langues à la fois.", "\"And\": both languages at once.")]] }), solution: [`P = ${B}/${N}${q(B, N).d !== BigInt(N) ? ` = ${formatQ(q(B, N))}` : ""}`], hints: [c.t("Cas favorables ÷ cas possibles.", "Favourable outcomes ÷ possible outcomes.")] };
  if (d === 2) return { statement: st, question: c.t("Quelle est la probabilité qu'il étudie l'espagnol ou l'allemand ?", "What is the probability that the student studies Spanish or German?"), input: "number", spec: num(q(S + G - B, N), { pit: [[q(S + G, N), c.t("Ceux qui font les deux sont comptés deux fois.", "Those who study both are counted twice.")]] }), solution: [un], hints: ["P(A ∪ B) = P(A) + P(B) − P(A ∩ B)"] };
  return { statement: st, question: c.t("Donne la probabilité qu'il n'étudie aucune des deux langues, puis celle qu'il en étudie exactement une.", "Give the probability that the student studies neither language, then that the student studies exactly one."), ...multi([["n", c.t("Aucune", "Neither"), num(q(none, N))], ["u", c.t("Exactement une", "Exactly one"), num(q(s + g, N), { pit: [[q(S + G - B, N), c.t("Exactement une : enlève ceux qui font les deux.", "Exactly one: take away those who study both.")]] })]]), solution: [un, `P(${c.t("aucune", "neither")}) = 1 − ${formatQ(q(S + G - B, N))} = ${formatQ(q(none, N))}`, `P(${c.t("exactement une", "exactly one")}) = (${S} − ${B} + ${G} − ${B})/${N} = ${formatQ(q(s + g, N))}`], hints: [c.t("Fais un diagramme à deux ensembles.", "Draw a two-set diagram.")] };
};

/** Billet de tombola numéroté : multiples, réunion, contraire. */
const billets: Case = (r, d, c) => {
  const N = r.int(20, 60), [a, b] = r.shuffle(PAIRS)[0]!, l = (a * b) / gcd2(a, b), fa = Math.floor(N / a), fb = Math.floor(N / b), fl = Math.floor(N / l);
  const st = c.t(`Une tombola a des billets numérotés de 1 à ${N} ; on tire un billet au hasard.`, `A raffle has tickets numbered 1 to ${N}; one ticket is drawn at random.`);
  const cnt = c.t(`Multiples de ${a} : ${fa} ; de ${b} : ${fb} ; des deux (multiples de ${l}) : ${fl}.`, `Multiples of ${a}: ${fa}; of ${b}: ${fb}; of both (multiples of ${l}): ${fl}.`);
  if (d === 1) return { statement: st, question: c.t(`Quelle est la probabilité que son numéro soit un multiple de ${a} ?`, `What is the probability that its number is a multiple of ${a}?`), input: "number", spec: num(q(fa, N), { pit: [[q(1, a), c.t(`${N} n'est pas forcément un multiple de ${a} : compte les multiples.`, `${N} need not be a multiple of ${a}: count the multiples.`)]] }), solution: [c.t(`Multiples de ${a} de 1 à ${N} : ${fa}.`, `Multiples of ${a} from 1 to ${N}: ${fa}.`), `P = ${fa}/${N} = ${formatQ(q(fa, N))}`], hints: [c.t(`Divise ${N} par ${a} et garde la partie entière.`, `Divide ${N} by ${a} and keep the whole part.`)] };
  if (d === 2) return { statement: st, question: c.t(`Quelle est la probabilité que son numéro soit un multiple de ${a} ou de ${b} ?`, `What is the probability that its number is a multiple of ${a} or of ${b}?`), input: "number", spec: num(q(fa + fb - fl, N), { pit: [[q(fa + fb, N), c.t(`Les multiples de ${l} sont comptés deux fois.`, `The multiples of ${l} are counted twice.`)]] }), solution: [cnt, `P = (${fa} + ${fb} − ${fl})/${N} = ${formatQ(q(fa + fb - fl, N))}`], hints: ["P(A ∪ B) = P(A) + P(B) − P(A ∩ B)"] };
  return { statement: st, question: c.t(`Donne la probabilité que son numéro soit un multiple de ${a} et de ${b}, puis qu'il ne soit multiple ni de ${a} ni de ${b}.`, `Give the probability that its number is a multiple of both ${a} and ${b}, then that it is a multiple of neither ${a} nor ${b}.`), ...multi([["e", c.t("Des deux", "Both"), num(q(fl, N), { pit: [[q(Math.floor(N / (a * b)), N), c.t(`Multiple de ${a} et de ${b} : multiple de leur PPCM ${l}.`, `A multiple of ${a} and ${b}: a multiple of their LCM ${l}.`)]] })], ["n", c.t("Ni l'un ni l'autre", "Neither"), num(q(N - fa - fb + fl, N))]]), solution: [cnt, `P(${c.t("les deux", "both")}) = ${fl}/${N}`, `P(${c.t("aucun", "neither")}) = 1 − (${fa} + ${fb} − ${fl})/${N} = ${formatQ(q(N - fa - fb + fl, N))}`], hints: [c.t("« Ni l'un ni l'autre » est le contraire de la réunion.", "\"Neither\" is the complement of the union.")] };
};

/** Quiz vrai/faux répondu au hasard : toutes les feuilles de réponses sont équiprobables. */
const quiz: Case = (r, d, c) => {
  const n = d === 1 ? r.int(3, 4) : r.int(3, 6), who = r.pick(NAMES), T = 2 ** n, Pk = (k: number) => q(C(n, k), T);
  const st = c.t(`Un quiz de radio a ${n} questions vrai/faux. ${who} répond à chacune au hasard ; les ${T} feuilles de réponses possibles sont équiprobables.`, `A radio quiz has ${n} true/false questions. ${who} answers each one at random; the ${T} possible answer sheets are equally likely.`);
  if (d === 1) { const k = r.int(0, n); return { statement: st, question: c.t(`Quelle est la probabilité d'avoir exactement ${k} ${k > 1 ? "bonnes réponses" : "bonne réponse"} ?`, `What is the probability of exactly ${k} right answer${k === 1 ? "" : "s"}?`), input: "number", spec: num(Pk(k), { pit: [[q(1, n + 1), c.t(`Les ${n + 1} scores ne sont pas équiprobables : compte les feuilles.`, `The ${n + 1} scores are not equally likely: count the sheets.`)]] }), solution: [c.t(`Feuilles avec ${k} ${k > 1 ? "bonnes réponses" : "bonne réponse"} : C(${n}, ${k}) = ${C(n, k)}.`, `Sheets with ${k} right answer${k === 1 ? "" : "s"}: C(${n}, ${k}) = ${C(n, k)}.`), `P = ${C(n, k)}/${T}${Pk(k).d !== BigInt(T) ? ` = ${formatQ(Pk(k))}` : ""}`], hints: [c.t("Choisis les questions bien répondues.", "Choose which questions are answered right.")] }; }
  if (d === 2) { const k = r.int(1, 2), v = q(1).sub(k === 1 ? Pk(0) : Pk(0).add(Pk(1))); return { statement: st, question: c.t(`Quelle est la probabilité d'avoir au moins ${k} ${k > 1 ? "bonnes réponses" : "bonne réponse"} ?`, `What is the probability of at least ${k} right answer${k === 1 ? "" : "s"}?`), input: "number", spec: num(v, { pit: [[q(1).sub(v), c.t("Ça, c'est le contraire de ce qu'on demande.", "That is the opposite of what is asked.")]] }), solution: k === 1 ? [c.t(`Contraire : aucune bonne réponse, 1/${T}.`, `Complement: no right answer, 1/${T}.`), `1 − 1/${T} = ${formatQ(v)}`] : [c.t(`Contraire : 0 ou 1 bonne réponse, (1 + ${n})/${T}.`, `Complement: 0 or 1 right answer, (1 + ${n})/${T}.`), `1 − ${formatQ(q(1 + n, T))} = ${formatQ(v)}`], hints: [c.t("« Au moins » : passe par l'événement contraire.", "\"At least\": use the complementary event.")] }; }
  const k = r.int(1, n - 1); let maj = q(0); for (let j = Math.floor(n / 2) + 1; j <= n; j++) maj = maj.add(Pk(j));
  return { statement: st, question: c.t(`Donne la probabilité d'exactement ${k} ${k > 1 ? "bonnes réponses" : "bonne réponse"}, puis celle d'avoir plus de bonnes réponses que de mauvaises.`, `Give the probability of exactly ${k} right answer${k === 1 ? "" : "s"}, then that of more right answers than wrong ones.`), ...multi([["k", `P(${k})`, num(Pk(k))], ["m", c.t("Plus de bonnes", "More right"), num(maj)]]), solution: [`P(${k}) = C(${n}, ${k})/${T} = ${formatQ(Pk(k))}`, c.t(`Plus de bonnes que de mauvaises : au moins ${Math.floor(n / 2) + 1} bonnes, ${formatQ(maj)}.`, `More right than wrong: at least ${Math.floor(n / 2) + 1} right, ${formatQ(maj)}.`)], hints: [c.t("Compte les feuilles avec C(n, k).", "Count the sheets with C(n, k).")] };
};

/** Cadenas de valise à molettes : code tiré au hasard. */
const valise: Case = (r, d, c) => {
  const w = d === 1 ? r.int(3, 4) : r.int(3, 5), T = 10 ** w;
  const st = c.t(`Le cadenas d'une valise a ${w} molettes portant chacune un chiffre de 0 à 9. Un code est réglé au hasard, tous les codes étant équiprobables.`, `A suitcase lock has ${w} wheels, each showing a digit from 0 to 9. A code is set at random, all codes being equally likely.`);
  let diff = 1; for (let j = 0; j < w; j++) diff *= 10 - j;
  const pd = q(diff, T), prod = Array.from({ length: w }, (_, j) => 10 - j).join(" × ");
  if (d === 1) { const k = r.int(1, 9); return { statement: st, question: c.t(`Quelle est la probabilité que le premier chiffre soit au moins ${k} ?`, `What is the probability that the first digit is at least ${k}?`), input: "number", spec: num(q(10 - k, 10), { pit: [[q(9 - k, 10), c.t(`« Au moins ${k} » compte aussi ${k}.`, `"At least ${k}" includes ${k} itself.`)]] }), solution: [c.t(`Chiffres possibles : ${k} à 9, soit ${10 - k} sur 10.`, `Possible digits: ${k} to 9, that is ${10 - k} out of 10.`), `P = ${formatQ(q(10 - k, 10))}`], hints: [c.t("Les autres molettes ne changent rien.", "The other wheels change nothing.")] }; }
  if (d === 2) return { statement: st, question: c.t(`Quelle est la probabilité que les ${w} chiffres soient tous différents ?`, `What is the probability that all ${w} digits are different?`), input: "number", spec: num(pd, { decimal: true, pit: [[q(1).sub(pd), c.t("Ça, c'est la probabilité qu'au moins deux chiffres soient égaux.", "That is the probability that at least two digits are equal.")]] }), solution: [c.t(`Codes tous différents : ${prod} = ${c.n(diff)}.`, `Codes with all digits different: ${prod} = ${c.n(diff)}.`), `P = ${c.n(diff)}/${c.n(T)} = ${c.dec(pd)}`], hints: [c.t("Le 1er chiffre a 10 choix, le 2e en a 9, …", "The first digit has 10 choices, the second 9, …")] };
  return { statement: st, question: c.t("Donne la probabilité que tous les chiffres soient identiques, puis celle qu'au moins deux chiffres soient égaux.", "Give the probability that all the digits are the same, then that at least two digits are equal."), ...multi([["s", c.t("Tous identiques", "All the same"), num(q(10, T), { decimal: true, pit: [[q(1, T), c.t("Il y a 10 codes de ce type : 000, 111, …", "There are 10 such codes: 000, 111, …")]] })], ["e", c.t("Au moins deux égaux", "At least two equal"), num(q(1).sub(pd), { decimal: true })]]), solution: [c.t(`Tous identiques : 10 codes sur ${c.n(T)}, ${c.dec(q(10, T))}.`, `All the same: 10 codes out of ${c.n(T)}, ${c.dec(q(10, T))}.`), c.t(`Tous différents : ${prod} = ${c.n(diff)}.`, `All different: ${prod} = ${c.n(diff)}.`), `1 − ${c.dec(pd)} = ${c.dec(q(1).sub(pd))}`], hints: [c.t("« Au moins deux égaux » est le contraire de « tous différents ».", "\"At least two equal\" is the complement of \"all different\".")] };
};

export const SITU_4 = {
  "situ-tvi": situ("tvi", [dicho, image, signes, cubique]),
  "situ-esperance": situ("esperance", [tombola, garantie, avocats, buts]),
  "situ-poisson": situ("poisson", [appels, ampoules, accidents, pannes]),
  "situ-intervalle-confiance": situ("intervalle-confiance", [sondage, riz, jus, mangues]),
  "situ-serie-somme": situ("serie-somme", [pyramide, grenouille, blocs, epargne]),
  "situ-racines-complexes": situ("racines-complexes", [viete, coefsComplexes, polygone, racineCarree]),
  "situ-logique": situ("logique", [tableVerite, predicats, equipes, relations]),
  "situ-rentabilite": situ("rentabilite", [moto, coutMoyen, demande, zoneRentable]),
  "situ-interets": situ("interets", [livret, compose, banques, versements]),
  "situ-proba": situ("proba", [langues, billets, quiz, valise]),
} as const;
