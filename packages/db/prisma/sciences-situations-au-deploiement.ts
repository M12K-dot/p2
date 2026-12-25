/**
 * Chargement unique, en production, des situations et des quêtes de physique et
 * de chimie : un jeu « en situation » par leçon, ses exercices, et les quêtes en
 * cinq étapes. A tourné une fois en production, le 25 déc. 2026, sur l'accord du
 * propriétaire du projet et après un point de restauration ; retiré du build.
 * Même méthode que la suite des maths : on ajoute, on ne retire rien, et les
 * fiches de leçon déjà en ligne ne sont pas réécrites.
 */
import { PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma } from "../src/index";
import { loadSuiteMaths } from "./suite-maths-au-deploiement";

export const VIA_SCIENCES_SITUATIONS = "deploiement-situations-sciences";
export const loadSciencesSituations = (db: Parameters<typeof loadSuiteMaths>[0]) => loadSuiteMaths(db, VIA_SCIENCES_SITUATIONS, "Physique et chimie : de vraies situations à trois niveaux pour chaque leçon, et des quêtes en cinq étapes", false, SCIENCE_CHAPTERS);

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Situations de sciences : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadSciencesSituations(db);
    console.log(r === "deja-fait" ? "Situations de sciences : déjà chargées, rien à faire." : `Situations de sciences : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés, ${r.newChapters} chapitres neufs.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("sciences-situations-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
