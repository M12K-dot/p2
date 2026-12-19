/**
 * Programmes (syllabi) côté application.
 *
 * - Relecteur : lit les programmes en relecture, approuve (publication) ou
 *   demande des modifications (commentaire obligatoire).
 * - Administration : voit tous les programmes, remet un programme en relecture.
 * - Élève : lit seulement les programmes publiés de sa classe et de sa série,
 *   réduits aux chapitres qui le concernent ; tout autre programme répond 404.
 *
 * Droits contrôlés ici (403 / 404) avant tout accès ; la base garde ses propres
 * règles (RLS, avis d'un relecteur exigé pour publier).
 */
import {
  SyllabusWorkflowError, returnSyllabusToReview, reviewSyllabus,
  type ContentStatus, type PrismaClient, type ReviewDecision,
} from "@p2/db";
import { z } from "zod";
import { assertRole, type Actor } from "@/server/authz";
import { asUser } from "@/server/db";
import { ContentError } from "./service";

const Id = z.uuid();

function translate(e: unknown): never {
  if (e instanceof SyllabusWorkflowError) {
    throw new ContentError(e.code === "NOT_FOUND" ? 404 : e.code === "COMMENT_REQUIRED" ? 400 : 409, e.message);
  }
  throw e;
}

async function audit(db: PrismaClient, actor: Actor, action: string, syllabusId: string, metadata: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { actorUserId: actor.id, action, entityType: "syllabus", entityId: syllabusId, metadata: metadata as never } });
}

export type ScopeLabel = { level: string; tracks: string[] };

/** Regroupe les (classe, série) d'un ensemble de chapitres : « Première C, D », « Seconde ». */
function scopeLabels(rows: { academicLevel: { name: string; order: number }; track: { code: string } | null }[]): ScopeLabel[] {
  const by = new Map<string, { order: number; tracks: Set<string>; whole: boolean }>();
  for (const r of rows) {
    const g = by.get(r.academicLevel.name) ?? { order: r.academicLevel.order, tracks: new Set<string>(), whole: false };
    if (r.track) g.tracks.add(r.track.code); else g.whole = true;
    by.set(r.academicLevel.name, g);
  }
  return [...by.entries()].sort((a, b) => a[1].order - b[1].order)
    .map(([level, g]) => ({ level, tracks: g.whole ? [] : [...g.tracks].sort() }));
}

export type SyllabusRow = {
  id: string; code: string; subject: string; programme: string; levelLabel: string; scopes: ScopeLabel[];
  chapters: number; items: number; status: ContentStatus; updatedAt: Date;
  lastReview: { decision: ReviewDecision; comment: string | null; reviewer: string; at: Date; current: boolean } | null;
};

const scopeSelect = { academicLevel: { select: { name: true, order: true } }, track: { select: { code: true } } } as const;

export async function listSyllabi(db: PrismaClient, actor: Actor, filter: { status?: ContentStatus } = {}): Promise<SyllabusRow[]> {
  assertRole(actor, "ADMIN", "REVIEWER");
  const reviewerOnly = !actor.roles.includes("ADMIN");
  const rows = await db.syllabus.findMany({
    where: reviewerOnly ? { status: "IN_REVIEW" } : filter.status ? { status: filter.status } : {},
    orderBy: [{ curriculum: { code: "desc" } }, { code: "asc" }],
    select: {
      id: true, code: true, levelLabel: true, status: true, updatedAt: true, contentHash: true,
      curriculum: { select: { subsystem: true } },
      subject: { select: { name: true } },
      chapters: { select: { _count: { select: { items: true } }, scopes: { select: scopeSelect } } },
      reviews: {
        orderBy: { createdAt: "desc" }, take: 1,
        select: { decision: true, comment: true, createdAt: true, contentHash: true, reviewer: { select: { profile: { select: { displayName: true } } } } },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id, code: r.code, subject: r.subject.name, levelLabel: r.levelLabel, status: r.status, updatedAt: r.updatedAt,
    programme: r.curriculum.subsystem === "ANGLOPHONE" ? "Anglophone" : "Francophone",
    scopes: scopeLabels(r.chapters.flatMap((c) => c.scopes)),
    chapters: r.chapters.length,
    items: r.chapters.reduce((n, c) => n + c._count.items, 0),
    lastReview: r.reviews[0]
      ? {
        decision: r.reviews[0].decision, comment: r.reviews[0].comment, at: r.reviews[0].createdAt,
        reviewer: r.reviews[0].reviewer.profile?.displayName ?? "Relecteur", current: r.reviews[0].contentHash === r.contentHash,
      }
      : null,
  }));
}

/** Programme complet pour relecture : chapitres, éléments, classes visées, sources, avis. */
export async function syllabusForReview(db: PrismaClient, actor: Actor, syllabusId: string) {
  assertRole(actor, "ADMIN", "REVIEWER");
  const id = Id.safeParse(syllabusId);
  if (!id.success) throw new ContentError(404, "Programme introuvable");
  const s = await db.syllabus.findUnique({
    where: { id: id.data },
    include: {
      curriculum: { select: { name: true, subsystem: true } },
      subject: { select: { name: true, nameEn: true } },
      chapters: {
        orderBy: { order: "asc" },
        include: {
          subject: { select: { name: true } },
          items: { orderBy: { order: "asc" } },
          scopes: { select: scopeSelect },
        },
      },
      sources: { include: { source: true }, orderBy: { createdAt: "asc" } },
      reviews: { orderBy: { createdAt: "desc" }, include: { reviewer: { select: { profile: { select: { displayName: true } } } } } },
      reviewedBy: { select: { profile: { select: { displayName: true } } } },
    },
  });
  if (!s) throw new ContentError(404, "Programme introuvable");
  // Un relecteur ne voit que ce qui attend son avis.
  if (!actor.roles.includes("ADMIN") && s.status !== "IN_REVIEW") throw new ContentError(404, "Programme introuvable");
  return {
    ...s,
    chapters: s.chapters.map((c) => ({ ...c, scopeLabels: scopeLabels(c.scopes) })),
    scopeLabels: scopeLabels(s.chapters.flatMap((c) => c.scopes)),
  };
}
export type SyllabusDetail = Awaited<ReturnType<typeof syllabusForReview>>;

const ReviewInput = z.object({
  syllabusId: z.uuid(),
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  comment: z.string().max(4000).optional(),
});

export async function reviewProgramme(db: PrismaClient, actor: Actor, raw: unknown) {
  assertRole(actor, "REVIEWER");
  const input = ReviewInput.parse(raw);
  try {
    const r = await reviewSyllabus(db, { syllabusId: input.syllabusId, reviewerUserId: actor.id, decision: input.decision, comment: input.comment });
    await audit(db, actor, input.decision === "APPROVED" ? "syllabus.approve" : "syllabus.request_changes", input.syllabusId);
    return r;
  } catch (e) { translate(e); }
}

export async function returnProgrammeToReview(db: PrismaClient, actor: Actor, syllabusId: string) {
  assertRole(actor, "ADMIN");
  const id = Id.parse(syllabusId);
  try {
    await returnSyllabusToReview(db, id);
    await audit(db, actor, "syllabus.return_to_review", id);
  } catch (e) { translate(e); }
}

// ───────────────────────────── Élève ─────────────────────────────

type StudentScope = { academicLevelId: string; trackId: string | null };
const scopeForStudent = (st: StudentScope) => ({
  academicLevelId: st.academicLevelId,
  OR: [{ trackId: null }, ...(st.trackId ? [{ trackId: st.trackId }] : [])],
});

/** Programmes publiés de la classe (et de la série) de l'élève, par matière. */
export async function studentSyllabi(userId: string) {
  return asUser(userId, async (tx) => {
    const st = await tx.student.findUnique({ where: { userId }, select: { academicLevelId: true, trackId: true } });
    if (!st?.academicLevelId) return [];
    const scope = scopeForStudent({ academicLevelId: st.academicLevelId, trackId: st.trackId });
    const chapters = await tx.syllabusChapter.findMany({
      where: { syllabus: { status: "PUBLISHED" }, scopes: { some: scope } },
      select: {
        subject: { select: { code: true, name: true, nameEn: true } },
        syllabus: { select: { code: true } },
        _count: { select: { items: true } },
      },
    });
    const by = new Map<string, { code: string; name: string; nameEn: string | null; programmes: Set<string>; chapters: number; items: number }>();
    for (const c of chapters) {
      const g = by.get(c.subject.code) ?? { ...c.subject, programmes: new Set<string>(), chapters: 0, items: 0 };
      g.programmes.add(c.syllabus.code);
      g.chapters++;
      g.items += c._count.items;
      by.set(c.subject.code, g);
    }
    return [...by.values()].sort((a, b) => a.name.localeCompare(b.name, "fr")).map((g) => ({ ...g, programmes: [...g.programmes].sort() }));
  });
}

/** Programme d'une matière pour l'élève : uniquement les chapitres publiés qui visent sa classe et sa série. */
export async function studentSubjectProgramme(userId: string, subjectCode: string) {
  const code = z.string().regex(/^[A-Z0-9_]{2,40}$/).safeParse(subjectCode);
  if (!code.success) throw new ContentError(404, "Programme introuvable");
  return asUser(userId, async (tx) => {
    const st = await tx.student.findUnique({ where: { userId }, select: { academicLevelId: true, trackId: true } });
    if (!st?.academicLevelId) throw new ContentError(404, "Programme introuvable");
    const scope = scopeForStudent({ academicLevelId: st.academicLevelId, trackId: st.trackId });
    const chapters = await tx.syllabusChapter.findMany({
      where: { subject: { code: code.data }, syllabus: { status: "PUBLISHED" }, scopes: { some: scope } },
      orderBy: [{ syllabus: { code: "asc" } }, { order: "asc" }],
      select: {
        id: true, title: true,
        subject: { select: { name: true, nameEn: true } },
        items: { orderBy: { order: "asc" }, select: { code: true, text: true } },
        syllabus: { select: { code: true, locale: true, official: true } },
      },
    });
    if (chapters.length === 0) throw new ContentError(404, "Programme introuvable");
    return { subject: chapters[0]!.subject, official: chapters.every((c) => c.syllabus.official), chapters };
  });
}

