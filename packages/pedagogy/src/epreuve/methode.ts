/** Cours et exemple très proche pour une leçon : ce que P2 montre quand il ne calcule pas lui-même la réponse. */
import { ARCADE_NAMES, MEMO_KINDS, arcadeKey, isArcadeKey, memoOf, tipText, type Figure, type Loc } from "../arcade";
import { generate, type Difficulty, type GeneratorKey } from "../generators";
import { isBoard } from "../validate";
import { isLab } from "../labo";
import { resoudre } from "./resoudre";
import { estScience, type Competence } from "./lexique";

export type Exemple = { enonce: string; question: string; etapes: string[]; niveau: Difficulty; figure?: Figure };
export type Methode = { astuces: { titre: string; texte: string }[]; exemple: Exemple | null };

/** Générateurs d'exercices sur la même leçon, du plus proche au plus varié. */
export function generateursProches(c: Competence, l: Loc): string[] {
  const noms = [c, `cas-${c}`, `malin-${c}`].filter((n) => (ARCADE_NAMES as readonly string[]).includes(n));
  return noms.map((n) => arcadeKey(n as (typeof ARCADE_NAMES)[number], l)).filter(isArcadeKey);
}

/** Factoriser se joue en cartes à relier dans P2 : ici, une vraie question d'épreuve, résolue par le même calcul que celles de l'élève. */
function factorisation(l: Loc, graine: number): Exemple | null {
  const a = 2 + (graine % 7), b = 1 + (graine % 5), k = 2 + (graine % 3), enonce = [`E = (x + ${a})² − ${(b + 4) ** 2}`, `E = ${k}x² − ${k * (a + 1) ** 2}`, `E = (x − ${b})(2x + ${a}) + (x − ${b})(x + ${k})`][graine % 3]!, question = l === "en" ? "Factorise E." : "Factoriser E.";
  const r = resoudre({ texte: question, enonce, locale: l, matiere: "MATH", level: l === "en" ? "FORM_4" : "TROISIEME" });
  return r && { enonce, question, etapes: r.etapes.slice(1), niveau: 2 };
}

/**
 * Un exemple résolu pas à pas. La graine rend le même exemple à chaque visite. On préfère
 * une question ordinaire : cartes à relier et plateaux n'expliquent pas une question d'épreuve.
 */
export function exempleProche(c: Competence, l: Loc, graine = 7, niveau: Difficulty = 2): Exemple | null {
  if (c === "factoriser") return factorisation(l, graine);
  let mieux: Exemple | null = null, rang = Infinity;
  for (const cle of generateursProches(c, l)) for (let k = 0; k < 10; k++) {
    const g = generate(cle as GeneratorKey, graine + k * 101, niveau);
    if (!g.solution.length) continue;
    const jeu = g.layout || isBoard(g.spec) || isLab(g.spec) || g.spec.type === "ORDER", r = (jeu ? 4 : 0) + (g.figure ? 1 : 0) + (cle.startsWith("malin-") ? 2 : 0) + (g.spec.type === "MULTIPLE_CHOICE" ? 1 : 0);
    if (r >= rang) continue;
    rang = r; mieux = { enonce: g.statement, question: g.question, etapes: g.solution, niveau, ...(g.figure ? { figure: g.figure } : {}) };
    if (!r) return mieux;
  }
  return mieux;
}

export function methode(c: Competence, l: Loc, graine?: number): Methode {
  const astuces = estScience(c) ? [] : memoOf(c).tips.map((t) => ({ titre: MEMO_KINDS[t[0]][l === "en" ? 1 : 0], texte: tipText(t, l) }));
  return { astuces, exemple: exempleProche(c, l, graine) };
}
