/**
 * Format du contenu pédagogique stocké en base (leçons, exemples, exercices).
 * Tout contenu lu en base est revalidé ici avant affichage ou correction :
 * un contenu mal saisi dans l'administration est refusé, jamais affiché à moitié.
 */
import { z } from "zod";
import { AnswerSpec } from "./validate";
import { isGeneratorKey } from "./generators";

const text = z.string().trim().min(1).max(2000);

export const Block = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text }),
  /** Formule centrée, en notation usuelle (x², √, Δ). */
  z.object({ kind: z.literal("formula"), text: z.string().trim().min(1).max(300), caption: z.string().max(200).optional() }),
  /** Règle à retenir (encadré). */
  z.object({ kind: z.literal("rule"), title: z.string().max(120), text }),
  /** Piège fréquent. */
  z.object({ kind: z.literal("warning"), text }),
  /** Tableau simple (ex. signe de Δ → nombre de solutions). */
  z.object({ kind: z.literal("table"), head: z.array(z.string().max(80)).min(2).max(4), rows: z.array(z.array(z.string().max(160)).min(2).max(4)).min(1).max(8) }),
]);
export type Block = z.infer<typeof Block>;

export const LessonExplanation = z.object({
  intro: text,
  blocks: z.array(Block).min(1).max(30),
  /** Bonnes réponses à obtenir dans la leçon pour la valider (débloque la suivante). */
  completion: z.object({ correctNeeded: z.int().min(1).max(10) }),
});
export type LessonExplanation = z.infer<typeof LessonExplanation>;

export const WorkedExample = z.object({
  statement: text,
  steps: z.array(text).min(1).max(15),
  answer: text,
});
export type WorkedExample = z.infer<typeof WorkedExample>;

export const InputKindSchema = z.enum(["roots", "number", "coefficients", "choice", "expression", "text", "multi", "order", "point", "curve", "interval", "angles", "bars", "shape", "spots", "signs", "region", "area", "tree", "witness", "labo"]);

/** Exercice écrit à la main : énoncé, réponse attendue et correction fixes. */
export const StaticStatement = z.object({ kind: z.literal("static"), statement: text, question: text, input: InputKindSchema });
/** Exercice généré : l'énoncé est produit par un générateur et une graine. */
export const GeneratedStatement = z.object({
  kind: z.literal("generated"),
  generator: z.string().refine(isGeneratorKey, "générateur inconnu"),
});
export const ExerciseStatement = z.discriminatedUnion("kind", [StaticStatement, GeneratedStatement]);

export const StaticExercise = z.object({
  statement: StaticStatement,
  answerSpec: AnswerSpec,
  solution: z.object({ steps: z.array(text).min(1).max(20) }),
  hints: z.array(text).max(5),
});
export type StaticExercise = z.infer<typeof StaticExercise>;

/** Type d'entrée déduit de la spécification (pour vérifier la cohérence du contenu). */
export function inputFor(spec: AnswerSpec): z.infer<typeof InputKindSchema> {
  switch (spec.type) {
    case "ROOT_SET": return "roots";
    case "NUMERIC": return "number";
    case "COEFFICIENTS": return "coefficients";
    case "MULTIPLE_CHOICE": return "choice";
    case "EXPRESSION": return "expression";
    case "SHORT_TEXT": return "text";
    case "MULTI_STEP": return "multi";
    case "ORDER": return "order";
    case "POINT": return "point";
    case "CURVE": return "curve";
    case "INTERVAL": return "interval";
    case "ANGLES": return "angles";
    case "BARS": return "bars";
    case "SHAPE": return "shape";
    case "SPOTS": return "spots";
    case "SIGNS": return "signs";
    case "REGION": return "region";
    case "AREA": return "area";
    case "TREE": return "tree";
    case "WITNESS": return "witness";
    default: return "labo"; // plateaux de laboratoire (labo.ts)
  }
}
