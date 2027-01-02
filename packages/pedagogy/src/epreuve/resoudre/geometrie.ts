/** Repère, triangles, angles, aires et volumes, trigonométrie. */
import { Q, type Real, beau, decQ, ecrirePoly, ecrireQ, ecrireR, enP, estDecimal, pgcd, ppcm } from "../formel";
import { type Corrige, type Solveur, type Sujet, cote, longueurs, nb, points } from "../extraire";
import { add, exact, mul, sqrt } from "../../numbers";

const rac = (q: Q): Real => sqrt(exact(q));
const carre = (q: Q) => q.mul(q);
const rond = (x: number, d = 2) => { const r = Math.round(x * 10 ** d) / 10 ** d; return r.toLocaleString("fr-FR", { maximumFractionDigits: d, useGrouping: false }).replace("-", "−"); };
/** « 7,5 » exact, ou « √52 ≈ 7,21 ». */
const mesure = (q2: Q): string => { const r = rac(q2); return r.kind === "exact" && r.q.isZero() ? (estDecimal(r.p) ? decQ(r.p) : ecrireQ(r.p)) : `${ecrireR(r)} ≈ ${rond(Math.sqrt(q2.toNumber()))}`; };
const pt = (c: readonly Q[]) => `(${c.map((x) => ecrireQ(x)).join(" ; ")})`;
const vec = (a: readonly Q[], b: readonly Q[]) => a.map((x, i) => b[i]!.sub(x));
const dot = (u: readonly Q[], v: readonly Q[]) => u.reduce((s, x, i) => s.add(x.mul(v[i]!)), Q.ZERO);
const n2 = (u: readonly Q[]) => dot(u, u);

const repere: Solveur = (s) => {
  const P = new Map([...points(s.e), ...points(s.q)]);
  if (P.size < 2 || /(affixe|complexe)/.test(`${s.pe}${s.pq}`)) return null;
  const pair = (re: RegExp) => { const m = re.exec(s.q); return m && P.has(m[1]!) && P.has(m[2]!) && m[1] !== m[2] ? [m[1]!, m[2]!] as const : null; };
  // Point inconnu d'un parallélogramme (rectangle, carré…) dont on connaît trois sommets.
  const quad = /\b([A-Z])([A-Z])([A-Z])([A-Z])\b(?=[^.]*(?:parallelogram|parallélogramme|carré|rectangle|losange|square|rhombus))/.exec(s.q);
  if (quad && /(coordonnees|coordinates|determin|find|trouv)/.test(s.pq)) {
    const S = quad.slice(1, 5), inc = S.filter((x) => !P.has(x));
    if (inc.length === 1 && S.every((x) => x === inc[0] || P.has(x))) {
      const i = S.indexOf(inc[0]!), a = P.get(S[(i + 3) % 4]!)!, o = P.get(S[(i + 2) % 4]!)!, b = P.get(S[(i + 1) % 4]!)!;
      const [av, op, ap] = [S[(i + 3) % 4]!, S[(i + 2) % 4]!, S[(i + 1) % 4]!];
      const D = a.map((x, k) => x.add(b[k]!).sub(o[k]!));
      return { competence: "vecteur-point", reponse: `${inc[0]}${pt(D)}`, etapes: [s.t(`${S.join("")} est un parallélogramme : vecteur ${av}${inc[0]} = vecteur ${op}${ap}.`, `${S.join("")} is a parallelogram: vector ${av}${inc[0]} = vector ${op}${ap}.`), `${op}${ap}${pt(vec(o, b))}`, `${inc[0]} = ${av} + ${op}${ap} = ${pt(D)}`] };
    }
  }
  if (P.size && /(milieu|mid ?-?point)/.test(s.pq)) {
    const p = pair(/(?:milieu|mid ?-?point)[^.;]*?\[?\(?([A-Z])([A-Z])\]?/);
    if (p) { const [a, b] = p.map((x) => P.get(x)!) as [Q[], Q[]], m = a.map((x, i) => x.add(b[i]!).div(Q.of(2))); return { competence: "distance-milieu", reponse: pt(m), etapes: [s.t("Le milieu a pour coordonnées la moyenne des coordonnées.", "The midpoint has the average of the coordinates."), `((${ecrireQ(a[0]!)} + ${enP(ecrireQ(b[0]!))})/2 ; (${ecrireQ(a[1]!)} + ${enP(ecrireQ(b[1]!))})/2) = ${pt(m)}`] }; }
  }
  if (/(equation|gradient|coefficient directeur|pente)/.test(s.pq) && !/(mediatrice|hauteur|mediane|cercle|parallele|perpendicul|tangente|circle|plan)/.test(s.pq)) {
    const p = pair(/(?:droite|line|through|passant par|joining)[^.;]*?\(?([A-Z])(?:\)?\s*(?:et|and)\s*)?\(?([A-Z])\)?(?![a-z])/);
    if (p && P.get(p[0])!.length === 2) {
      const a = P.get(p[0])!, b = P.get(p[1])!, u = vec(a, b), nom = `${p[0]}${p[1]}`;
      if (u.every((x) => x.isZero())) return null;
      if (u[0]!.isZero()) return { competence: "droite-lecture", reponse: `x = ${ecrireQ(a[0]!)}`, etapes: [s.t("Les deux points ont la même abscisse : la droite est verticale.", "Both points have the same x: the line is vertical."), `x = ${ecrireQ(a[0]!)}`] };
      const m = u[1]!.div(u[0]!), c = a[1]!.sub(m.mul(a[0]!));
      if (/(gradient|coefficient directeur|pente)/.test(s.pq) && !/equation/.test(s.pq)) return { competence: "droite-lecture", reponse: `m = ${ecrireQ(m)}`, etapes: [`m = (y_${p[1]} − y_${p[0]})/(x_${p[1]} − x_${p[0]})`, `m = ${enP(ecrireQ(u[1]!))}/${enP(ecrireQ(u[0]!))} = ${ecrireQ(m)}`] };
      // Forme cartésienne à coefficients entiers.
      let k = [u[1]!, u[0]!.neg(), u[0]!.mul(a[1]!).sub(u[1]!.mul(a[0]!))];
      const L = k.reduce((l, x) => ppcm(l, x.d), 1n), G = k.reduce((g, x) => pgcd(g, (x.n * L) / x.d), 0n), t0 = k.find((x) => !x.isZero())!;
      k = k.map((x) => x.mul(new Q((t0.sign() < 0 ? -1n : 1n) * L, G)));
      const terme = (q: Q, v: string, premier: boolean) => (q.isZero() ? "" : `${premier ? (q.sign() < 0 ? "−" : "") : q.sign() < 0 ? " − " : " + "}${v && q.mul(q).eq(Q.ONE) ? "" : ecrireQ(q.sign() < 0 ? q.neg() : q)}${v}`);
      const cart = `${terme(k[0]!, "x", true)}${terme(k[1]!, "y", k[0]!.isZero())}${terme(k[2]!, "", false)} = 0`, red = `y = ${ecrirePoly([c, m])}`;
      return { competence: "droite-lecture", reponse: /cartesienne/.test(s.pq) ? cart : `${red}, ${s.t("soit", "or")} ${cart}`, etapes: [s.t(`Vecteur directeur : ${nom}${pt(u)}.`, `Direction vector: ${nom}${pt(u)}.`), s.t(`Coefficient directeur : ${ecrireQ(m)}. La droite passe par ${p[0]}${pt(a)}.`, `Gradient: ${ecrireQ(m)}. The line passes through ${p[0]}${pt(a)}.`), red, cart] };
    }
  }
  if (!/(scalaire|scalar)/.test(s.pq) && (/(distances?|longueurs?|norme|length|nature .*triangle|perimetre)/.test(s.pq) || /calcul\w* [a-z]{2}\b/.test(s.pq))) {
    let ps = [...s.q.matchAll(/(?<![A-Za-z])([A-Z])([A-Z])(?![A-Za-z(])/g)].filter((m) => P.has(m[1]!) && P.has(m[2]!)).map((m) => [m[1]!, m[2]!] as const);
    const tri = /triangle ([A-Z])([A-Z])([A-Z])(?![A-Z])/.exec(s.q), nature = /nature/.test(s.pq) && tri && tri.slice(1).every((x) => P.has(x));
    if (nature) ps = [[tri[1]!, tri[2]!], [tri[2]!, tri[3]!], [tri[1]!, tri[3]!]];
    ps = [...new Map(ps.map((p) => [cote(...p), p])).values()];
    if (!ps.length || ps.length > 6 || (/vecteur/.test(s.pq) && !/(norme|distance)/.test(s.pq))) return null;
    const d = ps.map(([a, b]) => ({ a, b, q: n2(vec(P.get(a)!, P.get(b)!)), u: vec(P.get(a)!, P.get(b)!) }));
    const etapes = d.map((x) => `${x.a}${x.b} = √(${x.u.map((c) => `${enP(ecrireQ(c))}²`).join(" + ")}) = ${ecrireR(rac(x.q))}`);
    let rep = d.map((x) => `${x.a}${x.b} = ${ecrireR(rac(x.q))}`).join(" ; ");
    if (nature) {
      const [ab, bc, ac] = d.map((x) => x.q) as [Q, Q, Q], [A, B, C] = tri.slice(1) as [string, string, string];
      const rect = ab.add(bc).eq(ac) ? B : ab.add(ac).eq(bc) ? A : ac.add(bc).eq(ab) ? C : null, iso = ab.eq(bc) ? B : ab.eq(ac) ? A : bc.eq(ac) ? C : null, equi = ab.eq(bc) && bc.eq(ac);
      if (rect) etapes.push(s.t(`Le carré du plus grand côté est la somme des deux autres carrés : réciproque de Pythagore, angle droit en ${rect}.`, `The square of the longest side is the sum of the other two: right angle at ${rect}.`));
      const nat = equi ? s.t("équilatéral", "equilateral") : rect && iso ? s.t(`rectangle isocèle en ${rect}`, `right-angled and isosceles at ${rect}`) : rect ? s.t(`rectangle en ${rect}`, `right-angled at ${rect}`) : iso ? s.t(`isocèle en ${iso}`, `isosceles at ${iso}`) : s.t("quelconque", "scalene");
      rep += ` ; ${s.t("triangle", "triangle")} ${nat}`;
    }
    return { competence: "distance-milieu", reponse: rep, etapes: [s.t("Dans un repère orthonormé : AB = √((x_B − x_A)² + (y_B − y_A)²).", "AB = √((x_B − x_A)² + (y_B − y_A)²)."), ...etapes] };
  }
  if (/(vecteurs?|vectors?|scalaire|scalar)/.test(s.pq) && /(coordonnees|components|calcul|colineaires|orthogonaux|produit scalaire|scalar)/.test(s.pq)) {
    const ps = [...new Map([...s.q.matchAll(/(?<![A-Za-z])([A-Z])([A-Z])(?![A-Za-z(])/g)].filter((m) => P.has(m[1]!) && P.has(m[2]!)).map((m) => [m[1]! + m[2]!, [m[1]!, m[2]!] as const])).values()];
    if (!ps.length || ps.length > 4) return null;
    const vs = ps.map(([a, b]) => ({ nom: `${a}${b}`, u: vec(P.get(a)!, P.get(b)!) })), etapes = vs.map((v) => `${v.nom}${pt(v.u)}`), rep = [...etapes];
    if (vs.length === 2 && vs[0]!.u.length === 2) {
      const [u, v] = vs.map((x) => x.u) as [Q[], Q[]], ps1 = dot(u, v), det = u[0]!.mul(v[1]!).sub(u[1]!.mul(v[0]!));
      if (/(orthogona|scalaire|scalar|perpendicul)/.test(s.pq)) { etapes.push(`${vs[0]!.nom} · ${vs[1]!.nom} = ${enP(ecrireQ(u[0]!))} × ${enP(ecrireQ(v[0]!))} + ${enP(ecrireQ(u[1]!))} × ${enP(ecrireQ(v[1]!))} = ${ecrireQ(ps1)}`); rep.push(ps1.isZero() ? s.t("produit scalaire nul : vecteurs orthogonaux", "zero scalar product: perpendicular vectors") : s.t(`produit scalaire : ${ecrireQ(ps1)}`, `scalar product: ${ecrireQ(ps1)}`)); }
      if (/(colineaires|alignes|parallel|collinear)/.test(s.pq)) { etapes.push(`${enP(ecrireQ(u[0]!))} × ${enP(ecrireQ(v[1]!))} − ${enP(ecrireQ(u[1]!))} × ${enP(ecrireQ(v[0]!))} = ${ecrireQ(det)}`); rep.push(det.isZero() ? s.t("déterminant nul : vecteurs colinéaires", "parallel vectors") : s.t("déterminant non nul : vecteurs non colinéaires", "not parallel")); }
    }
    return { competence: /colineaires|alignes|collinear/.test(s.pq) ? "colinearite" : /scalaire|scalar|orthogonaux/.test(s.pq) ? "scalaire" : "vecteur-point", reponse: rep.join(" ; "), etapes };
  }
  return null;
};

type Tri = { sommets: string; droit: string };
function triangleRectangle(s: Sujet): Tri | null {
  const t = `${s.e}\n${s.q}`, r = [...t.matchAll(/(?:triangle\s+)?(?<![A-Za-z])([A-Z])([A-Z])([A-Z])(?![A-Za-z])[^.;]{0,50}?(?:rectangle|right[- ]angled?|droit)\s+(?:et isocèle\s+)?(?:en|at)\s+([A-Z])(?![A-Za-z])/g)];
  const u = new Map(r.filter((m) => m.slice(1, 4).includes(m[4]!)).map((m) => [[...m.slice(1, 4)].sort().join(""), { sommets: m.slice(1, 4).join(""), droit: m[4]! }]));
  if (u.size === 1) return [...u.values()][0]!;
  const a = /angle\s+([A-Z])([A-Z])([A-Z])\s*=\s*90/.exec(t);
  return !u.size && a ? { sommets: a.slice(1, 4).join(""), droit: a[2]! } : null;
}
const COUPLES: Record<string, string> = { "°": "°" };
const pythagore: Solveur = (s) => {
  const T = triangleRectangle(s);
  const m = /(?:calcul\w*|determin\w*|trouv\w*|find|quelle est|deduire|deduis|work out)[^.;]*?(?<![A-Za-z])\[?([A-Z])([A-Z])\]?(?![A-Za-z])/i.exec(s.q);
  if (!T || !m || /(angle|cos|sin|tan|aire|area|perimet|cercle|milieu|mediane|hauteur|bearing)/.test(s.pq)) return null;
  const [a, b] = [m[1]!, m[2]!];
  if (!T.sommets.includes(a) || !T.sommets.includes(b) || a === b) return null;
  const L = longueurs(`${s.e}\n${s.q}`), autres = T.sommets.replace(T.droit, ""), H = cote(autres[0]!, autres[1]!), c = cote(a, b), c1 = cote(T.droit, autres[0]!), c2 = cote(T.droit, autres[1]!);
  if (L.has(c) || (s.q.match(/(?<![A-Za-z])\[?[A-Z][A-Z]\]?(?![A-Za-z])/g) ?? []).length > 1 && /et|and/.test(s.pq)) return null;
  const au = [H, c1, c2].filter((x) => x !== c).map((x) => [x, L.get(x)] as const);
  if (au.some(([, l]) => !l) || new Set(au.map(([, l]) => l!.u)).size > 1) return null;
  const u = au[0]![1]!.u, [x, y] = au.map(([, l]) => l!.v) as [Q, Q], q = c === H ? carre(x).add(carre(y)) : carre(L.get(H)!.v).sub(carre(c === c1 ? L.get(c2)!.v : L.get(c1)!.v));
  if (q.sign() <= 0) return null;
  const nom = (k: string) => (k === c ? `${a}${b}` : k);
  const etapes = [s.t(`Le triangle ${T.sommets} est rectangle en ${T.droit} : d'après le théorème de Pythagore,`, `Triangle ${T.sommets} is right-angled at ${T.droit}. By Pythagoras' theorem,`), `${nom(H)}² = ${nom(c1)}² + ${nom(c2)}²`, c === H ? `${nom(c)}² = ${decQ(x)}² + ${decQ(y)}² = ${decQ(q)}` : `${nom(c)}² = ${decQ(L.get(H)!.v)}² − ${decQ(c === c1 ? L.get(c2)!.v : L.get(c1)!.v)}² = ${decQ(q)}`, `${nom(c)} = √${decQ(q)}${rac(q).kind === "exact" ? ` = ${mesure(q)}` : ` ≈ ${rond(Math.sqrt(q.toNumber()))}`} ${u}`];
  return { competence: "pythagore", reponse: `${a}${b} = ${mesure(q)} ${u}`.trim(), etapes };
};
/** Réciproque : « le triangle ABC est-il rectangle ? » avec trois longueurs. */
const reciproque: Solveur = (s) => {
  if (!/(est[- ]il rectangle|est rectangle|is right[- ]angled|nature du triangle|right-angled\?)/.test(s.pq)) return null;
  const m = /(?<![A-Za-z])([A-Z])([A-Z])([A-Z])(?![A-Za-z])/.exec(s.q), L = longueurs(`${s.e}\n${s.q}`);
  if (!m) return null;
  const S = m.slice(1, 4), cs = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => ({ k: cote(S[i!]!, S[j!]!), opp: S[3 - i! - j!]! })).map((x) => ({ ...x, l: L.get(x.k) }));
  if (cs.some((c) => !c.l) || new Set(cs.map((c) => c.l!.u)).size > 1) return null;
  cs.sort((a, b) => a.l!.v.cmp(b.l!.v));
  const [a, b, h] = cs as [typeof cs[0], typeof cs[0], typeof cs[0]], G = carre(h.l!.v), D = carre(a.l!.v).add(carre(b.l!.v)), ok = G.eq(D);
  return { competence: "pythagore", reponse: ok ? s.t(`oui, rectangle en ${h.opp}`, `yes, right-angled at ${h.opp}`) : s.t("non, il n'est pas rectangle", "no, it is not right-angled"), etapes: [s.t(`Le plus grand côté est ${h.k}.`, `The longest side is ${h.k}.`), `${h.k}² = ${decQ(G)}`, `${a.k}² + ${b.k}² = ${decQ(carre(a.l!.v))} + ${decQ(carre(b.l!.v))} = ${decQ(D)}`, ok ? s.t(`Les deux résultats sont égaux : le triangle est rectangle en ${h.opp}.`, `They are equal: the triangle is right-angled at ${h.opp}.`) : s.t("Les deux résultats sont différents : le triangle n'est pas rectangle.", "They differ: the triangle is not right-angled.")] };
};

const ANGLE = String.raw`(?:mes\s*)?(?:l'angle\s*)?(?:angle\s*)?([A-Z]{1,3})\u0302?\s*=\s*(\d+(?:[.,]\d+)?)\s*°`;
const anglesTriangle: Solveur = (s) => {
  const d = (x: string) => x.normalize("NFD"), t = d(`${s.e}\n${s.q}`), q = d(s.q);
  if (!/angle/.test(s.pq) || /(cercle|circle|cos|sin|tan|bearing|parallel|secante|quadrilat|inscrit)/.test(`${s.pe} ${s.pq}`)) return null;
  const m = /triangle\s+([A-Z])([A-Z])([A-Z])(?![A-Z])/.exec(t) ?? /(?<![A-Za-z])([A-Z])([A-Z])([A-Z])\s+(?:est|is)\s+(?:un|a)\s+triangle/.exec(t);
  const c = [...q.matchAll(/(?:angles?|mes)\s*([A-Z]{1,3})\u0302?(?![a-zA-Z])/g)].pop();
  if (!m || !c) return null;
  const S = m.slice(1, 4), som = (x: string) => (x.length === 1 ? x : x[1]!), A = new Map<string, Q>();
  for (const r of t.matchAll(new RegExp(ANGLE, "g"))) if (S.includes(som(r[1]!)) && (r[1]!.length === 1 || [...r[1]!].every((x) => S.includes(x)))) A.set(som(r[1]!), nb(r[2]!));
  const v = som(c[1]!), rect = triangleRectangle(s);
  if (rect) A.set(rect.droit, Q.of(90));
  if (!S.includes(v) || A.has(v) || A.size !== 2) return null;
  const r = [...A.values()].reduce((x, y) => x.sub(y), Q.of(180));
  if (r.sign() <= 0) return null;
  return { competence: "angles", reponse: `${decQ(r)}°`, etapes: [s.t("La somme des angles d'un triangle est 180°.", "The angles of a triangle add up to 180°."), `180 − ${[...A.values()].map(decQ).join(" − ")} = ${decQ(r)}`] };
};
/** Angle inscrit et angle au centre qui interceptent le même arc. */
const angleCercle: Solveur = (s) => {
  const t = `${s.e}\n${s.q}`;
  if (!/(cercle|circle)/i.test(t)) return null;
  const O = /(?:centre|center)\s+([A-Z])(?![A-Za-z])/.exec(t)?.[1], c = /angle\s*([A-Z])([A-Z])([A-Z])(?![A-Z])/.exec(s.q);
  if (!O || !c) return null;
  const A = [...t.matchAll(/(?<![A-Za-z])([A-Z])([A-Z])([A-Z])\s*=\s*(\d+(?:[.,]\d+)?)\s*°/g)];
  if (A.length !== 1) return null;
  const [x, y, z] = A[0]!.slice(1, 4) as [string, string, string], v = nb(A[0]![4]!), [a, b, d] = c.slice(1, 4) as [string, string, string], memes = (p: string, q: string) => cote(a, d) === cote(p, q);
  if (/reflex|arc mineur|minor arc/.test(s.pq + s.pe)) return null;
  if (y === O && b !== O && memes(x, z)) { if (v.cmp(Q.of(180)) >= 0) return null; const r = v.div(Q.of(2)); return { competence: "angle-cercle", reponse: `${decQ(r)}°`, etapes: [s.t(`L'angle inscrit ${a}${b}${d} et l'angle au centre ${x}${y}${z} interceptent le même arc.`, `Angle ${a}${b}${d} at the circumference and angle ${x}${y}${z} at the centre stand on the same arc.`), s.t("L'angle inscrit vaut la moitié de l'angle au centre.", "The angle at the circumference is half the angle at the centre."), `${decQ(v)} ÷ 2 = ${decQ(r)}°`] }; }
  if (b === O && y !== O && memes(x, z)) { const r = v.mul(Q.of(2)); return { competence: "angle-cercle", reponse: `${decQ(r)}°`, etapes: [s.t("L'angle au centre vaut le double de l'angle inscrit qui intercepte le même arc.", "The angle at the centre is twice the angle at the circumference on the same arc."), `${decQ(v)} × 2 = ${decQ(r)}°`] }; }
  // Triangle isocèle OAB : deux rayons.
  if (y === O && (a === O || d === O) && b !== O && [x, z].includes(b) && [x, z].includes(a === O ? d : a) && b !== (a === O ? d : a)) { const r = Q.of(180).sub(v).div(Q.of(2)); if (r.sign() <= 0) return null; return { competence: "angle-cercle", reponse: `${decQ(r)}°`, etapes: [s.t(`${O}${x} = ${O}${z} (deux rayons) : le triangle ${x}${O}${z} est isocèle en ${O}.`, `${O}${x} = ${O}${z} (radii): triangle ${x}${O}${z} is isosceles.`), `(180 − ${decQ(v)}) ÷ 2 = ${decQ(r)}°`] }; }
  return null;
};
/** Échelle contre un mur, angle d'élévation : un angle et un côté donnés dans une phrase. */
const trigoConcrete: Solveur = (s) => {
  const t = `${s.pe}\n${s.pq}`, m = /(?:echelle|ladder)[^.;]{0,40}?(\d+(?:[.,]\d+)?) ?(m|metres?)\b/.exec(t), a = /angle (?:de|of) (\d+) ?°?(?: ?degrees)? (?:avec|with) (?:le sol|the ground|l'horizontale|the horizontal|le mur|the wall)/.exec(t);
  if (!m || !a || !/(hauteur|how high|height|distance)/.test(s.pq)) return null;
  const L = nb(m[1]!), x = Number(a[1]), mur = /mur|wall$/.test(a[0]!), haut = /(hauteur|high|height)/.test(s.pq), sin = haut !== mur;
  if (!haut && !/(pied|foot|du mur|from the wall)/.test(s.pq)) return null;
  const ex = exacte(sin ? "sin" : "cos", x), v = ex ? mul(exact(L), ex) : null, ap = L.toNumber() * (sin ? Math.sin : Math.cos)((x * Math.PI) / 180);
  const r = v && v.kind === "exact" && v.q.isZero() ? decQ(v.p) : v ? `${ecrireR(v)} ≈ ${rond(ap)}` : `≈ ${rond(ap)}`;
  return { competence: "trigo-rapport", reponse: `${r} m`, etapes: [s.t("L'échelle, le mur et le sol forment un triangle rectangle dont l'échelle est l'hypoténuse.", "The ladder, the wall and the ground make a right-angled triangle with the ladder as hypotenuse."), `${sin ? "sin" : "cos"} ${x}° = ${s.t(haut ? "hauteur" : "distance", haut ? "height" : "distance")} ÷ ${decQ(L)}`, `${decQ(L)} × ${sin ? "sin" : "cos"} ${x}° = ${r} m`] };
};
const trigoTriangle: Solveur = (s) => {
  const T = triangleRectangle(s);
  if (!T || !/(calcul|determin|find|trouv|deduire)/.test(s.pq)) return null;
  const L = longueurs(`${s.e}\n${s.q}`), t = `${s.e}\n${s.q}`.normalize("NFD"), au = [...T.sommets].filter((x) => x !== T.droit) as [string, string], H = cote(...au);
  const m = /\b(cos|sin|tan)\s*\(?\s*(?:de\s+l'angle\s+)?([A-Z]{1,3})\u0302?/.exec(s.q.normalize("NFD"));
  const sommet = (x: string) => (x.length === 1 ? x : x[1]!);
  const lon = (k: string): Q | null => { if (L.has(k)) return L.get(k)!.v; const o = [H, cote(T.droit, au[0]), cote(T.droit, au[1])], x = o.filter((y) => y !== k); if (!x.every((y) => L.has(y))) return null; const q = k === H ? carre(L.get(x[0]!)!.v).add(carre(L.get(x[1]!)!.v)) : carre(L.get(H)!.v).sub(carre(L.get(x.find((y) => y !== H)!)!.v)); const r = q.sign() > 0 ? rac(q) : null; return r && r.kind === "exact" && r.q.isZero() ? r.p : null; };
  if (m && au.includes(sommet(m[2]!) as never)) {
    const S = sommet(m[2]!), autre = au.find((x) => x !== S)!, adj = lon(cote(S, T.droit)), opp = lon(cote(autre, T.droit)), h = lon(H);
    const f = [...new Set([...s.q.matchAll(/\b(cos|sin|tan)\b/g)].map((x) => x[1]!))], r: Record<string, [Q | null, Q | null, string]> = { cos: [adj, h, `${S}${T.droit}/${S}${autre}`], sin: [opp, h, `${autre}${T.droit}/${S}${autre}`], tan: [opp, adj, `${autre}${T.droit}/${S}${T.droit}`] };
    if (f.some((x) => !r[x]![0] || !r[x]![1])) return null;
    const ls = f.map((x) => `${x} ${S} = ${ecrireQ(r[x]![0]!.div(r[x]![1]!))}`);
    return { competence: "trigo-rapport", reponse: ls.join(" ; "), etapes: f.map((x) => `${x} ${S} = ${r[x]![2]} = ${decQ(r[x]![0]!)}/${decQ(r[x]![1]!)} = ${ecrireQ(r[x]![0]!.div(r[x]![1]!))}`) };
  }
  // Un angle aigu et un côté : on calcule un autre côté.
  const A = [...t.matchAll(new RegExp(ANGLE, "g"))].filter((x) => au.includes(sommet(x[1]!) as never)), c = /(?:calcul\w*|determin\w*|find|trouv\w*)[^.;]*?\[?([A-Z])([A-Z])\]?(?![A-Za-z])/i.exec(s.q);
  if (A.length !== 1 || !c || L.size !== 1) return null;
  const S = sommet(A[0]![1]!), ang = Number(A[0]![2]!.replace(",", ".")), autre = au.find((x) => x !== S)!, [k0, l0] = [...L][0]!, k = cote(c[1]!, c[2]!), role = (x: string) => (x === H ? "h" : x === cote(S, T.droit) ? "a" : x === cote(autre, T.droit) ? "o" : ""), de = role(k0), vers = role(k);
  if (!de || !vers || de === vers) return null;
  const fn = [de, vers].includes("h") ? ([de, vers].includes("a") ? "cos" : "sin") : "tan", rad = (ang * Math.PI) / 180, val = { cos: Math.cos, sin: Math.sin, tan: Math.tan }[fn](rad), num = fn === "tan" ? "o" : fn === "cos" ? "a" : "o", x = l0.v.toNumber(), fois = vers === num, r = fois ? x * val : x / val;
  const nm = (z: string) => (z === "h" ? `${S}${autre}` : z === "a" ? `${S}${T.droit}` : `${autre}${T.droit}`);
  return { competence: "trigo-rapport", reponse: `${c[1]}${c[2]} ≈ ${rond(r)} ${l0.u}`.trim(), etapes: [`${fn} ${S} = ${nm(num)}/${nm(fn === "tan" ? "a" : "h")}`, `${nm(vers)} = ${decQ(l0.v)} ${fois ? "×" : "÷"} ${fn} ${rond(ang)}° ≈ ${rond(r)} ${l0.u}`] };
};

// ───────── trigonométrie exacte ─────────

const R3 = sqrt(exact(Q.of(3))), R2 = sqrt(exact(Q.of(2))), demi = exact(new Q(1n, 2n));
function exacte(f: "cos" | "sin" | "tan", deg: number): Real | null {
  let d = ((deg % 360) + 360) % 360;
  if (f === "sin") { d = (90 - d + 720) % 360; return exacte("cos", d); }
  if (f === "tan") { const c = exacte("cos", d), sn = exacte("sin", d); if (!c || !sn || (c.kind === "exact" && c.p.isZero() && c.q.isZero())) return null; const t: Record<number, Real> = { 0: exact(Q.ZERO), 45: exact(Q.ONE), 60: R3, 30: mul(R3, exact(new Q(1n, 3n))), 90: exact(Q.ZERO) }; const b = d % 180, k = b > 90 ? 180 - b : b; const v = t[k]; return v ? mul(v, exact(Q.of(b > 90 ? -1 : 1))) : null; }
  const T: Record<number, Real> = { 0: exact(Q.ONE), 30: mul(R3, demi), 45: mul(R2, demi), 60: demi, 90: exact(Q.ZERO) };
  const k = d > 180 ? 360 - d : d, v = T[k > 90 ? 180 - k : k];
  return v ? (k > 90 ? mul(v, exact(Q.of(-1))) : v) : null;
}
const trigoExacte: Solveur = (s) => {
  if (!/(valeurs? exactes?|exact value|calcul|donner|evaluate|find)/.test(s.pq) || /(resou|solve|triangle)/.test(s.pq)) return null;
  const l = [...s.q.matchAll(/\b(cos|sin|tan)\s*\(?\s*(-)?\s*(?:(\d+)\s*(°)|(\d+)?\s*π\s*(?:\/\s*(\d+))?)\s*\)?/g)];
  if (!l.length || l.length > 4 || /(hauteur|distance|height|longueur)/.test(s.pq) || /(cos|sin|tan)[^=]{0,14}=\s*[-√\d]/.test(s.q) || /[+×]\s*(cos|sin|tan|√|\d)/.test(s.q) || /\bx\b/.test(s.q)) return null;
  const out = l.map((m) => { const d = (m[2] ? -1 : 1) * (m[4] ? Number(m[3]) : (Number(m[5] ?? 1) * 180) / Number(m[6] ?? 1)), v = exacte(m[1] as "cos", d); return v && { t: m[0].trim().replace("-", "−"), d, v }; });
  if (out.some((x) => !x)) return null;
  const R = out as { t: string; d: number; v: Real }[];
  return { competence: "valeurs-trigo", reponse: R.map((x) => `${x.t} = ${ecrireR(x.v)}`).join(" ; "), etapes: R.map((x) => { const p = ((x.d % 360) + 360) % 360, q = p > 180 ? p - 360 : p, ref = Math.abs(q) > 90 ? 180 - Math.abs(q) : Math.abs(q); return s.t(`${x.t} : l'angle se place à ${q}° sur le cercle ; angle de référence ${ref}°, puis on lit le signe. ${x.t} = ${ecrireR(x.v)}`.replace(/(?<= )-/g, "−"), `${x.t}: the angle is at ${q}° on the circle; reference angle ${ref}°, then read the sign. ${x.t} = ${ecrireR(x.v)}`.replace(/(?<= )-/g, "−")); }) };
};
const radians: Solveur = (s) => {
  if (!/(radian|en degres?|in(to)? degrees)/.test(s.pq) || /(soit k|= ?k ?π|arc|secteur|sector|triangle|kπ)/.test(s.pq)) return null;
  const d = [...s.q.matchAll(/(\d+(?:[.,]\d+)?)\s*°/g)], r = [...s.q.matchAll(/(\d+)?\s*π\s*\/\s*(\d+)/g)];
  if (d.length && !r.length && /radian/.test(s.pq)) { const v = d.map((m) => ({ a: m[1]!, q: nb(m[1]!).div(Q.of(180)) })); const f = (q: Q) => `${q.n === 1n ? "" : q.n}π${q.d === 1n ? "" : `/${q.d}`}`; return { competence: "radians", reponse: v.map((x) => `${x.a}° = ${f(x.q)}`).join(" ; "), etapes: [s.t("180° correspondent à π radians : on multiplie par π/180.", "180° is π radians: multiply by π/180."), ...v.map((x) => `${x.a} × π/180 = ${f(x.q)}`)] }; }
  if (r.length && !d.length && /degre/.test(s.pq)) { const v = r.map((m) => ({ t: m[0].trim(), q: Q.of(180 * Number(m[1] ?? 1)).div(Q.of(Number(m[2]))) })); return { competence: "radians", reponse: v.map((x) => `${x.t} = ${decQ(x.q)}°`).join(" ; "), etapes: [s.t("π radians correspondent à 180°.", "π radians is 180°."), ...v.map((x) => `${x.t.replace("π", "× 180").replace(/^× /, "")} = ${decQ(x.q)}°`)] }; }
  return null;
};
/** Une ligne trigonométrique et un quadrant : on en déduit les autres. */
const autresLignes: Solveur = (s) => {
  const t = `${s.e}\n${s.q}`, m = /\b(cos|sin)\s*\(?\s*([xαθa])\s*\)?\s*=\s*(-?\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/.exec(t);
  const iv = /([[\]])\s*(-)?\s*(\d*)\s*(π)?(?:\s*\/\s*(\d+))?\s*;\s*(-)?\s*(\d*)\s*(π)?(?:\s*\/\s*(\d+))?\s*[[\]]/.exec(t);
  if (!m || !iv || !/(calcul|deduire|determin|find)/.test(s.pq) || !/(cos|sin|tan)/.test(s.pq)) return null;
  const b = (sg?: string, k?: string, p?: string, d?: string) => (sg ? -1 : 1) * (p ? Number(k || 1) : 0) / Number(d || 1), lo = b(iv[2], iv[3], iv[4], iv[5]), hi = b(iv[6], iv[7], iv[8], iv[9]);
  if (hi - lo > 1 + 1e-9 || hi <= lo) return null;
  const v = nb(m[3]!), f = m[1]!, g = f === "cos" ? "sin" : "cos", x = m[2]!, mid = ((lo + hi) / 2) * Math.PI;
  const deb = (g === "cos" ? Math.cos : Math.sin)(lo * Math.PI + 1e-6), fin = (g === "cos" ? Math.cos : Math.sin)(hi * Math.PI - 1e-6), sg = (g === "cos" ? Math.cos : Math.sin)(mid) < 0 ? -1 : 1;
  if (deb * fin < 0) return null;
  const c2 = Q.ONE.sub(carre(v)); if (c2.sign() < 0) return null;
  const w = mul(rac(c2), exact(Q.of(sg))), tan = f === "sin" ? (w.kind === "exact" && !(w.p.isZero() && w.q.isZero()) ? divR(exact(v), w) : null) : divR(w, exact(v));
  const etapes = [s.t(`cos²${x} + sin²${x} = 1, donc ${g}²${x} = 1 − (${ecrireQ(v)})² = ${ecrireQ(c2)}.`, `cos²${x} + sin²${x} = 1, so ${g}²${x} = 1 − (${ecrireQ(v)})² = ${ecrireQ(c2)}.`), s.t(`Sur l'intervalle donné, ${g} ${x} est ${sg < 0 ? "négatif" : "positif"} : ${g} ${x} = ${ecrireR(w)}.`, `On the given interval ${g} ${x} is ${sg < 0 ? "negative" : "positive"}: ${g} ${x} = ${ecrireR(w)}.`)];
  const avecTan = /tan/.test(s.pq) && tan;
  if (avecTan) etapes.push(`tan ${x} = sin ${x} / cos ${x} = ${ecrireR(tan)}`);
  return { competence: "cercle-trigo", reponse: `${g} ${x} = ${ecrireR(w)}${avecTan ? ` ; tan ${x} = ${ecrireR(tan)}` : ""}`, etapes };
};
import { div as divR } from "../../numbers";
void add; void COUPLES; void beau;

/** Barycentre : ligne de niveau ‖aMA + bMB + cMC‖ = k. */
const niveauBary: Solveur = (s) => {
  const m = /\|\|\s*((?:[+-]?\s*\d*\s*M[A-Z]\s*)+)\|\|\s*=\s*(\d+(?:[.,]\d+)?)\s*(cm)?/.exec(s.q);
  if (!m) return null;
  const cs = [...m[1]!.replace(/\s/g, "").matchAll(/([+-]?)(\d*)M([A-Z])/g)].map((x) => [x[3]!, (x[1] === "-" ? -1 : 1) * Number(x[2] || 1)] as const), S = cs.reduce((a, [, k]) => a + k, 0);
  if (S === 0) return null;
  const G = /\b([A-Z]) (?:le |the )?bary/.exec(`${s.e} ${s.q}`)?.[1] ?? "G", r = nb(m[2]!).div(Q.of(Math.abs(S)));
  return { competence: "barycentre", reponse: s.t(`cercle de centre ${G} et de rayon ${decQ(r)} ${m[3] ?? ""}`, `circle, centre ${G}, radius ${decQ(r)} ${m[3] ?? ""}`).trim(), etapes: [s.t(`${G} est le barycentre de ${cs.map(([p, k]) => `(${p}, ${k})`).join(", ")} : la somme des coefficients est ${S}.`, `${G} is the barycentre of ${cs.map(([p, k]) => `(${p}, ${k})`).join(", ")}: the weights add up to ${S}.`), s.t(`Le vecteur de l'énoncé est égal à ${S} vecteur M${G}.`, `The given vector equals ${S} times vector M${G}.`), `${Math.abs(S)} × M${G} = ${m[2]}, ${s.t("donc", "so")} M${G} = ${decQ(r)}`] };
};
export const GEOMETRIE: readonly Solveur[] = [niveauBary, repere, trigoTriangle, pythagore, reciproque, angleCercle, anglesTriangle, trigoConcrete, trigoExacte, radians, autresLignes];
export type { Corrige };
