/**
 * Ce que partagent les modes de L'Académie des Sceaux : les cinq sceaux, leur roue, les signes
 * d'un fléau, le cercle qui protège l'équipe.
 *
 * La roue se lit dans un seul sens : l'onde éteint la braise, la braise brûle la racine, la racine
 * fend le roc, le roc arrête le souffle, le souffle disperse l'onde. Un fléau a la nature d'un sceau.
 */
import type { Outcome, SeatResult } from "../moteur";
import { clamp, ranked } from "../moteur";
import { N, SEALS, effect } from "./noms";

export * from "./noms";
export const signsOf = (nature: number): number[] => [nature, (nature + N - 1) % N];
export const bears = (nature: number, sign: number) => signsOf(nature).includes(sign);
export type Tried = { seal: number; eff: number };
/** Natures encore possibles d'après ce que tout le monde a vu. */
export const possible = (signs: readonly number[], tried: readonly Tried[]) => SEALS.map((_, k) => k).filter((k) => signs.every((s) => bears(k, s)) && tried.every((t) => effect(t.seal, k) === t.eff));

export type Stars = 0 | 1 | 2 | 3;
export const stars = (n: number): Stars => clamp(Math.round(n), 0, 3) as Stars;
/** Fin d'un mode où l'équipe gagne ou perd ensemble. La part de chacun se voit au classement. */
export function together(points: readonly number[], won: boolean, reason: string, fine: (seat: number) => number): Outcome {
  const ranks = ranked(points);
  return { won, reason, results: points.map((p, seat): SeatResult => ({ seat, won, rank: ranks[seat]!, score: Math.round(p), stars: won ? stars(1 + fine(seat)) : 0 })) };
}
/** Fin d'un mode chacun pour soi : le premier gagne, à condition d'avoir marqué. */
export function alone(points: readonly number[], reason: string, fine: (seat: number) => number): Outcome {
  const pts = points.map((p) => Math.max(0, Math.round(p))), ranks = ranked(pts), top = Math.max(...pts) > 0;
  return { won: top, reason: top ? reason : "personne", results: pts.map((score, seat): SeatResult => { const won = top && ranks[seat] === 1; return { seat, won, rank: ranks[seat]!, score, stars: won ? stars(1 + fine(seat)) : top && ranks[seat]! <= Math.ceil(pts.length / 3) && score > 0 ? 1 : 0 }; }) };
}
