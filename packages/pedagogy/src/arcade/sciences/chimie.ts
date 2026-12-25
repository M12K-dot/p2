/** Écriture chimique : formules, ions, équations, molécules, à partir d'une notation courte et vérifiable. */
import type { Species } from "../../labo";
import { formulaOf, parseMol } from "../../labo";
import { type Ctx, body, lab, sub, sup } from "./kit";

type Two = readonly [string, string];
/** Masses molaires atomiques arrondies, comme dans les énoncés d'examen (g/mol). */
export const M_AT: Record<string, number> = { H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40, K: 39, Ca: 40, Ti: 48, Cr: 52, Mn: 55, Fe: 56, Ni: 59, Cu: 63.5, Zn: 65, Br: 80, Ag: 108, I: 127, Ba: 137, Pb: 207 };
/** « Al2(SO4)3 » → { Al: 2, S: 3, O: 12 }. */
export function atomsOf(f: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of f.matchAll(/\(([^)]+)\)(\d*)|([A-Z][a-z]?)(\d*)/g)) {
    if (m[1]) for (const [e, n] of Object.entries(atomsOf(m[1]))) out[e] = (out[e] ?? 0) + n * Number(m[2] || 1);
    else out[m[3]!] = (out[m[3]!] ?? 0) + Number(m[4] || 1);
  }
  return out;
}
export const molar = (f: string) => Object.entries(atomsOf(f)).reduce((s, [e, n]) => { const m = M_AT[e]; if (m === undefined) throw new Error(`masse molaire de ${e} inconnue`); return s + m * n; }, 0);
/** « 2 » charges « + » → ²⁺ ; une seule → ⁺. */
export const q = (n: number) => `${Math.abs(n) > 1 ? sup(Math.abs(n)) : ""}${n > 0 ? "⁺" : "⁻"}`;
export const charge = (t: string) => { const c = t.split("^")[1]; return c ? (c.endsWith("+") ? 1 : -1) * (parseInt(c) || 1) : 0; };
/** « SO4^2- » → SO₄²⁻ ; « H2O » → H₂O. */
export const show = (t: string) => `${t.split("^")[0]!.replace(/\d+/g, (n) => sub(Number(n)))}${charge(t) ? q(charge(t)) : ""}`;
export const species = (t: string): Species => ({ f: show(t), atoms: t.startsWith("e^") ? {} : atomsOf(t.split("^")[0]!), q: charge(t) });

export type Equation = { left: string[]; right: string[]; k: number[] };
/** « 2 H2 + O2 > 2 H2O » : les coefficients écrits sont la réponse ; le plateau refuse une équation fausse. */
export function eq(s: string): Equation {
  const k: number[] = [], side = (x: string) => x.split(" + ").map((t) => { const m = /^(?:(\d+) )?(\S+)$/.exec(t.trim())!; k.push(Number(m[1] ?? 1)); return m[2]!; }), [l, r] = s.split(" > ") as [string, string], left = side(l), right = side(r);
  return { left, right, k };
}
export const showEq = (e: Equation, coef = true) => { const f = (xs: string[], o: number) => xs.map((t, i) => `${coef && e.k[o + i]! > 1 ? `${e.k[o + i]} ` : ""}${show(t)}`).join(" + "); return `${f(e.left, 0)} → ${f(e.right, e.left.length)}`; };
const counts = (e: Equation, sep: string) => [...new Set(e.left.concat(e.right).flatMap((t) => Object.keys(species(t).atoms)))].map((x) => `${x}${sep}${e.left.reduce((s, t, i) => s + (species(t).atoms[x] ?? 0) * e.k[i]!, 0)}`).join(", ");
export function eqBody(c: Ctx, e: Equation, st: Two, o: { readout?: boolean; hints?: Two[] } = {}) {
  const ion = [...e.left, ...e.right].some((t) => t.includes("^"));
  return body(c, st, ["Règle les nombres pour que tout soit conservé.", "Set the numbers so that everything is conserved."],
    lab({ type: "BALANCE", goal: "atoms", left: e.left.map(species), right: e.right.map(species), expected: e.k, max: Math.max(9, ...e.k), readout: o.readout ?? false }),
    [[`${showEq(e)}.`, `${showEq(e)}.`], [`De chaque côté, ${counts(e, " : ")}${ion ? ", et la même charge totale" : ""}.`, `On each side, ${counts(e, ": ")}${ion ? ", and the same total charge" : ""}.`]],
    o.hints ?? [["Équilibre un élément à la fois ; garde les corps simples pour la fin.", "Balance one element at a time; keep free elements for last."], ["On ne change jamais une formule, seulement le nombre placé devant.", "Never change a formula, only the number in front."]]);
}

/** Molécule en ligne : « C-C=C », branches [indice, élément, ordre, haut ou bas]. */
export function mol(chain: string, branches: readonly (readonly [at: number, el: string, order: number, dy: 1 | -1])[] = [], row = 1): string {
  const el = chain.split(/[-=≡]/), or = [...chain].filter((x) => "-=≡".includes(x)).map((x) => "-=≡".indexOf(x) + 1);
  const a = el.map((e, i) => `${e}${i}${row}`), b = or.map((o, i) => `${i}${row}${i + 1}${row}${o}`);
  for (const [i, e, o, dy] of branches) { a.push(`${e}${i}${row + dy}`); b.push(dy < 0 ? `${i}${row - 1}${i}${row}${o}` : `${i}${row}${i}${row + 1}${o}`); }
  const s = `${a.join(",")}|${b.join(",")}`; if (!parseMol(s)) throw new Error(`molécule illisible ${s}`); return s;
}
export const brute = (m: string) => formulaOf(parseMol(m)!, true);
export const build = (c: Ctx, name: Two, ms: string[], palette: string[], o: { cols?: number; implicitH?: boolean; start?: string } = {}) => lab({ type: "MOLECULE", cols: o.cols ?? 7, rows: 3, palette, implicitH: o.implicitH ?? true, expected: ms, name: c.t(...name), start: o.start ?? "" });
