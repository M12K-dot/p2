/**
 * Chargement unique des cartes mémo et des nouveaux jeux en production, lancé une seule fois
 * par le build Vercel. À retirer du build juste après. Ne fait rien hors production Vercel,
 * ni si le chargement est déjà terminé : l'administration garde ensuite la main.
 */
import { createPrisma } from "../src/index";
import { publishJeux, seedJeux } from "./seed-jeux";

const VIA = "deploiement-memo";
// Classes ouvertes à l'inscription ; le technique est chargé mais reste en relecture.
const LEVELS = ["CM2", "SIXIEME", "CINQUIEME", "QUATRIEME", "TROISIEME", "SECONDE", "PREMIERE", "TERMINALE", "CLASS_6", "FORM_1", "FORM_2", "FORM_3", "FORM_4", "FORM_5", "LOWER_SIXTH", "UPPER_SIXTH"];

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Jeux : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
    if (reviewers.length !== 1) throw new Error(`Jeux : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
    // Le journal marque la fin : un build interrompu reprend, un chargement terminé ne se rejoue pas.
    const done = await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: VIA } } });
    if (done > 0) return console.log("Jeux : déjà chargés et publiés, rien à faire.");
    const s = await seedJeux(db);
    if (s.skipped.length) console.warn(`Jeux : classes absentes ${s.skipped.join(", ")}`);
    const r = await publishJeux(db, reviewers[0]!.id, { levels: LEVELS });
    await db.auditLog.create({ data: { actorUserId: reviewers[0]!.id, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via: VIA, published: r.published, levels: LEVELS } } });
    console.log(`Jeux : ${s.games} chargés, ${r.published} chapitres publiés.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
