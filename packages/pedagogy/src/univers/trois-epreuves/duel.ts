/** Ce que les deux modes de duels partagent : tirer les paires au sort, compter les touches, désigner un vainqueur. */
import type { Rng } from "../../rng";

export type Duel = { a: number; /** null : personne en face, le maître d'arène prend la place. */ b: number | null; sa: number; sb: number; /** Force cumulée, pour départager. */ fa: number; fb: number };
export const nouveauDuel = (a: number, b: number | null): Duel => ({ a, b, sa: 0, sb: 0, fa: 0, fb: 0 });
export const duelDe = (ds: readonly Duel[], seat: number) => ds.find((d) => d.a === seat || d.b === seat);
/** Une liste de sièges, prise deux par deux. Le dernier d'une liste impaire affronte le maître. */
export const paires = (order: readonly number[]): Duel[] => Array.from({ length: Math.ceil(order.length / 2) }, (_, i) => nouveauDuel(order[2 * i]!, order[2 * i + 1] ?? null));
/** Vrai si `a` l'emporte : les touches, puis la force, puis le tirage au sort. */
export const gagneA = (d: Duel, r: Rng) => (d.sa !== d.sb ? d.sa > d.sb : Math.abs(d.fa - d.fb) > 1e-9 ? d.fa > d.fb : d.b === null || r.next() < 0.5);
