/** Outils communs aux jeux de fin de primaire : calculs à trous, compteurs, étapes, réserves. */
import { type Body, type Ctx, type Item, type Rng, type SciDef, type Shape, type Two, arrow, bars, body, def, dial, disc, fl, gauge, gaugePic, lab, line, path, rect, relier, sub, tr, tri, txt, until } from "../kit";
import { type Pit, type Reglage, type Scenes, mes } from "../cas-kit";
import { distinct, gcd, lcm, order } from "../../core";

/** Même texte dans les deux langues (un calcul, un nombre déjà mis en forme). */
export const e = (s: string): Two => [s, s];
export const pool = <V>(n: number, f: (i: number) => V): V[] => Array.from({ length: n }, (_, i) => f(i));
export const idOf = (i: number) => String.fromCharCode(97 + i);
export const ens = (c: Ctx, xs: readonly (number | string)[]) => `{${xs.join(c.l === "en" ? "; " : " ; ")}}`;
export const asc = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);
export const s = (n: number) => (n > 1 ? "s" : "");
export const divs = (n: number) => pool(n, (i) => i + 1).filter((x) => n % x === 0);
export const premier = (n: number) => divs(n).length === 2;
export const mults = (k: number, m: number) => pool(Math.floor(m / k), (i) => k * (i + 1));
/** Facteurs premiers, du plus petit au plus grand. */
export const facteurs = (n: number) => { const out: number[] = []; for (let p = 2; n > 1; p++) while (n % p === 0) { out.push(p); n /= p; } return out; };
export const prod = (xs: readonly number[]) => xs.reduce((a, b) => a * b, 1);
/** Un réglage dont la valeur tombe pile sur la graduation, sans échelle trop longue. */
export const reg = (r: Rng, c: Ctx, st: Two, qu: Two, g: Reglage, pit: readonly Pit[], sol: Two[], hints: Two[]): Body => { const k = g[2] / g[3]; if (Math.abs(k - Math.round(k)) > 1e-6 || k > 150 || k < 1) throw new Error(`réglage : ${g[2]} au pas de ${g[3]}`); return mes(r, c, st, qu, g, pit.filter((p) => p[0] !== g[2]), sol, hints); };
/** Un cadran avec ses erreurs classiques. */
export const cad = (c: Ctx, label: Two, unit: string, value: number, max: number, pit: readonly Pit[] = [], o: { min?: number; step?: number; skin?: "compteur" | "curseur" | "thermo" } = {}) =>
  dial(tr(c, label), unit, value, { max, step: o.step ?? 1, skin: o.skin ?? "compteur", ...(o.min === undefined ? {} : { min: o.min }), pit: pit.map(([v, fr, en]) => [v, c.t(fr, en)] as const) });
/** Compteurs à régler un par un. */
export const compteurs = (c: Ctx, st: Two, qu: Two, items: readonly (readonly [Two, number, number])[], pit: readonly (readonly [readonly number[], string, string])[], sol: Two[], hints: Two[]): Body =>
  body(c, st, qu, lab({ type: "COUNT", style: "list", centre: "", items: items.map(([l, expected, max]) => ({ label: tr(c, l), expected, max })), pit: pit.filter((p) => p[0].join() !== items.map((x) => x[1]).join()).map(([v, f, a]) => ({ v: v.join(","), why: c.t(f, a) })) }), sol, hints);
/** Une grille de nombres écrits ; on colorie les cases choisies dans la grille du bas. */
export function cases(c: Ctx, st: Two, qu: Two, xs: readonly number[], cols: number, ok: (x: number) => boolean, sol: Two[], hints: Two[]): Body {
  const rows = xs.length / cols, u = 46, v = 30, x0 = (320 - cols * u) / 2, X = (i: number) => x0 + i * u, Y = (j: number) => 6 + j * v;
  return body(c, st, qu, lab({ type: "CELLS", cols, rows, w: 320, h: rows * v + 12, pic: [rect(x0, 6, cols * u, rows * v, "none"), path([...pool(cols - 1, (i) => `M${X(i + 1)} 6v${rows * v}`), ...pool(rows - 1, (j) => `M${x0} ${Y(j + 1)}h${cols * u}`)].join(""), "line", { w: 1.5 }), ...xs.map((x, i) => txt(X(i % cols) + u / 2, Y(Math.floor(i / cols)) + 20, c.n(x), 14))], expected: xs.map((x) => (ok(x) ? "1" : "0")).join("") }), sol, hints);
}
/** Des calculs à trous. Une ligne = des mots séparés par des espaces : « ? » est une case, « 3/? » une fraction, « _ » une espace dans un mot. Les deux langues ont le même nombre de mots. */
export function trous(c: Ctx, st: Two, qu: Two, rows: readonly (string | Two)[], vals: readonly (number | string)[], puces: readonly (number | string)[], sol: Two[], hints: Two[]): Body {
  const FR = /^(\?|\d+)\/(\?|\d+)$/, sw = 42, L = rows.map((x) => (typeof x === "string" ? e(x) : x).map((t) => t.split(" "))), W = (t: string, z: number): number => (t === "?" ? sw : FR.test(t) ? Math.max(...t.split("/").map((x) => (x === "?" ? sw : x.length * z * 0.58))) + 8 : Math.max(8, t.length * z * 0.56));
  const pic: Shape[] = [], spots: { id: string; x: number; y: number; w: number; h: number; label: string }[] = [], box = (x: number, y: number) => spots.push({ id: String(spots.length + 1), x: Math.round(x - sw / 2), y: Math.round(y), w: sw, h: 32, label: "?" });
  let y = 4;
  for (const [f, a] of L as [string[], string[]][]) {
    if (f.length !== a.length) throw new Error(`lignes différentes : ${f.join(" ")}`);
    const both = f.map((t, i) => [t, a[i]!] as const), wide = (z: number) => both.reduce((n, t) => n + Math.max(W(t[0], z), W(t[1], z)), 0) + 8 * (f.length - 1), z = [20, 18, 16, 14].find((q) => wide(q) <= 334);
    if (!z) throw new Error(`ligne trop longue : ${f.join(" ")}`);
    const h = f.some((t) => FR.test(t)) ? (f.some((t) => FR.test(t) && t.includes("?")) ? 86 : 58) : 42, m = y + h / 2; let x = 170 - wide(z) / 2;
    for (const t of both) {
      const w = Math.max(W(t[0], z), W(t[1], z)), mid = x + w / 2, u = c.l === "en" ? t[1] : t[0];
      if (t[0] === "?") box(mid, m - 16);
      else if (FR.test(t[0])) { const [n, k] = u.split("/") as [string, string]; pic.push(line(x + 1, m, x + w - 1, m, "ink", 2.5)); if (n === "?") box(mid, m - 38); else pic.push(txt(mid, m - 8, n, z)); if (k === "?") box(mid, m + 6); else pic.push(txt(mid, m + z + 2, k, z)); }
      else pic.push(txt(mid, m + z * 0.35, u.replace(/_/g, " "), z));
      x += w + 8;
    }
    y += h;
  }
  const all = [...new Set([...vals, ...puces])]; if (all.every((x) => typeof x === "number")) (all as number[]).sort((a, b) => a - b); else all.sort();
  if (vals.length !== spots.length) throw new Error(`${vals.length} valeurs pour ${spots.length} cases`);
  return body(c, st, qu, lab({ type: "PLACE", w: 340, h: y + 4, pic, reuse: true, spots, chips: all.map((x, i) => ({ id: idOf(i), label: typeof x === "number" ? c.n(x) : x })), expected: Object.fromEntries(vals.map((v, i) => [String(i + 1), idOf(all.indexOf(v))])) }), sol, hints);
}
/** Ranger des étiquettes ; la réponse suit leur valeur. */
export const ranger = (r: Rng, c: Ctx, st: Two, qu: Two, items: readonly (readonly [Two, number])[], dir: "asc" | "desc", sol: Two[], hints: Two[]): Body => { const o = order(r, items.map((x) => [tr(c, x[0]), x[1]] as const), dir); return body(c, st, qu, { input: o.input, spec: o.spec }, [...sol, e(`${o.sorted.join(c.t(" ; ", "; "))}.`)], hints); };
/** Les étapes d'un calcul, dans l'ordre. */
export const etapes = (r: Rng, c: Ctx, st: Two, qu: Two, pas: readonly Two[], hints: Two[]): Body => { const o = order(r, pas.map((p, i) => [tr(c, p), i] as const), "asc"); return body(c, st, qu, { input: o.input, spec: o.spec }, pas.map((p, i): Two => [`${i + 1}. ${p[0]}`, `${i + 1}. ${p[1]}`]), hints); };
/** Des touches qui multiplient ou divisent : seul compte le facteur total. */
export const touches = (r: Rng, c: Ctx, st: Two, qu: Two, start: string, target: string, keys: readonly (readonly [label: string, n: number, d: number])[], way: readonly number[], sol: Two[], hints: Two[], readout = false): Body => {
  const ord = r.shuffle(keys.map((_, i) => i)), id = (i: number) => idOf(ord.indexOf(i));
  return body(c, st, qu, lab({ type: "MOVES", kind: "scale", start, target, limit: way.length + 1, readout, moves: ord.map((i) => ({ id: id(i), label: keys[i]![0], n: keys[i]![1], d: keys[i]![2] })), factor: { n: way.reduce((p, i) => p * keys[i]![1], 1), d: way.reduce((p, i) => p * keys[i]![2], 1) }, expected: way.map(id).join(",") }), sol, hints);
};
/** Un chemin d'états : chaque coup mène d'un état à un autre. */
export const route = (r: Rng, c: Ctx, st: Two, qu: Two, start: Two, but: Two, coups: readonly Two[], arcs: readonly (readonly [Two, number, Two])[], way: readonly number[], limit: number, sol: Two[], hints: Two[]): Body => {
  const ord = r.shuffle(coups.map((_, i) => i)), id = (i: number) => idOf(ord.indexOf(i));
  return body(c, st, qu, lab({ type: "MOVES", kind: "route", start: tr(c, start), target: tr(c, but), limit, moves: ord.map((i) => ({ id: id(i), label: tr(c, coups[i]!) })), edges: Object.fromEntries(arcs.map(([a, i, b]) => [`${tr(c, a)}|${id(i)}`, tr(c, b)])), expected: way.map(id).join(",") }), sol, hints);
};
/** Tous les arcs permis depuis un nombre, et un plus court chemin vers le but (null : aucun). */
export const trajet = <S extends string | number>(a: S, b: S, sauts: readonly ((x: S) => S | null)[]) => {
  const vu = new Map<S, number[]>([[a, []]]), arcs: [S, number, S][] = [], q = [a];
  for (let x = q.shift(); x !== undefined; x = q.shift()) for (const [i, f] of sauts.entries()) { const y = f(x); if (y === null) continue; arcs.push([x, i, y]); if (!vu.has(y)) { vu.set(y, [...vu.get(x)!, i]); q.push(y); } }
  return { arcs, way: vu.get(b) ?? null };
};
/** Réserve d'étiquettes à trier : `k` par zone, toutes différentes. */
export const reserve = (r: Rng, bins: number, k: number, make: () => Item | null): Item[] => {
  const out: Item[] = [];
  for (let i = 0; i < 8000 && out.length < bins * k; i++) { const x = make(); if (x && !out.some((y) => y[0] === x[0]) && out.filter((y) => y[2] === x[2]).length < k) out.push(x); }
  if (out.length < bins * k) throw new Error("réserve trop petite");
  return out;
};
/** Réserve de paires à relier : jamais deux fois la même valeur. */
export const paires = (r: Rng, k: number, make: () => readonly [Two, Two, number | string] | null): [Two, Two][] => {
  const out: (readonly [Two, Two, number | string])[] = [];
  for (let i = 0; i < 8000 && out.length < k; i++) { const x = make(); if (x && !out.some((y) => y[0][0] === x[0][0] || y[1][0] === x[1][0] || y[2] === x[2])) out.push(x); }
  if (out.length < k) throw new Error("réserve trop petite");
  return out.map(([a, b]) => [a, b]);
};
export const NOMS = ["Awa", "Paul", "Fatou", "Jean", "Moussa", "Rose", "Ali", "Grace", "Eric", "Mado"] as const;
