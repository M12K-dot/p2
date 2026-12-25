/**
 * Outils communs aux « situations » : pour les leçons les moins fournies, chaque type de question
 * tire au hasard une vraie situation parmi plusieurs (un marché, un chantier, un trajet…), chacune
 * avec trois niveaux de difficulté. Ce ne sont pas les mêmes énoncés avec d'autres nombres.
 *
 * Règles : un type « situ-<compétence> » ne travaille qu'une compétence, donc une seule leçon ;
 * chaque situation a au moins une correction et un indice ; les réponses sont des nombres exacts
 * (entiers ou rationnels), un choix ou plusieurs nombres ; tests/situ.test.ts recalcule chaque
 * réponse de façon indépendante, à partir du texte anglais.
 */
import type { Body, Ctx, Gen, Rng } from "./core";
import type { Difficulty } from "../rng";
import type { BaseName } from "./registry";

export type Case = (r: Rng, d: Difficulty, c: Ctx) => Body;
export type SituEntry = { base: BaseName; gen: Gen; cases: number };
/** Un type de question fait de plusieurs situations, tirées à parts égales. */
export const situ = (base: BaseName, cases: readonly Case[]): SituEntry => ({ base, cases: cases.length, gen: (r, d, c) => r.pick(cases)(r, d, c) });
/** Deux valeurs différentes. */
export function two(r: Rng, f: () => number): [number, number] { const a = f(); let b = f(); while (b === a) b = f(); return [a, b]; }
