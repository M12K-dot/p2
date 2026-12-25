/**
 * Quêtes de physique et de chimie : une histoire en cinq étapes, où chaque
 * résultat sert à la suivante. Les cinq étapes d'une partie reçoivent le même
 * tirage (GameRules.thread) : les mêmes nombres du début à la fin. Une étape
 * redonne toujours ce qu'il faut savoir : une erreur ne bloque pas la suite.
 */
import type { Body, Ctx, Difficulty, Rng, Two } from "../kit";

export type Steps = readonly [Body, Body, Body, Body, Body];
export type SciQuest = {
  title: Two;
  /** L'accroche, une phrase ou deux : qui, où, quel problème. */
  pitch: Two;
  /** Notion travaillée par chaque étape (nom d'un jeu de gen-*.ts). La première notion présente dans la classe décide du chapitre. */
  notions: readonly [string, string, string, string, string];
  /** « CLASSE:MATIÈRE » → niveau le plus haut que le programme permet. */
  classes: Readonly<Record<string, 1 | 2 | 3>>;
  steps: (r: Rng, d: Difficulty, c: Ctx) => Steps;
};
export type SciQuests = Readonly<Record<string, SciQuest>>;
