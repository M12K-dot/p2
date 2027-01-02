/**
 * Publie les programmes repris de Prépa CM, validés par le responsable du
 * contenu le 2026-12-18 : chaque programme en relecture reçoit l'approbation
 * d'un compte relecteur existant, puis passe publié. La garde en base reste
 * entière (avis APPROVED d'un REVIEWER sur le contenu courant), et l'avis
 * enregistré dit d'où vient la validation.
 *
 *   DATABASE_URL=… npm -w @p2/db run programmes:publish -- --email relecteur@exemple.com
 *
 * Idempotent : un programme déjà publié n'est pas touché ; un programme
 * renvoyé en brouillon par un relecteur non plus.
 */
import { createPrisma, reviewSyllabus } from "../src/index";
import { PREPA_CM } from "./referentiel/programmes-prepa-cm";

async function main() {
  const i = process.argv.indexOf("--email");
  const email = i > 0 ? process.argv[i + 1]?.trim().toLowerCase() : undefined;
  if (!email) throw new Error("Indiquez le compte relecteur : --email relecteur@exemple.com");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const reviewer = await db.user.findFirst({ where: { email, roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
    if (!reviewer) throw new Error(`Aucun compte relecteur ${email}`);
    const todo = await db.syllabus.findMany({
      where: { status: "IN_REVIEW", origin: { startsWith: `${PREPA_CM.repo}@${PREPA_CM.commit}:` } },
      select: { id: true, code: true },
      orderBy: { code: "asc" },
    });
    for (const s of todo) {
      await reviewSyllabus(db, { syllabusId: s.id, reviewerUserId: reviewer.id, decision: "APPROVED", comment: PREPA_CM.validation });
      await db.auditLog.create({
        data: { actorUserId: reviewer.id, action: "syllabus.approve", entityType: "syllabus", entityId: s.id, metadata: { via: "programmes:publish", code: s.code } },
      });
    }
    const published = await db.syllabus.count({ where: { status: "PUBLISHED", origin: { startsWith: `${PREPA_CM.repo}@` } } });
    console.log(`${todo.length} programmes publiés maintenant ; ${published} programmes Prépa CM publiés au total.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
