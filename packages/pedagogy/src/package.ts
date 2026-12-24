/**
 * Format d'échange d'un chapitre, toutes matières : un fichier JSON que
 * l'enseignant-auteur ou l'administration prépare, que la plateforme valide
 * en entier puis importe en brouillon. Rien n'est publié par l'import :
 * la relecture par un enseignant reste obligatoire.
 */
import { z } from "zod";
import { LessonExplanation, StaticExercise, WorkedExample, inputFor } from "./content";
import { GENERATORS, isChapterGenerator } from "./generators";

export const PACKAGE_FORMAT = "p2.chapter/1";

const code = z.string().regex(/^[A-Z0-9_]{2,40}$/, "code en MAJUSCULES, chiffres et _");
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug en minuscules et tirets").max(80);
const key = z.string().regex(/^[a-z0-9][a-z0-9._-]{0,59}$/, "clé en minuscules, chiffres, point, tiret");
const difficulty = z.union([z.literal(1), z.literal(2), z.literal(3)]);

const StaticItem = StaticExercise.extend({ kind: z.literal("static"), key, skill: code, difficulty });
const GeneratedItem = z.object({
  kind: z.literal("generated"),
  key,
  generator: z.string().refine(isChapterGenerator, "générateur inconnu"),
  difficulty,
});
export const PackageExercise = z.discriminatedUnion("kind", [StaticItem, GeneratedItem]);
export type PackageExercise = z.infer<typeof PackageExercise>;

export const ChapterPackage = z
  .object({
    format: z.literal(PACKAGE_FORMAT),
    /** Où le chapitre se place : programme, classe, matière, séries (vide = toutes). */
    curriculum: z.string().min(2).max(20),
    level: code,
    subject: code,
    tracks: z.array(z.string().regex(/^[A-Z0-9]{1,6}$/)).max(20).default([]),
    slug,
    title: z.string().trim().min(3).max(120),
    summary: z.string().trim().max(400).optional(),
    order: z.int().min(1).max(500),
    skills: z
      .array(z.object({
        code,
        name: z.string().trim().min(2).max(120),
        description: z.string().trim().max(400).optional(),
        order: z.int().min(1).max(100),
        prerequisites: z.array(code).max(10).default([]),
      }))
      .min(1).max(40),
    lessons: z
      .array(z.object({
        slug,
        title: z.string().trim().min(2).max(120),
        order: z.int().min(1).max(100),
        skill: code,
        explanation: LessonExplanation,
        workedExample: WorkedExample,
        exercises: z.array(PackageExercise).min(1).max(60),
      }))
      .min(1).max(40),
    diagnostic: z
      .object({
        title: z.string().trim().min(3).max(120),
        items: z.array(StaticItem).min(3).max(30),
      })
      .optional(),
  })
  .superRefine((p, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    const skills = new Map(p.skills.map((s) => [s.code, s]));
    if (skills.size !== p.skills.length) issue(["skills"], "code de compétence en double");
    for (const [i, s] of p.skills.entries()) {
      for (const req of s.prerequisites) {
        if (!skills.has(req)) issue(["skills", i, "prerequisites"], `prérequis inconnu : ${req}`);
        if (req === s.code) issue(["skills", i, "prerequisites"], "une compétence ne peut pas se prérequérir");
      }
    }
    if (hasCycle(p.skills)) issue(["skills"], "les prérequis forment une boucle");

    const slugs = new Set<string>();
    const keys = new Set<string>();
    const checkItem = (it: PackageExercise, path: (string | number)[]) => {
      if (keys.has(it.key)) issue(path, `clé d'exercice en double : ${it.key}`);
      keys.add(it.key);
      if (it.kind === "static") {
        if (!skills.has(it.skill)) issue(path, `compétence inconnue : ${it.skill}`);
        if (it.statement.input !== inputFor(it.answerSpec)) issue(path, `saisie « ${it.statement.input} » incompatible avec une réponse ${it.answerSpec.type}`);
        if (it.answerSpec.type === "MULTIPLE_CHOICE" && !it.answerSpec.options.some((o) => o.id === (it.answerSpec as { correct: string }).correct)) {
          issue(path, "la bonne réponse n'est pas parmi les propositions");
        }
      } else {
        const sk = GENERATORS[it.generator as keyof typeof GENERATORS].skill;
        if (!skills.has(sk)) issue(path, `le générateur ${it.generator} travaille la compétence ${sk}, absente du chapitre`);
      }
    };
    for (const [i, l] of p.lessons.entries()) {
      if (slugs.has(l.slug)) issue(["lessons", i, "slug"], `leçon en double : ${l.slug}`);
      slugs.add(l.slug);
      if (!skills.has(l.skill)) issue(["lessons", i, "skill"], `compétence inconnue : ${l.skill}`);
      for (const [j, ex] of l.exercises.entries()) checkItem(ex, ["lessons", i, "exercises", j]);
    }
    for (const [j, ex] of (p.diagnostic?.items ?? []).entries()) checkItem(ex, ["diagnostic", "items", j]);
  });
export type ChapterPackage = z.infer<typeof ChapterPackage>;

function hasCycle(skills: { code: string; prerequisites: string[] }[]): boolean {
  const req = new Map(skills.map((s) => [s.code, s.prerequisites]));
  const state = new Map<string, 1 | 2>();
  const visit = (c: string): boolean => {
    if (state.get(c) === 2) return false;
    if (state.get(c) === 1) return true;
    state.set(c, 1);
    for (const r of req.get(c) ?? []) if (req.has(r) && visit(r)) return true;
    state.set(c, 2);
    return false;
  };
  return skills.some((s) => visit(s.code));
}

/** Type d'exercice enregistré en base pour un élément du paquet. */
export function exerciseTypeOf(it: PackageExercise): string {
  if (it.kind === "static") return it.answerSpec.type;
  return GENERATOR_TYPE[it.generator as keyof typeof GENERATORS];
}

export const GENERATOR_TYPE: Record<keyof typeof GENERATORS, string> = {
  "reconnaitre.v1": "MULTIPLE_CHOICE",
  "coefficients.v1": "COEFFICIENTS",
  "discriminant.v1": "NUMERIC",
  "nombre-solutions.v1": "NUMERIC",
  "racines.v1": "ROOT_SET",
  "probleme.v1": "NUMERIC",
  "complexe.v1": "MULTI_STEP",
  "erreur.v1": "MULTIPLE_CHOICE",
  "paires.v1": "MULTI_STEP",
  "formule.v1": "MULTI_STEP",
};

/** Message lisible pour l'auteur : chemin dans le fichier puis problème. */
export function describePackageErrors(error: z.ZodError): string[] {
  return error.issues.slice(0, 20).map((i) => `${i.path.length ? i.path.join(".") : "(racine)"} : ${i.message}`);
}
