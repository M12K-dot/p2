/**
 * Chargement unique, en production, de la suite de physique et de chimie : au
 * moins autant de nouvelles situations et de nouvelles quêtes que le premier
 * envoi, un ou deux jeux « en situation » de plus par leçon, et un contrôle qui
 * mêle la leçon et celles d'avant. Ne fait rien hors production Vercel, ni si la
 * marque est déjà au journal. À lancer une fois par le build, après un point de
 * restauration, puis à retirer du build.
 *
 * Même méthode que le premier envoi : on ajoute, on ne retire rien, et ni les
 * jeux, ni les exercices, ni les fiches de leçon déjà en ligne ne sont réécrits.
 * Toutes les classes sont ouvertes : rien ne reste en relecture.
 */
import { SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma } from "../src/index";
import { loadSuiteMaths } from "./suite-maths-au-deploiement";

export const VIA_SCIENCES_SUITE = "deploiement-suite-sciences";
export const loadSciencesSuite = (db: Parameters<typeof loadSuiteMaths>[0]) => loadSuiteMaths(db, VIA_SCIENCES_SUITE, "Physique et chimie : deux fois plus de situations et de quêtes, et un contrôle par leçon", false, SCIENCE_CHAPTERS);

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Suite des sciences : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadSciencesSuite(db);
    console.log(r === "deja-fait" ? "Suite des sciences : déjà chargée, rien à faire." : `Suite des sciences : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés, ${r.newChapters} chapitres neufs.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("sciences-suite-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
