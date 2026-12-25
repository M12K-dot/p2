/** Types de questions courants du premier cycle : échelles, volumes, remises, Thalès, tableaux, mises en équation simples. */
import { Q, beau, decQ, ecrireQ, estDecimal, pgcd, ppcm } from "../formel";
import { type Corrige, type Solveur, type Sujet, cote, lireNombres, longueurs, nb } from "../extraire";
import type { Competence } from "../lexique";
import { exact, sqrt } from "../../numbers";
import { ecrireR } from "../formel";

export const R = (competence: Competence, reponse: string, etapes: string[], partiel = false): Corrige => ({ competence, reponse, etapes, partiel });
export const tout = (s: Sujet) => `${s.pe}\n${s.pq}`;
export const brut = (s: Sujet) => `${s.e}\n${s.q}`;
/** Décimal exact, sinon fraction, sinon arrondi au centième. */
export const f = (q: Q): string => (estDecimal(q) ? decQ(q) : q.d < 1000n ? ecrireQ(q) : (Math.round(q.toNumber() * 100) / 100).toLocaleString("fr-FR", { useGrouping: false }));
export const ar = (x: number, d = 2): string => { const r = Math.round(x * 10 ** d) / 10 ** d; return r.toLocaleString("fr-FR", { maximumFractionDigits: d }).replace(/\u202f|\u00a0/g, " ").replace("-", "−"); };
const NBR = String.raw`(\d{1,3}(?: \d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)`;
export const lit = (x: string) => nb(x.replace(/ (?=\d{3})/g, ""));

type Lon = { v: Q; u: string; avant: string; apres: string; q: boolean };
const EN_M: Record<string, Q> = { mm: new Q(1n, 1000n), cm: new Q(1n, 100n), dm: new Q(1n, 10n), m: Q.ONE, dam: Q.of(10), hm: Q.of(100), km: Q.of(1000) };
/** Longueurs de l'énoncé avec leurs mots voisins. */
export function lons(s: Sujet): Lon[] {
  const o: Lon[] = [];
  for (const [t, q] of [[s.pe, false], [s.pq, true]] as const) for (const m of t.matchAll(new RegExp(`${NBR} ?(mm|cm|dm|dam|hm|km|m|metres?|centimetres?|kilometres?|metres|centimeters?|meters?)(?![\\^a-z0-9/²³])`, "g")))
    o.push({ v: lit(m[1]!), u: ({ metre: "m", metres: "m", meter: "m", meters: "m", centimetre: "cm", centimetres: "cm", centimeter: "cm", centimeters: "cm", kilometre: "km", kilometres: "km" } as Record<string, string>)[m[2]!] ?? m[2]!, avant: t.slice(Math.max(0, m.index - 45), m.index), apres: t.slice(m.index + m[0].length, m.index + m[0].length + 30), q });
  return o;
}
/** Une longueur désignée par un mot placé juste avant ou juste après ; une seule valeur possible. */
export function lon(l: readonly Lon[], mots: string, apres = mots): Lon | null {
  const A = new RegExp(`(?:${mots})[^\\d;.,]{0,26}$`), B = new RegExp(`^ ?(?:de |d'|in |of )?(?:sa |son |the )?(?:${apres})`);
  // « 3 m de long, 2 m de large et 1,5 m de haut » : le mot collé après la mesure est le plus sûr.
  for (const c of [l.filter((x) => x.q), l]) { const r = c.filter((x) => B.test(x.apres)); if (r.length && new Set(r.map((x) => `${x.v}${x.u}`)).size === 1) return r[0]!; }
  for (const c of [l.filter((x) => x.q), l]) { const r = c.filter((x) => A.test(x.avant) || B.test(x.apres)); if (r.length && new Set(r.map((x) => `${x.v}${x.u}`)).size === 1) return r[0]!; }
  return null;
}
const pii = (s: Sujet): { v: Q | null; t: string } => { const t = tout(s); return /22 ?\/ ?7/.test(t) ? { v: new Q(22n, 7n), t: "22/7" } : /3[.,]142/.test(t) ? { v: nb("3.142"), t: "3,142" } : /(π|pi) ?(?:=|≈|par|pour)? ?3[.,]14|3[.,]14 (?:pour|comme|for)/.test(t) ? { v: nb("3.14"), t: "3,14" } : /(π|pi) ?(?:=|≈) ?3(?![.,\d])/.test(t) ? { v: Q.of(3), t: "3" } : { v: null, t: "π" }; };
/** k × π, exact ou avec la valeur de π donnée par l'épreuve. */
function avecPi(s: Sujet, k: Q, u: string): { rep: string; calc: string } {
  const p = pii(s); if (p.v) { const v = k.mul(p.v); return { rep: `${estDecimal(v) ? decQ(v) : ar(v.toNumber())} ${u}`, calc: `${f(k)} × ${p.t} ${estDecimal(v) || v.isInteger() ? "=" : "≈"} ${estDecimal(v) ? decQ(v) : ar(v.toNumber())} ${u}` }; }
  return { rep: `${k.eq(Q.ONE) ? "" : f(k)}π ≈ ${ar(k.toNumber() * Math.PI)} ${u}`, calc: `${k.eq(Q.ONE) ? "" : f(k)}π ≈ ${ar(k.toNumber() * Math.PI)} ${u}` };
}

const comparer: Solveur = (s) => {
  if (!(s.l === "en" ? /(compar|\border\b|arrange|greater|larger)/ : /(compar|\brange|ordonn|ordre (dé|de|)croissant|ordre croissant|plus grande)/).test(s.pq) || /(horizontal|portee)/.test(s.pq)) return null;
  const fr = [...s.q.matchAll(/(?<![\d/.,])(-?\s*\d+)\s*\/\s*(\d+)(?![\d/])/g)].map((m) => ({ n: BigInt(m[1]!.replace(/\s/g, "")), d: BigInt(m[2]!) }));
  if (fr.length < 2 || fr.length > 6 || fr.some((x) => !x.d) || /[+×÷]/.test(s.q)) return null;
  const D = fr.reduce((a, x) => ppcm(a, x.d), 1n), w = (x: { n: bigint; d: bigint }) => `${x.n}/${x.d}`.replace("-", "−"), desc = /(decroissant|descending)/.test(s.pq);
  const o = [...fr].sort((a, b) => Number(a.n * (D / a.d) - b.n * (D / b.d)) * (desc ? -1 : 1)), et = [s.t(`Dénominateur commun : ${D}.`, `Common denominator: ${D}.`), ...fr.map((x) => `${w(x)} = ${x.n * (D / x.d)}/${D}`.replace(/ -/g, " −"))];
  if (fr.length === 2 && !desc) { const [a, b] = fr as [typeof fr[0], typeof fr[0]], c = a.n * b.d - b.n * a.d; return R("fraction-ranger", `${w(a)} ${c > 0n ? ">" : c < 0n ? "<" : "="} ${w(b)}`, et); }
  return R("fraction-ranger", o.map(w).join(desc ? " > " : " < "), et);
};
/** 1/25 000 : distance réelle, distance sur le plan, ou échelle. */
const echelle: Solveur = (s) => {
  const t = tout(s); if (!/(echelle|scale)/.test(t)) return null;
  const m = /1 ?(?:\/|:|pour) ?(\d{1,3}(?: \d{3})+|\d+)/.exec(t), l = lons(s), reel = /(reel|en realite|terrain|actual|real|vol d'oiseau)/, plan = /(plan|carte|dessin|map|drawing|maquette|represent)/;
  if (!m) {
    if (!/(quelle est l'echelle|calcul\w* l'echelle|determin\w* l'echelle|find the scale|trouv\w* l'echelle)/.test(s.pq) || l.length !== 2) return null;
    const [a, b] = [...l].sort((x, y) => x.v.mul(EN_M[x.u]!).cmp(y.v.mul(EN_M[y.u]!))) as [Lon, Lon], k = b.v.mul(EN_M[b.u]!).div(a.v.mul(EN_M[a.u]!)); if (!k.isInteger()) return null;
    return R("proportion", `1/${decQ(k)}`, [s.t("Échelle = distance sur le plan ÷ distance réelle, dans la même unité.", "Scale = map distance ÷ real distance, in the same unit."), `${f(a.v)} ${a.u} ÷ ${f(b.v)} ${b.u} = 1/${decQ(k)}`]);
  }
  const K = lit(m[1]!); if (K.cmp(Q.ONE) <= 0) return null;
  const versReel = /(distance|longueur|largeur|dimension|hauteur|length|width|distance)[^.?]*(reel|en realite|terrain|real|actual|true)|(reelle?s?|en realite|en vrai|how many (km|kilomet|metres))/.test(s.pq), versPlan = !versReel && /(sur le plan|sur la carte|sur le dessin|sur la feuille|representee?|on the (map|plan|drawing)|du dessin)/.test(s.pq);
  if (!versReel && !versPlan) return null;
  // La longueur connue : celle de l'autre côté, de préférence celle de l'objet nommé dans la question.
  const obj = (s.pq.match(/[a-z-]{6,}/g) ?? []).filter((x) => !/(quelle|longueur|largeur|distance|dessin|calcul|determin|hauteur|echelle|feuille|reelle|represent)/.test(x)), l2 = l.filter((x) => obj.some((o) => t.split(/(?<=[.;])\s/).some((p) => p.includes(o) && p.includes(x.avant.slice(-20)))));
  const c = (l2.length && versPlan ? l2 : l).filter((x) => (versPlan ? !/(feuille|a4|sheet)/.test(`${x.avant}${x.apres}`) : /^(mm|cm|dm)$/.test(x.u))), cq = c.filter((x) => x.q), z = cq.length === 1 ? cq : c; if (new Set(z.map((x) => `${x.v}${x.u}`)).size !== 1) return null;
  void reel; void plan;
  const a = z[0]!, M = a.v.mul(EN_M[a.u]!), v = versReel ? M.mul(K) : M.div(K), ask = /en (km|cm|mm|m|dm)\b|in (km|cm|mm|m)\b/.exec(s.pq), u = ask?.[1] ?? ask?.[2] ?? (versPlan ? "cm" : v.cmp(Q.of(1000)) >= 0 ? "km" : "m");
  const w = v.div(EN_M[u]!), x = `${f(a.v)} ${a.u}`;
  return R(s.matiere === "PCT" ? "z-echelle" : "proportion", `${f(w)} ${u}`, [versReel ? s.t(`1 cm sur le plan représente ${decQ(K)} cm en réalité.`, `1 cm on the map is ${decQ(K)} cm in reality.`) : s.t(`Sur le plan, tout est divisé par ${decQ(K)}.`, `On the plan everything is divided by ${decQ(K)}.`), `${x} ${versReel ? "×" : "÷"} ${decQ(K)} = ${f(versReel ? a.v.mul(K) : a.v.div(K))} ${a.u} = ${f(w)} ${u}`]);
};

const CAP = /(litres?|liters?|\ben l\b|combien de l\b|contenance|capacity)/;
/** Aires et volumes des solides et des figures usuels, quand toutes les dimensions sont données. */
const mesures: Solveur = (s) => {
  if (/ensemble des? points?/.test(tout(s)) && !/(\baire\b|\barea\b)/.test(s.pq)) return null; // la clôture suit un ensemble de points, pas la figure
  const t = tout(s), l0 = lons(s), sol = t.split(/(?<=[.;?!])\s+|\n/).filter((x) => /(pyramid|\bcone\b|cylind)/.test(x)), l1 = sol.length === 1 && !l0.some((x) => x.q) ? lons({ ...s, pe: sol[0]!, pq: "" }) : [], l = l1.length >= 2 ? l1 : l0, vol = /(volume|litres?|liters?|contenance|capacity|contenir|cylindree)/.test(s.pq), aire = /(\baire\b|superficie|\barea\b|surface)/.test(s.pq), per = /(longueur (?:d'un|du|de ce) cercle|perimetre|perimeter|circonference|circumference|longueur du cercle|cloture|grillage|fence|tour du)/.test(s.pq);
  if (/k ?π/.test(s.pq) || [vol, aire, per].filter(Boolean).length !== 1 || !l.length || /(rapport|ratio|petite?|reduction|restant|reste|remaining|total cost|cout|prix|montant|hachur|shaded|en fonction de|in terms of|sur le plan|variable|∫|courbe|domaine|deduire l'aire du triangle)/.test(s.pq) || /(coupe|section|parallele a la base|hachure|shaded)/.test(s.pq)) return null;
  const L = lon(l, "longueur|long|length|longue"), W = lon(l, "largeur|large|width|wide|breadth"), H = lon(l, "hauteur|haute?|height|high|profondeur|profonde?|deep|depth|tall"), r0 = lon(l, "rayon|radius"), d0 = lon(l, "diametre|diameter|alesage"), c0 = lon(l, "cotes?|arete|sides?|edge"), rr = r0 ?? (d0 && { ...d0, v: d0.v.div(Q.of(2)) });
  const H2 = H ?? lon(l, "course");
  const un = (...x: (Lon | null)[]): boolean => x.every(Boolean), memeU = (...x: Lon[]): { v: Q[]; u: string } => { const u = new Set(x.map((y) => y.u)).size === 1 ? x[0]!.u : x[0]!.u; return { u, v: x.map((y) => y.v.mul(EN_M[y.u]!).div(EN_M[u]!)) }; };
  const forme = (re: RegExp) => re.test(s.pq) || (re.test(t) && true);
  const donnees = (ls: Lon[]) => { const { v, u } = memeU(...ls); return { v, u }; };
  const fin = (k: Q, pi: boolean, u: string, formule: string, sub: string, c: Competence): Corrige => {
    const p = pi ? avecPi(s, k, u) : { rep: `${f(k)} ${u}`, calc: `${f(k)} ${u}` }, et = [formule, `${sub}${pi ? "" : ` = ${p.calc}`}`, pi ? p.calc : ""];
    if (vol && CAP.test(s.pq)) { const P = pii(s), mu = EN_M[u.replace("³", "")]!, q = k.mul(mu).mul(mu).mul(mu).mul(Q.of(1000)), V = pi ? (P.v ? q.mul(P.v) : null) : q, x = V ? (estDecimal(V) ? decQ(V) : ar(V.toNumber())) : ar(q.toNumber() * Math.PI); et.push(s.t(`1 dm³ = 1 L et 1 m³ = 1 000 L : ${x} L.`, `1 dm³ = 1 L and 1 m³ = 1,000 L: ${x} L.`)); return R(c, `${x} L`, et); }
    return R(c, p.rep, et);
  };
  if (vol) {
    if (/(cylind|citerne|fut\b|puits|tonneau|tank|boite de conserve|bidon)/.test(t) && un(rr, H2)) { const { v: [r, h], u } = donnees([rr!, H2!]); return fin(r!.mul(r!).mul(h!), true, `${u}³`, "V = π × r² × h", `V = π × ${f(r!)}² × ${f(h!)}`, "volume"); }
    if (/(\bcone\b|conique|conical)/.test(t) && un(rr, H)) { const { v: [r, h], u } = donnees([rr!, H!]); return fin(r!.mul(r!).mul(h!).div(Q.of(3)), true, `${u}³`, "V = (1/3) × π × r² × h", `V = π × ${f(r!)}² × ${f(h!)} ÷ 3`, "volume"); }
    if (/(\bboule\b|sphere|spherique|spherical|hemisphere|ballon)/.test(t) && rr && !H) { const { v: [r], u } = donnees([rr]), dm = /(demi|hemi)/.test(t); return fin(r!.pow(3).mul(new Q(dm ? 2n : 4n, 3n)), true, `${u}³`, dm ? "V = (2/3) × π × r³" : "V = (4/3) × π × r³", `V = ${dm ? "2" : "4"}/3 × π × ${f(r!)}³`, "volume"); }
    if (/pyramid/.test(t) && H) {
      const B = /(?:aire (?:de la |de )?base|base area|base d'aire)[^\d]{0,20}(\d+(?:[.,]\d+)?) ?(cm|m|dm)/.exec(t), cc = c0 ?? null;
      if (B && B[2] === H.u) { const b = lit(B[1]!); return fin(b.mul(H.v).div(Q.of(3)), false, `${H.u}³`, "V = B × h ÷ 3", `V = ${f(b)} × ${f(H.v)} ÷ 3`, "volume"); }
      if (/(carre|square)/.test(t) && cc) { const { v: [c, h], u } = donnees([cc, H]); return fin(c!.mul(c!).mul(h!).div(Q.of(3)), false, `${u}³`, s.t("V = (aire de la base) × h ÷ 3", "V = base area × h ÷ 3"), `V = ${f(c!)}² × ${f(h!)} ÷ 3`, "volume"); }
      if (/(rectang)/.test(t) && un(L, W)) { const { v: [a, b, h], u } = donnees([L!, W!, H]); return fin(a!.mul(b!).mul(h!).div(Q.of(3)), false, `${u}³`, s.t("V = (aire de la base) × h ÷ 3", "V = base area × h ÷ 3"), `V = ${f(a!)} × ${f(b!)} × ${f(h!)} ÷ 3`, "volume"); }
      return null;
    }
    if (un(L, W, H) && !/(prisme|triangul|cylind|cone)/.test(t)) { const { v: [a, b, h], u } = donnees([L!, W!, H!]); return fin(a!.mul(b!).mul(h!), false, `${u}³`, "V = L × l × h", `V = ${f(a!)} × ${f(b!)} × ${f(h!)}`, "volume"); }
    const pv = /(\d+(?:[.,]\d+)?) ?(cm|m|dm)? ?(?:×|x|sur|by) ?(\d+(?:[.,]\d+)?) ?(cm|m|dm)? ?(?:×|x|sur|by) ?(\d+(?:[.,]\d+)?) ?(cm|m|dm)\b/.exec(t);
    if (pv && /(pave|parallelepiped|caisse|boite|cuboid|box|carton|citerne|tank|brique|bassin)/.test(t)) { const v = [pv[1]!, pv[3]!, pv[5]!].map(lit); return fin(v[0]!.mul(v[1]!).mul(v[2]!), false, `${pv[6]}³`, "V = L × l × h", `V = ${v.map(f).join(" × ")}`, "volume"); }
    if (/(cube|cubique|cubic(al)? )/.test(t) && c0 && !L) return fin(c0.v.pow(3), false, `${c0.u}³`, s.t("V = arête³", "V = edge³"), `V = ${f(c0.v)}³`, "volume");
    return null;
  }
  const rond2 = /(disque|cercle|circulaire|circular|circle|disc|\brond)/.test(s.pq) || (/(disque|cercle|circulaire|circular|circle|\brond)/.test(t) && !/(rectang|carre|triangle|square)/.test(t));
  if (rond2 && rr && !/(cylind|cone|sphere|boule|secteur|sector|arc)/.test(t)) return aire ? fin(rr.v.mul(rr.v), true, `${rr.u}²`, "A = π × r²", `A = π × ${f(rr.v)}²`, "perimetre-aire") : fin(rr.v.mul(Q.of(2)), true, rr.u, "P = 2 × π × r", `P = 2 × π × ${f(rr.v)}`, "perimetre-aire");
  if (/(sphere|boule|spherique)/.test(t) && aire && rr) return fin(rr.v.mul(rr.v).mul(Q.of(4)), true, `${rr.u}²`, "A = 4 × π × r²", `A = 4 × π × ${f(rr.v)}²`, "volume");
  if (/(cylind)/.test(t) && aire && /(laterale|curved|lateral)/.test(s.pq) && un(rr, H)) { const { v: [r, h], u } = donnees([rr!, H!]); return fin(r!.mul(h!).mul(Q.of(2)), true, `${u}²`, "A = 2 × π × r × h", `A = 2 × π × ${f(r!)} × ${f(h!)}`, "volume"); }
  if (/(cube|pave|cylind|cone|pyramid|prisme|toit)/.test(t)) return null;
  if (/(rectangl)/.test(t) && !/(triangle|trapeze|carre)/.test(s.pq) && un(L, W)) { const { v: [a, b], u } = donnees([L!, W!]); return aire ? fin(a!.mul(b!), false, `${u}²`, "A = L × l", `A = ${f(a!)} × ${f(b!)}`, "perimetre-aire") : fin(a!.add(b!).mul(Q.of(2)), false, u, "P = 2 × (L + l)", `P = 2 × (${f(a!)} + ${f(b!)})`, "perimetre-aire"); }
  if (/(carre\b|square\b)/.test(s.pq.replace(/metres? carres?|square met/g, "")) || (/(\bcarree?\b|\bsquare\b)/.test(t.replace(/metres? carres?|square met|carre de/g, "")) && !/(rectang|triang)/.test(t))) if (c0) return aire ? fin(c0.v.mul(c0.v), false, `${c0.u}²`, s.t("A = côté × côté", "A = side × side"), `A = ${f(c0.v)} × ${f(c0.v)}`, "perimetre-aire") : fin(c0.v.mul(Q.of(4)), false, c0.u, s.t("P = 4 × côté", "P = 4 × side"), `P = 4 × ${f(c0.v)}`, "perimetre-aire");
  const base = lon(l, "base");
  if (/trapeze|trapezium/.test(t) && aire && H) { const G = lon(l, "grande base|longer"), g = lon(l, "petite base|shorter"); if (un(G, g)) { const { v: [a, b, h], u } = donnees([G!, g!, H]); return fin(a!.add(b!).mul(h!).div(Q.of(2)), false, `${u}²`, "A = (B + b) × h ÷ 2", `A = (${f(a!)} + ${f(b!)}) × ${f(h!)} ÷ 2`, "perimetre-aire"); } return null; }
  if (/triang/.test(t) && !/rectang/.test(s.pq.replace(/triangle rectangle/g, "")) && aire && un(base, H)) { const { v: [b, h], u } = donnees([base!, H!]); return fin(b!.mul(h!).div(Q.of(2)), false, `${u}²`, "A = b × h ÷ 2", `A = ${f(b!)} × ${f(h!)} ÷ 2`, "perimetre-aire"); }
  if (/(parallelogram)/.test(t) && aire && un(base, H)) { const { v: [b, h], u } = donnees([base!, H!]); return fin(b!.mul(h!), false, `${u}²`, "A = b × h", `A = ${f(b!)} × ${f(h!)}`, "perimetre-aire"); }
  void forme;
  return null;
};
/** Triangle rectangle : hauteur relative à l'hypoténuse, aire. */
const hauteurTriangle: Solveur = (s) => {
  const T = brut(s), L = longueurs(T), P = /(?<![A-Z])([A-Z])([A-Z])([A-Z])(?![A-Z])[^.;]{0,40}?rectangle (?:en|at) ([A-Z])/.exec(T) ?? null, C = /diam[eè]t\w+\s*\[?([A-Z])([A-Z])\]?/.exec(T);
  let A = "", h: [string, string] | null = null;
  if (P && P.slice(1, 4).includes(P[4]!)) { A = P[4]!; h = P.slice(1, 4).filter((x) => x !== A) as [string, string]; }
  else if (C) { const p = [...T.matchAll(/(?<![A-Z])([A-Z]) (?:est|is) (?:un|a) point (?:de|du|on|of)/g)].map((m) => m[1]!); if (p.length === 1) { A = p[0]!; h = [C[1]!, C[2]!]; } }
  if (!h) return null;
  const ca = L.get(cote(A, h[0])), cb = L.get(cote(A, h[1])), hy = L.get(cote(...h));
  let a = ca?.v, b = cb?.v, c = hy?.v; const u = (ca ?? cb ?? hy)?.u ?? "", rac = (q: Q) => { const r = sqrt(exact(q)); return r.kind === "exact" && r.q.isZero() ? r.p : null; };
  if (!a && b && c) a = rac(c.mul(c).sub(b.mul(b))) ?? undefined; if (!b && a && c) b = rac(c.mul(c).sub(a.mul(a))) ?? undefined;
  if (!c && a && b) c = rac(a.mul(a).add(b.mul(b))) ?? undefined;
  if (!a || !b || !c) return null;
  const m = /(?:calcul\w*|determin\w*|deduire|deduis|trouv\w*|find)[^.;]*?\[?([A-Z])([A-Z])\]?(?![A-Za-z])/i.exec(s.q), pied = m && [m[1]!, m[2]!].includes(A) ? [m[1]!, m[2]!].find((x) => x !== A)! : null;
  if (pied && !h.includes(pied) && /(hauteur|projet|perpendicul|aire|height|foot|deux facons|two ways)/.test(tout(s))) { const v = a.mul(b).div(c); return R("perimetre-aire", `${A}${pied} = ${f(v)} ${u}`.trim(), [s.t("On écrit l'aire du triangle de deux façons :", "Write the area of the triangle in two ways:"), `${A}${h[0]} × ${A}${h[1]} ÷ 2 = ${h.join("")} × ${A}${pied} ÷ 2`, `${A}${pied} = ${f(a)} × ${f(b)} ÷ ${f(c)} = ${f(v)} ${u}`]); }
  if (/(\baire|\barea)/.test(s.pq) && /triangle/.test(s.pq) && !/(cercle|disque|circle)/.test(s.pq)) { const v = a.mul(b).div(Q.of(2)); return R("perimetre-aire", `${f(v)} ${u}²`.trim(), [s.t("Les côtés de l'angle droit servent de base et de hauteur.", "The two shorter sides are base and height."), `A = ${f(a)} × ${f(b)} ÷ 2 = ${f(v)} ${u}²`]); }
  return null;
};
/** Thalès dans un triangle : une parallèle coupe deux côtés. */
const thales: Solveur = (s) => {
  const T = brut(s); if (!/(parall[eè]l|\/\/|∥|thal[eè]s)/i.test(T) || /(volume|cercle de)/.test(s.pq)) return null;
  const L = new Map([...longueurs(T)].map(([k, v]) => [k, v.v])), u = [...longueurs(T).values()][0]?.u ?? "";
  // Droites parallèles (MN) et (BC), même écrites « la parallèle à (BC) passant par M coupe (AC) en N ».
  let d1 = "", d2 = "";
  const a = /\(([A-Z])([A-Z])\)\s*(?:et|and|\/\/|∥|est parall[eè]le [àa]|is parallel to|parall[eè]le [àa])\s*(?:la droite\s*)?\(([A-Z])([A-Z])\)/.exec(T), b = /parall[eè]le\s+[àa]\s+(?:la droite\s+)?[[(]?([A-Z])([A-Z])[\])]?[^.;]*?(?:passant par|men[eé]e? par|en|issue de|par)\s+([A-Z])(?![A-Za-z])[^.;]*?\s(?:en|au point)\s+([A-Z])(?![A-Za-z])/.exec(T) ?? /passant par\s+([A-Z])[^.;]*?parall[eè]le\s+[àa]\s+[[(]?([A-Z])([A-Z])[\])]?[^.;]*?\s(?:en|au point)\s+([A-Z])(?![A-Za-z])/.exec(T), c = /([A-Z])([A-Z]) is parallel to ([A-Z])([A-Z])/.exec(T);
  if (a && /(parall|\/\/|∥)/i.test(a[0]) || a && /\(([A-Z])([A-Z])\)\s*(?:et|and)\s*\(([A-Z])([A-Z])\)\s*(?:sont|are)\s*parall/.test(T)) { d1 = a[1]! + a[2]!; d2 = a[3]! + a[4]!; }
  else if (b) { if (/^passant/.test(b[0])) { d1 = b[1]! + b[4]!; d2 = b[2]! + b[3]!; } else { d1 = b[3]! + b[4]!; d2 = b[1]! + b[2]!; } }
  else if (c) { d1 = c[1]! + c[2]!; d2 = c[3]! + c[4]!; }
  if (!d1 || new Set(d1 + d2).size !== 4) return null;
  const sur = (x: string): string | null => { const r = new RegExp(`(?<![A-Za-z])${x}(?![A-Za-z])[^.;]{0,45}?(?:\\[|\\(|segment |c[oô]t[eé] |side |on )([A-Z])([A-Z])[\\])]?`).exec(T) ?? new RegExp(`[[(]([A-Z])([A-Z])[\\])][^.;[(]{0,25}?\\s(?:en|at)\\s+${x}(?![A-Za-z])`).exec(T); return r ? r[1]! + r[2]! : null; };
  // Le sommet commun : lettre d'un triangle ou d'un segment, autre que les quatre points.
  const tri = [...T.matchAll(/(?<![A-Za-z])([A-Z])([A-Z])([A-Z])(?![A-Za-z])/g)].map((m) => m.slice(1, 4)), S = tri.map((x) => (d2.split("").every((y) => x.includes(y)) ? x.find((y) => !d2.includes(y)) : d1.split("").every((y) => x.includes(y)) ? x.find((y) => !d1.includes(y)) : undefined)).find(Boolean) ?? /(?:s[eé]cantes?|se coupent|intersect|meet)[^.;]{0,20}? (?:en|at) ([A-Z])/.exec(T)?.[1];
  if (!S || (d1 + d2).includes(S)) return null;
  // Association M ↔ B, N ↔ C.
  let [m, n] = d1.split("") as [string, string]; const [B, C] = d2.split("") as [string, string], sm = sur(m), sn = sur(n);
  if ((sm && sm.includes(C) && !sm.includes(B)) || (sn && sn.includes(B) && !sn.includes(C))) [m, n] = [n, m];
  const seg = (x: string, y: string) => cote(x, y), G = (k: string): Q | undefined => L.get(k), dedans = !/(se coupent|s[eé]cantes|papillon|intersect)/.test(T);
  // Longueurs manquantes par addition sur les côtés.
  for (const [p, q] of [[m, B], [n, C]] as const) { const x = G(seg(S, p)), y = G(seg(p, q)), z = G(seg(S, q)); if (!dedans) continue; if (x && y && !z) L.set(seg(S, q), x.add(y)); if (z && y && !x) L.set(seg(S, p), z.sub(y)); if (z && x && !y && z.cmp(x) > 0) L.set(seg(p, q), z.sub(x)); }
  const rap: [string, string][] = [[seg(S, m), seg(S, B)], [seg(S, n), seg(S, C)], [seg(m, n), seg(B, C)]], k0 = rap.find(([x, y]) => G(x) && G(y)); if (!k0) return null;
  const k = G(k0[0])!.div(G(k0[1])!), dem = [...s.q.matchAll(/(?<![A-Za-z])\[?([A-Z])([A-Z])\]?(?![A-Za-z])/g)].map((x) => x[1]! + x[2]!).filter((x) => !longueurs(T).has(seg(x[0]!, x[1]!)) && !new RegExp(`\\(${x}\\)`).test(s.q)); if (!dem.length || !/(calcul|determin|deduire|deduis|find|trouv|quelle)/.test(s.pq)) return null;
  const nom = new Map<string, string>([[seg(S, m), S + m], [seg(S, B), S + B], [seg(S, n), S + n], [seg(S, C), S + C], [seg(m, n), m + n], [seg(B, C), B + C]]), et = [s.t(`(${m}${n}) et (${B}${C}) sont parallèles : d'après le théorème de Thalès,`, `(${m}${n}) and (${B}${C}) are parallel, so by the intercept theorem:`), `${S}${m}/${S}${B} = ${S}${n}/${S}${C} = ${m}${n}/${B}${C} = ${f(G(k0[0])!)}/${f(G(k0[1])!)}`], rep: string[] = [];
  for (const [x, y] of rap) { if (G(x) && !G(y)) { L.set(y, G(x)!.div(k)); et.push(`${nom.get(y)} = ${f(G(x)!)} ÷ ${ecrireQ(k)} = ${f(G(y)!)} ${u}`); } else if (G(y) && !G(x)) { L.set(x, G(y)!.mul(k)); et.push(`${nom.get(x)} = ${f(G(y)!)} × ${ecrireQ(k)} = ${f(G(x)!)} ${u}`); } }
  for (const [p, q] of [[m, B], [n, C]] as const) { const x = G(seg(S, p)), z = G(seg(S, q)); if (x && z && !G(seg(p, q)) && dedans) { const v = z.sub(x); L.set(seg(p, q), v.sign() < 0 ? v.neg() : v); } }
  for (const x of dem) { const v = G(seg(x[0]!, x[1]!)); if (!v) return null; rep.push(`${x} = ${f(v)} ${u}`.trim()); }
  return R("thales", rep.join(" ; "), et);
};

// ───────── pourcentages et commerce ─────────

const FR = String.raw`${NBR} ?(?:f\b|fcfa|frs|francs?|xaf|cfa)`;
const mt = (q: Q) => `${q.isInteger() ? decQ(q) : ar(q.toNumber())} F`;
const commerce: Solveur = (s) => {
  const t = tout(s), P = [...t.matchAll(new RegExp(FR, "g"))].map((m) => ({ v: lit(m[1]!), av: t.slice(Math.max(0, m.index - 48), m.index), ap: t.slice(m.index + m[0].length, m.index + m[0].length + 34) })), pc = [...t.matchAll(/(\d+(?:[.,]\d+)?) ?(?:%|per ?cent|pour cent)/g)].map((m) => ({ v: lit(m[1]!), ph: t.slice(Math.max(0, m.index - 60), m.index + 60) }));
  const uni = <X extends { v: Q }>(l: X[]) => (l.length && new Set(l.map((x) => `${x.v}`)).size === 1 ? l[0]! : null);
  // Bénéfice ou perte en pourcentage : prix d'achat et prix de vente.
  const ach = uni(P.filter((x) => /(achet\w*|achat|bought|cost price|revient|cost)[^.;]*$/.test(x.av) && !/(vend|sold|sell|revend)[^.;]*$/.test(x.av))), ven = uni(P.filter((x) => /(vend\w*|revend\w*|vente|sold|sells?|selling)[^.;]*$/.test(x.av)));
  if (/(chaque|each|transport|depense|repar|frais|spends|spent|expens|escompte|discounted|traite|multipli|coefficient)/.test(t)) return null;
  if (ach && ven && /(benefice|profit|perte|loss|gain)/.test(s.pq) && !/(piece|chacun|each|l'unite|le kilo|par kg|douzaine|apiece)/.test(`${ach.ap}${ven.ap}`)) {
    const b = ven.v.sub(ach.v), ab = b.sign() < 0 ? b.neg() : b, nom = b.sign() >= 0 ? s.t("bénéfice", "profit") : s.t("perte", "loss"), et = [s.t(`${b.sign() >= 0 ? "Bénéfice" : "Perte"} = ${f(b.sign() >= 0 ? ven.v : ach.v)} − ${f(b.sign() >= 0 ? ach.v : ven.v)} = ${mt(ab)}`, `${b.sign() >= 0 ? "Profit" : "Loss"} = ${f(b.sign() >= 0 ? ven.v : ach.v)} − ${f(b.sign() >= 0 ? ach.v : ven.v)} = ${mt(ab)}`)];
    if (/(pourcentage|percent|%|taux)/.test(s.pq)) { const p = ab.div(ach.v).mul(Q.of(100)); return R("commerce", `${f(p)} % (${nom})`, [...et, `${f(ab)} ÷ ${f(ach.v)} × 100 = ${f(p)} %`]); }
    return R("commerce", `${nom} : ${mt(ab)}`, et);
  }
  // Remise ou hausse d'un prix.
  const r = uni(pc.filter((x) => /(remise|reduction|rabais|solde|discount|baisse|diminu|reduced|decrease)/.test(x.ph))), h = uni(pc.filter((x) => /(hausse|augment|increase|major|raised|tva|vat|taxe)/.test(x.ph)));
  if ((r === null) === (h === null) || /(taux|quel pourcentage|what percentage|initial|avant|before|original|benefice|interet)/.test(s.pq) || /(sur |of )?(les? premier|au-dela)/.test(t.slice(0, 0))) return null;
  const x = r ?? h!, prix = uni(P.filter((y) => /(prix|coute|cout|affiche|price|cost|vaut|marked|salaire|salary)/.test(y.av))) ?? uni(P); if (!prix) return null;
  if (/(litre|liter|contenir|volume|aire|kg|metre)/.test(s.pq) || !/(combien|prix|pay|montant|somme|remise|reduction|how much|price|amount|discount|nouveau|new|cout)/.test(s.pq)) return null;
  const d = prix.v.mul(x.v).div(Q.of(100)), n = r ? prix.v.sub(d) : prix.v.add(d), seule = /(montant de la (remise|reduction|hausse|tva)|calcul\w* la (remise|reduction)|amount of (the )?(discount|increase))/.test(s.pq);
  return R(r ? "pourcentage" : "pourcentage", mt(seule ? d : n), [`${f(x.v)} % ${s.t("de", "of")} ${f(prix.v)} = ${mt(d)}`, seule ? "" : `${f(prix.v)} ${r ? "−" : "+"} ${f(d)} = ${mt(n)}`]);
};

// ───────── tableaux de données ─────────

type Tab = { lib: string[]; x: Q[] | null; bornes: [Q, Q][] | null; n: Q[]; nom: string };
/** Un tableau « valeurs » puis « effectifs », ou des classes [0 ; 10[. */
export function tableau(s: Sujet): Tab | null {
  const l = `${s.e}\n${s.q.replace(/ ; (?=[A-ZÉ])/g, "\n")}`.split("\n").map((x) => x.trim()).filter(Boolean);
  for (let i = 0; i < l.length; i++) {
    if (!/^\|?\s*(effectifs?|nombre|frequency|freq|number of|nb|no\.? of|n_?i\b)/i.test(l[i]!)) continue;
    const corps = (y: string) => y.replace(/^[^:|]*[A-Za-zÀ-ÿ)][^:|]*[:|]/, "").replace(/^\s*[A-Za-zÀ-ÿ'(][^\d[\]]*(?:\([^)]*\))?\s*/, ""), n = lireNombres(corps(l[i]!)), hautL = i > 0 ? l[i - 1]! : l[i + 1] ?? "", h = corps(hautL);
    if (n.length < 3) continue;
    const cl = [...h.matchAll(/[[\]]?\s*(\d+(?:[.,]\d+)?)\s*(?:;|-|–|à|to|,\s)\s*(\d+(?:[.,]\d+)?)\s*[[\]]?/g)].map((m) => [nb(m[1]!), nb(m[2]!)] as [Q, Q]);
    if (/[[\]]|\d\s*(-|–|to|à)\s*\d/.test(h) && cl.length === n.length && cl.every(([a, b]) => a.cmp(b) < 0)) return { lib: cl.map(([a, b]) => `[${f(a)} ; ${f(b)}[`), x: null, bornes: cl, n, nom: hautL };
    const x = lireNombres(h); if (x.length === n.length && !/[A-Za-zÀ-ÿ]{3}/.test(h)) return { lib: x.map(f), x, bornes: null, n, nom: hautL };
    // Modalités écrites : « Football  Basket  Volley ».
    const mots = h.split(/\s{2,}|\s*\|\s*|\t/).map((y) => y.trim()).filter(Boolean); if (mots.length === n.length) return { lib: mots, x: null, bornes: null, n, nom: hautL };
  }
  return null;
}
const donnees: Solveur = (s) => {
  if (!/(modale|modal|moyenne|moyen|mean|average|frequence|pourcentage|percentage|effectif total|mediane|median|mode|combien d'eleves|population|angle)/.test(s.pq) || /(ecart[- ]type|variance|standard deviation)/.test(s.pq) || /(evolution|probab|quartile|taux|vitesse)/.test(s.pq)) return null;
  const T = tableau(s); if (!T) return null;
  const N = T.n.reduce((a, b) => a.add(b), Q.ZERO), rep: string[] = [], et: string[] = [s.t(`Effectif total : ${f(N)}.`, `Total frequency: ${f(N)}.`)]; let c: Competence = "frequences";
  if (N.isZero()) return null;
  if (/(classe modale|modal class)/.test(s.pq) && T.bornes) { const w = T.bornes.map(([a, b]) => b.sub(a)); if (w.some((x) => !x.eq(w[0]!))) return null; const i = T.n.reduce((k, x, j) => (x.cmp(T.n[k]!) > 0 ? j : k), 0); rep.push(s.t(`classe modale : ${T.lib[i]}`, `modal class: ${T.lib[i]}`)); et.push(s.t(`Le plus grand effectif est ${f(T.n[i]!)}.`, `The greatest frequency is ${f(T.n[i]!)}.`)); c = "stats"; }
  if (/(moyenne|temps moyen|age moyen|note moyenne|mean|average|\bmoyen\b)/.test(s.pq)) {
    const x = T.x ?? T.bornes?.map(([a, b]) => a.add(b).div(Q.of(2))); if (!x) return null;
    if (T.bornes) et.push(s.t(`Centres des classes : ${x.map(f).join(" ; ")}.`, `Class midpoints: ${x.map(f).join(", ")}.`));
    const S = x.reduce((a, y, i) => a.add(y.mul(T.n[i]!)), Q.ZERO), M = S.div(N), u = /temps|time|duree/.test(s.pq) && /\bmin/.test(plat0(T.nom)) ? " min" : ""; et.push(s.t(`Moyenne = ${f(S)} ÷ ${f(N)} = ${f(M)}${u}`, `Mean = ${f(S)} ÷ ${f(N)} = ${f(M)}${u}`)); rep.push(s.t(`moyenne = ${estDecimal(M) ? f(M) : `≈ ${ar(M.toNumber())}`.replace("= ≈", "≈")}${u}`, `mean = ${f(M)}${u}`).replace("= ≈", "≈")); c = "stats";
  }
  if (/(frequence|pourcentage|percentage)/.test(s.pq)) {
    const dem = [...T.lib.keys()].filter((i) => { const z = plat0(T.lib[i]!); return z.length > 1 || /\d/.test(z) ? new RegExp(`(?<![\\d.,a-z])${z.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d.,]*\\d|[a-z]{3})`).test(s.pq) : false; });
    if (dem.length === 1) { const i = dem[0]!, p = T.n[i]!.div(N); et.push(`${f(T.n[i]!)} ÷ ${f(N)} = ${f(p)} = ${f(p.mul(Q.of(100)))} %`); rep.push(`${T.lib[i]} : ${/pourcent|percent|%/.test(s.pq) ? `${f(p.mul(Q.of(100)))} %` : f(p)}`); }
    else if (!dem.length && /(frequences|tableau des frequences|chaque)/.test(s.pq)) T.lib.forEach((z, i) => { const p = T.n[i]!.div(N).mul(Q.of(100)); rep.push(`${z} : ${f(p)} %`); });
    else return null;
  }
  if (/effectif total/.test(s.pq)) rep.push(s.t(`effectif total : ${f(N)}`, `total: ${f(N)}`));
  return rep.length ? R(c, rep.join(" ; "), et, /(diagramme|tracer|construire|draw)/.test(s.pq)) : null;
};
export const plat0 = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// ───────── mises en équation simples ─────────

/** Périmètre et aire d'un rectangle : on cherche ses côtés. */
const dimensions: Solveur = (s) => {
  const t = tout(s); if (!/(dimension|longueur et (la |sa )?largeur|length and (the )?(width|breadth))/.test(s.pq)) return null;
  const p = new RegExp(`(perimetre|perimeter)[^\\d]{0,25}${NBR} ?(cm|m|dm)\\b`).exec(t), a = new RegExp(`(aire|superficie|area)[^\\d]{0,25}${NBR} ?(cm|m|dm) ?(?:\\^?2|²|carre)`).exec(t);
  if (!p || !a) return null;
  const S = lit(p[2]!).div(Q.of(2)), P = lit(a[2]!), D = S.mul(S).sub(P.mul(Q.of(4))), r = sqrt(exact(D)); if (D.sign() < 0 || r.kind !== "exact" || !r.q.isZero()) return null;
  const L = S.add(r.p).div(Q.of(2)), l = S.sub(r.p).div(Q.of(2)), u = p[3]!;
  return R("somme-produit", `${f(L)} ${u} ${s.t("et", "and")} ${f(l)} ${u}`, [s.t(`Somme L + l = ${f(S)} et produit L × l = ${f(P)}.`, `Sum L + W = ${f(S)} and product L × W = ${f(P)}.`), s.t(`L et l sont solutions de x² − ${f(S)}x + ${f(P)} = 0.`, `L and W are the roots of x² − ${f(S)}x + ${f(P)} = 0.`), `Δ = ${f(D)}`, `x = ${f(L)} ${s.t("ou", "or")} x = ${f(l)}`]);
};
/** Diagramme de Venn à deux ensembles. */
const venn: Solveur = (s) => {
  const t = tout(s); if (!/(les deux|both|a la fois|only|seulement|uniquement|aucun|none|neither)/.test(s.pq)) return null;
  const n = /(?:class|classe|groupe|group|enquete|survey|ensemble|total)[^.;\d]{0,30}(\d+)|(\d+) (?:students|eleves|personnes|people|pupils|candidats)/.exec(t); if (!n) return null;
  const N = Number(n[1] ?? n[2]), ph = t.slice(n.index + n[0].length), z = /(\d+)[^\d.]{0,40}(?:none|neither|aucun|ni l'un)|(?:none|neither|aucun\w*)[^\d.]{0,30}(\d+)/.exec(ph), b = /(\d+)[^\d.;,?]{0,45}(?:both|les deux|a la fois)/.exec(ph), nz = z ? Number(z[1] ?? z[2]) : 0, l = [...ph.matchAll(/(\d+) (?:offer|study|like|play|speak|passed|take|do |etudient|aiment|pratiquent|jouent|parlent|suivent|font|choisi)?/g)].map((m) => Number(m[1])).filter((x) => x !== nz && x !== Number(b?.[1]));
  if (l.length !== 2 || l.some((x) => x > N)) return null;
  const [A, B] = l as [number, number], u = z ? N - nz : NaN, i = b ? Number(b[1]) : u ? A + B - u : NaN; if (!Number.isFinite(i) || i < 0 || i > Math.min(A, B)) return null;
  if (/(both|les deux|a la fois)/.test(s.pq) && !b) return R("ensembles", `${i}`, [s.t(`Au moins un des deux : ${N} − ${nz} = ${u}.`, `At least one of the two: ${N} − ${nz} = ${u}.`), `n(A ∩ B) = n(A) + n(B) − n(A ∪ B) = ${A} + ${B} − ${u} = ${i}`]);
  if (/(aucun|none|neither)/.test(s.pq) && b && !z) return R("ensembles", `${N - A - B + i}`, [`n(A ∪ B) = ${A} + ${B} − ${i} = ${A + B - i}`, `${N} − ${A + B - i} = ${N - A - B + i}`]);
  return null;
};
export const PCT_MATHS: readonly Solveur[] = [echelle];
export const COLLEGE: readonly Solveur[] = [comparer, echelle, dimensions, hauteurTriangle, thales, mesures, commerce, donnees, venn];
void pgcd; void beau; void ecrireR;
