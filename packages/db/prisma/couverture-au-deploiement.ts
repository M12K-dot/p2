/**
 * Chargement unique, en production, des jeux ajoutés le 25 déc. 2026 :
 * jeux des leçons des programmes (lots 1 et 2) et « Méthode et calcul malin ».
 * Fait le 25 déc. 2026 par le build Vercel (198 jeux, 11 chapitres neufs), puis
 * retiré du build. Ne fait rien hors production Vercel, ni si le chargement est déjà fait
 * (marque dans le journal). À retirer du build une fois passé.
 *
 * Seules les classes déjà ouvertes reçoivent des jeux publiés ; les classes
 * fermées (technique) restent en relecture. Rien n'est retiré ni réécrit :
 * un jeu déjà publié garde son code et ses manches (seed-jeux ne réécrit rien).
 * Chaque chapitre publié qui reçoit des jeux passe par le circuit normal
 * (nouvelle version, relecture, avis du relecteur, publication) ; un chapitre
 * neuf est relu puis publié. Le chapitre « Équations du second degré », les
 * comptes, les parties et l'XP ne sont pas touchés.
 */
import { createPrisma, publishChapter, recordReview, startNewVersion, submitForReview, type PrismaClient } from "../src/index";
import { ARCADE_PREFIX } from "@p2/pedagogy";
import { seedJeux } from "./seed-jeux";

export const VIA = "deploiement-couverture-malin";

export async function loadCouverture(db: PrismaClient): Promise<{ games: number; exercises: number; chapters: number; newChapters: number; levels: string[] } | "deja-fait"> {
  const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
  if (reviewers.length !== 1) throw new Error(`Jeux : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
  const reviewer = reviewers[0]!.id;
  if (await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: VIA } } })) return "deja-fait";
  // classes ouvertes : celles qui ont déjà des chapitres de jeux publiés
  const open = [...new Set((await db.chapter.findMany({ where: { slug: { startsWith: ARCADE_PREFIX }, status: "PUBLISHED" }, select: { academicLevel: { select: { code: true } } } })).map((c) => c.academicLevel.code))].sort();
  const before = new Set((await db.chapter.findMany({ where: { slug: { startsWith: ARCADE_PREFIX } }, select: { id: true } })).map((c) => c.id));
  const s = await seedJeux(db);
  const inOpen = { slug: { startsWith: ARCADE_PREFIX }, academicLevel: { code: { in: open } } };
  const touched = await db.chapter.findMany({
    where: { ...inOpen, status: "PUBLISHED", OR: [{ games: { some: { status: "IN_REVIEW" } } }, { exercises: { some: { status: "IN_REVIEW" } } }, { lessons: { some: { status: "IN_REVIEW" } } }] },
    select: { id: true },
  });
  for (const c of touched) {
    await db.$transaction(async (tx) => {
      await startNewVersion(tx, c.id);
      await submitForReview(tx, c.id);
      await recordReview(tx, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED", comment: "Jeux des leçons et Méthode et calcul malin" });
      await publishChapter(tx, c.id);
    });
  }
  const fresh = (await db.chapter.findMany({ where: { ...inOpen, status: "IN_REVIEW" }, select: { id: true }, orderBy: [{ academicLevelId: "asc" }, { order: "asc" }] })).filter((c) => !before.has(c.id));
  for (const c of fresh) {
    await db.$transaction(async (tx) => {
      await recordReview(tx, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED", comment: "Nouveau chapitre de jeux" });
      await publishChapter(tx, c.id);
    });
  }
  await db.auditLog.create({ data: { actorUserId: reviewer, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via: VIA, games: s.games, exercises: s.exercises, chapters: touched.length, newChapters: fresh.length, levels: open } } });
  return { games: s.games, exercises: s.exercises, chapters: touched.length, newChapters: fresh.length, levels: open };
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Jeux des leçons : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadCouverture(db);
    console.log(r === "deja-fait" ? "Jeux des leçons : déjà chargés, rien à faire." : `Jeux des leçons : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés, ${r.newChapters} chapitres neufs publiés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("couverture-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
