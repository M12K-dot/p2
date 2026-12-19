/**
 * Programmes scolaires reçus de l'extérieur (format des fichiers de Prépa CM :
 * content/syllabus/*.json et content/sources/*.json). Un programme décrit ce
 * qui s'enseigne, chapitre par chapitre, avec ses sources ; il ne contient
 * aucune leçon. Le schéma reprend celui de Prépa CM, sans le relâcher.
 */
import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);

export const SyllabusFile = z.object({
  id: z.string().regex(/^[a-z0-9-]{3,60}$/),
  locale: z.enum(["fr", "en"]),
  exams: z.array(z.string().min(2).max(40)).min(1),
  subject: text(20),
  level: text(60),
  sourceIds: z.array(z.string().min(3)).min(1),
  official: z.boolean(),
  chapters: z.array(z.object({
    title: text(200),
    items: z.array(z.object({
      code: z.string().regex(/^[A-Z0-9_.-]{3,80}$/),
      text: text(500),
      topicCodes: z.array(z.string().min(2)).min(1),
    })).min(1),
  })).min(1),
});
export type SyllabusFile = z.infer<typeof SyllabusFile>;

export const SyllabusSourceFile = z.object({
  id: z.string().regex(/^[a-z0-9-]{3,120}$/),
  title: text(400),
  author: text(300),
  url: z.string().url().max(1000).optional(),
  subject: text(60).optional(),
  level: text(200).optional(),
  chapter: text(600).optional(),
  type: text(60),
  consultedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  reliability: text(40).optional(),
  terms: text(1500).optional(),
});
export type SyllabusSourceFile = z.infer<typeof SyllabusSourceFile>;
