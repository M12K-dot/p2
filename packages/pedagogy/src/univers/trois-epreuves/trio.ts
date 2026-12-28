/** Équipes de trois : les sièges se suivent par trois. Rien ici ne suppose que la dernière équipe est complète. */
import { hit, type Ev, type Move, type SeatResult } from "../moteur";

export const TRIO = 3;
export const equipe = (seat: number) => Math.floor(seat / TRIO);
export const equipes = (n: number) => Math.ceil(n / TRIO);
export const membres = (n: number, t: number) => [0, 1, 2].map((k) => t * TRIO + k).filter((i) => i < n);
export const memeEquipe = (_: unknown, a: number, b: number) => equipe(a) === equipe(b);
/** Rang d'une équipe parmi les équipes ; les trois membres le partagent. */
export const rangs = (valeurs: readonly number[]) => valeurs.map((v) => 1 + valeurs.filter((x) => x > v).length);
export const etoiles = (gagne: boolean, ...plus: boolean[]): SeatResult["stars"] => (gagne ? Math.min(3, 1 + plus.filter(Boolean).length) : 0) as SeatResult["stars"];
/**
 * Un guerrier de l'arène accompagne les élèves, il ne joue jamais à leur place. Si un camp a des
 * élèves dans la manche et qu'aucun ne réussit, ses guerriers restent sur place : ils ne font rien
 * avancer et ne coûtent rien. Un camp sans élève joue normalement.
 */
export function releve<C>(moves: readonly Move<C>[], camp: (seat: number) => number, sieges: (camp: number) => number[]): { joue: Move<C>[]; reste: Set<number>; bloques: Set<number>; ev: Ev[] } {
  const eleves = new Set<number>(), reussi = new Set<number>(), bloques = new Set<number>(), reste = new Set<number>();
  for (const m of moves) if (!m.bot) { eleves.add(camp(m.seat)); if (m.choice !== null && hit(m)) reussi.add(camp(m.seat)); }
  for (const k of eleves) if (!reussi.has(k)) bloques.add(k);
  for (const m of moves) if (m.bot && bloques.has(camp(m.seat))) reste.add(m.seat);
  const vus = [...bloques].filter((k) => [...reste].some((i) => camp(i) === k));
  return { joue: moves.filter((m) => !reste.has(m.seat)), reste, bloques, ev: vus.map((k) => ({ k: "attente", t: k, to: sieges(k) })) };
}
