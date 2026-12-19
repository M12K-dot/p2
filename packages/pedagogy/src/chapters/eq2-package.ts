/**
 * Le chapitre « Équations du second degré » exprimé dans le format d'échange
 * p2.chapter/1 : même contenu que eq2-seconde.ts, prêt à exporter en JSON.
 */
import { PACKAGE_FORMAT, type ChapterPackage } from "../package";
import { CHAPTER, DIAGNOSTIC, LESSONS, SKILLS } from "./eq2-seconde";

export function eq2Package(): ChapterPackage {
  return {
    format: PACKAGE_FORMAT,
    curriculum: "CM-FR",
    level: "SECONDE",
    subject: "MATH",
    tracks: [],
    slug: CHAPTER.slug,
    title: CHAPTER.title,
    summary: CHAPTER.summary,
    order: CHAPTER.order,
    skills: SKILLS.map((s) => ({ code: s.code, name: s.name, description: s.description, order: s.order, prerequisites: s.prerequisites })),
    lessons: LESSONS.map((l) => ({
      slug: l.slug, title: l.title, order: l.order, skill: l.skill, explanation: l.explanation, workedExample: l.workedExample,
      exercises: l.difficulties.map((d) => ({ kind: "generated" as const, key: `${l.slug}.${l.generator}.d${d}`, generator: l.generator, difficulty: d })),
    })),
    diagnostic: {
      title: "Diagnostic — Équations du second degré",
      items: DIAGNOSTIC.map((it) => ({ kind: "static" as const, key: `diagnostic.${it.key}`, skill: it.skill, difficulty: it.difficulty, ...it.exercise })),
    },
  };
}
