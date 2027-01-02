/**
 * Les trois formes d'une production. Un EXPOSÉ range les étapes d'une méthode ; un SCHÉMA relie chaque élément
 * à sa légende ; un PROBLÈME réunit une question, sa bonne réponse et deux pièges crédibles. Dans les trois cas,
 * l'élève remplit des cases avec des étiquettes, et le serveur sait lesquelles tiennent.
 */
import type { Rng } from "../../rng";
import { options } from "./etabli";
import { FORMES, type Forme } from "./listes";
import type { Stock } from "./matiere";

/** `bon[c]` : étiquettes qui tiennent dans la case c. Pour un problème, cela dépend de la question choisie. */
export type Plan = { forme: Forme; n: number; ask: string; cases: string[]; bac: string[]; bon: number[][]; questions?: { q: number; oui: number; non: number[] }[] };
export type PlanView = { forme: Forme; ask: string; subject: string; notion: string; /** Légende fixe de chaque case, vide si c'est un numéro ou un rôle. */ cases: string[]; bac: string[]; /** Un problème range ses questions en tête du bac : combien. */ tete: number };
export const planView = (s: Stock, p: Plan): PlanView => ({ forme: p.forme, ask: p.ask, subject: s.notions[p.n]!.subject, notion: s.notions[p.n]!.label, cases: [...p.cases], bac: [...p.bac], tete: p.questions?.length ?? 0 });

export function expose(s: Stock, n: number, r: Rng): Plan | null {
  const m = s.methodes.find((x) => x.n === n); if (!m) return null;
  // quatre étapes au plus, gardées dans leur ordre, et deux intruses venues d'une autre méthode
  const keep = r.shuffle(m.steps.map((_, i) => i)).slice(0, 4).sort((a, b) => a - b).map((i) => m.steps[i]!), other = s.methodes.filter((x) => x.n !== n).flatMap((x) => x.steps).filter((x) => !m.steps.includes(x));
  const bac = r.shuffle([...keep, ...r.shuffle([...new Set(other)]).slice(0, 2)]);
  return { forme: "expose", n, ask: m.ask, cases: keep.map(() => ""), bac, bon: keep.map((x) => [bac.indexOf(x)]) };
}
export function schema(s: Stock, n: number, r: Rng): Plan | null {
  const own = s.faits.filter((f) => f.n === n), groups = [...new Set(own.map((f) => f.p))].map((p) => own.filter((f) => f.p === p)).sort((a, b) => b.length - a.length), g = groups[0];
  if (!g || g.length < 2) return null;
  const rows = r.shuffle(g).slice(0, 4), bac = r.shuffle([...new Set([...rows.map((f) => f.right), ...rows.flatMap((f) => f.wrong)])].slice(0, 6));
  return { forme: "schema", n, ask: rows[0]!.ask, cases: rows.map((f) => f.left), bac, bon: rows.map((f) => [bac.indexOf(f.right)]) };
}
export function probleme(s: Stock, n: number, r: Rng): Plan | null {
  const own = r.shuffle(s.faits.filter((f) => f.n === n && f.wrong.length >= 2)), a = own[0]; if (!a) return null;
  // deux questions au choix, à condition de parler du même énoncé : c'est lui qui est affiché
  const b = own.find((f) => f !== a && f.ask === a.ask && f.left !== a.left && f.right !== a.right) ?? null, both = b ? [a, b] : [a], answers = r.shuffle([...new Set(both.flatMap((f) => options(f, r, 3).opts))]).slice(0, 6), qs = both.map((f) => f.left), bac = [...qs, ...answers];
  const questions = both.map((f, q) => ({ q, oui: bac.indexOf(f.right, qs.length), non: f.wrong.map((w) => bac.indexOf(w, qs.length)).filter((i) => i >= 0) })).filter((x) => x.oui >= 0 && x.non.length >= 2);
  return questions.length === both.length ? { forme: "probleme", n, ask: a.ask, cases: ["", "", "", ""], bac, bon: [], questions } : null;
}
const FAIT = { expose, schema, probleme };
/** Le premier plan possible de cette forme, en commençant par la notion voulue. */
export function planDe(s: Stock, forme: Forme, n: number, r: Rng): Plan {
  const order = [n, ...s.notions.map((_, i) => i).filter((i) => i !== n)];
  for (const k of order) { const p = FAIT[forme](s, k, r); if (p) return p; }
  for (const f of FORMES) for (const k of order) { const p = FAIT[f](s, k, r); if (p) return p; }
  throw new Error("atelier sans matière");
}
/** Étiquettes qui tiennent dans une case, vu le reste. */
export function tient(p: Plan, cases: readonly (number | null)[], c: number): number[] {
  if (p.forme !== "probleme") return p.bon[c]!;
  if (c === 0) return p.questions!.map((q) => q.q);
  const q = p.questions!.find((x) => x.q === cases[0]); if (!q) return [];
  return c === 1 ? [q.oui] : q.non.filter((i) => cases[c === 2 ? 3 : 2] !== i);
}
/** Cases justes. Un piège posé deux fois ne compte qu'une fois. */
export const justes = (p: Plan, cases: readonly (number | null)[]): boolean[] => {
  if (p.forme !== "probleme") return p.cases.map((_, c) => cases[c] != null && p.bon[c]!.includes(cases[c]!));
  const q = p.questions!.find((x) => x.q === cases[0]);
  return [!!q, !!q && cases[1] === q.oui, !!q && cases[2] != null && q.non.includes(cases[2]!), !!q && cases[3] != null && q.non.includes(cases[3]!) && cases[3] !== cases[2]];
};
export const compte = (xs: readonly boolean[]) => xs.filter(Boolean).length;
/** L'œuvre juste, case par case. Ne part au navigateur qu'une fois le tour fini. */
export const bonne = (p: Plan): (string | null)[] => { const cases: (number | null)[] = p.cases.map(() => null); p.cases.forEach((_, c) => { cases[c] = tient(p, cases, c)[0] ?? null; }); return cases.map((x) => (x === null ? null : p.bac[x]!)); };
