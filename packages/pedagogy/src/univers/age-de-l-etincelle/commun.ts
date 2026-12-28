/** Ce que partagent les moteurs de L'Âge de l'Étincelle : le tirage des sujets, l'échelle d'un groupe, le bilan. */
import { type Difficulty } from "../../rng";
import { RuleError, clamp, field, ranked, type Outcome, type SeatSetup, type Topic } from "../moteur";

export type Place = { topic: string; subject: string };
/** Ce que l'écran a le droit de savoir d'un sujet. */
export const place = (t: Topic): Place => ({ topic: t.label, subject: t.subject });
/** Un geste sans objet (« souffler », « lire ») : vrai seulement s'il est demandé tel quel. */
export const flag = (raw: unknown, k: string): boolean => field(raw, k) === true;
/** Les quantités sont écrites pour quatre artisans ; un groupe plus grand partage le même effort. */
export const share = (n: number): number => 4 / Math.max(1, n);
/**
 * L'effectif qui compte pour `share`. Les guerriers de l'arène retiennent leur geste quand aucun
 * élève n'a réussi (voir `holdBack`) : une équipe mêlée perd donc des manches entières. Ils pèsent
 * moins qu'un élève dans le partage, surtout quand on joue seul (`seul`), et chaque bonne réponse
 * avance d'autant plus.
 */
export const equipe = (seats: readonly SeatSetup[], seul = 0.45): number => { const people = seats.filter((x) => !x.bot).length; return people ? r2(people + (seats.length - people) * (people === 1 ? seul : 0.7)) : seats.length; };
/** Deux décimales : assez fin pour quarante joueurs, et stable d'une machine à l'autre. */
export const r2 = (x: number): number => Math.round(x * 100) / 100;
export const count = (raw: unknown, max: number): number => {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0 || raw > max) throw new RuleError("invalide");
  return raw;
};
export type Base = { base: Difficulty; variant: string; round: number; rounds: number };

/**
 * Le bilan. Une défaite rapporte au mieux une étoile, quand le but était proche ;
 * une victoire en rapporte une, plus ce que `more` ajoute.
 */
export function bilan(o: { reason: string; scores: readonly number[]; won: (seat: number) => boolean; more?: (seat: number) => number; close?: (seat: number) => boolean }): Outcome {
  const scores = o.scores.map((x) => Math.max(0, Math.round(x))), ranks = ranked(scores), wins = scores.map((_, i) => o.won(i));
  return { won: wins.some(Boolean), reason: o.reason, results: scores.map((score, seat) => ({ seat, won: wins[seat]!, rank: ranks[seat]!, score, stars: (wins[seat] ? clamp(1 + (o.more?.(seat) ?? 0), 1, 3) : o.close?.(seat) ? 1 : 0) as 0 | 1 | 2 | 3 })) };
}
