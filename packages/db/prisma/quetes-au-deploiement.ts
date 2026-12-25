/**
 * Chargement unique, en production, des quêtes, graphiques à construire, copies
 * à corriger et affirmations à juger. PAS branché sur le build : il ne tournera
 * que sur l'accord du propriétaire du projet, après un point de restauration.
 * Même méthode que la suite des maths : on ajoute, on ne retire rien.
 */
import { createPrisma } from "../src/index";
import { loadSuiteMaths } from "./suite-maths-au-deploiement";

export const VIA_QUETES = "deploiement-quetes";
export const loadQuetes = (db: Parameters<typeof loadSuiteMaths>[0]) => loadSuiteMaths(db, VIA_QUETES, "Quêtes, graphiques à construire, copies à corriger et affirmations à juger");

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Quêtes : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadQuetes(db);
    console.log(r === "deja-fait" ? "Quêtes : déjà chargées, rien à faire." : `Quêtes : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés, ${r.newChapters} chapitres neufs, ${r.lessonsUpdated} fiches mises à jour.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("quetes-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
