/** Les clauses d'un contrat : un calcul par clause, et ce que le papier prétend. Une clause piégée se trompe en ta défaveur. */
import type { Rng } from "../../rng";

export const CLAUSES = ["versements", "remise", "duree", "sacs", "partage", "interet", "moyenne"] as const;
export type ClauseKind = (typeof CLAUSES)[number];
/** `n` : les nombres du calcul. `dit` : le résultat écrit sur le papier. */
export type Clause = { k: ClauseKind; n: number[]; dit: number };
/** Le vrai résultat. Tout élève peut le refaire : c'est là tout le jeu. */
export function juste(c: Pick<Clause, "k" | "n">): number {
  const [a = 0, b = 0, d = 0] = c.n;
  switch (c.k) {
    case "versements": return a * b;
    case "remise": return b - (b * a) / 100;
    case "duree": return b - a + 1;
    case "sacs": return a * b - d;
    case "partage": return a / b;
    case "interet": return a + (a * b) / 100;
    case "moyenne": return (a + b + d) / 3;
  }
}
/** Vrai quand un résultat plus grand arrange celui qui signe : le piège l'écrit alors plus petit. */
const POUR_TOI: Record<ClauseKind, boolean> = { versements: true, remise: false, duree: true, sacs: true, partage: true, interet: false, moyenne: true };
const nombres: Record<ClauseKind, (r: Rng, d: number) => number[]> = {
  versements: (r, d) => [r.int(3, 6 + 2 * d), r.int(4, 8 + 4 * d)],
  remise: (r, d) => [r.pick(d > 1 ? [5, 15, 25, 30] : [10, 20, 25, 50]), r.int(2, 6 + 2 * d) * 20],
  duree: (r) => { const a = r.int(2, 14); return [a, a + r.int(5, 14)]; },
  sacs: (r, d) => { const a = r.int(3, 6 + d), b = r.int(5, 8 + 3 * d); return [a, b, r.int(4, 10)]; },
  partage: (r, d) => { const b = r.int(3, 6 + d); return [b * r.int(6, 10 + 4 * d), b]; },
  interet: (r, d) => [r.int(2, 5 + 2 * d) * 20, r.pick(d > 1 ? [5, 15, 25, 30] : [10, 20, 50])],
  moyenne: (r, d) => { const m = r.int(8, 14 + 4 * d), x = r.int(1, 5); return r.shuffle([m - x, m, m + x]); },
};
/** Une clause honnête, ou piégée d'un écart qui rétrécit avec la difficulté. */
export function clause(k: ClauseKind, r: Rng, dur: number, piege: boolean): Clause {
  const n = nombres[k](r, dur), v = juste({ k, n }); if (!piege) return { k, n, dit: v };
  // l'erreur de durée classique : oublier de compter le premier jour
  const e = k === "duree" ? 1 : dur > 2 ? r.int(1, 2) : r.int(2, dur > 1 ? 4 : 6);
  return { k, n, dit: POUR_TOI[k] ? Math.max(1, v - e) : v + e };
}
