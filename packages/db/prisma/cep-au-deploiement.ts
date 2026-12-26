/**
 * Chargement unique, en production, de la préparation au CEP (CM2) : les leçons
 * de maths et de sciences du curriculum officiel, leurs jeux, les problèmes en
 * cinq étapes, vingt épreuves blanches et deux combats. Ne fait rien hors
 * production Vercel, ni si la marque est déjà au journal. À lancer une fois par
 * le build, après un point de restauration, puis à retirer du build.
 *
 * Que des chapitres nouveaux : rien de ce qui est en ligne n'est lu pour être
 * réécrit. Tout est d'abord ajouté « en relecture », invisible des élèves ; la
 * publication vient d'un coup, avec l'avis du relecteur sur chaque chapitre,
 * comme par le chemin ordinaire (recordReview, publishChapter). Coupé en route,
 * il se relance : chaque étape est d'un bloc, et la marque n'arrive qu'à la fin.
 */
import type { ArcadeChapter } from "@p2/pedagogy";
import { CEP_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma, type PrismaClient } from "../src/index";
import { seedJeux } from "./seed-jeux";

export const VIA_CEP = "deploiement-cep";
export const COMMENT_CEP = "CM2 : préparation au CEP, toutes les matières, avec les épreuves blanches";
/** Les classes du primaire que ce chargement connaît, et la source de leur programme. */
const PRIMAIRE: Readonly<Record<string, { curriculum: string; ref: string }>> = { CM2: { curriculum: "CM-FR", ref: "cep-minedub-curriculum-primaire-2018" }, CLASS_6: { curriculum: "CM-EN", ref: "fslc-minedub-primary-curriculum-2018" } };
const TIMEOUT = { timeout: 180_000, maxWait: 10_000 };
type Report = { games: number; exercises: number; lessons: number; chapters: number; levels: string[] };

export async function loadCep(db: PrismaClient, all: readonly ArcadeChapter[] = CEP_CHAPTERS, via = VIA_CEP, comment = COMMENT_CEP): Promise<Report | "deja-fait"> {
  const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
  if (reviewers.length !== 1) throw new Error(`Jeux : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
  const reviewer = reviewers[0]!.id;
  if (await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: via } } })) return "deja-fait";

  const levels = [...new Set(all.map((c) => c.level))];
  const code = levels[0] ?? "", target = PRIMAIRE[code];
  if (levels.length !== 1 || !target || all.some((c) => c.curriculum !== target.curriculum)) throw new Error("Primaire : une seule classe attendue, CM2 ou Class 6, rien n'est chargé.");
  const level = await db.academicLevel.findFirst({ where: { code, curriculum: { code: target.curriculum } }, select: { id: true } });
  if (!level) throw new Error(`Primaire : la classe ${code} est absente de la base, rien n'est chargé.`);
  for (const matiere of new Set(all.map((c) => c.subject))) {
    const subject = await db.subject.findUnique({ where: { code: matiere }, select: { id: true } });
    if (!subject) throw new Error(`CEP : la matière ${matiere} est absente de la base, rien n'est chargé.`);
    if (!(await db.subjectOffering.count({ where: { academicLevelId: level.id, subjectId: subject.id } }))) await db.subjectOffering.create({ data: { academicLevelId: level.id, subjectId: subject.id, sourceRef: target.ref } });
  }
  const ours = { academicLevelId: level.id, slug: { in: all.map((c) => c.slug) } };
  // Un chapitre de même adresse déjà publié ne vient pas de ce chargement : ce n'est pas la base attendue.
  const taken = await db.chapter.count({ where: { ...ours, status: { not: "IN_REVIEW" } } });
  if (taken) throw new Error(`CEP : ${taken} chapitres portent déjà ces adresses, rien n'est chargé.`);

  await seedJeux(db, { chapters: all, timeoutMs: TIMEOUT.timeout });
  // Publication et marque au journal dans la même transaction : tout paraît, ou rien.
  return db.$transaction(async (tx) => {
    const now = await tx.chapter.findMany({ where: { ...ours, status: "IN_REVIEW" }, select: { id: true, version: true } }), ids = now.map((c) => c.id), chapters = { id: { in: ids } }, fresh = { chapterId: { in: ids }, status: "IN_REVIEW" as const };
    if (ids.length !== all.length) throw new Error(`CEP : ${ids.length} chapitres prêts sur ${all.length}, rien n'est publié.`);
    await tx.contentReview.createMany({ data: now.map((c) => ({ chapterId: c.id, chapterVersion: c.version, reviewerUserId: reviewer, decision: "APPROVED" as const, comment })) });
    await tx.chapter.updateMany({ where: chapters, data: { status: "PUBLISHED", publishedAt: new Date() } });
    const exercises = (await tx.exercise.updateMany({ where: fresh, data: { status: "PUBLISHED" } })).count, lessons = (await tx.lesson.updateMany({ where: fresh, data: { status: "PUBLISHED" } })).count, games = (await tx.game.updateMany({ where: fresh, data: { status: "PUBLISHED" } })).count;
    const total: Report = { games, exercises, lessons, chapters: ids.length, levels };
    await tx.auditLog.create({ data: { actorUserId: reviewer, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via, ...total, newChapters: ids.length, lessonsUpdated: 0 } } });
    return total;
  }, TIMEOUT);
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("CEP : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadCep(db);
    console.log(r === "deja-fait" ? "CEP : déjà chargé, rien à faire." : `CEP : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux et ${r.exercises} exercices publiés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("cep-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
