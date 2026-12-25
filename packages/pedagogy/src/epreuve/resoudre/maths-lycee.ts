/** Types de questions courants du second cycle : repérage, cercles, plans, arithmétique, suites, équations usuelles. */
import { type E, type P, Q, beau, deg, ecrire, ecrirePoly, ecrireQ, ecrireR, enP, fraction, lire, nombre, pDiviser, pEn, pgcd, polynome, ppcm, valeur, valeurExacte, variables } from "../formel";
import { type Solveur, type Sujet, cote, expressionEnTete, fonctions, longueurs, nb, points } from "../extraire";
import { type Real, add, exact, mul, neg, sqrt } from "../../numbers";
import { R, ar, brut, f, lons, lon, tout } from "./maths-college";
import type { Competence } from "../lexique";

const pt = (c: readonly Q[]) => `(${c.map((x) => ecrireQ(x)).join(" ; ")})`;
const vec = (a: readonly Q[], b: readonly Q[]) => a.map((x, i) => b[i]!.sub(x));
const dot = (u: readonly Q[], v: readonly Q[]) => u.reduce((x, y, i) => x.add(y.mul(v[i]!)), Q.ZERO);
const rac = (q: Q): Real => sqrt(exact(q));
/** ax + by + … = 0 avec des entiers, premier coefficient positif. */
function cartesienne(k: Q[], v = ["x", "y", "z"]): string {
  const L = k.reduce((l, x) => ppcm(l, x.d), 1n), G = k.reduce((g, x) => pgcd(g, (x.n * L) / x.d), 0n), t0 = k.find((x) => !x.isZero()); if (!t0) return "0 = 0";
  const w = k.map((x) => x.mul(new Q((t0.sign() < 0 ? -1n : 1n) * L, G)));
  let o = ""; w.forEach((q, i) => { if (q.isZero()) return; const n = i < k.length - 1 ? v[i]! : "", a = q.sign() < 0 ? q.neg() : q; o += `${o ? (q.sign() < 0 ? " − " : " + ") : q.sign() < 0 ? "−" : ""}${n && a.eq(Q.ONE) ? "" : ecrireQ(a)}${n}`; });
  return `${o} = 0`;
}
const car = (v: string, a: Q) => (a.isZero() ? `${v}²` : `(${v} ${a.sign() > 0 ? "−" : "+"} ${ecrireQ(a.sign() > 0 ? a : a.neg())})²`);
const P2 = (s: Sujet) => new Map([...points(s.e), ...points(s.q)]);

/** Points alignés, cercle, médiatrice, hauteur, parallèle, distance à une droite, plan, volume d'un tétraèdre, homothétie, translation. */
const reperage: Solveur = (s) => {
  const P = P2(s), T = brut(s), t = tout(s); if (!P.size || /(affixe|complexe)/.test(t)) return null;
  const G = (x?: string) => (x ? P.get(x) : undefined), dim = [...P.values()][0]!.length;
  const deux = (re: RegExp, z = s.q): [Q[], Q[], string] | null => { const m = re.exec(z); const a = G(m?.[1]), b = G(m?.[2]); return a && b && m![1] !== m![2] ? [a, b, m![1]! + m![2]!] : null; };
  const trois = (() => { const m = /(?:points?\s+)?([A-Z])\s*,\s*([A-Z])\s*(?:et|and)\s*([A-Z])(?![a-z])/.exec(s.q) ?? /(?<![A-Z])([A-Z])([A-Z])([A-Z])(?![A-Z])/.exec(s.q); return m && [1, 2, 3].every((i) => P.has(m[i]!)) ? [m[1]!, m[2]!, m[3]!] as const : null; })();
  if (/(alignes|collinear|colineaires)/.test(s.pq) && trois && dim === 2) {
    const [a, b, c] = trois.map((x) => P.get(x)!) as [Q[], Q[], Q[]], u = vec(a, b), v = vec(a, c), d = u[0]!.mul(v[1]!).sub(u[1]!.mul(v[0]!)), n = [`${trois[0]}${trois[1]}`, `${trois[0]}${trois[2]}`];
    return R("colinearite", d.isZero() ? s.t("oui, les points sont alignés", "yes, the points are collinear") : s.t("non, les points ne sont pas alignés", "no, the points are not collinear"), [`${n[0]}${pt(u)} ; ${n[1]}${pt(v)}`, `${enP(ecrireQ(u[0]!))} × ${enP(ecrireQ(v[1]!))} − ${enP(ecrireQ(u[1]!))} × ${enP(ecrireQ(v[0]!))} = ${ecrireQ(d)}`, d.isZero() ? s.t("Le déterminant est nul : les vecteurs sont colinéaires et ont un point commun.", "The determinant is zero: the vectors are parallel and share a point.") : s.t("Le déterminant n'est pas nul.", "The determinant is not zero.")]);
  }
  if (/equation/.test(s.pq) && /(cercle|circle|sphere)/.test(s.pq) && !/tangente/.test(s.pq)) {
    const D = deux(/diam[eè]t\w+\s*\[?([A-Z])\s*([A-Z])\]?/) , C = G(/(?:centre|center)\s+([A-Z])(?![a-z])/.exec(s.q)?.[1]), r = /(?:rayon|radius)\s*(?:r\s*=\s*|R\s*=\s*|=\s*)?(√?\s*\d+(?:[.,]\d+)?)/.exec(s.q), par = G(/(?:passant par|passe par|through|contenant)\s+(?:le point\s+|the point\s+)?([A-Z])(?![a-z])/.exec(s.q)?.[1]), v = ["x", "y", "z"], comp: Competence = dim === 3 ? "sphere" : "distance-milieu";
    let c: Q[] | null = null, r2: Q | null = null; const et: string[] = [];
    if (D) { c = D[0].map((x, i) => x.add(D[1][i]!).div(Q.of(2))); const w = vec(D[0], D[1]); r2 = dot(w, w).div(Q.of(4)); et.push(s.t(`Le centre est le milieu de [${D[2]}] : ${pt(c)}.`, `The centre is the midpoint of ${D[2]}: ${pt(c)}.`), s.t(`Rayon² = ${D[2]}²/4 = ${ecrireQ(r2)}.`, `Radius² = ${D[2]}²/4 = ${ecrireQ(r2)}.`)); }
    else if (C && r) { c = C; const z = r[1]!.replace(/\s/g, ""); r2 = z.startsWith("√") ? nb(z.slice(1)) : nb(z).mul(nb(z)); } else if (C && par) { c = C; const w = vec(C, par); r2 = dot(w, w); et.push(`R² = ${ecrireQ(r2)}`); }
    if (!c || !r2) return null; const eq = `${c.map((x, i) => car(v[i]!, x)).join(" + ")} = ${ecrireQ(r2)}`;
    const dev = `${v.slice(0, dim).map((x) => `${x}²`).join(" + ")}${c.map((x, i) => (x.isZero() ? "" : ` ${x.sign() > 0 ? "−" : "+"} ${ecrireQ((x.sign() > 0 ? x : x.neg()).mul(Q.of(2)))}${v[i]}`)).join("")}`, k = dot(c, c).sub(r2);
    return R(comp, eq, [...et, eq, s.t(`Forme développée : ${dev}${k.isZero() ? "" : ` ${k.sign() > 0 ? "+" : "−"} ${ecrireQ(k.sign() > 0 ? k : k.neg())}`} = 0.`, `Expanded: ${dev}${k.isZero() ? "" : ` ${k.sign() > 0 ? "+" : "−"} ${ecrireQ(k.sign() > 0 ? k : k.neg())}`} = 0.`)]);
  }
  if (dim === 2 && /(equation|equations)/.test(s.pq) && /(mediatrice|perpendicular bisector|hauteur|perpendicul|parallele|parallel|mediane)/.test(s.pq)) {
    const med = /(m[eé]diatrice|perpendicular bisector)/i.test(s.q) && deux(/(?:m[eé]diatrice|bisector)[^.;]*?\[?([A-Z])([A-Z])\]?(?![a-z])/i), et: string[] = [];
    let n: Q[] | null = null, A: Q[] | null = null;
    if (med) { n = vec(med[0], med[1]); A = med[0].map((x, i) => x.add(med[1][i]!).div(Q.of(2))); et.push(s.t(`Elle passe par le milieu I${pt(A)} de [${med[2]}] et ${med[2]}${pt(n)} lui est orthogonal.`, `It passes through the midpoint I${pt(A)} and ${med[2]}${pt(n)} is perpendicular to it.`)); }
    else {
      const h = /hauteur[^.;]*?(?:issue de|passant par|relative [àa]|from)\s+(?:du point |de )?([A-Z])(?![A-Za-z])/.exec(s.q), tri = /triangle\s+([A-Z])([A-Z])([A-Z])/.exec(T)?.slice(1, 4) ?? (P.size === 3 ? [...P.keys()] : null), p = G(h?.[1] ?? /(?:passant par|passe par|through|contenant)\s+(?:le point\s+)?([A-Z])(?![A-Za-z])/.exec(s.q)?.[1]), d = h && tri ? tri.filter((x) => x !== h[1]) : null, dd = d && d.length === 2 && d.every((x) => P.has(x)) ? [P.get(d[0]!)!, P.get(d[1]!)!, d.join("")] as [Q[], Q[], string] : deux(/(?:perpendiculaire|orthogonale|parall[eè]le|perpendicular|parallel)[^.;]*?(?:[àa]|to)\s+(?:la droite\s+|the line\s+)?[[(]?([A-Z])([A-Z])[\])]?/);
      const m = /m[eé]diane[^.;]*?(?:issue de|from)\s+([A-Z])/.exec(s.q); if (m && tri && P.has(m[1]!)) { const o = tri.filter((x) => x !== m[1]).map((x) => P.get(x)!), I = o[0]!.map((x, i) => x.add(o[1]![i]!).div(Q.of(2))), u = vec(P.get(m[1]!)!, I); n = [u[1]!, u[0]!.neg()]; A = I; et.push(s.t(`Milieu du côté opposé : I${pt(I)}. Vecteur directeur ${pt(u)}.`, `Midpoint of the opposite side: I${pt(I)}.`)); }
      else { if (!p || !dd) return null; const u = vec(dd[0], dd[1]); A = p; if (/parall/.test(s.pq) && !h) { n = [u[1]!, u[0]!.neg()]; et.push(s.t(`Vecteur directeur : ${dd[2]}${pt(u)}.`, `Direction vector: ${dd[2]}${pt(u)}.`)); } else { n = u; et.push(s.t(`${dd[2]}${pt(u)} est un vecteur normal de la droite.`, `${dd[2]}${pt(u)} is normal to the line.`)); } }
    }
    const c = cartesienne([n[0]!, n[1]!, dot(n, A).neg()]); return R("droite-lecture", c, [...et, s.t(`M(x ; y) est sur la droite quand ${ecrireQ(n[0]!)}(x − ${enP(ecrireQ(A[0]!))}) + ${enP(ecrireQ(n[1]!))}(y − ${enP(ecrireQ(A[1]!))}) = 0.`, `M(x, y) is on the line when ${ecrireQ(n[0]!)}(x − ${enP(ecrireQ(A[0]!))}) + ${enP(ecrireQ(n[1]!))}(y − ${enP(ecrireQ(A[1]!))}) = 0.`), c]);
  }
  // Homothétie, translation, symétries : image d'un point.
  const im = /images?\s+(?:du point |de |of |respectives? de )?([A-Z])(?:'|\b)/.exec(s.q) ?? /([A-Z])'\s*,?\s*(?:l')?image de\s+\1/.exec(s.q);
  if (im && dim === 2 && P.has(im[1]!) && !/(rotation|similitude|matrix|matrice)/.test(s.pq)) {
    const A = P.get(im[1]!)!, h = /homoth[eé]tie[^.;]*?centre\s+([A-Z])[^.;]*?rapport\s+(?:k\s*=\s*)?(-?\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/.exec(T), tr = /translation[^.;]*?vecteur\s+(?:[a-zA-Z]{1,2}\s*)?\(\s*(-?\d+)\s*[;,]\s*(-?\d+)\s*\)/.exec(T);
    if (h && !tr && /homoth|\bh\b|image/.test(s.pq)) { const O = h[1] === "O" && !P.has("O") ? [Q.ZERO, Q.ZERO] : P.get(h[1]!), k = nb(h[2]!.replace(/\s/g, "")); if (!O) return null; const B = O.map((x, i) => x.add(k.mul(A[i]!.sub(x)))); return R("homothetie", `${im[1]}'${pt(B)}`, [`${h[1]}${im[1]}' = ${ecrireQ(k)} ${h[1]}${im[1]} (${s.t("vecteurs", "vectors")})`, `${h[1]}${im[1]}${pt(vec(O, A))}`, `${im[1]}'${pt(B)}`]); }
    if (tr && !h) { const u = [nb(tr[1]!), nb(tr[2]!)], B = A.map((x, i) => x.add(u[i]!)); return R("transformations", `${im[1]}'${pt(B)}`, [s.t(`On ajoute le vecteur ${pt(u)}.`, `Add the vector ${pt(u)}.`), `${im[1]}'${pt(B)}`]); }
  }
  if (dim === 3) {
    const vs = [...s.q.matchAll(/(?<![A-Za-z])([A-Z])([A-Z])(?![A-Za-z(])/g)].filter((m) => P.has(m[1]!) && P.has(m[2]!)).map((m) => ({ n: m[1]! + m[2]!, u: vec(P.get(m[1]!)!, P.get(m[2]!)!) }));
    const cr = (u: Q[], v: Q[]) => [u[1]!.mul(v[2]!).sub(u[2]!.mul(v[1]!)), u[2]!.mul(v[0]!).sub(u[0]!.mul(v[2]!)), u[0]!.mul(v[1]!).sub(u[1]!.mul(v[0]!))];
    if (/(∧|\^|produit vectoriel|cross product|vector product)/.test(s.q.toLowerCase()) && vs.length >= 2) { const [a, b] = vs as [typeof vs[0], typeof vs[0]], c = cr(a.u, b.u), rep = [`${a.n} ∧ ${b.n} = ${pt(c)}`], et = [`${a.n}${pt(a.u)} ; ${b.n}${pt(b.u)}`, rep[0]!]; if (/(\baire|\barea)/.test(s.pq)) { const A = mul(rac(dot(c, c)), exact(new Q(1n, 2n))); rep.push(s.t(`aire = ${ecrireR(A)}`, `area = ${ecrireR(A)}`)); et.push(s.t("L'aire du triangle est la moitié de la norme du produit vectoriel.", "The area is half the norm of the cross product.")); } return R("vecteurs-3d", rep.join(" ; "), et); }
    const pl = /plan\s*\(?([A-Z])([A-Z])([A-Z])\)?/.exec(s.q) ?? /plane\s*\(?([A-Z])([A-Z])([A-Z])\)?/.exec(s.q);
    if (pl && /equation/.test(s.pq) && pl.slice(1).every((x) => P.has(x))) { const [a, b, c] = pl.slice(1).map((x) => P.get(x)!) as [Q[], Q[], Q[]], n = cr(vec(a, b), vec(a, c)), e = cartesienne([...n, dot(n, a).neg()]); if (n.every((x) => x.isZero())) return null; return R("plans-3d", e, [`${pl[1]}${pl[2]}${pt(vec(a, b))} ; ${pl[1]}${pl[3]}${pt(vec(a, c))}`, s.t(`Un vecteur normal du plan est leur produit vectoriel n${pt(n)}.`, `A normal vector is their cross product n${pt(n)}.`), e]); }
    const te = /(?:t[eé]tra[eè]dre|tetrahedron)\s+([A-Z])([A-Z])([A-Z])([A-Z])/.exec(s.q);
    if (te && /volume/.test(s.pq)) { const S = te.slice(1).map((x) => (x === "O" && !P.has("O") ? [Q.ZERO, Q.ZERO, Q.ZERO] : P.get(x))); if (S.some((x) => !x)) return null; const [o, a, b, c] = S as Q[][] as [Q[], Q[], Q[], Q[]], d = dot(cr(vec(o, a), vec(o, b)), vec(o, c)), v = (d.sign() < 0 ? d.neg() : d).div(Q.of(6)); return R("plans-3d", `V = ${ecrireQ(v)}`, [`V = |(${te[1]}${te[2]} ∧ ${te[1]}${te[3]}) · ${te[1]}${te[4]}| ÷ 6`, `V = |${ecrireQ(d)}| ÷ 6 = ${ecrireQ(v)}`]); }
  }
  return null;
};
/** Distance d'un point à une droite ou à un plan donnés par leur équation. */
const distancePlan: Solveur = (s) => {
  if (!/distance/.test(s.pq)) return null; const P = P2(s), m = /distance[^.;]*?(?:point\s+|de\s+|from\s+)([A-Z])(?![a-z])/.exec(s.q), A = P.get(m?.[1] ?? ""), T = brut(s); if (!A) return null;
  const e = [...T.matchAll(/((?:[-+]?\s*\d*\s*[xyz]\s*)+(?:[-+]\s*\d+)?)\s*=\s*(-?\d+)/g)].map((x) => lineaire(x[1]!, nb(x[2]!))).filter((x) => x); if (e.length !== 1) return null;
  const k = e[0]!, n = A.length === 3 ? k.slice(0, 3) : k.slice(0, 2), v = dot(n, A).add(k[3]!), N = dot(n, n); if (N.isZero()) return null; const a = v.sign() < 0 ? v.neg() : v, r = rac(a.mul(a).div(N));
  return R(A.length === 3 ? "plans-3d" : "distance-milieu", `d = ${ecrireR(r)}`, [A.length === 3 ? "d = |a·x + b·y + c·z + d| ÷ √(a² + b² + c²)" : "d = |a·x + b·y + c| ÷ √(a² + b²)", `d = ${ecrireQ(a)} ÷ √${ecrireQ(N)} = ${ecrireR(r)}`]);
};
function lineaire(g: string, d: Q): Q[] | null {
  const k = [Q.ZERO, Q.ZERO, Q.ZERO, d.neg()], z = g.replace(/\s/g, ""); let l = 0;
  for (const m of z.matchAll(/([-+]?)(\d*(?:[.,]\d+)?)([xyz]?)/g)) { if (!m[0]) continue; l += m[0].length; const c = nb(m[2] || "1"), i = m[3] ? "xyz".indexOf(m[3]) : 3; k[i] = k[i]!.add(m[1] === "-" ? c.neg() : c); }
  return l === z.length ? k : null;
}
/** x² + y² (+ z²) + … = 0 : centre et rayon ; 4x² + 9y² − … : ellipse. */
const quadrique: Solveur = (s) => {
  const T = brut(s), m = [...`${s.q}\n${s.e}`.matchAll(/((?:[-+]?\s*\d*\s*[xyz](?:\^2)?\s*)+(?:[-+]\s*\d+(?:[.,]\d+)?\s*)?)=\s*(-?\s*\d+)/g)].map((x) => ({ g: x[1]!, d: nb(x[2]!.replace(/\s/g, "")) })).filter((x) => /x\^2/.test(x.g) && /y\^2/.test(x.g)); if (!m.length || new Set(m.map((x) => x.g.replace(/\s/g, ""))).size !== 1) return null;
  const c: Record<string, Q> = {}, z = m[0]!.g.replace(/\s/g, ""); for (const x of z.matchAll(/([-+]?)(\d*(?:[.,]\d+)?)([xyz]?)(\^2)?/g)) { if (!x[0]) continue; const k = (x[3] ?? "") + (x[4] ? "2" : ""), v = nb(x[2] || "1"); c[k] = (c[k] ?? Q.ZERO).add(x[1] === "-" ? v.neg() : v); }
  const v = ["x", "y", ...(c.z2 ? ["z"] : [])], A = v.map((x) => c[`${x}2`]!), C = v.map((x, i) => (c[x] ?? Q.ZERO).div(A[i]!.mul(Q.of(-2)))), K = m[0]!.d.sub(c[""] ?? Q.ZERO).add(C.reduce((t, x, i) => t.add(A[i]!.mul(x).mul(x)), Q.ZERO));
  if (A.every((x) => x.eq(A[0]!))) {
    if (!/(centre|rayon|nature|center|radius|cercle|sphere|circle|ensemble)/.test(s.pq) || /tangente|position/.test(s.pq)) return null; const r2 = K.div(A[0]!); if (r2.sign() <= 0) return null;
    const cv = `${C.map((x, i) => car(v[i]!, x)).join(" + ")} = ${ecrireQ(r2)}`; return R(v.length === 3 ? "sphere" : "distance-milieu", s.t(`${v.length === 3 ? "sphère" : "cercle"} de centre ${pt(C)} et de rayon ${ecrireR(rac(r2))}`, `centre ${pt(C)}, radius ${ecrireR(rac(r2))}`), [s.t("On regroupe les termes et on fait apparaître des carrés :", "Group the terms and complete the squares:"), cv]);
  }
  if (v.length === 2 && /(ellipse|conique|centre|excentricite|sommets|nature)/.test(s.pq) && K.sign() > 0 && A.every((x) => x.sign() > 0)) {
    const a2 = K.div(A[0]!), b2 = K.div(A[1]!), hor = a2.cmp(b2) > 0, M = hor ? a2 : b2, n = hor ? b2 : a2, a = rac(a2), b = rac(b2), ex = rac(M.sub(n).div(M)), so = [add(exact(C[0]!), a), add(exact(C[0]!), neg(a))], sv = [add(exact(C[1]!), b), add(exact(C[1]!), neg(b))];
    return R("coniques", s.t(`ellipse de centre ${pt(C)} ; sommets (${ecrireR(so[0]!)} ; ${ecrireQ(C[1]!)}), (${ecrireR(so[1]!)} ; ${ecrireQ(C[1]!)}), (${ecrireQ(C[0]!)} ; ${ecrireR(sv[0]!)}), (${ecrireQ(C[0]!)} ; ${ecrireR(sv[1]!)}) ; e = ${ecrireR(ex)}`, `ellipse, centre ${pt(C)}, e = ${ecrireR(ex)}`), [`${car("x", C[0]!)}/${ecrireQ(a2)} + ${car("y", C[1]!)}/${ecrireQ(b2)} = 1`, `a = ${ecrireR(a)}, b = ${ecrireR(b)}`, `c² = ${ecrireQ(M)} − ${ecrireQ(n)} = ${ecrireQ(M.sub(n))}, e = c/a = ${ecrireR(ex)}`]);
  }
  void T; return null;
};
/** Triangle quelconque : produit scalaire par l'angle, Al-Kashi, loi des sinus, aire. */
const triangleAngle: Solveur = (s) => {
  const T = brut(s).normalize("NFD"), L = longueurs(brut(s)), A = [...T.matchAll(/(?:mes\s*)?(?:l'angle\s*|angle\s*|\(|^|\s)([A-Z]{1,3})\u0302?\s*\)?\s*=\s*(\d+(?:[.,]\d+)?)\s*°/g)].map((m) => ({ S: m[1]!.length === 1 ? m[1]! : m[1]!.length === 3 ? m[1]![1]! : "", n: m[1]!, v: Number(m[2]!.replace(",", ".")) })), tri = /triangle\s*([A-Z])([A-Z])([A-Z])/.exec(T) ?? /(?<![A-Z])([A-Z])([A-Z])([A-Z])\s+(?:est|is)\s+(?:un|a)\s+triangle/.exec(T); if (!tri || /rectangle en|right[- ]angled/.test(tout(s))) return null;
  const S = tri.slice(1, 4) as [string, string, string], a = A.filter((x) => S.includes(x.S) && [...x.n].every((y) => S.includes(y))); if (new Set(a.map((x) => x.S)).size !== 1) return null;
  const p = a[0]!.S, [q, r] = S.filter((x) => x !== p) as [string, string], pq = L.get(cote(p, q)), pr = L.get(cote(p, r)), cs: Record<number, Real> = { 60: exact(new Q(1n, 2n)), 120: exact(new Q(-1n, 2n)), 90: exact(Q.ZERO), 45: mul(rac(Q.of(2)), exact(new Q(1n, 2n))), 135: mul(rac(Q.of(2)), exact(new Q(-1n, 2n))), 30: mul(rac(Q.of(3)), exact(new Q(1n, 2n))), 150: mul(rac(Q.of(3)), exact(new Q(-1n, 2n))) }, c = cs[a[0]!.v]; if (!pq || !pr) return null;
  const x = pq.v, y = pr.v, u = pq.u, cn = Math.cos((a[0]!.v * Math.PI) / 180), g = (z: Real | null, n: number) => (z ? (z.kind === "exact" && z.q.isZero() ? f(z.p) : `${ecrireR(z)} ≈ ${ar(n)}`) : `≈ ${ar(n)}`), xy = x.mul(y);
  if (/(scalaire|scalar)/.test(s.pq) && new RegExp(`${p}${q}|${q}${p}`).test(s.q) && new RegExp(`${p}${r}|${r}${p}`).test(s.q)) { const z = c ? mul(exact(xy), c) : null; return R("scalaire", `${p}${q} · ${p}${r} = ${g(z, xy.toNumber() * cn)}`, [`${p}${q} · ${p}${r} = ${p}${q} × ${p}${r} × cos ${p}`, `= ${f(x)} × ${f(y)} × cos ${ar(a[0]!.v)}° = ${g(z, xy.toNumber() * cn)}`]); }
  if (new RegExp(`(?<![A-Z])(${q}${r}|${r}${q})(?![A-Z])`).test(s.q) && /(longueur|calcul|determin|deduire|find|length|distance)/.test(s.pq)) { const k = x.mul(x).add(y.mul(y)), z = c ? add(exact(k), mul(exact(xy.mul(Q.of(-2))), c)) : null, n = Math.sqrt(k.toNumber() - 2 * xy.toNumber() * cn), rep = z && z.kind === "exact" && z.q.isZero() ? g(rac(z.p), n) : `≈ ${ar(n)}`; return R("scalaire", `${q}${r} = ${rep} ${u}`.trim().replace("= ≈", "≈"), [s.t("Théorème d'Al-Kashi :", "Cosine rule:"), `${q}${r}² = ${p}${q}² + ${p}${r}² − 2 × ${p}${q} × ${p}${r} × cos ${p}`, `${q}${r}² = ${f(x.mul(x))} + ${f(y.mul(y))} − 2 × ${f(x)} × ${f(y)} × cos ${ar(a[0]!.v)}°`, `${q}${r} = ${rep} ${u}`.replace("= ≈", "≈")]); }
  if (/(\baire|\barea)/.test(s.pq)) { const sn = Math.sin((a[0]!.v * Math.PI) / 180), sc = cs[Math.abs(90 - a[0]!.v)] ?? null, z = sc ? mul(exact(xy.div(Q.of(2))), sc) : null; return R("perimetre-aire", `${g(z, (xy.toNumber() * sn) / 2)} ${u ? `${u}²` : ""}`.trim(), [`A = ½ × ${p}${q} × ${p}${r} × sin ${p}`, `A = ½ × ${f(x)} × ${f(y)} × sin ${ar(a[0]!.v)}° = ${g(z, (xy.toNumber() * sn) / 2)}`]); }
  return null;
};
/** Élévation, dépression : un angle, une distance au sol, une hauteur. */
const elevation: Solveur = (s) => {
  const t = tout(s); if (/(echelle|ladder)/.test(t)) return null;
  if (!/(elevation|depression|voit le sommet|sommet .*sous un angle)/.test(t)) return null;
  const a = [...t.matchAll(/(\d+(?:[.,]\d+)?) ?°/g)].map((m) => Number(m[1]!.replace(",", "."))), l = lons(s); if (new Set(a).size !== 1 || l.length !== 1) return null;
  const x = l[0]!, D = x.v.toNumber(), tg = Math.tan((a[0]! * Math.PI) / 180), sol = /(ground|sol|pied|foot|base|distance|away|situe a|from)/.test(`${x.avant}${x.apres}`) && !/(haut|high|tall|height)/.test(`${x.avant.slice(-18)}${x.apres.slice(0, 10)}`), sf = /3 significant|3 s\.?f/.test(s.pq), w = (v: number) => (sf ? Number(v.toPrecision(3)).toLocaleString("fr-FR", { minimumFractionDigits: Math.max(0, 2 - Math.floor(Math.log10(v))) }) : ar(v));
  if (sol && /(hauteur|height|high)/.test(s.pq)) return R("trigo-rapport", `≈ ${w(D * tg)} ${x.u}`, [s.t("Le sol et la hauteur forment un angle droit.", "The ground and the height make a right angle."), `tan ${a[0]}° = h ÷ ${f(x.v)}`, `h = ${f(x.v)} × tan ${a[0]}° ≈ ${w(D * tg)} ${x.u}`]);
  if (!sol && /(distance|how far|loin)/.test(s.pq)) return R("trigo-rapport", `≈ ${w(D / tg)} ${x.u}`, [`tan ${a[0]}° = ${f(x.v)} ÷ d`, `d = ${f(x.v)} ÷ tan ${a[0]}° ≈ ${w(D / tg)} ${x.u}`]);
  return null;
};
/** Arc, secteur, et cône obtenu en repliant le secteur. */
const secteur: Solveur = (s) => {
  const t = tout(s); if (!/(secteur|sector|\barc\b)/.test(t)) return null;
  if (/k ?π/.test(s.pq)) return null;
  const r = lon(lons(s), "rayon|radius"), a = /(\d+(?:[.,]\d+)?) ?°/.exec(t); if (!r || !a) return null; const k = nb(a[1]!).div(Q.of(360)), p = /22 ?\/ ?7/.test(t) ? new Q(22n, 7n) : /3[.,]142/.test(t) ? nb("3.142") : /3[.,]14/.test(t) ? nb("3.14") : null;
  const g = (c: Q, u: string) => (p ? `${f(c.mul(p))} ${u}` : `${ecrireQ(c) === "1" ? "" : ecrireQ(c)}π ≈ ${ar(c.toNumber() * Math.PI)} ${u}`), arc = r.v.mul(Q.of(2)).mul(k), et = `${a[1]}/360 = ${ecrireQ(k)}`;
  if (/(cone|conique)/.test(s.pq) && /(rayon|radius)/.test(s.pq)) return R("arc-secteur", `${f(r.v.mul(k))} ${r.u}`, [s.t("L'arc du secteur devient le périmètre de la base du cône : 2πR' = (angle/360) × 2πr.", "The arc becomes the circumference of the base: 2πR' = (angle/360) × 2πr."), `R' = ${f(r.v)} × ${a[1]}/360 = ${f(r.v.mul(k))} ${r.u}`]);
  if (/(longueur|length|arc)/.test(s.pq) && !/(\baire|\barea|perimet)/.test(s.pq)) return R("arc-secteur", g(arc, r.u), [`L = (${s.t("angle", "angle")} ÷ 360) × 2πr`, et, `L = ${ecrireQ(k)} × 2 × π × ${f(r.v)} = ${g(arc, r.u)}`]);
  if (/(\baire|\barea)/.test(s.pq) && !/(cone|segment)/.test(s.pq)) { const c = r.v.mul(r.v).mul(k); return R("arc-secteur", g(c, `${r.u}²`), ["A = (angle ÷ 360) × π × r²", et, `A = ${ecrireQ(k)} × π × ${f(r.v)}² = ${g(c, `${r.u}²`)}`]); }
  return null;
};

// ───────── arithmétique ─────────

const diophante: Solveur = (s) => {
  if (/(?<![a-z\d])x\s*[×·]?\s*y\s*=/.test(s.q.replace(/\s+/g, " "))) return null; // xy = 10 : il y a une seconde relation
  if (!/(resou|solution|solve|determin|deduire)/.test(s.pq) || /(verifier que|show that|particuliere)/.test(s.pq) || !/(z ?× ?z|z ?x ?z|z\^2|ℤ|entiers? relatifs?|couples|integers)/.test(tout(s))) return null;
  const m = [...`${s.q}\n${s.e}`.matchAll(/(-?\s*\d*)\s*x\s*([-+])\s*(\d*)\s*y\s*=\s*(-?\s*\d+)/g)]; if (!m.length || new Set(m.map((x) => x[0].replace(/\s/g, ""))).size !== 1) return null;
  const n = (x: string) => { const z = x.replace(/\s/g, ""); return BigInt(z === "" ? 1 : z === "-" ? -1 : z); }, a = n(m[0]![1]!), b = n(m[0]![3]!) * (m[0]![2] === "-" ? -1n : 1n), c = n(m[0]![4]!), g = pgcd(a, b);
  if (c % g) return R("bezout", s.t("aucune solution", "no solution"), [s.t(`Le PGCD de ${a} et ${b} est ${g}, qui ne divise pas ${c}.`, `The HCF of ${a} and ${b} is ${g}, which does not divide ${c}.`)]);
  const [A, B, C] = [a / g, b / g, c / g], ab = (z: bigint) => (z < 0n ? -z : z), mod = ab(B); let x0 = 0n; while (x0 < mod && (A * x0 - C) % mod) x0++; const y0 = (C - A * x0) / B, sx = mod, sy = (-A * mod) / B, k = (z: bigint) => `${z < 0n ? "−" : "+"} ${ab(z) === 1n ? "" : ab(z)}k`, w = (z: bigint) => `${z}`.replace("-", "−");
  return R("bezout", `S = {(${w(x0)} ${k(sx)} ; ${w(y0)} ${k(sy)}), k ∈ ℤ}`, [g > 1n ? s.t(`On divise par ${g} : ${w(A)}x ${B < 0n ? "−" : "+"} ${ab(B)}y = ${w(C)}.`, `Divide by ${g}.`) : s.t(`${ab(a)} et ${ab(b)} sont premiers entre eux : l'équation a des solutions.`, `${ab(a)} and ${ab(b)} are coprime: there are solutions.`), s.t(`Une solution particulière : (${w(x0)} ; ${w(y0)}), car ${w(A)} × ${w(x0)} ${B < 0n ? "−" : "+"} ${ab(B)} × ${enP(w(y0))} = ${w(C)}.`, `A particular solution: (${w(x0)}, ${w(y0)}).`), s.t(`Par soustraction puis avec le théorème de Gauss : x = ${w(x0)} ${k(sx)} et y = ${w(y0)} ${k(sy)}.`, `Subtract and use Gauss' lemma: x = ${w(x0)} ${k(sx)} and y = ${w(y0)} ${k(sy)}.`)]);
};
const puissancesMod: Solveur = (s) => {
  const t = s.q.replace(/\s+/g, " "); if (!/(reste|remainder|congru|modulo)/.test(s.pq)) return null;
  const m = /(\d+)\^\(?(\d{2,}|n)\)?/.exec(t), d = /(?:par|by|modulo|mod\.?|\[)\s*(\d+)/.exec(t); if (!m || !d) return null; const a = BigInt(m[1]!), N = BigInt(d[1]!); if (N < 2n || N > 200n) return null;
  const r: bigint[] = []; let x = 1n % N; while (!r.includes(x) && r.length < 60) { r.push(x); x = (x * a) % N; } const deb = r.indexOf(x), T = r.length - deb; if (T > 24) return null; const l = r.map((v, i) => `${a}^${i} ≡ ${v} [${N}]`).slice(0, 13).map(beau);
  if (m[2] === "n") { if (deb) return null; const rep = r.map((v, i) => `${v} ${s.t("si", "if")} n = ${T === 1 ? "" : `${T}k`}${i ? ` + ${i}` : ""}`).join(" ; "); return R("congruences", rep, [...l, s.t(`Les restes se répètent avec la période ${T}.`, `The remainders repeat with period ${T}.`)]); }
  const e = BigInt(m[2]!), v = e < BigInt(r.length) ? r[Number(e)]! : r[deb + Number((e - BigInt(deb)) % BigInt(T))]!; if (/[+-]/.test(t.slice(m.index + m[0].length, m.index + m[0].length + 3))) return null;
  return R("congruences", `${v}`, [...l.slice(0, T + deb + 1), beau(`${a}^${T + deb} ≡ ${r[deb]} [${N}]`), `${e} = ${T} × ${(e - BigInt(deb)) / BigInt(T)} + ${(e - BigInt(deb)) % BigInt(T)}${deb ? ` + ${deb}` : ""}`, s.t(`Le reste est ${v}.`, `The remainder is ${v}.`)]);
};

// ───────── suites, fonctions, équations ─────────

/** Suite connue par deux termes. */
const deuxTermes: Solveur = (s) => {
  const t = tout(s), ar1 = /(arithmeti)/.test(t), ge = /(geometri)/.test(t); if (ar1 === ge) return null;
  const T = brut(s).replace(/_[{(]([^)}]*)[)}]/g, "_$1"), m = [...T.matchAll(/(?<![A-Za-z])([uvwt])_(\d+)\s*=\s*(-?\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/g)].filter((x, i, l) => l.findIndex((y) => y[2] === x[2] && y[1] === x[1]) === i); if (m.length !== 2 || m[0]![1] !== m[1]![1] || /(raison\s+(?:r|q)?\s*=?\s*-?\d)/.test(t)) return null;
  const u = m[0]![1]!, [p, q] = m.map((x) => ({ i: Number(x[2]), v: nb(x[3]!.replace(/\s/g, "")) })).sort((a, b) => a.i - b.i) as [{ i: number; v: Q }, { i: number; v: Q }], d = q.i - p.i;
  let r: Q; if (ar1) r = q.v.sub(p.v).div(Q.of(d)); else { const k = q.v.div(p.v), z = Math.sign(k.toNumber()) * Math.abs(k.toNumber()) ** (1 / d), ap = [1, 2, 3, 4, 5, 10].map((n) => new Q(BigInt(Math.round(z * n)), BigInt(n))).find((x) => x.pow(d).eq(k)); if (!ap || k.sign() < 0 && d % 2 === 0) return null; r = d % 2 === 0 && !/positi/.test(t) ? ap : ap; if (d % 2 === 0 && !/positi/.test(t)) return null; }
  const te = (k: number) => (ar1 ? p.v.add(r.mul(Q.of(k - p.i))) : p.v.mul(r.pow(k - p.i))), L = ar1 ? "r" : "q", et = ar1 ? [`${u}_${q.i} = ${u}_${p.i} + ${d}r`, `r = (${ecrireQ(q.v)} − ${enP(ecrireQ(p.v))})/${d} = ${ecrireQ(r)}`] : [beau(`${u}_${q.i} = ${u}_${p.i} × q^${d}`), beau(`q^${d} = ${ecrireQ(q.v.div(p.v))}`) + `, q = ${ecrireQ(r)}`], rep: string[] = [];
  const z = s.q.replace(/_[{(]([^)}]*)[)}]/g, "_$1"), som = new RegExp(`${u}_(\\d+)\\s*\\+.*\\+\\s*${u}_(\\d+)`).exec(z), gen = ar1 ? `${u}_n = ${ecrirePoly([te(0), r], "n")}` : beau(`${u}_n = ${enP(ecrireQ(te(0)))} × ${enP(ecrireQ(r))}^n`);
  if (som) { const [a, b] = [Number(som[1]), Number(som[2])]; if (b - a > 200 || !ar1 && r.eq(Q.ONE)) return null; const n = b - a + 1, S = ar1 ? te(a).add(te(b)).mul(Q.of(n)).div(Q.of(2)) : te(a).mul(Q.ONE.sub(r.pow(n))).div(Q.ONE.sub(r)); return R("suite-somme", `S = ${ecrireQ(S)}`, [...et, `${u}_${a} = ${ecrireQ(te(a))} ; ${u}_${b} = ${ecrireQ(te(b))}`, ar1 ? `S = ${n} × (${ecrireQ(te(a))} + ${enP(ecrireQ(te(b)))})/2 = ${ecrireQ(S)}` : beau(`S = ${ecrireQ(te(a))} × (1 − ${enP(ecrireQ(r))}^${n})/(1 − ${enP(ecrireQ(r))}) = ${ecrireQ(S)}`)]); }
  if (/(raison|common (difference|ratio))/.test(s.pq)) rep.push(`${L} = ${ecrireQ(r)}`);
  const pr = /premier terme(?: (?:de cette suite )?u_?(\d))?|first term/.exec(plat1(z)); if (pr) { const k = Number(/premier terme\s+[uvwt]_(\d)/.exec(z)?.[1] ?? (new RegExp(`${u}_1\\b`).test(z) || s.l === "en" ? 1 : 0)); rep.push(`${u}_${k} = ${ecrireQ(te(k))}`); et.push(`${u}_${k} = ${ecrireQ(te(k))}`); }
  for (const x of z.matchAll(new RegExp(`(?<![A-Za-z])${u}_(\\d+)(?!\\d|\\s*=)`, "g"))) { const k = Number(x[1]); if (!rep.some((y) => y.startsWith(`${u}_${k} `)) && k !== p.i && k !== q.i) { rep.push(`${u}_${k} = ${ecrireQ(te(k))}`); et.push(`${u}_${k} = ${ecrireQ(te(k))}`); } }
  if (/(en fonction de n|terme general|in terms of n|nth term)/.test(s.pq)) { rep.push(gen); et.push(gen); }
  return rep.length ? R("suite-terme", rep.join(" ; "), et) : null;
};
const plat1 = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** f = N/D : écriture ax + b + c/(x − d), asymptotes. */
const divisionFonction: Solveur = (s) => {
  if (/(combien vaut|what is) [a-z]\b/.test(s.pq)) return null;
  const oblique = /(asymptote oblique|oblique asymptote|slant)/.test(s.pq), dec = /(reels? a|a, ?b|f\(x\) ?= ?a ?x)/.test(s.pq) && /(reels|determin|trouv|find|constants)/.test(s.pq); if (!oblique && !dec) return null;
  const F = [...fonctions(`${s.e}\n${s.q}`).values()].map((g) => ({ g, r: fraction(g.e, g.v) })).filter((x) => x.r && deg(x.r.d) >= 1); if (F.length !== 1) return null;
  const { g, r } = F[0]!, { q, r: reste } = pDiviser(r!.n, r!.d), Q0 = ecrirePoly(q, g.v), et = [s.t("Division du numérateur par le dénominateur :", "Divide the numerator by the denominator:"), `${g.nom}(${g.v}) = ${Q0} + ${enP(ecrirePoly(reste, g.v))}/${enP(ecrirePoly(r!.d, g.v))}`];
  if (oblique) return deg(q) === 1 ? R("fonction-rationnelle", `y = ${Q0}`, [...et, s.t(`${g.nom}(${g.v}) − (${Q0}) tend vers 0 en ±∞ : la droite d'équation y = ${Q0} est asymptote.`, `${g.nom}(${g.v}) − (${Q0}) tends to 0 as ${g.v} → ±∞: y = ${Q0} is an asymptote.`)]) : null;
  if (deg(r!.d) !== 1 || deg(reste) > 0) return null; const c = reste[0]!.div(r!.d[1]!);
  const form = /=\s*a\s*x\s*\+\s*b\s*\+\s*c\s*\//.test(s.q.replace(/\s+/g, " ")), form2 = /=\s*a\s*\+\s*b\s*\//.test(s.q.replace(/\s+/g, " "));
  const d0 = /\/\s*\(?\s*(\d*)\s*x/.exec(s.q.slice(s.q.search(/=\s*a/)))?.[1], k = d0 ? reste[0]! : c; if (d0 && !nb(d0).eq(r!.d[1]!)) return null;
  if (form && deg(q) === 1) return R("fonction-rationnelle", `a = ${ecrireQ(q[1]!)} ; b = ${ecrireQ(q[0]!)} ; c = ${ecrireQ(k)}`, et); if (form2 && deg(q) === 0) return R("fonction-rationnelle", `a = ${ecrireQ(q[0]!)} ; b = ${ecrireQ(k)}`, et); return null;
};
/** a·sin(kx) + b = 0 et ses cousines, sur un intervalle ou dans ℝ. */
const equationTrigo: Solveur = (s) => {
  if (/cos/.test(s.q) && /sin/.test(s.q)) return null;
  if (!/(resou|solve|solution)/.test(s.pq) || /(degre|degree|≤ ?x|360)/.test(s.pq)) return null; const q = s.q.replace(/\s+/g, " "), m = /(-?\s*(?:\d+|√\d+)?)\s*(cos|sin|tan)\s*\(?\s*(\d*)\s*x\s*(?:([-+])\s*(\d*)π(?:\/(\d+))?)?\s*\)?\s*((?:[-+]\s*(?:\d*√\d+|\d+)(?:\/\d+)?)?)\s*=\s*(-?\s*(?:\d*√\(?\d+\)?|\d+)(?:\s*\/\s*\d+)?)(?!\s*(cos|sin))/.exec(q); if (!m) return null;
  const val = (z: string): number | null => { const y = z.replace(/\s/g, ""); if (!y || y === "+") return 0; if (y === "-") return -1; try { return valeur(lire(y.replace(/^\+/, ""))); } catch { return null; } }, a0 = m[1]!.replace(/\s/g, ""), a = a0 === "" ? 1 : val(a0), b = val(m[7]!), c = val(m[8]!), k = Number(m[3] || 1), ph = m[4] ? (m[4] === "-" ? -1 : 1) * (Number(m[5] || 1) * 180) / Number(m[6] || 1) : 0; if (a === null || !a || b === null || c === null) return null;
  const v = (c - b) / a, fn = m[2]!, th = fn === "sin" ? Math.asin(v) : fn === "cos" ? Math.acos(v) : Math.atan(v); if (Number.isNaN(th)) return R("equation-trigo", "S = ∅", [`${fn} X = ${ar(v)}`, s.t("Un sinus ou un cosinus est toujours compris entre −1 et 1.", "A sine or cosine always lies between −1 and 1.")]);
  const d = (th * 180) / Math.PI, D = Math.round(d); if (Math.abs(d - D) > 1e-7) return null; const base = fn === "sin" ? [D, 180 - D] : fn === "cos" ? [D, -D] : [D], per = fn === "tan" ? 180 : 360, F = (x: number) => { const r = new Q(BigInt(Math.round(x * 1000)), 180000n); return r.isZero() ? "0" : `${r.sign() < 0 ? "−" : ""}${r.n === 1n || r.n === -1n ? "" : (r.n < 0n ? -r.n : r.n)}π${r.d === 1n ? "" : `/${r.d}`}`; };
  const U = [...new Set(base)], sols = U.map((x) => (x - ph) / k), P = per / k, iv = /([[\]])\s*(-?\s*\d*\s*π?)\s*;\s*(-?\s*\d*\s*π?)\s*([[\]])/.exec(q), X = `${k > 1 ? k : ""}x${ph ? ` ${ph < 0 ? "−" : "+"} ${F(Math.abs(ph))}` : ""}`, et = [`${fn}(${X}) = ${ecrireValeur(fn, D)}`.replace(/\((x|\d+x)\)/, " $1"), U.map((x) => `${X} = ${F(x)} + ${per === 360 ? "2" : ""}kπ`).join(s.t(" ou ", " or ")), sols.map((x) => `x = ${F(x)} + ${F(P) === "π" ? "kπ" : F(P).replace(/^(\d*)π/, (_, z: string) => `${z}kπ`)}`).join(s.t(" ou ", " or "))];
  if (iv) { const lim = (z: string) => { const y = z.replace(/\s/g, ""), p = /^(-?)(\d*)(π?)$/.exec(y)!; return (p[1] ? -1 : 1) * (p[3] ? Number(p[2] || 1) * 180 : Number(p[2])) ; }, lo = lim(iv[2]!), hi = lim(iv[3]!); if (!(hi > lo)) return null; const o = new Set<number>(); for (const x of sols) for (let i = -40; i <= 40; i++) { const y = x + i * P; if ((y > lo + 1e-6 || (iv[1] === "[" && Math.abs(y - lo) < 1e-6)) && (y < hi - 1e-6 || (iv[4] === "]" && Math.abs(y - hi) < 1e-6))) o.add(Math.round(y * 1e6) / 1e6); } if (o.size > 16) return null; const l = [...o].sort((x, y) => x - y).map(F); return R("equation-trigo", l.length ? `S = {${l.join(" ; ")}}` : "S = ∅", [...et, s.t(`Dans l'intervalle donné : ${l.join(" ; ")}.`, `In the given interval: ${l.join(", ")}.`)]); }
  return R("equation-trigo", et[2]!, et);
};
const ecrireValeur = (fn: string, D: number): string => { const v = fn === "sin" ? Math.sin((D * Math.PI) / 180) : fn === "cos" ? Math.cos((D * Math.PI) / 180) : Math.tan((D * Math.PI) / 180); for (const [n, t] of [[0, "0"], [0.5, "1/2"], [1, "1"], [Math.SQRT1_2, "√2/2"], [Math.sqrt(3) / 2, "√3/2"], [Math.sqrt(3), "√3"], [1 / Math.sqrt(3), "√3/3"]] as const) if (Math.abs(Math.abs(v) - n) < 1e-9) return `${v < -1e-9 ? "−" : ""}${t}`; return ar(v); };
/** 2^(x+1) = 32, 3^(2x) = 1/9. */
const exposant: Solveur = (s) => {
  const m = /(?<![\d.,^)])(\d+)\^\(?((?:[-+]?\s*\d*\s*[xn]|[-+]?\s*\d+|\s)+)\)?\s*=\s*(\d+)(?:\s*\/\s*(\d+))?(?!\s*[\^×+\-\d])/.exec(s.q); if (!m || !/(resou|solve|find|trouv|determin)/.test(s.pq)) return null;
  const v = /n/.test(m[2]!) ? "n" : "x", a = Number(m[1]), b = Number(m[3]) / Number(m[4] ?? 1), k = Math.log(b) / Math.log(a); if (a < 2) return null; let p: P | null = null; try { p = polynome(lire(m[2]!), v); } catch { return null; } if (!p || deg(p) !== 1) return null;
  // Même base : on compare les exposants. Bases liées (4^x = 8) : on passe par la racine commune.
  const base = [2, 3, 5, 6, 7, 10].find((z) => Number.isInteger(Math.round(Math.log(a) / Math.log(z) * 1e9) / 1e9)); if (!base) return null; const ea = Math.round(Math.log(a) / Math.log(base)), eb = Math.log(b) / Math.log(base), EB = Math.round(eb); if (Math.abs(eb - EB) > 1e-9) return null; void k;
  const x = new Q(BigInt(EB), BigInt(ea)).sub(p[0]!).div(p[1]!), ex = ecrirePoly(p, v); return R("puissances", `${v} = ${ecrireQ(x)}`, [beau(`${m[3]}${m[4] ? `/${m[4]}` : ""} = ${base}^${EB}`).replace("^-", "⁻"), ea > 1 ? beau(`${a} = ${base}^${ea}`) : "", s.t(`Les bases sont égales, donc les exposants aussi : ${ea > 1 ? `${ea} × (${ex})` : ex} = ${EB}.`.replace(/-/g, "−"), `Equal bases, so equal powers: ${ea > 1 ? `${ea} × (${ex})` : ex} = ${EB}.`), `${v} = ${ecrireQ(x)}`]);
};
/** log 18 à partir de log 2 et log 3 ; ln a, ln b. */
const logs: Solveur = (s) => {
  const T = brut(s), D = [...T.matchAll(/\b(log|ln)(?:_?10)?\s*\(?(\d+)\)?\s*(?:=|≈)\s*(\d+[.,]\d+)/g)]; if (D.length < 1) return null; const fn = D[0]![1]!, c = new RegExp(`\\b${fn}(?:_?10)?\\s*\\(?(\\d+(?:[.,]\\d+)?)\\)?(?:\\s*\\/\\s*(\\d+))?(?!\\s*(?:=|≈|\\d))`).exec(s.q); if (!c) return null;
  const B = D.map((d) => [Number(d[2]), nb(d[3]!)] as [number, Q]); if (fn === "log" && !B.some(([n]) => n === 10)) { B.push([10, Q.ONE]); const d2 = B.find(([n]) => n === 2), d5 = B.find(([n]) => n === 5); if (d2 && !d5) B.push([5, Q.ONE.sub(d2[1])]); if (d5 && !d2) B.push([2, Q.ONE.sub(d5[1])]); }
  let q = nb(c[1]!).div(c[2] ? nb(c[2]) : Q.ONE), r = Q.ZERO; const n0 = q, t: string[] = []; for (const [n, v] of B.filter(([n]) => n !== 10)) { let e = 0; const N = Q.of(n); while (q.n % BigInt(n) === 0n && e < 40) { q = q.div(N); e++; } while (q.d % BigInt(n) === 0n && e > -40) { q = q.mul(N); e--; } if (e) { r = r.add(v.mul(Q.of(e))); t.push(`${e === 1 ? "" : `${e} `.replace("-", "−")}${fn} ${n}`); } }
  if (!q.eq(Q.ONE) || !t.length) return null; return R("logarithmes", `${fn} ${f(n0)} = ${f(r)}`, [`${fn} ${f(n0)} = ${t.join(" + ").replace(/\+ −/g, "− ")}`, `${fn} ${f(n0)} = ${f(r)}`]);
};
/** ax² − by², x² + 2xy + y² : deux variables. */
const deuxVariables: Solveur = (s) => {
  if (!/(factor)/.test(s.pq)) return null; const m = /(?<![\w)])(\d*)\s*([a-z])\^2\s*-\s*(\d*)\s*([a-z])\^2(?![\w^])/.exec(s.q); if (!m || m[2] === m[4]) return null; const a = BigInt(m[1] || 1), b = BigInt(m[3] || 1), g = pgcd(a, b), rt = (n: bigint) => { const r = BigInt(Math.round(Math.sqrt(Number(n)))); return r * r === n ? r : null; }, A = rt(a / g), B = rt(b / g); if (A === null || B === null || /[+]/.test(s.q.slice(m.index))) return null;
  const x = `${A === 1n ? "" : A}${m[2]}`, y = `${B === 1n ? "" : B}${m[4]}`, G = g === 1n ? "" : `${g}`; return R("factoriser", `${G}(${x} − ${y})(${x} + ${y})`, [G ? `${G}(${beau(`${a / g === 1n ? "" : a / g}${m[2]}^2`)} − ${beau(`${b / g === 1n ? "" : b / g}${m[4]}^2`)})` : "", "A² − B² = (A − B)(A + B)", `${G}(${x} − ${y})(${x} + ${y})`]);
};
/** y'' + ω²y = 0, y' + ay = b, y'' − … : solutions, avec conditions initiales. */
const equaDiff: Solveur = (s) => {
  const T = `${s.q} ${s.e}`.replace(/[’′]/g, "'").replace(/''|"/g, "''").replace(/\s+/g, " "), m = /(\d*)\s*y''\s*(?:([-+])\s*(\d*(?:\/\d+)?)\s*y')?\s*(?:([-+])\s*(\d*(?:\/\d+)?)\s*y)?\s*=\s*0/.exec(T), m1 = /(\d*)\s*y'\s*([-+])\s*(\d*(?:[.,]\d+)?)\s*y\s*=\s*(-?\s*\d+(?:[.,]\d+)?)/.exec(T) ?? /(\d*)\s*y'\s*=\s*(-?)\s*(\d*(?:[.,]\d+)?)\s*y(?![\w'])\s*()/.exec(T); if (!/(resou|solution|determin|solve|donner|trouv)/.test(s.pq) || (!/y'/.test(s.q) && !/(differenti|\(e|solution f|verifiant)/.test(s.pq)) || /(admet|unique solution|solution unique|h\(x\)|verifier que|montrer)/.test(s.pq)) return null;
  const T0 = T.replace(/(?:prend|prenne|prenant|vaut|takes) (?:la valeur |the value )?(-?\s*\d+(?:\/\d+)?) (?:en|pour x =|at x =|when x =) 0/, "telle que y(0) = $1");
  const c = [...T0.matchAll(/[a-zA-Z]('?)\s*\(\s*(0)\s*\)\s*=\s*(-?\s*\d+(?:\/\d+)?)/g)], y0 = c.find((x) => !x[1])?.[3], y1 = c.find((x) => x[1])?.[3], n = (z: string) => nb(z.replace(/\s/g, "")), part = !!(y0 && /([a-z]\(\s*0\s*\)|verifi|condition|telle que|such that)/.test(T0));
  const terme = (k: Q, z: string, deb: boolean) => (k.isZero() ? "" : `${deb ? (k.sign() < 0 ? "−" : "") : k.sign() < 0 ? " − " : " + "}${z && k.mul(k).eq(Q.ONE) ? "" : ecrireQ(k.sign() < 0 ? k.neg() : k)}${z}`), som = (l: [Q, string][]) => { let o = ""; for (const [k, z] of l) o += terme(k, z, !o); return o || "0"; }, ax = (k: Q, z = "x") => (k.eq(Q.ONE) ? z : `${ecrireQ(k)}${z}`), exp = (k: Q) => (k.isZero() ? "" : `e^(${k.eq(Q.ONE) ? "" : k.eq(Q.of(-1)) ? "−" : k.isInteger() ? ecrireQ(k) : `(${ecrireQ(k)})`}x)`);
  if (m) {
    const A = n(m[1] || "1"), B = m[2] ? n(m[3] || "1").mul(Q.of(m[2] === "-" ? -1 : 1)).div(A) : Q.ZERO, C = m[4] ? n(m[5] || "1").mul(Q.of(m[4] === "-" ? -1 : 1)).div(A) : Q.ZERO, D = B.mul(B).sub(C.mul(Q.of(4))), rD = rac(D.sign() < 0 ? D.neg() : D), et = [s.t(`Équation caractéristique : ${ecrirePoly([C, B, Q.ONE], "r")} = 0, Δ = ${ecrireQ(D)}.`, `Characteristic equation: ${ecrirePoly([C, B, Q.ONE], "r")} = 0, Δ = ${ecrireQ(D)}.`)]; if (rD.kind !== "exact" || !rD.q.isZero() && !(D.sign() < 0 && B.isZero())) return null;
    if (D.sign() < 0) { const al = B.div(Q.of(-2)), w = rD.q.isZero() ? rD.p.div(Q.of(2)) : null, W = w ? ax(w) : `${ecrireR(mul(rD, exact(new Q(1n, 2n))))}x`, e = al.isZero() ? "" : exp(al); et.push(e ? `y = ${e}(A cos(${W}) + B sin(${W}))` : `y = A cos(${W}) + B sin(${W})`); if (!part || !y1) return part && !y1 ? null : R("equa-diff", et[1]!, et); if (!w) return null; const a = n(y0!), b = n(y1).sub(al.mul(a)).div(w), g = som([[a, `cos(${W})`], [b, `sin(${W})`]]); return R("equa-diff", `y = ${e ? `${e}(${g})` : g}`, [...et, s.t(`y(0) = A = ${ecrireQ(a)} et y'(0) donne B = ${ecrireQ(b)}.`, `y(0) = A = ${ecrireQ(a)} and y'(0) gives B = ${ecrireQ(b)}.`)]); }
    const r1 = B.neg().add(rD.p).div(Q.of(2)), r2 = B.neg().sub(rD.p).div(Q.of(2));
    if (D.isZero()) { et.push(`y = (Ax + B)${exp(r1)}`); if (!part || !y1) return part ? null : R("equa-diff", et[1]!, et); const b = n(y0!), a = n(y1).sub(r1.mul(b)); return R("equa-diff", `y = ${enP(ecrirePoly([b, a]))}${exp(r1)}`, [...et, `B = ${ecrireQ(b)}, A = ${ecrireQ(a)}`]); }
    et.push(`y = A${exp(r1)} + B${exp(r2)}`.replace(/ B$/, " B")); if (!part || !y1) return part ? null : R("equa-diff", et[1]!, et); const a = n(y1).sub(r2.mul(n(y0!))).div(r1.sub(r2)), b = n(y0!).sub(a); return R("equa-diff", `y = ${som([[a, exp(r1)], [b, exp(r2)]])}`, [...et, `A = ${ecrireQ(a)}, B = ${ecrireQ(b)}`]);
  }
  if (m1) { const eg = !m1[4], A = n(m1[1] || "1"), k = n(m1[3] || "1").mul(Q.of(m1[2] === "-" ? -1 : 1)).div(A).mul(Q.of(eg ? 1 : -1)), b = m1[4] ? n(m1[4]).div(A).div(k.neg()) : Q.ZERO, et = [`y = C${exp(k)}${b.isZero() ? "" : ` ${b.sign() < 0 ? "−" : "+"} ${ecrireQ(b.sign() < 0 ? b.neg() : b)}`}`]; if (!part) return R("equa-diff", et[0]!, et); const C = n(y0!).sub(b); return R("equa-diff", `y = ${som([[C, exp(k)], [b, ""]])}`, [...et, `y(0) = C + ${enP(ecrireQ(b))} = ${y0} : C = ${ecrireQ(C)}`]); }
  return null;
};
/** Matrice d'une transformation du plan : images de points et nature. */
const matricePlan: Solveur = (s) => {
  const T = brut(s), m = /matri(?:x|ce)\s*(?:[A-Z]\s*=\s*)?\(\s*(-?\s*\d+)\s*[, ]?\s*(-?\s*\d+)\s*[;|]\s*(-?\s*\d+)\s*[, ]?\s*(-?\s*\d+)\s*\)/i.exec(T); if (!m || !/(image|transformation|maps?|coordinates|coordonnees|describe)/.test(s.pq)) return null;
  const [a, b, c, d] = m.slice(1, 5).map((x) => Number(x!.replace(/\s/g, ""))) as [number, number, number, number], P = P2(s), im = [...new Set([...s.q.matchAll(/([A-Z])'/g)].map((x) => x[1]!))].filter((x) => P.has(x)), w = (x: number) => `${x}`.replace("-", "−");
  if (/(describe|decri|nature|quelle transformation|what transformation)/.test(s.pq)) {
    const K = `${a},${b},${c},${d}`, N: Record<string, [string, string]> = { "0,-1,1,0": ["rotation de centre O et d'angle 90° dans le sens direct", "rotation of 90° anticlockwise about the origin"], "0,1,-1,0": ["rotation de centre O et d'angle 90° dans le sens indirect", "rotation of 90° clockwise about the origin"], "-1,0,0,-1": ["symétrie de centre O (rotation de 180°)", "rotation of 180° about the origin"], "1,0,0,-1": ["symétrie par rapport à l'axe des abscisses", "reflection in the x-axis"], "-1,0,0,1": ["symétrie par rapport à l'axe des ordonnées", "reflection in the y-axis"], "0,1,1,0": ["symétrie par rapport à la droite y = x", "reflection in the line y = x"], "0,-1,-1,0": ["symétrie par rapport à la droite y = −x", "reflection in the line y = −x"] }, z = N[K] ?? (a === d && !b && !c && a !== 0 ? [`homothétie de centre O et de rapport ${w(a)}`, `enlargement, centre the origin, scale factor ${w(a)}`] : null); return z && R("transformations", s.t(...(z as [string, string])), [s.t(`(1 ; 0) devient (${w(a)} ; ${w(c)}) et (0 ; 1) devient (${w(b)} ; ${w(d)}).`, `(1, 0) goes to (${w(a)}, ${w(c)}) and (0, 1) goes to (${w(b)}, ${w(d)}).`)]);
  }
  if (!im.length) return null; const l = im.map((x) => { const [u, v] = P.get(x)! as [Q, Q]; return { x, u, v, i: [Q.of(a).mul(u).add(Q.of(b).mul(v)), Q.of(c).mul(u).add(Q.of(d).mul(v))] }; });
  return R("transformations", l.map((y) => `${y.x}'${pt(y.i)}`).join(" ; "), l.map((y) => `${y.x}' : (${w(a)} × ${enP(ecrireQ(y.u))} + ${enP(w(b))} × ${enP(ecrireQ(y.v))} ; ${w(c)} × ${enP(ecrireQ(y.u))} + ${enP(w(d))} × ${enP(ecrireQ(y.v))}) = ${pt(y.i)}`), /(draw|trac|represent)/.test(s.pq));
};
/** a² pour a = 3 − 2√2, 5/(√7 − √2) : calcul exact, quantité conjuguée. */
const surds: Solveur = (s) => {
  const E1 = (src: string): E | null => { try { return lire(src); } catch { return null; } };
  const c = /(-?\s*[\d√\s+\-]+|\([^()]*\))\s*\/\s*\(([^()]*√[^()]*)\)/.exec(s.q);
  if (c && /(radical|rationali[sz]|denominat|denominateur|conjug)/.test(s.pq)) {
    const d = E1(c[2]!), n = E1(c[1]!.trim()); if (!d || !n || d.k !== "b" || (d.op !== "+" && d.op !== "-")) return null; const x = valeurExacte(d.a), y = valeurExacte(d.b), nx = valeurExacte(n); if (x.kind !== "exact" || y.kind !== "exact") return null; const x2 = mul(x, x), y2 = mul(y, y); if (x2.kind !== "exact" || y2.kind !== "exact" || !x2.q.isZero() || !y2.q.isZero()) return null;
    const D = x2.p.sub(y2.p); if (D.isZero()) return null; const op = d.op === "+" ? "−" : "+", cj = `${ecrire(d.a)} ${op} ${ecrire(d.b)}`, un = exact(Q.ONE.div(D)), t1 = mul(mul(nx, x), un), t2 = mul(mul(nx, y), un), sg = d.op === "+" ? neg(t2) : t2; let rep: string;
    // Deux radicaux différents : on laisse la somme.
    try { rep = ecrireR(add(t1, sg)); if (/≈|approx/.test(rep) || add(t1, sg).kind !== "exact") throw 0; } catch { const k = nx.kind === "exact" && nx.q.isZero() ? nx.p.div(D) : null; if (!k) return null; rep = k.eq(Q.ONE) ? cj : `${ecrireQ(k)}(${cj})`; }
    return R("radicaux", rep, [s.t(`On multiplie en haut et en bas par ${cj}.`, `Multiply top and bottom by ${cj}.`), `(${ecrire(d.a)})² − (${ecrire(d.b)})² = ${ecrireQ(D)}`, rep]);
  }
  const p = /(?<![A-Za-z0-9)])([a-zA-Z])(?:\^(\d)|\s*(×|\+|-|·)\s*([a-zA-Z])|([a-zA-Z]))(?![A-Za-z0-9^])/.exec(s.q); if (!p || !/(calcul|donner|ecri|montr|evaluate|find|simplif)/.test(s.pq)) return null; const V = (nom: string): Real | null => { const z = new RegExp(`(?<![A-Za-z])${nom}\\s*=\\s*([\\d√()+\\-\\s]*√[\\d()+\\-\\s√]*)`).exec(brut(s)); const x = z && expressionEnTete(z[1]!, ""); return x && !variables(x.e).size ? valeurExacte(x.e) : null; };
  const a = V(p[1]!), b = p[2] ? a : V(p[4] ?? p[5] ?? ""); if (!a || !b || a.kind !== "exact" || b.kind !== "exact") return null; let r: Real = a; if (p[2]) for (let i = 1; i < Number(p[2]); i++) r = mul(r, a); else r = p[3] === "+" ? add(a, b) : p[3] === "-" ? add(a, neg(b)) : mul(a, b); if (r.kind !== "exact") return null;
  const nom = beau(p[0]!.trim()).replace("-", "−"), carre = p[2] === "2" && !a.p.isZero() && !a.q.isZero(); return R("radicaux", `${nom} = ${ecrireR(r)}`, [`${nom} = ${p[2] ? beau(`(${ecrireR(a)})^${p[2]}`) : `(${ecrireR(a)}) ${p[3] === "+" ? "+" : p[3] === "-" ? "−" : "×"} (${ecrireR(b)})`}`, carre ? s.t("Identité remarquable : (A ± B)² = A² ± 2AB + B².", "(A ± B)² = A² ± 2AB + B².") : "", `${nom} = ${ecrireR(r)}`]);
};
export const LYCEE: readonly Solveur[] = [quadrique, reperage, distancePlan, triangleAngle, elevation, secteur, diophante, puissancesMod, deuxTermes, divisionFonction, equationTrigo, exposant, logs, deuxVariables, equaDiff, matricePlan, surds];
void nombre; void pEn;
