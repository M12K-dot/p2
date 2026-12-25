/**
 * Chargement unique, en production, des jeux de physique, chimie et PCT.
 * PAS branché au build : à ajouter à la commande « build » du package.json
 * racine pour un seul déploiement, une fois la mise en ligne décidée, puis à
 * retirer. Ne fait rien hors production Vercel, ni si le chargement est déjà
 * fait (marque dans le journal).
 *
 * - Rien n'est retiré ni réécrit : seed-jeux n'ajoute que ce qui manque.
 * - Seules les classes déjà ouvertes (au moins un chapitre de jeux publié)
 *   reçoivent des jeux publiés ; technique, BTS et concours restent en relecture.
 * - Matières et séries sont vérifiées avant la première écriture.
 * - Interrompu en route, il reprend là où il s'est arrêté.
 */
import { createPrisma, publishChapter, recordReview, type PrismaClient } from "../src/index";
import { ARCADE_PREFIX } from "@p2/pedagogy";
import { SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { seedSciences } from "./seed-jeux";

export const VIA = "deploiement-sciences";
export type SciencesReport = { games: number; exercises: number; chapters: number; published: number; levels: string[] };

export async function loadSciences(db: PrismaClient): Promise<SciencesReport | "deja-fait"> {
  if (await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: VIA } } })) return "deja-fait";
  const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
  if (reviewers.length !== 1) throw new Error(`Sciences : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
  const reviewer = reviewers[0]!.id, slugs = [...new Set(SCIENCE_CHAPTERS.map((c) => c.slug))];

  const subjects = new Set((await db.subject.findMany({ select: { code: true } })).map((s) => s.code));
  const levels = new Map((await db.academicLevel.findMany({ select: { code: true, curriculum: { select: { code: true } }, tracks: { select: { track: { select: { code: true } } } } } })).map((l) => [`${l.curriculum.code}/${l.code}`, new Set(l.tracks.map((t) => t.track.code))]));
  const missing = [...new Set(SCIENCE_CHAPTERS.flatMap((c) => {
    const l = levels.get(`${c.curriculum}/${c.level}`);
    return [...(subjects.has(c.subject) ? [] : [`matière ${c.subject}`]), ...(l ? c.tracks.filter((t) => !l.has(t)).map((t) => `série ${t} en ${c.level}`) : [`classe ${c.level}`])];
  }))];
  if (missing.length) throw new Error(`Sciences : rien n'a été écrit, il manque ${missing.join(", ")}.`);

  // Classes ouvertes : celles qui ont déjà un chapitre de jeux publié dans une autre matière.
  const open = [...new Set((await db.chapter.findMany({ where: { slug: { startsWith: ARCADE_PREFIX, notIn: slugs }, status: "PUBLISHED" }, select: { academicLevel: { select: { code: true } } } })).map((c) => c.academicLevel.code))].sort();
  const s = await seedSciences(db);
  const todo = await db.chapter.findMany({ where: { slug: { in: slugs }, status: "IN_REVIEW", academicLevel: { code: { in: open } } }, select: { id: true }, orderBy: [{ academicLevelId: "asc" }, { order: "asc" }] });
  for (const c of todo) {
    await db.$transaction(async (tx) => {
      await recordReview(tx, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED", comment: "Jeux de physique et de chimie" });
      await publishChapter(tx, c.id);
    }, { timeout: 60_000, maxWait: 10_000 });
  }
  const r = { games: s.games, exercises: s.exercises, chapters: s.chapters, published: todo.length, levels: open };
  await db.auditLog.create({ data: { actorUserId: reviewer, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via: VIA, ...r } } });
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Sciences : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadSciences(db);
    console.log(r === "deja-fait" ? "Sciences : déjà chargées, rien à faire." : `Sciences : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.published} chapitres publiés sur ${r.chapters}.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("sciences-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
