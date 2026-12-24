/**
 * Publie les jeux de toutes les classes, au nom d'un compte relecteur.
 *
 *   DATABASE_URL=… npm -w @p2/db run jeux:publish -- --email relecteur@exemple.com [--classes CM2,SECONDE]
 *
 * À lancer après `npm run db:seed`, une fois l'application déployée. La garde
 * en base reste entière (avis APPROVED d'un REVIEWER sur la version courante).
 * Idempotent : un chapitre déjà publié ou renvoyé en brouillon n'est pas touché.
 */
import { createPrisma } from "../src/index";
import { publishJeux } from "./seed-jeux";

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]?.trim() : undefined; };

async function main() {
  const email = arg("--email")?.toLowerCase(), levels = arg("--classes")?.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean);
  if (!email) throw new Error("Indiquez le compte relecteur : --email relecteur@exemple.com");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const reviewer = await db.user.findFirst({ where: { email, roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
    if (!reviewer) throw new Error(`Aucun compte relecteur ${email}`);
    const r = await publishJeux(db, reviewer.id, levels ? { levels } : {});
    await db.auditLog.create({ data: { actorUserId: reviewer.id, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via: "jeux:publish", published: r.published, levels: levels ?? "toutes" } } });
    console.log(`${r.published} chapitres de jeux publiés maintenant ; ${r.total} publiés au total.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
