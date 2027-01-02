/**
 * Import d'un paquet de chapitre (format p2.chapter/1), toutes matières.
 *
 * - Le paquet est validé en entier avant toute écriture ; une erreur annule tout.
 * - Le chapitre importé est toujours un BROUILLON : l'import ne publie jamais.
 *   Un chapitre publié repasse en brouillon (nouvelle version) ; un chapitre
 *   en relecture est refusé, pour ne pas changer ce que le relecteur lit.
 * - Réimporter met à jour sur place (leçons par slug, exercices par clé) :
 *   l'historique des élèves est conservé. Ce qui a disparu du paquet est
 *   archivé, jamais supprimé.
 */
import { ChapterPackage, GENERATORS, describePackageErrors, exerciseTypeOf, type PackageExercise } from "@p2/pedagogy";
import type { ExerciseType, Prisma, PrismaClient } from "../generated/prisma/client";
import { startNewVersion } from "./content";
import type { Tx } from "./index";

export class ImportError extends Error {
  constructor(public code: "INVALID_PACKAGE" | "NOT_FOUND" | "BAD_STATE" | "CONFLICT", message: string, public details: string[] = []) {
    super(message);
  }
}

export type ImportResult = {
  chapterId: string;
  version: number;
  created: boolean;
  newVersion: boolean;
  counts: { skills: number; lessons: number; exercises: number; diagnosticItems: number; archivedLessons: number; archivedExercises: number };
};

const json = (v: unknown) => v as Prisma.InputJsonValue;

/** Valide sans écrire : utile pour un aperçu avant import. */
export function parseChapterPackage(raw: unknown): ChapterPackage {
  const r = ChapterPackage.safeParse(raw);
  if (!r.success) throw new ImportError("INVALID_PACKAGE", "Le fichier ne respecte pas le format p2.chapter/1", describePackageErrors(r.error));
  return r.data;
}

export async function importChapterPackage(
  prisma: PrismaClient,
  raw: unknown,
  opts: { authorUserId?: string | null } = {},
): Promise<ImportResult> {
  const pkg = parseChapterPackage(raw);
  return prisma.$transaction((tx) => importInTx(tx, pkg, opts.authorUserId ?? null), { timeout: 60_000 });
}

async function importInTx(tx: Tx, pkg: ChapterPackage, authorUserId: string | null): Promise<ImportResult> {
  const level = await tx.academicLevel.findFirst({
    where: { code: pkg.level, curriculum: { code: pkg.curriculum } },
    select: { id: true, tracks: { select: { track: { select: { id: true, code: true } } } } },
  });
  if (!level) throw new ImportError("NOT_FOUND", `Classe ${pkg.level} inconnue dans le programme ${pkg.curriculum}`);
  const subject = await tx.subject.findUnique({ where: { code: pkg.subject }, select: { id: true } });
  if (!subject) throw new ImportError("NOT_FOUND", `Matière ${pkg.subject} inconnue`);
  const openTracks = new Map(level.tracks.map((t) => [t.track.code, t.track.id]));
  const trackIds = pkg.tracks.map((c) => {
    const id = openTracks.get(c);
    if (!id) throw new ImportError("NOT_FOUND", `Série ${c} non ouverte en ${pkg.level} (${pkg.curriculum})`);
    return id;
  });

  // ── Chapitre ──
  let chapter = await tx.chapter.findUnique({
    where: { academicLevelId_subjectId_slug: { academicLevelId: level.id, subjectId: subject.id, slug: pkg.slug } },
    select: { id: true, status: true, version: true },
  });
  let created = false, newVersion = false;
  if (!chapter) {
    const clash = await tx.chapter.findFirst({ where: { academicLevelId: level.id, slug: pkg.slug }, select: { subject: { select: { name: true } } } });
    if (clash) throw new ImportError("CONFLICT", `Le slug « ${pkg.slug} » est déjà utilisé dans cette classe par un chapitre de ${clash.subject.name} : choisissez un slug propre à la matière`);
    chapter = await tx.chapter.create({
      data: { academicLevelId: level.id, subjectId: subject.id, slug: pkg.slug, title: pkg.title, summary: pkg.summary ?? null, order: pkg.order, status: "DRAFT", authorUserId },
      select: { id: true, status: true, version: true },
    });
    created = true;
  } else {
    if (chapter.status === "IN_REVIEW") throw new ImportError("BAD_STATE", "Ce chapitre est en relecture : attendez l'avis du relecteur ou demandez une modification avant de réimporter");
    if (chapter.status === "ARCHIVED") throw new ImportError("BAD_STATE", "Ce chapitre est archivé");
    if (chapter.status === "PUBLISHED") {
      await startNewVersion(tx, chapter.id);
      newVersion = true;
    }
    chapter = await tx.chapter.update({
      where: { id: chapter.id },
      data: { title: pkg.title, summary: pkg.summary ?? null, order: pkg.order, ...(authorUserId ? { authorUserId } : {}) },
      select: { id: true, status: true, version: true },
    });
  }
  const chapterId = chapter.id;

  await tx.chapterTrack.deleteMany({ where: { chapterId } });
  for (const trackId of trackIds) await tx.chapterTrack.create({ data: { chapterId, trackId } });

  // ── Compétences (code unique sur toute la plateforme) ──
  const owners = await tx.skill.findMany({ where: { code: { in: pkg.skills.map((s) => s.code) } }, select: { code: true, chapterId: true } });
  const foreign = owners.filter((o) => o.chapterId !== chapterId).map((o) => o.code);
  if (foreign.length) throw new ImportError("CONFLICT", `Codes de compétence déjà utilisés par un autre chapitre : ${foreign.join(", ")}`);
  const skillId = new Map<string, string>();
  for (const s of pkg.skills) {
    const data = { name: s.name, description: s.description ?? null, order: s.order };
    const row = await tx.skill.upsert({ where: { code: s.code }, create: { ...data, code: s.code, chapterId }, update: data, select: { id: true } });
    skillId.set(s.code, row.id);
  }
  const ids = [...skillId.values()];
  await tx.skillPrerequisite.deleteMany({ where: { skillId: { in: ids } } });
  for (const s of pkg.skills) for (const p of s.prerequisites) {
    await tx.skillPrerequisite.create({ data: { skillId: skillId.get(s.code)!, requiresId: skillId.get(p)! } });
  }

  // ── Leçons et exercices ──
  const keep = new Set<string>();
  const keepLessons = new Set<string>();
  let exercises = 0;
  for (const l of pkg.lessons) {
    const data = {
      title: l.title, order: l.order, skillId: skillId.get(l.skill)!,
      explanation: json(l.explanation), workedExample: json(l.workedExample), status: "DRAFT" as const,
    };
    const lesson = await tx.lesson.upsert({
      where: { chapterId_slug: { chapterId, slug: l.slug } },
      create: { ...data, chapterId, slug: l.slug },
      update: data,
      select: { id: true },
    });
    keepLessons.add(lesson.id);
    for (const ex of l.exercises) {
      keep.add(await upsertExercise(tx, chapterId, lesson.id, ex, skillId));
      exercises++;
    }
  }

  // ── Diagnostic ──
  let diagnosticItems = 0;
  let formerDiagnostic: string[] = [];
  if (pkg.diagnostic) {
    let test = await tx.diagnosticTest.findFirst({ where: { chapterId, status: { not: "ARCHIVED" } }, orderBy: { createdAt: "asc" }, select: { id: true } });
    const legacy = test
      ? await tx.diagnosticTestItem.findMany({ where: { testId: test.id }, orderBy: { order: "asc" }, select: { exercise: { select: { id: true, contentKey: true } } } })
      : [];
    formerDiagnostic = legacy.map((x) => x.exercise.id);
    test = test
      ? await tx.diagnosticTest.update({ where: { id: test.id }, data: { title: pkg.diagnostic.title, status: "DRAFT" }, select: { id: true } })
      : await tx.diagnosticTest.create({ data: { chapterId, title: pkg.diagnostic.title, status: "DRAFT" }, select: { id: true } });
    const exIds: string[] = [];
    for (const [i, item] of pkg.diagnostic.items.entries()) {
      // Exercice importé avant les clés (seed des lots 2-3) : repris à la même place.
      const adopt = legacy[i]?.exercise.contentKey === null ? legacy[i]!.exercise.id : undefined;
      const id = await upsertExercise(tx, chapterId, null, item, skillId, adopt);
      keep.add(id);
      exIds.push(id);
      diagnosticItems++;
    }
    await tx.diagnosticTestItem.deleteMany({ where: { testId: test.id } });
    for (const [i, exerciseId] of exIds.entries()) await tx.diagnosticTestItem.create({ data: { testId: test.id, exerciseId, order: i + 1 } });
  } else {
    await tx.diagnosticTest.updateMany({ where: { chapterId, status: { not: "ARCHIVED" } }, data: { status: "ARCHIVED" } });
  }

  // ── Ce qui n'est plus dans le paquet : archivé ──
  const archivedLessons = (await tx.lesson.updateMany({ where: { chapterId, id: { notIn: [...keepLessons] }, status: { not: "ARCHIVED" } }, data: { status: "ARCHIVED" } })).count;
  // Seuls les exercices relevant du paquet (leçon, diagnostic, déjà importés) :
  // les manches des jeux, hors format, ne sont pas touchées.
  const archivedExercises = (await tx.exercise.updateMany({
    where: {
      chapterId, id: { notIn: [...keep] }, status: { not: "ARCHIVED" },
      OR: [{ contentKey: { not: null } }, { lessonId: { not: null } }, { diagnosticItems: { some: {} } }, { id: { in: formerDiagnostic } }],
    },
    data: { status: "ARCHIVED" },
  })).count;

  // Les jeux (hors format) suivent le chapitre en brouillon.
  await tx.game.updateMany({ where: { chapterId, status: { in: ["PUBLISHED", "IN_REVIEW"] } }, data: { status: "DRAFT" } });

  if (authorUserId) {
    await tx.auditLog.create({
      data: {
        actorUserId: authorUserId, action: "content.import", entityType: "chapter", entityId: chapterId,
        metadata: { format: pkg.format, slug: pkg.slug, version: chapter.version, created, newVersion },
      },
    });
  }
  return {
    chapterId, version: chapter.version, created, newVersion,
    counts: { skills: pkg.skills.length, lessons: pkg.lessons.length, exercises, diagnosticItems, archivedLessons, archivedExercises },
  };
}

async function upsertExercise(
  tx: Tx,
  chapterId: string,
  lessonId: string | null,
  ex: PackageExercise,
  skillId: Map<string, string>,
  adoptId?: string,
): Promise<string> {
  const generated = ex.kind === "generated";
  const skill = generated ? GENERATOR_SKILL(ex.generator) : ex.skill;
  const data = {
    lessonId,
    skillId: skillId.get(skill)!,
    type: exerciseTypeOf(ex) as ExerciseType,
    difficulty: ex.difficulty,
    generator: generated ? ex.generator : null,
    statement: json(generated ? { kind: "generated", generator: ex.generator } : ex.statement),
    answerSpec: json(generated ? { kind: "generated" } : ex.answerSpec),
    solution: json(generated ? { kind: "generated" } : ex.solution),
    hints: json(generated ? [] : ex.hints),
    offlineAllowed: generated,
    status: "DRAFT" as const,
    contentKey: ex.key,
  };
  const existing = await tx.exercise.findFirst({ where: { chapterId, contentKey: ex.key }, select: { id: true } });
  let id = existing?.id ?? adoptId;
  // Exercice généré d'avant les clés : même leçon, même générateur, même difficulté.
  if (!id && generated && lessonId) {
    id = (await tx.exercise.findFirst({ where: { chapterId, lessonId, generator: ex.generator, difficulty: ex.difficulty, contentKey: null }, select: { id: true } }))?.id;
  }
  if (id) {
    await tx.exercise.update({ where: { id }, data });
    return id;
  }
  return (await tx.exercise.create({ data: { ...data, chapterId }, select: { id: true } })).id;
}

const GENERATOR_SKILL = (g: string) => GENERATORS[g as keyof typeof GENERATORS].skill;
