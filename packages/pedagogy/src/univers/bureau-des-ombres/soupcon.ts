/**
 * Comment une table soupçonne. Les guerriers ne savent jamais qui se cache : ils partent de ce qu'un
 * élève verrait à leur place, et pèsent chaque hypothèse « et si c'était lui ? ».
 */
import type { Rng } from "../../rng";
import type { Card, CriminelState } from "./criminel";

/** Tire au sort selon le poids ; une piste nette l'emporte presque toujours, une table partagée hésite. */
export function weigh<T>(list: readonly { x: T; w: number }[], sharp: number, r: Rng): T {
  const p = list.map((a) => a.w ** sharp), sum = p.reduce((a, b) => a + b, 0); let k = r.next() * sum;
  for (const [i, a] of list.entries()) { k -= p[i]!; if (k < 0) return a.x; }
  return list.at(-1)!.x;
}
/** Deux fiches qui ne peuvent pas être vraies ensemble. */
const clash = (a: Card, b: Card) => a.by !== b.by && a.t === b.t && a.v !== b.v;
/**
 * Poids de chaque suspect, vu du siège `me` (un enquêteur) : « si `k` ment, tous les autres disent vrai ».
 * Une hypothèse qui laisse deux autres fiches se contredire ne tient pas et tombe à zéro. Parmi celles qui
 * tiennent, une fiche contredite pèse lourd, une fiche confirmée rassure, une fiche que personne n'a recoupée intrigue.
 */
export function suspects(cards: readonly Card[], n: number, me: number): { x: number; w: number }[] {
  const all = Array.from({ length: n }, (_, k) => k).filter((k) => k !== me), rate = (k: number) => {
    const rest = cards.filter((c) => c.by !== k), own = cards.filter((c) => c.by === k);
    if (rest.some((a) => a.checked === false || rest.some((b) => clash(a, b)))) return 0;
    return own.reduce((w, c) => w * (c.checked === false || rest.some((a) => clash(a, c)) ? 1.6 : c.checked || rest.some((a) => a.t === c.t) ? 0.72 : 0.95), 1);
  }, list = all.map((x) => ({ x, w: rate(x) }));
  return list.some((a) => a.w > 0) ? list : all.map((x) => ({ x, w: 1 }));
}
/** Ce qu'un enquêteur garde en tête : ses fiches, celles vérifiées, les dernières, et une partie des plus anciennes. */
export const recall = (s: CriminelState, me: number, keep: number, r: Rng): Card[] => s.cards.filter((c) => c.by === me || c.checked !== null || c.round >= s.round - 1 || r.next() < keep);
/** Ce que le tableau, visible de tous, reproche à `o` : de quoi dire tout haut pourquoi on le vise. */
export function grounds(cards: readonly Card[], n: number, by: number, o: number): { x: "verifiee" | "contredit" | "autres" | "muet"; t?: number; n?: number } | null {
  const own = cards.filter((c) => c.by === o), bad = own.find((c) => c.checked === false); if (bad) return { x: "verifiee", t: bad.t };
  // un mensonge n'a qu'un auteur : on ne reproche pas à quelqu'un une fiche que plusieurs confirment
  const open = own.filter((c) => c.checked === null).map((c) => ({ c, no: new Set(cards.filter((a) => clash(a, c)).map((a) => a.by)), yes: new Set(cards.filter((a) => a.by !== o && a.t === c.t && a.v === c.v).map((a) => a.by)) })).filter((a) => a.no.size > a.yes.size).sort((a, b) => b.no.size - a.no.size);
  const mine = open.find((a) => a.no.has(by)); if (mine) return { x: "contredit", t: mine.c.t }; if (open[0]) return { x: "autres", t: open[0].c.t, n: open[0].no.size };
  const given = Array.from({ length: n }, (_, k) => cards.filter((c) => c.by === k).length); return cards.length >= n && given.every((g, k) => k === o || g > given[o]!) ? { x: "muet" } : null;
}
/** La fiche que le conseil fait vérifier : celle que les autres contredisent le plus, sinon la dernière. */
export const doubtful = (cards: readonly Card[], by: number): Card | null => { const own = cards.filter((c) => c.by === by && c.checked === null), no = (c: Card) => cards.filter((a) => clash(a, c)).length; return own.length ? own.reduce((a, b) => (no(b) >= no(a) ? b : a)) : null; };
