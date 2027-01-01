/** Objectifs secrets : comptés par le serveur, montrés au seul intéressé. */
import type { Affrontement, Objectif } from "./noms";
export type Compteurs = { colonies: number[]; gagnes: Affrontement[]; matieres: string[]; duelsPerdus: number; duelsJoues: number; lois: number; trahi: boolean; allie: boolean };
export const compteurs = (colonie: number): Compteurs => ({ colonies: [colonie], gagnes: [], matieres: [], duelsPerdus: 0, duelsJoues: 0, lois: 0, trahi: false, allie: false });
export const CIBLE: Record<Objectif, number> = { voyageur: 3, "touche-a-tout": 3, fidele: 1, invaincu: 2, legislateur: 1, polymathe: 4 };
export function avancee(o: Objectif, c: Compteurs): number {
  const n = { voyageur: c.colonies.length, "touche-a-tout": c.gagnes.length, fidele: c.allie && !c.trahi ? 1 : 0, invaincu: c.duelsPerdus ? 0 : c.duelsJoues, legislateur: c.lois, polymathe: c.matieres.length }[o];
  return Math.min(CIBLE[o], n);
}
/** Un objectif ne se paie jamais à qui n'a rien réussi de la partie : rester allié ou invaincu sans une réponse juste ne suffit pas. */
const aReussi = (c: Compteurs) => c.gagnes.length + c.matieres.length > 0;
export const atteint = (o: Objectif, c: Compteurs) => aReussi(c) && avancee(o, c) >= CIBLE[o];
export const noter = <T>(l: T[], x: T) => { if (!l.includes(x)) l.push(x); };
/** Une campagne dure des semaines : ses objectifs demandent plus. */
export const cibleC = (o: Objectif, colonies: number): number => ({ voyageur: Math.min(5, colonies), "touche-a-tout": 6, fidele: 1, invaincu: 5, legislateur: 1, polymathe: 5 })[o];
export function avanceeC(o: Objectif, c: Compteurs, colonies: number): number {
  const n = { voyageur: c.colonies.length, "touche-a-tout": c.gagnes.length, fidele: c.allie && !c.trahi ? 1 : 0, invaincu: c.duelsPerdus ? 0 : c.duelsJoues, legislateur: c.lois, polymathe: c.matieres.length }[o];
  return Math.min(cibleC(o, colonies), n);
}
export const atteintC = (o: Objectif, c: Compteurs, colonies: number) => aReussi(c) && avanceeC(o, c, colonies) >= cibleC(o, colonies);
