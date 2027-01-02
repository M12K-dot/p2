/**
 * Chargement unique, en production, des quêtes, graphiques à construire, copies
 * à corriger et affirmations à juger. A tourné une fois en production, sur un seul
 * déploiement, sur l'accord du propriétaire du projet et après un point de restauration ; retiré du build.
 * Même méthode que la suite des maths : on ajoute, on ne retire rien, et les
 * fiches de leçon déjà en ligne ne sont pas réécrites.
 */
import { createPrisma } from "../src/index";
import { loadSuiteMaths } from "./suite-maths-au-deploiement";

export const VIA_QUETES = "deploiement-quetes";
export const loadQuetes = (db: Parameters<typeof loadSuiteMaths>[0]) => loadSuiteMaths(db, VIA_QUETES, "Quêtes, graphiques à construire, copies à corriger et affirmations à juger", false);

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Quêtes : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadQuetes(db);
    console.log(r === "deja-fait" ? "Quêtes : déjà chargées, rien à faire." : `Quêtes : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés, ${r.newChapters} chapitres neufs.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("quetes-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
