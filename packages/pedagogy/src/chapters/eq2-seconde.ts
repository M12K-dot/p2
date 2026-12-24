/**
 * Chapitre « Équations du second degré » (Seconde). Source unique du contenu
 * initial : le seed le copie en base, puis l'administration le fait vivre.
 * Toute valeur ici est vérifiée par tests/chapter.test.ts (réponses attendues
 * recalculées par le moteur, aucune réponse saisie « de tête »).
 */
import type { LessonExplanation, StaticExercise, WorkedExample } from "../content";
import type { Difficulty, ChapterGeneratorKey } from "../generators";

export type ChapterSkill = { code: string; name: string; description: string; order: number; prerequisites: string[] };
export type ChapterLesson = {
  slug: string;
  title: string;
  order: number;
  skill: string;
  explanation: LessonExplanation;
  workedExample: WorkedExample;
  /** Exercices générés proposés dans la leçon, par difficulté. */
  generator: ChapterGeneratorKey;
  difficulties: Difficulty[];
};
export type DiagnosticItem = { key: string; skill: string; difficulty: Difficulty; exercise: StaticExercise };

export const CHAPTER = {
  slug: "equations-second-degre",
  title: "Équations du second degré",
  summary: "Reconnaître une équation du second degré, calculer le discriminant, trouver les solutions exactes et résoudre des problèmes concrets.",
  order: 1,
} as const;

export const SKILLS: ChapterSkill[] = [
  { code: "EQ2_RECONNAITRE", order: 1, prerequisites: [], name: "Reconnaître une équation du second degré", description: "Savoir dire si une équation peut s'écrire ax² + bx + c = 0 avec a ≠ 0." },
  { code: "EQ2_COEFFICIENTS", order: 2, prerequisites: ["EQ2_RECONNAITRE"], name: "Identifier a, b et c", description: "Mettre l'équation sous forme ax² + bx + c = 0 et lire les coefficients avec leur signe." },
  { code: "EQ2_DISCRIMINANT", order: 3, prerequisites: ["EQ2_COEFFICIENTS"], name: "Calculer le discriminant", description: "Calculer Δ = b² − 4ac sans erreur de signe." },
  { code: "EQ2_NB_SOLUTIONS", order: 4, prerequisites: ["EQ2_DISCRIMINANT"], name: "Nombre de solutions", description: "Déduire du signe de Δ le nombre de solutions réelles." },
  { code: "EQ2_RACINES", order: 5, prerequisites: ["EQ2_NB_SOLUTIONS"], name: "Calculer les solutions", description: "Calculer les solutions exactes avec les formules, simplifier les racines carrées." },
  { code: "EQ2_PROBLEMES", order: 6, prerequisites: ["EQ2_RACINES"], name: "Problèmes concrets", description: "Mettre un problème en équation, le résoudre et garder les solutions qui ont un sens." },
  { code: "EQ2_COMPLEXES", order: 7, prerequisites: ["EQ2_RACINES", "EQ2_COEFFICIENTS"], name: "Équations à transformer", description: "Développer, réduire, puis résoudre des équations qui ne sont pas sous forme standard." },
];

export const LESSONS: ChapterLesson[] = [
  {
    slug: "comprendre", order: 1, title: "Comprendre l'équation du second degré", skill: "EQ2_RECONNAITRE",
    generator: "reconnaitre.v1", difficulties: [1, 2, 3],
    explanation: {
      intro: "Une équation du second degré est une équation où l'inconnue x apparaît au carré, et à aucune puissance plus grande.",
      blocks: [
        { kind: "rule", title: "Définition", text: "Une équation du second degré peut s'écrire ax² + bx + c = 0, où a, b et c sont des nombres réels et a ≠ 0." },
        { kind: "text", text: "Le terme ax² est indispensable : si a = 0, il ne reste que bx + c = 0, une équation du premier degré que tu sais déjà résoudre." },
        { kind: "table", head: ["Équation", "Second degré ?"], rows: [["3x² − 5x + 2 = 0", "Oui : a = 3"], ["x² = 9", "Oui : x² − 9 = 0"], ["4x − 7 = 0", "Non : pas de x²"], ["x³ + x = 0", "Non : exposant 3"]] },
        { kind: "warning", text: "Développe toujours avant de conclure : (x + 1)² = x² + 3 devient x² + 2x + 1 = x² + 3, les x² s'annulent et il reste 2x − 2 = 0, du premier degré." },
        { kind: "text", text: "Résoudre une telle équation, c'est trouver toutes les valeurs de x qui la rendent vraie. On les appelle les solutions (ou racines)." },
      ],
      completion: { correctNeeded: 3 },
    },
    workedExample: {
      statement: "L'équation x(x − 4) = 5 est-elle du second degré ?",
      steps: ["On développe le membre de gauche : x² − 4x = 5.", "On passe tout du même côté : x² − 4x − 5 = 0.", "Le plus grand exposant de x est 2, et le coefficient de x² vaut 1, donc a ≠ 0."],
      answer: "Oui, c'est une équation du second degré, avec a = 1, b = −4 et c = −5.",
    },
  },
  {
    slug: "coefficients", order: 2, title: "Identifier les coefficients a, b et c", skill: "EQ2_COEFFICIENTS",
    generator: "coefficients.v1", difficulties: [1, 2, 3],
    explanation: {
      intro: "Avant tout calcul, on range l'équation sous la forme ax² + bx + c = 0, puis on lit les trois coefficients.",
      blocks: [
        { kind: "rule", title: "Lecture des coefficients", text: "a est le nombre devant x², b le nombre devant x, c le nombre seul. Chacun garde son signe." },
        { kind: "formula", text: "2x² − 7x + 3 = 0   →   a = 2, b = −7, c = 3" },
        { kind: "text", text: "Si un terme manque, son coefficient vaut 0 : dans 5x² − 20 = 0, b = 0 ; dans x² + 6x = 0, c = 0." },
        { kind: "text", text: "Quand un terme n'a pas de nombre devant lui, le coefficient vaut 1 (ou −1) : dans −x² + x − 4 = 0, a = −1 et b = 1." },
        { kind: "warning", text: "Si l'équation a des termes des deux côtés du signe =, passe tout à gauche en changeant les signes de ce que tu déplaces." },
      ],
      completion: { correctNeeded: 3 },
    },
    workedExample: {
      statement: "Donne a, b et c pour l'équation 3x² + 2 = 5x.",
      steps: ["On passe 5x à gauche : 3x² − 5x + 2 = 0.", "Devant x² : 3. Devant x : −5. Nombre seul : 2."],
      answer: "a = 3, b = −5, c = 2.",
    },
  },
  {
    slug: "discriminant", order: 3, title: "Calculer le discriminant Δ", skill: "EQ2_DISCRIMINANT",
    generator: "discriminant.v1", difficulties: [1, 2, 3],
    explanation: {
      intro: "Le discriminant est un nombre, noté Δ (delta), qui décide de tout : il dit combien l'équation a de solutions et sert à les calculer.",
      blocks: [
        { kind: "rule", title: "Formule", text: "Pour ax² + bx + c = 0, le discriminant est Δ = b² − 4ac." },
        { kind: "text", text: "Remplace chaque lettre par sa valeur entre parenthèses, puis calcule dans l'ordre : d'abord le carré, puis le produit 4ac, puis la soustraction." },
        { kind: "formula", text: "x² − 3x − 4 = 0 :  Δ = (−3)² − 4 × 1 × (−4) = 9 + 16 = 25" },
        { kind: "warning", text: "b² est toujours positif ou nul : (−3)² = 9. Écrire −3² = −9 est une erreur fréquente." },
        { kind: "warning", text: "Si a et c sont de signes contraires, −4ac est positif : on ajoute. Ne transforme jamais le « − » de la formule en « + » sans raison." },
      ],
      completion: { correctNeeded: 3 },
    },
    workedExample: {
      statement: "Calcule Δ pour 2x² + 5x − 3 = 0.",
      steps: ["a = 2, b = 5, c = −3.", "b² = 5² = 25.", "4ac = 4 × 2 × (−3) = −24.", "Δ = 25 − (−24) = 25 + 24 = 49."],
      answer: "Δ = 49.",
    },
  },
  {
    slug: "nombre-de-solutions", order: 4, title: "Nombre de solutions selon Δ", skill: "EQ2_NB_SOLUTIONS",
    generator: "nombre-solutions.v1", difficulties: [1, 2, 3],
    explanation: {
      intro: "Le signe de Δ suffit pour savoir combien l'équation a de solutions réelles, avant même de les calculer.",
      blocks: [
        { kind: "table", head: ["Signe de Δ", "Solutions réelles"], rows: [["Δ > 0", "Deux solutions distinctes"], ["Δ = 0", "Une seule solution (dite double)"], ["Δ < 0", "Aucune solution : S = ∅"]] },
        { kind: "text", text: "Pourquoi ? Les formules des solutions contiennent √Δ. La racine carrée d'un nombre négatif n'existe pas dans ℝ, et si Δ = 0 les deux formules donnent la même valeur." },
        { kind: "warning", text: "Δ = 0 ne veut pas dire « pas de solution » : il y a exactement une solution, x₀ = −b/(2a)." },
      ],
      completion: { correctNeeded: 3 },
    },
    workedExample: {
      statement: "Combien de solutions réelles a l'équation x² + 2x + 5 = 0 ?",
      steps: ["a = 1, b = 2, c = 5.", "Δ = 2² − 4 × 1 × 5 = 4 − 20 = −16.", "Δ < 0."],
      answer: "Aucune solution réelle : S = ∅.",
    },
  },
  {
    slug: "racines", order: 5, title: "Calculer les solutions", skill: "EQ2_RACINES",
    generator: "racines.v1", difficulties: [1, 2, 3],
    explanation: {
      intro: "Quand Δ ≥ 0, deux formules donnent les solutions exactes. On garde les racines carrées sous forme exacte.",
      blocks: [
        { kind: "rule", title: "Si Δ > 0", text: "x₁ = (−b − √Δ) / (2a)   et   x₂ = (−b + √Δ) / (2a)" },
        { kind: "rule", title: "Si Δ = 0", text: "x₀ = −b / (2a)" },
        { kind: "rule", title: "Si Δ < 0", text: "Pas de solution réelle : S = ∅." },
        { kind: "text", text: "Simplifie √Δ quand c'est possible : √12 = √(4 × 3) = 2√3, √50 = 5√2. Puis simplifie la fraction si tous les termes ont un facteur commun." },
        { kind: "warning", text: "On divise par 2a, pas par a. Et on part de −b : si b = −6, alors −b = 6." },
        { kind: "text", text: "Pour répondre, écris les solutions séparées par « ; », par exemple 2 ; −1/3 ou 1 − √3 ; 1 + √3. L'ordre n'a pas d'importance. Écris ∅ s'il n'y en a pas." },
      ],
      completion: { correctNeeded: 4 },
    },
    workedExample: {
      statement: "Résous x² − 2x − 2 = 0.",
      steps: ["a = 1, b = −2, c = −2.", "Δ = (−2)² − 4 × 1 × (−2) = 4 + 8 = 12 > 0 : deux solutions.", "√12 = 2√3.", "x₁ = (2 − 2√3) / 2 = 1 − √3.", "x₂ = (2 + 2√3) / 2 = 1 + √3."],
      answer: "S = { 1 − √3 ; 1 + √3 }.",
    },
  },
  {
    slug: "problemes", order: 6, title: "Problèmes concrets", skill: "EQ2_PROBLEMES",
    generator: "probleme.v1", difficulties: [1, 2, 3],
    explanation: {
      intro: "Beaucoup de situations réelles (aires, prix, nombres) mènent à une équation du second degré.",
      blocks: [
        { kind: "rule", title: "Méthode en 4 étapes", text: "1. Choisis l'inconnue x et dis ce qu'elle représente. 2. Traduis l'énoncé par une équation. 3. Résous-la. 4. Garde seulement les solutions qui ont un sens dans le problème." },
        { kind: "text", text: "L'étape 4 est souvent oubliée : une longueur, un âge ou un nombre de personnes ne peut pas être négatif." },
        { kind: "warning", text: "Réponds à la question posée, avec l'unité : « la largeur est 7 m », pas seulement « S = { −9 ; 7 } »." },
      ],
      completion: { correctNeeded: 3 },
    },
    workedExample: {
      statement: "Un terrain rectangulaire a une longueur qui dépasse sa largeur de 2 m. Son aire est 63 m². Quelle est sa largeur ?",
      steps: ["On note x la largeur en mètres (x > 0). La longueur vaut x + 2.", "Aire : x(x + 2) = 63, soit x² + 2x − 63 = 0.", "Δ = 2² − 4 × 1 × (−63) = 4 + 252 = 256, √256 = 16.", "x₁ = (−2 − 16)/2 = −9 et x₂ = (−2 + 16)/2 = 7.", "−9 est impossible pour une largeur."],
      answer: "La largeur du terrain est 7 m (et sa longueur 9 m).",
    },
  },
  {
    slug: "exercices-complexes", order: 7, title: "Équations à transformer", skill: "EQ2_COMPLEXES",
    generator: "complexe.v1", difficulties: [1, 2, 3],
    explanation: {
      intro: "Certaines équations ne sont pas données sous la forme ax² + bx + c = 0. On les transforme d'abord, puis on applique la méthode.",
      blocks: [
        { kind: "rule", title: "Méthode", text: "Développe chaque membre, passe tout du même côté, réduis, puis calcule Δ et les solutions." },
        { kind: "formula", text: "(x − 1)² = 2x + 2   →   x² − 2x + 1 − 2x − 2 = 0   →   x² − 4x − 1 = 0" },
        { kind: "text", text: "Tu peux multiplier toute l'équation par un même nombre non nul (par exemple −1 pour rendre a positif) : les solutions ne changent pas. Ton Δ sera alors multiplié par le carré de ce nombre, c'est normal et accepté." },
        { kind: "warning", text: "Identité remarquable : (x − 3)² = x² − 6x + 9, et non x² − 9." },
      ],
      completion: { correctNeeded: 3 },
    },
    workedExample: {
      statement: "Résous (x + 2)(x − 3) = 6.",
      steps: ["On développe : x² − 3x + 2x − 6 = 6, soit x² − x − 6 = 6.", "On passe tout à gauche : x² − x − 12 = 0.", "Δ = (−1)² − 4 × 1 × (−12) = 1 + 48 = 49, √49 = 7.", "x₁ = (1 − 7)/2 = −3 et x₂ = (1 + 7)/2 = 4."],
      answer: "S = { −3 ; 4 }.",
    },
  },
];

const q = (a: string, b: string, c: string) => ({ a, b, c });

/** Diagnostic initial : 10 questions fixes, identiques pour tous, pour des résultats comparables. */
export const DIAGNOSTIC: DiagnosticItem[] = [
  {
    key: "diag-01", skill: "EQ2_RECONNAITRE", difficulty: 1,
    exercise: {
      statement: { kind: "static", statement: "Une seule de ces équations est du second degré.", question: "Laquelle ?", input: "choice" },
      answerSpec: { type: "MULTIPLE_CHOICE", options: [{ id: "a", label: "5x − 1 = 0" }, { id: "b", label: "2x² − x + 7 = 0" }, { id: "c", label: "x³ = 8" }, { id: "d", label: "(x + 2)² = x² + 1" }], correct: "b", explanations: { a: "Pas de terme en x² : premier degré.", c: "Le plus grand exposant est 3.", d: "En développant, les x² s'annulent : 4x + 3 = 0, premier degré." } },
      solution: { steps: ["2x² − x + 7 = 0 est de la forme ax² + bx + c = 0 avec a = 2 ≠ 0."] },
      hints: [],
    },
  },
  {
    key: "diag-02", skill: "EQ2_COEFFICIENTS", difficulty: 1,
    exercise: {
      statement: { kind: "static", statement: "On considère l'équation 4x² − x − 9 = 0.", question: "Donne a, b et c.", input: "coefficients" },
      answerSpec: { type: "COEFFICIENTS", expected: q("4", "-1", "-9"), acceptProportional: true },
      solution: { steps: ["Devant x² : 4. Devant x : −1 (le « − » fait partie du coefficient). Nombre seul : −9."] },
      hints: [],
    },
  },
  {
    key: "diag-03", skill: "EQ2_COEFFICIENTS", difficulty: 2,
    exercise: {
      statement: { kind: "static", statement: "On considère l'équation 3x² = 2x + 8.", question: "Donne a, b et c de sa forme ax² + bx + c = 0.", input: "coefficients" },
      answerSpec: { type: "COEFFICIENTS", expected: q("3", "-2", "-8"), acceptProportional: true },
      solution: { steps: ["On passe tout à gauche : 3x² − 2x − 8 = 0.", "a = 3, b = −2, c = −8."] },
      hints: [],
    },
  },
  {
    key: "diag-04", skill: "EQ2_DISCRIMINANT", difficulty: 1,
    exercise: {
      statement: { kind: "static", statement: "On considère l'équation x² + 6x + 5 = 0.", question: "Calcule Δ.", input: "number" },
      answerSpec: { type: "NUMERIC", expected: "16", role: "delta", quadratic: q("1", "6", "5"), excluded: [], allowApprox: false, tolerance: 0.01 },
      solution: { steps: ["Δ = 6² − 4 × 1 × 5 = 36 − 20 = 16."] },
      hints: [],
    },
  },
  {
    key: "diag-05", skill: "EQ2_DISCRIMINANT", difficulty: 2,
    exercise: {
      statement: { kind: "static", statement: "On considère l'équation 2x² − 5x − 3 = 0.", question: "Calcule Δ.", input: "number" },
      answerSpec: { type: "NUMERIC", expected: "49", role: "delta", quadratic: q("2", "-5", "-3"), excluded: [], allowApprox: false, tolerance: 0.01 },
      solution: { steps: ["Δ = (−5)² − 4 × 2 × (−3) = 25 + 24 = 49."] },
      hints: [],
    },
  },
  {
    key: "diag-06", skill: "EQ2_NB_SOLUTIONS", difficulty: 2,
    exercise: {
      statement: { kind: "static", statement: "On considère l'équation x² − 4x + 4 = 0.", question: "Combien a-t-elle de solutions réelles ?", input: "number" },
      answerSpec: { type: "NUMERIC", expected: "1", role: "count", quadratic: q("1", "-4", "4"), excluded: [], allowApprox: false, tolerance: 0.01 },
      solution: { steps: ["Δ = (−4)² − 4 × 1 × 4 = 16 − 16 = 0.", "Δ = 0 : une seule solution, x₀ = 4/2 = 2."] },
      hints: [],
    },
  },
  {
    key: "diag-07", skill: "EQ2_RACINES", difficulty: 1,
    exercise: {
      statement: { kind: "static", statement: "Résous dans ℝ l'équation x² − x − 6 = 0.", question: "Donne l'ensemble des solutions.", input: "roots" },
      answerSpec: { type: "ROOT_SET", expected: ["-2", "3"], quadratic: q("1", "-1", "-6"), allowApprox: false, tolerance: 0.01 },
      solution: { steps: ["Δ = (−1)² − 4 × 1 × (−6) = 25, √25 = 5.", "x₁ = (1 − 5)/2 = −2 et x₂ = (1 + 5)/2 = 3.", "S = { −2 ; 3 }."] },
      hints: [],
    },
  },
  {
    key: "diag-08", skill: "EQ2_RACINES", difficulty: 2,
    exercise: {
      statement: { kind: "static", statement: "Résous dans ℝ l'équation 2x² + x + 3 = 0.", question: "Donne l'ensemble des solutions (∅ s'il n'y en a pas).", input: "roots" },
      answerSpec: { type: "ROOT_SET", expected: [], quadratic: q("2", "1", "3"), allowApprox: false, tolerance: 0.01 },
      solution: { steps: ["Δ = 1² − 4 × 2 × 3 = 1 − 24 = −23 < 0.", "S = ∅."] },
      hints: [],
    },
  },
  {
    key: "diag-09", skill: "EQ2_PROBLEMES", difficulty: 2,
    exercise: {
      statement: { kind: "static", statement: "Le produit de deux entiers naturels consécutifs vaut 72.", question: "Quel est le plus petit de ces entiers ?", input: "number" },
      answerSpec: { type: "NUMERIC", expected: "8", role: "value", quadratic: q("1", "1", "-72"), excluded: [{ value: "-9", reason: "on cherche un entier naturel, donc positif." }], allowApprox: false, tolerance: 0.01 },
      solution: { steps: ["On note n le plus petit : n(n + 1) = 72, soit n² + n − 72 = 0.", "Δ = 1 + 288 = 289, √289 = 17.", "n = (−1 − 17)/2 = −9 (refusé) ou n = (−1 + 17)/2 = 8."] },
      hints: [],
    },
  },
  {
    key: "diag-10", skill: "EQ2_COMPLEXES", difficulty: 3,
    exercise: {
      statement: { kind: "static", statement: "Résous dans ℝ l'équation (x − 1)² = 2x + 2.", question: "Donne l'ensemble des solutions (valeurs exactes).", input: "roots" },
      answerSpec: { type: "ROOT_SET", expected: ["2-√5", "2+√5"], quadratic: q("1", "-4", "-1"), allowApprox: false, tolerance: 0.01 },
      solution: { steps: ["x² − 2x + 1 = 2x + 2, donc x² − 4x − 1 = 0.", "Δ = 16 + 4 = 20, √20 = 2√5.", "x = (4 ± 2√5)/2 = 2 ± √5.", "S = { 2 − √5 ; 2 + √5 }."] },
      hints: [],
    },
  },
];
export * from "./eq2-games";
