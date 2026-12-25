/**
 * Circuit éditorial côté application : qui peut importer, soumettre, relire,
 * publier. Les droits sont contrôlés ici (403 sinon) avant tout accès en base ;
 * la base refuse de son côté toute publication non approuvée par un relecteur
 * autre que l'auteur.
 *
 * - Administrateur : importe un paquet (brouillon), soumet à relecture,
 *   publie une version approuvée, ouvre une nouvelle version.
 * - Relecteur (enseignant) : lit les chapitres en relecture, approuve ou
 *   demande des modifications (commentaire obligatoire). Il ne relit jamais
 *   un chapitre dont il est l'auteur.
 */
import {
  ContentWorkflowError, ImportError, importChapterPackage, publishChapter, recordReview, startNewVersion, submitForReview,
  type ContentStatus, type PrismaClient, type ReviewDecision,
} from "@p2/db";
import { z } from "zod";
import { ForbiddenError, assertRole, type Actor } from "@/server/authz";

export class ContentError extends Error {
  constructor(public status: 400 | 404 | 409, message: string, public details: string[] = []) {
    super(message);
  }
}

const Id = z.uuid();

function translate(e: unknown): never {
  if (e instanceof ImportError) {
    throw new ContentError(e.code === "INVALID_PACKAGE" ? 400 : e.code === "NOT_FOUND" ? 404 : 409, e.message, e.details);
  }
  if (e instanceof ContentWorkflowError) throw new ContentError(e.code === "NOT_FOUND" ? 404 : 409, e.message);
  throw e;
}

async function audit(db: PrismaClient, actor: Actor, action: string, chapterId: string, metadata: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { actorUserId: actor.id, action, entityType: "chapter", entityId: chapterId, metadata: metadata as never } });
}

export type ChapterRow = {
  id: string; title: string; slug: string; status: ContentStatus; version: number; updatedAt: Date;
  programme: string; level: string; subject: string; tracks: string[]; author: string | null;
  lastReview: { decision: ReviewDecision; comment: string | null; reviewer: string; version: number; at: Date } | null;
};

/** Chapitres par page dans l'administration (la liste n'a plus de plafond : on la parcourt page par page). */
export const CHAPTERS_PER_PAGE = 100;

const chapterWhere = (actor: Actor, filter: { status?: ContentStatus }) =>
  !actor.roles.includes("ADMIN")
    ? { status: "IN_REVIEW" as const, OR: [{ authorUserId: null }, { authorUserId: { not: actor.id } }] }
    : filter.status ? { status: filter.status } : {};

/** Nombre de chapitres de la liste éditoriale, avec les mêmes droits et le même filtre. */
export async function countChapters(db: PrismaClient, actor: Actor, filter: { status?: ContentStatus } = {}): Promise<number> {
  assertRole(actor, "ADMIN", "REVIEWER");
  return db.chapter.count({ where: chapterWhere(actor, filter) });
}

/**
 * Liste éditoriale. Relecteur : seulement ce qui attend un avis (hors ses propres chapitres).
 * Sans `page`, toute la liste ; avec `page` (à partir de 1), une page de CHAPTERS_PER_PAGE chapitres.
 */
export async function listChapters(db: PrismaClient, actor: Actor, filter: { status?: ContentStatus; page?: number } = {}): Promise<ChapterRow[]> {
  assertRole(actor, "ADMIN", "REVIEWER");
  const page = filter.page && Number.isInteger(filter.page) && filter.page > 0 ? filter.page : null;
  const rows = await db.chapter.findMany({
    where: chapterWhere(actor, filter),
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }, { id: "asc" }],
    ...(page ? { skip: (page - 1) * CHAPTERS_PER_PAGE, take: CHAPTERS_PER_PAGE } : {}),
    select: {
      id: true, title: true, slug: true, status: true, version: true, updatedAt: true,
      academicLevel: { select: { name: true, curriculum: { select: { subsystem: true } } } },
      subject: { select: { name: true } },
      tracks: { select: { track: { select: { code: true } } } },
      author: { select: { profile: { select: { displayName: true } } } },
      reviews: {
        orderBy: { createdAt: "desc" }, take: 1,
        select: { decision: true, comment: true, chapterVersion: true, createdAt: true, reviewer: { select: { profile: { select: { displayName: true } } } } },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id, title: r.title, slug: r.slug, status: r.status, version: r.version, updatedAt: r.updatedAt,
    programme: r.academicLevel.curriculum.subsystem === "ANGLOPHONE" ? "Anglophone" : "Francophone",
    level: r.academicLevel.name, subject: r.subject.name, tracks: r.tracks.map((t) => t.track.code),
    author: r.author?.profile?.displayName ?? null,
    lastReview: r.reviews[0]
      ? { decision: r.reviews[0].decision, comment: r.reviews[0].comment, reviewer: r.reviews[0].reviewer.profile?.displayName ?? "Relecteur", version: r.reviews[0].chapterVersion, at: r.reviews[0].createdAt }
      : null,
  }));
}

/** Contenu complet d'un chapitre pour relecture (y compris réponses attendues). */
export async function chapterForReview(db: PrismaClient, actor: Actor, chapterId: string) {
  assertRole(actor, "ADMIN", "REVIEWER");
  const id = Id.safeParse(chapterId);
  if (!id.success) throw new ContentError(404, "Chapitre introuvable");
  const ch = await db.chapter.findUnique({
    where: { id: id.data },
    select: {
      id: true, title: true, summary: true, status: true, version: true, authorUserId: true,
      academicLevel: { select: { name: true, curriculum: { select: { name: true } } } },
      subject: { select: { name: true } },
      tracks: { select: { track: { select: { code: true, name: true } } } },
      skills: { orderBy: { order: "asc" }, select: { code: true, name: true, description: true } },
      lessons: {
        where: { status: { not: "ARCHIVED" } }, orderBy: { order: "asc" },
        select: {
          id: true, title: true, explanation: true, workedExample: true, skill: { select: { name: true } },
          exercises: {
            where: { status: { not: "ARCHIVED" } }, orderBy: [{ difficulty: "asc" }, { contentKey: "asc" }],
            select: { id: true, contentKey: true, type: true, difficulty: true, generator: true, statement: true, answerSpec: true, solution: true, hints: true },
          },
        },
      },
      diagnostics: {
        where: { status: { not: "ARCHIVED" } },
        select: {
          title: true,
          items: { orderBy: { order: "asc" }, select: { exercise: { select: { id: true, contentKey: true, type: true, difficulty: true, generator: true, statement: true, answerSpec: true, solution: true, hints: true } } } },
        },
      },
      games: { where: { status: { not: "ARCHIVED" } }, orderBy: [{ createdAt: "asc" }, { code: "asc" }], select: { code: true, name: true, rules: true, config: true } },
      // questions jouées dans les jeux sans avoir de leçon dans ce chapitre
      exercises: {
        where: { lessonId: null, generator: { not: null }, status: { not: "ARCHIVED" } }, orderBy: [{ generator: "asc" }, { difficulty: "asc" }],
        select: { id: true, contentKey: true, type: true, difficulty: true, generator: true, statement: true, answerSpec: true, solution: true, hints: true },
      },
      reviews: {
        orderBy: { createdAt: "desc" }, take: 20,
        select: { id: true, decision: true, comment: true, chapterVersion: true, createdAt: true, reviewer: { select: { profile: { select: { displayName: true } } } } },
      },
    },
  });
  if (!ch) throw new ContentError(404, "Chapitre introuvable");
  // Un relecteur ne voit que ce qui attend son avis, et jamais son propre chapitre.
  if (!actor.roles.includes("ADMIN") && (ch.status !== "IN_REVIEW" || ch.authorUserId === actor.id)) throw new ForbiddenError();
  return ch;
}

export async function importPackage(db: PrismaClient, actor: Actor, raw: unknown) {
  assertRole(actor, "ADMIN");
  try {
    return await importChapterPackage(db, raw, { authorUserId: actor.id });
  } catch (e) {
    translate(e);
  }
}

export async function submitChapter(db: PrismaClient, actor: Actor, chapterId: string) {
  assertRole(actor, "ADMIN");
  const id = Id.parse(chapterId);
  try {
    await db.$transaction(async (tx) => {
      await submitForReview(tx, id);
    });
  } catch (e) { translate(e); }
  await audit(db, actor, "content.submit", id);
}

export const ReviewInput = z.object({
  chapterId: z.uuid(),
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  comment: z.string().trim().max(4000).optional(),
});

export async function reviewChapter(db: PrismaClient, actor: Actor, raw: z.input<typeof ReviewInput>) {
  assertRole(actor, "REVIEWER");
  const input = ReviewInput.parse(raw);
  const ch = await db.chapter.findUnique({ where: { id: input.chapterId }, select: { authorUserId: true } });
  if (!ch) throw new ContentError(404, "Chapitre introuvable");
  if (ch.authorUserId === actor.id) throw new ForbiddenError("Vous ne pouvez pas relire votre propre chapitre");
  try {
    await db.$transaction((tx) => recordReview(tx, { chapterId: input.chapterId, reviewerUserId: actor.id, decision: input.decision, comment: input.comment }));
  } catch (e) { translate(e); }
  await audit(db, actor, input.decision === "APPROVED" ? "content.approve" : "content.request_changes", input.chapterId);
}

export async function publish(db: PrismaClient, actor: Actor, chapterId: string) {
  assertRole(actor, "ADMIN");
  const id = Id.parse(chapterId);
  try {
    await db.$transaction((tx) => publishChapter(tx, id));
  } catch (e) { translate(e); }
  await audit(db, actor, "content.publish", id);
}

export async function newVersion(db: PrismaClient, actor: Actor, chapterId: string): Promise<number> {
  assertRole(actor, "ADMIN");
  const id = Id.parse(chapterId);
  let v = 0;
  try {
    v = await db.$transaction((tx) => startNewVersion(tx, id));
  } catch (e) { translate(e); }
  await audit(db, actor, "content.new_version", id, { version: v });
  return v;
}
