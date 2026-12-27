/**
 * Boîte à outils des jeux de physique et de chimie. Un générateur décrit un
 * plateau (labo.ts) et sa correction, dans les deux langues ; il ne connaît ni
 * la classe ni la leçon qui l'utilisent.
 */
import type { Dial, LabSpecIn, Shape, Two } from "../../labo";
import { LabSpec, SKINS } from "../../labo";
import { type Body, type Ctx, type Difficulty, type Gen, type Rng, order, q } from "../core";

export type { Body, Ctx, Difficulty, Gen, Rng, Shape, Two };
export type SciDef = { fr: string; en: string; gen: Gen };
/** Un type de jeu : nom de la compétence dans les deux langues, puis le générateur. */
export const def = (fr: string, en: string, gen: Gen): SciDef => ({ fr, en, gen });

export const lab = (spec: LabSpecIn): Pick<Body, "input" | "spec"> => ({ input: "labo", spec: LabSpec.parse(spec) });
const T = (c: Ctx, x: Two) => c.t(x[0], x[1]);
/** Texte dans la langue du jeu, à partir d'un couple (français, anglais). */
export const tr = T;
export function body(c: Ctx, statement: Two, question: Two, board: Pick<Body, "input" | "spec">, solution: Two[], hints: Two[]): Body {
  return { statement: T(c, statement), question: T(c, question), ...board, solution: solution.map((s) => T(c, s)), hints: hints.map((h) => T(c, h)) };
}
/** Nombre décimal exact dans la langue du jeu : dec(c, 25, 10) = 2,5. */
export const dec = (c: Ctx, n: number, d = 1) => c.dec(q(n, d));
/** Nombre déjà décimal (au plus 6 décimales utiles). */
export const fl = (c: Ctx, x: number) => c.dec(q(Math.round(x * 1e6), 1e6));
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n: number) => `${n < 0 ? "⁻" : ""}${[...String(Math.abs(n))].map((x) => SUP[Number(x)]).join("")}`;
const SUBS = "₀₁₂₃₄₅₆₇₈₉";
export const sub = (n: number) => [...String(n)].map((x) => SUBS[Number(x)]).join("");

// ───────── dessins ─────────

type Tone = NonNullable<Extract<Shape, { d: string }>["stroke"]>;
export const path = (d: string, stroke: Tone = "ink", o: { fill?: Tone; w?: number; dash?: boolean } = {}): Shape => ({ d, stroke, ...o });
export const line = (x1: number, y1: number, x2: number, y2: number, stroke: Tone = "ink", w = 2, dash = false): Shape => path(`M${x1} ${y1}L${x2} ${y2}`, stroke, { w, ...(dash ? { dash } : {}) });
export const rect = (x: number, y: number, w: number, h: number, fill: Tone = "soft", stroke: Tone = "ink"): Shape => path(`M${x} ${y}h${w}v${h}h${-w}z`, stroke, { fill });
export const disc = (x: number, y: number, r: number, fill: Tone = "soft", stroke: Tone = "ink"): Shape => path(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, stroke, { fill });
export const txt = (x: number, y: number, text: string, size = 12, at: "start" | "middle" | "end" = "middle", tone: Tone = "ink"): Shape => ({ text, x, y, size, at, tone });
export function arrow(x1: number, y1: number, x2: number, y2: number, stroke: Tone = "clay", w = 2.5): Shape {
  const a = Math.atan2(y2 - y1, x2 - x1), p = (t: number) => `${(x2 - 8 * Math.cos(a + t)).toFixed(1)} ${(y2 - 8 * Math.sin(a + t)).toFixed(1)}`;
  return path(`M${x1} ${y1}L${x2} ${y2}M${p(0.45)}L${x2} ${y2}L${p(-0.45)}`, stroke, { w });
}
/** Trait incliné et ses hachures : un sol, un mur, un miroir. */
export const ground = (x1: number, y1: number, x2: number, y2: number, side: 1 | -1 = 1): Shape[] => {
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 14)), ux = (x2 - x1) / n, uy = (y2 - y1) / n, L = Math.hypot(ux, uy), nx = (-uy / L) * 7 * side, ny = (ux / L) * 7 * side;
  return [line(x1, y1, x2, y2, "ink", 2.5), path(Array.from({ length: n }, (_, i) => `M${(x1 + ux * (i + 0.7)).toFixed(1)} ${(y1 + uy * (i + 0.7)).toFixed(1)}l${(nx - ux * 0.4).toFixed(1)} ${(ny - uy * 0.4).toFixed(1)}`).join(""), "mute", { w: 1.5 })];
};

// ───────── trier dans des zones ─────────

/** [français, anglais, zone, pourquoi (fr), pourquoi (en)] */
export type Item = readonly [fr: string, en: string, bin: number, whyFr?: string, whyEn?: string];
/** « a, b, c. » ; des phrases entières gardent leur propre ponctuation. */
const enum_ = (xs: readonly string[]) => (xs.some((x) => /[.!?…]$/.test(x)) ? xs.join(" ") : `${xs.join(", ")}.`);
const letter = (i: number) => String.fromCharCode(97 + i);
export function tri(r: Rng, d: Difficulty, c: Ctx, statement: Two, question: Two, bins: readonly Two[], items: readonly Item[], hints: Two[], sizes: readonly [number, number, number] = [4, 6, 8]): Body {
  const k = Math.min(items.length, Math.max(sizes[d - 1]!, bins.length)), deck = r.shuffle(items), pick: Item[] = bins.map((_, b) => deck.find((x) => x[2] === b)!);
  if (pick.some((x) => !x)) throw new Error("zone sans étiquette");
  for (const x of deck) if (pick.length < k && !pick.includes(x)) pick.push(x);
  const L = c.l === "en" ? 1 : 0, shown = r.shuffle(pick), at = (b: number) => shown.filter((x) => x[2] === b);
  return body(c, statement, question, lab({
    type: "PLACE", w: 340, h: 200, spots: bins.map((b, i) => ({ id: String(i + 1), x: 0, y: 0, w: 1, h: 1, label: b[L], many: true })),
    chips: shown.map((x, i) => ({ id: letter(i), label: x[L] })), expected: Object.fromEntries(bins.map((_, b) => [String(b + 1), shown.flatMap((x, i) => (x[2] === b ? [letter(i)] : [])).join(",")])),
    why: Object.fromEntries(shown.flatMap((x, i) => { const w = L ? x[4] : x[3]; return w ? [[letter(i), w]] : []; })),
  }), bins.flatMap((b, i): Two[] => (at(i).length ? [[`${b[0]} : ${enum_(at(i).map((x) => x[0]))}`, `${b[1]}: ${enum_(at(i).map((x) => x[1]))}`]] : [])), hints);
}

/** Légender un dessin : une étiquette par emplacement, plus des intrus aux niveaux 2 et 3. */
export type Spot = readonly [x: number, y: number, w: number, h: number, fr: string, en: string];
export function legende(r: Rng, d: Difficulty, c: Ctx, statement: Two, question: Two, pic: Shape[], size: readonly [w: number, h: number], spots: readonly Spot[], extra: readonly Two[], hints: Two[]): Body {
  const L = c.l === "en" ? 1 : 0, n = d === 1 ? Math.min(3, spots.length) : d === 2 ? Math.min(4, spots.length) : spots.length;
  const keep = r.shuffle(spots.map((_, i) => i)).slice(0, n).sort((a, b) => a - b), given = spots.map((_, i) => i).filter((i) => !keep.includes(i));
  const labels: Two[] = [...keep.map((i): Two => [spots[i]![4], spots[i]![5]]), ...r.shuffle(extra).slice(0, d - 1)], shown = r.shuffle(labels), id = (t: Two) => letter(shown.indexOf(t));
  const written = given.map((i): Shape => { const s = spots[i]!; return { ...txt(s[0] + s[2] / 2, s[1] + s[3] / 2 + 4, s[4 + L] as string, 11), halo: true }; });
  return body(c, statement, question, lab({
    type: "PLACE", w: size[0], h: size[1], pic: [...pic, ...written], spots: keep.map((i, k) => { const s = spots[i]!; return { id: String(k + 1), x: s[0], y: s[1], w: s[2], h: s[3] }; }),
    chips: shown.map((t, i) => ({ id: letter(i), label: t[L] })), expected: Object.fromEntries(keep.map((_, k) => [String(k + 1), id(labels[k]!)])),
  }), [[`De haut en bas, puis de gauche à droite : ${byPlace(keep.map((i) => spots[i]!), 4)}.`, `From top to bottom, then left to right: ${byPlace(keep.map((i) => spots[i]!), 5)}.`]], hints);
}
const byPlace = (s: Spot[], k: 4 | 5) => [...s].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((x) => x[k]).join(", ");

/** Relier : chaque emplacement porte un texte, on y pose l'étiquette qui lui correspond. */
export function relier(r: Rng, d: Difficulty, c: Ctx, statement: Two, question: Two, pairs: readonly (readonly [Two, Two])[], hints: Two[], sizes: readonly [number, number, number] = [3, 4, 5]): Body {
  const L = c.l === "en" ? 1 : 0, deck: (readonly [Two, Two])[] = [];
  for (const p of r.shuffle(pairs)) if (deck.length < sizes[d - 1]! + 1 && !deck.some((x) => x[1][0] === p[1][0] || x[0][0] === p[0][0])) deck.push(p);
  const asked = deck.slice(0, Math.min(sizes[d - 1]!, deck.length - (d > 1 ? 1 : 0))), shown = r.shuffle(d > 1 ? deck : asked);
  return body(c, statement, question, lab({
    type: "PLACE", w: 340, h: 200, spots: asked.map((p, i) => ({ id: String(i + 1), x: 0, y: 0, w: 1, h: 1, label: p[0][L] })), chips: shown.map((p, i) => ({ id: letter(i), label: p[1][L] })),
    expected: Object.fromEntries(asked.map((p, i) => [String(i + 1), letter(shown.indexOf(p))])),
  }), asked.map((p): Two => [`${p[0][0]} : ${enum_([p[1][0]])}`, `${p[0][1]}: ${enum_([p[1][1]])}`]), hints);
}

/** Remettre une suite d'étapes dans l'ordre. `must` : étapes toujours montrées, même au niveau 1. */
export function suite(r: Rng, d: Difficulty, c: Ctx, statement: Two, question: Two, steps: readonly Two[], hints: Two[], must: readonly number[] = []): Body {
  const n = Math.max(must.length, Math.min(steps.length, 7, d === 1 ? 4 : d === 2 ? 5 : 7)), keep = [...must, ...r.shuffle(steps.map((_, i) => i).filter((i) => !must.includes(i)))].slice(0, n).sort((a, b) => a - b);
  const o = order(r, keep.map((i) => [tr(c, steps[i]!), i] as const), "asc");
  const cut: Two = n < steps.length && /étape|geste|étage|trajet|chaîne/.test(question[0]) ? [" Certaines étapes ne sont pas montrées.", " Some steps are not shown."] : ["", ""];
  return { statement: T(c, statement) + T(c, cut), question: T(c, question), input: o.input, spec: o.spec, solution: keep.map((i, k) => `${k + 1}. ${tr(c, steps[i]!)}`), hints: hints.map((h) => T(c, h)) };
}

// ───────── régler un appareil ─────────

type Skin = (typeof SKINS)[number];
/** Un réglage : valeur attendue, plage et graduation. La valeur doit tomber sur une graduation, à `tol` crans près. */
export function dial(label: string, unit: string, value: number, o: { min?: number; max: number; step: number; skin?: Skin; tol?: number; pit?: readonly (readonly [value: number, why: string])[] }): Dial {
  const min = o.min ?? 0, k = (v: number) => (v - min) / o.step, e = Math.round(k(value)), n = Math.round(k(o.max));
  if (Math.abs(k(value) - e) > (o.tol ? 0.5000001 : 1e-6)) throw new Error(`${label} : ${value} hors graduation (${o.step})`);
  if (e < 0 || e > n) throw new Error(`${label} : ${value} hors plage ${min}–${o.max}`);
  const seen = new Set([e]), pit = (o.pit ?? []).flatMap(([v, why]) => { const x = Math.round(k(v)); if (Math.abs(k(v) - x) > 0.01 || x < 0 || x > n || Math.abs(x - e) <= (o.tol ?? 0) || seen.has(x)) return []; seen.add(x); return [{ k: x, why }]; });
  const zero = Math.min(n, Math.max(0, Math.round(k(0)))), start = Math.abs(zero - e) > (o.tol ?? 0) ? zero : e > n / 2 ? 0 : n;
  return { label, unit, min, step: o.step, n, skin: o.skin ?? "curseur", start, expected: e, tol: o.tol ?? 0, pit };
}
export const gauge = (...gauges: Dial[]) => lab({ type: "GAUGE", gauges });
/** Réglage au-dessus d'un dessin. */
export const gaugePic = (pic: Shape[], w: number, h: number, ...gauges: Dial[]) => lab({ type: "GAUGE", gauges, pic, w, h });
/** Plage « ronde » qui contient la valeur sans la trahir. */
export function span(value: number, step: number, r: Rng): number { const k = Math.ceil(value / step), top = Math.ceil((k * (1.3 + r.next() * 0.9)) / 10) * 10; return Math.min(300, Math.max(20, top)) * step; }
/** Réglage de 0 à une plage ronde. La graduation s'affine si la valeur tombe entre deux traits, et s'élargit si l'échelle devient trop longue. */
export const set0 = (r: Rng, label: string, unit: string, value: number, wish: number, o: { skin?: Skin; tol?: number; pit?: readonly (readonly [number, string])[] } = {}) => {
  const nice = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].flatMap((e) => [1, 2, 2.5, 3, 4, 5, 6, 8].map((m) => round(m * 10 ** e, 6))), fits = (s: number) => value / s > 0.5 && Math.abs(value / s - Math.round(value / s)) < 1e-6;
  let step = wish, { tol } = o;
  if (!tol) {
    if (!fits(step)) step = [...nice].reverse().find((s) => s < step && fits(s)) ?? step;
    while (value / step > 160) { const up = nice.find((s) => s > step && fits(s)); if (!up) break; step = up; }
    if (value / step > 300) { step = nice.find((s) => value / s <= 150)!; tol = 1; } // valeur sans graduation ronde : au cran près
  } else while (value / step > 160) step = nice.find((s) => s > step)!;
  return dial(label, unit, value, { max: Math.max(span(value, step, r), value), step, ...o, ...(tol ? { tol } : {}) });
};
/** Barres d'énergie ou de quantité : la graduation divise toutes les valeurs. */
export function bars(c: Ctx, items: readonly (readonly [label: Two, value: number, given: boolean])[], o: { top?: number; step?: number } = {}): Pick<Body, "input" | "spec"> {
  const v = items.map((x) => x[1]), hi = Math.max(...v), g = o.step ?? v.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }, 0), k = Math.max(1, Math.ceil(hi / g / 34));
  const step = k > 1 ? g : [5, 4, 2].map((m) => g / m).find((s) => Number.isInteger(s) && hi / s <= 24 && hi / s >= 8) ?? g, max = Math.ceil((o.top ?? hi * 1.15) / step) * step;
  return { input: "bars", spec: { type: "BARS", labels: items.map((x) => tr(c, x[0])), expected: v, given: items.map((x) => x[2]), min: 0, max: Math.min(max, 40 * step), step } } as Pick<Body, "input" | "spec">;
}
/** Petite approximation affichée : « ≈ ». */
export const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
export const until = <V>(draw: () => V, ok: (v: V) => boolean): V => { for (let i = 0; i < 4000; i++) { const v = draw(); if (ok(v)) return v; } throw new Error("tirage impossible"); };
