/**
 * Circuit de relecture des programmes (syllabi). La base garde les règles de
 * son côté (avis par un relecteur, sur le contenu courant ; publication
 * seulement avec un avis APPROVED) ; ces fonctions les appliquent dans le bon
 * ordre, dans une transaction.
 */
import type { PrismaClient, ReviewDecision } from "../generated/prisma/client";

export class SyllabusWorkflowError extends Error {
  constructor(public code: "NOT_FOUND" | "BAD_STATE" | "COMMENT_REQUIRED", message: string) {
    super(message);
  }
}

/**
 * Avis d'un relecteur. APPROVED publie le programme ; CHANGES_REQUESTED
 * (commentaire obligatoire) le renvoie en brouillon : il revient en relecture
 * quand son fichier est corrigé et rechargé.
 */
export async function reviewSyllabus(
  db: PrismaClient,
  input: { syllabusId: string; reviewerUserId: string; decision: ReviewDecision; comment?: string | null },
) {
  const comment = input.comment?.trim() || null;
  if (input.decision === "CHANGES_REQUESTED" && !comment) {
    throw new SyllabusWorkflowError("COMMENT_REQUIRED", "Précisez les modifications attendues dans votre commentaire.");
  }
  return db.$transaction(async (tx) => {
    const s = await tx.syllabus.findUnique({ where: { id: input.syllabusId }, select: { id: true, status: true, contentHash: true } });
    if (!s) throw new SyllabusWorkflowError("NOT_FOUND", "Programme introuvable");
    if (s.status !== "IN_REVIEW") throw new SyllabusWorkflowError("BAD_STATE", "Ce programme n'attend pas de relecture.");
    const review = await tx.syllabusReview.create({
      data: { syllabusId: s.id, reviewerUserId: input.reviewerUserId, decision: input.decision, comment, contentHash: s.contentHash },
    });
    await tx.syllabus.update({
      where: { id: s.id },
      data: input.decision === "APPROVED"
        ? { status: "PUBLISHED", reviewedByUserId: input.reviewerUserId, reviewedAt: review.createdAt }
        : { status: "DRAFT", reviewedByUserId: null, reviewedAt: null },
    });
    return review;
  });
}

/** Retire un programme publié (ou renvoyé en brouillon) et le remet en relecture. */
export async function returnSyllabusToReview(db: PrismaClient, syllabusId: string) {
  const s = await db.syllabus.findUnique({ where: { id: syllabusId }, select: { status: true } });
  if (!s) throw new SyllabusWorkflowError("NOT_FOUND", "Programme introuvable");
  if (s.status === "IN_REVIEW") throw new SyllabusWorkflowError("BAD_STATE", "Ce programme est déjà en relecture.");
  return db.syllabus.update({ where: { id: syllabusId }, data: { status: "IN_REVIEW", reviewedByUserId: null, reviewedAt: null } });
}
