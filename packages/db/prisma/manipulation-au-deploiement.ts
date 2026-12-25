/**
 * Chargement unique des jeux de manipulation du lycée en production. Fait le
 * 25 déc. 2026 par le build Vercel, puis retiré du build. Ne fait rien hors
 * production Vercel, ni si le chargement est déjà fait (marque dans le journal).
 *
 * Les jeux arrivent dans des chapitres déjà publiés : chaque chapitre concerné
 * passe par le circuit normal, dans une transaction (nouvelle version, relecture,
 * avis du relecteur, publication). Rien d'autre ne change.
 */
import { createPrisma, publishChapter, recordReview, startNewVersion, submitForReview, type PrismaClient } from "../src/index";
import { ARCADE_PREFIX } from "@p2/pedagogy";
import { seedJeux } from "./seed-jeux";

export const VIA = "deploiement-manipulation";
export const LYCEE = ["SECONDE", "PREMIERE", "TERMINALE", "LOWER_SIXTH", "UPPER_SIXTH"];

export async function loadManipulation(db: PrismaClient): Promise<{ games: number; exercises: number; chapters: number } | "deja-fait"> {
  const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
  if (reviewers.length !== 1) throw new Error(`Jeux : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
  const reviewer = reviewers[0]!.id;
  if (await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: VIA } } })) return "deja-fait";
  const s = await seedJeux(db, { levels: LYCEE });
  if (s.chapters) throw new Error(`Jeux : ${s.chapters} chapitres créés, aucun n'était attendu.`);
  // chapitres publiés qui ont reçu des jeux ou des exercices encore en relecture
  const touched = await db.chapter.findMany({
    where: {
      slug: { startsWith: ARCADE_PREFIX }, status: "PUBLISHED", academicLevel: { code: { in: LYCEE } },
      OR: [{ games: { some: { status: "IN_REVIEW" } } }, { exercises: { some: { status: "IN_REVIEW" } } }],
    },
    select: { id: true },
  });
  for (const c of touched) {
    await db.$transaction(async (tx) => {
      await startNewVersion(tx, c.id);
      await submitForReview(tx, c.id);
      await recordReview(tx, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED", comment: "Jeux de manipulation du lycée (atelier)" });
      await publishChapter(tx, c.id);
    });
  }
  await db.auditLog.create({ data: { actorUserId: reviewer, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via: VIA, games: s.games, exercises: s.exercises, chapters: touched.length, levels: LYCEE } } });
  return { games: s.games, exercises: s.exercises, chapters: touched.length };
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Jeux de manipulation : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadManipulation(db);
    console.log(r === "deja-fait" ? "Jeux de manipulation : déjà chargés, rien à faire." : `Jeux de manipulation : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("manipulation-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
