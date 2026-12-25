/** Cours et exemple très proche pour une leçon : ce que P2 montre quand il ne calcule pas lui-même la réponse. */
import { ARCADE_NAMES, MEMO_KINDS, arcadeKey, isArcadeKey, memoOf, tipText, type Figure, type Loc } from "../arcade";
import { generate, type Difficulty, type GeneratorKey } from "../generators";
import { estScience, type Competence } from "./lexique";

export type Exemple = { enonce: string; question: string; etapes: string[]; niveau: Difficulty; figure?: Figure };
export type Methode = { astuces: { titre: string; texte: string }[]; exemple: Exemple | null };

/** Générateurs d'exercices sur la même leçon, du plus proche au plus varié. */
export function generateursProches(c: Competence, l: Loc): string[] {
  const noms = [c, `cas-${c}`, `malin-${c}`].filter((n) => (ARCADE_NAMES as readonly string[]).includes(n));
  return noms.map((n) => arcadeKey(n as (typeof ARCADE_NAMES)[number], l)).filter(isArcadeKey);
}

/** Un exemple résolu pas à pas. La graine rend le même exemple à chaque visite. */
export function exempleProche(c: Competence, l: Loc, graine = 7, niveau: Difficulty = 2): Exemple | null {
  const cle = arcadeKey(c as (typeof ARCADE_NAMES)[number], l);
  if (!isArcadeKey(cle)) return null;
  let dessin: Exemple | null = null;
  for (let k = 0; k < 8; k++) {
    const g = generate(cle as GeneratorKey, graine + k * 101, niveau);
    if (!g.solution.length) continue;
    const e: Exemple = { enonce: g.statement, question: g.question, etapes: g.solution, niveau };
    if (!g.figure) return e;
    dessin ??= { ...e, figure: g.figure };
  }
  return dessin;
}

export function methode(c: Competence, l: Loc, graine?: number): Methode {
  const astuces = estScience(c) ? [] : memoOf(c).tips.map((t) => ({ titre: MEMO_KINDS[t[0]][l === "en" ? 1 : 0], texte: tipText(t, l) }));
  return { astuces, exemple: exempleProche(c, l, graine) };
}
