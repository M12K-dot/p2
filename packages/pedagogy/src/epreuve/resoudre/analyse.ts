/** Fonctions, suites, primitives, finance. */
import { type E, type F, type P, Q, type Real, beau, contient, decQ, decimalOu, deg, ecrire, ecrireF, ecrirePoly, ecrireQ, ecrireR, enP, estNul, factoriser, fraction, nombre, pDeriver, pEgal, pEn, pFois, pMoins, pProduit, racinesReelles, remplacer, valeur, valeurExacte, variables } from "../formel";
import { type Corrige, type Fonction1, type Solveur, type Sujet, expressionEnTete, fonctions, nb, polyDe } from "../extraire";
import { resoudreEquation, signePoly } from "./algebre";
import { exact } from "../../numbers";

/** Fonction dont parle la question ; à défaut, l'unique fonction de l'énoncé. */
export function cible(s: Sujet): Fonction1 | null {
  const f = new Map([...fonctions(s.e), ...fonctions(s.q)]);
  const cites = [...f].filter(([n]) => new RegExp(`(?<![A-Za-zÀ-ÿ'])${n}(?:'|(?![A-Za-zÀ-ÿ']))`).test(s.q) || new RegExp(`\\(?C_?\\(?${n}\\)?`).test(s.q));
  if (cites.length === 1) return cites[0]![1];
  if (cites.length) return null;
  return f.size === 1 ? [...f.values()][0]! : null;
}
const n = (x: number): E => ({ k: "n", v: Q.of(x) });
const estN = (e: E, x: number) => e.k === "n" && e.v.eq(Q.of(x));
function simplifier(e: E): E {
  if (e.k === "neg") { const a = simplifier(e.a); return estN(a, 0) ? a : a.k === "neg" ? a.a : { k: "neg", a }; }
  if (e.k === "f") return { ...e, a: simplifier(e.a) };
  if (e.k !== "b") return e;
  const a = simplifier(e.a), b = simplifier(e.b);
  if (a.k === "n" && b.k === "n" && !(e.op === "/" && b.v.isZero()) && !(e.op === "^" && !b.v.isInteger())) return { k: "n", v: e.op === "+" ? a.v.add(b.v) : e.op === "-" ? a.v.sub(b.v) : e.op === "*" ? a.v.mul(b.v) : e.op === "/" ? a.v.div(b.v) : a.v.pow(Number(b.v.n)) };
  switch (e.op) {
    case "+": if (estN(a, 0)) return b; if (estN(b, 0)) return a; if (b.k === "neg") return { k: "b", op: "-", a, b: b.a }; break;
    case "-": if (estN(b, 0)) return a; if (estN(a, 0)) return simplifier({ k: "neg", a: b }); if (b.k === "neg") return { k: "b", op: "+", a, b: b.a }; break;
    case "*": if (estN(a, 0) || estN(b, 0)) return n(0); if (estN(a, 1)) return b; if (estN(b, 1)) return a; if (a.k === "neg") return simplifier({ k: "neg", a: { k: "b", op: "*", a: a.a, b } }); if (b.k === "neg") return simplifier({ k: "neg", a: { k: "b", op: "*", a, b: b.a } });
      if (b.k === "n") return { k: "b", op: "*", a: b, b: a }; if (a.k === "n" && b.k === "b" && b.op === "*" && b.a.k === "n") return { k: "b", op: "*", a: { k: "n", v: a.v.mul(b.a.v) }, b: b.b }; if (b.k === "b" && b.op === "/" && estN(b.a, 1)) return { k: "b", op: "/", a, b: b.b }; break;
    case "/": if (estN(a, 0)) return n(0); if (estN(b, 1)) return a; if (a.k === "neg") return simplifier({ k: "neg", a: { k: "b", op: "/", a: a.a, b } }); break;
    case "^": if (estN(b, 1)) return a; if (estN(b, 0)) return n(1); break;
  }
  return { ...e, a, b };
}
/** Dérivée formelle ; null si une fonction n'est pas prise en charge. */
function deriver(e: E, v: string): E {
  const D = (x: E) => deriver(x, v), m = (a: E, b: E): E => ({ k: "b", op: "*", a, b });
  if (!variables(e).has(v)) return n(0);
  switch (e.k) {
    case "v": return n(1);
    case "neg": return { k: "neg", a: D(e.a) };
    case "f": {
      const u = e.a, du = D(u);
      if (e.n === "ln") return { k: "b", op: "/", a: du, b: u };
      if (e.n === "exp") return m(du, e);
      if (e.n === "√") return { k: "b", op: "/", a: du, b: m(n(2), e) };
      if (e.n === "cos") return { k: "neg", a: m(du, { k: "f", n: "sin", a: u }) };
      if (e.n === "sin") return m(du, { k: "f", n: "cos", a: u });
      throw new Error("dérivée hors de portée");
    }
    case "b": {
      const a = e.a, b = e.b;
      if (e.op === "+" || e.op === "-") return { k: "b", op: e.op, a: D(a), b: D(b) };
      if (e.op === "*") return { k: "b", op: "+", a: m(D(a), b), b: m(a, D(b)) };
      if (e.op === "/") return variables(b).has(v) ? { k: "b", op: "/", a: { k: "b", op: "-", a: m(D(a), b), b: m(a, D(b)) }, b: { k: "b", op: "^", a: b, b: n(2) } } : { k: "b", op: "/", a: D(a), b };
      if (a.k === "c" && a.n === "e") return m(D(b), e);
      if (b.k === "n") return m(m({ k: "n", v: b.v }, b.v.eq(Q.of(2)) ? a : { k: "b", op: "^", a, b: { k: "n", v: b.v.sub(Q.ONE) } }), D(a));
      throw new Error("dérivée hors de portée");
    }
    default: return n(0);
  }
}
type Derivee = { txt: string; f: F | null; e: E };
export function derivee(e: E, v: string): Derivee | null {
  const f = fraction(e, v);
  if (f) {
    if (deg(f.d) === 0) { const p = pDeriver(pFois(f.n, Q.ONE.div(f.d[0]!))); return { txt: ecrirePoly(p, v), f: { n: p, d: [Q.ONE] }, e: simplifier(deriver(e, v)) }; }
    const num = pMoins(pProduit(pDeriver(f.n), f.d), pProduit(f.n, pDeriver(f.d))), d = pProduit(f.d, f.d);
    const base = ecrirePoly(f.d, v);
    return { txt: `${enP(ecrirePoly(num, v))}/${base === v ? `${v}²` : /^[a-z]²$/.test(base) ? `${v}⁴` : `(${base})²`}`, f: { n: num, d }, e: simplifier(deriver(e, v)) };
  }
  try { const d = simplifier(deriver(e, v)); return { txt: ecrire(d), f: null, e: d }; } catch { return null; }
}

const deriveeS: Solveur = (s) => {
  if (/(combien de solutions|nombre de solutions|how many solutions)/.test(s.pq)) return null;
  if (!/(derivee?\b|deriver|[a-z]'\(|differentiate|dy\/dx|gradient function|fonction derivee)/.test(s.pq) || /(montrer|demontrer|verifier|justifier|show that|prove)/.test(s.pq) || /(equation differentielle|tangente|nombre derive)/.test(s.pq)) return null;
  let f = cible(s);
  if (!f) { const m = /(?:differentiate|deriver|derivee de|y\s*=)\s*(?:the function\s*|la fonction\s*)?(?:y\s*=\s*)?/i.exec(s.q); const x = m && expressionEnTete(s.q.slice(m.index + m[0].length), "x"); if (x && variables(x.e).size) f = { nom: "y", v: "x", e: x.e, src: x.src }; }
  if (!f) return null;
  const d = derivee(f.e, f.v);
  if (!d) return null;
  const nom = f.nom === "y" ? s.l === "en" ? "dy/dx" : "y'" : `${f.nom}'(${f.v})`, y = f.nom === "y" ? "y" : `${f.nom}(${f.v})`;
  const poly = d.f && deg(d.f.d) === 0;
  // f'(2) : on veut une valeur, pas une fonction.
  const en = new RegExp(`${f.nom}'\\(\\s*(-?\\s*\\d+(?:/\\d+)?)\\s*\\)`).exec(s.q);
  if (en) {
    const a = nb(en[1]!); if (!d.f || pEn(d.f.d, a).isZero()) return null;
    const y0 = ecrireQ(pEn(d.f.n, a).div(pEn(d.f.d, a))), A = ecrireQ(a);
    return { competence: poly ? "derivee-poly" : "derivee-composee", reponse: `${f.nom}'(${A}) = ${y0}`, etapes: [`${y} = ${ecrire(f.e)}`, `${nom} = ${d.txt}`, s.t(`On remplace ${f.v} par ${A} : ${f.nom}'(${A}) = ${y0}.`, `Substitute ${f.v} = ${A}: ${f.nom}'(${A}) = ${y0}.`)] };
  }
  const signe = /(\bsigne|variation|croissan|sens de|monoton)/.test(s.pq), etapes = [`${y} = ${ecrire(f.e)}`, poly ? s.t("La dérivée de xⁿ est n·xⁿ⁻¹, celle d'une constante est 0.", "The derivative of xⁿ is n·xⁿ⁻¹, that of a constant is 0.") : d.f ? s.t("C'est un quotient u/v : sa dérivée est (u'v − uv')/v².", "It is a quotient u/v: its derivative is (u'v − uv')/v².") : s.t("On dérive terme à terme, avec (ln u)' = u'/u, (eᵘ)' = u'eᵘ et (uv)' = u'v + uv'.", "Differentiate term by term, using (ln u)' = u'/u, (eᵘ)' = u'eᵘ and (uv)' = u'v + uv'."), `${nom} = ${d.txt}`];
  const v = signe && d.f ? variations(s, f, d.f) : null;
  return { competence: poly ? "derivee-poly" : "derivee-composee", reponse: `${nom} = ${d.txt}${v ? ` ; ${v.reponse}` : ""}`, etapes: [...etapes, ...(v?.etapes ?? [])], partiel: signe && !v ? true : /tableau|dresser|table/.test(s.pq) };
};
function variations(s: Sujet, f: Fonction1, d: F): { reponse: string; etapes: string[] } | null {
  const g = fraction(f.e, f.v), interdits = g && racinesReelles(g.d), rs = racinesReelles(d.n);
  if (!g || !interdits || !rs || estNul(d.n)) return null;
  // Domaine restreint par l'énoncé (« sur [0 ; 5] ») : on ne se prononce pas.
  if (/(definie?s?|defined|sur|on|for) [^.]*[\[\]]\s*-?[\d+∞]/.test(s.e) && !/]-∞ ?; ?\+∞\[/.test(s.e)) return null;
  const plus = signePoly(pProduit(d.n, d.d), ">", interdits), moins = signePoly(pProduit(d.n, d.d), "<", interdits);
  if (!plus || !moins) return null;
  const val = (x: Real) => { const a = x.kind === "exact" && x.q.isZero() ? x.p : null; return a ? ecrireQ(pEn(g.n, a).div(pEn(g.d, a))) : null; };
  const ext = rs.filter((x) => !interdits.some((y) => Math.abs(nombre(x) - nombre(y)) < 1e-12)).map((x) => { const y = val(x); return y ? `${f.nom}(${ecrireR(x)}) = ${y}` : ""; }).filter(Boolean);
  const sur = (x: string) => x.replace(/ ∪ /g, s.t(" et sur ", " and on "));
  const parts = [plus !== "∅" ? s.t(`croissante sur ${sur(plus)}`, `increasing on ${sur(plus)}`) : "", moins !== "∅" ? s.t(`décroissante sur ${sur(moins)}`, `decreasing on ${sur(moins)}`) : ""].filter(Boolean).join(s.t(" ; ", "; "));
  return { reponse: `${f.nom} ${s.t("est", "is")} ${parts}`, etapes: [rs.length ? s.t(`La dérivée s'annule pour ${f.v} = ${rs.map(ecrireR).join(" ; ")}.`, `The derivative is zero for ${f.v} = ${rs.map(ecrireR).join(", ")}.`) : s.t("La dérivée ne s'annule pas.", "The derivative is never zero."), s.t(`${f.nom} est ${parts}.`, `${f.nom} is ${parts}.`), ext.join(" ; ")] };
}
const variationsS: Solveur = (s) => {
  if (!/(sens de variation|variations? de|tableau de variation|signe de [a-z]'|extremum|maximum|minimum|turning point|stationary)/.test(s.pq) || /(suite|u_|benefice|cout|recette|aire|volume|montrer|demontrer|tableau statistique|altitude)/.test(s.pq)) return null;
  const f = cible(s), d = f && derivee(f.e, f.v), v = f && d?.f && variations(s, f, d.f);
  if (!f || !d || !v) return null;
  return { competence: "extremum", reponse: v.reponse, etapes: [`${f.nom}'(${f.v}) = ${d.txt}`, ...v.etapes], partiel: /tableau/.test(s.pq) };
};
const tangente: Solveur = (s) => {
  if (!/(tangente?\b|tangent|normal to)/.test(s.pq) || /(cercle|circle|cos|triangle|construire la|tan ?[(x])/.test(s.pq) || /(parallele|coefficient directeur (egal|est)|passant par l'origine|perpendicul)/.test(s.pq)) return null;
  const f = cible(s);
  const m = /(?:abscisse|x\s*=|x_0\s*=|where x\s*=)\s*(?:x_0\s*=\s*)?(-?\s*\d+(?:\s*\/\s*\d+)?)/.exec(s.pq) ?? /(?<![a-z])[a-z]\s*\(\s*(-?\d+)\s*[;,]/i.exec(s.q);
  if (!f || !m || /normal/.test(s.pq)) return null;
  const a = nb(m[1]!), g = fraction(f.e, f.v), d = derivee(f.e, f.v);
  if (!g || !d?.f || pEn(g.d, a).isZero()) return null;
  const y0 = pEn(g.n, a).div(pEn(g.d, a)), k = pEn(d.f.n, a).div(pEn(d.f.d, a)), p = [y0.sub(k.mul(a)), k];
  const A = ecrireQ(a);
  return { competence: "tangente", reponse: `y = ${ecrirePoly(p)}`, etapes: [s.t(`Équation : y = ${f.nom}'(a)(x − a) + ${f.nom}(a), avec a = ${A}.`, `Equation: y = ${f.nom}'(a)(x − a) + ${f.nom}(a), with a = ${A}.`), `${f.nom}(${A}) = ${ecrireQ(y0)}`, `${f.nom}'(${f.v}) = ${d.txt}, ${s.t("donc", "so")} ${f.nom}'(${A}) = ${ecrireQ(k)}`, `y = ${enP(ecrireQ(k))}(x ${a.sign() < 0 ? "+" : "−"} ${ecrireQ(a.sign() < 0 ? a.neg() : a)}) ${y0.sign() < 0 ? "−" : "+"} ${ecrireQ(y0.sign() < 0 ? y0.neg() : y0)}`, `y = ${ecrirePoly(p)}`] };
};
const limites: Solveur = (s) => {
  if (!/(limites?|\blim\b|limit)/.test(s.pq) || /(suite|u_|ne sont pas demand|montrer|asymptote.*montrer)/.test(s.pq)) return null;
  const f = cible(s);
  const g = f && fraction(f.e, f.v);
  if (!f || !g || deg(g.n) < 0) return null;
  const apres = s.q.slice(Math.max(0, s.q.search(/limit|lim/i)));
  const ou = new Set<string>();
  for (const m of apres.matchAll(/([+-])?\s*∞|(?:\ben\b|quand x tend vers|vers|as x (?:→|tends to)|→|\bet\b|and|at|;|,)\s*(-?\s*\d+(?:\s*\/\s*\d+)?)(?![\w.)]*\s*(?:pt|point))/g)) ou.add(m[0].includes("∞") ? `${m[1] ?? "+"}∞` : m[2]!.replace(/\s/g, ""));
  if (/bornes/.test(s.pq)) { const r = racinesReelles(g.d); if (!r || (/\[\s*\d|\]\s*\d/.test(s.e) && !/∞/.test(s.e))) return null; ou.add("-∞"); ou.add("+∞"); for (const x of r) { if (x.kind === "exact" && x.q.isZero()) ou.add(x.p.toString()); else return null; } }
  if (!ou.size) return null;
  const etapes = [`${f.nom}(${f.v}) = ${ecrire(f.e)}`], rep: string[] = [];
  const lead = (p: P) => p[deg(p)]!, dn = deg(g.n), dd = deg(g.d), c = lead(g.n).div(lead(g.d));
  for (const o of ou) {
    if (o.endsWith("∞")) {
      const k = dn - dd, moins = o[0] === "-", nom = o.replace("-", "−");
      const v = k < 0 ? "0" : k === 0 ? ecrireQ(c) : (c.sign() > 0) !== (moins && k % 2 !== 0) ? "+∞" : "−∞";
      const tete = dd === 0 ? ecrirePoly([...Array.from({ length: dn }, () => Q.ZERO), c], f.v) : `${ecrirePoly([...Array.from({ length: dn }, () => Q.ZERO), lead(g.n)], f.v)}/${enP(ecrirePoly([...Array.from({ length: dd }, () => Q.ZERO), lead(g.d)], f.v))}`;
      etapes.push(s.t(`En ${nom}, ${f.nom} a la même limite que ses termes de plus haut degré : ${tete}, donc ${v}.`, `At ${nom}, ${f.nom} behaves like its leading terms: ${tete}, so the limit is ${v}.`));
      rep.push(s.t(`${v} en ${nom}`, `${v} at ${nom}`));
    } else {
      const a = nb(o), d0 = pEn(g.d, a), A = ecrireQ(a);
      if (!d0.isZero()) { const v = ecrireQ(pEn(g.n, a).div(d0)); etapes.push(s.t(`En ${A}, on remplace : ${v}.`, `At ${A}, substitute: ${v}.`)); rep.push(s.t(`${v} en ${A}`, `${v} at ${A}`)); continue; }
      const h = (x: number) => (valeur(f.e, { [f.v]: x }) > 0 ? "+∞" : "−∞"), G = h(a.toNumber() - 1e-7), D = h(a.toNumber() + 1e-7);
      etapes.push(s.t(`En ${A}, le numérateur tend vers ${ecrireQ(pEn(g.n, a))} et le dénominateur vers 0 : la limite est infinie, son signe dépend du côté.`, `At ${A}, the numerator tends to ${ecrireQ(pEn(g.n, a))} and the denominator to 0: the limit is infinite and its sign depends on the side.`));
      rep.push(s.t(`${G} à gauche de ${A}, ${D} à droite`, `${G} to the left of ${A}, ${D} to the right`));
    }
  }
  return { competence: "limites", reponse: rep.join(" ; "), etapes, partiel: /asymptote|dedui/.test(s.pq) };
};
const parite: Solveur = (s) => {
  if (!/(parite|paire|impaire|(even|odd) function|even or odd|even, odd)/.test(s.pq)) return null;
  const f = cible(s), g = f && fraction(f.e, f.v);
  if (!f || !g) return null;
  const op = (p: P) => p.map((c, i) => (i % 2 ? c.neg() : c)), A = pProduit(op(g.n), g.d), B = pProduit(g.n, op(g.d));
  const pair = pEgal(A, B), imp = pEgal(A, pFois(B, Q.of(-1)));
  const rep = pair ? s.t("paire", "even") : imp ? s.t("impaire", "odd") : s.t("ni paire ni impaire", "neither even nor odd");
  return { competence: "parite", reponse: `${f.nom} ${s.t("est", "is")} ${rep}`, etapes: [`${f.nom}(−${f.v}) = ${ecrire(remplacer(f.e, f.v, { k: "neg", a: { k: "v", n: f.v } }))}`, pair ? `${f.nom}(−${f.v}) = ${f.nom}(${f.v})` : imp ? `${f.nom}(−${f.v}) = −${f.nom}(${f.v})` : s.t(`${f.nom}(−${f.v}) n'est égal ni à ${f.nom}(${f.v}) ni à −${f.nom}(${f.v}).`, `${f.nom}(−${f.v}) equals neither ${f.nom}(${f.v}) nor −${f.nom}(${f.v}).`), s.t(`Le domaine est symétrique par rapport à 0 : ${f.nom} est ${rep}.`, `The domain is symmetric about 0: ${f.nom} is ${rep}.`)] };
};
const antecedents: Solveur = (s) => {
  const m = /(?:antecedents?|pre-?images?)\s*(?:eventuels? )?(?:de|du (?:nombre|reel)|of)\s*(-?\d+(?:[.,/]\d+)?)/.exec(s.pq);
  const f = m && cible(s);
  if (!m || !f) return null;
  const k = nb(m[1]!), c = resoudreEquation(s, { g: f.e, d: k.sign() < 0 ? { k: "neg", a: { k: "n", v: k.neg() } } : { k: "n", v: k }, signe: "=", v: f.v, src: `${f.src} = ${m[1]}` });
  return c && { ...c, competence: "affine-image", reponse: c.reponse.startsWith("S = ∅") ? s.t("aucun antécédent", "none") : c.reponse, etapes: [s.t(`On résout ${f.nom}(${f.v}) = ${ecrireQ(k)} :`, `Solve ${f.nom}(${f.v}) = ${ecrireQ(k)}:`), ...c.etapes] };
};

// ───────── primitives et intégrales ─────────

function primitivePoly(p: P): P { return [Q.ZERO, ...p.map((c, i) => c.div(Q.of(i + 1)))]; }
const integrales: Solveur = (s) => {
  const m = /∫\s*_?\s*[({]?\s*(-?\s*\d+(?:\/\d+)?)\s*[)}]?\s*(?:\^|à|to)\s*[({]?\s*(-?\s*\d+(?:\/\d+)?)\s*[)}]?\s*(.+?)\s*d\s*([xt])(?![a-z])/.exec(s.q);
  if (m) {
    const x = expressionEnTete(m[3]!, m[4]!), p = x && polyDe(x.e, m[4]!);
    if (!x || !p || x.src.length < m[3]!.trim().length) return null;
    const a = nb(m[1]!), b = nb(m[2]!), G = primitivePoly(p), v = pEn(G, b).sub(pEn(G, a)), T = ecrirePoly(G, m[4]!);
    return { competence: "integrale", reponse: ecrireQ(v), etapes: [s.t(`Une primitive de ${ecrirePoly(p, m[4]!)} est F(${m[4]}) = ${T}.`, `An antiderivative of ${ecrirePoly(p, m[4]!)} is F(${m[4]}) = ${T}.`), `F(${ecrireQ(b)}) − F(${ecrireQ(a)}) = ${enP(ecrireQ(pEn(G, b)))} − ${enP(ecrireQ(pEn(G, a)))} = ${ecrireQ(v)}`] };
  }
  if (!/(determin|donner|calcul|trouv|find|quelle est|en deduire|preciser)[^.]*(primitive|antiderivative|indefinite integral)/.test(s.pq) || /(distance|aire|volume)/.test(s.pq) || /(montrer|verifier|show)/.test(s.pq)) return null;
  const f = cible(s), p = f && polyDe(f.e, f.v);
  if (!f || !p) return null;
  const G = primitivePoly(p), c = /(?:prend la valeur|vaut|s'annule|valeur)\s*(-?\d+)?\s*(?:en|pour (?:x ?= ?)?)\s*(-?\d+)/.exec(s.pq) ?? /[fg]\((-?\d+)\) ?= ?(-?\d+)/.exec(s.pq);
  let k: Q | null = null;
  if (c) { const app = /^[fg]\(/.test(c[0]), x0 = Q.of(Number(app ? c[1] : c[2])), y0 = Q.of(Number(app ? c[2] : c[1] ?? 0)); k = y0.sub(pEn(G, x0)); }
  const r = k ? ecrirePoly([k, ...G.slice(1)], f.v) : `${ecrirePoly(G, f.v)} + k`;
  return { competence: "primitive", reponse: `F(${f.v}) = ${r}`, etapes: [s.t("Une primitive de xⁿ est xⁿ⁺¹/(n + 1).", "An antiderivative of xⁿ is xⁿ⁺¹/(n + 1)."), `F(${f.v}) = ${ecrirePoly(G, f.v)} + k`, k ? s.t(`La condition donne k = ${ecrireQ(k)}.`, `The condition gives k = ${ecrireQ(k)}.`) : s.t("k est une constante réelle quelconque.", "k is any real constant.")] };
};

// ───────── suites ─────────

type Suite = { genre: "arith" | "geo"; u: string; i: number; u0: Q; r: Q };
const NOMBRE = String.raw`(-?\s*\d+(?:[.,]\d+)?(?:\s*/\s*\d+)?)`;
function suite(s: Sujet): Suite | null {
  const t = `${s.e}\n${s.q}`.replace(/_[{(]([^)}]*)[)}]/g, "_$1");
  const p = new RegExp(String.raw`(?<![A-Za-z])([uvwab])_([01])\s*=\s*${NOMBRE}(?![\d/])`).exec(t);
  const u = p?.[1] ?? /\(?([uvw])_n\)?/.exec(t)?.[1];
  if (!u) return null;
  const pr = new RegExp(String.raw`premier terme\s*(?:est|vaut|=|:|[uvw]_([01])\s*=)?\s*${NOMBRE}`).exec(plat2(t));
  const i = p ? Number(p[2]) : pr ? Number(pr[1] ?? 0) : null, u0 = p ? nb(p[3]!) : pr ? nb(pr[2]!) : null;
  if (i === null || !u0 || (pr && !p && pr[1] === undefined)) return null;
  const rec = new RegExp(String.raw`${u}_n\s*\+\s*1\s*=\s*([^\n;]*)`).exec(t);
  const rai = new RegExp(String.raw`raison\s*(?:[qr]\s*=|=|:|est)?\s*${NOMBRE}`).exec(plat2(t)) ?? /common (?:ratio|difference)\s*(?:of|is|=)?\s*(-?\d+(?:[.,]\d+)?(?:\/\d+)?)/.exec(plat2(t));
  const pt = plat2(t);
  if (rai) { const g = /geometrique|geometric|common ratio/.test(pt), a = /arithmeti|common difference/.test(pt); if (g === a) return null; return { genre: g ? "geo" : "arith", u, i, u0, r: nb(rai[1]!) }; }
  if (rec) {
    let m: RegExpExecArray | null;
    const d = rec[1]!.trim();
    if ((m = new RegExp(String.raw`^${u}_n\s*([+-])\s*(\d+(?:[.,]\d+)?(?:\s*/\s*\d+)?)\s*(?:$|[.,;]|\s[a-zA-Zàp(])`).exec(d))) return { genre: "arith", u, i, u0, r: m[1] === "-" ? nb(m[2]!).neg() : nb(m[2]!) };
    if ((m = new RegExp(String.raw`^\(?${NOMBRE}\)?\s*×?\s*${u}_n\s*(?:$|[.,;]|\s[a-zA-Zàp(])`).exec(d))) return { genre: "geo", u, i, u0, r: nb(m[1]!) };
    if ((m = new RegExp(String.raw`^${u}_n\s*/\s*(\d+)\s*(?:$|[.,;])`).exec(d))) return { genre: "geo", u, i, u0, r: Q.ONE.div(nb(m[1]!)) };
  }
  return null;
}
const plat2 = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const suites: Solveur = (s) => {
  if (!/(terme|expri|en fonction de n|calcul|determin|somme|sum|find|term|[uvw]_|s_|raison|montrer)/.test(s.pq) || /(montrer|limite|converge|demontrer|sens de variation|show|prove|justifi)/.test(s.pq)) return null;
  const S = suite(s);
  if (!S) return null;
  const { u, i, u0, r, genre } = S, ar = genre === "arith", q = s.q.replace(/_[{(]([^)}]*)[)}]/g, "_$1");
  const terme = (k: number) => (ar ? u0.add(r.mul(Q.of(k - i))) : u0.mul(r.pow(k - i)));
  const exp = i === 0 ? "n" : "(n − 1)";
  const gen = ar ? `${u}_n = ${ecrireQ(u0)} ${r.sign() < 0 ? "−" : "+"} ${ecrireQ(r.sign() < 0 ? r.neg() : r)}${exp}` : `${u}_n = ${enP(ecrireQ(u0))} × ${r.isInteger() && r.sign() > 0 ? ecrireQ(r) : `(${ecrireQ(r)})`}^${exp}`;
  const intro = s.t(`La suite est ${ar ? "arithmétique" : "géométrique"}, de premier terme ${u}_${i} = ${ecrireQ(u0)} et de raison ${ecrireQ(r)}.`, `The sequence is ${ar ? "arithmetic" : "geometric"}, first term ${u}_${i} = ${ecrireQ(u0)}, common ${ar ? "difference" : "ratio"} ${ecrireQ(r)}.`);
  const som = /(?:somme|sum|\bs(?:_\d+|_n)?\s*=)/.test(s.pq);
  if (som) {
    const m = new RegExp(String.raw`${u}_${i}\s*\+.*\+\s*${u}_(\d+)`).exec(q), pr = /(?:somme des|sum of the first)\s*(\d+)\s*(?:premiers )?t/.exec(s.pq);
    const nb1 = m ? Number(m[1]) - i + 1 : pr ? Number(pr[1]) : null;
    if (!nb1 || nb1 > 200 || (!ar && nb1 > 40) || r.eq(Q.ONE)) return null;
    const der = terme(i + nb1 - 1), v = ar ? u0.add(der).mul(Q.of(nb1)).div(Q.of(2)) : u0.mul(Q.ONE.sub(r.pow(nb1))).div(Q.ONE.sub(r));
    return { competence: "suite-somme", reponse: `S = ${ecrireQ(v)}`, etapes: [intro, s.t(`Il y a ${nb1} termes.`, `There are ${nb1} terms.`), ar ? `S = ${nb1} × (${ecrireQ(u0)} + ${enP(ecrireQ(der))})/2 = ${ecrireQ(v)}` : beau(`S = ${enP(ecrireQ(u0))} × (1 − ${enP(ecrireQ(r))}^${nb1})/(1 − ${enP(ecrireQ(r))}) = ${ecrireQ(v)}`)] };
  }
  const ks = [...new Set([...q.matchAll(new RegExp(`(?<![A-Za-z])${u}_(\\d+)(?!\\d|\\s*=\\s*[-\\d])`, "g"))].map((m) => Number(m[1])))].filter((k) => k !== i && k <= (ar ? 10000 : 30));
  const rang = /(\d+)(?:e|eme|ieme|th|nd|rd|st) (?:term|terme)/.exec(s.pq); if (rang) ks.push(Number(rang[1]) - 1 + i);
  const general = /(en fonction de n|terme general|nth term|in terms of n)/.test(s.pq);
  if (!ks.length && !general) return null;
  const v = ks.slice(0, 6).map((k) => `${u}_${k} = ${ecrireQ(terme(k))}`);
  return { competence: "suite-terme", reponse: [...(general ? [gen] : []), ...v].join(" ; "), etapes: [intro, gen, ...v] };
};

// ───────── finance et évolutions ─────────

const mt = (x: Q) => decQ(new Q(BigInt(Math.round(x.toNumber() * 100)), 100n));
const nombreF = String.raw`(\d{3,}(?:[.,]\d+)?) ?(?:f\b|fcfa|frs|francs?|xaf|cfa)`;
const interets: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`;
  const compose = /(interets? composes?|compound interest|capitalis)/.test(t), simple = /(interets? simples?|simple interest)/.test(t);
  if (compose === simple || !/(somme|capital|interet|montant|valeur acquise|disposera|amount|interest|combien)/.test(s.pq)) return null;
  const phr = t.split(/(?<=[.?!])\s|\n/).filter((x) => /(plac|epargn|depos|empr|capital|invest|deposit|borrow|livret|compte|microfinance|interet|interest)/.test(x)).join(" ");
  const cs = [...phr.matchAll(new RegExp(nombreF, "g"))].map((m) => m[1]!), taux = [...phr.matchAll(/(\d+(?:[.,]\d+)?) ?%/g)].map((m) => m[1]!), an = /(?:pendant|durant|au bout de|apres|for|after|in) (\d+) (?:ans?|annees?|years?)/.exec(s.pq) ?? /(?:pendant|durant|au bout de|apres|for|after) (\d+) (?:ans?|annees?|years?)/.exec(phr);
  const mois = /(?:pendant|durant|au bout de|apres|for|after) (\d+) (?:mois|months)/.exec(`${s.pq} ${phr}`);
  if (new Set(cs).size !== 1 || new Set(taux).size !== 1 || (!an && !(simple && mois)) || /(quel taux|a quel|ago|now holds|il y a|initialement|placer aujourd|combien (?:faut-il |doit-\w+ )?(?:placer|deposer)|was (put|invested)|combien (de temps|d'annees)|rate|how long|minimum|depasse|double)/.test(s.pq)) return null;
  const C = nb(cs[0]!), r = nb(taux[0]!).div(Q.of(100)), N = an ? Number(an[1]) : 0;
  if (compose) {
    const k = Q.ONE.add(r), v = C.mul(k.pow(N)), I = v.sub(C), int = /(interets? (produits?|gagnes?|obtenus?|acquis)|quel (est|sera) l'interet|calculate the (compound )?interest|find the (compound )?interest|how much interest|total interest|interest (earned|received|gained|will))/.test(s.pq);
    return { competence: "interets", reponse: `${mt(int ? I : v)} F`, etapes: [s.t(`Chaque année, le capital est multiplié par 1 + ${decQ(r)} = ${decQ(k)}.`, `Each year the capital is multiplied by 1 + ${decQ(r)} = ${decQ(k)}.`), beau(`C_n = C_0 × ${decQ(k)}^n`), beau(`${decQ(C)} × ${decQ(k)}^${N} = ${mt(v)} F`), int ? s.t(`Intérêts : ${mt(v)} − ${decQ(C)} = ${mt(I)} F`, `Interest: ${mt(v)} − ${decQ(C)} = ${mt(I)} F`) : ""] };
  }
  const T = an ? Q.of(N) : Q.of(Number(mois![1])).div(Q.of(12)), I = C.mul(r).mul(T), tot = /(somme (totale|dont)|disposera|valeur acquise|capital (final|obtenu)|total amount|final value|valeur finale|montant total)/.test(s.pq);
  return { competence: "interets", reponse: `${mt(tot ? C.add(I) : I)} F`, etapes: [s.t("Intérêt simple : I = C × t × n.", "Simple interest: I = P × R × T / 100."), `I = ${decQ(C)} × ${decQ(r)} × ${ecrireQ(T)} = ${mt(I)} F`, tot ? `${decQ(C)} + ${mt(I)} = ${mt(C.add(I))} F` : ""] };
};
const evolution: Solveur = (s) => {
  if (!/(taux (d'evolution )?(global|unique|equivalent)|evolution globale|pourcentage global|taux d'evolution (global|total)|overall percentage)/.test(s.pq)) return null;
  const t = `${s.pe.split("\n").pop() ?? ""} ${s.pq}`, ms = [...t.matchAll(/(hausse|augment\w*|baiss\w*|dimin\w*|reduction|remise|increase\w*|decrease\w*|rise\w*|fall\w*|discount)[^%\d]{0,30}?(\d+(?:[.,]\d+)?) ?%/g)];
  if (ms.length < 2 || ms.length > 3) return null;
  const ks = ms.map((m) => { const x = nb(m[2]!).div(Q.of(100)); return /^(hausse|augm|incr|rise)/.test(m[1]!) ? Q.ONE.add(x) : Q.ONE.sub(x); }), K = ks.reduce((a, b) => a.mul(b)), T = K.sub(Q.ONE).mul(Q.of(100));
  return { competence: "evolutions", reponse: `${T.sign() > 0 ? "+" : ""}${decQ(T)} %`, etapes: [s.t("On multiplie les coefficients, on n'ajoute jamais les pourcentages.", "Multiply the factors, never add the percentages."), `${ks.map(decQ).join(" × ")} = ${decQ(K)}`, `${decQ(K)} − 1 = ${decQ(K.sub(Q.ONE))}, ${s.t("soit", "that is")} ${T.sign() > 0 ? "+" : ""}${decQ(T)} %`] };
};
/** « 1 200 en janvier, puis 150 de plus chaque mois » : total de janvier à décembre. */
const suiteConcrete: Solveur = (s) => {
  if (!/(en tout|au total|total)/.test(s.pq)) return null;
  const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
  const a = /augment\w* de (\d+)(?! ?%)[^.%]{0,30}(?:chaque|par|tous les) (mois|an|annee|jour|semaine)/.exec(s.pe), m = /de (\w+) a (\w+)/.exec(s.pq);
  if (!a || !m || !MOIS.includes(m[1]!) || !MOIS.includes(m[2]!)) return null;
  const debut = new RegExp(`en ${m[1]}[^.\\d]{0,40}(\\d+)`).exec(s.pe), N = MOIS.indexOf(m[2]!) - MOIS.indexOf(m[1]!) + 1;
  if (!debut || N < 2) return null;
  const u = Q.of(Number(debut[1])), r = Q.of(Number(a[1])), der = u.add(r.mul(Q.of(N - 1))), v = u.add(der).mul(Q.of(N)).div(Q.of(2));
  return { competence: "suite-somme", reponse: decQ(v), etapes: [s.t(`Chaque mois ajoute ${decQ(r)} : c'est une suite arithmétique de premier terme ${decQ(u)} et de raison ${decQ(r)}.`, ""), s.t(`Il y a ${N} mois. Le dernier vaut ${decQ(u)} + ${N - 1} × ${decQ(r)} = ${decQ(der)}.`, ""), `S = ${N} × (${decQ(u)} + ${decQ(der)})/2 = ${decQ(v)}`] };
};
export const ANALYSE: readonly Solveur[] = [tangente, limites, parite, antecedents, integrales, deriveeS, variationsS, suites, interets, evolution, suiteConcrete];
