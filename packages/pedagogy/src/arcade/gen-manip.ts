/**
 * Jeux de manipulation du lycée : on ne tape pas la réponse, on la construit.
 * L'élève façonne une droite ou une parabole, fait pivoter une tangente, pose
 * un intervalle sur la droite graduée, place des points sur le cercle
 * trigonométrique ou monte des barres. Le serveur corrige la position des
 * pièces (boards.ts), en calcul exact.
 *
 * Chaque variante travaille une compétence déjà au programme de la classe
 * (MANIP_BASE) : la maîtrise gagnée ici compte pour le chapitre.
 */
import { Q } from "../numbers";
import { type Coeffs, type IntervalPart, curveOf, curveText, intervalText, radText, segOf, valueAt } from "../boards";
import type { AnswerSpec } from "../validate";
import { type Body, type Ctx, type Gen, type Rng, distinct, formatQ, gcd, poly, q, z } from "./core";
import type { BaseName } from "./registry";

type P = { x: number; y: number };
const G6 = { xmin: -6, xmax: 6, ymin: -6, ymax: 6 };
const S = (x: Q) => x.toString();
const fq = (x: Q) => formatQ(x);
const pt = (p: P, c: Ctx) => (c.l === "en" ? `(${z(p.x)}, ${z(p.y)})` : `(${z(p.x)} ; ${z(p.y)})`);
const fx = (cs: Coeffs) => curveText(cs).replace(/^y =/, "f(x) =");
const coeffs = (c0: Q | number, c1: Q | number, c2: Q | number = 0): Coeffs => [c0, c1, c2].map((x) => (typeof x === "number" ? q(x) : x)) as Coeffs;
/** a(x − h)² + k */
const vertexForm = (a: Q, h: number, k: number): Coeffs => coeffs(a.mul(q(h * h)).add(q(k)), a.mul(q(-2 * h)), a);

/** Points à coordonnées entières de la courbe, dans la grille. */
function lattice(c: Coeffs, g = G6): P[] {
  const out: P[] = [];
  for (let x = g.xmin; x <= g.xmax; x++) { const y = valueAt(c, q(x)); if (y.isInteger() && y.cmp(q(g.ymin)) >= 0 && y.cmp(q(g.ymax)) <= 0) out.push({ x, y: Number(y.n) }); }
  return out;
}
const same = (a: Coeffs, b: Coeffs) => a.every((x, i) => x.eq(b[i]!));
/** Poignées de départ : une courbe valide de la famille, qui n'est pas déjà la réponse. */
function startFor(r: Rng, family: "line" | "parabola", avoid: (c: Coeffs) => boolean, first?: P): [P, P] {
  for (let i = 0; i < 400; i++) {
    const a: P = first ?? { x: r.int(-4, 4), y: r.int(-4, 4) }, b: P = { x: a.x + r.pick([-3, -2, 2, 3]), y: a.y + r.pick([-3, -2, -1, 1, 2, 3]) };
    if (Math.abs(b.x) > 6 || Math.abs(b.y) > 6) continue;
    const cv = curveOf(family, [a, b]);
    if (typeof cv !== "string" && !avoid(cv)) return [a, b];
  }
  throw new Error("départ introuvable");
}
type CurveOpts = { family: "line" | "parabola"; target: Coeffs; d: number; backdrop?: Coeffs | Q[]; marks?: (P & { label: string })[]; lockAt?: P };
function curveSpec(r: Rng, o: CurveOpts): { input: "curve"; spec: AnswerSpec } {
  const start = startFor(r, o.family, (cv) => same(cv, o.target), o.lockAt);
  return {
    input: "curve",
    spec: {
      type: "CURVE", family: o.family, grid: G6, start, lockFirst: !!o.lockAt, readout: o.d === 1,
      backdrop: o.backdrop ? [o.backdrop.map(S)] : [], marks: o.marks ?? [], target: { kind: "equals", coeffs: o.target.map(S) },
    },
  };
}
/** Deux points de la droite y = mx + p à proposer dans la correction. */
function twoPoints(t: Coeffs): [P, P] {
  const pts = lattice(t);
  if (pts.length < 2) throw new Error("droite hors grille");
  const zero = pts.find((p) => p.x === 0) ?? pts[0]!;
  return [zero, pts.filter((p) => p !== zero).sort((a, b) => Math.abs(a.x - zero.x) - Math.abs(b.x - zero.x))[0]!];
}
const slopeWords = (m: Q, c: Ctx) => {
  const run = Number(m.d), rise = Number(m.n);
  return c.t(`quand x augmente de ${run}, y ${rise > 0 ? "monte" : "descend"} de ${Math.abs(rise)}`, `when x goes up by ${run}, y goes ${rise > 0 ? "up" : "down"} by ${Math.abs(rise)}`);
};

// ───────── intervalles ─────────

type Bd = Q | null;
const part = (lo: Bd, loC: boolean, hi: Bd, hiC: boolean): IntervalPart => ({ lo: lo ? S(lo) : "-inf", hi: hi ? S(hi) : "+inf", loClosed: !!lo && loC, hiClosed: !!hi && hiC });
const ivText = (ps: IntervalPart[], c: Ctx) => intervalText(ps.map(segOf), c.l === "en");
function intervalSpec(ps: IntervalPart[], min: number, max: number, ticks = 1): { input: "interval"; spec: AnswerSpec } {
  return { input: "interval", spec: { type: "INTERVAL", axis: { min, max, ticks }, expected: ps } };
}
/** Axe centré sur les valeurs utiles, 12 à 16 unités. */
function axisAround(vals: number[]): [number, number] {
  const lo = Math.floor(Math.min(...vals)) - 3, hi = Math.ceil(Math.max(...vals)) + 3;
  const pad = Math.max(0, 12 - (hi - lo));
  return [lo - Math.floor(pad / 2), hi + Math.ceil(pad / 2)];
}
const strict = (rel: string) => rel === "<" || rel === ">";

// ───────── cercle ─────────

const anglesSpec = (degs: number[], step: 15 | 30 | 45, many: boolean): { input: "angles"; spec: AnswerSpec } => ({ input: "angles", spec: { type: "ANGLES", step, expected: [...degs].sort((a, b) => a - b), many } });
const norm = (deg: number) => ((deg % 360) + 360) % 360;
/** Réel associé, écrit en fraction de π (négatif possible). */
const rad = (deg: number) => (deg < 0 ? `−${radText(-deg)}` : radText(deg));
const COSV: Record<string, number[]> = { "1": [0], "√3/2": [30, 330], "√2/2": [45, 315], "1/2": [60, 300], "0": [90, 270], "−1/2": [120, 240], "−√2/2": [135, 225], "−√3/2": [150, 210], "−1": [180] };
const SINV: Record<string, number[]> = { "1": [90], "√3/2": [60, 120], "√2/2": [45, 135], "1/2": [30, 150], "0": [0, 180], "−1/2": [210, 330], "−√2/2": [225, 315], "−√3/2": [240, 300], "−1": [270] };

// ───────── barres ─────────

const SUB = (n: number) => [...String(n)].map((x) => "₀₁₂₃₄₅₆₇₈₉"[Number(x)]).join("");
function barsSpec(labels: string[], values: number[], given: boolean[], step = 1): { input: "bars"; spec: AnswerSpec } {
  const lo = Math.min(0, ...values), hi = Math.max(...values);
  const min = Math.floor(lo / step) * step - (lo < 0 ? step : 0);
  const top = Math.max(Math.ceil(hi / step) * step, Math.min(Math.ceil((hi + Math.max(step, Math.ceil((hi - min) * 0.1))) / step) * step, min + 40 * step));
  return { input: "bars", spec: { type: "BARS", labels, expected: values, given, min, max: top, step } };
}
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const C = (n: number, k: number) => fact(n) / fact(k) / fact(n - k);

const affineText = (m: Q, p: number, constantFirst: boolean) => {
  const am = m.sign() < 0 ? m.neg() : m, mx = am.eq(q(1)) ? "x" : `${am.d === 1n ? fq(am) : `(${fq(am)})`}x`;
  if (!constantFirst || p === 0) return curveText(coeffs(p, m));
  return `y = ${z(p)} ${m.sign() > 0 ? "+" : "−"} ${mx}`;
};

export const manip = {
  /** Tracer la droite d'une fonction affine en plaçant deux de ses points. */
  "manip-droite": (r, d, c) => {
    let m: Q, p: number, t: Coeffs;
    do {
      m = d === 3 ? (() => { const den = r.pick([2, 3]); return q(r.pick([-3, -2, -1, 1, 2, 3].filter((n) => gcd(n, den) === 1)), den); })() : q(r.nz(d === 1 ? -2 : -3, d === 1 ? 2 : 3));
      p = r.int(d === 1 ? -3 : -4, d === 1 ? 3 : 4);
      t = coeffs(p, m);
    } while (lattice(t).length < 2);
    const [A, B] = twoPoints(t), eqText = affineText(m, p, d >= 2 && r.int(0, 2) === 0);
    return {
      statement: c.t(`Trace la droite d'équation ${eqText}.`, `Draw the line ${eqText}.`),
      question: c.t("Déplace les deux points pour que la droite soit la bonne.", "Drag the two points until the line is right."),
      ...curveSpec(r, { family: "line", target: t, d }),
      solution: [
        c.t(`L'ordonnée à l'origine est ${z(p)} : la droite passe par ${pt({ x: 0, y: p }, c)}.`, `The y-intercept is ${z(p)}: the line goes through ${pt({ x: 0, y: p }, c)}.`),
        c.t(`La pente est ${fq(m)} : ${slopeWords(m, c)}.`, `The gradient is ${fq(m)}: ${slopeWords(m, c)}.`),
        c.t(`Par exemple ${pt(A, c)} et ${pt(B, c)}.`, `For example ${pt(A, c)} and ${pt(B, c)}.`),
      ],
      hints: [
        c.t("Commence par le point de l'axe des ordonnées : il se lit dans le nombre seul.", "Start with the point on the y-axis: it is the number on its own."),
        c.t("La pente dit de combien y change quand x avance d'un cran.", "The gradient tells you how much y changes when x moves one step."),
      ],
    } satisfies Body;
  },

  /** Parallèle (ou perpendiculaire) à une droite donnée, passant par un point. */
  "manip-parallele": (r, d, c) => {
    for (;;) {
      const m0 = d === 3 ? q(r.pick([1, -1, 2, -2]), r.pick([1, 2])) : q(r.nz(-2, 2)), p0 = r.int(-3, 3);
      const perp = d === 3, M = perp ? q(-1).div(m0) : m0;
      const A: P = { x: r.int(-4, 4), y: r.int(-4, 4) };
      const t = coeffs(q(A.y).sub(M.mul(q(A.x))), M);
      if (valueAt(coeffs(p0, m0), q(A.x)).eq(q(A.y)) || lattice(t).length < 2 || !t[0].isInteger()) continue;
      const dText = curveText(coeffs(p0, m0)), B = lattice(t).find((b) => b.x !== A.x)!;
      return {
        statement: c.t(`La droite (d) a pour équation ${dText}. Le point A${pt(A, c)} est marqué.`, `Line (d) has equation ${dText}. Point A${pt(A, c)} is marked.`),
        question: perp ? c.t("Trace la droite perpendiculaire à (d) qui passe par A.", "Draw the line through A perpendicular to (d).") : c.t("Trace la droite parallèle à (d) qui passe par A.", "Draw the line through A parallel to (d)."),
        ...curveSpec(r, { family: "line", target: t, d, backdrop: coeffs(p0, m0), marks: [{ ...A, label: "A" }] }),
        solution: [
          perp ? c.t(`Deux droites perpendiculaires ont des pentes de produit −1 : m′ = −1 ÷ ${fq(m0)} = ${fq(M)}.`, `Perpendicular lines have gradients whose product is −1: m′ = −1 ÷ ${fq(m0)} = ${fq(M)}.`) : c.t(`Deux droites parallèles ont la même pente : ${fq(M)}.`, `Parallel lines have the same gradient: ${fq(M)}.`),
          c.t(`Elle passe par A : ${curveText(t)}.`, `It goes through A: ${curveText(t)}.`),
          c.t(`Par exemple A${pt(A, c)} et ${pt(B, c)}.`, `For example A${pt(A, c)} and ${pt(B, c)}.`),
        ],
        hints: [perp ? c.t("Pentes perpendiculaires : m × m′ = −1.", "Perpendicular gradients: m × m′ = −1.") : c.t("Parallèles : même pente, autre ordonnée à l'origine.", "Parallel: same gradient, different intercept."), c.t("Pose une poignée sur A, puis règle la pente avec l'autre.", "Put one handle on A, then set the gradient with the other.")],
      } satisfies Body;
    }
  },

  /** Façonner la parabole y = a(x − h)² + k : sommet, puis ouverture. */
  "manip-parabole": (r, d, c) => {
    const a = d === 1 ? q(r.pick([1, -1])) : d === 2 ? q(r.pick([1, -1, 2, -2])) : r.pick([q(1, 2), q(-1, 2), q(2), q(-2), q(3), q(-3)]);
    const h = r.int(-3, 3), k = r.int(-3, 3), t = vertexForm(a, h, k), step = Number(a.d), P2 = { x: h + step, y: k + Number(a.n) * step };
    const up = a.sign() > 0;
    return {
      statement: c.t(`Voici la fonction ${fx(t)}.`, `Here is the function ${fx(t)}.`),
      question: c.t("Place le sommet, puis règle l'ouverture : la parabole doit être celle de f.", "Place the vertex, then set the width: the parabola must be the graph of f."),
      ...curveSpec(r, { family: "parabola", target: t, d }),
      solution: [
        c.t(`Sous la forme a(x − h)² + k, le sommet est (h ; k) : ici ${pt({ x: h, y: k }, c)}.`, `In the form a(x − h)² + k the vertex is (h, k): here ${pt({ x: h, y: k }, c)}.`),
        c.t(`a = ${fq(a)} : elle s'ouvre vers le ${up ? "haut" : "bas"} ; à ${step} carreau${step > 1 ? "x" : ""} du sommet, elle ${up ? "monte" : "descend"} de ${Math.abs(Number(a.n)) * step}.`, `a = ${fq(a)}: it opens ${up ? "upwards" : "downwards"}; ${step} square${step > 1 ? "s" : ""} from the vertex it goes ${up ? "up" : "down"} by ${Math.abs(Number(a.n)) * step}.`),
        c.t(`Sommet ${pt({ x: h, y: k }, c)}, second point ${pt(P2, c)}.`, `Vertex ${pt({ x: h, y: k }, c)}, second point ${pt(P2, c)}.`),
      ],
      hints: [c.t("Dans (x − 2)², le sommet est en x = 2 ; dans (x + 2)², en x = −2.", "In (x − 2)² the vertex is at x = 2; in (x + 2)², at x = −2."), c.t("Le signe de a dit si la parabole s'ouvre vers le haut ou vers le bas.", "The sign of a tells you whether the parabola opens up or down.")],
    } satisfies Body;
  },

  /** Forme développée : trouver le sommet (l'extremum) puis tracer. */
  "manip-sommet": (r, d, c) => {
    for (;;) {
      const a = d === 1 ? 1 : d === 2 ? r.pick([1, -1]) : r.pick([2, -2, 1, -1]), h = r.nz(-3, 3), k = r.int(-4, 4);
      const t = vertexForm(q(a), h, k), P2 = { x: h + 1, y: k + a };
      if (Math.abs(P2.y) > 6 || (d === 3 && Math.abs(a) === 1 && r.int(0, 1) === 0)) continue;
      const dev = poly([t[0], t[1], t[2]]);
      return {
        statement: c.t(`f(x) = ${dev}`, `f(x) = ${dev}`),
        question: c.t(`Trace la courbe de f : place d'abord son sommet, là où f atteint son ${a > 0 ? "minimum" : "maximum"}.`, `Draw the graph of f: first place its turning point, where f reaches its ${a > 0 ? "minimum" : "maximum"}.`),
        ...curveSpec(r, { family: "parabola", target: t, d }),
        solution: [
          c.t(`Le sommet est en x = −b ÷ (2a) = ${z(-Number(t[1].n))} ÷ ${z(2 * a)} = ${z(h)}.`, `The turning point is at x = −b ÷ (2a) = ${z(-Number(t[1].n))} ÷ ${z(2 * a)} = ${z(h)}.`),
          c.t(`f(${z(h)}) = ${z(k)} : ${a > 0 ? "minimum" : "maximum"} ${pt({ x: h, y: k }, c)}.`, `f(${z(h)}) = ${z(k)}: ${a > 0 ? "minimum" : "maximum"} point ${pt({ x: h, y: k }, c)}.`),
          c.t(`a = ${z(a)}, donc f(${z(h + 1)}) = ${z(P2.y)} : second point ${pt(P2, c)}.`, `a = ${z(a)}, so f(${z(h + 1)}) = ${z(P2.y)}: second point ${pt(P2, c)}.`),
        ],
        hints: [c.t("L'abscisse du sommet d'ax² + bx + c est −b ÷ (2a).", "The x-coordinate of the turning point of ax² + bx + c is −b ÷ (2a)."), c.t("Calcule f en ce point pour avoir l'ordonnée.", "Work out f there to get the y-coordinate.")],
      } satisfies Body;
    }
  },

  /** Faire pivoter une droite autour de A jusqu'à la tangente. */
  "manip-tangente": (r, d, c) => {
    for (;;) {
      const f = d === 1 ? [r.int(-3, 2), 0, 1] : d === 2 ? [r.int(-3, 3), r.int(-3, 3), r.pick([1, -1])] : [r.int(-2, 2), r.int(-3, 3), r.int(-1, 1), r.pick([1, -1])];
      const a = r.int(-2, 2), F = (x: number) => f.reduce((s, k, i) => s + k * x ** i, 0), m = f.slice(1).reduce((s, k, i) => s + k * (i + 1) * a ** i, 0), ya = F(a);
      const t = coeffs(ya - m * a, m);
      if (Math.abs(ya) > 5 || Math.abs(m) > 4 || (d > 1 && m === 0 && r.int(0, 2) > 0) || lattice(t).filter((p) => p.x !== a).length === 0) continue;
      const fText = poly(f), dText = poly(f.slice(1).map((k, i) => k * (i + 1))), A = { x: a, y: ya }, B = lattice(t).find((p) => p.x !== a)!;
      return {
        statement: c.t(`f(x) = ${fText}. Le point A${pt(A, c)} est sur la courbe.`, `f(x) = ${fText}. Point A${pt(A, c)} is on the curve.`),
        question: c.t("Fais pivoter la droite autour de A jusqu'à ce qu'elle soit tangente à la courbe.", "Turn the line about A until it is the tangent to the curve."),
        ...curveSpec(r, { family: "line", target: t, d, backdrop: f.map((k) => q(k)), marks: [{ ...A, label: "A" }], lockAt: A }),
        solution: [
          c.t(`f′(x) = ${dText}, donc f′(${z(a)}) = ${z(m)} : c'est la pente de la tangente.`, `f′(x) = ${dText}, so f′(${z(a)}) = ${z(m)}: that is the gradient of the tangent.`),
          c.t(`Tangente : ${curveText(t)}.`, `Tangent: ${curveText(t)}.`),
          c.t(`Elle passe par A${pt(A, c)} et ${pt(B, c)}.`, `It goes through A${pt(A, c)} and ${pt(B, c)}.`),
        ],
        hints: [c.t("La pente de la tangente en A est le nombre dérivé f′(a).", "The gradient of the tangent at A is f′(a)."), c.t("Près de A, la tangente colle à la courbe sans la traverser (sauf point d'inflexion).", "Close to A the tangent hugs the curve.")],
      } satisfies Body;
    }
  },

  /** Poser un ensemble de réels décrit par des inégalités. */
  "manip-intervalle": (r, d, c) => {
    const and = c.t("et", "and"), or = c.t("ou", "or");
    const a = r.int(-6, 2), b = a + r.int(2, 6);
    const rel = (lo: boolean) => r.pick(lo ? (["≤", "<"] as const) : (["<", "≤"] as const));
    if (d === 1) {
      const kind = r.int(0, 2);
      if (kind === 0) { const r1 = rel(true), r2 = rel(false); const ps = [part(q(a), r1 === "≤", q(b), r2 === "≤")]; return iv(c, `${z(a)} ${r1} x ${r2} ${z(b)}`, ps, [a, b], [c.t(`${r1 === "≤" ? `${z(a)} est compris : crochet fermé` : `${z(a)} est exclu : crochet ouvert`}.`, `${r1 === "≤" ? `${z(a)} is included: closed end` : `${z(a)} is excluded: open end`}.`), c.t(`${r2 === "≤" ? `${z(b)} est compris` : `${z(b)} est exclu`}.`, `${r2 === "≤" ? `${z(b)} is included` : `${z(b)} is excluded`}.`)]); }
      const R = r.pick(["<", "≤", ">", "≥"] as const), big = R === ">" || R === "≥";
      const ps = [big ? part(q(a), R === "≥", null, false) : part(null, false, q(a), R === "≤")];
      return iv(c, `x ${R} ${z(a)}`, ps, [a], [c.t(`x ${R} ${z(a)} : tous les réels ${big ? "à droite" : "à gauche"} de ${z(a)}, jusqu'à l'infini.`, `x ${R} ${z(a)}: every number to the ${big ? "right" : "left"} of ${z(a)}, on to infinity.`), c.t(`${strict(R) ? `${z(a)} est exclu` : `${z(a)} est compris`}.`, `${strict(R) ? `${z(a)} is excluded` : `${z(a)} is included`}.`)]);
    }
    const absx = (ctr: number) => (ctr === 0 ? "|x|" : `|x ${ctr < 0 ? "+" : "−"} ${Math.abs(ctr)}|`);
    if (d === 2) {
      if (r.int(0, 1)) { // valeur absolue : distance à un centre
        const ctr = r.int(-3, 3), rr = r.int(1, 4), R = r.pick(["<", "≤"] as const);
        const ps = [part(q(ctr - rr), R === "≤", q(ctr + rr), R === "≤")];
        return iv(c, `${absx(ctr)} ${R} ${rr}`, ps, [ctr - rr, ctr + rr], [c.t(`${absx(ctr)} est la distance entre x et ${z(ctr)}.`, `${absx(ctr)} is the distance between x and ${z(ctr)}.`), c.t(`On garde les réels à moins de ${rr} de ${z(ctr)} : de ${z(ctr - rr)} à ${z(ctr + rr)}.`, `Keep the numbers within ${rr} of ${z(ctr)}: from ${z(ctr - rr)} to ${z(ctr + rr)}.`)]);
      }
      const r1 = r.pick([">", "≥"] as const), r2 = r.pick(["<", "≤"] as const);
      const ps = [part(q(a), r1 === "≥", q(b), r2 === "≤")];
      return iv(c, `x ${r1} ${z(a)} ${and} x ${r2} ${z(b)}`, ps, [a, b], [c.t(`« et » : il faut les deux conditions à la fois, c'est l'intersection.`, `"and": both conditions at once, the intersection.`), c.t(`Entre ${z(a)} et ${z(b)}.`, `Between ${z(a)} and ${z(b)}.`)]);
    }
    if (r.int(0, 1)) {
      const r1 = r.pick(["<", "≤"] as const), r2 = r.pick([">", "≥"] as const);
      const ps = [part(null, false, q(a), r1 === "≤"), part(q(b), r2 === "≥", null, false)];
      return iv(c, `x ${r1} ${z(a)} ${or} x ${r2} ${z(b)}`, ps, [a, b], [c.t(`« ou » : une seule condition suffit, c'est une réunion de deux morceaux.`, `"or": one condition is enough, so it is a union of two pieces.`), c.t(`À gauche de ${z(a)}, et à droite de ${z(b)}.`, `Left of ${z(a)}, and right of ${z(b)}.`)]);
    }
    const ctr = r.int(-3, 3), rr = r.int(1, 4), R = r.pick([">", "≥"] as const);
    const ps = [part(null, false, q(ctr - rr), R === "≥"), part(q(ctr + rr), R === "≥", null, false)];
    return iv(c, `${absx(ctr)} ${R} ${rr}`, ps, [ctr - rr, ctr + rr], [c.t(`${absx(ctr)} est la distance entre x et ${z(ctr)}.`, `${absx(ctr)} is the distance between x and ${z(ctr)}.`), c.t(`On garde les réels à plus de ${rr} de ${z(ctr)} : deux morceaux.`, `Keep the numbers more than ${rr} away from ${z(ctr)}: two pieces.`)]);
  },

  /** Signe d'un trinôme : poser l'ensemble des solutions d'une inéquation. */
  "manip-signe": (r, d, c) => {
    let R = r.pick(["<", "≤", ">", "≥"] as const);
    const pos = R === ">" || R === "≥";
    if (d === 3 && r.int(0, 3) === 0) { // cas sans deux racines distinctes
      const s = r.int(-3, 3), kind = r.int(0, 1);
      if (kind === 0) { // a(x − s)² avec a = ±1
        const a = r.pick([1, -1]), t = poly([a * s * s, -2 * a * s, a]);
        // a(x − s)² ≤ 0 (a > 0) ne garde qu'un point : on le remplace par l'inégalité stricte, qui n'a pas de solution
        if (pos !== a > 0 && !strict(R)) R = pos ? ">" : "<";
        const closed = !strict(R), keepAll = pos === a > 0 ? (closed ? "all" : "allBut") : "none";
        const ps = keepAll === "all" ? [part(null, false, null, false)] : keepAll === "allBut" ? [part(null, false, q(s), false), part(q(s), false, null, false)] : [];
        return iv(c, `${t} ${R} 0`, ps, [s], [c.t(`${t} = ${a < 0 ? "−" : ""}(x ${s < 0 ? "+" : "−"} ${Math.abs(s)})² : une racine double, ${z(s)}.`.replace("(x − 0)", "x").replace("(x + 0)", "x"), `${t} = ${a < 0 ? "−" : ""}(x ${s < 0 ? "+" : "−"} ${Math.abs(s)})²: a double root, ${z(s)}.`.replace("(x − 0)", "x").replace("(x + 0)", "x")), c.t(`Le trinôme a le signe de a partout, sauf en ${z(s)} où il s'annule.`, `The quadratic has the sign of a everywhere, except at ${z(s)} where it is zero.`)], [c.t("Δ = 0 : une racine double, le trinôme ne change jamais de signe.", "Δ = 0: a repeated root, the quadratic never changes sign.")]);
      }
      const a = r.pick([1, -1]), k = r.int(1, 4), t = poly([a * k, 0, a]); // a(x² + k), jamais nul
      const ps = pos === a > 0 ? [part(null, false, null, false)] : [];
      return iv(c, `${t} ${R} 0`, ps, [0], [c.t(`Δ = ${z(-4 * k)} < 0 : pas de racine, ${t} garde le signe de a = ${z(a)}.`, `Δ = ${z(-4 * k)} < 0: no root, ${t} keeps the sign of a = ${z(a)}.`), ps.length ? c.t("L'inégalité est vraie pour tout réel.", "The inequality holds for every real number.") : c.t("L'inégalité n'est jamais vraie : S = ∅.", "The inequality is never true: S = ∅.")], [c.t("Sans racine, un trinôme a partout le signe de a.", "With no root, a quadratic has the sign of a everywhere.")]);
    }
    const closed = !strict(R);
    const [x1, x2] = distinct(r, 2, () => r.int(-5, 5)).sort((u, v) => u - v) as [number, number];
    const a = d === 1 ? 1 : d === 2 ? r.pick([1, -1]) : r.pick([2, -2, -1]);
    const outsideKept = pos === a > 0; // signe de a à l'extérieur des racines
    const ps = outsideKept ? [part(null, false, q(x1), closed), part(q(x2), closed, null, false)] : [part(q(x1), closed, q(x2), closed)];
    const fac = (x: number) => (x === 0 ? "x" : `(x ${x < 0 ? "+" : "−"} ${Math.abs(x)})`);
    const lead = a === 1 ? "" : a === -1 ? "−" : z(a);
    const expr = d === 1 ? `${fac(x1)}${fac(x2)}` : poly([a * x1 * x2, -a * (x1 + x2), a]);
    return iv(c, `${expr} ${R} 0`, ps, [x1, x2], [
      c.t(`Racines : ${z(x1)} et ${z(x2)}${d === 1 ? "" : ` (${expr} = ${lead}${fac(x1)}${fac(x2)})`}.`, `Roots: ${z(x1)} and ${z(x2)}${d === 1 ? "" : ` (${expr} = ${lead}${fac(x1)}${fac(x2)})`}.`),
      c.t(`a = ${z(a)} : le trinôme est ${a > 0 ? "positif" : "négatif"} à l'extérieur des racines, ${a > 0 ? "négatif" : "positif"} entre elles.`, `a = ${z(a)}: the quadratic is ${a > 0 ? "positive" : "negative"} outside the roots and ${a > 0 ? "negative" : "positive"} between them.`),
      c.t(`On veut ${pos ? "positif" : "négatif"}${closed ? " ou nul : racines comprises" : " strictement : racines exclues"}.`, `We want ${pos ? "positive" : "negative"}${closed ? " or zero: roots included" : " only: roots excluded"}.`),
    ], [c.t("Le trinôme a le signe de a à l'extérieur des racines.", "A quadratic has the sign of a outside its roots."), c.t("Inégalité large : les racines sont dans l'ensemble.", "Non-strict inequality: the roots belong to the set.")]);
  },

  /** Ensemble de définition d'une fonction avec ln. */
  "manip-ln": (r, d, c) => {
    if (d === 1) {
      const a = r.int(-4, 4), right = r.int(0, 1) === 1;
      const inner = right ? (a === 0 ? "x" : `x ${a < 0 ? "+" : "−"} ${Math.abs(a)}`) : `${z(a)} − x`.replace(/^0 − x$/, "−x");
      const ps = [right ? part(q(a), false, null, false) : part(null, false, q(a), false)];
      return iv(c, `ln(${inner})`, ps, [a], [c.t(`ln n'existe que pour un nombre strictement positif : ${inner} > 0.`, `ln only exists for a strictly positive number: ${inner} > 0.`), c.t(`Donc x ${right ? ">" : "<"} ${z(a)}, borne exclue.`, `So x ${right ? ">" : "<"} ${z(a)}, end excluded.`)], [c.t("ln(u) existe si u > 0, strictement.", "ln(u) exists when u > 0, strictly.")], "domain");
    }
    if (d === 2) {
      const b = r.pick([2, -2, 3, -3]), k = r.int(-3 * Math.abs(b), 3 * Math.abs(b)), bound = q(k, Math.abs(b)), cst = b > 0 ? -k : k; // bx + cst = 0 en x = k/|b|
      const inner = poly([cst, b]), right = b > 0;
      const ps = [right ? part(bound, false, null, false) : part(null, false, bound, false)];
      return iv(c, `ln(${inner})`, ps, [bound.toNumber()], [c.t(`Il faut ${inner} > 0.`, `We need ${inner} > 0.`), c.t(`${b < 0 ? "On divise par un nombre négatif : le sens change. " : ""}x ${right ? ">" : "<"} ${fq(bound)}.`, `${b < 0 ? "Dividing by a negative number flips the sign. " : ""}x ${right ? ">" : "<"} ${fq(bound)}.`)], [c.t("Isole x dans ax + b > 0 ; attention si a est négatif.", "Solve ax + b > 0 for x; take care if a is negative.")], "domain", Math.abs(b));
    }
    const [u, v] = distinct(r, 2, () => r.int(-4, 4)).sort((x, y) => x - y) as [number, number];
    const lin = (x: number) => (x === 0 ? "x" : `x ${x < 0 ? "+" : "−"} ${Math.abs(x)}`);
    if (r.int(0, 1)) {
      const ps = [part(null, false, q(u), false), part(q(v), false, null, false)];
      return iv(c, `ln((${lin(u)})(${lin(v)}))`.replace("((x)(", "(x(").replace("((x)", "(x"), ps, [u, v], [c.t(`Il faut (${lin(u)})(${lin(v)}) > 0 : un produit positif, donc les deux facteurs de même signe.`, `We need (${lin(u)})(${lin(v)}) > 0: a positive product, so both factors have the same sign.`), c.t(`À l'extérieur de ${z(u)} et ${z(v)}, bornes exclues.`, `Outside ${z(u)} and ${z(v)}, ends excluded.`)], [c.t("Fais un tableau de signes du produit.", "Draw a sign table for the product.")], "domain");
    }
    const ps = [part(q(u), false, q(v), false)];
    return iv(c, `ln(${lin(u)}) + ln(${z(v)} − x)`.replace("ln(0 − x)", "ln(−x)"), ps, [u, v], [c.t(`Chaque ln doit exister : x > ${z(u)} et x < ${z(v)}.`, `Each ln must exist: x > ${z(u)} and x < ${z(v)}.`), c.t("Les deux à la fois : l'intersection.", "Both at once: the intersection.")], [c.t("Une somme de ln existe quand chaque ln existe.", "A sum of logs exists when each log exists.")], "domain");
  },

  /** Placer le point associé à un réel sur le cercle trigonométrique. */
  "manip-cercle": (r, d, c) => placeAngle(r, d, c),
  "manip-radian": (r, d, c) => placeAngle(r, d, c),

  /** Poser toutes les solutions d'une équation trigonométrique sur un tour. */
  "manip-equation-trigo": (r, d, c) => {
    const f = r.pick(["cos", "sin"] as const), T = f === "cos" ? COSV : SINV;
    if (d === 3 && r.int(0, 1)) { // cos(2x) = v ou sin(2x) = v : quatre points
      const v = r.pick(f === "cos" ? ["1/2", "−1/2", "0", "√2/2"] : ["1/2", "−√3/2", "0", "√2/2"]);
      const sols = [...new Set(T[v]!.flatMap((t) => [t / 2, t / 2 + 180]).map(norm))];
      if (sols.some((x) => !Number.isInteger(x) || x % 15 !== 0)) return trigoSimple(r, c, f, v, 15);
      return {
        statement: c.t(`Sur [0 ; 2π[, on résout ${f}(2x) = ${v}.`, `Solve ${f}(2x) = ${v} for x in [0, 2π).`),
        question: c.t("Pose sur le cercle tous les points des solutions x.", "Mark on the circle every point that is a solution x."),
        ...anglesSpec(sols, 15, true),
        solution: [
          c.t(`${f}(X) = ${v} pour X = ${T[v]!.map(rad).join(" ou ")} (à 2π près).`, `${f}(X) = ${v} for X = ${T[v]!.map(rad).join(" and ")} (plus multiples of 2π).`),
          c.t("X = 2x : on divise par 2, donc les solutions reviennent tous les π.", "X = 2x: divide by 2, so solutions repeat every π."),
          `x ∈ { ${sols.map(rad).join(" ; ")} }`,
        ],
        hints: [c.t("Pose X = 2x et résous d'abord pour X.", "Let X = 2x and solve for X first."), c.t("Sur un tour de x, X fait deux tours : deux fois plus de solutions.", "As x goes round once, X goes round twice: twice as many solutions.")],
      } satisfies Body;
    }
    const vals = d === 1 ? ["1", "0", "−1"] : ["1/2", "−1/2", "√2/2", "−√2/2", "√3/2", "−√3/2"];
    return trigoSimple(r, c, f, r.pick(vals), d === 1 ? 45 : 15, d === 3);
  },

  /** Argument d'un nombre complexe : placer sa direction sur le cercle. */
  "manip-argument": (r, d, c) => {
    const L1: [string, number][] = [["1 + i", 45], ["−1 + i", 135], ["−1 − i", 225], ["1 − i", 315], ["2i", 90], ["−3", 180], ["−4i", 270], ["5", 0], ["3 + 3i", 45], ["−2 + 2i", 135]];
    const L2: [string, number][] = [["√3 + i", 30], ["1 + i√3", 60], ["−1 + i√3", 120], ["−√3 + i", 150], ["−√3 − i", 210], ["−1 − i√3", 240], ["1 − i√3", 300], ["√3 − i", 330], ["2√3 + 2i", 30], ["−3 + 3i√3", 120]];
    if (d < 3) {
      const [zt, deg] = r.pick(d === 1 ? L1 : [...L2, ...L1.slice(0, 4)]);
      return {
        statement: c.t(`z = ${zt}`, `z = ${zt}`),
        question: c.t("Place sur le cercle le point d'angle arg(z), dans [0 ; 2π[.", "Mark the point of the unit circle at angle arg(z), in [0, 2π)."),
        ...anglesSpec([deg], d === 1 ? 45 : 15, false),
        solution: [c.t(`z/|z| a pour coordonnées (cos θ ; sin θ) avec θ = ${rad(deg)}.`, `z/|z| has coordinates (cos θ, sin θ) with θ = ${rad(deg)}.`), `arg(z) = ${rad(deg)}`],
        hints: [c.t("Regarde les signes de la partie réelle et de la partie imaginaire : ils donnent le quart du cercle.", "Look at the signs of the real and imaginary parts: they tell you the quarter of the circle."), c.t("Partie imaginaire ÷ partie réelle donne tan θ.", "Imaginary part ÷ real part gives tan θ.")],
      } satisfies Body;
    }
    const [[z1, a1], [z2, a2]] = distinct(r, 2, () => r.pick([...L1.slice(0, 4), ...L2.slice(0, 8)]), (x) => x[0]) as [[string, number], [string, number]];
    const kind = r.pick(["prod", "quot", "pow"] as const);
    const deg = norm(kind === "prod" ? a1 + a2 : kind === "quot" ? a1 - a2 : 2 * a1);
    const expr = kind === "prod" ? `(${z1})(${z2})` : kind === "quot" ? `(${z1}) ÷ (${z2})` : `(${z1})²`;
    return {
      statement: `z = ${expr}`,
      question: c.t("Place sur le cercle le point d'angle arg(z), dans [0 ; 2π[.", "Mark the point of the unit circle at angle arg(z), in [0, 2π)."),
      ...anglesSpec([deg], 15, false),
      solution: [
        kind === "pow" ? c.t(`arg(${z1}) = ${rad(a1)}, et arg(w²) = 2 arg(w).`, `arg(${z1}) = ${rad(a1)}, and arg(w²) = 2 arg(w).`) : c.t(`arg(${z1}) = ${rad(a1)} et arg(${z2}) = ${rad(a2)}.`, `arg(${z1}) = ${rad(a1)} and arg(${z2}) = ${rad(a2)}.`),
        kind === "prod" ? c.t("Un produit additionne les arguments.", "A product adds the arguments.") : kind === "quot" ? c.t("Un quotient soustrait les arguments.", "A quotient subtracts the arguments.") : c.t("On double l'argument.", "Double the argument."),
        `arg(z) = ${rad(deg)}`,
      ],
      hints: [c.t("arg(zw) = arg z + arg w ; arg(z ÷ w) = arg z − arg w.", "arg(zw) = arg z + arg w; arg(z ÷ w) = arg z − arg w."), c.t("Ramène le résultat dans [0 ; 2π[ en ajoutant ou enlevant 2π.", "Bring the answer into [0, 2π) by adding or subtracting 2π.")],
    } satisfies Body;
  },

  /** Monter les barres des termes d'une suite. */
  "manip-suite": (r, d, c) => {
    const n = 6, labels = Array.from({ length: n }, (_, i) => `u${SUB(i)}`);
    if (d === 3) {
      const kind = r.int(0, 2);
      if (kind < 2) { // géométrique
        const half = kind === 1, u0 = half ? r.pick([32, 64]) : r.pick([1, 2, 3]);
        const v = Array.from({ length: n }, (_, i) => (half ? u0 / 2 ** i : u0 * 2 ** i));
        const qText = half ? "1/2" : "2";
        return {
          statement: c.t(`(uₙ) est géométrique, de premier terme u₀ = ${u0} et de raison ${qText}.`, `(uₙ) is a geometric sequence with first term u₀ = ${u0} and common ratio ${qText}.`),
          question: c.t("Monte chaque barre à la valeur du terme.", "Raise each bar to the value of its term."),
          ...barsSpec(labels, v, v.map((_, i) => i === 0), half ? u0 / 32 : u0),
          solution: [c.t(`On multiplie par ${qText} à chaque pas.`, `Multiply by ${qText} at each step.`), v.map((x, i) => `${labels[i]} = ${x}`).join(" ; ")],
          hints: [c.t("Géométrique : uₙ₊₁ = q × uₙ.", "Geometric: uₙ₊₁ = q × uₙ."), c.t("Les barres ne montent pas d'autant à chaque pas : elles se multiplient.", "The bars do not go up by the same amount: they multiply.")],
        } satisfies Body;
      }
      const u0 = r.int(2, 5), add = 1 - u0; // affine : uₙ₊₁ = 2uₙ − (u₀ − 1), d'où uₙ = 2ⁿ + u₀ − 1
      const v = [u0]; for (let i = 1; i < n; i++) v.push(2 * v[i - 1]! + add);
      return {
        statement: c.t(`u₀ = ${u0} et, pour tout n, uₙ₊₁ = 2uₙ − ${-add}.`, `u₀ = ${u0} and, for every n, uₙ₊₁ = 2uₙ − ${-add}.`),
        question: c.t("Monte chaque barre à la valeur du terme.", "Raise each bar to the value of its term."),
        ...barsSpec(labels, v, v.map((_, i) => i === 0)),
        solution: [c.t("Chaque terme se calcule avec le précédent.", "Each term comes from the one before."), v.slice(1).map((x, i) => `u${SUB(i + 1)} = 2 × ${v[i]} − ${-add} = ${x}`).join(" ; ")],
        hints: [c.t("Double le terme précédent, puis retire le nombre indiqué.", "Double the previous term, then subtract the number given.")],
      } satisfies Body;
    }
    const rr = d === 1 ? r.int(1, 3) : r.nz(-4, 4), u0 = d === 1 ? r.int(0, 4) : r.int(rr < 0 ? 6 : -4, rr < 0 ? 14 : 4);
    const v = Array.from({ length: n }, (_, i) => u0 + rr * i);
    const knownAt = d === 2 ? r.pick([0, 1, 2]) : 0, second = d === 2 && knownAt === 0 ? 3 : -1;
    const given = v.map((_, i) => i === knownAt || i === second);
    const stmt = d === 1 || knownAt === 0 && second < 0
      ? c.t(`(uₙ) est arithmétique, de premier terme u₀ = ${z(u0)} et de raison ${z(rr)}.`, `(uₙ) is an arithmetic sequence with first term u₀ = ${z(u0)} and common difference ${z(rr)}.`)
      : second > 0
        ? c.t(`(uₙ) est arithmétique, avec u₀ = ${z(u0)} et u₃ = ${z(v[3]!)}.`, `(uₙ) is an arithmetic sequence with u₀ = ${z(u0)} and u₃ = ${z(v[3]!)}.`)
        : c.t(`(uₙ) est arithmétique de raison ${z(rr)}, et u${SUB(knownAt)} = ${z(v[knownAt]!)}.`, `(uₙ) is an arithmetic sequence with common difference ${z(rr)}, and u${SUB(knownAt)} = ${z(v[knownAt]!)}.`);
    return {
      statement: stmt,
      question: c.t("Monte (ou descends) chaque barre à la valeur du terme.", "Move each bar to the value of its term."),
      ...barsSpec(labels, v, given),
      solution: [
        second > 0 ? c.t(`De u₀ à u₃ il y a 3 pas : r = (${z(v[3]!)} − ${par0(u0)}) ÷ 3 = ${z(rr)}.`, `From u₀ to u₃ there are 3 steps: d = (${z(v[3]!)} − ${par0(u0)}) ÷ 3 = ${z(rr)}.`) : c.t(`On ${rr > 0 ? "ajoute" : "retire"} ${Math.abs(rr)} à chaque pas${knownAt > 0 ? `, et on recule depuis u${SUB(knownAt)}` : ""}.`, `${rr > 0 ? "Add" : "Subtract"} ${Math.abs(rr)} at each step${knownAt > 0 ? `, going back from u${SUB(knownAt)}` : ""}.`),
        v.map((x, i) => `${labels[i]} = ${z(x)}`).join(" ; "),
      ],
      hints: [c.t("Arithmétique : uₙ₊₁ = uₙ + r, les barres montent toutes du même écart.", "Arithmetic: uₙ₊₁ = uₙ + d, every bar changes by the same amount."), c.t("Pour reculer d'un terme, on retire la raison.", "To go back one term, subtract the common difference.")],
    } satisfies Body;
  },

  /** Nombre de chemins à k succès : une ligne du triangle de Pascal. */
  "manip-pascal": (r, d, c) => pascal(r, d, c, false),
  "manip-chemins": (r, d, c) => pascal(r, d, c, true),

  /** Tracer la primitive qui vérifie une condition. */
  "manip-primitive": (r, d, c) => {
    for (;;) {
      const a = d === 1 ? q(1) : d === 2 ? q(r.pick([1, -1])) : r.pick([q(1, 2), q(-1, 2), q(2), q(-2)]);
      const h = r.int(-3, 3), x0 = d === 1 ? 0 : r.int(-3, 3), y0 = r.int(-4, 4);
      const k = q(y0).sub(a.mul(q((x0 - h) ** 2)));
      if (!k.isInteger() || Math.abs(Number(k.n)) > 5) continue;
      const K = Number(k.n), t = vertexForm(a, h, K), step = Number(a.d), P2 = { x: h + step, y: K + Number(a.n) * step };
      if (Math.abs(P2.y) > 6 || Math.abs(y0) > 6) continue;
      const f = poly([a.mul(q(-2 * h)), a.mul(q(2))]); // f = F′
      return {
        statement: c.t(`F est la primitive de f(x) = ${f} qui vérifie F(${z(x0)}) = ${z(y0)}.`, `F is the antiderivative of f(x) = ${f} with F(${z(x0)}) = ${z(y0)}.`),
        question: c.t("Trace la courbe de F.", "Draw the graph of F."),
        ...curveSpec(r, { family: "parabola", target: t, d, marks: [{ x: x0, y: y0, label: "M" }] }),
        solution: [
          c.t(`Les primitives de f sont F(x) = ${poly([0, a.mul(q(-2 * h)), a])} + C.`, `The antiderivatives of f are F(x) = ${poly([0, a.mul(q(-2 * h)), a])} + C.`),
          c.t(`F(${z(x0)}) = ${z(y0)} donne C = ${fq(t[0])}.`, `F(${z(x0)}) = ${z(y0)} gives C = ${fq(t[0])}.`),
          c.t(`F(x) = ${poly(t)} = ${curveText(t).replace("y = ", "")} : sommet ${pt({ x: h, y: K }, c)}.`, `F(x) = ${poly(t)} = ${curveText(t).replace("y = ", "")}: vertex ${pt({ x: h, y: K }, c)}.`),
        ],
        hints: [c.t("Une primitive de 2ax + b est ax² + bx, plus une constante.", "An antiderivative of 2ax + b is ax² + bx, plus a constant."), c.t("La condition fixe la constante : la courbe passe par le point M.", "The condition fixes the constant: the graph goes through M.")],
      } satisfies Body;
    }
  },
  /** BEPC : poser la solution d'une inéquation du premier degré sur la droite graduée. */
  "manip-inequation": (r, d, c) => {
    const sol = r.int(-5, 5), k = d === 3 ? -r.int(1, 3) : r.nz(-3, 3), cc = d === 1 ? 0 : r.int(-3, 3), a = k + cc, b = r.int(-8, 8), e = b + k * sol;
    if (a === 0) return manipInequation(r, d, c, sol);
    const R = r.pick(["<", "≤", ">", "≥"] as const), flip = k < 0, R2 = (flip ? { "<": ">", "≤": "≥", ">": "<", "≥": "≤" }[R] : R) as "<" | "≤" | ">" | "≥";
    const big = R2 === ">" || R2 === "≥", closed = R2 === "≤" || R2 === "≥";
    const lhs = poly([b, a]), rhs = cc === 0 ? z(e) : poly([e, cc]);
    return iv(c, `${lhs} ${R} ${rhs}`, [big ? part(q(sol), closed, null, false) : part(null, false, q(sol), closed)], [sol],
      [`${poly([0, k])} ${R} ${z(e - b)}`, flip ? c.t(`On divise par ${z(k)}, un nombre négatif : le sens change. x ${R2} ${z(sol)}.`, `Divide by ${z(k)}, a negative number: the sign turns round. x ${R2} ${z(sol)}.`) : `x ${R2} ${z(sol)}`],
      [c.t("Regroupe les x d'un côté, les nombres de l'autre.", "Put the x terms on one side and the numbers on the other."), c.t("Diviser par un négatif retourne le signe de l'inégalité.", "Dividing by a negative number reverses the inequality.")]);
  },

  /** Construire un diagramme en bâtons à partir des données. */
  "manip-diagramme": (r, d, c) => {
    const cats = r.pick([
      [[c.t("moto", "motorbike"), c.t("vélo", "bicycle"), c.t("bus", "bus"), c.t("à pied", "on foot")], c.t("Moyen de transport des élèves pour venir à l'école.", "How the students travel to school.")],
      [[c.t("mangue", "mango"), c.t("papaye", "pawpaw"), c.t("ananas", "pineapple"), c.t("banane", "banana")], c.t("Fruit préféré des élèves d'une classe.", "Favourite fruit of the students in a class.")],
      [[c.t("football", "football"), c.t("handball", "handball"), c.t("basket", "basketball"), c.t("athlétisme", "athletics")], c.t("Sport pratiqué par les membres d'un club.", "Sport played by the members of a club.")],
    ] as const), labels = [...cats[0]], n = labels.length;
    const v = distinct(r, n, () => r.int(1, 9));
    if (d === 2) {
      const list = r.shuffle(labels.flatMap((l, i) => Array<string>(v[i]!).fill(l)));
      return { statement: c.t(`${cats[1]} Réponses : ${list.join(", ")}.`, `${cats[1]} Answers: ${list.join(", ")}.`), question: c.t("Compte chaque réponse, puis monte chaque barre à son effectif.", "Count each answer, then raise each bar to its frequency."), ...barsSpec(labels, v, v.map(() => false)), solution: [labels.map((l, i) => `${l} : ${v[i]}`).join(" ; ")], hints: [c.t("Barre chaque réponse au fur et à mesure que tu la comptes.", "Tick off each answer as you count it."), c.t(`Il y a ${list.length} réponses en tout : la somme des barres doit faire ${list.length}.`, `There are ${list.length} answers in all: the bars must add up to ${list.length}.`)] };
    }
    const cum = v.map((_, i) => v.slice(0, i + 1).reduce((s, x) => s + x, 0)), want = d === 3 ? cum : v;
    return {
      statement: c.t(`${cats[1]} Effectifs : ${labels.map((l, i) => `${l} ${v[i]}`).join(", ")}.`, `${cats[1]} Frequencies: ${labels.map((l, i) => `${l} ${v[i]}`).join(", ")}.`),
      question: d === 3 ? c.t("Monte chaque barre à l'effectif cumulé croissant, dans l'ordre donné.", "Raise each bar to the cumulative frequency, in the order given.") : c.t("Monte chaque barre à son effectif.", "Raise each bar to its frequency."),
      ...barsSpec(labels, want, want.map(() => false)), solution: [labels.map((l, i) => `${l} : ${want[i]}`).join(" ; ")],
      hints: d === 3 ? [c.t("Chaque barre ajoute l'effectif suivant à la précédente.", "Each bar adds the next frequency to the one before."), c.t("La dernière barre donne l'effectif total.", "The last bar shows the total.")] : [c.t("La hauteur de chaque barre est l'effectif.", "The height of each bar is the frequency."), c.t("Lis la graduation avant de lâcher la barre.", "Read the scale before letting go of the bar.")],
    } satisfies Body;
  },
} satisfies Record<string, Gen>;

/** Compétence de base travaillée par chaque manipulation. */
export const MANIP_BASE = {
  "manip-droite": "droite-lecture", "manip-parallele": "droite-lecture", "manip-parabole": "courbe-reference", "manip-sommet": "extremum",
  "manip-tangente": "tangente", "manip-intervalle": "intervalles", "manip-signe": "signe-trinome", "manip-ln": "ln-exp-equation",
  "manip-cercle": "cercle-trigo", "manip-radian": "radians", "manip-equation-trigo": "equation-trigo", "manip-argument": "module-argument",
  "manip-suite": "suite-terme", "manip-pascal": "denombrement", "manip-chemins": "binomiale", "manip-primitive": "primitive",
  "manip-inequation": "inequation", "manip-diagramme": "diagramme",
} as const satisfies Record<keyof typeof manip, BaseName>;
export type ManipName = keyof typeof manip;

/** Inéquation dont le coefficient de x s'annulait : on la retire avec la même solution, sans membre en x à droite. */
function manipInequation(r: Rng, d: number, c: Ctx, sol: number): Body {
  const k = d === 3 ? -r.int(1, 3) : r.nz(-3, 3), b = r.int(-8, 8), R = r.pick(["<", "≤", ">", "≥"] as const), flip = k < 0, R2 = (flip ? { "<": ">", "≤": "≥", ">": "<", "≥": "≤" }[R] : R) as "<" | "≤" | ">" | "≥";
  const big = R2 === ">" || R2 === "≥", closed = R2 === "≤" || R2 === "≥";
  return iv(c, `${poly([b, k])} ${R} ${z(b + k * sol)}`, [big ? part(q(sol), closed, null, false) : part(null, false, q(sol), closed)], [sol], [`${poly([0, k])} ${R} ${z(k * sol)}`, `x ${R2} ${z(sol)}`]);
}

const par0 = (x: number) => (x < 0 ? `(${z(x)})` : String(x));

function iv(c: Ctx, cond: string, ps: IntervalPart[], vals: number[], solution: string[], hints?: string[], kind: "set" | "domain" = "set", ticks = 1): Body {
  const [min, max] = axisAround(vals);
  const S0 = ivText(ps, c);
  return {
    statement: kind === "domain" ? c.t(`f(x) = ${cond}`, `f(x) = ${cond}`) : c.t(`On cherche les réels x tels que ${cond}.`, `Find the real numbers x such that ${cond}.`),
    question: kind === "domain"
      ? c.t("Pose sur la droite graduée l'ensemble de définition de f : place les bornes, puis tourne les crochets.", "Show the domain of f on the number line: place the ends, then set each end open or closed.")
      : c.t("Pose l'ensemble sur la droite graduée : place les bornes, puis tourne les crochets.", "Show the set on the number line: place the ends, then set each end open or closed."),
    ...intervalSpec(ps, min, max, ticks),
    solution: [...solution, `S = ${S0}`],
    hints: hints ?? [c.t("Une borne exclue prend un crochet tourné vers l'extérieur.", "An excluded end is shown open."), c.t("L'infini n'est jamais atteint : son crochet reste ouvert.", "An infinite end always stays open.")],
  };
}

function placeAngle(r: Rng, d: number, c: Ctx): Body {
  const base = d === 1 ? [0, 45, 90, 135, 180, 225, 270, 315] : d === 2 ? [30, 60, 90, 120, 150, 210, 240, 270, 300, 330] : [30, 60, 120, 150, 210, 240, 300, 330, 45, 135, 225, 315];
  const deg = r.pick(base), shown = d === 3 ? deg + 360 * r.pick([-1, 1, 2, -2]) : deg, turn = (shown - deg) / 360;
  const step = d === 1 ? 45 : d === 2 ? 30 : 15;
  return {
    statement: c.t(`Le réel ${rad(shown)}.`, `The angle ${rad(shown)}.`),
    question: c.t("Place sur le cercle trigonométrique le point qui lui est associé.", "Place the point for this angle on the unit circle."),
    ...anglesSpec([norm(shown)], step as 15 | 30 | 45, false),
    solution: [
      d === 3 ? c.t(`On ${turn > 0 ? "enlève" : "ajoute"} ${Math.abs(turn)} tour${Math.abs(turn) > 1 ? "s" : ""} complet${Math.abs(turn) > 1 ? "s" : ""} (2π) : ${rad(shown)} et ${rad(norm(shown))} donnent le même point.`, `${turn > 0 ? "Remove" : "Add"} ${Math.abs(turn)} full turn${Math.abs(turn) > 1 ? "s" : ""} (2π): ${rad(shown)} and ${rad(norm(shown))} give the same point.`) : c.t(`${rad(deg)} = ${deg}°.`, `${rad(deg)} = ${deg}°.`),
      c.t(`Le point est à ${norm(shown)}° en tournant dans le sens direct depuis (1 ; 0).`, `The point is ${norm(shown)}° anticlockwise from (1, 0).`),
    ],
    hints: [c.t("π est un demi-tour, π/2 un quart de tour, π/6 un tiers de quart.", "π is half a turn, π/2 a quarter turn, π/6 a third of a quarter."), c.t("Le sens direct est le sens inverse des aiguilles d'une montre.", "Positive angles go anticlockwise.")],
  };
}

function trigoSimple(r: Rng, c: Ctx, f: "cos" | "sin", v: string, step: 15 | 30 | 45, scaled = false): Body {
  const T = f === "cos" ? COSV : SINV, sols = T[v]!;
  // niveau 3 : l'équation est écrite autrement (2cos x − 1 = 0)
  const SC: Record<string, string> = { "1/2": `2${f} x − 1 = 0`, "−1/2": `2${f} x + 1 = 0`, "√3/2": `2${f} x − √3 = 0`, "−√3/2": `2${f} x + √3 = 0`, "√2/2": `2${f} x − √2 = 0`, "−√2/2": `2${f} x + √2 = 0` };
  const eqText = scaled && SC[v] ? SC[v]! : `${f} x = ${v}`;
  return {
    statement: c.t(`Sur [0 ; 2π[, on résout ${eqText}.`, `Solve ${eqText} for x in [0, 2π).`),
    question: c.t("Pose sur le cercle tous les points des solutions.", "Mark on the circle every point that is a solution."),
    ...anglesSpec(sols, step, true),
    solution: [
      ...(eqText !== `${f} x = ${v}` ? [c.t(`L'équation revient à ${f} x = ${v}.`, `The equation is the same as ${f} x = ${v}.`)] : []),
      f === "cos" ? c.t(`${v} se lit sur l'axe horizontal ; la verticale qui passe par ce point coupe le cercle ${sols.length === 1 ? "une fois" : "deux fois"}.`, `${v} is read on the horizontal axis; the vertical line through it meets the circle ${sols.length === 1 ? "once" : "twice"}.`) : c.t(`${v} se lit sur l'axe vertical ; l'horizontale qui passe par ce point coupe le cercle ${sols.length === 1 ? "une fois" : "deux fois"}.`, `${v} is read on the vertical axis; the horizontal line through it meets the circle ${sols.length === 1 ? "once" : "twice"}.`),
      `x ∈ { ${sols.map(rad).join(" ; ")} }`,
    ],
    hints: [f === "cos" ? c.t("cos x est l'abscisse du point du cercle.", "cos x is the x-coordinate of the point on the circle.") : c.t("sin x est l'ordonnée du point du cercle.", "sin x is the y-coordinate of the point on the circle."), c.t("En général, deux points du cercle ont le même cosinus (ou le même sinus).", "Usually two points of the circle share the same cosine (or sine).")],
  };
}

const STORIES: readonly (readonly [fr: string, en: string, frThing: string, enThing: string])[] = [
  ["On lance {n} fois une pièce et on note la suite des résultats (pile ou face).", "A coin is tossed {n} times and the sequence of results (heads or tails) is noted.", "fois pile", "heads"],
  ["Une famille a {n} enfants ; on note dans l'ordre fille ou garçon.", "A family has {n} children; we note in order girl or boy.", "filles", "girls"],
  ["Un quiz a {n} questions vrai ou faux ; on note juste ou faux pour chacune.", "A quiz has {n} true-or-false questions; each answer is right or wrong.", "réponses justes", "right answers"],
  ["Un joueur tire {n} penalties ; on note but ou raté, dans l'ordre.", "A player takes {n} penalties; we note goal or miss, in order.", "buts", "goals"],
  ["On sème {n} graines de maïs ; chacune germe ou non.", "{n} maize seeds are sown; each one sprouts or not.", "graines qui germent", "seeds that sprout"],
];
const TRIALS: readonly (readonly [fr: string, en: string])[] = [
  ["On répète {n} fois une épreuve à deux issues, succès ou échec, et on dessine l'arbre.", "A trial with two outcomes, success or failure, is repeated {n} times, and we draw the tree."],
  ["Un archer tire {n} flèches ; toucher la cible est un succès. On dessine l'arbre des tirs.", "An archer shoots {n} arrows; hitting the target is a success. We draw the tree of shots."],
  ["On lance {n} fois un dé ; obtenir 6 est un succès. On dessine l'arbre.", "A die is rolled {n} times; getting a 6 is a success. We draw the tree."],
  ["On contrôle {n} ampoules au hasard ; une ampoule qui marche est un succès. On dessine l'arbre.", "{n} bulbs are tested at random; a bulb that works is a success. We draw the tree."],
  ["Un élève répond au hasard à {n} questions ; une bonne réponse est un succès. On dessine l'arbre.", "A student guesses the answers to {n} questions; a right answer is a success. We draw the tree."],
];
function pascal(r: Rng, d: number, c: Ctx, bernoulli: boolean): Body {
  const n = d === 1 ? r.pick([3, 4]) : d === 2 ? r.pick([4, 5]) : r.pick([5, 6]);
  const v = Array.from({ length: n + 1 }, (_, k) => C(n, k)), labels = v.map((_, k) => `k = ${k}`);
  const given = v.map((_, k) => (d === 3 ? k === 0 : d === 2 ? k === 0 || (k === n && n === 4) : k === 0 || k === n));
  const [sf, se, tf, te] = r.pick(STORIES), [bf, be] = r.pick(TRIALS);
  return {
    statement: bernoulli
      ? c.t(bf.replace("{n}", String(n)), be.replace("{n}", String(n)))
      : c.t(sf.replace("{n}", String(n)), se.replace("{n}", String(n))),
    question: bernoulli
      ? c.t("Pour chaque k, monte la barre au nombre de chemins de l'arbre qui donnent exactement k succès.", "For each k, raise the bar to the number of paths of the tree with exactly k successes.")
      : c.t(`Pour chaque k, monte la barre au nombre de suites possibles avec exactement k ${tf}.`, `For each k, raise the bar to the number of possible sequences with exactly k ${te}.`),
    ...barsSpec(labels, v, given),
    solution: [
      bernoulli ? c.t(`Il faut choisir les k places des succès parmi ${n} : C(${n} ; k).`, `Choose the k places of the successes among ${n}: C(${n}, k).`) : c.t(`Il faut choisir les k places parmi ${n} : C(${n} ; k).`, `Choose the k places among ${n}: C(${n}, k).`),
      c.t(`Ligne ${n} du triangle de Pascal : ${v.join(" ; ")} (total ${2 ** n}).`, `Row ${n} of Pascal's triangle: ${v.join(" ; ")} (total ${2 ** n}).`),
    ],
    hints: [c.t("Le diagramme est symétrique : C(n ; k) = C(n ; n − k).", "The chart is symmetric: C(n, k) = C(n, n − k)."), c.t("Chaque nombre de la ligne est la somme des deux nombres au-dessus dans le triangle de Pascal.", "Each number in the row is the sum of the two above it in Pascal's triangle.")],
  };
}
