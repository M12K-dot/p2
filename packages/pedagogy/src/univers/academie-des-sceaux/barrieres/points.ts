/** Points et valeur des participants. Un seul endroit décide de ce qu'un résultat rapporte. */
import type { Affrontement, Handicap, Profil } from "./noms";
import type { Reglages } from "./reglages";

/** Résultat d'une réponse : `score` avant indices, `force` après. */
export type Reponse = { score: number; force: number };
export const reussi = (r: Reponse) => r.score >= 0.6;
/** Ce que vaut un participant quand on le bat. */
export function valeur(r: Pick<Reglages, "valeur">, p: { rang: number; profil: Profil }, prime = false): number {
  const v = Math.min(r.valeur.max, r.valeur.base + r.valeur.rang * Math.max(0, p.rang));
  return Math.round(v * (prime ? 2 : 1));
}
/** Part du gain selon la justesse et les indices : jamais selon la vitesse. */
export const part = (r: Reponse) => (reussi(r) ? Math.max(0.4, Math.min(1, r.force)) : 0);
export const NIVEAU = { 1: 1, 2: 1.4, 3: 1.8 } as const;
/** Gain d'une épreuve réussie, sans adversaire. */
export function gain(r: Pick<Reglages, "gains">, k: Affrontement | "mission", d: 1 | 2 | 3, rep: Reponse, o: { profil?: Profil; fois?: number } = {}): number {
  const plus = o.profil === "erudit" && (k === "mosaique" || k === "conditions") ? 1.25 : o.profil === "batisseur" && k === "territoire" ? 1.25 : 1;
  return Math.round(r.gains[k] * NIVEAU[d] * part(rep) * plus * (o.fois ?? 1));
}
export const HANDICAP: Record<Handicap, { fois: number; /** Aucun indice permis. */ net: boolean; /** Question plus difficile. */ dur: boolean }> = { "sans-indice": { fois: 1.25, net: true, dur: false }, "plus-dur": { fois: 1.5, net: false, dur: true }, "les-deux": { fois: 2, net: true, dur: true } };
/** La contrainte est-elle tenue ? */
export const tenue = (h: Handicap, rep: Reponse) => reussi(rep) && (!HANDICAP[h].net || rep.force >= rep.score);
/** Une épreuve sous condition : le gain monte avec le handicap, et « sans indice » se vérifie. Ratée, elle ne coûte rien. */
export function conditions(r: Pick<Reglages, "gains">, h: Handicap, d: 1 | 2 | 3, rep: Reponse, profil?: Profil): number {
  return tenue(h, rep) ? gain(r, "conditions", d, rep, { profil, fois: HANDICAP[h].fois }) : 0;
}
export type IssueDuel = { gagne: 0 | 1 | null; /** Points de l'attaquant, puis du défenseur. */ points: [number, number] };
/**
 * Un duel : le plus juste l'emporte. Le vainqueur reçoit la valeur du vaincu ; le vaincu n'en perd
 * que la moitié, sans jamais descendre sous zéro. `vite` ne sert qu'à départager deux réponses égales.
 */
export function duel(r: Pick<Reglages, "gains">, a: { rep: Reponse; valeur: number; points: number; profil: Profil; vite?: number }, b: { rep: Reponse; valeur: number; points: number; profil: Profil; vite?: number }): IssueDuel {
  const x = part(a.rep), y = part(b.rep);
  if (!x && !y) return { gagne: null, points: [0, 0] };
  const nul = Math.round(r.gains.duel / 4), tie = Math.abs(x - y) < 0.001;
  if (tie && (a.vite === undefined || b.vite === undefined || a.vite === b.vite)) return { gagne: null, points: [nul, nul] };
  const w: 0 | 1 = tie ? (a.vite! < b.vite! ? 0 : 1) : x > y ? 0 : 1, win = w ? b : a, lose = w ? a : b;
  const pris = lose.valeur + Math.round(r.gains.duel / 2) + (win.profil === "chasseur" ? 2 : 0), perte = Math.min(lose.points, Math.round((lose.valeur / 2) * (lose.profil === "gardien" ? 0.5 : 1)));
  return { gagne: w, points: w ? [-perte, pris] : [pris, -perte] };
}
