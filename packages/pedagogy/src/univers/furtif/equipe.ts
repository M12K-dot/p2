import { hit, type Move } from "../moteur";

/** Les coups qui font quelque chose : une réponse ratée ne fait rien, ni à l'adversaire ni au score. Les guerriers sans élève pour les mener sont déjà retenus par `holdBack`. */
export const done = <C>(moves: readonly Move<C>[]): (Move<C> & { choice: C })[] => moves.filter((m): m is Move<C> & { choice: C } => m.choice !== null && hit(m));
/** Étoiles d'une partie : zéro sans victoire. */
export const starsOf = (won: boolean, ...plus: boolean[]) => (won ? Math.min(3, 1 + plus.filter(Boolean).length) : 0) as 0 | 1 | 2 | 3;
