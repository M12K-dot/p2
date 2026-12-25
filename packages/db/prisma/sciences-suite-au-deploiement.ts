/**
 * Chargement unique, en production, de la suite de physique et de chimie : au
 * moins autant de nouvelles situations et de nouvelles quêtes que le premier
 * envoi, un ou deux jeux « en situation » de plus par leçon, et un contrôle qui
 * mêle la leçon et celles d'avant. Ne fait rien hors production Vercel, ni si la
 * marque est déjà au journal. À lancer une fois par le build, après un point de
 * restauration, puis à retirer du build.
 *
 * On ajoute, on ne retire rien, et ni les jeux, ni les exercices, ni les fiches
 * de leçon déjà en ligne ne sont réécrits. Chaque chapitre qui reçoit quelque
 * chose passe à la version suivante, avec l'avis du relecteur, comme par le
 * chemin ordinaire (startNewVersion, submitForReview, recordReview,
 * publishChapter), mais une classe à la fois et en touchant seulement les
 * nouveautés : le chemin ordinaire réécrit trois fois tout ce qui est déjà publié
 * et prend un quart d'heure en production. La base garde ses propres contrôles
 * (aucune publication sans avis sur la bonne version). L'essai
 * apps/web/tests/sciences-suite-load.test.ts compare les deux chemins.
 *
 * Tout est d'abord ajouté « en relecture », invisible des élèves ; la publication
 * vient d'un coup, à la fin. Coupé en route, il se relance : une classe est chargée
 * ou publiée d'un bloc, et la marque au journal n'arrive qu'en dernier.
 */
import type { ArcadeChapter } from "@p2/pedagogy";
import { PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma, type PrismaClient } from "../src/index";
import { seedJeux } from "./seed-jeux";

export const VIA_SCIENCES_SUITE = "deploiement-suite-sciences";
export const COMMENT_SCIENCES_SUITE = "Physique et chimie : deux fois plus de situations et de quêtes, et un contrôle par leçon";
/** La Terminale reçoit près de 4 000 exercices d'un coup. */
const CLASS_TIMEOUT = { timeout: 180_000, maxWait: 10_000 };
type Report = { games: number; exercises: number; chapters: number; levels: string[] };

export async function loadSciencesSuite(db: PrismaClient, all: readonly ArcadeChapter[] = SCIENCE_CHAPTERS): Promise<Report | "deja-fait"> {
  const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
  if (reviewers.length !== 1) throw new Error(`Jeux : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
  const reviewer = reviewers[0]!.id;
  if (await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: VIA_SCIENCES_SUITE } } })) return "deja-fait";

  // Les chapitres de sciences sont tous en ligne depuis le premier envoi : s'il en manque un, ce n'est pas la base attendue et on n'écrit rien.
  const ours = { slug: { in: [...new Set(all.map((c) => c.slug))] } };
  const there = new Set((await db.chapter.findMany({ where: ours, select: { slug: true, academicLevel: { select: { code: true } } } })).map((c) => `${c.academicLevel.code}/${c.slug}`));
  const lost = all.filter((c) => !there.has(`${c.level}/${c.slug}`));
  if (lost.length) throw new Error(`Suite des sciences : ${lost.length} chapitres absents de la base (${lost[0]!.level}/${lost[0]!.slug}), rien n'est chargé.`);

  const total: Report = { games: 0, exercises: 0, chapters: 0, levels: [...new Set(all.map((c) => c.level))] };
  await seedJeux(db, { chapters: all, timeoutMs: CLASS_TIMEOUT.timeout });
  // Une transaction par classe : les élèves voient l'ancienne page ou la nouvelle, jamais un chapitre absent. Les étapes sont celles de src/content.ts.
  for (const level of total.levels) await db.$transaction(async (tx) => {
    const waiting = { some: { status: "IN_REVIEW" as const } };
    const todo = await tx.chapter.findMany({ where: { ...ours, academicLevel: { code: level }, status: "PUBLISHED", OR: [{ games: waiting }, { exercises: waiting }] }, select: { id: true } });
    if (!todo.length) return;
    const ids = todo.map((c) => c.id), chapters = { id: { in: ids } }, fresh = { chapterId: { in: ids }, status: "IN_REVIEW" as const };
    // nouvelle version, soumise à relecture
    await tx.chapter.updateMany({ where: chapters, data: { status: "DRAFT", version: { increment: 1 } } });
    await tx.chapter.updateMany({ where: chapters, data: { status: "IN_REVIEW" } });
    // avis du relecteur sur la version courante, puis publication : la base refuse l'un et l'autre si la version ne correspond pas
    const now = await tx.chapter.findMany({ where: chapters, select: { id: true, version: true } });
    await tx.contentReview.createMany({ data: now.map((c) => ({ chapterId: c.id, chapterVersion: c.version, reviewerUserId: reviewer, decision: "APPROVED" as const, comment: COMMENT_SCIENCES_SUITE })) });
    await tx.chapter.updateMany({ where: chapters, data: { status: "PUBLISHED", publishedAt: new Date() } });
    total.exercises += (await tx.exercise.updateMany({ where: fresh, data: { status: "PUBLISHED" } })).count;
    await tx.lesson.updateMany({ where: fresh, data: { status: "PUBLISHED" } });
    total.games += (await tx.game.updateMany({ where: fresh, data: { status: "PUBLISHED" } })).count;
    total.chapters += ids.length;
  }, CLASS_TIMEOUT);
  await db.auditLog.create({ data: { actorUserId: reviewer, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via: VIA_SCIENCES_SUITE, ...total, newChapters: 0, lessonsUpdated: 0 } } });
  return total;
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Suite des sciences : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadSciencesSuite(db);
    console.log(r === "deja-fait" ? "Suite des sciences : déjà chargée, rien à faire." : `Suite des sciences : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("sciences-suite-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
