/** Équipes de trois : les sièges se suivent par trois. Rien ici ne suppose que la dernière équipe est complète. */
import { hit, type Move, type SeatResult } from "../moteur";

export const TRIO = 3;
export const equipe = (seat: number) => Math.floor(seat / TRIO);
export const equipes = (n: number) => Math.ceil(n / TRIO);
export const membres = (n: number, t: number) => [0, 1, 2].map((k) => t * TRIO + k).filter((i) => i < n);
export const memeEquipe = (_: unknown, a: number, b: number) => equipe(a) === equipe(b);
/** Rang d'une équipe parmi les équipes ; les trois membres le partagent. */
export const rangs = (valeurs: readonly number[]) => valeurs.map((v) => 1 + valeurs.filter((x) => x > v).length);
export const etoiles = (gagne: boolean, ...plus: boolean[]): SeatResult["stars"] => (gagne ? Math.min(3, 1 + plus.filter(Boolean).length) : 0) as SeatResult["stars"];
/** Le camp d'un siège, pour la règle commune : son équipe de trois. Voir `holdBack`. */
export const campTrio = (_: unknown, seat: number): number => equipe(seat);
/** Vrai si l'équipe a des élèves et qu'aucun ne réussit cette manche. `bots` : les places tenues par des guerriers. */
export const sansReussite = <C>(moves: readonly Move<C>[], bots: readonly boolean[], t: number) => { const eleves = membres(bots.length, t).filter((i) => !bots[i]); return eleves.length > 0 && !moves.some((m) => eleves.includes(m.seat) && m.choice !== null && hit(m)); };
/** Des guerriers dont les élèves ont tous fini continuent seuls : plus personne ne peut répondre pour les faire avancer. */
export const campActif = (bots: readonly boolean[], seat: number, actif: (i: number) => boolean): number | null => { const eleves = membres(bots.length, equipe(seat)).filter((i) => !bots[i]); return eleves.length && !eleves.some(actif) ? null : equipe(seat); };
