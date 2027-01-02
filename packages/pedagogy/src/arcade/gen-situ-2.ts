/**
 * Situations, lot 2 : estimation, décimaux, numération, commerce, durées, fractions égales, figures,
 * fréquences, intervalles, variation (voir gen-situ-kit.ts pour les règles).
 * Chaque situation est une vraie scène différente, pas le même énoncé avec d'autres nombres.
 */
import { type Ctx, type Rng, choice, gcd, multi, num, q } from "./core";
import { type Case, situ } from "./gen-situ-kit";

const WHO = ["Amina", "Brice", "Carine", "Emeka", "Fadimatou", "Ngono", "Sali", "Tabi", "Wirba"] as const;
/** k valeurs différentes, dans l'ordre du tirage. */
const uniq = (k: number, f: () => number) => { const s = new Set<number>(); while (s.size < k) s.add(f()); return [...s]; };
/** « a, b et c » / « a, b and c ». */
const and = (c: Ctx, xs: readonly string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${c.t("et", "and")} ${xs[xs.length - 1]}`);
/** Heure de la journée (minutes depuis minuit) : 7:05 / 7 h 05. */
const hm = (c: Ctx, x: number) => { const t = ((x % 1440) + 1440) % 1440, H = Math.floor(t / 60), M = String(t % 60).padStart(2, "0"); return c.l === "en" ? `${H}:${M}` : `${H} h ${M}`; };
const hh = (c: Ctx) => c.t("Heures", "Hours");
const dc = (c: Ctx, n: number, den: number) => c.dec(q(n, den));
const sumOf = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
/** a/b simplifiée, en texte. */
const frac = (a: number, b: number) => { const g = gcd(a, b); return b / g === 1 ? `${a / g}` : `${a / g}/${b / g}`; };

// ───────────────────────── Estimation ─────────────────────────
/** Panier au marché : arrondir chaque prix à la centaine. */
const courses: Case = (r, d, c) => {
  const n = d + 1, goods = [["du riz", "rice"], ["de l'huile", "oil"], ["du sucre", "sugar"], ["du savon", "soap"]] as const;
  const hs = Array.from({ length: n }, () => r.int(5, d === 2 ? 25 : 45)), ps = hs.map((h) => 100 * h + 10 * r.nz(-4, 4));
  const est = 100 * sumOf(hs), exact = sumOf(ps), who = r.pick(WHO);
  const list = and(c, ps.map((p, k) => c.t(`${goods[k]![0]} à ${c.fcfa(p)}`, `${goods[k]![1]} for ${c.fcfa(p)}`)));
  const st = c.t(`Au marché Mfoundi, ${who} achète ${list}.`, `At Mfoundi market, ${who} buys ${list}.`);
  const round = ps.map((p, k) => `${c.n(p)} ≈ ${c.n(100 * hs[k]!)}`).join(c.t(" ; ", "; "));
  const hint = c.t("Regarde le chiffre des dizaines : 5 ou plus, on monte à la centaine suivante.", "Look at the tens digit: 5 or more, go up to the next hundred.");
  if (d === 1) return {
    statement: st, question: c.t("Arrondis chaque prix à la centaine de FCFA près : quel est le total estimé, en FCFA ?", "Round each price to the nearest hundred FCFA: what is the estimated total, in FCFA?"), input: "number",
    spec: num(est, { pit: [[exact, c.t("C'est le total exact. On demande une estimation avec des prix arrondis.", "That is the exact total. The question asks for an estimate with rounded prices.")]] }),
    solution: [round, `${hs.map((h) => c.n(100 * h)).join(" + ")} = ${c.n(est)}`], hints: [hint],
  };
  if (d === 2) {
    const B = est + 500 <= 5000 ? 5000 : 10000;
    return {
      statement: `${st} ${c.t(`${who} paie avec un billet de ${c.fcfa(B)}.`, `${who} pays with a ${c.fcfa(B)} note.`)}`,
      question: c.t("Arrondis chaque prix à la centaine près pour estimer la monnaie rendue, en FCFA.", "Round each price to the nearest hundred FCFA to estimate the change given back, in FCFA."), input: "number",
      spec: num(B - est, { pit: [[B - exact, c.t("C'est la monnaie exacte. On demande une estimation.", "That is the exact change. The question asks for an estimate.")], [est, c.t("Ça, c'est le total estimé. Il faut encore l'enlever du billet.", "That is the estimated total. You still have to take it from the note.")]] }),
      solution: [round, c.t(`Total estimé : ${c.n(est)}`, `Estimated total: ${c.n(est)}`), `${c.n(B)} − ${c.n(est)} = ${c.n(B - est)}`], hints: [hint, c.t("Monnaie = billet − total.", "Change = note − total.")],
    };
  }
  return {
    statement: st, question: c.t("Estime le total en arrondissant chaque prix à la centaine près, puis donne le total exact.", "Estimate the total by rounding each price to the nearest hundred FCFA, then give the exact total."),
    ...multi([["e", c.t("Estimation", "Estimate"), num(est)], ["x", c.t("Total exact", "Exact total"), num(exact)]]),
    solution: [round, c.t(`Estimation : ${c.n(est)}`, `Estimate: ${c.n(est)}`), c.t(`Total exact : ${ps.map(c.n).join(" + ")} = ${c.n(exact)}`, `Exact total: ${ps.map(c.n).join(" + ")} = ${c.n(exact)}`)],
    hints: [hint, c.t("L'estimation sert à vérifier que le total exact est plausible.", "The estimate helps you check that the exact total makes sense.")],
  };
};

/** Chantier : ordre de grandeur d'un produit, troncature et arrondi, commande par palettes. */
const chantier: Case = (r, d, c) => {
  const at = c.t("Sur un chantier de Bafoussam,", "On a building site in Bafoussam,");
  if (d === 1) {
    const a = r.int(2, 9), b = r.int(1, 5), B = 1000 * a + 10 * r.nz(-30, 30), T = 10 * b + r.nz(-3, 3), v = 1000 * a * 10 * b;
    return {
      statement: c.t(`${at} un camion apporte ${c.n(B)} briques à chaque voyage et fait ${T} voyages.`, `${at} a lorry brings ${c.n(B)} bricks on each trip and makes ${T} trips.`),
      question: c.t("Arrondis le nombre de briques au millier près et le nombre de voyages à la dizaine près : estime le nombre de briques livrées.", "Round the number of bricks to the nearest thousand and the number of trips to the nearest ten: estimate the number of bricks delivered."), input: "number",
      spec: num(v, { pit: [[B * T, c.t("C'est le produit exact. On demande l'estimation avec les nombres arrondis.", "That is the exact product. The question asks for the estimate with rounded numbers.")]] }),
      solution: [`${c.n(B)} ≈ ${c.n(1000 * a)}`, `${T} ≈ ${10 * b}`, `${c.n(1000 * a)} × ${10 * b} = ${c.n(v)}`], hints: [c.t("Multiplie les nombres ronds, puis ajoute les zéros.", "Multiply the round numbers, then add the zeros.")],
    };
  }
  const h = r.int(12, 98), u = r.pick([r.int(1, 49), r.int(51, 99)]), N = 100 * h + u;
  if (d === 2) {
    const ro = u < 50 ? 100 * h : 100 * h + 100;
    return {
      statement: c.t(`${at} le chef de chantier compte ${c.n(N)} briques dans la cour.`, `${at} the site manager counts ${c.n(N)} bricks in the yard.`),
      question: c.t("Donne la troncature à la centaine (on garde les centaines entières), puis l'arrondi à la centaine près.", "Give the number cut down to the hundred (truncation, keeping only whole hundreds), then the number rounded to the nearest hundred."),
      ...multi([["t", c.t("Troncature", "Truncation"), num(100 * h)], ["a", c.t("Arrondi", "Rounded"), num(ro)]]),
      solution: [c.t(`Troncature : on remplace les dizaines et les unités par 0 : ${c.n(100 * h)}.`, `Truncation: replace the tens and units by 0: ${c.n(100 * h)}.`), c.t(`Le chiffre des dizaines est ${Math.floor(u / 10)} : l'arrondi est ${c.n(ro)}.`, `The tens digit is ${Math.floor(u / 10)}: the rounded number is ${c.n(ro)}.`)],
      hints: [c.t("La troncature ne monte jamais ; l'arrondi monte si le chiffre des dizaines vaut 5 ou plus.", "Truncation never goes up; rounding goes up if the tens digit is 5 or more.")],
    };
  }
  const P = h + 1;
  return {
    statement: c.t(`${at} il faut ${c.n(N)} briques ; elles ne se vendent que par palettes entières de 100.`, `${at} the work needs ${c.n(N)} bricks, sold only in full pallets of 100.`),
    question: c.t("Combien de palettes faut-il commander, et combien de briques resteront en trop ?", "How many pallets must be ordered, and how many bricks will be left over?"),
    ...multi([["p", c.t("Palettes", "Pallets"), num(P)], ["r", c.t("Briques en trop", "Bricks left over"), num(100 * P - N)]]),
    solution: [c.t(`${h} palettes ne donnent que ${c.n(100 * h)} briques : pas assez.`, `${h} pallets give only ${c.n(100 * h)} bricks: not enough.`), c.t(`Il faut ${P} palettes, soit ${c.n(100 * P)} briques.`, `${P} pallets are needed, that is ${c.n(100 * P)} bricks.`), `${c.n(100 * P)} − ${c.n(N)} = ${100 * P - N}`],
    hints: [c.t("Ici on arrondit par excès : il ne faut pas manquer de briques.", "Here you round up: the site must not run short of bricks.")],
  };
};

/** Trajets : estimer une distance, un nombre de jours, une distance par mois et par an. */
const trajet: Case = (r, d, c) => {
  if (d === 1) {
    const a = r.int(2, 6), D = 100 * a + r.nz(-30, 30), n = r.int(3, 9);
    return {
      statement: c.t(`Un car de la ligne Douala–Yaoundé parcourt ${D} km à chaque voyage et fait ${n} voyages par semaine.`, `A coach on the Douala to Yaounde road covers ${D} km on each trip and makes ${n} trips a week.`),
      question: c.t("Arrondis la distance à la centaine de km près : combien de km le car parcourt-il environ en une semaine ?", "Round the distance to the nearest hundred kilometres: about how many kilometres does the coach cover in a week?"), input: "number",
      spec: num(100 * a * n, { pit: [[D * n, c.t("C'est la distance exacte. On demande une estimation.", "That is the exact distance. The question asks for an estimate.")]] }),
      solution: [`${D} ≈ ${100 * a}`, `${100 * a} × ${n} = ${c.n(100 * a * n)}`], hints: [c.t("Remplace la distance par la centaine la plus proche.", "Replace the distance by the closest hundred.")],
    };
  }
  if (d === 2) {
    const p = r.int(2, 6), k = r.int(3, 9), T = 100 * p * k + r.nz(-40, 40), P = 100 * p + r.nz(-30, 30);
    return {
      statement: c.t(`Un camionneur de Ngaoundéré doit parcourir ${c.n(T)} km en tout, à environ ${P} km par jour.`, `A lorry driver from Ngaoundere must cover ${c.n(T)} km in all, at about ${P} km per day.`),
      question: c.t("Arrondis les deux nombres à la centaine près : estime le nombre de jours de route.", "Round both numbers to the nearest hundred: estimate the number of days of driving."), input: "number", spec: num(k),
      solution: [`${c.n(T)} ≈ ${c.n(100 * p * k)}`, `${P} ≈ ${100 * p}`, `${c.n(100 * p * k)} ÷ ${100 * p} = ${k}`], hints: [c.t("Une division se fait de tête avec des nombres ronds.", "A division is easy in your head with round numbers.")],
    };
  }
  const a = r.int(2, 9), D = 100 * a + r.nz(-30, 30), b = r.int(2, 6), T = 10 * b + r.nz(-3, 3), m = 1000 * a * b;
  return {
    statement: c.t(`Une agence de voyages fait des trajets de ${D} km, avec ${T} trajets chaque mois.`, `A bus company runs trips of ${D} km, with ${T} trips each month.`),
    question: c.t("Arrondis la distance à la centaine près et le nombre de trajets à la dizaine près : estime la distance parcourue en un mois, puis en un an (12 mois).", "Round the distance to the nearest hundred and the number of trips to the nearest ten: estimate the distance covered in one month, then in one year (12 months)."),
    ...multi([["m", c.t("Un mois (km)", "One month (km)"), num(m)], ["a", c.t("Un an (km)", "One year (km)"), num(12 * m)]]),
    solution: [`${D} ≈ ${100 * a}`, `${T} ≈ ${10 * b}`, `${100 * a} × ${10 * b} = ${c.n(m)}`, `${c.n(m)} × 12 = ${c.n(12 * m)}`], hints: [c.t("Estime d'abord un mois, puis multiplie par 12.", "Estimate one month first, then multiply by 12.")],
  };
};

/** Pesées à la coopérative : arrondir un décimal à l'unité, au dixième, estimer une somme. */
const pesee: Case = (r, d, c) => {
  const tenth = () => r.pick([1, 2, 3, 4, 6, 7, 8, 9]), rk = (m: number) => Math.floor(m / 10) + (m % 10 > 5 ? 1 : 0);
  if (d === 1) {
    const a = r.int(20, 90), t = tenth(), v = t < 5 ? a : a + 1;
    return {
      statement: c.t(`Dans une coopérative de cacao de Mbalmayo, un sac pèse ${dc(c, 10 * a + t, 10)} kg.`, `At a cocoa cooperative in Mbalmayo, a bag weighs ${dc(c, 10 * a + t, 10)} kg.`),
      question: c.t("Arrondis cette masse au kilogramme près.", "Round this mass to the nearest kilogram."), input: "number",
      spec: num(v, { pit: [[t < 5 ? a + 1 : a, t < 5 ? c.t("Le chiffre des dixièmes est inférieur à 5 : on garde l'unité.", "The tenths digit is less than 5: keep the same whole number.") : c.t("Le chiffre des dixièmes est 5 ou plus : on monte à l'unité suivante.", "The tenths digit is 5 or more: go up to the next whole number.")]] }),
      solution: [c.t(`Chiffre des dixièmes : ${t}.`, `Tenths digit: ${t}.`), c.t(`L'arrondi est ${v} kg.`, `The rounded mass is ${v} kg.`)], hints: [c.t("Regarde seulement le chiffre juste après la virgule.", "Look only at the digit just after the decimal point.")],
    };
  }
  if (d === 2) {
    const a = r.int(1, 9), u = 10 * r.int(0, 9) + tenth(), v = 100 * a + u, low = Math.floor(v / 10), up = rk(v);
    return {
      statement: c.t(`Un échantillon de fèves de la coopérative pèse ${dc(c, v, 100)} kg.`, `A sample of cocoa beans from the cooperative weighs ${dc(c, v, 100)} kg.`),
      question: c.t("Arrondis cette masse au dixième de kilogramme près.", "Round this mass to the nearest tenth of a kilogram."), input: "number",
      spec: num(q(up, 10), { decimal: true, pit: [[q(up === low ? low + 1 : low, 10), c.t("Regarde le chiffre des centièmes : 5 ou plus, on monte.", "Look at the hundredths digit: 5 or more, go up.")]] }),
      solution: [c.t(`Chiffre des centièmes : ${u % 10}.`, `Hundredths digit: ${u % 10}.`), c.t(`L'arrondi au dixième est ${dc(c, up, 10)} kg.`, `Rounded to the tenth: ${dc(c, up, 10)} kg.`)], hints: [c.t("Pour arrondir au dixième, on regarde le chiffre des centièmes.", "To round to the tenth, look at the hundredths digit.")],
    };
  }
  const ms = [0, 1, 2].map(() => 10 * r.int(40, 70) + tenth()), est = sumOf(ms.map(rk)), ex = sumOf(ms);
  return {
    statement: c.t(`À la coopérative, trois sacs pèsent ${and(c, ms.map((m) => `${dc(c, m, 10)} kg`))}.`, `At the cooperative, three bags weigh ${and(c, ms.map((m) => `${dc(c, m, 10)} kg`))}.`),
    question: c.t("Arrondis chaque masse au kilogramme près et additionne pour estimer le total ; puis donne le total exact.", "Round each mass to the nearest kilogram and add them to estimate the total; then give the exact total."),
    ...multi([["e", c.t("Estimation (kg)", "Estimate (kg)"), num(est)], ["x", c.t("Total exact (kg)", "Exact total (kg)"), num(q(ex, 10), { decimal: true })]]),
    solution: [ms.map((m) => `${dc(c, m, 10)} ≈ ${rk(m)}`).join(c.t(" ; ", "; ")), c.t(`Estimation : ${est} kg`, `Estimate: ${est} kg`), c.t(`Total exact : ${dc(c, ex, 10)} kg`, `Exact total: ${dc(c, ex, 10)} kg`)],
    hints: [c.t("Additionne les décimaux en alignant les virgules.", "Add the decimals with the decimal points lined up.")],
  };
};

// ───────────────────────── Décimaux : comparer et ranger ─────────────────────────
const people = (c: Ctx, ns: readonly string[], vs: readonly number[], den: number, unit: string) => and(c, ns.map((n, k) => `${n} ${dc(c, vs[k]!, den)} ${unit}`));
const rankAsc = (vs: readonly number[]) => [...vs.keys()].sort((a, b) => vs[a]! - vs[b]!);

/** Course de 100 m : le plus petit temps gagne. */
const course: Case = (r, d, c) => {
  const k = d + 2, ns = r.shuffle(WHO).slice(0, k);
  const ts = uniq(k, () => (d === 1 ? 10 * r.int(115, 135) : r.pick([true, false]) ? 10 * r.int(120, 129) : r.int(1201, 1299)));
  const o = rankAsc(ts), st = c.t(`À la course de 100 m de la fête du sport d'Ebolowa, les temps sont : ${people(c, ns, ts, 100, "s")}.`, `In the 100 m race on sports day in Ebolowa, the times are: ${people(c, ns, ts, 100, "s")}.`);
  const sol = o.map((i) => `${ns[i]} ${dc(c, ts[i]!, 100)}`).join("  <  ");
  const hint = c.t("Compare la partie entière, puis les dixièmes, puis les centièmes : 12,4 = 12,40.", "Compare the whole part, then the tenths, then the hundredths: 12.4 = 12.40.");
  if (d === 1) return {
    statement: st, question: c.t("Qui gagne la course (le plus petit temps) ?", "Who wins the race (the shortest time)?"),
    ...choice(r, ns[o[0]!]!, [[ns[o[2]!]!, c.t("C'est le temps le plus long : le plus lent.", "That is the longest time: the slowest runner.")], [ns[o[1]!]!, c.t("Compare les dixièmes : ce temps est plus grand.", "Compare the tenths: this time is bigger.")]]),
    solution: [sol, c.t(`${ns[o[0]!]} gagne.`, `${ns[o[0]!]} wins.`)], hints: [hint],
  };
  if (d === 2) return {
    statement: st, question: c.t("Qui arrive deuxième ?", "Who comes second?"),
    ...choice(r, ns[o[1]!]!, [[ns[o[0]!]!, c.t("C'est le vainqueur : le plus petit temps.", "That is the winner: the shortest time.")], [ns[o[2]!]!, c.t("Ce temps est plus grand : il arrive après.", "This time is bigger: this runner comes later.")], [ns[o[3]!]!, c.t("C'est le dernier : le temps le plus long.", "That is the last runner: the longest time.")]]),
    solution: [sol, c.t(`Deuxième : ${ns[o[1]!]}.`, `Second: ${ns[o[1]!]}.`)], hints: [hint],
  };
  const s = o.map((i) => ts[i]!), gaps = [...s.keys()].filter((i) => i > 0 && s[i]! - s[i - 1]! >= 2);
  const R = gaps.length ? (() => { const i = r.pick(gaps); return r.int(s[i - 1]! + 1, s[i]! - 1); })() : s[k - 1]! + 1;
  const beat = ts.filter((t) => t < R).length, x = r.int(0, k - 1), place = ts.filter((t) => t < ts[x]!).length + 1;
  return {
    statement: `${st} ${c.t(`Le record de l'école est ${dc(c, R, 100)} s.`, `The school record is ${dc(c, R, 100)} s.`)}`,
    question: c.t(`Combien de coureurs battent le record, et à quelle place arrive ${ns[x]} ?`, `How many runners beat the record, and in which place does ${ns[x]} finish?`),
    ...multi([["b", c.t("Battent le record", "Beat the record"), num(beat)], ["p", "Place", num(place)]]),
    solution: [sol, c.t(`Temps inférieurs à ${dc(c, R, 100)} s : ${beat}.`, `Times below ${dc(c, R, 100)} s: ${beat}.`), c.t(`${ns[x]} est à la place ${place}.`, `${ns[x]} is in place ${place}.`)],
    hints: [hint, c.t("Battre le record, c'est courir en MOINS de temps.", "Beating the record means running in LESS time.")],
  };
};

/** Saut en longueur : le plus grand saut gagne ; quel saut donnerait la deuxième place ? */
const saut: Case = (r, d, c) => {
  const k = d === 1 ? 3 : 4, ns = r.shuffle(WHO).slice(0, k);
  let js: number[];
  do js = uniq(k, () => (r.pick([true, false]) ? 10 * r.int(38, 56) : r.int(380, 560))); while (d === 3 && [...js].sort((a, b) => b - a).some((v, i, s) => i > 0 && s[i - 1]! - v < 3));
  const o = rankAsc(js).reverse(), st = c.t(`Aux jeux interscolaires de Bertoua, les résultats du saut en longueur sont : ${people(c, ns, js, 100, "m")}.`, `At the inter-school games in Bertoua, the long jump results are: ${people(c, ns, js, 100, "m")}.`);
  const sol = o.map((i) => `${ns[i]} ${dc(c, js[i]!, 100)}`).join("  >  "), hint = c.t("Écris tous les nombres avec deux décimales : 4,5 = 4,50.", "Write every number with two decimal places: 4.5 = 4.50.");
  if (d === 1) return {
    statement: st, question: c.t("Qui gagne (le saut le plus long) ?", "Who wins (the longest jump)?"),
    ...choice(r, ns[o[0]!]!, [[ns[o[2]!]!, c.t("C'est le saut le plus court.", "That is the shortest jump.")], [ns[o[1]!]!, c.t("Compare les dixièmes : ce saut est plus court.", "Compare the tenths: this jump is shorter.")]]),
    solution: [sol, c.t(`${ns[o[0]!]} gagne.`, `${ns[o[0]!]} wins.`)], hints: [hint],
  };
  if (d === 2) return {
    statement: st, question: c.t("Qui finit troisième ?", "Who finishes third?"),
    ...choice(r, ns[o[2]!]!, [[ns[o[0]!]!, c.t("C'est le premier.", "That is first place.")], [ns[o[1]!]!, c.t("C'est le deuxième.", "That is second place.")], [ns[o[3]!]!, c.t("C'est le dernier.", "That is last place.")]]),
    solution: [sol, c.t(`Troisième : ${ns[o[2]!]}.`, `Third: ${ns[o[2]!]}.`)], hints: [hint],
  };
  const [a1, a2, a3, a4] = o.map((i) => js[i]!) as [number, number, number, number], m = (v: number) => `${dc(c, v, 100)} m`;
  return {
    statement: st, question: c.t("Un dernier sauteur doit encore sauter. Quel saut le placerait exactement deuxième ?", "One last jumper has still to jump. Which jump would put this jumper exactly in second place?"),
    ...choice(r, m(a2 + r.int(1, a1 - a2 - 1)), [[m(a1 + r.int(1, 20)), c.t("Ce saut dépasse le premier : première place.", "This jump beats the leader: first place.")], [m(a3 + r.int(1, a2 - a3 - 1)), c.t("Ce saut est plus court que le deuxième : troisième place.", "This jump is shorter than the second one: third place.")], [m(a4 - r.int(1, 20)), c.t("C'est le plus court de tous : dernière place.", "That is the shortest of all: last place.")]]),
    solution: [sol, c.t(`Pour être deuxième, il faut sauter plus que ${m(a2)} et moins que ${m(a1)}.`, `To be second, the jump must be longer than ${m(a2)} and shorter than ${m(a1)}.`)], hints: [hint, c.t("Le saut cherché est entre le premier et le deuxième.", "The jump you want lies between the first and the second.")],
  };
};

/** Droite graduée au tableau : nombres entre deux décimaux. */
const regle: Case = (r, d, c) => {
  const u = r.int(1, 9), say = (a: number, b: number) => c.t(`Sur une droite graduée tracée au tableau, la maîtresse place les points A = ${dc(c, a, 100)} et B = ${dc(c, b, 100)}.`, `On a number line drawn on the board, the teacher marks the points A = ${dc(c, a, 100)} and B = ${dc(c, b, 100)}.`);
  if (d === 1) {
    const t = r.int(1, 8), k = r.int(1, 9), lo = 100 * u + 10 * t;
    return {
      statement: say(lo, lo + 10), question: c.t("Quel nombre est situé entre A et B ?", "Which number lies between A and B?"),
      ...choice(r, dc(c, lo + k, 100), [[dc(c, 100 * u + t, 100), c.t("Ce nombre a 0 dixième : il est plus petit que A.", "This number has 0 tenths: it is smaller than A.")], [dc(c, lo + 10 + k, 100), c.t("Ce nombre est plus grand que B.", "This number is bigger than B.")], [dc(c, lo - 10 + k, 100), c.t("Ce nombre est plus petit que A.", "This number is smaller than A.")]]),
      solution: [`${dc(c, lo, 100)} = ${c.t(`${u},${t}0`, `${u}.${t}0`)}`, `${dc(c, lo, 100)} < ${dc(c, lo + k, 100)} < ${dc(c, lo + 10, 100)}`], hints: [c.t("Écris A et B avec deux décimales, puis cherche entre les deux.", "Write A and B with two decimal places, then look between them.")],
    };
  }
  if (d === 2) {
    const lo = 100 * u + r.int(1, 80), g = r.int(3, 15);
    return {
      statement: say(lo, lo + g), question: c.t("Combien de nombres ayant au plus deux décimales sont strictement entre A et B ?", "How many numbers with at most two decimal places lie strictly between A and B?"), input: "number",
      spec: num(g - 1, { pit: [[g + 1, c.t("« Strictement entre » : A et B eux-mêmes ne comptent pas.", "\"Strictly between\": A and B themselves do not count.")], [g, c.t("Compte les nombres entre A et B, sans compter A ni B.", "Count the numbers between A and B, without A or B.")]] }),
      solution: [c.t(`On compte en centièmes : de ${dc(c, lo + 1, 100)} à ${dc(c, lo + g - 1, 100)}.`, `Count in hundredths: from ${dc(c, lo + 1, 100)} to ${dc(c, lo + g - 1, 100)}.`), `${g} − 1 = ${g - 1}`], hints: [c.t("Écris A et B en centièmes et compte les centièmes entre les deux.", "Write A and B in hundredths and count the hundredths in between.")],
    };
  }
  const t = r.int(0, 7), s = r.int(t + 2, 9);
  return {
    statement: say(100 * u + 10 * t, 100 * u + 10 * s), question: c.t("Combien de nombres ayant exactement une décimale sont strictement entre A et B ? Et combien de nombres ayant au plus deux décimales ?", "How many numbers with exactly one decimal place lie strictly between A and B? And how many with at most two decimal places?"),
    ...multi([["u", c.t("Une décimale", "One decimal place"), num(s - t - 1)], ["d", c.t("Au plus deux décimales", "At most two decimal places"), num(10 * (s - t) - 1)]]),
    solution: [c.t(`Dixièmes : de ${dc(c, 10 * (10 * u + t + 1), 100)} à ${dc(c, 10 * (10 * u + s - 1), 100)}, soit ${s - t - 1}.`, `Tenths: from ${dc(c, 10 * (10 * u + t + 1), 100)} to ${dc(c, 10 * (10 * u + s - 1), 100)}, that is ${s - t - 1}.`), c.t(`Centièmes : ${10 * (s - t)} − 1 = ${10 * (s - t) - 1}.`, `Hundredths: ${10 * (s - t)} − 1 = ${10 * (s - t) - 1}.`)],
    hints: [c.t("Entre deux dixièmes voisins, il y a 9 centièmes.", "Between two neighbouring tenths there are 9 hundredths.")],
  };
};

/** Photo de classe : ranger les tailles. */
const taille: Case = (r, d, c) => {
  const k = d === 1 ? 3 : 5, ns = r.shuffle(WHO), hs = uniq(d === 3 ? k + 1 : k, () => r.int(135, 165)), o = rankAsc(hs.slice(0, k));
  const st = c.t(`Pour la photo de classe à Limbe, les tailles sont : ${people(c, ns.slice(0, k), hs, 100, "m")}.`, `For the class photo in Limbe, the heights are: ${people(c, ns.slice(0, k), hs, 100, "m")}.`);
  const sol = o.map((i) => `${ns[i]} ${dc(c, hs[i]!, 100)}`).join("  <  "), hint = c.t("Écris toutes les tailles avec deux décimales : 1,5 = 1,50.", "Write every height with two decimal places: 1.5 = 1.50.");
  if (d === 1) return {
    statement: st, question: c.t("Qui est le plus grand ?", "Who is the tallest?"),
    ...choice(r, ns[o[2]!]!, [[ns[o[0]!]!, c.t("C'est le plus petit.", "That is the shortest.")], [ns[o[1]!]!, c.t("Un nombre plus long n'est pas forcément plus grand.", "A number with more digits is not always bigger.")]]),
    solution: [sol], hints: [hint],
  };
  if (d === 2) return {
    statement: st, question: c.t("Ils se rangent du plus petit au plus grand. Qui est au milieu de la rangée ?", "They line up from shortest to tallest. Who stands in the middle of the line?"),
    ...choice(r, ns[o[2]!]!, [[ns[o[0]!]!, c.t("C'est le premier de la rangée.", "That is the first in the line.")], [ns[o[4]!]!, c.t("C'est le dernier de la rangée.", "That is the last in the line.")], [ns[o[1]!]!, c.t("Le milieu de 5, c'est la 3e place.", "The middle of 5 is the 3rd place.")]]),
    solution: [sol, c.t(`Au milieu : ${ns[o[2]!]}.`, `In the middle: ${ns[o[2]!]}.`)], hints: [hint],
  };
  const x = ns[k]!, H = hs[k]!, place = hs.slice(0, k).filter((h) => h < H).length + 1;
  return {
    statement: `${st} ${c.t(`Un nouvel élève, ${x}, mesure ${dc(c, H, 100)} m.`, `A new pupil, ${x}, is ${dc(c, H, 100)} m tall.`)}`,
    question: c.t(`${x} rejoint la rangée, du plus petit au plus grand. À quelle place se met ${x}, en comptant depuis le plus petit ?`, `${x} joins the line from shortest to tallest. In which place does ${x} stand, counting from the shortest?`), input: "number",
    spec: num(place, { pit: [[k + 2 - place, c.t("Compte depuis le plus petit, pas depuis le plus grand.", "Count from the shortest, not from the tallest.")]] }),
    solution: [sol, c.t(`${place - 1} élève(s) plus petit(s) que ${dc(c, H, 100)} m : ${x} est à la place ${place}.`, `Pupils shorter than ${dc(c, H, 100)} m: ${place - 1}, so ${x} is in place ${place}.`)], hints: [hint, c.t("Compte combien sont plus petits, puis ajoute 1.", "Count how many are shorter, then add 1.")],
  };
};

// ───────────────────────── Numération ─────────────────────────
const UNITS = [1_000_000, 100_000, 10_000, 1_000, 100] as const;
const money = (c: Ctx, n: number, u: number) => (u >= 100_000 ? c.t(`${n} liasse${n > 1 ? "s" : ""} de ${c.fcfa(u)}`, `${n} bundle${n > 1 ? "s" : ""} of ${c.fcfa(u)}`) : u >= 1000 ? c.t(`${n} billet${n > 1 ? "s" : ""} de ${c.fcfa(u)}`, `${n} note${n > 1 ? "s" : ""} of ${c.fcfa(u)}`) : c.t(`${n} pièce${n > 1 ? "s" : ""} de ${c.fcfa(u)}`, `${n} coin${n > 1 ? "s" : ""} of ${c.fcfa(u)}`));

/** Une tontine compte son argent : décomposer et recomposer un grand nombre. */
const tontine: Case = (r, d, c) => {
  const group = c.t("Une tontine de Bafoussam", "A njangi group in Bafoussam");
  if (d < 3) {
    const us = r.shuffle([0, 1, 2, 3, 4]).slice(0, 3).sort((a, b) => a - b).map((i) => UNITS[i]!), big = r.int(0, 2);
    const ns = us.map((_, k) => (d === 2 && k === big ? r.int(10, 25) : r.int(1, 9))), tot = sumOf(us.map((u, k) => u * ns[k]!));
    return {
      statement: c.t(`${group} compte son argent : ${and(c, us.map((u, k) => money(c, ns[k]!, u)))}.`, `${group} counts its money: ${and(c, us.map((u, k) => money(c, ns[k]!, u)))}.`),
      question: c.t("Combien d'argent y a-t-il en tout, en FCFA ?", "How much money is there in all, in FCFA?"), input: "number",
      spec: num(tot, { pit: [[Number(ns.join("")), c.t("Chaque chiffre doit aller à son rang : des zéros manquent.", "Each digit must go in its own place: zeros are missing.")]] }),
      solution: [...us.map((u, k) => `${ns[k]} × ${c.n(u)} = ${c.n(ns[k]! * u)}`), `${us.map((u, k) => c.n(ns[k]! * u)).join(" + ")} = ${c.n(tot)}`], hints: [c.t("Calcule chaque paquet, puis additionne.", "Work out each pile, then add.")],
    };
  }
  const a = r.int(1, 9), b = r.int(1, 99), cc = r.int(1, 99), N = a * 1_000_000 + b * 10_000 + cc * 100;
  return {
    statement: c.t(`${group} doit verser ${c.fcfa(N)}, en liasses de ${c.fcfa(1_000_000)}, billets de ${c.fcfa(10_000)} et pièces de ${c.fcfa(100)}.`, `${group} must pay out ${c.fcfa(N)}, using bundles of ${c.fcfa(1_000_000)}, notes of ${c.fcfa(10_000)} and coins of ${c.fcfa(100)}.`),
    question: c.t("Avec le plus de liasses possible, puis le plus de billets possible, et des pièces pour le reste : combien de chaque ?", "With as many bundles as possible, then as many notes as possible, and coins for the rest, how many of each are needed?"),
    ...multi([["l", c.t("Liasses", "Bundles"), num(a)], ["b", c.t("Billets", "Notes"), num(b)], ["p", c.t("Pièces", "Coins"), num(cc)]]),
    solution: [c.t(`${c.n(N)} contient ${a} millions entiers.`, `${c.n(N)} holds ${a} whole millions.`), c.t(`Reste ${c.n(N - a * 1_000_000)} : ${b} fois ${c.n(10_000)}.`, `${c.n(N - a * 1_000_000)} is left: ${b} times ${c.n(10_000)}.`), c.t(`Reste ${c.n(cc * 100)} : ${cc} pièces de 100.`, `${c.n(cc * 100)} is left: ${cc} coins of 100.`)],
    hints: [c.t("Lis le nombre par tranches de trois chiffres.", "Read the number in groups of three digits.")],
  };
};

/** Recensement : comparer des populations, valeur d'un chiffre selon son rang. */
const recensement: Case = (r, d, c) => {
  const T = (k: number) => c.t(`La ville ${"ABCD"[k]}`, `Town ${"ABCD"[k]}`), sep = c.t(" ; ", "; ");
  if (d < 3) {
    const k = d === 1 ? 3 : 4, lead = r.int(1, 8) * 100_000;
    const vs = d === 1 ? uniq(3, () => lead + r.int(0, 99_999)) : r.shuffle([...uniq(3, () => r.int(500_000, 999_999)), r.int(1_000_000, 1_099_999)]);
    const list = vs.map((v, i) => `${c.t(`ville ${"ABCD"[i]}`, `Town ${"ABCD"[i]}`)} ${c.n(v)}`).join(sep), o = rankAsc(vs);
    const st = c.t(`Dans un exercice de géographie, ${k} villes ont ces populations : ${list}.`, `In a geography exercise, ${k} towns have these populations: ${list}.`);
    const sol = o.map((i) => c.n(vs[i]!)).join("  <  ");
    if (d === 1) return {
      statement: st, question: c.t("Quelle ville a la plus grande population ?", "Which town has the largest population?"),
      ...choice(r, T(o[2]!), [[T(o[1]!), c.t("Compare chiffre à chiffre en partant de la gauche.", "Compare digit by digit from the left.")], [T(o[0]!), c.t("C'est la plus petite population.", "That is the smallest population.")]]),
      solution: [sol], hints: [c.t("Mêmes chiffres à gauche ? Compare le chiffre suivant.", "Same digits on the left? Compare the next digit.")],
    };
    const mil = vs.findIndex((v) => v >= 1_000_000);
    return {
      statement: st, question: c.t("Quelle ville a la plus petite population ?", "Which town has the smallest population?"),
      ...choice(r, T(o[0]!), [[T(mil), c.t("Ce nombre a 7 chiffres : il dépasse le million, c'est le plus grand.", "This number has 7 digits: it is over a million, the largest.")], [T(o[1]!), c.t("Compare chiffre à chiffre : celui-ci est plus grand.", "Compare digit by digit: this one is bigger.")]]),
      solution: [c.t("D'abord le nombre de chiffres, puis chiffre à chiffre.", "First the number of digits, then digit by digit."), sol], hints: [c.t("Un nombre qui a plus de chiffres est plus grand.", "A number with more digits is bigger.")],
    };
  }
  const D = r.int(1, 9), p1 = r.int(2, 6), p2 = r.int(0, p1 - 1);
  const other = (p: number) => { let x: number; do x = r.int(p === 6 ? 1 : 0, 9); while (x === D); return x; };
  const ds = Array.from({ length: 7 }, (_, p) => (p === p1 || p === p2 ? D : other(p)));
  const N = ds.reduce((s, x, p) => s + x * 10 ** p, 0), v1 = D * 10 ** p1, v2 = D * 10 ** p2, f = 10 ** (p1 - p2);
  return {
    statement: c.t(`Dans un exercice de géographie, la ville A compte ${c.n(N)} habitants.`, `In a geography exercise, Town A has a population of ${c.n(N)}.`),
    question: c.t(`Le chiffre ${D} apparaît deux fois. Combien vaut le ${D} de gauche, et combien de fois vaut-il plus que le ${D} de droite ?`, `The digit ${D} appears twice. What is the value of the left ${D}, and how many times greater is it than the value of the right ${D}?`),
    ...multi([["v", c.t(`Valeur du ${D} de gauche`, `Value of the left ${D}`), num(v1)], ["f", c.t("Combien de fois plus", "How many times greater"), num(f, { pit: [[p1 - p2, c.t("C'est le nombre de rangs d'écart. Chaque rang multiplie par 10.", "That is the number of places between them. Each place multiplies by 10.")]] })]]),
    solution: [c.t(`Le ${D} de gauche vaut ${c.n(v1)}, celui de droite ${c.n(v2)}.`, `The left ${D} is worth ${c.n(v1)}, the right one ${c.n(v2)}.`), `${c.n(v1)} ÷ ${c.n(v2)} = ${c.n(f)}`],
    hints: [c.t("Chaque rang vers la gauche multiplie la valeur par 10.", "Each place to the left multiplies the value by 10.")],
  };
};

/** Compteur d'un stade : nombre suivant, complément au million, retenues. */
const stade: Case = (r, d, c) => {
  const at = (N: number) => c.t(`Au stade de Japoma, à Douala, le compteur des entrées affiche ${c.n(N)} spectateurs.`, `At the Japoma stadium in Douala, the turnstile counter shows ${c.n(N)} spectators.`);
  if (d === 1) {
    const N = r.int(10, 99) * 1000 - r.int(1, 9), m = 1000 - (N % 1000) + r.int(0, 9);
    return {
      statement: at(N), question: c.t(`${m} spectateurs de plus entrent. Qu'affiche le compteur maintenant ?`, `${m} more spectators come in. What does the counter show now?`), input: "number", spec: num(N + m),
      solution: [`${c.n(N)} + ${m} = ${c.n(N + m)}`], hints: [c.t("Quand on dépasse 999, on passe au millier suivant.", "When you go past 999, you move on to the next thousand.")],
    };
  }
  if (d === 2) {
    const M = r.int(1, 9), x = r.int(1, 999) * 100, N = M * 1_000_000 - x;
    return {
      statement: at(N), question: c.t(`Combien de spectateurs faut-il encore pour que le compteur affiche ${c.n(M * 1_000_000)} ?`, `How many more spectators are needed for the counter to show ${c.n(M * 1_000_000)}?`), input: "number", spec: num(x),
      solution: [`${c.n(M * 1_000_000)} − ${c.n(N)} = ${c.n(x)}`], hints: [c.t("Complète d'abord jusqu'au millier, puis jusqu'au million.", "Fill up to the next thousand first, then up to the million.")],
    };
  }
  const N = r.int(100_000, 2_999_999), k = r.int(1, 9), m = r.int(1, 9), M = N + 1000 * k + 100 * m, dig = Math.floor(M / 10_000) % 10;
  return {
    statement: at(N), question: c.t(`Puis ${k} groupes de 1 000 et ${m} groupes de 100 entrent. Qu'affiche le compteur, et quel est alors son chiffre des dizaines de mille ?`, `Then ${k} groups of 1,000 and ${m} groups of 100 come in. What does the counter show, and what is its ten thousands digit then?`),
    ...multi([["n", c.t("Compteur", "Counter"), num(M)], ["c", c.t("Chiffre des dizaines de mille", "Ten thousands digit"), num(dig, { pit: [[Math.floor(N / 10_000) % 10, c.t("C'était le chiffre avant l'entrée des groupes : vérifie les retenues.", "That was the digit before the groups came in: check the carries.")]] })]]),
    solution: [`${c.n(N)} + ${c.n(1000 * k)} + ${100 * m} = ${c.n(M)}`, c.t(`Chiffre des dizaines de mille : ${dig}.`, `Ten thousands digit: ${dig}.`)], hints: [c.t("Ajoute les milliers au rang des milliers, les centaines au rang des centaines, avec les retenues.", "Add the thousands in the thousands place and the hundreds in the hundreds place, with the carries.")],
  };
};

/** Tombola : former des nombres avec des chiffres donnés. */
const perms = (ds: readonly number[]): number[] => (ds.length === 1 ? [ds[0]!] : ds.flatMap((x, i) => perms(ds.filter((_, j) => j !== i)).map((p) => x * 10 ** (ds.length - 1) + p)));
const tombola: Case = (r, d, c) => {
  let ds: number[];
  do ds = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, d === 1 ? 4 : 5); while (d > 1 && (!ds.includes(0) || !ds.some((x) => x % 2 === 1)));
  const st = c.t(`Pour la tombola de la fête de l'école à Kumba, chaque numéro de billet utilise les chiffres ${and(c, ds.map(String))}, chacun une seule fois.`, `For the school fair raffle in Kumba, each ticket number uses the digits ${and(c, ds.map(String))}, each exactly once.`);
  const L = ds.length, ok = perms(ds).filter((n) => n >= 10 ** (L - 1)), desc = [...ds].sort((a, b) => b - a), asc = [...ds].sort((a, b) => a - b);
  const zero = c.t("Un nombre ne commence pas par 0.", "A number cannot start with 0.");
  if (d === 1) return {
    statement: st, question: c.t("Quel est le plus grand numéro possible ?", "What is the largest possible ticket number?"), input: "number",
    spec: num(Math.max(...ok), { pit: [[Number(asc.join("")), c.t("C'est le plus petit : range les chiffres du plus grand au plus petit.", "That is the smallest: put the digits from largest to smallest.")]] }),
    solution: [c.t(`On place les chiffres du plus grand au plus petit : ${desc.join(", ")}.`, `Place the digits from largest to smallest: ${desc.join(", ")}.`), c.n(Math.max(...ok))], hints: [c.t("Le plus grand chiffre va au rang le plus fort.", "The largest digit goes in the highest place.")],
  };
  if (d === 2) return {
    statement: st, question: c.t("Quel est le plus petit numéro possible ? (Un nombre ne commence pas par 0.)", "What is the smallest possible ticket number? (A number cannot start with 0.)"), input: "number",
    spec: num(Math.min(...ok), { pit: [[Number(asc.join("")), c.t(`${zero} Mets le plus petit chiffre non nul en tête.`, `${zero} Put the smallest digit that is not 0 first.`)]] }),
    solution: [c.t("En tête, le plus petit chiffre non nul ; puis les autres dans l'ordre croissant.", "First the smallest digit that is not 0, then the others in increasing order."), c.n(Math.min(...ok))], hints: [zero],
  };
  const ev = Math.min(...ok.filter((n) => n % 2 === 0)), od = Math.max(...ok.filter((n) => n % 2 === 1));
  return {
    statement: st, question: c.t("Quel est le plus petit numéro pair, et le plus grand numéro impair ?", "What is the smallest even ticket number, and the largest odd ticket number?"),
    ...multi([["p", c.t("Plus petit pair", "Smallest even"), num(ev)], ["i", c.t("Plus grand impair", "Largest odd"), num(od)]]),
    solution: [c.t(`Pair : le chiffre des unités est pair. Le plus petit : ${c.n(ev)}.`, `Even: the units digit is even. The smallest: ${c.n(ev)}.`), c.t(`Impair : le chiffre des unités est impair. Le plus grand : ${c.n(od)}.`, `Odd: the units digit is odd. The largest: ${c.n(od)}.`)],
    hints: [c.t("Choisis d'abord le chiffre des unités, puis range les autres.", "Choose the units digit first, then place the others."), zero],
  };
};

// ───────────────────────── Commerce ─────────────────────────
/** Poissonnière de Kribi : prix de revient, prix de vente voulu, poissons perdus. */
const poisson: Case = (r, d, c) => {
  const at = c.t("Sur la plage de Kribi, une poissonnière", "At Kribi beach, a fish seller"), I = 250 * r.int(2, 8);
  if (d < 3) {
    const B = 500 * r.int(10, 60), T = 250 * r.int(2, 8), G = 500 * r.int(2, 20);
    if (d === 1) return {
      statement: c.t(`${at} achète une bassine de poissons à ${c.fcfa(B)} et paie ${c.fcfa(I)} de glace.`, `${at} buys a basin of fish for ${c.fcfa(B)} and pays ${c.fcfa(I)} for ice.`),
      question: c.t("Quel est le prix de revient de la bassine, en FCFA ?", "What is the cost price of the basin of fish, in FCFA?"), input: "number",
      spec: num(B + I, { pit: [[B, c.t("Prix de revient = prix d'achat + frais : ajoute la glace.", "Cost price = buying price + expenses: add the ice.")], [B - I, c.t("Les frais s'ajoutent au prix d'achat.", "Expenses are added to the buying price.")]] }),
      solution: [`${c.n(B)} + ${c.n(I)} = ${c.n(B + I)}`], hints: [c.t("Prix de revient = prix d'achat + frais.", "Cost price = buying price + expenses.")],
    };
    return {
      statement: c.t(`${at} achète une bassine de poissons à ${c.fcfa(B)}, paie ${c.fcfa(I)} de glace et ${c.fcfa(T)} de taxi.`, `${at} buys a basin of fish for ${c.fcfa(B)}, pays ${c.fcfa(I)} for ice and ${c.fcfa(T)} for the taxi.`),
      question: c.t(`Elle veut gagner ${c.fcfa(G)}. À quel prix doit-elle vendre toute la bassine ?`, `The seller wants a profit of ${c.fcfa(G)}. At what price must the whole basin be sold?`), input: "number",
      spec: num(B + I + T + G, { pit: [[B + G, c.t("Tu as oublié les frais : ils font partie du prix de revient.", "You forgot the expenses: they are part of the cost price.")], [B + I + T - G, c.t("Le bénéfice s'ajoute au prix de revient.", "The profit is added to the cost price.")]] }),
      solution: [c.t(`Prix de revient : ${c.n(B)} + ${c.n(I)} + ${c.n(T)} = ${c.n(B + I + T)}.`, `Cost price: ${c.n(B)} + ${c.n(I)} + ${c.n(T)} = ${c.n(B + I + T)}.`), c.t(`Prix de vente : ${c.n(B + I + T)} + ${c.n(G)} = ${c.n(B + I + T + G)}.`, `Selling price: ${c.n(B + I + T)} + ${c.n(G)} = ${c.n(B + I + T + G)}.`)],
      hints: [c.t("Prix de vente = prix de revient + bénéfice.", "Selling price = cost price + profit.")],
    };
  }
  let n: number, u: number, m: number, s: number;
  do { n = r.int(20, 60); u = 50 * r.int(4, 12); m = r.int(2, 6); s = u + 50 * r.int(2, 8); } while ((n - m) * s <= n * u + I);
  const B = n * u, V = (n - m) * s;
  return {
    statement: c.t(`${at} achète ${n} poissons pour ${c.fcfa(B)} en tout et paie ${c.fcfa(I)} de glace. ${m} poissons s'abîment et sont jetés. Les autres sont vendus ${c.fcfa(s)} pièce.`, `${at} buys ${n} fish for ${c.fcfa(B)} in all and pays ${c.fcfa(I)} for ice. ${m} fish go bad and are thrown away. The others are sold for ${c.fcfa(s)} each.`),
    question: c.t("Combien rapporte la vente, et quel est le bénéfice ?", "How much does the sale bring in, and what is the profit?"),
    ...multi([["v", c.t("Vente (FCFA)", "Sales (FCFA)"), num(V, { pit: [[n * s, c.t("Les poissons jetés ne sont pas vendus.", "The fish thrown away are not sold.")]] })], ["b", c.t("Bénéfice (FCFA)", "Profit (FCFA)"), num(V - B - I)]]),
    solution: [c.t(`Poissons vendus : ${n} − ${m} = ${n - m}.`, `Fish sold: ${n} − ${m} = ${n - m}.`), `${n - m} × ${c.n(s)} = ${c.n(V)}`, c.t(`Bénéfice : ${c.n(V)} − ${c.n(B)} − ${c.n(I)} = ${c.n(V - B - I)}.`, `Profit: ${c.n(V)} − ${c.n(B)} − ${c.n(I)} = ${c.n(V - B - I)}.`)],
    hints: [c.t("Les poissons jetés ont été payés mais ne rapportent rien.", "The fish thrown away were paid for but bring in nothing.")],
  };
};

/** Couturière : tissu au mètre, fournitures, prix d'une robe. */
const couture: Case = (r, d, c) => {
  const l = r.int(2, 4), p = 250 * r.int(4, 12), f = 100 * r.int(3, 10), one = l * p + f, S = one + 500 * r.int(2, 12), k = d === 1 ? 1 : r.int(3, 8), G = k * (S - one);
  const at = c.t("Une couturière de Bamenda", "A tailor in Bamenda"), hint = c.t("Prix de revient d'une robe = tissu + fournitures.", "Cost price of a dress = cloth + thread and buttons.");
  if (d === 1) return {
    statement: c.t(`${at} achète ${l} m de tissu à ${c.fcfa(p)} le mètre et ${c.fcfa(f)} de fil et de boutons pour coudre une robe, vendue ${c.fcfa(S)}.`, `${at} buys ${l} m of cloth at ${c.fcfa(p)} per metre and ${c.fcfa(f)} of thread and buttons to sew one dress, sold for ${c.fcfa(S)}.`),
    question: c.t("Quel est le bénéfice sur la robe, en FCFA ?", "What is the profit on the dress, in FCFA?"), input: "number",
    spec: num(S - one, { pit: [[S - l * p, c.t("Le fil et les boutons font partie du prix de revient.", "The thread and buttons are part of the cost price.")], [S - p - f, c.t(`Le tissu coûte ${l} × ${c.n(p)}, pas ${c.n(p)}.`, `The cloth costs ${l} × ${c.n(p)}, not ${c.n(p)}.`)]] }),
    solution: [c.t(`Tissu : ${l} × ${c.n(p)} = ${c.n(l * p)}.`, `Cloth: ${l} × ${c.n(p)} = ${c.n(l * p)}.`), c.t(`Prix de revient : ${c.n(l * p)} + ${c.n(f)} = ${c.n(one)}.`, `Cost price: ${c.n(l * p)} + ${c.n(f)} = ${c.n(one)}.`), c.t(`Bénéfice : ${c.n(S)} − ${c.n(one)} = ${c.n(S - one)}.`, `Profit: ${c.n(S)} − ${c.n(one)} = ${c.n(S - one)}.`)],
    hints: [hint],
  };
  const st = c.t(`${at} achète ${k * l} m de tissu à ${c.fcfa(p)} le mètre pour coudre ${k} robes, et dépense ${c.fcfa(f)} de fil et de boutons par robe.`, `${at} buys ${k * l} m of cloth at ${c.fcfa(p)} per metre to sew ${k} dresses, and spends ${c.fcfa(f)} on thread and buttons for each dress.`);
  const cost = k * one, lines = [c.t(`Tissu : ${k * l} × ${c.n(p)} = ${c.n(k * l * p)}.`, `Cloth: ${k * l} × ${c.n(p)} = ${c.n(k * l * p)}.`), c.t(`Fournitures : ${k} × ${c.n(f)} = ${c.n(k * f)}.`, `Thread and buttons: ${k} × ${c.n(f)} = ${c.n(k * f)}.`), c.t(`Prix de revient : ${c.n(cost)}.`, `Cost price: ${c.n(cost)}.`)];
  if (d === 2) return {
    statement: `${st} ${c.t(`Chaque robe est vendue ${c.fcfa(S)}.`, `Each dress is sold for ${c.fcfa(S)}.`)}`,
    question: c.t(`Quel est le bénéfice total sur les ${k} robes ?`, `What is the total profit on the ${k} dresses?`), input: "number",
    spec: num(G, { pit: [[k * S - k * l * p - f, c.t("Les fournitures se paient pour chaque robe.", "Thread and buttons are paid for each dress.")], [S - one, c.t("C'est le bénéfice sur UNE robe.", "That is the profit on ONE dress.")]] }),
    solution: [...lines, c.t(`Vente : ${k} × ${c.n(S)} = ${c.n(k * S)}.`, `Sales: ${k} × ${c.n(S)} = ${c.n(k * S)}.`), `${c.n(k * S)} − ${c.n(cost)} = ${c.n(G)}`], hints: [hint],
  };
  return {
    statement: st, question: c.t(`Pour gagner ${c.fcfa(G)} en tout sur les ${k} robes, à quel prix doit-elle vendre chaque robe ?`, `To make a total profit of ${c.fcfa(G)} on the ${k} dresses, at what price must each dress be sold?`), input: "number",
    spec: num(S, { pit: [[q(G, k), c.t("C'est le bénéfice par robe : ajoute le prix de revient d'une robe.", "That is the profit per dress: add the cost price of one dress.")]] }),
    solution: [...lines, c.t(`Vente totale : ${c.n(cost)} + ${c.n(G)} = ${c.n(cost + G)}.`, `Total sales: ${c.n(cost)} + ${c.n(G)} = ${c.n(cost + G)}.`), `${c.n(cost + G)} ÷ ${k} = ${c.n(S)}`], hints: [hint, c.t("Total des ventes = prix de revient + bénéfice.", "Total sales = cost price + profit.")],
  };
};

/** Mécanicien : moto d'occasion, réparations, bénéfice ou perte. */
const moto: Case = (r, d, c) => {
  const at = c.t("Un mécanicien de Bafoussam", "A mechanic in Bafoussam"), B = 5000 * r.int(40, 120), R = 2500 * r.int(2, 16);
  if (d === 1) {
    const S = B - 2500 * r.int(2, 20);
    return {
      statement: c.t(`${at} achète une moto d'occasion à ${c.fcfa(B)} et la revend plus tard ${c.fcfa(S)}.`, `${at} buys a used motorbike for ${c.fcfa(B)} and later sells it for ${c.fcfa(S)}.`),
      question: c.t("Quelle est la perte, en FCFA ?", "What is the loss, in FCFA?"), input: "number",
      spec: num(B - S, { pit: [[B + S, c.t("La perte est une différence, pas une somme.", "The loss is a difference, not a sum.")]] }),
      solution: [c.t("Vendue moins cher qu'achetée : perte.", "Sold for less than it cost: a loss."), `${c.n(B)} − ${c.n(S)} = ${c.n(B - S)}`], hints: [c.t("Perte = prix d'achat − prix de vente.", "Loss = buying price − selling price.")],
    };
  }
  if (d === 2) {
    const L = 2500 * r.int(1, 10), S = B + R - L;
    return {
      statement: c.t(`${at} répare une moto d'occasion pour ${c.fcfa(R)} et la revend ${c.fcfa(S)}, avec une perte de ${c.fcfa(L)}.`, `${at} repairs a used motorbike for ${c.fcfa(R)} and sells it for ${c.fcfa(S)}, making a loss of ${c.fcfa(L)}.`),
      question: c.t("À quel prix le mécanicien avait-il acheté la moto ?", "For how much did the mechanic buy the motorbike?"), input: "number",
      spec: num(B, { pit: [[S + L, c.t("C'est le prix de revient : enlève les réparations.", "That is the cost price: take away the repairs.")], [S - L - R, c.t("Une perte veut dire que le prix de revient est PLUS grand que la vente.", "A loss means the cost price is MORE than the sale.")]] }),
      solution: [c.t(`Prix de revient : ${c.n(S)} + ${c.n(L)} = ${c.n(S + L)}.`, `Cost price: ${c.n(S)} + ${c.n(L)} = ${c.n(S + L)}.`), c.t(`Prix d'achat : ${c.n(S + L)} − ${c.n(R)} = ${c.n(B)}.`, `Buying price: ${c.n(S + L)} − ${c.n(R)} = ${c.n(B)}.`)],
      hints: [c.t("Prix de revient = prix de vente + perte.", "Cost price = selling price + loss.")],
    };
  }
  const g = 2500 * r.int(1, 12) * r.pick([1, -1]), S = B + R + g;
  const lab = (x: number) => (x > 0 ? c.t(`Un bénéfice de ${c.fcfa(x)}`, `A profit of ${c.fcfa(x)}`) : x < 0 ? c.t(`Une perte de ${c.fcfa(-x)}`, `A loss of ${c.fcfa(-x)}`) : c.t("Ni bénéfice ni perte", "Neither a profit nor a loss"));
  return {
    statement: c.t(`${at} achète une moto d'occasion à ${c.fcfa(B)}, dépense ${c.fcfa(R)} en réparations et la revend ${c.fcfa(S)}.`, `${at} buys a used motorbike for ${c.fcfa(B)}, spends ${c.fcfa(R)} on repairs and sells it for ${c.fcfa(S)}.`),
    question: c.t("Est-ce un bénéfice ou une perte, et de combien ?", "Is it a profit or a loss, and how much?"),
    ...choice(r, lab(g), [[lab(-g), c.t("Compare la vente au prix de revient pour savoir si on gagne ou si on perd.", "Compare the sale with the cost price to see if it is a gain or a loss.")], [lab(S - B), c.t("Les réparations font partie du prix de revient.", "The repairs are part of the cost price.")], [lab(B - S), c.t("Ajoute les réparations au prix d'achat.", "Add the repairs to the buying price.")]]),
    solution: [c.t(`Prix de revient : ${c.n(B)} + ${c.n(R)} = ${c.n(B + R)}.`, `Cost price: ${c.n(B)} + ${c.n(R)} = ${c.n(B + R)}.`), g > 0 ? `${c.n(S)} − ${c.n(B + R)} = ${c.n(g)}` : `${c.n(B + R)} − ${c.n(S)} = ${c.n(-g)}`, lab(g)],
    hints: [c.t("Vente plus grande que le prix de revient : bénéfice ; plus petite : perte.", "Sale above the cost price: profit; below it: loss.")],
  };
};

/** Boutique : casiers de jus, bénéfice par casier, nombre de bouteilles pour rentrer dans ses frais. */
const casier: Case = (r, d, c) => {
  const at = c.t("Un boutiquier de Ngaoundéré", "A shopkeeper in Ngaoundere"), P = 100 * r.int(40, 90), lo = Math.ceil((P + 901) / 550), s = 50 * r.int(lo, lo + 5);
  if (d === 1) return {
    statement: c.t(`${at} achète un casier de 12 bouteilles de jus à ${c.fcfa(P)}, transport compris, et vend chaque bouteille ${c.fcfa(s)}.`, `${at} buys a crate of 12 bottles of juice for ${c.fcfa(P)}, transport included, and sells each bottle for ${c.fcfa(s)}.`),
    question: c.t("Quel est le bénéfice sur un casier ?", "What is the profit on one crate?"), input: "number",
    spec: num(12 * s - P, { pit: [[12 * s, c.t("C'est l'argent de la vente : enlève le prix du casier.", "That is the money from the sales: take away the price of the crate.")], [s - P, c.t("Le casier contient 12 bouteilles.", "The crate holds 12 bottles.")]] }),
    solution: [c.t(`Vente : 12 × ${c.n(s)} = ${c.n(12 * s)}.`, `Sales: 12 × ${c.n(s)} = ${c.n(12 * s)}.`), `${c.n(12 * s)} − ${c.n(P)} = ${c.n(12 * s - P)}`], hints: [c.t("Calcule d'abord ce que rapportent les 12 bouteilles.", "First work out what the 12 bottles bring in.")],
  };
  if (d === 2) {
    const n = r.int(3, 9), T = 500 * r.int(2, 8), G = 12 * n * s - n * P - T;
    return {
      statement: c.t(`${at} achète ${n} casiers de 12 bouteilles à ${c.fcfa(P)} le casier et paie ${c.fcfa(T)} de transport en tout. Chaque bouteille est vendue ${c.fcfa(s)}.`, `${at} buys ${n} crates of 12 bottles at ${c.fcfa(P)} per crate and pays ${c.fcfa(T)} for transport in all. Each bottle is sold for ${c.fcfa(s)}.`),
      question: c.t("Quel est le bénéfice total quand toutes les bouteilles sont vendues ?", "What is the total profit when all the bottles are sold?"), input: "number",
      spec: num(G, { pit: [[12 * n * s - n * P - n * T, c.t("Le transport est payé une seule fois, pour tout.", "The transport is paid once, for everything.")], [12 * n * s - n * P, c.t("N'oublie pas le transport.", "Do not forget the transport.")]] }),
      solution: [c.t(`Vente : 12 × ${n} × ${c.n(s)} = ${c.n(12 * n * s)}.`, `Sales: 12 × ${n} × ${c.n(s)} = ${c.n(12 * n * s)}.`), c.t(`Prix de revient : ${n} × ${c.n(P)} + ${c.n(T)} = ${c.n(n * P + T)}.`, `Cost price: ${n} × ${c.n(P)} + ${c.n(T)} = ${c.n(n * P + T)}.`), `${c.n(12 * n * s)} − ${c.n(n * P + T)} = ${c.n(G)}`],
      hints: [c.t("Prix de revient = achats + transport.", "Cost price = purchases + transport.")],
    };
  }
  let t: number;
  do t = 100 * r.int(2, 9); while ((P + t) % s === 0);
  const need = Math.ceil((P + t) / s);
  return {
    statement: c.t(`${at} achète un casier de 12 bouteilles de jus à ${c.fcfa(P)} et paie ${c.fcfa(t)} de transport. Il vend chaque bouteille ${c.fcfa(s)}.`, `${at} buys a crate of 12 bottles of juice for ${c.fcfa(P)} and pays ${c.fcfa(t)} for transport. Each bottle sells for ${c.fcfa(s)}.`),
    question: c.t("Combien de bouteilles faut-il vendre au minimum pour couvrir le prix de revient, et quel est le bénéfice si tout le casier est vendu ?", "How many bottles must be sold at least to cover the cost price, and what is the profit if the whole crate is sold?"),
    ...multi([["n", c.t("Bouteilles au minimum", "Bottles at least"), num(need, { pit: [[need - 1, c.t("Avec ce nombre, il manque encore de l'argent.", "With this number, some money is still missing.")]] })], ["b", c.t("Bénéfice (FCFA)", "Profit (FCFA)"), num(12 * s - P - t)]]),
    solution: [c.t(`Prix de revient : ${c.n(P)} + ${c.n(t)} = ${c.n(P + t)}.`, `Cost price: ${c.n(P)} + ${c.n(t)} = ${c.n(P + t)}.`), c.t(`${need - 1} bouteilles : ${c.n((need - 1) * s)}, pas assez ; ${need} bouteilles : ${c.n(need * s)}.`, `${need - 1} bottles: ${c.n((need - 1) * s)}, not enough; ${need} bottles: ${c.n(need * s)}.`), c.t(`Bénéfice : ${c.n(12 * s)} − ${c.n(P + t)} = ${c.n(12 * s - P - t)}.`, `Profit: ${c.n(12 * s)} − ${c.n(P + t)} = ${c.n(12 * s - P - t)}.`)],
    hints: [c.t("Divise le prix de revient par le prix d'une bouteille, et arrondis au-dessus.", "Divide the cost price by the price of one bottle, and round up.")],
  };
};

// ───────────────────────── Durées ─────────────────────────
const hmParts = (c: Ctx, x: number) => { const t = ((x % 1440) + 1440) % 1440; return multi([["h", hh(c), num(Math.floor(t / 60))], ["m", "Minutes", num(t % 60)]]); };
const hmin = (x: number) => `${Math.floor(x / 60)} h ${x % 60} min`;

/** Emploi du temps d'une école : fin des cours, pause, nombre de cours qui tiennent. */
const ecole: Case = (r, d, c) => {
  const S = 7 * 60 + 5 * r.int(0, 12), L = 5 * r.int(8, 12), at = c.t(`Dans une école d'Ebolowa, les cours commencent à ${hm(c, S)}. Chaque cours dure ${L} min`, `At a school in Ebolowa, lessons start at ${hm(c, S)}. Each lesson lasts ${L} min`);
  const hint = c.t("60 minutes font 1 heure, pas 100.", "60 minutes make 1 hour, not 100.");
  if (d === 1) {
    const n = r.int(2, 4), E = S + n * L;
    return {
      statement: c.t(`${at} et il y a ${n} cours à la suite.`, `${at} and there are ${n} lessons in a row.`), question: c.t("À quelle heure finit le dernier cours ?", "At what time does the last lesson end?"), ...hmParts(c, E),
      solution: [`${n} × ${L} = ${n * L} min = ${hmin(n * L)}`, `${hm(c, S)} + ${hmin(n * L)} = ${hm(c, E)}`], hints: [hint],
    };
  }
  if (d === 2) {
    const n = r.int(3, 5), j = r.int(1, n - 1), b = 5 * r.int(2, 6), E = S + n * L + b;
    return {
      statement: c.t(`${at} et il y a ${n} cours à la suite. Après le cours ${j}, il y a une pause de ${b} min.`, `${at} and there are ${n} lessons in a row. After lesson ${j} there is a break of ${b} min.`),
      question: c.t("À quelle heure finit le dernier cours ?", "At what time does the last lesson end?"), ...hmParts(c, E),
      solution: [`${n} × ${L} + ${b} = ${n * L + b} min`, `${hm(c, S)} + ${n * L + b} min = ${hm(c, E)}`], hints: [hint, c.t("N'oublie pas la pause.", "Do not forget the break.")],
    };
  }
  const cnt = r.int(3, 6), b = 5 * r.int(2, 6), left = 5 * r.int(1, L / 5 - 1), E = S + cnt * L + b + left;
  return {
    statement: c.t(`${at}. Les cours doivent finir avant ${hm(c, E)}, avec une seule pause de ${b} min.`, `${at}. Lessons must finish by ${hm(c, E)}, with one break of ${b} min.`),
    question: c.t("Combien de cours complets peut-on placer, et combien de minutes restent ?", "How many full lessons fit, and how many minutes are left over?"),
    ...multi([["n", c.t("Cours complets", "Full lessons"), num(cnt)], ["r", c.t("Minutes restantes", "Minutes left"), num(left)]]),
    solution: [c.t(`De ${hm(c, S)} à ${hm(c, E)} : ${E - S} min.`, `From ${hm(c, S)} to ${hm(c, E)}: ${E - S} min.`), c.t(`Sans la pause : ${E - S} − ${b} = ${E - S - b} min.`, `Without the break: ${E - S} − ${b} = ${E - S - b} min.`), `${E - S - b} = ${cnt} × ${L} + ${left}`],
    hints: [c.t("Calcule d'abord tout le temps disponible, en minutes.", "First work out all the time available, in minutes.")],
  };
};

/** Tournoi de football : convertir des minutes, des secondes, matchs et pauses. */
const tournoi: Case = (r, d, c) => {
  const at = c.t("Dans un tournoi de football à Garoua,", "At a football tournament in Garoua,");
  if (d === 1) {
    const L = r.pick([40, 45, 50, 70, 80]), n = r.int(2, 5), T = n * L;
    return {
      statement: c.t(`${at} chaque match dure ${L} min et les équipes jouent ${n} matchs.`, `${at} each match lasts ${L} min and the teams play ${n} matches.`),
      question: c.t("Quel est le temps de jeu total, en heures et minutes ?", "What is the total playing time, in hours and minutes?"), ...multi([["h", hh(c), num(Math.floor(T / 60))], ["m", "Minutes", num(T % 60)]]),
      solution: [`${n} × ${L} = ${T} min`, `${T} = ${Math.floor(T / 60)} × 60 + ${T % 60}`, hmin(T)], hints: [c.t("Une heure, c'est 60 minutes : combien de fois 60 dans le total ?", "One hour is 60 minutes: how many 60s fit in the total?")],
    };
  }
  if (d === 2) {
    const m = r.int(1, 2), s = 5 * r.int(1, 11), k = r.int(3, 5), T = k * (60 * m + s);
    return {
      statement: c.t(`${at} au relais, chacun des ${k} coureurs met ${m} min ${s} s pour faire un tour.`, `${at} in the relay race, each of the ${k} runners takes ${m} min ${s} s for one lap.`),
      question: c.t("Quel est le temps total de l'équipe, en minutes et secondes ?", "What is the total time of the team, in minutes and seconds?"), ...multi([["m", "Minutes", num(Math.floor(T / 60))], ["s", c.t("Secondes", "Seconds"), num(T % 60)]]),
      solution: [`${m} min ${s} s = ${60 * m + s} s`, `${k} × ${60 * m + s} = ${T} s`, `${T} s = ${Math.floor(T / 60)} min ${T % 60} s`], hints: [c.t("Une minute, c'est 60 secondes.", "One minute is 60 seconds.")],
    };
  }
  const S = 8 * 60 + 15 * r.int(0, 8), n = r.int(3, 6), L = r.pick([40, 45, 50, 60]), b = 5 * r.int(2, 4), E = S + n * L + (n - 1) * b;
  return {
    statement: c.t(`${at} le premier match commence à ${hm(c, S)}. Il y a ${n} matchs de ${L} min, à la suite, avec une pause de ${b} min entre deux matchs.`, `${at} the first match starts at ${hm(c, S)}. There are ${n} matches of ${L} min, one after the other, with a break of ${b} min between two matches.`),
    question: c.t("À quelle heure finit le dernier match ?", "At what time does the last match end?"), ...hmParts(c, E),
    solution: [c.t(`${n} matchs, donc ${n - 1} pauses.`, `${n} matches, so ${n - 1} breaks.`), `${n} × ${L} + ${n - 1} × ${b} = ${E - S} min`, `${hm(c, S)} + ${E - S} min = ${hm(c, E)}`],
    hints: [c.t(`Entre ${n} matchs, il n'y a que ${n - 1} pauses.`, `Between ${n} matches there are only ${n - 1} breaks.`)],
  };
};

/** Train de nuit : durée qui passe minuit, retard. */
const train: Case = (r, d, c) => {
  const night = c.t("le lendemain matin", "the next morning");
  if (d < 3) {
    const dep = 60 * r.int(17, 22) + (d === 1 ? 0 : 5 * r.int(1, 11)), arr = 60 * r.int(5, 9) + (d === 1 ? 0 : 5 * r.int(0, 11)), T = arr + 1440 - dep;
    const st = c.t(`Le train de nuit quitte Yaoundé à ${hm(c, dep)} et arrive à Ngaoundéré à ${hm(c, arr)} ${night}.`, `The night train leaves Yaounde at ${hm(c, dep)} and reaches Ngaoundere at ${hm(c, arr)} ${night}.`);
    const sol = [c.t(`De ${hm(c, dep)} à minuit : ${1440 - dep} min.`, `From ${hm(c, dep)} to midnight: ${1440 - dep} min.`), c.t(`De minuit à ${hm(c, arr)} : ${arr} min.`, `From midnight to ${hm(c, arr)}: ${arr} min.`), `${1440 - dep} + ${arr} = ${T} min = ${hmin(T)}`];
    const hint = c.t("Coupe le trajet en deux : avant minuit et après minuit.", "Split the journey in two: before midnight and after midnight.");
    if (d === 1) return { statement: st, question: c.t("Combien d'heures dure le voyage ?", "How many hours does the journey take?"), input: "number", spec: num(T / 60, { pit: [[(dep - arr) / 60, c.t("Tu as soustrait les heures : il faut passer par minuit.", "You subtracted the times: you must go through midnight.")]] }), solution: sol, hints: [hint] };
    return { statement: st, question: c.t("Combien de temps dure le voyage ?", "How long is the journey?"), ...multi([["h", hh(c), num(Math.floor(T / 60))], ["m", "Minutes", num(T % 60)]]), solution: sol, hints: [hint] };
  }
  const S = 60 * r.int(17, 21) + 5 * r.int(0, 11), dh = r.int(10, 14), dm = 5 * r.int(1, 11), late = 5 * r.int(3, 18), E = S + late + 60 * dh + dm;
  return {
    statement: c.t(`Le train de nuit devrait quitter Yaoundé à ${hm(c, S)}. Le voyage dure ${dh} h ${dm} min, mais le train part avec ${late} min de retard.`, `The night train should leave Yaounde at ${hm(c, S)}. The journey takes ${dh} h ${dm} min, but the train leaves ${late} min late.`),
    question: c.t("À quelle heure arrive-t-il à Ngaoundéré ?", "At what time does it reach Ngaoundere?"), ...hmParts(c, E),
    solution: [c.t(`Départ réel : ${hm(c, S)} + ${late} min = ${hm(c, S + late)}.`, `Real departure: ${hm(c, S)} + ${late} min = ${hm(c, S + late)}.`), c.t(`Arrivée : ${hm(c, S + late)} + ${dh} h ${dm} min = ${hm(c, E)} ${night}.`, `Arrival: ${hm(c, S + late)} + ${dh} h ${dm} min = ${hm(c, E)} ${night}.`)],
    hints: [c.t("Après 23 h 59, on repasse à 0 h.", "After 23:59, the clock goes back to 0:00.")],
  };
};

/** Ferme avicole : jours et semaines, heures et jours, jour de la semaine. */
const DAYS = [["lundi", "Monday"], ["mardi", "Tuesday"], ["mercredi", "Wednesday"], ["jeudi", "Thursday"], ["vendredi", "Friday"], ["samedi", "Saturday"], ["dimanche", "Sunday"]] as const;
const ferme: Case = (r, d, c) => {
  if (d === 1) {
    let D: number; do D = r.int(15, 69); while (D % 7 === 0);
    return {
      statement: c.t(`Dans une ferme avicole de Mbouda, les poussins sont vendus ${D} jours après l'éclosion.`, `At a poultry farm in Mbouda, chicks are sold ${D} days after hatching.`),
      question: c.t("Cela fait combien de semaines et de jours ?", "How many weeks and days is that?"), ...multi([["s", c.t("Semaines", "Weeks"), num(Math.floor(D / 7))], ["j", c.t("Jours", "Days"), num(D % 7)]]),
      solution: [`${D} = ${Math.floor(D / 7)} × 7 + ${D % 7}`, c.t(`${Math.floor(D / 7)} semaines et ${D % 7} jours`, `${Math.floor(D / 7)} weeks and ${D % 7} days`)], hints: [c.t("Une semaine, c'est 7 jours.", "One week is 7 days.")],
    };
  }
  if (d === 2) {
    let H: number; do H = r.int(25, 140); while (H % 24 === 0);
    return {
      statement: c.t(`À la ferme, la batterie d'une lampe solaire tient ${H} heures.`, `At the farm, the battery of a solar lamp lasts ${H} hours.`),
      question: c.t("Cela fait combien de jours et d'heures ?", "How many days and hours is that?"), ...multi([["j", c.t("Jours", "Days"), num(Math.floor(H / 24))], ["h", hh(c), num(H % 24)]]),
      solution: [`${H} = ${Math.floor(H / 24)} × 24 + ${H % 24}`, c.t(`${Math.floor(H / 24)} jours et ${H % 24} heures`, `${Math.floor(H / 24)} days and ${H % 24} hours`)], hints: [c.t("Un jour, c'est 24 heures, pas 12.", "One day is 24 hours, not 12.")],
    };
  }
  const g = r.pick([8, 9, 10, 11, 12, 13, 15, 16]), k = r.int(3, 5), s = r.int(0, 6), good = (s + (k - 1) * g) % 7, dn = (i: number) => c.t(DAYS[i % 7]![0], DAYS[i % 7]![1]);
  return {
    statement: c.t(`À la ferme, les poulets reçoivent un vaccin tous les ${g} jours. Le premier vaccin a lieu un ${dn(s)}.`, `At the farm, the chickens get a vaccine every ${g} days. The first vaccine is on a ${dn(s)}.`),
    question: c.t(`Quel jour de la semaine a lieu le vaccin numéro ${k} ?`, `On which day of the week is vaccine number ${k}?`),
    ...choice(r, dn(good), [[dn(s + k * g), c.t(`Entre ${k} vaccins, il n'y a que ${k - 1} intervalles.`, `Between ${k} vaccines there are only ${k - 1} gaps.`)], [dn(s + (k - 1) * (g - 1)), c.t(`Chaque intervalle fait ${g} jours, pas ${g - 1}.`, `Each gap is ${g} days, not ${g - 1}.`)], [dn(s + (k - 2) * g), c.t("Compte les intervalles depuis le premier vaccin.", "Count the gaps from the first vaccine.")]]),
    solution: [`${k - 1} × ${g} = ${(k - 1) * g}`, `${(k - 1) * g} = ${Math.floor(((k - 1) * g) / 7)} × 7 + ${((k - 1) * g) % 7}`, c.t(`${dn(s)} + ${((k - 1) * g) % 7} jour(s) : ${dn(good)}.`, `${dn(s)} + ${((k - 1) * g) % 7} day(s): ${dn(good)}.`)],
    hints: [c.t("Tous les 7 jours, on retombe sur le même jour de la semaine.", "Every 7 days you land on the same day of the week.")],
  };
};

// ───────────────────────── Fractions égales ─────────────────────────
const irr = (r: Rng, max: number): [number, number] => { let a: number, b: number; do { b = r.int(2, max); a = r.int(1, b - 1); } while (gcd(a, b) !== 1); return [a, b]; };
const NUMDEN = (c: Ctx, a: number, b: number) => multi([["n", c.t("Numérateur", "Numerator"), num(a)], ["d", c.t("Dénominateur", "Denominator"), num(b)]]);

/** Champs partagés en parcelles : la même fraction du champ. */
const champ: Case = (r, d, c) => {
  const [p, qq] = irr(r, 6);
  let m1: number, m2: number;
  if (d === 1) { m2 = r.int(2, 4); m1 = m2 * r.int(2, 3); } else do { m1 = r.int(2, 6); m2 = r.int(2, 6); } while (m1 % m2 === 0 || m2 % m1 === 0);
  const a = p * m1, b = qq * m1, N = qq * m2, P = p * m2;
  const st = c.t(`Un agriculteur de Foumban partage un champ en ${b} parcelles égales et plante du maïs sur ${a} d'entre elles.`, `A farmer in Foumban divides a field into ${b} equal plots and plants maize on ${a} of them.`);
  const sol = [`${a}/${b} = ${p}/${qq}`, `${p}/${qq} = ${P}/${N}`], hint = c.t(`Simplifie d'abord ${a}/${b}.`, `Simplify ${a}/${b} first.`);
  if (d < 3) return {
    statement: `${st} ${c.t(`Un voisin partage un champ identique en ${N} parcelles égales.`, `A neighbour divides an identical field into ${N} equal plots.`)}`,
    question: c.t("Combien de parcelles le voisin doit-il planter pour couvrir la même fraction du champ ?", "How many plots must the neighbour plant to cover the same fraction of the field?"), input: "number",
    spec: num(P, { pit: [[a - (b - N), c.t("Enlever le même nombre en haut et en bas change la fraction.", "Taking the same number away from the top and the bottom changes the fraction.")]] }),
    solution: sol, hints: [hint, c.t("On multiplie ou on divise le haut ET le bas par le même nombre.", "Multiply or divide the top AND the bottom by the same number.")],
  };
  return {
    statement: `${st} ${c.t(`Un voisin partage un champ identique en parcelles égales et plante ${P} parcelles de maïs : la même fraction du champ.`, `A neighbour divides an identical field into equal plots and plants ${P} plots of maize: the same fraction of the field.`)}`,
    question: c.t("En combien de parcelles le champ du voisin est-il partagé ?", "Into how many plots is the neighbour's field divided?"), input: "number",
    spec: num(N, { pit: [[P + (b - a), c.t("Garder le même écart entre le haut et le bas ne donne pas une fraction égale.", "Keeping the same gap between top and bottom does not give an equal fraction.")]] }),
    solution: [...sol, c.t(`Le champ du voisin a ${N} parcelles.`, `The neighbour's field has ${N} plots.`)], hints: [hint, c.t(`Par combien faut-il multiplier ${p} pour obtenir ${P} ?`, `By what must ${p} be multiplied to give ${P}?`)],
  };
};

/** Notes d'un devoir : simplifier une note, comparer des notes sur des totaux différents. */
const devoir: Case = (r, d, c) => {
  if (d < 3) {
    let T: number, S: number;
    do { T = d === 1 ? r.pick([10, 20]) : r.pick([48, 60, 72, 80]); S = r.int(1, T - 1); } while (gcd(S, T) === 1 || (d === 2 && gcd(S, T) < 6) || (d === 1 && gcd(S, T) > 5));
    const g = gcd(S, T);
    return {
      statement: c.t(`À un devoir de maths noté sur ${T}, Ngono obtient ${S}.`, `In a maths test marked out of ${T}, Ngono scores ${S}.`),
      question: c.t("Écris cette note comme une fraction du total, sous forme irréductible.", "Write this score as a fraction of the total marks, in its simplest form."), ...NUMDEN(c, S / g, T / g),
      solution: [c.t(`La note est ${S}/${T}.`, `The score is ${S}/${T}.`), c.t(`PGCD(${S} ; ${T}) = ${g}`, `HCF(${S}, ${T}) = ${g}`), `${S}/${T} = ${S / g}/${T / g}`], hints: [c.t("Divise le haut et le bas par leur plus grand diviseur commun.", "Divide the top and the bottom by their highest common factor.")],
    };
  }
  const [a, b] = irr(r, 5), m0 = r.int(3, 6), T = b * m0, S = a * m0, [x, y, z] = r.shuffle(WHO.filter((w) => w !== "Ngono")).slice(0, 3) as [string, string, string];
  let m1: number; do m1 = r.int(2, 8); while (m1 === m0);
  const k = r.int(1, 5), lab = (n: string, u: number, v: number) => c.t(`${n} : ${u} sur ${v}`, `${n}: ${u} out of ${v}`);
  return {
    statement: c.t(`À un devoir de maths noté sur ${T}, Ngono obtient ${S}. Trois autres élèves ont eu des devoirs notés sur d'autres totaux.`, `In a maths test marked out of ${T}, Ngono scores ${S}. Three other pupils took tests marked out of other totals.`),
    question: c.t("Quel élève a la même fraction des points que Ngono ?", "Which pupil has the same fraction of the marks as Ngono?"),
    ...choice(r, lab(x, a * m1, b * m1), [[lab(y, S + k, T + k), c.t("Ajouter le même nombre en haut et en bas change la fraction.", "Adding the same number to the top and the bottom changes the fraction.")], [lab(z, a * m1 + 1, b * m1), c.t("Simplifie les deux fractions et compare.", "Simplify both fractions and compare.")]]),
    solution: [`${S}/${T} = ${a}/${b}`, `${a * m1}/${b * m1} = ${a}/${b}`, c.t(`${x} a la même fraction des points.`, `${x} has the same fraction of the marks.`)], hints: [c.t("Simplifie chaque note au maximum.", "Simplify each score as far as possible.")],
  };
};

/** Fractions d'heure : minutes et fractions de 60. */
const heure: Case = (r, d, c) => {
  if (d === 1) {
    const m = r.pick([5, 6, 10, 12, 15, 18, 20, 24, 25, 30, 35, 36, 40, 42, 45, 48, 50, 54, 55]), g = gcd(m, 60);
    return {
      statement: c.t(`Brice lit pendant ${m} minutes chaque soir.`, `Brice reads for ${m} minutes each evening.`), question: c.t("Quelle fraction d'heure est-ce, sous forme irréductible ?", "What fraction of an hour is that, in its simplest form?"), ...NUMDEN(c, m / g, 60 / g),
      solution: [c.t("Une heure = 60 minutes.", "One hour = 60 minutes."), `${m}/60 = ${m / g}/${60 / g}`], hints: [c.t("Écris d'abord la fraction sur 60, puis simplifie.", "Write the fraction over 60 first, then simplify.")],
    };
  }
  if (d === 2) {
    let a: number, b: number; do { b = r.pick([3, 4, 5, 6, 10, 12, 15, 20]); a = r.int(1, b - 1); } while (gcd(a, b) !== 1);
    return {
      statement: c.t(`Amina dit que l'entraînement a duré ${a}/${b} d'heure.`, `Amina says that the training lasted ${a}/${b} of an hour.`), question: c.t("Combien de minutes est-ce ?", "How many minutes is that?"), input: "number",
      spec: num((60 * a) / b, { pit: [[60 / b, c.t(`C'est UNE part sur ${b} : il en faut ${a}.`, `That is ONE part out of ${b}: you need ${a} of them.`)]] }),
      solution: [`60 ÷ ${b} = ${60 / b}`, `${a}/${b} = ${(60 * a) / b}/60`, c.t(`${(60 * a) / b} minutes`, `${(60 * a) / b} minutes`)], hints: [c.t(`Cherche la fraction égale à ${a}/${b} qui a 60 au dénominateur.`, `Find the fraction equal to ${a}/${b} with 60 on the bottom.`)],
    };
  }
  let a: number, b: number, e: number, f: number;
  do { [a, b] = irr(r, 6); [e, f] = irr(r, 6); } while (a * f === b * e);
  const k = r.int(2, 4), M = (60 * a) / b, ns = r.shuffle(["Emeka", "Sali", "Wirba"]) as [string, string, string];
  const forms = [c.t(`${ns[0]} pendant ${a * k}/${b * k} d'heure`, `${ns[0]} for ${a * k}/${b * k} of an hour`), c.t(`${ns[1]} pendant ${M} minutes`, `${ns[1]} for ${M} minutes`), c.t(`${ns[2]} pendant ${e}/${f} d'heure`, `${ns[2]} for ${e}/${f} of an hour`)];
  const pair = (i: number, j: number) => `${ns[i]} ${c.t("et", "and")} ${ns[j]}`;
  return {
    statement: c.t(`Trois coureurs se sont entraînés ce matin : ${and(c, r.shuffle(forms))}.`, `Three runners trained this morning: ${and(c, r.shuffle(forms))}.`),
    question: c.t("Quels sont les deux coureurs qui se sont entraînés le même temps ?", "Which two runners trained for the same time?"),
    ...choice(r, pair(0, 1), [[pair(0, 2), c.t("Écris les deux durées en minutes et compare.", "Write both times in minutes and compare.")], [pair(1, 2), c.t("Écris les deux durées en minutes et compare.", "Write both times in minutes and compare.")]]),
    solution: [`${a * k}/${b * k} = ${a}/${b} = ${M}/60`, `${e}/${f} = ${(60 * e) / f}/60`, pair(0, 1)], hints: [c.t("Une heure = 60 minutes : mets tout en minutes.", "One hour = 60 minutes: turn everything into minutes.")],
  };
};

/** Club de maths : fabriquer, contrôler et retrouver une fraction égale. */
const club: Case = (r, d, c) => {
  const [a, b] = irr(r, 9);
  if (d === 1) {
    const k = r.int(2, 9), div = r.pick([true, false]);
    const st = div ? c.t(`Au club de maths, Sali divise le numérateur et le dénominateur de ${a * k}/${b * k} par ${k}.`, `At the maths club, Sali divides the numerator and the denominator of ${a * k}/${b * k} by ${k}.`) : c.t(`Au club de maths, Sali multiplie le numérateur et le dénominateur de ${a}/${b} par ${k}.`, `At the maths club, Sali multiplies the numerator and the denominator of ${a}/${b} by ${k}.`);
    const [u, v] = div ? [a, b] : [a * k, b * k];
    return {
      statement: st, question: c.t("Quelle fraction Sali obtient-elle ?", "Which fraction does Sali get?"), ...NUMDEN(c, u, v),
      solution: [div ? `${a * k} ÷ ${k} = ${a} ; ${b * k} ÷ ${k} = ${b}` : `${a} × ${k} = ${a * k} ; ${b} × ${k} = ${b * k}`, div ? `${a * k}/${b * k} = ${a}/${b}` : `${a}/${b} = ${a * k}/${b * k}`], hints: [c.t("La fraction obtenue est égale à celle du départ.", "The new fraction is equal to the first one.")],
    };
  }
  if (d === 2) {
    const [x, y] = r.shuffle(["Wirba", "Carine", "Tabi", "Emeka"]).slice(0, 2) as [string, string];
    const way = () => { const t = r.int(0, 2), k = r.int(2, 6); return t === 0 ? [a * k, b * k] : t === 1 ? [a + k, b + k] : [a * k, b]; };
    const [u1, v1] = way() as [number, number], [u2, v2] = way() as [number, number], ok1 = a * v1 === b * u1, ok2 = a * v2 === b * u2;
    const both = c.t("Les deux", "Both"), none = c.t("Aucun des deux", "Neither"), good = ok1 && ok2 ? both : ok1 ? x : ok2 ? y : none;
    return {
      statement: c.t(`Au club de maths, ${x} écrit ${a}/${b} = ${u1}/${v1} et ${y} écrit ${a}/${b} = ${u2}/${v2}.`, `At the maths club, ${x} writes ${a}/${b} = ${u1}/${v1} and ${y} writes ${a}/${b} = ${u2}/${v2}.`),
      question: c.t("Qui a raison ?", "Who is right?"),
      ...choice(r, good, [x, y, both, none].map((l) => [l, c.t("Teste chaque égalité : a/b = c/d quand a × d = b × c.", "Test each equality: a/b = c/d when a × d = b × c.")] as const)),
      solution: [`${a} × ${v1} = ${a * v1} ; ${b} × ${u1} = ${b * u1}`, `${a} × ${v2} = ${a * v2} ; ${b} × ${u2} = ${b * u2}`, good], hints: [c.t("Ajouter le même nombre en haut et en bas ne donne pas une fraction égale.", "Adding the same number to the top and the bottom does not give an equal fraction.")],
    };
  }
  const k = r.int(2, 9), S = k * (a + b);
  return {
    statement: c.t(`Au quiz du club de maths : trouve la fraction égale à ${a}/${b} dont le numérateur et le dénominateur ont pour somme ${S}.`, `At the maths club quiz: find the fraction equal to ${a}/${b} whose numerator and denominator add up to ${S}.`),
    question: c.t("Donne son numérateur et son dénominateur.", "Give its numerator and its denominator."), ...NUMDEN(c, a * k, b * k),
    solution: [c.t(`Dans ${a}/${b}, la somme est ${a + b}.`, `In ${a}/${b}, the sum is ${a + b}.`), `${S} ÷ ${a + b} = ${k}`, `${a}/${b} = ${a * k}/${b * k}`], hints: [c.t("Les fractions égales à a/b s'écrivent (a × k)/(b × k) : leur somme est (a + b) × k.", "The fractions equal to a/b are (a × k)/(b × k): their sum is (a + b) × k.")],
  };
};

// ───────────────────────── Figures planes ─────────────────────────
const SH = {
  SQ: ["carré", "square"], RE: ["rectangle", "rectangle"], RH: ["losange", "rhombus"], EQ: ["triangle équilatéral", "equilateral triangle"],
  IS: ["triangle isocèle", "isosceles triangle"], RT: ["triangle rectangle", "right-angled triangle"], RI: ["triangle rectangle isocèle", "right isosceles triangle"],
} as const;
type Sh = keyof typeof SH;

/** Terrains mesurés : reconnaître la figure par ses côtés, ses angles, ses diagonales. */
const terrain: Case = (r, d, c) => {
  const nm = (s: Sh) => c.t(SH[s][0], SH[s][1]), x = r.int(5, 30);
  const opts = (good: Sh, all: readonly Sh[]) => choice(r, nm(good), all.filter((s) => s !== good).map((s) => [nm(s), c.t("Vérifie les côtés égaux et les angles droits.", "Check the equal sides and the right angles.")] as const));
  if (d === 1) {
    const s = r.pick(["SQ", "RE", "RH", "EQ"] as const), y = x + r.int(2, 9);
    const st = {
      SQ: c.t(`Un terrain de Dschang a 4 côtés de ${x} m et 4 angles droits.`, `A plot of land in Dschang has 4 sides of ${x} m and 4 right angles.`),
      RE: c.t(`Un terrain de Dschang a 4 angles droits ; ses côtés opposés mesurent ${x} m et ${y} m.`, `A plot of land in Dschang has 4 right angles; its opposite sides measure ${x} m and ${y} m.`),
      RH: c.t(`Un terrain de Dschang a 4 côtés de ${x} m mais aucun angle droit.`, `A plot of land in Dschang has 4 sides of ${x} m but no right angle.`),
      EQ: c.t(`Un terrain de Dschang a 3 côtés de ${x} m chacun.`, `A plot of land in Dschang has 3 sides of ${x} m each.`),
    }[s];
    return {
      statement: st, question: c.t("Quelle est la forme du terrain ?", "What shape is the plot?"), ...opts(s, ["SQ", "RE", "RH", "EQ"]),
      solution: [{ SQ: c.t("4 côtés égaux et 4 angles droits : carré.", "4 equal sides and 4 right angles: square."), RE: c.t("4 angles droits, côtés opposés égaux : rectangle.", "4 right angles, opposite sides equal: rectangle."), RH: c.t("4 côtés égaux sans angle droit : losange.", "4 equal sides with no right angle: rhombus."), EQ: c.t("3 côtés égaux : triangle équilatéral.", "3 equal sides: equilateral triangle.") }[s]],
      hints: [c.t("Compte les côtés, puis regarde les angles droits.", "Count the sides, then look for right angles.")],
    };
  }
  if (d === 2) {
    const s = r.pick(["SQ", "RE", "RH"] as const), k = r.int(1, 6), y = x + r.int(2, 9);
    const st = s === "RH" ? c.t(`ses 4 côtés mesurent ${5 * k} m et ses diagonales ${6 * k} m et ${8 * k} m`, `its 4 sides measure ${5 * k} m and its diagonals ${6 * k} m and ${8 * k} m`)
      : s === "SQ" ? c.t(`ses 4 côtés mesurent ${x} m et ses deux diagonales ont la même longueur`, `its 4 sides measure ${x} m and its two diagonals have the same length`)
      : c.t(`ses côtés opposés mesurent ${x} m et ${y} m et ses deux diagonales ont la même longueur`, `its opposite sides measure ${x} m and ${y} m and its two diagonals have the same length`);
    return {
      statement: c.t(`Le géomètre mesure un terrain à Dschang : ${st}.`, `The surveyor measures a plot in Dschang: ${st}.`), question: c.t("Quelle est la forme du terrain ?", "What shape is the plot?"), ...opts(s, ["SQ", "RE", "RH"]),
      solution: [{ SQ: c.t("4 côtés égaux : c'est un losange ; diagonales égales en plus : carré.", "4 equal sides: a rhombus; equal diagonals as well: a square."), RE: c.t("Côtés opposés égaux et diagonales égales : rectangle.", "Opposite sides equal and equal diagonals: rectangle."), RH: c.t("4 côtés égaux, diagonales différentes : losange.", "4 equal sides, different diagonals: rhombus.") }[s]],
      hints: [c.t("Un carré est un losange dont les diagonales ont la même longueur.", "A square is a rhombus whose diagonals have the same length.")],
    };
  }
  const s = r.pick(["EQ", "IS", "RT", "RI"] as const), k = r.int(1, 5), b0 = r.int(Math.ceil(x / 2), 2 * x - 1), b = b0 === x ? b0 + 1 : b0;
  const st = s === "EQ" ? c.t(`a trois côtés de ${x} m`, `has three sides of ${x} m`) : s === "IS" ? c.t(`a des côtés de ${x} m, ${x} m et ${b} m, sans angle droit`, `has sides of ${x} m, ${x} m and ${b} m, with no right angle`)
    : s === "RT" ? c.t(`a des côtés de ${3 * k} m, ${4 * k} m et ${5 * k} m, et un angle droit`, `has sides of ${3 * k} m, ${4 * k} m and ${5 * k} m, and one right angle`) : c.t(`a deux côtés de ${x} m qui se rencontrent en formant un angle droit`, `has two sides of ${x} m that meet at a right angle`);
  return {
    statement: c.t(`Un champ triangulaire de Dschang ${st}.`, `A triangular field in Dschang ${st}.`), question: c.t("Quelle sorte de triangle est-ce ?", "What kind of triangle is it?"), ...opts(s, ["EQ", "IS", "RT", "RI"]),
    solution: [{ EQ: c.t("3 côtés égaux : équilatéral.", "3 equal sides: equilateral."), IS: c.t("2 côtés égaux seulement, pas d'angle droit : isocèle.", "Only 2 equal sides, no right angle: isosceles."), RT: c.t("Un angle droit, pas de côtés égaux : triangle rectangle.", "One right angle, no equal sides: right-angled triangle."), RI: c.t("Un angle droit entre deux côtés égaux : rectangle isocèle.", "A right angle between two equal sides: right isosceles.") }[s]],
    hints: [c.t("Regarde les côtés égaux ET l'angle droit.", "Look at the equal sides AND the right angle.")],
  };
};

/** Le cercle : rayon et diamètre, la chèvre attachée, les tables rondes. */
const rond: Case = (r, d, c) => {
  if (d === 1) {
    const D = 2 * r.int(2, 9), fromD = r.pick([true, false]);
    return fromD ? {
      statement: c.t(`Une case ronde de Ngaoundéré a un diamètre de ${D} m.`, `A round hut in Ngaoundere has a diameter of ${D} m.`), question: c.t("Quel est son rayon, en mètres ?", "What is its radius, in metres?"), input: "number",
      spec: num(D / 2, { pit: [[2 * D, c.t("Le rayon est la MOITIÉ du diamètre.", "The radius is HALF the diameter.")]] }), solution: [`${D} ÷ 2 = ${D / 2}`], hints: [c.t("Diamètre = 2 × rayon.", "Diameter = 2 × radius.")],
    } : {
      statement: c.t(`Une case ronde de Ngaoundéré a un rayon de ${D / 2} m.`, `A round hut in Ngaoundere has a radius of ${D / 2} m.`), question: c.t("Quel est son diamètre, en mètres ?", "What is its diameter, in metres?"), input: "number",
      spec: num(D, { pit: [[q(D, 4), c.t("Le diamètre est le DOUBLE du rayon.", "The diameter is TWICE the radius.")]] }), solution: [`2 × ${D / 2} = ${D}`], hints: [c.t("Diamètre = 2 × rayon.", "Diameter = 2 × radius.")],
    };
  }
  if (d === 2) {
    const R = r.int(4, 10), ds = r.shuffle([R, ...Array.from({ length: 4 }, () => r.int(1, 2 * R))]), n = ds.filter((x) => x <= R).length;
    return {
      statement: c.t(`Une chèvre est attachée à un piquet par une corde de ${R} m. Cinq poteaux sont à ${and(c, ds.map(String))} m du piquet.`, `A goat is tied to a stake with a rope of ${R} m. Five posts stand at ${and(c, ds.map(String))} m from the stake.`),
      question: c.t(`Combien de poteaux la chèvre peut-elle atteindre (ceux à ${R} m ou moins du piquet) ?`, `How many posts can the goat reach (those at most ${R} m from the stake)?`), input: "number",
      spec: num(n, { pit: [[ds.filter((x) => x < R).length, c.t(`Un poteau à ${R} m exactement est sur le cercle : la chèvre l'atteint.`, `A post exactly ${R} m away is on the circle: the goat reaches it.`)]] }),
      solution: [c.t(`La chèvre broute dans un disque de centre le piquet et de rayon ${R} m.`, `The goat grazes inside a disc with the stake as centre and radius ${R} m.`), c.t(`Poteaux à ${R} m ou moins : ${n}.`, `Posts at most ${R} m away: ${n}.`)], hints: [c.t("Compare chaque distance au rayon.", "Compare each distance with the radius.")],
    };
  }
  const n = r.int(2, 5), D = 10 * r.int(6, 15);
  return {
    statement: c.t(`${n} tables rondes de ${D} cm de diamètre sont placées en ligne, chacune touchant la suivante.`, `${n} round tables, each with a diameter of ${D} cm, stand in a row, each touching the next.`),
    question: c.t("Quel est le rayon d'une table, et la longueur de la rangée, en cm ?", "What is the radius of one table, and the length of the row, in cm?"),
    ...multi([["r", c.t("Rayon (cm)", "Radius (cm)"), num(D / 2)], ["l", c.t("Longueur (cm)", "Length (cm)"), num(n * D, { pit: [[(n * D) / 2, c.t("Chaque table occupe son diamètre, pas son rayon.", "Each table takes up its diameter, not its radius.")]] })]]),
    solution: [`${D} ÷ 2 = ${D / 2}`, `${n} × ${D} = ${n * D}`], hints: [c.t("Dans la rangée, chaque table compte pour un diamètre.", "In the row, each table counts for one diameter.")],
  };
};

/** Figures au tableau : compter les côtés et les angles droits. */
const FIG = {
  SQ: [["carré", "carrés"], ["square", "squares"], 4, 4], RE: [["rectangle", "rectangles"], ["rectangle", "rectangles"], 4, 4], TR: [["triangle", "triangles"], ["triangle", "triangles"], 3, 0],
  RH: [["losange sans angle droit", "losanges sans angle droit"], ["rhombus with no right angle", "rhombuses with no right angle"], 4, 0], RT: [["triangle rectangle", "triangles rectangles"], ["right-angled triangle", "right-angled triangles"], 3, 1],
  CI: [["cercle", "cercles"], ["circle", "circles"], 0, 0],
} as const;
const tableau: Case = (r, d, c) => {
  const kinds = (d === 1 ? ["SQ", "RE", "TR"] : d === 2 ? ["SQ", "RE", "RH", "RT"] : ["SQ", "RE", "RH", "RT", "CI"]) as (keyof typeof FIG)[];
  const pick = r.shuffle(kinds).slice(0, 3), ns = pick.map(() => r.int(1, 3)), f = (k: keyof typeof FIG, n: number) => `${n} ${c.t(FIG[k][0][n > 1 ? 1 : 0], FIG[k][1][n > 1 ? 1 : 0])}`;
  const sides = sumOf(pick.map((k, i) => FIG[k][2] * ns[i]!)), rights = sumOf(pick.map((k, i) => FIG[k][3] * ns[i]!));
  const st = c.t(`Au tableau, l'enseignant dessine ${and(c, pick.map((k, i) => f(k, ns[i]!)))}.`, `On the board, the teacher draws ${and(c, pick.map((k, i) => f(k, ns[i]!)))}.`);
  const sl = pick.map((k, i) => `${ns[i]} × ${FIG[k][2]}`).join(" + "), rl = pick.map((k, i) => `${ns[i]} × ${FIG[k][3]}`).join(" + ");
  if (d === 1) return { statement: st, question: c.t("Combien y a-t-il de côtés en tout ?", "How many sides are there in all?"), input: "number", spec: num(sides), solution: [`${sl} = ${sides}`], hints: [c.t("Un carré et un rectangle ont 4 côtés, un triangle 3.", "A square and a rectangle have 4 sides, a triangle has 3.")] };
  if (d === 2) return { statement: st, question: c.t("Combien y a-t-il d'angles droits en tout ?", "How many right angles are there in all?"), input: "number", spec: num(rights), solution: [`${rl} = ${rights}`], hints: [c.t("Carré et rectangle : 4 angles droits ; triangle rectangle : 1 ; ce losange : 0.", "Square and rectangle: 4 right angles; right-angled triangle: 1; this rhombus: 0.")] };
  return {
    statement: st, question: c.t("Combien y a-t-il de côtés et d'angles droits en tout ?", "How many sides and how many right angles are there in all?"),
    ...multi([["c", c.t("Côtés", "Sides"), num(sides)], ["a", c.t("Angles droits", "Right angles"), num(rights)]]),
    solution: [c.t(`Côtés : ${sl} = ${sides}`, `Sides: ${sl} = ${sides}`), c.t(`Angles droits : ${rl} = ${rights}`, `Right angles: ${rl} = ${rights}`)], hints: [c.t("Un cercle n'a ni côté ni angle.", "A circle has no sides and no angles.")],
  };
};

/** Découpages : ce que donnent les diagonales d'un carré, d'un rectangle, d'un losange. */
const decoupe: Case = (r, d, c) => {
  const L = {
    tri2: c.t("deux triangles rectangles isocèles", "two right isosceles triangles"), eq2: c.t("deux triangles équilatéraux", "two equilateral triangles"), re2: c.t("deux rectangles", "two rectangles"), sq2: c.t("deux carrés", "two squares"),
    is4: c.t("quatre triangles isocèles", "four isosceles triangles"), rt4: c.t("quatre triangles rectangles identiques", "four identical right-angled triangles"), ri4: c.t("quatre triangles rectangles isocèles", "four right isosceles triangles"),
    eq4: c.t("quatre triangles équilatéraux", "four equilateral triangles"), sq4: c.t("quatre carrés", "four squares"),
  };
  const who = r.pick(WHO), q1 = c.t("Que sont les morceaux obtenus ?", "What are the pieces?");
  if (d === 1) {
    const s = r.int(6, 30);
    return {
      statement: c.t(`${who} découpe une feuille carrée de ${s} cm de côté le long d'une de ses diagonales.`, `${who} cuts a square sheet of side ${s} cm along one of its diagonals.`), question: q1,
      ...choice(r, L.tri2, [[L.eq2, c.t("La diagonale est plus longue que le côté : pas équilatéraux.", "The diagonal is longer than the side: not equilateral.")], [L.re2, c.t("Une diagonale coupe en triangles.", "A diagonal cuts into triangles.")], [L.sq2, c.t("Une diagonale coupe en triangles.", "A diagonal cuts into triangles.")]]),
      solution: [c.t("Chaque morceau a deux côtés du carré, égaux, qui forment un angle droit.", "Each piece has two sides of the square, equal, that form a right angle."), L.tri2], hints: [c.t("Regarde le coin du carré qui reste dans chaque morceau.", "Look at the corner of the square left in each piece.")],
    };
  }
  if (d === 2) {
    const W = r.int(6, 20), Lg = W + r.int(3, 15);
    return {
      statement: c.t(`${who} découpe une feuille rectangulaire de ${Lg} cm sur ${W} cm le long de ses deux diagonales.`, `${who} cuts a rectangular sheet of ${Lg} cm by ${W} cm along both of its diagonals.`), question: q1,
      ...choice(r, L.is4, [[L.rt4, c.t("Les diagonales d'un rectangle ne sont pas perpendiculaires.", "The diagonals of a rectangle are not perpendicular.")], [L.tri2, c.t("Deux diagonales donnent quatre morceaux.", "Two diagonals give four pieces.")], [L.sq4, c.t("Des diagonales coupent en triangles.", "Diagonals cut into triangles.")]]),
      solution: [c.t("Les diagonales d'un rectangle ont la même longueur et se coupent en leur milieu.", "The diagonals of a rectangle have the same length and cut each other at their midpoint."), c.t("Chaque morceau a deux côtés égaux (deux demi-diagonales) : isocèle.", "Each piece has two equal sides (two half-diagonals): isosceles.")],
      hints: [c.t("Que sais-tu des diagonales d'un rectangle ?", "What do you know about the diagonals of a rectangle?")],
    };
  }
  const k = r.int(1, 5), rh = r.pick([true, false]);
  if (rh) return {
    statement: c.t(`${who} découpe une feuille en forme de losange, de côté ${5 * k} cm et de diagonales ${6 * k} cm et ${8 * k} cm, le long de ses deux diagonales.`, `${who} cuts a rhombus-shaped sheet, with sides of ${5 * k} cm and diagonals of ${6 * k} cm and ${8 * k} cm, along both of its diagonals.`), question: q1,
    ...choice(r, L.rt4, [[L.ri4, c.t("Les diagonales n'ont pas la même longueur : les morceaux ne sont pas isocèles.", "The diagonals are not the same length: the pieces are not isosceles.")], [L.eq4, c.t("Les morceaux ont un angle droit.", "The pieces have a right angle.")], [L.is4, c.t("Les demi-diagonales n'ont pas la même longueur.", "The half-diagonals are not the same length.")]]),
    solution: [c.t("Les diagonales d'un losange sont perpendiculaires et se coupent en leur milieu.", "The diagonals of a rhombus are perpendicular and cut each other at their midpoint."), c.t(`Morceaux : côtés de ${3 * k} cm, ${4 * k} cm et ${5 * k} cm, avec un angle droit.`, `Pieces: sides of ${3 * k} cm, ${4 * k} cm and ${5 * k} cm, with a right angle.`)],
    hints: [c.t("Les diagonales d'un losange se coupent à angle droit.", "The diagonals of a rhombus cross at a right angle.")],
  };
  const s = r.int(6, 30);
  return {
    statement: c.t(`${who} découpe une feuille carrée de ${s} cm de côté le long de ses deux diagonales.`, `${who} cuts a square sheet of side ${s} cm along both of its diagonals.`), question: q1,
    ...choice(r, L.ri4, [[L.eq4, c.t("Les morceaux ont un angle droit.", "The pieces have a right angle.")], [L.tri2, c.t("Deux diagonales donnent quatre morceaux.", "Two diagonals give four pieces.")], [L.sq4, c.t("Des diagonales coupent en triangles.", "Diagonals cut into triangles.")]]),
    solution: [c.t("Les diagonales d'un carré sont perpendiculaires et de même longueur.", "The diagonals of a square are perpendicular and the same length."), c.t("Chaque morceau a un angle droit entre deux demi-diagonales égales.", "Each piece has a right angle between two equal half-diagonals.")],
    hints: [c.t("Le carré a les propriétés du rectangle ET du losange.", "A square has the properties of a rectangle AND of a rhombus.")],
  };
};

// ───────────────────────── Fréquences ─────────────────────────
/** Notes d'une classe regroupées en classes [a ; b[. */
const notes: Case = (r, d, c) => {
  const N = d === 1 ? r.int(12, 20) : r.pick([20, 25]), j = r.int(0, 2), lo = 5 * j, hi = lo + 5;
  let ms: number[]; do ms = Array.from({ length: N }, () => r.int(2, 19)); while (!ms.some((m) => m >= lo && m < hi) || !ms.includes(hi));
  const inC = ms.filter((m) => m >= lo && m < hi), n = inC.length, cum = ms.filter((m) => m < hi).length, I = `[${lo} ; ${hi}[`;
  const st = c.t(`Voici les notes sur 20 des ${N} élèves d'une classe de Bertoua : ${ms.join(" ; ")}.`, `Here are the marks out of 20 of the ${N} pupils of a class in Bertoua: ${ms.join(", ")}.`);
  const cl = c.t(`la classe ${I} (${lo} compris, ${hi} exclu)`, `the class ${I} (${lo} included, ${hi} excluded)`);
  if (d === 1) return {
    statement: st, question: c.t(`Combien de notes sont dans ${cl} ?`, `How many marks are in ${cl}?`), input: "number",
    spec: num(n, { pit: [[ms.filter((m) => m >= lo && m <= hi).length, c.t(`${hi} est exclu de la classe.`, `${hi} is excluded from the class.`)]] }),
    solution: [c.t(`Notes de ${lo} à ${hi - 1} : ${inC.join(", ")}.`, `Marks from ${lo} to ${hi - 1}: ${inC.join(", ")}.`), c.t(`Effectif : ${n}.`, `Frequency: ${n}.`)], hints: [c.t("Barre chaque note comptée pour ne pas l'oublier ni la compter deux fois.", "Cross out each mark you count so you do not miss it or count it twice.")],
  };
  if (d === 2) return {
    statement: st, question: c.t(`Quelle est la fréquence de ${cl}, en pourcentage ?`, `What is the relative frequency of ${cl}, as a percentage?`), input: "number",
    spec: num((100 * n) / N, { pit: [[n, c.t("C'est l'effectif. La fréquence le divise par l'effectif total.", "That is the frequency. The relative frequency divides it by the total.")]] }),
    solution: [c.t(`Effectif de la classe : ${n}.`, `Frequency of the class: ${n}.`), `${n} ÷ ${N} × 100 = ${(100 * n) / N} %`], hints: [c.t("Fréquence = effectif ÷ effectif total.", "Relative frequency = frequency ÷ total.")],
  };
  return {
    statement: st, question: c.t(`Donne l'effectif de ${cl}, puis la fréquence cumulée croissante des notes inférieures à ${hi}, en pourcentage.`, `Give the frequency of ${cl}, then the cumulative relative frequency of the marks below ${hi}, as a percentage.`),
    ...multi([["n", c.t("Effectif", "Frequency"), num(n)], ["f", c.t("Fréquence cumulée (%)", "Cumulative relative frequency (%)"), num((100 * cum) / N)]]),
    solution: [c.t(`Effectif de ${I} : ${n}.`, `Frequency of ${I}: ${n}.`), c.t(`Notes inférieures à ${hi} : ${cum}.`, `Marks below ${hi}: ${cum}.`), `${cum} ÷ ${N} × 100 = ${(100 * cum) / N} %`], hints: [c.t("Cumuler, c'est compter toutes les notes depuis 0.", "Cumulative means counting all the marks from 0.")],
  };
};

/** Enquête sur les panneaux solaires et les téléviseurs : fréquence ↔ effectif. */
const enquete: Case = (r, d, c) => {
  if (d < 3) {
    let N: number, k: number; do { N = r.pick([20, 25, 40, 50, 80, 200]); k = r.int(1, N - 1); } while ((100 * k) % N !== 0);
    const p = (100 * k) / N;
    if (d === 1) return {
      statement: c.t(`Dans une enquête auprès de ${N} ménages de Garoua, la fréquence des ménages qui ont un panneau solaire est ${p} %.`, `In a survey of ${N} households in Garoua, the relative frequency of households with a solar panel is ${p}%.`),
      question: c.t("Combien de ménages ont un panneau solaire ?", "How many households have a solar panel?"), input: "number",
      spec: num(k, { pit: [[p, c.t("C'est la fréquence en pourcentage, pas l'effectif.", "That is the relative frequency as a percentage, not the frequency.")]] }), solution: [`${N} × ${p} ÷ 100 = ${k}`], hints: [c.t("Effectif = fréquence × effectif total.", "Frequency = relative frequency × total.")],
    };
    return {
      statement: c.t(`Dans une enquête à Garoua, ${k} ménages ont un panneau solaire, soit une fréquence de ${p} %.`, `In a survey in Garoua, ${k} households have a solar panel, which is a relative frequency of ${p}%.`),
      question: c.t("Combien de ménages ont été interrogés ?", "How many households were surveyed?"), input: "number",
      spec: num(N, { pit: [[q(k * p, 100), c.t(`On ne prend pas ${p} % de ${k} : ${k} est ${p} % du total.`, `Do not take ${p}% of ${k}: ${k} is ${p}% of the total.`)]] }), solution: [c.t(`${p} % du total = ${k}`, `${p}% of the total = ${k}`), `${k} × 100 ÷ ${p} = ${N}`], hints: [c.t("Total = effectif ÷ fréquence.", "Total = frequency ÷ relative frequency.")],
    };
  }
  let N: number, f: number[], j: number;
  do { N = r.pick([20, 25, 40, 50]); j = r.int(0, 3); f = [0, 1, 2].map(() => r.int(1, Math.floor(N / 3))); f.push(N - sumOf(f)); } while (f[3]! < 1 || (100 * f[j]!) % N !== 0);
  const p = (100 * f[j]!) / N, K = N - f[j]!, tv = (v: number) => c.t(`${v} téléviseur${v > 1 ? "s" : ""}`, `${v} TV set${v === 1 ? "" : "s"}`);
  const list = f.map((x, v) => `${tv(v)}${c.t(" : ", ": ")}${v === j ? "?" : x}`).join(c.t(" ; ", "; "));
  return {
    statement: c.t(`Dans une enquête à Garoua, on a demandé aux ménages combien de téléviseurs ils possèdent. Effectifs : ${list}. La fréquence de « ${tv(j)} » est ${p} %.`, `In a survey in Garoua, households were asked how many TV sets they own. Frequencies: ${list}. The relative frequency of "${tv(j)}" is ${p}%.`),
    question: c.t(`Combien de ménages ont ${tv(j)}, et combien de ménages ont été interrogés ?`, `How many households have ${tv(j)}, and how many households were surveyed?`),
    ...multi([["x", c.t("Effectif manquant", "Missing frequency"), num(f[j]!)], ["n", c.t("Effectif total", "Total"), num(N)]]),
    solution: [c.t(`Les autres ménages : ${K}, soit ${100 - p} % du total.`, `The other households: ${K}, that is ${100 - p}% of the total.`), `${K} × 100 ÷ ${100 - p} = ${N}`, `${N} − ${K} = ${f[j]}`], hints: [c.t(`Les effectifs connus représentent ${100 - p} % du total.`, `The known frequencies make up ${100 - p}% of the total.`)],
  };
};

/** Championnat scolaire : relire des effectifs cumulés. */
const buts: Case = (r, d, c) => {
  const N = r.pick([20, 25, 50]);
  let f: number[]; do { f = [0, 1, 2, 3].map(() => r.int(1, Math.floor(N / 3))); f.push(N - sumOf(f)); } while (f[4]! < 1);
  const C = f.map((_, i) => sumOf(f.slice(0, i + 1)));
  const st = c.t(`Dans un championnat scolaire de football à Buea, les effectifs cumulés croissants des buts par match (matchs avec au plus 0, 1, 2, 3 et 4 buts) sont : ${and(c, C.map(String))}.`, `In a school football league in Buea, the cumulative frequencies of goals per match (matches with at most 0, 1, 2, 3 and 4 goals) are: ${and(c, C.map(String))}.`);
  const X = r.int(1, 4), hint = c.t("Un effectif cumulé compte tous les matchs jusqu'à cette valeur.", "A cumulative frequency counts all the matches up to that value.");
  if (d === 1) return {
    statement: st, question: c.t(`Combien de matchs ont eu exactement ${X} but${X > 1 ? "s" : ""} ?`, `How many matches had exactly ${X} goal${X === 1 ? "" : "s"}?`), input: "number",
    spec: num(f[X]!, { pit: [[C[X]!, c.t(`C'est le nombre de matchs avec AU PLUS ${X} buts.`, `That is the number of matches with AT MOST ${X} goals.`)]] }), solution: [`${C[X]} − ${C[X - 1]} = ${f[X]}`], hints: [hint],
  };
  if (d === 2) return {
    statement: st, question: c.t(`Combien de matchs ont eu au moins ${X} but${X > 1 ? "s" : ""} ?`, `How many matches had at least ${X} goal${X === 1 ? "" : "s"}?`), input: "number",
    spec: num(N - C[X - 1]!, { pit: [[N - C[X]!, c.t(`« Au moins ${X} » compte aussi les matchs à ${X} buts.`, `"At least ${X}" also counts the matches with ${X} goals.`)], [C[X]!, c.t("C'est « au plus », pas « au moins ».", "That is \"at most\", not \"at least\".")]] }),
    solution: [c.t(`Total : ${N} matchs ; au plus ${X - 1} buts : ${C[X - 1]}.`, `Total: ${N} matches; at most ${X - 1} goals: ${C[X - 1]}.`), `${N} − ${C[X - 1]} = ${N - C[X - 1]!}`], hints: [hint, c.t("Au moins X = total − au plus (X − 1).", "At least X = total − at most (X − 1).")],
  };
  const Y = r.int(1, 3);
  return {
    statement: st, question: c.t(`Combien de matchs ont eu exactement ${X} but${X > 1 ? "s" : ""}, et quel pourcentage des matchs a eu au plus ${Y} but${Y > 1 ? "s" : ""} ?`, `How many matches had exactly ${X} goal${X === 1 ? "" : "s"}, and what percentage of the matches had at most ${Y} goal${Y === 1 ? "" : "s"}?`),
    ...multi([["x", c.t("Matchs", "Matches"), num(f[X]!)], ["p", c.t("Pourcentage", "Percentage"), num((100 * C[Y]!) / N)]]),
    solution: [`${C[X]} − ${C[X - 1]} = ${f[X]}`, `${C[Y]} ÷ ${N} × 100 = ${(100 * C[Y]!) / N} %`], hints: [hint, c.t("Le dernier effectif cumulé est l'effectif total.", "The last cumulative frequency is the total.")],
  };
};

/** Bibliothèque de l'école : fréquences écrites en décimaux. */
const biblio: Case = (r, d, c) => {
  let f: number[]; do { f = [0, 1, 2].map(() => 5 * r.int(1, 8)); f.push(100 - sumOf(f)); } while (f[3]! < 5);
  const j = r.int(0, 3), v = (x: number) => c.t(`${x} visite${x > 1 ? "s" : ""}`, `${x} visit${x === 1 ? "" : "s"}`);
  const list = f.map((x, i) => `${v(i)}${c.t(" : ", ": ")}${i === j ? "?" : dc(c, x, 100)}`).join(c.t(" ; ", "; "));
  const st = c.t(`Dans une enquête sur les visites à la bibliothèque de l'école chaque semaine, à Bamenda, les fréquences sont : ${list}.`, `In a survey on visits to the school library each week in Bamenda, the relative frequencies are: ${list}.`);
  const known = f.filter((_, i) => i !== j).map((x) => dc(c, x, 100)).join(" + "), l1 = `1 − (${known}) = ${dc(c, f[j]!, 100)}`, hint = c.t("La somme des fréquences vaut 1.", "The relative frequencies add up to 1.");
  if (d === 1) return {
    statement: st, question: c.t("Quelle est la fréquence manquante ?", "What is the missing relative frequency?"), input: "number",
    spec: num(q(f[j]!, 100), { decimal: true, pit: [[f[j]!, c.t("Donne la fréquence en décimal, pas en pourcentage.", "Give the relative frequency as a decimal, not a percentage.")]] }), solution: [l1], hints: [hint],
  };
  const N = 20 * r.int(1, 5);
  if (d === 2) return {
    statement: `${st} ${c.t(`${N} élèves ont répondu.`, `${N} pupils answered.`)}`, question: c.t(`Combien d'élèves font ${v(j)} par semaine ?`, `How many pupils make ${v(j)} a week?`), input: "number",
    spec: num((N * f[j]!) / 100, { pit: [[f[j]!, c.t("C'est la fréquence en pourcentage : multiplie par l'effectif total.", "That is the percentage: multiply by the total.")]] }), solution: [l1, `${N} × ${dc(c, f[j]!, 100)} = ${(N * f[j]!) / 100}`], hints: [hint, c.t("Effectif = fréquence × effectif total.", "Frequency = relative frequency × total.")],
  };
  const Y = r.int(1, 2), cum = sumOf(f.slice(0, Y + 1));
  return {
    statement: st, question: c.t(`Donne la fréquence manquante en pourcentage, puis la fréquence cumulée croissante de « au plus ${v(Y)} », en pourcentage.`, `Give the missing relative frequency as a percentage, then the cumulative relative frequency of "at most ${v(Y)}", as a percentage.`),
    ...multi([["m", c.t("Fréquence manquante (%)", "Missing relative frequency (%)"), num(f[j]!)], ["c", c.t("Fréquence cumulée (%)", "Cumulative relative frequency (%)"), num(cum)]]),
    solution: [l1, `${dc(c, f[j]!, 100)} = ${f[j]} %`, `${f.slice(0, Y + 1).join(" + ")} = ${cum} %`], hints: [hint, c.t("Cumuler : ajoute les fréquences depuis 0 visite.", "Cumulative: add the relative frequencies from 0 visits.")],
  };
};

// ───────────────────────── Intervalles ─────────────────────────
const IV = (a: string, b: string, lc: boolean, rc: boolean) => `${lc ? "[" : "]"}${a} ; ${b}${rc ? "]" : "["}`;
const BR = (c: Ctx) => c.t("(Un crochet tourné vers l'extérieur exclut la borne.)", "(A bracket turned outwards means the end is excluded.)");

/** Concours : conditions d'âge, nombre d'âges permis, deux concours. */
const concours: Case = (r, d, c) => {
  const A = r.int(14, 18), B = A + r.int(4, 8);
  const lft = (lc: boolean, x: number) => (lc ? c.t(`au moins ${x} ans`, `at least ${x} years old`) : c.t(`plus de ${x} ans`, `more than ${x} years old`));
  const rgt = (rc: boolean, x: number) => (rc ? c.t(`au plus ${x} ans`, `at most ${x} years old`) : c.t(`moins de ${x} ans`, `younger than ${x}`));
  if (d < 3) {
    const lc = r.pick([true, false]), rc = r.pick([true, false]), lo = lc ? A : A + 1, hi = rc ? B : B - 1;
    const st = c.t(`Pour passer un concours à Yaoundé, les candidats doivent avoir ${lft(lc, A)} et ${rgt(rc, B)}.`, `To sit a competitive exam in Yaounde, candidates must be ${lft(lc, A)} and ${rgt(rc, B)}.`);
    if (d === 1) return {
      statement: st, question: `${c.t("Quel intervalle donne les âges x permis ?", "Which interval gives the allowed ages x?")} ${BR(c)}`,
      ...choice(r, IV(`${A}`, `${B}`, lc, rc), [[IV(`${A}`, `${B}`, !lc, rc), c.t("Regarde si la première borne est comprise.", "Check whether the first end is included.")], [IV(`${A}`, `${B}`, lc, !rc), c.t("Regarde si la deuxième borne est comprise.", "Check whether the second end is included.")], [IV(`${A}`, `${B}`, !lc, !rc), c.t("Les deux crochets sont dans le mauvais sens.", "Both brackets face the wrong way.")]]),
      solution: [c.t(`${A} ${lc ? "compris" : "exclu"}, ${B} ${rc ? "compris" : "exclu"}.`, `${A} ${lc ? "included" : "excluded"}, ${B} ${rc ? "included" : "excluded"}.`), IV(`${A}`, `${B}`, lc, rc)],
      hints: [c.t("« Au moins » et « au plus » : borne comprise.", "\"At least\" and \"at most\": the end is included.")],
    };
    return {
      statement: st, question: c.t("Combien d'âges entiers sont permis ?", "How many whole-number ages are allowed?"), input: "number",
      spec: num(hi - lo + 1, { pit: [[B - A + 1, c.t("Vérifie les bornes exclues.", "Check the excluded ends.")], [B - A - 1, c.t("Vérifie les bornes comprises.", "Check the included ends.")]] }),
      solution: [c.t(`Âges permis : de ${lo} à ${hi}.`, `Allowed ages: from ${lo} to ${hi}.`), `${hi} − ${lo} + 1 = ${hi - lo + 1}`], hints: [c.t("Écris la liste des âges permis.", "Write the list of the allowed ages.")],
    };
  }
  const C = r.int(A + 1, B - 2), D = B + r.int(1, 5);
  return {
    statement: c.t(`À Yaoundé, le concours 1 demande des candidats d'${lft(true, A)} et de ${rgt(false, B)}. Le concours 2 demande des candidats de ${lft(false, C)} et d'${rgt(true, D)}.`, `In Yaounde, Exam 1 accepts candidates ${lft(true, A)} and ${rgt(false, B)}. Exam 2 accepts candidates ${lft(false, C)} and ${rgt(true, D)}.`),
    question: `${c.t("Quel intervalle donne les âges permis pour les deux concours ?", "Which interval gives the ages allowed for both exams?")} ${BR(c)}`,
    ...choice(r, IV(`${C}`, `${B}`, false, false), [[IV(`${A}`, `${D}`, true, true), c.t("C'est la réunion : permis pour au moins un concours.", "That is the union: allowed for at least one exam.")], [IV(`${C}`, `${B}`, true, true), c.t(`${C} et ${B} sont exclus.`, `${C} and ${B} are both excluded.`)], [IV(`${C}`, `${B}`, false, true), c.t(`${B} est exclu par le concours 1.`, `${B} is excluded by Exam 1.`)]]),
    solution: [`I = ${IV(`${A}`, `${B}`, true, false)}, J = ${IV(`${C}`, `${D}`, false, true)}`, `I ∩ J = ${IV(`${C}`, `${B}`, false, false)}`], hints: [c.t("Pour les deux : c'est l'intersection. Dessine les deux intervalles sur une droite.", "For both: that is the intersection. Draw both intervals on a line.")],
  };
};

/** Réfrigérateur à vaccins : températures permises, alarme. */
const vaccin: Case = (r, d, c) => {
  const lo = r.int(2, 4), hi = lo + r.int(4, 6), T = (x: number) => `${dc(c, x, 10)} °C`;
  const at = c.t("Au centre de santé de Kousseri, les vaccins", "At the health centre in Kousseri, vaccines");
  if (d === 1) {
    const good = r.pick([10 * lo, 10 * hi, r.int(10 * lo + 1, 10 * hi - 1)]);
    return {
      statement: c.t(`${at} doivent être gardés entre ${lo} °C et ${hi} °C, bornes comprises.`, `${at} must be kept between ${lo} °C and ${hi} °C, both included.`),
      question: c.t("Quelle température est permise ?", "Which temperature reading is allowed?"),
      ...choice(r, T(good), [[T(10 * lo - r.int(1, 9)), c.t(`C'est moins de ${lo} °C.`, `That is below ${lo} °C.`)], [T(10 * hi + r.int(1, 9)), c.t(`C'est plus de ${hi} °C.`, `That is above ${hi} °C.`)], [T(-10 * lo), c.t("C'est en dessous de zéro.", "That is below zero.")]]),
      solution: [`[${lo} ; ${hi}]`, `${lo} ≤ ${dc(c, good, 10)} ≤ ${hi}`], hints: [c.t("« Bornes comprises » : les crochets sont fermés.", "\"Both included\": the brackets are closed.")],
    };
  }
  if (d === 2) {
    const xs = r.shuffle([10 * lo, 10 * hi, ...uniq(4, () => r.int(10 * lo - 15, 10 * hi + 15)).filter((x) => x !== 10 * lo && x !== 10 * hi)]);
    const ok = xs.filter((x) => x > 10 * lo && x <= 10 * hi), n = ok.length;
    return {
      statement: c.t(`${at} doivent être à plus de ${lo} °C et au plus ${hi} °C, c'est-à-dire dans ]${lo} ; ${hi}]. Relevés de la semaine : ${xs.map(T).join(" ; ")}.`, `${at} must be warmer than ${lo} °C and at most ${hi} °C, that is in ]${lo} ; ${hi}]. This week's readings: ${xs.map(T).join("; ")}.`),
      question: c.t("Combien de relevés sont permis ?", "How many readings are allowed?"), input: "number",
      spec: num(n, { pit: [[n + 1, c.t(`${lo} °C est exclu : le crochet est ouvert.`, `${lo} °C is excluded: the bracket is open.`)]] }),
      solution: [c.t(`Permis : ${ok.map(T).join(" ; ")}.`, `Allowed: ${ok.map(T).join("; ")}.`), c.t(`${n} relevés`, `${n} readings`)], hints: [c.t("]a ; b] : a exclu, b compris.", "]a ; b]: a excluded, b included.")],
    };
  }
  return {
    statement: c.t(`${at} doivent rester dans [${lo} ; ${hi}] (en °C). L'alarme sonne quand la température sort de cet intervalle.`, `${at} must stay in [${lo} ; ${hi}] (in °C). The alarm rings when the temperature leaves this interval.`),
    question: `${c.t("Quel ensemble donne les températures qui font sonner l'alarme ?", "Which set gives the temperatures that make the alarm ring?")} ${BR(c)}`,
    ...choice(r, `]−∞ ; ${lo}[ ∪ ]${hi} ; +∞[`, [[`]−∞ ; ${lo}] ∪ [${hi} ; +∞[`, c.t(`${lo} et ${hi} sont permis : ils ne font pas sonner l'alarme.`, `${lo} and ${hi} are allowed: they do not set off the alarm.`)], [`]${lo} ; ${hi}[`, c.t("Ce sont des températures permises.", "Those are allowed temperatures.")], [`[${lo} ; ${hi}]`, c.t("C'est l'intervalle permis, pas l'alarme.", "That is the allowed interval, not the alarm.")]]),
    solution: [c.t(`L'alarme : x < ${lo} ou x > ${hi}.`, `Alarm: x < ${lo} or x > ${hi}.`), `]−∞ ; ${lo}[ ∪ ]${hi} ; +∞[`], hints: [c.t("Sortir de [a ; b], c'est être avant a ou après b.", "Leaving [a ; b] means being before a or after b.")],
  };
};

/** Menuisier : encadrer la longueur d'un morceau, le côté d'un champ carré. */
const isqrt = (n: number) => { let k = Math.floor(Math.sqrt(n)); while ((k + 1) * (k + 1) <= n) k++; while (k * k > n) k--; return k; };
const encadre: Case = (r, d, c) => {
  const lo = c.t("Borne inférieure", "Lower bound"), up = c.t("Borne supérieure", "Upper bound");
  if (d < 3) {
    let L: number, n: number; do { L = r.int(10, 40); n = r.int(3, 7); } while (L % n === 0 || (10 * L) % n === 0);
    const st = c.t(`Un menuisier de Bertoua coupe une poutre de ${L} m en ${n} morceaux égaux.`, `A carpenter in Bertoua cuts a beam of ${L} m into ${n} equal pieces.`);
    if (d === 1) {
      const a = Math.floor(L / n);
      return {
        statement: st, question: c.t("La longueur d'un morceau est entre quels deux nombres entiers consécutifs de mètres ?", "The length of each piece lies between which two consecutive whole numbers of metres?"), ...multi([["a", lo, num(a)], ["b", up, num(a + 1)]]),
        solution: [`${n} × ${a} = ${n * a} < ${L} < ${n * (a + 1)} = ${n} × ${a + 1}`, `${a} < ${L}/${n} < ${a + 1}`], hints: [c.t(`Cherche dans la table de ${n} les deux résultats autour de ${L}.`, `Look in the ${n} times table for the two results around ${L}.`)],
      };
    }
    const k = Math.floor((10 * L) / n);
    return {
      statement: st, question: c.t("Encadre la longueur d'un morceau au dixième près : a < longueur < b, avec b − a = 0,1.", "Frame the length of each piece to the tenth: a < length < b, with b − a = 0.1."),
      ...multi([["a", lo, num(q(k, 10), { decimal: true })], ["b", up, num(q(k + 1, 10), { decimal: true })]]),
      solution: [`${L} ÷ ${n} = ${dc(c, k, 10)}…`, `${dc(c, k, 10)} < ${L}/${n} < ${dc(c, k + 1, 10)}`], hints: [c.t("Pose la division et arrête-toi au premier chiffre après la virgule.", "Do the division and stop at the first digit after the decimal point.")],
    };
  }
  let A: number; do A = r.int(20, 200); while (isqrt(A) ** 2 === A);
  const a = isqrt(A), k = isqrt(100 * A);
  return {
    statement: c.t(`Un champ carré de Bertoua a une aire de ${A} m².`, `A square field in Bertoua has an area of ${A} m².`),
    question: c.t("Son côté est entre quels deux entiers consécutifs, et entre quels deux nombres au dixième près ?", "Its side lies between which two consecutive whole numbers, and between which two numbers to the tenth?"),
    ...multi([["a", c.t("Entier inférieur", "Lower whole number"), num(a)], ["b", c.t("Entier supérieur", "Upper whole number"), num(a + 1)], ["c", c.t("Dixième inférieur", "Lower tenth"), num(q(k, 10), { decimal: true })], ["d", c.t("Dixième supérieur", "Upper tenth"), num(q(k + 1, 10), { decimal: true })]]),
    solution: [`${a}² = ${a * a} < ${A} < ${(a + 1) ** 2} = ${a + 1}²`, `${dc(c, k * k, 100)} < ${A} < ${dc(c, (k + 1) ** 2, 100)}`, `${dc(c, k, 10)} < √${A} < ${dc(c, k + 1, 10)}`], hints: [c.t("Le côté c vérifie c² = aire : compare l'aire à des carrés.", "The side s has s² = area: compare the area with squares.")],
  };
};

/** Atelier : tolérance d'une pièce, centre et rayon d'un intervalle, deux machines. */
const tolerance: Case = (r, d, c) => {
  const mm = (x: number) => dc(c, x, 10), at = c.t("Dans un atelier de Douala,", "In a workshop in Douala,");
  if (d === 1) {
    const m = r.int(8, 30), t = r.int(1, 5), I = (a: number, b: number, cl: boolean) => IV(mm(a), mm(b), cl, cl);
    return {
      statement: c.t(`${at} un boulon doit mesurer ${m} mm, avec une tolérance de ${mm(t)} mm en plus ou en moins.`, `${at} a bolt must measure ${m} mm, with a tolerance of ${mm(t)} mm either way.`),
      question: `${c.t("Quel intervalle donne les longueurs acceptées, en mm ?", "Which interval gives the accepted lengths, in mm?")} ${BR(c)}`,
      ...choice(r, I(10 * m - t, 10 * m + t, true), [[I(10 * m - t, 10 * m + t, false), c.t("Les limites elles-mêmes sont acceptées.", "The limits themselves are accepted.")], [I(10 * m, 10 * m + t, true), c.t("La tolérance va dans les deux sens.", "The tolerance goes both ways.")], [I(10 * m - 2 * t, 10 * m + 2 * t, true), c.t(`On s'écarte de ${mm(t)} mm, pas du double.`, `The gap is ${mm(t)} mm, not twice that.`)]]),
      solution: [`${m} − ${mm(t)} = ${mm(10 * m - t)}`, `${m} + ${mm(t)} = ${mm(10 * m + t)}`, I(10 * m - t, 10 * m + t, true)], hints: [c.t("Enlève puis ajoute la tolérance.", "Take away, then add, the tolerance.")],
    };
  }
  if (d === 2) {
    const m = r.int(80, 300), t = r.int(1, 9);
    return {
      statement: c.t(`${at} une machine accepte les boulons dont la longueur est dans [${mm(m - t)} ; ${mm(m + t)}] (en mm).`, `${at} a machine accepts bolts whose length is in [${mm(m - t)} ; ${mm(m + t)}] (in mm).`),
      question: c.t("Quel est le centre de cet intervalle (la longueur visée) et son rayon (la tolérance) ?", "What is the centre of this interval (the target length) and its radius (the tolerance)?"),
      ...multi([["c", c.t("Centre (mm)", "Centre (mm)"), num(q(m, 10), { decimal: true })], ["r", c.t("Rayon (mm)", "Radius (mm)"), num(q(t, 10), { decimal: true })]]),
      solution: [`(${mm(m - t)} + ${mm(m + t)}) ÷ 2 = ${mm(m)}`, `(${mm(m + t)} − ${mm(m - t)}) ÷ 2 = ${mm(t)}`], hints: [c.t("Le centre est au milieu des deux bornes ; le rayon est la moitié de la longueur de l'intervalle.", "The centre is halfway between the ends; the radius is half the length of the interval.")],
    };
  }
  const a = r.int(80, 300), b = a + r.int(4, 12), cc = r.int(a + 1, b - 1), dd = b + r.int(1, 8);
  return {
    statement: c.t(`${at} la machine A accepte les longueurs dans [${mm(a)} ; ${mm(b)}] et la machine B dans [${mm(cc)} ; ${mm(dd)}] (en mm). Un boulon doit être accepté par les deux machines.`, `${at} machine A accepts lengths in [${mm(a)} ; ${mm(b)}] and machine B accepts lengths in [${mm(cc)} ; ${mm(dd)}] (in mm). A bolt must be accepted by both machines.`),
    question: c.t("Donne la plus petite et la plus grande longueur acceptées par les deux machines, puis la longueur de cet intervalle.", "Give the smallest and the largest length accepted by both machines, then the length of that interval."),
    ...multi([["a", c.t("Plus petite (mm)", "Smallest (mm)"), num(q(cc, 10), { decimal: true })], ["b", c.t("Plus grande (mm)", "Largest (mm)"), num(q(b, 10), { decimal: true })], ["l", c.t("Longueur (mm)", "Length (mm)"), num(q(b - cc, 10), { decimal: true })]]),
    solution: [`[${mm(a)} ; ${mm(b)}] ∩ [${mm(cc)} ; ${mm(dd)}] = [${mm(cc)} ; ${mm(b)}]`, `${mm(b)} − ${mm(cc)} = ${mm(b - cc)}`], hints: [c.t("Accepté par les deux : la plus grande des bornes de gauche, la plus petite des bornes de droite.", "Accepted by both: the larger of the left ends and the smaller of the right ends.")],
  };
};

// ───────────────────────── Variation ─────────────────────────
/** Carburant : variation directe, valeur, valeur réciproque. */
const carburant: Case = (r, d, c) => {
  const k = r.pick([730, 750, 790, 840, 850, 860]), x = r.int(5, 20), b0 = r.int(5, 40), b = b0 === x ? b0 + 1 : b0, C = k * x, Y = k * r.int(5, 40);
  const st = c.t(`Dans une station-service de Bamenda, ${x} litres d'essence coûtent ${c.fcfa(C)}. Le prix varie directement comme le nombre de litres.`, `At a petrol station in Bamenda, ${x} litres of petrol cost ${c.fcfa(C)}. The cost varies directly as the number of litres.`);
  const kl = `k = ${c.n(C)} ÷ ${x} = ${k}`;
  if (d === 1) return {
    statement: st, question: c.t(`Combien coûtent ${b} litres ?`, `How much do ${b} litres cost?`), input: "number",
    spec: num(k * b, { pit: [[C + (b - x), c.t("On n'ajoute pas la différence : on multiplie par le prix d'un litre.", "Do not add the difference: multiply by the price of one litre.")]] }), solution: [kl, `${k} × ${b} = ${c.n(k * b)}`], hints: ["C = kL"],
  };
  if (d === 2) return {
    statement: st, question: c.t(`Combien de litres peut-on acheter avec ${c.fcfa(Y)} ?`, `How many litres can be bought with ${c.fcfa(Y)}?`), input: "number",
    spec: num(Y / k), solution: [kl, `${c.n(Y)} ÷ ${k} = ${Y / k}`], hints: ["C = kL", c.t("Pour retrouver L, divise le prix par k.", "To find L, divide the cost by k.")],
  };
  return {
    statement: st, question: c.t(`Trouve la constante k de C = kL, puis le prix de ${b} litres, puis le nombre de litres achetés avec ${c.fcfa(Y)}.`, `Find the constant k in C = kL, then the cost of ${b} litres, then the number of litres bought with ${c.fcfa(Y)}.`),
    ...multi([["k", "k", num(k)], ["c", c.t("Prix (FCFA)", "Cost (FCFA)"), num(k * b)], ["l", "Litres", num(Y / k)]]),
    solution: [kl, `${k} × ${b} = ${c.n(k * b)}`, `${c.n(Y)} ÷ ${k} = ${Y / k}`], hints: ["C = kL"],
  };
};

/** Vitesse et durée d'un trajet : variation inverse. */
const vitesse: Case = (r, d, c) => {
  let v1: number, t1: number, D: number, v2: number;
  do { v1 = 10 * r.int(4, 10); t1 = r.int(2, 8); D = v1 * t1; v2 = 10 * r.int(3, 12); } while (v2 === v1 || D % v2 !== 0);
  const st = c.t(`Un car de Yaoundé à Bertoua met ${t1} h à la vitesse moyenne de ${v1} km/h. La durée varie inversement comme la vitesse.`, `A coach from Yaounde to Bertoua takes ${t1} h at an average speed of ${v1} km/h. The time varies inversely as the speed.`);
  const kl = `k = ${v1} × ${t1} = ${D}`, hint = c.t("Variation inverse : vitesse × durée reste constant.", "Inverse variation: speed × time stays the same.");
  if (d === 1) return {
    statement: st, question: c.t(`Combien d'heures met-il à ${v2} km/h ?`, `How many hours does it take at ${v2} km/h?`), input: "number",
    spec: num(D / v2, { pit: [[q(t1 * v2, v1), c.t("Plus vite, c'est MOINS de temps : la variation est inverse.", "Faster means LESS time: this is inverse variation.")]] }), solution: [kl, `${D} ÷ ${v2} = ${D / v2}`], hints: [hint],
  };
  if (d === 2) {
    let t2: number; do t2 = r.int(1, 12); while (t2 === t1 || D % t2 !== 0);
    return {
      statement: st, question: c.t(`À quelle vitesse doit-il rouler pour faire le trajet en ${t2} h ?`, `At what speed must it travel to make the journey in ${t2} h?`), input: "number",
      spec: num(D / t2, { pit: [[q(v1 * t2, t1), c.t("Moins de temps demande PLUS de vitesse.", "Less time needs MORE speed.")]] }), solution: [kl, `${D} ÷ ${t2} = ${D / t2}`], hints: [hint],
    };
  }
  const vs = [35, 40, 45, 48, 50, 60, 70, 72, 75, 80, 90, 100].filter((v) => (60 * D) % v === 0 && D % v !== 0);
  const v3 = vs.length ? r.pick(vs) : 7 * D, M = (60 * D) / v3;
  return {
    statement: st, question: c.t(`Trouve la constante k = vitesse × durée, puis la durée à ${v3} km/h, en heures et minutes.`, `Find the constant k = speed × time, then the time at ${v3} km/h, in hours and minutes.`),
    ...multi([["k", "k", num(D)], ["h", hh(c), num(Math.floor(M / 60))], ["m", "Minutes", num(M % 60)]]),
    solution: [kl, `${D} ÷ ${v3} = ${frac(D, v3)} h`, `${frac(D, v3)} × 60 = ${M} min = ${hmin(M)}`], hints: [hint, c.t("Change les heures en minutes : multiplie par 60.", "Turn the hours into minutes: multiply by 60.")],
  };
};

/** Variation conjointe : nourrir des chèvres ; creuser une tranchée. */
const conjointe: Case = (r, d, c) => {
  if (d < 3) {
    const k = 25 * r.int(2, 12), g1 = r.int(3, 15), n1 = r.int(3, 15), C1 = k * g1 * n1;
    let g2: number, n2: number; do { g2 = r.int(3, 20); n2 = r.int(3, 20); } while (g2 === g1 && n2 === n1);
    const st = c.t(`Le coût pour nourrir des chèvres varie conjointement comme le nombre de chèvres et le nombre de jours. Nourrir ${g1} chèvres pendant ${n1} jours coûte ${c.fcfa(C1)}.`, `The cost of feeding goats varies jointly as the number of goats and the number of days. Feeding ${g1} goats for ${n1} days costs ${c.fcfa(C1)}.`);
    const kl = `k = ${c.n(C1)} ÷ (${g1} × ${n1}) = ${k}`;
    if (d === 1) return {
      statement: st, question: c.t(`Combien coûte la nourriture de ${g2} chèvres pendant ${n2} jours ?`, `How much does it cost to feed ${g2} goats for ${n2} days?`), input: "number",
      spec: num(k * g2 * n2, { pit: [[q(C1 * g2, g1), c.t("Le nombre de jours change aussi.", "The number of days changes too.")]] }), solution: ["C = k × g × n", kl, `${k} × ${g2} × ${n2} = ${c.n(k * g2 * n2)}`], hints: ["C = k × g × n"],
    };
    const C2 = k * g2 * n2;
    return {
      statement: st, question: c.t(`Pendant combien de jours peut-on nourrir ${g2} chèvres avec ${c.fcfa(C2)} ?`, `For how many days can ${g2} goats be fed with ${c.fcfa(C2)}?`), input: "number",
      spec: num(n2), solution: ["C = k × g × n", kl, `n = ${c.n(C2)} ÷ (${k} × ${g2}) = ${n2}`], hints: ["C = k × g × n", c.t("Divise le coût par k et par le nombre de chèvres.", "Divide the cost by k and by the number of goats.")],
    };
  }
  const m = r.int(2, 5), w1 = r.int(2, 8), t1 = r.int(2, 9), L1 = m * w1 * t1;
  let w2: number, t2: number; do { w2 = r.int(2, 12); t2 = r.int(2, 9); } while (w2 === w1);
  const L2 = m * w2 * t2;
  return {
    statement: c.t(`Le temps pour creuser une tranchée varie directement comme sa longueur et inversement comme le nombre d'ouvriers. ${w1} ouvriers creusent ${L1} m de tranchée en ${t1} jours.`, `The time needed to dig a trench varies directly as its length and inversely as the number of workers. ${w1} workers dig ${L1} m of trench in ${t1} days.`),
    question: c.t(`Combien de jours faut-il à ${w2} ouvriers pour creuser ${L2} m ?`, `How many days do ${w2} workers need to dig ${L2} m?`), input: "number",
    spec: num(t2, { pit: [[q(t1 * L2 * w2, L1 * w1), c.t("Plus d'ouvriers, c'est MOINS de jours.", "More workers means FEWER days.")]] }),
    solution: ["t = k × L ÷ w", `k = ${t1} × ${w1} ÷ ${L1} = ${frac(t1 * w1, L1)}`, `t = ${frac(t1 * w1, L1)} × ${L2} ÷ ${w2} = ${t2}`], hints: ["t = k × L ÷ w"],
  };
};

/** Distance de freinage : variation comme le carré de la vitesse. */
const freinage: Case = (r, d, c) => {
  const st0 = c.t("La distance de freinage d'une voiture varie directement comme le carré de sa vitesse.", "The braking distance of a car varies directly as the square of its speed.");
  if (d === 1) {
    const m = r.int(2, 5), up = r.pick([true, false]);
    return up ? {
      statement: st0, question: c.t(`Si la vitesse est multipliée par ${m}, par combien la distance de freinage est-elle multipliée ?`, `If the speed is multiplied by ${m}, by how many times is the braking distance multiplied?`), input: "number",
      spec: num(m * m, { pit: [[m, c.t("La distance suit le CARRÉ de la vitesse.", "The distance follows the SQUARE of the speed.")], [2 * m, c.t("Le carré de m, c'est m × m, pas 2 × m.", "The square of m is m × m, not 2 × m.")]] }), solution: ["d = kv²", `(${m}v)² = ${m * m}v²`], hints: ["d = kv²"],
    } : {
      statement: st0, question: c.t(`Si la distance de freinage est multipliée par ${m * m}, par combien la vitesse a-t-elle été multipliée ?`, `If the braking distance is multiplied by ${m * m}, by how many times was the speed multiplied?`), input: "number",
      spec: num(m, { pit: [[m * m, c.t("La distance est multipliée par le CARRÉ du facteur de vitesse.", "The distance is multiplied by the SQUARE of the speed factor.")]] }), solution: ["d = kv²", `${m}² = ${m * m}`], hints: ["d = kv²"],
    };
  }
  const k = r.int(1, 3), a = r.int(2, 6), b0 = r.int(2, 9), b = b0 === a ? a + 1 : b0, D1 = k * a * a, D2 = k * b * b, K = frac(D1, 100 * a * a);
  const st = `${st0} ${c.t(`À ${10 * a} km/h, elle vaut ${D1} m.`, `At ${10 * a} km/h it is ${D1} m.`)}`, kl = `k = ${D1} ÷ ${10 * a}² = ${K}`;
  if (d === 2) return {
    statement: st, question: c.t(`Quelle est la distance de freinage à ${10 * b} km/h ?`, `What is the braking distance at ${10 * b} km/h?`), input: "number",
    spec: num(D2, { pit: [[q(D1 * b, a), c.t("La distance suit le CARRÉ de la vitesse, pas la vitesse.", "The distance follows the SQUARE of the speed, not the speed.")]] }), solution: ["d = kv²", kl, `d = ${K} × ${10 * b}² = ${D2}`], hints: ["d = kv²"],
  };
  return {
    statement: st, question: c.t(`À quelle vitesse la distance de freinage vaut-elle ${D2} m ?`, `At what speed is the braking distance ${D2} m?`), input: "number",
    spec: num(10 * b, { pit: [[q(10 * a * D2, D1), c.t("La distance suit le CARRÉ de la vitesse : prends une racine carrée.", "The distance follows the SQUARE of the speed: take a square root.")]] }),
    solution: ["d = kv²", kl, `v² = ${D2} ÷ ${K} = ${100 * b * b}`, `v = √${100 * b * b} = ${10 * b}`], hints: ["d = kv²", c.t("Trouve v², puis sa racine carrée.", "Find v², then its square root.")],
  };
};

export const SITU_2 = {
  "situ-estimation": situ("estimation", [courses, chantier, trajet, pesee]),
  "situ-decimaux-ranger": situ("decimaux-ranger", [course, saut, regle, taille]),
  "situ-numeration": situ("numeration", [tontine, recensement, stade, tombola]),
  "situ-commerce": situ("commerce", [poisson, couture, moto, casier]),
  "situ-duree": situ("duree", [ecole, tournoi, train, ferme]),
  "situ-fraction-egales": situ("fraction-egales", [champ, devoir, heure, club]),
  "situ-figures-planes": situ("figures-planes", [terrain, rond, tableau, decoupe]),
  "situ-frequences": situ("frequences", [notes, enquete, buts, biblio]),
  "situ-intervalles": situ("intervalles", [concours, vaccin, encadre, tolerance]),
  "situ-variation": situ("variation", [carburant, vitesse, conjointe, freinage]),
} as const;
