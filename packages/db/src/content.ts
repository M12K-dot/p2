/**
 * Circuit de relecture pédagogique : Brouillon → En relecture → Publié.
 *
 * La base fait foi : un trigger refuse toute publication d'une version qui
 * n'a pas été approuvée par un relecteur (rôle REVIEWER) autre que l'auteur,
 * même depuis le client système. Ces fonctions ne font qu'enchaîner les
 * étapes ; les contrôles de droits applicatifs (qui peut soumettre, relire,
 * publier) sont faits par l'appelant avant d'y entrer.
 *
 * Les éléments d'un chapitre (leçons, exercices, diagnostics, jeux) suivent
 * le statut du chapitre, pour qu'aucune leçon d'un chapitre non relu ne soit
 * lisible, même par une requête directe soumise à la RLS.
 */
import type { ContentStatus, PrismaClient, ReviewDecision } from "../generated/prisma/client";
import type { Tx } from "./index";

type Db = PrismaClient | Tx;

export class ContentWorkflowError extends Error {
  constructor(public code: "NOT_FOUND" | "BAD_STATE" | "NOT_APPROVED", message: string) {
    super(message);
  }
}

async function setChildren(db: Db, chapterId: string, from: ContentStatus[], to: ContentStatus) {
  const where = { chapterId, status: { in: from } };
  await db.lesson.updateMany({ where, data: { status: to } });
  await db.exercise.updateMany({ where, data: { status: to } });
  await db.diagnosticTest.updateMany({ where, data: { status: to } });
  await db.game.updateMany({ where, data: { status: to } });
}

/** Brouillon → En relecture. */
export async function submitForReview(db: Db, chapterId: string): Promise<void> {
  const ch = await db.chapter.findUnique({ where: { id: chapterId }, select: { status: true } });
  if (!ch) throw new ContentWorkflowError("NOT_FOUND", "Chapitre introuvable");
  if (ch.status !== "DRAFT") throw new ContentWorkflowError("BAD_STATE", "Seul un brouillon peut être soumis à relecture");
  await db.chapter.update({ where: { id: chapterId }, data: { status: "IN_REVIEW" } });
  await setChildren(db, chapterId, ["DRAFT"], "IN_REVIEW");
}

/**
 * Avis d'un relecteur sur la version courante. Une demande de modification
 * renvoie le chapitre en brouillon. Le trigger de la base refuse un avis
 * d'un non-relecteur, de l'auteur, ou sur une autre version.
 */
export async function recordReview(
  db: Db,
  input: { chapterId: string; reviewerUserId: string; decision: ReviewDecision; comment?: string },
): Promise<{ id: string }> {
  const ch = await db.chapter.findUnique({ where: { id: input.chapterId }, select: { status: true, version: true } });
  if (!ch) throw new ContentWorkflowError("NOT_FOUND", "Chapitre introuvable");
  if (ch.status !== "IN_REVIEW") throw new ContentWorkflowError("BAD_STATE", "Ce chapitre n'est pas en relecture");
  if (input.decision === "CHANGES_REQUESTED" && !input.comment?.trim()) {
    throw new ContentWorkflowError("BAD_STATE", "Une demande de modification doit dire quoi changer");
  }
  const review = await db.contentReview.create({
    data: {
      chapterId: input.chapterId, chapterVersion: ch.version, reviewerUserId: input.reviewerUserId,
      decision: input.decision, comment: input.comment?.trim() || null,
    },
    select: { id: true },
  });
  if (input.decision === "CHANGES_REQUESTED") {
    await db.chapter.update({ where: { id: input.chapterId }, data: { status: "DRAFT" } });
    await setChildren(db, input.chapterId, ["IN_REVIEW"], "DRAFT");
  }
  return review;
}

/** En relecture → Publié, si la version courante est approuvée (vérifié aussi par la base). */
export async function publishChapter(db: Db, chapterId: string, at: Date = new Date()): Promise<void> {
  const ch = await db.chapter.findUnique({ where: { id: chapterId }, select: { status: true, version: true, authorUserId: true } });
  if (!ch) throw new ContentWorkflowError("NOT_FOUND", "Chapitre introuvable");
  if (ch.status !== "IN_REVIEW") throw new ContentWorkflowError("BAD_STATE", "Seul un chapitre relu peut être publié");
  const last = await db.contentReview.findFirst({
    where: { chapterId, chapterVersion: ch.version },
    orderBy: { createdAt: "desc" },
    select: { decision: true, reviewerUserId: true },
  });
  if (!last || last.decision !== "APPROVED" || last.reviewerUserId === ch.authorUserId) {
    throw new ContentWorkflowError("NOT_APPROVED", "Cette version n'a pas été approuvée par un relecteur");
  }
  await db.chapter.update({ where: { id: chapterId }, data: { status: "PUBLISHED", publishedAt: at } });
  await setChildren(db, chapterId, ["IN_REVIEW"], "PUBLISHED");
}

/**
 * Nouvelle version d'un chapitre publié : il repasse en brouillon, invisible
 * des élèves, jusqu'à une nouvelle relecture.
 */
export async function startNewVersion(db: Db, chapterId: string): Promise<number> {
  const ch = await db.chapter.findUnique({ where: { id: chapterId }, select: { status: true, version: true } });
  if (!ch) throw new ContentWorkflowError("NOT_FOUND", "Chapitre introuvable");
  if (ch.status !== "PUBLISHED") throw new ContentWorkflowError("BAD_STATE", "Seul un chapitre publié a besoin d'une nouvelle version");
  const version = ch.version + 1;
  await db.chapter.update({ where: { id: chapterId }, data: { status: "DRAFT", version } });
  await setChildren(db, chapterId, ["PUBLISHED"], "DRAFT");
  return version;
}
