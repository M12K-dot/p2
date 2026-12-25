/**
 * Chargement unique, en production, des jeux de situations de maths (41 types, 90 jeux dans les
 * chapitres des classes ouvertes). A tourné une fois en production le 25 déc. 2026, sur un seul
 * déploiement, sur l'accord du propriétaire du projet et après un point de restauration ; retiré du build.
 * Même méthode que la suite des maths : on ajoute, on ne retire rien, et les fiches de leçon
 * déjà en ligne ne sont pas réécrites.
 */
import { createPrisma } from "../src/index";
import { loadSuiteMaths } from "./suite-maths-au-deploiement";

export const VIA_SITUATIONS = "deploiement-situations-maths";
export const loadSituations = (db: Parameters<typeof loadSuiteMaths>[0]) => loadSuiteMaths(db, VIA_SITUATIONS, "Situations de maths : de vraies situations différentes pour les leçons les moins fournies", false);

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Situations : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadSituations(db);
    console.log(r === "deja-fait" ? "Situations : déjà chargées, rien à faire." : `Situations : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés, ${r.newChapters} chapitres neufs.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("situations-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
