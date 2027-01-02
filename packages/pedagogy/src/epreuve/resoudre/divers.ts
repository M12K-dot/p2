/** Dénombrement, probabilités, statistiques, complexes, matrices, bases, proportionnalité, unités. */
import { Q, type Real, beau, decQ, ecrirePoly, ecrireQ, ecrireR, enP, estDecimal, polynome, racinesReelles, type E } from "../formel";
import { type Solveur, type Sujet, fonctions, lireNombres, nb, relations } from "../extraire";
import { deuxInconnues } from "./algebre";
import { exact, sqrt } from "../../numbers";

// ───────── tirages ─────────

const LETTRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six_: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const ent = (s: string) => (/^\d+$/.test(s) ? Number(s) : LETTRES[s] ?? NaN);
const NB = `(\\d+|${Object.keys(LETTRES).filter((x) => !x.endsWith("_")).join("|")})`;
const rac1 = (s: string) => s.replace(/(es|s|e)$/, "");
const C = (n: number, k: number): bigint => { if (k < 0 || k > n) return 0n; let r = 1n; for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1); return r; };
const A = (n: number, k: number): bigint => { let r = 1n; for (let i = 0; i < k; i++) r *= BigInt(n - i); return k > n ? 0n : r; };
type Urne = { n: number; k: number; mode: "simul" | "sans" | "avec"; parts: { nom: string; aff: string; n: number }[] };
const OBJ = "(?:boules?|billes?|jetons?|cartes?|balls?|marbles?|counters?|beads?|fruits?|bonbons?|stylos?|pens?|eleves?|personnes?|students?|lampes?|ampoules?|bulbs?)";
function urne(s: Sujet): Urne | null {
  const t = `${s.pe}\n${s.pq}`.replace(/\n/g, " ");
  if (!/(sac|urne|boite|panier|bag|box|urn|contient|contains|basket)/.test(t)) return null;
  const cont = /(?:contient|contenant|contains?|containing|compose[es]* de|il y a)([^.;]*)/.exec(t)?.[1];
  if (!cont) return null;
  const parts: Urne["parts"] = [], vus = new Set<string>();
  for (const m of cont.matchAll(new RegExp(`\\b${NB} (?:${OBJ} )?(?:de couleur |sont )?(?!${OBJ}\\b)([a-z]{3,})`, "g"))) {
    const nom = rac1(m[2]!);
    if (/^(indiscernabl|identiqu|identical|numerot|dont|qui|and|distinct|same|autr|other|differ)/.test(m[2]!) || vus.has(nom)) continue;
    vus.add(nom); parts.push({ nom, aff: m[2]!, n: ent(m[1]!) });
  }
  if (parts.length < 2 || parts.some((p) => !Number.isFinite(p.n))) return null;
  const n = parts.reduce((a, p) => a + p.n, 0), tot = new RegExp(`\\b${NB} ${OBJ}`).exec(cont);
  if (tot && ent(tot[1]!) !== n && !parts.some((p) => p.n === ent(tot[1]!))) return null;
  const tire = new RegExp(`(?:tire|preleve|choisit|pioche|extrait|draws?|drawn|picks?|picked|taken|selected|chosen)[^.;]{0,60}?\\b${NB} (?:${OBJ}|de)`).exec(t) ?? new RegExp(`\\b${NB} ${OBJ} (?:are|is) (?:drawn|picked|taken|selected|chosen)`).exec(t);
  const k = tire ? ent(tire[1]!) : NaN;
  if (!(k >= 1 && k <= 6)) return null;
  const mode = /(simultane|at the same time|en meme temps|poignee)/.test(t) ? "simul" : /(sans remise|without replacement)/.test(t) ? "sans" : /(avec remise|with replacement)/.test(t) ? "avec" : k === 1 ? "simul" : null;
  // Deux modes annoncés dans le même exercice : trop ambigu.
  if (!mode || (/(avec remise|with replacement)/.test(t) && /(sans remise|without replacement|simultane)/.test(t))) return null;
  return { n, k, mode, parts };
}
const tirages: Solveur = (s) => {
  const u = urne(s), q = s.pq.replace(/^.*(?:contient|contains).*?(?=(?:quelle|quel|what|find|calculer|determiner|combien|how many))/, "");
  if (!u) return null;
  const { n, k, mode, parts } = u, prob = /(probabilit|probability)/.test(q), nbr = /(nombre|combien|how many|number of)/.test(q);
  if (prob === nbr || /(\bpas\b|\bnot\b|aucun|\bni\b|neither|sachant|given that|premier\w* .*(second|deuxieme)|first .*second)/.test(q)) return null;
  const f = (a: number, b: number) => (mode === "avec" ? BigInt(a) ** BigInt(b) : mode === "simul" ? C(a, b) : A(a, b)), T = f(n, k);
  const not = (a: number, b: number) => (mode === "avec" ? beau(`${a}^${b}`) : `${mode === "simul" ? "C" : "A"}(${a}, ${b})`);
  const cites = parts.filter((p) => new RegExp(`\\b${p.nom}(?:es|s|e)?\\b`).test(q));
  // Compte ordonné ou non : nombre de façons d'avoir exactement j éléments d'une part.
  const ex = (p: number, j: number) => (mode === "simul" ? C(p, j) * C(n - p, k - j) : C(k, j) * f(p, j) * f(n - p, k - j));
  let v: bigint, txt: string, m: RegExpExecArray | null;
  if (/(meme couleur|same colou?r|unicolore)/.test(q)) {
    const ps = parts.filter((p) => p.n >= k || mode === "avec"); v = ps.reduce((a, p) => a + f(p.n, k), 0n);
    txt = `${ps.map((p) => not(p.n, k)).join(" + ")} = ${ps.map((p) => f(p.n, k)).join(" + ")} = ${v}`;
    if (/(ne sont pas|different|not )/.test(q)) return null;
  } else if (/(une (?:boule |bille )?de chaque|couleurs? (?:toutes )?(?:deux a deux )?(?:differentes|distinctes)|each colou?r|tricolore|different colou?rs?|one of each)/.test(q)) {
    if (parts.length !== k) return null;
    v = parts.reduce((a, p) => a * BigInt(p.n), 1n) * (mode === "simul" ? 1n : [1n, 1n, 2n, 6n, 24n, 120n, 720n][k]!); txt = `${parts.map((p) => p.n).join(" × ")}${mode === "simul" ? "" : ` × ${k}!`} = ${v}`;
  } else if ((m = /(?:au moins|at least) (un|une|one|a|an)\b/.exec(q)) && cites.length === 1) {
    const r = f(n - cites[0]!.n, k); v = T - r; txt = s.t(`tous les tirages moins ceux sans « ${cites[0]!.aff} » : ${T} − ${r} = ${v}`, `all the draws minus those with none: ${T} − ${r} = ${v}`);
  } else if (cites.length === 1 && (m = new RegExp(`(exactement |exactly )?\\b${NB} (?:${OBJ} )?${cites[0]!.nom}`).exec(q)) && !/(au moins|au plus|at least|at most|ordre|premiere|first|second)/.test(q)) {
    const j = ent(m[2]!); if (!m[1] && j !== k) return null;
    v = ex(cites[0]!.n, j);
    txt = mode === "simul" ? `${not(cites[0]!.n, j)}${k - j ? ` × ${not(n - cites[0]!.n, k - j)}` : ""} = ${C(cites[0]!.n, j)}${k - j ? ` × ${C(n - cites[0]!.n, k - j)}` : ""} = ${v}` : s.t(`${C(k, j)} position(s) × ${f(cites[0]!.n, j)} × ${f(n - cites[0]!.n, k - j)} = ${v}`, `${C(k, j)} position(s) × ${f(cites[0]!.n, j)} × ${f(n - cites[0]!.n, k - j)} = ${v}`);
  } else if (cites.length === 1 && k === 1) { v = BigInt(cites[0]!.n); txt = `${v}`; }
  else if (!cites.length && nbr && /(possible|total|tirages\b.*\?|cas possibles|outcomes)/.test(q)) { v = T; txt = `${not(n, k)} = ${T}`; }
  else return null;
  const loi = mode === "simul" ? s.t(`L'ordre ne compte pas : on utilise les combinaisons. Tirages possibles : C(${n}, ${k}) = ${T}.`, `Order does not matter: use combinations. Possible draws: C(${n}, ${k}) = ${T}.`) : mode === "sans" ? s.t(`Sans remise, l'ordre compte : ${Array.from({ length: k }, (_, i) => n - i).join(" × ")} = ${T} tirages.`, `Without replacement: ${Array.from({ length: k }, (_, i) => n - i).join(" × ")} = ${T} ordered draws.`) : s.t(`Avec remise : ${n} choix à chaque fois, soit ${T} tirages.`, `With replacement: ${n} choices each time, ${T} draws.`);
  if (nbr) return { competence: "denombrement", reponse: `${v}`, etapes: [v === T && txt.startsWith(not(n, k)) ? "" : loi, v === T ? loi : txt].filter((x, i, a) => a.indexOf(x) === i) };
  const p = new Q(v, T);
  return { competence: "proba", reponse: `P = ${ecrireQ(p)}`, etapes: [loi, s.t(`Tirages favorables : ${txt}.`, `Favourable draws: ${txt}.`), `P = ${v}/${T}${p.d === T ? "" : ` = ${ecrireQ(p)}`}`] };
};
const deSimple: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`;
  if (!/(probabilit|probability)/.test(s.pq) || !/(lance|throw|toss|roll)[^.]*\b(un de|a (fair )?die|un de cubique|un de equilibre)/.test(t) || /(deux des|deux fois|twice|two dice|pipe|truque|biased|successiv)/.test(t)) return null;
  const F = [1, 2, 3, 4, 5, 6], q = s.pq;
  let ok: number[] | null = null, m: RegExpExecArray | null;
  if (/nombre pair|chiffre pair|even number/.test(q)) ok = [2, 4, 6]; else if (/impair|odd number/.test(q)) ok = [1, 3, 5]; else if (/nombre premier|prime/.test(q)) ok = [2, 3, 5];
  else if ((m = /multiple (?:de|of) (\d)/.exec(q))) ok = F.filter((x) => x % Number(m![1]) === 0);
  else if ((m = /(strictement )?(superieur|inferieur|greater|less)\w*( ou egal|(?: than)? or equal)?(?: a| to| than)? (\d)/.exec(q))) { const g = /^(sup|gre)/.test(m[2]!), e = !!m[3], a = Number(m[4]); ok = F.filter((x) => (g ? x > a : x < a) || (e && x === a)); }
  if (!ok) return null;
  const p = new Q(BigInt(ok.length), 6n);
  return { competence: "proba", reponse: `P = ${ecrireQ(p)}`, etapes: [s.t("6 issues équiprobables.", "6 equally likely outcomes."), s.t(`Issues favorables : ${ok.join(", ")}.`, `Favourable outcomes: ${ok.join(", ")}.`), `P = ${ok.length}/6${p.d === 6n ? "" : ` = ${ecrireQ(p)}`}`] };
};
/** Probabilités totales et formule de Bayes à partir de trois pourcentages. */
const bayes: Solveur = (s) => {
  const t = s.pe.replace(/\n/g, " "), pc = [...t.matchAll(/(\d+(?:[.,]\d+)?) ?%/g)];
  if (pc.length !== 3 || !/(probabilit|probability)/.test(s.pq)) return null;
  const [a, b, c] = pc.map((m) => nb(m[1]!).div(Q.of(100))) as [Q, Q, Q];
  const m1 = /si (?:la personne|elle|il|l'\w+|le \w+) est (\w+)[^.%]{0,60}?(?:est|sera|donne|devient)[^.%]{0,20}?(positif|negatif)[^%]*%[^.%]*?si (?:elle|il|la personne|le \w+)? ?(?:ne l'est pas|n'est pas \w+|est sain\w*)[^%]*?(positif|negatif)/.exec(t);
  if (!m1 || m1[2] !== m1[3]) return null;
  const etat = m1[1]!, posT = a.mul(b).add(Q.ONE.sub(a).mul(c)), dec = (q: Q) => (estDecimal(q) ? decQ(q) : ecrireQ(q));
  const loi = `P(T) = ${dec(a)} × ${dec(b)} + ${dec(Q.ONE.sub(a))} × ${dec(c)} = ${dec(posT)}`;
  if (new RegExp(`(?:test|resultat)[^?]*est ${m1[2]}|sachant que[^?]*${m1[2]}`).test(s.pq) && new RegExp(etat.slice(0, 5)).test(s.pq) && !/ne soit pas|sain/.test(s.pq)) {
    const p = a.mul(b).div(posT);
    return { competence: "arbre-proba", reponse: `${ecrireQ(p)} ≈ ${(Math.round(p.toNumber() * 1000) / 1000).toLocaleString("fr-FR")}`, etapes: [loi, s.t("Probabilité conditionnelle : P_T(M) = P(M ∩ T)/P(T).", "Conditional probability: P_T(M) = P(M ∩ T)/P(T)."), `${dec(a.mul(b))}/${dec(posT)} = ${ecrireQ(p)}`] };
  }
  if (new RegExp(`(test|resultat|l'evenement t)[^?]*(${m1[2]}|egale)`).test(s.pq) && !/(malad|sain|sachant|au moins|personnes)/.test(s.pq)) return { competence: "arbre-proba", reponse: `P(T) = ${dec(posT)}`, etapes: [s.t("Formule des probabilités totales : on additionne les chemins de l'arbre qui mènent à T.", "Total probability: add the branches leading to T."), loi] };
  const bin = /(\d+) (?:personnes|patients|individus)/.exec(s.pq) ?? /(\d+) (?:personnes|patients|individus)[^.]*independan/.exec(t);
  if (bin && /au moins un/.test(s.pq) && new RegExp(m1[2]!).test(s.pq)) {
    const N = Number(bin[1]), v = 1 - (1 - posT.toNumber()) ** N, prec = /10\^\(?-(\d)/.exec(s.pq), d = prec ? Number(prec[1]) : 3;
    return { competence: "binomiale", reponse: `≈ ${v.toFixed(d).replace(".", ",")}`, etapes: [s.t(`Le nombre de tests ${m1[2]}s suit la loi binomiale de paramètres ${N} et ${dec(posT)}.`, `The number of positive tests is binomial with parameters ${N} and ${dec(posT)}.`), s.t("« Au moins un » est le contraire de « aucun ».", "“At least one” is the opposite of “none”."), beau(`1 − (1 − ${dec(posT)})^${N} ≈ ${v.toFixed(d).replace(".", ",")}`)] };
  }
  return null;
};

// ───────── statistiques ─────────

function serie(s: Sujet): { x: Q[]; n: bigint[]; table: boolean } | null {
  const t = `${s.e}\n${s.q.replace(/ ; (?=[A-Z])/g, "\n")}`.split("\n");
  for (let i = 1; i < t.length; i++) {
    if (!/^\s*\|?\s*(effectif|nombre|frequency|number of|nb|n_?i\b)/i.test(t[i]!) || /\d+\s*[-–;]\s*\d+\s*[[(]/.test(t[i - 1]!)) continue;
    const a = lireNombres(t[i - 1]!), b = lireNombres(t[i]!);
    if (/[[\]].*;.*[[\]]/.test(t[i - 1]!)) return null;
    // Une colonne « Total » en trop.
    const B = b.length === a.length + 1 && b.slice(0, -1).reduce((x, y) => x.add(y), Q.ZERO).eq(b[b.length - 1]!) ? b.slice(0, -1) : b;
    if (a.length >= 3 && a.length === B.length && B.every((x) => x.isInteger() && x.sign() >= 0)) return { x: a, n: B.map((q) => q.n), table: true };
  }
  const m = /((?:-?\d+(?:[.,]\d+)?\s*(?:;|,\s|\s-\s|\bet\b|\band\b)\s*){4,}-?\d+(?:[.,]\d+)?)/.exec(`${s.q}\n${s.e}`);
  const x = m && lireNombres(m[1]!);
  return x && x.length >= 5 ? { x, n: x.map(() => 1n), table: false } : null;
}
const stats: Solveur = (s) => {
  const veut = { moy: /\b(moyenne|mean|average)\b/.test(s.pq), med: /\b(mediane|median)\b/.test(s.pq), mode: /\bmod(e|al)\b/.test(s.pq), et: /(ecart[- ]type|standard deviation)/.test(s.pq), va: /variance/.test(s.pq), eff: /effectif total|population totale/.test(s.pq) };
  if (!Object.values(veut).some(Boolean) || /(classe|class |estimate|croissan|quartile|probab|vitesse|geometrique)/.test(s.pq)) return null;
  const d = serie(s);
  if (!d) return null;
  const o = d.x.map((x, i) => ({ x, n: d.n[i]! })).sort((a, b) => a.x.cmp(b.x)), N = o.reduce((a, r) => a + r.n, 0n), S = o.reduce((a, r) => a.add(r.x.mul(new Q(r.n))), Q.ZERO);
  if (N === 0n) return null;
  const f = (q: Q) => (estDecimal(q) ? decQ(q) : `${ecrireQ(q)} ≈ ${(Math.round(q.toNumber() * 100) / 100).toLocaleString("fr-FR")}`), M = S.div(new Q(N)), rep: string[] = [], et: string[] = [s.t(`Effectif total : ${N}.`, `Total frequency: ${N}.`)];
  if (veut.eff) rep.push(s.t(`effectif total : ${N}`, `total frequency: ${N}`));
  if (veut.moy || veut.et || veut.va) { et.push(s.t(`Moyenne = somme ÷ effectif = ${f(S)} ÷ ${N} = ${f(M)}.`, `Mean = sum ÷ frequency = ${f(S)} ÷ ${N} = ${f(M)}.`)); if (veut.moy) rep.push(s.t(`moyenne = ${f(M)}`, `mean = ${f(M)}`)); }
  if (veut.med) {
    const rang = (k: bigint) => { let c = 0n; for (const r of o) { c += r.n; if (c >= k) return r.x; } return o[0]!.x; };
    const v = N % 2n ? rang((N + 1n) / 2n) : rang(N / 2n).add(rang(N / 2n + 1n)).div(Q.of(2));
    et.push(N % 2n ? s.t(`On range les valeurs : la médiane est la ${(N + 1n) / 2n}e.`, `Order the values: the median is number ${(N + 1n) / 2n}.`) : s.t(`On range les valeurs : la médiane est la moyenne de la ${N / 2n}e et de la ${N / 2n + 1n}e.`, `Order the values: the median is the average of numbers ${N / 2n} and ${N / 2n + 1n}.`));
    rep.push(s.t(`médiane = ${f(v)}`, `median = ${f(v)}`));
  }
  if (veut.mode) { const mx = o.reduce((a, r) => (r.n > a ? r.n : a), 0n); const c = new Map<string, bigint>(); for (const r of o) c.set(r.x.toString(), (c.get(r.x.toString()) ?? 0n) + r.n); const top = [...c.values()].reduce((a, b) => (b > a ? b : a), mx), l = [...c].filter(([, v]) => v === top).map(([k]) => f(nb(k))); if (l.length > 2) return null; rep.push(s.t(`mode = ${l.join(" et ")}`, `mode = ${l.join(" and ")}`)); et.push(s.t(`Le mode est la valeur la plus fréquente (${top} fois).`, `The mode is the most frequent value (${top} times).`)); }
  if (veut.et || veut.va) { const V = o.reduce((a, r) => a.add(r.x.mul(r.x).mul(new Q(r.n))), Q.ZERO).div(new Q(N)).sub(M.mul(M)), sd = Math.sqrt(V.toNumber()); et.push(s.t(`Variance = moyenne des carrés − carré de la moyenne = ${f(V)}.`, `Variance = mean of squares − square of mean = ${f(V)}.`)); if (veut.va) rep.push(`variance = ${f(V)}`); if (veut.et) { const r = sqrt(exact(V)), ex = r.kind === "exact" && r.q.isZero() ? decQ(r.p) : `≈ ${(Math.round(sd * 100) / 100).toLocaleString("fr-FR")}`; et.push(s.t(`Écart type = √variance ${ex.startsWith("≈") ? ex : `= ${ex}`}.`, `Standard deviation = √variance ${ex.startsWith("≈") ? ex : `= ${ex}`}.`)); rep.push(s.t(`écart type ${ex.startsWith("≈") ? ex : `= ${ex}`}`, `standard deviation ${ex.startsWith("≈") ? ex : `= ${ex}`}`)); } }
  return { competence: veut.et || veut.va ? "ecart-type" : "stats", reponse: rep.join(" ; "), etapes: et, partiel: /(diagramme|tracer|construire|draw)/.test(s.pq) };
};

// ───────── nombres complexes (parties rationnelles) ─────────

type Z = [Q, Q];
const zp = (a: Z, b: Z): Z => [a[0].add(b[0]), a[1].add(b[1])], zm = (a: Z, b: Z): Z => [a[0].sub(b[0]), a[1].sub(b[1])], zf = (a: Z, b: Z): Z => [a[0].mul(b[0]).sub(a[1].mul(b[1])), a[0].mul(b[1]).add(a[1].mul(b[0]))];
const zn = (a: Z) => a[0].mul(a[0]).add(a[1].mul(a[1])), zq = (a: Z, b: Z): Z => { const d = zn(b), n = zf(a, [b[0], b[1].neg()]); return [n[0].div(d), n[1].div(d)]; };
export function ecrireZ([a, b]: Z): string {
  if (b.isZero()) return ecrireQ(a);
  const m = b.sign() < 0 ? b.neg() : b, im = m.eq(Q.ONE) ? "i" : m.isInteger() ? `${ecrireQ(m)}i` : `(${ecrireQ(m)})i`;
  return a.isZero() ? `${b.sign() < 0 ? "−" : ""}${im}` : `${ecrireQ(a)} ${b.sign() < 0 ? "−" : "+"} ${im}`;
}
/** Évalue une expression où « i » est l'unité imaginaire et z_A, z_1… des affixes connues. */
function evalZ(src: string, env: Map<string, Z>): Z | null {
  let k = 0; const s = src.replace(/\s+/g, "").replace(/\[/g, "(").replace(/\]/g, ")");
  const at = () => s[k] ?? "";
  const somme = (): Z => { let a = produit(); for (;;) { if (at() === "+") { k++; a = zp(a, produit()); } else if (at() === "-") { k++; a = zm(a, produit()); } else return a; } };
  const produit = (): Z => { let a = signe(); for (;;) { if (at() === "×" || at() === "*" || at() === "·") { k++; a = zf(a, signe()); } else if (at() === "/" || at() === "÷") { k++; a = zq(a, signe()); } else if (/[\diz(]/.test(at())) a = zf(a, puiss()); else return a; } };
  const signe = (): Z => { if (at() === "-") { k++; const a = signe(); return [a[0].neg(), a[1].neg()]; } if (at() === "+") k++; return puiss(); };
  const puiss = (): Z => { const b = atome(); if (at() !== "^") return b; k++; const m = /^\(?(\d+)\)?/.exec(s.slice(k)); if (!m || Number(m[1]) > 40) throw new Error("exposant"); k += m[0].length; let r: Z = [Q.ONE, Q.ZERO]; for (let i = 0; i < Number(m[1]); i++) r = zf(r, b); return r; };
  const atome = (): Z => {
    if (at() === "(") { k++; const a = somme(); if (at() !== ")") throw new Error(")"); k++; return a; }
    let m = /^\d+(?:[.,]\d+)?/.exec(s.slice(k)); if (m) { k += m[0].length; return [Q.fromDecimal(m[0]), Q.ZERO]; }
    if (at() === "i") { k++; return [Q.ZERO, Q.ONE]; }
    m = /^z(?:_?[A-Z\d])?'?|^[a-hj-w](?![a-z])/.exec(s.slice(k)); if (m && env.has(m[0].replace("_", ""))) { k += m[0].length; return env.get(m[0].replace("_", ""))!; }
    throw new Error("symbole");
  };
  try { const r = somme(); return k === s.length ? r : null; } catch { return null; }
}
const FORMEZ = String.raw`((?:[-+×(). \d,i/]|√(?=x))+)`;
function affixes(t: string): Map<string, Z> {
  const env = new Map<string, Z>();
  for (const m of t.matchAll(new RegExp(String.raw`(?<![A-Za-z])(z(?:_?[A-Z\d])?'?|[abc])\s*=\s*${FORMEZ}`, "g"))) { const src = m[2]!.replace(/[\s.,(×/+-]+$/, "").replace(/\s+[-+]?\s*$/, ""), v = evalZ(src, env); if (v && !env.has(m[1]!.replace("_", ""))) env.set(m[1]!.replace("_", ""), v); }
  // A, B et C d'affixes respectives 1 + i, 2 et 3 − i.
  const r = /([A-Z](?:\s*,\s*[A-Z])*\s*et\s*[A-Z])\s*(?:les points )?d'affixes? respectives?\s*([^.;]*)/.exec(t);
  if (r && !env.size) { const P = r[1]!.match(/[A-Z]/g)!, V = r[2]!.split(/\s*,\s+|\s+et\s+/).map((x) => evalZ(x.trim().replace(/^z_?[A-Z]\s*=\s*/, ""), new Map())); if (P.length === V.length && V.every(Boolean)) P.forEach((p, i) => env.set(`z${p}`, V[i]!)); }
  return env;
}
const complexes: Solveur = (s) => {
  const t = `${s.e}\n${s.q}`;
  if (!/(complex|affixe|ℂ|forme algebrique|argand)/.test(`${s.pe} ${s.pq}`)) return null;
  // Équation du second degré à coefficients réels.
  if (/(resou|solve)/.test(s.pq)) {
    const r = relations(s.q, "zx").filter((x) => x.signe === "="); if (r.length !== 1) return null;
    const p = polynome({ k: "b", op: "-", a: r[0]!.g, b: r[0]!.d } as E, r[0]!.v); if (!p || p.length !== 3) return null;
    const [c, b, a] = p as [Q, Q, Q], D = b.mul(b).sub(a.mul(c).mul(Q.of(4))), v = r[0]!.v, deux = a.mul(Q.of(2));
    const intro = [`${ecrirePoly(p, v)} = 0`, `Δ = ${enP(ecrireQ(b))}² − 4 × ${enP(ecrireQ(a))} × ${enP(ecrireQ(c))} = ${ecrireQ(D)}`];
    if (D.sign() >= 0) { const R = racinesReelles(p); return R && { competence: "racines-complexes", reponse: `S = {${R.map(ecrireR).join(" ; ")}}`, etapes: [...intro, `S = {${R.map(ecrireR).join(" ; ")}}`] }; }
    const w = sqrt(exact(D.neg())), re = b.neg().div(deux); if (w.kind !== "exact") return null;
    const im = w.q.isZero() ? null : w, mod: Q = deux.sign() < 0 ? deux.neg() : deux;
    const S = im ? (() => { const k = w.q.div(mod), c0 = ecrireR({ kind: "exact", p: Q.ZERO, q: k, r: w.r } as Real), part = /\//.test(c0) ? `(${c0})i` : `${c0} i`.replace(" i", "i"); return [`${re.isZero() ? "" : `${ecrireQ(re)} `}− ${part}`.replace(/^− /, "−"), `${re.isZero() ? "" : `${ecrireQ(re)} + `}${part}`]; })() : [ecrireZ([re, w.p.div(mod).neg()]), ecrireZ([re, w.p.div(mod)])];
    return { competence: "racines-complexes", reponse: `S = {${S.join(" ; ")}}`, etapes: [...intro, s.t(`Δ < 0 : Δ = (i${ecrireR(w).replace(/^(\d)/, " × $1")})², deux solutions complexes conjuguées.`, `Δ < 0: two conjugate complex solutions.`), `${v} = (${ecrireQ(b.neg())} ± i × ${ecrireR(w)})/${enP(ecrireQ(deux))}`, `S = {${S.join(" ; ")}}`] };
  }
  const env = affixes(t);
  // Quotient ou expression demandée sous forme algébrique.
  if (/(forme algebrique|a ?\+ ?i ?b|a ?\+ ?b ?i|cartesian form|calcul)/.test(s.pq) && !/(module|argument|distance)/.test(s.pq)) {
    const m = [...s.q.matchAll(/(?<![A-Za-zÀ-ÿ])[(z\d-](?:z_?[A-Z\d]?|[-+×/()^\s\diz]|(?<=z_?)[A-Z])*[)\dizA-Z]/g)].map((x) => x[0].trim()).filter((x) => /[-+×/^]/.test(x.replace(/^-/, "")) && /[iz]/.test(x) && !/^z_?[A-Z]?$/.test(x));
    if (m.length === 1) { const v = evalZ(m[0]!, env); if (v) return { competence: "complexe-calcul", reponse: ecrireZ(v), etapes: [beau(m[0]!), /\//.test(m[0]!) ? s.t("On multiplie en haut et en bas par le conjugué du dénominateur, et on remplace i² par −1.", "Multiply top and bottom by the conjugate of the denominator, and use i² = −1.") : s.t("On développe et on remplace i² par −1.", "Expand and use i² = −1."), `= ${ecrireZ(v)}`] }; }
  }
  if (/\b(module|modulus)\b/.test(s.pq) && !/(ensemble|montrer)/.test(s.pq)) {
    const c = [...env].filter(([k]) => new RegExp(`(?<![A-Za-z])${k[0]}_?${k.slice(1)}(?![A-Za-z\\d'])`).test(s.q)), dir = c.length ? c : env.size === 1 ? [...env] : [];
    if (!dir.length || dir.length > 3) return null;
    const arg = /argument/.test(s.pq), out = dir.map(([k, z]) => { const m = ecrireR(sqrt(exact(zn(z)))), a = arg ? angleExact(z) : null; return { k: k.length > 1 ? `${k[0]}_${k.slice(1)}` : k, z, m, a }; });
    if (arg && out.some((o) => !o.a)) return null;
    return { competence: "module-argument", reponse: out.map((o) => `|${o.k}| = ${o.m}${o.a ? ` ; arg(${o.k}) = ${o.a}` : ""}`).join(" ; "), etapes: out.flatMap((o) => [`|${o.k}| = √(${enP(ecrireQ(o.z[0]))}² + ${enP(ecrireQ(o.z[1]))}²) = ${o.m}`, o.a ? `cos θ = ${ecrireQ(o.z[0])}/${o.m}, sin θ = ${ecrireQ(o.z[1])}/${o.m} : θ = ${o.a}` : ""]) };
  }
  // Nature du triangle à partir des affixes.
  const T = /triangle\s+([A-Z])([A-Z])([A-Z])/.exec(s.q);
  if (/nature/.test(s.pq) && T && T.slice(1).every((p) => env.has(`z${p}`))) {
    const [a, b, c] = T.slice(1).map((p) => env.get(`z${p}`)!) as [Z, Z, Z], [A1, B1, C1] = T.slice(1) as [string, string, string], ab = zn(zm(a, b)), bc = zn(zm(b, c)), ac = zn(zm(a, c));
    const rect = ab.add(bc).eq(ac) ? B1 : ab.add(ac).eq(bc) ? A1 : ac.add(bc).eq(ab) ? C1 : null, iso = ab.eq(bc) ? B1 : ab.eq(ac) ? A1 : bc.eq(ac) ? C1 : null;
    const n = rect && iso ? s.t(`rectangle isocèle en ${rect}`, `right-angled and isosceles at ${rect}`) : rect ? s.t(`rectangle en ${rect}`, `right-angled at ${rect}`) : iso ? s.t(`isocèle en ${iso}`, `isosceles at ${iso}`) : s.t("quelconque", "scalene");
    return { competence: "module-argument", reponse: s.t(`triangle ${n}`, `${n} triangle`), etapes: [`${A1}${B1}² = ${ecrireQ(ab)} ; ${B1}${C1}² = ${ecrireQ(bc)} ; ${A1}${C1}² = ${ecrireQ(ac)}`, s.t(`Le triangle ${A1}${B1}${C1} est ${n}.`, `Triangle ${A1}${B1}${C1} is ${n}.`)] };
  }
  const Qd = /\b([A-Z])([A-Z])([A-Z])([A-Z])\b/.exec(s.q);
  if (Qd && /(carre|parallelogramme|rectangle|losange)/.test(s.pq)) {
    const S = Qd.slice(1, 5), inc = S.filter((x) => !env.has(`z${x}`)); if (inc.length !== 1) return null;
    const i = S.indexOf(inc[0]!), z = (k: number) => env.get(`z${S[(i + k) % 4]!}`)!, D = zm(zp(z(3), z(1)), z(2));
    return { competence: "complexe-point", reponse: `z_${inc[0]} = ${ecrireZ(D)}`, etapes: [s.t(`${S.join("")} est un parallélogramme : z_${inc[0]} = z_${S[(i + 3) % 4]} + z_${S[(i + 1) % 4]} − z_${S[(i + 2) % 4]}.`, `${S.join("")} is a parallelogram: z_${inc[0]} = z_${S[(i + 3) % 4]} + z_${S[(i + 1) % 4]} − z_${S[(i + 2) % 4]}.`), `z_${inc[0]} = ${ecrireZ(D)}`] };
  }
  return null;
};
function angleExact([a, b]: Z): string | null {
  if (a.isZero()) return b.sign() > 0 ? "π/2" : "−π/2";
  if (b.isZero()) return a.sign() > 0 ? "0" : "π";
  const k = b.div(a);
  if (!k.mul(k).eq(Q.ONE)) return null;
  return a.sign() > 0 ? (b.sign() > 0 ? "π/4" : "−π/4") : b.sign() > 0 ? "3π/4" : "−3π/4";
}

// ───────── matrices 2 × 2, bases, proportionnalité ─────────

type M = [Q, Q, Q, Q];
function matrices(t: string): Map<string, M> {
  const o = new Map<string, M>(), n = String.raw`(-?\s*\d+(?:/\d+)?)`;
  for (const m of t.matchAll(new RegExp(String.raw`(?<![A-Za-z])([A-Z])\s*=\s*[(\[]+\s*${n}[\s,]+${n}\s*(?:;|\)\s*\(|\|)\s*${n}[\s,]+${n}\s*[)\]]+`, "g"))) o.set(m[1]!, m.slice(2, 6).map((x) => nb(x!)) as M);
  return o;
}
const ecrireM = (m: M) => `(${ecrireQ(m[0])}  ${ecrireQ(m[1])} ; ${ecrireQ(m[2])}  ${ecrireQ(m[3])})`;
const matriceS: Solveur = (s) => {
  const E = matrices(`${s.e}\n${s.q}`);
  if (!E.size) return null;
  const f = (a: M, b: M): M => [a[0].mul(b[0]).add(a[1].mul(b[2])), a[0].mul(b[1]).add(a[1].mul(b[3])), a[2].mul(b[0]).add(a[3].mul(b[2])), a[2].mul(b[1]).add(a[3].mul(b[3]))], det = (m: M) => m[0].mul(m[3]).sub(m[1].mul(m[2]));
  const p = [...s.q.matchAll(/(?<![A-Za-z])([A-Z])\s*(?:×\s*)?([A-Z]|\^2)(?![A-Za-z(^])/g)].filter((m) => E.has(m[1]!) && (m[2] === "^2" || E.has(m[2]!)));
  if (/(inverse|\^\(?-1)/.test(s.pq)) {
    const c = [...E].filter(([k]) => new RegExp(`(?<![A-Za-z])${k}(?![A-Za-z])`).test(s.q)); if (c.length !== 1) return null;
    const [k, m] = c[0]!, d = det(m); if (d.isZero()) return { competence: "matrice-produit", reponse: s.t(`${k} n'a pas d'inverse`, `${k} has no inverse`), etapes: [`det ${k} = 0`] };
    const i = [m[3], m[1].neg(), m[2].neg(), m[0]].map((x) => x.div(d)) as M;
    return { competence: "matrice-produit", reponse: `${k}⁻¹ = ${ecrireM(i)}`, etapes: [`det ${k} = ${ecrireQ(m[0])} × ${enP(ecrireQ(m[3]))} − ${enP(ecrireQ(m[1]))} × ${enP(ecrireQ(m[2]))} = ${ecrireQ(d)}`, s.t("On échange les termes de la diagonale, on change le signe des deux autres, puis on divise par le déterminant.", "Swap the leading diagonal, change the sign of the other two, then divide by the determinant."), `${k}⁻¹ = ${ecrireM(i)}`, s.t(`Vérification : ${k} × ${k}⁻¹ donne la matrice unité.`, `Check: ${k} × ${k}⁻¹ is the identity.`)] };
  }
  if (/determinant/.test(s.pq)) { const c = [...E].filter(([k]) => new RegExp(`(?<![A-Za-z])${k}(?![A-Za-z])`).test(s.q)); if (c.length !== 1) return null; const [k, m] = c[0]!; return { competence: "matrice-produit", reponse: `det ${k} = ${ecrireQ(det(m))}`, etapes: [`${ecrireQ(m[0])} × ${enP(ecrireQ(m[3]))} − ${enP(ecrireQ(m[1]))} × ${enP(ecrireQ(m[2]))} = ${ecrireQ(det(m))}`] }; }
  if (p.length !== 1 || /[+]/.test(s.q)) return null;
  const a = E.get(p[0]![1]!)!, b = p[0]![2] === "^2" ? a : E.get(p[0]![2]!)!, r = f(a, b), nom = p[0]![2] === "^2" ? `${p[0]![1]}²` : `${p[0]![1]}${p[0]![2]}`;
  return { competence: "matrice-produit", reponse: `${nom} = ${ecrireM(r)}`, etapes: [s.t("Chaque ligne de la première matrice multiplie chaque colonne de la seconde.", "Multiply each row of the first matrix by each column of the second."), ...[[0, 1, 0, 2], [0, 1, 1, 3], [2, 3, 0, 2], [2, 3, 1, 3]].map(([i, j, u, v]) => `${ecrireQ(a[i!]!)} × ${enP(ecrireQ(b[u!]!))} + ${enP(ecrireQ(a[j!]!))} × ${enP(ecrireQ(b[v!]!))} = ${ecrireQ(a[i!]!.mul(b[u!]!).add(a[j!]!.mul(b[v!]!)))}`), `${nom} = ${ecrireM(r)}`] };
};
const BASE: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, dix: 10 };
const bases: Solveur = (s) => {
  const x = s.pq, N = [...x.matchAll(/\b(\d+)_\(?([a-z]+|\d+)\)?/g)].map((m) => ({ d: m[1]!, b: BASE[m[2]!] ?? Number(m[2]) })), cb = /(?:base|to base|en base) (\w+)|\bin(?:to)? (denary|binary)/.exec(x.replace(/.*(leaving|donner|give|express|convert|ecri|to base)/, "$1"));
  if (!N.length || N.some((n) => !(n.b >= 2 && n.b <= 10) || [...n.d].some((c) => Number(c) >= n.b))) return null;
  const val = N.map((n) => BigInt(parseInt(n.d, n.b))), op = /\d+_\(?\w+\)?\s*([+×x*-])\s*\d+_/.exec(x)?.[1], B = cb ? (cb[2] ? (cb[2] === "binary" ? 2 : 10) : BASE[cb[1]!] ?? Number(cb[1])) : op ? N[0]!.b : NaN;
  if (!(B >= 2 && B <= 10) || (N.length > 1) !== !!op || N.length > 2) return null;
  const v = !op ? val[0]! : op === "+" ? val[0]! + val[1]! : op === "-" ? val[0]! - val[1]! : val[0]! * val[1]!; if (v < 0n) return null;
  const r = v.toString(B), mots = Object.entries(BASE).find(([k, n]) => n === B && (s.l === "en") === /^(two|three|four|five|six|seven|eight|nine|ten)$/.test(k))?.[0] ?? `${B}`;
  return { competence: "bases", reponse: B === 10 ? r : s.t(`${r} en base ${mots}`, `${r} in base ${mots}`), etapes: [...N.map((n, i) => (n.b === 10 ? "" : beau(`${n.d} = ${[...n.d].map((c, j) => `${c} × ${n.b}^${n.d.length - 1 - j}`).join(" + ")} = ${val[i]}`).replace(/ × \d+⁰/g, ""))), op ? `${val[0]} ${op === "*" || op === "x" ? "×" : op} ${val[1]} = ${v}` : "", B === 10 ? "" : s.t(`On divise par ${B} autant de fois que possible et on lit les restes de bas en haut : ${r}.`, `Divide by ${B} repeatedly and read the remainders from the bottom up: ${r}.`)] };
};
/** « y varies directly as the square of x and inversely as z ». */
const variation: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`.replace(/\n/g, " "), m = /\b([a-z]) (?:varies|is(?: directly| inversely)? proportional|varie|est(?: directement| inversement)? proportionnel\w*)([^.]*)/.exec(t);
  if (!m) return null;
  const y = m[1]!, ph = m[0], facteurs: { v: string; e: number }[] = [];
  let sens = 1, ex = 1;
  for (const w of ph.slice(1).matchAll(/inverse\w*|direct\w*|square root|racine carree|square|carre|cube|(?<![a-z'])[a-z](?![a-z'])(?:\^([23]))?/g)) {
    if (/^inv/.test(w[0])) sens = -1; else if (/^dir/.test(w[0])) sens = 1; else if (/root|racine/.test(w[0])) return null; else if (/^(square|carre)/.test(w[0])) ex = 2; else if (w[0] === "cube") ex = 3;
    else if (!/^[a]$/.test(w[0]) || s.l === "fr") { const v = w[0][0]!; if (v !== y && !facteurs.some((f) => f.v === v)) facteurs.push({ v, e: sens * (w[1] ? Number(w[1]) : ex) }); ex = 1; }
  }
  if (!facteurs.length || facteurs.length > 2) return null;
  const lire1 = (z: string) => { const o = new Map<string, Q>(); for (const k of z.matchAll(/(?<![a-z])([a-z]) ?(?:=|is|vaut) ?(-?\d+(?:[.,]\d+)?(?:\/\d+)?)/g)) if (!o.has(k[1]!)) o.set(k[1]!, nb(k[2]!)); return o; };
  const d = lire1(t.slice(m.index + ph.length)); if (![y, ...facteurs.map((f) => f.v)].every((v) => d.has(v))) return null;
  const fac = (o: Map<string, Q>) => facteurs.reduce((a, f) => a.mul(o.get(f.v)!.pow(f.e)), Q.ONE), k = d.get(y)!.div(fac(d));
  const e2 = (f: { v: string; e: number }) => `${f.v}${Math.abs(f.e) > 1 ? beau(`^${Math.abs(f.e)}`) : ""}`, haut = facteurs.filter((f) => f.e > 0).map(e2).join(""), bas = facteurs.filter((f) => f.e < 0).map(e2).join(""), mise = (c: string) => `${y} = ${c}${haut && !(c === "k") && /\//.test(c) ? ` × ${haut}` : haut || ""}${bas ? `/${bas.length > 1 && facteurs.filter((f) => f.e < 0).length > 1 ? `(${bas})` : bas}` : ""}`, loi = mise(k.eq(Q.ONE) && haut ? "" : ecrireQ(k));
  const et = [mise("k"), s.t(`Avec les valeurs données : k = ${ecrireQ(k)}.`, `Using the given values: k = ${ecrireQ(k)}.`), loi];
  if (/(equation|formula|relation|expres|constante|law|connect)/.test(s.pq)) return { competence: "variation", reponse: loi, etapes: et };
  const q = lire1(s.pq); if (q.size !== facteurs.length || q.has(y) || !facteurs.every((f) => q.has(f.v))) return null;
  const v = k.mul(fac(q));
  return { competence: "variation", reponse: `${y} = ${ecrireQ(v)}`, etapes: [...et, `${y} = ${ecrireQ(v)}`] };
};
void fonctions; void deuxInconnues;

// ───────── unités et pourcentages ─────────

const UNITES: Record<string, [genre: string, k: number]> = {};
for (const [p, e] of [["k", 3], ["h", 2], ["da", 1], ["", 0], ["d", -1], ["c", -2], ["m", -3]] as const) { UNITES[`${p}m`] = ["L", e]; UNITES[`${p}g`] = ["M", e]; UNITES[`${p}l`] = ["V", e]; UNITES[`${p}m^2`] = ["S", 2 * e]; UNITES[`${p}m^3`] = ["V", 3 * e + 3]; }
Object.assign(UNITES, { t: ["M", 6], q: ["M", 5], ha: ["S", 4], a: ["S", 2], ca: ["S", 0] });
const convertir: Solveur = (s) => {
  if (!/(convert|exprim|compl|express|transform|recop|=)/.test(s.pq)) return null;
  const U = Object.keys(UNITES).sort((a, b) => b.length - a.length).map((x) => x.replace("^", "\\^")).join("|"), t = s.q.replace(/(\d)L\b/g, "$1 l").replace(/\b([cdhkm]?)L\b/g, "$1l").replace(/litres?/g, "l");
  const m = [...t.matchAll(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${U})(?![a-zA-Z^\\d])\\s*(?:en|to|into|in|=)\\s*(?:…|\\.{2,}|_+)?\\s*(${U})(?![a-zA-Z^\\d])`, "g"))];
  if (!m.length || m.length > 6) return null;
  const r = m.map((x) => { const a = UNITES[x[2]!]!, b = UNITES[x[3]!]!; if (a[0] !== b[0]) return null; const k = a[1] - b[1], v = nb(x[1]!).mul(Q.of(10).pow(k)); return { d: `${decQ(nb(x[1]!))} ${beau(x[2]!)}`, r: `${decQ(v)} ${beau(x[3]!)}`, k }; });
  if (r.some((x) => !x)) return null;
  return { competence: s.matiere === "MATH" ? "conversion" : "p-conversion", reponse: r.map((x) => `${x!.d} = ${x!.r}`).join(" ; "), etapes: r.map((x) => s.t(`${x!.d} : on ${x!.k >= 0 ? "multiplie" : "divise"} par ${beau(`10^${Math.abs(x!.k)}`)}, soit ${x!.r}.`, `${x!.d}: ${x!.k >= 0 ? "multiply" : "divide"} by ${beau(`10^${Math.abs(x!.k)}`)}, giving ${x!.r}.`)) };
};
const pourcentDe: Solveur = (s) => {
  const m = /^(?:calcul\w*|determin\w*|find|work out|evaluate|quels? (?:sont|est)|que vaut)?[^\d]{0,12}(\d+(?:[.,]\d+)?) ?% (?:de|des|du|d'|of) (\d+(?:[.,]\d+)?)([a-z ]{0,12})[.?]?$/.exec(s.pq.trim());
  if (!m) return null;
  const v = nb(m[1]!).mul(nb(m[2]!)).div(Q.of(100));
  return { competence: "pourcentage", reponse: `${decQ(v)}${/^(f|fcfa|francs?|kg|g|m|cm|km|l|litres?|eleves?|personnes?)$/.test(m[3]?.trim() ?? "") ? ` ${m[3]!.trim()}` : ""}`, etapes: [`${m[2]} × ${m[1]}/100 = ${decQ(v)}`] };
};
export const UNITES_S: readonly Solveur[] = [convertir];
export const DIVERS: readonly Solveur[] = [bayes, tirages, deSimple, stats, complexes, matriceS, bases, variation, convertir, pourcentDe];
