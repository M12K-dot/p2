/** Calcul numérique et littéral, équations, inéquations, systèmes. */
import { type E, type P, Q, type Real, beau, contient, decQ, deg, diviseurs, ecrire, ecrireF, ecrirePoly, ecrireQ, ecrireR, enP, estDecimal, estNul, factoriser, fraction, lire, nombre, pDeriver, pDiviser, pEn, pFois, pMoins, pgcd, polynome, racinesRationnelles, racinesReelles, valeur, valeurExacte, variables } from "../formel";
import { type Corrige, type Relation, type Solveur, type Sujet, expressionEnTete, expressions, fonctions, nb, polyDe, relations } from "../extraire";
import { solve } from "../../quadratic";
import { exact } from "../../numbers";

const estFr = (e: E): boolean => e.k === "b" && e.op === "/" && e.a.k === "n" && e.b.k === "n" && e.a.v.isInteger() && e.b.v.isInteger();
const N = (e: E): boolean => e.k === "n" || estFr(e) || (e.k === "neg" && N(e.a));
const val = (e: E): Q | null => (e.k === "n" ? e.v : estFr(e) && e.k === "b" ? (e.a as { v: Q }).v.div((e.b as { v: Q }).v) : e.k === "neg" && N(e.a) ? val(e.a)!.neg() : null);

/** Effectue une opération prioritaire à la fois : parenthèses, puissances, × ÷, + −. */
function reduireUnPas(e: E): E {
  if (N(e)) { const v = val(e)!; return v.sign() < 0 ? { k: "neg", a: { k: "n", v: v.neg() } } : { k: "n", v }; }
  if (e.k === "neg") return { ...e, a: reduireUnPas(e.a) };
  if (e.k !== "b") return e;
  if (!N(e.a) && !N(e.b)) return { ...e, a: reduireUnPas(e.a), b: reduireUnPas(e.b) };
  if (!N(e.a)) return { ...e, a: reduireUnPas(e.a) };
  if (!N(e.b)) return { ...e, b: reduireUnPas(e.b) };
  const a = val(e.a)!, b = val(e.b)!;
  const v = e.op === "+" ? a.add(b) : e.op === "-" ? a.sub(b) : e.op === "*" ? a.mul(b) : e.op === "/" ? a.div(b) : a.pow(Number(b.n));
  return v.sign() < 0 ? { k: "neg", a: { k: "n", v: v.neg() } } : { k: "n", v };
}

/** Expression à calculer : dans la question, ou nommée dans l'énoncé. */
function aCalculer(s: Sujet, vars = ""): { nom: string; e: E; src: string } | null {
  const ici = expressions(s.q, vars);
  if (ici.size === 1) { const [nom, x] = [...ici][0]!; return { nom, ...x }; }
  if (ici.size > 1) return null;
  const cites = [...expressions(s.e, vars)].filter(([n]) => new RegExp(`(?<![A-Za-zÀ-ÿ'(])${n}(?![A-Za-zÀ-ÿ(])`).test(s.q));
  if (cites.length === 1) return { nom: cites[0]![0], ...cites[0]![1] };
  if (cites.length) return null;
  // « 45,7 + 8,96 » posé seul, ou après « Calculer : ».
  const m = /^(?:.*?(?:calcul\w*|effectu\w*|evaluate|work out|simplif\w*|suivants?|value of|determin\w*|find|ecri\w*|[ée]cri\w*|mettre|donner|d[ée]velopper et (?:simplifier|r[ée]duire))\b[^0-9(√-]*)?(?=[-(√\d])/i.exec(s.q);
  if (!m) return null;
  const x = expressionEnTete(s.q.slice(m[0].length), vars);
  if (!x || !/[+\-×*÷:/^√]/.test(x.src.replace(/^-/, ""))) return null;
  // Rien d'autre que l'expression, à la ponctuation près.
  if (/[a-zA-Z0-9=%°]/.test(s.q.slice(m[0].length + x.src.length).replace(/\b(sous|donner|en|leaving|giving|and|et|give|as|to|in|its|puis)\b.*$/i, ""))) return null;
  return { nom: "", e: x.e, src: x.src };
}

const calculNumerique: Solveur = (s) => {
  // « Développer (2√3 − 1)² » : sans lettre, c'est un calcul avec des radicaux.
  if (/developp/.test(s.pq) && !(/√/.test(s.q) && !/(?<![a-zà-ÿ])[a-z](?![a-zà-ÿ])/i.test(s.q.replace(/ et /g, " ")))) return null;
  if (/(encadr|arrondi|approch|probab|limite|deriv|factoris|resou|solve|forme? algebrique|complex|parmi|convert|…|\.\.\.|newton|base |_two|_five|_ten)/.test(s.pq)) return null;
  const x = aCalculer(s);
  if (!x || variables(x.e).size || contient(x.e, (y) => y.k === "c" || (y.k === "f" && y.n !== "√"))) return null;
  if (/_/.test(x.src) || /[+×]\s*(…|\.\.\.)/.test(`${s.q} ${s.e}`)) return null;
  const pre = x.nom ? `${x.nom} = ` : "", radical = contient(x.e, (y) => y.k === "f");
  const r = valeurExacte(x.e);
  if (r.kind !== "exact") return null;
  if (radical) {
    const etapes = [`${pre}${ecrire(x.e)}`];
    const vus = new Set<string>();
    const voir = (y: E) => {
      if (y.k === "f" && y.n === "√" && !variables(y.a).size) {
        const d = valeurExacte(y.a);
        if (d.kind === "exact" && d.p.isInteger() && d.q.isZero()) {
          const v = valeurExacte(y), t = ecrireR(v);
          if (t !== `√${d.p}` && !vus.has(t)) {
            vus.add(t);
            const k = v.kind === "exact" ? (v.q.isZero() ? null : v.q.n) : null;
            etapes.push(k ? `√${d.p} = √(${k * k} × ${v.kind === "exact" ? v.r : ""}) = ${t}` : `√${d.p} = ${t}`);
          }
        }
      }
      if (y.k === "b") { voir(y.a); voir(y.b); } else if (y.k === "neg" || y.k === "f") voir(y.a);
    };
    voir(x.e);
    etapes.push(s.t(`On remplace et on réunit les termes semblables : ${pre}${ecrireR(r)}.`, `Substitute and collect like terms: ${pre}${ecrireR(r)}.`));
    return { competence: "radicaux", reponse: `${pre}${ecrireR(r)}`, etapes };
  }
  const v = (r as Extract<Real, { kind: "exact" }>).p;
  // « 756/441 » : fraction à simplifier.
  if (x.e.k === "b" && estFr(x.e)) return irreductible(s, val(x.e.a)!, val(x.e.b)!, pre);
  if (N(x.e)) return null;
  const etapes = [`${pre}${ecrire(x.e)}`];
  let e = x.e;
  const frac = contient(x.e, (y) => y.k === "b" && y.op === "/") && !/[.,]\d/.test(x.src), dec = /\d[.,]\d/.test(x.src);
  const puiss = contient(x.e, (y) => y.k === "b" && y.op === "^");
  // 10^5 × 10^−2 : on garde les puissances de dix.
  if (puiss) {
    const d10 = puissanceDe10(v);
    if (/10\^n|puissance de (10|dix)|forme (de )?10\^/.test(s.pq) || (d10 !== null && Math.abs(d10) > 3)) {
      if (d10 === null) return null;
      return { competence: "puissances", reponse: beau(`${pre}10^(${d10})`), etapes: [...etapes, s.t("Produit : on additionne les exposants. Quotient : on les soustrait. Puissance de puissance : on les multiplie.", "Product: add the powers. Quotient: subtract them. Power of a power: multiply them."), beau(`${pre}10^(${d10})`)] };
    }
  }
  for (let k = 0; k < 12 && !N(e); k++) {
    e = reduireUnPas(e);
    const t = `${pre}${ecrire(e, 0, frac)}`;
    if (etapes[etapes.length - 1] !== t) etapes.push(t);
  }
  const rep = frac && !v.isInteger() ? ecrireQ(v) : estDecimal(v) ? decQ(v) : ecrireQ(v);
  const relatif = contient(x.e, (y) => y.k === "neg");
  const ops = x.src.replace(/^-/, "").match(/[+\-×*÷:/]/g) ?? [];
  const competence = puiss && !dec && !frac ? "puissances" : /\d\s*\/\s*\d/.test(x.src) && !dec ? "fraction-calcul" : relatif ? "relatifs" : dec && ops.length < 2 ? "decimaux-calcul" : ops.length >= 2 ? "priorites" : dec ? "decimaux-calcul" : "operations";
  etapes[etapes.length - 1] = `${pre}${rep}`;
  return { competence, reponse: `${pre}${rep}`, etapes };
};
function puissanceDe10(v: Q): number | null {
  if (v.sign() <= 0) return null;
  let n = v.n, d = v.d, k = 0;
  while (n % 10n === 0n) { n /= 10n; k++; }
  while (d % 10n === 0n) { d /= 10n; k--; }
  return n === 1n && d === 1n ? k : null;
}
function euclide(a: bigint, b: bigint): string[] {
  const o: string[] = [];
  let [x, y] = a > b ? [a, b] : [b, a];
  while (y) { o.push(`${x} = ${y} × ${x / y} + ${x % y}`); [x, y] = [y, x % y]; }
  return o;
}
function irreductible(s: Sujet, a: Q, b: Q, pre = ""): Corrige | null {
  if (!a.isInteger() || !b.isInteger() || b.isZero()) return null;
  const g = pgcd(a.n, b.n), v = a.div(b);
  if (g === 1n) return null;
  const c = v.isInteger() ? `${v.n}` : ecrireQ(v);
  return { competence: "fraction-calcul", reponse: `${pre}${c}`, etapes: [s.t(`On cherche le PGCD de ${a.n} et ${b.n} :`, `Find the HCF of ${a.n} and ${b.n}:`), ...euclide(a.n, b.n), s.t(`Le PGCD est ${g}. On divise les deux termes par ${g} :`, `The HCF is ${g}. Divide both terms by ${g}:`), `${a.n}/${b.n} = (${a.n} ÷ ${g})/(${b.n} ÷ ${g}) = ${c}`] };
}

const pgcdPpcm: Solveur = (s) => {
  const mg = /\b(pgcd|hcf|gcd|plus grand (diviseur )?commun|highest common)/.test(s.pq), ml = /\b(ppcm|lcm|plus petit (multiple )?commun|(lowest|least) common mult)/.test(s.pq);
  if (!mg && !ml) return null;
  let ns = (s.pq.replace(/^\s*\d+[.)] /, "").match(/\b\d+\b/g) ?? []).map(BigInt).filter((x) => x > 1n);
  const pr = /(?:de|of|entre|between|\()\s*(\d+(?:\s*[,;]\s*\d+)*\s*(?:et|and|,|;)\s*(?:de\s+)?\d+)/.exec(s.pq); if (pr) ns = pr[1]!.match(/\d+/g)!.map(BigInt);
  if (ns.length < 2) ns = (/(?:nombres?|numbers?|entiers?|pgcd|hcf)[^.]*/.exec(s.pe)?.[0].match(/\b\d+\b/g) ?? []).map(BigInt).filter((x) => x > 1n);
  if (ns.length < 2 || ns.length > 3 || ns.some((x) => x > 10n ** 9n)) return null;
  const g = ns.reduce(pgcd), m = ns.reduce((a, b) => (a / pgcd(a, b)) * b), nom = ns.join(s.t(" et ", " and "));
  const etapes: string[] = [];
  if (ns.length === 2) etapes.push(s.t("Divisions successives : on divise, puis on recommence avec le diviseur et le reste.", "Repeated division: divide, then start again with the divisor and the remainder."), ...euclide(ns[0]!, ns[1]!), s.t(`Le dernier reste non nul est ${g} : c'est le PGCD.`, `The last non-zero remainder is ${g}: this is the HCF.`));
  else etapes.push(...ns.map((x) => `${x} = ${decomposer(x)}`), s.t(`PGCD : on garde les facteurs communs, avec le plus petit exposant : ${g}.`, `HCF: keep the common factors with the lowest power: ${g}.`));
  if (ml) etapes.push(ns.length === 2 ? s.t(`PPCM = (${ns[0]} × ${ns[1]}) ÷ ${g} = ${m}.`, `LCM = (${ns[0]} × ${ns[1]}) ÷ ${g} = ${m}.`) : s.t(`PPCM : on prend tous les facteurs, avec le plus grand exposant : ${m}.`, `LCM: take every factor with the highest power: ${m}.`));
  const rep = [mg && s.t(`PGCD(${nom}) = ${g}`, `HCF of ${nom} = ${g}`), ml && s.t(`PPCM(${nom}) = ${m}`, `LCM of ${nom} = ${m}`)].filter(Boolean).join(" ; ");
  return { competence: "pgcd-ppcm", reponse: rep, etapes };
};
export function decomposer(n: bigint): string {
  const o: string[] = [];
  let x = n;
  for (let p = 2n; p * p <= x; p++) { let k = 0; while (x % p === 0n) { x /= p; k++; } if (k) o.push(k > 1 ? beau(`${p}^${k}`) : `${p}`); }
  if (x > 1n) o.push(`${x}`);
  return o.join(" × ") || `${n}`;
}
const premiers: Solveur = (s) => {
  if (!/(decompos\w*|express|write|ecri\w*).*(facteurs premiers|prime factors)/.test(s.pq)) return null;
  const ns = [...new Set((s.pq.match(/\b\d+\b/g) ?? []).map(BigInt))].filter((x) => x > 3n && x < 10n ** 10n);
  if (!ns.length || ns.length > 3) return null;
  return { competence: "premiers", reponse: ns.map((n) => `${n} = ${decomposer(n)}`).join(" ; "), etapes: [s.t("On divise par 2 tant que c'est possible, puis par 3, 5, 7…", "Divide by 2 as long as possible, then by 3, 5, 7…"), ...ns.map((n) => `${n} = ${decomposer(n)}`)] };
};
const irreductibleQ: Solveur = (s) => {
  if (!/(irreductible|simplest form|lowest terms|simplif\w* la fraction)/.test(s.pq)) return null;
  const m = [...s.q.matchAll(/(?<![\d/)])(\d+)\s*\/\s*(\d+)(?![\d/])/g)];
  return m.length === 1 && !/[+×÷]/.test(s.q) ? irreductible(s, Q.of(Number(m[0]![1])), Q.of(Number(m[0]![2]))) : null;
};

const scientifique: Solveur = (s) => {
  if (!/(notation|ecriture|forme) scientifique|standard form|scientific notation/.test(s.pq)) return null;
  const q = s.q.replace(/^.*?(scientifique|form|notation)/i, (x) => (/\d/.test(x) ? x : ""));
  const nom = aCalculer({ ...s, q });
  let v: Q | null = null, src = "";
  const seul = [...s.q.matchAll(/(?<![\w,.])\d+(?:[.,]\d+)?(?:\s*×\s*10\^\(?-?\d+\)?)?/g)].map((m) => m[0]);
  if (seul.length === 1) { const x = expressionEnTete(seul[0]!, ""); if (x) { const r = valeurExacte(x.e); if (r.kind === "exact") { v = r.p; src = seul[0]!; } } }
  else if (nom && !variables(nom.e).size) { const r = valeurExacte(nom.e); if (r.kind === "exact" && r.q.isZero()) { v = r.p; src = nom.nom || nom.src; } }
  if (!v || v.sign() <= 0 || !estDecimal(v)) return null;
  let k = 0, m = v;
  while (m.cmp(Q.of(10)) >= 0) { m = m.div(Q.of(10)); k++; }
  while (m.cmp(Q.ONE) < 0) { m = m.mul(Q.of(10)); k--; }
  const rep = beau(`${decQ(m)} × 10^(${k})`);
  return { competence: "notation-scientifique", reponse: rep, etapes: [s.t("On écrit a × 10ⁿ avec un seul chiffre non nul avant la virgule.", "Write a × 10ⁿ with one non-zero digit before the decimal point."), s.t(`La virgule se déplace de ${Math.abs(k)} rang${Math.abs(k) > 1 ? "s" : ""} vers la ${k < 0 ? "droite : l'exposant est négatif" : "gauche : l'exposant est positif"}.`, `The point moves ${Math.abs(k)} place${Math.abs(k) > 1 ? "s" : ""} to the ${k < 0 ? "right: the power is negative" : "left: the power is positive"}.`), `${beau(src)} = ${rep}`] };
};

/** Expression littérale visée par la question : dans la question, ou nommée dans l'énoncé. */
export function litterale(s: Sujet): { nom: string; e: E; v: string } | null {
  const f = [...fonctions(s.q)].concat([...fonctions(s.e)]).filter(([n]) => new RegExp(`(?<![A-Za-z'])${n}(?![A-Za-zÀ-ÿ'])`).test(s.q));
  const lits = [...expressions(s.q), ...expressions(s.e)].filter(([n, x]) => variables(x.e).size === 1 && new RegExp(`(?<![A-Za-zÀ-ÿ'(])${n}(?![A-Za-zÀ-ÿ])`).test(s.q));
  const noms = new Map([...f.map(([n, x]) => [n, { nom: `${n}(${x.v})`, e: x.e, v: x.v }] as const), ...lits.map(([n, x]) => [n, { nom: n, e: x.e, v: [...variables(x.e)][0]! }] as const)]);
  if (noms.size === 1) return [...noms.values()][0]!;
  if (noms.size > 1) return null;
  const m = /(?:developp\w*|factoris\w*|reduire|reduis|simplif\w*|expand|factori[sz]e|simplify|expression|completely|suivant\w*)[^(\d]*?(?=[-(\d]|[xtya]\^|[xtya] ?[+-])/i.exec(s.q);
  const x = m && expressionEnTete(s.q.slice(m.index + m[0].length), "xtya");
  const v = x ? [...variables(x.e)] : [];
  return x && v.length === 1 ? { nom: "", e: x.e, v: v[0]! } : null;
}

const developperS: Solveur = (s) => {
  if (!/(developp|expand|plus simplement|\bsimplif\w* l'expression|\breduire|\breduis|\bordonn|remove (the )?brackets)/.test(s.pq) || /(ordre (croissant|decroissant)|somme pondere)/.test(s.pq)) return null;
  const x = litterale(s);
  const p = x && polyDe(x.e, x.v);
  if (!x || !p || deg(p) < 1) return null;
  const pre = x.nom ? `${x.nom} = ` : "", r = ecrirePoly(p, x.v), etapes = [`${pre}${ecrire(x.e)}`];
  const termes: E[] = [];
  const sep = (e: E, sg: boolean): void => { if (e.k === "b" && (e.op === "+" || e.op === "-")) { sep(e.a, sg); sep(e.b, e.op === "+" ? sg : !sg); } else termes.push(sg ? e : { k: "neg", a: e }); };
  sep(x.e, true);
  for (const t of termes) { const u = t.k === "neg" ? t.a : t; if (contient(u, (y) => y.k === "b" && (y.op === "+" || y.op === "-"))) etapes.push(`${ecrire(u, 2)} = ${ecrirePoly(polynome(u, x.v)!, x.v)}`); }
  if (termes.length > 1) etapes.push(s.t("On supprime les parenthèses en faisant attention aux signes, puis on réunit les termes de même degré.", "Remove the brackets, watch the signs, then collect terms of the same degree."));
  etapes.push(`${pre}${r}`);
  return { competence: contient(x.e, (y) => y.k === "b" && y.op === "*" && y.a.k === "b") || contient(x.e, (y) => y.k === "b" && y.op === "^" && y.a.k === "b") ? "developper" : "reduire", reponse: `${pre}${r}`, etapes, partiel: /factoris|calculer .* pour/.test(s.pq) };
};
const factoriserS: Solveur = (s) => {
  if (!/(factoris|factori[sz]e|produit de (deux |plusieurs )?(facteurs|binomes)|produit de facteurs)/.test(s.pq)) return null;
  const x = litterale(s);
  const p = x && polyDe(x.e, x.v);
  if (!x || !p) return null;
  const f = factoriser(p, x.v), pre = x.nom ? `${x.nom} = ` : "";
  if (!f) return null;
  const { racines } = racinesRationnelles(p), etapes = [`${pre}${ecrire(x.e)}`];
  const com = facteurCommun(x.e, x.v);
  const dc = com ? null : differenceDeCarres(x.e, p, x.v);
  if (dc) {
    const dit = s.t(`On reconnaît A² − B² = (A − B)(A + B), avec A = ${dc.A} et B = ${dc.B}.`, `Recognise A² − B² = (A − B)(A + B), with A = ${dc.A} and B = ${dc.B}.`), l = dc.lignes.map((z) => `${pre}${z}`);
    etapes.push(...(dc.sorti ? [l[0]!, dit, ...l.slice(1)] : [dit, ...l]));
  }
  else if (com) etapes.push(s.t(`${com} est un facteur commun : on le met en facteur.`, `${com} is a common factor: take it out.`));
  else if (deg(p) === 2) {
    const [c, b, a] = p as [Q, Q, Q];
    const carre = (q: Q) => { const r = valeurRacine(q); return r; };
    if (b.isZero() && carre(a) && carre(c.neg())) etapes.push(s.t("C'est une différence de deux carrés : a² − b² = (a − b)(a + b).", "This is a difference of two squares: a² − b² = (a − b)(a + b)."));
    else if (racines.length === 2 && racines[0]!.eq(racines[1]!)) etapes.push(s.t("On reconnaît une identité remarquable : a² ± 2ab + b² = (a ± b)².", "Recognise a perfect square: a² ± 2ab + b² = (a ± b)²."));
    else if (c.isZero()) etapes.push(s.t(`${x.v} est un facteur commun.`, `${x.v} is a common factor.`));
    else etapes.push(s.t(`Forme développée : ${ecrirePoly(p, x.v)}. Ses racines sont ${racines.map((r) => ecrireQ(r)).join(" et ")}.`, `Expanded form: ${ecrirePoly(p, x.v)}. Its roots are ${racines.map((r) => ecrireQ(r)).join(" and ")}.`));
  } else etapes.push(s.t(`Racines trouvées : ${racines.map((r) => ecrireQ(r)).join(" ; ")}. Chaque racine r donne un facteur (${x.v} − r).`, `Roots found: ${racines.map((r) => ecrireQ(r)).join(", ")}. Each root r gives a factor (${x.v} − r).`));
  etapes.push(`${pre}${f}`, s.t(`Vérification : en développant, on retrouve ${ecrirePoly(p, x.v)}.`, `Check: expanding gives back ${ecrirePoly(p, x.v)}.`));
  return { competence: "factoriser", reponse: `${pre}${f}`, etapes };
};
/** A² − B² quand on le voit dans l'écriture : (3x − 2)² − 16, 9x² − 25, 3x² − 48. */
function differenceDeCarres(e: E, p: P, v: string): { A: string; B: string; lignes: string[]; /** Un nombre a d'abord été mis en facteur. */ sorti?: boolean } | null {
  const racine = (t: E): P | null => {
    if (t.k === "b" && t.op === "^" && t.b.k === "n" && t.b.v.eq(Q.of(2))) { const u = polyDe(t.a, v); return u && deg(u) <= 1 ? u : null; }
    const u = polyDe(t, v); if (!u) return null; const d = deg(u), r = valeurRacine(u[d] ?? Q.ZERO);
    return r && (d === 0 || (d === 2 && u[0]!.isZero() && u[1]!.isZero())) ? (d ? [Q.ZERO, r] : [r]) : null;
  };
  const somme = (a: P, b: P, k: 1 | -1): P => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? Q.ZERO).add((b[i] ?? Q.ZERO).mul(Q.of(k)))), par = (a: P) => ecrirePoly(a, v);
  if (e.k === "b" && e.op === "-") { const A = racine(e.a), B = racine(e.b); if (A && B && deg(A) === 1) { const a = par(A), b = par(B), g = B.length > 1 ? `(${b})` : b, m = somme(A, B, -1), n = somme(A, B, 1); return { A: a, B: b, lignes: [`[${a} − ${g}][${a} + ${g}]`, ...(deg(m) && deg(n) ? [`(${par(m)})(${par(n)})`] : [])] }; } }
  if (deg(p) !== 2 || !p[1]!.isZero() || p[0]!.isZero()) return null;
  // 3x² − 48 : on sort d'abord le facteur commun
  const k = p[2]!, m = valeurRacine(p[0]!.div(k).neg()); if (!m || k.eq(Q.ONE) || k.sign() < 0 || !k.isInteger()) return null;
  return { A: v, B: ecrireQ(m), sorti: true, lignes: [`${ecrireQ(k)}(${v}² − ${ecrireQ(m.mul(m))})`, `${ecrireQ(k)}(${v} − ${ecrireQ(m)})(${v} + ${ecrireQ(m)})`] };
}
const valeurRacine = (q: Q): Q | null => { if (q.sign() <= 0) return null; const r = valeurExacte({ k: "f", n: "√", a: { k: "n", v: q } }); return r.kind === "exact" && r.q.isZero() ? r.p : null; };
function facteurCommun(e: E, v: string): string | null {
  const facteurs = (x: E): P[] => (x.k === "neg" ? facteurs(x.a) : x.k === "b" && x.op === "*" ? [...facteurs(x.a), ...facteurs(x.b)] : x.k === "b" && x.op === "^" && x.b.k === "n" ? facteurs(x.a) : [polyDe(x, v) ?? []]);
  const termes: E[] = [];
  const sep = (x: E): void => { if (x.k === "b" && (x.op === "+" || x.op === "-")) { const p = polyDe(x, v); if (p && deg(p) <= 1 && !contient(x, (y) => y.k === "b" && y.op === "*" && y.a.k === "b")) termes.push(x); else { sep(x.a); sep(x.b); } } else termes.push(x); };
  sep(e);
  if (termes.length < 2) return null;
  const [un, ...autres] = termes.map(facteurs);
  const c = un!.find((f) => f.length && deg(f) === 1 && !f[0]!.isZero() && autres.every((fs) => fs.some((g) => g.length && deg(g) === 1 && pMoins(pFois(g, f[1]!), pFois(f, g[1]!)).every((z) => z.isZero()))));
  return c ? `(${ecrirePoly(c, v)})` : null;
}

const valeurNumerique: Solveur = (s) => {
  const m = /(?:pour|quand|si|for|when|if|at)\s+([xtyan])\s*=\s*/i.exec(s.q) ?? /(?<![A-Za-z'])([fghPQ])\s*\(\s*(?=-?\s*[\d√])/.exec(s.q);
  if (m && new Set([...s.q.matchAll(/(?:pour|quand|si|for|when|if|at)\s+[xtyan]\s*=\s*(-?\s*[\d/.,]+)/gi)].map((y) => y[1]!.trim())).size > 1) return null;
  if (!m || /(antecedent|resou|solve|limite|tangente|deriv|vecteur|matri)/.test(s.pq)) return null;
  const appel = /[fghPQ]/.test(m[1]!);
  const x = expressionEnTete(s.q.slice(m.index + m[0].length), "");
  if (!x) return null;
  let cible: { nom: string; e: E; v: string } | null;
  if (appel) { const f = fonctions(s.q).get(m[1]!) ?? fonctions(s.e).get(m[1]!); cible = f ? { nom: f.nom, e: f.e, v: f.v } : null; if ((s.q.match(new RegExp(`${m[1]}\\s*\\(\\s*-?\\s*[\\d√]`, "g")) ?? []).length !== 1) return null; }
  else cible = litterale({ ...s, q: s.q.slice(0, m.index) }) ?? litterale(s);
  if (!cible || !(appel || cible.v === m[1])) return null;
  const a = valeurExacte(x.e), p = polyDe(cible.e, cible.v);
  if (!p) {
    const f = fraction(cible.e, cible.v);
    if (!f || a.kind !== "exact" || !a.q.isZero()) return null;
    const d = pEn(f.d, a.p); if (d.isZero()) return null;
    const v = pEn(f.n, a.p).div(d);
    return rendre(ecrireQ(v));
  }
  let r: Real = exact(Q.ZERO);
  { const env = valeurEn(cible.e, cible.v, x.e); r = env; }
  return rendre(ecrireR(r));
  function rendre(v: string): Corrige {
    const nom = appel ? `${m![1]}(${ecrire(x!.e)})` : cible!.nom || s.t("Valeur", "Value"), dev = ecrire(remplacer(cible!.e, cible!.v, x!.e), 0, true);
    return { competence: appel ? "affine-image" : "expression", reponse: `${nom} = ${v}`, etapes: [s.t(`On remplace ${cible!.v} par ${ecrire(x!.e)}, entre parenthèses :`, `Replace ${cible!.v} by ${ecrire(x!.e)}, in brackets:`), `${nom} = ${dev}`, `${nom} = ${v}`] };
  }
};
import { remplacer } from "../formel";
const valeurEn = (e: E, v: string, par: E) => valeurExacte(remplacer(e, v, par));

// ───────── équations et inéquations ─────────

export const ens = (rs: string[]) => (rs.length ? `S = {${rs.join(" ; ")}}` : "S = ∅");
export function resoudreEquation(s: Sujet, r: Relation): Corrige | null {
  const f1 = fraction(r.g, r.v), f2 = fraction(r.d, r.v);
  const abs = absolue(s, r);
  if (abs) return abs;
  if (!f1 || !f2) return null;
  if (deg(f1.d) > 0 || deg(f2.d) > 0) {
    // Équation rationnelle : on réduit au même dénominateur et on écarte les valeurs interdites.
    const n = pMoins(prod(f1.n, f2.d), prod(f2.n, f1.d)), interdits = racinesReelles(prod(f1.d, f2.d)), rs = racinesReelles(n);
    if (!rs || !interdits || estNul(n)) return null;
    const ok = rs.filter((x) => !interdits.some((y) => Math.abs(nombre(x) - nombre(y)) < 1e-12)).map(ecrireR);
    return { competence: "equation-1", reponse: ens(ok), etapes: [s.t(`Valeurs interdites : ${interdits.map(ecrireR).join(" ; ") || "aucune"}.`, `Excluded values: ${interdits.map(ecrireR).join(", ") || "none"}.`), s.t(`On réduit au même dénominateur : ${ecrirePoly(n, r.v)} = 0.`, `Put over a common denominator: ${ecrirePoly(n, r.v)} = 0.`), ens(ok)] };
  }
  const p = pMoins(pFois(f1.n, Q.ONE.div(f1.d[0]!)), pFois(f2.n, Q.ONE.div(f2.d[0]!))), v = r.v, src = beau(r.src);
  if (estNul(p) || deg(p) === 0) return null;
  if (deg(p) === 1) {
    const x = p[0]!.neg().div(p[1]!), a = f1.n, b = f2.n, k1 = Q.ONE.div(f1.d[0]!), k2 = Q.ONE.div(f2.d[0]!);
    const G = pFois(a, k1), D = pFois(b, k2);
    const etapes = [src];
    if (deg(G) === 1 || deg(D) === 1) {
      if (`${ecrirePoly(G, v)} = ${ecrirePoly(D, v)}` !== src) etapes.push(`${ecrirePoly(G, v)} = ${ecrirePoly(D, v)}`);
      const cx = (G[1] ?? Q.ZERO).sub(D[1] ?? Q.ZERO), c0 = (D[0] ?? Q.ZERO).sub(G[0] ?? Q.ZERO);
      etapes.push(s.t(`On met les ${v} d'un côté et les nombres de l'autre : ${ecrirePoly([Q.ZERO, cx], v)} = ${ecrireQ(c0)}`, `Put the ${v} terms on one side and the numbers on the other: ${ecrirePoly([Q.ZERO, cx], v)} = ${ecrireQ(c0)}`));
      if (!cx.eq(Q.ONE)) etapes.push(s.t(`On divise par ${ecrireQ(cx)} : ${v} = ${ecrireQ(x)}`, `Divide by ${ecrireQ(cx)}: ${v} = ${ecrireQ(x)}`));
    }
    etapes.push(ens([ecrireQ(x)]));
    return { competence: "equation-1", reponse: `${v} = ${ecrireQ(x)}`, etapes };
  }
  const produitNul = (r.d.k === "n" && r.d.v.isZero() && r.g.k === "b" && (r.g.op === "*" || r.g.op === "^"));
  const rs = racinesReelles(p);
  if (!rs) return null;
  const sols = rs.map(ecrireR);
  if (deg(p) === 2 && !produitNul) {
    const [c, b, a] = p as [Q, Q, Q];
    const sol = solve({ a, b, c });
    const etapes = sol.steps.map((x) => x.replace(/\bx\b/g, v).replace(/x²/g, `${v}²`).replace(/x(?=[₁₂₀])/g, v));
    return { competence: s.matiere === "MATH" && /somme|produit/.test(s.pq) ? "somme-produit" : /^(FORM|TROIS|QUATR|LOWER|CAP)/.test(s.level) ? "equation-produit" : "signe-trinome", reponse: ens(sols), etapes: s.l === "en" ? etapesQuad(a, b, c, v, sols) : etapes };
  }
  const f = factoriser(p, v), etapes = [src];
  if (produitNul) etapes.push(s.t("Un produit est nul quand l'un de ses facteurs est nul.", "A product is zero when one of its factors is zero."));
  else { const { racines } = racinesRationnelles(p); etapes.push(s.t(`${ecrireQ(racines[0]!)} est une racine évidente : on factorise.`, `${ecrireQ(racines[0]!)} is an obvious root: factorise.`)); if (f) etapes.push(`${f} = 0`); }
  etapes.push(...rs.map((x) => `${v} = ${ecrireR(x)}`), ens(sols));
  return { competence: produitNul ? "equation-produit" : "reste-polynome", reponse: ens(sols), etapes };
}
const prod = (a: P, b: P): P => { const o: P = Array.from({ length: a.length + b.length - 1 }, () => Q.ZERO); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] = o[i + j]!.add(x.mul(y)); })); return o; };
function etapesQuad(a: Q, b: Q, c: Q, v: string, sols: string[]): string[] {
  const d = b.mul(b).sub(a.mul(c).mul(Q.of(4)));
  return [`${ecrirePoly([c, b, a], v)} = 0`, `a = ${ecrireQ(a)}, b = ${ecrireQ(b)}, c = ${ecrireQ(c)}`, `b² − 4ac = ${ecrireQ(d)}`, d.sign() < 0 ? "The discriminant is negative: no real solution." : `${v} = (−b ± √(b² − 4ac)) / (2a)`, sols.length ? sols.map((x) => `${v} = ${x}`).join(" or ") : ens([])];
}
function absolue(s: Sujet, r: Relation): Corrige | null {
  if (r.g.k !== "f" || r.g.n !== "|") return null;
  const p = polyDe(r.g.a, r.v), k = polyDe(r.d, r.v);
  if (!p || deg(p) !== 1 || !k || deg(k) > 0) return null;
  const c = k[0]!, u = ecrirePoly(p, r.v), src = beau(r.src);
  const en = (y: Q) => y.sub(p[0]!).div(p[1]!);
  if (c.sign() < 0) return { competence: "valeur-absolue", reponse: r.signe === "=" || r.signe === "<" || r.signe === "≤" ? "S = ∅" : "S = ℝ", etapes: [src, s.t("Une valeur absolue est toujours positive ou nulle.", "An absolute value is never negative.")] };
  const [a, b] = [en(c), en(c.neg())].sort((x, y) => x.cmp(y)) as [Q, Q], A = ecrireQ(a), B = ecrireQ(b);
  if (r.signe === "=") return { competence: "valeur-absolue", reponse: ens(a.eq(b) ? [A] : [A, B]), etapes: [src, `${u} = ${ecrireQ(c)} ${s.t("ou", "or")} ${u} = ${ecrireQ(c.neg())}`, `${r.v} = ${ecrireQ(en(c))} ${s.t("ou", "or")} ${r.v} = ${ecrireQ(en(c.neg()))}`, ens(a.eq(b) ? [A] : [A, B])] };
  const large = r.signe === "≤" || r.signe === "≥", dedans = r.signe === "<" || r.signe === "≤";
  const rep = dedans ? `S = ${large ? "[" : "]"}${A} ; ${B}${large ? "]" : "["}` : `S = ]−∞ ; ${A}${large ? "]" : "["} ∪ ${large ? "[" : "]"}${B} ; +∞[`;
  return { competence: "valeur-absolue", reponse: rep, etapes: [src, dedans ? `${ecrireQ(c.neg())} ${r.signe} ${u} ${r.signe} ${ecrireQ(c)}` : `${u} ${r.signe} ${ecrireQ(c)} ${s.t("ou", "or")} ${u} ${r.signe === ">" ? "<" : "≤"} ${ecrireQ(c.neg())}`, rep] };
}

/** Ensemble solution de p(x) (signe) 0, à partir des racines exactes. */
export function signePoly(p: P, signe: Relation["signe"], interdits: Real[] = []): string | null {
  const rs = racinesReelles(p);
  if (!rs) return null;
  const pts = [...rs.map((x) => ({ x, mur: false })), ...interdits.map((x) => ({ x, mur: true }))].sort((a, b) => nombre(a.x) - nombre(b.x)).filter((a, i, t) => i === 0 || Math.abs(nombre(a.x) - nombre(t[i - 1]!.x)) > 1e-12);
  const large = signe === "≤" || signe === "≥", pos = signe === ">" || signe === "≥";
  const val1 = (x: number) => { const v = [...p].reverse().reduce((t, c) => t * x + c.toNumber(), 0); return interdits.length ? v : v; };
  const bornes = pts.map((q) => nombre(q.x)), milieux = [-Infinity, ...bornes].map((a, i) => { const b = bornes[i] ?? Infinity; return a === -Infinity ? (b === Infinity ? 0 : b - 1) : b === Infinity ? a + 1 : (a + b) / 2; });
  const ok = milieux.map((m) => (val1(m) > 0) === pos);
  const morceaux: string[] = [];
  let ouvert: string | null = null;
  for (let i = 0; i <= pts.length; i++) {
    const g = i === 0 ? null : pts[i - 1]!, inclusG = large && g && !g.mur;
    if (ok[i] && ouvert === null) ouvert = g === null ? "]−∞" : `${inclusG ? "[" : "]"}${ecrireR(g.x)}`;
    const d = pts[i];
    if (ok[i]) {
      const inclusD = d && large && !d.mur;
      // On continue au-delà d'une racine double quand l'inégalité est large.
      if (d && ok[i + 1] && inclusD) continue;
      morceaux.push(`${ouvert} ; ${d ? `${ecrireR(d.x)}${inclusD ? "]" : "["}` : "+∞["}`);
      ouvert = null;
    } else if (d && !d.mur && large && !ok[i + 1]) morceaux.push(`{${ecrireR(d.x)}}`);
  }
  const u = morceaux.join(" ∪ ");
  return u === "]−∞ ; +∞[" ? "ℝ" : u || "∅";
}
export function resoudreInequation(s: Sujet, r: Relation): Corrige | null {
  const abs = absolue(s, r);
  if (abs) return abs;
  const f1 = fraction(r.g, r.v), f2 = fraction(r.d, r.v);
  if (!f1 || !f2) return null;
  const src = beau(r.src), v = r.v;
  if (deg(f1.d) > 0 || deg(f2.d) > 0) {
    const n = pMoins(prod(f1.n, f2.d), prod(f2.n, f1.d)), d = prod(f1.d, f2.d), interdits = racinesReelles(d);
    if (!interdits) return null;
    const S = signePoly(prod(n, d), r.signe, interdits);
    return !S ? null : { competence: "signe-trinome", reponse: `S = ${S}`, etapes: [src, s.t(`On se ramène à un quotient comparé à 0 : ${ecrireF({ n, d }, v)} ${r.signe} 0.`, `Write it as a quotient compared with 0: ${ecrireF({ n, d }, v)} ${r.signe} 0.`), s.t(`Valeurs interdites : ${interdits.map(ecrireR).join(" ; ")}. Un tableau de signes donne :`, `Excluded values: ${interdits.map(ecrireR).join(", ")}. A sign table gives:`), `S = ${S}`] };
  }
  const p = pMoins(pFois(f1.n, Q.ONE.div(f1.d[0]!)), pFois(f2.n, Q.ONE.div(f2.d[0]!)));
  if (deg(p) < 1) return null;
  const S = signePoly(p, r.signe);
  if (!S) return null;
  if (deg(p) === 1) {
    const x = p[0]!.neg().div(p[1]!), inv = p[1]!.sign() < 0, sg = inv ? ({ "<": ">", ">": "<", "≤": "≥", "≥": "≤" } as Record<string, string>)[r.signe]! : r.signe;
    return { competence: "inequation", reponse: `${v} ${sg} ${ecrireQ(x)}, S = ${S}`, etapes: [src, `${ecrirePoly([Q.ZERO, p[1]!], v)} ${r.signe} ${ecrireQ(p[0]!.neg())}`, inv ? s.t(`On divise par ${ecrireQ(p[1]!)}, nombre négatif : le sens de l'inégalité change.`, `Divide by ${ecrireQ(p[1]!)}, a negative number: the sign is reversed.`) : p[1]!.eq(Q.ONE) ? "" : s.t(`On divise par ${ecrireQ(p[1]!)}, nombre positif : le sens ne change pas.`, `Divide by ${ecrireQ(p[1]!)}, a positive number: the sign stays.`), `${v} ${sg} ${ecrireQ(x)}`, `S = ${S}`] };
  }
  const rs = racinesReelles(p)!;
  return { competence: "signe-trinome", reponse: `S = ${S}`, etapes: [src, `${ecrirePoly(p, v)} ${r.signe} 0`, rs.length ? s.t(`Racines : ${rs.map(ecrireR).join(" ; ")}.`, `Roots: ${rs.map(ecrireR).join(", ")}.`) : s.t("Aucune racine réelle : le signe ne change jamais.", "No real root: the sign never changes."), deg(p) === 2 ? s.t("Le trinôme est du signe de a à l'extérieur des racines, du signe contraire entre elles.", "The quadratic has the sign of a outside the roots and the opposite sign between them.") : s.t("On dresse le tableau de signes.", "Draw up a sign table."), `S = ${S}`] };
}

const equations: Solveur = (s) => {
  if (/[A-Z]\(x\)\s*\//.test(s.q)) return null;
  if (!/(resou|solve|solution|trouv\w*[^.]* (?:tel|verifi\w+)|racines? de l'equation|roots? of|zeros? d|determin\w* .* tel|\|)/.test(s.pq) || /(ℂ|dans c\b|complex|syst|≡|\bmod|newton|dichotomie|encadr|combien de solutions|nombre de solutions|how many solutions|number of solutions|unique solution|solution unique|graphi)/.test(s.pq.replace(/from your graph|graphiquement ou par le calcul/, ""))) return null;
  // P(x) = 0 ou P(x) < 0 avec P donné dans l'énoncé.
  const m = /(?<![A-Za-z'])([A-Za-z])\s*\(\s*([a-z])\s*\)\s*([=<>≤≥])\s*(-?\d+)/.exec(s.q);
  if (m) {
    const f = fonctions(s.q.slice(0, m.index)).get(m[1]!) ?? fonctions(s.e).get(m[1]!);
    if (!f || f.v !== m[2]) return null;
    const r: Relation = { g: f.e, d: { k: "n", v: new Q(BigInt(m[4]!)) }, signe: m[3] as Relation["signe"], v: f.v, src: `${m[1]}(${f.v}) ${m[3]} ${m[4]}` };
    const c = r.signe === "=" ? resoudreEquation(s, r) : resoudreInequation(s, r);
    return c && { ...c, competence: r.signe !== "=" ? "signe-trinome" : c.competence };
  }
  if (/[a-zA-Z]\s*\(\s*[a-z]\s*\)\s*=/.test(s.q) && !/resou|solve/.test(s.pq)) return null;
  const rs = relations(s.q);
  if (rs.length !== 1) return null;
  const r = rs[0]!;
  if (contient(r.g, (y) => y.k === "f" && y.n !== "√" && y.n !== "|") || contient(r.d, (y) => y.k === "f" && y.n !== "√" && y.n !== "|")) return logExp(s, r);
  return r.signe === "=" ? resoudreEquation(s, r) : resoudreInequation(s, r);
};
/** ln(u) = ln(v), ln(u) = k, e^u = k avec u affine ou du second degré. */
function logExp(s: Sujet, r: Relation): Corrige | null {
  if (r.signe !== "=") return null;
  const estE = (e: E) => (e.k === "b" && e.op === "^" && e.a.k === "c" && e.a.n === "e" ? e.b : e.k === "f" && e.n === "exp" ? e.a : null), estL = (e: E) => (e.k === "f" && e.n === "ln" ? e.a : null);
  const v = r.v, src = beau(r.src);
  const g = estE(r.g), d = estE(r.d);
  if (g && d) { const c = resoudreEquation(s, { ...r, g, d }); return c && { ...c, competence: "ln-exp-equation", etapes: [src, s.t("L'exponentielle est strictement croissante : les exposants sont égaux.", "The exponential is strictly increasing: the powers are equal."), ...c.etapes.slice(1)] }; }
  if (g && !variables(r.d).size) {
    const p = polyDe(g, v), k = valeurExacte(r.d);
    if (!p || deg(p) !== 1 || k.kind !== "exact" || !k.q.isZero()) return null;
    if (k.p.sign() <= 0) return { competence: "ln-exp-equation", reponse: "S = ∅", etapes: [src, s.t("Une exponentielle est toujours strictement positive.", "An exponential is always strictly positive.")] };
    const un = k.p.eq(Q.ONE), a = p[1]!, b = p[0]!;
    const x = un ? ecrireQ(b.neg().div(a)) : `${b.isZero() ? "" : a.eq(Q.ONE) ? "" : "("}ln(${ecrireQ(k.p)})${b.isZero() ? "" : b.sign() < 0 ? ` + ${ecrireQ(b.neg())}` : ` − ${ecrireQ(b)}`}${a.eq(Q.ONE) ? "" : `${b.isZero() ? "" : ")"}/${enP(ecrireQ(a))}`}`;
    return { competence: "ln-exp-equation", reponse: ens([x]), etapes: [src, `${ecrirePoly(p, v)} = ${un ? "0" : `ln(${ecrireQ(k.p)})`}`, `${v} = ${x}`] };
  }
  const lg = estL(r.g), ld = estL(r.d);
  if (lg && ld) {
    const p = polyDe(lg, v), q = polyDe(ld, v), rs = p && q && racinesReelles(pMoins(p, q));
    if (!p || !q || !rs) return null;
    const ok = rs.filter((x) => valeur(lg, { [v]: nombre(x) }) > 1e-9 && valeur(ld, { [v]: nombre(x) }) > 1e-9).map(ecrireR);
    return { competence: "ln-exp-equation", reponse: ens(ok), etapes: [s.t(`Il faut ${ecrirePoly(p, v)} > 0 et ${ecrirePoly(q, v)} > 0.`, `We need ${ecrirePoly(p, v)} > 0 and ${ecrirePoly(q, v)} > 0.`), `${ecrirePoly(p, v)} = ${ecrirePoly(q, v)}`, rs.map((x) => `${v} = ${ecrireR(x)}`).join(s.t(" ou ", " or ")), s.t(`On garde les valeurs du domaine : ${ens(ok)}`, `Keep the values in the domain: ${ens(ok)}`)] };
  }
  if (lg && !variables(r.d).size) {
    const p = polyDe(lg, v), k = valeurExacte(r.d);
    if (!p || deg(p) !== 1 || k.kind !== "exact" || !k.q.isZero()) return null;
    const a = p[1]!, b = p[0]!, un = k.p.isZero(), e = k.p.eq(Q.ONE) ? "e" : k.p.isInteger() ? beau(`e^(${k.p.n})`) : `e^(${ecrireQ(k.p)})`;
    const x = un ? ecrireQ(Q.ONE.sub(b).div(a)) : `${b.isZero() || a.eq(Q.ONE) ? "" : "("}${e}${b.isZero() ? "" : b.sign() < 0 ? ` + ${ecrireQ(b.neg())}` : ` − ${ecrireQ(b)}`}${a.eq(Q.ONE) ? "" : `${b.isZero() ? "" : ")"}/${enP(ecrireQ(a))}`}`;
    return { competence: "ln-exp-equation", reponse: ens([x]), etapes: [s.t(`Il faut ${ecrirePoly(p, v)} > 0.`, `We need ${ecrirePoly(p, v)} > 0.`), `${ecrirePoly(p, v)} = ${un ? "1" : e}`, `${v} = ${x}`] };
  }
  return null;
}

// ───────── systèmes ─────────

const systeme: Solveur = (s) => {
  const src = /=.*=/.test(s.q) ? s.q : /syst/.test(s.pq) ? s.e : "";
  if (!src || !/(syst|simultaneous|resou|solve)/.test(s.pq)) return null;
  const eqs = [...src.matchAll(/((?:[-+]?\s*(?:\d+(?:[.,]\d+)?)?\s*[xyzab]\s*)(?:[-+]\s*(?:\d+(?:[.,]\d+)?)?\s*[xyzab]\s*){1,2}(?:[-+]\s*\d+(?:[.,]\d+)?\s*(?![xyzab\d]))?)=\s*(-?\s*\d+(?:[.,]\d+)?)(?!\s*[xyzab](?![a-z])|\s*[/^]|\d)/g)];
  if (eqs.length !== 2) return null;
  const lit = (g: string, d: string) => { const c = new Map<string, Q>(); let k = Q.fromDecimal(d.replace(/[-\s]/g, "")); if (d.includes("-")) k = k.neg(); for (const m of g.matchAll(/([-+]?)\s*(\d+(?:[.,]\d+)?)?\s*([xyzab])?/g)) { if (!m[2] && !m[3]) continue; let q = m[2] ? Q.fromDecimal(m[2]) : Q.ONE; if (m[1] === "-") q = q.neg(); if (m[3]) c.set(m[3], (c.get(m[3]) ?? Q.ZERO).add(q)); else k = k.sub(q); } return { c, k }; };
  const [A, B] = eqs.map((m) => lit(m[1]!, m[2]!)) as [ReturnType<typeof lit>, ReturnType<typeof lit>], vs = [...new Set([...A.c.keys(), ...B.c.keys()])].sort();
  if (vs.length !== 2) return null;
  return deuxInconnues(s, vs as [string, string], [A.c.get(vs[0]!) ?? Q.ZERO, A.c.get(vs[1]!) ?? Q.ZERO, A.k], [B.c.get(vs[0]!) ?? Q.ZERO, B.c.get(vs[1]!) ?? Q.ZERO, B.k]);
};
type Lg = [Q, Q, Q];
export function deuxInconnues(s: Sujet, [x, y]: [string, string], [a, b, c]: Lg, [d, e, f]: Lg): Corrige | null {
  const D = a.mul(e).sub(b.mul(d));
  if (D.isZero()) return null;
  const X = c.mul(e).sub(b.mul(f)).div(D), Y = a.mul(f).sub(c.mul(d)).div(D);
  const L = (p: Q, q: Q, r: Q) => `${ecrirePoly([Q.ZERO, p], x)}${q.sign() < 0 ? " − " : " + "}${ecrirePoly([Q.ZERO, q.sign() < 0 ? q.neg() : q], y)} = ${ecrireQ(r)}`.replace(/^0 \+ /, "").replace(/^0 − /, "−").replace(/ [+−] 0(?= =)/, "");
  const etapes = [`E₁ : ${L(a, b, c)}`, `E₂ : ${L(d, e, f)}`];
  if (!b.isZero() && !e.isZero()) etapes.push(s.t(`On élimine ${y} : ${enP(ecrireQ(e))} × E₁ − ${enP(ecrireQ(b))} × E₂ donne ${ecrirePoly([Q.ZERO, D], x)} = ${ecrireQ(c.mul(e).sub(b.mul(f)))}.`, `Eliminate ${y}: ${enP(ecrireQ(e))} × E₁ − ${enP(ecrireQ(b))} × E₂ gives ${ecrirePoly([Q.ZERO, D], x)} = ${ecrireQ(c.mul(e).sub(b.mul(f)))}.`));
  etapes.push(`${x} = ${ecrireQ(X)}`, s.t(`On remplace dans l'une des équations : ${y} = ${ecrireQ(Y)}`, `Substitute into one of the equations: ${y} = ${ecrireQ(Y)}`), s.t(`Vérification : les deux égalités sont vraies avec (${ecrireQ(X)} ; ${ecrireQ(Y)}).`, `Check: both equations hold with (${ecrireQ(X)}, ${ecrireQ(Y)}).`));
  return { competence: "systeme", reponse: `${x} = ${ecrireQ(X)} ; ${y} = ${ecrireQ(Y)}`, etapes };
}
/** « 45 adultes et 60 enfants … 49 500 F ; 30 adultes et 80 enfants … 45 000 F ». */
const systemeMarche: Solveur = (s) => {
  if (!/(prix|cout|cost|price|masse|weigh)/.test(s.pq)) return null;
  const t = `${s.pe}\n${s.pq}`.replace(/\n/g, " "), re = /(\d+) (?:\w+ de )?([a-z]+?)s?\b(?: [a-z]+){0,2}? (?:et|and) (\d+) ([a-z]+?)s?\b([^.;]*?)(\d{3,}) ?(?:f\b|fcfa|francs|frs|cfa)/g;
  // « 3 billets pour adulte et 2 billets pour enfant » : le même objet, c'est le mot suivant qui distingue.
  const t2 = t.replace(/(\d+) (billets?|tickets?|places?|entrees?|tickets?|kg|kilogrammes?|litres?|sacs?|cahiers?|livres?) (?:pour |d'|de |for |of )?(?:un |une |les? )?([a-z]+)/g, "$1 $3");
  const l = [...(/(\d+) (billets?|tickets?|places?|entrees?|kg|sacs?|litres?) [^.;\d]{2,24}(?:et|and) \d+ \2/.test(t) ? t2 : t).matchAll(re)].filter((m) => !/\d/.test(m[5]!));
  if (l.length !== 2) return null;
  const [m, n] = l as [RegExpMatchArray, RegExpMatchArray];
  const droit = m[2] === n[2] && m[4] === n[4], inverse = m[2] === n[4] && m[4] === n[2];
  if ((!droit && !inverse) || m[2] === m[4] || !s.pq.includes(m[2]!) || !s.pq.includes(m[4]!)) return null;
  const z = (x: string) => Q.of(Number(x)), c = deuxInconnues(s, ["x", "y"], [z(m[1]!), z(m[3]!), z(m[6]!)], droit ? [z(n[1]!), z(n[3]!), z(n[6]!)] : [z(n[3]!), z(n[1]!), z(n[6]!)]);
  if (!c) return null;
  const [X, Y] = c.reponse.split(" ; ").map((r) => r.replace(/^. = /, "")) as [string, string];
  if (/[−/]/.test(X + Y)) return null;
  return { competence: "systeme-marche", reponse: `${m[2]} : ${X} F ; ${m[4]} : ${Y} F`, etapes: [s.t(`On note x le prix pour « ${m[2]} » et y le prix pour « ${m[4]} ».`, `Let x be the price for “${m[2]}” and y the price for “${m[4]}”.`), ...c.etapes] };
};

const rationnelle: Solveur = (s) => {
  const lits = [...expressions(s.q), ...expressions(s.e), ...[...fonctions(s.e)].map(([n, f]) => [n, { e: f.e, src: f.src }] as const)].filter(([n, x]) => variables(x.e).size === 1 && new RegExp(`(?<![A-Za-zÀ-ÿ'(])${n}(?![A-Za-zÀ-ÿ])`).test(s.q));
  const cible = lits[0];
  if (!cible || new Set(lits.map(([n]) => n)).size !== 1) return null;
  const [nom, x] = cible, v = [...variables(x.e)][0]!;
  if (x.e.k !== "b" || x.e.op !== "/") return null;
  const n = polyDe(x.e.a, v), d = polyDe(x.e.b, v);
  if (!n || !d || deg(d) < 1) return null;
  const rs = racinesReelles(d);
  if (/(condition d'existence|existe|valeurs? interdites?|ensemble de definition|domaine|undefined|not defined)/.test(s.pq)) {
    if (!rs) return null;
    const S = rs.map(ecrireR);
    return { competence: "fraction-rationnelle", reponse: S.length ? S.map((r) => `${v} ≠ ${r}`).join(s.t(" et ", " and ")) : s.t(`${nom} existe pour tout réel ${v}`, `${nom} exists for every real ${v}`), etapes: [s.t("Un dénominateur ne doit jamais être nul.", "A denominator must never be zero."), `${ecrire(x.e.b)} = 0`, S.length ? S.map((r) => `${v} = ${r}`).join(s.t(" ou ", " or ")) : s.t("Cette équation n'a pas de solution réelle.", "This equation has no real solution.")] };
  }
  if (/(simplif|reduire|forme irreductible)/.test(s.pq)) {
    const f = fraction(x.e, v)!, g = deg(d) - deg(f.d);
    if (g < 1) return null;
    const fn = factoriser(n, v) ?? ecrirePoly(n, v), fd = factoriser(d, v) ?? ecrirePoly(d, v);
    return { competence: "fraction-rationnelle", reponse: `${nom} = ${ecrireF(f, v)}`, etapes: [`${nom} = [${fn}] / [${fd}]`, s.t("On simplifie par le facteur commun, non nul quand l'expression existe.", "Cancel the common factor, which is not zero where the expression exists."), `${nom} = ${ecrireF(f, v)}`] };
  }
  return null;
};
const divisibles: Solveur = (s) => {
  if (!/divisibles?/.test(s.pq)) return null;
  const par = [.../(?:divisibles?|multiples?)[^.?]*/.exec(s.pq)![0].matchAll(/\b(\d+)\b/g)].map((m) => Number(m[1])), avant = s.pq.slice(0, s.pq.search(/divisible/)), liste = ([...avant.matchAll(/\b\d{2,}\b/g)].length >= 2 ? avant : s.pe).match(/\b\d{2,}\b/g)?.map(Number) ?? [];
  if (!par.length || par.length > 3 || par.some((p) => p < 2 || p > 25) || liste.length < 2 || liste.length > 12 || /ou par| or /.test(s.pq)) return null;
  const ok = liste.filter((n) => par.every((p) => n % p === 0));
  const crit: Record<number, [string, string]> = { 2: ["le dernier chiffre est 0, 2, 4, 6 ou 8", "the last digit is 0, 2, 4, 6 or 8"], 3: ["la somme des chiffres est divisible par 3", "the digit sum is divisible by 3"], 4: ["les deux derniers chiffres forment un multiple de 4", "the last two digits form a multiple of 4"], 5: ["le dernier chiffre est 0 ou 5", "the last digit is 0 or 5"], 9: ["la somme des chiffres est divisible par 9", "the digit sum is divisible by 9"], 10: ["le dernier chiffre est 0", "the last digit is 0"] };
  return { competence: "divisibilite", reponse: ok.join(" ; ") || s.t("aucun", "none"), etapes: [...par.map((p) => (crit[p] ? s.t(`Divisible par ${p} : ${crit[p][0]}.`, `Divisible by ${p}: ${crit[p][1]}.`) : "")), ...liste.map((n) => `${n} : ${par.map((p) => (n % p === 0 ? s.t(`oui pour ${p}`, `yes for ${p}`) : s.t(`non pour ${p}`, `no for ${p}`))).join(", ")}`)] };
};
const ranger: Solveur = (s) => {
  const inc = /croissant|ascending|smallest to|plus petit au/.test(s.pq) && !/decroissant|descending/.test(s.pq), dec = /decroissant|descending|plus grand au/.test(s.pq);
  if ((!inc && !dec) || !/(rang|class|ordonn|arrang|order|put)/.test(s.pq) || /puissances/.test(s.pq)) return null;
  const zone = (t: string) => { const r = t.slice(t.lastIndexOf(":") + 1).replace(/\.\s*$/, "").split(/\s*;\s*|\s+et\s+|,\s+/).map((x) => x.trim()).filter(Boolean); return r.length >= 3 && r.every((x) => /^-?\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?$/.test(x)) ? r : null; };
  const l = zone(s.q) ?? zone(s.e.split("\n").pop() ?? "");
  if (!l) return null;
  const v = l.map((t) => { const x = expressionEnTete(t, "")!; const r = valeurExacte(x.e); return { t: beau(t).replace(/^-/, "−"), q: (r as Extract<Real, { kind: "exact" }>).p }; }).sort((a, b) => (inc ? 1 : -1) * a.q.cmp(b.q));
  const frac = l.some((x) => x.includes("/")), negatif = v.some((x) => x.q.sign() < 0);
  return { competence: frac ? "fraction-ranger" : negatif ? "relatifs-ranger" : "decimaux-ranger", reponse: v.map((x) => x.t).join(inc ? " < " : " > "), etapes: [frac ? s.t(`On réduit au même dénominateur, ${v.reduce((m, x) => (m / pgcd(m, x.q.d)) * x.q.d, 1n)}, puis on compare les numérateurs.`, "Write them over a common denominator, then compare the numerators.") : s.t("On compare d'abord les parties entières, puis les dixièmes, les centièmes, les millièmes.", "Compare the whole parts first, then tenths, hundredths, thousandths."), negatif ? s.t("Un nombre négatif est d'autant plus petit qu'il est loin de zéro.", "The further a negative number is from zero, the smaller it is.") : "", v.map((x) => x.t).join(inc ? " < " : " > ")] };
};
const fractionEgale: Solveur = (s) => {
  const m = /(\d+)\s*\/\s*(\d+)\s*=\s*(?:(…|\.{2,}|_+|\?|x)\s*\/\s*(\d+)|(\d+)\s*\/\s*(…|\.{2,}|_+|\?|x))/.exec(s.q);
  if (!m) return null;
  const a = Q.of(Number(m[1])), b = Q.of(Number(m[2])), haut = !!m[4], k = haut ? Q.of(Number(m[4])).div(b) : Q.of(Number(m[5])).div(a), r = (haut ? a : b).mul(k);
  return { competence: "fraction-egales", reponse: ecrireQ(r), etapes: [s.t(`On passe de ${haut ? b.n : a.n} à ${haut ? m[4] : m[5]} en multipliant par ${ecrireQ(k)}.`, `Go from ${haut ? b.n : a.n} to ${haut ? m[4] : m[5]} by multiplying by ${ecrireQ(k)}.`), s.t("On fait la même chose à l'autre terme :", "Do the same to the other term:"), `${haut ? a.n : b.n} × ${ecrireQ(k)} = ${ecrireQ(r)}`] };
};
/** Réels a, b, c tels que P(x) = (x − r)(ax² + bx + c). */
const coefficients: Solveur = (s) => {
  if (!/(reels|determin|trouv|find).*(\ba ?, ?b|\bconstants)/.test(s.pq)) return null;
  const m = /(?<![A-Za-z'])([A-Za-z])\s*\(\s*([a-z])\s*\)\s*=\s*\(([^()]+)\)\s*\(\s*a\s*\2\^2\s*\+\s*b\s*\2\s*\+\s*c\s*\)/.exec(s.q);
  const f = m && (fonctions(s.e).get(m[1]!) ?? fonctions(s.q.slice(0, m.index)).get(m[1]!));
  if (!m || !f) return null;
  const p = polyDe(f.e, f.v), x = expressionEnTete(m[3]!, f.v), d = x && polyDe(x.e, f.v);
  if (!p || !d || deg(d) !== 1 || deg(p) !== 3) return null;
  const { q, r } = pDiviser(p, d);
  if (!estNul(r)) return null;
  const [c, b, a] = q as [Q, Q, Q];
  return { competence: "reste-polynome", reponse: `a = ${ecrireQ(a)} ; b = ${ecrireQ(b)} ; c = ${ecrireQ(c)}`, etapes: [s.t(`On divise ${ecrirePoly(p, f.v)} par ${ecrirePoly(d, f.v)}, ou on développe puis on identifie les coefficients.`, `Divide ${ecrirePoly(p, f.v)} by ${ecrirePoly(d, f.v)}, or expand and compare coefficients.`), `${ecrirePoly(p, f.v)} = (${ecrirePoly(d, f.v)})(${ecrirePoly(q, f.v)})`, `a = ${ecrireQ(a)}, b = ${ecrireQ(b)}, c = ${ecrireQ(c)}`] };
};
const zero: Solveur = (s) => {
  const m = /que (-?\d+) est (?:un zero|une? (?:solution|racine)|racine)|that (-?\d+) is a root/.exec(s.pq);
  const f = m && [...fonctions(s.e), ...fonctions(s.q)].filter(([n]) => new RegExp(`(?<![A-Za-z'])${n}(?![A-Za-z'])`).test(s.q));
  if (!m || !f || f.length !== 1) return null;
  const g = f[0]![1], p = polyDe(g.e, g.v), a = Q.of(Number(m[1] ?? m[2]));
  if (!p || !pEn(p, a).isZero()) return null;
  return { competence: "reste-polynome", reponse: `${g.nom}(${ecrireQ(a)}) = 0`, etapes: [s.t(`On calcule ${g.nom}(${ecrireQ(a)}) :`, `Work out ${g.nom}(${ecrireQ(a)}):`), `${g.nom}(${ecrireQ(a)}) = ${ecrire(remplacer(g.e, g.v, a.sign() < 0 ? { k: "neg", a: { k: "n", v: a.neg() } } : { k: "n", v: a }))} = 0`, s.t(`Donc ${ecrireQ(a)} est bien un zéro de ${g.nom}.`, `So ${ecrireQ(a)} is a root of ${g.nom}.`)] };
};

/** « Sachant que 1,732 < √3 < 1,733, donner un encadrement de A » : A = p + q√3 vient d'être trouvé. */
const encadrement: Solveur = (s) => {
  if (!/(encadrement|encadrer|bounds)/.test(s.pq)) return null;
  const T = `${s.q}\n${s.e}`, n = /(\d+[.,]\d+)\s*[<≤]\s*√\(?(\d+)\)?\s*[<≤]\s*(\d+[.,]\d+)/.exec(T), nom = /(?:encadrement|encadrer|bounds)\s+(?:de|du reel|le reel|le nombre|pour|for|of)?\s*(?:reel |nombre )?([A-Za-z])\b/i.exec(s.q);
  if (!n || !nom) return null;
  const e = [...T.matchAll(new RegExp(`(?<![A-Za-z])${nom[1]}\\s*=\\s*([^=;\\n]+)`, "g"))].flatMap((m) => { try { return [lire(m[1]!.trim())]; } catch { return []; } });
  for (const x of e.reverse()) {
    const r = valeurExacte(x); if (r.kind !== "exact" || r.q.isZero() || String(r.r) !== n[2]) continue;
    const b = [r.p.add(r.q.mul(nb(n[1]!))), r.p.add(r.q.mul(nb(n[3]!)))]; if (r.q.sign() < 0) b.reverse();
    const o = /ordre\s*(\d)/.exec(s.pq)?.[1] ?? (/(dixieme|10\^\(?-1)/.test(s.pq) ? "1" : /(centieme|10\^\(?-2)/.test(s.pq) ? "2" : null), A = nom[1]!, brut = `${decQ(b[0]!)} < ${A} < ${decQ(b[1]!)}`, et = [`${n[1]} < √${n[2]} < ${n[3]}`, s.t(`On multiplie, puis on ajoute${r.q.sign() < 0 ? " ; multiplier par un nombre négatif retourne l'encadrement" : ""}.`, "Multiply, then add."), brut];
    if (!o) return { competence: "reels-ranger", reponse: brut, etapes: et };
    const k = 10n ** BigInt(o), bas = b[0]!.mul(Q.of(k)), f = bas.n / bas.d - (bas.n < 0n && bas.n % bas.d !== 0n ? 1n : 0n), lo = new Q(f, k), hi = new Q(f + 1n, k);
    if (b[1]!.sub(hi).sign() > 0) return { competence: "reels-ranger", reponse: brut, etapes: et };
    const v = (z: Q) => decQ(z); return { competence: "reels-ranger", reponse: `${v(lo)} < ${A} < ${v(hi)}`, etapes: [...et, `${v(lo)} < ${A} < ${v(hi)}`] };
  }
  return null;
};
export const ALGEBRE: readonly Solveur[] = [encadrement, zero, coefficients, scientifique, fractionEgale, pgcdPpcm, premiers, irreductibleQ, divisibles, ranger, systeme, systemeMarche, rationnelle, factoriserS, developperS, valeurNumerique, equations, calculNumerique];
export { pDeriver, diviseurs };
