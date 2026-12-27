/** Équipes de trois : les sièges se suivent par trois. Rien ici ne suppose que la dernière équipe est complète. */
import type { SeatResult } from "../moteur";

export const TRIO = 3;
export const equipe = (seat: number) => Math.floor(seat / TRIO);
export const equipes = (n: number) => Math.ceil(n / TRIO);
export const membres = (n: number, t: number) => [0, 1, 2].map((k) => t * TRIO + k).filter((i) => i < n);
export const memeEquipe = (_: unknown, a: number, b: number) => equipe(a) === equipe(b);
/** Rang d'une équipe parmi les équipes ; les trois membres le partagent. */
export const rangs = (valeurs: readonly number[]) => valeurs.map((v) => 1 + valeurs.filter((x) => x > v).length);
export const etoiles = (gagne: boolean, ...plus: boolean[]): SeatResult["stars"] => (gagne ? Math.min(3, 1 + plus.filter(Boolean).length) : 0) as SeatResult["stars"];
