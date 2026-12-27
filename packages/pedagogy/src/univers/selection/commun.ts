/** Petits outils des dix-huit modes de La Sélection. Aucune règle ici : chaque mode tient la sienne dans son fichier. */
import { RuleError, clamp, field, sum } from "../moteur";

export type Stars = 0 | 1 | 2 | 3;
/** Une étoile pour la victoire, puis une par exploit. */
export const stars = (won: boolean, ...more: boolean[]) => (won ? clamp(1 + more.filter(Boolean).length, 1, 3) : 0) as Stars;
/** Une valeur prise dans une liste fermée, sinon le choix est refusé. */
export function oneOf<T extends string>(raw: unknown, k: string, list: readonly T[]): T {
  const v = field(raw, k);
  if (!list.includes(v as T)) throw new RuleError("invalide");
  return v as T;
}
/** Un entier de `a` à `b`. */
export function between(raw: unknown, k: string, a: number, b: number): number {
  const v = field(raw, k);
  if (typeof v !== "number" || !Number.isInteger(v) || v < a || v > b) throw new RuleError("invalide");
  return v;
}
export const mean = (xs: readonly number[]) => (xs.length ? sum(xs) / xs.length : 0);
/** Indices triés du meilleur au moins bon ; à égalité, l'ordre de départ. */
export const best = (xs: readonly number[]) => xs.map((_, i) => i).sort((a, b) => xs[b]! - xs[a]! || a - b);
/** Rangs quand l'ordre se lit sur plusieurs critères, du plus important au moins important. Ex aequo au même rang. */
export function rankBy(keys: readonly (readonly number[])[]): number[] {
  const beats = (a: readonly number[], b: readonly number[]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! > b[i]!; return false; };
  return keys.map((k) => 1 + keys.filter((x) => beats(x, k)).length);
}
